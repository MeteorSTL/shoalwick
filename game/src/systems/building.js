import { BUILDINGS, ITEMS, STEP, SURVIVOR, VISUAL_TIMING, WEATHER } from '../config.js';
import { countItem, createInventory, exchangeItems, removeItem, selectedItem } from './inventory.js';
import { isWalkable } from '../world/terrain.js';
import { dropItem } from '../world/resources.js';
import { gatherPenProduct } from './pen.js';

export function canPlaceBuilding(state, item, x, y) {
  return placementFailure(state, item, x, y) === null;
}

function placementFailure(state, item, x, y) {
  const building = Object.hasOwn(ITEMS, item) && ITEMS[item].building;
  if (!building || countItem(state.inventory, item) === 0) return 'needKit';
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 'invalidTarget';
  if (Math.hypot(x - state.player.x, y - state.player.y) > SURVIVOR.reach) return 'outOfReach';
  const { radius } = BUILDINGS[building];
  if (!isWalkable(state.world, x, y, radius)) return 'needsLand';
  if (overlaps(state.player, x, y, radius) ||
      state.buildings.some((entry) => overlaps(entry, x, y, radius)) ||
      state.creatures.some((entry) => overlaps(entry, x, y, radius)) ||
      state.animals.some((entry) => overlaps(entry, x, y, radius)) ||
      state.resources.some((entry) => Math.hypot(entry.x - x, entry.y - y) < radius + 9)) return 'siteOccupied';
  return null;
}

export function overlaps(entity, x, y, radius) {
  return Math.hypot(entity.x - x, entity.y - y) < entity.radius + radius;
}

export function placeBuilding(state, item, x, y) {
  const failure = placementFailure(state, item, x, y);
  if (failure) return failure;
  const kind = ITEMS[item].building;
  const { radius, health, fuel = 0, maxFuel = 0 } = BUILDINGS[kind];
  removeItem(state.inventory, item);
  const building = { id: state.nextId++, kind, x, y, radius, health, maxHealth: health, fuel, maxFuel, hitTimer: 0, cookingTimer: 0 };
  if (kind === 'snare') building.armed = true;
  if (kind === 'chest') building.storage = createInventory(BUILDINGS.chest.slots, state.time.elapsed);
  if (kind === 'pen') {
    building.animals = [];
    building.products = { egg: 0, meat: 0, wool: 0 };
  }
  state.buildings.push(building);
  state.events.push({ type: 'build', kind, x, y });
  return null;
}

export function useBuilding(state, building) {
  const { inventory } = state;
  const item = selectedItem(inventory);
  const { kind, x, y } = building;
  const config = BUILDINGS[kind];
  if (kind === 'chest') {
    state.events.push({ type: 'chestOpen', id: building.id, x, y });
    return null;
  }
  if (kind === 'pen') return gatherPenProduct(state, building);
  if (kind === 'snare') {
    if (building.armed) return 'snareArmed';
    if ([...state.creatures, ...state.animals].some((target) => overlaps(building, target.x, target.y, target.radius))) return 'snareBusy';
    building.armed = true;
    state.events.push({ type: 'rearm', id: building.id, x, y });
    return null;
  }
  if (kind === 'dryingRack') {
    if (item !== 'fish') return 'selectFish';
    return prepareFood(state, building, item, 'driedFish');
  }
  if (!config.light) return 'noAction';
  if (item === 'fish' || item === 'meat') {
    if (building.fuel <= 0) return 'fireOut';
    return prepareFood(state, building, item, item === 'fish' ? 'cookedFish' : 'cookedMeat');
  }
  if (item !== 'wood') return 'selectFuel';
  if (building.fuel >= building.maxFuel) return 'fireFull';
  removeItem(inventory, 'wood');
  building.fuel = Math.min(building.maxFuel, building.fuel + config.woodFuel);
  state.events.push({ type: 'fuel', x, y });
  return null;
}

function prepareFood(state, building, ingredient, item) {
  const failure = exchangeItems(state.inventory, { [ingredient]: 1 }, item);
  if (failure) return failure;
  building.cookingTimer = VISUAL_TIMING.cook;
  const { x, y } = building;
  state.events.push({ type: 'cook', item, x, y });
  return null;
}

export function burnFuel(state) {
  const burnRate = state.weather.kind === 'rain' ? WEATHER.rainBurnRate : 1;
  for (const building of state.buildings) {
    building.fuel = Math.max(0, building.fuel - STEP * burnRate);
    if (building.hitTimer > 0) building.hitTimer = Math.max(0, building.hitTimer - STEP);
    if (building.cookingTimer > 0) building.cookingTimer = Math.max(0, building.cookingTimer - STEP);
  }
  state.player.torchFuel = Math.max(0, state.player.torchFuel - STEP * burnRate);
}

export function updateLights(state) {
  state.lights.length = 0;
  for (const { id, kind, x, y, fuel } of state.buildings) {
    if (fuel > 0) state.lights.push({ id, kind, x, y, radius: BUILDINGS[kind].light });
  }
  if (state.player.torchFuel > 0) {
    const { x, y } = state.player;
    state.lights.push({ id: 0, kind: 'torch', x, y, radius: SURVIVOR.torchRadius });
  }
}

export function damageBuilding(state, building, amount) {
  building.health = Math.max(0, building.health - amount);
  building.hitTimer = VISUAL_TIMING.hit;
  if (building.health > 0) return;
  state.buildings.splice(state.buildings.indexOf(building), 1);
  if (state.player.shelterId === building.id) state.player.shelterId = null;
  building.storage?.slots.forEach((slot, index) => {
    if (!slot) return;
    const angle = index * 2.4;
    dropItem(state, slot.item, slot.count, building.x + Math.cos(angle) * 12,
      building.y + Math.sin(angle) * 12, slot.expiresAt);
  });
  state.events.push({ type: 'break', kind: building.kind, x: building.x, y: building.y });
}

export function updateSnared(state, target) {
  if (target.snaredFor > 0) {
    target.snaredFor = Math.max(0, target.snaredFor - STEP);
    if (target.snaredFor > 0) return true;
  }
  const trap = state.buildings.find((entry) => entry.armed && overlaps(entry, target.x, target.y, target.radius));
  if (!trap) return false;
  trap.armed = false;
  target.snaredFor = BUILDINGS.snare.holdSeconds;
  state.events.push({ type: 'snare', id: trap.id, targetId: target.id, kind: target.kind, x: trap.x, y: trap.y });
  return true;
}
