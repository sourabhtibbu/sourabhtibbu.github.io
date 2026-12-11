/* THE CELESTIAL OVERLORD · AI and phases. Calm, superior and patient: it hovers high and still, drifts
   slowly to keep the ship in its sight line, and pressures with control (beams, chains) rather than speed.
   I   Golden Warlord      100–70 %  solar beam, titan fist, tail crescent, the aegis
   II  Celestial Destroyer  70–35 %  celestial chains, the beam splits, two crescents, faster cadence
   III Divine Overlord      35–0 %   double punches, faster beams, four chains, Divine Ascension */
(function(NB){
'use strict';
const GA=NB.GA=NB.GA||{},{clamp}=NB.U;
GA.phases={1:{n:'GOLDEN WARLORD',pool:{solar:1,fist:1,tail:.9,aegis:.5},gap:1.25,spd:1.0},
           2:{n:'CELESTIAL DESTROYER',pool:{solar:1,fist:.8,tail:.9,aegis:.6,chains:1.1},gap:1.0,spd:1.1,cdK:.85},
           3:{n:'DIVINE OVERLORD',pool:{solar:1,fist:1,tail:.9,aegis:.5,chains:1},gap:.75,spd:1.2,cdK:.7}};
GA.ai={
  move(B,dt){const p=B.tgt,t=B.an.T;let tx,ty,k=1.6;
    if(B.home){tx=B.home.x;ty=B.home.y;k=2.2}else{tx=clamp((p?p.x*.45:0)+Math.sin(t*.23)*3,-8,8);ty=B.hy+Math.sin(t*.5)*.6}
    NB.spring(B,tx,ty,k,dt);
    if(B.lunge){const L=B.lunge;if(L.T==null)L.T=L.t;const k=Math.min(dt,L.t)/L.T;B.e.x=clamp(B.e.x+L.x*k,-12,12);B.e.y+=L.y*k;L.t-=dt;if(L.t<=0)B.lunge=null}},
  pose(B,dt){NB.lookAt(B);B.pitch=.04;NB.place(B,dt);B.an.rage=Math.max(B.an.rage*.98,B.ph>=3?.45:0);
    B.U.uEmi.value=Math.max(B.U.uEmi.value-dt,1+.2*Math.sin(B.an.T*2)+(B.ph>=3?.5:0));if(Math.random()<.25){const f=B.wp('fins');GA.fx.dust(f.x,f.y,1)}},
  combo(B,k,o){if(k==='fist'&&B.ph>=2&&Math.random()<.45)B.queue={k:'tail'};else if(k==='chains'&&B.ph>=2&&Math.random()<.55)B.queue={k:'solar'};else if(k==='tail'&&B.ph>=3&&Math.random()<.35)B.queue={k:'fist'}},
  weight(B,k,w){if(k==='aegis'&&B.e.hp/B.e.max>.95)return 0;return w}};
})(window.NB=window.NB||{});
