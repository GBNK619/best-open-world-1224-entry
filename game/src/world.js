// Saltmere world data: one big hand-placed map, 3600 x 2600 world units.
// Eight named landmarks, roads between them, a river, a lake, the sea,
// pine forest and the tidal salt flats. Everything is generated from a
// fixed seed so every run (and every screenshot) shows the same world.

export const WORLD_W = 3600;
export const WORLD_H = 2600;

export const LANDMARKS = [
  { id: 'harbor',      name: 'Saltmere Harbor',  short: 'HARBOR',  x: 560,  y: 1880, kind: 'harbor' },
  { id: 'market',      name: 'Market Town',      short: 'MARKET',  x: 1120, y: 1480, kind: 'market' },
  { id: 'mill',        name: 'Old Mill',         short: 'MILL',    x: 1780, y: 1020, kind: 'mill' },
  { id: 'pinewood',    name: 'Pinewood Camp',    short: 'PINE',    x: 980,  y: 620,  kind: 'camp' },
  { id: 'lighthouse',  name: 'Lighthouse Point', short: 'LIGHT',   x: 3020, y: 1980, kind: 'lighthouse' },
  { id: 'observatory', name: 'Observatory Hill', short: 'OBSERV',  x: 2880, y: 520,  kind: 'observatory' },
  { id: 'flats',       name: 'Salt Flats Post',  short: 'FLATS',   x: 1880, y: 2020, kind: 'post' },
  { id: 'ferry',       name: 'Ferry Dock',       short: 'FERRY',   x: 2560, y: 1520, kind: 'ferry' },
];
export const byId = Object.fromEntries(LANDMARKS.map(l => [l.id, l]));

// Roads: polylines of waypoints. The visible route network of the world.
export const ROADS = [
  [[560,1880],[820,1700],[1120,1480]],                       // harbor -> market
  [[1120,1480],[1080,1080],[980,620]],                      // market -> pinewood
  [[1120,1480],[1450,1250],[1780,1020]],                    // market -> mill
  [[980,620],[1400,760],[1780,1020]],                       // pinewood -> mill
  [[1780,1020],[2150,900],[2500,700],[2880,520]],           // mill -> observatory
  [[1780,1020],[2150,1280],[2560,1520]],                    // mill -> ferry (bridge)
  [[1120,1480],[1500,1780],[1880,2020]],                    // market -> flats post
  [[1880,2020],[2300,1980],[2680,1960],[3020,1980]],        // flats causeway -> lighthouse
  [[2560,1520],[2780,1760],[3020,1980]],                    // ferry -> lighthouse
  [[2560,1520],[2720,1050],[2880,520]],                     // ferry -> observatory
];

// The river runs from the northern hills through the lake to the south sea.
export const RIVER = [[2050,-60],[2180,420],[2320,780],[2420,1120],[2560,1520],[2700,1960],[2880,2380],[2960,2660]];
export const LAKE = { x: 2330, y: 800, rx: 330, ry: 240 };
// Tidal salt flats: dry white pan at low tide, shallow sea at high tide.
export const FLATS = { x: 2050, y: 2180, rx: 620, ry: 300 };

export const BRIDGES = [
  { x: 2280, y: 1310, angle: 0.55 },
  { x: 2700, y: 1965, angle: 0.05 },
];

// 12-parcel quest chain: pick up at `from`, deliver to `to`, repeat.
export const DELIVERIES = [
  ['harbor','market'], ['market','mill'], ['mill','pinewood'], ['pinewood','market'],
  ['market','flats'], ['flats','lighthouse'], ['lighthouse','ferry'], ['ferry','observatory'],
  ['observatory','mill'], ['mill','harbor'], ['harbor','flats'], ['flats','market'],
].map(([from,to],i)=>({ n:i+1, from, to, pay: 40 + i*8 }));

