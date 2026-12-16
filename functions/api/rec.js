// 미팅 녹음 저장표: 녹음 파일은 커서 태블릿 브라우저가 구글 Apps Script로 바로 보냅니다.
// 여기서는 관리자 로그인을 확인하고, 그 고객 한 명에게만 3시간 동안 쓸 수 있는 서명(HMAC)을 만들어 줍니다.
import {session,safeOrigin,response} from './_auth.js';
const b64url=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export async function onRequestPost({request,env}){
  if(!safeOrigin(request))return response({error:'Origin mismatch'},403);
  if(!await session(request,env))return response({error:'로그인이 필요합니다.'},401);
  if(!env.INQUIRY_WEBHOOK_URL||!env.INQUIRY_SECRET)return response({error:'구글 시트 연결 설정이 필요합니다.'},503);
  let b;try{b=await request.json()}catch{return response({error:'잘못된 요청입니다.'},400)}
  const id=String(b&&b.id||'').replace(/[^0-9A-Za-z-]/g,'').slice(0,30);
  if(!id)return response({error:'고객을 고른 뒤 녹음해 주세요.'},400);
  const exp=Date.now()+3*3600e3;
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(env.INQUIRY_SECRET),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const sig=b64url(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(id+'.'+exp)));
  return response({ok:true,url:env.INQUIRY_WEBHOOK_URL,ticket:{id,exp,sig}});
}
