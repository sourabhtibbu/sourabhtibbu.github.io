// Heat control from the phone's own readings (1.8.5).
// Android thermal status and, on Android 11+, thermal headroom (1.0 = the point where the system throttles hard).
// Full quality and 60 FPS stay on while the readings allow it. The frame rate steps down only under real pressure,
// to a rate the screen can show evenly (45 on a 90 Hz screen, 40 on 120 Hz, 30 on 60 Hz), and comes back after
// 20 s of calmer readings.
// Cooling pause (1.8.7): only at a battery temperature of 45 °C or more, or when Android says Critical or worse. Some
// tablets report Severe at a normal 33 °C, so Severe alone limits play to 30 FPS and does not stop the game.
// Phones that give no readings (browsers) keep the earlier timed rule: Auto plays at 30 FPS after 3 minutes.
window.createHeatControl=function(mobile){
  const names=['Normal','Light','Moderate','Severe','Critical','Emergency','Shutdown'];
  let active=0,last=-1,idle=-1,wasPlaying=false,reading=-1,status=-1,battery=null,headroom=null,everRead=false;
  let holdUntil=0,nextPoll=0,request=0,level=0,calmSince=0,refresh=60,lastFrame=-1,modSince=0;
  const gaps=[];
  const android=window.Capacitor?.getPlatform?.()==='android';
  mobile=mobile||android;
  function sample(data,now){
    const value=data?.status;
    status=Number.isInteger(value)&&value>=0&&value<names.length?value:-1;
    headroom=Number.isFinite(data?.headroom)&&data.headroom>=0?data.headroom:null;
    reading=now;
    battery=Number.isFinite(data?.batteryTenths)?data.batteryTenths/10:null;
    if(status>=0||headroom!==null)everRead=true;
    if(tooHot())holdUntil=now+30000;
  }
  // Critical (4) is doubted only when the battery is clearly cool; Emergency and Shutdown always pause.
  // Without a battery reading, Severe pauses as before.
  function tooHot(){
    if(battery!==null&&battery>=45||status>=5)return true;
    if(status===4)return battery===null||battery>=40;
    return status===3&&battery===null;
  }
  function poll(now){
    if(!android||now<nextPoll||document.hidden)return;
    nextPoll=now+5000;
    const cap=window.Capacitor;
    if(!cap?.isPluginAvailable?.('NebulaReplay')||!cap.nativePromise)return;
    const id=++request;
    cap.nativePromise('NebulaReplay','thermalSample',{}).then(data=>{
      if(id===request)sample(data,performance.now());
    }).catch(()=>{nextPoll=performance.now()+30000});
  }
  const fresh=now=>reading>=0&&now-reading<15000;
  function live(now){return fresh(now)?status:-1}
  // 0: no pressure, 1: mild (step down where the screen allows a gentle step), 2: strong (30 FPS), 3: cooling pause
  function pressure(now){
    const st=live(now),h=fresh(now)?headroom:null;
    if(fresh(now)&&tooHot())return 3;
    if(st>=3||fresh(now)&&battery!==null&&battery>=43)return 2;
    if(h!==null)return h>=.95?2:h>=.85||st>=2&&h>=.75?1:0;
    // Android 10 gives status only: Moderate is a mild step, and Moderate held for 90 s a strong one, before Severe.
    if(st>=2){if(!modSince)modSince=now;return now-modSince>=90000?2:1}
    modSince=0;return 0;
  }
  // The screen's refresh rate, from the browser's frame callbacks (median of the last 30 gaps).
  function measure(now){
    if(lastFrame>=0){const d=now-lastFrame;if(d>4&&d<60){gaps.push(d);if(gaps.length>30)gaps.shift()}}
    lastFrame=now;
    if(gaps.length>=20){
      const m=[...gaps].sort((a,b)=>a-b)[gaps.length>>1],hz=1000/m;
      refresh=[30,60,90,120,144].reduce((a,b)=>Math.abs(b-hz)<Math.abs(a-hz)?b:a);
    }
  }
  function tick(now,playing){
    measure(now);
    if(!mobile)return;
    poll(now);
    const p=pressure(now);
    if(p>level){level=p;calmSince=0}
    else if(p<level){if(!calmSince)calmSince=now;else if(now-calmSince>=20000){level=p;calmSince=0}}
    else calmSince=0;
    if(playing){
      if(wasPlaying&&last>=0)active+=Math.max(0,Math.min(now-last,1000));
      if(idle>=0&&now-idle>=90000)active=0;
      idle=-1;
    }else if(idle<0)idle=now;
    last=now;wasPlaying=playing;
  }
  function resumePoll(){nextPoll=0}
  function hold(now){return fresh(now)&&tooHot()||now<holdUntil}
  // The replay keeps recording at every level below a cooling pause.
  function noVideo(now){return hold(now)}
  // The largest rate at or below the target that divides the refresh rate, so frames stay evenly spaced.
  function even(target){
    for(let n=1;n<8;n++){const f=refresh/n;if(f<=target+.5)return Math.max(24,Math.round(f))}
    return 30;
  }
  // 40 FPS is even only where it divides the refresh rate (120 Hz). Elsewhere it would stutter.
  function canShow(fps){return fps!==40||refresh%40===0}
  // The player's frame rate (Graphics menu, 1.8.8) is a maximum: heat can always bring it lower, never higher.
  function limit(now,set){
    if(set.coolPlay)return 30;
    const smooth=set.quality==='smooth'||set.quality==='auto'&&set.autoQ==='smooth';
    const pick=set.fps===40?even(40):set.fps===30||set.fps===60?set.fps:0;
    if(!mobile)return pick;
    const max=pick||(smooth?30:60);
    if(!everRead)return set.quality==='auto'&&active>=180000?Math.min(max,30):max;
    if(level>=2)return Math.min(max,even(30));
    if(level===1){const f=even(45);return Math.min(max,f>=40?f:60)}
    return max;
  }
  function text(now,set){
    if(!mobile)return '';
    const data=[];
    if(android)data.push('Android thermal status '+(names[live(now)]||'unavailable'));
    if(battery!==null&&fresh(now))data.push('Battery '+battery.toFixed(1)+' °C');
    if(hold(now))data.push('Cooling pause. Let your phone cool before resuming.');
    else data.push('Frame limit '+limit(now,set)+' FPS');
    if(noVideo(now)&&set.replayVideo)data.push('Replay paused while the phone cools');
    return data.join(' · ');
  }
  // Test hook: the readings and the decision they lead to.
  function info(now){return {status:live(now),headroom:fresh(now)?headroom:null,level,refresh,everRead}}
  return {mobile,tick,limit,canShow,noVideo,hold,text,resumePoll,info,_sample:sample};
};
