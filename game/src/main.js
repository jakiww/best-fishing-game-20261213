// Glasslake Dusk — the day loop and the fight on the line.
// Cast, wait, strike, then read the fish: reel while it rests,
// give line when it runs or dives, and never let the tension
// sit in the red. Spots and hours decide what bites; gear
// decides how far you reach and how much the line forgives.

import { VIEW, DAY, SPOTS, GEAR, SPECIES, WEATHER, phaseIndex } from './config.js';
import { makeRng } from './rng.js';
import { pickBitingFish, biteWaitSeconds, rollWeightKg, catchValue, isRare } from './world.js';
import { drawScene, layoutButtons, castX } from './render.js';
import { makeInput } from './input.js';
import { initAudio, toggleMute, sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '7', 10);
const shot = params.get('shot');
const rng = makeRng(seed);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w; canvas.height = VIEW.h;

function toGameCoords(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) / r.width * VIEW.w,
    y: (e.clientY - r.top) / r.height * VIEW.h,
  };
}
const input = makeInput(canvas, toGameCoords);

const g = {
  mode: 'menu', panel: null, t: 0, shake: 0,
  day: 1, hour: 6.2, spotIdx: 0, coins: 40,
  gear: { rod: 0, line: 0, bait: 0 },
  catches: [], lastCatch: null,
  castPower: 0, chargeT: 0, castFraction: 0,
  bobber: { x: 0, y: 0, fromX: 0, fromY: 0, toX: 0, flyT: 0 },
  biteTimer: 0, biteWindow: 0, bitingSpecies: null, misses: 0, nibble: false, nibbleT: 0,
  fight: null, message: null, pointer: { x: 0, y: 0 },
  weather: WEATHER.clear, weatherT: 150, caughtAt: 0,
  particles: [], ripples: [], shadows: [],
  suppressAction: false, rippleT: 0, reelTickT: 0,
};
for (let i = 0; i < 7; i++) {
  g.shadows.push({
    x: rng.range(420, 1240), dir: rng.chance(0.5) ? 1 : -1,
    depth: rng.next(), len: rng.range(60, 150), phase: rng.range(0, 9),
    speed: rng.range(9, 26),
  });
}

function say(text, seconds = 2.6) {
  g.message = { text, until: g.t + seconds };
}
// Mirror the big moments into the aria-live status line so a
// screen reader hears the bite, the catch, and the one that got away.
const statusEl = document.getElementById('status');
function announce(text) { if (statusEl) statusEl.textContent = text; }
function splash(x, y, n = 16, color = '#eaf6ff', power = 1) {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: rng.range(-90, 90) * power, vy: rng.range(-260, -60) * power,
      r: rng.range(1.8, 4.2), age: 0, life: rng.range(0.4, 0.85), color,
    });
  }
  g.ripples.push({ x, y: VIEW.waterline + 4, age: 0, life: 1.1, max: 60 * power });
}

const bait = () => GEAR.bait[g.gear.bait];
const spot = () => SPOTS[g.spotIdx];

