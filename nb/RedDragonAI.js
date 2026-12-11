/* THE INFERNO TYRANT · AI and phases. Violent and arrogant: it stays on top of the pilot, sweeps often,
   covers more of the field and barely pauses between attacks.
   I  Flame Beast        100–70 %  inferno breath, dragonfire barrage
   II Hellfire Destroyer  70–35 %  hellfire wingstorm, magma eruption, faster combinations
   III Apocalyptic Dragon 35–0 %   full rage, shorter recovery, Apocalyptic Inferno */
(function(NB){
'use strict';
const RD=NB.RD=NB.RD||{},{clamp}=NB.U;
RD.phases={1:{n:'FLAME BEAST',pool:{inferno:1,barrage:1.1},gap:1.35,spd:1.05},
           2:{n:'HELLFIRE DESTROYER',pool:{hellfire:1,magma:1,inferno:.6,barrage:.6},gap:1.0,spd:1.12,cdK:.85},
           3:{n:'APOCALYPTIC DRAGON',pool:{hellfire:.9,magma:.9,inferno:.9,barrage:.8},gap:.7,spd:1.2,cdK:.7}};
RD.ai={
  move(B,dt){const p=B.tgt,t=B.an.T;let tx,ty,k=1.8;
    if(B.home){tx=B.home.x;ty=B.home.y;k=1.9}else{tx=clamp((p?p.x*.62:0)+Math.sin(t*.55)*3,-9,9);ty=B.hy+Math.sin(t*.8)*.7-(B.ph>=3?.4:0)}
    NB.spring(B,tx,ty,k,dt)},
  pose(B,dt){const an=B.an;an.fly=B.ph>=3?1.3:1.08;B.bob=-Math.sin(an.flap||0)*.42;NB.lookAt(B);NB.place(B,dt);an.rage=Math.max(an.rage*.98,B.ph>=3?.6:B.ph>=2?.2:0);
    const c=B.wp('chest');if(Math.random()<.35)RD.fx.ember(c.x,c.y-1,1,4);B.U.uEmi.value=Math.max(B.U.uEmi.value-dt,1+(B.ph>=3?.8:B.ph>=2?.35:0))},
  combo(B,k,o){if(k==='barrage'&&Math.random()<(B.ph>=2?.6:.35))B.queue={k:'inferno'};else if(B.ph>=3&&k==='magma'&&Math.random()<.6)B.queue={k:'barrage'};else if(B.ph>=2&&k==='hellfire'&&Math.random()<.4)B.queue={k:'barrage'}},
  weight(B,k,w){return w}};
})(window.NB=window.NB||{});
