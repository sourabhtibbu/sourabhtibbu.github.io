/* THE CELESTIAL OVERLORD · animation. A tall golden warrior with a crested head, back fins, one fist held
   out to the side, the other hand raised, and a long curled tail. Its idle is slow and regal: the raised
   hand turns, the fins breathe and the tail sways like a banner. */
(function(NB){
'use strict';
const GA=NB.GA=NB.GA||{};
const PO={
  base:{thighL:[-.25,0,.05],shinL:[.4,0,0],thighR:[-.15,0,-.05],shinR:[.3,0,0],upperarmL:[0,0,-.35],forearmL:[-.3,0,0]},
  judge:{upperarmR:[.2,0,-.4],forearmR:[0,0,-.3],handR:[-.3,0,0],upperarmL:[0,0,-.6],head:[-.3,0,0],chest:[-.15,0,0],fins:[-.3,0,0]},
  aim:{upperarmR:[-1.1,0,.5],forearmR:[-.6,0,.6],handR:[.4,0,0],chest:[.15,.25,0],head:[.2,0,0],upperarmL:[0,0,-.5]},
  guard:{upperarmL:[-.8,0,-.5],forearmL:[-.5,0,-1.1],upperarmR:[-.6,0,.9],forearmR:[0,0,1.3],fins:[-.4,0,0,1.15],head:[.15,0,0]},
  fistBack:{upperarmL:[.7,0,-.2],forearmL:[-1.2,0,0],spine:[0,.5,0],chest:[0,.3,0],head:[0,-.4,0],upperarmR:[0,0,.4],handL:[0,0,0,1.3]},
  fist:{upperarmL:[-1.0,0,-.4],forearmL:[.1,0,0],spine:[.15,-.5,0],chest:[0,-.3,0],head:[0,.4,0],upperarmR:[.3,0,.6],handL:[0,0,0,1.3]},
  tailWind:{spine:[0,.6,0],chest:[0,.25,0],tail0:[0,-.5,0],tail1:[0,-.4,0],tail2:[0,-.3,0],tail3:[.3,0,0],head:[0,-.5,0]},
  tailSwing:{spine:[0,-.6,0],chest:[0,-.2,0],tail0:[-.6,.9,0],tail1:[-.4,.6,0],tail2:[-.3,.4,0],tail3:[-.3,.3,0],tail4:[-.2,0,0],head:[0,.4,0]},
  spread:{upperarmL:[-.2,0,.4],forearmL:[0,0,.1],upperarmR:[.6,0,.6],forearmR:[0,0,.9],handR:[.4,0,0],chest:[-.2,0,0],fins:[-.35,0,0,1.1],head:[-.2,0,0]},
  ascend:{upperarmL:[-.3,0,1.3],forearmL:[0,0,.5],upperarmR:[.1,0,-.3],chest:[-.3,0,0],head:[-.45,0,0],fins:[-.5,0,0,1.2],thighL:[.2,0,0],thighR:[.2,0,0],shinL:[.5,0,0],shinR:[.5,0,0]},
  roar:{head:[-.5,0,0],chest:[-.25,0,0],fins:[-.45,0,0,1.15],upperarmL:[-.2,0,.5],upperarmR:[.3,0,-.2]},
  die:{head:[.6,0,0],chest:[.4,0,0],spine:[.3,0,0],upperarmL:[.2,0,-.9],forearmL:[-.3,0,0],upperarmR:[.4,0,1.3],forearmR:[0,0,.8],fins:[.3,0,0],tail0:[-.4,0,0],tail2:[-.3,0,0]},
  tailDrop:{tail0:[-.9,0,0],tail1:[-.5,0,0],tail2:[-.4,0,0],tail3:[-.3,0,0],tail4:[-.3,0,0],tail5:[-.2,0,0]},
};
const CL={
  intro:{d:8,k:[[0,'ascend'],[3.6,'ascend'],[5.2,'roar'],[7.2,'roar'],[8,null]]},
  solar:{d:3.4,k:[[0,null],[.5,'judge'],[1.3,'judge'],[1.6,'aim'],[2.9,'aim'],[3.4,null]]},
  aegis:{d:1.4,k:[[0,null],[.45,'guard'],[1.4,'guard']]},
  aegisEnd:{d:.8,k:[[0,'guard'],[.8,null]]},
  fist:{d:1.9,k:[[0,null],[.7,'fistBack'],[.82,'fistBack'],[.95,'fist'],[1.4,'fist',.7],[1.9,null]]},
  fist2:{d:1.3,k:[[0,'fist',.7],[.35,'fistBack'],[.5,'fist'],[.9,'fist',.7],[1.3,null]]},
  tail:{d:2.2,k:[[0,null],[.65,'tailWind'],[.8,'tailWind'],[1.05,'tailSwing'],[1.6,'tailSwing',.6],[2.2,null]]},
  chains:{d:3.4,k:[[0,null],[.5,'spread'],[2.8,'spread'],[3.4,null]]},
  ascend:{d:14,k:[[0,null],[1.2,'ascend'],[13,'ascend'],[14,null]]},
  roar:{d:2,k:[[0,null],[.3,'roar'],[1.6,'roar'],[2,null]]},
  death:{d:9,k:[[0,null],[.6,'guard'],[1.8,'die'],[3.2,'die'],[4,'tailDrop'],[9,'tailDrop']]},
};
PO.tailDrop={...PO.die,...PO.tailDrop};
GA.anim={sided:['shoulder','upperarm','forearm','hand','fing','thigh','shin','foot'],poses:PO,clips:CL,base:'base',
  idle(C,t,add,iw){add('chest',[Math.sin(t*1.2)*.035,0,0],iw);add('fins',[Math.sin(t*1.2+.6)*.08,0,0],iw);add('spine',[0,Math.sin(t*.7)*.05,0],iw);
    for(let i=0;i<7;i++)add('tail'+i,[Math.sin(t*1.1-i*.45)*.05,Math.sin(t*.9-i*.55)*.1*(i/3+.3),0],iw);
    add('handR',[Math.sin(t*1.5)*.15,Math.sin(t*1.1)*.2,0],iw);add('fingR',[Math.sin(t*2.1)*.15,0,0],iw);add('upperarmR',[0,0,Math.sin(t*.9)*.06],iw);
    add('upperarmL',[Math.sin(t*1.0)*.05,0,0],iw);add('handL',[0,Math.sin(t*1.3)*.12,0],iw);
    add('thighL',[Math.sin(t*1.0)*.05,0,0],iw);add('thighR',[Math.sin(t*1.0+1.4)*.05,0,0],iw);add('shinL',[Math.sin(t*1.0-.5)*.07,0,0],iw);add('shinR',[Math.sin(t*1.0+.9)*.07,0,0],iw)},
  look(C,add){const l=C.look;add('head',[l.y*.55,l.x*.8,0],1);add('neck',[l.y*.2,l.x*.3,0],1);add('chest',[0,l.x*.12,0],1)},
  flinch(C,f,add){add('chest',[f*.2,0,0],1);add('head',[f*.35,0,0],1);add('fins',[f*.3,0,0],1);add('upperarmL',[0,0,-f*.2],1)},
  trem:['head','chest','upperarmL','upperarmR','fins','tail3']};
})(window.NB=window.NB||{});
