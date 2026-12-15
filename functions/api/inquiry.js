// 홈페이지 상담 신청 → 구글 시트(Apps Script 웹앱)로 전달
// 필요한 환경변수(Cloudflare Pages > Settings > Variables, Production):
//   INQUIRY_WEBHOOK_URL : Apps Script 웹앱 주소 (https://script.google.com/macros/s/.../exec)
//   INQUIRY_SECRET      : Apps Script 쪽 SECRET 과 같은 아무 긴 문자열
import {response} from './_auth.js';
import {pushAll} from './_push.js';

const LIMITS={name:30,phone:20,space:20,place:60,scope:20,size:10,region:40,budget:20,timing:20,source:20,message:2000,page:100,referrer:200};
const REQUIRED=['name','phone','space','region','budget','timing'];

export async function onRequestPost(ctx){
  const {request,env}=ctx,waitUntil=p=>ctx.waitUntil(p);
  const url=new URL(request.url);
  const origin=request.headers.get('Origin');
  if(origin&&origin!==url.origin)return response({error:'잘못된 요청입니다.'},403);
  let body;try{body=await request.json()}catch{return response({error:'잘못된 요청입니다.'},400)}
  if(!body||typeof body!=='object')return response({error:'잘못된 요청입니다.'},400);
  // 스팸 로봇용 숨은 칸이 채워졌으면 저장하지 않고 성공처럼 응답
  if(String(body.company||'').trim())return response({ok:true});
  if(body.kind==='diag')return diag(body,env,url,waitUntil);
  const d={};
  for(const [k,max] of Object.entries(LIMITS))d[k]=String(body[k]??'').replace(/[\u0000-\u001f\u007f]/g,k==='message'?(c=>c==='\n'?c:' '):' ').trim().slice(0,max);
  for(const k of REQUIRED)if(!d[k])return response({error:'필수 항목이 비어 있습니다.'},400);
  if(!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(d.phone.replace(/\s/g,'')))return response({error:'연락처 형식을 확인해 주세요.'},400);
  if(body.agree!==true)return response({error:'개인정보 수집·이용 동의가 필요합니다.'},400);
  if((d.message.match(/https?:\/\//g)||[]).length>2)return response({ok:true});
  if(!env.INQUIRY_WEBHOOK_URL||!env.INQUIRY_SECRET){
    // 미리보기 주소(pages.dev)에서는 저장 없이 접수 화면만 보여줌
    if(url.hostname.endsWith('.pages.dev'))return response({ok:true,demo:true});
    return response({error:'문의 접수 설정이 아직 완료되지 않았습니다.'},503);
  }
  const payload={...d,secret:env.INQUIRY_SECRET,agree:'동의',ip:request.headers.get('CF-Connecting-IP')||'',ua:(request.headers.get('User-Agent')||'').slice(0,200)};
  try{
    const r=await fetch(env.INQUIRY_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),redirect:'follow'});
    const res=await r.json().catch(()=>null);
    if(!r.ok||!res||!res.ok)throw Error(res&&res.error||('HTTP '+r.status));
    const t=[d.space,d.size&&d.size+'평',d.place||d.region].filter(Boolean).join(' · ');
    waitUntil(pushAll(env,{title:'📞 새 상담 문의 · '+d.name+' 님',body:t+'\n예산 '+d.budget+' · '+d.timing+(d.source?' · '+d.source:''),url:'/crm.html',tag:'inq-'+(res.id||Date.now())}).catch(e=>console.error('push',e.message)));
    return response({ok:true,id:res.id||''});
  }catch(e){
    console.error('inquiry webhook failed',e.message);
    return response({error:'접수 저장에 실패했습니다.'},502);
  }
}

// 고객용 사전진단서 (diag.html)
async function diag(body,env,url,waitUntil){
  const name=String(body.name||'').trim().slice(0,30),phone=String(body.phone||'').trim().slice(0,20),id=String(body.id||'').replace(/[^0-9A-Za-z-]/g,'').slice(0,30);
  if(!name||!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(phone.replace(/\s/g,'')))return response({error:'성함과 연락처를 확인해 주세요.'},400);
  if(body.agree!==true)return response({error:'개인정보 수집·이용 동의가 필요합니다.'},400);
  const answers={};let n=0;
  for(const [k,v] of Object.entries(body.answers&&typeof body.answers==='object'?body.answers:{})){if(++n>40)break;answers[String(k).slice(0,40)]=String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').slice(0,600)}
  if(!env.INQUIRY_WEBHOOK_URL||!env.INQUIRY_SECRET){
    if(url.hostname.endsWith('.pages.dev'))return response({ok:true,demo:true});
    return response({error:'접수 설정이 아직 완료되지 않았습니다.'},503);
  }
  try{
    const r=await fetch(env.INQUIRY_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'diag',secret:env.INQUIRY_SECRET,id,name,phone,agree:'동의',answers}),redirect:'follow'});
    const res=await r.json().catch(()=>null);
    if(!r.ok||!res||!res.ok)throw Error(res&&res.error||('HTTP '+r.status));
    waitUntil(pushAll(env,{title:'📝 진단서 도착 · '+name+' 님',body:'오늘 안에 2차 전화하세요'+(answers['가장 피하고 싶은 일']?'\n걱정: '+answers['가장 피하고 싶은 일']:''),url:'/crm.html',tag:'diag-'+Date.now()}).catch(e=>console.error('push',e.message)));
    return response({ok:true});
  }catch(e){console.error('diag webhook failed',e.message);return response({error:'저장에 실패했습니다.'},502)}
}
