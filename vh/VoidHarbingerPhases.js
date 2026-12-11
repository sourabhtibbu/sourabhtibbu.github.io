/* VOID HARBINGER · phases.
   I  Ancient Warlord   100–70 %  Wingstorm, Predator's Wrath, Tail Strike
   II Galaxy Devourer    70–35 %  Execution Beam, Gravitational Prison, Phantom Legion
   III Eclipse God       35–0 %   rage, Eclipse Apocalypse, combined attacks
   A phase can't be skipped: one huge hit stops at the threshold and the transition plays. */
(function(VH){
'use strict';
const PH=VH.Phases={};
PH.DEF={1:{n:'ANCIENT WARLORD',pool:{wingstorm:1,predator:1,tail:1},gap:1.5,spd:1},
        2:{n:'GALAXY DEVOURER',pool:{beam:1,gravity:1,phantom:1,wingstorm:.3,predator:.35,tail:.3},gap:1.25,spd:1.08},
        3:{n:'ECLIPSE GOD',pool:{beam:.9,gravity:.9,phantom:.7,wingstorm:.8,predator:.9,tail:.8},gap:.85,spd:1.2}};
PH.TH={2:.70,3:.35};
PH.check=(B)=>{const e=B.e;if(B.trans||B.dying)return;
  for(const n of [2,3]){if(B.ph<n&&e.hp<=e.max*PH.TH[n]){e.hp=Math.max(e.hp,Math.ceil(e.max*PH.TH[n]));PH.start(B,n);return}}};
PH.start=(B,n)=>{const A=B.A,FX=VH.FX,AU=VH.Audio;B.cancelAll(true);B.trans={n,t:0,dur:n===3?3.4:2.8};B.e.inv=true;
  B.an.play('roar',{speed:.9});AU.phase(n);A.shake=Math.max(A.shake,2.2);A.slowT=Math.max(A.slowT,.45);FX.screenFlash(.45,.7,n===3?'#c86bff':'#9fffd0');
  const c=B.wp('chest');for(let i=0;i<3;i++){const m=FX.wave({x:c.x,y:c.y,r:1,w:1.4+i*.6,span:4,c1:FX.C.white,c2:i%2?FX.C.purple:FX.C.green,size:40,alpha:.9});
    B.hz.push({R:1+i*-2,u(dt){this.R+=24*dt;const U=m.material.uniforms;U.uR.value=Math.max(.1,this.R);U.uTime.value+=dt;U.uAlpha.value=Math.max(0,1-this.R/38)*.9;return this.R<38},kill(){FX.kill(m)}})}
  FX.spark(c.x,c.y,n===3?FX.C.purple:FX.C.green,50,18,.6,1);
  VH.UI.show(n===2?'PHASE II':'PHASE III',PH.DEF[n].n,n===3?'warn':'',2.6);
  setTimeout(()=>{if(B.alive()){AU.voice(n===2?'phase2':'phase3');VH.UI.sub(n===2?'You think this is power? I have devoured suns.':'Witness the eclipse... of everything.',3.4)}},500)};
PH.update=(B,dt)=>{const tr=B.trans;if(!tr)return false;tr.t+=dt;const U=B.U,k=Math.min(1,tr.t/tr.dur);
  U.uCore.value=3*Math.sin(k*Math.PI)+(tr.n===3?.6:0);U.uWing.value=2*Math.sin(k*Math.PI);
  if(tr.n===3){U.uRage.value=Math.min(.4,k);B.an.rage=Math.min(1,k*1.4);VH.FX.dark(.4,1);VH.FX.tint(.35*k,'#1a0035')}
  else VH.FX.dark(.25+.1*k,1);
  if(tr.t>=tr.dur){B.ph=tr.n;B.e.phase=tr.n;B.e.inv=false;B.trans=null;B.gap=tr.n===3?.4:.9;if(tr.n===3){B.force='eclipse';B.rage=1}return false}
  return true};
})(window.VH=window.VH||{});
