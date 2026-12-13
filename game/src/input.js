// Keyboard and mouse, reduced to three questions the game asks:
// is the action held, was it just pressed, and where is the pointer.
// Space and the mouse button are the same "action" — hold to charge
// a cast, tap to strike, hold and release to work the reel.

export function makeInput(canvas, toGameCoords) {
  const state = {
    held: false,
    pressedAt: -1,          // timestamp of the latest press, consumed by the game
    pointer: { x: 0, y: 0 },
    clickedAt: null,        // {x, y} of the latest click, consumed by the game
    keys: new Set(),
  };
  let frame = 0;

  const press = () => { if (!state.held) { state.held = true; state.pressedAt = frame; } };
  const release = () => { state.held = false; };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    state.keys.add(e.code);
    if (e.code === 'Space') { e.preventDefault(); press(); }
  });
  window.addEventListener('keyup', (e) => {
    state.keys.delete(e.code);
    if (e.code === 'Space') release();
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toGameCoords(e);
    state.pointer = p;
    state.clickedAt = p;
    press();
  });
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  canvas.addEventListener('pointermove', (e) => { state.pointer = toGameCoords(e); });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('blur', () => { release(); state.keys.clear(); });
  // A tab switch mid-hold must not leave the reel held down: the
  // keyup/pointerup that would release it fires in the other tab.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { release(); state.keys.clear(); }
  });

  return {
    state,
    tick() { frame++; },
    // True once per press, on the frame after it happened.
    consumePress() {
      if (state.pressedAt >= 0 && state.pressedAt < frame) { state.pressedAt = -1; return true; }
      if (state.pressedAt === frame) return false;
      return false;
    },
    consumeClick() {
      const c = state.clickedAt; state.clickedAt = null; return c;
    },
    keyPressed(code) {
      if (state.keys.has(code)) { state.keys.delete(code); return true; }
      return false;
    },
  };
}
