(() => {
  const data=window.GALLERY, featured=data.slice(0,4);
  let group,index,scale,hero=0;
  const dialog=$('lb'),viewer=$('viewer'),full=$('full');
  function zoom(value){
    scale=Math.min(3,Math.max(1,value));
    full.style.width='min('+(100*scale)+'%, '+(Math.max(group[index].width,480)*scale)+'px)';
    $('minus').disabled=scale===1;
    $('plus').disabled=scale===3;
  }
  function display(i){
    index=(i+group.length)%group.length;
    const item=group[index];
    $('count').textContent=(index+1)+' / '+group.length;
    $('kind').textContent='광고 디자인 · '+item.kind;
    $('title').textContent=item.title;
    $('desc').textContent=item.desc;
    full.src=item.src;full.alt=item.title+' '+item.kind;
    full.style.aspectRatio=item.width+'/'+item.height;
    zoom(1);viewer.scrollTop=viewer.scrollLeft=0;
  }
  function open(list,i){
    group=list;dialog.showModal();display(i);
  }
  $('close').onclick=()=>dialog.close();
  dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
  $('prevArt').onclick=()=>display(index-1);
  $('nextArt').onclick=()=>display(index+1);
  $('plus').onclick=()=>zoom(scale+.5);
  $('minus').onclick=()=>zoom(scale-.5);
  dialog.onkeydown=e=>{
    if(scale===1 && ['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();display(index+(e.key==='ArrowLeft'?-1:1));
    }
  };
  let start;
  viewer.ontouchstart=e=>start=e.touches.length===1?e.touches[0]:null;
  viewer.ontouchcancel=()=>start=null;
  viewer.ontouchend=e=>{
    if(!start || scale!==1 || window.visualViewport?.scale>1)return;
    const t=e.changedTouches[0],x=t.clientX-start.clientX,y=t.clientY-start.clientY;
    if(Math.abs(x)>60 && Math.abs(x)>Math.abs(y)*2)display(index+(x<0?1:-1));
    start=null;
  };
  function flip(delta){
    hero=(hero+delta+featured.length)%featured.length;
    $('art').src=featured[hero].thumb;
    $('art').alt=featured[hero].title;
    $('counter').textContent='0'+(hero+1)+' / 04';
    if(!calm)$('art').animate([{opacity:.5},{opacity:1}],{duration:250});
  }
  $('back').onclick=()=>flip(-1);
  $('next').onclick=()=>flip(1);
  $('cover').onclick=()=>open(featured,hero);
  function card(list,i,large=false){
    const item=list[i],btn=document.createElement('button'),img=new Image();
    btn.className=large?'feature rv':'tile'+(item.kind==='배너'?' banner':'');
    btn.setAttribute('aria-label',item.title+' 확대');
    img.alt=item.title;img.loading='lazy';img.src=item.thumb;
    if(large){
      const frame=document.createElement('span'),title=document.createElement('strong'),desc=document.createElement('small');
      frame.className='frame';frame.append(img);title.textContent=item.title+' ↗';desc.textContent=item.desc;
      btn.append(frame,title,desc);
    }else btn.append(img);
    if(item.src.endsWith('.gif')){
      const badge=document.createElement('span');badge.className='gif';badge.textContent='▶ GIF';btn.append(badge);
    }
    btn.onclick=()=>open(list,i);
    return btn;
  }
  featured.forEach((_,i)=>$('features').append(card(featured,i,true)));
  const categories=[...new Set(data.map(item=>item.kind))];
  let list;
  function more(){
    const offset=$('gal').childElementCount;
    list.slice(offset,offset+6).forEach((_,i)=>$('gal').append(card(list,i+offset)));
    $('more').hidden=$('gal').childElementCount>=list.length;
    if(offset)$('gal').children[offset].focus({preventScroll:true});
  }
  function select(kind){
    list=data.filter(item=>item.kind===kind).sort((a,b)=>Number(featured.includes(a))-Number(featured.includes(b)));
    for(const btn of $('tabs').children)btn.setAttribute('aria-pressed',btn.textContent===kind);
    $('gal').replaceChildren();more();
  }
  categories.forEach(kind=>{
    const tab=document.createElement('button');tab.textContent=kind;
    tab.onclick=()=>select(kind);$('tabs').append(tab);
  });
  $('more').onclick=more;
  select(categories[0]);
})();

