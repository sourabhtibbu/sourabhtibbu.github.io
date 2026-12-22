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
const sides=[['L',1],['R',-1]];
// Counter-rotate the head against the shoulders, with a delayed ripple down each cape.
function knight(P,t,speed){
 const a=t*speed, b=Math.sin(a);
 P('mover',[0,.023*b,0]);P('chest',[.054*Math.cos(a),.105*Math.sin(a*.56),.04*b]);
 P('head',[-.06*Math.cos(a-.42),-.067*Math.sin(a*.56),-.04*b]);
 for(const [side,sign] of sides){
   const phase=a+sign*.72;
   P('cape'+side,[.1*Math.sin(phase),0,sign*(.061+.08*Math.cos(phase))]);
   P('hem'+side,[.14*Math.sin(phase-.9),0,sign*.13*Math.cos(phase-.9)]);
   P('thigh'+side,[sign*.065*b,0,sign*.025*Math.sin(a)]);
   P('knee'+side,[.06+.06*Math.cos(phase),0,0]);
 }
}
function trail(P,v){
 P('chest',[0,0,-v*.077]);
 for(const [side] of sides){P('cape'+side,[0,0,-v*.12]);P('hem'+side,[0,0,-v*.16]);P('thigh'+side,[0,0,-v*.07])}
}
// Each swing passes through a chambered pose, a cutting pose and a follow-through.
// The damaging interval is shared with the marker sweep below.
function cutPose(wind,cut,finish,duration,radius,settle){
 return {blade:{duration,radius},animate(acc,act){
   if(!act.strike){addPose(acc,wind,ease(act.t/act.tele));return}
   // Leave the last few frames for the rig to catch up to the follow-through.
   const f=act.t/(duration*.87),k=ease(f/.58),q=ease((f-.58)/.42);
   addPose(acc,wind,1-k);addPose(acc,cut,k*(1-q));
   addPose(acc,finish,q*(1-ease((act.t-duration)/settle)));
 }};
}
const sunCut=cutPose(
 {body:[-.09,-.36,.08],chest:[-.11,-.22,.12],brace:[-.29,0,-.24],grip:[0,-.14,-.28],sword:[0,-.17,-.78],mover:[0,.035,0]},
 {body:[.08,.04,0],chest:[.12,.1,0],brace:[-.42,0,.03],grip:[0,.28,.26],sword:[0,.43,.29],capeL:[.18,0,.13]},
 {body:[.14,.52,-.18],chest:[.16,.34,-.07],brace:[-.25,0,.26],grip:[0,.55,.54],sword:[0,.49,.86],head:[0,-.32,0],hemR:[0,0,-.19],mover:[0,-.036,0]},
 .48,.34,.55);
