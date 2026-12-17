/* ════════════════════════════════════════════════════════════════════════
   PRODUCTS — pages/products/script.js
   Chargé dynamiquement par app.js après injection du fragment.
   Mis à jour : 2025-07-14
══════════════════════════════════════════════════════════════════════════ */

(function initProducts() {
  /* Ouvrir un panneau produit au clic sur l'icône */
  document.querySelectorAll('.product-icon-wrap:not(.product-icon-wrap--muted)').forEach(function(wrap) {
    wrap.addEventListener('click', function() {
      var appId   = wrap.dataset.app;
      var panel   = document.getElementById('panel-' + appId);
      var overlay = document.getElementById('overlay-' + appId);
      if (!panel) return;

      var isOpen = panel.classList.contains('open');

      document.querySelectorAll('.product-panel').forEach(function(p) { p.classList.remove('open'); });
      document.querySelectorAll('.product-overlay').forEach(function(o) { o.classList.remove('open'); });

      if (!isOpen) {
        panel.classList.add('open');
        var rect   = wrap.getBoundingClientRect();
        var panelW = 320;
        var margin = 16;
        var left   = rect.right + margin;
        var top    = rect.top;
        if (left + panelW > window.innerWidth - margin) left = rect.left - panelW - margin;
        if (top + panel.offsetHeight > window.innerHeight - margin) top = window.innerHeight - panel.offsetHeight - margin;
        if (top < 70) top = 70;
        panel.style.left      = left + 'px';
        panel.style.top       = top + 'px';
        panel.style.transform = 'none';
        if (overlay) overlay.classList.add('open');
      }
    });
  });

  document.querySelectorAll('[data-close]').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      var id = btn.dataset.close;
      var panel   = document.getElementById('panel-' + id);
      var overlay = document.getElementById('overlay-' + id);
      if (panel)   panel.classList.remove('open');
      if (overlay) overlay.classList.remove('open');
    });
  });

  document.querySelectorAll('.product-overlay').forEach(function(o) {
    o.addEventListener('click', function() {
      document.querySelectorAll('.product-panel').forEach(function(p) { p.classList.remove('open'); });
      o.classList.remove('open');
    });
  });

  /* Charger le moteur trou noir Three.js WebGPU */
  var s = document.createElement('script');
  s.type = 'module';
  s.src  = 'pages/products/blackhole.js?v=' + Date.now();
  document.head.appendChild(s);
})();

      o.classList.remove('open');
    });
  });
})();

