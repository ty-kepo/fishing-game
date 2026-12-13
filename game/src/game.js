// Lantern Tide — core simulation: casting, bites, the reel fight, the market.
import { VIEW, DAY_SECONDS, MARKET_ORDER, SPECIES, UPGRADES, gradeFor } from './config.js';
import { sfx } from './audio.js';

export function makeRng(seed) {
  let a = seed >>> 0 || 1;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const fisher = { x: 148, y: VIEW.pierDeckY, rodTipX: 196, rodTipY: 128 };

export function newGame(seed = (Math.random() * 1e9) | 0) {
  const rng = makeRng(seed);
  const g = {
    rng, mode: 'title', time: 0, dayLeft: DAY_SECONDS,
    aimX: 560, power: 0, charging: false,
    lure: null, hooked: null, biteTimer: 0, biteFish: null,
    tension: 0, reelProgress: 0, reeling: false, fightClock: 0,
    coins: 0, catches: 0, escaped: 0, bestKg: 0, log: [],
    upgrades: { bait: 0, line: 0, lantern: 0 },
    shopOpen: false, paused: false, banner: null, message: '',
    messageUntil: 0, particles: [], ripples: [], fishes: [],
    won: false, grade: '', shake: 0, castAnim: 0,
  };
  for (let i = 0; i < 11; i++) g.fishes.push(spawnFish(g, true));
  return g;
}

function pickSpecies(g) {
  const lantern = g.upgrades.lantern;
  const weights = SPECIES.map((s) => {
    let w = [34, 28, 17, 11, 7, 2.2][SPECIES.indexOf(s)];
    if (s.rare >= 2) w *= 1 + lantern * 0.85;
    if (s.rare === 1) w *= 1 + lantern * 0.3;
    return w;
  });
  let roll = g.rng() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < SPECIES.length; i++) { roll -= weights[i]; if (roll <= 0) return SPECIES[i]; }
  return SPECIES[0];
}

export function spawnFish(g, anywhere = false) {
  const sp = pickSpecies(g);
  const dir = g.rng() < 0.5 ? -1 : 1;
  return {
    sp, x: anywhere ? 230 + g.rng() * 740 : (dir > 0 ? 215 : 985),
    y: sp.depth[0] + g.rng() * (sp.depth[1] - sp.depth[0]),
    vx: dir * (16 + g.rng() * 30), phase: g.rng() * Math.PI * 2,
    kg: sp.kg[0] + g.rng() * (sp.kg[1] - sp.kg[0]),
    state: 'swim', interest: 0, hooked: false,
  };
}

export function say(g, text, seconds = 2.6) {
  g.message = text;
  g.messageUntil = g.time + seconds;
}

export function startDay(g) {
  if (g.mode !== 'title') return;
  g.mode = 'aim';
  say(g, 'Hold SPACE / mouse to charge, release to cast!', 4);
  sfx.bell();
}

export function beginCharge(g) {
  if (g.mode === 'title') { startDay(g); return; }
  if (g.mode === 'aim' && !g.shopOpen) { g.mode = 'charge'; g.power = 0; g.charging = true; }
  else if (g.mode === 'fight') g.reeling = true;
  else if (g.mode === 'bite') hookFish(g);
}

export function releaseCharge(g) {
  if (g.mode === 'charge') castLure(g);
  g.reeling = false;
}

export function castLure(g) {
  const reach = 300 + g.power * 6.4; // power 0..100 -> x up to ~940
  const tx = Math.min(962, fisher.rodTipX + reach * (0.72 + 0.28 * ((g.aimX - 260) / 700)));
  g.lure = { x: fisher.rodTipX, y: fisher.rodTipY, tx, ty: VIEW.waterY + 6, t: 0, depth: VIEW.waterY + 46, jig: 0 };
  g.mode = 'cast';
  g.castAnim = 1;
  g.charging = false;
  sfx.cast();
}

function splash(g, x, y, n = 16) {
  g.ripples.push({ x, y, r: 4, alpha: 0.85 });
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: (g.rng() - 0.5) * 130, vy: -40 - g.rng() * 110,
      life: 0.55 + g.rng() * 0.4, kind: 'drop',
    });
  }
}

