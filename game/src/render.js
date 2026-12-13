// Lantern Tide — all canvas painting: dusk harbour, fish, HUD, log & shop.
import { VIEW, MARKET_ORDER, UPGRADES, PALETTE, formatClock } from './config.js';
import { fisher } from './game.js';

const { w: W, h: H, panelX, waterY } = VIEW;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(ctx, str, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function outlined(ctx, str, x, y, size, fill, align = 'center') {
  ctx.font = `900 ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 7); ctx.strokeStyle = 'rgba(8,42,58,0.9)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = fill; ctx.fillText(str, x, y);
}

function drawSky(ctx, g) {
  const sky = ctx.createLinearGradient(0, 0, 0, waterY);
  sky.addColorStop(0, '#2b4a7a'); sky.addColorStop(0.55, '#c65d7b'); sky.addColorStop(1, '#f6a65b');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, panelX, waterY);
  // setting sun + glow
  const sunX = 760, sunY = 168;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255,214,140,0.95)'); glow.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#ffd98c';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(255,205,190,0.75)';
  for (const [cx, cy, s] of [[180, 52, 1], [470, 36, 0.8], [880, 64, 1.15], [640, 92, 0.6]]) {
    const drift = Math.sin(g.time * 0.05 + cx) * 8;
    for (const [ox, oy, r] of [[0, 0, 26], [30, 4, 20], [-32, 6, 18], [8, -12, 18]]) {
      ctx.beginPath(); ctx.arc(cx + drift + ox * s, cy + oy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  // distant headlands
  ctx.fillStyle = '#4a4a72';
  ctx.beginPath(); ctx.moveTo(0, waterY); ctx.lineTo(0, 150); ctx.quadraticCurveTo(240, 96, 430, 158);
  ctx.quadraticCurveTo(560, 196, 700, waterY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a3f63';
  ctx.beginPath(); ctx.moveTo(panelX, waterY); ctx.lineTo(panelX, 128);
  ctx.quadraticCurveTo(900, 104, 820, 168); ctx.quadraticCurveTo(780, 196, 760, waterY);
  ctx.closePath(); ctx.fill();
  // lighthouse with sweeping beam
  ctx.fillStyle = '#f3ead8'; ctx.fillRect(928, 84, 17, 62);
  ctx.fillStyle = '#d9534f';
  ctx.fillRect(928, 96, 17, 11); ctx.fillRect(928, 118, 17, 11);
  ctx.fillStyle = '#22303e'; ctx.fillRect(925, 74, 23, 12);
  const beamA = Math.sin(g.time * 0.45) * 0.5 - 2.75;
  const beam = ctx.createLinearGradient(936, 80, 936 + Math.cos(beamA) * 340, 80 + Math.sin(beamA) * 340);
  beam.addColorStop(0, 'rgba(255,240,180,0.5)'); beam.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(936, 80);
  ctx.lineTo(936 + Math.cos(beamA - 0.07) * 340, 80 + Math.sin(beamA - 0.07) * 340);
  ctx.lineTo(936 + Math.cos(beamA + 0.07) * 340, 80 + Math.sin(beamA + 0.07) * 340);
  ctx.closePath(); ctx.fill();
  // birds
  ctx.strokeStyle = 'rgba(30,35,60,0.85)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((g.time * 14 + i * 190) % 1120) - 60;
    const by = 44 + i * 13 + Math.sin(g.time * 2 + i) * 4;
    const flap = Math.sin(g.time * 7 + i * 2) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 8, by + flap); ctx.quadraticCurveTo(bx, by - 3, bx, by);
    ctx.quadraticCurveTo(bx, by - 3, bx + 8, by + flap); ctx.stroke();
  }
}

function drawWater(ctx, g) {
  const sea = ctx.createLinearGradient(0, waterY, 0, H);
  sea.addColorStop(0, '#1b7f96'); sea.addColorStop(0.35, '#0d5a7d'); sea.addColorStop(1, '#062f4d');
  ctx.fillStyle = sea; ctx.fillRect(0, waterY, panelX, H - waterY);
  // sun glitter path
  for (let i = 0; i < 46; i++) {
    const yy = waterY + 6 + i * 5.6;
    const spread = 26 + i * 2.6;
    const xx = 760 + Math.sin(i * 12.9898 + Math.floor(g.time * 3)) * spread;
    ctx.fillStyle = `rgba(255,205,130,${0.5 - i * 0.009})`;
    ctx.fillRect(xx - 9 - i * 0.25, yy, 18 + i * 0.5, 2.4);
  }
  // surface wave lines
  ctx.strokeStyle = 'rgba(223,246,242,0.5)'; ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let x = 0; x <= panelX; x += 14) {
      const y = waterY + 3 + row * 15 + Math.sin(x / 46 + g.time * 2 + row * 1.7) * 2.4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // god rays + seabed
  ctx.fillStyle = 'rgba(160,230,240,0.07)';
  for (const rx of [330, 520, 700]) {
    ctx.beginPath(); ctx.moveTo(rx, waterY); ctx.lineTo(rx + 60, waterY);
    ctx.lineTo(rx + 150, H); ctx.lineTo(rx + 40, H); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#0a3d55';
  ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 458);
  for (let x = 0; x <= panelX; x += 60) ctx.lineTo(x, 452 + Math.sin(x / 90) * 7);
  ctx.lineTo(panelX, H); ctx.closePath(); ctx.fill();
  // coral, rocks, seaweed
  for (let i = 0; i < 15; i++) {
    const x = 240 + i * 52 + Math.sin(i * 7.3) * 14;
    const sway = Math.sin(g.time * 1.6 + i * 1.3) * 5;
    ctx.strokeStyle = i % 3 ? '#1d9e75' : '#ff8a70'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, 462);
    ctx.quadraticCurveTo(x + sway, 438, x + sway * 1.7, 420 - (i % 4) * 6); ctx.stroke();
    ctx.fillStyle = '#13506e';
    ctx.beginPath(); ctx.ellipse(x + 22, 464, 17, 8, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(223,246,242,${Math.max(0, r.alpha)})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

export function drawFish(ctx, f, time, scale = 1) {
  const len = f.sp.len * scale;
  const dir = f.hooked ? -1 : Math.sign(f.vx || 1);
  const wag = Math.sin(f.phase * 2.4) * 0.28;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(dir, 1);
  const body = ctx.createLinearGradient(0, -len * 0.3, 0, len * 0.3);
  body.addColorStop(0, `hsl(${f.sp.hue} 78% 66%)`);
  body.addColorStop(0.55, `hsl(${f.sp.hue} 72% 48%)`);
  body.addColorStop(1, `hsl(${f.sp.hue} 80% 34%)`);
  // tail
  ctx.fillStyle = `hsl(${f.sp.hue} 75% 42%)`;
  ctx.save(); ctx.translate(-len * 0.42, 0); ctx.rotate(wag);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.lineTo(-len * 0.34, -len * 0.3); ctx.quadraticCurveTo(-len * 0.2, 0, -len * 0.34, len * 0.3);
  ctx.closePath(); ctx.fill(); ctx.restore();
  // body
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.quadraticCurveTo(len * 0.18, -len * 0.34, -len * 0.34, -len * 0.1);
  ctx.quadraticCurveTo(-len * 0.46, 0, -len * 0.34, len * 0.1);
  ctx.quadraticCurveTo(len * 0.18, len * 0.34, len * 0.5, 0);
  ctx.fill();
  // belly shine + stripes
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(len * 0.05, len * 0.13, len * 0.3, len * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `hsla(${f.sp.hue} 85% 26% / 0.55)`; ctx.lineWidth = Math.max(2, len * 0.05);
  for (const sx of [-0.12, 0.05, 0.22]) {
    ctx.beginPath(); ctx.moveTo(len * sx, -len * 0.24);
    ctx.quadraticCurveTo(len * (sx + 0.06), 0, len * sx, len * 0.24); ctx.stroke();
  }
  // dorsal + pectoral fins
  ctx.fillStyle = `hsla(${f.sp.hue} 80% 40% / 0.9)`;
  ctx.beginPath(); ctx.moveTo(-len * 0.08, -len * 0.26);
  ctx.quadraticCurveTo(len * 0.1, -len * 0.48, len * 0.24, -len * 0.2);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.translate(len * 0.12, len * 0.12); ctx.rotate(0.7 + wag * 0.6);
  ctx.beginPath(); ctx.ellipse(0, len * 0.1, len * 0.07, len * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // eye + mouth
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.34, -len * 0.07, len * 0.075, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#10222e';
  ctx.beginPath(); ctx.arc(len * 0.37, -len * 0.07, len * 0.04, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(16,34,46,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len * 0.47, len * 0.03, len * 0.05, 0.4, 2.4); ctx.stroke();
  if (f.sp.rare === 3) { // golden koi sparkles
    ctx.fillStyle = 'rgba(255,230,150,0.95)';
    for (let i = 0; i < 5; i++) {
      const sx = Math.sin(time * 3 + i * 2.4) * len * 0.4;
      const sy = Math.cos(time * 2.4 + i * 1.7) * len * 0.24;
      ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawPierAndFisher(ctx, g) {
  // pier deck + posts
  ctx.fillStyle = '#7a4a2b'; ctx.fillRect(0, VIEW.pierDeckY, 212, 13);
  ctx.fillStyle = '#96603a';
  for (let x = 4; x < 212; x += 26) ctx.fillRect(x, VIEW.pierDeckY, 22, 5);
  ctx.fillStyle = '#5d3820';
  for (const px of [18, 92, 176]) ctx.fillRect(px, VIEW.pierDeckY + 10, 13, 120);
  // lantern posts with warm glow
  for (const lx of [34, 196]) {
    ctx.fillStyle = '#4a2f1c'; ctx.fillRect(lx, 128, 6, 78);
    const glow = ctx.createRadialGradient(lx + 3, 120, 2, lx + 3, 120, 44);
    glow.addColorStop(0, 'rgba(255,190,90,0.85)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = glow; ctx.fillRect(lx - 44, 76, 94, 94);
    ctx.fillStyle = '#ffca6a'; rr(ctx, lx - 4, 108, 14, 20, 4); ctx.fill();
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2; rr(ctx, lx - 4, 108, 14, 20, 4); ctx.stroke();
  }
  // market crate + bucket of catch
  ctx.fillStyle = '#a06a3c'; ctx.fillRect(58, 172, 46, 32);
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 3; ctx.strokeRect(58, 172, 46, 32);
  ctx.beginPath(); ctx.moveTo(58, 188); ctx.lineTo(104, 188); ctx.stroke();
  ctx.fillStyle = '#3f7f96';
  ctx.beginPath(); ctx.moveTo(112, 178); ctx.lineTo(140, 178); ctx.lineTo(136, 204); ctx.lineTo(116, 204);
  ctx.closePath(); ctx.fill();
  if (g.catches > 0) {
    ctx.save(); ctx.translate(126, 176); ctx.rotate(-0.5);
    ctx.fillStyle = '#9fd8e8';
    ctx.beginPath(); ctx.ellipse(0, 0, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(-22, -7); ctx.lineTo(-22, 7); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // fisher: legs, coat, hat, arms to rod
  const fx = fisher.x, fy = fisher.y;
  const lean = g.mode === 'fight' ? -7 : g.castAnim * 9;
  ctx.strokeStyle = '#274b63'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx, fy - 34); ctx.lineTo(fx - 9, fy - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx, fy - 34); ctx.lineTo(fx + 11, fy - 2); ctx.stroke();
  ctx.fillStyle = '#e4572e';
  ctx.beginPath(); ctx.moveTo(fx - 13, fy - 36); ctx.lineTo(fx + 13, fy - 36);
  ctx.lineTo(fx + 9 + lean, fy - 74); ctx.lineTo(fx - 9 + lean, fy - 74); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c094';
  ctx.beginPath(); ctx.arc(fx + lean, fy - 86, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f6b73c';
  ctx.beginPath(); ctx.ellipse(fx + lean, fy - 94, 19, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(fx + lean, fy - 95, 10, Math.PI, 0); ctx.fill();
  // rod (bends under tension)
  const bend = g.mode === 'fight' ? g.tension * 0.35 : g.mode === 'charge' ? -g.power * 0.22 : 6;
  const tipX = fisher.rodTipX + lean, tipY = fisher.rodTipY - bend * 0.4;
  ctx.strokeStyle = '#5d3820'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(fx + 6 + lean, fy - 62);
  ctx.quadraticCurveTo(fx + 42 + lean, fy - 96 - bend * 0.5, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = '#f2c094'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(fx + 8 + lean, fy - 66); ctx.lineTo(fx + 24 + lean, fy - 58); ctx.stroke();
  g._tip = { x: tipX, y: tipY };
}

function drawLineAndLure(ctx, g) {
  const tip = g._tip || { x: fisher.rodTipX, y: fisher.rodTipY };
  ctx.lineWidth = 1.8;
  if (g.mode === 'aim' || g.mode === 'charge' || g.mode === 'title') {
    // aim arc preview
    const power = g.mode === 'charge' ? g.power : 55;
    const tx = Math.min(962, fisher.rodTipX + (300 + power * 6.4) * (0.72 + 0.28 * ((g.aimX - 260) / 700)));
    ctx.strokeStyle = 'rgba(255,246,227,0.75)';
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const x = tip.x + (tx - tip.x) * t;
      const y = tip.y + (waterY + 6 - tip.y) * t - Math.sin(t * Math.PI) * 120;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(tx, waterY + 6, 17, 5, 0, 0, Math.PI * 2); ctx.stroke();
    // hanging lure
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(tip.x + 3, tip.y + 30); ctx.stroke();
    drawLure(ctx, tip.x + 3, tip.y + 36, g);
    return;
  }
  const target = g.hooked ? { x: g.hooked.x - g.hooked.sp.len * 0.45, y: g.hooked.y }
    : g.lure ? { x: g.lure.x, y: g.lure.y } : null;
  if (!target) return;
  const sag = g.mode === 'fight' ? Math.max(2, 26 - g.tension * 0.24) : 20;
  ctx.strokeStyle = g.mode === 'fight' && g.tension > 78 ? '#ff5a4e' : 'rgba(255,255,255,0.9)';
  ctx.lineWidth = g.mode === 'fight' ? 2.4 : 1.8;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + target.x) / 2, Math.max(tip.y, target.y) + sag, target.x, target.y);
  ctx.stroke();
  if (g.lure && !g.hooked) drawLure(ctx, g.lure.x, g.lure.y, g);
  if (g.mode === 'bite' && g.biteFish) {
    outlined(ctx, '!', g.biteFish.x, g.biteFish.y - 52 + Math.sin(g.time * 14) * 4, 44, '#ffd23c');
  }
}

function drawLure(ctx, x, y, g) {
  const glowR = 13 + g.upgrades.bait * 7;
  const glow = ctx.createRadialGradient(x, y, 1, x, y, glowR);
  glow.addColorStop(0, 'rgba(140,255,220,0.8)'); glow.addColorStop(1, 'rgba(140,255,220,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - glowR, y - glowR, glowR * 2, glowR * 2);
  ctx.fillStyle = '#ff7a59';
  ctx.beginPath(); ctx.ellipse(x, y, 8, 5, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff6e3';
  ctx.beginPath(); ctx.ellipse(x + 3, y - 1, 3.4, 2.4, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#dfe9ec'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x - 4, y + 7, 4.5, 0.4, 4.6); ctx.stroke();
}

function drawMeters(ctx, g) {
  if (g.mode === 'charge') {
    rr(ctx, 330, 428, 380, 26, 13); ctx.fillStyle = 'rgba(8,42,58,0.82)'; ctx.fill();
    const grad = ctx.createLinearGradient(330, 0, 710, 0);
    grad.addColorStop(0, '#37d99a'); grad.addColorStop(0.7, '#f6b73c'); grad.addColorStop(1, '#ff5a4e');
    rr(ctx, 335, 433, 370 * (g.power / 100), 16, 8); ctx.fillStyle = grad; ctx.fill();
    text(ctx, `CAST POWER ${Math.round(g.power)}% — release to throw!`, 520, 441, 15, '#fff6e3', 'center');
  }
  if (g.mode === 'fight' && g.hooked) {
    rr(ctx, 300, 404, 440, 62, 14); ctx.fillStyle = 'rgba(8,42,58,0.86)'; ctx.fill();
    text(ctx, `REELING IN: ${g.hooked.sp.name}`, 520, 418, 15, '#fff6e3', 'center');
    rr(ctx, 320, 428, 400, 12, 6); ctx.fillStyle = '#173f52'; ctx.fill();
    rr(ctx, 320, 428, 400 * (g.reelProgress / 100), 12, 6); ctx.fillStyle = '#37d99a'; ctx.fill();
    text(ctx, 'catch', 312, 434, 11, '#9fd8c8', 'right');
    rr(ctx, 320, 446, 400, 12, 6); ctx.fillStyle = '#173f52'; ctx.fill();
    const tCol = g.tension > 78 ? '#ff5a4e' : g.tension > 55 ? '#f6b73c' : '#4ecdc4';
    rr(ctx, 320, 446, 400 * (g.tension / 100), 12, 6); ctx.fillStyle = tCol; ctx.fill();
    text(ctx, 'tension', 312, 452, 11, '#f2b8a0', 'right');
    if (g.tension > 78) outlined(ctx, 'EASE OFF!', 520, 384, 26, '#ff7a59');
  }
}

function drawHud(ctx, g) {
  rr(ctx, 12, 10, 640, 44, 12); ctx.fillStyle = 'rgba(8,42,58,0.85)'; ctx.fill();
  text(ctx, '🪙', 34, 33, 20, '#fff', 'center');
  text(ctx, `${g.coins}`, 54, 33, 24, '#ffd23c');
  text(ctx, `/ ${MARKET_ORDER} market order`, 54 + String(g.coins).length * 15 + 8, 35, 14, '#cfe8e2');
  // order progress
  rr(ctx, 300, 26, 150, 13, 6); ctx.fillStyle = '#173f52'; ctx.fill();
  rr(ctx, 300, 26, 150 * Math.min(1, g.coins / MARKET_ORDER), 13, 6);
  ctx.fillStyle = g.coins >= MARKET_ORDER ? '#37d99a' : PALETTE.gold; ctx.fill();
  text(ctx, `🐟 ${g.catches} caught`, 470, 33, 16, '#fff6e3');
  text(ctx, `⏱ ${formatClock(g.dayLeft)}`, 596, 33, 18, g.dayLeft < 30 ? '#ff8a70' : '#fff6e3', 'center');
  if (g.message && g.time < g.messageUntil && g.mode !== 'title') {
    const wdt = Math.min(860, 30 + g.message.length * 8.4);
    rr(ctx, (panelX - wdt) / 2, 62, wdt, 34, 17);
    ctx.fillStyle = 'rgba(255,246,227,0.94)'; ctx.fill();
    text(ctx, g.message, panelX / 2, 80, 16, PALETTE.ink, 'center');
  }
}

function drawPanel(ctx, g) {
  ctx.fillStyle = PALETTE.panel; ctx.fillRect(panelX, 0, W - panelX, H);
  ctx.fillStyle = '#0e4258'; ctx.fillRect(panelX, 0, 4, H);
  text(ctx, 'LANTERN TIDE', panelX + 137, 30, 25, '#ffd23c', 'center', 900);
  text(ctx, 'night-market fishing', panelX + 137, 54, 13, '#9fd8c8', 'center', 600);
  // catch log
  text(ctx, '📋 CATCH LOG', panelX + 20, 86, 16, '#fff6e3');
  text(ctx, `${g.catches} fish · ${g.coins} coins`, panelX + 254, 86, 13, '#9fd8c8', 'right', 600);
  if (g.log.length === 0) {
    text(ctx, 'No catch yet — the stall', panelX + 20, 116, 14, '#7fa8b5', 'left', 600);
    text(ctx, 'is waiting for its first fish.', panelX + 20, 136, 14, '#7fa8b5', 'left', 600);
  }
  g.log.slice(0, 6).forEach((entry, i) => {
    const y = 112 + i * 34;
    rr(ctx, panelX + 14, y - 14, 246, 30, 8);
    ctx.fillStyle = entry.rare >= 2 ? 'rgba(246,183,60,0.22)' : 'rgba(255,255,255,0.07)'; ctx.fill();
    ctx.fillStyle = `hsl(${entry.hue} 75% 58%)`;
    ctx.beginPath(); ctx.ellipse(panelX + 34, y + 1, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(panelX + 25, y + 1); ctx.lineTo(panelX + 17, y - 5);
    ctx.lineTo(panelX + 17, y + 7); ctx.closePath(); ctx.fill();
    text(ctx, entry.name.length > 17 ? entry.name.slice(0, 16) + '…' : entry.name, panelX + 52, y + 1, 13, '#fff6e3');
    text(ctx, `${entry.kg.toFixed(1)}kg · +${entry.coins}🪙`, panelX + 252, y + 1, 13, '#ffd23c', 'right');
  });
  // shop
  const shopY = 316;
  text(ctx, '🛒 TACKLE SHOP', panelX + 20, shopY, 16, '#fff6e3');
  text(ctx, g.shopOpen ? 'B to close' : 'B to open', panelX + 254, shopY, 12, '#9fd8c8', 'right', 600);
  UPGRADES.forEach((up, i) => {
    const y = shopY + 18 + i * 42;
    const level = g.upgrades[up.id];
    const cost = level < 3 ? up.cost[level] : null;
    const afford = cost !== null && g.coins >= cost;
    rr(ctx, panelX + 14, y, 246, 37, 9);
    ctx.fillStyle = g.shopOpen && afford ? 'rgba(55,217,154,0.2)' : 'rgba(255,255,255,0.07)'; ctx.fill();
    ctx.strokeStyle = g.shopOpen && afford ? '#37d99a' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.5; rr(ctx, panelX + 14, y, 246, 37, 9); ctx.stroke();
    text(ctx, `${up.key}`, panelX + 30, y + 19, 15, '#ffd23c', 'center', 900);
    text(ctx, up.name, panelX + 46, y + 13, 14.5, '#fff6e3');
    text(ctx, up.blurb, panelX + 46, y + 28, 11, '#8fb8c4', 'left', 600);
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? PALETTE.gold : '#2a5468';
      ctx.beginPath(); ctx.arc(panelX + 196 + p * 13, y + 12, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, cost === null ? 'MAX' : `${cost}🪙`, panelX + 252, y + 28, 13.5,
      cost === null ? '#37d99a' : afford ? '#ffd23c' : '#7fa8b5', 'right');
  });
  text(ctx, 'SPACE cast & reel · W/S depth · B shop', panelX + 137, 470, 11, '#7fa8b5', 'center', 600);
}

function drawOverlays(ctx, g) {
  if (g.mode === 'title') {
    ctx.fillStyle = 'rgba(6,32,48,0.45)'; ctx.fillRect(0, 0, panelX, H);
    outlined(ctx, 'LANTERN TIDE', panelX / 2, 96, 64, '#ffd23c');
    outlined(ctx, 'Fill the night-market order before dark!', panelX / 2, 140, 24, '#fff6e3');
    rr(ctx, panelX / 2 - 300, 168, 600, 132, 16);
    ctx.fillStyle = 'rgba(8,42,58,0.88)'; ctx.fill();
    const lines = [
      '🎣  Hold SPACE / mouse to charge, release to cast. Aim with the mouse.',
      '🐟  W/S or ↑/↓ sink the lure — bigger fish cruise deeper.',
      '⚡  When the “!” flashes, press fast to hook the bite!',
      '🎚  Hold to reel, ease off before tension hits the red or the line snaps.',
      `🪙  Earn ${MARKET_ORDER} coins in 3:00. Spend them in the tackle shop (B, keys 1-3).`,
    ];
    lines.forEach((line, i) => text(ctx, line, panelX / 2 - 278, 192 + i * 24, 15.5, '#e8f4f0', 'left', 600));
    const pulse = 1 + Math.sin(g.time * 4) * 0.04;
    ctx.save(); ctx.translate(panelX / 2, 344); ctx.scale(pulse, pulse);
    rr(ctx, -170, -26, 340, 52, 26); ctx.fillStyle = PALETTE.coral; ctx.fill();
    text(ctx, '▶  CLICK OR PRESS ENTER', 0, 1, 20, '#fff', 'center', 900);
    ctx.restore();
  }
  if (g.mode === 'caught' && g.banner) {
    const f = g.banner.fish;
    rr(ctx, panelX / 2 - 250, 84, 500, 118, 18);
    ctx.fillStyle = 'rgba(8,42,58,0.92)'; ctx.fill();
    ctx.strokeStyle = f.sp.rare >= 2 ? PALETTE.gold : '#37d99a'; ctx.lineWidth = 3;
    rr(ctx, panelX / 2 - 250, 84, 500, 118, 18); ctx.stroke();
    outlined(ctx, f.sp.rare >= 3 ? '★ LEGENDARY CATCH! ★' : f.sp.rare === 2 ? '★ RARE CATCH! ★' : 'CAUGHT!',
      panelX / 2, 112, 30, f.sp.rare >= 2 ? '#ffd23c' : '#7bf0c0');
    drawFish(ctx, { ...f, x: panelX / 2 - 150, y: 160, vx: 1, hooked: false }, g.time, 1.15);
    text(ctx, f.sp.name, panelX / 2 - 70, 146, f.sp.name.length > 16 ? 19 : 23, '#fff6e3', 'left', 900);
    text(ctx, `${f.kg.toFixed(2)} kg`, panelX / 2 - 70, 172, 17, '#9fd8c8', 'left', 600);
    text(ctx, `+${g.banner.coins} 🪙`, panelX / 2 + 218, 160, 30, '#ffd23c', 'right', 900);
    text(ctx, `Catch #${g.catches} · stall total ${g.coins} coins`, panelX / 2, 192, 14, '#cfe8e2', 'center', 600);
  }
  if (g.mode === 'end') {
    ctx.fillStyle = 'rgba(6,32,48,0.62)'; ctx.fillRect(0, 0, panelX, H);
    outlined(ctx, g.won ? '🌙 MARKET ORDER FILLED!' : '🌙 THE STALL CLOSES…', panelX / 2, 92, 44,
      g.won ? '#7bf0c0' : '#ffb59d');
    rr(ctx, panelX / 2 - 270, 128, 540, 196, 18);
    ctx.fillStyle = 'rgba(8,42,58,0.94)'; ctx.fill();
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
    rr(ctx, panelX / 2 - 270, 128, 540, 196, 18); ctx.stroke();
    outlined(ctx, g.grade, panelX / 2 + 196, 196, 92, '#ffd23c');
    text(ctx, 'grade', panelX / 2 + 196, 252, 15, '#9fd8c8', 'center', 600);
    const rows = [
      ['Coins earned', `${g.coins} / ${MARKET_ORDER}`],
      ['Fish caught', `${g.catches}`],
      ['Biggest fish', g.bestKg ? `${g.bestKg.toFixed(2)} kg` : '—'],
      ['Got away', `${g.escaped}`],
    ];
    rows.forEach(([label, value], i) => {
      text(ctx, label, panelX / 2 - 236, 162 + i * 40, 18, '#cfe8e2', 'left', 600);
      text(ctx, value, panelX / 2 + 96, 162 + i * 40, 20, '#fff6e3', 'right', 900);
    });
    text(ctx, g.won ? 'The night market feasts tonight. Press R to fish again.'
      : 'So close — upgrade the tackle and try again. Press R.',
      panelX / 2, 352, 17, '#fff6e3', 'center', 700);
  }
  if (g.paused && g.mode !== 'title' && g.mode !== 'end') {
    ctx.fillStyle = 'rgba(6,32,48,0.55)'; ctx.fillRect(0, 0, panelX, H);
    outlined(ctx, '⏸ PAUSED', panelX / 2, 220, 44, '#fff6e3');
    text(ctx, 'P to resume · R restart · M mute', panelX / 2, 262, 17, '#cfe8e2', 'center', 600);
  }
  if (g.shopOpen && g.mode !== 'title' && g.mode !== 'end') {
    rr(ctx, 16, 404, 470, 62, 14); ctx.fillStyle = 'rgba(8,42,58,0.92)'; ctx.fill();
    text(ctx, '🛒 Shop open — clock paused. Press 1 / 2 / 3 to buy, B to close.', 32, 426, 15.5, '#fff6e3');
    text(ctx, `You have ${g.coins} coins.`, 32, 450, 14, '#ffd23c', 'left', 600);
  }
}

export function draw(ctx, g) {
  ctx.save();
  if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake * 16, (Math.random() - 0.5) * g.shake * 10);
  drawSky(ctx, g);
  drawWater(ctx, g);
  // bubbles
  ctx.fillStyle = 'rgba(200,240,250,0.5)';
  for (let i = 0; i < 26; i++) {
    const bx = 240 + ((i * 173) % 740);
    const by = H - ((g.time * (12 + i % 5 * 4) + i * 61) % 250);
    if (by > waterY + 12) { ctx.beginPath(); ctx.arc(bx, by, 2 + (i % 3), 0, Math.PI * 2); ctx.fill(); }
  }
  for (const f of g.fishes) if (!f.hooked) drawFish(ctx, f, g.time);
  if (g.hooked) drawFish(ctx, g.hooked, g.time, 1.06);
  drawPierAndFisher(ctx, g);
  drawLineAndLure(ctx, g);
  for (const p of g.particles) {
    ctx.fillStyle = 'rgba(223,246,242,0.9)';
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  drawMeters(ctx, g);
  drawHud(ctx, g);
  ctx.restore();
  drawPanel(ctx, g);
  drawOverlays(ctx, g);
}
