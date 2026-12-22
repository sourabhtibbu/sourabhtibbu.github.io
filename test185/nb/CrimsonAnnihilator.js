/* LEVEL 55 · THE CRIMSON ANNIHILATOR — THE COSMIC DESTROYER (replaces the Magma Golem).
   Model: "Le Pink Mech" by Jungle Jim (Sketchfab, CC-BY-4.0), re-coloured nothing, re-rigged into rigid
   parts: chest, two shoulders, forearms, hands, finger blocks, thumbs and legs, each turning on its real
   joint. Personality: brutal, heavy, impatient. Every attack is driven by its arms:
   Annihilation Sphere (both palms) · Hammer Barrage (alternating fists) · Titan Shockwave (overhead slam)
   · Meteor Summoning (arms to the sky) · Divine Death Beam (one open palm, phase II+) · Supernova (ultimate).
   Phases: I Awakening 100–70 % · II Ascension 70–35 % · III Cosmic Rage below 35 %. */
(function(NB){
'use strict';
const FX=NB.FX,C=FX.C,S=NB.Snd,T=THREE,PI=Math.PI,TAU=PI*2;const {clamp,lerp,segD,angD}=NB.U;const A=()=>NB.A;
const ID='golem',NAME='THE CRIMSON ANNIHILATOR',SUB='THE COSMIC DESTROYER';
const CR={core:new T.Color(0xff3a14),hot:new T.Color(0xffa42a),white:new T.Color(0xfff2d6),ember:new T.Color(0xffd36a),blood:new T.Color(0xff1e3c)};
const tgt=B=>B.target()||{x:0,y:-6};
function turn(a,b,max){let d=b-a;while(d>PI)d-=TAU;while(d<-PI)d+=TAU;return a+clamp(d,-max,max)}
const V=(x,y,z)=>new T.Vector3(x,y,z);
/* palm and fingertip points in each hand's own space (model units): projectiles leave from here */
const PALM={L:V(-.012,-.065,.05),R:V(.012,-.065,.05)},TIP={L:V(-.01,-.045,.035),R:V(.01,-.045,.035)};
const palm=(B,s)=>B.an.at('hand'+s,PALM[s],B.ring[B.ri=(B.ri+1)%64]);
const tip=(B,s)=>B.an.at('fing'+s,TIP[s],B.ring[B.ri=(B.ri+1)%64]);
const mid=(B)=>{const a=palm(B,'L'),b=palm(B,'R');return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2}};

/* ---------------- sound ---------------- */
const X={};
X.servo=(x)=>{if(!S.gate('caserv',.12))return;S.osc('sawtooth',90,140,.35,.05,{lp:700,pan:S.pan(x)});S.noise(.3,.12,{f0:600,f1:1800,q:3,pan:S.pan(x)})};
X.stomp=()=>{S.samp('boom',.8,.5,{rev:.4});S.sub(60,28,.8,.7)};
X.charge=(d=1)=>{S.osc('sawtooth',70,420,d,.07,{lp:500,lp1:3000,a:d*.8,curve:'lin',dist:true});S.osc('sine',220,880,d,.04,{a:d*.7,trem:16});S.noise(d,.2,{f0:500,f1:5000,q:2,swell:.8})};
X.blast=(x)=>{const p=S.pan(x||0);S.samp('boom',1,.5,{pan:p,rev:.6});S.sub(70,25,1.1,.9);S.noise(1,.55,{f0:2500,f1:150,q:.7,pan:p})};
X.punch=(x)=>{if(!S.gate('capu',.06))return;const p=S.pan(x);S.samp('hit',.8,.55,{pan:p});S.sub(80,35,.4,.55);S.noise(.35,.35,{f0:1800,f1:300,pan:p})};
X.whoosh=(x)=>{if(!S.gate('cawh',.05))return;S.noise(.45,.4,{f0:300,f1:2200,q:1.3,pan:S.pan(x)})};
X.beam=()=>S.held([S.sus('sawtooth',82,.1,{lp:1200,lfo:9,lfoD:380}),S.sus('sine',164,.12),S.susN(.22,{f:2400,q:1,lfo:14,lfoD:800})],.25);
X.roar=(big=1)=>{S.samp('roar',.6*big,.55,{rev:.6});S.osc('sawtooth',48,40,1.4*big,.12*big,{lp:420,trem:6,dist:true})};
X.rumble=(d=2)=>{S.noise(d,.3,{f0:120,f1:400,q:1,swell:.6,rev:.5});S.sub(45,35,d,.5)};
X.alarm=()=>{for(let i=0;i<3;i++)S.osc('square',880,660,.12,.035,{dl:i*.18})};
X.hurt=()=>{if(!S.gate('cahu',.5))return;S.osc('sawtooth',160,70,.4,.07,{lp:900,dist:true})};
X.victory=()=>{[261.6,329.6,392,523.3].forEach((f,i)=>S.osc('triangle',f,f,1.6,.05,{dl:i*.12,rev:.8}))};

/* ---------------- effects ---------------- */
const E={};
E.burst=(x,y,R=4,n=24,c1=CR.core,c2=CR.ember)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,v=R*(1.5+Math.random()*2);FX.p({x,y,z:1.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c:i%3?c1:c2,s:.55,s1:0,life:.55,drag:3})}FX.flash(x,y,2,c1,R*2,.32);FX.flash(x,y,2,C.white,R*.8,.16)};
E.embers=(x,y,n=6,R=1.2)=>{for(let i=0;i<n;i++)FX.pw({x:x+(Math.random()-.5)*R,y:y+(Math.random()-.5)*R,z:1.2,vx:(Math.random()-.5)*2,vy:1+Math.random()*2.5,c:Math.random()<.5?CR.core:CR.ember,s:.32,s1:0,life:.7+Math.random()*.6,g:-.4})};
E.trail=(p,c=CR.hot)=>FX.p({x:p.x,y:p.y,z:(p.z||0)+1,c,s:.6,s1:0,life:.28});
/* a glowing projectile that flies straight; returns a hazard (lives in B.hz) */
function bolt(B,x,y,a,sp,o={}){const size=o.size||1,m=FX.orb(o.c||CR.core,size,o.c2||CR.white);m.position.set(x,y,2);
  const h={x,y,t:0,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,u(dt){this.t+=dt;if(o.acc){this.vx*=1+o.acc*dt;this.vy*=1+o.acc*dt}if(o.g)this.vy-=o.g*dt;this.x+=this.vx*dt;this.y+=this.vy*dt;m.position.set(this.x,this.y,2);m.scale.setScalar(1+.15*Math.sin(this.t*18));
    if(Math.random()<.55)FX.p({x:this.x,y:this.y,z:1.8,vx:-this.vx*.15,vy:-this.vy*.15,c:o.c||CR.core,s:.42*size,s1:0,life:.28});
    if(NB.hitP(p=>Math.hypot(p.x-this.x,p.y-this.y)<.62*size+.28)){E.burst(this.x,this.y,1.3,10);if(o.onHit)o.onHit(this);return false}
    if(o.life&&this.t>=o.life){if(o.onEnd)o.onEnd(this);return false}
    return !(this.y<A().YB-3||Math.abs(this.x)>A().shotBounds.side||this.y>A().shotBounds.top)},kill(){FX.kill(m)}};B.hz.push(h);return h}

