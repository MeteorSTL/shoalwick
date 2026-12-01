import { BUILDINGS, FEATURES, ITEMS, LIGHTHOUSE, STEP, SURVIVOR, VISUAL_TIMING, WEATHER } from '../config.js';
import { countItem, createInventory, exchangeItems, removeItem, selectedItem } from './inventory.js';
import { isWalkable } from '../world/terrain.js';
import { gatherPenProduct } from './pen.js';
import { attachChest, chestHutAt, nearbyStorageHut, spillStorage, storageOwner } from './storage.js';
import { addWallLinks, wallOverlaps } from './walls.js';

export function canPlaceBuilding(state, item, x, y) {
  return placementFailure(state, item, x, y) === null;
}

function placementFailure(state, item, x, y) {
  const building = Object.hasOwn(ITEMS, item) && ITEMS[item].building;
  if (!building || (building === 'gate' && !FEATURES.connectedWalls) || countItem(state.inventory, item) === 0) return 'needKit';
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 'invalidTarget';
  if (Math.hypot(x - state.player.x, y - state.player.y) > SURVIVOR.reach) return 'outOfReach';
  if (building === 'chest' && !chestHutAt(state, x, y)) return 'needNearbyHut';
  const { radius } = BUILDINGS[building];
  if (!isWalkable(state.world, x, y, radius)) return 'needsLand';
  if (overlaps(state.player, x, y, radius) ||
      state.buildings.some((entry) => {
        const gateBesidePost = (building === 'gate' && entry.kind === 'palisade') ||
          (building === 'palisade' && entry.kind === 'gate');
        const clearance = gateBesidePost ? BUILDINGS.palisade.radius + SURVIVOR.radius + 2 : entry.radius + radius;
        return Math.hypot(entry.x - x, entry.y - y) < clearance;
      }) ||
      (building !== 'gate' && state.walls.some((wall) => wallOverlaps(wall, x, y, radius))) ||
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
  if (kind === 'stakeBed') building.readyAt = state.time.elapsed;
  if (kind === 'hut') {
    building.storage = createInventory(BUILDINGS.hut.slots, state.time.elapsed);
    building.autoFuel = false;
  }
  if (kind === 'chest') attachChest(chestHutAt(state, x, y), building);
  if (kind === 'pen') {
    building.animals = [];
    building.products = { egg: 0, meat: 0 };
  }
  state.buildings.push(building);
  addWallLinks(state, building);
  state.events.push({ type: 'build', kind, x, y });
  return null;
}

export function useBuilding(state, building) {
  const { inventory } = state;
  const item = selectedItem(inventory);
  const { kind, x, y } = building;
  const config = BUILDINGS[kind];
  if (kind === 'hut' || kind === 'chest') {
    const hut = storageOwner(state, building);
    if (!hut) return 'chestOutOfReach';
    state.events.push({ type: 'chestOpen', id: hut.id, x, y });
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
  stokeBuilding(state, building, inventory);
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

function stokeBuilding(state, building, inventory, hutId) {
  if (!removeItem(inventory, 'wood')) return;
  const { kind, x, y } = building;
  building.fuel = Math.min(building.maxFuel, building.fuel + BUILDINGS[kind].woodFuel);
  const event = { type: 'fuel', x, y };
  if (hutId !== undefined) Object.assign(event, { automatic: true, hutId });
  state.events.push(event);
}

export function burnFuel(state) {
  const burnRate = state.weather.kind === 'rain' ? WEATHER.rainBurnRate : 1;
  for (const building of state.buildings) {
    building.fuel = Math.max(0, building.fuel - STEP * burnRate);
    if (BUILDINGS[building.kind].light && building.fuel <= 8) {
      const hut = nearbyStorageHut(state, building, (entry) => entry.autoFuel && countItem(entry.storage, 'wood') > 0);
      if (hut) stokeBuilding(state, building, hut.storage, hut.id);
    }
    if (building.hitTimer > 0) building.hitTimer = Math.max(0, building.hitTimer - STEP);
    if (building.cookingTimer > 0) building.cookingTimer = Math.max(0, building.cookingTimer - STEP);
  }
  for (const wall of state.walls) wall.hitTimer = Math.max(0, wall.hitTimer - STEP);
  state.player.torchFuel = Math.max(0, state.player.torchFuel - STEP * burnRate);
}

export function updateLights(state) {
  state.lights.length = 0;
  for (const building of state.buildings) {
    const { id, kind, x, y, fuel } = building;
    if (kind === 'lighthouse') {
      building.active = building.repaired && (state.time.phase === 'dusk' || state.time.phase === 'night');
      if (building.active) state.lights.push({ id, kind, x, y, radius: LIGHTHOUSE.radius });
    } else if (fuel > 0) {
      state.lights.push({ id, kind, x, y, radius: BUILDINGS[kind].light });
    }
  }
  if (state.player.torchFuel > 0) {
    const { x, y } = state.player;
    state.lights.push({ id: 0, kind: 'torch', x, y, radius: SURVIVOR.torchRadius });
  }
}

export function damageBuilding(state, building, amount) {
  building.health = Math.max(0, building.health - amount);
  building.hitTimer = VISUAL_TIMING.hit;
  const list = building.kind === 'wall' ? state.walls : state.buildings;
  const index = list.indexOf(building);
  if (building.health > 0 || index < 0) return;
  if (building.kind === 'hut') {
    for (const chest of state.buildings.filter((entry) => entry.hutId === building.id)) {
      damageBuilding(state, chest, chest.health);
    }
  }
  spillStorage(state, building);
  list.splice(list.indexOf(building), 1);
  if (building.kind === 'gate' || building.kind === 'palisade') {
    state.walls = state.walls.filter(({ aId, bId }) => aId !== building.id && bId !== building.id);
  }
  if (state.player.shelterId === building.id) state.player.shelterId = null;
  state.events.push({ type: 'break', kind: building.kind, x: building.x, y: building.y });
}
