/* THE VOID PREDATOR · AI and phases. Ruthless and unpredictable: it never stays put, re-positions with
   sudden dashes and blinks, tracks the pilot closely and strings attacks together without warning.
   I  Alien Hunter      100–70 %  shadow blink, rift claws — the first teleporting boss
   II Void Stalker       70–35 %  psychic pulse, abyssal tendrils, phantom hunt, more teleports
   III Perfect Predator  35–0 %   rage, faster blinks, multi-direction attacks, Void Predator Unleashed */
(function(NB){
'use strict';
const PA=NB.PA=NB.PA||{},{clamp}=NB.U;
PA.phases={1:{n:'ALIEN HUNTER',pool:{blink:1.1,rift:1},gap:1.15,spd:1.08},
           2:{n:'VOID STALKER',pool:{pulse:1,tendrils:1,hunt:.8,blink:.7,rift:.6},gap:.95,spd:1.14,cdK:.85},
           3:{n:'PERFECT PREDATOR',pool:{pulse:.8,tendrils:1,hunt:.6,blink:1,rift:.9},gap:.65,spd:1.24,cdK:.7}};
PA.ai={
  move(B,dt){if(B.lock)return;const p=B.tgt,t=B.an.T;B.dashT=(B.dashT==null?2.5:B.dashT)-dt;
    if(B.dashT<=0&&!B.acts.length&&B.e.entered){B.dashT=(B.ph>=3?1.6:B.ph>=2?2.3:3.2)+Math.random();B.dest={x:clamp((p?p.x:0)+(Math.random()-.5)*16,-10,10),y:B.hy+(Math.random()-.5)*2.4};
      if(B.ph>=2&&Math.random()<.45){PA.vanish(B);const d=B.dest;setTimeout(()=>{if(NB.debug()===B&&!B.dying&&!B.acts.length){PA.appear(B,d.x,d.y);B.lock=false}else if(NB.debug()===B){B.lock=false;if(!B.holder.visible)PA.appear(B,d.x,d.y)}},280);return}}
    let tx,ty,k=2.4;if(B.home){tx=B.home.x;ty=B.home.y}else if(B.dest){tx=B.dest.x;ty=B.dest.y;k=3.2}else{tx=clamp((p?p.x*.55:0),-9,9);ty=B.hy}
    NB.spring(B,tx,ty+Math.sin(t*1.1)*.35,k,dt)},
  pose(B,dt){NB.lookAt(B);B.pitch=.06;NB.place(B,dt);B.an.rage=Math.max(B.an.rage*.98,B.ph>=3?.6:0);if(B.holder.visible)PA.fx.legGlow(B);
    B.U.uEmi.value=Math.max(B.U.uEmi.value-dt,1+.25*Math.sin(B.an.T*3)+(B.ph>=3?.6:0))},
  combo(B,k,o){if(k==='blink'&&B.ph>=2&&Math.random()<.5)B.queue={k:'rift'};else if(k==='tendrils'&&B.ph>=3&&Math.random()<.5)B.queue={k:'blink'};else if(k==='rift'&&B.ph>=3&&Math.random()<.4)B.queue={k:'blink'}},
  weight(B,k,w){return w}};
})(window.NB=window.NB||{});
