// Screenshot scenes behind ?shot=cover|day|craft|storm. Each one plays the real rules forward from
// a fresh island with a scripted keeper: it stocks the bag through the game's own inventory, crafts
// and places with the same actions a player sends, keeps its fire fed and its belly full, and walks
// with ordinary movement. The same seed always gives the same frame.

import { COMBAT, CREATURES, RECIPES, STEP, SURVIVOR, WAVE, WEATHER } from './config.js';
import { createState, stepSimulation } from './simulation.js';
import { addItem, countItem } from './systems/inventory.js';
import { createRng } from './rng.js';
import { tileAt } from './world/terrain.js';
import { weatherKindForDay } from './world/weather.js';
import { buildPreview, createControls } from './controls.js';
import { noteCampEvents } from './ui/campLog.js';
import { createCamera, snapCamera, updateCamera } from './render/camera.js';
import { createParticleSystem, ingestEvents, updateParticles } from './render/particles.js';
import { createSceneCache, drawScene } from './render/scene.js';


function createDirector(seed, view) {
  const state = createState(seed);
  const camera = createCamera(state.player.x, state.player.y);
  return { state, view, camera, fx: createParticleSystem(), controls: createControls(), recording: false, fire: null };
}

/** One simulation step; while recording, its events also feed the particles and camera. */
function step(director, input = {}) {
  const { state, fx, camera, view } = director;
  const events = stepSimulation(state, input);
  noteCampEvents(director.controls.log, events, state);
  if (director.recording) {
    ingestEvents(fx, state, camera);
    updateParticles(fx, state, STEP);
    updateCamera(camera, state, view.width, view.height, STEP, director.pointer ?? null);
  }
  return events;
}

function slotOf(state, item) {
  return state.inventory.slots.findIndex((slot) => slot?.item === item);
}

/** Tops the bag up to `count` of `item` (what a keeper would have gathered off-camera). */
function stock(state, item, count) {
  const missing = count - countItem(state.inventory, item);
  if (missing > 0) addItem(state.inventory, item, missing);
}

function select(director, item) {
  const slot = slotOf(director.state, item);
  if (slot >= 0) step(director, { actions: [{ type: 'select', slot }] });
}

/** Crafts `recipe` from stocked materials and places the kit at an offset from the keeper. */
function craftAndPlace(director, recipe, dx, dy) {
  const { state } = director;
  for (const [item, count] of Object.entries(RECIPES[recipe].cost)) stock(state, item, count);
  step(director, { actions: [{ type: 'craft', recipe }] });
  const kit = RECIPES[recipe].item;
  // Try the asked-for spot first, then nearby bearings, then a step closer or farther.
  for (let turn = 0; turn < 36; turn += 1) {
    const bearing = turn % 12;
    const angle = Math.atan2(dy, dx) + (bearing % 2 ? 1 : -1) * Math.ceil(bearing / 2) * 0.35;
    const distance = Math.min(80, Math.hypot(dx, dy) * [1, 0.75, 1.2][Math.floor(turn / 12)]);
    const x = state.player.x + Math.cos(angle) * distance;
    const y = state.player.y + Math.sin(angle) * distance;
    const events = step(director, { actions: [{ type: 'build', item: kit, x, y }] });
    if (events.some((event) => event.type === 'build')) return state.buildings[state.buildings.length - 1];
  }
  return null;
}

/** Walks the keeper toward (x, y) with ordinary movement for at most `ticks` steps. */
function walkTo(director, x, y, ticks = 240, keep = true) {
  const { state } = director;
  for (let tick = 0; tick < ticks; tick += 1) {
    const dx = x - state.player.x;
    const dy = y - state.player.y;
    if (Math.hypot(dx, dy) < 4) return;
    const length = Math.hypot(dx, dy);
    step(director, { moveX: dx / length, moveY: dy / length, actions: keep ? keepAlive(director) : [] });
  }
}

/** The keeper's habits: feed the home fire below 45% and eat below half hunger. */
function keepAlive(director) {
  const { state, fire } = director;
  const actions = [];
  if (state.status !== 'playing') return actions;
  const held = state.inventory.selected;
  if (fire && state.buildings.includes(fire) && fire.fuel < fire.maxFuel * 0.45 &&
      Math.hypot(fire.x - state.player.x, fire.y - state.player.y) < 80) {
    stock(state, 'wood', 2);
    actions.push({ type: 'select', slot: slotOf(state, 'wood') }, { type: 'interact', x: fire.x, y: fire.y });
  }
  if (state.player.hunger < 50) {
    stock(state, 'cookedFish', 1);
    actions.push({ type: 'select', slot: slotOf(state, 'cookedFish') }, { type: 'eat' });
  }
  if (actions.length) actions.push({ type: 'select', slot: held });
  return actions;
}

