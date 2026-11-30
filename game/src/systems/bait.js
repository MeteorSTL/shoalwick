import { BAIT } from '../config.js';
import { isWalkable } from '../world/terrain.js';
import { overlaps } from './building.js';
import { removeItem } from './inventory.js';

export function placeBait(state, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 'invalidTarget';
  if (Math.hypot(x - state.player.x, y - state.player.y) > BAIT.reach) return 'outOfReach';
  if (!isWalkable(state.world, x, y, 4)) return 'needsLand';
  if (state.buildings.some((entry) => overlaps(entry, x, y, 4))) return 'siteOccupied';
  if (!removeItem(state.inventory, 'fish')) return 'needFish';

  const id = state.nextId++;
  state.baits.push({ id, x, y, expiresAt: state.time.elapsed + BAIT.duration, feeding: false });
  state.events.push({ type: 'bait', id, x, y });
  return null;
}

export function expireBait(state) {
  for (let index = state.baits.length - 1; index >= 0; index -= 1) {
    if (state.baits[index].expiresAt <= state.time.elapsed) state.baits.splice(index, 1);
  }
}