// Deterministic RNG (mulberry32) so decoration never reshuffles.
export function rng(seed){ let a = seed>>>0; return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

function distToSeg(px,py,x1,y1,x2,y2){
  const dx=x2-x1, dy=y2-y1, L=dx*dx+dy*dy||1;
  let t=((px-x1)*dx+(py-y1)*dy)/L; t=Math.max(0,Math.min(1,t));
  const qx=x1+t*dx, qy=y1+t*dy; return Math.hypot(px-qx,py-qy);
}
export function distToRoads(x,y){
  let d=1e9; for(const r of ROADS) for(let i=0;i<r.length-1;i++) d=Math.min(d,distToSeg(x,y,r[i][0],r[i][1],r[i+1][0],r[i+1][1])); return d;
}
export function distToRiver(x,y){
  let d=1e9; for(let i=0;i<RIVER.length-1;i++) d=Math.min(d,distToSeg(x,y,RIVER[i][0],RIVER[i][1],RIVER[i+1][0],RIVER[i+1][1])); return d;
}
const inEllipse=(x,y,e,pad=0)=>{ const dx=(x-e.x)/(e.rx+pad), dy=(y-e.y)/(e.ry+pad); return dx*dx+dy*dy<1; };

// Terrain query used by movement rules: sea / river / lake are deep water,
// flooded flats are shallow, the causeway road stays dry at any tide.
export function terrainAt(x,y,tideLevel){ // tideLevel 0..1
  if (x < 330 + Math.sin(y*0.004)*70) return 'sea';
  if (y > 2400 + Math.sin(x*0.003)*60) return 'sea';
  if (inEllipse(x,y,LAKE)) return 'lake';
  if (distToRiver(x,y) < 78) {
    for (const b of BRIDGES) if (Math.hypot(x-b.x,y-b.y) < 105) return 'bridge';
    return 'river';
  }
  if (inEllipse(x,y,FLATS)) {
    if (distToRoads(x,y) < 46) return 'causeway';
    return tideLevel > 0.45 ? 'flooded' : 'saltpan';
  }
  return 'land';
}
export const isDeepWater = t => t==='sea'||t==='river'||t==='lake';

// ---- Generated decoration (seeded, culled at draw time) ----
function scatter(seed,count,accept){
  const r=rng(seed), out=[]; let guard=count*30;
  while(out.length<count && guard-->0){
    const x=60+r()*(WORLD_W-120), y=60+r()*(WORLD_H-120);
    if(accept(x,y,r)) out.push({x,y,s:0.75+r()*0.7,v:r()});
  }
  return out;
}
const clearOf = (x,y) => distToRoads(x,y)>85 && LANDMARKS.every(l=>Math.hypot(x-l.x,y-l.y)>190)
  && !isDeepWater(terrainAt(x,y,0)) && terrainAt(x,y,0)!=='saltpan';

export const PINES = scatter(11, 340, (x,y,r)=> clearOf(x,y) && (
  (x<1750 && y<1150 && r()<0.92) || (x>2400 && y<900 && r()<0.5) || r()<0.10));
export const OAKS  = scatter(23, 130, (x,y,r)=> clearOf(x,y) && r()<0.9);
export const ROCKS = scatter(37, 90,  (x,y)=> distToRoads(x,y)>60 && !isDeepWater(terrainAt(x,y,0)));
export const FLOWERS = scatter(41, 260, (x,y)=> clearOf(x,y));
export const REEDS = scatter(53, 120, (x,y)=>{ const d=distToRiver(x,y); return d>70&&d<125; });

// Houses cluster around the settled landmarks.
export const HOUSES = (()=>{ const r=rng(67), out=[];
  const towns=[['market',9,240],['harbor',6,210],['pinewood',4,180],['flats',3,150],['ferry',3,150]];
  for(const [id,n,rad] of towns){ const c=byId[id];
    for(let i=0;i<n;i++){ const a=r()*Math.PI*2, d=95+r()*rad;
      const x=c.x+Math.cos(a)*d, y=c.y+Math.sin(a)*d*0.8;
      if(!isDeepWater(terrainAt(x,y,0)) && terrainAt(x,y,0)!=='saltpan' && distToRoads(x,y)>62)
        out.push({x,y,w:64+r()*36,h:52+r()*26,roof:['#c8503c','#b85c38','#8c4a56','#2e6f73'][i%4],v:r()});
    } }
  return out; })();

// 24 collectible tide shells, mostly on the flats and the shore.
export const SHELLS = (()=>{ const r=rng(71), out=[];
  for(let i=0;i<16;i++){ const a=r()*Math.PI*2, d=Math.sqrt(r())*0.85;
    out.push({x:FLATS.x+Math.cos(a)*FLATS.rx*d, y:FLATS.y+Math.sin(a)*FLATS.ry*d, taken:false}); }
  for(let i=0;i<8;i++) out.push({x:380+r()*220, y:300+r()*2000, taken:false});
  return out; })();

export const NPC_DEFS = [
  { name:'Maren',  home:'market',  coat:'#2e6f73' }, { name:'Tomas', home:'market', coat:'#c8503c' },
  { name:'Old Ivo',home:'harbor',  coat:'#5b4a8a' }, { name:'Pell',  home:'harbor', coat:'#b8862e' },
  { name:'Sanna',  home:'pinewood',coat:'#3f7a3a' }, { name:'Bram',  home:'mill',   coat:'#8c4a56' },
  { name:'Yara',   home:'ferry',   coat:'#2563eb' }, { name:'Noor',  home:'flats',  coat:'#c2703c' },
];
