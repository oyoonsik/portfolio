async function makeStudio(T,canvas,sources){
const scene=new T.Scene(), camera=new T.PerspectiveCamera(28,1,.1,110);
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:"high-performance",preserveDrawingBuffer:true});
renderer.setClearColor(0,0);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const tex={};await Promise.all(Object.entries(sources).map(async ([id,url])=>{
 const t=await new T.TextureLoader().loadAsync(url);
 t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(id!=='foil')t.colorSpace=T.SRGBColorSpace;
 tex[id]=t;
}));
function group(base,name,x=0,y=0,z=0){const g=new T.Group();g.name=name;base.add(g);g.position.set(x,y,z);return g}
function mesh(g,geo,mat,x=0,y=0,z=0){const o=new T.Mesh(geo,mat);o.position.set(x,y,z);g.add(o);o.castShadow=o.receiveShadow=true;return o}
function material(color,roughness=.46,metalness=.08,map=null,extra={}){
return new T.MeshStandardMaterial({color,roughness,metalness,map,...extra})}
const pi=Math.PI, tau=2*pi, sat=x=>Math.max(0,Math.min(1,x)),mix=(a,b,t)=>a+(b-a)*t;
function panel(parent,w,h,d,m,x=0,y=0,z=0,r=.016){
 r=Math.min(r,d*.45,h*.45,w*.45);
 // Bevel every exposed edge while keeping the printed panel flat.
 let geo=new T.BoxGeometry(w,h,d,5,5,5),pos=geo.attributes.position,n=geo.attributes.normal;
 for(let i=0;i<pos.count;i++){
 const u=new T.Vector3().fromBufferAttribute(pos,i);
 const extent=new T.Vector3(w/2,h/2,d/2),norm=new T.Vector3();
 for(const axis of ['x','y','z']){
 const t=u[axis]/extent[axis];norm[axis]=Math.sign(t)*Math.max(0,Math.round((Math.abs(t)-.2)*2.5));
 u[axis]=Math.sign(t)*(extent[axis]-r);
 }
 norm.normalize();u.addScaledVector(norm,r);pos.setXYZ(i,u.x,u.y,u.z);n.setXYZ(i,norm.x,norm.y,norm.z)
 }
 return mesh(parent,geo,m,x,y,z);
}
function print(parent,w,h,mat,x,y,z){const o=mesh(parent,new T.PlaneGeometry(w,h),mat,x,y,z);o.castShadow=false;return o}
const stage=group(scene,'회전'),world=group(stage,'시점'),caseSet=group(world,'선물 상자');


