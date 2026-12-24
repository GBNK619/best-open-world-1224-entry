// All drawing for Saltmere Crossing: parchment-and-teal flat shapes with
// thick ink outlines, readable at thumbnail size. No images, no emoji:
// hearts, coins and shells are drawn as shapes.
import { WORLD_W, WORLD_H, LANDMARKS, ROADS, RIVER, LAKE, FLATS, BRIDGES,
         PINES, OAKS, ROCKS, FLOWERS, REEDS, HOUSES, byId, terrainAt } from './world.js';

export const INK = '#22303a', PAPER = '#f6ead2', TEAL = '#177e89', CORAL = '#e4572e';
const VIEW_W = 1280, VIEW_H = 720;

function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r);
  c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function pill(c,x,y,text,size=21,bg=INK,fg='#fff7e6'){
  c.font = `800 ${size}px system-ui, sans-serif`;
  const w = c.measureText(text).width + 26;
  c.fillStyle = bg; rr(c, x-w/2, y-size*0.85, w, size*1.55, size*0.75); c.fill();
  c.lineWidth = 3; c.strokeStyle = 'rgba(246,234,210,.9)'; c.stroke();
  c.fillStyle = fg; c.textAlign='center'; c.textBaseline='middle'; c.fillText(text, x, y+1);
  return w;
}
function shadow(c,x,y,rx){ c.fillStyle='rgba(34,48,58,.25)'; c.beginPath();
  c.ellipse(x,y,rx,rx*0.36,0,0,Math.PI*2); c.fill(); }

// ---------------- terrain ----------------
function drawTerrain(c,S){
  const cam=S.cam, t=S.time;
  c.fillStyle='#9cc184'; c.fillRect(0,0,VIEW_W,VIEW_H);
  // patchwork fields (deterministic grid hash)
  const g=180, x0=Math.floor(cam.x/g)*g, y0=Math.floor(cam.y/g)*g;
  const shades=['#a8c98d','#93ba7c','#b3cf96','#8fb573','#c2cf92'];
  for(let x=x0;x<cam.x+VIEW_W+g;x+=g) for(let y=y0;y<cam.y+VIEW_H+g;y+=g){
    const h=Math.abs(Math.sin(x*12.9898+y*78.233)*43758.5453)%1;
    c.fillStyle=shades[Math.floor(h*shades.length)];
    c.fillRect(x-cam.x,y-cam.y,g,g);
  }
  const P=(x,y)=>[x-cam.x,y-cam.y];
  // salt flats pan / flood
  const [fx,fy]=P(FLATS.x,FLATS.y);
  c.fillStyle = S.tideLevel>0.45 ? '#5fb3b8' : '#f2e7cf';
  c.beginPath(); c.ellipse(fx,fy,FLATS.rx,FLATS.ry,0,0,Math.PI*2); c.fill();
  c.lineWidth=5; c.strokeStyle = S.tideLevel>0.45 ? '#3d8f96' : '#d9c69c'; c.stroke();
  if(S.tideLevel<=0.45){ c.strokeStyle='rgba(190,165,115,.55)'; c.lineWidth=3;
    for(let i=-4;i<=4;i++){ c.beginPath(); c.ellipse(fx,fy,Math.abs(i)*120+60,Math.abs(i)*58+30,0,0,Math.PI*2); c.stroke(); } }
  else { c.strokeStyle='rgba(255,255,255,.5)'; c.lineWidth=3;
    for(let i=0;i<14;i++){ const wx=fx-520+i*80+Math.sin(t*1.4+i)*14, wy=fy-180+(i%5)*86;
      c.beginPath(); c.arc(wx,wy,26,0.15*Math.PI,0.85*Math.PI); c.stroke(); } }
  // lake + river + sea
  const water=(draw)=>{ c.fillStyle='#2a9db5'; draw(); c.fill();
    c.lineWidth=6; c.strokeStyle='#e8d9ae'; c.stroke(); };
  water(()=>{ const [lx,ly]=P(LAKE.x,LAKE.y); c.beginPath(); c.ellipse(lx,ly,LAKE.rx,LAKE.ry,0,0,Math.PI*2); });
  c.lineCap='round'; c.lineJoin='round';
  const riverPath=()=>{ c.beginPath(); RIVER.forEach(([x,y],i)=>{ const [sx,sy]=P(x,y); i?c.lineTo(sx,sy):c.moveTo(sx,sy); }); };
  c.strokeStyle='#e8d9ae'; c.lineWidth=172; riverPath(); c.stroke();
  c.strokeStyle='#2a9db5'; c.lineWidth=156; riverPath(); c.stroke();
  c.strokeStyle='rgba(255,255,255,.45)'; c.lineWidth=5;
  for(let i=0;i<RIVER.length-1;i++){ const [ax,ay]=P(...RIVER[i]),[bx,by]=P(...RIVER[i+1]);
    for(let k=0.25;k<1;k+=0.35){ const wx=ax+(bx-ax)*k+Math.sin(t*2+i+k*9)*10, wy=ay+(by-ay)*k;
      c.beginPath(); c.arc(wx,wy,24,0.1*Math.PI,0.9*Math.PI); c.stroke(); } }
  // west + south sea with wavy shore
  c.fillStyle='#1f8aa5'; c.beginPath(); c.moveTo(0,0);
  for(let y=0;y<=VIEW_H;y+=40){ const wy=cam.y+y; c.lineTo(330+Math.sin(wy*0.004)*70-cam.x, y); }
  c.lineTo(0,VIEW_H); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(0,VIEW_H);
  for(let x=0;x<=VIEW_W;x+=40){ const wx=cam.x+x; c.lineTo(x, 2400+Math.sin(wx*0.003)*60-cam.y); }
  c.lineTo(VIEW_W,VIEW_H); c.closePath(); c.fill();
  c.strokeStyle='rgba(255,255,255,.55)'; c.lineWidth=4;
  for(let i=0;i<16;i++){ const wx=((i*173+t*22)%1500)-100, wy=(i*97)%720;
    if(wx+cam.x<360){ c.beginPath(); c.arc(wx,wy,22,0.15*Math.PI,0.85*Math.PI); c.stroke(); } }
  // roads: dark casing, parchment surface, centre dashes
  for(const pass of [[58,'#7a6248'],[46,'#e6cf9e']]){
    c.strokeStyle=pass[1]; c.lineWidth=pass[0];
    for(const r of ROADS){ c.beginPath(); r.forEach(([x,y],i)=>{ const [sx,sy]=P(x,y); i?c.lineTo(sx,sy):c.moveTo(sx,sy); }); c.stroke(); }
  }
  c.strokeStyle='rgba(122,98,72,.65)'; c.lineWidth=5; c.setLineDash([26,30]);
  for(const r of ROADS){ c.beginPath(); r.forEach(([x,y],i)=>{ const [sx,sy]=P(x,y); i?c.lineTo(sx,sy):c.moveTo(sx,sy); }); c.stroke(); }
  c.setLineDash([]);
  // bridges
  for(const b of BRIDGES){ const [bx,by]=P(b.x,b.y); c.save(); c.translate(bx,by); c.rotate(b.angle);
    c.fillStyle='#a9743f'; rr(c,-82,-27,164,54,8); c.fill(); c.lineWidth=5; c.strokeStyle=INK; c.stroke();
    c.strokeStyle='#7c5227'; c.lineWidth=4;
    for(let i=-68;i<=68;i+=24){ c.beginPath(); c.moveTo(i,-27); c.lineTo(i,27); c.stroke(); }
    c.fillStyle='#8c5f30'; c.fillRect(-82,-33,164,9); c.fillRect(-82,24,164,9); c.restore(); }
  // flowers, rocks, reeds
  for(const f of FLOWERS){ const [x,y]=P(f.x,f.y); if(x<-20||y<-20||x>1300||y>740) continue;
    c.fillStyle=['#e4572e','#f2c14e','#ffffff'][Math.floor(f.v*3)];
    c.beginPath(); c.arc(x,y,5,0,Math.PI*2); c.fill(); }
  for(const r of ROCKS){ const [x,y]=P(r.x,r.y); if(x<-40||y<-40||x>1320||y>760) continue;
    shadow(c,x,y+8,20*r.s); c.fillStyle='#8d99a4'; c.beginPath();
    c.moveTo(x-20*r.s,y+8); c.lineTo(x-8*r.s,y-16*r.s); c.lineTo(x+12*r.s,y-12*r.s); c.lineTo(x+20*r.s,y+8); c.closePath();
    c.fill(); c.lineWidth=3; c.strokeStyle=INK; c.stroke(); }
  c.strokeStyle='#3f7a3a'; c.lineWidth=4;
  for(const r of REEDS){ const [x,y]=P(r.x,r.y); if(x<-20||y<-40||x>1300||y>760) continue;
    for(let i=-1;i<=1;i++){ c.beginPath(); c.moveTo(x+i*7,y); c.lineTo(x+i*10,y-30*r.s); c.stroke(); } }
}

