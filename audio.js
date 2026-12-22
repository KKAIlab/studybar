(()=>{
'use strict';
let ctx,stream,node,src,rec=[],data,player,cancelPlay,worker,current,serial=0,seq=0;
const error=s=>new Error(s);
function closeMic(){
 if(node){node.port.onmessage=null;node.disconnect();node=null}
 if(src){src.disconnect();src=null}
 if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
}
function stop(){
 serial++;closeMic();data=null;rec=[];
 if(cancelPlay)cancelPlay();
 if(current){current.reject(error('中止しました。'));current=null;worker?.terminate();worker=null}

}
async function start(cb){
 const id=serial;
 if(!webAudio)throw error(LESSON.lang==='en'?'Recording is unavailable in this browser. If Lockdown Mode is on, open this page in Safari, turn Lockdown Mode off for this website, and reload.':'このブラウザでは録音できません。ロックダウンモードをお使いの場合は、Safari で開き、このサイトだけロックダウンモードをオフにして再読み込みしてください。');
 if(!isSecureContext||!navigator.mediaDevices?.getUserMedia)throw error('HTTPSで開き、マイクを利用できるブラウザをお使いください。');
 try{
  unlock();const c=ctx;
  await c.resume();if(serial!==id)return;
  const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1},video:false});
  if(serial!==id){mic.getTracks().forEach(t=>t.stop());return}
  stream=mic;
  await c.audioWorklet.addModule('./pcm.js');if(serial!==id)return;
  node=new AudioWorkletNode(c,'studybar-capture');src=c.createMediaStreamSource(mic);
  let len=0;
  node.port.onmessage=({data:v})=>{
    if(id!==serial||!stream)return;
    let sq=0;for(const x of v)sq+=x*x;rec.push(v);len+=v.length;
    cb(Math.min(1,Math.sqrt(sq/v.length)*7),len/c.sampleRate);
  }; src.connect(node);node.connect(c.destination);
 }catch(e){
  if(id!==serial)return;
  closeMic();
  if(['NotAllowedError','SecurityError'].includes(e.name))throw error('ブラウザの設定でマイクを許可してから、もう一度お試しください。');
  if(e.name==='NotFoundError')throw error('マイクを接続してから再度お試しください。');
  throw error('録音の準備ができませんでした。ほかのアプリがマイクを使用していないか確認してください。');
 }
}
async function finish(){
 closeMic();let id=serial,rate=ctx.sampleRate;
 let size=rec.reduce((n,v)=>n+v.length,0);
 if(size/rate<0.65){rec=[];throw error('録音が短すぎます。一文を読み終えてから止めてください。')}
 const offline=new OfflineAudioContext(1,Math.ceil(size*16000/rate),16000),b=offline.createBuffer(1,size,rate),s=offline.createBufferSource();
 let n=0;for(const v of rec){b.copyToChannel(v,0,n);n+=v.length}rec=[];
 s.buffer=b;s.connect(offline.destination);s.start();
 const v=(await offline.startRendering()).getChannelData(0);if(id!==serial)return;
 let first=-1,last=0,count=0,peak=0;
 for(let i=0;i<v.length;i+=320){let sum=0;for(let j=i;j<i+320&&j<v.length;j++){sum+=v[j]*v[j];peak=Math.max(peak,Math.abs(v[j]))}
 if(sum/320>0.000025){count++;if(first===-1)first=i;last=i+320}}
 if(count<8||peak<.014)throw error('声が十分に聞こえません。マイクに近づいて録音し直してください。');
 data=v.slice(Math.max(0,first-3200),last+4000);
 const gain=Math.min(12,.87/peak);for(let i=0;i<data.length;i++)data[i]*=gain;
}
function playSound(p){
 return new Promise((resolve,reject)=>{
  player=p;const clear=()=>{player=null;cancelPlay=null;p.onended=p.onerror=null};
  cancelPlay=()=>{p.pause?p.pause():p.stop();clear();resolve()};
  p.onended=()=>{clear();resolve()};p.onerror=()=>{clear();reject(error('音声を再生できませんでした。もう一度お試しください。'))};
  if(p.play)p.play().catch(()=>p.onerror?.());else p.start();
 })
}
const AudioEngine=window.AudioContext||window.webkitAudioContext;
// iPhone のロックダウンモードなど、Web Audio がない環境では <audio> で再生する
const webAudio=!!(AudioEngine&&window.OfflineAudioContext&&window.AudioWorkletNode);
let clipPlayer;
function clip({track,span:[from,len]},rate=1){
 const a=clipPlayer??=new Audio(),end=from+len;
 a.src='./voice/'+track+'.mp3?edition=dec22g#t='+from+','+end;
 a.onloadedmetadata=()=>{a.playbackRate=rate||1;if(Math.abs(a.currentTime-from)>.3)a.currentTime=from};
 const timer=setInterval(()=>{if(player===a&&!a.seeking&&a.currentTime>=end-.03){a.pause();a.onended?.()}},25);
 return playSound(a).finally(()=>clearInterval(timer))
}
let bus;
function unlock(){
 if(!AudioEngine)return;
 if(!ctx||ctx.state==='closed'){
   ctx=new AudioEngine();
   bus=ctx.createGain();bus.connect(ctx.destination);
 }
 if(ctx.state!=='running')ctx.resume().catch(()=>{});
}
function restore(buf){unlock(); data=buf}
function take(){return data}
function piece(it,a,b){
 const phrases=it.phrases.slice(a,b);
 const text=phrases.map(v=>v[0]).join(LESSON.lang==='en'?' ':''),kana=phrases.map(v=>v[1]).join('');
 if(it.custom)return {text,kana,phrases,custom:true};
 const clean=t=>norm(t),pos=clean(it.phrases.slice(0,a).map(v=>v[0]).join('')).length;
 const end=pos+clean(text).length;
 let offset=0,begin=Infinity,stop=0;
 for(const [str,[t,d]] of it.parts){
  let next=offset+clean(str).length;
  if(next>pos&&offset<end){begin=Math.min(begin,t);stop=t+d}
  offset=next;
 }
 return {text,kana,phrases,section:it.section,track:it.track,span:stop?[begin,stop-begin]:it.span}
}
const memory=new Map();
async function decoded(track){
 if(!memory.has(track)){
  if(memory.size>=2)memory.delete(memory.keys().next().value);
  memory.set(track,(async()=>{
    const res=await fetch('./voice/'+track+'.mp3?edition=dec22g');
    if(!res.ok)throw error('音声を読み込めません。');
    const off=new OfflineAudioContext(1,1,24000);
    return (await off.decodeAudioData(await res.arrayBuffer())).getChannelData(0);
  })().catch(e=>{memory.delete(track);throw e}));
 }
 return memory.get(track);
}
async function signal(item){
 const bank=await decoded(item.track),[a,d]=item.span;
 return bank.subarray(Math.round(a*24000),Math.round((a+d)*24000));
}
function sound(arr,rate=1,sr=16000){
 unlock();
 const b=ctx.createBuffer(1,arr.length,sr);b.copyToChannel(arr,0);
 const s=ctx.createBufferSource();s.buffer=b;s.playbackRate.value=rate||1;
 bus.gain.cancelScheduledValues(ctx.currentTime);bus.gain.value=1;
 s.connect(bus);return playSound(s)
}
async function sample(item,rate=1){
 const id=serial;unlock();
 if(LESSON.local||item.custom)return speak(item.text,rate);
 if(!webAudio)return clip(item,rate);
 const arr=await signal(item);if(id!==serial)return;
 return sound(arr,rate,24000);
}
async function play(){if(!data)throw error('先に録音してください。');return sound(data)}
function cue(){
 if(!webAudio)return Promise.resolve();
 const x=new Float32Array(3100);
 for(let i=0;i<x.length;i++)x[i]=.14*Math.sin(2*Math.PI*(i<1500?660:880)*i/16000)*Math.sin(Math.PI*(i%1550)/1550)**2;
 return sound(x)
}
async function announce(n){
 const en=LESSON.lang==='en',lang=en?'en':'ja';
 if(window.speechSynthesis?.getVoices().some(v=>v.localService&&v.lang.startsWith(lang)))return speak(en?n+' points':n+'点です。',1,lang).catch(()=>{});
 return cue()
}
async function fade(){
 if(!ctx||!player)return;
 const id=serial;
 bus.gain.setTargetAtTime(0,ctx.currentTime,.35);
 await new Promise(r=>setTimeout(r,1450));
 if(serial===id){cancelPlay?.();bus.gain.cancelScheduledValues(ctx.currentTime);bus.gain.value=1}
}
function pitch(arr,sr=16000){
 // Normalized difference at 8 kHz. Silence and unvoiced frames stay blank.
 if(!arr?.length)return [];
 const v=new Float32Array(Math.floor(arr.length/(sr/8000))),result=[];
 for(let i=0;i<v.length;i++)v[i]=(arr[i*(sr/8000)]+arr[i*(sr/8000)+1])*.5;
 const dist=new Float32Array(118);
 for(let o=0;o+357<v.length;o+=Math.max(160,Math.ceil(v.length/400))){
   let vol=0;
   for(let j=0;j<240;j++)vol+=v[o+j]**2;
   if(vol<.009){result.push(0);continue}
   let total=0,hz=0;
   for(let k=1;k<118;k++){
     let d=0;
     for(let j=o;j<o+240;j++)d+=(v[j]-v[j+k])**2;
     total+=d;dist[k]=d*k/(total||1);
     if(k>18&&dist[k-1]<.21&&dist[k-1]<dist[k]){hz=Math.round(8000/(k-1));break}
   }
   result.push(hz)
 }
 return result
}
const reference=async item=>LESSON.local||item.custom?[]:pitch(await signal(item),24000);
async function offline(cb){
 if(!('serviceWorker' in navigator)||!('caches' in window))throw error('このブラウザでは保存できません。');
 const reg=await navigator.serviceWorker.register('./sw.js');
 const ready=await navigator.serviceWorker.ready;
 return new Promise((res,rej)=>{
   const ch=new MessageChannel();
   ch.port1.onmessage=({data:d})=>{if(d.error){ch.port1.close();rej(error('保存に失敗しました。通信と空き容量をご確認ください。'))}else{cb(d.p);if(d.p===100){ch.port1.close();res()}}};
   ready.active.postMessage('save',[ch.port2])
 })
}
function speak(text,rate,lang='ja'){
 return new Promise((resolve,reject)=>{
   const speech=window.speechSynthesis;
   const voice=speech?.getVoices().find(v=>v.localService&&v.lang.startsWith(lang));
   if(!voice)return reject(error('端末に日本語の音声を追加してください。'));
   const msg=new SpeechSynthesisUtterance(text);msg.voice=voice;msg.lang=lang==='en'?'en-US':'ja-JP';msg.rate=.9*(rate||1);
   const end=()=>{cancelPlay=null;msg.onend=null;msg.onerror=null};
   cancelPlay=()=>{end();speech.cancel();resolve()};
   msg.onend=()=>{end();resolve()};msg.onerror=()=>{end();reject(error('端末の日本語音声を確認してください。'))};speech.speak(msg)
 });
}
function recognize(status){
 return new Promise((res,rej)=>{
  if(!worker)worker=new Worker('./recognize.js?edition=jr29',{type:'module'});
  const id=++seq;
  const fail=e=>{clearTimeout(timer);current=null;worker?.terminate();worker=null;rej(e)};
  const timer=setTimeout(()=>fail(error('読み込みに時間がかかっています。通信環境を確認し、もう一度採点してください。')),360000);
  current={reject:fail};worker.onerror=()=>fail(error('認識モデルを読み込めません。最新のブラウザで再試行してください。'));
  worker.onmessage=({data:v})=>{if(!current||v.id!==id)return;if(v.status)return status(v.status);if(v.error)return fail(error(v.error));
    current=null;clearTimeout(timer);res(v.text)};
  worker.postMessage({id,samples:data,language:LESSON.lang});
 });
}
const norm=t=>t.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const lex={...LESSON.lex,'精神':'せいしん','生死':'せいし','精巣':'せいそう','清掃':'せいそう','脂肪さん':'しぼうさん','油脂':'ゆし','異状':'いじょう','次に':'つぎに','遺伝子':'いでんし','精子の数':'せいしのかず','二つ':'ふたつ','伸ばす':'のばす','精子形成':'せいしけいせい','正常':'せいじょう','お話します':'おはなしします','お話':'おはなし','話し':'はなし','2つ':'ふたつ','割り合い':'わりあい','皆さん':'みなさん','エロブル4':'えろぶるふぉー','エロブルよん':'えろぶるふぉー','遺伝し':'いでんし','静止':'せいし','生殖':'せいしょく','優位':'ゆうい','見られ':'みられ','異状':'いじょう','伸す':'のばす','聞かせ':'きかせ','二つ':'ふたつ'};
const table=new Map(Object.entries(lex).filter(([k,v])=>v&&norm(k)).map(([k,v])=>[norm(k),norm(v)]));
const pattern=new RegExp([...table.keys()].sort((a,b)=>b.length-a.length).join('|')||'(?!)','gu');
function kana(t){
 t=norm(t);
 if(LESSON.lang==='en')return t;
 return t.replace(pattern,w=>table.get(w))
}
function align(item,heard){
 const a=kana(item.text),b=kana(heard),m=a.length,n=b.length;
 const d=Array.from({length:m+1},(_,i)=>Array.from({length:n+1},(_,j)=>i+j));
 for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]!==b[j-1]));
 const edits=[];let i=m,j=n;
 while(i||j){
  if(i&&j&&d[i][j]===d[i-1][j-1]+(a[i-1]!==b[j-1])){edits.push([i-1,b[j-1],a[i-1]!==b[j-1]]);i--;j--}
  else if(i&&d[i][j]===d[i-1][j]+1){edits.push([--i,'',true])}else{edits.push([Math.max(0,i-1),b[--j],true])}
 }
 edits.reverse();
 const errors=[],missed=[];let offset=0;
 item.phrases.forEach(([word,read],at)=>{
   const key=kana(word),end=offset+key.length;
   const chunk=edits.filter(x=>x[0]>=offset&&x[0]<end);
   if(chunk.some(x=>x[2])){
    const heard=chunk.map(x=>x[1]).join('');
    errors.push({at,type:!heard?'脱落':heard.length>key.length?'追加':'置換',expected:word,heard});
    missed.push(word)
   }
   offset=end
 });
 return {value:Math.max(0,1-d[m][n]/Math.max(m,n)),missed,errors}
}
async function score(item,status){
 if(!data)throw error('先に録音してください。');
 let transcript=await recognize(status);
 if(!transcript||/ご視聴ありがとうございました|字幕視聴|^\[.*\]$/.test(transcript))throw error('音声を聞き取れませんでした。雑音の少ない場所で再録音してください。');
 let {value,missed,errors}=align(item,transcript),score=Math.round(100*value);
 let message=score>=90?'お手本に近い読み上げです。次の文にも挑戦しましょう。':score>=55?'録音と見本を聴き比べて、示された語を確認しましょう。':'文を確認し、ゆっくり一文ずつ読んでみましょう。';
 return {score,missed,transcript,message,errors}
}
window.SB={unlock,restore,take,reference,pitch,piece,announce,fade,offline,cue,start,finish,score,sample,play,stop};
})();
