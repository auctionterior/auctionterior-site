// 고객용 온라인 사전진단서 (옥션테리어하우징 자체 문항)
// 한 화면에 질문 하나. 다 쓰면 /api/inquiry 로 보내고, 고객관리 앱의 해당 고객 칸에 자동으로 들어갑니다.
// 사진: Unsplash 무료 라이선스 (img/diag/)
(()=>{'use strict';
const P=new URLSearchParams(location.search),KEY=P.get('k')||'',root=document.getElementById('dg');
let shop=P.get('t')==='shop';let fixed=P.has('t');
const A={};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// 이번 달부터 12달 + 미정 (희망 시기 보기)
function months(){const d=new Date(),o=[];for(let i=0;i<12;i++){const m=new Date(d.getFullYear(),d.getMonth()+i,1);o.push(m.getFullYear()+'년 '+(m.getMonth()+1)+'월')}o.push('아직 정하지 않았어요');return o}
// q: {k:답 이름, q:질문, d:설명, type:'one'|'many'|'text'|'long'|'count'|'photo', o:[보기], max, req, f:[[답 이름,보기,기본값]]}
const HOME=[
 {h:'공사 전에 꼭 할 것과 안 해도 될 것을 가려 드리기 위한 질문입니다',intro:true,d:'옥션테리어하우징은 예쁜 사진보다 매일 살기 편한 공간을 먼저 생각합니다.\n편하게 답해 주시면, 미팅 전에 고객님 집에 맞춘 방향을 먼저 정리해서 보내드립니다.\n3~5분이면 끝납니다.'},
 {h:'1. 지금 어디쯤 계신가요',qs:[
  {k:'집 상황',q:'공사하실 집은 지금 어떤 상황인가요?',type:'one',o:['이미 계약(매매·임대)을 마쳤어요','곧 계약할 예정이고, 공사가 되는지 알아보는 중이에요','지금 살고 있는 집을 고치고 싶어요','아직 집을 보는 중이에요']},
  {k:'공사 범위',q:'생각하시는 공사 범위는요?',type:'one',o:['집 전체를 고치는 전체 리모델링','주방·욕실 등 주요 공간만','도배·바닥·필름 같은 마감 위주','아직 모르겠어요. 상담하고 정하고 싶어요']},
  {k:'바꾸고 싶은 곳',q:'이번에 바꾸고 싶은 곳을 모두 골라 주세요',type:'many',d:'정확하지 않아도 괜찮아요. 미팅에서 함께 다시 정합니다.',o:['도배','바닥 (마루·장판·타일)','주방 (싱크대·상판)','욕실','창호 (샷시)','전기·조명','필름·도장 (문·몰딩)','목공·붙박이장','중문·현관','설비 (난방·배관)','발코니 확장','아직 모르겠어요']},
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
  {k:'공간 개수',q:'방·욕실·발코니는 몇 개인가요?',type:'count',d:'정확히 모르시면 대략 맞춰 주세요.',f:[['방 개수','방 (안방 포함)',3],['욕실 개수','욕실',2],['발코니 개수','발코니',1]]},
  {k:'발코니 확장',q:'발코니 확장은 어떻게 되어 있나요?',type:'one',o:['이미 확장되어 있어요','이번에 확장하고 싶어요','확장하지 않을 거예요','잘 모르겠어요']},
  {k:'희망 시기',q:'공사를 시작하고 싶은 때는 언제쯤인가요?',type:'one',grid:true,o:months()},
  {k:'맞춰야 할 날짜',q:'꼭 맞춰야 하는 날짜가 있으면 적어 주세요 (건너뛰어도 됩니다)',type:'text',d:'예: 2월 말 이사, 3월 10일 전세 만기'},
  {k:'집 상태',q:'지금 그 집은 어떤 상태인가요?',type:'one',o:['살고 있어요 (살면서 공사)','비어 있어요','아직 입주 전이에요']},
  {k:'현재 집 사진',q:'[선택 사항] 지금 집 사진이 있으면 올려 주세요',type:'photo',max:5,d:'안 올리셔도 진단서는 그대로 접수됩니다. 사진은 현장 진단 때 저희가 직접 찍어요.\n올려 주시면 미팅 전에 미리 살펴볼게요. 최대 5장.'}]}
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
const IMG={home:['img/diag/home-1.jpg','img/diag/home-2.jpg','img/diag/home-3.jpg'],shop:['img/diag/shop-1.jpg','img/diag/shop-2.jpg','img/diag/home-2.jpg']};
const PRIV='수집 항목: 성함, 연락처, 공사 장소, 위 답변\n이용 목적: 인테리어 상담과 미팅 자료 준비\n보유 기간: 상담 종료 후 1년 뒤 파기 (계약 시 관련 법령 기간)\n동의하지 않으셔도 전화 상담은 가능합니다.';
let steps=[],si=0,busy=false;
// 화면 목록 만들기: 소개 → (구역마다) 질문 하나씩 → 잠깐 화면 → 성함·연락처·동의
function build(){
 const P=shop?SHOP:HOME,im=IMG[shop?'shop':'home'];let sec=0,n=0;steps=[];
 for(const p of P){
  if(p.intro){steps.push({t:'intro',h:p.h,d:p.d,img:im[0]});continue}
  if(p.pause){steps.push({t:'pause',d:p.d,img:im[(sec)%im.length]});continue}
  sec++;const label=p.h.replace(/^\d+\.\s*/,'');
  if(p.contact){steps.push({t:'name',sec:label,n:++n});steps.push({t:'phone',sec:label,n:++n})}
  p.qs.forEach((q,i)=>steps.push({t:'q',q,sec:label,n:++n,img:i===0&&!p.contact?im[sec%im.length]:''}));
 }
 steps.push({t:'agree',n:++n});
}
const $=id=>document.getElementById(id);
const letter=i=>String.fromCharCode(65+i);
function field(s){
 if(s.t==='name')return `<input class="u-in" id="in" maxlength="30" placeholder="여기에 답변을 입력해 주세요" value="${esc(A._name||'')}" autocomplete="name">`;
 if(s.t==='phone')return `<input class="u-in" id="in" type="tel" inputmode="tel" maxlength="20" placeholder="010-0000-0000" value="${esc(A._phone||'')}" autocomplete="tel">`;
 if(s.t==='agree')return `<div class="u-priv">${esc(PRIV)}</div><div class="u-opts"><button type="button" class="u-opt${A._agree?' on':''}" data-agree><b>✓</b><span>동의합니다</span></button></div>`;
 const q=s.q,v=A[q.k]||'';
 if(q.type==='count')return `<div class="u-cnt">${q.f.map(([k,l,d0])=>`<div class="u-cr"><span>${esc(l)}</span><button type="button" data-c="${esc(k)}" data-d="-1" aria-label="${esc(l)} 줄이기">−</button><b id="c-${esc(k)}">${esc(A[k]??d0)}</b><button type="button" data-c="${esc(k)}" data-d="1" aria-label="${esc(l)} 늘리기">+</button></div>`).join('')}</div>`;
 if(q.type==='photo')return `<div class="u-ph">${(A._photos||[]).map((p,i)=>`<div class="u-pt" style="background-image:url(${p})"><button type="button" data-rm="${i}" aria-label="사진 빼기">×</button></div>`).join('')}${(A._photos||[]).length<q.max?`<label class="u-pa"><input type="file" accept="image/*" multiple id="pf" hidden><span>+</span><small>사진 고르기</small></label>`:''}</div>`;
 if(q.type==='one'||q.type==='many'){const sel=q.type==='one'?[v]:v?v.split(', '):[];
  return `${q.type==='many'?`<div class="u-hint">${q.max?'최대 '+q.max+'개까지 고를 수 있어요':'여러 개 고를 수 있어요'}</div>`:''}<div class="u-opts${q.grid?' grid':''}">${q.o.map((o,i)=>`<button type="button" class="u-opt${sel.includes(o)?' on':''}" data-o="${esc(o)}"><b>${letter(i)}</b><span>${esc(o)}</span></button>`).join('')}</div>`}
 if(q.type==='long')return `<textarea class="u-in" id="in" rows="3" maxlength="600" placeholder="여기에 답변을 입력해 주세요">${esc(v)}</textarea>`;
 return `<input class="u-in" id="in" maxlength="200" placeholder="여기에 답변을 입력해 주세요" value="${esc(v)}">`;
}
function title(s){
 if(s.t==='name')return ['만나서 반갑습니다!<br>성함을 알려 주세요.',true,''];
 if(s.t==='phone')return ['연락처를 적어 주세요.',true,'진단서를 확인한 뒤 이 번호로 연락드립니다.'];
 if(s.t==='agree')return ['개인정보 수집·이용에 동의해 주세요.',true,''];
 return [esc(s.q.q),!!s.q.req,s.q.d?esc(s.q.d):''];
}
function render(dir){
 const s=steps[si],total=steps.length,pct=Math.round(si/(total-1)*100);
 let h=`<div class="u-bar"><span style="width:${pct}%"></span></div><header class="u-logo${s.t==='intro'||(s.t!=='pause'&&s.img)?' r':''}${s.t==='pause'?' w':''}"><a href="index.html">AUCTIONTERIOR<small>HOUSING · INTERIOR DESIGN</small></a></header>`;
 if(s.t==='intro'){
  h+=`<section class="u-scr split ${dir}"><div class="u-img" style="background-image:url(${s.img})"></div><div class="u-body"><div class="u-in-wrap">
   <div class="u-eyebrow">사전진단서</div><h1 class="u-h1">${esc(s.h)}</h1><p class="u-d">${esc(s.d)}</p>
   ${fixed?`<button class="u-btn" id="nx">시작하기</button>`:`<p class="u-ql small">공사하실 곳을 골라 주세요</p><div class="u-opts row"><button class="u-opt" data-kind="0"><b>A</b><span>집 (아파트·빌라·주택)</span></button><button class="u-opt" data-kind="1"><b>B</b><span>매장·사무실</span></button></div>`}
  </div></div></section>`;
 }else if(s.t==='pause'){
  h+=`<section class="u-scr full ${dir}" style="background-image:url(${s.img})"><div class="u-card"><div class="u-eyebrow">잠깐만요</div><p class="u-d">${esc(s.d)}</p><button class="u-btn" id="nx">계속하기</button></div></section>`;
 }else{
  const [t,req,d]=title(s),last=si===total-1;
  const inner=`<div class="u-in-wrap">${s.sec?`<div class="u-sec">${esc(s.sec)}</div>`:''}<div class="u-q"><span class="u-n">${s.n}<i>→</i></span><div><p class="u-ql">${t}${req?' <em>*</em>':''}</p>${d?`<p class="u-qd">${d}</p>`:''}${field(s)}
   <p class="u-err" id="er" hidden></p><div class="u-act"><button class="u-btn sm" id="nx">${last?'제출하기':s.q&&s.q.type==='photo'&&!(A._photos||[]).length?'사진 없이 넘어가기':'확인'}</button>${s.t!=='agree'&&!(s.q&&/^(one|many|count|photo)$/.test(s.q.type))?'<span class="u-enter">Enter ↵ 누르기</span>':''}</div></div></div></div>`;
  h+=s.img?`<section class="u-scr split ${dir}"><div class="u-img" style="background-image:url(${s.img})"></div><div class="u-body">${inner}</div></section>`:`<section class="u-scr plain ${dir}"><div class="u-body">${inner}</div></section>`;
 }
 h+=`<nav class="u-nav"><button id="up" aria-label="이전" ${si?'':'disabled'}>⌃</button><button id="dn" aria-label="다음" ${s.t==='intro'&&!fixed?'disabled':''}>⌄</button></nav>`;
 root.innerHTML=h;
 const inp=$('in');if(inp&&matchMedia('(min-width:760px)').matches)inp.focus();
 root.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{shop=b.dataset.kind==='1';fixed=true;b.classList.add('on');build();setTimeout(()=>next(),250)});
 root.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>pick(s,b));
 const ag=root.querySelector('[data-agree]');if(ag)ag.onclick=()=>{A._agree=!A._agree;ag.classList.toggle('on',A._agree)};
 root.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{const k=b.dataset.c,f=s.q.f.find(x=>x[0]===k);const n=Math.max(0,Math.min(9,(+(A[k]??f[2]))+(+b.dataset.d)));A[k]=String(n);$('c-'+k).textContent=n});
 root.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{A._photos.splice(+b.dataset.rm,1);render('')});
 if($('pf'))$('pf').onchange=e=>addPhotos(s,[...e.target.files]);
 if($('nx'))$('nx').onclick=next;
 $('up').onclick=()=>{if(si){si--;render('back')}};$('dn').onclick=next;
}
function pick(s,b){const q=s.q,o=b.dataset.o;
 if(q.type==='one'){A[q.k]=o;root.querySelectorAll('[data-o]').forEach(x=>x.classList.toggle('on',x===b));setTimeout(next,350);return}
 let sel=A[q.k]?A[q.k].split(', '):[];
 if(sel.includes(o))sel=sel.filter(x=>x!==o);else{if(q.max&&sel.length>=q.max){err('최대 '+q.max+'개까지 고를 수 있어요.');return}sel.push(o)}
 A[q.k]=sel.join(', ');b.classList.toggle('on',sel.includes(o));
}
// 휴대폰 사진은 커서 긴 변 1600px JPEG로 줄여서 보냄 (한 장 약 300~500KB)
async function addPhotos(s,files){
 A._photos=A._photos||[];const room=s.q.max-A._photos.length;
 if(files.length>room)err('최대 '+s.q.max+'장까지 올릴 수 있어요. 앞의 '+room+'장만 넣었어요.');
 for(const f of files.slice(0,room)){
  try{const bm=await createImageBitmap(f,{imageOrientation:'from-image'});const r=Math.min(1,1600/Math.max(bm.width,bm.height));
   const c=document.createElement('canvas');c.width=Math.round(bm.width*r);c.height=Math.round(bm.height*r);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
   A._photos.push(c.toDataURL('image/jpeg',.8))}
  catch(e){err('이 사진은 열 수 없어요. 다른 사진(JPG·PNG)으로 골라 주세요.')}
 }
 const e=$('er'),keep=e&&!e.hidden?e.textContent:'';render('');if(keep)err(keep);
}
function err(t){const e=$('er');if(e){e.textContent=t;e.hidden=false}}
function save(){const s=steps[si],inp=$('in');if(s.q&&s.q.type==='count')s.q.f.forEach(([k,,d0])=>{if(A[k]==null)A[k]=String(d0)});if(!inp)return;const v=inp.value.trim();
 if(s.t==='name')A._name=v;else if(s.t==='phone')A._phone=v;else if(s.q)A[s.q.k]=v}
