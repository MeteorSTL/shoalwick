import { BAIT, BUILDINGS, CREATURES, STEP, WAVE } from '../config.js';
import { createRng } from '../rng.js';
import { dropMistglass } from '../world/resources.js';
import { isWalkable, tileCenter } from '../world/terrain.js';
import { damageBuilding, overlaps } from '../systems/building.js';
import { updateSnared } from '../systems/snare.js';
import { damagePlayer } from '../systems/survival.js';
import { moveBody } from './player.js';

export function waveForDay(day) {
  const cycle = Math.floor((day - 1) / 5) + 1;
  const night = (day - 1) % 5 + 1;
  const boss = night === 5;
  return {
    cycle, night, boss, escorts: boss ? 9 : night + 3,
    healthScale: 1 + (cycle - 1) * 0.24,
    damageScale: 1 + (cycle - 1) * 0.18,
  };
}

export function spawnNightCreatures(state) {
  const { world, player, time } = state;
  if (time.waveDay === time.day) return;
  time.waveDay = time.day;
  const wave = waveForDay(time.day);
  const random = createRng(state.seed, `creatures:${time.day}`);
  const candidates = [];
  for (let row = 1; row < world.height - 1; row += 1) {
    for (let column = 1; column < world.width - 1; column += 1) {
      const point = tileCenter(world, column, row);
      const distance = Math.hypot(point.x - player.x, point.y - player.y);
      const edge = Math.hypot(point.x - world.spawn.x, point.y - world.spawn.y) - state.fog.radius;
      const score = Math.abs(edge) + Math.max(0, distance - WAVE.preferredDistance);
      if (distance < WAVE.minDistance || !isWalkable(world, point.x, point.y, CREATURES.lurker.radius)) continue;
      if (state.buildings.some((entry) => overlaps(entry, point.x, point.y, CREATURES.lurker.radius)) || closestLight(state, point)) continue;
      candidates.push({ point, score });
    }
  }
  candidates.sort((a, b) => a.score - b.score);

  for (let index = wave.boss ? -1 : 0; index < wave.escorts && candidates.length; index += 1) {
    const kind = index < 0 ? 'wickeater' : index % 3 === 2 ? 'lurker' : 'mistling';
    const { radius, health, damage } = CREATURES[kind];
    const cutoff = candidates[0].score + WAVE.fogBand;
    const outsideBand = candidates.findIndex(({ score }) => score > cutoff);
    const poolSize = outsideBand < 0 ? candidates.length : outsideBand;
    const [{ point }] = candidates.splice(Math.floor(random() * poolSize), 1);
    if (!isWalkable(world, point.x, point.y, radius) ||
        state.buildings.some((entry) => overlaps(entry, point.x, point.y, radius)) ||
        state.creatures.some((entry) => overlaps(entry, point.x, point.y, radius + 12))) {
      index -= 1;
      continue;
    }
    const id = state.nextId++;
    const maxHealth = Math.round(health * wave.healthScale);
    state.creatures.push({
      id, kind, ...point, radius, health: maxHealth, maxHealth, damage: Math.round(damage * wave.damageScale),
      vx: 0, vy: 0, angle: Math.atan2(player.y - point.y, player.x - point.x),
      aiState: 'chase', attackCooldown: 0, fleeing: false, hitTimer: 0,
      slamTargetId: null, tellTimer: 0, hissCooldown: 0, snaredFor: 0, slowedFor: 0, orbitLightId: null,
    });
    if (kind === 'wickeater') state.events.push({ type: 'bossSpawn', id, kind, ...point, day: time.day, cycle: wave.cycle });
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
    creature.slowedFor = Math.max(0, (creature.slowedFor ?? 0) - STEP);
    if (updateSnared(state, creature)) {
      resetSlam(creature);
      creature.fleeing = false;
      creature.orbitLightId = null;
      creature.aiState = 'snared';
    } else {
      updateCreature(state, creature, playerLit);
    }
    creature.vx = (creature.x - x) / STEP;
    creature.vy = (creature.y - y) / STEP;
  }
}

