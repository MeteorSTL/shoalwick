import { INVENTORY_SLOTS, ITEMS } from '../config.js';

export function createInventory(size = INVENTORY_SLOTS, elapsed = 0) {
  return { slots: Array(size).fill(null), selected: 0, elapsed };
}

export function selectSlot(inventory, index) {
  if (!Number.isInteger(index) || index < 0 || index >= inventory.slots.length) return false;
  inventory.selected = index;
  return true;
}

export function selectedItem(inventory) {
  return inventory.slots[inventory.selected]?.item ?? null;
}

export function takeStack(inventory, slot) {
  if (!Number.isInteger(slot) || !inventory.slots[slot]) return null;
  const stack = inventory.slots[slot];
  inventory.slots[slot] = null;
  return stack;
}

export function countItem(inventory, item) {
  return inventory.slots.reduce((count, slot) => count + (slot?.item === item ? slot.count : 0), 0);
}

export function addItem(inventory, item, count = 1, expiresAt) {
  if (!Object.hasOwn(ITEMS, item) || !Number.isInteger(count) || count < 1) return false;
  const { stack: limit, spoilAfter } = ITEMS[item];
  const expiration = spoilAfter && (inventory.elapsed ?? 0) + spoilAfter;
  const capacity = inventory.slots.reduce((free, slot) => {
    if (!slot) return free + limit;
    return free + (slot.item === item ? limit - slot.count : 0);
  }, 0);
  if (capacity < count) return false;

  let inserted = 0;
  const place = (slot) => {
    const added = Math.min(count - inserted, limit - slot.count);
    if (added > 0 && expiration) {
      const saved = slot.expiresAt ?? Array(slot.count).fill(expiration);
      const incoming = expiresAt?.slice(inserted, inserted + added) ?? Array(added).fill(expiration);
      slot.expiresAt = [...saved, ...incoming].sort((a, b) => a - b);
    }
    slot.count += added;
    inserted += added;
  };
  for (const slot of inventory.slots) {
    if (slot?.item === item) place(slot);
  }
  for (let index = 0; inserted < count; index += 1) {
    if (inventory.slots[index]) continue;
    const slot = { item, count: 0 };
    place(slot);
    inventory.slots[index] = slot;
  }
  return true;
}

export function removeItem(inventory, item, count = 1) {
  if (!Object.hasOwn(ITEMS, item) || !Number.isInteger(count) || count < 1 || countItem(inventory, item) < count) return false;
  // Consume the selected stack first so using a hotbar item updates that slot.
  for (let offset = 0; count > 0; offset += 1) {
    const index = (inventory.selected + offset) % inventory.slots.length;
    const slot = inventory.slots[index];
    if (slot?.item !== item) continue;
    const removed = Math.min(count, slot.count);
    removeFromSlot(inventory, index, removed);
    count -= removed;
  }
  return true;
}

function removeFromSlot(inventory, index, count) {
  const slot = inventory.slots[index];
  slot.count -= count;
  if (slot.expiresAt) slot.expiresAt = slot.expiresAt.slice(count);
  if (!slot.count) inventory.slots[index] = null;
}

export function transferStack(source, destination, index, count) {
  if (!Number.isInteger(index) || !source.slots[index]) return 'invalidSlot';
  const slot = source.slots[index];
  if (!Number.isInteger(count) || count < 1 || count > slot.count) return 'invalidCount';
  if (!addItem(destination, slot.item, count, slot.expiresAt)) return 'inventoryFull';
  removeFromSlot(source, index, count);
  return null;
}

export function spoilInventory(inventory, elapsed) {
  inventory.elapsed = elapsed;
  let spoiled = 0;
  for (let index = 0; index < inventory.slots.length; index += 1) {
    const slot = inventory.slots[index];
    const shelfLife = ITEMS[slot?.item]?.spoilAfter;
    if (!shelfLife) continue;
    slot.expiresAt ??= Array(slot.count).fill(inventory.elapsed + shelfLife);
    let expired = 0;
    while (slot.expiresAt[expired] <= inventory.elapsed) expired += 1;
    if (expired === 0) continue;
    removeFromSlot(inventory, index, expired);
    spoiled += expired;
  }
  return spoiled;
}

export function updateSpoilage(state) {
  const { inventory, buildings, time } = state;
  const spoiled = spoilInventory(inventory, time.elapsed);
  if (spoiled) state.events.push({ type: 'spoil', item: 'fish', count: spoiled });
  for (const { storage } of buildings) {
    if (storage) spoilInventory(storage, time.elapsed);
  }
}

export function exchangeItems(inventory, cost, result, commit = true, storage) {
  const contents = copyInventory(inventory);
  let reserve;
  for (const [item, count] of Object.entries(cost)) {
    const personal = Math.min(count, countItem(contents, item));
    if (personal) removeItem(contents, item, personal);
    if (personal === count) continue;
    reserve ??= storage && copyInventory(storage);
    if (!reserve || !removeItem(reserve, item, count - personal)) return 'missingMaterials';
  }
  if (!addItem(contents, result)) return 'inventoryFull';
  if (commit) {
    inventory.slots.splice(0, inventory.slots.length, ...contents.slots);
    if (reserve) storage.slots.splice(0, storage.slots.length, ...reserve.slots);
  }
  return null;
}

function copyInventory(inventory) {
  return { ...inventory, slots: inventory.slots.map((slot) => slot && { ...slot }) };
}
