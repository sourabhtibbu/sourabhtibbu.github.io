/* THE VOID PREDATOR · animation. A crouched three-armed hunter: a raised right arm, a lower right arm,
   one long left arm, clawed fingers on every hand, dorsal spikes, legs and a tail. It floats, so 'base'
   lets the legs hang loose and the claws stay half open. */
(function(NB){
'use strict';
const PA=NB.PA=NB.PA||{};const P=o=>NB.Anim.mirrorPose(o);
const PO={
  base:P({'thigh*':[-.12,0,0],'shin*':[.25,0,0],'foot*':[.2,0,0],tail0:[-.15,0,0],tail2:[.1,0,0]}),
  crouch:{...P({'thigh*':[-.55,0,0],'shin*':[.85,0,0],'foot*':[-.3,0,0]}),spine:[.38,0,0],chest:[.2,0,0],head:[-.22,0,0],upperarmL:[0,0,-.35],upperarmR:[0,0,.3],upperarm2R:[0,0,.3],tail0:[.3,0,0],spikes:[-.2,0,0]},
  strike:{upperarmL:[-1.25,0,-.55],forearmL:[-.35,0,-.25],fingL:[.65,0,0],handL:[0,0,0,1.35],spine:[.2,-.45,0],chest:[0,-.2,0],head:[0,.3,0],upperarmR:[.4,0,.5],upperarm2R:[-.5,0,.2]},
  clawWind:{upperarmL:[.6,0,1.55],forearmL:[0,0,.9],handL:[0,0,0,1.45],fingL:[-.4,0,0],spine:[0,.45,0],chest:[0,.25,0],head:[0,-.4,0],upperarm2R:[0,0,-.5]},
  clawSwipe:{upperarmL:[-1.1,0,-.75],forearmL:[-.3,0,-.4],handL:[0,0,0,1.45],fingL:[.5,0,0],spine:[0,-.45,0],chest:[0,-.25,0],head:[0,.32,0],upperarm2R:[-.4,0,.3],upperarmR:[0,0,.3]},
  armsUp:{upperarmL:[-.3,0,1.55],forearmL:[0,0,.8],upperarmR:[-.3,0,-.85],forearmR:[0,0,-.6],upperarm2R:[-.3,0,-1.3],forearm2R:[0,0,-.6],fingL:[-.55,0,0,1.2],fingR:[-.55,0,0,1.2],fing2R:[-.55,0,0,1.2],head:[-.42,0,0],chest:[-.22,0,0],spikes:[-.25,0,0]},
  armsSpread:{upperarmL:[0,0,1.0],forearmL:[0,0,.3],upperarmR:[0,0,-.5],upperarm2R:[0,0,-.95],chest:[-.2,0,0],head:[-.15,0,0],spikes:[-.35,0,0,1.1],fingL:[-.4,0,0,1.3],fingR:[-.4,0,0,1.3],fing2R:[-.4,0,0,1.3]},
  hunt:{...P({'thigh*':[-.62,0,0],'shin*':[.92,0,0],'foot*':[-.25,0,0]}),spine:[.45,0,0],chest:[.25,0,0],head:[-.38,0,0],upperarmL:[-.6,0,.4],upperarmR:[-.6,0,-.25],upperarm2R:[-.7,0,-.3],handL:[0,0,0,1.45],handR:[0,0,0,1.45],hand2R:[0,0,0,1.45],tail0:[.45,0,0],spikes:[-.3,0,0]},
  roar:{head:[-.55,0,0],chest:[-.3,0,0],spine:[-.1,0,0],spikes:[-.45,0,0,1.1],upperarmL:[0,0,.85],upperarmR:[0,0,-.5],upperarm2R:[0,0,-.85],handL:[0,0,0,1.3],handR:[0,0,0,1.3],hand2R:[0,0,0,1.3]},
  retract:{handL:[0,0,0,.55],handR:[0,0,0,.55],hand2R:[0,0,0,.55],fingL:[.6,0,0],fingR:[.6,0,0],fing2R:[.6,0,0]},
  die:{...P({'thigh*':[-.3,0,0],'shin*':[.6,0,0]}),head:[.62,0,0],chest:[.42,0,0],spine:[.3,0,0],upperarmL:[.2,0,-.65],upperarmR:[.2,0,.95],upperarm2R:[.1,0,.55],handL:[0,0,0,.6],handR:[0,0,0,.6],hand2R:[0,0,0,.6],tail0:[-.45,0,0],spikes:[.2,0,0]},
};
const CL={
  intro:{d:7.2,k:[[0,'retract'],[2.8,'retract'],[4.4,null],[4.8,'roar'],[6.6,'roar'],[7.2,null]]},
  blink:{d:2.2,k:[[0,null],[.5,'crouch'],[.6,'crouch'],[1.05,'crouch',.6],[1.35,'strike'],[1.7,'strike',.6],[2.2,null]]},
  rift:{d:2.0,k:[[0,null],[.7,'clawWind'],[.78,'clawWind'],[.98,'clawSwipe'],[1.4,'clawSwipe',.6],[2.0,null]]},
  pulse:{d:3.0,k:[[0,null],[.7,'armsUp'],[2.4,'armsUp'],[3.0,null]]},
  tendrils:{d:3.4,k:[[0,null],[.6,'armsSpread'],[2.8,'armsSpread'],[3.4,null]]},
  hunt:{d:10,k:[[0,null],[1.0,'hunt'],[9.2,'hunt'],[10,null]]},
  roar:{d:2,k:[[0,null],[.3,'roar'],[1.6,'roar'],[2,null]]},
  death:{d:9,k:[[0,null],[.5,'retract'],[1.5,'die'],[9,'die']]},
};
PA.anim={sided:['shoulder','upperarm','forearm','hand','fing','thigh','shin','foot'],poses:PO,clips:CL,base:'base',
  idle(C,t,add,iw){const r=1+C.rage*.5;add('chest',[Math.sin(t*1.8)*.04,0,0],iw);add('spine',[Math.sin(t*1.8+.4)*.025,0,0],iw);add('spikes',[Math.sin(t*1.8+.8)*.04,0,0],iw);
    for(let i=0;i<6;i++)add('tail'+i,[Math.sin(t*1.5-i*.5)*.06,Math.sin(t*1.2-i*.6)*.12*(i/3+.3),Math.sin(t*1.7-i*.4)*.05],iw);
    // claws never stop moving: each finger twitches on its own rhythm
    [['fingL',0],['fingR',1.3],['fing2R',2.1]].forEach(([n,o])=>add(n,[Math.sin(t*3.1*r+o)*.18+Math.max(0,Math.sin(t*7.3+o*2))*.25,0,0],iw));
    add('upperarmL',[0,0,Math.sin(t*1.3)*.05],iw);add('upperarmR',[0,0,-Math.sin(t*1.3+.7)*.05],iw);add('upperarm2R',[Math.sin(t*1.6)*.05,0,0],iw);
    add('thighL',[Math.sin(t*1.4)*.06,0,0],iw);add('thighR',[Math.sin(t*1.4+1.5)*.06,0,0],iw);add('shinL',[Math.sin(t*1.4-.5)*.08,0,0],iw);add('shinR',[Math.sin(t*1.4+1)*.08,0,0],iw)},
  look(C,add){const l=C.look;add('head',[l.y*.6,l.x*.85,0],1);add('neck',[l.y*.2,l.x*.35,0],1);add('chest',[0,l.x*.15,0],1)},
  flinch(C,f,add){add('chest',[f*.25,0,0],1);add('head',[f*.4,0,0],1);add('spikes',[f*.3,0,0],1);add('upperarmL',[0,0,-f*.3],1);add('upperarmR',[0,0,f*.3],1)},
  trem:['head','chest','upperarmL','upperarmR','fingL','fingR','tail3']};
})(window.NB=window.NB||{});
