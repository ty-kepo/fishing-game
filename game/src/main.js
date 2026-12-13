// Lantern Tide — boot, input (keyboard / mouse / touch) and screenshot poses.
import { VIEW } from './config.js';
import { newGame, update, beginCharge, releaseCharge, reelInEmpty, buyUpgrade, restart, say, spawnFish } from './game.js';
import { draw } from './render.js';
import { setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || ((Math.random() * 1e9) | 0);
const g = newGame(seed);

function announce() {
  status.textContent = `Lantern Tide. Mode ${g.mode}. ${g.coins} coins, ${g.catches} fish caught.`;
}

function press() {
  if (g.mode === 'end') { restart(g); return; }
  beginCharge(g);
  announce();
}
function release() { releaseCharge(g); }

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  if (k === ' ' || k === 'enter') press();
  else if (k === 'w' || k === 'arrowup') { if (g.lure) g.lure.jig = -1; }
  else if (k === 's' || k === 'arrowdown') { if (g.lure) g.lure.jig = 1; }
  else if (k === 'a' || k === 'arrowleft') g.aimX = Math.max(260, g.aimX - 46);
  else if (k === 'd' || k === 'arrowright') g.aimX = Math.min(962, g.aimX + 46);
  else if (k === 'r') { if (g.mode === 'wait' || g.mode === 'bite') reelInEmpty(g); else if (g.mode !== 'title') restart(g); }
  else if (k === 'b' || k === 'tab') { e.preventDefault(); if (g.mode !== 'title' && g.mode !== 'end') g.shopOpen = !g.shopOpen; }
  else if (k === '1' || k === '2' || k === '3') {
    if (g.shopOpen) buyUpgrade(g, ['bait', 'line', 'lantern'][Number(k) - 1]);
    else say(g, 'Press B to open the tackle shop first.');
  } else if (k === 'p') g.paused = !g.paused;
  else if (k === 'm') { setMuted(!isMuted()); say(g, isMuted() ? 'Sound off.' : 'Sound on.'); }
  announce();
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === ' ') release();
  if ((k === 'w' || k === 'arrowup') && g.lure && g.lure.jig < 0) g.lure.jig = 0;
  if ((k === 's' || k === 'arrowdown') && g.lure && g.lure.jig > 0) g.lure.jig = 0;
});

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  const src = e.touches ? e.touches[0] : e;
  return {
    x: (src.clientX - rect.left) * (VIEW.w / rect.width),
    y: (src.clientY - rect.top) * (VIEW.h / rect.height),
  };
}
canvas.addEventListener('mousemove', (e) => {
  const p = canvasPoint(e);
  if (p.x < VIEW.panelX) g.aimX = Math.max(260, Math.min(962, p.x));
});
canvas.addEventListener('mousedown', (e) => {
  const p = canvasPoint(e);
  if (p.x >= VIEW.panelX && g.shopOpen) {
    const idx = Math.floor((p.y - 334) / 42);
    if (idx >= 0 && idx < 3) { buyUpgrade(g, ['bait', 'line', 'lantern'][idx]); return; }
  }
  press();
});
window.addEventListener('mouseup', release);
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const p = canvasPoint(e);
  if (p.x < VIEW.panelX) g.aimX = Math.max(260, Math.min(962, p.x));
  press();
}, { passive: false });
canvas.addEventListener('touchend', (e) => { e.preventDefault(); release(); }, { passive: false });

// Deterministic poses for the hand-in screenshots (?shot=...&seed=7).
function poseForScreenshot(name) {
  g.time = 6.4;
  if (name === 'start') { g.mode = 'title'; return; }
  g.mode = 'aim'; g.coins = 148; g.catches = 5; g.dayLeft = 112;
  g.log = [
    { name: 'Ember Snapper', kg: 2.4, coins: 46, rare: 1, hue: 12 },
    { name: 'Moonfin Tuna', kg: 4.1, coins: 127, rare: 2, hue: 232 },
    { name: 'Striped Mackerel', kg: 1.2, coins: 16, rare: 0, hue: 168 },
    { name: 'Silver Sardine', kg: 0.5, coins: 5, rare: 0, hue: 205 },
  ];
  g.upgrades = { bait: 1, line: 1, lantern: 0 };
  if (name === 'fight') {
    const tuna = spawnFish(g, true);
    tuna.sp = g.fishes[0].sp; // replaced below with a big species
    const big = { id: 'tuna', name: 'Moonfin Tuna', depth: [262, 372], kg: [3, 8], value: 31, fight: 1.55, hue: 232, len: 80, rare: 2 };
    tuna.sp = big; tuna.x = 618; tuna.y = 322; tuna.kg = 5.6; tuna.hooked = true; tuna.state = 'hooked';
    g.fishes.push(tuna);
    g.hooked = tuna; g.mode = 'fight'; g.tension = 63; g.reelProgress = 58; g.reeling = true;
    g.lure = { x: tuna.x - 36, y: tuna.y, depth: tuna.y, jig: 0 };
    say(g, 'Hold to reel — ease off before the tension hits red!', 99);
  } else if (name === 'catch') {
    const koi = spawnFish(g, true);
    koi.sp = { id: 'koi', name: 'Golden Lantern Koi', depth: [330, 440], kg: [1, 2.6], value: 95, fight: 1.2, hue: 44, len: 60, rare: 3 };
    koi.kg = 2.1; koi.x = 0; koi.y = 0; koi.vx = 1; koi.phase = 1.2;
    g.catches = 6; g.coins = 348;
    g.log.unshift({ name: 'Golden Lantern Koi', kg: 2.1, coins: 200, rare: 3, hue: 44 });
    g.banner = { fish: koi, coins: 200, until: 1e9 };
    g.mode = 'caught'; g.shopOpen = true; g.dayLeft = 74;
  } else if (name === 'end') {
    g.mode = 'end'; g.coins = 512; g.catches = 11; g.bestKg = 6.42; g.escaped = 2;
    g.won = true; g.grade = 'A'; g.dayLeft = 0;
    g.log.unshift({ name: 'Reef Grouper', kg: 6.42, coins: 154, rare: 1, hue: 96 });
  }
}
const shot = params.get('shot');
if (shot) poseForScreenshot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(g, dt);
  else g.time += dt * 0.25; // gentle motion only, pose stays put
  draw(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce();
