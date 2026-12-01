import { BUILDINGS, FEATURES, WALL } from '../config.js';
import { isWalkable } from '../world/terrain.js';

function isPost(building) {
  return building.kind === 'palisade' || building.kind === 'gate';
}

export function nearestWallPoint(wall, x, y) {
  const dx = wall.x2 - wall.x1;
  const dy = wall.y2 - wall.y1;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((x - wall.x1) * dx + (y - wall.y1) * dy) / lengthSquared)) : 0;
  return { x: wall.x1 + dx * t, y: wall.y1 + dy * t };
}

export function wallOverlaps(wall, x, y, radius) {
  const point = nearestWallPoint(wall, x, y);
  return (x - point.x) ** 2 + (y - point.y) ** 2 < (wall.radius + radius) ** 2;
}

export function addWallLinks(state, post) {
  if (!FEATURES.connectedWalls || !isPost(post)) return;
  if (post.kind === 'gate') {
    // A gate can replace the middle of an existing span. Its two new links end at the jambs.
    state.walls = state.walls.filter((wall) => !wallOverlaps(wall, post.x, post.y, post.radius));
  }
  for (const neighbor of state.buildings) {
    if (!isPost(neighbor) || neighbor === post) continue;
    const dx = post.x - neighbor.x;
    const dy = post.y - neighbor.y;
    const length = Math.hypot(dx, dy);
    if (length > WALL.linkReach || length === 0) continue;
    const start = neighbor.kind === 'gate' ? BUILDINGS.gate.radius : 0;
    const end = post.kind === 'gate' ? BUILDINGS.gate.radius : 0;
    if (length <= start + end) continue;
    const wall = {
      aId: neighbor.id, bId: post.id, kind: 'wall',
      x1: neighbor.x + dx * start / length, y1: neighbor.y + dy * start / length,
      x2: post.x - dx * end / length, y2: post.y - dy * end / length,
      radius: WALL.radius, health: WALL.health, maxHealth: WALL.health, hitTimer: 0,
    };
    if (!clearSpan(state, wall, neighbor, post)) continue;
    wall.id = state.nextId++;
    wall.x = (wall.x1 + wall.x2) / 2;
    wall.y = (wall.y1 + wall.y2) / 2;
    state.walls.push(wall);
  }
}

function clearSpan(state, wall, a, b) {
  for (const body of [state.player, ...state.buildings, ...state.creatures, ...state.animals]) {
    if (body !== a && body !== b && wallOverlaps(wall, body.x, body.y, body.radius)) return false;
  }
  const steps = Math.ceil(Math.hypot(wall.x2 - wall.x1, wall.y2 - wall.y1) / WALL.radius);
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    if (!isWalkable(state.world, wall.x1 + (wall.x2 - wall.x1) * t,
      wall.y1 + (wall.y2 - wall.y1) * t, wall.radius)) return false;
  }
  return true;
}
