/* THE FROST SOVEREIGN · AI and phases. Calm, dominant, calculated: slow measured flight, long pauses
   between moves, freezing introduced one step at a time.
   I  Frost Guardian  100–70 %  breath, shard storm, slow combinations
   II Ice Destroyer    70–35 %  blizzard wingstorm, frostbite prison, faster and denser
   III Absolute Zero   35–0 %   wings fully open, faster, Absolute Zero */
(function(NB){
'use strict';
const WD=NB.WD=NB.WD||{},U=NB.U,{clamp}=U;
WD.phases={1:{n:'FROST GUARDIAN',pool:{breath:1,shards:1},gap:2.0,spd:1},
           2:{n:'ICE DESTROYER',pool:{blizzard:1,prison:1,breath:.5,shards:.55},gap:1.6,spd:1.06,cdK:.9},
           3:{n:'ABSOLUTE ZERO',pool:{blizzard:.9,prison:.8,breath:.8,shards:.8},gap:1.25,spd:1.14,cdK:.8}};
WD.ai={
  move(B,dt){const p=B.tgt,t=B.an.T;let tx,ty,k=1.25;
    if(B.home){tx=B.home.x;ty=B.home.y;k=1.6}else{tx=clamp((p?p.x*.4:0)+Math.sin(t*.29)*3.5,-7,7);ty=B.hy+Math.sin(t*.47)*.5}
    NB.spring(B,tx,ty,k,dt)},
  pose(B,dt){const an=B.an;an.fly=B.ph>=3?1.25:1;B.bob=-Math.sin(an.flap||0)*.35;NB.lookAt(B);NB.place(B,dt);an.rage=Math.max(an.rage*.98,B.ph>=3?.35:0)},
  combo(B,k,o){if(B.ph>=2&&k==='prison'&&Math.random()<.5)B.queue={k:'shards'};if(B.ph>=3&&k==='blizzard'&&Math.random()<.5)B.queue={k:'breath'}},
  weight(B,k,w){return w}};
})(window.NB=window.NB||{});