// ---------------- buildings & landmarks ----------------
function house(c,x,y,h){
  shadow(c,x,y+h.h/2+6,h.w*0.62);
  c.fillStyle='#fdf3da'; rr(c,x-h.w/2,y-h.h/2,h.w,h.h,6); c.fill();
  c.lineWidth=4; c.strokeStyle=INK; c.stroke();
  c.fillStyle=h.roof; c.beginPath();
  c.moveTo(x-h.w/2-10,y-h.h/2+4); c.lineTo(x,y-h.h/2-34); c.lineTo(x+h.w/2+10,y-h.h/2+4); c.closePath();
  c.fill(); c.stroke();
  c.fillStyle='#7c5227'; rr(c,x-9,y+h.h/2-30,18,30,4); c.fill();
  c.fillStyle='#ffd66e'; c.fillRect(x-h.w/2+10,y-8,14,14); c.fillRect(x+h.w/2-24,y-8,14,14);
  c.lineWidth=2.5; c.strokeRect(x-h.w/2+10,y-8,14,14); c.strokeRect(x+h.w/2-24,y-8,14,14);
}
function pine(c,x,y,s){ shadow(c,x,y+6,22*s);
  c.fillStyle='#7c5227'; c.fillRect(x-4*s,y-8*s,8*s,16*s);
  for(let i=0;i<3;i++){ const w=(34-i*8)*s, top=y-(26+i*24)*s;
    c.fillStyle=['#2f6b3c','#38804a','#43a05a'][i]; c.beginPath();
    c.moveTo(x-w,top+30*s); c.lineTo(x,top-16*s); c.lineTo(x+w,top+30*s); c.closePath();
    c.fill(); c.lineWidth=3; c.strokeStyle=INK; c.stroke(); } }
function oak(c,x,y,s){ shadow(c,x,y+8,30*s);
  c.fillStyle='#7c5227'; c.fillRect(x-5*s,y-14*s,10*s,24*s);
  c.fillStyle='#5d9c4e'; c.beginPath(); c.arc(x,y-34*s,32*s,0,Math.PI*2); c.fill();
  c.lineWidth=3.5; c.strokeStyle=INK; c.stroke();
  c.fillStyle='#74b765'; c.beginPath(); c.arc(x-14*s,y-44*s,18*s,0,Math.PI*2); c.fill(); }

