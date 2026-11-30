import { INVENTORY_SLOTS, ITEMS } from '../config.js';

export function createInventory() {
  return { slots: Array(INVENTORY_SLOTS).fill(null), selected: 0, elapsed: 0 };
}

export function selectSlot(inventory, index) {
  if (!Number.isInteger(index) || index < 0 || index >= inventory.slots.length) return false;
  inventory.selected = index;
  return true;
}

export function selectedItem(inventory) {
  return inventory.slots[inventory.selected]?.item ?? null;
}

export function countItem(inventory, item) {
  return inventory.slots.reduce((count, slot) => count + (slot?.item === item ? slot.count : 0), 0);
}

export function addItem(inventory, item, count = 1) {
  if (!Object.hasOwn(ITEMS, item) || !Number.isInteger(count) || count < 1) return false;
  const { stack: limit, spoilAfter } = ITEMS[item];
  const expiration = spoilAfter && (inventory.elapsed ?? 0) + spoilAfter;
  const capacity = inventory.slots.reduce((free, slot) => {
    if (!slot) return free + limit;
    return free + (slot.item === item ? limit - slot.count : 0);
  }, 0);
  if (capacity < count) return false;

  for (const slot of inventory.slots) {
    if (slot?.item !== item) continue;
    const added = Math.min(count, limit - slot.count);
    if (added === 0) continue;
    if (expiration) {
      const existing = slot.expiresAt ?? Array(slot.count).fill(expiration);
      slot.expiresAt = [...existing, ...Array(added).fill(expiration)];
    }
    slot.count += added;
    count -= added;
  }
  for (let index = 0; count > 0; index += 1) {
    if (inventory.slots[index]) continue;
    const added = Math.min(count, limit);
    const slot = { item, count: added };
    if (expiration) slot.expiresAt = Array(added).fill(expiration);
    inventory.slots[index] = slot;
    count -= added;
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
    slot.count -= removed;
    if (slot.expiresAt) slot.expiresAt = slot.expiresAt.slice(removed);
    count -= removed;
    if (!slot.count) inventory.slots[index] = null;
  }
  return true;
}

export function updateSpoilage(state) {
  const { inventory } = state;
  inventory.elapsed = state.time.elapsed;
  let spoiled = 0;
  for (let index = 0; index < inventory.slots.length; index += 1) {
    const slot = inventory.slots[index];
    const shelfLife = ITEMS[slot?.item]?.spoilAfter;
    if (!shelfLife) continue;
    slot.expiresAt ??= Array(slot.count).fill(inventory.elapsed + shelfLife);
    let expired = 0;
    while (slot.expiresAt[expired] <= inventory.elapsed) expired += 1;
    if (expired === 0) continue;
    slot.count -= expired;
    slot.expiresAt = slot.expiresAt.slice(expired);
    if (slot.count === 0) inventory.slots[index] = null;
    spoiled += expired;
  }
  if (spoiled) state.events.push({ type: 'spoil', item: 'fish', count: spoiled });
}

export function exchangeItems(inventory, cost, result, commit = true) {
  const contents = { ...inventory, slots: inventory.slots.map((slot) => slot && { ...slot }) };
  for (const [item, count] of Object.entries(cost)) {
    if (!removeItem(contents, item, count)) return 'missingMaterials';
  }
  if (!addItem(contents, result)) return 'inventoryFull';
  if (commit) inventory.slots.splice(0, inventory.slots.length, ...contents.slots);
  return null;
}
