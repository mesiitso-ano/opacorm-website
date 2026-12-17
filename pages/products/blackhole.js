/* ════════════════════════════════════════════════════════════════════════
   BLACK HOLE — pages/products/blackhole.js
   Three.js WebGPU + TSL — implémentation fidèle à l'article :
   "Raytracing a Black Hole with WebGPU" by Dan Greenheck (Jan 2026)
   https://threejsroadmap.com
   ════════════════════════════════════════════════════════════════════════ */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.176.0/build/three.webgpu.js';
import {
  uniform, Fn, vec2, vec3, vec4, float,
  sin, cos, dot, cross, normalize, length, sqrt, pow, abs, sign,
  floor, fract, mix, clamp, smoothstep, step,
  atan2 as atan, asin,
  screenUV, time, positionGeometry,
  If, Loop, Break
} from 'https://cdn.jsdelivr.net/npm/three@0.176.0/build/three.tsl.js';

(async function initBH() {

  const canvas = document.getElementById('bhCanvas');
  if (!canvas) return;

  /* ── Renderer WebGPU ── */
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(420, 420);
  renderer.setClearColor(0x000000, 0);

  const scene  = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
  camera.position.set(0, 5, 20);

  /* ── Sphère inversée (skybox) ── */
  const geo = new THREE.SphereGeometry(100, 32, 32);
  geo.scale(-1, 1, 1);
  const mat = new THREE.MeshBasicNodeMaterial();

  /* ══════════════════════════════════════════════════════════════════════
     UNIFORMS
  ══════════════════════════════════════════════════════════════════════ */
  const uniforms = {
    cameraPosition : uniform(new THREE.Vector3(0, 5, 20)),
    cameraTarget   : uniform(new THREE.Vector3(0, 0, 0)),
    resolution     : uniform(new THREE.Vector2(420, 420)),
    blackHoleMass  : uniform(1.0),          /* rs = 2 * mass */
    stepSize       : uniform(0.3),
    gravitational  : uniform(1.5),

    /* Disque */
    diskInnerR     : uniform(3.0),
    diskOuterR     : uniform(11.0),
    diskTemp       : uniform(10.0),         /* ×1000 K */
    diskTempFalloff: uniform(0.75),
    diskRotSpeed   : uniform(0.4),
    diskEdgeSoftI  : uniform(0.12),
    diskEdgeSoftO  : uniform(0.12),
    turbScale      : uniform(0.35),
    turbStretch    : uniform(2.0),
    turbLacunarity : uniform(2.0),
    turbPersistence: uniform(0.5),
    turbSharpness  : uniform(1.4),
    turbCycleTime  : uniform(10.0),
    dopplerStrength: uniform(1.0),

    /* Étoiles */
    starSize       : uniform(1.0),
    starDensity    : uniform(0.12),
    starBrightness : uniform(1.0),
    starBgColor    : uniform(new THREE.Color(0x000000)),

    /* Nébuleuse */
    nebulaEnabled  : uniform(1.0),
    nebula1Scale   : uniform(2.0),
    nebula1Density : uniform(0.1),
    nebula1Bright  : uniform(0.3),
    nebula1Color   : uniform(new THREE.Color(0x111122)),
    nebula2Scale   : uniform(3.5),
    nebula2Density : uniform(0.05),
    nebula2Bright  : uniform(0.2),
    nebula2Color   : uniform(new THREE.Color(0x0a0a0f)),
  };

  /* ══════════════════════════════════════════════════════════════════════
     FONCTIONS UTILITAIRES — hash / noise / fbm
  ══════════════════════════════════════════════════════════════════════ */

  const hash21 = Fn(([p]) => {
    const n = sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453);
    return fract(n);
  });

  const hash22 = Fn(([p]) => {
    const px = fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
    const py = fract(sin(dot(p, vec2(269.5, 183.3))).mul(43758.5453));
    return vec2(px, py);
  });

  const hash31 = Fn(([p]) => {
    const n = sin(dot(p, vec3(127.1, 311.7, 74.7))).mul(43758.5453);
    return fract(n);
  });

  const noise3D = Fn(([p]) => {
    const i = floor(p);
    const f = fract(p);
    const u = f.mul(f).mul(float(3.0).sub(f.mul(2.0)));
    const a  = hash31(i);
    const b  = hash31(i.add(vec3(1, 0, 0)));
    const c  = hash31(i.add(vec3(0, 1, 0)));
    const d  = hash31(i.add(vec3(1, 1, 0)));
    const e  = hash31(i.add(vec3(0, 0, 1)));
    const f2 = hash31(i.add(vec3(1, 0, 1)));
    const g  = hash31(i.add(vec3(0, 1, 1)));
    const h  = hash31(i.add(vec3(1, 1, 1)));
    return mix(
      mix(mix(a, b, u.x), mix(c, d, u.x), u.y),
      mix(mix(e, f2, u.x), mix(g, h, u.x), u.y),
      u.z
    );
  });

  const fbm = Fn(([p, lacunarity, persistence]) => {
    const value     = float(0.0).toVar();
    const amplitude = float(0.5).toVar();
    const pos       = p.toVar();
    value.addAssign(noise3D(pos).mul(amplitude)); pos.mulAssign(lacunarity); amplitude.mulAssign(persistence);
    value.addAssign(noise3D(pos).mul(amplitude)); pos.mulAssign(lacunarity); amplitude.mulAssign(persistence);
    value.addAssign(noise3D(pos).mul(amplitude)); pos.mulAssign(lacunarity); amplitude.mulAssign(persistence);
    value.addAssign(noise3D(pos).mul(amplitude));
    return value;
  });

  /* ══════════════════════════════════════════════════════════════════════
     BACKGROUND — étoiles + nébuleuse
  ══════════════════════════════════════════════════════════════════════ */

  const starField = Fn(([rayDir]) => {
    const theta    = atan(rayDir.z, rayDir.x);
    const phi      = asin(clamp(rayDir.y, float(-1.0), float(1.0)));
    const gridScale  = float(60.0).div(uniforms.starSize);
    const scaledCoord = vec2(theta, phi).mul(gridScale);
    const cell     = floor(scaledCoord);
    const cellUV   = fract(scaledCoord);
    const cellHash = hash21(cell);
    const starProb = step(float(1.0).sub(uniforms.starDensity), cellHash);
    const starPos  = hash22(cell.add(42.0)).mul(0.8).add(0.1);
    const dist     = length(cellUV.sub(starPos));
    const baseSize = hash21(cell.add(100.0)).mul(0.03).add(0.01);
    const finalSz  = baseSize.mul(uniforms.starSize);
    const core     = smoothstep(finalSz, float(0.0), dist);
    const glow     = smoothstep(finalSz.mul(3.0), float(0.0), dist).mul(0.3);
    const intensity = core.add(glow).mul(starProb);
    const colorT   = hash21(cell.add(200.0));
    const starColor = mix(vec3(0.8, 0.9, 1.0), vec3(1.0, 0.95, 0.8), colorT);
    return starColor.mul(intensity).mul(uniforms.starBrightness);
  });

  const nebulaField = Fn(([rayDir]) => {
    const n1p = rayDir.mul(uniforms.nebula1Scale);
    const n1  = fbm(n1p, float(2.0), float(0.5)).mul(2.0).sub(1.0);
    const l1  = clamp(n1.add(uniforms.nebula1Density), float(0.0), float(1.0));
    const c1  = uniforms.nebula1Color.mul(l1).mul(uniforms.nebula1Bright);
    const n2p = rayDir.mul(uniforms.nebula2Scale);
    const n2  = fbm(n2p, float(2.0), float(0.5)).mul(2.0).sub(1.0);
    const l2  = clamp(n2.add(uniforms.nebula2Density), float(0.0), float(1.0));
    const c2  = uniforms.nebula2Color.mul(l2).mul(uniforms.nebula2Bright);
    return c1.add(c2);
  });

  /* ══════════════════════════════════════════════════════════════════════
     DISQUE D'ACCRÉTION — couleur corps noir + Doppler + turbulence
  ══════════════════════════════════════════════════════════════════════ */

  /* Blackbody colors (Mitchell Charity table, sRGB) */
  const blackbodyColor = Fn(([tempK]) => {
    const t = clamp(tempK, float(1000.0), float(12000.0)).div(1000.0);
    const r = float(0.0).toVar();
    const g = float(0.0).toVar();
    const b = float(0.0).toVar();
    If(t.lessThan(2.0), () => {
      r.assign(mix(float(1.0),  float(1.0),  t.sub(1.0)));
      g.assign(mix(float(0.034),float(0.265),t.sub(1.0)));
      b.assign(mix(float(0.0),  float(0.003),t.sub(1.0)));
    }).ElseIf(t.lessThan(4.0), () => {
      const f = t.sub(2.0).mul(0.5);
      r.assign(mix(float(1.0),  float(1.0),  f));
      g.assign(mix(float(0.265),float(0.664),f));
      b.assign(mix(float(0.003),float(0.358),f));
    }).ElseIf(t.lessThan(6.0), () => {
      const f = t.sub(4.0).mul(0.5);
      r.assign(mix(float(1.0),  float(1.0),  f));
      g.assign(mix(float(0.664),float(0.902),f));
      b.assign(mix(float(0.358),float(0.847),f));
    }).ElseIf(t.lessThan(8.0), () => {
      const f = t.sub(6.0).mul(0.5);
      r.assign(mix(float(1.0),  float(0.787),f));
      g.assign(mix(float(0.902),float(0.819),f));
      b.assign(mix(float(0.847),float(1.0),  f));
    }).Else(() => {
      const f = t.sub(8.0).mul(0.25);
      r.assign(mix(float(0.787),float(0.627),f));
      g.assign(mix(float(0.819),float(0.704),f));
      b.assign(mix(float(1.0),  float(1.0),  f));
    });
    return vec3(r, g, b);
  });

  const accretionDisk = Fn(([hitPos, hitR, hitAngle, rayDir]) => {
    const innerR = uniforms.diskInnerR;
    const outerR = uniforms.diskOuterR;

    /* Température — loi de puissance */
    const peakTempK = uniforms.diskTemp.mul(1000.0);
    const tempK     = peakTempK.mul(pow(innerR.div(hitR), uniforms.diskTempFalloff));
    const diskCol   = blackbodyColor(tempK).toVar();

    /* Doppler beaming — rotation képlérienne */
    const rotSign   = sign(uniforms.diskRotSpeed);
    const velDir    = vec3(sin(hitAngle).negate().mul(rotSign), float(0.0), cos(hitAngle).mul(rotSign));
    const velMag    = float(1.0).div(sqrt(hitR.div(innerR)));
    const beta      = velMag.mul(0.3);
    const cosTheta  = dot(velDir, rayDir);
    const dopplerF  = float(1.0).div(float(1.0).sub(beta.mul(cosTheta)));
    const dBoost    = pow(dopplerF, float(3.0).mul(uniforms.dopplerStrength));
    diskCol.mulAssign(clamp(dBoost, float(0.1), float(5.0)));

    /* Turbulence képlérienne cyclique avec crossfade */
    const cycleLen  = uniforms.turbCycleTime;
    const cyclicT   = time.mod(cycleLen);
    const blendF    = cyclicT.div(cycleLen);
    const phase1    = cyclicT.mul(uniforms.diskRotSpeed).div(pow(hitR, float(1.5)));
    const phase2    = cyclicT.add(cycleLen).mul(uniforms.diskRotSpeed).div(pow(hitR, float(1.5)));
    const noiseC1   = vec3(hitR.mul(uniforms.turbScale), cos(hitAngle.add(phase1)).div(uniforms.turbStretch.max(0.1)), sin(hitAngle.add(phase1)).div(uniforms.turbStretch.max(0.1)));
    const noiseC2   = vec3(hitR.mul(uniforms.turbScale), cos(hitAngle.add(phase2)).div(uniforms.turbStretch.max(0.1)), sin(hitAngle.add(phase2)).div(uniforms.turbStretch.max(0.1)));
    const turb1     = fbm(noiseC1, uniforms.turbLacunarity, uniforms.turbPersistence);
    const turb2     = fbm(noiseC2, uniforms.turbLacunarity, uniforms.turbPersistence);
    const turb      = mix(turb2, turb1, blendF);
    const ringOp    = pow(clamp(turb, float(0.0), float(1.0)), uniforms.turbSharpness);

    /* Adoucissement des bords */
    const normR     = clamp(hitR.sub(innerR).div(outerR.sub(innerR)), float(0.0), float(1.0));
    const edgeFall  = smoothstep(float(0.0), uniforms.diskEdgeSoftI, normR)
                      .mul(smoothstep(float(1.0), float(1.0).sub(uniforms.diskEdgeSoftO), normR));

    const diskAlpha = ringOp.mul(edgeFall);
    return vec4(diskCol, diskAlpha);
  });

  /* ══════════════════════════════════════════════════════════════════════
     SHADER PRINCIPAL — raymarching
  ══════════════════════════════════════════════════════════════════════ */

  mat.colorNode = Fn(() => {

    /* UV centrés */
    const uv        = screenUV.sub(0.5).mul(2.0);
    const aspect    = uniforms.resolution.x.div(uniforms.resolution.y);
    const screenPos = vec2(uv.x.mul(aspect), uv.y);

    /* Caméra */
    const camPos    = uniforms.cameraPosition;
    const camTarget = uniforms.cameraTarget;
    const camFwd    = normalize(camTarget.sub(camPos));
    const worldUp   = vec3(0.0, 1.0, 0.0);
    const camRight  = normalize(cross(worldUp, camFwd));
    const camUp     = cross(camFwd, camRight);
    const fov       = float(1.0);
    const rayDir    = normalize(camFwd.mul(fov).add(camRight.mul(screenPos.x)).add(camUp.mul(screenPos.y))).toVar('rayDir');

    const rs        = uniforms.blackHoleMass.mul(2.0);
    const innerR    = uniforms.diskInnerR;
    const outerR    = uniforms.diskOuterR;

    const rayPos    = camPos.toVar('rayPos');
    const prevPos   = camPos.toVar('prevPos');
    const color     = vec3(0.0).toVar('color');
    const alpha     = float(0.0).toVar('alpha');
    const captured  = float(0.0).toVar('captured');
    const escaped   = float(0.0).toVar('escaped');

    Loop(64, () => {
      const r = length(rayPos);

      /* Capturé */
      If(r.lessThan(rs.mul(1.01)), () => { captured.assign(1.0); Break(); });
      /* Échappé */
      If(r.greaterThan(100.0),     () => { escaped.assign(1.0);  Break(); });

      /* Courbure gravitationnelle — Schwarzschild */
      const toCenter    = rayPos.negate().div(r);
      const bendStrength = rs.div(r.mul(r)).mul(uniforms.stepSize).mul(uniforms.gravitational);
      rayDir.addAssign(toCenter.mul(bendStrength));
      rayDir.assign(normalize(rayDir));

      /* Intersection disque — plan Y=0 */
      If(prevPos.y.mul(rayPos.y).lessThan(0.0).and(alpha.lessThan(0.99)), () => {
        const t2      = prevPos.y.negate().div(rayPos.y.sub(prevPos.y));
        const hitPos  = mix(prevPos, rayPos, t2);
        const hitR    = sqrt(hitPos.x.mul(hitPos.x).add(hitPos.z.mul(hitPos.z)));
        If(hitR.greaterThan(innerR).and(hitR.lessThan(outerR)), () => {
          const hitAngle  = atan(hitPos.z, hitPos.x);
          const diskResult = accretionDisk(hitPos, hitR, hitAngle, rayDir);
          const rem       = float(1.0).sub(alpha);
          color.addAssign(diskResult.xyz.mul(diskResult.w).mul(rem));
          alpha.addAssign(rem.mul(diskResult.w));
          If(alpha.greaterThan(0.99), () => { Break(); });
        });
      });

      prevPos.assign(rayPos);
      rayPos.addAssign(rayDir.mul(uniforms.stepSize));
    });

    /* Background — étoiles + nébuleuse déformées par la lentille */
    If(escaped.greaterThan(0.5), () => {
      const bgColor = uniforms.starBgColor.toVar('bgColor');
      bgColor.addAssign(starField(rayDir));
      If(uniforms.nebulaEnabled.greaterThan(0.5), () => {
        bgColor.addAssign(nebulaField(rayDir));
      });
      color.assign(mix(color, bgColor, float(1.0).sub(alpha)));
    });

    /* Trou noir — noir absolu */
    If(captured.greaterThan(0.5), () => { color.assign(vec3(0.0)); });

    return vec4(color, float(1.0));

  })();

  const mesh = new THREE.Mesh(geo, mat);
  scene.add(mesh);

  /* ══════════════════════════════════════════════════════════════════════
     ORBITE CAMÉRA — tourne autour du trou noir (20s / tour)
  ══════════════════════════════════════════════════════════════════════ */
  const CAM_RADIUS = 20;
  const CAM_HEIGHT  = 5;
  const CAM_PERIOD  = 20; /* secondes */
  const clock = new THREE.Clock();

  async function animate() {
    requestAnimationFrame(animate);
    const t     = clock.getElapsedTime();
    const angle = (t / CAM_PERIOD) * Math.PI * 2;
    const cx    = Math.sin(angle) * CAM_RADIUS;
    const cz    = Math.cos(angle) * CAM_RADIUS;
    uniforms.cameraPosition.value.set(cx, CAM_HEIGHT, cz);
    camera.position.set(cx, CAM_HEIGHT, cz);
    await renderer.renderAsync(scene, camera);
  }

  try {
    await renderer.init();
    animate();
  } catch (e) {
    /* WebGPU non dispo — fallback WebGL avec ShaderMaterial GLSL */
    console.warn('[BlackHole] WebGPU indisponible, fallback WebGL :', e.message);
    initFallbackWebGL(canvas);
  }

  /* Nettoyage quand on quitte la page */
  const slot = document.getElementById('page-slot');
  if (slot) {
    new MutationObserver(function(muts) {
      muts.forEach(function(m) {
        m.removedNodes.forEach(function(node) {
          if (node.id === 'products' || (node.contains && node.contains(canvas))) {
            renderer.dispose();
          }
        });
      });
    }).observe(slot, { childList: true });
  }

})();