function landmarkArt(c,S,l){
  const x=l.x-S.cam.x, y=l.y-S.cam.y, t=S.time;
  if(x<-260||y<-300||x>1540||y>1020) return;
  if(l.kind==='market'){
    for(let i=0;i<5;i++){ const sx=x-150+i*75, sy=y+((i%2)?86:-96);
      shadow(c,sx,sy+22,40); c.fillStyle='#a9743f'; rr(c,sx-34,sy-6,68,32,5); c.fill();
      c.lineWidth=3.5; c.strokeStyle=INK; c.stroke();
      for(let k=0;k<4;k++){ c.fillStyle=k%2?'#fff7e6':['#e4572e','#177e89','#f2c14e','#c8503c','#3f7a3a'][i];
        c.beginPath(); c.moveTo(sx-40+k*20,sy-8); c.lineTo(sx-30+k*20,sy-38); c.lineTo(sx-10+k*20,sy-8); c.closePath(); c.fill(); c.stroke(); }
      c.fillStyle='#f2c14e'; for(let k=0;k<4;k++){ c.beginPath(); c.arc(sx-20+k*14,sy+8,6,0,Math.PI*2); c.fill(); } }
    // fountain
    c.fillStyle='#2a9db5'; c.beginPath(); c.arc(x,y,42,0,Math.PI*2); c.fill();
    c.lineWidth=6; c.strokeStyle='#8d99a4'; c.stroke();
    c.fillStyle='#dfe9ec'; c.beginPath(); c.arc(x,y,12,0,Math.PI*2); c.fill(); c.strokeStyle=INK; c.lineWidth=3; c.stroke();
  }
  if(l.kind==='harbor'||l.kind==='ferry'){
    c.fillStyle='#a9743f'; rr(c,x-190,y+30,240,34,6); c.fill(); c.lineWidth=4; c.strokeStyle=INK; c.stroke();
    c.strokeStyle='#7c5227'; c.lineWidth=4;
    for(let i=0;i<8;i++){ c.beginPath(); c.moveTo(x-180+i*30,y+30); c.lineTo(x-180+i*30,y+64); c.stroke(); }
    for(let i=0;i<4;i++){ c.fillStyle='#c98d4b'; rr(c,x+70+(i%2)*36,y-40+Math.floor(i/2)*36,32,32,4); c.fill();
      c.lineWidth=3; c.strokeStyle=INK; c.stroke(); }
    // moored rowboat
    drawBoatShape(c,x-150,y+112,-0.4,0.8,false,t);
    // lamp posts
    for(const dx of [-170,40]){ c.strokeStyle=INK; c.lineWidth=5;
      c.beginPath(); c.moveTo(x+dx,y+28); c.lineTo(x+dx,y-42); c.stroke();
      c.fillStyle='#ffd66e'; c.beginPath(); c.arc(x+dx,y-50,11,0,Math.PI*2); c.fill(); c.lineWidth=3; c.stroke(); }
  }
  if(l.kind==='mill'){
    shadow(c,x,y+66,58);
    c.fillStyle='#fdf3da'; c.beginPath(); c.moveTo(x-44,y+66); c.lineTo(x-28,y-72);
    c.lineTo(x+28,y-72); c.lineTo(x+44,y+66); c.closePath(); c.fill();
    c.lineWidth=4.5; c.strokeStyle=INK; c.stroke();
    c.fillStyle='#8c4a56'; c.beginPath(); c.moveTo(x-38,y-70); c.lineTo(x,y-116); c.lineTo(x+38,y-70); c.closePath(); c.fill(); c.stroke();
    c.fillStyle='#7c5227'; rr(c,x-13,y+24,26,42,5); c.fill();
    c.save(); c.translate(x,y-52); c.rotate(t*0.55);
    for(let i=0;i<4;i++){ c.rotate(Math.PI/2); c.fillStyle='#fff7e6';
      rr(c,6,-13,92,26,6); c.fill(); c.lineWidth=3.5; c.strokeStyle=INK; c.stroke();
      c.strokeStyle='#c8503c'; c.lineWidth=4; c.beginPath(); c.moveTo(14,0); c.lineTo(90,0); c.stroke(); }
    c.restore(); c.fillStyle='#22303a'; c.beginPath(); c.arc(x,y-52,10,0,Math.PI*2); c.fill();
  }
  if(l.kind==='lighthouse'){
    const beamA=t*0.45;
    const grad=c.createLinearGradient(x,y-150,x+Math.cos(beamA)*460,y-150+Math.sin(beamA)*460);
    grad.addColorStop(0,'rgba(255,214,110,.55)'); grad.addColorStop(1,'rgba(255,214,110,0)');
    c.fillStyle=grad; c.beginPath(); c.moveTo(x,y-150);
    c.lineTo(x+Math.cos(beamA-0.16)*460,y-150+Math.sin(beamA-0.16)*460);
    c.lineTo(x+Math.cos(beamA+0.16)*460,y-150+Math.sin(beamA+0.16)*460); c.closePath(); c.fill();
    shadow(c,x,y+70,52);
    for(let i=0;i<4;i++){ c.fillStyle=i%2?'#fff7e6':'#e4572e';
      const w0=40-i*4, w1=36-i*4, yy=y+66-i*52;
      c.beginPath(); c.moveTo(x-w0,yy); c.lineTo(x-w1,yy-52); c.lineTo(x+w1,yy-52); c.lineTo(x+w0,yy); c.closePath();
      c.fill(); c.lineWidth=4; c.strokeStyle=INK; c.stroke(); }
    c.fillStyle='#ffd66e'; rr(c,x-20,y-176,40,36,6); c.fill(); c.lineWidth=4; c.strokeStyle=INK; c.stroke();
    c.fillStyle=INK; c.beginPath(); c.moveTo(x-28,y-176); c.lineTo(x,y-208); c.lineTo(x+28,y-176); c.closePath(); c.fill();
  }
  if(l.kind==='observatory'){
    c.fillStyle='#b7c49a'; c.beginPath(); c.ellipse(x,y+58,150,44,0,0,Math.PI*2); c.fill();
    shadow(c,x,y+58,74);
    c.fillStyle='#e9e2d0'; rr(c,x-58,y-38,116,96,10); c.fill(); c.lineWidth=4.5; c.strokeStyle=INK; c.stroke();
    c.fillStyle='#2e6f73'; c.beginPath(); c.arc(x,y-38,58,Math.PI,0); c.closePath(); c.fill(); c.stroke();
    c.save(); c.translate(x+16,y-78); c.rotate(-0.65);
    c.fillStyle='#f2c14e'; rr(c,0,-13,104,26,8); c.fill(); c.lineWidth=4; c.strokeStyle=INK; c.stroke();
    c.fillStyle='#22303a'; c.fillRect(88,-16,18,32); c.restore();
    c.fillStyle='#7c5227'; rr(c,x-14,y+16,28,42,5); c.fill();
  }
  if(l.kind==='camp'){
    for(const [dx,dy,col] of [[-90,40,'#e4572e'],[80,52,'#177e89'],[0,-92,'#f2c14e']]){
      shadow(c,x+dx,y+dy+26,52); c.fillStyle=col; c.beginPath();
      c.moveTo(x+dx-54,y+dy+28); c.lineTo(x+dx,y+dy-46); c.lineTo(x+dx+54,y+dy+28); c.closePath();
      c.fill(); c.lineWidth=4; c.strokeStyle=INK; c.stroke();
      c.fillStyle=INK; c.beginPath(); c.moveTo(x+dx-15,y+dy+28); c.lineTo(x+dx,y+dy-8); c.lineTo(x+dx+15,y+dy+28); c.closePath(); c.fill(); }
    // campfire
    c.fillStyle='#5b4632'; c.beginPath(); c.arc(x,y+34,22,0,Math.PI*2); c.fill();
    const fl=1+Math.sin(t*9)*0.18;
    c.fillStyle='#e4572e'; c.beginPath(); c.moveTo(x-14,y+40); c.lineTo(x,y+40-44*fl); c.lineTo(x+14,y+40); c.closePath(); c.fill();
    c.fillStyle='#ffd66e'; c.beginPath(); c.moveTo(x-7,y+40); c.lineTo(x,y+40-26*fl); c.lineTo(x+7,y+40); c.closePath(); c.fill();
  }
  if(l.kind==='post'){
    shadow(c,x,y+54,64);
    c.fillStyle='#fdf3da'; rr(c,x-56,y-30,112,84,8); c.fill(); c.lineWidth=4.5; c.strokeStyle=INK; c.stroke();
    c.fillStyle='#177e89'; c.beginPath(); c.moveTo(x-68,y-28); c.lineTo(x,y-78); c.lineTo(x+68,y-28); c.closePath(); c.fill(); c.stroke();
    c.fillStyle='#7c5227'; rr(c,x-13,y+12,26,42,5); c.fill();
    c.strokeStyle=INK; c.lineWidth=5; c.beginPath(); c.moveTo(x+76,y+54); c.lineTo(x+76,y-66); c.stroke();
    c.fillStyle=CORAL; c.beginPath(); c.moveTo(x+76,y-66);
    c.lineTo(x+76+44+Math.sin(t*5)*5,y-52); c.lineTo(x+76,y-38); c.closePath(); c.fill();
    c.lineWidth=3; c.stroke();
    for(let i=0;i<4;i++){ c.fillStyle='#ffffff'; c.beginPath();
      c.ellipse(x-110+i*34,y+84,17,11,0,0,Math.PI*2); c.fill(); c.lineWidth=2.5; c.strokeStyle='#b9a888'; c.stroke(); }
  }
}

