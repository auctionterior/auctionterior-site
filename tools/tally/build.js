// 탈리 사전진단서 블록 만들기 (diag.js 문항 기준, 한 화면에 질문 하나)
// node tools/tally/build.js <사진 주소 앞부분> > tools/tally/blocks.json
const {HOME,SHOP}=JSON.parse(require('fs').readFileSync(__dirname+'/questions.json','utf8'));
const {randomUUID:u}=require('crypto');
const IMG=process.argv[2]||'';
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const html=s=>esc(s).replace(/\n/g,'<br>');
const GOLD='#A8865A',GREY='#8A8178';
function build(P,title,img){
 const B=[];const add=(type,groupType,payload,g)=>B.push({uuid:u(),type,groupUuid:g||u(),groupType,payload});
 let pages=0;const labels=[];
 const brk=label=>{labels.push(label||'다음');add('PAGE_BREAK','PAGE_BREAK',{index:pages,isFirst:pages===0,isLast:false,isQualifiedForThankYouPage:false,button:{label:label||'다음'}});pages++};
 const eyebrow=t=>add('TEXT','TEXT',{html:'<span style="color:'+GOLD+'"><b>'+esc(t)+'</b></span>'});
 const opts=(type,gt,o,req)=>{const g=u();o.forEach((t,i)=>add(type,gt,{index:i,isFirst:i===0,isLast:i===o.length-1,text:t,isRequired:!!req},g))};
 const q=(text,d)=>{add('TITLE','QUESTION',{html:esc(text)});if(d)add('TEXT','TEXT',{html:'<span style="color:'+GREY+'">'+html(d)+'</span>'})};
 const input=x=>{
  if(x.type==='one')opts('MULTIPLE_CHOICE_OPTION','MULTIPLE_CHOICE',x.o,x.req);
  else if(x.type==='many')opts('CHECKBOX','CHECKBOXES',x.o,x.req);
  else if(x.type==='long')add('TEXTAREA','TEXTAREA',{isRequired:!!x.req,placeholder:''});
  else add('INPUT_TEXT','INPUT_TEXT',{isRequired:!!x.req,placeholder:''});
 };
 add('FORM_TITLE','TEXT',{title,html:esc(title)});
 add('HIDDEN_FIELDS','HIDDEN_FIELDS',{hiddenFields:[{uuid:u(),name:'k'}]});
 const total=P.filter(p=>p.qs).length;let sec=0;
 P.forEach(p=>{
  if(p.intro){
   if(img)add('IMAGE','IMAGE',{images:[{name:'cover.jpg',url:img}]});
   eyebrow('옥션테리어하우징 · 사전진단서');
   add('HEADING_2','TEXT',{html:esc(p.h)});
   add('TEXT','TEXT',{html:html(p.d)});
   brk('시작하기');return;
  }
  if(p.pause){eyebrow('잠깐만요');add('TEXT','TEXT',{html:html(p.d)});brk('계속하기');return}
  sec++;const label=sec+' / '+total+' · '+p.h.replace(/^\d+\.\s*/,'');
  if(p.contact){eyebrow(label);q('성함');add('INPUT_TEXT','INPUT_TEXT',{isRequired:true,placeholder:'홍길동'});q('연락처');add('INPUT_TEXT','INPUT_TEXT',{isRequired:true,placeholder:'010-0000-0000'});brk()}
  for(const x of p.qs){eyebrow(label);q(x.q,x.d);input(x);brk()}
  if(p.contact){
   eyebrow('마지막');q('개인정보 수집·이용 동의');
   add('TEXT','TEXT',{html:'<span style="color:'+GREY+'">수집 항목: 성함, 연락처, 공사 장소, 위 답변<br>이용 목적: 인테리어 상담과 미팅 자료 준비<br>보유 기간: 상담 종료 후 1년 뒤 파기 (계약 시 관련 법령 기간)<br>동의하지 않으셔도 전화 상담은 가능합니다.</span>'});
   opts('CHECKBOX','CHECKBOXES',['동의합니다'],true);
  }
 });
 // 마지막 페이지 나누기 뒤에 질문이 없으면 지움
 for(let i=B.length-1;i>=0;i--){if(B[i].type==='PAGE_BREAK'){if(i===B.length-1){B.splice(i,1);pages--}break}}
 const pb=B.filter(b=>b.type==='PAGE_BREAK');labels.push('제출하기');
 // 탈리는 페이지 나누기 i의 글자를 (i+2)번째 페이지 버튼에 씁니다. 첫 페이지 버튼은 편집기에서 따로 정합니다.
 pb.forEach((b,i)=>{b.payload.index=i;b.payload.isFirst=i===0;b.payload.isLast=i===pb.length-1;b.payload.button={label:labels[i+1]}});
 return B;
}
process.stdout.write(JSON.stringify({home:build(HOME,'사전진단서',IMG&&IMG+'home.jpg'),shop:build(SHOP,'매장 사전진단서',IMG&&IMG+'shop.jpg')}));
