// 구글폼 상담 신청 등 구글 시트(Apps Script)에서 생긴 일을 휴대폰 앱 알림으로 보냄
// Apps Script 는 앱 알림 서명(ES256)을 못 해서, 같은 비밀값(INQUIRY_SECRET)을 들고 이 주소를 부릅니다.
import {response} from './_auth.js';
import {pushAll} from './_push.js';

async function same(a,b){
  const e=new TextEncoder(),h=s=>crypto.subtle.digest('SHA-256',e.encode(s));
  const [x,y]=await Promise.all([h(a),h(b)]);
  const u=new Uint8Array(x),v=new Uint8Array(y);let d=0;for(let i=0;i<u.length;i++)d|=u[i]^v[i];return d===0;
}
const txt=(s,n)=>String(s??'').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').trim().slice(0,n);

export async function onRequestPost({request,env}){
  if(!env.INQUIRY_WEBHOOK_URL||!env.INQUIRY_SECRET)return response({error:'설정 전입니다.'},503);
  let b;try{b=await request.json()}catch{return response({error:'잘못된 요청입니다.'},400)}
  if(!b||typeof b.secret!=='string'||!await same(b.secret,env.INQUIRY_SECRET))return response({error:'unauthorized'},401);
  const title=txt(b.title,80);if(!title)return response({error:'제목이 없습니다.'},400);
  try{
    const r=await pushAll(env,{title,body:txt(b.body,300),url:'/crm.html',tag:txt(b.tag,60)||undefined});
    return response({ok:true,...r});
  }catch(e){return response({error:'알림 실패: '+e.message},502)}
}
