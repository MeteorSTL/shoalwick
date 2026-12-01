import { BUILDINGS, DASH, STEP, SURVIVOR, WARMTH } from '../config.js';
import { overlaps } from '../systems/building.js';
import { isWalkable } from '../world/terrain.js';
import { wallOverlaps } from '../systems/walls.js';

export function createPlayer({ x, y }) {
  return {
    x, y, radius: SURVIVOR.radius, facingX: 0, facingY: 1, moving: false,
    vx: 0, vy: 0, walkPhase: 0, swingTimer: 0, swingKind: null, swingStyle: null, swingAngle: Math.PI / 2, shelterId: null,
    health: SURVIVOR.maxHealth, hunger: SURVIVOR.maxHunger, warmth: WARMTH.max, maxWarmth: WARMTH.max,
    hurtFor: 0, attackCooldown: 0, dashCooldown: 0, dashTimer: 0, dashX: 0, dashY: 0, pierceWindow: 0, torchFuel: 0,
  };
}

export function updatePlayer(state, moveX, moveY) {
  const { player } = state;
  player.hurtFor = Math.max(0, player.hurtFor - STEP);
  player.attackCooldown = countDown(player.attackCooldown);
  player.dashCooldown = countDown(player.dashCooldown);
  player.pierceWindow = countDown(player.pierceWindow);
  player.swingTimer = Math.max(0, player.swingTimer - STEP);
  if (player.swingTimer === 0) player.swingKind = player.swingStyle = null;
  player.moving = false;
  player.vx = 0;
  player.vy = 0;
  if (player.dashTimer > 0) {
    const distance = DASH.speed * Math.min(STEP, player.dashTimer);
    movePlayer(state, player.dashX * distance, player.dashY * distance);
    player.dashTimer = player.moving ? countDown(player.dashTimer) : 0;
    if (!player.moving) player.pierceWindow = Math.min(player.pierceWindow, DASH.pierceGrace);
    return;
  }
  if (!Number.isFinite(moveX) || !Number.isFinite(moveY)) return;
  const length = Math.hypot(moveX, moveY);
  if (length === 0) return;
  player.facingX = moveX / length;
  player.facingY = moveY / length;
  const distance = SURVIVOR.speed * STEP * Math.min(1, length);
  movePlayer(state, player.facingX * distance, player.facingY * distance);
}

export function startDash(state) {
  const { player } = state;
  if (player.dashCooldown > 0) return 'dashCooldown';
  const { x, y, facingX, facingY } = player;
  player.dashX = facingX;
  player.dashY = facingY;
  player.dashCooldown = DASH.cooldown;
  player.dashTimer = DASH.duration;
  player.pierceWindow = DASH.duration + DASH.pierceGrace;
  state.events.push({ type: 'dash', x, y, angle: Math.atan2(facingY, facingX) });
  return null;
}

function countDown(seconds) {
  return seconds <= STEP + 1e-9 ? 0 : seconds - STEP;
}

function movePlayer(state, moveX, moveY) {
  const { player } = state;
  const { x, y } = player;
  player.moving = moveBody(state, player, moveX, moveY);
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
      if (spec.passable || (body === state.player && (spec.shelterRadius || spec.playerPassable))) return false;
      return overlaps(building, x, y, body.radius);
    }) &&
    !state.walls.some((wall) => wallOverlaps(wall, x, y, body.radius));
}
