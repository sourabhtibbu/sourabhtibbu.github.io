/* VOID HARBINGER · effects: particles, shaders, telegraphs, body material, overlays.
   Everything the fight draws lives under one group (FX.root) so a reset clears it in one go. */
(function(VH){
'use strict';
const T=THREE,FX=VH.FX={};
let A=null,root=null,ps=null,pf=null;
const flashes=[],tmp=new T.Vector3();
FX.C={green:new T.Color(0x39ff9a),emerald:new T.Color(0x18ffb0),purple:new T.Color(0xb04dff),violet:new T.Color(0x7a2cff),white:new T.Color(0xffffff),red:new T.Color(0xff3a5c),gold:new T.Color(0xffd36a)};

/* ---------- shared GLSL ---------- */
const NOISE=`
float vh_h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vh_n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(vh_h(i),vh_h(i+vec3(1,0,0)),f.x),mix(vh_h(i+vec3(0,1,0)),vh_h(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(vh_h(i+vec3(0,0,1)),vh_h(i+vec3(1,0,1)),f.x),mix(vh_h(i+vec3(0,1,1)),vh_h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float vh_fbm(vec3 p){return vh_n(p)*.55+vh_n(p*2.1)*.3+vh_n(p*4.3)*.15;}`;
FX.NOISE=NOISE;

/* ---------- particles: one pool drawn over everything (charge, sparks) and one inside the world (aura, embers) ---------- */
function PSys(n,front){
  const g=new T.BufferGeometry(),pos=new Float32Array(n*3),col=new Float32Array(n*3),sz=new Float32Array(n),al=new Float32Array(n);
  g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('color',new T.BufferAttribute(col,3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('size',new T.BufferAttribute(sz,1).setUsage(T.DynamicDrawUsage));g.setAttribute('alpha',new T.BufferAttribute(al,1).setUsage(T.DynamicDrawUsage));
  const m=new T.ShaderMaterial({uniforms:{uTex:{value:A.glowTex},uScale:{value:600}},transparent:true,depthWrite:false,depthTest:!front,blending:T.AdditiveBlending,
    vertexShader:`attribute float size;attribute float alpha;attribute vec3 color;varying vec3 vC;varying float vA;uniform float uScale;
      void main(){vC=color;vA=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(256.,size*uScale/max(.1,-mv.z));gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform sampler2D uTex;varying vec3 vC;varying float vA;void main(){vec4 t=texture2D(uTex,gl_PointCoord);float a=t.a*vA;if(a<.004)discard;gl_FragColor=vec4(vC*a,1.);}`});
  const pts=new T.Points(g,m);pts.frustumCulled=false;pts.renderOrder=front?40:6;
  const S={pts,n,pos,col,sz,al,g,m,i:0,live:0,
    vx:new Float32Array(n),vy:new Float32Array(n),vz:new Float32Array(n),life:new Float32Array(n),max:new Float32Array(n),drag:new Float32Array(n),grav:new Float32Array(n),
    s0:new Float32Array(n),s1:new Float32Array(n),a0:new Float32Array(n),mode:new Uint8Array(n),tx:new Float32Array(n),ty:new Float32Array(n),tz:new Float32Array(n),om:new Float32Array(n),fl:new Float32Array(n)};
  return S}
function emit(S,o){const i=S.i;S.i=(S.i+1)%S.n;
  S.pos[i*3]=o.x;S.pos[i*3+1]=o.y;S.pos[i*3+2]=o.z||0;S.vx[i]=o.vx||0;S.vy[i]=o.vy||0;S.vz[i]=o.vz||0;
  const c=o.c||FX.C.green;S.col[i*3]=c.r;S.col[i*3+1]=c.g;S.col[i*3+2]=c.b;S.life[i]=S.max[i]=o.life||1;S.drag[i]=o.drag==null?1.5:o.drag;S.grav[i]=o.g||0;
  S.s0[i]=o.s||.4;S.s1[i]=o.s1==null?(o.s||.4)*.2:o.s1;S.a0[i]=o.a==null?1:o.a;S.mode[i]=o.mode||0;S.tx[i]=o.tx||0;S.ty[i]=o.ty||0;S.tz[i]=o.tz||0;S.om[i]=o.om||0;S.fl[i]=o.fl||0;S.sz[i]=S.s0[i];S.al[i]=0}
function step(S,dt){const {pos,vx,vy,vz,life,max,drag,grav,s0,s1,a0,mode,tx,ty,tz,om,fl,sz,al}=S;
  for(let i=0;i<S.n;i++){if(life[i]<=0){if(al[i]!==0){al[i]=0;sz[i]=0}continue}
    life[i]-=dt;const k=Math.max(0,life[i]/max[i]),j=i*3;
    if(mode[i]===1){ // fly into a target (charge)
      const dx=tx[i]-pos[j],dy=ty[i]-pos[j+1],dz=tz[i]-pos[j+2],d=Math.hypot(dx,dy,dz)+1e-4,sp=Math.min(d/Math.max(.05,life[i]),60);
      vx[i]+=(dx/d*sp-vx[i])*Math.min(1,dt*7);vy[i]+=(dy/d*sp-vy[i])*Math.min(1,dt*7);vz[i]+=(dz/d*sp-vz[i])*Math.min(1,dt*7);if(d<.25)life[i]=Math.min(life[i],.05)}
    else if(mode[i]===2){ // spiral into a point (black hole, eclipse)
      const dx=pos[j]-tx[i],dy=pos[j+1]-ty[i],r=Math.hypot(dx,dy)+1e-4,a=Math.atan2(dy,dx)+om[i]*dt*(3/(r+.6)),nr=Math.max(0,r-dt*(1.2+5/(r+.5))*fl[i]);
      pos[j]=tx[i]+Math.cos(a)*nr;pos[j+1]=ty[i]+Math.sin(a)*nr;if(nr<.3)life[i]=Math.min(life[i],.06);vx[i]=vy[i]=0}
    else{const dr=Math.exp(-drag[i]*dt);vx[i]*=dr;vy[i]*=dr;vz[i]*=dr;vy[i]-=grav[i]*dt}
    pos[j]+=vx[i]*dt;pos[j+1]+=vy[i]*dt;pos[j+2]+=vz[i]*dt;
    const fin=Math.min(1,(1-k)*max[i]/.06);al[i]=a0[i]*Math.min(fin,k<.35?k/.35:1);sz[i]=s1[i]+(s0[i]-s1[i])*k}
  S.g.attributes.position.needsUpdate=S.g.attributes.color.needsUpdate=S.g.attributes.size.needsUpdate=S.g.attributes.alpha.needsUpdate=true}
FX.p=o=>emit(pf,o);              // drawn on top of everything
FX.pw=o=>emit(ps,o);             // drawn inside the world (hidden behind the body)
FX.spark=(x,y,c,n=10,sp=8,s=.35,life=.5)=>{for(let i=0;i<n;i++){const a=Math.random()*6.283,v=sp*(.35+Math.random()*.65);
  emit(pf,{x,y,z:1,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:(Math.random()-.5)*v*.4,c:Math.random()<.3?FX.C.white:c,s:s*(.6+Math.random()*.8),s1:0,life:life*(.6+Math.random()*.8),drag:2.2,g:3})}};
FX.charge=(x,y,z,c,n=6,R=6,life=.7,s=.45)=>{for(let i=0;i<n;i++){const a=Math.random()*6.283,r=R*(.5+Math.random()*.5);
  emit(pf,{x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,z:z+(Math.random()-.5)*2,mode:1,tx:x,ty:y,tz:z,c,s,s1:s*.3,life:life*(.7+Math.random()*.5)})}};
FX.swirl=(x,y,c,n=4,R=8,om=2,s=.4,life=2.4,fl=1)=>{for(let i=0;i<n;i++){const a=Math.random()*6.283,r=R*(.55+Math.random()*.45);
  emit(pf,{x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,z:.5,mode:2,tx:x,ty:y,om,fl,c,s:s*(.6+Math.random()*.7),s1:s*.4,life})}};

/* ---------- flashes (sprites) ---------- */
FX.flash=(x,y,z,c,size,life,front=true)=>{const sp=new T.Sprite(new T.SpriteMaterial({map:A.glowTex,color:c,blending:T.AdditiveBlending,transparent:true,depthWrite:false,depthTest:!front}));
  sp.position.set(x,y,z);sp.scale.set(size,size,1);sp.renderOrder=front?41:7;root.add(sp);const f={sp,life,max:life,size};flashes.push(f);return f};
FX.light=(c,size,front=true)=>{const sp=new T.Sprite(new T.SpriteMaterial({map:A.glowTex,color:c,blending:T.AdditiveBlending,transparent:true,depthWrite:false,depthTest:!front}));sp.renderOrder=front?41:7;sp.scale.set(size,size,1);root.add(sp);return sp};

/* ---------- radial wave / sector / disc shader (crescents, gravity waves, shockwaves, telegraphs) ---------- */
const WAVE_V=`varying vec2 vP;uniform float uSize;void main(){vP=(uv-.5)*2.*uSize;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const WAVE_F=`varying vec2 vP;uniform float uR,uW,uAng,uSpan,uAlpha,uTime,uMode;uniform vec4 uGaps;uniform vec3 uC1,uC2;
 float ad(float a,float b){float d=mod(a-b+3.14159265,6.2831853)-3.14159265;return abs(d);}
 void main(){float d=length(vP),a=atan(vP.y,vP.x);
  float span=uSpan>3.1?1.:smoothstep(uSpan,uSpan-.14,ad(a,uAng));
  float gap=1.;if(uGaps.y>0.)gap*=smoothstep(uGaps.y-.06,uGaps.y+.03,ad(a,uGaps.x));if(uGaps.w>0.)gap*=smoothstep(uGaps.w-.06,uGaps.w+.03,ad(a,uGaps.z));
  vec3 c;float I;
  if(uMode<.5){ // travelling band: bright leading edge, fading wake
   float x=(d-uR)/uW;float lead=exp(-x*x*9.)*1.6;float wake=x<0.?exp(x*1.6)*.55:0.;float fl=.82+.18*sin(a*38.+uTime*24.);
   I=(lead+wake)*fl;c=mix(uC2,uC1,clamp(lead,0.,1.));c+=vec3(1.)*pow(clamp(lead-.9,0.,1.),2.)*.8;}
  else if(uMode<1.5){ // sector telegraph: soft fill, bright rims, pulsing
   float fill=step(d,uR)*(.16+.1*sin(uTime*14.))*(.4+.6*d/uR);float rim=exp(-pow((d-uR)/.18,2.))*.8;
   float edge=uSpan>3.1?0.:exp(-pow((ad(a,uAng)-uSpan)*d/.16,2.))*step(d,uR)*.9;I=fill+rim+edge;c=mix(uC2,uC1,clamp(rim+edge,0.,1.));span=uSpan>3.1?1.:step(ad(a,uAng),uSpan+.05);}
  else{ // disc marker
   float ring=exp(-pow((d-uR)/max(.08,uW*.25),2.))*1.2;float fill=step(d,uR)*(.12+.08*sin(uTime*12.));I=ring+fill;c=mix(uC2,uC1,clamp(ring,0.,1.));}
  gl_FragColor=vec4(c*I*span*gap*uAlpha,1.);}`;
FX.wave=(o)=>{const size=o.size||30,m=new T.ShaderMaterial({uniforms:{uSize:{value:size},uR:{value:o.r||1},uW:{value:o.w||1},uAng:{value:o.ang||0},uSpan:{value:o.span==null?4:o.span},
    uAlpha:{value:o.alpha==null?1:o.alpha},uTime:{value:0},uMode:{value:o.mode||0},uGaps:{value:new T.Vector4(0,0,0,0)},uC1:{value:(o.c1||FX.C.white).clone()},uC2:{value:(o.c2||FX.C.green).clone()}},
    vertexShader:WAVE_V,fragmentShader:WAVE_F,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending});
  const me=new T.Mesh(new T.PlaneGeometry(size*2,size*2),m);me.position.set(o.x||0,o.y||0,o.z==null?1.5:o.z);me.renderOrder=o.ro||30;me.frustumCulled=false;root.add(me);return me};

/* ---------- beam ---------- */
const BEAM_F=`varying vec2 vU;uniform float uTime,uAlpha,uLen,uHot;uniform vec3 uC;
 void main(){float x=(vU.x-.5)*2.;float core=exp(-x*x*38.)*1.9;float glow=exp(-x*x*3.2)*1.15;
  float n=.5+.5*sin(vU.y*uLen*1.1-uTime*38.+sin(vU.y*uLen*.35+uTime*9.)*2.2);float n2=.5+.5*sin(vU.y*uLen*3.7-uTime*61.);
  float tip=smoothstep(0.,.03,vU.y)*smoothstep(1.,.985,vU.y);
  vec3 c=mix(uC,vec3(1.),clamp(core*.8,0.,1.))*(core+glow*(.55+.3*n+.15*n2))*(1.+uHot);
  gl_FragColor=vec4(c*uAlpha*tip,1.);}`;
FX.beam=(c,w)=>{const g=new T.PlaneGeometry(1,1);g.translate(0,.5,0);
  const m=new T.ShaderMaterial({uniforms:{uTime:{value:0},uAlpha:{value:0},uLen:{value:30},uHot:{value:0},uC:{value:(c||FX.C.green).clone()}},
    vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:BEAM_F,
    transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending});
  const me=new T.Mesh(g,m);me.renderOrder=32;me.frustumCulled=false;me.scale.set(w||2.4,30,1);root.add(me);return me};

/* ---------- plasma blade (crescent) ---------- */
let bladeGeo=null,bladeCore=null;
function crescent(R,th,span){const s=new T.Shape(),N=24;
  for(let i=0;i<=N;i++){const a=-span+2*span*i/N;const x=Math.cos(a)*R,y=Math.sin(a)*R;i?s.lineTo(x,y):s.moveTo(x,y)}
  for(let i=N;i>=0;i--){const a=-span+2*span*i/N,r=R-th*Math.pow(Math.cos(a/span*Math.PI/2),1.2);s.lineTo(Math.cos(a)*r,Math.sin(a)*r)}
  const g=new T.ShapeGeometry(s);g.translate(-R+th*.5,0,0);return g}
FX.blade=(c,size)=>{if(!bladeGeo){bladeGeo=crescent(1,.42,1.15);bladeCore=crescent(.92,.16,1.0)}
  const gr=new T.Group(),m1=new T.MeshBasicMaterial({color:c||FX.C.green,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,side:T.DoubleSide}),
    m2=new T.MeshBasicMaterial({color:0xffffff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,side:T.DoubleSide});
  const a=new T.Mesh(bladeGeo,m1),b=new T.Mesh(bladeCore,m2);a.renderOrder=33;b.renderOrder=34;gr.add(a,b);
  const gl=FX.light(c||FX.C.green,2.6);root.remove(gl);gl.renderOrder=31;gr.add(gl);gr.scale.setScalar(size||1);root.add(gr);gr.userData={m1,m2,gl};return gr};

/* ---------- black hole ---------- */
FX.blackHole=()=>{const gr=new T.Group();
  const halo=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{uA:{value:0}},transparent:true,depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vU;uniform float uA;void main(){float r=length(vU-.5)*2.;float a=smoothstep(1.,.18,r)*.82;gl_FragColor=vec4(0.,0.,.01,a*uA);}`}));
  halo.renderOrder=28;
  const disk=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{uT:{value:0},uA:{value:0},uC1:{value:FX.C.purple.clone()},uC2:{value:FX.C.green.clone()}},transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:NOISE+`varying vec2 vU;uniform float uT,uA;uniform vec3 uC1,uC2;void main(){vec2 p=(vU-.5)*2.;float r=length(p),a=atan(p.y,p.x);
      float sp=sin(a*3.+log(r+.02)*9.-uT*7.)*.5+.5;float n=vh_fbm(vec3(a*2.,r*6.-uT*2.,uT*.3));
      float ring=smoothstep(.26,.36,r)*smoothstep(1.,.5,r);float ein=exp(-pow((r-.3)/.022,2.))*2.2;float hole=smoothstep(.3,.26,r);
      vec3 c=mix(uC1,uC2,sp)*ring*(.35+.9*sp*n)+vec3(.85,1.,.95)*ein;gl_FragColor=vec4(c*(1.-hole)*uA,1.);}`}));
  disk.renderOrder=29;
  const core=new T.Mesh(new T.CircleGeometry(.285,48),new T.MeshBasicMaterial({color:0x000000,transparent:true,depthTest:false,depthWrite:false}));core.renderOrder=30;core.position.z=.01;
  gr.add(halo,disk,core);gr.userData={halo,disk,core};gr.position.z=1.2;root.add(gr);return gr};

