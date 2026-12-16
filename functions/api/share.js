// 대표님이 확인한 자료①·②를 고객에게 보낼 링크로 저장 (관리자 로그인한 경우만). 보는 주소: /r/<토큰>
import {session,safeOrigin,response} from './_auth.js';
const KINDS=new Set(['report','budget']);
const clip=(v,n)=>String(v??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').slice(0,n);
export async function onRequestPost({request,env}){
  if(!safeOrigin(request))return response({error:'Origin mismatch'},403);
  if(!await session(request,env))return response({error:'로그인이 필요합니다.'},401);
  if(!env.INQUIRY_WEBHOOK_URL||!env.INQUIRY_SECRET)return response({error:'구글 시트 연결 설정이 필요합니다.'},503);
  let b;try{b=await request.json()}catch{return response({error:'잘못된 요청입니다.'},400)}
  if(!b||!KINDS.has(b.kind)||!b.id||typeof b.state!=='object')return response({error:'잘못된 요청입니다.'},400);
  const state={};let n=0;for(const [k,v] of Object.entries(b.state)){if(++n>120)break;if(/^[\w]{1,12}$/.test(k))state[k]=clip(v,1500)}
  const customer={};for(const k of ['성함','단지·현장명','지역','공간','평수','미팅일','희망시기'])if(b.customer&&b.customer[k])customer[k]=clip(b.customer[k],80);
  const token=crypto.randomUUID().replace(/-/g,'').slice(0,20);
  const data=JSON.stringify({v:1,kind:b.kind,state,customer,at:new Date().toISOString()});
  if(data.length>45000)return response({error:'내용이 너무 깁니다.'},400);
  try{
    const r=await fetch(env.INQUIRY_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'shareSave',secret:env.INQUIRY_SECRET,id:clip(b.id,30),token,kind:b.kind,data}),redirect:'follow'});
    const d=await r.json().catch(()=>null);
    if(!r.ok||!d||!d.ok)throw Error(d&&d.error||('HTTP '+r.status));
    return response({ok:true,token,url:new URL('/r/'+token,request.url).href});
  }catch(e){return response({error:'링크 저장 실패: '+e.message},502)}
}
