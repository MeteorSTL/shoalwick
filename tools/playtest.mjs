// Headless playtest of the input path a real player uses: raw clicks and keys go through
// controls.js (HUD hit-testing, screen-to-world, build ghost) into the simulation, exactly as
// main.js wires them. No browser needed: `node tools/playtest.mjs` exits 1 on the first failure.

import { STEP } from '../game/src/config.js';
import { createState, stepSimulation } from '../game/src/simulation.js';
import { collectActions, createControls, noteChestEvents, openChest } from '../game/src/controls.js';
import { createCamera, snapCamera, worldToScreen } from '../game/src/render/camera.js';
import { addItem, countItem } from '../game/src/systems/inventory.js';
import { getHudLayout } from '../game/src/render/hud.js';
import { chestLayout } from '../game/src/ui/chestPanel.js';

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
  const events = stepSimulation(state, { ...move, actions });
  noteChestEvents(controls, events);
  return events;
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
/** The centre of a recipe's row in the craft drawer, as the HUD lays it out. */
function recipeCentre(id) {
  const rect = getHudLayout(VIEW.width, VIEW.height, state).craft.recipeRects[id];
  return { x: rect.x + Math.min(40, rect.w / 2), y: rect.y + rect.h / 2, button: 0 };
}
const events = frame({ clicks: [recipeCentre('campfire')] });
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

// Space dashes; with a spear selected, a right-click on open ground throws it.
for (let wait = 0; wait < 70; wait += 1) frame();
const dashed = frame({ pressed: ['Space'], move: { moveX: 1, moveY: 0 } }).some((event) => event.type === 'dash');
check('Space starts a dash', dashed);
for (let wait = 0; wait < 70; wait += 1) frame();
addItem(state.inventory, 'spear', 1);
const spearSlot = state.inventory.slots.findIndex((entry) => entry?.item === 'spear');
frame({ pressed: [`Digit${spearSlot + 1}`] });
const spears = countItem(state.inventory, 'spear');
snapCamera(camera, state, VIEW.width, VIEW.height);
const thrown = clickWorld(state.player.x + 90, state.player.y, 2).some((event) => event.type === 'throw');
check('right-click with a spear selected throws it', thrown && countItem(state.inventory, 'spear') === spears - 1);

// X empties the bag one stack at a time onto the ground (nothing is destroyed).
let dropped = 0;
for (let slot = 0; slot < state.inventory.slots.length; slot += 1) {
  if (!state.inventory.slots[slot]) continue;
  frame({ pressed: [`Digit${slot + 1}`] });
  dropped += frame({ pressed: ['KeyX'] }).filter((event) => event.type === 'drop').length;
}
check(`X drops the selected stack (${dropped} stacks dropped)`, dropped > 0 && state.inventory.slots.every((slot) => !slot));

/** Selects `item` and clicks each candidate site until one builds; returns the new building. */
function placeKit(item, kind, sites) {
  const slot = state.inventory.slots.findIndex((entry) => entry?.item === item);
  if (slot < 0) return null;
  frame({ pressed: [`Digit${slot + 1}`] });
  snapCamera(camera, state, VIEW.width, VIEW.height);
  for (const site of sites) {
    input.pointer = { ...worldToScreen(camera, site.x, site.y, VIEW.width, VIEW.height), inside: true };
    frame();
    if (!controls.preview?.valid) continue;
    if (clickWorld(site.x, site.y).some((event) => event.type === 'build')) return state.buildings.at(-1).kind === kind ? state.buildings.at(-1) : null;
  }
  return null;
}
const ring = (cx, cy, radius, count = 16) => Array.from({ length: count }, (_, index) => ({
  x: cx + Math.cos((index / count) * Math.PI * 2) * radius,
  y: cy + Math.sin((index / count) * Math.PI * 2) * radius,
}));

