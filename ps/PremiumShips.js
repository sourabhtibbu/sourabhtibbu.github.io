/* NEBULA SWARM · LEGENDARY SPACESHIPS — combat kits for the five premium ships.
   Each ship: its own primary cannon (replaces the default blaster), a secondary weapon on its own cooldown,
   two defensive / utility mechanics, and an ultimate charged in battle and fired with the ULT button (Q).
   Ability damage against bosses is capped per hit and per ultimate, and bosses are never slowed, pulled or frozen. */
(function(){
'use strict';
const PS=window.PS={};let A=null;const T=THREE,PI=Math.PI,TAU=PI*2;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>v<a?a:v>b?b:v;
const S=()=>window.NB&&NB.Snd;
PS.bind=a=>{A=a};
/* ability upgrade levels (0..3) bought for this ship on its own upgrade page; v picks the value for that level */
const AL=(p,i)=>{try{return window.NSAB?Math.max(0,Math.min(3,+NSAB(p.prem,i)||0)):0}catch(e){return 0}},AV=(p,i,v)=>v[AL(p,i)];
const COL={ice:0x7fe4ff,frost:0xd8f8ff,cyan:0x2fe6ff,fire:0xff5a14,flame:0xffa42a,ember:0xffd36a,red:0xff2b2b,void:0xa040ff,violet:0x6a1cff,pink:0xff4fd8,
  emerald:0x39ff9a,gold:0xffc23d,sun:0xfff1a8,amber:0xff9d1c,white:0xffffff};

/* ---------- ship definitions: names, colours, descriptions (used by the store too) ---------- */
const DEF=PS.DEF={
  frostblade:{n:'Frostblade',sub:'The Ice Sovereign',c1:COL.ice,c2:COL.frost,c3:COL.cyan,inr:1999,
    ab:[['Cryo Plasma Cannons','Twin ice-energy bolts that burst on impact and slow enemies.'],['Ice Shard Volley','Every 4.5 s, five homing ice shards.'],
        ['Glacial Shield','A crystalline shield absorbs one hit, then regrows.'],['Frost Nova','An ice blast around the ship slows and damages nearby enemies.'],
        ['ULT · Absolute Zero','The ice reactor charges and releases a freezing wave across the whole screen.']]},
  infernox:{n:'Inferno X',sub:'The Inferno Tyrant',c1:COL.flame,c2:COL.fire,c3:COL.ember,inr:2499,
    ab:[['Inferno Plasma Cannons','Rapid red-orange plasma that explodes and burns.'],['Hellfire Missiles','Every 3.6 s, a volley of homing fire missiles.'],
        ['Flame Overdrive','Bursts of extra speed and fire rate with a heat aura.'],['Ember Ward','Incinerates enemy shots that come too close.'],
        ['ULT · Apocalypse Burst','A ring of fireballs and a massive inferno shockwave.']]},
  voidstalker:{n:'Void Stalker',sub:'The Void Predator',c1:COL.void,c2:COL.pink,c3:COL.violet,inr:2999,
    ab:[['Void Energy Blades','Fast crescent blades that slice through enemies.'],['Gravitational Rift','A small black hole pulls enemies in, then implodes.'],
        ['Phantom Shift','Teleports out of the way of a hit, leaving afterimages.'],['Afterimage Burst','The afterimage left behind explodes.'],
        ['ULT · Predator Unleashed','Holographic copies join the hunt, then explode in a void blast.']]},
  celestialprime:{n:'Celestial Prime',sub:'The Celestial Overlord',c1:COL.gold,c2:COL.sun,c3:COL.amber,inr:3499,
    ab:[['Solar Plasma Cannons','Heavy golden plasma with intense explosions.'],['Solar Lance','Every 5 s, a golden beam burns the strongest enemy.'],
        ['Celestial Aegis','A golden shield absorbs two hits, visibly wearing down.'],['Titan Shockwave','A radial blast pushes enemies away and clears shots.'],
        ['ULT · Divine Ascension','A golden aura, cosmic beams and a huge golden explosion.']]},
  harbship:{n:'Void Harbinger',sub:'Signature Spaceship · Galaxy Devourer',c1:COL.void,c2:COL.emerald,c3:COL.pink,inr:4999,
    ab:[['Void Plasma Cannon','Concentrated purple energy beams that pierce everything.'],['Phantom Spread','Formations of tracking void bolts with afterimages.'],
        ['Gravitational Rift','A black-hole field pulls enemies in and implodes.'],['Phase Shift','Teleports out of the way of a hit.'],
        ['ULT · Eclipse Overdrive','The Void Reactor erupts: waves of bolts, rifts, beams and a cosmic explosion.']]}};
PS.is=id=>!!DEF[id];
const BUNDLE=PS.BUNDLE={id:'armada',n:'The Ultimate Cosmic Armada',inr:9999,ships:['frostblade','infernox','voidstalker','celestialprime','harbship']};

/* ---------- small helpers ---------- */
const st=()=>A.state==='play';
function flash(x,y,col,size,life=.35){const f=A.glow(col,size*.3,true);f.position.set(x,y,.6);A.scene.add(f);A.fx.push({m:f,own:1,life,max:life,g:size,kind:'flash'})}
function ring(x,y,col,size,life=.45){A.ringFx(x,y,col,size,life)}
function trail(x,y,col,s,vy,life){const g=A.glow(col,s,true);g.position.set(x,y,.1);A.scene.add(g);A.fx.push({m:g,own:1,life,max:life,g:s,vy,kind:'trail'})}
function boss(e){return e.type==='boss'||e.type==='turret'||e.type==='elite'}
function live(e){return e&&e.hp>0&&!e.dead&&!e.gone&&!A.bossShielded(e)}
/* damage with boss safety: per-hit cap for bosses, optional pooled cap for ultimates */
function hit(e,d,p,o={}){if(!live(e))return 0;if(boss(e)){d*=o.bossK??.6;if(e.type==='boss'){d=Math.min(d,e.max*(o.cap??.012));if(o.pool){const left=Math.max(0,o.pool.max-o.pool.used);d=Math.min(d,left);o.pool.used+=d}}}
  if(d<=0)return 0;if(e.sh>0){e.sh-=d;if(e.sh<=0){e.shT=6;if(e.m&&e.m.userData.bub)e.m.userData.bub.visible=false}}else{e.hp-=d;e.flash=.08;e.lastHit=p}
  if(!boss(e)){if(o.slow)e.psSlow=Math.max(e.psSlow||0,o.slow);if(o.burn)e.psBurn={t:o.burn,d:o.burnD||.8,p}}
  if(p&&p.ps&&!p.ps.ultOn)p.ps.ult=Math.min(1,p.ps.ult+d*.0015);return d}
function area(x,y,R,d,p,o={}){let n=0;const hit1=o.set;for(const e of A.enemies){if(!live(e)||(hit1&&hit1.has(e)))continue;if(Math.hypot(e.x-x,e.y-y)<R+(e.r||1)*.6){hit(e,d,p,o);hit1&&hit1.add(e);n++}}return n}
function clearShots(x,y,R,col){let n=0;for(const s of A.eShots){if(s.dead)continue;if(Math.hypot(s.x-x,s.y-y)<R){s.dead=true;n++;if(n<14)A.burst(s.x,s.y,col,2,4)}}return n}
function nearest(x,y,maxD=1e9,filt){let b=null,bd=maxD;for(const e of A.enemies){if(!live(e)||(filt&&!filt(e)))continue;const d=Math.hypot(e.x-x,e.y-y);if(d<bd){bd=d;b=e}}return b}
function strongest(){let b=null;for(const e of A.enemies)if(live(e)&&e.type!=='rock'&&(!b||e.hp>b.hp))b=e;return b||nearest(0,0)}
function cluster(p){let best=null,bn=0;for(const e of A.enemies){if(!live(e)||boss(e)||e.y<p.y)continue;let n=0;for(const f of A.enemies)if(live(f)&&Math.hypot(f.x-e.x,f.y-e.y)<5)n++;if(n>bn){bn=n;best=e}}
  return best?{x:best.x,y:best.y}:{x:p.x,y:p.y+10}}
function shotsNear(p,R){for(const s of A.eShots)if(!s.dead&&Math.hypot(s.x-p.x,s.y-p.y)<R)return true;return false}
function enemiesNear(p,R){for(const e of A.enemies)if(live(e)&&Math.hypot(e.x-p.x,e.y-p.y)<R)return true;return false}

/* ---------- geometry and materials (shared) ---------- */
let GEO=null;function geo(){if(GEO)return GEO;GEO={
  bolt:new T.CylinderGeometry(.09,.09,1,6),cres:new T.RingGeometry(.55,.85,18,1,-1.15,2.3),orb:new T.SphereGeometry(.32,12,10),shard:new T.OctahedronGeometry(.32,0),
  beam:new T.PlaneGeometry(1,1),hex:new T.SphereGeometry(1,28,20)};GEO.beam.translate(0,.5,0);return GEO}
const add=c=>new T.MeshBasicMaterial({color:c,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
/* shield shell: hexagonal fresnel bubble with a visible charge level */
function shieldMat(c){return new T.ShaderMaterial({uniforms:{uT:{value:0},uC:{value:new T.Color(c)},uHP:{value:1},uHit:{value:0},uA:{value:1}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:'varying vec3 vN,vV,vP;void main(){vP=position;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=-mv.xyz;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'varying vec3 vN,vV,vP;uniform float uT,uHP,uHit,uA;uniform vec3 uC;void main(){float fr=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);vec3 p=normalize(vP);vec2 q=vec2(atan(p.z,p.x)*3.,p.y*5.);'+
    'vec2 h=abs(fract(q+vec2(.5*step(1.,mod(floor(q.y),2.)),0.))-.5);float hex=smoothstep(.40,.5,max(h.x*1.5+h.y*.5,h.y));float crack=step(uHP,fract(sin(dot(floor(q),vec2(12.9,78.2)))*437.5))*hex;'+
    'float a=(fr*.9+hex*.35*(.5+.5*sin(uT*3.+p.y*6.))+uHit*.8)*uA*(.35+.65*uHP);gl_FragColor=vec4(mix(uC,vec3(1.),uHit*.6+fr*.3)*a+vec3(1.,.4,.3)*crack*.5*uA,1.);}'})}

/* ---------- projectiles ---------- */
const shots=[],fields=[],holos=[],beams=[];
function proj(o){const g=new T.Group(),G=geo();const s=o.size||1;
  if(o.look==='bolt'){const c=new T.Mesh(G.bolt,add(0xffffff));c.scale.set(s,o.len||1.3,s);g.add(c);const gl=A.glow(o.col,1.6*s,true);gl.scale.set(1.2*s,(o.len||1.3)*1.6,1);g.add(gl)}
  else if(o.look==='cres'){const c=new T.Mesh(G.cres,add(o.col));c.scale.setScalar(s);c.rotation.z=PI/2;g.add(c);const w=new T.Mesh(G.cres,add(0xffffff));w.scale.setScalar(s*.82);w.rotation.z=PI/2;g.add(w);g.add(A.glow(o.col,1.8*s,true))}
  else if(o.look==='shard'){const c=new T.Mesh(G.shard,add(o.col));c.scale.set(.6*s,1.5*s,.6*s);g.add(c);g.add(A.glow(o.col,1.3*s,true))}
  else{const c=new T.Mesh(G.orb,add(0xffffff));c.scale.setScalar(s*.75);g.add(c);g.add(A.glow(o.col,2.2*s,true))}
  g.position.set(o.x,o.y,.2);A.scene.add(g);const S0={m:g,hit:new Set(),life:3,r:.35*s,...o};S0.m.rotation.z=-Math.atan2(o.vx,o.vy);shots.push(S0);return S0}
function updShots(dt){for(const s of shots){if(s.dead)continue;s.life-=dt;
    if(s.home&&s.age===undefined)s.age=0;if(s.home){s.age+=dt;if(s.age>(s.homeDelay||0)){if(!live(s.tg))s.tg=nearest(s.x,s.y,40);let cur=Math.atan2(s.vx,s.vy);
      if(s.tg){let df=Math.atan2(s.tg.x-s.x,s.tg.y-s.y)-cur;while(df>PI)df-=TAU;while(df<-PI)df+=TAU;cur+=clamp(df,-s.turn*dt,s.turn*dt)}const sp=Math.min(s.vmax||26,Math.hypot(s.vx,s.vy)+dt*18);s.vx=Math.sin(cur)*sp;s.vy=Math.cos(cur)*sp}}
    s.x+=s.vx*dt;s.y+=s.vy*dt;s.m.position.set(s.x,s.y,.2);s.m.rotation.z=-Math.atan2(s.vx,s.vy);if(s.spin)s.m.children[0].rotation.y+=dt*s.spin;
    if(s.tr&&(s.trT=(s.trT||0)-dt)<=0){s.trT=s.trI||.03;trail(s.x-s.vx*.02,s.y-s.vy*.02,s.tr,s.trS||.9,0,s.trL||.25)}
    if(s.life<=0||s.y>A.YT+6||s.y<A.YB-6||Math.abs(s.x)>A.XB+6){s.dead=true;continue}
    for(const e of A.enemies){if(!live(e)||s.hit.has(e))continue;if(Math.hypot(s.x-e.x,s.y-e.y)<(e.r||1)+s.r){s.hit.add(e);
      if(e.sh>0){e.sh-=s.dmg;if(e.sh<=0){e.shT=6;if(e.m.userData.bub)e.m.userData.bub.visible=false}s.dead=true;A.burst(s.x,s.y,0x8fc8ff,3,5);break}
      hit(e,s.dmg,s.p,{bossK:1,cap:.03,slow:s.slow,burn:s.burn,burnD:s.burnD,pool:s.pool});s.onHit&&s.onHit(s,e);A.impactSnd&&A.impactSnd(e);
      if(!(s.pierce>0)){s.dead=true;break}s.pierce--}}}
  for(let i=shots.length-1;i>=0;i--)if(shots[i].dead){A.scene.remove(shots[i].m);shots.splice(i,1)}}

/* ---------- black-hole field ---------- */
function rift(p,x,y,R,life,dps,implode,col1,col2,pool){const g=new T.Group(),core=new T.Mesh(new T.CircleGeometry(R*.32,32),new T.MeshBasicMaterial({color:0x05010c,transparent:true,depthWrite:false}));
  const r1=new T.Mesh(geo().cres,add(col1)),r2=new T.Mesh(geo().cres,add(col2));r1.scale.setScalar(R*.55);r2.scale.setScalar(R*.45);g.add(A.glow(col1,R*2.4,true),core,r1,r2);g.position.set(x,y,.15);A.scene.add(g);
  fields.push({m:g,r1,r2,core,x,y,R,life,max:life,dps,implode,p,col1,col2,t:0,pool});const s=S();if(s){s.osc('sine',300,60,.8,.1,{trem:18});s.noise(life,.08,{f0:200,f1:900,q:4,swell:.9})}}
function updFields(dt){for(const f of fields){f.t+=dt;f.life-=dt;const k=Math.min(1,f.t*4)*(f.life<.25?f.life/.25:1);f.m.scale.setScalar(Math.max(.01,k));f.r1.rotation.z+=dt*5;f.r2.rotation.z-=dt*7;
    for(const e of A.enemies){if(!live(e))continue;const dx=f.x-e.x,dy=f.y-e.y,d=Math.hypot(dx,dy);if(d<f.R*1.6){if(!boss(e)&&e.type!=='rock'||e.type==='rock'){if(!boss(e)){const pull=Math.min(d,dt*7*(1-d/(f.R*1.6)+.3));e.x+=dx/(d||1)*pull;e.y+=dy/(d||1)*pull}}
      if(d<f.R)hit(e,f.dps*dt,f.p,{cap:.004,pool:f.pool})}}
    for(const s of A.eShots){if(s.dead)continue;const dx=f.x-s.x,dy=f.y-s.y,d=Math.hypot(dx,dy);if(d<f.R*1.3){s.x+=dx/(d||1)*dt*9;s.y+=dy/(d||1)*dt*9;if(d<.8)s.dead=true}}
    if(Math.random()<.6){const a=rnd(0,TAU),r=f.R*rnd(1,1.5);trail(f.x+Math.cos(a)*r,f.y+Math.sin(a)*r,Math.random()<.5?f.col1:f.col2,.6,0,.3)}
    if(f.life<=0&&!f.done){f.done=true;if(f.implode){area(f.x,f.y,f.R*1.15,f.implode,f.p,{cap:.012,pool:f.pool});flash(f.x,f.y,f.col1,f.R*3,.4);ring(f.x,f.y,f.col2,f.R*2.4,.4);A.burst(f.x,f.y,f.col1,16,10);
      const s=S();if(s){s.samp('boom',.6,1.3);s.osc('sine',90,900,.3,.12)}}}}
  for(let i=fields.length-1;i>=0;i--)if(fields[i].done){A.scene.remove(fields[i].m);fields.splice(i,1)}}

/* ---------- holograms (afterimages and Predator copies) ---------- */
function holo(p,col,alpha=.6,life=.6){const src=p.m.userData.glb;if(!src)return null;const m=src.clone();const mat=new T.MeshBasicMaterial({color:col,transparent:true,opacity:alpha,blending:T.AdditiveBlending,depthWrite:false});
  m.traverse(o=>{if(o.isMesh)o.material=mat});const g=new T.Group();g.add(m);g.scale.copy(p.m.scale);g.position.set(p.x,p.y,-.2);A.scene.add(g);const h={g,mat,life,max:life,alpha,x:p.x,y:p.y};holos.push(h);return h}
function updHolos(dt){for(const h of holos){if(h.keep){h.keep(h,dt);continue}h.life-=dt;h.mat.opacity=h.alpha*Math.max(0,h.life/h.max);h.g.position.set(h.x,h.y,-.2)}
  for(let i=holos.length-1;i>=0;i--){const h=holos[i];if(h.life<=0){A.scene.remove(h.g);h.mat.dispose();holos.splice(i,1)}}}

/* ---------- beams (Solar Lance, Divine beams, Eclipse) ---------- */
function beam(p,col,w,dur,aim,dps,o={}){const m=new T.Mesh(geo().beam,add(col)),c=new T.Mesh(geo().beam,add(0xffffff));m.add(c);c.scale.set(.35,1,1);m.position.z=.25;A.scene.add(m);
  const b={m,c,col,w,dur,t:0,aim,dps,p,o};beams.push(b);return b}
function updBeams(dt){for(const b of beams){b.t+=dt;const src=b.o.src?b.o.src():{x:b.p.x,y:b.p.y+1.4},tg=b.aim();if(!tg){b.t=b.dur}
    const a=tg?Math.atan2(tg.y-src.y,tg.x-src.x):PI/2,L=b.o.L||40,k=b.t<.12?b.t/.12:b.t>b.dur-.15?Math.max(0,(b.dur-b.t)/.15):1,w=b.w*k*(.85+Math.random()*.3);
    b.m.position.set(src.x,src.y,.25);b.m.rotation.z=a-PI/2;b.m.scale.set(w,L,1);b.m.material.opacity=.75*k;b.c.material.opacity=k;
    if(k>.5){const ca=Math.cos(a),sa=Math.sin(a);for(const e of A.enemies){if(!live(e))continue;const dx=e.x-src.x,dy=e.y-src.y,al=dx*ca+dy*sa;if(al<0||al>L)continue;if(Math.abs(dx*sa-dy*ca)<(e.r||1)*.8+w*.4){hit(e,b.dps*dt,b.p,{cap:.004,pool:b.o.pool});if(Math.random()<.15)A.burst(e.x,e.y,b.col,2,5)}}
      if(b.o.clear)for(const s of A.eShots){if(s.dead)continue;const dx=s.x-src.x,dy=s.y-src.y,al=dx*ca+dy*sa;if(al>0&&al<L&&Math.abs(dx*sa-dy*ca)<w*.6)s.dead=true}}}
  for(let i=beams.length-1;i>=0;i--){const b=beams[i];if(b.t>=b.dur){A.scene.remove(b.m);b.m.material.dispose();b.c.material.dispose();beams.splice(i,1)}}}

/* ---------- per-ship state ---------- */
function init(p){const d=DEF[p.prem];p.ps={id:p.prem,d,cd:{sec:2,u1:0,u2:3},ult:.25,ultOn:null,shield:0,shieldT:0,od:0,sp0:p.sp,glow:0,mats:null,hit:0,t:0};
  if(p.prem==='frostblade')p.ps.shield=1;if(p.prem==='celestialprime')p.ps.shield=2;
  const g=p.m.userData.glb;if(g){p.ps.mats=[];g.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(!p.ps.mats.includes(m)){p.ps.mats.push(m);m.userData.e0=m.emissiveIntensity}})})}
  if(p.ps.shield){const sh=new T.Mesh(geo().hex,shieldMat(d.c1));sh.scale.setScalar(2.7);sh.position.z=.2;p.m.add(sh);p.ps.shm=sh}}
function glowShip(p,k){const ps=p.ps;if(!ps.mats)return;ps.mats.forEach(m=>{m.emissiveIntensity=(m.userData.e0||1)*(1+k*2.2)})}

/* ---------- PRIMARY WEAPONS (replace the default blaster for premium ships) ---------- */
PS.fire=(p,rm,q)=>{if(!p.ps||p.ps.id!==p.prem)init(p);const id=p.prem,L=p.lvl,x=p.x,y=p.y+1.5,s=S(),K=(p.pw||1)*(p.cdm||1),od=p.ps.od>0?.65:1;q=q||1;
  if(id==='frostblade'){const n=Math.min(L,4);for(let i=0;i<n;i++){const o=i-(n-1)/2;proj({x:x+o*.6,y,vx:o*1.2,vy:34,col:COL.ice,look:'bolt',size:1.15,len:1.6,dmg:1.15*K,p,slow:1.1,tr:COL.cyan,trS:.7,trL:.18,
      onHit:(sh,e)=>{flash(sh.x,sh.y,COL.ice,2.6,.25);A.burst(sh.x,sh.y,COL.frost,4,6);area(sh.x,sh.y,1.3,.4*K,p,{slow:1,cap:.004})}})}
    p.fireT=.15*rm;if(s&&q>.5){s.osc('triangle',1500,900,.09,.05,{lp:5000});s.noise(.06,.05,{type:'highpass',f0:4000})}}
  else if(id==='infernox'){const n=Math.min(L+1,5);for(let i=0;i<n;i++){const o=i-(n-1)/2;proj({x:x+o*.5,y,vx:o*2.2,vy:30,col:COL.flame,look:'orb',size:.75,dmg:.82*K,p,burn:2,burnD:.7,tr:COL.fire,trS:.8,trL:.2,
      onHit:(sh,e)=>{flash(sh.x,sh.y,COL.flame,2.4,.25);A.burst(sh.x,sh.y,COL.fire,4,7);area(sh.x,sh.y,1.1,.35*K,p,{cap:.004,burn:1.5})}})}
    p.fireT=.105*rm*od;if(s&&q>.5){s.noise(.08,.07,{f0:1200,f1:300,q:1.2});s.osc('sawtooth',220,90,.07,.03,{lp:1200})}}
  else if(id==='voidstalker'){const n=Math.min(L,4);for(let i=0;i<n;i++){const o=i-(n-1)/2;proj({x:x+o*.7,y,vx:o*1.4,vy:40,col:COL.void,look:'cres',size:1,dmg:1.0*K,p,pierce:2,tr:COL.pink,trS:.6,trL:.15,
      onHit:(sh,e)=>{ring(sh.x,sh.y,COL.pink,2.2,.25);flash(sh.x,sh.y,COL.void,2,.2)}})}
    p.fireT=.12*rm;if(s&&q>.5){s.osc('sawtooth',1800,500,.08,.035,{lp:4000});s.noise(.07,.05,{f0:3000,f1:900})}}
  else if(id==='celestialprime'){const n=[1,2,2,3,3][L-1]||3;for(let i=0;i<n;i++){const o=i-(n-1)/2;proj({x:x+o*.9,y,vx:o*1.8,vy:24,col:COL.gold,look:'orb',size:1.25,dmg:2.3*K,p,tr:COL.sun,trS:1,trL:.22,
      onHit:(sh,e)=>{flash(sh.x,sh.y,COL.gold,4.2,.35);ring(sh.x,sh.y,COL.sun,2.6,.3);A.burst(sh.x,sh.y,COL.gold,7,8);area(sh.x,sh.y,1.4,.6*K,p,{cap:.004})}})}
    p.fireT=.2*rm;if(s&&q>.5){s.osc('sine',520,260,.14,.06);s.osc('triangle',1040,700,.1,.03)}}
  else if(id==='harbship'){const n=[1,1,2,2,3][L-1]||3;for(let i=0;i<n;i++){const o=i-(n-1)/2;proj({x:x+o*.8,y,vx:o*.8,vy:50,col:i%2?COL.emerald:COL.void,look:'bolt',size:1.5,len:3.2,dmg:1.55*K,p,pierce:99,tr:i%2?COL.emerald:COL.void,trS:1.1,trL:.3,trI:.02,
      onHit:(sh,e)=>{flash(sh.x,sh.y,COL.void,2.6,.22);A.burst(sh.x,sh.y,COL.emerald,3,6)}})}
    p.fireT=.12*rm;if(s&&q>.5){s.osc('sawtooth',160,60,.12,.05,{lp:900});s.osc('sine',2200,800,.08,.03)}}
  p.ps.hit=Math.max(p.ps.hit,.1);return true};

/* ---------- SECONDARY WEAPONS ---------- */
function secondary(p){const ps=p.ps,id=p.prem,s=S(),K=p.pw||1;
  if(id==='frostblade'){ps.cd.sec=AV(p,0,[4.5,4,3.6,3.2]);const nS=AV(p,0,[5,6,6,7]);for(let i=0;i<nS;i++){const a=(i-(nS-1)/2)*1.28/(nS-1);proj({x:p.x,y:p.y+1,vx:Math.sin(a)*14,vy:Math.cos(a)*14,col:COL.frost,look:'shard',size:1,dmg:1.6*K,p,home:1,turn:6,slow:1.6,tr:COL.ice,trS:.6,trL:.25,life:2.6,
      onHit:(sh)=>{A.burst(sh.x,sh.y,COL.frost,5,6);flash(sh.x,sh.y,COL.ice,2.2,.2)}})}if(s){[0,.04,.08].forEach(d=>s.osc('sine',2600,1700,.15,.03,{dl:d}))}}
  else if(id==='infernox'){ps.cd.sec=AV(p,0,[3.6,3.3,3,2.7]);const n=p.lvl>=4?6:4;for(let i=0;i<n;i++){const sg=i%2?1:-1,a=sg*(.5+Math.floor(i/2)*.25);
      proj({x:p.x+sg*.8,y:p.y,vx:Math.sin(a)*9,vy:Math.cos(a)*9,col:COL.flame,look:'shard',size:1.1,dmg:2.2*K,p,home:1,homeDelay:.15,turn:5,vmax:24,life:3,tr:COL.fire,trS:1.1,trL:.35,trI:.02,
      onHit:(sh)=>{flash(sh.x,sh.y,COL.flame,5,.35);ring(sh.x,sh.y,COL.fire,3.2,.35);A.burst(sh.x,sh.y,COL.ember,10,9);area(sh.x,sh.y,2.2,1.5*K,p,{cap:.006,burn:2})}})}
    if(s){s.samp('rocket',.5,1.3);s.noise(.5,.12,{f0:300,f1:2000,q:1})}}
  else if(id==='voidstalker'){ps.cd.sec=9;const c=cluster(p);rift(p,clamp(c.x,-A.XB+3,A.XB-3),clamp(c.y,p.y+4,A.YT-2),AV(p,0,[4.5,5.2,5.9,6.6]),2.5,3.2*K,5*K,COL.void,COL.pink)}
  else if(id==='celestialprime'){ps.cd.sec=AV(p,0,[5,4.5,4,3.5]);const tg=strongest();if(tg){beam(p,COL.gold,1.3,.75,()=>live(tg)?tg:null,16*K,{L:40});if(s){s.osc('sawtooth',220,440,.7,.06,{lp:2500});s.osc('sine',880,880,.7,.03,{trem:16})}}}
  else if(id==='harbship'){ps.cd.sec=3.2;const n=AV(p,0,[6,7,8,9]);for(let i=0;i<n;i++){const o=i-(n-1)/2,col=i%2?COL.emerald:COL.void;
      proj({x:p.x+o*.7,y:p.y-.4-Math.abs(o)*.35,vx:o*2.6,vy:12,col,look:'cres',size:.8,dmg:1.4*K,p,home:1,homeDelay:.25+Math.abs(o)*.05,turn:6,life:3,tr:col,trS:.8,trL:.3,trI:.025,
      onHit:(sh)=>{ring(sh.x,sh.y,col,2,.25)}})}const h=holo(p,COL.void,.5,.4);if(s){s.osc('sine',300,1200,.25,.05);s.noise(.2,.05,{f0:3000,f1:900})}}}

/* ---------- DEFENCE: shields and phase shifts (called from hurt) ---------- */
PS.absorb=p=>{const ps=p.ps;if(!ps||ps.id!==p.prem||!st())return false;const s=S();
  if((p.prem==='frostblade'||p.prem==='celestialprime')&&ps.shield>0){ps.shield--;ps.shieldT=p.prem==='frostblade'?AV(p,1,[16,14,12,10]):20*AV(p,1,[12,10.5,9,7.5])/12;ps.shHit=1;p.inv=Math.max(p.inv,.6);
    if(p.prem==='frostblade'){flash(p.x,p.y,COL.ice,7,.4);for(let i=0;i<12;i++){const a=i/12*TAU;proj({x:p.x,y:p.y,vx:Math.cos(a)*16,vy:Math.sin(a)*16,col:COL.frost,look:'shard',size:.7,dmg:1.2,p,life:.45,slow:1.5})}
      clearShots(p.x,p.y,4,COL.frost);if(s){s.noise(.4,.3,{type:'highpass',f0:5000,f1:2000});[0,.03,.06,.1].forEach(d=>s.osc('sine',2600+d*4000,1800,.25,.04,{dl:d}))}A.say(p.x,p.y+2.2,'Glacial Shield!','#bff4ff',15)}
    else{flash(p.x,p.y,COL.gold,6,.35);if(s){s.osc('sine',1300,900,.2,.06);s.samp('shield',.6,.8)}A.say(p.x,p.y+2.2,ps.shield?'Aegis holding!':'Aegis broken!','#ffe08a',15)}
    return true}
  if((p.prem==='voidstalker'||p.prem==='harbship')&&ps.cd.u1<=0){ps.cd.u1=p.prem==='harbship'?AV(p,2,[9,8,7,6]):AV(p,1,[10,9,8,7]);phase(p);return true}
  return false};
function phase(p){const s=S(),ox=p.x,oy=p.y;for(let i=0;i<3;i++){const h=holo(p,i%2?COL.pink:COL.void,.55-i*.12,.5+i*.15);if(h){h.x=ox-(i)*.0;h.y=oy-i*.5}}
  const side=Math.abs(p.x-5)<Math.abs(p.x+5)?-1:1,nx=clamp(p.x+side*5.5,-A.XB+1,A.XB-1);p.x=nx;p.inv=Math.max(p.inv,.9);
  ring(ox,oy,COL.void,4.5,.4);ring(nx,p.y,COL.pink,3.5,.35);flash(nx,p.y,COL.void,5,.3);clearShots(ox,oy,2.5,COL.void);if(s){s.osc('sine',900,90,.25,.1);s.osc('sine',90,1100,.22,.08,{dl:.12});s.noise(.25,.15,{f0:4000,f1:300,q:2})}
  A.say(nx,p.y+2.2,p.prem==='harbship'?'Phase Shift!':'Phantom Shift!','#e3b6ff',15);
  if(p.prem==='voidstalker')setTimeout(()=>{if(!st())return;flash(ox,oy,COL.pink,7,.35);ring(ox,oy,COL.void,5,.35);area(ox,oy,3.5,AV(p,2,[4,5,6,7])*(p.pw||1),p,{cap:.006});clearShots(ox,oy,3.5,COL.void);const s2=S();s2&&s2.samp('boom',.4,1.5)},350)}

/* ---------- UTILITIES (automatic) ---------- */
function utilities(p,dt){const ps=p.ps,id=p.prem,s=S(),K=p.pw||1;
  if(id==='frostblade'){if(ps.shield<1&&(ps.shieldT-=dt)<=0){ps.shield=1;A.say(p.x,p.y+2.2,'Shield restored','#bff4ff',13);s&&s.osc('sine',800,1600,.3,.04)}
    if(ps.cd.u2<=0&&(enemiesNear(p,8)||shotsNear(p,4.5))){ps.cd.u2=8;nova(p,AV(p,2,[9,10,11,12]),4*K,COL.ice,COL.frost,AV(p,2,[2.5,3,3.5,4]))}}
  if(id==='celestialprime'){if(ps.shield<2&&(ps.shieldT-=dt)<=0){ps.shield++;ps.shieldT=AV(p,1,[12,10.5,9,7.5]);s&&s.osc('sine',600,1200,.3,.04)}
    if(ps.cd.u2<=0&&(enemiesNear(p,6.5)||shotsNear(p,4))){ps.cd.u2=9;titan(p)}}
  if(id==='infernox'){if(ps.cd.u1<=0&&A.enemies.filter(live).length>=3){ps.cd.u1=16;ps.od=AV(p,1,[5,6,7,8]);ps.sp0=p.sp;p.sp=ps.sp0*1.3;A.say(p.x,p.y+2.2,'Flame Overdrive!','#ffb066',15);if(s){s.noise(.6,.15,{f0:300,f1:3000,q:1});s.osc('sawtooth',80,240,.5,.06,{lp:800})}}
    if(ps.od>0){ps.od-=dt;if(Math.random()<.7)trail(p.x+rnd(-1,1),p.y+rnd(-1,1),Math.random()<.5?COL.flame:COL.fire,1.2,-3,.35);if(ps.od<=0)p.sp=ps.sp0}
    if(ps.cd.u2<=0&&shotsNear(p,2.4)){ps.cd.u2=6;const n=clearShots(p.x,p.y,AV(p,2,[3.6,4.2,4.8,5.4]),COL.ember);flash(p.x,p.y,COL.flame,6,.3);ring(p.x,p.y,COL.fire,4,.3);if(s)s.noise(.3,.15,{f0:2000,f1:400});A.say(p.x,p.y+2.2,'Ember Ward','#ffb066',13)}}
  if(id==='harbship'&&ps.cd.u2<=0&&A.enemies.some(e=>live(e)&&e.y>p.y+3)){ps.cd.u2=AV(p,1,[11,10,9,8]);const c=cluster(p);rift(p,clamp(c.x,-A.XB+3,A.XB-3),clamp(c.y,p.y+4,A.YT-2),5.2,3,3.6*K,6*K,COL.void,COL.emerald)}}
function nova(p,R,d,c1,c2,slow){const set=new Set();let r=1;const s=S();if(s){s.noise(.5,.2,{type:'highpass',f0:6000,f1:1500});s.osc('sine',1800,400,.4,.06)}
  ring(p.x,p.y,c1,R*1.4,.5);flash(p.x,p.y,c2,R*1.2,.4);const iv=setInterval(()=>{r+=R/6;area(p.x,p.y,r,d,p,{slow,cap:.006,set});clearShots(p.x,p.y,r,c2);if(r>=R)clearInterval(iv)},40);A.burst(p.x,p.y,c2,14,10)}
function titan(p){const s=S(),x=p.x,y=p.y,K=p.pw||1,TR=AV(p,2,[10,11,12,13]),tk=TR/10;flash(x,y,COL.gold,4,.4);setTimeout(()=>{if(!st())return;ring(x,y,COL.gold,14*tk,.55);ring(x,y,COL.sun,10*tk,.45);flash(x,y,COL.sun,10*tk,.35);A.shake=Math.max(A.shake,.6);
    area(x,y,TR,5*K,p,{cap:.006});clearShots(x,y,TR,COL.gold);for(const e of A.enemies)if(live(e)&&!boss(e)){const dx=e.x-x,dy=e.y-y,d=Math.hypot(dx,dy);if(d<TR&&d>.1){e.x+=dx/d*2.5;e.y+=dy/d*2.5}}
    if(s){s.samp('boom',.7,.7);s.sub&&s.sub(80,30,.6,.4)}},350)}

/* ---------- ULTIMATES ---------- */
PS.ultReady=p=>!!(p.ps&&p.ps.ult>=1&&!p.ps.ultOn);
PS.ult=p=>{if(!p||!p.alive||!p.prem||!st())return false;if(!p.ps||p.ps.id!==p.prem)init(p);const ps=p.ps;if(ps.ult<1||ps.ultOn)return false;ps.ult=0;ps.ultOn={t:0,pool:{max:0,used:0},k:0};
  const b=A.boss;ps.ultOn.pool.max=b?b.max*.05:0;const N={frostblade:'ABSOLUTE ZERO',infernox:'APOCALYPSE BURST',voidstalker:'PREDATOR UNLEASHED',celestialprime:'DIVINE ASCENSION',harbship:'ECLIPSE OVERDRIVE'}[p.prem];
  A.say(p.x,p.y+3,N+'!',['#bff4ff','#ffb066','#e3b6ff','#ffe08a','#d8a8ff'][['frostblade','infernox','voidstalker','celestialprime','harbship'].indexOf(p.prem)],22);return true};
const UP=ps=>ps.ultOn&&ps.ultOn.pool.max>0?ps.ultOn.pool:null;
function cap(ps){return ps.ultOn.pool.max>0?{cap:.05,pool:ps.ultOn.pool}:{cap:.05}}
function ultStep(p,dt){const ps=p.ps,U=ps.ultOn,id=p.prem,s=S(),K=p.pw||1;const t0=U.t;U.t+=dt;const at=q=>t0<q&&U.t>=q,x=p.x,y=p.y,d=ps.d;
  if(id==='frostblade'){if(U.t<1.2){ps.glow=U.t/1.2;if(Math.random()<.8){const a=rnd(0,TAU),r=rnd(3,6);trail(x+Math.cos(a)*r,y+Math.sin(a)*r,COL.ice,.8,0,.25)}A.burst(x,y,COL.frost,1,3)}
    if(at(.05)&&s){s.osc('sine',200,1600,1.2,.08,{a:1});s.noise(1.2,.12,{f0:1000,f1:6000,q:3,swell:.9})}
    if(at(1.2)){ps.glow=1.6;A.shake=Math.max(A.shake,1.6);flash(x,y,COL.white,18,.6);ring(x,y,COL.ice,30,.9);ring(x,y,COL.frost,22,.7);clearShots(x,y,60,COL.frost);if(s){s.samp('boom',.9,.6);s.noise(1.4,.4,{type:'highpass',f0:7000,f1:1200});s.sub&&s.sub(70,30,1,.6)}
      U.set=new Set();flash(x,y,COL.ice,40,.8);for(let i=0;i<28;i++){const a=i/28*TAU+rnd(-.05,.05),sp=rnd(18,26);proj({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,col:i%3?COL.frost:COL.ice,look:'shard',size:rnd(1,1.6),dmg:2*K,p,pool:UP(ps),pierce:3,life:1.6,slow:3,tr:COL.ice,trS:.8,trL:.3,trI:.025})}}
    if(U.t>1.2&&U.t<2.2){const r=(U.t-1.2)*36;area(x,y,r,18*K,p,{...cap(ps),slow:4,set:U.set});for(let i=0;i<4;i++){const a=rnd(0,TAU);A.burst(x+Math.cos(a)*r,y+Math.sin(a)*r,COL.frost,2,6)}}
    if(U.t>2.2){ps.glow=Math.max(0,ps.glow-dt*2);if(U.t>2.8)return true}}
  else if(id==='infernox'){if(U.t<1){ps.glow=U.t;if(Math.random()<.9)trail(x+rnd(-2.5,2.5),y+rnd(-2.5,2.5),Math.random()<.5?COL.flame:COL.fire,1.4,2,.4)}
    if(at(.05)&&s){s.osc('sawtooth',60,240,1,.1,{lp:400,lp1:3000,dist:true});s.noise(1,.2,{f0:300,f1:4000,q:1,swell:.9})}
    if(at(1)){ps.glow=1.5;flash(x,y,COL.flame,10,.4);for(let i=0;i<18;i++){const a=i/18*TAU;proj({x,y,vx:Math.cos(a)*18,vy:Math.sin(a)*18,col:i%2?COL.flame:COL.fire,look:'orb',size:1.1,dmg:3*K,p,pool:UP(ps),home:1,homeDelay:.35,turn:3,life:2.5,tr:COL.fire,trS:1.1,trL:.3,trI:.02,
      onHit:(sh)=>{flash(sh.x,sh.y,COL.flame,4,.3);area(sh.x,sh.y,2,1.2*K,p,{cap:.006,burn:2,pool:UP(ps)})}})}if(s){s.samp('rocket',.6,.8);s.samp('boom',.6,1.1)}}
    if(at(1.7)){A.shake=Math.max(A.shake,1.8);flash(x,y,COL.white,16,.5);ring(x,y,COL.fire,28,.9);ring(x,y,COL.flame,20,.7);clearShots(x,y,60,COL.ember);U.set=new Set();if(s){s.samp('boom',1,.5);s.sub&&s.sub(60,25,1.2,.7);s.noise(1.6,.4,{f0:4000,f1:120,q:.7})}}
    if(U.t>1.7&&U.t<2.6){const r=(U.t-1.7)*32;area(x,y,r,10*K,p,{...cap(ps),burn:3,set:U.set});for(let i=0;i<5;i++){const a=rnd(0,TAU);trail(x+Math.cos(a)*r,y+Math.sin(a)*r,COL.flame,1.6,0,.3)}}
    if(U.t>2.6){ps.glow=Math.max(0,ps.glow-dt*2);if(U.t>3)return true}}
  else if(id==='voidstalker'){if(U.t<.8){ps.glow=U.t/.8;A.burst(x,y,COL.void,1,4)}
    if(at(.05)&&s){s.osc('sawtooth',50,200,.8,.1,{lp:300,lp1:3500,dist:true});s.noise(.8,.15,{f0:300,f1:5000,q:2,swell:.95})}
    if(at(.8)){U.copies=[0,1,2,3].map(i=>{const h=holo(p,i%2?COL.pink:COL.void,.55,99);if(h){h.ang=i/4*TAU;h.fireT=i*.06;h.keep=(hh,dt2)=>{hh.ang+=dt2*1.6;hh.x=p.x+Math.cos(hh.ang)*4.2;hh.y=p.y+2.2+Math.sin(hh.ang)*2.2;hh.g.position.set(hh.x,hh.y,-.2);hh.mat.opacity=.45+.15*Math.sin(U.t*8+i);
        if((hh.fireT-=dt2)<=0){hh.fireT=.24;const tg=nearest(hh.x,hh.y,40);const a=tg?Math.atan2(tg.x-hh.x,tg.y-hh.y):0;proj({x:hh.x,y:hh.y+1,vx:Math.sin(a)*36,vy:Math.cos(a)*36,col:i%2?COL.pink:COL.void,look:'cres',size:.9,dmg:.85*K,p,pool:UP(ps),pierce:1,tr:COL.void,trS:.5,trL:.12})}}}return h});
      ring(x,y,COL.void,10,.5);flash(x,y,COL.pink,8,.4);if(s){s.osc('sine',1200,1210,2,.03,{trem:13});s.samp('shield',.5,1.4)}}
    if(at(4.6)){A.shake=Math.max(A.shake,1.6);(U.copies||[]).forEach(h=>{if(!h)return;h.keep=null;h.life=.01;flash(h.x,h.y,COL.void,8,.4);ring(h.x,h.y,COL.pink,8,.45);area(h.x,h.y,5,8*K,p,cap(ps));A.burst(h.x,h.y,COL.void,10,10)});
      flash(x,y,COL.white,14,.5);clearShots(x,y,60,COL.void);if(s){s.samp('boom',1,.45);s.sub&&s.sub(100,26,1.4,.8);s.noise(1.6,.4,{f0:5000,f1:150,q:.7})}}
    if(U.t>4.6){ps.glow=Math.max(0,ps.glow-dt*2);if(U.t>5.1)return true}}
  else if(id==='celestialprime'){if(U.t<1.2){ps.glow=U.t/1.2;if(Math.random()<.8){const a=rnd(0,TAU),r=rnd(2.5,5);trail(x+Math.cos(a)*r,y+Math.sin(a)*r,COL.gold,.9,0,.3)}}
    if(at(.05)&&s){[261.6,329.6,392,523.3].forEach((f,i)=>s.osc('sine',f,f*1.002,2.6,.04,{a:.8,trem:5+i}));s.noise(1.2,.1,{f0:2000,f1:4000,q:6,swell:.8})}
    if(at(.3)){U.aura=A.glow(COL.gold,1,true);A.scene.add(U.aura)}
    if(U.aura){const k=Math.min(1,U.t/1.2);U.aura.position.set(x,y,-.3);U.aura.scale.setScalar(9*k*(1+.08*Math.sin(U.t*8)));U.aura.material.opacity=.7}
    if(at(1.2)){const tgs=A.enemies.filter(live).sort((a,b)=>b.hp-a.hp).slice(0,6);for(let i=0;i<6;i++){const tg=tgs[i%Math.max(1,tgs.length)];const ox=(i-2.5)*.5;
        beam(p,i%2?COL.sun:COL.gold,1.1,1.8,tg?()=>live(tg)?tg:{x:tg.x,y:tg.y}:()=>({x:p.x+ox*8,y:A.YT}),14*K,{L:42,pool:ps.ultOn.pool.max>0?ps.ultOn.pool:null,clear:1,src:()=>({x:p.x+ox,y:p.y+1})})}
      if(s){s.osc('sawtooth',220,440,1.8,.07,{lp:3000});s.osc('sine',880,880,1.8,.03,{trem:14})}}
    if(at(3.1)){A.shake=Math.max(A.shake,1.8);flash(x,y,COL.white,18,.6);ring(x,y,COL.gold,30,.9);ring(x,y,COL.sun,22,.7);clearShots(x,y,60,COL.gold);U.set=new Set();if(s){s.samp('boom',1,.42);s.sub&&s.sub(90,24,1.5,.8)}}
    if(U.t>3.1&&U.t<4){const r=(U.t-3.1)*36;area(x,y,r,12*K,p,{...cap(ps),set:U.set})}
    if(U.t>4){ps.glow=Math.max(0,ps.glow-dt*2);if(U.aura){A.scene.remove(U.aura);U.aura=null}if(U.t>4.4)return true}}
  else if(id==='harbship'){if(U.t<1.4){ps.glow=U.t/1.4*1.2;for(let i=0;i<2;i++){const a=rnd(0,TAU),r=rnd(3,7);trail(x+Math.cos(a)*r,y+Math.sin(a)*r,Math.random()<.5?COL.void:COL.emerald,.9,0,.3)}}
    if(at(.05)&&s){s.osc('sawtooth',40,200,1.4,.12,{lp:300,lp1:3500,dist:true});s.noise(1.4,.2,{f0:200,f1:6000,q:2,swell:.95});s.sub&&s.sub(36,48,1.4,.4)}
    if(at(.2)){U.aura=A.glow(COL.void,1,true);U.aura2=A.glow(COL.emerald,1,true);A.scene.add(U.aura,U.aura2);A.say&&0}
    if(U.aura){const k=Math.min(1,U.t/1.4);U.aura.position.set(x,y,-.3);U.aura.scale.setScalar(12*k*(1+.1*Math.sin(U.t*7)));U.aura2.position.set(x,y,-.25);U.aura2.scale.setScalar(7*k*(1+.1*Math.sin(U.t*9+1)));U.aura.material.opacity=.7;U.aura2.material.opacity=.5}
    const wave=(n,off,col)=>{for(let i=0;i<n;i++){const a=off+i/n*TAU;proj({x,y,vx:Math.cos(a)*16,vy:Math.sin(a)*16,col,look:i%2?'cres':'bolt',size:1,len:2,dmg:2.4*K,p,pool:UP(ps),home:1,homeDelay:.3,turn:5,life:2.6,pierce:1,tr:col,trS:.9,trL:.25,trI:.025})}};
    if(at(1.4)){wave(20,0,COL.void);flash(x,y,COL.void,10,.4);ring(x,y,COL.emerald,12,.5);if(s){s.samp('shield',.6,1.2);s.samp('boom',.5,1.2)}}
    if(at(2)){wave(20,.16,COL.emerald);const c=cluster(p);rift(p,clamp(c.x-4,-A.XB+3,A.XB-3),clamp(c.y,p.y+4,A.YT-2),4.5,1.8,4*K,6*K,COL.void,COL.emerald,UP(ps));rift(p,clamp(c.x+4,-A.XB+3,A.XB-3),clamp(c.y+2,p.y+4,A.YT-2),4.5,1.8,4*K,6*K,COL.emerald,COL.void,UP(ps))}
    if(at(2.3)){[-1.2,0,1.2].forEach((ox,i)=>{beam(p,i===1?COL.void:COL.emerald,1.4,1.4,()=>({x:p.x+ox*4+Math.sin(U.t*2+i)*6,y:A.YT}),14*K,{L:44,pool:ps.ultOn.pool.max>0?ps.ultOn.pool:null,clear:1,src:()=>({x:p.x+ox*.6,y:p.y+1})})});if(s){s.osc('sawtooth',110,330,1.4,.07,{lp:2500})}}
    if(at(4.1)){A.shake=Math.max(A.shake,2.4);flash(x,y,COL.white,22,.7);ring(x,y,COL.void,34,1);ring(x,y,COL.emerald,26,.85);ring(x,y,COL.pink,18,.7);clearShots(x,y,60,COL.void);U.set=new Set();A.burst(x,y,COL.void,30,16);A.burst(x,y,COL.emerald,20,14);
      if(s){s.samp('boom',1,.4);s.samp('boom',.9,.6,{dl:.1});s.sub&&s.sub(90,22,2,.9);s.noise(2,.5,{f0:6000,f1:120,q:.7})}}
    if(U.t>4.1&&U.t<5.1){const r=(U.t-4.1)*38;area(x,y,r,16*K,p,{...cap(ps),set:U.set})}
    if(U.t>5.1){ps.glow=Math.max(0,ps.glow-dt*2);if(U.aura){A.scene.remove(U.aura,U.aura2);U.aura=null}if(U.t>5.6)return true}}
  return false}

/* ---------- engines: each ship's own exhaust ---------- */
const ENGX={frostblade:[-.15,0,.15],infernox:[-.14,.14],voidstalker:[-.09,.09],celestialprime:[-.13,.13],harbship:[-.16,0,.16]};
function engines(p,dt){const ps=p.ps,id=p.prem,d=ps.d;if((ps.eT=(ps.eT||0)-dt)>0)return;ps.eT=A.LOW()?.06:.035;const sc=(p.m.scale.x||.62)/.62,y=p.y-1.6*sc;
  (ENGX[id]||[0]).forEach((ex,i)=>{const x=p.x+ex*3.9*.62*1.15*sc*(1+(i%2?0:0));if(id==='frostblade'){trail(x,y,i===1?COL.white:COL.cyan,.9,-6,.3);if(Math.random()<.3)trail(x+rnd(-.3,.3),y-.3,COL.frost,.4,-3,.5)}
    else if(id==='infernox'){trail(x,y,Math.random()<.5?COL.flame:COL.fire,ps.od>0?1.6:1.1,-8,ps.od>0?.45:.3);if(Math.random()<.4)trail(x+rnd(-.4,.4),y-.4,COL.ember,.35,-5,.4)}
    else if(id==='voidstalker'){trail(x,y,Math.random()<.5?COL.void:COL.pink,.9,-6,.3)}
    else if(id==='celestialprime'){trail(x,y,COL.gold,1,-6,.3);if(Math.random()<.3)trail(x+rnd(-.4,.4),y-.3,COL.sun,.4,-3,.5)}
    else{trail(x,y,i===1?COL.emerald:COL.void,1.1,-7,.32);if(Math.random()<.3)trail(x+rnd(-.3,.3),y-.3,COL.emerald,.4,-4,.45)}})}

/* ---------- per-frame update (each premium pilot) ---------- */
PS.update=(p,dt)=>{if(!p.prem)return;if(!p.ps||p.ps.id!==p.prem)init(p);const ps=p.ps;ps.t+=dt;
  if(!p.alive){if(ps.shm)ps.shm.visible=false;return}
  for(const k in ps.cd)ps.cd[k]=Math.max(0,ps.cd[k]-dt);
  if(st()){if(!ps.ultOn)ps.ult=Math.min(1,ps.ult+dt/45);
    if(ps.cd.sec<=0&&A.enemies.some(live))secondary(p);utilities(p,dt);
    if(ps.ultOn&&ultStep(p,dt))ps.ultOn=null;
    if(p.ctrl==='cpu'&&ps.ult>=1&&!ps.ultOn&&A.enemies.filter(live).length>=3)PS.ult(p)}
  engines(p,dt);
  if(ps.shm){ps.shm.visible=ps.shield>0;ps.shHit=Math.max(0,(ps.shHit||0)-dt*3);const u=ps.shm.material.uniforms;u.uT.value=ps.t;u.uHP.value=p.prem==='celestialprime'?ps.shield/2:1;u.uHit.value=ps.shHit;u.uA.value=.7+.15*Math.sin(ps.t*4)}
  glowShip(p,ps.glow+(ps.od>0?.25:0)+.08*Math.sin(ps.t*3))};
/* once per frame: projectiles, fields, holograms, beams, burning enemies; enemy slow is read by the game's enemy loop */
PS.frame=dt=>{if(!A)return;updShots(dt);updFields(dt);updHolos(dt);updBeams(dt);
  for(const e of A.enemies){if(e.psSlow>0)e.psSlow-=dt;if(e.psBurn){const b=e.psBurn;b.t-=dt;if(live(e)){e.hp-=b.d*dt;e.lastHit=b.p;if(Math.random()<dt*10)trail(e.x+rnd(-.5,.5),e.y+rnd(-.5,.5),COL.flame,.7,2,.3)}if(b.t<=0)e.psBurn=null}}
  PS.ui()};
PS.slowK=e=>e.psSlow>0&&!boss(e)?.45:1;
PS.reset=()=>{for(const a of [shots,fields,holos,beams])for(const o of a){const m=o.m||o.g;if(m&&m.parent)m.parent.remove(m)}shots.length=fields.length=holos.length=beams.length=0};
/* demo controls (store previews and tests) */
PS.force=(p,k)=>{if(!p.ps||p.ps.id!==p.prem)init(p);const ps=p.ps;if(k==='sec')secondary(p);else if(k==='ult'){ps.ult=1;PS.ult(p)}else if(k==='u2'){ps.cd.u2=0;utilities(p,0)}else if(k==='u1'){ps.cd.u1=0;if(p.prem==='infernox'){ps.cd.u1=0;utilities(p,0)}else PS.absorb(p)}
  else if(k==='nova')nova(p,9,4,COL.ice,COL.frost,2.5);else if(k==='titan')titan(p);else if(k==='shift')phase(p)};
/* ULT button */
let ub=null;PS.ui=()=>{if(!ub){ub=document.getElementById('ultBtn');if(!ub)return}const p=A.players&&A.players[0];const on=st()&&p&&p.prem&&p.alive;ub.style.display=on?'':'none';if(!on)return;
  const ps=p.ps;if(!ps)return;const k=ps.ult;ub.style.setProperty('--k',(k*100).toFixed(0)+'%');ub.classList.toggle('ready',k>=1&&!ps.ultOn);ub.style.setProperty('--uc','#'+ps.d.c1.toString(16).padStart(6,'0'));ub.querySelector('span').textContent=ps.ultOn?'!!':k>=1?'ULT':Math.floor(k*100)+'%'};
})();
