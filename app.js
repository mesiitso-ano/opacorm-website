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

/* ── Orb animé dans le nav — WebGL Three.js ──────────────────────────── */
function startOrb() {
  var canvas = document.getElementById('orbCanvas');
  if (!canvas || typeof THREE === 'undefined') return;

  var SIZE = 36;
  canvas.width  = SIZE;
  canvas.height = SIZE;
  canvas.style.width  = SIZE + 'px';
  canvas.style.height = SIZE + 'px';

  /* ── Renderer WebGL sur le canvas existant ───────────────────────── */
  var renderer = new THREE.WebGLRenderer({
    canvas:    canvas,
    antialias: true,
    alpha:     true
  });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setSize(SIZE, SIZE);
  renderer.setClearColor(0x000000, 0);

  /* ── Scène + caméra orthographique ──────────────────────────────── */
  var scene  = new THREE.Scene();
  var camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.position.z = 2;

  /* ── Points distribués sur une sphère (Fibonacci) ───────────────── */
  var N      = 180;
  var R      = 0.82;
  var golden = Math.PI * (3 - Math.sqrt(5));

  var positions = new Float32Array(N * 3);
  var sizes     = new Float32Array(N);
  var alphas    = new Float32Array(N);

  for (var i = 0; i < N; i++) {
    var y     = 1 - (i / (N - 1)) * 2;
    var r     = Math.sqrt(Math.max(0, 1 - y * y));
    var theta = golden * i;
    positions[i * 3]     = Math.cos(theta) * r * R;
    positions[i * 3 + 1] = y * R;
    positions[i * 3 + 2] = Math.sin(theta) * r * R;
    sizes[i]  = 1;
    alphas[i] = 1;
  }

  var geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSize',    new THREE.BufferAttribute(sizes,     1));
  geometry.setAttribute('aAlpha',   new THREE.BufferAttribute(alphas,    1));

  /* ── Shaders — ronds parfaits, dégradé profondeur ───────────────── */
  var vertexShader = [
    'attribute float aSize;',
    'attribute float aAlpha;',
    'varying float vDepth;',
    'varying float vAlpha;',
    'void main() {',
    '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
    '  vDepth = (position.z / 0.82 + 1.0) / 2.0;',
    '  vAlpha = aAlpha;',
    '  gl_PointSize = 2.5 + vDepth * 3.5;',
    '  gl_Position = projectionMatrix * mvPos;',
    '}'
  ].join('\n');

  var fragmentShader = [
    'varying float vDepth;',
    'varying float vAlpha;',
    'void main() {',
    '  vec2 uv = gl_PointCoord - vec2(0.5);',
    '  float d = dot(uv, uv);',
    '  if (d > 0.25) discard;',              /* cercle parfait */
    '  float edge = 1.0 - smoothstep(0.18, 0.25, d);',
    '  float gray = 0.85 - vDepth * 0.82;',  /* blanc arrière → noir avant */
    '  gl_FragColor = vec4(gray, gray, gray, edge * vAlpha);',
    '}'
  ].join('\n');

  var material = new THREE.ShaderMaterial({
    vertexShader:   vertexShader,
    fragmentShader: fragmentShader,
    transparent:    true,
    depthWrite:     false
  });

  var points = new THREE.Points(geometry, material);
  scene.add(points);

  /* ── Boucle de rendu ─────────────────────────────────────────────── */
  function animate() {
    requestAnimationFrame(animate);
    points.rotation.y += 0.012;
    renderer.render(scene, camera);
  }

  animate();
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

  /* Lancer l'orb — attendre que Three.js soit chargé */
  if (typeof THREE !== 'undefined') {
    startOrb();
  } else {
    var threeScript = document.querySelector('script[src*="three"]');
    if (threeScript) {
      threeScript.addEventListener('load', startOrb);
    }
  }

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
