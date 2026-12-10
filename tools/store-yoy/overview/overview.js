
const S=__DATA__, M=__META__;
const fmt=n=>Math.round(n).toLocaleString('zh-TW'), pc=x=>(x>=0?'▲ ':'▼ ')+Math.abs(x*100).toFixed(1)+'%';
const lt=x=>x>=0.01?['up','成長']:x<=-0.01?['down','衰退']:['flat','持平'];
const gh=x=>x==null?'—':`<span class="${x>=0.01?'up':x<=-0.01?'down':''}">${pc(x)}</span>`;
const met=o=>({...o,atv:o.s/o.t,upt:o.q/o.t,price:o.s/o.q});
const comp=S.filter(s=>s.prev), nw=S.filter(s=>!s.prev);
function parts(a,b){const A=met(a),B=met(b),d=A.s-B.s,L=Math.log(A.s/B.s),p=k=>{const lr=Math.log(A[k]/B[k]);return Math.abs(L)>1e-9?d*lr/L:B.s*lr;};
  return {A,B,d,g:A.s/B.s-1,tx:p('t'),upt:p('upt'),price:p('price'),gt:A.t/B.t-1,gatv:A.atv/B.atv-1,gupt:A.upt/B.upt-1,gprice:A.price/B.price-1};}
comp.forEach(s=>s.x=parts(s.cur,s.prev));
const sum=k=>comp.reduce((a,s)=>a+s.cur[k],0), sumP=k=>comp.reduce((a,s)=>a+s.prev[k],0);
const T=parts({s:sum('s'),t:sum('t'),q:sum('q')},{s:sumP('s'),t:sumP('t'),q:sumP('q')});
// KPI
const card=(l,k,v,u,g,pv,lead)=>{const [c,t]=lt(g);return `<div class="kpi${lead?' kpi--lead':''}"><span class="tag" style="align-self:flex-start">${l}</span><div class="v num">${v}<small>${u}</small></div><div class="n num">${gh(g)}<span class="lt ${c}">${t}</span></div><div class="ly num">去年同期 ${pv}${u}</div></div>`;};
document.getElementById('kpis').innerHTML=[
  card('營業額','s',fmt(T.A.s),'元',T.g,fmt(T.B.s),true),
  card('交易筆數（來客）','t',fmt(T.A.t),'筆',T.gt,fmt(T.B.t)),
  card('客單價','atv',fmt(T.A.atv),'元',T.gatv,fmt(T.B.atv)),
  card('客單件數','upt',T.A.upt.toFixed(2),'件',T.gupt,T.B.upt.toFixed(2)),
  card('件單價','price',fmt(T.A.price),'元',T.gprice,fmt(T.B.price))].join('');
