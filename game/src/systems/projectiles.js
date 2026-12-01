import { BUILDINGS, COMBAT, STEP } from '../config.js';
import { isWalkable } from '../world/terrain.js';
import { dropItem } from '../world/resources.js';
import { overlaps } from './building.js';
import { damageCreature } from './combat.js';
import { removeItem, selectedItem } from './inventory.js';
import { wallOverlaps } from './walls.js';

export function throwSpear(state, x, y) {
  const { player, inventory } = state;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return 'invalidTarget';
  const dx = x - player.x;
  const dy = y - player.y;
  if (dx === 0 && dy === 0) return 'invalidTarget';
  const item = selectedItem(inventory);
  if (!COMBAT.strikes[item]?.throwDamage) return 'needSpear';
  if (player.attackCooldown > 0) return 'attackCooldown';
  if (!removeItem(inventory, item)) return 'needSpear';

  const id = state.nextId++;
  const angle = Math.atan2(dy, dx);
  const dirX = Math.cos(angle);
  const dirY = Math.sin(angle);
  const reach = Math.min(COMBAT.throw.reach, Math.hypot(dx, dy));
  const cover = state.buildings.find((building) => (building.kind === 'hut' || building.kind === 'gate') &&
    overlaps(building, player.x, player.y, COMBAT.throw.radius));
  player.facingX = dirX;
  player.facingY = dirY;
  player.attackCooldown = COMBAT.cooldown;
  state.projectiles.push({ id, item, x: player.x, y: player.y, angle, dirX, dirY, remaining: reach, coverId: cover?.id });
  state.events.push({ type: 'throw', id, item, x: player.x, y: player.y, angle, reach });
  return null;
}

export function updateProjectiles(state) {
  for (let index = state.projectiles.length - 1; index >= 0; index -= 1) {
    const shot = state.projectiles[index];
    const distance = Math.min(shot.remaining, COMBAT.throw.speed * STEP);
    const impact = firstImpact(state, shot, distance);
    const onLand = advanceOnLand(state.world, shot, impact?.distance ?? distance);
    if (onLand && !impact && shot.remaining > 1e-9) continue;
    const target = onLand ? impact?.target : null;
    if (target) damageCreature(state, target, COMBAT.strikes[shot.item].throwDamage, 'throw');
    const { item, x, y, angle } = shot;
    const resource = dropItem(state, item, 1, x, y);
    resource.angle = angle;
    resource.thrown = true;
    state.projectiles.splice(index, 1);
    state.events.push({ type: 'spearLand', id: resource.id, item, x, y, angle, hitId: target?.id ?? null });
  }
}

function firstImpact(state, shot, limit) {
  let impact = null;
  let nearest = limit;
  for (const wall of state.buildings) {
    if (wall.id === shot.coverId || BUILDINGS[wall.kind].passable) continue;
    const entry = circleEntry(shot, wall);
    if (entry > nearest) continue;
    nearest = entry;
    impact = { distance: Math.max(0, entry - 0.25), target: null };
  }
  for (const target of [...state.creatures, ...state.animals]) {
    const entry = circleEntry(shot, target);
    if (entry > nearest || (impact && entry === nearest)) continue;
    nearest = entry;
    impact = { distance: entry, target };
  }
  if (state.walls.length) {
    const parts = Math.max(1, Math.ceil(nearest));
    for (let index = 0; index <= parts; index += 1) {
      const at = nearest * index / parts;
      const x = shot.x + shot.dirX * at;
      const y = shot.y + shot.dirY * at;
      if (state.walls.some((wall) => wallOverlaps(wall, x, y, COMBAT.throw.radius))) {
        return { distance: Math.max(0, nearest * (index - 1) / parts), target: null };
      }
    }
  }
  return impact;
}

function circleEntry({ x, y, dirX, dirY }, target) {
  const dx = target.x - x;
  const dy = target.y - y;
  const forward = dx * dirX + dy * dirY;
  const lateral = dx * dirY - dy * dirX;
  const chord = (target.radius + COMBAT.throw.radius) ** 2 - lateral ** 2;
  if (chord < 0) return Infinity;
  const half = Math.sqrt(chord);
  return forward + half < 0 ? Infinity : Math.max(0, forward - half);
}

function advanceOnLand(world, shot, distance) {
  // Terrain is tile-based. Sample the short swept segment so a throw lands on the near shore.
  const parts = Math.ceil(distance / 3);
  const { x, y, dirX, dirY } = shot;
  for (let index = 1; index <= parts; index += 1) {
    const at = distance * index / parts;
    const nextX = x + dirX * at;
    const nextY = y + dirY * at;
    if (!isWalkable(world, nextX, nextY, COMBAT.throw.radius)) return false;
    shot.x = nextX;
    shot.y = nextY;
  }
  shot.remaining -= distance;
  return true;
}
