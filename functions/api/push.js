// 고객관리 앱 알림 등록·시험 (관리자 로그인 필요)
import {session,safeOrigin,response} from './_auth.js';
import {sheet,newVapid,pushAll} from './_push.js';
export async function onRequestPost({request,env}){
  if(!safeOrigin(request))return response({error:'Origin mismatch'},403);
  if(!await session(request,env))return response({error:'로그인이 필요합니다.'},401);
  if(!env.INQUIRY_WEBHOOK_URL||!env.INQUIRY_SECRET)return response({error:'구글 시트 연결 설정이 먼저 필요합니다.',demo:true},503);
  let b;try{b=await request.json()}catch{return response({error:'잘못된 요청입니다.'},400)}
  try{
    if(b.action==='key'){
      let d=await sheet(env,{action:'pushGet'});
      if(!d.vapid){const v=await newVapid();d=await sheet(env,{action:'pushSet',vapid:v})}
      return response({ok:true,key:d.vapid.pub});
    }
    if(b.action==='subscribe'){
      const s=b.sub;
      if(!s||typeof s.endpoint!=='string'||!/^https:\/\//.test(s.endpoint)||!s.keys||!s.keys.p256dh||!s.keys.auth)return response({error:'잘못된 구독 정보입니다.'},400);
      await sheet(env,{action:'pushSub',sub:{endpoint:s.endpoint,keys:{p256dh:String(s.keys.p256dh),auth:String(s.keys.auth)}},label:String(b.label||'').slice(0,60)});
      return response({ok:true});
    }
    if(b.action==='test'){const r=await pushAll(env,{title:'🔔 알림 시험',body:'이렇게 새 문의가 오면 바로 알려드립니다.',url:'/crm.html'});return response({ok:true,...r})}
    return response({error:'잘못된 요청입니다.'},400);
  }catch(e){return response({error:'알림 설정 실패: '+e.message},502)}
}
