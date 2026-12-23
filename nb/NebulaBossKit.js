/* NEBULA BOSS KIT — shared engine for the Level 20/40/60/80 bosses (Frost Sovereign, Inferno Tyrant,
   Void Predator, Celestial Overlord). Each boss registers its own Boss/Animations/Attacks/Effects/AI;
   this file only holds the plumbing they share: game binding, spawn/update/death flow, the rig driver,
   the effect primitives, the synth helpers, titles, phases and the attack picker.
   The game calls: NB.bind(api) · NB.has(id) · NB.spawn(enemy) · NB.update(enemy,dt) · NB.frame(dt) · NB.mayDie(enemy) · NB.reset() */
(function(NB){
'use strict';
const T=THREE,PI=Math.PI,TAU=PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ss=x=>x*x*(3-2*x);
const angD=(a,b)=>{let d=(a-b)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return Math.abs(d)};
function segD(px,py,x0,y0,x1,y1){const dx=x1-x0,dy=y1-y0,l=dx*dx+dy*dy||1e-6;let k=((px-x0)*dx+(py-y0)*dy)/l;k=clamp(k,0,1);return Math.hypot(px-(x0+dx*k),py-(y0+dy*k))}
NB.U={clamp,lerp,ss,angD,segD,PI,TAU};
let A=null,B=null,post=null;const REG={};NB.cam={x:0,y:0,z:0};
NB.register=(def)=>{REG[def.id]=def;def.nb=1};
NB.has=id=>!!REG[id];NB.def=id=>REG[id];NB.DEFS=REG;
NB.hitP=(fn)=>{let n=0;for(const p of A.players)if(p.alive&&fn(p)){A.hurt(p);n++}return n};
NB.rayLen=(x,y,a)=>{return A.shotRay(x,y,a)};

/* =================== effects =================== */
const FX=NB.FX={};let root=null,ps=null,pf=null;const flashes=[];
const C=FX.C={white:new T.Color(0xffffff),ice:new T.Color(0x7fe4ff),frost:new T.Color(0xc8f6ff),deep:new T.Color(0x2a7dff),fire:new T.Color(0xff5a14),flame:new T.Color(0xffa42a),ember:new T.Color(0xffd36a),red:new T.Color(0xff2b2b),
  void:new T.Color(0xa040ff),violet:new T.Color(0x6a1cff),pink:new T.Color(0xff4fd8),gold:new T.Color(0xffc23d),sun:new T.Color(0xfff1a8),amber:new T.Color(0xff9d1c),warn:new T.Color(0xff3a5c),safe:new T.Color(0x39ff9a)};
const NOISE=`float nb_h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float nb_n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(nb_h(i),nb_h(i+vec3(1,0,0)),f.x),mix(nb_h(i+vec3(0,1,0)),nb_h(i+vec3(1,1,0)),f.x),f.y),mix(mix(nb_h(i+vec3(0,0,1)),nb_h(i+vec3(1,0,1)),f.x),mix(nb_h(i+vec3(0,1,1)),nb_h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float nb_f(vec3 p){return nb_n(p)*.55+nb_n(p*2.1)*.3+nb_n(p*4.3)*.15;}`;FX.NOISE=NOISE;
const VS_UV=`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;FX.VS_UV=VS_UV;
function PSys(n,front){const g=new T.BufferGeometry(),pos=new Float32Array(n*3),col=new Float32Array(n*3),sz=new Float32Array(n),al=new Float32Array(n);
  g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('color',new T.BufferAttribute(col,3).setUsage(T.DynamicDrawUsage));
  g.setAttribute('size',new T.BufferAttribute(sz,1).setUsage(T.DynamicDrawUsage));g.setAttribute('alpha',new T.BufferAttribute(al,1).setUsage(T.DynamicDrawUsage));
  const m=new T.ShaderMaterial({uniforms:{uTex:{value:A.glowTex},uScale:{value:600}},transparent:true,depthWrite:false,depthTest:!front,blending:T.AdditiveBlending,
    vertexShader:`attribute float size;attribute float alpha;attribute vec3 color;varying vec3 vC;varying float vA;uniform float uScale;void main(){vC=color;vA=alpha;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(256.,size*uScale/max(.1,-mv.z));gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform sampler2D uTex;varying vec3 vC;varying float vA;void main(){vec4 t=texture2D(uTex,gl_PointCoord);float a=t.a*vA;if(a<.004)discard;gl_FragColor=vec4(vC*a,1.);}`});
  const pts=new T.Points(g,m);pts.frustumCulled=false;pts.renderOrder=front?40:6;
  const F32=()=>new Float32Array(n);return {pts,n,pos,col,sz,al,g,m,i:0,vx:F32(),vy:F32(),vz:F32(),life:F32(),max:F32(),drag:F32(),grav:F32(),s0:F32(),s1:F32(),a0:F32(),mode:new Uint8Array(n),tx:F32(),ty:F32(),tz:F32(),om:F32(),fl:F32()}}
function emit(S,o){const i=S.i;S.i=(S.i+1)%S.n;S.pos[i*3]=o.x;S.pos[i*3+1]=o.y;S.pos[i*3+2]=o.z||0;S.vx[i]=o.vx||0;S.vy[i]=o.vy||0;S.vz[i]=o.vz||0;
  const c=o.c||C.white;S.col[i*3]=c.r;S.col[i*3+1]=c.g;S.col[i*3+2]=c.b;S.life[i]=S.max[i]=o.life||1;S.drag[i]=o.drag==null?1.5:o.drag;S.grav[i]=o.g||0;
  S.s0[i]=o.s||.4;S.s1[i]=o.s1==null?(o.s||.4)*.2:o.s1;S.a0[i]=o.a==null?1:o.a;S.mode[i]=o.mode||0;S.tx[i]=o.tx||0;S.ty[i]=o.ty||0;S.tz[i]=o.tz||0;S.om[i]=o.om||0;S.fl[i]=o.fl||1;S.sz[i]=S.s0[i];S.al[i]=0}
function pstep(S,dt){const {pos,vx,vy,vz,life,max,drag,grav,s0,s1,a0,mode,tx,ty,tz,om,fl,sz,al}=S;
  for(let i=0;i<S.n;i++){if(life[i]<=0){if(al[i]!==0){al[i]=0;sz[i]=0}continue}life[i]-=dt;const k=Math.max(0,life[i]/max[i]),j=i*3;
    if(mode[i]===1){const dx=tx[i]-pos[j],dy=ty[i]-pos[j+1],dz=tz[i]-pos[j+2],d=Math.hypot(dx,dy,dz)+1e-4,sp=Math.min(d/Math.max(.05,life[i]),70);
      vx[i]+=(dx/d*sp-vx[i])*Math.min(1,dt*7);vy[i]+=(dy/d*sp-vy[i])*Math.min(1,dt*7);vz[i]+=(dz/d*sp-vz[i])*Math.min(1,dt*7);if(d<.25)life[i]=Math.min(life[i],.05)}
    else if(mode[i]===2){const dx=pos[j]-tx[i],dy=pos[j+1]-ty[i],r=Math.hypot(dx,dy)+1e-4,a=Math.atan2(dy,dx)+om[i]*dt*(3/(r+.6)),nr=Math.max(0,r-dt*(1.2+5/(r+.5))*fl[i]);
      pos[j]=tx[i]+Math.cos(a)*nr;pos[j+1]=ty[i]+Math.sin(a)*nr;if(nr<.3)life[i]=Math.min(life[i],.06);vx[i]=vy[i]=0}
    else{const dr=Math.exp(-drag[i]*dt);vx[i]*=dr;vy[i]*=dr;vz[i]*=dr;vy[i]-=grav[i]*dt}
    pos[j]+=vx[i]*dt;pos[j+1]+=vy[i]*dt;pos[j+2]+=vz[i]*dt;const fin=Math.min(1,(1-k)*max[i]/.06);al[i]=a0[i]*Math.min(fin,k<.35?k/.35:1);sz[i]=s1[i]+(s0[i]-s1[i])*k}
  const a=S.g.attributes;a.position.needsUpdate=a.color.needsUpdate=a.size.needsUpdate=a.alpha.needsUpdate=true}
FX.p=o=>pf&&emit(pf,o);FX.pw=o=>ps&&emit(ps,o);
FX.spark=(x,y,c,n=10,sp=8,s=.35,life=.5,g=3)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,v=sp*(.35+Math.random()*.65);FX.p({x,y,z:1,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:(Math.random()-.5)*v*.4,c:Math.random()<.3?C.white:c,s:s*(.6+Math.random()*.8),s1:0,life:life*(.6+Math.random()*.8),drag:2.2,g})}};
FX.charge=(x,y,z,c,n=6,R=6,life=.7,s=.45)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,r=R*(.5+Math.random()*.5);FX.p({x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,z:z+(Math.random()-.5)*2,mode:1,tx:x,ty:y,tz:z,c,s,s1:s*.3,life:life*(.7+Math.random()*.5)})}};
FX.swirl=(x,y,c,n=4,R=8,om=2,s=.4,life=2.4,fl=1)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,r=R*(.55+Math.random()*.45);FX.p({x:x+Math.cos(a)*r,y:y+Math.sin(a)*r,z:.5,mode:2,tx:x,ty:y,om,fl,c,s:s*(.6+Math.random()*.7),s1:s*.4,life})}};
FX.light=(c,size,front=true)=>{const sp=new T.Sprite(new T.SpriteMaterial({map:A.glowTex,color:c,blending:T.AdditiveBlending,transparent:true,depthWrite:false,depthTest:!front}));sp.renderOrder=front?41:7;sp.scale.set(size,size,1);root.add(sp);return sp};
FX.flash=(x,y,z,c,size,life,front=true)=>{const sp=FX.light(c,size,front);sp.position.set(x,y,z);flashes.push({sp,life,max:life,size});return sp};
FX.kill=(o,keepGeo)=>{if(!o)return;if(o.parent)o.parent.remove(o);o.traverse(c=>{if(c.geometry&&!keepGeo&&!c.geometry.userData.shared)c.geometry.dispose();if(c.material)(Array.isArray(c.material)?c.material:[c.material]).forEach(m=>m.dispose())})};
FX.add=o=>{root.add(o);return o};FX.root=()=>root;
/* radial band / sector / disc shader */
const WAVE_F=`varying vec2 vP;uniform float uR,uW,uAng,uSpan,uAlpha,uTime,uMode;uniform vec3 uC1,uC2;
 float ad(float a,float b){float d=mod(a-b+3.14159265,6.2831853)-3.14159265;return abs(d);}
 void main(){float d=length(vP),a=atan(vP.y,vP.x);float span=uSpan>3.1?1.:smoothstep(uSpan,uSpan-.14,ad(a,uAng));vec3 c;float I;
  if(uMode<.5){float x=(d-uR)/uW;float lead=exp(-x*x*9.)*1.6;float wake=x<0.?exp(x*1.6)*.55:0.;float fl=.82+.18*sin(a*38.+uTime*24.);I=(lead+wake)*fl;c=mix(uC2,uC1,clamp(lead,0.,1.));c+=vec3(1.)*pow(clamp(lead-.9,0.,1.),2.)*.8;}
  else if(uMode<1.5){float fill=step(d,uR)*(.16+.1*sin(uTime*14.))*(.4+.6*d/uR);float rim=exp(-pow((d-uR)/.18,2.))*.8;float edge=uSpan>3.1?0.:exp(-pow((ad(a,uAng)-uSpan)*d/.16,2.))*step(d,uR)*.9;I=fill+rim+edge;c=mix(uC2,uC1,clamp(rim+edge,0.,1.));span=uSpan>3.1?1.:step(ad(a,uAng),uSpan+.05);}
  else{float ring=exp(-pow((d-uR)/max(.08,uW*.25),2.))*1.2;float fill=step(d,uR)*(.12+.08*sin(uTime*12.));I=ring+fill;c=mix(uC2,uC1,clamp(ring,0.,1.));}
  gl_FragColor=vec4(c*I*span*uAlpha,1.);}`;
FX.wave=(o)=>{const size=o.size||30,m=new T.ShaderMaterial({uniforms:{uSize:{value:+size.toFixed(2)},uR:{value:o.r||1},uW:{value:o.w||1},uAng:{value:o.ang||0},uSpan:{value:o.span==null?4:o.span},uAlpha:{value:o.alpha==null?1:o.alpha},uTime:{value:0},uMode:{value:o.mode||0},uC1:{value:(o.c1||C.white).clone()},uC2:{value:(o.c2||C.ice).clone()}},
    vertexShader:`varying vec2 vP;uniform float uSize;void main(){vP=(uv-.5)*2.*uSize;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:WAVE_F,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending});
  const me=new T.Mesh(new T.PlaneGeometry(size*2,size*2),m);me.position.set(o.x||0,o.y||0,o.z==null?1.5:o.z);me.renderOrder=o.ro||30;me.frustumCulled=false;root.add(me);return me};
/* beam: styles 0 energy · 1 flame · 2 frost · 3 solar · 4 void */
const BEAM_F=NOISE+`varying vec2 vU;uniform float uTime,uAlpha,uLen,uHot,uStyle;uniform vec3 uC,uC2;
 void main(){float x=(vU.x-.5)*2.,y=vU.y*uLen;float tip=smoothstep(0.,.03,vU.y)*smoothstep(1.,.985,vU.y);vec3 c;
  if(uStyle<.5){float core=exp(-x*x*38.)*1.9,glow=exp(-x*x*3.2)*1.15,n=.5+.5*sin(y*1.1-uTime*38.+sin(y*.35+uTime*9.)*2.2);c=mix(uC,vec3(1.),clamp(core*.8,0.,1.))*(core+glow*(.55+.35*n));}
  else if(uStyle<1.5){float n=nb_f(vec3(x*2.2,y*.45-uTime*9.,uTime*1.7));float w=1.-abs(x);float body=smoothstep(.0,.55,w*(.55+n*.9)-.12);float core=exp(-x*x*14.)*(.7+n);
   c=mix(uC2,uC,clamp(body,0.,1.))*body*1.4+vec3(1.,.92,.6)*core*1.3;c*=1.+uHot;}
  else if(uStyle<2.5){float n=nb_f(vec3(x*3.,y*.6-uTime*6.,uTime));float body=exp(-x*x*(2.6+n*3.))*(.7+.6*n);float core=exp(-x*x*45.)*1.6;float sp=step(.93,nb_h(vec3(floor(vec2(x*9.,y*2.-uTime*20.)),1.)));
   c=mix(uC2,uC,body)*body*1.3+vec3(.9,1.,1.)*(core+sp*.8*body);}
  else if(uStyle<3.5){float core=exp(-x*x*30.)*2.2,glow=exp(-x*x*2.)*1.1,r=.5+.5*sin(y*.8-uTime*24.);float rays=pow(abs(sin(x*7.+uTime*3.)),12.)*glow;c=mix(uC,vec3(1.,1.,.92),clamp(core,0.,1.))*(core+glow*(.6+.3*r))+uC2*rays;}
  else{float n=nb_f(vec3(x*2.,y*.5-uTime*7.,uTime*.7));float glow=exp(-x*x*(3.+n*4.));float core=exp(-x*x*60.)*1.4;c=mix(uC2,uC,glow)*glow*(.6+n*.9)+vec3(1.,.85,1.)*core;}
  gl_FragColor=vec4(c*uAlpha*tip,1.);}`;
FX.beam=(c,w,style=0,c2)=>{const g=new T.PlaneGeometry(1,1,1,1);g.translate(0,.5,0);
  const m=new T.ShaderMaterial({uniforms:{uTime:{value:0},uAlpha:{value:0},uLen:{value:30},uHot:{value:0},uStyle:{value:style},uC:{value:(c||C.ice).clone()},uC2:{value:(c2||c||C.ice).clone()}},vertexShader:VS_UV,fragmentShader:BEAM_F,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending});
  const me=new T.Mesh(g,m);me.renderOrder=32;me.frustumCulled=false;me.scale.set(w||2.4,30,1);root.add(me);return me};
FX.aimBeam=(m,x,y,a,L,w)=>{m.position.set(x,y,1.6);m.rotation.z=a-PI/2;m.scale.set(w,L,1);m.material.uniforms.uLen.value=L};
/* ribbon: a strip through a list of points (tendrils, chains, trails) */
FX.ribbon=(n,c,w,style=0,c2)=>{const g=new T.BufferGeometry(),pos=new Float32Array(n*2*3),uv=new Float32Array(n*2*2),idx=[];
  for(let i=0;i<n;i++){uv[i*4]=0;uv[i*4+1]=i/(n-1);uv[i*4+2]=1;uv[i*4+3]=i/(n-1);if(i<n-1){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}}
  g.setAttribute('position',new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(idx);
  const m=new T.ShaderMaterial({uniforms:{uTime:{value:0},uAlpha:{value:1},uLen:{value:10},uStyle:{value:style},uC:{value:(c||C.void).clone()},uC2:{value:(c2||c||C.void).clone()}},vertexShader:VS_UV,
    fragmentShader:NOISE+`varying vec2 vU;uniform float uTime,uAlpha,uLen,uStyle;uniform vec3 uC,uC2;void main(){float x=(vU.x-.5)*2.;vec3 c;
      if(uStyle<.5){float n=nb_f(vec3(x*2.,vU.y*uLen*.6-uTime*5.,uTime));float g=exp(-x*x*(2.5+n*3.));c=mix(uC2,uC,g)*g*(.7+n)+vec3(1.,.8,1.)*exp(-x*x*40.)*.9;}
      else{float link=abs(fract(vU.y*uLen*1.4)-.5)*2.;float ring=smoothstep(.55,.85,link)*exp(-x*x*3.)+exp(-pow(abs(x)-.55,2.)*60.)*step(link,.6);c=mix(uC2,uC,ring)*(ring*1.6+.15)+vec3(1.,1.,.85)*exp(-x*x*30.)*.25;}
      gl_FragColor=vec4(c*uAlpha,1.);}`,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,side:T.DoubleSide});
  const me=new T.Mesh(g,m);me.renderOrder=33;me.frustumCulled=false;root.add(me);
  me.userData.set=(pts,width)=>{const W=width||w;let L=0;for(let i=0;i<n;i++){const p=pts[Math.min(i,pts.length-1)],q=pts[Math.min(i+1,pts.length-1)],o=pts[Math.max(i-1,0)];let dx=q.x-o.x,dy=q.y-o.y;const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
    const taper=W*(i===n-1?.15:1)*(p.w==null?1:p.w);pos[i*6]=p.x-dy*taper/2;pos[i*6+1]=p.y+dx*taper/2;pos[i*6+2]=p.z||1.7;pos[i*6+3]=p.x+dy*taper/2;pos[i*6+4]=p.y-dx*taper/2;pos[i*6+5]=p.z||1.7;if(i)L+=Math.hypot(p.x-o.x,p.y-o.y)}
    m.uniforms.uLen.value=L||1;g.attributes.position.needsUpdate=true};return me};
/* crystals, orbs */
let shardGeo=null;FX.shard=(c,size,core=true)=>{if(!shardGeo){shardGeo=new T.OctahedronGeometry(1,0);shardGeo.scale(.32,1,.32);shardGeo.userData.shared=1}
  const gr=new T.Group(),m1=new T.MeshBasicMaterial({color:c||C.ice,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}),a=new T.Mesh(shardGeo,m1);a.renderOrder=33;gr.add(a);
  if(core){const b=new T.Mesh(shardGeo,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}));b.scale.set(.45,.7,.45);b.renderOrder=34;gr.add(b)}
  const gl=FX.light(c||C.ice,2.2);root.remove(gl);gl.renderOrder=31;gr.add(gl);gr.scale.setScalar(size||1);root.add(gr);gr.userData.gl=gl;return gr};
