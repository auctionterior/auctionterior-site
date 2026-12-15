// 옥션테리어하우징 고객관리 앱: 목록 → 고객 상세(전화·문자·상태·연락기록·자료 만들기)
(()=>{'use strict';
const $=id=>document.getElementById(id);
const PREVIEW=/\.pages\.dev$|^localhost$|^127\./.test(location.hostname);
const STATUS=['신규','연락완료','상담예정','견적발송','계약','보류','실패'];
const ACTIVE=['신규','연락완료','상담예정','견적발송'];
let items=[],demo=false,filter='진행중',todayOnly=false,cur=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2200)};
const ymd=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const today=()=>ymd(new Date());
const daysAgo=s=>{if(!s)return null;const a=new Date(String(s).slice(0,10)+'T00:00:00'),b=new Date(today()+'T00:00:00');return Math.round((b-a)/86400000)};
const tel=s=>String(s||'').replace(/[^0-9]/g,'');
const COMPANY='옥션테리어하우징 박정훈';

/* ---------- 서버 ---------- */
async function post(url,body){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok||d.ok===false){const e=Error(d.error||'요청 실패');e.status=r.status;throw e}return d}
async function api(action,extra={}){
 if(demo)return demoApi(action,extra);
 return post('/api/crm',{action,...extra});
}
/* ---------- 미리보기용 예시 고객 ---------- */
function sample(){const d=n=>{const x=new Date();x.setDate(x.getDate()-n);return ymd(x)};const t=(n,h)=>d(n)+' '+h;
 return [
 {접수번호:'D1',접수일시:t(0,'10:12'),등급:'A',등급근거:'예산 3천~5천만원 · 시기 1~3개월 이내 · 지역 용인시 수지구',상태:'신규',성함:'김민지',연락처:'010-1234-5678',공간:'아파트',시공범위:'전체 리모델링',평수:'32',지역:'용인시 수지구 풍덕천동',예산:'3천~5천만원',희망시기:'1~3개월 이내',알게된경로:'네이버 검색',문의내용:'준공 20년 된 아파트 전체 리모델링 원해요. 2월 말 입주 예정입니다.',연락기록:''},
 {접수번호:'D2',접수일시:t(0,'08:40'),등급:'B',등급근거:'예산 1천~3천만원 · 시기 3~6개월 이내 · 지역 남양주시',상태:'신규',성함:'이정우',연락처:'010-2222-3333',공간:'빌라·주택',시공범위:'부분 시공',평수:'18',지역:'남양주시 와부읍',예산:'1천~3천만원',희망시기:'3~6개월 이내',알게된경로:'인스타그램',문의내용:'주방이랑 욕실만 바꾸고 싶어요.',연락기록:''},
 {접수번호:'D3',접수일시:t(4,'15:20'),등급:'A',등급근거:'예산 5천만~1억원 · 시기 1개월 이내 · 지역 성남시 분당구',상태:'견적발송',성함:'박서연',연락처:'010-4444-5555',공간:'카페·음식점',시공범위:'전체 리모델링',평수:'25',지역:'성남시 분당구 정자동',예산:'5천만~1억원',희망시기:'1개월 이내',알게된경로:'네이버 블로그',문의내용:'카페 창업 예정, 3월 오픈 목표',견적발송일:d(3),'견적금액(만원)':'6800',연락기록:t(3,'')+' 견적서 메일 발송\n'+t(4,'')+' 현장 실측 완료'},
 {접수번호:'D4',접수일시:t(2,'19:05'),등급:'B',등급근거:'예산 미정 · 시기 1~3개월 이내 · 지역 서울 송파구',상태:'상담예정',성함:'최윤호',연락처:'010-6666-7777',공간:'사무실',시공범위:'상담 후 결정',평수:'40',지역:'서울 송파구 문정동',예산:'미정',희망시기:'1~3개월 이내',알게된경로:'지인 소개',문의내용:'사무실 이전, 회의실 2개 필요',다음연락일:d(0),연락기록:t(1,'')+' 통화 · 금요일 현장 방문 약속'},
 {접수번호:'D5',접수일시:t(9,'11:00'),등급:'C',등급근거:'예산 1천만원 미만 · 시기 미정 · 지역 하남시',상태:'보류',성함:'정하늘',연락처:'010-8888-9999',공간:'아파트',시공범위:'부분 시공',평수:'24',지역:'하남시',예산:'1천만원 미만',희망시기:'미정',알게된경로:'네이버 검색',문의내용:'도배·장판만',결과사유:'예산 부족, 내년 봄 재문의 예정',연락기록:t(8,'')+' 통화 · 내년 봄에 다시 연락 주시기로'},
 {접수번호:'D6',접수일시:t(20,'14:30'),등급:'A',등급근거:'예산 3천~5천만원 · 시기 1개월 이내',상태:'계약',성함:'한지수',연락처:'010-1111-0000',공간:'아파트',시공범위:'전체 리모델링',평수:'28',지역:'용인시 기흥구',예산:'3천~5천만원',희망시기:'1개월 이내',알게된경로:'네이버 블로그',문의내용:'',견적발송일:d(15),'견적금액(만원)':'4200','계약금액(만원)':'4050',연락기록:t(12,'')+' 계약 완료'},
 ]}
