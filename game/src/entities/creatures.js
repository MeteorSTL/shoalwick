import { CREATURES, STEP } from '../config.js';
import { createRng } from '../rng.js';
import { dropMistglass } from '../world/resources.js';
import { isWalkable, tileCenter } from '../world/terrain.js';
import { damageBuilding, overlaps } from '../systems/building.js';
import { damagePlayer } from '../systems/survival.js';
import { moveBody } from './player.js';

export function spawnNightCreatures(state) {
  const { world, player, time } = state;
  const random = createRng(state.seed, `creatures:${time.day}`);
  const candidates = [];
  const minDistance = 207;
  const maxDistance = 375;
  for (let row = 1; row < world.height - 1; row += 1) {
    for (let column = 1; column < world.width - 1; column += 1) {
      const point = tileCenter(world, column, row);
      const distance = Math.hypot(point.x - player.x, point.y - player.y);
      if (distance >= minDistance && distance <= maxDistance && isWalkable(world, point.x, point.y, CREATURES.lurker.radius)) candidates.push(point);
    }
  }

  const count = Math.min(11, 4 + time.day - 1);
  for (let index = 0; index < count && candidates.length; index += 1) {
    const kind = index > 1 && index % 3 === 2 ? 'lurker' : 'mistling';
    const { radius, health } = CREATURES[kind];
    const [point] = candidates.splice(Math.floor(random() * candidates.length), 1);
    if (state.buildings.some((entry) => overlaps(entry, point.x, point.y, radius)) ||
        state.creatures.some((entry) => overlaps(entry, point.x, point.y, radius + 12)) ||
        closestLight(state, point)) {
      index -= 1;
      continue;
    }
    state.creatures.push({
      id: state.nextId++, kind, ...point, radius, health, maxHealth: health,
      vx: 0, vy: 0, angle: Math.atan2(player.y - point.y, player.x - point.x),
      aiState: 'chase', attackCooldown: 0, fleeing: false, hitTimer: 0,
      slamTargetId: null, tellTimer: 0, hissCooldown: 0,
    });
  }
}

export function disperseCreatures(state) {
  for (const creature of state.creatures) {
    if (creature.kind === 'lurker' || creature.id % 3 === 0) dropMistglass(state, creature.x, creature.y);
  }
  state.creatures.length = 0;
}

export function updateCreatures(state) {
  const playerLit = Boolean(closestLight(state, state.player));
  for (const creature of state.creatures) {
    if (state.status !== 'playing') return;
    const { x, y } = creature;
    creature.attackCooldown = Math.max(0, creature.attackCooldown - STEP);
    creature.hitTimer = Math.max(0, (creature.hitTimer ?? 0) - STEP);
    creature.hissCooldown = Math.max(0, (creature.hissCooldown ?? 0) - STEP);
    updateCreature(state, creature, playerLit);
    creature.vx = (creature.x - x) / STEP;
    creature.vy = (creature.y - y) / STEP;
  }
}

function updateCreature(state, creature, playerLit) {
  const tuning = CREATURES[creature.kind];
  const light = closestLight(state, creature);
  creature.fleeing = Boolean(light);
  if (light) {
    resetSlam(creature);
    creature.aiState = 'flee';
    if (creature.kind === 'mistling' && creature.hissCooldown === 0) {
      state.events.push({ type: 'hiss', id: creature.id, kind: creature.kind, x: creature.x, y: creature.y });
      creature.hissCooldown = 0.9;
    }
    moveToward(state, creature, creature.x - light.x, creature.y - light.y, tuning.speed * 1.18);
    return;
  }

  const dx = state.player.x - creature.x;
  const dy = state.player.y - creature.y;
  const distance = Math.hypot(dx, dy);
  const contact = creature.radius + state.player.radius + 5;
  if (distance <= contact && !playerLit) {
    resetSlam(creature);
    creature.aiState = 'attack';
    if (distance > 0) creature.angle = Math.atan2(dy, dx);
    if (creature.attackCooldown === 0) {
      damagePlayer(state, tuning.damage, creature.kind);
      creature.attackCooldown = tuning.interval;
    }
    return;
  }

  if (creature.kind === 'lurker') {
    const nextX = creature.x + dx / (distance || 1) * 7;
    const nextY = creature.y + dy / (distance || 1) * 7;
    const blocker = state.buildings.find((entry) => overlaps(entry, nextX, nextY, creature.radius));
    if (blocker && !closestLight(state, blocker)) {
      windUpSlam(state, creature, blocker, tuning);
      return;
    }
  }

  resetSlam(creature);
  creature.aiState = 'chase';
  moveToward(state, creature, dx, dy, tuning.speed);
}

function resetSlam(creature) {
  creature.slamTargetId = null;
  creature.tellTimer = 0;
}

function windUpSlam(state, creature, blocker, tuning) {
  creature.angle = Math.atan2(blocker.y - creature.y, blocker.x - creature.x);
  creature.aiState = 'siege';
  if (creature.attackCooldown > 0) return;
  if (creature.slamTargetId !== blocker.id) {
    creature.slamTargetId = blocker.id;
    creature.tellTimer = tuning.slamWindup;
    return;
  }
  creature.tellTimer = Math.max(0, creature.tellTimer - STEP);
  if (creature.tellTimer > 0) return;

  const { id, kind, x, y } = blocker;
  const amount = Math.min(blocker.health, tuning.damage);
  state.events.push({ type: 'slam', id, kind, x, y, amount, sourceId: creature.id });
  damageBuilding(state, blocker, amount);
  creature.attackCooldown = tuning.interval;
  resetSlam(creature);
}

function closestLight(state, point) {
  let light = null;
  let depth = 0;
  for (const entry of state.lights) {
    const overlap = entry.radius - Math.hypot(entry.x - point.x, entry.y - point.y);
    if (overlap <= depth) continue;
    depth = overlap;
    light = entry;
  }
  return light;
}

function moveToward(state, creature, dx, dy, speed) {
  const length = Math.hypot(dx, dy);
  if (length === 0) return;
  const x = dx / length * speed * STEP;
  const y = dy / length * speed * STEP;
  creature.angle = Math.atan2(y, x);
  if (moveBody(state, creature, x, y)) return;

  // Slide around a fence or shoreline without global pathfinding.
  const direction = creature.id % 2 === 0 ? 1 : -1;
  if (moveBody(state, creature, -y * direction, x * direction)) return;
  moveBody(state, creature, y * direction, -x * direction);
}
