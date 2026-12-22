/* Public Journal Club. Numbered images are the figures embedded in the original presentation. */
window.JournalSlides=(()=>{
const figures=[[],[],[],[2],[3],[4],[5],[6],[7],[8],[9],[10],[11],[1],[12],[13],[14],[]];
const lines=[
['Testis-specific knockout of Elovl4 reduces sperm motility and fertility in male mice','Shuangli Wen et al.   ·   Scientific Reports 16, 4344 (2026)'],
['脂肪酸の炭素鎖を伸ばす酵素','ELOVL4 は炭素数26以上の脂肪酸の合成に関わる。','精巣では、こうした脂肪酸が精子の機能にどう関わるのか。'],
['全身での欠損では、新生児期に死亡する。','雄の生殖細胞で Elovl4 を欠損させたマウスを用い、成体の精子の機能を調べた。'],
['交配後の妊娠率は野生型の約30%から欠損群の約10%に低下した。'],
['精巣重量、精巣上体重量、体重に占める精巣重量の割合に有意差はなかった。'],
['欠損群では精子数が減り、運動率と移動速度も低下した。'],
['欠損群では頭部や尾部に異常を示す精子の割合が高かった。'],
['組織像と分化段階別のマーカーを照合すると、減数分裂以降の異常が目立つ。'],
['精細管の直径と上皮の厚さが減少し、精巣上体内の精子も少なかった。'],
['蛍光トレーサーの漏出は両群ともに認められなかった。'],
['免疫染色で、欠損群の精巣と精巣上体におけるタンパク質の減少を確認した。'],
['4種類の酵素が増加した。代償反応の可能性があるが、p値だけでは増加幅を比較できない。'],
['欠損群ではアラキドン酸、DPA、DHAが増加した。'],
['炭素数26〜30の多価不飽和脂肪酸は、欠損群でほぼ検出されなかった。'],
['精子運動に関わる遺伝子群と、複数のβディフェンシン遺伝子に発現の変化が見られた。'],
['公開データ GSE181426 から、雄の生殖器の7部位で発現を比較した。'],
['精巣のセルトリ細胞と精巣上体の主細胞で、発現する遺伝子が異なる。'],
['ご質問をお待ちしています。']
];
function slideHTML(page,title,caption,en){
 const f=figures[page-1],isFig=page>=4&&page<=17;
 const tag=isFig?'Wen et al.   /   Fig. '+(page-3):page<4?'Scientific Reports   /   2026':'Journal Club';
 const txt=page===1||!en?lines[page-1]:caption;
 return '<article class="folio '+(f.length?'graph':'typographic')+'" data-page="'+page+'" aria-label="'+title+'"><div class="folioHead"><span>'+tag+'</span><b>'+page+' / 18</b></div><h2>'+title+'</h2>'+
 (f.length?'<div class="images">'+f.map((src,i)=>'<img src="./slides/'+src+'.png" decoding="async" alt="'+title+' '+(i+1)+'">').join('')+'</div>':'')+
 '<div class="points">'+txt.map(x=>'<p>'+x+'</p>').join('')+'</div></article>'
}
return slideHTML
})();
