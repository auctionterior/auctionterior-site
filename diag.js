// 고객용 온라인 사전진단서 (옥션테리어하우징 자체 문항)
// 한 화면에 한 묶음씩. 다 쓰면 /api/inquiry 로 보내고, 고객관리 앱의 해당 고객 칸에 자동으로 들어갑니다.
(()=>{'use strict';
const P=new URLSearchParams(location.search),KEY=P.get('k')||'',root=document.getElementById('dg');
let shop=P.get('t')==='shop';
const A={};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// q: {k:답 이름, q:질문, d:설명, type:'one'|'many'|'text'|'long', o:[보기], max, req}
const HOME=[
 {h:'공사 전에 꼭 할 것과 안 해도 될 것을 가려 드리기 위한 질문입니다',intro:true,d:'옥션테리어하우징은 예쁜 사진보다 매일 살기 편한 공간을 먼저 생각합니다.\n편하게 답해 주시면, 미팅 전에 고객님 집에 맞춘 방향을 먼저 정리해서 보내드립니다.\n3~5분이면 끝납니다.'},
 {h:'1. 지금 어디쯤 계신가요',qs:[
  {k:'집 상황',q:'공사하실 집은 지금 어떤 상황인가요?',type:'one',o:['이미 계약(매매·임대)을 마쳤어요','곧 계약할 예정이고, 공사가 되는지 알아보는 중이에요','지금 살고 있는 집을 고치고 싶어요','아직 집을 보는 중이에요']},
  {k:'공사 범위',q:'생각하시는 공사 범위는요?',type:'one',o:['집 전체를 고치는 전체 리모델링','주방·욕실 등 주요 공간만','도배·바닥·필름 같은 마감 위주','아직 모르겠어요. 상담하고 정하고 싶어요']},
  {k:'범위 정하는 방식',q:'공사 범위는 어떻게 정하고 싶으세요?',type:'one',o:['전문가가 보고 꼭 할 곳과 안 해도 될 곳을 가려 주면 좋겠어요','제가 정한 범위 안에서만 하고 싶어요','기준이 없어서 무엇이 맞는지 모르겠어요']}]},
 {h:'2. 누가 사시나요',qs:[
  {k:'가족',q:'이 집에서 함께 사실 분은요? (여러 개 선택)',type:'many',o:['혼자','부부','부부와 자녀','부모님과 함께','반려동물','기타']},
  {k:'자녀 나이',q:'자녀가 있다면 나이를 알려주세요 (예: 7살, 4살)',type:'text',d:'아이 나이에 따라 필요한 게 달라집니다. 어릴 땐 안전과 장난감 수납, 초등학생은 놀이와 공부의 균형, 중·고등학생은 혼자 집중할 공간이 중요해요.'},
  {k:'가장 오래 머무는 공간',q:'새 집에서 가족이 가장 오래 머물 곳은 어디인가요?',type:'one',o:['거실 (모여서 쉬고 TV 보는 곳)','주방·식탁 (밥 먹고 이야기하고 일도 하는 곳)','아이방 (놀고 공부하는 곳)','안방 (오롯이 쉬는 곳)','서재·작업방 (재택근무·취미)']}]},
 {pause:true,d:'디자인보다 가족과 생활을 먼저 여쭤보는 이유가 있어요.\n인테리어는 사진 한 장이 아니라 매일 반복되는 생활 속에서 편해야 하니까요.\n다음은 지금 집에서 가장 불편한 순간에 대한 질문입니다.'},
 {h:'3. 지금 무엇이 불편하신가요',qs:[
  {k:'불편한 장면',q:'어제 하루 집에서 가장 불편했던 순간을 떠올려 보세요. (최대 2개)',type:'many',max:2,o:['물건 둘 곳이 없어서 늘 어수선해요','요리·집안일 할 때 동선이 꼬여서 지쳐요','아이가 놀기에 위험한 곳이 신경 쓰여요','방은 있는데 쓰임이 애매해서 창고가 됐어요','집이 어둡고 답답해서 쉬어도 쉰 것 같지 않아요','겨울에 춥거나 결로·곰팡이가 생겨요']},
  {k:'불편한 이유',q:'그 불편함은 왜 생긴다고 느끼세요?',type:'one',o:['구조가 우리 가족 생활과 맞지 않아요','수납 설계가 부족해요','마감과 설비가 낡았어요','가족이나 생활 방식이 바뀌었어요','잘 모르겠어요. 전문가 판단이 필요해요']},
  {k:'이대로 몇 년 가면',q:'이 불편함이 몇 년 더 이어진다면 어떨 것 같으세요?',type:'one',o:['매일 쌓이는 피로가 클 것 같아요','진작 고칠 걸 하고 후회할 것 같아요','익숙해져서 그럭저럭 지낼 것 같아요']},
  {k:'가장 피하고 싶은 일',q:'이번 공사에서 가장 피하고 싶은 일은 무엇인가요?',type:'one',o:['큰돈을 들였는데 살아보니 여전히 불편한 것','원했던 분위기가 제대로 안 나오는 것','처음엔 싸게 부르고 공사 중에 추가금이 계속 붙는 것','공사 후 하자가 생겼는데 연락이 잘 안 되는 것','업체마다 말이 달라 끝까지 기준을 못 잡는 것']}]},
 {pause:true,d:'예산을 많이 쓴다고 꼭 만족이 커지지는 않아요.\n어떤 집은 더 써야 오래 만족하고, 어떤 집은 오히려 공사를 덜어내야 결과가 좋습니다.\n첫 미팅에서 예산과 시간을 헛쓰지 않도록, 돈 이야기를 조금만 여쭐게요.'},
 {h:'4. 예산은 어떻게 쓰고 싶으세요',qs:[
  {k:'예산',q:'가구·가전을 빼고, 순수 공사 예산은 어느 정도인가요?',d:'솔직하게 알려주시면 필요 없는 공사를 미리 덜어낸 안을 만들어 드릴 수 있어요.',type:'one',o:['2천만 원 미만','2천~3천만 원','3천~5천만 원','5천~7천만 원','7천만~1억 원','1억 원 이상','아직 기준이 없어요. 상담 후 정하고 싶어요']},
  {k:'꼭 지키고 싶은 것',q:'예산이 빠듯해도 이것만은 꼭 지키고 싶다는 것은요?',type:'one',o:['우리 집만의 확실한 디자인','살림이 싹 정리되는 수납과 동선','오래 하자 없이 사는 설비·자재 품질','아이 안전과 친환경 자재']},
  {k:'줄여도 되는 것',q:'반대로 예산에 맞춰 줄이거나 뺄 수 있는 것은요?',type:'one',o:['보이는 마감재 등급 (디자인은 양보 가능)','잘 안 쓰는 방·발코니 공사','맞춤 가구 비용','지금은 다 중요해서 모르겠어요']},
  {k:'돈 쓰는 방식',q:'이번 공사비는 어떻게 쓰고 싶으세요?',type:'one',o:['쓸 곳엔 확실히 쓰고, 뺄 곳은 확실히 빼고 싶어요','품질이 조금 낮아도 최저가로 하고 싶어요','적정한 값을 내더라도 추가금 없이 투명하게 하고 싶어요']}]},
 {h:'5. 미팅에서 무엇을 듣고 싶으세요',qs:[
  {k:'미팅에서 듣고 싶은 것',q:'첫 미팅에서 가장 확실히 듣고 싶은 것은요? (최대 2개)',type:'many',max:2,o:['우리 집에 꼭 필요한 공사와 안 해도 되는 공사','원하는 분위기를 실패 없이 만드는 방법','가족과 아이 나이에 맞춘 동선','다른 업체 견적서를 비교하는 기준','기타']},
  {k:'공사 후 대응',q:'업체를 고를 때 공사 후 대응은 얼마나 중요하세요?',type:'one',o:['매우 중요해요. 끝난 뒤까지 믿을 수 있어야 해요','중요해요. 문제가 생기면 연락이 잘 되면 좋겠어요','아직 깊게 생각 안 해봤어요','가격과 디자인이 먼저예요']},
  {k:'참고 사진',q:'마음에 드는 사진 링크나 자주 보는 채널, 원하는 분위기를 적어 주세요',type:'long',d:'링크도 좋고 "밝은 톤에 우드 포인트"처럼 글로 적어 주셔도 됩니다.'},
  {k:'생활 특이사항',q:'꼭 알아줬으면 하는 생활 습관이 있나요? (건너뛰어도 됩니다)',type:'long',d:'예: 아이 물건이 많아요 / 재택근무를 자주 해요 / 부모님이 자주 오세요 / 요리를 많이 해요'},
  {k:'이 집의 의미',q:'마지막으로, 이번에 고칠 집은 고객님께 어떤 의미인가요?',type:'long'}]},
 {h:'6. 집 정보와 연락처',contact:true,qs:[
  {k:'단지·현장',q:'공사하실 곳의 단지명과 동을 알려주세요',type:'text',d:'예: OO아파트 101동. 미팅 전에 단지 특성을 미리 확인해 드립니다.'},
  {k:'평수',q:'평수 (예: 34평 / 84㎡)',type:'text'},
  {k:'희망 시기',q:'입주나 공사 시작을 원하시는 때, 꼭 맞춰야 하는 날짜가 있다면 함께 적어 주세요',type:'text',d:'예: 2월 말 이사, 3월 10일 전세 만기'},
  {k:'집 상태',q:'지금 그 집은 어떤 상태인가요?',type:'one',o:['살고 있어요 (살면서 공사)','비어 있어요','아직 입주 전이에요']}]}
];
const SHOP=[
 {h:'오픈 일정과 예산에 맞는 공사 방향을 미리 잡기 위한 질문입니다',intro:true,d:'매장 공사는 디자인보다 일정이 먼저입니다.\n편하게 답해 주시면 미팅 전에 오픈일 기준 착공 마감일과 예산 배분안을 먼저 정리해 드립니다.\n3~5분이면 끝납니다.'},
 {h:'1. 일정부터 여쭐게요',qs:[
  {k:'오픈 목표일',q:'오픈 목표일은 언제인가요?',type:'text',req:true,d:'예: 2027년 3월 2일'},
  {k:'임대료 시작일',q:'임대료(또는 무상 기간 종료)는 언제부터 나가나요?',type:'text'},
  {k:'임대 진행',q:'임대차 계약은 어디까지 됐나요?',type:'one',o:['계약 끝났어요','곧 계약해요','점포를 보는 중이에요']},
  {k:'오픈이 밀리면',q:'오픈이 늦어지면 가장 걱정되는 것은요?',type:'one',o:['월세만 나가는 기간','미리 잡은 직원·홍보 일정','계절 성수기를 놓치는 것','크게 걱정 안 돼요']}]},
 {h:'2. 어떤 가게인가요',qs:[
  {k:'업종',q:'업종과 콘셉트를 알려주세요',type:'text',d:'예: 디저트 카페, 20~30대 손님'},
  {k:'목표 손님',q:'주로 오실 손님과 머무는 방식은요?',type:'one',o:['빨리 사서 나가는 손님 (회전 중심)','오래 머무는 손님 (체류 중심)','예약·상담 손님','섞여 있어요']},
  {k:'이전 업종',q:'그 자리에 전에 있던 업종은요? (설비를 살릴 수 있는지 봅니다)',type:'text'},
  {k:'설비 확인',q:'급배기·전기 용량·화장실을 확인해 보셨나요?',type:'many',o:['급배기(덕트) 확인함','전기 용량 확인함','화장실 위치 확인함','아직 확인 안 함']},
  {k:'좌석 수',q:'원하시는 좌석 수나 꼭 필요한 시설은요?',type:'text'}]},
 {pause:true,d:'매장은 돈을 많이 쓴다고 매출이 오르지 않습니다.\n손님이 보는 곳에 힘을 주고, 안 보이는 곳은 기본으로 가는 것이 보통 더 남아요.\n예산 이야기를 조금만 여쭐게요.'},
 {h:'3. 예산은 어떻게 쓰고 싶으세요',qs:[
  {k:'예산',q:'집기·장비를 빼고, 순수 공사 예산은 어느 정도인가요?',type:'one',o:['3천만 원 미만','3천~5천만 원','5천~8천만 원','8천만~1억 2천만 원','1억 2천만 원 이상','상담 후 정하고 싶어요']},
  {k:'꼭 지키고 싶은 것',q:'예산이 빠듯해도 꼭 힘을 주고 싶은 곳은요?',type:'one',o:['간판·입구 (지나가는 손님이 들어오게)','바·주방 동선 (일하기 편하게)','손님 자리와 조명 (사진이 잘 나오게)','공사 기간 (하루라도 빨리 오픈)']},
  {k:'줄여도 되는 것',q:'줄여도 되는 곳은요?',type:'one',o:['직원 공간 마감','천장 마감 (노출로 가도 됨)','맞춤 가구 (기성품 가능)','잘 모르겠어요']},
  {k:'가장 피하고 싶은 일',q:'이번 공사에서 가장 피하고 싶은 일은요?',type:'one',o:['오픈일이 밀리는 것','공사 중에 추가금이 계속 붙는 것','영업신고·허가에서 막히는 것','오픈 후 하자가 생겼는데 연락이 잘 안 되는 것','원했던 분위기가 안 나오는 것']}]},
 {h:'4. 점포 정보와 연락처',contact:true,qs:[
  {k:'단지·현장',q:'점포 주소나 건물명, 층을 알려주세요',type:'text',d:'예: OO빌딩 1층'},
  {k:'평수',q:'면적 (예: 25평 / 83㎡)',type:'text'},
  {k:'참고 사진',q:'원하는 분위기나 참고 매장이 있으면 적어 주세요',type:'long'}]}
];
let pages,pi=0;
function build(){pages=shop?SHOP:HOME;}
function view(){
 const p=pages[pi],total=pages.length;
 let h=`<div class="dg-bar"><span style="width:${Math.round(pi/(total-1)*100)}%"></span></div>`;
 if(p.intro){h+=`<div class="eyebrow">Pre-diagnosis</div><h1>옥션테리어하우징 사전진단서</h1><p class="dg-lead">${esc(p.h)}</p><p class="dg-d">${esc(p.d)}</p>
  <div class="dg-q"><div class="dg-ql">공사하실 곳은?</div><div class="dg-o">${['집 (아파트·빌라·주택)','매장·사무실'].map((o,i)=>`<label><input type="radio" name="kind" value="${i}" ${(shop?1:0)===i?'checked':''}><span>${o}</span></label>`).join('')}</div></div>`}
 else if(p.pause){h+=`<div class="dg-pause"><p>${esc(p.d)}</p></div>`}
 else{h+=`<h2>${esc(p.h)}</h2>`+p.qs.map(q=>qhtml(q)).join('');
  if(p.contact)h+=`<div class="dg-q"><div class="dg-ql">성함 *</div><input class="dg-in" id="nm" maxlength="30" value="${esc(A._name||'')}"></div><div class="dg-q"><div class="dg-ql">연락처 *</div><input class="dg-in" id="ph" type="tel" inputmode="tel" maxlength="20" placeholder="010-0000-0000" value="${esc(A._phone||'')}"></div>
  <div class="iq-privacy"><p><strong>개인정보 수집·이용 안내</strong></p><ul><li>수집 항목: 성함, 연락처, 공사 장소, 위 답변</li><li>이용 목적: 인테리어 상담과 미팅 자료 준비</li><li>보유 기간: 상담 종료 후 1년 (계약 시 관련 법령 기간)</li><li>동의하지 않으셔도 전화 상담은 가능합니다.</li></ul><label class="iq-agree"><input type="checkbox" id="ag"><span>동의합니다 *</span></label></div>`}
 h+=`<p class="iq-error" id="er" hidden></p><div class="dg-nav">${pi?'<button class="dg-prev" id="pv">이전</button>':''}<button class="iq-submit" id="nx">${pi===total-1?'제출하기':p.intro?'시작하기':'다음'}</button></div>`;
 root.innerHTML=h;window.scrollTo(0,0);
 root.querySelectorAll('[name=kind]').forEach(r=>r.onchange=()=>{shop=r.value==='1';build()});
 root.querySelectorAll('[data-k]').forEach(el=>el.addEventListener(el.type==='checkbox'||el.type==='radio'?'change':'input',()=>{const k=el.dataset.k,q=findQ(k);
  if(q.type==='many'){const c=[...root.querySelectorAll(`[data-k="${CSS.escape(k)}"]:checked`)];if(q.max&&c.length>q.max){el.checked=false;return}A[k]=c.map(x=>x.value).join(', ')}else A[k]=el.value}));
 if($('pv'))$('pv').onclick=()=>{pi--;view()};
 $('nx').onclick=go;
}
const $=id=>document.getElementById(id);
const findQ=k=>pages.flatMap(p=>p.qs||[]).find(q=>q.k===k);
function qhtml(q){const v=A[q.k]||'';let b='';
 if(q.type==='one'||q.type==='many')b=`<div class="dg-o${q.type==='many'?' many':''}">${q.o.map(o=>`<label><input type="${q.type==='one'?'radio':'checkbox'}" name="${esc(q.k)}" data-k="${esc(q.k)}" value="${esc(o)}" ${(q.type==='one'?v===o:v.split(', ').includes(o))?'checked':''}><span>${esc(o)}</span></label>`).join('')}</div>`;
 else if(q.type==='text')b=`<input class="dg-in" data-k="${esc(q.k)}" maxlength="200" value="${esc(v)}">`;
 else b=`<textarea class="dg-in" data-k="${esc(q.k)}" rows="3" maxlength="600">${esc(v)}</textarea>`;
 return `<div class="dg-q"><div class="dg-ql">${esc(q.q)}${q.req?' *':''}</div>${q.d?`<div class="dg-qd">${esc(q.d)}</div>`:''}${b}</div>`}
async function go(){const p=pages[pi],er=$('er');er.hidden=true;
 for(const q of p.qs||[])if(q.req&&!A[q.k]){er.textContent='"'+q.q+'"에 답해 주세요.';er.hidden=false;return}
 if(p.contact){A._name=$('nm').value.trim();A._phone=$('ph').value.trim();
  if(!A._name){er.textContent='성함을 적어 주세요.';er.hidden=false;return}
  if(!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(A._phone.replace(/\s/g,''))){er.textContent='연락처를 010-0000-0000 형식으로 적어 주세요.';er.hidden=false;return}
  if(!$('ag').checked){er.textContent='개인정보 수집·이용에 동의해 주셔야 제출할 수 있습니다.';er.hidden=false;return}}
 if(pi<pages.length-1){pi++;view();return}
 const answers={공간:shop?'매장·사무실':'집'};pages.flatMap(x=>x.qs||[]).forEach(q=>{if(A[q.k])answers[q.k]=A[q.k]});
 if(shop&&A['오픈 목표일'])answers['희망 시기']='오픈 '+A['오픈 목표일'];
 const btn=$('nx');btn.disabled=true;btn.textContent='보내는 중...';
 try{const r=await fetch('/api/inquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'diag',id:KEY,name:A._name,phone:A._phone,agree:true,answers})});const d=await r.json().catch(()=>({}));if(!r.ok||!d.ok)throw Error(d.error);
  root.innerHTML=`<div class="dg-done"><div class="eyebrow">Thank you</div><h1>진단서가 잘 도착했습니다.</h1><p>꼼꼼히 읽고 <strong>오늘 안에</strong> 전화드리겠습니다.</p><p class="dg-end">미리 한 가지 말씀드리면,<br><strong>모든 공사를 다 하실 필요는 없습니다.</strong><br>무엇을 하고 무엇을 안 해도 되는지 가려 드리는 것이 저희 일입니다.</p>${d.demo?'<p class="dg-qd">(미리보기 화면입니다. 실제로 저장되지는 않았습니다.)</p>':''}<a class="btn" href="portfolio.html">시공사례 먼저 보기</a></div>`;window.scrollTo(0,0)}
 catch(e){btn.disabled=false;btn.textContent='제출하기';er.textContent='죄송합니다. 보내는 중 문제가 생겼습니다. 잠시 후 다시 누르시거나 010-9234-6906으로 전화 주세요.';er.hidden=false}}
build();view();
})();