/** Lets time run with the keeper at rest until `done(state)` holds. */
function waitUntil(director, done, limit = 60 * 60 * 30) {
  for (let tick = 0; tick < limit && !done(director.state); tick += 1) {
    step(director, { actions: keepAlive(director) });
  }
}

const at = (day, phase, progress = 0) => (state) => state.time.day > day ||
  (state.time.day === day && state.time.phase === phase && state.time.phaseProgress >= progress);

/** The opening every scene shares: a campfire by the spawn on day one, fed through each night. */
function settle(director) {
  const { state } = director;
  stock(state, 'cookedFish', 2);
  director.fire = craftAndPlace(director, 'campfire', 40, 28);
  stock(state, 'wood', 4);
  return director;
}

/** Strikes the nearest resource of `kind` within reach, if any (a gather popup for the frame). */
function gatherNear(director, kind) {
  const { state } = director;
  const node = state.resources
    .filter((entry) => entry.kind === kind && entry.remaining > 0)
    .sort((a, b) => Math.hypot(a.x - state.player.x, a.y - state.player.y) - Math.hypot(b.x - state.player.x, b.y - state.player.y))[0];
  if (!node) return;
  walkTo(director, node.x + (state.player.x < node.x ? -40 : 40), node.y + 10, 200);
  step(director, { actions: [{ type: 'interact', x: node.x, y: node.y }] });
}

/** Runs `ticks` steps while recording, so particles and camera settle like live play. */
function record(director, ticks, plan = () => ({})) {
  director.recording = true;
  for (let tick = 0; tick < ticks; tick += 1) step(director, plan(tick));
}

/**
 * Cover: a clear day-three dusk. The first wave reaches a lit, walled camp, and the keeper has just
 * hurled a spear at the nearest lurker, still in the air when the frame is taken.
 */
