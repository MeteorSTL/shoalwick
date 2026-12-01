// Headless playtest of the input path a real player uses: raw clicks and keys go through
// controls.js (HUD hit-testing, screen-to-world, build ghost) into the simulation, exactly as
// main.js wires them. No browser needed: `node tools/playtest.mjs` exits 1 on the first failure.

import { BUILDINGS, CREATURES, FEATURES, LIGHTHOUSE, PHASES, STEP } from '../game/src/config.js';
import { createState, stepSimulation } from '../game/src/simulation.js';
import { collectActions, createControls, noteChestEvents, openChest } from '../game/src/controls.js';
import { createCamera, snapCamera, worldToScreen } from '../game/src/render/camera.js';
import { addItem, countItem } from '../game/src/systems/inventory.js';
import { getHudLayout } from '../game/src/render/hud.js';
import { chestLayout } from '../game/src/ui/chestPanel.js';
import { moveBody } from '../game/src/entities/player.js';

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

function buildFixture(run, item, x, y) {
  addItem(run.inventory, item);
  return stepSimulation(run, { actions: [{ type: 'build', item, x, y }] })
    .some((event) => event.type === 'build');
}

if (FEATURES.connectedWalls) {
  const run = createState(42);
  const { player } = run;
  const { x, y } = player;
  run.resources = [];
  const boar = run.animals.find((animal) => animal.kind === 'boar');
  run.animals = [];
  player.y = y - 55;
  const built = buildFixture(run, 'palisadeKit', x - 35, y) && buildFixture(run, 'palisadeKit', x + 35, y);
  check('nearby palisades link into a single wall', built && run.walls.length === 1);
  addItem(run.inventory, 'spear');
  const weapon = run.inventory.slots.findIndex((entry) => entry?.item === 'spear');
  stepSimulation(run, { actions: [{ type: 'select', slot: weapon }, { type: 'throw', x, y: y + 55 }] });
  for (let tick = 0; tick < 16 && run.projectiles.length; tick += 1) stepSimulation(run);
  const stopped = run.resources.find((entry) => entry.thrown);
  check('a thrown spear lands on the near side of a linked wall', stopped && stopped.y < y && stopped.y > y - 12);
  moveBody(run, player, 0, 110);
  Object.assign(boar, { x, y: y - 55 });
  moveBody(run, boar, 0, 110);
  check('the entire wall span blocks the keeper and wildlife', player.y < y && boar.y < y);

  const lurker = { ...CREATURES.lurker, id: run.nextId++, kind: 'lurker', x, y: y + 28, attackCooldown: 0, angle: 0 };
  run.creatures.push(lurker);
  let hitWall = false;
  for (let tick = 0; tick < 420 && run.walls.length; tick += 1) {
    hitWall ||= run.events.some((event) => event.type === 'slam' && event.kind === 'wall');
    stepSimulation(run);
  }
  check('a lurker sieges and eventually breaks a linked wall', hitWall && run.walls.length === 0);

  run.creatures = [];
  if (stopped) stepSimulation(run, { actions: [{ type: 'interact', x: stopped.x, y: stopped.y }] });
  addItem(run.inventory, 'wood', 3);
  addItem(run.inventory, 'reed');
  const crafted = stepSimulation(run, { actions: [{ type: 'craft', recipe: 'gate' }] })
    .some((event) => event.type === 'craft' && event.item === 'gateKit');
  player.y = y - 55;
  const placed = stepSimulation(run, { actions: [{ type: 'build', item: 'gateKit', x, y }] })
    .some((event) => event.type === 'build' && event.kind === 'gate');
  check('a gate crafts and joins the posts on both sides', crafted && placed && run.walls.length === 2);
  moveBody(run, player, 0, 110);
  Object.assign(boar, { x, y: y - 55 });
  moveBody(run, boar, 0, 110);
  check('the keeper can pass the gate while wildlife cannot', player.y > y && boar.y < y);
  Object.assign(lurker, { x, y: y - 40, attackCooldown: 0 });
  run.creatures.push(lurker);
  let hitGate = false;
  for (let tick = 0; tick < 620 && run.buildings.some(({ kind }) => kind === 'gate'); tick += 1) {
    hitGate ||= run.events.some((event) => event.type === 'slam' && event.kind === 'gate');
    stepSimulation(run);
  }
  check('a blocked lurker breaks the gate and its connected wall ends', hitGate && run.walls.length === 0 &&
    !run.buildings.some(({ kind }) => kind === 'gate'));

  const retrofit = createState(42);
  retrofit.resources = [];
  retrofit.animals = [];
  retrofit.player.y = y - 55;
  buildFixture(retrofit, 'palisadeKit', x - 35, y);
  buildFixture(retrofit, 'palisadeKit', x + 35, y);
  const oldWall = retrofit.walls[0]?.id;
  check('a gate can replace an intact wall without leaving a hidden blocker', oldWall !== undefined &&
    buildFixture(retrofit, 'gateKit', x, y) && retrofit.walls.length === 2 &&
    retrofit.walls.every(({ id }) => id !== oldWall) && moveBody(retrofit, retrofit.player, 0, 110) && retrofit.player.y > y);
}