// An analytical studio: broad white reflectors, narrow strip lights and black flags.
// All reflections are evaluated from the surface normal and the camera ray.
const coverShade={value:0},opening={value:0},inTray={value:1},lightPhase={value:0};
function coating(isGold){
 return new T.ShaderMaterial({
 uniforms:{opening,inTray,lightPhase,coverShade},defines:{GOLD:isGold?1:0},
 vertexShader:`
 attribute float occlusion;
 varying vec3 P,N,eye; varying float trayDepth;
 varying float ao;
 void main(){
   P=position;ao=occlusion;
   vec3 vn=normal;
   #ifdef USE_INSTANCING
   vn=mat3(instanceMatrix)*vn;
   #endif
   N=normalMatrix*vn;
   vec4 q=vec4(position,1.);
   #ifdef USE_INSTANCING
   q=instanceMatrix*q;
   #endif
   trayDepth=q.y;q=modelViewMatrix*q;eye=-q.xyz;
   gl_Position=projectionMatrix*q;
 }`,
 fragmentShader:`
 varying vec3 P,N,eye; varying float trayDepth;
 varying float ao;
 uniform float opening,inTray,lightPhase,coverShade;
 float hash(vec3 p){
  p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);
  return fract((p.x+p.y)*p.z);
 }
 float softNoise(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1)),f.x),f.y),f.z)-.5;
 }
 float card(vec3 r,vec3 dir,vec2 radius,float roll,float blur){
  vec3 z=normalize(dir),x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);
  float facing=dot(r,z);
  vec2 hit=vec2(dot(x,r),dot(y,r))/max(.01,facing);
  hit=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*hit;
  vec2 d=abs(hit)-radius;
  float edge=max(d.x,d.y);
  return (1.-smoothstep(-blur,blur,edge))*smoothstep(.01,.1,facing);
 }
 float studio(vec3 r,float s){
  float key=card(r,vec3(-.52,.64,-.6),vec2(.87,.63),.25,.052+s);
  float ceiling=card(r,vec3(.23,1.,-.06),vec2(1.15,.58),-.41,.065+s);
  float door=card(r,vec3(-1.,.03,.33),vec2(.21,1.78),-.28,.033+s);
  float strip=card(r,vec3(.85,.17,-.49),vec2(.107,1.92),.27,.027+s);
  float edge=card(r,vec3(.68,.04,.8),vec2(.09,1.45),-.22,.035+s);
  float front=card(r,vec3(-.24,.52,1.),vec2(.55,.32),-.11,.042+s);
  float wall=card(r,vec3(.04,.29,-1.),vec2(1.2,.39),-.12,.09+s);
  float under=card(r,vec3(-.18,-1.,.06),vec2(.78,1.12),.18,.084+s);
  float b=.012+.12*pow(abs(r.y),3.)+.082*max(0.,r.z);
  b+=key*(1.65+.8*r.x)+ceiling*(1.13-.68*r.z);
  b+=door*(1.78+1.18*r.y)+strip*2.8+edge*3.8+front*1.1+wall*(.4+.27*r.x);
  b+=under*(.98+.67*r.z);
  b+=.55*exp(-6.*length(r-vec3(.82,-.54,.14)));
  return b;
 }
 void main(){
  vec3 n=normalize(N),e=normalize(eye);
  float ns=softNoise(P*9.1),ns2=softNoise(P.zyx*12.2+1.7);
  float fine=hash(floor(P*1650.))-.5;
  float micro=softNoise(P*68.);
  n=normalize(n+vec3(ns,ns2,-ns)*.014+vec3(micro,-micro,fine)*.004);
  vec3 r=reflect(-e,n);
  // Focused softboxes move across the pressed facets as the camera moves in.
  r=normalize(r+vec3(.57,.54,.52)*(P-vec3(0.,0.,.4))+vec3(lightPhase,.0,0.));
  float nv=abs(dot(e,n));
  float F=pow(clamp(1.-nv,0.,1.),4.);
  #if GOLD==1
    float env=studio(r,.018);
    float sky=r.x*.84+r.z*.54;
    float slide=smoothstep(-.46,.34,sky);
    float silk=.34+.68*slide;
    silk+=.22*exp(-pow(abs(sky-.08)*16.,2.));
    float band=exp(-pow(abs(sky+.16)*15.,2.));
    float c=smoothstep(.55,.96,abs(r.y));
    env*=mix(.73,silk-.16*band,c);
    env+=.10*exp(-pow(abs(r.y+.2)*4.,2.));
    env+=.37*card(r,vec3(.83,-.55,-.19),vec2(.14,1.4),-.23,.10);
    env+=1.7*card(r,vec3(-.86,-.43,-.24),vec2(.05,1.2),-.18,.03);
    env+=.06*smoothstep(-.9,.8,r.x);
    float horiz = smoothstep(-.30,.11,r.z-.38*r.x);
    float top= smoothstep(.86,.997,r.y);
    env*=mix(1.,mix(.55,1.32,horiz),top);
    env+=.34*card(r,vec3(-.44,.08,.9),vec2(.35,.61),.2,.084);
    env+=.46*card(r,vec3(-.48,.08,.89),vec2(.057,.74),.2,.032);
    env+=.34*exp(-pow(abs(r.y+.03)*4.,2.))*max(0.,-r.x);
    env*=1.-.40*card(r,vec3(.051,-.98,.14),vec2(.92,.28),-.16,.08);
    env*=1.-.63*card(r,vec3(.80,-.303,-.51),vec2(.98,.22),-.26,.094);
    env*=1.-.41*smoothstep(.06,.47,-r.z)*opening;
    float occlude=mix(1.,smoothstep(.225,.589,P.z)*.7+.13,inTray);
    float mould=mix(.75,1.,smoothstep(.2,.255,P.z));
    float direct=smoothstep(.16,.62,coverShade-.10*trayDepth); float value=env*ao*ao*occlude*mould*mix(.024,1.,direct);
    vec3 metal=mix(vec3(1.,.661,.202),vec3(1.,.925,.73),F);
    vec3 col=metal*value;
    col+=vec3(.009,.006,.002)+max(value-.95,0.)*vec3(.165,.18,.205);
    col*=1.+fine*.074+micro*.037;
  #else
    float env=studio(r,.20)+.55*card(r,vec3(-.4,-.64,.53),vec2(.2,1.4),.18,.093);
    float well=1.-smoothstep(.275,.32,length(P.xy));
    float shade=mix(mix(1.,.15,well),.38,inTray);
    shade*=mix(.23,1.,smoothstep(.0,.35,opening))*.66+.34;
    vec3 col=(vec3(.011,.008,.006)*(.7+.32*n.y)+(.021+.255*F)*env*vec3(.95,.88,.8))*ao*shade;
    col*=1.+fine*.09;
  #endif
  // Shoulder roll-off preserves yellow mids and the bright white lacquer highlights.
  col=mix(col,1.-.29*exp(-(col-.71)/.29),step(vec3(.71),col));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`
 })
}
const lacquer=coating(false),gilt=coating(true);