function coverScene(seed, view) {
  const d = settle(createDirector(seedWithWeather(seed, 3, 'clear'), view));
  waitUntil(d, at(3, 'dusk', 0.45));
  const home = { x: d.state.player.x, y: d.state.player.y };
  craftAndPlace(d, 'hut', -24, -74);
  craftAndPlace(d, 'lantern', -70, -18);
  craftAndPlace(d, 'dryingRack', -30, 58);
  walkTo(d, home.x + 64, home.y, 120);
  // A curved wall on the seaward side: posts close enough to join (72 px), a gate at its middle,
  // every site inside the keeper's reach (82 px).
  for (const [dx, dy] of [[40, -66], [60, -34], [60, 34], [40, 66]]) craftAndPlace(d, 'palisade', dx, dy);
  craftAndPlace(d, 'gate', 64, 0);
  // Stake beds just outside the gate: the trap a lurker must cross to reach the fire.
  for (const [dx, dy] of [[80, -16], [80, 18]]) craftAndPlace(d, 'stakeBed', dx, dy);
  walkTo(d, home.x, home.y, 120);
  stock(d.state, 'spear', 3);
  stock(d.state, 'wood', 5);
  stock(d.state, 'stone', 3);
  stock(d.state, 'berries', 2);
  stock(d.state, 'torch', 1);
  select(d, 'spear');
  waitUntil(d, at(3, 'dusk', WAVE.duskProgress + 0.01));
  snapCamera(d.camera, d.state, view.width, view.height, 70, 0);
  d.pointer = { x: view.width * 0.68, y: view.height * 0.5 };
  record(d, 158, (tick) => ({ actions: tick === 0 ? [{ type: 'torch' }] : keepAlive(d) }));
  const { player, resources } = d.state;
  const driftwood = resources.find((node) => node.kind === 'wood' && node.remaining > 0 &&
    Math.hypot(node.x - player.x, node.y - player.y) <= SURVIVOR.reach);
  record(d, 50);
  // Wait (up to ten seconds) for a lurker to prowl in close to the light before acting.
  const lurkerNear = () => d.state.creatures.some((creature) => creature.kind === 'lurker' &&
    Math.hypot(creature.x - player.x, creature.y - player.y) < 190);
  for (let tick = 0; tick < 600 && !lurkerNear(); tick += 1) step(d, { actions: keepAlive(d) });
  // Gather a log a breath before the throw, so its "+1 Driftwood" still floats in the frame.
  if (driftwood) step(d, { actions: [{ type: 'interact', x: driftwood.x, y: driftwood.y }] });
  record(d, 12);
  // The throw: at the nearest lurker (else any creature) within a spear's flight, caught mid-air.
  const prey = d.state.creatures
    .filter((creature) => Math.hypot(creature.x - player.x, creature.y - player.y) < (creature.kind === 'lurker' ? 330 : 220))
    .sort((a, b) => (b.kind === 'lurker') - (a.kind === 'lurker') ||
      Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
  if (prey) {
    step(d, { actions: [{ type: 'throw', x: prey.x, y: prey.y }] });
    record(d, 6);
    // A tight cover: the camera closes in on the keeper and the prey together, clear of the clock card.
    d.camera.zoom = COVER_ZOOM;
    // Centred on the camp, leaning a third of the way toward the prey.
    d.camera.x = player.x + (prey.x - player.x) * 0.35;
    d.camera.y = player.y + (prey.y - player.y) * 0.35 - 8;
    d.camera.shakeX = 0;
    d.camera.shakeY = 0;
    d.framed = true;
  }
  return d;
}

/** How close the cover's camera sits: tighter than play, so every actor reads at 768 px. */
const COVER_ZOOM = 1.75;

/** The resource of `kind` on a sand tile nearest the keeper: where the tide leaves its driftwood. */
function shoreNode(state, kind) {
  const { player, world } = state;
  return state.resources
    .filter((entry) => entry.kind === kind && entry.remaining > 0 && tileAt(world, entry.x, entry.y) === 'sand')
    .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
}

/** Day: a clear morning on day two, the keeper down on the beach hauling driftwood and spearing fish. */
function dayScene(seed, view) {
  const d = settle(createDirector(seed, view));
  waitUntil(d, at(2, 'day', 0.3));
  stock(d.state, 'spear', 1);
  const drift = shoreNode(d.state, 'wood') ?? shoreNode(d.state, 'reed');
  if (drift) {
    // Walk down to the beach the way a player would, on the landward side of the log.
    const { spawn } = d.state.world;
    const away = Math.hypot(drift.x - spawn.x, drift.y - spawn.y) || 1;
    walkTo(d, drift.x - (drift.x - spawn.x) / away * 34, drift.y - (drift.y - spawn.y) / away * 34, 1800);
    // Then step beside the log, so its "+1" rises next to the keeper rather than over the hat.
    walkTo(d, drift.x - 46, drift.y + 4, 120);
  }
  d.recording = true;
  snapCamera(d.camera, d.state, view.width, view.height);
  const fish = d.state.resources.find((entry) => entry.kind === 'fish' && entry.remaining > 0 &&
    Math.hypot(entry.x - d.state.player.x, entry.y - d.state.player.y) < 80);
  if (fish) {
    step(d, { actions: [{ type: 'interact', x: fish.x, y: fish.y }] });
    record(d, 30);
  }
  if (drift) step(d, { actions: [{ type: 'interact', x: drift.x, y: drift.y }] });
  record(d, 18);
  return d;
}

/** The first seed from `seed` whose `day` dawns with weather `kind`, read from the game's own table. */
function seedWithWeather(seed, day, kind) {
  for (let offset = 0; offset < 500; offset += 1) {
    const candidate = (seed + offset) >>> 0;
    if (weatherKindForDay(candidate, day) === kind) return candidate;
  }
  return seed;
}
const snowySeed = (seed, day) => seedWithWeather(seed, day, 'snow');

/**
 * Snow camp: a snowbound afternoon on day two. The keeper has raised a driftwood hut and set a
 * snare beside the fire, and stands with the craft drawer open, a lantern post ghosted in reach.
 */
function craftScene(seed, view) {
  const d = settle(createDirector(snowySeed(seed, 2), view));
  waitUntil(d, at(2, 'day', 0.45));
  // Walk out to the ruined lighthouse on the rocks and rebuild it (mistglass, stone, driftwood),
  // then make camp in its lee: by dusk its lamp turns and its beam sweeps the snow.
  const tower = d.state.buildings.find((building) => building.kind === 'lighthouse');
  if (tower) {
    const { spawn } = d.state.world;
    const away = Math.hypot(tower.x - spawn.x, tower.y - spawn.y) || 1;
    walkTo(d, tower.x - (tower.x - spawn.x) / away * 70, tower.y - (tower.y - spawn.y) / away * 70, 1500);
    stock(d.state, 'mistglass', 2);
    stock(d.state, 'stone', 4);
    stock(d.state, 'wood', 6);
    for (let press = 0; press < 4 && !tower.repaired; press += 1) step(d, { actions: [{ type: 'repairLighthouse' }] });
  }
  craftAndPlace(d, 'hut', -58, -50);
  craftAndPlace(d, 'chest', 0, -22);
  craftAndPlace(d, 'snare', 66, 30);
  stock(d.state, 'wood', 6);
  stock(d.state, 'stone', 4);
  stock(d.state, 'reed', 2);
  stock(d.state, 'mistglass', 1);
  step(d, { actions: [{ type: 'craft', recipe: 'lantern' }] });
  select(d, 'lanternKit');
  waitUntil(d, at(2, 'dusk', 0.15));
  record(d, 30);
  d.controls.craftOpen = true;
  // The whole recipe book is open, every page at once, to show the full range the island allows.
  // The cursor rests on the first open patch of ground within reach, as a player's would.
  for (let turn = 0; turn < 16; turn += 1) {
    const angle = Math.PI * 0.2 + turn * 0.4;
    const site = { x: d.state.player.x + Math.cos(angle) * 62, y: d.state.player.y + Math.sin(angle) * 62 };
    d.controls.preview = buildPreview(d.state, 'lanternKit', site);
    if (d.controls.preview.valid) break;
  }
  return d;
}

/** The first seed from `seed` whose `day` dawns with rain, read from the same draw the weather uses. */
function rainySeed(seed, day) {
  for (let offset = 0; offset < 500; offset += 1) {
    const candidate = (seed + offset) >>> 0;
    if (createRng(candidate, `weather:${day}`)() < WEATHER.rainChance) return candidate;
  }
  return seed;
}

/** Storm: a rain-lashed second night; the keeper steps to the light's edge and spears a lurker. */
function stormScene(seed, view) {
  const d = settle(createDirector(rainySeed(seed, 2), view));
  stock(d.state, 'spear', 1);
  select(d, 'spear');
  waitUntil(d, at(2, 'night', 0.12));
  d.recording = true;
  snapCamera(d.camera, d.state, view.width, view.height);
  const target = () => d.state.creatures
    .slice()
    .sort((a, b) => (b.kind === 'lurker') - (a.kind === 'lurker') ||
      Math.hypot(a.x - d.state.player.x, a.y - d.state.player.y) - Math.hypot(b.x - d.state.player.x, b.y - d.state.player.y))[0];
  for (let tick = 0; tick < 360; tick += 1) {
    const prey = target();
    if (!prey) break;
    const distance = Math.hypot(prey.x - d.state.player.x, prey.y - d.state.player.y);
    if (distance <= COMBAT.strikes.spear.reach + CREATURES[prey.kind].radius - 4) {
      const events = step(d, { actions: [{ type: 'interact', x: prey.x, y: prey.y }] });
      if (events.some((event) => event.type === 'hit')) {
        record(d, 6);
        return d;
      }
    } else {
      const dx = prey.x - d.state.player.x;
      const dy = prey.y - d.state.player.y;
      step(d, { moveX: dx / distance, moveY: dy / distance, actions: keepAlive(d) });
    }
  }
  record(d, 10);
  return d;
}

/**
 * Ranch: a clear day-two morning. The keeper stalks a tusk boar until it lowers its head to
 * charge, drops a snare in its path, and while it thrashes in the rope raises a driftwood pen
 * beside it and walks it in. The frame lands just after the capture.
 */
function ranchScene(seed, view) {
  const d = settle(createDirector(seed, view));
  waitUntil(d, at(2, 'day', 0.02));
  stock(d.state, 'spear', 1);
  const { state } = d;
  const nearestBoar = () => state.animals
    .filter((animal) => animal.kind === 'boar')
    .sort((a, b) => Math.hypot(a.x - state.player.x, a.y - state.player.y) - Math.hypot(b.x - state.player.x, b.y - state.player.y))[0];

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const boar = nearestBoar();
    if (!boar) break;
    for (const [item, count] of Object.entries(RECIPES.snare.cost)) stock(state, item, count);
    step(d, { actions: [{ type: 'craft', recipe: 'snare' }] });
    // Close in until the boar winds up, then set the snare between the two of them.
    for (let tick = 0; tick < 900 && boar.aiState !== 'windup'; tick += 1) {
      const dx = boar.x - state.player.x;
      const dy = boar.y - state.player.y;
      const length = Math.hypot(dx, dy) || 1;
      step(d, { moveX: dx / length, moveY: dy / length, actions: keepAlive(d) });
    }
    if (boar.aiState !== 'windup') continue;
    const toward = Math.atan2(boar.y - state.player.y, boar.x - state.player.x);
    step(d, { actions: [{ type: 'build', item: 'snareKit', x: state.player.x + Math.cos(toward) * 30, y: state.player.y + Math.sin(toward) * 30 }] });
    for (let tick = 0; tick < 60 && !(boar.snaredFor > 0); tick += 1) step(d);
    if (!(boar.snaredFor > 0)) continue;

    const side = toward + Math.PI / 2;
    craftAndPlace(d, 'pen', Math.cos(side) * 62, Math.sin(side) * 62);
    d.recording = true;
    snapCamera(d.camera, d.state, view.width, view.height);
    const events = step(d, { actions: [{ type: 'interact', x: boar.x, y: boar.y }] });
    if (events.some((event) => event.type === 'capture')) break;
  }
  const pen = state.buildings.find((building) => building.kind === 'pen');
  if (pen) {
    // Mid-morning: the penned boar has yielded meat; the keeper collects it, then baits a snare
    // beside the pen with a lure (raw fish bound to raw meat) for the next catch.
    d.recording = false;
    walkTo(d, pen.x + 46, pen.y + 26, 300);
    stock(state, 'fish', 1);
    stock(state, 'meat', 1);
    step(d, { actions: [{ type: 'craft', recipe: 'lure' }] });
    const trap = craftAndPlace(d, 'snare', 58, 18) ?? state.buildings.find((building) => building.kind === 'snare' && building.armed);
    select(d, 'lure');
    if (trap) step(d, { actions: [{ type: 'bait', x: trap.x, y: trap.y }] });
    for (let tick = 0; tick < 60 * 50 && !(pen.products?.meat > 0); tick += 1) step(d, { actions: keepAlive(d) });
    // The frame: the keeper takes the pen's meat beside the baited snare, centred on the pen.
    d.recording = true;
    step(d, { actions: [{ type: 'interact', x: pen.x, y: pen.y }] });
    record(d, 16);
    d.camera.zoom = COVER_ZOOM;
    d.camera.x = (pen.x + state.player.x) / 2;
    d.camera.y = (pen.y + state.player.y) / 2;
    d.framed = true;
    return d;
  }
  record(d, 24);
  return d;
}

