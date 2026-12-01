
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
const W={};['wd','we'].forEach(g=>{const a=agg(g),b=agg(g,true);W[g]={a:a.s/a.n,b:b.s/b.n,g:a.s/b.s-1,gt:a.t/b.t-1,gatv:(a.s/a.t)/(b.s/b.t)-1,ta:a.t/a.n};});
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
const wtxt=`假日日均 ${gh(W.we.g)}、平日日均 ${gh(W.wd.g)}，假日掉得比平日多 <b>${Math.abs(W.gap*100).toFixed(1)} 個百分點</b>。假日只有 ${M.weN} 天，卻貢獻了 <b>${fmt(Math.abs(lostWe))}</b> 元的跌幅，佔總跌幅 ${(lostWe/(lostWe+lostWd)*100).toFixed(0)}%（平日 ${M.wdN} 天 ${fmt(Math.abs(lostWd))} 元）。假日的跌幅主要來自來客（${pc(W.we.gt)}），假日客單價 ${pc(W.we.gatv)}。${weWorse.length} 家假日掉得比較多，落差最大：${big.map(s=>`${s.code} ${s.name}（平日 ${pc(s.w.wd.g)}、假日 ${pc(s.w.we.g)}）`).join('、')}。${wdWorse.length?`反過來平日掉得比較多的有 ${wdWorse.map(s=>`${s.code} ${s.name}`).join('、')}。`:''}`;
document.getElementById('wNote').innerHTML=wtxt;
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
const byMain=k=>down.filter(s=>mainOf(s.x)===k);
const txDown=byMain('tx'), priceUp=comp.filter(s=>s.x.gprice>=0.01);
const best=[...comp].sort((a,b)=>b.x.g-a.x.g)[0], worst=[...comp].sort((a,b)=>a.x.g-b.x.g)[0];
const top3=[...comp].sort((a,b)=>a.x.d-b.x.d).slice(0,3);
const share3=top3.reduce((a,s)=>a+Math.min(0,s.x.d),0)/down.reduce((a,s)=>a+s.x.d,0);
const nwTxt=nw.map(s=>`${s.code} ${s.name} ${fmt(s.cur.s)} 元`).join('、');
document.getElementById('sum').innerHTML=[
  `${comp.length} 家同店營業額 <b>${fmt(T.A.s)}</b> 元，比去年同期${T.d<0?'少':'多'} <b>${fmt(Math.abs(T.d))}</b> 元（${gh(T.g)}）。主因是<b>來客 ${gh(T.gt)}</b>（約 ${T.tx<0?'−':'+'}${fmt(Math.abs(T.tx))} 元）；件單價 ${gh(T.gprice)}、客單件數 ${gh(T.gupt)}，合計${(T.upt+T.price)>=0?'補回':'再減少'} ${fmt(Math.abs(T.upt+T.price))} 元。`,
  `衰退 ${down.length} 家、持平 ${flat.length} 家、成長 ${up.length} 家。衰退的 ${down.length} 家中有 <b>${txDown.length} 家主因是來客減少</b>${down.length-txDown.length?`，其餘是${down.filter(s=>mainOf(s.x)!=='tx').map(s=>`${s.code}（${NM[mainOf(s.x)]}）`).join('、')}`:''}；${priceUp.length} 家件單價上升，問題偏向「進店人數」而不是店內銷售。`,
  `<b>假日掉得比平日多</b>：假日日均 ${gh(W.we.g)}、平日日均 ${gh(W.wd.g)}，落差 ${Math.abs(W.gap*100).toFixed(1)} 個百分點；${M.weN} 個假日佔總跌幅 ${(lostWe/(lostWe+lostWd)*100).toFixed(0)}%。詳見「平日／假日同期落差」。`,
  `差額最大的 3 家：${top3.map(s=>`${s.code} ${s.name}（${s.x.d<0?'−':'+'}${fmt(Math.abs(s.x.d))}）`).join('、')}，合計佔總跌幅 ${(share3*100).toFixed(0)}%。`,
  `${flat.length?flat.map(s=>`${s.code} ${s.name} 持平（${gh(s.x.g)}），但客單件數 ${gh(s.x.gupt)}，靠件單價 ${gh(s.x.gprice)} 撐住`).join('；')+'。':''}${up.length?` 成長的 ${up.map(s=>`${s.code} ${s.name}（${gh(s.x.g)}，件單價 ${gh(s.x.gprice)}）`).join('、')}都是件單價帶動，建議到該店的中分類成長清單確認是哪幾類拉上來。`:''}`,
  nw.length?`新店 ${nwTxt}（${nw.map(s=>`${s.code} ${s.opened||''} 開幕`).join('、')}，沒有完整去年同期），不計入同店合計，單獨列在表格最下方。`:''
].filter(Boolean).map(t=>`<li>${t}</li>`).join('');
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
document.getElementById('cls').innerHTML=`<thead><tr><th>大類</th><th>今年</th><th>去年同期</th><th>差額</th><th>同期</th><th>佔今年</th>${comp.map(s=>`<th>${s.code}</th>`).join('')}</tr></thead><tbody>`+
  ks.map(k=>{const c=cc[k]||0,p=cp[k]||0;return `<tr><td>${k}</td><td>${fmt(c)}</td><td>${fmt(p)}</td><td>${cell(cols[3],{x:{d:c-p}})}</td><td>${gh(p>0&&c>0?c/p-1:null)}</td><td>${(c/totC*100).toFixed(1)}%</td>${comp.map(s=>{const a=s.cls[k]||0,b=(s.clsPrev||{})[k]||0;return `<td>${gh(b>0&&a>0?a/b-1:null)}</td>`;}).join('')}</tr>`;}).join('')+
  `</tbody><tfoot><tr><td>合計</td><td>${fmt(totC)}</td><td>${fmt(totP)}</td><td>${cell(cols[3],{x:{d:totC-totP}})}</td><td>${gh(totC/totP-1)}</td><td>100%</td>${comp.map(()=>'<td></td>').join('')}</tr></tfoot>`;
