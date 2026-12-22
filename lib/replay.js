// Gameplay replay: the last 15 seconds of video plus the game's own sound (music, effects, voices).
// 30 FPS at up to 1280 px on the long side, the phone's hardware video encoder when it has one.
// Keyframes every 2 s keep the encoder cheap; the rolling window keeps whole 2 s groups, so a clip is 15 to 17 s.
window.createNebulaReplay = function(canvas, low, enabled, mobile=false) {
  const fps=low?24:30, interval=1000/fps, longSide=low?854:1280;
  const bitrate=low?2500000:mobile?4000000:6000000, GOP=2000, KEEP=15000000, CAP=20000000;
  let mode='idle', session=null, busy=false, message='', hadError=false;
  const buttons=[], picked={};
  function show(text) {
    message=text;
    for(const [b,label] of buttons){
      b.disabled=busy||!!text&&hadError;
      b.textContent=busy?'Saving…':session?.legacy?'Save recent clip (up to 15 s)':'🎥 Save last 15 s';
      label.textContent=text;
      label.hidden=!text;
    }
  }
  // The game's mixer output (window.NSMix, set by the audio code) feeds one extra MediaStream destination.
  function mixTrack(){
    const mix=window.NSMix;
    if(!mix?.ctx||!mix.node||mix.ctx.state==='closed')return null;
    try{
      if(!mix.dest){mix.dest=mix.ctx.createMediaStreamDestination();mix.node.connect(mix.dest)}
      return mix.dest.stream.getAudioTracks()[0]||null;
    }catch{return null}
  }
  function stopAudio(s){
    if(!s)return;
    try{if(s.tap){s.tap.port.postMessage(false);s.tap.port.onmessage=null}}catch{}
    try{if(s.sp){s.sp.onaudioprocess=null;try{window.NSMix?.node.disconnect(s.sp)}catch{}s.sp.disconnect();s.spOut?.disconnect()}}catch{}
    try{if(s.aenc&&s.aenc.state!=='closed')s.aenc.close()}catch{}
    s.tap=s.sp=s.aenc=null;
  }
  function clear(){
    const s=session; session=null;
    if(!s)return;
    try{if(s.encoder&&s.encoder.state!=='closed')s.encoder.close()}catch{}
    try{if(s.rec&&s.rec.state!=='inactive')s.rec.stop()}catch{}
    stopAudio(s);
    s.stream?.getTracks().forEach(t=>t.stop());
  }
  function fail(){
    clear();hadError=true;
    show('Replay unavailable. Update Chrome or Android System WebView and restart the game.');
  }
  // Fallback for browsers without WebCodecs: MediaRecorder, restarted every 15 s, with sound when it can be had.
  function legacy(){
    clear();
    try{
      const stream=canvas.captureStream(fps),track=mixTrack();
      if(track)stream.addTrack(track.clone());
      const s=session={legacy:true,stream,started:performance.now(),chunks:[]};
      const mimeType=['video/mp4;codecs=avc1,mp4a','video/mp4','video/webm;codecs=vp8,opus','video/webm;codecs=vp8','video/webm'].find(m=>MediaRecorder.isTypeSupported(m));
      const r=s.rec=new MediaRecorder(stream,{videoBitsPerSecond:bitrate,audioBitsPerSecond:128000,...(mimeType?{mimeType}:{})});
      r.ondataavailable=e=>{if(e.data.size)s.chunks.push(e.data)};
      r.onerror=()=>{if(session===s)fail()};
      s.done=new Promise(resolve=>r.onstop=()=>resolve(new Blob(s.chunks,{type:r.mimeType.split(';')[0]})));
      r.start(1000);
    }catch{fail()}
  }
  // The best encoder this device has for the clip size: H.264 on the hardware encoder first, then software, then VP8.
  async function videoConfigs(width,height){
    const key=width+'x'+height;
    if(picked[key])return picked[key];
    const base={width,height,bitrate,framerate:fps,latencyMode:'realtime'},list=[];
    for(const hardwareAcceleration of ['prefer-hardware','no-preference']){
      for(const codec of ['avc1.640028','avc1.4d0028','avc1.42002a'])list.push({...base,codec,hardwareAcceleration,avc:{format:'avc'}});
    }
    list.push({...base,codec:'vp8'});
    const ok=[];
    for(const c of list){try{if((await VideoEncoder.isConfigSupported(c)).supported)ok.push(c)}catch{}}
    return picked[key]=ok;
  }
  function start(){
    clear();
    if(!window.VideoEncoder||!window.VideoFrame||!window.Mp4Muxer||!window.WebMMuxer)return legacy();
    const scale=Math.min(1,longSide/Math.max(canvas.width,canvas.height));
    const even=v=>Math.max(2,Math.floor(v*scale/2)*2);
    const width=even(canvas.width),height=even(canvas.height);
    const s=session={width,height,frames:[],bytes:0,time:0,last:0,key:-Infinity,aspect:canvas.width/canvas.height,
      aq:[],abytes:0,configs:null,tried:0,segs:[]};
    videoConfigs(width,height).then(list=>{
      if(session!==s)return;
      s.configs=list;
      if(!list.length)return legacy();
      open(s);
    },()=>{if(session===s)legacy()});
  }
  function open(s){
    const cfg=s.configs[s.tried++];
    if(!cfg)return legacy();
    s.vp8=cfg.codec==='vp8';s.cfg=cfg;s.frames=[];s.bytes=0;s.config=null;s.key=-Infinity;
    try{if(s.encoder&&s.encoder.state!=='closed')s.encoder.close()}catch{}
    try{
      s.encoder=new VideoEncoder({
        error(){if(session===s)open(s)},
        output(chunk,meta){
          if(session!==s)return;
          if(meta?.decoderConfig)s.config=meta.decoderConfig;
          const q=s.frames;
          if(!q.length&&chunk.type!=='key')return;
          q.push(chunk);s.bytes+=chunk.byteLength;
          trim(s,chunk.timestamp);
        }
      });
      s.encoder.configure(cfg);
    }catch{return open(s)}
    stopAudio(s);s.aq=[];s.abytes=0;s.aNext=null;
    startAudio(s);
  }
  // Drop the oldest 2 s group only while the newer groups still cover 15 s, so the clip never comes out short.
  function trim(s,now){
    const q=s.frames;
    for(;;){
      let next=1;while(next<q.length&&q[next].type!=='key')next++;
      if(next>=q.length)break;
      if(now-q[next].timestamp<KEEP&&s.bytes+s.abytes<=CAP)break;
      for(let i=0;i<next;i++)s.bytes-=q[i].byteLength;
      q.splice(0,next);
    }
    const from=q.length?q[0].timestamp-100000:now;
    while(s.aq.length&&s.aq[0].timestamp<from)s.abytes-=s.aq.shift().byteLength;
  }
  // Sound: an AudioWorklet copies the finished mix on the audio thread (it is never starved by a busy frame) and posts
  // 2048-sample blocks stamped with their audio-clock position. Each block is placed on the replay clock through the
  // play segments recorded with the video frames, so paused time is skipped and sound stays in step with the picture.
  const TAP=`class T extends AudioWorkletProcessor{constructor(){super();this.on=false;this.b=null;this.n=0;this.c=2;this.port.onmessage=e=>{this.on=e.data;if(!e.data){this.b=null;this.n=0}}}
process(i){if(!this.on)return true;const x=i[0],c=x&&x.length?x.length:this.c,L=128;
if(!this.b||c!==this.c){this.c=c;this.b=new Float32Array(c*2048);this.n=0;this.f=currentFrame}
for(let k=0;k<c;k++){const d=x&&x[k];if(d)this.b.set(d,k*2048+this.n)}this.n+=L;
if(this.n>=2048){this.port.postMessage({f:this.f,c:this.c,d:this.b},[this.b.buffer]);this.b=null;this.n=0}return true}}registerProcessor('ns-tap',T)`;
  function tapNode(mix){
    if(mix.tap)return Promise.resolve(mix.tap);
    if(mix.tapLoading)return mix.tapLoading;
    if(!mix.ctx.audioWorklet||!window.AudioWorkletNode)return Promise.reject(Error('no worklet'));
    const url=URL.createObjectURL(new Blob([TAP],{type:'application/javascript'}));
    return mix.tapLoading=mix.ctx.audioWorklet.addModule(url).then(()=>{
      const node=new AudioWorkletNode(mix.ctx,'ns-tap',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]}),out=mix.ctx.createGain();
      out.gain.value=0;mix.node.connect(node);node.connect(out);out.connect(mix.ctx.destination);
      return mix.tap=node;
    }).finally(()=>URL.revokeObjectURL(url));
  }
  // Audio-clock seconds to replay-clock microseconds, or null when the game was not being recorded then.
  function toReplay(s,ta){
    for(let i=s.segs.length-1;i>=0;i--){const g=s.segs[i];if(ta>=g.a0-.05&&ta<g.a1)return (g.r0+(Math.max(ta,g.a0)-g.a0)*1000)*1000}
    return null;
  }
  function onBlock(s,planes,channels,frames,rate,ta){
    if(session!==s)return;
    if(!s.aenc)configureAudio(s,rate,channels);
    if(!s.aenc||s.aenc.state!=='configured')return;
    let ts=toReplay(s,ta);if(ts===null)return;
    if(s.aLast!=null&&ts<s.aLast)ts=s.aLast;
    s.aLast=ts+frames/rate*1e6;
    let a=null;
    try{a=new AudioData({format:'f32-planar',sampleRate:rate,numberOfFrames:frames,numberOfChannels:channels,timestamp:Math.round(ts),data:planes});s.aenc.encode(a)}
    catch{}finally{a?.close()}
  }
  function startAudio(s){
    if(!window.AudioEncoder||!window.AudioData)return;
    const mix=window.NSMix;
    if(!mix?.ctx||!mix.node||mix.ctx.state==='closed')return;
    s.actx=mix.ctx;s.segs=[];s.aLast=null;
    tapNode(mix).then(node=>{
      if(session!==s)return;
      s.tap=node;
      node.port.onmessage=e=>{const m=e.data;onBlock(s,m.d,m.c,2048,s.actx.sampleRate,m.f/s.actx.sampleRate)};
      node.port.postMessage(true);
    }).catch(()=>{
      // Older WebViews: a ScriptProcessor on the main thread instead (its block times are approximate).
      try{
        const ctx=mix.ctx,sp=s.sp=ctx.createScriptProcessor(4096,2,2),out=s.spOut=ctx.createGain();
        out.gain.value=0;mix.node.connect(sp);sp.connect(out);out.connect(ctx.destination);
        sp.onaudioprocess=e=>{
          const b=e.inputBuffer,n=b.length,ch=b.numberOfChannels,all=new Float32Array(n*ch);
          for(let c=0;c<ch;c++)all.set(b.getChannelData(c),c*n);
          onBlock(s,all,ch,n,b.sampleRate,e.playbackTime-n/b.sampleRate);
        };
      }catch{s.sp=null}
    });
  }
  function configureAudio(s,sampleRate,numberOfChannels){
    if(s.apicking)return;
    s.apicking=true;
    const base={sampleRate,numberOfChannels,bitrate:128000};
    const list=s.vp8?[{...base,codec:'opus'}]:[{...base,codec:'mp4a.40.2'},{...base,codec:'opus'}];
    (async()=>{
      for(const c of list){try{if((await AudioEncoder.isConfigSupported(c)).supported)return c}catch{}}
      return null;
    })().then(cfg=>{
      if(session!==s||!cfg)return;
      try{
        const enc=new AudioEncoder({
          error(){if(session===s){try{enc.close()}catch{}s.aenc=null;s.aq=[];s.abytes=0}},
          output(chunk,meta){
            if(session!==s)return;
            if(meta?.decoderConfig)s.aconfig=meta.decoderConfig;
            s.aq.push(chunk);s.abytes+=chunk.byteLength;
          }
        });
        enc.configure(cfg);
        s.aenc=enc;s.acodec=cfg.codec==='opus'?'opus':'aac';s.arate=sampleRate;s.achannels=numberOfChannels;
      }catch{}
    });
  }
  function frame(state,now){
    if(state!==mode){
      const old=mode;mode=state;
      if(state==='play'){
        if(old!=='pause'){clear();hadError=false;show('')}
        if(session?.legacy)clear();
        if(session)session.last=0;
      }else if(state==='pause'||state==='over'){
        if(session?.legacy&&session.rec.state==='recording')session.rec.stop();
        const g=session?.segs?.[session.segs.length-1];if(g&&g.a1===Infinity)g.a1=session.actx.currentTime;
        if(!busy&&!hadError)show('');
      }else{clear();hadError=false;show(state==='cooling'?'Replay paused while the phone cools.':'');return}
    }
    if(mode!=='play'||hadError||document.hidden||!enabled)return;
    if(!session)start();
    const s=session;if(!s)return;
    if(s.legacy){if(performance.now()-s.started>=15000)legacy();return}
    if(Math.abs(canvas.width/canvas.height-s.aspect)>.05){start();return}
    if(!s.encoder||s.encoder.state!=='configured')return;
    if(s.last&&now-s.last<interval-1||s.encoder.encodeQueueSize>=2)return;
    s.time+=s.last?now-s.last:interval;s.last=now;
    if(s.actx&&s.segs&&(!s.segs.length||s.segs[s.segs.length-1].a1!==Infinity)){s.segs.push({a0:s.actx.currentTime,r0:s.time,a1:Infinity});if(s.segs.length>40)s.segs.shift()}
    const keyFrame=s.time-s.key>=GOP;
    if(keyFrame)s.key=s.time;
    let f;
    try{
      f=new VideoFrame(canvas,{timestamp:Math.round(s.time*1000),duration:Math.round(interval*1000)});
      s.encoder.encode(f,{keyFrame});
    }catch{open(s)}finally{f?.close()}
  }
  async function build(s){
    let timer;
    try{
      const timeout=new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('Encoder timeout')),5000));
      if(s.legacy)return await Promise.race([s.done,timeout]);
      await Promise.race([Promise.all([s.encoder.flush(),s.aenc&&s.aenc.state==='configured'?s.aenc.flush().catch(()=>{}):null]),timeout]);
      if(!s.frames.length)throw Error('No frames');
      const {width,height,vp8}=s,lib=vp8?WebMMuxer:Mp4Muxer,base=s.frames[0].timestamp;
      // Sound starts at the block nearest the first picture, so it is never more than half a block (about 10 ms) off.
      let audio=[];
      if(s.aq.length&&(s.aconfig||s.acodec==='opus')){
        let i=s.aq.findIndex(c=>c.timestamp>=base);
        if(i>0&&base-s.aq[i-1].timestamp<s.aq[i].timestamp-base)i--;
        if(i>=0&&Math.abs(s.aq[i].timestamp-base)<120000)audio=s.aq.slice(i);
      }
      const target=new lib.ArrayBufferTarget();
      const opts={target,video:{codec:vp8?'V_VP8':'avc',width,height,frameRate:fps},...(vp8?{}:{fastStart:'in-memory'})};
      if(audio.length)opts.audio={codec:vp8?'A_OPUS':s.acodec,numberOfChannels:s.achannels,sampleRate:s.arate};
      const mux=new lib.Muxer(opts);
      const abase=audio.length?audio[0].timestamp:0;
      let ai=0,first=true,afirst=true;
      const addAudio=c=>{
        let meta;
        if(afirst){
          afirst=false;
          const dc=s.aconfig?{...s.aconfig}:{codec:s.acodec==='opus'?'opus':'mp4a.40.2',sampleRate:s.arate,numberOfChannels:s.achannels};
          if(vp8&&!dc.description)dc.description=opusHead(s.achannels,s.arate);
          meta={decoderConfig:dc};
        }
        mux.addAudioChunk(c,meta,c.timestamp-abase);
      };
      for(const chunk of s.frames){
        const t=chunk.timestamp-base;
        while(ai<audio.length&&audio[ai].timestamp-abase<=t)addAudio(audio[ai++]);
        mux.addVideoChunk(chunk,first&&s.config?{decoderConfig:s.config}:undefined,t);first=false;
      }
      const end=s.frames[s.frames.length-1].timestamp-base+interval*1000;
      while(ai<audio.length&&audio[ai].timestamp-abase<end)addAudio(audio[ai++]);
      mux.finalize();
      return new Blob([target.buffer],{type:vp8?'video/webm':'video/mp4'});
    }finally{clearTimeout(timer)}
  }
  function opusHead(channels,rate){
    const b=new Uint8Array(19),v=new DataView(b.buffer);
    b.set([79,112,117,115,72,101,97,100]);b[8]=1;b[9]=channels;v.setUint16(10,312,true);v.setUint32(12,rate,true);
    return b;
  }
  async function android(file){
    const call=(method,data={})=>window.Capacitor.nativePromise('NebulaReplay',method,data);
    await call('begin',{mime:file.type,size:file.size});
    try{
      for(let off=0;off<file.size;off+=131072){
        const data=await new Promise((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;
          reader.readAsDataURL(file.slice(off,off+131072));
        });
        await call('append',{data,offset:off});
      }
      const result=await call('finish');
      return result.gallery?'Saved to Movies / Nebula Swarm':result.cancelled?'Save cancelled.':'Saved to the selected folder.';
    }catch(e){try{await call('cancel')}catch{}throw e}
  }
  async function save(){
    if(busy)return;
    if(mode==='cooling')return show('Replay paused while the phone cools.');
    if(mode==='off')return show('Enable Replay recording in Display & Graphics before playing.');
    if(!enabled)return show('Replay recording is off.');
    if(!session||mode==='play')return show('Play a few seconds and pause to save.');
    busy=true;show('');
    let status='Could not prepare video. Play a few more seconds and retry.';
    try{
      const blob=await build(session);
      if(!blob.size||!['video/mp4','video/webm'].includes(blob.type))throw Error('Empty clip');
      const file=new File([blob],'Nebula-Swarm-'+Date.now()+'.'+blob.type.slice(6),{type:blob.type});
      const cap=window.Capacitor;
      if(cap?.getPlatform?.()==='android'){
        status='Android save failed. Check free space and the NebulaReplay plugin.';
        if(!cap.isPluginAvailable?.('NebulaReplay')){status='This app needs the NebulaReplay Android update.';return}
        status=await android(file);return;
      }
      if(navigator.canShare?.({files:[file]})){
        try{await navigator.share({files:[file],title:'Nebula Swarm'});status='Clip shared.';return}
        catch(e){if(e.name==='AbortError'){status='Sharing cancelled.';return}}
      }
      const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
      status='Download requested. Check Downloads.';
    }catch(e){console.warn('Replay save:',e.message)}
    finally{busy=false;show(status)}
  }
  for(const [id,after] of [['nsxClip1','chalBtn'],['nsxClip2','resume']]){
    const ref=document.getElementById(after);if(!ref)continue;
    const b=document.createElement('button'),label=document.createElement('small');
    b.id=id;b.type='button';b.className='btn ghost';b.onclick=save;
    label.setAttribute('role','status');label.style.cssText='color:white;line-height:1.25;white-space:normal';
    ref.after(b,label);buttons.push([b,label]);
  }
  show('');
  // Test hook: what the recorder is using now (no effect on play).
  const info=()=>{const s=session;return s?{legacy:!!s.legacy,codec:s.cfg?.codec,hw:s.cfg?.hardwareAcceleration,size:s.width+'x'+s.height,fps,
    frames:s.frames?.length||0,segs:s.segs?.length||0,videoBytes:s.bytes,audio:s.acodec||null,audioChunks:s.aq?.length||0,
    span:s.frames?.length?(s.frames[s.frames.length-1].timestamp-s.frames[0].timestamp)/1e6:0}:null};
  return {frame(state,now){try{frame(state,now)}catch{fail()}},save,ready:()=>!!session&&!busy,info,build:()=>session&&build(session)};
};
