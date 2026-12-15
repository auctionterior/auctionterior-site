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
 const slots=[['예산이 비슷한 곳','이 금액이면 이 정도가 나옵니다'],['구조가 비슷한 곳','이 구조에서 이렇게 풀었습니다'],['분위기가 비슷한 곳','말씀하신 분위기가 이런 느낌일까요?']];
 return `<h2>비슷한 조건의 저희 시공사례 3곳</h2><p class="small">전체 사례는 auctionterior.co.kr/portfolio 에 있지만, 지금은 이 세 곳만 보시면 됩니다.</p><div class="cases">${slots.map(([t,ph],i)=>`<div class="case keep"><select data-k="case${i}" class="case-sel no-print-border">${pool.map((p,j)=>`<option value="${esc(p.id)}"${j===i?' selected':''}>${esc(p.title)}${p.area?' · '+esc(p.area):''}</option>`).join('')}</select><img data-case="${i}" alt=""><b>${esc(t)}</b>${ta('caseWhy'+i,'',ph)}</div>`).join('')}</div>`}
function bindCases(){document.querySelectorAll('.case-sel').forEach(s=>{const upd=()=>{const p=(PROJECTS||[]).find(x=>x.id===s.value);const img=document.querySelector(`[data-case="${s.dataset.k.slice(4)}"]`);if(p&&img){img.src=cover(p);img.alt=p.title}};s.addEventListener('change',upd);setTimeout(upd,0)})}

