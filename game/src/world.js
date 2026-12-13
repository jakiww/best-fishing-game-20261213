// The lake itself: what colour the hour is, and which fish decides
// your bait is worth biting. A bite is never pure luck — the spot's
// depth, the phase of day, how far the cast flew, and the bait all
// bend the table before the dice roll.

import { PALETTES, SPECIES } from './config.js';

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  const c = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// Interpolated palette for any hour, so dusk really melts. Cached
// by the minute: the renderer asks every frame, and re-mixing seven
// hex colours sixty times a second is waste the fish don't need.
let paletteCache = { key: -1, value: null };
export function paletteAt(hour) {
  const key = Math.round(hour * 60);
  if (paletteCache.key === key) return paletteCache.value;
  let lo = PALETTES[0], hi = PALETTES[PALETTES.length - 1];
  for (let i = 0; i < PALETTES.length - 1; i++) {
    if (hour >= PALETTES[i].hour && hour <= PALETTES[i + 1].hour) {
      lo = PALETTES[i]; hi = PALETTES[i + 1]; break;
    }
  }
  const span = Math.max(0.001, hi.hour - lo.hour);
  const t = Math.min(1, Math.max(0, (hour - lo.hour) / span));
  const out = { glow: lo.glow + (hi.glow - lo.glow) * t };
  for (const k of ['skyTop', 'skyLow', 'sun', 'waterTop', 'waterDeep', 'hillFar', 'hillNear']) {
    out[k] = mix(lo[k], hi[k], t);
  }
  paletteCache = { key, value: out };
  return out;
}

// How deep the bait effectively fishes: the spot's depth, reached
// only if the cast flew far enough to get over that water. A cast
// that overshoots the spot's reach finds slightly deeper water
// still — full power at the Deep Middle is how sturgeon happen —
// capped so a dock cast can never fish the abyss.
export function effectiveDepth(spot, castFraction) {
  const ratio = castFraction / Math.max(0.05, spot.reach);
  const reached = Math.min(1, ratio);
  const overshoot = Math.min(0.18, Math.max(0, ratio - 1) * 0.22);
  return Math.min(1, spot.depth * (0.35 + 0.65 * reached) + overshoot * spot.depth);
}

// Weighted species table for this exact cast. Returns null when
// nothing down there is interested (a dead cast in dead water).
// Weather bends the rare end of the table: rain and mist both
// bring the shy, valuable fish up to feed.
export function biteTable(spot, phase, castFraction, bait, weather) {
  const depth = effectiveDepth(spot, castFraction);
  const rows = [];
  for (const sp of SPECIES) {
    const active = sp.activity[phase];
    if (active <= 0) continue;
    const [dLo, dHi] = sp.depth;
    const depthFit = depth < dLo ? Math.max(0, 1 - (dLo - depth) * 3.2)
                   : depth > dHi ? Math.max(0, 1 - (depth - dHi) * 2.4)
                   : 1;
    if (depthFit <= 0.02) continue;
    let w = sp.rarity * active * depthFit;
    if (sp.rarity < 0.2) w *= bait.rareBoost * (weather ? weather.rareBoost : 1);
    rows.push({ sp, w });
  }
  return rows;
}

export function pickBitingFish(rng, spot, phase, castFraction, bait, weather) {
  const row = rng.weighted(biteTable(spot, phase, castFraction, bait, weather));
  return row ? row.sp : null;
}

// Seconds until something bites: livelier water, better bait and
// a rain shower shorten the wait; a short cast stretches it.
export function biteWaitSeconds(rng, spot, phase, castFraction, bait, weather) {
  const rows = biteTable(spot, phase, castFraction, bait, weather);
  const life = rows.reduce((s, r) => s + r.w, 0);
  const base = 9 / Math.max(0.25, life) / bait.biteSpeed / (weather ? weather.biteSpeed : 1);
  return Math.min(16, Math.max(1.6, base * rng.range(0.55, 1.5)));
}

// Weight rolls skew small; the top of the range is a story you tell.
export function rollWeightKg(rng, species) {
  const [lo, hi] = species.kg;
  const skew = Math.pow(rng.next(), 1.7);
  return Math.round((lo + (hi - lo) * skew) * 100) / 100;
}

export function catchValue(species, kg) {
  const [lo, hi] = species.kg;
  const sizeBonus = 0.6 + 0.9 * ((kg - lo) / Math.max(0.01, hi - lo));
  return Math.max(1, Math.round(species.value * sizeBonus));
}

export const isRare = (species) => species.rarity < 0.2;