/* ══════════════════════════════════════════════════════════════════════
   FALLBACK WebGL — même effet, GLSL pur, tous navigateurs
   Caméra orbitale + disque képlérien + lentille Schwarzschild + étoiles
══════════════════════════════════════════════════════════════════════ */
function initFallbackWebGL(canvas) {
  canvas.width  = 420;
  canvas.height = 420;

  const gl = canvas.getContext('webgl', { alpha: false })
          || canvas.getContext('experimental-webgl', { alpha: false });
  if (!gl) { canvas.style.display = 'none'; return; }

  const vert = `
    attribute vec2 a_pos;
    void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }
  `;

  const frag = `
    precision highp float;
    uniform float u_time;
    uniform vec2  u_res;
    uniform vec3  u_cam;

    float hash21(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    vec2  hash22(vec2 p){ return vec2(hash21(p), hash21(p+42.1)); }
    float hash31(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }

    float noise3D(vec3 p){
      vec3 i=floor(p); vec3 f=fract(p);
      vec3 u=f*f*(3.0-2.0*f);
      return mix(
        mix(mix(hash31(i),hash31(i+vec3(1,0,0)),u.x),mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),u.x),u.y),
        mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),u.x),mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),u.x),u.y),
        u.z);
    }

    float fbm(vec3 p){
      float v=0.0,a=0.5;
      for(int i=0;i<4;i++){ v+=noise3D(p)*a; p*=2.0; a*=0.5; }
      return v;
    }

    vec3 starfield(vec3 rd){
      float theta=atan(rd.z,rd.x);
      float phi=asin(clamp(rd.y,-1.0,1.0));
      vec2 sc=vec2(theta,phi)*30.0;
      vec2 cell=floor(sc); vec2 uv=fract(sc);
      float prob=step(0.87,hash21(cell));
      vec2 sp=hash22(cell+42.0)*0.8+0.1;
      float d=length(uv-sp);
      float sz=hash21(cell+99.0)*0.025+0.01;
      float core=smoothstep(sz,0.0,d);
      float glow=smoothstep(sz*4.0,0.0,d)*0.25;
      float ct=hash21(cell+200.0);
      vec3 col=mix(vec3(0.8,0.9,1.0),vec3(1.0,0.95,0.8),ct);
      return col*(core+glow)*prob;
    }

    vec3 blackbody(float t){
      t=clamp(t,1000.0,12000.0)/1000.0;
      vec3 c;
      if(t<2.0)      c=mix(vec3(1.0,0.034,0.0),  vec3(1.0,0.265,0.003),(t-1.0));
      else if(t<4.0) c=mix(vec3(1.0,0.265,0.003),vec3(1.0,0.664,0.358),(t-2.0)*0.5);
      else if(t<6.0) c=mix(vec3(1.0,0.664,0.358),vec3(1.0,0.902,0.847),(t-4.0)*0.5);
      else if(t<8.0) c=mix(vec3(1.0,0.902,0.847),vec3(0.787,0.819,1.0),(t-6.0)*0.5);
      else           c=mix(vec3(0.787,0.819,1.0), vec3(0.627,0.704,1.0),(t-8.0)*0.25);
      return c;
    }

    void main(){
      vec2 uv=(gl_FragCoord.xy/u_res)*2.0-1.0;
      vec3 camPos=u_cam;
      vec3 camFwd=normalize(-camPos);
      vec3 camRight=normalize(cross(vec3(0,1,0),camFwd));
      vec3 camUp=cross(camFwd,camRight);
      vec3 rd=normalize(camFwd+camRight*uv.x+camUp*uv.y);

      float rs=2.0, innerR=3.0, outerR=11.0, step=0.3;
      vec3 rp=camPos, prevP=camPos;
      float captured=0.0, escaped=0.0;
      vec3 color=vec3(0.0); float alpha=0.0;

      for(int i=0;i<80;i++){
        float r=length(rp);
        if(r<rs*1.02){ captured=1.0; break; }
        if(r>90.0){    escaped=1.0;  break; }

        vec3 toC=normalize(-rp);
        float bend=rs/(r*r)*step*1.5;
        rd=normalize(rd+toC*bend);

        if(prevP.y*rp.y<0.0 && alpha<0.99){
          float t2=prevP.y/(prevP.y-rp.y);
          vec3 hp=mix(prevP,rp,t2);
          float hr=length(hp.xz);
          if(hr>innerR && hr<outerR){
            float ang=atan(hp.z,hp.x);
            float cycleLen=10.0;
            float ct=mod(u_time,cycleLen);
            float blend=ct/cycleLen;
            float kep1=ct*0.4/pow(hr,1.5);
            float kep2=(ct+cycleLen)*0.4/pow(hr,1.5);
            vec3 nc1=vec3(hr*0.35,cos(ang+kep1)*0.5,sin(ang+kep1)*0.5);
            vec3 nc2=vec3(hr*0.35,cos(ang+kep2)*0.5,sin(ang+kep2)*0.5);
            float turb=mix(fbm(nc2),fbm(nc1),blend);
            float normR=clamp((hr-innerR)/(outerR-innerR),0.0,1.0);
            float edge=smoothstep(0.0,0.12,normR)*smoothstep(1.0,0.88,normR);
            float diskA=pow(clamp(turb,0.0,1.0),1.4)*edge;

            float tempK=10000.0*pow(innerR/hr,0.75);
            vec3 diskCol=blackbody(tempK);

            vec3 vdir=vec3(-sin(ang),0.0,cos(ang));
            float beta=0.3/sqrt(hr/innerR);
            float dop=1.0/(1.0-beta*dot(vdir,rd));
            diskCol*=clamp(pow(dop,3.0),0.1,5.0);

            float rem=1.0-alpha;
            color+=diskCol*diskA*rem;
            alpha+=rem*diskA*0.9;
          }
        }
        prevP=rp;
        rp+=rd*step;
      }

      if(escaped>0.5){
        vec3 bg=vec3(0.0);
        bg+=starfield(rd);
        float neb=fbm(rd*2.5)*0.5-0.1;
        bg+=vec3(0.05,0.03,0.1)*clamp(neb,0.0,1.0)*0.4;
        color=mix(color,bg,1.0-alpha);
      }
      if(captured>0.5) color=vec3(0.0);

      color=pow(clamp(color,0.0,1.0),vec3(0.9));
      gl_FragColor=vec4(color,1.0);
    }
  `;

  function compile(type, src){
    const sh=gl.createShader(type);
    gl.shaderSource(sh,src); gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
    return sh;
  }
  const prog=gl.createProgram();
  gl.attachShader(prog,compile(gl.VERTEX_SHADER,vert));
  gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,frag));
  gl.linkProgram(prog); gl.useProgram(prog);

  const buf=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(prog,'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);

  const uTime=gl.getUniformLocation(prog,'u_time');
  const uRes =gl.getUniformLocation(prog,'u_res');
  const uCam =gl.getUniformLocation(prog,'u_cam');
  gl.uniform2f(uRes,420,420);

  const start=performance.now();
  const CAM_R=20, CAM_H=5, CAM_T=20;
  let rafId;

  function render(){
    const t=(performance.now()-start)*0.001;
    const a=(t/CAM_T)*Math.PI*2;
    gl.uniform1f(uTime,t);
    gl.uniform3f(uCam,Math.sin(a)*CAM_R, CAM_H, Math.cos(a)*CAM_R);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    rafId=requestAnimationFrame(render);
  }
  render();

  const slot=document.getElementById('page-slot');
  if(slot){
    new MutationObserver(function(muts){
      muts.forEach(function(m){
        m.removedNodes.forEach(function(node){
          if(node.id==='products'||(node.contains&&node.contains(canvas))){
            cancelAnimationFrame(rafId);
          }
        });
      });
    }).observe(slot,{childList:true});
  }
}