async function next(){
 if(busy)return;const s=steps[si];save();
 if(s.t==='intro'&&!fixed)return;
 if(s.t==='q'&&s.q.req&&!A[s.q.k])return err('이 질문에 답해 주세요.');
 if(s.t==='name'&&!A._name)return err('성함을 적어 주세요.');
 if(s.t==='phone'&&!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test((A._phone||'').replace(/\s/g,'')))return err('연락처를 010-0000-0000 형식으로 적어 주세요.');
 if(s.t==='agree'){if(!A._agree)return err('동의해 주셔야 제출할 수 있습니다.');return submit()}
 if(si<steps.length-1){si++;render('fwd')}
}
async function submit(){
 const answers={공간:shop?'매장·사무실':'집'};(shop?SHOP:HOME).flatMap(x=>x.qs||[]).forEach(q=>{if(q.type==='count')q.f.forEach(([k])=>{if(A[k]!=null)answers[k]=A[k]});else if(q.type!=='photo'&&A[q.k])answers[q.k]=A[q.k]});
 if(answers['맞춰야 할 날짜']){answers['희망 시기']=[answers['희망 시기'],answers['맞춰야 할 날짜']].filter(Boolean).join(' · 꼭 맞출 날짜: ');delete answers['맞춰야 할 날짜']}
 const photos=(A._photos||[]).map(p=>p.split(',')[1]);if(photos.length)answers['현재 집 사진']=photos.length+'장 (아래 링크)';
 if(shop&&A['오픈 목표일'])answers['희망 시기']='오픈 '+A['오픈 목표일'];
 const btn=$('nx');busy=true;btn.disabled=true;btn.textContent='보내는 중...';
 try{const r=await fetch('/api/inquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'diag',id:KEY,name:A._name,phone:A._phone,agree:true,answers,photos})});const d=await r.json().catch(()=>({}));if(!r.ok||!d.ok)throw Error(d.error);
  root.innerHTML=`<header class="u-logo r"><a href="index.html">AUCTIONTERIOR<small>HOUSING · INTERIOR DESIGN</small></a></header><section class="u-scr split fwd"><div class="u-img" style="background-image:url(${IMG[shop?'shop':'home'][0]})"></div><div class="u-body"><div class="u-in-wrap"><div class="u-eyebrow">감사합니다</div><h1 class="u-h1">진단서가 잘 도착했습니다.</h1><p class="u-d">꼼꼼히 읽고 <b>오늘 안에</b> 전화드리겠습니다.\n\n미리 한 가지 말씀드리면, 모든 공사를 다 하실 필요는 없습니다.\n무엇을 하고 무엇을 안 해도 되는지 가려 드리는 것이 저희 일입니다.</p>${d.demo?'<p class="u-qd">(미리보기 화면입니다. 실제로 저장되지는 않았습니다.)</p>':''}<a class="u-btn" href="portfolio.html">시공사례 보기</a></div></div></section>`}
 catch(e){busy=false;btn.disabled=false;btn.textContent='제출하기';err('죄송합니다. 보내는 중 문제가 생겼습니다. 잠시 후 다시 누르시거나 010-9234-6906으로 전화 주세요.')}
}
document.addEventListener('keydown',e=>{
 const s=steps[si];if(!s)return;
 if(e.key==='Enter'&&!e.shiftKey&&!(e.target.tagName==='TEXTAREA')){e.preventDefault();next();return}
 if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')return;
 const i=e.key.toUpperCase().charCodeAt(0)-65;if(e.key.length===1&&i>=0&&i<8){const b=root.querySelectorAll('[data-o],[data-kind]')[i];if(b)b.click()}
});
build();render('fwd');
})();
