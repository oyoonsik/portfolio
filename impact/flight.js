(function(){'use strict';
// Revolved components, engraved jacket, lathed grooves and a recessed end cap.
function projectile(canvas) {
  const T = window.THREE;
  const gl = T && (canvas.getContext('webgl2',{alpha:true,antialias:true}) || canvas.getContext('webgl',{alpha:true,antialias:true}));
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(36,1,.01,45);
  const body = new T.Group();
  scene.add(body);
  camera.position.z=14;

  const label=document.createElement('canvas');
  label.width=1024;label.height=256;
  const ink=label.getContext('2d');
  ink.fillStyle='white';
  ink.font='italic 900 174px Arial, sans-serif';
  ink.fillText('OYS',32,190);
  ink.font='bold 70px monospace';
  ink.fillText('— 010',450,124);
  ink.fillRect(454,157,302,12);
  for(let i=0;i<3;i++){
    const x=800+i*67;
    ink.beginPath();ink.moveTo(x,185);ink.lineTo(x+38,74);ink.lineTo(x+85,74);ink.lineTo(x+47,185);ink.fill();
  }
  const stamp=new T.CanvasTexture(label);
  const uniforms={mark:{value:stamp},axis:{value:new T.Vector2()},clock:{value:0}};
  const vertexShader=`
    varying vec3 N, P, V;
    void main(){
      P=position;
      vec4 v=modelViewMatrix*vec4(position,1.);
      N=normalMatrix*normal;
      V=-v.xyz;
      gl_Position=projectionMatrix*v;
    }`;
  const fragmentShader=`
    uniform sampler2D mark;
    uniform float kind,clock;
    uniform vec2 axis;
    varying vec3 N, P, V;
    float noise(vec2 p){
      vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float softbox(float d,float w){
      float a=d/w;return 1./(1.+a*a);
    }
    void main(){
      vec3 n=normalize(N), v=normalize(V);
      vec3 r=reflect(-v,n);
      vec2 up=vec2(-axis.y,axis.x);
      float h=dot(n.xy,up);
      float x=dot(n.xy,axis);
      float y=P.y;
      float t=atan(P.x,P.z);
      float scratch=noise(vec2(floor(y*520.),floor(t*8.)));
      float grain=noise(floor(vec2(t*470.,y*620.)));
      float variation=grain*.064+scratch*.052-.058;
      float u=h+.028*sin(y*1.52+clock*.4)+variation*.17+.055*x;
      float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
      float f=dot(r.xy,axis);
      float smoothLight=.037+.39*softbox(u-.49,.27)+.21*softbox(u+.75,.15);
      float reflection=1.18*softbox(u-.54,.106)+.26*softbox(u-.28,.029)
                       +.61*softbox(u+.61,.043)+.46*softbox(u+.73,.09);
      float narrow=softbox(u-.49,.035)+.8*softbox(u+.62,.014);
      float rim=.92*softbox(u-.95,.042)+.96*softbox(u+.973,.018);
      float bevel=abs(x);
      float highlights=pow(abs(sin(f*9.8+.4)),6.)*smoothstep(.05,.8,bevel);
      vec3 base=vec3(.78,.81,.86), light=vec3(.97,.99,1.);
      if(kind==1.){base=vec3(.99,.52,.18);light=vec3(1.,.76,.39);}
      if(kind==2.){base=vec3(.29,.3,.32);light=vec3(.38,.4,.41);}
      if(kind==3.){base=vec3(.82,.67,.36);light=vec3(1.,.91,.62);}
      if(kind==4.){base=vec3(.045,.04,.034);light=base;}
      vec3 color=base*(smoothLight+variation*1.4)+light*(reflection*.79+rim+.20*edge);
      color+=vec3(1.,.98,.87)*(narrow*.45+highlights*.9);
      color+=vec3(.55,.58,.05)*softbox(u+.87,.025);
      color+=vec3(.43,.46,.014)*softbox(y+1.84,.054);
      if(kind==5.)color=vec3(.93,1.,.018)*(.86+.28*h)+narrow*.33;
      if(kind==0.){
        vec2 uv=vec2((y+1.62)/1.40,.5-t*1.6);
        float printMask=texture2D(mark,uv).a;
        if(uv.y>0. && uv.y<1. && uv.x>0. && uv.x<1.) color=mix(color,vec3(.87,.86,.8)-color*.55,printMask*.88);
      }
      if(kind==6.){
        float radius=length(P.xz);
        float a=atan(P.x,P.z);
        float ring=sin(400.*radius)*.04;
        color=vec3(.83,.68,.39)*(.46+.27*sin(a*2.)+.22*sin(a*4.)+ring+variation);
        if(radius<.325)color*=.35;
        if(radius<.29)color=vec3(.75,.77,.78)*(.5+.3*cos(a*2.)+ring+variation);
        if(radius>.4 && radius<.48 && sin(a*24.)>.72)color*=.25;
      }
      gl_FragColor=vec4(color,1.);
    }`;
  function lathe(kind,profile) {
    const geometry=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),128);
    const material=new T.ShaderMaterial({uniforms:{...uniforms,kind:{value:kind}},vertexShader,fragmentShader});
    body.add(new T.Mesh(geometry,material));
  }
  lathe(6,[[-2.607,0],[-2.607,.281],[-2.59,.305],[-2.59,.36],[-2.63,.385],[-2.63,.557]]);
  lathe(3,[[-2.63,.557],[-2.616,.582],[-2.59,.606],[-2.57,.61],[-2.47,.61],[-2.45,.594],[-2.435,.51],[-2.43,.45]]);
  lathe(4,[[-2.435,.53],[-2.31,.53],[-2.27,.548]]);
  lathe(2,[[-2.345,.535],[-2.238,.608],[-2.222,.61],[-2.14,.61],[-2.13,.596],[-2.116,.61],[-2.02,.61],[-2,.59],[-1.985,.61],[-1.91,.61],[-1.9,.58]]);
  lathe(5,[[-1.91,.599],[-1.901,.608],[-1.817,.608],[-1.808,.593]]);
  lathe(0,[[-1.812,.594],[-1.79,.61],[-1.746,.61],[-1.74,.603],[-1.72,.61],[-.05,.594],[.02,.585],[.27,.497],[.31,.493],[.325,.47]]);
  lathe(4,[[.31,.483],[.335,.49]]);
  lathe(3,[[.331,.491],[.35,.498],[.455,.494],[.465,.469],[.478,.491],[.56,.49],[.57,.471],[.58,.489],[.616,.489],[.636,.478]]);
  const nose=[[.624,.47],[.64,.48],[.72,.48]];
  for(let i=1;i<=54;i++){const q=i/54;nose.push([.72+1.94*q,.48*(1-Math.pow(q,1.94))+.034*q]);}
  nose.push([2.68,.02],[2.685,0]);
  lathe(1,nose);
  return {
    resize(w,h) {
      renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2400000/(w*h))));
      renderer.setSize(w,h,false);
    },
    draw({w,h,cx,cy,length,angle,tilt,spin,time}) {
      camera.setViewOffset(w,h,w/2-cx,h/2-cy,w,h);
      body.scale.setScalar(length/h*(28*Math.tan(Math.PI/10))/5.32);
      body.rotation.set(-tilt,spin,angle-Math.PI/2,'ZXY');
      uniforms.axis.value.set(Math.cos(angle),Math.sin(angle));
      uniforms.clock.value=time;
      renderer.render(scene,camera);
    }
  };
}
// Cache the turbulent smoke, then composite the light streaks and moving dust.
function smoke(width,height,random) {
  const tile=document.createElement('canvas');
  const w=tile.width=Math.round(width),h=tile.height=Math.round(height);
  const c=tile.getContext('2d');
  const pixels=c.createImageData(w,h);
  const values=Float32Array.from({length:65536},()=>random()-.5);
  function field(x,y) {
    const a=Math.floor(x),b=Math.floor(y);
    const i=(a+b*277)&65535;
    const dx=x-a,dy=y-b;
    const u=dx*dx*(3-2*dx),v=dy*dy*(3-2*dy);
    return (values[i]*(1-u)+values[(i+1)&65535]*u)*(1-v)
      +(values[(i+277)&65535]*(1-u)+values[(i+278)&65535]*u)*v;
  }
  for (let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=5*x/w,v=4*y/h;
    const a=field(u,v),b=field(u+9,v);
    let f=0,amp=.72;
    for(let k=1;k<=64;k*=2){
      f+=amp*field((u+a*.52)*k,(v+b*.52)*k);amp*=.59;
    }
    const i=4*(y*w+x);
    pixels.data[i]=212; pixels.data[i+1]=213; pixels.data[i+2]=219;
    pixels.data[i+3]=Math.max(0,(f+.23)*91+random()*9-5);
  }
  c.putImageData(pixels,0,0);
  c.globalCompositeOperation='destination-in';
  const mask=c.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,h*.5);
  mask.addColorStop(0,'#fff');mask.addColorStop(1,'#fff0');
  c.fillStyle=mask;c.fillRect(0,0,w,h);
  return tile;
}
function atmosphere(canvas) {
  let seed=7383;
  const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647);
  const mist=smoke(660,660,rnd);
  const sparks=Array.from({length:550},()=>[rnd(),rnd(),rnd(),rnd()]);
  const c=canvas.getContext('2d');
  const pictures=['design-studio','kwangdong','genie-reel','yahoman-reel','ssog','web3','genie','web2','web0'].map(name=>{
    const img=new Image();
    img.src='assets/preview/'+name+'-1280.webp';
    return img;
  });
  const fallback=new Image();
  function glow(x,y,rx,ry,color,power=1) {
    c.save();c.translate(x,y);c.scale(rx,ry);c.globalAlpha*=power;
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function line(x,y,x2,y2,color,size) {
    c.lineWidth=size;c.strokeStyle=color;
    c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();
  }
  function drift({w,h,cx,cy,length:L,angle,tilt,time,close}) {
    c.save();c.translate(cx,cy);c.rotate(-angle);
    const s=L*Math.cos(tilt);
    c.globalAlpha=1-close;
    c.drawImage(mist,-L*.8,-L*.64,L*1.58,L*1.22);
    c.globalCompositeOperation='lighter';
    glow(-s*.53,0,.35*L,.18*L,'#cd9419',.38);
    glow(.17*L,-.1*L,.43*L,.23*L,'#f7e1c6',.12);
    for(const [a,b,d,e] of sparks){
      const q=Math.pow(d,3);
      const x=((a-time*(e*.012+.004)+100)%1-.57)*1.48*L;
      const y=(b-.5)*L*(e>.55?.5:1.24);
      const bright=e>.35;
      c.globalAlpha=(1-close)*(.15+q*.79)*Math.min(1,Math.max(0,(.77-Math.abs(x/L)) * 7));
      const color=bright?(q>.62?'#fffaaa':'#ffd53e'):'#dadada';
      const size=.45+q*1.6;
      line(x,y,x+(.001+q*(bright?.018:.004))*L,y,color,size);
      if(q>.85)glow(x,y,10,4,color,.35);
    }
    c.globalAlpha=1-close;
    for(let i=0;i<34;i++){
      const [a,b,d,e]=sparks[i];
      const y=(b-.5)*L*.205;
      const start=(-.4-a*.46)*L;
      const end=-s*.38;
      const g=c.createLinearGradient(start,0,end,0);
      g.addColorStop(0,'#ffd60000');g.addColorStop(.65,e>.32?'#ffbe0070':'#ffffff50');g.addColorStop(1,'#fffbd9');
      line(start,y*1.3,end,y,g,d*1.85+.2);
    }
    glow(-s*.45,-L*.06,.33*L,.014*L,'#ffd91d',.65);
    glow(-s*.47,.045*L,.25*L,.009*L,'#ffe41d',.91);
    c.restore();
  }
  function tunnel({w,h,progress:p,time,close}) {
    c.save();c.translate(w/2,h/2);
    const R=Math.hypot(w,h)*.54;
    const d=Math.min(w,h);
    c.globalAlpha=close;c.fillStyle='#050608';c.fillRect(-w/2,-h/2,w,h);
    glow(0,0,R,R*.76,'#393a3f',.62);
    glow(0,0,d*.22,d*.22,'#ddd257',.21);
    glow(0,0,d*.048,d*.048,'#ffff97',.57);
    line(-d*.082,0,d*.082,0,'#eaff00aa',1);
    line(0,-d*.082,0,d*.082,'#eaff00aa',1);
    c.beginPath();c.arc(0,0,d*.046,0,2*Math.PI);c.stroke();
    c.rotate(Math.sin(p*9)*.145);
    for(const [a,b,k,j] of sparks){
      const z=(b+p*4.3+time*.025)%1;
      const r=R*.036/(1.02-z);
      const x=Math.sin(a*6.283)*r,y=Math.cos(a*6.283)*r;
      c.globalAlpha=close*z*z*(.2+k*.54);
      line(x,y,x*(1+z*j),y*(1+z*j),k>.72?'#eaff00':'#bfc4cc',.4+k*1.65);
    }
    for(let i=pictures.length-1;i>=0;i--){
      const img=pictures[i];
      const depth=.255+i*.602/(pictures.length-1)-p;
      if(depth<=-.03||!img.naturalWidth)continue;
      const z=.16/(depth+.078);
      const size=d*(w<h?.46:.38)*z;
      const side=i%2===0?-1:1;
      const y=size*(Math.sin(i*7.52+.68)*.82)*(w<h?1.8:1);
      const x=side*z*w*.323;
      if(Math.abs(x)>w*.62+size)continue;
      c.save();c.translate(x,y);c.rotate(side*.1);
      c.transform(1,side*y/size*.32,0,1,0,0);
      c.globalAlpha=close*Math.min(.94,z*.88)*(1-smooth(.80,.895,p));
      c.drawImage(img,-size/2,-size*.33,size,size*.66);
      c.strokeStyle='#fff9';c.lineWidth=.8;c.strokeRect(-size/2,-size*.33,size,size*.66);
      c.restore();
    }
    c.restore();
  }
  const shatter=window.createImpactGlass(1447);
  const plate=document.createElement('canvas');
  plate.width=plate.height=448;
  const surface=plate.getContext('2d');
  function fracture({w,h,progress}){
    const side=Math.min(canvas.width,canvas.height);
    surface.drawImage(canvas,(canvas.width-side)/2,(canvas.height-side)/2,side,side,0,0,448,448);
    shatter(c,{w,h,time:clip((progress-.803)/.16),texture:plate});
  }
  return {
    resize(w,h){
      const density=Math.min(devicePixelRatio,1.6,Math.sqrt(1900000/(w*h)));
      canvas.width=w*density;canvas.height=h*density;
      c.setTransform(density,0,0,density,0,0);
    },
    usePoster(){fallback.onload=()=>window.dispatchEvent(new Event('resize'));fallback.src='impact/projectile.webp';},
    draw(state) {
      const {w,h,close,progress,cx,cy,angle,length}=state;
      c.clearRect(0,0,w,h);
      if(close<1)drift(state);
      if(close>0)tunnel(state);
      if(progress>.803)fracture(state);
      if(fallback.naturalWidth){
        c.save();c.translate(cx,cy);c.rotate(-angle);
        c.drawImage(fallback,-length*.56,-length*.16,length*1.12,length*.32);c.restore();
      }
    }
  };
}
// The launch only moves through the first beat. Native scroll owns the rest.
const clip=x=>Math.min(1,Math.max(0,x));
function smooth(a,b,x){const f=clip((x-a)/(b-a));return f*f*(3-2*f)}
const mix=(a,b,x)=>a+(b-a)*x;