FX.orb=(c,size,c2)=>{const gr=new T.Group(),a=FX.light(c,size*2.6);root.remove(a);const b=FX.light(c2||C.white,size*1.1);root.remove(b);a.renderOrder=34;b.renderOrder=35;gr.add(a,b);root.add(gr);gr.userData={a,b};return gr};
/* shield / sphere with a hex fresnel shell */
FX.sphere=(c,R,style=0)=>{const m=new T.ShaderMaterial({uniforms:{uT:{value:0},uA:{value:1},uHP:{value:1},uHit:{value:0},uC:{value:c.clone()},uSt:{value:style}},transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`varying vec3 vN,vV,vP;void main(){vP=position;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:NOISE+`varying vec3 vN,vV,vP;uniform float uT,uA,uHP,uHit,uSt;uniform vec3 uC;void main(){float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);
      vec3 p=normalize(vP);vec2 q=vec2(atan(p.z,p.x)*3.,p.y*5.);vec2 h=abs(fract(q+vec2(.5*step(1.,mod(floor(q.y),2.)),0.))-.5);float hex=smoothstep(.42,.5,max(h.x*1.5+h.y*.5,h.y));
      float n=nb_f(p*4.+uT*.5);float crack=uSt<.5?smoothstep(.06,.0,abs(n-.5))*(1.-uHP)*2.:0.;
      float I=uSt<.5?(fr*1.2+hex*.45*(.4+.6*fr)+uHit*1.5*fr+crack)*(.35+.65*uHP):(fr*1.6+pow(n,3.)*1.2+.15)*(1.+uHit);
      gl_FragColor=vec4(uC*I*uA,1.);}`});
  const me=new T.Mesh(new T.SphereGeometry(R,40,24),m);me.renderOrder=29;root.add(me);return me};
/* holograms / afterimages for skinned clones */
FX.holoMat=(c1,c2)=>new T.ShaderMaterial({skinning:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{uTime:{value:0},uA:{value:0},uDis:{value:0},uHot:{value:0},uC1:{value:(c1||C.void).clone()},uC2:{value:(c2||C.violet).clone()}},
  vertexShader:`#include <common>
    #include <skinning_pars_vertex>
    varying vec3 vN,vV,vOP;void main(){
    #include <skinbase_vertex>
    #include <begin_vertex>
    #include <beginnormal_vertex>
    #include <skinnormal_vertex>
    #include <defaultnormal_vertex>
    #include <skinning_vertex>
    #include <project_vertex>
    vN=normalize(transformedNormal);vV=-mvPosition.xyz;vOP=position;}`,
  fragmentShader:NOISE+`varying vec3 vN,vV,vOP;uniform float uTime,uA,uDis,uHot;uniform vec3 uC1,uC2;void main(){float n=nb_f(vOP*30.);if(uDis>0.&&n<uDis*1.15-.08)discard;
    float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.);float scan=.5+.5*sin(vOP.y*200.-uTime*12.);vec3 c=mix(uC2,uC1,fr*.7+.3)*(fr*2.4+.25+scan*.22)*(1.+uHot);
    if(uDis>0.)c+=uC1*smoothstep(.1,0.,n-(uDis*1.15-.08))*4.;gl_FragColor=vec4(c*uA,1.);}`});
/* body material: four mask glows, rim, rage, cracks, coat (ice / ash), dissolve, silhouette, hit flash */
FX.patchBody=(mat,cols,SH)=>{const v3=c=>({value:new T.Color(c)});const U=SH||{uTime:{value:0},uA:{value:0},uB:{value:0},uC:{value:0},uD:{value:0},uCrack:{value:0},uDis:{value:0},uDark:{value:0},uRim:{value:0},uFlash:{value:0},uRage:{value:0},uEmi:{value:1},uCoat:{value:0},
    cA:v3(cols.a),cB:v3(cols.b),cC:v3(cols.c),cD:v3(cols.d),cCrack:v3(cols.crack||cols.a),cRim:v3(cols.rim||cols.a),cRage:v3(cols.rage||cols.d),cCoat:v3(cols.coat||0xdff6ff),cDis:v3(cols.dis||cols.a)};
  mat.userData.nb=U;mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 _vhmask;varying vec4 vMask;varying vec3 vOP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMask=_vhmask;vOP=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vMask;varying vec3 vOP;uniform float uTime,uA,uB,uC,uD,uCrack,uDis,uDark,uRim,uFlash,uRage,uEmi,uCoat;uniform vec3 cA,cB,cC,cD,cCrack,cRim,cRage,cCoat,cDis;'+NOISE)
      .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat nbN=nb_f(vOP*60.);if(uDis>0.&&nbN<uDis*1.15-.08)discard;')
      .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,cCoat,uCoat*.75)*(1.-uDark*.97);')
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        totalEmissiveRadiance*=uEmi*(1.-uDark);float fl=.5+.5*sin(vOP.y*90.-uTime*8.+vOP.x*50.+nb_n(vOP*40.+uTime)*3.);
        totalEmissiveRadiance+=vMask.x*uA*cA*(.35+fl*1.1);totalEmissiveRadiance+=vMask.y*uB*cB*(.75+.25*sin(uTime*20.+vOP.y*120.));
        totalEmissiveRadiance+=vMask.z*uC*cC*(.55+.45*sin(vOP.z*120.+vOP.y*60.-uTime*14.));totalEmissiveRadiance+=vMask.w*uD*cD;
        float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.6);totalEmissiveRadiance+=fr*uRim*cRim+fr*uRage*cRage*(1.1+.4*sin(uTime*6.));
        totalEmissiveRadiance+=uCoat*(cCoat*.25*fr+vec3(.7,.9,1.)*pow(nb_n(vOP*220.),12.)*1.5);
        float ck=nb_f(vOP*48.+3.1);totalEmissiveRadiance+=smoothstep(.045,0.,abs(ck-.52))*uCrack*cCrack*(3.+2.*sin(uTime*18.+vOP.y*60.));
        if(uDis>0.){float e=smoothstep(.11,0.,nbN-(uDis*1.15-.08));totalEmissiveRadiance+=e*cDis*6.;}
        totalEmissiveRadiance+=vec3(uFlash)*.55;`)};
  mat.customProgramCacheKey=()=>'nbBody';mat.needsUpdate=true;return U};