// The print and the binding share the grain of the supplied package photograph.
// Clean horizontal strips provide the narrow edges that are hidden in that shot.
const lidLift={value:0};
function boxFinish(type){
 return new T.ShaderMaterial({
  uniforms:{photograph:{value:tex.pack},lift:lidLift},defines:{PART:type},
  vertexShader:`
   attribute float tint;
   varying vec3 local,dir,N,V;
   varying float ao;
   varying vec2 st;
   void main(){
    local=position;dir=normal;N=normalMatrix*normal;
    vec4 q=modelViewMatrix*vec4(position,1.);
    V=-q.xyz;ao=tint;st=uv;
    gl_Position=projectionMatrix*q;
   }`,
  fragmentShader:`
   uniform sampler2D photograph;
   uniform float lift;
   varying vec3 local,dir,N,V;
   varying float ao;
   varying vec2 st;
   float fleck(vec2 uv){
    vec3 a=fract(uv.xyx*vec3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+19.19);
    return fract((a.x+a.y)*a.z)-.5;
   }
   vec3 sampleBox(vec2 p){
    return texture2D(photograph,vec2(p.x/1200.,1.-p.y/656.)).rgb;
   }
   float gaussian(float t){return exp(-t*t);}
   vec3 woodStrip(float u,float v){
    return sampleBox(vec2(205.+538.*u,119.+29.*v));
   }
   vec3 rawPrint(vec2 uv){
    #if PART==0
     vec2 p=mix(vec2(203.,48.8),vec2(745.,447.5),uv);
     vec3 printColor=sampleBox(p);
     // The antler and neighbouring tray obscure only the two lower corners.
     float hideLeft=(1.-smoothstep(304.,310.,p.x))*smoothstep(402.,409.,p.y);
     hideLeft=max(hideLeft,(1.-smoothstep(341.,353.,p.x))*smoothstep(429.,434.,p.y));
     float hideRight=smoothstep(684.,690.,p.x)*smoothstep(346.,354.,p.y);
     float endLine=smoothstep(429.,432.,p.y)*smoothstep(650.,665.,p.x);
     hideRight=max(hideRight,smoothstep(725.,742.,p.x)*smoothstep(278.,330.,p.y));
     float grainY=1.-abs(mod((p.y-388.)/32.,2.)-1.);
     vec3 grain=woodStrip(uv.x,grainY)*vec3(.64,.55,.49);
     return mix(printColor,grain,max(hideLeft,max(hideRight,endLine)));
    #else
     vec2 p=mix(mix(vec2(780.,33.),vec2(1191.,50.),uv.x),
                mix(vec2(751.,348.),vec2(1159.,380.),uv.x),uv.y);
     return sampleBox(p);
    #endif
   }
   float foilMask(vec3 col,vec2 uv){
    float bright=smoothstep(.09,.47,col.r);
    float sat=1.-smoothstep(.59,.94,col.b/(col.g+.0001));
    #if PART==0
     float logo=1.-smoothstep(.46,.485,uv.y);
     float stripe=smoothstep(.59,.633,uv.y)*(1.-smoothstep(.843,.863,uv.y));
     // The illustrated agarwood sits over the gold arc, outside the foil pass.
     vec2 px=mix(vec2(203.,48.8),vec2(745.,447.5),uv);
     float bottom=357.-max(px.x-519.,0.)*.142;
     float chip=smoothstep(454.,463.,px.x)*(1.-smoothstep(681.,691.,px.x))*(1.-smoothstep(bottom-4.,bottom+6.,px.y));
     float gold=max(logo,stripe*(1.-chip));
     gold=max(gold,smoothstep(.85,.875,uv.y));
     return gold*bright*sat;
    #else
     return bright*sat;
    #endif
   }
   void main(){
    vec3 n=normalize(N),e=normalize(V),r=reflect(-e,n);
    vec2 uv=vec2(st.x,1.-st.y);

    float edgeFade=min(min(st.x,1.-st.x)*6.40,min(st.y,1.-st.y)*4.67);
    float glancing=pow(1.-clamp(dot(n,e),0.,1.),4.);
    float noise=fleck(floor(st*vec2(2630.,1910.)+.5));
    vec3 col;
    #if PART==0 || PART==1
     vec3 texel=rawPrint(uv);
     float leaf=foilMask(texel,uv);
     vec2 delta=vec2(.00078,.0011);
     vec3 above=rawPrint(uv-delta),below=rawPrint(uv+delta);
     float relief=foilMask(above,uv)-foilMask(below,uv);
     float cut=clamp((above.r-below.r)*3.,-.36,.36);
     float incidence=max(0.,dot(n,normalize(vec3(-.51,.82,.91))));
     float floorBounce=dot(n,normalize(vec3(.48,.38,.91)));
     float light=.44+.65*incidence+.17*max(floorBounce,0.);
     float facing=smoothstep(.08,.64,dot(n,e));
     // Broad softbox in the lacquer and a long strip reflected by the gold leaf.
     #if PART==0
      float drift=(n.x+.462)*1.68+(n.y-.33)*.49;
     #else
      float drift=(n.x+.22)*1.65+(n.y+.4)*.58;
     #endif
     float line=uv.x+.39*uv.y+drift;
     float sheen=gaussian((line-.275)*4.9)+.54*gaussian((line-1.28)*6.3)+.13*gaussian((line-.37)*17.);
     float flash=gaussian((line-.48)*8.3)+.77*gaussian((line-1.08)*9.8);
     float fade=1.-.24*uv.y+.045*cos(5.*line);
     #if PART==0
      float pores=clamp((texel.r-texel.g)*.95-.051,-.05,.08);
      vec3 patina=texel*vec3(1.17,1.015,.927);
      patina*=1.+cut*.35+pores*.71+noise*.029;
      col=patina*light*fade;
      vec3 gloss=vec3(1.,.827,.657)*(.043*sheen+.003+.15*glancing);
      col+=gloss*(.89+cut*.45+pores)*(.38+.62*facing);
      col*=.91+.09*smoothstep(.0,.07,edgeFade);
     #else
      col=texel*vec3(1.19,1.03,.97)*light*fade*(1.+.14*noise);
      col+=vec3(1.,.75,.54)*(.012*sheen+.09*glancing);
      col*=.46+.54*smoothstep(.0,.12,edgeFade);
      col*=1.-.32*pow(uv.y,11.);
     #endif
     float flake=clamp(.97+.111*noise+.18*cut,.81,1.20);
     float brilliance=.62+.245*sheen+.17*cos(10.*line)+.64*flash+.13*(1.-uv.y);
     vec3 metal=vec3(1.,.629,.208)*brilliance*flake*clamp(.54+texel.g*.73,.42,1.07);
     metal+=vec3(.34,.33,.26)*flash*flash+vec3(.11,.069,.018)*sheen;
     metal*=mix(.42,1.,facing);
     metal+=min(0.,relief)*vec3(.3,.22,.06)+max(0.,relief)*vec3(.33,.25,.10);
     col=mix(col,metal,leaf);
     col*=.985+.015*noise;
    #else
     float along=abs(dir.x)>.55?st.y:st.x;
     float depth=local.z;
     #if PART==2
      float across=clamp(.99-depth*5.9,.01,.99);
     #elif PART==3
      float across=clamp(.486-depth*1.16,.01,.99);
     #elif PART==4
      float across=clamp(.5-(depth+.492)*9.,.01,.99);
     #else
      float across=1.-abs(mod(st.y*9.,2.)-1.);
     #endif
     vec3 grain=woodStrip(along,across);
     float grainWidth=clamp((.40+depth)*1.2,0.,1.);
     #if PART==3
      vec2 grainUV=vec2(553.+177.*along,109.+128.*grainWidth);
      vec3 endGrain=sampleBox(grainUV);
      grain=mix(grain,endGrain,.58);
     #endif
     float lighting=.40+max(0.,dot(n,normalize(vec3(-.5,.8,.95))))*.52+.31*max(0.,dot(n,normalize(vec3(1.,.21,.19))));
     float phase=r.x+.42*r.y+.12*r.z+.20*local.x+.18*local.y;
     float rimA=gaussian((phase-1.18)*4.2);
     float rimB=gaussian((phase+.28)*5.6);
     float fiber=clamp((grain.r-.097)*1.38,-.12,.32);
     float brush=.74+fiber+.04*noise;
     float bend=2.*min(abs(dir.z),1.-abs(dir.z));
     vec3 varnish=vec3(1.,.79,.55)*(.036*rimA+.032*rimB+.079*glancing);
     varnish+=vec3(1.,.74,.45)*bend*(.12+.58*rimA+.32*rimB+.15*abs(r.y));
     col=(grain*vec3(.93,.75,.64)*lighting+varnish*brush)*ao;
     #if PART==3
      float streak=gaussian((along+.164*depth+.20*r.y-.79)*8.);
      col+=vec3(.08,.048,.024)*streak*brush*ao;
      col*=.66+.34*smoothstep(-.42,-.23,depth);
      col*=mix(1.-.83*smoothstep(.265,.357,depth),1.,lift);
      col*=mix(.67,1.,lift);
     #elif PART==2
      col+=vec3(.30,.19,.093)*gaussian((depth-.124)*141.)*(.31+.83*rimA+.73*rimB);
      col*=.47+.53*smoothstep(.009,.085,depth);
     #elif PART==5
      col*=.51;
     #elif PART==6
      col*=.60;
     #endif
    #endif
    col=max(col,vec3(.0009));
    col=mix(col,1.-.24*exp(-(col-.76)/.24),step(vec3(.76),col));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }
  `
 });
}
const printed=boxFinish(0),insidePrint=boxFinish(1),veneer=boxFinish(2),wall=boxFinish(3),foot=boxFinish(4),back=boxFinish(5),insideRim=boxFinish(6);
const lining=material(0x160f0c,.89,.005,null,{envMapIntensity:.09});