/**
 * Boss: the fifth night, when the Wickeater climbs out of the fog with its escort. The keeper has
 * ringed the fire with stake beds and palisades and stands at the edge of the light, spear raised.
 */
function bossScene(seed, view) {
  const d = settle(createDirector(seedWithWeather(seed, 5, 'rain'), view));
  waitUntil(d, at(5, 'dusk', 0.2));
  const { state } = d;
  craftAndPlace(d, 'hut', -24, -74);
  for (const [dx, dy] of [[52, -34], [60, 8], [46, 46]]) craftAndPlace(d, 'stakeBed', dx, dy);
  for (const [dx, dy] of [[-54, 28], [-58, -18]]) craftAndPlace(d, 'palisade', dx, dy);
  // Four nights of fallen fog creatures leave enough mistglass for a glass spear.
  stock(state, 'mistglass', 2);
  stock(state, 'wood', 8);
  step(d, { actions: [{ type: 'craft', recipe: 'glassSpear' }] });
  select(d, 'glassSpear');
  waitUntil(d, (s) => s.creatures.some((creature) => creature.kind === 'wickeater'));
  const boss = () => state.creatures.find((creature) => creature.kind === 'wickeater');
  d.recording = true;
  snapCamera(d.camera, state, view.width, view.height);
  // Let the wave close in on the light, the camera leaning toward the boss as it would in play.
  for (let tick = 0; tick < 300 && boss(); tick += 1) {
    const target = boss();
    const at = { x: view.width / 2 + Math.sign(target.x - state.player.x) * 300, y: view.height / 2 + Math.sign(target.y - state.player.y) * 140 };
    d.pointer = at;
    step(d, { actions: keepAlive(d) });
    if (Math.hypot(target.x - state.player.x, target.y - state.player.y) < 190) break;
  }
  const target = boss();
  if (target) {
    step(d, { actions: [{ type: 'strike', x: target.x, y: target.y }] });
    // Frame the keeper and the boss together: the camera leans halfway toward it.
    const dx = target.x - state.player.x;
    const dy = target.y - state.player.y;
    snapCamera(d.camera, state, view.width, view.height, dx * 0.45, dy * 0.45);
    d.recording = false;
    d.framed = true;
    for (let tick = 0; tick < 8; tick += 1) {
      step(d);
      ingestEvents(d.fx, state, null);
      updateParticles(d.fx, state, STEP);
    }
    return d;
  }
  record(d, 8);
  return d;
}

