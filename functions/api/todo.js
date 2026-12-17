// 고객관리 앱 '사무실 현황'의 '대표님 할 일': 드라이브의 AI사무실_대표할일.json 을 Apps Script 를 거쳐 읽고, 완료 체크를 저장 (관리자 로그인 필요)
import {session,safeOrigin,response} from './_auth.js';
import {sheet} from './_push.js';
const ready=env=>env.INQUIRY_WEBHOOK_URL&&env.INQUIRY_SECRET;
export async function onRequestGet({request,env}){
  if(!await session(request,env))return response({error:'로그인이 필요합니다.'},401);
  if(!ready(env))return response({error:'구글 시트 연결 설정이 먼저 필요합니다.'},503);
  try{const d=await sheet(env,{action:'todo'});return response(d.data||{items:[]})}
  catch(e){return response({error:'할 일을 읽지 못했습니다: '+e.message},502)}
}
export async function onRequestPost({request,env}){
  if(!safeOrigin(request))return response({error:'Origin mismatch'},403);
  if(!await session(request,env))return response({error:'로그인이 필요합니다.'},401);
  if(!ready(env))return response({error:'구글 시트 연결 설정이 먼저 필요합니다.'},503);
  let b;try{b=await request.json()}catch{return response({error:'잘못된 요청입니다.'},400)}
  if(typeof b.id!=='string'||!/^[\w-]{1,60}$/.test(b.id))return response({error:'잘못된 요청입니다.'},400);
  try{const d=await sheet(env,{action:'todoSet',id:b.id,done:!!b.done});return response(d.data||{items:[]})}
  catch(e){return response({error:'저장하지 못했습니다: '+e.message},502)}
}
