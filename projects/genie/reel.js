const header = document.querySelector('header')
const logoIntro = document.getElementById('intro')
const journey = document.querySelector('.journey')
const stage = journey.querySelector('.stage')
const movie = document.querySelector('#movie')
const filmStatus = document.querySelector('#filmStatus')
const opening = stage.querySelector('.opening')
const discovery = stage.querySelector('.discovery')
const product = stage.querySelector('.product')
const down = document.querySelector('footer .down')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const portrait = matchMedia('(max-aspect-ratio: 1/1)')
const clamp = x => Math.min(1,Math.max(0,x))
const ease = (from,to,x) => {
  const v = clamp((x-from)/(to-from))
  return v*v*(3-2*v)
}
let target = 0
let current = 0
let lastScroll = 0
let frame = 0
let previousTime = 0
let broken = false
let desiredTime = 0


// Let the native decoder play the opening. Stop before the camera crops the handle.
// On the first wheel/touch input, continue from the displayed frame without a cut.
const introLimit=19/24
let introPlaying=false,leadIn=0,introTick=0,introStart=0
function handOff(){
  cancelAnimationFrame(introStart)
  introStart=0
  if(!introPlaying)return
  introPlaying=false
  cancelAnimationFrame(introTick)
  movie.pause()
  leadIn=Math.min(introLimit,Math.max(0,movie.currentTime))
  desiredTime=leadIn
  sample()
}
function followIntro(){
  if(!introPlaying)return
  if(movie.currentTime>=introLimit||scrollY>0||document.hidden||reduced.matches){
    handOff()
    return
  }
  introTick=requestAnimationFrame(followIntro)
}
function beginIntro(){
  introStart=0
  if(reduced.matches||broken||document.hidden||scrollY>0||requestedY>0||
    (location.hash&&location.hash!=='#home'))return
  introPlaying=true
  movie.muted=true
  movie.playbackRate=.56
  movie.play().then(followIntro).catch(handOff)
  sample()
}
function waitForIntroReveal(){
  introStart=requestAnimationFrame(()=>{
    introStart=0
    if (document.hidden || reduced.matches || broken || scrollY>0) return
    if (+getComputedStyle(movie).opacity>=.99 && !logoIntro.isConnected) beginIntro()
    else waitForIntroReveal()
  })
}

let seekFrame = 0
function seek() {
  seekFrame = 0
  if (introPlaying || reduced.matches || broken || movie.seeking || movie.readyState < 2) return
  const duration = movie.duration
  if (!Number.isFinite(duration)) return
  const lastFrame = Math.ceil(duration * 24) - 1
  const targetFrame = Math.min(lastFrame, Math.floor(desiredTime * 24 + 1e-5))
  const displayedFrame = Math.min(lastFrame, Math.floor(movie.currentTime * 24 + 1e-5))
  if (targetFrame === displayedFrame) {
    if (!journey.classList.contains('ready')) showFirstVideoFrame()
    return
  }
  movie.currentTime = Math.min(duration, (targetFrame + .35) / 24)
}
function queueSeek() {
  if (!seekFrame && !movie.seeking && !introPlaying && !reduced.matches && !broken) {
    seekFrame = requestAnimationFrame(seek)
  }
}

// Complete each reveal even if the user stops halfway through a scroll.
function revealType(node,visibility){
  if(visibility>.16)node.classList.add('inFocus')
  else if(visibility<.025)node.classList.remove('inFocus')
}
function caption(node,opacity,shift) {
  if(node===opening||node===discovery)revealType(node,opacity)
  node.style.opacity = opacity
  node.style.transform = reduced.matches ? 'none' : 'translateY('+shift+'px)'
  node.setAttribute('aria-hidden',String(opacity < .1))
}

function paint(p) {
  const still = reduced.matches || broken
  // Ease through the plume while the discovery caption is held still.
  const track = clamp(p/.94)
  const time = still ? (p < .5 ? 0 : 1) : track + .03*Math.sin(track*2*Math.PI)
  const fade = still ? Number(p>.26) : ease(.095,.232,time)
  const middle = still ? Number(p>.26&&p<.5) : ease(.245,.35,time)*(1-ease(.565,.67,time))
  const reveal = ease(.805,.915,time)
  caption(opening,1-fade,-fade*44)
  caption(discovery,middle,(time<.46?1:-1)*(1-middle)*15)
  caption(product,reveal,(1-reveal)*18)

  const pan = ease(.09,.57,time)
  const x = portrait.matches ? 100-100*pan+12*ease(.8,1,time) : 100-100*pan
  stage.style.setProperty('--focal',x.toFixed(2)+'%')
  journey.classList.toggle('endStill',time>.76)
  journey.classList.toggle('holdEnd',time>=1 && (!movie.duration || movie.currentTime<movie.duration-.05 || movie.seeking))
  if (Number.isFinite(movie.duration)) {
    desiredTime = time * (movie.duration-1/48) + leadIn * (1-ease(0,.26,time))
    queueSeek()
  }
}

