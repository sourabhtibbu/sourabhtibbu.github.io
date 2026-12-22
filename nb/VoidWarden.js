/* LEVEL 85 · THE VOID WARDEN — THE VOID MANIPULATOR (replaces the Black Hole Warden).
   Model: "Alien Robot Draft" by OniRise (Sketchfab, CC-BY-4.0), re-rigged into rigid parts: chest, head,
   chest tendrils, shoulders, forearms, hands, four separate claws per hand, thighs and shins.
   Personality: calm, precise, strategic. It fights with gestures, never with brute force:
   Celestial Barrage (arms spread, orbs, thrust) · Gravitational Crush (open claw slowly clenched)
   · Void Slash (arm swept across the body) · Dimensional Rifts (portals) · Dimensional Shield (arms crossed,
   then flung open) · Finger of Destruction (one claw points, phase II+) · Event Horizon (ultimate). */
(function(NB){
'use strict';
const FX=NB.FX,C=FX.C,S=NB.Snd,T=THREE,PI=Math.PI,TAU=PI*2;const {clamp,lerp,segD,angD}=NB.U;const A=()=>NB.A;
const ID='warden',NAME='THE VOID WARDEN',SUB='THE VOID MANIPULATOR';
const VC={void:new T.Color(0xa040ff),deep:new T.Color(0x5a18ff),cyan:new T.Color(0x7fe4ff),pink:new T.Color(0xff4fd8),white:new T.Color(0xf2ecff),black:new T.Color(0x12002a)};
const tgt=B=>B.target()||{x:0,y:-6};
function turn(a,b,max){let d=b-a;while(d>PI)d-=TAU;while(d<-PI)d+=TAU;return a+clamp(d,-max,max)}
const V=(x,y,z)=>new T.Vector3(x,y,z);
const PALM={L:V(0,-.045,.012),R:V(0,-.045,.012)},CTIP=V(0,-.055,0);
const palm=(B,s)=>B.an.at('hand'+s,PALM[s],B.ring[B.ri=(B.ri+1)%64]);
const clawTip=(B,n)=>B.an.at(n,CTIP,B.ring[B.ri=(B.ri+1)%64]);
const mid=B=>{const a=palm(B,'L'),b=palm(B,'R');return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2}};

/* ---------------- sound ---------------- */
const X={};
X.hum=(d=1.5)=>{S.osc('sine',55,52,d,.1,{a:.3,rev:.8,trem:3});S.osc('triangle',110,108,d,.04,{a:.4,rev:.9,trem:5})};
X.chime=(x)=>{if(!S.gate('vwch',.05))return;const f=900+Math.random()*700;S.osc('sine',f,f*1.5,.25,.04,{pan:S.pan(x||0),rev:.7})};
X.charge=(d=1)=>{S.osc('sine',110,660,d,.07,{a:d*.8,curve:'lin',rev:.6});S.osc('triangle',440,1760,d,.03,{a:d*.7,trem:18});S.noise(d,.16,{f0:3000,f1:8000,q:4,swell:.8,rev:.6})};
X.launch=(x)=>{if(!S.gate('vwla',.07))return;S.osc('sawtooth',700,120,.3,.05,{lp:2400,pan:S.pan(x||0)});S.noise(.25,.25,{f0:4000,f1:800,pan:S.pan(x||0)})};
X.slash=(x)=>{const p=S.pan(x||0);S.noise(.55,.55,{f0:5000,f1:400,q:1.6,pan:p});S.osc('sawtooth',1600,200,.45,.06,{lp:5000,pan:p})};
X.implode=(x)=>{const p=S.pan(x||0);S.osc('sine',40,220,.5,.2,{pan:p});S.samp('boom',.9,.45,{pan:p,rev:.7});S.noise(.6,.5,{f0:200,f1:4000,pan:p})};
X.gravity=()=>S.held([S.sus('sine',48,.14,{lfo:3,lfoD:6}),S.susN(.14,{f:300,q:1.5,lfo:2,lfoD:150})],.4);
X.beam=()=>S.held([S.sus('sawtooth',220,.06,{lp:3000,lfo:16,lfoD:500}),S.sus('sine',440,.08),S.susN(.18,{f:5000,q:2,lfo:20,lfoD:2000})],.2);
X.shield=()=>{S.samp('shield',.8,.7,{rev:.7});S.osc('sine',180,720,.7,.08,{rev:.8})};
X.shieldHit=(x)=>{if(!S.gate('vwsh',.06))return;S.osc('sine',1600+Math.random()*400,1000,.1,.04,{pan:S.pan(x)})};
X.portal=(x)=>{const p=S.pan(x||0);S.osc('sine',90,360,.8,.08,{pan:p,rev:.8,trem:9});S.noise(.8,.2,{f0:600,f1:2600,q:3,pan:p,swell:.6})};
X.blink=()=>{S.osc('sine',2400,300,.25,.05,{rev:.6});S.noise(.2,.2,{type:'highpass',f0:5000})};
X.hurt=()=>{if(!S.gate('vwhu',.5))return;S.osc('triangle',600,240,.3,.06,{rev:.5})};
X.victory=()=>{[293.7,349.2,440,587.3].forEach((f,i)=>S.osc('sine',f,f,1.8,.05,{dl:i*.14,rev:.9}))};

/* ---------------- effects ---------------- */
const E={};
E.burst=(x,y,R=4,n=24,c1=VC.void,c2=VC.cyan)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU,v=R*(1.5+Math.random()*2);FX.p({x,y,z:1.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c:i%3?c1:c2,s:.5,s1:0,life:.55,drag:3})}FX.flash(x,y,2,c1,R*2,.32);FX.flash(x,y,2,C.white,R*.7,.16)};
E.motes=(x,y,R=4,n=10,c=VC.cyan)=>{for(let i=0;i<n;i++){const a=Math.random()*TAU;FX.p({x:x+Math.cos(a)*R,y:y+Math.sin(a)*R,z:1.5,mode:1,tx:x,ty:y,tz:1.5,c,s:.4,s1:.1,life:.45})}};
/* a portal: two counter-rotating rings and a dark core */
E.portal=(R=2.2,c=VC.void,back)=>{const g=new T.Group(),mk=(r0,r1,col,op,seg)=>{const m=new T.Mesh(new T.RingGeometry(r0,r1,seg||48),new T.MeshBasicMaterial({color:col,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,side:T.DoubleSide}));m.renderOrder=32;g.add(m);return m};
  const a=mk(R*.82,R,c,.9),b=mk(R*.55,R*.62,VC.cyan,.8,6),core=new T.Mesh(new T.CircleGeometry(R*.8,40),new T.MeshBasicMaterial({color:0x05000c,transparent:true,opacity:.85,depthWrite:false,depthTest:false}));core.renderOrder=31;g.add(core);
  const gl=FX.light(c,R*3.4);FX.root().remove(gl);g.add(gl);g.userData={a,b,core,gl};if(back)g.traverse(o=>{if(o.material){o.material.depthTest=true;o.renderOrder=1}});FX.add(g);return g};
