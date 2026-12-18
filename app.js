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
    fetch('pages/' + target + '/' + target + '.html')
      .then(function(res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .then(function(html) {
        /* Extraire uniquement le fragment utile :
           Les fichiers .html sont des pages MPA complètes.
           On parse le document et on prend le contenu de #page-slot
           (le <section> à l'intérieur), pas le document entier.      */
        var fragment = html;
        try {
          var parser  = new DOMParser();
          var doc     = parser.parseFromString(html, 'text/html');
          var srcSlot = doc.getElementById('page-slot');
          if (srcSlot && srcSlot.firstElementChild) {
            fragment = srcSlot.innerHTML;
          } else if (doc.body) {
            fragment = doc.body.innerHTML;
          }
        } catch(e) { /* fallback : html brut */ }

        /* Remonter le slot en haut */
        slot.scrollTop = 0;

        /* Retirer les popups détachés dans <body> par la page précédente */
        Array.prototype.forEach.call(
          document.querySelectorAll('body > #cformDropdown'),
          function(el) { el.remove(); }
        );

        /* Injecter le FRAGMENT (pas le document entier) */
        slot.innerHTML = fragment;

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
  tag.src = 'pages/' + page + '/' + page + '.js?v=' + Date.now();
  tag.onload  = function() { if (cb) cb(); };
  tag.onerror = function() { if (cb) cb(); };
  document.body.appendChild(tag);
}

/* ── Orb animé dans le nav ────────────────────────────────────────────── */
function startOrb() {
  var canvas = document.getElementById('orbCanvas');
  if (!canvas) return;

  var SIZE = 36;
  var dpr  = window.devicePixelRatio || 1;

  /* Canvas physique = SIZE * dpr, affiché à SIZE px */
  canvas.width        = SIZE * dpr;
  canvas.height       = SIZE * dpr;
  canvas.style.width  = SIZE + 'px';
  canvas.style.height = SIZE + 'px';

  var ctx    = canvas.getContext('2d');
  ctx.scale(dpr, dpr);

  var CX     = SIZE / 2;
  var CY     = SIZE / 2;
  var R      = 13;       /* rayon de la sphère en px CSS */
  var N      = 90;       /* nombre de points */
  var golden = Math.PI * (3 - Math.sqrt(5));
  var angle  = 0;

  /* Points Fibonacci sur la sphère */
  var pts = [];
  for (var i = 0; i < N; i++) {
    var y     = 1 - (i / (N - 1)) * 2;
    var r     = Math.sqrt(Math.max(0, 1 - y * y));
    var theta = golden * i;
    pts.push({ x: Math.cos(theta) * r, y: y, z: Math.sin(theta) * r });
  }

  function draw() {
    ctx.clearRect(0, 0, SIZE, SIZE);

    var cosA = Math.cos(angle);
    var sinA = Math.sin(angle);

    /* Rotation Y + tri z croissant (arrière → avant) */
    var tr = pts.map(function(p) {
      return {
        x:  p.x * cosA - p.z * sinA,
        y:  p.y,
        z:  p.x * sinA + p.z * cosA
      };
    }).sort(function(a, b) { return a.z - b.z; });

    tr.forEach(function(p) {
      var sx = CX + p.x * R;
      var sy = CY - p.y * R;
      var t  = (p.z + 1) / 2;  /* 0=arrière → 1=avant */

      /* Rayon du point : 1px arrière, 1.8px avant */
      var pr = 1.0 + t * 0.8;

      /* Couleur : gris clair arrière → noir avant */
      var g  = Math.round(190 - t * 180);
      var a  = 0.2 + t * 0.8;

      ctx.beginPath();
      ctx.arc(sx, sy, pr, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',' + a.toFixed(2) + ')';
      ctx.fill();
    });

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

  /* Page Hero déjà présente dans le HTML statique — on la marque et charge son script */
  var slot = document.getElementById('page-slot');
  var existingSec = slot.firstElementChild;
  if (existingSec) {
    existingSec.classList.add('page-section');
  }
  current = 'hero';
  syncNav();
  loadPageScript('hero', null);
});
