// 고객관리 앱(crm.html) → 구글 시트. 관리자 로그인한 경우만 허용.
import {session,safeOrigin,response} from './_auth.js';
const ACTIONS=new Set(['list','update','create']);
export async function onRequestPost({request,env}){
  if(!safeOrigin(request))return response({error:'Origin mismatch'},403);
  if(!await session(request,env))return response({error:'로그인이 필요합니다.'},401);
  if(!env.INQUIRY_WEBHOOK_URL||!env.INQUIRY_SECRET)return response({error:'구글 시트 연결 설정(INQUIRY_WEBHOOK_URL, INQUIRY_SECRET)이 필요합니다.'},503);
  let b;try{b=await request.json()}catch{return response({error:'잘못된 요청입니다.'},400)}
  if(!ACTIONS.has(b.action))return response({error:'잘못된 요청입니다.'},400);
  const payload={action:b.action,id:b.id,fields:b.fields,log:b.log,secret:env.INQUIRY_SECRET};
  try{
    const r=await fetch(env.INQUIRY_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),redirect:'follow'});
    const d=await r.json().catch(()=>null);
    if(!r.ok||!d||!d.ok)throw Error(d&&d.error||('HTTP '+r.status));
    return response(d);
  }catch(e){return response({error:'구글 시트 연결 실패: '+e.message},502)}
}
