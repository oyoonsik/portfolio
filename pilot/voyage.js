(()=>{
'use strict';
const $=(s,e=document)=>e.querySelector(s), $$=(s,e=document)=>Array.from(e.querySelectorAll(s));
const BASE='',thumb=name=>BASE+'assets/preview/'+name+'.webp';
const local=url=>url.startsWith('https://')?url:BASE+url;
const arrow='<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 24 24 4M4 4h20v20"/></svg>';
const two=n=>String(n).padStart(2,'0');
const gallery=window.GALLERY;
const stemArt=gallery.find(item=>item.title==='스템벨');
const stembell={
  key:'stembell',title:'스템벨 룰렛 이벤트',kind:'Interactive Event',type:'룰렛 이벤트',
  role:'상세페이지 디자인 · 룰렛 인터랙션',
  desc:'제품을 살펴본 뒤 바로 이벤트에 참여할 수 있도록 상세페이지 중간에 룰렛을 배치했습니다. 원본의 여섯 칸에 맞춰 회전판이 멈추면 해당 혜택이 표시됩니다.',
  note:'기존 디자인으로 다시 만든 체험용 룰렛입니다. 개인정보를 수집하지 않으며 실제 혜택은 지급되지 않습니다.'
};
const editions=$('.editions');
document.addEventListener('click',e=>{
 if(!editions.contains(e.target)||e.target.closest('a'))editions.open=false
});
document.addEventListener('focusin',e=>{if(!editions.contains(e.target))editions.open=false});
editions.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&editions.open){editions.open=false;$('summary',editions).focus()}
});
const byKey=new Map(window.works.map(item=>[item.key,item]));
// One route drives each chapter, its viewer, and the work map.
const scenes=[
 [byKey.get('genie-reel'),'lamp','지니앤솔루션','광고대행사 홈페이지에 성과 예측 도구를 구현했습니다. 전환율을 바꿔 예상 매출을 비교해 보세요.','113,185,255','ice','wand'],
 [byKey.get('design-studio'),'design-studio',byKey.get('design-studio').title,byKey.get('design-studio').summary,'103,242,209','ice','review'],
 [byKey.get('kwangdong'),'gold','광동 침향환<br>프리미엄','나무 상자부터 금빛 용기까지, 포장을 여는 여섯 장면을 스크롤과 드래그로 구현했습니다.','255,200,117','amber','unbox'],
 [byKey.get('web0'),'adflow','AdFlow<br>Landing','상담 폼을 AdFlow DB에 연결했습니다. 관리자는 신청이 들어온 페이지와 접수 날짜로 상담 내역을 찾을 수 있습니다.','107,232,255','ice','send'],
 [stembell,'stembell','스템벨<br>룰렛 이벤트','스템벨 상세페이지의 룰렛을 다시 구현했습니다. 직접 돌려서 어떤 혜택이 나오는지 확인해 보세요.','255,157,88','mars','prize'],
 [byKey.get('yahoman-reel'),'pack','야호맨 골드','스크롤하면 상자가 열리고 낱개 포장이 올라옵니다. 제품을 드래그해 옆면도 볼 수 있습니다.','191,149,255','mars','launch'],
 [byKey.get('web1'),'odd','STUDIO<br>O.D.D','작업을 먼저 보여주고, 궁금한 제작 서비스와 스튜디오 소개로 이어지도록 구성한 개인 프로젝트입니다.','185,205,255','ice','flag'],
 [byKey.get('web3'),'kits','Landing<br>Templates','제품과 캠페인이 바뀔 때마다 같은 신청 폼을 다시 만들지 않도록 공통 구조를 설계했습니다.','112,237,207','mars','build'],
 [byKey.get('web2'),'vows','Wedding<br>Invitation','제 결혼식을 위해 만든 모바일 청첩장입니다. 하객의 사진 업로드와 Google Sheets 연동을 직접 구현했습니다.','255,172,196','amber','love']
];
const works=scenes.map(([project])=>project);
const dialog=$('#view'),scrollPane=$('.dialog-scroll'),visual=$('#visual');
const route=$('#route'),map=$('#map');

const motion=()=>!document.documentElement.classList.contains('motion-off');
let current=0,collection=works,mode='',trigger=null;
function makeImg(src,alt,lazy=true){
 const pic=new Image();pic.loading=lazy?'lazy':'eager';pic.decoding='async';pic.alt=alt;pic.src=src;
 return pic
}

const img=(path,cls='')=>'<img draggable="false" alt="" class="'+cls+'" src="'+BASE+path+'">';
const shot=(key,w=1280,cls='')=>img('assets/preview/'+key+'-'+w+'.webp',cls);
const phone=(key,cls='')=>'<div class="handset '+cls+'">'+shot(key,390)+'</div>';
const videoArt=(src,poster,cls)=>'<video preload="none" playsinline muted loop aria-hidden="true" data-clip="'+BASE+src+'" poster="'+BASE+poster+'" class="'+cls+'"></video>';
// Show the exact artwork in its original proportions. The hub and top marker stay fixed.
const prizes=['전체 혜택 당첨!','피부 고민 무료 상담','스템벨 역대급 최저가','피부 고민 무료 상담','3세트 할인','스템벨 역대급 최저가'];
const spinner=()=>'<div class="roulette">'+
 '<button type="button" class="spin" aria-label="스템벨 체험용 룰렛 돌리기">'+
 '<span class="dial" aria-hidden="true"></span><span class="hub" aria-hidden="true"></span>'+
 '<span class="pin" aria-hidden="true"></span></button>'+
 '<p role="status" class="prize">GO를 눌러 룰렛을 돌려보세요</p></div>';
