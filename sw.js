const VERSION='studybar-jr-20261222g';
const URLS=['./','./index.html','./audio.js','./slides.js',...Array.from({length:14},(_,i)=>'./slides/'+(i+1)+'.png'),'./ja.js','./en.js','./pcm.js','./recognize.js','./extras.js','./voice/ELOVL4-ja.m4a','./voice/ELOVL4-en.m4a','./voice/ELOVL4-en.mp3',...Array.from({length:17},(_,i)=>'./voice/ja'+(i+1)+'.mp3'),'./voice/ja29.mp3','./vendor/transformers.js','./vendor/ort-wasm-simd-threaded.jsep.mjs','./vendor/ort-wasm-simd-threaded.jsep.wasm','./model/config.json','./model/generation_config.json','./model/preprocessor_config.json','./model/tokenizer.json','./model/tokenizer_config.json','./model/onnx/decoder_model_merged_quantized.onnx','./model/onnx/encoder_model_quantized.onnx'];
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('studybar-jr-')&&k!==VERSION)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('message',e=>{
 if(e.data!=='save')return;
 const ch=e.ports[0];
 e.waitUntil((async()=>{
  try{
    const c=await caches.open(VERSION);
    for(let i=0;i<URLS.length;i++){
      const url=new URL(URLS[i],self.registration.scope);
      const res=await fetch(url,{cache:'reload'});
      if(!res.ok)throw Error('unavailable');
      await c.put(url,res);
      ch.postMessage({p:Math.floor(100*(i+1)/URLS.length)});
    }
    for(const k of await caches.keys())if(k.startsWith('studybar-jr-')&&k!==VERSION)await caches.delete(k);
  }catch{ch.postMessage({error:true})}
 })())
});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{
  const cache=await caches.open(VERSION);
  const hit=await cache.match(e.request,{ignoreSearch:true});
  if(hit&&e.request.headers.has('range')){
   const m=e.request.headers.get('range').match(/bytes=(\d+)-(\d*)/i);
   if(m){
    const b=await hit.arrayBuffer(),start=+m[1],end=m[2]?Math.min(+m[2],b.byteLength-1):b.byteLength-1;
    if(start>b.byteLength-1)return new Response(null,{status:416});
    return new Response(b.slice(start,end+1),{status:206,headers:{'Content-Range':'bytes '+start+'-'+end+'/'+b.byteLength,'Content-Type':hit.headers.get('Content-Type'),'Content-Length':end-start+1,'Accept-Ranges':'bytes'}})
   }
  }
  if(hit&&navigator.onLine===false)return hit; if(hit&&/\/(voice|vendor|model|slides)\//.test(e.request.url))return hit;
  try{const r=await fetch(e.request);if(r.status===200&&hit)await cache.put(e.request,r.clone());return r}
  catch{if(hit)return hit;throw Error('offline')}
 })());
});
