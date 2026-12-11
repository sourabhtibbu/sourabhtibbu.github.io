/* LEVEL 60 · THE VOID PREDATOR — THE ULTIMATE HUNTER.
   Intro: space goes dark, violet distortions ripple, the alien tears itself into being through a
   teleport and slowly unsheathes its claws. Death: its violet energy drains, the claws retract, its body
   glitches and stutters between afterimages, then it disintegrates into violet dust. */
(function(NB){
'use strict';
const PA=NB.PA=NB.PA||{},FX=NB.FX,C=FX.C,T=THREE,{clamp,lerp}=NB.U;const X=()=>PA.sfx,E=()=>PA.fx,A=()=>NB.A;
const def={id:'palien',n:'THE VOID PREDATOR',pw:'THE ULTIMATE HUNTER',col:0xa040ff,eyes:2,model:'boss_palien',scale:14,hy:8.8,hr:3.2,hpMul:2.0,pts:16000,
  chest:new T.Vector3(0,.56,.05),music:'b_spider',musicAt:4.8,uiGlow:'#7a2cff',env:1.3,transDur:2.4,ultimate:'unleash',ultCd:30,
  cols:{a:0xb04dff,b:0xff4fd8,c:0xa040ff,d:0xd39bff,rim:0x9b5cff,rage:0x7a00ff,crack:0xd39bff,coat:0x1a0a2a,dis:0xd39bff},
  voices:['intro','phase2','phase3','unleash','die','taunt0','taunt1'],taunts:[['taunt0','I can smell your fear.'],['taunt1','Behind you.']],
  glowBase:{a:B=>.5+.3*Math.sin(B.an.T*2.6),d:B=>1.2+(B.ph>=3?1.2:0)}};
def.anim=PA.anim;def.attacks=PA.attacks;def.phases=PA.phases;def.ai=PA.ai;def.sfx={hurt:()=>X().hurt()};
def.setup=B=>{B.U.uDis.value=1};
def.intro=(B,dt)=>{const I=B.intro,t=(I.t+=dt),U=B.U,e=B.e;e.x=0;e.y=t<4.8?60:B.hy;
  if(!I.f0){I.f0=1;FX.dark(.92,1.2);FX.tint(.7,'#14002a');B.an.play('intro')}
  B.holder.position.set(-B.CH.x,B.hy-B.CH.y+Math.sin(t*1.1)*.2,-B.CH.z);B.holder.rotation.set(.06,0,0);
  if(t<3)for(let i=0;i<2;i++){const a=Math.random()*Math.PI*2,r=6+Math.random()*8;FX.p({x:Math.cos(a)*r,y:B.hy+Math.sin(a)*r,z:1,mode:2,tx:0,ty:B.hy,om:2,fl:1,c:Math.random()<.5?C.void:C.pink,s:.45,s1:.1,life:2})}
  const at=(q,f)=>{if(t>=q&&!I['a'+q]){I['a'+q]=1;f()}};
  at(.3,()=>X().hunt());[.6,1.3,2.0].forEach(q=>at(q,()=>{FX.ring(B.hz,(Math.random()-.5)*6,B.hy+(Math.random()-.5)*4,{sp:16,max:14,w:.8,c1:C.pink,c2:C.violet,alpha:.7});X().rift((Math.random()-.5)*10)}));
  at(2.4,()=>{X().blinkIn(0);E().burst(0,B.hy,6,60);FX.screenFlash(.25,.4,'#c88bff')});
  U.uDis.value=t<2.4?1:Math.max(0,1-(t-2.4)/.9);
  if(t>2.8&&t<4.6){const k=(t-2.8)/1.8;U.uB.value=k*3}
  at(3.2,()=>X().growl(.8));
  at(4.8,()=>{X().growl(1.4);A().shake=2;FX.dark(.35,1);FX.tint(.3,'#14002a');FX.ring(B.hz,0,B.hy,{sp:22,max:40,c1:C.white,c2:C.void});NB.UI.show('THE VOID PREDATOR','THE ULTIMATE HUNTER','void',3.2);
    setTimeout(()=>{if(B.intro)B.say('intro','You are being hunted.',3)},500)});
  U.uD.value=t>3.6?Math.min(3,(t-3.6)*3):0;
  return t>=7.2};
def.introSkip=B=>{B.intro.t=6.9;B.an.play('intro',{t:6.9});B.U.uDis.value=0;FX.dark(.35,3);NB.UI.show('THE VOID PREDATOR','THE ULTIMATE HUNTER','void',2)};
def.onPhase=(B,n)=>{if(!B.holder.visible)PA.appear(B,B.e.x>30?0:B.e.x,B.hy);B.lock=false;B.an.play('roar');X().phase();A().shake=2;A().slowT=Math.max(A().slowT,.4);FX.screenFlash(.4,.6,'#c88bff');const c=B.wp('chest');
  for(let i=0;i<2;i++)FX.ring(B.hz,c.x,c.y,{r0:1-i*3,sp:24,max:40,c1:C.white,c2:i?C.pink:C.void});E().burst(c.x,c.y,6,50);
  NB.UI.show(n===2?'PHASE II':'PHASE III',PA.phases[n].n,'void',2.4);setTimeout(()=>{if(B.alive())B.say(n===2?'phase2':'phase3',n===2?'Now the real hunt begins.':'Perfect. Now I am perfect.',3)},500);
  FX.dark(n===3?.5:.4,1);FX.tint(n===3?.4:.3,'#14002a')};
def.phaseStep=(B,tr,dt)=>{const k=tr.t/tr.dur;B.U.uA.value=2.5*Math.sin(k*Math.PI);B.U.uD.value=3*Math.sin(k*Math.PI);if(tr.n===3)B.an.rage=Math.min(.7,k)};
def.deathStart=B=>{if(!B.holder.visible)PA.appear(B,B.e.x>30?0:B.e.x,B.hy);B.lock=true;X().growl(1.5);A().slowT=Math.max(A().slowT,.6);A().shake=2;FX.dark(.55,1);B.an.play('death',{hold:true});setTimeout(()=>B.say('die','The hunt... ends...',3),500)};
def.death=(B,dt)=>{const D=B.dying,t=(D.t+=dt),U=B.U,e=B.e;
  U.uEmi.value=Math.max(0,1-t*.4);U.uA.value=Math.max(0,1.5-t);U.uB.value=0;U.uD.value=t<3?Math.max(0,2-t):Math.min(5,(t-3)*3);
  if(t>1&&t<4.2){D.gl=(D.gl||0)-dt;if(D.gl<=0){D.gl=.08+Math.random()*.18;X().glitch();const g=E().ghost(B,.7);E().copyPose(g,B);g.position.x+=(Math.random()-.5)*3;B.hz.push({t:0,u(dt){this.t+=dt;g.userData.mat.uniforms.uA.value=.7*(1-this.t/.4);return this.t<.4},kill(){FX.kill(g,true)}});
      e.x=clamp(e.x+(Math.random()-.5)*1.6,-10,10);B.roll=(Math.random()-.5)*.4;B.holder.visible=Math.random()>.12}}else B.holder.visible=true;
  B.vel.x=B.vel.y=0;
  if(t>=4.2&&!D.boom){D.boom=1;const c=B.wp('chest');FX.screenFlash(.9,1.2,'#f0d8ff');X().blast();A().shake=3;A().slowT=Math.max(A().slowT,.8);for(let i=0;i<3;i++)FX.ring(B.hz,c.x,c.y,{r0:1-i*3,sp:22,max:46,c1:C.white,c2:[C.void,C.pink,C.violet][i]});
    const names=Object.keys(B.an.bones);for(let i=0;i<(A().LOW()?400:900);i++){const p=B.wp(names[Math.floor(Math.random()*names.length)]),a=Math.random()*Math.PI*2,v=1+Math.random()*8;
      FX.p({x:p.x+(Math.random()-.5),y:p.y+(Math.random()-.5),z:p.z+1,vx:Math.cos(a)*v,vy:Math.sin(a)*v+1.5,c:[C.void,C.pink,C.violet,C.white][i%4],s:.3+Math.random()*.5,s1:0,life:1.2+Math.random()*1.6,drag:1,g:-.8})}}
  if(D.boom){U.uDis.value=Math.min(1,(t-4.2)/1.6);U.uD.value=0;if(t>6)B.holder.visible=false}
  if(t>=5&&!D.w){D.w=1;FX.dark(0,.6);FX.tint(0);NB.UI.show('THE VOID PREDATOR\nHAS FALLEN','LEVEL 60 COMPLETED','void',7,'THE HUNT IS OVER');X().victory()}
  return t>=8};
NB.register(def);PA.def=def;
})(window.NB=window.NB||{});
