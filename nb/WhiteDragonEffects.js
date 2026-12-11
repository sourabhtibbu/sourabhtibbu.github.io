/* THE FROST SOVEREIGN · effects and sound: snowfall, frost mist, ice crystals, the ice prison dome,
   the crystalline sphere of Absolute Zero, and the dragon's cold sound palette (icy breath, frost charge,
   crystalline impacts, blizzard wingbeats). */
(function(NB){
'use strict';
const WD=NB.WD=NB.WD||{},FX=NB.FX,S=NB.Snd,T=THREE,C=FX.C;
const E=WD.fx={};
E.snow=(n=3,fast=1)=>{for(let i=0;i<n;i++)FX.pw({x:(Math.random()-.5)*40,y:NB.A.YT+4,z:-4+Math.random()*8,vx:-1.5*fast+(Math.random()-.5),vy:-(4+Math.random()*4)*fast,c:Math.random()<.5?C.white:C.frost,s:.25+Math.random()*.35,s1:.2,life:5,drag:.05,a:.7})};
E.mist=(x,y,R,n=2,col)=>{for(let i=0;i<n;i++)FX.pw({x:x+(Math.random()-.5)*R,y:y+(Math.random()-.5)*R*.5,z:-1+Math.random()*3,vx:(Math.random()-.5)*1.2,vy:(Math.random()-.5)*.6,c:col||C.frost,s:3+Math.random()*4,s1:5,life:2.2,a:.13,drag:.4})};
E.shatter=(x,y,big=1)=>{FX.spark(x,y,C.frost,Math.round(14*big),9*big,.35,.6,6);FX.flash(x,y,2,C.ice,3.2*big,.22);for(let i=0;i<Math.round(5*big);i++){const a=Math.random()*Math.PI*2,v=4+Math.random()*6;FX.p({x,y,z:1.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c:C.white,s:.5,s1:.1,life:.5,drag:1,g:8})}};
E.frostSpray=(x,y,a,L,w)=>{for(let i=0;i<3;i++){const k=Math.random(),d=k*L,s=(Math.random()-.5)*w*(.4+k);FX.p({x:x+Math.cos(a)*d-Math.sin(a)*s,y:y+Math.sin(a)*d+Math.cos(a)*s,z:1.7,vx:Math.cos(a)*6,vy:Math.sin(a)*6,c:Math.random()<.4?C.white:C.ice,s:.7+k,s1:1.6,life:.35,a:.55,drag:2})}};
/* ice crystal projectile */
E.crystal=(size)=>{const g=FX.shard(C.ice,size||1);return g};
/* ice prison dome */
E.dome=(R)=>{const g=new T.Group(),sph=FX.sphere(C.ice,1,0);FX.root().remove(sph);sph.scale.set(R,R*.75,R*.4);g.add(sph);const ring=[];
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2,s=FX.shard(C.ice,.7+Math.random()*.5);FX.root().remove(s);s.position.set(Math.cos(a)*R,Math.sin(a)*R,1.2);s.rotation.z=a-Math.PI/2;g.add(s);ring.push(s)}
  FX.add(g);g.userData={sph,ring};return g};
/* crystalline sphere (Absolute Zero) */
E.crystalSphere=()=>{const g=new T.Group(),sph=FX.sphere(C.ice,1,1);FX.root().remove(sph);g.add(sph);
  const wf=new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(1,1)),new T.LineBasicMaterial({color:0xbff4ff,transparent:true,opacity:.7,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}));wf.renderOrder=30;g.add(wf);
  const orb=[];for(let i=0;i<12;i++){const s=FX.shard(C.ice,.9);FX.root().remove(s);g.add(s);orb.push(s)}FX.add(g);g.userData={sph,wf,orb};return g};
