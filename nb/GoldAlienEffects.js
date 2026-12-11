/* THE CELESTIAL OVERLORD · effects and sound: solar light, golden shockwaves, divine sigils, celestial chains,
   the aegis shell, sun crescents; a deep regal voice, brass-like hums, metallic impacts, choir-like pads. */
(function(NB){
'use strict';
const GA=NB.GA=NB.GA||{},FX=NB.FX,S=NB.Snd,T=THREE,C=FX.C;const E=GA.fx={};
const gcol=()=>Math.random()<.5?C.gold:C.sun;
E.motes=(x,y,R=4,n=14)=>{for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2;FX.p({x:x+Math.cos(a)*R,y:y+Math.sin(a)*R,z:1.5,mode:1,tx:x,ty:y,tz:1.5,c:gcol(),s:.4,s1:.1,life:.45})}};
E.burst=(x,y,R=4,n=24)=>{for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,v=R*(1.5+Math.random()*2);FX.p({x,y,z:1.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c:i%3?C.gold:C.white,s:.5,s1:0,life:.5,drag:3})}FX.flash(x,y,2,C.gold,R*2,.32);FX.flash(x,y,2,C.white,R*.8,.16)};
E.dust=(x,y,n=8)=>{for(let i=0;i<n;i++)FX.pw({x:x+(Math.random()-.5)*2,y:y+(Math.random()-.5)*2,z:1,vx:(Math.random()-.5)*2,vy:Math.random()*2,c:gcol(),s:.35,s1:0,life:1+Math.random(),a:.8,g:-.4})};
/* a divine sigil: a slowly turning golden ring with a bright core, used for anchors and sanctuaries */
E.sigil=(x,y,R=1.6)=>{const g=new T.Group();const m=new T.Mesh(new T.RingGeometry(R*.78,R,40),new T.MeshBasicMaterial({color:C.gold,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,side:T.DoubleSide}));
  const m2=new T.Mesh(new T.RingGeometry(R*.45,R*.52,6),new T.MeshBasicMaterial({color:C.sun,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,side:T.DoubleSide}));m.renderOrder=32;m2.renderOrder=33;
  const gl=FX.light(C.gold,R*3.2);FX.root().remove(gl);g.add(gl,m,m2);g.position.set(x,y,1.4);FX.add(g);g.userData={m,m2,gl};return g};
E.spinSigil=(g,dt,a=1)=>{g.userData.m.rotation.z+=dt*.8;g.userData.m2.rotation.z-=dt*1.6;g.userData.m.material.opacity=.9*a;g.userData.m2.material.opacity=.9*a;g.userData.gl.material.opacity=.7*a};
E.crescent=(size=1)=>{const g=new T.Group(),m=new T.Mesh(new T.RingGeometry(.75,1.12,28,1,-1.2,2.4),new T.MeshBasicMaterial({color:C.gold,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,side:T.DoubleSide})),
  m2=new T.Mesh(new T.RingGeometry(.9,1.0,28,1,-1.1,2.2),new T.MeshBasicMaterial({color:0xffffff,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,side:T.DoubleSide}));m.renderOrder=33;m2.renderOrder=34;g.add(m,m2);
  const gl=FX.light(C.sun,2.8);FX.root().remove(gl);g.add(gl);g.scale.setScalar(size);FX.add(g);return g};
