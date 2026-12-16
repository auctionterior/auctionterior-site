// 고객용 보기: 편집 칸에 적은 내용(자료①·②)을 표·그래프로 한눈에 보이게 다시 그림. 인쇄·PDF는 이 화면으로 나갑니다.
(()=>{'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ASK='〔확인 필요〕';
const t=s=>String(s??'').trim();
const strip=s=>t(s).replace(/^→\s*(예상 영향|이유)?\s*:?\s*/,'').replace(/^[①②③]\s*/,'');
const num=s=>{const m=String(s??'').replace(/,/g,'').match(/-?\d+(\.\d+)?/);return m?Number(m[0]):null};
const won=n=>Math.round(n).toLocaleString('ko-KR');
const lines=s=>t(s).split('\n').map(x=>x.replace(/^[①②③•\-·]\s*/,'').trim()).filter(x=>x&&x!=='-');
const today=new Date(),ymd=d=>d.getFullYear()+'. '+(d.getMonth()+1)+'. '+d.getDate()+'.';
const ICON={
 check:'<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 minus:'<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M5 10h10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
 warn:'<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 2.5l8 14H2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10 8v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="14.4" r="1.1" fill="currentColor"/></svg>',
 good:'<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6.3 10.3l2.5 2.5 5-5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 cut:'<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 14L14 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
 keep:'<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M10 17s-6-3.6-6-8a3.5 3.5 0 016-2.4A3.5 3.5 0 0116 9c0 4.4-6 8-6 8z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>'};
const BRAND=`<div class="v-brand"><b>AUCTIONTERIOR HOUSING</b><span>(주)옥션테리어하우징 · 대표 박정훈 · 010-9234-6906</span></div>`;
const head=(kicker,title,sub)=>`<header class="v-head">${BRAND}<div class="v-kicker">${esc(kicker)}</div><h1>${esc(title)}</h1><p>${esc(sub)}</p></header>`;
const sec=(n,title,body,cls='')=>`<section class="v-sec ${cls}"><h2><span class="v-n">${n}</span>${esc(title)}</h2>${body}</section>`;
const askify=s=>esc(s).replace(/〔확인 필요〕/g,'<em class="v-ask">확인 예정</em>');
const sign=()=>`<footer class="v-foot"><span>(주)옥션테리어하우징 박정훈</span><span>${ymd(today)}</span></footer>`;

/* 사례 1곳 카드 */
function caseCard(st,projects,cu){const L=projects||[];const cat=/상가|카페|음식|사무|매장/.test((cu&&cu.공간)||'')?'commercial':'residential';const p=L.find(x=>x.id===st.case0)||L.find(x=>x.category===cat)||L[0];if(!p)return '';
 const ph=p.photos||[];const i=Number.isInteger(p.coverIndex)&&p.coverIndex<ph.length?p.coverIndex:0;
 return `<div class="v-case"><img src="${esc(encodeURI(ph[i]||''))}" alt=""><div><div class="v-label">비슷한 조건의 저희 시공사례</div><b>${esc(p.title)}</b>${p.area?`<span class="v-muted"> · ${esc(p.area)}</span>`:''}<p>${esc(t(st.caseWhy0))}</p></div></div>`}

/* 연식 게이지: 0~50년, 이 집 위치 표시 */
function ageGauge(age){if(age==null)return '';const max=50,pos=Math.min(age,max)/max*100;
 const seg=[[0,10,'부분 보수 위주'],[10,20,'샷시·방수 점검'],[20,30,'배관·전기 점검'],[30,50,'재건축 여부 먼저']];
 return `<div class="v-gauge" role="img" aria-label="준공 후 ${age}년 차"><div class="v-gbar">${seg.map(([a,b,l],k)=>`<div class="v-gseg${age>=a&&age<b||(k===3&&age>=30)?' on':''}" style="flex:${b-a}"><span>${a}~${k===3?'':b}년</span><b>${l}</b></div>`).join('')}</div>
 <div class="v-gmark" style="left:${pos}%"><i></i><span>이 집 ${age}년 차</span></div></div>`}

function report(st,cu,projects){const shop=st.area!==undefined&&st.hh===undefined;
 const nm=cu['단지·현장명']||[cu.지역,cu.평수&&cu.평수+'평'].filter(Boolean).join(' ')||'현장';
 const y=num(st.year),age=y&&y>1900?today.getFullYear()-y:null;
 const tiles=shop?[['면적·층',st.area],['전면 폭',st.front],['이전 업종',st.prev],['화장실',st.wc]]
  :[['준공',y?y+'년':st.yearAsk||'',age!=null?age+'년 차':''],['세대수',st.hh],['층',st.fl],['난방',st.heat],['엘리베이터',st.elev],['평형',st.py]];
 const checks=[0,1,2,3].map(i=>[t(st['c'+i+'n']),strip(st['c'+i+'v'])]).filter(r=>r[0]);
 const skips=[0,1,2].map(i=>[t(st['s'+i+'n']),strip(st['s'+i+'v'])]).filter(r=>r[0]);
 const ag=[1,2,3].map(i=>strip(st['ag'+i])).filter(Boolean);
 const keep=lines(st.keep),why=keep.find(x=>/^→/.test(x));
 const steps=[['오늘','이 자료 보내드림'],['미팅',cu.미팅일||'함께 정할 것 3가지'],['실측·견적','현장 확인 후'],[shop?'오픈':'입주',cu.희망시기||'희망 일정']];
 return `<article class="v-page">${head(shop?'점포 사전분석':'현장 사전분석',nm,(cu.성함?cu.성함+' 님, ':'')+'미팅 전에 보내주신 사전진단서를 바탕으로 정리했습니다. 실측 후 달라질 수 있습니다.')}
 ${tiles.every(([k,v])=>!t(v)||t(v)===ASK)?`<p class="v-note">${esc(tiles.map(x=>x[0]).join('·'))} 같은 ${shop?'점포':'단지'} 정보는 미팅 전에 확인해서 알려 드리겠습니다.</p>`:`<div class="v-tiles">${tiles.map(([k,v,s])=>{v=t(v)||ASK;const parts=v.split(/\s·\s/);let main=parts[0];const notes=(main.match(/\(([^)]*)\)/g)||[]).map(x=>x.slice(1,-1));main=main.replace(/\s*\([^)]*\)/g,'');const sub=[s,...notes,...parts.slice(1)].filter(Boolean);
  return `<div class="v-tile"><span>${esc(k)}</span><b>${askify(main)}</b>${sub.map((x,j)=>`<small class="${j===0&&s?'hl':''}">${askify(x)}</small>`).join('')}</div>`}).join('')}</div>`}
 ${!shop&&age!=null?sec(1,'이 집의 나이로 본 공사 포인트',ageGauge(age)):''}
 ${!shop?(t(st.pro)||t(st.con)?sec(age!=null?2:1,'이 집의 특징',`<div class="v-two"><div class="v-card good"><div class="v-ic">${ICON.good}</div><b>좋은 점</b><p>${askify(t(st.pro)||'미팅에서 함께 살펴보겠습니다.')}</p></div><div class="v-card warn"><div class="v-ic">${ICON.warn}</div><b>조심할 점</b><p>${askify(t(st.con)||'미팅에서 함께 살펴보겠습니다.')}</p></div></div>`):'')
  :(t(st.loc)?sec(1,'상권·입지',`<div class="v-card"><p>${askify(t(st.loc))}</p></div>`):'')}
 ${checks.length?sec('★','공사 전에 꼭 확인할 것',`<div class="v-checks">${checks.map((r,i)=>`<div class="v-chk"><div class="v-box"></div><div><b>${esc(r[0])}</b><p>${askify(r[1])}</p></div></div>`).join('')}</div>`,'v-hl'):''}
 ${skips.length?sec('✂','안 하셔도 되는 공사',`<div class="v-skips">${skips.map(r=>`<div class="v-skip"><div class="v-ic cut">${ICON.cut}</div><div><b><s>${esc(r[0])}</s></b><p>${askify(r[1])}</p></div></div>`).join('')}</div>`):''}
 ${keep.length?sec('♡','살리면 좋은 부분',`<div class="v-card keep"><ul class="v-list">${keep.filter(x=>!/^→/.test(x)).map(x=>`<li><span class="v-ic">${ICON.keep}</span>${askify(x)}</li>`).join('')}</ul>${why?`<p class="v-why">${askify(why.replace(/^→\s*/,''))}</p>`:''}</div>`):''}
 ${sec('→','앞으로의 진행',`<ol class="v-steps">${steps.map(([a,b],i)=>`<li class="${i===1?'on':''}"><i>${i+1}</i><b>${esc(a)}</b><span>${esc(b)}</span></li>`).join('')}</ol>`)}
 ${ag.length?sec('◎','미팅에서 함께 정할 것',`<ol class="v-agenda">${ag.map(x=>`<li>${askify(x)}</li>`).join('')}</ol>`):''}
 ${caseCard(st,projects,cu)}${sign()}</article>`}