document.getElementById('notes').innerHTML=[
  `範圍：實體門市 ${S.length} 家，不含網路商城。同期比較只用 ${comp.length} 家同店（今年、去年同期都有營業）${nw.length?`；${nw.map(s=>`${s.code} ${s.name}${s.opened?` ${s.opened} 開幕`:''}`).join('、')} 為新店，單獨列出今年數字`:''}。`,
  `KPI、各店比較與拆解：取自今年 erp、去年 10.100.99.72 的依結帳日期銷售統計表，同日期對齊（${M.start.slice(5).replace('-','/')} 對 ${M.lyStart.replace(/-/g,'/')}）。客單價＝營業額 ÷ 交易筆數；客單件數＝數量 ÷ 交易筆數；件單價＝營業額 ÷ 數量。`,
  `平日／假日：週一～五為平日、週六日為假日，國定假日不另外區分（依星期判斷）。今年、去年各自依當天星期分組後比日均（今年平日 ${M.wdN} 天、假日 ${M.weN} 天；去年平日 ${M.wdNly} 天、假日 ${M.weNly} 天），不受同日期對齊時星期錯開的影響。落差 = 假日同期增減率 − 平日同期增減率（百分點）。`,
  '拆解：營業額 = 交易筆數 × 客單件數 × 件單價，以對數拆解換算成元，三項加總等於營業額差額。燈號：±1% 以上為成長／衰退。',
  '大類同期：取自依小分類銷售統計表的銷售金額，依小分類代號首碼歸大類（1 圖書、2 文具、6 生活百貨、7 電腦3C，其餘歸未分類／其他）。未分類／其他含沖銷與調整，金額可能為負，不計算同期 %。小分類表與結帳日期表合計可能有少數差異，所以大類合計與 KPI 營業額略有不同。'+(M.recon?`本期差異：${M.recon}。`:''),
  '各店詳細分析（中分類衰退／成長、權責、每日營運）請點店名，開啟該店儀表板。'].map(x=>`<li>${x}</li>`).join('');
document.getElementById('mTag').textContent=`實體門市 ${S.length} 家`;
document.getElementById('mMeta').textContent=`資料期間 ${M.label}・同期比較為 ${comp.length} 家同店，同日期對齊 ${M.lyLabel}・不含網路商城`;
document.getElementById('kSub').textContent=`${comp.length} 家同店・今年 vs 去年同日期・燈號 ±1%`;
document.getElementById('wSub').textContent=`${comp.length} 家同店・各自依星期分組比日均（今年平日 ${M.wdN} 天、假日 ${M.weN} 天）`;
