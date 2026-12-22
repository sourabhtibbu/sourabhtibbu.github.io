/* THE INFERNO TYRANT · five powers. Constant pressure: wide sweeps, many fireballs, lanes of fire, pools
   of magma. Every blast is marked before it lands.
   1 Inferno Breath · 2 Dragonfire Barrage · 3 Hellfire Wingstorm · 4 Magma Eruption · 5 Apocalyptic Inferno */
(function(NB){
'use strict';
const RD=NB.RD=NB.RD||{},FX=NB.FX,C=FX.C,T=THREE,PI=Math.PI,TAU=PI*2;const {clamp,lerp,segD,angD}=NB.U;
const AT=RD.attacks={};const E=()=>RD.fx,X=()=>RD.sfx,A=()=>NB.A;
const MOUTH=new T.Vector3(.03,-.014,.085);const mouth=B=>B.an.at('jaw',MOUTH,B.ring[B.ri=(B.ri+1)%64]);

/* a fireball: straight, or lobbed to a marked point where it bursts */
function fireball(B,x,y,o){const m=E().fireball(o.size||1);m.position.set(x,y,2);
  const h={x,y,t:0,u(dt){this.t+=dt;
    if(o.tx!=null){const k=Math.min(1,this.t/o.dur),px=this.x,py=this.y;this.x=lerp(x,o.tx,k);this.y=lerp(y,o.ty,k)+Math.sin(k*PI)*(o.arc||4);E().trail(this.x,this.y,(this.x-px)/dt,(this.y-py)/dt,o.size||1);
      if(k>=1){E().boom(this.x,this.y,1.1);X().boom(this.x);NB.hitP(p=>Math.hypot(p.x-this.x,p.y-this.y)<(o.r||2.1));return false}}
    else{this.x+=o.vx*dt;this.y+=o.vy*dt;E().trail(this.x,this.y,o.vx,o.vy,o.size||1);
      if(NB.hitP(p=>Math.hypot(p.x-this.x,p.y-this.y)<.85*(o.size||1))){E().boom(this.x,this.y,.8);X().boom(this.x,.7);return false}
      if(this.y<A().YB-2.5){E().boom(this.x,A().YB-2.5,.7);X().boom(this.x,.6);return false}if(Math.abs(this.x)>A().shotBounds.side||this.y>A().shotBounds.top)return false}
    m.position.set(this.x,this.y,2);const s=(o.size||1)*(1+.15*Math.sin(this.t*30));m.scale.setScalar(s);return true},kill(){FX.kill(m)}};B.hz.push(h);return h}
RD.fireball=fireball;

/* 1 · INFERNO BREATH: head thrown back, fire gathers in the throat, an enormous flame sweeps the field */
AT.inferno={kind:'area',cd:5.5,start(B,o){const tg=B.target();B.an.play('inferno');X().fireCharge(1.3);
  const m0=mouth(B).clone(),ap=tg?Math.atan2(tg.y-m0.y,tg.x-m0.x):-PI/2,dir=Math.random()<.5?1:-1,half=B.moving?.85:.7;
  const a0=clamp(ap-dir*half,-PI+.18,-.18),a1=clamp(ap+dir*half,-PI+.18,-.18);let t=0,tel=false,fire=false,snd=null,beam=null,glow=null;
  return {update(dt){t+=dt*B.spd;const U=B.U,m=mouth(B);
    if(t<1.4){U.uB.value=Math.min(3.2,t*2.8);FX.charge(m.x,m.y,m.z+1,Math.random()<.5?C.ember:C.fire,3,5,.45,.45);E().heat(m.x,m.y,2);if(!glow)glow=FX.light(C.flame,1);glow.position.set(m.x,m.y,m.z+1.4);const s=.6+t*2.6;glow.scale.set(s,s,1)}
    if(!tel&&t>=.4){tel=true;FX.teleSector(B.hz,m.x,m.y,(a0+a1)/2,Math.abs(a1-a0)/2+.06,36,1.0,C.flame,C.red);FX.teleLine(B.hz,m.x,m.y,a0,NB.rayLen(m.x,m.y,a0),.5,C.flame,1.0,.6)}
    if(!fire&&t>=1.4){fire=true;snd=X().flame(B.e.x);beam=FX.beam(C.flame,4.6,1,C.red);A().shake=Math.max(A().shake,1.2)}
    if(beam){const k=clamp((t-1.4)/2.0,0,1),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,a=lerp(a0,a1,e),fade=t>3.4?clamp(1-(t-3.4)/.3,0,1):1,L=NB.rayLen(m.x,m.y,a);
      FX.aimBeam(beam,m.x,m.y,a,L,4.6*(.85+Math.random()*.2)*(fade*.6+.4));const Ub=beam.material.uniforms;Ub.uTime.value+=dt;Ub.uAlpha.value=Math.min(1,(t-1.4)*6)*fade;Ub.uHot.value=.2+.2*Math.sin(t*30);
      const rel=a+PI/2;B.an.extra.head={v:[.2,rel*.8,0],w:fade};B.an.extra.neck1={v:[0,rel*.4,0],w:fade};glow&&(glow.position.set(m.x,m.y,m.z+1.4),glow.scale.set(6,6,1));
      for(let i=0;i<2;i++){const d=Math.random()*L;E().heat(m.x+Math.cos(a)*d,m.y+Math.sin(a)*d,2)}
      const ex=m.x+Math.cos(a)*L,ey=m.y+Math.sin(a)*L;E().ember(ex,ey,3,2);if(Math.random()<.3)E().smoke(ex,ey,1,2);A().shake=Math.max(A().shake,.5*fade);
      if(fade>.4)NB.hitP(p=>segD(p.x,p.y,m.x,m.y,ex,ey)<1.45)}
    if(t>=3.75&&beam){snd&&snd.stop();FX.kill(beam);beam=null;if(glow){FX.kill(glow);glow=null}delete B.an.extra.head;delete B.an.extra.neck1}
    return t>=3.9},cancel(){snd&&snd.stop();if(beam)FX.kill(beam);if(glow)FX.kill(glow);delete B.an.extra.head;delete B.an.extra.neck1}}}};

/* 2 · DRAGONFIRE BARRAGE: head raised, fireballs swirl in the mouth, then volleys — aimed shots at the
   ship and lobbed bombs onto marked spots around it */
AT.barrage={kind:'target',cd:5,start(B,o){B.an.play('barrage',{speed:B.spd});X().fireCharge(1);let t=0,v=0;const orbs=[];const times=B.ph>=3?[1.15,1.55,1.95]:[1.15,1.55,1.95];
  return {update(dt){t+=dt*B.spd;const m=mouth(B),U=B.U;U.uB.value=t<1.1?t*2.8:Math.max(1,U.uB.value);
    if(t>.2&&t<1.1&&orbs.length<4&&Math.random()<.2)orbs.push(E().fireball(.4));orbs.forEach((q,i)=>{const a=t*6+i*TAU/4;q.position.set(m.x+Math.cos(a)*1.2,m.y+Math.sin(a)*.8,m.z+1.5)});
    while(v<times.length&&t>=times[v]){const w=v++,tg=B.target(),px=tg?tg.x:0,py=tg?tg.y:-6;X().spit(m.x);if(orbs.length)FX.kill(orbs.shift());
      if(w===0||w===2&&B.ph<3){for(let k=-1;k<=1;k++){const a=Math.atan2(py-m.y,px-m.x)+k*.12;fireball(B,m.x,m.y,{vx:Math.cos(a)*17,vy:Math.sin(a)*17,size:.9})}}
      else{const n=B.ph>=2?6:5;for(let k=0;k<n;k++){const tx=clamp(px+(k-(n-1)/2)*4.2+(Math.random()-.5)*1.2,-13,13),ty=clamp(py+(Math.random()-.5)*4,A().YB+1,2);
        FX.teleDisc(B.hz,tx,ty,2.1,1.15,C.warn,C.fire,false);fireball(B,m.x,m.y,{tx,ty,dur:1.15,arc:4+k%2*2,size:.85,r:2.1})}}}
    if(t>=2.1)orbs.splice(0).forEach(q=>FX.kill(q));return t>=2.8},cancel(){orbs.forEach(q=>FX.kill(q))}}}};

/* 3 · HELLFIRE WINGSTORM: wing beats throw curved walls of fire down the screen, each with one open lane;
   flame pinwheels spin from the wingtips */
function fireWall(B,gap,delay){const N=40,rib=[FX.ribbon(N,C.flame,2.2,0,C.red),FX.ribbon(N,C.flame,2.2,0,C.red)];rib.forEach(r=>r.visible=false);
  const h={t:-delay,yc:A().YT+4,u(dt){this.t+=dt;if(this.t<0)return true;rib.forEach(r=>{r.visible=true;r.material.uniforms.uTime.value+=dt});this.yc-=7.2*dt;
    const pts=[[],[]];for(let i=0;i<=N*2;i++){const x=-19+i*38/(N*2),y=this.yc-3*(1-Math.pow(x/19,2));const side=x<gap-2.6?0:x>gap+2.6?1:-1;if(side>=0)pts[side].push({x,y,z:1.7})}
    const pick=q=>{const r=[];for(let i=0;i<N;i++)r.push(q[Math.round(i*(q.length-1)/(N-1))]);return r};pts.forEach((q,i)=>{if(q.length>1){rib[i].visible=true;rib[i].userData.set(pick(q))}else rib[i].visible=false});
    if(Math.random()<.9){const x=(Math.random()-.5)*36;if(Math.abs(x-gap)>2.6)E().ember(x,this.yc-3*(1-Math.pow(x/19,2)),1,1)}
    NB.hitP(p=>{if(Math.abs(p.x-gap)<2.4)return false;const y=this.yc-3*(1-Math.pow(p.x/19,2));return Math.abs(p.y-y)<.95});return this.yc>A().YB-6},kill(){rib.forEach(r=>FX.kill(r))}};B.hz.push(h);return h}
AT.hellfire={kind:'area',cd:8,start(B,o){B.an.play('hellfire',{speed:B.spd});let t=0,f=0;const flaps=[1.1,1.65,2.2],tg=B.target();let lane=tg?clamp(tg.x+(Math.random()<.5?-6:6),-11,11):0;
  return {update(dt){t+=dt*B.spd;const U=B.U;U.uA.value=Math.min(1.8,t*2.5);
    for(const s of ['L','R']){const p=B.wp('wing2'+s);if(Math.random()<.6)E().ember(p.x,p.y,1,3)}
    while(f<flaps.length&&t>=flaps[f]){f++;X().wing();A().shake=Math.max(A().shake,.9);fireWall(B,lane,0);X().wall(lane);lane=clamp(-lane*.6+(Math.random()-.5)*10,-11,11);
      for(const s of ['L','R']){const p=B.wp('wingE'+s),sg=s==='L'?1:-1;for(let k=0;k<3;k++){const a=-PI/2+sg*(.4+k*.35)+f*.2*sg;fireball(B,p.x,p.y,{vx:Math.cos(a)*8,vy:Math.sin(a)*8,size:.6})}}}
    return t>=3.3},cancel(){}}}};

/* 4 · MAGMA ERUPTION: head down, wings wide; glowing pools swell across the field and burst upward */
AT.magma={kind:'area',cd:8,start(B,o){B.an.play('magma');X().magma();const tg=B.target(),px=tg?tg.x:0,py=tg?tg.y:-6;
  const waves=B.ph>=3?2:1,zones=[];for(let w=0;w<waves;w++){const n=5;for(let k=0;k<n;k++){let x=k===0&&w===0?px:(Math.random()-.5)*24,y=k===0&&w===0?py:A().YB+1+Math.random()*10;zones.push({x:clamp(x,-12,12),y:clamp(y,A().YB+1,1.5),at:.6+w*1.6+k*.22,go:false})}}
  let t=0;return {update(dt){t+=dt;const U=B.U;U.uA.value=Math.min(1.1,t*1.5);U.uB.value=1.5;
    zones.forEach(z=>{if(!z.tel&&t>=z.at-0.0){z.tel=1;FX.teleDisc(B.hz,z.x,z.y,2.5,1.3,C.flame,C.red,false)}
      if(z.tel&&!z.go&&t<z.at+1.3&&Math.random()<.4)FX.p({x:z.x+(Math.random()-.5)*3,y:z.y+(Math.random()-.5)*2,z:1,vy:1.5,c:C.flame,s:.5,s1:0,life:.5})
      if(!z.go&&t>=z.at+1.3){z.go=true;X().erupt(z.x);E().boom(z.x,z.y,1.2);A().shake=Math.max(A().shake,.8);NB.hitP(p=>Math.hypot(p.x-z.x,p.y-z.y)<2.4);
        const col=E().flameCol(z.x,z.y-1,13);B.hz.push({t:0,u(dt){this.t+=dt;const Uc=col.material.uniforms;Uc.uTime.value+=dt;Uc.uAlpha.value=Math.max(0,1-this.t/.75)*1.3;col.scale.x=3.2*(1+this.t);E().ember(z.x,z.y+Math.random()*10,2,2);
          if(this.t<.45)NB.hitP(p=>Math.abs(p.x-z.x)<1.4&&p.y>z.y-1&&p.y<z.y+12);return this.t<.75},kill(){FX.kill(col)}})}});
    return zones.every(z=>z.go)&&t>=3.2},cancel(){}}}};

/* 5 · APOCALYPTIC INFERNO: wings at full stretch, the whole body glowing, a sun of fire at the mouth, a
   devastating sweep (one side stays safe), rotating rings of flame with one opening, a final explosion */
AT.apoc={kind:'ultimate',cd:30,start(B,o){B.an.play('apoc');B.home={x:0,y:B.hy+.8};NB.UI.show('APOCALYPTIC INFERNO','THE SKY IS BURNING','fire',2.4);X().roar(1.3);X().apocCharge(3.2);
  FX.dark(.8,1.2);FX.tint(.75,'#5a1000');B.say('apoc','Burn with the sky!',2.4);
  const side=Math.random()<.5?1:-1;let t=0,sun=null,beam=null,snd=null,rings=0,boom=false,tel=false;const a0=side>0?-PI+.2:-.2,a1=side>0?-.62:-PI+.62;
  return {update(dt){t+=dt;const U=B.U,m=mouth(B),c=B.wp('chest');U.uEmi.value=t<10?Math.min(2.2,1+t*.4):Math.max(1,2.2-(t-10));U.uRage.value=Math.min(.8,t*.35);U.uA.value=1.4;U.uB.value=3;
    E().heat(c.x,c.y,10);if(Math.random()<.7)E().ember((Math.random()-.5)*34,A().YB-2,2,1);
    if(!sun&&t>=.5&&t<3.6){sun=E().sun()}if(sun){const k=clamp((t-.5)/2.8,0,1);sun.position.set(m.x,m.y,m.z+2);sun.scale.setScalar(.5+k*3.6);sun.userData.s.material.uniforms.uT.value=t;sun.userData.s.material.uniforms.uA.value=.8;sun.userData.core.material.opacity=.9;FX.charge(m.x,m.y,m.z+2,C.flame,4,10,.6,.6)}
    if(!tel&&t>=2.2){tel=true;FX.teleSector(B.hz,m.x,m.y,(a0+a1)/2,Math.abs(a1-a0)/2+.05,40,1.4,C.flame,C.red);NB.UI.toast(side>0?'Get to the right!':'Get to the left!',1.6)}
    if(!beam&&t>=3.6){if(sun){FX.kill(sun);sun=null}beam=FX.beam(C.flame,7.5,1,C.red);snd=X().flame(0);A().shake=2.2;FX.screenFlash(.35,.5,'#ffb066')}
    if(beam){const k=clamp((t-3.6)/2.6,0,1),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,a=lerp(a0,a1,e),fade=t>6.2?clamp(1-(t-6.2)/.3,0,1):1,L=NB.rayLen(m.x,m.y,a);
      FX.aimBeam(beam,m.x,m.y,a,L,7.5*(.85+Math.random()*.2)*(fade*.6+.4));const Ub=beam.material.uniforms;Ub.uTime.value+=dt;Ub.uAlpha.value=fade;Ub.uHot.value=.4;
      const ex=m.x+Math.cos(a)*L,ey=m.y+Math.sin(a)*L;E().ember(ex,ey,4,3);E().smoke(ex,ey,1,3);if(fade>.4)NB.hitP(p=>segD(p.x,p.y,m.x,m.y,ex,ey)<2.3);
      if(t>=6.55){FX.kill(beam);beam=null;snd&&snd.stop()}}
    while(rings<3&&t>=6.9+rings*1.25){const r=rings++,open=Math.atan2(-6-c.y,(B.target()?B.target().x:0)-c.x)+(r-1)*.9,cx=c.x,cy=c.y,spin=(r%2?1:-1)*.35;X().wing();X().wall(0);
      const m2=FX.wave({x:cx,y:cy,r:1,w:1.6,span:PI-.55,ang:open+PI,c1:C.ember,c2:C.fire,size:44,ro:31});
      B.hz.push({R:1,a:open,u(dt){this.R+=12*dt;this.a+=spin*dt;const Uw=m2.material.uniforms;Uw.uR.value=this.R;Uw.uAng.value=this.a+PI;Uw.uTime.value+=dt;Uw.uAlpha.value=Math.min(1,this.R/3)*(this.R>38?(44-this.R)/6:1);
        NB.hitP(p=>{const d=Math.hypot(p.x-cx,p.y-cy);return Math.abs(d-this.R)<.95&&angD(Math.atan2(p.y-cy,p.x-cx),this.a)>.6});return this.R<44},kill(){FX.kill(m2)}})}
    if(!boom&&t>=10.6){boom=true;X().inferno();FX.screenFlash(.9,1.1,'#ffd2a0');A().shake=3;A().slowT=Math.max(A().slowT,.6);for(let i=0;i<3;i++)FX.ring(B.hz,c.x,c.y,{r0:1-i*3,sp:24,max:46,c1:C.ember,c2:[C.fire,C.flame,C.red][i]});
      for(let i=0;i<14;i++)E().boom(c.x+(Math.random()-.5)*14,c.y+(Math.random()-.5)*10,1.3);FX.dark(.3,.8);FX.tint(.35,'#5a1000');B.vuln=2.5;A().say(c.x,c.y-4,'EXPOSED!','#ffd2a0',24)}
    if(t>=12){B.home=null;U.uEmi.value=1;return true}return false},cancel(){if(sun)FX.kill(sun);if(beam)FX.kill(beam);snd&&snd.stop();B.home=null;B.U.uEmi.value=1}}}};
})(window.NB=window.NB||{});
