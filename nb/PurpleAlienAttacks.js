/* THE VOID PREDATOR · six powers. It hunts: it vanishes, reappears beside the ship and cuts, sends claw
   crescents in every direction, drags the ship in, lashes it from rifts, and splits into shadows.
   1 Shadow Blink · 2 Rift Claw Execution · 3 Psychic Gravity Pulse · 4 Abyssal Tendrils · 5 Phantom Hunt
   6 Void Predator Unleashed */
(function(NB){
'use strict';
const PA=NB.PA=NB.PA||{},FX=NB.FX,C=FX.C,T=THREE,PI=Math.PI,TAU=PI*2;const {clamp,lerp,segD,angD}=NB.U;
const AT=PA.attacks={};const E=()=>PA.fx,X=()=>PA.sfx,A=()=>NB.A;

/* vanish and reappear (shared by several powers) */
function vanish(B){const c=B.wp('chest');E().distort(c.x,c.y,5,24);X().blinkOut(c.x);const g=E().ghost(B,.9);E().copyPose(g,B);B.hz.push({t:0,u(dt){this.t+=dt;const u=g.userData.mat.uniforms;u.uTime.value+=dt;u.uA.value=.9*(1-this.t/1.2);u.uDis.value=this.t/1.2;return this.t<1.2},kill(){FX.kill(g,true)}});
  B.holder.visible=false;B.lock=true;B.e.y=60}
function appear(B,x,y){const e=B.e;e.x=x;e.y=y;B.vel.x=B.vel.y=0;B.holder.visible=true;NB.place(B,0);B.holder.updateMatrixWorld(true);E().burst(x,y,4,26);X().blinkIn(x);B.U.uDis.value=0}
PA.vanish=vanish;PA.appear=appear;
PA.spot=(p,a)=>({x:clamp((p?p.x:0)+Math.cos(a)*10,-11.5,11.5),y:clamp((p?p.y:-6)+3+Math.sin(a)*6.5,-1.5,10.5)});
function spotNear(p,side,dy=7.5){return {x:clamp((p?p.x:0)+side*6.8,-11,11),y:clamp((p?p.y:-6)+dy,4.5,11)}}
function clawCut(B,x,y,a,R=9.5,span=.6){E().slash(B.hz,x+Math.cos(a)*4,y+Math.sin(a)*4,a+(Math.random()<.5?.6:-.6));X().claw(x);A().shake=Math.max(A().shake,1.1);
  FX.ring(B.hz,x,y,{r0:1.5,sp:40,max:R,w:1.1,c1:C.white,c2:C.void,alpha:1,hurt:1.4,span,ang:a})}

/* 1 · SHADOW BLINK: drops low, energy runs up the legs, vanishes (leaving an afterimage), reappears beside
   the ship and strikes */
AT.blink={kind:'target',cd:4.5,start(B,o){B.an.play('blink',{speed:B.spd});X().charge(.55);let t=0,gone=false,back=false,cut=false,spot=null,aim=-PI/2;const twice=B.ph>=3||o.twice;let n=0;
  return {update(dt){t+=dt*B.spd;const U=B.U;U.uA.value=t<.55?t*5:U.uA.value;if(t<.55)E().legGlow(B),FX.charge(B.e.x,B.e.y-3,1,C.void,2,5,.4,.4);
    if(!gone&&t>=.55){gone=true;const p=B.target();spot=spotNear(p,(p&&p.x>0)?-1:1);vanish(B);FX.teleDisc(B.hz,spot.x,spot.y,3,.55,C.void,C.pink,false)}
    if(gone&&!back&&t>=1.08){back=true;appear(B,spot.x,spot.y);B.an.play('blink',{t:1.08,speed:B.spd,mirror:spot.x>((B.target()||{x:0}).x)});const p=B.target();aim=p?Math.atan2(p.y-spot.y,p.x-spot.x):-PI/2;FX.teleSector(B.hz,spot.x,spot.y,aim,.6,9.5,.32,C.pink,C.void)}
    if(back&&!cut&&t>=1.42){cut=true;clawCut(B,spot.x,spot.y,aim)}
    if(cut&&twice&&n===0&&t>=1.75){n=1;t=.5;gone=back=cut=false;B.an.play('blink',{t:.5,speed:B.spd})}
    if(t>=2.2){B.lock=false;return true}return false},cancel(){B.lock=false;B.holder.visible=true;if(B.e.y>30){B.e.y=B.hy}}}}};

/* 2 · RIFT CLAW EXECUTION: one arm drawn back, claws grow and burn violet, one sweep throws a spread of
   crescents — some fly straight, some curve */
function crescent(B,x,y,a,sp,curve,size=1){const m=E().crescent(size);m.position.set(x,y,2);
  const h={x,y,a,t:0,u(dt){this.t+=dt;if(this.t<=3)this.a+=curve*dt;this.x+=Math.cos(this.a)*sp*dt;this.y+=Math.sin(this.a)*sp*dt;m.position.set(this.x,this.y,2);m.rotation.z=this.a;
    if(Math.random()<.7)FX.p({x:this.x,y:this.y,z:1.8,vx:-Math.cos(this.a)*3,vy:-Math.sin(this.a)*3,c:Math.random()<.5?C.pink:C.void,s:.5*size,s1:0,life:.3});
    if(NB.hitP(p=>Math.hypot(p.x-this.x,p.y-this.y)<1.05*size)){E().burst(this.x,this.y,1.5,10);return false}
    return !(this.y<A().YB-3||Math.abs(this.x)>A().shotBounds.side||this.y>A().shotBounds.top)},kill(){FX.kill(m)}};B.hz.push(h);return h}
AT.rift={kind:'target',cd:4.5,start(B,o){const tg=B.target(),mir=tg?tg.x<B.e.x:false,s=mir?'R':'L';B.an.play('rift',{speed:B.spd,mirror:mir});X().charge(.75);let t=0,cut=false;
  return {update(dt){t+=dt*B.spd;const U=B.U,h=B.wp('hand'+s);U.uB.value=t<.8?Math.min(3.2,t*4):Math.max(0,3.2-(t-.9)*3);if(t<.8)FX.charge(h.x,h.y,h.z+1,C.pink,2,3,.35,.35);
    if(!this.tl&&t>=.3){this.tl=1;const p=B.target();const a=p?Math.atan2(p.y-h.y,p.x-h.x):-PI/2;FX.teleSector(B.hz,h.x,h.y,a,.85,22,.5,C.pink,C.void)}
    if(!cut&&t>=.85){cut=true;const p=B.target(),a=p?Math.atan2(p.y-h.y,p.x-h.x):-PI/2;X().claw(h.x);A().shake=Math.max(A().shake,1);E().slash(B.hz,h.x,h.y-1,a+(mir?-.7:.7),7);
      const n=B.ph>=3?7:5;for(let i=0;i<n;i++){const off=(i-(n-1)/2)*.32;crescent(B,h.x,h.y,a+off,12+Math.abs(off)*4,(i%2?1:-1)*(Math.abs(off)>.4?.5:0),1);X().crescent(h.x)}}
    return t>=2.0}}}};

/* 3 · PSYCHIC GRAVITY PULSE: arms raised, fingers spread; a violet sphere grows between the hands, swells
   into a field that drags the ship in, then detonates — stay outside its core */
AT.pulse={kind:'area',cd:9,start(B,o){B.an.play('pulse');X().psyCharge(1.3);const tg=B.target();let t=0,orb=null,made=false,hum=null,fx=0,fy=0,core=null,boom=false;
  return {update(dt){t+=dt;const U=B.U,hl=B.wp('handL'),hr=B.wp('handR');U.uB.value=Math.min(2.5,t*2);U.uD.value=Math.min(3,t*2);
    if(!made&&t>=.35){made=true;orb=FX.sphere(C.void,1,1)}
    if(orb&&t<1.5){const k=(t-.35)/1.15;orb.position.set((hl.x+hr.x)/2,Math.max(hl.y,hr.y)+1.5,2);orb.scale.setScalar(.4+k*1.6);orb.material.uniforms.uT.value=t;FX.charge(orb.position.x,orb.position.y,2,C.pink,2,5,.4,.4)}
    if(t>=1.5&&!hum){const p=B.target()||tg;fx=clamp(((p?p.x:0)+B.e.x)/2,-10,10);fy=clamp(((p?p.y:-6)+B.e.y)/2-2,A().YB+4,4);hum=X().psyHum();core=FX.teleDisc(B.hz,fx,fy,4.6,2.7,C.pink,C.void,false)}
    if(hum&&!boom){const k=clamp((t-1.5)/.5,0,1);orb.position.set(lerp(orb.position.x,fx,k),lerp(orb.position.y,fy,k),2);orb.scale.setScalar(2+k*5);orb.material.uniforms.uT.value=t;orb.material.uniforms.uA.value=.6+(t>3.6?.4*Math.sin(t*40):0);
      if(t>1.8)NB.pull(fx,fy,17,6.8,dt);FX.swirl(fx,fy,Math.random()<.5?C.void:C.pink,3,12,2.2,.4,2,1);
      for(const s of A().pShots){const dx=fx-s.x,dy=fy-s.y,d=Math.hypot(dx,dy);if(d<8&&d>.1){s.vx+=dx/d*20*dt;s.vy+=dy/d*20*dt}}
      if(t>=4.2){boom=true;hum.stop();X().psyPulse();A().shake=2;FX.screenFlash(.35,.5,'#e3b6ff');FX.kill(orb);orb=null;E().burst(fx,fy,6,40);
        NB.hitP(p=>Math.hypot(p.x-fx,p.y-fy)<4.6);FX.ring(B.hz,fx,fy,{sp:28,max:26,w:2,c1:C.white,c2:C.void,push:30})}}
    return boom&&t>=4.4},cancel(){if(orb)FX.kill(orb);hum&&hum.stop()}}}};

/* 4 · ABYSSAL TENDRILS: arms spread, rifts tear open around the ship and violet tendrils lash out of them
   one after another, each one marked, then snap back */
function tendril(B,rx,ry,tx,ty,delay){const rib=FX.ribbon(28,C.void,1.3,0,C.violet);rib.visible=false;let rift=null;const a=Math.atan2(ty-ry,tx-rx),L=Math.hypot(tx-rx,ty-ry)+6,bend=(Math.random()-.5)*4;
  const h={t:-delay,u(dt){this.t+=dt;const t=this.t;if(t<0)return true;if(!rift){rift=E().rift(rx,ry);X().rift(rx);FX.teleLine(B.hz,rx,ry,a,L,.35,C.pink,.6,.65)}
    rift.material.uniforms.uT.value+=dt;rift.material.uniforms.uA.value=Math.min(1,t*4)*(t>1.5?Math.max(0,(1.9-t)/.4):1);
    if(t>=.6){rib.visible=true;rib.material.uniforms.uTime.value+=dt;const ext=t<.78?(t-.6)/.18:t<1.1?1:Math.max(0,1-(t-1.1)/.4),len=L*ext;if(!this.s&&t>=.6){this.s=1;X().whip(rx)}
      const pts=[];for(let i=0;i<28;i++){const k=i/27,d=k*len,o=Math.sin(k*PI)*bend*ext+Math.sin(k*9-t*12)*.25;pts.push({x:rx+Math.cos(a)*d-Math.sin(a)*o,y:ry+Math.sin(a)*d+Math.cos(a)*o,w:1-k*.6})}rib.userData.set(pts);
      if(t<1.15&&ext>.5)NB.hitP(p=>{for(let i=0;i<27;i+=3)if(segD(p.x,p.y,pts[i].x,pts[i].y,pts[i+3>27?27:i+3].x,pts[i+3>27?27:i+3].y)<.8)return true;return false})}
    return t<1.9},kill(){FX.kill(rib);if(rift)FX.kill(rift)}};B.hz.push(h);return h}
AT.tendrils={kind:'area',cd:8,start(B,o){B.an.play('tendrils');X().growl(.8);const n=B.ph>=3?7:5;let t=0,made=false;
  return {update(dt){t+=dt;B.U.uA.value=2;B.U.uD.value=2;
    if(!made&&t>=.6){made=true;for(let i=0;i<n;i++){const p=B.target(),px=p?p.x:0,py=p?p.y:-6,ang=Math.random()*TAU;let rx=clamp(px+Math.cos(ang)*13,-A().XB+1,A().XB-1),ry=clamp(py+Math.sin(ang)*11,A().YB+1,A().YT-2);
      const dl=i*(B.ph>=3?.28:.42);tendril(B,rx,ry,px,py,dl)}}
    return t>=3.4}}}};

/* 5 · PHANTOM HUNT: the alien splits into four shadows that dart around the field; three are copies whose
   strikes are weak and which only soak up shots; the real one (brighter eyes) takes damage and cuts deep */
AT.hunt={kind:'area',cd:14,start(B,o){B.an.play('hunt',{speed:1});X().hunt();X().growl(1);let t=0,made=false;const figs=[];let order=null,si=0;
  return {update(dt){t+=dt;const U=B.U;U.uD.value=2.5;
    if(!made&&t>=.9){made=true;vanish(B);B.e.y=60;for(let i=0;i<3;i++){const g=E().ghost(B,0);figs.push({g,real:false,x:0,y:0})}figs.push({real:true,x:0,y:0});const a0=Math.random()*TAU;figs.forEach((f,i)=>{const p=B.target(),s=PA.spot(p,a0+i*PI/2);f.x=s.x;f.y=s.y;f.nt=1.2+Math.random()*.6;f.on=false});
      order=[0,1,2,3].sort(()=>Math.random()-.5);order.splice(order.indexOf(3),1);order.push(3)}
    if(made){figs.forEach((f,i)=>{if(!f.real){const u=f.g.userData.mat.uniforms;u.uTime.value+=dt;u.uA.value=Math.min(1,u.uA.value+dt*3)*(f.dead?Math.max(0,1-(t-f.dead)):1);u.uDis.value=f.dead?Math.min(1,(t-f.dead)/.8):0;
        E().copyPose(f.g,B);f.g.position.set(f.x-B.CH.x,f.y-B.CH.y,-B.CH.z);f.g.updateMatrixWorld(true);
        if(!f.dead)NB.shotsNear(f.x,f.y,2.6,s=>{FX.spark(s.x,s.y,C.void,4,6,.25,.3);X().glitch();f.hits=(f.hits||0)+1;if(f.hits>=14){f.dead=t;E().burst(f.x,f.y,4,40)}})}
        f.nt-=dt;if(f.nt<=0&&t<8.6){f.nt=1.1+Math.random()*.7;const p=B.target();E().distort(f.x,f.y,2.5,8);f.slot=((f.slot==null?i:f.slot)+1+(Math.random()<.5?2:0))%4;const s=PA.spot(p,f.slot*PI/2+t*.3);f.x=s.x;f.y=s.y;if(f.real)appear(B,f.x,f.y);else E().burst(f.x,f.y,2,10)}})}
    if(made&&!B.holder.visible&&t>=1.4){const R=figs[3];appear(B,R.x,R.y)}
    if(made){const strikeAt=[2.6,3.8,5.0,6.4];while(si<order.length&&t>=strikeAt[si]){const f=figs[order[si++]];if(f.dead)continue;const p=B.target(),a=p?Math.atan2(p.y-f.y,p.x-f.x):-PI/2;
      FX.teleSector(B.hz,f.x,f.y,a,f.real?.6:.35,f.real?11:8,.45,C.pink,C.void);const fx=f.x,fy=f.y,real=f.real;B.hz.push({t:0,u(dt){this.t+=dt;if(this.t>=.45){if(real)clawCut(B,fx,fy,a,11,.6);else{E().slash(B.hz,fx+Math.cos(a)*3,fy+Math.sin(a)*3,a+.6,5);X().claw(fx);crescent(B,fx,fy,a,13,0,.8)}return false}return true}})}}
    if(t>=8.6)figs.forEach(f=>{if(!f.real&&!f.dead){f.dead=t;E().burst(f.x,f.y,3,30)}});
    if(t>=10){figs.forEach(f=>{if(f.g)FX.kill(f.g,true)});B.lock=false;return true}return false},
  cancel(){figs.forEach(f=>{if(f.g)FX.kill(f.g,true)});B.lock=false;B.holder.visible=true;if(B.e.y>30)B.e.y=B.hy}}}};

/* 6 · VOID PREDATOR UNLEASHED: drops into its hunting stance, every violet seam blazes, a dark aura; it
   blinks around the ship six times, cutting each time, then gathers itself and explodes */
AT.unleash={kind:'ultimate',cd:30,start(B,o){B.an.play('hunt');NB.UI.show('VOID PREDATOR UNLEASHED','NOWHERE TO HIDE','void',2.4);X().growl(1.4);X().unleash(1.6);FX.dark(.85,1.2);FX.tint(.6,'#20003a');B.say('unleash','Nowhere to run.',2.2);
  const aura=[FX.light(C.violet,14,false),FX.light(C.void,9,false)];let t=0,k=0,boom=false,home=false;const blinks=[2.0,2.75,3.5,4.25,5.0,5.75];let spot=null;
  return {update(dt){t+=dt;const U=B.U,c=B.wp('chest');U.uEmi.value=Math.min(3,1+t);U.uRage.value=Math.min(1,t*.5);U.uB.value=3;U.uA.value=2.5;
    aura.forEach((a,i)=>{a.position.set(c.x,c.y,c.z-1-i);const s=(i?9:14)*(1+.1*Math.sin(t*5+i));a.scale.set(s,s,1);a.material.opacity=.5*(B.holder.visible?1:.2)});if(Math.random()<.6)FX.pw({x:c.x+(Math.random()-.5)*8,y:c.y-5,z:-1,vy:4,c:C.void,s:.7,s1:0,life:1.2,a:.8});
    if(k<blinks.length&&t>=blinks[k]-.38&&!spot){const p=B.target(),ang=(k*2.4+Math.random())%TAU;spot={x:clamp((p?p.x:0)+Math.cos(ang)*7.5,-12,12),y:clamp((p?p.y:-6)+Math.abs(Math.sin(ang))*7+2,A().YB+4,11)};FX.teleDisc(B.hz,spot.x,spot.y,2.5,.38,C.pink,C.void,false);if(B.holder.visible)vanish(B)}
    if(spot&&t>=blinks[k]){k++;appear(B,spot.x,spot.y);const p=B.target(),a=p?Math.atan2(p.y-spot.y,p.x-spot.x):-PI/2,sx=spot.x,sy=spot.y;B.an.play('blink',{t:1.1,speed:1.6,mirror:p&&p.x<sx});FX.teleSector(B.hz,sx,sy,a,.55,9,.3,C.pink,C.void);
      B.hz.push({t:0,u(dt){this.t+=dt;if(this.t>=.3){clawCut(B,sx,sy,a,9,.55);return false}return true}});spot=null}
    if(!home&&t>=6.6){home=true;vanish(B)}
    if(home&&!boom&&t>=7.1&&!B.holder.visible){appear(B,0,B.hy+.5);B.an.play('hunt',{t:1});FX.teleDisc(B.hz,0,B.hy+.5,10,1.6,C.pink,C.void,false);X().unleash(1.5);NB.UI.toast('Get away from it!',1.4)}
    if(home&&!boom&&t>=7.1&&t<8.7){const cc=B.wp('chest');FX.charge(cc.x,cc.y,2,C.void,5,14,.5,.6);A().shake=Math.max(A().shake,(t-7.1)*.6)}
    if(!boom&&t>=8.7){boom=true;X().blast();FX.screenFlash(.85,1,'#e3b6ff');A().shake=3;A().slowT=Math.max(A().slowT,.5);const cc=B.wp('chest');NB.hitP(p=>Math.hypot(p.x-cc.x,p.y-cc.y)<10);
      for(let i=0;i<3;i++)FX.ring(B.hz,cc.x,cc.y,{r0:1-i*3,sp:26,max:46,c1:C.white,c2:[C.void,C.pink,C.violet][i]});E().burst(cc.x,cc.y,10,80);FX.dark(.35,.8);FX.tint(.3,'#20003a');B.vuln=2.5;A().say(cc.x,cc.y-4,'EXPOSED!','#e3b6ff',24)}
    if(t>=10.2){aura.forEach(a=>FX.kill(a));B.U.uEmi.value=1;B.lock=false;return true}return false},
  cancel(){aura.forEach(a=>FX.kill(a));B.U.uEmi.value=1;B.lock=false;B.holder.visible=true;if(B.e.y>30)B.e.y=B.hy}}}};
})(window.NB=window.NB||{});