function budget(st,cu,projects){
 const nm=cu['단지·현장명']||cu.지역||'';const base=num(st.base);
 const plans=[['A안','필수형','꼭 해야 하는 공사만'],['B안','추천형','저희가 권하는 범위'],['C안','완성형','원하시는 걸 다 넣은 안']].map((p,i)=>({k:p[0],n:p[1],d:p[2],v:num(st['p'+i]),raw:t(st['p'+i]),in:lines(st['p'+i+'in']),out:lines(st['p'+i+'out'])}));
 const example=[st.p0,st.p1,st.p2,st.u0m,st.d0m,st.g0m].some(x=>/예시/.test(x||''));
 const mx=Math.max(base||0,...plans.map(p=>p.v||0))*1.08||1;
 const bars=`<div class="v-bars" role="img" aria-label="세 가지 안 금액 비교">${plans.map((p,i)=>`<div class="v-row${i===1?' rec':''}"><span class="v-rl">${p.k} <small>${p.n}</small></span><div class="v-track"><div class="v-fill" style="width:${(p.v||0)/mx*100}%"></div>${base?`<div class="v-base" style="left:${base/mx*100}%"></div>`:''}</div><b class="v-rv">${p.v!=null?won(p.v)+'만원':'-'}</b></div>`).join('')}
  ${base?`<div class="v-baselbl" style="margin-left:calc(84px + (100% - 84px - 92px) * ${base/mx})">기준 예산 ${won(base)}만원</div>`:''}</div>`;
 const cards=`<div class="v-plans">${plans.map((p,i)=>`<div class="v-plan${i===1?' rec':''}">${i===1?'<div class="v-badge">추천</div>':''}<div class="v-pk">${p.k} · ${p.n}</div><div class="v-pv">${p.v!=null?won(p.v):'-'}<small>만원</small></div><div class="v-pd">${p.d}</div>
  <ul>${p.in.map(x=>`<li class="in">${ICON.check}<span>${esc(x)}</span></li>`).join('')}${p.out.map(x=>`<li class="out">${ICON.minus}<span>${esc(x)}</span></li>`).join('')}</ul></div>`).join('')}</div>`;
 // 배분: 힘 줄 곳(+), 기본(+), 아끼는 곳(-)
 const rows=[...[0,1].map(i=>({g:'up',n:t(st['u'+i+'n']),v:num(st['u'+i+'m']),r:strip(st['u'+i+'r'])})),...[0,1].map(i=>({g:'base',n:t(st['n'+i+'n']),v:num(st['n'+i+'m']),r:strip(st['n'+i+'r'])})),...[0,1].map(i=>({g:'down',n:t(st['d'+i+'n']),v:num(st['d'+i+'m']),r:strip(st['d'+i+'r'])}))].filter(r=>r.n);const noAmt=rows.every(r=>r.v==null);
 const am=Math.max(1,...rows.map(r=>Math.abs(r.v||0)));const hasNeg=rows.some(r=>r.v<0);const zero=hasNeg?50:0,room=hasNeg?36:84;
 const GN={up:'힘 줄 곳',base:'기본으로 갈 곳',down:'힘 뺄 곳'};
 const alloc=rows.length&&noAmt?`<div class="v-groups">${['up','base','down'].map(g=>{const rs=rows.filter(r=>r.g===g);return rs.length?`<div class="v-grp ${g}"><b>${GN[g]}</b>${rs.map(r=>`<div><span>${esc(r.n)}</span><small>${esc(r.r)}</small></div>`).join('')}</div>`:''}).join('')}</div>`:rows.length?`<div class="v-alloc" role="img" aria-label="공간별 예산 배분">
  <div class="v-legend"><span><i class="up"></i>힘 줄 곳</span><span><i class="base"></i>기본으로 갈 곳</span>${hasNeg?'<span><i class="down"></i>힘 뺄 곳 (아끼는 금액)</span>':''}<span class="unit">단위: 만원</span></div>
  ${rows.filter(r=>r.v!=null).map(r=>{const w=Math.abs(r.v)/am*room;return `<div class="v-arow ${r.g}"><div class="v-an"><b>${esc(r.n)}</b><small>${esc(r.r)}</small></div><div class="v-atrack">${hasNeg?`<div class="v-zero" style="left:${zero}%"></div>`:''}<div class="v-abar" style="${r.v<0?`right:${100-zero}%`:`left:${zero}%`};width:${w}%"></div><span class="v-av" style="${r.v<0?`right:calc(${100-zero}% + ${w}% + 4px)`:`left:calc(${zero}% + ${w}% + 4px)`}">${r.v>0?'':'−'}${won(Math.abs(r.v))}</span></div></div>`}).join('')}</div>`:'';
 const forks=[0,1].map(i=>({n:t(st['g'+i+'n']),v:num(st['g'+i+'m']),r:t(st['g'+i+'r'])})).filter(x=>x.n);
 const fm=Math.max(1,...forks.map(f=>Math.abs(f.v||0)));
 const fork=forks.length?`<div class="v-forks">${forks.map(f=>`<div class="v-fork"><b>${esc(f.n)}</b>${f.v!=null?`<div class="v-fdiff"><div style="width:${Math.abs(f.v)/fm*100}%"></div><span>차이 약 ${won(Math.abs(f.v))}만원</span></div>`:''}<p>${esc(f.r)}</p></div>`).join('')}</div>`:'';
 const ex=lines(st.ex||(/상가|카페|음식|사무/.test(cu.공간||'')?'집기·장비, 간판 인허가 비용, 건물 관리비·보증금, 철거 후 발견되는 숨은 하자':'가구·가전, 이사, 관리사무소 보증금·승강기 사용료, 철거 후 발견되는 숨은 하자')).join(', ').split(/,\s*/).filter(Boolean);
 return `<article class="v-page">${head('예산 제안서',(cu.성함?cu.성함+' 님 ':'')+'예산 세 가지 안',(nm?nm+' · ':'')+'정밀 견적이 아니라 "돈을 어디에 쓰고 어디서 아낄지"를 보여드리는 자료입니다.')}
 ${example?'<div class="v-example">금액은 실측 전 예시입니다. 현장 확인 후 정확한 견적을 드립니다.</div>':''}
 <div class="v-hero"><div><span>기준 예산 (가구·가전 제외)</span><b>${base?won(base)+'<small>만원</small>':ASK}</b></div><div><span>저희 추천</span><b>B안 <small>추천형</small></b></div></div>
 ${sec(1,'세 가지 안 한눈에 보기',(plans.some(p=>p.v!=null)?bars:'')+cards)}
 ${alloc?sec(2,'B안 기준, 돈을 이렇게 나눠 쓰시길 권합니다',alloc):''}
 ${fork?sec(3,'금액이 크게 갈리는 결정',fork):''}
 ${t(st.op)?`<blockquote class="v-quote"><p>${esc(t(st.op))}</p><cite>대표 박정훈</cite></blockquote>`:''}
 ${ex.length?`<div class="v-ex"><b>이 금액에 들어가지 않은 것</b>${ex.map(x=>`<span>${esc(x)}</span>`).join('')}</div>`:''}
 ${caseCard(st,projects,cu)}${sign()}</article>`}

window.DocView={report,budget};
})();