/* ---------- eclipse (black sun + corona) ---------- */
FX.eclipse=()=>{const gr=new T.Group();
  const corona=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{uT:{value:0},uA:{value:0},uC1:{value:FX.C.green.clone()},uC2:{value:FX.C.purple.clone()}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:NOISE+`varying vec2 vU;uniform float uT,uA;uniform vec3 uC1,uC2;void main(){vec2 p=(vU-.5)*2.;float r=length(p),a=atan(p.y,p.x);
      float n=vh_fbm(vec3(cos(a)*2.5,sin(a)*2.5,uT*.4+r*2.));float fl=pow(n,2.2)*2.6;
      float edge=exp(-pow((r-.5)/.018,2.))*2.6;float glow=smoothstep(1.,.5,r)*step(.5,r)*(.25+fl*smoothstep(.95,.52,r));
      vec3 c=mix(uC2,uC1,clamp((r-.5)*3.+n*.6,0.,1.))*(glow*1.4)+vec3(.9,1.,.95)*edge;gl_FragColor=vec4(c*uA,1.);}`}));
  corona.renderOrder=3;
  const disc=new T.Mesh(new T.CircleGeometry(.5,64),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0,depthWrite:false}));disc.renderOrder=4;disc.position.z=.02;
  gr.add(corona,disc);gr.userData={corona,disc};root.add(gr);return gr};