/* ---------------- animation ---------------- */
const PO={
  base:{'shoulder*':[0,0,-.12],'forearm*':[-.25,0,0],'hand*':[0,0,0],'fing*':[.25,0,0],'thigh*':[-.12,0,-.04],chest:[.05,0,0]},
  guard:{'shoulder*':[-.55,0,-.35],'forearm*':[-1.15,0,.15],'fing*':[1.1,0,0],'thumb*':[.6,0,0],chest:[.12,0,0]},
  heavy:{'shoulder*':[-.2,0,-.45],'forearm*':[-.55,0,0],'fing*':[1.15,0,0],chest:[.08,0,0],'thigh*':[-.25,0,-.1]},
  /* Annihilation Sphere: hands come together in front of the chest, palms facing */
  gather:{shoulderL:[-.85,0,.28],shoulderR:[-.85,0,-.28],forearmL:[-.95,0,.55],forearmR:[-.95,0,-.55],handL:[0,0,.5],handR:[0,0,-.5],'fing*':[.15,0,0],chest:[-.1,0,0]},
  gatherTight:{shoulderL:[-.95,0,.4],shoulderR:[-.95,0,-.4],forearmL:[-1.05,0,.72],forearmR:[-1.05,0,-.72],handL:[0,0,.6],handR:[0,0,-.6],'fing*':[-.1,0,0],chest:[-.18,0,0]},
  shove:{shoulderL:[-1.45,0,.12],shoulderR:[-1.45,0,-.12],forearmL:[-.15,0,.2],forearmR:[-.15,0,-.2],handL:[-.4,0,.2],handR:[-.4,0,-.2],'fing*':[-.2,0,0],chest:[.32,0,0],'thigh*':[.25,0,0]},
  /* Hammer Barrage: one fist cocked back, the other driven forward */
  cockL:{shoulderL:[.45,0,-.25],forearmL:[-1.6,0,0],fingL:[1.3,0,0],thumbL:[.8,0,0],chest:[0,.35,0],shoulderR:[-.45,0,.15],forearmR:[-.9,0,0]},
  jabL:{shoulderL:[-1.5,0,.05],forearmL:[-.1,0,0],fingL:[1.3,0,0],thumbL:[.8,0,0],chest:[.15,-.4,0],shoulderR:[.25,0,.2],forearmR:[-1.3,0,0]},
  cockR:{shoulderR:[.45,0,.25],forearmR:[-1.6,0,0],fingR:[1.3,0,0],thumbR:[.8,0,0],chest:[0,-.35,0],shoulderL:[-.45,0,-.15],forearmL:[-.9,0,0]},
  jabR:{shoulderR:[-1.5,0,-.05],forearmR:[-.1,0,0],fingR:[1.3,0,0],thumbR:[.8,0,0],chest:[.15,.4,0],shoulderL:[.25,0,-.2],forearmL:[-1.3,0,0]},
  /* Titan Shockwave: both fists raised overhead, then smashed down */
  overhead:{shoulderL:[-.4,0,-2.55],shoulderR:[-.4,0,2.55],forearmL:[-.7,0,.3],forearmR:[-.7,0,-.3],'fing*':[1.3,0,0],chest:[-.32,0,0],'thigh*':[.15,0,0]},
  smash:{shoulderL:[-1.2,0,-.3],shoulderR:[-1.2,0,.3],forearmL:[-.35,0,0],forearmR:[-.35,0,0],'fing*':[1.3,0,0],chest:[.5,0,0],'thigh*':[-.45,0,0]},
  /* Meteor Summoning: arms up to the sky, palms open */
  sky:{shoulderL:[-.15,0,-2.3],shoulderR:[-.15,0,2.3],forearmL:[0,0,-.35],forearmR:[0,0,.35],handL:[-.3,0,0],handR:[-.3,0,0],'fing*':[-.25,0,0],chest:[-.42,0,0]},
  skyDown:{shoulderL:[-.9,0,-.85],shoulderR:[-.9,0,.85],forearmL:[-.5,0,0],forearmR:[-.5,0,0],handL:[.5,0,0],handR:[.5,0,0],'fing*':[-.2,0,0],chest:[.3,0,0]},
  /* Death Beam: right arm raised, palm open toward the ship */
  aimR:{shoulderR:[-1.45,0,.25],forearmR:[-.15,0,0],handR:[-.95,0,0],fingR:[-.35,0,0],thumbR:[-.3,0,0],chest:[-.05,.25,0],shoulderL:[-.3,0,-.5],forearmL:[-1.2,0,0],fingL:[1.2,0,0]},
  recoilR:{shoulderR:[-1.1,0,.55],forearmR:[-.55,0,0],handR:[-.7,0,0],fingR:[-.2,0,0],chest:[-.3,.45,0],shoulderL:[-.1,0,-.7],forearmL:[-1.3,0,0]},
  /* Supernova: arms pulled in, body folded, then everything flung open */
  absorb:{shoulderL:[-.65,0,.45],shoulderR:[-.65,0,-.45],forearmL:[-1.8,0,.4],forearmR:[-1.8,0,-.4],'fing*':[1.35,0,0],'thumb*':[.8,0,0],chest:[.5,0,0],'thigh*':[-.7,0,0]},
  nova:{shoulderL:[.1,0,-1.45],shoulderR:[.1,0,1.45],forearmL:[0,0,-.25],forearmR:[0,0,.25],handL:[0,0,-.35],handR:[0,0,.35],'fing*':[-.35,0,0],'thumb*':[-.3,0,0],chest:[-.5,0,0],'thigh*':[.25,0,-.25]},
  roar:{shoulderL:[-.2,0,-1.05],shoulderR:[-.2,0,1.05],forearmL:[-1.2,0,0],forearmR:[-1.2,0,0],'fing*':[1.3,0,0],chest:[-.45,0,0]},
  stagger:{chest:[-.45,.2,.12],'shoulder*':[.4,0,-.5],'forearm*':[-.2,0,0],'fing*':[-.2,0,0],'thigh*':[.3,0,0]},
  slump:{chest:[.75,0,.18],shoulderL:[.25,0,.25],shoulderR:[.15,0,-.1],forearmL:[-.2,0,0],forearmR:[-.6,0,0],'fing*':[.1,0,0],'thigh*':[.5,0,0]},
  claw:{chest:[-.6,0,-.1],shoulderL:[-1.3,0,-.95],shoulderR:[-.9,0,1.3],forearmL:[-.7,0,0],forearmR:[-1.4,0,0],'fing*':[1.4,0,0],'thumb*':[.9,0,0]},
  descend:{'shoulder*':[.35,0,-.55],'forearm*':[-.6,0,0],'fing*':[.6,0,0],chest:[.15,0,0],'thigh*':[.35,0,0]},
  land:{'shoulder*':[-.3,0,-.7],'forearm*':[-1.0,0,0],'fing*':[1.3,0,0],chest:[.42,0,0],'thigh*':[-.55,0,0]},
};
for(const k in PO)PO[k]=NB.Anim.mirrorPose(PO[k]);
const CL={
  intro:{d:9,k:[[0,'descend'],[3.4,'descend'],[3.7,'land'],[4.6,'land'],[5.3,'roar'],[7.6,'roar'],[8.4,'guard'],[9,null]]},
  sphere:{d:3.8,k:[[0,null],[.45,'gather'],[1.0,'gather'],[1.5,'gatherTight'],[2.3,'gatherTight'],[2.45,'shove'],[3.0,'shove',.7],[3.8,null]]},
  cockL:{d:.42,k:[[0,null,0],[.42,'cockL']]},jabL:{d:.36,k:[[0,'cockL'],[.12,'jabL'],[.36,'jabL']]},
  cockR:{d:.42,k:[[0,null,0],[.42,'cockR']]},jabR:{d:.36,k:[[0,'cockR'],[.12,'jabR'],[.36,'jabR']]},
  barrageEnd:{d:.7,k:[[0,'heavy'],[.7,null]]},
  slam:{d:2.8,k:[[0,null],[.6,'overhead'],[1.35,'overhead'],[1.55,'smash'],[2.2,'smash',.8],[2.8,null]]},
  meteor:{d:3.6,k:[[0,null],[.6,'sky'],[2.0,'sky'],[2.35,'skyDown'],[3.0,'skyDown',.7],[3.6,null]]},
  beam:{d:3.6,k:[[0,null],[.55,'aimR'],[1.45,'aimR'],[1.6,'recoilR'],[1.9,'aimR',.9],[3.0,'aimR',.9],[3.6,null]]},
  nova:{d:6.2,k:[[0,null],[.8,'absorb'],[3.4,'absorb'],[3.6,'nova'],[5.2,'nova'],[6.2,null]]},
  roar:{d:2.4,k:[[0,null],[.35,'roar'],[1.9,'roar'],[2.4,null]]},
  stagger:{d:1.1,k:[[0,null],[.12,'stagger'],[.6,'stagger'],[1.1,null]]},
  death:{d:9,k:[[0,'stagger'],[.5,'claw'],[2.5,'claw'],[3.4,'slump'],[9,'slump']]},
};
const ANIM={sided:['shoulder','forearm','hand','fing','thumb','thigh'],poses:PO,clips:CL,base:'base',
  idle(C,t,add,iw){const br=Math.sin(t*1.25);add('chest',[br*.035,Math.sin(t*.45)*.05,0],iw);
    add('shoulderL',[Math.sin(t*1.25+.4)*.05,0,-br*.04],iw);add('shoulderR',[Math.sin(t*1.25+.4)*.05,0,br*.04],iw);
    add('forearmL',[Math.sin(t*.9)*.08,0,0],iw);add('forearmR',[Math.sin(t*.9+1.7)*.08,0,0],iw);
    const g=.5+.5*Math.sin(t*.7);add('fingL',[g*.9,0,0],iw);add('fingR',[(1-g)*.9,0,0],iw);add('thumbL',[g*.5,0,0],iw);add('thumbR',[(1-g)*.5,0,0],iw);
    add('handL',[0,0,Math.sin(t*1.1)*.12],iw);add('handR',[0,0,-Math.sin(t*1.1+1)*.12],iw);
    add('thighL',[Math.sin(t*1.0)*.06,0,0],iw);add('thighR',[Math.sin(t*1.0+1.5)*.06,0,0],iw)},
  look(C,add){const l=C.look;add('chest',[l.y*.35,l.x*.55,0],1);add('shoulderL',[0,0,l.x*.08],1);add('shoulderR',[0,0,l.x*.08],1)},
  flinch(C,f,add){add('chest',[-f*.3,0,f*.06],1);add('shoulderL',[f*.25,0,-f*.15],1);add('shoulderR',[f*.25,0,f*.15],1);add('fingL',[-f*.4,0,0],1);add('fingR',[-f*.4,0,0],1)},
  trem:['chest','shoulderL','shoulderR','forearmL','forearmR','handL','handR']};