/* darkness veil, screen flash, colour tint */
let veil=null,veilA=0,veilT=0,veilS=1.5,lights=[],flashEl=null,tintEl=null;
FX.dark=(a,s=1.5)=>{veilT=a;veilS=s};
FX.screenFlash=(a=1,dur=.6,col='#fff')=>{if(!flashEl)return;flashEl.style.transition='none';flashEl.style.background=col;flashEl.style.opacity=a;void flashEl.offsetWidth;flashEl.style.transition=`opacity ${dur}s ease-out`;flashEl.style.opacity=0};
FX.tint=(a,col)=>{if(!tintEl)return;if(col)tintEl.style.setProperty('--nc',col);tintEl.style.opacity=a};
/* telegraphs */
FX.teleSector=(hz,x,y,a,span,R,dur,c1,c2)=>{const m=FX.wave({x,y,mode:1,r:R,ang:a,span,size:R+2,c1:c1||C.warn,c2:c2||C.violet,alpha:0,ro:25});
  const h={t:0,m,u(dt){this.t+=dt;const U=m.material.uniforms,k=this.t/dur;U.uTime.value+=dt*(1+k*2);U.uAlpha.value=Math.min(1,this.t*4)*(k>.9?(1-k)/.1:1)*.9;return this.t<dur},kill(){FX.kill(m)}};hz.push(h);return h};
