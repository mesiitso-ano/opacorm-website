/* ════════════════════════════════════════════════════════════════════════
   api/server.js — Backend Opacorm
   Stack : Express + Multer (fichiers joints) + Resend (API email HTTP)
   Déploiement : Render (Web Service, startCommand: node server.js)

   Variables d'environnement à configurer dans le dashboard Render :
     RESEND_API_KEY  — clé API Resend (commence par re_...)
     DEST_EMAIL      — dommesiitsobonaventure@opacorm.com
     FROM_EMAIL      — onboarding@resend.dev (ou ton domaine vérifié)
     PORT            — (optionnel, Render le définit lui-même)

   Mis à jour : 2025-07-14
══════════════════════════════════════════════════════════════════════════ */

'use strict';

var express = require('express');
var cors    = require('cors');
var multer  = require('multer');
var Resend  = require('resend').Resend;

/* ── Config ────────────────────────────────────────────────────────────── */
var PORT           = process.env.PORT           || 3000;
var RESEND_API_KEY = process.env.RESEND_API_KEY;
var DEST_EMAIL     = process.env.DEST_EMAIL;
var FROM_EMAIL     = process.env.FROM_EMAIL     || 'onboarding@resend.dev';

if (!RESEND_API_KEY || !DEST_EMAIL) {
  console.error('[server] Variables RESEND_API_KEY et DEST_EMAIL requises.');
  process.exit(1);
}

var resend = new Resend(RESEND_API_KEY);

/* ── CORS ──────────────────────────────────────────────────────────────── */
var ALLOWED_ORIGINS = [
  'https://opacorm.com',
  'https://www.opacorm.com',
  'https://opacorm.vercel.app'
];

var app = express();

app.use(cors({
  origin: function(origin, cb) {
    if (!origin) return cb(null, true);
    if (ALLOWED_ORIGINS.indexOf(origin) !== -1) return cb(null, true);
    if (origin.startsWith('http://localhost')) return cb(null, true);
    cb(new Error('CORS refusé pour : ' + origin));
  },
  methods: ['POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json({ limit: '1mb' }));

/* ── Multer — stockage en mémoire ──────────────────────────────────────── */
var upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 10 }
});

/* ── Health check ──────────────────────────────────────────────────────── */
app.get('/', function(req, res) {
  res.json({ status: 'ok', service: 'opacorm-api' });
});

/* ── POST /send ────────────────────────────────────────────────────────── */
app.post('/send', upload.array('files', 10), async function(req, res) {
  var nom       = sanitize(req.body.nom);
  var prenom    = sanitize(req.body.prenom);
  var email     = sanitize(req.body.email);
  var telephone = sanitize(req.body.telephone);
  var objet     = sanitize(req.body.objet);
  var message   = req.body.message || '';
  var files     = req.files || [];

  if (!nom || !prenom || !email || !objet) {
    return res.status(400).json({ success: false, error: 'Champs obligatoires manquants.' });
  }

  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRe.test(email)) {
    return res.status(400).json({ success: false, error: 'Adresse email invalide.' });
  }

  /* ── Corps HTML ────────────────────────────────────────────────── */
  var html = [
    '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>',
    'body{font-family:Arial,sans-serif;font-size:14px;color:#222;line-height:1.6}',
    'table{border-collapse:collapse;width:100%;max-width:600px;margin-bottom:24px}',
    'td{padding:8px 12px;border:1px solid #e0e0e0}',
    'td:first-child{font-weight:bold;background:#f5f5f5;width:130px}',
    '.msg{border:1px solid #e0e0e0;border-radius:8px;padding:16px;background:#fafafa;max-width:600px}',
    '</style></head><body>',
    '<h2>Nouveau message — opacorm.com</h2>',
    '<table>',
    '<tr><td>Nom</td><td>'      + esc(nom)                              + '</td></tr>',
    '<tr><td>Prénom</td><td>'   + esc(prenom)                           + '</td></tr>',
    '<tr><td>Email</td><td><a href="mailto:' + esc(email) + '">' + esc(email) + '</a></td></tr>',
    '<tr><td>Téléphone</td><td>' + (telephone ? esc(telephone) : '—')  + '</td></tr>',
    '<tr><td>Objet</td><td>'    + esc(objet)                            + '</td></tr>',
    '</table>',
    '<h3>Message</h3><div class="msg">' + message + '</div>',
    files.length ? '<p style="margin-top:16px;color:#555">' + files.length + ' pièce(s) jointe(s).</p>' : '',
    '</body></html>'
  ].join('');

  /* ── Pièces jointes au format Resend ───────────────────────────── */
  var attachments = files.map(function(f) {
    return {
      filename: f.originalname,
      content:  f.buffer.toString('base64')
    };
  });

  try {
    var result = await resend.emails.send({
      from:        'Opacorm <' + FROM_EMAIL + '>',
      to:          [DEST_EMAIL],
      reply_to:    email,
      subject:     '[Opacorm] ' + objet + ' — ' + prenom + ' ' + nom,
      html:        html,
      attachments: attachments
    });

    console.log('[server] Email envoyé:', result.data && result.data.id);
    res.json({ success: true });
  } catch (err) {
    console.error('[server] Erreur Resend:', err.message);
    res.status(500).json({ success: false, error: 'Erreur envoi. Réessayez.' });
  }
});

/* ── Helpers ────────────────────────────────────────────────────────────── */
function sanitize(val) {
  return typeof val === 'string' ? val.trim() : '';
}

function esc(str) {
  return String(str)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#x27;');
}

/* ── Démarrage ──────────────────────────────────────────────────────────── */
app.listen(PORT, function() {
  console.log('[server] Opacorm API démarré sur le port ' + PORT);
});
