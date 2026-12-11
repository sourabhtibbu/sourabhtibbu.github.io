/* THE INFERNO TYRANT · effects and sound: embers, smoke, heat shimmer, fireballs with burning trails,
   magma pools, fire walls, the great fire sphere; deep roars, fire charging, flames and explosions. */
(function(NB){
'use strict';
const RD=NB.RD=NB.RD||{},FX=NB.FX,S=NB.Snd,T=THREE,C=FX.C;
const E=RD.fx={};
E.ember=(x,y,n=2,R=1)=>{for(let i=0;i<n;i++)FX.pw({x:x+(Math.random()-.5)*R,y:y+(Math.random()-.5)*R,z:Math.random()*2,vx:(Math.random()-.5)*2,vy:2+Math.random()*3,c:Math.random()<.5?C.ember:C.flame,s:.25+Math.random()*.3,s1:0,life:1+Math.random(),drag:.6,a:.9})};
E.smoke=(x,y,n=1,s=3)=>{for(let i=0;i<n;i++)FX.pw({x:x+(Math.random()-.5),y,z:-1,vx:(Math.random()-.5)*1.5,vy:1.5+Math.random(),c:new T.Color(0x3a1a10),s,s1:s*2,life:1.6,a:.25,drag:.5})};
E.heat=(x,y,R=3)=>{FX.pw({x:x+(Math.random()-.5)*R,y:y+(Math.random()-.5)*R*.6,z:0,vy:2,c:C.fire,s:2.2+Math.random()*2,s1:3.5,life:.9,a:.12,drag:.5})};
E.boom=(x,y,big=1)=>{FX.flash(x,y,2,C.flame,6*big,.35);FX.flash(x,y,2,C.white,2.6*big,.15);FX.spark(x,y,C.flame,Math.round(16*big),11*big,.5,.6,4);
  for(let i=0;i<Math.round(10*big);i++){const a=Math.random()*Math.PI*2,v=2+Math.random()*6*big;FX.p({x,y,z:1.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v+2,c:Math.random()<.5?C.fire:C.flame,s:1.2*big,s1:2.2*big,life:.55,a:.7,drag:3})}E.smoke(x,y,3,2.5*big)};
E.fireball=(size=1)=>{const o=FX.orb(C.fire,size,C.ember);return o};
E.trail=(x,y,vx,vy,size=1)=>{FX.p({x:x+(Math.random()-.5)*.4,y:y+(Math.random()-.5)*.4,z:1.8,vx:-vx*.15+(Math.random()-.5)*2,vy:-vy*.15+(Math.random()-.5)*2+1,c:Math.random()<.4?C.ember:C.fire,s:.9*size,s1:.1,life:.45,drag:2,a:.85})};
E.flameCol=(x,y,h)=>{const m=FX.beam(C.flame,3.2,1,C.red);FX.aimBeam(m,x,y,Math.PI/2,h,3.2);return m};
E.sun=()=>{const g=new T.Group(),s=FX.sphere(C.flame,1,1);FX.root().remove(s);g.add(s);const core=FX.light(C.ember,2);FX.root().remove(core);g.add(core);FX.add(g);g.userData={s,core};return g};
/* ---- sound: heavy, roaring, crackling ---- */
const sfx=RD.sfx={};
sfx.roar=(big=1)=>{S.samp('roar',1*big,.5,{rev:.5});S.samp('roar',.7*big,.66,{dl:.05,rev:.3});S.sub(95,34,1.8,.6*big);S.osc('sawtooth',60,44,1.6,.15*big,{lp:600,trem:18,dist:true});S.noise(1.6,.3*big,{type:'lowpass',f0:500,f1:160,a:.1})};
sfx.crackle=(d=1,v=.2)=>{for(let i=0;i<Math.round(d*14);i++)S.noise(.03,v*(.5+Math.random()),{type:'highpass',f0:1500+Math.random()*3000,dl:Math.random()*d})};
sfx.fireCharge=(d=1.2)=>{S.noise(d,.45,{type:'lowpass',f0:300,f1:2400,swell:.9});S.osc('sawtooth',55,110,d,.1,{lp:200,lp1:1600,a:d*.8,curve:'lin',dist:true});sfx.crackle(d,.18)};
sfx.flame=(x)=>{const p=S.pan(x);S.samp('rocket',.7,.55,{pan:p});return S.held([S.susN(.45,{type:'lowpass',f:900,q:.6,lfo:6,lfoD:500,pan:p}),S.susN(.25,{type:'bandpass',f:2600,q:.8,lfo:11,lfoD:1200}),S.sus('sawtooth',48,.12,{lp:300,dist:true}),S.sus('sine',38,.3,{dist:true})],.5)};
sfx.spit=(x)=>{if(!S.gate('rdspit',.05))return;const p=S.pan(x);S.noise(.3,.5,{f0:1800,f1:400,pan:p});S.samp('rocket',.35,.9,{pan:p})};
sfx.boom=(x,big=1)=>{if(!S.gate('rdboom',.06))return;const p=S.pan(x);S.samp('boom',.75*big,.7+Math.random()*.15,{pan:p,rev:.4});S.noise(.5*big,.4,{type:'lowpass',f0:1500,f1:150,pan:p});sfx.crackle(.4,.12)};
sfx.wing=()=>{S.noise(.5,.7,{type:'lowpass',f0:1200,f1:180});S.sub(80,36,.5,.5);S.noise(.6,.35,{f0:600,f1:2600,q:.7,dl:.1});sfx.crackle(.6,.16)};
sfx.wall=(x)=>{S.noise(1.6,.3,{f0:500,f1:1400,q:.9,swell:.3,pan:S.pan(x)});sfx.crackle(1,.12)};
sfx.magma=()=>{S.noise(1.4,.3,{type:'lowpass',f0:200,f1:700,swell:.9});S.osc('sine',60,40,1.4,.25,{dist:true,a:.8,curve:'lin'});for(let i=0;i<8;i++)S.osc('sine',90+Math.random()*80,40,.2,.12,{dl:Math.random()*1.3})};
sfx.erupt=(x)=>{if(!S.gate('rderupt',.08))return;const p=S.pan(x);S.samp('boom',.8,.55,{pan:p,rev:.4});S.noise(.9,.55,{type:'lowpass',f0:300,f1:3000,pan:p});sfx.crackle(.6,.2)};
sfx.apocCharge=(d=3)=>{S.osc('sawtooth',40,160,d,.16,{lp:200,lp1:2400,a:d*.9,curve:'lin',dist:true});S.noise(d,.5,{type:'lowpass',f0:200,f1:3500,swell:.95});S.sub(32,40,d,.45,{a:d*.8,curve:'lin'});sfx.crackle(d,.22)};
sfx.inferno=()=>{S.samp('boom',1,.42,{rev:.8});S.samp('boom',.9,.58,{dl:.1,rev:.6});S.samp('rocket',.8,.42,{rev:.6});S.sub(100,24,3,.9,{rev:.4});S.noise(3.2,.7,{type:'lowpass',f0:4000,f1:150,rev:.8});sfx.crackle(2.5,.25)};
sfx.phase=()=>{sfx.roar(1.2);S.samp('boom',.8,.5,{rev:.6});[0,3,6].forEach(s=>S.osc('sawtooth',98*Math.pow(2,s/12),0,2.4,.05,{lp:1400,a:.2,rev:.8,dist:true}))};
sfx.hurt=()=>{if(!S.gate('rdhurt',1.2))return;S.samp('roar',.55,.75,{rev:.3});S.sub(80,40,.4,.35)};
sfx.victory=()=>{[392,493.9,587.3,784,987.8].forEach((f,i)=>S.osc('triangle',f,f,1.3,.05,{dl:i*.12,rev:.7}));S.noise(2,.08,{type:'highpass',f0:6000,dl:.6,swell:.3,rev:.8})};
})(window.NB=window.NB||{});
