/* A deterministic fracture mesh. Both the scroll scene and the faster work
   shots use the same timeline, so scrubbing backwards reassembles the pane. */
window.createImpactGlass = function createImpactGlass(seed) {
  'use strict';
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const tau=Math.PI*2, cos=Math.cos, sin=Math.sin, abs=Math.abs;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=(a,b,t)=>{const f=clamp((t-a)/(b-a));return f*f*(3-2*f)};
  const radial=(a,d)=>[cos(a)*d,sin(a)*d];
  const faces=[],threads=[],chips=[];
  const spokes=19, rings=[], angles=[];
  for(let j=0;j<spokes;j++)angles.push((j+rand()*.61)*tau/spokes);
  for(const radius of [.005,.015,.036,.073,.133,.219,.339,.52]){
    rings.push(angles.map(a=>radial(a+(rand()-.5)*.112,radius*(.82+rand()*.35))));
  }
  function splinter(points){
    const x=points.reduce((s,v)=>s+v[0],0)/points.length;
    const y=points.reduce((s,v)=>s+v[1],0)/points.length;
    const d=Math.hypot(x,y), az=Math.atan2(y,x)+(rand()-.5)*.93;
    const axis=tau*rand(),size=Math.max(...points.map(([u,v])=>Math.hypot(u-x,v-y)));
    faces.push({
      x,y,d,size,
      verts:points.map(([u,v])=>[u-x,v-y]),
      ux:cos(axis),uy:sin(axis),roll:(rand()-.5)*3.9,rate:(rand()-.5)*14,
      vx:cos(az),vy:sin(az)-rand()*.32,force:.13+rand()*.49+.12/(.9+d),
      depth:rand()*.81+.05,thick:Math.min(.003,size*.085)*(.48+rand()),
      delay:.118+rand()*.071+d*.21, tint:rand(),phase:rand()*tau
    });
  }
  // Shared endpoints leave continuous concentric cracks before separation.
  for(let k=1;k<rings.length;k++)for(let j=0;j<spokes;j++){
    const n=(j+1)%spokes;
    const a=rings[k-1][j],b=rings[k][j],c=rings[k][n],d=rings[k-1][n];
    if(rand()<.44){
      if(rand()<.5){splinter([a,b,c]);splinter([c,d,a])}
      else{splinter([a,b,d]);splinter([b,c,d])}
    }else splinter([a,b,c,d]);
  }
  faces.sort((a,b)=>a.depth-b.depth);
  // Small staggered fault lines run ahead of the larger broken facets.
  for(let j=0;j<spokes;j++){
    let [x,y]=rings[0][j];
    for(let k=1;k<=12;k++){
      const [endX,endY]=k<rings.length?rings[k][j]:radial(angles[j]+(rand()-.5)*.063,.53+.10*(k-rings.length));
      const dist=Math.hypot(endX-x,endY-y);
      const steps=3+Math.ceil(dist*46);
      let u=x,v=y;
      for(let i=1;i<=steps;i++){
        const f=i/steps, jitter=i===steps?0:(rand()-.5)*dist*.096;
        const p=x+(endX-x)*f+jitter,q=y+(endY-y)*f-jitter*.68;
        const r=Math.hypot(u,v);
        threads.push([u,v,p,q,r,.38+rand()*.62]);
        if(rand()<.29){
          let b=u,c=v;
          const a=angles[j]+(rand()>.5?.62:-.85);
          for(let s=0;s<4;s++){
            const length=(.002+.02*k/12)*rand(), direction=a+(rand()-.5)*.98;
            const m=b+cos(direction)*length,n=c+sin(direction)*length;
            threads.push([b,c,m,n,r+s*.006,rand()*.37]);
            b=m;c=n;
          }
        }
        u=p;v=q;
      }
      x=endX;y=endY;
    }
  }
  for(let i=0;i<352;i++){
    const a=rand()*tau,v=.03+.77*rand()**2;
    chips.push({x:v*cos(a),y:v*sin(a),v,rotation:rand()*tau,size:rand()**3,
      scale:rand(),delay:rand()*.148,glow:rand()});
  }
  function flare(ctx,x,y,r,alpha){
    if(alpha<=0||r<.1)return;
    ctx.save();ctx.translate(x,y);ctx.globalAlpha*=alpha;
    const hot=ctx.createRadialGradient(0,0,0,0,0,r);
    hot.addColorStop(0,'#ffffff');hot.addColorStop(.18,'#c9f3ff89');
    hot.addColorStop(.43,'#65c9ef32');hot.addColorStop(1,'#5acaff00');
    ctx.fillStyle=hot;ctx.fillRect(-r,-r,r*2,r*2);
    ctx.rotate(-.19);
    const line=ctx.createLinearGradient(-r*1.5,0,r*1.5,0);
    line.addColorStop(0,'#85d5ff00');line.addColorStop(.5,'white');line.addColorStop(1,'#85d5ff00');
    ctx.fillStyle=line;ctx.fillRect(-r*1.5,-.57,r*3,1.14);
    ctx.rotate(.5*Math.PI);ctx.scale(.55,.8);ctx.fillRect(-r*1.5,-.53,r*3,1.06);
    ctx.restore();
  }
  function fractureLines(c,D,t){
    const reach=smooth(0,.205,t), fade=1-smooth(.125,.39,t);
    if(!fade)return;
    c.save();c.scale(D,D);c.lineCap='round';
    for(let pass=0;pass<3;pass++){
      c.beginPath();
      for(const [u,v,x,y,d,light] of threads){
        if(d>reach||light<pass*.38)continue;
        if(d<.16&&(t-.145)>d*.46)continue;
        c.moveTo(u,v);c.lineTo(x,y);
      }
      c.lineWidth=[1.9,.97,.5][pass]/D;
      c.strokeStyle=['#040a13','#d1f1ff','#ffffff'][pass];
      c.globalAlpha=fade*[.5,.63,.91][pass];
      c.stroke();c.translate(-.47/D,-.47/D);
    }
    c.globalAlpha=fade;
    const core=c.createRadialGradient(0,0,.001,0,0,.095);
    core.addColorStop(0,'#ffffff');core.addColorStop(.11,'#fffefacf');core.addColorStop(.26,'#dbf5ffaa');core.addColorStop(1,'#baddff00');
    c.fillStyle=core;c.fillRect(-.1,-.1,.2,.2);
    c.restore();
  }

  // Calculate a basis for a tumbling slab. The narrow side faces keep their
  // own thickness, even when the front has rotated completely out of view.
  function drawFace(c,s,D,t,tex,originX,originY,width,height){
    const reveal=smooth(s.d*.22,s.d*.22+.05,t);
    const u=clamp((t-s.delay)/(1-s.delay));
    const opacity=reveal*(1-smooth(.44+.09*s.depth,.94,t))*(1-smooth(.22,.58,s.d)*.9);
    if(opacity<.012)return;
    const kick=u*(1.64-.64*u);
    const scale=1/(1-.79*kick*s.depth);
    const x=(s.x+s.vx*s.force*kick)*scale*D;
    const y=(s.y+s.vy*s.force*kick+.32*u*u)*scale*D;
    const r=D*scale*s.size;
    if(x+originX<-r||y+originY<-r||x+originX>width+r||y+originY>height+r)return;
    const a=s.roll*kick, b=s.rate*kick;
    const cs=cos(a),sn=sin(a),h=cos(b),l=sin(b);
    const p=s.ux,q=s.uy,k=1-h;
    const m=h+k*p*p,n=k*p*q,o=h+k*q*q;
    const ax=(m*cs-n*sn)*D*scale,ay=(m*sn+n*cs)*D*scale;
    const bx=(n*cs-o*sn)*D*scale,by=(n*sn+o*cs)*D*scale;
    const nx=l*(q*cs+p*sn),ny=l*(q*sn-p*cs);
    const ex=nx*s.thick*D*scale,ey=ny*s.thick*D*scale;
    const pts=s.verts.map(([vx,vy])=>{
      const depth=1/(1-(p*vy-q*vx)*l*scale*.9);
      return [(ax*vx+bx*vy)*depth,(ay*vx+by*vy)*depth];
    });
    const glint=Math.max(0,cos(3.1*nx+ny*2.3+s.phase))**15;
    const fresnel=(1-abs(h))**2;
    const weight=.15+.85*smooth(0,.115,u);
    const light=opacity*weight;
    c.save();c.translate(x,y);c.lineJoin='round';
    const path=new Path2D();
    pts.forEach(([a,b])=>path.lineTo(a,b));path.closePath();
    if(abs(ex)+abs(ey)>.25){
      for(let j=0;j<pts.length;j++){
        const [x1,y1]=pts[j],[x2,y2]=pts[(j+1)%pts.length];
        if((x2-x1)*ey-(y2-y1)*ex<0)continue;
        c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);
        c.lineTo(x2+ex,y2+ey);c.lineTo(x1+ex,y1+ey);c.closePath();
        c.fillStyle=j%2?'#6d99aa':'#daefff';c.globalAlpha=light*(.55+glint*.42);c.fill();
        c.strokeStyle='#101e28';c.lineWidth=.57;c.stroke();
      }
    }
    if(tex&&r>5&&abs(h)>.07){
      c.save();c.clip(path);c.globalAlpha=light*(.64-.28*fresnel);
      c.rotate(a*.48);
      const sample=tex.width;
      const crop=Math.min(sample*.86,Math.max(24,sample*s.size*3.95));
      const sx=clamp(.5+s.x*.8+.36*nx),sy=clamp(.5+s.y*.8+.36*ny);
      c.drawImage(tex,(sample-crop)*sx,(sample-crop)*sy,crop,crop,-1.32*r,-1.32*r,2.64*r,2.64*r);
      c.restore();
    }
    // Cold edge reflection, a moving narrow light source and a dark back face.
    const gx=cos(s.phase+b)*r,gy=sin(s.phase+b)*r;
    const sheen=c.createLinearGradient(-gx,-gy,gx,gy);
    const band=.47+.23*sin(2*a+b+s.phase);
    sheen.addColorStop(0,'#d3edffa2');
    sheen.addColorStop(band-.055,h<0?'#0c192ec7':'#1b2c3c39');
    sheen.addColorStop(band,s.tint>.94?'#f3ffaeef':'#f2fbffcb');
    sheen.addColorStop(band+.045,'#a4d9ff41');
    sheen.addColorStop(.84,'#17223268');
    sheen.addColorStop(1,'#a8ddffae');
    c.globalAlpha=light*(.58+.42*glint);c.fillStyle=sheen;c.fill(path);
    if(glint>.045||fresnel>.3){
      c.globalAlpha=light*(.5*glint+.32*fresnel);c.fillStyle='#e1faff';c.fill(path);
    }
    c.globalAlpha=opacity*(.62+.34*glint);
    c.lineWidth=Math.max(.52,Math.min(1.6,D*.0012*scale));
    c.strokeStyle='#142838';c.stroke(path);
    c.translate(-.54,-.62);
    c.strokeStyle=s.tint>.97?'#fbfdbd':'#deefff';c.lineWidth=.5+.88*glint;c.stroke(path);
    if(glint>.48&&u>.01&&r>6)flare(c,pts[0][0],pts[0][1],Math.min(22,r*.44),glint);
    c.restore();
  }

  function drawChips(c,D,t){
    c.save();
    for(const s of chips){
      const u=clamp((t-s.delay)*1.19);
      if(!u||u===1)continue;
      const energy=u*(2-u);
      const x=s.x*energy*D, y=(s.y*energy+u*u*(.13+.17*s.scale))*D;
      const radius=(.001+s.size*.014)*D*(.55+u);
      const spin=cos(16*u+s.rotation);
      const dx=cos(s.rotation+u*7)*radius,dy=sin(s.rotation+u*7)*radius;
      c.globalAlpha=(1-smooth(.43,1,u))*(.42+.55*abs(spin));
      c.fillStyle=s.glow>.92?'#fcffbf':spin>0?'#eefbff':'#8cb4d7';
      c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);
      c.lineTo(x+dx*.2-dy*.48*spin,y+dy*.2+dx*.48*spin);c.fill();
      if(s.size>.69&&spin>.94)flare(c,x,y,7*s.scale+2,1);
    }
    c.restore();
  }
  return function render(c,{w,h,x=w/2,y=h/2,time,texture}){
    if(time<=0||time>=1)return;
    const D=Math.min(1280,Math.max(Math.min(w,h)*.94,Math.min(w,h)*.55+Math.max(w,h)*.18));
    c.save();c.translate(x,y);
    fractureLines(c,D,time);
    for(const s of faces)drawFace(c,s,D,time,texture,x,y,w,h);
    drawChips(c,D,time);
    c.restore();
  };
};
