/* ════════════════════════════════════════════════════════════════════════
   HERO — pages/hero/script.js
   Carrousel vertical 3D — rotation sur l'axe X.
   Les cartes montent et descendent en ellipse verticale.
   Effet éclipse : z-index dynamique (carte avant = 6, arrière = 4).
   Mis à jour : 2025-07-14
══════════════════════════════════════════════════════════════════════════ */

(function initHeroCarousel() {

  var orbit = document.getElementById('heroOrbit');
  var cards = orbit ? Array.from(orbit.querySelectorAll('.hero-card')) : [];
  var N     = cards.length;

  if (!orbit || N === 0) return;

  /* ── Paramètres ──────────────────────────────────────────────────── */
  var RADIUS = 130;    /* px — rayon vertical de l'orbite               */
  var SPEED  = 0.006;  /* radians/frame — vitesse de rotation            */
  /* Pas de TILT : rotation pure sur axe X → ellipse verticale          */

  var angle  = 0;
  var paused = false;
  var raf    = null;

  /* ── Boucle de rendu ─────────────────────────────────────────────── */
  function render() {
    if (!paused) angle += SPEED;

    /* Rotation de l'orbit sur l'axe X → carrousel vertical */
    orbit.style.transform = 'rotateX(' + (angle * 180 / Math.PI) + 'deg)';

    cards.forEach(function(card, i) {
      var base  = (i / N) * 360;              /* angle de base          */
      var theta = angle + (i / N) * Math.PI * 2; /* position actuelle  */

      /* z = sin(theta) sur l'axe X : +1 = avant, -1 = arrière
         (rotation X → z varie comme sin) */
      var t = Math.sin(theta); /* -1 → +1 */

      /* Opacité : arrière = 0.25, avant = 1 */
      var opacity = 0.25 + ((t + 1) / 2) * 0.75;

      /* Scale : arrière = 0.65, avant = 1.1 */
      var scale = 0.65 + ((t + 1) / 2) * 0.45;

      /* Transform :
         1. rotateX(base) → place la carte sur le cercle vertical
         2. translateZ(RADIUS) → rayon de l'orbite
         3. translateX/Y(-50%) → centre la carte
         4. contre-rotation X → texte toujours lisible
      */
      card.style.transform =
        'rotateX(' + base + 'deg) '                            +
        'translateZ(' + RADIUS + 'px) '                        +
        'translateX(-50%) translateY(-50%) '                   +
        'rotateX(' + (-angle * 180 / Math.PI - base) + 'deg) ' +
        'scale(' + scale.toFixed(3) + ')';

      card.style.opacity = opacity.toFixed(3);

      /* Éclipse z-index */
      card.style.zIndex = t > 0 ? 6 : 4;
    });

    raf = requestAnimationFrame(render);
  }

  /* ── Pause au survol ─────────────────────────────────────────────── */
  cards.forEach(function(card) {
    card.addEventListener('mouseenter', function() { paused = true; });
    card.addEventListener('mouseleave', function() { paused = false; });
  });

  /* ── Lancer ──────────────────────────────────────────────────────── */
  render();

  /* ── Nettoyage au changement de page ────────────────────────────── */
  var slot = document.getElementById('page-slot');
  if (slot) {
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
    observer.observe(slot, { childList: true });
  }

})();