E.spinPortal=(g,dt,k=1)=>{const u=g.userData;u.a.rotation.z+=dt*1.8;u.b.rotation.z-=dt*3;g.scale.setScalar(Math.max(.001,k));u.a.material.opacity=.9*Math.min(1,k);u.b.material.opacity=.8*Math.min(1,k);u.core.material.opacity=.85*Math.min(1,k)};
function orb(B,x,y,o={}){const size=o.size||1,m=FX.orb(o.c||VC.void,size,o.c2||VC.cyan);m.position.set(x,y,2);
  const h={x,y,t:0,vx:0,vy:0,held:true,u(dt){this.t+=dt;if(this.held&&this.follow){const f=this.follow();this.x=f.x;this.y=f.y}else{if(this.home&&this.t<12){const p=tgt(B),a=Math.atan2(this.vy,this.vx),b=Math.atan2(p.y-this.y,p.x-this.x),sp=Math.hypot(this.vx,this.vy),na=turn(a,b,dt*this.home);this.vx=Math.cos(na)*sp;this.vy=Math.sin(na)*sp}
      if(this.spin&&this.t<12){const a=Math.atan2(this.vy,this.vx)+this.spin*dt,sp=Math.hypot(this.vx,this.vy);this.vx=Math.cos(a)*sp;this.vy=Math.sin(a)*sp}this.x+=this.vx*dt;this.y+=this.vy*dt;
      if(Math.random()<.5)FX.p({x:this.x,y:this.y,z:1.8,vx:-this.vx*.15,vy:-this.vy*.15,c:o.c||VC.void,s:.38*size,s1:0,life:.3})}
    m.position.set(this.x,this.y,2);m.scale.setScalar(Math.min(1,this.t*3)*(1+.12*Math.sin(this.t*16)));
    if(this.t>.25&&NB.hitP(p=>Math.hypot(p.x-this.x,p.y-this.y)<.6*size+.28)){E.burst(this.x,this.y,1.2,10);return false}
    if(this.dead)return false;return this.held||!(this.y<A().YB-3||Math.abs(this.x)>A().shotBounds.side||this.y>A().shotBounds.top)},
    launch(a,sp){this.held=false;this.vx=Math.cos(a)*sp;this.vy=Math.sin(a)*sp},kill(){FX.kill(m)}};B.hz.push(h);return h}

