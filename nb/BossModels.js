/* Nebula Swarm — skinned 3D bodies for the eight "built-from-shapes" bosses (levels 30–90).
   The bosses' gameplay is untouched: their AI, attack timers, projectiles, damage, hit radius and rewards stay in the
   main game (NBX). This file only swaps the body for a rigged 3D model and animates it from that real gameplay state:
   • every attack timer (t1/t2/t3) drives its own wind-up (the last ~0.4 s before it fires) and strike/recover clip
   • movement drives lean and limb drag, damage drives a flinch, phase 2 drives a roar and a faster, angrier idle
   • the entrance plays while the boss descends; on death the body is kept and plays its own collapse and dissolve.
   Models: AI-generated meshes supplied by the developer, re-rigged with a custom skeleton (tools: fab/skin.mjs). */
(function(){
'use strict';
const NBM=window.NBM={},T=()=>window.THREE;let A=null;
NBM.bind=api=>{A=api};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x),sm=(a,b,k)=>a+(b-a)*k;
/* strike envelope after an attack fires: snap in, hold, settle */
const strk=(x,inT,hold,out)=>x<0?0:x<inT?ease(x/inT):x<inT+hold?1:Math.max(0,1-(x-inT-hold)/out);
const W8=.42; // wind-up window before a timer fires (s)

/* ---------------- per-boss definitions ----------------
   h: world height of the model · yo: vertical offset (fraction of height) · pitch: tilt toward the camera
   name/pw: new display name and power line · col: glow colour used by its effects
   idle(P,t,c): breathing/idle · move(P,v,t): drag from velocity · a1/a2/a3 [wind pose, strike pose, inT, hold, out]
   roar, hit, enter, die: poses · fx(e,k,P): extra effect when attack k fires */
const D={
 hydra:{file:'boss_hydra',name:'The Ninefold Inferno',pw:'Nine burning tails, triple volleys, toxic firestorms',h:8.2,yo:.46,pitch:.22,col:0xff6a1a,ry:0,
  idle(P,t,c){const b=Math.sin(t*1.6);P('chest',[b*.03,0,0]);P('head',[Math.sin(t*1.1)*.06,0,0]);
   ['L','M','R','B'].forEach((s,i)=>{const ph=t*1.3+i*1.7,k=c.rage?1.5:1;P('tail'+s+'1',[Math.sin(ph)*.12*k,0,Math.cos(ph*.8)*.14*k]);P('tail'+s+'2',[Math.sin(ph-.6)*.16*k,0,Math.cos(ph*.8-.6)*.16*k]);if(s!=='B')P('tail'+s+'3',[Math.sin(ph-1.2)*.2*k,0,Math.cos(ph*.8-1.2)*.2*k])});
   ['FL','FR','BL','BR'].forEach((s,i)=>{P('leg'+s,[Math.sin(t*2+i*1.6)*.05,0,0]);P('shin'+s,[Math.sin(t*2+i*1.6+.5)*.06,0,0])})},
  move(P,v,t){const g=Math.sin(t*7);P('legFL',[-g*.35*v,0,0]);P('legBR',[-g*.35*v,0,0]);P('legFR',[g*.35*v,0,0]);P('legBL',[g*.35*v,0,0]);P('chest',[-.05*v,0,0])},
  // a1: one tail group (left/top/right, the same order as the game's three "heads") lashes forward and fires
  a1:{wind:{chest:[-.1,0,0],head:[-.15,0,0]},strike:{chest:[.1,0,0],head:[.2,0,0]},inT:.08,hold:.12,out:.35,
      sel:(P,k,e)=>{const g=['tailR','tailM','tailL'][((e.hk||0)%3+3)%3];P(g+'1',[.55*k,0,0]);P(g+'2',[.5*k,0,0]);P(g+'3',[.4*k,0,0])}},
  // a2: toxic firestorm: all nine tails flare open wide, head thrown up
  a2:{wind:{chest:[.15,0,0],head:[.25,0,0],tailL1:[0,0,-.3],tailR1:[0,0,.3]},strike:{chest:[-.2,0,0],head:[-.45,0,0],tailL1:[0,0,.55],tailL2:[0,0,.35],tailR1:[0,0,-.55],tailR2:[0,0,-.35],tailM1:[-.35,0,0],tailM2:[-.3,0,0]},inT:.15,hold:.55,out:.6},
  // a3: summons minions with a howl
  a3:{wind:{head:[.2,0,0]},strike:{head:[-.55,0,0],neck:[-.2,0,0],legFL:[-.3,0,0],legFR:[-.3,0,0],chest:[-.1,0,0]},inT:.2,hold:.5,out:.5},
  roar:{head:[-.6,0,0],neck:[-.25,0,0],chest:[-.18,0,0],legFL:[-.45,0,0],legFR:[-.45,0,0],tailL1:[0,0,.6],tailR1:[0,0,-.6],tailM1:[-.4,0,0]},
  hit:{chest:[-.12,0,.06],head:[-.2,.15,0]},enter:{legFL:[-.5,0,0],legFR:[-.5,0,0],legBL:[.4,0,0],legBR:[.4,0,0],tailL1:[0,0,.4],tailR1:[0,0,-.4],head:[-.3,0,0]},
  die:{chest:[.3,0,.5],head:[.6,0,.3],legFL:[.6,0,.3],legFR:[.5,0,-.4],tailL1:[0,0,-.5],tailR1:[0,0,.5],tailM1:[.6,0,0]},look:'head'},

 reaper:{file:'boss_reaper',name:'The Spectral Revenant',pw:'Phantom sweeps, soul seekers, death marks',h:8,yo:.5,pitch:.08,col:0xa070ff,ry:0,
  idle(P,t,c){const b=Math.sin(t*1.2);P('chest',[b*.03,Math.sin(t*.5)*.06,0]);P('head',[Math.sin(t*.8)*.06,Math.sin(t*.6)*.12,0]);
   P('shoulderL',[Math.sin(t*1.1)*.08,0,.12+b*.05]);P('shoulderR',[Math.sin(t*1.1+1)*.08,0,-.12-b*.05]);P('elbowL',[-.25+Math.sin(t*1.3)*.1,0,0]);P('elbowR',[-.25+Math.sin(t*1.3+1)*.1,0,0]);
   P('tail1',[Math.sin(t*1.7)*.08,0,Math.sin(t*1.3)*.07]);P('tail2',[Math.sin(t*1.7-.7)*.1,0,Math.sin(t*1.3-.7)*.09]);P('tail3',[Math.sin(t*1.7-1.4)*.12,0,Math.sin(t*1.3-1.4)*.1])},
  move(P,v){P('tail1',[.12*Math.abs(v),0,-.15*v]);P('tail2',[.1*Math.abs(v),0,-.15*v]);P('chest',[0,0,-.06*v])},
  // a1: phantom sweep: right arm wound high across the body, then scythes down across the front
  a1:{wind:{shoulderR:[-.5,0,-.9],elbowR:[-.7,0,0],chest:[0,-.3,0],head:[0,-.2,0]},strike:{shoulderR:[-1.2,0,.35],elbowR:[-.2,0,0],chest:[.1,.35,0],head:[0,.2,0]},inT:.1,hold:.25,out:.45},
  // a2: vanishes and reappears: arms cross over the chest and fling open
  a2:{wind:{shoulderL:[-.8,0,-.4],shoulderR:[-.8,0,.4],elbowL:[-1.3,0,0],elbowR:[-1.3,0,0],chest:[.25,0,0],head:[.25,0,0]},strike:{shoulderL:[-.2,0,1],shoulderR:[-.2,0,-1],chest:[-.2,0,0],head:[-.25,0,0]},inT:.08,hold:.3,out:.5},
  // a3: death mark: points a finger at the pilot
  a3:{wind:{shoulderL:[-.5,0,.3],elbowL:[-.6,0,0],head:[-.1,0,0]},strike:{shoulderL:[-1.35,0,.15],elbowL:[0,0,0],handL:[-.2,0,0],head:[.1,0,0]},inT:.15,hold:.6,out:.4,aim:'shoulderL'},
  roar:{shoulderL:[-.3,0,1],shoulderR:[-.3,0,-1],elbowL:[-.4,0,0],elbowR:[-.4,0,0],chest:[-.3,0,0],head:[-.45,0,0],tail1:[-.3,0,0]},
  hit:{chest:[-.15,0,.08],head:[-.25,0,0]},enter:{shoulderL:[0,0,1],shoulderR:[0,0,-1],chest:[-.15,0,0],head:[-.3,0,0]},
  die:{chest:[.4,0,.2],head:[.6,0,.2],shoulderL:[.3,0,.2],shoulderR:[.2,0,-.3],tail1:[.4,0,0]},look:'head'},

 gazer:{file:'boss_gazer',name:'The Abyssal Drake',pw:'Sweeping death rays, ring storms and a hunting stare',h:8.2,yo:.40,pitch:.32,col:0xff2a3a,ry:0,fade:.22,fogCols:[0x5a0a2a,0x2a0a5a,0x8a1030],rim:.7,
  idle(P,t,c){const f=Math.sin(t*(c.rage?2.4:1.6));P('wingL1',[0,0,f*.18]);P('wingR1',[0,0,-f*.18]);P('wingL2',[0,0,f*.12]);P('wingR2',[0,0,-f*.12]);
   P('neck2',[Math.sin(t*1.2)*.05,Math.sin(t*.9)*.08,0]);P('neck3',[Math.sin(t*1.2-.5)*.06,Math.sin(t*.9-.5)*.1,0]);P('neck4',[Math.sin(t*1.2-1)*.06,0,0]);
   P('tail1',[0,Math.sin(t*.8)*.15,0]);P('tail2',[0,Math.sin(t*.8-.6)*.2,0])},
  move(P,v){P('neck2',[0,0,.12*v]);P('wingL1',[0,.1*v,0]);P('wingR1',[0,.1*v,0])},
  // a1: death-ray sweep: rears up, head and neck sweep slowly across the whole width for the length of the sweep
  a1:{wind:{neck2:[-.25,0,0],neck3:[-.2,0,0],head:[-.35,0,0],wingL1:[0,0,.45],wingR1:[0,0,-.45]},strike:{neck2:[.15,0,0],neck3:[.2,0,0],head:[.35,0,0],wingL1:[0,0,.2],wingR1:[0,0,-.2]},inT:.15,hold:1.3,out:.5,sweep:1.3},
  // a2: ring storm: wings flare full width and snap down
  a2:{wind:{wingL1:[0,0,.7],wingR1:[0,0,-.7],wingL2:[0,0,.35],wingR2:[0,0,-.35],neck2:[-.15,0,0]},strike:{wingL1:[0,0,-.5],wingR1:[0,0,.5],wingL2:[0,0,-.3],wingR2:[0,0,.3],neck2:[.1,0,0]},inT:.08,hold:.2,out:.45},
  // a3: hunting bites: rapid head jabs toward the pilot, one per shot
  a3:{wind:{neck2:[-.3,0,0],head:[-.3,0,0],wingL1:[0,0,.6],wingR1:[0,0,-.6]},strike:{neck2:[.35,0,0],neck3:[.3,0,0],head:[.4,0,0],wingL1:[0,.3,-.3],wingR1:[0,-.3,.3],tail1:[.3,0,0]},inT:.1,hold:.7,out:.5},
  roar:{neck2:[-.3,0,0],neck3:[-.3,0,0],head:[-.55,0,0],wingL1:[0,0,.75],wingR1:[0,0,-.75],wingL2:[0,0,.35],wingR2:[0,0,-.35]},
  hit:{neck3:[-.15,.1,0],head:[-.25,0,0]},enter:{wingL1:[0,0,.8],wingR1:[0,0,-.8],head:[-.3,0,0]},
  die:{neck2:[.5,0,0],neck3:[.5,0,0],head:[.7,0,0],wingL1:[0,0,-.7],wingR1:[0,0,.7]},look:'head'},

 mantis:{file:'boss_mantis',name:'The Solvarion',rigid:1,pivot:[.07,.34,0],h:8.6,yo:.45,pitch:.08,col:0xffb030,ry:0,rim:.75,
  // ECLIPSE NEMESIS // The Solvarion. SOLID model (no bones): halo, cape and greatsword are welded to the body, so they move only as one piece with it
  marks:{halo:[.11,.86,-.12],blade:[-.32,.22,.15]},
  idle(P,t,c){P('body',[Math.sin(t*1.1)*.025,Math.sin(t*.5)*.09,Math.sin(t*.8)*.03]);P('mover',[0,Math.sin(t*1.3)*.015,0])},
  move(P,v){P('body',[0,0,-.08*v])},
  a1:{wind:{body:[-.14,0,0],mover:[0,.05,0]},strike:{body:[.1,0,0],mover:[0,.02,0]},inT:.08,hold:.9,out:.5},
  a2:{wind:{body:[0,-.55,.2],mover:[.03,0,0]},strike:{body:[.06,.55,-.22],mover:[-.04,-.02,0]},inT:.06,hold:.5,out:.5},
  a3:{wind:{body:[-.22,0,0],mover:[0,.2,0]},strike:{body:[.3,0,0],mover:[0,-.06,0]},inT:.07,hold:.6,out:.5},
  roar:{body:[-.25,0,0],mover:[0,.06,0]},hit:{body:[-.1,.1,.04]},enter:{mover:[0,.35,0],body:[-.2,0,0]},
  die:{body:[.55,0,.35]},look:'body'},

 hive:{file:'boss_hive',name:'The Deathstalker',pw:'Venom volleys, endless broods and twin stinger beams',h:5.6,yo:.44,pitch:.55,col:0xffa020,ry:0,
  idle(P,t,c){const k=c.rage?1.6:1;['FL','BL','FR','BR'].forEach((s,i)=>{const ph=t*3*k+i*1.6;P('leg'+s,[0,Math.sin(ph)*.12,Math.cos(ph)*.08*(i<2?1:-1)]);P('shin'+s,[0,0,Math.sin(ph+.6)*.1*(i<2?1:-1)])});
   P('tail2',[Math.sin(t*1.4)*.06,Math.sin(t*.9)*.1,0]);P('tail3',[Math.sin(t*1.4-.5)*.07,0,0]);P('tail4',[Math.sin(t*1.4-1)*.08,0,0]);P('sting',[Math.sin(t*2.2)*.15,0,0]);P('head',[0,Math.sin(t*1.3)*.08,0])},
  move(P,v,t){P('hips',[0,0,-.12*v]);P('tail2',[0,-.2*v,0])},
  // a1: venom volley: the stinger pumps and spits
  a1:{wind:{tail3:[-.25,0,0],tail4:[-.25,0,0],sting:[-.35,0,0]},strike:{tail3:[.25,0,0],tail4:[.3,0,0],sting:[.55,0,0]},inT:.06,hold:.08,out:.3},
  // a2: brood release: rears up on its back legs, front legs splayed
  a2:{wind:{tail2:[0,.45,0],tail3:[-.2,.2,0],hips:[0,0,.12]},strike:{tail2:[0,-.6,0],tail3:[.2,-.3,0],sting:[.3,0,0],hips:[0,0,-.15]},inT:.12,hold:.6,out:.4},
  // a3: twin stinger beams: two heavy stabs downward
  a3:{wind:{hips:[.15,0,0],legFL:[0,0,.2],legFR:[0,0,-.2]},strike:{hips:[-.4,0,0],legFL:[0,0,.5],legFR:[0,0,-.5],head:[-.3,0,0],tail2:[.3,0,0],sting:[.5,0,0]},inT:.2,hold:.5,out:.5},
  roar:{hips:[-.35,0,0],head:[-.4,0,0],legFL:[0,0,.6],legFR:[0,0,-.6],tail3:[-.3,0,0],sting:[-.5,0,0]},
  hit:{hips:[.1,0,.08],tail3:[-.2,0,0]},enter:{legFL:[0,0,.5],legFR:[0,0,-.5],legBL:[0,0,.4],legBR:[0,0,-.4],sting:[-.4,0,0]},
  die:{hips:[0,0,2.6],legFL:[0,0,-.6],legFR:[0,0,.6],legBL:[0,0,-.6],legBR:[0,0,.6],tail3:[.5,0,0],sting:[.6,0,0]},look:'head'},

 prism:{file:'boss_prism',name:'Nyxarion',rigid:1,pivot:[.06,.44,0],parts:{crescent:[0,0,-.05]},h:9,yo:.46,pitch:.06,col:0xa050ff,ry:0,rim:.8,
  // NYXARION NEMESIS // The Violet Eclipse. SOLID model; the great crescent is a truly separate piece, so it alone turns on its own damped orbital pivot
  marks:{scythe:[-.34,.5,.08]},
  idle(P,t,c){P('body',[Math.sin(t*1.2)*.02,Math.sin(t*.45)*.1,Math.sin(t*.7)*.025]);P('mover',[0,Math.sin(t*1.1)*.015,0]);P('crescent',[0,0,Math.sin(t*.35)*.14+(c.rage?Math.sin(t*1.6)*.1:0)])},
  move(P,v){P('body',[0,0,-.08*v]);P('crescent',[0,0,-.2*v])},
  a1:{wind:{body:[-.1,0,0],crescent:[0,0,.55],mover:[0,.04,0]},strike:{body:[.08,0,0],crescent:[0,0,-.4]},inT:.1,hold:.6,out:.5},
  a2:{wind:{body:[0,-.6,.15]},strike:{body:[.05,.6,-.2],mover:[-.05,-.02,0],crescent:[0,0,.3]},inT:.05,hold:.45,out:.45},
  a3:{wind:{body:[-.2,0,0],mover:[0,.15,0],crescent:[0,0,.6]},strike:{body:[.25,.3,0],mover:[0,-.05,0],crescent:[0,0,-.55]},inT:.07,hold:.6,out:.5},
  roar:{body:[-.22,0,0],mover:[0,.05,0],crescent:[0,0,.5]},hit:{body:[-.1,.1,.04],crescent:[0,0,.12]},enter:{mover:[0,.35,0],crescent:[0,0,.6]},
  die:{body:[.5,0,-.35],crescent:[0,0,-.5]},look:'body'},

 colossus:{file:'boss_colossus',name:'Bone Butcher',rigid:1,pivot:[-.07,.42,0],h:8.2,yo:.5,pitch:.08,col:0xff3040,ry:0,rim:.6,
  // BONE BUTCHER // The Flesh Harvester. SOLID model: cleaver, gauntlets and apron are welded to the body; heavy, slow, weighty whole-body moves
  marks:{cleaver:[.32,.25,.05],fist:[-.38,.42,.1]},
  idle(P,t,c){const k=c.rage?2:1.3;P('body',[.04+Math.sin(t*k)*.03,Math.sin(t*.5)*.08,Math.sin(t*1.1)*.035]);P('mover',[0,Math.abs(Math.sin(t*k))*.012,0])},
  move(P,v,t){P('body',[.05*Math.abs(v),0,-.08*v+Math.sin(t*4.5)*.04*Math.abs(v)]);P('mover',[0,Math.abs(Math.sin(t*4.5))*.02*Math.abs(v),0])},
  a1:{wind:{body:[-.28,0,-.14],mover:[0,.06,0]},strike:{body:[.38,0,.06],mover:[0,-.05,0]},inT:.06,hold:.4,out:.5},
  a2:{wind:{body:[.22,.35,0],mover:[0,-.03,0]},strike:{body:[.32,-.12,0],mover:[0,-.02,0]},inT:.08,hold:.9,out:.5},
  a3:{wind:{body:[-.3,0,0],mover:[0,.16,0]},strike:{body:[.42,0,0],mover:[0,-.08,0]},inT:.07,hold:.6,out:.5},
  roar:{body:[-.3,0,0],mover:[0,.04,0]},hit:{body:[-.1,.12,.05]},enter:{mover:[0,.35,0],body:[.2,0,0]},
  die:{body:[.5,0,.4]},look:'body'},

 dreadnought:{file:'boss_dreadnought',name:'The Iron Juggernaut',pw:'Arm cannon barrages, missile salvos, the main gun',h:7.4,yo:.5,pitch:.06,col:0xff5030,ry:0,
  idle(P,t,c){const b=Math.sin(t*1.1);P('chest',[b*.015,Math.sin(t*.4)*.04,0]);P('head',[0,Math.sin(t*.6)*.18,0]);
   P('shoulderL',[-.1,0,.06]);P('shoulderR',[-.1,0,-.06]);P('elbowL',[-.35+b*.03,0,0]);P('elbowR',[-.35-b*.03,0,0]);P('thighL',[Math.sin(t*.9)*.03,0,0]);P('thighR',[-Math.sin(t*.9)*.03,0,0])},
  move(P,v,t){const g=Math.sin(t*5);P('thighL',[g*.2*Math.abs(v),0,0]);P('kneeL',[Math.max(0,g)*.3*Math.abs(v),0,0]);P('thighR',[-g*.2*Math.abs(v),0,0]);P('kneeR',[Math.max(0,-g)*.3*Math.abs(v),0,0]);P('chest',[0,0,-.04*v])},
  // a1: arm-cannon barrage: both arms aimed down at the pilot, each shot kicks the arms back
  a1:{wind:{shoulderR:[-1.15,0,-.1],elbowR:[-.25,0,0],chest:[0,-.2,0]},strike:{shoulderR:[-1.1,0,-.1],elbowR:[-.35,0,0],chest:[-.05,.25,0]},inT:.05,hold:1.4,out:.4,aim:'shoulderR'},
  // a2: missile salvo: shoulders hunch, chest opens up and back
  a2:{wind:{chest:[.15,0,0],shoulderL:[0,0,-.2],shoulderR:[0,0,.2]},strike:{chest:[-.3,0,0],head:[-.2,0,0],shoulderL:[.3,0,.45],shoulderR:[.3,0,-.45]},inT:.15,hold:.6,out:.5},
  // a3: main gun: braced wide stance, right arm locked on the pilot, heavy recoil when the beam lands
  a3:{wind:{thighL:[0,0,.25],thighR:[0,0,-.25],shoulderR:[-1.5,0,-.05],elbowR:[0,0,0],chest:[.1,0,0]},strike:{thighL:[0,0,.25],thighR:[0,0,-.25],shoulderR:[-1.15,0,-.05],elbowR:[-.3,0,0],chest:[-.2,0,0],head:[-.15,0,0]},inT:.6,hold:.4,out:.6,aim:'shoulderR'},
  roar:{shoulderL:[-.5,0,.8],shoulderR:[-.5,0,-.8],elbowL:[-.9,0,0],elbowR:[-.9,0,0],chest:[-.25,0,0],head:[-.3,0,0]},
  hit:{chest:[-.08,.08,0],head:[-.15,0,0]},enter:{thighL:[-.4,0,0],kneeL:[.6,0,0],thighR:[-.2,0,0],kneeR:[.4,0,0],shoulderL:[0,0,.4],shoulderR:[0,0,-.4]},
  die:{chest:[.4,0,.3],head:[.5,0,0],shoulderL:[.3,0,-.1],shoulderR:[.5,0,.1],elbowL:[-.8,0,0],thighL:[-.9,0,0],kneeL:[1.4,0,0],thighR:[-.4,0,0],kneeR:[.9,0,0]},look:'head'},
};
NBM.D=D;
NBM.has=id=>!!D[id];
NBM.ready=id=>!!(D[id]&&A&&A.MOD[D[id].file]);
NBM.files=()=>Object.values(D).map(d=>d.file);

/* clone a skinned scene with its own skeleton */
function cloneSk(src){if(window.NB&&NB.cloneSkinned)return NB.cloneSkinned(src);return src.clone(true)}

NBM.build=(g,P,id,e)=>{const d=D[id],T3=T(),src=A.MOD[d.file];const m=cloneSk(src);const bones={},mats=[];
 m.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isMesh){o.frustumCulled=false;o.material=o.material.clone();o.material.skinning=!!o.isSkinnedMesh;o.material.envMapIntensity=1.1;
   if(o.material.emissive){o.material.emissive.setRGB(0,0,0)}mats.push(o.material)}});
 const holder=new T3.Group(),s=d.h/(e.m.scale.x||3.2);holder.add(m);m.scale.setScalar(s);m.position.y=-d.yo*s;holder.rotation.x=d.pitch;holder.rotation.y=d.ry||0;g.add(holder);
 // SOLID mode: the mesh has no bones and is never deformed, so it cannot stretch. The whole body leans and twists on one
 // pivot (body), travels on a mover (lunges, rises, slams), and only truly separate pieces (crescent) turn on their own pivot.
 if(d.rigid){const pv=d.pivot||[0,.45,0],mover=new T3.Group(),body=new T3.Group();holder.remove(m);holder.add(mover);mover.add(body);body.add(m);
  body.position.set(pv[0]*s,(pv[1]-d.yo)*s,pv[2]*s);m.position.set(-pv[0]*s,-pv[1]*s,-pv[2]*s);mover.name='mover';body.name='body';bones.mover=mover;bones.body=body;
  for(const k in (d.parts||{})){const o=m.getObjectByName(k);if(o){const off=d.parts[k];if(off)o.position.add(new T3.Vector3(...off));bones[k]=o}}
  for(const k in (d.marks||{})){const o=new T3.Object3D();o.position.set(...d.marks[k]);m.add(o);(P.marks||(P.marks={}))[k]=o}}
 const rest={};for(const k in bones)rest[k]=bones[k].rotation.clone();
 const U={uRim:{value:new T3.Color(d.col)},uRimK:{value:d.rim??.55},uFade:{value:d.fade||0},uGhost:{value:1},uY0:{value:0},uYH:{value:1}};
 // height range of the mesh as the shader sees it (positions may be quantized), so the fade works in 0..1 body height
 m.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position){const a=o.geometry.attributes.position,arr=a.array,k=a.normalized?(arr instanceof Int16Array?32767:arr instanceof Uint16Array?65535:arr instanceof Int8Array?127:arr instanceof Uint8Array?255:1):1;
   let lo=1e9,hi=-1e9;const st=a.data?a.data.stride:a.itemSize,of=a.offset||0;for(let i=0;i<a.count;i++){const y=arr[i*st+of+1]/k;if(y<lo)lo=y;if(y>hi)hi=y}U.uY0.value=lo;U.uYH.value=Math.max(1e-6,hi-lo)}});
 if(id!=='hydra')mats.forEach(mt=>{mt.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying float vLY;').replace('#include <begin_vertex>','#include <begin_vertex>\n vLY=position.y;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying float vLY;uniform vec3 uRim;uniform float uRimK,uFade,uGhost,uY0,uYH;')
    .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n float nz=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);\n if(uFade>0.0&&smoothstep(uFade*0.15,uFade,(vLY-uY0)/uYH)<nz)discard;\n if(uGhost<0.999&&uGhost<nz)discard;')
    .replace('#include <dithering_fragment>','#include <dithering_fragment>\n float rim=pow(1.0-clamp(abs(dot(normalize(normal),normalize(vViewPosition))),0.0,1.0),2.6);\n gl_FragColor.rgb+=uRim*rim*uRimK;')};mt.needsUpdate=true});
 // a cosmic leviathan should rise out of void fog, never stand on a flat base: soft fog swirls hide where the body fades out
 const fog=[];if(d.fogCols){for(let i=0;i<6;i++){const sm=new T3.SpriteMaterial({map:A.glowTex,color:d.fogCols[i%d.fogCols.length],transparent:true,opacity:.0,depthWrite:false,blending:T3.AdditiveBlending});
   const sp=new T3.Sprite(sm);sp.userData.k=i;holder.add(sp);fog.push(sp)}}
 P.rig={id,d,m,holder,bones,rest,mats,s,marks:P.marks||{},acc:{},ev:{t1:9,t2:9,t3:9},prev:{},hit:0,lhp:e.hp,vx:0,lx:e.x,ent:0,roar:0,t:0,sweepDir:1,U,fog,cur:{},ghost:1};
 return mats};

