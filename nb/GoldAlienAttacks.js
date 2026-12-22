/* THE CELESTIAL OVERLORD · six powers. It judges: a sun gathers in its raised hand and a beam of solar
   light locks on; a golden shell absorbs the pilot's fire; its fist sends shockwaves; its tail throws
   returning crescents; sigils bind the ship with celestial chains; and at last it ascends.
   1 Solar Judgment Beam · 2 Celestial Aegis · 3 Titan Fist · 4 Golden Tail Execution · 5 Celestial Chains
   6 Divine Ascension */
(function(NB){
'use strict';
const GA=NB.GA=NB.GA||{},FX=NB.FX,C=FX.C,T=THREE,PI=Math.PI,TAU=PI*2;const {clamp,lerp,segD,angD}=NB.U;
const AT=GA.attacks={};const E=()=>GA.fx,X=()=>GA.sfx,A=()=>NB.A;
const tgtOr=(B,d)=>B.target()||d||{x:0,y:-6};
function turn(a,b,max){let d=b-a;while(d>PI)d-=TAU;while(d<-PI)d+=TAU;return a+clamp(d,-max,max)}

/* a solar beam from (x,y) along angle a: telegraph line first, then the beam; returns a hazard handle */
function solarBeam(B,src,a0,o){const w=o.w||3.2,tele=o.tele||.6,dur=o.dur||1.1,track=o.track||0;let a=a0,beam=null,snd=null,t=0;
  const line=FX.teleLine(B.hz,0,0,a,1,.5,C.sun,tele,.7);
  const h={u(dt){t+=dt;const s=src();if(o.spin)a+=o.spin*dt;if(t<tele){if(o.follow){const p=tgtOr(B);a=turn(a,Math.atan2(p.y-s.y,p.x-s.x),dt*o.follow)}FX.aimBeam(line.m,s.x,s.y,a,NB.rayLen(s.x,s.y,a),.5);return true}
      if(!beam){beam=FX.beam(C.sun,w,3,C.gold);if(!o.quiet){X().beamStart();snd=X().beam()}A().shake=Math.max(A().shake,1.2)}
      if(track){const p=tgtOr(B);a=turn(a,Math.atan2(p.y-s.y,p.x-s.x),dt*track)}
      const L=NB.rayLen(s.x,s.y,a),k=t-tele,fade=k>dur-.25?Math.max(0,(dur-k)/.25):1;FX.aimBeam(beam,s.x,s.y,a,L,w*(.9+Math.random()*.15)*(fade*.6+.4));const U=beam.material.uniforms;U.uTime.value+=dt;U.uAlpha.value=Math.min(1,k*8)*fade;U.uHot.value=.3+.2*Math.sin(t*30);
      if(fade>.5){const ex=s.x+Math.cos(a)*L,ey=s.y+Math.sin(a)*L;NB.hitP(p=>segD(p.x,p.y,s.x,s.y,ex,ey)<w*.36);if(Math.random()<.6)E().dust(ex,ey,2)}
      return k<dur},kill(){if(beam)FX.kill(beam);snd&&snd.stop()},angle:()=>a};B.hz.push(h);return h}
GA.solarBeam=solarBeam;

/* 1 · SOLAR JUDGMENT BEAM: raises its hand, a small sun gathers there; a reticle hunts the ship and locks;
   the beam fires at the locked point and drags slowly after the ship. From phase II it splits into three. */
AT.solar={kind:'target',cd:5,start(B,o){B.an.play('solar',{speed:B.spd});X().charge(1.3);let t=0,sun=null,ret=null,lock=null,fired=false,beams=[];
  const hand=()=>{const h=B.wp('fingR');return {x:h.x,y:h.y+.6}};
  return {update(dt){t+=dt*B.spd;const U=B.U,h=hand();U.uB.value=Math.min(3,t*2.5);
    if(!sun&&t>=.3){sun=FX.orb(C.sun,1,C.white)}
    if(sun&&!fired){const k=clamp((t-.3)/1.1,0,1);sun.position.set(h.x,h.y,2);sun.scale.setScalar(.6+k*1.6);FX.charge(h.x,h.y,2,C.gold,2,4+k*3,.35,.4)}
    if(!ret&&t>=.4){ret=E().sigil(0,0,1.4)}
    if(ret&&!lock){const p=tgtOr(B);ret.position.x+= (p.x-ret.position.x)*Math.min(1,dt*9);ret.position.y+=(p.y-ret.position.y)*Math.min(1,dt*9);E().spinSigil(ret,dt*3);
      if(t>=1.35){lock={x:ret.position.x,y:ret.position.y};X().lock();ret.userData.m.material.color.copy(C.red)}}
    if(ret&&lock&&!fired){E().spinSigil(ret,dt*6)}
    if(lock&&!fired&&t>=1.45){fired=true;const a=Math.atan2(lock.y-h.y,lock.x-h.x),split=B.ph>=2;
      beams.push(solarBeam(B,hand,a,{w:3.2,tele:.5,dur:1.3,track:B.ph>=3?.45:.3}));
      if(split)[-1,1].forEach(s=>beams.push(solarBeam(B,hand,a+s*.42,{w:2.2,tele:.75,dur:1.0,quiet:1})))}
    if(fired&&t>=2.0&&sun){FX.kill(sun);sun=null}if(fired&&ret&&t>=2.1){FX.kill(ret);ret=null}
    return t>=3.4},cancel(){if(sun)FX.kill(sun);if(ret)FX.kill(ret);beams.forEach(b=>b.kill())}}}};

/* 2 · CELESTIAL AEGIS: crosses its arms; a hexagonal golden shell closes around it and drinks the pilot's
   fire (it visibly cracks and dims as it is worn down). Inside, the Overlord answers with slow golden
   orbs. Break it and it collapses with a repulsive shockwave and the Overlord is stunned; let it run
   out and it detonates outward. */
function orb(B,x,y,a,sp,size=.9){const m=FX.orb(C.gold,size,C.white);m.position.set(x,y,2);const h={x,y,t:0,u(dt){this.t+=dt;this.x+=Math.cos(a)*sp*dt;this.y+=Math.sin(a)*sp*dt;m.position.set(this.x,this.y,2);m.scale.setScalar(1+.12*Math.sin(this.t*14));
  if(Math.random()<.5)FX.p({x:this.x,y:this.y,z:1.8,vx:-Math.cos(a)*2,vy:-Math.sin(a)*2,c:C.gold,s:.4,s1:0,life:.3});if(NB.hitP(p=>Math.hypot(p.x-this.x,p.y-this.y)<.75*size+.3)){E().burst(this.x,this.y,1.5,10);return false}
  return !(this.y<A().YB-3||Math.abs(this.x)>A().shotBounds.side||this.y>A().shotBounds.top)},kill(){FX.kill(m)}};B.hz.push(h);return h}
GA.orb=orb;
AT.aegis={kind:'defend',cd:14,start(B,o){B.an.play('aegis');X().shieldUp();const cap=B.e.max*(B.ph>=3?.07:B.ph>=2?.06:.05),dur=B.ph>=3?6.5:7.5;let t=0,hp=cap,sh=null,vol=1.2,done=false,broken=false,endT=0,hitF=0;
  return {update(dt){t+=dt;const c=B.wp('chest');
    if(!sh&&t>=.35){sh=FX.sphere(C.gold,1,0);B.absorb=d=>{if(hp<=0)return 0;const k=Math.min(d,hp);hp-=k;hitF=1;X().shieldHit(B.e.x);return k};NB.UI.toast('Break the shield!',1.6)}
    if(sh){const k=Math.min(1,(t-.35)/.35);sh.position.set(c.x,c.y,1.5);sh.scale.setScalar(5.6*(done?1+(t-endT)*3:k));const U=sh.material.uniforms;U.uT.value=t;U.uHP.value=hp/cap;hitF=Math.max(0,hitF-dt*5);U.uHit.value=hitF;U.uA.value=done?Math.max(0,1-(t-endT)*3):.85;
      B.U.uA.value=1.5+hitF;B.U.uD.value=2}
    if(sh&&!done){vol-=dt;if(vol<=0){vol=B.ph>=3?.9:1.25;const p=tgtOr(B),a=Math.atan2(p.y-c.y,p.x-c.x),n=B.ph>=2?5:3;for(let i=0;i<n;i++)orb(B,c.x,c.y-1,a+(i-(n-1)/2)*.24,7.5);X().sigil(c.x)}
      if(hp<=0||t>=dur+.35){done=true;broken=hp<=0;endT=t;B.absorb=null;B.an.play('aegisEnd');X().shieldBreak();A().shake=2;
        if(broken){FX.screenFlash(.3,.45,'#ffe6a0');FX.ring(B.hz,c.x,c.y,{r0:4,sp:30,max:30,w:2,c1:C.white,c2:C.gold,push:34});for(let i=0;i<40;i++)E().dust(c.x,c.y,1);B.vuln=2.6;A().say(c.x,c.y-5,'SHIELD BROKEN!','#ffe08a',24);B.an.hit(1.3);B.an.play('roar')}
        else{FX.screenFlash(.35,.5,'#ffe6a0');FX.ring(B.hz,c.x,c.y,{r0:4,sp:22,max:34,w:2.4,c1:C.white,c2:C.gold,hurt:1.3,push:20})}}}
    if(broken&&t-endT<2.2){B.U.uFlash.value=Math.max(B.U.uFlash.value,.25*(1+Math.sin(t*20)))}if(done&&t-endT>=(broken?2.4:.6))return true;return false},cancel(){if(sh)FX.kill(sh);B.absorb=null}}}};

/* 3 · TITAN FIST: draws its fist back as gold floods the arm, then punches the void — a cone of golden
   force tears toward the ship. In phase III it punches twice. */
function punch(B,ang){const h=B.wp('handL');X().punch(h.x);A().shake=Math.max(A().shake,1.8);FX.screenFlash(.15,.3,'#ffe6a0');
  FX.ring(B.hz,h.x,h.y,{r0:1,sp:34,max:26,w:1.6,c1:C.white,c2:C.gold,hurt:1.5,span:.42,ang});FX.ring(B.hz,h.x,h.y,{r0:-2.5,sp:34,max:26,w:1,c1:C.sun,c2:C.amber,hurt:1.2,span:.42,ang});
  for(let i=0;i<26;i++){const a=ang+(Math.random()-.5)*.8,v=10+Math.random()*16;FX.p({x:h.x,y:h.y,z:1.6,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c:i%2?C.gold:C.white,s:.5,s1:0,life:.6,drag:2})}FX.flash(h.x,h.y,2,C.gold,8,.3)}
AT.fist={kind:'target',cd:4,start(B,o){B.an.play('fist',{speed:B.spd});X().fistWind();let t=0,n=0,ang=-PI/2,tl=false;const two=B.ph>=3;
  return {update(dt){t+=dt*B.spd;const h=B.wp('handL');B.U.uB.value=Math.min(3.5,t*4);if(t<.95&&n===0)FX.charge(h.x,h.y,2,C.gold,2,4,.3,.4);
    if(!tl&&t>=.25){tl=true;const p=tgtOr(B);ang=Math.atan2(p.y-h.y,p.x-h.x);FX.teleSector(B.hz,h.x,h.y,ang,.42,24,.7,C.sun,C.gold)}
    if(n===0&&t>=.95){n=1;B.lunge={x:Math.cos(ang)*2.5,y:Math.sin(ang)*1.5,t:.25};punch(B,ang)}
    if(two&&n===1&&t>=1.35){n=2;B.an.play('fist2');const p=tgtOr(B);ang=Math.atan2(p.y-h.y,p.x-h.x);FX.teleSector(B.hz,h.x,h.y,ang,.42,24,.5,C.sun,C.gold)}
    if(two&&n===2&&t>=1.85){n=3;punch(B,ang)}
    return t>=(two?2.6:1.9)}}}};

/* 4 · GOLDEN TAIL EXECUTION: winds its body round, then the tail lashes and hurls a huge golden crescent
   that flies at the ship and arcs back like a boomerang. From phase II a second follows from the other
   side. */
function crescent(B,x,y,a,o={}){const size=o.size||2.2,m=E().crescent(size);let px=x,py=y,t=0,back=false,dir=a;const sp=o.sp||15,ret=o.ret==null?.95:o.ret,curve=o.curve||0;
  const tl=FX.teleLine(B.hz,x,y,a,22,size*1.2,C.sun,.45,.35);let wait=.45;
  const h={u(dt){if(wait>0){wait-=dt;m.position.set(px,py,2);m.rotation.z=dir;m.scale.setScalar(size*(1-wait));return true}t+=dt;X().crescent(px);
    if(!back&&t>=ret){back=true}if(back){const e=B.e,ta=Math.atan2(e.y-py,e.x-px);dir=turn(dir,ta,dt*3.2)}else dir+=curve*dt;
    px+=Math.cos(dir)*sp*dt;py+=Math.sin(dir)*sp*dt;m.position.set(px,py,2);m.rotation.z=dir;m.children[0].rotation.z+=dt*0;
    if(Math.random()<.8)FX.p({x:px,y:py,z:1.8,vx:-Math.cos(dir)*4,vy:-Math.sin(dir)*4,c:Math.random()<.5?C.gold:C.sun,s:.6,s1:0,life:.35});
    NB.hitP(p=>Math.hypot(p.x-px,p.y-py)<size*.95);
    if(back&&Math.hypot(B.e.x-px,B.e.y-py)<3)return false;return t<4.5},kill(){FX.kill(m);E().motes(px,py,2,8)}};B.hz.push(h);return h}
AT.tail={kind:'target',cd:5,start(B,o){B.an.play('tail',{speed:B.spd});X().whoosh(B.e.x);let t=0,n=0;const two=B.ph>=2;
  return {update(dt){t+=dt*B.spd;B.U.uC.value=Math.min(3,t*3);const tip=B.wp('tail6');if(t<1.05)FX.charge(tip.x,tip.y,2,C.gold,1,3,.3,.35);
    if(n===0&&t>=1.05){n=1;X().whoosh(tip.x);A().shake=Math.max(A().shake,1);const p=tgtOr(B);crescent(B,tip.x,tip.y,Math.atan2(p.y-tip.y,p.x-tip.x),{size:2.8,curve:.35,ret:B.ph>=3?.8:.95})}
    if(two&&n===1&&t>=1.75){n=2;const c=B.wp('chest'),x=c.x*2-tip.x,p=tgtOr(B);X().whoosh(x);crescent(B,x,tip.y,Math.atan2(p.y-tip.y,p.x-x),{size:2.3,curve:-.35,sp:17,ret:.85})}
    return t>=(two?2.6:2.2)}}}};

/* 5 · CELESTIAL CHAINS: spreads its arms; golden sigils open at the edges of space and their targeting
   lines follow the ship, then lock. Chains shoot down the locked lines. A chain that catches the ship
   binds it — it is dragged and slowed until it struggles free (movement cracks the chain) — and every
   chain finally shatters into golden dust. Shooting a sigil breaks its chain early. */
function chain(B,ax,ay,delay,lockT){const sig=E().sigil(ax,ay,1.5);X().sigil(ax);let t=-delay,a=0,line=null,rib=null,locked=false,bound=null,ext=0,hp=1,hits=0,gone=false,lp=null;const L0=lockT;
  const h={u(dt){t+=dt;E().spinSigil(sig,dt*(locked?4:1.5),gone?Math.max(0,1-(t-gone)*3):Math.min(1,(t+delay)*3));if(gone)return t-gone<.35;if(t<0)return true;
    const p=tgtOr(B);if(!line){line=FX.teleLine(B.hz,ax,ay,0,1,.55,C.sun,L0+.1,.6)}
    if(!locked){a=Math.atan2(p.y-ay,p.x-ax);FX.aimBeam(line.m,ax,ay,a,Math.hypot(p.x-ax,p.y-ay)+4,.55);if(t>=L0){locked=true;lp={x:p.x,y:p.y};X().lock()}}
    NB.shotsNear(ax,ay,1.9,()=>{hits++;FX.spark(ax,ay,C.gold,3,5,.25,.3);if(hits>=8){h.shatter()}});
    if(locked){const L=NB.rayLen(ax,ay,a);if(!rib){rib=FX.ribbon(24,C.gold,.9,1,C.amber);X().chain(ax)}
      if(!bound){ext=Math.min(L,ext+dt*70);const pts=[];for(let i=0;i<24;i++){const k=i/23;pts.push({x:ax+Math.cos(a)*ext*k,y:ay+Math.sin(a)*ext*k})}rib.userData.set(pts);rib.material.uniforms.uTime.value+=dt;
        if(t<L0+.8){for(const pl of A().players){if(pl.alive&&!(pl.inv>0)&&segD(pl.x,pl.y,ax,ay,ax+Math.cos(a)*ext,ay+Math.sin(a)*ext)<.85){bound=pl;A().hurt(pl);X().bind();hp=1;h.lx=pl.x;h.ly=pl.y;NB.UI.toast('Bound! Move to break free!',1.4);break}}}
        if(t>=L0+1.6&&!bound)h.shatter()}
      if(bound){const pl=bound;if(!pl.alive){h.shatter();return true}NB.slow(pl,.15,.35);NB.pull(ax,ay,60,2.2,dt);const mv=Math.hypot(pl.x-h.lx,pl.y-h.ly);h.lx=pl.x;h.ly=pl.y;hp-=mv*.11+dt*.18;
        const pts=[];const dx=pl.x-ax,dy=pl.y-ay;for(let i=0;i<24;i++){const k=i/23,s=Math.sin(k*PI)*(Math.sin(t*25)*.25*(1-hp));pts.push({x:ax+dx*k-dy/Math.hypot(dx,dy)*s,y:ay+dy*k+dx/Math.hypot(dx,dy)*s})}rib.userData.set(pts);rib.material.uniforms.uTime.value+=dt;rib.material.uniforms.uAlpha.value=.6+.4*hp;
        if(Math.random()<(1-hp)*.5)FX.spark(pl.x,pl.y,C.gold,2,4,.25,.3);if(hp<=0||t>=L0+3.4)h.shatter()}}
    return true},
    shatter(){if(gone!==false)return;gone=t;if(rib){const P=rib.geometry.attributes.position.array;for(let i=0;i<P.length;i+=18)E().dust(P[i],P[i+1],2);FX.kill(rib);rib=null}X().shatter(ax);E().burst(ax,ay,2,14);if(line)line.t=99},
    kill(){if(rib)FX.kill(rib);FX.kill(sig)}};B.hz.push(h);return h}
GA.chain=chain;
function edgeSpot(i,n,off){const a=off+i*TAU/n,x=Math.cos(a)*15,y=-4.5+Math.sin(a)*10;return {x:clamp(x,-A().XB+1.5,A().XB-1.5),y:clamp(y,A().YB+1,A().YT-1)}}
AT.chains={kind:'area',cd:10,start(B,o){B.an.play('chains');X().voiceHum(.8);let t=0,made=false;const n=B.ph>=3?4:3;
  return {update(dt){t+=dt;B.U.uA.value=2;B.U.uB.value=2.5;
    if(!made&&t>=.5){made=true;const off=Math.random()*TAU;for(let i=0;i<n;i++){const s=edgeSpot(i,n,off);chain(B,s.x,s.y,i*.3,1.3)}}
    return t>=3.4}}}};

/* 6 · DIVINE ASCENSION: it rises to the top of space inside a golden sphere, sends out waves of light,
   then judges everything at once — turning sun rays, celestial chains, the solar beam, and finally a
   radial shockwave with a single sanctuary of safety — before a cosmic explosion that leaves it exposed. */
AT.ascend={kind:'ultimate',cd:32,start(B,o){B.an.play('ascend');NB.UI.show('DIVINE ASCENSION','KNEEL BEFORE THE SUN','gold',2.6);X().ascend(2.2);FX.dark(.7,1.2);FX.tint(.45,'#3a2600');B.say('ascend','Behold your god.',2.4);
  B.home={x:0,y:B.hy+1.5};let t=0,sph=null,rays=[],rayA=0,wave=1,san=null,sanA=0,boom=false,beam=false,chained=false,ring=false;const aura=FX.light(C.gold,16,false);
  return {update(dt){t+=dt;const U=B.U,c=B.wp('chest');U.uEmi.value=Math.min(2.6,1+t*.5);U.uA.value=2.5;U.uD.value=3;U.uRage.value=Math.min(.8,t*.3);aura.position.set(c.x,c.y,c.z-1);aura.material.opacity=.4+.1*Math.sin(t*4);
    if(!sph&&t>=.6){sph=FX.sphere(C.gold,1,1)}
    if(sph){sph.position.set(c.x,c.y,1.4);sph.scale.setScalar(Math.min(6.5,(t-.6)*8)*(boom?1+(t-11.6)*4:1));const SU=sph.material.uniforms;SU.uT.value=t;SU.uA.value=boom?Math.max(0,.6-(t-11.6)*1.5):.32}
    wave-=dt;if(wave<=0&&t<11){wave=1.3;FX.ring(B.hz,c.x,c.y,{r0:6,sp:16,max:30,w:1,c1:C.sun,c2:C.gold,alpha:.5});X().sigil(c.x)}
    /* turning sun rays (with lines first) */
    if(t>=1.6&&!rays.length){rayA=Math.random()*TAU;const n=4;for(let i=0;i<n;i++){const k=i;rays.push(solarBeam(B,()=>B.wp('chest'),rayA+k*TAU/n,{w:2.2,tele:1.1,dur:3.2,quiet:k>0,spin:.38}))}}
    /* chains */
    if(!chained&&t>=5.2){chained=true;const off=Math.random()*TAU;for(let i=0;i<3;i++){const s=edgeSpot(i,3,off);chain(B,s.x,s.y,i*.2,1.2)}}
    /* the judgment beam on the ship */
    if(!beam&&t>=7.6){beam=true;const p=tgtOr(B);solarBeam(B,()=>B.wp('chest'),Math.atan2(p.y-c.y,p.x-c.x),{w:4.2,tele:.75,dur:1.4,track:.4,follow:1.5});X().charge(.7)}
    /* radial shockwave with one sanctuary */
    if(!san&&t>=9.4){const p=tgtOr(B);sanA=Math.atan2(p.y-c.y,p.x-c.x)+(Math.random()<.5?1:-1)*(1+Math.random()*.8);const sx=c.x+Math.cos(sanA)*11,sy=c.y+Math.sin(sanA)*11;san={x:clamp(sx,-12,12),y:clamp(sy,A().YB+2,1)};sanA=Math.atan2(san.y-c.y,san.x-c.x);
      san.g=E().sigil(san.x,san.y,3);FX.teleSector(B.hz,c.x,c.y,sanA,.32,30,1.9,C.safe,C.safe);NB.UI.toast('Reach the sanctuary!',1.8);X().choir(2)}
    if(san&&!ring){E().spinSigil(san.g,dt*2)}
    if(san&&!ring&&t>=11.3){ring=true;FX.ring(B.hz,c.x,c.y,{r0:5,sp:30,max:44,w:2.4,c1:C.white,c2:C.gold,hurt:1.6,span:PI-.32,ang:sanA+PI});FX.kill(san.g);A().shake=2.4}
    if(!boom&&t>=11.6){boom=true;X().blast();FX.screenFlash(.9,1.1,'#fff0c0');A().shake=3;A().slowT=Math.max(A().slowT,.5);for(let i=0;i<3;i++)FX.ring(B.hz,c.x,c.y,{r0:1-i*3,sp:26,max:46,c1:C.white,c2:[C.gold,C.sun,C.amber][i]});E().burst(c.x,c.y,10,80);
      FX.dark(.3,.8);FX.tint(.2,'#3a2600');B.vuln=2.6;A().say(c.x,c.y-5,'EXPOSED!','#ffe08a',24)}
    if(t>=13){FX.kill(aura);if(sph){FX.kill(sph);sph=null}B.home=null;U.uEmi.value=1;return true}return false},
  cancel(){FX.kill(aura);if(sph)FX.kill(sph);B.home=null;B.U.uEmi.value=1}}}};
})(window.NB=window.NB||{});