// Smooth only the visual playhead. Native wheel, touch and scrollbar behavior stays intact.
let playhead=0,requestedY=0,previousDirection=0,turnAt=0
let stageHeight=1,stageWidth=1,endingTop=0,channelScreenHeight=1
function update(now){
 frame=0
 const dt=previousTime?Math.min(.034,(now-previousTime)/1000):1/60
 previousTime=now
 const gap=requestedY-playhead
 if(reduced.matches||Math.abs(gap)<.35||Math.abs(gap)>stageHeight*1.6)playhead=requestedY
 else playhead+=gap*(1-Math.exp(-dt/.105))
 current=clamp(playhead/Math.max(1,stops[2]))
 if(playhead<=stops[4]||current!==1)paint(current)
 updateSections(playhead)
 if(playhead!==requestedY)frame=requestAnimationFrame(update)
 else previousTime=0
}
function sample(){
 const y=Math.max(0,scrollY)
 if((introPlaying || introStart) && (y>0 || document.hidden))handOff()
 const dir=Math.sign(y-lastScroll)
 if(dir){
   if(dir!==previousDirection)turnAt=lastScroll
   if(y<32)header.classList.remove('away')
   else if(Math.abs(y-turnAt)>(dir>0?36:54))header.classList.toggle('away',dir>0)
   if(navigation.classList.contains("open")&&Math.abs(y-turnAt)>12)setMenu(false)
   previousDirection=dir
   lastScroll=y
 }
 requestedY=y
 syncFilmStatus()
 target=clamp(y/Math.max(1,stops[2]))
 if(!frame)frame=requestAnimationFrame(update)
}
function filmSource(){ return './genie-scroll.mp4?v=17' }
let firstPoster
let posterReady = false
let filmStatusTimer = 0

function setFilmArt(){
  const poster = new Image()
  const url = './genie-start.jpg?v=9'
  firstPoster = poster
  posterReady = false
  poster.fetchPriority = 'high'
  poster.src = url
  movie.poster = url
  poster.decode().catch(()=>{}).then(()=>{
    if (firstPoster !== poster) return
    posterReady = true
    showFirstVideoFrame()
  })
}

function filmIsWaiting(){
  return !document.hidden && !broken && !reduced.matches &&
    requestedY > 3 && requestedY <= stops[3] &&
    (!journey.classList.contains('ready') || (movie.seeking && movie.readyState < 2))
}

function syncFilmStatus(){
  if (!filmIsWaiting()){
    clearTimeout(filmStatusTimer)
    filmStatusTimer = 0
    if (filmStatus.textContent) filmStatus.textContent = ''
    return
  }
  if (!filmStatusTimer && !filmStatus.textContent){
    filmStatusTimer = setTimeout(()=>{
      filmStatusTimer = 0
      if (filmIsWaiting()) filmStatus.textContent = '영상 불러오는 중'
    },220)
  }
}

function showFirstVideoFrame(){
  if (posterReady && !broken && !reduced.matches && !movie.seeking &&
      movie.readyState >= 2 && !journey.classList.contains('ready') &&
      Math.abs(movie.currentTime-desiredTime) < .13){
    journey.classList.add('ready')
    // Let the matching first frame cover the poster before the camera moves.
    if (requestedY===0 && (!location.hash || location.hash==='#home')) waitForIntroReveal()
    sample()
  }
  syncFilmStatus()
}

function loadMovie(){
  handOff()
  leadIn = 0
  journey.classList.remove('ready')
  if (reduced.matches){
    movie.removeAttribute('src')
    movie.load()
  } else {
    broken = false
    movie.muted = true
    movie.src = filmSource()
  }
  sample()
}

movie.addEventListener('loadedmetadata',()=>paint(current))
movie.addEventListener('loadeddata',()=>{
  showFirstVideoFrame()
  queueSeek()
})
movie.addEventListener('canplay',showFirstVideoFrame)
movie.addEventListener('seeking',syncFilmStatus)
movie.addEventListener('seeked',()=>{
  showFirstVideoFrame()
  queueSeek()
  if (!movie.seeking && movie.currentTime >= movie.duration-.05) journey.classList.remove('holdEnd')
})
movie.addEventListener('error',()=>{
  handOff()
  broken = true
  journey.classList.remove('ready')
  sample()
})
reduced.addEventListener('change',()=>{layout();loadMovie()})
addEventListener('scroll',sample,{passive:true})
addEventListener('resize',sample)
addEventListener('pageshow',sample)
const find = selector=>document.querySelector(selector)
const all = selector=>[...document.querySelectorAll(selector)]
const channels=find('#channels'), channelTitle=channels.querySelector('.channelTitle')
const campaignSteps=all('.campaignFlow li'), screenPane=find('.screen')
const posters=all('.poster'), works=find('#work')
const workTabs=all('.workTabs button'), workGrids=all('.workGrid')
const services=find('#services'), serviceBoard=find('.serviceBoard'), serviceCards=all('.serviceCards>li'), serviceFilm=find('#serviceFilm')
const player=find('#player'), menu=find('.menu'), navigation=find('nav')
let stops=[],chapter=0,live=null