FX.teleDisc=(hz,x,y,R,dur,c1,c2,shrink=true)=>{const m=FX.wave({x,y,mode:2,r:R,w:1,size:R+1.5,c1:c1||C.warn,c2:c2||C.violet,alpha:0,ro:25});
  const h={t:0,m,x,y,u(dt){this.t+=dt;const U=m.material.uniforms,k=this.t/dur;U.uTime.value+=dt*(1+k*3);U.uR.value=shrink?R*(1.25-.25*k):R*(.3+.7*ss(Math.min(1,k*1.4)));U.uAlpha.value=Math.min(1,this.t*4)*(k>.9?(1-k)/.1:1);return this.t<dur},kill(){FX.kill(m)}};hz.push(h);return h};
FX.teleLine=(hz,x,y,a,L,w,c,dur,alpha=.5)=>{const m=FX.beam(c||C.warn,w,0);FX.aimBeam(m,x,y,a,L,w);
  const h={t:0,m,u(dt){this.t+=dt;const k=this.t/dur,U=m.material.uniforms;U.uTime.value+=dt;U.uAlpha.value=alpha*(.55+.45*Math.sin(this.t*(18+k*30)))*Math.min(1,this.t*6)*(k>.85?(1-k)/.15:1);return this.t<dur},kill(){FX.kill(m)}};hz.push(h);return h};
FX.teleBand=(hz,y,h,dir,dur,col)=>{const L=2*(A.XB+6);const m=new T.Mesh(new T.PlaneGeometry(L,h),new T.ShaderMaterial({uniforms:{uT:{value:0},uA:{value:0},uD:{value:dir},uN:{value:L/2.6},uC:{value:(col||C.warn).clone()}},transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,vertexShader:VS_UV,
    fragmentShader:`varying vec2 vU;uniform float uT,uA,uD,uN;uniform vec3 uC;void main(){float x=uD>0.?vU.x:1.-vU.x;float e=exp(-pow(vU.y/.05,2.))+exp(-pow((1.-vU.y)/.05,2.));float ch=fract(x*uN-uT*3.-abs(vU.y-.5)*1.4);float chev=uD==0.?0.:smoothstep(0.,.06,ch)*smoothstep(.3,.18,ch);
      gl_FragColor=vec4((uC*(.13+.07*sin(uT*16.)+e*1.1)+mix(uC,vec3(1.),.5)*chev*.55)*uA,1.);}`}));m.position.set(0,y,1.3);m.renderOrder=25;m.frustumCulled=false;root.add(m);
  const hh={t:0,u(dt){this.t+=dt;const U=m.material.uniforms;U.uT.value+=dt;const k=this.t/dur;U.uA.value=Math.min(1,this.t*5)*(k>.88?Math.max(0,(1-k)/.12):1);return this.t<dur},kill(){FX.kill(m)}};hz.push(hh);return hh};
FX.ring=(hz,x,y,o={})=>{const m=FX.wave({x,y,r:o.r0||1,w:o.w||1.6,span:4,c1:o.c1||C.white,c2:o.c2||C.ice,size:o.max||40,alpha:o.alpha==null?1:o.alpha,ro:o.ro||31});
  const h={R:o.r0||1,u(dt){this.R+=(o.sp||24)*dt;const U=m.material.uniforms;U.uR.value=Math.max(.1,this.R);U.uTime.value+=dt;U.uAlpha.value=(o.alpha==null?1:o.alpha)*Math.max(0,1-this.R/(o.max||40));
    if(o.hurt&&this.R>0)NB.hitP(p=>Math.abs(Math.hypot(p.x-x,p.y-y)-this.R)<o.hurt&&(!o.span||angD(Math.atan2(p.y-y,p.x-x),o.ang||0)<o.span));if(o.push)NB.push(x,y,this.R,o.push,dt);return this.R<(o.max||40)},kill(){FX.kill(m)}};hz.push(h);return h};
FX.init=()=>{FX.reset();root=new T.Group();root.name='nbFX';A.scene.add(root);const low=A.LOW();ps=PSys(low?700:1600,false);pf=PSys(low?1100:2800,true);root.add(ps.pts,pf.pts);
  veil=new T.Mesh(new T.PlaneGeometry(900,900),new T.MeshBasicMaterial({color:0x010006,transparent:true,opacity:0,depthWrite:false}));veil.position.z=-14;veil.renderOrder=2;veil.visible=false;root.add(veil);veilA=veilT=0;
  lights=[];A.scene.traverse(o=>{if(o.isLight&&o.intensity>0)lights.push({o,i:o.intensity})});
  if(!flashEl){flashEl=document.createElement('div');flashEl.id='nbFlash';document.body.appendChild(flashEl);tintEl=document.createElement('div');tintEl.id='nbTint';document.body.appendChild(tintEl)}
  flashEl.style.opacity=0;tintEl.style.opacity=0};
FX.reset=()=>{if(root){root.traverse(o=>{if(o.geometry&&!o.geometry.userData.shared)o.geometry.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())});if(root.parent)root.parent.remove(root)}
  lights.forEach(l=>{l.o.intensity=l.i});lights=[];root=null;ps=pf=null;veil=null;flashes.length=0;if(flashEl){flashEl.style.opacity=0;tintEl.style.opacity=0}};
FX.update=(dt)=>{if(!root)return;const cam=A.camera,h=A.renderer?A.renderer.domElement.height:innerHeight,sc=h/(2*Math.tan(T.MathUtils.degToRad(cam.fov/2)));
  if(ps){ps.m.uniforms.uScale.value=sc;pf.m.uniforms.uScale.value=sc;pstep(ps,dt);pstep(pf,dt)}
  for(let i=flashes.length-1;i>=0;i--){const f=flashes[i];f.life-=dt;const k=Math.max(0,f.life/f.max);f.sp.material.opacity=k*k;const s=f.size*(1+(1-k)*.6);f.sp.scale.set(s,s,1);if(f.life<=0){root.remove(f.sp);f.sp.material.dispose();flashes.splice(i,1)}}
  if(veil){veilA+=(veilT-veilA)*Math.min(1,dt*veilS);veil.material.opacity=veilA*.88;veil.visible=veilA>.005;lights.forEach(l=>{l.o.intensity=l.i*(1-veilA*.45)})}};

/* player effects: slow (frost), push (shockwaves), pull */
NB.slow=(p,sec,k)=>{p._nbSlow=Math.max(p._nbSlow||0,sec);p._nbSlowK=Math.min(p._nbSlowK==null||!(p._nbSlow>0)?1:p._nbSlowK,k)};
NB.push=(x,y,R,str,dt)=>{for(const p of A.players){if(!p.alive)continue;const dx=p.x-x,dy=p.y-y,d=Math.hypot(dx,dy)+1e-4;if(Math.abs(d-R)<3){p.x=clamp(p.x+dx/d*str*dt,-A.XB,A.XB);p.y=clamp(p.y+dy/d*str*dt,A.YB,3)}}};
NB.pull=(x,y,R,str,dt)=>{for(const p of A.players){if(!p.alive)continue;const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy)+1e-4;if(d<R){const k=(1-d/R);p.x=clamp(p.x+dx/d*str*(.25+.75*k)*dt,-A.XB,A.XB);p.y=clamp(p.y+dy/d*str*(.25+.75*k)*dt,A.YB,3)}}};
function playerFx(dt){for(const p of A.players){if(p._nbPx==null){p._nbPx=p.x;p._nbPy=p.y}
    if(p._nbSlow>0&&p.alive){p._nbSlow-=dt;const k=p._nbSlowK;p.x=p._nbPx+(p.x-p._nbPx)*k;p.y=p._nbPy+(p.y-p._nbPy)*k;if(Math.random()<.5)FX.p({x:p.x+(Math.random()-.5)*1.6,y:p.y+(Math.random()-.5)*1.6,z:1.5,vy:.5,c:B&&B.def.slowCol||C.frost,s:.4,s1:0,life:.5})}
    else p._nbSlowK=1;p._nbPx=p.x;p._nbPy=p.y}}

/* =================== audio =================== */
const SND=NB.Snd={};let ac=null,out=null,bus=null,rev=null,nb=null,shp=null;const last={},vo={},voL={};
function sok(){ac=A&&A.ac;if(!ac||A.muted||!A.SET.sfx||A.studio)return false;if(!out)sbuild();return true}SND.ok=sok;
function sbuild(){out=ac.createGain();out.gain.value=.9;const lim=ac.createDynamicsCompressor();lim.threshold.value=-7;lim.knee.value=5;lim.ratio.value=10;lim.attack.value=.002;lim.release.value=.22;bus=ac.createGain();out.connect(lim).connect(bus).connect(A.sfxG);
  rev=ac.createConvolver();const L=ac.sampleRate*2.8|0,b=ac.createBuffer(2,L,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<L;i++){const x=i/L;d[i]=(Math.random()*2-1)*Math.pow(1-x,2.6)*(x<.01?x/.01:1)}}
  rev.buffer=b;const rg=ac.createGain();rg.gain.value=.4;const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=140;rev.connect(hp).connect(rg).connect(lim);
  nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  shp=ac.createWaveShaper();const cv=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;cv[i]=Math.tanh(x*2.6)}shp.curve=cv}