function setupFlight(){
  const get=s=>document.querySelector(s);
  const stage=get('.stage'),intro=get('#intro'),main=get('main'),headline=get('.headline');
  const pointer=get('#tracker'),coords=get('#coords'),reticle=get('.reticle'),flash=get('.flash');
  const guide=get('.flight-info'),next=get('.continue'),steps=document.querySelectorAll('.steps span');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const sky=atmosphere(get('#atmosphere'));
  let model;
  try{model=projectile(get('#model'))}catch(e){console.warn('Using artwork fallback',e)}
  function fallback(){
    model=null;get('#model').style.display='none';
    sky.usePoster();
  }
  if(!model)fallback();
  get('#model').addEventListener('webglcontextlost',fallback);
  // Reuse the introductory scene's model and the glass geometry for each selection.
  window.impactScene={
    drawProjectile(context,state) {
      if(!model)return false;
      model.draw(state);
      context.drawImage(get('#model'),0,0,state.w,state.h);
      return true;
    }
  };
  let renderedP=-1,w,h,portrait,range,last=-1,renderTime=-1,raf,launch,prev=0,shotAt=-1000;
  let tx=0,ty=0,dx=0,dy=0,hitX=0,hitY=0;
  function resize(){
    w=stage.offsetWidth;h=stage.offsetHeight;
    range=intro.offsetHeight-h;
    get('#shoot span').textContent=matchMedia('(pointer:coarse)').matches?'Tap to shoot':'Click to shoot';
    portrait=h>=w;
    sky.resize(w,h);model?.resize(w,h);
    renderTime=-1;prev=-1;update();
  }
  function aim(x,y){
    coords.textContent='X  '+String(Math.round(x)).padStart(4,'0')+'   /   Y  '+String(Math.round(y)).padStart(4,'0');
    pointer.style.transform='translate3d('+x+'px,'+y+'px,0)';
    tx=x/w-.5;ty=y/h-.5;
  }
  stage.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return;
    pointer.classList.toggle('aiming',!e.target.closest('button,a'));
    aim(e.clientX,e.clientY);
  });
  stage.addEventListener('pointerleave',()=>{tx=ty=0;pointer.classList.remove('aiming')});
  stage.addEventListener('click',e=>{
    if(e.target.closest('a,.continue')||launch||(!reduced.matches&&scrollY>range*.095))return;
    if(reduced.matches){get('#work').focus();get('#work').scrollIntoView();return}
    const fromButton=e.target.closest('#shoot');
    hitX=fromButton?0:e.clientX/w-.5;hitY=fromButton?0:e.clientY/h-.5;
    const pulse=document.createElement('span');
    pulse.className='hit-marker';pulse.setAttribute('aria-hidden','true');
    pulse.style.left=(.5+hitX)*w+'px';pulse.style.top=(.5+hitY)*h+'px';
    stage.append(pulse);
    pulse.animate([
      {opacity:0,transform:'scale(1.8) rotate(0deg)'},
      {opacity:1,transform:'scale(.62) rotate(45deg)',offset:.27},
      {opacity:.92,transform:'scale(.68) rotate(45deg)',offset:.54},
      {opacity:0,transform:'scale(3.5) rotate(62deg)'}
    ],{duration:530,easing:'ease-out'}).onfinish=()=>pulse.remove();
    flash.style.setProperty('--fx',(hitX+.5)*100+'%');flash.style.setProperty('--fy',(hitY+.5)*100+'%');
    shotAt=performance.now();launch={start:shotAt,y:scrollY};
    window.impactFX?.('fire');update();
  });
  get('#replay').addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    headline.inert=false;
    requestAnimationFrame(()=>get('#shoot').focus({preventScroll:true}));
  });
  main.addEventListener('focusin',e=>{
    if(!reduced.matches&&scrollY<range*.90&&e.target.matches(':focus-visible')&&e.target.closest('#work'))get('#work').scrollIntoView();
  });
  next.addEventListener('click',()=>{location.hash='work';get('#work').focus();get('#work').scrollIntoView()});
  function cancel(){launch=null}
  window.addEventListener('hashchange',()=>{if(location.hash!=='#intro')cancel()});
  for(const type of ['wheel','touchstart','keydown'])window.addEventListener(type,cancel,{passive:true});
  document.addEventListener('click',e=>{if(e.target.closest('a,.continue'))cancel()},true);
  function update(){
    if(!raf&&!document.hidden)raf=requestAnimationFrame(draw);
  }
  function draw(now){
    raf=0;
    if(launch){
      const q=clip((now-launch.start-80)/1350);
      scrollTo(0,mix(launch.y,range*.318,1-Math.pow(1-q,2.45)));
      if(q===1)launch=null;
    }
    const y=Math.max(0,scrollY);
    const p=range>0?clip(y/range):0;
    const active=y<range+h;
    if(y!==last){
      last=y;
      document.body.classList.toggle('reading',(p>=.95||reduced.matches&&y>h-.5));
      document.body.style.setProperty('--meter',y/Math.max(1,document.documentElement.scrollHeight-innerHeight));
    }
    const t=reduced.matches?0:now/1000;
    const reveal=smooth(.847,.95,p),close=smooth(.065,.285,p);
    if(p!==prev){
      const fade=1-smooth(.005,.119,p),flying=p>.092;
      stage.classList.toggle('in-flight',flying);
      const keyboardLaunch=flying&&document.activeElement===get('#shoot')&&get('#shoot').matches(':focus-visible');
      if(headline.inert!==flying)headline.inert=flying;
      next.tabIndex=flying?0:-1;
      if(keyboardLaunch)next.focus({preventScroll:true});
      headline.style.opacity=fade;
      headline.style.transform='translate3d('+(-12*(1-fade))+'vw,0,0) scale('+(1+.09*(1-fade))+')';
      reticle.style.opacity=1-close;
      guide.style.opacity=close*(1-smooth(.76,.87,p));
      const step=p<.085?0:p<.805?1:2;
      steps.forEach((s,i)=>s.classList.toggle('active',i===step));
      const offset=Math.max(0,range-y);
      main.style.clipPath=p>=.95||reduced.matches?'none':reveal===0?'inset(100% 0 0)':
        'circle('+(reveal*Math.hypot(w,h)*.59)+'px at 50% '+(h*.9-offset)+'px)';
      if(prev>=0&&prev<.835&&p>=.835&&p<1)window.impactFX?.('break');
      prev=p;
    }
    if(!active||p>=.95||(reduced.matches&&renderTime!==-1))return;
    if(renderTime!==-1&&now-renderTime<23&&!launch&&Math.abs(p-renderedP)<.0001&&!reduced.matches){update();return}
    renderTime=now;renderedP=p;
    dx+=((reduced.matches?0:tx)-dx)*.12;dy+=((reduced.matches?0:ty)-dy)*.12;
    const bank=smooth(.03,.33,p);
    const end=smooth(.62,.85,p);
    const weight=bank*(1-end);
    const follow=Math.sin((p-.29)*13);
    const travel=1-smooth(.788,.846,p);
    const kick=Math.max(0,1-(now-shotAt)/350);
    const x0=portrait?.52:.716, y0=portrait?.61:.49;
    const base=portrait?Math.min(w*.92,h*.437):Math.min(w*.521,h*.968);
    const length=mix(base,Math.min(w*.708,h*.584),bank)*(1+.16*Math.sin(bank*3.14159))*(1-end*.48)*travel;
    const angle=mix((portrait?.374:.503)-dy*.115+Math.sin(t*.54)*.019,.69+follow*.59,bank);
    const tilt=mix(.205+dx*.29+Math.sin(t*.73)*.04,.97+.138*Math.sin(p*18)+dx*.15,bank)*(1-end)+1.57*end;
    const tip=length*.45*Math.cos(tilt)*weight;
    const path=Math.sin(bank*Math.PI);
    const cx=w*(mix(x0+dx*.018,.5,bank)+weight*(follow*.028+dx*.05)+path*hitX*.25-kick*.018)-Math.cos(angle)*tip;
    const cy=h*(mix(y0+dy*.04,.5,bank)+weight*(dy*.04)+path*hitY*.25+kick*.02)+Math.sin(angle)*tip+(reduced.matches?0:Math.sin(t*1.2)*h*.005);
    const spin=Math.sin(t*.9)*.12+dy*.18+p*26;
    reticle.style.transform='translate(calc(-50% + '+(dx*w*.033)+'px),calc(-50% + '+(dy*h*.048)+'px)) rotate('+(-p*70)+'deg) scale('+(1+p*2.1)+')';
    flash.style.opacity=Math.max(.46*Math.pow(kick,4),.36*Math.max(0,1-Math.abs(p-.848)*38));
    const state={w,h,cx,cy,length,angle,tilt,spin,time:t,progress:p,close};
    sky.draw(state);
    model?.draw(state);
    if(!p&&model)window.aimHero?.(state);
    if(!reduced.matches&&p<.81)update();
  }
  window.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener('change',()=>{cancel();resize()});
  resize();
}
setupFlight();
})();