function demoApi(action,{id,fields,log}={}){
 if(action==='list'){const s=localStorage.getItem('crm-demo');return {ok:true,items:s?JSON.parse(s):sample()}}
 if(action==='update'){const it=items.find(x=>x.접수번호===id);Object.assign(it,fields);if(fields.상태==='견적발송'&&!it.견적발송일)it.견적발송일=today();if(log){const n=new Date();it.연락기록=(String(n.getMonth()+1).padStart(2,'0')+'/'+String(n.getDate()).padStart(2,'0')+' '+String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0'))+' '+log+(it.연락기록?'\n'+it.연락기록:'')}localStorage.setItem('crm-demo',JSON.stringify(items));return {ok:true,item:it}}
 if(action==='create'){const it={...fields,접수번호:'N'+Date.now(),접수일시:today()+' '+new Date().toTimeString().slice(0,5),등급:'B',등급근거:'직접 등록',상태:'신규',연락기록:'앱에서 직접 등록'};items.unshift(it);localStorage.setItem('crm-demo',JSON.stringify(items));return {ok:true,id:it.접수번호}}
}

/* ---------- 화면 전환 ---------- */
function show(v,title){['login','list','detail','form'].forEach(x=>$(x).hidden=x!==v);$('title').textContent=title||'고객관리';$('back').hidden=v==='list'||v==='login';$('refresh').hidden=v!=='list';window.scrollTo(0,0)}
$('back').onclick=()=>{history.state?history.back():(show('list'),renderList())};
window.onpopstate=()=>{show('list');renderList()};
function go(v,title){history.pushState({v},'');show(v,title)}

/* ---------- 목록 ---------- */
const needsCall=it=>ACTIVE.includes(it.상태)&&(it.상태==='신규'||(it.다음연락일&&daysAgo(it.다음연락일)>=0)||(it.상태==='견적발송'&&it.견적발송일&&daysAgo(it.견적발송일)>=3));
const TABS={'진행중':it=>ACTIVE.includes(it.상태),'신규':it=>it.상태==='신규','견적발송':it=>it.상태==='견적발송','계약':it=>it.상태==='계약','보류·실패':it=>['보류','실패'].includes(it.상태),'전체':()=>true};
function renderList(){
 const calls=items.filter(needsCall).length,newN=items.filter(x=>x.상태==='신규').length;
 const m=today().slice(0,7),month=items.filter(x=>String(x.접수일시).startsWith(m));
 $('today').innerHTML=`<button id="tToday" class="${todayOnly?'on':''}"><b>${calls}</b><small>오늘 연락할 고객</small></button><button id="tNew"><b>${newN}</b><small>새 문의</small></button><button id="tMonth"><b>${month.filter(x=>x.상태==='계약').length}/${month.length}</b><small>이번 달 계약/문의</small></button>`;
 $('tToday').onclick=()=>{todayOnly=!todayOnly;renderList()};$('tNew').onclick=()=>{todayOnly=false;filter='신규';renderList()};$('tMonth').onclick=()=>{todayOnly=false;filter='전체';renderList()};
 $('tabs').innerHTML=Object.keys(TABS).map(k=>`<button data-k="${k}" class="${!todayOnly&&k===filter?'on':''}">${k} ${items.filter(TABS[k]).length}</button>`).join('');
 $('tabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{filter=b.dataset.k;todayOnly=false;renderList()});
 const q=$('q').value.trim();
 let list=items.filter(todayOnly?needsCall:TABS[filter]);
 if(q)list=list.filter(x=>[x.성함,x.연락처,x.지역,x.공간,x.문의내용].join(' ').includes(q));
 const rank={A:0,B:1,C:2};
 if(todayOnly||filter==='진행중')list.sort((a,b)=>(needsCall(b)-needsCall(a))||((rank[a.등급]??3)-(rank[b.등급]??3)));
 $('items').innerHTML=list.length?list.map(it=>{const n=daysAgo(it.접수일시);const due=needsCall(it);
  const why=it.상태==='신규'?'첫 연락 필요':it.다음연락일&&daysAgo(it.다음연락일)>=0?'약속한 연락일':it.상태==='견적발송'?'견적 후 '+daysAgo(it.견적발송일)+'일':'';
  return `<button class="item" data-id="${esc(it.접수번호)}"><span class="grade g-${esc(it.등급)}">${esc(it.등급||'-')}</span><span class="main"><span class="name">${esc(it.성함)}</span><div class="sub">${esc([it.공간,it.평수&&it.평수+'평',it.지역].filter(Boolean).join(' · '))}<br>${esc(it.예산)} · ${esc(it.희망시기)}</div>${due?`<div class="sub due">● ${why}</div>`:''}</span><span class="side"><span class="st st-${esc(it.상태)}">${esc(it.상태)}</span><br>${n===0?'오늘':n+'일 전'}</span></button>`}).join(''):'<div class="empty">해당하는 고객이 없습니다.</div>';
 $('items').querySelectorAll('.item').forEach(b=>b.onclick=()=>openDetail(b.dataset.id));
}
$('q').oninput=renderList;
$('refresh').onclick=()=>load(true);

/* ---------- 문자 틀 ---------- */
function smsTemplates(it){const n=it.성함||'고객';return [
 ['부재중 첫 연락',`안녕하세요 ${n}님, ${COMPANY}입니다. 홈페이지 상담 신청 확인하고 연락드렸는데 통화가 어려우셨네요. 편하신 시간 알려주시면 다시 전화드리겠습니다.`],
 ['상담·실측 일정 확인',`안녕하세요 ${n}님, ${COMPANY}입니다. 말씀 나눈 대로 ○월 ○일 ○시에 현장 방문드리겠습니다. 관리사무소 공사 규정이 있으면 미리 알려주시면 도움이 됩니다.`],
 ['사전 설문 부탁',`${n}님, 상담 전에 원하시는 분위기와 꼭 바꾸고 싶은 곳을 미리 알면 훨씬 정확한 안내가 가능합니다. 보내드린 질문지 편하실 때 답 부탁드립니다. - ${COMPANY}`],
 ['견적서 보냄',`${n}님, 요청하신 견적서 보내드렸습니다. 항목별로 궁금하신 점 있으시면 언제든 연락 주세요. - ${COMPANY}`],
 ['견적 후 3일',`안녕하세요 ${n}님, ${COMPANY}입니다. 보내드린 견적 검토해 보셨을까요? 조정이 필요한 부분이 있으면 편하게 말씀 주세요.`],
 ['견적 후 7일',`${n}님, 일정 확정 전에 한 번 더 여쭙습니다. 공사 시기가 정해지시면 자재 수급과 일정 잡는 데 여유가 있도록 미리 알려주시면 감사하겠습니다. - ${COMPANY}`],
 ['정중한 안내(C등급)',`${n}님, 문의 감사드립니다. 말씀하신 조건으로는 저희가 만족스러운 결과를 드리기 어려울 것 같아 솔직하게 말씀드립니다. 나중에 계획이 바뀌시면 언제든 다시 연락 주세요. - ${COMPANY}`],
]}
const smsLink=(it,body)=>'sms:'+tel(it.연락처)+'?&body='+encodeURIComponent(body);

/* ---------- 상세 ---------- */
function openDetail(id){cur=items.find(x=>x.접수번호===id);if(!cur)return;go('detail',cur.성함+' 님');renderDetail()}
function renderDetail(){const it=cur,root=$('detail');
 const logs=String(it.연락기록||'').split('\n').filter(Boolean);
 root.innerHTML=`
 <div class="card pad"><div class="hero"><span class="grade g-${esc(it.등급)}">${esc(it.등급||'-')}</span><div><h2>${esc(it.성함)}</h2><div class="muted">${esc(it.연락처)} · ${esc(it.알게된경로||'경로 미선택')} · ${esc(String(it.접수일시).slice(0,16))}</div></div></div>
  <div class="calls"><a class="tel" id="call" href="tel:${tel(it.연락처)}">📞 전화하기</a><a class="sms" href="#sms" id="smsBtn">💬 문자 보내기</a></div>
  <p class="muted" style="margin:10px 0 0">${esc(it.등급근거||'')}</p></div>
 <div class="card pad" id="smsBox" hidden><h3>문자 틀 고르기</h3><p class="muted">누르면 휴대폰 문자 앱이 열립니다. ○ 부분만 고쳐서 보내세요.</p>${smsTemplates(it).map(([t,b],i)=>`<div class="tpl"><b>${esc(t)}</b><br>${esc(b)}<br><a href="${smsLink(it,b)}" data-t="${esc(t)}">문자 앱으로 보내기 ›</a></div>`).join('')}</div>
 <div class="card pad"><h3>진행 상태</h3><div class="chips" id="stChips">${STATUS.map(s=>`<button data-s="${s}" class="${s===it.상태?'on':''}">${s}</button>`).join('')}</div>
  <h3 style="margin-top:16px">등급</h3><div class="chips" id="grChips">${['A','B','C'].map(g=>`<button data-g="${g}" class="${g===it.등급?'on':''}">${g}</button>`).join('')}</div>
  <label>다음 연락일 <input type="date" id="next" value="${esc(String(it.다음연락일||'').slice(0,10))}"></label></div>
 <div class="card pad"><h3>연락 기록</h3><div class="quick">${['통화함','부재중','문자 보냄','상담 예약','현장 실측','견적 보냄','계약금 입금'].map(q=>`<button data-q="${q}">${q}</button>`).join('')}</div>
  <div class="logrow"><input id="logText" placeholder="통화 내용을 짧게 적어 두세요"><button class="primary" id="logAdd">저장</button></div>
  <ul class="log">${logs.map(l=>`<li>${esc(l)}</li>`).join('')||'<li class="muted">아직 기록이 없습니다.</li>'}</ul></div>
 <div class="card pad"><h3>고객에게 보낼 자료 만들기</h3><div class="docs"><a href="docs.html#quote" data-doc="quote"><b>🧾</b>견적서</a><a href="docs.html#survey" data-doc="survey"><b>📝</b>사전 설문지</a><a href="docs.html#check" data-doc="check"><b>🔍</b>현장 진단표</a></div><p class="muted">이 고객 정보가 자동으로 채워집니다. 인쇄하거나 PDF로 저장해서 보내세요.</p></div>
 <div class="card pad"><h3>고객 정보</h3><dl class="info"><dt>공간</dt><dd>${esc([it.공간,it.시공범위].filter(Boolean).join(' · '))}</dd><dt>평수</dt><dd>${esc(it.평수||'-')}</dd><dt>지역</dt><dd>${esc(it.지역)}</dd><dt>예산</dt><dd>${esc(it.예산)}</dd><dt>희망시기</dt><dd>${esc(it.희망시기)}</dd><dt>문의 내용</dt><dd>${esc(it.문의내용||'-')}</dd></dl></div>
 <div class="card pad"><h3>견적·결과</h3><div class="two"><label>견적금액(만원)<input id="qAmt" inputmode="numeric" value="${esc(it['견적금액(만원)']||'')}"></label><label>계약금액(만원)<input id="cAmt" inputmode="numeric" value="${esc(it['계약금액(만원)']||'')}"></label></div>
  <label>견적 보낸 날 <input type="date" id="qDate" value="${esc(String(it.견적발송일||'').slice(0,10))}"></label>
  <label>보류·실패 이유 (나중에 분석에 씁니다)<input id="why" value="${esc(it.결과사유||'')}" placeholder="예: 예산 차이, 타업체 계약, 일정 연기"></label>
  <label>메모<textarea id="memo" rows="3">${esc(it.메모||'')}</textarea></label>
  <button class="primary wide" id="saveInfo">견적·결과 저장</button></div>`;
 $('smsBtn').onclick=e=>{e.preventDefault();$('smsBox').hidden=!$('smsBox').hidden;if(!$('smsBox').hidden)$('smsBox').scrollIntoView({behavior:'smooth'})};
 root.querySelectorAll('.tpl a').forEach(a=>a.addEventListener('click',()=>save({},'문자: '+a.dataset.t,true)));
 $('call').addEventListener('click',()=>{if(cur.상태==='신규')setTimeout(()=>save({상태:'연락완료'},'전화 걸기',true),300)});
 $('stChips').querySelectorAll('button').forEach(b=>b.onclick=()=>{const s=b.dataset.s;if(s===cur.상태)return;save({상태:s},'상태 → '+s)});
 $('grChips').querySelectorAll('button').forEach(b=>b.onclick=()=>save({등급:b.dataset.g},'등급 → '+b.dataset.g));
 $('next').onchange=e=>save({다음연락일:e.target.value},e.target.value?'다음 연락일 '+e.target.value:'');
 root.querySelectorAll('.quick button').forEach(b=>b.onclick=()=>{$('logText').value=b.dataset.q+' · ';$('logText').focus()});
 $('logAdd').onclick=()=>{const v=$('logText').value.trim().replace(/ · $/,'');if(v)save({},v)};
 $('saveInfo').onclick=()=>save({'견적금액(만원)':$('qAmt').value.trim(),'계약금액(만원)':$('cAmt').value.trim(),견적발송일:$('qDate').value,결과사유:$('why').value.trim(),메모:$('memo').value},'견적·결과 수정');
 root.querySelectorAll('[data-doc]').forEach(a=>a.onclick=()=>{sessionStorage.setItem('crm-doc-customer',JSON.stringify(cur))});
}
let saving=false;
async function save(fields,log,quiet){if(saving)return;saving=true;try{const d=await api('update',{id:cur.접수번호,fields,log});const i=items.findIndex(x=>x.접수번호===cur.접수번호);items[i]=cur=Object.assign(cur,d.item||{});if(!quiet){renderDetail();toast('저장했습니다')}}catch(e){toast('저장 실패: '+e.message)}finally{saving=false}}

/* ---------- 직접 등록 ---------- */
$('add').onclick=()=>{document.querySelectorAll('#form [data-f]').forEach(el=>el.value=el.tagName==='SELECT'?el.options[0].value:'');go('form','문의 직접 등록')};
$('saveNew').onclick=async()=>{const f={};document.querySelectorAll('#form [data-f]').forEach(el=>f[el.dataset.f]=el.value.trim());if(!f.성함||!tel(f.연락처))return toast('성함과 연락처는 꼭 적어 주세요');
 const map={성함:'name',연락처:'phone',공간:'space',평수:'size',지역:'region',예산:'budget',희망시기:'timing',알게된경로:'source',문의내용:'message'};const g={};Object.entries(map).forEach(([k,v])=>g[v]=f[k]);
 try{await api('create',{fields:demo?f:g});toast('등록했습니다');history.back();await load(true)}catch(e){toast('등록 실패: '+e.message)}};

/* ---------- 시작 ---------- */
async function load(manual){try{const d=await api('list');items=d.items||[];renderList();if(manual)toast('최신 목록입니다')}catch(e){if(e.status===401){show('login');return}if(PREVIEW&&e.status===503){startDemo();return}toast(e.message)}}
function startDemo(){demo=true;$('demo').hidden=false;show('list');load()}
$('doLogin').onclick=async()=>{try{await post('/api/login',{username:$('u').value.trim(),password:$('p').value});$('p').value='';show('list');load()}catch(e){$('loginMsg').textContent='로그인 실패: '+e.message}};
$('p').addEventListener('keydown',e=>{if(e.key==='Enter')$('doLogin').click()});
(async()=>{let auth=false;try{auth=(await (await fetch('/api/session',{credentials:'same-origin'})).json()).authenticated}catch{}
 if(auth){show('list');load()}else if(PREVIEW)startDemo();else show('login')})();
})();
