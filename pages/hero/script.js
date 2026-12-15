/* ════════════════════════════════════════════════════════════════════════
   HERO — pages/hero/script.js
   Carrousel vertical 3D incliné 5° vers la gauche.
   Opacité : pleine dès que la carte monte (moitié avant),
             disparaît progressivement seulement dans la moitié arrière.
   Mis à jour : 2025-07-14
══════════════════════════════════════════════════════════════════════════ */

(function initHeroCarousel() {

  var orbit = document.getElementById('heroOrbit');
  var cards = orbit ? Array.from(orbit.querySelectorAll('.hero-card')) : [];
  var N     = cards.length;

  if (!orbit || N === 0) return;

  /* ── Paramètres ──────────────────────────────────────────────────── */
  var RADIUS = 130;    /* px — rayon de l'orbite verticale              */
  var SPEED  = 0.006;  /* radians/frame                                  */
  var TILT_X = 0;      /* rotation X pure = carrousel vertical           */
  var LEAN   = -5;     /* degrés d'inclinaison vers la gauche (axe Z)   */

  var angle  = 0;
  var paused = false;
  var raf    = null;

  /* ── Boucle de rendu ─────────────────────────────────────────────── */
  function render() {
    if (!paused) angle += SPEED;

    /* Rotation X = carrousel vertical + inclinaison Z fixe vers gauche */
    orbit.style.transform =
      'rotateZ(' + LEAN + 'deg) rotateX(' + (angle * 180 / Math.PI) + 'deg)';

    cards.forEach(function(card, i) {
      var base  = (i / N) * 360;
      var theta = angle + (i / N) * Math.PI * 2;

      /* sin(theta) pour rotation X :
         +1 = avant (haut du cycle) → carte visible
         -1 = arrière (bas du cycle) → carte cachée              */
      var t = Math.sin(theta); /* -1 → +1 */

      /* Opacité :
         - Moitié avant (t > 0) → opaque à 100%
         - Moitié arrière (t < 0) → fondu de 1 → 0.15          */
      var opacity;
      if (t >= 0) {
        opacity = 1;
      } else {
        /* t va de 0 à -1 → opacity va de 1 à 0.15 */
        opacity = 1 + t * 0.85; /* 1 - |t| * 0.85 */
      }

      /* Scale : arrière = 0.68, avant = 1.1 */
      var scale = 0.68 + ((t + 1) / 2) * 0.42;

      /* Contre-rotation X pour que le texte reste lisible
         + annulation de l'inclinaison Z pour que la carte soit droite */
      card.style.transform =
        'rotateX(' + base + 'deg) '                             +
        'translateZ(' + RADIUS + 'px) '                         +
        'translateX(-50%) translateY(-50%) '                    +
        'rotateZ(' + (-LEAN) + 'deg) '                          +
        'rotateX(' + (-angle * 180 / Math.PI - base) + 'deg) ' +
        'scale(' + scale.toFixed(3) + ')';

      card.style.opacity  = opacity.toFixed(3);
      card.style.zIndex   = t > 0 ? 6 : 4;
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
