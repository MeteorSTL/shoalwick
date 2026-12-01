import { BUILDINGS, LIGHTHOUSE, SURVIVOR } from '../config.js';
import { countItem, removeItem } from './inventory.js';
import { isWalkable, tileCenter } from '../world/terrain.js';

function cliffOffset(column, row, seed) {
  let hash = (column * 374761393 + row * 668265263 + (seed >>> 0) * 1442695041) | 0;
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return (((hash ^ (hash >>> 16)) >>> 0) / 0xffffffff - 0.5) * 6;
}

/** Use the original ruin's headland search, favoring dry footing for an interactable tower. */
export function lighthouseSite(world, seed) {
  const rocks = [];
  const beaches = [];
  const { spawn, width, tiles } = world;
  for (let index = 0; index < tiles.length; index += 1) {
    const kind = tiles[index];
    if (kind !== 'rock' && kind !== 'sand') continue;
    const column = index % width;
    const row = Math.floor(index / width);
    const point = tileCenter(world, column, row);
    if (kind === 'rock') {
      point.x += cliffOffset(column, row, seed + 42);
      point.y += cliffOffset(column, row, seed + 43);
    }
    const distance = Math.hypot(point.x - spawn.x, point.y - spawn.y);
    if (distance <= 190 || point.x >= spawn.x + 80 ||
        !isWalkable(world, point.x, point.y, BUILDINGS.lighthouse.radius)) continue;
    (kind === 'rock' ? rocks : beaches).push({ point, distance });
  }
  return (rocks.length ? rocks : beaches).sort((a, b) => a.distance - b.distance)[0]?.point ?? null;
}

export function addLighthouse(state, site) {
  if (!site) return;
  const { radius, health } = BUILDINGS.lighthouse;
  state.buildings.push({
    id: state.nextId++, kind: 'lighthouse', ...site, radius, health, maxHealth: health,
    fuel: 0, maxFuel: 0, hitTimer: 0, cookingTimer: 0,
    repaired: false, active: false, repair: { mistglass: 0, stone: 0, wood: 0 },
  });
}

export function nearbyLighthouse(state) {
  return state.buildings.find(({ kind, repaired, x, y }) =>
    kind === 'lighthouse' && !repaired && Math.hypot(x - state.player.x, y - state.player.y) <= SURVIVOR.reach);
}

export function repairLighthouse(state) {
  const tower = nearbyLighthouse(state);
  if (!tower) return 'noLighthouseInReach';
  const { inventory, events } = state;
  const supplies = Object.entries(LIGHTHOUSE.cost);
  const [item, total] = supplies.find(([id, needed]) => tower.repair[id] < needed);
  const count = Math.min(total - tower.repair[item], countItem(inventory, item));
  if (!count) return 'lighthouseNeedsMaterial';
  removeItem(inventory, item, count);
  tower.repair[item] += count;
  tower.repaired = supplies.every(([id, needed]) => tower.repair[id] === needed);
  const { id, x, y, repaired } = tower;
  events.push({ type: 'lighthouseRepair', id, x, y, item, count, repaired });
  return null;
}