// 平日／假日
const wdOf=(o,g)=>({s:o[g].s/o[g].n,t:o[g].t/o[g].n,q:o[g].q/o[g].n,n:o[g].n});
comp.forEach(s=>{const A=s.dt,B=s.dtPrev;s.w={};['wd','we'].forEach(g=>{const a=wdOf(A,g),b=wdOf(B,g);s.w[g]={a,b,g:a.s/b.s-1,gt:a.t/b.t-1,gatv:(a.s/a.t)/(b.s/b.t)-1};});s.w.gap=s.w.we.g-s.w.wd.g;});
const agg=(g,prev)=>{const o={s:0,t:0,q:0,n:0};comp.forEach(s=>{const x=(prev?s.dtPrev:s.dt)[g];o.s+=x.s;o.t+=x.t;o.q+=x.q;o.n=x.n;});return o;};
const W={};['wd','we'].forEach(g=>{const a=agg(g),b=agg(g,true);W[g]={a:a.s/a.n,b:b.s/b.n,g:(a.s/a.n)/(b.s/b.n)-1,gt:(a.t/a.n)/(b.t/b.n)-1,gatv:(a.s/a.t)/(b.s/b.t)-1,ta:a.t/a.n};});
W.gap=W.we.g-W.wd.g;
const pp=x=>(x>=0?'+':'−')+Math.abs(x*100).toFixed(1)+' 個百分點';
const wcard=(l,v,g,pv,sub)=>{const [c,t]=lt(g);return `<div class="kpi"><span class="tag" style="align-self:flex-start">${l}</span><div class="v num">${fmt(v)}<small>元</small></div><div class="n num">${gh(g)}<span class="lt ${c}">${t}</span></div><div class="ly num">去年 ${fmt(pv)} 元・${sub}</div></div>`;};
document.getElementById('wk').innerHTML=[
  wcard('平日日均營業額',W.wd.a,W.wd.g,W.wd.b,`來客 ${pc(W.wd.gt)}`),
  wcard('假日日均營業額',W.we.a,W.we.g,W.we.b,`來客 ${pc(W.we.gt)}`),
  `<div class="kpi"><span class="tag" style="align-self:flex-start">假日 − 平日落差</span><div class="v num">${(W.gap*100>=0?'+':'−')+Math.abs(W.gap*100).toFixed(1)}<small>個百分點</small></div><div class="n">${W.gap<0?'假日掉得比較多':'平日掉得比較多'}</div><div class="ly">同期增減率相減</div></div>`,
  `<div class="kpi"><span class="tag" style="align-self:flex-start">假日／平日倍數</span><div class="v num">${(W.we.a/W.wd.a).toFixed(2)}<small>倍</small></div><div class="n num">去年 ${(W.we.b/W.wd.b).toFixed(2)} 倍</div><div class="ly">假日日均 ÷ 平日日均</div></div>`].join('');
const weWorse=comp.filter(s=>s.w.gap<=-0.01), wdWorse=comp.filter(s=>s.w.gap>=0.01);
const lostWe=comp.reduce((a,s)=>a+(s.w.we.a.s-s.w.we.b.s)*s.w.we.a.n,0), lostWd=comp.reduce((a,s)=>a+(s.w.wd.a.s-s.w.wd.b.s)*s.w.wd.a.n,0);
const big=[...comp].sort((a,b)=>a.w.gap-b.w.gap).slice(0,3);
const dayDiff=M.wdN!==M.wdNly||M.weN!==M.weNly, calEff=T.d-(lostWe+lostWd);
const wanS=x=>(x<0?'−':'+')+fmt(Math.abs(x)/1e4)+' 萬';
const calTxt=dayDiff?`今年平日 ${M.wdN} 天、假日 ${M.weN} 天，去年 ${M.wdNly}／${M.weNly} 天；同店差額 ${wanS(T.d)}中，天數差異約佔 <b>${wanS(calEff)}</b>，以日均計的差額約 ${wanS(lostWe+lostWd)}。`:'';
const sameDown=lostWe<0&&lostWd<0, chg=x=>`${x<0?'少':'多'} <b>${fmt(Math.abs(x))}</b> 元`;
const wtxt=`假日日均 ${gh(W.we.g)}、平日日均 ${gh(W.wd.g)}，${W.gap<0?'假日':'平日'}表現比${W.gap<0?'平日':'假日'}弱 <b>${Math.abs(W.gap*100).toFixed(1)} 個百分點</b>。${dayDiff?'扣掉天數差異後，':''}假日 ${M.weN} 天合計比去年${chg(lostWe)}，平日 ${M.wdN} 天合計${chg(lostWd)}${sameDown?`，假日佔總跌幅 ${(lostWe/(lostWe+lostWd)*100).toFixed(0)}%`:''}。假日來客 ${pc(W.we.gt)}、客單價 ${pc(W.we.gatv)}。${weWorse.length} 家假日表現比平日弱，落差最大：${big.map(s=>`${s.code} ${s.name}（平日 ${pc(s.w.wd.g)}、假日 ${pc(s.w.we.g)}）`).join('、')}。${wdWorse.length?`平日表現比假日弱的有 ${wdWorse.map(s=>`${s.code} ${s.name}`).join('、')}。`:''}`;
document.getElementById('wNote').innerHTML=wtxt+calTxt;
const vals=comp.flatMap(s=>[s.w.wd.g,s.w.we.g]), lo=Math.min(-0.2,Math.floor(Math.min(...vals)*20)/20), hi=Math.max(0.05,Math.ceil(Math.max(...vals)*20)/20);
const X=v=>(v-lo)/(hi-lo)*100;
const ticks=[];for(let v=lo;v<=hi+1e-9;v+=0.05)ticks.push(+v.toFixed(2));
const rowsW=[...comp].sort((a,b)=>a.w.gap-b.w.gap);
document.getElementById('db').innerHTML=rowsW.map(s=>{const a=X(s.w.wd.g),b=X(s.w.we.g);return `<div class="wdb-row"><span style="white-space:nowrap"><a href="${s.url}" style="color:var(--text-primary)">${s.code} ${s.name}</a></span><div class="wdb-track"><span class="zero" style="left:${X(0)}%"></span><span class="ln" style="left:${Math.min(a,b)}%;width:${Math.abs(a-b)}%"></span><span class="dot wd" style="left:${a}%" title="平日 ${pc(s.w.wd.g)}"></span><span class="dot we" style="left:${b}%" title="假日 ${pc(s.w.we.g)}"></span></div><span class="val"><span class="${s.w.gap<=-0.01?'down':s.w.gap>=0.01?'up':''}">${(s.w.gap>=0?'+':'−')+Math.abs(s.w.gap*100).toFixed(1)} pt</span></span></div>`;}).join('')+
  `<div class="wdb-axis"><span></span><div>${ticks.map(v=>`<span style="left:${X(v)}%">${v>0?'+':''}${Math.round(v*100)}%</span>`).join('')}</div><span></span></div>`;