function startCharge() {
  g.mode = 'charging'; g.chargeT = 0; g.castPower = 0; g.panel = null;
}
function releaseCast() {
  const rod = GEAR.rod[g.gear.rod];
  g.castFraction = Math.max(0.07, g.castPower * rod.cast);
  g.mode = 'casting';
  g.bobber = {
    x: 452, y: VIEW.waterline - 252, fromX: 452, fromY: VIEW.waterline - 252,
    toX: castX(g.castFraction), flyT: 0,
  };
  sfx.castWhoosh();
}
function landBobber() {
  g.mode = 'waiting'; g.misses = 0;
  g.bobber.y = VIEW.waterline - 2;
  splash(g.bobber.x, VIEW.waterline, 14);
  sfx.splash(false);
  g.biteTimer = biteWaitSeconds(rng, spot(), phaseIndex(g.hour), g.castFraction, bait(), g.weather);
  const depthNote = g.castFraction >= spot().reach ? 'Good water. Now wait…' : 'Short cast — shallower than this spot likes.';
  say(depthNote, 2.2);
}
function startBite() {
  g.bitingSpecies = pickBitingFish(rng, spot(), phaseIndex(g.hour), g.castFraction, bait(), g.weather);
  if (!g.bitingSpecies) {           // dead water: nothing down there
    g.biteTimer = biteWaitSeconds(rng, spot(), phaseIndex(g.hour), g.castFraction, bait(), g.weather);
    say('Nothing stirs here. Try another spot or hour.', 2.6);
    return;
  }
  g.mode = 'bite';
  // Stronger, rarer fish give you less time to react — the window
  // is part of reading the water, not a fixed reflex test.
  const sp = g.bitingSpecies;
  g.biteWindow = Math.max(0.62, (isRare(sp) ? 0.82 : 1.02) - sp.strength * 0.18);
  splash(g.bobber.x, VIEW.waterline, 10);
  sfx.bite();
  announce('A fish is biting — strike now!');
}
function hookFish() {
  const sp = g.bitingSpecies;
  const kg = rollWeightKg(rng, sp);
  g.mode = 'reeling';
  g.fight = {
    species: sp, kg,
    distance: Math.max(0.35, g.castFraction),
    tension: 0.3, state: 'calm', stateT: rng.range(1.0, 1.8),
    fishX: g.bobber.x, fishY: VIEW.waterline + 66,
    leaping: false, leapT: 0, snapT: 0, stamina: 1,
  };
  splash(g.bobber.x, VIEW.waterline, 22, '#eaf6ff', 1.3);
  sfx.hook();
  say(isRare(sp) ? `Something rare — a ${sp.name}!` : `Hooked a ${sp.name}!`, 2.2);
}
function landFish() {
  const f = g.fight;
  const entry = {
    species: f.species, kg: f.kg,
    value: catchValue(f.species, f.kg),
    hour: g.hour, spot: spot().name,
  };
  g.catches.push(entry);
  g.lastCatch = entry;
  g.mode = 'caught'; g.fight = null; g.caughtAt = g.t;
  // The landing has weight: shake, splash and a second splash ring
  // all scale with the fish, so a sturgeon thumps and a bluegill plips.
  g.shake = Math.min(12, 3 + f.kg * 0.9);
  splash(392, VIEW.waterline, Math.round(30 + f.kg * 5), '#eaf6ff', 1.45 + Math.min(1, f.kg * 0.13));
  splash(392, VIEW.waterline - 26, Math.round(14 + f.kg * 2), isRare(f.species) ? '#ffd23a' : '#bfe0f2', 1.1);
  g.ripples.push({ x: 392, y: VIEW.waterline + 4, age: 0, life: 1.6, max: 90 + f.kg * 8 });
  g.ripples.push({ x: 392, y: VIEW.waterline + 5, age: -0.25, life: 1.9, max: 140 + f.kg * 10 });
  sfx.splash(true);
  sfx.catchJingle(isRare(f.species));
  announce(`Caught a ${f.species.name}, ${f.kg.toFixed(2)} kilograms. Fish number ${g.catches.length} today.`);
}
function loseFish(reason) {
  const name = g.fight ? g.fight.species.name : 'fish';
  g.fight = null; g.mode = 'idle';
  if (reason === 'snap') { sfx.snap(); say(`The line snapped! The ${name} is gone.`, 3); }
  else { sfx.escape(); say(`The ${name} shook the hook.`, 2.6); }
}

function updateFight(dt) {
  const f = g.fight;
  const cap = GEAR.line[g.gear.line].tensionCap;
  const held = input.state.held && !g.suppressAction;

  f.stateT -= dt;
  if (f.stateT <= 0) {
    if (f.state === 'calm') {
      f.state = f.species.fight === 'dives' ? 'dive' : 'run';
      f.stateT = rng.range(0.65, 1.25) * (0.7 + f.species.strength * 0.5);
      splash(f.fishX, VIEW.waterline, 12, '#eaf6ff', 1.1);
      if (f.tension > cap * 0.6) sfx.creak(f.tension);
    } else {
      f.state = 'calm';
      f.stateT = rng.range(1.1, 2.4) / (0.6 + f.species.strength * 0.6) * (2 - f.stamina);
    }
  }
  const fighting = f.state !== 'calm';
  if (held) {
    const reelRate = 0.17 / (0.55 + f.species.strength) * (fighting ? 0.35 : 1);
    f.distance -= reelRate * dt;
    f.tension += dt * (fighting ? 0.85 : 0.34) * (0.6 + f.species.strength * 0.7);
    f.stamina = Math.max(0.25, f.stamina - dt * 0.05);
    g.reelTickT -= dt;
    if (g.reelTickT <= 0) { sfx.reelTick(f.tension); g.reelTickT = 0.09; }
  } else {
    f.tension -= dt * 0.85;
    if (fighting) f.distance += dt * 0.11 * f.species.strength;
  }
  f.tension = Math.max(0.04, Math.min(1.15, f.tension));
  f.distance = Math.min(1, f.distance);

  if (f.tension > cap) {
    f.snapT += dt;
    if (Math.random() < dt * 9) sfx.creak(f.tension);
    if (f.snapT > 0.38) { loseFish('snap'); return; }
  } else f.snapT = Math.max(0, f.snapT - dt * 2);

  // where the fish is drawn: distance maps to the water, and a
  // close, tired fish breaks the surface in a leap
  const targetX = 392 + f.distance * 760;
  f.fishX += (targetX - f.fishX) * Math.min(1, dt * 3.2);
  if (!f.leaping && f.distance < 0.34 && f.state === 'run' && rng.chance(dt * 1.6)) {
    f.leaping = true; f.leapT = 0;
    splash(f.fishX, VIEW.waterline, 20, '#eaf6ff', 1.4);
    sfx.splash(true);
  }
  if (f.leaping) {
    f.leapT += dt;
    const p = f.leapT / 0.72;
    f.fishY = VIEW.waterline - Math.sin(Math.min(1, p) * Math.PI) * 118;
    if (p >= 1) { f.leaping = false; splash(f.fishX, VIEW.waterline, 16); }
  } else {
    const depthY = VIEW.waterline + 58 + f.species.strength * 62 + (f.state === 'dive' ? 52 : 0);
    f.fishY += (depthY - f.fishY) * Math.min(1, dt * 2.4);
  }
  if (f.distance <= 0.02) landFish();
}

