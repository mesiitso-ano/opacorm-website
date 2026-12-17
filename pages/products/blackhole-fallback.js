/* blackhole-fallback.js — WebGL pur, aucun import, tous navigateurs */
(function() {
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
  var canvas = document.getElementById('bhCanvas');
  if (canvas) initFallbackWebGL(canvas);
})();