/* ---------- 자료① 현장 사전분석 ---------- */
async function report(){const nm=cu['단지·현장명']||[cu.지역,cu.평수&&cu.평수+'평'].filter(Boolean).join(' ')||'〔현장명〕';
 if(!commercial){
 $('doc').innerHTML=`<div class="head"><h1 style="letter-spacing:.05em">${esc(nm)} 사전분석</h1>${BRAND}</div>
 <p class="small">${esc(cu.성함?cu.성함+' 님':'')} 미팅 전에 보내드리는 자료입니다. 공개 정보와 현장 경험을 바탕으로 정리했고, 실측 후 달라질 수 있습니다.</p>
 <h2>1. 기본 정보</h2><table><tr><th>준공</th><td><input data-k="year" id="yr" placeholder="예: 2004" inputmode="numeric">년 <span id="age"></span></td><th>세대수</th><td>${inp('hh','','')}</td></tr><tr><th>층수</th><td>${inp('fl','')}</td><th>난방</th><td>${inp('heat','','예: 개별 가스')}</td></tr><tr><th>평형</th><td colspan="3">${inp('py',cu.평수?cu.평수+'평':'','예: 34평 / 전용 84㎡')}</td></tr></table>
 <h2>2. 이 집의 특징</h2><table><tr><th style="width:90px">좋은 점</th><td>${ta('pro','','예: 맞통풍 구조, 주방이 넓은 편')}</td></tr><tr><th>제약</th><td>${ta('con','','예: 내력벽이 많아 구조 변경이 어려움')}</td></tr></table>
 <h2>3. 살리면 좋은 부분</h2><table><tr><td>${ta('keep','','① \n② \n→ 이유: ',3)}</td></tr></table>
 <h2>4. 공사 전에 꼭 확인할 부분 ★</h2><table id="chk"></table>
 <label class="small no-print"><input type="checkbox" data-k="exp" id="exp"> 이 단지·같은 연식 시공 경험이 있음 (있을 때만 건수를 적습니다. 없으면 체크하지 마세요)</label>
 <h2>5. 이 연식에서 안 하셔도 되는 공사 ★</h2><table id="skp"></table>
 ${await cases()}
 <h2>미팅에서 함께 정할 것</h2><table><tr><td>${ta('ag1',agenda1()?'① '+agenda1():'① ','')}</td></tr><tr><td>${ta('ag2','② ','예: 주방 배치 A안·B안')}</td></tr><tr><td>${ta('ag3','③ ','예: 확장 여부')}</td></tr></table>${sigBlock}`;
 const band=reset=>{if(reset===true){try{const st=JSON.parse(localStorage.getItem(key('report'))||'{}');Object.keys(st).forEach(k=>{if(/^[cs]\d/.test(k))delete st[k]});localStorage.setItem(key('report'),JSON.stringify(st))}catch{}}const y=+($('yr').value||0),a=y>1900?today.getFullYear()-y:null;$('age').textContent=a!==null?'(올해 '+a+'년차)':'';const b=BAND.find(x=>a!==null&&a<=x.max)||BAND[1];
  const exp=$('exp').checked;
  $('chk').innerHTML=b.check.map((r,i)=>`<tr class="keep"><th style="width:28%">${inp('c'+i+'n',r[0])}</th><td>${ta('c'+i+'v','→ 예상 영향: '+r[1])}${exp?`<div class="small">${inp('c'+i+'x','저희 시공 〔 〕건 중 〔 〕건에서 확인됨')}</div>`:''}</td></tr>`).join('');
  $('skp').innerHTML=b.skip.map((r,i)=>`<tr class="keep"><th style="width:28%">${inp('s'+i+'n',r[0])}</th><td>${ta('s'+i+'v','→ 이유: '+r[1])}</td></tr>`).join('');persist('report')};
 persist('report');$('yr').addEventListener('change',()=>band(true));$('exp').addEventListener('change',()=>band(false));band();bindCases();
 }else{
 $('doc').innerHTML=`<div class="head"><h1 style="letter-spacing:.05em">${esc(nm)} 사전분석</h1>${BRAND}</div>
 <p class="small">${esc(cu.성함?cu.성함+' 님':'')} 미팅 전에 보내드리는 자료입니다. 실측과 건물 확인 후 달라질 수 있습니다.</p>
 <h2>1. 점포 기본 조건</h2><table><tr><th>면적·층</th><td>${inp('area',cu.평수?cu.평수+'평':'')}</td><th>전면 폭</th><td>${inp('front','')}</td></tr><tr><th>이전 업종</th><td>${inp('prev','')}</td><th>화장실</th><td>${inp('wc','','내부 / 공용')}</td></tr></table>
 <h2>2. 상권·입지</h2><table><tr><td>${ta('loc','','손님 동선 방향, 주 손님층, 주변 경쟁 매장')}</td></tr></table>
 <h2>3. 살릴 수 있는 것</h2><table><tr><td>${ta('keep','① 기존 〔급배수 / 전기 용량 / 덕트〕 활용 가능 여부\n② 〔전면 노출이 넓어 간판 효과가 큼〕','',3)}</td></tr></table>
 <h2>4. 계약 전에 꼭 확인할 부분 ★</h2><table>${[['급배기·덕트','건물 규약과 옥상 배기 가능 여부에 따라 착공이 2~3주 늦어질 수 있습니다'],['영업신고 요건','업종별 요건을 못 맞추면 구조를 다시 바꿔야 합니다'],['전기 용량','장비가 많으면 증설 승인까지 시간이 걸립니다'],['소방','칸막이·천장 공사에 따라 감지기·스프링클러 이설이 필요할 수 있습니다']].map((r,i)=>`<tr class="keep"><th style="width:28%">${inp('c'+i+'n',r[0])}</th><td>${ta('c'+i+'v','→ '+r[1])}</td></tr>`).join('')}</table>
 <h2>5. 안 하셔도 되는 공사</h2><table>${[['직원 공간 고급 마감','손님이 보지 않는 곳입니다'],['천장 전면 마감','노출 천장이 업종에 더 맞고 비용도 낮습니다']].map((r,i)=>`<tr class="keep"><th style="width:28%">${inp('s'+i+'n',r[0])}</th><td>${ta('s'+i+'v','→ '+r[1])}</td></tr>`).join('')}</table>
 <h2>6. 오픈일에서 거꾸로 계산 ★</h2><table class="keep"><tr><th>목표 오픈일</th><td><input type="date" data-k="open" id="open"></td></tr><tr><th>시운전·점검</th><td><input data-k="d1" id="d1" value="5" class="num" style="width:50px">일</td></tr><tr><th>공사</th><td><input data-k="d2" id="d2" value="30" class="num" style="width:50px">일</td></tr><tr><th>허가·자재 발주</th><td><input data-k="d3" id="d3" value="14" class="num" style="width:50px">일</td></tr><tr><th>계약 후 준비</th><td><input data-k="d4" id="d4" value="7" class="num" style="width:50px">일</td></tr><tr class="grand"><th>착공 마감일</th><td id="startBy">-</td></tr><tr class="grand"><th>계약 마감일</th><td id="signBy">-</td></tr></table>
 ${await cases()}
 <h2>미팅에서 함께 정할 것</h2><table><tr><td>${ta('ag1','① 오픈일 기준 공정 확정')}</td></tr><tr><td>${ta('ag2','② 간판·바에 쓸 예산')}</td></tr><tr><td>${ta('ag3','③ 기존 설비를 얼마나 살릴지')}</td></tr></table>${sigBlock}`;
 persist('report');bindCases();
 const calc=()=>{const o=$('open').value;if(!o){$('startBy').textContent='-';$('signBy').textContent='-';return}const d=new Date(o+'T00:00:00');const sub=n=>{d.setDate(d.getDate()-(+n||0));return ymd(d)};sub($('d1').value);const s=sub($('d2').value);const c=sub($('d3').value);sub($('d4').value);$('startBy').textContent=s;$('signBy').textContent=ymd(d)+' (발주 시작 '+c+')'};
 ['open','d1','d2','d3','d4'].forEach(i=>$(i).addEventListener('input',calc));calc();}
}

