import { BAIT, STEP, WILDLIFE } from '../config.js';
import { createRng } from '../rng.js';
import { isWalkable, tileAt, tileCenter } from '../world/terrain.js';
import { overlaps } from '../systems/building.js';
import { feedOnBait, findBait } from '../systems/bait.js';
import { updateKnockback } from '../systems/combat.js';
import { updateSnared } from '../systems/snare.js';
import { damagePlayer } from '../systems/survival.js';
import { moveBody } from './player.js';
import { wallOverlaps } from '../systems/walls.js';

const FLEE = { startDistance: 93, releaseDistance: 140, duration: 1.5, returnDelay: 4 };

export function replenishWildlife(state) {
  const { world, animals } = state;
  for (const [kind, spec] of Object.entries(WILDLIFE)) {
    let missing = spec.count - animals.filter((entry) => entry.kind === kind).length;
    if (missing <= 0) continue;
    const random = createRng(state.seed, `wildlife:${state.time.day}:${kind}`);
    const candidates = [];
    for (let y = 1; y < world.height - 1; y += 1) {
      for (let x = 1; x < world.width - 1; x += 1) {
        const point = tileCenter(world, x, y);
        if (tileAt(world, point.x, point.y) !== spec.habitat ||
            Math.hypot(point.x - state.player.x, point.y - state.player.y) < 115 ||
            !isWalkable(world, point.x, point.y, spec.radius)) continue;
        candidates.push(point);
      }
    }
    while (missing > 0 && candidates.length) {
      const [point] = candidates.splice(Math.floor(random() * candidates.length), 1);
      if (state.buildings.some((entry) => overlaps(entry, point.x, point.y, spec.radius)) ||
          state.walls.some((wall) => wallOverlaps(wall, point.x, point.y, spec.radius)) ||
          animals.some((entry) => Math.hypot(entry.x - point.x, entry.y - point.y) < 65)) continue;
      const angle = random() * Math.PI * 2;
      animals.push({
        id: state.nextId++, kind, ...point, homeX: point.x, homeY: point.y, angle,
        radius: spec.radius, health: spec.health, maxHealth: spec.health, hitTimer: 0,
        snaredFor: 0, aiState: 'wander', turnAt: state.time.elapsed + 2, fleeUntil: 0, returnHomeAt: 0,
        tellTimer: 0, chargeFor: 0, chargeCooldown: 0,
      });
      missing -= 1;
    }
  }
}

export function updateAnimals(state) {
  for (const animal of state.animals) {
    if (state.status !== 'playing') return;
    const awayX = animal.x - state.player.x;
    const awayY = animal.y - state.player.y;
    const keeperDistance = Math.hypot(awayX, awayY);
    const fleeing = rememberDanger(state, animal, keeperDistance);
    animal.hitTimer = Math.max(0, animal.hitTimer - STEP);
    animal.chargeCooldown = Math.max(0, animal.chargeCooldown - STEP);
    if (updateSnared(state, animal)) {
      animal.aiState = 'snared';
      animal.tellTimer = 0;
      animal.chargeFor = 0;
      animal.knockbackTimer = 0;
      continue;
    }
    if (updateKnockback(state, animal)) {
      animal.aiState = 'knockback';
      animal.tellTimer = 0;
      animal.chargeFor = 0;
      continue;
    }
    const spec = WILDLIFE[animal.kind];
    const bait = animal.tellTimer <= 0 && animal.chargeFor <= 0 && findBait(state, animal);
    if (bait) {
      const dx = bait.x - animal.x;
      const dy = bait.y - animal.y;
      animal.angle = Math.atan2(dy, dx);
      if (Math.hypot(dx, dy) <= BAIT.feedRadius) {
        animal.aiState = 'feed';
        feedOnBait(state, bait, animal.id);
      } else {
        animal.aiState = 'lured';
        moveAnimal(state, animal, (spec.pace + spec.flee) / 2);
      }
      continue;
    }
    if (state.time.phase === 'night' && !fleeing && animal.tellTimer <= 0 && animal.chargeFor <= 0) {
      animal.aiState = 'sleep';
      continue;
    }
    if (spec.charge && updateBoarCharge(state, animal, spec.charge, keeperDistance)) continue;
    animal.aiState = fleeing ? 'flee' : 'wander';
    if (fleeing) {
      animal.angle = Math.atan2(awayY, awayX);
    } else if (state.time.elapsed >= (animal.returnHomeAt ?? 0) &&
               Math.hypot(animal.homeX - animal.x, animal.homeY - animal.y) > 106) {
      animal.angle = Math.atan2(animal.homeY - animal.y, animal.homeX - animal.x);
    } else if (state.time.elapsed >= animal.turnAt) {
      const random = createRng(state.seed, `wander:${animal.id}:${state.time.tick}`);
      animal.angle += (random() - 0.5) * Math.PI * 1.45;
      animal.turnAt = state.time.elapsed + 1.4 + random() * 2.1;
    }
    moveAnimal(state, animal, fleeing ? spec.flee : spec.pace);
  }
}

function rememberDanger(state, animal, keeperDistance) {
  const { elapsed, phase } = state.time;
  if (animal.hitTimer > 0 || (phase !== 'night' && keeperDistance < FLEE.startDistance)) {
    animal.fleeUntil = elapsed + FLEE.duration;
    animal.returnHomeAt = elapsed + FLEE.returnDelay;
  } else if (keeperDistance >= FLEE.releaseDistance) {
    animal.fleeUntil = 0;
  }
  return elapsed < (animal.fleeUntil ?? 0);
}

function moveAnimal(state, animal, speed) {
  const dx = Math.cos(animal.angle) * speed * STEP;
  const dy = Math.sin(animal.angle) * speed * STEP;
  if (moveBody(state, animal, dx, dy) || moveBody(state, animal, -dy, dx)) return;
  moveBody(state, animal, dy, -dx);
}

function updateBoarCharge(state, animal, tuning, keeperDistance) {
  const { player } = state;
  if (animal.tellTimer > 0) {
    animal.tellTimer = Math.max(0, animal.tellTimer - STEP);
    if (animal.tellTimer > 0) return true;
    animal.chargeFor = tuning.duration;
    animal.aiState = 'charge';
    const { id, kind, x, y, angle } = animal;
    state.events.push({ type: 'boarCharge', id, kind, x, y, angle });
    return true;
  }
  if (animal.chargeFor > 0) {
    animal.chargeFor = Math.max(0, animal.chargeFor - STEP);
    const stride = tuning.speed * STEP;
    const moved = moveBody(state, animal, Math.cos(animal.angle) * stride, Math.sin(animal.angle) * stride);
    if (player.shelterId === null && Math.hypot(player.x - animal.x, player.y - animal.y) <= animal.radius + player.radius) {
      damagePlayer(state, tuning.damage, animal.kind);
      animal.chargeFor = 0;
    }
    if (!moved) animal.chargeFor = 0;
    return true;
  }
  if (animal.chargeCooldown > 0 || keeperDistance > tuning.range || player.shelterId !== null) return false;
  animal.angle = Math.atan2(player.y - animal.y, player.x - animal.x);
  animal.tellTimer = tuning.windup;
  animal.chargeCooldown = tuning.cooldown;
  animal.aiState = 'windup';
  return true;
}
