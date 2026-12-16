// 고객관리 앱(자료① 화면)의 [AI 초안 만들기] → Claude가 현장 사전분석 초안을 쓰고 시트에 저장. 관리자 로그인한 경우만.
import {session,safeOrigin,response} from './_auth.js';
import {draftReport,saveDraft} from './_analyze.js';
import {aptFacts,mergeApt} from './_apt.js';

export async function onRequestPost({request,env}){
  if(!safeOrigin(request))return response({error:'Origin mismatch'},403);
  if(!await session(request,env))return response({error:'로그인이 필요합니다.'},401);
  let b;try{b=await request.json()}catch{return response({error:'잘못된 요청입니다.'},400)}
  const cu=b&&typeof b.customer==='object'&&b.customer||null;
  if(!cu)return response({error:'고객 정보가 없습니다.'},400);
  if(!String(cu.진단서답변||'').trim()&&!String(cu.제일걱정||'').trim())return response({error:'사전진단서 답이 아직 없습니다. 진단서가 오면 다시 눌러 주세요.'},400);
  try{
    const [d0,af]=await Promise.all([draftReport(env,cu),aptFacts(env,cu).catch(e=>{console.error('apt',e.message);return null})]);
    const draft=mergeApt(d0,af);
    let saved=false;
    if(cu.접수번호&&env.INQUIRY_WEBHOOK_URL&&env.INQUIRY_SECRET){try{await saveDraft(env,String(cu.접수번호),draft);saved=true}catch(e){console.error('save draft',e.message)}}
    return response({ok:true,draft,saved});
  }catch(e){
    console.error('analyze',e.message);
    return response({error:e.status===503?e.message:'AI 초안을 만들지 못했습니다: '+e.message},e.status===503?503:502);
  }
}