// ---------------- characters & vehicles ----------------
export function drawCourier(c,x,y,face,walk,carrying,scale=1){
  c.save(); c.translate(x,y); c.scale(scale,scale);
  shadow(c,0,4,24);
  const sw=Math.sin(walk)*11, bob=Math.abs(Math.sin(walk))*3;
  c.translate(0,-bob);
  c.strokeStyle=INK; c.lineCap='round';
  // legs + boots
  c.lineWidth=10; c.strokeStyle='#33526b';
  c.beginPath(); c.moveTo(-6,-20); c.lineTo(-6+sw,-2); c.stroke();
  c.beginPath(); c.moveTo(7,-20); c.lineTo(7-sw,-2); c.stroke();
  c.fillStyle='#5b3a22';
  rr(c,-13+sw,-8,17,8,3); c.fill(); rr(c,1-sw,-8,17,8,3); c.fill();
  // parcel backpack (behind, offset opposite facing)
  if(carrying){ const bx=-face*15; c.fillStyle='#c98d4b'; rr(c,bx-18,-62,36,38,5); c.fill();
    c.lineWidth=3.5; c.strokeStyle=INK; c.stroke();
    c.strokeStyle='#8c5f30'; c.lineWidth=3;
    c.beginPath(); c.moveTo(bx-18,-43); c.lineTo(bx+18,-43); c.stroke();
    c.beginPath(); c.moveTo(bx,-62); c.lineTo(bx,-24); c.stroke();
    c.fillStyle='#fff7e6'; c.fillRect(bx+3,-58,12,9); }
  // coat body
  c.fillStyle=TEAL; rr(c,-16,-56,32,40,11); c.fill();
  c.lineWidth=4; c.strokeStyle=INK; c.stroke();
  c.fillStyle='#f2c14e'; c.fillRect(-16,-30,32,7);
  // arms
  c.strokeStyle=TEAL; c.lineWidth=10;
  c.beginPath(); c.moveTo(-15,-48); c.lineTo(-21,-28-sw*0.7); c.stroke();
  c.beginPath(); c.moveTo(15,-48); c.lineTo(21,-28+sw*0.7); c.stroke();
  c.fillStyle='#f2c49b';
  c.beginPath(); c.arc(-21,-26-sw*0.7,6,0,Math.PI*2); c.fill();
  c.beginPath(); c.arc(21,-26+sw*0.7,6,0,Math.PI*2); c.fill();
  // head + cap
  c.fillStyle='#f2c49b'; c.beginPath(); c.arc(0,-68,15,0,Math.PI*2); c.fill();
  c.lineWidth=3.5; c.strokeStyle=INK; c.stroke();
  c.fillStyle=CORAL; c.beginPath(); c.arc(0,-72,15.5,Math.PI*1.02,Math.PI*1.98); c.closePath(); c.fill(); c.stroke();
  c.fillRect(face>0?2:-26,-76,24,6);
  c.fillStyle=INK; c.beginPath(); c.arc(face*6,-67,2.6,0,Math.PI*2); c.fill();
  c.strokeStyle=INK; c.lineWidth=2.5; c.beginPath(); c.arc(face*5,-61,5,0.15*Math.PI,0.8*Math.PI); c.stroke();
  // red scarf, streaming behind
  c.fillStyle=CORAL; rr(c,-13,-58,26,9,4); c.fill(); c.lineWidth=3; c.strokeStyle=INK; c.stroke();
  c.beginPath(); c.moveTo(-face*10,-54);
  c.quadraticCurveTo(-face*34,-50+Math.sin(walk*1.7)*5,-face*42,-38+Math.sin(walk*1.7)*7);
  c.lineTo(-face*30,-34); c.quadraticCurveTo(-face*20,-42,-face*8,-44); c.closePath(); c.fill(); c.stroke();
  c.restore();
}
function drawNPC(c,n,S){
  const x=n.x-S.cam.x, y=n.y-S.cam.y;
  if(x<-80||y<-110||x>1360||y>830) return;
  shadow(c,x,y+3,19);
  const sw=Math.sin(n.walk)*8;
  c.strokeStyle='#4a4038'; c.lineWidth=8; c.lineCap='round';
  c.beginPath(); c.moveTo(-5,-16); c.lineTo(-5+sw,-1); c.stroke();
  c.beginPath(); c.moveTo(6,-16); c.lineTo(6-sw,-1); c.stroke();
  c.fillStyle=n.coat; rr(c,-13,-46,26,33,9); c.fill(); c.lineWidth=3.5; c.strokeStyle=INK; c.stroke();
  c.fillStyle='#f2c49b'; c.beginPath(); c.arc(0,-56,12,0,Math.PI*2); c.fill(); c.stroke();
  c.fillStyle='#5b3a22'; c.beginPath(); c.arc(0,-60,12.5,Math.PI,0); c.closePath(); c.fill();
  pill(c,x,y-92,n.name,16,'rgba(34,48,58,.88)');
}
function drawBoar(c,b,S){
  const x=b.x-S.cam.x, y=b.y-S.cam.y;
  if(x<-90||y<-90||x>1370||y>810) return;
  shadow(c,x,y+10,30);
  const f=b.face||1, trot=Math.sin(b.walk)*5;
  c.strokeStyle='#4a3226'; c.lineWidth=7; c.lineCap='round';
  for(const dx of [-16,14]){ c.beginPath(); c.moveTo(x+dx,y+8); c.lineTo(x+dx+trot,y+24); c.stroke();
    c.beginPath(); c.moveTo(x+dx,y+8); c.lineTo(x+dx-trot,y+24); c.stroke(); }
  c.fillStyle='#7a4b32'; c.beginPath(); c.ellipse(x,y-6,34,22,0,0,Math.PI*2); c.fill();
  c.lineWidth=4; c.strokeStyle=INK; c.stroke();
  c.strokeStyle='#5b3620'; c.lineWidth=4;
  for(let i=-2;i<=2;i++){ c.beginPath(); c.moveTo(x+i*11,y-26); c.lineTo(x+i*11-4,y-36); c.stroke(); }
  c.fillStyle='#8c5a3c'; c.beginPath(); c.arc(x+f*34,y-8,17,0,Math.PI*2); c.fill(); c.strokeStyle=INK; c.lineWidth=3.5; c.stroke();
  c.fillStyle='#c98d8d'; c.beginPath(); c.ellipse(x+f*48,y-4,8,7,0,0,Math.PI*2); c.fill(); c.stroke();
  c.fillStyle='#fff7e6'; c.beginPath(); c.moveTo(x+f*40,y+2); c.lineTo(x+f*50,y-12); c.lineTo(x+f*46,y+4); c.closePath(); c.fill(); c.stroke();
  c.fillStyle=INK; c.beginPath(); c.arc(x+f*36,y-14,3,0,Math.PI*2); c.fill();
  c.strokeStyle=INK; c.lineWidth=3.5; c.beginPath(); c.moveTo(x-f*34,y-12);
  c.quadraticCurveTo(x-f*48,y-22,x-f*44,y-4); c.stroke();
}
export function drawCart(c,x,y,angle,walk,withDriver,S){
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(1.14,1.14);
  shadow(c,0,16,64);
  // horse
  const trot=Math.sin(walk)*7;
  c.strokeStyle='#5b3a22'; c.lineWidth=8; c.lineCap='round';
  for(const [lx,ph] of [[52,0],[52,1],[18,1],[18,0]]){
    c.beginPath(); c.moveTo(lx,8); c.lineTo(lx+(ph?trot:-trot),30); c.stroke(); }
  c.fillStyle='#a9743f'; c.beginPath(); c.ellipse(36,-6,34,19,0,0,Math.PI*2); c.fill();
  c.lineWidth=4; c.strokeStyle=INK; c.stroke();
  c.fillStyle='#b9834e'; c.beginPath(); c.ellipse(74,-20,19,11,-0.5,0,Math.PI*2); c.fill(); c.stroke();
  c.fillStyle='#4a3226'; c.beginPath(); c.moveTo(58,-26); c.quadraticCurveTo(40,-40,22,-24);
  c.quadraticCurveTo(42,-20,58,-14); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(4,-12); c.quadraticCurveTo(-14,-2,-10,22); c.lineTo(2,20);
  c.quadraticCurveTo(0,2,10,-4); c.closePath(); c.fill();
  c.fillStyle=INK; c.beginPath(); c.arc(78,-24,3,0,Math.PI*2); c.fill();
  c.strokeStyle=INK; c.lineWidth=3; c.beginPath(); c.moveTo(62,-14); c.lineTo(6,4); c.stroke();
  // cart bed + parcels
  c.fillStyle='#8c5f30'; rr(c,-78,-24,82,48,7); c.fill(); c.lineWidth=4.5; c.strokeStyle=INK; c.stroke();
  c.strokeStyle='#6e4a22'; c.lineWidth=3;
  for(let i=0;i<4;i++){ c.beginPath(); c.moveTo(-74,-12+i*12); c.lineTo(0,-12+i*12); c.stroke(); }
  for(const [px,py] of [[-62,-14],[-34,2],[-58,8]]){
    c.fillStyle='#c98d4b'; rr(c,px,py,26,22,4); c.fill(); c.lineWidth=3; c.strokeStyle=INK; c.stroke();
    c.strokeStyle='#8c5f30'; c.beginPath(); c.moveTo(px,py+11); c.lineTo(px+26,py+11); c.stroke(); }
  // big spoked wheels
  for(const wy of [-30,30]){ c.fillStyle='#6e4a22'; c.beginPath(); c.arc(-38,wy,21,0,Math.PI*2); c.fill();
    c.lineWidth=4; c.strokeStyle=INK; c.stroke();
    c.strokeStyle='#e6cf9e'; c.lineWidth=3.5;
    for(let i=0;i<4;i++){ const a=walk*0.6+i*Math.PI/4;
      c.beginPath(); c.moveTo(-38-Math.cos(a)*17,wy-Math.sin(a)*17);
      c.lineTo(-38+Math.cos(a)*17,wy+Math.sin(a)*17); c.stroke(); }
    c.fillStyle='#f2c14e'; c.beginPath(); c.arc(-38,wy,5,0,Math.PI*2); c.fill(); }
  c.restore();
  if(withDriver) drawCourier(c,x+Math.cos(angle)*-6,y+Math.sin(angle)*-6-14,Math.cos(angle)>=0?1:-1,0,true,0.92);
}
export function drawBoatShape(c,x,y,angle,s=1,sail=true,t=0){
  c.save(); c.translate(x,y); c.rotate(angle); c.scale(s,s);
  c.fillStyle='rgba(255,255,255,.4)';
  c.beginPath(); c.ellipse(-52,0,44,13,0,0,Math.PI*2); c.fill();
  c.fillStyle='#8c4a3a'; c.beginPath();
  c.moveTo(-52,-20); c.quadraticCurveTo(30,-26,62,0); c.quadraticCurveTo(30,26,-52,20);
  c.quadraticCurveTo(-62,0,-52,-20); c.closePath(); c.fill();
  c.lineWidth=4.5; c.strokeStyle=INK; c.stroke();
  c.fillStyle='#c98d4b'; c.beginPath();
  c.moveTo(-44,-13); c.quadraticCurveTo(24,-17,48,0); c.quadraticCurveTo(24,17,-44,13);
  c.quadraticCurveTo(-52,0,-44,-13); c.closePath(); c.fill(); c.lineWidth=3; c.stroke();
  c.strokeStyle='#6e4a22'; c.lineWidth=3;
  for(const bx of [-30,-6,18]){ c.beginPath(); c.moveTo(bx,-14); c.lineTo(bx,14); c.stroke(); }
  if(sail){
    c.strokeStyle='#5b3a22'; c.lineWidth=6; c.lineCap='round';
    c.beginPath(); c.moveTo(2,0); c.lineTo(2,-108); c.stroke();
    const billow=Math.sin(t*2.2)*6;
    c.fillStyle='#fff7e6'; c.beginPath(); c.moveTo(6,-106);
    c.quadraticCurveTo(66+billow,-62,8,-14); c.closePath(); c.fill();
    c.lineWidth=4; c.strokeStyle=INK; c.stroke();
    c.fillStyle=CORAL; c.beginPath(); c.moveTo(2,-108); c.lineTo(36,-99); c.lineTo(2,-90); c.closePath(); c.fill(); c.stroke();
    c.fillStyle=CORAL; c.beginPath(); c.arc(28,-58,12,0,Math.PI*2); c.fill(); c.lineWidth=3; c.stroke();
  }
  c.restore();
}