/* ---------- space darkening (a black veil behind the action) ---------- */
let veil=null,veilA=0,veilT=0,lights=[];
FX.dark=(a,speed=1.5)=>{veilT=a;FX._ds=speed};
function veilStep(dt){if(!veil)return;veilA+=(veilT-veilA)*Math.min(1,dt*(FX._ds||1.5));veil.material.opacity=veilA*.88;veil.visible=veilA>.005;
  lights.forEach(l=>{l.o.intensity=l.i*(1-veilA*.45)})}

/* ---------- full-screen DOM overlays: white flash, vignette tint ---------- */
let flashEl=null,tintEl=null;
FX.screenFlash=(a=1,dur=.6,col='#fff')=>{if(!flashEl)return;flashEl.style.transition='none';flashEl.style.background=col;flashEl.style.opacity=a;void flashEl.offsetWidth;flashEl.style.transition=`opacity ${dur}s ease-out`;flashEl.style.opacity=0};
FX.tint=(a,col)=>{if(!tintEl)return;if(col)tintEl.style.setProperty('--vc',col);tintEl.style.opacity=a};

/* ---------- body material: wing energy, claw glow, tail glow, reactor, cracks, dissolve, silhouette, flash ---------- */
FX.patchBody=(mat)=>{const U={uTime:{value:0},uWing:{value:0},uHand:{value:0},uTail:{value:0},uCore:{value:0},uCrack:{value:0},uDis:{value:0},uDark:{value:0},uRim:{value:0},uFlash:{value:0},uRage:{value:0},uEmi:{value:1}};
  mat.userData.vh=U;mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 _vhmask;varying vec4 vMask;varying vec3 vOP;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvMask=_vhmask;vOP=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vMask;varying vec3 vOP;uniform float uTime,uWing,uHand,uTail,uCore,uCrack,uDis,uDark,uRim,uFlash,uRage,uEmi;'+NOISE)
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat vhN=vh_fbm(vOP*34.);if(uDis>0.&&vhN<uDis*1.15-.08)discard;')
      .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=(1.-uDark*.97);')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance*=uEmi*(1.-uDark)*(1.+vMask.w*uCore*1.6);
        float fl=.5+.5*sin(vOP.y*48.-uTime*9.+vOP.x*26.+vh_n(vOP*20.+uTime)*3.);
        totalEmissiveRadiance+=vMask.x*uWing*mix(vec3(.12,1.,.5),vec3(.62,.25,1.),fl)*(.35+fl*1.1);
        totalEmissiveRadiance+=vMask.y*uHand*vec3(.72,.22,1.)*(.75+.25*sin(uTime*22.+vOP.y*90.));
        totalEmissiveRadiance+=vMask.z*uTail*vec3(.25,1.,.62)*(.55+.45*sin(vOP.z*70.+vOP.y*40.-uTime*16.));
        totalEmissiveRadiance+=vMask.w*uCore*vec3(.25,1.,.72)*.55;
        float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.6);
        totalEmissiveRadiance+=fr*uRim*vec3(.3,1.,.65);
        totalEmissiveRadiance+=fr*uRage*mix(vec3(.85,.15,1.),vec3(1.,.2,.35),.5+.5*sin(uTime*6.))*1.4;
        float ck=vh_fbm(vOP*26.+3.1);float crack=smoothstep(.045,0.,abs(ck-.52))*uCrack;totalEmissiveRadiance+=crack*vec3(.45,1.,.75)*(3.+2.*sin(uTime*18.+vOP.y*30.));
        if(uDis>0.){float e=smoothstep(.11,0.,vhN-(uDis*1.15-.08));totalEmissiveRadiance+=e*vec3(.6,1.,.85)*6.;}
        totalEmissiveRadiance+=vec3(uFlash)*.55;`);};
  mat.customProgramCacheKey=()=>'vhBody';mat.needsUpdate=true;return U};

/* ---------- hologram material for the Phantom Legion (skinned) ---------- */
FX.holoMat=()=>{const m=new T.ShaderMaterial({skinning:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.FrontSide,
  uniforms:{uTime:{value:0},uA:{value:0},uDis:{value:0},uHot:{value:0},uC1:{value:FX.C.green.clone()},uC2:{value:FX.C.purple.clone()}},
  vertexShader:`#include <common>
    #include <skinning_pars_vertex>
    varying vec3 vN,vV,vOP;
    void main(){
    #include <skinbase_vertex>
    #include <begin_vertex>
    #include <beginnormal_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>
    #include <skinning_vertex>
    #include <project_vertex>
    vN=normalize(transformedNormal);vV=-mvPosition.xyz;vOP=position;}`,
  fragmentShader:NOISE+`varying vec3 vN,vV,vOP;uniform float uTime,uA,uDis,uHot;uniform vec3 uC1,uC2;
    void main(){float n=vh_fbm(vOP*30.);if(uDis>0.&&n<uDis*1.15-.08)discard;
      float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.);float scan=.5+.5*sin(vOP.y*260.-uTime*14.);float band=smoothstep(.97,1.,sin(vOP.y*9.-uTime*3.));
      float glitch=step(.93,fract(sin(floor(uTime*18.)*91.7)*43758.5));
      vec3 c=mix(uC2,uC1,fr*.7+.3)*(fr*2.6+.3+scan*.28+band*1.3)*(1.+uHot)+vec3(.5,1.,.8)*pow(fr,4.)*.8;
      if(uDis>0.)c+=vec3(.6,1.,.85)*smoothstep(.1,0.,n-(uDis*1.15-.08))*5.;
      gl_FragColor=vec4(c*uA*(1.-glitch*.6),1.);}`});return m};

/* ---------- lifecycle ---------- */
FX.init=(api)=>{A=api;FX.reset();
  root=new T.Group();root.name='vhFX';A.scene.add(root);
  const low=A.LOW();ps=PSys(low?700:1600,false);pf=PSys(low?1100:2600,true);root.add(ps.pts,pf.pts);
  veil=new T.Mesh(new T.PlaneGeometry(900,900),new T.MeshBasicMaterial({color:0x010006,transparent:true,opacity:0,depthWrite:false}));veil.position.z=-14;veil.renderOrder=2;veil.visible=false;root.add(veil);veilA=veilT=0;
  lights=[];A.scene.traverse(o=>{if(o.isLight&&o.intensity>0)lights.push({o,i:o.intensity})});
  if(!flashEl){flashEl=document.createElement('div');flashEl.id='vhFlash';document.body.appendChild(flashEl);
    tintEl=document.createElement('div');tintEl.id='vhTint';document.body.appendChild(tintEl)}
  flashEl.style.opacity=0;tintEl.style.opacity=0;return root};
FX.root=()=>root;
FX.reset=()=>{if(root){root.traverse(o=>{if(o.geometry&&o.geometry!==bladeGeo&&o.geometry!==bladeCore)o.geometry.dispose();if(o.material)o.material.dispose()});if(root.parent)root.parent.remove(root)}
  lights.forEach(l=>{l.o.intensity=l.i});lights=[];root=null;ps=pf=null;veil=null;flashes.length=0;if(flashEl){flashEl.style.opacity=0;tintEl.style.opacity=0}};
FX.update=(dt,time)=>{if(!root)return;
  const cam=A.camera,h=A.renderer?A.renderer.domElement.height:innerHeight;const sc=h/(2*Math.tan(T.MathUtils.degToRad(cam.fov/2)));
  if(ps){ps.m.uniforms.uScale.value=sc;pf.m.uniforms.uScale.value=sc;step(ps,dt);step(pf,dt)}
  for(let i=flashes.length-1;i>=0;i--){const f=flashes[i];f.life-=dt;const k=Math.max(0,f.life/f.max);f.sp.material.opacity=k*k;const s=f.size*(1+(1-k)*.6);f.sp.scale.set(s,s,1);
    if(f.life<=0){root.remove(f.sp);f.sp.material.dispose();flashes.splice(i,1)}}
  veilStep(dt)};
FX.kill=(o)=>{if(!o)return;if(o.parent)o.parent.remove(o);o.traverse(c=>{if(c.geometry&&c.geometry!==bladeGeo&&c.geometry!==bladeCore)c.geometry.dispose();if(c.material)c.material.dispose()})};
})(window.VH=window.VH||{});
