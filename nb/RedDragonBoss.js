/* LEVEL 40 · THE INFERNO TYRANT — THE BRINGER OF DESTRUCTION.
   Intro: a wall of fire climbs the screen, the dragon tears in from the corner of the sky, banks hard and
   shows its mouth charging. Death: its fire gutters out, the hide splits with lava cracks, the core
   overloads and it bursts in flame. */
(function(NB){
'use strict';
const RD=NB.RD=NB.RD||{},FX=NB.FX,C=FX.C,T=THREE,{clamp,lerp,ss}=NB.U;const X=()=>RD.sfx,E=()=>RD.fx,A=()=>NB.A;
const def={id:'rdragon',n:'THE INFERNO TYRANT',pw:'THE BRINGER OF DESTRUCTION',col:0xff5a14,eyes:2,model:'boss_rdragon',scale:27,hy:9.3,hr:3.4,hpMul:1.8,pts:12000,
  chest:new T.Vector3(0,.18,.18),music:'b_dragon',musicAt:4.6,uiGlow:'#ff3a14',env:1,transDur:2.6,ultimate:'apoc',ultCd:30,
  cols:{a:0xff7a1a,b:0xffb43a,c:0xff5a14,d:0xffd36a,rim:0xff5a14,rage:0xff2a00,crack:0xff7a1a,coat:0x2a1410,dis:0xffa040},
  voices:['intro','phase2','phase3','apoc','die','taunt0','taunt1'],taunts:[['taunt0','Burn!'],['taunt1','Ashes. All of you.']],
  glowBase:{a:B=>.35+.2*Math.sin(B.an.T*3.1),d:B=>1+(B.ph>=3?1.5:0)}};
def.anim=RD.anim;def.attacks=RD.attacks;def.phases=RD.phases;def.ai=RD.ai;def.sfx={hurt:()=>X().hurt()};
def.setup=B=>{B.U.uEmi.value=1};
def.intro=(B,dt)=>{const I=B.intro,t=(I.t+=dt),U=B.U,e=B.e;e.x=0;e.y=t<4.6?60:B.hy;
  if(!I.f0){I.f0=1;FX.dark(.7,1);FX.tint(.5,'#3a0800');B.an.play('intro');X().fireCharge(2.4);X().crackle(3,.2)}
  if(t<3){const k=Math.min(1,t/1.2);for(let i=0;i<6;i++)FX.p({x:(Math.random()-.5)*40,y:A().YB-3+Math.random()*4*k,z:1,vy:8+Math.random()*10*k,vx:(Math.random()-.5)*2,c:Math.random()<.5?C.flame:C.fire,s:1.4+Math.random()*1.5,s1:.4,life:1.2,a:.8,drag:.5});
    if(t<.2)FX.screenFlash(.2,.4,'#ff7a2a')}
  const k=ss(clamp((t-1.2)/2.4,0,1)),x=lerp(-24,0,k),y=lerp(B.hy+9,B.hy,k)+Math.sin(k*Math.PI)*-3;B.holder.position.set(x-B.CH.x,y-B.CH.y,-B.CH.z+lerp(-6,0,k));
  B.holder.rotation.set(.1,lerp(.7,0,k),lerp(-.5,0,k)+Math.sin(t*3)*.06*(1-k));B.an.fly=1.4;
  if(t>3.3){const m=B.an.at('jaw',new T.Vector3(.03,-.014,.085));FX.charge(m.x,m.y,m.z+1,C.flame,3,4,.4,.45);U.uB.value=Math.min(3,(t-3.3)*3)}
  const at=(q,f)=>{if(t>=q&&!I['a'+q]){I['a'+q]=1;f()}};
  at(1.2,()=>{X().wing();X().roar(.7)});at(2.4,()=>X().wing());at(3.4,()=>X().fireCharge(1.2));
  at(4.6,()=>{X().roar(1.3);A().shake=2.4;FX.screenFlash(.35,.7,'#ffb066');FX.dark(.25,1);FX.tint(.2,'#3a0800');const m=B.an.at('jaw',new T.Vector3(.03,-.014,.085));
    for(let i=0;i<20;i++)E().boom(m.x+(Math.random()-.5)*6,m.y-Math.random()*4,.6);FX.ring(B.hz,0,B.hy,{sp:24,max:42,c1:C.ember,c2:C.fire});
    NB.UI.show('THE INFERNO TYRANT','THE BRINGER OF DESTRUCTION','fire',3.2);setTimeout(()=>{if(B.intro)B.say('intro','I am the Inferno Tyrant. Your world is kindling.',3.6)},500)});
  return t>=7.4};
def.introSkip=B=>{B.intro.t=7.1;B.an.play('intro',{t:7.1});FX.dark(.25,3);NB.UI.show('THE INFERNO TYRANT','THE BRINGER OF DESTRUCTION','fire',2)};
def.onPhase=(B,n)=>{B.an.play('roar');X().phase();A().shake=2.2;A().slowT=Math.max(A().slowT,.4);FX.screenFlash(.4,.7,'#ffb066');const c=B.wp('chest');
  for(let i=0;i<2;i++)FX.ring(B.hz,c.x,c.y,{r0:1-i*3,sp:26,max:40,c1:C.ember,c2:i?C.red:C.fire});for(let i=0;i<8;i++)E().boom(c.x+(Math.random()-.5)*10,c.y+(Math.random()-.5)*8,.8);
  NB.UI.show(n===2?'PHASE II':'PHASE III',RD.phases[n].n,'fire',2.4);setTimeout(()=>{if(B.alive())B.say(n===2?'phase2':'phase3',n===2?'You only make me angrier!':'Now I burn everything!',3)},500);
  FX.dark(n===3?.4:.25,1);FX.tint(n===3?.4:.2,'#3a0800')};
def.phaseStep=(B,tr,dt)=>{const k=tr.t/tr.dur;B.U.uA.value=1.6*Math.sin(k*Math.PI);B.U.uEmi.value=1+1.5*Math.sin(k*Math.PI);if(tr.n===3)B.an.rage=Math.min(.7,k)};
def.deathStart=B=>{X().roar(1.4);A().slowT=Math.max(A().slowT,.6);A().shake=2.2;FX.dark(.5,1);B.an.play('death',{hold:true});setTimeout(()=>B.say('die','The fire... fades...',3),500)};
def.death=(B,dt)=>{const D=B.dying,t=(D.t+=dt),U=B.U,e=B.e,c=B.wp('chest');
  if(t<4){const j=Math.min(1,t/1.2);B.vel.x=Math.sin(t*6.5)*2*j;B.vel.y=-.6*j+Math.sin(t*4.7)*1.2*j;e.x=clamp(e.x+B.vel.x*dt,-9,9);e.y=clamp(e.y+B.vel.y*dt,6,11);B.roll=Math.sin(t*4)*.25*j;B.an.fly=Math.max(.2,1-t*.3)}
  U.uA.value=Math.max(0,1.5-t);U.uB.value=Math.max(0,2-t);U.uEmi.value=t<2.6?Math.max(.2,1-t*.35):Math.min(6,.2+(t-2.6)*3);U.uCrack.value=t>1?Math.min(1.5,(t-1)*.6):0;U.uRage.value=t>2.6?Math.min(1.2,(t-2.6)*.6):0;
  if(t<4.2&&Math.random()<.3){const p=B.wp(['wing1L','wing1R','wing2L','wing2R','head','tail3','chest','arm1L'][Math.floor(Math.random()*8)]);E().boom(p.x,p.y,.5);X().boom(p.x,.5)}
  if(t>=2.6&&!D.ov){D.ov=1;X().apocCharge(1.6);D.core=FX.light(C.flame,2)}
  if(D.core){const k=clamp((t-2.6)/1.6,0,1);D.core.position.set(c.x,c.y,c.z+2.5);const s=2+k*8;D.core.scale.set(s,s,1);D.core.material.opacity=t<4.2?.8:0;E().heat(c.x,c.y,6);NB.cam.z=lerp(NB.cam.z,-5*k,dt*2)}
  if(t>=4.2&&!D.boom){D.boom=1;FX.screenFlash(1,1.3,'#ffe0b0');X().inferno();A().shake=3.4;A().slowT=Math.max(A().slowT,.8);if(D.core)FX.kill(D.core);
    for(let i=0;i<4;i++)FX.ring(B.hz,c.x,c.y,{r0:1-i*3,sp:24,max:48,c1:C.ember,c2:[C.fire,C.flame,C.red,C.ember][i]});
    const names=Object.keys(B.an.bones);for(let i=0;i<(A().LOW()?400:900);i++){const p=B.wp(names[Math.floor(Math.random()*names.length)]),a=Math.random()*Math.PI*2,v=3+Math.random()*15;
      FX.p({x:p.x+(Math.random()-.5),y:p.y+(Math.random()-.5),z:p.z+1,vx:Math.cos(a)*v,vy:Math.sin(a)*v+3,c:[C.ember,C.flame,C.fire,C.white][i%4],s:.35+Math.random()*.6,s1:0,life:1+Math.random()*1.6,drag:1.3,g:-1})}
    for(let i=0;i<12;i++)E().boom(c.x+(Math.random()-.5)*16,c.y+(Math.random()-.5)*12,1.3)}
  if(D.boom){U.uDis.value=Math.min(1,(t-4.2)/1.3);NB.cam.z*=.95;if(t>5.6)B.holder.visible=false;if(Math.random()<.4)E().smoke((Math.random()-.5)*20,c.y-4,1,4)}
  if(t>=5&&!D.w){D.w=1;FX.dark(0,.6);FX.tint(0);NB.UI.show('THE INFERNO TYRANT\nHAS FALLEN','LEVEL 40 COMPLETED','fire',7,'THE FLAMES DIE OUT');X().victory()}
  return t>=8};
NB.register(def);RD.def=def;
})(window.NB=window.NB||{});