/* ---------------- attacks ---------------- */
const AT={};
/* 1 · ANNIHILATION SPHERE — both palms come together, a crimson sphere swells between them, then the
   titan shoves it at the ship; it bursts into burning fragments when it hits the ship's level. */
AT.sphere={kind:'target',cd:6,start(B){B.an.play('sphere',{speed:B.spd});let t=0,orb=null,sz=0,fired=false,snd=0;X.servo(B.e.x);
  return {update(dt){t+=dt*B.spd;const m=mid(B);B.U.uB.value=Math.min(3,t*1.6);
    if(t>=.9&&!orb&&!fired){orb=FX.orb(CR.core,1,CR.white);X.charge(1.5);snd=1}
    if(orb&&!fired){sz=clamp((t-.9)/1.5,0,1);orb.position.set(m.x,m.y,m.z+1.2);orb.scale.setScalar(.5+sz*2.6);FX.charge(m.x,m.y,m.z+1,CR.hot,3,3+sz*4,.32,.45);if(Math.random()<.4)E.embers(m.x,m.y,1)}
    if(orb&&!fired&&t>=1.85&&!this.tl){this.tl=1;const p=tgt(B);FX.teleLine(B.hz,m.x,m.y,Math.atan2(p.y-m.y,p.x-m.x),40,2.6,C.warn,.65,.45)}
    if(orb&&!fired&&t>=2.5){fired=true;FX.kill(orb);orb=null;const p=tgt(B),a=Math.atan2(p.y-m.y,p.x-m.x),ph=B.ph;X.blast(m.x);A().shake=Math.max(A().shake,1.6);
      B.lunge={x:-Math.cos(a)*1.4,y:-Math.sin(a)*1,t:.3};E.burst(m.x,m.y,2,30);FX.ring(B.hz,m.x,m.y,{r0:1,sp:20,max:7,w:1.4,c1:CR.white,c2:CR.core});
      const n=ph>=3?14:ph>=2?11:8;
      bolt(B,m.x,m.y,a,9+ph,{size:2.6,c:CR.core,c2:CR.white,life:2.6,onEnd:s=>{const off=Math.random()*TAU;X.blast(s.x);E.burst(s.x,s.y,3,30);FX.ring(B.hz,s.x,s.y,{r0:1,sp:16,max:6,w:1.2,c1:CR.white,c2:CR.hot});for(let i=0;i<n;i++)bolt(B,s.x,s.y,off+i/n*TAU,6.5,{size:.8,c:CR.hot})},
        onHit:s=>{for(let i=0;i<n;i++)bolt(B,s.x,s.y,i/n*TAU,6,{size:.7,c:CR.hot})}})}
    return t>=3.8},cancel(){if(orb)FX.kill(orb)}}}};

