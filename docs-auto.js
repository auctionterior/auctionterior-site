/* 견적서 탭: 단가표(구글 시트 '단가표' 탭) × 현장 진단표 숫자 × 미팅 판단표 → 고객 견적서 자동
   단가·문구는 저장소에 두지 않고 로그인 뒤 /api/price 로 읽음. 금액은 규칙 계산만, AI는 쓰지 않음. */
(function(){
if(!window.DOCS)return;
const {VIEWS,route,cu,key,stRead,$,esc,ymd,today,BRAND}=window.DOCS;
const oldQuote=VIEWS.quote;
const AK=()=>key('quoteAuto');
const num=v=>{const n=Number(String(v??'').replace(/[^0-9.\-]/g,''));return isFinite(n)?n:0};
const won=n=>Math.round(n).toLocaleString('ko-KR');
const qfmt=n=>String(Math.round(n*100)/100);
let PB=null;try{PB=JSON.parse(sessionStorage.getItem('pricebook')||'null')}catch{}

// 진단표·판단표: 앱(시트)에 저장된 것과 이 기기 것 중 새것
function latest(t,col){let lo=stRead(t),sv=null;try{sv=cu[col]?JSON.parse(cu[col]):null}catch{}
 return sv&&(!Object.keys(lo).length||String(sv._at||'')>String(lo._at||''))?sv:lo}
function vars(){const c=latest('check','현장진단표'),v={};
 ['qPy','qM2','qExt','qCh','nRoom','nBath','nDoor','nWin','nFur','nLight','nSw','nBal','qKit','qShoe','nWc','qFront'].forEach(k=>v[k]=num(c[k]));
 if(!v.qPy&&cu.평수)v.qPy=num(cu.평수);
 v.pyNet=v.qM2?Math.round(v.qM2/3.3058*10)/10:v.qPy; // 바닥 면적 평: 전용㎡가 있으면 전용, 없으면 공급 평수
 return v}
// 자동수량 칸의 식: 진단표 칸 이름·숫자·+-*/()·ceil·round 만 허용
function calc(expr,v){expr=String(expr||'').trim();if(!expr)return 0;if(!/^[\w\s+\-*/().]*$/.test(expr))return 0;
 let bad=false;const js=expr.replace(/[A-Za-z_]\w*/g,w=>{if(w==='ceil')return 'Math.ceil';if(w==='round')return 'Math.round';if(w in v)return '('+v[w]+')';bad=true;return '0'});
 if(bad)return 0;try{const r=Function('return ('+js+')')();return isFinite(r)&&r>0?Math.round(r*100)/100:0}catch{return 0}}
function meetInfo(){const m=latest('meet','미팅판단표');let plan='';const out=[];
 Object.keys(m).forEach(k=>{if(m[k]===true){const p=k.match(/^plan:(A|B|C)$/);if(p)plan=p[1];const j=k.match(/^j(\d+):제외$/);if(j&&m['jn'+j[1]])out.push(String(m['jn'+j[1]]))}});return {plan,out}}

function parse(rows){const P={margin:.2,sum:[],ind:[],terms:[],rem:[],items:[]};
 rows.forEach(r=>{const g=String(r['공정']||'').trim(),o={no:String(r['번호']||'').trim(),g,n:String(r['항목']||'').trim(),d:String(r['세부·기준']||'').trim(),u:String(r['단위']||'').trim(),c:num(r['원가 단가']),cRaw:String(r['원가 단가']??'').trim(),note:String(r['비고']||'').trim(),auto:String(r['자동수량']||'').trim(),plan:String(r['안']||'').toUpperCase()};
  if(g==='설정'&&o.n==='공정마진'&&o.cRaw)P.margin=o.c>1?o.c/100:o.c;
  else if(g==='요약')P.sum.push(o);else if(g==='간접비')P.ind.push(o);else if(g==='견적조건')P.terms.push(o.d);else if(g==='비고')P.rem.push(o.d);
  else if(o.u)P.items.push(o)});
 P.items.forEach(o=>o.p=o.cRaw?Math.round(o.c/(1-P.margin)/100)*100:0);P.by=Object.fromEntries(P.items.map(o=>[o.no,o]));return P}

async function load(force){if(PB&&!force)return PB;const r=await fetch('/api/price',{cache:'no-store'});const d=await r.json().catch(()=>({}));
 if(!r.ok)throw Error(d.error||('오류 '+r.status));if(!Array.isArray(d.rows)||!d.rows.length)throw Error(d.error||"구글 시트 '단가표' 탭이 비어 있습니다.");PB=d.rows;sessionStorage.setItem('pricebook',JSON.stringify(PB));return PB}
const stA=()=>{try{return JSON.parse(localStorage.getItem(AK())||'null')}catch{return null}};
const saveA=s=>localStorage.setItem(AK(),JSON.stringify(s));

// 진단표 숫자 → 자동 수량. 판단표에서 '제외'한 공정·항목, 고른 안에 안 맞는 줄은 뺌. 대표님이 넣은 줄(manual)은 그대로
function build(P,prev){const v=vars(),mi=meetInfo(),lines={},excl=[];
 const hit=o=>mi.out.find(t=>{const s=t.replace(/\s/g,'');return (o.g&&s.includes(o.g.replace(/[·\s]/g,'')))||(o.n.length>1&&s.includes(o.n.replace(/\s/g,'')))});
 P.items.forEach(o=>{if(!o.auto)return;const q=calc(o.auto,v);if(!q)return;if(o.plan&&mi.plan&&!o.plan.includes(mi.plan))return;const h=hit(o);if(h){excl.push(o.g+' '+o.n+' ← 판단표 제외: '+h);return}lines[o.no]={q,src:'auto'}});
 if(prev)Object.entries(prev.lines||{}).forEach(([k,l])=>{if(l.src==='manual')lines[k]=l});
 return {lines,rates:(prev&&prev.rates)||{},excl,plan:mi.plan,vars:v,at:new Date().toISOString(),info:(prev&&prev.info)||{}}}

function view(){const s=stA();$('doc').innerHTML=`<div class="aq-bar no-print"><button type="button" class="aq-go" id="aqGo">📋 진단표·판단표로 견적 만들기</button>${s?'<button type="button" class="aq-sub" id="aqOld">예전 직접 입력 견적서</button>':''}<span id="aqMsg"></span></div><div id="aqBody"></div>`;
 $('aqGo').onclick=async()=>{const m=$('aqMsg');m.textContent='단가표를 읽는 중…';try{const P=parse(await load(true));const st=build(P,stA());saveA(st);m.textContent='';draw(P,st)}catch(e){m.textContent='⚠️ '+e.message}};
 if($('aqOld'))$('aqOld').onclick=()=>oldQuote();
 if(s&&PB){draw(parse(PB),s)}else if(s){load().then(r=>draw(parse(r),s)).catch(e=>{$('aqMsg').textContent='⚠️ '+e.message})}
 else{$('aqBody').innerHTML=`<p class="small">진단표의 실측 숫자와 미팅 판단표(기우는 안·제외한 공사)로 단가표 줄을 골라 수량을 채웁니다. 금액은 단가표의 원가 ÷ (1 − 공정마진)으로만 계산합니다.</p>`;
  const o=document.createElement('button');o.className='aq-sub no-print';o.textContent='예전 직접 입력 견적서';o.onclick=()=>oldQuote();$('aqBody').appendChild(o)}}

function draw(P,st){const L=Object.entries(st.lines).map(([no,l])=>({o:P.by[no],q:num(l.q),src:l.src,no})).filter(x=>x.o&&x.q>0);
 const order=Object.keys(P.by);L.sort((a,b)=>order.indexOf(a.no)-order.indexOf(b.no));
 const groups=[...P.sum.map(s=>s.n)];L.forEach(x=>{if(!groups.includes(x.o.g))groups.push(x.o.g)});
 const amt=x=>x.q*x.o.p,cost=x=>x.q*x.o.c;
 const gsum=g=>L.filter(x=>x.o.g===g).reduce((a,x)=>a+amt(x),0),gcost=g=>L.filter(x=>x.o.g===g).reduce((a,x)=>a+cost(x),0);
 const work=groups.filter(g=>g!=='공과잡비'),direct=work.reduce((a,g)=>a+gsum(g),0),misc=gsum('공과잡비');
 const rate=o=>{const r=st.rates[o.n];return r===undefined||r===''?'':num(r)};
 const indAmt=P.ind.map(o=>Math.round(direct*(num(rate(o))/100)));
 const indirect=misc+indAmt.reduce((a,b)=>a+b,0),supply=direct+indirect,vat=Math.round(supply*.1),cut=-((supply+vat)%10000),total=supply+vat+cut;
 const costAll=L.reduce((a,x)=>a+cost(x),0),margin=supply?(supply-costAll)/supply:0;
 const noCost=L.filter(x=>!x.o.cRaw),v=st.vars||{},miss=[['pyNet','바닥 평수(전용㎡ 또는 공급 평수)'],['nDoor','문 개수'],['nBath','욕실 수'],['nWin','창 개수'],['nLight','조명 개수']].filter(([k])=>!v[k]).map(x=>x[1]);
 const info=st.info||{},fi=(k,ph)=>`<input class="aq-in" data-i="${k}" value="${esc(info[k]??(k==='name'?(cu.성함?cu.성함+' 님':''):k==='site'?[cu['단지·현장명']||cu.지역].filter(Boolean).join(' '):k==='py'?(cu.평수?String(cu.평수).replace(/평$/,'')+'평':''):''))}" placeholder="${esc(ph)}">`;
 const sumRow=(i,g)=>{const s=P.sum.find(x=>x.n===g);return `<tr><td>${i}</td><td>${esc(g)}</td><td>${esc(s?s.d:'')}</td><td></td><td class="num">${won(gsum(g))}</td></tr>`};
 $('aqBody').innerHTML=`
 <div class="head"><h1>공 사 견 적 서</h1>${BRAND}</div>
 <table><tr><th>고 객 명</th><td>${fi('name','고객명')}</td><th>견 적 일 자</th><td>${ymd(today)}</td></tr>
 <tr><th>공 사 명</th><td colspan="3">${fi('site','공사 장소')}</td></tr>
 <tr><th>평형(공급/전용)</th><td>${fi('py','예: 24평 / 59.64㎡')}</td><th>금 액 (VAT 별도)</th><td class="num"><b>₩ ${won(supply)}</b></td></tr>
 <tr><th>총금액 (VAT 포함)</th><td colspan="3" class="num"><b>₩ ${won(total)}</b></td></tr></table>
 <p class="small">별첨 명세와 같이 견적합니다.</p>
 <h2>견적요약</h2>
 <table class="aq-sum aq-sum1"><thead><tr><th>NO</th><th>항목</th><th>기준</th><th>비율</th><th>금액</th></tr></thead><tbody>
 ${work.map((g,i)=>sumRow(i+1,g)).join('')}
 <tr class="aq-t"><td></td><td>기본공사비</td><td></td><td></td><td class="num">${won(direct)}</td></tr>
 ${sumRow(work.length+1,'공과잡비')}
 ${P.ind.map((o,i)=>`<tr><td></td><td>${esc(o.n)}</td><td>${esc(o.d)}</td><td class="num"><input class="aq-rate" data-r="${esc(o.n)}" value="${esc(rate(o))}" inputmode="decimal">%</td><td class="num">${won(indAmt[i])}</td></tr>`).join('')}
 <tr class="aq-t"><td></td><td>간접공사비</td><td></td><td></td><td class="num">${won(indirect)}</td></tr>
 <tr class="aq-t"><td></td><td>공급가액</td><td></td><td></td><td class="num">${won(supply)}</td></tr>
 <tr><td></td><td>부가세 (10%)</td><td></td><td></td><td class="num">${won(vat)}</td></tr>
 <tr><td></td><td>단위절사</td><td></td><td></td><td class="num">${won(cut)}</td></tr>
 <tr class="aq-t grand"><td></td><td>총금액</td><td></td><td></td><td class="num">${won(total)}</td></tr></tbody></table>
 ${P.terms.length?`<h2>견적조건/Terms</h2><p class="aq-txt">${P.terms.map(esc).join('<br>')}</p>`:''}
 ${P.rem.length?`<h2>비 고/Remark</h2><p class="aq-txt">${P.rem.map(esc).join('<br>')}</p>`:''}
 <div class="sign"><span>담당 : (인) &nbsp; 검 토 : (인)</span><span>대표이사 : (인)</span></div>
 <h2 class="aq-pb">상세 견적서</h2>
 <div class="scroll"><table class="items aq-items"><thead><tr><th>공정</th><th>항목</th><th>세부·기준</th><th>단위</th><th>수량</th><th>단가</th><th>금액</th><th>비고</th></tr></thead><tbody>
 ${L.map(x=>`<tr${x.src==='manual'?' class="aq-man"':''}><td>${esc(x.o.g)}</td><td>${esc(x.o.n)}</td><td>${esc(x.o.d)}</td><td>${esc(x.o.u)}</td><td class="num"><input class="aq-q" data-no="${esc(x.no)}" value="${qfmt(x.q)}" inputmode="decimal"></td><td class="num">${x.o.cRaw?won(x.o.p):'<span class="aq-warn">원가 없음</span>'}</td><td class="num">${won(amt(x))}</td><td>${esc(x.o.note)}<button type="button" class="del no-print" data-x="${esc(x.no)}" title="이 줄 빼기">×</button></td></tr>`).join('')||'<tr><td colspan="8">진단표에 숫자를 넣거나 아래에서 줄을 더해 주세요.</td></tr>'}
 </tbody></table></div>
 <div class="aq-add no-print"><input id="aqFind" list="aqList" placeholder="단가표에서 줄 찾기 (공정·항목·세부 글자)"><datalist id="aqList">${P.items.map(o=>`<option value="${esc(o.no+' '+o.g+' · '+o.n+' · '+o.d.slice(0,40))}">`).join('')}</datalist><input id="aqQty" placeholder="수량" inputmode="decimal"><button type="button" id="aqAdd">＋ 줄 더하기</button></div>
 <section class="aq-own no-print"><h3>대표님만 보는 칸 (인쇄·고객 링크에 안 나감)</h3>
  <table><tr><th>총 원가</th><td class="num">${won(costAll)}</td><th>공급가액</th><td class="num">${won(supply)}</td><th>총마진</th><td class="num"><b class="${margin>=.3?'aq-ok':'aq-bad'}">${(margin*100).toFixed(1)}%</b> ${supply?(margin>=.3?'수주 OK (30% 이상)':'검토 필요 (30% 미달)'):''}</td></tr></table>
  <table class="aq-sum"><thead><tr><th>공정</th><th>원가</th><th>견적</th><th>차익</th><th>마진율</th></tr></thead><tbody>${groups.filter(g=>gsum(g)).map(g=>{const a=gsum(g),c=gcost(g);return `<tr><td>${esc(g)}</td><td class="num">${won(c)}</td><td class="num">${won(a)}</td><td class="num">${won(a-c)}</td><td class="num">${a?((a-c)/a*100).toFixed(1)+'%':''}</td></tr>`}).join('')}</tbody></table>
  <ul class="aq-note">
   <li>공정마진 ${Math.round(P.margin*100)}% (단가표 '설정' 줄). 기우는 안: ${esc(st.plan||'미정')}.</li>
   ${miss.length?`<li class="aq-warn">진단표에 비어 있는 숫자: ${esc(miss.join(', '))} → 관련 줄은 수량이 안 들어갔습니다.</li>`:''}
   ${noCost.length?`<li class="aq-warn">원가가 비어 있는 줄 ${noCost.length}개: ${esc(noCost.slice(0,6).map(x=>x.o.g+' '+x.o.n).join(', '))}${noCost.length>6?' …':''}</li>`:''}
   ${(st.excl||[]).map(t=>`<li>빠진 줄: ${esc(t)}</li>`).join('')}
   <li>파란 줄은 대표님이 더한 줄이라 [다시 만들기]를 눌러도 남습니다.</li></ul></section>`;
 const save=()=>{saveA(st);draw(P,st)};
 document.querySelectorAll('.aq-q').forEach(el=>el.onchange=()=>{const l=st.lines[el.dataset.no];const q=num(el.value);if(q>0){l.q=q;l.src='manual'}else delete st.lines[el.dataset.no];save()});
 document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>{delete st.lines[b.dataset.x];save()});
 document.querySelectorAll('.aq-rate').forEach(el=>el.onchange=()=>{st.rates[el.dataset.r]=el.value.trim();save()});
 document.querySelectorAll('.aq-in').forEach(el=>el.oninput=()=>{st.info=st.info||{};st.info[el.dataset.i]=el.value;saveA(st)});
 $('aqAdd').onclick=()=>{const no=String($('aqFind').value).split(' ')[0];const q=num($('aqQty').value)||1;if(!P.by[no]){$('aqFind').focus();return}st.lines[no]={q,src:'manual'};save()}}

VIEWS.quote=view;
const css=document.createElement('style');css.textContent=`
.aq-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}.aq-go{background:#a65f22;color:#fff;border:0;border-radius:8px;padding:10px 14px;font-size:15px;font-weight:600;cursor:pointer}
.aq-sub{background:#fff;border:1px solid #b8afa3;border-radius:8px;padding:8px 12px;cursor:pointer;color:#2b2723}#aqMsg{color:#7a7066;font-size:13px}
.aq-sum td,.aq-sum th{font-size:12.5px}.aq-sum .aq-t td{font-weight:700;background:#f7f3ee}.aq-txt{font-size:11.5px;line-height:1.6;color:#2b2723}
.aq-items td{font-size:11.5px;vertical-align:top}.aq-items input.aq-q{width:56px;text-align:right}.aq-rate{width:44px;text-align:right}.aq-man td{background:#eef4fb}
.aq-warn{color:#b3261e}.aq-ok{color:#2f6fb0}.aq-bad{color:#b3261e}.aq-add{display:flex;gap:6px;margin:8px 0 14px;flex-wrap:wrap}.aq-add #aqFind{flex:1;min-width:220px}.aq-add #aqQty{width:70px}
.aq-own{border:2px dashed #a65f22;border-radius:10px;padding:10px 12px;margin-top:16px;background:#fffaf4}.aq-own h3{margin:0 0 6px;font-size:14px}.aq-note{font-size:12.5px;margin:8px 0 0;padding-left:18px}
@media print{.aq-pb{break-before:page}.aq-items input,.aq-rate,.aq-in{border:0;background:none;padding:0}}
@media screen and (max-width:600px){.aq-items{min-width:760px}.aq-sum1 td:nth-child(3),.aq-sum1 th:nth-child(3){display:none}.aq-own table{font-size:11px}}`;document.head.appendChild(css);
if((location.hash.slice(1)||'report')==='quote')route();
})();
