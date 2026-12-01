import { BUILDINGS, SURVIVOR, WILDLIFE } from '../config.js';
import { addItem } from './inventory.js';

export function captureAnimal(state, targetId, penId) {
  const animal = state.animals.find(({ id }) => id === targetId);
  if (!animal || !(animal.snaredFor > 0)) return 'needSnaredAnimal';
  if (Math.hypot(animal.x - state.player.x, animal.y - state.player.y) > SURVIVOR.reach) return 'outOfReach';

  const { capacity, captureReach } = BUILDINGS.pen;
  let pen = null;
  let nearest = captureReach;
  for (const candidate of state.buildings) {
    if (candidate.kind !== 'pen' || candidate.animals.length >= capacity ||
        (penId !== undefined && candidate.id !== penId)) continue;
    const distance = Math.hypot(animal.x - candidate.x, animal.y - candidate.y);
    if (distance > nearest) continue;
    pen = candidate;
    nearest = distance;
  }
  if (!pen) return 'needNearbyPen';
  const { id, kind } = animal;
  pen.animals.push({ id, kind, nextProduceAt: state.time.elapsed + WILDLIFE[kind].interval });
  state.animals.splice(state.animals.indexOf(animal), 1);
  state.events.push({ type: 'capture', id, penId: pen.id, kind, x: pen.x, y: pen.y });
  return null;
}

export function gatherPenProduct(state, pen) {
  let hasStock = false;
  for (const [item, count] of Object.entries(pen.products)) {
    if (!count) continue;
    hasStock = true;
    if (!addItem(state.inventory, item)) continue;
    pen.products[item] -= 1;
    state.events.push({ type: 'gather', id: pen.id, kind: 'pen', item, count: 1, x: pen.x, y: pen.y });
    return null;
  }
  return hasStock ? 'inventoryFull' : 'penEmpty';
}

export function updatePens(state) {
  for (const pen of state.buildings) {
    if (pen.kind !== 'pen') continue;
    for (const animal of pen.animals) {
      if (animal.nextProduceAt > state.time.elapsed) continue;
      const { product, interval } = WILDLIFE[animal.kind];
      animal.nextProduceAt = state.time.elapsed + interval;
      if (pen.products[product] >= BUILDINGS.pen.productLimit) continue;
      pen.products[product] += 1;
      state.events.push({ type: 'produce', id: pen.id, item: product, count: 1, x: pen.x, y: pen.y });
    }
  }
}
