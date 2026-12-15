(() => {
  const menu = $('menu'), trigger = $('hamburger');
  function expand(open) {
    menu.classList.toggle('open',open);
    trigger.setAttribute('aria-expanded',open);
    trigger.textContent = open ? '닫기' : '메뉴';
  }
  trigger.onclick = () => expand(!menu.classList.contains('open'));
  document.addEventListener('click',e=>{ if(!trigger.contains(e.target)) expand(false); });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && menu.classList.contains('open')) { expand(false);trigger.focus(); }
  });
  const links = [...menu.querySelectorAll('a')];
  const spy = new IntersectionObserver(entries=>{
    for(const e of entries) if(e.isIntersecting)
      links.forEach(link=>link.classList.toggle('active',link.hash==='#'+e.target.id));
  },{rootMargin:'-15% 0px -60% 0px'});
  document.querySelectorAll('header,section').forEach(s=>spy.observe(s));
  $('copy').onclick=async()=>{
    const address=$('address');
    try {
      await navigator.clipboard.writeText(address.textContent);
      $('copy').textContent='복사 완료';
    } catch {
      const range=document.createRange();range.selectNodeContents(address);
      const selection=getSelection();selection.removeAllRanges();selection.addRange(range);
      $('copy').textContent=document.execCommand('copy')?'복사 완료':'직접 복사해 주세요';
    }
    setTimeout(()=>$('copy').textContent='주소 복사',2400);
  };
  function guide(enabled){
    document.body.classList.toggle('quiet',!enabled);
    $('toggle').textContent=enabled?'윤이 ON':'윤이 OFF';
    $('toggle').setAttribute('aria-pressed',enabled);
  }
  try{guide(localStorage.getItem('yoon')!=='off')}catch{}
  $('toggle').onclick=()=>{
    const enabled=document.body.classList.contains('quiet');
    guide(enabled);try{localStorage.setItem('yoon',enabled?'on':'off')}catch{}
  };
  setTimeout(()=>$('bubble').style.opacity=0,3500);
  if(calm)return;
  const mascot=$('mascot');
  setInterval(()=>{
    mascot.classList.add('blink');
    setTimeout(()=>mascot.classList.remove('blink'),150);
  },3600);
  addEventListener('pointermove',e=>{
    if(scrollY>innerHeight || e.pointerType!=='mouse')return;
    const r=mascot.getBoundingClientRect();
    const angle=Math.atan2(e.clientY-r.top-r.height/2,e.clientX-r.left-r.width/2);
    mascot.querySelectorAll('.p').forEach(p=>p.style.transform='translate('+Math.cos(angle)*4+'px,'+Math.sin(angle)*4+'px)');
  });
})();
