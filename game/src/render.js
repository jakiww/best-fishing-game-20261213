// Drawing Glasslake: sky, hills, water, dock, angler, line, and
// every panel. The interface hugs the edges — top bar, bottom hint,
// side log — so the water itself stays the picture.

import { VIEW, SPOTS, GEAR, PHASE_NAMES, FIGHT_TELLS, phaseIndex } from './config.js';
import { paletteAt, isRare } from './world.js';
import { drawFish, fishPixels } from './fish.js';
import { isMuted } from './audio.js';

const W = VIEW.w, H = VIEW.h, WL = VIEW.waterline;
export const ANGLER = { x: 218, feetY: WL + 8 };
export const castX = (fraction) => 400 + fraction * 800;

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
function text(ctx, s, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}
function panel(ctx, x, y, w, h, r = 14, alpha = 0.88) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = `rgba(16,24,38,${alpha})`; ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
}

// Clickable buttons, shared by the renderer and the click handler.
export function layoutButtons(g) {
  const btns = [
    { id: 'log',   label: 'Catch Log  [L]', x: W - 352, y: 64, w: 160, h: 40 },
    { id: 'shop',  label: 'Shop  [B]',      x: W - 182, y: 64, w: 160, h: 40 },
    { id: 'pause', label: g.mode === 'paused' ? 'Resume  [P]' : 'Pause  [P]', x: 22, y: 64, w: 140, h: 40 },
    { id: 'mute',  label: isMuted() ? 'Sound: Off [M]' : 'Sound: On [M]', x: 172, y: 64, w: 170, h: 40 },
  ];
  SPOTS.forEach((s, i) => {
    btns.push({ id: 'spot' + i, label: `${s.key}  ${s.name}`, x: 22 + i * 196, y: H - 108, w: 186, h: 44, spot: i });
  });
  btns.push({ id: 'endday', label: 'End Day', x: W - 182, y: H - 108, w: 160, h: 44 });
  if (g.panel === 'shop') {
    // Aligned to the shop panel (x 320, y 78, w 600, h 522): buy
    // buttons centred on their gear rows, sell/close along the
    // panel's foot, clear of the spot buttons below.
    btns.push({ id: 'sell', label: 'Sell all fish', x: 348, y: 528, w: 360, h: 52 });
    ['rod', 'line', 'bait'].forEach((kind, row) => {
      btns.push({ id: 'buy-' + kind, label: 'Buy', x: 784, y: 220 + row * 92, w: 110, h: 48 });
    });
    btns.push({ id: 'close', label: 'Close  [Esc]', x: 728, y: 528, w: 154, h: 52 });
  }
  if (g.panel === 'log') btns.push({ id: 'close', label: 'Close  [Esc]', x: W - 182, y: 118, w: 160, h: 40 });
  return btns;
}

function drawButton(ctx, b, active, hover) {
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 10);
  ctx.fillStyle = active ? 'rgba(255,170,80,0.92)' : hover ? 'rgba(52,72,102,0.95)' : 'rgba(22,34,52,0.88)';
  ctx.fill();
  ctx.strokeStyle = active ? '#ffd696' : 'rgba(255,214,150,0.4)';
  ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 19, active ? '#2c1c08' : '#f2e8d5', 'center');
}

export function drawScene(ctx, g) {
  const pal = paletteAt(g.hour);
  ctx.save();
  if (g.shake > 0) {
    ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  }
  drawSky(ctx, g, pal);
  drawHills(ctx, g, pal);
  drawWater(ctx, g, pal);
  drawUnderwaterLife(ctx, g);
  drawRipples(ctx, g);
  drawDock(ctx, g, pal);
  drawAnglerAndRod(ctx, g);
  drawLineBobberFish(ctx, g);
  drawParticles(ctx, g);
  drawWeather(ctx, g);
  ctx.restore();

  if (g.mode === 'menu') { drawMenu(ctx, g); return; }
  drawHud(ctx, g);
  drawButtons(ctx, g);
  if (g.mode === 'charging') drawPowerMeter(ctx, g);
  if (g.mode === 'reeling') drawFightMeters(ctx, g);
  if (g.mode === 'bite') drawBiteCue(ctx, g);
  if (g.mode === 'caught' && g.lastCatch) drawCatchCard(ctx, g);
  if (g.panel === 'log') drawLogPanel(ctx, g);
  if (g.panel === 'shop') drawShopPanel(ctx, g);
  if (g.mode === 'paused') drawPaused(ctx, g);
  if (g.mode === 'dayEnd') drawDayEnd(ctx, g);
  drawHint(ctx, g);
  if (g.message && g.t < g.message.until) {
    const a = Math.min(1, (g.message.until - g.t) / 0.4);
    ctx.globalAlpha = a;
    panel(ctx, W / 2 - 330, 118, 660, 54);
    text(ctx, g.message.text, W / 2, 146, 25, '#ffe9c4', 'center');
    ctx.globalAlpha = 1;
  }
}

