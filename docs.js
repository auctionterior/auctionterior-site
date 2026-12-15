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
function survey(){$('doc').innerHTML=`
 <div class="head"><h1>사전 설문지</h1>${BRAND}</div>
 <p class="small">상담 전에 아래 내용을 알려주시면 원하시는 방향에 맞춰 더 정확하게 안내드릴 수 있습니다. 모르는 항목은 비워 두셔도 괜찮습니다.</p>
 <table><tr><th>성함</th><td>${inp('name',cu.성함)}</td><th>연락처</th><td>${inp('phone',cu.연락처)}</td></tr><tr><th>공사 주소</th><td colspan="3">${inp('addr',cu.지역)}</td></tr><tr><th>공간 · 평수</th><td>${inp('space',[cu.공간,cu.평수&&cu.평수+'평'].filter(Boolean).join(' · '))}</td><th>준공(입주) 연도</th><td>${inp('year','','예: 2005년')}</td></tr></table>
 ${commercial?`
 <h2>1. 사업 정보</h2><div class="q">업종 · 콘셉트</div><input class="line" data-k="biz" placeholder="예: 디저트 카페, 20~30대 대상">
 <div class="q">오픈 목표일</div><input class="line" data-k="open">
 <div class="q">임대차 조건 (원상복구 의무, 공사 가능 기간·시간)</div><textarea class="line" data-k="lease"></textarea>
 <div class="q">꼭 필요한 시설</div>${opts('need',['주방(화구·후드)','화장실','창고','좌석 수 확보','테라스','간판','방음'])}`:`
 <h2>1. 가족과 생활</h2><div class="q">함께 사는 가족</div><input class="line" data-k="family" placeholder="예: 부부 + 자녀 2 (7세, 6세), 반려동물 1">
 <div class="q">입주(이사) 예정일</div><input class="line" data-k="movein">
 <div class="q">공사 기간 중 거주</div>${opts('live',['다른 곳에 거주','짐 보관 필요','거주하면서 부분 공사'],'radio')}`}
 <h2>2. 원하는 분위기</h2>${opts('style',['모던·심플','따뜻한 우드','화이트·밝은 톤','호텔·고급스러운','빈티지','미니멀','아직 모르겠음'])}
 <div class="q">참고하고 싶은 사진·링크 (저희 시공사례 중 마음에 드는 곳도 좋아요)</div><textarea class="line" data-k="ref"></textarea>
 <h2>3. 공사 범위</h2><div class="q">꼭 바꾸고 싶은 곳</div>${opts('change',commercial?['전체','바닥','벽·천장','조명','주방','화장실','출입구·파사드','가구']:['전체','주방','욕실','바닥','도배·도장','샷시','조명','현관','붙박이장','발코니 확장'])}
 <div class="q">그대로 두고 싶은 곳 · 꼭 유지할 가구/가전</div><textarea class="line" data-k="keep"></textarea>
 <div class="q">지금 가장 불편한 점</div><textarea class="line" data-k="pain" placeholder="예: 수납이 부족하다, 욕실 곰팡이, 겨울에 춥다"></textarea>
 <h2>4. 예산과 일정</h2><table><tr><th>예산</th><td>${inp('budget',cu.예산)}</td><th>희망 시기</th><td>${inp('timing',cu.희망시기)}</td></tr><tr><th>가장 중요한 것</th><td colspan="3">${opts('prio',['예산 안에서','디자인 완성도','공사 기간','자재 품질','사후 관리'])}</td></tr></table>
 <h2>5. 현장 방문</h2><div class="q">현장 방문(실측) 가능한 날짜·시간</div><input class="line" data-k="visit">
 <div class="q">관리사무소 공사 규정 (알고 계신 경우)</div><input class="line" data-k="rule" placeholder="예: 평일 9~17시, 동의서 필요">
 <p class="small" style="margin-top:18px">작성해 주신 내용은 상담과 견적 안내에만 사용합니다. 감사합니다. - 옥션테리어하우징</p>`;
 persist('survey')}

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
  const ev=el.type==='checkbox'||el.type==='radio'?'change':'input';el.addEventListener(ev,()=>{document.querySelectorAll('#doc [data-k]').forEach(x=>{s[x.dataset.k]=x.type==='checkbox'||x.type==='radio'?x.checked:x.value});localStorage.setItem(key(t),JSON.stringify(s))})})}

const VIEWS={quote,survey,check};
function route(){const t=VIEWS[location.hash.slice(1)]?location.hash.slice(1):'quote';document.querySelectorAll('.tabs a').forEach(a=>a.classList.toggle('on',a.dataset.t===t));
 $('hint').textContent=(cu.성함?cu.성함+' 님 정보가 채워져 있습니다. ':'빈 양식입니다. 고객관리에서 고객을 고르고 들어오면 자동으로 채워집니다. ')+'칸을 눌러 바로 고칠 수 있고, 적은 내용은 이 기기에 자동 저장됩니다. 다 쓰면 [인쇄 · PDF 저장] → "PDF로 저장"을 골라 고객에게 보내세요.';
 VIEWS[t]();document.title={quote:'견적서',survey:'사전 설문지',check:'현장 진단표'}[t]+(cu.성함?' - '+cu.성함:'')+' | 옥션테리어하우징'}
window.addEventListener('hashchange',route);$('print').onclick=()=>window.print();route();
})();
