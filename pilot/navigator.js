/* OYS / Click Pilot. Original articulated model, shaders and flight controls. */
(()=>{
'use strict';
const host=document.querySelector('#pilot'),canvas=document.querySelector('#robot');
const T=window.THREE, still=()=>document.documentElement.classList.contains('motion-off');
const starPoint={x:0,y:0};
let castTime=-10;
function pilotModel(){
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(25,1,.1,35);camera.position.z=11.3;
const group=(p,x=0,y=0,z=0)=>{const o=new T.Group();p.add(o);o.position.set(x,y,z);return o};
const rig=group(scene),body=group(rig,0,-.43),head=group(rig,0,.55,.02);
const vertexShader=`
 varying vec3 n,p,v;
 varying vec2 tex;
 void main(){
  n=normalMatrix*normal;
  p=position;tex=uv;
  vec4 mv=modelViewMatrix*vec4(position,1.);
  v=-mv.xyz;
  gl_Position=projectionMatrix*mv;
 }`;
const fragmentShader=`
 varying vec3 n,p,v; varying vec2 tex;
 uniform vec3 paint;
 uniform float gloss,emissive,shade;
 float sq(float a){return a*a;}
 float box(float x,float a,float b,float blur){return smoothstep(a-blur,a+blur,x)*(1.-smoothstep(b-blur,b+blur,x));}
 vec3 lights(vec3 r){
  float h=r.y+.13*r.x+.06*sin(r.z*4.);
  float a=r.x-.21*r.y;
  vec3 c=vec3(.07,.105,.16)*(.5+.5*h);
  c+=vec3(.65,.82,1.)*box(h,.32,.81,.095)*box(a,-1.12,.23,.1);
  c+=vec3(.74,.88,1.)*box(h,.49,.62,.033)*box(a,-.88,.21,.04);
  c+=vec3(.65,.8,1.)*box(a,-.935,-.74,.048)*box(h,-.37,.8,.12);
  c+=vec3(.56,.9,1.)*box(a,.72,.84,.028)*box(h,.02,1.,.1);
  c+=vec3(1.,.59,.23)*box(h,-.81,-.58,.11)*box(a,.18,.98,.07);
  c+=vec3(.62,.84,1.)*box(h,-.43,-.383,.023)*box(a,-.93,-.45,.03);
  c+=vec3(.27,.44,.8)*smoothstep(.12,.98,-r.z);
  return c;
 }
 void main(){
  vec3 N=normalize(n),V=normalize(v);
  vec3 R=reflect(-V,N),S=lights(R);
  float f=pow(1.-max(0.,dot(N,V)),2.3);
  float key=clamp(dot(N,normalize(vec3(-.55,1.,.87)))*.66+.45,.0,1.);
  float right=pow(max(0.,dot(N,normalize(vec3(.8,.46,-.56)))),2.);
  float soft=pow(max(0.,dot(R,normalize(vec3(-.65,.95,.45)))),19.);
  vec3 illum=mix(vec3(.21,.28,.4),vec3(1.,1.,1.01),key);
  illum+=vec3(.38,.55,.77)*right+vec3(.29,.18,.11)*max(0.,N.x*.45-N.y*.75);
  vec3 c=paint*illum*shade*.94;
  c+=gloss*S*(.3+.58*f)+soft*vec3(.36,.4,.41)*gloss;
  c+=vec3(.33,.62,1.)*f*(.54-.42*N.y)+vec3(.16,.18,.25)*right;
  c=mix(c,paint,emissive);
  gl_FragColor=vec4(c,1.);
 }`;
function coat(hex,gloss=.32,shade=1,emissive=0){
 const c=new T.Color(hex).convertLinearToSRGB();
 return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{paint:{value:c},gloss:{value:gloss},shade:{value:shade},emissive:{value:emissive}}})
}
const porcelain=coat(0xf6f8fd,.26), snow=coat(0xffffff,.32),ice=coat(0xadb9ce,.51),silver=coat(0x717682,1.24),rubber=coat(0x1d2330,.105),graphite=coat(0x151823,.38),dark=coat(0x080c14,.13),tangerine=coat(0xff550a,.41),ember=coat(0xff3b02,.82),bulb=coat(0xff9140,.88,1.12,.4),led=coat(0x72f9ff,.48,1,.78);
function mesh(parent,geo,material,x=0,y=0,z=0){
 const item=new T.Mesh(geo,material);parent.add(item);item.position.set(x,y,z);return item
}
const sphere=new T.SphereGeometry(1,42,30);
function oval(parent,m,x,y,z,a,b=a,c=a){
 const o=mesh(parent,sphere,m,x,y,z);o.scale.set(a,b,c);return o
}
function disc(parent,m,x,y,z,r,h,axis='y',r2=r){
 const o=mesh(parent,new T.CylinderGeometry(r,r2,h,48),m,x,y,z);
 if(axis==='x')o.rotation.z=Math.PI/2;
 if(axis==='z')o.rotation.x=Math.PI/2;
 return o
}
function rounded(parent,m,x,y,z,w,h,d,r){
 const geo=new T.BoxGeometry(w,h,d,10,10,10),pos=geo.attributes.position,norm=geo.attributes.normal;
 const a=new T.Vector3(),b=a.clone(),bounds=new T.Vector3(w/2-r,h/2-r,d/2-r),lo=bounds.clone().negate();
 for(let i=0;i<pos.count;i++){
  a.fromBufferAttribute(pos,i);b.copy(a).clamp(lo,bounds);a.sub(b).normalize();
  norm.setXYZ(i,a.x,a.y,a.z);b.addScaledVector(a,r);pos.setXYZ(i,b.x,b.y,b.z)
 }
 return mesh(parent,geo,m,x,y,z)
}
function wire(parent,m,pts,r){
 return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),22,r,10,false),m)
}
function ring(parent,m,x,y,z,r,t,axis='z'){
 const a=mesh(parent,new T.TorusGeometry(r,t,14,52),m,x,y,z);
 if(axis==='x')a.rotation.y=Math.PI/2;
 if(axis==='y')a.rotation.x=Math.PI/2;
 return a
}
// Rounded flight helmet with a continuous optically curved visor.
function squircle(m,x,y,z,rx,ry,rz,pow){
 const geo=new T.SphereGeometry(1,88,56);const position=geo.attributes.position,normal=geo.attributes.normal;
 const p=(v,k)=>Math.sign(v)*Math.pow(Math.abs(v),k),u=new T.Vector3();
 for(let i=0;i<position.count;i++){
   let {x:a,y:b,z:c}=u.fromBufferAttribute(position,i);
   position.setXYZ(i,rx*p(a,pow),ry*p(b,pow),rz*p(c,pow));
   u.set(p(a,2-pow)/rx,p(b,2-pow)/ry,p(c,2-pow)/rz).normalize();
   normal.setXYZ(i,u.x,u.y,u.z)
 }
 return mesh(head,geo,m,x,y,z)
}
const gaze={value:new T.Vector2()},blink={value:1},joy={value:0};
const visor=new T.ShaderMaterial({vertexShader,uniforms:{gaze,blink,joy},fragmentShader:fragmentShader.split(' void main()')[0]+`
 uniform vec2 gaze;
 uniform float blink,joy;
 void main(){
  vec3 N=normalize(n),V=normalize(v),R=reflect(-V,N);
  float f=pow(1.-max(0.,dot(N,V)),2.);
  vec3 c=vec3(.012,.025,.059)+vec3(.023,.068,.13)*smoothstep(-.26,.53,p.y);
  c+=lights(R)*(.104+.5*f)+vec3(.04,.41,.81)*f;
  c+=vec3(.29,.5,.79)*pow(max(0.,dot(R,normalize(vec3(-.64,1.,.46)))),40.);
  vec2 q=p.xy-gaze;
  q.x=abs(q.x)-.317;
  q.y+=joy*(min(1.,abs(q.x)*9.)-.55)*.18;
  vec2 eye=vec2(q.x,q.y/max(blink,.08));
  float d=length(vec2(eye.x,max(0.,abs(eye.y)-.084*(1.-joy))))-(.081-.039*joy);
  float flare=exp(-max(0.,d)*10.);
  c+=vec3(.0,.55,1.)*flare*.78;
  c=mix(c,vec3(.71,.996,1.),1.-smoothstep(-.015,.006,d));
  c+=vec3(.08,.21,.3)*exp(-sq((p.y+.49)*31.));
  gl_FragColor=vec4(c,1.);
 }`});
