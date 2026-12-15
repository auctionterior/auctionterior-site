// 고객관리 앱 '사무실 현황' 탭: 구글 드라이브의 AI사무실_현황.json 을 Apps Script 를 거쳐 읽음 (관리자 로그인 필요)
import {session,response} from './_auth.js';
import {sheet} from './_push.js';
export async function onRequestGet({request,env}){
  if(!await session(request,env))return response({error:'로그인이 필요합니다.'},401);
  if(!env.INQUIRY_WEBHOOK_URL||!env.INQUIRY_SECRET)return response({error:'구글 시트 연결 설정이 먼저 필요합니다.'},503);
  try{const d=await sheet(env,{action:'office'});if(!d.data)return response({error:'드라이브에 AI사무실_현황.json 파일이 아직 없습니다.'},404);return response(d.data)}
  catch(e){return response({error:'현황을 읽지 못했습니다: '+e.message},502)}
}
