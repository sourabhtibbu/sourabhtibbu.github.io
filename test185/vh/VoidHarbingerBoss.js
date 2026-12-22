/* VOID HARBINGER — THE DESTROYER OF GALAXIES · Level 100 final boss.
   Entry point: the game binds its API once (VH.bind), then calls VH.spawn(enemy) for the fight,
   VH.update(enemy,dt) from bossAI, VH.frame(dt) every update, VH.mayDie(enemy) before the kill,
   and VH.reset() whenever a run starts or ends. */
(function(VH){
'use strict';
const T=THREE;let A=null,B=null,ui=null,post=null;const SCALE=14,HY=9.6,CH={y:.11*SCALE,z:.12*SCALE};VH.HY=HY;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,ss=x=>x*x*(3-2*x);
VH.cam={x:0,y:0,z:0};VH.SCALE=SCALE;
VH.DEF={id:'harbinger',n:'VOID HARBINGER',pw:'THE DESTROYER OF GALAXIES',col:0x39ff9a,eyes:2,vh:1};
VH.LINES={intro:'I am the Void Harbinger. Destroyer of galaxies. Your light ends here.',hit:['Pathetic.','You only delay the inevitable.','Is that all?','I have devoured suns.'],
  die:'Impossible... the void... remembers...',rage:'Witness the eclipse... of everything.'};

/* ---------- on-screen titles (scaled to the screen: never wider than it, any phone or tablet) ---------- */
const CSS=`#vhUI{position:fixed;inset:0;pointer-events:none;z-index:30;display:flex;align-items:center;justify-content:center;
 padding:max(14px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));opacity:0;transition:opacity .7s}
#vhUI.on{opacity:1}#vhUI.hid{visibility:hidden}
.vh-t{text-align:center;max-width:94vw;transform:translateY(-7vh);font-family:Nunito,system-ui,sans-serif}
.vh-l1{font-weight:900;font-size:min(8.4vw,11vh,104px);line-height:1.04;letter-spacing:.07em;color:#effff6;
 filter:drop-shadow(0 0 .12em #39ff9a) drop-shadow(0 0 .35em #7a2cffb0)}
.vh-l1 span{display:inline-block;opacity:0;transform:translateY(.25em) scale(1.25);filter:blur(8px);animation:vhIn .7s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes vhIn{to{opacity:1;transform:none;filter:none}}
.vh-bar{height:3px;width:0;margin:min(1.6vh,14px) auto;background:linear-gradient(90deg,transparent,#39ff9a,#ffffff,#b04dff,transparent);box-shadow:0 0 14px #39ff9a;animation:vhBar 1.1s .35s ease-out forwards}
@keyframes vhBar{to{width:min(72vw,760px)}}
.vh-l2{font-weight:800;font-size:min(3.5vw,4.6vh,40px);letter-spacing:.3em;color:#c9a8ff;opacity:0;animation:vhFade .9s .7s forwards;text-shadow:0 0 12px #7a2cff}
.vh-l3{font-weight:800;font-size:min(3.2vw,4.2vh,34px);letter-spacing:.22em;color:#a8ffd6;opacity:0;margin-top:min(1.2vh,10px);text-shadow:0 0 12px #18ffb0}
@keyframes vhFade{to{opacity:1}}
#vhUI.warn .vh-l1{color:#fff0f6;filter:drop-shadow(0 0 .12em #ff3a5c) drop-shadow(0 0 .35em #b04dff)}#vhUI.warn .vh-bar{background:linear-gradient(90deg,transparent,#ff3a5c,#fff,#b04dff,transparent);box-shadow:0 0 14px #ff3a5c}
#vhUI.warn .vh-l2{color:#ff9ab0}
#vhUI.win .vh-l1{font-size:min(7.2vw,9.5vh,92px);color:#fffbe8;filter:drop-shadow(0 0 .12em #ffd36a) drop-shadow(0 0 .4em #39ff9a)}
#vhUI.win .vh-bar{background:linear-gradient(90deg,transparent,#ffd36a,#fff,#39ff9a,transparent);box-shadow:0 0 18px #ffd36a}
#vhUI.win .vh-l2{color:#ffe7a8;letter-spacing:.26em}
#vhUI.small .vh-l1{font-size:min(6.6vw,8.4vh,80px)}#vhUI.small .vh-l2{font-size:min(3vw,4vh,32px)}
#vhToast{position:fixed;left:50%;bottom:max(18%,calc(env(safe-area-inset-bottom) + 80px));transform:translateX(-50%);z-index:30;pointer-events:none;font:900 min(4.4vw,5.4vh,30px) Nunito,system-ui,sans-serif;
 color:#bfffe0;letter-spacing:.06em;text-shadow:0 0 14px #39ff9a,0 0 4px #000;opacity:0;transition:opacity .35s;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis}
#vhToast.on{opacity:1}
#vhSub{position:fixed;left:50%;bottom:max(9%,calc(env(safe-area-inset-bottom) + 60px));transform:translateX(-50%);z-index:30;pointer-events:none;width:max-content;max-width:min(88vw,720px);text-align:center;
 font:800 italic min(4vw,4.4vh,24px)/1.3 Nunito,system-ui,sans-serif;color:#d9c8ff;text-shadow:0 0 10px #7a2cff,0 0 3px #000,0 2px 4px #000;opacity:0;transition:opacity .4s}#vhSub.on{opacity:1}
#vhSkip{position:fixed;right:max(14px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));z-index:31;pointer-events:auto;font:800 16px Nunito,system-ui,sans-serif;color:#fff;
 background:#120a22cc;border:1px solid #ffffff44;border-radius:12px;padding:10px 18px;display:none}
#vhFlash{position:fixed;inset:0;pointer-events:none;z-index:29;opacity:0;background:#fff}
#vhTint{position:fixed;inset:0;pointer-events:none;z-index:3;opacity:0;transition:opacity 1s;background:radial-gradient(ellipse at 50% 38%,transparent 35%,var(--vc,#1a0035) 125%)}
body.vhWin #banner,body.vhIntro #banner{visibility:hidden}`;
const UI=VH.UI={};
function mk(){if(ui)return;const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  ui=document.createElement('div');ui.id='vhUI';ui.innerHTML='<div class="vh-t"><div class="vh-l1"></div><div class="vh-bar"></div><div class="vh-l2"></div><div class="vh-l3"></div></div>';document.body.appendChild(ui);
  const ts=document.createElement('div');ts.id='vhToast';document.body.appendChild(ts);const sb=document.createElement('div');sb.id='vhSub';document.body.appendChild(sb);
  const sk=document.createElement('button');sk.id='vhSkip';sk.textContent='Skip ▸';document.body.appendChild(sk);
  sk.addEventListener('pointerdown',ev=>{ev.stopPropagation();ev.preventDefault();if(B&&B.intro)B.intro.skip=true});
  (function vis(){const p=A&&A.state;ui.classList.toggle('hid',!!(p&&p!=='play'));requestAnimationFrame(vis)})()}
let uiT=0,toastT=0,subT=0;
UI.show=(l1,l2,cls,dur,l3)=>{mk();const L=ui.querySelector('.vh-l1');L.innerHTML='';const lw=Math.max(...l1.split('\n').map(x=>x.length)),vw=innerWidth,vh=innerHeight;
  L.style.fontSize=Math.min(vw*.084,vh*.11,104,vw*.9/(lw*.84))+'px';ui.querySelector('.vh-l2').style.fontSize=Math.min(vw*.035,vh*.046,40,vw*.9/((l2||'x').length*.95))+'px';
  [...l1].forEach((ch,i)=>{if(ch==='\n'){L.appendChild(document.createElement('br'));return}const s=document.createElement('span');s.textContent=ch===' '?' ':ch;s.style.animationDelay=(i*.045)+'s';L.appendChild(s)});
  ui.querySelector('.vh-l2').textContent=l2||'';const l3e=ui.querySelector('.vh-l3');l3e.textContent=l3||'';l3e.style.animation=l3?'vhFade .9s 1.6s forwards':'none';l3e.style.opacity=0;
  const bar=ui.querySelector('.vh-bar');bar.style.animation='none';void bar.offsetWidth;bar.style.animation='';ui.querySelector('.vh-l2').style.animation='none';void ui.offsetWidth;ui.querySelector('.vh-l2').style.animation='';
  ui.className='on '+(cls||'');uiT=dur||3};
UI.line3=(txt)=>{mk();const e=ui.querySelector('.vh-l3');e.textContent=txt;e.style.animation='none';void e.offsetWidth;e.style.animation='vhFade .9s forwards'};
UI.hide=()=>{if(ui)ui.classList.remove('on');uiT=0};
UI.sub=(txt,dur=3)=>{mk();const e=document.getElementById('vhSub');e.textContent=txt;e.classList.add('on');subT=dur};
UI.toast=(txt,dur=2.2)=>{mk();const e=document.getElementById('vhToast');e.textContent=txt;e.classList.add('on');toastT=dur};
function uiStep(dt){if(uiT>0&&(uiT-=dt)<=0)UI.hide();if(subT>0&&(subT-=dt)<=0){const e=document.getElementById('vhSub');if(e)e.classList.remove('on')}if(toastT>0&&(toastT-=dt)<=0){const e=document.getElementById('vhToast');if(e)e.classList.remove('on')}}

/* ---------- binding ---------- */
VH.bind=(api)=>{A=api;VH.A=api;mk()};
VH.preload=()=>{if(!A)return;if(!A.MOD.vh_harbinger_lo&&!VH._lo)VH._lo=A.loadModel('vh_harbinger_lo');VH.Audio.init(A);VH.Audio.loadVoice()};
VH.quiet=()=>!!(B&&B.intro&&B.intro.t<5.6);
VH.active=()=>!!B;

function cloneBody(){const src=A.MOD.boss_harbinger;if(!src)return null;const m=VH.Attacks.cloneSkinned(src);let mesh=null;
  m.traverse(o=>{if(o.isSkinnedMesh){o.frustumCulled=false;o.material=o.material.clone();o.material.envMapIntensity=.95;mesh=o}});return {m,mesh}}

// 1.8.5 warm-up: the spawn's body, built only so its shader compiles and textures upload before the fight.
VH.warmBuild=()=>{try{const c=cloneBody();if(!c||!c.mesh)return null;VH.FX.patchBody(c.mesh.material);return c.m}catch(e){return null}};
VH.spawn=(e)=>{VH.reset();VH.preload();VH.FX.init(A);VH.Audio.init(A);VH.Attacks.init(A);
  e.vh=1;e.r=3.6;e.entered=false;e.phase=1;e.x=0;e.y=60;e.inv=false;
  e.m.visible=false;
  B={e,A,ph:1,spd:1,rage:0,tv:{x:0,y:0},mv:0,moving:false,vel:{x:0,y:0},hz:[],acts:[],cd:{},gap:1.4,time:0,nd:.88,pdT:26,lastHp:e.hp,lastFl:0,vuln:0,
    holder:new T.Group(),intro:{t:0,skip:false},ring:[],ri:0};
  for(let i=0;i<48;i++)B.ring.push(new T.Vector3());
  B.wp=n=>{const v=B.ring[B.ri=(B.ri+1)%48];return B.an?B.an.wp(n,v):v.set(e.x,e.y,0)};
  B.target=()=>B.tgt&&B.tgt.alive?B.tgt:(A.players.find(p=>p.alive)||null);
  B.alive=()=>B&&!B.dead&&B.e===e;
  B.pos=new T.Vector3(0,9,0);
  B.startAtk=(k,o={})=>{const at=VH.Attacks[k];if(!at)return;if(k==='predator'&&o.combo)o.mirror=!B.lastPredMirror;
    const inst=at.start(B,o);inst.k=k;inst.free=false;B.acts.push(inst);B.cd[k]=B.time;B.prevAtk=B.lastAtk;B.lastAtk=k;if(k==='predator')B.lastPredMirror=B.an.mirror};
  B.cancelAll=(keepHz)=>{B.acts.forEach(a=>a.cancel&&a.cancel());B.acts.length=0;B.queue=null;B.lunge=null;B.home=null;B.an&&B.an.stop();if(B.an)for(const k in B.an.extra)delete B.an.extra[k];
    if(!keepHz){B.hz.forEach(h=>h.kill&&h.kill());B.hz.length=0}const U=B.U;if(U){U.uWing.value=U.uHand.value=U.uTail.value=0}};
  A.scene.add(B.holder);B.holder.visible=false;
  const go=()=>{if(!B||B.e!==e||B.model)return;const c=cloneBody();if(!c)return;B.model=c.m;B.mesh=c.mesh;B.U=VH.FX.patchBody(c.mesh.material);
    c.m.scale.setScalar(SCALE);B.holder.add(c.m);B.an=VH.Anim.create(c.m);B.an.play('intro');B.an.ct=0;B.holder.visible=true};
  if(A.MOD.boss_harbinger)go();else (A.loadBoss('harbinger')||Promise.resolve()).then(go);
  VH.FX.dark(.86,.9);VH.FX.tint(.55,'#0a0020');VH.Audio.rumble(3.6,.34);
  const seen=A.LS.get('vhIntroSeen',0);const sk=document.getElementById('vhSkip');if(sk)sk.style.display=seen?'block':'none';
  A.bossBar(false);document.body.classList.add('vhIntro')};

/* ---------- intro cinematic: silhouette far away → wings → eyes and reactor → the charge → title ---------- */
function introStep(dt){const I=B.intro,e=B.e,U=B.U,an=B.an;if(I.skip&&I.t<7.4){I.t=7.4;an.play('intro',{t:7.4});VH.FX.dark(.25,3);U.uDark.value=0;U.uRim.value=0;U.uEmi.value=1;
    if(!I.titled){I.titled=1;UI.show('VOID HARBINGER','THE DESTROYER OF GALAXIES','',2.2)}}
  const t=(I.t+=dt);
  if(!I.neb){I.neb=VH.FX.light(VH.FX.C.violet,30,false);I.neb.position.set(0,13,-12);I.neb.material.opacity=0}
  // flight path: far away (small, high, just in front of the dark veil) → fight position
  const fk=ss(clamp((t-3.6)/2.0,0,1)),z=lerp(-11,0,fk),y=lerp(13.5,HY,fk),sc=lerp(.3,1,Math.pow(fk,1.6));e.x=0;e.y=t<5.6?60:HY;B.holder.scale.setScalar(sc);
  B.holder.position.set(Math.sin(t*.8)*.4*(1-fk),y-CH.y*sc+Math.sin(t*1.3)*.2*(1-fk),z-CH.z*sc);B.holder.rotation.set(.06-fk*.06+(fk>0&&fk<1?.25*Math.sin(fk*Math.PI):0),0,Math.sin(t*.9)*.03);
  B.pos.set(B.holder.position.x,y,z);
  I.neb.material.opacity=Math.min(.6,t*.4)*(1-fk);const ns=16+t*2;I.neb.scale.set(ns,ns,1);
  U.uDark.value=t<3.6?1:1-fk;U.uRim.value=t<3.6?Math.min(.55,t*.3):.55*(1-fk);U.uEmi.value=t<3?0:Math.min(1,(t-3)*2);
  U.uCore.value=t<3?0:t<3.4?.9:t<5.6?2.6:Math.max(.6,2.6-(t-5.6)*1.5);U.uWing.value=t>2.2&&t<6?Math.sin((t-2.2)/3.8*Math.PI)*1.4:0;
  if(t>3.6&&t<5.6){const f=Math.sin(t*9);an.extra.wing0L={v:[0,0,f*.35],w:1};an.extra.wing0R={v:[0,0,-f*.35],w:1};A.shake=Math.max(A.shake,fk*.9)}else{delete an.extra.wing0L;delete an.extra.wing0R}
  const at=(k,fn)=>{if(t>=k&&!I['f'+k]){I['f'+k]=1;fn()}};
  at(.35,()=>VH.Audio.heartbeat());at(1.25,()=>VH.Audio.heartbeat());at(2.05,()=>VH.Audio.heartbeat());
  at(2.2,()=>VH.Audio.unfurl());at(3.0,()=>{VH.Audio.eyes();const p=B.wp('head');VH.FX.flash(p.x,p.y+.5,p.z+2,VH.FX.C.emerald,4,.5)});
  at(3.4,()=>{VH.Audio.reactor();const p=B.wp('chest');VH.FX.flash(p.x,p.y,p.z+3,VH.FX.C.green,9,.7)});
  at(3.6,()=>VH.Audio.flyIn());
  at(5.6,()=>{VH.Audio.arrive();A.shake=2.4;A.slowT=Math.max(A.slowT,.3);VH.FX.screenFlash(.4,.6,'#b8ffe0');VH.FX.dark(.3,1.2);VH.FX.tint(.25,'#0a0020');
    const m=VH.FX.wave({x:0,y:HY,r:1,w:2,span:4,c1:VH.FX.C.white,c2:VH.FX.C.green,size:44,alpha:.9});B.hz.push({R:1,u(dt){this.R+=26*dt;const U2=m.material.uniforms;U2.uR.value=this.R;U2.uTime.value+=dt;U2.uAlpha.value=Math.max(0,1-this.R/42);return this.R<42},kill(){VH.FX.kill(m)}});
    VH.FX.spark(0,HY,VH.FX.C.green,50,20,.6,1);I.titled=1;UI.show('VOID HARBINGER','THE DESTROYER OF GALAXIES','',3.2);VH.Audio.titleHit();
    setTimeout(()=>{if(B&&B.intro){VH.Audio.voice('intro');UI.sub(VH.LINES.intro,3.6)}},450)});
  if(t>=7.6){B.intro=null;document.body.classList.remove('vhIntro');e.entered=true;e.x=0;e.y=HY;B.holder.scale.setScalar(1);B.vel.x=B.vel.y=0;A.bossBar(true,VH.DEF.n);B.gap=1.1;A.LS.set('vhIntroSeen',1);VH.FX.tint(.18,'#0a0020');
    if(I.neb)VH.FX.kill(I.neb);const sk=document.getElementById('vhSkip');if(sk)sk.style.display='none'}}

/* ---------- death: unstable flight → collapse → cracks → reactor overload → disintegration → victory ---------- */
VH.mayDie=(e)=>{if(!B||B.e!==e)return true;if(B.dead)return true;
  if(!B.dying&&(B.ph<3||B.trans||B.intro)){const n=B.trans?B.trans.n:B.ph+1;e.hp=Math.ceil(e.max*(n>=3||B.intro?.35:.7));if(!B.trans&&!B.intro)VH.Phases.start(B,Math.min(3,n));return false}
  if(!B.dying)startDeath();e.hp=Math.max(e.hp,1);return false};
function startDeath(){const e=B.e;B.dying={t:0};e.inv=true;e.hp=1;B.cancelAll(false);B.trans=null;UI.hide();
  VH.Audio.deathStart();setTimeout(()=>{VH.Audio.voice('die');UI.sub(VH.LINES.die,3)},600);A.slowT=Math.max(A.slowT,.7);A.shake=2.2;VH.FX.dark(.6,1);B.an.play('death',{hold:true});B.an.dead=true;B.an.rage=.6;
  document.body.classList.add('vhWin')}
function deathStep(dt){const D=B.dying,e=B.e,U=B.U,t=(D.t+=dt),FX=VH.FX,AU=VH.Audio;const c=B.wp('chest');
  // unstable flight
  if(t<4.6){const j=Math.min(1,t/1.5);B.vel.x=Math.sin(t*7.3)*2.2*j+(Math.random()-.5)*3*j;B.vel.y=-.5*j+Math.sin(t*5.1)*1.4*j;e.x=clamp(e.x+B.vel.x*dt,-9,9);e.y=clamp(e.y+B.vel.y*dt,6.2,10.5);
    B.roll=Math.sin(t*4.4)*.28*j+(Math.random()-.5)*.08*j}
  U.uCrack.value=Math.min(1.25,t*.42);U.uCore.value=t<2.6?(Math.random()<.3?0:1.5+Math.random()*2):Math.min(9,1.5+(t-2.6)*3.6);U.uRage.value=.3+.2*Math.sin(t*12);
  if(t<4.6){D.pop=(D.pop||0)-dt;if(D.pop<=0){D.pop=.16+Math.random()*.2;const bn=['handL','handR','wing1L','wing1R','wing2L','wing2R','tail3','tail5','shinL','shinR','head','shoulderL','shoulderR'][Math.floor(Math.random()*13)],p=B.wp(bn);
    FX.flash(p.x,p.y,p.z+2,Math.random()<.5?FX.C.green:FX.C.purple,3+Math.random()*3,.3);FX.spark(p.x,p.y,FX.C.green,10,9,.4,.6);AU.crackle(p.x);A.shake=Math.max(A.shake,.6)}}
  if(t>=2.6&&!D.ov){D.ov=1;AU.overload(2);D.core=FX.light(FX.C.green,2)}
  if(D.core){const k=clamp((t-2.6)/2,0,1),s=2+k*7+Math.sin(t*40)*k*1.2;D.core.position.set(c.x,c.y,c.z+2.5);D.core.scale.set(s,s,1);D.core.material.opacity=t<4.6?.75:0;
    VH.cam.x=lerp(VH.cam.x,(e.x)*.25*k,dt*3);VH.cam.y=lerp(VH.cam.y,(e.y-2)*.2*k,dt*3);VH.cam.z=lerp(VH.cam.z,-7*k,dt*2.5);A.shake=Math.max(A.shake,k*1.2);
    if(t<4.6&&Math.random()<.35){const a=Math.random()*Math.PI*2,m=FX.beam(Math.random()<.5?FX.C.green:FX.C.white,.5+Math.random()*.4);m.position.set(c.x,c.y,c.z+2);m.rotation.z=a-Math.PI/2;m.scale.y=8+Math.random()*10;m.material.uniforms.uLen.value=10;
      B.hz.push({t:0,u(dt){this.t+=dt;const U2=m.material.uniforms;U2.uTime.value+=dt;U2.uAlpha.value=Math.max(0,1-this.t/.35)*.9;return this.t<.35},kill(){FX.kill(m)}})}
    if(t<4.6)FX.charge(c.x,c.y,c.z+2,FX.C.green,3,9,.4,.5)}
  if(t>=4.6&&!D.boom){D.boom=1;FX.screenFlash(1,1.4,'#f2fff8');AU.finale();A.shake=3.4;A.slowT=Math.max(A.slowT,.9);D.core&&FX.kill(D.core);D.core=null;
    try{A.blast(e.x,e.y,0x39ff9a,true);A.blast(e.x,e.y,0xb04dff,true)}catch(x){}
    for(let i=0;i<4;i++){const m=FX.wave({x:e.x,y:e.y,r:1,w:1.6+i,span:4,c1:FX.C.white,c2:[FX.C.green,FX.C.purple,FX.C.gold,FX.C.emerald][i],size:50,alpha:1});
      B.hz.push({R:1-i*3,u(dt){this.R+=24*dt;const U2=m.material.uniforms;U2.uR.value=Math.max(.1,this.R);U2.uTime.value+=dt;U2.uAlpha.value=Math.max(0,1-this.R/48);return this.R<48},kill(){FX.kill(m)}})}
    // the body comes apart: particles from every bone, fast at first then drifting
    const names=Object.keys(B.an.bones),n=A.LOW()?500:1100;for(let i=0;i<n;i++){const bn=names[Math.floor(Math.random()*names.length)],p=B.wp(bn);const a=Math.random()*Math.PI*2,v=2+Math.random()*16;
      FX.p({x:p.x+(Math.random()-.5)*1.4,y:p.y+(Math.random()-.5)*1.4,z:p.z+1,vx:Math.cos(a)*v,vy:Math.sin(a)*v+2,vz:(Math.random()-.5)*6,c:[FX.C.green,FX.C.purple,FX.C.white,FX.C.emerald][i%4],s:.35+Math.random()*.6,s1:0,life:1.2+Math.random()*1.6,drag:1.4,g:-.6})}
    FX.spark(e.x,e.y,FX.C.white,80,26,.8,1.2)}
  if(D.boom){const k=clamp((t-4.6)/1.5,0,1);U.uDis.value=k;if(k>=1)B.holder.visible=false;VH.cam.x=lerp(VH.cam.x,0,dt*1.5);VH.cam.y=lerp(VH.cam.y,0,dt*1.5);VH.cam.z=lerp(VH.cam.z,0,dt*1.5);
    if(t>5.2&&t<10){D.fw=(D.fw||0)-dt;if(D.fw<=0){D.fw=.38;const x=(Math.random()-.5)*22,y=Math.random()*12-2,col=[FX.C.gold,FX.C.green,FX.C.purple,FX.C.white][Math.floor(Math.random()*4)];
      FX.spark(x,y,col,26,11,.45,1.1);FX.flash(x,y,1,col,4,.35)}}}
  if(t>=5.2&&!D.w1){D.w1=1;VH.FX.dark(0,.6);VH.FX.tint(0);UI.show('VOID HARBINGER\nHAS FALLEN','LEVEL 100 COMPLETED','win',9,'THE GALAXY IS SAVED');AU.victory()}
  if(t>=6.6&&!D.w2){D.w2=1;AU.gong()}
  if(t>=8.6&&!B.dead){B.dead=true;e.inv=false;e.hp=0;e.entered=true;post={t:0};setTimeout(()=>document.body.classList.remove('vhWin'),6000)}}

/* ---------- per-frame boss logic (called from bossAI) ---------- */
VH.update=(e,dt)=>{if(!B||B.e!==e){e.y=60;return}
  B.time+=dt;
  if(!B.model){e.y=60;return}
  const U=B.U,an=B.an,tt=an.T;
  // baseline glow; attacks raise these for their own moments
  U.uTime.value+=dt;const relax=k=>{U[k].value=Math.max(0,U[k].value-dt*2.2)};relax('uWing');relax('uHand');relax('uTail');
  if(!B.intro){U.uCore.value=Math.max(.55+.25*Math.sin(tt*2.2)+(B.ph>=3?.5:0),U.uCore.value-dt*2.5);U.uWing.value=Math.max(U.uWing.value,.18+.12*Math.sin(tt*1.25))}
  U.uFlash.value=Math.max(0,U.uFlash.value-dt*6);
  if(B.intro)introStep(dt);
  else if(B.dying)deathStep(dt);
  else{B.spd=VH.Phases.DEF[B.ph].spd;
    if(!VH.Phases.update(B,dt))VH.AI.update(B,dt);else{VH.AI.track(B,dt);VH.AI.move(B,dt)}
    // damage reaction, vulnerable window, power-up drops
    const d=B.lastHp-e.hp;if(d>0){if(B.vuln>0)e.hp-=d*.5;U.uFlash.value=Math.min(.9,U.uFlash.value+.3);if(B.time-B.lastFl>.14){an.hit(Math.min(1.3,.22+d/(e.max*.004)));B.lastFl=B.time}if(d>e.max*.025)VH.Audio.hurtBig()}
    B.vuln=Math.max(0,B.vuln-dt);
    let dropped=0;while(e.hp/e.max<B.nd&&B.nd>.05){B.nd-=.12;if(!A.dropPU(e.x+(Math.random()-.5)*5,e.y-3))A.dropItem(e.x,e.y-3,'coin');dropped++}
    if((B.pdT-=dt)<=0){B.pdT=30;A.dropPU((Math.random()-.5)*20,A.YT+2)}
    const lv=A.players.reduce((a,p)=>a+(p.lives||0),0);if(B.lv!=null&&lv<B.lv&&B.time-(B.tauntT||-99)>14){B.tauntT=B.time;const k=Math.random()<.5?'taunt0':'taunt1';setTimeout(()=>{if(B&&!B.dying&&VH.Audio.voice(k))UI.sub(k==='taunt0'?'Pathetic.':'You only delay the inevitable.',2.6)},500)}B.lv=lv;
    VH.Phases.check(B)}
  B.lastHp=e.hp;
  {if(A.bossHP)A.bossHP(e)}
  // body: position, banking, bob in time with the wings
  if(!B.intro){const vx=B.vel.x;B.holder.position.set(e.x,e.y-CH.y+Math.sin(tt*1.25+Math.PI)*.2,-CH.z);
    const p=B.target(),look=p?clamp((p.x-e.x)*.012,-.18,.18):0;
    B.holder.rotation.set(.05+clamp(-B.vel.y*.012,-.12,.12),clamp(vx*.018,-.22,.22)+look,clamp(-vx*.022,-.28,.28)+(B.roll||0))}
  const p=B.target();if(p&&!an.dead){an.look.x=clamp((p.x-e.x)*.04,-.55,.55);an.look.y=clamp(.12+(e.y-p.y)*.012,-.15,.42)}else{an.look.x*=.9;an.look.y*=.9}
  an.rage=B.dying?an.rage:Math.max(an.rage*.98,B.ph>=3?.45:0);an.breath=B.vuln>0?3:1;
  an.update(dt,{});B.holder.updateMatrixWorld(true);B.pos.copy(B.wp('chest'));
  // running attacks (they read bone positions, so after the pose)
  for(let i=B.acts.length-1;i>=0;i--){const a=B.acts[i];if(a.update(dt))B.acts.splice(i,1)}
  for(let i=B.hz.length-1;i>=0;i--){const h=B.hz[i];if(!h.u(dt)){h.kill&&h.kill();B.hz.splice(i,1)}}};

/* ---------- every frame of play (also after the kill, so the last particles finish) ---------- */
VH.frame=(dt)=>{uiStep(dt);if(!A)return;if(B||post)VH.FX.update(dt,0);
  if(B&&(!A.boss||A.boss!==B.e)&&!B.dead){VH.reset();return}
  if(post){post.t+=dt;if(B){for(let i=B.hz.length-1;i>=0;i--){const h=B.hz[i];if(!h.u(dt)){h.kill&&h.kill();B.hz.splice(i,1)}}}
    VH.cam.x*=.9;VH.cam.y*=.9;VH.cam.z*=.9;if(post.t>9){post=null;VH.reset()}}};

VH.reset=()=>{if(B){B.acts.forEach(a=>a.cancel&&a.cancel());B.hz.forEach(h=>h.kill&&h.kill());if(B.holder&&B.holder.parent)B.holder.parent.remove(B.holder);if(B.mesh)B.mesh.material.dispose();if(B.intro&&B.intro.neb)VH.FX.kill(B.intro.neb)}
  B=null;post=null;VH.cam.x=VH.cam.y=VH.cam.z=0;try{VH.FX.reset()}catch(e){}if(ui){UI.hide();const sk=document.getElementById('vhSkip');if(sk)sk.style.display='none'}document.body.classList.remove('vhWin','vhIntro')};
VH.debug=()=>B;
})(window.VH=window.VH||{});