/* 2 · HAMMER BARRAGE — rapid alternating punches; each fist launches a short cone of force from the
   knuckles toward the ship. 3 / 5 / 7 punches by phase; the next fist always cocks before it lands. */
AT.barrage={kind:'target',cd:4.5,start(B){let i=0,t=0,stage=0,side='L';const N=B.ph>=3?7:B.ph>=2?5:3,beat=B.ph>=3?.55:.66;
  const go=()=>{side=i%2?'R':'L';B.an.play('cock'+side,{speed:B.spd});stage=1;t=0;X.servo(B.e.x)};go();
  return {update(dt){t+=dt*B.spd;const h=palm(B,side);
    if(stage===1){FX.charge(h.x,h.y,h.z+1,CR.hot,1,2.2,.25,.35);B.U.uB.value=2;if(t>=.42){stage=2;t=0;B.an.play('jab'+side,{speed:B.spd});const p=tgt(B);this.a=Math.atan2(p.y-h.y,p.x-h.x);FX.teleSector(B.hz,h.x,h.y,this.a,.3,22,.2,C.warn,CR.core)}}
    else if(stage===2&&t>=.14){stage=3;const a=this.a;X.punch(h.x);A().shake=Math.max(A().shake,1.1);B.lunge={x:Math.cos(a)*.9,y:Math.sin(a)*.4,t:.14};
      FX.ring(B.hz,h.x,h.y,{r0:1,sp:30,max:24,w:1.3,c1:CR.white,c2:CR.core,hurt:1.1,span:.3,ang:a});FX.flash(h.x,h.y,2,CR.hot,6,.2);for(let k=0;k<10;k++){const b=a+(Math.random()-.5)*.5,v=10+Math.random()*10;FX.p({x:h.x,y:h.y,z:1.5,vx:Math.cos(b)*v,vy:Math.sin(b)*v,c:k%2?CR.hot:CR.white,s:.45,s1:0,life:.45,drag:2})}}
    else if(stage===3&&t>=beat-.14){i++;if(i<N)go();else{stage=4;t=0;B.an.play('barrageEnd')}}
    else if(stage===4&&t>=.7)return true;return false}}}};

