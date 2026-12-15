// 온라인 상담 신청 폼: 입력 확인 → /api/inquiry 로 전송 → 접수 완료 화면
(()=>{'use strict';
const form=document.getElementById('inquiry-form');if(!form)return;
// 인스타·유튜브·블로그 링크에 ?from=insta 처럼 붙이면 '어떻게 알게 되셨나요'가 자동으로 채워짐
const FROM={insta:'인스타그램',instagram:'인스타그램',youtube:'유튜브',yt:'유튜브',blog:'네이버 블로그',naver:'네이버 검색',kakao:'기타',sign:'현장 간판·현수막'};
const from=(new URLSearchParams(location.search).get('from')||'').toLowerCase();
if(FROM[from]){form.source.value=FROM[from];try{sessionStorage.setItem('iq-from',from)}catch{}}
else{try{const f=sessionStorage.getItem('iq-from');if(FROM[f])form.source.value=FROM[f]}catch{}}
const err=document.getElementById('iq-error'),btn=document.getElementById('iq-submit'),done=document.getElementById('iq-done');
const phoneOk=v=>/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(v.replace(/\s/g,''));
function fail(msg,el){err.textContent=msg;err.hidden=false;if(el){el.classList.add('iq-invalid');el.focus?.();el.scrollIntoView({behavior:'smooth',block:'center'})}}
form.addEventListener('input',e=>{e.target.classList.remove('iq-invalid');e.target.closest('.iq-chips')?.classList.remove('iq-invalid');err.hidden=true});
form.addEventListener('submit',async e=>{e.preventDefault();err.hidden=true;
 const f=new FormData(form),v=k=>String(f.get(k)||'').trim();
 if(!v('name'))return fail('성함을 적어 주세요.',form.name);
 if(!phoneOk(v('phone')))return fail('연락처를 010-0000-0000 형식으로 적어 주세요.',form.phone);
 if(!v('space')){const c=form.querySelector('[name=space]').closest('.iq-chips');c.classList.add('iq-invalid');return fail('공간 종류를 골라 주세요.',c)}
 if(!v('region'))return fail('공사 지역을 적어 주세요. (예: 용인시 수지구)',form.region);
 if(!v('budget'))return fail('예산을 골라 주세요. 모르시면 "미정"을 고르시면 됩니다.',form.budget);
 if(!v('timing'))return fail('희망 공사 시기를 골라 주세요. 모르시면 "미정"을 고르시면 됩니다.',form.timing);
 if(!form.agree.checked)return fail('개인정보 수집·이용에 동의해 주셔야 접수할 수 있습니다.',form.agree);
 const data={};['name','phone','space','scope','size','region','place','budget','timing','source','message','company'].forEach(k=>data[k]=v(k));data.agree=true;data.page=location.pathname;data.referrer=document.referrer.slice(0,200);
 btn.disabled=true;btn.textContent='접수 중...';
 try{const r=await fetch('/api/inquiry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const d=await r.json().catch(()=>({}));if(!r.ok||!d.ok)throw Error(d.error||'접수 실패');
  form.hidden=true;done.hidden=false;done.focus();done.scrollIntoView({behavior:'smooth',block:'center'});
  if(d.demo){const p=document.createElement('p');p.className='iq-done-tip';p.textContent='(미리보기 화면입니다. 실제로 저장되지는 않았습니다.)';done.append(p)}
 }catch(x){fail('죄송합니다. 접수 중 문제가 생겼습니다. 잠시 후 다시 시도하시거나 010-9234-6906으로 전화 주세요.');btn.disabled=false;btn.textContent='상담 신청하기'}
});
})();
