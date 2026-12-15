/* ════════════════════════════════════════════════════════════════════════
   app.js — Navigation SPA par fetch injection + orb
   Chaque page est un fragment HTML dans pages/<page>/section.html
   Le script de chaque page est chargé dynamiquement après injection.
   Mis à jour : 2025-07-14
══════════════════════════════════════════════════════════════════════════ */

var PAGES    = ['hero', 'about', 'products', 'contact'];
var current  = 'hero';
var busy     = false;

/* ── Navigation vers une page ─────────────────────────────────────────── */
function goTo(target) {
  if (!target || target === current || busy) return;
  if (PAGES.indexOf(target) === -1) return;

  busy = true;
  var prev = current;
  var dir  = PAGES.indexOf(target) > PAGES.indexOf(prev) ? 'up' : 'down';

  var slot = document.getElementById('page-slot');
  var existing = slot.firstElementChild;

  /* Animer la sortie du contenu actuel */
  function inject() {
    fetch('pages/' + target + '/section.html')
      .then(function(res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .then(function(html) {
        /* Remonter le slot en haut */
        slot.scrollTop = 0;

        /* Injecter le nouveau contenu */
        slot.innerHTML = html;

        /* Marquer comme fragment de page (pour l'animation CSS) */
        var newSection = slot.firstElementChild;
        if (newSection) {
          newSection.classList.add('page-section');
          /* Force reflow pour que l'animation se déclenche */
          void newSection.offsetHeight;
        }

        /* Mettre à jour l'état courant */
        current = target;
        syncNav();

        /* Charger le script de la page */
        loadPageScript(target, function() {
          busy = false;
        });
      })
      .catch(function(err) {
        console.error('[app.js] Impossible de charger', target, err);
        busy = false;
      });
  }

  if (existing) {
    existing.classList.add(dir === 'up' ? 'exit-up' : 'exit-down');
    /* Attendre la fin de l'animation de sortie (280ms défini dans styles.css) */
    setTimeout(inject, 280);
  } else {
    inject();
  }
}

/* ── Synchroniser nav-btn et dots avec la page courante ──────────────── */
function syncNav() {
  document.querySelectorAll('.nav-btn').forEach(function(b) {
    b.classList.toggle('active', b.dataset.goto === current);
  });
  document.querySelectorAll('.dot').forEach(function(d) {
    d.classList.toggle('active', d.dataset.goto === current);
  });
}

/* ── Charger dynamiquement le script d'une page ──────────────────────── */
/* On supprime l'ancien tag pour forcer la ré-exécution à chaque visite   */
function loadPageScript(page, cb) {
  var oldTag = document.getElementById('page-script-' + page);
  if (oldTag) oldTag.remove();

  var tag = document.createElement('script');
  tag.id  = 'page-script-' + page;
  tag.src = 'pages/' + page + '/script.js?v=' + Date.now();
  tag.onload  = function() { if (cb) cb(); };
  tag.onerror = function() { if (cb) cb(); };
  document.body.appendChild(tag);
}

/* ── Orb animé dans le nav ────────────────────────────────────────────── */
function startOrb() {
  var canvas = document.getElementById('orbCanvas');
  if (!canvas) return;

  var ctx = canvas.getContext('2d');
  var W   = canvas.width;
  var H   = canvas.height;
  var CX  = W / 2;
  var CY  = H / 2;
  var R   = 14;      /* rayon de la sphère en px */

  /* Source de lumière — coin haut gauche */
  var LX = -0.6;
  var LY = -0.7;
  var LZ =  0.4;
  var Llen = Math.sqrt(LX*LX + LY*LY + LZ*LZ);
  LX /= Llen; LY /= Llen; LZ /= Llen;

  var angle = 0;

  /* ── Méridiens et parallèles — grille sphérique ───────────────────
     On génère des lignes de latitude et longitude pour donner
     l'impression d'un globe solide qui tourne.                       */
  var MERIDIANS  = 10;   /* lignes verticales */
  var PARALLELS  = 7;    /* lignes horizontales */
  var PTS_LINE   = 48;   /* points par ligne */

  /* Génère les points d'une ligne */
  function meridian(m) {
    var phi = (m / MERIDIANS) * Math.PI * 2;
    var pts = [];
    for (var j = 0; j <= PTS_LINE; j++) {
      var theta = (j / PTS_LINE) * Math.PI; /* 0 → π (pôle à pôle) */
      pts.push({
        x: Math.sin(theta) * Math.cos(phi),
        y: Math.cos(theta),
        z: Math.sin(theta) * Math.sin(phi)
      });
    }
    return pts;
  }

  function parallel(p) {
    var theta = ((p + 1) / (PARALLELS + 1)) * Math.PI; /* évite les pôles */
    var sinT  = Math.sin(theta);
    var cosT  = Math.cos(theta);
    var pts   = [];
    for (var j = 0; j <= PTS_LINE; j++) {
      var phi = (j / PTS_LINE) * Math.PI * 2;
      pts.push({
        x: sinT * Math.cos(phi),
        y: cosT,
        z: sinT * Math.sin(phi)
      });
    }
    return pts;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    var cosA = Math.cos(angle);
    var sinA = Math.sin(angle);

    /* Rotation Y sur chaque point */
    function rot(p) {
      return {
        x: p.x * cosA - p.z * sinA,
        y: p.y,
        z: p.x * sinA + p.z * cosA
      };
    }

    /* ── Sphère solide — remplissage radial ──────────────────────────
       On dessine un dégradé radial qui simule lumière + ombre         */
    var grd = ctx.createRadialGradient(
      CX - R * 0.35, CY - R * 0.35, R * 0.05,  /* point lumineux */
      CX,            CY,            R            /* bord de la sphère */
    );
    grd.addColorStop(0,   'rgba(255,255,255,0.95)'); /* reflet blanc */
    grd.addColorStop(0.25,'rgba(80,80,80,0.92)');    /* gris moyen   */
    grd.addColorStop(0.65,'rgba(28,28,28,0.95)');    /* sombre       */
    grd.addColorStop(1,   'rgba(8,8,8,0.98)');       /* bord noir    */

    ctx.beginPath();
    ctx.arc(CX, CY, R, 0, Math.PI * 2);
    ctx.fillStyle = grd;
    ctx.fill();

    /* ── Grille de méridiens et parallèles ──────────────────────────
       Tracée par-dessus le fond pour l'effet globe qui tourne        */
    function drawLines(lines) {
      lines.forEach(function(line) {
        var rots = line.map(rot);

        /* Calculer la visibilité de la ligne selon le z moyen */
        var zSum = rots.reduce(function(s, p) { return s + p.z; }, 0);
        var zAvg = zSum / rots.length;

        /* Luminosité selon la normale et la lumière */
        var bright = Math.max(0, zAvg * 0.5 + 0.5);

        /* Les lignes côté sombre sont très discrètes */
        var alpha = 0.04 + bright * 0.22;

        ctx.beginPath();
        var started = false;
        rots.forEach(function(p) {
          var sx = CX + p.x * R;
          var sy = CY - p.y * R;
          if (!started) { ctx.moveTo(sx, sy); started = true; }
          else ctx.lineTo(sx, sy);
        });
        ctx.strokeStyle = 'rgba(255,255,255,' + alpha.toFixed(3) + ')';
        ctx.lineWidth   = 0.6;
        ctx.stroke();
      });
    }

    /* Construire les lignes */
    var mLines = [];
    for (var m = 0; m < MERIDIANS; m++) mLines.push(meridian(m));

    var pLines = [];
    for (var p = 0; p < PARALLELS; p++) pLines.push(parallel(p));

    drawLines(mLines);
    drawLines(pLines);

    /* ── Reflet spéculaire — petit point brillant ────────────────── */
    var specGrd = ctx.createRadialGradient(
      CX - R * 0.38, CY - R * 0.40, 0,
      CX - R * 0.38, CY - R * 0.40, R * 0.42
    );
    specGrd.addColorStop(0,   'rgba(255,255,255,0.72)');
    specGrd.addColorStop(0.5, 'rgba(255,255,255,0.18)');
    specGrd.addColorStop(1,   'rgba(255,255,255,0)');

    ctx.beginPath();
    ctx.arc(CX, CY, R, 0, Math.PI * 2);
    ctx.fillStyle = specGrd;
    ctx.fill();

    /* ── Halo d'ombre portée sous la sphère ─────────────────────── */
    var shadowGrd = ctx.createRadialGradient(
      CX + 2, CY + R + 2, 0,
      CX + 2, CY + R + 2, R * 0.8
    );
    shadowGrd.addColorStop(0,   'rgba(0,0,0,0.18)');
    shadowGrd.addColorStop(1,   'rgba(0,0,0,0)');

    ctx.beginPath();
    ctx.ellipse(CX + 2, CY + R + 1, R * 0.75, R * 0.22, 0, 0, Math.PI * 2);
    ctx.fillStyle = shadowGrd;
    ctx.fill();

    angle += 0.012;
    requestAnimationFrame(draw);
  }

  draw();
}

/* ── Init ──────────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', function() {

  /* Brancher tous les boutons [data-goto] */
  document.addEventListener('click', function(e) {
    var el = e.target.closest('[data-goto]');
    if (!el) return;
    e.preventDefault();
    goTo(el.dataset.goto);
  });

  /* Menu burger mobile */
  var toggle = document.getElementById('navToggle');
  var links  = document.querySelector('.nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', function() {
      links.classList.toggle('open');
    });
    links.querySelectorAll('button').forEach(function(b) {
      b.addEventListener('click', function() {
        links.classList.remove('open');
      });
    });
  }

  /* Lancer l'orb */
  startOrb();

  /* Charger la page Hero au démarrage */
  var slot = document.getElementById('page-slot');
  fetch('pages/hero/section.html')
    .then(function(res) { return res.text(); })
    .then(function(html) {
      slot.innerHTML = html;
      var sec = slot.firstElementChild;
      if (sec) sec.classList.add('page-section');
      current = 'hero';
      syncNav();
      loadPageScript('hero', null);
    })
    .catch(function(err) {
      console.error('[app.js] Erreur chargement Hero', err);
    });
});
