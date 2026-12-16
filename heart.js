'use strict';
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d',{alpha:false});
const audio=document.querySelector('audio'),button=document.querySelector('button');
const layer=document.createElement('canvas'), g=layer.getContext('2d');
const PI=Math.PI, sin=Math.sin, cos=Math.cos;
const clamp=x=>Math.max(0,Math.min(1,x));
function ease(a,b,x){const v=clamp((x-a)/(b-a));return v*v*(3-2*v)}
let w,h,dpr,size,res,mode='ready',start=0,drag=0,target=0;
let seed=115;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const dust=Array.from({length:145},()=>[random(),random(),random(),random()]);
const hearts=Array.from({length:48},(_,i)=>[(i%6+random())/6,(Math.floor(i/6)+random())/8,random(),i%5===0?'#ff9154':i%3?'#ff3058':'#ff789b',random()]);
const icon=new Path2D('M0 6 C-2 4 -7 1 -7 -3 C-7 -7 -2 -8 0 -4 C2 -8 7 -7 7 -3 C7 1 2 4 0 6Z');
// Sample an arched, gently twisted ribbon in space, resampled by distance.
const path=[];
function segment(a,b,f,j){
 for(let i=0;i<=160;i++){
  if(i===0&&path.length)continue;
  const u=i/160,v=1-u;
  const [x,y,z]=a.map((k,m)=>k*v**3+3*b[m]*v*v*u+3*f[m]*u*u*v+j[m]*u**3);
  const p=path.at(-1);
  path.push({x,y,z,s:p?p.s+Math.hypot(x-p.x,y-p.y,z-p.z):0});
 }
}
segment([0,-94,10],[12,-280,52],[257,-236,30],[218,-65,-8]);
segment([218,-65,-8],[204,4,-44],[75,92,-27],[0,196,22]);
segment([0,196,22],[-75,92,54],[-204,4,20],[-218,-65,-7]);
segment([-218,-65,-7],[-257,-236,-32],[-12,-280,-15],[0,-94,10]);
const length=path.at(-1).s;
const halo=document.createElement('canvas');halo.width=halo.height=240;
const blur=halo.getContext('2d');
const spine=[];
for(let i=0,j=1;i<=620;i++){
 const s=length*i/620;
 while(j<path.length-1&&path[j].s<s)j++;
 const a=path[j-1],b=path[j],v=(s-a.s)/(b.s-a.s);
 spine.push(['x','y','z'].map(k=>a[k]+(b[k]-a[k])*v));
}
// Cue times relative to the actual soundtrack, excluding the editor footage.
const cues=[[0,0],[.53,0],[1.08,.046],[2.65,.216],[3.55,.311],[4.24,.394],[5.82,.50],[7.4,.697],[8.96,.92],[9.74,1],[12.2,1]];
function progress(t){
 let i=1;while(i<cues.length-1&&t>cues[i][0])i++;
 const [a,x]=cues[i-1],[b,y]=cues[i],u=clamp((t-a)/(b-a));
 return x+(y-x)*(.85*u+.15*ease(0,1,u));
}
const beats=[.888,2.004,2.58,3.168,3.672,4.248,4.812,5.364,5.928,6.48,6.804,7.596,8.172,8.712,9.84,10.404,10.956,11.508,12.072];
function pulse(t){let p=0;for(const b of beats)if(t>b)p+=Math.exp(-9*(t-b))*sin(16*(t-b));return p}
// Horizontal lines of real glyphs, pre-rendered at high density. Spaces stay transparent.
const type=document.createElement('canvas');type.width=2400;type.height=2400;
const ink=type.getContext('2d');ink.scale(4,4);
ink.font='bold 7.3px "Times New Roman",serif';ink.textBaseline='middle';
for(let row=0;row<75;row++){
 const line='I LOVE YOU  '.repeat(17);
 ink.fillStyle=['#ff758a','#ffb1b5','#ff8d97','#ffced0'][row%4];
 ink.fillText(line,-(row%4)*9,4+8*row);
}
function resize(){
 w=innerWidth;h=innerHeight;dpr=Math.min(3,devicePixelRatio||1,2200/Math.max(w,h));
 canvas.width=w*dpr;canvas.height=h*dpr;size=Math.min(w*.92,h*.86);
 res=Math.min(2.35,Math.max(1.35,size*dpr/510));
 layer.width=layer.height=Math.round(600*res);
}
resize();addEventListener('resize',resize);
function ribbon(t,q,yaw,light){
 g.setTransform(res,0,0,res,300*res,300*res);g.clearRect(-300,-300,600,600);
 if(q<=0)return;
 const points=[];
 const n=Math.ceil(q*620);
 for(let i=0;i<=n;i++){
  const u=i/620,[x,y,z]=spine[i],wave=sin(4*PI*u+t*1.28);
  const depth=z+wave*9-x*sin(yaw),k=1200/(1200-depth);
  points.push({x:(x*cos(yaw)+z*sin(yaw))*k,y:(y+depth*.045)*k,r:k*(21+3*wave+2*cos(10*PI*u+t)),depth});
 }
 const edge=[],other=[];
 for(let i=0;i<=n;i++){
  const p=points[i],a=points[Math.max(0,i-2)],b=points[Math.min(n,i+2)];
  const angle=Math.atan2(b.y-a.y,b.x-a.x),dx=-sin(angle)*p.r,dy=cos(angle)*p.r;
  edge.push([p.x+dx,p.y+dy]);other.push([p.x-dx,p.y-dy]);
 }
 const mask=new Path2D();mask.moveTo(...edge[0]);
 for(const e of edge)mask.lineTo(...e);
 const tip=points[n],base=points[0];
 mask.arc(tip.x,tip.y,tip.r,Math.atan2(edge[n][1]-tip.y,edge[n][0]-tip.x),Math.atan2(other[n][1]-tip.y,other[n][0]-tip.x),true);
 for(const e of other.reverse())mask.lineTo(...e);
 mask.arc(base.x,base.y,base.r,Math.atan2(other[n][1]-base.y,other[n][0]-base.x),Math.atan2(edge[0][1]-base.y,edge[0][0]-base.x),true);
 mask.closePath();
 g.save();g.clip(mask,'nonzero');
 // Slight curvature and drift across each row, with brighter near-facing folds.
 for(let row=-32;row<=31;row++){
  const y=row*8,shift=4*sin(y*.045+t*.95)+1.6*t;
  g.globalAlpha=.85+.15*cos(y*.047-t*1.45);
  g.drawImage(type,0,(y+296)*4,2400,32,-300+shift,y-4,600,8);
 }
 g.globalAlpha=1;g.globalCompositeOperation='source-atop';
 const grad=g.createLinearGradient(-220,-195,180,175);
 for(let i=0;i<=20;i++)grad.addColorStop(i/20,'rgba(212,0,39,'+(.24+.21*sin(i*1.15-t*1.44))+')');
 g.fillStyle=grad;g.fillRect(-300,-300,600,600);
 g.restore();
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,q*80);
 const alpha=c.globalAlpha;
 // Render the light at low resolution, then composite the full-resolution glyphs.
 blur.setTransform(.4,0,0,.4,120,120);blur.clearRect(-300,-300,600,600);
 blur.fillStyle='#ff1639';blur.shadowColor='#ff1436';blur.shadowBlur=9;
 blur.filter='blur(3px)';blur.fill(mask);blur.shadowBlur=0;blur.filter='none';
 c.globalAlpha=alpha*(.26+light*.09);c.drawImage(halo,-300,-300,600,600);
 c.globalAlpha=alpha;c.drawImage(layer,-300,-300,600,600);
 if(q<1){
  const r=36,glow=c.createRadialGradient(tip.x,tip.y,1,tip.x,tip.y,r);
  glow.addColorStop(0,'#ff9d91aa');glow.addColorStop(1,'#ff103300');
  c.fillStyle=glow;c.fillRect(tip.x-r,tip.y-r,r*2,r*2);
 }
 c.restore();
}
function background(t,zoom,beat){
 c.setTransform(dpr,0,0,dpr,0,0);
 const haze=c.createRadialGradient(w/2,h/2,0,w/2,h/2,size*.83);
 haze.addColorStop(0,'#17050f');haze.addColorStop(.63,'#090208');haze.addColorStop(1,'#030104');
 c.fillStyle=haze;c.fillRect(0,0,w,h);
 for(const [x,y,z,r] of dust){
  c.globalAlpha=.28+.23*sin(5*r+t*1.1);c.fillStyle='#ff91ad';
  c.fillRect(x*w,(y*h+h-t*(2+z*3))%h,1.35*z+.32,1.35*z+.32);
 }
 for(const [x,y,z,col,r] of hearts){
  const k=1+zoom*(.10+z*.24);
  const X=w/2+((x-.5)*w+sin(t*.55+r*10)*17)*k;
  const Y=h/2+(((y*(h+80)-t*(6+12*z)+2*(h+80))%(h+80))-h/2-40)*k;
  const fade=clamp((Math.hypot((X-w/2)/size,(Y-h/2)/size)-.20)*9);
  c.save();c.translate(X,Y);c.rotate(.4*sin(t+r*8));
  const scale=(.42+z*.61)*size/410*(1+.18*beat);
  c.scale(scale,scale);c.globalAlpha=(.48+.4*z)*(.08+.92*fade);
  c.shadowColor=col;c.shadowBlur=scale*dpr*8;
  c.fillStyle=c.strokeStyle=col;c.lineWidth=1.85;
  if(r>.5)c.fill(icon);else c.stroke(icon);c.restore();
 }
 c.globalAlpha=1;
}
function label(opacity,beat){
 c.save();c.globalAlpha=opacity;
 c.textAlign='center';c.textBaseline='middle';c.font='bold 39px Georgia,"Times New Roman",serif';
 c.fillStyle='#fff2f6';c.shadowColor='#ff3882';
 c.shadowBlur=22*size*dpr/500;c.fillText('LOVE YOU.',0,-1);
 c.shadowBlur=(6+beat*3)*size*dpr/500;c.fillText('LOVE YOU.',0,-1);c.restore();
}
function render(t,now,ready){
 const q=ready?1:progress(t),push=ready?1:ease(2.93,4.59,t);
 const beat=ready?Math.pow(Math.max(0,sin(t*3)),6):pulse(t);
 background(now,push,beat);
 const scale=size/500*(.57+.43*push)*(1+.033*beat);
 c.translate(w/2,h*.5);c.scale(scale,scale);
 const yaw=.11*sin(.85*t)+.07*cos(1.28*t)+drag;
 ribbon(t,q,yaw,beat);
 if(ready||t>2.78)label(ready?1:ease(2.78,3.32,t),beat);
}
let last=0,pausedAt=0;
function frame(ms){
 requestAnimationFrame(frame);
 if(document.hidden||ms-last<1000/60-1)return;
 last=ms;drag+=(target-drag)*.13;
 const t=mode==='audio'?audio.currentTime:mode==='silent'?(ms-start)/1000:mode==='done'?12.16:ms/1000;
 if(mode==='silent'&&t>12.16)finish();
 render(t,ms/1000,mode==='ready');
}
function finish(){
 mode='done';button.hidden=false;
 button.querySelector('span').textContent='Replay';button.setAttribute('aria-label','Replay');
}
audio.onended=finish;
function silent(){mode='silent';start=performance.now()-audio.currentTime*1000}
audio.onerror=()=>{if(mode==='audio')silent()};
button.onclick=()=>{
 button.hidden=true;audio.currentTime=0;mode='audio';target=0;
 audio.play().catch(silent);
};
let anchor;
canvas.onpointerdown=e=>{anchor=e.clientX;canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(anchor!=null)target=Math.max(-.62,Math.min(.62,(e.clientX-anchor)*2/w))};
canvas.onpointerup=canvas.onpointercancel=()=>{anchor=null;target=0};
document.addEventListener('visibilitychange',()=>{
 if(mode==='audio'){
  if(document.hidden)audio.pause();else audio.play().catch(silent);
 }else if(mode==='silent'){
  if(document.hidden)pausedAt=performance.now();else start+=performance.now()-pausedAt;
 }
});
requestAnimationFrame(frame);
