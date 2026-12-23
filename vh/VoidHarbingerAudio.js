/* VOID HARBINGER · audio: every move has its own layered sound, built from the game's recorded samples
   (roar, boom, laser, shield, hit, rocket, spread) shaped and stacked with synthesis, through one bus with
   its own limiter and a long "space" reverb. Voice lines are optional files (voice/harbinger_*.mp3). */
(function(VH){
'use strict';
const AU=VH.Audio={};
let A=null,ac=null,out=null,bus=null,dry=null,rev=null,nb=null,shp=null;const last={},vo={},voL={};
AU.VO=['intro','phase2','phase3','eclipse','die','taunt0','taunt1'];
function ok(){ac=A&&A.ac;if(!ac||A.muted||!A.SET.sfx||A.studio)return false;if(!out)build();return true}
function build(){out=ac.createGain();out.gain.value=.9;const lim=ac.createDynamicsCompressor();lim.threshold.value=-7;lim.knee.value=5;lim.ratio.value=10;lim.attack.value=.002;lim.release.value=.22;
  bus=ac.createGain();out.connect(lim).connect(bus).connect(A.sfxG);dry=out;
  rev=ac.createConvolver();const L=ac.sampleRate*3.4|0,b=ac.createBuffer(2,L,ac.sampleRate);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<L;i++){const x=i/L;d[i]=(Math.random()*2-1)*Math.pow(1-x,2.6)*(x<.01?x/.01:1)}}
  rev.buffer=b;const rg=ac.createGain();rg.gain.value=.42;const hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=140;rev.connect(hp).connect(rg).connect(lim);
  nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  shp=ac.createWaveShaper();const cv=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;cv[i]=Math.tanh(x*2.6)}shp.curve=cv}
const now=()=>ac.currentTime;
function dest(o){let d=out;if(o&&o.pan!=null&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=Math.max(-1,Math.min(1,o.pan));p.connect(out);d=p;
    if(o.rev){const s=ac.createGain();s.gain.value=o.rev;p.connect(s).connect(rev)}return d}
  if(o&&o.rev){const g=ac.createGain();g.connect(out);const s=ac.createGain();s.gain.value=o.rev;g.connect(s).connect(rev);return g}return d}
function env(g,t,a,v,d,curve){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);if(curve==='lin')g.gain.linearRampToValueAtTime(0,t+a+d);else g.gain.setTargetAtTime(0,t+a,d/4);}
function osc(type,f0,f1,dur,v,o={}){const t=now()+(o.dl||0)+.01,s=ac.createOscillator(),g=ac.createGain();s.type=type;s.frequency.setValueAtTime(f0,t);
  if(f1&&f1!==f0)s.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t+dur*(o.sl||1));if(o.det)s.detune.value=o.det;
  let n=s;if(o.lp){const f=ac.createBiquadFilter();f.type=o.lpt||'lowpass';f.frequency.setValueAtTime(o.lp,t);if(o.lp1)f.frequency.exponentialRampToValueAtTime(o.lp1,t+dur);f.Q.value=o.q||1;n.connect(f);n=f}
  if(o.dist){const w=ac.createWaveShaper();w.curve=shp.curve;n.connect(w);n=w}
  if(o.trem){const l=ac.createOscillator(),lg=ac.createGain(),tg=ac.createGain();l.frequency.value=o.trem;lg.gain.value=.5;l.connect(lg).connect(tg.gain);tg.gain.value=.5;n.connect(tg);n=tg;l.start(t);l.stop(t+dur+.5)}
  n.connect(g).connect(dest(o));env(g,t,o.a||.005,v,dur,o.curve);s.start(t);s.stop(t+dur+.6);return {s,g}}
function noise(dur,v,o={}){const t=now()+(o.dl||0)+.01,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;
  f.type=o.type||'bandpass';f.frequency.setValueAtTime(o.f0||1000,t);if(o.f1)f.frequency.exponentialRampToValueAtTime(o.f1,t+dur*(o.sl||1));f.Q.value=o.q||1;
  let n=f;s.connect(f);if(o.am){const l=ac.createOscillator(),lg=ac.createGain(),tg=ac.createGain();l.type='square';l.frequency.value=o.am;lg.gain.value=.5;tg.gain.value=.5;l.connect(lg).connect(tg.gain);f.connect(tg);n=tg;l.start(t);l.stop(t+dur+.5)}
  n.connect(g).connect(dest(o));if(o.swell){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+dur*o.swell);g.gain.linearRampToValueAtTime(0,t+dur)}else env(g,t,o.a||.005,v,dur,o.curve);
  s.start(t,Math.random()*1.5);s.stop(t+dur+.6);return {s,g,f}}
