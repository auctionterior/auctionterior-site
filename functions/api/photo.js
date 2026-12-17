// 현장 진단표에서 찍은 사진 한 장 → Apps Script가 대표님 드라이브 '현장진단_사진' 폴더에 저장. 관리자 로그인한 경우만.
import {session,safeOrigin,response} from './_auth.js';
export async function onRequestPost({request,env}){
  if(!safeOrigin(request))return response({error:'Origin mismatch'},403);
  if(!await session(request,env))return response({error:'로그인이 필요합니다.'},401);
  if(!env.INQUIRY_WEBHOOK_URL||!env.INQUIRY_SECRET)return response({error:'구글 시트 연결 설정이 필요합니다.'},503);
  let b;try{b=await request.json()}catch{return response({error:'잘못된 요청입니다.'},400)}
  const id=String(b.id||'').replace(/[^0-9A-Za-z-]/g,'').slice(0,30),data=String(b.data||'');
  if(!id||data.length>2500000||!/^\/9j\/[A-Za-z0-9+/=]+$/.test(data))return response({error:'사진 형식을 확인해 주세요.'},400);
  const payload={action:'sitePhoto',secret:env.INQUIRY_SECRET,id,name:String(b.name||'').slice(0,20),label:String(b.label||'').slice(0,30),data};
  try{
    const r=await fetch(env.INQUIRY_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),redirect:'follow'});
    const d=await r.json().catch(()=>null);
    if(!r.ok||!d||!d.ok)throw Error(d&&d.error||('HTTP '+r.status));
    return response({ok:true,url:d.url});
  }catch(e){return response({error:'드라이브 저장 실패: '+e.message},502)}
}