function enableWheel(root){
 const button=$('.spin',root),dial=$('.dial',button),label=$('.prize',root);
 let angle=-30,busy=false;
 button.onclick=()=>{
  if(busy)return;
  const pick=Math.floor(Math.random()*prizes.length);
  // The first wedge is centred 30 degrees clockwise from the pointer.
  const end=-30-60*pick;
  const travel=1440+(end-angle+360)%360;
  const animate=motion()&&typeof dial.animate==='function';
  function finish(){
    window.removeEventListener('studio-motion',stop);
    if(!button.isConnected)return;
    angle=end;dial.style.transform='rotate('+angle+'deg)';
    root.classList.remove('turning');root.classList.add('won');
    label.textContent='체험 결과 · '+prizes[pick];
    button.setAttribute('aria-label','스템벨 체험용 룰렛 다시 돌리기');
    button.removeAttribute('aria-disabled');busy=false;
    if(root.closest('.stage'))window.dispatchEvent(new Event('wheel-prize'))
  }
  let turn;
  function stop(){if(!motion())turn?.finish()}
  if(!animate){finish();return}
  busy=true;button.setAttribute('aria-disabled','true');
  root.classList.remove('won');root.classList.add('turning');
  label.textContent='룰렛이 돌아가고 있어요';
  turn=dial.animate([{transform:'rotate('+angle+'deg)'},{transform:'rotate('+(angle+travel)+'deg)'}],
   {duration:2750,easing:'cubic-bezier(.14,.62,.16,1)'});
  window.addEventListener('studio-motion',stop);
  turn.finished.then(finish,()=>window.removeEventListener('studio-motion',stop));
 };
}
function showEvent(desc){
 visual.innerHTML=spinner();enableWheel($('.roulette',visual));
 desc.innerHTML='<p class="d-role"><b>담당</b> '+stembell.role+'</p><p>'+stembell.desc+
  '</p><p class="note">'+stembell.note+'</p><button type="button" class="see">상세페이지 원본 보기 ↓</button>';
 $('.see',desc).onclick=()=>{
   dialog.dataset.type='design';
   desc.innerHTML='<button class="see" type="button">← 룰렛 체험으로 돌아가기</button>';
   const back=$('.see',desc);
   back.onclick=()=>{show();$('.spin',visual).focus({preventScroll:true})};
   visual.replaceChildren();
   showArt(stemArt);
   scrollPane.scrollTo({top:0,behavior:'instant'});back.focus({preventScroll:true})
 };
}

