// 미팅 판단표·현장 진단표 저장 (태블릿·휴대폰 어디서 열어도 같은 내용이 보이도록 구글 시트 '미팅판단표' 칸에). 관리자 로그인한 경우만.
import {session,safeOrigin,response} from './_auth.js';
export async function onRequestPost({request,env}){
  if(!safeOrigin(request))return response({error:'Origin mismatch'},403);
  if(!await session(request,env))return response({error:'로그인이 필요합니다.'},401);
  let b;try{b=await request.json()}catch{return response({error:'잘못된 요청입니다.'},400)}
  const id=String(b&&b.id||'').replace(/[^0-9A-Za-z-]/g,'').slice(0,30);
  const data=JSON.stringify(b&&typeof b.data==='object'?b.data:{});
  if(!id||data.length>45000)return response({error:'잘못된 요청입니다.'},400);
  const r=await fetch(env.INQUIRY_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'meetSave',secret:env.INQUIRY_SECRET,id,data,col:b.doc==='check'?'현장진단표':'미팅판단표'}),redirect:'follow'});
  const d=await r.json().catch(()=>null);
  return d&&d.ok?response({ok:true}):response({error:'저장하지 못했습니다: '+(d&&d.error||r.status)},502);
}
