/* NEBULA SWARM · MINI-BOSSES
   Extra encounters in the 80 regular levels (never in a level that is a multiple of 5: those belong to the main bosses).
   Four parts, each easy to extend:
     ROSTER    one entry per mini-boss: avatar image, name, colour, how it moves, its primary and special attack
     MOVES     body-movement styles (idle, travel, attack wind-up, hit, defeat) for the 2D avatars
     ATTACKS   attack library; every projectile is an energy shot (never an egg)
     SCHEDULE  a fixed, validated level plan (seeded variety; at least one encounter in every block of five levels)
   Hooks from the game: MBS.levelStart(n), MBS.tick(dt), MBS.ai(e,dt), MBS.dead(e). */
(function(){
'use strict';
const T=THREE;
/* ---------------- roster: add a line (and an image in mb/) to add a mini-boss ---------------- */
const ROSTER=[
 {id:'void_moth',       n:'Void Moth',        pw:'Wing slashes and a homing spore swarm', col:0x9bff3a,move:'flap',  atk:'fan',     sp:'homing'},
 {id:'quantum_ring',    n:'Quantum Ring',     pw:'Spinning energy spirals',               col:0x3aa8ff,move:'spin',  atk:'aimed',   sp:'spiral'},
 {id:'abyss_kraken',    n:'Abyss Kraken',     pw:'Tentacle volleys and a crushing dive',  col:0xff3a3a,move:'sway',  atk:'fan',     sp:'dash'},
 {id:'crystal_sentinel',n:'Crystal Sentinel', pw:'Ice spikes and a crystal shield',       col:0x6fd6ff,move:'float', atk:'aimed',   sp:'shield'},
 {id:'toxic_drone',     n:'Toxic Drone',      pw:'Acid rain from above',                  col:0x7dff4a,move:'hover', atk:'aimed',   sp:'rain'},
 {id:'solar_phoenix',   n:'Solar Phoenix',    pw:'Fire waves and a blazing nova',         col:0xffa21a,move:'flap',  atk:'fan',     sp:'nova'},
 {id:'space_scorpion',  n:'Space Scorpion',   pw:'Stinger bursts and a lunge',            col:0xd04aff,move:'sway',  atk:'burst',   sp:'dash'},
 {id:'dark_fortress',   n:'Dark Fortress',    pw:'Broadside cannons and a sweeping beam', col:0xff2a3a,move:'heavy', atk:'broad',   sp:'beam'},
 {id:'nebula_core',     n:'Nebula Core',      pw:'Orbiting orbs and an energy nova',      col:0x4ae0ff,move:'pulse', atk:'ring',    sp:'nova'},
 {id:'shadow_stingray', n:'Shadow Stingray',  pw:'Glides, then teleports and strikes',    col:0x3a9bff,move:'glide', atk:'aimed',   sp:'blink'},
 {id:'asteroid_king',   n:'Asteroid King',    pw:'Meteor rain and a shockwave',           col:0xff7a1a,move:'heavy', atk:'broad',   sp:'rain'},
 {id:'void_reaper',     n:'Void Reaper',      pw:'Scythe arcs and phase-shift',           col:0xc04aff,move:'glide', atk:'burst',   sp:'blink'},
 {id:'cosmic_jellyfish',n:'Cosmic Jellyfish', pw:'Drifting spores and a tentacle spiral', col:0xb07aff,move:'drift', atk:'ring',    sp:'spiral'},
 {id:'dreadnought',     n:'Dreadnought',      pw:'Heavy broadsides and an energy shield', col:0xffd23a,move:'heavy', atk:'broad',   sp:'shield'},
 {id:'doom_tyrant',     n:'Doom Tyrant',      pw:'Hellfire beams and homing skulls',      col:0xff3a2a,move:'flap',  atk:'burst',   sp:'beam'}];
/* ---------------- schedule: one fixed plan, made once from a seed, then validated ---------------- */
const isBossLevel=n=>n%5===0;
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function buildSchedule(){const r=rng(20261212),plan={};let last=[];
 // every mini-boss gets used: walk a seeded shuffle of the roster, skipping the ones just seen
 let bag=[];const pickBoss=(tier,avoid)=>{if(!bag.length){bag=ROSTER.map((x,i)=>i);for(let i=bag.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}}
  let k=bag.findIndex(i=>!avoid.includes(i));if(k<0)k=0;return bag.splice(k,1)[0]};
 for(let b=0;b<20;b++){const lv=[1,2,3,4].map(k=>b*5+k),tier=b<5?1:b<10?2:b<15?3:4;
  // patterns: single · two levels · a pair together · a pair one after the other. Pairs only from range 3 on.
  const pats=b<2?['single','two']:b%4===3?['duo','seq']:['single','two','duo','seq','single','two'];const pat=pats[Math.floor(r()*pats.length)];
  const pickLv=()=>lv[Math.floor(r()*4)];
  const add=(n,ids,how)=>{plan[n]={level:n,ids:ids.map(i=>ROSTER[i].id),how,tier};last=ids};
  if(pat==='single')add(pickLv(),[pickBoss(tier,last)],'single');
  else if(pat==='two'){const a=lv[Math.floor(r()*2)],c=lv[2+Math.floor(r()*2)];add(a,[pickBoss(tier,last)],'single');add(c,[pickBoss(tier,last)],'single')}
  else{const i1=pickBoss(tier,last),i2=pickBoss(tier,[...last,i1]);add(pickLv(),[i1,i2],pat==='duo'?'together':'sequential')}}
 // make sure every kind of encounter is in the plan: the second pair becomes a one-after-the-other fight
 const pairs=Object.values(plan).filter(e=>e.ids.length===2);if(!pairs.some(e=>e.how==='sequential')&&pairs.length>1)pairs[1].how='sequential';
 return plan}
const SCHEDULE=buildSchedule();
function validate(plan=SCHEDULE){const err=[];const ids=new Set(ROSTER.map(x=>x.id));
 for(const k in plan){const e=plan[k],n=+k;if(!(n>=1&&n<=100))err.push(n+': not a campaign level');if(isBossLevel(n))err.push(n+': main boss level');if(e.level!==n)err.push(n+': level mismatch');
  if(!e.ids||!e.ids.length||e.ids.length>2)err.push(n+': needs 1 or 2 mini-bosses');(e.ids||[]).forEach(id=>{if(!ids.has(id))err.push(n+': unknown mini-boss '+id)});
  if(e.ids&&new Set(e.ids).size!==e.ids.length)err.push(n+': same mini-boss twice');if(!(e.tier>=1&&e.tier<=4))err.push(n+': bad tier')}
 for(let b=0;b<20;b++){let c=0;for(let k=1;k<=4;k++)if(plan[b*5+k])c++;if(!c)err.push(`levels ${b*5+1}-${b*5+5}: no mini-boss`)}
 return err}
/* ---------------- textures and projectile looks ---------------- */
const TL=new T.TextureLoader(),TEX={},LOADED={};
function tex(id){if(!TEX[id]){TEX[id]=TL.load('mb/'+id+'.webp',()=>{LOADED[id]=1},undefined,()=>{LOADED[id]=-1});TEX[id].encoding=T.sRGBEncoding}return TEX[id]}
function glowTex(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#fff');gr.addColorStop(.25,'rgba(255,255,255,.9)');gr.addColorStop(.6,'rgba(255,255,255,.25)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)}
function dartTex(){const c=document.createElement('canvas');c.width=32;c.height=96;const g=c.getContext('2d');const gr=g.createLinearGradient(0,0,0,96);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.45,'rgba(255,255,255,.9)');gr.addColorStop(.7,'#fff');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.ellipse(16,48,9,46,0,0,7);g.fill();return new T.CanvasTexture(c)}
let GT=null,DT=null;const PG=new T.PlaneGeometry(1,1);
const shotMesh=(col,kind)=>()=>{GT=GT||glowTex();DT=DT||dartTex();const g=new T.Group();
 if(kind==='dart'){const a=new T.Mesh(PG,new T.MeshBasicMaterial({map:DT,color:col,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));a.scale.set(.55,1.5,1);g.add(a)}
 const o=new T.Mesh(PG,new T.MeshBasicMaterial({map:GT,color:col,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));o.scale.setScalar(kind==='big'?1.9:1.15);g.add(o);
 const c=new T.Mesh(PG,new T.MeshBasicMaterial({map:GT,color:0xffffff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));c.scale.setScalar(kind==='big'?.9:.5);g.add(c);g.userData.mb=1;return g};
// fire game shots with a mini-boss look (the game's eShot keeps all hit/fairness rules)
function fire(e,kind,fn){const o=MBS_SHOT;MBS_SHOT=shotMesh(e.def.col,kind);try{fn()}finally{MBS_SHOT=o}}
/* ---------------- difficulty ---------------- */
function stats(tier,lvl,pair){const k=[0,1,1.45,2,2.6][tier];return{hp:Math.ceil((34+lvl*1.7)*k*(pair?.72:1)*Math.max(.8,diff/(1+(lvl-1)*.04))),
  rate:[0,1,1.18,1.36,1.55][tier]*(pair?.8:1),spec:[0,8.5,7.5,6.5,5.5][tier]*(pair?1.25:1),shots:[0,3,4,5,6][tier],speed:[0,5.5,6.5,7.5,8.5][tier]}}
/* ---------------- attacks (no eggs: energy darts, orbs and beams only) ---------------- */
const A={
 aimed(e){const n=Math.min(3,1+Math.floor(e.st.shots/2));fire(e,'dart',()=>{for(let i=0;i<n;i++){const w=aimAt(e.x,e.y-1.4,e.st.speed,(i-(n-1)/2)*.14);eShot(e.x,e.y-1.4,w[0],w[1])}})},
 fan(e){const n=e.st.shots+2;fire(e,'dart',()=>nbFan(e.x,e.y-1.2,n,1.3,e.st.speed*.9))},
 burst(e){let i=0;const go=()=>{if(e.dead||e.hp<=0)return;fire(e,'dart',()=>{const w=aimAt(e.x,e.y-1.4,e.st.speed*1.15);eShot(e.x,e.y-1.4,w[0],w[1])});if(++i<e.st.shots)setTimeout(go,110)};go()},
 broad(e){fire(e,'orb',()=>{for(const s of[-1,1])for(let i=0;i<Math.ceil(e.st.shots/2)+1;i++){const a=Math.PI+s*(.25+i*.22);eShot(e.x+s*1.8,e.y-.8,Math.sin(a)*e.st.speed*.8,Math.cos(a)*e.st.speed*.8)}})},
 ring(e){fire(e,'orb',()=>nbRing(e.x,e.y,6+e.st.shots,e.st.speed*.6,e.t))}};
const SPECIAL={
 homing(e){fire(e,'orb',()=>{for(let i=0;i<2+e.tier;i++){const a=Math.PI+(i/(1+e.tier)-.5)*1.6;eShot(e.x,e.y-1,Math.sin(a)*3.5,Math.cos(a)*3.5,0,1,1)}})},
 spiral(e){let i=0;const n=10+e.tier*4;const go=()=>{if(e.dead||e.hp<=0)return;fire(e,'orb',()=>{const a=i*.55+e.t;eShot(e.x,e.y,Math.cos(a)*e.st.speed*.6,Math.sin(a)*e.st.speed*.6)});if(++i<n)setTimeout(go,70)};go()},
 dash(e){const p=near(e.x,e.y);e.dash={tx:p.x,ty:Math.max(p.y+3,Math.min(YB,(typeof YL!=="undefined"?YL:YB))+4),tm:0};sfx('whoosh',.6,1.2)},
 shield(e){e.inv=true;e.shT=2.6+e.tier*.3;e.bub.visible=true;sfx('shield',.7)},
 rain(e){const gap=rnd(-XB+4,XB-4);fire(e,'dart',()=>{for(let x=-XB+1;x<XB;x+=2.2)if(Math.abs(x-gap)>3)eShot(x,YT+1,0,-(e.st.speed*.75))});say(e.x,e.y-2.6,'Incoming!','#ffd2a0',15)},
 nova(e){fire(e,'big',()=>nbRing(e.x,e.y,10+e.tier*2,e.st.speed*.55,0,1.6));shake=Math.max(shake,.5);sfx('boom',.5,.8)},
 beam(e){const p=near(e.x,e.y);laser(p.x);if(e.tier>=3)setTimeout(()=>{if(!e.dead&&e.hp>0)laser(Math.max(-XB+2,Math.min(XB-2,p.x+rnd(-6,6))))},700)},
 blink(e){e.blinkT=.5;e.blinkTo=Math.max(-XB+3,Math.min(XB-3,near(e.x,e.y).x+rnd(-5,5)));sfx('whoosh',.5,1.6)}};
/* ---------------- movement styles: idle life, travel tilt, wind-up, hit, defeat ---------------- */
const MOVES={
 flap:(e,t)=>({sx:1+Math.sin(t*7)*.09,sy:1-Math.sin(t*7)*.04,rz:Math.sin(t*1.4)*.06,by:Math.sin(t*3.5)*.35}),
 spin:(e,t)=>({sx:1,sy:1,rz:Math.sin(t*.8)*.12,ry:t*1.3,by:Math.sin(t*2)*.3}),
 sway:(e,t)=>({sx:1+Math.sin(t*2.4)*.04,sy:1+Math.cos(t*2.4)*.04,rz:Math.sin(t*1.2)*.16,by:Math.sin(t*1.8)*.4}),
 float:(e,t)=>({sx:1,sy:1,rz:Math.sin(t*.9)*.05,by:Math.sin(t*1.3)*.6}),
 hover:(e,t)=>({sx:1,sy:1,rz:Math.sin(t*9)*.02,by:Math.sin(t*6)*.15}),
 heavy:(e,t)=>({sx:1,sy:1,rz:Math.sin(t*.6)*.03,by:Math.sin(t*1.1)*.25}),
 pulse:(e,t)=>{const k=1+Math.sin(t*3)*.07;return{sx:k,sy:k,rz:0,by:Math.sin(t*1.5)*.3,ry:Math.sin(t)*.3}},
 glide:(e,t)=>({sx:1,sy:1+Math.sin(t*2)*.05,rz:Math.sin(t*1.1)*.2,by:Math.sin(t*2.2)*.5}),
 drift:(e,t)=>({sx:1-Math.sin(t*2.6)*.06,sy:1+Math.sin(t*2.6)*.1,rz:Math.sin(t*.7)*.08,by:Math.sin(t*1.2)*.8})};
/* ---------------- spawning ---------------- */
let plan=null,queue=[],armT=0,nextAt=0,report=[];
function canSpawn(n,ids){const errs=[];if(!(n>=1&&n<=100))errs.push('bad level');if(isBossLevel(n))errs.push('level '+n+' is a main boss level');
 const e=SCHEDULE[n];if(!e)errs.push('no encounter assigned to level '+n);else if(ids&&ids.some(id=>!e.ids.includes(id)))errs.push('not assigned to level '+n);
 (ids||[]).forEach(id=>{const d=ROSTER.find(x=>x.id===id);if(!d)errs.push('unknown '+id);else if(LOADED[id]===-1)errs.push('avatar missing: mb/'+id+'.webp');else if(!A[d.atk]||!SPECIAL[d.sp]||!MOVES[d.move])errs.push(id+': bad attack/move config')});
 if(typeof boss!=='undefined'&&boss)errs.push('main boss active');
 if(enemies.some(x=>x.type==='mini'&&!x.dead&&ids&&ids.includes(x.def.id)))errs.push('already on screen');
 return errs}
function spawn(id,slot,n,enc){const d=ROSTER.find(x=>x.id===id);const errs=canSpawn(n,[id]);if(errs.length){report.push(errs.join('; '));console.warn('[mini-boss] blocked:',errs.join('; '));return null}
 const st=stats(enc.tier,n,enc.how!=='single');const W=7.6*(enc.how==='together'?.85:1);
 const g=new T.Group();const img=new T.Mesh(PG,new T.MeshBasicMaterial({map:tex(id),transparent:true,depthWrite:false}));g.add(img);
 const fl=new T.Mesh(PG,new T.MeshBasicMaterial({map:tex(id),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0,color:0xffffff}));fl.position.z=.02;g.add(fl);
 GT=GT||glowTex();const au=new T.Mesh(PG,new T.MeshBasicMaterial({map:GT,color:d.col,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.35}));au.position.z=-.05;au.scale.setScalar(W*1.25);g.add(au);
 const bub=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshBasicMaterial({color:0x9fe6ff,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending}));bub.scale.set(W*.62,W*.42,1);bub.visible=false;g.add(bub);
 const asp=()=>{const im=img.material.map.image;return im&&im.width?im.height/im.width:.5};
 scene.add(g);const hx=slot===0?(enc.how==='together'?-6:rnd(-6,6)):6;
 const e={type:'mini',mb:1,def:d,tier:enc.tier,st,kind:null,x:hx*1.4,y:YT+7,hx,hy:YT-3.4-(slot?1.2:0),hp:st.hp,max:st.hp,r:W*.36,flash:0,ph:Math.random()*6,pts:3000*enc.tier,col:d.col,s:1,m:g,img,fl,au,bub,asp,W,t:0,
  t1:1.6+slot*.6,t2:st.spec*(.6+slot*.3),enter:0,shT:0};
 enemies.push(e);banner('MINI-BOSS: '+d.n,d.pw,2.2);say(e.hx,YT-1,d.n,hex(d.col),19);sfx('alarm',.5,1.1);try{tone(110,.5,'sawtooth',.05,.6)}catch(x){}return e}
function levelStart(n){plan=SCHEDULE[n]&&!isBossLevel(n)?SCHEDULE[n]:null;queue=plan?plan.ids.slice():[];armT=t;nextAt=0}
function tick(dt){if(!plan||!queue.length||typeof mode==='undefined'||mode!=='campaign'||state!=='play'||boss)return;const n=level;if(isBossLevel(n)){queue=[];return}
 const live=enemies.filter(x=>x.type!=='rock'&&x.type!=='mini'&&!x.dead).length,eliteUp=enemies.some(x=>x.type==='elite'&&!x.dead),minis=enemies.filter(x=>x.type==='mini'&&!x.dead).length;
 if(nextAt){if(t>=nextAt&&!minis){nextAt=0;spawn(queue.shift(),1,n,plan)}return}
 if(t-armT>4&&!eliteUp&&(live<=Math.max(2,Math.ceil(lvlN0*.3))||t-armT>30)){
  if(plan.how==='together'){spawn(queue.shift(),0,n,plan);if(queue.length)spawn(queue.shift(),1,n,plan)}
  else{spawn(queue.shift(),0,n,plan);if(queue.length)nextAt=t+2.5}}}
function ai(e,dt){e.t+=dt;const d=e.def,st=e.st,M=MOVES[d.move](e,e.t+e.ph);
 // enter from above, then hover and drift between positions
 if(e.enter<1){e.enter=Math.min(1,e.enter+dt*.7);e.y+=(e.hy-e.y)*Math.min(1,dt*2.5);e.x+=(e.hx-e.x)*Math.min(1,dt*2)}
 else if(e.dash){const c=e.dash,dx=c.tx-e.x,dy=c.ty-e.y,dd=Math.hypot(dx,dy);if(c.back||dd<.8||c.tm>1.2){c.back=1;e.x+=(e.hx-e.x)*Math.min(1,dt*2.2);e.y+=(e.hy-e.y)*Math.min(1,dt*2.2);if(Math.abs(e.y-e.hy)<.4)e.dash=null}else{c.tm+=dt;e.x+=dx/dd*18*dt;e.y+=dy/dd*18*dt}}
 else{if((e.mv=(e.mv||0)-dt)<=0){e.mv=rnd(1.6,3.2);const other=enemies.find(x=>x.type==='mini'&&x!==e&&!x.dead);e.hx=other?Math.max(-XB+4,Math.min(XB-4,-other.hx+rnd(-2,2))):rnd(-XB+4,XB-4)}
  e.x+=(e.hx-e.x)*Math.min(1,dt*1.2);e.y+=(e.hy-e.y)*Math.min(1,dt*1.5)}
 // teleport
 let vis=1;if(e.blinkT>0){e.blinkT-=dt;const u=e.blinkT;vis=u>.25?(u-.25)/.25:1-u/.25;if(u<=.25&&e.blinkTo!=null){blast(e.x,e.y,d.col,false);e.x=e.hx=e.blinkTo;e.blinkTo=null;blast(e.x,e.y,d.col,false);fire(e,'dart',()=>{for(let i=-1;i<=1;i++){const w=aimAt(e.x,e.y-1.4,st.speed*1.1,i*.2);eShot(e.x,e.y-1.4,w[0],w[1])}})}}
 // shield
 if(e.shT>0){e.shT-=dt;e.bub.material.opacity=.18+.08*Math.sin(e.t*12);if(e.shT<=0){e.inv=false;e.bub.visible=false}}
 // attacks: a short wind-up (swell and glow) before each one
 const sp=st.rate;e.wind=Math.max(0,(e.wind||0)-dt);
 if(e.enter>=1&&!e.dash&&!(e.blinkT>0)){
  if((e.t1-=dt)<=0){e.t1=2.3/sp;e.wind=.25;setTimeout(()=>{if(!e.dead&&e.hp>0)A[d.atk](e)},250)}
  if((e.t2-=dt)<=0){e.t2=st.spec;e.wind=.5;say(e.x,e.y-2.6,d.pw.split(' and ')[1]||'!',hex(d.col),14);setTimeout(()=>{if(!e.dead&&e.hp>0)SPECIAL[d.sp](e)},500)}}
 // looks
 const k=e.W,a=e.asp(),wind=e.wind>0?1+Math.sin(e.wind*20)*.04+.08:1,fl=e.flash>0?1:0;
 e.img.scale.set(k*M.sx*wind,k*a*M.sy*wind,1);e.fl.scale.copy(e.img.scale);e.fl.material.opacity=fl*.8+(e.wind>0?.25:0);
 e.img.material.opacity=vis;e.au.material.opacity=(.28+.1*Math.sin(e.t*4))*vis;e.au.scale.setScalar(k*(1.15+(e.wind>0?.2:0)));
 const tilt=Math.max(-.35,Math.min(.35,(e.hx-e.x)*.05));e.m.rotation.set(0,M.ry?Math.sin(M.ry)*.25:0,M.rz-tilt);
 e.img.position.y=e.fl.position.y=e.au.position.y=M.by;if(e.flash>0)e.flash-=dt;e.r=k*.36}
function dead(e){const d=e.def;banner('Mini-boss defeated!',d.n+' is down',1.6);shake=Math.max(shake,1);
 for(let i=0;i<3;i++)setTimeout(()=>{blast(e.x+rnd(-2,2),e.y+rnd(-1.5,1.5),[d.col,0xffffff,0xffd23d][i],true);boom(.5,.2)},i*140);
 dropPU(e.x,e.y-1);for(let i=0;i<8+e.tier*4;i++)dropItem(e.x+rnd(-2,2),e.y+rnd(-1,1),'coin');
 // spin-out: the avatar tumbles and shrinks for a moment after the hit
 const g=new T.Group();const m=new T.Mesh(PG,e.img.material.clone());m.scale.copy(e.img.scale);g.add(m);g.position.set(e.x,e.y,0);scene.add(g);let a=0;
 const iv=setInterval(()=>{a+=.05;g.rotation.z+=.35;m.scale.multiplyScalar(.9);m.material.opacity=Math.max(0,1-a*1.6);if(a>.7){clearInterval(iv);scene.remove(g);m.material.dispose()}},33)}
window.MBS={ROSTER,SCHEDULE,validate,canSpawn,spawn,levelStart,tick,ai,dead,report,pending:()=>!!(plan&&queue.length&&!isBossLevel(level)),MOVES,ATTACKS:A,SPECIAL,stats,isBossLevel,preload:()=>ROSTER.forEach(r=>tex(r.id))};
try{MBS.preload()}catch(e){}
const bad=validate();if(bad.length)console.warn('[mini-boss] schedule problems:',bad);
})();
