(() => {
  const deck=document.querySelector('.deck'), cover=$('cover'), nav=document.querySelector('nav');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const set=(key,val)=>deck.style.setProperty(key,val);
  const stage=deck.parentElement;
  let pending=false;
  const steps=[...document.querySelectorAll('#process li')];
  function render(){
    pending=false;
    nav.style.setProperty('--read',clamp(scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight),0,1));
    stage.style.setProperty('--roll',reduced.matches?'0deg':-clamp(scrollY/innerHeight,0,1)*8+'deg');
    const center=innerHeight*.55;
    const positions=steps.map(el=>Math.abs(el.getBoundingClientRect().top+el.offsetHeight/2-center));
    const active=positions.indexOf(Math.min(...positions));
    steps.forEach((s,i)=>s.classList.toggle('current',active===i));
  }
  function update(){if(!pending){pending=true;requestAnimationFrame(render)}}
  addEventListener('scroll',update,{passive:true});
  new ResizeObserver(update).observe(document.body);
  reduced.addEventListener('change',update);
  const reveal=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){
      e.target.classList.add('entered');reveal.unobserve(e.target);
    }
  });
  document.querySelectorAll('h2,.tag').forEach(el=>reveal.observe(el));
  let drag=null, block=false;
  function resetTilt(){set('--rx','0deg');set('--ry','0deg')}
  stage.onpointerleave=resetTilt;
  stage.onpointermove=e=>{
    if(drag||e.pointerType!=='mouse'||reduced.matches)return;
    const r=stage.getBoundingClientRect();
    set('--rx',((.5-(e.clientY-r.top)/r.height)*10)+'deg');
    set('--ry',(((e.clientX-r.left)/r.width-.5)*14)+'deg');
  };
  cover.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    block=false;resetTilt();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    cover.setPointerCapture(e.pointerId);
    deck.classList.add('dragging');
  };
  cover.onpointermove=e=>{
    if(drag?.id!==e.pointerId||reduced.matches)return;
    const delta=clamp(e.clientX-drag.x,-95,95);
    set('--shift',delta*.45+'px');set('--pull',delta*.075+'deg');
  };
  function finish(e){
    if(drag?.id!==e.pointerId)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag=null;deck.classList.remove('dragging');
    set('--shift','0px');set('--pull','0deg');
    block=Math.abs(dx)>9||Math.abs(dy)>9;
    if(e.type==='pointerup'&&Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3)
      $(dx<0?'next':'back').click();
  }
  cover.onpointerup=cover.onpointercancel=cover.onlostpointercapture=finish;
  cover.addEventListener('click',e=>{
    if(block&&e.detail){e.stopImmediatePropagation();block=false}
  },true);
  for(const id of ['next','back']){
    $(id).addEventListener('click',()=>{
      if(reduced.matches)return;
      $('art').animate([{translate:(id==='next'?'24%':'-24%')+' 0'},{translate:'0 0'}],{duration:390,easing:'cubic-bezier(.2,.85,.3,1)'});
      $('mascot').animate([{rotate:'0deg'},{rotate:'-14deg',translate:'0 -9px'},{rotate:'0deg'}],{duration:420});
    });
  }
})();
