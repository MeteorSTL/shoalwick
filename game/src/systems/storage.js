import { BUILDINGS, SURVIVOR } from '../config.js';
import { dropItem } from '../world/resources.js';
import { transferStack } from './inventory.js';

export function chestHutAt(state, x, y) {
  let owner = null;
  let nearest = BUILDINGS.chest.attachmentReach;
  for (const hut of state.buildings) {
    if (hut.kind !== 'hut') continue;
    const distance = Math.hypot(x - hut.x, y - hut.y);
    if (distance < hut.radius + BUILDINGS.chest.radius || distance > nearest) continue;
    owner = hut;
    nearest = distance;
  }
  return owner;
}

export function nearbyStorageHut(state, { x, y }, condition) {
  let owner = null;
  let nearest = BUILDINGS.hut.storageRadius;
  for (const hut of state.buildings) {
    if (hut.kind !== 'hut' || !hut.storage) continue;
    const distance = Math.hypot(x - hut.x, y - hut.y);
    if (distance > nearest || (condition && !condition(hut))) continue;
    owner = hut;
    nearest = distance;
  }
  return owner;
}

export function toggleAutoFuel(state, id) {
  const hut = reachableChest(state, id);
  if (!hut) return 'chestOutOfReach';
  hut.autoFuel = !hut.autoFuel;
  state.events.push({ type: 'autoFuel', id: hut.id, enabled: hut.autoFuel });
  return null;
}

export function attachChest(hut, chest) {
  chest.hutId = hut.id;
  hut.storage.slots.push(...Array(BUILDINGS.chest.slots).fill(null));
}

function attachedChests(state, hut) {
  return state.buildings.filter((building) => building.kind === 'chest' && building.hutId === hut.id);
}

export function storageOwner(state, entrance) {
  if (entrance?.kind === 'hut') return entrance;
  if (entrance?.kind !== 'chest') return null;
  return state.buildings.find((building) => building.kind === 'hut' && building.id === entrance.hutId) ?? null;
}

export function reachableChest(state, id) {
  const hut = storageOwner(state, state.buildings.find((building) => building.id === id));
  if (!hut) return null;
  const { x, y } = state.player;
  const nearKeeper = (entrance) => Math.hypot(x - entrance.x, y - entrance.y) <= SURVIVOR.reach;
  return nearKeeper(hut) || attachedChests(state, hut).some(nearKeeper) ? hut : null;
}

export function transferChest(state, { id, direction, slot, count = 1 }) {
  const hut = reachableChest(state, id);
  if (!hut) return 'chestOutOfReach';
  if (direction !== 'deposit' && direction !== 'withdraw') return 'invalidTransfer';
  const [source, target] = direction === 'deposit'
    ? [state.inventory, hut.storage]
    : [hut.storage, state.inventory];
  const item = source.slots[slot]?.item;
  const failure = transferStack(source, target, slot, count);
  if (failure) return failure;
  state.events.push({ type: 'transfer', id: hut.id, direction, item, count, x: hut.x, y: hut.y });
  return null;
}

export function spillStorage(state, building) {
  const hut = storageOwner(state, building);
  if (!hut) return;
  const { slots } = hut.storage;
  // Expansion slots follow the surviving chests in build order.
  const index = building === hut ? 0 : BUILDINGS.hut.slots + attachedChests(state, hut).indexOf(building) * BUILDINGS.chest.slots;
  const count = building === hut ? slots.length : BUILDINGS.chest.slots;
  slots.splice(index, count).forEach((slot, offset) => {
    if (!slot) return;
    const angle = offset * 2.4;
    dropItem(state, slot.item, slot.count, building.x + Math.cos(angle) * 12,
      building.y + Math.sin(angle) * 12, slot.expiresAt);
  });
}