// Transparent trajectories over the deep blue sections, painted once per resize.
function drawSky(el,seed){
 const ctx=el.getContext('2d')
 if(!ctx)return
 const w=el.clientWidth,h=el.clientHeight,s=Math.min(devicePixelRatio,1.5)
 el.width=Math.round(w*s);el.height=Math.round(h*s)
 ctx.scale(s,s)
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const cx=w*.54,cy=h*.5
 ctx.save()
 ctx.translate(cx,cy)
 ctx.rotate(-.12)
 const r=Math.max(w,1.24*h)
 ctx.scale(1,.61)
 for(let arm=0;arm<8;arm++){
   ctx.beginPath()
   const a=arm*Math.PI/4
   for(let k=0;k<270;k++){
     const t=k/269,d=(.027+t*t*.97)*r,phi=a+3.45*t
     ctx.lineTo(Math.cos(phi)*d,Math.sin(phi)*d)
   }
   ctx.strokeStyle='rgba(49,145,237,.15)';ctx.lineWidth=1;ctx.stroke()
   if(arm%3===1){ctx.strokeStyle='rgba(55,147,247,.018)';ctx.lineWidth=25;ctx.stroke()}
 }
 ctx.restore()
 for(let i=0;i<Math.min(1500,w*h/1550+110);i++){
   const x=w*rand(),y=h*rand(),l=rand()**8
   ctx.beginPath();ctx.moveTo(x,y)
   ctx.lineTo(x+(x-cx)*l*.013+.2,y+(y-cy)*l*.013+.45)
   ctx.lineWidth=.47+rand()*1.22;ctx.lineCap='round'
   ctx.strokeStyle='rgba('+(rand()>.85?'211,238,255':'61,163,255')+','+(.09+rand()*.52)+')'
   ctx.stroke()
 }
}

// Native scrolling drives a single continuous view. Only the two adjacent scenes paint.
const ending=find('.ending')
const scanRun=find('.scanRunway')
const shots=[stage,find('.workSticky'),find('#results'),find('.serviceStage'),find('#clients'),find('#scan')]
const brandHeading=find('.clientTitle')
const clients=all('#clients .names b')
const trail=find('#trail'),pen=trail.getContext('2d')
const clientSky=find('#clients canvas'),workSky=find('#work canvas')
const numbers=all('.metrics div'),scanCopy=find('#scan article'),jar=find('#scan .art')
let dust=[],lastTrail=-1

// Orbits and points use the same parametric curves, including on portrait screens.
const orbital=find('#orbits'),ctx=orbital.getContext('2d')
let rings=[],stars=[],orbitsOn=false,orbitFrame=0,orbitLast=0,ow=0,oh=0
function point(r,a){
 const c=Math.cos(a)
 return [ow*(.5+r[0]*c),oh*(.61+r[1]*Math.sin(a)+r[2]*c)]
}
function setupOrbit(){
 ow=orbital.clientWidth;oh=orbital.clientHeight
 const d=Math.min(1.4,devicePixelRatio,1760/ow)
 orbital.width=Math.round(ow*d);orbital.height=Math.round(oh*d)
 ctx.setTransform(d,0,0,d,0,0)
 rings=portrait.matches?[[.341,.256,-.049],[.208,.128,.048]]:[[.38,.235,-.061],[.196,.11,.042]]
 stars=Array.from({length:Math.round(Math.min(400,ow*.25+55))},(_,i)=>[(i*.7346)%1,(i*.41237)%1,.25+(i*.329)%1,i*7.62])
 paintOrbit(0)
}
function paintOrbit(t){
 ctx.clearRect(0,0,ow,oh)
 ctx.globalCompositeOperation='lighter'
 for(const [x,y,z,phase] of stars){
   ctx.globalAlpha=.18+.55*(.5+.5*Math.sin(t*1.3+phase))
   ctx.fillStyle='#a8e0ff';const size=z*1.65
   ctx.fillRect((x*ow+t*z*4)%ow,(y*oh+oh-(t*z*3)%oh)%oh,size,size)
 }
 for(const [j,r] of rings.entries()){
   ctx.save()
   ctx.translate(ow*.5,oh*.61)
   ctx.transform(ow*r[0],oh*r[2],0,oh*r[1],0,0)
   ctx.beginPath();ctx.arc(0,0,1,0,2*Math.PI)
   ctx.restore()
   ctx.strokeStyle='#58beff'
   for(const [width,alpha] of [[18,.014],[7,.04],[2,.13],[.8,.55]]){
     ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.stroke()
   }
   for(let k=0;k<3;k++){
     const a=t*(j?.27:-.19)+k*2.094+j
     for(let n=0;n<40;n++){
       const [x,y]=point(r,a+(j?-1:1)*n*.007)
       ctx.globalAlpha=(1-n/40)**2*.8;ctx.beginPath();ctx.arc(x,y,n===0?2.5:1.2,0,6.29)
       ctx.fillStyle='#82d9ff';ctx.fill()
     }
   }
 }
 const angles=portrait.matches?[196,251,298,362,65,130,196,329,97]:[193,246,305,360,50,130,199,330,90]
 clients.forEach((el,k)=>{
   const a=angles[k]*Math.PI/180+Math.sin(.39*t+k)*.046
   const [x,y]=point(rings[k<6?0:1],a)
   el.style.translate='calc('+x.toFixed(2)+'px - 50%) calc('+y.toFixed(2)+'px - 100%)'
   const glow=ctx.createRadialGradient(x,y,0,x,y,20)
   glow.addColorStop(0,'#97eeff');glow.addColorStop(.17,'#1fa2ff88');glow.addColorStop(1,'#007eff00')
   ctx.globalAlpha=.88;ctx.fillStyle=glow;ctx.fillRect(x-20,y-20,40,40)
   ctx.fillStyle='#e1faff';ctx.beginPath();ctx.arc(x,y,2.5,0,6.29);ctx.fill()
 })
 ctx.globalAlpha=1
}
function tickOrbit(ts){
 if(ts-orbitLast>=32){paintOrbit(ts*.001);orbitLast=ts}
 orbitFrame=requestAnimationFrame(tickOrbit)
}
function setOrbitRunning(active){
 const on=active&&!reduced.matches&&!document.hidden
 if(on===orbitsOn)return
 orbitsOn=on
 if(on)orbitFrame=requestAnimationFrame(tickOrbit)
 else cancelAnimationFrame(orbitFrame)
}

