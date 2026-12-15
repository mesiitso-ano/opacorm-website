/* ════════════════════════════════════════════════════════════════════════
   HERO — pages/hero/script.js
   Logo FIXE au centre. L'orbit tourne autour.
   Éclipse : quand une carte est en avant, son z-index dépasse celui
   du logo (5) → la carte passe devant. Quand elle est en arrière,
   son z-index est < 5 → le logo la cache.
   Mis à jour : 2025-07-14
══════════════════════════════════════════════════════════════════════════ */

(function initHeroCarousel() {

  var orbit = document.getElementById('heroOrbit');
  var logo  = document.getElementById('heroLogo');
  var cards = orbit ? Array.from(orbit.querySelectorAll('.hero-card')) : [];
  var N     = cards.length;

  if (!orbit || N === 0) return;

  /* ── Paramètres ──────────────────────────────────────────────────── */
  var RADIUS = 210;    /* px — rayon de l'orbite                        */
  var SPEED  = 0.005;  /* radians/frame                                  */
  var TILT   = 20;     /* degrés d'inclinaison axe X pour l'ellipse 3D  */
  var LOGO_Z = 5;      /* z-index du logo — les cartes avant = LOGO_Z+1 */

  var angle  = 0;
  var paused = false;
  var raf    = null;

  /* ── Boucle de rendu ─────────────────────────────────────────────── */
  function render() {
    if (!paused) angle += SPEED;

    /* L'orbit tourne — le logo reste fixe en dehors */
    orbit.style.transform =
      'rotateX(' + TILT + 'deg) rotateY(' + (angle * 180 / Math.PI) + 'deg)';

    cards.forEach(function(card, i) {
      var base  = (i / N) * 360;            /* angle de base de la carte */
      var theta = angle + (i / N) * Math.PI * 2; /* position angulaire actuelle */

      /* z = cos(theta) : +1 = avant, -1 = arrière */
      var t = Math.cos(theta); /* -1 → +1 */

      /* Opacité : arrière = 0.28, avant = 1 */
      var opacity = 0.28 + ((t + 1) / 2) * 0.72;

      /* Scale : arrière = 0.70, avant = 1.08 */
      var scale = 0.70 + ((t + 1) / 2) * 0.38;

      /* Transform de la carte :
         1. rotateY(base) → place la carte à sa position angulaire
         2. translateZ(RADIUS) → pousse la carte sur le cercle
         3. translateX/Y(-50%) → centre la carte sur son ancre
         4. contre-rotation → texte toujours lisible (annule la rotation de l'orbit)
         5. scale → effet de profondeur */
      card.style.transform =
        'rotateY(' + base + 'deg) '                            +
        'translateZ(' + RADIUS + 'px) '                        +
        'translateX(-50%) translateY(-50%) '                   +
        'rotateY(' + (-angle * 180 / Math.PI - base) + 'deg) ' +
        'rotateX(' + (-TILT) + 'deg) '                        +
        'scale(' + scale.toFixed(3) + ')';

      card.style.opacity = opacity.toFixed(3);

      /* ── Éclipse ───────────────────────────────────────────────────
         t > 0  → carte en avant → z-index > LOGO_Z → passe DEVANT le logo
         t <= 0 → carte en arrière → z-index < LOGO_Z → logo la cache      */
      if (t > 0) {
        card.style.zIndex = LOGO_Z + 1; /* devant le logo */
      } else {
        card.style.zIndex = LOGO_Z - 1; /* derrière le logo */
      }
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