squircle(porcelain,0,.0,-.03,1.085,.856,.872,.8);
squircle(ice,0,.016,.145,1.055,.812,.814,.81);
squircle(snow,0,.024,.191,1.048,.795,.813,.8);
squircle(rubber,0,-.038,.453,.969,.669,.658,.816);
squircle(silver,0,-.036,.499,.937,.636,.645,.812);
squircle(visor,0,-.035,.552,.913,.603,.616,.803);
rounded(head,tangerine,0,.753,.474,.255,.069,.179,.03).rotation.x=.51;
for(const s of [-1,1]){
 disc(head,rubber,s*1.032,.0,.0,.444,.182,'x');
 disc(head,tangerine,s*1.106,.0,.0,.399,.128,'x');
 disc(head,silver,s*1.173,0,0,.35,.045,'x');
 disc(head,porcelain,s*1.207,0,0,.318,.07,'x');
 ring(head,ice,s*1.24,0,0,.244,.018,'x');
 disc(head,graphite,s*1.25,0,0,.144,.02,'x');
 disc(head,led,s*1.266,0,0,.092,.026,'x');
 for(let j=0;j<3;j++)rounded(head,rubber,s*(.66+.057*j),-.52,.751-j*.043,.026,.074,.033,.011).rotation.z=s*-.29
}
const antenna=group(head,.78,.48,-.18);
antenna.rotation.z=-.23;
disc(antenna,graphite,0,.18,0,.074,.235);
disc(antenna,silver,0,.41,0,.028,.37);
disc(antenna,tangerine,0,.555,0,.049,.082);
oval(antenna,bulb,0,.66,0,.111);
oval(antenna,coat(0xfff3c9,.1,1,.94),-.039,.701,.083,.034);
function halo(parent,x,y,z,size,color){
 const c=document.createElement('canvas');c.width=c.height=96;
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);g.addColorStop(0,color);g.addColorStop(1,'transparent');
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
 const a=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
 a.position.set(x,y,z);a.scale.setScalar(size);parent.add(a);return a
}
halo(antenna,0,.667,0,.68,'#ff6a00cc');
// Flight suit, backpack, control module and articulated thrusters.
rounded(body,graphite,0,-.11,-.4,1.35,1.19,.55,.18);
rounded(body,tangerine,0,-.15,-.47,1.47,.98,.53,.17);
ring(body,silver,0,.16,0,.52,.091,'y');
disc(body,rubber,0,.065,0,.582,.25);
ring(body,tangerine,0,.032,0,.53,.07,'y');
oval(body,porcelain,0,-.407,0,.649,.653,.526);
disc(body,graphite,0,-.823,0,.528,.154,'y',.464).scale.z=.86;
disc(body,tangerine,0,-.825,0,.536,.06,'y',.52).scale.z=.865;
rounded(body,ice,0,-.432,.434,.76,.449,.206,.101);
rounded(body,snow,0,-.411,.477,.722,.422,.182,.078);
rounded(body,graphite,0,-.432,.552,.596,.259,.083,.041);
function lettering(){
 const c=document.createElement('canvas');c.width=384;c.height=144;
 const a=c.getContext('2d');a.fillStyle='#ffffff';a.font='italic 900 112px Arial';a.fillText('OYS',18,111);a.fillStyle='#ff6414';a.fillRect(298,28,50,20);a.fillRect(288,61,50,20);a.fillRect(278,94,50,20);
 const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true});mesh(body,new T.PlaneGeometry(.54,.204),mat,0,-.43,.598)
}
lettering();
const arms=[],legs=[];
for(const s of [-1,1]){
 wire(body,graphite,[[s*.34,.004,.39],[s*.41,-.27,.372],[s*.386,-.57,.349],[s*.29,-.79,.334]],.06);
 const arm=group(body,s*.621,-.256,.012);
 oval(arm,rubber,0,0,0,.216);
 oval(arm,snow,s*.067,-.152,.02,.223,.267,.247);
 disc(arm,tangerine,s*.067,-.263,.02,.213,.076);
 const elbow=group(arm,s*.064,-.391,.017);
 oval(elbow,rubber,0,0,0,.174);
 disc(elbow,silver,0,-.06,0,.187,.09);
 oval(elbow,porcelain,0,-.18,0,.211,.233,.223);
 disc(elbow,graphite,0,-.335,0,.192,.13);
 disc(elbow,tangerine,0,-.346,0,.196,.068);
 const glove=group(elbow,0,-.416,0);
 rounded(glove,snow,0,-.164,.035,.368,.388,.369,.157);
 oval(glove,snow,-s*.176,-.124,.137,.098,.143,.109);
 for(let i=0;i<3;i++)oval(glove,ice,(i-1)*.097,-.252,.147,.055,.079,.069);
 const foot=group(body,s*.294,-.96,0);
 oval(foot,rubber,0,-.045,-.013,.199);
 oval(foot,porcelain,0,-.221,0,.222,.288,.225);
 disc(foot,graphite,0,-.356,0,.226,.149);
 disc(foot,tangerine,0,-.346,0,.234,.08);
 rounded(foot,snow,0,-.559,.07,.51,.409,.701,.17);
 rounded(foot,rubber,0,-.722,.067,.51,.146,.703,.071);
 rounded(foot,ice,0,-.739,.065,.425,.144,.601,.065);
 for(let j=0;j<3;j++)rounded(foot,dark,0,-.801,.07+(j-1)*.135,.36,.046,.069,.019);
 arms.push([arm,elbow,glove]);legs.push(foot)
}
const [left,right]=arms;

