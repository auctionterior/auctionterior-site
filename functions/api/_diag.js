// 사전진단서 답변을 구글 시트(Apps Script)로 넘기고 휴대폰 알림을 보냄
// diag.html(/api/inquiry)과 탈리 폼(/api/tally)이 함께 씁니다.
import {pushAll} from './_push.js';

const clean=(v,n)=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').slice(0,n);

export async function saveDiag(env,{id,name,phone,answers,source},waitUntil){
  const a={};let n=0;
  for(const [k,v] of Object.entries(answers&&typeof answers==='object'?answers:{})){if(++n>60)break;a[clean(k,40).trim()]=clean(v,600)}
  const body={action:'diag',secret:env.INQUIRY_SECRET,id:String(id||'').replace(/[^0-9A-Za-z-]/g,'').slice(0,30),name:clean(name,30).trim(),phone:clean(phone,20).trim(),agree:'동의',answers:a};
  if(source)body.source=clean(source,20);
  const r=await fetch(env.INQUIRY_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),redirect:'follow'});
  const res=await r.json().catch(()=>null);
  if(!r.ok||!res||!res.ok)throw Error(res&&res.error||('HTTP '+r.status));
  const who=body.name||'고객';
  waitUntil(pushAll(env,{title:'📝 진단서 도착 · '+who+' 님',body:'오늘 안에 2차 전화하세요'+(a['가장 피하고 싶은 일']?'\n걱정: '+a['가장 피하고 싶은 일']:''),url:'/crm.html',tag:'diag-'+Date.now()}).catch(e=>console.error('push',e.message)));
  return res;
}
