/* LEVEL 80 · THE CELESTIAL OVERLORD — THE MASTER OF COSMIC POWER.
   Intro: space dims, a column of golden light falls from above; the Overlord descends inside a sealed
   golden sphere, the sphere opens into petals of light, its eyes and chest ignite, and it raises its hand.
   Death: its shield collapses, its golden armour cracks and leaks light, its tail drops limp, and it
   explodes in a golden supernova. */
(function(NB){
'use strict';
const GA=NB.GA=NB.GA||{},FX=NB.FX,C=FX.C,T=THREE,{clamp,lerp}=NB.U;const X=()=>GA.sfx,E=()=>GA.fx,A=()=>NB.A;
const def={id:'galien',n:'THE CELESTIAL OVERLORD',pw:'THE MASTER OF COSMIC POWER',col:0xffc23d,eyes:2,model:'boss_galien',scale:14,hy:8.8,hr:3.3,hpMul:2.4,pts:22000,
  chest:new T.Vector3(0,.6,.02),music:'b_djinn',musicAt:5.2,uiGlow:'#ffb02e',env:1.5,transDur:2.6,ultimate:'ascend',ultCd:32,
  cols:{a:0xffc23d,b:0xfff1a8,c:0xffb02e,d:0xfff6c8,rim:0xffd36a,rage:0xff8a00,crack:0xfff1a8,coat:0x2a1c00,dis:0xfff1a8},
  voices:['intro','phase2','phase3','ascend','die','taunt0','taunt1'],taunts:[['taunt0','You are beneath me.'],['taunt1','The sun sees all.']],
  glowBase:{a:B=>.6+.25*Math.sin(B.an.T*1.6),d:B=>1.3+(B.ph>=3?1:0)}};
def.anim=GA.anim;def.attacks=GA.attacks;def.phases=GA.phases;def.ai=GA.ai;def.sfx={hurt:()=>X().hurt()};
def.setup=B=>{};
def.intro=(B,dt)=>{const I=B.intro,t=(I.t+=dt),U=B.U,e=B.e;
  if(!I.f0){I.f0=1;FX.dark(.85,1.2);FX.tint(.5,'#2a1a00');B.an.play('intro');I.col=FX.beam(C.sun,6,3,C.gold);X().choir(3);I.sph=FX.sphere(C.gold,1,1)}
  const y=t<3.6?lerp(26,B.hy,1-Math.pow(1-t/3.6,3)):B.hy;e.x=0;e.y=y;B.holder.position.set(-B.CH.x,y-B.CH.y+Math.sin(t*1.1)*.2,-B.CH.z);B.holder.rotation.set(.04,0,0);
  if(I.col){FX.aimBeam(I.col,0,30,-Math.PI/2,32,6*(t<4.2?1:Math.max(0,1-(t-4.2)*2)));const Ub=I.col.material.uniforms;Ub.uTime.value+=dt;Ub.uAlpha.value=Math.min(.7,t)*(t<4.2?1:Math.max(0,1-(t-4.2)*2));if(t>4.8){FX.kill(I.col);I.col=null}}
  const c=B.wp('chest');
  if(I.sph){I.sph.position.set(c.x,c.y,1.4);const op=t<3.8?1:1+(t-3.8)*5;I.sph.scale.setScalar(6*op);I.sph.material.uniforms.uT.value=t;I.sph.material.uniforms.uA.value=t<3.8?.8:Math.max(0,.8-(t-3.8)*2);if(t>4.3){FX.kill(I.sph);I.sph=null}}
  if(t<3.6&&Math.random()<.7)E().dust(c.x,c.y-3,2);
  const at=(q,f)=>{if(t>=q&&!I['a'+q]){I['a'+q]=1;f()}};
  at(3.8,()=>{X().shieldBreak();E().burst(c.x,c.y,6,60);FX.screenFlash(.35,.5,'#fff0c0');A().shake=1.5});
  U.uD.value=t>4.2?Math.min(3,(t-4.2)*3):0;U.uA.value=t>4.6?Math.min(1.5,(t-4.6)*2):0;
  at(5.2,()=>{X().voiceHum(1.4);A().shake=2;FX.dark(.3,1);FX.tint(.25,'#2a1a00');FX.ring(B.hz,c.x,c.y,{sp:22,max:40,c1:C.white,c2:C.gold});NB.UI.show('THE CELESTIAL OVERLORD','THE MASTER OF COSMIC POWER','gold',3.2);
    setTimeout(()=>{if(B.intro)B.say('intro','Kneel, little star.',3)},500)});
  return t>=8};
def.introSkip=B=>{const I=B.intro;if(I.col){FX.kill(I.col);I.col=null}if(I.sph){FX.kill(I.sph);I.sph=null}I.t=7.7;I['a3.8']=1;B.an.play('intro',{t:7.7});FX.dark(.3,3);NB.UI.show('THE CELESTIAL OVERLORD','THE MASTER OF COSMIC POWER','gold',2)};
def.onPhase=(B,n)=>{B.absorb=null;B.an.play('roar');X().phase();A().shake=2;A().slowT=Math.max(A().slowT,.4);FX.screenFlash(.4,.6,'#fff0c0');const c=B.wp('chest');
  for(let i=0;i<2;i++)FX.ring(B.hz,c.x,c.y,{r0:1-i*3,sp:24,max:40,c1:C.white,c2:i?C.sun:C.gold});E().burst(c.x,c.y,6,50);
  NB.UI.show(n===2?'PHASE II':'PHASE III',GA.phases[n].n,'gold',2.4);setTimeout(()=>{if(B.alive())B.say(n===2?'phase2':'phase3',n===2?'You dare wound a god?':'Witness true divinity!',3)},500);
  FX.dark(n===3?.45:.35,1);FX.tint(n===3?.35:.25,'#2a1a00')};
def.phaseStep=(B,tr,dt)=>{const k=tr.t/tr.dur;B.U.uA.value=2.5*Math.sin(k*Math.PI);B.U.uD.value=3*Math.sin(k*Math.PI);B.U.uEmi.value=1+Math.sin(k*Math.PI);if(tr.n===3)B.an.rage=Math.min(.5,k)};
def.deathStart=B=>{B.absorb=null;X().voiceHum(1.5);A().slowT=Math.max(A().slowT,.6);A().shake=2;FX.dark(.5,1);B.an.play('death',{hold:true});
  const c=B.wp('chest');B.dying.sh=FX.sphere(C.gold,1,0);B.dying.sh.position.set(c.x,c.y,1.5);B.dying.sh.scale.setScalar(5.6);setTimeout(()=>B.say('die','The sun... sets...',3),600)};
def.death=(B,dt)=>{const D=B.dying,t=(D.t+=dt),U=B.U;B.vel.x=B.vel.y=0;
  if(D.sh){const S=D.sh.material.uniforms;S.uT.value=t;S.uHP.value=Math.max(0,1-t*.9);S.uHit.value=Math.random();S.uA.value=t<1.1?.8:0;if(t>=1.1){X().shieldBreak();const c=B.wp('chest');for(let i=0;i<40;i++)E().dust(c.x+(Math.random()-.5)*10,c.y+(Math.random()-.5)*10,1);FX.kill(D.sh);D.sh=null}}
  U.uCrack.value=t<1.4?0:Math.min(1,(t-1.4)*.35);U.uEmi.value=t<4.5?1+Math.min(2,t*.4):Math.max(0,3-(t-4.5)*3);U.uA.value=t<4.5?1+t*.5:0;U.uD.value=t<4.5?1.5+t*.5:0;
  if(t>1.4&&t<4.6){D.cr=(D.cr||0)-dt;if(D.cr<=0){D.cr=.12+Math.random()*.2;E().cracks(B,2);X().shatter(B.e.x);A().shake=Math.max(A().shake,.6)}B.roll=Math.sin(t*20)*.04*(t-1.4)}
  if(t>=3.4&&!D.td){D.td=1;X().fistWind()}
  if(t>=4.6&&!D.boom){D.boom=1;const c=B.wp('chest');FX.screenFlash(1,1.3,'#fff6d8');X().blast();A().shake=3;A().slowT=Math.max(A().slowT,.8);for(let i=0;i<3;i++)FX.ring(B.hz,c.x,c.y,{r0:1-i*3,sp:22,max:48,c1:C.white,c2:[C.gold,C.sun,C.amber][i]});
    const names=Object.keys(B.an.bones);for(let i=0;i<(A().LOW()?400:900);i++){const p=B.wp(names[Math.floor(Math.random()*names.length)]),a=Math.random()*Math.PI*2,v=2+Math.random()*10;
      FX.p({x:p.x+(Math.random()-.5),y:p.y+(Math.random()-.5),z:p.z+1,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c:[C.gold,C.sun,C.amber,C.white][i%4],s:.3+Math.random()*.6,s1:0,life:1.2+Math.random()*1.8,drag:1,g:-.6})}}
  if(D.boom){U.uDis.value=Math.min(1,(t-4.6)/1.2);if(t>5.9)B.holder.visible=false}
  if(t>=5.4&&!D.w){D.w=1;FX.dark(0,.6);FX.tint(0);NB.UI.show('THE CELESTIAL OVERLORD\nHAS FALLEN','LEVEL 80 COMPLETED','gold',7,'THE STARS ARE FREE');X().victory()}
  return t>=8.4};
NB.register(def);GA.def=def;
})(window.NB=window.NB||{});
