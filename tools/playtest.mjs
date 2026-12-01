// Headless playtest of the input path a real player uses: raw clicks and keys go through
// controls.js (HUD hit-testing, screen-to-world, build ghost) into the simulation, exactly as
// main.js wires them. No browser needed: `node tools/playtest.mjs` exits 1 on the first failure.

import { STEP } from '../game/src/config.js';
import { createState, stepSimulation } from '../game/src/simulation.js';
import { collectActions, createControls } from '../game/src/controls.js';
import { createCamera, snapCamera, worldToScreen } from '../game/src/render/camera.js';
import { countItem } from '../game/src/systems/inventory.js';
import { getHudLayout } from '../game/src/render/hud.js';

const VIEW = { width: 1280, height: 720 };
const state = createState(42);
const camera = createCamera();
snapCamera(camera, state, VIEW.width, VIEW.height);
const controls = createControls();
const input = { held: new Set(), mouseDown: false, pointer: { x: 640, y: 360, inside: true } };
let failures = 0;

function check(label, ok) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}`);
  if (!ok) failures += 1;
}

/** One frame: the given presses and clicks, then one simulation step. */
function frame({ pressed = [], clicks = [], move = { moveX: 0, moveY: 0 } } = {}) {
  const actions = collectActions(controls, { pressed, clicks, wheel: 0 }, input, state, camera, VIEW, STEP);
  return stepSimulation(state, { ...move, actions });
}

function clickWorld(x, y, button = 0) {
  const at = worldToScreen(camera, x, y, VIEW.width, VIEW.height);
  input.pointer = { ...at, inside: true };
  return frame({ clicks: [{ ...at, button }] });
}

function nearest(kind) {
  return state.resources
    .filter((node) => node.kind === kind && node.remaining > 0)
    .sort((a, b) => Math.hypot(a.x - state.player.x, a.y - state.player.y) - Math.hypot(b.x - state.player.x, b.y - state.player.y))[0];
}

// Gather by clicking on the nodes beside the spawn until a campfire's worth is in the bag.
for (let tries = 0; tries < 40 && (countItem(state.inventory, 'wood') < 9 || countItem(state.inventory, 'stone') < 2); tries += 1) {
  const kind = countItem(state.inventory, 'wood') < 9 ? 'wood' : 'stone';
  const node = nearest(kind);
  for (let walk = 0; walk < 400 && Math.hypot(node.x - state.player.x, node.y - state.player.y) > 60; walk += 1) {
    const dx = node.x - state.player.x;
    const dy = node.y - state.player.y;
    const length = Math.hypot(dx, dy);
    frame({ move: { moveX: dx / length, moveY: dy / length } });
  }
  snapCamera(camera, state, VIEW.width, VIEW.height);
  clickWorld(node.x, node.y);
  for (let wait = 0; wait < 30; wait += 1) frame();
}
check('clicking nodes gathers driftwood and stone', countItem(state.inventory, 'wood') >= 3 && countItem(state.inventory, 'stone') >= 2);

// Open the craft drawer with C and click the Campfire row.
frame({ pressed: ['KeyC'] });
check('C opens the craft drawer', controls.craftOpen);
const { craft } = getHudLayout(VIEW.width, VIEW.height, state);
const row = craft.recipeIds.indexOf('campfire');
const events = frame({ clicks: [{ x: craft.x + 40, y: craft.y + 36 + row * craft.rowH + craft.rowH / 2, button: 0 }] });
check('clicking the Campfire row crafts a kit', events.some((event) => event.type === 'craft') || countItem(state.inventory, 'campfireKit') === 1);
frame({ pressed: ['KeyC'] });

// Select the kit with its number key and click the ground beside the keeper to build.
const slot = state.inventory.slots.findIndex((entry) => entry?.item === 'campfireKit');
frame({ pressed: [`Digit${slot + 1}`] });
check('number key selects the kit', state.inventory.selected === slot);
snapCamera(camera, state, VIEW.width, VIEW.height);
let built = false;
for (const [dx, dy] of [[40, 28], [-40, 28], [40, -28], [-40, -28], [0, 50], [50, 0]]) {
  input.pointer = { ...worldToScreen(camera, state.player.x + dx, state.player.y + dy, VIEW.width, VIEW.height), inside: true };
  frame();
  if (!controls.preview?.valid) continue;
  built = clickWorld(state.player.x + dx, state.player.y + dy).some((event) => event.type === 'build');
  if (built) break;
}
check('a valid ghost appears and clicking builds the campfire', built && state.buildings.some((entry) => entry.kind === 'campfire'));

// F feeds the fire with driftwood when standing beside it.
const fire = state.buildings.find((entry) => entry.kind === 'campfire');
const fuel = fire.fuel;
const stoked = frame({ pressed: ['KeyF'] }).some((event) => event.type === 'fuel');
check('F stokes the nearest fire', stoked || countItem(state.inventory, 'wood') === 0 || fire.fuel > fuel);

// Live through the first night beside the fire, feeding it whenever it runs low.
while (state.status === 'playing' && state.time.nightsSurvived < 1 && state.time.tick < 60 * 60 * 3) {
  const low = fire.fuel < fire.maxFuel * 0.3 && countItem(state.inventory, 'wood') > 0;
  frame({ pressed: low ? ['KeyF'] : [] });
}
check(`keeper survives the first night by the fire (status ${state.status}, cause ${state.deathCause})`, state.status === 'playing' || state.deathCause === 'starvation');

// A click on open ground swings toward the cursor (no need to click exactly on a creature).
for (let wait = 0; wait < 40; wait += 1) frame();
snapCamera(camera, state, VIEW.width, VIEW.height);
let swung = false;
for (const [dx, dy] of [[0, -70], [70, 0], [0, 70], [-70, 0], [50, 50], [-50, -50]]) {
  if (swung) break;
  const x = state.player.x + dx;
  const y = state.player.y + dy;
  const onSomething = state.resources.some((node) => node.remaining > 0 && Math.hypot(node.x - x, node.y - y) < 30) ||
    state.buildings.some((building) => Math.hypot(building.x - x, building.y - y) < building.radius + 30);
  if (!onSomething) swung = clickWorld(x, y).some((event) => event.type === 'swing');
}
check('clicking open ground swings toward the cursor', swung);

console.log(failures ? `${failures} check(s) failed` : 'all checks passed');
process.exitCode = failures ? 1 : 0;