function samp(k,v,rate,o={}){const b=A.SFXB&&A.SFXB[k];if(!b)return null;const t=now()+(o.dl||0)+.01,s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=rate*(1+(Math.random()-.5)*.04);
  let n=s;if(o.lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=o.lp;s.connect(f);n=f}g.gain.value=v;n.connect(g).connect(dest(o));s.start(t);return s}
function sub(f0,f1,dur,v,o={}){return osc('sine',f0,f1,dur,v,Object.assign({dist:true,a:.01},o))}
function gate(k,gap){const t=performance.now()/1000;if(t-(last[k]||0)<gap)return false;last[k]=t;return true}
const pan=x=>Math.max(-.85,Math.min(.85,(x||0)/15));
function held(parts,rel=.35){return {stop(){if(!ac)return;const t=now();parts.forEach(p=>{try{p.g.gain.cancelScheduledValues(t);p.g.gain.setValueAtTime(p.g.gain.value,t);p.g.gain.linearRampToValueAtTime(0,t+rel);(p.s.stop?p.s:p).stop(t+rel+.05)}catch(e){}})}}}
function sus(type,f,v,o={}){const t=now()+.01,s=ac.createOscillator(),g=ac.createGain();s.type=type;s.frequency.value=f;if(o.det)s.detune.value=o.det;let n=s;
  if(o.lp){const fl=ac.createBiquadFilter();fl.type='lowpass';fl.frequency.value=o.lp;fl.Q.value=o.q||1;if(o.lfo){const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=o.lfo;lg.gain.value=o.lfoD||o.lp*.5;l.connect(lg).connect(fl.frequency);l.start(t)}n.connect(fl);n=fl}
  if(o.dist){const w=ac.createWaveShaper();w.curve=shp.curve;n.connect(w);n=w}
  n.connect(g).connect(dest(o));g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.08));s.start(t);return {s,g}}
function susN(v,o={}){const t=now()+.01,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;s.loop=true;f.type=o.type||'bandpass';f.frequency.value=o.f||800;f.Q.value=o.q||1;
  if(o.lfo){const l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=o.lfo;lg.gain.value=o.lfoD||400;l.connect(lg).connect(f.frequency);l.start(t)}
  s.connect(f).connect(g).connect(dest(o));g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+(o.a||.1));s.start(t);return {s,g}}

AU.init=api=>{A=api;AU.reset()};
AU.reset=()=>{const o=bus;out=bus=null;if(o)setTimeout(()=>{try{o.disconnect()}catch(e){}},700)};
AU.hush=on=>{if(!bus||!ac)return;const t=ac.currentTime,g=bus.gain;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(on?0:1,t+.12)};
/* ---------- voice ---------- */
AU.loadVoice=()=>{if(!A.ac)return;AU.VO.forEach(k=>{if(vo[k]||voL[k])return;voL[k]=1;fetch('voice/harbinger_'+k+'.mp3').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(A.decodeClip).then(b=>{vo[k]=b}).catch(()=>{})})};
AU.voice=(k,v=1)=>{if(!ok()||!vo[k])return 0;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=vo[k];g.gain.value=v*1.05;s.connect(g).connect(dest({rev:.28}));s.start(now()+.02);
  try{A.duckM&&A.duckM(.45)}catch(e){}return vo[k].duration};
AU.hasVoice=k=>!!vo[k];
/* ---------- signature layers ---------- */
AU.roar=(big=1)=>{if(!ok())return;samp('roar',.95*big,.5,{rev:.5});samp('roar',.6*big,.71,{dl:.05,rev:.3});sub(92,36,1.7,.55*big,{rev:.2});
  osc('sawtooth',58,46,1.5,.13*big,{lp:520,trem:17,dist:true});noise(1.5,.22*big,{type:'lowpass',f0:420,f1:160,a:.12})};
