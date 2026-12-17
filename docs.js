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
 const rows=commercial?[['전기','인입 용량(kW) · 분전반 상태'],['설비','급수·배수 위치, 바닥 배수 구배'],['공조·환기','급배기 위치, 덕트 경로'],['소방','감지기·스프링클러·유도등 위치'],['바닥','레벨·균열·기존 마감'],['벽·천장','구조벽 여부, 천장고, 기존 텍스'],['창호·출입구','파사드, 셔터, 유리'],['화장실','위치·공용 여부'],['간판','설치 위치·건물 규정'],['원상복구','임대인 요구 범위'],['반입 동선','엘리베이터·주차·작업 시간']]
 :[['창호','샷시 상태, 결로, 단열'],['바닥','들뜸·레벨, 기존 마감 종류'],['벽체','균열, 구조벽(철거 불가) 확인'],['천장','처짐·누수 흔적, 천장고'],['욕실 방수','누수, 타일 들뜸, 아랫집 민원 이력'],['급수·배수 배관','수압, 배관 노후, 배수 속도'],['전기','분전반 용량, 콘센트 위치, 접지'],['결로·곰팡이','발코니·외벽·붙박이장 뒤'],['주방','배관·가스 위치, 환기'],['문·문틀','뒤틀림, 교체 여부'],['발코니','확장 여부, 확장 가능 여부'],['환기','욕실 환풍기, 주방 후드 배기']];
 $('doc').innerHTML=`
 <div class="head"><h1>현장 진단표</h1>${BRAND}</div>
 <table><tr><th>고객명</th><td>${inp('name',cu.성함)}</td><th>진단일</th><td>${inp('date',ymd(today))}</td></tr><tr><th>주소</th><td colspan="3">${inp('addr',cu.지역)}</td></tr><tr><th>공간 · 평수</th><td>${inp('space',[cu.공간,cu.평수&&cu.평수+'평'].filter(Boolean).join(' · '))}</td><th>준공 연도 · 구조</th><td>${inp('year','','예: 2004년 · 벽식')}</td></tr><tr><th>참석자</th><td>${inp('who','박정훈')}</td><th>고객 동석</th><td>${inp('with','')}</td></tr></table>
 <h2>항목별 상태</h2>
 <table class="chk"><thead><tr><th>항목</th><th>양호</th><th>보수</th><th>교체</th><th>확인 내용 · 메모</th></tr></thead><tbody>
 ${rows.map(([n,h],i)=>`<tr class="keep"><td><b>${esc(n)}</b><div class="small">${esc(h)}</div></td>${['양호','보수','교체'].map(v=>`<td><input type="radio" name="r${i}" data-k="r${i}:${v}"></td>`).join('')}<td><textarea data-k="m${i}"></textarea></td></tr>`).join('')}
 </tbody></table>
 <h2>실측 · 확인 사항</h2><table><tr><th>실측 완료</th><td>${opts('meas',['도면 확보','전체 실측','천장고','창호 사이즈','주방·욕실 상세'])}</td></tr><tr><th>사진 촬영</th><td>${opts('photo',['전체 공간','문제 부위','분전반','배관·계량기','공용부(승강기·복도)'])}</td></tr><tr><th>관리 규정</th><td><textarea data-k="rule" placeholder="공사 가능 시간, 동의서·보증금, 승강기 보양, 소음 규정"></textarea></td></tr></table>
 <h2>현장 사진</h2><div class="phbar no-print"><select id="phL">${['전체 공간',...rows.map(r=>r[0]),'분전반','배관·계량기','공용부(승강기·복도)','기타'].map(x=>`<option>${esc(x)}</option>`).join('')}</select><label class="phbtn">📷 사진 찍기<input type="file" accept="image/*" capture="environment" id="phCam" hidden></label><label class="phbtn sub">🖼 앨범에서<input type="file" accept="image/*" multiple id="phPick" hidden></label></div><p class="small no-print" id="phMsg">항목을 고르고 찍으면 대표님 구글 드라이브 '현장진단_사진' 폴더에 바로 올라갑니다. 고객 연락기록에도 남아요.</p><div class="phs" id="phs"></div>
 <h2>종합 의견</h2><table><tr><th style="width:110px">꼭 해야 할 공사</th><td><textarea data-k="must"></textarea></td></tr><tr><th>추천 공사</th><td><textarea data-k="rec"></textarea></td></tr><tr><th>주의·위험 요소</th><td><textarea data-k="risk"></textarea></td></tr><tr><th>예상 공사기간</th><td>${inp('days','','예: 약 5주')}</td></tr></table>
 <p class="small">· 본 진단표는 육안 및 간이 점검 결과이며, 철거 후 숨은 하자가 발견되면 고객님과 협의 후 진행합니다.</p>
 <div class="sign"><span>진단자: (주)옥션테리어하우징 박정훈</span><span>고객 확인: ____________ (서명)</span></div>`;
 persist('check');sitePhotos()}