// A local, illustrative forecast using the public GENIE LAB defaults.
function mountForecast(stop){
 const budget=3000000,cpc=1000,orderValue=80000;
 const rates=Array.from({length:7},(_,i)=>1.5+i*.5);
 const sales=rate=>Math.round(budget/cpc*rate/100)*orderValue;
 const maxSales=sales(rates[rates.length-1]);
 const stage=$('.stage',stop);
 $('.project',stop).insertAdjacentHTML('beforebegin',`
  <div class="forecast-control">
   <label for="genie-rate">구매 전환율 <strong>3%</strong></label>
   <input class="forecast-range" id="genie-rate" type="range" min="1.5" max="4.5" value="3" step="0.5" aria-describedby="genie-inputs">
   <small id="genie-inputs">월 광고비 300만 원 · 클릭당 1,000원 · 객단가 8만 원</small>
  </div>`);
 stage.insertAdjacentHTML('beforeend',`
  <svg class="wand-ray" aria-hidden="true" width="100%" height="100%"><path id="magic-ray" pathLength="1"></path><use href="#magic-ray"/></svg>
  <div class="forecast-chart" role="group" aria-label="전환율별 예상 광고 성과">
   <output for="genie-rate" class="metrics" aria-live="polite">
    <span>월 예상 매출 <b class="sales"></b></span>
    <span>예상 ROAS <b class="roas"></b></span>
   </output>
   <div class="columns">${rates.map((rate,i)=>`<button type="button" tabindex="-1" style="--n:${i};--level:${100*sales(rate)/maxSales}%" aria-label="구매 전환율 ${rate}% 선택"><i></i><span>${rate}%</span></button>`).join('')}</div>
  </div>`);
 const slider=$('.forecast-range',stop),columns=$$('.columns button',stop);
 const label=$('.forecast-control strong',stop),total=$('.sales',stop),roas=$('.roas',stop);
 function update(){
   const rate=Number(slider.value),revenue=sales(rate);
   label.textContent=rate+'%';
   slider.setAttribute('aria-valuetext',rate+'%');
   slider.style.setProperty('--amount',100*(rate-slider.min)/(slider.max-slider.min)+'%');
   total.textContent=(revenue/10000).toLocaleString('ko-KR')+'만 원';
   roas.textContent=Math.round(100*revenue/budget)+'%';
   columns.forEach((button,i)=>button.setAttribute('aria-pressed',String(rate===rates[i])));
 }
 columns.forEach((button,i)=>button.onclick=()=>{slider.value=rates[i];slider.dispatchEvent(new Event('input'))});
 slider.oninput=()=>{
   update();
   if(motion())window.dispatchEvent(new Event('genie-cast'));
 };
 update();
}
function showGenie(desc,p){
 const external=(href,text,cls)=>'<a class="'+cls+'" href="'+href+'" target="_blank" rel="noopener">'+text+' '+arrow+'</a>';
 desc.innerHTML=`<p class="d-role"><b>담당</b> ${p.role}</p>
 <p>${p.desc}</p><p class="note">${p.note}</p>
 <p class="genie-tools">JavaScript · GSAP · Three.js · Node.js · PHP</p>
 <div class="genie-actions">${external(p.url,'홈페이지 보기','see')}${external(p.url+'?gns_page=lab#simulate','GENIE LAB','see')}</div>`;
 visual.innerHTML=`<div class="genie-preview"></div>
 <div class="genie-tabs" role="group" aria-label="프로젝트 미리보기">
  <button type="button">홈페이지</button><button type="button">GENIE LAB</button><button type="button">THE GENIE Reel</button>
 </div>
 <div class="genie-reel-link"><span>스크롤 연출 · 16초</span>${external(local(p.reel),'시네마틱 시안 보기','reel-link')}</div>`;
 const preview=$('.genie-preview',visual),options=$$('.genie-tabs button',visual);
 function select(index){
  options.forEach((option,i)=>option.setAttribute('aria-pressed',String(i===index)));
  const prev=$('video',preview);if(prev)prev.pause();
  const media=index===2?video(local(p.src),'projects/genie/genie-start.jpg','THE GENIE Reel 시네마틱 시안'):
    makeImg('pilot/genie-'+(index?'lab':'site')+'.webp',index?'GENIE LAB 성과 시뮬레이션 화면':'지니앤솔루션 홈페이지 첫 화면',false);
  preview.replaceChildren(media);
 }
 options.forEach((button,i)=>button.onclick=()=>select(i));select(0);
}
// Only rendered samples are public. The working files and Photoshop stay on the local PC.
function mountWorkshop(root){
 const asset=(name,ext='webp')=>'pilot/workshop-'+name+'.'+ext;
 const wide=asset('wide');
 const groups=[
  {label:'배너 제작',icon:'M2 4h20v16H2zM6 15l4-4 3 3 3-3 3 3M7 8h1',views:[
   ['작업 화면',thumb('design-studio-1280')+'?v=2','배너 제작 화면. 같은 제품과 문구를 세 가지 광고 규격에 배치한 모습'],
   ['가로형',wide,'가로형 배너 1200 × 628, 왼쪽에 한가위 선물 문구와 오른쪽에 제품 배치'],
   ['정사각형',asset('square'),'정사각형 배너 1200 × 1200, 문구 아래에 제품 배치'],
   ['세로형',asset('tall'),'세로형 배너 960 × 1200, 제품을 아래쪽에 크게 배치']
  ]},
  {label:'상세페이지',icon:'M2 4h20v16H2zM9 4v16M15 4v16',views:[['메인 시안 3종']]},
  {label:'GIF 제작',icon:'M5 3l15 9-15 9z',views:[
   ['정지 화면',wide,'효과를 넣기 전 광동 침향환 선물 배너'],
   ['제품 빛 반사',asset('shine','gif'),'제품 위로 빛이 지나가는 GIF'],
   ['버튼 누르기',asset('press','gif'),'선물 구성 보기 버튼이 눌리는 GIF']
  ]},
  {label:'수정 검수',icon:'M2 4h20v16H2zM12 2v20',views:[
   ['작업 화면',asset('review'),'수정게시판에서 원본과 수정본, 변경 내역을 검수하는 화면'],
   ['나란히'],['겹쳐 보기']
  ]}
 ];
 const art=(side,alt)=>'<img loading="lazy" src="'+asset(side)+'" width="640" height="760" alt="'+alt+'" draggable="false">';
 const before=art('before','수정 전, 감사 선물전 문구와 닫힌 상자');
 const after=art('after','수정 후, 한가위 선물전 문구와 열린 상자');
 const mainButtons=groups.map(g=>`<button type="button"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${g.icon}"/></svg>${g.label}</button>`).join('');
 root.innerHTML=`<div class="workshop-preview" role="group" aria-label="디자인작업실 제작 및 검수 예시">
   <div class="workshop-screens">
    <a class="lab-output" target="_blank" rel="noopener" title="원본 크기로 열기"><img alt=""><span aria-hidden="true">${arrow}</span></a>
    <div class="lab-drafts" hidden>
     ${['카피 강조','제품 중심','비대칭'].map((name,i)=>{
       const id='ABC'[i],src=asset(id);
       return '<a href="'+src+'" target="_blank" rel="noopener" aria-label="'+id+'안 '+name+' 원본 열기"><img loading="lazy" src="'+src+'" alt=""><span>'+id+' · '+name+'</span></a>';
     }).join('')}
    </div>
    <div class="lab-pair" hidden>
     <figure>${before}<figcaption>수정 전 · v1</figcaption></figure>
     <figure>${after}<figcaption>수정 후 · v2</figcaption></figure>
    </div>
    <div class="lab-swipe" hidden>
     <span>수정 전<small>v1</small></span>
     <div class="lab-split">${before}${after}
      <i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg></i>
      <input min="0" max="100" value="50" type="range" aria-label="수정 전후 비교 위치">
     </div>
     <span>수정 후<small>v2</small></span>
    </div>
   </div>
   <div class="workshop-options" role="group" aria-label="작업 선택">${mainButtons}</div>
   <div class="lab-views" role="group"></div>
   <span class="sr" role="status"></span>
   <p class="lab-hint" hidden>시안을 선택하면 원본 크기로 열립니다.</p>
 </div>`;
 const choices=$$('.workshop-options button',root),views=$('.lab-views',root);
 const output=$('.lab-output',root),image=$('img',output),drafts=$('.lab-drafts',root);
 const pair=$('.lab-pair',root),swipe=$('.lab-swipe',root);
 const split=$('.lab-split',root),slider=$('input',split);
 function select(i){
  const group=groups[i];
  choices.forEach((btn,n)=>btn.setAttribute('aria-pressed',String(i===n)));
  views.setAttribute('aria-label',group.label+' 예시 선택');
  views.hidden=group.views.length===1;
  $('.lab-hint',root).hidden=!views.hidden;
  function display(index){
   const [label,src,alt]=group.views[index];
   buttons.forEach((btn,n)=>btn.setAttribute('aria-pressed',String(index===n)));
   output.hidden=!src;
   drafts.hidden=i!==1;
   pair.hidden=i!==3||index!==1;
   swipe.hidden=i!==3||index!==2;
   if(src){
    image.src=output.href=src;
    image.alt=alt;
    output.setAttribute('aria-label',alt+' 원본 열기');
   }else image.removeAttribute('src');
   const hint=!swipe.hidden?'가운데 선을 좌우로 움직여 수정 전후를 비교하세요.':!drafts.hidden?'시안을 선택하면 원본이 열립니다.':'';
   $('[role=status]',root).textContent=group.label+' '+label+'. '+(alt||hint);
  }
  const buttons=group.views.map(([label,,alt],n)=>{
   const button=document.createElement('button');
   button.type='button';button.textContent=label;
   if(i===2&&n===0)button.className='lab-still';
   if(alt)button.title=alt;
   button.onclick=()=>display(n);
   return button;
  });
  views.replaceChildren(...buttons);
  display(i===2&&motion()?1:0);
 }
 slider.oninput=()=>{
  split.style.setProperty('--line',slider.value+'%');
  slider.setAttribute('aria-valuetext','수정 전 '+slider.value+'%, 수정 후 '+(100-slider.value)+'%');
 };
 choices.forEach((btn,n)=>btn.onclick=()=>select(n));
 select(0);slider.oninput();
}