/* ---- sound: cold, glassy, airy ---- */
const sfx=WD.sfx={};
sfx.roar=(big=1)=>{S.samp('roar',.85*big,.62,{rev:.6});S.samp('roar',.5*big,.9,{dl:.06,rev:.4});S.sub(80,40,1.4,.45*big);S.noise(1.6,.3*big,{type:'highpass',f0:2500,f1:5000,a:.2,rev:.5});S.osc('sine',1300,1250,1.6,.03,{trem:7,rev:.8,a:.4})};
sfx.breathCharge=(d=1.5)=>{S.noise(d,.3,{type:'highpass',f0:1500,f1:6000,swell:.9,rev:.3});[880,1320,1760].forEach((f,i)=>S.osc('sine',f,f*1.5,d,.03,{a:d*.8,curve:'lin',trem:9+i*3}));S.noise(d,.18,{f0:300,f1:1200,q:3,swell:.8})};
sfx.breath=(x)=>{const p=S.pan(x);S.samp('laser',.4,.4,{pan:p,rev:.5});return S.held([S.susN(.32,{type:'bandpass',f:2400,q:.7,lfo:5,lfoD:900,pan:p}),S.susN(.18,{type:'highpass',f:6000,q:.5}),S.sus('sine',1500,.025,{a:.2}),S.susN(.15,{f:400,q:1.2,lfo:2,lfoD:200})],.45)};
sfx.tink=(x)=>{if(!S.gate('wdtink',.05))return;const p=S.pan(x);[2600,3500,4700].forEach((f,i)=>S.osc('sine',f*(.95+Math.random()*.1),0,.35,.035,{dl:i*.02,pan:p,rev:.5}));S.noise(.1,.12,{type:'highpass',f0:5000,pan:p})};
sfx.shardForm=()=>{for(let i=0;i<6;i++)S.osc('triangle',1800+i*260,2600+i*300,.4,.02,{dl:i*.08,rev:.6})};
sfx.shardRelease=(x)=>{const p=S.pan(x);S.noise(.4,.45,{f0:4000,f1:900,q:1,pan:p});S.samp('spread',.4,.85,{pan:p});sfx.tink(x)};
sfx.windUp=(d=1.4)=>{S.noise(d,.45,{f0:200,f1:1400,q:.8,swell:.85,rev:.4});S.noise(d,.2,{type:'highpass',f0:3000,swell:.9})};
sfx.flap=()=>{S.noise(.6,.8,{type:'lowpass',f0:1400,f1:200});S.sub(70,34,.6,.6);S.samp('boom',.55,.6,{rev:.5});S.noise(2.4,.35,{f0:600,f1:2400,q:.6,swell:.3,rev:.6})};
sfx.prisonCast=()=>{S.osc('sine',220,880,1.2,.06,{trem:14,rev:.7});S.noise(1.2,.25,{type:'highpass',f0:1500,f1:5000,swell:.8});S.samp('shield',.4,.5,{rev:.6})};
sfx.freeze=()=>{S.noise(.5,.5,{type:'highpass',f0:3000,f1:7000});for(let i=0;i<8;i++)S.osc('sine',2000+Math.random()*2800,0,.4,.03,{dl:i*.04,rev:.6});S.samp('shield',.35,.7)};
sfx.crack=()=>{for(let i=0;i<5;i++)S.noise(.05,.5,{type:'highpass',f0:2500,dl:i*.07});S.samp('hit',.5,.7)};
sfx.shatter=(big=1)=>{S.noise(.7*big,.6,{type:'highpass',f0:3500,rev:.6});for(let i=0;i<10;i++)S.osc('sine',1800+Math.random()*4500,0,.5,.03*big,{dl:i*.03,rev:.7});S.samp('pop',.4,.5);if(big>1)S.samp('boom',.7,.55,{rev:.6})};
sfx.zeroCharge=(d=4)=>{S.osc('sine',110,880,d,.12,{a:d*.9,curve:'lin',trem:5});S.osc('sine',1760,3520,d,.03,{a:d*.9,curve:'lin',trem:11});S.noise(d,.35,{type:'highpass',f0:400,f1:6000,swell:.95});S.sub(36,44,d,.35,{a:d*.8,curve:'lin'})};
sfx.zeroBlast=()=>{S.samp('boom',1,.45,{rev:.8});S.samp('boom',.8,.65,{dl:.1,rev:.6});sfx.shatter(2);S.sub(90,26,2.2,.8);S.noise(2.5,.45,{type:'highpass',f0:2000,f1:400,rev:.8})};
sfx.eyes=()=>{[1568,2093,2637].forEach((f,i)=>S.osc('sine',f,f,1.4,.04,{dl:i*.12,rev:.9,a:.1}))};
sfx.phase=()=>{sfx.roar(1.1);S.samp('boom',.7,.6,{rev:.6});[0,3,7].forEach(s=>S.osc('sawtooth',220*Math.pow(2,s/12),0,2.4,.035,{lp:1800,a:.25,rev:.9}))};
sfx.hurt=()=>{if(!S.gate('wdhurt',1.4))return;S.samp('roar',.45,.95,{rev:.3});S.noise(.3,.2,{type:'highpass',f0:3000})};
sfx.victory=()=>{[523.3,659.3,784,1046.5,1318.5].forEach((f,i)=>S.osc('triangle',f,f,1.2,.05,{dl:i*.12,rev:.7}));[1568,2093,2637].forEach((f,i)=>S.osc('sine',f,f,2,.03,{dl:.7+i*.1,rev:1}))};
})(window.NB=window.NB||{});
