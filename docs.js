// 고객 자료 틀: 견적서 / 사전 설문지 / 현장 진단표 (고객 정보 자동 채움, 작성 내용은 이 기기에 임시 저장)
(()=>{'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cu={};try{cu=JSON.parse(sessionStorage.getItem('crm-doc-customer')||'{}')||{}}catch{}
const today=new Date(),ymd=d=>d.getFullYear()+'. '+String(d.getMonth()+1).padStart(2,'0')+'. '+String(d.getDate()).padStart(2,'0')+'.';
const later=n=>{const d=new Date(today);d.setDate(d.getDate()+n);return ymd(d)};
const BRAND=`<div class="brand"><b>AUCTIONTERIOR HOUSING</b>(주)옥션테리어하우징 · 대표 박정훈<br>010-9234-6906 · auctionterior@naver.com<br>auctionterior.co.kr</div>`;
const key=t=>'crm-doc:'+(cu.접수번호||'blank')+':'+t;
const commercial=/상가|카페|음식|사무/.test(cu.공간||'');
const inp=(k,v,ph='')=>`<input data-k="${k}" value="${esc(v)}" placeholder="${esc(ph)}">`;

/* ---------- 견적서 ---------- */
const PRESET_HOME=['가설·보양 (승강기·공용부 보양, 현장 정리)','철거 (기존 마감·설비 철거, 폐기물 반출)','설비 (급·배수 배관, 방수)','전기·조명 (배선, 콘센트·스위치, 조명기구)','목공 (천장·벽체, 몰딩, 문·문틀)','창호 (샷시 교체 또는 필름)','타일 (욕실·주방·현관)','욕실 (도기·수전·액세서리)','주방가구 (싱크대·상판·수납)','도장·필름','도배','바닥 (마루·장판·타일)','붙박이장·수납가구','입주 청소','현장 관리·운반비'];
const PRESET_SHOP=['가설·보양, 현장 정리','철거 및 원상복구 범위 정리','전기 (증설, 분전반, 조명)','설비 (급·배수, 주방 배관, 방수)','공조·급배기 (덕트, 환기)','소방 (감지기·스프링클러 이설 등)','목공 (벽체·천장, 카운터)','바닥','도장·필름·벽마감','타일','가구·집기 제작','간판·사인','유리·출입문','현장 관리·운반비'];
function quoteState(){const s=localStorage.getItem(key('quote'));if(s)try{return JSON.parse(s)}catch{}
 return {no:'AT-'+today.getFullYear()+String(today.getMonth()+1).padStart(2,'0')+String(today.getDate()).padStart(2,'0')+'-01',rows:(commercial?PRESET_SHOP:PRESET_HOME).map(n=>({n,spec:'',q:'1',u:'식',p:''})),vat:true,disc:''}}
function quote(){const st=quoteState();
 const won=n=>Math.round(n).toLocaleString('ko-KR');
 const draw=()=>{$('doc').innerHTML=`
 <div class="head"><h1>견 적 서</h1>${BRAND}</div>
 <table><tr><th>견적번호</th><td><input id="qno" value="${esc(st.no)}"></td><th>견적일</th><td>${ymd(today)}</td></tr>
 <tr><th>고객명</th><td>${inp('name',cu.성함?cu.성함+' 님':'','고객명')}</td><th>연락처</th><td>${inp('phone',cu.연락처)}</td></tr>
 <tr><th>공사 장소</th><td colspan="3">${inp('addr',cu.지역,'공사 주소')}</td></tr>
 <tr><th>공사 개요</th><td colspan="3">${inp('sum',[cu.공간,cu.평수&&cu.평수+'평',cu.시공범위].filter(Boolean).join(' · '),'예: 아파트 32평 전체 리모델링')}</td></tr>
 <tr><th>예정 공사기간</th><td>${inp('period','','예: 2027.02.01 ~ 03.10 (약 5주)')}</td><th>유효기간</th><td>${inp('valid',later(30)+'까지')}</td></tr></table>
 <h2>공정별 내역</h2>
 <div class="scroll"><table class="items"><colgroup><col style="width:30px"><col style="width:28%"><col><col style="width:52px"><col style="width:46px"><col style="width:110px"></colgroup><thead><tr><th>No</th><th>공정</th><th>내용·자재 사양</th><th>수량</th><th>단위</th><th>금액(원)</th></tr></thead><tbody>
 ${st.rows.map((r,i)=>`<tr data-i="${i}"><td>${i+1}<button class="del" title="삭제">×</button></td><td><input data-r="n" value="${esc(r.n)}"></td><td><input data-r="spec" value="${esc(r.spec)}" placeholder="브랜드·모델·범위"></td><td style="width:52px"><input data-r="q" class="num" value="${esc(r.q)}"></td><td style="width:46px"><input data-r="u" value="${esc(r.u)}"></td><td style="width:110px"><input data-r="p" class="num" inputmode="numeric" value="${esc(r.p)}" placeholder="0"></td></tr>`).join('')}
 </tbody></table></div><button class="addrow" id="addRow">＋ 공정 추가</button>
 <div class="total"><table><tr><td>공급가액</td><td class="num" id="sub"></td></tr><tr><td>할인</td><td class="num"><input id="disc" class="num" value="${esc(st.disc)}" placeholder="0"></td></tr><tr><td><label><input type="checkbox" id="vat" ${st.vat?'checked':''}> 부가세 10%</label></td><td class="num" id="vatAmt"></td></tr><tr class="grand"><td>합계</td><td class="num" id="grand"></td></tr></table></div>
 <h2>결제 조건</h2><table><tr><th>계약금</th><td>${inp('pay1','30%','30%')} 계약 시</td><th>중도금</th><td>${inp('pay2','40%')} 목공 완료 시</td><th>잔금</th><td>${inp('pay3','30%')} 공사 완료·검수 후</td></tr></table>
 <h2>포함·불포함 사항</h2><table><tr><th style="width:80px">포함</th><td><textarea data-k="inc">폐기물 처리, 현장 보양, 입주 청소, 하자보수 (마감 1년)</textarea></td></tr><tr><th>불포함</th><td><textarea data-k="exc">가전·조명기구 등 고객 구매 품목, 관리사무소 보증금·승강기 사용료, 도면에 없는 추가 공사</textarea></td></tr><tr><th>특이사항</th><td><textarea data-k="note" placeholder="현장 실측 후 변동 가능 항목, 자재 선택에 따른 금액 차이 등"></textarea></td></tr></table>
 <p class="small">· 본 견적은 현장 실측 및 자재 확정 전 기준이며, 최종 금액은 계약서에 따릅니다.<br>· 견적 내용 중 궁금하신 항목은 언제든 문의 주세요.</p>
 <div class="sign"><span>위와 같이 견적합니다.</span><span>(주)옥션테리어하우징 대표 박정훈 (인)</span></div>`;
  bind();calc()};
 const calc=()=>{const sub=st.rows.reduce((a,r)=>a+(Number(String(r.p).replace(/[^0-9.-]/g,''))||0),0);const disc=Number(String(st.disc).replace(/[^0-9.-]/g,''))||0;const base=sub-disc;const v=st.vat?base*0.1:0;$('sub').textContent=won(sub);$('vatAmt').textContent=st.vat?won(v):'별도';$('grand').textContent=won(base+v)+' 원';localStorage.setItem(key('quote'),JSON.stringify(st))};
 const bind=()=>{document.querySelectorAll('.items tbody tr').forEach(tr=>{const i=+tr.dataset.i;tr.querySelectorAll('[data-r]').forEach(el=>el.oninput=()=>{st.rows[i][el.dataset.r]=el.value;calc()});tr.querySelector('.del').onclick=()=>{st.rows.splice(i,1);draw()}});
  $('addRow').onclick=()=>{st.rows.push({n:'',spec:'',q:'1',u:'식',p:''});draw()};$('disc').oninput=e=>{st.disc=e.target.value;calc()};$('vat').onchange=e=>{st.vat=e.target.checked;calc()};$('qno').oninput=e=>{st.no=e.target.value;calc()};
  document.querySelectorAll('input.num[data-r="p"]').forEach(el=>el.addEventListener('blur',()=>{const n=Number(el.value.replace(/[^0-9]/g,''));if(n){el.value=n.toLocaleString('ko-KR');el.dispatchEvent(new Event('input'))}}))};
 draw();
}

/* ---------- 사전 설문지 ---------- */
const opts=(k,list,type='checkbox')=>`<div class="opts">${list.map(o=>`<label><input type="${type}" name="${k}" data-k="${k}:${esc(o)}"> ${esc(o)}</label>`).join('')}</div>`;
/* ---------- 공통: 연식·걱정·포트폴리오 ---------- */
const ta=(k,v,ph='',rows=2)=>`<textarea data-k="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(v)}</textarea>`;
const BAND=[
 {max:10,check:[['에어컨·붙박이 철거 후 원상복구 범위','철거하면 벽·천장 보수가 생겨 예상보다 비용이 붙을 수 있습니다'],['기존 마감 상태','상태가 좋으면 전체 교체 대신 부분 보수로 충분합니다']],skip:[['멀쩡한 욕실 전체 교체','줄눈·실리콘·수전 교체만으로 새것처럼 쓸 수 있는 경우가 많습니다'],['샷시 교체','10년 안쪽이면 대부분 교체가 필요 없습니다']]},
 {max:20,check:[['샷시 기밀·결로','바꿀지 말지에 따라 수백만 원이 갈립니다'],['욕실 방수층','철거 후 문제가 보이면 공사비와 기간이 함께 늘어납니다']],skip:[['상태 좋은 샷시 전체 교체','결로·외풍이 없으면 필름·손잡이 교체로 충분할 수 있습니다'],['방문 전체 교체','문틀이 멀쩡하면 필름으로 같은 효과를 낼 수 있습니다']]},
 {max:30,check:[['급수·배수 배관 노후','한 번 덮으면 다시 열기 어렵습니다. 이번에 같이 보는 게 좋습니다'],['단열·결로','외벽 쪽 방과 발코니는 철거 후 상태를 꼭 봐야 합니다'],['전기 용량·분전반','가전이 늘었다면 증설이 필요할 수 있습니다']],skip:[['장식 목공 (아트월·간접등 과다)','5년쯤 지나면 가장 먼저 낡아 보이는 부분입니다'],['고급 타일을 모든 곳에','눈에 많이 띄는 곳만 올리고 나머지는 기본으로 가도 차이가 크지 않습니다']]},
 {max:999,check:[['재건축·리모델링 일정','곧 진행된다면 큰 투자는 아끼는 게 맞습니다'],['난방 배관','오래된 배관은 바닥 공사 전에 꼭 확인해야 합니다'],['전기 배선 전체','부분 보수보다 전체 교체가 안전할 수 있습니다']],skip:[['고가 마감·대형 붙박이','재건축 가능성이 있으면 회수하기 어렵습니다']]}];
const AGENDA=[[/추가금/,'추가금이 생기는 조건부터 확정'],[/불편/,'가족 생활 기준 동선부터'],[/분위기|디자인/,'자재 실물·완성 이미지부터'],[/하자|연락/,'하자보수 기준과 연락 약속부터'],[/기준/,'견적 비교 기준표부터'],[/오픈|일정/,'오픈일 기준 공정부터'],[/허가|신고/,'영업신고·허가 요건부터']];
const agenda1=()=>{const w=cu.제일걱정||'';const m=AGENDA.find(([r])=>r.test(w));return m?m[1]:''};
const sigBlock=`<div class="sign"><span>(주)옥션테리어하우징 박정훈</span><span>${ymd(today)}</span></div>`;
let PROJECTS=null;
async function projects(){if(PROJECTS)return PROJECTS;try{PROJECTS=(await (await fetch('data/projects.json',{cache:'no-cache'})).json()).filter(p=>p.published!==false)}catch{PROJECTS=[]}return PROJECTS}
const cover=p=>{const ph=p.photos||[];const i=Number.isInteger(p.coverIndex)&&p.coverIndex<ph.length?p.coverIndex:0;return ph.length?encodeURI(ph[i]):''};
async function cases(){const list=await projects(),cat=commercial?'commercial':'residential';const pool=list.filter(p=>p.category===cat).concat(list.filter(p=>p.category!==cat));
 const slots=[['조건이 가장 비슷한 곳','이 사례를 고른 이유: 예) 같은 연식의 오래된 아파트를 고친 곳']];
 return `<h2>비슷한 조건의 저희 시공사례</h2><p class="small">전체 사례는 auctionterior.co.kr/portfolio 에서 보실 수 있습니다.</p><div class="cases one">${slots.map(([t,ph],i)=>`<div class="case keep"><select data-k="case${i}" class="case-sel no-print-border">${pool.map((p,j)=>`<option value="${esc(p.id)}"${j===i?' selected':''}>${esc(p.title)}${p.area?' · '+esc(p.area):''}</option>`).join('')}</select><img data-case="${i}" alt=""><b>${esc(t)}</b>${ta('caseWhy'+i,'',ph)}</div>`).join('')}</div>`}
function bindCases(){document.querySelectorAll('.case-sel').forEach(s=>{const upd=()=>{const p=(PROJECTS||[]).find(x=>x.id===s.value);const img=document.querySelector(`[data-case="${s.dataset.k.slice(4)}"]`);if(p&&img){img.src=cover(p);img.alt=p.title}};s.addEventListener('change',upd);setTimeout(upd,0)})}

/* ---------- AI 초안 (사전진단서 → 자료① 사전분석 + 자료② 예산 3안) · 규칙은 CLAUDE.md ---------- */
const ASK='〔확인 필요〕';
const aiParse=v=>{try{const o=typeof v==='string'?JSON.parse(v):v;return o&&o.v?o:null}catch{return null}};
let AI=aiParse(localStorage.getItem(key('aidraft')))||aiParse(cu.AI분석초안);
const stRead=t=>{try{return JSON.parse(localStorage.getItem(key(t))||'{}')}catch{return {}}};
const stWrite=(t,st)=>localStorage.setItem(key(t),JSON.stringify(st));
const AIT={report:1,budget:1};const tabNow=()=>location.hash.slice(1)||'report';
// 초안 → 자료① 칸
function aiApplyReport(d){const st={},b=d.basics||{};const num=(a,i)=>['①','②','③'][i]+' '+a;
 if(d.kind==='shop'){Object.assign(st,{area:b.size,front:b.front,prev:b.prev,wc:b.wc,loc:d.location,open:d.openDate})}
 else{Object.assign(st,{year:/^\d{4}$/.test(b.year)?b.year:'',hh:b.households,fl:b.floors,heat:b.heating,elev:b.elevator||'',py:b.size,pro:d.pros,con:d.cons});if(!/^\d{4}$/.test(b.year))st.yearAsk=ASK}
 st.keep=d.keep;(d.checks||[]).forEach((x,i)=>{st['c'+i+'n']=x.item;st['c'+i+'v']='→ '+(d.kind==='shop'?'':'예상 영향: ')+x.impact});
 (d.skips||[]).forEach((x,i)=>{st['s'+i+'n']=x.item;st['s'+i+'v']='→ 이유: '+x.reason});
 (d.agenda||[]).forEach((x,i)=>{st['ag'+(i+1)]=num(x,i)});
 st._ai={nc:(d.checks||[]).length,ns:(d.skips||[]).length,at:d.at};st._ok=false;stWrite('report',st)}
// 초안 → 자료② 칸 (금액은 비워 둠: 단가표 전까지 대표님이 채움)
function aiApplyBudget(d){const g=d.budget;if(!g)return;const st={_ai:{at:d.at},_ok:false};
 if(g.baseManwon)st.base=g.baseManwon;(g.priorities||[]).forEach((x,i)=>st['pri'+i]=x);
 (g.plans||[]).forEach((p,i)=>{st['p'+i+'in']=(p.include||[]).join('\n');st['p'+i+'out']=(p.exclude||[]).join('\n')||(i===2?'-':'')});
 (g.forks||[]).forEach((x,i)=>{st['g'+i+'n']=x.item;st['g'+i+'r']=x.decide});
 [['u','up'],['n','basic'],['d','down']].forEach(([k,f])=>(g[f]||[]).forEach((x,i)=>{st[k+i+'n']=x.item;st[k+i+'r']=(k==='n'?'':'→ 이유: ')+x.reason}));
 if(g.opinion)st.op=g.opinion;stWrite('budget',st)}
function aiApply(d){aiApplyReport(d);aiApplyBudget(d)}
// 앱에서 들어왔을 때 초안이 있고 아직 손대지 않았으면 자동으로 채움
if(AI&&!Object.keys(stRead('report')).length&&!Object.keys(stRead('budget')).length)aiApply(AI);
const aiRows=(def,n,k)=>{const st=stRead('report');const c=st._ai&&st._ai[k];return c?Array.from({length:c},(_,i)=>def[i]||['','']):def};
function aiMark(){document.querySelectorAll('#doc input,#doc textarea').forEach(el=>el.classList.toggle('ask',String(el.value).includes(ASK)))}
const askLeft=()=>[...document.querySelectorAll('#doc input,#doc textarea')].filter(el=>String(el.value).includes(ASK)).length;
const emptyAmounts=()=>['p0','p1','p2'].filter(k=>!String(stRead('budget')[k]||($(k)&&$(k).value)||'').trim()).length;
function aiBox(){const box=$('ai');if(!box)return;const t=tabNow();if(!AIT[t]){box.innerHTML='';return}const st=stRead(t);
 if(!st._ai){box.innerHTML=`<div class="aibox"><b>🤖 AI 초안</b> 사전진단서 답을 바탕으로 자료①·②의 초안을 AI가 먼저 써 드립니다. 숫자·사실은 지어내지 않고, 모르는 칸은 ${ASK}로 남깁니다. 금액은 대표님이 채웁니다.<div class="aibtn"><button id="aiMake">${AI?'AI 초안 채우기':'AI 초안 만들기'}</button>${AI?'<button id="aiNew" class="sub">새로 만들기</button>':''}</div><p class="small" id="aiMsg"></p></div>`;
  $('aiMake').onclick=()=>AI?(aiApply(AI),route()):aiMake();if($('aiNew'))$('aiNew').onclick=aiMake;return}
 const left=askLeft(),amt=t==='budget'?emptyAmounts():0;
 box.innerHTML=`<div class="aibox"><b>🤖 AI가 쓴 초안입니다.</b> 고객에게 보내기 전에 꼭 읽고 고쳐 주세요. 노란 칸 = ${ASK} <b id="askN">${left}곳</b> 남음.${t==='budget'?` <b style="color:#a65f22">금액 칸은 비어 있습니다${amt?' ('+amt+'곳)':''}. 직접 채워 주세요.</b>`:''}
 ${t==='report'&&AI&&AI.ownerNotes&&AI.ownerNotes.length?`<div class="notes"><b>대표님만 보는 메모 · 미팅 전에 알아볼 것</b><ul>${AI.ownerNotes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
 <label class="okchk"><input type="checkbox" id="aiOk" ${st._ok?'checked':''}> 내용을 다 읽고 고쳤습니다 (체크해야 인쇄·고객 링크가 됩니다)</label>
 <div class="aibtn"><button id="aiNew" class="sub">AI 초안 다시 만들기</button><button id="aiClear" class="sub">초안 지우고 빈 양식으로</button></div><p class="small" id="aiMsg"></p></div>`;
 $('aiOk').onchange=e=>{const s2=stRead(t);s2._ok=e.target.checked;stWrite(t,s2)};
 $('aiNew').onclick=()=>{if(confirm('자료①·②에 고친 내용이 지워지고 AI가 새로 씁니다. 할까요?'))aiMake()};
 $('aiClear').onclick=()=>{if(confirm('이 자료의 AI 초안과 고친 내용을 지우고 빈 양식으로 돌아갈까요?')){localStorage.removeItem(key(t));route()}}}
async function aiMake(){const m=$('aiMsg');document.querySelectorAll('.aibtn button').forEach(b=>b.disabled=true);if(m)m.textContent='AI가 쓰는 중입니다… 1분쯤 걸립니다.';
 try{const r=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({customer:cu})});const d=await r.json().catch(()=>({}));
  if(!r.ok||!d.ok)throw Error(d.error||('오류 '+r.status));AI=d.draft;localStorage.setItem(key('aidraft'),JSON.stringify(AI));aiApply(AI);route()}
 catch(e){if(m)m.textContent='⚠️ '+e.message;document.querySelectorAll('.aibtn button').forEach(b=>b.disabled=false)}}
// 인쇄·링크 전 확인: AI 초안이면 체크 + 〔확인 필요〕 0곳 (+ 예산은 금액 채움)
function printGuard(){const t=tabNow();if(!AIT[t])return '';const st=stRead(t);if(!st._ai)return '';
 const left=askLeft();if(left)return `${ASK} 칸이 ${left}곳 남아 있습니다. 노란 칸을 채우거나 지운 뒤 해 주세요.`;
 if(t==='budget'&&emptyAmounts())return '세 안의 금액 칸을 채워 주세요.';
 if(!st._ok)return 'AI 초안입니다. 편집 화면 위쪽의 "내용을 다 읽고 고쳤습니다"를 체크해 주세요.';return ''}

/* ---------- 자료① 현장 사전분석 ---------- */
async function report(){const nm=cu['단지·현장명']||[cu.지역,cu.평수&&cu.평수+'평'].filter(Boolean).join(' ')||'〔현장명〕';
 if(!commercial){
 $('doc').innerHTML=`<div class="head"><h1 style="letter-spacing:.05em">${esc(nm)} 사전분석</h1>${BRAND}</div>
 <p class="small">${esc(cu.성함?cu.성함+' 님':'')} 미팅 전에 보내드리는 자료입니다. 보내주신 사전진단서와 상담 내용을 바탕으로 정리했고, 실측 후 달라질 수 있습니다.</p>
 <h2>1. 기본 정보</h2><table><tr><th>준공</th><td><input data-k="year" id="yr" placeholder="예: 2004" inputmode="numeric">년 <input data-k="yearAsk" class="ask0" style="width:90px" placeholder=""> <span id="age"></span></td><th>세대수</th><td>${inp('hh','','')}</td></tr><tr><th>층수</th><td>${inp('fl','')}</td><th>난방</th><td>${inp('heat','','예: 개별 가스')}</td></tr><tr><th>엘리베이터</th><td>${inp('elev','','예: 있음 · 14대')}</td><th>평형</th><td>${inp('py',cu.평수?cu.평수+'평':'','예: 34평 / 전용 84㎡')}</td></tr></table>
 <h2>2. 이 집의 특징</h2><table><tr><th style="width:90px">좋은 점</th><td>${ta('pro','','예: 맞통풍 구조, 주방이 넓은 편')}</td></tr><tr><th>제약</th><td>${ta('con','','예: 내력벽이 많아 구조 변경이 어려움')}</td></tr></table>
 <h2>3. 살리면 좋은 부분</h2><table><tr><td>${ta('keep','','① \n② \n→ 이유: ',3)}</td></tr></table>
 <h2>4. 공사 전에 꼭 확인할 부분 ★</h2><table id="chk"></table>
 <label class="small no-print"><input type="checkbox" data-k="exp" id="exp"> 이 단지·같은 연식 시공 경험이 있음 (있을 때만 건수를 적습니다. 없으면 체크하지 마세요)</label>
 <h2>5. 이 연식에서 안 하셔도 되는 공사 ★</h2><table id="skp"></table>
 ${await cases()}
 <h2>미팅에서 함께 정할 것</h2><table><tr><td>${ta('ag1',agenda1()?'① '+agenda1():'① ','')}</td></tr><tr><td>${ta('ag2','② ','예: 주방 배치 A안·B안')}</td></tr><tr><td>${ta('ag3','③ ','예: 확장 여부')}</td></tr></table>${sigBlock}`;
 const band=reset=>{if(reset===true){try{const st=JSON.parse(localStorage.getItem(key('report'))||'{}');Object.keys(st).forEach(k=>{if(/^[cs]\d/.test(k))delete st[k]});delete st._ai;delete st.yearAsk;localStorage.setItem(key('report'),JSON.stringify(st))}catch{}}const y=+($('yr').value||0),a=y>1900?today.getFullYear()-y:null;$('age').textContent=a!==null?'(올해 '+a+'년차)':'';const b=BAND.find(x=>a!==null&&a<=x.max)||BAND[1];
  const exp=$('exp').checked;
  $('chk').innerHTML=aiRows(b.check,0,'nc').map((r,i)=>`<tr class="keep"><th style="width:28%">${inp('c'+i+'n',r[0])}</th><td>${ta('c'+i+'v','→ 예상 영향: '+r[1])}${exp?`<div class="small">${inp('c'+i+'x','저희 시공 〔 〕건 중 〔 〕건에서 확인됨')}</div>`:''}</td></tr>`).join('');
  $('skp').innerHTML=aiRows(b.skip,0,'ns').map((r,i)=>`<tr class="keep"><th style="width:28%">${inp('s'+i+'n',r[0])}</th><td>${ta('s'+i+'v','→ 이유: '+r[1])}</td></tr>`).join('');persist('report');aiMark();aiBox()};
 persist('report');$('yr').addEventListener('change',()=>band(true));$('exp').addEventListener('change',()=>band(false));band();bindCases();
 }else{
 $('doc').innerHTML=`<div class="head"><h1 style="letter-spacing:.05em">${esc(nm)} 사전분석</h1>${BRAND}</div>
 <p class="small">${esc(cu.성함?cu.성함+' 님':'')} 미팅 전에 보내드리는 자료입니다. 실측과 건물 확인 후 달라질 수 있습니다.</p>
 <h2>1. 점포 기본 조건</h2><table><tr><th>면적·층</th><td>${inp('area',cu.평수?cu.평수+'평':'')}</td><th>전면 폭</th><td>${inp('front','')}</td></tr><tr><th>이전 업종</th><td>${inp('prev','')}</td><th>화장실</th><td>${inp('wc','','내부 / 공용')}</td></tr></table>
 <h2>2. 상권·입지</h2><table><tr><td>${ta('loc','','손님 동선 방향, 주 손님층, 주변 경쟁 매장')}</td></tr></table>
 <h2>3. 살릴 수 있는 것</h2><table><tr><td>${ta('keep','① 기존 〔급배수 / 전기 용량 / 덕트〕 활용 가능 여부\n② 〔전면 노출이 넓어 간판 효과가 큼〕','',3)}</td></tr></table>
 <h2>4. 계약 전에 꼭 확인할 부분 ★</h2><table>${aiRows([['급배기·덕트','건물 규약과 옥상 배기 가능 여부에 따라 착공이 2~3주 늦어질 수 있습니다'],['영업신고 요건','업종별 요건을 못 맞추면 구조를 다시 바꿔야 합니다'],['전기 용량','장비가 많으면 증설 승인까지 시간이 걸립니다'],['소방','칸막이·천장 공사에 따라 감지기·스프링클러 이설이 필요할 수 있습니다']],0,'nc').map((r,i)=>`<tr class="keep"><th style="width:28%">${inp('c'+i+'n',r[0])}</th><td>${ta('c'+i+'v','→ '+r[1])}</td></tr>`).join('')}</table>
 <h2>5. 안 하셔도 되는 공사</h2><table>${aiRows([['직원 공간 고급 마감','손님이 보지 않는 곳입니다'],['천장 전면 마감','노출 천장이 업종에 더 맞고 비용도 낮습니다']],0,'ns').map((r,i)=>`<tr class="keep"><th style="width:28%">${inp('s'+i+'n',r[0])}</th><td>${ta('s'+i+'v','→ '+r[1])}</td></tr>`).join('')}</table>
 <h2>6. 오픈일에서 거꾸로 계산 ★</h2><table class="keep"><tr><th>목표 오픈일</th><td><input type="date" data-k="open" id="open"></td></tr><tr><th>시운전·점검</th><td><input data-k="d1" id="d1" value="5" class="num" style="width:50px">일</td></tr><tr><th>공사</th><td><input data-k="d2" id="d2" value="30" class="num" style="width:50px">일</td></tr><tr><th>허가·자재 발주</th><td><input data-k="d3" id="d3" value="14" class="num" style="width:50px">일</td></tr><tr><th>계약 후 준비</th><td><input data-k="d4" id="d4" value="7" class="num" style="width:50px">일</td></tr><tr class="grand"><th>착공 마감일</th><td id="startBy">-</td></tr><tr class="grand"><th>계약 마감일</th><td id="signBy">-</td></tr></table>
 ${await cases()}
 <h2>미팅에서 함께 정할 것</h2><table><tr><td>${ta('ag1','① 오픈일 기준 공정 확정')}</td></tr><tr><td>${ta('ag2','② 간판·바에 쓸 예산')}</td></tr><tr><td>${ta('ag3','③ 기존 설비를 얼마나 살릴지')}</td></tr></table>${sigBlock}`;
 persist('report');bindCases();
 const calc=()=>{const o=$('open').value;if(!o){$('startBy').textContent='-';$('signBy').textContent='-';return}const d=new Date(o+'T00:00:00');const sub=n=>{d.setDate(d.getDate()-(+n||0));return ymd(d)};sub($('d1').value);const s=sub($('d2').value);const c=sub($('d3').value);sub($('d4').value);$('startBy').textContent=s;$('signBy').textContent=ymd(d)+' (발주 시작 '+c+')'};
 ['open','d1','d2','d3','d4'].forEach(i=>$(i).addEventListener('input',calc));calc();aiMark();aiBox();}
}

/* ---------- 자료② 예산 제안서 ---------- */
async function budget(){const nm=cu['단지·현장명']||[cu.지역,cu.평수&&cu.평수+'평'].filter(Boolean).join(' ')||'〔현장명〕';
 const base=Number(String(cu.예산메모||'').match(/(\d[\d,]*)\s*천/)?.[1]?.replace(/,/g,''))*1000||'';
 const pri=String(cu.중요한곳||'').split(/[\/,→>]/).map(s=>s.trim()).filter(Boolean);
 const row=(p,i,a,b,c)=>`<tr class="keep"><td>${inp(p+i+'n',a,'항목')}</td><td style="width:110px">${inp(p+i+'m','', '만원')}</td><td>${ta(p+i+'r',b,c)}</td></tr>`;
 $('doc').innerHTML=`<div class="head"><h1 style="letter-spacing:.05em">${esc(cu.성함?cu.성함+' 님 ':'')}예산 제안서</h1>${BRAND}</div>
 <p class="small">${esc(nm)} · 정밀 견적이 아니라 "돈을 어떤 원칙으로 쓸지"를 보여드리는 자료입니다. 실측 전 추정이며, 정확한 금액은 현장 확인 후 정해집니다.</p>
 <table><tr><th>기준 예산</th><td><input data-k="base" id="base" class="num" value="${esc(base)}" placeholder="예: 5000" style="width:100px"> 만원 (가구·가전 제외)</td></tr></table>
 <h2>1. 세 가지 안</h2><table class="plans"><thead><tr><th></th><th>A안 · 필수형<div class="small">꼭 해야 하는 공사만</div></th><th>B안 · 추천형 ★<div class="small">저희가 권하는 범위</div></th><th>C안 · 완성형<div class="small">원하시는 걸 다 넣은 안</div></th></tr></thead><tbody>
 <tr><th>금액(만원)</th>${[0,1,2].map(i=>`<td><input data-k="p${i}" id="p${i}" class="num"></td>`).join('')}</tr>
 <tr><th>담는 것</th>${[0,1,2].map(i=>`<td>${ta('p'+i+'in','',i===0?'필수 공정 중심':i===1?'+ 1순위 공간 강화':'+ 원하시던 추가 공사',4)}</td>`).join('')}</tr>
 <tr><th>빼는 것</th>${[0,1,2].map(i=>`<td>${ta('p'+i+'out','',i===2?'-':'',3)}</td>`).join('')}</tr></tbody></table>
 <h2>2. 금액이 크게 달라지는 부분 ★</h2><table><thead><tr><th>항목</th><th>차이(만원)</th><th>이렇게 판단하세요</th></tr></thead>${row('g',0,commercial?'급배기 신규 vs 기존 활용':'샷시 전체 교체 vs 유지','','상태 확인 후 결정')}${row('g',1,commercial?'간판 규모':'욕실 타일 등급','','')}</table>
 <h2>3. 이 예산을 이렇게 나눠 쓰시길 제안합니다</h2>
 <p class="small">말씀하신 우선순위: ${[0,1,2].map(i=>`${i+1}순위 <input data-k="pri${i}" value="${esc(pri[i]||'')}" style="width:90px;border-bottom:1px solid #bdb5aa">`).join(' ')}</p>
 <table><thead><tr><th colspan="3">힘을 줄 곳 ★</th></tr></thead>${row('u',0,pri[0]||'','→ 이유: ')}${row('u',1,pri[1]||'','→ 이유: ')}</table>
 <table><thead><tr><th colspan="3">기본으로 갈 곳</th></tr></thead>${row('n',0,commercial?'바닥·벽':'도배·바닥','')}${row('n',1,'','')}</table>
 <table><thead><tr><th colspan="3">힘을 뺄 곳 ★ (아끼는 금액)</th></tr></thead>${row('d',0,cu.안해도되는것||(commercial?'직원 공간 마감':'거실 장식 목공'),'→ 이유: ')}${row('d',1,commercial?'천장 전면 마감':'욕실 고급 마감','→ 이유: ')}</table>
 <h2>4. 제 의견</h2><table><tr><td>${ta('op','','예: 샷시는 이번에 안 하셔도 됩니다. 결로·외풍이 없다면 그 비용을 주방과 수납에 쓰시는 게 만족도가 훨씬 높습니다.',3)}</td></tr></table>
 <h2>5. 이 금액에 들어가지 않은 것</h2><table><tr><td>${ta('ex',commercial?'집기·장비, 간판 인허가 비용, 건물 관리비·보증금, 철거 후 발견되는 숨은 하자':'가구·가전, 이사, 관리사무소 보증금·승강기 사용료, 철거 후 발견되는 숨은 하자')}</td></tr></table>
 ${await cases()}${sigBlock}`;
 persist('budget');bindCases();aiMark();aiBox();
 const b=$('base');const fillPlans=()=>{const v=+b.value;if(!v)return;[[0,.85],[1,1],[2,1.2]].forEach(([i,r])=>{const el=$('p'+i);if(!el.dataset.touched)el.value=Math.round(v*r/100)*100})};
 ['p0','p1','p2'].forEach(i=>$(i).addEventListener('input',()=>$(i).dataset.touched=1));b.addEventListener('input',fillPlans);if(!$('p1').value&&!stRead('budget')._ai)fillPlans();
}

/* ---------- 현장 진단표 ---------- */
function check(){
 try{const sv=cu.현장진단표?JSON.parse(cu.현장진단표):null,lo=stRead('check');if(sv&&(!Object.keys(lo).length||String(sv._at||'')>String(lo._at||'')))stWrite('check',sv)}catch{}
 const rows=commercial?[['전기','인입 용량·분전반'],['설비·배수','급수·배수 위치'],['공조·환기','급배기·덕트'],['소방','감지기·스프링클러'],['바닥','레벨·균열'],['벽·천장','구조벽·천장고'],['원상복구','임대인 요구 범위'],['반입 동선','승강기·주차·작업 시간']]
 :[['창호','샷시·결로·외풍'],['바닥','들뜸·레벨·기존 마감'],['벽·천장','균열·구조벽·누수 흔적'],['욕실','방수·타일 들뜸·누수 이력'],['주방','배관·가스·환기'],['배관','수압·배수 속도'],['전기','분전반·콘센트·접지'],['결로·곰팡이','발코니·외벽·붙박이장 뒤']];
 const chips=(k,list,type='radio')=>`<div class="mt-chips">${list.map(([v,l])=>`<label class="mt-chip"><input type="${type}" name="${k}" data-k="${k}:${esc(v)}"><span>${l}</span></label>`).join('')}</div>`;
 $('doc').innerHTML=`<div class="mt">
 <div class="mt-top"><span class="mt-tag">현장에서 체크 · 고객 확인용</span><h1>현장 진단표</h1><span class="mt-saved no-print" id="chkSaved">${cu.접수번호?'적으면 앱에 자동 저장됩니다':'고객관리에서 고객을 고르고 들어오면 앱에 저장됩니다'}</span><p>${esc(cu.성함||'고객')} 님 · ${esc([cu['단지·현장명']||cu.지역,cu.평수&&String(cu.평수).replace(/평$/,'')+'평'].filter(Boolean).join(' · ')||'현장')} · ${ymd(today)}</p></div>
 <section class="mt-card"><h2>공간별 상태</h2>
  ${rows.map(([n,h],i)=>`<div class="mt-h"><div class="mt-hn"><b>${esc(n)}</b><small>${esc(h)}</small></div>${chips('r'+i,[['양호','양호'],['보수','보수'],['교체','교체']])}${inp('m'+i,'','메모')}</div>`).join('')}</section>
 ${nums()}
 <section class="mt-card"><h2>챙길 것</h2>${chips('done',[['실측','📏 실측'],['사진','📷 사진'],['분전반','⚡ 분전반·계량기'],['규정','📋 관리 규정']],'checkbox')}
  ${inp('rule','','관리 규정: 공사 시간, 승강기 보양, 동의서')}</section>
 <section class="mt-card"><h2>종합</h2><div class="mt-two"><label class="mt-f"><span>꼭 해야 할 공사</span>${ta('must','','',2)}</label><label class="mt-f"><span>주의할 것</span>${ta('risk','','',2)}</label></div>
  <label class="mt-f"><span>예상 공사기간</span>${inp('days','','예: 약 5주')}</label></section>
 <p class="small">· 육안·간이 점검 결과입니다. 철거 후 숨은 하자가 나오면 고객님과 협의 후 진행합니다.</p>
 <div class="sign"><span>진단자: (주)옥션테리어하우징 박정훈</span><span>고객 확인: ____________ (서명)</span></div></div>`;
 persist('check');repAll();drawInit();
 if(!$('doc').dataset.chkBound){$('doc').dataset.chkBound=1;['input','change'].forEach(e=>$('doc').addEventListener(e,()=>{if(curT()==='check')docSync('check')}))}}
// 진단표를 앱(구글 시트 '현장진단표' 칸)에 저장: 고친 뒤 4초 지나면 자동
let chkT=null;
function docSync(t,now){clearTimeout(chkT);if(!cu.접수번호)return;const go=async()=>{const m=$('chkSaved');const st=stRead(t);st._at=new Date().toISOString();stWrite(t,st);const send={};Object.keys(st).forEach(k=>{if(!/^draw/.test(k))send[k]=st[k]});
 try{const d=await (await fetch('/api/meet',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:cu.접수번호,doc:t,data:send})})).json();if(m)m.textContent=d.ok?'☁ 앱에 저장됨 '+new Date().toTimeString().slice(0,5):'⚠️ 앱 저장 실패 (이 기기에는 저장됨)'}catch{if(m)m.textContent='⚠️ 인터넷 연결 확인 (이 기기에는 저장됨)'}};if(now)go();else chkT=setTimeout(go,4000)}

/* ---------- 실측 도면: S펜으로 그리기 · 사진 위에 그리기 · 드라이브 저장 ---------- */
const DW={page:0,pages:null,tool:'pen',color:'#2b2723',size:3,pen:false,cur:null};
const dKey=()=>key('check')+':draw';
function dLoad(){if(DW.pages)return;try{DW.pages=JSON.parse(localStorage.getItem(dKey())||'null')}catch{}if(!DW.pages||!DW.pages.length)DW.pages=[{s:[],bg:''}]}
function dSave(){try{localStorage.setItem(dKey(),JSON.stringify(DW.pages))}catch(e){const m=$('drawMsg');if(m)m.textContent='⚠️ 기기 저장 공간이 부족합니다. [드라이브에 저장]을 눌러 주세요.'}}
function drawInit(){const box=$('drawBox');if(!box)return;DW.pages=null;dLoad();
 const tb=(id,l,on)=>`<button type="button" class="mt-tb${on?' on':''}" data-dt="${id}">${l}</button>`;
 box.innerHTML=`<div class="mt-dtabs no-print">${DW.pages.map((_,i)=>`<button type="button" class="mt-tb${i===DW.page?' on':''}" data-dp="${i}">도면 ${i+1}</button>`).join('')}${DW.pages.length<6?'<button type="button" class="mt-tb" data-dt="add">＋ 도면 추가</button>':''}</div>
 <div class="mt-dbar no-print">${tb('pen','✏️ 펜',DW.tool==='pen'&&DW.color==='#2b2723')}${tb('red','🔴 빨강',DW.tool==='pen'&&DW.color==='#b3261e')}${tb('thick',DW.size>3?'굵게 ✓':'굵게',false)}${tb('erase','⌫ 지우개',DW.tool==='erase')}${tb('undo','↶ 되돌리기')}${tb('clear','전체 지우기')}<label class="mt-tb">📷 사진 위에 그리기<input type="file" accept="image/*" capture="environment" id="drawPhoto" hidden></label></div>
 <canvas id="drawCv" width="1600" height="1130" class="mt-cv"></canvas>
 <div class="mt-dfoot no-print"><button type="button" class="mt-recbtn" id="drawUp" style="background:#2b2723">☁ 도면 드라이브에 저장</button><span class="mt-recmsg" id="drawMsg">${esc(dLinks())}</span></div>`;
 const cv=$('drawCv');dPaint();
 box.querySelectorAll('[data-dp]').forEach(b=>b.onclick=()=>{DW.page=+b.dataset.dp;drawInit()});
 box.querySelectorAll('[data-dt]').forEach(b=>b.onclick=()=>{const t=b.dataset.dt,pg=DW.pages[DW.page];
  if(t==='pen'){DW.tool='pen';DW.color='#2b2723'}else if(t==='red'){DW.tool='pen';DW.color='#b3261e'}else if(t==='thick')DW.size=DW.size>3?3:7;else if(t==='erase')DW.tool='erase';
  else if(t==='undo'){pg.s.pop();dSave()}else if(t==='clear'){if(!pg.s.length&&!pg.bg)return;if(!confirmClear(b))return;pg.s=[];pg.bg='';dSave()}else if(t==='add'){DW.pages.push({s:[],bg:''});DW.page=DW.pages.length-1;dSave()}
  drawInit()});
 $('drawPhoto').onchange=e=>{const f=e.target.files[0];if(!f)return;const img=new Image();img.onload=()=>{const c=document.createElement('canvas'),r=Math.min(1,1600/img.width,1130/img.height);c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);c.getContext('2d').drawImage(img,0,0,c.width,c.height);DW.pages[DW.page].bg=c.toDataURL('image/jpeg',.72);dSave();drawInit()};img.src=URL.createObjectURL(f)};
 const pt=e=>{const r=cv.getBoundingClientRect();return [Math.round((e.clientX-r.left)*1600/r.width),Math.round((e.clientY-r.top)*1130/r.height)]};
 cv.onpointerdown=e=>{if(e.pointerType==='pen')DW.pen=true;if(DW.pen&&e.pointerType==='touch')return;cv.setPointerCapture(e.pointerId);DW.cur={c:DW.tool==='erase'?'':DW.color,w:DW.tool==='erase'?28:DW.size,p:[pt(e)]};DW.pages[DW.page].s.push(DW.cur)};
 cv.onpointermove=e=>{if(!DW.cur)return;(e.getCoalescedEvents?e.getCoalescedEvents():[e]).forEach(x=>DW.cur.p.push(pt(x)));dPaint()};
 cv.onpointerup=cv.onpointercancel=()=>{if(!DW.cur)return;DW.cur=null;dSave();dPaint();docSync('check')};
 $('drawUp').onclick=dUpload}
function confirmClear(b){if(b.dataset.sure){return true}b.dataset.sure=1;b.textContent='한 번 더 누르면 지워집니다';setTimeout(()=>{delete b.dataset.sure;b.textContent='전체 지우기'},3000);return false}
function dLinks(){const v=String(cu.실측도면||'');const n=(v.match(/drive\.google\.com/g)||[]).length;return n?`드라이브에 저장된 도면 ${n}장이 있습니다.`:'다 그리면 [드라이브에 저장]을 눌러 주세요. 그리기 전까지 이 기기에 자동 저장됩니다.'}
function dPaint(){const cv=$('drawCv');if(!cv)return;const g=cv.getContext('2d'),pg=DW.pages[DW.page];
 // 선은 따로 그린 뒤 얹음: 지우개가 바탕(모눈·사진)을 지우지 않도록
 const top=document.createElement('canvas');top.width=1600;top.height=1130;const t=top.getContext('2d');t.lineCap=t.lineJoin='round';
 pg.s.forEach(st=>{t.globalCompositeOperation=st.c?'source-over':'destination-out';t.strokeStyle=st.c||'#000';t.lineWidth=st.w;t.beginPath();st.p.forEach(([x,y],i)=>i?t.lineTo(x,y):t.moveTo(x,y));if(st.p.length===1)t.lineTo(st.p[0][0]+.1,st.p[0][1]);t.stroke()});
 const fin=()=>g.drawImage(top,0,0);g.fillStyle='#fff';g.fillRect(0,0,1600,1130);
 if(pg.bg){if(DW.img&&DW.img.src===pg.bg&&DW.img.complete){g.drawImage(DW.img,0,0);fin()}else{const im=new Image();DW.img=im;im.onload=()=>{g.fillStyle='#fff';g.fillRect(0,0,1600,1130);g.drawImage(im,0,0);fin()};im.src=pg.bg}}
 else{g.strokeStyle='#eee6dc';g.lineWidth=1;g.beginPath();for(let x=0;x<=1600;x+=50){g.moveTo(x,0);g.lineTo(x,1130)}for(let y=0;y<=1130;y+=50){g.moveTo(0,y);g.lineTo(1600,y)}g.stroke();fin()}}
async function dUpload(){const m=$('drawMsg'),b=$('drawUp');if(!cu.접수번호){m.textContent='고객관리에서 고객을 고르고 들어와야 저장됩니다.';return}b.disabled=true;
 try{const tk=await (await fetch('/api/rec',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:cu.접수번호})})).json();if(!tk.ok)throw Error(tk.error||'로그인 필요');
  const urls=[];for(let i=0;i<DW.pages.length;i++){const pg=DW.pages[i];if(!pg.s.length&&!pg.bg)continue;m.textContent=`⏳ 도면 ${i+1} 저장 중…`;
   const keep=DW.page;DW.page=i;dPaint();await new Promise(r=>setTimeout(r,pg.bg?400:50));const b64=$('drawCv').toDataURL(pg.bg?'image/jpeg':'image/png',.85).split(',')[1];DW.page=keep;
   const d=await (await fetch(tk.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'drawSave',ticket:tk.ticket,page:i+1,mime:pg.bg?'image/jpeg':'image/png',b64}),redirect:'follow'})).json();if(!d.ok)throw Error(d.error||'저장 실패');urls.push(d.url)}
  dPaint();m.innerHTML=urls.length?`✅ 도면 ${urls.length}장 저장했습니다. `+urls.map((u,i)=>`<a href="${esc(u)}" target="_blank" rel="noopener">도면 ${i+1} ↗</a>`).join(' '):'그린 도면이 없습니다.'}
 catch(e){m.textContent='⚠️ 저장하지 못했습니다: '+e.message+' (도면은 이 기기에 남아 있습니다)'}b.disabled=false}

/* 진단표 숫자 칸 (견적 수량의 바탕) · 개수만큼 사이즈 줄이 생김 */
const nIn=(k,lab,u,ph='')=>`<label class="mt-f mt-n"><span>${esc(lab)}</span><span class="mt-u"><input data-k="${k}" inputmode="decimal" placeholder="${esc(ph)}"><em>${esc(u)}</em></span></label>`;
const REP={
 bath:{n:'nBath',max:8,ks:['bw','bd','bwp','bwa'],lab:'욕실',row:i=>`<b>욕실 ${i+1}</b><span class="mt-sz"><input data-k="bw${i}" inputmode="numeric" placeholder="가로"><i>×</i><input data-k="bd${i}" inputmode="numeric" placeholder="세로"><em>mm</em></span>
  <div class="mt-chips">${[['바닥','방수 바닥만'],['벽일부','바닥+벽 1.2m'],['벽전체','바닥+벽 전체'],['없음','방수 안 함']].map(([v,l])=>`<label class="mt-chip"><input type="radio" name="bwp${i}" data-k="bwp${i}:${v}"><span>${l}</span></label>`).join('')}</div>
  <span class="mt-sz"><input data-k="bwa${i}" inputmode="decimal" placeholder="방수 면적"><em>㎡</em></span>`},
 door:{n:'nDoor',max:30,ks:['dl','dw','dh','dt'],lab:'문',row:i=>`<b>문 ${i+1}</b><input data-k="dl${i}" placeholder="위치 (예: 안방)"><span class="mt-sz"><input data-k="dw${i}" inputmode="numeric" placeholder="폭"><i>×</i><input data-k="dh${i}" inputmode="numeric" placeholder="높이"><em>mm</em></span>
  <div class="mt-chips">${[['유지','유지'],['필름','필름'],['교체','교체']].map(([v,l])=>`<label class="mt-chip"><input type="radio" name="dt${i}" data-k="dt${i}:${v}"><span>${l}</span></label>`).join('')}</div>`},
 fur:{n:'nFur',max:30,ks:['fl','fw','fh','fd','ft'],lab:'가구',row:i=>`<b>가구 ${i+1}</b><input data-k="fl${i}" placeholder="이름·위치 (예: 안방 붙박이장)"><span class="mt-sz"><input data-k="fw${i}" inputmode="numeric" placeholder="가로"><i>×</i><input data-k="fh${i}" inputmode="numeric" placeholder="높이"><i>×</i><input data-k="fd${i}" inputmode="numeric" placeholder="깊이"><em>mm</em></span>
  <div class="mt-chips">${[['유지','유지'],['철거','철거'],['새로','새로 짜기']].map(([v,l])=>`<label class="mt-chip"><input type="radio" name="ft${i}" data-k="ft${i}:${v}"><span>${l}</span></label>`).join('')}</div>`},
 win:{n:'nWin',max:30,ks:['wl','ww','wh','wt'],lab:'창',row:i=>`<b>창 ${i+1}</b><input data-k="wl${i}" placeholder="위치 (예: 거실 앞)"><span class="mt-sz"><input data-k="ww${i}" inputmode="numeric" placeholder="가로"><i>×</i><input data-k="wh${i}" inputmode="numeric" placeholder="세로"><em>mm</em></span>
  <div class="mt-chips">${[['유지','유지'],['교체','교체']].map(([v,l])=>`<label class="mt-chip"><input type="radio" name="wt${i}" data-k="wt${i}:${v}"><span>${l}</span></label>`).join('')}</div>`}};
function nums(){const c=commercial;
 return `<section class="mt-card mt-nums-card"><h2>실측 숫자 <small>견적 수량에 그대로 쓰입니다 · 모르면 비워 두세요</small></h2>
 <h3>면적 · 높이</h3><div class="mt-nums">${nIn('qPy',c?'면적':'공급 평수','평',cu.평수?String(cu.평수).replace(/평$/,''):'')}${nIn('qM2','전용면적','㎡','예: 59.64')}${c?'':nIn('qExt','발코니 확장 면적','㎡','없으면 0')}${nIn('qCh','천장 높이','mm','예: 2300')}</div>
 <h3>개수</h3><div class="mt-nums">${c?nIn('nWc','화장실 수','개'):nIn('nRoom','방 수','개')+nIn('nBath','욕실 수','개')}${nIn('nDoor','문 개수','개')}${nIn('nWin','창 개수','개')}${nIn('nFur','가구 개수','개','붙박이·주방·신발장')}${nIn('nLight','조명 기본 개수','개','천장 등 기준')}${nIn('nSw','스위치·콘센트','개')}${c?'':nIn('nBal','발코니 구역 수','곳')}</div>
 <h3>길이</h3><div class="mt-nums">${c?nIn('qFront','전면 폭','m'):nIn('qKit','주방 길이','m','예: 3.4')+nIn('qShoe','현관장 길이','m')}</div>
 ${c?'':'<h3>욕실별 크기 · 방수</h3><div class="mt-rep" id="rep-bath"></div>'}
 <h3>문별 사이즈</h3><div class="mt-rep" id="rep-door"></div>
 <h3>창별 사이즈 <small>교체할 창은 꼭 적어 주세요</small></h3><div class="mt-rep" id="rep-win"></div>
 <h3>가구별 사이즈 <small>붙박이장·주방 상하부장·신발장·드레스룸</small></h3><div class="mt-rep" id="rep-fur"></div></section>
 <section class="mt-card mt-draw-card"><h2>실측 도면 <small>S펜으로 그리고 치수를 적으세요 · 종이에 그렸으면 사진으로</small></h2><div id="drawBox"></div></section>`}
function repAll(){const el0=document.querySelector('[data-k="qPy"]');if(el0&&!el0.value&&cu.평수){el0.value=String(cu.평수).replace(/평$/,'');el0.dispatchEvent(new Event('input'))}
 Object.entries(REP).forEach(([id,r])=>{const box=$('rep-'+id),cnt=document.querySelector(`[data-k="${r.n}"]`);if(!box||!cnt)return;
  const draw=()=>{const n=Math.min(r.max,Math.max(0,parseInt(cnt.value)||0));if(box.dataset.n===String(n))return;box.dataset.n=n;
   box.innerHTML=(n?Array.from({length:n},(_,i)=>`<div class="mt-r">${r.row(i)}<button type="button" class="mt-del no-print" data-del="${i}" title="이 줄 지우기" aria-label="${r.lab} ${i+1} 지우기">✕</button></div>`).join(''):'')+(n<r.max?`<button type="button" class="mt-tb mt-add no-print">＋ ${r.lab} 하나 더</button>`:'');persist('check');
   box.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{const i=+b.dataset.del,st=stRead('check'),re=new RegExp('^('+r.ks.join('|')+')(\\d+)(:.*)?$'),nx={};
    Object.keys(st).forEach(k=>{const m=k.match(re);if(!m){nx[k]=st[k];return}const j=+m[2];if(j<i)nx[k]=st[k];else if(j>i)nx[m[1]+(j-1)+(m[3]||'')]=st[k]});
    nx[r.n]=String(n-1);stWrite('check',nx);cnt.value=n-1;box.dataset.n='';draw();docSync('check')});
   const ad=box.querySelector('.mt-add');if(ad)ad.onclick=()=>{cnt.value=n+1;cnt.dispatchEvent(new Event('input'));const rs=box.querySelectorAll('.mt-r');const last=rs[rs.length-1];if(last){const f=last.querySelector('input');f&&f.focus()}}};
  if(!cnt.dataset.rep){cnt.dataset.rep=1;cnt.addEventListener('input',draw)}draw()})}

/* 설문지·진단표 입력값을 이 기기에 임시 저장 */
function persist(t){let s={};try{s=JSON.parse(localStorage.getItem(key(t))||'{}')}catch{}
 document.querySelectorAll('#doc [data-k]').forEach(el=>{const k=el.dataset.k;if(k in s){if(el.type==='checkbox'||el.type==='radio')el.checked=!!s[k];else el.value=s[k]}
  if(el.dataset.bound)return;el.dataset.bound=1;const ev=el.type==='checkbox'||el.type==='radio'||el.tagName==='SELECT'?'change':'input';el.addEventListener(ev,()=>{try{s=Object.assign(JSON.parse(localStorage.getItem(key(t))||'{}'),{})}catch{};document.querySelectorAll('#doc [data-k]').forEach(x=>{s[x.dataset.k]=x.type==='checkbox'||x.type==='radio'?x.checked:x.value});localStorage.setItem(key(t),JSON.stringify(s))})})}

/* ---------- 미팅 녹음 (고객 동의 후) · 판단표 앱 저장 ---------- */
const REC={mr:null,chunks:[],t0:0,acc:0,timer:null,lock:null,mime:'',consent:false};
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('crm-rec',1);r.onupgradeneeded=()=>r.result.createObjectStore('c',{autoIncrement:true});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const idbDo=async(fn)=>{const db=await idb();return new Promise((ok,no)=>{const tx=db.transaction('c','readwrite'),st=tx.objectStore('c');const r=fn(st);tx.oncomplete=()=>ok(r&&r.result);tx.onerror=()=>no(tx.error)})};
const recKey='crm-rec-meta';
async function recBackup(blob){try{await idbDo(st=>st.add({id:cu.접수번호||'',blob}))}catch{}}
async function recLeft(){try{const db=await idb();return await new Promise(ok=>{const out=[];const c=db.transaction('c').objectStore('c').openCursor();c.onsuccess=()=>{const x=c.result;if(x){out.push(x.value);x.continue()}else ok(out)};c.onerror=()=>ok([])})}catch{return []}}
async function recClear(){try{await idbDo(st=>st.clear())}catch{};localStorage.removeItem(recKey)}
const mmss=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0');
const recSec=()=>REC.acc+(REC.mr&&REC.mr.state==='recording'?(Date.now()-REC.t0)/1000:0);
async function wake(){try{if('wakeLock' in navigator)REC.lock=await navigator.wakeLock.request('screen')}catch{}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&REC.mr&&REC.mr.state!=='inactive')wake()});
function recBar(html){const b=$('recBar');if(b)b.innerHTML=html}
function recIdle(msg=''){recBar(`<button class="mt-recbtn" id="recGo">● 미팅 시작 · 녹음</button><span class="mt-recmsg">${msg||'고객 동의를 받은 뒤 녹음합니다. 녹음 파일은 대표님 구글 드라이브에만 저장됩니다.'}</span>`);$('recGo').onclick=recAsk;recLeftCheck()}
async function recLeftCheck(){const left=(await recLeft()).filter(x=>x.id===(cu.접수번호||''));const m=JSON.parse(localStorage.getItem(recKey)||'null');if(left.length&&m&&m.id===cu.접수번호){const box=document.createElement('div');box.className='mt-recwarn';box.innerHTML=`저장 안 된 지난 녹음이 있습니다 (약 ${Math.round((m.sec||0)/60)}분). <button id="recOld">지금 저장</button> <button id="recOldDl">기기에 받기</button>`;$('recBar').appendChild(box);
 const blob=()=>new Blob(left.map(x=>x.blob),{type:m.mime||'audio/webm'});$('recOld').onclick=()=>recUpload(blob(),m.sec||0,m.mime);$('recOldDl').onclick=()=>recDownload(blob(),m.mime)}}
function recAsk(){if(!cu.접수번호){recIdle('고객관리에서 고객을 고르고 들어와야 녹음할 수 있습니다.');return}
 recBar(`<div class="mt-consent"><b>녹음 전에 고객께 이렇게 말씀해 주세요</b><p>"오늘 말씀을 정확히 반영하려고 상담 내용을 녹음해도 될까요? 견적 만들 때만 참고하고, 상담이 끝나고 1년 뒤 지웁니다. 원하지 않으시면 녹음 없이 진행하겠습니다."</p>
 <label><input type="checkbox" id="recOk"> 고객이 녹음에 동의했습니다</label><div class="mt-recrow"><button class="mt-recbtn" id="recStart" disabled>● 녹음 시작</button><button class="mt-recsub" id="recNo">녹음 없이 진행</button></div></div>`);
 $('recOk').onchange=e=>{$('recStart').disabled=!e.target.checked};$('recNo').onclick=()=>recIdle('녹음 없이 진행합니다.');$('recStart').onclick=recStart}
async function recStart(){REC.consent=true;let s;
 try{s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch(e){recIdle('⚠️ 마이크를 쓸 수 없습니다. 주소창 왼쪽 자물쇠 → 마이크 허용 후 다시 눌러 주세요.');return}
 REC.mime=['audio/mp4;codecs=mp4a.40.2','audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus'].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m))||'';
 await recClear();REC.chunks=[];REC.acc=0;
 REC.mr=new MediaRecorder(s,REC.mime?{mimeType:REC.mime,audioBitsPerSecond:32000}:{});
 REC.mr.ondataavailable=e=>{if(e.data&&e.data.size){REC.chunks.push(e.data);recBackup(e.data);localStorage.setItem(recKey,JSON.stringify({id:cu.접수번호,sec:recSec(),mime:REC.mime}))}};
 REC.mr.start(10000);REC.t0=Date.now();wake();
 const s2=stRead('meet');s2.recConsent=new Date().toISOString();stWrite('meet',s2);
 recBar(`<div class="mt-recon"><span class="dot"></span><b id="recT">00:00</b><span class="mt-recmsg">녹음 중 · 이 화면을 켜 두세요</span><button class="mt-recsub" id="recPause">일시정지</button><button class="mt-recbtn" id="recEnd">■ 미팅 끝 · 저장</button></div>`);
 REC.timer=setInterval(()=>{const t=$('recT');if(t)t.textContent=mmss(recSec())},1000);
 $('recPause').onclick=()=>{if(REC.mr.state==='recording'){REC.mr.pause();REC.acc+=(Date.now()-REC.t0)/1000;$('recPause').textContent='계속';document.querySelector('.mt-recon').classList.add('paused')}else{REC.mr.resume();REC.t0=Date.now();$('recPause').textContent='일시정지';document.querySelector('.mt-recon').classList.remove('paused')}};
 $('recEnd').onclick=recEnd}
function recEnd(){const sec=recSec();clearInterval(REC.timer);REC.mr.onstop=()=>{REC.mr.stream.getTracks().forEach(t=>t.stop());try{REC.lock&&REC.lock.release()}catch{};const blob=new Blob(REC.chunks,{type:REC.mime||'audio/webm'});localStorage.setItem(recKey,JSON.stringify({id:cu.접수번호,sec,mime:REC.mime}));recUpload(blob,sec,REC.mime)};REC.mr.stop();meetSync(true)}
function recDownload(blob,mime){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=(cu.접수번호||'meeting')+'_미팅녹음.'+(/mp4/.test(mime)?'m4a':'webm');a.click()}
async function recUpload(blob,sec,mime){recBar(`<span class="mt-recmsg">⏳ 녹음 저장 중… (${Math.round(blob.size/1048576*10)/10}MB) 창을 닫지 마세요</span>`);
 try{const tk=await (await fetch('/api/rec',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:cu.접수번호})})).json();if(!tk.ok)throw Error(tk.error||'로그인 필요');
  const b64=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]||'');r.onerror=()=>no(r.error);r.readAsDataURL(blob)});
  const r=await fetch(tk.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action:'recSave',ticket:tk.ticket,consent:REC.consent||true,mime:mime||blob.type,sec:Math.round(sec),b64}),redirect:'follow'});
  const d=await r.json();if(!d.ok)throw Error(d.error||'저장 실패');
  await recClear();const s2=stRead('meet');(s2.recs=s2.recs||[]).push({at:new Date().toISOString(),min:d.min,url:d.url});stWrite('meet',s2);meetSync(true);
  sttBox();recIdle(`✅ 저장했습니다 (${d.min}분). <a href="${esc(d.url)}" target="_blank" rel="noopener">드라이브에서 듣기 ↗</a>`)}
 catch(e){recBar(`<div class="mt-recwarn">⚠️ 저장하지 못했습니다: ${esc(e.message)}. 녹음은 이 기기에 남아 있습니다. <button id="recRetry">다시 저장</button> <button id="recDl">기기에 받기</button></div>`);$('recRetry').onclick=()=>recUpload(blob,sec,mime);$('recDl').onclick=()=>recDownload(blob,mime)}}
window.addEventListener('beforeunload',e=>{if(REC.mr&&REC.mr.state!=='inactive'){e.preventDefault();e.returnValue=''}});
// 판단표를 앱(구글 시트)에 저장: 고친 뒤 4초 지나면 자동
let meetT=null;
function meetSync(now){clearTimeout(meetT);if(!cu.접수번호||(!now&&curT()!=='meet'))return;const go=async()=>{const m=$('meetSaved');const st=stRead('meet');st._at=new Date().toISOString();stWrite('meet',st);try{const r=await fetch('/api/meet',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:cu.접수번호,data:st})});const d=await r.json();if(m)m.textContent=d.ok?'☁ 앱에 저장됨 '+new Date().toTimeString().slice(0,5):'⚠️ 앱 저장 실패 (이 기기에는 저장됨)'}catch{if(m)m.textContent='⚠️ 인터넷 연결 확인 (이 기기에는 저장됨)'}};if(now)go();else meetT=setTimeout(go,4000)}
// 받아쓰기·요약 (필요할 때만 누름, 유료)
const sttKey=()=>key('meet')+':stt';
function hasRec(){const s=stRead('meet');return (s.recs&&s.recs.length)||/drive\.google\.com/.test(String(cu.미팅녹음||''))}
function sumOf(){const s=stRead('meet');if(s.sum)return s.sum;try{return cu.미팅요약?JSON.parse(cu.미팅요약):null}catch{return null}}
function sttCtx(){return ['성함','공간','평수','단지·현장명','제일걱정','중요한곳','안해도되는것','예산메모','희망시기'].filter(k=>cu[k]).map(k=>k+': '+cu[k]).join('\n')}
function sttBox(){const box=$('sttBox');if(!box)return;const sum=sumOf(),job=JSON.parse(localStorage.getItem(sttKey())||'null');
 if(job){box.innerHTML=`<div class="mt-recwarn">⏳ 받아쓰기 중입니다. 1시간 녹음은 보통 5~10분 걸립니다. 다른 화면에 다녀와도 됩니다. <span id="sttMsg"></span></div>`;sttPoll(job);return}
 const btn=hasRec()?`<button class="mt-recsub" id="sttGo">📝 받아쓰기·요약${sum?' 다시':''}</button><span class="mt-recmsg">필요할 때만 누르세요. 녹음 1시간에 약 1,000원(처음 10시간 무료) + AI 요약 약 200원 (추정)</span>`:'';
 box.innerHTML=(sum?sumCard(sum):'')+(btn?`<div class="mt-recrow" style="align-items:center">${btn}</div>`:'');
 if($('sttGo'))$('sttGo').onclick=sttStart;if($('sumApply'))$('sumApply').onclick=()=>sumApply(sum)}
async function sttStart(){$('sttGo').disabled=true;try{const r=await fetch('/api/stt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:cu.접수번호,op:'start'})});const d=await r.json();if(!d.ok)throw Error(d.error);localStorage.setItem(sttKey(),JSON.stringify({job:d.job,file:d.file,at:Date.now()}));sttBox()}catch(e){$('sttBox').insertAdjacentHTML('beforeend',`<p class="mt-recwarn">⚠️ ${esc(e.message)}</p>`);$('sttGo').disabled=false}}
let sttT=null;
async function sttPoll(job){clearTimeout(sttT);if(curT()!=='meet')return;try{const r=await fetch('/api/stt',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:cu.접수번호,op:'poll',job:job.job,file:job.file,ctx:sttCtx()})});const d=await r.json();
 if(!d.ok)throw Error(d.error);if(d.status==='failed'){localStorage.removeItem(sttKey());throw Error('받아쓰기 실패'+(d.error?': '+d.error:''))}
 if(d.status==='completed'){localStorage.removeItem(sttKey());const s=stRead('meet');s.sum=d.summary;stWrite('meet',s);meetSync(true);sttBox();return}
 const m=$('sttMsg');if(m)m.textContent='('+Math.round((Date.now()-job.at)/60000)+'분 지남)';sttT=setTimeout(()=>sttPoll(job),15000)}
 catch(e){const b=$('sttBox');if(b)b.innerHTML=`<p class="mt-recwarn">⚠️ ${esc(e.message)} <button id="sttRe">다시 확인</button></p>`;if($('sttRe'))$('sttRe').onclick=()=>{if(localStorage.getItem(sttKey()))sttBox();else{localStorage.removeItem(sttKey());sttBox()}}}}
function sumCard(o){const li=a=>(a||[]).filter(Boolean).map(x=>`<li>${esc(x)}</li>`).join('');const sec=(t,a)=>a&&a.length?`<h3>${t}</h3><ul>${li(a)}</ul>`:'';
 const E={반영:'✅',수정:'🔄',제외:'✋',추가:'➕',미정:'·'};
 return `<div class="mt-sum"><h3>🤖 미팅 요약 <small>${o.at?esc(new Date(o.at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})):''}${o.txtUrl?` · <a href="${esc(o.txtUrl)}" target="_blank" rel="noopener">받아쓰기 전문 ↗</a>`:''}</small></h3><p>${esc(o.summary||'')}</p>
 ${sec('정해진 것',o.decided)}${o.judgments&&o.judgments.length?`<h3>판단</h3><ul>${o.judgments.map(j=>`<li>${E[j.verdict]||''} <b>${esc(j.item)}</b> ${esc(j.verdict)}${j.reason?' · '+esc(j.reason):''}${j.alt?' → '+esc(j.alt):''}${j.customer&&j.customer!=='미정'?' <small>(고객: '+esc(j.customer==='다른안'?'다른 안':j.customer)+')</small>':''}</li>`).join('')}</ul>`:''}
 ${sec('견적 쓸 때 참고',o.quoteNotes)}${sec('우리가 한 약속',o.promises)}${sec('고객이 할 일',o.customerTodo)}${sec('다시 확인할 것',o.openQuestions)}
 <p class="mt-note">AI가 받아쓰기로 정리한 것입니다. 틀린 곳이 있을 수 있으니 전문과 함께 확인해 주세요.</p><button class="mt-recsub" id="sumApply">판단표 빈 칸에 넣기</button></div>`}
function sumApply(o){const s=stRead('meet');const put=(k,v)=>{if(v&&!String(s[k]||'').trim())s[k]=v};
 if(o.plan&&o.plan!=='?'&&!['A','B','C','?'].some(p=>s['plan:'+p]))s['plan:'+o.plan]=true;
 put('bTarget',o.budgetTarget);put('bMax',o.budgetMax);put('sStart',o.startDate);put('sMove',o.moveDate);
 put('nPromise',[...(o.promises||[]),...(o.customerTodo||[]).map(x=>'고객: '+x)].join('\n'));
 (o.judgments||[]).forEach(j=>{let i=[...Array(8).keys()].find(i=>String(s['jn'+i]||'').replace(/\s/g,'')===String(j.item).replace(/\s/g,''));if(i==null)i=[...Array(8).keys()].find(i=>!String(s['jn'+i]||'').trim());if(i==null)return;
  s['jn'+i]=s['jn'+i]||j.item;const v=j.verdict==='추가'?'반영':j.verdict;if(v!=='미정'){['반영','수정','제외'].forEach(x=>s['j'+i+':'+x]=x===v)}put('jr'+i,[j.reason,j.alt&&'대안: '+j.alt].filter(Boolean).join(' · '))});
 stWrite('meet',s);meetSync(true);meet()}
/* ---------- 미팅 판단표 (대표님만 봄 · 녹음 → 범위 정하기 → 다음 약속) ---------- */
function meet(){
 try{const sv=cu.미팅판단표?JSON.parse(cu.미팅판단표):null,lo=stRead('meet');if(sv&&(!Object.keys(lo).length||String(sv._at||'')>String(lo._at||''))){stWrite('meet',sv);localStorage.setItem(key('meet')+':init','1')}}catch{}
 const da={};String(cu.진단서답변||'').split('\n').forEach(l=>{const m=l.match(/^([^:]{1,30}):\s?(.*)$/);if(m)da[m[1].trim()]=m[2].trim()});
 const d=AI||{},g=d.budget||{},rep=stRead('report'),bud=stRead('budget');
 const worry=cu.제일걱정||da['가장 피하고 싶은 일']||'',money=da['예산']||(cu.예산메모||'').split('/')[0].trim(),when=da['희망 시기']||cu.희망시기||'';
 const ag=[1,2,3].map(i=>String(rep['ag'+i]||'').replace(/^[①②③]\s*/,'')).filter(Boolean);if(!ag.length)(d.agenda||[]).forEach(x=>ag.push(x));
 // 범위 정하기: 지키고 싶은 것 → 반영, 금액이 갈리는 결정 → 판단 필요, 줄여도 되는 것 → 제외
 const rows=[],seen=new Set(),add=(n,j,r)=>{n=String(n||'').trim();const k=n.replace(/\s/g,'').slice(0,8);if(!n||seen.has(k)||rows.length>=6)return;seen.add(k);rows.push({n,j,r:String(r||'').trim()})};
 add(da['꼭 지키고 싶은 것']||cu.중요한곳,'반영','고객이 꼭 지키고 싶다고 함');
 (g.up||[]).forEach(x=>add(x.item,'반영',x.reason));
 (g.forks||[]).forEach(x=>add(x.item,'',x.decide));
 add(da['줄여도 되는 것']||cu.안해도되는것,'제외','고객이 줄여도 된다고 함');
 (d.skips||[]).forEach(x=>add(x.item,'제외',x.reason));
 const base=rows.length;while(rows.length<Math.min(base+2,8))rows.push({n:'',j:'',r:''});
 const chips=(k,list,type='radio')=>`<div class="mt-chips">${list.map(([v,l])=>`<label class="mt-chip"><input type="${type}" name="${k}" data-k="${k}:${esc(v)}"><span>${l}</span></label>`).join('')}</div>`;
 const fld=(k,lab,ph='',v='')=>`<label class="mt-f"><span>${esc(lab)}</span>${inp(k,v,ph)}</label>`;
 const pl=i=>{const v=String(bud['p'+i]||'').trim();return v?' '+v+'만':''};
 $('doc').innerHTML=`<div class="mt">
 <div class="mt-rec no-print" id="recBar"></div>
 <div class="no-print" id="sttBox"></div>
 <div class="mt-top"><span class="mt-tag">대표님만 보는 자료 · 고객에게 보내지 않음</span><h1>미팅 판단표</h1><p>${esc(cu.성함||'고객')} 님 · ${esc([cu['단지·현장명']||cu.지역,cu.평수&&String(cu.평수).replace(/평$/,'')+'평'].filter(Boolean).join(' · ')||'현장')}${cu.미팅일?' · 미팅 '+esc(cu.미팅일):''}</p><span class="mt-saved no-print" id="meetSaved">${cu.접수번호?'누르면 앱에 자동 저장됩니다':'고객관리에서 고객을 고르고 들어오면 앱에 저장됩니다'}</span></div>
 <section class="mt-card mt-sum0"><div class="mt-tiles">
  <div class="mt-tile hot"><span>제일 걱정</span><b>${esc(worry||'진단서에 없음')}</b></div>
  <div class="mt-tile"><span>진단서 예산</span><b>${esc(money||'아직 모름')}</b></div>
  <div class="mt-tile"><span>희망 시기</span><b>${esc(when||'아직 모름')}</b></div></div>
  ${ag.length?`<h3>오늘 꼭 정할 것</h3><ol class="mt-ag">${ag.map((x,i)=>`<li><label><input type="checkbox" data-k="agok${i}"> <span>${esc(x)}</span></label></li>`).join('')}</ol>`:''}</section>
 <section class="mt-card"><h2>① 고객과 범위 정하기</h2>
  ${rows.map((r,i)=>`<div class="mt-row${r.n?'':' blank'}">${inp('jn'+i,r.n,'고객 요구 (예: 거실 수납장)')}${chips('j'+i,[['반영','✅ 반영'],['수정','🔄 바꿔서'],['제외','✋ 제외']])}${inp('jr'+i,r.r,'이유 · 대안 한 줄')}</div>`).join('')}
  <div class="mt-grid">
   <div><h3>기우는 안</h3>${chips('plan',[['A','A'+pl(0)],['B','B★'+pl(1)],['C','C'+pl(2)],['?','미정']])}</div>
   <div><h3>예산</h3><div class="mt-two">${fld('bTarget','목표','예: 5,000만')}${fld('bMax','상한','예: 5,500만')}</div></div>
   <div><h3>일정</h3><div class="mt-two">${fld('sStart','공사 시작','예: 3월 3일')}${fld('sMove','입주',when)}</div></div>
   <div><h3>결정권자</h3>${chips('who',[['본인','본인'],['배우자','배우자'],['부부','부부'],['부모님','부모님']],'checkbox')}${chips('whoIn',[['예','오늘 함께 옴'],['아니요','다시 설명 필요']])}</div>
  </div></section>
 <section class="mt-card"><h2>② 다음 약속</h2><div class="mt-two">${fld('nMeasure','실측','예: 12월 20일 오전')}${fld('nQuote','견적 전달','예: 실측 후 3일 안')}</div>
  ${ta('nPromise',cu.약속내용||'','우리가 한 약속 · 고객이 할 일',2)}</section>
 </div>`;
 persist('meet');
 recIdle();sttBox();if(!$('doc').dataset.meetBound){$('doc').dataset.meetBound=1;$('doc').addEventListener('input',()=>meetSync());$('doc').addEventListener('change',()=>meetSync())}
 // 추천 판단은 처음 한 번만 미리 골라 둠 (대표님이 바꾸면 그대로)
 const ik=key('meet')+':init';if(!localStorage.getItem(ik)){rows.forEach((r,i)=>{if(r.j){const el=document.querySelector(`[data-k="j${i}:${r.j}"]`);if(el){el.checked=true;el.dispatchEvent(new Event('change'))}}});localStorage.setItem(ik,'1')}
}
const VIEWS={report,budget,meet,check,quote};
function route(){const t=VIEWS[location.hash.slice(1)]?location.hash.slice(1):'report';document.querySelectorAll('.tabs a').forEach(a=>a.classList.toggle('on',a.dataset.t===t));
 $('hint').textContent=(cu.성함?cu.성함+' 님 정보가 채워져 있습니다. ':'빈 양식입니다. 고객관리에서 고객을 고르고 들어오면 자동으로 채워집니다. ')+'칸을 눌러 바로 고칠 수 있고, 적은 내용은 이 기기에 자동 저장됩니다. '+(t==='meet'?'미팅 중에 바로 눌러 체크하세요. 이 표는 고객에게 보내지 않습니다.':'다 쓰면 [인쇄 · PDF 저장] → "PDF로 저장"을 골라 고객에게 보내세요.');
 if($('ai'))$('ai').innerHTML='';VIEWS[t]();if(typeof showView==='function')showView(sessionStorage.getItem('doc-mode')==='view',true);document.title={quote:'견적서',report:'현장 사전분석',budget:'예산 제안서',meet:'미팅 판단표',check:'현장 진단표'}[t]+(cu.성함?' - '+cu.성함:'')+' | 옥션테리어하우징'}
/* 고객용 보기 (표·그래프). 편집 칸 내용을 그대로 다시 그림. 자료①·②만 */
const VIEWABLE={report:1,budget:1};
const curT=()=>location.hash.slice(1)||'report';
function docEmpty(t){const st=stRead(t)||{};return t==='report'?!['pro','con','loc','c0n','s0n','ag1'].some(k=>String(st[k]||'').trim()):!['p0in','p1in','p2in','u0n'].some(k=>String(st[k]||'').trim())}
async function showView(on,auto){const t=curT();on=on&&VIEWABLE[t]&&window.DocView;let keep=false;if(on&&auto&&docEmpty(t)){on=false;keep=true}document.body.classList.toggle('viewing',!!on);$('mode').style.display=$('share').style.display=VIEWABLE[t]?'':'none';$('shareBox').hidden=true;$('mode').textContent=on?'✎ 편집하기':'고객용 보기';if(!keep)sessionStorage.setItem('doc-mode',on?'view':'edit');
 if(!on){$('view').innerHTML='';return}await projects();$('view').innerHTML=DocView[t](stRead(t),cu,PROJECTS);window.scrollTo(0,0)}
$('mode').onclick=()=>showView(!document.body.classList.contains('viewing'));
/* 고객에게 보낼 링크: 확인 끝난 자료를 서버에 저장하고 /r/<토큰> 주소를 받음 */
const KIND={report:'현장 사전분석',budget:'예산 제안서'};
$('share').onclick=async()=>{const t=curT(),box=$('shareBox');if(!VIEWABLE[t])return;const g=printGuard();box.hidden=false;
 if(g){box.innerHTML='⚠️ '+esc(g);return}
 if(!cu.접수번호){box.innerHTML='⚠️ 고객관리 앱에서 고객을 골라 들어와야 링크를 만들 수 있습니다.';return}
 box.innerHTML='링크 만드는 중…';
 try{const pick={};['성함','단지·현장명','지역','공간','평수','미팅일','희망시기'].forEach(k=>{if(cu[k])pick[k]=cu[k]});
  const st=Object.fromEntries(Object.entries(stRead(t)).filter(([k])=>!k.startsWith('_')));
  const r=await fetch('/api/share',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:cu.접수번호,kind:t,state:st,customer:pick})});const d=await r.json().catch(()=>({}));
  if(!r.ok||!d.ok)throw Error(d.error||('오류 '+r.status));
  const msg=`안녕하세요, 옥션테리어하우징 박정훈입니다. ${cu.성함?cu.성함+' 님, ':''}미팅 전에 보내드리는 ${KIND[t]}입니다. 편하실 때 한 번 봐 주세요.\n${d.url}`;
  const tel=String(cu.연락처||'').replace(/[^0-9]/g,'');
  box.innerHTML=`<b>고객용 링크가 만들어졌습니다</b><div class="lnk"><a href="${esc(d.url)}" target="_blank">${esc(d.url)}</a></div><div class="aibtn"><a class="btn" href="sms:${tel}?body=${encodeURIComponent(msg)}">💬 문자로 보내기</a><button id="cp" class="sub">링크 복사</button><a class="btn sub" href="${esc(d.url)}" target="_blank">고객 화면 보기</a></div><p class="small">문자를 보낸 뒤 고객관리 앱에서 [보냄]을 눌러 주세요.</p>`;
  $('cp').onclick=()=>navigator.clipboard.writeText(d.url).then(()=>$('cp').textContent='복사됨 ✓')}
 catch(e){box.innerHTML='⚠️ '+esc(e.message)}};
window.addEventListener('hashchange',route);$('print').onclick=async()=>{const g=printGuard();if(g){if(document.body.classList.contains('viewing'))await showView(false);const m=$('aiMsg');if(m){m.textContent='⚠️ '+g;m.scrollIntoView({block:'center'})}else alert(g);return}
 if(VIEWABLE[curT()]){await showView(true);await Promise.all([...document.querySelectorAll('#view img')].map(i=>i.complete?0:new Promise(r=>{i.onload=i.onerror=r})))}window.print()};
document.addEventListener('input',e=>{if(e.target.closest&&e.target.closest('#doc')){e.target.classList.toggle('ask',String(e.target.value).includes(ASK));if($('askN'))$('askN').textContent=askLeft()+'곳'}});
route();
// 견적서 자동 만들기(docs-auto.js)가 쓰는 것
window.DOCS={VIEWS,route,cu,key,stRead,$,esc,ymd,today,BRAND};
})();
