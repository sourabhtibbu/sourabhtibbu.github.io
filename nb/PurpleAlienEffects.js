/* THE VOID PREDATOR · effects and sound: void distortions, teleport implosions, afterimages, rifts,
   tendrils, claw crescents, the psychic sphere; alien growls, blink pops, psychic hum, claw hits. */
(function(NB){
'use strict';
const PA=NB.PA=NB.PA||{},FX=NB.FX,S=NB.Snd,T=THREE,C=FX.C;const E=PA.fx={};
E.distort=(x,y,R=4,n=14)=>{for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2;FX.p({x:x+Math.cos(a)*R,y:y+Math.sin(a)*R,z:1.5,mode:1,tx:x,ty:y,tz:1.5,c:Math.random()<.5?C.void:C.pink,s:.45,s1:.1,life:.35})}FX.flash(x,y,2,C.violet,R*1.6,.3)};
E.burst=(x,y,R=4,n=20)=>{for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=R*(1.5+Math.random()*2);FX.p({x,y,z:1.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c:Math.random()<.5?C.void:C.pink,s:.5,s1:0,life:.45,drag:3})}FX.flash(x,y,2,C.void,R*2,.3);FX.flash(x,y,2,C.white,R*.7,.15)};
E.legGlow=(B)=>{for(const s of ['footL','footR']){const p=B.wp(s);if(Math.random()<.5)FX.pw({x:p.x+(Math.random()-.5),y:p.y-.5,z:p.z,vy:-1.5,c:C.void,s:.6,s1:0,life:.5,a:.7})}};
/* afterimage: a skinned clone of the alien in a dark-violet hologram */
E.ghost=(B,alpha=1)=>{const m=NB.cloneSkinned(B.model);const mat=FX.holoMat(C.void,C.violet);m.traverse(o=>{if(o.isSkinnedMesh){o.material=mat;o.frustumCulled=false}});
  const g=new T.Group();g.add(m);m.scale.copy(B.model.scale);m.position.copy(B.model.position);g.position.copy(B.holder.position);g.rotation.copy(B.holder.rotation);FX.add(g);
  const an=NB.Anim.create(m,PA.anim);an.T=B.an.T;mat.uniforms.uA.value=alpha;g.userData={m,mat,an};return g};
E.copyPose=(g,B)=>{const src=B.an.bones,dst=g.userData.an.bones;for(const k in src)if(dst[k]){dst[k].rotation.copy(src[k].rotation);dst[k].scale.copy(src[k].scale)}};
E.rift=(x,y)=>{const o=FX.sphere(C.void,1.4,1);o.position.set(x,y,1);o.scale.set(1,1,.2);return o};
E.crescent=(size=1)=>{const g=new T.Group(),m=new T.Mesh(new T.RingGeometry(.8,1.1,24,1,-1.1,2.2),new T.MeshBasicMaterial({color:C.void,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,side:T.DoubleSide})),
  m2=new T.Mesh(new T.RingGeometry(.9,1.0,24,1,-1,2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,side:T.DoubleSide}));m.renderOrder=33;m2.renderOrder=34;g.add(m,m2);
  const gl=FX.light(C.void,2.6);FX.root().remove(gl);g.add(gl);g.scale.setScalar(size);FX.add(g);return g};
E.slash=(hz,x,y,a,L=9)=>{for(let i=-1;i<=1;i++){const m=FX.beam(C.pink,.6,4,C.void);const ox=x+Math.cos(a+Math.PI/2)*i*1.1,oy=y+Math.sin(a+Math.PI/2)*i*1.1;FX.aimBeam(m,ox-Math.cos(a)*L/2,oy-Math.sin(a)*L/2,a,L,.6);
  hz.push({t:0,u(dt){this.t+=dt;const U=m.material.uniforms;U.uTime.value+=dt;U.uAlpha.value=Math.max(0,1-this.t/.35)*1.5;m.scale.x=.6*(1-this.t/.4);return this.t<.4},kill(){FX.kill(m)}})}};
