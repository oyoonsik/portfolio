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
    {
      key: "kwangdong",
      title: "광동 침향환 프리미엄",
      kind: "3D Product Experience",
      type: "3D 시안",
      role: "웹 디자인 · 퍼블리싱 · 3D 인터랙션",
      desc: "나무 상자에서 금빛 육각 용기까지, 개봉 과정을 여섯 장면으로 나눴습니다. 스크롤로 상자를 열고 드래그로 제품을 돌려 볼 수 있습니다.",
      note: "WebGL을 지원하지 않는 기기에는 장면별 이미지를 보여줍니다.",
      url: "projects/kwangdong/index.html",
      src: "projects/kwangdong/preview.mp4",
      cta: "3D 개봉 체험"
    },
    {
      key: "web0",
      title: "AdFlow Landing",
      kind: "Consultation Form",
      type: "상담 DB 연동",
      role: "랜딩페이지 제작 · 상담 폼 개발 · DB 연동",
      desc: "상담 신청 폼을 AdFlow DB에 연결했습니다. 접수한 내역은 AdFlow 관리자 센터에서 기간과 상세페이지별로 조회할 수 있습니다.",
      note: "테스트 폼에 입력한 값은 테스트 DB에 저장됩니다. 가상 정보만 사용해 주세요.",
      url: "https://oyoonsik.github.io/adflow-landing-test/",
      cta: "상담 폼 테스트하기",
      cover: "adflow"
    },
    {
      key: "genie",
      title: "지니앤솔루션",
      kind: "Corporate Website",
      type: "기업 홈페이지",
      role: "웹 디자인 · 반응형 퍼블리싱 · AI 영상 제작",
      desc: "첫 화면의 쇼릴에서 브랜드 소개로 이어지는 흐름을 설계했습니다. PC와 모바일에서 영상과 문구가 함께 보이도록 화면 구성과 스크롤 동작을 조정했습니다.",
      note: "영상 제작에 Higgsfield를, 웹 구현에 Claude를 활용했습니다.",
      url: "https://geniensol.co.kr/"
    },
    {
      key: "genie-reel",
      title: "THE GENIE Reel",
      kind: "Cinematic Web",
      type: "시네마틱 시안",
      role: "영상 연출 · 퍼블리싱 · 스크롤 제어",
      desc: "램프에서 제품이 나타나는 16초 영상을 스크롤 위치에 맞춰 재생하도록 구현했습니다. 스크롤을 되돌리면 원하는 장면을 다시 살펴볼 수 있습니다.",
      url: "projects/genie/index.html",
      src: "projects/genie/genie-scroll.mp4",
      cta: "시네마틱 시안 보기"
    },
    {
      key: "yahoman-reel",
      title: "야호맨 골드",
      kind: "3D Package",
      type: "3D 시안",
      role: "웹 디자인 · 퍼블리싱 · 3D 인터랙션",
      desc: "제품 상자가 열리면서 낱개 포장이 올라오는 과정을 스크롤에 맞춰 구현했습니다. 드래그로 패키지의 각도를 바꿔 볼 수 있습니다.",
      url: "projects/yahoman/index.html",
      src: "impact/yahoman.mp4",
      cta: "3D 개봉 체험"
    },
    {
      key: "ssog",
      title: "쏙타임 SSOGTIME",
      kind: "Landing Page",
      type: "제품 랜딩페이지",
      role: "랜딩 디자인 · 반응형 퍼블리싱 · jQuery",
      desc: "방문자가 제품 후기를 중심으로 정보를 읽을 수 있게 구성했습니다. ChatGPT를 활용해 PC와 모바일 화면의 인터랙션을 jQuery로 구현했습니다.",
      url: "projects/ssog/index.html",
      cta: "제작 화면 보기"
    },
    {
      key: "design-studio",
      title: "디자인 자동화",
      kind: "Design Automation",
      type: "업무 도구",
      role: "업무 분석 · UI 디자인 · 자동화 개발",
      desc: "AI를 활용해 상세페이지 시안 제작과 규격별 배너 출력, GIF 제작, PSD 수정 검수를 한곳에서 처리하는 디자인작업실을 개발했습니다.",
      url: "index.html#design-studio",
      cta: "제작 예시 보기",
      sample: "pilot/workshop-B.webp"
    },
    {
      key: "web3",
      title: "Landing Templates",
      kind: "Landing Templates",
      type: "템플릿 제작",
      role: "화면 설계 · 퍼블리싱 · 상담 폼 구현",
      desc: "여러 광고 캠페인에서 반복되는 상담 신청 화면을 템플릿으로 만들었습니다. 캠페인마다 제품 설명과 이미지를 바꿔 같은 신청 구조를 활용할 수 있습니다.",
      url: "https://oyoonsik.github.io/landing-templates/"
    },
    {
      key: "web2",
      title: "Wedding Invitation",
      kind: "Wedding Invitation",
      type: "개인 프로젝트",
      role: "모바일 디자인 · 사진 업로드 · Google Sheets 연동",
      desc: "제 결혼식에 쓸 모바일 청첩장을 만들었습니다. 하객이 휴대폰에서 사진을 올릴 수 있도록 개발하고 Google Sheets를 연동했습니다.",
      note: "공개 데모에서는 사진을 전송하거나 시트에 기록하지 않습니다.",
      url: "classic.html#wedding",
      cta: "기능 데모 보기"
    }
  ];
  const viewer=document.getElementById('project-viewer');
  const media=viewer.querySelector('.case-media');
  const rack=document.querySelector('.rack');
  const total=String(projects.length).padStart(2,'0');
  rack.closest('.range').querySelector('.tally i').textContent='/ '+total;
  function present(index) {
    const {key,title,url,kind,type,role,desc,note,src,cta,cover,sample}=projects[index];
    const image='assets/preview/'+key;
    const link=viewer.querySelector('a');
    viewer.querySelector('.case-id').textContent='TARGET  '+String(index+1).padStart(2,'0')+'   /   '+total;
    viewer.querySelector('.chapter-label').textContent=kind+'  /  '+type;
    viewer.querySelector('#project-title').textContent=title;
    viewer.querySelector('.case-role dd').textContent=role;
    viewer.querySelector('.case-desc').textContent=desc;
    viewer.querySelector('.case-flow').hidden=key!=='web0';
    const extra=viewer.querySelector('.case-note');
    extra.textContent=note||'';
    extra.hidden=!note;
    link.href=url;
    link.textContent=(cta||'사이트 보기')+'   ↗';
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
        const example=w===1280&&cover;
        img.src=w===390&&sample?sample:'assets/preview/'+(example||key)+'-'+w+'.webp';
        img.alt=example?'가상 정보로 재구성한 AdFlow 관리자 센터의 상담 DB 목록 예시':title+(w===390?' 모바일':' PC')+' 화면';
        if(w===390&&sample)img.alt='도구로 만든 상세페이지 시안';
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
  projects.forEach(({key,title,cover},index)=>{
    const target=document.createElement('button');
    target.className='target';
    target.type='button';
    target.innerHTML='<span class="target-picture"><img alt=""></span><span class="target-label"></span>';
    target.querySelector('img').src='assets/preview/'+(cover||key)+'-1280.webp';
    target.querySelector('.target-label').textContent=title;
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