/* ---------------- animation ---------------- */
/* claws: each claw curls toward its own hand's centre; grip -0.6 (splayed) … 1.4 (clenched fist) */
const PO={
  base:{'shoulder*':[0,0,-.08],'forearm*':[-.12,0,0],'thigh*':[-.15,0,0],'shin*':[.25,0,0],chest:[0,0,0],head:[.05,0,0]},
  spread:{'shoulder*':[-.35,0,-1.45],'forearm*':[-.2,0,-.25],'hand*':[-.6,0,0],chest:[-.18,0,0],head:[-.15,0,0],tend:[-.4,0,0]},
  thrust:{'shoulder*':[-1.35,0,-.35],'forearm*':[-.15,0,0],'hand*':[-1.0,0,0],chest:[.25,0,0],head:[.1,0,0],tend:[.4,0,0]},
  reachL:{shoulderL:[-1.4,0,-.25],forearmL:[-.1,0,0],handL:[-1.2,0,0],shoulderR:[-.15,0,.35],forearmR:[-.9,0,0],chest:[.05,-.35,0],head:[.1,-.2,0]},
  slashWind:{shoulderR:[-.5,0,-1.0],forearmR:[-1.5,0,0],handR:[0,0,.6],chest:[-.1,.55,0],head:[0,.3,0],shoulderL:[0,0,-.6]},
  slashSwing:{shoulderR:[-.7,0,1.55],forearmR:[-.25,0,0],handR:[0,0,-.4],chest:[.1,-.55,0],head:[0,-.25,0],shoulderL:[-.3,0,-.2]},
  slashWindL:{shoulderL:[-.5,0,1.0],forearmL:[-1.5,0,0],handL:[0,0,-.6],chest:[-.1,-.55,0],head:[0,-.3,0],shoulderR:[0,0,.6]},
  slashSwingL:{shoulderL:[-.7,0,-1.55],forearmL:[-.25,0,0],handL:[0,0,.4],chest:[.1,.55,0],head:[0,.25,0],shoulderR:[-.3,0,.2]},
  conduct:{shoulderL:[-.9,0,-.7],shoulderR:[-.6,0,1.1],forearmL:[-.8,0,0],forearmR:[-1.1,0,0],handL:[-.5,0,.4],handR:[-.7,0,-.5],chest:[-.12,.15,0],head:[-.12,0,0],tend:[-.6,0,0]},
  cross:{shoulderL:[-1.1,0,.55],shoulderR:[-1.1,0,-.55],forearmL:[-1.3,0,.9],forearmR:[-1.3,0,-.9],handL:[0,0,.4],handR:[0,0,-.4],chest:[.18,0,0],head:[.3,0,0],tend:[.5,0,0]},
  fling:{'shoulder*':[.2,0,-1.7],'forearm*':[0,0,-.3],'hand*':[-.4,0,0],chest:[-.4,0,0],head:[-.35,0,0],tend:[-.7,0,0],'thigh*':[.2,0,-.15]},
  point:{shoulderR:[-1.55,0,.15],forearmR:[-.05,0,0],handR:[-1.25,0,0],chest:[-.05,.3,0],head:[.05,.2,0],shoulderL:[-.1,0,-.45],forearmL:[-.7,0,0]},
  pointKick:{shoulderR:[-1.2,0,.45],forearmR:[-.45,0,0],handR:[-.9,0,0],chest:[-.3,.5,0],head:[-.2,.3,0],shoulderL:[0,0,-.7]},
  invoke:{shoulderL:[-.2,0,-2.6],shoulderR:[-.2,0,2.6],forearmL:[-.2,0,-.25],forearmR:[-.2,0,.25],'hand*':[-.4,0,0],chest:[-.4,0,0],head:[-.45,0,0],tend:[-.9,0,0],'thigh*':[.25,0,0],'shin*':[.5,0,0]},
  bow:{'shoulder*':[-.4,0,-.5],'forearm*':[-.9,0,0],chest:[.35,0,0],head:[.35,0,0],tend:[.5,0,0]},
  stagger:{chest:[-.35,-.2,-.1],head:[-.3,0,.1],'shoulder*':[.35,0,-.55],'forearm*':[-.1,0,0],tend:[-.5,0,0]},
  convulse:{chest:[-.5,.2,.1],head:[-.55,.25,0],shoulderL:[-1.2,0,-1.2],shoulderR:[-.8,0,1.5],forearmL:[-.9,0,0],forearmR:[-1.3,0,0],tend:[-1.0,0,0]},
  fold:{chest:[.6,0,0],head:[.6,0,0],shoulderL:[-1.0,0,.6],shoulderR:[-1.0,0,-.6],forearmL:[-1.7,0,.6],forearmR:[-1.7,0,-.6],tend:[.8,0,0],'thigh*':[-.9,0,0],'shin*':[1.2,0,0]},
  emerge:{'shoulder*':[.3,0,-.3],'forearm*':[-.9,0,0],chest:[.45,0,0],head:[.5,0,0],'thigh*':[-.5,0,0],'shin*':[.9,0,0],tend:[.7,0,0]},
};
for(const k in PO)PO[k]=NB.Anim.mirrorPose(PO[k]);
const CL={
  intro:{d:9.5,k:[[0,'emerge'],[3.0,'emerge'],[4.2,'spread'],[6.0,'spread'],[6.6,'invoke'],[8.2,'invoke'],[9.5,null]]},
  barrage:{d:3.4,k:[[0,null],[.5,'spread'],[1.9,'spread'],[2.05,'thrust'],[2.7,'thrust',.7],[3.4,null]]},
  crush:{d:3.8,k:[[0,null],[.5,'reachL'],[3.2,'reachL'],[3.8,null]]},
  slashR:{d:1.5,k:[[0,null],[.45,'slashWind'],[.6,'slashWind'],[.78,'slashSwing'],[1.1,'slashSwing',.7],[1.5,null]]},
  slashL:{d:1.5,k:[[0,null],[.45,'slashWindL'],[.6,'slashWindL'],[.78,'slashSwingL'],[1.1,'slashSwingL',.7],[1.5,null]]},
  portal:{d:4.4,k:[[0,null],[.6,'conduct'],[3.6,'conduct'],[4.4,null]]},
  shield:{d:5,k:[[0,null],[.4,'cross'],[4.0,'cross'],[4.2,'fling'],[4.7,'fling',.7],[5,null]]},
  finger:{d:3.2,k:[[0,null],[.5,'point'],[1.55,'point'],[1.7,'pointKick'],[2.0,'point',.85],[2.7,'point',.85],[3.2,null]]},
  horizon:{d:7.5,k:[[0,null],[.9,'invoke'],[5.4,'invoke'],[5.7,'fling'],[6.8,'fling'],[7.5,null]]},
  roar:{d:2.4,k:[[0,null],[.3,'fling'],[1.9,'fling'],[2.4,null]]},
  stagger:{d:1,k:[[0,null],[.12,'stagger'],[.55,'stagger'],[1,null]]},
  death:{d:9,k:[[0,'stagger'],[.5,'convulse'],[2.8,'convulse'],[3.6,'fold'],[9,'fold']]},
};
const ANIM={sided:['shoulder','forearm','hand','thigh','shin'],poses:PO,clips:CL,base:'base',
  idle(C,t,add,iw,dt){const br=Math.sin(t*.9);add('chest',[br*.03,Math.sin(t*.35)*.06,Math.sin(t*.5)*.02],iw);add('head',[Math.sin(t*.7)*.05,Math.sin(t*.4)*.12,0],iw);
    add('tend',[Math.sin(t*1.3)*.18,Math.sin(t*.8)*.15,0],1);
    add('shoulderL',[Math.sin(t*.9+.3)*.06,0,-br*.05],iw);add('shoulderR',[Math.sin(t*.9+1.9)*.06,0,br*.05],iw);
    add('forearmL',[Math.sin(t*1.1)*.1,0,0],iw);add('forearmR',[Math.sin(t*1.1+2)*.1,0,0],iw);
    add('handL',[Math.sin(t*1.3)*.15,Math.sin(t*.9)*.25,0],iw);add('handR',[Math.sin(t*1.3+1)*.15,-Math.sin(t*.9+1)*.25,0],iw);
    add('thighL',[Math.sin(t*.8)*.08,0,0],iw);add('thighR',[Math.sin(t*.8+1.6)*.08,0,0],iw);add('shinL',[Math.sin(t*.8-.6)*.1,0,0],iw);add('shinR',[Math.sin(t*.8+1)*.1,0,0],iw);
    /* claws: target grip eases in, plus a slow independent finger ripple */
    C.grip=C.grip==null?0:C.grip;const gT=C.gripT==null?.15:C.gripT;C.grip+=(gT-C.grip)*Math.min(1,(dt||.016)*6);
    if(C.claws)C.claws.forEach((c,i)=>{const g=C.grip+(C.gripT==null||Math.abs(C.gripT)<.5?Math.sin(t*1.6+i*1.3)*.18:0);add(c.n,[c.dz*g,0,-c.dx*g],1)})},
  look(C,add){const l=C.look;add('head',[l.y*.6,l.x*.95,0],1);add('chest',[0,l.x*.2,0],1)},
  flinch(C,f,add){add('chest',[-f*.25,0,0],1);add('head',[-f*.4,0,0],1);add('tend',[-f*.5,0,0],1);add('shoulderL',[f*.2,0,-f*.15],1);add('shoulderR',[f*.2,0,f*.15],1)},
  trem:['head','chest','tend','shoulderL','shoulderR','handL','handR']};
