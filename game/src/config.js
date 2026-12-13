// Glasslake Dusk — every tunable number and table in one place:
// the lake's spots, the fish that live in it, the gear in the shop,
// and the colours the sky and water wear at each hour of the day.

export const VIEW = { w: 1280, h: 720, waterline: 430 };

export const DAY = { startHour: 5, endHour: 22, minutesPerSecond: 2.2 };

// The three places you can stand. Depth decides which fish can reach
// your bait; reach is how far a perfect cast has to fly to matter.
export const SPOTS = [
  { id: 'dock',    name: 'Old Dock',      key: '1', depth: 0.35, reach: 0.45,
    blurb: 'Shaded posts, steady panfish all day.' },
  { id: 'reeds',   name: 'Reed Shallows', key: '2', depth: 0.18, reach: 0.30,
    blurb: 'Warm shallows. Bass hunt here at dawn and dusk.' },
  { id: 'deep',    name: 'Deep Middle',   key: '3', depth: 0.95, reach: 0.85,
    blurb: 'Cold and dark. Big, old fish, if your cast gets there.' },
];

// activity: how likely the species is to bite in each phase of day
// (dawn, morning, noon, dusk, night), before spot and bait modifiers.
// fight: how it behaves on the line — steady pulls, sudden runs,
// or deep dives that spike the tension if you keep reeling.
export const SPECIES = [
  { id: 'bluegill', name: 'Bluegill',        kg: [0.1, 0.6],  value: 6,   depth: [0.05, 0.5],
    activity: [0.8, 1.0, 0.9, 0.8, 0.2], fight: 'steady', strength: 0.25, rarity: 1.0 },
  { id: 'perch',    name: 'Golden Perch',    kg: [0.2, 0.9],  value: 10,  depth: [0.1, 0.6],
    activity: [0.9, 1.0, 0.7, 0.9, 0.3], fight: 'steady', strength: 0.35, rarity: 0.9 },
  { id: 'trout',    name: 'Rainbow Trout',   kg: [0.4, 2.2],  value: 22,  depth: [0.2, 0.7],
    activity: [1.0, 0.8, 0.4, 1.0, 0.3], fight: 'runs',   strength: 0.55, rarity: 0.65 },
  { id: 'bass',     name: 'Largemouth Bass', kg: [0.8, 4.5],  value: 34,  depth: [0.05, 0.45],
    activity: [1.0, 0.6, 0.3, 1.0, 0.5], fight: 'runs',   strength: 0.7,  rarity: 0.5 },
  { id: 'catfish',  name: 'Channel Catfish', kg: [1.0, 7.0],  value: 40,  depth: [0.4, 1.0],
    activity: [0.4, 0.4, 0.5, 0.8, 1.0], fight: 'dives',  strength: 0.8,  rarity: 0.45 },
  { id: 'pike',     name: 'Northern Pike',   kg: [1.5, 8.0],  value: 55,  depth: [0.15, 0.6],
    activity: [0.9, 0.7, 0.5, 0.9, 0.2], fight: 'runs',   strength: 0.9,  rarity: 0.35 },
  { id: 'koi',      name: 'Ember Koi',       kg: [0.8, 3.0],  value: 120, depth: [0.1, 0.5],
    activity: [0.7, 0.5, 0.4, 0.9, 0.4], fight: 'steady', strength: 0.5,  rarity: 0.12 },
  { id: 'eel',      name: 'Moon Eel',        kg: [0.5, 2.5],  value: 95,  depth: [0.5, 1.0],
    activity: [0.1, 0.0, 0.0, 0.4, 1.0], fight: 'dives',  strength: 0.65, rarity: 0.15 },
  { id: 'sturgeon', name: 'Glass Sturgeon',  kg: [6.0, 18.0], value: 300, depth: [0.7, 1.0],
    activity: [0.3, 0.2, 0.2, 0.8, 0.6], fight: 'dives',  strength: 1.15, rarity: 0.05 },
  { id: 'sunfish',  name: 'Pumpkinseed',     kg: [0.1, 0.4],  value: 8,   depth: [0.05, 0.4],
    activity: [0.7, 1.0, 1.0, 0.7, 0.1], fight: 'steady', strength: 0.2,  rarity: 0.95 },
];

