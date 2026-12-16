// 고객용 자료 보기 (/r/<토큰>). 로그인 없이 열리고, 토큰을 아는 사람만 볼 수 있습니다.
const page=(title,body,status=200)=>new Response(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>${title}</title><link rel="stylesheet" href="/docs-view.css?v=4"><style>body{margin:0;background:#efebe5;font-family:'Apple SD Gothic Neo','Noto Sans KR',system-ui,sans-serif}#view{display:block!important}.msg{max-width:480px;margin:20vh auto;text-align:center;color:#5b5248;font-size:15px;line-height:1.7;padding:0 20px}.pdf{position:fixed;right:14px;bottom:14px;background:#2b2723;color:#f7f3ee;border:0;border-radius:24px;padding:10px 16px;font-size:14px;box-shadow:0 4px 14px #0003}@media print{.pdf{display:none}}@media screen and (max-width:820px){#view .v-page{margin:0;box-shadow:none;padding:18px 14px}}</style></head><body>${body}</body></html>`,{status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex','Referrer-Policy':'no-referrer'}});
const NOT='<p class="msg">자료를 찾을 수 없습니다.<br>링크가 맞는지 확인해 주시거나 옥션테리어하우징(010-9234-6906)으로 연락 주세요.</p>';
export async function onRequestGet({params,env}){
  const t=String(params.t||'');
  if(!/^[0-9a-f]{20}$/.test(t)||!env.INQUIRY_WEBHOOK_URL||!env.INQUIRY_SECRET)return page('옥션테리어하우징',NOT,404);
  let d;
  try{const r=await fetch(env.INQUIRY_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'shareGet',secret:env.INQUIRY_SECRET,token:t}),redirect:'follow'});d=await r.json().catch(()=>null)}catch{}
  if(!d||!d.ok||!d.data)return page('옥션테리어하우징',NOT,404);
  let o;try{o=JSON.parse(d.data)}catch{return page('옥션테리어하우징',NOT,404)}
  const title=(o.kind==='budget'?'예산 제안서':'현장 사전분석')+' | 옥션테리어하우징';
  const json=JSON.stringify(o).replace(/</g,'\\u003c');
  return page(title,`<div id="view"></div><button class="pdf" onclick="print()">PDF로 저장</button><script src="/docs-view.js?v=5"></script><script>(async()=>{const o=${json};let p=[];try{p=(await (await fetch('/data/projects.json')).json()).filter(x=>x.published!==false)}catch{}document.getElementById('view').innerHTML=DocView[o.kind](o.state,o.customer,p)})()</script>`);
}
