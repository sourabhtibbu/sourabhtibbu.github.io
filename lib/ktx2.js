// Phone-native compressed textures (1.8.6). A model listed in models/tex/list.js takes its pictures from small .ktx2
// files that stay compressed in graphics memory (ETC2 on phones, BC7 on PCs): 4 to 8 times less memory, no JPEG decoding
// and no mipmap work on the main thread. The original pictures stay inside the .glb files. If the device has no
// suitable format, or anything fails or takes too long, the original picture is used instead.
// Test switch: add ?ktx=0 to the address to use the originals only.
window.createNebulaKTX=function(renderer,list){
  const gl=renderer.getContext(),has=n=>!!gl.getExtension(n);
  // transcoder format numbers come from basis_transcoder: ETC1 0, BC7 7
  // Computers without a graphics chip unpack compressed pictures in software at every draw (seconds per frame, 1.8.7
  // test), so they use the originals too. ?ktx=1 skips this check, for tests.
  let soft=false;try{const x=gl.getExtension('WEBGL_debug_renderer_info');
    soft=!/[?&]ktx=1/.test(location.search)&&/swiftshader|llvmpipe|softpipe|basic render/i.test(x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):'')}catch(e){}
  const fmt=soft||/[?&]ktx=0/.test(location.search)||!renderer.capabilities.isWebGL2||!window.Worker||!window.WebAssembly?null
    :has('WEBGL_compressed_texture_etc')?{name:'ETC2',basis:0,three:THREE.RGB_ETC2_Format}
    :has('EXT_texture_compression_bptc')?{name:'BC7',basis:7,three:THREE.RGBA_BPTC_Format}:null;
  const stats={format:fmt?fmt.name:'originals',ok:0,fallback:0,errors:[]};
  let worker=null,seq=0,idle=0,starting=null,quiet=0,watch=0,off=false;const waiting=new Map();
  // Runs inside the worker: unpack one .ktx2 file into GPU blocks, all mip levels.
  function body(){
    let ready;
    self.onmessage=e=>{const m=e.data;
      if(m.wasm){ready=new Promise((res,rej)=>{const mod={wasmBinary:m.wasm,onRuntimeInitialized:()=>{mod.initializeBasis();self.postMessage({up:1});res(mod)},onAbort:rej};BASIS(mod)});return}
      ready.then(B=>{const f=new B.KTX2File(new Uint8Array(m.data));
        try{
          if(!f.isValid()||!f.startTranscoding())throw Error('bad ktx2 file');
          const mips=[];
          for(let i=0;i<f.getLevels();i++){const L=f.getImageLevelInfo(i,0,0),d=new Uint8Array(f.getImageTranscodedSizeInBytes(i,0,0,m.basis));
            if(!f.transcodeImage(d,i,0,0,m.basis,0,-1,-1))throw Error('transcode failed');
            mips.push({data:d,width:L.origWidth,height:L.origHeight})}
          self.postMessage({id:m.id,mips},mips.map(x=>x.data.buffer));
        }finally{f.close();f.delete()}
      }).catch(err=>self.postMessage({id:m.id,error:String(err&&err.message||err)}))};
  }
  const get=(u,t)=>fetch(u).then(r=>{if(!r.ok)throw Error(u+' '+r.status);return r[t]()});
  function start(){
    if(starting)return starting;
    return starting=Promise.all([get('lib/basis/basis_transcoder.js','text'),get('lib/basis/basis_transcoder.wasm','arrayBuffer')]).then(([js,wasm])=>{
      const url=URL.createObjectURL(new Blob([js+'\n('+body+')()'],{type:'application/javascript'}));
      const w=worker=new Worker(url);URL.revokeObjectURL(url);
      w.onmessage=e=>{quiet=0;const p=waiting.get(e.data.id);if(p){waiting.delete(e.data.id);e.data.error?p.rej(Error(e.data.error)):p.res(e.data.mips)}rest()};
      w.onerror=e=>giveUp(e.message||'worker error');
      w.postMessage({wasm},[wasm]);return w;
    }).catch(e=>{starting=null;throw e});
  }
  function stop(){if(worker)worker.terminate();worker=null;starting=null}
  function giveUp(why){stop();const all=[...waiting.values()];waiting.clear();all.forEach(p=>p.rej(Error(why)))}
  // If the unpacker says nothing for 4 s (a very busy device), use the originals for the rest of this session,
  // so loading never hangs on it.
  // Ticks are counted instead of clock time: while the page itself is blocked, no ticks pass.
  function guard(){if(watch)return;quiet=0;watch=setInterval(()=>{
    if(!waiting.size){clearInterval(watch);watch=0;return}
    if(++quiet>=16){off=true;giveUp('unpacker silent')}},250)}
  // The unpacker's own memory is given back once no model has loaded for a while.
  function rest(){clearTimeout(idle);idle=setTimeout(()=>{if(!waiting.size)stop()},20000)}
  function load(file){
    if(off)return Promise.reject(Error('unpacker silent'));
    let timer;
    const files=Promise.all([start(),get('models/tex/'+file,'arrayBuffer')]);
    const late=new Promise((_,rej)=>timer=setTimeout(()=>rej(Error('slow download: '+file)),15000));
    return Promise.race([files,late]).finally(()=>clearTimeout(timer)).then(([w,data])=>new Promise((res,rej)=>{
      if(off||w!==worker)return rej(Error('unpacker stopped'));
      clearTimeout(idle);const id=++seq;waiting.set(id,{res,rej});guard();w.postMessage({id,data,basis:fmt.basis},[data])})).then(mips=>{
      const t=new THREE.CompressedTexture(mips,mips[0].width,mips[0].height,fmt.three,THREE.UnsignedByteType);
      t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;
      t.flipY=false;t.generateMipmaps=false;t.needsUpdate=true;return t});
  }
  // A GLTFLoader for one model, or null when the model has no compressed pictures (use the normal loader then).
  function loader(model){
    const files=fmt&&!off&&list&&list[model];if(!files)return null;
    const L=new THREE.GLTFLoader();
    // first in line, so it is asked before the loader's own WebP reader
    L.pluginCallbacks.unshift(parser=>{
      const me={name:'NS_ktx2',loadTexture(i){
        const def=parser.json.textures[i],webp=def.extensions&&def.extensions.EXT_texture_webp,file=files[webp?webp.source:def.source];
        if(!file)return null;
        return load(file).then(t=>{stats.ok++;parser.associations.set(t,{type:'textures',index:i});return t},err=>{
          stats.fallback++;if(stats.errors.length<20)stats.errors.push(String(err.message));
          return parser._invokeOne(x=>x!==me&&x.loadTexture&&x.loadTexture(i))});
      }};return me});
    return L;
  }
  return {loader,stats};
};
