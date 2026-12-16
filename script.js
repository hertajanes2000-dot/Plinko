const PAUSE = 30;           
const FALL_TIME = 30;      
const LEFT_CAP = 29, RIGHT_CAP = 30;
const M = [[0.8578143360752056, -0.09687106461300007, 270.0], [0.0, 0.6489392618424877, 90.0], [0.0, -9.687106461300009e-05, 1.0]];
const PEGS = [[183, 323], [369, 323], [276, 546], [369, 546], [648, 546], [555, 546], [512, 602], [419, 602], [233, 602], [462, 546], [555, 323], [183, 546], [648, 323], [504, 936], [605, 602], [411, 936], [411, 825], [597, 936], [690, 825], [276, 323], [318, 825], [551, 992], [690, 936], [179, 992], [504, 825], [559, 769], [318, 936], [187, 769], [601, 379], [597, 825], [225, 936], [225, 825], [272, 992], [466, 769], [694, 379], [415, 379], [326, 602], [373, 769], [698, 602], [280, 658], [652, 769], [183, 435], [508, 379], [462, 323], [322, 379], [644, 992], [605, 713], [419, 714], [229, 379], [512, 713], [187, 658], [601, 490], [230, 490], [323, 490], [369, 435], [508, 490], [272, 880], [365, 880], [698, 714], [555, 435], [280, 769], [179, 880], [694, 490], [551, 880], [458, 880], [652, 658], [416, 490], [648, 435], [644, 880], [559, 658], [373, 658], [462, 435], [466, 658], [233, 713], [326, 713], [276, 435]];
const R = 13, PEG_R = 17, G = 900;
const ctx = document.getElementById('c').getContext('2d');
const bg = new Image(); bg.src = 'taust.jpg';
function pt(x,y){ x*=2; y*=2; const w=M[2][0]*x+M[2][1]*y+M[2][2];
  return [(M[0][0]*x+M[0][1]*y+M[0][2])/w, (M[1][0]*x+M[1][1]*y+M[1][2])/w]; }
let balls, seq, n, phase, t;
// Kell: iga minuti :30 hakkab ketas kukkuma ja jõuab täisminutil alla.
let hourStart, lastNow;
const spawnTime = k => hourStart + (k*60 + PAUSE)*1000;

function reset(){
  seq=[...Array(LEFT_CAP).fill('L'),...Array(RIGHT_CAP).fill('R')];
  for(let i=seq.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[seq[i],seq[j]]=[seq[j],seq[i]];}
  seq.push('M'); balls=[]; n=0; piles={L:[],R:[]}; phase='fill'; t=0;
  const d=new Date(); d.setMinutes(0,0,0); hourStart=d.getTime(); lastNow=Date.now();
  // selle tunni juba möödunud minutid on kohe all
  while(n<LEFT_CAP+RIGHT_CAP && Date.now()>=spawnTime(n)+FALL_TIME*1000){
    const s=seq[n], [x,y]=landing(s);
    balls.push({s, x, y, gx:x, gy:y, state:'rest', col:COL[n%4], rot:Math.random()*7});
    n++;
  }
}
const COL=['#b88a55','#8e2f28','#e9e2d0','#8b8a86'];
let piles;

function landing(side){
  const [a,b]= side==='L' ? [125,333] : [542,745], D=2*R+2, pile=piles[side];
  let best=null;
  for(let k=0;k<4;k++){
    const x=a+Math.random()*(b-a); let y=1095-Math.random()*4;
    for(const [px,py] of pile){ const dx=Math.abs(px-x); if(dx<D) y=Math.min(y,py-Math.sqrt(D*D-dx*dx)); }
    if(!best || y>best[1]) best=[x,y];
  }
  pile.push(best); return best;
}
function step(p,dt){
  p.vy+=G*dt; p.vx+=((p.tx-p.x)*6-p.vx*3)*dt;
  p.x+=p.vx*dt; p.y+=p.vy*dt;
  for(const [gx,gy] of PEGS){
    const dx=p.x-gx, dy=p.y-gy, d=Math.hypot(dx,dy), m=R+PEG_R;
    if(d<m && d>0){ const nx=dx/d, ny=dy/d, v=p.vx*nx+p.vy*ny;
      p.x=gx+nx*m; p.y=gy+ny*m;
      if(v<0){ p.vx-=1.45*v*nx; p.vy-=1.45*v*ny; p.vx+=(Math.random()-.5)*30; } }
  }
  p.x=Math.max(125,Math.min(745,p.x));
}

