import { DEFAULT_SEED, FEATURES, SURVIVOR, WAVE } from './config.js';
import { normalizeSeed } from './rng.js';
import { generateTerrain } from './world/terrain.js';
import { dropInventoryStack, gatherResource, generateResources, regrowResources } from './world/resources.js';
import { advanceTime, createFog, createTime } from './world/daynight.js';
import { createWeather, updateSnowCover, updateWeather } from './world/weather.js';
import { createPlayer, startDash, updatePlayer } from './entities/player.js';
import { disperseCreatures, spawnNightCreatures, updateCreatures } from './entities/creatures.js';
import { replenishWildlife, updateAnimals } from './entities/animals.js';
import { attackDirection } from './systems/combat.js';
import { createInventory, selectedItem, selectSlot, updateSpoilage } from './systems/inventory.js';
import { craft } from './systems/crafting.js';
import { burnFuel, placeBuilding, updateLights, useBuilding } from './systems/building.js';
import { eat, lightTorch, updateSurvival } from './systems/survival.js';
import { placeBait, expireBait } from './systems/bait.js';
import { captureAnimal, updatePens } from './systems/pen.js';
import { toggleAutoFuel, transferChest } from './systems/storage.js';
import { triggerStakeBeds } from './systems/stakeBed.js';
import { throwSpear, updateProjectiles } from './systems/projectiles.js';
import { addLighthouse, lighthouseSite, repairLighthouse } from './systems/lighthouse.js';

export function createState(seed = DEFAULT_SEED) {
  seed = normalizeSeed(seed);
  const world = generateTerrain(seed);
  const site = FEATURES.lighthouse ? lighthouseSite(world, seed) : null;
  const resources = generateResources(world, seed, site);
  const state = {
    seed, status: 'playing', deathCause: null, nextId: resources.length + 1,
    time: createTime(), fog: createFog(), weather: createWeather(), world, resources,
    player: createPlayer(world.spawn), inventory: createInventory(),
    buildings: [], walls: [], creatures: [], animals: [], baits: [], lights: [], projectiles: [], events: [],
  };
  replenishWildlife(state);
  addLighthouse(state, site);
  return state;
}

export function stepSimulation(state, { moveX = 0, moveY = 0, actions = [] } = {}) {
  state.events.length = 0;
  if (state.status !== 'playing') return state.events;

  updatePlayer(state, moveX, moveY);
  for (const action of actions) {
    const reason = applyAction(state, action);
    if (reason) state.events.push({ type: 'actionFailed', action: action.type, reason });
  }
  updateSurvival(state);
  if (state.status !== 'playing') return state.events;

  const changed = advanceTime(state);
  if (changed && state.time.phase === 'day') {
    updateWeather(state);
    replenishWildlife(state);
  }
  updateSnowCover(state.weather);
  updateSpoilage(state);
  expireBait(state);
  regrowResources(state);
  burnFuel(state);
  updateLights(state);
  if (state.time.waveDay !== state.time.day &&
      (state.time.phase === 'night' || (state.time.phase === 'dusk' && state.time.phaseProgress >= WAVE.duskProgress))) spawnNightCreatures(state);
  if (changed && state.time.phase === 'dawn') disperseCreatures(state);
  updateProjectiles(state);
  if (state.creatures.length) {
    triggerStakeBeds(state);
    updateCreatures(state);
  }
  if (state.status === 'playing') {
    updatePens(state);
    updateAnimals(state);
  }
  return state.events;
}

function applyAction(state, action) {
  switch (action.type) {
    case 'select': return selectSlot(state.inventory, action.slot) ? null : 'invalidSlot';
    case 'interact': return interact(state, action.x, action.y);
    case 'attack':
    case 'strike': return attackDirection(state, action.x, action.y);
    case 'dash': return startDash(state);
    case 'throw': return throwSpear(state, action.x, action.y);
    case 'capture': return captureAnimal(state, action.targetId, action.penId);
    case 'drop': return dropInventoryStack(state, action.slot);
    case 'transfer': return transferChest(state, action);
    case 'toggleAutoFuel': return toggleAutoFuel(state, action.id);
    case 'repairLighthouse': return repairLighthouse(state);
    case 'craft': return craft(state, action.recipe);
    case 'build': return placeBuilding(state, action.item ?? selectedItem(state.inventory), action.x, action.y);
    case 'eat': return eat(state);
    case 'torch': return lightTorch(state);
    case 'bait': return placeBait(state, action.x, action.y);
    default: return 'unknownAction';
  }
}

function interact(state, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 'invalidTarget';
  const creature = nearestTarget(state.creatures, x, y);
  if (creature) return attackDirection(state, x, y);
  const animal = nearestTarget(state.animals, x, y);
  if (animal) return animal.snaredFor > 0 ? captureAnimal(state, animal.id) : attackDirection(state, x, y);
  const resource = nearestTarget(state.resources, x, y);
  const building = nearestTarget(state.buildings, x, y);
  const target = resource && (!building || targetDistance(resource, x, y) < targetDistance(building, x, y)) ? resource : building;
  if (!target) return 'noTarget';
  if (targetDistance(target, state.player.x, state.player.y) > SURVIVOR.reach) return 'outOfReach';
  return target === resource ? gatherResource(state, resource) : useBuilding(state, building);
}

function nearestTarget(entries, x, y) {
  let target = null;
  let closest = Infinity;
  for (const entry of entries) {
    if (entry.remaining === 0) continue;
    const distance = targetDistance(entry, x, y);
    if (distance >= closest || distance > Math.max(SURVIVOR.targetRadius, entry.radius ?? 0)) continue;
    target = entry;
    closest = distance;
  }
  return target;
}

function targetDistance(entry, x, y) {
  return Math.hypot(entry.x - x, entry.y - y);
}