// ---------------- world scene ----------------
export function drawWorld(c,S){
  drawTerrain(c,S);
  const cam=S.cam, P=(x,y)=>[x-cam.x,y-cam.y];
  // dotted quest route in the world
  if(S.quest && S.mode!=='menu'){
    const target = byId[S.carrying ? S.quest.to : S.quest.from];
    const [tx,ty]=P(target.x,target.y), [px,py]=P(S.player.x,S.player.y);
    c.strokeStyle=CORAL; c.lineWidth=7; c.setLineDash([4,26]); c.lineCap='round';
    c.beginPath(); c.moveTo(px,py); c.lineTo(tx,ty); c.stroke(); c.setLineDash([]);
    // bouncing target ring + parcel marker
    const bobY=Math.sin(S.time*4)*8;
    c.strokeStyle=CORAL; c.lineWidth=6; c.beginPath();
    c.ellipse(tx,ty+18,54+Math.sin(S.time*4)*7,20,0,0,Math.PI*2); c.stroke();
    c.fillStyle='#c98d4b'; rr(c,tx-19,ty-118+bobY,38,34,6); c.fill();
    c.lineWidth=4; c.strokeStyle=INK; c.stroke();
    c.strokeStyle='#8c5f30'; c.lineWidth=3.5;
    c.beginPath(); c.moveTo(tx-19,ty-101+bobY); c.lineTo(tx+19,ty-101+bobY); c.stroke();
    c.beginPath(); c.moveTo(tx,ty-118+bobY); c.lineTo(tx,ty-84+bobY); c.stroke();
    c.fillStyle=CORAL; c.beginPath();
    c.moveTo(tx-12,ty-78+bobY); c.lineTo(tx+12,ty-78+bobY); c.lineTo(tx,ty-58+bobY); c.closePath(); c.fill();
  }
  if(S.waypoint){ const [wx,wy]=P(S.waypoint.x,S.waypoint.y);
    c.strokeStyle='#f2c14e'; c.lineWidth=6; c.beginPath();
    c.arc(wx,wy,20+Math.sin(S.time*5)*4,0,Math.PI*2); c.stroke();
    c.fillStyle='#f2c14e'; c.beginPath(); c.arc(wx,wy,6,0,Math.PI*2); c.fill(); }
  // shells
  for(const sh of S.shells){ if(sh.taken) continue; const [x,y]=P(sh.x,sh.y);
    if(x<-30||y<-30||x>1310||y>750) continue;
    const flooded = terrainAt(sh.x,sh.y,S.tideLevel)==='flooded';
    c.globalAlpha = flooded?0.35:1;
    shadow(c,x,y+7,13);
    c.fillStyle='#ffb3a0'; c.beginPath(); c.arc(x,y,14,Math.PI,0); c.closePath(); c.fill();
    c.lineWidth=3; c.strokeStyle=INK; c.stroke();
    c.strokeStyle='#e4572e'; c.lineWidth=2.5;
    for(const a of [-0.9,-0.45,0,0.45,0.9]){ c.beginPath(); c.moveTo(x,y);
      c.lineTo(x+Math.sin(a)*13,y-Math.cos(a)*13); c.stroke(); }
    c.globalAlpha=1; }
  // sorted scenery + actors for a simple 2.5D overlap
  const items=[];
  for(const h of HOUSES) items.push({y:h.y+30,fn:()=>{ const [x,y]=P(h.x,h.y); if(x>-140&&y>-140&&x<1420&&y<860) house(c,x,y,h); }});
  for(const l of LANDMARKS) items.push({y:l.y+40,fn:()=>landmarkArt(c,S,l)});
  for(const p of PINES) items.push({y:p.y,fn:()=>{ const [x,y]=P(p.x,p.y); if(x>-70&&y>-120&&x<1350&&y<840) pine(c,x,y,p.s); }});
  for(const o of OAKS) items.push({y:o.y,fn:()=>{ const [x,y]=P(o.x,o.y); if(x>-80&&y>-130&&x<1360&&y<850) oak(c,x,y,o.s); }});
  for(const n of S.npcs) items.push({y:n.y,fn:()=>drawNPC(c,n,S)});
  for(const b of S.boars) items.push({y:b.y,fn:()=>drawBoar(c,b,S)});
  if(S.mode!=='menu' || S.shot){
    if(S.vehicle!=='cart'){ const v=S.cart; items.push({y:v.y,fn:()=>drawCart(c,v.x-cam.x,v.y-cam.y,v.angle,v.walk,false,S)}); }
    if(S.vehicle!=='boat'){ const v=S.boat; items.push({y:v.y,fn:()=>drawBoatShape(c,v.x-cam.x,v.y-cam.y,v.angle,1,true,S.time)}); }
    const p=S.player;
    items.push({y:p.y+2,fn:()=>{
      const [x,y]=P(p.x,p.y);
      if(S.vehicle==='cart') drawCart(c,x,y,p.angle,p.walk,true,S);
      else if(S.vehicle==='boat'){ drawBoatShape(c,x,y,p.angle,1,true,S.time);
        drawCourier(c,x-Math.cos(p.angle)*30,y-Math.sin(p.angle)*30-6,Math.cos(p.angle)>=0?1:-1,0,S.carrying,0.85); }
      else drawCourier(c,x,y,p.face,p.walk,S.carrying,1.05);
      if(S.flare>0){ const r=(0.6-S.flare)*420;
        c.strokeStyle=`rgba(255,214,110,${S.flare})`; c.lineWidth=10;
        c.beginPath(); c.arc(x,y-30,Math.max(10,r),0,Math.PI*2); c.stroke(); }
    }});
  }
  items.sort((a,b)=>a.y-b.y).forEach(i=>i.fn());
  // landmark name pills (always on top, big)
  for(const l of LANDMARKS){ const x=l.x-cam.x, y=l.y-cam.y;
    if(x<-190||y<-240||x>1470||y>960) continue;
    const lift = l.kind==='lighthouse'?238 : l.kind==='mill'?150 : l.kind==='observatory'?150 : 128;
    pill(c,x,y-lift,l.name,23); }
  // cloud shadows + birds
  c.fillStyle='rgba(34,48,58,.10)';
  for(let i=0;i<4;i++){ const cx=((i*430+S.time*16)%1700)-220, cy=90+i*165;
    c.beginPath(); c.ellipse(cx,cy,190,52,0,0,Math.PI*2); c.fill();
    c.beginPath(); c.ellipse(cx+110,cy+16,130,40,0,0,Math.PI*2); c.fill(); }
  c.strokeStyle='rgba(34,48,58,.75)'; c.lineWidth=3.5; c.lineCap='round';
  for(let i=0;i<5;i++){ const bx=((i*310+S.time*46)%1500)-110, by=70+((i*83)%240)+Math.sin(S.time*2+i)*8;
    const flap=Math.sin(S.time*9+i*1.7)*6;
    c.beginPath(); c.moveTo(bx-13,by+flap); c.quadraticCurveTo(bx,by-7,bx,by);
    c.quadraticCurveTo(bx,by-7,bx+13,by+flap); c.stroke(); }
  // day-cycle tint
  const dayK=0.5+0.5*Math.sin(S.time*0.02);
  if(dayK<0.35){ c.fillStyle=`rgba(38,52,92,${(0.35-dayK)*0.55})`; c.fillRect(0,0,VIEW_W,VIEW_H); }
}