E.cracks=(B,n=6)=>{for(let i=0;i<n;i++){const p=B.wp(['chest','spine','upperarmL','upperarmR','hips','head','tail1'][i%7]);FX.spark(p.x,p.y,C.sun,4,6,.3,.4)}};
/* ---- sound: regal and metallic ---- */
const sfx=GA.sfx={};
sfx.voiceHum=(big=1)=>{S.samp('roar',.55*big,.7,{rev:.7});S.osc('sawtooth',55,48,1.6*big,.12*big,{lp:500,trem:5,dist:true});[110,165,220].forEach((f,i)=>S.osc('triangle',f,f*.98,1.8*big,.05,{a:.3,rev:.8,trem:4+i}))};
sfx.choir=(d=2)=>{[261.6,329.6,392,523.3].forEach((f,i)=>S.osc('sine',f,f*1.002,d,.035,{a:d*.4,rev:1,trem:5+i,fm:1.001,fmi:.4}));S.noise(d,.08,{f0:2400,f1:3200,q:8,swell:.6,rev:1})};
sfx.charge=(d=1)=>{S.osc('sawtooth',160,640,d,.06,{lp:600,lp1:4000,a:d*.8,curve:'lin'});S.osc('sine',880,1760,d,.03,{a:d*.7,trem:12});S.noise(d,.18,{f0:2000,f1:7000,q:3,swell:.8})};
sfx.lock=()=>{S.osc('square',1760,1760,.06,.04);S.osc('square',2349,2349,.06,.04,{dl:.08})};
sfx.beam=()=>S.held([S.sus('sawtooth',110,.1,{lp:1400,lfo:8,lfoD:400}),S.sus('sine',220,.12),S.susN(.22,{f:3000,q:1,lfo:12,lfoD:900}),S.sus('triangle',880,.03,{lfo:6,lfoD:20})],.25);
sfx.beamStart=()=>{S.samp('laser',.8,.6,{rev:.5});S.samp('boom',.6,.9);S.sub(90,40,.6,.5)};
sfx.shieldUp=()=>{S.samp('shield',.8,.8,{rev:.6});S.osc('sine',220,880,.6,.1,{rev:.7});sfx.choir(1.2)};
sfx.shieldHit=(x)=>{if(!S.gate('gash',.06))return;S.osc('sine',1300+Math.random()*300,900,.12,.05,{pan:S.pan(x)});S.noise(.05,.15,{type:'highpass',f0:4000})};
sfx.shieldBreak=()=>{S.samp('boom',.9,.8,{rev:.6});S.noise(1,.6,{type:'highpass',f0:2500,f1:800});[0,1,2,3,4].forEach(i=>S.osc('sine',2000+i*370,600,.5,.04,{dl:i*.04}))};
sfx.fistWind=()=>{S.osc('sawtooth',60,180,.6,.09,{lp:300,lp1:1500,a:.5,curve:'lin'});S.noise(.6,.2,{f0:300,f1:1500,q:2,swell:.8})};
sfx.punch=(x)=>{const p=S.pan(x);S.samp('boom',1,.55,{pan:p,rev:.5});S.samp('hit',.8,.5,{pan:p});S.sub(70,30,.9,.8);S.osc('sine',400,60,.3,.15,{pan:p});S.noise(.8,.5,{f0:3000,f1:200,q:.8,pan:p})};
sfx.whoosh=(x)=>{if(!S.gate('gawh',.05))return;const p=S.pan(x);S.noise(.5,.5,{f0:400,f1:3000,q:1.4,pan:p});S.osc('sawtooth',200,600,.4,.04,{lp:1500,pan:p})};
sfx.crescent=(x)=>{if(!S.gate('gacr',.08))return;S.osc('triangle',1200,1600,.4,.05,{pan:S.pan(x),trem:20});S.noise(.35,.25,{f0:2600,f1:900,pan:S.pan(x)})};
sfx.chain=(x)=>{if(!S.gate('gach',.04))return;const p=S.pan(x);for(let i=0;i<5;i++)S.osc('square',1800+Math.random()*900,1600,.05,.03,{dl:i*.045,pan:p,lp:5000});S.noise(.3,.25,{type:'highpass',f0:3000,pan:p})};
sfx.bind=()=>{S.samp('hit',.7,.4);S.osc('sine',300,150,.5,.12);for(let i=0;i<8;i++)S.osc('square',2200+Math.random()*800,2000,.04,.03,{dl:i*.03})};
sfx.shatter=(x)=>{if(!S.gate('gasha',.05))return;S.noise(.4,.4,{type:'highpass',f0:5000,f1:2000,pan:S.pan(x)});for(let i=0;i<4;i++)S.osc('sine',2600+i*400,1800,.25,.03,{dl:i*.03})};
sfx.sigil=(x)=>{if(!S.gate('gasig',.08))return;S.osc('sine',660,990,.4,.05,{pan:S.pan(x),rev:.5});S.osc('sine',1320,1980,.3,.02,{pan:S.pan(x),dl:.05})};
sfx.ascend=(d=2)=>{sfx.choir(d+1);S.osc('sawtooth',55,110,d,.12,{lp:400,lp1:3000,a:d*.9,curve:'lin',dist:true});S.sub(40,60,d,.4,{a:d*.8})};
sfx.blast=()=>{S.samp('boom',1,.42,{rev:.9});S.samp('boom',.9,.6,{dl:.1,rev:.7});S.sub(90,24,2.6,.9);S.noise(3,.55,{f0:6000,f1:150,q:.7,rev:.9});sfx.choir(3)};
sfx.phase=()=>{sfx.voiceHum(1.3);S.samp('boom',.7,.6,{rev:.6});[0,4,7,12].forEach(s=>S.osc('sawtooth',110*Math.pow(2,s/12),0,2.4,.035,{lp:1800,a:.2,rev:.8}))};
sfx.hurt=()=>{if(!S.gate('gahurt',1.1))return;S.samp('roar',.35,.85,{rev:.3});S.osc('sawtooth',160,90,.35,.05,{lp:700})};
sfx.victory=()=>{[523.3,659.3,784,1046.5,1318.5].forEach((f,i)=>S.osc('triangle',f,f,1.6,.05,{dl:i*.14,rev:.8}))};
})(window.NB=window.NB||{});
