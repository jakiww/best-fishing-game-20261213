// Fish portraits, drawn with canvas paths — one painter per species
// so a trout never looks like a catfish. Each takes a length in
// pixels and draws facing right, centred on (x, y); `flip` mirrors
// it, `t` wiggles the tail, `shade` darkens it for underwater use.

const ART = {
  bluegill:  { body: '#4a7a9e', belly: '#c8d8a8', fin: '#2e4a66', mark: '#22384e', deep: 0.62, tail: 'round' },
  perch:     { body: '#d8a832', belly: '#f2e2a8', fin: '#c45a2e', mark: '#5a4a1e', deep: 0.45, tail: 'fork', stripes: 5 },
  trout:     { body: '#7a9e7e', belly: '#e8e2d2', fin: '#5a7a5e', mark: '#c45a7a', deep: 0.38, tail: 'fork', band: true, spots: true },
  bass:      { body: '#5a7a44', belly: '#d8dcb8', fin: '#3e5a2e', mark: '#2e4422', deep: 0.44,  tail: 'round', jaw: true, stripe: true },
  catfish:   { body: '#5e6a7a', belly: '#b8c0c8', fin: '#46525e', mark: '#39434e', deep: 0.4,  tail: 'fork', whiskers: true },
  pike:      { body: '#6a8a4e', belly: '#e2e6c8', fin: '#4e6a38', mark: '#e8ecc8', deep: 0.3,  tail: 'fork', snout: true, spots: true },
  koi:       { body: '#f2ead8', belly: '#ffffff', fin: '#e8843a', mark: '#d84a2e', deep: 0.44, tail: 'flow', patches: true },
  eel:       { body: '#3a4a6e', belly: '#8a9ec4', fin: '#2c3a56', mark: '#c8d8f2', deep: 0.2,  tail: 'point', glow: true },
  sturgeon:  { body: '#8a94a2', belly: '#d8dde2', fin: '#6a7482', mark: '#565f6a', deep: 0.34, tail: 'shark', plates: true },
  sunfish:   { body: '#e8843a', belly: '#f7d774', fin: '#3a7a8e', mark: '#c45a2e', deep: 0.66, tail: 'round', ear: true },
};