const axeCut=cutPose(
 {chest:[-.23,-.26,.13],shoulderL:[-.5,0,.72],elbowL:[-.56,0,.2],cleaver:[0,0,.83],elbowR:[-.33,0,0],mover:[0,.047,0]},
 {body:[.06,.05,-.1],chest:[.12,.15,0],shoulderL:[-.67,0,.29],elbowL:[-.24,0,.08],cleaver:[0,0,.24]},
 {chest:[.33,.32,-.18],shoulderL:[-.18,0,-.37],elbowL:[.07,0,-.15],cleaver:[0,0,-.67],mover:[0,-.075,0],apron:[-.23,0,0]},
 .39,.44,.69);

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

 gazer:{file:'boss_gazer',name:'The Abyssal Drake',pw:'Abyssal breath, tidal ripples and diving strikes',h:8.2,yo:.40,pitch:.23,col:0xff2a3a,ry:0,fade:.22,fogCols:[0x5a0a2a,0x2a0a5a,0x8a1030],rim:.7,
  idle(P,t,c){
    // The wing tips follow the shoulder beat. A slower wave travels along the neck and tail.
    const beat=t*3.45, k=c.rage?1.16:1;
    for(const [side,sign] of sides){
      const a=beat+sign*.11;
      P('wing'+side+'1',[.08*Math.cos(a),sign*.26*Math.cos(a),sign*(.34*Math.sin(a)-.115)*k]);
      P('wing'+side+'2',[0,sign*.22*Math.cos(a-.8),sign*.26*Math.sin(a-.9)*k]);
    }
    P('hips',[.065*Math.sin(beat-.9),.08*Math.sin(t*1.55),0]);
    for(let i=1;i<=4;i++)P('neck'+i,[.074*Math.sin(t*2.2-i*.43),.091*Math.sin(t*1.62-i*.52),.06*Math.cos(t*1.62-i*.52)]);
    P('tail1',[.11*Math.sin(t*2),.24*Math.sin(t*1.95),.08*Math.cos(t*2)]);
    P('tail2',[.19*Math.sin(t*2-.85),.32*Math.sin(t*1.95-1),.15*Math.cos(t*2-.85)]);
  },
  move(P,v){P('neck2',[0,0,.13*v]);P('hips',[0,.08*v,-.09*v]);P('tail1',[0,.25*v,0])},
  a1:{wind:{neck2:[-.17,0,0],neck3:[-.14,0,0],head:[-.28,0,0],wingL1:[0,0,.29],wingR1:[0,0,-.29]},
      strike:{neck2:[.09,0,0],neck3:[.14,0,0],head:[.22,0,0],wingL1:[0,.16,-.17],wingR1:[0,-.16,.17]},inT:.12,hold:1.52,out:.45,
      arc(P,e,w,s,x){
        const yaw=(e.visualDir||1)*(s*(2*ease(x/(e.phase===2?1.615:1.105))-1)-w);
        P('neck3',[0,yaw*.24,0]);P('neck4',[0,yaw*.22,0]);P('head',[0,yaw*.24,0]);
      }},
  a2:{wind:{wingL1:[0,-.24,.53],wingR1:[0,.24,-.53],neck2:[-.17,0,0]},
      strike:{wingL1:[0,.44,-.58],wingR1:[0,-.44,.58],wingL2:[0,.1,-.24],wingR2:[0,-.1,.24],neck2:[.15,0,0]},inT:.08,hold:.15,out:.52},
  a3:{wind:{neck2:[-.22,0,0],head:[-.3,0,0],wingL1:[0,0,.52],wingR1:[0,0,-.52]},
      strike:{hips:[.16,0,0],neck2:[.22,0,0],neck3:[.16,0,0],head:[.2,0,0],wingL1:[0,.68,-.35],wingR1:[0,-.68,.35],tail1:[.29,0,0]},inT:.12,hold:.62,out:.55},
  roar:{neck2:[-.16,0,0],neck3:[-.18,0,0],head:[-.47,0,0],wingL1:[0,-.21,.36],wingR1:[0,.21,-.36]},
  hit:{neck3:[-.1,.09,0],head:[-.24,0,0]},enter:{wingL1:[0,.26,.21],wingR1:[0,-.26,-.21],head:[-.2,0,0]},
  die:{neck2:[.45,0,0],neck3:[.4,0,0],head:[.6,0,0],wingL1:[0,0,-.7],wingR1:[0,0,.7]},look:'head'},

 mantis:{file:'boss_mantis',name:'The Solvarion',pivot:[.07,.34,0],h:8.6,yo:.45,pitch:.08,col:0xffb030,ry:0,rim:.75,
  marks:{blade:['sword',-.43,.11,.23],base:['sword',-.117,.328,.178],tip:['sword',-.57,.017,.24]},
  idle(P,t){
    knight(P,t,2.1);
    P('halo',[0,.04*Math.sin(t),.11*Math.sin(t*1.6)]);
    P('brace',[-.12+.09*Math.sin(t*2),0,-.09]);
    P('grip',[0,.08*Math.cos(t*1.9),.09*Math.sin(t*1.9)]);
    P('sword',[0,0,.11*Math.sin(t*1.9-.6)]);
  },
  move:trail,
  // Draw the sword in before each expanding wave. The real pulse train retriggers the strike.
  a1:{wind:{chest:[-.16,0,0],brace:[-.3,0,-.25],sword:[0,0,-.35],halo:[0,0,.14],mover:[0,.043,0]},
      strike:{chest:[.13,0,0],brace:[.13,0,.14],sword:[0,0,.22],halo:[0,0,-.1],capeL:[.17,0,.12],capeR:[.17,0,-.12]},inT:.07,hold:.055,out:.24},
  a2:sunCut,
  a3:{wind:{chest:[-.17,0,0],brace:[-.32,0,-.28],grip:[0,0,-.27],sword:[0,0,-.66],mover:[0,.093,0],kneeR:[.25,0,0]},
      strike:{chest:[.22,0,0],brace:[.13,0,.13],sword:[0,0,.21],mover:[0,-.066,0],capeL:[.23,0,.2],capeR:[.23,0,-.2]},inT:.07,hold:.2,out:.57},
  roar:{chest:[-.13,0,0],head:[-.22,0,0],brace:[-.18,0,-.24],sword:[0,0,-.54],halo:[0,0,.14]},
  hit:{chest:[-.12,.1,.03],head:[-.12,0,0]},enter:{brace:[-.18,0,-.12],sword:[0,0,-.39],body:[-.11,0,0]},
  die:{chest:[.42,0,.24],head:[.37,0,0],sword:[0,0,.43],kneeL:[.46,0,0]},look:'head'},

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

 prism:{file:'boss_prism',name:'Nyxarion',pivot:[.06,.44,0],parts:{crescent:[0,0,-.05]},h:9,yo:.46,pitch:.06,col:0xa050ff,ry:0,rim:.8,
  marks:{edge:['scythe',-.34,.38,.14]},
  idle(P,t){
    knight(P,t,1.68);
    P('shoulderL',[-.1,0,.21+.15*Math.sin(t*1.9)]);P('elbowL',[-.29+.2*Math.cos(t*1.9),0,.1]);
    P('shoulderR',[-.05,0,-.09+.09*Math.sin(t*1.68)]);
    P('scythe',[.03,.16*Math.sin(t*1.32),-.16+.19*Math.sin(t*1.68-.48)]);
    P('hair',[.12*Math.sin(t*2.1),0,.11*Math.cos(t*1.5)]);
    P('crescent',[.1*Math.sin(t*1.4),.15*Math.cos(t*1.35),.34*Math.sin(t*.93)]);
  },
  move(P,v,t){trail(P,v,t);P('crescent',[0,0,-.35*v])},
  a1:{wind:{chest:[-.12,.15,0],shoulderL:[-.32,0,.56],elbowL:[-.4,0,.25],scythe:[0,0,-.48],crescent:[0,0,1.05],mover:[0,.046,0]},
      strike:{chest:[.13,-.19,0],shoulderL:[-.48,0,-.22],elbowL:[-.24,0,-.15],scythe:[0,0,.2],crescent:[0,0,-.74]},inT:.18,hold:.24,out:.69},
  a2:{wind:{body:[0,-.23,.12],chest:[-.08,-.22,.045],shoulderR:[-.22,0,-.24],elbowR:[-.17,0,-.16],scythe:[0,-.14,-.64],crescent:[0,0,-.38]},
      strike:{body:[.08,.39,-.13],chest:[.11,.23,-.07],shoulderR:[-.3,0,.16],elbowR:[-.16,.12,.07],scythe:[-.17,.65,.82],shoulderL:[.12,0,.3],crescent:[0,0,.59]},inT:.21,hold:.28,out:.63},
  a3:{wind:{chest:[-.2,0,0],shoulderL:[-.24,0,.51],shoulderR:[-.16,0,-.31],scythe:[0,0,-.45],mover:[0,.075,0],crescent:[0,0,1.4]},
      strike:{chest:[.2,.22,0],elbowL:[-.55,0,-.24],scythe:[0,.4,.6],mover:[0,-.04,0],crescent:[0,0,-1.1]},inT:.19,hold:.41,out:.75},
  roar:{head:[-.23,0,0],shoulderL:[0,0,.51],scythe:[0,0,-.42],crescent:[0,0,.58]},
  hit:{chest:[-.12,.11,.04],head:[-.14,0,0]},enter:{chest:[.12,0,0],scythe:[0,0,-.29],crescent:[0,0,.76]},
  die:{chest:[.35,0,-.27],head:[.39,0,0],crescent:[0,0,-1.25],scythe:[0,0,.64]},look:'head'},

 colossus:{file:'boss_colossus',name:'Bone Butcher',pivot:[-.07,.42,0],h:8.2,yo:.5,pitch:.08,col:0xff3040,ry:0,rim:.6,
  marks:{edge:['cleaver',.43,.06,-.045],base:['cleaver',.242,.396,-.086],tip:['cleaver',.483,.02,.029]},
  idle(P,t){
    const k=1.85*t, b=Math.sin(k);
    P('mover',[0,.018*b,0]);P('chest',[.04+.09*b,.095*Math.sin(k*.5),.055*Math.sin(k)]);
    P('head',[.09*Math.cos(k),0,-.06*b]);P('shoulderR',[-.12,0,-.13+.105*b]);
    P('elbowR',[-.31+.22*Math.sin(k-.7),0,0]);P('shoulderL',[-.08,0,.11-.09*b]);
    P('cleaver',[.08*Math.sin(k),0,.14*Math.sin(k-.9)]);P('apron',[.095*Math.sin(k-.9),0,-.055*b]);
  },
  move(P,v,t){
    const gait=Math.sin(t*5)*Math.abs(v);
    P('chest',[.065*Math.abs(v),-.12*gait,-.075*v]);P('apron',[0,0,.15*v]);
    for(const [side,sign] of sides){P('thigh'+side,[-sign*gait*.21,0,0]);P('knee'+side,[Math.max(0,sign*gait)*.28,0,0])}
  },
  a1:axeCut,
  a2:{wind:{chest:[.12,-.3,0],shoulderR:[.31,0,-.31],elbowR:[-.56,0,0],kneeL:[.32,0,0]},
      strike:{chest:[.18,.38,0],shoulderR:[-.96,0,.17],elbowR:[.18,.08,0],shoulderL:[.34,0,.27],cleaver:[0,0,.28],thighL:[-.26,0,0],apron:[.25,0,0]},inT:.1,hold:.63,out:.53},
  a3:{wind:{chest:[-.22,0,0],shoulderL:[-.13,0,.62],shoulderR:[-.13,0,-.62],cleaver:[0,0,.39],mover:[0,.048,0]},
      strike:{chest:[.23,0,0],shoulderL:[-.34,0,-.16],shoulderR:[-.39,0,.16],elbowL:[-.16,0,-.15],elbowR:[-.16,0,.15],cleaver:[0,0,-.25],mover:[0,-.048,0]},inT:.14,hold:.48,out:.6},
  roar:{chest:[-.2,0,0],head:[-.28,0,0],shoulderL:[0,0,.4],shoulderR:[0,0,-.42],cleaver:[0,0,.45]},
  hit:{chest:[-.12,.12,.05],head:[-.17,0,0]},enter:{chest:[.15,0,0],elbowR:[-.3,0,0],cleaver:[0,0,.31]},
  die:{chest:[.43,0,.23],head:[.38,0,0],cleaver:[0,0,-.38],kneeR:[.45,0,0]},look:'head'},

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
// Additional attack clips are selected by name by the encounter director.
Object.assign(D.gazer,{
 fangs:{wind:{neck2:[-.2,0,0],head:[-.2,0,0],wingL1:[0,-.31,.48],wingR1:[0,.31,-.48]},
  strike:{neck2:[.13,0,0],head:[.22,0,0],wingL1:[0,.52,-.37],wingR1:[0,-.52,.37]},inT:.11,hold:.42,out:.54},
 surge:{wind:{hips:[.13,0,0],neck3:[.23,0,.09],tail1:[.32,.4,0],tail2:[.34,.3,0]},
  strike:{hips:[-.07,0,0],neck3:[-.24,0,0],head:[-.21,0,0],tail1:[-.34,-.46,0],tail2:[-.28,-.27,0]},inT:.14,hold:.28,out:.66}
});
Object.assign(D.mantis,{
 lances:{wind:{halo:[0,0,.24],chest:[-.15,0,0],brace:[-.24,0,-.21],sword:[0,0,-.89],mover:[0,.065,0]},
  strike:{halo:[0,0,-.2],chest:[.18,0,0],brace:[.08,0,.2],sword:[0,0,.27],capeL:[.24,0,.18],capeR:[.24,0,-.18]},inT:.1,hold:.4,out:.55},
 spiral:{wind:{chest:[-.11,-.17,0],grip:[0,0,-.17],sword:[0,0,-.36]},
  strike:{chest:[-.12,0,0],brace:[-.29,0,-.19],capeL:[.18,0,.23],capeR:[.18,0,-.23]},inT:.15,hold:1.65,out:.49,
  arc(P,e,w,s,x){P('halo',[0,0,.22*Math.sin(6*x)*s]);P('body',[0,.37*Math.sin(4*x)*s,0]);P('sword',[0,0,.34*Math.cos(4*x)*s])}},
 dive:{wind:{body:[-.11,-.08,0],brace:[-.33,0,-.28],sword:[0,0,-.57],mover:[0,.067,0]},
  strike:{body:[.2,.22,0],sword:[0,.26,.55],grip:[0,0,.24],capeL:[.31,0,.18],capeR:[.31,0,-.18],kneeR:[.56,0,0]},inT:.13,hold:.48,out:.4}
});
Object.assign(D.prism,{
 mirrors:{wind:{shoulderL:[-.23,0,.67],elbowL:[-.3,0,.12],shoulderR:[-.18,0,-.37],scythe:[0,0,-.51],crescent:[0,0,1.16]},
  strike:{shoulderL:[-.39,0,-.23],elbowL:[-.55,0,0],chest:[.06,.31,0],scythe:[0,.41,.39],crescent:[0,0,-.84]},inT:.2,hold:.64,out:.52},
 dash:{wind:{body:[0,-.49,.18],scythe:[0,0,-.62],crescent:[0,0,.85]},
  strike:{body:[.16,.54,-.22],shoulderR:[-.18,0,-.23],scythe:[-.27,.6,.29],crescent:[0,0,-1.51],hemL:[.33,0,.21],hemR:[.33,0,-.21]},inT:.17,hold:.45,out:.53}
});
Object.assign(D.colossus,{
 spikes:{wind:{chest:[-.14,.21,0],shoulderR:[-.59,0,-.33],elbowR:[-.82,0,0],thighR:[-.49,0,0],kneeR:[.39,0,0]},
  strike:{chest:[.32,-.22,.14],shoulderR:[.08,0,.12],elbowR:[.33,0,0],mover:[0,-.06,0]},inT:.09,hold:.31,out:.53},
 backhand:cutPose(
  {body:[.08,0,-.14],chest:[.31,.27,-.14],shoulderL:[-.22,0,-.37],elbowL:[-.11,0,-.17],cleaver:[0,0,-.65]},
  {body:[0,.21,0],shoulderL:[-.59,0,.19],elbowL:[-.26,0,.21],cleaver:[0,.1,.19]},
  {chest:[-.16,-.28,.15],shoulderL:[-.34,0,.61],elbowL:[-.5,0,.17],cleaver:[0,0,.68],shoulderR:[0,0,-.43]},
  .51,.44,.61)
});
D.mantis.a3.blade={duration:.22,radius:.34};
NBM.D=D;
NBM.has=id=>!!D[id];
NBM.ready=id=>!!(D[id]&&A&&A.MOD[D[id].file]);
NBM.files=()=>Object.values(D).map(d=>d.file);