/* ════════════════════════════════════════════════════════════════════════
   TROU NOIR WebGL — fragment shader raymarching gravitationnel
   Lentille de Schwarzschild + disque d'accrétion corps noir + étoiles
══════════════════════════════════════════════════════════════════════════ */
(function initBlackHole() {

  var canvas = document.getElementById('bhCanvas');
  if (!canvas) return;

  var SIZE = 420;
  canvas.width  = SIZE;
  canvas.height = SIZE;

  var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false })
            || canvas.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: false });
  if (!gl) { canvas.style.display = 'none'; return; }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0, 0, 0, 0);

  /* ── Vertex shader (simple quad) ── */
  var vsrc = [
    'attribute vec2 a_pos;',
    'void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }'
  ].join('\n');

  /* ── Fragment shader — trou noir complet ── */
  var fsrc = [
    'precision highp float;',
    'uniform float u_time;',
    'uniform vec2  u_res;',

    /* ── Utilitaires ── */
    'float hash(vec2 p){',
    '  return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);',
    '}',
    'float hash1(float n){ return fract(sin(n)*43758.5453); }',

    'float noise(vec3 p){',
    '  vec3 i=floor(p); vec3 f=fract(p);',
    '  vec3 u=f*f*(3.0-2.0*f);',
    '  float a=hash(i.xy+i.z*17.0);',
    '  float b=hash(i.xy+vec2(1.0,0.0)+i.z*17.0);',
    '  float c=hash(i.xy+vec2(0.0,1.0)+i.z*17.0);',
    '  float d=hash(i.xy+vec2(1.0,1.0)+i.z*17.0);',
    '  float e=hash(i.xy+(i.z+1.0)*17.0);',
    '  float f2=hash(i.xy+vec2(1.0,0.0)+(i.z+1.0)*17.0);',
    '  float g=hash(i.xy+vec2(0.0,1.0)+(i.z+1.0)*17.0);',
    '  float h=hash(i.xy+vec2(1.0,1.0)+(i.z+1.0)*17.0);',
    '  return mix(mix(mix(a,b,u.x),mix(c,d,u.x),u.y),',
    '             mix(mix(e,f2,u.x),mix(g,h,u.x),u.y),u.z);',
    '}',

    'float fbm(vec3 p){',
    '  float v=0.0; float a=0.5;',
    '  for(int i=0;i<4;i++){',
    '    v+=noise(p)*a; p*=2.0; a*=0.5;',
    '  }',
    '  return v;',
    '}',

    /* ── Couleur corps noir → niveaux de gris (blanc chaud au centre, gris foncé bord) ── */
    'vec3 blackbody(float t){',
    '  t=clamp(t,1000.0,12000.0)/1000.0;',
    '  float g=clamp((t-1.0)/11.0,0.0,1.0);', /* 0=bord extérieur foncé, 1=bord intérieur blanc */
    '  float lum=0.12+g*0.88;',                /* de gris sombre à blanc pur */
    '  return vec3(lum);',
    '}',

    /* ── Champ d'étoiles — blanc pur ── */
    'vec3 starfield(vec3 rd){',
    '  float theta=atan(rd.z,rd.x);',
    '  float phi=asin(clamp(rd.y,-1.0,1.0));',
    '  vec2 sc=vec2(theta,phi)*25.0;',
    '  vec2 cell=floor(sc);',
    '  vec2 uv=fract(sc);',
    '  float h=hash(cell);',
    '  float prob=step(0.88,h);',
    '  vec2 sp=vec2(hash(cell+7.3),hash(cell+13.1))*0.8+0.1;',
    '  float d=length(uv-sp);',
    '  float sz=hash(cell+42.0)*0.03+0.012;',
    '  float core=smoothstep(sz,0.0,d);',
    '  float glow=smoothstep(sz*3.0,0.0,d)*0.2;',
    '  return vec3(1.0)*(core+glow)*prob*0.9;',
    '}',

    'void main(){',
    '  vec2 uv=(gl_FragCoord.xy/u_res)*2.0-1.0;',
    /* Caméra légèrement inclinée vers le bas pour voir le disque */
    '  vec3 camPos=vec3(0.0,4.5,18.0);',
    '  vec3 camFwd=normalize(vec3(0.0,-0.22,-1.0));',
    '  vec3 camUp=vec3(0.0,1.0,0.0);',
    '  vec3 camRight=normalize(cross(camFwd,camUp));',
    '  camUp=cross(camRight,camFwd);',
    '  vec3 rd=normalize(camFwd*1.0+camRight*uv.x+camUp*uv.y);',

    '  float rs=2.0;', /* rayon de Schwarzschild */
    '  float innerR=3.0; float outerR=11.0;',

    '  vec3 rp=camPos;',
    '  vec3 prevP=camPos;',
    '  float captured=0.0; float escaped=0.0;',
    '  vec3 color=vec3(0.0);',
    '  float alpha=0.0;',

    '  for(int i=0;i<80;i++){',
    '    float r=length(rp);',
    '    if(r<rs*1.05){ captured=1.0; break; }',
    '    if(r>80.0){ escaped=1.0; break; }',

    /* Lentille gravitationnelle */
    '    vec3 toC=-normalize(rp);',
    '    float bend=rs/(r*r)*0.35*1.5;',
    '    rd=normalize(rd+toC*bend);',

    /* Intersection disque (plan Y=0) */
    '    if(prevP.y*rp.y<0.0 && alpha<0.99){',
    '      float t2=prevP.y/(prevP.y-rp.y);',
    '      vec3 hp=mix(prevP,rp,t2);',
    '      float hr=length(vec2(hp.x,hp.z));',
    '      if(hr>innerR && hr<outerR){',
    '        float ang=atan(hp.z,hp.x);',
    '        float cycleT=mod(u_time,10.0);',
    '        float blend=cycleT/10.0;',
    '        float kep1=cycleT*0.4/pow(hr,1.5);',
    '        float kep2=(cycleT+10.0)*0.4/pow(hr,1.5);',
    '        vec3 nc1=vec3(hr*0.4,cos(ang+kep1)*0.5,sin(ang+kep1)*0.5);',
    '        vec3 nc2=vec3(hr*0.4,cos(ang+kep2)*0.5,sin(ang+kep2)*0.5);',
    '        float turb=mix(fbm(nc2),fbm(nc1),blend);',
    '        float normR=clamp((hr-innerR)/(outerR-innerR),0.0,1.0);',
    '        float edge=smoothstep(0.0,0.15,normR)*smoothstep(1.0,0.85,normR);',
    '        float diskA=pow(clamp(turb,0.0,1.0),1.4)*edge;',

    /* Température + corps noir */
    '        float tempK=9000.0*pow(innerR/hr,0.75);',
    '        vec3 diskCol=blackbody(tempK);',

    /* Doppler beaming */
    '        vec3 velDir=vec3(-sin(ang),0.0,cos(ang));',
    '        float beta=0.3/sqrt(hr/innerR);',
    '        float dop=1.0/(1.0-beta*dot(velDir,rd));',
    '        diskCol*=clamp(pow(dop,3.0),0.1,5.0);',

    /* Composition */
    '        float rem=1.0-alpha;',
    '        color+=diskCol*diskA*rem;',
    '        alpha+=rem*diskA*0.85;',
    '      }',
    '    }',

    '    prevP=rp;',
    '    rp+=rd*0.35;',
    '  }',

    /* Fond transparent — étoiles blanches ponctuelles, fond = alpha 0 */
    '  float finalAlpha=alpha;',
    '  if(escaped>0.5){',
    '    vec3 stars=starfield(rd);',
    '    float starBright=stars.r;',
    '    color+=vec3(starBright)*(1.0-alpha);',   /* étoiles blanches composées par-dessus */
    '    finalAlpha=alpha+starBright*(1.0-alpha);', /* pixels étoile = opaques */
    '  }',

    /* Trou noir = pur noir opaque */
    '  if(captured>0.5){ color=vec3(0.0); finalAlpha=1.0; }',

    '  color=pow(clamp(color,0.0,1.0),vec3(0.88));',
    '  gl_FragColor=vec4(color, clamp(finalAlpha,0.0,1.0));',
    '}'
  ].join('\n');

  /* ── Compiler shaders ── */
  function compile(type, src) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  }

  var prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER,   vsrc));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsrc));
  gl.linkProgram(prog);
  gl.useProgram(prog);

  /* ── Quad plein écran ── */
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  var uTime = gl.getUniformLocation(prog, 'u_time');
  var uRes  = gl.getUniformLocation(prog, 'u_res');
  gl.uniform2f(uRes, SIZE, SIZE);

  /* ── Boucle de rendu ── */
  var start = performance.now();
  var rafId = null;

  function render() {
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uTime, (performance.now() - start) * 0.001);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    rafId = requestAnimationFrame(render);
  }
  render();

  /* ── Nettoyage au changement de page ── */
  var slot = document.getElementById('page-slot');
  if (slot) {
    var obs = new MutationObserver(function(mutations) {
      mutations.forEach(function(m) {
        m.removedNodes.forEach(function(node) {
          if (node.id === 'products' || (node.contains && node.contains(canvas))) {
            cancelAnimationFrame(rafId);
            obs.disconnect();
          }
        });
      });
    });
    obs.observe(slot, { childList: true });
  }

})();