const grip=(B,v)=>{B.an.gripT=v};

/* ---------------- attacks ---------------- */
const AT={};
/* 1 · CELESTIAL BARRAGE — spreads both arms; orbs condense one by one in a halo between its open hands,
   then both hands snap forward and the orbs fly in a coordinated pattern (aimed fan / crossing pairs / spiral). */
AT.barrage={kind:'target',cd:5.5,start(B){B.an.play('barrage',{speed:B.spd});grip(B,-.6);let t=0,orbs=[],fired=false;const N=B.ph>=3?12:B.ph>=2?10:7;X.charge(1.8);
  return {update(dt){t+=dt*B.spd;B.U.uB.value=Math.min(3,t*1.5);const L=palm(B,'L'),R=palm(B,'R'),cx=(L.x+R.x)/2,cy=Math.max(L.y,R.y)+1.5;
    if(t>=.55&&orbs.length<N&&t>=.55+orbs.length*(1.3/N)){const i=orbs.length,o=orb(B,cx,cy,{size:.95});const ang=PI*(.08+.84*i/(N-1));o.follow=()=>{const L2=palm(B,'L'),R2=palm(B,'R'),cx2=(L2.x+R2.x)/2,cy2=Math.max(L2.y,R2.y)+.8,r=Math.max(3,Math.abs(R2.x-L2.x)/2);return {x:cx2+Math.cos(ang)*r,y:cy2+Math.sin(ang)*r*.55}};orbs.push(o);X.chime(cx);E.motes(cx,cy,2,4)}
    if(!fired&&t>=2.05){fired=true;grip(B,.2);X.launch(cx);A().shake=Math.max(A().shake,.9);const p=tgt(B),mode=B.ph>=3?2:B.ph>=2?1:0;
      orbs.forEach((o,i)=>{const a0=Math.atan2(p.y-o.y,p.x-o.x);if(mode===0){setTimeout(()=>o.launch(a0,9),i*90)}
        else if(mode===1){setTimeout(()=>o.launch(a0+(i%2?.22:-.22),10),Math.floor(i/2)*120)}
        else{o.spin=(i%2?1:-1)*.9;setTimeout(()=>o.launch(-PI/2+(i/N-.5)*2.4,8.5),i*60)}})}
    return t>=3.4},cancel(){orbs.forEach(o=>{if(o.held)o.dead=true});grip(B,.15)}}}};

/* 2 · GRAVITATIONAL CRUSH — the Warden extends one open claw toward the ship; a gravity well opens where
   the ship is and drags it in while the claw slowly closes. When the fist is shut the well implodes. */
AT.crush={kind:'target',cd:8,start(B){B.an.play('crush',{speed:B.spd});grip(B,-.6);let t=0,well=null,wx=0,wy=0,snd=null,done=false;
  return {update(dt){t+=dt*B.spd;const h=palm(B,'L');B.U.uB.value=Math.min(3,t*1.2);
    if(t>=.55&&!well){const p=tgt(B);wx=p.x;wy=p.y;well=E.portal(1.4,VC.deep);well.position.set(wx,wy,1.2);FX.teleDisc(B.hz,wx,wy,5,2.3,C.warn,VC.void,true);snd=X.gravity();NB.UI.toast('Gravity well! Fly out!',1.5)}
    if(well&&!done){const k=clamp((t-.55)/2.3,0,1);grip(B,-.6+k*2.0);E.spinPortal(well,dt*(1+k*4),1+k*.8);NB.pull(wx,wy,9,1.1+k*2.2,dt);FX.swirl(wx,wy,VC.void,2,6,3+k*4,.4,.8);
      if(Math.random()<.4)FX.p({x:h.x,y:h.y,z:1.5,mode:1,tx:wx,ty:wy,tz:1.2,c:VC.cyan,s:.35,s1:.1,life:.5});
      if(k>=1){done=true;X.implode(wx);A().shake=2;FX.screenFlash(.25,.35,'#b070ff');FX.kill(well);well=null;snd&&snd.stop();snd=null;E.burst(wx,wy,4,40);
        FX.ring(B.hz,wx,wy,{r0:5,sp:-6,max:6,w:1.6,c1:C.white,c2:VC.void,hurt:1});setTimeout(()=>{if(!B.alive())return;FX.ring(B.hz,wx,wy,{r0:.5,sp:18,max:14,w:1.4,c1:C.white,c2:VC.pink,hurt:1.1});
          const n=B.ph>=2?10:6;for(let i=0;i<n;i++){const o=orb(B,wx,wy,{size:.7,c:VC.pink});o.launch(i/n*TAU,6.5)}},260)}}
    if(done&&t>=3.4)grip(B,.15);return t>=3.8},cancel(){if(well)FX.kill(well);snd&&snd.stop();grip(B,.15)}}}};