// Weather rolls over the lake in spells. Rain wakes the whole
// lake up — bites come faster and rare fish feed boldly. Mist
// slows the panfish down but coaxes the old, rare things up
// from the deep. Reading the sky is part of reading the water.
export const WEATHER = {
  clear: { id: 'clear', name: 'Clear', biteSpeed: 1.0,  rareBoost: 1.0,
           announce: 'The sky clears over Glasslake.' },
  rain:  { id: 'rain',  name: 'Rain',  biteSpeed: 1.4,  rareBoost: 1.35,
           announce: 'A rain shower rolls in — the lake wakes up!' },
  mist:  { id: 'mist',  name: 'Mist',  biteSpeed: 0.88, rareBoost: 1.7,
           announce: 'Mist creeps over the water. Something old may rise…' },
};

// Gear tiers. Each line of gear changes something you can feel:
// rods cast farther, line forgives more tension, bait bites sooner
// and tempts rarer fish.
export const GEAR = {
  rod: [
    { name: 'Willow Switch',  price: 0,   cast: 0.62 },
    { name: 'Cedar Rod',      price: 90,  cast: 0.82 },
    { name: 'Graphite Rod',   price: 260, cast: 1.0 },
  ],
  line: [
    { name: 'Twine Line',     price: 0,   tensionCap: 0.72 },
    { name: 'Braided Line',   price: 80,  tensionCap: 0.88 },
    { name: 'Silksteel Line', price: 240, tensionCap: 1.0 },
  ],
  bait: [
    { name: 'Bread Crumb',    price: 0,   biteSpeed: 1.0,  rareBoost: 1.0 },
    { name: 'Nightcrawler',   price: 70,  biteSpeed: 1.45, rareBoost: 1.5 },
    { name: 'Firefly Lure',   price: 220, biteSpeed: 1.9,  rareBoost: 2.4 },
  ],
};

// Sky/water palettes keyed by hour; the renderer lerps between them
// so dawn melts into morning and dusk into night.
export const PALETTES = [
  { hour: 5,  phase: 'Dawn',    skyTop: '#3a4a7a', skyLow: '#f2a65a', sun: '#ffd9a0',
    waterTop: '#8a7290', waterDeep: '#2c3550', hillFar: '#4a5578', hillNear: '#2e3a52', glow: 0.95 },
  { hour: 8,  phase: 'Morning', skyTop: '#5fa8d3', skyLow: '#cfe8f2', sun: '#fff3c4',
    waterTop: '#5d94b8', waterDeep: '#274b66', hillFar: '#6d8fae', hillNear: '#3d5a44', glow: 0.5 },
  { hour: 13, phase: 'Noon',    skyTop: '#3d8fd1', skyLow: '#bfe6f7', sun: '#ffffff',
    waterTop: '#4a9ec4', waterDeep: '#1d4e6e', hillFar: '#7aa5c4', hillNear: '#46684c', glow: 0.35 },
  { hour: 18, phase: 'Dusk',    skyTop: '#55457e', skyLow: '#ff9a5a', sun: '#ffb347',
    waterTop: '#b0727e', waterDeep: '#3a2c52', hillFar: '#6a5a86', hillNear: '#33284a', glow: 1.0 },
  { hour: 20.5, phase: 'Night', skyTop: '#10182e', skyLow: '#2c3a5e', sun: '#e8ecf5',
    waterTop: '#33456e', waterDeep: '#10182e', hillFar: '#1e2a44', hillNear: '#141e30', glow: 0.34 },
  { hour: 22, phase: 'Night',   skyTop: '#0c1224', skyLow: '#24304e', sun: '#e8ecf5',
    waterTop: '#24304e', waterDeep: '#0c1224', hillFar: '#182238', hillNear: '#101828', glow: 0.2 },
];

export function phaseIndex(hour) {
  if (hour < 7.5) return 0;        // dawn
  if (hour < 11.5) return 1;       // morning
  if (hour < 16.5) return 2;       // noon
  if (hour < 19.8) return 3;       // dusk
  return 4;                        // night
}
export const PHASE_NAMES = ['Dawn', 'Morning', 'Noon', 'Dusk', 'Night'];

// One-line tell per fight style, shown on the fight meter so the
// player learns to read the fish instead of mashing the reel.
export const FIGHT_TELLS = {
  steady: 'Steady pulls — reel through, but watch the red.',
  runs: 'Sudden runs — let go the instant it bolts.',
  dives: 'Deep dives — ease off, or it snaps you on the way down.',
};
