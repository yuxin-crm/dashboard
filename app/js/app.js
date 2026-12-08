(function(){
'use strict';
const D=window.YX_DATA;
const K={}; D.keys.forEach((k,i)=>K[k]=i);
const OTHER=new Set(['他銷服務廠','尚無服務廠','坤侑貿易','無保養紀錄','新車補償中心','他經銷商保養','撫遠鈑噴中心','鈑噴中心','未分廠']);
const branchNames=Object.keys(D.branches).sort((a,b)=>(OTHER.has(a)-OTHER.has(b))||D.branches[b][0]-D.branches[a][0]);
const realBranches=branchNames.filter(b=>!OTHER.has(b));
const months=[...new Set(Object.keys(D.brMonth).map(k=>k.split('|')[1]))].sort();

// ---------- format ----------
const fmt=n=>Math.round(n||0).toLocaleString('zh-TW');
const pct=(a,b)=>b?a/b*100:0;
const p1=x=>x.toFixed(1)+'%';
const money=n=>n>=1e8?(n/1e8).toFixed(2)+' 億':n>=1e4?fmt(n/1e4)+' 萬':fmt(n);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const v=(row,k)=>row?row[K[k]]||0:0;
const sum=(rows,k)=>rows.reduce((a,r)=>a+v(r,k),0);

// ---------- metrics ----------
const M={
  veh:{l:'車輛數',f:r=>v(r,'veh')},
  r_act:{l:'活躍（≤180 天）',f:r=>v(r,'r_act')},
  act_rate:{l:'活躍率',f:r=>pct(v(r,'r_act'),v(r,'veh')),rate:1},
  r_dorm:{l:'沉睡（181～365 天）',f:r=>v(r,'r_dorm')},
  r_churn:{l:'流失風險（>365 天）',f:r=>v(r,'r_churn')},
  churn_rate:{l:'流失率',f:r=>pct(v(r,'r_churn'),v(r,'veh')),rate:1},
  contactable:{l:'可聯絡',f:r=>v(r,'contactable')},
  contact_rate:{l:'可聯絡率',f:r=>pct(v(r,'contactable'),v(r,'veh')),rate:1},
  w_in:{l:'保固內',f:r=>v(r,'w_in')},
  w_30:{l:'保固 30 天內到期',f:r=>v(r,'w_30')},
  w_90:{l:'保固 31～90 天到期',f:r=>v(r,'w_90')},
  w_180all:{l:'保固 180 天內到期',f:r=>v(r,'w_30')+v(r,'w_90')+v(r,'w_180')},
  w_km80:{l:'保固內 ≥80,000 km',f:r=>v(r,'w_km80')+v(r,'w_km90')+v(r,'w_km95')},
  w_km90:{l:'保固內 ≥90,000 km',f:r=>v(r,'w_km90')+v(r,'w_km95')},
  w_expkm:{l:'里程過保（年限內）',f:r=>v(r,'w_expkm')},
  w_pend:{l:'保固待確認',f:r=>v(r,'w_pend')},
  m_over:{l:'保養逾期',f:r=>v(r,'m_over')},
  m_over_rate:{l:'保養逾期率',f:r=>pct(v(r,'m_over'),v(r,'veh')),rate:1},
  m_due30:{l:'30 天內該保養',f:r=>v(r,'m_due30')},
  hv:{l:'高價值車主',f:r=>v(r,'hv')},
  hv_churn:{l:'高價值流失',f:r=>v(r,'hv_churn')},
  act_w30:{l:'保固到期待聯絡',f:r=>v(r,'act_w30')},
  act_mover:{l:'保養逾期待邀約',f:r=>v(r,'act_mover')},
  act_hvchurn:{l:'高價值流失待挽回',f:r=>v(r,'act_hvchurn')},
  rev12:{l:'12 個月工單金額',f:r=>v(r,'rev12'),money:1},
  ro12:{l:'12 個月工單數',f:r=>v(r,'ro12')},
  avg_rev:{l:'每車年消費',f:r=>v(r,'veh')?v(r,'rev12')/v(r,'veh'):0,ntd:1},
  mob_rate:{l:'手機有效率',f:r=>pct(v(r,'mob_ok'),v(r,'veh')),rate:1},
  email_rate:{l:'Email 完整率',f:r=>pct(v(r,'email'),v(r,'veh')),rate:1},
  vin_rate:{l:'VIN 完整率',f:r=>pct(v(r,'vin'),v(r,'veh')),rate:1},
  birth_rate:{l:'生日完整率',f:r=>pct(v(r,'birth'),v(r,'veh')),rate:1},
  km_rate:{l:'里程可用率',f:r=>pct(v(r,'km_ok'),v(r,'veh')),rate:1},
  consent_rate:{l:'個資同意率',f:r=>pct(v(r,'c_yes'),v(r,'veh')),rate:1},
};
const cell=(k,r)=>{const m=M[k]; const x=m.f(r); return m.rate?p1(x):m.money?money(x):m.ntd?'NT$'+fmt(x):fmt(x);};

// ---------- state ----------
const state={branch:null};
try{const s=JSON.parse(localStorage.getItem('yxdash')||'{}'); if(s.branch&&D.branches[s.branch]) state.branch=s.branch;}catch(e){}
const save=()=>{try{localStorage.setItem('yxdash',JSON.stringify({branch:state.branch}))}catch(e){}};
const cur=()=>state.branch?D.branches[state.branch]:D.all;
const scopeName=()=>state.branch||'全公司';
function setBranch(b,route){state.branch=b||null; save(); if(route&&location.hash!==route) location.hash=route; else render();}

// ---------- routes ----------
const ROUTES=[
  {g:'總覽'},
  {id:'board',t:'營運總表',p:pageBoard},
  {g:'客戶與車輛'},
  {id:'lookup',t:'車輛查詢',p:pageLookup},
  {id:'special',t:'活動對象',p:pageSpecial},
  {id:'renew',t:'舊換新招攬',p:pageRenew},
  {id:'area',t:'轄區分析',p:pageArea},
  {id:'warranty',t:'保固管理',p:pageWarranty},
  {id:'retention',t:'回廠與保養',p:pageRetention},
  {id:'vehicles',t:'車齡與車型',p:pageVehicles},
  {g:'零件與商機'},
  {id:'parts',t:'零件更換',p:pageParts},
  {id:'opps',t:'商機規劃',p:pageOpps},
  {id:'targets',t:'對象方格',p:pageTargets},
  {g:'營收'},
  {id:'revenue',t:'工單營收',p:pageRevenue},
  {g:'服務廠與人員'},
  {id:'branches',t:'服務廠比較',p:pageBranches},
  {id:'advisors',t:'服務專員',p:pagePeople('adv')},
  {id:'techs',t:'技術專員',p:pagePeople('tech')},
  {id:'sales',t:'關懷業務',p:pagePeople('sales')},
  {g:'資料與系統'},
  {id:'quality',t:'資料品質',p:pageQuality},
  {id:'about',t:'資料說明',p:pageAbout},
];
const routeMap={}; ROUTES.forEach(r=>{if(r.id) routeMap[r.id]=r});
function curRoute(){const id=(location.hash.match(/^#\/([\w-]+)/)||[])[1]; return routeMap[id]||routeMap.board;}
function routeParam(){const m=location.hash.match(/^#\/[\w-]+\/(.+)$/); return m?decodeURIComponent(m[1]):'';}

const DATA_START='2025-08-18';  // 名單起始日（2418）
// 資料基準日：UIO 最新的前一工單日期（2418 確認 2026-11-20）；舊資料沒有時用產生日
const BASE=()=>D.dataDate||D.asOf;
const RO_RANGE=()=>D.roFrom&&D.roTo?D.roFrom+'～'+D.roTo:'一年內';  // 4W0 實際結帳日期區間
function buildNav(){
  let n=0;
  document.getElementById('nav').innerHTML=ROUTES.map(r=>r.g?`<div class="nav-g">${r.g}</div>`:`<a class="nav-a" href="#/${r.id}" data-id="${r.id}"><span class="no">${++n}</span>${r.t}</a>`).join('');
  document.getElementById('sideFoot').innerHTML='來源：UIO客戶數據平台.xlsx（總表為主）<br>'+fmt(D.all[0])+' 台車・資料基準日 '+BASE();
  // 名單自 2025-08-18 起陸續累加（2418 確認 2026-10-16）；結束日取最新工單結帳日
  document.getElementById('topMeta').textContent='資料基準日 '+BASE()+'｜工單 '+DATA_START+'～'+BASE();
  const sel=document.getElementById('brSel');
  sel.innerHTML='<option value="">全公司</option>'+branchNames.map(b=>`<option value="${esc(b)}">${esc(b)}${OTHER.has(b)?'（其他）':''}</option>`).join('');
  sel.onchange=()=>setBranch(sel.value);
  const side=document.getElementById('side');
  document.getElementById('menuBtn').onclick=()=>side.classList.toggle('open');
  document.getElementById('nav').addEventListener('click',()=>side.classList.remove('open'));
}

function render(){
  const r=curRoute();
  document.querySelectorAll('.nav-a').forEach(a=>{if(a.dataset.id===r.id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  document.getElementById('topTitle').textContent=r.t;
  document.title=r.t+'｜裕信售後營運儀表板';
  document.getElementById('brSel').value=state.branch||'';
  const main=document.getElementById('main');
  main.innerHTML='';
  r.p(main,routeParam());
}

// ---------- building blocks ----------
function el(html){const t=document.createElement('template'); t.innerHTML=html.trim(); return t.content.firstElementChild;}
function head(main,title,desc,extra){
  const crumbs=state.branch?`<div class="crumbs"><button type="button" data-clear>全公司</button><span>›</span><span class="cur">${esc(state.branch)}</span></div>`:`<div class="crumbs"><span class="cur">全公司</span></div>`;
  const h=el(`<div class="page-h"><div><h1>${title}</h1><p>${desc}</p></div><div class="btn-row">${crumbs}<button type="button" class="btn" data-print>列印會議版</button>${extra||''}</div></div>`);
  h.querySelector('[data-clear]')?.addEventListener('click',()=>setBranch(null));
  h.querySelector('[data-print]').onclick=()=>window.print();
  main.append(h); return h;
}
function panel(main,title,desc,cls){const p=el(`<section class="panel ${cls||''}"><div class="panel-h"><h2>${title}</h2>${desc?`<p>${desc}</p>`:''}</div><div class="body"></div></section>`); main.append(p); return p.querySelector('.body');}
function cards(parent,items){
  const w=el('<div class="cards"></div>');
  items.forEach(c=>{const b=el(`<${c.go?'button type="button"':'div'} class="card ${c.cls||''}"><span class="lbl">${c.dot?`<span class="dot" style="--c:${c.dot}"></span>`:''}${c.l}</span><span class="val num">${c.val}</span><span class="sub">${c.sub||''}</span></${c.go?'button':'div'}>`); if(c.go) b.onclick=c.go; w.append(b)});
  parent.append(w); return w;
}
function hbars(parent,items,max){
  const m=max||Math.max(...items.map(i=>i.n))||1;
  const w=el('<div class="hbars"></div>');
  items.forEach(i=>{const r=el(`<div class="hb ${i.go?'click':''}" title="${esc(i.l)}：${esc(i.tip||i.txt)}"><span>${esc(i.l)}</span><span class="t"><i style="width:${pct(i.n,m)}%;--c:${i.c||'var(--s1)'}"></i></span><span class="n num">${i.txt}</span></div>`); if(i.go) r.onclick=i.go; w.append(r)});
  parent.append(w);
}
const tip=document.getElementById('tip');
function showTip(e,html){tip.innerHTML=html; tip.hidden=false; const x=Math.min(e.clientX+14,innerWidth-tip.offsetWidth-8); tip.style.left=x+'px'; tip.style.top=(e.clientY+14)+'px';}
function hideTip(){tip.hidden=true;}

// ---------- Excel 匯出（SheetJS，按下時才載入） ----------
const XLSX_SRC='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
let xlsxP=null;
function loadXlsx(){ return xlsxP||(xlsxP=new Promise((ok,no)=>{const s=document.createElement('script'); s.src=XLSX_SRC; s.onload=()=>ok(window.XLSX); s.onerror=()=>{xlsxP=null; s.remove(); no(new Error('xlsx'))}; document.head.append(s);})); }
// header：欄名陣列；rows：二維陣列（文字照原樣、數字為數字；車牌等一律文字，不會被 Excel 改成日期）
function exportXlsx(name,header,rows){
  loadXlsx().then(X=>{ const ws=X.utils.aoa_to_sheet([header,...rows]);
    ws['!cols']=header.map((h,i)=>({wch:Math.min(40,Math.max(8,String(h).length*2+2,...rows.slice(0,200).map(r=>String(r[i]??'').length+2)))}));
    if(ws['!ref']) ws['!autofilter']={ref:ws['!ref']};
    const wb=X.utils.book_new(); X.utils.book_append_sheet(wb,ws,'名單'); X.writeFile(wb,String(name).replace(/[\\/:*?"<>|]/g,'_')+'.xlsx'); })
   .catch(()=>alert('Excel 匯出元件載入失敗（需要網路），請改用 CSV'));
}
// generic sortable table with CSV／Excel
function table(parent,{cols,rows,sort,dir=-1,onRow,search,name,rank,focus}){
  const box=el(`<div><div class="tbl-tools"><div>${search?`<label class="note">搜尋 <input type="search" id="q-${name}" placeholder="輸入姓名或廠別"></label>`:''}</div><div class="btn-row"><button type="button" class="btn" data-xlsx>⤓ 匯出 Excel</button><button type="button" class="btn" data-csv>⤓ CSV</button></div></div><div class="tbl-wrap"><table><thead></thead><tbody></tbody></table></div><div class="tbl-foot"></div></div>`);
  parent.append(box);
  let sk=sort||cols[1].k, sd=dir, q='';
  const val=(r,c)=>c.get?c.get(r):M[c.k]?M[c.k].f(r.r):r[c.k];
  const txt=(r,c)=>c.text?c.text(r):M[c.k]?cell(c.k,r.r):esc(val(r,c));
  function draw(){
    let rs=rows.filter(r=>!q||r.name.includes(q)||(r.branch||'').includes(q));
    const sc=cols.find(c=>c.k===sk);
    rs.sort((a,b)=>(a.other-b.other)||sd*((val(a,sc)>val(b,sc))-(val(a,sc)<val(b,sc))));
    const fk=focus||sk; const fc=cols.find(c=>c.k===fk);
    const maxF=fc&&M[fk]?Math.max(...rs.filter(r=>!r.other).map(r=>val(r,fc)))||1:0;
    box.querySelector('thead').innerHTML='<tr>'+(rank?'<th scope="col" class="l">名次</th>':'')+cols.map(c=>`<th scope="col" class="${c.l2?'l':''}" data-k="${c.k}" ${c.k===sk?`aria-sort="${sd<0?'descending':'ascending'}"`:''}>${c.t}${c.k===sk?(sd<0?' ▼':' ▲'):' ⇅'}</th>`).join('')+'</tr>';
    let n=0;
    box.querySelector('tbody').innerHTML=rs.map(r=>{ if(!r.other) n++; const rk=r.other?'—':(n<=3?['🥇','🥈','🥉'][n-1]:n);
      return `<tr class="${onRow&&!r.noclick?'click':''} ${r.other?'other':''}" data-i="${rows.indexOf(r)}">`+(rank?`<td class="l rank">${rk}</td>`:'')+cols.map(c=>{const bar=(c.k===fk&&maxF&&!r.other)?`<span class="cellbar" style="width:${Math.max(2,val(r,c)/maxF*56)}px"></span>`:''; return `<td class="${c.l2?'l':'num'}">${bar}${txt(r,c)}${c.k===cols[0].k&&r.other?' <span class="pill n">其他</span>':''}</td>`}).join('')+'</tr>'}).join('')||`<tr><td class="empty" colspan="${cols.length+(rank?1:0)}">沒有符合的資料</td></tr>`;
    box.querySelector('.tbl-foot').textContent=`共 ${rs.length} 筆｜點欄位標題可排序${onRow?'；點列可下鑽':''}`;
    box.querySelectorAll('th[data-k]').forEach(th=>th.onclick=()=>{const k=th.dataset.k; if(k===sk) sd*=-1; else {sk=k; sd=-1} draw()});
    if(onRow) box.querySelectorAll('tbody tr.click').forEach(tr=>tr.onclick=()=>onRow(rows[+tr.dataset.i]));
    box._rows=rs;
  }
  if(search){const inp=box.querySelector('input'); inp.oninput=()=>{q=inp.value.trim(); draw()};}
  box.querySelector('[data-csv]').onclick=()=>{
    const head=cols.map(c=>c.t); const lines=[head.join(',')];
    box._rows.forEach(r=>lines.push(cols.map(c=>{let x=val(r,c); if(M[c.k]&&M[c.k].rate) x=x.toFixed(1); else if(typeof x==='number') x=Math.round(x); x=String(x); return /[",\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x}).join(',')));
    const blob=new Blob(['﻿'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});
    const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`${name}_${scopeName()}_${D.asOf}.csv`; document.body.append(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
  };
  box.querySelector('[data-xlsx]').onclick=()=>{
    const rows=box._rows.map(r=>cols.map(c=>{let x=val(r,c); if(M[c.k]&&M[c.k].rate) return +x.toFixed(1); if(typeof x==='number') return isFinite(x)&&x!==99999&&x!==-1?Math.round(x*10)/10:''; return x==null?'':String(x)}));
    exportXlsx(`${name}_${scopeName()}_${D.asOf}`,cols.map(c=>c.t),rows);
  };
  draw(); return box;
}
const branchRows=()=>branchNames.map(b=>({name:b,r:D.branches[b],other:OTHER.has(b)}));
const nameCol={k:'name',t:'服務廠',l2:1,get:r=>r.name,text:r=>esc(r.name)};

function line(parent,pts,label){
  const box=el('<div class="chart"></div>'); parent.append(box);
  const W=Math.max(320,box.clientWidth||parent.clientWidth||640), H=240, L=58, R=16, T=14, B=30;
  const max=Math.max(...pts.map(p=>p.v))*1.1||1; const step=niceStep(max/4); const top=Math.ceil(max/step)*step;
  const x=i=>L+(W-L-R)*i/(pts.length-1), y=val=>T+(H-T-B)*(1-val/top);
  let g='';
  for(let t=0;t<=top+1;t+=step) g+=`<line x1="${L}" x2="${W-R}" y1="${y(t)}" y2="${y(t)}" stroke="#e2e6eb"/><text x="${L-8}" y="${y(t)+4}" text-anchor="end">${money(t)}</text>`;
  pts.forEach((p,i)=>{ if(W>620||i%2===0) g+=`<text x="${x(i)}" y="${H-8}" text-anchor="middle">${p.k.slice(2).replace('-','/')}</text>`});
  const P=pts.map((p,i)=>[x(i),y(p.v)]), inner=P.slice(1,-1);
  g+=`<path d="M${inner[0][0]},${y(0)} ${inner.map(q=>'L'+q).join(' ')} L${inner[inner.length-1][0]},${y(0)}Z" fill="var(--s1)" opacity=".1"/>`;
  g+=`<polyline points="${P.slice(0,2).join(' ')}" fill="none" stroke="var(--s1)" stroke-width="2" stroke-dasharray="4 4"/><polyline points="${P.slice(-2).join(' ')}" fill="none" stroke="var(--s1)" stroke-width="2" stroke-dasharray="4 4"/>`;
  g+=`<polyline points="${inner.join(' ')}" fill="none" stroke="var(--s1)" stroke-width="2" stroke-linejoin="round"/>`;
  P.forEach((q,i)=>{const part=i===0||i===P.length-1; g+=`<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="${part?'#fff':'var(--s1)'}" stroke="var(--s1)" stroke-width="2"/>`});
  g+=`<line class="xh" x1="0" x2="0" y1="${T}" y2="${H-B}" stroke="#cfd5dc" visibility="hidden"/>`;
  box.innerHTML=`<svg width="100%" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">${g}<rect x="${L}" y="${T}" width="${W-L-R}" height="${H-T-B}" fill="transparent"/></svg>`;
  const svg=box.querySelector('svg'), xh=box.querySelector('.xh');
  svg.addEventListener('pointermove',e=>{const rc=svg.getBoundingClientRect(); const sx=(e.clientX-rc.left)*W/rc.width; let i=Math.round((sx-L)/((W-L-R)/(pts.length-1))); i=Math.max(0,Math.min(pts.length-1,i)); const p=pts[i]; xh.setAttribute('x1',x(i)); xh.setAttribute('x2',x(i)); xh.setAttribute('visibility','visible'); showTip(e,`${p.k}${(i===0||i===pts.length-1)?'（半個月）':''}<br>營收 <b class="num">NT$${fmt(p.v)}</b><br>工單 <b class="num">${fmt(p.n)}</b> 張`)});
  svg.addEventListener('pointerleave',()=>{hideTip(); xh.setAttribute('visibility','hidden')});
}
function niceStep(raw){const p=Math.pow(10,Math.floor(Math.log10(raw))); const f=raw/p; return (f<=1?1:f<=2?2:f<=5?5:10)*p;}
function monthly(){const names=state.branch?[state.branch]:Object.keys(D.branches); return months.map(k=>{let n=0,s=0; names.forEach(b=>{const x=D.brMonth[b+'|'+k]; if(x){n+=x[0];s+=x[1]}}); return {k,n,v:s}});}

// ---------- alerts ----------
function alerts(){
  const A=D.all, out=[]; const rate=(r,k)=>pct(v(r,k),v(r,'veh'));
  if(!state.branch){
    if(v(A,'w_xlsmis')) out.push({sev:'crit',tag:'保固判定錯誤',msg:`<b class="num">${fmt(v(A,'w_xlsmis'))}</b> 台車總表「新車保固到期」仍標示「未過期」，但依 3 年或 100,000 km 先到者為準已過保，請更新總表。`,go:'#/warranty'});
    out.push({sev:'warn',tag:'保固即將到期',msg:`未來 30 天有 <b class="num">${fmt(v(A,'w_30'))}</b> 台車原廠保固到期，其中 <b class="num">${fmt(v(A,'act_w30'))}</b> 位車主可聯絡，建議安排到期前健檢。`,go:'#/warranty'});
    const worst=realBranches.slice().sort((a,b)=>rate(D.branches[b],'m_over')-rate(D.branches[a],'m_over'))[0];
    out.push({sev:'warn',tag:'保養逾期',msg:`${worst}保養逾期率 <b class="num">${p1(rate(D.branches[worst],'m_over'))}</b>，高於公司平均 ${p1(rate(A,'m_over'))} 共 <b class="num">${(rate(D.branches[worst],'m_over')-rate(A,'m_over')).toFixed(1)}</b> 個百分點。`,b:worst,go:'#/retention'});
    const wc=realBranches.slice().sort((a,b)=>rate(D.branches[b],'r_churn')-rate(D.branches[a],'r_churn'))[0];
    out.push({sev:'info',tag:'流失風險',msg:`${wc}超過一年未回廠比例 <b class="num">${p1(rate(D.branches[wc],'r_churn'))}</b>（公司 ${p1(rate(A,'r_churn'))}）。全公司高價值車主流失 <b class="num">${fmt(v(A,'hv_churn'))}</b> 位。`,b:wc,go:'#/retention'});
    out.push({sev:'info',tag:'資料品質',msg:`VIN 只有 <b class="num">${p1(rate(A,'vin'))}</b> 有填、Email ${p1(rate(A,'email'))}；${fmt(v(A,'w_pend'))} 台沒有領牌日，保固狀態待確認。`,go:'#/quality'});
  } else {
    const B=cur(), b=state.branch;
    if(v(B,'w_xlsmis')) out.push({sev:'crit',tag:'保固判定錯誤',msg:`${b}有 <b class="num">${fmt(v(B,'w_xlsmis'))}</b> 台車總表仍標示保固內，但依 3 年或 100,000 km 已過保。`,go:'#/warranty'});
    out.push({sev:rate(B,'m_over')>rate(A,'m_over')?'warn':'info',tag:'保養逾期',msg:`保養逾期率 <b class="num">${p1(rate(B,'m_over'))}</b>，公司平均 ${p1(rate(A,'m_over'))}；可聯絡待邀約 <b class="num">${fmt(v(B,'act_mover'))}</b> 位。`,go:'#/retention'});
    out.push({sev:v(B,'w_30')?'warn':'info',tag:'保固即將到期',msg:`30 天內保固到期 <b class="num">${fmt(v(B,'w_30'))}</b> 台、180 天內 <b class="num">${fmt(M.w_180all.f(B))}</b> 台。`,go:'#/warranty'});
    out.push({sev:rate(B,'r_churn')>rate(A,'r_churn')?'warn':'info',tag:'流失風險',msg:`超過一年未回廠 <b class="num">${p1(rate(B,'r_churn'))}</b>（公司 ${p1(rate(A,'r_churn'))}），高價值流失 <b class="num">${fmt(v(B,'hv_churn'))}</b> 位。`,go:'#/retention'});
  }
  return out;
}

// ---------- pages ----------
function pageBoard(main){
  const r=cur(), n=v(r,'veh');
  head(main,'營運總表',`${scopeName()}　一頁看懂：管理警示 → 今日行動 → 車輛與保固 → 服務廠排名`);
  const how=panel(main,'怎麼讀','', 'howto');
  how.innerHTML=`<ol><li>保固依「<b>3 年或 100,000 km，以先到者為準</b>」由系統重算；保固起始日＝領牌日。</li><li>活躍＝近 180 天有工單；流失風險＝超過 365 天未回廠；保養逾期＝最後定保日＋保養週期已過、且未滿 1 年。</li><li>「可聯絡」＝同意使用個資、非暫停聯絡、手機有效。今日行動只算可聯絡的車主。</li><li>上方「服務廠」可切換範圍；表格點列可下鑽到服務專員。</li></ol>`;
  const al=panel(main,'管理警示','依規則自動判斷，點擊看明細');
  const w=el('<div class="alerts"></div>'); al.append(w);
  alerts().forEach(a=>{const b=el(`<button type="button" class="alert sev-${a.sev}"><span class="tag">${a.tag}</span><span>${a.msg}</span><span class="go">查看 →</span></button>`); b.onclick=()=>{ if(a.b!==undefined){state.branch=a.b; save();} location.hash=a.go; if(location.hash===a.go) render(); }; w.append(b)});
  const ac=panel(main,'今日行動','僅計入可聯絡車主');
  cards(ac,[
    {cls:'warn',dot:'var(--warn)',l:'保養逾期，邀約回廠',val:fmt(v(r,'act_mover')),sub:`全部逾期 ${fmt(v(r,'m_over'))} 台`,go:()=>location.hash='#/retention'},
    {cls:'crit',dot:'var(--crit)',l:'保固 30 天內到期，安排健檢',val:fmt(v(r,'act_w30')),sub:`全部 ${fmt(v(r,'w_30'))} 台；180 天內 ${fmt(M.w_180all.f(r))} 台`,go:()=>location.hash='#/warranty'},
    {cls:'info',dot:'var(--serious)',l:'高價值車主一年未回廠',val:fmt(v(r,'act_hvchurn')),sub:`全部 ${fmt(v(r,'hv_churn'))} 位（12 個月 ≥ 3 萬）`,go:()=>location.hash='#/retention'},
    {cls:'info',dot:'var(--s1)',l:'30 天內該保養，預先提醒',val:fmt(v(r,'m_due30')),sub:'依最後定保日＋保養週期',go:()=>location.hash='#/retention'},
  ]);
  const kp=panel(main,'車輛與客戶',scopeName());
  cards(kp,[
    {l:'車輛數',val:fmt(n),sub:`公司法人 ${fmt(v(r,'company'))} 台`},
    {l:'活躍車輛',val:fmt(v(r,'r_act')),sub:p1(pct(v(r,'r_act'),n))+' 近 180 天回廠'},
    {l:'流失風險',val:fmt(v(r,'r_churn')),sub:p1(pct(v(r,'r_churn'),n))+' 超過 1 年未回'},
    {l:'保固內車輛',val:fmt(v(r,'w_in')),sub:'年限與里程皆未到',go:()=>location.hash='#/warranty'},
    {l:'可聯絡車主',val:fmt(v(r,'contactable')),sub:p1(pct(v(r,'contactable'),n))},
    {l:'12 個月工單金額',val:money(v(r,'rev12')),sub:`${fmt(v(r,'ro12'))} 張工單`,go:()=>location.hash='#/revenue'},
  ]);
  if(!state.branch){
    const t=panel(main,'服務廠排名','依保養逾期待邀約排序；點列看該廠服務專員');
    table(t,{name:'服務廠排名',rank:1,rows:branchRows(),sort:'act_mover',cols:[nameCol,
      {k:'veh',t:'車輛'},{k:'act_rate',t:'活躍率'},{k:'act_mover',t:'保養逾期待邀約'},{k:'act_w30',t:'保固到期待聯絡'},{k:'hv_churn',t:'高價值流失'},{k:'w_expkm',t:'里程過保'},{k:'contact_rate',t:'可聯絡率'},{k:'rev12',t:'12 個月金額'}],
      onRow:x=>setBranch(x.name,'#/advisors')});
  } else {
    const t=panel(main,`${esc(state.branch)}服務專員`,'依前一張工單的接待人員');
    peopleTable(t,'adv','act_mover');
  }
}

function pageWarranty(main){
  const r=cur();
  head(main,'保固管理','一般新車原廠保固：3 年／100,000 km，以先到者為準');
  const top=el('<div class="grid2"></div>'); main.append(top);
  const p1b=el('<section class="panel"><div class="panel-h"><h2>保固狀態組成</h2><p>系統重算，非沿用 Excel 欄位</p></div><div class="body"></div></section>'); top.append(p1b); const b=p1b.querySelector('.body');
  b.append(el(`<div class="rule"><b>保固內 ＝ 領牌日起未滿 36 個月 且 最後有效實際里程未達 100,000 km。</b>任一條件先到即過保。排除 &lt;100 km 的假里程。</div>`));
  const exp180=M.w_180all.f(r);
  const segs=[{l:'保固內',n:v(r,'w_in')-exp180,c:'var(--good)'},{l:'180 天內到期',n:exp180,c:'var(--warn)'},{l:'里程已達 10 萬（年限內）',n:v(r,'w_expkm'),c:'var(--crit)'},{l:'已過保（年限）',n:v(r,'w_exp'),c:'var(--neutral)'},{l:'待確認（無領牌日）',n:v(r,'w_pend'),c:'var(--line-2)'}];
  const tot=segs.reduce((a,s)=>a+s.n,0)||1;
  const bar=el('<div class="wbar" role="img" aria-label="保固狀態組成"></div>');
  segs.filter(s=>s.n).forEach(s=>{const sp=el(`<span style="width:${pct(s.n,tot)}%;background:${s.c}"></span>`); sp.onpointermove=e=>showTip(e,`${s.l}<br><b class="num">${fmt(s.n)}</b> 台（${p1(pct(s.n,tot))}）`); sp.onpointerleave=hideTip; bar.append(sp)});
  b.append(bar); b.append(el(`<div class="legend">${segs.map(s=>`<span><span class="dot" style="--c:${s.c}"></span>${s.l} <b class="num">${fmt(s.n)}</b></span>`).join('')}</div>`));
  const p2=el('<section class="panel"><div class="panel-h"><h2>保固預警</h2><p>門檻可由管理者自訂</p></div><div class="kv"></div></section>'); top.append(p2);
  const rows=[['保固內','g','保固內',v(r,'w_in')],['未來 30 天到期','y','年限',v(r,'w_30')],['未來 31～90 天到期','y','年限',v(r,'w_90')],['未來 91～180 天到期','y','年限',v(r,'w_180')],['保固內，80,000～89,999 km','y','里程',v(r,'w_km80')],['保固內，90,000～94,999 km','y','里程',v(r,'w_km90')],['保固內，95,000～99,999 km','y','里程',v(r,'w_km95')],['年限內但 ≥100,000 km（應為已過保）','r','已過保',v(r,'w_expkm')],['保固內但無可信里程','n','待確認',v(r,'w_nokm')],['沒有領牌日','n','待確認',v(r,'w_pend')]];
  p2.querySelector('.kv').innerHTML=rows.map(x=>`<div>${x[0]}<span class="pill ${x[1]}">${x[2]}</span></div><div class="num">${fmt(x[3])}</div>`).join('');
  const t=panel(main,state.branch?`${esc(state.branch)}服務專員`:'各服務廠保固',state.branch?'':'點列看該廠服務專員');
  if(state.branch) peopleTable(t,'adv','w_180all',['veh','w_in','w_30','w_180all','w_km80','w_expkm','act_w30']);
  else table(t,{name:'保固_服務廠',rows:branchRows(),sort:'w_180all',cols:[nameCol,{k:'veh',t:'車輛'},{k:'w_in',t:'保固內'},{k:'w_30',t:'30 天到期'},{k:'w_90',t:'31～90 天'},{k:'w_180all',t:'180 天內到期'},{k:'w_km80',t:'≥80,000 km'},{k:'w_km90',t:'≥90,000 km'},{k:'w_expkm',t:'里程過保'},{k:'w_pend',t:'待確認'},{k:'act_w30',t:'30 天到期可聯絡'}],onRow:x=>setBranch(x.name)});
}

function pageRetention(main){
  const r=cur();
  head(main,'回廠與保養','距最近一次工單天數、保養週期與流失風險');
  cards(main,[
    {cls:'good',l:'活躍（≤180 天）',val:fmt(v(r,'r_act')),sub:p1(pct(v(r,'r_act'),v(r,'veh')))},
    {cls:'warn',l:'沉睡（181～365 天）',val:fmt(v(r,'r_dorm')),sub:p1(pct(v(r,'r_dorm'),v(r,'veh')))},
    {cls:'crit',l:'流失風險（>365 天）',val:fmt(v(r,'r_churn')),sub:p1(pct(v(r,'r_churn'),v(r,'veh')))},
    {cls:'warn',l:'保養逾期',val:fmt(v(r,'m_over')),sub:`可聯絡 ${fmt(v(r,'act_mover'))} 位`},
    {cls:'info',l:'30 天內該保養',val:fmt(v(r,'m_due30')),sub:'預先提醒'},
    {cls:'crit',l:'高價值流失',val:fmt(v(r,'hv_churn')),sub:`可聯絡 ${fmt(v(r,'act_hvchurn'))} 位`},
  ]);
  const g=el('<div class="grid2"></div>'); main.append(g);
  const a=el('<section class="panel"><div class="panel-h"><h2>回廠狀態分布</h2><p>距最近一次工單</p></div></section>'); g.append(a);
  hbars(a,[{l:'≤180 天',n:v(r,'r_act'),c:'var(--good)',txt:fmt(v(r,'r_act'))},{l:'181～365 天',n:v(r,'r_dorm'),c:'var(--warn)',txt:fmt(v(r,'r_dorm'))},{l:'>365 天',n:v(r,'r_churn'),c:'var(--crit)',txt:fmt(v(r,'r_churn'))},{l:'無紀錄',n:v(r,'r_none'),c:'var(--neutral)',txt:fmt(v(r,'r_none'))}]);
  const c=el('<section class="panel"><div class="panel-h"><h2>各廠保養逾期率</h2><p>點長條切換到該廠</p></div></section>'); g.append(c);
  hbars(c,realBranches.map(b=>({l:b,n:M.m_over_rate.f(D.branches[b]),txt:p1(M.m_over_rate.f(D.branches[b])),c:b===state.branch?'var(--s2)':'var(--s1)',go:()=>setBranch(b)})).sort((x,y)=>y.n-x.n),100);
  const t=panel(main,state.branch?`${esc(state.branch)}服務專員`:'各服務廠回廠與保養',state.branch?'':'點列看該廠服務專員');
  if(state.branch) peopleTable(t,'adv','act_mover',['veh','act_rate','r_churn','m_over','m_due30','act_mover','hv_churn']);
  else table(t,{name:'回廠保養_服務廠',rows:branchRows(),sort:'m_over_rate',cols:[nameCol,{k:'veh',t:'車輛'},{k:'act_rate',t:'活躍率'},{k:'r_dorm',t:'沉睡'},{k:'r_churn',t:'流失風險'},{k:'churn_rate',t:'流失率'},{k:'m_over',t:'保養逾期'},{k:'m_over_rate',t:'逾期率'},{k:'m_due30',t:'30 天內該保養'},{k:'act_mover',t:'逾期可聯絡'},{k:'hv_churn',t:'高價值流失'}],onRow:x=>setBranch(x.name)});
}

function pageVehicles(main){
  const r=cur();
  head(main,'車齡與車型','依領牌日計算車齡；車型為原始車型代碼');
  const g=el('<div class="grid2"></div>'); main.append(g);
  const a=el('<section class="panel"><div class="panel-h"><h2>車齡分布</h2><p>'+scopeName()+'</p></div></section>'); g.append(a);
  hbars(a,[['0～3 年','age0_3'],['4～6 年','age4_6'],['7～10 年','age7_10'],['11 年以上','age11']].map(([l,k])=>({l,n:v(r,k),txt:fmt(v(r,k))+'（'+p1(pct(v(r,k),v(r,'veh')-v(r,'w_pend')))+'）'})));
  const b=el('<section class="panel"><div class="panel-h"><h2>車型分類</h2><p>全公司；依 2418 確認的車型分類規則，清單外為他牌</p></div></section>'); g.append(b);
  const ms=Object.entries(D.models); hbars(b,ms.map(([k,n])=>({l:k,n,txt:fmt(n)})));
  const c=panel(main,'客戶類型',scopeName());
  cards(c,[{l:'個人車主',val:fmt(v(r,'veh')-v(r,'company')),sub:p1(pct(v(r,'veh')-v(r,'company'),v(r,'veh')))},{l:'公司法人',val:fmt(v(r,'company')),sub:p1(pct(v(r,'company'),v(r,'veh')))},{l:'高價值車主',val:fmt(v(r,'hv')),sub:'12 個月工單 ≥ NT$30,000'},{l:'每車年消費',val:'NT$'+fmt(M.avg_rev.f(r)),sub:'12 個月工單金額 ÷ 車輛數'}]);
  if(!state.branch){const t=panel(main,'各服務廠車齡結構','點列切換到該廠');
    table(t,{name:'車齡_服務廠',rows:branchRows(),sort:'veh',cols:[nameCol,{k:'veh',t:'車輛'},{k:'a03',t:'0～3 年',get:x=>v(x.r,'age0_3'),text:x=>fmt(v(x.r,'age0_3'))},{k:'a46',t:'4～6 年',get:x=>v(x.r,'age4_6'),text:x=>fmt(v(x.r,'age4_6'))},{k:'a710',t:'7～10 年',get:x=>v(x.r,'age7_10'),text:x=>fmt(v(x.r,'age7_10'))},{k:'a11',t:'11 年以上',get:x=>v(x.r,'age11'),text:x=>fmt(v(x.r,'age11'))},{k:'avg_rev',t:'每車年消費'}],onRow:x=>setBranch(x.name)});}
}

function pageRevenue(main){
  head(main,'工單營收','工單總金額，依結帳月份');
  const pts=monthly(); const tot=pts.reduce((a,p)=>a+p.v,0), ros=pts.reduce((a,p)=>a+p.n,0);
  cards(main,[{l:'一年工單金額',val:money(tot),sub:RO_RANGE()},{l:'工單數',val:fmt(ros),sub:'張'},{l:'平均單張金額',val:'NT$'+fmt(ros?tot/ros:0),sub:''},{l:'月平均（完整月）',val:money(pts.slice(1,-1).reduce((a,p)=>a+p.v,0)/(pts.length-2)),sub:'不含頭尾半個月'}]);
  const a=panel(main,'月工單營收',scopeName()+'；空心點為半個月資料');
  line(a,pts,scopeName()+'每月工單營收');
  const g=el('<div class="grid2"></div>'); main.append(g);
  const c=el('<section class="panel"><div class="panel-h"><h2>營收結構</h2><p>依工單類別欄位加總</p></div></section>'); g.append(c);
  const names=state.branch?[state.branch]:Object.keys(D.brCat); const sums=D.catNames.map((n,i)=>names.reduce((s,b)=>s+((D.brCat[b]||[])[i]||0),0)); const st=sums.reduce((x,y)=>x+y,0)||1;
  hbars(c,D.catNames.map((n,i)=>({l:n,n:sums[i],txt:money(sums[i]),tip:'NT$'+fmt(sums[i])+'（'+p1(pct(sums[i],st))+'）'})).sort((x,y)=>y.n-x.n));
  const d=el('<section class="panel"><div class="panel-h"><h2>工單類別</h2><p>全公司張數</p></div></section>'); g.append(d);
  const rt=Object.entries(D.roType).sort((x,y)=>y[1]-x[1]); hbars(d,rt.map(([k,n])=>({l:k,n,txt:fmt(n)})));
  if(!state.branch){const t=panel(main,'各服務廠營收','依結帳服務廠；點列切換到該廠');
    const rows=Object.keys(D.brCat).map(b=>{let n=0,s=0; months.forEach(m=>{const x=D.brMonth[b+'|'+m]; if(x){n+=x[0];s+=x[1]}}); return {name:b,r:D.branches[b]||null,ro:n,rev:s,other:OTHER.has(b),noclick:!D.branches[b]}});
    table(t,{name:'營收_服務廠',rank:1,rows,sort:'rev',cols:[nameCol,{k:'rev',t:'工單金額',get:x=>x.rev,text:x=>money(x.rev)},{k:'ro',t:'工單數',get:x=>x.ro,text:x=>fmt(x.ro)},{k:'avg',t:'平均單張',get:x=>x.ro?x.rev/x.ro:0,text:x=>'NT$'+fmt(x.ro?x.rev/x.ro:0)},...D.catNames.slice(0,6).map((c,i)=>({k:'c'+i,t:c,get:x=>(D.brCat[x.name]||[])[i]||0,text:x=>money((D.brCat[x.name]||[])[i]||0)}))],onRow:x=>D.branches[x.name]&&setBranch(x.name)});}
}

function pageBranches(main){
  head(main,'服務廠比較','所有指標並列；點欄位排序、點列進入該廠服務專員');
  const t=panel(main,'服務廠總表','灰色列為外修、鈑噴中心、他經銷商保養等非一般服務廠');
  table(t,{name:'服務廠比較',rank:1,rows:branchRows(),sort:'veh',cols:[nameCol,{k:'veh',t:'車輛'},{k:'act_rate',t:'活躍率'},{k:'churn_rate',t:'流失率'},{k:'m_over_rate',t:'保養逾期率'},{k:'w_in',t:'保固內'},{k:'w_180all',t:'保固 180 天內到期'},{k:'w_expkm',t:'里程過保'},{k:'hv',t:'高價值'},{k:'hv_churn',t:'高價值流失'},{k:'contact_rate',t:'可聯絡率'},{k:'consent_rate',t:'個資同意率'},{k:'rev12',t:'12 個月金額'},{k:'avg_rev',t:'每車年消費'}],onRow:x=>setBranch(x.name,'#/advisors')});
}

function peopleRows(kind){
  const src=kind==='adv'?D.advisors:kind==='tech'?(D.techs||{}):D.brSales;
  const oth=k=>k.endsWith('|未指派')||(kind==='tech'&&k.endsWith('|其他技師'));
  if(state.branch) return Object.keys(src).filter(k=>k.split('|')[0]===state.branch).map(k=>({name:k.slice(k.indexOf('|')+1),branch:state.branch,r:src[k],other:oth(k)}));
  if(kind==='sales') return Object.keys(D.sales).map(k=>({name:k,branch:'',r:D.sales[k],other:k==='未指派'}));
  return Object.keys(src).filter(k=>!OTHER.has(k.split('|')[0])).map(k=>({name:k.slice(k.indexOf('|')+1),branch:k.split('|')[0],r:src[k],other:oth(k)}));
}
function peopleTable(parent,kind,sort,keys){
  const ks=keys||['veh','act_rate','churn_rate','m_over','act_mover','w_180all','act_w30','hv_churn','contact_rate','rev12'];
  const lbl=kind==='adv'?'服務專員':kind==='tech'?'技術專員':'關懷業務';
  const cols=[{k:'name',t:lbl,l2:1,get:r=>r.name,text:r=>esc(r.name)}];
  const showBranch=!state.branch&&kind!=='sales';
  if(showBranch) cols.push({k:'branch',t:'服務廠',l2:1,get:r=>r.branch,text:r=>esc(r.branch)});
  ks.forEach(k=>cols.push({k,t:M[k].l.replace(/（.*）/,'')}));
  table(parent,{name:lbl,rank:1,rows:peopleRows(kind),sort,cols,search:1,onRow:showBranch?(x=>setBranch(x.branch)):null});
}
function pagePeople(kind){return function(main){
  const isAdv=kind!=='sales', lbl=kind==='adv'?'服務專員':kind==='tech'?'技術專員':'關懷業務';
  head(main,lbl,kind==='tech'?'依每台車前一張工單的承修技師歸屬（技師名單外顯示「其他技師」，不列入排名）':isAdv?'依每台車前一張工單的接待人員歸屬':'依「關懷指派」欄判定的業務歸屬（優先取銷售人員名單中的人）'+(state.branch?'；只計入上次在本廠保養的車':''));
  const rows=peopleRows(kind).filter(x=>!x.other);
  const top=(k)=>rows.slice().sort((a,b)=>M[k].f(b.r)-M[k].f(a.r))[0];
  const tv=top('veh'), to=top('act_mover'), tw=top('act_w30');
  cards(main,[
    {l:kind==='tech'?'技術專員人數':isAdv?'服務專員人數':'業務人數',val:fmt(rows.length),sub:scopeName()},
    {l:'負責車輛最多',val:tv?esc(tv.name):'—',sub:tv?`${tv.branch?esc(tv.branch)+'｜':''}${fmt(v(tv.r,'veh'))} 台`:''},
    {cls:'warn',l:'保養逾期待邀約最多',val:to?esc(to.name):'—',sub:to?`${fmt(v(to.r,'act_mover'))} 位`:''},
    {cls:'crit',l:'保固到期待聯絡最多',val:tw?esc(tw.name):'—',sub:tw?`${fmt(v(tw.r,'act_w30'))} 位`:''},
  ]);
  if(kind!=='sales') prefPanel(main,kind);  // 指定偏好放在排名表上方，打開頁面就看得到
  const t=panel(main,lbl+'排名',state.branch?esc(state.branch):(isAdv?'全公司（不含非一般服務廠）；點列切換到該廠':'全公司'));
  if(kind==='tech'&&!D.techs){ t.append(el('<p class=\"note\">尚無技師彙總資料，請重新執行 tools/regenerate-all.ps1。</p>')); return; }
  peopleTable(t,kind,'act_mover');
  main.append(el(`<p class="note">再往下的客戶名單（Customer 360 → Vehicle 360）含個資，不在此儀表板呈現，需在正式 CRM 系統依權限開啟。</p>`));
}}

// ---------- 指定偏好：客戶近 3 次有 2 次以上找同一位服務專員／技師（總表「指定服專姓名」「指定技師姓名」） ----------
function prefPanel(main,kind){
  const isAdv=kind==='adv', lbl=isAdv?'服務專員':'技術專員', key=isAdv?'指定服專':'指定技師', served=x=>isAdv?x.adv:x.tech;
  const box=el('<div style="display:grid;gap:16px"></div>'); main.append(box);
  const p=panel(box,`${lbl}指定偏好`,`近 3 次回廠有 2 次以上找同一位${isAdv?'服務專員':'技師'}＝指定；${state.branch?esc(state.branch):'全公司'}；點列看被指定的車輛並匯出 Excel`);
  p.append(el('<p class="note">載入車輛資料中…</p>'));
  loadVehicles().then(()=>{
    const rows=V.rows.filter(x=>!state.branch||x.br===state.branch);
    const S={}; const get=n=>S[n]=S[n]||{name:n,br:{},n:0,des:[],self:0};
    rows.forEach(x=>{ const s=served(x); if(s&&!/^(其他|未指派)/.test(s)){ const o=get(s); o.n++; o.br[x.br]=(o.br[x.br]||0)+1; }
      const d=vv(x,key); if(d){ const o=get(d); o.des.push(x); if(d===s) o.self++; } });
    const R=Object.values(S).filter(o=>o.n>0||o.des.length>0).map(o=>{ const d=o.des, dn=d.length;
      return {name:o.name,branch:Object.entries(o.br).sort((a,b)=>b[1]-a[1])[0]?.[0]||'',o,n:o.n,dn,self:o.self,rate:o.n?o.self/o.n*100:0,
        spend:dn?d.reduce((a,x)=>a+x.spend,0)/dn:0, act:dn?d.filter(x=>x.days<=180).length/dn*100:0, other:o.n<20}; });
    const totN=rows.filter(x=>vv(x,key)).length;
    p.innerHTML=`<p class="note">共 ${fmt(rows.length)} 台中，${fmt(totN)} 台（${p1(pct(totN,rows.length))}）有指定${isAdv?'服務專員':'技師'}；負責車輛未滿 20 台的人員排在最後、不列入排名。指定率＝負責車輛（前一張工單是他）中，客戶也指定他的比例；被指定車輛＝所有指定他的車（最近一次可能由別人接待）</p>`;
    const det=el('<div></div>');
    table(p,{name:`${lbl}指定偏好`,rank:1,rows:R,sort:'rate',search:1,onRow:r=>show(r),cols:[
      {k:'name',t:lbl,l2:1,get:r=>r.name,text:r=>esc(r.name)},
      {k:'branch',t:'主要服務廠',l2:1,get:r=>r.branch,text:r=>esc(r.branch||'—')},
      {k:'n',t:'負責車輛',get:r=>r.n,text:r=>fmt(r.n)},
      {k:'dn',t:'被指定車輛',get:r=>r.dn,text:r=>fmt(r.dn)},
      {k:'self',t:'負責車輛中指定他',get:r=>r.self,text:r=>fmt(r.self)},
      {k:'rate',t:'指定率',get:r=>r.rate,text:r=>p1(r.rate)},
      {k:'spend',t:'指定客平均一年消費',get:r=>r.spend,text:r=>r.dn?'NT$'+fmt(r.spend):'—'},
      {k:'act',t:'指定客近 180 天回廠率',get:r=>r.act,text:r=>r.dn?p1(r.act):'—'},
    ]});
    box.append(det);
    function show(r){ det.innerHTML=''; const list=r.o.des; const d=panel(det,`指定 ${esc(r.name)} 的車輛`,`${fmt(list.length)} 台；指定率 ${p1(r.rate)}`);
      const bx=el(`<div class="btn-row" style="margin-bottom:8px"><button type="button" class="btn">⤓ 匯出指定 ${esc(r.name)} 的車輛名單（Excel）</button></div>`); bx.querySelector('button').onclick=()=>exportVehicles(`指定${lbl}_${r.name}_${D.asOf}`,list); d.append(bx);
      const g=el('<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px"></div>'); d.append(g);
      const dist=(title,fn)=>{ const m={}; list.forEach(x=>{const k=fn(x)||'—'; m[k]=(m[k]||0)+1}); const q=panel(g,title,''); hbars(q,Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,n])=>({l:k,n,txt:fmt(n)+'（'+p1(pct(n,list.length))+'）'}))); };
      dist('服務廠',x=>x.br); dist('車型',x=>x.model); dist('回廠狀況',x=>(RECENCY.find(rr=>rr[2](x))||[])[1]);
      det.scrollIntoView({block:'start'}); }
  }).catch(()=>{ p.innerHTML='<p class="note">找不到車輛資料，無法計算指定偏好。</p>'; });
}

function pageQuality(main){
  const r=cur(), n=v(r,'veh');
  head(main,'資料品質','欄位完整率與需人工確認的例外');
  const a=panel(main,'欄位完整率',scopeName());
  hbars(a,[['手機有效','mob_ok'],['里程可用','km_ok'],['生日','birth'],['個資同意','c_yes'],['VIN','vin'],['Email','email']].map(([l,k])=>{const p=pct(v(r,k),n); return {l,n:p,c:p>=90?'var(--good)':p>=60?'var(--warn)':'var(--crit)',txt:p1(p)+'（'+fmt(v(r,k))+'）'}}),100);
  const e=panel(main,'例外清單（全公司）','Phase 2 匯入時列入 Exception Report，不可自行猜測');
  e.innerHTML='<div class="kv">'+[
    ['總表標「未過期」但實際里程 ≥100,000 km（應為已過保）',fmt(v(D.all,'w_xlsmis'))+' 台'],['沒有領牌日（保固待確認）',fmt(v(D.all,'w_pend'))+' 台'],['前一里程 <100 km 的假里程讀值','2,647 筆'],['延長保固到期日早於原廠到期日','13,272 筆'],['手機號碼無效（補 0 後仍不符格式）','7,670 筆'],['同一手機對應 2～5 位不同車主','182 支'],['車型空白（總表顯示為 0）','15 台'],['個資拒絕／未授權（不可行銷）',fmt(v(D.all,'c_no'))+'／'+fmt(v(D.all,'c_none'))],['暫停聯絡',fmt(v(D.all,'dnc'))+' 台']
  ].map(x=>`<div>${x[0]}</div><div class="num">${x[1]}</div>`).join('')+'</div>';
  if(!state.branch){const t=panel(main,'各服務廠資料品質','點列切換到該廠');
    table(t,{name:'資料品質_服務廠',rows:branchRows(),sort:'mob_rate',dir:1,cols:[nameCol,{k:'veh',t:'車輛'},{k:'mob_rate',t:'手機有效'},{k:'km_rate',t:'里程可用'},{k:'birth_rate',t:'生日'},{k:'vin_rate',t:'VIN'},{k:'email_rate',t:'Email'},{k:'consent_rate',t:'個資同意'},{k:'w_pend',t:'無領牌日'}],onRow:x=>setBranch(x.name)});}
}

// ---------- 零件更換、商機規劃（資料：data/insights.js，只有彙總數字與員工姓名） ----------
const I=window.YX_INSIGHTS||null;
function needI(main){ if(I) return true; main.append(el('<section class="panel"><p style="margin:0">尚未產生零件與商機資料（data/insights.js），請執行 tools/regenerate-all.ps1。</p></section>')); return false; }
const ruleOf=c=>(I&&I.rules.find(r=>r.code===c))||{name:c,desc:'',price:null};
const sum3=o=>Object.values(o||{}).reduce((a,x)=>[a[0]+x[0],a[1]+x[1],a[2]+x[2]],[0,0,0]);
let partSel=null;

function pageParts(main){
  head(main,'零件更換','各零件的更換紀錄與近 12 個月更換台數；來源：總表「最後一次更換時間」與「年度施作次數」欄');
  if(!needI(main)) return;
  const br=state.branch, P=br?(I.parts.branches[br]||{}):I.parts.all, S=br?(I.services.branches[br]||{}):I.services.all, veh=v(cur(),'veh');
  const how=panel(main,'資料範圍','','howto');
  how.innerHTML='<ol><li>輪胎、電瓶、空氣芯、空調濾網、雨刷、來令片、皮帶、火星塞：只有 <b>'+RO_RANGE()+'</b> 的更換紀錄（一年內維修次數-4W0）。</li><li>水箱、三角架、引擎腳、碟盤、避震器等其他零件：紀錄從 <b>2024-01</b> 起。</li><li>「沒有紀錄」代表資料期間內沒有在裕信更換，不代表從未更換。</li></ol>';
  const g=n=>P[n]||[0,0], per=n=>veh?g(n)[1]/veh*100:0;
  const names=I.parts.names.slice().sort((a,b)=>g(b)[1]-g(a)[1]);
  cards(main,names.slice(0,4).map(n=>({l:n+'（近 12 個月）',val:fmt(g(n)[1]),sub:'每百台 '+per(n).toFixed(1)+' 台'})));
  const t=panel(main,'各零件更換台數',scopeName()+'；點列看各服務廠比較');
  table(t,{name:'零件更換',rank:1,rows:names.map(n=>({name:n})),sort:'l12',cols:[
    {k:'name',t:'零件',l2:1,get:r=>r.name,text:r=>esc(r.name)},
    {k:'l12',t:'近 12 個月更換台數',get:r=>g(r.name)[1],text:r=>fmt(g(r.name)[1])},
    {k:'per',t:'每百台',get:r=>per(r.name),text:r=>per(r.name).toFixed(1)},
    {k:'rec',t:'資料期間內有紀錄台數',get:r=>g(r.name)[0],text:r=>fmt(g(r.name)[0])}],
    onRow:r=>{partSel=r.name; render()}});
  const ps=partSel&&I.parts.names.includes(partSel)?partSel:names[0];
  const b=panel(main,'各服務廠比較：'+esc(ps),'近 12 個月更換台數與每百台更換數；點長條切換到該廠');
  hbars(b,realBranches.map(x=>{const a=(I.parts.branches[x]||{})[ps]||[0,0], vv=v(D.branches[x],'veh'), pr=vv?a[1]/vv*100:0; return {l:x,n:pr,txt:fmt(a[1])+' 台／每百台 '+pr.toFixed(1),c:x===br?'var(--s2)':'var(--s1)',go:()=>setBranch(x)}}).sort((p,q)=>q.n-p.n));
  const sv=panel(main,'年度服務施作','各年有施作的車輛數；「待回購」＝2025 年有施作、2026 年尚未施作');
  table(sv,{name:'年度服務',rows:I.services.names.map(n=>({name:n,a:S[n]||[0,0,0,0]})),sort:'renew',cols:[
    {k:'name',t:'服務項目',l2:1,get:r=>r.name,text:r=>esc(r.name)},
    {k:'y24',t:'2024',get:r=>r.a[0],text:r=>fmt(r.a[0])},{k:'y25',t:'2025',get:r=>r.a[1],text:r=>fmt(r.a[1])},{k:'y26',t:'2026',get:r=>r.a[2],text:r=>fmt(r.a[2])},
    {k:'renew',t:'待回購',get:r=>r.a[3],text:r=>fmt(r.a[3])}]});
}

function pageOpps(main){
  head(main,'商機規劃','依規則從每台車的保養、保固、零件與年度服務紀錄找出商機；規則與單價為預設值，待 2418 確認');
  if(!needI(main)) return;
  const br=state.branch, O=br?(I.opps.branches[br]||{}):I.opps.all, car=I.cars[br?'br|'+br:'all']||[0,0,0], tot=sum3(O);
  cards(main,[
    {cls:'info',l:'有商機的車輛',val:fmt(car[1]),sub:'占 '+p1(pct(car[1],car[0]))+'（共 '+fmt(car[0])+' 台）'},
    {cls:'good',l:'可聯絡且有商機',val:fmt(car[2]),sub:'同意個資、非暫停聯絡、有手機'},
    {cls:'warn',l:'商機筆數',val:fmt(tot[0]),sub:'其中可聯絡 '+fmt(tot[1])+' 筆'},
    {cls:'crit',l:'潛在金額',val:'NT$'+money(tot[2]),sub:'單價 × 筆數，未乘成交率'}]);
  const how=panel(main,'怎麼讀','','howto');
  how.innerHTML='<ol><li>這是<b>規則判斷</b>，不是 AI 預測；金額是「單價 × 筆數」的潛在值，沒有乘上成交率。</li><li>零件類商機是「近 12 個月未在裕信更換＋車齡／里程達門檻」的推估，聯絡前請先確認車況。</li><li>單價空白的規則自動取工單中位數；標示「待提供」的年度服務還沒有價格，金額以 0 計。</li><li>點商機列可直接到「車輛查詢」看是哪些車。</li></ol>';
  const t=panel(main,'各類商機',scopeName()+'；點列看車輛名單');
  table(t,{name:'商機規劃',rank:1,rows:I.rules.map(r=>{const a=O[r.code]||[0,0,0]; return {name:r.name,code:r.code,n:a[0],c:a[1],val:a[2],price:r.price,desc:r.desc}}),sort:'val',cols:[
    {k:'name',t:'商機',l2:1,get:r=>r.name,text:r=>esc(r.name)},
    {k:'n',t:'車輛數',get:r=>r.n,text:r=>fmt(r.n)},{k:'c',t:'可聯絡',get:r=>r.c,text:r=>fmt(r.c)},
    {k:'price',t:'單價',get:r=>r.price||0,text:r=>r.price==null?'<span class="pill y">待提供</span>':'NT$'+fmt(r.price)},
    {k:'val',t:'潛在金額',get:r=>r.val,text:r=>'NT$'+fmt(r.val)},
    {k:'desc',t:'判斷規則',l2:1,get:r=>r.desc,text:r=>'<span class="note">'+esc(r.desc)+'</span>'}],
    onRow:r=>{LF.opp=r.code; LF.page=0; LF.br=br||''; location.hash='#/lookup'}});
  if(!br){
    const b=panel(main,'各服務廠商機','點列切換到該廠');
    table(b,{name:'商機_服務廠',rank:1,rows:branchNames.map(x=>{const o=I.opps.branches[x]||{}, cs=I.cars['br|'+x]||[0,0,0], s=sum3(o), top=Object.entries(o).sort((p,q)=>q[1][2]-p[1][2])[0]; return {name:x,other:OTHER.has(x),cars:cs[0],hc:cs[1],hcc:cs[2],n:s[0],val:s[2],top:top?ruleOf(top[0]).name:'—'}}),sort:'val',cols:[nameCol,
      {k:'cars',t:'車輛',get:r=>r.cars,text:r=>fmt(r.cars)},{k:'hc',t:'有商機車輛',get:r=>r.hc,text:r=>fmt(r.hc)},{k:'hcc',t:'可聯絡且有商機',get:r=>r.hcc,text:r=>fmt(r.hcc)},
      {k:'n',t:'商機筆數',get:r=>r.n,text:r=>fmt(r.n)},{k:'val',t:'潛在金額',get:r=>r.val,text:r=>money(r.val)},{k:'top',t:'金額最高的商機',l2:1,get:r=>r.top,text:r=>esc(r.top)}],
      onRow:r=>setBranch(r.name)});
  }
  const g=el('<div class="grid2"></div>'); main.append(g);
  [['advisors','服務專員','adv|'],['techs','技師','tech|'],['sales','關懷業務','sales|']].forEach(([kind,label,prefix])=>{
    const p=el(`<section class="panel"><div class="panel-h"><h2>${label}手上的商機</h2><p>全公司；${label==='技師'?'依前一張工單的承修技師':'依車輛查詢的'+label+'名單'}</p></div></section>`); g.append(p);
    const src=I.opps[kind]||{};
    table(p,{name:'商機_'+label,rank:1,search:1,rows:Object.keys(src).map(k=>{const s=sum3(src[k]), cs=I.cars[prefix+k]||[0,0,0]; return {name:k,other:['其他服專','未指派','其他業務','無指派','他銷服務廠','尚無服務廠'].includes(k),hc:cs[1],n:s[0],c:s[1],val:s[2]}}),sort:'val',cols:[
      {k:'name',t:label,l2:1,get:r=>r.name,text:r=>esc(r.name)},{k:'hc',t:'有商機車輛',get:r=>r.hc,text:r=>fmt(r.hc)},
      {k:'n',t:'商機筆數',get:r=>r.n,text:r=>fmt(r.n)},{k:'c',t:'可聯絡',get:r=>r.c,text:r=>fmt(r.c)},{k:'val',t:'潛在金額',get:r=>r.val,text:r=>money(r.val)}]});
  });
  tagPanel(main);
}

// ---------- 客戶標籤（依主檔「類別」表）：能用現有資料判斷的標籤算出台數，點標籤看名單、匯出 Excel ----------
const TODAY=()=>new Date(V.asOf);
const vv=(x,k)=>V.C[k]!==undefined?(x.r[V.C[k]]||''):'';
const ageNum=x=>{const m=String(vv(x,'車主年齡')).match(/\d+/); return m?+m[0]:NaN;};
const overdue=x=>{const o=x.opps.find(o=>o.code==='MAINT'); const d=o?+o.param:NaN; return isNaN(d)?NaN:-d;};
const partIn12=(x,n)=>{const d=x.parts[n]; if(!d) return false; return (TODAY()-new Date(d))/864e5<=365;};
const yearKm=x=>!isNaN(x.km)&&x.age>0?x.km/x.age:NaN;
const daysToEnd=x=>{const e=vv(x,'保固到期日'); if(!e) return NaN; const d=new Date(e.length===7?e+'-01':e); return (d-TODAY())/864e5;};
const PARTS25=['水箱','上水管','下水管','冷凝器','右三角架','左三角架','點火線圈','右引擎腳','變速箱引擎腳','直梁後引擎腳','右上引擎腳','後引擎腳','直梁前引擎腳','李仔串','前輪軸承','後輪軸承','前碟盤','後碟盤','後避震器','後分泵','節溫器','油箱蓋','止檔器','機油蓋','水箱風扇'];
const beautyAmt=x=>+vv(x,'美容一年消費')||0;
const extDays=x=>{const e=vv(x,'延長保固到期'); return e?(new Date(e)-TODAY())/864e5:NaN;};
const beautyN=x=>+vv(x,'12個月美容次數')||0;
// 平均客單價＝近 12 個月工單金額 ÷ 工單數（2418 確認：≥ 15,000 高、≤ 3,000 低）
const avgTicket=x=>{const n=+vv(x,'12個月工單數'); return n>0?x.spend/n:0;};
// 服務廠所在行政區（2418 確認 2026-10-16）：輔大＝新莊區、承德＝北投區、濱江＝中山區、民權＝內湖區、基隆＝基隆市（全市），其他照廠名
const BR_AREA={'輔大廠':'新北市新莊區','三重廠':'新北市三重區','林口廠':'新北市林口區','土城廠':'新北市土城區','中和廠':'新北市中和區','新莊廠':'新北市新莊區','新店廠':'新北市新店區','板橋廠':'新北市板橋區','汐止廠':'新北市汐止區','淡水廠':'新北市淡水區','基隆廠':'基隆市','承德廠':'台北市北投區','大安廠':'台北市大安區','濱江廠':'台北市中山區','北投廠':'台北市北投區','民權廠':'台北市內湖區'};
const inArea=x=>{const a=BR_AREA[x.br]; if(!a||!x.city||x.city==='過戶待確認') return null; return a.length===3?x.city===a:(x.city+x.dist)===a;};
// [類型, 類別, 標籤, 說明, 推薦行銷內容, 判斷（null＝目前沒有資料）]
const TAGS=[
 ['顧客屬性','顧客屬性','女性車主','','',x=>vv(x,'性別')==='女性'],
 ['顧客屬性','顧客屬性','男性車主','','',x=>vv(x,'性別')==='男性'],
 ['顧客屬性','顧客屬性','18歲以下','青少年期','',x=>ageNum(x)<=18],
 ['顧客屬性','顧客屬性','19-40歲','青年期','',x=>ageNum(x)>=19&&ageNum(x)<=40],
 ['顧客屬性','顧客屬性','41-64歲','壯年期','',x=>ageNum(x)>=41&&ageNum(x)<=64],
 ['顧客屬性','顧客屬性','65歲以上','老年期','',x=>ageNum(x)>=65],
 ['顧客屬性','顧客屬性','服務廠轄區客','車主轄區與上次保養廠所在區相同','',x=>inArea(x)===true],['顧客屬性','顧客屬性','服務廠跨轄區客','車主轄區與上次保養廠所在區不同（他銷服務廠不列入）','',x=>inArea(x)===false],
 ['顧客屬性','顧客屬性','首購','首次購車客','首次定保提醒、精品加購',null],['顧客屬性','顧客屬性','換購','舊車換購客','',null],['顧客屬性','顧客屬性','增購','家庭增購客','',null],
 ['車輛基本資料','車輛資料','車齡3M內','車齡未滿3個月','首次定保提醒、精品加購',x=>x.age<0.25],
 ['車輛基本資料','車輛資料','車齡1Y內','車齡未滿1年','',x=>x.age<1],
 ['車輛基本資料','車輛資料','車齡1-3Y','車齡1至3年','',x=>x.age>=1&&x.age<3],
 ['車輛基本資料','車輛資料','車齡3-5Y','車齡3至5年','',x=>x.age>=3&&x.age<5],
 ['車輛基本資料','車輛資料','車齡5-8Y','車齡5至8年','',x=>x.age>=5&&x.age<8],
 ['車輛基本資料','車輛資料','車齡8Y以上','車齡8年以上','',x=>x.age>=8],
 ['車輛基本資料','車輛資料','車齡10Y以上','車齡10年以上','',x=>x.age>=10],
 ['車輛基本資料','車輛資料','T33','','',x=>x.model==='T33'],['車輛基本資料','車輛資料','P15','','',x=>x.model==='P15'],['車輛基本資料','車輛資料','B18','','',x=>x.model==='B18'],
 ['車輛基本資料','車輛資料','其他車型','','',x=>!['T33','P15','B18'].includes(x.model)],
 ['車輛基本資料','車輛資料','汽油車','','車型專屬行銷',null],['車輛基本資料','車輛資料','e-Power','','車型專屬行銷',null],
 ['車輛基本資料','車輛資料','純電車','LEAF、ARIYA','車型專屬行銷',x=>['LEAF','ARIYA'].includes(x.model)],
 ['車輛基本資料','車輛資料','自用車','','',null],['車輛基本資料','車輛資料','營業用車','營業小客車（T 開頭車牌）','',x=>vv(x,'營業用車')==='Y'],
 ['車輛基本資料','車輛資料','公司車','車主為公司法人','',x=>vv(x,'性別')==='公司法人'],['車輛基本資料','車輛資料','公家機關車','','',null],
 ['車輛基本資料','車輛資料','總里程低於5千公里','','',x=>x.km<5000],['車輛基本資料','車輛資料','總里程1-5萬公里','','',x=>x.km>=10000&&x.km<50000],
 ['車輛基本資料','車輛資料','總里程5-10萬公里','','',x=>x.km>=50000&&x.km<100000],['車輛基本資料','車輛資料','總里程10-15萬公里','','',x=>x.km>=100000&&x.km<150000],
 ['車輛基本資料','車輛資料','總里程15-20萬公里','','',x=>x.km>=150000&&x.km<200000],['車輛基本資料','車輛資料','總里程20萬公里以上','','',x=>x.km>=200000],
 ['車輛基本資料','車輛資料','年里程低於5千公里','總里程÷車齡','',x=>yearKm(x)<5000],['車輛基本資料','車輛資料','年里程5千至1萬公里','總里程÷車齡','',x=>yearKm(x)>=5000&&yearKm(x)<10000],
 ['車輛基本資料','車輛資料','年里程1萬至2萬公里','總里程÷車齡','',x=>yearKm(x)>=10000&&yearKm(x)<20000],['車輛基本資料','車輛資料','年里程超過2萬公里','總里程÷車齡','',x=>yearKm(x)>=20000],
 ['車輛基本資料','車輛資料','原購車經銷商','','',null],
 ['車輛狀態','車輛狀態','首次回廠未回','車齡滿 6 個月、沒有任何回廠紀錄','首次定保提醒',x=>x.age>=0.5&&isNaN(x.days)],
 ['車輛狀態','車輛狀態','新車保固有效','','',x=>x.w==='保固內'||String(x.w).includes('即將')],
 ['車輛狀態','車輛狀態','新車保固即將到期','原廠保固日期小於45天','',x=>x.w!=='已過保'&&daysToEnd(x)>=0&&daysToEnd(x)<45],
 ['車輛狀態','車輛狀態','新車保固已到期','','售後策略',x=>x.w==='已過保'],
 ['車輛狀態','車輛狀態','延長保固有效','','',x=>extDays(x)>=0],['車輛狀態','車輛狀態','延長保固即將到期','延長保固日期小於45天','',x=>extDays(x)>=0&&extDays(x)<45],['車輛狀態','車輛狀態','延長保固已到期','','',x=>extDays(x)<0],
 ['車輛狀態','車輛狀態','驗車即將到期','驗車日期小於30天','',null],['車輛狀態','車輛狀態','召回專案未完成','','',null],
 ['車輛狀態','車輛狀態','高車齡車輛','車齡高於10年','換車商機',x=>x.age>10],
 ['車輛狀態','車輛狀態','高里程車輛','里程高於10萬公里','維修商機',x=>x.km>100000],
 ['車輛狀態','車輛狀態','換購評估期','舊換新招攬規則','',x=>!!x.renew],
 ['車輛狀態','車輛狀態','長期停放車輛','','',null],['車輛狀態','車輛狀態','車輛已轉售','轄區標記過戶待確認','',x=>x.city==='過戶待確認'],['車輛狀態','車輛狀態','車輛已報廢','','',null],
 ['保養與維修行為','保養週期','保養即將到期','30 天內到期','',x=>{const d=overdue(x); return d<=0&&d>=-30;}],
 ['保養與維修行為','保養週期','保養逾期30天','預計回廠日＋逾期天數','',x=>overdue(x)>=30&&overdue(x)<60],
 ['保養與維修行為','保養週期','保養逾期60天','','',x=>overdue(x)>=60&&overdue(x)<90],
 ['保養與維修行為','保養週期','保養逾期90天','','',x=>overdue(x)>=90&&overdue(x)<180],
 ['保養與維修行為','保養週期','保養逾期180天','','',x=>overdue(x)>=180&&overdue(x)<365],
 ['保養與維修行為','保養週期','保養逾期365天','','',x=>overdue(x)>=365],
 ['保養與維修行為','保養週期','高頻率回廠客','定保頻率＝高頻','',x=>vv(x,'定保頻率')==='高頻'],
 ['保養與維修行為','保養週期','久未回廠客','超過 1 年未回廠','',x=>x.days>365],
 ['保養與維修行為','保養週期','高里程通勤客','年里程超過2萬公里','',x=>yearKm(x)>=20000],
 ['保養與維修行為','保養週期','低里程假日用車客','年里程低於5千公里','',x=>yearKm(x)<5000],
 ['保養與維修行為','保養週期','按時間定保','','',null],['保養與維修行為','保養週期','按里程定保','','',null],['保養與維修行為','保養週期','提前保養','','',null],['保養與維修行為','保養週期','定期保養準時','','',null],['保養與維修行為','保養週期','固定原廠保養客','','',null],['保養與維修行為','保養週期','固定基礎套餐客','','',null],['保養與維修行為','保養週期','僅保固期內回廠','','',null],
 ['保養與維修行為','維修紀錄','輪胎更換紀錄','近 12 個月','',x=>partIn12(x,'輪胎')],
 ['保養與維修行為','維修紀錄','電瓶更換紀錄','近 12 個月','',x=>partIn12(x,'電瓶')],
 ['保養與維修行為','維修紀錄','煞車維修紀錄','近 12 個月來令片／碟盤／分泵','',x=>['來令片','前碟盤','後碟盤','後分泵'].some(n=>partIn12(x,n))],
 ['保養與維修行為','維修紀錄','冷氣維修紀錄','近 12 個月冷凝器／空調濾網','',x=>['冷凝器','空調濾網'].some(n=>partIn12(x,n))],
 ['保養與維修行為','維修紀錄','引擎維修紀錄','','',null],['保養與維修行為','維修紀錄','底盤維修紀錄','','',null],['保養與維修行為','維修紀錄','電系維修紀錄','','',null],['保養與維修行為','維修紀錄','鈑噴維修紀錄','近 12 個月有鈑金／噴漆金額','',x=>+vv(x,'12個月鈑噴金額')>0],['保養與維修行為','維修紀錄','已有報價單未施作','','',null],
 ['服務偏好','服務偏好','指定服務專員','近 3 次有 2 次以上同一位','',x=>!!vv(x,'指定服專')],
 ['服務偏好','服務偏好','指定服務廠','前一～前三次有兩次以上同一廠','',x=>!!vv(x,'指定服務廠')],['服務偏好','服務偏好','指定維修技師','近 3 次有 2 次以上同一位','',x=>!!vv(x,'指定技師')],
 ['服務偏好','服務偏好','平日回廠偏好','近 12 個月工單超過一半在平日','',x=>vv(x,'回廠時段偏好').includes('平日')],['服務偏好','服務偏好','假日回廠偏好','近 12 個月工單超過一半在假日','',x=>vv(x,'回廠時段偏好').includes('假日')],
 
 ['服務偏好','服務偏好','預約方式、等候、代步車等偏好','','',null],
 ['商品與方案偏好','商品偏好','已購買護照','有會員護照','',x=>!!vv(x,'會員護照')],
 ['商品與方案偏好','商品偏好','定期美容偏好','美容年消 5 千以上','',x=>['美容年消5千-1萬','美容年消高於1萬'].includes(vv(x,'美容消費等級'))],
 ['商品與方案偏好','商品偏好','保養套餐偏好','','升級油品',null],['商品與方案偏好','商品偏好','車體鍍膜偏好','近 12 個月有車身鍍膜','',x=>+vv(x,'車身鍍膜次數')>0],['商品與方案偏好','商品偏好','精品／安全／外觀／內裝配件偏好','','',null],
 ['會員、點數與優惠','會員權益','點數、抵用券、優惠券相關標籤','','',null],
 ['互動與顧客價值','互動行為','問卷、客服、客訴相關標籤','','',null],
 ['互動與顧客價值','顧客價值','高年度消費價值客','近 12 個月 ≥ NT$30,000','',x=>x.spend>=30000],
 ['互動與顧客價值','顧客價值','中年度消費價值客','近 12 個月 NT$10,000～29,999','',x=>x.spend>=10000&&x.spend<30000],
 ['互動與顧客價值','顧客價值','低年度消費價值客','近 12 個月 NT$1～9,999','',x=>x.spend>0&&x.spend<10000],
 ['互動與顧客價值','顧客價值','流失風險客(黃燈)','181～365 天未回廠','',x=>x.days>180&&x.days<=365],
 ['互動與顧客價值','顧客價值','已流失顧客(紅燈)','超過 1 年未回廠','',x=>x.days>365],
 ['互動與顧客價值','顧客價值','高價值流失客','近 12 個月 ≥ NT$30,000 且超過 180 天未回廠','',x=>x.spend>=30000&&x.days>180],
 ['互動與顧客價值','顧客價值','高換購潛力客','舊換新「強烈建議」','',x=>!!(x.renew&&x.renew.rank===1)],
 ['互動與顧客價值','顧客價值','高忠誠高消費客(綠燈)','近 180 天回廠且年消費 ≥ 3 萬','',x=>x.days<=180&&x.spend>=30000],
 ['互動與顧客價值','顧客價值','高忠誠低消費客(綠燈)','近 180 天回廠且年消費 < 1 萬','',x=>x.days<=180&&x.spend<10000],
 ['互動與顧客價值','顧客價值','高客單價客','近 12 個月平均每張工單 ≥ NT$15,000','',x=>avgTicket(x)>=15000],['互動與顧客價值','顧客價值','低客單價客','近 12 個月平均每張工單 ≤ NT$3,000','',x=>avgTicket(x)>0&&avgTicket(x)<=3000],
 ['互動與顧客價值','顧客價值','消費成長／衰退、價格敏感等','','',null],
 ['服務消費頻次','定保次數','近12個月定保0次','','',x=>+vv(x,'一年回廠定保次數')===0],
 ['服務消費頻次','定保次數','近12個月定保1次','','',x=>+vv(x,'一年回廠定保次數')===1],
 ['服務消費頻次','定保次數','近12個月定保2次','','',x=>+vv(x,'一年回廠定保次數')===2],
 ['服務消費頻次','定保次數','近12個月定保3次以上','','',x=>+vv(x,'一年回廠定保次數')>=3],
 ['服務消費頻次','定保次數','近期曾回廠','近 90 天有回廠','',x=>x.days<=90],
 ['服務消費頻次','零件次數','雨刷更換','近 12 個月有更換','',x=>partIn12(x,'雨刷')],
 ['服務消費頻次','美容次數','近12個月美容0次','','',x=>beautyN(x)===0],['服務消費頻次','美容次數','近12個月美容1次','','',x=>beautyN(x)===1],['服務消費頻次','美容次數','近12個月美容2至3次','','',x=>beautyN(x)>=2&&beautyN(x)<=3],['服務消費頻次','美容次數','近12個月美容4次以上','','',x=>beautyN(x)>=4],
 ['服務消費頻次','其他','歷史定保次數等','','',null],
 ['單台消費金額','總消費金額','年度總消費金額0元','','',x=>!x.spend],
 ['單台消費金額','總消費金額','年度總消費金額未滿5,000元','','',x=>x.spend>0&&x.spend<5000],
 ['單台消費金額','總消費金額','年度總消費金額5,000～9,999元','','',x=>x.spend>=5000&&x.spend<10000],
 ['單台消費金額','總消費金額','年度總消費金額10,000～29,999元','','',x=>x.spend>=10000&&x.spend<30000],
 ['單台消費金額','總消費金額','年度總消費金額30,000～59,999元','','',x=>x.spend>=30000&&x.spend<60000],
 ['單台消費金額','總消費金額','年度總消費金額60,000元以上','','',x=>x.spend>=60000],
 ['單台消費金額','近12個月美容累計金額','年度美容0元','','',x=>!beautyAmt(x)],
 ['單台消費金額','近12個月美容累計金額','年度美容未滿3,000元','','',x=>beautyAmt(x)>0&&beautyAmt(x)<3000],
 ['單台消費金額','近12個月美容累計金額','年度美容3,000～5,999元','','',x=>beautyAmt(x)>=3000&&beautyAmt(x)<6000],
 ['單台消費金額','近12個月美容累計金額','年度美容6,000～11,999元','','',x=>beautyAmt(x)>=6000&&beautyAmt(x)<12000],
 ['單台消費金額','近12個月美容累計金額','年度美容12,000元以上','','',x=>beautyAmt(x)>=12000],
 ['單台消費金額','總消費金額','最高單筆消費 NT$30,000 以上','近 12 個月單張工單最高金額','',x=>+vv(x,'最高單筆消費')>=30000],['單台消費金額','總消費金額','最低單筆消費未滿 NT$1,000','近 12 個月單張工單最低金額','',x=>+vv(x,'最低單筆消費')>0&&+vv(x,'最低單筆消費')<1000],
 ['單台消費金額','其他','定保與零件累計金額','','',null],
 ...PARTS25.map(n=>['零件更換（近 12 個月）','零件',n,'近 12 個月有更換','',x=>partIn12(x,n)]),
];
const TG={sel:''};
function tagPanel(main){
  const box=el('<div style="display:grid;gap:16px"></div>'); main.append(box);
  const p=panel(box,'客戶標籤（依主檔「類別」表）','能用現有資料判斷的標籤顯示台數，點標籤看名單並匯出 Excel；灰色＝目前沒有資料可判斷');
  p.append(el('<p class="note">載入車輛資料中…</p>'));
  loadVehicles().then(()=>{
    const rows=V.rows.filter(x=>!state.branch||x.br===state.branch);
    const test=(t,x)=>{try{return !!t[5](x)}catch(e){return false}};
    const cnt=TAGS.map(t=>t[5]?rows.filter(x=>test(t,x)).length:null);
    const types=[...new Set(TAGS.map(t=>t[0]))];
    p.innerHTML=`<p class="note">${state.branch?'服務廠：'+esc(state.branch)+'；':''}共 ${fmt(rows.length)} 台；可判斷 ${TAGS.filter(t=>t[5]).length} 個標籤，${TAGS.filter(t=>!t[5]).length} 項目前沒有資料（需要預約、點數、問卷、驗車、召回、配件等資料）</p>`;
    const det=el('<div></div>');
    types.forEach(ty=>{
      const g=el(`<div style="margin:12px 0"><div style="font-weight:600;margin-bottom:6px">${esc(ty)}</div><div style="display:flex;flex-wrap:wrap;gap:6px"></div></div>`); const w=g.lastChild;
      TAGS.forEach((t,i)=>{ if(t[0]!==ty) return; const has=!!t[5];
        const b=el(`<button type="button" class="btn" style="${has?'':'opacity:.45;cursor:default'}" title="${esc(t[1]+'｜'+t[2]+(t[3]?'：'+t[3]:'')+(t[4]?'｜推薦：'+t[4]:''))}">${esc(t[2])}${has?'　<b class="num">'+fmt(cnt[i])+'</b>':'　<span class="note">無資料</span>'}</button>`);
        if(has) b.onclick=()=>{ p.querySelectorAll('button').forEach(z=>z.style.outline=''); b.style.outline='2px solid #d9480f'; show(t,rows.filter(x=>test(t,x))); }; w.append(b); });
      p.append(g); });
    box.append(det);
    function show(t,list){ det.innerHTML=''; const d=panel(det,`標籤：${esc(t[2])}`,`${esc(t[1])}${t[3]?'｜'+esc(t[3]):''}；${fmt(list.length)} 台${t[4]?'｜推薦行銷內容：'+esc(t[4]):''}`);
      const bx=el(`<div class="btn-row" style="margin-bottom:8px"><button type="button" class="btn">⤓ 匯出這個標籤的車輛名單（Excel）</button></div>`); bx.querySelector('button').onclick=()=>exportVehicles(`客戶標籤_${t[2]}_${D.asOf}`,list); d.append(bx);
      const g=el('<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px"></div>'); d.append(g);
      const dist=(title,fn)=>{ const m={}; list.forEach(x=>{const k=fn(x)||'—'; m[k]=(m[k]||0)+1}); const q=panel(g,title,''); hbars(q,Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,n])=>({l:k,n,txt:fmt(n)+'（'+p1(pct(n,list.length))+'）'}))); };
      dist('服務廠',x=>x.br); dist('車型',x=>x.model); dist('轄區',x=>x.city+(x.dist||''));
      det.scrollIntoView({block:'start'}); }
  }).catch(()=>{ p.innerHTML='<p class="note">找不到車輛資料，無法計算標籤。</p>'; });
}

// ---------- 對象方格（2027 事業計畫第 9 頁「專案管理平台—對象篩選」）：主要項目 × 2～3 個配對條件 → 對象名單 ----------
// 條件＝客戶標籤（TAGS）＋下列補充條件；預設組合待 2418 確認，使用者可在頁面上自行修改（存在這台電腦的瀏覽器）
// 名單只含「同意使用個資」的車，方格數字＝同意個資台數（2418 確認 2026-12-03）
const notIn12=names=>x=>!names.some(n=>partIn12(x,n));
// 目前販售的護照只有五夠美、十再美（2418 確認 2026-12-03），美容與保養推廣都用這兩種
const PASSPORTS=['五夠美會員','十再美會員'];
const hasPassport=x=>String(vv(x,'會員護照')).split('、').some(m=>PASSPORTS.includes(m));
const insDays=x=>x.insDue?Math.floor((new Date(x.insDue)-TODAY())/864e5):NaN;
const COND_EXTRA=[
 ['回廠','近 180 天有回廠',x=>x.days<=180],['回廠','近 12 個月有回廠',x=>x.days<=365],['回廠','超過 90 天未回廠',x=>x.days>90],['回廠','超過 180 天未回廠',x=>x.days>180],
 ['車齡里程','車齡 3 年以上',x=>x.age>=3],['車齡里程','車齡 5 年以上',x=>x.age>=5],['車齡里程','總里程 8 萬公里以上',x=>x.km>=80000],['車齡里程','總里程 10 萬公里以上',x=>x.km>=100000],
 ['車齡里程','車齡 8 年以上且總里程 8 萬公里以上',x=>x.age>=8&&x.km>=80000],
 ['車型','主力車型（T33／P15／B18）',x=>['T33','P15','B18'].includes(x.model)],
 ['保固','新車保固到期前後 90 天',x=>{const d=daysToEnd(x); return d>=-90&&d<=90;}],
 ['零件','近 12 個月未換煞車零件',notIn12(['來令片','前碟盤','後碟盤','後分泵'])],
 ['零件','近 12 個月未換底盤件',notIn12(['後避震器','右三角架','左三角架','李仔串','前輪軸承','後輪軸承'])],
 ['零件','近 12 個月未換冷氣零件',notIn12(['空調濾網','冷凝器'])],
 ['零件','近 12 個月未換輪胎',notIn12(['輪胎'])],['零件','近 12 個月未換電瓶',notIn12(['電瓶'])],['零件','近 12 個月未換雨刷',notIn12(['雨刷'])],
 // 特殊零件安檢＝止檔器、油箱蓋（2418 確認 2026-12-03：藉安檢增加回廠消費檢出）；零件紀錄自 2024-01 起
 ['零件','2024 年起未換止檔器／油箱蓋',x=>!x.parts['止檔器']&&!x.parts['油箱蓋']],
 ['定保','近 12 個月定保 2 次以上',x=>+vv(x,'一年回廠定保次數')>=2],
 ['美容','近 12 個月美容 2 次以上',x=>beautyN(x)>=2],['美容','年度美容 6,000 元以上',x=>beautyAmt(x)>=6000],
 ['會員護照','有五夠美／十再美護照',hasPassport],['會員護照','無五夠美／十再美護照',x=>!hasPassport(x)],
 ...PASSPORTS.map(m=>['會員護照','有'+m.replace('會員','')+'護照',x=>String(vv(x,'會員護照')).split('、').includes(m)]),
 ['保險','有續保',x=>x.ins==='有續保'],
 // 續保到期（UIO）：距資料基準日的天數，配合續保活動（2026-12-03）
 ['保險','保險 30 天內到期',x=>{const d=insDays(x); return d>=0&&d<=30;}],['保險','保險 31～60 天到期',x=>{const d=insDays(x); return d>30&&d<=60;}],['保險','保險 61～90 天到期',x=>{const d=insDays(x); return d>60&&d<=90;}],
 ['保險','保險已到期 30 天內',x=>{const d=insDays(x); return d<0&&d>=-30;}],['聯絡','同意使用個資',x=>vv(x,'車主授權狀態')==='同意使用個資'],
];
const CONDS=(()=>{const m=new Map(); COND_EXTRA.forEach(c=>m.set(c[1],{g:'補充條件｜'+c[0],f:c[2]})); TAGS.forEach(t=>{ if(t[5]&&!m.has(t[2])) m.set(t[2],{g:t[0],f:t[5]}); }); return m;})();
// [主要項目, 配對條件（2～3 個）, 說明]
const TG_PRESET=[
 ['定保過渡期',['車齡3-5Y','新車保固到期前後 90 天','近 12 個月有回廠'],'保固將結束或剛結束、仍有回廠的車，銜接自費定保'],
 ['美容愛好者',['近 12 個月美容 2 次以上','年度美容 6,000 元以上','超過 90 天未回廠'],'美容常客，超過 3 個月沒來，邀約美容活動'],
 ['特殊零件安檢',['車齡 8 年以上且總里程 8 萬公里以上','2024 年起未換止檔器／油箱蓋','超過 90 天未回廠'],'止檔器、油箱蓋安檢，邀約回廠並增加消費檢出'],
 ['高里程通勤車',['年里程超過2萬公里','主力車型（T33／P15／B18）','近 12 個月未換輪胎'],'里程 × 車型 × 項目：用車量大，推輪胎與保養'],
 ['高忠誠車主',['近 180 天有回廠','指定服務專員','高年度消費價值客'],'常回廠、固定服專、年消費 3 萬以上'],
 ['有續保未回',['有續保','超過 180 天未回廠','同意使用個資'],'在裕信續保但半年以上沒回廠，可聯絡'],
 ['有費台數專案',['新車保固已到期','近12個月定保0次','近 12 個月有回廠'],'過保後有回廠但沒做定保，推自費定保專案'],
 ['底盤安檢',['車齡8Y以上','總里程 10 萬公里以上','近 12 個月未換底盤件'],'高車齡、高里程且近一年沒換底盤件'],
 ['季節活動（冷氣）',['車齡 3 年以上','近 12 個月未換冷氣零件','近 12 個月有回廠'],'夏季冷氣檢查；可依下方季節行事曆換主題'],
 ['護照權益提醒',['有五夠美／十再美護照','超過 180 天未回廠','同意使用個資'],'已買五夠美／十再美卻半年以上沒回廠，提醒使用權益'],
 ['美容護照推廣',['無五夠美／十再美護照','近 12 個月美容 2 次以上','近 180 天有回廠'],'常做美容但沒有護照，推五夠美／十再美'],
 ['保養護照推廣',['無五夠美／十再美護照','近 12 個月定保 2 次以上','車齡1-3Y'],'定保準時的年輕車，推五夠美／十再美'],
];
// 季節活動行事曆（2418 2026-12-03）：依月份換主題，可一鍵套用到「季節活動」方格
const SEASONS=[
 [[1,2],'春節前美容／出遊健檢','年前美容鍍膜、出遊前輪胎與電瓶檢查',['年度美容 6,000 元以上','近 12 個月有回廠']],
 [[3,4],'清明連假輪胎煞車','連假長途前輪胎、煞車檢查',['車齡 3 年以上','近 12 個月未換輪胎','近 12 個月有回廠']],
 [[5,6],'梅雨季雨刷','雨刷、輪胎胎紋、燈光檢查',['近 12 個月未換雨刷','近 12 個月有回廠']],
 [[7,8],'夏季冷氣','冷氣（空調濾網、冷凝器）、水箱冷卻檢查',['車齡 3 年以上','近 12 個月未換冷氣零件','近 12 個月有回廠']],
 [[9,10],'颱風季底盤雨刷','颱風前雨刷、底盤與排水檢查',['車齡 5 年以上','近 12 個月未換底盤件','近 12 個月有回廠']],
 [[11,12],'冬季電瓶','天冷電瓶檢測、年終保養',['車齡 3 年以上','近 12 個月未換電瓶','近 12 個月有回廠']],
];
const TG_KEY='yxTargets';
const tgLoad=()=>{try{const s=JSON.parse(localStorage.getItem(TG_KEY)||'null'); if(Array.isArray(s)&&s.length) return s;}catch(e){} return TG_PRESET.map(t=>[t[0],t[1].slice(),t[2]]);};
const tgSave=a=>{try{localStorage.setItem(TG_KEY,JSON.stringify(a))}catch(e){}};
const tgMatch=(conds,x)=>conds.length>0&&conds.every(c=>{const d=CONDS.get(c); try{return d?!!d.f(x):false}catch(e){return false}});
const TGS={sel:-1};
function pageTargets(main){
  head(main,'對象方格','主要項目 × 2～3 個配對條件（全部符合）＝對象名單；點方格看名單並匯出 Excel，可自行修改組合');
  const how=panel(main,'怎麼用','','howto');
  how.innerHTML='<ol><li>每個方格是一個<b>主要項目</b>，下方的配對條件要<b>全部符合</b>才列入對象；名單只含<b>同意使用個資</b>的車。</li><li>點方格看分布並匯出名單；點「修改」可換主要項目名稱與條件（從客戶標籤、會員護照與補充條件挑選），只存在這台電腦的瀏覽器。</li><li>預設組合是依現有資料的建議，待 2418 確認；上方「服務廠」可切換範圍。</li></ol>';
  const holder=el('<div style="display:grid;gap:16px"></div>'); main.append(holder);
  holder.append(el('<p class="note">載入車輛資料中…</p>'));
  loadVehicles().then(()=>{ holder.innerHTML=''; targetsBody(holder); })
   .catch(()=>{ holder.innerHTML=''; holder.append(el('<section class="panel"><p style="margin:0">找不到車輛資料，無法計算對象名單。</p></section>')); });
}
function targetsBody(holder){
  const T=tgLoad(); const all=V.rows.filter(x=>!state.branch||x.br===state.branch);
  const rows=all.filter(x=>vv(x,'車主授權狀態')==='同意使用個資');
  const lists=T.map(t=>rows.filter(x=>tgMatch(t[1],x)));
  const top=el(`<section class="panel"><div class="panel-h"><h2>${state.branch?esc(state.branch):'全公司'}｜同意個資 ${fmt(rows.length)} 台（全部 ${fmt(all.length)} 台）</h2><p>資料基準日 ${esc(BASE())}；名單只含同意使用個資者，方格數字＝同意個資且符合全部條件的車輛數</p></div><div class="tg-grid"></div><div class="btn-row" style="margin-top:12px"><button type="button" class="btn" id="tg-add">＋ 新增方格</button><button type="button" class="btn" id="tg-reset">恢復預設組合</button><button type="button" class="btn" id="tg-xls">⤓ 匯出方格總表（Excel）</button></div></section>`);
  holder.append(top); const grid=top.querySelector('.tg-grid');
  // 季節活動行事曆
  const mon=new Date(BASE()).getMonth()+1;
  const cal=panel(holder,'季節活動行事曆','「季節活動」可依月份換主題；點「套用」把該主題的條件放到季節活動方格（本月以底色標示）');
  cal.append(el(`<div class="tg-cal">${SEASONS.map((s,k)=>{const n=rows.filter(x=>tgMatch(s[3],x)).length; return `<div class="tg-mon${s[0].includes(mon)?' on':''}"><div class="tg-mon-h">${s[0][0]}～${s[0][1]} 月｜${esc(s[1])}</div><div class="note">${esc(s[2])}</div><div class="tg-conds">${s[3].map(c=>`<span class="tg-chip">${esc(c)}</span>`).join('<span class="tg-x">×</span>')}</div><div class="tg-n"><b class="num">${fmt(n)}</b> 台</div><button type="button" class="btn btn-xs" data-s="${k}">套用到季節活動方格</button></div>`}).join('')}</div>`));
  cal.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{ const s=SEASONS[+b.dataset.s]; let i=T.findIndex(t=>String(t[0]).startsWith('季節活動')); const item=['季節活動（'+s[1]+'）',s[3].slice(),s[2]+'；'+s[0][0]+'～'+s[0][1]+' 月主題'];
    if(i<0){ T.push(item); i=T.length-1; } else T[i]=item; tgSave(T); TGS.sel=i; holder.innerHTML=''; targetsBody(holder); });
  const det=el('<div></div>'); holder.append(det);
  T.forEach((t,i)=>{ const n=lists[i].length, bad=t[1].filter(c=>!CONDS.has(c));
    const b=el(`<div class="tg-tile${TGS.sel===i?' on':''}"><button type="button" class="tg-main">${esc(t[0])}</button>
      <div class="tg-conds">${t[1].map(c=>`<span class="tg-chip${CONDS.has(c)?'':' bad'}">${esc(c)}</span>`).join('<span class="tg-x">×</span>')}</div>
      <div class="tg-n"><b class="num">${fmt(n)}</b> 台<span class="note">　占同意個資車 ${p1(pct(n,rows.length))}</span></div>
      ${t[2]?`<div class="note">${esc(t[2])}</div>`:''}${bad.length?'<div class="note" style="color:var(--crit-ink)">有條件已不存在，請修改</div>':''}
      <div class="btn-row"><button type="button" class="btn btn-xs" data-a="list">看名單</button><button type="button" class="btn btn-xs" data-a="edit">修改</button></div></div>`);
    const open=()=>{TGS.sel=i; grid.querySelectorAll('.tg-tile').forEach(z=>z.classList.remove('on')); b.classList.add('on'); showTarget(det,t,lists[i]);};
    b.querySelector('.tg-main').onclick=open; b.querySelector('[data-a=list]').onclick=open;
    b.querySelector('[data-a=edit]').onclick=()=>editTarget(det,T,i,holder);
    grid.append(b); });
  top.querySelector('#tg-add').onclick=()=>{T.push(['新項目',[],'']); editTarget(det,T,T.length-1,holder);};
  top.querySelector('#tg-reset').onclick=()=>{ if(!confirm('恢復成預設組合？自己改過的會被取代。')) return; try{localStorage.removeItem(TG_KEY)}catch(e){} TGS.sel=-1; holder.innerHTML=''; targetsBody(holder); };
  top.querySelector('#tg-xls').onclick=()=>exportXlsx(`對象方格_${state.branch||'全公司'}_${BASE()}`,['主要項目','配對條件','說明','同意個資車輛數','占同意個資車(%)'],T.map((t,i)=>[t[0],t[1].join(' × '),t[2]||'',lists[i].length,+pct(lists[i].length,rows.length).toFixed(1)]));
  if(TGS.sel>=0&&TGS.sel<T.length) showTarget(det,T[TGS.sel],lists[TGS.sel],true);
}
function showTarget(det,t,list,quiet){
  det.innerHTML=''; const d=panel(det,`對象名單：${esc(t[0])}`,`${t[1].map(esc).join(' × ')}；${fmt(list.length)} 台`);
  const bx=el('<div class="btn-row" style="margin-bottom:8px"><button type="button" class="btn">⤓ 匯出這份對象名單（Excel）</button></div>'); bx.querySelector('button').onclick=()=>exportVehicles(`對象方格_${t[0]}_${BASE()}`,list); d.append(bx);
  if(!list.length){ d.append(el('<p class="note">目前沒有符合全部條件的車輛。</p>')); return; }
  const g=el('<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:16px"></div>'); d.append(g);
  const dist=(title,fn)=>{ const m={}; list.forEach(x=>{const k=fn(x)||'—'; m[k]=(m[k]||0)+1}); const q=panel(g,title,''); hbars(q,Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,n])=>({l:k,n,txt:fmt(n)+'（'+p1(pct(n,list.length))+'）'}))); };
  dist('服務廠',x=>x.br); dist('車型',x=>x.model); dist('服務專員',x=>x.adv); dist('轄區',x=>x.city+(x.dist||''));
  if(!quiet) det.scrollIntoView({block:'start'});
}
function editTarget(det,T,i,holder){
  const t=T[i]; const groups={}; CONDS.forEach((v,k)=>(groups[v.g]=groups[v.g]||[]).push(k));
  const opts=cur=>'<option value="">（不使用）</option>'+Object.keys(groups).map(g=>`<optgroup label="${esc(g)}">${groups[g].map(k=>`<option value="${esc(k)}" ${k===cur?'selected':''}>${esc(k)}</option>`).join('')}</optgroup>`).join('');
  det.innerHTML=''; const d=panel(det,'修改方格','配對條件 2～3 個，全部符合才列入；存在這台電腦的瀏覽器');
  const f=el(`<div class="filters"><label>主要項目<input id="tg-name" value="${esc(t[0])}" maxlength="20"></label>${[0,1,2].map(k=>`<label>配對條件 ${k+1}<select data-k="${k}">${opts(t[1][k]||'')}</select></label>`).join('')}<label style="grid-column:1/-1">說明<input id="tg-desc" value="${esc(t[2]||'')}" maxlength="60"></label></div>`);
  d.append(f); const bx=el('<div class="btn-row" style="margin-top:10px"><button type="button" class="btn" data-a="ok">儲存</button><button type="button" class="btn" data-a="del">刪除這個方格</button><button type="button" class="btn" data-a="no">取消</button></div>'); d.append(bx);
  const redraw=()=>{holder.innerHTML=''; targetsBody(holder);};
  bx.querySelector('[data-a=ok]').onclick=()=>{ const cs=[...new Set([...f.querySelectorAll('select')].map(s=>s.value).filter(Boolean))]; const name=f.querySelector('#tg-name').value.trim();
    if(!name){ alert('請輸入主要項目名稱'); return; } if(cs.length<2){ alert('請至少選 2 個不同的配對條件'); return; }
    T[i]=[name,cs,f.querySelector('#tg-desc').value.trim()]; tgSave(T); TGS.sel=i; redraw(); };
  bx.querySelector('[data-a=del]').onclick=()=>{ if(!confirm('刪除「'+t[0]+'」方格？')) return; T.splice(i,1); tgSave(T); TGS.sel=-1; redraw(); };
  bx.querySelector('[data-a=no]').onclick=redraw;
  det.scrollIntoView({block:'start'});
}

function pageAbout(main){
  head(main,'資料說明','資料來源、指標定義與已確認的規則');
  const a=panel(main,'資料來源');
  a.innerHTML='<div class="kv">'+[['主要來源','UIO客戶數據平台.xlsx「總表」（'+fmt(D.all[0])+' 台車，一車一列）；名單自 '+DATA_START+' 起陸續累加'],['補充欄位','同檔「UIO」工作表：領牌日、VIN、Email、地址、延保、暫停聯絡、關懷指派（以車牌對應）'],['工單','「一年內維修次數-4W0」，結帳日 '+RO_RANGE()+'（營收、12 個月金額依此計算）'],['基準日',D.asOf],['服務廠歸屬','上次保養廠別；16 個服務廠顯示原名，其他廠（含他經銷商、鈑噴中心、外修廠商）顯示「他銷服務廠」，沒有保養紀錄顯示「尚無服務廠」'],['車輛編碼','依服務廠：輔大 ES07、三重 ES08、林口 ES09、土城 ES10、中和 ES11、新莊 ES12、新店 ES13、板橋 ES15、汐止 ES18、基隆 ES19、承德 ES22、淡水 ES23、大安 ES24、民權 ES25、濱江 ES26、北投 ES27，其餘 ESNO；例 ES07-00001'],['技師','前一張工單的承修技師'],['服務專員','前一張工單的接待人員'],['關懷業務','「關懷指派」欄中第一位出現在銷售人員名單的人；沒有時取第一位非服務專員；都沒有則為未指派業務']].map(x=>`<div>${x[0]}</div><div style="text-align:left;font-weight:400">${x[1]}</div>`).join('')+'</div>';
  const b=panel(main,'指標定義');
  b.innerHTML='<div class="kv">'+[['保固內','領牌日起未滿 36 個月，且最後有效實際里程 <100,000 km'],['保固即將到期','保固內且年限剩 180／90／30 天以內'],['里程過保（年限內）','年限未到但實際里程 ≥100,000 km'],['活躍／沉睡／流失風險','距前一張工單 ≤180／181～365／>365 天'],['保養逾期','最後定保日＋保養週期（月）已過，且逾期未滿 1 年'],['高價值車主','近 12 個月工單金額 ≥ NT$30,000'],['可聯絡','同意使用個資、非暫停聯絡、手機有效']].map(x=>`<div>${x[0]}</div><div style="text-align:left;font-weight:400">${x[1]}</div>`).join('')+'</div>';
  const c=panel(main,'已確認規則','確認人 2418');
  c.innerHTML='<div class="kv">'+[['保固起始日','以領牌日為準；無領牌日列為待確認'],['關懷指派','是業務，不是服務專員'],['Excel 來源','以總表為主，UIO 補欄位'],['關懷業務判定','優先取關懷指派中的銷售人員；否則第一位非服務專員；否則未指派'],['員工姓名更正','黃廸為、陳啓炳、曾咏智、黃瀞儀']].map(x=>`<div>${x[0]}</div><div style="text-align:left;font-weight:400">${x[1]}</div>`).join('')+'</div>';
  main.append(el('<p class="note">本頁只含彙總數字與員工姓名，不含任何客戶姓名、電話或地址。</p>'));
}

// ---------- 車輛查詢 ----------
// 公開網址（GitHub Pages）只載入去識別化資料 data/vehicles-deid.js：車牌、車主為 ES 編碼，無姓名、電話。
// 本機開啟（file: 或 localhost）時優先載入含個資的完整資料：分享包 data/vehicles.js → 開發機私人資料夾；都沒有才用去識別化資料。
const canPrivate=location.protocol==='file:'||location.hostname==='localhost'||location.hostname==='127.0.0.1';
// 版本號：index.html 載入 app.js 時帶的 ?v=，資料更新後瀏覽器才不會用到快取的舊檔
const APPV=(()=>{try{return new URL(document.currentScript.src).searchParams.get('v')||''}catch(e){return ''}})();
const withV=s=>APPV?s+'?v='+APPV:s;
const PRIVATE_SRCS=(canPrivate?['data/vehicles.js','../../yuxin-crm/private/vehicles.js','data/vehicles-deid.js']:['data/vehicles-deid.js']).map(withV);
let V=null, Vloading=null;
const LF={q:'',model:'',age:'',km:'',w:'',br:'',city:'',dist:'',ins:'',itype:'',adv:'',tech:'',sales:'',habit:'',opp:'',part:'',pst:'any',sort:'spend',dir:-1,page:0};
function loadVehicles(){
  if(V) return Promise.resolve(V);
  if(Vloading) return Vloading;
  Vloading=new Promise((ok,fail)=>{
    const tryAt=i=>{ if(i>=PRIVATE_SRCS.length) return fail(new Error('missing'));
      const s=document.createElement('script'); s.src=PRIVATE_SRCS[i];
      s.onload=()=>{ if(!window.YX_VEHICLES) return tryAt(i+1); V=prepVehicles(window.YX_VEHICLES); ok(V)};
      s.onerror=()=>{ s.remove(); tryAt(i+1) }; document.head.append(s); };
    tryAt(0);
  });
  return Vloading;
}
// 商機原因由規則組合（資料只存代碼，檔案較小）
function oppReason(o,x){
  const ru=o.rule||{};
  if(o.code==='MAINT'){ const d=+o.param; return isNaN(d)?'保養到期':d<0?'保養逾期 '+fmt(-d)+' 天':'保養 '+fmt(d)+' 天內到期'; }
  if(o.code==='HEALTH') return '原廠保固'+(x.w||'即將到期');
  if(o.code==='RECALL') return '已 '+fmt(x.days)+' 天未回廠';
  if(o.code.startsWith('RN_')) return '2025 年有施作'+(ru.part||'')+'，2026 年尚未施作';
  const a=['近 12 個月未在裕信更換'+(ru.part||o.name)]; if(ru.minAge>0&&!isNaN(x.age)) a.push('車齡 '+x.age.toFixed(1)+' 年'); if(ru.minKm>0&&!isNaN(x.km)) a.push('里程 '+fmt(x.km)+' km');
  if(['WIPER','ACF','AIRF'].includes(o.code)) a.push('可於保養時一併建議');
  return a.join('、');
}
function prepVehicles(X){
  const C={}; X.cols.forEach((c,i)=>C[c]=i);
  const num=s=>s===''?NaN:+s;
  const rows=X.rows.map(r=>({r,plate:r[0],pn:r[0].toUpperCase().replace(/[-\s]/g,''),owner:r[1],mob:r[3],age:num(r[C['車齡（年）']]),km:num(r[C['最後有效里程']]),w:r[C['系統保固狀態']],br:r[C['服務廠']],adv:r[C['服務專員']],tech:C['技師']!==undefined?r[C['技師']]:'',sales:r[C['關懷業務']],model:r[C['車型分類']]||r[C['車型']],rawModel:r[C['車型']],days:num(r[C['距上次回廠天數']]),spend:num(r[C['12個月工單金額']])||0,opps:C['商機']!==undefined&&r[C['商機']]?r[C['商機']].split(';').map(s=>{const [code,param]=s.split(':'), ru=ruleOf(code); return {code,name:ru.name,amt:ru.price||0,param,rule:ru}}):[],oppAmt:C['商機金額']!==undefined?num(r[C['商機金額']])||0:0,parts:C['零件紀錄']!==undefined&&r[C['零件紀錄']]?Object.fromEntries(r[C['零件紀錄']].split(';').map(s=>s.split('='))):{},sp:(r[C['活動對象']??C['特殊名單']]||'').split(/[、,，]/).map(s=>s.trim()).filter(Boolean),city:(r[C['轄區縣市']]||'').replace(/臺/g,'台').replace(/巿/g,'市'),dist:r[C['轄區區域']]||'',ins:C['續保']!==undefined?(r[C['續保']]||''):'',itype:C['保險種類']!==undefined?(r[C['保險種類']]||''):'',insDue:C['續保到期']!==undefined?(r[C['續保到期']]||''):''}));
  rows.forEach(x=>x.renew=renewOf(x));
  const owners={}; rows.forEach(x=>{const k=x.owner+'|'+(x.mob||x.plate); (owners[k]=owners[k]||[]).push(x); x.ok=k});
  const count=f=>{const m={}; rows.forEach(x=>{const k=f(x); if(k) m[k]=(m[k]||0)+1}); return Object.entries(m).sort((a,b)=>b[1]-a[1])};
  return {asOf:X.asOf,deid:!!X.deid,C,rows,owners,models:count(x=>x.model),brs:count(x=>x.br),advs:count(x=>x.adv),saless:count(x=>x.sales),ws:count(x=>x.w)};
}
const AGE=[['0-3','0～3 年',x=>x.age<3],['3-5','3～5 年',x=>x.age>=3&&x.age<5],['5-7','5～7 年',x=>x.age>=5&&x.age<7],['7-10','7～10 年',x=>x.age>=7&&x.age<10],['10+','10 年以上',x=>x.age>=10],['na','無領牌日',x=>isNaN(x.age)]];
const KMB=[['0-30','0～30,000 km',x=>x.km<30000],['30-50','30,000～50,000',x=>x.km>=30000&&x.km<50000],['50-80','50,000～80,000',x=>x.km>=50000&&x.km<80000],['80-100','80,000～100,000',x=>x.km>=80000&&x.km<100000],['100+','100,000 km 以上',x=>x.km>=100000],['na','無可信里程',x=>isNaN(x.km)]];
const HABIT=[
  {g:'回廠',o:[['r180','近 180 天有回廠',x=>x.days<=180],['r365','181～365 天未回廠',x=>x.days>180&&x.days<=365],['r999','超過 1 年未回廠',x=>x.days>365]]},
  {g:'定保頻率',o:[['fH','高頻',x=>x.r[V.C['定保頻率']]==='高頻'],['fM','中頻',x=>x.r[V.C['定保頻率']]==='中頻'],['fL','低頻',x=>x.r[V.C['定保頻率']]==='低頻']]},
  {g:'近 12 個月工單金額',o:[['s30','NT$30,000 以上（高價值）',x=>x.spend>=30000],['s10','NT$10,000～30,000',x=>x.spend>=10000&&x.spend<30000],['s1','NT$10,000 以下',x=>x.spend>0&&x.spend<10000],['s0','無工單',x=>!x.spend]]},
  {g:'美容',o:[['bH','美容年消高於 1 萬',x=>x.r[V.C['美容消費等級']]==='美容年消高於1萬'],['bM','美容年消 5 千～1 萬',x=>x.r[V.C['美容消費等級']]==='美容年消5千-1萬'],['bL','美容年消低於 5 千',x=>x.r[V.C['美容消費等級']]==='美容年消低於5千']]},
  {g:'零件更換（一年內）',o:[['tire','有換輪胎',x=>+x.r[V.C['輪胎年更換次數']]>0],['bat','有換電瓶',x=>+x.r[V.C['電瓶年更換次數']]>0]]},
  {g:'會員',o:[['mem','有會員護照／會員方案',x=>!!x.r[V.C['會員護照']]]]},
  {g:'舊換新',o:[['rn1','強烈建議換車',x=>x.renew&&x.renew.rank===1],['rn2','建議換車',x=>x.renew&&x.renew.rank===2],['rn3','留意（維修支出高）',x=>x.renew&&x.renew.rank===3]]},
  {g:'活動對象',o:[['spAny','在任一活動對象名單',x=>x.sp.length>0]]},
];
const habitFn=k=>{for(const g of HABIT) for(const o of g.o) if(o[0]===k) return o[2]; return null;};
const maskPhone=p=>p&&p.length>=7?p.slice(0,4)+'-***-'+p.slice(-3):p||'—';
const wPill=w=>`<span class="pill ${w==='保固內'?'g':w==='已過保'?'r':w==='待確認'?'n':'y'}">${esc(w||'—')}</span>`;

// ---------- 活動對象：資料來源為總表「活動對象」欄（原名特殊名單）（例：C類UIO），挑選名單看分布、篩出招攬對象 ----------
const SPF={list:'',br:'',rec:'',w:'',opp:''};
const RECENCY=[['r180','近 180 天有回廠',x=>x.days<=180],['r365','181～365 天未回廠',x=>x.days>180&&x.days<=365],['r999','超過 1 年未回廠',x=>x.days>365],['rna','無回廠紀錄',x=>isNaN(x.days)]];
function pageSpecial(main){
  head(main,'活動對象','挑選活動對象名單，看車輛分布、篩出招攬對象並匯出 Excel；名單來源為總表「活動對象」欄（例：C類UIO）');
  const holder=el('<div style="display:grid;gap:16px"></div>'); main.append(holder);
  holder.append(el('<p class="note">載入車輛資料中…</p>'));
  loadVehicles().then(()=>{ holder.innerHTML=''; specialBody(holder); })
   .catch(()=>{ holder.innerHTML=''; holder.append(el('<section class="panel"><p style="margin:0">找不到車輛資料（data/vehicles-deid.js）。</p></section>')); });
}
function specialBody(holder){
  const lists={}; V.rows.forEach(x=>x.sp.forEach(n=>lists[n]=(lists[n]||0)+1));
  const names=Object.keys(lists).sort((a,b)=>lists[b]-lists[a]);
  if(!names.length){ holder.append(el('<section class="panel"><p style="margin:0">目前沒有活動對象。在總表「活動對象」欄填入名單名稱（例：C類UIO）後重新產生儀表板資料即可。</p></section>')); return; }
  if(!SPF.list||!lists[SPF.list]) SPF.list=names[0];
  const opt=(arr,cur,all)=>`<option value="">${all}</option>`+arr.map(([k,l,n])=>`<option value="${esc(k)}" ${k===cur?'selected':''}>${esc(l)}${n!=null?'（'+fmt(n)+'）':''}</option>`).join('');
  const f=el(`<section class="panel"><div class="panel-h"><h2>選擇活動對象與條件</h2><p>${V.deid?'去識別化資料（車輛編碼）':'含個資，僅供公司內部使用'}；資料基準日 ${esc(V.asOf)}</p></div>
    <div class="filters">
      <label>活動對象<select id="sp-list">${names.map(n=>`<option value="${esc(n)}" ${n===SPF.list?'selected':''}>${esc(n)}（${fmt(lists[n])} 台）</option>`).join('')}</select></label>
      <label>服務廠<select id="sp-br"></select></label>
      <label>回廠狀況<select id="sp-rec">${opt(RECENCY.map(r=>[r[0],r[1]]),SPF.rec,'全部')}</select></label>
      <label>保固狀態<select id="sp-w"></select></label>
      <label>商機<select id="sp-opp"><option value="">全部</option><option value="has" ${SPF.opp==='has'?'selected':''}>有商機</option><option value="none" ${SPF.opp==='none'?'selected':''}>無商機</option></select></label>
    </div></section>`);
  holder.append(f); const out=el('<div style="display:grid;gap:16px"></div>'); holder.append(out);
  const base=()=>V.rows.filter(x=>x.sp.includes(SPF.list));
  function fill(){ const b=base(); const cnt=k=>{const m={}; b.forEach(x=>{const v=x[k]||'—'; m[v]=(m[v]||0)+1}); return Object.entries(m).sort((a,c)=>c[1]-a[1]).map(([k,n])=>[k,k,n])};
    f.querySelector('#sp-br').innerHTML=opt(cnt('br'),SPF.br,'全部服務廠'); f.querySelector('#sp-w').innerHTML=opt(cnt('w'),SPF.w,'全部'); }
  function draw(){
    out.innerHTML=''; const all=base();
    const rf=RECENCY.find(r=>r[0]===SPF.rec);
    const rows=all.filter(x=>(!SPF.br||x.br===SPF.br)&&(!rf||rf[2](x))&&(!SPF.w||x.w===SPF.w)&&(!SPF.opp||(SPF.opp==='has'?x.oppAmt>0:!x.oppAmt)));
    const n=rows.length, tot=V.rows.length, pc=k=>n?p1(pct(k,n)):'—';
    const recent=rows.filter(x=>x.days<=180).length, lost=rows.filter(x=>x.days>365||isNaN(x.days)).length, inW=rows.filter(x=>x.w==='保固內'||String(x.w).includes('即將')).length;
    const oppN=rows.filter(x=>x.oppAmt>0).length, oppAmt=rows.reduce((a,x)=>a+x.oppAmt,0), spend=rows.reduce((a,x)=>a+x.spend,0);
    cards(out,[
      {l:'招攬對象',val:fmt(n),sub:`${esc(SPF.list)} 共 ${fmt(all.length)} 台（占全部 ${p1(pct(all.length,tot))}）`},
      {cls:'good',l:'近 180 天有回廠',val:fmt(recent),sub:pc(recent)},
      {cls:'crit',l:'超過 1 年未回廠或無紀錄',val:fmt(lost),sub:pc(lost)},
      {l:'保固內／即將到期',val:fmt(inW),sub:pc(inW)},
      {cls:'warn',l:'有商機的車',val:fmt(oppN),sub:`商機金額 NT$${money(oppAmt)}`},
      {l:'近 12 個月工單金額',val:'NT$'+money(spend),sub:n?'每車 NT$'+fmt(Math.round(spend/n)):''},
      {cls:'warn',l:'換車潛在客戶',val:fmt(rows.filter(x=>x.renew).length),sub:'強烈建議 '+fmt(rows.filter(x=>x.renew&&x.renew.rank===1).length)+' 台',go:()=>{RF.sp=SPF.list; location.hash='#/renew';}},
    ]);
    const g=el('<div class="grid2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px"></div>'); out.append(g);
    const dist=(title,fn,limit,go)=>{ const m={}; rows.forEach(x=>{const k=fn(x)||'—'; m[k]=(m[k]||0)+1}); const it=Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,limit||12);
      const p=panel(g,title,`${fmt(n)} 台`); hbars(p,it.map(([k,c])=>({l:k,n:c,txt:fmt(c)+'（'+p1(pct(c,n))+'）',go:go?()=>go(k):null}))); };
    dist('服務廠',x=>x.br,16,k=>{SPF.br=k; fill(); draw();});
    dist('回廠狀況',x=>(RECENCY.find(r=>r[2](x))||[])[1]);
    dist('車型',x=>x.model);
    dist('車齡',x=>(AGE.find(a=>a[2](x))||[])[1]);
    dist('保固狀態',x=>x.w);
    dist('服務專員',x=>x.adv,10);
    dist('關懷業務',x=>x.sales,10);
    { const m={}; rows.forEach(x=>x.opps.forEach(o=>{ m[o.name]=m[o.name]||[0,0]; m[o.name][0]++; m[o.name][1]+=o.amt; }));
      const p=panel(g,'商機項目','台數（預估金額）'); const it=Object.entries(m).sort((a,b)=>b[1][0]-a[1][0]).slice(0,12);
      if(it.length) hbars(p,it.map(([k,v])=>({l:k,n:v[0],txt:fmt(v[0])+' 台'+(v[1]?'（NT$'+fmt(v[1])+'）':'')}))); else p.append(el('<p class="note">沒有商機</p>')); }
    const t=panel(out,'招攬對象名單',`${fmt(n)} 台；可匯出 Excel 交給服務廠招攬`);
    const R=rows.map(x=>({name:x.plate,branch:x.br,x}));
    table(t,{name:'活動對象_'+SPF.list,rows:R,sort:'days',search:1,onRow:r=>{location.hash='#/lookup/'+encodeURIComponent(r.x.plate)},cols:[
      {k:'plate',t:V.deid?'車輛編碼':'牌照號碼',l2:1,get:r=>r.x.plate,text:r=>esc(r.x.plate)},
      ...(V.deid?[]:[{k:'owner',t:'車主',l2:1,get:r=>r.x.owner,text:r=>esc(r.x.owner)}]),
      {k:'model',t:'車型',l2:1,get:r=>r.x.model,text:r=>esc(r.x.model||'—')},
      {k:'age',t:'車齡',get:r=>isNaN(r.x.age)?-1:r.x.age,text:r=>isNaN(r.x.age)?'—':r.x.age.toFixed(1)},
      {k:'br',t:'服務廠',l2:1,get:r=>r.x.br,text:r=>esc(r.x.br||'—')},
      {k:'adv',t:'服務專員',l2:1,get:r=>r.x.adv,text:r=>esc(r.x.adv||'—')},
      {k:'sales',t:'關懷業務',l2:1,get:r=>r.x.sales,text:r=>esc(r.x.sales||'—')},
      {k:'w',t:'保固',l2:1,get:r=>r.x.w,text:r=>wPill(r.x.w)},
      {k:'days',t:'距上次回廠（天）',get:r=>isNaN(r.x.days)?99999:r.x.days,text:r=>isNaN(r.x.days)?'—':fmt(r.x.days)},
      {k:'spend',t:'12 個月金額',get:r=>r.x.spend,text:r=>fmt(r.x.spend)},
      {k:'opp',t:'商機金額',get:r=>r.x.oppAmt,text:r=>r.x.oppAmt?fmt(r.x.oppAmt):'—'},
      {k:'opps',t:'商機項目',l2:1,get:r=>r.x.opps.map(o=>o.name).join('、'),text:r=>esc(r.x.opps.map(o=>o.name).join('、')||'—')},
      {k:'renew',t:'換車建議',l2:1,get:r=>r.x.renew?r.x.renew.level:'',text:r=>r.x.renew?esc(r.x.renew.level):'—'},
    ]});
    out.append(el('<p class="note">點列可開啟該車的車輛查詢；活動對象來源為總表「活動對象」欄，新增其他名單（例：D類UIO）後重新產生資料就會出現在選單。</p>'));
  }
  f.querySelector('#sp-list').onchange=e=>{SPF.list=e.target.value; SPF.br=''; SPF.w=''; fill(); draw();};
  [['sp-br','br'],['sp-rec','rec'],['sp-w','w'],['sp-opp','opp']].forEach(([id,k])=>f.querySelector('#'+id).onchange=e=>{SPF[k]=e.target.value; draw();});
  fill(); draw();
}

// 車輛名單匯出 Excel 的共用欄位
function exportVehicles(name,list){
  const g=(x,k)=>V.C[k]!==undefined?x.r[V.C[k]]||'':'';
  const H=[V.deid?'車輛編碼':'牌照號碼',...(V.deid?[]:['車主']),'車型','車型代碼','車齡（年）','最後里程','保固狀態','服務廠','服務專員','技師','關懷業務','轄區縣市','轄區區域','距上次回廠（天）','12個月工單金額','商機金額','商機項目','換車建議','活動對象','最高單筆消費','最低單筆消費','續保','保險種類','續保到期'];
  const R=list.map(x=>[x.plate,...(V.deid?[]:[x.owner]),x.model||'',x.rawModel||'',isNaN(x.age)?'':+x.age.toFixed(1),isNaN(x.km)?'':x.km,x.w||'',x.br||'',x.adv||'',x.tech||'',x.sales||'',x.city,x.dist,isNaN(x.days)?'':x.days,x.spend,x.oppAmt,x.opps.map(o=>o.name).join('、'),x.renew?x.renew.level+'：'+x.renew.why:'',x.sp.join('、'),+g(x,'最高單筆消費')||'',+g(x,'最低單筆消費')||'',x.ins,x.itype,x.insDue||'']);
  exportXlsx(name,H,R);
}

// ---------- 舊換新招攬（2418 確認 2026-10-16 先採用預設門檻） ----------
const RENEW={strongAge:10, strongKm:200000, age:7, km:150000, spend:30000, watchAge:5};
function renewOf(x){
  if(x.model==='他牌') return null;  // 他牌車不列入（2418 確認 2026-10-16）
  const a=x.age, k=x.km, sp=x.spend, why=[];
  if(!isNaN(a)&&a>=RENEW.strongAge) why.push('車齡 '+a.toFixed(1)+' 年');
  if(!isNaN(k)&&k>=RENEW.strongKm) why.push('里程 '+fmt(k)+' km');
  if(why.length) return {level:'強烈建議',rank:1,why:why.join('、')};
  if(!isNaN(a)&&a>=RENEW.age&&((!isNaN(k)&&k>=RENEW.km)||sp>=RENEW.spend)) return {level:'建議',rank:2,why:['車齡 '+a.toFixed(1)+' 年',(!isNaN(k)&&k>=RENEW.km)?'里程 '+fmt(k)+' km':'',sp>=RENEW.spend?'一年維修 NT$'+fmt(sp):''].filter(Boolean).join('、')};
  if(!isNaN(a)&&a>=RENEW.watchAge&&sp>=RENEW.spend) return {level:'留意',rank:3,why:'車齡 '+a.toFixed(1)+' 年、一年維修 NT$'+fmt(sp)+'（維修支出高）'};
  return null;
}
const RF={lv:'',br:'',sp:'',rec:''};
function pageRenew(main){
  head(main,'舊換新招攬','依車齡、里程、一年維修金額找出可能換購新車的客戶，交給關懷業務與服務廠招攬');
  const holder=el('<div style="display:grid;gap:16px"></div>'); main.append(holder); holder.append(el('<p class="note">載入車輛資料中…</p>'));
  loadVehicles().then(()=>{ holder.innerHTML=''; renewBody(holder); }).catch(()=>{ holder.innerHTML='<section class="panel"><p style="margin:0">找不到車輛資料。</p></section>'; });
}
function renewBody(holder){
  const rule=el(`<section class="panel"><div class="panel-h"><h2>判斷規則</h2><p>2418 確認先採用此門檻（2026-10-16）；他牌車不列入</p></div><div class="kv">
    <div style="white-space:nowrap">強烈建議</div><div style="text-align:left;font-weight:400">車齡 ≥ ${RENEW.strongAge} 年，或里程 ≥ ${fmt(RENEW.strongKm)} km</div>
    <div style="white-space:nowrap">建議</div><div style="text-align:left;font-weight:400">車齡 ≥ ${RENEW.age} 年，且（里程 ≥ ${fmt(RENEW.km)} km 或一年維修 ≥ NT$${fmt(RENEW.spend)}）</div>
    <div style="white-space:nowrap">留意</div><div style="text-align:left;font-weight:400">車齡 ≥ ${RENEW.watchAge} 年，且一年維修 ≥ NT$${fmt(RENEW.spend)}（維修支出高）</div></div></section>`);
  holder.append(rule);
  const all=V.rows.filter(x=>x.renew);
  const lists={}; all.forEach(x=>x.sp.forEach(n=>lists[n]=(lists[n]||0)+1));
  const f=el(`<section class="panel"><div class="panel-h"><h2>篩選</h2></div><div class="filters">
    <label>建議等級<select id="rn-lv"><option value="">全部</option><option value="1">強烈建議</option><option value="2">建議</option><option value="3">留意</option></select></label>
    <label>服務廠<select id="rn-br"></select></label>
    <label>回廠狀況<select id="rn-rec"><option value="">全部</option>${RECENCY.map(r=>`<option value="${r[0]}">${r[1]}</option>`).join('')}</select></label>
    <label>活動對象<select id="rn-sp"><option value="">不限</option>${Object.keys(lists).map(n=>`<option value="${esc(n)}">${esc(n)}（${fmt(lists[n])}）</option>`).join('')}</select></label>
  </div></section>`);
  holder.append(f); const out=el('<div style="display:grid;gap:16px"></div>'); holder.append(out);
  const brs={}; all.forEach(x=>brs[x.br||'—']=(brs[x.br||'—']||0)+1);
  f.querySelector('#rn-br').innerHTML='<option value="">全部服務廠</option>'+Object.entries(brs).sort((a,b)=>b[1]-a[1]).map(([k,n])=>`<option value="${esc(k)}">${esc(k)}（${fmt(n)}）</option>`).join('');
  [['rn-lv','lv'],['rn-br','br'],['rn-rec','rec'],['rn-sp','sp']].forEach(([id,k])=>{ const el2=f.querySelector('#'+id); el2.value=RF[k]; el2.onchange=()=>{RF[k]=el2.value; draw();}; });
  function draw(){
    out.innerHTML=''; const rf=RECENCY.find(r=>r[0]===RF.rec);
    const rows=all.filter(x=>(!RF.lv||x.renew.rank===+RF.lv)&&(!RF.br||(x.br||'—')===RF.br)&&(!rf||rf[2](x))&&(!RF.sp||x.sp.includes(RF.sp)));
    const c=k=>rows.filter(x=>x.renew.rank===k).length, n=rows.length;
    cards(out,[
      {l:'換車潛在客戶',val:fmt(n),sub:`占全部 ${p1(pct(n,V.rows.length))}`},
      {cls:'crit',l:'強烈建議',val:fmt(c(1)),sub:`車齡 ≥ ${RENEW.strongAge} 年或里程 ≥ ${fmt(RENEW.strongKm/10000)} 萬`},
      {cls:'warn',l:'建議',val:fmt(c(2)),sub:'車齡高且里程或維修支出高'},
      {l:'留意',val:fmt(c(3)),sub:'維修支出高'},
      {cls:'good',l:'近 180 天有回廠',val:fmt(rows.filter(x=>x.days<=180).length),sub:'可在回廠時當面推薦'},
    ]);
    const g=el('<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px"></div>'); out.append(g);
    const dist=(title,fn,limit)=>{ const m={}; rows.forEach(x=>{const k=fn(x)||'—'; m[k]=(m[k]||0)+1}); const p=panel(g,title,fmt(n)+' 台');
      hbars(p,Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,limit||12).map(([k,v])=>({l:k,n:v,txt:fmt(v)+'（'+p1(pct(v,n))+'）'}))); };
    dist('服務廠',x=>x.br,16); dist('車型',x=>x.model); dist('車齡',x=>(AGE.find(a=>a[2](x))||[])[1]); dist('關懷業務（負責招攬）',x=>x.sales,12); dist('回廠狀況',x=>(RECENCY.find(r=>r[2](x))||[])[1]);
    const t=panel(out,'換車潛在客戶名單',`${fmt(n)} 台；依建議等級、車齡排序`);
    const R=rows.slice().sort((a,b)=>a.renew.rank-b.renew.rank||(b.age||0)-(a.age||0)).map(x=>({name:x.plate,branch:x.br,x}));
    table(t,{name:'舊換新招攬',rows:R,sort:'lv',dir:1,search:1,onRow:r=>{location.hash='#/lookup/'+encodeURIComponent(r.x.plate)},cols:[
      {k:'plate',t:V.deid?'車輛編碼':'牌照號碼',l2:1,get:r=>r.x.plate,text:r=>esc(r.x.plate)},
      ...(V.deid?[]:[{k:'owner',t:'車主',l2:1,get:r=>r.x.owner,text:r=>esc(r.x.owner)}]),
      {k:'lv',t:'建議等級',l2:1,get:r=>r.x.renew.rank,text:r=>`<span class="pill ${r.x.renew.rank===1?'r':r.x.renew.rank===2?'y':'n'}">${r.x.renew.level}</span>`},
      {k:'why',t:'原因',l2:1,get:r=>r.x.renew.why,text:r=>esc(r.x.renew.why)},
      {k:'model',t:'車型',l2:1,get:r=>r.x.model,text:r=>esc(r.x.model||'—')},
      {k:'age',t:'車齡',get:r=>isNaN(r.x.age)?-1:r.x.age,text:r=>isNaN(r.x.age)?'—':r.x.age.toFixed(1)},
      {k:'km',t:'最後里程',get:r=>isNaN(r.x.km)?-1:r.x.km,text:r=>isNaN(r.x.km)?'—':fmt(r.x.km)},
      {k:'spend',t:'一年維修金額',get:r=>r.x.spend,text:r=>fmt(r.x.spend)},
      {k:'br',t:'服務廠',l2:1,get:r=>r.x.br,text:r=>esc(r.x.br||'—')},
      {k:'sales',t:'關懷業務',l2:1,get:r=>r.x.sales,text:r=>esc(r.x.sales||'—')},
      {k:'days',t:'距上次回廠（天）',get:r=>isNaN(r.x.days)?99999:r.x.days,text:r=>isNaN(r.x.days)?'—':fmt(r.x.days)},
    ]});
  }
  draw();
}

// ---------- 轄區分析：總表「轄區縣市」＋「轄區區域」，簡易台灣地圖（縣市圖＋點選縣市後的各區圖），依數量分 6 級深淺 ----------
const MAP_LIBS=['https://cdnjs.cloudflare.com/ajax/libs/d3/7.8.5/d3.min.js','https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js'];
const MAP_URL=f=>'https://cdn.jsdelivr.net/npm/taiwan-atlas@2021.9.20/'+f;
const MAP_CACHE={};
function loadJs(src){ return new Promise((ok,no)=>{const s=document.createElement('script'); s.src=src; s.onload=ok; s.onerror=()=>no(new Error(src)); document.head.append(s);}); }
let mapLibP=null;
function loadMap(file){
  mapLibP=mapLibP||loadJs(MAP_LIBS[0]).then(()=>loadJs(MAP_LIBS[1])).catch(e=>{mapLibP=null; throw e;});
  if(!MAP_CACHE[file]) MAP_CACHE[file]=mapLibP.then(()=>fetch(MAP_URL(file))).then(r=>r.json()).catch(e=>{delete MAP_CACHE[file]; throw e;});
  return MAP_CACHE[file];
}
// 6 級藍色（淺→深），級距依數值分位數切，台數差很多時也看得出深淺
const MAP_PAL=['#eaf2fb','#c6dbef','#9ecae1','#5aa0d6','#2171b5','#08306b'];
function mapScale(values){
  const v=values.filter(x=>x>0).sort((a,b)=>a-b); if(!v.length) return {color:()=> '#eef0f3',legend:[]};
  const q=k=>v[Math.min(v.length-1,Math.floor(k*v.length))];
  let th=[1,2,3,4,5].map(i=>q(i/6)); th=th.filter((t,i)=>i===0||t>th[i-1]);
  const color=x=>{ if(!(x>0)) return '#eef0f3'; let i=0; while(i<th.length&&x>=th[i]) i++; return MAP_PAL[Math.round(i*(MAP_PAL.length-1)/Math.max(1,th.length))]; };
  const edges=[v[0],...th,v[v.length-1]];
  const legend=edges.slice(0,-1).map((lo,i)=>({c:color(lo),lo,hi:i<edges.length-2?edges[i+1]:edges[edges.length-1]}));
  return {color,legend};
}
function mapLegend(sc,fmtV){ return `<div style="display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:8px;font-size:12px">${sc.legend.map(l=>`<span style="display:inline-flex;align-items:center;gap:4px"><i style="display:inline-block;width:14px;height:14px;border-radius:3px;background:${l.c};border:1px solid #cbd5e1"></i>${fmtV(l.lo)}～${fmtV(l.hi)}</span>`).join('')}<span style="display:inline-flex;align-items:center;gap:4px"><i style="display:inline-block;width:14px;height:14px;border-radius:3px;background:#eef0f3;border:1px solid #cbd5e1"></i>無資料</span></div>`; }
function drawMap(box,features,nameOf,valueOf,{selected,onClick,tipOf,label,maxW}){
  const W=360,H=features.length>40?400:520;
  const proj=d3.geoMercator().fitExtent([[8,8],[W-8,H-8]],{type:'FeatureCollection',features}); const path=d3.geoPath(proj);
  const vals=features.map(ft=>valueOf(nameOf(ft))); const sc=mapScale(vals);
  const svg=d3.create('svg').attr('viewBox',`0 0 ${W} ${H}`).attr('role','img').attr('aria-label',label).style('width','100%').style('max-width',(maxW||420)+'px').style('display','block').style('margin','0 auto');
  svg.selectAll('path').data(features).join('path').attr('d',path).attr('fill',ft=>sc.color(valueOf(nameOf(ft))))
    .attr('stroke',ft=>nameOf(ft)===selected?'#d9480f':'#fff').attr('stroke-width',ft=>nameOf(ft)===selected?2.5:.7).style('cursor',onClick?'pointer':'default')
    .on('mousemove',(e,ft)=>showTip(e,tipOf(nameOf(ft)))).on('mouseleave',hideTip).on('click',(e,ft)=>{ if(onClick){ hideTip(); onClick(nameOf(ft)); } });
  svg.selectAll('text').data(features.filter(ft=>valueOf(nameOf(ft))>0)).join('text').attr('transform',ft=>`translate(${path.centroid(ft)})`).attr('text-anchor','middle').attr('font-size',features.length>40?7:9)
    .attr('fill',ft=>{const c=sc.color(valueOf(nameOf(ft))); return MAP_PAL.indexOf(c)>=3?'#fff':'#0f172a'}).style('pointer-events','none').text(ft=>nameOf(ft).replace(/(縣|市|區|鄉|鎮)$/,''));
  box.append(svg.node()); return sc;
}
const AF={metric:'n',sp:'',city:''};
const AREA_METRICS=[
  ['n','車輛數',x=>1,'台'],
  ['act','近 180 天有回廠率',x=>x.days<=180,'%'],
  ['churn','超過 1 年未回廠率',x=>x.days>365||isNaN(x.days),'%'],
  ['renew','換車潛在客戶',x=>!!x.renew,'台'],
  ['opp','有商機的車',x=>x.oppAmt>0,'台'],
];
function pageArea(main){
  head(main,'轄區分析','依總表「轄區縣市」＋「轄區區域」（例：新北市＋板橋區）看車輛分布；顏色依數量分 6 級深淺，點縣市看各區地圖');
  const holder=el('<div style="display:grid;gap:16px"></div>'); main.append(holder); holder.append(el('<p class="note">載入車輛資料與地圖中…</p>'));
  loadVehicles().then(()=>{ holder.innerHTML=''; areaBody(holder); }).catch(()=>{ holder.innerHTML='<section class="panel"><p style="margin:0">找不到車輛資料。</p></section>'; });
}
function areaBody(holder){
  const lists={}; V.rows.forEach(x=>x.sp.forEach(n=>lists[n]=(lists[n]||0)+1));
  const f=el(`<section class="panel"><div class="panel-h"><h2>條件</h2><p>${state.branch?'服務廠：'+esc(state.branch):'全公司'}（可在上方切換服務廠）</p></div><div class="filters">
    <label>地圖顏色<select id="ar-m">${AREA_METRICS.map(m=>`<option value="${m[0]}">${m[1]}</option>`).join('')}</select></label>
    <label>活動對象<select id="ar-sp"><option value="">全部車輛</option>${Object.keys(lists).map(n=>`<option value="${esc(n)}">${esc(n)}（${fmt(lists[n])}）</option>`).join('')}</select></label>
  </div></section>`);
  holder.append(f);
  const wrap=el('<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:16px;align-items:start"></div>'); holder.append(wrap);
  const cMap=panel(wrap,'縣市分布','顏色越深數量越多；點縣市看各區');
  const dMap=panel(wrap,'各區分布','');
  const below=el('<div style="display:grid;gap:16px"></div>'); holder.append(below);
  f.querySelector('#ar-m').value=AF.metric; f.querySelector('#ar-sp').value=AF.sp;
  f.querySelector('#ar-m').onchange=e=>{AF.metric=e.target.value; draw();};
  f.querySelector('#ar-sp').onchange=e=>{AF.sp=e.target.value; draw();};
  let counties=null, towns=null;
  const base=()=>V.rows.filter(x=>(!state.branch||x.br===state.branch)&&(!AF.sp||x.sp.includes(AF.sp)));
  const metric=()=>AREA_METRICS.find(m=>m[0]===AF.metric);
  const val=(arr,m)=>{ if(!arr||!arr.length) return 0; const k=arr.filter(m[2]).length; return m[3]==='%'?k/arr.length*100:k; };
  const txt=(v,m)=>m[3]==='%'?p1(v):fmt(v)+' 台';
  const fmtV=m=>v=>m[3]==='%'?p1(v):fmt(v);
  const nm=s=>(s||'').replace(/臺/g,'台');
  function draw(){
    const rows=base(), m=metric(); const byCity={}; rows.forEach(x=>{const c=x.city||'（未填）'; (byCity[c]=byCity[c]||[]).push(x)});
    const cs=Object.entries(byCity).map(([c,a])=>[c,a,val(a,m)]).sort((a,b)=>b[2]-a[2]||b[1].length-a[1].length);
    if((!AF.city||!byCity[AF.city])&&cs.length) AF.city=cs.find(c=>c[0]!=='（未填）')?.[0]||cs[0][0];
    const ca=byCity[AF.city]||[]; const byDist={}; ca.forEach(x=>{const d=x.dist||'（未填區域）'; (byDist[d]=byDist[d]||[]).push(x)});
    // 縣市圖
    cMap.innerHTML='';
    if(!counties) cMap.append(el('<p class="note">地圖載入中…（需要網路）</p>'));
    else {
      const feats=topojson.feature(counties,counties.objects.counties).features.filter(ft=>!['金門縣','連江縣'].includes(nm(ft.properties.COUNTYNAME)));
      const sc=drawMap(cMap,feats,ft=>nm(ft.properties.COUNTYNAME),c=>val(byCity[c],m),{selected:AF.city,label:'台灣縣市地圖',onClick:c=>{AF.city=c; draw();},tipOf:c=>`<b>${esc(c)}</b><br>車輛 ${fmt((byCity[c]||[]).length)} 台<br>${esc(m[1])}：${byCity[c]?txt(val(byCity[c],m),m):'—'}`});
      cMap.append(el(mapLegend(sc,fmtV(m))));
      const off=['金門縣','連江縣'].map(c=>[c,(byCity[c]||[]).length]).filter(c=>c[1]);
      cMap.append(el(`<p class="note">${off.length?off.map(c=>esc(c[0])+' '+fmt(c[1])+' 台').join('、')+'（離島未畫入）；':''}未填轄區 ${fmt((byCity['（未填）']||[]).length)} 台</p>`));
    }
    // 各區圖
    dMap.innerHTML=''; dMap.parentElement.querySelector('.panel-h h2').textContent=AF.city+' 各區分布';
    if(!towns) dMap.append(el('<p class="note">各區地圖載入中…</p>'));
    else {
      const tf=topojson.feature(towns,towns.objects.towns).features.filter(ft=>nm(ft.properties.COUNTYNAME)===AF.city);
      if(!tf.length) dMap.append(el('<p class="note">此縣市沒有地圖資料</p>'));
      else { const sc=drawMap(dMap,tf,ft=>nm(ft.properties.TOWNNAME),d=>val(byDist[d],m),{label:AF.city+'各區地圖',tipOf:d=>`<b>${esc(AF.city+d)}</b><br>車輛 ${fmt((byDist[d]||[]).length)} 台<br>${esc(m[1])}：${byDist[d]?txt(val(byDist[d],m),m):'—'}`});
        dMap.append(el(mapLegend(sc,fmtV(m)))); }
    }
    // 縣市排行＋各區表
    below.innerHTML='';
    const g=el('<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;align-items:start"></div>'); below.append(g);
    const pc=panel(g,'縣市排行',`${esc(m[1])}；共 ${fmt(rows.length)} 台`);
    hbars(pc,cs.slice(0,15).map(([c,a,v])=>({l:c,n:v,txt:txt(v,m)+(m[3]==='%'?'（'+fmt(a.length)+' 台）':''),c:c===AF.city?'#d9480f':null,go:()=>{AF.city=c; draw();}})));
    const pd=panel(g,`${esc(AF.city)} 各區`,`${fmt(ca.length)} 台；點區域列匯出該區車輛名單`);
    const bx=el(`<div class="btn-row" style="margin-bottom:8px"><button type="button" class="btn">⤓ 匯出 ${esc(AF.city)} 全部車輛名單（Excel）</button></div>`); bx.querySelector('button').onclick=()=>exportVehicles(`轄區名單_${AF.city}_${D.asOf}`,ca); pd.append(bx);
    const R=Object.entries(byDist).map(([d,a])=>({name:d,branch:AF.city,a,n:a.length,act:val(a,AREA_METRICS[1]),churn:val(a,AREA_METRICS[2]),renew:a.filter(x=>x.renew).length,opp:a.filter(x=>x.oppAmt>0).length,spend:a.reduce((s,x)=>s+x.spend,0)}));
    table(pd,{name:'轄區分析_'+AF.city,rows:R,sort:'n',onRow:r=>exportVehicles(`轄區名單_${AF.city}${r.name}_${D.asOf}`,r.a),cols:[
      {k:'name',t:'區域',l2:1,get:r=>r.name,text:r=>esc(r.name)},
      {k:'n',t:'車輛數',get:r=>r.n,text:r=>fmt(r.n)},
      {k:'act',t:'近 180 天回廠率',get:r=>r.act,text:r=>p1(r.act)},
      {k:'churn',t:'超過 1 年未回廠率',get:r=>r.churn,text:r=>p1(r.churn)},
      {k:'renew',t:'換車潛在客戶',get:r=>r.renew,text:r=>fmt(r.renew)},
      {k:'opp',t:'有商機',get:r=>r.opp,text:r=>fmt(r.opp)},
      {k:'spend',t:'一年工單金額',get:r=>r.spend,text:r=>fmt(r.spend)},
    ]});
  }
  draw();
  loadMap('counties-10t.json').then(t=>{counties=t; draw();}).catch(()=>{ cMap.innerHTML='<p class="note">地圖載入失敗（需要網路連線），下方統計仍可使用。</p>'; });
  loadMap('towns-10t.json').then(t=>{towns=t; draw();}).catch(()=>{ dMap.innerHTML='<p class="note">各區地圖載入失敗（需要網路連線）。</p>'; });
}
function pageLookup(main,param){
  head(main,'車輛查詢','選擇牌照號碼帶出車主與車輛基本資料；可依車型、車齡、里程、保固、服務廠、專員、業務、消費習慣篩選');
  const holder=el('<div style="display:grid;gap:16px"></div>'); main.append(holder);
  holder.append(el('<p class="note">載入車輛資料中…（約 5 萬台，第一次需要幾秒）</p>'));
  loadVehicles().then(()=>{ holder.innerHTML=''; if(param) lookupDetail(holder,param); else lookupSearch(holder); })
   .catch(e=>{ console.error(e); holder.innerHTML=''; if(e&&e.message!=='missing'){ holder.append(el(`<section class="panel"><p style="margin:0">車輛查詢顯示時發生錯誤：${esc(String(e&&e.message||e))}</p></section>`)); return; } holder.append(el(`<section class="panel"><div class="panel-h"><h2>找不到本機車輛資料</h2></div><p style="margin:0">請確認 <code>C:\\Projects\\yuxin-crm\\private\\vehicles.js</code> 存在。這個檔案由 <code>tools/excel-analysis/VehicleLookupExport.cs</code> 從 Excel 產生，不會上傳到 GitHub。</p></section>`)); });
}

// 零件篩選：any＝資料期間有更換紀錄；r12＝近 12 個月有更換；n12＝近 12 個月沒有更換（含無紀錄）；none＝資料期間無紀錄
// 8 項常用零件只有近 12 個月資料；其他零件資料自 2024-01 起（約 33 個月）
const PART12=['輪胎','電瓶','空氣芯','空調濾網','雨刷','來令片','皮帶','火星塞'];
function pstOptions(n){
  const base=[['any','有更換紀錄'],['r12','近 12 個月有更換'],['n12','近 12 個月未更換']];
  if(!n||PART12.includes(n)) return base.concat([['none','資料期間（近 12 個月）無紀錄']]);
  return base.concat([['r24','近 24 個月有更換'],['n24','近 24 個月未更換'],['none','近 3 年未更換（資料自 2024-01 起，約 33 個月無紀錄）']]);
}
function partHit(x,n){
  const d=x.parts[n]; if(LF.pst==='none') return !d; if(!d) return LF.pst==='n12'||LF.pst==='n24';
  const cut=new Date(new Date(V.asOf).getTime()-365*864e5).toISOString().slice(0,10);
  const cut24=new Date(new Date(V.asOf).getTime()-730*864e5).toISOString().slice(0,10);
  return LF.pst==='r12'?d>=cut:LF.pst==='n12'?d<cut:LF.pst==='r24'?d>=cut24:LF.pst==='n24'?d<cut24:true;
}
function lookupSearch(holder){
  holder.append(el(V.deid
    ? '<p class="note">本頁為去識別化資料：車牌與車主以 ES 編碼表示，不含姓名、電話；年齡為年齡層、領牌日只到年月。編碼與車牌的對照只在公司電腦。資料基準日 '+esc(V.asOf)+'。</p>'
    : '<p class="note">🔒 本頁含客戶個資，僅供公司內部使用；手機號碼預設遮罩，點「顯示」才會看到完整號碼。資料基準日 '+esc(V.asOf)+'。</p>'));
  const f=el(`<section class="panel"><div class="panel-h"><h2>查詢與篩選</h2><button type="button" class="btn" id="lf-reset">清除條件</button></div>
    <div class="filters">
      <label class="f-q">${V.deid?'車輛編碼或車型':'牌照號碼、車主或車型代碼'}<input id="lf-q" type="search" placeholder="${V.deid?'例：ES-00001、00001、P15':'例：ABC-1234、1234、王小明、P15FVA'}" autocomplete="off"></label>
      <label>車型<select id="lf-model"></select></label>
      <label>車齡<select id="lf-age"></select></label>
      <label>里程<select id="lf-km"></select></label>
      <label>保固狀態<select id="lf-w"></select></label>
      <label>服務廠<select id="lf-br"></select></label>
      <label>轄區縣市<select id="lf-city"></select></label>
      <label>轄區區域<select id="lf-dist"></select></label>
      <label>續保<select id="lf-ins"></select></label>
      <label>保險種類<select id="lf-itype"></select></label>
      <label>服務專員<select id="lf-adv"></select></label>
      <label>技師<select id="lf-tech"></select></label>
      <label>關懷業務<select id="lf-sales"></select></label>
      <label>消費習慣<select id="lf-habit"></select></label>
      <label>商機<select id="lf-opp"></select></label>
      <label>零件<select id="lf-part"></select></label>
      <label>更換狀態<select id="lf-pst"></select></label>
    </div><div class="lf-count" id="lf-count"></div></section>`);
  holder.append(f);
  const $=id=>f.querySelector('#'+id);
  // 下拉選單只列出「在其他條件下仍有車」的選項，數字是套用其他條件後的台數
  const NONE='__none', FACET={model:['全部車型分類','未填車型'],w:['全部保固狀態',''],br:['全部服務廠','無服務廠'],city:['全部縣市','未填縣市'],dist:['全部區域','未填區域'],ins:['全部（不篩選續保）','無資料'],adv:['全部服務專員','無服務專員'],tech:['全部技師',''],sales:['全部業務','未指派業務']};
  function refreshOpts(){
    Object.keys(FACET).forEach(k=>{
      const m={}; let none=0; filtered(k).forEach(x=>{const v=x[k]; if(v) m[v]=(m[v]||0)+1; else none++});
      const s=$('lf-'+k), list=Object.entries(m).sort((a,b)=>b[1]-a[1]);
      if(LF[k]&&LF[k]!==NONE&&!m[LF[k]]) list.unshift([LF[k],0]);
      s.innerHTML=`<option value="">${FACET[k][0]}</option>`+list.map(([v,n])=>`<option value="${esc(v)}">${esc(v)}（${fmt(n)}）</option>`).join('')+(none&&FACET[k][1]?`<option value="${NONE}">${FACET[k][1]}（${fmt(none)}）</option>`:'');
      s.value=LF[k];
    });
    const om={}; let on=0; filtered('opp').forEach(x=>{ if(!x.opps.length) on++; x.opps.forEach(o=>{ om[o.code]=om[o.code]||[o.name,0]; om[o.code][1]++; }); });
    const os=$('lf-opp'), ol=Object.entries(om).sort((a,b)=>b[1][1]-a[1][1]);
    os.innerHTML='<option value="">全部（含無商機）</option>'+ol.map(([c,[n,k]])=>`<option value="${esc(c)}">${esc(n)}（${fmt(k)}）</option>`).join('')+(on?`<option value="${NONE}">無商機（${fmt(on)}）</option>`:'');
    os.value=LF.opp; if(os.value!==LF.opp) LF.opp='';
    { const im={}; filtered('itype').forEach(x=>x.itype.split(',').filter(Boolean).forEach(t=>im[t]=(im[t]||0)+1)); const is=$('lf-itype'); is.innerHTML='<option value="">全部（不篩選險種）</option>'+['甲式','乙式','丙式','第三人責任險','其他內容','待確認'].filter(t=>im[t]).map(t=>`<option value="${t}">${t}（${fmt(im[t])}）</option>`).join(''); is.value=LF.itype; }
    const pr=filtered('part'), ps=$('lf-part'), pn=(I&&I.parts&&I.parts.names)||[];
    const pc=pn.map(n=>[n,pr.filter(x=>partHit(x,n)).length]).sort((a,b)=>b[1]-a[1]);
    ps.innerHTML='<option value="">全部零件（不篩選）</option>'+pc.map(([n,k])=>`<option value="${esc(n)}">${esc(n)}（${fmt(k)}）</option>`).join('');
    ps.value=LF.part;
    const opts=pstOptions(LF.part); if(!opts.some(o=>o[0]===LF.pst)) LF.pst='any';
    $('lf-pst').innerHTML=opts.map(([v,l])=>`<option value="${v}">${l}</option>`).join(''); $('lf-pst').value=LF.pst; $('lf-pst').disabled=!LF.part;
  }
  $('lf-age').innerHTML='<option value="">全部車齡</option>'+AGE.map(a=>`<option value="${a[0]}">${a[1]}</option>`).join('');
  $('lf-km').innerHTML='<option value="">全部里程</option>'+KMB.map(a=>`<option value="${a[0]}">${a[1]}</option>`).join('');
  $('lf-habit').innerHTML='<option value="">全部</option>'+HABIT.map(g=>`<optgroup label="${g.g}">${g.o.map(o=>`<option value="${o[0]}">${o[1]}</option>`).join('')}</optgroup>`).join('');
  if(!LF.br&&state.branch&&V.brs.some(b=>b[0]===state.branch)) LF.br=state.branch;
  ['model','age','km','w','br','city','dist','ins','itype','adv','tech','sales','habit','opp','part','pst'].forEach(k=>{ const s=$('lf-'+k); s.value=LF[k]; s.onchange=()=>{LF[k]=s.value; if(k==='city') LF.dist=''; LF.page=0; draw()}; });
  const q=$('lf-q'); q.value=LF.q; let qt; q.oninput=()=>{clearTimeout(qt); qt=setTimeout(()=>{LF.q=q.value.trim(); LF.page=0; draw()},200)};
  q.onkeydown=e=>{ if(e.key==='Enter'){ const r=filtered(); if(r.length===1) location.hash='#/lookup/'+encodeURIComponent(r[0].plate); }};
  $('lf-reset').onclick=()=>{Object.assign(LF,{q:'',model:'',age:'',km:'',w:'',br:'',city:'',dist:'',ins:'',itype:'',adv:'',tech:'',sales:'',habit:'',opp:'',part:'',pst:'any',page:0}); lookupSearchRedraw()};
  const res=el('<section class="panel"><div class="panel-h"><h2>查詢結果</h2><p>點列看車主與車輛基本資料</p><button type="button" class="btn" id="lf-xlsx">⤓ 匯出 Excel（全部符合的車）</button></div><div class="tbl-wrap"><table><thead></thead><tbody></tbody></table></div><div class="pager"></div></section>');
  holder.append(res);
  const COLS=[['plate',V.deid?'車輛編碼':'牌照號碼',x=>x.plate,1],...(V.deid?[]:[['owner','車主',x=>x.owner,1]]),['model','車型',x=>x.model,1],['age','車齡',x=>x.age],['km','最後里程',x=>x.km],['w','保固狀態',x=>x.w,1],['br','服務廠',x=>x.br,1],['adv','服務專員',x=>x.adv,1],['tech','技師',x=>x.tech,1],['sales','關懷業務',x=>x.sales,1],['ins','續保',x=>x.ins,1],['opp','商機',x=>x.oppAmt],['days','距上次回廠',x=>x.days],['spend','12 個月金額',x=>x.spend]];
  // except：計算某個下拉選單的選項時，不套用它自己的條件
  function filtered(except){
    const qq=LF.q.toUpperCase().replace(/[-\s]/g,''); const ag=AGE.find(a=>a[0]===LF.age), kb=KMB.find(a=>a[0]===LF.km), hb=LF.habit?habitFn(LF.habit):null;
    const eq=k=>x=>except===k||!LF[k]||(LF[k]===NONE?!x[k]:x[k]===LF[k]);
    const fm=eq('model'),fw=eq('w'),fb=eq('br'),fa=eq('adv'),ft=eq('tech'),fs=eq('sales'),fci=eq('city'),fdi=eq('dist'),fin=eq('ins'),fit=x=>except==='itype'||!LF.itype||x.itype.split(',').includes(LF.itype);
    const fo=x=>except==='opp'||!LF.opp||(LF.opp===NONE?!x.opps.length:x.opps.some(o=>o.code===LF.opp));
    const fp=x=>except==='part'||!LF.part||partHit(x,LF.part);
    return V.rows.filter(x=>(!qq||x.pn.includes(qq)||x.owner.toUpperCase().includes(qq)||(x.rawModel||'').toUpperCase().replace(/[-\s]/g,'').includes(qq))&&fm(x)&&(!ag||ag[2](x))&&(!kb||kb[2](x))&&fw(x)&&fb(x)&&fci(x)&&fdi(x)&&fin(x)&&fit(x)&&fa(x)&&ft(x)&&fs(x)&&fo(x)&&fp(x)&&(!hb||hb(x)));
  }
  function draw(){
    refreshOpts(); const rs=filtered(); const c=COLS.find(c=>c[0]===LF.sort)||COLS[COLS.length-1];
    rs.sort((a,b)=>{let x=c[2](a),y=c[2](b); if(c[3]){x=x||'';y=y||''; return LF.dir*x.localeCompare(y,'zh-Hant')} x=isNaN(x)?-Infinity:x; y=isNaN(y)?-Infinity:y; return LF.dir*(x-y)});
    const owners=new Set(rs.map(x=>x.ok)).size, spend=rs.reduce((a,x)=>a+x.spend,0);
    f.querySelector('#lf-count').innerHTML=`符合 <b class="num">${fmt(rs.length)}</b> 台車・<b class="num">${fmt(owners)}</b> 位車主・12 個月工單金額合計 <b class="num">NT$${fmt(spend)}</b>・有商機 <b class="num">${fmt(rs.filter(x=>x.opps.length).length)}</b> 台、潛在金額 <b class="num">NT$${fmt(rs.reduce((a,x)=>a+x.oppAmt,0))}</b>`;
    const per=50, pages=Math.max(1,Math.ceil(rs.length/per)); LF.page=Math.min(LF.page,pages-1); const slice=rs.slice(LF.page*per,LF.page*per+per);
    res.querySelector('thead').innerHTML='<tr>'+COLS.map(c=>`<th scope="col" class="${c[3]?'l':''}" data-k="${c[0]}" ${c[0]===LF.sort?`aria-sort="${LF.dir<0?'descending':'ascending'}"`:''}>${c[1]}${c[0]===LF.sort?(LF.dir<0?' ▼':' ▲'):' ⇅'}</th>`).join('')+'</tr>';
    res.querySelector('tbody').innerHTML=slice.map(x=>`<tr class="click" data-p="${esc(x.plate)}"><td class="l"><b>${esc(x.plate)}</b></td>${V.deid?'':`<td class="l">${esc(x.owner)}</td>`}<td class="l">${esc(x.model||'—')}</td><td class="num">${isNaN(x.age)?'—':x.age.toFixed(1)+' 年'}</td><td class="num">${isNaN(x.km)?'—':fmt(x.km)}</td><td class="l">${wPill(x.w)}</td><td class="l">${esc(x.br||'—')}</td><td class="l">${esc(x.adv||'—')}</td><td class="l">${esc(x.tech||'—')}</td><td class="l">${x.sales?esc(x.sales):'<span class="note">未指派業務</span>'}</td><td class="l">${x.ins==='有續保'?'<span class="pill g">有續保</span>':esc(x.ins||'—')}${x.itype&&x.itype!=='待確認'?'<div class="note">'+esc(x.itype)+'</div>':''}</td><td class="num">${x.opps.length?x.opps.length+' 項｜NT$'+fmt(x.oppAmt):'—'}</td><td class="num">${isNaN(x.days)?'—':fmt(x.days)+' 天'}</td><td class="num">${x.spend?'NT$'+fmt(x.spend):'—'}</td></tr>`).join('')||`<tr><td class="empty" colspan="${COLS.length}">沒有符合的車輛</td></tr>`;
    res.querySelector('.pager').innerHTML=`<span class="note">第 ${LF.page+1} / ${pages} 頁（每頁 50 筆）</span><button type="button" class="btn" data-pg="-1" ${LF.page?'':'disabled'}>上一頁</button><button type="button" class="btn" data-pg="1" ${LF.page<pages-1?'':'disabled'}>下一頁</button>`;
    res.querySelectorAll('[data-pg]').forEach(b=>b.onclick=()=>{LF.page+=+b.dataset.pg; draw(); res.scrollIntoView({block:'start'})});
    res.querySelectorAll('th[data-k]').forEach(th=>th.onclick=()=>{const k=th.dataset.k; if(k===LF.sort) LF.dir*=-1; else {LF.sort=k; LF.dir=-1} draw()});
    res.querySelectorAll('tbody tr.click').forEach(tr=>tr.onclick=()=>location.hash='#/lookup/'+encodeURIComponent(tr.dataset.p));
  }
  function lookupSearchRedraw(){holder.innerHTML=''; lookupSearch(holder);}
  res.querySelector('#lf-xlsx').onclick=()=>exportVehicles('車輛查詢_'+D.asOf,filtered());
  draw();
}

function lookupDetail(holder,plate){
  const pn=plate.toUpperCase().replace(/[-\s]/g,''); const x=V.rows.find(r=>r.pn===pn);
  const back=el('<div class="btn-row"><button type="button" class="btn">← 回查詢結果</button></div>'); back.querySelector('button').onclick=()=>location.hash='#/lookup'; holder.append(back);
  if(!x){ holder.append(el(`<section class="panel"><p style="margin:0">找不到${V.deid?'車輛編碼':'牌照號碼'} <b>${esc(plate)}</b>。</p></section>`)); return; }
  const C=V.C, g=k=>x.r[C[k]]||'', dash=s=>s?esc(s):'—';
  const consent=g('車主授權狀態'); const cPill=consent==='同意使用個資'?'g':consent==='拒絕使用個資'?'r':'n';
  const sameOwner=V.owners[x.ok]||[x];
  const phone=(p,id)=>p?`<span id="${id}" data-full="${esc(p)}">${esc(maskPhone(p))}</span> <button type="button" class="btn btn-xs" data-show="${id}">顯示</button>`:'—';
  const kv=list=>'<div class="kv">'+list.map(([k,v])=>`<div>${k}</div><div class="kv-v">${v}</div>`).join('')+'</div>';
  const grid=el('<div class="grid2"></div>'); holder.append(grid);
  const consentRow=['個資授權',`<span class="pill ${cPill}">${dash(consent)}</span>${cPill!=='g'?'<span class="note">　不可列入行銷名單</span>':''}`];
  const staffRows=[['銷售人員',dash(g('銷售人員'))],['關懷業務',g('關懷業務')?esc(g('關懷業務')):'未指派業務'],['關懷指派（原始）',dash(g('關懷指派（原始）'))]];
  const ownerRows=V.deid
    ? [['車主編碼',dash(x.owner)],['性別',dash(g('性別'))],['年齡層',dash(g('車主年齡'))],['轄區',dash(g('轄區縣市')+g('轄區區域'))],consentRow,['會員護照',dash(g('會員護照'))],...staffRows]
    : [['車主行動電話',phone(g('車主行動電話'),'ph1')],['性別',dash(g('性別'))],['車主年齡',dash(g('車主年齡'))],['轄區',dash(g('轄區縣市')+g('轄區區域'))],consentRow,['會員護照',dash(g('會員護照'))],['駕駛',dash(g('駕駛'))],['駕駛行動電話',phone(g('駕駛行動電話'),'ph2')],...staffRows];
  const o=el(`<section class="panel"><div class="panel-h"><h2>車主基本資料${V.deid?'（去識別化）':''}</h2><p>${V.deid?'車主以編碼表示，不含姓名與電話':(sameOwner.length>1?'名下 '+sameOwner.length+' 台車':'名下 1 台車')}</p></div>
    <div class="who"><div class="avatar">${V.deid?'編':esc((x.owner||'?').slice(0,1))}</div><div><div class="who-n">${dash(x.owner)}</div><div class="note">${dash(g('性別'))}｜${dash(g('車主年齡'))}｜${dash(g('轄區縣市'))}${esc(g('轄區區域'))}</div></div></div>
    ${kv(ownerRows)}</section>`);
  grid.append(o);
  const wDiff=(g('新車保固到期（原 Excel）')==='未過期')!==(['保固內','年限即將到期','里程即將到期','即將到期（年限＋里程）'].includes(g('系統保固狀態')));
  const vcard=el(`<section class="panel"><div class="panel-h"><h2>車輛基本資料</h2><p>${esc(x.plate)}</p></div>
    <div class="who"><div class="avatar car">🚗</div><div><div class="who-n">${esc(x.plate)}</div><div class="note">${dash(g('車型分類'))}（${dash(g('車型'))}）｜車齡 ${dash(g('車齡'))}</div></div></div>
    ${kv([[V.deid?'車輛編碼':'牌照號碼',esc(x.plate)],['車型分類',dash(g('車型分類'))],['車型代碼',dash(g('車型'))],['車齡',dash(g('車齡'))+(g('車齡（年）')?`（${g('車齡（年）')} 年）`:'')],['領牌日',dash(g('領牌日'))],['最後有效里程',g('最後有效里程')?fmt(+g('最後有效里程'))+' km':'—'],['系統保固狀態',wPill(g('系統保固狀態'))],['保固到期日（年限）',dash(g('保固到期日'))],['保固說明',dash(g('保固說明'))],['原 Excel 新車保固到期',dash(g('新車保固到期（原 Excel）'))+(wDiff?'<span class="pill r">與系統判定不同</span>':'')],['服務廠',dash(g('服務廠'))],['服務專員',dash(g('服務專員'))],['技師',dash(g('技師'))],['指定服專',dash(g('指定服專'))]])}</section>`);
  grid.append(vcard);
  const s=el(`<section class="panel"><div class="panel-h"><h2>回廠與消費</h2><p>12 個月＝${RO_RANGE()} 工單</p></div>${kv([
    ['最後定保日期',dash(g('最後定保日期'))],['上次定保里程',g('上次定保里程')?fmt(+g('上次定保里程'))+' km':'—'],['前一工單日期',dash(g('前一工單日期'))],['距上次回廠',g('距上次回廠天數')?fmt(+g('距上次回廠天數'))+' 天':'—'],['一年回廠定保次數',dash(g('一年回廠定保次數'))],['定保頻率',dash(g('定保頻率'))],['近 3 個月消費',g('近3個月消費')?'NT$'+fmt(+g('近3個月消費')):'—'],['美容一年消費',g('美容一年消費')?'NT$'+fmt(+g('美容一年消費'))+'（'+esc(g('美容消費等級'))+'）':'—'],['輪胎',g('輪胎年更換次數')?`一年換 ${esc(g('輪胎年更換次數'))} 次，最後 ${dash(g('輪胎最後更換'))}`:'一年內未更換'],['電瓶',g('電瓶年更換次數')?`一年換 ${esc(g('電瓶年更換次數'))} 次，最後 ${dash(g('電瓶最後更換'))}`:'一年內未更換'],['12 個月工單',`${fmt(+g('12個月工單數'))} 張、NT$${fmt(+g('12個月工單金額'))}`],['其中定保／輪胎／電瓶／美容',`NT$${fmt(+g('12個月定保金額'))}／${fmt(+g('12個月輪胎金額'))}／${fmt(+g('12個月電瓶金額'))}／${fmt(+g('12個月美容金額'))}`],['單筆消費（最高／最低）',g('最高單筆消費')?`NT$${fmt(+g('最高單筆消費'))}／NT$${fmt(+g('最低單筆消費'))}`:'—'],['回廠偏好',[g('回廠時段偏好')&&g('回廠時段偏好')+'回廠',g('指定服務廠')&&'指定 '+g('指定服務廠'),g('指定技師')&&'指定技師 '+g('指定技師')].filter(Boolean).map(esc).join('、')||'—'],['延長保固到期',dash(g('延長保固到期'))],['續保',g('續保')==='有續保'?'<span class="pill g">有續保</span>':dash(g('續保'))],['保險種類',dash(g('保險種類'))],['續保到期',x.insDue?esc(x.insDue)+(isNaN(insDays(x))?'':insDays(x)>=0?'（'+fmt(insDays(x))+' 天後）':'（已過 '+fmt(-insDays(x))+' 天）'):'—']])}</section>`);
  if(x.opps.length){ const op=el(`<section class="panel"><div class="panel-h"><h2>商機建議</h2><p>${x.opps.length} 項，潛在金額 NT$${fmt(x.oppAmt)}；規則判斷，聯絡前請確認車況</p></div><div class="tbl-wrap"><table><thead><tr><th class="l">商機</th><th class="l">原因</th><th>預估金額</th></tr></thead><tbody>${x.opps.map(o=>`<tr><td class="l"><b>${esc(o.name)}</b></td><td class="l">${esc(oppReason(o,x))}</td><td class="num">${o.amt?'NT$'+fmt(o.amt):'<span class="pill y">待提供</span>'}</td></tr>`).join('')}</tbody></table></div></section>`); grid.after(op); }
  holder.append(s);
  const pr=(g('零件紀錄')||'').split(';').filter(Boolean).map(s=>s.split('=')).sort((a,b)=>b[1].localeCompare(a[1]));
  const sv=(g('年度服務')||'').split(';').filter(Boolean).map(s=>{const [n,c]=s.split('='); return [n,...c.split('/')]});
  if(pr.length||sv.length){ const pp=el(`<section class="panel"><div class="panel-h"><h2>零件與年度服務紀錄</h2><p>常用 8 項零件只有近 12 個月資料，其他零件自 2024-01 起</p></div><div class="grid2">
    <div>${pr.length?`<div class="kv">${pr.map(([n,d])=>`<div>${esc(n)}</div><div class="kv-v">最後更換 ${esc(d)}</div>`).join('')}</div>`:'<p class="note">資料期間內沒有零件更換紀錄</p>'}</div>
    <div>${sv.length?`<div class="tbl-wrap"><table><thead><tr><th class="l">年度服務</th><th>2024</th><th>2025</th><th>2026</th></tr></thead><tbody>${sv.map(a=>`<tr><td class="l">${esc(a[0])}</td><td class="num">${a[1]}</td><td class="num">${a[2]}</td><td class="num">${a[3]}</td></tr>`).join('')}</tbody></table></div>`:'<p class="note">沒有年度服務施作紀錄</p>'}</div></div></section>`); holder.append(pp); }
  if(!V.deid&&sameOwner.length>1){ const l=el(`<section class="panel"><div class="panel-h"><h2>同車主名下車輛</h2><p>依車主姓名＋手機比對，尚未經正式身分辨識${sameOwner.length>50?'；只列前 50 台':''}</p></div><div class="tbl-wrap"><table><thead><tr><th class="l">牌照號碼</th><th class="l">車型</th><th>車齡</th><th>最後里程</th><th class="l">保固狀態</th><th class="l">服務廠</th><th>12 個月金額</th></tr></thead><tbody>${sameOwner.slice(0,50).map(y=>`<tr class="click ${y===x?'other':''}" data-p="${esc(y.plate)}"><td class="l"><b>${esc(y.plate)}</b>${y===x?' <span class="pill n">本車</span>':''}</td><td class="l">${dash(y.model)}</td><td class="num">${isNaN(y.age)?'—':y.age.toFixed(1)+' 年'}</td><td class="num">${isNaN(y.km)?'—':fmt(y.km)}</td><td class="l">${wPill(y.w)}</td><td class="l">${dash(y.br)}</td><td class="num">${y.spend?'NT$'+fmt(y.spend):'—'}</td></tr>`).join('')}</tbody></table></div></section>`);
    l.querySelectorAll('tr.click').forEach(tr=>tr.onclick=()=>location.hash='#/lookup/'+encodeURIComponent(tr.dataset.p)); holder.append(l); }
  holder.querySelectorAll('[data-show]').forEach(b=>b.onclick=()=>{const sp=holder.querySelector('#'+b.dataset.show); const full=sp.textContent===sp.dataset.full; sp.textContent=full?maskPhone(sp.dataset.full):sp.dataset.full; b.textContent=full?'顯示':'隱藏'});
}

buildNav();
addEventListener('hashchange',()=>{render(); window.scrollTo(0,0)});
let rt; addEventListener('resize',()=>{clearTimeout(rt); rt=setTimeout(()=>{ if(curRoute().id==='revenue') render(); },200)});
render();
})();