document.getElementById('wtbl').innerHTML=`<thead><tr><th>門市</th><th>平日日均</th><th>平日同期</th><th>平日來客</th><th>假日日均</th><th>假日同期</th><th>假日來客</th><th>假日客單價</th><th>落差（pt）</th><th>假日／平日</th></tr></thead><tbody>`+
  rowsW.map(s=>`<tr><td><a href="${s.url}">${s.code} ${s.name}</a></td><td>${fmt(s.w.wd.a.s)}</td><td>${gh(s.w.wd.g)}</td><td>${gh(s.w.wd.gt)}</td><td>${fmt(s.w.we.a.s)}</td><td>${gh(s.w.we.g)}</td><td>${gh(s.w.we.gt)}</td><td>${gh(s.w.we.gatv)}</td><td><span class="${s.w.gap<=-0.01?'down':s.w.gap>=0.01?'up':''}">${(s.w.gap>=0?'+':'−')+Math.abs(s.w.gap*100).toFixed(1)}</span></td><td>${(s.w.we.a.s/s.w.wd.a.s).toFixed(2)} 倍</td></tr>`).join('')+
  `</tbody><tfoot><tr><td>${comp.length} 家同店合計</td><td>${fmt(W.wd.a)}</td><td>${gh(W.wd.g)}</td><td>${gh(W.wd.gt)}</td><td>${fmt(W.we.a)}</td><td>${gh(W.we.g)}</td><td>${gh(W.we.gt)}</td><td>${gh(W.we.gatv)}</td><td><span class="${W.gap<=-0.01?'down':''}">${(W.gap>=0?'+':'−')+Math.abs(W.gap*100).toFixed(1)}</span></td><td>${(W.we.a/W.wd.a).toFixed(2)} 倍</td></tr>`+
  nw.map(s=>{const a=wdOf(s.dt,'wd'),b=wdOf(s.dt,'we');return `<tr class="new"><td><a href="${s.url}">${s.code} ${s.name}</a>（新店）</td><td>${fmt(a.s)}</td><td>—</td><td>—</td><td>${fmt(b.s)}</td><td>—</td><td>—</td><td>—</td><td>—</td><td>${(b.s/a.s).toFixed(2)} 倍</td></tr>`;}).join('')+'</tfoot>';