/* clone a skinned scene with its own skeleton */
function cloneSk(src){if(window.NB&&NB.cloneSkinned)return NB.cloneSkinned(src);return src.clone(true)}

NBM.build=(g,P,id,e)=>{const d=D[id],T3=T(),src=A.MOD[d.file];const m=cloneSk(src);const bones={},mats=[];
 m.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isMesh){o.frustumCulled=false;o.material=o.material.clone();o.material.skinning=!!o.isSkinnedMesh;o.material.envMapIntensity=1.1;
   if(o.material.emissive){o.material.emissive.setRGB(0,0,0)}mats.push(o.material)}});
 // The async load can finish while the entrance scale is near zero.
 const articulated=d.pivot || id==='gazer';
 const holder=new T3.Group(),s=d.h/((articulated?e.s:e.m.scale.x)||3.2);holder.add(m);m.scale.setScalar(s);m.position.y=-d.yo*s;holder.rotation.x=d.pitch;holder.rotation.y=d.ry||0;g.add(holder);
 // The pelvis pivot and translation sit above the skin, independent of the collision root.
 if(d.pivot){const pv=d.pivot,mover=new T3.Group(),body=new T3.Group();holder.remove(m);holder.add(mover);mover.add(body);body.add(m);
  body.position.set(pv[0]*s,(pv[1]-d.yo)*s,pv[2]*s);m.position.set(-pv[0]*s,-pv[1]*s,-pv[2]*s);mover.name='mover';body.name='body';bones.mover=mover;bones.body=body;
  for(const k in (d.parts||{})){const o=m.getObjectByName(k);if(o){const off=d.parts[k];if(off)o.position.add(new T3.Vector3(...off));bones[k]=o}}
  for(const k in (d.marks||{})){const [joint,x,y,z]=d.marks[k],anchor=bones[joint]||m;
    const o=new T3.Object3D();o.position.set(x,y,z);
    for(let j=anchor;j!==m;j=j.parent)o.position.sub(j.position);
    anchor.add(o);(P.marks||(P.marks={}))[k]=o}}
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
 (act?[act.k]:['a1','a2','a3']).forEach((ak,i)=>{const a=d[ak];if(!a)return;
   if(a.animate){if(act)a.animate(acc,act);return}
   const tk='t'+(i+1),v=e[tk];
   let wind=(!act&&e.entered&&typeof v==='number'&&v>0&&v<W8)?ease(1-v/W8):0;
   let s=0;let x=R.ev[tk];if(act){if(act.k!==ak)return;if(!act.strike){wind=ease(Math.min(1,act.t/act.tele));x=-1}else{x=act.t}}if(a.repeat){const [gap,n]=a.repeat;for(let r=0;r<n;r++)s=Math.max(s,strk(x-r*gap,a.inT,a.hold,a.out))}else s=strk(x,a.inT,a.hold,a.out);
   if(e.charge&&!e.charge.back&&(ak==='dive'||ak==='dash'||(R.id==='gazer'&&ak==='a3')||(R.id==='colossus'&&ak==='a2')))s=1;
   if(a.base&&(s>0||wind>0))addPose(acc,a.base,Math.max(s,wind)*.0);
   addPose(acc,a.wind,wind*(1-s));addPose(acc,a.strike,s);if(a.sel&&s>0)a.sel(Pf,s,e);
   if(a.arc)a.arc(Pf,e,wind,s,x);
   if(a.aim&&s>0){const tg=tgt(),dx=tg?clamp((tg.x-e.x)/14,-1,1):0;Pf(a.aim,[0,0,dx*.5*(a.aim.endsWith('L')?1:1)])}
   if(!act&&fired.includes(tk)){R.sweepDir=-R.sweepDir;NBM.fx(e,R,ak)}});
 addPose(acc,d.roar,ease(R.roar));addPose(acc,d.hit,R.hit);addPose(acc,d.enter,1-R.ent);
 // look at the pilot
 const tg=tgt();if(tg&&d.look){Pf(d.look,[clamp((tg.y-e.y)/-30,-.25,.25)*.5,clamp((tg.x-e.x)/12,-.6,.6),0])}
 // write
 const kk=Math.min(1,dt*(R.id==='hydra'?60:(d.pivot||R.id==='gazer')?19:14));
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