function updateCreature(state, creature, playerLit) {
  const tuning = CREATURES[creature.kind];
  const bait = creature.kind === 'mistling' && findBait(state, creature);
  const destination = bait || state.player;
  const dx = destination.x - creature.x;
  const dy = destination.y - creature.y;
  const distance = Math.hypot(dx, dy);
  const contact = creature.radius + state.player.radius + 5;
  if (!bait && distance <= contact && !playerLit && state.player.shelterId === null && !closestLight(state, creature)) {
    creature.fleeing = false;
    creature.orbitLightId = null;
    resetSlam(creature);
    creature.aiState = 'attack';
    if (distance > 0) creature.angle = Math.atan2(dy, dx);
    if (creature.attackCooldown === 0) {
      damagePlayer(state, creature.damage ?? tuning.damage, creature.kind);
      creature.attackCooldown = tuning.interval;
    }
    return;
  }

  const light = orbitAnchor(state, creature, dx, dy, distance);
  creature.fleeing = Boolean(light);
  if (light) {
    if (creature.kind === 'mistling' && creature.orbitLightId !== light.id && creature.hissCooldown === 0) {
      state.events.push({ type: 'hiss', id: creature.id, kind: creature.kind, x: creature.x, y: creature.y });
      creature.hissCooldown = 0.9;
    }
    creature.orbitLightId = light.id;
    circleLight(state, creature, light, tuning);
    return;
  }
  creature.orbitLightId = null;
  if (bait && distance <= BAIT.feedRadius) {
    feedOnBait(state, creature, bait);
    return;
  }
  steerCreature(state, creature, dx, dy, tuning, bait ? 'lured' : 'chase');
}

function orbitAnchor(state, creature, dx, dy, distance) {
  let closest = null;
  let best = Infinity;
  for (const light of state.lights) {
    const offsetX = light.x - creature.x;
    const offsetY = light.y - creature.y;
    const gap = Math.hypot(offsetX, offsetY) - light.radius;
    const anchored = creature.orbitLightId === light.id;
    if (gap > (anchored ? 30 : 14)) continue;
    // Follow the rim only while the route to the target would cut across the light.
    const t = Math.max(0, Math.min(1, (offsetX * dx + offsetY * dy) / (distance ** 2 || 1)));
    if (gap >= 0 && Math.hypot(offsetX - dx * t, offsetY - dy * t) > light.radius + 3) continue;
    const score = gap - (anchored ? 3 : 0);
    if (score >= best) continue;
    closest = light;
    best = score;
  }
  return closest;
}

function circleLight(state, creature, light, tuning) {
  const dx = creature.x - light.x;
  const dy = creature.y - light.y;
  const distance = Math.hypot(dx, dy);
  const nx = distance ? dx / distance : Math.cos(creature.angle);
  const ny = distance ? dy / distance : Math.sin(creature.angle);
  const correction = Math.max(-0.85, Math.min(2, (light.radius + 6 - distance) / 13));
  const side = creature.id % 2 === 0 ? 1 : -1;
  steerCreature(state, creature, nx * correction - ny * side, ny * correction + nx * side, tuning, 'orbit');
}

function findBait(state, creature) {
  let closest = null;
  let reach = BAIT.attractionRadius;
  for (const bait of state.baits) {
    const distance = Math.hypot(bait.x - creature.x, bait.y - creature.y);
    if (distance > reach || closestLight(state, bait)) continue;
    closest = bait;
    reach = distance;
  }
  return closest;
}

function feedOnBait(state, creature, bait) {
  resetSlam(creature);
  creature.aiState = 'feed';
  if (bait.feeding) return;
  bait.feeding = true;
  bait.expiresAt = Math.min(bait.expiresAt, state.time.elapsed + BAIT.feedingDuration);
  const { id, x, y } = bait;
  state.events.push({ type: 'baitFeed', id, x, y, sourceId: creature.id });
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
  const amount = Math.min(blocker.health, Math.max(1, Math.round((creature.damage ?? tuning.damage) * tuning.siegeScale)));
  state.events.push({ type: 'slam', id, kind, x, y, amount, sourceId: creature.id, sourceKind: creature.kind });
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

function steerCreature(state, creature, dx, dy, tuning, mode) {
  const length = Math.hypot(dx, dy);
  const nx = dx / (length || 1);
  const ny = dy / (length || 1);
  const nextX = creature.x + nx * 6;
  const nextY = creature.y + ny * 6;
  const blocker = state.buildings.find((entry) =>
    !BUILDINGS[entry.kind].passable && overlaps(entry, nextX, nextY, creature.radius));
  if (blocker) {
    windUpSlam(state, creature, blocker, tuning);
    return;
  }

  resetSlam(creature);
  creature.aiState = mode;
  if (length === 0) return;
  const pace = creature.slowedFor > 0 ? BUILDINGS.stakeBed.speedFactor : 1;
  const x = nx * tuning.speed * pace * STEP;
  const y = ny * tuning.speed * pace * STEP;
  creature.angle = Math.atan2(y, x);
  if (moveBody(state, creature, x, y)) return;
  // Slide around the shoreline when the target is across a cove.
  const direction = creature.id % 2 === 0 ? 1 : -1;
  if (moveBody(state, creature, -y * direction, x * direction)) return;
  moveBody(state, creature, y * direction, -x * direction);
}
