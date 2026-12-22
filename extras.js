(()=>{
'use strict';
const deck=window.LESSON;
const key='studybar.local.talk.v1';
const clean=t=>t.replace(/[<>&"'\x00-\x1f]/g,'').trim();
function build(text,title){
 const items=[];
 const lines=text.replace(/\r/g,'').split(/\n|(?<=[。！？])/u).map(s=>clean(s.replace(/^[#*> -]+/,'').replace(/[*_]/g,''))).filter(Boolean);
 if(!lines.length||!lines.some(x=>/[あ-んァ-ン一-龠]/.test(x)))throw Error('日本語の原稿を入力してください。');
 if(lines.length>120||lines.some(l=>l.length>120))throw Error('120文まで、1文120文字以内に区切ってください。');
 for(const text of lines){
   const seg=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter('ja',{granularity:'word'}).segment(text)].filter(x=>x.isWordLike).map(x=>x.segment):text.split(/[。！？、　 ]/).filter(Boolean);
   if(!seg.length)continue;
   const phrases=seg.map(w=>[w,deck.lex[w]||w]);
   const ruby=phrases.some(([w,r])=>w!==r)?text.replace(/([一-龠]+|ELOVL4)/gu,w=>deck.lex[w]?'<ruby>'+w+'<rt>'+deck.lex[w]+'</rt></ruby>':w):text;
   items.push({text,kana:text,ruby,phrases,section:'第'+(Math.floor(items.length/3)+1)+'部',custom:true,track:items.length+1,tip:'自分の原稿 ・ 端末の日本語音声を使用します。'});
 }
 if(!items.length)throw Error('本文が見つかりません。');
 return {title:clean(title)||'自分の原稿',items};
}
let saved;
try{saved=JSON.parse(localStorage.getItem(key));}catch{}
const active=location.hash==='#practice'&&saved?.text;
if(active){
 try{
 const alt=build(saved.text,saved.title);deck.items=alt.items;deck.title=alt.title;deck.local=true;deck.url='#';
 }catch{}
}
if('speechSynthesis' in window)window.speechSynthesis.getVoices();
function mount(){
 const panel=document.createElement('dialog');panel.id='local-editor';
 panel.innerHTML='<form method="dialog"><button style="float:right">閉じる</button></form><h2>自分の原稿</h2><p>原稿はこのブラウザ内に保存します。サーバーには送りません。見本の読み上げには端末内の日本語音声が必要です。デモ教材のみ、収録済みの音声と読み仮名が付いています。</p><input id="lt" placeholder="タイトル" maxlength="60" aria-label="タイトル"><textarea id="lc" placeholder="日本語の原稿を貼り付ける" aria-label="原稿" rows="7"></textarea><input type="file" id="lf" accept=".txt,.md,text/plain,text/markdown"><p role="status" id="lerr"></p><button id="lg">保存して練習</button> <button id="ld">原稿を削除</button> <button id="lr">ELOVL4 に戻る</button>';
 const style=document.createElement('style');
 style.textContent='#local-editor{margin:auto;inset:0;padding:22px;max-width:min(92vw,480px);width:100%;max-height:88dvh;overflow:auto;background:#fffcf5;color:#163a37;border:1px solid #b5c8bd;border-radius:17px;font-size:14px;text-align:left}#local-editor::backdrop{background:#1237}#local-editor p{margin:14px 0;line-height:1.7}#local-editor input,#local-editor textarea{display:block;box-sizing:border-box;width:100%;margin:10px 0;font:inherit;color:inherit;background:white;border:1px solid #b5c8bd;padding:10px;border-radius:9px}#local-editor button,.local-btn{min-height:40px;padding:6px 12px;border-radius:14px;background:#f1f3eb;color:#135248;margin:4px;border:1px solid #c7d9cb;font-size:13px}#local-editor #lg{background:#135248;color:white}#lerr{color:#922c19}';
 document.head.append(style);document.body.append(panel);
 const q=id=>panel.querySelector('#l'+id);
 q('t').value=saved?.title||'';q('c').value=saved?.text||'';q('d').hidden=!saved;
 q('f').onchange=async()=>{const f=q('f').files[0];if(!f)return;if(f.size>65000)return q('err').textContent='65 KB 以下のテキストを選択してください。';q('c').value=await f.text();q('t').value=f.name.replace(/\.[^.]+$/,'').slice(0,60)};
 const go=hash=>{SB.stop();location.hash=hash;location.reload()};
 q('g').onclick=()=>{try{const text=q('c').value,title=q('t').value;build(text,title);localStorage.removeItem("studybar-private:session");localStorage.setItem(key,JSON.stringify({text,title}));go('practice')}catch(e){q('err').textContent=e.message}};
 q('r').onclick=()=>go('');
 q('d').onclick=()=>{if(confirm('この端末の原稿と対応する練習記録を削除しますか？')){localStorage.removeItem(key);Object.keys(localStorage).filter(k=>k.startsWith('studybar-private:')).forEach(k=>localStorage.removeItem(k));go('')}};
 const btn=document.createElement('button');btn.className='local-btn';btn.textContent=deck.local?'原稿を変更・教材に戻る':'自分の原稿で練習';
 btn.onclick=()=>panel.showModal();(document.querySelector('footer')||document.body).append(btn);
}
window.addEventListener('DOMContentLoaded',mount);
})();