function drawSky(ctx, g, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WL);
  grad.addColorStop(0, pal.skyTop); grad.addColorStop(0.66, pal.skyLow); grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, WL + 2);

  // sun / moon travelling its arc
  const dayT = (g.hour - 5) / 17;
  const sx = 120 + dayT * (W - 240);
  const sy = WL - 60 - Math.sin(Math.min(1, Math.max(0, dayT)) * Math.PI) * 300;
  const night = g.hour > 19.8;
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 190);
  glow.addColorStop(0, pal.sun); glow.addColorStop(0.25, 'rgba(255,200,130,' + 0.35 * pal.glow + ')');
  glow.addColorStop(1, 'rgba(255,200,130,0)');
  ctx.fillStyle = glow; ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sx, sy, night ? 26 : 34, 0, 7); ctx.fill();
  if (night) {  // crescent shadow + stars
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath(); ctx.arc(sx + 13, sy - 7, 22, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 90; i++) {
      const px = (i * 173.3) % W, py = (i * 97.7) % (WL - 90);
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(g.t * 1.4 + i));
      ctx.globalAlpha = tw * 0.8;
      ctx.fillRect(px, py, 2.2, 2.2);
    }
    ctx.globalAlpha = 1;
  }
  // drifting clouds, tinted by the hour
  ctx.fillStyle = 'rgba(255,255,255,' + (night ? 0.05 : 0.32) + ')';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + g.t * (4 + i)) % (W + 320)) - 160;
    const cy = 52 + (i % 3) * 46;
    for (const [ox, oy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 24]]) {
      ctx.beginPath(); ctx.ellipse(cx + ox, cy + oy, r * 1.7, r * 0.55, 0, 0, 7); ctx.fill();
    }
  }
  // birds at dawn and dusk
  if (g.hour < 8 || (g.hour > 17 && g.hour < 20)) {
    ctx.strokeStyle = 'rgba(30,34,52,0.75)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) {
      const bx = ((i * 211 + g.t * 26) % (W + 120)) - 60;
      const by = 96 + (i % 3) * 30 + Math.sin(g.t * 2 + i * 2) * 5;
      const flap = Math.sin(g.t * 9 + i * 1.7) * 6;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
}

function drawHills(ctx, g, pal) {
  // far ridge with snow caps
  ctx.fillStyle = pal.hillFar;
  ctx.beginPath(); ctx.moveTo(0, WL);
  const peaks = [[0, 300], [150, 190], [300, 268], [470, 150], [640, 252], [820, 176], [990, 262], [1140, 196], [1280, 286]];
  for (const [x, y] of peaks) ctx.lineTo(x, y);
  ctx.lineTo(W, WL); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [x, y] of [[150, 190], [470, 150], [820, 176], [1140, 196]]) {
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 34); ctx.lineTo(x, y); ctx.lineTo(x + 34, y + 34);
    ctx.lineTo(x + 12, y + 26); ctx.lineTo(x, y + 36); ctx.lineTo(x - 14, y + 25);
    ctx.closePath(); ctx.fill();
  }
  // near pine shore
  ctx.fillStyle = pal.hillNear;
  ctx.beginPath(); ctx.moveTo(0, WL);
  ctx.quadraticCurveTo(300, WL - 66, 640, WL - 40);
  ctx.quadraticCurveTo(980, WL - 70, W, WL - 34);
  ctx.lineTo(W, WL); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 46; i++) {
    const px = (i * 61.7) % W;
    const base = WL - 26 - Math.sin(px * 0.004) * 16 - (i % 4) * 5;
    const ph = 34 + (i % 5) * 9;
    ctx.beginPath();
    ctx.moveTo(px, base - ph); ctx.lineTo(px - ph * 0.3, base); ctx.lineTo(px + ph * 0.3, base);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, g, pal) {
  const grad = ctx.createLinearGradient(0, WL, 0, H);
  grad.addColorStop(0, pal.waterTop); grad.addColorStop(0.25, pal.waterDeep); grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad; ctx.fillRect(0, WL, W, H - WL);

  // sun glitter path
  const dayT = (g.hour - 5) / 17;
  const sx = 120 + dayT * (W - 240);
  for (let i = 0; i < 70; i++) {
    const y = WL + 6 + (i * 37.3) % (H - WL - 20);
    const spread = 26 + (y - WL) * 0.55;
    const x = sx + Math.sin(i * 12.9 + g.t * 1.8) * spread;
    const len = 14 + (i % 5) * 9;
    ctx.strokeStyle = 'rgba(255,224,170,' + (0.34 * pal.glow * (1 - (y - WL) / (H - WL))) + ')';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y); ctx.stroke();
  }
  // gentle surface waves
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    const y = WL + 12 + row * 34;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) {
      const yy = y + Math.sin(x * 0.02 + g.t * 1.6 + row * 1.8) * 2.4;
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // reeds in the shallows (right foreground) + lily pads
  for (let i = 0; i < 16; i++) {
    const x = 1086 + (i * 23.7) % 180;
    const hgt = 66 + (i % 5) * 16;
    const sway = Math.sin(g.t * 1.3 + i * 1.9) * 5;
    ctx.strokeStyle = i % 3 ? '#3d6a44' : '#577a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, H - 6);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.6, x + sway, H - hgt);
    ctx.stroke();
    if (i % 4 === 0) { ctx.fillStyle = '#6a4a2e'; ctx.fillRect(x + sway - 3, H - hgt - 16, 6, 20); }
  }
  ctx.fillStyle = 'rgba(74,122,74,0.9)';
  for (const [x, y, r] of [[1010, WL + 66, 26], [1064, WL + 96, 20], [964, WL + 110, 17]]) {
    ctx.beginPath(); ctx.ellipse(x, y + Math.sin(g.t * 1.5 + x) * 2, r, r * 0.36, 0, 0.4, 6.6); ctx.fill();
  }
  ctx.fillStyle = '#f2a8c4';
  ctx.beginPath(); ctx.arc(1010, WL + 58 + Math.sin(g.t * 1.5) * 2, 7, 0, 7); ctx.fill();
}