// Joint poses and true 3D props. They inherit the pilot's roll and turn.
const equipment={};
function kit(name){const obj=group(rig);obj.visible=false;equipment[name]=obj;return obj}
const neon=code=>new T.MeshBasicMaterial({color:code});
const iceLight=neon(0x94f6ff),pearl=neon(0xfaf8ff),coral=coat(0xff3671,.33,1,.44),brass=coat(0xffb93a,.56,1.13),aqua=coat(0x08b7da,.32,1,.3);
function symbol(parent,outline,m,depth=.06){
 const sh=new T.Shape();outline.forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));sh.closePath();
 return mesh(parent,new T.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelSize:.026,bevelThickness:.021,bevelSegments:3}),m)
}
const wand=kit('wand');
disc(wand,brass,0,.38,0,.045,1.12);disc(wand,graphite,0,.06,0,.06,.4);
const star=symbol(wand,Array.from({length:10},(_,k)=>{
 const a=k*Math.PI/5,r=k%2?.133:.313;return [Math.sin(a)*r,Math.cos(a)*r]
}),pearl);star.position.y=.95;
halo(wand,0,.97,.07,1.63,'#1da1fffd');halo(wand,0,.97,.08,.87,'#90f8ffdf');
const sparks=Array.from({length:7},()=>oval(wand,iceLight,0,0,0,.031));
const prize=kit('prize');
const ribbon=coat(0xff4912,.4,1.06,.13);
rounded(prize,snow,0,-.13,0,1.12,.76,.87,.08);
rounded(prize,ribbon,0,-.13,.002,.196,.76,.896,.036);
rounded(prize,ribbon,0,.205,0,1.205,.235,.957,.065);
rounded(prize,brass,0,.214,.003,.215,.263,.975,.052);
for(const sign of [-1,1]){
 wire(prize,ribbon,[[0,.34,.01],[sign*.176,.56,.018],[sign*.404,.54,.01],[sign*.342,.406,0],[0,.34,0]],.058);
}
oval(prize,brass,0,.37,0,.126,.121,.144);
const rewardGlow=halo(prize,0,.48,-.32,2.85,'#ff8400cd');
const gift=kit('unbox');
rounded(gift,brass,0,-.14,0,1.13,.64,.76,.11);
rounded(gift,rubber,0,.1,0,1.088,.19,.74,.09);
const lid=group(gift,0,.165,-.33);
rounded(lid,brass,0,.12,.32,1.17,.29,.82,.063);
rounded(lid,pearl,0,.12,.74,.126,.28,.02,.009);
rounded(gift,pearl,0,-.154,.38,.126,.59,.016,.007);
const gem=mesh(gift,new T.OctahedronGeometry(.24,0),pearl);
const spark=halo(gem,0,0,.16,1.52,'#ffab16fd');
const letter=kit('send');
rounded(letter,snow,0,0,0,1.26,.82,.14,.069);
wire(letter,aqua,[[-.55,.307,.08],[0,-.091,.08],[.55,.307,.08]],.048);
oval(letter,tangerine,0,-.11,.119,.116,.116,.045);
const jets=kit('launch');
const nozzles=[];
for(const sign of [-1,1]){
 const trail=group(jets,sign*.49,-1.46,-.35);
 const jet=mesh(trail,new T.ConeGeometry(.142,.7,22),iceLight,0,-.31,0);
 jet.rotation.z=Math.PI;
 halo(trail,0,-.32,.08,1.34,'#499effee');halo(trail,0,-.12,.16,.7,'#5dffffee');
 nozzles.push(trail)
}
const lens=kit('scan');
disc(lens,tangerine,0,.147,0,.073,.81);
ring(lens,graphite,0,.935,0,.478,.073);
ring(lens,iceLight,0,.935,.069,.468,.02);
mesh(lens,new T.CircleGeometry(.471,42),new T.MeshBasicMaterial({color:0x23efff,transparent:true,opacity:.29,depthWrite:false}),0,.935,0);
wire(lens,pearl,[[-.31,1,.07],[-.23,1.16,.07],[-.12,1.21,.07]],.023);
const flag=kit('flag');
disc(flag,silver,0,.12,0,.047,2.48);
oval(flag,snow,0,1.38,0,.086);
rounded(flag,tangerine,.47,.91,0,.97,.67,.077,.035);
symbol(flag,[[.2,1.124],[.252,.718],[.401,.84],[.55,.63],[.683,.72],[.51,.924],[.696,.984]],pearl).position.z=.064;
const bricks=kit('build');
const cards=[aqua,silver,tangerine].map((m,i)=>{
 const o=group(bricks,0,(i-1)*.26,0);
 rounded(o,m,0,0,0,1.13,.191,.81,.084);
 for(let k=0;k<3;k++)oval(o,pearl,-.36+k*.14,0,.405,.035);
 return o
});
// A clipboard with a glowing approval tick for the PSD review stop.
const board=kit('review');
rounded(board,graphite,0,0,0,1.16,.99,.115,.09);
rounded(board,ice,0,0,.058,1.08,.92,.045,.07);
rounded(board,dark,0,0,.089,1,.84,.04,.056);
rounded(board,tangerine,0,.455,.13,.48,.134,.09,.037);
const tick=group(board,0,-.02,.14);
wire(tick,neon(0x58ffcd),[[-.304,.012,0],[-.095,-.184,0],[.298,.212,0]],.069);
const love=kit('love');
const cupid=symbol(love,Array.from({length:44},(_,i)=>{
 const t=i*Math.PI*2/44;
 return [.58*Math.pow(Math.sin(t),3),.036*(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))+.1]
}),coral,.16);halo(love,0,0,.18,2.42,'#ed35797a');
const cameraKit=kit('film');
rounded(cameraKit,graphite,0,0,0,1.42,.79,.51,.14);
rounded(cameraKit,ice,0,.426,0,.512,.237,.33,.052);
disc(cameraKit,silver,0,0,.313,.351,.32,'z');
disc(cameraKit,dark,0,0,.48,.297,.04,'z');
disc(cameraKit,aqua,0,0,.52,.202,.04,'z');
oval(cameraKit,pearl,-.096,.123,.55,.06);
const flash=halo(cameraKit,.47,.2,.32,2.3,'#e3ffffff');
const grip=new T.Vector3();
function held(obj,hand){
 hand[2].localToWorld(grip.set(0,-.17,.218));
 rig.worldToLocal(grip);obj.position.copy(grip)
}

