// input.js — keyboard state for both players, plus the on-screen buttons.
// One clear job: turn raw key events into per-player intents.
export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', heavy: 'KeyH', dash: 'KeyV',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'KeyK', kick: 'KeyL', heavy: 'Semicolon', dash: 'Quote',
};

const held = new Set();
const pressed = new Set(); // edge-triggered, consumed once per frame

export function installInput() {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
}

function intent(keys) {
  return {
    left: held.has(keys.left),
    right: held.has(keys.right),
    jump: pressed.has(keys.jump),
    block: held.has(keys.block),
    punch: pressed.has(keys.punch),
    kick: pressed.has(keys.kick),
    heavy: pressed.has(keys.heavy),
    dash: pressed.has(keys.dash),
  };
}

// Read both players' intents for this frame, then clear edge triggers.
export function readInputs() {
  const p1 = intent(P1_KEYS);
  const p2 = intent(P2_KEYS);
  pressed.clear();
  return { p1, p2 };
}

export function anyKeyPressed() { return pressed.size > 0; }
export function consumeKey(code) { return pressed.delete(code); }
export function isDown(code) { return held.has(code); }