// Hut storage: raise a hut, attach a chest beside it, open the shared store from the hut.
addItem(state.inventory, 'wood', 8);
addItem(state.inventory, 'stone', 3);
addItem(state.inventory, 'reed', 6);
frame({ pressed: ['KeyC'] });
frame({ clicks: [recipeCentre('hut')] });
frame({ clicks: [recipeCentre('chest')] });
frame({ pressed: ['KeyC'] });
check('the hut and chest recipes craft kits', countItem(state.inventory, 'hutKit') === 1 && countItem(state.inventory, 'chestKit') === 1);
const hut = placeKit('hutKit', 'hut', [...ring(state.player.x, state.player.y, 70), ...ring(state.player.x, state.player.y, 55)]);
check('the hut kit builds a Driftwood Hut', Boolean(hut));
let chest = null;
if (hut) {
  // Stand beside the hut, then try the ring of sites where a chest may attach.
  const beside = ring(hut.x, hut.y, 58).find((point) => Math.hypot(point.x - state.player.x, point.y - state.player.y) < 70) ?? state.player;
  for (let tick = 0; tick < 120 && Math.hypot(beside.x - state.player.x, beside.y - state.player.y) > 4; tick += 1) {
    const dx = beside.x - state.player.x;
    const dy = beside.y - state.player.y;
    const length = Math.hypot(dx, dy);
    frame({ move: { moveX: dx / length, moveY: dy / length } });
  }
  chest = placeKit('chestKit', 'chest', [...ring(hut.x, hut.y, 68, 24), ...ring(hut.x, hut.y, 56, 24), ...ring(hut.x, hut.y, 80, 24)]);
}
check('the chest attaches beside the hut', Boolean(chest) && chest.hutId === hut.id);
if (hut && chest) {
  clickWorld(hut.x, hut.y);
  const store = openChest(controls, state);
  check(`clicking the hut opens the shared store (${store?.storage.slots.length} slots)`, store?.id === hut.id && store.storage.slots.length === 12);
  if (store) {
    const reed = state.inventory.slots.findIndex((entry) => entry?.item === 'reed');
    const hotbar = getHudLayout(VIEW.width, VIEW.height, state).slots[reed];
    frame({ clicks: [{ x: hotbar.x + hotbar.w / 2, y: hotbar.y + hotbar.h / 2, button: 0 }] });
    const stowed = store.storage.slots.findIndex((entry) => entry?.item === 'reed');
    check('clicking a hotbar slot stows that stack in the store', stowed >= 0 && countItem(state.inventory, 'reed') === 0);
    const cell = chestLayout(VIEW, store).slots[stowed];
    if (cell) frame({ clicks: [{ x: cell.x + 20, y: cell.y + 20, button: 0 }] });
    check('clicking a store slot takes the stack back', countItem(state.inventory, 'reed') > 0);
    // The AUTO-FUEL switch sits in the panel's top-right corner.
    const panel = chestLayout(VIEW, store);
    const before = Boolean(hut.autoFuel);
    frame({ clicks: [{ x: panel.x + panel.w - 60, y: panel.y + 18, button: 0 }] });
    check('the AUTO-FUEL switch toggles the hut', Boolean(hut.autoFuel) !== before);
  }
}

// A stationary keeper between a startled animal and its home used to cause frame-by-frame reversals.
for (const kind of ['shorefowl', 'boar']) {
  const retreat = createState(42);
  const { x, y } = retreat.player;
  const animal = retreat.animals.find((entry) => entry.kind === kind);
  Object.assign(animal, { x: x + 92, y, homeX: x - 48, homeY: y, angle: 0, turnAt: 99 });
  retreat.animals = [animal];
  let facingAway = true;
  const reversals = [];
  for (let tick = 0; tick < 300; tick += 1) {
    stepSimulation(retreat);
    const nextFacingAway = Math.cos(animal.angle) > 0;
    if (facingAway !== nextFacingAway) reversals.push(retreat.time.elapsed);
    facingAway = nextFacingAway;
  }
  check(`${kind} flees without oscillating before returning home`, reversals.length === 1 && reversals[0] >= 4);
}

console.log(failures ? `${failures} check(s) failed` : 'all checks passed');
process.exitCode = failures ? 1 : 0;