function endDay() {
  g.mode = 'dayEnd'; g.panel = null; g.fight = null;
}
function nextDay() {
  const unsold = g.catches.reduce((s, c) => s + c.value, 0);
  g.coins += unsold;
  g.catches = []; g.lastCatch = null;
  g.weather = WEATHER.clear; g.weatherT = 180;
  g.day += 1; g.hour = DAY.startHour + 0.4;
  g.mode = 'idle';
  say(unsold > 0 ? `Dawn. Yesterday's fish sold for ${unsold} coins.` : 'Dawn over Glasslake.', 3);
}

function handleButton(id) {
  sfx.ui();
  if (id.startsWith('spot')) {
    if (g.mode === 'idle' || g.mode === 'caught') {
      g.spotIdx = Number(id.slice(4));
      g.mode = 'idle';
      say(`${spot().name} — ${spot().blurb}`, 2.8);
    }
  } else if (id === 'log') g.panel = g.panel === 'log' ? null : 'log';
  else if (id === 'shop') {
    if (g.mode === 'idle' || g.mode === 'caught') g.panel = g.panel === 'shop' ? null : 'shop';
    else say('Not while a fish is on!', 1.8);
  } else if (id === 'close') g.panel = null;
  else if (id === 'pause') g.mode = g.mode === 'paused' ? g.resumeMode || 'idle' : (g.resumeMode = g.mode, 'paused');
  else if (id === 'mute') say(toggleMute() ? 'Sound off.' : 'Sound on.', 1.4);
  else if (id === 'endday') { if (g.mode !== 'reeling') endDay(); }
  else if (id === 'sell') {
    const unsold = g.catches.reduce((s, c) => s + c.value, 0);
    if (unsold > 0) {
      g.coins += unsold; g.catches = []; g.lastCatch = null;
      sfx.coin(); say(`Sold for ${unsold} coins.`, 2.4);
    } else sfx.denied();
  } else if (id.startsWith('buy-')) {
    const kind = id.slice(4);
    const next = GEAR[kind][g.gear[kind] + 1];
    if (next && g.coins >= next.price) {
      g.coins -= next.price; g.gear[kind] += 1;
      sfx.buy(); say(`${next.name} equipped!`, 2.4);
    } else { sfx.denied(); say('Not enough coins yet.', 1.8); }
  }
}