// Project 02 includes two tools. Both the stage and detail dialog use the selected case.
const studio=byKey.get('design-studio');
let boardActive=location.hash==='#design-board',boardTab=0;
const studioHash=()=>boardActive?'#design-board':'#design-studio';
const boardPages=[
 ['log','업무일지','담당자별 미완료 업무와 진행 상태, 수정 횟수'],
 ['calendar','마감 캘린더','담당자별 색으로 구분한 월간 마감 일정'],
 ['report','월간 리포트','접수와 완료 건수, 수정 요청과 담당자별 작업량']
];
function mountBoard(host){
 host.innerHTML=`<div class="workshop-preview board-preview" role="group" aria-label="디자인보드 미리보기">
  <div class="workshop-screens">
   <a class="lab-output" target="_blank" rel="noopener"><img width="1610" height="860" alt=""><span aria-hidden="true">${arrow}</span></a>
  </div>
  <div class="workshop-options" role="group" aria-label="디자인보드 화면 선택">
   ${boardPages.map(([,name])=>'<button type="button">'+name+'</button>').join('')}
  </div>
  <div class="lab-views"><a class="board-open" target="_blank" rel="noopener">디자인보드 체험하기 ${arrow}</a></div>
  <span class="sr" role="status"></span>
 </div>`;
 $$('.workshop-options button',host).forEach((button,n)=>button.onclick=()=>{
  boardTab=n;
  $$('.board-preview').forEach(updateBoard);
 });
 updateBoard($('.board-preview',host));
}
function updateBoard(host){
 const [key,label,alt]=boardPages[boardTab];
 const path='projects/design-board/';
 const demo=path+'index.html#'+key;
 $$('.workshop-options button',host).forEach((button,i)=>button.setAttribute('aria-pressed',String(i===boardTab)));
 const image=$('img',host);
 image.src=path+key+'.webp';image.alt=label+' 예시. '+alt;
 $$('a',host).forEach(a=>{
  a.href=demo;a.setAttribute('aria-label','디자인보드 '+label+' 체험하기 (새 탭)');
 });
 $('[role=status]',host).textContent=image.alt;
}
function caseSelector(){
 const wrap=document.createElement('div');
 wrap.className='case-choice';
 wrap.setAttribute('role','group');wrap.setAttribute('aria-label','디자인 업무 혁신 사례 선택');
 ['디자인 자동화','디자인팀 업무관리'].forEach((name,i)=>{
  const button=document.createElement('button');
  button.type='button';
  button.innerHTML='<small>'+two(i+1)+'</small>'+name;
  button.onclick=()=>{
   if(boardActive===(i===1))return;
   boardActive=i===1;
   if(!dialog.open||stops[index]?.id==='design-studio')history.replaceState(null,'',studioHash());
   renderStudio();
  };
  wrap.append(button);
 });
 return wrap;
}
function drawStudio(host,selector){
 $$('button',selector).forEach((button,i)=>button.setAttribute('aria-pressed',String(boardActive===(i===1))));
 if(boardActive)mountBoard(host);else mountWorkshop(host);
}
function renderStudio(){
 const stage=$('#design-studio');
 $('.copy p',stage).textContent=boardActive?studio.board.summary:studio.summary;
 drawStudio($('.subject',stage),$('.case-choice',stage));
 if($('.case-choice',visual))showStudio($('.description'));
}
function showStudio(desc){
 if(!$('.case-choice',visual))visual.append(caseSelector(),document.createElement('div'));
 drawStudio(visual.lastElementChild,$('.case-choice',visual));
 const p=boardActive?studio.board:studio;
 desc.innerHTML=`<p class="d-role"><b>담당</b> ${p.role}</p>
  <p>${p.desc}</p>`+(boardActive?`
  <p><b>업무일지</b> ${p.log}</p>
  <p><b>마감 캘린더</b> ${p.calendar}</p>
  <p><b>월간 리포트</b> ${p.report}</p>
  <p class="workshop-tech">JavaScript · Google Sheets · Apps Script</p>
  <p class="note">체험판은 가상 데이터로 동작합니다. 변경 사항은 새로고침하면 초기화됩니다.</p>`:`
  <p><b>배너 제작</b> ${p.banners}</p>
  <p><b>상세페이지</b> ${p.production}</p>
  <p><b>GIF 제작</b> ${p.animation}</p>
  <p><b>수정 검수</b> ${p.note}</p>
  <p class="workshop-tech">JavaScript · Node.js · Photoshop JSX · FFmpeg</p>
  <p class="note">개인 PC에서 사용하는 도구입니다. 공개용 예시로 제작 과정을 재현했습니다.</p>`);
}