AU.growl=()=>{if(!ok()||!gate('growl',2.2))return;samp('roar',.32,.95,{lp:1800});osc('sawtooth',72,52,.5,.05,{lp:400,trem:22})};
AU.heartbeat=()=>{if(!ok())return;sub(62,38,.28,.6);sub(58,36,.26,.45,{dl:.24})};
AU.rumble=(dur=3,v=.32)=>{if(!ok())return;noise(dur,v,{type:'lowpass',f0:140,f1:70,swell:.6,rev:.3});sub(40,32,dur,.25,{a:dur*.5,curve:'lin'})};
AU.unfurl=()=>{if(!ok())return;noise(.55,.42,{f0:260,f1:1400,q:.8,a:.08,rev:.3});noise(.5,.32,{f0:320,f1:1700,q:.8,a:.06,dl:.28,rev:.3});samp('shield',.32,.45,{dl:.1,rev:.4})};
AU.eyes=()=>{if(!ok())return;osc('sine',1700,2300,.9,.09,{rev:.6});osc('triangle',3400,2900,.5,.035,{rev:.5});samp('laser',.25,1.7,{rev:.4})};
AU.reactor=()=>{if(!ok())return;osc('sawtooth',48,110,1.1,.16,{lp:300,lp1:2200,dist:true});osc('sine',220,440,1.1,.07);samp('powerup',.38,.55,{rev:.5});sub(70,50,1.2,.35)};
AU.flyIn=()=>{if(!ok())return;noise(2.1,.5,{f0:220,f1:2400,q:1.3,sl:.6,swell:.75,rev:.25});osc('sawtooth',90,38,2.0,.16,{lp:600,dist:true,a:.6});noise(1.2,.32,{type:'lowpass',f0:500,f1:150,dl:1.1,a:.2})};
AU.arrive=()=>{if(!ok())return;AU.roar(1.15);samp('boom',1,.5,{rev:.6});sub(76,28,2.2,.8,{rev:.3});noise(2,.4,{type:'lowpass',f0:900,f1:120,rev:.5})};
AU.titleHit=()=>{if(!ok())return;samp('boom',.75,.42,{rev:.7});[110,130.8,164.8,220].forEach((f,i)=>osc('sawtooth',f,f,3.2,.045,{lp:900,q:2,a:.35,rev:.9,det:(i-1.5)*6}));sub(55,52,3,.3,{a:.3})};
AU.phase=(n)=>{if(!ok())return;AU.roar(1.1);try{A.rageSting&&A.rageSting()}catch(e){};samp('boom',.8,.55,{rev:.6});
  [0,4,7].forEach((s,i)=>osc('sawtooth',(n>2?98:110)*Math.pow(2,s/12),0,2.6,.05,{lp:1200,a:.2,rev:.8,dl:.15}))};
AU.hurtBig=()=>{if(!ok()||!gate('hurtBig',1.2))return;samp('roar',.55,.8,{rev:.3});sub(80,40,.5,.35)};
/* ---------- 1 · Wingstorm Annihilation ---------- */
AU.wingCharge=(dur=1.1)=>{if(!ok())return;[300,377,452,603].forEach((f,i)=>osc('sine',f,f*2.6,dur,.035,{trem:11+i*3,a:dur*.7,curve:'lin'}));
  noise(dur,.2,{type:'highpass',f0:2500,f1:7000,swell:.9});noise(dur*.9,.22,{f0:400,f1:1600,q:2,swell:.8,rev:.3})};
AU.wingRelease=(x)=>{if(!ok())return;const p=pan(x);noise(.5,.62,{f0:3200,f1:380,q:.9,pan:p,rev:.25});samp('spread',.5,.68,{pan:p});sub(88,44,.35,.4);samp('shield',.28,.62,{pan:p})};
AU.blade=(x)=>{if(!ok()||!gate('blade',.045))return;const p=pan(x);osc('triangle',2600,1650,.22,.05,{pan:p});noise(.12,.05,{type:'highpass',f0:6500,pan:p})};
AU.bladeHit=(x)=>{if(!ok()||!gate('bladeHit',.08))return;samp('hit',.3,1.3,{pan:pan(x)});noise(.15,.08,{type:'highpass',f0:3000,pan:pan(x)})};
/* ---------- 2 · Emerald Execution Beam ---------- */
AU.beamCharge=(dur=1.5)=>{if(!ok())return;[110,110.7,165].forEach((f,i)=>osc('sawtooth',f,f*4,dur,.07,{lp:300,lp1:4200,q:7,a:dur*.8,curve:'lin',det:(i-1)*7}));
  osc('sine',880,1900,dur,.045,{a:dur*.9,curve:'lin',trem:24});sub(42,44,dur,.3,{a:dur*.8,curve:'lin'});
  for(let i=0;i<10;i++)noise(.03,.14,{type:'highpass',f0:3000+Math.random()*3000,dl:dur*.45+i*dur*.05})};