/* 3 · VOID SLASH — the arm winds across the body and sweeps; a crescent of void energy leaves the claws
   and travels across the battlefield. Phase II answers with the other arm; phase III adds a third. */
function crescent(B,x,y,a,o={}){const span=o.span||.55;FX.ring(B.hz,x,y,{r0:1.5,sp:o.sp||17,max:42,w:2,c1:C.white,c2:o.c||VC.void,hurt:1.05,span,ang:a});FX.ring(B.hz,x,y,{r0:-.5,sp:o.sp||17,max:42,w:1,c1:VC.cyan,c2:VC.deep,span:span*.9,ang:a})}
AT.slash={kind:'target',cd:4.5,start(B){let t=0,n=0,side='R';const N=B.ph>=3?3:B.ph>=2?2:1;const go=()=>{side=n%2?'L':'R';B.an.play('slash'+side,{speed:B.spd*(B.ph>=3?1.2:1)});grip(B,-.3);t=0;this.fired=false};const self=this;go();
  return {update(dt){t+=dt*B.spd*(B.ph>=3?1.2:1);const h=palm(B,side);
    if(t<.6)FX.charge(h.x,h.y,h.z+1,VC.void,1,2.5,.3,.35);
    if(t>=.35&&!self.tl){self.tl=1;const p=tgt(B);self.a=Math.atan2(p.y-h.y,p.x-h.x);FX.teleSector(B.hz,h.x,h.y,self.a,.5,30,.42,C.warn,VC.void)}
    if(t>=.78&&!self.fired){self.fired=true;X.slash(h.x);A().shake=Math.max(A().shake,1);crescent(B,h.x,h.y,self.a,{sp:16+B.ph*2});for(let k=0;k<16;k++){const b=self.a+(Math.random()-.5)*1.1;FX.p({x:h.x,y:h.y,z:1.5,vx:Math.cos(b)*14,vy:Math.sin(b)*14,c:k%2?VC.void:VC.cyan,s:.4,s1:0,life:.4,drag:2})}}
    if(t>=1.15){n++;self.tl=0;if(n<N){go();return false}}return t>=1.5&&n>=N},cancel(){grip(B,.15)}}}};

/* 4 · DIMENSIONAL RIFTS — weaving both hands like a conductor, the Warden tears two portals in space;
   each portal fires a marked volley at the ship while its chest tendrils writhe. */
AT.portal={kind:'area',cd:9,start(B){B.an.play('portal',{speed:B.spd});grip(B,-.2);let t=0,P=[];const n=B.ph>=2?2:2,shots=B.ph>=3?5:B.ph>=2?4:3;
  return {update(dt){t+=dt*B.spd;B.U.uB.value=Math.min(2.5,t*1.4);B.U.uC.value=Math.min(2,t);
    if(t>=.7&&!P.length){const XB=A().XB;for(let i=0;i<n;i++){const s=i?1:-1,x=s*(XB*.55+Math.random()*XB*.25),y=A().YT*.25+Math.random()*4,g=E.portal(2,VC.void);g.position.set(x,y,1.2);P.push({g,x,y,k:0,f:0,nx:1.2+i*.35});X.portal(x)}}
    for(const q of P){q.k=Math.min(1,q.k+dt*2.5);E.spinPortal(q.g,dt,t<3.8?q.k:Math.max(0,1-(t-3.8)*3));
      if(t>=q.nx&&q.f<shots&&t<3.7){q.f++;q.nx=t+.48;const p=tgt(B),a=Math.atan2(p.y-q.y,p.x-q.x);FX.teleLine(B.hz,q.x,q.y,a,30,1,C.warn,.3,.35);setTimeout(()=>{if(!B.alive())return;const o=orb(B,q.x,q.y,{size:.8,c:VC.cyan,c2:C.white});o.launch(a,11);X.launch(q.x)},300)}}
    if(t>=4.2)P.forEach(q=>FX.kill(q.g)),P=[];return t>=4.4},cancel(){P.forEach(q=>FX.kill(q.g));grip(B,.15)}}}};

/* 5 · DIMENSIONAL SHIELD — arms cross over the chest and a violet shell swallows the pilot's fire; then
   the arms are flung open and the stored energy goes out as a radial shockwave (with gaps to dodge). */
AT.shield={kind:'defend',cd:15,start(B){B.an.play('shield');grip(B,1);let t=0,sh=null,hp=B.e.max*(B.ph>=3?.05:.04),cap=hp,hitF=0,done=false;X.shield();
  return {update(dt){t+=dt;const c=B.wp('chest');
    if(!sh&&t>=.4){sh=FX.sphere(VC.void,1,0);B.absorb=d=>{if(hp<=0)return 0;const k=Math.min(d,hp);hp-=k;hitF=1;X.shieldHit(B.e.x);return k};NB.UI.toast('Shield up: break it or dodge the blast!',1.8)}
    if(sh){const U=sh.material.uniforms;hitF=Math.max(0,hitF-dt*5);U.uT.value=t;U.uHP.value=hp/cap;U.uHit.value=hitF;U.uA.value=done?Math.max(0,1-(t-4.2)*3):.85;sh.position.set(c.x,c.y,1.5);sh.scale.setScalar(6.2*(done?1+(t-4.2)*3:Math.min(1,(t-.4)*3)));B.U.uA.value=1.5+hitF}
    if(!done&&(t>=4.2||hp<=0)){done=true;B.absorb=null;const broken=hp<=0;grip(B,-.6);X.implode(c.x);A().shake=2;FX.screenFlash(.25,.4,'#c090ff');
      if(broken){A().say(c.x,c.y-5,'SHIELD BROKEN!','#d6b8ff',24);B.vuln=2.4;B.an.hit(1.3);FX.ring(B.hz,c.x,c.y,{r0:3,sp:26,max:26,w:1.8,c1:C.white,c2:VC.void,push:26})}
      else{const off=Math.random()*TAU,g=B.ph>=3?3:4;for(let k=0;k<g;k++){const a0=off+k*TAU/g+.3,a1=off+(k+1)*TAU/g-.3;FX.ring(B.hz,c.x,c.y,{r0:3,sp:17,max:40,w:2,c1:C.white,c2:VC.void,hurt:1.2,push:12,span:(a1-a0)/2,ang:(a0+a1)/2})}}
      if(B.an.clipName==='shield'&&B.an.ct<4.2)B.an.ct=4.2;if(sh){setTimeout(()=>FX.kill(sh),400)}}
    return done&&t>=5},cancel(){if(sh)FX.kill(sh);B.absorb=null;grip(B,.15)}}}};