const contents={
 'lamp':()=>'<div class="scene-film">'+img('projects/genie/genie-start.jpg','nebula')+'</div>',
 'design-studio':()=>'',
 'gold':()=>'<div class="relic">'+[0,1,2,3].map((k)=>img('projects/kwangdong/assets/frame'+k+'.webp','gold-frame g'+k)).join('')+'</div>',
 'adflow':()=>$('#sim').innerHTML,
 'stembell':spinner,
 'pack':item=>'<div class="launch-pad">'+videoArt(item.src,'assets/preview/yahoman-reel-1280.webp','violet')+'</div>',
 'odd':()=>'<div class="moon-window">'+shot('web1')+'</div>',
 'kits':()=>'<div class="stack">'+['web0','web3'].map((key,i)=>shot(key,1280,'panel layer'+i)).join('')+phone('web3')+'</div>',
 'vows':()=>'<div class="memories">'+phone('web2')+'<div class="rings"><i></i><i></i></div></div>'
};
let index=0;
const stops=[],nav=$('.navigator'),course=$('.course');
const navClick=(i)=>{
 const target=i<0?$('#home'):i>=stops.length?$('#design'):stops[i];
 const to=target.getBoundingClientRect().top+scrollY;
 const quick=Math.abs(to-scrollY)>innerHeight*2.2;
 history.replaceState(null,'',target.id==='design-studio'?studioHash():'#'+target.id);
 window.scrollTo({top:to,behavior:motion()&&!quick?'smooth':'instant'});
 target.focus({preventScroll:true});
};
works.forEach((item,i)=>{
 const [,key,title,desc,tint,planet,gesture]=scenes[i];
 const stop=document.createElement('article');
 stop.className='stop '+key+(i%2?' flipped':'');stop.id=key==='lamp'?'genie-reel':key;stop.tabIndex=-1;
 stop.style.setProperty('--tone',tint);
 stop.setAttribute('aria-labelledby','name-'+i);
 stop.innerHTML='<div class="stage"><div class="sky" aria-hidden="true"><div class="halo"></div><div class="planet '+planet+'" aria-hidden="true"></div>'+
 '<div class="arc" aria-hidden="true"><i></i><b></b></div></div>'+
 '<div class="copy"><div class="chapter"><i></i>'+two(i+1)+'<span></span>'+item.kind+'</div>'+
 '<h2 id="name-'+i+'">'+title.replace('<br>','<br> ')+'</h2><p>'+desc+'</p>'+
 '<button type="button" aria-haspopup="dialog" aria-label="'+item.title+' 자세히 보기" class="project">프로젝트 보기 '+arrow+'</button></div>'+
 '<div class="subject">'+contents[key](item)+'</div><div class="guide" aria-hidden="true" data-gesture="'+gesture+'"></div></div>';
 route.append(stop);stops.push(stop);
 const b=$('.project',stop);
 b.onclick=()=>open('work',i,works,b);
 if(key==='lamp')mountForecast(stop);
 if(item===stembell)enableWheel($('.roulette',stop));
 else if(item.key==='design-studio'){
   $('.copy h2',stop).after(caseSelector());
   renderStudio();
 }
 else if(item.key!=='web0'){
   const subject=$('.subject',stop);
   subject.classList.add('selectable');subject.setAttribute('aria-hidden','true');
   subject.onclick=()=>open('work',i,works,b);
 }
 const dot=document.createElement('button');
 dot.setAttribute('aria-label',item.title+' 위치로 이동');dot.title=item.title;
 dot.onclick=()=>navClick(i);course.append(dot);
 const link=document.createElement('button');
 link.innerHTML='<small>'+two(i+1)+'</small>'+(key==='lamp'?'<img src="pilot/genie-site.webp" alt="">':item===stembell?'<i class="wheel-thumb" aria-hidden="true"></i>':shot(item.cover||item.key))+'<b>'+item.title+'</b><span>'+item.type+'</span>'+arrow;
 link.onclick=()=>{map.close();navClick(i)};$('#map-list').append(link)
});
if(location.hash==='#studio')navClick(works.indexOf(stembell));
function locateStudio(){
 if(!['#design-studio','#design-board'].includes(location.hash))return;
 const requested=location.hash==='#design-board';
 if(requested!==boardActive){boardActive=requested;renderStudio()}
 $('#design-studio').scrollIntoView({behavior:'instant'});
}
locateStudio();
addEventListener('hashchange',locateStudio);
$$('.studio-link').forEach(link=>link.addEventListener('click',event=>{
 if(link.hash===location.hash&&!event.metaKey&&!event.ctrlKey)locateStudio();
}));
$('#map-show').onclick=()=>{map.showModal();adjustFilms();$('#map-list').scrollTop=0};
$('#map-close').onclick=()=>map.close();
$('#map-ads').onclick=()=>map.close();
map.onclick=e=>{if(e.target===map)map.close()};
map.addEventListener('close',adjustFilms);
$('#previous').onclick=()=>navClick(index-1);$('#forward').onclick=()=>navClick(index+1);
$('.sculpture').onclick=()=>navClick(0);
const films=$$('video[data-clip]');
function adjustFilms(){
 for(const film of films){
   const active=motion()&&!document.hidden&&!dialog.open&&!map.open&&film.dataset.seen==='1';
   if(active){if(!film.src)film.src=film.dataset.clip;film.muted=true;film.play().catch(()=>{})}
   else film.pause();
 }
}
const observe=new IntersectionObserver(rows=>{for(const r of rows)r.target.dataset.seen=r.isIntersecting?'1':'0';adjustFilms()},{threshold:.03});
films.forEach(f=>observe.observe(f));
document.addEventListener('visibilitychange',adjustFilms);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function setMotion(active){
 const control=$('#motion');
 document.documentElement.classList.toggle('motion-off',!active);
 $('span',control).textContent=active?'Motion on':'Motion off';
 control.setAttribute('aria-pressed',String(active));control.setAttribute('aria-label',active?'모션 끄기':'모션 켜기');
 if(!active)$$('.lab-still[aria-pressed=false]').forEach(button=>button.click());
 window.dispatchEvent(new Event('studio-motion'));adjustFilms()
}
setMotion(!reduced.matches);reduced.addEventListener('change',()=>setMotion(!reduced.matches));
$('#motion').onclick=()=>setMotion(!motion());
if(window.gsap&&motion()){
 const reveal=gsap.timeline({defaults:{duration:.76,ease:'power3.out'}});
 reveal.from('h1 span',{yPercent:18,autoAlpha:0,stagger:.065,clearProps:'all'})
       .from('.identity,#play',{y:10,autoAlpha:0,clearProps:'all'},.17)

}
const bar=$('#topbar');let frame=0,lastTop=0;
const lane=stops.map(el=>({el,stage:$('.stage',el),guide:$('.guide',el)}));
const clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
function move(){
 frame=0;
 const top=scrollY,h=innerHeight;
 const moved=top>lastTop;
 if(Math.abs(top-lastTop)>5||top<5){
  bar.classList.toggle('glass',top>30);
  bar.classList.toggle('away',innerWidth<=760&&moved&&top>120);
  lastTop=top
 }
 const on=motion();
 let nearest=Infinity;
 const start=stops[0].getBoundingClientRect().top, end=$('#design').getBoundingClientRect().top;
 const inside=start<h*.58&&end>h*.43;
 document.documentElement.classList.toggle('in-route',inside);
 nav.inert=!inside;
 lane.forEach(({el,stage},i)=>{
   const r=el.getBoundingClientRect(),delta=(r.top+r.height*.5-h*.5)/Math.max(h,r.height);
   if(Math.abs(delta)<nearest){nearest=Math.abs(delta);index=i}
   if(r.bottom<-120||r.top>h+120)return;
   // Dissolve only the backdrop when a cropped stage edge scrolls into view.
   const bounds=stage.getBoundingClientRect();
   stage.style.setProperty('--sky-start',(1+18*clamp(bounds.top/(h*.22))).toFixed(2)+'%');
   stage.style.setProperty('--sky-end',(99-18*clamp((h-bounds.bottom)/(h*.22))).toFixed(2)+'%');
   const shift=on?clamp(delta,-1,1):0;
   stage.style.setProperty('--d',shift.toFixed(4));
   stage.style.setProperty('--spread',Math.abs(shift).toFixed(4));
   if(el.classList.contains('lamp')){
    const visible=r.top<h*(el.classList.contains('lit') ? .53 : .33)&&r.bottom>h*.37;
    if(visible&&!el.classList.contains('lit')&&on)window.dispatchEvent(new Event('genie-cast'));
    el.classList.toggle('lit',visible);
   }
   if(el.classList.contains('gold')){
    const part=on?clamp((.39-shift)*3.88,0,3):1;
    $$('.gold-frame',stage).forEach((img,j)=>{
     const d=clamp(part-j,-1,1);
     img.style.opacity=String(1-clamp((Math.abs(d)-.27)*2.16));
     img.style.transform='translateY('+(-d*12)+'%) scale('+(1+d*.12)+') rotate('+d*8+'deg)'
    })
   }
 });
 $('#sector').textContent=two(index+1);
 [...course.children].forEach((node,i)=>{if(i===index)node.setAttribute('aria-current','step');else node.removeAttribute('aria-current')});
 if(on){
  const offset=clamp(top-h*.6,0,Math.max(0,document.documentElement.scrollHeight-h));
  $('#cosmos').style.setProperty('--drift',(-offset*.013).toFixed(2)+'px');
  $('#cosmos').style.setProperty('--closer',(-offset*.123).toFixed(1)+'px');
 }
}
function pending(){if(!frame)frame=requestAnimationFrame(move)}
for(const name of ['scroll','resize','studio-motion'])addEventListener(name,pending,{passive:true});
new ResizeObserver(pending).observe(document.body);move();
// The AdFlow illustration is intentionally isolated. No input, storage or network.
const demo=$('#send-demo'), form=$('#form-demo'),box=$('#inbox'), status=$('#sim-status');
const steps=$$('.steps li');
function step(n){
 steps.forEach((item,i)=>{if(i===n)item.setAttribute('aria-current','step');else item.removeAttribute('aria-current')})
}
demo.onclick=()=>{
 if(demo.getAttribute('aria-disabled')==='true')return;
 if(!box.hidden){
  box.hidden=true; form.hidden=false;form.removeAttribute('style');step(0);
  $('#sim-name').textContent='상담 신청';
  status.textContent='예시 데이터로만 동작하며 실제로 전송하지 않습니다.';
  demo.textContent='예시로 신청해 보기';return
 }
 if(motion()&&window.gsap){
  const tap=gsap.timeline({defaults:{ease:'power3.inOut',duration:.23}});
  window.dispatchEvent(new Event('delivery'));
  tap.to(demo,{scale:.966,duration:.13},.14)
   .to(demo,{scale:1,clearProps:'transform'},.27)

   .to(form,{rotationX:19,opacity:0,y:-12,transformOrigin:'50% 0',duration:.28},.49);
 }
 step(1);demo.setAttribute('aria-disabled','true');demo.textContent='DB 저장 예시';
 status.textContent='상담 정보와 함께 신청한 페이지와 시각을 기록합니다.';
 setTimeout(()=>{
  $('#stamp').textContent=new Date().toTimeString().slice(0,8);
  box.hidden=false;form.hidden=true;form.removeAttribute('style');step(2);
  $('#sim-name').textContent='관리자 센터';
  status.textContent='예시 1건이 접수됐습니다. 실제 DB에는 저장되지 않습니다.';
  demo.removeAttribute('aria-disabled');demo.textContent='처음으로';
  if(motion()&&window.gsap)gsap.from('#inbox p, .record',{y:12,autoAlpha:0,duration:.42,stagger:.08,ease:'power3.out',clearProps:'all'})
 },motion()?820:0)
};
// The first selection spans campaigns, formats and art directions.
const ordered=[0,15,1,8,21,23,2,17,4,16,22,24,6,18,11,20,25,26,3,7,10,19,13,9,5,14,12].map(i=>gallery[i]);
// Keep the archived landing in this edition only, alongside the shared artwork.
const ssog={...byKey.get('ssog'),kind:'상세페이지',thumb:thumb('ssog-390')};
const filters=$('#filters'),grid=$('#gallery');
let ads=[];
// Each ad can have a different width. Share the actual snap points between
// the counter, the arrow controls and mouse dragging. Touch scroll stays native.
let stopsX=[],drag=null,settling=0,ignoreClick=false;
function measureStrip(){
 cancelSlide();
 const origin=grid.firstElementChild.offsetLeft;
 const end=grid.scrollWidth-grid.clientWidth;
 stopsX=Array.from(grid.children,el=>el.offsetLeft-origin).filter(x=>x<end-1);
 stopsX.push(end);
 updateStrip();
}
function nearestStop(x){
 return stopsX.reduce((best,left,i)=>Math.abs(left-x)<Math.abs(stopsX[best]-x)?i:best,0)
}
function updateStrip(){
 const arrowHolder=innerWidth<=760?$('.strip-scale'):$('.film-controls');
 const arrows=$('.strip-arrows');
 if(arrowHolder!==arrows.parentElement)arrowHolder.append(arrows);
 const left=grid.scrollLeft;
 $('#filmno').textContent=two(nearestStop(left)+1);
 $('#filmend').textContent=two(ads.length);
 $('.strip-scale i').style.width=clamp((left+grid.clientWidth)/grid.scrollWidth)*100+'%';
 $('#ad-left').disabled=left<=1;$('#ad-right').disabled=left>=stopsX[stopsX.length-1]-1
}
function cancelSlide(){
 cancelAnimationFrame(settling);
 settling=0;
 if(drag&&grid.hasPointerCapture(drag.id))grid.releasePointerCapture(drag.id);
 drag=null;
 grid.classList.remove('dragging','free-scroll')
}
function slide(dir){
 cancelSlide();
 const page=grid.clientWidth-2*grid.firstElementChild.offsetLeft;
 const i=nearestStop(grid.scrollLeft+dir*page);
 grid.scrollTo({left:stopsX[i],behavior:motion()?'smooth':'instant'})
}
grid.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 ignoreClick=false;
 if(settling)cancelSlide();
 if(e.pointerType!=='mouse'||stopsX.length<2)return;
 drag={id:e.pointerId,x:e.clientX,left:grid.scrollLeft,active:false};
});
window.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(!(e.buttons&1)){cancelSlide();return}
 const distance=drag.x-e.clientX;
 if(!drag.active){
  if(Math.abs(distance)<6)return;
  drag.active=ignoreClick=true;
  grid.setPointerCapture(e.pointerId);
  grid.classList.add('dragging','free-scroll');
 }
 grid.scrollLeft=drag.left+distance
});
function finishDrag(e){
 if(!drag||(e.pointerId!=null&&drag.id!==e.pointerId))return;
 const start=drag.left,moved=drag.active;
 drag=null;
 if(!moved)return;
 grid.classList.remove('dragging');
 const from=grid.scrollLeft,dist=from-start;
 let index=nearestStop(from);
 // A short deliberate pull should also advance a wide banner.
 if(index===nearestStop(start)&&Math.abs(dist)>=36)index=clamp(index+Math.sign(dist),0,stopsX.length-1);
 const to=stopsX[index],begin=performance.now();
 function settle(now){
  const progress=motion()?clamp((now-begin)/245):1;
  grid.scrollLeft=to+(from-to)*(1-progress)**3;
  if(progress<1)settling=requestAnimationFrame(settle);
  else cancelSlide()
 }
 settle(begin)
}
window.addEventListener('pointerup',finishDrag);
grid.addEventListener('lostpointercapture',finishDrag);
window.addEventListener('pointercancel',finishDrag);
window.addEventListener('blur',finishDrag);
grid.addEventListener('wheel',()=>{if(settling)cancelSlide()},{passive:true});
grid.addEventListener('click',e=>{
 if(ignoreClick&&e.detail>0){e.preventDefault();e.stopPropagation()}
},true);
grid.addEventListener('scroll',updateStrip,{passive:true});
$('#ad-left').onclick=()=>slide(-1);$('#ad-right').onclick=()=>slide(1);
addEventListener('resize',measureStrip);
function fill(){
 for(let i=0;i<ads.length;i++){
    const work=ads[i],el=document.createElement('button');el.type='button';el.className='ad';
   if(work===ssog)el.id='ssog';
   if(work.kind==='배너')el.classList.add('banner');
   el.setAttribute('aria-haspopup','dialog');el.setAttribute('aria-label',work.title+' '+work.kind+' 원본 보기');
   const frame=document.createElement('span');frame.className='print';
   const art=makeImg(BASE+work.thumb,'');art.draggable=false;frame.append(art);
   el.innerHTML='<span class="caption"><strong>'+work.title+'</strong>'+arrow+'</span>';
   el.prepend(frame);el.addEventListener('click',()=>open('design',i,ads,el));
   grid.append(el)
 }

 grid.scrollTo({left:0,behavior:'instant'});measureStrip()
}
['전체','상세페이지','메인 비주얼','배너'].forEach((cat,i)=>{
 const items=i===0?ordered:gallery.filter(a=>a.kind===cat);
 if(!i||cat===ssog.kind)items.splice(1,0,ssog);
 const btn=document.createElement('button');btn.type='button';
 btn.innerHTML=cat+'<sup>'+items.length+'</sup>';
 btn.setAttribute('aria-pressed','false');
 btn.onclick=()=>{
   if(ads===items)return;
   for(const b of filters.children)b.setAttribute('aria-pressed',String(b===btn));
   grid.replaceChildren();ads=items;fill();pending()
 };
 filters.append(btn);if(!i)btn.click()
});
// The old work link and the archived screenshots both return to this card.
function locateSsog(){
 if(location.hash!=='#ssog')return;
 if(!$('#ssog'))filters.firstElementChild.click();
 const card=$('#ssog');
 grid.scrollTo({left:card.offsetLeft-grid.firstElementChild.offsetLeft,behavior:'instant'});
 $('#design').scrollIntoView({behavior:'instant'});
 card.focus({preventScroll:true});
}
addEventListener('hashchange',locateSsog);
if(location.hash==='#ssog')addEventListener('load',()=>requestAnimationFrame(locateSsog),{once:true});
function video(src,poster,name){
 const v=document.createElement('video');v.controls=true;v.muted=true;v.playsInline=true;v.loop=true;
 v.setAttribute('aria-label',name);v.poster=poster;v.autoplay=motion()||mode==='film';v.preload='metadata';v.src=src;
 return v
}
function showArt(p){
  const art=makeImg(BASE+p.src,p.title+' '+p.kind,false);
  art.width=p.width;art.height=p.height;
  const zoom=document.createElement('button');zoom.type='button';zoom.className='zoom';
  zoom.setAttribute('aria-pressed','false');zoom.setAttribute('aria-label','광고 원본 확대 또는 축소');
  zoom.append(art);visual.append(zoom);
  zoom.onclick=()=>{
    const expanded=zoom.classList.toggle('expanded');
    zoom.setAttribute('aria-pressed',String(expanded));if(!expanded)scrollPane.scrollLeft=0
  }
}
function show(){
 const p=collection[current];
 const desc=$('.description');
 desc.replaceChildren();visual.replaceChildren();dialog.dataset.type=p===ssog?'work':mode;
 $('#number').textContent=mode==='film'?'OYS   /   Showreel':(mode==='work'?'Web project':'Ad design')+'     '+two(current+1)+' / '+two(collection.length);
 $('#prev').hidden=$('#next').hidden=mode==='film';
 $('#viewtitle').textContent=mode==='film'?'Showreel':p.title;
 if(mode==='film'){
  visual.append(video('pilot/reel.mp4',BASE+'projects/genie/genie-start.jpg','오윤식 포트폴리오 쇼릴'));
 }else if(mode==='work'&&p.key==='genie-reel'){
  showGenie(desc,p);
 }else if(mode==='work'&&p===stembell){
  showEvent(desc);
 }else if(mode==='work'&&p.key==='design-studio'){
  showStudio(desc);
 }else if(mode==='work'||p===ssog){
  const isDB=p.key==='web0';
  desc.innerHTML='<p class="d-role"><b>담당</b> '+p.role+'</p><p>'+p.desc+'</p>'+
   (isDB?'<ol class="flow"><li>신청 폼</li><li>DB 저장</li><li>관리자 조회</li></ol>':'')+
   (p.note?'<p class="note">'+p.note+'</p>':'')+
   '<a class="see" href="'+local(p.url)+'" target="_blank" rel="noopener">'+(p.cta||'사이트 보기')+' '+arrow+'</a>';
  if(p.src)visual.append(video(local(p.src),thumb(p.key+'-1280'),p.title+' 미리보기'));
  else{
    const screens=document.createElement('div');screens.className='screens';
    screens.append(makeImg(thumb((p.cover||p.key)+'-1280'),isDB?'예시 데이터로 구성한 관리자 센터':p.title+' PC 화면',false),makeImg(thumb(p.key+'-390'),p.title+' 모바일 화면',false));
    visual.append(screens);
    if(isDB){const cap=document.createElement('p');cap.className='example';cap.textContent='개인정보를 제외하고 예시 데이터로 재구성한 화면입니다.';visual.append(cap)}
  }
 }else{
  desc.innerHTML='<p class="d-role"><b>담당</b> '+p.kind+' 디자인</p><p>'+p.desc+'</p>';
  showArt(p)
 }
 scrollPane.scrollTo(0,0)
}
function open(type,index,items,el){
 current=index;collection=items;trigger=el;mode=type;
 show();dialog.showModal();adjustFilms();scrollPane.scrollTop=0;
}
function advance(n){if(mode==='film')return;current=(current+n+collection.length)%collection.length;show()}
$('#play').onclick=e=>open('film',0,[],e.currentTarget);
$('#next').onclick=()=>advance(1);$('#prev').onclick=()=>advance(-1);$('#close').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{if(dialog.open)return;visual.replaceChildren();trigger?.focus({preventScroll:true});adjustFilms()});
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
dialog.addEventListener('keydown',e=>{
 if(e.target.matches('video,input[type=range]'))return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();advance(e.key==='ArrowRight'?1:-1)}
});
let notify;
$('#copy').onclick=async()=>{
 const address=$('.mail a'),toast=$('#toast');
 let copied=false;
 try{await navigator.clipboard.writeText(address.textContent);copied=true}catch{
  const sel=getSelection(),range=document.createRange();range.selectNodeContents(address);sel.removeAllRanges();sel.addRange(range);
  try{copied=document.execCommand('copy')}catch{}
  if(copied)sel.removeAllRanges()
 }
 if(copied)window.dispatchEvent(new Event('arrived'));
 toast.textContent=copied?'주소를 복사했어요.':'선택한 주소를 복사해 주세요.';
 clearTimeout(notify);notify=setTimeout(()=>toast.textContent='',2500)
};
})();
