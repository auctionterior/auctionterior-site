const {HOME,SHOP}=JSON.parse(require('fs').readFileSync(__dirname+'/questions.json','utf8'));
const {randomUUID:u}=require('crypto');
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const html=s=>esc(s).replace(/\n/g,'<br>');
function build(P,title){
 const B=[];const add=(type,groupType,payload,g)=>B.push({uuid:u(),type,groupUuid:g||u(),groupType,payload});
 add('FORM_TITLE','TEXT',{title,html:esc(title)});
 add('HIDDEN_FIELDS','HIDDEN_FIELDS',{hiddenFields:[{uuid:u(),name:'k'}]});
 const opts=(type,gt,o,req)=>{const g=u();o.forEach((t,i)=>add(type,gt,{index:i,isFirst:i===0,isLast:i===o.length-1,text:t,isRequired:!!req},g))};
 const q=(text,d)=>{add('TITLE','QUESTION',{html:esc(text)});if(d)add('TEXT','TEXT',{html:'<span style="color:#777">'+html(d)+'</span>'})};
 P.forEach((p,pi)=>{
  if(pi>0)add('PAGE_BREAK','PAGE_BREAK',{index:pi-1,isFirst:pi===1,isLast:pi===P.length-1,isQualifiedForThankYouPage:false});
  if(p.h&&!p.intro)add('TEXT','TEXT',{html:'<b>'+esc(p.h)+'</b>'});
  if(p.intro){add('TEXT','TEXT',{html:'<b>'+esc(p.h)+'</b>'});add('TEXT','TEXT',{html:html(p.d)})}
  if(p.pause)add('TEXT','TEXT',{html:html(p.d)});
  if(p.contact){q('성함');add('INPUT_TEXT','INPUT_TEXT',{isRequired:true,placeholder:'홍길동'});q('연락처');add('INPUT_TEXT','INPUT_TEXT',{isRequired:true,placeholder:'010-0000-0000'})}
  for(const x of p.qs||[]){
   q(x.q,x.d);
   if(x.type==='one')opts('MULTIPLE_CHOICE_OPTION','MULTIPLE_CHOICE',x.o,x.req);
   else if(x.type==='many')opts('CHECKBOX','CHECKBOXES',x.o,x.req);
   else if(x.type==='long')add('TEXTAREA','TEXTAREA',{isRequired:!!x.req,placeholder:''});
   else add('INPUT_TEXT','INPUT_TEXT',{isRequired:!!x.req,placeholder:''});
  }
  if(p.contact){
   q('개인정보 수집·이용 동의');
   add('TEXT','TEXT',{html:'수집 항목: 성함, 연락처, 공사 장소, 위 답변<br>이용 목적: 인테리어 상담과 미팅 자료 준비<br>보유 기간: 상담 종료 후 1년 뒤 파기 (계약 시 관련 법령 기간)<br>동의하지 않으셔도 전화 상담은 가능합니다.'});
   opts('CHECKBOX','CHECKBOXES',['동의합니다'],true);
  }
 });
 return B;
}
const out={home:build(HOME,'사전진단서 · 집 (옥션테리어하우징)'),shop:build(SHOP,'사전진단서 · 매장 (옥션테리어하우징)')};
process.stdout.write(JSON.stringify(out));