function perform(key,q,fade,t,delivered){
 const kit=equipment[key];
 for(const piece in equipment)equipment[piece].visible=piece===key&&fade>.06;
 if(!key||fade<.01)return;
 const s=Math.sin(t*2.1), beat=.5+.5*Math.cos(t*2.55-q*6),f=fade;
 const mix=(a,b)=>a+(b-a)*f;
 function raise(side,shoulder,elbow,reach=-.59){
  side[0].rotation.z=mix(side[0].rotation.z,shoulder);
  side[1].rotation.z=mix(side[1].rotation.z,elbow);
  side[1].rotation.x=mix(side[1].rotation.x,reach)
 }
 function carry(y=-.44,z=.82){
  raise(left,-.69,1.28,-1.28);raise(right,.69,-1.28,-1.28);
  left[0].rotation.x=right[0].rotation.x=-.97*f;
  kit.position.set(0,y,z);
  kit.rotation.set(-.12,.09,-.02)
 }
 rig.rotation.x+=.04*f*s;
 head.rotation.x+=f*q*.18;
 if(kit)kit.scale.setScalar(f);
 switch(key){
 case 'wand': {
  const flash=Math.max(0,1-Math.abs(performance.now()/1000-castTime-.29)*3.45);
  rig.rotation.y+=.83*f;rig.rotation.z+=.28*f;
  raise(right,1.5+.24*s,.31+.33*beat);raise(left,-1.41,.38);
  held(wand,right);wand.rotation.z=-.42-.47*beat-.5*flash;
  star.rotation.y=.53*s;star.scale.setScalar(.8+.29*beat+.55*flash);
  sparks.forEach((a,i)=>{const r=(t*.72+i/7)%1;a.position.set(Math.cos(i*3.7)*r*.8,.94+r*.75*Math.sin(i*3.7),.09);a.scale.setScalar(.047*(1-r))});
  break;
 }
 case 'prize': {
  const win=joy.value;
  carry(-.58+.052*s+.14*win,.925);
  head.rotation.z-=f*(.12+.056*s);
  prize.rotation.z=.12*s;rig.rotation.y-=.127*f;
  if(win>0){
   rig.position.y+=.19*win;
   prize.position.x=-.16*win;
   raise(right,.69+1.66*win,-1.28+1.85*win,-1.28+.83*win);
  }
  rewardGlow.scale.setScalar(1.48+beat*.8+win*1.3);
  break;
 }
 case 'unbox':
  carry(-.69,.91);gift.scale.multiplyScalar(.92);rig.rotation.y+=.4*f;
  const up=Math.min(1,beat*.93+.75*q);
  lid.rotation.x=-up*1.61;gem.position.set(0,.21+up*.65,.27);
  gem.rotation.y=t*2;gem.scale.setScalar(up*.9);spark.scale.setScalar(up*1.3);
  head.rotation.x+=.2*f*(1-up);joy.value=up*f;
  break;
 case 'send':
  carry(-.49+.04*s,.88);letter.rotation.z=.24*s;
  rig.rotation.z+=f*(.3+.12*s);letter.scale.setScalar(f*(1-delivered));
  if(delivered){joy.value=1;raise(left,-2.26,.3);raise(right,2.18,.45*s)}
  break;
 case 'launch':
  rig.rotation.y+=.57*f;rig.rotation.z-=f*(.66+.18*s);
  rig.position.y+=.21*beat*f;
  raise(right,2.65,-.58,-.38);raise(left,-.39,.22);
  legs[0].rotation.x=.35;legs[1].rotation.x=.08;
  for(const jet of nozzles)jet.scale.y=.8+.21*Math.sin(t*17)+.3*beat;
  break;
 case 'scan':
  raise(right,1.2,.39,-1.29);raise(left,-.89,.59);rig.rotation.y+=.6*f;head.rotation.z+=f*(.27+.17*s);
  held(lens,right);lens.position.z+=.48;lens.rotation.set(0,-.24,-.28+.36*s);
  break;
 case 'flag':
  raise(right,1.19,.17,-1.48);raise(left,-1.84,-1.34,-.53);
  rig.rotation.z+=.22*f;held(flag,right);flag.rotation.z=.08*s;
  flag.rotation.y=Math.sin(t*1.9)*.38;flag.scale.multiplyScalar(.89);break;
 case 'build':
  carry(-.61,.87);bricks.rotation.z=.13;bricks.rotation.y=-.39;
  cards.forEach((a,i)=>{a.position.y=(i-1)*(.21+.16*beat);a.position.x=(i-1)*.35*beat;a.rotation.y=i*beat*.27});break;
 case 'review':
  carry(-.6,.963);board.rotation.y=-.19+.18*s;board.rotation.z=-.09;
  head.rotation.x+=.135*beat*f;tick.scale.setScalar(.93+.11*beat);
  break;
 case 'love':
  carry(-.48,.944);joy.value=f;love.scale.setScalar(f*(.85+.28*Math.pow(beat,4)));rig.rotation.z+=.22*s*f;break;
 case 'film':
  carry(-.54+.32*beat,.973);flash.scale.setScalar(Math.pow(beat,16)*2.4);break;
 case 'salute':
  raise(right,1.97,1.56,-.57);raise(left,-.47,.22);rig.rotation.z+=.17*f;rig.rotation.y+=.65*f;
  head.rotation.z-=.18*f;break;
 case 'homecoming':
  raise(right,1.88,.97*s);raise(left,-1.57,-.65*s);joy.value=f;break;
 }
}

