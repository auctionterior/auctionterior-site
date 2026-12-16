// 옥션테리어하우징 고객관리 앱
// 흐름: 문의 → 1차 전화(안 받으면 문자 3번까지) → 사전진단서 → 2차 전화·미팅 확정 → 자료① → 자료② → 전날 안내 → 미팅 → 견적 → 계약
(()=>{'use strict';
const $=id=>document.getElementById(id);
const T=window.CRM_TEXT;
const PREVIEW=/\.pages\.dev$|^localhost$|^127\./.test(location.hostname);
const STATUS=['미팅 전','미팅 예정','미팅 완료','견적발송','계약','보류','종료'];
const ACTIVE=['미팅 전','미팅 예정','미팅 완료','견적발송'];
const L={'1차전화':['안 함','부재중 1','부재중 2','부재중 3','통화 완료','번호 오류'],'사전진단서':['안 보냄','보냄','다시 보냄','작성 완료','통화로 대신'],'2차전화':['안 함','완료'],'자료1':['안 보냄','보냄','생략'],'자료2':['안 보냄','보냄','생략'],'전날안내':['안 함','완료'],'유효문의':['판단대기','예','아니오'],
 '보류·종료사유':['','시기가 아직','집 계약(매매·임대) 전','예산 준비 중','가족·동업자 결정 전','일정 안 맞음','가격·예산 차이','다른 업체 계약','연락 끊김','진단서 안 씀','미팅 불참','우리 일과 안 맞음(정중히 거절)','기타'],
 '재접촉결과':['','연락 안 됨','통화·관심 있음','통화·아직 보류','재상담 예약','계약','종료']};
let items=[],demo=false,tab='오늘',cur=null;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2200)};
const ymd=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const today=()=>ymd(new Date());
const addDays=(s,n)=>{const d=new Date(String(s).slice(0,10)+'T00:00:00');d.setDate(d.getDate()+n);return ymd(d)};
const daysSince=s=>{if(!s)return null;const a=new Date(String(s).slice(0,10)+'T00:00:00'),b=new Date(today()+'T00:00:00');return Math.round((b-a)/86400000)};
const tel=s=>String(s||'').replace(/[^0-9]/g,'');
const isShop=it=>/상가|카페|음식|사무|매장/.test(it.공간||'');
const WK='일월화수목금토';
const dateKo=s=>{if(!s)return '〔날짜〕';const d=new Date(String(s).slice(0,10)+'T00:00:00');return (d.getMonth()+1)+'월 '+d.getDate()+'일('+WK[d.getDay()]+')'};
const linkify=v=>esc(v).replace(/https?:\/\/[^\s<]+/g,u=>`<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
const place=it=>it['단지·현장명']||[it.지역,it.공간,it.평수&&it.평수+'평'].filter(Boolean).join(' ');
const diagUrl=it=>{const t=isShop(it)?T.tallyShop:T.tallyHome,k=encodeURIComponent(it.접수번호||'');return t?t+(t.includes('?')?'&':'?')+'k='+k:location.origin+'/diag.html?k='+k+'&t='+(isShop(it)?'shop':'home')};
function fill(s,it){return s.replace(/\{이름\}/g,it.성함||'고객').replace(/\{회사\}/g,T.company).replace(/\{담당\}/g,T.staff).replace(/\{현장\}/g,place(it)||'문의하신 현장').replace(/\{링크\}/g,diagUrl(it)).replace(/\{미팅\}/g,dateKo(it.미팅일)+' 〔오후 2시〕')}
const msg=(key,it)=>{const m=T.sms[key];return fill((isShop(it)&&m.shop)||m.home,it)};
const smsHref=(it,body)=>'sms:'+tel(it.연락처)+'?&body='+encodeURIComponent(body);

/* ---------- 서버 ---------- */
async function post(url,body){const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok||d.ok===false){const e=Error(d.error||'요청 실패');e.status=r.status;throw e}return d}
const api=(action,extra={})=>demo?demoApi(action,extra):post('/api/crm',{action,...extra});

/* ---------- 지금 할 일 (단계마다 자동) ---------- */
// 버튼: {label, f:{바꿀 칸}, sms:'문안키', log:'기록', kind:'tel'|'doc'|'date'}
function next(it){
 const s=it.상태,c1=it['1차전화']||'안 함',dg=it.사전진단서||'안 보냄';
 const ok={label:'통화됨',f:{'1차전화':'통화 완료'},log:'1차 통화'};
 if(s==='보류'||s==='종료'){
  if(it.재접촉예정일&&it.재접촉결과!=='종료')return {t:'보류 고객 다시 연락',w:'예정일 '+it.재접촉예정일+(it.다시가능조건?' · 조건: '+it.다시가능조건:''),b:[{kind:'tel'},{label:'다시 연락 문자',sms:'recontact',f:{재접촉횟수:String((+it.재접촉횟수||0)+1)}},{label:'다시 진행',f:{상태:'미팅 전'},log:'재상담 시작'}]};
  return null}
 if(s==='계약')return null;
 if(c1==='안 함')return {t:'첫 전화 걸기',w:'문의 후 30분 안 · 걸기 전 3분: 준공연도, 관리규정, 비슷한 우리 사례',b:[{kind:'tel'},ok,{label:'안 받음 → 문자①',f:{'1차전화':'부재중 1'},sms:'miss1'}],talk:0};
 if(c1==='부재중 1')return {t:'다시 전화 · 안 받으면 문자②',w:'하루 뒤',b:[{kind:'tel'},ok,{label:'안 받음 → 문자②',f:{'1차전화':'부재중 2'},sms:'miss2'}],talk:0};
 if(c1==='부재중 2')return {t:'마지막 전화 · 안 받으면 마지막 문자',w:'이틀 뒤 · 이번이 마지막 전화입니다',b:[{kind:'tel'},ok,{label:'안 받음 → 마지막 문자(진단서 링크)',f:{'1차전화':'부재중 3','사전진단서':'보냄'},sms:'miss3'}],talk:0};
 if(c1==='부재중 3'&&!/작성 완료|통화로 대신/.test(dg))return {t:'답 기다리기 · 더 전화하지 않습니다',w:'이틀 지나도 답이 없으면 정리',b:[{label:'연락 옴',f:{'1차전화':'통화 완료'},log:'고객이 연락 줌'},{label:'진단서 도착',f:{'사전진단서':'작성 완료'}},{label:'정리(보류)',f:{상태:'보류','보류·종료사유':'연락 끊김',재접촉예정일:addDays(today(),60)}}]};
 if(c1==='번호 오류')return {t:'번호 확인 필요',w:'문의 경로에서 연락처를 다시 확인하세요',b:[{label:'종료',f:{상태:'종료','보류·종료사유':'연락 끊김'}}]};
 if(dg==='안 보냄')return {t:'사전진단서 링크 보내기',w:'통화 끝나고 10분 안 · 통화 내용은 문자로 다시 보내지 않습니다',b:[{label:'진단서 링크 문자',f:{'사전진단서':'보냄'},sms:'diagLink'},{label:'통화로 대신함',f:{'사전진단서':'통화로 대신'}}],copy:true};
 if(dg==='보냄')return {t:'진단서 기다리는 중',w:'하루 지나도 안 오면 한 번만 다시',b:[{label:'다시 보내기 (1번만)',f:{'사전진단서':'다시 보냄'},sms:'diagRemind'},{label:'작성 완료',f:{'사전진단서':'작성 완료'}},{label:'통화로 대신함',f:{'사전진단서':'통화로 대신'}}],copy:true};
 if(dg==='다시 보냄')return {t:'진단서 마지막 대기',w:'이틀 지나도 없으면 정리합니다. 쓴 고객에게 시간을 쓰세요',b:[{label:'작성 완료',f:{'사전진단서':'작성 완료'}},{label:'통화로 대신함',f:{'사전진단서':'통화로 대신'}},{label:'정리(보류)',f:{상태:'보류','보류·종료사유':'진단서 안 씀',재접촉예정일:addDays(today(),30)}}]};
 if((it['2차전화']||'안 함')==='안 함')return {t:'2차 전화 · 진단서 확인하고 미팅 잡기',w:'진단서 받은 날 안에 · 먼저 확인 문자',b:[{label:'확인 문자',sms:'diagThanks'},{kind:'tel'},{kind:'date',label:'미팅 확정',f:{'2차전화':'완료',상태:'미팅 예정'},sms:'meetConfirm'}],talk:1};
 const md=it.미팅일;
 if((it.자료1||'안 보냄')==='안 보냄')return {t:'자료① 현장 사전분석 보내기',w:md?'미팅 4일 전 ('+addDays(md,-4)+')':'미팅 4일 전',b:[{kind:'doc',doc:'report',label:it.AI분석초안?'🤖 AI 초안 확인하기':'사전분석 만들기'},{label:'보냄',f:{자료1:'보냄'},sms:'doc1'},{label:'생략',f:{자료1:'생략'}}]};
 if((it.자료2||'안 보냄')==='안 보냄')return {t:'자료② 예산 제안서 보내기',w:(md?'미팅 2일 전 ('+addDays(md,-2)+') · ':'')+'세 가지 안 + 사례 1곳 + 안 해도 되는 공사',b:[{kind:'doc',doc:'budget',label:it.AI분석초안?'🤖 AI 초안 확인하기':'예산 제안서 만들기'},{label:'보냄',f:{자료2:'보냄'},sms:'doc2'},{label:'생략',f:{자료2:'생략'}}]};
 if((it.전날안내||'안 함')==='안 함'&&s==='미팅 예정')return {t:'미팅 전날 안내 문자',w:md?'미팅 전날 오전 ('+addDays(md,-1)+')':'미팅 전날 오전',b:[{label:'안내 문자',f:{전날안내:'완료'},sms:'dayBefore'}]};
 if(s==='미팅 전'||s==='미팅 예정')return {t:'미팅하기',w:(md?dateKo(md)+' · ':'')+'고객이 제일 걱정한 것부터 이야기하세요'+(it.제일걱정?': "'+it.제일걱정+'"':''),b:[{kind:'doc',doc:'meet',label:'③ 미팅 판단표 · 녹음'},{kind:'doc',doc:'check',label:'현장 진단표'},{label:'미팅 끝남',f:{상태:'미팅 완료'},log:'미팅 완료'},{label:'미팅 불참',f:{상태:'보류','보류·종료사유':'미팅 불참'}}]};
 if(s==='미팅 완료')return {t:'견적서 보내기',w:'약속한 날짜까지',b:[{kind:'doc',doc:'quote',label:'견적서 만들기'},{kind:'doc',doc:'meet',label:'판단표 다시 보기'},{label:'견적 보냄',f:{상태:'견적발송',견적발송일:today()},sms:'quoteSent'}]};
 if(s==='견적발송'){const n=daysSince(it.견적발송일);return {t:'견적 회신 확인',w:'견적 보낸 지 '+(n??'-')+'일',b:[{label:'3일 문자',sms:'q3'},{label:'7일 문자',sms:'q7'},{label:'계약!',f:{상태:'계약'},log:'계약'},{label:'보류',f:{상태:'보류',재접촉예정일:addDays(today(),30)}}]}}
 return null}
const STEPS=[['전화',it=>['통화 완료'].includes(it['1차전화'])],['진단서',it=>/작성 완료|통화로 대신/.test(it.사전진단서)],['2차',it=>it['2차전화']==='완료'],['자료①',it=>['보냄','생략'].includes(it.자료1)],['자료②',it=>['보냄','생략'].includes(it.자료2)],['안내',it=>it.전날안내==='완료']];
const pills=it=>'<span class="pills">'+STEPS.map(([n,f])=>`<span class="pill${f(it)?' on':''}">${n}</span>`).join('')+'</span>';
// 오늘 할 일 순서: 약속 마감 → 첫 전화 전 → 연락 기다리게 한 지 2일 이상 → 미팅 임박 → 나머지
function urgency(it){
 if(!ACTIVE.includes(it.상태)){const r=daysSince(it.재접촉예정일);return it.재접촉예정일&&r>=0&&it.재접촉결과!=='종료'?{s:40,why:'다시 연락할 날'}:null}
 const pd=daysSince(it.약속기한);if(it.약속내용&&pd!==null&&pd>=0)return {s:100+pd,why:'약속: '+it.약속내용+(pd?' ('+pd+'일 지남)':' (오늘까지)')};
 if((it['1차전화']||'안 함')==='안 함')return {s:90,why:'첫 전화 전 · 문의 '+(daysSince(it.접수일시)===0?'오늘':daysSince(it.접수일시)+'일 전')};
 if(/작성 완료|통화로 대신/.test(it.사전진단서)&&it['2차전화']!=='완료')return {s:88,why:'진단서 도착 · 오늘 안에 2차 전화'};
 const md=daysSince(it.미팅일);if(it.미팅일&&md>=-1&&md<=0)return {s:85,why:md===0?'오늘 미팅':'내일 미팅'+(it.전날안내!=='완료'?' · 전날 안내 문자':'')};
 if(it.미팅일&&md<0){if(it.자료1==='안 보냄'&&md>=-4)return {s:80,why:'미팅 '+(-md)+'일 전 · 자료① 보낼 때'};if(it.자료2==='안 보냄'&&md>=-2)return {s:80,why:'미팅 '+(-md)+'일 전 · 자료② 보낼 때'}}
 const lc=daysSince(it.마지막연락일||it.접수일시);if(/부재중 [12]/.test(it['1차전화'])&&lc>=1)return {s:75,why:it['1차전화']+' 후 '+lc+'일 · 다시 전화'};
 if(/^(보냄|다시 보냄)$/.test(it.사전진단서)&&lc>=1&&!/작성/.test(it.사전진단서))return {s:70,why:'진단서 보낸 지 '+lc+'일'};
 const w=daysSince(it.마지막연락일||it.접수일시);if(w!==null&&w>=2)return {s:60+w,why:'연락 대기 '+w+'일째'};
 const n=next(it);if(n&&it.상태==='견적발송'&&[3,7].includes(daysSince(it.견적발송일)))return {s:55,why:'견적 후 '+daysSince(it.견적발송일)+'일'};
 return null}

/* ---------- 미리보기용 예시 고객 ---------- */
function sample(){const d=n=>addDays(today(),-n);const t=(n,h)=>d(n)+' '+h;const B={'1차전화':'안 함','사전진단서':'안 보냄','2차전화':'안 함',자료1:'안 보냄',자료2:'안 보냄',전날안내:'안 함',유효문의:'판단대기',상태:'미팅 전'};
 return [
 {...B,접수번호:'D1',접수일시:t(0,'10:12'),등급:'A',등급근거:'예산 3천~5천만원 · 시기 1~3개월 이내 · 지역 용인시 수지구',성함:'김민지',연락처:'010-1234-5678',공간:'아파트',시공범위:'전체 리모델링',평수:'32','단지·현장명':'풍덕천 OO아파트 32평',지역:'용인시 수지구',예산:'3천~5천만원',희망시기:'1~3개월 이내',알게된경로:'네이버 검색',연락가능시간:'오후 3시~6시',현장상태:'현재 거주 중',현장방문가능:'토요일 오전',참고자료:'https://www.instagram.com/p/example',문의내용:'준공 20년 된 아파트 전체 리모델링 원해요. 2월 말 입주 예정입니다.',연락기록:''},
 {...B,'1차전화':'부재중 1',첫연락일시:t(1,'09:30'),마지막연락일:d(1),접수번호:'D2',접수일시:t(1,'08:40'),등급:'B',등급근거:'예산 1천~3천만원 · 시기 3~6개월 이내',성함:'이정우',연락처:'010-2222-3333',공간:'빌라·주택',시공범위:'부분 시공',평수:'18',지역:'남양주시 와부읍',예산:'1천~3천만원',희망시기:'3~6개월 이내',알게된경로:'인스타그램',문의내용:'주방이랑 욕실만 바꾸고 싶어요.',연락기록:d(1).slice(5)+' 부재중 · 문자①'},
 {...B,'1차전화':'통화 완료','사전진단서':'작성 완료',유효문의:'예',첫연락일시:t(2,'15:40'),마지막연락일:d(1),접수번호:'D3',접수일시:t(2,'15:20'),등급:'A',등급근거:'예산 5천만~1억원 · 시기 1개월 이내',성함:'박서연',연락처:'010-4444-5555',공간:'카페·음식점',시공범위:'전체 리모델링',평수:'25','단지·현장명':'정자동 OO상가 1층 25평',지역:'성남시 분당구',예산:'5천만~1억원',희망시기:'1개월 이내',알게된경로:'네이버 블로그',문의내용:'디저트 카페 창업, 3월 오픈 목표',제일걱정:'오픈이 밀려서 월세만 나가는 것',중요한곳:'바·제조 동선 / 간판',예산메모:'7천 전후, 집기 별도',안해도되는것:'직원 휴게 공간 마감',진단서답변:'오픈 목표일: 2027-03-02\n급배기 확인: 아직 안 함\n이전 업종: 휴대폰 매장',연락기록:d(1).slice(5)+' 고객이 사전진단서 작성\n'+d(2).slice(5)+' 1차 통화 · 진단서 링크 보냄'},
 {...B,'1차전화':'통화 완료','사전진단서':'작성 완료','2차전화':'완료',자료1:'보냄',상태:'미팅 예정',유효문의:'예',미팅일:addDays(today(),2),첫연락일시:t(6,'19:20'),마지막연락일:d(1),접수번호:'D4',접수일시:t(6,'19:05'),등급:'A',등급근거:'예산 3천~5천만원 · 시기 1~3개월 이내',성함:'최윤호',연락처:'010-6666-7777',공간:'아파트',시공범위:'전체 리모델링',평수:'34','단지·현장명':'별내 OO마을 34평',지역:'남양주시 별내동',예산:'3천~5천만원',희망시기:'1~3개월 이내',알게된경로:'지인 소개',제일걱정:'처음엔 싸게 부르고 공사 중에 추가금이 계속 붙는 것',중요한곳:'주방 / 수납',안해도되는것:'거실 아트월',약속내용:'예산 3안 + 사례 1곳 보내기',약속기한:today(),연락기록:d(1).slice(5)+' 사전분석 보냄\n'+d(4).slice(5)+' 2차 통화 · 미팅 확정'},
 {...B,'1차전화':'통화 완료','사전진단서':'작성 완료','2차전화':'완료',자료1:'보냄',자료2:'보냄',전날안내:'완료',상태:'견적발송',유효문의:'예',견적발송일:d(3),'견적금액(만원)':'4200',첫연락일시:t(14,'11:10'),마지막연락일:d(3),접수번호:'D5',접수일시:t(14,'11:00'),등급:'A',등급근거:'예산 3천~5천만원',성함:'한지수',연락처:'010-1111-0000',공간:'아파트',시공범위:'전체 리모델링',평수:'28',지역:'용인시 기흥구',예산:'3천~5천만원',희망시기:'1개월 이내',알게된경로:'네이버 블로그',연락기록:d(3).slice(5)+' 견적서 보냄'},
 {...B,'1차전화':'통화 완료',상태:'보류',유효문의:'예','보류·종료사유':'집 계약(매매·임대) 전',다시가능조건:'매매 잔금 끝나면',재접촉예정일:today(),재접촉횟수:'0',첫연락일시:t(30,'14:00'),마지막연락일:d(30),접수번호:'D6',접수일시:t(30,'13:30'),등급:'B',등급근거:'예산 미정',성함:'정하늘',연락처:'010-8888-9999',공간:'아파트',평수:'24',지역:'하남시 미사동',예산:'미정',희망시기:'3~6개월 이내',알게된경로:'유튜브',연락기록:d(30).slice(5)+' 통화 · 매매 끝나면 다시'},
 {...B,'1차전화':'통화 완료','사전진단서':'작성 완료','2차전화':'완료',자료1:'보냄',자료2:'보냄',전날안내:'완료',상태:'계약',유효문의:'예','계약금액(만원)':'4050',접수번호:'D7',접수일시:t(25,'10:00'),등급:'A',성함:'오세진',연락처:'010-3333-1111',공간:'아파트',평수:'32',지역:'성남시 판교',예산:'3천~5천만원',알게된경로:'네이버 검색',연락기록:d(10).slice(5)+' 계약'},
 ]}
function demoApi(action,{id,fields,log}={}){
 const save=()=>localStorage.setItem('crm-demo-v3',JSON.stringify(items));
 if(action==='list'){const s=localStorage.getItem('crm-demo-v3');return {ok:true,items:s?JSON.parse(s):sample()}}
 if(action==='update'){const it=items.find(x=>x.접수번호===id);Object.assign(it,fields);if(fields['1차전화']&&fields['1차전화']!=='안 함'&&!it.첫연락일시)it.첫연락일시=today();if(log){const n=new Date();it.연락기록=(String(n.getMonth()+1).padStart(2,'0')+'/'+String(n.getDate()).padStart(2,'0')+' '+String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0'))+' '+log+(it.연락기록?'\n'+it.연락기록:'')}save();return {ok:true,item:it}}
 if(action==='create'){const it={'1차전화':'안 함','사전진단서':'안 보냄','2차전화':'안 함',자료1:'안 보냄',자료2:'안 보냄',전날안내:'안 함',유효문의:'판단대기',...fields,접수번호:'N'+Date.now(),접수일시:today()+' '+new Date().toTimeString().slice(0,5),등급:'B',등급근거:'직접 등록',상태:'미팅 전',연락기록:'앱에서 직접 등록'};items.unshift(it);save();return {ok:true,id:it.접수번호}}
}

/* ---------- 화면 전환 ---------- */
function show(v,title){['login','list','detail','form','office','flow'].forEach(x=>$(x).hidden=x!==v);$('title').textContent=title||'고객관리';$('back').hidden=v==='list'||v==='login';$('refresh').hidden=v!=='list';$('add').hidden=v!=='list';window.scrollTo(0,0)}
$('back').onclick=()=>{history.state?history.back():(show('list'),renderList())};
window.onpopstate=()=>{show('list');renderList()};
function go(v,title){history.pushState({v},'');show(v,title)}

/* ---------- 목록 ---------- */
const TABS={'오늘':it=>!!urgency(it),'진행 중':it=>ACTIVE.includes(it.상태),'미팅 전':it=>it.상태==='미팅 전','미팅·견적':it=>['미팅 예정','미팅 완료','견적발송'].includes(it.상태),'계약':it=>it.상태==='계약','보류·종료':it=>['보류','종료'].includes(it.상태)};
function renderList(){
 const todo=items.filter(it=>urgency(it)).length,m=today().slice(0,7),month=items.filter(x=>String(x.접수일시).startsWith(m));
 const waits=items.filter(it=>ACTIVE.includes(it.상태)).map(it=>daysSince(it.마지막연락일||it.접수일시)||0);
 $('today').innerHTML=`<button data-k="오늘" class="${tab==='오늘'?'on':''}"><b>${todo}</b><small>오늘 할 일</small></button><button data-k="진행 중"><b>${waits.length?Math.max(...waits):0}일</b><small>가장 오래 기다린 고객</small></button><button data-k="계약"><b>${month.filter(x=>x.상태==='계약').length}/${month.length}</b><small>이번 달 계약/문의</small></button>`;
 $('today').querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.k;renderList()});
 $('tabs').innerHTML=Object.keys(TABS).map(k=>`<button data-k="${k}" class="${k===tab?'on':''}">${k} ${items.filter(TABS[k]).length}</button>`).join('');
 $('tabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{tab=b.dataset.k;renderList()});
 const q=$('q').value.trim();
 let list=items.filter(TABS[tab]);
 if(q)list=items.filter(x=>[x.성함,x.연락처,x.지역,x['단지·현장명'],x.공간,x.문의내용].join(' ').includes(q));
 const rank={A:0,B:1,C:2};
 list.sort((a,b)=>((urgency(b)?.s||0)-(urgency(a)?.s||0))||((rank[a.등급]??3)-(rank[b.등급]??3)));
 $('items').innerHTML=list.length?list.map(it=>{const u=urgency(it),n=next(it);
  return `<button class="item" data-id="${esc(it.접수번호)}"><span class="grade g-${esc(it.등급)}">${esc(it.등급||'-')}</span><span class="main"><span class="name">${esc(it.성함)}</span> <span class="st st-${esc(it.상태).replace(/\s/g,'')}">${esc(it.상태)}</span><div class="sub">${esc(place(it))} · ${esc(it.예산||'')}</div>${n?`<div class="nextline">▶ ${esc(n.t)}</div>`:''}${u?`<div class="sub due">● ${esc(u.why)}</div>`:''}${ACTIVE.includes(it.상태)?pills(it):''}</span></button>`}).join(''):`<div class="empty">${tab==='오늘'?'오늘 할 일을 다 했습니다 👍':'해당하는 고객이 없습니다.'}</div>`;
 $('items').querySelectorAll('.item').forEach(b=>b.onclick=()=>openDetail(b.dataset.id));
}
$('toOffice').onclick=()=>{const f=$('officeFrame');f.src='office.html?t='+Date.now();go('office','사무실 현황')};
$('toFlow').onclick=()=>{const f=$('flowFrame');if(!f.src)f.src='flow.html';go('flow','업무 진행 순서')};
$('q').oninput=renderList;$('refresh').onclick=()=>load(true);

/* ---------- 상세 ---------- */
const sel=(k,v)=>`<select data-f="${k}">${L[k].map(o=>`<option${o===(v||'')?' selected':''}>${esc(o)}</option>`).join('')}</select>`;
const inp=(k,v,ph='',type='text')=>`<input data-f="${k}" type="${type}" value="${esc(type==='date'?String(v||'').slice(0,10):v||'')}" placeholder="${esc(ph)}">`;
function openDetail(id){cur=items.find(x=>x.접수번호===id);if(!cur)return;go('detail',cur.성함+' 님');renderDetail()}
function renderDetail(){const it=cur,root=$('detail'),n=next(it);
 const logs=String(it.연락기록||'').split('\n').filter(Boolean);
 const btn=(b,i)=>b.kind==='tel'?`<a class="act tel" href="tel:${tel(it.연락처)}" data-i="${i}">📞 전화</a>`:b.kind==='doc'?`<a class="act doc" href="docs.html#${b.doc}" data-doc="1">${esc(b.label)}</a>`:`<button class="act${b.sms?' smsb':''}" data-i="${i}">${b.sms?'💬 ':''}${esc(b.label)}</button>`;
 root.innerHTML=`
 <div class="card pad"><div class="hero"><span class="grade g-${esc(it.등급)}">${esc(it.등급||'-')}</span><div><h2>${esc(it.성함)}</h2><div class="muted">${esc(it.연락처)} · ${esc(it.알게된경로||'경로 미선택')} · 문의 ${esc(String(it.접수일시).slice(0,16))}</div></div></div>
  <div class="calls"><a class="tel" href="tel:${tel(it.연락처)}">📞 전화하기</a><a class="sms" href="#" id="smsBtn">💬 문자 고르기</a></div>
  ${pills(it)}</div>
 ${n?`<div class="card pad nextbox"><div class="nl">지금 할 일</div><div class="nv">${esc(n.t)}</div><div class="nw">${esc(n.w||'')}</div>
  ${n.b.some(b=>b.kind==='date')?`<label>미팅 날짜<input type="date" id="meetDate" value="${esc(String(it.미팅일||'').slice(0,10))}"></label>`:''}
  <div class="acts">${n.b.map(btn).join('')}</div>
  ${n.b.filter(b=>b.sms).map(b=>`<details class="tpl"><summary>${esc(T.sms[b.sms].t)} 미리보기</summary><div>${esc(msg(b.sms,it))}</div></details>`).join('')}
  ${n.copy?`<button class="ghost wide" id="copyLink">진단서 링크 복사 (카톡으로 보낼 때)</button>`:''}
  ${n.talk!=null?`<details class="tpl"><summary>📋 ${esc(T.talk[n.talk].t)}</summary><div>${esc(fill(T.talk[n.talk].b,it))}</div></details>`:''}
  <p class="muted">버튼을 누르면 다음 할 일로 자동으로 넘어갑니다.</p></div>`:''}
 <div class="card pad" id="smsBox" hidden><h3>문자 전체</h3><p class="muted">〔 〕 부분만 고쳐서 보내세요.</p>${Object.keys(T.sms).map(k=>`<div class="tpl"><b>${esc(T.sms[k].t)}</b><div>${esc(msg(k,it))}</div><a href="${smsHref(it,msg(k,it))}" data-k="${k}">문자 앱으로 ›</a></div>`).join('')}
  <h3 style="margin-top:14px">상황별 말하기</h3>${T.talk.map(x=>`<details class="tpl"><summary>${esc(x.t)}</summary><div>${esc(fill(x.b,it))}</div></details>`).join('')}</div>
 <div class="card pad"><h3>통화·진단서에서 들은 것</h3>
  <label>예산 (가구·가전 포함 여부까지)${inp('예산메모',it.예산메모,'예: 5천 전후, 가전 별도')}</label>
  <label>가장 중요한 곳${inp('중요한곳',it.중요한곳,'예: 주방 → 수납')}</label>
  <label>제일 걱정하는 것 <small class="muted">(고객이 한 말 그대로. 미팅 첫마디가 됩니다)</small><textarea data-f="제일걱정" rows="2">${esc(it.제일걱정||'')}</textarea></label>
  <label>안 해도 된다고 한 것${inp('안해도되는것',it.안해도되는것,'예: 거실 아트월')}</label>
  ${it.진단서답변?`<details class="tpl" open><summary>고객이 쓴 사전진단서</summary><div>${esc(it.진단서답변)}</div></details>`:''}</div>
 <div class="card pad"><h3>우리가 한 약속</h3><label>무엇을${inp('약속내용',it.약속내용,'예: 예산 3안 + 사례 1곳 보내기')}</label><label>언제까지 <small class="muted">(그날이 되면 오늘 할 일 맨 위로)</small>${inp('약속기한',it.약속기한,'','date')}</label>${it.약속내용?'<button class="ghost" id="kept">약속 지켰음 ✓</button>':''}</div>
 <div class="card pad"><h3>연락 기록</h3><div class="quick">${['통화함','부재중','문자 보냄','카톡 보냄','현장 실측','계약금 입금'].map(q=>`<button data-q="${q}">${q}</button>`).join('')}</div>
  <div class="logrow"><input id="logText" placeholder="통화 내용을 짧게"><button class="primary" id="logAdd">저장</button></div>
  <ul class="log">${logs.map(l=>`<li>${esc(l)}</li>`).join('')||'<li class="muted">아직 기록이 없습니다.</li>'}</ul></div>
 ${it.미팅녹음?`<div class="card pad"><h3>🎙 미팅 녹음</h3><ul class="log">${String(it.미팅녹음).split('\n').filter(Boolean).map(l=>{const m=l.match(/https:\/\/\S+/);return `<li>${esc(l.replace(/https:\/\/\S+/,'').replace(/ · $/,''))}${m?` <a href="${esc(m[0])}" target="_blank" rel="noopener">듣기 ↗</a>`:''}</li>`}).join('')}</ul><p class="muted">구글 드라이브(auctionterior@gmail.com)에만 저장됩니다.</p></div>`:''}
 <div class="card pad"><h3>고객에게 보낼 자료</h3>${it.AI분석초안?`<a class="aiready" href="docs.html#report" data-doc="1">🤖 <b>AI가 자료①·② 초안을 써 뒀어요</b><span>확인·수정 → 고객용 보기 → 🔗 고객 링크로 보내기</span></a>`:''}<div class="docs"><a href="docs.html#report" data-doc="1"><b>①</b>현장 사전분석</a><a href="docs.html#budget" data-doc="1"><b>②</b>예산 제안서</a><a href="docs.html#meet" data-doc="1"><b>③</b>미팅 판단표</a><a href="docs.html#check" data-doc="1"><b>🔍</b>현장 진단표</a><a href="docs.html#quote" data-doc="1"><b>🧾</b>견적서</a><a href="${esc(diagUrl(it))}" target="_blank"><b>📝</b>사전진단서</a></div><p class="muted">이 고객 정보가 자동으로 채워집니다.</p></div>
 <div class="card pad"><h3>단계 직접 고치기</h3><div class="two">
  <label>상태<select data-f="상태">${STATUS.map(s=>`<option${s===it.상태?' selected':''}>${s}</option>`).join('')}</select></label><label>등급<select data-f="등급">${['A','B','C'].map(s=>`<option${s===it.등급?' selected':''}>${s}</option>`).join('')}</select></label>
  <label>유효문의 <small class="muted">(우리 기준에 맞나)</small>${sel('유효문의',it.유효문의)}</label><label>1차 전화${sel('1차전화',it['1차전화'])}</label>
  <label>사전진단서${sel('사전진단서',it.사전진단서)}</label><label>2차 전화${sel('2차전화',it['2차전화'])}</label>
  <label>자료①${sel('자료1',it.자료1)}</label><label>자료②${sel('자료2',it.자료2)}</label>
  <label>전날 안내${sel('전날안내',it.전날안내)}</label><label>마지막 연락${inp('마지막연락일',it.마지막연락일,'','date')}</label>
  <label>미팅일${inp('미팅일',it.미팅일,'','date')}</label><label>후속 미팅${inp('후속미팅일',it.후속미팅일,'','date')}</label></div></div>
 <div class="card pad"><h3>고객 정보</h3><div class="two"><label>단지·현장명${inp('단지·현장명',it['단지·현장명'],'예: OO아파트 101동')}</label><label>평수${inp('평수',it.평수)}</label></div>
  <dl class="info"><dt>공간</dt><dd>${esc([it.공간,it.시공범위].filter(Boolean).join(' · '))}</dd><dt>지역</dt><dd>${esc(it.지역)}</dd><dt>예산</dt><dd>${esc(it.예산)}</dd><dt>희망시기</dt><dd>${esc(it.희망시기)}</dd><dt>문의 내용</dt><dd>${esc(it.문의내용||'-')}</dd>${['연락가능시간','이메일','현장상태','소유형태','선호스타일','입주·완료일','현장방문가능','타업체상담','참고자료'].filter(k=>it[k]).map(k=>`<dt>${k}</dt><dd>${k==='참고자료'?linkify(it[k]):esc(it[k])}</dd>`).join('')}<dt>등급 근거</dt><dd>${esc(it.등급근거||'-')}</dd></dl></div>
 <div class="card pad"><h3>견적·결과</h3><div class="two"><label>견적금액(만원)${inp('견적금액(만원)',it['견적금액(만원)'])}</label><label>계약금액(만원)${inp('계약금액(만원)',it['계약금액(만원)'])}</label></div>
  <label>견적 보낸 날${inp('견적발송일',it.견적발송일,'','date')}</label>
  <label>보류·종료 이유${sel('보류·종료사유',it['보류·종료사유'])}</label>
  <label>다시 가능해지는 조건${inp('다시가능조건',it.다시가능조건,'예: 매매 잔금 끝나면, 내년 봄')}</label>
  <div class="two"><label>다시 연락할 날${inp('재접촉예정일',it.재접촉예정일,'','date')}</label><label>다시 연락한 결과${sel('재접촉결과',it.재접촉결과)}</label></div>
  <label>메모<textarea data-f="메모" rows="3">${esc(it.메모||'')}</textarea></label></div>`;
 $('smsBtn').onclick=e=>{e.preventDefault();$('smsBox').hidden=!$('smsBox').hidden;if(!$('smsBox').hidden)$('smsBox').scrollIntoView({behavior:'smooth'})};
 root.querySelectorAll('#smsBox a[data-k]').forEach(a=>a.addEventListener('click',()=>save({마지막연락일:today()},'문자: '+T.sms[a.dataset.k].t,true)));
 root.querySelectorAll('[data-doc]').forEach(a=>a.addEventListener('click',()=>sessionStorage.setItem('crm-doc-customer',JSON.stringify(cur))));
 if(n)root.querySelectorAll('.nextbox [data-i]').forEach(el=>{const b=n.b[+el.dataset.i];el.addEventListener('click',e=>{
  if(b.kind==='tel'){save({마지막연락일:today()},'전화 걸기',true);return}
  const f={...(b.f||{})};
  if(b.kind==='date'){const v=$('meetDate').value;if(!v){e.preventDefault();toast('미팅 날짜를 먼저 고르세요');return}f.미팅일=v;cur.미팅일=v}
  if(b.sms||/통화|연락/.test(b.label))f.마지막연락일=today();
  if(b.sms)location.href=smsHref(cur,msg(b.sms,cur));
  save(f,b.log||(b.label.replace(/ →.*/,'')+(b.sms?' · 문자: '+T.sms[b.sms].t:'')))})});
 const cp=$('copyLink');if(cp)cp.onclick=()=>{navigator.clipboard?.writeText(msg('diagLink',cur)).then(()=>toast('복사했습니다. 카톡에 붙여넣으세요'),()=>toast(diagUrl(cur)))};
 const kept=$('kept');if(kept)kept.onclick=()=>save({약속내용:'',약속기한:''},'약속 지킴: '+cur.약속내용);
 root.querySelectorAll('[data-f]').forEach(el=>el.addEventListener('change',()=>{const k=el.dataset.f;if(String(cur[k]??'')===el.value)return;save({[k]:el.value},['제일걱정','메모'].includes(k)?'':k+' → '+(el.value||'비움'))}));
 root.querySelectorAll('.quick button').forEach(b=>b.onclick=()=>{$('logText').value=b.dataset.q+' · ';$('logText').focus()});
 $('logAdd').onclick=()=>{const v=$('logText').value.trim().replace(/ · $/,'');if(v)save({마지막연락일:today()},v)};
}
let saving=false;
async function save(fields,log,quiet){if(saving)return;saving=true;try{const d=await api('update',{id:cur.접수번호,fields,log});const i=items.findIndex(x=>x.접수번호===cur.접수번호);items[i]=cur=Object.assign(cur,fields,d.item||{});if(!quiet){const y=window.scrollY;renderDetail();window.scrollTo(0,Math.min(y,document.querySelector('.nextbox')?0:y));toast('저장했습니다')}}catch(e){toast('저장 실패: '+e.message)}finally{saving=false}}

/* ---------- 직접 등록 ---------- */
$('add').onclick=()=>{document.querySelectorAll('#form [data-f]').forEach(el=>el.value=el.tagName==='SELECT'?el.options[0].value:'');go('form','문의 직접 등록')};
$('saveNew').onclick=async()=>{const f={};document.querySelectorAll('#form [data-f]').forEach(el=>f[el.dataset.f]=el.value.trim());if(!f.성함||!tel(f.연락처))return toast('성함과 연락처는 꼭 적어 주세요');
 const map={성함:'name',연락처:'phone',공간:'space',평수:'size',지역:'region','단지·현장명':'place',예산:'budget',희망시기:'timing',알게된경로:'source',문의내용:'message'};const g={};Object.entries(map).forEach(([k,v])=>g[v]=f[k]);
 try{await api('create',{fields:demo?f:g});toast('등록했습니다');history.back();await load()}catch(e){toast('등록 실패: '+e.message)}};

/* ---------- 휴대폰 알림 (웹 푸시) ---------- */
const PUSH_OK='serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const swReg=PUSH_OK?navigator.serviceWorker.register('/crm-sw.js',{scope:'/'}).catch(()=>null):Promise.resolve(null);
const b64key=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0));
const GALAXY=`갤럭시에서 알림이 늦거나 안 울릴 때 (한 번만 설정)\n\n1. 앱처럼 설치: 크롬에서 이 화면을 열고 오른쪽 위 ⋮ → "홈 화면에 추가" (또는 "앱 설치")\n2. 배터리 제한 풀기: 설정 → 애플리케이션 → Chrome → 배터리 → "제한 없음"\n3. 절전 예외: 설정 → 배터리 → 백그라운드 사용 제한 → "절전 예외 앱"에 Chrome 추가 ("절전 앱"·"완전 절전 앱" 목록에 있으면 빼기)\n4. 알림 소리: 설정 → 알림 → 앱 알림 → Chrome 켜기 → 사이트 알림에서 auctionterior.co.kr 소리 켜기\n5. 방해 금지 모드를 쓰면 예외 앱에 Chrome을 넣어 두세요.`;
async function pushState(){if(!PUSH_OK){$('pushCard').hidden=false;$('pushMsg').textContent='이 브라우저는 알림을 지원하지 않습니다. 갤럭시는 크롬으로 열어 주세요.';$('pushOn').hidden=true;return}
 $('pushCard').hidden=false;const reg=await swReg;const sub=reg&&await reg.pushManager.getSubscription();
 if(Notification.permission==='granted'&&(sub||demo)){$('pushMsg').textContent='✓ 이 휴대폰에서 알림을 받고 있습니다.';$('pushOn').hidden=true;$('pushTest').hidden=false}
 else if(Notification.permission==='denied'){$('pushMsg').textContent='알림이 차단되어 있습니다. 크롬 주소창 왼쪽 자물쇠 → 권한 → 알림 "허용"으로 바꿔 주세요.'}}
$('pushHelp').onclick=()=>{const g=$('pushGuide');g.textContent=GALAXY;g.hidden=!g.hidden};
$('pushOn').onclick=async()=>{try{
 const perm=await Notification.requestPermission();if(perm!=='granted'){toast('알림을 "허용"해 주셔야 합니다');return pushState()}
 const reg=await navigator.serviceWorker.ready;
 if(demo){await reg.showNotification('📞 새 상담 문의 · 김민지 님',{body:'아파트 · 32평 · 풍덕천 OO아파트\n예산 3천~5천만원 · 1~3개월 이내 · 네이버 검색',icon:'/crm-icon-192.png',badge:'/crm-badge.png',tag:'demo',requireInteraction:true,vibrate:[300,120,300]}).catch(()=>{});toast('미리보기에서는 예시 알림만 보여드립니다');return pushState()}
 const {key}=await post('/api/push',{action:'key'});
 const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64key(key)});
 await post('/api/push',{action:'subscribe',sub:sub.toJSON(),label:(/SM-|Galaxy/i.test(navigator.userAgent)?'갤럭시':/iPhone/.test(navigator.userAgent)?'아이폰':'기기')+' '+new Date().toLocaleDateString('ko-KR')});
 toast('알림이 켜졌습니다');await pushState();$('pushTest').click();
}catch(e){toast('알림 켜기 실패: '+e.message)}};
$('pushTest').onclick=async()=>{try{if(demo){await (await navigator.serviceWorker.ready).showNotification('🔔 알림 시험',{body:'이렇게 새 문의가 오면 바로 알려드립니다.',icon:'/crm-icon-192.png',badge:'/crm-badge.png',tag:'demo-test'}).catch(()=>toast('알림 권한을 허용해 주세요'));return}
 const r=await post('/api/push',{action:'test'});toast(r.sent?'시험 알림을 보냈습니다':'등록된 휴대폰이 없습니다')}catch(e){toast('시험 실패: '+e.message)}};

/* ---------- 시작 ---------- */
async function load(manual){try{const d=await api('list');items=d.items||[];renderList();if(manual)toast('최신 목록입니다')}catch(e){if(e.status===401){show('login');return}if(PREVIEW&&e.status===503){startDemo();return}toast(e.message)}}
function startDemo(){demo=true;$('demo').hidden=false;show('list');load();pushState()}
$('doLogin').onclick=async()=>{try{await post('/api/login',{username:$('u').value.trim(),password:$('p').value});$('p').value='';show('list');load();pushState()}catch(e){$('loginMsg').textContent='로그인 실패: '+e.message}};
$('p').addEventListener('keydown',e=>{if(e.key==='Enter')$('doLogin').click()});
(async()=>{let auth=false;try{auth=(await (await fetch('/api/session',{credentials:'same-origin'})).json()).authenticated}catch{}
 if(auth){show('list');load();pushState()}else if(PREVIEW)startDemo();else show('login')})();
})();