function hookFish(g) {
  const f = g.biteFish;
  if (!f) return;
  f.hooked = true; f.state = 'hooked';
  g.hooked = f; g.biteFish = null;
  g.mode = 'fight'; g.tension = 34; g.reelProgress = 8; g.fightClock = 0;
  splash(g, f.x, VIEW.waterY + 4, 22);
  say(g, `Hooked! Hold to reel — keep tension out of the red!`, 3);
  sfx.hook();
}

function landFish(g) {
  const f = g.hooked;
  const coins = Math.max(2, Math.round(f.kg * f.sp.value));
  g.coins += coins; g.catches += 1;
  g.bestKg = Math.max(g.bestKg, f.kg);
  g.log.unshift({ name: f.sp.name, kg: f.kg, coins, rare: f.sp.rare, hue: f.sp.hue });
  g.banner = { fish: f, coins, until: g.time + 2.8 };
  g.fishes = g.fishes.filter((x) => x !== f);
  g.fishes.push(spawnFish(g));
  g.hooked = null; g.lure = null; g.mode = 'caught';
  splash(g, 250, VIEW.waterY + 2, 26);
  sfx.caught(f.sp.rare);
  setTimeout(() => sfx.coin(), 260);
}

function loseFish(g, why) {
  if (g.hooked) { g.hooked.hooked = false; g.hooked.state = 'swim'; g.hooked.vx *= -2.2; }
  g.hooked = null; g.lure = null; g.escaped += 1; g.mode = 'aim'; g.shake = 0.35;
  say(g, why, 3);
  sfx.snap();
}

export function buyUpgrade(g, id) {
  const up = UPGRADES.find((u) => u.id === id);
  const level = g.upgrades[id];
  if (!up || level >= 3) { say(g, 'Already at max level.'); sfx.denied(); return false; }
  const cost = up.cost[level];
  if (g.coins < cost) { say(g, `Need ${cost} coins for ${up.name}.`); sfx.denied(); return false; }
  g.coins -= cost; g.upgrades[id] += 1;
  say(g, `${up.name} upgraded to level ${level + 1}!`);
  sfx.buy();
  return true;
}

function endDay(g) {
  g.mode = 'end';
  g.won = g.coins >= MARKET_ORDER;
  g.grade = gradeFor(g.coins, g.catches);
  if (g.won) sfx.win(); else sfx.lose();
}

function updateFish(g, f, dt) {
  f.phase += dt * (2.2 + Math.abs(f.vx) / 26);
  if (f.hooked) {
    // Struggle: darts side to side, dives when tension is high.
    const dart = Math.sin(g.fightClock * 2.6 + f.phase) * 150 * f.sp.fight;
    f.x += (dart - (g.reeling ? 120 : -30)) * dt;
    f.x = Math.max(235, Math.min(972, f.x));
    f.y += Math.sin(g.fightClock * 3.4) * 46 * dt + (g.tension > 72 ? 26 * dt : -8 * dt);
    f.y = Math.max(VIEW.waterY + 26, Math.min(452, f.y));
    if (g.rng() < dt * 6) splash(g, f.x, VIEW.waterY + 3, 5);
    return;
  }
  if (g.lure && (g.mode === 'wait' || g.mode === 'bite') && f.state !== 'flee') {
    const dx = g.lure.x - f.x, dy = g.lure.depth - f.y;
    const dist = Math.hypot(dx, dy);
    const sense = 150 + g.upgrades.bait * 55;
    if (dist < sense) {
      f.interest += dt * (1.6 - dist / sense) * (1 + g.upgrades.bait * 0.35);
      f.x += Math.sign(dx) * Math.min(Math.abs(dx), 52 * dt);
      f.y += Math.sign(dy) * Math.min(Math.abs(dy), 34 * dt);
      f.vx = Math.sign(dx || 1) * Math.abs(f.vx);
      if (f.interest > 1 && dist < 30 && g.mode === 'wait') {
        g.mode = 'bite'; g.biteFish = f; g.biteTimer = 0.85;
        say(g, 'BITE! Press SPACE / click NOW!', 1.2);
        sfx.bite();
      }
      return;
    }
    f.interest = Math.max(0, f.interest - dt * 0.4);
  }
  f.x += f.vx * dt;
  f.y += Math.sin(f.phase) * 7 * dt;
  if (f.x < 222) { f.x = 222; f.vx = Math.abs(f.vx); }
  if (f.x > 982) { f.x = 982; f.vx = -Math.abs(f.vx); }
  f.y = Math.max(f.sp.depth[0] - 14, Math.min(f.sp.depth[1] + 14, f.y));
}

