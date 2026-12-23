(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const optic=$('#optic'), glass=optic.querySelector('canvas'), lens=glass.getContext('2d');
  const fx=$('#shot-fx'), paint=fx.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const clamp=t=>Math.min(1,Math.max(0,t));
  const ease=t=>1-Math.pow(1-clamp(t),3);
  // Each viewer retains its own hit list, even when a gallery filter rebuilds the tiles.
  const hits=new WeakMap();
  const number=n=>String(n).padStart(2,'0');
  const fallback=new Image();
  fallback.src='impact/projectile.webp';
  let aimed=null, shot=null, heroPoint=null, lastLock=0;
  const scopeSize=()=>Math.round(Math.max(188,Math.min(innerWidth*.203,innerHeight*.369,366)));
  const stage=$('.stage');
  const sky=$('#atmosphere'), model=$('#model');

  // Draw the etched scale and illuminated centre after the magnified image.
  // Coordinates use a 320 unit sight, independent of device pixel density.
  function sight(c,id,mag,title){
    c.save();
    const vignette=c.createRadialGradient(-15,-18,22,0,0,161);
    vignette.addColorStop(0,'#cefff809');
    vignette.addColorStop(.62,'#05172012');
    vignette.addColorStop(.87,'#020a12a0');
    vignette.addColorStop(1,'#000006f5');
    c.fillStyle=vignette;c.fillRect(-161,-161,322,322);
    c.beginPath();c.arc(0,0,150,0,Math.PI*2);
    c.strokeStyle='#a6c6ca87';c.lineWidth=.8;c.stroke();
    function line(x,y,u,v,width,color){
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
      c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    const lime='#eaff00';
    for(let n=0;n<120;n++){
      const major=n%10===0;
      line(0,-148,0,major?-137:-144,major?1.8:.85,major?lime:'#ffffff80');
      c.rotate(Math.PI/60);
    }
    c.shadowColor='#fff8';c.shadowBlur=1;
    for(let k=0;k<4;k++){
      line(0,15,0,138,2.25,'#ffffff8f');
      line(0,15,0,138,1.25,'#08090b');
      line(0,98,0,160,5,'#06080a');
      for(let j=1;j<9;j++){
        const y=12+j*10;
        const a=j%2===0?6:2.5;
        line(-a,y,a,y,1.4,'#07080a');
        if(j%2!==0){
          c.beginPath();c.arc(0,y,1.95,0,Math.PI*2);c.fillStyle='#060708';c.fill();
        }
      }
      c.rotate(Math.PI*.5);
    }
    for(let n=0;n<4;n++){
      const y=32+n*20;
      for(let j=1;j<4+n*2;j++){
        line(j*5,y,j*5,y+1,1.2,'#101013cc');
        line(-j*5,y,-j*5,y+1,1.2,'#101013cc');
      }
    }
    c.font='bold 9px monospace';c.fillStyle='white';c.textAlign='center';
    c.shadowBlur=3;c.shadowColor='#000';
    for(let i=0;i<3;i++){
      c.fillText((i+1)*2,32+i*20,-9);c.fillText((i+1)*2,-32-i*20,-9);
    }
    c.shadowColor='#f20';c.shadowBlur=7;
    const red='#ff4023';
    c.beginPath();c.arc(0,0,11,0,Math.PI*2);c.strokeStyle=red;c.lineWidth=1.55;c.stroke();
    for(let k=0;k<4;k++){
      line(0,5,0,17,1.6,red);
      c.rotate(Math.PI/2);
    }
    c.beginPath();c.arc(0,0,2.55,0,Math.PI*2);c.fillStyle='#ff2e10';c.fill();
    c.shadowBlur=0;c.font='bold 11px monospace';
    c.fillStyle='#040806cc';c.fillRect(-75,-91,59,18);c.fillRect(16,-91,49,18);
    c.fillStyle=lime;c.fillText(id?'LOCK '+id:'READY',-45,-78);
    c.fillStyle='#f4fbff';c.fillText(mag.toFixed(1)+'×',40,-78);
    if(title){
      c.font='650 13px Pretendard, sans-serif';
      const labelWidth=Math.min(167,c.measureText(title).width)+21;
      c.fillStyle='#030708dc';c.fillRect(-labelWidth/2,84,labelWidth,23);
      c.fillStyle='#fcfdff';c.fillText(title,0,100,167);
    }
    c.restore();
  }

  // Use the untransformed layout box so pointer movement never feeds back into the lens.
  function sample(tile,x,y){
    const img=tile.querySelector('img'),box=tile.getBoundingClientRect();
    const rect={left:box.left,top:box.top,width:img.offsetWidth,height:img.offsetHeight};
    const scale=Math.max(rect.width/(img.naturalWidth||1),rect.height/(img.naturalHeight||1));
    const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
    const top=tile.matches('.ad-tile')?0:(rect.height-h)/2;
    return {x,y,id:tile.dataset.id,title:tile.lastElementChild.textContent,img,width:w,height:h,
      left:rect.left-x+(rect.width-w)/2,top:rect.top-y+top};
  }
  function magnify(c,point,diameter,zoom){
    c.save();c.scale(diameter/320,diameter/320);
    c.beginPath();c.arc(0,0,160,0,Math.PI*2);c.clip();
    c.fillStyle='#111518';c.fillRect(-160,-160,320,320);
    c.save();c.scale(zoom*320/diameter,zoom*320/diameter);
    const {x,y,id,img,width,height,left,top}=point;
    if(img){
      if(img.naturalWidth&&width>0&&height>0)c.drawImage(img,left,top,width,height);
    }else{
      c.drawImage(sky,-x,-y,width,height);
      c.drawImage(model,-x,-y,width,height);
    }
    c.restore();
    sight(c,id,zoom,point.title);c.restore();
  }
  function aim(point,diameter){
    const res=Math.min(devicePixelRatio,2);
    const size=Math.round(diameter*res);
    if(glass.width!==size){
      glass.width=glass.height=size;
      optic.style.width=optic.style.height=diameter+'px';
    }
    lens.setTransform(res,0,0,res,size/2,size/2);
    magnify(lens,point,diameter,2);
    optic.style.transform='translate3d('+(point.x-diameter/2)+'px,'+(point.y-diameter/2)+'px,0)';
    optic.classList.add('acquired');
  }
  function release(){
    heroPoint=null;
    aimed?.classList.remove('locked');
    aimed=null;
    optic.classList.remove('acquired');
    stage.classList.remove('sighting');
  }
  function lock(tile,x,y){
    if(shot||reduce.matches||$('dialog[open]'))return;
    if(aimed!==tile){
      release();
      aimed=tile;tile.classList.add('locked');
      if(performance.now()-lastLock>210){window.impactFX?.('lock');lastLock=performance.now()}
    }
    // Pivot around the actual cursor point. Lifting a tile does not move its hit area.
    const rect=tile.getBoundingClientRect();
    const u=clamp((x-rect.left)/rect.width),v=clamp((y-rect.top)/tile.querySelector('img').offsetHeight);
    tile.style.setProperty('--ax',(100*u)+'%');
    tile.style.setProperty('--ay',(100*v)+'%');
    tile.style.setProperty('--ry',((u-.5)*-13)+'deg');
    tile.style.setProperty('--rx',((v-.5)*11)+'deg');
    aim(sample(tile,x,y),scopeSize());
  }

  // Sample the live WebGL frame on the same paint, before the buffer clears.
  stage.addEventListener('pointermove',event=>{
    if(event.pointerType==='touch'||reduce.matches||scrollY>0||shot||document.querySelector('dialog[open]'))return;
    const {clientX:x,clientY:y}=event;
    if(event.target.closest('a,button,.headline')||model.style.display==='none'||x<innerWidth*.47){
      if(heroPoint)release();
      return;
    }
    heroPoint={x,y};
  });
  window.aimHero=({w,h,cx,cy,length})=>{
    if(!heroPoint||shot)return;
    const {x,y}=heroPoint;
    if(Math.hypot(cx-x,cy-y)>length*.54){release();return}
    stage.classList.add('sighting');
    aim({x,y,width:w,height:h},Math.round(scopeSize()*.8));
  };
  stage.addEventListener('pointerleave',release);
  stage.addEventListener('click',release,true);
  for(const type of ['scroll','resize','blur'])window.addEventListener(type,release,{passive:true});
  document.addEventListener('visibilitychange',release);
  reduce.addEventListener('change',release);

  function missile(c,x,y,u,t,w,h){
    const a=.84+(x/w)*.36;
    const size=Math.min(w,h)*(.7-.5*u)*(1-Math.pow(u,8));
    const distance=(1-u)*Math.min(w,h)*.5;
    const angle=x<w*.42?Math.PI-a:a;
    const tilt=.57+u*.89,spin=2.5*Math.PI*u;
    const reach=distance+Math.cos(tilt)*size*.38;
    const cx=x-Math.cos(angle)*reach,cy=y+Math.sin(angle)*reach;
    c.save();c.translate(cx,cy);c.rotate(-angle);
    const trail=c.createLinearGradient(-size*1.45,0,0,0);
    trail.addColorStop(0,'#ffff0000');trail.addColorStop(.82,'#ffd92fbb');trail.addColorStop(1,'white');
    c.fillStyle=trail;
    for(let i=-4;i<=4;i++){
      c.fillRect(-size*(1.05+.33*Math.sin(i*3)),i*size*.021,size*1.02,Math.max(1,size*.004));
    }
    c.restore();
    if(!window.impactScene?.drawProjectile(c,{w,h,cx,cy,length:size,angle,tilt,spin,time:t})&&fallback.naturalWidth){
      c.save();c.translate(cx,cy);c.rotate(-angle);
      c.drawImage(fallback,-.56*size,-.16*size,1.12*size,.32*size);c.restore();
    }
  }

  // Keep the original tile as the destination, even after paging in the viewer.
  let selected=null,closing=false;
  const duration=1160;
  function finish(){
    if(!shot)return;
    const {motion,viewer,raf}=shot;
    shot=null;
    cancelAnimationFrame(raf);
    motion.cancel();
    viewer.classList.remove('opening');
    selected?.classList.remove('engaged');
    if(fx.hasAttribute('popover')){
      if(fx.matches(':popover-open'))fx.hidePopover();
      fx.removeAttribute('popover');
    }
    fx.hidden=true;
    fx.width=fx.height=1;
  }
  function sampleGlass(point) {
    const texture=document.createElement('canvas');
    const ctx=texture.getContext('2d');
    texture.width=texture.height=480;
    ctx.fillStyle='#182533';ctx.fillRect(0,0,480,480);
    if(point.img.naturalWidth){
      const scale=480/Math.max(point.width,100);
      ctx.translate(240,240);ctx.scale(scale,scale);
      ctx.drawImage(point.img,point.left,point.top,point.width,point.height);
    }
    return texture;
  }
  // A uniformly scaled, clipped copy of the case starts within the image.
  // On dismissal we use the same projection in reverse.
  function sourceFrame(viewer,tile){
    const box=viewer.getBoundingClientRect(),target=tile.getBoundingClientRect();
    const width=tile.offsetWidth,height=tile.querySelector('img').offsetHeight;
    const sx=target.left+width/2,sy=target.top+height/2;
    const dx=sx-box.left-box.width/2,dy=sy-box.top-box.height/2;
    const scale=Math.max(width/box.width,height/box.height);
    const ix=Math.max(0,(box.width-width/scale)*.5);
    const iy=Math.max(0,(box.height-height/scale)*.5);
    const tilt=dx/innerWidth*18;
    return {transform:'translate3d('+dx+'px,'+dy+'px,0) perspective(1200px) rotateY('+tilt+'deg) scale('+scale+')',
      clipPath:'inset('+iy+'px '+ix+'px)',opacity:0};
  }
  const openFrame={transform:'translate3d(0,0,0) perspective(1200px) rotateY(0deg) scale(1)',clipPath:'inset(0px 0px)',opacity:1};
  function fire(point,viewer){
    const w=innerWidth,h=innerHeight;
    const res=Math.min(devicePixelRatio,1.6,Math.sqrt(2200000/(w*h)));
    fx.width=w*res;fx.height=h*res;fx.hidden=false;
    // Keep the nearest glass chips in front of the emerging dialog.
    if(fx.showPopover){
      fx.setAttribute('popover','manual');
      try{fx.showPopover()}catch{fx.removeAttribute('popover')}
    }
    const {x,y}=point;
    const shatter=window.createImpactGlass(1079+7919*Number(point.id));
    const texture=sampleGlass(point);
    const start=sourceFrame(viewer,selected);
    const motion=viewer.animate([
      {...start,offset:0},
      {...start,offset:.385},
      {...start,opacity:.92,offset:.46,easing:'cubic-bezier(.18,.77,.2,1)'},
      {...openFrame,offset:.93},openFrame
    ],{duration,fill:'both'});
    shot={viewer,motion};
    let struck=false;
    const diameter=scopeSize();
    function frame(){
      if(!shot||shot.motion!==motion)return;
      if(!viewer.open){finish();return}
      const p=clamp(motion.currentTime/duration);
      if(p>=1){finish();return}
      paint.setTransform(res,0,0,res,0,0);
      paint.clearRect(0,0,w,h);
      paint.fillStyle='rgba(1,3,5,'+(.52*(1-clamp((p-.28)/.39)))+')';
      paint.fillRect(0,0,w,h);
      if(p<.44){
        const k=ease(p/.32);
        paint.save();paint.translate(x,y-18*Math.sin(p*36)*Math.exp(-p*10));
        paint.globalAlpha=1-clamp((p-.25)/.19);
        magnify(paint,point,diameter*(1+.55*k),2+k*1.42);
        paint.restore();
      }
      if(p>.018&&p<.293)missile(paint,x,y,clamp((p-.018)/.275),p,w,h);
      if(p>=.258){
        if(!struck){window.impactFX?.('break');struck=true}
        shatter(paint,{w,h,x,y,time:clamp((p-.258)/.742),texture});
        if(p<.39){
          paint.globalAlpha=clamp(1-Math.abs(p-.293)*12)*.74;
          const g=paint.createRadialGradient(x,y,0,x,y,diameter*.74);
          g.addColorStop(0,'#fffff5');g.addColorStop(.32,'#fff2bc77');g.addColorStop(1,'#fff90000');
          paint.fillStyle=g;paint.fillRect(0,0,w,h);paint.globalAlpha=1;
        }
      }
      shot.raf=requestAnimationFrame(frame);
    }
    frame();
  }

  window.dismissCase=viewer=>{
    if(closing||!viewer.open)return;
    const interrupted=shot?.viewer===viewer;
    finish();
    if(!selected||!selected.isConnected||reduce.matches||interrupted||!viewer.animate){
      viewer.close();
      return;
    }
    closing=true;
    viewer.classList.add('returning');
    const tile=selected;
    const end=sourceFrame(viewer,tile);
    const trip=viewer.animate([openFrame,{...end,opacity:.93,offset:.88},end],
      {duration:325,easing:'cubic-bezier(.45,.01,.25,1)',fill:'both'});
    trip.onfinish=()=>{
      viewer.close();trip.cancel();
      viewer.classList.remove('returning');closing=false;
      tile.querySelector('img').parentElement.animate([
        {transform:'perspective(850px) translateZ(49px)'},{transform:'perspective(850px) translateZ(-12px)',offset:.55},
        {transform:'perspective(850px) translateZ(0)'}],{duration:290,easing:'ease-out'});
    };
  };
  function remember(tile,viewer){
    const seen=hits.get(viewer);
    seen.add(tile.dataset.id);
    tile.classList.add('hit');
    tile.closest('.range').querySelector('.tally b').textContent=number(seen.size);
  }
  // Closing a case restores the same target; the tally persists during this visit.
  function bindViewer(viewer){
    if(viewer.dataset.bound)return;
    viewer.dataset.bound='true';
    hits.set(viewer,new Set());
    viewer.addEventListener('cancel',e=>{e.preventDefault();window.dismissCase(viewer)});
    viewer.addEventListener('close',()=>{
      if(viewer.open)return;
      if(shot?.viewer===viewer)finish();
      selected?.classList.remove('engaged');selected=null;
      window.impactFX?.('reload');
      release();
    });
  }
  if(matchMedia('(pointer:coarse)').matches){
    document.querySelectorAll('.instruction').forEach(p=>p.textContent='작품을 탭해 조준하고 열어보세요.');
  }
  // A distant wall and a converging floor respond more slowly than the cards.
  document.querySelectorAll('.range').forEach(range=>{
    const room=document.createElement('div');room.className='room';room.setAttribute('aria-hidden','true');
    room.innerHTML='<i class="vault"></i><i class="floor"></i><i class="motes"></i>';
    range.prepend(room);
    let frame=0;
    range.addEventListener('pointermove',e=>{
      if(frame||reduce.matches||e.pointerType==='touch'||shot)return;
      frame=requestAnimationFrame(()=>{
        const tx=e.clientX/innerWidth-.5,ty=e.clientY/innerHeight-.5;
        room.style.setProperty('--sx',-tx*29+'px');
        room.style.setProperty('--sy',-ty*17+'px');
        frame=0;
      });
    },{passive:true});
  });

  // Every web, film and ad tile shares the same input and firing sequence.
  window.aimTarget=(tile,id,viewer,prepare)=>{
    bindViewer(viewer);
    tile.dataset.id=number(id);
    tile.style.setProperty('--number','"'+number(id)+'"');
    tile.setAttribute('aria-haspopup','dialog');
    tile.setAttribute('aria-controls',viewer.id);
    const image=tile.querySelector('img');
    if(hits.get(viewer).has(tile.dataset.id))tile.classList.add('hit');
    const corner=document.createElement('i');
    corner.className='brackets';corner.setAttribute('aria-hidden','true');
    image.parentElement.append(corner);
    image.draggable=false;
    tile.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch'&&image.parentElement.contains(e.target)){
        lock(tile,e.clientX,e.clientY);
      }
    },{passive:true});
    tile.addEventListener('pointercancel',release);
    tile.addEventListener('pointerup',e=>{if(e.pointerType==='touch')release()});
    tile.addEventListener('pointermove',e=>{
      if(e.pointerType==='touch')return;
      if(image.parentElement.contains(e.target))lock(tile,e.clientX,e.clientY);
      else if(aimed===tile)release();
    });
    tile.addEventListener('pointerleave',()=>{if(aimed===tile)release()});
    tile.addEventListener('click',e=>{
      if(shot||closing||viewer.open)return;
      const rect=image.getBoundingClientRect();
      const aimedAtPicture=e.detail>0&&image.parentElement.contains(e.target);
      const x=aimedAtPicture?e.clientX:rect.left+rect.width/2;
      const y=aimedAtPicture?e.clientY:rect.top+rect.height/2;
      const point=sample(tile,x,y);
      selected=tile;
      if(aimed===tile)tile.classList.add('engaged');
      release();prepare();remember(tile,viewer);
      const animate=!reduce.matches&&typeof viewer.animate==='function';
      if(animate)viewer.classList.add('opening');
      viewer.showModal();
      viewer.scrollTop=0;
      window.impactFX?.('fire');
      if(animate)fire(point,viewer);
      else tile.classList.remove('engaged');
    });
  };
})();