const LIM=[[/^shoulder/,[1.45,.5,1.05]],[/^elbow/,[1.4,.35,.35]],[/^hand/,[.6,.4,.4]],[/^thigh/,[.9,.35,.35]],[/^knee/,[1.3,.15,.15]],[/^foot/,[.5,.2,.2]],
 [/^(spine|chest)$/,[.45,.6,.3]],[/^(neck|head)$/,[.6,.75,.35]],[/^hips$/,[.5,.35,.4]],[/^(tail|wing|leg|shin|neck\d|sting)/,[.7,.7,.8]],[/^sword$/,[.3,.3,.3]],[/^halo$/,[.4,.4,99]],[/^crescent$/,[.5,.5,3.2]],[/^(cape|apron)/,[.5,.25,.3]],[/^(scythe|cleaver)$/,[.2,.2,.2]],[/^body$/,[.55,.9,.5]],[/^mover$/,[.6,.6,.6]]];
const LIMBY={prism:{scythe:[.65,.85,1.15],shoulder:[1.5,.45,.75]},colossus:{cleaver:[.5,.5,.89],shoulder:[1.4,.35,.5],elbow:[1.1,.2,.2],hand:[.35,.25,.25]},mantis:{sword:[.59,.73,.91],shoulder:[1.55,.45,.6],hand:[.4,.3,.35]}};
function limOf(id,k){const o=LIMBY[id];if(o)for(const p in o)if(k.startsWith(p))return o[p];for(const[r,v]of LIM)if(r.test(k))return v;return[.8,.8,.8]}
function tgt(){try{const ps=A.players.filter(p=>p.alive!==false);return ps[0]||null}catch(_){return null}}