/**
 * Finale: the fifth night fought to its end. The keeper meets the Wickeater with a glass spear,
 * throwing while it closes and dashing in to pierce whenever the dash is ready; the frame lands a
 * moment after the killing blow, while the boss is still coming apart into embers.
 */
function finaleScene(seed, view) {
  const d = settle(createDirector(seedWithWeather(seed, 5, 'rain'), view));
  const { state } = d;
  waitUntil(d, at(5, 'dusk', 0.2));
  craftAndPlace(d, 'hut', -24, -74);
  stock(state, 'mistglass', 6);
  stock(state, 'wood', 8);
  for (let made = 0; made < 3; made += 1) step(d, { actions: [{ type: 'craft', recipe: 'glassSpear' }] });
  stock(state, 'cookedFish', 4);
  select(d, 'glassSpear');
  waitUntil(d, (s) => s.creatures.some((creature) => creature.kind === 'wickeater'));
  d.recording = true;
  snapCamera(d.camera, state, view.width, view.height);
  const boss = () => state.creatures.find((creature) => creature.kind === 'wickeater');
  let killed = false;
  for (let tick = 0; tick < 60 * 90 && !killed && state.status === 'playing'; tick += 1) {
    const target = boss();
    if (!target) break;
    const dx = target.x - state.player.x;
    const dy = target.y - state.player.y;
    const distance = Math.hypot(dx, dy) || 1;
    const toward = { moveX: dx / distance, moveY: dy / distance };
    const { player } = state;
    const actions = [];
    if (player.health < 55) actions.push(...keepAlive(d), { type: 'select', slot: slotOf(state, 'cookedFish') }, { type: 'eat' });
    if (slotOf(state, 'glassSpear') >= 0 && state.inventory.selected !== slotOf(state, 'glassSpear')) actions.push({ type: 'select', slot: slotOf(state, 'glassSpear') });
    let input = { actions };
    if (player.dashCooldown <= 0 && distance < 120 && player.attackCooldown <= 0.1) {
      input = { ...toward, actions: [...actions, { type: 'dash' }] };
    } else if ((player.dashTimer > 0 || player.pierceWindow > 0) && player.attackCooldown <= 0) {
      input = { actions: [...actions, { type: 'strike', x: target.x, y: target.y }] };
    } else if (player.attackCooldown <= 0 && distance < 70) {
      input = { actions: [...actions, { type: 'strike', x: target.x, y: target.y }] };
    } else if (distance > 130) {
      input = { ...toward, actions };
    }
    const events = step(d, input);
    killed = events.some((event) => event.type === 'kill' && event.kind === 'wickeater');
  }
  // Hold a moment after the blow so the dissolve and the pierce flash share the frame.
  record(d, 3);
  const dx = (d.state.creatures.find((creature) => creature.kind === 'wickeater')?.x ?? state.player.x) - state.player.x;
  snapCamera(d.camera, state, view.width, view.height, dx * 0.3, 0);
  d.framed = true;
  d.recording = false;
  return d;
}

const SCENES = { cover: coverScene, day: dayScene, craft: craftScene, storm: stormScene, ranch: ranchScene, boss: bossScene, finale: finaleScene };

/** Plays scene `name` with `seed` and draws its last frame onto `ctx` at the logical `view` size. */
export function renderShot(ctx, view, name, seed) {
  const scene = SCENES[name] ?? SCENES.cover;
  const director = scene(seed, view);
  if (!director.recording && !director.framed) snapCamera(director.camera, director.state, view.width, view.height);
  const cache = createSceneCache(director.state);
  drawScene(ctx, view, director.state, director.camera, cache, director.fx, director.controls);
  return director;
}