const now=()=>ac.currentTime;
function dest(o){let d=out;if(o&&o.pan!=null&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=clamp(o.pan,-1,1);p.connect(out);d=p;if(o.rev){const s=ac.createGain();s.gain.value=o.rev;p.connect(s).connect(rev)}return d}
  if(o&&o.rev){const g=ac.createGain();g.connect(out);const s=ac.createGain();s.gain.value=o.rev;g.connect(s).connect(rev);return g}return d}
function env(g,t,a,v,d,curve){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);if(curve==='lin')g.gain.linearRampToValueAtTime(0,t+a+d);else g.gain.setTargetAtTime(0,t+a,d/4)}
SND.osc=(type,f0,f1,dur,v,o={})=>{if(!sok())return;const t=now()+(o.dl||0)+.01,s=ac.createOscillator(),g=ac.createGain();s.type=type;s.frequency.setValueAtTime(f0,t);if(f1&&f1!==f0)s.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t+dur*(o.sl||1));if(o.det)s.detune.value=o.det;
  let n=s;if(o.lp){const f=ac.createBiquadFilter();f.type=o.lpt||'lowpass';f.frequency.setValueAtTime(o.lp,t);if(o.lp1)f.frequency.exponentialRampToValueAtTime(o.lp1,t+dur);f.Q.value=o.q||1;n.connect(f);n=f}
  if(o.dist){const w=ac.createWaveShaper();w.curve=shp.curve;n.connect(w);n=w}
  if(o.trem){const l=ac.createOscillator(),lg=ac.createGain(),tg=ac.createGain();l.frequency.value=o.trem;lg.gain.value=.5;l.connect(lg).connect(tg.gain);tg.gain.value=.5;n.connect(tg);n=tg;l.start(t);l.stop(t+dur+.5)}
  if(o.fm){const m=ac.createOscillator(),mg=ac.createGain();m.frequency.value=f0*o.fm;mg.gain.value=f0*(o.fmi||2);m.connect(mg).connect(s.frequency);m.start(t);m.stop(t+dur+.5)}
  n.connect(g).connect(dest(o));env(g,t,o.a||.005,v,dur,o.curve);s.start(t);s.stop(t+dur+.6)};
SND.noise=(dur,v,o={})=>{if(!sok())return;const t=now()+(o.dl||0)+.01,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;f.type=o.type||'bandpass';f.frequency.setValueAtTime(o.f0||1000,t);if(o.f1)f.frequency.exponentialRampToValueAtTime(o.f1,t+dur*(o.sl||1));f.Q.value=o.q||1;
  let n=f;s.connect(f);if(o.am){const l=ac.createOscillator(),lg=ac.createGain(),tg=ac.createGain();l.type='square';l.frequency.value=o.am;lg.gain.value=.5;tg.gain.value=.5;l.connect(lg).connect(tg.gain);f.connect(tg);n=tg;l.start(t);l.stop(t+dur+.5)}
  n.connect(g).connect(dest(o));if(o.swell){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+dur*o.swell);g.gain.linearRampToValueAtTime(0,t+dur)}else env(g,t,o.a||.005,v,dur,o.curve);s.start(t,Math.random()*1.5);s.stop(t+dur+.6)};
SND.samp=(k,v,rate,o={})=>{if(!sok())return;const b=A.SFXB&&A.SFXB[k];if(!b)return;const t=now()+(o.dl||0)+.01,s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=rate*(1+(Math.random()-.5)*.04);
  let n=s;if(o.lp){const f=ac.createBiquadFilter();f.type=o.hp?'highpass':'lowpass';f.frequency.value=o.lp;s.connect(f);n=f}g.gain.value=v;n.connect(g).connect(dest(o));s.start(t)};
SND.sub=(f0,f1,dur,v,o={})=>SND.osc('sine',f0,f1,dur,v,Object.assign({dist:true,a:.01},o));
SND.gate=(k,gap)=>{const t=performance.now()/1000;if(t-(last[k]||0)<gap)return false;last[k]=t;return true};
SND.pan=x=>clamp((x||0)/15,-.85,.85);
SND.sus=(type,f,v,o={})=>{if(!sok())return null;const t=now()+.01,s=ac.createOscillator(),g=ac.createGain();s.type=type;s.frequency.value=f;if(o.det)s.detune.value=o.det;let n=s;
  if(o.lp){const fl=ac.createBiquadFilter();fl.type='lowpass';fl.frequency.value=o.lp;fl.Q.value=o.q||1;if(o.lfo){const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=o.lfo;lg.gain.value=o.lfoD||o.lp*.5;l.connect(lg).connect(fl.frequency);l.start(t)}n.connect(fl);n=fl}
  if(o.dist){const w=ac.createWaveShaper();w.curve=shp.curve;n.connect(w);n=w}n.connect(g).connect(dest(o));g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.08));s.start(t);return {s,g}};
SND.susN=(v,o={})=>{if(!sok())return null;const t=now()+.01,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;f.type=o.type||'bandpass';f.frequency.value=o.f||800;f.Q.value=o.q||1;
  if(o.lfo){const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=o.lfo;lg.gain.value=o.lfoD||400;l.connect(lg).connect(f.frequency);l.start(t)}s.connect(f).connect(g).connect(dest(o));g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.1));s.start(t);return {s,g}};
