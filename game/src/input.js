// Keyboard and mouse: held movement, one-shot key presses, and the pointer in canvas pixels.
// Nothing here knows the rules; main.js turns these raw readings into simulation actions.

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

/** Listens on `canvas` (pointer) and `window` (keys). `view` is the canvas's logical size. */
export function createInput(canvas, view) {
  const input = {
    held: new Set(),
    pressed: [],
    pointer: { x: view.width / 2, y: view.height / 2, inside: false },
    mouseDown: false,
    clicks: [],
    wheel: 0,
  };

  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (view.width / rect.width),
      y: (event.clientY - rect.top) * (view.height / rect.height),
    };
  };

  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (MOVE_KEYS[event.code] || event.code === 'Space' || event.code === 'Tab') event.preventDefault();
    if (!event.repeat) input.pressed.push(event.code);
    input.held.add(event.code);
  });
  window.addEventListener('keyup', (event) => input.held.delete(event.code));
  window.addEventListener('blur', () => {
    input.held.clear();
    input.mouseDown = false;
  });

  canvas.addEventListener('pointermove', (event) => {
    Object.assign(input.pointer, toCanvas(event), { inside: true });
  });
  canvas.addEventListener('pointerleave', () => { input.pointer.inside = false; });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 && event.button !== 2) return;
    canvas.setPointerCapture?.(event.pointerId);
    const at = toCanvas(event);
    Object.assign(input.pointer, at, { inside: true });
    input.clicks.push({ ...at, button: event.button });
    if (event.button === 0) input.mouseDown = true;
  });
  canvas.addEventListener('pointerup', (event) => {
    if (event.button === 0) input.mouseDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    input.wheel += Math.sign(event.deltaY);
  }, { passive: false });

  return input;
}

/** The held direction as a -1..1 pair (the simulation normalises diagonals). */
export function readMovement(input) {
  let x = 0;
  let y = 0;
  for (const code of input.held) {
    const move = MOVE_KEYS[code];
    if (!move) continue;
    x += move[0];
    y += move[1];
  }
  return { moveX: Math.sign(x), moveY: Math.sign(y) };
}

/** Takes this frame's key presses, clicks and wheel steps, leaving the queues empty. */
export function drainInput(input) {
  const frame = { pressed: input.pressed, clicks: input.clicks, wheel: input.wheel };
  input.pressed = [];
  input.clicks = [];
  input.wheel = 0;
  return frame;
}
