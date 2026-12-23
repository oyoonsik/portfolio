const q=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s)),small=matchMedia('(max-aspect-ratio:9/10)'),less=matchMedia('(prefers-reduced-motion:reduce)');
const canvas=q("#studio"),play=q(".play");
let cur=0,scenePaint=null,dirty=true,pending=false,yaw=0,pitch=0,dragging=false,pointer=null,playing=false,previous=0,playhead=0;
const total=()=>Math.max(1,document.documentElement.scrollHeight-innerHeight),clamp=x=>Math.min(1,Math.max(0,x));
let journey=0;
function stopJourney(){cancelAnimationFrame(journey);journey=0}
function auto(value){
 stopJourney();
 playing=value;previous=0;playhead=scrollY*5/total();
 play.setAttribute('aria-pressed',String(value));play.querySelector('span').textContent=value?'일시 정지':'자동 재생';
 if(playing&&playhead>=4.99){playhead=0;scrollTo(0,0)}
 invalidate()
}
play.onclick=()=>auto(!playing);
function jump(n){
 auto(false);
 const from=scrollY/total(),to=n/5,distance=Math.abs(to-from)*5;
 if(less.matches||distance<.01){scrollTo(0,to*total());return}
 const duration=distance<=1.01 ? (n===1?1650:1350)*Math.sqrt(distance) : 1150;
 let start;
 function travel(now){
  start??=now;
  const t=clamp((now-start)/duration),u=(1-Math.cos(Math.PI*t))*.5;
  scrollTo(0,(from+(to-from)*u)*total());
  if(t<1)journey=requestAnimationFrame(travel);
  else journey=0;
 }
 journey=requestAnimationFrame(travel);
}
all('[data-n]').forEach(el=>el.onclick=()=>jump(+el.dataset.n));
q('.next').onclick=()=>jump((cur+1)%6);
for(let ev of ['wheel','touchstart','keydown'])addEventListener(ev,e=>{if(journey)stopJourney();if(playing&&e.target.closest?.('button')!==play)auto(false)},{passive:true});
addEventListener('keydown',e=>{if(q('#consultDialog').open)return;if(e.key==='ArrowRight')jump(Math.min(5,cur+1));if(e.key==='ArrowLeft')jump(Math.max(0,cur-1))});
document.addEventListener('visibilitychange',()=>{if(document.hidden)auto(false)});

const first=q('.plant').innerHTML;
all('.switch button').forEach((button,i)=>button.onclick=()=>{
 q('.plant').innerHTML=i?'<h2>국산 숙지황과<br><span class="gold">당귀</span></h2><p>숙지황분말과 당귀분말에<br>국산 아카시아벌꿀을 더했어요.</p>':first;
 q('.photo').classList.toggle('root',!!i);
 all('.switch button').forEach((el,j)=>el.setAttribute('aria-pressed',String(j===i)))
});