// ---------------- HUD ----------------
function heart(c,x,y,s,full){
  c.fillStyle=full?'#e4572e':'rgba(34,48,58,.28)'; c.beginPath();
  c.moveTo(x,y+s*0.85);
  c.bezierCurveTo(x-s*1.15,y+s*0.1,x-s*0.62,y-s*0.85,x,y-s*0.28);
  c.bezierCurveTo(x+s*0.62,y-s*0.85,x+s*1.15,y+s*0.1,x,y+s*0.85);
  c.fill(); c.lineWidth=2.5; c.strokeStyle=INK; c.stroke();
}
function coinIcon(c,x,y,r){ c.fillStyle='#f2c14e'; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
  c.lineWidth=3; c.strokeStyle='#a8781c'; c.stroke();
  c.fillStyle='#a8781c'; c.font=`900 ${r*1.25}px system-ui`; c.textAlign='center'; c.textBaseline='middle';
  c.fillText('c',x,y+1); }
function shellIcon(c,x,y,r){ c.fillStyle='#ffb3a0'; c.beginPath(); c.arc(x,y+r*0.5,r,Math.PI,0); c.closePath(); c.fill();
  c.lineWidth=2.5; c.strokeStyle=INK; c.stroke();
  c.strokeStyle='#e4572e'; c.lineWidth=2;
  for(const a of [-0.8,0,0.8]){ c.beginPath(); c.moveTo(x,y+r*0.5);
    c.lineTo(x+Math.sin(a)*r,y+r*0.5-Math.cos(a)*r); c.stroke(); } }

