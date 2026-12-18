/* === BLACKHOLE WEBGL === */
﻿/*
 * blackhole.js — WebGL pur, zero dependance
 * S3   hash / noise / fbm / etoiles / nebuleuse
 * S4   raymarching + courbure Schwarzschild
 * S5.1 intersection disque Y=0
 * S5.2 corps noir LUT Mitchell Charity
 * S5.3 adoucissement des bords
 * S5.4 beaming Doppler relativiste
 * S5.5 turbulence FBM anisotrope keplerienne
 * S5.6 temps cyclique avec fondu enchaine
 * S5.7 composition alpha avant-arriere
 */
(function () {

  var canvas = document.querySelector('[data-blackhole]') || document.getElementById('c');
  var gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
  if (!gl) {
    canvas.style.display = 'none';
    var fb = document.getElementById('bh-fallback');
    if (fb) fb.classList.add('active');
    var lbl = document.getElementById('label');
    if (lbl) lbl.textContent = 'GPU indisponible';
    return;
  }

  var uRes, uTime, uCam;

  function draw(t, cx, cy, cz) {
    if (uRes)  gl.uniform2f(uRes,  canvas.width, canvas.height);
    if (uTime) gl.uniform1f(uTime, t);
    if (uCam)  gl.uniform3f(uCam,  cx, cy, cz);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function resize() {
    var full = !canvas.dataset.blackhole || canvas.dataset.blackhole === 'fullscreen';
    canvas.width  = full ? window.innerWidth  : canvas.offsetWidth;
    canvas.height = full ? window.innerHeight : canvas.offsetHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  window.addEventListener('resize', resize);

  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

  var FSlines = [
    'precision highp float;',
    'uniform float uT;',
    'uniform vec2  uR;',
    'uniform vec3  uCam;',
    'float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}',
    'vec2 h22(vec2 p){return vec2(fract(sin(dot(p,vec2(127.1,311.7)))*43758.5),fract(sin(dot(p,vec2(269.5,183.3)))*43758.5));}',
    'float h31(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}',
    'float n3(vec3 p){',
    '  vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);',
    '  float a=h31(i),b=h31(i+vec3(1,0,0)),c=h31(i+vec3(0,1,0)),d=h31(i+vec3(1,1,0));',
    '  float e=h31(i+vec3(0,0,1)),g=h31(i+vec3(1,0,1)),hv=h31(i+vec3(0,1,1)),k=h31(i+vec3(1,1,1));',
    '  return mix(mix(mix(a,b,u.x),mix(c,d,u.x),u.y),mix(mix(e,g,u.x),mix(hv,k,u.x),u.y),u.z);}',
    'float fbm4(vec3 p){',
    '  float v=0.0,a=0.5;',
    '  v+=n3(p)*a;p*=2.1;a*=0.5;',
    '  v+=n3(p)*a;p*=2.1;a*=0.5;',
    '  v+=n3(p)*a;p*=2.1;a*=0.5;',
    '  v+=n3(p)*a;return v;}',
    /* fbm8 : 8 octaves pour grain ultra-fin type particules */
    'float fbm8(vec3 p){',
    '  float v=0.0,a=0.5;',
    '  v+=n3(p)*a;p*=2.3;a*=0.48;',
    '  v+=n3(p)*a;p*=2.3;a*=0.48;',
    '  v+=n3(p)*a;p*=2.3;a*=0.48;',
    '  v+=n3(p)*a;p*=2.3;a*=0.48;',
    '  v+=n3(p)*a;p*=2.3;a*=0.48;',
    '  v+=n3(p)*a;p*=2.3;a*=0.48;',
    '  v+=n3(p)*a;p*=2.3;a*=0.48;',
    '  v+=n3(p)*a;return v;}',
    'float stars(vec3 rd){',
    '  float th=atan(rd.z,rd.x),ph=asin(clamp(rd.y,-1.,1.));',
    '  vec2 sc=vec2(th,ph)*70.,cell=floor(sc),uv=fract(sc);',
    '  float prob=step(0.80,h21(cell));',
    '  vec2 sp=h22(cell+42.)*0.8+0.1;',
    '  float d=length(uv-sp),sz=h21(cell+100.)*.025+.008;',
    '  return (smoothstep(sz,0.,d)+smoothstep(sz*1.5,0.,d)*.15)*prob;}',
    'float nebula(vec3 rd){',
    '  float n1=fbm4(rd*1.8),n2=fbm4(rd*3.2+vec3(5,0,0));',
    '  return clamp(n1*.14+n2*.07,0.,.25);}',
    'vec3 blackbody(float T){',
    '  T=clamp(T,1000.,10000.);',
    '  vec3 c0=vec3(1.000,0.034,0.000);',
    '  vec3 c1=vec3(1.000,0.265,0.003);',
    '  vec3 c2=vec3(1.000,0.487,0.141);',
    '  vec3 c3=vec3(1.000,0.664,0.358);',
    '  vec3 c4=vec3(1.000,0.799,0.604);',
    '  vec3 c5=vec3(1.000,0.902,0.847);',
    '  vec3 c6=vec3(1.000,0.944,0.962);',
    '  vec3 c7=vec3(0.934,0.915,1.000);',
    '  vec3 c8=vec3(0.787,0.819,1.000);',
    '  vec3 c9=vec3(0.627,0.704,1.000);',
    '  if(T<2000.) return mix(c0,c1,(T-1000.)/1000.);',
    '  if(T<3000.) return mix(c1,c2,(T-2000.)/1000.);',
    '  if(T<4000.) return mix(c2,c3,(T-3000.)/1000.);',
    '  if(T<5000.) return mix(c3,c4,(T-4000.)/1000.);',
    '  if(T<6000.) return mix(c4,c5,(T-5000.)/1000.);',
    '  if(T<6500.) return mix(c5,c6,(T-6000.)/500.);',
    '  if(T<7000.) return mix(c6,c7,(T-6500.)/500.);',
    '  if(T<8000.) return mix(c7,c8,(T-7000.)/1000.);',
    '             return mix(c8,c9,(T-8000.)/2000.);}',
    'float diskTurb(float hitR,float angle,float t){',
    '  float cyc=14.0;',
    '  float ct=mod(t,cyc);',
    '  float blend=ct/cyc;',
    '  float speed=0.5;',
    '  float ph1=ct*speed/pow(hitR,1.5);',
    '  float ph2=(ct+cyc)*speed/pow(hitR,1.5);',
    /* arcs tres allonges : scale petit = anneaux larges, stretch grand = coups de pinceau */
    '  float scale=0.28,stretch=10.0;',
    '  vec3 nc1=vec3(hitR*scale,cos(angle+ph1)/stretch,sin(angle+ph1)/stretch);',
    '  vec3 nc2=vec3(hitR*scale,cos(angle+ph2)/stretch,sin(angle+ph2)/stretch);',
    /* deux couches de fbm a des echelles differentes pour des arcs fins sur fond large */
    '  float t1=mix(fbm4(nc2),fbm4(nc1),blend);',
    '  vec3 nc1b=vec3(hitR*scale*2.2,cos(angle+ph1*1.3)/(stretch*0.4),sin(angle+ph1*1.3)/(stretch*0.4));',
    '  vec3 nc2b=vec3(hitR*scale*2.2,cos(angle+ph2*1.3)/(stretch*0.4),sin(angle+ph2*1.3)/(stretch*0.4));',
    '  float t2=mix(fbm4(nc2b),fbm4(nc1b),blend);',
    '  return t1*0.65+t2*0.35;}',
    'vec4 diskSample(float hitR,vec3 hitPos,float t,vec3 rayDir){',
    '  float innerR=2.6,outerR=18.0;',
    '  float rn=clamp((hitR-innerR)/(outerR-innerR),0.,1.);',
    '  float edge=smoothstep(0.,.08,rn)*smoothstep(1.,.75,rn);',
    '  float angle=atan(hitPos.z,hitPos.x);',
    '  float turb=diskTurb(hitR,angle,t);',
    '  float ring=pow(clamp(turb,0.,1.),1.1);',
    '  float tempK=10000.*pow(innerR/hitR,0.75);',
    '  float heat=clamp((tempK-1000.)/9000.,0.,1.);',
    '  float ct=mod(t,14.0);',
    /* grain ultra-fin fbm8 : milliards de pixels granuleux */
    '  vec3 npos=vec3(hitR*2.4,cos(angle+ct*0.3)*0.5,sin(angle+ct*0.3)*0.5);',
    '  float fine=fbm8(npos*6.0);',              /* grain ultra fin */
    '  vec3 npos2=vec3(hitR*1.1+ct*0.04,cos(angle*2.0)*0.3,sin(angle*2.0)*0.3);',
    '  float coarse=fbm4(npos2);',               /* structure large */
    /* grain micro : bruit haute freq supplementaire */
    '  vec3 nposMicro=vec3(hitR*5.0+fine*2.0,angle*4.0,ct*0.1);',
    '  float micro=fbm8(nposMicro*12.0);',       /* grain pixel */
    /* density : structure macro + modulation fine + pixels micro */
    '  float density=ring*(0.5+0.25*coarse)+fine*0.3*ring+micro*0.15;',
    '  float ink=heat*pow(clamp(density,0.,1.),0.75)*(0.9+0.6*density);',
    /* doppler */
    '  float beta=0.3/sqrt(hitR/innerR);',
    '  float cosT=dot(vec3(-sin(angle),0.,cos(angle)),rayDir);',
    '  float D=1./(1.-beta*cosT);',
    '  float boost=pow(clamp(D,0.2,4.),2.0);',
    '  ink*=boost;',
    '  float alpha=edge*clamp(ink*6.0,0.,1.);',
    /* lignes fantomes : halo tres transparent au dela du bord exterieur */
    /* rn > 1 = zone halo ; on reutilise fine pour l irregularite */
    '  float rnExt=clamp((hitR-(outerR*1.0))/(outerR*0.18),0.,1.);',
    '  float ghostEdge=smoothstep(0.,0.4,rnExt)*smoothstep(1.,0.5,rnExt);',
    '  float ghostInk=fine*coarse*0.35*(1.-rnExt);',
    '  float ghostAlpha=ghostEdge*clamp(ghostInk*2.0,0.,0.18);',
    /* fusionner alpha principal + halo fantome */
    '  float finalAlpha=clamp(alpha+ghostAlpha*(1.-alpha),0.,1.);',
    '  return vec4(0.,0.,0.,finalAlpha);}',
    'void main(){',
    '  vec2 uv=(gl_FragCoord.xy/uR)*2.-1.;',
    '  float asp=uR.x/uR.y;',
    '  vec2 sp=vec2(uv.x*asp,uv.y);',
    '  vec3 cp=uCam;',
    '  vec3 cf=normalize(-cp);',
    '  vec3 wu=abs(cf.y)<0.98?vec3(0,1,0):vec3(0,0,1);',
    '  vec3 cr=normalize(cross(wu,cf));',
    '  vec3 cu=cross(cf,cr);',
    '  vec3 rd=normalize(cf+cr*sp.x+cu*sp.y);',
    '  float rs=2.0,innerR=2.6,outerR=18.0;',
    '  vec3 rp=cp,prevP=cp;',
    '  float esc=0.0;',
    '  vec3 dCol=vec3(0.0);',
    '  float dAlpha=0.0;',
    '  for(int i=0;i<300;i++){',
    '    float r=length(rp);',
    '    if(r<rs*1.01)break;',
    '    if(r>200.){esc=1.;break;}',
    '    float cosT6=0.9945,sinT6=0.1045;',
    '    float py1=prevP.y*cosT6-prevP.z*sinT6;',
    '    float py2=rp.y*cosT6-rp.z*sinT6;',
    '    if(py1*py2<0.0){',
    '      float ft=-py1/(py2-py1);',
    '      vec3 hit=mix(prevP,rp,ft);',
    '      float hx=hit.x,hz=-hit.y*sinT6+hit.z*cosT6;',
    '      float hitR=length(vec2(hx,hz));',
    '      if(hitR>innerR&&hitR<outerR){',
    '        vec4 ds=diskSample(hitR,hit,uT,rd);',
    '        float rem=1.-dAlpha;',
    '        dCol+=ds.rgb*ds.a*rem;',
    '        dAlpha+=rem*ds.a;',
    '        if(dAlpha>0.99)break;',
    '      }',
    '    }',
    '    vec3 tc=-rp/r;',
    '    float bend=(rs/(r*r))*1.2*1.5;',
    '    rd=normalize(rd+tc*bend);',
    '    prevP=rp;',
    '    rp+=rd*1.2;',
    '  }',
    '  vec3 col=vec3(1.0);',
    '  if(esc>0.5){',
    '    col-=vec3(stars(rd));',
    '    col=clamp(col,0.,1.);',
    '  }else{',
    '    col=vec3(1.0);',
    '  }',
    '  col=mix(col,clamp(dCol,0.,1.),dAlpha);',
    '  col=clamp(col,0.,1.);',
    '  gl_FragColor=vec4(col,1.0);',
    '}'
  ];

  var FS = FSlines.join('\n');

  function mkShader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      console.error('Shader error:', gl.getShaderInfoLog(s));
    return s;
  }

  var prog = gl.createProgram();
  gl.attachShader(prog, mkShader(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, mkShader(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error('Link error:', gl.getProgramInfoLog(prog));
    return;
  }
  gl.useProgram(prog);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  var aP = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(aP);
  gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);

  uRes  = gl.getUniformLocation(prog, 'uR');
  uTime = gl.getUniformLocation(prog, 'uT');
  uCam  = gl.getUniformLocation(prog, 'uCam');

  resize();

  /* ── Paramètres caméra ─────────────────────────────────────── */
  var CAM_R_START = 200.0;  /* position initiale : trou noir invisible          */
  var CAM_R_END   = 35.0;   /* cible du zoom intro (ajustable lors des tests)   */
  var CAM_R_MIN   = 8.0;
  var CAM_R_MAX   = 200.0;

  var CAM_AZ = 0.0524;      /* 3 degrés axe Y                                  */
  var CAM_CY = 3.0;

  var camR       = CAM_R_START;
  var camRTarget = CAM_R_START;

  /* ── Zoom intro automatique ─────────────────────────────────── */
  /* Phase 1 : 0 → 1500ms  → trou noir hors champ, contenu apparaît            */
  /* Phase 2 : 1500ms → 2800ms → zoom rapide vers CAM_R_END                    */
  /* Phase 3 : > 2800ms → scroll manuel reprend le contrôle                    */
  var INTRO_DELAY   = 1500;   /* ms avant le début du zoom                     */
  var INTRO_DUR     = 1300;   /* ms de durée du zoom                            */
  var introStarted  = false;
  var introLocked   = true;   /* bloque le scroll pendant l'intro               */

  var t0 = performance.now();

  /* Ease out cubic */
  function easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
  }

  /* Déclenche les animations HTML à la fin du zoom */
  function triggerHeroReveal() {
    var logoBlock  = document.querySelector('.hero-logo-block');
    var glassCard  = document.querySelector('.hero-glass-card');
    var carouselW  = document.querySelector('.hero-carousel-wrap');

    if (logoBlock)  logoBlock.classList.add('hero-logo--retracted');
    if (glassCard)  glassCard.classList.add('hero-glass-card--visible');
    if (carouselW)  carouselW.classList.add('hero-carousel--visible');
  }

  /* ── Scroll manuel (actif après intro) ─────────────────────── */
  window.addEventListener('wheel', function(e) {
    if (introLocked) { e.preventDefault(); return; }
    e.preventDefault();
    var delta = e.deltaY * 0.05;
    camRTarget = Math.min(CAM_R_MAX, Math.max(CAM_R_MIN, camRTarget + delta));
  }, { passive: false });

  var revealFired = false;

  function loop() {
    var now     = performance.now();
    var elapsed = now - t0;
    var t       = elapsed * 0.001;

    if (introLocked) {
      if (elapsed >= INTRO_DELAY && !introStarted) {
        introStarted = true;
      }

      if (introStarted) {
        var progress = Math.min((elapsed - INTRO_DELAY) / INTRO_DUR, 1.0);
        var eased    = easeOutCubic(progress);
        camR         = CAM_R_START + (CAM_R_END - CAM_R_START) * eased;

        if (progress >= 1.0) {
          introLocked   = false;
          camRTarget    = CAM_R_END;
          if (!revealFired) {
            revealFired = true;
            triggerHeroReveal();
          }
        }
      }
    } else {
      /* Inertie scroll manuel */
      camR += (camRTarget - camR) * 0.08;
    }

    var cx = Math.sin(CAM_AZ) * camR;
    var cz = Math.cos(CAM_AZ) * camR;
    var cy = CAM_CY;

    draw(t, cx, cy, cz);
    requestAnimationFrame(loop);
  }
  loop();

}());

/* === HERO CAROUSEL === */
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
