// Tiny WebAudio bleeps. Silent until the first key press or click,
// so the page never makes noise on its own. No audio files, no network.
let ctx = null;
export function unlockAudio(){
  if (!ctx){ try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){ ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
function tone(freq, dur, type='sine', vol=0.12, slide=0, delay=0){
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq+slide), t+dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t+dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t+dur+0.02);
}
export const sfx = {
  pickup(){ tone(660,0.12,'triangle',0.14); tone(880,0.16,'triangle',0.14,0,0.09); },
  deliver(){ [523,659,784,1046].forEach((f,i)=>tone(f,0.18,'triangle',0.15,0,i*0.09)); },
  coin(){ tone(1320,0.09,'square',0.05); tone(1760,0.14,'square',0.05,0,0.07); },
  shell(){ tone(990,0.14,'sine',0.12,420); },
  hurt(){ tone(220,0.22,'sawtooth',0.10,-120); },
  flare(){ tone(440,0.35,'sine',0.13,660); },
  mount(){ tone(392,0.12,'triangle',0.12); tone(587,0.16,'triangle',0.12,0,0.1); },
  tide(){ tone(196,0.7,'sine',0.10,98); tone(294,0.7,'sine',0.07,0,0.15); },
  win(){ [523,659,784,1046,1318].forEach((f,i)=>tone(f,0.3,'triangle',0.15,0,i*0.14)); },
};
