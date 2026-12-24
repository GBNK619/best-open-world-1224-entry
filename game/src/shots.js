// Deterministic staged scenes for the four dossier screenshots.
// Each shot places the courier, vehicles, quest and tide so one rendered
// frame proves: open world, character, route, landmarks, task, crossing.
import { DELIVERIES, byId } from './world.js';

export function stageShot(S, name){
  S.mode = 'playing';
  S.time = 42; S.elapsed = 214;
  S.coins = 340; S.hearts = 5; S.stamina = 0.85; S.shellCount = 7;
  S.toast = ''; S.toastT = 0; S.prompt = ''; S.freezeActors = true;

  if (name === 'cover'){
    // Vista between Harbor and Market Town: sea + boat left, market right,
    // courier with parcel beside the horse-cart on the road, route dotted
    // to Market Town, title banner + quest + minimap + HIGH tide gauge.
    S.done = 1; S.carrying = true;
    S.quest = { n: 2, from: 'harbor', to: 'market', pay: 48 };
    S.tideLevel = 0.92; S.tideDir = -1; S.tideTimer = 64;
    S.player.x = 880; S.player.y = 1620; S.player.angle = -0.55; S.player.face = 1; S.player.walk = 2.2;
    S.cart.x = 790; S.cart.y = 1695; S.cart.angle = -0.55; S.cart.walk = 3;
    S.boat.x = 375; S.boat.y = 1760; S.boat.angle = 0.5;
    S.vehicle = null; S.coverBanner = true;
    S.shotCam = { x: 260, y: 1150 };
    S.prompt = '';
  } else if (name === 'route'){
    // On the road from Pinewood Camp toward the Old Mill: courier on foot
    // with parcel, cart behind, NPCs, a boar, dotted route ahead.
    S.done = 2; S.carrying = true;
    S.quest = { n: 3, from: 'pinewood', to: 'mill', pay: 56 };
    S.tideLevel = 0.18; S.tideDir = 1; S.tideTimer = 71;
    S.player.x = 1420; S.player.y = 790; S.player.angle = 0.35; S.player.face = 1; S.player.walk = 4.1;
    S.cart.x = 1300; S.cart.y = 735; S.cart.angle = 0.35; S.cart.walk = 5;
    S.boat.x = 395; S.boat.y = 2010; S.boat.angle = 0.5;
    S.vehicle = null;
    S.boars[0].x = 1580; S.boars[0].y = 905; S.boars[0].face = -1;
    S.npcs[4].x = 1180; S.npcs[4].y = 820;
    S.npcs[5].x = 1680; S.npcs[5].y = 950;
    S.shotCam = { x: 900, y: 430 };
  } else if (name === 'boat'){
    // High tide: sailing the flooded salt flats toward Lighthouse Point,
    // wake behind, beam sweeping, gauge showing HIGH.
    S.done = 5; S.quest = { ...DELIVERIES[5] }; S.carrying = true;
    S.tideLevel = 0.97; S.tideDir = -1; S.tideTimer = 58;
    S.player.x = 2380; S.player.y = 2140; S.player.angle = -0.12; S.player.face = 1;
    S.boat.x = S.player.x; S.boat.y = S.player.y; S.boat.angle = -0.12;
    S.vehicle = 'boat';
    S.cart.x = byId.market.x + 120; S.cart.y = byId.market.y + 70;
    S.boars[3].x = 3150; S.boars[3].y = 1500;
    S.shotCam = { x: 2220, y: 1600 };
  } else if (name === 'map'){
    // The big map: whole world, all 8 landmark names, route, legend.
    S.done = 4; S.quest = { ...DELIVERIES[4] }; S.carrying = true;
    S.tideLevel = 0.9; S.tideDir = -1; S.tideTimer = 47;
    S.player.x = 1500; S.player.y = 1780; S.player.angle = 0.6; S.player.face = 1; S.player.walk = 1.4;
    S.cart.x = 1420; S.cart.y = 1845; S.cart.angle = 0.6;
    S.boat.x = 395; S.boat.y = 2010; S.boat.angle = 0.5;
    S.vehicle = null; S.bigMap = true;
    S.shotCam = { x: 860, y: 1420 };
  }
  S.cam.x = S.shotCam.x; S.cam.y = S.shotCam.y;
}