function fitTrail(){
 const w=document.documentElement.clientWidth,h=stage.offsetHeight
 const r=Math.min(1.25,devicePixelRatio,1750/w)
 trail.width=Math.ceil(w*r);trail.height=Math.ceil(h*r)
 let seed=846
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 dust=Array.from({length:w<700?120:300},()=>[random()*6.283,random(),random(),random()])
 lastTrail=-1
}
function beam(t,i){
 if(!pen)return
 if(t<=0||t>=1){
   if(lastTrail!==-1){pen.clearRect(0,0,trail.width,trail.height);lastTrail=-1}
   return
 }
 if(lastTrail===i+t)return
 lastTrail=i+t
 const w=trail.width,h=trail.height
 pen.clearRect(0,0,w,h)
 const env=Math.sin(t*Math.PI)**2*([1,.38,.45,.68,.85,.5][i]||1),drift=i%2?-1:1
 const centerX=[.5,.5,.5,.70,.5,.75][i]||.5
 const focal=w*(centerX+(.5-centerX)*t),cy=h*(.5+.09*Math.sin(6.28*t))
 pen.globalCompositeOperation='lighter'
 const halo=pen.createRadialGradient(focal,cy,0,focal,cy,.68*w)
 halo.addColorStop(0,'rgba(10,100,224,.32)')
 halo.addColorStop(.48,'rgba(0,67,170,.18)')
 halo.addColorStop(1,'rgba(0,17,80,0)')
 pen.globalAlpha=env;pen.fillStyle=halo;pen.fillRect(0,0,w,h)
 for(const [a,z,l,b] of dust){
   const k=(z+t*.83)%1,dist=k**2
   const x=Math.cos(a)*dist*w*.78,y=Math.sin(a)*dist*h*.95
   const streak=1-env*(.018+b*.064)
   pen.globalAlpha=env*Math.sin(k*3.14159)*(.35+.62*l)
   pen.strokeStyle=b>.67?'#c9f6ff':'#419eff'
   pen.lineWidth=.5+l*1.65
   pen.beginPath();pen.moveTo(focal+x*streak,cy+y*streak);pen.lineTo(focal+x,cy+y);pen.stroke()
 }
 // A ribbon follows the surface of the moving wave, in the same blue as the lamp.
 const band=pen.createLinearGradient(0,0,w,0)
 const x0=drift>0?t:1-t
 band.addColorStop(0,'#062857');band.addColorStop(x0,'#65d9ff');band.addColorStop(1,'#063997')
 pen.strokeStyle=band
 for(let n=0;n<(i===1||i===2?0:32);n++){
   const d=n/31-.5
   pen.beginPath()
   for(let j=0;j<=75;j++){
    const q=j/75,u=q-x0
    const v=.49+.21*Math.sin(5*u+2.5*t+d*.72)+d*.13*Math.sin(9*u-6*t)+u*drift*.30+(t-.5)*.6
    pen.lineTo(q*w,h*v)
   }
   pen.globalAlpha=env*(n<6?.026:.072)
   pen.lineWidth=n<6?h*(n+1)*.018:.6+Math.abs(d)*2
   pen.stroke()
 }
 pen.globalAlpha=1
}
function place(el,p,dx,dy,zoom=1,turn=0){
 el.style.opacity=p
 el.style.transform='perspective(1100px) translate3d('+(dx*(1-p))+'vw,'+(dy*(1-p))+'svh,0) rotateY('+(turn*(1-p))+'deg) scale('+(zoom+(1-zoom)*p)+')'
}
function direct(y,h){
 if(reduced.matches){
   if(shots.some(el=>el.style.visibility)){
     document.documentElement.classList.remove('cinematic')
     for(const el of [...shots,...clients,...numbers,...serviceCards,scanCopy,landscape,workSky,clientSky,...all('.metrics img,.serviceBoard,#clients h2,#clients small,#scan article,#scan .art,.galleryTitle,.workBody')]){
       for(const key of ['visibility','pointerEvents','opacity','transform','translate','scale'])el.style[key]=''
     }
     shots.forEach(el=>{el.inert=false});scanCopy.inert=false
     setOrbitRunning(false);beam(0,0)
   }
   return
 }
 document.documentElement.classList.add('cinematic')
 let cut=-1,phase=0
 for(let i=0;i<shots.length;i++){
   const el=shots[i],first=i===0?0:i===5?endingTop:stops[i+3]
   const end=i===5?Infinity:i===4?endingTop-h:stops[i+4]-h
   const a=i===0?1:clamp(1+(y-first)/h)
   const b=i===5?0:clamp((y-end)/h)
   if(b>0&&b<1){cut=i;phase=b}
   if(a<=0||b>=1){
     if(i===4)revealType(brandHeading,0)
     if(i===5)revealType(scanCopy,0)
     if(el.style.visibility!=='hidden'){
       el.style.visibility='hidden'
       el.style.translate='none'
       el.style.pointerEvents='none'
     }
     continue
   }
   // Each scene clears out before the next one's text appears, so headings never overlap.
   const incoming=i===1||i===5?ease(.19,.76,a):ease(.44,.78,a)
   const outgoing=ease(.12,.46,b)
   el.style.visibility='visible'
   el.style.pointerEvents=(a>.56&&b<.48)?'auto':'none'
   el.style.opacity=incoming*(1-outgoing)
   el.inert=(a<.49||b>.51)
   const fly=ease(.09,.82,b)
   if(i===0){
     el.style.scale=fly===0?'none':String(1+fly*.14)
   }else if(i===1){
     workSky.style.transform='scale('+(1+(1-incoming)*.55+fly*.27)+')'
     place(find('.galleryTitle'),ease(.39,.78,a)*(1-outgoing),0,-9,.75)
     find('.workBody').style.transform='scale('+(1+fly*.14)+')'
   }else if(i===2){
     const approach=ease(.3,.88,a)
     find('.metrics img').style.transform='scale('+(1+(1-approach)*.25+fly*.28)+')'
     numbers.forEach((node,k)=>place(node,ease(.29+k*.09,.68+k*.09,a)*(1-outgoing),k?8:-8,k?4:-4,.91,k?-10:10))
   }else if(i===3){
     const serviceReveal=ease(.23,.56,a)
     place(serviceBoard,serviceReveal,-2.4,1.2,.985,2)
     serviceCards.forEach((card,k)=>{
       const p=ease(.46+k*.09,.74+k*.09,a)
       card.style.opacity=p
       card.style.translate=p===1?'none':'0 '+(1-p)*9+'svh'
     })
   }else if(i===4){
     revealType(brandHeading,incoming*(1-outgoing))
     const near=ease(.21,.9,a)
     clientSky.style.transform='scale('+(1+.19*(1-near)+fly*.23)+')'
     place(find('#clients small'),near,0,-3,.96)
     place(find('#clients h2'),ease(.43,.61,a),0,-4,.93)
     clients.forEach((node,k)=>{
       const p=ease(.56+k*.015,.82+k*.018,a)
       node.style.opacity=p*(1-outgoing)
       node.style.scale=String(.78+.22*p+.15*fly)
     })
   }else{
     const take=clamp((y-first+.46*h)/Math.max(1,stops[8]-first+.46*h))
     const dissolve=ease(.50,.92,take)
     const exit=ease(0,.49,(y-stops[8])/h)
     jar.style.opacity=1-dissolve
     jar.style.transform='scaleX(-1) scale('+(1+.19*(1-take))+')'
     landscape.style.scale=dissolve===1?'none':String(1+.055*(1-dissolve))
     landscape.style.opacity=dissolve
     const copyVisibility=ease(.46,.74,a)*(1-exit)
     scanCopy.style.opacity=copyVisibility
     revealType(scanCopy,copyVisibility)
     scanCopy.style.transform='translateY('+(22*(1-ease(.26,.64,a))-exit*15)+'px)'
     scanCopy.inert=exit>.85||a<.66
   }
 }
 setOrbitRunning(y>stops[7]-h&&y<endingTop)
 beam(cut<0?0:ease(.14,.82,phase),cut)
}

