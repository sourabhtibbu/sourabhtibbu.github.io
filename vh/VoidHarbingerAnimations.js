/* VOID HARBINGER · animation: a procedural rig driver for the skinned model.
   Bind pose has no rotation, so a bone's rotation is an offset from rest. Poses are written for the
   boss's left side (screen right); '*' keys mirror to the right side (X kept, Y and Z negated). */
(function(VH){
'use strict';
const T=THREE,AN=VH.Anim={};
const SIDED=['shoulder','upperarm','forearm','hand','claw','wing0','wing1','wing2','wingE','thigh','shin','foot','toe','tendril0','tendril1','tendrilE'];
function P(o){const r={};for(const k in o){const v=o[k];if(k.endsWith('*')){const b=k.slice(0,-1);r[b+'L']=v;r[b+'R']=[v[0],-v[1],-v[2]]}else r[k]=v}return r}
const ss=x=>x*x*(3-2*x),eo=x=>1-Math.pow(1-x,3);

/* ---------- poses ---------- */
const PO={
  folded:P({'wing0*':[0,.95,-.55],'wing1*':[0,.7,-.55],'wing2*':[0,.4,-.3],'upperarm*':[-.55,0,-.35],'forearm*':[-1.15,0,-.45],head:[.45,0,0],neck:[.2,0,0],chest:[.25,0,0],'thigh*':[-.5,0,0],'shin*':[.9,0,0],tail0:[-.3,0,0],tail1:[-.2,0,0]}),
  roar:P({head:[-.55,0,0],neck:[-.2,0,0],chest:[-.28,0,0],spine:[-.1,0,0],'upperarm*':[-.25,0,1.15],'forearm*':[-.2,0,.55],'wing0*':[0,-.35,.42],'wing1*':[0,-.2,.32],'wing2*':[0,-.12,.2],tail0:[-.35,0,0],tail2:[.3,0,0]}),
  spread:P({'wing0*':[0,-.42,.5],'wing1*':[0,-.25,.38],'wing2*':[0,-.15,.25],'upperarm*':[-.25,0,1.55],'forearm*':[-.1,0,.45],head:[-.22,0,0],chest:[-.16,0,0],'thigh*':[0,0,.18]}),
  wingBack:P({'wing0*':[0,.62,.52],'wing1*':[0,.32,.38],'wing2*':[0,.22,.22],chest:[.12,0,0],spine:[.08,0,0],head:[.25,0,0],'upperarm*':[-.25,0,.32],'forearm*':[-.35,0,.35]}),
  wingFwd:P({'wing0*':[0,-.6,-.38],'wing1*':[0,-.38,-.32],'wing2*':[0,-.3,-.26],chest:[-.12,0,0],head:[-.05,0,0],'upperarm*':[-.45,0,.85],'forearm*':[-.2,0,.3]}),
  handsChest:P({'upperarm*':[-.5,0,.22],'forearm*':[-.55,0,-1.5],'shoulder*':[0,0,-.05],chest:[.12,0,0],head:[.3,0,0],'wing0*':[0,.25,.15]}),
  leanBack:P({'upperarm*':[-.45,0,.3],'forearm*':[-.5,0,-1.35],spine:[-.26,0,0],chest:[-.22,0,0],head:[.05,0,0],'wing0*':[0,-.25,.35],'wing1*':[0,-.15,.25]}),
  handsUp:P({'upperarm*':[-.35,0,2.45],'forearm*':[-.2,0,-.65],'shoulder*':[0,0,.25],head:[-.42,0,0],chest:[-.18,0,0],'wing0*':[0,-.2,.28],'wing1*':[0,-.12,.2]}),
  handsThrow:P({'upperarm*':[-1.25,0,.85],'forearm*':[-.45,0,.1],head:[.32,0,0],chest:[.22,0,0],spine:[.12,0,0],'wing0*':[0,-.45,-.2]}),
  clawWind:{...P({'wing0*':[0,.15,.05]}),upperarmL:[.75,0,2.05],forearmL:[0,0,1.05],shoulderL:[0,0,.3],spine:[0,.38,0],chest:[0,.22,0],hips:[0,.12,0],head:[.12,-.55,0],neck:[0,-.25,0],wing0L:[0,.55,.2],tail0:[0,0,-.4],upperarmR:[-.2,0,-.45],forearmR:[-.4,0,-.2]},
  clawSwipe:{upperarmL:[-1.0,0,-.7],forearmL:[-.35,0,-.45],shoulderL:[0,0,-.2],spine:[0,-.4,0],chest:[0,-.25,.05],hips:[0,-.12,0],head:[.18,.32,0],neck:[0,.15,0],wing0L:[0,-.35,-.25],wing0R:[0,-.25,.25],tail0:[0,0,.6],tail1:[0,0,.3],upperarmR:[-.1,0,-.7]},
  tailWind:{spine:[0,.36,0],hips:[0,.26,0],chest:[0,.12,0],head:[.18,-.5,0],neck:[0,-.2,0],tail0:[.55,0,1.0],tail1:[.45,0,.55],tail2:[.38,0,.32],tail3:[.32,0,.22],tail4:[.3,0,.16],tail5:[.22,0,.1],'wing0L':[0,.3,.1],'wing0R':[0,-.3,.2],upperarmL:[-.2,0,.6],upperarmR:[-.3,0,-.3]},
  tailSwing:{spine:[0,-.3,0],hips:[0,-.24,0],chest:[0,-.12,0],head:[.18,.3,0],tail0:[-.25,0,-1.35],tail1:[-.12,0,-.65],tail2:[0,0,-.42],tail3:[0,0,-.32],tail4:[0,0,-.3],tail5:[0,0,-.22],wing0L:[0,-.25,.2],wing0R:[0,.25,-.1],upperarmL:[-.2,0,.2],upperarmR:[-.2,0,-.9]},
  eclipse:P({'wing0*':[0,-.52,.58],'wing1*':[0,-.32,.45],'wing2*':[0,-.2,.32],'upperarm*':[-.3,0,1.95],'forearm*':[0,0,.55],head:[-.42,0,0],chest:[-.3,0,0],spine:[-.15,0,0],tail0:[-.45,0,0],tail1:[-.2,0,0],'thigh*':[0,0,.28],'shin*':[.2,0,0]}),
  gather:P({'upperarm*':[-.95,0,-.5],'forearm*':[-1.6,0,-.75],'wing0*':[0,-.95,-.25],'wing1*':[0,-.6,-.05],'wing2*':[0,-.3,0],head:[.45,0,0],chest:[.38,0,0],spine:[.22,0,0],'thigh*':[-.65,0,0],'shin*':[1.05,0,0],tail0:[-.5,0,0],tail1:[-.3,0,0]}),
  release:P({'wing0*':[0,-.6,.75],'wing1*':[0,-.38,.55],'wing2*':[0,-.25,.4],'upperarm*':[-.2,0,2.25],'forearm*':[0,0,.75],head:[-.6,0,0],neck:[-.2,0,0],chest:[-.42,0,0],spine:[-.2,0,0],'thigh*':[.15,0,.35],tail0:[-.3,0,0]}),
  exhausted:P({head:[.5,0,0],neck:[.2,0,0],chest:[.28,0,0],spine:[.12,0,0],'upperarm*':[.05,0,.06],'forearm*':[-.1,0,0],'wing0*':[0,.38,-.42],'wing1*':[0,.25,-.3],tail0:[-.4,0,0]}),
  collapse:P({'wing0*':[0,.62,-.95],'wing1*':[0,.45,-.65],'wing2*':[0,.3,-.4],'upperarm*':[.12,0,.04],'forearm*':[0,0,0],head:[.75,0,0],neck:[.3,0,0],chest:[.32,0,0],spine:[.25,0,0],tail0:[-.55,0,0],tail1:[-.3,0,0],'thigh*':[-.2,0,0],'shin*':[.45,0,0]}),
  overload:P({head:[-.7,0,0],neck:[-.25,0,0],chest:[-.45,0,0],spine:[-.2,0,0],'upperarm*':[-.15,0,1.45],'forearm*':[0,0,.6],'wing0*':[0,-.45,.62],'wing1*':[0,-.3,.5],'wing2*':[0,-.2,.35],tail0:[-.4,0,0],tail2:[.3,0,0]}),
  phantomCast:P({'upperarm*':[-.2,0,1.55],'forearm*':[0,0,.42],'wing0*':[0,-.35,.3],'wing1*':[0,-.2,.22],head:[-.25,0,0],chest:[-.15,0,0]}),
};
const SC={clawOut:{handL:1.45},clawOutR:{handR:1.45},handsOpen:{handL:1.15,handR:1.15}};
AN.poses=PO;AN.P=P;

/* ---------- clips: keyframes of poses (time in seconds) ---------- */
const CL={
  intro:{d:7.6,k:[[0,'folded'],[2.2,'folded'],[3.4,'roar'],[3.9,'spread'],[5.5,'spread'],[5.8,'roar'],[7.0,'roar'],[7.6,null]]},
  wingstorm:{d:2.3,k:[[0,null],[.85,'wingBack'],[1.1,'wingBack'],[1.25,'wingFwd'],[1.48,'wingBack',.55],[1.64,'wingFwd'],[1.95,'wingFwd',.5],[2.3,null]]},
  wingstorm3:{d:2.75,k:[[0,null],[.85,'wingBack'],[1.1,'wingBack'],[1.25,'wingFwd'],[1.48,'wingBack',.55],[1.64,'wingFwd'],[1.86,'wingBack',.55],[2.02,'wingFwd'],[2.35,'wingFwd',.5],[2.75,null]]},
  beam:{d:4.7,k:[[0,null],[.7,'handsChest'],[1.5,'handsChest'],[1.85,'leanBack'],[3.9,'leanBack',.7],[4.7,null]]},
  gravity:{d:2.6,k:[[0,null],[.75,'handsUp'],[1.3,'handsUp'],[1.5,'handsThrow'],[1.9,'handsThrow'],[2.6,null]],sc:[[0,null],[.6,'handsOpen'],[1.9,'handsOpen'],[2.4,null]]},
  predator:{d:2.25,k:[[0,null],[.8,'clawWind'],[.9,'clawWind'],[1.12,'clawSwipe'],[1.45,'clawSwipe',.8],[2.25,null]],sc:[[0,null],[.6,'clawOut'],[1.5,'clawOut'],[2.1,null]]},
  phantom:{d:2.0,k:[[0,null],[.8,'phantomCast'],[1.6,'phantomCast'],[2.0,null]],sc:[[0,null],[.6,'handsOpen'],[1.7,'handsOpen'],[2.0,null]]},
  tail:{d:2.3,k:[[0,null],[.85,'tailWind'],[.92,'tailWind'],[1.16,'tailSwing'],[1.5,'tailSwing',.7],[2.3,null]]},
  roar:{d:1.9,k:[[0,null],[.35,'roar'],[1.5,'roar'],[1.9,null]],sc:[[0,null],[.3,'handsOpen'],[1.5,'handsOpen'],[1.9,null]]},
  eclipse:{d:12.6,k:[[0,null],[1.2,'eclipse'],[7.6,'eclipse'],[8.4,'gather'],[10.0,'gather'],[10.18,'release'],[11.0,'release'],[12.6,'exhausted']]},
  exhausted:{d:3.4,k:[[0,'exhausted'],[2.8,'exhausted'],[3.4,null]]},
  death:{d:9,k:[[0,null],[.6,'collapse'],[2.6,'collapse'],[3.3,'overload'],[9,'overload']]},
};
AN.clips=CL;

function samplePose(keys,t,mirror){ // keys: [[time,poseName|null,weight?],...]
  let i=0;while(i<keys.length-1&&keys[i+1][0]<=t)i++;
  const a=keys[i],b=keys[Math.min(i+1,keys.length-1)],u=b[0]>a[0]?ss(Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0])))):1;
  const pa=a[1]?PO[a[1]]||SC[a[1]]:null,pb=b[1]?PO[b[1]]||SC[b[1]]:null,wa=a[2]==null?1:a[2],wb=b[2]==null?1:b[2];return {pa,pb,u,wa,wb}}