/* ---------- per-frame pose ---------- */
const add=(acc,k,v,w)=>{const a=acc[k]||(acc[k]=[0,0,0]);a[0]+=v[0]*w;a[1]+=v[1]*w;a[2]+=v[2]*w};
const addPose=(acc,pose,w)=>{if(!pose||!w)return;for(const k in pose)add(acc,k,pose[k],w)};
NBM.anim=(e,dt,P,ctx)=>{const R=P.rig;if(!R)return;const d=R.d,acc=R.acc;for(const k in acc){acc[k][0]=acc[k][1]=acc[k][2]=0}
 const rage=e.phase===2,sp=rage?1.35:1;R.t+=dt*sp;const t=R.t;const Pf=(k,v)=>add(acc,k,v,1);
 // velocity (from the boss's real movement)
 const vx=(e.x-R.lx)/Math.max(dt,1e-3);R.lx=e.x;R.vx=sm(R.vx,clamp(vx/8,-1,1),Math.min(1,dt*6));
 // damage flinch
 if(e.hp<R.lhp-e.max*.004)R.hit=1;R.lhp=e.hp;R.hit=Math.max(0,R.hit-dt*4);
 // timers → wind-up / strike
 const fired=[];
 for(const k of ['t1','t2','t3']){const v=e[k];if(typeof v!=='number')continue;if(R.prev[k]!=null&&v>R.prev[k]+.15){R.ev[k]=0;fired.push(k)}R.prev[k]=v;R.ev[k]+=dt}
 if(e.charge&&!R.chg){R.chg=1;R.ev.t2=0}else if(!e.charge)R.chg=0; // mantis dash shows its lunge for the whole dash
 const ent=e.entered?1:0;R.ent=sm(R.ent,ent,Math.min(1,dt*2));
 if(e.rageT>0)R.roar=Math.min(1,R.roar+dt*5);else R.roar=Math.max(0,R.roar-dt*1.5);
 d.idle(Pf,t,{rage});
 if(d.move)d.move(Pf,R.vx,t);
 const act=e.act;if(act){act.t+=dt;if(act.strike&&!act.fx){act.fx=1;R.sweepDir=-R.sweepDir;NBM.fx(e,R,act.k)}}
 ['a1','a2','a3'].forEach((ak,i)=>{const a=d[ak];if(!a)return;const tk='t'+(i+1),v=e[tk];
   let wind=(!act&&e.entered&&typeof v==='number'&&v>0&&v<W8)?ease(1-v/W8):0;
   let s=0;let x=R.ev[tk];if(act){if(act.k!==ak)return;if(!act.strike){wind=ease(Math.min(1,act.t/act.tele));x=-1}else{x=act.t}}if(a.repeat){const [gap,n]=a.repeat;for(let r=0;r<n;r++)s=Math.max(s,strk(x-r*gap,a.inT,a.hold,a.out))}else s=strk(x,a.inT,a.hold,a.out);
   if(ak==='a2'&&id2(e)==='mantis'&&e.charge)s=1;
   if(a.base&&(s>0||wind>0))addPose(acc,a.base,Math.max(s,wind)*.0);
   addPose(acc,a.wind,wind*(1-s));addPose(acc,a.strike,s);if(a.sel&&s>0)a.sel(Pf,s,e);
   if(a.sweep&&s>0){const k=clamp(x/a.sweep,0,1);Pf('neck3',[0,(k*2-1)*.5*R.sweepDir,0]);Pf('head',[0,(k*2-1)*.35*R.sweepDir,0])}
   if(a.aim&&s>0){const tg=tgt(),dx=tg?clamp((tg.x-e.x)/14,-1,1):0;Pf(a.aim,[0,0,dx*.5*(a.aim.endsWith('L')?1:1)])}
   if(!act&&fired.includes(tk)){R.sweepDir=-R.sweepDir;NBM.fx(e,R,ak)}});
 addPose(acc,d.roar,ease(R.roar));addPose(acc,d.hit,R.hit);addPose(acc,d.enter,1-R.ent);
 // look at the pilot
 const tg=tgt();if(tg&&d.look){Pf(d.look,[clamp((tg.y-e.y)/-30,-.25,.25)*.5,clamp((tg.x-e.x)/12,-.6,.6),0])}
 // write
 const kk=Math.min(1,dt*(R.id==='hydra'?60:14));
 for(const k in R.bones){const b=R.bones[k],r=R.rest[k],a=acc[k]||[0,0,0],c=R.cur[k]||(R.cur[k]=[0,0,0]),L=R.id==='hydra'?null:(R.lim||(R.lim={}))[k]||(R.lim[k]=limOf(R.id,k));
   for(let j=0;j<3;j++){const tv=L?clamp(a[j],-L[j],L[j]):a[j];c[j]+=(tv-c[j])*kk}if(k==='mover')b.position.set(c[0]*R.s,c[1]*R.s,c[2]*R.s);else b.rotation.set(r.x+c[0],r.y+c[1],r.z+c[2])}
 // whole-body motion: hover, lean into movement, recoil on hits, shake while enraged
 const H=R.holder,hov=Math.sin(t*1.7)*.06;H.position.set(0,hov,0);H.rotation.set(d.pitch+(ctx?ctx.L*.12:0)-R.hit*.05,(d.ry||0)+R.vx*.35+(tg?clamp((tg.x-e.x)*.015,-.25,.25):0),-R.vx*.12+(R.hit?(Math.random()-.5)*.06:0));
 if(e.rageT>0){H.position.x+=(Math.random()-.5)*.06;H.position.y+=(Math.random()-.5)*.06}
 // emissive: phase 2 burns in the boss's colour, a flash on hits
 if(R.U){R.ghost=sm(R.ghost,e.fade?.12:1,Math.min(1,dt*8));R.U.uGhost.value=R.ghost;R.U.uRimK.value=(d.rim??.55)*(1+(rage?.5+.4*Math.sin(t*6):0)+R.hit*.6)}
 if(R.fog.length){const S=R.s;R.fog.forEach((f,i)=>{const a=t*.25+i*1.05,rr=(.3+.1*Math.sin(t*.7+i))*S;f.position.set(Math.cos(a)*rr,(.03+.04*Math.sin(t+i))*S-d.yo*S,Math.sin(a)*rr*.6+.15*S);
   f.scale.setScalar(S*(.75+.15*Math.sin(t*.9+i*2)));f.material.opacity=.6+.15*Math.sin(t*1.3+i)})}
 const glow=((rage?.16+.1*Math.sin(t*7):0)+R.hit*.22+R.roar*.18)*.8;R.mats.forEach(m=>{if(m.emissive)m.emissive.setRGB(((d.col>>16)&255)/255*glow,((d.col>>8)&255)/255*glow,(d.col&255)/255*glow)})};