/* attack-fire effect from the body part that delivers it */
const FXP={mantis:{a1:'halo',a2:'blade',a3:'blade'},prism:{a1:'crescent',a2:'edge',a3:'edge'},colossus:{a1:'edge',a2:'fist',a3:'edge'},
 _old:{hydra:{a1:null,a2:'head',a3:'head'},reaper:{a1:'handR',a2:'chest',a3:'handL'},gazer:{a1:'head',a2:'wingL2',a3:'head'},mantis:{a1:'halo',a2:'sword',a3:'sword'},
 hive:{a1:'sting',a2:'head',a3:'sting'},prism:{a1:'crescent',a2:'scythe',a3:'scythe'},colossus:{a1:'cleaver',a2:'handR',a3:'cleaver'},dreadnought:{a1:'handR',a2:'chest',a3:'handR'}}};
Object.assign(FXP,{hydra:FXP._old.hydra,reaper:FXP._old.reaper,gazer:FXP._old.gazer,hive:FXP._old.hive,dreadnought:FXP._old.dreadnought});
Object.assign(FXP.gazer,{fangs:'head',surge:'tail1'});
Object.assign(FXP.mantis,{lances:'blade',spiral:'halo',dive:'blade'});
Object.assign(FXP.prism,{mirrors:'crescent',dash:'edge'});
Object.assign(FXP.colossus,{spikes:'fist',backhand:'edge'});
const tmpV=()=>new (T().Vector3)();
NBM.fx=(e,R,ak)=>{try{const id=R.id,bn=(FXP[id]||{})[ak];let b=bn&&(R.marks[bn]||R.bones[bn]);if(id==='hydra'&&ak==='a1'){const g=['tailR3','tailM3','tailL3'][((e.hk||0)%3+3)%3];b=R.bones[g]}
  if(!b)return;const p=b.getWorldPosition(tmpV());A.burst(p.x,p.y,R.d.col,A.LOW()?6:12,5);if(id==='hydra'&&ak==='a1'){const q=R.bones[['tailR3','tailM3','tailL3'][((e.hk||0)%3+3)%3]].getWorldPosition(tmpV());A.burst(q.x,q.y,0xffc040,6,3)}}catch(_){}};