// 摘要（依資料產生）
const down=comp.filter(s=>s.x.g<=-0.01), up=comp.filter(s=>s.x.g>=0.01), flat=comp.filter(s=>Math.abs(s.x.g)<0.01);
const mainOf=x=>{const ps=[['tx',x.tx],['upt',x.upt],['price',x.price]];return (x.d<0?ps.sort((a,b)=>a[1]-b[1]):ps.sort((a,b)=>b[1]-a[1]))[0][0];};
const NM={tx:'來客',upt:'客單件數',price:'件單價'};
// 重點決策：導讀段落＋決策卡（依資料產生）
const wan=x=>(x<0?'−':'+')+fmt(Math.abs(x)/1e4)+' 萬', wanA=x=>fmt(Math.abs(x)/1e4)+' 萬';
const dec=T.d<0, mk=mainOf(T), offs=['tx','upt','price'].filter(k=>k!==mk&&Math.sign(T[k])===-Math.sign(T.d)&&Math.abs(T[k])>=1);
const GK={tx:'gt',upt:'gupt',price:'gprice'};
const CAUSE={tx:dec?'進店的人變少':'進店的人變多',upt:dec?'客人每次買的件數變少':'客人每次買得比較多',price:dec?'商品單價下滑':'商品單價提高'};
const OFF={tx:dec?'來客增加':'來客減少',upt:dec?'客單件數增加':'客單件數減少',price:dec?'件單價上升':'件單價下滑'};
const c1={},c0={};comp.forEach(s=>{Object.entries(s.cls).forEach(([k,v])=>c1[k]=(c1[k]||0)+v);Object.entries(s.clsPrev||{}).forEach(([k,v])=>c0[k]=(c0[k]||0)+v);});
const clsD=['圖書','文具','生活百貨','電腦3C'].filter(k=>c0[k]>0).map(k=>({k,d:(c1[k]||0)-c0[k],g:(c1[k]||0)/c0[k]-1})).sort((a,b)=>dec?a.d-b.d:b.d-a.d);
const kc=clsD[0], weShare=(lostWe<0&&lostWd<0)||(lostWe>0&&lostWd>0)?lostWe/(lostWe+lostWd):null;
const weKey=dec?(W.we.g<W.wd.g?'we':'wd'):(W.we.g>W.wd.g?'we':'wd'), WKN={we:'假日',wd:'平日'};
const focus=[...comp].sort((a,b)=>dec?a.x.d-b.x.d:b.x.d-a.x.d).slice(0,3);
const fShare=focus.reduce((a,s)=>a+s.x.d,0)/T.d;
const isFlat=Math.abs(T.g)<0.01, shareOk=!isFlat&&fShare>0&&fShare<=1;
const sum4=clsD.reduce((a,k)=>a+k.d,0), base4=['圖書','文具','生活百貨','電腦3C'].reduce((a,k)=>a+(c0[k]||0),0);
const forces=['price','tx','upt'].map(k=>`${NM[k]} ${gh(T[GK[k]])}（${wan(T[k])}）`).join('、');
const tip=down.length&&!dec?`；仍有 ${down.length} 家衰退`:'';
document.getElementById('lead').innerHTML=[
  isFlat?`本期 ${comp.length} 家同店營業額<b>與去年持平</b>（${gh(T.g)}，${wan(T.d)}）。三個因素互相抵銷：${forces}。`:`本期${dec?'的問題是':'的成長主要來自'}<b>${CAUSE[mk]}</b>。`,
  isFlat?'':`${comp.length} 家同店營業額${dec?'少':'多'}了 <b>${wanA(T.d)}</b>（${gh(T.g)}），其中約 ${wanA(T[mk])}來自${NM[mk]}${dec?'減少':'增加'}`,
  isFlat?'':weShare!=null&&weShare>0.5&&weKey==='we'?`，而且集中在假日，${dayDiff?'扣掉天數差異後，':''}${M.weN} 個假日就佔${dec?'跌':'增'}幅 ${(weShare*100).toFixed(0)}%。`:'。',
  calTxt,
  !isFlat&&offs.length?`${offs.map(k=>`${OFF[k]} ${gh(T[GK[k]])}`).join('、')}，${dec?'補回':'抵銷'} ${wanA(offs.reduce((a,k)=>a+T[k],0))}。`:'',
  (sum4<0)!==dec&&base4?`留意：圖書、文具、生活百貨、電腦3C 四大類合計其實 <b>${wan(sum4)}</b>（${gh(sum4/base4)}），總額的差距來自「未分類／其他」。`:'',
  kc?`品類上，${kc.k} ${gh(kc.g)}（${wan(kc.d)}）${dec?'拖累最多':'貢獻最多'}。`:'',
  isFlat?`建議優先檢視減少最多的${[...comp].sort((a,b)=>a.x.d-b.x.d).slice(0,3).map(s=>s.name).join('、')}；衰退 ${down.length}、持平 ${flat.length}、成長 ${up.length} 家。`:`建議優先檢視差額最大的${focus.map(s=>s.name).join('、')}${shareOk?`，三家合計佔總${dec?'跌':'增'}幅 ${(fShare*100).toFixed(0)}%`:''}${tip}。`,
  nw.length?`新店${nw.map(s=>s.name).join('、')}沒有完整去年同期，不計入同店合計。`:''].join('');