function pose(time,x,y,turn,bounce,greet,roll,bank,key,q,fade,delivered){
 const nod=Math.sin(time*1.92),pulse=Math.sin(time*2.75);
 gaze.value.set(x*.128,y*-.087);
 const cycle=(time+.3)%4.6;
 blink.value=Math.max(.13,Math.min(1,Math.abs(cycle-3.17)*9.4));
 joy.value=greet;
 rig.position.y=.22+nod*.052+bounce;
 rig.rotation.set(-.069+y*.089,-.24+x*.37+turn,-.151+nod*.031-x*.085+roll,'YXZ');
 head.rotation.set(-.012-.035*nod+y*.14,x*.165,-.032+.125*greet+.04*pulse);
 body.rotation.set(.11+bank*.16,-.082,.005);
 antenna.rotation.z=-.28-.059*pulse;
 left[0].rotation.set(-.11,.0,-.92-.1*nod-.25*bank);
 left[1].rotation.set(-.67+.14*nod,.0,.45);
 right[0].rotation.set(.07,0,1.12+.16*pulse+.55*greet);
 right[1].rotation.set(-.8,.05,1.24+Math.sin(time*6)*(.12+.5*greet));
 right[2].rotation.z=.1*pulse;
 legs[0].rotation.set(.62+nod*.18+.45*bank,.12,-.47);
 legs[1].rotation.set(-.59-.19*nod+.2*bank,-.12,.22);
 perform(key,q,fade,time,delivered);
 renderer.render(scene,camera);
 if(key==='wand'&&fade>.01){
   star.getWorldPosition(grip).project(camera);
   starPoint.x=grip.x;starPoint.y=grip.y;
 }
}
let size=0;
return (res,...args)=>{
 if(size!==res){
 renderer.setSize(res,res,false);size=res
 }
 pose(...args);
 host.classList.add('drawn')
}
}
let draw;
if(T)try{draw=pilotModel()}catch{}

