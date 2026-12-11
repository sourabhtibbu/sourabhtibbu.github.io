/* VOID HARBINGER · the seven powers. Each attack drives the body for a while (start → update returns true when the
   body is free); what it releases lives on as hazards (B.hz) with their own update and clean-up.
   No eggs, meteors or ordinary bullets: blades, beams, gravity, crescents, holograms and shockwaves only. */
(function(VH){
'use strict';
const T=THREE,AT=VH.Attacks={};let A,FX,AU;
const PI=Math.PI,TAU=PI*2,V=()=>new T.Vector3();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k;
const angD=(a,b)=>{let d=(a-b)%TAU;if(d>PI)d-=TAU;if(d<-PI)d+=TAU;return Math.abs(d)};
function segD(px,py,x0,y0,x1,y1){const dx=x1-x0,dy=y1-y0,l=dx*dx+dy*dy||1e-6;let k=((px-x0)*dx+(py-y0)*dy)/l;k=clamp(k,0,1);return Math.hypot(px-(x0+dx*k),py-(y0+dy*k))}
function hitP(fn){let n=0;for(const p of A.players)if(p.alive&&fn(p)){A.hurt(p);n++}return n}
function rayLen(x,y,a){let L=60;const c=Math.cos(a),s=Math.sin(a);if(s<-1e-3)L=Math.min(L,(y-(A.YB-2.5))/-s);if(c>1e-3)L=Math.min(L,(A.XB+6-x)/c);if(c<-1e-3)L=Math.min(L,(x+A.XB+6)/-c);if(s>1e-3)L=Math.min(L,(A.YT+6-y)/s);return Math.max(2,L)}
AT.init=api=>{A=api;FX=VH.FX;AU=VH.Audio};
AT.util={angD,segD,hitP,rayLen,clamp};

/* ---------- telegraphs (pulsing, then gone) ---------- */
function teleBeam(B,x,y,a,len,w,col,dur,alpha=.45){const m=FX.beam(col,w);m.position.set(x,y,1.4);m.rotation.z=a-PI/2;m.scale.y=len;m.material.uniforms.uLen.value=len;
  const h={t:0,m,u(dt){this.t+=dt;const k=this.t/dur;m.material.uniforms.uTime.value+=dt;m.material.uniforms.uAlpha.value=alpha*(.55+.45*Math.sin(this.t*(18+k*30)))*Math.min(1,this.t*6)*(k>.85?(1-k)/.15:1);return this.t<dur},kill(){FX.kill(m)}};B.hz.push(h);return h}
function teleSector(B,x,y,a,span,R,dur,c1,c2){const m=FX.wave({x,y,mode:1,r:R,ang:a,span,size:R+2,c1:c1||FX.C.red,c2:c2||FX.C.violet,alpha:0,ro:25});
  const h={t:0,m,u(dt){this.t+=dt;const U=m.material.uniforms,k=this.t/dur;U.uTime.value+=dt*(1+k*2);U.uAlpha.value=Math.min(1,this.t*4)*(k>.9?(1-k)/.1:1)*.9;return this.t<dur},kill(){FX.kill(m)}};B.hz.push(h);return h}
function teleDisc(B,x,y,R,dur,c1,c2){const m=FX.wave({x,y,mode:2,r:R,w:1,size:R+1.5,c1:c1||FX.C.red,c2:c2||FX.C.violet,alpha:0,ro:25});
  const h={t:0,m,u(dt){this.t+=dt;const U=m.material.uniforms,k=this.t/dur;U.uTime.value+=dt*(1+k*3);U.uR.value=R*(1.25-.25*k);U.uAlpha.value=Math.min(1,this.t*4)*(k>.9?(1-k)/.1:1);return this.t<dur},kill(){FX.kill(m)}};B.hz.push(h);return h}

function teleBand(B,y,dir,dur,delay=0){const L=2*(A.XB+6),H=2.6;
  const m=new T.Mesh(new T.PlaneGeometry(L,H),new T.ShaderMaterial({uniforms:{uT:{value:0},uA:{value:0},uD:{value:dir},uN:{value:L/2.6}},transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vU;uniform float uT,uA,uD,uN;void main(){float x=uD>0.?vU.x:1.-vU.x;float e=exp(-pow(vU.y/.05,2.))+exp(-pow((1.-vU.y)/.05,2.));
      float ch=fract(x*uN-uT*3.-abs(vU.y-.5)*1.4);float chev=smoothstep(0.,.06,ch)*smoothstep(.3,.18,ch);
      vec3 c=vec3(1.,.22,.38)*(.13+.07*sin(uT*16.)+e*1.1)+vec3(1.,.62,.75)*chev*.55;gl_FragColor=vec4(c*uA,1.);}`}));
  m.position.set(0,y,1.3);m.renderOrder=25;m.frustumCulled=false;FX.root().add(m);
  const h={t:-delay,u(dt){this.t+=dt;const U=m.material.uniforms;U.uT.value+=dt;const k=this.t/dur;U.uA.value=this.t<0?0:Math.min(1,this.t*5)*(k>.88?Math.max(0,(1-k)/.12):1);return this.t<dur},kill(){FX.kill(m)}};B.hz.push(h);return h}

/* ---------- 1 · WINGSTORM ANNIHILATION ---------- */
function blade(B,x,y,a,sp,home,col,size=1.15){const m=FX.blade(col,size);m.position.set(x,y,2);const tg=B.target();
  const h={x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,ht:home,life:5,m,sp,spin:Math.random()*TAU,u(dt){this.life-=dt;
    if(this.ht>0&&tg&&tg.alive){this.ht-=dt;const cur=Math.atan2(this.vy,this.vx),want=Math.atan2(tg.y-this.y,tg.x-this.x);let d=want-cur;while(d>PI)d-=TAU;while(d<-PI)d+=TAU;const na=cur+clamp(d,-2.4*dt,2.4*dt);this.vx=Math.cos(na)*this.sp;this.vy=Math.sin(na)*this.sp}
    this.x+=this.vx*dt;this.y+=this.vy*dt;this.spin+=dt*9;m.position.set(this.x,this.y,2);m.rotation.z=Math.atan2(this.vy,this.vx)+Math.sin(this.spin)*.12;
    const d=m.userData;d.gl.material.opacity=.55+.25*Math.sin(this.spin*2);
    if(Math.random()<.9)FX.p({x:this.x-this.vx*.03,y:this.y-this.vy*.03,z:1.9,vx:-this.vx*.12+(Math.random()-.5),vy:-this.vy*.12+(Math.random()-.5),c:Math.random()<.5?col:FX.C.white,s:.55*size,s1:0,life:.32,drag:3});
    if(hitP(p=>Math.hypot(p.x-this.x,p.y-this.y)<.95*size)){FX.spark(this.x,this.y,col,14,9);FX.flash(this.x,this.y,2,col,3,.25);AU.bladeHit(this.x);return false}
    if(this.y<A.YB-3||Math.abs(this.x)>A.XB+5||this.y>A.YT+6||this.life<=0){if(this.y<A.YB-2.5){FX.spark(this.x,A.YB-2.6,col,6,6,.3,.35)}return false}return true},kill(){FX.kill(m)}};B.hz.push(h);return h}
AT.wingstorm={kind:'area',cd:6.5,start(B,o){const waves=B.ph>=3?3:2,homeN=B.moving?1:3;B.an.play(waves>2?'wingstorm3':'wingstorm',{speed:B.spd});AU.wingCharge(1.1/B.spd);
  const times=waves>2?[1.22,1.62,2.0]:[1.22,1.62];let t=0,fired=0;
  return {update(dt){t+=dt*B.spd;const U=B.U;
    U.uWing.value=t<1.1?Math.min(2.6,t*2.6):Math.max(0,2.6-(t-1.1)*1.5);
    if(t<1.2)for(const s of ['L','R']){const a=B.wp('wing1'+s),b=B.wp('wingE'+s);for(let i=0;i<2;i++){const k=Math.random();FX.p({x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k),z:1.5,vx:(b.x-a.x)*.8,vy:(b.y-a.y)*.8,c:Math.random()<.5?FX.C.green:FX.C.purple,s:.5,s1:.1,life:.4,drag:1})}}
    while(fired<times.length&&t>=times[fired]){const w=fired++;AU.wingRelease(B.pos.x);A.shake=Math.max(A.shake,.7);
      const off=(w%2?1:-1)*.09+(w>1?.05:0);
      for(const s of ['L','R']){const sg=s==='L'?1:-1,pts=['wing1','wing2','wingE','wing2'];
        const base=sg>0?[-.22,-.55,-.88,-1.18]:[-PI+.22,-PI+.55,-PI+.88,-PI+1.18];
        base.forEach((a,i)=>{const p=B.wp(pts[i]+s);const home=(i===1||i===2)&&(w*2+i)%4<homeN?1.05:0;
          blade(B,p.x,p.y,a+off*sg,13.5+w*1.6+(B.ph-1)*1.2,home,(i+w)%2?FX.C.green:FX.C.purple);FX.flash(p.x,p.y,2,FX.C.green,3.4,.25)})}
      if(B.ph>=2){const c=B.wp('chest');blade(B,c.x,c.y-1,-PI/2+off,15,B.moving?0:.8,FX.C.emerald,1.3)}}
    return t>=(waves>2?2.75:2.3)}}}};

/* ---------- 2 · EMERALD EXECUTION BEAM ---------- */
AT.beam={kind:'target',cd:8,start(B,o){const twin=B.ph>=3&&!o.single,tg=B.target();if(!o.noClip)B.an.play('beam',{speed:1});AU.beamCharge(1.5);
  const side=(tg&&tg.x<B.pos.x)?'R':'L',origin=()=>B.wp('hand'+(side)).clone();
  const ch=B.wp('chest'),ap=tg?Math.atan2(tg.y-ch.y,tg.x-ch.x):-PI/2;
  let sweeps;
  if(twin)sweeps=[{s:'R',a0:-PI+.26,a1:-PI/2-.2},{s:'L',a0:-.26,a1:-PI/2+.2}];
  else{const half=B.moving?.78:.6,dir=tg&&tg.x>B.pos.x?1:-1;let a0=ap-dir*half,a1=ap+dir*half;a0=clamp(a0,-PI+.18,-.18);a1=clamp(a1,-PI+.18,-.18);sweeps=[{s:dir>0?'L':'R',a0,a1}]}
  let t=0,teled=false,fired=false,snd=null;const beams=[];
  return {update(dt){t+=dt;const U=B.U,c=B.wp('chest');
    // charge: hands to the reactor, light pours in
    if(t<1.9){U.uCore.value=Math.min(4.5,t*3);if(t<1.6){FX.charge(c.x,c.y,c.z+1.2,Math.random()<.6?FX.C.green:FX.C.white,4,7,.5,.42)}
      if(!B.rf){B.rf=FX.light(FX.C.green,1)}B.rf.position.set(c.x,c.y,c.z+1.6);const s=1+t*3.2+Math.sin(t*30)*.4;B.rf.scale.set(s,s,1);B.rf.material.opacity=.85}
    if(!teled&&t>=.55){teled=true;sweeps.forEach(sw=>{const h=B.wp('hand'+sw.s),mid=(sw.a0+sw.a1)/2,span=Math.abs(sw.a1-sw.a0)/2+.05;
      teleSector(B,h.x,h.y,mid,span,40,1.4,FX.C.red,FX.C.green);teleBeam(B,h.x,h.y,sw.a0,rayLen(h.x,h.y,sw.a0),.5,FX.C.red,1.4,.6)})}
    if(!fired&&t>=1.9){fired=true;A.shake=Math.max(A.shake,1.4);snd=AU.beamFire(B.pos.x);if(B.rf){FX.kill(B.rf);B.rf=null}
      sweeps.forEach(sw=>{const m=FX.beam(FX.C.green,4.4),fl=FX.light(FX.C.green,7),im=FX.light(FX.C.emerald,8);beams.push({sw,m,fl,im,a:sw.a0})});
      U.uCore.value=5}
    if(fired){const k=clamp((t-1.9)/1.9,0,1),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2,fade=t>3.8?clamp(1-(t-3.8)/.35,0,1):1;
      for(const b of beams){const s=b.sw;b.a=lerp(s.a0,s.a1,e);const rel=b.a+PI/2,rest=s.s==='L'?.2:-.2;
        B.an.extra['upperarm'+s.s]={v:[-.7,0,rel-rest],w:fade};B.an.extra['forearm'+s.s]={v:[-.15,0,0],w:fade};
        const h=B.wp('hand'+s.s),L=rayLen(h.x,h.y,b.a),U2=b.m.material.uniforms;b.m.position.set(h.x,h.y,1.6);b.m.rotation.z=b.a-PI/2;b.m.scale.set(4.4*(.92+Math.random()*.16)*(fade*.7+.3),L,1);
        U2.uLen.value=L;U2.uTime.value+=dt;U2.uAlpha.value=Math.min(1,(t-1.9)*8)*fade;U2.uHot.value=.25+.25*Math.sin(t*40);
        b.fl.position.set(h.x,h.y,1.7);const fs=6+Math.random()*2;b.fl.scale.set(fs,fs,1);b.fl.material.opacity=fade;
        const ex=h.x+Math.cos(b.a)*L,ey=h.y+Math.sin(b.a)*L;b.im.position.set(ex,ey,1.7);b.im.scale.set(9,9,1);b.im.material.opacity=fade*.9;
        if(fade>.2){for(let i=0;i<3;i++)FX.p({x:ex,y:ey,z:1.5,vx:(Math.random()-.5)*16,vy:Math.random()*12+2,c:Math.random()<.4?FX.C.white:FX.C.green,s:.5,s1:0,life:.5,drag:2,g:14});
          if(Math.random()<.35)FX.pw({x:ex+(Math.random()-.5),y:ey+.3,z:.5,vx:(Math.random()-.5),vy:1.6,c:FX.C.emerald,s:1.6,s1:2.6,life:.8,a:.22,drag:1});
          if(fade>.5)hitP(p=>segD(p.x,p.y,h.x,h.y,ex,ey)<1.3)}}
      A.shake=Math.max(A.shake,.45*fade);
      if(t>=4.15&&snd){snd.stop();snd=null;AU.beamEnd();beams.forEach(b=>{FX.kill(b.m);FX.kill(b.fl);FX.kill(b.im)});beams.length=0;
        sweeps.forEach(sw=>{const h=B.wp('hand'+sw.s);for(let i=0;i<10;i++)FX.pw({x:h.x,y:h.y,z:1,vx:(Math.random()-.5)*2,vy:2+Math.random()*2,c:FX.C.white,s:.7,s1:1.4,life:1.1,a:.35,drag:1})})}}
    if(t>=1.9)U.uCore.value=Math.max(0,U.uCore.value-dt*(t>3.8?6:0));
    if(t>=4.7){for(const k in B.an.extra)delete B.an.extra[k];U.uCore.value=0;return true}return false},
  cancel(){if(snd)snd.stop();beams.forEach(b=>{FX.kill(b.m);FX.kill(b.fl);FX.kill(b.im)});if(B.rf){FX.kill(B.rf);B.rf=null}for(const k in B.an.extra)delete B.an.extra[k];B.U.uCore.value=0}}}};

/* ---------- 3 · GRAVITATIONAL PRISON ---------- */
function blackHole(B,x,y,dur,strength){const g=FX.blackHole();g.position.set(x,y,1.2);g.scale.setScalar(.01);const hum=AU.gravHum(),ud=g.userData;
  const ring=FX.wave({x,y,r:1,w:.9,span:4,c1:FX.C.white,c2:FX.C.purple,alpha:0,size:12});
  const h={t:0,x,y,g,u(dt){this.t+=dt;const t=this.t,grow=Math.min(1,t/.55),R=6.2*(t<dur?(grow<1?1-Math.pow(1-grow,3):1+Math.sin(t*3)*.03):Math.max(0,1-(t-dur)/.25));
    g.scale.setScalar(Math.max(.01,R));g.rotation.z+=dt*.6;ud.disk.material.uniforms.uT.value=t;ud.disk.material.uniforms.uA.value=Math.min(1,t*3);ud.halo.material.uniforms.uA.value=Math.min(1,t*2.5);
    const horizon=.285*R*.92,warn=t>dur-.55&&t<dur;if(warn){ud.disk.material.uniforms.uA.value=1+Math.sin(t*50)*.8}
    if(t<dur){for(let i=0;i<5;i++)FX.swirl(x,y,Math.random()<.5?FX.C.purple:FX.C.green,1,R*2.3,2.6,.42,2.2,1);
      const pullR=15.5;for(const p of A.players){if(!p.alive)continue;const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy)+1e-4;
        if(d<pullR&&grow>.3){const k=1-d/pullR,pull=strength*(.22+.78*Math.pow(k,1.4))*grow;p.x+=dx/d*pull*dt;p.y+=dy/d*pull*dt;p.x=clamp(p.x,-A.XB,A.XB);p.y=clamp(p.y,A.YB,3)}
        if(d<horizon+.35)A.hurt(p)}
      for(const s of A.pShots){const dx=x-s.x,dy=y-s.y,d=Math.hypot(dx,dy)+1e-4;if(d<9){const k=(1-d/9)*38*dt;s.vx+=dx/d*k;s.vy+=dy/d*k;if(d<horizon)s.life=0}}}
    else if(!this.boom){this.boom=1;hum.stop();AU.gravCollapse();A.shake=Math.max(A.shake,1.6);FX.flash(x,y,2,FX.C.white,10,.4);FX.spark(x,y,FX.C.purple,40,16,.5,.7);
      ring.material.uniforms.uAlpha.value=1;this.rt=0}
    if(this.boom){this.rt+=dt;const U=ring.material.uniforms,Rr=1+this.rt*15;U.uR.value=Rr;U.uAlpha.value=Math.max(0,1-this.rt/.7);U.uTime.value+=dt;
      if(this.rt<.6)hitP(p=>Math.abs(Math.hypot(p.x-x,p.y-y)-Rr)<.6);if(this.rt>.75)return false}
    return true},kill(){hum.stop();FX.kill(g);FX.kill(ring)}};B.hz.push(h);return h}
AT.gravity={kind:'area',cd:9,start(B,o){B.an.play('gravity',{speed:B.spd});AU.gravCast();const tg=B.target();
  let tx=tg?tg.x:0,ty=tg?tg.y:-5;if(tg&&B.moving){tx+=B.tv.x*.9;ty+=B.tv.y*.9}tx=clamp(tx,-11.5,11.5);ty=clamp(ty,A.YB+2,1);
  let t=0,orb=null,made=false,thrown=false,teled=false;const from=V(),dur=B.ph>=3?5.6:4.6,str=B.ph>=3?9.5:7.6;
  return {update(dt){t+=dt*B.spd;const hl=B.wp('handL'),hr=B.wp('handR'),mid=V().addVectors(hl,hr).multiplyScalar(.5);mid.y+=.6;
    if(t>.25&&!made){made=true;orb=FX.blackHole();orb.scale.setScalar(.01)}
    if(orb&&!thrown){const k=clamp((t-.25)/1.05,0,1);orb.position.set(mid.x,mid.y,mid.z+1.5);orb.scale.setScalar(.2+k*1.6);const u=orb.userData;u.disk.material.uniforms.uT.value=t;u.disk.material.uniforms.uA.value=k;u.halo.material.uniforms.uA.value=k;
      FX.swirl(mid.x,mid.y,FX.C.purple,2,4,3,.35,.9,1);if(t>=1.4){thrown=true;from.copy(orb.position);AU.gravThrow(B.pos.x)}}
    if(!teled&&t>=.8){teled=true;teleDisc(B,tx,ty,2.6,1.3,FX.C.red,FX.C.purple)}
    if(thrown&&orb){const k=clamp((t-1.4)/.5,0,1),e=k*k;orb.position.set(lerp(from.x,tx,e),lerp(from.y,ty,e)+Math.sin(k*PI)*2,1.4);orb.scale.setScalar(1.8-k*.6);orb.userData.disk.material.uniforms.uT.value=t;
      FX.p({x:orb.position.x,y:orb.position.y,z:1.3,c:FX.C.purple,s:.9,s1:0,life:.35,drag:1});
      if(k>=1){FX.kill(orb);orb=null;blackHole(B,tx,ty,dur,str);A.shake=Math.max(A.shake,1);FX.flash(tx,ty,2,FX.C.purple,9,.35)}}
    return t>=2.6&&!orb},cancel(){if(orb){FX.kill(orb);orb=null}}}}};

/* ---------- 4 · PREDATOR'S WRATH ---------- */
function crescentWave(B,x,y,ang,span,speed,col,maxR=34,w=1.15){const m=FX.wave({x,y,r:1.2,w,ang,span,c1:FX.C.white,c2:col,size:maxR+2,ro:31});
  const h={R:1.2,u(dt){this.R+=speed*dt;const U=m.material.uniforms;U.uR.value=this.R;U.uTime.value+=dt;U.uAlpha.value=Math.min(1,this.R/3)*(this.R>maxR-6?(maxR-this.R)/6:1);
    if(Math.random()<.8){const a=ang+(Math.random()*2-1)*span*.9;FX.p({x:x+Math.cos(a)*this.R,y:y+Math.sin(a)*this.R,z:1.6,vx:Math.cos(a)*4,vy:Math.sin(a)*4,c:Math.random()<.5?col:FX.C.white,s:.6,s1:0,life:.3,drag:2})}
    hitP(p=>{const d=Math.hypot(p.x-x,p.y-y);return Math.abs(d-this.R)<w*.75&&angD(Math.atan2(p.y-y,p.x-x),ang)<span-.04});return this.R<maxR},kill(){FX.kill(m)}};B.hz.push(h);return h}
function slashMarks(B,x,y,a,col){for(let i=-1;i<=1;i++){const m=FX.beam(col,.55),L=9;const ox=x+Math.cos(a+PI/2)*i*1.1,oy=y+Math.sin(a+PI/2)*i*1.1;
  m.position.set(ox-Math.cos(a)*L/2,oy-Math.sin(a)*L/2,2.2);m.rotation.z=a-PI/2;m.scale.y=L;m.material.uniforms.uLen.value=L;
  const h={t:0,u(dt){this.t+=dt;const U=m.material.uniforms;U.uTime.value+=dt;U.uAlpha.value=Math.max(0,1-this.t/.38)*1.4;m.scale.x=.55*(1-this.t/.4);return this.t<.4},kill(){FX.kill(m)}};B.hz.push(h)}}
AT.predator={kind:'target',cd:5.5,start(B,o){const tg=B.target(),right=tg?tg.x>=B.pos.x:Math.random()<.5,mir=o.mirror!=null?o.mirror:!right,s=mir?'R':'L';
  B.an.play('predator',{speed:B.spd,mirror:mir});const lx=clamp((tg?tg.x:0)*.85,-9,9),ly=clamp((tg?tg.y:-6)+9,7.4,9.6);B.lunge={x:lx,y:ly,k:7};
  let t=0,said=false,teled=false,swung=false,aim=-PI/2,origin=V();
  return {update(dt){t+=dt*B.spd;const U=B.U,hp=B.wp('hand'+s);U.uHand.value=t<.95?Math.min(3.2,t*4):Math.max(0,3.2-(t-1.1)*3);
    if(t<.95)FX.charge(hp.x,hp.y,hp.z+1,FX.C.purple,2,3.2,.35,.32);
    if(!said&&t>=.45){said=true;AU.clawOut(hp.x)}
    if(!teled&&t>=.32){teled=true;const p=B.target()||tg;aim=p?Math.atan2(p.y-hp.y,p.x-hp.x):-PI/2;teleSector(B,hp.x,hp.y,aim,.6,30,.66/B.spd,FX.C.purple,FX.C.red)}
    if(teled&&!swung&&t<.98){const p=B.target();if(p){const want=Math.atan2(p.y-hp.y,p.x-hp.x);aim+=clamp(want-aim,-.8*dt,.8*dt)}}
    if(!swung&&t>=.98){swung=true;origin.copy(hp);AU.clawSwipe(hp.x);A.shake=Math.max(A.shake,1.3);FX.flash(hp.x,hp.y,2,FX.C.purple,7,.3);
      crescentWave(B,hp.x,hp.y,aim,.6,25,FX.C.purple,36,1.2);slashMarks(B,B.pos.x+(s==='L'?1.5:-1.5),B.pos.y-.5,aim+(s==='L'?.6:-.6),FX.C.purple)}
    if(t>=1.25)B.lunge=null;
    return t>=2.25},cancel(){B.lunge=null;B.U.uHand.value=0}}}};

/* ---------- 5 · PHANTOM LEGION ---------- */
function cloneSkinned(src){const c=src.clone(true),cb={};c.traverse(o=>{if(o.isBone)cb[o.name]=o});
  c.traverse(o=>{if(o.isSkinnedMesh){const sk=o.skeleton;o.bind(new T.Skeleton(sk.bones.map(b=>cb[b.name]),sk.boneInverses),o.bindMatrix)}});return c}
AT.cloneSkinned=cloneSkinned;
function lance(B,x,y,tx,ty,col){const a=Math.atan2(ty-y,tx-x),L=rayLen(x,y,a);const tel=teleBeam(B,x,y,a,L,.42,FX.C.red,.62,.7);
  const h={t:0,fired:false,m:null,u(dt){this.t+=dt;if(!this.fired&&this.t>=.62){this.fired=true;this.m=FX.beam(col,1.5);this.m.position.set(x,y,1.8);this.m.rotation.z=a-PI/2;this.m.scale.y=L;this.m.material.uniforms.uLen.value=L;AU.phantomFire(x);
      FX.flash(x,y,2,col,4,.25);hitP(p=>segD(p.x,p.y,x,y,x+Math.cos(a)*L,y+Math.sin(a)*L)<.85)}
    if(this.m){const k=(this.t-.62)/.3,U=this.m.material.uniforms;U.uTime.value+=dt;U.uAlpha.value=Math.max(0,1-k)*1.2;this.m.scale.x=1.5*(1-k*.6);
      if(k<.4)hitP(p=>segD(p.x,p.y,x,y,x+Math.cos(a)*L,y+Math.sin(a)*L)<.85);if(k>=1)return false}return true},kill(){if(this.m)FX.kill(this.m)}};B.hz.push(h);return h}
AT.phantom={kind:'area',cd:13,ok:B=>!!A.MOD.vh_harbinger_lo,start(B,o){B.an.play('phantom',{speed:1});AU.phantomCast();const tg=B.target();
  let t=0,spawned=false;const cps=[],SC=6.4;let seq=0;
  function spawn(){const src=A.MOD.vh_harbinger_lo,px=tg?tg.x:0,py=tg?tg.y:-5,a0=Math.random()*TAU;
    for(let i=0;i<3;i++){const a=a0+i*TAU/3;let x=clamp(px+Math.cos(a)*8.4,-12,12),y=clamp(py+Math.sin(a)*8.4,A.YB+3.5,9.5);
      const holder=new T.Group(),m=cloneSkinned(src);let mesh=null;const mat=FX.holoMat();m.traverse(c=>{if(c.isSkinnedMesh){c.material=mat;c.frustumCulled=false;mesh=c}});
      m.scale.setScalar(SC);m.position.set(0,-.11*SC,-.12*SC);holder.add(m);holder.position.set(x,y,0);FX.root().add(holder);
      const an=VH.Anim.create(m);an.T=Math.random()*9;mat.uniforms.uDis.value=1;cps.push({holder,m,an,mat,x,y,hot:0,dis:1,out:false,i});
      FX.flash(x,y,2,FX.C.green,8,.4);for(let k=0;k<20;k++)FX.p({x:x+(Math.random()-.5)*4,y:y+(Math.random()-.5)*6,z:1,vx:0,vy:2,c:FX.C.green,s:.5,s1:0,life:.6})}
    B.copies=cps}
  const plan=[[.95,0],[1.55,1],[2.15,2],[3.25,-1]];
  return {update(dt){t+=dt;const p=B.target()||tg;
    if(!spawned&&t>=.8){spawned=true;spawn()}
    for(const c of cps){const U=c.mat.uniforms;U.uTime.value+=dt;c.dis=c.out?Math.min(1.2,c.dis+dt*1.4):Math.max(0,c.dis-dt*1.8);U.uDis.value=c.dis;U.uA.value=c.out?1:Math.min(1,(1-c.dis)*1.6);
      c.hot=Math.max(0,c.hot-dt*3);U.uHot.value=c.hot;c.an.look.x=p?clamp((p.x-c.x)*.05,-.5,.5):0;c.an.look.y=p?clamp(.15+(c.y-p.y)*.02,-.3,.45):0;c.an.update(dt,{});
      c.holder.position.y=c.y+Math.sin(t*2+c.i)*.25;c.holder.rotation.y=p?clamp((p.x-c.x)*.03,-.4,.4):0;
      if(!c.out&&c.dis<.6)for(const s of A.pShots){if(Math.hypot(s.x-c.x,s.y-(c.y+.3))<2.2){s.dead=true;s.life=0;c.hot=1;FX.spark(s.x,s.y,FX.C.green,4,6,.25,.3);AU.phantomGlitch(c.x)}}}
    while(spawned&&seq<plan.length&&t>=plan[seq][0]){const [, who]=plan[seq++];const px=p?p.x:0,py=p?p.y:-5;
      const list=who<0?cps:[cps[who]];list.forEach(c=>{if(!c)return;c.hot=1.5;AU.phantomTell(c.x);c.an.play('predator',{speed:1.6,mirror:px<c.x});lance(B,c.x,c.y+.4,px,py,FX.C.purple)})}
    if(t>=4.6)cps.forEach((c,i)=>{if(!c.out&&t>=4.6+i*.28){c.out=true;AU.phantomBreak(c.x);FX.spark(c.x,c.y,FX.C.green,30,10,.45,.9);for(let k=0;k<26;k++)FX.p({x:c.x+(Math.random()-.5)*4,y:c.y+(Math.random()-.5)*6,z:1,vx:(Math.random()-.5)*3,vy:2+Math.random()*4,c:Math.random()<.5?FX.C.green:FX.C.purple,s:.45,s1:0,life:1})}});
    if(t>=6.0){cps.forEach(c=>{c.holder.parent&&c.holder.parent.remove(c.holder);c.mat.dispose()});cps.length=0;B.copies=null;return true}
    this.free=t>=2.0;return false},
  cancel(){cps.forEach(c=>{c.holder.parent&&c.holder.parent.remove(c.holder);c.mat.dispose()});cps.length=0;B.copies=null}}}};

/* ---------- 6 · ABYSSAL TAIL STRIKE ---------- */
function tailWave(B,fromX,fromY,y0,dir,col,delay=0){const m=FX.blade(col,1.8);m.visible=false;const x0=-dir*(A.XB+3);
  const h={t:-delay,x:fromX,y:fromY,u(dt){this.t+=dt;const t=this.t;if(t<0)return true;m.visible=true;
    if(t<.32){const k=t/.32,e=k*k*(3-2*k);this.x=lerp(fromX,x0,e);this.y=lerp(fromY,y0,e)+Math.sin(k*PI)*2.5}
    else{if(!this.snd){this.snd=1;AU.tailWave(x0)}this.x+=dir*34*dt;this.y=y0;hitP(p=>Math.abs(p.y-y0)<1.25&&Math.abs(p.x-this.x)<1.6)}
    m.position.set(this.x,this.y,2);m.rotation.z=t<.32?Math.atan2(y0-fromY,x0-fromX):(dir>0?0:PI);
    for(let i=0;i<3;i++)FX.p({x:this.x-dir*.6,y:this.y+(Math.random()-.5)*4,z:1.8,vx:-dir*(3+Math.random()*5),vy:(Math.random()-.5)*2,c:Math.random()<.4?FX.C.white:col,s:.7,s1:0,life:.45,drag:1.5});
    return !(t>.32&&Math.abs(this.x)>A.XB+6)},kill(){FX.kill(m)}};B.hz.push(h);return h}
AT.tail={kind:'area',cd:6,start(B,o){const tg=B.target(),dir=tg&&tg.x>B.pos.x?1:-1,mir=dir>0;B.an.play('tail',{speed:B.spd,mirror:mir});AU.tailCharge();
  const y0=clamp(tg?tg.y:-6,A.YB+.8,2.2),bands=[[y0,dir,0]];
  if(B.ph>=3){const y1=clamp(y0+(y0<-5?4.6:-4.6),A.YB+.8,2.2);bands.push([y1,-dir,.55])}
  let t=0,teled=false,swung=false;
  return {update(dt){t+=dt*B.spd;const U=B.U;U.uTail.value=t<1?Math.min(3,t*3.2):Math.max(0,3-(t-1.1)*3);
    const tip=B.wp('tail5');if(t<1)FX.p({x:tip.x+(Math.random()-.5),y:tip.y+(Math.random()-.5),z:tip.z+1,vx:0,vy:1.5,c:FX.C.green,s:.5,s1:0,life:.4});
    if(!teled&&t>=.12){teled=true;bands.forEach(([y,d,dl])=>{teleBand(B,y,d,(.95+dl*.7)/B.spd+.3,0)})}
    if(!swung&&t>=1.0){swung=true;AU.tailCrack(tip.x);A.shake=Math.max(A.shake,1.1);FX.flash(tip.x,tip.y,2,FX.C.green,6,.3);
      bands.forEach(([y,d,dl])=>tailWave(B,tip.x,tip.y,y,d,FX.C.green,dl))}
    return t>=2.3},cancel(){B.U.uTail.value=0}}}};

/* ---------- 7 · ECLIPSE APOCALYPSE ---------- */
AT.eclipse={kind:'ultimate',cd:30,start(B,o){B.an.play('eclipse',{speed:1});B.home={x:0,y:10};AU.eclipseRise();AU.voice('eclipse');VH.UI.sub('Kneel before the dark!',2.6);FX.dark(.94,1.1);FX.tint(.85,'#1a0035');
  VH.UI.show('ECLIPSE APOCALYPSE','THE SKY GOES DARK','warn',2.6);
  const ec=FX.eclipse(),cu=ec.userData;ec.position.set(B.pos.x,B.pos.y,-10);ec.scale.setScalar(.1);
  const aura=[FX.light(FX.C.purple,16,false),FX.light(FX.C.green,12,false)];
  let t=0,wav=0,lasers=null,conv=false,rel=false,gaps=null;const ws=[1.7,2.8,3.9];
  function gravityWave(cx,cy,gs){const m=FX.wave({x:cx,y:cy,r:2,w:1.3,span:4,c1:FX.C.white,c2:FX.C.green,size:44,ro:31});const G=m.material.uniforms.uGaps.value;G.set(gs[0],.25,gs[1],.25);
    const h={R:2,u(dt){this.R+=15*dt;const U=m.material.uniforms;U.uR.value=this.R;U.uTime.value+=dt;U.uAlpha.value=Math.min(1,this.R/4)*(this.R>38?(44-this.R)/6:1);
      hitP(p=>{const d=Math.hypot(p.x-cx,p.y-cy),a=Math.atan2(p.y-cy,p.x-cx);return Math.abs(d-this.R)<1.0&&angD(a,gs[0])>.21&&angD(a,gs[1])>.21});return this.R<44},kill(){FX.kill(m)}};B.hz.push(h)}
  function gapMarks(cx,cy,gs,dur,col){gs.forEach(g=>{teleBeam(B,cx,cy,g,rayLen(cx,cy,g),.9,col||FX.C.green,dur,.55)})}
  return {update(dt){t+=dt;const U=B.U,c=B.wp('chest'),tg=B.target();
    // ascension: the eclipse forms, the body blazes
    const ek=clamp(t/1.6,0,1);ec.position.set(c.x,c.y,-9);const R=t<8.4?8*ek:8*clamp(1-(t-8.4)/1.6,0,1)+.01;ec.scale.setScalar(R*2);cu.corona.material.uniforms.uT.value=t;cu.corona.material.uniforms.uA.value=t<10.2?ek:Math.max(0,1-(t-10.2)*1.5);
    cu.disc.material.opacity=t<10.2?ek:Math.max(0,1-(t-10.2)*1.5);
    U.uCore.value=t<10.2?Math.min(6,t*4):Math.max(.3,6-(t-10.2)*4);U.uWing.value=t<10.2?Math.min(2.2,t*2):Math.max(0,2.2-(t-10.2));U.uRage.value=Math.max(B.ph>=3?.35:0,t<10.2?Math.min(1.2,t):1.2-(t-10.2)*.5);
    aura.forEach((a,i)=>{a.position.set(c.x,c.y,c.z-1-i);const s=(i?14:19)*(.9+.1*Math.sin(t*3+i))*(t<10.2?ek:Math.max(0,1-(t-10.2)));a.scale.set(s,s,1);a.material.opacity=.55});
    if(t<8.4&&Math.random()<.7)FX.pw({x:c.x+(Math.random()-.5)*14,y:c.y-6+Math.random()*4,z:-2,vx:0,vy:3+Math.random()*3,c:Math.random()<.5?FX.C.green:FX.C.purple,s:.8,s1:0,life:1.6,a:.7,drag:.3});
    for(const p of A.players)if(p.alive&&t>1.6&&t<8.2){const dx=c.x-p.x,dy=c.y-p.y,d=Math.hypot(dx,dy)+1e-4;p.x+=dx/d*1.6*dt;p.y=Math.min(3,p.y+dy/d*1.6*dt)}
    // gravity waves with safe gaps, and a slow spiral of blades
    while(wav<ws.length&&t>=ws[wav]-.85&&!gaps){const pa=tg?Math.atan2(tg.y-c.y,tg.x-c.x):-PI/2;gaps=[pa+(Math.random()-.5)*.9,-PI/2+(pa<-PI/2?.75:-.75)+(Math.random()-.5)*.3];gapMarks(c.x,c.y,gaps,.85)}
    if(wav<ws.length&&t>=ws[wav]){wav++;AU.eclipseWave();A.shake=Math.max(A.shake,.9);gravityWave(c.x,c.y,gaps);gaps=null}
    if(t>1.7&&t<4.6){this.bt=(this.bt||0)-dt;if(this.bt<=0){this.bt=.34;const a0=t*1.7;for(let k=0;k<2;k++){const a=a0+k*PI;blade(B,c.x+Math.cos(a)*7.5,c.y+Math.sin(a)*7.5,a+.35,8.5,0,k?FX.C.purple:FX.C.green,1)}}}
    // twin lasers: sweep from the edges inward, the middle stays safe
    if(!lasers&&t>=4.5){lasers=AT.beam.start(B,{noClip:1});lasers.t0=t}
    if(lasers&&!lasers.done){if(lasers.update(dt))lasers.done=true}
    // convergence, then the cosmic shockwave (two safe gaps, marked in green)
    if(!conv&&t>=8.5){conv=true;AU.converge(1.68);const tgx=tg?tg.x:0;
      const base=-PI/2,g1=base+clamp(Math.atan2(-6-c.y,tgx-c.x)-base,-.7,.7)+(Math.random()-.5)*.25,g2=g1+(g1<base?.95:-.95);gaps=[g1,g2];gapMarks(c.x,c.y,gaps,1.8,FX.C.green);
      gaps.forEach(g=>{const L=Math.min(rayLen(c.x,c.y,g),(c.y-(-5))/Math.max(.2,-Math.sin(g)));teleDisc(B,c.x+Math.cos(g)*L,c.y+Math.sin(g)*L,1.8,1.8,FX.C.green,FX.C.emerald)});
      VH.UI.toast('Find the green gaps!')}
    if(conv&&!rel&&t<10.18){FX.charge(c.x,c.y,c.z+1,Math.random()<.5?FX.C.green:FX.C.purple,6,22,.55,.6);FX.dark(1,2);A.shake=Math.max(A.shake,(t-8.4)*.5)}
    if(!rel&&t>=10.18){rel=true;AU.release();FX.screenFlash(1,1.1,'#eafff4');A.shake=3;A.slowT=Math.max(A.slowT,.55);FX.dark(.38,1);FX.tint(.35,'#1a0035');
      const gs=gaps;const m=FX.wave({x:c.x,y:c.y,r:1,w:1.8,span:4,c1:FX.C.white,c2:FX.C.emerald,size:52,ro:33});m.material.uniforms.uGaps.value.set(gs[0],.24,gs[1],.24);
      const m2=FX.wave({x:c.x,y:c.y,r:1,w:2.6,span:4,c1:FX.C.purple,c2:FX.C.violet,size:52,ro:32,alpha:.6});m2.material.uniforms.uGaps.value.set(gs[0],.24,gs[1],.24);
      const cx=c.x,cy=c.y;B.hz.push({R:1,u(dt){this.R+=21*dt;[m,m2].forEach((q,i)=>{const U=q.material.uniforms;U.uR.value=Math.max(.1,this.R-i*2.2);U.uTime.value+=dt;U.uAlpha.value=(i?.6:1)*(this.R>44?(52-this.R)/8:1)});
        hitP(p=>{const d=Math.hypot(p.x-cx,p.y-cy),a=Math.atan2(p.y-cy,p.x-cx);return Math.abs(d-this.R)<1.25&&angD(a,gs[0])>.2&&angD(a,gs[1])>.2});return this.R<52},kill(){FX.kill(m);FX.kill(m2)}});
      FX.spark(c.x,c.y,FX.C.white,60,22,.7,1.1);for(let i=0;i<5;i++)FX.flash(c.x,c.y,2,i%2?FX.C.green:FX.C.purple,14+i*4,.5+i*.1)}
    if(rel&&!this.vuln&&t>=10.7){this.vuln=1;B.vuln=3.6;B.home={x:B.pos.x,y:8.2};AU.vulnerable();A.say(c.x,c.y-4,'VULNERABLE!','#9fffd0',24);U.uCrack.value=.22}
    if(t>=12.6){FX.kill(ec);aura.forEach(a=>FX.kill(a));U.uCrack.value=0;U.uRage.value=B.ph>=3?.35:0;B.home=null;FX.tint(B.ph>=3?.35:0);return true}return false},
  cancel(){FX.kill(ec);aura.forEach(a=>FX.kill(a));if(lasers&&lasers.cancel)lasers.cancel();B.home=null;FX.tint(0)}}}};
})(window.VH=window.VH||{});