// Ambient fish shadows cruising under the surface — the lake feels
// inhabited even while you wait for a bite.
function drawUnderwaterLife(ctx, g) {
  for (const s of g.shadows) {
    const y = WL + 60 + s.depth * 150 + Math.sin(g.t * 0.9 + s.phase) * 8;
    ctx.save();
    ctx.globalAlpha = 0.34 - s.depth * 0.14;
    ctx.fillStyle = '#0e1a28';
    ctx.translate(s.x, y); ctx.scale(s.dir, 1);
    const len = s.len, h = len * 0.34;
    ctx.beginPath();
    ctx.moveTo(len / 2, 0);
    ctx.bezierCurveTo(len * 0.2, -h / 2, -len * 0.3, -h / 2, -len * 0.42, 0);
    ctx.bezierCurveTo(-len * 0.3, h / 2, len * 0.2, h / 2, len / 2, 0);
    ctx.fill();
    const wig = Math.sin(g.t * 6 + s.phase) * len * 0.06;
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0); ctx.lineTo(-len * 0.62, wig - h * 0.42);
    ctx.lineTo(-len * 0.56, wig); ctx.lineTo(-len * 0.62, wig + h * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

function drawRipples(ctx, g) {
  for (const r of g.ripples) {
    if (r.age < 0) continue;
    const p = r.age / r.life;
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - p)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 8 + p * r.max, (8 + p * r.max) * 0.3, 0, 0, 7);
    ctx.stroke();
  }
}

