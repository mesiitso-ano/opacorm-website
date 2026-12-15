/* ════════════════════════════════════════════════════════════════════════
   HERO — pages/hero/script.js
   Carrousel 3D orbital autour du logo central.
   Rotation automatique continue, pause au survol d'une carte.
   Effet de profondeur : opacité + scale selon la position Z.
   Mis à jour : 2025-07-14
══════════════════════════════════════════════════════════════════════════ */

(function initHeroCarousel() {

  var orbit  = document.getElementById('heroOrbit');
  var cards  = orbit ? Array.from(orbit.querySelectorAll('.hero-card')) : [];
  var N      = cards.length;

  if (!orbit || N === 0) return;

  /* ── Paramètres de l'orbite ──────────────────────────────────────── */
  var RADIUS      = 200;   /* px — rayon de l'orbite (translateZ) */
  var SPEED       = 0.004; /* radians par frame (~0.23°/frame à 60fps) */
  var TILT        = 18;    /* degrés — inclinaison de l'axe X pour l'effet 3D */

  var angle   = 0;         /* angle courant de rotation */
  var paused  = false;     /* pause au survol */
  var raf     = null;

  /* ── Positionner les cartes en cercle ───────────────────────────── */
  cards.forEach(function(card, i) {
    var baseAngle = (i / N) * 360; /* angle de départ en degrés */
    card.dataset.base = baseAngle;
    /* translateX(-50%) + translateY(-50%) centre la carte sur son point */
    card.style.transform =
      'rotateY(' + baseAngle + 'deg) translateZ(' + RADIUS + 'px) translateX(-50%) translateY(-50%)';
  });

  /* ── Appliquer la rotation + effets de profondeur ───────────────── */
  function render() {
    if (!paused) angle += SPEED;

    /* Rotation de l'anneau complet + inclinaison */
    orbit.style.transform =
      'rotateX(' + TILT + 'deg) rotateY(' + (angle * 180 / Math.PI) + 'deg)';

    /* Effet de profondeur sur chaque carte */
    cards.forEach(function(card, i) {
      var base    = parseFloat(card.dataset.base);
      var current = (angle * 180 / Math.PI + base) % 360;
      /* Normaliser entre -180 et 180 */
      var norm = ((current % 360) + 360) % 360;
      if (norm > 180) norm -= 360;

      /* t = 0 (arrière) → 1 (avant) */
      var t = (Math.cos(norm * Math.PI / 180) + 1) / 2;

      /* Opacité : arrière = 0.35, avant = 1 */
      var opacity = 0.35 + t * 0.65;

      /* Scale : arrière = 0.75, avant = 1 */
      var scale = 0.75 + t * 0.25;

      /* Contre-rotation pour que le texte reste toujours lisible */
      var tiltRad = TILT * Math.PI / 180;
      card.style.transform =
        'rotateY(' + base + 'deg) ' +
        'translateZ(' + RADIUS + 'px) ' +
        'translateX(-50%) translateY(-50%) ' +
        'rotateY(' + (-angle * 180 / Math.PI) + 'deg) ' +
        'rotateX(' + (-TILT) + 'deg) ' +
        'scale(' + scale + ')';

      card.style.opacity = opacity;

      /* z-index CSS pour que les cartes avant passent devant le logo */
      card.style.zIndex = Math.round(t * 20);
    });

    raf = requestAnimationFrame(render);
  }

  /* ── Pause au survol ────────────────────────────────────────────── */
  cards.forEach(function(card) {
    card.addEventListener('mouseenter', function() { paused = true; });
    card.addEventListener('mouseleave', function() { paused = false; });
  });

  /* ── Lancer ─────────────────────────────────────────────────────── */
  render();

  /* ── Nettoyage quand app.js charge une autre page ───────────────── */
  /* On écoute le retrait du DOM de la section */
  var observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(m) {
      m.removedNodes.forEach(function(node) {
        if (node.id === 'hero' || (node.contains && node.contains(orbit))) {
          cancelAnimationFrame(raf);
          observer.disconnect();
        }
      });
    });
  });

  var slot = document.getElementById('page-slot');
  if (slot) {
    observer.observe(slot, { childList: true });
  }

})();