const company=find('#company'),landscape=find('.closingArt')
const credits=all('#company dl>div,#company p')
credits.forEach((el,i)=>el.style.setProperty('--delay',i*115+'ms'))
company.classList.add('motion')
let atCompany=false
function endScene(y,h){
 const start=stops[8], end=ending.offsetTop+company.offsetTop
 const amount=ease(0,1,(y-start)/Math.max(1,end-start))
 atCompany=y>=end-h*.44
 company.classList.toggle('entered',y>end-h*.70)
 landscape.style.setProperty('--sky',1-amount)
 landscape.style.setProperty('--land',1-.31*amount)
 landscape.style.setProperty('--rise',amount*121+'%')
 down.textContent=atCompany?'TOP ↑':chapter===8&&y>=start-.32*h?'회사 정보 ↓':'SCROLL ↓'
}

function layout(){
  sizeLight()
  document.documentElement.classList.toggle('cinematic',!reduced.matches)
  fitTrail()
  setupOrbit()
  all('.galaxy').forEach((el,i)=>drawSky(el,228+i))
  const h=stage.offsetHeight,w=document.documentElement.clientWidth
  stageHeight=h
  stageWidth=w
  channelScreenHeight=screenPane.offsetHeight
  lastChannelProgress=-1
  works.style.height=reduced.matches?'':h*1.8+'px'
  // The project section height changes the position of every section below it.
  endingTop=ending.offsetTop
  const travel=find('#creative').offsetTop
  stops=[0,find('#discovery').offsetTop,travel,journey.offsetHeight-h,works.offsetTop,find('#resultSpace').offsetTop,services.offsetTop,find('#clientSpace').offsetTop,endingTop+scanRun.offsetHeight-h]
  sample()
}
function go(y,instant=false){
  window.scrollTo({top:y,behavior:instant||reduced.matches?'instant':'smooth'})
}
function move(dir){
  if(chapter===8){
    if(dir>0)go(atCompany?0:playhead<stops[8]-.32*stage.offsetHeight?stops[8]:ending.offsetTop+company.offsetTop)
    else go(atCompany?stops[8]:stops[7])
    return
  }
  go(stops[Math.max(0,chapter+dir)%stops.length])
}
function setMenu(open){
  navigation.classList.toggle('open',open)
  menu.setAttribute('aria-expanded',String(open))
  menu.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기')
  menu.textContent=open?'×':'☰'
}
menu.onclick=()=>setMenu(!navigation.classList.contains('open'))
document.addEventListener('click',e=>{if(e.target!==menu)setMenu(false)})
find('#prev').onclick=()=>move(-1)
find('#next').onclick=down.onclick=()=>move(1)
document.addEventListener('keydown',e=>{
  if(player.open||e.ctrlKey||e.altKey||e.metaKey)return
  if(e.key==='Escape')setMenu(false)
  if(['ArrowDown','ArrowUp','PageUp','PageDown'].includes(e.key)){
    e.preventDefault();move(e.key.endsWith('Up')?-1:1)
  }
})
function stopHover(){
  if(!live)return
  live.querySelector('video').pause()
  live.classList.remove('playing')
  live=null
}
const photoDetails={
  'health-prime.webp':'패키지와 파우치, 잔에 담은 내용물을 한 컷에 담았습니다.',
  'health-byo.webp':'제품 상자와 개별 파우치를 함께 보여주는 구성 컷입니다.',
  'health-bok.webp':'모델이 패키지를 손에 들어 제품 크기를 가늠할 수 있습니다.',
  'health-boram.webp':'병풍 앞 나무 상에 놓인 패키지의 금박 문양을 담았습니다.'
}
function showPreview(button){
  stopHover()
  const source=button.dataset.source
  const isVideo=source.endsWith('.mp4')
  const el=document.createElement(isVideo?'video':'img')
  if(isVideo){el.controls=true;el.playsInline=true;el.muted=button.classList.contains('slot')}
  if(!isVideo)el.alt=button.querySelector('strong')?.textContent||''
  el.src='./showcase/'+source
  player.setAttribute('aria-label',button.getAttribute('aria-label'))
  const content=player.querySelector('div')
  content.replaceChildren(el)
  if(!isVideo){
    const caption=document.createElement('p')
    caption.textContent=button.querySelector('strong').textContent+' · '+photoDetails[source]
    content.append(caption)
  }
  player.showModal()
  syncLight(playhead)
  if(isVideo)el.play().catch(()=>{})
}
player.onclick=e=>{if(e.target===player||e.target.closest('.close'))player.close()}
player.onclose=()=>{
  player.querySelector('video')?.pause()
  player.querySelector('div').replaceChildren()
  sample()
}
posters.forEach(b=>{
  b.addEventListener('pointerenter',e=>{
    const el=b.querySelector('video')
    if(!el||reduced.matches||player.open||Math.abs(requestedY-playhead)>4||e.pointerType!=='mouse')return
    stopHover()
    live=b
    if(!el.src)el.src='./showcase/'+b.dataset.source
    el.muted=true
    el.play().then(()=>{if(live===b)b.classList.add('playing');else el.pause()}).catch(()=>{})
  })
  b.addEventListener('pointerleave',()=>{if(live===b)stopHover()})
  b.onclick=()=>showPreview(b)
})
workTabs.forEach((b,i)=>b.onclick=()=>{
  stopHover()
  workTabs.forEach((tab,k)=>tab.setAttribute('aria-pressed',String(k===i)))
  workGrids.forEach((grid,k)=>{grid.hidden=k!==i})
})
let lastChannelProgress = -1
function updateChannels(y,h) {
  const progress = clamp((y-stops[2])/(stops[3]-stops[2]))
  const still = reduced.matches
  const layoutProgress = still ? Number(progress>.42) : ease(.17,.63,progress)
  if (progress>0 && y<=stops[4]) {
    const productFade = still ? layoutProgress : ease(.13,.34,progress)
    caption(product,1-productFade,-productFade*12)
  }
  const inactive = progress<(still?.42:.56) || y>stops[4]
  if (channels.inert!==inactive) channels.inert = inactive
  if (progress===lastChannelProgress) return
  lastChannelProgress = progress

  const heading = still ? layoutProgress : ease(.16,.39,progress)
  channels.style.opacity = progress>0 ? 1 : 0
  channelTitle.style.opacity = heading
  channelTitle.style.transform = still ? '' : 'translateY('+(1-heading)*13+'px)'

  const mobile = portrait.matches
  const shiftX = mobile ? 22.5-10.85*Math.max(0,channelScreenHeight*16/9/stageWidth-1) : 22.5
  const shiftY = mobile ? 30-50*channelScreenHeight/h : 0
  const scale = 1-(mobile?.24:.45)*layoutProgress
  screenPane.style.transform = layoutProgress===0 ? 'none' :
    'translate3d('+shiftX*layoutProgress+'vw,'+shiftY*layoutProgress+'svh,0) scale('+scale+')'
  const edgeOpacity = still ? layoutProgress : ease(.055,.23,progress)
  screenPane.style.setProperty('--campaign-edge-opacity',edgeOpacity)
  screenPane.classList.toggle('framed',edgeOpacity>0)

  campaignSteps.forEach((step,i)=>{
    const amount = still ? layoutProgress : ease(.25+i*.052,.54+i*.066,progress)
    const offsetX = mobile ? 0 : (i<2 ? 1 : -1)*(1-amount)*5.8
    step.style.opacity = amount
    step.style.transform = still ? '' :
      'translate3d('+offsetX+'vw,'+(1-amount)*22+'px,0) scale('+(.965+.035*amount)+')'
  })
}
const traffic = find('#traffic'), efficiency = find('#efficiency')
let lastTraffic = '', lastEfficiency = ''
function updateResults(y,h) {
  const progress = (y-stops[5])/h
  const searchValue = reduced.matches ? 1 : ease(-.55,-.12,progress)
  const efficiencyValue = reduced.matches ? 1 : ease(-.47,-.04,progress)
  const trafficText = '+'+Math.round(320*searchValue)+'%'
  const efficiencyText = (3.5*efficiencyValue).toFixed(1)+'×'
  if (lastTraffic!==trafficText) traffic.textContent = lastTraffic = trafficText
  if (lastEfficiency!==efficiencyText) efficiency.textContent = lastEfficiency = efficiencyText
  traffic.classList.toggle('lit',searchValue===1)
  efficiency.classList.toggle('lit',efficiencyValue===1)
}
// Campaign cards fly in from both sides and below; all have landed by the time the section does.
function flyCards(a){
 workGrids.forEach(grid=>[...grid.children].forEach((card,i)=>{
   const f=reduced.matches?1:ease(.34+.04*i,.68+.04*i,a)
   const side=i%4<2?-1:1
   card.style.opacity=f
   card.style.transform=f===1?'':'perspective(1000px) translate3d('+side*(1-f)*60+'%,'+(1-f)*70+'%,0) rotateY('+side*(1-f)*-28+'deg) scale('+(.82+.18*f)+')'
 }))
}
function updateSections(y){
 syncLight(y)
 const h=stageHeight
 updateChannels(y,h)
 updateResults(y,h)
 if(y<=stops[4]-h||y>=stops[5])stopHover()
 flyCards((y-stops[4]+h)/h)

 const filmOn=!reduced.matches&&!document.hidden&&y>stops[6]-h*.6&&y<stops[7]-h*.2
 if(!filmOn)serviceFilm.pause()
 else if(serviceFilm.paused)serviceFilm.play().catch(()=>{})
 chapter=stops.findLastIndex((pos,i)=>pos<=y+Math.min((pos-(stops[i-1]||0))*.47,(i===1||i===2||i===3?h*.65:h*.48)))
 chapter=Math.max(0,chapter)
 if(chapter===2&&y>=stops[2]+(stops[3]-stops[2])*.38)chapter=3
 if(chapter===7&&y>=endingTop-.4*h)chapter=8
 find('#count').textContent=String(chapter+1).padStart(2,'0')
 find('footer').style.setProperty('--done',((chapter+1)*100/stops.length)+'%')
 endScene(y,h)
 direct(y,h)
}
window.addEventListener('resize',layout)
document.addEventListener('visibilitychange',()=>{stopHover();sample()})


