// 고객 자료 '견적서' 탭: 구글 시트 '단가표' 탭을 Apps Script를 거쳐 읽음 (관리자 로그인 필요, 원가 포함이라 공개 안 함)
import {session,response} from './_auth.js';
import {sheet} from './_push.js';
export async function onRequestGet({request,env}){
  if(!await session(request,env))return response({error:'로그인이 필요합니다.'},401);
  if(!env.INQUIRY_WEBHOOK_URL||!env.INQUIRY_SECRET)return response({error:'구글 시트 연결 설정이 먼저 필요합니다.'},503);
  try{const d=await sheet(env,{action:'priceList'});return response({ok:true,rows:d.rows||[],error:d.error||'',at:d.at||''})}
  catch(e){return response({error:'단가표를 읽지 못했습니다: '+e.message},502)}
}