SND.held=(parts,rel=.35)=>({stop(){if(!ac)return;const t=now();parts.filter(Boolean).forEach(p=>{try{p.g.gain.cancelScheduledValues(t);p.g.gain.setValueAtTime(p.g.gain.value,t);p.g.gain.linearRampToValueAtTime(0,t+rel);p.s.stop(t+rel+.05)}catch(e){}})}});
SND.loadVoice=(id,keys)=>{if(!A.ac)return;keys.forEach(k=>{const n=id+'_'+k;if(vo[n]||voL[n])return;voL[n]=1;fetch('voice/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(A.decodeClip).then(b=>{vo[n]=b}).catch(()=>{})})};
SND.voice=(id,k,v=1)=>{const b=vo[id+'_'+k];if(!sok()||!b)return 0;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;g.gain.value=v;s.connect(g).connect(dest({rev:.22}));s.start(now()+.02);try{A.duckM&&A.duckM(.45)}catch(e){}return b.duration};
// 1.8.7: beams, storms and hums are endless loops. A pause turns the whole bus down, echo included (they sounded like a fan while the game
// was paused) and resuming brings it back; reset also cuts off a loop that some attack forgot to stop.
SND.hush=on=>{if(!bus||!ac)return;const t=ac.currentTime,g=bus.gain;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(on?0:1,t+.12)};
SND.reset=()=>{const o=bus;out=bus=null;if(o)setTimeout(()=>{try{o.disconnect()}catch(e){}},700)};

/* =================== rig driver =================== */
const AN=NB.Anim={};
AN.mirrorPose=(o,sided)=>{const r={};for(const k in o){const v=o[k];if(k.endsWith('*')){const b=k.slice(0,-1);r[b+'L']=v;r[b+'R']=[v[0],-v[1],-v[2],v[3]]}else r[k]=v}return r};
AN.create=(model,cfg)=>{const bones={};model.traverse(o=>{if(o.isBone)bones[o.name]=o});const names=Object.keys(bones),acc={},scl={};names.forEach(n=>{acc[n]=[0,0,0];scl[n]=1});
  const PO=cfg.poses,CL=cfg.clips,SIDED=cfg.sided||[];
  const C={bones,model,clip:null,ct:0,cw:0,speed:1,mirror:false,flinch:0,flinchV:0,rage:0,breath:1,idleW:1,look:{x:0,y:0},T:Math.random()*10,dead:false,extra:{},hold:false,fly:1,mv:{x:0,y:0}};
  const sideOf=n=>{const s=n.slice(-1),b=n.slice(0,-1);return (s==='L'||s==='R')&&SIDED.includes(b)?s:null};
  function add(n,v,w,mir){if(mir){const s=sideOf(n);if(s)n=n.slice(0,-1)+(s==='L'?'R':'L');const a=acc[n];if(!a)return;a[0]+=v[0]*w;a[1]-=v[1]*w;a[2]-=v[2]*w;if(v[3]!=null&&scl[n]!=null)scl[n]*=1+(v[3]-1)*w;return}
    const a=acc[n];if(!a)return;a[0]+=v[0]*w;a[1]+=v[1]*w;a[2]+=v[2]*w;if(v[3]!=null)scl[n]*=1+(v[3]-1)*w}
  function addPose(p,w,mir){if(!p||w<=0)return;for(const k in p)add(k,p[k],w,mir)}
  function samp(keys,t){let i=0;while(i<keys.length-1&&keys[i+1][0]<=t)i++;const a=keys[i],b=keys[Math.min(i+1,keys.length-1)],u=b[0]>a[0]?ss(clamp((t-a[0])/(b[0]-a[0]),0,1)):1;
    return {pa:a[1]?PO[a[1]]:null,pb:b[1]?PO[b[1]]:null,u,wa:a[2]==null?1:a[2],wb:b[2]==null?1:b[2]}}
  C.add=add;C.addPose=addPose;
  C.play=(name,o={})=>{C.clip=CL[name];C.clipName=name;C.ct=o.t||0;C.speed=o.speed||1;C.mirror=!!o.mirror;C.hold=!!o.hold;if(o.snap)C.cw=1};
  C.stop=()=>{C.clip=null;C.clipName=null};C.hit=(k=1)=>{C.flinchV+=k*7};
  C.update=(dt)=>{C.T+=dt*(1+C.rage*.3);for(const n of names){acc[n][0]=acc[n][1]=acc[n][2]=0;scl[n]=1}
    if(C.clip){C.ct+=dt*C.speed;if(C.ct>=C.clip.d){if(C.hold)C.ct=C.clip.d;else C.stop()}}
    C.cw+=((C.clip?1:0)-C.cw)*Math.min(1,dt*(C.clip?9:5));const w=C.cw;
    if(cfg.base)addPose(PO[cfg.base],1,false);
    if(C.clip){const s=samp(C.clip.k,C.ct);addPose(s.pa,(1-s.u)*s.wa*w,C.mirror);addPose(s.pb,s.u*s.wb*w,C.mirror)}
    if(cfg.idle)cfg.idle(C,C.T,add,C.idleW*(1-.55*w),dt);
    if(!C.dead&&cfg.look)cfg.look(C,add);
    for(const k in C.extra){const e=C.extra[k];add(k,e.v,e.w)}
    C.flinchV-=C.flinch*120*dt;C.flinchV*=Math.exp(-dt*9);C.flinch+=C.flinchV*dt;if(Math.abs(C.flinch)>1e-3&&cfg.flinch)cfg.flinch(C,C.flinch,add);
    if(C.rage>0&&cfg.trem){const r=C.rage*.02;for(const n of cfg.trem)add(n,[(Math.random()-.5)*r,(Math.random()-.5)*r,(Math.random()-.5)*r],1)}
    for(const n of names){const b=bones[n],a=acc[n];b.rotation.set(a[0],a[1],a[2]);b.scale.setScalar(scl[n])}};
  C.wp=(n,out)=>{const b=bones[n];out=out||new T.Vector3();if(!b)return out.set(0,0,0);return b.getWorldPosition(out)};
  C.at=(n,local,out)=>{const b=bones[n];out=out||new T.Vector3();if(!b)return out.set(0,0,0);out.copy(local);return b.localToWorld(out)};
  return C};
NB.cloneSkinned=(src)=>{const c=src.clone(true),cb={};c.traverse(o=>{if(o.isBone)cb[o.name]=o});c.traverse(o=>{if(o.isSkinnedMesh){const sk=o.skeleton;o.bind(new T.Skeleton(sk.bones.map(b=>cb[b.name]),sk.boneInverses),o.bindMatrix)}});return c};

/* =================== titles =================== */
const CSS=`#nbUI{position:fixed;inset:0;pointer-events:none;z-index:30;display:flex;align-items:center;justify-content:center;padding:max(14px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));opacity:0;transition:opacity .7s}
#nbUI.on{opacity:1}#nbUI.hid{visibility:hidden}.nb-t{text-align:center;max-width:94vw;transform:translateY(-7vh);font-family:Nunito,system-ui,sans-serif;--a:#7fe4ff;--b:#2a7dff;--c:#effbff}
.nb-l1{font-weight:900;line-height:1.04;letter-spacing:.07em;color:var(--c);filter:drop-shadow(0 0 .12em var(--a)) drop-shadow(0 0 .35em var(--b))}
.nb-l1 span{display:inline-block;opacity:0;transform:translateY(.25em) scale(1.25);filter:blur(8px);animation:nbIn .7s cubic-bezier(.2,.8,.2,1) forwards}@keyframes nbIn{to{opacity:1;transform:none;filter:none}}
.nb-bar{height:3px;width:0;margin:min(1.6vh,14px) auto;background:linear-gradient(90deg,transparent,var(--a),#fff,var(--b),transparent);box-shadow:0 0 14px var(--a);animation:nbBar 1.1s .35s ease-out forwards}@keyframes nbBar{to{width:min(72vw,760px)}}
.nb-l2{font-weight:800;letter-spacing:.28em;color:var(--a);opacity:0;animation:nbFade .9s .7s forwards;text-shadow:0 0 12px var(--b)}.nb-l3{font-weight:800;letter-spacing:.2em;color:var(--c);opacity:0;margin-top:min(1.2vh,10px);text-shadow:0 0 12px var(--a)}@keyframes nbFade{to{opacity:1}}
.nb-t.frost{--a:#9fe9ff;--b:#2a7dff;--c:#f2fcff}.nb-t.fire{--a:#ffb14a;--b:#ff3a14;--c:#fff3e6}.nb-t.void{--a:#d39bff;--b:#7a2cff;--c:#f7ecff}.nb-t.gold{--a:#ffd76a;--b:#ff9d1c;--c:#fffbea}.nb-t.warn{--a:#ff9ab0;--b:#ff3a5c;--c:#fff0f4}
#nbSub{position:fixed;left:50%;bottom:max(9%,calc(env(safe-area-inset-bottom) + 60px));transform:translateX(-50%);z-index:30;pointer-events:none;width:max-content;max-width:min(88vw,720px);text-align:center;font:800 italic min(4vw,4.4vh,24px)/1.3 Nunito,system-ui,sans-serif;color:#eef;text-shadow:0 0 10px var(--nbs,#7a2cff),0 0 3px #000,0 2px 4px #000;opacity:0;transition:opacity .4s}#nbSub.on{opacity:1}
#nbToast{position:fixed;left:50%;bottom:max(18%,calc(env(safe-area-inset-bottom) + 80px));transform:translateX(-50%);z-index:30;pointer-events:none;font:900 min(4.4vw,5.4vh,30px) Nunito,system-ui,sans-serif;color:#fff;letter-spacing:.06em;text-shadow:0 0 14px var(--nbs,#7a2cff),0 0 4px #000;opacity:0;transition:opacity .35s;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis}#nbToast.on{opacity:1}
#nbSkip{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));z-index:31;pointer-events:auto;font:800 16px Nunito,system-ui,sans-serif;color:#fff;background:#120a22cc;border:1px solid #ffffff44;border-radius:12px;padding:10px 18px;display:none}
#nbFlash{position:fixed;inset:0;pointer-events:none;z-index:29;opacity:0;background:#fff}#nbTint{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity 1s;background:radial-gradient(ellipse at 50% 38%,transparent 35%,var(--nc,#001030) 125%)}
body.nbWin #banner,body.nbIntro #banner{visibility:hidden}`;
const UI=NB.UI={};let ui=null,uiT=0,subT=0,toastT=0;
function mk(){if(ui)return;const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);ui=document.createElement('div');ui.id='nbUI';ui.innerHTML='<div class="nb-t"><div class="nb-l1"></div><div class="nb-bar"></div><div class="nb-l2"></div><div class="nb-l3"></div></div>';document.body.appendChild(ui);
  for(const id of ['nbSub','nbToast']){const e=document.createElement('div');e.id=id;document.body.appendChild(e)}
  const sk=document.createElement('button');sk.id='nbSkip';sk.textContent='Skip ▸';document.body.appendChild(sk);sk.addEventListener('pointerdown',ev=>{ev.stopPropagation();ev.preventDefault();if(B&&B.intro)B.intro.skip=true});
  (function vis(){const p=A&&A.state;ui.classList.toggle('hid',!!(p&&p!=='play'));requestAnimationFrame(vis)})()}
UI.show=(l1,l2,theme,dur,l3)=>{mk();const t=ui.querySelector('.nb-t');t.className='nb-t '+(theme||'');const L=ui.querySelector('.nb-l1');L.innerHTML='';
  const lw=Math.max(...l1.split('\n').map(x=>x.length)),vw=innerWidth,vh=innerHeight;L.style.fontSize=Math.min(vw*.084,vh*.11,100,vw*.9/(lw*.84))+'px';
  const l2e=ui.querySelector('.nb-l2'),l3e=ui.querySelector('.nb-l3');l2e.style.fontSize=Math.min(vw*.035,vh*.046,38,vw*.9/((l2||'x').length*.95))+'px';l3e.style.fontSize=Math.min(vw*.032,vh*.042,32,vw*.9/((l3||'x').length*.85))+'px';
  [...l1].forEach((ch,i)=>{if(ch==='\n'){L.appendChild(document.createElement('br'));return}const s=document.createElement('span');s.textContent=ch===' '?' ':ch;s.style.animationDelay=(i*.045)+'s';L.appendChild(s)});
  l2e.textContent=l2||'';l3e.textContent=l3||'';l3e.style.animation=l3?'nbFade .9s 1.6s forwards':'none';l3e.style.opacity=0;
  const bar=ui.querySelector('.nb-bar');bar.style.animation='none';l2e.style.animation='none';void ui.offsetWidth;bar.style.animation='';l2e.style.animation='';ui.className='on';uiT=dur||3};
UI.hide=()=>{if(ui)ui.classList.remove('on');uiT=0};
UI.sub=(txt,dur=3)=>{mk();const e=document.getElementById('nbSub');e.textContent=txt;e.classList.add('on');subT=dur};
UI.toast=(txt,dur=2.2)=>{mk();const e=document.getElementById('nbToast');e.textContent=txt;e.classList.add('on');toastT=dur};
function uiStep(dt){if(uiT>0&&(uiT-=dt)<=0)UI.hide();if(subT>0&&(subT-=dt)<=0)document.getElementById('nbSub').classList.remove('on');if(toastT>0&&(toastT-=dt)<=0)document.getElementById('nbToast').classList.remove('on')}

/* =================== boss controller =================== */
NB.bind=(api)=>{A=api;NB.A=api;mk()};
NB.preload=(id)=>{const d=REG[id];if(!d||!A)return;SND.loadVoice(id,d.voices||[])};
NB.quiet=()=>!!(B&&B.intro&&B.intro.t<(B.def.musicAt||5));
NB.track=()=>B?B.def.music:null;
NB.active=()=>!!B;NB.debug=()=>B;
NB.spawn=(e)=>{NB.reset();const def=REG[e.def.id];FX.init();SND.reset();NB.preload(def.id);
  e.nb=1;e.r=def.hr||3.2;e.entered=false;e.phase=1;e.x=0;e.y=60;e.inv=false;e.m.visible=false;
  B={e,A,def,ph:1,spd:1,rage:0,tv:{x:0,y:0},mv:0,moving:false,vel:{x:0,y:0},hz:[],acts:[],cd:{},gap:1.4,time:0,nd:.88,pdT:28,lastHp:e.hp,lastFl:0,vuln:0,holder:new T.Group(),intro:{t:0},ring:[],ri:0,s:{},
    hy:def.hy||9.4,scale:def.scale,tauntT:-99};
  for(let i=0;i<64;i++)B.ring.push(new T.Vector3());
  B.wp=n=>{const v=B.ring[B.ri=(B.ri+1)%64];return B.an?B.an.wp(n,v):v.set(e.x,e.y,0)};
  B.target=()=>B.tgt&&B.tgt.alive?B.tgt:(A.players.find(p=>p.alive)||null);
  B.alive=()=>B&&!B.dead&&B.e===e;
  B.pos=new T.Vector3(0,B.hy,0);
  B.startAtk=(k,o={})=>{const at=def.attacks[k];if(!at)return;const inst=at.start(B,o);inst.k=k;inst.free=false;B.acts.push(inst);B.cd[k]=B.time;B.prevAtk=B.lastAtk;B.lastAtk=k};
  B.cancelAll=(keepHz)=>{B.acts.forEach(a=>a.cancel&&a.cancel());B.acts.length=0;B.queue=null;B.lunge=null;B.home=null;if(B.an){B.an.stop();for(const k in B.an.extra)delete B.an.extra[k]}
    if(!keepHz){B.hz.forEach(h=>h.kill&&h.kill());B.hz.length=0}if(B.U){B.U.uA.value=B.U.uB.value=B.U.uC.value=0}};
  B.say=(k,txt,dur)=>{SND.voice(def.id,k);if(txt)UI.sub(txt,dur||3)};
  A.scene.add(B.holder);B.holder.visible=false;document.body.classList.add('nbIntro');document.documentElement.style.setProperty('--nbs',def.uiGlow||'#7a2cff');
  const go=()=>{if(!B||B.e!==e||B.model)return;const src=A.MOD[def.model];if(!src)return;let m,mesh=null;
    if(def.rigid){/* rigid rig: J_<name> pivot nodes turn whole mesh parts; every part shares one set of body uniforms */
      m=src.clone(true);const mm=new Map();B.mats=[];
      m.traverse(o=>{if(/^J_/.test(o.name)){o.isBone=true;o.name=o.name.slice(2)}if(o.isMesh){o.frustumCulled=false;let c=mm.get(o.material);if(!c){c=o.material.clone();c.envMapIntensity=def.env||1;mm.set(o.material,c);B.mats.push(c)}o.material=c;if(!mesh)mesh=o}});
      B.U=FX.patchBody(B.mats[0],def.cols);for(let i=1;i<B.mats.length;i++)FX.patchBody(B.mats[i],def.cols,B.U);B.model=m;B.mesh=null}
    else{m=NB.cloneSkinned(src);
    m.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.material=o.material.clone();o.material.envMapIntensity=def.env||1;mesh=o}});
    B.model=m;B.mesh=mesh;B.U=FX.patchBody(mesh.material,def.cols)}m.scale.setScalar(def.scale);B.holder.add(m);B.an=AN.create(m,def.anim);B.CH=def.chest.clone().multiplyScalar(def.scale);
    if(def.setup)def.setup(B);B.holder.visible=true};
  if(A.MOD[def.model])go();else (A.loadBoss(def.id)||Promise.resolve()).then(go);
  const seen=A.LS.get('nbIntro_'+def.id,0),sk=document.getElementById('nbSkip');if(sk)sk.style.display=seen?'block':'none';A.bossBar(false)};