const dcard=(q,v,s)=>`<div class="ov-dc"><span class="q">${q}</span><span class="v num">${v}</span><span class="s num">${s}</span></div>`;
document.getElementById('dcards').innerHTML=[
  dcard(isFlat?'最大的推力？':dec?'問題出在哪？':'成長從哪來？',`${NM[mk]} ${gh(T[GK[mk]])}`,`約 ${wan(T[mk])}`+(offs.length?`；${offs.map(k=>`${NM[k]} ${gh(T[GK[k]])}`).join('、')} ${dec?'補回':'抵銷'} ${wanA(offs.reduce((a,k)=>a+T[k],0))}`:'')),
  dcard(isFlat?'平日或假日？':dec?'什麼時候掉最多？':'什麼時候成長最多？',weShare!=null?`${WKN[weKey]} ${((weKey==='we'?weShare:1-weShare)*100).toFixed(0)}%<span> 佔${dayDiff?'日均':''}${dec?'跌':'增'}幅</span>`:`${WKN[weKey]} ${gh(W[weKey].g)}`,`假日日均 ${gh(W.we.g)}、平日 ${gh(W.wd.g)}，落差 ${Math.abs(W.gap*100).toFixed(1)} 個百分點`),
  kc?dcard(dec?'哪個品類拖累？':'哪個品類帶動？',`${kc.k} ${gh(kc.g)}`,`差額 ${wan(kc.d)}`+(clsD[1]?`；其次 ${clsD[1].k} ${gh(clsD[1].g)}`:'')):'',
  dcard('先看哪幾家？',(isFlat?[...comp].sort((a,b)=>a.x.d-b.x.d).slice(0,3):focus).map(s=>s.code.replace('ST','')).join('・'),`${isFlat?'減少最多 3 家':'差額最大 3 家'}${shareOk?`，合計佔${dec?'跌':'增'}幅 ${(fShare*100).toFixed(0)}%`:''}・衰退 ${down.length}、持平 ${flat.length}、成長 ${up.length} 家`)].join('');
