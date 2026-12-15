(() => {
  const root=document.documentElement, el=id=>document.getElementById(id);
  const layer=el('departure');
  if(!root.classList.contains('departing')){layer.remove();return}
  const traveler=el('traveler'), face=el('mascot').cloneNode(true);
  face.removeAttribute('id');traveler.append(face);
  const events=new AbortController();
  let ended=false;
  function finish(){
    if(ended)return;
    ended=true;
    events.abort();
    root.classList.remove('departing','launched');
    layer.remove();
  }
  for(const type of ['pointerdown','keydown','scroll','pagehide'])
    addEventListener(type,finish,{once:true,passive:true,signal:events.signal});
  setTimeout(finish,3650);
  try{sessionStorage.setItem('yoon-trip-v7','1')}catch{}
  const jobs=[el('art').decode(),document.querySelector('.logo img').decode(),document.fonts.ready];
  let done=0,progress=0,frame;
  function advance(target){
    cancelAnimationFrame(frame);
    const start=performance.now(),from=progress;
    function draw(t){
      if(ended)return;
      const k=Math.max(0,Math.min(1,(t-start)/300));
      progress=from+(target-from)*(1-(1-k)**3);
      el('distance').style.transform='scaleX('+progress+')';
      el('percent').textContent=Math.floor(100*progress)+'%';
      if(k<1)frame=requestAnimationFrame(draw);
      else if(target===1)el('greeting').textContent='출발!';
    }
    frame=requestAnimationFrame(draw);
  }
  function report(){
    if(ended)return;
    const fraction=++done/jobs.length;
    advance(fraction);

  }
  function fly(){
    if(ended||scrollY>0||!root.classList.contains('departing'))return finish();
    const a=traveler.getBoundingClientRect(), b=el('mascot').getBoundingClientRect();
    if(!b.width||b.top>=innerHeight)return finish();
    const dx=b.left-a.left+(b.width-a.width)/2,dy=b.top-a.top+(b.height-a.height)/2;
    const small=innerWidth<=700;

    root.classList.add('launched');
    const w=innerWidth,h=innerHeight; addEventListener('resize',()=>{if(w!==innerWidth||h!==innerHeight)finish()},{signal:events.signal}); const flight=traveler.animate([
      {transform:'none',offset:0},
      {transform:'none',offset:.31,easing:'cubic-bezier(.3,0,.55,1)'},
      {transform:'translate('+dx*.56+'px,'+(dy*.38-(small?12:65))+'px) scale(.9) rotate(11deg)',offset:.63,easing:'cubic-bezier(.32,0,.2,1)'},
      {transform:'translate('+dx+'px,'+dy+'px) scale('+b.width/a.width+')'}
    ],{duration:small?910:1180,fill:'forwards'});
    flight.finished.then(finish,finish);
  }
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    Promise.all(jobs.map(job=>job.then(report))).then(fly,finish);
  }));
  jobs.forEach(job=>job.catch(finish));
})();