B=null;
// 1.8.5 warm-up: a copy built exactly like the spawn's, never drawn, so the game can compile its shaders and upload
// its textures before the fight. No game state is touched.
NB.warmBuild=(id)=>{const def=REG[id];if(!def||!A)return null;const src=A.MOD[def.model];if(!src)return null;const g=new T.Group();
  if(def.rigid){const m=src.clone(true),mm=new Map(),mats=[];
    m.traverse(o=>{if(o.isMesh){let c=mm.get(o.material);if(!c){c=o.material.clone();c.envMapIntensity=def.env||1;mm.set(o.material,c);mats.push(c)}o.material=c}});
    if(mats.length){const U=FX.patchBody(mats[0],def.cols);for(let i=1;i<mats.length;i++)FX.patchBody(mats[i],def.cols,U)}g.add(m)}
  else{const m=NB.cloneSkinned(src);let mesh=null;m.traverse(o=>{if(o.isSkinnedMesh){o.material=o.material.clone();o.material.envMapIntensity=def.env||1;mesh=o}});
    if(mesh)FX.patchBody(mesh.material,def.cols);g.add(m)}
  g.add(PSys(4,false).pts,PSys(4,true).pts);
  // one of each common attack effect, so their shaders compile before the fight too (their colours and styles are uniforms)
  const keep=root;root=g;try{FX.wave({});FX.beam(C.white,1);FX.ribbon(4,C.white,1);FX.sphere(C.white,1)}catch(e){}finally{root=keep}
  return g};
function endIntro(){const e=B.e,def=B.def;B.intro=null;e.entered=true;e.x=B.introEnd?B.introEnd.x:0;e.y=B.introEnd?B.introEnd.y:B.hy;B.vel.x=B.vel.y=0;B.holder.scale.setScalar(1);
  A.bossBar(true,def.n);B.gap=1.2;A.LS.set('nbIntro_'+def.id,1);document.body.classList.remove('nbIntro');const sk=document.getElementById('nbSkip');if(sk)sk.style.display='none'}
NB.endIntro=()=>{if(B&&B.intro)endIntro()};
NB.mayDie=(e)=>{if(!B||B.e!==e)return true;if(B.dead)return true;
  if(!B.dying&&(B.ph<3||B.trans||B.intro)){const n=B.trans?B.trans.n:B.ph+1;e.hp=Math.ceil(e.max*(n>=3||B.intro?.35:.7));if(!B.trans&&!B.intro)NB.phase(B,Math.min(3,n));return false}
  if(!B.dying){B.dying={t:0};e.inv=true;e.hp=1;B.cancelAll(false);B.trans=null;UI.hide();document.body.classList.add('nbWin');B.an.dead=true;B.def.deathStart(B)}
  e.hp=Math.max(e.hp,1);return false};
NB.finishDeath=()=>{const e=B.e;B.dead=true;e.inv=false;e.hp=0;e.entered=true;post={t:0};setTimeout(()=>document.body.classList.remove('nbWin'),6500)};
/* phases */
NB.TH={2:.7,3:.35};
NB.phase=(B,n)=>{B.cancelAll(true);B.trans={n,t:0,dur:B.def.transDur||2.8};B.e.inv=true;B.def.onPhase(B,n)};
function phaseCheck(B){const e=B.e;if(B.trans||B.dying)return;for(const n of [2,3]){if(B.ph<n&&e.hp<=e.max*NB.TH[n]){e.hp=Math.max(e.hp,Math.ceil(e.max*NB.TH[n]));NB.phase(B,n);return}}}
function phaseStep(B,dt){const tr=B.trans;if(!tr)return false;tr.t+=dt;if(B.def.phaseStep)B.def.phaseStep(B,tr,dt);
  if(tr.t>=tr.dur){B.ph=tr.n;B.e.phase=tr.n;B.e.inv=false;B.trans=null;B.gap=.8;if(tr.n===3&&B.def.ultimate)B.force=B.def.ultimate;return false}return true}