/* 3 · TITAN SHOCKWAVE — both fists rise overhead (the warning), then the titan smashes the void: two
   shockwave arcs roll out from its fists, each with a marked gap the ship can slip through. */
AT.slam={kind:'area',cd:7,start(B){B.an.play('slam',{speed:B.spd});let t=0,done=false,gap=0;X.servo(B.e.x);
  return {update(dt){t+=dt*B.spd;const L=palm(B,'L'),R=palm(B,'R');B.U.uB.value=Math.min(3.5,t*2.6);
    if(t<1.4){FX.charge(L.x,L.y,L.z+1,CR.hot,1,2.5,.3,.4);FX.charge(R.x,R.y,R.z+1,CR.hot,1,2.5,.3,.4)}
    if(t>=.75&&!this.tl){this.tl=1;const c=B.wp('chest');gap=-PI/2+(Math.random()-.5)*1.4;
      FX.teleSector(B.hz,c.x,c.y,-PI/2,1.25,26,.75,C.warn,CR.core);FX.teleSector(B.hz,c.x,c.y,gap,.24,26,.75,C.safe,C.safe);NB.UI.toast('Fly through the gap!',1.4)}
    if(t>=1.5&&!done){done=true;const c=B.wp('chest'),px=(L.x+R.x)/2,py=Math.min(L.y,R.y);X.blast(px);X.stomp();A().shake=2.4;A().slowT=Math.max(A().slowT,.12);FX.screenFlash(.2,.35,'#ff7a3c');
      B.lunge={x:0,y:-1.6,t:.18};E.burst(px,py,4,44);
      const arcs=[[-PI/2-1.25,gap-.26],[gap+.26,-PI/2+1.25]];
      for(const [a0,a1] of arcs){if(a1<=a0)continue;const ang=(a0+a1)/2,span=(a1-a0)/2;
        FX.ring(B.hz,c.x,c.y,{r0:2,sp:15+B.ph*2,max:38,w:2,c1:CR.white,c2:CR.core,hurt:1.2,span,ang});FX.ring(B.hz,c.x,c.y,{r0:-1,sp:15+B.ph*2,max:38,w:1,c1:CR.hot,c2:CR.blood,span,ang})}
      if(B.ph>=2)setTimeout(()=>{if(!B.alive())return;const g2=gap+(Math.random()<.5?-.5:.5);for(const [a0,a1] of [[-PI/2-1.25,g2-.26],[g2+.26,-PI/2+1.25]]){if(a1<=a0)continue;FX.ring(B.hz,c.x,c.y,{r0:2,sp:13,max:38,w:1.8,c1:CR.white,c2:CR.blood,hurt:1.1,span:(a1-a0)/2,ang:(a0+a1)/2})}},650)}
    return t>=2.8}}}};

/* 4 · METEOR SUMMONING — arms rise to the sky and drag cosmic debris into orbit above the arena; when
   the arms come down the meteors fall in marked columns, always leaving open lanes. */
AT.meteor={kind:'area',cd:9,start(B){B.an.play('meteor',{speed:B.spd});let t=0,cols=[],fired=false;X.rumble(2);
  return {update(dt){t+=dt*B.spd;const L=palm(B,'L'),R=palm(B,'R');B.U.uB.value=Math.min(3,t*1.4);B.U.uA.value=Math.max(B.U.uA.value,Math.min(2,t));
    if(t>.6&&t<2.2){for(const h of [L,R])FX.p({x:h.x,y:h.y,z:1.4,vx:(Math.random()-.5)*2,vy:8+Math.random()*6,c:Math.random()<.5?CR.hot:CR.ember,s:.5,s1:.1,life:.6});
      if(Math.random()<.5)FX.p({x:(Math.random()-.5)*2*A().XB,y:A().YT+1,z:1,mode:1,tx:(L.x+R.x)/2,ty:Math.max(L.y,R.y)+2,tz:1,c:CR.ember,s:.5,s1:.2,life:.9})}
    if(t>=1.0&&!cols.length){const XB=A().XB,lanes=B.ph>=3?7:B.ph>=2?6:5,w=2*XB/lanes,safe=new Set([Math.floor(Math.random()*lanes)]);if(B.ph<3)safe.add((Math.floor(Math.random()*lanes)+2)%lanes);
      for(let i=0;i<lanes;i++)if(!safe.has(i)){const x=-XB+w*(i+.5);cols.push(x);FX.teleLine(B.hz,x,A().YT+4,-PI/2,40,w*.8,C.warn,1.55,.35)}}
    if(t>=2.35&&!fired){fired=true;X.blast(0);A().shake=1.4;
      cols.forEach((x,i)=>{for(let k=0;k<2;k++)setTimeout(()=>{if(!B.alive())return;bolt(B,x+(Math.random()-.5)*1.2,A().YT+3+k*3,-PI/2,13+B.ph*1.5,{size:1.5,c:CR.core,c2:CR.ember})},i*70+k*380)})}
    return t>=3.6}}}};