/* ---------- 자료② 예산 제안서 ---------- */
async function budget(){const nm=cu['단지·현장명']||[cu.지역,cu.평수&&cu.평수+'평'].filter(Boolean).join(' ')||'〔현장명〕';
 const base=Number(String(cu.예산메모||'').match(/(\d[\d,]*)\s*천/)?.[1]?.replace(/,/g,''))*1000||'';
 const pri=String(cu.중요한곳||'').split(/[\/,→>]/).map(s=>s.trim()).filter(Boolean);
 const row=(p,i,a,b,c)=>`<tr class="keep"><td>${inp(p+i+'n',a,'항목')}</td><td style="width:90px">${inp(p+i+'m','', '만원')}</td><td>${ta(p+i+'r',b,c)}</td></tr>`;
 $('doc').innerHTML=`<div class="head"><h1 style="letter-spacing:.05em">${esc(cu.성함?cu.성함+' 님 ':'')}예산 제안서</h1>${BRAND}</div>
 <p class="small">${esc(nm)} · 정밀 견적이 아니라 "돈을 어떤 원칙으로 쓸지"를 보여드리는 자료입니다. 실측 전 추정이며, 정확한 금액은 현장 확인 후 정해집니다.</p>
 <table><tr><th>기준 예산</th><td><input data-k="base" id="base" class="num" value="${esc(base)}" placeholder="예: 5000" style="width:100px"> 만원 (가구·가전 제외)</td></tr></table>
 <h2>1. 세 가지 안</h2><table class="plans"><thead><tr><th></th><th>기본안<div class="small">꼭 필요한 것만</div></th><th>권장안 ★<div class="small">우선순위를 반영</div></th><th>여유안<div class="small">여유가 되신다면</div></th></tr></thead><tbody>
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
 persist('budget');bindCases();
 const b=$('base');const fillPlans=()=>{const v=+b.value;if(!v)return;[[0,.85],[1,1],[2,1.2]].forEach(([i,r])=>{const el=$('p'+i);if(!el.dataset.touched)el.value=Math.round(v*r/100)*100})};
 ['p0','p1','p2'].forEach(i=>$(i).addEventListener('input',()=>$(i).dataset.touched=1));b.addEventListener('input',fillPlans);if(!$('p1').value)fillPlans();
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
 <h2>종합 의견</h2><table><tr><th style="width:110px">꼭 해야 할 공사</th><td><textarea data-k="must"></textarea></td></tr><tr><th>추천 공사</th><td><textarea data-k="rec"></textarea></td></tr><tr><th>주의·위험 요소</th><td><textarea data-k="risk"></textarea></td></tr><tr><th>예상 공사기간</th><td>${inp('days','','예: 약 5주')}</td></tr></table>
 <p class="small">· 본 진단표는 육안 및 간이 점검 결과이며, 철거 후 숨은 하자가 발견되면 고객님과 협의 후 진행합니다.</p>
 <div class="sign"><span>진단자: (주)옥션테리어하우징 박정훈</span><span>고객 확인: ____________ (서명)</span></div>`;
 persist('check')}

/* 설문지·진단표 입력값을 이 기기에 임시 저장 */
function persist(t){let s={};try{s=JSON.parse(localStorage.getItem(key(t))||'{}')}catch{}
 document.querySelectorAll('#doc [data-k]').forEach(el=>{const k=el.dataset.k;if(k in s){if(el.type==='checkbox'||el.type==='radio')el.checked=!!s[k];else el.value=s[k]}
  if(el.dataset.bound)return;el.dataset.bound=1;const ev=el.type==='checkbox'||el.type==='radio'||el.tagName==='SELECT'?'change':'input';el.addEventListener(ev,()=>{document.querySelectorAll('#doc [data-k]').forEach(x=>{s[x.dataset.k]=x.type==='checkbox'||x.type==='radio'?x.checked:x.value});localStorage.setItem(key(t),JSON.stringify(s))})})}

const VIEWS={report,budget,check,quote};
function route(){const t=VIEWS[location.hash.slice(1)]?location.hash.slice(1):'report';document.querySelectorAll('.tabs a').forEach(a=>a.classList.toggle('on',a.dataset.t===t));
 $('hint').textContent=(cu.성함?cu.성함+' 님 정보가 채워져 있습니다. ':'빈 양식입니다. 고객관리에서 고객을 고르고 들어오면 자동으로 채워집니다. ')+'칸을 눌러 바로 고칠 수 있고, 적은 내용은 이 기기에 자동 저장됩니다. 다 쓰면 [인쇄 · PDF 저장] → "PDF로 저장"을 골라 고객에게 보내세요.';
 VIEWS[t]();document.title={quote:'견적서',report:'현장 사전분석',budget:'예산 제안서',check:'현장 진단표'}[t]+(cu.성함?' - '+cu.성함:'')+' | 옥션테리어하우징'}
window.addEventListener('hashchange',route);$('print').onclick=()=>window.print();route();
})();