AU.beamFire=(x)=>{if(!ok())return held([]);const p=pan(x);samp('laser',.95,.5,{pan:p,rev:.4});samp('boom',.85,.7,{rev:.5});sub(110,40,.8,.6);
  const parts=[sus('sawtooth',55,.09,{lp:1700,lfo:7,lfoD:700,dist:true}),sus('sawtooth',110.4,.07,{lp:2200,lfo:5.3,lfoD:800}),sus('square',165.6,.025,{lp:2600}),
    susN(.16,{f:2600,q:.9,lfo:9,lfoD:1400,pan:p}),sus('sine',45,.32,{dist:true})];return held(parts,.4)};
AU.beamEnd=()=>{if(!ok())return;noise(.6,.25,{type:'highpass',f0:2000,f1:600,rev:.4});osc('sine',300,60,.5,.12)};
/* ---------- 3 · Gravitational Prison ---------- */
AU.gravCast=()=>{if(!ok())return;osc('sine',320,55,1.3,.2,{dist:true,a:.2});noise(1.3,.3,{type:'lowpass',f0:2400,f1:160,swell:.7,rev:.5});samp('shield',.38,.38,{rev:.6})};
AU.gravThrow=(x)=>{if(!ok())return;noise(.6,.45,{f0:900,f1:200,q:1.2,pan:pan(x)});sub(70,40,.5,.4)};
AU.gravHum=()=>{if(!ok())return held([]);return held([sus('sine',38,.32,{a:.5}),sus('sine',41.6,.26,{a:.5}),susN(.15,{f:420,q:2.5,lfo:.8,lfoD:300,a:.6,rev:.4}),sus('sawtooth',55,.035,{lp:240,lfo:.5,lfoD:120,a:.8})],.6)};
AU.gravCollapse=()=>{if(!ok())return;noise(.55,.6,{type:'lowpass',f0:200,f1:5000,swell:.97});samp('boom',.95,.58,{dl:.5,rev:.6});sub(110,30,1.4,.7,{dl:.5})};
/* ---------- 4 · Predator's Wrath ---------- */
AU.clawOut=(x)=>{if(!ok())return;const p=pan(x);osc('square',900,1500,.22,.04,{lp:2600,lpt:'bandpass',q:4,pan:p});noise(.18,.2,{type:'highpass',f0:4000,pan:p});samp('shield',.3,1.5,{pan:p});AU.growl()};
AU.clawSwipe=(x)=>{if(!ok())return;const p=pan(x);noise(.4,.75,{f0:3400,f1:260,q:.8,pan:p});noise(.07,.6,{type:'highpass',f0:2200,pan:p});samp('hit',.75,.55,{pan:p});sub(95,42,.45,.5);samp('boom',.55,.82,{dl:.08,rev:.4})};
/* ---------- 5 · Phantom Legion ---------- */
AU.phantomCast=()=>{if(!ok())return;[523.3,622.3,784,1046.5].forEach((f,i)=>osc('sine',f,f*1.01,2.2,.045,{a:.45,trem:8+i,rev:1,dl:i*.08}));
  for(let i=0;i<7;i++)osc('square',900+Math.random()*1500,0,.03,.03,{dl:.1+Math.random()*1.2});noise(1.6,.18,{type:'highpass',f0:5000,f1:2500,swell:.5,rev:.8})};
