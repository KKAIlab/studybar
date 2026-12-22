import {pipeline,env} from './vendor/transformers.js';
env.allowRemoteModels=false;
env.allowLocalModels=true;
env.localModelPath=new URL('./',self.location.href).href;
env.backends.onnx.wasm.numThreads=1;
env.backends.onnx.wasm.wasmPaths=new URL('./vendor/',self.location.href).href;
env.backends.onnx.wasm.proxy=false;
env.useBrowserCache=true;
let engine;
const send=(id,data)=>self.postMessage({id,...data});
self.onmessage=async({data:{samples,id,language}})=>{
 try{
   if(!engine){
     const sizes={};
     send(id,{status:'音声認識を準備中（初回は約65 MB）'});
     engine=await pipeline('automatic-speech-recognition','model',{dtype:'q8',device:'wasm',progress_callback:p=>{
       if(p.status==='progress'&&p.loaded){sizes[p.file]=p.loaded;send(id,{status:'モデルを読み込み中　'+(Object.values(sizes).reduce((a,b)=>a+b,0)/1048576).toFixed(1)+' MB'});}
     }});
   }
   send(id,{status:'端末内で音声を聞き取っています…'});
   const out=await engine(samples,{language:language==='en'?'english':'japanese',task:'transcribe',return_timestamps:false,chunk_length_s:25,stride_length_s:3,max_new_tokens:220,do_sample:false});
   send(id,{text:out.text.trim()});
 }catch(e){console.error('Recognition',e);send(id,{error:'音声認識を開始できませんでした。通信環境と端末の空きメモリを確認して再試行してください。'});}
};