const id2=e=>e.def&&e.def.id;
const LIM=[[/^shoulder/,[1.45,.5,1.05]],[/^elbow/,[1.4,.35,.35]],[/^hand/,[.6,.4,.4]],[/^thigh/,[.9,.35,.35]],[/^knee/,[1.3,.15,.15]],[/^foot/,[.5,.2,.2]],
 [/^(spine|chest)$/,[.45,.6,.3]],[/^(neck|head)$/,[.6,.75,.35]],[/^hips$/,[.5,.35,.4]],[/^(tail|wing|leg|shin|neck\d|sting)/,[.7,.7,.8]],[/^sword$/,[.3,.3,.3]],[/^halo$/,[.4,.4,99]],[/^crescent$/,[.5,.5,3.2]],[/^(cape|apron)/,[.5,.25,.3]],[/^(scythe|cleaver)$/,[.2,.2,.2]],[/^body$/,[.55,.9,.5]],[/^mover$/,[.6,.6,.6]]];
const LIMBY={prism:{shoulder:[1.5,.45,.75]},colossus:{shoulder:[1.4,.35,.5],elbow:[1.1,.2,.2],hand:[.35,.25,.25]},mantis:{shoulder:[1.55,.45,.6],hand:[.4,.3,.35]}};
function limOf(id,k){const o=LIMBY[id];if(o)for(const p in o)if(k.startsWith(p))return o[p];for(const[r,v]of LIM)if(r.test(k))return v;return[.8,.8,.8]}
function tgt(){try{const ps=A.players.filter(p=>p.alive!==false);return ps[0]||null}catch(_){return null}}

