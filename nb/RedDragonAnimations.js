/* THE INFERNO TYRANT · animation. Same kind of rig as the white dragon but its own body: a long neck that
   sits turned in the model (corrected in 'base'), huge swept-back wings with four bones each, and a
   heavier, faster, angrier wingbeat. */
(function(NB){
'use strict';
const RD=NB.RD=NB.RD||{};const P=o=>NB.Anim.mirrorPose(o);
const PO={
  base:P({'wing0*':[0,-.55,.35],'wing1*':[0,-.25,.22],'wing2*':[0,0,.1],'arm0*':[-.6,0,0],'arm1*':[.9,0,0],'arm2*':[.4,0,0],'leg0*':[.55,0,0],'leg1*':[-.4,0,0],'leg2*':[.45,0,0],
    tail0:[-.5,0,0],tail1:[-.25,0,.3],tail2:[-.1,0,.3],tail3:[0,0,.25],tail4:[0,0,.2],neck0:[-.05,.12,0],neck1:[0,-.28,0],head:[0,-.35,0]}),
  roar:P({neck0:[-.45,0,0],neck1:[-.35,0,0],head:[-.38,0,0],jaw:[.85,0,0],'wing0*':[0,-.3,.5],chest:[-.15,0,0],'arm0*':[-.3,0,.3]}),
  headBack:P({neck0:[-.52,0,0],neck1:[-.45,0,0],head:[-.45,0,0],jaw:[.55,0,0],chest:[-.18,0,0],'wing0*':[0,.2,.2]}),
  breathFwd:P({neck0:[.25,0,0],neck1:[.2,0,0],head:[.32,0,0],jaw:[.8,0,0],chest:[.12,0,0],'wing0*':[0,-.25,.15]}),
  headUp:P({neck0:[-.4,0,0],neck1:[-.3,0,0],head:[-.55,0,0],jaw:[.72,0,0],chest:[-.1,0,0]}),
  spit:P({neck0:[.18,0,0],neck1:[.12,0,0],head:[.3,0,0],jaw:[.6,0,0],chest:[.08,0,0]}),
  wingBack:P({'wing0*':[0,.45,.62],'wing1*':[0,.2,.22],chest:[-.12,0,0],neck0:[-.15,0,0],jaw:[.3,0,0]}),
  wingFwd:P({'wing0*':[0,-.72,-.38],'wing1*':[0,-.3,-.22],'wing2*':[0,0,-.15],chest:[.14,0,0],neck0:[.12,0,0],head:[.12,0,0],jaw:[.5,0,0]}),
  crouch:P({neck0:[.38,0,0],neck1:[.25,0,0],head:[.38,0,0],chest:[.28,0,0],spine:[.12,0,0],'wing0*':[0,-.3,.78],'wing1*':[0,-.15,.3],'arm0*':[-.3,0,.25],jaw:[.4,0,0]}),
  apoc:P({'wing0*':[0,-.62,.95],'wing1*':[0,-.3,.5],'wing2*':[0,0,.3],neck0:[-.58,0,0],neck1:[-.3,0,0],head:[-.42,0,0],jaw:[.9,0,0],chest:[-.32,0,0],'arm0*':[-.5,0,.4]}),
  aimDown:P({neck0:[.3,0,0],neck1:[.25,0,0],head:[.35,0,0],jaw:[.9,0,0],chest:[.15,0,0],'wing0*':[0,-.5,.7]}),
  collapse:P({'wing0*':[0,.85,-.72],'wing1*':[0,.4,-.5],'wing2*':[0,0,-.3],neck0:[.52,0,0],neck1:[.45,0,0],head:[.5,0,0],jaw:[.28,0,0],tail0:[-.6,0,0],'arm0*':[.5,0,0],'arm1*':[-.6,0,0]}),
  overload:P({neck0:[-.62,0,0],neck1:[-.3,0,0],head:[-.5,0,0],jaw:[.95,0,0],'wing0*':[0,-.5,.85],'wing1*':[0,-.2,.4],chest:[-.42,0,0]}),
};
const CL={
  intro:{d:7.4,k:[[0,'wingFwd'],[1.6,'wingBack'],[2.2,'wingFwd'],[2.8,'wingBack'],[3.4,'headUp'],[4.6,'roar'],[6.6,'roar'],[7.4,null]]},
  inferno:{d:3.9,k:[[0,null],[.55,'headBack'],[1.2,'headBack'],[1.4,'breathFwd'],[3.4,'breathFwd'],[3.9,null]]},
  barrage:{d:2.8,k:[[0,null],[.6,'headUp'],[1.05,'headUp'],[1.15,'spit'],[1.4,'headUp',.6],[1.55,'spit'],[1.8,'headUp',.6],[1.95,'spit'],[2.8,null]]},
  hellfire:{d:3.3,k:[[0,null],[.7,'wingBack'],[.95,'wingBack'],[1.1,'wingFwd'],[1.45,'wingBack'],[1.65,'wingFwd'],[2.0,'wingBack'],[2.2,'wingFwd'],[3.3,null]]},
  magma:{d:3.2,k:[[0,null],[.7,'crouch'],[2.5,'crouch'],[3.2,null]]},
  apoc:{d:12,k:[[0,null],[1.3,'apoc'],[3.3,'apoc'],[3.6,'aimDown'],[6.4,'aimDown'],[6.9,'roar'],[10.4,'roar',.8],[12,null]]},
  roar:{d:2.0,k:[[0,null],[.3,'roar'],[1.6,'roar'],[2.0,null]]},
  death:{d:9,k:[[0,null],[.6,'collapse'],[2.8,'collapse'],[3.4,'overload'],[9,'overload']]},
};
RD.anim={sided:['wing0','wing1','wing2','wingE','arm0','arm1','arm2','leg0','leg1','leg2'],poses:PO,clips:CL,base:'base',
  idle(C,t,add,iw){const w=C.fly*(1+C.rage*.3),ph=t*3.1*w;C.flap=ph;const f=Math.sin(ph);
    add('wing0L',[0,Math.sin(ph+1)*.08,f*.42],iw);add('wing0R',[0,-Math.sin(ph+1)*.08,-f*.42],iw);add('wing1L',[0,0,Math.sin(ph-.55)*.28],iw);add('wing1R',[0,0,-Math.sin(ph-.55)*.28],iw);
    add('wing2L',[0,0,Math.sin(ph-1)*.22],iw);add('wing2R',[0,0,-Math.sin(ph-1)*.22],iw);add('wingEL',[0,0,Math.sin(ph-1.4)*.2],iw);add('wingER',[0,0,-Math.sin(ph-1.4)*.2],iw);
    for(let i=0;i<6;i++){const k=i/3+.3;add('tail'+i,[Math.sin(t*1.6-i*.45)*.06,Math.sin(t*1.3-i*.55)*.1*k,Math.sin(t*1.1-i*.5)*.05*k],iw)}
    add('neck0',[Math.sin(t*1.9)*.04,Math.sin(t*.9)*.08,0],iw);add('neck1',[0,Math.sin(t*.9-.5)*.06,0],iw);add('jaw',[.08+.06*Math.sin(t*2.3),0,0],iw);add('chest',[Math.sin(ph+.5)*.035,0,0],iw);
    add('arm1L',[Math.sin(t*2)*.08,0,0],iw);add('arm1R',[Math.sin(t*2+1)*.08,0,0],iw)},
  look(C,add){const l=C.look;add('head',[l.y*.5,l.x*.65,0],1);add('neck1',[l.y*.2,l.x*.35,0],1);add('neck0',[0,l.x*.18,0],1)},
  flinch(C,f,add){add('wing0L',[0,f*.6,-f*.3],1);add('wing0R',[0,-f*.6,f*.3],1);add('chest',[f*.22,0,0],1);add('neck0',[f*.32,0,0],1);add('jaw',[f*.4,0,0],1)},
  trem:['head','neck1','wing0L','wing0R','tail3','jaw']};
})(window.NB=window.NB||{});