if (FEATURES.lighthouse) {
  const run = createState(42);
  const tower = run.buildings.find(({ kind }) => kind === 'lighthouse');
  const repair = () => stepSimulation(run, { actions: [{ type: 'repairLighthouse' }] });
  check('the lighthouse starts ruined and rejects repair from the camp',
    tower && !tower.repaired && repair().some((event) => event.reason === 'noLighthouseInReach'));
  if (tower) {
    Object.assign(run.player, { x: tower.x + 32, y: tower.y });
    addItem(run.inventory, 'mistglass');
    addItem(run.inventory, 'stone', 4);
    addItem(run.inventory, 'wood', 6);
    repair();
    const needsMore = repair().some((event) => event.reason === 'lighthouseNeedsMaterial');
    check('lighthouse repair accepts partial Mistglass and waits for the rest', needsMore &&
      tower.repair.mistglass === 1 && countItem(run.inventory, 'stone') === 4);
    addItem(run.inventory, 'mistglass');
    const stages = Array.from({ length: 3 }, () => repair().find(({ type }) => type === 'lighthouseRepair')?.item);
    check('the completed lighthouse uses the three materials in order and remains off by day',
      stages.join() === 'mistglass,stone,wood' && tower.repaired && !tower.active && !run.lights.length);
    run.time.tick = Math.round(PHASES[0].seconds / STEP) - 1;
    run.time.waveDay = 1;
    const { radius, speed } = CREATURES.lurker;
    const lurker = { id: run.nextId++, kind: 'lurker', x: tower.x + 90, y: tower.y, radius, attackCooldown: 0 };
    run.creatures.push(lurker);
    stepSimulation(run);
    check('at dusk the lighthouse lights 190 px and slows creatures inside', tower.active &&
      run.lights.some((entry) => entry.kind === 'lighthouse' && entry.radius === LIGHTHOUSE.radius) &&
      lurker.slowedFor > 0 && Math.hypot(lurker.vx, lurker.vy) <= speed * BUILDINGS.stakeBed.speedFactor + 0.001);
    run.time.tick = Math.round(PHASES.slice(0, 3).reduce((seconds, phase) => seconds + phase.seconds, 0) / STEP) - 1;
    stepSimulation(run);
    check('the lighthouse extinguishes at dawn', !tower.active && !run.lights.some(({ kind }) => kind === 'lighthouse'));
  }
}

if (FEATURES.expandedPen) {
  const run = createState(42);
  const { x, y } = run.player;
  const flock = run.animals.filter(({ kind }) => kind === 'shorefowl');
  const extra = run.animals.find(({ kind }) => kind === 'boar');
  run.resources = [];
  run.animals = [];
  const built = buildFixture(run, 'penKit', x + 65, y);
  const pen = run.buildings.find(({ kind }) => kind === 'pen');
  if (built) {
    run.animals = [...flock, extra];
    for (const animal of run.animals) Object.assign(animal, { x: x + 38, y, snaredFor: 4 });
    const events = stepSimulation(run, { actions: run.animals.map(({ id }) => ({ type: 'capture', targetId: id })) });
    check('the enlarged pen houses four and rejects a fifth', pen.radius === 52 && pen.animals.length === 4 &&
      events.some((event) => event.type === 'actionFailed') && run.animals.length === 1);
    run.time.tick = Math.ceil(pen.animals[0].nextProduceAt / STEP);
    stepSimulation(run);
    check('the enlarged pen still produces eggs', pen.products.egg === 4);
  } else {
    check('the enlarged pen can be built at a clear site', false);
  }
}

console.log(failures ? `${failures} check(s) failed` : 'all checks passed');
process.exitCode = failures ? 1 : 0;
