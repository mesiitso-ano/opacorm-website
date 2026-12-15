/* ════════════════════════════════════════════════════════════════════════
   api/server.js — Backend Opacorm
   Stack : Express + Multer (fichiers joints) + Nodemailer (Gmail SMTP)
   Déploiement : Render (Web Service, startCommand: node server.js)

   Variables d'environnement à configurer dans le dashboard Render :
     SMTP_HOST       — smtp.gmail.com
     SMTP_PORT       — 587
     SMTP_USER       — ton-adresse@gmail.com
     SMTP_PASS       — mot-de-passe d'application Gmail (16 caractères)
     DEST_EMAIL      — dommesiitsobonaventure@opacorm.com
     ALLOWED_ORIGIN  — https://opacorm.vercel.app
     PORT            — (optionnel, Render le définit lui-même)

   Mis à jour : 2025-07-14
══════════════════════════════════════════════════════════════════════════ */

'use strict';

var express    = require('express');
var cors       = require('cors');
var multer     = require('multer');
var nodemailer = require('nodemailer');
var path       = require('path');

/* ── Config ────────────────────────────────────────────────────────────── */
var PORT           = process.env.PORT           || 3000;
var SMTP_HOST      = process.env.SMTP_HOST      || 'smtp.gmail.com';
var SMTP_PORT      = parseInt(process.env.SMTP_PORT || '587', 10);
var SMTP_USER      = process.env.SMTP_USER;
var SMTP_PASS      = process.env.SMTP_PASS;
var DEST_EMAIL     = process.env.DEST_EMAIL;
var ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || 'https://opacorm.vercel.app';

if (!SMTP_USER || !SMTP_PASS || !DEST_EMAIL) {
  console.error('[server] Variables SMTP_USER, SMTP_PASS et DEST_EMAIL requises.');
  process.exit(1);
}

/* ── Express ───────────────────────────────────────────────────────────── */
var app = express();

app.use(cors({
  origin: function(origin, cb) {
    /* Autoriser les requêtes sans origin (Postman, tests locaux) + l'origine Vercel */
    if (!origin || origin === ALLOWED_ORIGIN) {
      return cb(null, true);
    }
    /* En développement local, autoriser localhost */
    if (origin && origin.startsWith('http://localhost')) {
      return cb(null, true);
    }
    cb(new Error('CORS refusé pour : ' + origin));
  },
  methods: ['POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type']
}));

app.use(express.json({ limit: '1mb' }));

/* ── Multer — stockage en mémoire (Render n'a pas de disque persistant) ── */
var upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, /* 10 Mo par fichier */
    files: 10                    /* 10 fichiers max */
  }
});

/* ── Nodemailer transporter ────────────────────────────────────────────── */
var transporter = nodemailer.createTransport({
  host:   SMTP_HOST,
  port:   SMTP_PORT,
  secure: SMTP_PORT === 465,
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS
  }
});

/* ── Health check ──────────────────────────────────────────────────────── */
app.get('/', function(req, res) {
  res.json({ status: 'ok', service: 'opacorm-api' });
});

/* ── POST /send ────────────────────────────────────────────────────────── */
app.post('/send', upload.array('files', 10), function(req, res) {
  var nom       = sanitize(req.body.nom);
  var prenom    = sanitize(req.body.prenom);
  var email     = sanitize(req.body.email);
  var telephone = sanitize(req.body.telephone);
  var objet     = sanitize(req.body.objet);
  var message   = req.body.message || ''; /* HTML depuis contenteditable */
  var files     = req.files || [];

  /* ── Validation minimale ──────────────────────────────────────── */
  if (!nom || !prenom || !email || !objet) {
    return res.status(400).json({ success: false, error: 'Champs obligatoires manquants.' });
  }

  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRe.test(email)) {
    return res.status(400).json({ success: false, error: 'Adresse email invalide.' });
  }

  /* ── Corps HTML de l'email ────────────────────────────────────── */
  var html = [
    '<!DOCTYPE html><html><head><meta charset="UTF-8"><style>',
    'body{font-family:Arial,sans-serif;font-size:14px;color:#222;line-height:1.6}',
    'table{border-collapse:collapse;width:100%;max-width:600px;margin-bottom:24px}',
    'td{padding:8px 12px;border:1px solid #e0e0e0}',
    'td:first-child{font-weight:bold;background:#f5f5f5;width:130px}',
    '.message-box{border:1px solid #e0e0e0;border-radius:8px;padding:16px;background:#fafafa;max-width:600px}',
    '</style></head><body>',
    '<h2 style="margin-bottom:20px">Nouveau message depuis opacorm.com</h2>',
    '<table>',
    '<tr><td>Nom</td><td>' + esc(nom) + '</td></tr>',
    '<tr><td>Prénom</td><td>' + esc(prenom) + '</td></tr>',
    '<tr><td>Email</td><td><a href="mailto:' + esc(email) + '">' + esc(email) + '</a></td></tr>',
    '<tr><td>Téléphone</td><td>' + (telephone ? esc(telephone) : '—') + '</td></tr>',
    '<tr><td>Objet</td><td>' + esc(objet) + '</td></tr>',
    '</table>',
    '<h3 style="margin-bottom:10px">Message</h3>',
    '<div class="message-box">' + message + '</div>',
    files.length > 0 ? '<p style="margin-top:16px;color:#555">' + files.length + ' pièce(s) jointe(s) ci-dessous.</p>' : '',
    '</body></html>'
  ].join('');

  /* ── Pièces jointes ───────────────────────────────────────────── */
  var attachments = files.map(function(f) {
    return {
      filename: f.originalname,
      content:  f.buffer,
      contentType: f.mimetype
    };
  });

  /* ── Options email ────────────────────────────────────────────── */
  var mailOptions = {
    from:        '"Site Opacorm" <' + SMTP_USER + '>',
    to:          DEST_EMAIL,
    replyTo:     email,
    subject:     '[Opacorm] ' + objet + ' — ' + prenom + ' ' + nom,
    html:        html,
    attachments: attachments
  };

  /* ── Envoi ────────────────────────────────────────────────────── */
  transporter.sendMail(mailOptions, function(err, info) {
    if (err) {
      console.error('[server] Erreur envoi email:', err.message);
      return res.status(500).json({ success: false, error: 'Erreur SMTP. Réessayez.' });
    }
    console.log('[server] Email envoyé:', info.messageId);
    res.json({ success: true, messageId: info.messageId });
  });
});

/* ── Helpers ────────────────────────────────────────────────────────────── */
function sanitize(val) {
  return typeof val === 'string' ? val.trim() : '';
}

/* Échapper les caractères HTML dans les données utilisateur */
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