/* 5 · DIVINE DEATH BEAM (phase II+) — the right arm rises, the open palm turns to the ship, energy pools
   in the palm while a warning line locks on; the beam fires from the palm and the arm visibly kicks
   back, then the titan drags it slowly after the ship. */
AT.beam={kind:'target',cd:7,ok:B=>B.ph>=2,start(B){B.an.play('beam',{speed:B.spd});let t=0,a=0,line=null,beam=null,snd=null;X.servo(B.e.x);
  return {update(dt){t+=dt*B.spd;const h=palm(B,'R'),p=tgt(B);B.U.uB.value=Math.min(4,t*2.4);
    if(t<1.5){FX.charge(h.x,h.y,h.z+1,CR.hot,2,4,.35,.4);a=Math.atan2(p.y-h.y,p.x-h.x)}
    if(t>=.6&&!line){line=FX.teleLine(B.hz,h.x,h.y,a,1,.6,C.warn,.95,.7);X.charge(.95);X.alarm()}
    if(line&&!beam){FX.aimBeam(line.m,h.x,h.y,a,NB.rayLen(h.x,h.y,a),.6)}
    if(t>=1.58&&!beam){beam=FX.beam(CR.core,3,3,CR.white);snd=X.beam();X.blast(h.x);A().shake=Math.max(A().shake,1.8);E.burst(h.x,h.y,2,20)}
    if(beam){const k=t-1.58,dur=1.4,fade=k>dur-.25?Math.max(0,(dur-k)/.25):1;a=turn(a,Math.atan2(p.y-h.y,p.x-h.x),dt*(B.ph>=3?.55:.35));const L=NB.rayLen(h.x,h.y,a);
      FX.aimBeam(beam,h.x,h.y,a,L,3*(.85+Math.random()*.2)*(fade*.6+.4));const U=beam.material.uniforms;U.uTime.value+=dt;U.uAlpha.value=Math.min(1,k*8)*fade;U.uHot.value=.35+.2*Math.sin(t*30);
      if(fade>.5){const ex=h.x+Math.cos(a)*L,ey=h.y+Math.sin(a)*L;NB.hitP(q=>segD(q.x,q.y,h.x,h.y,ex,ey)<1.05);E.embers(ex,ey,2)}
      if(k>=dur){FX.kill(beam);beam=null;snd&&snd.stop();snd=null;t=99}}
    return t>=3.6},cancel(){if(beam)FX.kill(beam);snd&&snd.stop()}}}};

/* ULTIMATE · SUPERNOVA (phase III) — the titan folds its arms into its chest and drinks in the light of
   the arena, then throws its whole body open: three crimson shells burst outward, each with clearly
   marked escape gaps that rotate between shells. */
AT.nova={kind:'area',cd:30,start(B){B.an.play('nova');let t=0,n=0;const base=Math.random()*TAU;X.rumble(3);NB.UI.toast('SUPERNOVA! Find the gaps!',2.2);B.e.inv=true;
  return {update(dt){t+=dt;const c=B.wp('chest');B.U.uA.value=Math.min(4,t*1.2);B.U.uD.value=Math.min(4,t*1.2);
    if(t<3.4){FX.swirl(c.x,c.y,CR.hot,3,14,3,.45,1.2);if(Math.random()<.3)E.embers(c.x,c.y,2,4);A().shake=Math.max(A().shake,.25+t*.12);NB.pull(c.x,c.y,30,1.4,dt)}
    if(t>=1.2&&!this.tl){this.tl=1;for(let k=0;k<3;k++){const g=base+k*TAU/3;FX.teleSector(B.hz,c.x,c.y,g,.3,30,2.2,C.safe,C.safe)}}
    if(t>=3.6&&n<3&&t>=3.6+n*.55){const off=base+n*.5,gaps=3;X.blast(c.x);A().shake=2.6;FX.screenFlash(n?.25:.6,.7,'#ff6a2a');if(!n){A().slowT=Math.max(A().slowT,.2);E.burst(c.x,c.y,6,70)}
      for(let k=0;k<gaps;k++){const a0=off+k*TAU/gaps+.32,a1=off+(k+1)*TAU/gaps-.32;FX.ring(B.hz,c.x,c.y,{r0:2,sp:16,max:44,w:2.2,c1:CR.white,c2:k%2?CR.core:CR.blood,hurt:1.3,span:(a1-a0)/2,ang:(a0+a1)/2})}n++}
    if(t>=5.6)B.e.inv=false;return t>=6.2},cancel(){B.e.inv=false}}}};

const PH={1:{n:'AWAKENING',pool:{sphere:1,barrage:1.1,slam:.9,meteor:.7},gap:1.35,spd:1.0},
          2:{n:'ASCENSION',pool:{sphere:1,barrage:1,slam:1,meteor:.8,beam:1.1},gap:1.05,spd:1.12,cdK:.85},
          3:{n:'COSMIC RAGE',pool:{sphere:1,barrage:1.2,slam:1,meteor:.8,beam:1},gap:.8,spd:1.25,cdK:.7}};