export function drawMinimap(c,S,x,y,w,big=false){
  const h=w*WORLD_H/WORLD_W, sx=w/WORLD_W, sy=h/WORLD_H, k=w/300;
  c.fillStyle='#a8c98d'; rr(c,x,y,w,h,14); c.fill();
  c.save(); rr(c,x,y,w,h,14); c.clip();
  c.fillStyle = S.tideLevel>0.45 ? '#5fb3b8' : '#f2e7cf';
  c.beginPath(); c.ellipse(x+FLATS.x*sx,y+FLATS.y*sy,FLATS.rx*sx,FLATS.ry*sy,0,0,Math.PI*2); c.fill();
  c.fillStyle='#2a9db5';
  c.beginPath(); c.ellipse(x+LAKE.x*sx,y+LAKE.y*sy,LAKE.rx*sx,LAKE.ry*sy,0,0,Math.PI*2); c.fill();
  c.fillRect(x,y,330*sx,h); c.fillRect(x,y+2400*sy,w,h);
  c.strokeStyle='#2a9db5'; c.lineWidth=9*k; c.lineCap='round'; c.beginPath();
  RIVER.forEach(([px,py],i)=> i?c.lineTo(x+px*sx,y+py*sy):c.moveTo(x+px*sx,y+py*sy)); c.stroke();
  c.strokeStyle='#e6cf9e'; c.lineWidth=4.5*k;
  for(const r of ROADS){ c.beginPath(); r.forEach(([px,py],i)=> i?c.lineTo(x+px*sx,y+py*sy):c.moveTo(x+px*sx,y+py*sy)); c.stroke(); }
  if(S.quest){ const t=byId[S.carrying?S.quest.to:S.quest.from];
    c.strokeStyle=CORAL; c.lineWidth=4*k; c.setLineDash([2*k,9*k]); c.lineCap='round';
    c.beginPath(); c.moveTo(x+S.player.x*sx,y+S.player.y*sy); c.lineTo(x+t.x*sx,y+t.y*sy); c.stroke(); c.setLineDash([]);
    c.fillStyle=CORAL; c.beginPath(); c.arc(x+t.x*sx,y+t.y*sy,10*k,0,Math.PI*2); c.fill();
    c.lineWidth=3*k; c.strokeStyle='#fff'; c.stroke(); }
  for(const l of LANDMARKS){ const lx=x+l.x*sx, ly=y+l.y*sy;
    c.fillStyle=INK; c.beginPath(); c.arc(lx,ly,7*k,0,Math.PI*2); c.fill();
    c.lineWidth=2.5*k; c.strokeStyle='#fff7e6'; c.stroke();
    c.fillStyle='#fff7e6'; c.font=`900 ${10*k}px system-ui`; c.textAlign='center'; c.textBaseline='middle';
    c.fillText(l.short[0],lx,ly+0.5); }
  // vehicles
  c.fillStyle='#8c5f30'; rr(c,x+S.cart.x*sx-7*k,y+S.cart.y*sy-5*k,14*k,10*k,3*k); c.fill();
  c.lineWidth=2; c.strokeStyle=INK; c.stroke();
  c.fillStyle='#fff7e6'; c.beginPath();
  const bx=x+S.boat.x*sx, by=y+S.boat.y*sy;
  c.moveTo(bx,by-10*k); c.lineTo(bx+8*k,by+7*k); c.lineTo(bx-8*k,by+7*k); c.closePath(); c.fill(); c.stroke();
  // player arrow
  const px=x+S.player.x*sx, py=y+S.player.y*sy;
  c.save(); c.translate(px,py); c.rotate(S.player.angle);
  c.fillStyle=CORAL; c.beginPath(); c.moveTo(15*k,0); c.lineTo(-10*k,-10*k); c.lineTo(-5*k,0); c.lineTo(-10*k,10*k);
  c.closePath(); c.fill(); c.lineWidth=3*k; c.strokeStyle='#fff'; c.stroke(); c.restore();
  c.restore();
  c.lineWidth=5; c.strokeStyle=INK; rr(c,x,y,w,h,14); c.stroke();
  if(!big) pill(c,x+w/2,y-2,'SALTMERE MAP',17);
  return h;
}

export function drawHUD(c,S){
  // quest panel, top-left, giant type
  c.fillStyle='rgba(246,234,210,.96)'; rr(c,16,16,452,148,18); c.fill();
  c.lineWidth=5; c.strokeStyle=INK; c.stroke();
  c.fillStyle=CORAL; rr(c,16,16,452,52,18); c.fill(); c.fillRect(16,44,452,24);
  c.fillStyle='#fff7e6'; c.font='900 27px system-ui, sans-serif'; c.textAlign='left'; c.textBaseline='middle';
  const q=S.quest;
  let head='ALL DELIVERED!', line2='Press R to ride again';
  if(q){ const t=byId[S.carrying?q.to:q.from];
    const d=Math.round(Math.hypot(S.player.x-t.x,S.player.y-t.y)/10);
    head = S.carrying ? `DELIVER ${S.done+1}/12` : `PICK UP ${S.done+1}/12`;
    line2 = `→ ${t.name} · ${d}m`; }
  c.fillText(head,34,43);
  c.fillStyle=INK; c.font='900 33px system-ui, sans-serif'; c.fillText(line2,34,102);
  c.font='700 19px system-ui, sans-serif'; c.fillStyle='#5b6b76';
  c.fillText(S.vehicle==='cart'?'Horse-cart · fast on roads':S.vehicle==='boat'?'Sailboat · water only':
    S.carrying?'Parcel on your back — press E to deliver':'Press E at the marker to collect',34,140);
  // hearts / coins / shells row under quest panel
  c.fillStyle='rgba(34,48,58,.88)'; rr(c,16,176,452,58,16); c.fill();
  for(let i=0;i<5;i++) heart(c,48+i*38,205,15,i<S.hearts);
  coinIcon(c,262,205,16);
  c.fillStyle='#fff7e6'; c.font='900 27px system-ui'; c.textAlign='left'; c.fillText(String(S.coins),288,206);
  shellIcon(c,372,200,15);
  c.fillText(`${S.shellCount}/24`,396,206);
  // stamina + flare bars
  c.fillStyle='rgba(34,48,58,.88)'; rr(c,16,244,452,34,12); c.fill();
  c.fillStyle='#3f7a3a'; rr(c,26,254,300*Math.max(0,S.stamina),14,7); c.fill();
  c.fillStyle='#fff7e6'; c.font='800 16px system-ui'; c.fillText('SPRINT',334,262);
  if(S.flareCd>0){ c.fillStyle='#f2c14e'; rr(c,26,254,300*(1-S.flareCd/5),4,2); c.fill(); }
  // minimap, top-right, large
  drawMinimap(c,S,VIEW_W-316,26,300);
  // tide gauge under minimap: the differentiator, impossible to miss
  const gx=VIEW_W-316, gy=26+300*WORLD_H/WORLD_W+16;
  c.fillStyle='rgba(34,48,58,.92)'; rr(c,gx,gy,300,96,16); c.fill();
  c.lineWidth=4; c.strokeStyle=INK; c.stroke();
  const high=S.tideLevel>0.5;
  c.fillStyle='#7fd4de'; c.font='900 21px system-ui'; c.textAlign='left';
  c.fillText('TIDE',gx+18,gy+26);
  c.fillStyle=high?'#7fd4de':'#ffd66e'; c.font='900 34px system-ui';
  c.fillText(high?'HIGH ▲':'LOW ▼',gx+92,gy+27);
  c.fillStyle='#fff7e6'; c.font='800 18px system-ui'; c.textAlign='right';
  c.fillText(`${Math.ceil(S.tideTimer)}s`,gx+282,gy+26);
  // gauge track with boat/foot zones
  c.fillStyle='#f2e7cf'; rr(c,gx+18,gy+46,264,20,10); c.fill();
  c.fillStyle='#2a9db5'; rr(c,gx+18,gy+46,264*S.tideLevel,20,10); c.fill();
  c.lineWidth=3; c.strokeStyle=INK; rr(c,gx+18,gy+46,264,20,10); c.stroke();
  c.fillStyle='#fff7e6'; c.font='800 17px system-ui'; c.textAlign='left';
  c.fillText(high?'Flats flooded — BOAT shortcut':'Flats dry — foot path + shells',gx+18,gy+84);
  // prompt bubble near bottom centre
  if(S.prompt){ pill(c,VIEW_W/2,VIEW_H-96,S.prompt,24,CORAL,'#ffffff'); }
  if(S.toast && S.toastT>0){ pill(c,VIEW_W/2,150,S.toast,27,INK,'#ffd66e'); }
  // controls strip
  c.fillStyle='rgba(34,48,58,.9)'; c.fillRect(0,VIEW_H-46,VIEW_W,46);
  c.fillStyle='#fff7e6'; c.font='700 19px system-ui'; c.textAlign='center';
  c.fillText('WASD move · Shift sprint · E interact / mount · Space lantern flare · M map · Click waypoint · P pause · R restart',VIEW_W/2,VIEW_H-23);
}