function set(s,op,t=''){let e=q(s);e.style.opacity=op;e.style.transform=t;e.style.visibility=op<.002?'hidden':'visible'}
canvas.onpointerdown=e=>{if(!scenePaint)return;auto(false);dragging=true;pointer={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(dragging){yaw=Math.max(-.58,Math.min(.58,(e.clientX-pointer.x)*.005));pitch=Math.max(-.25,Math.min(.25,(e.clientY-pointer.y)*.004));invalidate()}};
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>{dragging=false;invalidate()};
let lastPaint=-1;
function draw(){
 const m=small.matches,raw=clamp(scrollY/total())*5,p=less.matches&&!playing?Math.round(raw):raw;
 const f=(a,b)=>{const t=clamp((p-a)/(b-a));return t*t*(3-2*t)};
 cur=Math.round(raw);all('nav button').forEach((el,i)=>{el.classList.toggle('active',i===cur);if(i===cur)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')});
 q('.count strong').textContent='0'+(cur+1);q('.count b').style.transform='scaleX('+((1+raw)/6)+')';
 q('.next span').textContent=cur===5?'TOP':'SCROLL';q('.next svg').style.transform='rotate('+(cur===5?-45:135)+'deg)';
 const a=f(.01,.66),b=f(3.15,3.94),c=f(4.16,4.91);
 // Keep the lit window behind the box as it crosses the frame.
 const unbox=f(.02,.97), closeUp=f(1.04,1.99), detail=f(2.04,2.97);
 const side=unbox-closeUp;
 const plate=q('.room .plate'),reverse=q('.reverse');
 const zoom=1+.12*unbox+.15*closeUp-.07*detail;
 if(m){
  const shift=18*unbox+2*closeUp;
  reverse.style.visibility='hidden';
  plate.style.transform='translateY(-'+shift+'%) scale('+zoom+')';
  q('.room').style.setProperty('--lower',unbox);
 }else{
  plate.style.transform='scale('+zoom+')';
  set('.reverse',side,'scale('+(-1-.12*side)+','+(1+.12*side)+')');
 }
 plate.style.filter='blur('+(closeUp*3.6)+'px) brightness('+(1-.27*closeUp)+')';
 q('.room').style.visibility=b===1?'hidden':'visible';
 q('.floor').style.opacity=(1-b)*(1-f(1.05,1.39)+f(1.7,1.99));
 q('.intro').inert=p>.27;q('.ingredient').inert=Math.abs(4-p)>.38;
 set('.intro',1-f(.07,.37),'translateY('+(a*9)+'vh)');

 let angle=Math.atan(.46*innerHeight/innerWidth)*180/Math.PI;
 if(p>=3.1)set('.goldline',Math.min(1,Math.sin(Math.PI*b)*1.7),'translateY('+((75-150*b)*innerHeight/100)+'px) rotate('+(-angle)+'deg) scaleX(2.5)');
 else set('.goldline',0);
 const cut=125-150*b;
 set('.seed',b>0?1-c:0);q('.seed').style.clipPath='polygon(0 '+(cut+23)+'%,100% '+(cut-23)+'%,100% 100%,0 100%)';
 set('.photo',1,'scale('+(1.23-.23*b+.15*c)+')');set('.handBg',c);
 set('.hand',c,'translateY('+((1-c)*50)+'%) rotate('+((1-c)*9)+'deg)');
 for(let i=1;i<=5;i++){
  const selector=['','.pack','.sachet','.pills','.ingredient','.final'][i];
  const come=f(i-.48,i-.09),go=i===5?0:f(i+.09,i+.42);
  set(selector,come*(1-go),'translateY('+(-50+20*(1-come)-18*go)+'%)')
 }
 q('.final').inert=p<4.65;q('.cta').style.pointerEvents=p<4.65?'none':'auto';
 canvas.style.clipPath=b===0?'none':'polygon(0 0,100% 0,100% '+(cut-23)+'%,0 '+(cut+23)+'%)';
 canvas.style.visibility=b===1||!scenePaint?'hidden':'visible';
 if(scenePaint&&b<1){if(dirty||lastPaint!==p||dragging||yaw||pitch)scenePaint(p,m,yaw,pitch);lastPaint=p}
 else if(!scenePaint&&window.stills){
   const el=q('#still'),id=Math.min(3,Math.round(p));
   el.hidden=b===1;if(el.dataset.id!=id){el.src=window.stills[id];el.dataset.id=id}
   el.style.left=m?'50%':['70%','29%','72%','72%'][id];el.style.top=m?(id?'37%':'59%'):'49%';
   el.style.width=m?'86vw':id<2?'43vw':'31vw';el.style.height=m?(id?'43vh':'34vh'):id?'74vh':'62vh';el.style.opacity=1-b;
 }
 dirty=false
}
function invalidate(){if(!pending){pending=true;requestAnimationFrame(frame)}}
function frame(now){
 pending=false;
 if(playing){
  const t=previous?Math.min(100,now-previous):0;previous=now;
  const hold=Math.abs(playhead-Math.round(playhead))<.115;
  playhead=Math.min(5,playhead+t/(hold?6300:2360));scrollTo(0,playhead/5*total());
  if(playhead===5)auto(false)
 }
 if(!dragging&&(pitch||yaw)){pitch*=.82;yaw*=.82;if(Math.abs(yaw)+Math.abs(pitch)<.001){pitch=0;yaw=0;dirty=true}}
 draw();if(playing||(!dragging&&(pitch||yaw)))invalidate()
}
addEventListener('scroll',invalidate,{passive:true});addEventListener('resize',()=>{dirty=true;invalidate()});less.addEventListener('change',invalidate);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();scenePaint=null;invalidate()});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
async function init(){
try{
 scenePaint=await makeStudio(THREE,canvas,window.surfaces);q('#still').hidden=true;
 dirty=true;draw();document.body.dataset.ready="3d"
}catch(error){console.warn(error);scenePaint=null;draw();document.body.dataset.ready="still"}
}
init()

// Keep the viewer still while the visitor is editing a field.
const popup=q('#consultDialog'),consultForm=q('#consultForm'),notice=q('#consultError');
const phone=q('#consultPhone'),age=q('#consultAge'),fullName=q('#consultName'),consent=q('#consultConsent');
const privacyToggle=q('#privacyToggle'),privacyInfo=q('#privacyInfo'),checked=q('#consultChecked');
let beforePopup=null,progressAtOpen=0;
function privacy(open){
 privacyInfo.hidden=!open;
 privacyToggle.setAttribute('aria-expanded',String(open));
 privacyToggle.textContent=open?'접기':'내용 보기';
}
function clearError(){
 notice.textContent='';
 consultForm.querySelectorAll('[aria-invalid]').forEach(el=>{el.removeAttribute('aria-invalid');el.removeAttribute('aria-describedby')});
}
function dismiss(){popup.close()}
for(const btn of all('.consult,.cta'))btn.addEventListener('click',()=>{
 if(popup.open)return;
 auto(false);beforePopup=btn;progressAtOpen=scrollY/total();
 scrollTo({top:scrollY,behavior:'instant'});
 document.documentElement.classList.add('consult-open');
 popup.showModal();popup.scrollTop=0;
});
q('.form-close').onclick=dismiss;q('#consultChecked button').onclick=dismiss;
let outside=false;
popup.addEventListener('pointerdown',e=>{outside=e.target===popup});
popup.addEventListener('click',e=>{if(e.target===popup&&outside)dismiss();outside=false});
popup.addEventListener('close',()=>{
 document.documentElement.classList.remove('consult-open');
 consultForm.reset();clearError();privacy(false);checked.hidden=true;consultForm.hidden=false;
 q('#consultIntro').hidden=false;q('#consultTitle').textContent='상담 신청 데모';
 scrollTo({top:progressAtOpen*total(),behavior:'instant'});
 beforePopup?.focus({preventScroll:true});beforePopup=null;invalidate()
});
privacyToggle.onclick=()=>privacy(privacyInfo.hidden);
consultForm.addEventListener('input',clearError);
age.addEventListener('input',()=>{age.value=age.value.replace(/\D/g,'').slice(0,3)});
phone.addEventListener('blur',()=>{
 const raw=phone.value.replace(/[\s-]/g,'');
 if(/^01[016789]\d{7,8}$/.test(raw))phone.value=raw.replace(/^(\d{3})(\d{3,4})(\d{4})$/,'$1-$2-$3')
});
function errorAt(el,text){
 notice.textContent=text;el.setAttribute('aria-invalid','true');el.setAttribute('aria-describedby','consultError');el.focus();
}
// Local preview only. No network request or persistent storage.
consultForm.addEventListener('submit',e=>{
 e.preventDefault();clearError();
 if(!fullName.value.trim())return errorAt(fullName,'이름을 입력해 주세요.');
 if(!/^[1-9]\d{0,2}$/.test(age.value)||Number(age.value)>120)return errorAt(age,'나이를 숫자로 정확히 입력해 주세요.');
 const number=phone.value.replace(/[\s()-]/g,'');
 if(!/^(?:010\d{8}|01[16789]\d{7,8}|02\d{7,8}|0[3-6][1-5]\d{7,8}|070\d{8})$/.test(number))return errorAt(phone,'연락처를 지역번호나 휴대폰 번호 앞자리부터 확인해 주세요.');
 if(!consent.checked)return errorAt(consent,'개인정보 수집·이용 동의를 확인해 주세요.');
 consultForm.reset();consultForm.hidden=true;q('#consultIntro').hidden=true;
 q('#consultTitle').textContent='입력 확인';checked.hidden=false;checked.querySelector('p').focus();
});