/* 6 · FINGER OF DESTRUCTION (phase II+) — slowly points one claw at the ship (the other claws fold away),
   a reticle hunts and locks, and a needle-thin beam fires from that claw tip with a sharp arm kick. */
AT.finger={kind:'target',cd:7,ok:B=>B.ph>=2,start(B){B.an.play('finger',{speed:B.spd});grip(B,1.3);let t=0,ret=null,lock=null,beam=null,snd=null,a=0;const cn=B.s.pointer;
  return {update(dt){t+=dt*B.spd;const h=clawTip(B,cn);B.U.uB.value=Math.min(3.5,t*2.5);if(t<1.6)FX.charge(h.x,h.y,h.z+1,VC.pink,1,2.4,.3,.3);
    if(t>=.4&&!ret){ret=E.portal(1.1,VC.pink);ret.userData.core.visible=false;const p=tgt(B);ret.position.set(p.x,p.y,1.4);X.charge(1.1)}
    if(ret&&!lock){const p=tgt(B);ret.position.x+=(p.x-ret.position.x)*Math.min(1,dt*8);ret.position.y+=(p.y-ret.position.y)*Math.min(1,dt*8);E.spinPortal(ret,dt*2,1);if(t>=1.35){lock={x:ret.position.x,y:ret.position.y};X.chime(lock.x);ret.userData.a.material.color.copy(C.warn)}}
    if(lock&&!beam&&t>=1.62){a=Math.atan2(lock.y-h.y,lock.x-h.x);beam=FX.beam(VC.pink,1.25,3,C.white);snd=X.beam();A().shake=Math.max(A().shake,1.3);E.burst(h.x,h.y,1.5,14,VC.pink,C.white);if(ret){FX.kill(ret);ret=null}}
    if(beam){const k=t-1.62,dur=.9,fade=k>dur-.2?Math.max(0,(dur-k)/.2):1;const L=NB.rayLen(h.x,h.y,a);FX.aimBeam(beam,h.x,h.y,a,L,1.25*(fade*.6+.4));const U=beam.material.uniforms;U.uTime.value+=dt;U.uAlpha.value=Math.min(1,k*10)*fade;U.uHot.value=.6;
      if(fade>.5)NB.hitP(q=>segD(q.x,q.y,h.x,h.y,h.x+Math.cos(a)*L,h.y+Math.sin(a)*L)<.55);if(k>=dur){FX.kill(beam);beam=null;snd&&snd.stop();snd=null;t=Math.max(t,2.7)}}
    if(t>=2.7)grip(B,.15);return t>=3.2},cancel(){if(beam)FX.kill(beam);if(ret)FX.kill(ret);snd&&snd.stop();grip(B,.15)}}}};

/* ULTIMATE · EVENT HORIZON (phase III) — both arms rise and a black hole opens over its head, dragging the
   ship in while two spiral arms of void orbs wheel outward; then the Warden flings its arms down and
   the singularity collapses into a ring with four marked gaps. */
AT.horizon={kind:'area',cd:30,start(B){B.an.play('horizon');grip(B,-.6);let t=0,bh=null,snd=null,sp=0,done=false;NB.UI.toast('EVENT HORIZON! Resist the pull!',2.2);
  return {update(dt){t+=dt;const L=palm(B,'L'),R=palm(B,'R'),cx=(L.x+R.x)/2,cy=Math.max(L.y,R.y)+3;B.U.uB.value=Math.min(4,t);B.U.uD.value=Math.min(4,t);
    if(t>=.8&&!bh){bh=E.portal(3,VC.deep);snd=X.gravity();X.hum(4)}
    if(bh&&!done){const k=clamp((t-.8)/1.2,0,1);bh.position.set(cx,cy,1.2);E.spinPortal(bh,dt*3,k*1.3);NB.pull(cx,cy,40,1.0+k,dt);FX.swirl(cx,cy,VC.void,3,10,4,.45,1);
      if(t>=1.6&&t<5.2){sp-=dt;if(sp<=0){sp=.16;for(const s of [0,PI]){const a=t*1.6+s,o=orb(B,cx,cy,{size:.75,c:s?VC.pink:VC.void});o.launch(a,7.5);o.spin=.35}X.chime(cx)}}
      if(t>=5.7){done=true;snd&&snd.stop();snd=null;X.implode(cx);A().shake=2.6;FX.screenFlash(.5,.6,'#b070ff');E.burst(cx,cy,6,70);FX.kill(bh);bh=null;
        const off=Math.random()*TAU;for(let k2=0;k2<4;k2++){const a0=off+k2*TAU/4+.33,a1=off+(k2+1)*TAU/4-.33;FX.ring(B.hz,cx,cy,{r0:1,sp:15,max:44,w:2.2,c1:C.white,c2:VC.void,hurt:1.25,span:(a1-a0)/2,ang:(a0+a1)/2})}}}
    if(t>=3.6&&!this.tl){this.tl=1;const off=0;}
    return t>=7.5},cancel(){if(bh)FX.kill(bh);snd&&snd.stop();grip(B,.15)}}}};

const PH={1:{n:'AWAKENING',pool:{barrage:1,crush:.9,slash:1.1,portal:.8,shield:.4},gap:1.4,spd:1.0},
          2:{n:'ASCENSION',pool:{barrage:1,crush:1,slash:1,portal:.9,shield:.5,finger:1.1},gap:1.1,spd:1.1,cdK:.85},
          3:{n:'COSMIC RAGE',pool:{barrage:1.1,crush:1,slash:1.1,portal:.9,shield:.4,finger:1},gap:.85,spd:1.2,cdK:.7}};