function update(dt) {
  g.t += dt;
  g.pointer = input.state.pointer;
  g.shake = Math.max(0, g.shake - dt * 22);

  // ambient life always moves
  for (const s of g.shadows) {
    s.x += s.dir * s.speed * dt;
    if (s.x > 1300) { s.x = 1300; s.dir = -1; }
    if (s.x < 360) { s.x = 360; s.dir = 1; }
  }
  if (!shot) {   // staged scenes keep their splash frozen mid-air
    for (const p of g.particles) {
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 640 * dt;
    }
    g.particles = g.particles.filter((p) => p.age < p.life);
    for (const r of g.ripples) r.age += dt;
    g.ripples = g.ripples.filter((r) => r.age < r.life);
  }

  if (shot) return;                    // staged screenshot scenes stay staged

  const pressed = input.consumePress();
  const click = input.consumeClick();
  if (!input.state.held) g.suppressAction = false;

  if (click && g.mode !== 'menu') {
    const btn = layoutButtons(g).find((b) =>
      click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h);
    if (btn) { handleButton(btn.id); g.suppressAction = true; }
  }
  if (input.keyPressed('Digit1')) handleButton('spot0');
  if (input.keyPressed('Digit2')) handleButton('spot1');
  if (input.keyPressed('Digit3')) handleButton('spot2');
  if (input.keyPressed('KeyL')) handleButton('log');
  if (input.keyPressed('KeyB')) handleButton('shop');
  if (input.keyPressed('KeyP')) handleButton('pause');
  if (input.keyPressed('KeyM')) handleButton('mute');
  if (input.keyPressed('Escape')) g.panel = null;

  const action = pressed && !g.suppressAction;
  if (action) initAudio();

  if (g.mode === 'paused') return;

  // the clock runs while you fish
  if (g.mode !== 'menu' && g.mode !== 'dayEnd') {
    g.hour += dt * DAY.minutesPerSecond / 60;
    if (g.hour >= DAY.endHour && g.mode !== 'reeling' && g.mode !== 'bite') { endDay(); return; }
    // weather spells: a few minutes of rain or mist, then it moves on
    g.weatherT -= dt;
    if (g.weatherT <= 0) {
      const roll = rng.next();
      g.weather = g.weather.id === 'clear'
        ? (roll < 0.55 ? WEATHER.rain : WEATHER.mist)
        : WEATHER.clear;
      g.weatherT = g.weather.id === 'clear' ? rng.range(120, 240) : rng.range(75, 150);
      if (g.mode !== 'reeling' && g.mode !== 'bite') say(g.weather.announce, 3.2);
      announce(g.weather.announce);
    }
  }

  switch (g.mode) {
    case 'menu':
      if (action) { g.mode = 'idle'; say('Dawn on Glasslake. Hold to charge your first cast.', 3.2); }
      break;
    case 'idle':
      if (action && !g.panel) startCharge();
      break;
    case 'charging': {
      g.chargeT += dt;
      const cyc = (g.chargeT * 0.72) % 2;
      g.castPower = cyc < 1 ? cyc : 2 - cyc;
      if (!input.state.held) releaseCast();
      break;
    }
    case 'casting': {
      const b = g.bobber;
      b.flyT += dt / 0.95;
      const p = Math.min(1, b.flyT);
      b.x = b.fromX + (b.toX - b.fromX) * p;
      b.y = b.fromY + (VIEW.waterline - 2 - b.fromY) * p - Math.sin(p * Math.PI) * 150;
      if (p >= 1) landBobber();
      break;
    }
    case 'waiting': {
      g.biteTimer -= dt;
      g.nibbleT -= dt;
      if (g.nibbleT <= 0) {
        g.nibble = rng.chance(0.4);
        g.nibbleT = rng.range(0.7, 1.8);
        if (g.nibble) sfx.plip();
      }
      g.rippleT -= dt;
      if (g.rippleT <= 0) {
        g.ripples.push({ x: g.bobber.x, y: VIEW.waterline + 4, age: 0, life: 1.4, max: 44 });
        g.rippleT = 1.5;
      }
      if (action) {                    // struck at a nibble: spooked
        sfx.splash(false);
        say('Too soon — you spooked it. Wait for the dive!', 2.6);
        g.mode = 'idle';
      } else if (g.biteTimer <= 0) startBite();
      break;
    }
    case 'bite':
      g.biteWindow -= dt;
      if (action) hookFish();
      else if (g.biteWindow <= 0) {
        g.misses += 1;
        sfx.escape();
        if (g.misses >= 2) { say('It lost interest and drifted off.', 2.4); g.mode = 'idle'; }
        else {
          say('Missed! It circles back…', 2);
          g.mode = 'waiting';
          g.biteTimer = rng.range(2.5, 5);
        }
      }
      break;
    case 'reeling':
      updateFight(dt);
      break;
    case 'caught':
      if (action) { g.mode = 'idle'; }
      break;
    case 'dayEnd':
      if (action) nextDay();
      break;
  }
}

