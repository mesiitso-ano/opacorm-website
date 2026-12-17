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

      /* Opacité : toujours 1
         Flou : apparaît en descendant (t < 0), disparaît en remontant (t > 0) */
      var blur = t < 0 ? (-t) * 4 : 0;

      /* Scale : arrière = 0.68, avant = 1.1 */
      var scale = 0.68 + ((t + 1) / 2) * 0.42;

      card.style.transform =
        'rotateX(' + base + 'deg) '                             +
        'translateZ(' + RADIUS + 'px) '                         +
        'translateX(-50%) translateY(-50%) '                    +
        'rotateZ(' + (-LEAN) + 'deg) '                          +
        'rotateX(' + (-angle * 180 / Math.PI - base) + 'deg) ' +
        'scale(' + scale.toFixed(3) + ')';

      card.style.opacity = '1';
      card.style.filter  = blur > 0.05 ? 'blur(' + blur.toFixed(2) + 'px)' : 'none';
      card.style.zIndex  = t > 0 ? 6 : 4;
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

/* ════════════════════════════════════════════════════════════════════════
   EFFET TROU NOIR — Logo rouge se désintègre en spirale d'accrétion
   puis remonte par gravité inverse et se reforme.
   Phases : IDLE → SHATTER → ORBIT → REFORM → IDLE
══════════════════════════════════════════════════════════════════════════ */
(function initBlackHoleEffect() {

  var canvas   = document.getElementById('heroLogoCanvas');
  var imgRouge = document.querySelector('.hero-logo-rouge');
  if (!canvas || !imgRouge) return;

  var ctx = canvas.getContext('2d');

  /* ── Config ── */
  var PIXEL_STEP   = 3;      /* 1 pixel sur PIXEL_STEP — densité des particules  */
  var IDLE_PAUSE   = 2800;   /* ms entre deux cycles                             */
  var SHATTER_DUR  = 900;    /* ms désintégration vers l'anneau                  */
  var ORBIT_DUR    = 1400;   /* ms de rotation en anneau                         */
  var REFORM_DUR   = 1100;   /* ms de remontée + recollement                     */

  var particles = [];
  var phase     = 'IDLE';
  var phaseT    = 0;         /* timestamp début de phase courante                */
  var rafId     = null;

  /* Centre du logo noir dans le repère du canvas (logo rouge) :
     logo-noir  : top:0  left:0  415×415
     logo-rouge : top:125 left:20 300×300
     Centre logo noir dans repère absolu : (207, 207)
     Dans repère logo rouge : (207-20, 207-125) = (187, 82)              */
  var CX = 187;
  var CY = 82;
  var ORBIT_R_MIN = 55;   /* rayon intérieur de l'anneau                         */
  var ORBIT_R_MAX = 110;  /* rayon extérieur                                     */

  /* ── Lire les pixels du logo rouge ── */
  function sampleImage() {
    var offscreen = document.createElement('canvas');
    offscreen.width  = 300;
    offscreen.height = 300;
    var oc = offscreen.getContext('2d');

    /* crossOrigin déjà géré par Vercel (même origine) */
    oc.drawImage(imgRouge, 0, 0, 300, 300);

    var data = oc.getImageData(0, 0, 300, 300).data;
    var pts  = [];

    for (var y = 0; y < 300; y += PIXEL_STEP) {
      for (var x = 0; x < 300; x += PIXEL_STEP) {
        var i = (y * 300 + x) * 4;
        if (data[i + 3] > 40) {   /* pixel non-transparent */
          pts.push({
            /* position d'origine */
            ox: x, oy: y,
            /* couleur */
            r: data[i], g: data[i+1], b: data[i+2], a: data[i+3],
            /* position courante */
            cx: x, cy: y,
            /* position sur l'anneau (calculée au shatter) */
            tx: 0, ty: 0,
            /* angle orbital assigné */
            orbitAngle: 0,
            orbitR: 0,
            /* vitesse de rotation propre */
            orbitSpeed: 0
          });
        }
      }
    }
    return pts;
  }

  /* ── Assigner les positions orbitales ── */
  function assignOrbitPositions() {
    particles.forEach(function(p, i) {
      var angle = (i / particles.length) * Math.PI * 2;
      var r     = ORBIT_R_MIN + Math.random() * (ORBIT_R_MAX - ORBIT_R_MIN);
      p.orbitAngle = angle;
      p.orbitR     = r;
      p.orbitSpeed = (0.012 + Math.random() * 0.018) * (Math.random() < 0.5 ? 1 : -1);
    });
  }

  /* ── Easing ── */
  function easeInOut(t) { return t < 0.5 ? 2*t*t : -1+(4-2*t)*t; }
  function easeOut(t)   { return 1 - Math.pow(1 - t, 3); }
  function easeIn(t)    { return t * t * t; }

  /* ── Rendu d'une frame ── */
  function draw(now) {
    canvas.width  = 300;
    canvas.height = 300;
    ctx.clearRect(0, 0, 300, 300);

    var elapsed = now - phaseT;

    if (phase === 'SHATTER') {
      /* Particules volent de leur position d'origine vers l'anneau */
      var t = Math.min(elapsed / SHATTER_DUR, 1);
      var e = easeIn(t);

      particles.forEach(function(p) {
        var tx = CX + Math.cos(p.orbitAngle) * p.orbitR;
        var ty = CY + Math.sin(p.orbitAngle) * p.orbitR;
        p.cx = p.ox + (tx - p.ox) * e;
        p.cy = p.oy + (ty - p.oy) * e;
        ctx.fillStyle = 'rgba('+p.r+','+p.g+','+p.b+','+(p.a/255 * (0.5 + 0.5 * e)).toFixed(2)+')';
        ctx.fillRect(p.cx, p.cy, PIXEL_STEP, PIXEL_STEP);
      });

      /* Masquer le logo rouge pendant l'effet */
      imgRouge.style.opacity = '' + (1 - e).toFixed(3);

      if (t >= 1) { phaseT = now; phase = 'ORBIT'; }

    } else if (phase === 'ORBIT') {
      /* Particules tournent en anneau */
      var t2 = Math.min(elapsed / ORBIT_DUR, 1);

      particles.forEach(function(p) {
        p.orbitAngle += p.orbitSpeed;
        p.cx = CX + Math.cos(p.orbitAngle) * p.orbitR;
        p.cy = CY + Math.sin(p.orbitAngle) * p.orbitR;
        /* Trainée — particule légèrement étirée dans le sens de rotation */
        ctx.save();
        ctx.translate(p.cx + PIXEL_STEP/2, p.cy + PIXEL_STEP/2);
        ctx.rotate(p.orbitAngle + Math.PI/2);
        ctx.fillStyle = 'rgba('+p.r+','+p.g+','+p.b+',0.9)';
        ctx.fillRect(-PIXEL_STEP/2, -PIXEL_STEP, PIXEL_STEP, PIXEL_STEP * 2.2);
        ctx.restore();
      });

      if (t2 >= 1) {
        /* Figer les angles courants pour le reform */
        particles.forEach(function(p) {
          p.cx = CX + Math.cos(p.orbitAngle) * p.orbitR;
          p.cy = CY + Math.sin(p.orbitAngle) * p.orbitR;
        });
        phaseT = now;
        phase  = 'REFORM';
      }

    } else if (phase === 'REFORM') {
      /* Particules remontent par gravité inverse vers leur position d'origine */
      var t3 = Math.min(elapsed / REFORM_DUR, 1);
      var e3 = easeOut(t3);

      /* startCx/startCy mémorisés à la première frame du reform */
      if (t3 === 0 || !particles[0].reformStartX) {
        particles.forEach(function(p) {
          p.reformStartX = p.cx;
          p.reformStartY = p.cy;
        });
      }

      particles.forEach(function(p) {
        /* Arc de remontée : passe par un point bas puis remonte */
        var gravity = Math.sin(t3 * Math.PI) * 18; /* rebond vers le bas avant remontée */
        p.cx = p.reformStartX + (p.ox - p.reformStartX) * e3;
        p.cy = p.reformStartY + (p.oy - p.reformStartY) * e3 + gravity * (1 - e3);

        var alpha = (0.4 + 0.6 * e3).toFixed(2);
        ctx.fillStyle = 'rgba('+p.r+','+p.g+','+p.b+','+alpha+')';
        ctx.fillRect(p.cx, p.cy, PIXEL_STEP, PIXEL_STEP);
      });

      imgRouge.style.opacity = '' + e3.toFixed(3);

      if (t3 >= 1) {
        imgRouge.style.opacity = '1';
        ctx.clearRect(0, 0, 300, 300);
        particles.forEach(function(p) { delete p.reformStartX; });
        phase  = 'IDLE';
        phaseT = now;
      }

    } else {
      /* IDLE — on dessine rien, logo rouge visible */
      if (elapsed >= IDLE_PAUSE) {
        assignOrbitPositions();
        imgRouge.style.opacity = '1';
        phase  = 'SHATTER';
        phaseT = now;
      }
    }

    rafId = requestAnimationFrame(draw);
  }

  /* ── Init : attendre que le logo rouge soit chargé ── */
  function start() {
    try {
      particles = sampleImage();
      if (particles.length === 0) return;
      phase  = 'IDLE';
      phaseT = performance.now();
      rafId  = requestAnimationFrame(draw);
    } catch(e) {
      /* CORS ou image non chargée — on abandonne silencieusement */
    }
  }

  if (imgRouge.complete && imgRouge.naturalWidth > 0) {
    start();
  } else {
    imgRouge.addEventListener('load', start);
  }

  /* ── Nettoyage ── */
  var slotEl = document.getElementById('page-slot');
  if (slotEl) {
    var bhObs = new MutationObserver(function(mutations) {
      mutations.forEach(function(m) {
        m.removedNodes.forEach(function(node) {
          if (node.id === 'hero' || (node.contains && node.contains(canvas))) {
            cancelAnimationFrame(rafId);
            bhObs.disconnect();
          }
        });
      });
    });
    bhObs.observe(slotEl, { childList: true });
  }

})();