/* ---------- controller ---------- */
AN.create=(model)=>{const bones={};model.traverse(o=>{if(o.isBone)bones[o.name]=o});
  const names=Object.keys(bones),acc={},scl={};names.forEach(n=>{acc[n]=[0,0,0];scl[n]=1});
  const C={bones,model,clip:null,ct:0,cw:0,speed:1,mirror:false,over:{},overW:0,flinch:0,flinchV:0,rage:0,breath:1,idleW:1,look:{x:0,y:0},T:0,dead:false,extra:{},hold:false};
  const sideOf=n=>n.endsWith('L')&&SIDED.includes(n.slice(0,-1))?'L':n.endsWith('R')&&SIDED.includes(n.slice(0,-1))?'R':null;
  function add(n,v,w,mir){if(mir){const s=sideOf(n);if(s)n=n.slice(0,-1)+(s==='L'?'R':'L');const a=acc[n];if(!a)return;a[0]+=v[0]*w;a[1]-=v[1]*w;a[2]-=v[2]*w;return}
    const a=acc[n];if(!a)return;a[0]+=v[0]*w;a[1]+=v[1]*w;a[2]+=v[2]*w}
  function addPose(p,w,mir){if(!p||w<=0)return;for(const k in p)add(k,p[k],w,mir)}
  function addScale(p,w,mir){if(!p||w<=0)return;for(let k in p){if(mir){const s=sideOf(k);if(s)k=k.slice(0,-1)+(s==='L'?'R':'L')}if(scl[k]!=null)scl[k]*=1+(p[k]-1)*w}}
  C.play=(name,o={})=>{C.clip=CL[name];C.clipName=name;C.ct=o.t||0;C.speed=o.speed||1;C.mirror=!!o.mirror;C.hold=!!o.hold;C.cw=o.snap?1:C.cw};
  C.stop=()=>{C.clip=null;C.clipName=null};
  C.playing=n=>C.clipName===n;
  C.hit=(k=1)=>{C.flinchV+=k*7};
  C.update=(dt,ctx)=>{C.T+=dt*(1+C.rage*.25);const t=C.T;for(const n of names){acc[n][0]=acc[n][1]=acc[n][2]=0;scl[n]=1}
    // clip
    let w=0;if(C.clip){C.ct+=dt*C.speed;if(C.ct>=C.clip.d){if(C.hold)C.ct=C.clip.d;else C.stop()}}
    C.cw+=((C.clip?1:0)-C.cw)*Math.min(1,dt*(C.clip?9:5));w=C.cw;
    if(C.clip){const s=samplePose(C.clip.k,C.ct);addPose(s.pa,(1-s.u)*s.wa*w,C.mirror);addPose(s.pb,s.u*s.wb*w,C.mirror);
      if(C.clip.sc){const q=samplePose(C.clip.sc,C.ct);addScale(q.pa,(1-q.u),C.mirror);addScale(q.pb,q.u,C.mirror)}}
    // idle life (breathing, wings, tail, tendrils, dangling legs), quieter while a clip drives the body
    const iw=C.idleW*(1-.55*w),br=C.breath;
    const bth=Math.sin(t*1.5);add('chest',[bth*.035*br,0,0],iw);add('spine',[Math.sin(t*1.5+.4)*.02*br,0,0],iw);add('neck',[Math.sin(t*1.5+.8)*.02*br,0,0],iw);
    const fl=Math.sin(t*1.25);add('wing0L',[0,Math.sin(t*.7)*.03,fl*.08],iw);add('wing0R',[0,-Math.sin(t*.7)*.03,-fl*.08],iw);
    add('wing1L',[0,0,Math.sin(t*1.25-.5)*.1],iw);add('wing1R',[0,0,-Math.sin(t*1.25-.5)*.1],iw);add('wing2L',[0,0,Math.sin(t*1.25-1)*.11],iw);add('wing2R',[0,0,-Math.sin(t*1.25-1)*.11],iw);
    for(let i=0;i<6;i++){const k=(i+1)/3;add('tail'+i,[Math.sin(t*1.3-i*.45)*.045,Math.sin(t*1.0-i*.6)*.09,Math.sin(t*.8-i*.5)*.05*k],iw)}
    ['L','R'].forEach((s,j)=>{const sg=j?-1:1;add('tendril0'+s,[0,0,sg*Math.sin(t*1.4+j)*.08],iw);add('tendril1'+s,[Math.sin(t*1.1+j)*.06,0,sg*Math.sin(t*1.4-.6+j)*.13],iw);
      add('upperarm'+s,[0,0,sg*(.08+Math.sin(t*1.1+j)*.03)],iw);add('forearm'+s,[-.14+Math.sin(t*1.3+j)*.04,0,0],iw);
      add('thigh'+s,[-.1+Math.sin(t*1.5+j*.7)*.045,0,sg*.04],iw);add('shin'+s,[.18+Math.sin(t*1.5-.5+j*.7)*.05,0,0],iw);add('foot'+s,[.1+Math.sin(t*1.5-1+j)*.05,0,0],iw)});
    // head tracking (kept even during most clips)
    const lk=C.look,hw=C.dead?0:.85;add('head',[lk.y*hw,lk.x*hw,0],1);add('neck',[lk.y*.35*hw,lk.x*.4*hw,0],1);
    // extra overrides from attacks (aiming an arm, etc.)
    for(const k in C.extra){const e=C.extra[k];add(k,e.v,e.w)}
    // hit flinch (spring), rage tremble
    C.flinchV-=C.flinch*120*dt;C.flinchV*=Math.exp(-dt*9);C.flinch+=C.flinchV*dt;const f=C.flinch;
    if(Math.abs(f)>1e-3){add('chest',[f*.22,0,0],1);add('head',[f*.35,0,0],1);add('wing0L',[0,f*.2,-f*.2],1);add('wing0R',[0,-f*.2,f*.2],1);add('spine',[f*.1,0,0],1)}
    if(C.rage>0){const r=C.rage*.022;for(const n of ['head','chest','upperarmL','upperarmR','wing0L','wing0R','tail2'])add(n,[(Math.random()-.5)*r,(Math.random()-.5)*r,(Math.random()-.5)*r],1)}
    for(const n of names){const b=bones[n],a=acc[n];b.rotation.set(a[0],a[1],a[2]);b.scale.setScalar(scl[n])}};
  const v=new T.Vector3();
  C.wp=(n,out)=>{const b=bones[n];out=out||new T.Vector3();if(!b)return out.set(0,0,0);return b.getWorldPosition(out)};
  C.at=(n,local,out)=>{const b=bones[n];out=out||new T.Vector3();if(!b)return out.set(0,0,0);out.copy(local);return b.localToWorld(out)};
  return C};
AN.ease={ss,eo};
})(window.VH=window.VH||{});
