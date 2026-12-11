/* THE FROST SOVEREIGN · animation. The model is rigged with wings (root, wrist, fingers), a neck in two
   parts, head and lower jaw, a seven-piece tail, and front and hind legs. Its bind pose stands on the
   ground with folded wings; 'base' turns that into flight (wings open, legs tucked, tail hanging). */
(function(NB){
'use strict';
const WD=NB.WD=NB.WD||{};const P=o=>NB.Anim.mirrorPose(o);
const PO={
  base:P({'wing0*':[0,-.35,.5],'wing1*':[0,0,.35],'wing2*':[0,0,.45],'arm0*':[-.55,0,0],'arm1*':[.85,0,0],'arm2*':[.4,0,0],'leg0*':[.55,0,0],'leg1*':[-.45,0,0],'leg2*':[.5,0,0],
    tail0:[-.42,0,0],tail1:[-.2,0,.32],tail2:[-.1,0,.3],tail3:[-.05,0,.28],tail4:[0,0,.25],tail5:[0,0,.2],neck0:[-.18,0,0],neck1:[-.1,0,0]}),
  folded:P({'wing0*':[0,.35,-.72],'wing1*':[0,0,-.35],'wing2*':[0,0,-.45],neck0:[.25,0,0],neck1:[.15,0,0],head:[.2,0,0]}),
  roar:P({neck0:[-.42,0,0],neck1:[-.3,0,0],head:[-.38,0,0],jaw:[.78,0,0],'wing0*':[0,-.28,.62],'wing1*':[0,0,.25],chest:[-.12,0,0],'arm0*':[-.3,0,.25]}),
  breathUp:P({neck0:[-.48,0,0],neck1:[-.36,0,0],head:[-.22,0,0],jaw:[.5,0,0],chest:[-.12,0,0],'wing0*':[0,.15,.12]}),
  breathFire:P({neck0:[.12,0,0],neck1:[.1,0,0],head:[.25,0,0],jaw:[.68,0,0],chest:[.05,0,0],'wing0*':[0,-.2,.2]}),
  wingBack:P({'wing0*':[0,.5,.75],'wing1*':[0,0,.25],'wing2*':[0,0,.3],chest:[-.1,0,0],neck0:[-.15,0,0],head:[.12,0,0]}),
  wingFwd:P({'wing0*':[0,-.62,-.3],'wing1*':[0,0,-.2],'wing2*':[0,0,-.25],chest:[.12,0,0],neck0:[.1,0,0],head:[.1,0,0],jaw:[.3,0,0]}),
  rear:P({chest:[-.45,0,0],spine:[-.28,0,0],'arm0*':[-1.15,0,.45],'arm1*':[-.65,0,0],'arm2*':[.1,0,.2,1.35],neck0:[-.32,0,0],head:[.15,0,0],jaw:[.45,0,0],'wing0*':[0,-.25,.45],tail0:[-.3,0,0]}),
  zero:P({'wing0*':[0,-.5,.95],'wing1*':[0,0,.6],'wing2*':[0,0,.6],neck0:[-.5,0,0],neck1:[-.2,0,0],head:[-.3,0,0],jaw:[.72,0,0],chest:[-.28,0,0],'arm0*':[-.4,0,.4],'arm2*':[0,0,0,1.25]}),
  collapse:P({'wing0*':[0,.8,-.65],'wing1*':[0,.3,-.55],'wing2*':[0,0,-.5],neck0:[.5,0,0],neck1:[.4,0,0],head:[.5,0,0],jaw:[.22,0,0],tail0:[-.6,0,0],tail1:[-.3,0,0],'arm0*':[.5,0,0],'arm1*':[-.6,0,0],'leg0*':[-.3,0,0]}),
};
const CL={
  intro:{d:7.2,k:[[0,'folded'],[2.0,'folded'],[4.2,null],[4.6,'roar'],[6.4,'roar'],[7.2,null]]},
  breath:{d:4.0,k:[[0,null],[.6,'breathUp'],[1.3,'breathUp'],[1.55,'breathFire'],[3.4,'breathFire'],[4.0,null]]},
  shards:{d:2.6,k:[[0,null],[.9,'wingBack'],[1.2,'wingBack'],[1.35,'wingFwd'],[1.7,'wingBack',.6],[1.9,'wingFwd'],[2.6,null]]},
  shards3:{d:3.1,k:[[0,null],[.9,'wingBack'],[1.2,'wingBack'],[1.35,'wingFwd'],[1.7,'wingBack',.6],[1.9,'wingFwd'],[2.2,'wingBack',.6],[2.4,'wingFwd'],[3.1,null]]},
  blizzard:{d:3.2,k:[[0,null],[1.1,'wingBack'],[1.45,'wingBack'],[1.62,'wingFwd'],[2.5,'wingFwd',.6],[3.2,null]]},
  prison:{d:3.0,k:[[0,null],[.8,'rear'],[2.4,'rear'],[3.0,null]]},
  zero:{d:9.6,k:[[0,null],[1.5,'zero'],[7.5,'zero'],[8.1,'roar'],[9.0,'roar'],[9.6,null]]},
  roar:{d:2.0,k:[[0,null],[.35,'roar'],[1.6,'roar'],[2.0,null]]},
  death:{d:9,k:[[0,null],[.7,'collapse'],[9,'collapse']]},
};
WD.anim={sided:['wing0','wing1','wing2','wingE','arm0','arm1','arm2','leg0','leg1','leg2'],poses:PO,clips:CL,base:'base',
  // a steady, majestic wingbeat; every part trails the one before it
  idle(C,t,add,iw){const w=C.fly*(1+C.rage*.25),ph=t*2.4*w;C.flap=ph;const f=Math.sin(ph);
    add('wing0L',[0,Math.sin(ph+1)*.06,f*.38],iw);add('wing0R',[0,-Math.sin(ph+1)*.06,-f*.38],iw);
    add('wing1L',[0,0,Math.sin(ph-.6)*.25],iw);add('wing1R',[0,0,-Math.sin(ph-.6)*.25],iw);add('wing2L',[0,0,Math.sin(ph-1.1)*.3],iw);add('wing2R',[0,0,-Math.sin(ph-1.1)*.3],iw);
    for(let i=0;i<7;i++){const k=i/3+.3;add('tail'+i,[Math.sin(t*1.3-i*.4)*.05,Math.sin(t*1.05-i*.5)*.08*k,Math.sin(t*.8-i*.45)*.04*k],iw)}
    add('neck0',[Math.sin(t*1.5)*.03,Math.sin(t*.7)*.06,0],iw);add('jaw',[.05+.04*Math.sin(t*1.5),0,0],iw);add('chest',[Math.sin(ph+.5)*.03,0,0],iw);
    add('arm1L',[Math.sin(t*1.7)*.06,0,0],iw);add('arm1R',[Math.sin(t*1.7+1)*.06,0,0],iw);add('leg1L',[Math.sin(t*1.4)*.05,0,0],iw);add('leg1R',[Math.sin(t*1.4+1)*.05,0,0],iw)},
  look(C,add){const l=C.look;add('head',[l.y*.55,l.x*.7,0],1);add('neck1',[l.y*.2,l.x*.35,0],1);add('neck0',[0,l.x*.15,0],1)},
  flinch(C,f,add){add('wing0L',[0,f*.55,-f*.25],1);add('wing0R',[0,-f*.55,f*.25],1);add('chest',[f*.2,0,0],1);add('neck0',[f*.3,0,0],1);add('head',[f*.25,0,0],1)},
  trem:['head','neck1','wing0L','wing0R','tail3']};
})(window.NB=window.NB||{});