document.getElementById('xSub').textContent=`${comp.length} 家同店・依本期資料自動產生`;
// 表格
const cols=[['門市',s=>s.code,null],['營業額',s=>s.cur.s,'n'],['去年同期',s=>s.prev?s.prev.s:null,'n'],['差額',s=>s.x?s.x.d:null,'d'],['營業額同期',s=>s.x?s.x.g:null,'g'],['來客',s=>s.x?s.x.gt:null,'g'],['客單價',s=>s.x?s.x.gatv:null,'g'],['客單件數',s=>s.x?s.x.gupt:null,'g'],['件單價',s=>s.x?s.x.gprice:null,'g'],['主因',s=>s.x?NM[mainOf(s.x)]:'',null]];
let sortI=4, asc=true;
function cell(c,s){const v=c[1](s);if(c[0]==='門市')return `<a href="${s.url}">${s.code} ${s.name}</a>`;if(v==null||v==='')return c[2]?'—':'';return c[2]==='n'?fmt(v):c[2]==='d'?`<span class="${v>=0?'up':'down'}">${v>=0?'+':'−'}${fmt(Math.abs(v))}</span>`:c[2]==='g'?gh(v):v;}
function renderT(){const rows=[...comp].sort((a,b)=>{const x=cols[sortI][1](a),y=cols[sortI][1](b);return (x>y?1:x<y?-1:0)*(asc?1:-1);});
  document.getElementById('tbl').innerHTML=`<thead><tr>${cols.map((c,i)=>`<th${i===sortI?` aria-sort="${asc?'ascending':'descending'}"`:''} data-i="${i}">${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map(s=>`<tr>${cols.map(c=>`<td>${cell(c,s)}</td>`).join('')}</tr>`).join('')}</tbody>`+
  `<tfoot><tr><td>${comp.length} 家同店合計</td><td>${fmt(T.A.s)}</td><td>${fmt(T.B.s)}</td><td>${cell(cols[3],{x:T})}</td><td>${gh(T.g)}</td><td>${gh(T.gt)}</td><td>${gh(T.gatv)}</td><td>${gh(T.gupt)}</td><td>${gh(T.gprice)}</td><td>${NM[mainOf(T)]}</td></tr>`+
  nw.map(s=>`<tr class="new"><td><a href="${s.url}">${s.code} ${s.name}</a>（新店）</td><td>${fmt(s.cur.s)}</td><td colspan="8" style="text-align:left">${s.opened||''} 開幕，沒有完整去年同期・客單價 ${fmt(s.cur.s/s.cur.t)} 元・客單件數 ${(s.cur.q/s.cur.t).toFixed(2)} 件・件單價 ${fmt(s.cur.s/s.cur.q)} 元</td></tr>`).join('')+'</tfoot>';
  document.querySelectorAll('#tbl thead th').forEach(th=>th.onclick=()=>{const i=+th.dataset.i;asc=i===sortI?!asc:(i===0);sortI=i;renderT();});}
renderT();
// 拆解圖
const all=[...comp].sort((a,b)=>a.x.d-b.x.d), mx=Math.max(...all.flatMap(s=>{let neg=0,pos=0;['tx','upt','price'].forEach(k=>{s.x[k]<0?neg+=s.x[k]:pos+=s.x[k];});return [-neg,pos,Math.abs(s.x.d)];}));
document.getElementById('dv').innerHTML=all.map(s=>{let neg=50,pos=50,h='';['tx','upt','price'].forEach(k=>{const w=Math.abs(s.x[k])/mx*50;if(s.x[k]<0){neg-=w;h+=`<span class="seg ${k}" style="left:${neg}%;width:${w}%" title="${NM[k]} ${fmt(s.x[k])} 元"></span>`;}else{h+=`<span class="seg ${k}" style="left:${pos}%;width:${w}%" title="${NM[k]} +${fmt(s.x[k])} 元"></span>`;pos+=w;}});
  const tw=Math.abs(s.x.d)/mx*50;h+=`<span class="seg tot" style="left:${s.x.d<0?50-tw:50}%;width:${tw}%"></span>`;
  return `<div class="dv-row"><span style="white-space:nowrap"><a href="${s.url}" style="color:var(--text-primary)">${s.code} ${s.name}</a></span><div class="dv-track"><span class="mid"></span>${h}</div><span class="val ${s.x.d<0?'down':'up'}">${s.x.d<0?'−':'+'}${fmt(Math.abs(s.x.d))}</span></div>`;}).join('');
document.getElementById('dvNote').innerHTML=`中線左邊是減少、右邊是增加；細黑線是營業額差額。滑過色塊可看金額。${comp.length} 家合計：來客 ${T.tx<0?'−':'+'}${fmt(Math.abs(T.tx))} 元、客單件數 ${T.upt<0?'−':'+'}${fmt(Math.abs(T.upt))} 元、件單價 ${T.price<0?'−':'+'}${fmt(Math.abs(T.price))} 元。`;
// 大類
const CL=['圖書','文具','生活百貨','電腦3C'], cc={},cp={};
comp.forEach(s=>{Object.entries(s.cls).forEach(([k,v])=>cc[k]=(cc[k]||0)+v);Object.entries(s.clsPrev||{}).forEach(([k,v])=>cp[k]=(cp[k]||0)+v);});
const ks=[...CL,...Object.keys({...cc,...cp}).filter(k=>!CL.includes(k))];
const totC=ks.reduce((a,k)=>a+(cc[k]||0),0), totP=ks.reduce((a,k)=>a+(cp[k]||0),0);
// 大類 → 中分類 → 小分類（可收合）；中、小分類依差額排序，衰退最多在上
const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CAT=M.cat||{}, add=(o,k,v)=>o[k]=(o[k]||0)+v;
const node=(key,code,name)=>({key,code,name,c:0,p:0,sc:{},sp:{},kids:{}});
const tree={}; ks.forEach(k=>tree[k]=node(k,'',k));
comp.forEach(s=>[['sm','c','sc'],['smPrev','p','sp']].forEach(([src,tot,by])=>Object.entries(s[src]||{}).forEach(([code,v])=>{
  const big={'1':'圖書','2':'文具','6':'生活百貨','7':'電腦3C'}[code[0]]||'未分類／其他', [nm,mk]=CAT[code]||[code,''];
  const i=mk.indexOf('_'), mc=i>0?mk.slice(0,i):'', mn=i>0?mk.slice(i+1):(mk||'未對照中分類');
  const B=tree[big]; if(!B)return;
  const m=B.kids[mk]||(B.kids[mk]=node(big+'|'+mk,mc,mn)), l=m.kids[code]||(m.kids[code]=node(m.key+'|'+code,code,nm));
  [m,l].forEach(n=>{n[tot]+=v;add(n[by],s.code,v);});
})));
ks.forEach(k=>{const B=tree[k];B.c=cc[k]||0;B.p=cp[k]||0;comp.forEach(s=>{B.sc[s.code]=s.cls[k]||0;B.sp[s.code]=(s.clsPrev||{})[k]||0;});});
const kids=n=>Object.values(n.kids).sort((a,b)=>(a.c-a.p)-(b.c-b.p)||a.key.localeCompare(b.key));
const open=new Set(), allKeys=[]; ks.forEach(k=>{if(!kids(tree[k]).length)return;allKeys.push(k);kids(tree[k]).forEach(m=>allKeys.push(m.key));});
function clsRow(n,lv){
  const has=lv<2&&Object.keys(n.kids).length>0, o=open.has(n.key);
  const tg=has?`<button class="tg" type="button" data-k="${esc(n.key)}" aria-expanded="${o}" aria-label="${o?'收合':'展開'} ${esc(n.name)}">${o?'−':'＋'}</button>`:'<span class="tgs"></span>';
  return `<tr class="ov-lv${lv}"><td>${tg}${n.code?`<span class="ov-code">${n.code}</span>`:''}${esc(n.name)}</td><td>${fmt(n.c)}</td><td>${fmt(n.p)}</td><td>${cell(cols[3],{x:{d:n.c-n.p}})}</td><td>${gh(n.p>0&&n.c>0?n.c/n.p-1:null)}</td><td>${(n.c/totC*100).toFixed(1)}%</td>${comp.map(s=>{const a=n.sc[s.code]||0,b=n.sp[s.code]||0;return `<td>${gh(b>0&&a>0?a/b-1:null)}</td>`;}).join('')}</tr>`+
    (has&&o?kids(n).map(x=>clsRow(x,lv+1)).join(''):'');
}
const clsBtn=document.getElementById('clsAll');
function renderC(){
  document.getElementById('cls').innerHTML=`<thead><tr><th>${allKeys.length?'大類 → 中分類 → 小分類':'大類'}</th><th>今年</th><th>去年同期</th><th>差額</th><th>同期</th><th>佔今年</th>${comp.map(s=>`<th>${s.code}</th>`).join('')}</tr></thead><tbody>`+
    ks.map(k=>clsRow(tree[k],0)).join('')+
    `</tbody><tfoot><tr><td>合計</td><td>${fmt(totC)}</td><td>${fmt(totP)}</td><td>${cell(cols[3],{x:{d:totC-totP}})}</td><td>${gh(totC/totP-1)}</td><td>100%</td>${comp.map(()=>'<td></td>').join('')}</tr></tfoot>`;
  clsBtn.hidden=!allKeys.length; clsBtn.textContent=open.size===allKeys.length?'全部收合，只看大類':'全部展開到小分類';
}
document.getElementById('cls').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b)return;const k=b.dataset.k;open.has(k)?open.delete(k):open.add(k);renderC();
  const n=[...document.querySelectorAll('#cls button[data-k]')].find(x=>x.dataset.k===k);if(n)n.focus({preventScroll:true});});
clsBtn.addEventListener('click',()=>{if(open.size===allKeys.length)open.clear();else allKeys.forEach(k=>open.add(k));renderC();});
renderC();
document.getElementById('notes').innerHTML=[
  `範圍：實體門市 ${S.length} 家，不含網路商城。同期比較只用 ${comp.length} 家同店（今年、去年同期都有營業）${nw.length?`；${nw.map(s=>`${s.code} ${s.name}${s.opened?` ${s.opened} 開幕`:''}`).join('、')} 為新店，單獨列出今年數字`:''}。`,
  `KPI、各店比較與拆解：取自今年 erp、去年 10.100.99.72 的依結帳日期銷售統計表，同日期對齊（${M.start.slice(5).replace('-','/')} 對 ${M.lyStart.replace(/-/g,'/')}）。客單價＝營業額 ÷ 交易筆數；客單件數＝數量 ÷ 交易筆數；件單價＝營業額 ÷ 數量。`,
  `平日／假日：週一～五為平日、週六日為假日，國定假日不另外區分（依星期判斷）。今年、去年各自依當天星期分組後比日均（今年平日 ${M.wdN} 天、假日 ${M.weN} 天；去年平日 ${M.wdNly} 天、假日 ${M.weNly} 天），不受同日期對齊時星期錯開的影響。合計的平日／假日同期同樣用日均。天數影響＝同店營業額差額 −（平日日均差 × 今年平日天數＋假日日均差 × 今年假日天數）。落差 = 假日同期增減率 − 平日同期增減率（百分點）。`,
  '拆解：營業額 = 交易筆數 × 客單件數 × 件單價，以對數拆解換算成元，三項加總等於營業額差額。燈號：±1% 以上為成長／衰退。',
  '大類同期：取自依小分類銷售統計表的銷售金額，依小分類代號首碼歸大類（1 圖書、2 文具、6 生活百貨、7 電腦3C，其餘歸未分類／其他）。大類下可展開中分類（沿用單店儀表板的中分類對照，對不到的歸「未對照中分類」）與小分類，依差額由小到大排列；今年或去年金額為 0 或負數時同期顯示「—」。未分類／其他含沖銷與調整，金額可能為負，不計算同期 %。小分類表與結帳日期表合計可能有少數差異，所以大類合計與 KPI 營業額略有不同。'+(M.recon?`本期差異：${M.recon}。`:''),
  '各店詳細分析（中分類衰退／成長、權責、每日營運）請點店名，開啟該店儀表板。'].map(x=>`<li>${x}</li>`).join('');
document.getElementById('mTag').textContent=`實體門市 ${S.length} 家`;
document.getElementById('mMeta').textContent=`資料期間 ${M.label}・同期比較為 ${comp.length} 家同店，同日期對齊 ${M.lyLabel}・不含網路商城`;
document.getElementById('kSub').textContent=`${comp.length} 家同店・今年 vs 去年同日期・燈號 ±1%`;
document.getElementById('wSub').textContent=`${comp.length} 家同店・各自依星期分組比日均（今年平日 ${M.wdN} 天、假日 ${M.weN} 天）`;