/* 현장 사진: 찍자마자 긴 변 1600px로 줄여 드라이브에 올림(/api/photo). 이 기기에는 작은 미리보기와 링크만 남김 */
async function shrink(f,max,q){const bm=await createImageBitmap(f,{imageOrientation:'from-image'});const r=Math.min(1,max/Math.max(bm.width,bm.height));const c=document.createElement('canvas');c.width=Math.round(bm.width*r);c.height=Math.round(bm.height*r);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q)}
function sitePhotos(){
 const pk=key('check')+':photos',big={};let list=[];try{list=JSON.parse(localStorage.getItem(pk)||'[]')}catch{}
 const save=()=>localStorage.setItem(pk,JSON.stringify(list.map(({l,t,u})=>({l,t,u}))));
 const draw=()=>{$('phs').innerHTML=list.length?list.map((p,i)=>`<figure class="keep"><a ${p.u?`href="${esc(p.u)}" target="_blank" rel="noopener"`:''}><img src="${p.t}" alt=""></a><figcaption>${esc(p.l)}${p.u?'':p.err?` · <button class="no-print" data-retry="${i}">다시 올리기</button>`:' · 올리는 중…'}</figcaption><button class="del no-print" data-del="${i}" aria-label="목록에서 빼기">×</button></figure>`).join(''):'<p class="small">아직 찍은 사진이 없습니다.</p>';
  document.querySelectorAll('#phs [data-del]').forEach(b=>b.onclick=()=>{if(!confirmDel(list[+b.dataset.del]))return;list.splice(+b.dataset.del,1);save();draw()});
  document.querySelectorAll('#phs [data-retry]').forEach(b=>b.onclick=()=>up(list[+b.dataset.retry]))};
 const confirmDel=p=>!p.u||window.confirm('목록에서만 빠지고, 드라이브에 올라간 사진은 그대로 남습니다. 뺄까요?');
 const up=async p=>{p.err=false;draw();try{const r=await fetch('/api/photo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:cu.접수번호,name:cu.성함||'',label:p.l,data:big[p.k].split(',')[1]})});const d=await r.json().catch(()=>({}));if(!r.ok||!d.ok)throw Error(d.error||r.status);p.u=d.url;delete big[p.k];save()}catch(e){p.err=true;$('phMsg').textContent='⚠️ 올리기 실패: '+e.message+' — 사진 아래 [다시 올리기]를 눌러 주세요.'}draw()};
 const add=async files=>{if(!cu.접수번호){$('phMsg').textContent='⚠️ 고객관리 앱에서 고객을 골라 들어와야 사진을 올릴 수 있습니다.';return}
  for(const f of files){try{const p={l:$('phL').value,k:Date.now()+Math.random(),t:await shrink(f,240,.7)};big[p.k]=await shrink(f,1600,.8);list.push(p);draw();await up(p)}catch(e){$('phMsg').textContent='⚠️ 이 사진은 열 수 없습니다(JPG·PNG로 찍어 주세요).'}}};
 $('phCam').onchange=e=>{add([...e.target.files]);e.target.value=''};$('phPick').onchange=e=>{add([...e.target.files]);e.target.value=''};
 draw()}

/* 설문지·진단표 입력값을 이 기기에 임시 저장 */
function persist(t){let s={};try{s=JSON.parse(localStorage.getItem(key(t))||'{}')}catch{}
 document.querySelectorAll('#doc [data-k]').forEach(el=>{const k=el.dataset.k;if(k in s){if(el.type==='checkbox'||el.type==='radio')el.checked=!!s[k];else el.value=s[k]}
  if(el.dataset.bound)return;el.dataset.bound=1;const ev=el.type==='checkbox'||el.type==='radio'||el.tagName==='SELECT'?'change':'input';el.addEventListener(ev,()=>{document.querySelectorAll('#doc [data-k]').forEach(x=>{s[x.dataset.k]=x.type==='checkbox'||x.type==='radio'?x.checked:x.value});localStorage.setItem(key(t),JSON.stringify(s))})})}

/* ---------- 미팅 판단표 (대표님만 보는 한 장 · 미팅 중 휴대폰으로 체크) · 4강 전문가 판단표 + 예산 경계 + 결정권자 ---------- */
function meet(){
 const da={};String(cu.진단서답변||'').split('\n').forEach(l=>{const m=l.match(/^([^:]{1,30}):\s?(.*)$/);if(m)da[m[1].trim()]=m[2].trim()});
 const d=AI||{},g=d.budget||{},rep=stRead('report'),bud=stRead('budget');
 const worry=cu.제일걱정||da['가장 피하고 싶은 일']||'',money=da['예산']||(cu.예산메모||'').split('/')[0].trim(),when=da['희망 시기']||cu.희망시기||'';
 const ag=[1,2,3].map(i=>String(rep['ag'+i]||'').replace(/^[①②③]\s*/,'')).filter(Boolean);if(!ag.length)(d.agenda||[]).forEach(x=>ag.push(x));
 // 판단할 요구: 고객이 지키고 싶은 것 → 반영 후보, 줄여도 된다고 한 것·힘 뺄 곳 → 제외 후보, 금액이 갈리는 결정 → 판단 필요
 const rows=[],seen=new Set(),add=(n,j,r)=>{n=String(n||'').trim();const k=n.replace(/\s/g,'').slice(0,8);if(!n||seen.has(k)||rows.length>=6)return;seen.add(k);rows.push({n,j,r:String(r||'').trim()})};
 add(da['꼭 지키고 싶은 것']||cu.중요한곳,'반영','고객이 꼭 지키고 싶다고 한 것');
 (g.up||[]).forEach(x=>add(x.item,'반영',x.reason));
 (g.forks||[]).forEach(x=>add(x.item,'',x.decide));
 add(da['줄여도 되는 것']||cu.안해도되는것,'제외','고객이 줄여도 된다고 한 것');
 (d.skips||[]).forEach(x=>add(x.item,'제외',x.reason));
 const base=rows.length;while(rows.length<Math.min(base+2,8))rows.push({n:'',j:'',r:''});
 const J=[['반영','✅','그대로'],['수정','🔄','목적은 두고 방법을 바꿈'],['제외','✋','권하지 않음'],['추가','➕','전문가 제안']];
 const chips=(k,list,type='radio')=>`<div class="mt-chips">${list.map(([v,l])=>`<label class="mt-chip"><input type="${type}" name="${k}" data-k="${k}:${esc(v)}"><span>${l}</span></label>`).join('')}</div>`;
 const fld=(k,lab,ph='',v='')=>`<label class="mt-f"><span>${esc(lab)}</span>${inp(k,v,ph)}</label>`;
 const plan=bud.p1||'',pl=i=>{const v=String(bud['p'+i]||'').trim();return v?' · '+v+'만 원':''};
 $('doc').innerHTML=`<div class="mt">
 <div class="mt-top"><span class="mt-tag">대표님만 보는 자료 · 고객에게 보내지 않음</span><h1>미팅 판단표</h1><p>${esc(cu.성함||'고객')} 님 · ${esc([cu['단지·현장명']||cu.지역,cu.평수&&String(cu.평수).replace(/평$/,'')+'평'].filter(Boolean).join(' · ')||'현장')}${cu.미팅일?' · 미팅 '+esc(cu.미팅일):''}</p></div>
 <section class="mt-card"><h2>고객 한눈에</h2><div class="mt-tiles">
  <div class="mt-tile hot"><span>제일 걱정</span><b>${esc(worry||'진단서에 없음')}</b></div>
  <div class="mt-tile"><span>진단서 예산</span><b>${esc(money||'아직 모름')}</b></div>
  <div class="mt-tile"><span>희망 시기</span><b>${esc(when||'아직 모름')}</b></div></div>
  ${ag.length?`<h3>오늘 꼭 정할 것</h3><ol class="mt-ag">${ag.map((x,i)=>`<li><label><input type="checkbox" data-k="agok${i}"> <span>${esc(x)}</span></label></li>`).join('')}</ol>`:''}</section>
 <section class="mt-card"><h2>① 전문가 판단표</h2><p class="mt-note">요구마다 판단을 고르고 이유와 대안을 남깁니다. 판단은 분명하게, 선택은 고객이 합니다.</p>
  <div class="mt-legend">${J.map(([v,e,h])=>`<span>${e} ${v} <small>${h}</small></span>`).join('')}</div>
  ${rows.map((r,i)=>`<div class="mt-row${r.n?'':' blank'}">
   <div class="mt-rq">${inp('jn'+i,r.n,'고객 요구 (예: 거실 벽 전체 수납)')}</div>
   ${chips('j'+i,J.map(([v,e])=>[v,e+' '+v]))}
   ${ta('jr'+i,r.r?'이유: '+r.r:'','이유: 고객이 말한 기준과 연결해서',3)}
   ${ta('ja'+i,'','대안: 대신 이렇게',1)}
   <div class="mt-fin"><span>고객 선택</span>${chips('jf'+i,[['동의','동의'],['고민','고민 중'],['다른안','다른 안']])}</div></div>`).join('')}
  ${rows.some(r=>r.j)?`<p class="mt-note">미리 골라 둔 판단은 진단서·AI 초안 기준 추천입니다. 미팅에서 바꿔 주세요.</p>`:''}</section>
 <section class="mt-card"><h2>② 고객이 기우는 안</h2>${chips('plan',[['A','A 필수형'+pl(0)],['B','B 추천형 ★'+pl(1)],['C','C 완성형'+pl(2)],['?','아직 모름']])}
  ${ta('planWhy','','왜 그 안인지 (고객이 한 말 그대로)',2)}</section>
 <section class="mt-card"><h2>③ 예산 경계</h2><p class="mt-note">가치를 먼저 정리한 뒤에 묻습니다. "가능하면 이 안에서"와 "이 이상은 싫다"를 나눠서 적습니다.</p>
  <div class="mt-two">${fld('bTarget','목표 예산','예: 5,000만 원 전후')}${fld('bMax','상한선','예: 5,500만 원')}</div>
  <h3>예산 상태</h3>${chips('bState',[['확정','확정'],['범위','범위만 확인'],['미확정','미확정']])}
  <h3>원하는 공사와 맞는지</h3>${chips('bFit',[['적합','🟢 적합'],['조정','🟡 조정 필요'],['여유','🔵 여유']])}</section>
 <section class="mt-card"><h2>④ 일정</h2><div class="mt-two">${fld('sKey','잔금·열쇠 받는 날','예: 3월 2일')}${fld('sStart','공사 시작 가능일','예: 3월 3일')}${fld('sMove','입주 날짜',when)}${fld('sRule','공사 가능 시간·관리 규정','예: 평일 9~17시')}</div>
  <h3>일정 여유</h3>${chips('sFit',[['충분','충분'],['빠듯','빠듯함'],['불가','이 일정은 어려움']])}</section>
 <section class="mt-card"><h2>⑤ 결정권자</h2>${chips('who',[['본인','본인'],['배우자','배우자'],['부부','부부 함께'],['부모님','부모님'],['기타','기타']],'checkbox')}
  <h3>오늘 결정권자가 함께 왔나요</h3>${chips('whoIn',[['예','예'],['아니요','아니요 · 다시 설명 필요']])}
  ${ta('whoMemo','','결정권자가 중요하게 보는 것',1)}</section>
 <section class="mt-card"><h2>⑥ 다음 단계와 약속</h2><div class="mt-two">${fld('nMeasure','실측 날짜','예: 12월 20일 오전')}${fld('nQuote','견적 전달 날짜','예: 실측 후 3일 안')}</div>
  ${ta('nPromise',cu.약속내용||'','우리가 한 약속 (그대로 적기)',2)}${ta('nCustomer','','고객이 할 일 (평면도, 사진, 가족과 상의 등)',2)}</section>
 <section class="mt-card"><h2>놓치지 말 것</h2><ul class="mt-check">${['예산은 원하는 것을 먼저 정리한 뒤에 묻기','요구마다 판단 · 이유 · 대안 남기기','"안 하셔도 됩니다"를 말할 곳 짚기','결정권자에게 같은 설명이 가는지 확인','끝나기 전에 오늘 정한 것을 소리 내어 요약','다음 연락 날짜를 정하고 나오기'].map((x,i)=>`<li><label><input type="checkbox" data-k="ck${i}"> <span>${esc(x)}</span></label></li>`).join('')}</ul></section>
 </div>`;
 persist('meet');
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
})();