function path(s){
  for(;;){
    const p={x:300+Math.random()*270, y:170, vx:(Math.random()-.5)*40, vy:0,
      tx: s==='L'?150+Math.random()*160 : s==='R'?565+Math.random()*160 : 437}, pts=[[p.x,p.y]];
    for(let i=1;i<3600 && p.y<=975;i++){ step(p,1/300); if(i%3===0) pts.push([p.x,p.y]); }
    if(p.y>975){ pts.push([p.x,p.y]); return pts; }
  }
}
function spawn(){
  const s=seq[n], pts=path(s);
  balls.push({s, pts, x:pts[0][0], y:pts[0][1], born:spawnTime(n), state:'fall', col:COL[n%4], rot:Math.random()*7});
  n++;
}
function update(dt){
  // kui kell hüppab (nt Pi saab pärast käivitust õige aja), loe seis uuesti
  if(Math.abs(Date.now()-lastNow)>5000) reset();
  lastNow=Date.now();
  if(phase==='fill'){
    while(n<seq.length && Date.now()>=spawnTime(n)) spawn();
  }
  for(const p of balls){
    if(p.state==='fall'){
      p.age=(Date.now()-p.born)/1000;
      const f=Math.min(1,p.age/FALL_TIME)*(p.pts.length-1), i=Math.min(f|0,p.pts.length-2), u=f-i;
      const x=p.pts[i][0]+(p.pts[i+1][0]-p.pts[i][0])*u;
      p.rot+=(x-p.x)*.08; p.x=x; p.y=p.pts[i][1]+(p.pts[i+1][1]-p.pts[i][1])*u;
      if(p.age>=FALL_TIME){
        if(p.s==='M') p.state='exit';
        else { [p.gx,p.gy]=landing(p.s); p.state='settle'; p.vy=60; }
      }
    }
    else if(p.state==='settle'){
      p.vy+=G*dt; p.y=Math.min(p.gy,p.y+p.vy*dt); p.x+=(p.gx-p.x)*Math.min(1,dt*7);
      if(p.y>=p.gy && Math.abs(p.gx-p.x)<1) p.state='rest';
    } else if(p.state==='exit'){ p.x+=(437-p.x)*Math.min(1,dt*6); p.y+=190*dt; p.rot+=dt*6; }
    else if(p.state==='rise'){
      p.wait-=dt;
      if(p.wait<=0){ p.x+=(p.ex-p.x)*Math.min(1,dt*7); if(Math.abs(p.x-p.ex)<12) p.y-=480*dt; p.rot+=dt*8; }
    }
  }
  balls=balls.filter(p=>p.y<1150 && p.y>110);
  if(phase==='fill' && n===seq.length && balls.every(p=>p.state==='rest')){ phase='rise'; t=0;
    for(const s of ['L','R']) balls.filter(p=>p.s===s).sort((a,b)=>a.y-b.y).forEach((p,k)=>{
      p.state='rise'; p.wait=.8+k*.09; p.ex=s==='L'?40:811; }); }
  if(phase==='rise' && balls.length===0){ t+=dt; if(t>1){ reset(); } }
}
function draw(p){
  const [x,y]=pt(p.x,p.y), s=Math.hypot(...pt(p.x+1,p.y).map((v,i)=>v-[x,y][i]));
  const r=R*s*1.15, cy=y-24*s;
  ctx.save();
  ctx.shadowColor='rgba(0,0,0,.7)'; ctx.shadowBlur=14; ctx.shadowOffsetY=14*s/2;
  ctx.translate(x,cy);
  ctx.fillStyle='#111'; ctx.beginPath(); ctx.arc(0,0,r,0,7); ctx.fill();
  ctx.shadowColor='transparent';
  ctx.strokeStyle='rgba(255,255,255,.25)'; ctx.lineWidth=1.5;
  for(const k of [.85,.68]){ ctx.beginPath(); ctx.arc(0,0,r*k,0,7); ctx.stroke(); }
  ctx.rotate(p.rot);
  ctx.fillStyle=p.col; ctx.beginPath(); ctx.arc(0,0,r*.48,0,7); ctx.fill();
  ctx.fillStyle='#111'; ctx.fillRect(r*.18,-2,r*.2,4);
  ctx.beginPath(); ctx.arc(0,0,r*.1,0,7); ctx.fill();
  ctx.restore();
}
function render(){
  ctx.drawImage(bg,0,0);
  [...balls].sort((a,b)=>a.y-b.y).forEach(draw);
}
let last=performance.now();
function loop(now){ const dt=Math.min(.033,(now-last)/1000); last=now; update(dt); render(); requestAnimationFrame(loop); }
reset(); bg.onload=()=>requestAnimationFrame(loop);
