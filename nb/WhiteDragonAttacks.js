/* THE FROST SOVEREIGN · five powers. Calm and readable: every move is shown before it lands, and its
   freezing (a slowed ship) is the threat that grows through the fight.
   1 Frostfire Breath · 2 Glacial Shard Storm · 3 Blizzard Wingstorm · 4 Frostbite Prison · 5 Absolute Zero */
(function(NB){
'use strict';
const WD=NB.WD=NB.WD||{},FX=NB.FX,C=FX.C,U=NB.U,T=THREE,PI=Math.PI,TAU=PI*2;const {clamp,lerp,segD,angD}=U;
const AT=WD.attacks={};const E=()=>WD.fx,X=()=>WD.sfx,A=()=>NB.A;
const MOUTH=new T.Vector3(0,-.012,.075);const mouth=B=>B.an.at('jaw',MOUTH,B.ring[B.ri=(B.ri+1)%64]);

/* ice crystal projectile: optional gentle tracking for a short while */
function crystal(B,x,y,a,sp,home,size=1){const m=E().crystal(size);m.position.set(x,y,2);const tg=B.target();
  const h={x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,ht:home,sp,life:6,spin:Math.random()*TAU,u(dt){this.life-=dt;
    if(this.ht>0&&tg&&tg.alive){this.ht-=dt;const cur=Math.atan2(this.vy,this.vx),want=Math.atan2(tg.y-this.y,tg.x-this.x);let d=want-cur;while(d>PI)d-=TAU;while(d<-PI)d+=TAU;const na=cur+clamp(d,-1.25*dt,1.25*dt);this.vx=Math.cos(na)*this.sp;this.vy=Math.sin(na)*this.sp}
    this.x+=this.vx*dt;this.y+=this.vy*dt;this.spin+=dt*4;m.position.set(this.x,this.y,2);m.rotation.z=Math.atan2(this.vy,this.vx)-PI/2;m.rotation.y=this.spin;
    if(Math.random()<.6)FX.p({x:this.x,y:this.y,z:1.8,vx:-this.vx*.1,vy:-this.vy*.1,c:Math.random()<.5?C.white:C.ice,s:.35*size,s1:0,life:.4,drag:2});
    if(NB.hitP(p=>Math.hypot(p.x-this.x,p.y-this.y)<.8*size)){E().shatter(this.x,this.y,1);X().tink(this.x);return false}
    if(this.y<A().YB-2.5){E().shatter(this.x,A().YB-2.5,.6);X().tink(this.x);return false}
    return !(Math.abs(this.x)>A().XB+5||this.y>A().YT+8||this.life<=0)},kill(){FX.kill(m)}};B.hz.push(h);return h}
WD.crystal=crystal;

/* 1 · FROSTFIRE BREATH: head up, throat fills with cold light, a freezing breath sweeps across the ship */
AT.breath={kind:'target',cd:6,start(B,o){const tg=B.target();B.an.play('breath');X().breathCharge(1.5);
  const m0=mouth(B).clone(),ap=tg?Math.atan2(tg.y-m0.y,tg.x-m0.x):-PI/2,dir=tg&&tg.x>B.e.x?1:-1,half=B.moving?.62:.46;
  const a0=clamp(ap-dir*half,-PI+.2,-.2),a1=clamp(ap+dir*half*1.1,-PI+.2,-.2);let t=0,tel=false,fire=false,snd=null,beam=null,glow=null;const trail=[];
  return {update(dt){t+=dt*B.spd;const Ux=B.U,m=mouth(B);
    if(t<1.6){Ux.uB.value=Math.min(3,t*2.4);Ux.uD.value=Math.min(4,t*3);FX.charge(m.x,m.y,m.z+1,Math.random()<.5?C.white:C.ice,3,5,.45,.4);if(!glow)glow=FX.light(C.ice,1);glow.position.set(m.x,m.y,m.z+1.5);const s=.5+t*2.4;glow.scale.set(s,s,1)}
    if(!tel&&t>=.5){tel=true;FX.teleSector(B.hz,m.x,m.y,(a0+a1)/2,Math.abs(a1-a0)/2+.06,34,1.1,C.ice,C.deep);FX.teleLine(B.hz,m.x,m.y,a0,NB.rayLen(m.x,m.y,a0),.45,C.ice,1.1,.6)}
    if(!fire&&t>=1.6){fire=true;snd=X().breath(B.e.x);beam=FX.beam(C.ice,3.6,2,C.deep);A().shake=Math.max(A().shake,.8)}
    if(fire&&beam){const k=clamp((t-1.6)/1.8,0,1),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,a=lerp(a0,a1,e),fade=t>3.4?clamp(1-(t-3.4)/.3,0,1):1,L=NB.rayLen(m.x,m.y,a);
      FX.aimBeam(beam,m.x,m.y,a,L,3.6*(.85+Math.random()*.15)*(fade*.6+.4));const Ub=beam.material.uniforms;Ub.uTime.value+=dt;Ub.uAlpha.value=Math.min(1,(t-1.6)*6)*fade;
      const rel=a+PI/2;B.an.extra.head={v:[.3,rel*.8,0],w:fade};B.an.extra.neck1={v:[0,rel*.4,0],w:fade};
      if(glow){glow.position.set(m.x,m.y,m.z+1.5);glow.scale.set(5,5,1)}E().frostSpray(m.x,m.y,a,L*.6,2.2);
      const ex=m.x+Math.cos(a)*L,ey=m.y+Math.sin(a)*L;if(Math.random()<.7){trail.push({x:ex,y:ey,t:2.2});E().mist(ex,ey,2,1,C.frost)}
      for(let i=0;i<2;i++)FX.p({x:ex,y:ey,z:1.5,vx:(Math.random()-.5)*10,vy:Math.random()*8,c:C.white,s:.45,s1:0,life:.5,drag:2,g:10});
      if(fade>.4)NB.hitP(p=>{if(segD(p.x,p.y,m.x,m.y,ex,ey)<1.1){NB.slow(p,2.4,.45);return true}return false})}
    for(let i=trail.length-1;i>=0;i--){const q=trail[i];q.t-=dt;if(q.t<=0){trail.splice(i,1);continue}for(const p of A().players)if(p.alive&&Math.hypot(p.x-q.x,p.y-q.y)<1.3)NB.slow(p,1.2,.6)}
    if(t>=3.75&&beam){snd&&snd.stop();FX.kill(beam);beam=null;if(glow){FX.kill(glow);glow=null};for(const k of ['head','neck1'])delete B.an.extra[k]}
    return t>=4.0&&!trail.length},cancel(){snd&&snd.stop();if(beam)FX.kill(beam);if(glow)FX.kill(glow);delete B.an.extra.head;delete B.an.extra.neck1}}}};

/* 2 · GLACIAL SHARD STORM: wings open, crystals grow along them, then two (or three) formations */
AT.shards={kind:'target',cd:6.5,start(B,o){const waves=B.ph>=3?3:2;B.an.play(waves>2?'shards3':'shards',{speed:B.spd});X().shardForm();
  const held=[];let t=0,made=false,fired=0;const times=waves>2?[1.3,1.95,2.45]:[1.3,1.95];
  return {update(dt){t+=dt*B.spd;const Ux=B.U;Ux.uA.value=t<1.3?Math.min(2.6,t*2.4):Math.max(.3,2.6-(t-1.3)*1.6);
    if(!made&&t>=.3){made=true;for(const s of ['L','R'])for(const bn of ['wing1','wing2','wingE','wing2','wing1']){const m=E().crystal(.1);held.push({m,s,bn,off:(Math.random()-.5)*2})}}
    held.forEach(h=>{const p=B.wp(h.bn+h.s);h.m.position.set(p.x+h.off*.6,p.y+h.off,2);h.m.scale.setScalar(Math.min(1.1,(t-.3)*1.2));h.m.rotation.z+=dt*2});
    if(t<1.3)for(const s of ['L','R']){const p=B.wp('wing2'+s);FX.p({x:p.x+(Math.random()-.5)*3,y:p.y+(Math.random()-.5)*4,z:1.5,vy:1.5,c:C.ice,s:.4,s1:0,life:.5})}
    while(fired<times.length&&t>=times[fired]){const w=fired++,tg=B.target(),px=tg?tg.x:0,py=tg?tg.y:-6;X().shardRelease(B.e.x);A().shake=Math.max(A().shake,.6);
      const take=held.splice(0,held.length>4?Math.ceil(held.length/(times.length-w)):held.length);take.forEach(h=>FX.kill(h.m));
      const c=B.wp('chest');
      if(w===0){for(let k=-3;k<=3;k++){const a=Math.atan2(py-c.y,px-c.x)+k*.15;crystal(B,c.x+Math.cos(a)*3,c.y+Math.sin(a)*3,a,13.5,(k===-2||k===2)?.8:0)}}
      else if(w===1){for(const s of ['L','R']){const p=B.wp('wingE'+s);for(let k=0;k<3;k++){const tx=px+(s==='L'?-1:1)*(3+k*2.6),a=Math.atan2(py-p.y,tx-p.x);crystal(B,p.x,p.y,a,12+k,k===1?.7:0)}}}
      else{for(let k=0;k<12;k++){const a=k/12*TAU+t;crystal(B,c.x+Math.cos(a)*4,c.y+Math.sin(a)*4,a,9,0,.85)}}}
    return t>=(waves>2?3.1:2.6)},cancel(){held.forEach(h=>FX.kill(h.m))}}}};

/* 3 · BLIZZARD WINGSTORM: wings pulled back, one massive beat — a freezing shockwave that shoves the ship
   away and slows it, then a blizzard of falling ice with gaps to slip through */
AT.blizzard={kind:'area',cd:9,start(B,o){B.an.play('blizzard',{speed:B.spd});X().windUp(1.5);let t=0,flapped=false,rows=0;const hit=new Set();
  return {update(dt){t+=dt*B.spd;const Ux=B.U,c=B.wp('chest');Ux.uA.value=t<1.6?Math.min(3,t*2):Math.max(.3,3-(t-1.6)*1.2);
    if(t<1.6){FX.swirl(c.x,c.y,Math.random()<.5?C.white:C.frost,3,12,-2.5,.35,1.4,.6);E().snow(2,.6)}
    if(!flapped&&t>=1.62){flapped=true;X().flap();A().shake=Math.max(A().shake,1.8);FX.screenFlash(.35,.8,'#d8f6ff');FX.tint(.45,'#0a3a7a');setTimeout(()=>FX.tint(B.ph>=3?.3:.15,'#0a3a7a'),900);
      const m=FX.wave({x:c.x,y:c.y,r:1,w:2.4,span:4,c1:C.white,c2:C.ice,size:46,ro:31});const cx=c.x,cy=c.y;
      B.hz.push({R:1,u(dt){this.R+=24*dt;const Uw=m.material.uniforms;Uw.uR.value=this.R;Uw.uTime.value+=dt;Uw.uAlpha.value=Math.max(0,1-this.R/46);
        for(const p of A().players){if(!p.alive)continue;const dx=p.x-cx,dy=p.y-cy,d=Math.hypot(dx,dy)+1e-4;if(Math.abs(d-this.R)<2.2){p.x=clamp(p.x+dx/d*26*dt,-A().XB,A().XB);p.y=clamp(p.y+dy/d*26*dt,A().YB,3);if(!hit.has(p)){hit.add(p);NB.slow(p,1.6,.55)}}}
        return this.R<46},kill(){FX.kill(m)}})}
    if(flapped&&t<4.6){E().snow(5,2.2);for(let i=0;i<2;i++)FX.p({x:(Math.random()-.5)*36,y:A().YT+2,z:1,vx:-6,vy:-22,c:C.white,s:.3,s1:.2,life:1.4,a:.6,drag:0})
      const due=Math.floor((t-1.9)/.5);while(rows<=due&&rows<6){const r=rows++;const gap=(Math.random()-.5)*16;for(let k=-3;k<=3;k++){const x=k*5+(r%2)*2.5;if(Math.abs(x-gap)<3)continue;crystal(B,x,A().YT+3,-PI/2-.18,9.5+r*.4,0,.65)}}}
    return t>=4.8},cancel(){}}}};

/* 4 · FROSTBITE PRISON: the dragon rears, claws spread; a field of ice locks around the ship. Moving
   hard cracks it open; staying still lets the icicle fall. */
AT.prison={kind:'area',cd:10,start(B,o){const tg=B.target();B.an.play('prison');X().prisonCast();let px=tg?tg.x:0,py=tg?tg.y:-6;if(tg&&B.moving){px+=B.tv.x*.5;py+=B.tv.y*.5}
  px=clamp(px,-11,11);py=clamp(py,A().YB+3,0.5);const R=4.4;let t=0,dome=null,shut=false,integ=1,spiked=false,done=false,last=new Map();
  return {update(dt){t+=dt;const Ux=B.U;Ux.uB.value=t<1.3?t*2:Math.max(0,2.6-(t-1.3));
    if(t>=.4&&!this.tel){this.tel=1;FX.teleDisc(B.hz,px,py,R,.95,C.ice,C.deep,false)}
    if(!shut&&t>=1.35){shut=true;X().freeze();dome=E().dome(R);dome.position.set(px,py,0);FX.flash(px,py,2,C.ice,9,.4);E().shatter(px,py,1.4)}
    if(shut&&!done){const ud=dome.userData;ud.sph.material.uniforms.uT.value+=dt;ud.sph.material.uniforms.uHP.value=integ;ud.sph.material.uniforms.uA.value=.85;
      for(const p of A().players){if(!p.alive)continue;const d=Math.hypot(p.x-px,p.y-py);if(d<R){NB.slow(p,.15,.38);const l=last.get(p);if(l)integ-=Math.hypot(p.x-l.x,p.y-l.y)*.085;last.set(p,{x:p.x,y:p.y})}}
      E().mist(px,py,R*1.4,1,C.frost);
      if(!spiked&&t>=2.35){spiked=true;FX.teleDisc(B.hz,px,py,2.3,.85,C.warn,C.ice,true);const sx=px,sy=py;
        const ic=E().crystal(2.2);ic.position.set(sx,sy+16,2);B.hz.push({t:0,u(dt){this.t+=dt;if(this.t<.85){ic.position.y=sy+16-ss2(this.t/.85)*16;ic.rotation.z=PI;return true}
          if(!this.b){this.b=1;E().shatter(sx,sy,2);X().shatter(1.4);A().shake=Math.max(A().shake,1.2);NB.hitP(p=>Math.hypot(p.x-sx,p.y-sy)<2.4)}return false},kill(){FX.kill(ic)}})}
      if(integ<=0||t>=4.6){done=true;X().crack();setTimeout(()=>X().shatter(1),120);E().shatter(px,py,2.2);dome.userData.ring.forEach(s=>{const a=Math.atan2(s.position.y,s.position.x);crystalBits(B,px+s.position.x,py+s.position.y,a)});FX.kill(dome);dome=null}}
    return done&&t>=3.0},cancel(){if(dome)FX.kill(dome)}}}};
const ss2=x=>x*x;
function crystalBits(B,x,y,a){for(let i=0;i<4;i++)FX.p({x,y,z:1.6,vx:Math.cos(a+(Math.random()-.5))*8,vy:Math.sin(a+(Math.random()-.5))*8,c:C.ice,s:.5,s1:0,life:.7,drag:1.5,g:8})}

/* 5 · ABSOLUTE ZERO: wings fully open, the battlefield freezes over, a crystal sphere grows and bursts
   into rings of ice; a last shattering shockwave freezes everything it touches */
AT.zero={kind:'ultimate',cd:28,start(B,o){B.an.play('zero');B.home={x:0,y:B.hy+.6};NB.UI.show('ABSOLUTE ZERO','THE AIR ITSELF FREEZES','frost',2.4);X().roar(1.2);X().zeroCharge(4.2);
  FX.dark(.85,1.2);FX.tint(.7,'#06306a');B.say('zero','Feel absolute zero.',2.4);
  let t=0,sph=null,made=false,burst=0,wave=false;const fired=[4.9,5.7,6.5];
  return {update(dt){t+=dt;const Ux=B.U,c=B.wp('chest');E().snow(6,1);Ux.uD.value=t<7.6?Math.min(6,t*2):2;Ux.uA.value=t<7.6?Math.min(3.2,t*1.5):1;Ux.uRim.value=t<7.6?Math.min(1.2,t*.4):Math.max(0,1.2-(t-7.6));
    if(t>=1.3&&!made){made=true;sph=E().crystalSphere()}
    if(sph){const k=clamp((t-1.3)/3.4,0,1),R=1+k*8.5,ud=sph.userData;sph.position.set(c.x,c.y,1);sph.scale.setScalar(R);sph.rotation.z+=dt*.6;sph.rotation.y+=dt*.4;ud.sph.material.uniforms.uT.value=t;ud.sph.material.uniforms.uA.value=.55+.3*Math.sin(t*9);
      ud.orb.forEach((s,i)=>{const a=i/12*TAU+t*1.4;s.position.set(Math.cos(a)*1.05,Math.sin(a)*1.05,.2);s.rotation.z=a;s.scale.setScalar(.12)});
      FX.charge(c.x,c.y,1.5,Math.random()<.5?C.white:C.ice,3,R*1.6,.6,.5);A().shake=Math.max(A().shake,k*.5)}
    while(burst<fired.length&&t>=fired[burst]){const w=burst++;if(w===0&&sph){X().zeroBlast();FX.screenFlash(.8,.9,'#e8fbff');A().slowT=Math.max(A().slowT,.4);A().shake=2.6;FX.kill(sph);sph=null}
      else X().shardRelease(0);const n=14,off=w*PI/n+(Math.random()-.5)*.2;for(let i=0;i<n;i++){const a=off+i/n*TAU;crystal(B,c.x+Math.cos(a)*2,c.y+Math.sin(a)*2,a,10.5+w,0,1)}}
    if(!wave&&t>=7.6){wave=true;X().shatter(2);FX.screenFlash(.5,.7,'#bff4ff');const cx=c.x,cy=c.y,hit=new Set();FX.ring(B.hz,cx,cy,{sp:22,max:50,w:2.2,c1:C.white,c2:C.ice});
      B.hz.push({R:1,u(dt){this.R+=22*dt;for(const p of A().players)if(p.alive&&!hit.has(p)&&Math.abs(Math.hypot(p.x-cx,p.y-cy)-this.R)<1.5){hit.add(p);NB.slow(p,1.8,.45)}return this.R<50}});FX.dark(.3,.8);FX.tint(.3,'#06306a')}
    if(t>=9.6){B.home=null;return true}return false},cancel(){if(sph)FX.kill(sph);B.home=null}}}};
})(window.NB=window.NB||{});