function drawDock(ctx, g, pal) {
  const y = ANGLER.feetY;
  // posts into the water
  ctx.fillStyle = '#4a3626';
  for (const x of [70, 180, 300]) ctx.fillRect(x, y, 16, 120);
  // planks
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#7a5a3c' : '#86664a';
    ctx.fillRect(38 + i * 36, y - 10, 34, 12);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(38, y + 2, 324, 5);
  // tackle box + bucket of the day's catch beside the angler
  ctx.fillStyle = '#a83a32'; ctx.fillRect(112, y - 42, 58, 32);
  ctx.fillStyle = '#c44a40'; ctx.fillRect(112, y - 50, 58, 12);
  ctx.strokeStyle = '#5e201c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(141, y - 50, 16, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#5a6a7a';
  ctx.beginPath();
  ctx.moveTo(272, y - 44); ctx.lineTo(318, y - 44); ctx.lineTo(311, y - 10); ctx.lineTo(279, y - 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a8a9a'; ctx.fillRect(270, y - 50, 50, 9);
  if (g.catches.length > 0) {  // a tail sticking out of the bucket
    const last = g.catches[g.catches.length - 1];
    drawFish(ctx, last.species.id, 300, y - 56, 62, -1, g.t, 0);
  }
  // lantern that lights up after dark
  ctx.strokeStyle = '#3a2c1e'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(66, y - 10); ctx.lineTo(66, y - 118); ctx.lineTo(96, y - 118); ctx.stroke();
  const lit = g.hour > 18.15 || g.hour < 6.2;   // dusk is lantern time
  if (lit) {
    const glow = ctx.createRadialGradient(96, y - 96, 2, 96, y - 96, 120);
    glow.addColorStop(0, 'rgba(255,196,110,0.75)'); glow.addColorStop(1, 'rgba(255,196,110,0)');
    ctx.fillStyle = glow; ctx.fillRect(-30, y - 220, 260, 260);
  }
  ctx.fillStyle = lit ? '#ffd696' : '#8a94a2';
  ctx.fillRect(86, y - 108, 20, 26);
  ctx.strokeStyle = '#3a2c1e'; ctx.lineWidth = 2.4; ctx.strokeRect(86, y - 108, 20, 26);
}

// Rod tip position, shared with the line drawing. The rod bends
// with cast charge and with fight tension.
export function rodTip(g) {
  const handX = ANGLER.x + 34, handY = ANGLER.feetY - 96;
  let angle = -0.72, bend = 0;
  if (g.mode === 'charging') { angle = -0.72 - g.castPower * 0.85; bend = g.castPower * 26; }
  if (g.mode === 'casting') { angle = -0.25; }
  if (g.mode === 'reeling') { angle = -0.95; bend = g.fight.tension * 52; }
  if (g.mode === 'bite') { angle = -0.8; bend = 14; }
  const len = 235;
  return {
    handX, handY,
    x: handX + Math.cos(angle) * len,
    y: handY + Math.sin(angle) * len + bend,
    angle, bend,
  };
}

function drawAnglerAndRod(ctx, g) {
  const { x, feetY } = ANGLER;
  const tip = rodTip(g);
  const lean = g.mode === 'reeling' ? -g.fight.tension * 7 : g.mode === 'charging' ? -g.castPower * 5 : 0;
  ctx.save(); ctx.translate(lean, 0);
  // legs + boots
  ctx.strokeStyle = '#3e4a5e'; ctx.lineWidth = 15; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, feetY - 62); ctx.lineTo(x - 12, feetY - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6, feetY - 62); ctx.lineTo(x + 16, feetY - 6); ctx.stroke();
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(x - 24, feetY - 12, 26, 10); ctx.fillRect(x + 6, feetY - 12, 28, 10);
  // jacket torso
  ctx.fillStyle = '#b85a32';
  ctx.beginPath();
  ctx.moveTo(x - 20, feetY - 58);
  ctx.quadraticCurveTo(x - 24, feetY - 116, x - 6, feetY - 128);
  ctx.lineTo(x + 18, feetY - 128);
  ctx.quadraticCurveTo(x + 28, feetY - 96, x + 20, feetY - 58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a4426'; ctx.fillRect(x - 20, feetY - 72, 42, 8);
  // head + hat
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath(); ctx.arc(x + 4, feetY - 146, 17, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a6e3e';
  ctx.beginPath(); ctx.ellipse(x + 4, feetY - 158, 30, 8, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 4, feetY - 160, 17, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#42522e'; ctx.fillRect(x - 13, feetY - 164, 34, 6);
  // arms to the rod handle
  ctx.strokeStyle = '#a34e2c'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(x + 12, feetY - 118); ctx.lineTo(tip.handX - 6, tip.handY + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, feetY - 112); ctx.lineTo(tip.handX + 16, tip.handY - 4); ctx.stroke();
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath(); ctx.arc(tip.handX + 16, tip.handY - 4, 7, 0, 7); ctx.fill();
  ctx.restore();

  // rod: a bending quadratic from handle to tip
  const buttX = tip.handX - 26, buttY = tip.handY + 22;
  const midX = (buttX + tip.x) / 2, midY = (buttY + tip.y) / 2 - 14 + tip.bend * 0.4;
  ctx.strokeStyle = '#4a3626'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(buttX, buttY);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#6e5236'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(midX, midY);
  ctx.quadraticCurveTo((midX + tip.x) / 2, (midY + tip.y) / 2, tip.x, tip.y); ctx.stroke();
  // reel
  ctx.fillStyle = '#39434e';
  ctx.beginPath(); ctx.arc(tip.handX + 2, tip.handY + 14, 10, 0, 7); ctx.fill();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath(); ctx.arc(tip.handX + 2, tip.handY + 14, 4.5, 0, 7); ctx.fill();
}

function drawLineBobberFish(ctx, g) {
  const tip = rodTip(g);
  let end = null;
  if (g.mode === 'casting' || g.mode === 'waiting' || g.mode === 'bite') end = g.bobber;
  if (g.mode === 'reeling') {
    // The line ends at the fish's mouth, not its middle: leaping
    // fish face the dock, underwater fish face away as they run.
    const f = g.fight;
    const len = fishPixels(f.kg) * 0.8;
    end = { x: f.fishX + (f.leaping ? -len * 0.48 : len * 0.48), y: f.fishY };
  }
  if (!end) return;

  const tension = g.mode === 'reeling' ? g.fight.tension : g.mode === 'bite' ? 0.55 : 0.12;
  const sag = (1 - tension) * 90;
  const ctrlX = (tip.x + end.x) / 2, ctrlY = Math.max(tip.y, end.y) + sag * 0.4;
  // Dark under-stroke first, so the line stays readable against
  // bright sky, pale water and dark hills alike — and it visibly
  // thickens and reddens as tension climbs toward the snap point.
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(18,24,36,0.55)';
  ctx.lineWidth = (tension > 0.5 ? 4.6 : 3.6);
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(ctrlX, ctrlY, end.x, end.y);
  ctx.stroke();
  ctx.strokeStyle = tension > 0.78 ? 'rgba(255,110,80,0.98)' : 'rgba(250,252,255,0.95)';
  ctx.lineWidth = tension > 0.5 ? 3 : 2.2;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(ctrlX, ctrlY, end.x, end.y);
  ctx.stroke();

  if (g.mode === 'casting' || g.mode === 'waiting' || g.mode === 'bite') {
    const b = g.bobber;
    const dip = g.mode === 'bite' ? 9 + Math.sin(g.t * 26) * 3 : Math.sin(g.t * 2.2 + b.x) * 2;
    // bobber: red top, white belly
    ctx.fillStyle = '#e23a2e';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 11, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#f5f2e8';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 11, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = '#7a2018'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(b.x, b.y + dip - 11); ctx.lineTo(b.x, b.y + dip - 24); ctx.stroke();
    ctx.fillStyle = '#ffd23a';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip - 27, 4.5, 0, 7); ctx.fill();
    if (g.mode === 'waiting' && g.nibble) {  // a teasing nibble ripple
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(b.x, WL + 4, 26 + Math.sin(g.t * 8) * 5, 8, 0, 0, 7); ctx.stroke();
    }
  }

  if (g.mode === 'reeling') {
    const f = g.fight;
    const len = fishPixels(f.kg) * 0.8;
    if (f.leaping) {
      // A soft shadow on the water under the leap grounds the fish
      // and sells the height it is about to fall from.
      const air = Math.max(0, (WL - f.fishY) / 130);
      ctx.fillStyle = `rgba(10,16,28,${0.34 - air * 0.16})`;
      ctx.beginPath();
      ctx.ellipse(f.fishX, WL + 10, len * (0.42 - air * 0.1), 10, 0, 0, 7);
      ctx.fill();
      drawFish(ctx, f.species.id, f.fishX, f.fishY, len, -1, g.t, 0);
      if (f.fishY > WL - 72) {
        // Breaking the surface (leap start/end): a foam collar where
        // the body crosses the waterline, so the fish reads as
        // fighting in the lake, not hovering over it.
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(f.fishX, WL + 2, len * 0.47, 12, 0, 0, 7);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.38)'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(f.fishX, WL + 5, len * 0.58, 17, 0, 0, 7);
        ctx.stroke();
      }
    } else {
      // underwater: a shaded silhouette straining against the line
      ctx.save();
      ctx.translate(f.fishX, f.fishY);
      ctx.rotate(Math.sin(g.t * 3.2) * 0.14 + (f.state === 'run' ? 0.22 : 0));
      ctx.translate(-f.fishX, -f.fishY);
      drawFish(ctx, f.species.id, f.fishX, f.fishY, len, 1, g.t, 0.45);
      ctx.restore();
      // Bow wave where the line actually cuts the surface: walk the
      // line's quadratic curve to its waterline crossing instead of
      // guessing an offset from the fish.
      let crossX = end.x;
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, u = 1 - t;
        const px = u * u * tip.x + 2 * u * t * ctrlX + t * t * end.x;
        const py = u * u * tip.y + 2 * u * t * ctrlY + t * t * end.y;
        if (py >= WL) { crossX = px; break; }
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(crossX, WL + 3, 40 + f.tension * 34, 9, 0, 0, 7);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(crossX, WL + 5, 66 + f.tension * 44, 13, 0, 0, 7);
      ctx.stroke();
    }
  }
}

function drawParticles(ctx, g) {
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Weather you can see: rain streaks slanting into the lake with
// rings where drops land, or mist bands drifting over the water.
// It is not decoration — rain and mist bend the bite table.
function drawWeather(ctx, g) {
  if (!g.weather || g.weather.id === 'clear') return;
  if (g.weather.id === 'rain') {
    ctx.fillStyle = 'rgba(24,36,56,0.16)'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(205,228,248,0.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 150; i++) {
      const x = (i * 173.3 + g.t * 260) % (W + 120) - 60;
      const y = (i * 211.7 + g.t * 640) % (WL + 130);
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 26);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.8;
    for (let i = 0; i < 26; i++) {
      const x = (i * 271.9) % W;
      const p = (g.t * 1.7 + i * 0.37) % 1;
      ctx.globalAlpha = 0.5 * (1 - p);
      ctx.beginPath();
      ctx.ellipse(x, WL + 8 + (i % 5) * 26, 6 + p * 26, (6 + p * 26) * 0.3, 0, 0, 7);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (g.weather.id === 'mist') {
    for (let i = 0; i < 5; i++) {
      const y = WL - 96 + i * 44;
      const drift = Math.sin(g.t * 0.22 + i * 1.7) * 60;
      const grad = ctx.createLinearGradient(0, y - 30, 0, y + 30);
      grad.addColorStop(0, 'rgba(226,236,244,0)');
      grad.addColorStop(0.5, `rgba(226,236,244,${0.36 - i * 0.035})`);
      grad.addColorStop(1, 'rgba(226,236,244,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(-80 + drift, y - 30, W + 160, 60);
    }
  }
}

function fmtHour(hour) {
  const h = Math.floor(hour), m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function drawHud(ctx, g) {
  ctx.fillStyle = 'rgba(14,22,36,0.86)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = 'rgba(255,214,150,0.5)'; ctx.fillRect(0, 56, W, 2);
  const phase = PHASE_NAMES[phaseIndex(g.hour)];
  const wx = g.weather && g.weather.id !== 'clear' ? ` · ${g.weather.name}` : '';
  text(ctx, `Day ${g.day}   ${fmtHour(g.hour)}  ${phase}${wx}`, 22, 29, 25,
    g.weather && g.weather.id === 'rain' ? '#bfe0f2' : '#ffe9c4');
  text(ctx, SPOTS[g.spotIdx].name, 368, 29, 25, '#bfe0f2');
  const totalKg = g.catches.reduce((s, c) => s + c.kg, 0);
  const unsold = g.catches.reduce((s, c) => s + c.value, 0);
  text(ctx, `Fish caught: ${g.catches.length}`, 612, 29, 25, '#f2e8d5');
  text(ctx, `${totalKg.toFixed(1)} kg`, 838, 29, 25, '#f2e8d5');
  text(ctx, `${g.coins} coins`, 948, 29, 25, '#ffd23a');
  if (unsold > 0) text(ctx, `(+${unsold} bucket)`, 1092, 29, 19, '#a8c8a8');
  // day progress bar
  const p = (g.hour - 5) / 17;
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(22, 48, 300, 5);
  ctx.fillStyle = '#ffb347'; ctx.fillRect(22, 48, 300 * Math.min(1, p), 5);
}

function drawButtons(ctx, g) {
  for (const b of layoutButtons(g)) {
    const active = (b.spot !== undefined && b.spot === g.spotIdx) ||
      (b.id === 'log' && g.panel === 'log') || (b.id === 'shop' && g.panel === 'shop');
    const hover = g.pointer.x >= b.x && g.pointer.x <= b.x + b.w &&
                  g.pointer.y >= b.y && g.pointer.y <= b.y + b.h;
    drawButton(ctx, b, active, hover);
  }
}

function drawHint(ctx, g) {
  if (g.mode === 'menu' || g.mode === 'dayEnd' || g.panel) return;
  const hints = {
    idle: 'Hold SPACE or mouse to charge your cast — release to throw.  1/2/3 change spot.',
    charging: 'Release to cast!  Farther reaches deeper water.',
    casting: '',
    waiting: 'Wait for the bobber to dive… do not strike at nibbles.',
    bite: 'NOW! Press SPACE or click to hook it!',
    reeling: 'HOLD to reel, RELEASE when it runs. Keep tension out of the red!',
    caught: 'Press SPACE to keep fishing.',
    paused: '',
  };
  const s = hints[g.mode];
  if (!s) return;
  panel(ctx, W / 2 - 430, H - 56, 860, 44);
  text(ctx, s, W / 2, H - 33, 22, g.mode === 'bite' ? '#ffd23a' : '#f2e8d5', 'center');
}

function drawPowerMeter(ctx, g) {
  const x = 470, y = 150, w = 420, h = 30;
  panel(ctx, x - 16, y - 44, w + 32, 96);
  text(ctx, 'CAST POWER', x + w / 2, y - 20, 21, '#ffe9c4', 'center');
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x, y, w, h);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7ac47a'); grad.addColorStop(0.65, '#ffd23a'); grad.addColorStop(1, '#e23a2e');
  ctx.fillStyle = grad; ctx.fillRect(x, y, w * g.castPower, h);
  // marker: where this spot's good water starts
  const spot = SPOTS[g.spotIdx];
  const mx = x + w * Math.min(1, spot.reach / GEAR.rod[g.gear.rod].cast);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(mx - 2, y - 6, 4, h + 12);
  text(ctx, 'good water →', mx + 8, y + h + 16, 16, '#bfe0f2');
}

function drawFightMeters(ctx, g) {
  const f = g.fight;
  // Slimmer and more transparent than v1: the lake and the fish
  // stay the picture, the meter just annotates them.
  const w = 436, x = W / 2 - w / 2, y = 64, h = 176;
  panel(ctx, x, y, w, h, 14, 0.76);
  text(ctx, `${f.species.name} on the line!`, W / 2, y + 26, 25,
    isRare(f.species) ? '#ffd23a' : '#ffe9c4', 'center', 900);
  const barX = x + 116, barW = w - 204;   // room for the SNAP pill at the bar's end
  // tension bar with the line's breaking zone
  text(ctx, 'TENSION', x + 16, y + 58, 16, '#f2e8d5');
  const cap = GEAR.line[g.gear.line].tensionCap;
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(barX, y + 47, barW, 22);
  // the snap zone itself, hatched red past the cap marker
  ctx.fillStyle = 'rgba(226,58,46,0.45)';
  ctx.fillRect(barX + barW * cap, y + 47, barW * (1 - cap), 22);
  const tw = barW * Math.min(1, f.tension);
  ctx.fillStyle = f.tension > cap ? '#e23a2e' : f.tension > cap * 0.75 ? '#ffb347' : '#7ac47a';
  ctx.fillRect(barX, y + 47, tw, 22);
  const capX = barX + barW * cap;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(capX - 2, y + 42, 4, 32);
  // SNAP as a bold pill riding the cap marker — readable at
  // contact-sheet size, not a footnote under the bar.
  const pillW = 62;
  ctx.beginPath(); ctx.roundRect(barX + barW + 8, y + 46, pillW, 24, 8);
  ctx.fillStyle = f.tension > cap ? '#e23a2e' : 'rgba(120,32,24,0.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, 'SNAP', barX + barW + 8 + pillW / 2, y + 59, 16, '#ffffff', 'center', 900);
  // distance bar: the fish icon rides ABOVE the track on a tick,
  // swimming toward the dock, instead of smearing across the fill
  text(ctx, 'DISTANCE', x + 16, y + 112, 16, '#f2e8d5');
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(barX, y + 102, barW, 18);
  ctx.fillStyle = '#5fa8d3'; ctx.fillRect(barX, y + 102, barW * (1 - f.distance), 18);
  const fishTickX = barX + barW * f.distance;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(fishTickX - 1.5, y + 98, 3, 26);
  drawFish(ctx, f.species.id, fishTickX, y + 90, 46, -1, g.t, 0);
  const stateText = { calm: 'It is tiring… reel!', run: 'IT RUNS! Let go!', dive: 'It dives deep! Ease off!' }[f.state];
  text(ctx, stateText, W / 2, y + 138, 20, f.state === 'calm' ? '#a8e6a8' : '#ffb347', 'center', 900);
  text(ctx, FIGHT_TELLS[f.species.fight], W / 2, y + 160, 15, '#a8c8d8', 'center', 600);
}

function drawBiteCue(ctx, g) {
  const b = g.bobber;
  // The fish itself, rising under the bobber as a dark silhouette —
  // you see what is about to take the bait, not just a marker.
  if (g.bitingSpecies) {
    ctx.save();
    ctx.translate(b.x - 10, WL + 64);
    ctx.rotate(-0.32);
    ctx.translate(-(b.x - 10), -(WL + 64));
    drawFish(ctx, g.bitingSpecies.id, b.x - 10, WL + 64, 210, 1, g.t, 0.72);
    ctx.restore();
  }
  // expanding rings where the bobber was dragged under
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3.5;
  for (let i = 0; i < 3; i++) {
    const r = 30 + ((g.t * 110 + i * 34) % 102);
    ctx.globalAlpha = Math.max(0, 1 - r / 140);
    ctx.beginPath(); ctx.ellipse(b.x, WL + 4, r, r * 0.3, 0, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // STRIKE! — the word the whole game turns on, big enough to
  // read in a thumbnail, pulsing with the shrinking window.
  const pulse = 1 + Math.sin(g.t * 14) * 0.05;
  ctx.save();
  ctx.translate(b.x, b.y - 168);
  ctx.scale(pulse, pulse);
  ctx.font = `900 76px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(90,16,10,0.95)'; ctx.lineWidth = 14;
  ctx.strokeText('STRIKE!', 0, 0);
  ctx.fillStyle = '#ffd23a';
  ctx.fillText('STRIKE!', 0, 0);
  ctx.restore();
  const bounce = Math.abs(Math.sin(g.t * 10)) * 10;
  ctx.fillStyle = '#e23a2e';
  ctx.beginPath(); ctx.arc(b.x, b.y - 86 - bounce, 32, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, '!', b.x, b.y - 84 - bounce, 46, '#ffffff', 'center', 900);
}

function drawCatchCard(ctx, g) {
  const c = g.lastCatch;
  const w = 580, h = 344, x = W / 2 - w / 2, y = 112;
  // The card lands like the fish did: a quick overshoot scale-in
  // with droplets still falling off the portrait.
  const age = Math.min(1, (g.t - (g.caughtAt || 0)) / 0.38);
  const scale = 0.9 + 0.13 * age - 0.03 * age * age;
  ctx.save();
  ctx.translate(W / 2, y + h / 2); ctx.scale(scale, scale); ctx.translate(-W / 2, -(y + h / 2));
  panel(ctx, x, y, w, h, 20, 0.92);
  const rare = isRare(c.species);
  text(ctx, rare ? '★ RARE CATCH! ★' : 'Caught!', W / 2, y + 42, 36, rare ? '#ffd23a' : '#ffe9c4', 'center', 900);
  // watery backdrop behind the portrait
  const grad = ctx.createLinearGradient(0, y + 70, 0, y + 240);
  grad.addColorStop(0, 'rgba(95,168,211,0.35)'); grad.addColorStop(1, 'rgba(29,78,110,0.55)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x + 30, y + 70, w - 60, 168, 14); ctx.fill();
  drawFish(ctx, c.species.id, W / 2, y + 154, Math.min(450, fishPixels(c.kg) * 1.32), 1, g.t, 0);
  ctx.fillStyle = 'rgba(234,246,255,0.85)';
  for (let i = 0; i < 26; i++) {
    const dx = W / 2 + Math.sin(i * 12.9) * 210;
    const dy = y + 96 + ((i * 53.7 + g.t * 130) % 128);
    ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, 7); ctx.fill();
  }
  text(ctx, c.species.name, W / 2, y + 268, 34, '#ffffff', 'center', 900);
  text(ctx, `${c.kg.toFixed(2)} kg   ·   worth ${c.value} coins   ·   fish #${g.catches.length} today`,
    W / 2, y + 312, 23, '#bfe0f2', 'center', 900);
  ctx.restore();
}

function drawLogPanel(ctx, g) {
  const w = 340, x = W - w - 18, y = 166, h = 394;
  panel(ctx, x, y, w, h, 16, 0.8);
  text(ctx, "Today's Catch Log", x + w / 2, y + 30, 26, '#ffe9c4', 'center', 900);
  const totalKg = g.catches.reduce((s, c) => s + c.kg, 0);
  const totalVal = g.catches.reduce((s, c) => s + c.value, 0);
  text(ctx, `${g.catches.length} fish · ${totalKg.toFixed(1)} kg · ${totalVal} coins in bucket`,
    x + w / 2, y + 60, 18, '#bfe0f2', 'center');
  if (g.catches.length === 0) {
    text(ctx, 'Nothing yet. The lake is patient.', x + w / 2, y + 130, 20, '#a8b8c8', 'center');
    return;
  }
  const rows = g.catches.slice(-7).reverse();
  rows.forEach((c, i) => {
    const ry = y + 98 + i * 42;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(x + 12, ry - 19, w - 24, 40); }
    drawFish(ctx, c.species.id, x + 48, ry, 58, 1, g.t + i, 0);
    text(ctx, c.species.name, x + 94, ry - 8, 19, isRare(c.species) ? '#ffd23a' : '#f2e8d5');
    text(ctx, `${c.kg.toFixed(2)} kg · ${c.value} coins · ${fmtHour(c.hour)}`, x + 94, ry + 13, 15, '#a8c8d8');
  });
}

function drawShopPanel(ctx, g) {
  // Sized to sit clear of the spot buttons below and the log/shop
  // buttons above, so no control is ever half-buried under it.
  const w = 600, h = 522, x = 320, y = 78;
  panel(ctx, x, y, w, h, 20);
  text(ctx, 'Lakeside Shop', x + w / 2, y + 44, 38, '#ffe9c4', 'center', 900);
  const unsold = g.catches.reduce((s, c) => s + c.value, 0);
  text(ctx, `You have ${g.coins} coins · bucket holds ${unsold} coins of fish`,
    x + w / 2, y + 84, 21, '#bfe0f2', 'center');
  const rows = [
    ['rod', 'Rod — casts farther', (t) => `reach ${Math.round(t.cast * 100)}%`],
    ['line', 'Line — forgives tension', (t) => `snap at ${Math.round(t.tensionCap * 100)}%`],
    ['bait', 'Bait — bites sooner, rarer fish', (t) => `bite ×${t.biteSpeed}`],
  ];
  rows.forEach(([kind, label, stat], i) => {
    const ry = y + 140 + i * 92;
    const tier = g.gear[kind];
    const cur = GEAR[kind][tier], next = GEAR[kind][tier + 1];
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.roundRect(x + 28, ry - 34, w - 56, 84, 12); ctx.fill();
    text(ctx, label, x + 48, ry - 12, 19, '#a8c8d8');
    text(ctx, `${cur.name}  (${stat(cur)})`, x + 48, ry + 18, 24, '#ffffff');
    if (next) {
      text(ctx, `→ ${next.name} (${stat(next)})`, x + 48, ry + 44, 19, '#ffd696');
      const btn = layoutButtons(g).find((b) => b.id === 'buy-' + kind);
      drawButton(ctx, { ...btn, label: `${next.price} coins` }, false, g.coins >= next.price);
    } else {
      text(ctx, 'Best gear owned', x + w - 48, ry + 8, 21, '#a8e6a8', 'right');
    }
  });
  const sellBtn = layoutButtons(g).find((b) => b.id === 'sell');
  drawButton(ctx, { ...sellBtn, label: unsold > 0 ? `Sell all fish  (+${unsold} coins)` : 'Bucket is empty' }, unsold > 0, false);
  const closeBtn = layoutButtons(g).find((b) => b.id === 'close');
  drawButton(ctx, closeBtn, false, false);
}

function drawMenu(ctx, g) {
  ctx.fillStyle = 'rgba(10,16,28,0.34)'; ctx.fillRect(0, 0, W, H);
  text(ctx, 'GLASSLAKE DUSK', W / 2, 150, 84, '#ffe9c4', 'center', 900);
  text(ctx, 'One lake, one day, ten kinds of fish.', W / 2, 212, 30, '#ffffff', 'center');
  panel(ctx, W / 2 - 380, 252, 760, 252, 18);   // narrow enough to leave the angler in frame
  const lines = [
    'Pick a spot (1 · 2 · 3). Dawn and dusk wake the bass;',
    'the deep middle hides old, heavy things.',
    '',
    'HOLD to charge your cast, RELEASE to throw.',
    'When the bobber dives — strike! Then read the fight:',
    'reel while it rests, let go when it runs, or the line snaps.',
    '',
    'Sell your catch, buy better gear, fish until nightfall.',
  ];
  lines.forEach((s, i) => text(ctx, s, W / 2, 292 + i * 27, 23, '#f2e8d5', 'center', 600));
  const pulse = 0.75 + Math.sin(g.t * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press SPACE or click to start fishing', W / 2, 566, 32, '#ffd23a', 'center', 900);
  ctx.globalAlpha = 1;
  // A trout breaking the surface beside the panel — belly still in
  // the water with ripples spreading, clear of the panel's edge, so
  // it reads as a rise and not a fish floating in the air.
  const troutX = 1112, troutY = WL - 14 + Math.sin(g.t * 2.2) * 6;
  drawFish(ctx, 'trout', troutX, troutY, 176, -1, g.t, 0);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(troutX, WL + 2, 84, 11, 0, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.ellipse(troutX, WL + 5, 112, 16, 0, 0, 7); ctx.stroke();
  drawFish(ctx, 'koi', 168, WL + 128, 124, 1, g.t, 0.25);
}

function drawPaused(ctx, g) {
  ctx.fillStyle = 'rgba(10,16,28,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 280, 250, 560, 210, 18);
  text(ctx, 'Paused', W / 2, 310, 48, '#ffe9c4', 'center', 900);
  text(ctx, 'The lake waits. Press P or click Resume.', W / 2, 368, 23, '#f2e8d5', 'center');
}

function drawDayEnd(ctx, g) {
  ctx.fillStyle = 'rgba(10,16,28,0.5)'; ctx.fillRect(0, 0, W, H);
  const w = 640, h = 470, x = W / 2 - w / 2, y = 110;
  panel(ctx, x, y, w, h, 20);
  text(ctx, `Day ${g.day} on Glasslake`, W / 2, y + 52, 42, '#ffe9c4', 'center', 900);
  const totalKg = g.catches.reduce((s, c) => s + c.kg, 0);
  const totalVal = g.catches.reduce((s, c) => s + c.value, 0);
  const best = g.catches.reduce((b, c) => (!b || c.kg > b.kg ? c : b), null);
  text(ctx, `${g.catches.length} fish caught · ${totalKg.toFixed(1)} kg · worth ${totalVal} coins`,
    W / 2, y + 104, 25, '#ffffff', 'center');
  if (best) {
    drawFish(ctx, best.species.id, W / 2, y + 208, Math.min(400, fishPixels(best.kg) * 1.2), 1, g.t, 0);
    text(ctx, `Best of the day: ${best.species.name}, ${best.kg.toFixed(2)} kg`,
      W / 2, y + 300, 26, isRare(best.species) ? '#ffd23a' : '#bfe0f2', 'center');
  } else {
    text(ctx, 'An empty bucket, but a fine sunset.', W / 2, y + 220, 26, '#bfe0f2', 'center');
  }
  text(ctx, `Coins: ${g.coins}   ·   Gear carries to tomorrow.`,
    W / 2, y + 352, 22, '#f2e8d5', 'center');
  const pulse = 0.75 + Math.sin(g.t * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press SPACE for the next dawn', W / 2, y + 412, 29, '#ffd23a', 'center', 900);
  ctx.globalAlpha = 1;
}