/* attack-fire effect from the body part that delivers it */
const FXP={mantis:{a1:'halo',a2:'blade',a3:'blade'},prism:{a1:'crescent',a2:'scythe',a3:'scythe'},colossus:{a1:'cleaver',a2:'fist',a3:'cleaver'},
 _old:{hydra:{a1:null,a2:'head',a3:'head'},reaper:{a1:'handR',a2:'chest',a3:'handL'},gazer:{a1:'head',a2:'wingL2',a3:'head'},mantis:{a1:'halo',a2:'sword',a3:'sword'},
 hive:{a1:'sting',a2:'head',a3:'sting'},prism:{a1:'crescent',a2:'scythe',a3:'scythe'},colossus:{a1:'cleaver',a2:'handR',a3:'cleaver'},dreadnought:{a1:'handR',a2:'chest',a3:'handR'}}};
Object.assign(FXP,{hydra:FXP._old.hydra,reaper:FXP._old.reaper,gazer:FXP._old.gazer,hive:FXP._old.hive,dreadnought:FXP._old.dreadnought});
const tmpV=()=>new (T().Vector3)();
NBM.fx=(e,R,ak)=>{try{const id=R.id,bn=(FXP[id]||{})[ak];let b=bn&&(R.marks[bn]||R.bones[bn]);if(id==='hydra'&&ak==='a1'){const g=['tailR3','tailM3','tailL3'][((e.hk||0)%3+3)%3];b=R.bones[g]}
  if(!b)return;const p=b.getWorldPosition(tmpV());A.burst(p.x,p.y,R.d.col,A.LOW()?6:12,5);if(id==='hydra'&&ak==='a1'){const q=R.bones[['tailR3','tailM3','tailL3'][((e.hk||0)%3+3)%3]].getWorldPosition(tmpV());A.burst(q.x,q.y,0xffc040,6,3)}}catch(_){}};