// Swept box sections. Each ring turns a quarter circle at all four corners.
// Profile coordinates are the setback from the perimeter, depth and normal angle.
const bw=6.42,bh=4.68;
function surround(parent,w,h,radius,profile,finish){
 const pos=[],norm=[],idx=[],coords=[],shade=[];
 const steps=6,perimeter=4*(steps+1);
 for(let j=0;j<profile.length;j++){
  const [inset,z,ang,light=1]=profile[j],a=ang*pi/180;
  const r=Math.max(.008,radius-inset),sx=w/2-inset-r,sy=h/2-inset-r;
  for(let k=0;k<4;k++)for(let u=0;u<=steps;u++){
   const t=(k+u/steps)*pi/2,dx=Math.cos(t),dy=Math.sin(t);
   const x=(k===0||k===3?sx:-sx)+dx*r,y=(k<2?sy:-sy)+dy*r;
   const v=pos.length/3;
   pos.push(x,y,z);norm.push(dx*Math.cos(a),dy*Math.cos(a),Math.sin(a));
   coords.push(x/w+.5,y/h+.5);shade.push(light);
   if(j>0){
    const next=v-j*perimeter===perimeter-1?v-perimeter+1:v+1;
    idx.push(v-perimeter,next-perimeter,next,v-perimeter,next,v);
   }
  }
 }
 const shape=new T.BufferGeometry();
 for(const [name,values,n] of [['position',pos,3],['normal',norm,3],['uv',coords,2],['tint',shade,1]])
  shape.setAttribute(name,new T.Float32BufferAttribute(values,n));
 shape.setIndex(idx);
 return mesh(parent,shape,finish);
}
function deck(g,w,h,z,m,invert=false){
 const geo=new T.PlaneGeometry(w,h);
 geo.setAttribute('tint',new T.Float32BufferAttribute([1,1,1,1],1));
 const o=mesh(g,geo,m,0,0,z);
 if(invert)o.rotation.x=pi;
 return o
}
const hinge=group(caseSet,'힌지',0,bh/2,.407),lid=group(hinge,'덮개',0,-bh/2,0);
// A lip projects beyond the tray, with a fine, unlit join beneath it.
surround(lid,bw+.068,bh+.066,.054,[
 [.068,.001,-90,.55],[.023,.001,-90,.65],[.012,.003,-60,.86],
 [.004,.011,-29],[0,.021,-5],[0,.129,0],[.002,.140,19],[.008,.15,45],
 [.016,.155,69],[.026,.157,90],[.05,.157,90]
],veneer);
deck(lid,bw-.02,bh-.02,.1583,printed);
surround(lid,bw-.036,bh-.036,.046,[
 [.132,-.015,-90,.36],[.116,-.02,-118,.56],[.107,-.028,-138,.75],
 [.098,-.031,-100,.92],[.089,-.032,-90],[.029,-.032,-90],
 [.011,-.028,-64],[.003,-.021,-24],[0,-.013,-5],[0,.002,0,.62]
],insideRim);
deck(lid,bw-.244,bh-.244,-.017,insidePrint,true);
surround(caseSet,bw,bh,.048,[
 [.039,-.439,-90,.38],[.012,-.439,-68,.5],[.004,-.435,-45,.58],[0,-.425,-12,.62],
 [0,-.408,0,.9],[0,-.36,0,1],[0,.313,0],[0,.35,0,.87],[0,.366,8,.6],
 [.006,.374,35,.58],[.015,.378,80,.54],[.028,.378,90,.91],[.079,.378,90],
 [.087,.375,135],[.091,.366,168,.94],[.091,.35,180,.86],[.091,.26,180,.52],
 [.091,-.18,180,.25],[.091,-.356,180,.08]
],wall);
surround(caseSet,bw+.052,bh+.052,.053,[
 [.052,-.543,-90,.72],[.026,-.542,-88,.7],[.012,-.538,-61,.82],[.004,-.53,-32],
 [0,-.518,-8],[0,-.463,3],[.004,-.452,30],[.011,-.446,56],[.022,-.443,90,.85],
 [.045,-.441,125,.46],[.051,-.431,172,.28]
],foot);
deck(caseSet,bw-.035,bh-.035,-.54,back,true);
panel(caseSet,bw-.18,bh-.18,.12,lining,0,0,-.368,.018);
// A dark cloth spine and velvet strip conceal the join when the cover tips back.
panel(caseSet,bw-.195,.086,.056,lining,0,bh*.5-.133,.348,.02);
const fold=mesh(caseSet,new T.CylinderGeometry(.041,.041,bw-.16,24),lining,0,bh*.5-.037,.384);
fold.rotation.z=pi/2;

