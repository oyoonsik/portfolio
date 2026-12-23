(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const sound=document.getElementById('sound');
  const nav=document.getElementById("site-menu");
  const toggle=document.getElementById("menu-toggle");
  function showMenu(open){
    nav.classList.toggle("is-open",open);
    toggle.setAttribute("aria-expanded",String(open));
    toggle.setAttribute("aria-label",open ? "메뉴 닫기" : "메뉴 열기");
    if(open)nav.querySelector("a").focus({preventScroll:true});
  }
  toggle.addEventListener("click",()=>showMenu(!nav.classList.contains("is-open")));
  document.addEventListener("click",e=>{
    if(nav.classList.contains("is-open")&&!toggle.contains(e.target))showMenu(false);
  });
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&nav.classList.contains("is-open")){showMenu(false);toggle.focus()}
  });
  document.addEventListener("focusin",e=>{
    if(nav.classList.contains("is-open")&&!nav.contains(e.target)&&!toggle.contains(e.target))showMenu(false);
  });
  let audio,enabled=false;
  // All sounds are synthesized locally after an explicit opt-in.
  function tone(freq,end,duration,volume,type='sine',delay=0) {
    const voice=audio.createOscillator(), gain=audio.createGain();
    const t=audio.currentTime+delay;
    voice.type=type;
    voice.frequency.setValueAtTime(freq,t);
    voice.frequency.exponentialRampToValueAtTime(end,t+duration);
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(volume,t+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    voice.connect(gain).connect(audio.destination);
    voice.start(t);voice.stop(t+duration);
  }
  function sweep(duration,volume){
    const n=Math.floor(audio.sampleRate*duration);
    const buffer=audio.createBuffer(1,n,audio.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<n;i++)data[i]=(2*Math.random()-1)*Math.pow(1-i/n,3)*volume;
    const voice=audio.createBufferSource(),filter=audio.createBiquadFilter();
    voice.buffer=buffer;
    filter.type='lowpass';
    filter.frequency.setValueAtTime(4500,audio.currentTime);
    filter.frequency.exponentialRampToValueAtTime(110,audio.currentTime+duration);
    voice.connect(filter).connect(audio.destination);voice.start();
  }
  window.impactFX=action=>{
    if(!enabled)return;
    if(action==='fire'){
      tone(168,28,.91,.35);tone(820,55,.52,.06,'triangle');sweep(1.18,.28);
    }else if(action==='break'){
      tone(96,27,.55,.26);sweep(.42,.2);
      [976,1586,2210,2743,3235].forEach((f,i)=>tone(f,f*.94,.32,.03,'sine',.021*i));
      [3290,1989,3760,2912,4350,2182,3540].forEach((f,i)=>tone(f,f*.92,.18+i*.022,.014-i*.001,'sine',.115+i*.056));
    }else if(action==='lock'){
      tone(1210,1380,.068,.019);
    }else if(action==='reload'){
      sweep(.075,.085);tone(620,240,.075,.03,'triangle');tone(280,110,.085,.038,'triangle',.12);
    }else tone(630,1090,.09,.045);
  };
  if(!window.AudioContext&&!window.webkitAudioContext)sound.hidden=true;
  sound.addEventListener('click',async()=>{
    audio??=new (window.AudioContext||window.webkitAudioContext)();
    enabled=!enabled;
    sound.setAttribute('aria-pressed',String(enabled));
    sound.querySelector('b').textContent=enabled?'on':'off';
    if(enabled){await audio.resume();window.impactFX('tick')}else{const previous=audio;audio=null;await previous.close()}
  });

  const projects=[
    ['kwangdong','projects/kwangdong/index.html','3D Product Experience','스크롤하면 나무 상자가 열리고 금빛 육각 용기에서 한 환이 드러납니다. 제품을 드래그해 돌려 보거나 여섯 장면을 자동 재생할 수 있습니다.','projects/kwangdong/preview.mp4','3D 개봉 체험'],
    ['yahoman-reel','projects/yahoman/index.html','3D Package','스크롤하면 제품 상자가 열리고 개별 포장이 올라옵니다. 패키지를 드래그해 원하는 각도에서 살펴볼 수 있습니다.','impact/yahoman.mp4','3D 개봉 체험'],
    ['genie-reel','projects/genie/index.html','Cinematic Web','램프에서 제품이 등장하기까지 16초 분량의 영상을 스크롤 위치에 맞췄습니다. 위아래로 스크롤해 원하는 장면을 찾아보세요.','projects/genie/genie-scroll.mp4','시네마틱 스크롤 체험'],
    ['genie','https://geniensol.co.kr/','Corporate Website','쇼릴에서 브랜드 소개로 이어지는 반응형 기업 홈페이지입니다. Claude와 Higgsfield를 활용했습니다.'],
    ['ssog','https://www.ssogtime1.com/gns69f07d9f47ddc','Landing Page','후기가 중심이 되는 반응형 제품 랜딩페이지입니다. GPT의 도움을 받아 jQuery로 화면 동작을 구현했습니다.'],
    ['web0','https://oyoonsik.github.io/adflow-landing-test/','Consulting DB','상담 신청 폼을 AdFlow DB에 연결했습니다. 관리자가 접수 기간과 상세페이지별로 상담 내역을 검색할 수 있습니다.'],
    ['web1','https://www.studiodd.co.kr/','Personal Project','스튜디오의 포트폴리오와 제작 서비스를 소개하는 개인 프로젝트입니다.'],
    ['web3','https://oyoonsik.github.io/landing-templates/','Landing Templates','여러 캠페인에 맞게 활용할 수 있도록 구성한 상담형 랜딩페이지 템플릿입니다.'],
    ['web2','classic.html#wedding','Wedding Invitation','직접 디자인하고 개발한 모바일 청첩장입니다. 하객의 휴대폰 사진 업로드 기능을 구현하고 Google Sheets를 연동했습니다.']
  ];
  const names=['광동 침향환 프리미엄','야호맨 골드','THE GENIE Reel','지니앤솔루션','쏙타임 SSOGTIME','AdFlow Landing','STUDIO O.D.D','Landing Templates','Wedding Invitation'];
  const viewer=document.getElementById('project-viewer');
  const media=viewer.querySelector('.case-media');
  const rack=document.querySelector('.rack');
  const total=String(projects.length).padStart(2,'0');
  rack.closest('.range').querySelector('.tally i').textContent='/ '+total;
  function present(index) {
    const [key,url,kind,desc,src,cta]=projects[index];
    const title=names[index], image='assets/preview/'+key;
    const link=viewer.querySelector('a');
    viewer.querySelector('.case-id').textContent='TARGET  '+String(index+1).padStart(2,'0')+'   /   '+total;
    viewer.querySelector('.chapter-label').textContent=kind;
    viewer.querySelector('#project-title').textContent=title;
    viewer.querySelector('p').textContent=desc;
    link.href=url;
    link.textContent=(cta||(key==='web2'?'기능 데모 보기':'사이트 보기'))+'   ↗';
    media.replaceChildren();
    if(src){
      const v=document.createElement('video');
      v.controls=true;v.playsInline=true;v.muted=true;v.loop=true;
      v.autoplay=!reduced.matches&&!navigator.connection?.saveData;
      v.poster=image+'-1280.webp';
      v.src=src;v.setAttribute('aria-label',title+' 미리보기');
      media.append(v);
    }else{
      const screens=document.createElement('div');
      screens.className='screens';
      for(const w of [1280,390]){
        const img=new Image();
        img.src=image+'-'+w+'.webp';img.alt=title+(w===390?' 모바일':' PC')+' 화면';
        screens.append(img);
      }
      media.append(screens);
    }
  }
  viewer.querySelector('button').onclick=()=>window.dismissCase(viewer);
  viewer.addEventListener('click',e=>{if(e.target===viewer)window.dismissCase(viewer)});
  viewer.addEventListener('close',()=>{
    if(viewer.open)return;
    media.querySelector('video')?.pause();
    media.replaceChildren();
  });
  projects.forEach(([key],index)=>{
    const target=document.createElement('button');
    target.className='target';
    target.type='button';
    target.innerHTML='<span class="target-picture"><img alt=""></span><span class="target-label"></span>';
    target.querySelector('img').src='assets/preview/'+key+'-1280.webp';
    target.querySelector('.target-label').textContent=names[index];
    window.aimTarget(target,index+1,viewer,()=>present(index));
    rack.append(target);
  });
  const entrances=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting) {
      entry.target.classList.add('entered');
      entrances.unobserve(entry.target);
    }
  },{rootMargin:'0px 0px -12%'});
  document.querySelectorAll('.chapter').forEach(el=>entrances.observe(el));

  const copy=document.getElementById('copy');
  let timer;
  copy.addEventListener('click',async()=>{
    const address='oyoonsik@gmail.com';
    try{
      await navigator.clipboard.writeText(address);
      copy.textContent='복사 완료';
    }catch{
      const text=document.querySelector('.email a').firstChild;
      const part=document.createRange();
      part.setStart(text,0);part.setEnd(text,address.length);
      const selection=getSelection();selection.removeAllRanges();selection.addRange(part);
      copy.textContent=document.execCommand('copy')?'복사 완료':'주소 선택됨';
    }
    clearTimeout(timer);
    timer=setTimeout(()=>{copy.textContent='주소 복사'},2500);
  });
})();