const AI={
  move(B,dt){const p=B.tgt,t=B.an.T;let tx,ty,k=B.ph>=3?1.9:1.5;
    tx=clamp((p?p.x*.55:0)+Math.sin(t*.31)*4*(B.ph>=2?1.3:1),-9,9);ty=B.hy+Math.sin(t*.55)*.7;
    if(B.ph>=3&&Math.sin(t*.8)>.85)tx+=Math.sin(t*7)*1.5;NB.spring(B,tx,ty,k,dt);
    if(B.lunge){const L=B.lunge;if(L.T==null)L.T=L.t;const q=Math.min(dt,L.t)/L.T;B.e.x=clamp(B.e.x+L.x*q,-12,12);B.e.y+=L.y*q;L.t-=dt;if(L.t<=0)B.lunge=null}
    /* heavy steps: a thruster puff and a clank when it changes direction */
    const dir=Math.sign(B.vel.x);if(dir&&dir!==B.s.dir&&Math.abs(B.vel.x)>1.2){B.s.dir=dir;X.servo(B.e.x);const f=B.wp('thigh'+(dir>0?'L':'R'));E.embers(f.x,f.y-4,4,1.5)}},
  pose(B,dt){NB.lookAt(B);B.pitch=.03;B.bob=Math.sin(B.an.T*1.25)*.25;NB.place(B,dt);B.an.rage=Math.max(B.an.rage*.98,B.ph>=3?.6:0);
    B.U.uEmi.value=Math.max(B.U.uEmi.value-dt,1+.25*Math.sin(B.an.T*2)+(B.ph>=3?.6:0));
    if(B.ph>=2&&Math.random()<(B.ph>=3?.5:.2)){const c=B.wp('chest');E.embers(c.x+(Math.random()-.5)*6,c.y+(Math.random()-.5)*6,1,1)}},
  combo(B,k,o){if(k==='barrage'&&B.ph>=2&&Math.random()<.4)B.queue={k:'slam'};else if(k==='slam'&&B.ph>=3&&Math.random()<.4)B.queue={k:'sphere'}},
  weight(B,k,w){return w}};

const def={id:ID,n:NAME,pw:SUB,col:0xff3a14,eyes:2,model:'boss_golem',rigid:1,scale:11.5,hy:7.0,hr:3.1,hpMul:1.9,pts:15000,
  chest:new T.Vector3(0,.66,.03),chestBone:'chest',music:'b_golem',musicAt:5.3,uiGlow:'#ff3a14',env:1.4,transDur:2.6,ultimate:'nova',ultCd:30,
  cols:{a:0xff3a14,b:0xffa42a,c:0xff5a2a,d:0xffd36a,rim:0xff5a2a,rage:0xff1e3c,crack:0xffd36a,coat:0x1a0600,dis:0xff8a2a},
  voices:['intro','rage','die','hit0','hit1'],taunts:[['hit0','Pebbles!'],['hit1','I am the mountain.']],
  glowBase:{a:B=>.35+.2*Math.sin(B.an.T*1.7)+(B.ph>=2?.3:0),d:B=>1.2+(B.ph>=3?1.3:B.ph>=2?.6:0)},
  anim:ANIM,attacks:AT,phases:PH,ai:AI,sfx:{hurt:B=>{X.hurt();if(B&&!B.acts.length&&!B.trans&&!B.dying)B.an.play('stagger')}}};
def.setup=B=>{B.s.dir=0};
/* ENTRANCE — the arena darkens, a red warning sweeps the screen, the titan plunges out of deep space on
   four columns of thruster fire, lands on nothing with a shockwave, straightens and roars with its fists
   raised; its shoulder reactors ignite one after the other. */
def.intro=(B,dt)=>{const I=B.intro,t=(I.t+=dt),U=B.U,e=B.e;
  if(!I.f0){I.f0=1;FX.dark(.8,1.2);FX.tint(.45,'#2a0400');B.an.play('intro');X.alarm();X.rumble(3.2);NB.UI.toast('WARNING · MASSIVE ENERGY SIGNATURE',2.6)}
  const k=clamp(t/3.6,0,1),y=t<3.6?lerp(30,B.hy-1.2,1-Math.pow(1-k,2.2)):lerp(B.hy-1.2,B.hy,clamp((t-3.6)/1.2,0,1));e.x=0;e.y=y;
  B.holder.position.set(-B.CH.x,y-B.CH.y,-B.CH.z);B.holder.rotation.set(.05+(t<3.6?.15*(1-k):0),Math.sin(t*.6)*.05,0);
  if(t<3.7){for(const s of ['L','R']){const f=B.wp('thigh'+s);for(let i=0;i<3;i++)FX.p({x:f.x+(Math.random()-.5)*1.4,y:f.y-5.5,z:1,vx:(Math.random()-.5)*2,vy:-14-Math.random()*8,c:i?CR.hot:CR.white,s:.7,s1:0,life:.35})}A().shake=Math.max(A().shake,.3)}
  const at=(q,f)=>{if(t>=q&&!I['a'+q]){I['a'+q]=1;f()}};
  at(3.65,()=>{X.stomp();X.blast(0);A().shake=2.4;FX.screenFlash(.3,.5,'#ff7a3c');const c=B.wp('chest');FX.ring(B.hz,c.x,c.y-5,{sp:22,max:36,c1:C.white,c2:CR.core});E.burst(c.x,c.y-5,5,50)});
  U.uD.value=t>4.6?Math.min(3,(t-4.6)*3):0;U.uA.value=t>5.0?Math.min(1.4,(t-5.0)*2):0;
  at(5.3,()=>{X.roar(1.3);A().shake=2;FX.dark(.3,1);FX.tint(.2,'#2a0400');const c=B.wp('chest');FX.ring(B.hz,c.x,c.y,{sp:20,max:40,c1:C.white,c2:CR.core});
    NB.UI.show(NAME,SUB,'fire',3.4);setTimeout(()=>{if(B.intro)B.say('intro','I will grind you into dust.',3)},400)});
  return t>=9};