// Rounded sections of the black cradle and a pressed, seven-panel gold shell.
// Cross-sections are specified in the local (circumradius, axial height) plane.
function forms(high){
 const parts=[[],[]];
 function sheet(rows,which){
  const pos=[],norm=[],ao=[],ids=[],size=rows[0].length;
  for(let j=0;j<rows.length;j++)for(let i=0;i<size;i++){
   const [p,n,shade]=rows[j][i];
   pos.push(...p);norm.push(...n);ao.push(shade);
   if(j){
    const a=(j-1)*size+i,b=(j-1)*size+(i+1)%size;
    ids.push(a,b,b+size,a,b+size,a+size)
   }
  }
  parts[which].push({pos,norm,ao,ids})
 }
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 const polar=a=>V(Math.cos(a),Math.sin(a),0);
 const cos30=Math.cos(pi/6);
 // radius, height, angle of normal, local shadow, corner radius, slight crown
 function shell(which,profile){
  sheet(profile.map(([r,z,ang,shade=1,cr=.016,crown=0])=>{
   const row=[],theta=ang*pi/180;
   for(let s=0;s<6;s++){
    const a=pi/6+s*pi/3;
    const corner=Math.min(cr,r*.7),center=polar(a).multiplyScalar(r-corner/cos30);
    const n=high?6:2;
    for(let j=0;j<=n;j++){
     const d=polar(a-pi/6+pi/3*j/n);
     const pt=center.clone().addScaledVector(d,corner);pt.z=z;
     const normal=d.multiplyScalar(Math.cos(theta));normal.z=Math.sin(theta);
     normal.addScaledVector(pt,crown).normalize();
     row.push([pt,normal,shade])
    }
   }
   return row
  }),which)
 }
 const base=[
 [.0001,.005,-90,.34],[.421,.005,-90,.66],[.437,.008,-62,.77],[.447,.014,-35,.87],[.452,.022,-8,.95],
 [.452,.028,-2],[.453,.173,2],[.452,.18,14],[.449,.185,44],[.443,.188,80],[.431,.188,90,.82],
 [.428,.19,15,.42],[.428,.203,0,.58],[.426,.207,47,.68],[.422,.209,88,.84],
 [.392,.209,90,.8],[.388,.212,38,.82],[.387,.218,0],[.386,.224,24],[.382,.228,64],[.378,.229,92],
 [.354,.229,92],[.347,.227,128,.94],[.343,.222,165,.93],[.341,.211,180,.82],[.338,.136,184,.46],
 [.332,.122,214,.34],[.319,.114,247,.28],[.302,.112,270,.36],[.0001,.112,270,.16]];
 shell(0,high?base:base.filter((_,i)=>[0,1,4,6,8,10,13,16,18,22,25,28].includes(i)));
 const housing=[
 [.419,.204,-90,.33],[.437,.204,-90,.6],[.445,.205,-70,.64],[.45,.208,-39,.85],
 [.452,.212,-15,.94],[.453,.217,-3],[.453,.23,-1.7],[.453,.498,1.8],
 [.452,.507,6],[.45,.513,23],[.446,.516,51],[.442,.518,68,.91],
 [.274,.582,69,.72],[.265,.583,89,.5],[.001,.583,90,.54]];
 shell(1,high?housing:housing.filter((_,i)=>![2,4,6,8,10].includes(i)));
 if(high)shell(1,[[.001,.549,-90,.15],[.389,.503,-95,.28],[.413,.48,-157,.26],[.417,.212,-179,.36],[.419,.204,-151,.4]]);
 // Filleted trapezoids sit on six sloping shoulders. Each edge rolls over into a narrow recess.
 function jewel(corners,rad,axis,height,slope){
  const m=corners.length;
  const frames=corners.map(([x,y],i)=>{
   const v=V(x,y,0);
   const side=k=>V(...corners[(i+k+m)%m],0).sub(v).normalize();
   const out=side(1),back=side(-1),bisect=back.clone().add(out).normalize();
   const a=Math.atan2(back.x,-back.y),b=Math.atan2(-out.x,out.y);
   return {center:v.addScaledVector(bisect,rad/Math.sqrt(.5*(1-back.dot(out)))),a,b:b<a?b+tau:b};
  });
  const mid=corners.reduce((p,[x,y])=>p.add(V(x,y,0)),V(0,0,0)).divideScalar(m);
  const levels=high?[[0,-.006,0,.46],[.0005,.001,5,.68],[.0017,.005,19,.95],[.0038,.007,39,1],[.006,.009,60,1],[.009,.010,76,1],[.014,.011,86,1],[.023,.0118,89,1],[.027,.012,90,1,.02]]:
   [[0,-.006,0,.55],[.003,.007,39,1],[.011,.011,85,1],[.015,.012,90,1,.02]];
  const u=polar(axis),v=polar(axis+pi/2),zAxis=V(0,0,1);
  const Z=u.clone().multiplyScalar(slope).add(zAxis).normalize(),X=u.clone().addScaledVector(zAxis,-slope).normalize();
  sheet(levels.map(([inset,d,angle,shade,scale=1])=>{
   const row=[];
   const add=(p,n)=>{
    const vertex=mid.clone().lerp(p,scale);
    const P=u.clone().multiplyScalar(vertex.x).addScaledVector(v,vertex.y).addScaledVector(zAxis,height-slope*vertex.x+d);
    const cosa=Math.cos(angle*pi/180);
    const N=Z.clone().multiplyScalar(Math.sin(angle*pi/180)).addScaledVector(X,cosa*n.x).addScaledVector(v,cosa*n.y);
    N.addScaledVector(X,(vertex.x-mid.x)*.13).addScaledVector(v,(vertex.y-mid.y)*.18).normalize();
    row.push([P,N,shade])
   };
   for(const {center,a,b} of frames){
    const count=high?6:2;
    for(let k=0;k<=count;k++){
     const n=polar(mix(a,b,k/count));add(center.clone().addScaledVector(n,Math.max(.001,rad-inset*.58)),n)
    }
   }
   return row
  }).concat([frames.flatMap(()=>Array.from({length:high?7:3},()=>[u.clone().multiplyScalar(mid.x).addScaledVector(v,mid.y).addScaledVector(zAxis,height-slope*mid.x+.012),Z,1]))]),1)
 }
 for(let i=0;i<6;i++)jewel([[.231,-.128],[.383,-.216],[.383,.216],[.231,.128]],.024,i*pi/3,.688,.442);
 jewel(Array.from({length:6},(_,i)=>polar(pi/6+i*pi/3).multiplyScalar(.252).toArray().slice(0,2)),.039,0,.594,0);
 return parts.map(pieces=>{
  const pos=[],n=[],ids=[],ao=[];
  for(const p of pieces){
   const offset=pos.length/3;
   for(const v of p.ids)ids.push(offset+v);
   pos.push(...p.pos);n.push(...p.norm);ao.push(...p.ao)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setAttribute('occlusion',new T.Float32BufferAttribute(ao,1));geo.setIndex(ids);return geo
 })
}
const item=group(world,'한 환'),cap=group(item,'금빛 뚜껑');
const [baseGeo,capGeo]=forms(true);
mesh(item,baseGeo,lacquer);mesh(cap,capGeo,gilt);
const heroX=-.56,heroY=0,baseZ=-.298;
const [trayBase,trayCap]=forms(false);
const bases=new T.InstancedMesh(trayBase,lacquer,29),caps=new T.InstancedMesh(trayCap,gilt,29);
caseSet.add(bases,caps);
let k=0;
for(let row=0;row<5;row++)for(let col=0;col<6;col++){
 const x=(col-2.5)*.96-.08+((row%2)*.16),y=(2-row)*.854;
 if(row===2&&col===2)continue;
 const matrix=new T.Matrix4().makeRotationZ(.055*Math.sin(row*7+col*12));
 matrix.setPosition(x,y,baseZ);
 bases.setMatrixAt(k,matrix);caps.setMatrixAt(k++,matrix);
}
bases.castShadow=caps.castShadow=true;
// Map natural pressed fibres from the supplied product photograph, avoiding poles and seams.
const surface=tex.pill;
surface.wrapS=surface.wrapT=T.MirroredRepeatWrapping;
const resin=material(0xffffff,.67,.015,null,{envMapIntensity:.18});
resin.onBeforeCompile=shader=>{
 shader.uniforms.samplePhoto={value:surface};
 shader.vertexShader='varying vec3 localP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position;');
 shader.fragmentShader=`
 varying vec3 localP;
 uniform sampler2D samplePhoto;
 float albedoAt(vec3 p,vec3 k){
  vec3 uv=p*3.92+vec3(.55,.25,.4);
  return dot(k,vec3(texture2D(samplePhoto,uv.yz).g,texture2D(samplePhoto,uv.zx).g,texture2D(samplePhoto,uv.xy).g));
 }
 `+shader.fragmentShader.replace('#include <map_fragment>',`
  vec3 k=pow(abs(normalize(localP)),vec3(5.));k/=dot(k,vec3(1.));
  float a=albedoAt(localP,k);
  float h=albedoAt(localP*1.87+.14,k);
  float luma=.002+min(.115,.51*a+.21*h);
  diffuseColor.rgb=luma*mix(vec3(1.16,.89,.71),vec3(1.31,1.,.72),smoothstep(.016,.16,luma));
 `).replace('#include <normal_fragment_maps>',`
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  vec3 R1=cross(dy,normal),R2=cross(normal,dx);
  float det=dot(dx,R1);
  float height=.007*sqrt(a+.002)+.0035*sqrt(h+.002);
  normal=normalize(normal-sign(det)*(R1*dFdx(height)+R2*dFdy(height))/max(1e-8,abs(det)));
 `).replace('#include <opaque_fragment>',`
  vec3 viewRay=normalize(vViewPosition);
  float grazing=pow(1.-max(.0,dot(normal,viewRay)),2.8);
  float rim=pow(max(.0,dot(normal,normalize(vec3(.8,.69,-.25)))),3.);
  float glint=max(.0,dot(normal,normalize(vec3(-.55,.58,.79))));
  float spec=pow(glint,15.)*.037+pow(glint,58.)*.016;
  float diffuse=dot(normal,normalize(vec3(-.7,.64,.32)));
  float rough=clamp(.39+sqrt(a)*3.6+(h-.02)*4.,.35,1.75);
  outgoingLight=outgoingLight*(.53+.12*normal.y)+diffuseColor.rgb*(.19+.9*max(.0,diffuse));
  outgoingLight+=vec3(1.,.9,.78)*spec*rough+vec3(1.,.59,.27)*(.19*rim+.037*grazing)*rough;
  outgoingLight+=vec3(.069,.055,.036)*smoothstep(.098,.55,a)*(.29+max(.0,diffuse));
  #include <opaque_fragment>`);
};
const pill=mesh(item,new T.IcosahedronGeometry(.219,54),resin,0,0,.332);
pill.receiveShadow=false;
const pts=pill.geometry.attributes.position;
for(let i=0;i<pts.count;i++){
 const u=new T.Vector3().fromBufferAttribute(pts,i);
 const wave=f=>Math.sin(f*(u.x+u.z*.78))*Math.sin(f*(u.y+u.x*.44))*Math.cos(f*(u.z-u.y*.59));
 const s=1+.012*wave(31)+.006*wave(79)+.004*wave(147)+.003*wave(293);
 u.multiplyScalar(s);
 pts.setXYZ(i,u.x,u.y*.989,u.z)
}
const normals=pill.geometry.attributes.normal;
for(let i=0;i<pts.count;i++){
 const u=new T.Vector3().fromBufferAttribute(pts,i),n=u.clone().normalize();
 n.x+=Math.sin(u.y*114+u.z*46)*.059+Math.sin(u.x*321+u.y*102)*.022;
 n.y+=Math.cos(u.z*130+u.x*64)*.047+Math.sin(u.y*176-u.x*322)*.026;
 n.z+=Math.sin(u.x*90-u.y*83)*.032;
 n.normalize();normals.setXYZ(i,n.x,n.y,n.z);
}
const hemi=new T.HemisphereLight(0xfff7ff,0xb19c91,.98);scene.add(hemi);
function light(x,y,z,color,intensity){const l=new T.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);return l}
const key=light(-4,7,9,0xfff4e1,2.07);light(6,2,4,0xfff1df,.97);light(-3,5,-4,0xffce86,2.28);
key.castShadow=true;Object.assign(key.shadow.camera,{left:-6,right:6,top:7,bottom:-6,near:.2,far:30});key.shadow.camera.updateProjectionMatrix();key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0003;key.shadow.normalBias=.018;
// Softbox reflections only, so the lacquer and the metallic ink respond to rotation.
const studio=new T.Scene();studio.background=new T.Color(0x443732);
for(const [x,y,z,w,h,v] of [[-5,2,3,2.2,7,3],[-4,-1,2,.42,8,6],[2,1,-5,2.5,6,2],[5,-2,1,4,3,1.9],[-2,-3,-5,4,4,2.7],[1,-6,0,8,1,3.7],[0,3,5,3,2,2.3],[4,2,3,.5,5,3.2],[0,6,1,9,2,2.3],[3,-1,-4,2,6,2.6],[-3,-3,1,5,.25,1.1]]){
 let o=mesh(studio,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(v,v*.925,v*.87),side:T.DoubleSide}),x,y,z);o.lookAt(0,0,0)
}
const pm=new T.PMREMGenerator(renderer),env=pm.fromScene(studio,.04,.1,30);scene.environment=env.texture;pm.dispose();
let W=0,H=0;
function render(p,m,yaw,pitch){
 const w=innerWidth,h=innerHeight;
 if(w!==W||h!==H){W=w;H=h;renderer.setPixelRatio(Math.min(2.6,Math.max(1.75,devicePixelRatio),2340/Math.max(w,h)));renderer.setSize(w,h,false)}
 const f=(a,b)=>{let t=sat((p-a)/(b-a));return t*t*(3-2*t)};
 const A=f(.02,.97),B=f(1.04,1.99),C=f(2.04,2.97),exit=f(3.12,3.9);
 const lift=f(1.045,1.46),away=f(1.285,1.74),open=f(2.02,2.7),rise=f(2.28,2.94);
 inTray.value=1-f(1.06,1.49);opening.value=open;lightPhase.value=.028*Math.sin(p*pi);
 coverShade.value=f(.16,.795);lidLift.value=f(.16,.34);hinge.rotation.x=-1.92*f(.16,.985);
 caseSet.position.set(-3.2*away,-8*away,-6*away);caseSet.scale.setScalar(1-.6*away);caseSet.rotation.z=.12*away;caseSet.visible=away<1;
 item.position.set(heroX,heroY,baseZ+1.49*lift);item.rotation.z=B*.91+.38*C;
 cap.position.set(-.01*C,0,.902*open+.26*C);
 cap.rotation.z=-.77*open;
 pill.position.set(-.054*rise,-.033*rise,.332+.442*rise);pill.scale.setScalar(1+.32*rise+exit*.32);
 pill.rotation.set(.32*rise,.78*rise,0);
 const rx=-.322-.668*A+.09*B-.32*C,ry=-.625+.375*A+.34*B-.23*C,rz=.085-.14*A-.01*B+.13*C;
 stage.rotation.set(rx+pitch,ry+yaw,rz,'YXZ');
 const focus=f(1.04,1.65);
 world.position.set(-heroX*focus,-2.07*A*(1-focus),-1.34*A*(1-focus)-focus*(item.position.z+.31+.465*C));
 const targetX=m?.5+.04*A-.04*B:.701-.404*A+.405*B+.06*exit;
 const targetY=m?.596-.219*A+.024*B-.002*C-.05*exit:.485+.006*A-.001*B+.01*C-.12*exit;
 const aspect=w/h;
 const views=m?[Math.max(13.8,8/aspect),Math.max(19.75,8.91/aspect),Math.max(2.61,1.31/aspect),Math.max(4.47,1.73/aspect)]:[Math.max(9,13.8/aspect),Math.max(11.96,15.2/aspect),Math.max(1.68,2.16/aspect),Math.max(2.89,2.85/aspect)];
 const zoom=1-Math.pow(1-f(1.245,1.99),2.1);
 let view=views[0]+A*(views[1]-views[0])+zoom*(views[2]-views[1])+C*(views[3]-views[2]);
 view*=1+.135*Math.sin(A*pi)-exit*.36;
 camera.position.z=24;camera.fov=360/pi*Math.atan(view/48);camera.aspect=aspect;
 camera.setViewOffset(w,h,(.5-targetX)*w,(.5-targetY)*h,w,h);camera.updateProjectionMatrix();
 renderer.render(scene,camera);
 // Project the contact edge, including the offset frustum and drag rotation.
 const ground=document.querySelector('.floor');
 if(p<1.4||p>1.69){
  const box=p<1.4, model=box?caseSet:item;
  const project=(x,y,z)=>{
   const pt=new T.Vector3(x,y,z).applyMatrix4(model.matrixWorld).project(camera);
   return {x:(pt.x+1)*.5*w,y:(1-pt.y)*.5*h};
  };
  let left,right,outline;
  ground.classList.toggle("hex",!box);
  if(box){
   const end=x=>[project(x,-bh/2,-.54),project(x,-bh/2,.38)].sort((a,b)=>b.y-a.y)[0];
   left=end(-bw/2);right=end(bw/2);
  }else{
   const base=Array.from({length:6},(_,i)=>{
    const angle=pi/6+i*pi/3;
    return project(.45*Math.cos(angle),.45*Math.sin(angle),.008);
   });
   outline=base;
   const y=Math.max(...base.map(v=>v.y));
   left={x:Math.min(...base.map(v=>v.x)),y};right={x:Math.max(...base.map(v=>v.x)),y};
  }
  const span=Math.hypot(right.x-left.x,right.y-left.y);
  const depth=span*(box?.053:.12);
  if(outline){
   const points=outline.map(pt=>[pt.x-(left.x+.08*span),pt.y-left.y+depth*.76+2].map(n=>n+"px").join(" "));
   ground.style.setProperty("--base","polygon("+points.join(",")+")");
  }
  Object.assign(ground.style,{left:(left.x+right.x)*.5+'px',top:((left.y+right.y)*.5-depth*.26)+'px',width:span*(box?1:.84)+'px',height:depth+'px',transform:'rotate('+Math.atan2(right.y-left.y,right.x-left.x)+'rad)'});
 }

}
return render;
}