/* ---- sound: alien, wet and electric ---- */
const sfx=PA.sfx={};
sfx.growl=(big=1)=>{S.samp('roar',.75*big,1.15,{rev:.4});S.osc('sawtooth',90,60,1.1*big,.1*big,{lp:700,trem:26,dist:true});S.noise(1*big,.25*big,{f0:900,f1:400,q:3,am:30});S.osc('sine',1400,600,.8,.03,{fm:2.7,fmi:3})};
sfx.blinkOut=(x)=>{const p=S.pan(x);S.osc('sine',900,90,.3,.12,{pan:p});S.noise(.25,.35,{f0:4000,f1:300,q:2,pan:p});S.osc('square',2400,0,.05,.04,{pan:p})};
sfx.blinkIn=(x)=>{const p=S.pan(x);S.osc('sine',90,1100,.25,.12,{pan:p});S.noise(.2,.35,{f0:300,f1:4000,q:2,pan:p});S.samp('shield',.3,1.6,{pan:p})};
sfx.charge=(d=.6)=>{S.osc('sawtooth',120,480,d,.06,{lp:400,lp1:3000,a:d*.8,curve:'lin'});S.noise(d,.2,{f0:2000,f1:6000,q:3,swell:.8})};
sfx.claw=(x)=>{const p=S.pan(x);S.noise(.3,.7,{f0:4500,f1:700,q:1,pan:p});S.noise(.05,.6,{type:'highpass',f0:3000,pan:p});S.samp('hit',.6,.75,{pan:p});S.osc('sine',2200,900,.2,.04,{pan:p,fm:3.3,fmi:2})};
sfx.crescent=(x)=>{if(!S.gate('pacr',.05))return;S.osc('sawtooth',1400,350,.3,.05,{lp:3000,pan:S.pan(x)});S.noise(.25,.2,{f0:2600,f1:700,pan:S.pan(x)})};
sfx.psyCharge=(d=1.2)=>{[220,277,330,440].forEach((f,i)=>S.osc('sine',f,f*1.5,d,.04,{trem:6+i*2,a:d*.7,curve:'lin',rev:.6}));S.noise(d,.25,{f0:600,f1:2400,q:6,swell:.9})};
sfx.psyHum=()=>S.held([S.sus('sine',55,.3,{a:.4}),S.sus('sine',57.5,.25,{a:.4}),S.susN(.14,{f:700,q:4,lfo:1.2,lfoD:400,a:.5,rev:.5}),S.sus('sawtooth',110,.03,{lp:500,lfo:3,lfoD:300})],.4);
sfx.psyPulse=()=>{S.samp('boom',.85,.7,{rev:.5});S.osc('sine',60,900,.35,.2);S.noise(.6,.5,{type:'highpass',f0:800,f1:6000});S.sub(110,40,.8,.5)};
sfx.rift=(x)=>{if(!S.gate('parift',.08))return;const p=S.pan(x);S.osc('sine',300,80,.5,.08,{pan:p,trem:20});S.noise(.4,.2,{f0:800,f1:200,q:4,pan:p})};
sfx.whip=(x)=>{if(!S.gate('pawhip',.05))return;const p=S.pan(x);S.noise(.04,.8,{type:'highpass',f0:2000,pan:p});S.noise(.35,.5,{f0:3000,f1:300,q:1.2,pan:p,dl:.02});S.osc('sawtooth',300,80,.3,.06,{lp:900,pan:p})};
sfx.hunt=()=>{S.osc('sine',1200,1210,2,.025,{trem:13,rev:1});S.osc('sine',1800,1795,2,.02,{trem:9,rev:1});S.noise(2,.1,{type:'highpass',f0:5000,swell:.5,rev:.8})};
sfx.unleash=(d=1.5)=>{S.osc('sawtooth',50,200,d,.14,{lp:300,lp1:3500,a:d*.9,curve:'lin',dist:true});S.noise(d,.4,{f0:300,f1:6000,q:2,swell:.95});S.sub(36,44,d,.4,{a:d*.8,curve:'lin'})};
sfx.blast=()=>{S.samp('boom',1,.45,{rev:.8});S.samp('boom',.9,.62,{dl:.08,rev:.6});S.sub(100,26,2.4,.85);S.noise(2.6,.55,{f0:5000,f1:150,q:.7,rev:.8});S.osc('sine',1500,200,1,.08,{fm:2.3,fmi:5})};
sfx.phase=()=>{sfx.growl(1.3);S.samp('boom',.7,.6,{rev:.6});[0,1,6].forEach(s=>S.osc('sawtooth',110*Math.pow(2,s/12),0,2.4,.04,{lp:1500,a:.2,rev:.8}))};
sfx.hurt=()=>{if(!S.gate('pahurt',1.1))return;S.samp('roar',.4,1.3,{rev:.3});S.osc('sawtooth',300,120,.3,.05,{lp:900,trem:30})};
sfx.glitch=()=>{if(!S.gate('pagl',.07))return;S.osc('square',800+Math.random()*1500,0,.04,.04)};
sfx.victory=()=>{[440,554.4,659.3,880,1108.7].forEach((f,i)=>S.osc('triangle',f,f,1.3,.05,{dl:i*.12,rev:.7}))};
})(window.NB=window.NB||{});
