import { BUILDINGS, STEP, SURVIVOR, WARMTH } from '../config.js';
import { overlaps } from '../systems/building.js';
import { isWalkable } from '../world/terrain.js';

export function createPlayer({ x, y }) {
  return {
    x, y, radius: SURVIVOR.radius, facingX: 0, facingY: 1, moving: false,
    vx: 0, vy: 0, walkPhase: 0, swingTimer: 0, swingKind: null, swingAngle: Math.PI / 2, shelterId: null,
    health: SURVIVOR.maxHealth, hunger: SURVIVOR.maxHunger, warmth: WARMTH.max, maxWarmth: WARMTH.max,
    hurtFor: 0, attackCooldown: 0, torchFuel: 0,
  };
}

export function updatePlayer(state, moveX, moveY) {
  const { player } = state;
  player.hurtFor = Math.max(0, player.hurtFor - STEP);
  player.attackCooldown = Math.max(0, player.attackCooldown - STEP);
  player.swingTimer = Math.max(0, player.swingTimer - STEP);
  if (player.swingTimer === 0) player.swingKind = null;
  player.moving = false;
  player.vx = 0;
  player.vy = 0;
  if (!Number.isFinite(moveX) || !Number.isFinite(moveY)) return;
  const length = Math.hypot(moveX, moveY);
  if (length === 0) return;
  player.facingX = moveX / length;
  player.facingY = moveY / length;
  const distance = SURVIVOR.speed * STEP * Math.min(1, length);
  const { x, y } = player;
  player.moving = moveBody(state, player, player.facingX * distance, player.facingY * distance);
  const dx = player.x - x;
  const dy = player.y - y;
  player.vx = dx / STEP;
  player.vy = dy / STEP;
  player.walkPhase = (player.walkPhase + Math.hypot(dx, dy) / 52) % 1;
}

export function moveBody(state, body, dx, dy) {
  const { x, y } = body;
  const distance = Math.hypot(dx, dy);
  const subdivisions = Math.max(1, Math.ceil(distance / 6));
  for (let index = 0; index < subdivisions; index += 1) {
    const nextX = body.x + dx / subdivisions;
    if (canMoveTo(state, body, nextX, body.y)) body.x = nextX;
    const nextY = body.y + dy / subdivisions;
    if (canMoveTo(state, body, body.x, nextY)) body.y = nextY;
  }
  return body.x !== x || body.y !== y;
}

function canMoveTo(state, body, x, y) {
  return isWalkable(state.world, x, y, body.radius) &&
    !state.buildings.some((building) => {
      const spec = BUILDINGS[building.kind];
      if (spec.passable || (spec.shelterRadius && body === state.player)) return false;
      return overlaps(building, x, y, body.radius);
    });
}