/* targeting and the attack picker (each boss gives weights, gaps and combos) */
function track(B,dt){const ps=A.players.filter(p=>p.alive);if(!ps.length){B.tgt=null;return}if(!B.tgt||!B.tgt.alive||!ps.includes(B.tgt))B.tgt=ps[Math.floor(Math.random()*ps.length)];
  const p=B.tgt,lx=B.lp?B.lp.x:p.x,ly=B.lp?B.lp.y:p.y,vx=(p.x-lx)/Math.max(dt,1e-3),vy=(p.y-ly)/Math.max(dt,1e-3);B.lp={x:p.x,y:p.y};const k=Math.min(1,dt*3);
  B.tv.x+=(clamp(vx,-40,40)-B.tv.x)*k;B.tv.y+=(clamp(vy,-40,40)-B.tv.y)*k;B.mv+=(Math.hypot(B.tv.x,B.tv.y)-B.mv)*Math.min(1,dt*.9);B.moving=B.mv>3.6}
NB.pick=(B)=>{const def=B.def,P=def.phases[B.ph],now=B.time;if(B.force){const f=B.force;B.force=null;return f}
  if(def.ultimate&&B.ph>=3&&now-(B.cd[def.ultimate]==null?-99:B.cd[def.ultimate])>=(def.ultCd||30)&&B.lastAtk!==def.ultimate)return def.ultimate;
  const c=[];for(const k in P.pool){const a=def.attacks[k];if(!a||k===B.lastAtk)continue;if(a.ok&&!a.ok(B))continue;if(now-(B.cd[k]==null?-99:B.cd[k])<a.cd*(P.cdK||1))continue;
    let w=P.pool[k];if(a.kind==='area')w*=B.moving?2.1:.8;if(a.kind==='target')w*=B.moving?.8:2.1;if(def.ai&&def.ai.weight)w=def.ai.weight(B,k,w);c.push([k,w])}
  if(!c.length)for(const k in P.pool)if(k!==B.lastAtk&&def.attacks[k]&&(!def.attacks[k].ok||def.attacks[k].ok(B)))c.push([k,P.pool[k]]);
  let s=c.reduce((a,b)=>a+b[1],0)*Math.random();for(const [k,w] of c){if((s-=w)<=0)return k}return c.length?c[c.length-1][0]:Object.keys(P.pool)[0]};
function aiStep(B,dt){const def=B.def;track(B,dt);def.ai.move(B,dt);if(B.trans||B.dying||!B.e.entered)return;if(B.acts.some(a=>!a.free))return;
  if(B.queue){const q=B.queue;B.queue=null;B.startAtk(q.k,q.o||{});return}B.gap-=dt;if(B.gap>0)return;
  const k=NB.pick(B);const o={};if(def.ai.combo)def.ai.combo(B,k,o);B.startAtk(k,o);B.gap=def.phases[B.ph].gap*(k===def.ultimate?1.5:1)}
/* per-frame */
NB.update=(e,dt)=>{if(!B||B.e!==e){e.y=60;return}B.time+=dt;if(!B.model){e.y=60;return}
  const def=B.def,U=B.U,an=B.an;U.uTime.value+=dt;playerFx(dt);
  const relax=(k,b)=>{U[k].value=Math.max(b||0,U[k].value-dt*2.2)};relax('uA',def.glowBase?def.glowBase.a(B):0);relax('uB');relax('uC');U.uD.value=Math.max(def.glowBase?def.glowBase.d(B):0,U.uD.value-dt*2.5);U.uFlash.value=Math.max(0,U.uFlash.value-dt*6);
  if(B.intro){if(B.intro.skip&&!B.intro.skipped){B.intro.skipped=1;def.introSkip(B)}if(def.intro(B,dt))endIntro()}
  else if(B.dying){if(def.death(B,dt))NB.finishDeath()}
  else{const P=def.phases[B.ph];B.spd=P.spd||1;if(!phaseStep(B,dt))aiStep(B,dt);else{track(B,dt);def.ai.move(B,dt)}
    const d=B.lastHp-e.hp;if(d>0){if(B.absorb){const take=B.absorb(d);e.hp+=take}const real=B.lastHp-e.hp;if(real>0){if(B.vuln>0)e.hp-=real*.5;U.uFlash.value=Math.min(.9,U.uFlash.value+.3);if(B.time-B.lastFl>.14){an.hit(Math.min(1.3,.22+real/(e.max*.004)));B.lastFl=B.time}if(real>e.max*.025&&def.sfx&&def.sfx.hurt)def.sfx.hurt(B)}}
    B.vuln=Math.max(0,B.vuln-dt);
    while(e.hp/e.max<B.nd&&B.nd>.05){B.nd-=.12;if(!A.dropPU(e.x+(Math.random()-.5)*5,e.y-3))A.dropItem(e.x,e.y-3,'coin')}
    if((B.pdT-=dt)<=0){B.pdT=30;A.dropPU((Math.random()-.5)*20,A.YT+2)}
    const lv=A.players.reduce((a,p)=>a+(p.lives||0),0);if(B.lv!=null&&lv<B.lv&&B.time-B.tauntT>16&&def.taunts){B.tauntT=B.time;const t=def.taunts[Math.floor(Math.random()*def.taunts.length)];setTimeout(()=>{if(B&&!B.dying)B.say(t[0],t[1],2.6)},500)}B.lv=lv;
    phaseCheck(B)}
  B.lastHp=e.hp;{if(A.bossHP)A.bossHP(e)}
  if(!B.intro)def.ai.pose(B,dt);
  if(def.everyFrame)def.everyFrame(B,dt);
  an.update(dt);B.holder.updateMatrixWorld(true);B.pos.copy(B.wp(def.chestBone||'chest'));
  for(let i=B.acts.length-1;i>=0;i--){const a=B.acts[i];if(a.update(dt))B.acts.splice(i,1)}
  for(let i=B.hz.length-1;i>=0;i--){const h=B.hz[i];if(!h.u(dt)){h.kill&&h.kill();B.hz.splice(i,1)}}};
NB.frame=(dt)=>{uiStep(dt);if(!A)return;if(B||post)FX.update(dt);
  if(B&&(!A.boss||A.boss!==B.e)&&!B.dead){NB.reset();return}
  if(post){post.t+=dt;if(B)for(let i=B.hz.length-1;i>=0;i--){const h=B.hz[i];if(!h.u(dt)){h.kill&&h.kill();B.hz.splice(i,1)}}NB.cam.x*=.9;NB.cam.y*=.9;NB.cam.z*=.9;if(post.t>9){post=null;NB.reset()}}};
NB.reset=()=>{if(B){B.acts.forEach(a=>a.cancel&&a.cancel());B.hz.forEach(h=>h.kill&&h.kill());if(B.holder&&B.holder.parent)B.holder.parent.remove(B.holder);if(B.mesh)B.mesh.material.dispose();if(B.mats)B.mats.forEach(x=>x.dispose());if(B.def.cleanup)B.def.cleanup(B)}
  if(A)for(const p of A.players){p._nbSlow=0;p._nbSlowK=1}
  B=null;post=null;NB.cam.x=NB.cam.y=NB.cam.z=0;try{FX.reset()}catch(e){}if(ui){UI.hide();const sk=document.getElementById('nbSkip');if(sk)sk.style.display='none'}document.body.classList.remove('nbWin','nbIntro')};
/* helpers the bosses share */
NB.place=(B,dt)=>{const e=B.e,an=B.an,tt=an.T;const vx=B.vel.x;B.holder.position.set(e.x-B.CH.x,e.y-B.CH.y+(B.bob||0),-B.CH.z);
  const p=B.target(),look=p?clamp((p.x-e.x)*.012,-.18,.18):0;B.holder.rotation.set((B.pitch||0)+clamp(-B.vel.y*.012,-.12,.12),clamp(vx*.018,-.22,.22)+look+(B.yaw||0),clamp(-vx*.022,-.3,.3)+(B.roll||0))};
NB.spring=(B,tx,ty,k,dt)=>{const e=B.e,ax=(tx-e.x)*k*k-B.vel.x*2*k,ay=(ty-e.y)*k*k-B.vel.y*2*k;B.vel.x+=ax*dt;B.vel.y+=ay*dt;e.x+=B.vel.x*dt;e.y+=B.vel.y*dt};
NB.lookAt=(B)=>{const p=B.target(),e=B.e,an=B.an;if(p&&!an.dead){an.look.x=clamp((p.x-e.x)*.04,-.6,.6);an.look.y=clamp(.12+(e.y-p.y)*.012,-.15,.45)}else{an.look.x*=.9;an.look.y*=.9}};
NB.shotsNear=(x,y,r,fn)=>{for(const s of A.pShots){if(!s.dead&&Math.hypot(s.x-x,s.y-y)<r){s.dead=true;s.life=0;fn&&fn(s)}}};
})(window.NB=window.NB||{});
