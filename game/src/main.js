// Saltmere Crossing — Tideline Courier.
// An open-world delivery game: cross a 3600x2600 world between 8 named
// landmarks on foot, by horse-cart and by sailboat, delivering 12 parcels
// while the tide floods and drains the salt flats, redrawing the route.
import { WORLD_W, WORLD_H, LANDMARKS, DELIVERIES, NPC_DEFS, SHELLS, byId,
         terrainAt, isDeepWater, distToRoads, rng } from './world.js';
import { drawWorld, drawHUD, drawBigMap, drawMenu, drawWin, drawPaused, drawCoverBanner } from './render.js';
import { stageShot } from './shots.js';
import { unlockAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');

const S = {
  mode: 'menu', shot, time: 0, elapsed: 0,
  cam: { x: 0, y: 0 },
  player: { x: byId.harbor.x + 60, y: byId.harbor.y + 40, angle: -0.6, face: 1, walk: 0, vx: 0, vy: 0 },
  vehicle: null, // null | 'cart' | 'boat'
  cart: { x: byId.market.x + 120, y: byId.market.y + 70, angle: 0.4, walk: 0 },
  boat: { x: byId.harbor.x - 170, y: byId.harbor.y + 130, angle: 0.2 },
  quest: DELIVERIES[0], done: 0, carrying: false, questStart: 0,
  coins: 0, hearts: 5, stamina: 1, shellCount: 0,
  shells: SHELLS.map(s => ({ ...s })),
  tideLevel: 0.15, tideDir: 1, tideTimer: 90, tidePhase: 0,
  flare: 0, flareCd: 0, hurtCd: 0, prompt: '', toast: '', toastT: 0,
  waypoint: null, bigMap: false, coverBanner: false,
  npcs: [], boars: [],
};
const rand = rng(seed * 7919 + 13);
S.npcs = NPC_DEFS.map((d, i) => {
  const home = byId[d.home];
  return { ...d, x: home.x + (rand() - 0.5) * 320, y: home.y + (rand() - 0.5) * 240,
           tx: home.x, ty: home.y, walk: rand() * 6, wait: rand() * 3, homeX: home.x, homeY: home.y };
});
const BOAR_HOMES = [[1400, 900], [2300, 600], [700, 1100], [2650, 1750], [1600, 1600], [3100, 1100]];
S.boars = BOAR_HOMES.map(([x, y]) => ({ x, y, hx: x, hy: y, walk: rand() * 6, face: 1, flee: 0 }));

function toast(msg){ S.toast = msg; S.toastT = 3.2; }
function reset(){
  S.done = 0; S.quest = DELIVERIES[0]; S.carrying = false; S.coins = 0;
  S.hearts = 5; S.shellCount = 0; S.elapsed = 0; S.questStart = 0;
  S.shells.forEach(s => s.taken = false);
  S.vehicle = null;
  S.player.x = byId.harbor.x + 60; S.player.y = byId.harbor.y + 40;
  S.cart = { x: byId.market.x + 120, y: byId.market.y + 70, angle: 0.4, walk: 0 };
  S.boat = { x: byId.harbor.x - 170, y: byId.harbor.y + 130, angle: 0.2 };
  S.tideLevel = 0.15; S.tideDir = 1; S.tideTimer = 90;
  S.mode = 'playing'; S.bigMap = false; S.waypoint = null;
  toast('Collect parcel 1 at Saltmere Harbor!');
}

// ---------------- input ----------------
const keys = new Set();
addEventListener('keydown', e => {
  unlockAudio();
  const k = e.key.toLowerCase();
  if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  if (k === 'enter'){ if (S.mode === 'menu' || S.mode === 'won') reset(); }
  if (k === 'r' && S.mode !== 'menu') reset();
  if (k === 'p' && (S.mode === 'playing' || S.mode === 'paused'))
    S.mode = S.mode === 'playing' ? 'paused' : 'playing';
  if (k === 'm' && S.mode === 'playing') S.bigMap = !S.bigMap;
  if (k === 'escape') S.bigMap = false;
  if (k === 'e' && S.mode === 'playing') interact();
  if (k === ' ' && S.mode === 'playing') flare();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', e => {
  unlockAudio();
  if (S.mode === 'menu'){ reset(); return; }
  if (S.mode !== 'playing') return;
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * 1280 / r.width, my = (e.clientY - r.top) * 720 / r.height;
  S.waypoint = { x: S.cam.x + mx, y: S.cam.y + my };
  toast('Waypoint set');
});

function flare(){
  if (S.flareCd > 0) return;
  S.flare = 0.6; S.flareCd = 5; sfx.flare();
  for (const b of S.boars)
    if (Math.hypot(b.x - S.player.x, b.y - S.player.y) < 330) b.flee = 2.6;
  toast('Lantern flare! Boars scatter');
}

function interact(){
  const p = S.player;
  if (S.vehicle){ // dismount: step off beside the vehicle
    const v = S.vehicle === 'cart' ? S.cart : S.boat;
    v.x = p.x; v.y = p.y; v.angle = p.angle;
    if (S.vehicle === 'boat'){
      // step ashore: nudge toward nearest dry-ish spot
      let best = null;
      for (let a = 0; a < Math.PI * 2; a += 0.4)
        for (const d of [70, 110, 160]){
          const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
          if (!isDeepWater(terrainAt(x, y, S.tideLevel))){ best = { x, y }; a = 99; break; }
        }
      if (best){ p.x = best.x; p.y = best.y; }
    } else { p.x += Math.cos(p.angle + Math.PI / 2) * 56; p.y += Math.sin(p.angle + Math.PI / 2) * 56; }
    toast(S.vehicle === 'cart' ? 'Off the cart' : 'Ashore');
    S.vehicle = null; sfx.mount(); return;
  }
  // quest pickup / delivery first
  if (S.quest){
    const target = byId[S.carrying ? S.quest.to : S.quest.from];
    if (Math.hypot(p.x - target.x, p.y - target.y) < 150){
      if (!S.carrying){
        S.carrying = true; S.questStart = S.elapsed; sfx.pickup();
        toast(`Parcel ${S.done + 1} collected → ${byId[S.quest.to].name}`);
      } else {
        const bonus = Math.max(0, 60 - Math.floor((S.elapsed - S.questStart) / 4));
        const pay = S.quest.pay + bonus;
        S.coins += pay; S.done++; S.carrying = false; sfx.deliver(); sfx.coin();
        if (S.done >= 12){ S.mode = 'won'; sfx.win(); }
        else { S.quest = DELIVERIES[S.done];
          toast(`Delivered! +${pay} coins · next: ${byId[S.quest.from].name}`); }
      }
      return;
    }
  }
  if (Math.hypot(p.x - S.cart.x, p.y - S.cart.y) < 110){
    S.vehicle = 'cart'; p.x = S.cart.x; p.y = S.cart.y; p.angle = S.cart.angle;
    toast('Horse-cart! Fast on roads'); sfx.mount(); return;
  }
  if (Math.hypot(p.x - S.boat.x, p.y - S.boat.y) < 130){
    S.vehicle = 'boat'; p.x = S.boat.x; p.y = S.boat.y; p.angle = S.boat.angle;
    toast('Sailboat! Water only'); sfx.mount(); return;
  }
}

// ---------------- update ----------------
function tryMove(nx, ny){
  const p = S.player;
  const t = terrainAt(nx, ny, S.tideLevel);
  if (S.vehicle === 'boat'){
    if (!(isDeepWater(t) || t === 'flooded')) return false;
  } else if (isDeepWater(t)) return false;
  p.x = Math.max(30, Math.min(WORLD_W - 30, nx));
  p.y = Math.max(30, Math.min(WORLD_H - 30, ny));
  return true;
}

function update(dt){
  S.time += dt;
  if (S.toastT > 0) S.toastT -= dt;
  if (S.flare > 0) S.flare -= dt;
  if (S.flareCd > 0) S.flareCd -= dt;
  if (S.hurtCd > 0) S.hurtCd -= dt;
  if (S.mode !== 'playing'){
    // gentle menu drift over the harbor
    S.cam.x = 240 + Math.sin(S.time * 0.05) * 160;
    S.cam.y = 1400 + Math.cos(S.time * 0.04) * 120;
    updateNPCs(dt);
    return;
  }
  S.elapsed += dt;

  // --- tide: full rise/fall cycle, ~90 s each way, the route redraws ---
  S.tideTimer -= dt;
  const target = S.tideDir > 0 ? 1 : 0;
  S.tideLevel += Math.sign(target - S.tideLevel) * dt / 26;
  S.tideLevel = Math.max(0, Math.min(1, S.tideLevel));
  if (S.tideTimer <= 0){
    S.tideDir *= -1; S.tideTimer = 90; sfx.tide();
    toast(S.tideDir > 0 ? 'TIDE RISING — flats flooding, boat shortcut opens!'
                        : 'TIDE FALLING — flats draining, foot path + shells open!');
    // if standing on flooding flats, wade (slowed) — never trapped
  }

  // --- movement ---
  let dx = 0, dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  const p = S.player, moving = dx || dy;
  const sprint = (keys.has('shift')) && S.stamina > 0.02 && !S.vehicle;
  S.stamina = Math.max(0, Math.min(1, S.stamina + (sprint && moving ? -dt * 0.32 : dt * 0.22)));
  let speed = 235;
  const here = terrainAt(p.x, p.y, S.tideLevel);
  if (S.vehicle === 'cart') speed = distToRoads(p.x, p.y) < 55 ? 470 : 255;
  else if (S.vehicle === 'boat') speed = here === 'flooded' ? 300 : 390;
  else if (sprint) speed = 375;
  if (here === 'flooded' && !S.vehicle) speed *= 0.45;      // wading
  if (here === 'saltpan' && !S.vehicle) speed *= 0.85;      // crunchy salt
  if (moving){
    const L = Math.hypot(dx, dy); dx /= L; dy /= L;
    const want = Math.atan2(dy, dx);
    let diff = want - p.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    p.angle += diff * Math.min(1, dt * (S.vehicle ? 5 : 14));
    if (dx) p.face = dx > 0 ? 1 : -1;
    const step = speed * dt;
    if (!tryMove(p.x + dx * step, p.y + dy * step)){
      if (!tryMove(p.x + dx * step, p.y)) tryMove(p.x, p.y + dy * step);
    }
    p.walk += dt * (S.vehicle === 'cart' ? 13 : 11) * (speed / 235);
    if (S.vehicle === 'cart'){ S.cart.x = p.x; S.cart.y = p.y; S.cart.angle = p.angle; S.cart.walk = p.walk; }
    if (S.vehicle === 'boat'){ S.boat.x = p.x; S.boat.y = p.y; S.boat.angle = p.angle; }
  }

  // --- prompt text ---
  S.prompt = '';
  if (S.vehicle) S.prompt = S.vehicle === 'cart' ? 'E — step off the cart' : 'E — step ashore';
  else if (S.quest){
    const t = byId[S.carrying ? S.quest.to : S.quest.from];
    if (Math.hypot(p.x - t.x, p.y - t.y) < 150)
      S.prompt = S.carrying ? `E — deliver parcel ${S.done + 1} at ${t.name}` : `E — collect parcel ${S.done + 1}`;
    else if (Math.hypot(p.x - S.cart.x, p.y - S.cart.y) < 110) S.prompt = 'E — drive the horse-cart';
    else if (Math.hypot(p.x - S.boat.x, p.y - S.boat.y) < 130) S.prompt = 'E — sail the boat';
  }

  // --- shells ---
  for (const sh of S.shells){
    if (sh.taken) continue;
    if (Math.hypot(p.x - sh.x, p.y - sh.y) < 46 &&
        terrainAt(sh.x, sh.y, S.tideLevel) !== 'flooded'){
      sh.taken = true; S.shellCount++; S.coins += 15; sfx.shell();
      toast(`Tide shell ${S.shellCount}/24 · +15 coins`);
    }
  }

  if (!S.freezeActors){ updateNPCs(dt); updateBoars(dt); }

  // camera follows, clamped to the world
  const tx = Math.max(0, Math.min(WORLD_W - 1280, p.x - 640));
  const ty = Math.max(0, Math.min(WORLD_H - 720, p.y - 360));
  S.cam.x += (tx - S.cam.x) * Math.min(1, dt * 6);
  S.cam.y += (ty - S.cam.y) * Math.min(1, dt * 6);
}

function updateNPCs(dt){
  for (const n of S.npcs){
    if (n.wait > 0){ n.wait -= dt; continue; }
    const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
    if (d < 14){ n.wait = 1 + rand() * 3;
      n.tx = n.homeX + (rand() - 0.5) * 420; n.ty = n.homeY + (rand() - 0.5) * 300; continue; }
    n.x += dx / d * 62 * dt; n.y += dy / d * 62 * dt; n.walk += dt * 8;
  }
}
function updateBoars(dt){
  const p = S.player;
  for (const b of S.boars){
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    let tx = b.hx, ty = b.hy, sp = 55;
    if (b.flee > 0){ b.flee -= dt; tx = b.x + (b.x - p.x); ty = b.y + (b.y - p.y); sp = 300; }
    else if (d < 300 && S.mode === 'playing' && S.vehicle !== 'boat'){ tx = p.x; ty = p.y; sp = 205; }
    const dx = tx - b.x, dy = ty - b.y, L = Math.hypot(dx, dy) || 1;
    if (L > 8){ b.x += dx / L * sp * dt; b.y += dy / L * sp * dt; b.walk += dt * 10; b.face = dx >= 0 ? 1 : -1; }
    if (d < 52 && S.hurtCd <= 0 && S.vehicle !== 'boat'){
      S.hearts--; S.hurtCd = 1.4; sfx.hurt();
      const kx = (p.x - b.x) / (d || 1), ky = (p.y - b.y) / (d || 1);
      tryMove(p.x + kx * 120, p.y + ky * 120);
      toast(S.hearts > 0 ? 'Boar charge! Space = lantern flare' : 'Knocked out — waking at the Harbor');
      if (S.hearts <= 0){
        S.hearts = 5; S.vehicle = null;
        p.x = byId.harbor.x + 60; p.y = byId.harbor.y + 40;
      }
    }
  }
}

// ---------------- frame ----------------
function frame(){
  ctx.clearRect(0, 0, 1280, 720);
  if (S.mode === 'menu' && !S.shot){ drawMenu(ctx, S); return; }
  drawWorld(ctx, S);
  drawHUD(ctx, S);
  if (S.coverBanner) drawCoverBanner(ctx);
  if (S.bigMap) drawBigMap(ctx, S);
  if (S.mode === 'won') drawWin(ctx, S);
  if (S.mode === 'paused') drawPaused(ctx);
}

if (shot){
  stageShot(S, shot);
  // settle a few deterministic steps so staged scenes look alive
  for (let i = 0; i < 30; i++) update(1 / 30);
  // re-pin camera exactly where the shot staged it
  if (S.shotCam){ S.cam.x = S.shotCam.x; S.cam.y = S.shotCam.y; }
  frame();
} else {
  let last = performance.now();
  const loop = now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); frame();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