// Render light along the lamp's plume in source-frame coordinates. The film stays untouched.
const light=document.getElementById('lampLight'),lightCtx=light.getContext('2d')
let lightFrame=0,lastLight=0
const curve=[
 [391,229,322,172,321,102,443,132],
 [443,132,522,145,610,202,684,183],
 [684,183,784,165,937,82,835,59],
 [835,59,730,32,675,114,579,82]
]
function ribbonPoint(u){
 const [x,y,a,b,c,d,e,f]=curve[Math.floor(u)]
 const s=u%1,r=1-s
 return [x*r**3+3*a*r*r*s+3*c*r*s*s+e*s**3,y*r**3+3*b*r*r*s+3*d*r*s*s+f*s**3]
}
function sizeLight(){
 const w=screenPane.clientWidth,h=screenPane.clientHeight
 const ratio=Math.min(window.devicePixelRatio||1,1600/w,1000/h)
 light.width=Math.round(w*ratio);light.height=Math.round(h*ratio)
}
function drawLight(ms){
 lightFrame=0
 if(document.hidden||reduced.matches||playhead>stops[3]||player.open)return
 lightFrame=requestAnimationFrame(drawLight)
 if(ms-lastLight<32)return
 lastLight=ms
 const t=ms*.001,ctx=lightCtx,w=light.width,h=light.height
 ctx.setTransform(1,0,0,1,0,0)
 ctx.clearRect(0,0,w,h)
 const scale=Math.max(w/960,h/540)
 const focal=(parseFloat(stage.style.getPropertyValue('--focal'))||0)/100
 ctx.setTransform(scale,0,0,scale,(w-960*scale)*focal,(h-540*scale)*.36)
 ctx.globalCompositeOperation='lighter'
 const movieTime=movie.currentTime||0
 const smokeWeight=1-ease(.86,2.1,movieTime)
 const endWeight=ease(14.9,15.95,movieTime)
 function glow(x,y,r,alpha,color){
   const fill=ctx.createRadialGradient(x,y,0,x,y,r)
   fill.addColorStop(0,'#d0f6ff');fill.addColorStop(.2,color);fill.addColorStop(1,'#0143b000')
   ctx.globalAlpha=alpha;ctx.fillStyle=fill;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 if(smokeWeight>.005){
   ctx.save()
   const shift=1-clamp(movieTime/introLimit)
   ctx.translate(-3*shift,3*shift)
   ctx.translate(390,228);ctx.scale(1-.031*shift,1-.031*shift);ctx.translate(-390,-228)
   glow(391,228,25,smokeWeight*(.36+.14*Math.sin(t*3)),'#258bff')
   for(let i=0;i<65;i++){
     const u=4*((i*.618+t*(.082+.022*Math.sin(i)))%1)
     const [x,y]=ribbonPoint(u)
     const fade=Math.sin(u*.785)*smokeWeight
     const spread=Math.sin(i*4.36+t*1.25)*Math.min(u*32,29)
     glow(x+spread*.39,y+spread,1.7+i%4,fade*(.38+.27*Math.sin(i*2+t*2.5)),'#38aaff')
   }
   for(let i=0;i<4;i++){
     const u=(t*.48+i)%4
     const [x,y]=ribbonPoint(u)
     glow(x,y,42,.27*Math.sin(u*.785)*smokeWeight,'#1374fa')
   }
   ctx.restore()
 }
 for(let i=0;i<94;i++){
   const x=(i*593.71+t*3.5)%960
   const y=(540+(i*227.89)%540-(t*(3+i%7))%540)%540
   const alpha=.5+.48*Math.sin(i*31+t*.8)
   ctx.globalAlpha=(.05+.37*alpha)*(Math.min(1,Math.min(y,540-y)/60))
   ctx.fillStyle=i%3?'#78c7ff':'#d7faff'
   const r=.65+i%3*.42
   ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()
 }
 if(endWeight>0)glow(302,141,32,endWeight*(.18+.14*Math.sin(t*2)),'#ffbc71')
}
function syncLight(y){
 if(!lightCtx)return
 const on=!document.hidden&&!player.open&&!reduced.matches&&!introStart&&journey.classList.contains('ready')&&y<stops[3]
 if(!on){
    cancelAnimationFrame(lightFrame);lightFrame=0
    light.hidden=true
 }else if(!lightFrame){
    light.hidden=false
    lightFrame=requestAnimationFrame(drawLight)
 }
}

const destinations={'#home':0,'#discovery':1,'#creative':2,'#performance':3,'#work':4,'#results':5,'#services':6,'#clients':7,'#scan':8,'#contact':8}
function openChapter(key,instant=false){
 if(key==='#company')go(ending.offsetTop+company.offsetTop,instant)
 else if(Object.hasOwn(destinations,key))go(stops[destinations[key]],instant)
}
all('a[href^="#"]').forEach(link=>link.addEventListener('click',e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 setMenu(false)
 link.blur()
 openChapter(link.hash,true)
}))
layout()
setFilmArt()
loadMovie()
// The logo stays until the opening still is decoded (at least ~1s), never waiting for the film.
if (document.documentElement.classList.contains('noIntro')) logoIntro.remove()
else {
  const wait = ms => new Promise(r => setTimeout(r, Math.max(0, ms)))
  Promise.race([Promise.all([firstPoster.decode().catch(()=>{}), wait(1800 - performance.now())]), wait(3400)]).then(()=>{
    logoIntro.classList.add('done')
    setTimeout(()=>logoIntro.remove(), 950)
  })
}
addEventListener('hashchange',()=>openChapter(location.hash))
if(location.hash&&location.hash!=='#home')addEventListener('load',()=>requestAnimationFrame(()=>openChapter(location.hash,true)),{once:true})