export function drawFish(ctx, speciesId, x, y, len, flip = 1, t = 0, shade = 0) {
  const a = ART[speciesId] || ART.bluegill;
  const h = len * a.deep;
  const wig = Math.sin(t * 9) * len * 0.045;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  if (shade > 0) ctx.globalAlpha = 1 - shade * 0.55;

  const bodyPath = () => {
    ctx.beginPath();
    if (a.snout) {                       // pike: long duck-bill head
      ctx.moveTo(len * 0.52, -h * 0.08);
      ctx.quadraticCurveTo(len * 0.2, -h * 0.62, -len * 0.3, -h * 0.4);
      ctx.quadraticCurveTo(-len * 0.48, 0, -len * 0.3, h * 0.4);
      ctx.quadraticCurveTo(len * 0.2, h * 0.55, len * 0.52, h * 0.14);
      ctx.closePath();
    } else if (speciesId === 'eel') {    // eel: a ribbon with a head
      ctx.moveTo(len * 0.5, -h * 0.4);
      ctx.bezierCurveTo(len * 0.1, -h * 1.1, -len * 0.3, h * 0.7, -len * 0.52, wig * 1.6);
      ctx.bezierCurveTo(-len * 0.3, h * 1.2, len * 0.1, -h * 0.1, len * 0.5, h * 0.45);
      ctx.closePath();
    } else {
      ctx.moveTo(len * 0.5, 0);
      ctx.bezierCurveTo(len * 0.28, -h * 0.72, -len * 0.22, -h * 0.66, -len * 0.42, -h * 0.16);
      ctx.quadraticCurveTo(-len * 0.48, 0, -len * 0.42, h * 0.16);
      ctx.bezierCurveTo(-len * 0.22, h * 0.66, len * 0.28, h * 0.72, len * 0.5, 0);
      ctx.closePath();
    }
  };

  // tail fin, behind the body
  ctx.fillStyle = a.fin;
  ctx.beginPath();
  const tx = -len * 0.42, ty = wig;
  if (a.tail === 'fork') {
    ctx.moveTo(tx, 0); ctx.lineTo(tx - len * 0.24, ty - h * 0.52);
    ctx.lineTo(tx - len * 0.15, ty); ctx.lineTo(tx - len * 0.24, ty + h * 0.52);
  } else if (a.tail === 'shark') {       // sturgeon: big upper lobe
    ctx.moveTo(tx, -h * 0.1); ctx.lineTo(tx - len * 0.3, ty - h * 0.85);
    ctx.lineTo(tx - len * 0.18, ty + h * 0.1); ctx.lineTo(tx - len * 0.2, ty + h * 0.45);
  } else if (a.tail === 'flow') {        // koi: flowing veil
    ctx.moveTo(tx, -h * 0.15);
    ctx.bezierCurveTo(tx - len * 0.34, ty - h * 0.7, tx - len * 0.4, ty + h * 0.2, tx - len * 0.2, ty + h * 0.75);
    ctx.bezierCurveTo(tx - len * 0.1, ty + h * 0.3, tx - len * 0.05, ty, tx, h * 0.15);
  } else if (a.tail === 'point') {
    ctx.moveTo(tx, -h * 0.3); ctx.lineTo(tx - len * 0.2, ty); ctx.lineTo(tx, h * 0.3);
  } else {                               // round fan
    ctx.moveTo(tx, -h * 0.2);
    ctx.quadraticCurveTo(tx - len * 0.28, ty, tx, h * 0.2);
  }
  ctx.closePath(); ctx.fill();

  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(len * 0.12, -h * 0.52);
  ctx.quadraticCurveTo(-len * 0.08, -h * 0.95, -len * 0.3, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.05, -h * 0.4, len * 0.12, -h * 0.52);
  ctx.fill();

  // body with a belly gradient
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, a.body); grad.addColorStop(0.55, a.body); grad.addColorStop(1, a.belly);
  bodyPath(); ctx.fillStyle = grad; ctx.fill();

  // markings, clipped to the body
  ctx.save(); bodyPath(); ctx.clip();
  if (a.stripes) {
    ctx.fillStyle = a.mark; ctx.globalAlpha *= 0.55;
    for (let i = 0; i < a.stripes; i++) {
      const sx = len * 0.28 - i * len * 0.15;
      ctx.beginPath();
      ctx.moveTo(sx, -h * 0.6); ctx.lineTo(sx - len * 0.05, h * 0.6);
      ctx.lineTo(sx - len * 0.11, h * 0.6); ctx.lineTo(sx - len * 0.06, -h * 0.6);
      ctx.fill();
    }
    ctx.globalAlpha /= 0.55;
  }
  if (a.band) {                          // trout's pink lateral band
    ctx.fillStyle = a.mark; ctx.globalAlpha *= 0.75;
    ctx.fillRect(-len * 0.45, -h * 0.13, len * 0.95, h * 0.26);
    ctx.globalAlpha /= 0.75;
  }
  if (a.stripe) {                        // bass lateral line, bold enough to read at thumbnail size
    ctx.strokeStyle = a.mark; ctx.lineWidth = Math.max(2.6, h * 0.13); ctx.globalAlpha *= 0.85;
    ctx.beginPath(); ctx.moveTo(len * 0.44, -h * 0.02);
    ctx.quadraticCurveTo(0, h * 0.1, -len * 0.44, 0); ctx.stroke();
    ctx.globalAlpha /= 0.85;
  }
  if (a.spots) {
    ctx.fillStyle = a.mark; ctx.globalAlpha *= 0.6;
    for (let i = 0; i < 26; i++) {
      const px = len * (0.42 - (i % 9) * 0.1), py = -h * 0.42 + Math.floor(i / 9) * h * 0.34 + (i % 3) * 3;
      ctx.beginPath(); ctx.arc(px, py, Math.max(1.3, len * 0.012), 0, 7); ctx.fill();
    }
    ctx.globalAlpha /= 0.6;
  }
  if (a.patches) {                       // koi ember patches
    ctx.fillStyle = a.mark;
    for (const [px, py, r] of [[0.3, -0.18, 0.17], [0.02, 0.12, 0.2], [-0.26, -0.1, 0.15], [0.14, -0.34, 0.11]]) {
      ctx.beginPath(); ctx.ellipse(len * px, h * py, len * r, h * r * 0.8, 0.4, 0, 7); ctx.fill();
    }
  }
  if (a.plates) {                        // sturgeon scutes along the back
    ctx.fillStyle = a.mark;
    for (let i = 0; i < 7; i++) {
      const px = len * (0.32 - i * 0.11);
      ctx.beginPath();
      ctx.moveTo(px, -h * 0.52); ctx.lineTo(px - len * 0.045, -h * 0.24); ctx.lineTo(px + len * 0.045, -h * 0.24);
      ctx.fill();
    }
  }
  if (a.ear) {                           // pumpkinseed's dark ear flap
    ctx.fillStyle = '#22384e';
    ctx.beginPath(); ctx.ellipse(len * 0.3, -h * 0.12, len * 0.055, h * 0.16, 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = '#d84a2e';
    ctx.beginPath(); ctx.arc(len * 0.27, -h * 0.1, len * 0.022, 0, 7); ctx.fill();
  }
  // wet sheen along the back + a gill-plate curve, so every species
  // reads as a fish and not a coloured lozenge
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = Math.max(1.6, len * 0.016);
  ctx.beginPath();
  ctx.moveTo(len * 0.4, -h * 0.3);
  ctx.quadraticCurveTo(len * 0.05, -h * 0.58, -len * 0.34, -h * 0.3);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(20,26,34,0.4)';
  ctx.lineWidth = Math.max(1.6, len * 0.014);
  ctx.beginPath();
  ctx.moveTo(len * 0.26, -h * 0.38);
  ctx.quadraticCurveTo(len * 0.14, 0, len * 0.26, h * 0.38);
  ctx.stroke();
  ctx.restore();

  // pectoral fin
  ctx.fillStyle = a.fin; ctx.globalAlpha *= 0.9;
  ctx.beginPath();
  ctx.moveTo(len * 0.18, h * 0.12);
  ctx.quadraticCurveTo(len * 0.02, h * 0.52, -len * 0.08, h * 0.44);
  ctx.quadraticCurveTo(len * 0.04, h * 0.1, len * 0.18, h * 0.12);
  ctx.fill(); ctx.globalAlpha /= 0.9;

  // mouth: bass get the big jaw, pike the toothy grin
  ctx.strokeStyle = 'rgba(20,26,34,0.65)';
  ctx.lineWidth = Math.max(1.6, len * 0.012);
  ctx.beginPath();
  if (a.jaw) { ctx.moveTo(len * 0.5, h * 0.02); ctx.quadraticCurveTo(len * 0.34, h * 0.3, len * 0.2, h * 0.24); }
  else if (a.snout) { ctx.moveTo(len * 0.52, h * 0.1); ctx.lineTo(len * 0.24, h * 0.12); }
  else { ctx.moveTo(len * 0.5, h * 0.04); ctx.quadraticCurveTo(len * 0.42, h * 0.12, len * 0.36, h * 0.08); }
  ctx.stroke();

  if (a.whiskers) {                      // catfish barbels
    ctx.strokeStyle = a.mark; ctx.lineWidth = Math.max(1.4, len * 0.01);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.47, h * 0.1);
      ctx.quadraticCurveTo(len * 0.62, h * (0.1 + 0.22 * s), len * 0.66, h * (0.16 + 0.34 * s));
      ctx.stroke();
      ctx.beginPath(); ctx.moveTo(len * 0.44, h * 0.16);
      ctx.quadraticCurveTo(len * 0.56, h * 0.42, len * 0.58, h * 0.62);
      ctx.stroke();
    }
  }

  // eye
  const ex = a.snout ? len * 0.3 : len * 0.36, ey = -h * 0.16;
  ctx.fillStyle = '#f5f2e8';
  ctx.beginPath(); ctx.arc(ex, ey, Math.max(2.4, len * 0.032), 0, 7); ctx.fill();
  ctx.fillStyle = '#141a22';
  ctx.beginPath(); ctx.arc(ex + len * 0.008, ey, Math.max(1.4, len * 0.018), 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';   // catch-light: the eye is alive
  ctx.beginPath(); ctx.arc(ex + len * 0.02, ey - len * 0.012, Math.max(0.9, len * 0.008), 0, 7); ctx.fill();

  if (a.glow) {                          // moon eel shimmers
    ctx.strokeStyle = 'rgba(200,216,242,0.8)';
    ctx.lineWidth = Math.max(1.6, len * 0.014);
    ctx.beginPath(); ctx.moveTo(len * 0.44, -h * 0.3);
    ctx.quadraticCurveTo(0, -h * 0.55, -len * 0.48, wig);
    ctx.stroke();
  }
  ctx.restore();
}

// Pixel length a catch of this weight should be drawn at, so an
// 18 kg sturgeon honestly dwarfs a bluegill on the card.
export function fishPixels(kg) {
  return 90 + Math.min(300, Math.pow(kg, 0.42) * 95);
}
