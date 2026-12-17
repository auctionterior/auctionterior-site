// 사무실 현황 '대표님 할 일' 목록. 데이터: 드라이브 AI사무실_대표할일.json (/api/todo). 미리보기에서는 office-todo-demo.json.
{
const box=document.getElementById("todo");
if(box){
const PROJ="https://claude.ai/code/project/chan_01A4wFSv7ErDt7mfyhRky9ws";
const DEPT={planning:"기획실",content:"콘텐츠팀",homepage:"홈페이지팀",sales:"영업·상담팀",site:"시공관리팀",ads:"광고·분석팀",admin:"경영지원팀",ceo:"대표실"};
const COL={planning:"#7a5cff",content:"#ff8a3d",homepage:"#18a0b4",sales:"#e8487a",site:"#3f6f4e",ads:"#3b6ff0",admin:"#6b8f3a",ceo:"#ff5a3c"};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const css=document.createElement("style");
css.textContent=`.todo{background:#fff;color:#191c1b;border-radius:8px;padding:14px 14px 10px;margin-bottom:12px;box-shadow:0 0 0 3px #0c1110}
.todo h2{font:400 24px/1.1 "Do Hyeon",sans-serif;margin:0 0 2px;display:flex;align-items:center;gap:8px}.todo h2 b{background:#ff5a3c;color:#fff;border-radius:999px;font:800 13px "Gothic A1",sans-serif;padding:2px 9px}
.todo .tsub{font-size:12.5px;color:#5d6461;margin:0 0 8px}
.todo ul{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.todo li{display:grid;grid-template-columns:44px minmax(0,1fr);align-items:start;border:1px solid #e3e6e4;border-radius:8px;padding:4px 8px 6px 0}
.todo li.done{opacity:.55}.todo li.done .tt{text-decoration:line-through}
.todo input{width:22px;height:22px;margin:10px auto 0;display:block;accent-color:#26a364;cursor:pointer}
.todo .tt{font-weight:800;font-size:14.5px;line-height:1.35;padding-top:8px}
.todo .td{font-size:13px;color:#5d6461;margin-top:2px}
.todo .tm{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;margin-top:4px;font-size:12.5px;color:#5d6461}
.todo .tm .dp{font-weight:800;color:var(--c)}
.todo .tm a{color:#ff5a3c;font-weight:800;text-decoration:none;min-height:28px;display:inline-flex;align-items:center}
.todo .more{margin-top:8px;width:100%;min-height:40px;border:0;border-radius:8px;background:#f1f2f1;font-weight:800;cursor:pointer}
.todo .terr{font-size:13px;color:#b8321c}
@media(min-width:1000px){.stage .wrap{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:14px;align-items:start}.stage .wrap>.todo{grid-column:2;grid-row:1/span 4;margin:0;position:sticky;top:10px;max-height:calc(100vh - 20px);overflow-y:auto}.stage .wrap>:not(.todo){grid-column:1}.stage .wrap>.map{margin:0;width:100%}}`;
document.head.appendChild(css);
let D=null,showDone=false;
const url=t=>t&&/^cmsg_[A-Za-z0-9]+$/.test(t)?`${PROJ}?thread=${t}`:PROJ;
function draw(msg){
 if(!D){box.innerHTML=`<h2>대표님 할 일</h2><p class="${msg?"terr":"tsub"}">${esc(msg||"불러오는 중…")}</p>`;return}
 const all=(D.items||[]).filter(i=>i&&i.id&&i.text),open=all.filter(i=>!i.done),done=all.filter(i=>i.done);
 const row=i=>`<li class="${i.done?"done":""}"><input type="checkbox" data-t="${esc(i.id)}" ${i.done?"checked":""} aria-label="${esc(i.text)} 완료"><div><div class="tt">${esc(i.text)}</div>${i.detail?`<div class="td">${esc(i.detail)}</div>`:""}<div class="tm">${i.dept?`<span class="dp" style="--c:${COL[i.dept]||"#5d6461"}">${esc(DEPT[i.dept]||i.dept)}</span>`:""}${i.done?`<span>완료 ${esc(i.doneAt||"")}</span>`:i.added?`<span>${esc(i.added)} 추가</span>`:""}<a href="${esc(url(i.thread))}" target="_blank" rel="noopener">대화 열기 ›</a></div></div></li>`;
 box.innerHTML=`<h2>대표님 할 일 <b>${open.length}</b></h2><p class="tsub">${esc(D.updated||"")} 기준 · 담당 대화가 일을 끝내면 완료로 바뀌어요${msg?` · <span class="terr">${esc(msg)}</span>`:""}</p>
 <ul>${open.map(row).join("")||'<li><div></div><div class="tt">지금은 할 일이 없어요</div></li>'}</ul>
 ${done.length?`<button class="more" id="tdMore">${showDone?"완료한 일 숨기기":`완료한 일 ${done.length}개 보기`}</button>${showDone?`<ul style="margin-top:6px">${done.map(row).join("")}</ul>`:""}`:""}`;
}
box.addEventListener("click",e=>{if(e.target.id==="tdMore"){showDone=!showDone;draw()}});
box.addEventListener("change",async e=>{const c=e.target.closest("input[data-t]");if(!c)return;const id=c.dataset.t,done=c.checked;
 const it=(D.items||[]).find(i=>i.id===id);if(it){it.done=done;it.doneAt=done?"방금":""}draw();
 try{const r=await fetch("/api/todo",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,done})});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||r.status);if(j.items)D=j;draw()}
 catch(x){if(it){it.done=!done;it.doneAt=""}draw("저장 못 했어요: "+x.message)}});
async function load(){
 try{const r=await fetch("/api/todo",{cache:"no-store",credentials:"same-origin"});const j=await r.json().catch(()=>({}));
  if(!r.ok&&/\.pages\.dev$|^localhost$|^127\./.test(location.hostname)){const x=await fetch("office-todo-demo.json",{cache:"no-store"});if(x.ok){D=await x.json();return draw()}}
  if(!r.ok)throw Error(j.error||r.status);D=j;draw()}
 catch(x){draw(/로그인/.test(x.message)?"고객관리 앱에서 로그인하면 보여요":"할 일을 읽지 못했어요: "+x.message)}}
draw();load();
}
}
