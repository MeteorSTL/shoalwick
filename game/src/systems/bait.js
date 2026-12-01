import { BAIT } from '../config.js';
import { isWalkable } from '../world/terrain.js';
import { overlaps } from './building.js';
import { removeItem } from './inventory.js';
import { wallOverlaps } from './walls.js';

export function placeBait(state, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 'invalidTarget';
  const trap = state.buildings.find((entry) =>
    (entry.kind === 'snare' || entry.kind === 'stakeBed') && overlaps(entry, x, y, 0));
  if (trap) ({ x, y } = trap);
  if (Math.hypot(x - state.player.x, y - state.player.y) > BAIT.reach) return 'outOfReach';
  if (!isWalkable(state.world, x, y, 4)) return 'needsLand';
  if (state.buildings.some((entry) => entry !== trap && overlaps(entry, x, y, 4))) return 'siteOccupied';
  if (state.walls.some((wall) => wallOverlaps(wall, x, y, 4))) return 'siteOccupied';
  if (!removeItem(state.inventory, 'lure')) return 'needLure';

  const id = state.nextId++;
  const trapId = trap?.id ?? null;
  state.baits.push({ id, x, y, trapId, expiresAt: state.time.elapsed + BAIT.duration, feeding: false });
  state.events.push({ type: 'bait', id, x, y, trapId });
  return null;
}

export function findBait(state, target, canUse) {
  let closest = null;
  let reach = BAIT.attractionRadius;
  for (const bait of state.baits) {
    const distance = Math.hypot(bait.x - target.x, bait.y - target.y);
    if (distance > reach || (canUse && !canUse(bait))) continue;
    closest = bait;
    reach = distance;
  }
  return closest;
}

export function feedOnBait(state, bait, sourceId) {
  if (bait.feeding) return;
  bait.feeding = true;
  bait.expiresAt = Math.min(bait.expiresAt, state.time.elapsed + BAIT.feedingDuration);
  const { id, x, y } = bait;
  state.events.push({ type: 'baitFeed', id, x, y, sourceId });
}

export function expireBait(state) {
  for (let index = state.baits.length - 1; index >= 0; index -= 1) {
    if (state.baits[index].expiresAt <= state.time.elapsed) state.baits.splice(index, 1);
  }
}
