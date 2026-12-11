/* LEVEL 20 · THE FROST SOVEREIGN — THE MASTER OF ETERNAL WINTER.
   Intro: freezing fog clears around an ice-sheathed dragon, the ice cracks away, the wings slowly open,
   the eyes ignite blue. Death: the wings collapse, the frost energy dies, ice climbs over the body and it
   bursts into crystal. */
(function(NB){
'use strict';
const WD=NB.WD=NB.WD||{},FX=NB.FX,C=FX.C,T=THREE,{clamp,lerp,ss}=NB.U;const X=()=>WD.sfx,E=()=>WD.fx;
const def={id:'wdragon',n:'THE FROST SOVEREIGN',pw:'THE MASTER OF ETERNAL WINTER',col:0x7fe4ff,eyes:2,model:'boss_wdragon',scale:26,hy:9.2,hr:3.4,hpMul:1.5,pts:8000,
  chest:new T.Vector3(0,.17,.1),music:'b_leviathan',musicAt:4.6,uiGlow:'#2a7dff',slowCol:C.frost,env:1.1,transDur:2.6,ultimate:'zero',ultCd:28,
  cols:{a:0x8fe8ff,b:0xbff6ff,c:0x8fe8ff,d:0x4fc3ff,rim:0x9fe9ff,rage:0x4fa8ff,crack:0x9ff2ff,coat:0xe2f8ff,dis:0xbff6ff},
  voices:['intro','phase2','phase3','zero','die','taunt0','taunt1'],taunts:[['taunt0','Cold, isn’t it?'],['taunt1','Your engines are freezing.']],
  glowBase:{a:B=>.25+.12*Math.sin(B.an.T*2.4),d:B=>.8+(B.ph>=3?1.2:0)}};
def.anim=WD.anim;def.attacks=WD.attacks;def.phases=WD.phases;def.ai=WD.ai;def.sfx={hurt:()=>X().hurt()};
def.setup=B=>{B.U.uCoat.value=1;B.U.uDark.value=.5;B.mesh.material.color.setRGB(.92,1.02,1.18)};
/* ---- intro ---- */
def.intro=(B,dt)=>{const I=B.intro,t=(I.t+=dt),U=B.U,e=B.e;e.x=0;e.y=t<4.6?60:B.hy;
  if(!I.f0){I.f0=1;FX.dark(.8,1);FX.tint(.6,'#062a5a');B.an.play('intro');X().windUp(3);I.fog=[0,1,2].map(i=>{const s=FX.light(C.frost,22,false);s.material.opacity=.0;return s})}
  E().snow(4,.8);const fogK=t<1.2?t/1.2:clamp(1-(t-1.6)/2.2,0,1);I.fog.forEach((s,i)=>{s.position.set(Math.sin(t*.3+i*2)*5,B.hy+Math.cos(t*.4+i)*2-1,3+i);s.material.opacity=.55*fogK;const k=22+i*6+t*2;s.scale.set(k,k*.6,1)});
  B.holder.position.set(0-B.CH.x,B.hy-B.CH.y+Math.sin(t*1.2)*.2,-B.CH.z);B.holder.rotation.set(.04,0,0);
  U.uCoat.value=t<2?1:clamp(1-(t-2)/1.8,0,1);U.uDark.value=t<1.6?.5:clamp(.5-(t-1.6)*.4,0,.5);U.uCrack.value=t>1.9&&t<3.8?(1-Math.abs(t-2.85)/.95)*1.2:0;
  if(t>1.9&&t<3.8&&Math.random()<.5){const p=B.wp(['wing1L','wing1R','head','chest','arm1L','tail2'][Math.floor(Math.random()*6)]);E().shatter(p.x,p.y,.5);X().tink(p.x)}
  const at=(k,f)=>{if(t>=k&&!I['a'+k]){I['a'+k]=1;f()}};
  at(1.9,()=>X().crack());at(3.6,()=>{X().eyes();const p=B.wp('head');FX.flash(p.x,p.y,p.z+3,C.ice,5,.6)});
  if(t>3.6)U.uD.value=Math.min(4,(t-3.6)*4);
  at(4.6,()=>{X().roar(1.2);A().shake=1.6;FX.screenFlash(.3,.7,'#d8f6ff');FX.dark(.25,1);FX.tint(.15,'#0a3a7a');FX.ring(B.hz,0,B.hy,{sp:22,max:40,c1:C.white,c2:C.ice,alpha:.8});
    NB.UI.show('THE FROST SOVEREIGN','THE MASTER OF ETERNAL WINTER','frost',3.2);setTimeout(()=>{if(B.intro)B.say('intro','I am the Frost Sovereign. Your little star will freeze.',3.6)},500)});
  if(t>=7.2){I.fog.forEach(s=>FX.kill(s));U.uCoat.value=0;U.uDark.value=0;return true}return false};
def.introSkip=B=>{B.intro.t=6.9;B.an.play('intro',{t:6.9});B.U.uCoat.value=0;B.U.uDark.value=0;FX.dark(.25,3);if(!B.intro.a4_6){B.intro['a4.6']=1;NB.UI.show('THE FROST SOVEREIGN','THE MASTER OF ETERNAL WINTER','frost',2)}};
/* ---- phases ---- */
def.onPhase=(B,n)=>{B.an.play('roar');X().phase();A().shake=2;A().slowT=Math.max(A().slowT,.4);FX.screenFlash(.4,.7,'#d8f6ff');const c=B.wp('chest');
  for(let i=0;i<2;i++)FX.ring(B.hz,c.x,c.y,{r0:1-i*3,sp:24,max:40,c1:C.white,c2:i?C.deep:C.ice,alpha:.9});E().shatter(c.x,c.y,2.5);
  NB.UI.show(n===2?'PHASE II':'PHASE III',WD.phases[n].n,'frost',2.4);setTimeout(()=>{if(B.alive())B.say(n===2?'phase2':'phase3',n===2?'Winter does not forgive.':'Now the world stops.',3)},500);
  FX.dark(n===3?.45:.3,1);FX.tint(n===3?.35:.2,'#0a3a7a')};
def.phaseStep=(B,tr,dt)=>{const k=tr.t/tr.dur;B.U.uA.value=2*Math.sin(k*Math.PI);B.U.uD.value=3*Math.sin(k*Math.PI)+1;if(tr.n===3)B.an.rage=Math.min(.5,k)};
/* ---- death ---- */
def.deathStart=B=>{X().roar(1.3);A().slowT=Math.max(A().slowT,.6);A().shake=2;FX.dark(.55,1);B.an.play('death',{hold:true});setTimeout(()=>B.say('die','The ice... melts...',3),500)};
def.death=(B,dt)=>{const D=B.dying,t=(D.t+=dt),U=B.U,e=B.e;
  if(t<3){B.vel.x=Math.sin(t*5)*1.2;B.vel.y=-.8;e.x=clamp(e.x+B.vel.x*dt,-9,9);e.y=clamp(e.y+B.vel.y*dt,6,11);B.an.fly=Math.max(.15,1-t*.35)}
  else{B.an.fly=0;B.an.idleW=0;B.vel.x=B.vel.y=0}
  U.uA.value=Math.max(0,1-t);U.uD.value=Math.max(0,2-t);U.uCoat.value=clamp((t-.6)/2.2,0,1);U.uCrack.value=t>2.6?Math.min(1.4,(t-2.6)*1.2):0;
  if(t>.6&&t<3.8&&Math.random()<.35){const p=B.wp(['wing1L','wing1R','wing2L','wing2R','head','tail3','chest'][Math.floor(Math.random()*7)]);E().shatter(p.x,p.y,.5);X().tink(p.x)}
  if(t>.6&&t<3.8)X().crackle&&X().crackle();
  if(t>=3.8&&!D.boom){D.boom=1;const c=B.wp('chest');FX.screenFlash(1,1.2,'#eefcff');X().zeroBlast();A().shake=3;A().slowT=Math.max(A().slowT,.8);
    for(let i=0;i<3;i++)FX.ring(B.hz,c.x,c.y,{r0:1-i*3,sp:22,max:46,c1:C.white,c2:[C.ice,C.frost,C.deep][i]});
    const names=Object.keys(B.an.bones);for(let i=0;i<(A().LOW()?400:900);i++){const p=B.wp(names[Math.floor(Math.random()*names.length)]),a=Math.random()*Math.PI*2,v=3+Math.random()*14;
      FX.p({x:p.x+(Math.random()-.5),y:p.y+(Math.random()-.5),z:p.z+1,vx:Math.cos(a)*v,vy:Math.sin(a)*v+2,c:[C.white,C.ice,C.frost][i%3],s:.3+Math.random()*.5,s1:0,life:1+Math.random()*1.5,drag:1.3,g:3})}
    for(let i=0;i<16;i++){const a=i/16*Math.PI*2;const m=E().crystal(.8);m.position.set(c.x,c.y,2);B.hz.push({t:0,x:c.x,y:c.y,vx:Math.cos(a)*12,vy:Math.sin(a)*12,u(dt){this.t+=dt;this.x+=this.vx*dt;this.y+=this.vy*dt;this.vy-=6*dt;m.position.set(this.x,this.y,2);m.rotation.z+=dt*6;return this.t<2},kill(){FX.kill(m)}})}}
  if(D.boom)U.uDis.value=Math.min(1,(t-3.8)/1.2);if(t>5)B.holder.visible=false;
  if(t>=4.6&&!D.w){D.w=1;FX.dark(0,.6);FX.tint(0);NB.UI.show('THE FROST SOVEREIGN\nHAS FALLEN','LEVEL 20 COMPLETED','frost',7,'WINTER RETREATS');X().victory()}
  if(t>4.6&&t<8)E().snow(1,.5);
  return t>=7.6};
def.cleanup=B=>{};
function A(){return NB.A}
NB.register(def);WD.def=def;
})(window.NB=window.NB||{});