if(!document.querySelector('#home')){
 const poseName=new URLSearchParams(location.search).get('pose');
 draw?.(880,1.36,0,0,0,0,0,0,0,poseName,.4,1,0);return
}
const $=s=>document.querySelector(s);
const home=$('#home'),dialog=$('#view'),space=$('.space');
const dock=Object.fromEntries([...document.querySelectorAll('[data-dock]')].map(o=>[o.dataset.dock,o]));
const clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t)),mix=(a,b,t)=>a+(b-a)*t;
const eased=x=>{const a=clamp(x);return a*a*(3-2*a)};
let aim={x:0,y:0},follow=null,dirty=true,start=performance.now(),last=0,now=0;
let position,active='hero',job=0,play=0,drop=-99,smile=-99,spin=0,first=true,paused=false;
function point(el){
 const r=el.getBoundingClientRect();return {x:r.left+r.width*.5,y:r.top+r.height*.5,s:r.width}
}

const chapters=Array.from(document.querySelectorAll('.stop'));
const designIndex=chapters.length;
const targets=chapters.map(el=>el.querySelector('.guide'));
const gallery=$('#design'),map=$('#map');

function plan(){
 const w=innerWidth,h=innerHeight,m=w<=760,hero=point(dock.hero);

 const flight=eased((scrollY/home.clientHeight-.035)/.83);
 let spot,n='rail',key='',q=0,fade=0;
 if(flight<1){
  const a=point(targets[0]),u=flight;
  spot={x:hero.x,y:mix(hero.y,a.y,u)+Math.sin(u*Math.PI)*h*.047,s:hero.s};
  if(w<=620&&h>w){
   const toEdge=eased(u/.295),gap=eased((u-.43)/.18),toWork=eased((u-.58)/.42);
   spot.x=mix(mix(mix(hero.x,w*.938,toEdge),w*.56,gap),a.x,toWork);
   spot.y=mix(hero.y,a.y,u);
   spot.s=mix(mix(hero.s,Math.min(w*.13,62),toEdge),a.s,toWork);
  }else{
   spot.x=mix(hero.x,a.x,u)+Math.sin(Math.PI*u)*w*.093;
   spot.s=mix(hero.s,a.s,eased(u/.84));
  }
  const k=1-u;
  spot.x+=aim.x*hero.s*.045*k;spot.y+=aim.y*hero.s*.028*k;
  n='hero';key='wand';fade=eased((u-.65)/.35)
 }else{
  const posts=targets.concat(dock.design,dock.bio,dock.contact);
  let closest=10,id=0,signed=0;
  chapters.concat(gallery,$('#about'),$('#contact')).forEach((section,i)=>{
   const r=section.getBoundingClientRect(),h0=r.height;
   const offset=(r.top+h0/2-h/2)/h0;
   if(Math.abs(offset)<closest){closest=Math.abs(offset);id=i;signed=offset}
  });
  const target=point(posts[id]);
  key=posts[id].dataset.gesture||['film','salute','homecoming'][id-designIndex];
  q=clamp((.39-signed)*1.38);
  // On long product stops, leave the guide with the preview until the stage starts moving.
  if(key==='unbox'||key==='launch'){
    const stage=posts[id].closest('.stage').getBoundingClientRect();
    closest=.12+.38*clamp(Math.abs(stage.top)/(h*.5));
  }
  fade=1-eased((closest-.29)/.19);
  n=key;
  const right=w-(m?18:Math.max(34,.033*w));
  const departing=signed<0?id:id-1;
  const between=departing>=0&&departing<designIndex-1;
  const exit=between&&signed<0;
  // Keep a narrow centre path on desktop. On phones clear the copy before moving down.
  const z=between?(m?(exit?eased((closest-.148)/.199):eased((closest-.20)/.28)):eased((closest-.18)/.315)):eased((closest-.26)/.235);
  if(between)fade=1-eased((closest-(m && exit ? .18 : .20))/(m && exit ? .15 : .23));
  const leg=(id===designIndex&&signed<0)||(id===designIndex+1&&m&&signed<0);
  let side=right;
  if(between){
    const margin=w*.028;
    side=m?(departing%2===0?margin:w-margin):w*.511;
  }
  const bend=leg?eased((h*.11-target.y)/(h*.18)):z;
  const vertical=m&&exit?eased((closest-.18)/.302):bend;
  const resting=between?(m?Math.min(38,w*.09):Math.min(145,w*.098)):(m?45:Math.min(122,w*.088));
  spot={x:mix(target.x,side,bend),y:mix(target.y,h*.47,vertical),s:mix(target.s,resting,bend)};
  if(leg){fade=1-bend}
  if(id===designIndex&&follow&&!m&&follow.isConnected){
    const r=follow.getBoundingClientRect();
    if(r.top>32&&r.top<h&&r.right>0&&r.left<w){
      spot={x:clamp(r.right-24,40,w-36),y:r.top+14,s:120};fade=1;
      if(follow.id==='ssog')key='scan';
    }
  }
 }
 const diff=performance.now()/1000-drop;
 if(n==='send'&&diff<1.32){
  const t=clamp(diff/1.25);
  const a=point($('#send-demo')),b=point($('.sim-head'));
  const j=eased(t/.24)-eased((t-.68)/.32);
  const xx=mix(a.x+a.s*.39,b.x+b.s*.35,eased((t-.24)/.47));
  const yy=mix(a.y,b.y,eased((t-.24)/.47));
  spot.x=mix(spot.x,xx+Math.sin(t*3.14)*a.s*.1,j);
  spot.y=mix(spot.y,yy,j);spot.s=mix(spot.s,98,j);dirty=true
 }
 active=n;
 return {...spot,flight,key,q,fade}
}
// Project the actual wand tip into the first stage. Cache scene geometry while stationary.
const beam=$('#magic-ray'),lampStage=$('.lamp .stage'),lampArt=$('.lamp .scene-film');
let rayTarget;
function illuminate(x,y,size){
 if(!beam||!lampStage.parentElement.classList.contains('lit')||Number(lampStage.style.getPropertyValue('--d'))<-.24)return;
 if(!rayTarget){
   const box=lampArt.getBoundingClientRect(),frame=lampStage.getBoundingClientRect();
   rayTarget={left:frame.left,top:frame.top,x:box.left+box.width*.415-frame.left,y:box.top+box.height*.422-frame.top};
 }
 const tipX=x+starPoint.x*size*.5-rayTarget.left,tipY=y-starPoint.y*size*.5-rayTarget.top;
 const {x:endX,y:endY}=rayTarget;
 const bend=Math.min(45,Math.abs(endX-tipX)*.35);
 const shimmer=Math.cos(now*3.2)*bend*.38;
 beam.setAttribute('d','M'+tipX+' '+tipY+' C'+(tipX+bend)+' '+(tipY-bend+shimmer)+' '+(endX-bend)+' '+(endY+bend+shimmer)+' '+endX+' '+endY);
}
addEventListener('genie-cast',()=>{castTime=performance.now()/1000;changed()});
function schedule(){if(!job&&!document.hidden&&!dialog.open&&!map.open)job=requestAnimationFrame(frame)}
function changed(){rayTarget=null;dirty=true;schedule()}
let eyeX=0,eyeY=0,prevScroll=0,bank=0,focusX=0,focusY=0;
function frame(ms){
 job=0;
 const frozen=still(),m=innerWidth<=760;
 if(document.hidden||dialog.open||map.open)return;
 if(!frozen&&ms-last<24&&!dirty){schedule();return}
 const dt=clamp((ms-last)/1000,0,.085);last=ms;now+=dt;
 const t=ms/1000,delivery=t-drop;
 if(dirty||delivery<1.4||!position){dirty=false;position=plan()}
 const target=position;
 if(frozen){
  host.style.visibility='hidden';space.style.transform='';return
 }
 host.style.visibility='';
 const approach=1-Math.exp(-dt*14);
 const travel=target.flight;
 if(first){focusX=target.x;focusY=target.y;spin=target.s;first=false}
 const delta=scrollY-prevScroll;prevScroll=scrollY;
 const smooth=active==='hero'?Math.max(approach,.66):approach;
 focusX=mix(focusX,target.x,smooth);focusY=mix(focusY,target.y,smooth);spin=mix(spin,target.s,smooth);
 bank=mix(bank,clamp(delta*.009,-.42,.42),approach);
 eyeX=mix(eyeX,aim.x,approach);eyeY=mix(eyeY,aim.y,approach);
 const enter=1-eased((ms-start)/1250);
 const wake=active==='hero'?1-travel:0;
 const swing=Math.sin(Math.PI*travel);
 const grin=clamp((1.7-(t-smile))*2)*eased((t-smile)*5);
 const turn=Math.sin(now*.82)*.076+.31*swing-.81*enter*wake-.29*grin;
 const roll=.5*swing-.2*enter*wake+bank*.55+.18*grin;
 const scale=spin*(1-enter*.21*wake);
 const x=focusX,y=focusY+enter*34*wake;
 host.style.transform='translate3d('+(x-256).toFixed(2)+'px,'+(y-256).toFixed(2)+'px,0) scale('+(scale/512).toFixed(5)+')';
 if(wake>0)space.style.transform='translate3d('+(-eyeX*6).toFixed(2)+'px,'+(-eyeY*3).toFixed(2)+'px,0)';
 if(!draw||paused){
  const icon=document.querySelector('#pilot .still'),file=target.key&&target.fade>.25?'pilot/poses/'+target.key+'.webp':'pilot/pilot.webp';
  if(icon.getAttribute('src')!==file)icon.setAttribute('src',file)
 }
 if(draw&&!paused){
   const res=scale>330?Math.min(1120,Math.round(Math.min(1.6,devicePixelRatio)*Math.max(540,Math.min(innerWidth*.55,innerHeight*.86)))):scale>145?460:176;
   draw(res,now,eyeX,eyeY,turn,.02*Math.sin(now*1.44),grin,roll,swing+Math.abs(bank),target.key,target.q,target.fade,document.querySelector("#inbox").hidden?0:1);
   if(target.key==='wand')illuminate(x,y,scale)
 }
 if((draw&&!paused)||Math.abs(spin-target.s)+Math.abs(target.x-focusX)+Math.abs(target.y-focusY)>.1||delivery<1.5)schedule()
}
document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='touch'){
  aim.x=e.clientX/innerWidth*2-1;aim.y=e.clientY/innerHeight*2-1;
  follow=e.target.closest('.ad');changed()
 }
},{passive:true});
document.addEventListener('pointerout',e=>{if(!e.relatedTarget){follow=null;aim.x=aim.y=0;changed()}});
dock.hero.addEventListener('pointerenter',()=>{if(!still())smile=performance.now()/1000});
addEventListener('delivery',()=>{drop=performance.now()/1000;smile=drop+.64;changed()});
addEventListener('wheel-prize',()=>{if(active==='prize'&&!still()){smile=performance.now()/1000;changed()}});
addEventListener('arrived',()=>{smile=performance.now()/1000;changed()});
for(const name of ['resize','scroll','studio-motion','visibilitychange'])addEventListener(name,changed,{passive:true});
new ResizeObserver(changed).observe(document.body);
new MutationObserver(changed).observe(dialog,{attributes:true,attributeFilter:['open']});
new MutationObserver(changed).observe(map,{attributes:true,attributeFilter:['open']});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();host.classList.remove('drawn');paused=true});
canvas.addEventListener('webglcontextrestored',()=>{paused=false;changed()});
changed();
})();
