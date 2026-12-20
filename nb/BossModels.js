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

 reaper:{file:'boss_reaper',name:'The Spectral Revenant',pw:'Phantom sweeps, soul seekers, death marks',h:9,yo:.5,pitch:.08,col:0xa070ff,ry:0,
  idle(P,t,c){const b=Math.sin(t*1.2);P('chest',[b*.03,Math.sin(t*.5)*.06,0]);P('head',[Math.sin(t*.8)*.06,Math.sin(t*.6)*.12,0]);
   P('shoulderL',[Math.sin(t*1.1)*.08,0,.12+b*.05]);P('shoulderR',[Math.sin(t*1.1+1)*.08,0,-.12-b*.05]);P('elbowL',[-.25+Math.sin(t*1.3)*.1,0,0]);P('elbowR',[-.25+Math.sin(t*1.3+1)*.1,0,0]);
   P('tail1',[Math.sin(t*1.7)*.08,0,Math.sin(t*1.3)*.07]);P('tail2',[Math.sin(t*1.7-.7)*.1,0,Math.sin(t*1.3-.7)*.09]);P('tail3',[Math.sin(t*1.7-1.4)*.12,0,Math.sin(t*1.3-1.4)*.1])},
  move(P,v){P('tail1',[.12*Math.abs(v),0,-.15*v]);P('tail2',[.1*Math.abs(v),0,-.15*v]);P('chest',[0,0,-.06*v])},
  // a1: phantom sweep: right arm wound high across the body, then scythes down across the front
  a1:{wind:{shoulderR:[-.3,0,1.6],elbowR:[-.6,0,0],chest:[0,.35,0],head:[0,.25,0]},strike:{shoulderR:[-1.1,0,-.9],elbowR:[-.15,0,0],chest:[.1,-.45,0],head:[0,-.2,0]},inT:.1,hold:.25,out:.45},
  // a2: vanishes and reappears: arms cross over the chest and fling open
  a2:{wind:{shoulderL:[-.9,0,-.6],shoulderR:[-.9,0,.6],elbowL:[-1.4,0,0],elbowR:[-1.4,0,0],chest:[.25,0,0],head:[.3,0,0]},strike:{shoulderL:[0,0,1.4],shoulderR:[0,0,-1.4],chest:[-.25,0,0],head:[-.3,0,0]},inT:.08,hold:.3,out:.5,flash:1},
  // a3: death mark: points a finger at the pilot
  a3:{wind:{shoulderL:[-.4,0,.3]},strike:{shoulderL:[-1.4,0,.15],elbowL:[0,0,0],handL:[-.2,0,0],head:[.1,0,0]},inT:.15,hold:.6,out:.4,aim:'shoulderL'},
  roar:{shoulderL:[-.2,0,1.5],shoulderR:[-.2,0,-1.5],elbowL:[-.3,0,0],elbowR:[-.3,0,0],chest:[-.3,0,0],head:[-.45,0,0],tail1:[-.3,0,0]},
  hit:{chest:[-.15,0,.08],head:[-.25,0,0]},enter:{shoulderL:[0,0,1],shoulderR:[0,0,-1],chest:[-.15,0,0],head:[-.3,0,0]},
  die:{chest:[.4,0,.2],head:[.6,0,.2],shoulderL:[.3,0,.2],shoulderR:[.2,0,-.3],tail1:[.4,0,0]},look:'head'},

 gazer:{file:'boss_gazer',name:'The Abyssal Drake',pw:'Sweeping death rays, ring storms and a hunting stare',h:7.6,yo:.48,pitch:.18,col:0xff2a3a,ry:0,
  idle(P,t,c){const f=Math.sin(t*(c.rage?2.4:1.6));P('wingL1',[0,0,f*.18]);P('wingR1',[0,0,-f*.18]);P('wingL2',[0,0,f*.12]);P('wingR2',[0,0,-f*.12]);
   P('neck2',[Math.sin(t*1.2)*.05,Math.sin(t*.9)*.08,0]);P('neck3',[Math.sin(t*1.2-.5)*.06,Math.sin(t*.9-.5)*.1,0]);P('neck4',[Math.sin(t*1.2-1)*.06,0,0]);
   P('tail1',[0,Math.sin(t*.8)*.15,0]);P('tail2',[0,Math.sin(t*.8-.6)*.2,0])},
  move(P,v){P('neck2',[0,0,.12*v]);P('wingL1',[0,.1*v,0]);P('wingR1',[0,.1*v,0])},
  // a1: death-ray sweep: rears up, head and neck sweep slowly across the whole width for the length of the sweep
  a1:{wind:{neck2:[-.2,0,0],neck3:[-.2,0,0],head:[-.35,0,0],wingL1:[0,0,.5],wingR1:[0,0,-.5]},strike:{neck3:[.15,0,0],head:[.35,0,0]},inT:.15,hold:1.5,out:.5,sweep:1.8},
  // a2: ring storm: wings flare full width and snap down
  a2:{wind:{wingL1:[0,0,.75],wingR1:[0,0,-.75],wingL2:[0,0,.4],wingR2:[0,0,-.4],neck2:[-.15,0,0]},strike:{wingL1:[0,0,-.55],wingR1:[0,0,.55],wingL2:[0,0,-.3],wingR2:[0,0,.3],neck2:[.1,0,0]},inT:.08,hold:.15,out:.45},
  // a3: hunting bites: rapid head jabs toward the pilot, one per shot
  a3:{wind:{neck3:[-.2,0,0],head:[-.2,0,0]},strike:{neck3:[.25,0,0],neck4:[.25,0,0],head:[.35,0,0]},inT:.06,hold:.05,out:.12,repeat:[.14,5]},
  roar:{neck2:[-.3,0,0],neck3:[-.3,0,0],head:[-.6,0,0],wingL1:[0,0,.8],wingR1:[0,0,-.8],wingL2:[0,0,.4],wingR2:[0,0,-.4]},
  hit:{neck3:[-.15,.1,0],head:[-.25,0,0]},enter:{wingL1:[0,0,.8],wingR1:[0,0,-.8],head:[-.3,0,0]},
  die:{neck2:[.5,0,0],neck3:[.5,0,0],head:[.7,0,0],wingL1:[0,0,-.7],wingR1:[0,0,.7]},look:'head'},

 mantis:{file:'boss_mantis',name:'The Starblade Paladin',pw:'Lightning dashes and slicing starblade waves',h:8.4,yo:.5,pitch:.06,col:0x4fd8ff,ry:0,
  idle(P,t,c){const b=Math.sin(t*1.8);P('chest',[b*.025,Math.sin(t*.7)*.08,0]);P('head',[0,Math.sin(t*.9)*.1,0]);
   P('shoulderR',[-.35+b*.04,0,-.25]);P('elbowR',[-.55,0,0]);P('handR',[.1,0,0]);P('shoulderL',[-.1,0,.15]);P('elbowL',[-.3,0,0]);
   P('thighL',[-.15+Math.sin(t*1.4)*.05,0,0]);P('kneeL',[.3,0,0]);P('thighR',[-.05+Math.sin(t*1.4+1)*.05,0,0]);P('kneeR',[.15,0,0])},
  move(P,v,t){P('chest',[0,0,-.1*v]);P('thighL',[.1*v,0,0]);P('thighR',[-.1*v,0,0])},
  // a1: starblade wave: huge horizontal sweep of the sword across the front
  a1:{wind:{shoulderR:[-.6,0,1.3],elbowR:[-.9,0,0],chest:[0,.55,0],head:[0,.2,0]},strike:{shoulderR:[-1.3,0,-1.1],elbowR:[-.1,0,0],chest:[0,-.6,0],head:[0,-.2,0]},inT:.08,hold:.2,out:.45},
  // a2: lightning lunge (the dash): sword thrust straight ahead, body stretched
  a2:{wind:{shoulderR:[.5,0,0],elbowR:[-1.4,0,0],chest:[-.2,0,0],thighL:[-.6,0,0],kneeL:[.9,0,0]},strike:{shoulderR:[-1.6,0,-.1],elbowR:[0,0,0],chest:[.3,0,0],thighR:[.5,0,0],thighL:[-.4,0,0]},inT:.1,hold:.9,out:.5},
  // a3: twin cross-slash: an X cut, down-left then down-right
  a3:{wind:{shoulderR:[-.9,0,-1.6],elbowR:[-.6,0,0],shoulderL:[-.6,0,.9]},strike:{shoulderR:[-1.2,0,1.0],elbowR:[-.2,0,0],chest:[.15,.4,0]},inT:.08,hold:.15,out:.4},
  roar:{shoulderR:[-.2,0,-.3],elbowR:[-2.2,0,0],shoulderL:[0,0,1.2],chest:[-.3,0,0],head:[-.4,0,0]},
  hit:{chest:[-.15,.15,0],head:[-.2,0,0]},enter:{shoulderR:[-2.5,0,0],elbowR:[-.2,0,0],thighL:[-.4,0,0],kneeL:[.8,0,0],head:[-.2,0,0]},
  die:{chest:[.5,0,.15],head:[.5,0,0],shoulderR:[.3,0,-.2],shoulderL:[.3,0,.2],thighL:[-.8,0,0],kneeL:[1.2,0,0],thighR:[-.6,0,0],kneeR:[1,0,0]},look:'head'},

 hive:{file:'boss_hive',name:'The Deathstalker',pw:'Venom volleys, endless broods and twin stinger beams',h:6.4,yo:.44,pitch:.55,col:0xffa020,ry:0,
  idle(P,t,c){const k=c.rage?1.6:1;['FL','BL','FR','BR'].forEach((s,i)=>{const ph=t*3*k+i*1.6;P('leg'+s,[0,Math.sin(ph)*.12,Math.cos(ph)*.08*(i<2?1:-1)]);P('shin'+s,[0,0,Math.sin(ph+.6)*.1*(i<2?1:-1)])});
   P('tail2',[Math.sin(t*1.4)*.06,Math.sin(t*.9)*.1,0]);P('tail3',[Math.sin(t*1.4-.5)*.07,0,0]);P('tail4',[Math.sin(t*1.4-1)*.08,0,0]);P('sting',[Math.sin(t*2.2)*.15,0,0]);P('head',[0,Math.sin(t*1.3)*.08,0])},
  move(P,v,t){P('hips',[0,0,-.12*v]);P('tail2',[0,-.2*v,0])},
  // a1: venom volley: the stinger pumps and spits
  a1:{wind:{tail3:[-.25,0,0],tail4:[-.25,0,0],sting:[-.35,0,0]},strike:{tail3:[.25,0,0],tail4:[.3,0,0],sting:[.55,0,0]},inT:.06,hold:.08,out:.3},
  // a2: brood release: rears up on its back legs, front legs splayed
  a2:{wind:{hips:[.15,0,0],legFL:[0,0,.2],legFR:[0,0,-.2]},strike:{hips:[-.4,0,0],legFL:[0,0,.55],legFR:[0,0,-.55],head:[-.3,0,0],tail2:[.3,0,0]},inT:.2,hold:.5,out:.5},
  // a3: twin stinger beams: two heavy stabs downward
  a3:{wind:{tail2:[-.35,0,0],tail3:[-.4,0,0],sting:[-.5,0,0]},strike:{tail2:[.25,0,0],tail3:[.55,0,0],tail4:[.5,0,0],sting:[.8,0,0]},inT:.07,hold:.1,out:.25,repeat:[.35,2]},
  roar:{hips:[-.35,0,0],head:[-.4,0,0],legFL:[0,0,.6],legFR:[0,0,-.6],tail3:[-.3,0,0],sting:[-.5,0,0]},
  hit:{hips:[.1,0,.08],tail3:[-.2,0,0]},enter:{legFL:[0,0,.5],legFR:[0,0,-.5],legBL:[0,0,.4],legBR:[0,0,-.4],sting:[-.4,0,0]},
  die:{hips:[0,0,2.6],legFL:[0,0,-.6],legFR:[0,0,.6],legBL:[0,0,-.6],legBR:[0,0,.6],tail3:[.5,0,0],sting:[.6,0,0]},look:'head'},

 prism:{file:'boss_prism',name:'The Gilded Warlord',pw:'Splitting crystal orbs, refracted laser fans, light pillars',h:8.8,yo:.5,pitch:.06,col:0xffd060,ry:0,
  idle(P,t,c){const b=Math.sin(t*1.3);P('chest',[b*.02,Math.sin(t*.45)*.05,0]);P('head',[-.05,Math.sin(t*.7)*.12,0]);
   P('shoulderL',[0,0,.18+b*.03]);P('shoulderR',[0,0,-.18-b*.03]);P('elbowL',[-.3,0,0]);P('elbowR',[-.3,0,0]);P('thighL',[Math.sin(t*1.1)*.04,0,0]);P('thighR',[Math.sin(t*1.1+1.4)*.04,0,0])},
  move(P,v){P('chest',[0,0,-.08*v]);P('head',[0,-.1*v,0])},
  // a1: crystal orbs: both fists punched forward together
  a1:{wind:{shoulderL:[.4,0,.2],shoulderR:[.4,0,-.2],elbowL:[-1.6,0,0],elbowR:[-1.6,0,0],chest:[-.1,0,0]},strike:{shoulderL:[-1.4,0,.12],shoulderR:[-1.4,0,-.12],elbowL:[0,0,0],elbowR:[0,0,0],chest:[.15,0,0]},inT:.07,hold:.2,out:.4},
  // a2: laser fan: arms sweep open from the chest
  a2:{wind:{shoulderL:[-.9,0,-.5],shoulderR:[-.9,0,.5],elbowL:[-1.2,0,0],elbowR:[-1.2,0,0]},strike:{shoulderL:[-.6,0,1.5],shoulderR:[-.6,0,-1.5],elbowL:[0,0,0],elbowR:[0,0,0],chest:[-.15,0,0],head:[-.15,0,0]},inT:.1,hold:.3,out:.45},
  // a3: light pillars: raises the right fist to the sky, then smashes it down three times
  a3:{wind:{shoulderR:[-.2,0,-2.7],elbowR:[-.2,0,0],chest:[-.15,0,0],head:[-.3,0,0]},strike:{shoulderR:[-1.2,0,-.3],elbowR:[-.6,0,0],chest:[.25,0,0],head:[.15,0,0]},inT:.07,hold:.06,out:.12,repeat:[.15,3]},
  roar:{shoulderL:[-.3,0,1.6],shoulderR:[-.3,0,-1.6],elbowL:[-.5,0,0],elbowR:[-.5,0,0],chest:[-.3,0,0],head:[-.45,0,0]},
  hit:{chest:[-.12,-.1,0],head:[-.2,0,0]},enter:{shoulderL:[0,0,.6],shoulderR:[0,0,-.6],head:[-.2,0,0]},
  die:{chest:[.45,0,0],head:[.5,0,0],shoulderL:[.2,0,.4],shoulderR:[.2,0,-.4],thighL:[-.7,0,0],kneeL:[1.2,0,0],thighR:[-.7,0,0],kneeR:[1.2,0,0]},look:'head'},

 colossus:{file:'boss_colossus',name:'The Boneflayer',pw:'Flayer breath, bone rain, the risen dead',h:8.6,yo:.5,pitch:.1,col:0xff4060,ry:0,
  idle(P,t,c){const b=Math.sin(t*(c.rage?2.4:1.5));P('chest',[.05+b*.04,Math.sin(t*.6)*.07,0]);P('head',[Math.sin(t*1.7)*.07,Math.sin(t*.8)*.15,0]);
   P('shoulderL',[Math.sin(t*1.5)*.08,0,b*.06]);P('shoulderR',[Math.sin(t*1.5+1)*.08,0,-b*.06]);P('elbowL',[-.15+Math.sin(t*2.3)*.12,0,0]);P('elbowR',[-.15+Math.sin(t*2.3+1)*.12,0,0]);
   P('handL',[Math.sin(t*3.1)*.15,0,0]);P('handR',[Math.sin(t*3.1+2)*.15,0,0]);P('thighL',[Math.sin(t*1.2)*.05,0,0]);P('thighR',[Math.sin(t*1.2+1.5)*.05,0,0])},
  move(P,v){P('chest',[.08*Math.abs(v),0,-.1*v]);P('shoulderL',[.2*Math.abs(v),0,0]);P('shoulderR',[.2*Math.abs(v),0,0])},
  // a1: flayer breath: rears back, then thrusts the head forward and keeps breathing for the whole stream
  a1:{wind:{chest:[-.3,0,0],head:[-.5,0,0],shoulderL:[.4,0,.5],shoulderR:[.4,0,-.5]},strike:{chest:[.35,0,0],neck:[.2,0,0],head:[.35,0,0],shoulderL:[.3,0,.7],shoulderR:[.3,0,-.7]},inT:.12,hold:1.3,out:.5},
  // a2: bone rain: both claws raised to the sky
  a2:{wind:{shoulderL:[0,0,.6],shoulderR:[0,0,-.6]},strike:{shoulderL:[-.3,0,2.4],shoulderR:[-.3,0,-2.4],elbowL:[-.3,0,0],elbowR:[-.3,0,0],chest:[-.25,0,0],head:[-.5,0,0]},inT:.2,hold:.8,out:.5},
  // a3: the dead rise: claws slammed down into the void
  a3:{wind:{shoulderL:[-.5,0,1.8],shoulderR:[-.5,0,-1.8],chest:[-.2,0,0]},strike:{shoulderL:[-1,0,.2],shoulderR:[-1,0,-.2],elbowL:[-.2,0,0],elbowR:[-.2,0,0],chest:[.45,0,0],head:[.3,0,0]},inT:.08,hold:.35,out:.5},
  roar:{shoulderL:[-.2,0,1.3],shoulderR:[-.2,0,-1.3],chest:[-.35,0,0],head:[-.6,0,0],neck:[-.2,0,0]},
  hit:{chest:[-.18,.12,0],head:[-.25,.2,0]},enter:{shoulderL:[-.3,0,1.2],shoulderR:[-.3,0,-1.2],head:[-.3,0,0],thighL:[-.4,0,0],kneeL:[.7,0,0]},
  die:{chest:[.55,0,.25],head:[.6,.3,0],shoulderL:[.4,0,-.2],shoulderR:[.4,0,.2],thighL:[-.8,0,0],kneeL:[1.3,0,0],thighR:[-.5,0,0],kneeR:[1,0,0]},look:'head'},

 dreadnought:{file:'boss_dreadnought',name:'The Iron Juggernaut',pw:'Arm cannon barrages, missile salvos, the main gun',h:8,yo:.5,pitch:.06,col:0xff5030,ry:0,
  idle(P,t,c){const b=Math.sin(t*1.1);P('chest',[b*.015,Math.sin(t*.4)*.04,0]);P('head',[0,Math.sin(t*.6)*.18,0]);
   P('shoulderL',[-.1,0,.06]);P('shoulderR',[-.1,0,-.06]);P('elbowL',[-.35+b*.03,0,0]);P('elbowR',[-.35-b*.03,0,0]);P('thighL',[Math.sin(t*.9)*.03,0,0]);P('thighR',[-Math.sin(t*.9)*.03,0,0])},
  move(P,v,t){const g=Math.sin(t*5);P('thighL',[g*.2*Math.abs(v),0,0]);P('kneeL',[Math.max(0,g)*.3*Math.abs(v),0,0]);P('thighR',[-g*.2*Math.abs(v),0,0]);P('kneeR',[Math.max(0,-g)*.3*Math.abs(v),0,0]);P('chest',[0,0,-.04*v])},
  // a1: arm-cannon barrage: both arms aimed down at the pilot, each shot kicks the arms back
  a1:{wind:{shoulderL:[-1.1,0,.1],shoulderR:[-1.1,0,-.1],elbowL:[-.3,0,0],elbowR:[-.3,0,0]},strike:{shoulderL:[-.8,0,.1],shoulderR:[-.8,0,-.1],elbowL:[-.55,0,0],elbowR:[-.55,0,0],chest:[-.06,0,0]},inT:.04,hold:.05,out:.1,repeat:[.09,6],base:{shoulderL:[-1.1,0,.1],shoulderR:[-1.1,0,-.1]}},
  // a2: missile salvo: shoulders hunch, chest opens up and back
  a2:{wind:{chest:[.15,0,0],shoulderL:[0,0,-.2],shoulderR:[0,0,.2]},strike:{chest:[-.3,0,0],head:[-.2,0,0],shoulderL:[.3,0,.45],shoulderR:[.3,0,-.45]},inT:.15,hold:.6,out:.5},
  // a3: main gun: braced wide stance, right arm locked on the pilot, heavy recoil when the beam lands
  a3:{wind:{thighL:[0,0,.25],thighR:[0,0,-.25],shoulderR:[-1.5,0,-.05],elbowR:[0,0,0],chest:[.1,0,0]},strike:{thighL:[0,0,.25],thighR:[0,0,-.25],shoulderR:[-1.15,0,-.05],elbowR:[-.3,0,0],chest:[-.2,0,0],head:[-.15,0,0]},inT:.6,hold:.4,out:.6,aim:'shoulderR'},
  roar:{shoulderL:[-.4,0,1.1],shoulderR:[-.4,0,-1.1],elbowL:[-1,0,0],elbowR:[-1,0,0],chest:[-.25,0,0],head:[-.3,0,0]},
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
 const rest={};for(const k in bones)rest[k]=bones[k].rotation.clone();
 P.rig={id,d,m,holder,bones,rest,mats,s,acc:{},ev:{t1:9,t2:9,t3:9},prev:{},hit:0,lhp:e.hp,vx:0,lx:e.x,ent:0,roar:0,t:0,sweepDir:1};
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
 ['a1','a2','a3'].forEach((ak,i)=>{const a=d[ak];if(!a)return;const tk='t'+(i+1),v=e[tk];
   const wind=(e.entered&&typeof v==='number'&&v>0&&v<W8)?ease(1-v/W8):0;
   let s=0;const x=R.ev[tk];if(a.repeat){const [gap,n]=a.repeat;for(let r=0;r<n;r++)s=Math.max(s,strk(x-r*gap,a.inT,a.hold,a.out))}else s=strk(x,a.inT,a.hold,a.out);
   if(ak==='a2'&&id2(e)==='mantis'&&e.charge)s=1;
   if(a.base&&(s>0||wind>0))addPose(acc,a.base,Math.max(s,wind)*.0);
   addPose(acc,a.wind,wind*(1-s));addPose(acc,a.strike,s);if(a.sel&&s>0)a.sel(Pf,s,e);
   if(a.sweep&&s>0){const k=clamp(x/a.sweep,0,1);Pf('neck3',[0,(k*2-1)*.5*R.sweepDir,0]);Pf('head',[0,(k*2-1)*.35*R.sweepDir,0])}
   if(a.aim&&s>0){const tg=tgt(),dx=tg?clamp((tg.x-e.x)/14,-1,1):0;Pf(a.aim,[0,0,dx*.5*(a.aim.endsWith('L')?1:1)])}
   if(fired.includes(tk)){R.sweepDir=-R.sweepDir;NBM.fx(e,R,ak)}});
 addPose(acc,d.roar,ease(R.roar));addPose(acc,d.hit,R.hit);addPose(acc,d.enter,1-R.ent);
 // look at the pilot
 const tg=tgt();if(tg&&d.look){Pf(d.look,[clamp((tg.y-e.y)/-30,-.25,.25)*.5,clamp((tg.x-e.x)/12,-.6,.6),0])}
 // write
 for(const k in R.bones){const b=R.bones[k],r=R.rest[k],a=acc[k];if(a)b.rotation.set(r.x+a[0],r.y+a[1],r.z+a[2]);else b.rotation.copy(r)}
 // whole-body motion: hover, lean into movement, recoil on hits, shake while enraged
 const H=R.holder,hov=Math.sin(t*1.7)*.06;H.position.set(0,hov,0);H.rotation.set(d.pitch+(ctx?ctx.L*.12:0)-R.hit*.05,(d.ry||0)+R.vx*.35+(tg?clamp((tg.x-e.x)*.015,-.25,.25):0),-R.vx*.12+(R.hit?(Math.random()-.5)*.06:0));
 if(e.rageT>0){H.position.x+=(Math.random()-.5)*.06;H.position.y+=(Math.random()-.5)*.06}
 // emissive: phase 2 burns in the boss's colour, a flash on hits
 const glow=((rage?.16+.1*Math.sin(t*7):0)+R.hit*.22+R.roar*.18)*.8;R.mats.forEach(m=>{if(m.emissive)m.emissive.setRGB(((d.col>>16)&255)/255*glow,((d.col>>8)&255)/255*glow,(d.col&255)/255*glow)})};
const id2=e=>e.def&&e.def.id;
function tgt(){try{const ps=A.players.filter(p=>p.alive!==false);return ps[0]||null}catch(_){return null}}

/* attack-fire effect from the body part that delivers it */
const FXP={hydra:{a1:null,a2:'head',a3:'head'},reaper:{a1:'handR',a2:'chest',a3:'handL'},gazer:{a1:'head',a2:'wingL2',a3:'head'},mantis:{a1:'sword',a2:'sword',a3:'sword'},
 hive:{a1:'sting',a2:'head',a3:'sting'},prism:{a1:'handR',a2:'chest',a3:'handR'},colossus:{a1:'head',a2:'handL',a3:'handR'},dreadnought:{a1:'handR',a2:'chest',a3:'handR'}};
const tmpV=()=>new (T().Vector3)();
NBM.fx=(e,R,ak)=>{try{const id=R.id,bn=(FXP[id]||{})[ak];let b=bn&&R.bones[bn];if(id==='hydra'&&ak==='a1'){const g=['tailR3','tailM3','tailL3'][((e.hk||0)%3+3)%3];b=R.bones[g]}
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