// ---- staged scenes for screenshots (?shot=cover|reel|shop|strike|menu) ----
// Pre-age staged splash particles so droplets hang mid-air in the
// frame instead of clustering at their spawn point.
function ageParticles(seconds) {
  const steps = 24, dt = seconds / steps;
  for (let i = 0; i < steps; i++) {
    for (const p of g.particles) {
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 640 * dt;
    }
    for (const r of g.ripples) r.age += dt;
  }
}
function stageShot(name) {
  const mk = (id, kg, hour) => {
    const sp = SPECIES.find((s) => s.id === id);
    return { species: sp, kg, value: catchValue(sp, kg), hour, spot: 'Old Dock' };
  };
  if (name === 'menu') { g.hour = 18.15; g.mode = 'menu'; }
  if (name === 'cover') {
    g.hour = 18.55; g.spotIdx = 1; g.coins = 145; g.gear = { rod: 1, line: 1, bait: 1 };
    g.catches = [mk('sturgeon', 7.84, 6.4), mk('perch', 0.71, 8.2), mk('trout', 1.64, 9.1),
                 mk('sunfish', 0.31, 12.6), mk('bass', 2.87, 17.9), mk('perch', 0.55, 18.2),
                 mk('koi', 1.92, 18.4)];
    g.mode = 'reeling'; g.panel = 'log';
    const sp = SPECIES.find((s) => s.id === 'bass');
    // The bass breaks the surface rather than clearing it: centre
    // just above the waterline so its belly is still in the lake,
    // with spray along the whole body and ripples already spreading.
    // (Staged higher, it read as a flying fish.)
    g.fight = { species: sp, kg: 3.42, distance: 0.34, tension: 0.7, state: 'run',
                stateT: 9, fishX: 724, fishY: VIEW.waterline - 16, leaping: true, leapT: 0.3,
                snapT: 0, stamina: 0.6 };
    splash(668, VIEW.waterline, 20, '#eaf6ff', 1.7);
    splash(724, VIEW.waterline, 34, '#eaf6ff', 2.0);
    splash(788, VIEW.waterline, 20, '#eaf6ff', 1.7);
    ageParticles(0.26);
    g.ripples.push({ x: 724, y: VIEW.waterline + 4, age: 0.55, life: 1.4, max: 150 });
    g.ripples.push({ x: 724, y: VIEW.waterline + 5, age: 0.95, life: 1.6, max: 195 });
  }
  if (name === 'reel') {
    g.hour = 10.2; g.spotIdx = 2; g.coins = 88; g.gear = { rod: 1, line: 0, bait: 1 };
    g.catches = [mk('trout', 1.2, 7.1), mk('perch', 0.6, 8.4), mk('bass', 1.9, 9.3)];
    g.mode = 'reeling';
    const sp = SPECIES.find((s) => s.id === 'pike');
    g.fight = { species: sp, kg: 4.6, distance: 0.58, tension: 0.8, state: 'run',
                stateT: 9, fishX: 852, fishY: VIEW.waterline + 92, leaping: false, leapT: 0,
                snapT: 0, stamina: 0.8 };
    splash(812, VIEW.waterline, 18, '#eaf6ff', 1.2);
    ageParticles(0.3);
  }
  if (name === 'strike') {
    // The bite itself, at night in a rain shower: bobber dragged
    // under, a Moon Eel's silhouette rising beneath it, and the
    // one word the whole game turns on.
    g.hour = 20.7; g.spotIdx = 2; g.coins = 196; g.gear = { rod: 2, line: 1, bait: 2 };
    g.weather = WEATHER.rain;
    g.catches = [mk('bass', 2.4, 18.1), mk('catfish', 3.9, 19.3), mk('koi', 1.7, 20.1),
                 mk('perch', 0.62, 20.4)];
    g.mode = 'bite';
    g.bitingSpecies = SPECIES.find((s) => s.id === 'eel');
    g.castFraction = 0.92;
    g.bobber = { x: 836, y: VIEW.waterline - 2, fromX: 452, fromY: VIEW.waterline - 252,
                 toX: 836, flyT: 1 };
    splash(836, VIEW.waterline, 26, '#eaf6ff', 1.5);
    ageParticles(0.22);
    g.ripples.push({ x: 836, y: VIEW.waterline + 4, age: 0.3, life: 1.4, max: 120 });
    g.ripples.push({ x: 836, y: VIEW.waterline + 5, age: 0.75, life: 1.6, max: 170 });
  }
  if (name === 'shop') {
    g.hour = 6.35; g.spotIdx = 0; g.coins = 320; g.gear = { rod: 1, line: 1, bait: 0 };
    g.catches = [mk('bluegill', 0.4, 5.6), mk('trout', 1.8, 5.9), mk('bass', 2.4, 6.1),
                 mk('perch', 0.66, 6.2), mk('koi', 1.5, 6.3)];
    g.mode = 'idle'; g.panel = 'shop';
  }
}
if (shot) stageShot(shot);

window.__glasslake = g;  // exposed for automated play-testing
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  input.tick();
  update(dt);
  drawScene(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
