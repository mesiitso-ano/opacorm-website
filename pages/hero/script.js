/* ════════════════════════════════════════════════════════════════════════
   HERO — pages/hero/script.js
   Carrousel 3D orbital — les cartes passent DEVANT le logo (éclipse)
   quand elles sont en position avant, et DERRIÈRE quand en arrière.
   Le logo est dans le même espace preserve-3d à translateZ(0).
   Mis à jour : 2025-07-14
══════════════════════════════════════════════════════════════════════════ */

(function initHeroCarousel() {

  var orbit  = document.getElementById('heroOrbit');
  var logo   = document.querySelector('.hero-logo-center');
  var cards  = orbit ? Array.from(orbit.querySelectorAll('.hero-card')) : [];
  var N      = cards.length;

  if (!orbit || N === 0) return;

  /* ── Paramètres ──────────────────────────────────────────────────── */
  var RADIUS = 210;    /* px — rayon de l'orbite                        */
  var SPEED  = 0.005;  /* radians/frame                                  */
  var TILT   = 20;     /* degrés d'inclinaison axe X (effet 3D ellipse) */

  var angle  = 0;
  var paused = false;
  var raf    = null;

  /* Déplacer le logo DANS l'orbit pour qu'il soit dans le même
     espace preserve-3d. Les cartes pourront alors passer devant. */
  if (logo && orbit) {
    orbit.appendChild(logo);
    /* Logo fixe au centre de l'orbite — translateZ(0) = plan médian */
    logo.style.position  = 'absolute';
    logo.style.top       = '0';
    logo.style.left      = '0';
    logo.style.transform = 'translateX(-50%) translateY(-50%) translateZ(0px)';
  }

  /* ── Boucle de rendu ─────────────────────────────────────────────── */
  function render() {
    if (!paused) angle += SPEED;

    /* Rotation globale de l'anneau */
    orbit.style.transform =
      'rotateX(' + TILT + 'deg) rotateY(' + (angle * 180 / Math.PI) + 'deg)';

    cards.forEach(function(card, i) {
      var base = (i / N) * 360; /* angle de départ de cette carte */

      /* Position angulaire actuelle dans l'orbite (en radians) */
      var theta = angle + (i / N) * Math.PI * 2;

      /* Coordonnées 3D sur le cercle */
      var x = Math.sin(theta) * RADIUS;
      var z = Math.cos(theta) * RADIUS;

      /* t = profondeur normalisée : -1 (arrière) → +1 (avant) */
      var t = z / RADIUS; /* cos(theta) : -1 à +1 */

      /* Opacité : arrière = 0.3, avant = 1 */
      var opacity = 0.3 + ((t + 1) / 2) * 0.7;

      /* Scale : arrière = 0.72, avant = 1.05 (légèrement plus grand en avant) */
      var scale = 0.72 + ((t + 1) / 2) * 0.33;

      /* Positionner la carte :
         - rotateY annule la rotation globale de l'orbit pour que
           le texte reste lisible (contre-rotation)
         - translateZ place la carte en avant ou en arrière du logo */
      card.style.transform =
        'rotateY(' + base + 'deg) '                      +
        'translateZ(' + RADIUS + 'px) '                  +
        'translateX(-50%) translateY(-50%) '              +
        'rotateY(' + (-angle * 180 / Math.PI - base) + 'deg) ' +
        'rotateX(' + (-TILT) + 'deg) '                   +
        'scale(' + scale.toFixed(3) + ')';

      card.style.opacity = opacity.toFixed(3);

      /* z-index CSS : cartes en avant (z > 0) passent devant le logo
         Le logo est à z-index 0 implicitement.
         On utilise des valeurs entre -10 et +10. */
      var zi = Math.round(t * 10);
      card.style.zIndex = zi;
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