export function drawBigMap(c,S){
  c.fillStyle='rgba(34,48,58,.72)'; c.fillRect(0,0,VIEW_W,VIEW_H);
  c.fillStyle=PAPER; rr(c,90,36,1100,648,22); c.fill();
  c.lineWidth=6; c.strokeStyle=INK; c.stroke();
  c.fillStyle=INK; c.font='900 40px system-ui'; c.textAlign='left'; c.textBaseline='middle';
  c.fillText('SALTMERE — THE WHOLE WORLD',126,78);
  const high=S.tideLevel>0.5;
  pill(c,1052,78,high?'TIDE HIGH ▲ boat shortcut':'TIDE LOW ▼ foot path open',21,high?TEAL:'#b8862e','#ffffff');
  const mh=452, mw=mh*WORLD_W/WORLD_H, mx=(1280-mw)/2, my=112, sx=mw/WORLD_W, sy=mh/WORLD_H;
  drawMinimap(c,S,mx,my,mw,true);
  // full landmark names
  c.textAlign='center';
  for(const l of LANDMARKS){ const lx=mx+l.x*sx, ly=my+l.y*sy;
    pill(c,lx,ly-30,l.name,20); }
  c.fillStyle=INK; c.font='800 21px system-ui'; c.textAlign='left';
  c.fillText('● landmark   ▲ you   - - delivery route   ■ horse-cart   △ sailboat',126,640);
  c.textAlign='right'; c.fillText('M / Esc close',1154,640);
}

export function drawCoverBanner(c){
  c.fillStyle='rgba(34,48,58,.94)'; rr(c,486,16,308,148,18); c.fill();
  c.lineWidth=5; c.strokeStyle='#f2c14e'; c.stroke();
  c.textAlign='center'; c.textBaseline='middle';
  c.fillStyle='#ffd66e'; c.font='900 37px system-ui, sans-serif';
  c.fillText('SALTMERE',640,52); c.fillText('CROSSING',640,92);
  c.fillStyle='#fff7e6'; c.font='800 16.5px system-ui, sans-serif';
  c.fillText('8 landmarks · 12 deliveries',640,126);
  c.fillText('cart + boat · tide redraws route',640,148);
}

export function drawMenu(c,S){
  drawWorld(c,S);
  c.fillStyle='rgba(34,48,58,.45)'; c.fillRect(0,0,VIEW_W,VIEW_H);
  c.fillStyle=PAPER; rr(c,290,120,700,440,26); c.fill();
  c.lineWidth=6; c.strokeStyle=INK; c.stroke();
  c.textAlign='center'; c.textBaseline='middle';
  c.fillStyle=CORAL; c.font='900 66px system-ui'; c.fillText('SALTMERE',640,196);
  c.fillStyle=TEAL; c.fillText('CROSSING',640,264);
  c.fillStyle=INK; c.font='800 25px system-ui';
  c.fillText('Tideline Courier — 12 parcels, 8 landmarks',640,322);
  c.font='700 22px system-ui'; c.fillStyle='#44555f';
  c.fillText('Cross on foot, by horse-cart and by sailboat.',640,364);
  c.fillText('Every tide redraws the route across the salt flats.',640,398);
  c.fillStyle=CORAL; rr(c,470,436,340,64,16); c.fill();
  c.fillStyle='#ffffff'; c.font='900 30px system-ui'; c.fillText('ENTER — START',640,469);
  c.fillStyle='#5b6b76'; c.font='700 19px system-ui';
  c.fillText('WASD move · E interact · Space flare · M map',640,532);
}
export function drawWin(c,S){
  c.fillStyle='rgba(34,48,58,.55)'; c.fillRect(0,0,VIEW_W,VIEW_H);
  c.fillStyle=PAPER; rr(c,340,110,600,480,26); c.fill();
  c.lineWidth=6; c.strokeStyle=INK; c.stroke();
  c.textAlign='center'; c.textBaseline='middle';
  c.fillStyle=CORAL; c.font='900 54px system-ui'; c.fillText('ALL 12 DELIVERED!',640,182);
  const mins=Math.floor(S.elapsed/60), secs=Math.floor(S.elapsed%60);
  c.fillStyle=INK; c.font='800 30px system-ui';
  c.fillText(`Time  ${mins}:${String(secs).padStart(2,'0')}`,640,262);
  c.fillText(`Coins  ${S.coins}`,640,314);
  c.fillText(`Tide shells  ${S.shellCount} / 24`,640,366);
  const rank = S.elapsed<420&&S.shellCount>=12 ? 'S — Tideline Legend' :
               S.elapsed<600 ? 'A — Swift Courier' : S.elapsed<900 ? 'B — Reliable Rider' : 'C — Saltmere Wanderer';
  c.fillStyle=TEAL; c.font='900 36px system-ui'; c.fillText('RANK  '+rank,640,438);
  c.fillStyle='#5b6b76'; c.font='800 23px system-ui';
  c.fillText('Enter / R — ride again',640,516);
}
export function drawPaused(c){
  c.fillStyle='rgba(34,48,58,.55)'; c.fillRect(0,0,VIEW_W,VIEW_H);
  pill(c,640,340,'PAUSED — P to resume',34);
}
