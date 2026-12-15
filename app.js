/* ════════════════════════════════════════════════════════════════════════
   app.js — Navigation globale + orb
   Logique par page dans pages/<page>/script.js
══════════════════════════════════════════════════════════════════════════ */

var SECTIONS = ['hero', 'about', 'products', 'contact'];
var current = 0;
var isAnimating = false;

function goTo(target) {
  var idx = typeof target === 'number' ? target : SECTIONS.indexOf(target);
  if (idx < 0 || idx >= SECTIONS.length || idx === current || isAnimating) return;

  isAnimating = true;
  var dir = idx > current ? 'up' : 'down';

  var pages = document.querySelectorAll('.page');
  var dots  = document.querySelectorAll('.dot');
  var btns  = document.querySelectorAll('.nav-btn');

  pages[current].classList.remove('active');
  pages[current].classList.add(dir === 'up' ? 'exit-up' : 'exit-down');

  current = idx;
  pages[current].classList.remove('exit-up', 'exit-down');
  pages[current].classList.add('active');

  dots.forEach(function(d, i) {
    d.classList.toggle('active', i === current);
  });

  btns.forEach(function(b) {
    b.classList.toggle('active', b.dataset.goto === SECTIONS[current]);
  });

  // Fermer les panneaux produits si on change de page
  document.querySelectorAll('.app-panel').forEach(function(p) {
    p.classList.remove('open');
  });
  document.querySelectorAll('.panel-overlay').forEach(function(o) {
    o.classList.remove('open');
  });

  setTimeout(function() {
    pages.forEach(function(p, i) {
      if (i !== current) p.classList.remove('exit-up', 'exit-down');
    });
    isAnimating = false;
  }, 400);
}

function startOrb() {
  var canvas = document.getElementById('orbCanvas');
  if (!canvas) return;

  var ctx = canvas.getContext('2d');
  var W = canvas.width;
  var H = canvas.height;
  var R = 14;
  var N = 140;
  var angle = 0;
  var golden = Math.PI * (3 - Math.sqrt(5));

  var pts = [];
  for (var i = 0; i < N; i++) {
    var y = 1 - (i / (N - 1)) * 2;
    var r = Math.sqrt(1 - y * y);
    var theta = golden * i;
    pts.push({ x: Math.cos(theta) * r, y: y, z: Math.sin(theta) * r });
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    var cos = Math.cos(angle);
    var sin = Math.sin(angle);

    var tr = pts.map(function(p) {
      return {
        x: p.x * cos - p.z * sin,
        y: p.y,
        z: p.x * sin + p.z * cos
      };
    }).sort(function(a, b) { return a.z - b.z; });

    tr.forEach(function(p) {
      var sx = W / 2 + p.x * R;
      var sy = H / 2 - p.y * R;
      var t = (p.z + 1) / 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 0.5 + t * 1.4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(10,10,10,' + (0.12 + t * 0.88).toFixed(2) + ')';
      ctx.fill();
    });

    angle += 0.014;
    requestAnimationFrame(draw);
  }

  draw();
}

document.addEventListener('DOMContentLoaded', function() {
  // Init page active
  document.querySelectorAll('.page')[0].classList.add('active');
  document.querySelectorAll('.dot')[0].classList.add('active');
  var firstBtn = document.querySelector('.nav-btn[data-goto=hero]');
  if (firstBtn) firstBtn.classList.add('active');

  // Boutons de navigation
  document.querySelectorAll('[data-goto]').forEach(function(el) {
    el.addEventListener('click', function(e) {
      e.preventDefault();
      goTo(el.dataset.goto);
    });
  });

  // Menu burger mobile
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

  // Orb animé
  startOrb();
});
