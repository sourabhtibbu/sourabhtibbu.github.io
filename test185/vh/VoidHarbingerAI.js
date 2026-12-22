/* VOID HARBINGER · AI: follows its target, reads how the pilot moves, and picks the next power.
   A pilot who keeps moving gets area control (Wingstorm fans, Gravitational Prison, Tail Strike bands,
   Phantom Legion); a pilot who sits still gets targeted strikes (Predator's Wrath, the Execution Beam,
   homing blades). Never the same power twice in a row; every power has a cooldown and a telegraph. */
(function(VH){
'use strict';
const AI=VH.AI={};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
AI.track=(B,dt)=>{const A=B.A,ps=A.players.filter(p=>p.alive);if(!ps.length){B.tgt=null;return}
  if(!B.tgt||!B.tgt.alive||!ps.includes(B.tgt))B.tgt=ps[Math.floor(Math.random()*ps.length)];
  const p=B.tgt,lx=B.lp?B.lp.x:p.x,ly=B.lp?B.lp.y:p.y,vx=(p.x-lx)/Math.max(dt,1e-3),vy=(p.y-ly)/Math.max(dt,1e-3);B.lp={x:p.x,y:p.y};
  const k=Math.min(1,dt*3);B.tv.x+=(clamp(vx,-40,40)-B.tv.x)*k;B.tv.y+=(clamp(vy,-40,40)-B.tv.y)*k;
  const sp=Math.hypot(B.tv.x,B.tv.y);B.mv+=(sp-B.mv)*Math.min(1,dt*.9);B.moving=B.mv>3.6};
AI.move=(B,dt)=>{const A=B.A,e=B.e,p=B.tgt,t=B.an.T;let tx,ty,k=1.6;
  if(B.lunge){tx=B.lunge.x;ty=B.lunge.y;k=B.lunge.k}
  else if(B.home){tx=B.home.x;ty=B.home.y;k=2}
  else{tx=clamp((p?p.x*.5:0)+Math.sin(t*.37)*3.2,-8.5,8.5);ty=VH.HY+Math.sin(t*.61)*.55+(B.ph>=3?-.3:0)}
  const ax=(tx-e.x)*k*k-B.vel.x*2*k,ay=(ty-e.y)*k*k-B.vel.y*2*k;B.vel.x+=ax*dt;B.vel.y+=ay*dt;e.x+=B.vel.x*dt;e.y+=B.vel.y*dt};
AI.pick=(B)=>{const AT=VH.Attacks,D=VH.Phases.DEF[B.ph],now=B.time;
  if(B.force){const f=B.force;B.force=null;return f}
  if(B.ph>=3&&now-(B.cd.eclipse||-99)>=30&&B.lastAtk!=='eclipse')return 'eclipse';
  const c=[];for(const k in D.pool){const a=AT[k];if(!a||k===B.lastAtk||k===B.prevAtk&&Object.keys(D.pool).length>3)continue;if(a.ok&&!a.ok(B))continue;
    const ready=now-(B.cd[k]||-99)>=a.cd/(B.ph>=3?1.25:1);if(!ready)continue;let w=D.pool[k];
    if(a.kind==='area')w*=B.moving?2.2:.8;if(a.kind==='target')w*=B.moving?.8:2.2;c.push([k,w])}
  if(!c.length){for(const k in D.pool)if(k!==B.lastAtk&&(!AT[k].ok||AT[k].ok(B)))c.push([k,D.pool[k]])}
  let s=c.reduce((a,b)=>a+b[1],0)*Math.random();for(const [k,w] of c){if((s-=w)<=0)return k}return c.length?c[c.length-1][0]:'wingstorm'};
/* phase III combinations: a lingering hazard plus a body attack, or a two-hit chain */
const COMBO={gravity:['wingstorm','predator','tail'],phantom:['tail','wingstorm'],tail:['predator'],predator:['tail']};
AI.update=(B,dt)=>{AI.track(B,dt);AI.move(B,dt);
  if(B.trans||B.dying||!B.e.entered)return;
  const busy=B.acts.some(a=>!a.free);if(busy)return;
  if(B.queue){const q=B.queue;B.queue=null;B.startAtk(q.k,q.o||{});return}
  B.gap-=dt;if(B.gap>0)return;
  const k=AI.pick(B);const o={};
  const final=B.A.mode==='campaign'&&B.A.level===100;
  if(B.ph>=3&&k!=='eclipse'&&COMBO[k]&&Math.random()<(final?.75:.55)){const opts=COMBO[k].filter(x=>x!==k);B.queue={k:opts[Math.floor(Math.random()*opts.length)],o:{}}}
  else if(k==='predator'&&(B.ph>=2&&!B.moving||B.ph>=3)&&Math.random()<.6){B.queue={k:'predator',o:{combo:1}}}
  B.startAtk(k,o);B.gap=VH.Phases.DEF[B.ph].gap*(k==='eclipse'?1.6:final?.8:1)};
})(window.VH=window.VH||{});