const AI={
  move(B,dt){const p=B.tgt,t=B.an.T;let tx=clamp((p?-p.x*.25:0)+Math.sin(t*.21)*6,-9,9),ty=B.hy+Math.sin(t*.4)*.8;
    /* dimensional step: when idle it sometimes fades out and reappears on the other side */
    const s=B.s;if(s.blink){s.blink.t+=dt;const k=s.blink.t;B.U.uDis.value=k<.35?k/.35:Math.max(0,1-(k-.55)/.35);if(k>=.45&&!s.blink.jumped){s.blink.jumped=1;B.e.x=s.blink.x;B.vel.x=0;E.burst(B.e.x,B.e.y,3,24);X.blink()}if(k>=.9){s.blink=null;B.U.uDis.value=0}else return}
    if(!B.acts.length&&!B.trans&&B.e.entered&&(s.bt=(s.bt??7)-dt)<=0){s.bt=7+Math.random()*5;const nx=clamp(-B.e.x+(Math.random()-.5)*4,-9,9);s.blink={t:0,x:nx};E.burst(B.e.x,B.e.y,3,24);X.blink();return}
    NB.spring(B,tx,ty,B.ph>=3?1.5:1.2,dt)},
  pose(B,dt){NB.lookAt(B);B.pitch=.02;B.bob=Math.sin(B.an.T*.9)*.35;NB.place(B,dt);B.an.rage=Math.max(B.an.rage*.98,B.ph>=3?.35:0);
    B.U.uEmi.value=Math.max(B.U.uEmi.value-dt,1+.3*Math.sin(B.an.T*1.4)+(B.ph>=3?.6:0));B.U.uC.value=Math.max(B.U.uC.value,.3+.25*Math.sin(B.an.T*2.2));
    if(Math.random()<(B.ph>=3?.45:.18)){const n=Math.random()<.5?'handL':'handR',h=B.wp(n);FX.p({x:h.x+(Math.random()-.5),y:h.y+(Math.random()-.5),z:1.5,vx:0,vy:1.5,c:Math.random()<.5?VC.void:VC.cyan,s:.35,s1:0,life:.6})}},
  combo(B,k,o){if(k==='crush'&&B.ph>=2&&Math.random()<.45)B.queue={k:'slash'};else if(k==='portal'&&B.ph>=3&&Math.random()<.4)B.queue={k:'barrage'}},
  weight(B,k,w){if(k==='shield'&&B.e.hp/B.e.max>.95)return 0;return w}};

const def={id:ID,n:NAME,pw:SUB,col:0xa040ff,eyes:1,model:'boss_warden',rigid:1,scale:12,hy:6.8,hr:2.9,hpMul:2.3,pts:24000,
  chest:new T.Vector3(0,.66,0),chestBone:'chest',music:'b_warden',musicAt:5.6,uiGlow:'#a040ff',env:1.6,transDur:2.6,ultimate:'horizon',ultCd:32,
  cols:{a:0xa040ff,b:0x7fe4ff,c:0x6a1cff,d:0xff4fd8,rim:0xb04cff,rage:0xff4fd8,crack:0x7fe4ff,coat:0x0a0018,dis:0xb070ff},
  voices:['intro','rage','die','hit0','hit1'],taunts:[['hit0','Nothing escapes me.'],['hit1','Closer... closer...']],
  glowBase:{a:B=>.9+.35*Math.sin(B.an.T*1.3),d:B=>1.6+(B.ph>=3?1.4:B.ph>=2?.6:0)},
  anim:ANIM,attacks:AT,phases:PH,ai:AI,sfx:{hurt:B=>{X.hurt();if(B&&!B.acts.length&&!B.trans&&!B.dying&&!B.s.blink)B.an.play('stagger')}}};
/* find the claws and, for each, the direction it must curl to close on its hand; pick a pointing claw */
def.setup=B=>{const cl=[];for(const n in B.an.bones){if(!/^claw\d+[LR]$/.test(n))continue;const b=B.an.bones[n],v=b.position,l=Math.hypot(v.x,v.z)||1;cl.push({n,dx:v.x/l,dz:v.z/l,s:n.slice(-1),y:v.y})}
  B.an.claws=cl;const R=cl.filter(c=>c.s==='R').sort((a,b)=>b.dz-a.dz);B.s.pointer=(R[0]||cl[0]||{n:'handR'}).n;B.an.gripT=.15};
/* ENTRANCE — the screen goes black; a rift spirals open in the middle of the arena; the Warden rises out
   of it curled up, materialising from violet static, then unfolds, spreads its arms in an open greeting
   and raises them as the rift collapses behind it. */
def.intro=(B,dt)=>{const I=B.intro,t=(I.t+=dt),U=B.U,e=B.e;
  if(!I.f0){I.f0=1;FX.dark(.9,1.2);FX.tint(.45,'#14002a');B.an.play('intro');X.hum(4);I.rift=E.portal(4,VC.deep,1);I.rift.position.set(0,B.hy,-5)}
  e.x=0;e.y=B.hy;const rise=clamp((t-1)/2.4,0,1);B.holder.position.set(-B.CH.x,B.hy-B.CH.y-(1-rise)*7,-B.CH.z);B.holder.rotation.set(.04,Math.sin(t*.5)*.1,0);
  B.holder.scale.setScalar(.25+.75*Math.pow(rise,.7));U.uDis.value=t<1?1:Math.max(0,1-(t-1)/2.6);
  if(I.rift){const k=t<1?t:t<6.5?1+(t-1)*.05:Math.max(0,1.3-(t-6.5)*1.4);E.spinPortal(I.rift,dt*(1+t*.5),k*1.6);FX.swirl(0,B.hy,VC.void,2,9,3,.4,1);if(t>7.5){FX.kill(I.rift);I.rift=null}}
  const at=(q,f)=>{if(t>=q&&!I['a'+q]){I['a'+q]=1;f()}};
  at(1,()=>{X.portal(0);A().shake=1.2});
  at(4.2,()=>{grip(B,-.6);X.chime(0);const c=B.wp('chest');E.motes(c.x,c.y,6,30)});
  U.uD.value=t>3.6?Math.min(3,(t-3.6)*2):0;U.uA.value=t>4?Math.min(1.5,(t-4)*1.5):0;
  at(5.6,()=>{X.implode(0);A().shake=1.6;FX.dark(.35,1);FX.tint(.22,'#14002a');const c=B.wp('chest');FX.ring(B.hz,c.x,c.y,{sp:20,max:40,c1:C.white,c2:VC.void});
    NB.UI.show(NAME,SUB,'void',3.4);setTimeout(()=>{if(B.intro)B.say('intro','Feel the pull of oblivion.',3)},400)});
  return t>=9.5};
