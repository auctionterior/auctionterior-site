// 웹 푸시(앱 알림) 보내기: VAPID 서명(ES256) + 내용 암호화(RFC 8291 aes128gcm). 외부 라이브러리 없이 WebCrypto만 사용.
// 알림 받을 휴대폰 목록과 VAPID 키는 구글 시트(Apps Script 스크립트 속성)에 보관합니다.
const enc=new TextEncoder();
export const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export const unb64u=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((s.length+3)%4)),c=>c.charCodeAt(0));
const cat=(...a)=>{const o=new Uint8Array(a.reduce((n,x)=>n+x.length,0));let i=0;for(const x of a){o.set(x,i);i+=x.length}return o};

export async function sheet(env,body){
  const r=await fetch(env.INQUIRY_WEBHOOK_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,secret:env.INQUIRY_SECRET}),redirect:'follow'});
  const d=await r.json().catch(()=>null);
  if(!r.ok||!d||!d.ok)throw Error(d&&d.error||('HTTP '+r.status));
  return d;
}

export async function newVapid(){
  const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  return {pub:b64u(await crypto.subtle.exportKey('raw',k.publicKey)),jwk:await crypto.subtle.exportKey('jwk',k.privateKey)};
}

export async function vapidHeader(endpoint,vapid){
  const aud=new URL(endpoint).origin;
  const h=b64u(enc.encode(JSON.stringify({typ:'JWT',alg:'ES256'})));
  const c=b64u(enc.encode(JSON.stringify({aud,exp:Math.floor(Date.now()/1000)+12*3600,sub:'https://auctionterior.co.kr'})));
  const key=await crypto.subtle.importKey('jwk',vapid.jwk,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
  const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc.encode(h+'.'+c));
  return 'vapid t='+h+'.'+c+'.'+b64u(sig)+', k='+vapid.pub;
}

async function hkdf(salt,ikm,info,len){
  const k=await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},k,len*8));
}

export async function encrypt(sub,text){
  const ua=unb64u(sub.keys.p256dh),auth=unb64u(sub.keys.auth);
  const as=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
  const asPub=new Uint8Array(await crypto.subtle.exportKey('raw',as.publicKey));
  const uaKey=await crypto.subtle.importKey('raw',ua,{name:'ECDH',namedCurve:'P-256'},false,[]);
  const secret=new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:uaKey},as.privateKey,256));
  const ikm=await hkdf(auth,secret,cat(enc.encode('WebPush: info\0'),ua,asPub),32);
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const cek=await hkdf(salt,ikm,enc.encode('Content-Encoding: aes128gcm\0'),16);
  const nonce=await hkdf(salt,ikm,enc.encode('Content-Encoding: nonce\0'),12);
  const key=await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']);
  const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce},key,cat(enc.encode(text),new Uint8Array([2]))));
  return cat(salt,new Uint8Array([0,0,16,0]),new Uint8Array([65]),asPub,ct);
}

export async function sendOne(sub,vapid,payload){
  const body=await encrypt(sub,JSON.stringify(payload));
  const r=await fetch(sub.endpoint,{method:'POST',headers:{Authorization:await vapidHeader(sub.endpoint,vapid),TTL:'86400',Urgency:'high','Content-Encoding':'aes128gcm','Content-Type':'application/octet-stream'},body});
  return r.status;
}

// 등록된 모든 휴대폰에 알림. 만료된 구독(404/410)은 시트에서 지움.
export async function pushAll(env,payload){
  if(!env.INQUIRY_WEBHOOK_URL||!env.INQUIRY_SECRET)return {sent:0};
  const d=await sheet(env,{action:'pushGet'});
  if(!d.vapid||!d.subs||!d.subs.length)return {sent:0};
  let sent=0;
  for(const s of d.subs){
    try{const st=await sendOne(s,d.vapid,payload);if(st===404||st===410)await sheet(env,{action:'pushDel',endpoint:s.endpoint});else if(st<300)sent++}catch(e){console.error('push',e.message)}
  }
  return {sent};
}
