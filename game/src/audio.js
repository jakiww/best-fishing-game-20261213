// Every sound is synthesized with WebAudio — no files, no network.
// Gentle water lapping underneath, and short cues for the cast,
// the splash, the bite, the reel, and the catch landing.

let ctx = null;
let master = null;
let muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  // A gentle compressor so a splash, a jingle and the lake bed
  // landing in the same instant glue together instead of clipping.
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -18; glue.knee.value = 18;
  glue.ratio.value = 6; glue.attack.value = 0.004; glue.release.value = 0.18;
  master.connect(glue); glue.connect(ctx.destination);
  startLakeBed();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

// A slow filtered-noise wash: waves against the dock posts.
function startLakeBed() {
  const len = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {           // brownish noise
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.16;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, freq, vol, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.8;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t0);
}

export const sfx = {
  castWhoosh: () => noiseBurst(0.35, 900, 0.12),
  splash: (big = false) => { noiseBurst(big ? 0.5 : 0.25, big ? 500 : 1100, big ? 0.3 : 0.16); tone(320, 0.18, 'sine', 0.06, 140); },
  plip: () => tone(620, 0.12, 'sine', 0.1, 240),
  bite: () => { tone(880, 0.1, 'triangle', 0.22); tone(1174, 0.16, 'triangle', 0.22, null, 0.09); },
  hook: () => { noiseBurst(0.2, 700, 0.2); tone(196, 0.25, 'triangle', 0.18, 294); },
  // The reel clicks climb in pitch as tension builds — you can
  // hear the line getting unhappy before the meter turns red.
  reelTick: (tension = 0) => tone(1050 + tension * 950 + Math.random() * 160, 0.03, 'square', 0.03),
  creak: (tension = 0.6) => tone(80 + tension * 70 + Math.random() * 30, 0.2, 'sawtooth', 0.04 + tension * 0.04, 58),
  snap: () => { noiseBurst(0.12, 2400, 0.3); tone(1200, 0.3, 'sawtooth', 0.1, 200); },
  escape: () => tone(392, 0.4, 'triangle', 0.14, 196),
  catchJingle: (rare = false) => {
    const notes = rare ? [523, 659, 784, 1046, 1318] : [523, 659, 784];
    notes.forEach((n, i) => tone(n, 0.35, 'triangle', 0.2, null, i * 0.11));
  },
  coin: () => { tone(1568, 0.09, 'square', 0.08); tone(2093, 0.22, 'square', 0.08, null, 0.07); },
  buy: () => { tone(784, 0.12, 'triangle', 0.16); tone(1046, 0.2, 'triangle', 0.16, null, 0.09); },
  ui: () => tone(660, 0.06, 'triangle', 0.08),
  denied: () => tone(220, 0.18, 'triangle', 0.12, 174),
};