/* ---------- death: the body is kept after the boss is removed and plays its own collapse ---------- */
const dying=[];
NBM.death=(e)=>{const P=e.nbP,R=P&&P.rig;if(!R||R.dead)return;R.dead=1;const T3=T(),H=R.holder;
 // move the body into the scene at its current world transform so it outlives the boss object
 H.updateMatrixWorld(true);const wm=H.matrixWorld.clone();A.scene.add(H);wm.decompose(H.position,H.quaternion,H.scale);
 R.mats.forEach(m=>{m.transparent=true;m.depthWrite=true});
 dying.push({R,t:0,t0:performance.now(),x:e.x,y:e.y});if(!NBM._raf)NBM._raf=requestAnimationFrame(tick)};
let lastT=0;
function tick(now){const dt=Math.min(.05,lastT?(now-lastT)/1000:.016);lastT=now;
 for(let i=dying.length-1;i>=0;i--){const o=dying[i],R=o.R,d=R.d;o.t=(now-o.t0)/1000;const k=ease(o.t/1.1);
  for(const n in R.bones){const b=R.bones[n],r=R.rest[n],p=d.die[n];const j=(Math.random()-.5)*.08*(1-k);if(p)b.rotation.set(r.x+p[0]*k+j,r.y+p[1]*k+j,r.z+p[2]*k);}
  R.holder.position.y-=dt*(o.t>.6?6:1.2);R.holder.rotation.z+=dt*.25;
  if(o.t>.25&&Math.random()<.5){try{const bn=Object.keys(R.bones),b=R.bones[bn[Math.floor(Math.random()*bn.length)]],p=b.getWorldPosition(tmpV());A.burst(p.x,p.y,R.d.col,A.LOW()?3:6,4)}catch(_){}}
  const fade=o.t<1?1:Math.max(0,1-(o.t-1)/.8);R.mats.forEach(m=>{m.opacity=fade;if(m.emissive)m.emissive.setRGB(((d.col>>16)&255)/255*(1-fade)*1.5,((d.col>>8)&255)/255*(1-fade)*1.5,(d.col&255)/255*(1-fade)*1.5)});
  if(o.t>=1.8){A.scene.remove(R.holder);R.mats.forEach(m=>m.dispose());dying.splice(i,1)}}
 NBM._raf=dying.length?requestAnimationFrame(tick):0;if(!dying.length)lastT=0}
NBM.dyingCount=()=>dying.length;
})();