def.introSkip=B=>{B.intro.t=8.7;B.intro['a3.65']=B.intro['a5.3']=1;B.an.play('intro',{t:8.7});FX.dark(.3,3);FX.tint(.2,'#2a0400');NB.UI.show(NAME,SUB,'fire',2)};
/* PHASE CHANGES — II: the titan staggers, vents, roars and its armour seams ignite. III: it tears at the
   air, red lightning crawls over it and it stays visibly enraged (trembling, burning, faster). */
def.onPhase=(B,n)=>{B.an.play(n===2?'roar':'roar',{speed:n===3?1.2:1});X.roar(n===3?1.5:1.2);A().shake=2.2;A().slowT=Math.max(A().slowT,.4);FX.screenFlash(.4,.6,n===3?'#ff1e3c':'#ff7a3c');
  const c=B.wp('chest');for(let i=0;i<2;i++)FX.ring(B.hz,c.x,c.y,{r0:1-i*3,sp:24,max:40,c1:C.white,c2:i?CR.blood:CR.core,push:18});E.burst(c.x,c.y,6,60);
  NB.UI.show(n===2?'PHASE II':'PHASE III',PH[n].n,'fire',2.4);setTimeout(()=>{if(B.alive())B.say('rage',n===2?'You only make me stronger.':'NOW YOU BURN!',3)},500);FX.dark(n===3?.45:.3,1);FX.tint(n===3?.35:.22,'#3a0400')};
def.phaseStep=(B,tr,dt)=>{const k=tr.t/tr.dur;B.U.uA.value=3*Math.sin(k*PI);B.U.uD.value=3*Math.sin(k*PI);B.U.uEmi.value=1+Math.sin(k*PI);B.U.uRim.value=1.4*Math.sin(k*PI);
  if(tr.n===3){B.an.rage=Math.min(.7,k);B.U.uRage.value=Math.min(1,k*1.5)}if(Math.random()<.5){const c=B.wp('chest');E.embers(c.x,c.y,3,6)}};
/* DESTRUCTION — power fails in stages: it staggers, claws at the air with both hands trying to hold the
   reactor in, glowing cracks spread across the armour, its arms go limp, the chest overloads and the
   whole titan disintegrates in a crimson explosion. */
def.deathStart=B=>{X.roar(1.4);A().slowT=Math.max(A().slowT,.6);A().shake=2.2;FX.dark(.5,1);B.an.play('death',{hold:true});setTimeout(()=>B.say('die','Crumbling... to ash...',3),500)};
def.death=(B,dt)=>{const D=B.dying,t=(D.t+=dt),U=B.U;B.vel.x=B.vel.y=0;const c=B.wp('chest');
  U.uCrack.value=t<.8?0:Math.min(1,(t-.8)*.4);U.uEmi.value=t<4.6?1+Math.min(2.5,t*.5):Math.max(0,3.5-(t-4.6)*3);U.uA.value=t<4.6?1+t*.6:0;U.uD.value=t<4.6?(Math.random()<.2?0:1.5+t*.5):0;
  if(t<4.6){B.an.rage=Math.min(1,.3+t*.2);D.cr=(D.cr||0)-dt;if(D.cr<=0){D.cr=.1+Math.random()*.25;const s=Math.random()<.5?'L':'R',h=palm(B,s);FX.spark(h.x,h.y,CR.hot,10,9);E.embers(c.x+(Math.random()-.5)*5,c.y+(Math.random()-.5)*6,4);X.punch(h.x);A().shake=Math.max(A().shake,.7)}
    B.roll=Math.sin(t*17)*.03*t;B.pitch=.03+t*.02}
  if(t>=3.4&&!D.fall){D.fall=1;X.rumble(1.5)}
  if(t>=3.4&&t<4.6)B.e.y-=dt*1.5;
  if(t>=4.6&&!D.boom){D.boom=1;FX.screenFlash(1,1.3,'#ffd0b0');X.blast(c.x);X.blast(c.x);A().shake=3;A().slowT=Math.max(A().slowT,.8);
    for(let i=0;i<3;i++)FX.ring(B.hz,c.x,c.y,{r0:1-i*3,sp:22,max:48,c1:C.white,c2:[CR.core,CR.hot,CR.blood][i]});
    const names=Object.keys(B.an.bones);for(let i=0;i<(A().LOW()?380:850);i++){const p=B.wp(names[Math.floor(Math.random()*names.length)]),a=Math.random()*TAU,v=2+Math.random()*11;
      FX.p({x:p.x+(Math.random()-.5),y:p.y+(Math.random()-.5),z:p.z+1,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c:[CR.core,CR.hot,CR.ember,C.white][i%4],s:.3+Math.random()*.6,s1:0,life:1.2+Math.random()*1.8,drag:1,g:-.6})}}
  if(D.boom){U.uDis.value=Math.min(1,(t-4.6)/1.1);if(t>5.8)B.holder.visible=false}
  if(t>=5.3&&!D.w){D.w=1;FX.dark(0,.6);FX.tint(0);NB.UI.show(NAME+'\nHAS FALLEN','LEVEL 55 COMPLETED','fire',7,'THE FORGE GOES COLD');X.victory()}
  return t>=8.4};
def.cleanup=B=>{};
NB.register(def);
})(window.NB=window.NB||{});
