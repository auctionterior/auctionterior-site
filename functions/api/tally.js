// 탈리(Tally) 사전진단서 응답 받기 → 구글 시트의 해당 고객 칸 + 휴대폰 알림
// 탈리 폼 > Integrations > Webhooks 에 https://auctionterior.co.kr/api/tally 를 넣고,
// 같은 화면의 Signing secret 값을 Cloudflare 변수 TALLY_SIGNING_SECRET(비밀)에 넣습니다.
// 폼 주소 뒤에 ?k=접수번호 를 붙여 보내면(숨은 칸 k) 그 고객 카드에 바로 붙습니다.
import {response} from './_auth.js';
import {saveDiag} from './_diag.js';
import {Q2K} from './_diagq.js';

const enc=new TextEncoder();
async function verify(raw,sig,secret){
  if(!sig)return false;
  const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const mac=new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(raw)));
  const want=btoa(String.fromCharCode(...mac));
  if(want.length!==sig.length)return false;
  let d=0;for(let i=0;i<want.length;i++)d|=want.charCodeAt(i)^sig.charCodeAt(i);
  return d===0;
}

// 대표님이 탈리에서 질문 문장을 고쳐도 중요한 칸은 낱말로 찾습니다
const WORDS=[[/성함|이름/,'_name'],[/연락처|전화/,'_phone'],[/개인정보/,'_agree'],[/피하고 싶은/,'가장 피하고 싶은 일'],[/꼭 (지키|힘을)/,'꼭 지키고 싶은 것'],[/줄이거나|줄여도/,'줄여도 되는 것'],[/예산은 어느|공사 예산/,'예산'],[/단지명|주소나 건물명/,'단지·현장'],[/^평수|^면적/,'평수'],[/오래 머물/,'가장 오래 머무는 공간'],[/오픈 목표일/,'오픈 목표일']];
const keyOf=label=>{const l=String(label||'').trim();if(Q2K[l])return Q2K[l];for(const [re,k] of WORDS)if(re.test(l))return k;return l.replace(/\s*\(.*?\)\s*$/,'').slice(0,40)};

function valueOf(f){
  const v=f.value;
  if(Array.isArray(v)){
    if(v.length&&typeof v[0]==='object')return v.map(x=>x&&(x.url||x.name)).filter(Boolean).join(', ');
    const o=Object.fromEntries((f.options||[]).map(x=>[x.id,x.text]));
    return v.map(x=>o[x]??x).join(', ');
  }
  if(v===true)return '예';if(v===false||v==null)return '';
  return String(v);
}

export async function onRequestPost(ctx){
  const {request,env}=ctx;
  if(!env.TALLY_SIGNING_SECRET||!env.INQUIRY_WEBHOOK_URL||!env.INQUIRY_SECRET)return response({error:'설정 전입니다.'},503);
  const raw=await request.text();
  if(raw.length>200000)return response({error:'too large'},413);
  if(!await verify(raw,request.headers.get('Tally-Signature')||'',env.TALLY_SIGNING_SECRET))return response({error:'unauthorized'},401);
  let p;try{p=JSON.parse(raw)}catch{return response({error:'bad json'},400)}
  if(p.eventType!=='FORM_RESPONSE')return response({ok:true,skip:true});
  const answers={};let id='',kind='',name='',phone='';
  for(const f of (p.data&&p.data.fields)||[]){
    if(f.type==='CHECKBOXES'&&!Array.isArray(f.value))continue; // 보기마다 따로 오는 칸은 건너뜀
    const val=valueOf(f).trim();
    if(f.type==='HIDDEN_FIELDS'){if(f.label==='k')id=val;else if(f.label==='t')kind=val;continue}
    if(!val)continue;
    const k=keyOf(f.label);
    if(k==='_name')name=val;else if(k==='_phone')phone=val;else if(k==='_agree')continue;
    else answers[k]=answers[k]?answers[k]+', '+val:val;
  }
  if(kind)answers['공간']=answers['공간']||(kind==='shop'?'상가':'');
  if(!answers['공간'])delete answers['공간'];
  try{await saveDiag(env,{id,name,phone,answers},x=>ctx.waitUntil(x));return response({ok:true})}
  catch(e){console.error('tally',e.message);return response({error:'저장 실패'},502)} // 탈리가 나중에 다시 보냄
}