def.introSkip=B=>{const I=B.intro;if(I.rift){FX.kill(I.rift);I.rift=null}I.t=9.2;I.a1=I['a4.2']=I['a5.6']=1;B.U.uDis.value=0;B.holder.scale.setScalar(1);B.an.play('intro',{t:9.2});FX.dark(.35,3);FX.tint(.22,'#14002a');NB.UI.show(NAME,SUB,'void',2)};
def.onPhase=(B,n)=>{B.an.play('roar');grip(B,n===3?1.4:-.6);X.implode(B.e.x);X.hum(2);A().shake=2;A().slowT=Math.max(A().slowT,.4);FX.screenFlash(.35,.6,n===3?'#ff4fd8':'#b070ff');
  const c=B.wp('chest');for(let i=0;i<2;i++)FX.ring(B.hz,c.x,c.y,{r0:1-i*3,sp:24,max:40,c1:C.white,c2:i?VC.pink:VC.void,push:16});E.burst(c.x,c.y,6,60);
  NB.UI.show(n===2?'PHASE II':'PHASE III',PH[n].n,'void',2.4);setTimeout(()=>{if(B.alive())B.say('rage',n===2?'You cannot outrun gravity.':'Collapse... with me!',3)},500);FX.dark(n===3?.45:.3,1);FX.tint(n===3?.32:.22,'#20003a')};
def.phaseStep=(B,tr,dt)=>{const k=tr.t/tr.dur;B.U.uA.value=3*Math.sin(k*PI);B.U.uD.value=3*Math.sin(k*PI);B.U.uC.value=2.5*Math.sin(k*PI);B.U.uRim.value=1.6*Math.sin(k*PI);
  if(tr.n===3){B.an.rage=Math.min(.45,k);B.U.uRage.value=Math.min(1,k*1.5)}const c=B.wp('chest');FX.swirl(c.x,c.y,tr.n===3?VC.pink:VC.void,2,8,3,.4,.8)};
/* DESTRUCTION — the Warden loses control of its own gravity: it convulses, claws spasm open and shut,
   cyan cracks spread through it, then it folds in on itself and is swallowed by the singularity it
   made — the body shrinks into a point, a last flash, and a ring of light. */
def.deathStart=B=>{X.hum(2.5);A().slowT=Math.max(A().slowT,.6);A().shake=2;FX.dark(.5,1);B.an.play('death',{hold:true});setTimeout(()=>B.say('die','Collapsing... into... nothing...',3),500)};
def.death=(B,dt)=>{const D=B.dying,t=(D.t+=dt),U=B.U;B.vel.x=B.vel.y=0;const c=B.wp('chest');
  U.uCrack.value=t<.6?0:Math.min(1,(t-.6)*.45);U.uEmi.value=1+Math.min(2,t*.4);U.uA.value=1+t*.4;U.uD.value=Math.random()<.25?0:2+t*.4;
  if(t<3.6){B.an.gripT=Math.sin(t*9)>0?1.4:-.6;B.an.rage=.6;if(Math.random()<.3){const h=palm(B,Math.random()<.5?'L':'R');FX.spark(h.x,h.y,VC.cyan,8,8)}A().shake=Math.max(A().shake,.4)}
  if(t>=3.6&&!D.sing){D.sing=E.portal(2,VC.deep,1);D.snd=X.gravity();B.an.gripT=1.4}
  if(D.sing){const k=clamp((t-3.6)/2.2,0,1);D.sing.position.set(c.x,c.y,-4);E.spinPortal(D.sing,dt*(2+k*6),.6+k*1.6);B.holder.scale.setScalar(Math.max(.02,1-k*k));FX.swirl(c.x,c.y,VC.void,3,9,5,.45,.8)}
  if(t>=5.8&&!D.boom){D.boom=1;if(D.sing){FX.kill(D.sing);D.sing=null}D.snd&&D.snd.stop();B.holder.visible=false;FX.screenFlash(1,1.2,'#e6d0ff');X.implode(c.x);A().shake=3;A().slowT=Math.max(A().slowT,.8);
    for(let i=0;i<3;i++)FX.ring(B.hz,c.x,c.y,{r0:1-i*3,sp:24,max:48,c1:C.white,c2:[VC.void,VC.cyan,VC.pink][i]});
    for(let i=0;i<(A().LOW()?380:850);i++){const a=Math.random()*TAU,v=2+Math.random()*12;FX.p({x:c.x,y:c.y,z:2,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c:[VC.void,VC.cyan,VC.pink,C.white][i%4],s:.3+Math.random()*.6,s1:0,life:1.2+Math.random()*1.8,drag:1})}}
  if(t>=6.4&&!D.w){D.w=1;FX.dark(0,.6);FX.tint(0);NB.UI.show(NAME+'\nHAS FALLEN','LEVEL 85 COMPLETED','void',7,'THE VOID IS SILENT');X.victory()}
  return t>=9};
def.cleanup=B=>{};
NB.register(def);
})(window.NB=window.NB||{});