AU.phantomTell=(x)=>{if(!ok()||!gate('ptell',.12))return;osc('sine',1200,1800,.35,.05,{pan:pan(x),trem:30})};
AU.phantomFire=(x)=>{if(!ok()||!gate('pfire',.06))return;const p=pan(x);osc('sawtooth',1700,280,.3,.08,{lp:3000,pan:p});noise(.22,.18,{f0:2400,f1:600,pan:p});samp('laser',.35,1.25,{pan:p})};
AU.phantomGlitch=(x)=>{if(!ok()||!gate('pglitch',.09))return;osc('square',1500+Math.random()*800,0,.03,.03,{pan:pan(x)})};
AU.phantomBreak=(x)=>{if(!ok())return;const p=pan(x);noise(.45,.3,{type:'highpass',f0:4200,pan:p,rev:.6});for(let i=0;i<6;i++)osc('sine',2000+Math.random()*3500,0,.18,.03,{dl:i*.035,pan:p,rev:.5});samp('pop',.35,.6,{pan:p})};
/* ---------- 6 · Abyssal Tail Strike ---------- */
AU.tailCharge=()=>{if(!ok())return;noise(.85,.3,{f0:3400,q:2,am:32,swell:.85});noise(.9,.12,{type:'highpass',f0:6000,swell:.8});osc('sawtooth',70,90,.9,.08,{lp:300,dist:true,a:.6})};
AU.tailCrack=(x)=>{if(!ok())return;const p=pan(x);noise(.045,.95,{type:'highpass',f0:1600,pan:p});noise(.55,.6,{f0:2200,f1:200,q:.9,pan:p,dl:.02});samp('hit',.8,.48,{pan:p});noise(1,.13,{f0:6000,q:1.5,a:.05,pan:p});sub(85,40,.4,.4)};
AU.tailWave=(x)=>{if(!ok())return;noise(1.1,.32,{f0:700,f1:2200,q:1.4,pan:pan(x),swell:.4})};
/* ---------- 7 · Eclipse Apocalypse ---------- */
AU.eclipseRise=()=>{if(!ok())return;sub(125,26,3.2,.7,{rev:.4});[55,82.4,110,130.8,164.8].forEach((f,i)=>osc('sawtooth',f,f,6.5,.04,{lp:620,q:3,a:2,rev:1,det:(i-2)*5}));AU.roar(1.2);noise(5,.2,{type:'lowpass',f0:300,f1:100,swell:.5,rev:.6})};
AU.eclipseWave=()=>{if(!ok())return;sub(150,38,.8,.5);noise(.7,.36,{type:'lowpass',f0:900,f1:200});samp('shield',.36,.32,{rev:.5})};
AU.converge=(dur=2)=>{if(!ok())return;osc('sawtooth',60,640,dur,.14,{lp:400,lp1:5000,a:dur*.9,curve:'lin',dist:true});osc('sine',380,2600,dur,.06,{a:dur*.9,curve:'lin',trem:14});noise(dur,.3,{type:'highpass',f0:300,f1:6000,swell:.95});sub(40,46,dur,.3,{a:dur*.8,curve:'lin'})};
AU.release=()=>{if(!ok())return;samp('boom',1,.42,{rev:.8});samp('boom',.9,.6,{dl:.09,rev:.6});samp('rocket',.7,.48,{rev:.5});sub(96,24,2.8,.85,{rev:.3});noise(3,.62,{type:'lowpass',f0:3200,f1:180,rev:.8});AU.roar(.8)};
AU.vulnerable=()=>{if(!ok())return;[392,523.3,659.3].forEach((f,i)=>osc('triangle',f,f,.5,.05,{dl:i*.07}))};
/* ---------- death and victory ---------- */
AU.deathStart=()=>{if(!ok())return;AU.roar(1.2);samp('boom',.8,.6,{rev:.6});noise(2.5,.2,{type:'highpass',f0:3000,am:24,swell:.3})};
AU.crackle=(x)=>{if(!ok()||!gate('crk',.09))return;noise(.06,.3,{type:'highpass',f0:2500+Math.random()*3000,pan:pan(x)});samp('hit',.25,.7+Math.random()*.4,{pan:pan(x)})};
AU.overload=(dur=2.2)=>{if(!ok())return;osc('sine',150,1900,dur,.12,{a:dur*.95,curve:'lin',trem:6});osc('sawtooth',80,520,dur,.1,{lp:300,lp1:5000,a:dur*.9,curve:'lin',dist:true});noise(dur,.3,{type:'highpass',f0:400,f1:7000,swell:.95});sub(35,45,dur,.4,{a:dur*.9,curve:'lin'})};
AU.finale=()=>{if(!ok())return;samp('boom',1,.38,{rev:.9});samp('boom',1,.52,{dl:.12,rev:.7});samp('boom',.9,.7,{dl:.3,rev:.6});samp('rocket',.8,.4,{rev:.7});sub(100,22,3.5,.95,{rev:.4});noise(4.5,.7,{type:'lowpass',f0:5000,f1:120,rev:1})};
AU.victory=()=>{if(!ok())return;[523.3,659.3,784,1046.5,1318.5,1568].forEach((f,i)=>osc('triangle',f,f,1.4,.06,{dl:i*.13,rev:.7}));[261.6,329.6,392].forEach(f=>osc('sawtooth',f,f,3.5,.035,{lp:1800,a:.8,dl:.9,rev:.9}));noise(2.5,.08,{type:'highpass',f0:7000,dl:.8,swell:.3,rev:.8})};
AU.gong=()=>{if(!ok())return;[98,196.5,293,415].forEach((f,i)=>osc('sine',f,f*.995,4,.08/(i+1),{rev:1}));samp('boom',.5,.4,{rev:.8})};
})(window.VH=window.VH||{});