export function update(g, dt) {
  g.time += dt;
  g.shake = Math.max(0, g.shake - dt);
  g.castAnim = Math.max(0, g.castAnim - dt * 2.2);
  for (const p of g.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.life -= dt; }
  g.particles = g.particles.filter((p) => p.life > 0);
  for (const r of g.ripples) { r.r += 46 * dt; r.alpha -= dt * 0.9; }
  g.ripples = g.ripples.filter((r) => r.alpha > 0);
  if (g.paused || g.mode === 'title' || g.mode === 'end') {
    g.fishes.forEach((f) => { if (!f.hooked) updateFish(g, f, dt * 0.6); });
    return;
  }
  if (!g.shopOpen) {
    g.dayLeft -= dt;
    if (g.dayLeft <= 0) { g.dayLeft = 0; endDay(g); return; }
  }

  if (g.mode === 'charge') g.power = Math.min(100, g.power + dt * 72);
  if (g.mode === 'cast' && g.lure) {
    g.lure.t += dt * 1.5;
    const t = Math.min(1, g.lure.t);
    g.lure.x = fisher.rodTipX + (g.lure.tx - fisher.rodTipX) * t;
    g.lure.y = fisher.rodTipY + (g.lure.ty - fisher.rodTipY) * t - Math.sin(t * Math.PI) * 120;
    if (t >= 1) {
      g.mode = 'wait';
      splash(g, g.lure.x, VIEW.waterY + 4, 18);
      say(g, 'Lure in the water. W/S or ↑/↓ change depth. R reels in empty.', 3.4);
      sfx.splash();
    }
  }
  if (g.mode === 'wait' && g.lure) {
    g.lure.depth += g.lure.jig * 95 * dt;
    g.lure.depth = Math.max(VIEW.waterY + 24, Math.min(452, g.lure.depth));
    g.lure.y = g.lure.depth + Math.sin(g.time * 2.4) * 3;
    if (g.rng() < dt * 1.4) g.ripples.push({ x: g.lure.x, y: VIEW.waterY + 4, r: 3, alpha: 0.6 });
  }
  if (g.mode === 'bite') {
    g.biteTimer -= dt;
    if (g.biteTimer <= 0) {
      if (g.biteFish) { g.biteFish.interest = 0; g.biteFish.state = 'flee'; g.biteFish.vx *= -2.4; }
      g.biteFish = null; g.mode = 'wait';
      say(g, 'Too slow — it spat the hook. Wait for the next bite.', 2.6);
      sfx.nibble();
    }
  }
  if (g.mode === 'fight' && g.hooked) {
    g.fightClock += dt;
    const f = g.hooked;
    const surge = 0.75 + 0.55 * Math.max(0, Math.sin(g.fightClock * 1.7 + 1));
    if (g.reeling) {
      g.reelProgress += dt * (17 - f.sp.fight * 3.4);
      g.tension += dt * (26 * f.sp.fight * surge) / (1 + g.upgrades.line * 0.38);
      if (g.rng() < dt * 9) sfx.reel();
    } else {
      g.tension -= dt * 44;
      g.reelProgress -= dt * 3.2 * f.sp.fight;
    }
    g.tension = Math.max(0, g.tension);
    g.reelProgress = Math.max(0, Math.min(100, g.reelProgress));
    if (g.tension >= 100) loseFish(g, 'SNAP! The line broke — ease off when tension spikes.');
    else if (g.reelProgress >= 100) landFish(g);
    else if (g.fightClock > 42) loseFish(g, 'It shook free after a long fight.');
  }
  if (g.mode === 'caught' && g.banner && g.time > g.banner.until) {
    g.banner = null; g.mode = 'aim';
    say(g, g.coins >= MARKET_ORDER ? 'Market order filled! Keep fishing for a better grade.' : 'Cast again — or press B for the tackle shop.', 3.2);
  }
  g.fishes.forEach((f) => updateFish(g, f, dt));
}

export function reelInEmpty(g) {
  if (g.mode === 'wait' || g.mode === 'bite') {
    g.lure = null; g.biteFish = null; g.mode = 'aim';
    say(g, 'Reeled in. Aim with the mouse, hold to charge.');
  }
}

export function restart(g) {
  const fresh = newGame((Math.random() * 1e9) | 0);
  Object.assign(g, fresh);
  g.mode = 'aim';
  say(g, 'A new evening at Lantern Tide. Fill the market order!', 3.4);
}