// Blade points are in bind-pose model coordinates. The weapon markers follow the same
// skeleton as the mesh. Project to the player's z=0 plane before drawing or testing.
function bladePoint(mark,camera){
 const v=mark.getWorldPosition(new THREE.Vector3()), c=camera.position;
 return v.sub(c).multiplyScalar(-c.z/(v.z||-1e-6)).add(c);
}
function sweptEdge(prev,next,p0,p1,r){
 // Relative motion matters when both the blade and the pilot move in one frame.
 const ax=prev.a.x-p0.x,ay=prev.a.y-p0.y,bx=prev.b.x-p0.x,by=prev.b.y-p0.y;
 const ux=next.a.x-p1.x-ax,uy=next.a.y-p1.y-ay,vx=next.b.x-p1.x-bx,vy=next.b.y-p1.y-by;
 const steps=Math.max(1,Math.ceil(Math.max(Math.hypot(ux,uy),Math.hypot(vx,vy))/(r*.25)));
 for(let i=0;i<=steps;i++){
  const f=i/steps,x=ax+ux*f,y=ay+uy*f,dx=bx+vx*f-x,dy=by+vy*f-y;
  const u=clamp(-(x*dx+y*dy)/(dx*dx+dy*dy||1),0,1);
  if((x+dx*u)**2+(y+dy*u)**2<=r*r)return true;
 }
 return false;
}
function makeBlade(color){
 const T3=T(),group=new T3.Group(),history=[];
 const mat=(c,opacity)=>new T3.MeshBasicMaterial({color:c,opacity,transparent:true,depthWrite:false,depthTest:false,side:T3.DoubleSide,blending:T3.AdditiveBlending});
 const strip=new T3.BufferGeometry(),pos=new T3.BufferAttribute(new Float32Array(16*6),3),idx=[];
 for(let i=0;i<30;i+=2)idx.push(i,i+1,i+2,i+2,i+1,i+3);
 const tint=new T3.BufferAttribute(new Float32Array(16*6),3);
 strip.setAttribute('position',pos);strip.setAttribute('color',tint);strip.setIndex(idx);
 const tail=new T3.Mesh(strip,mat(color,.38));
 tail.material.vertexColors=true;tail.frustumCulled=false;tail.renderOrder=8;
 const edge=new T3.Mesh(new T3.PlaneGeometry(1,1),mat(color,.38));
 const core=new T3.Mesh(new T3.PlaneGeometry(1,1),mat(0xfff6cc,.95));
 edge.renderOrder=9;core.renderOrder=10;
 group.add(tail,edge,core);A.scene.add(group);
 return {group,tail,edge,core,history,pos,tint,hit:new Set(),pilots:new Map()};
}
NBM.clearBlade=e=>{
 const f=e?.bladeFX;if(!f)return;
 A.scene.remove(f.group);
 for(const obj of f.group.children){obj.geometry.dispose();obj.material.dispose()}
 e.bladeFX=null;
};
NBM.stepBlade=(e,camera)=>{
 const rig=e.nbP?.rig,act=e.act,blade=rig&&act&&rig.d[act.k]?.blade;
 if(!blade||A.state!=='play'||e.hp<=0||e.rageT>0||!rig.marks.base||!rig.marks.tip||
    (act.strike&&act.t>blade.duration+.18)){NBM.clearBlade(e);return}
 const fx=e.bladeFX||(e.bladeFX=makeBlade(rig.d.col));
 const end={a:bladePoint(rig.marks.base,camera),b:bladePoint(rig.marks.tip,camera),t:act.t};
 const live=act.strike&&act.t<=blade.duration;
 if(!act.strike){fx.hit.clear();fx.history.length=0}
 if(live){
  const start=fx.last||end;
  for(const p of A.players){
   if(!p.alive||fx.hit.has(p))continue;
   if(sweptEdge(start,end,fx.pilots.get(p)||p,p,.50+blade.radius)){
    fx.hit.add(p);A.hurt(p);
   }
  }
  if(!fx.history.length)fx.history.push({...start,t:0});
  fx.history.push(end);
 }
 for(const p of A.players)fx.pilots.set(p,{x:p.x,y:p.y});
 fx.last=end;
 const {a,b}=end,dx=b.x-a.x,dy=b.y-a.y;
 for(const m of [fx.core,fx.edge]){
  m.position.set((a.x+b.x)/2,(a.y+b.y)/2,0);
  m.rotation.z=Math.atan2(dy,dx);m.scale.set(Math.hypot(dx,dy),m===fx.core?.12:2*blade.radius,1);
 }
 fx.core.visible=live;fx.edge.visible=live||!act.strike;
 fx.edge.material.opacity=live?.68:.12+.26*ease(act.t/(act.tele||1));
 const h=fx.history;
 while(h.length>16||(h.length&&act.t-h[0].t>.155))h.shift();
 fx.tail.visible=h.length>1;
 if(fx.tail.visible){
  h.forEach(({a,b,t},i)=>{
   const v=ease(1-(act.t-t)/.155);
   fx.pos.setXYZ(2*i,a.x,a.y,0);fx.pos.setXYZ(2*i+1,b.x,b.y,0);
   fx.tint.setXYZ(2*i,.16*v,.16*v,.16*v);fx.tint.setXYZ(2*i+1,1.4*v,1.4*v,1.4*v);
  });
  fx.tint.needsUpdate=true;
  fx.pos.needsUpdate=true;fx.tail.geometry.setDrawRange(0,6*(h.length-1));
  fx.tail.material.opacity=.53*clamp((blade.duration+.155-act.t)/.155,0,1);
 }
};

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
