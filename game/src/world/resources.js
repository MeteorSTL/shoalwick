import { BUILDINGS, RESOURCES, STEP, VISUAL_TIMING } from '../config.js';
import { createRng } from '../rng.js';
import { isWalkable, tileAt, tileCenter } from './terrain.js';
import { addItem, countItem, takeStack } from '../systems/inventory.js';

const starterNodes = [
  ['wood', -2, -1], ['wood', 1, -2], ['stone', 2, 0], ['stone', -3, 1],
  ['berries', 0, 2], ['reed', -1, 2],
];

export function generateResources(world, seed, landmark = null) {
  const random = createRng(seed, 'resources');
  const nodes = starterNodes.map(([kind, dx, dy], index) => node(
    index + 1, kind, world.spawn.x + dx * world.tileSize, world.spawn.y + dy * world.tileSize,
  ));
  const used = new Set(nodes.map(({ x, y }) => tileKey(world, x, y)));
  const shore = [];
  const inland = [];
  const rocks = [];
  const ponds = [];

  for (let row = 1; row < world.height - 1; row += 1) {
    for (let column = 1; column < world.width - 1; column += 1) {
      const point = tileCenter(world, column, row);
      if (landmark && distanceBetween(point, landmark) < BUILDINGS.lighthouse.radius + 9) continue;
      const kind = tileAt(world, point.x, point.y);
      if (kind === 'sand') shore.push(point);
      if (kind === 'grass' && Math.hypot(point.x - world.spawn.x, point.y - world.spawn.y) > 44) inland.push(point);
      if (kind === 'rock') rocks.push(point);
      if (kind === 'water' && bordersLand(world, point)) ponds.push(point);
    }
  }

  for (const [kind, choices] of Object.entries({
    wood: shore, stone: rocks, reed: shore,
    berries: inland, fish: ponds,
  })) {
    let remaining = RESOURCES[kind].count - nodes.filter((entry) => entry.kind === kind).length;
    const available = choices.filter(({ x, y }) => !used.has(tileKey(world, x, y)));
    const centers = [];
    while (remaining > 0 && available.length > 0) {
      const separated = available.filter((point) => centers.every((center) => distanceBetween(center, point) >= 125));
      const pool = separated.length ? separated : available;
      // Favor a center with enough cells to make a patch, even along a narrow shore.
      const dense = pool.map((point) => ({
        point,
        neighbors: available.filter((candidate) => distanceBetween(point, candidate) <= 72),
      })).filter(({ neighbors }) => neighbors.length >= Math.min(remaining, 3));
      const group = dense[Math.floor(random() * dense.length)];
      const center = group?.point ?? pool[Math.floor(random() * pool.length)];
      centers.push(center);
      const cluster = (group?.neighbors ?? [center]).sort((a, b) => distanceBetween(a, center) - distanceBetween(b, center));
      for (const point of cluster.slice(0, Math.min(remaining, 3 + Math.floor(random() * 2)))) {
        used.add(tileKey(world, point.x, point.y));
        available.splice(available.indexOf(point), 1);
        nodes.push(node(nodes.length + 1, kind, point.x, point.y));
        remaining -= 1;
      }
    }
  }
  return nodes;
}

function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function bordersLand(world, { x, y }) {
  const step = world.tileSize;
  return [[step, 0], [-step, 0], [0, step], [0, -step]]
    .some(([dx, dy]) => tileAt(world, x + dx, y + dy) !== 'water');
}

function tileKey(world, x, y) {
  return Math.floor(y / world.tileSize) * world.width + Math.floor(x / world.tileSize);
}

function node(id, kind, x, y) {
  const { capacity } = RESOURCES[kind];
  return { id, kind, x, y, remaining: capacity, capacity, regrowAt: null, wobbleTimer: 0 };
}

export function dropMistglass(state, x, y) {
  state.resources.push(node(state.nextId++, 'mistglass', x, y));
}

export function dropItem(state, kind, count, x, y, expiresAt) {
  const resource = {
    id: state.nextId++, kind, x, y, remaining: count, capacity: count,
    regrowAt: null, wobbleTimer: 0, loose: true, expiresAt,
  };
  state.resources.push(resource);
  return resource;
}

export function dropInventoryStack(state, slot = state.inventory.selected) {
  const stack = takeStack(state.inventory, slot);
  if (!stack) return 'emptySlot';
  const { item, count, expiresAt } = stack;
  const { x, y } = dropPoint(state);
  const { id } = dropItem(state, item, count, x, y, expiresAt);
  state.events.push({ type: 'drop', id, item, count, x, y });
  return null;
}

function dropPoint(state) {
  const { x, y, facingX, facingY } = state.player;
  const heading = Math.atan2(facingY, facingX);
  for (let index = 0; index < 8; index += 1) {
    const angle = heading + index * Math.PI / 4;
    const point = { x: x + Math.cos(angle) * 42, y: y + Math.sin(angle) * 42 };
    if (isWalkable(state.world, point.x, point.y, 4) &&
        !state.buildings.some((building) => distanceBetween(building, point) < building.radius + 6) &&
        !state.resources.some((resource) => resource.remaining > 0 && distanceBetween(resource, point) < 14)) return point;
  }
  return { x, y };
}

export function gatherResource(state, resource) {
  if (!resource.loose && resource.kind === 'fish' &&
      !countItem(state.inventory, 'spear') && !countItem(state.inventory, 'glassSpear')) return 'needSpear';
  if (!addItem(state.inventory, resource.kind, 1, resource.expiresAt)) return 'inventoryFull';
  if (resource.expiresAt) resource.expiresAt = resource.expiresAt.slice(1);
  resource.remaining -= 1;
  resource.wobbleTimer = VISUAL_TIMING.gather;
  if (resource.remaining === 0) {
    const regrow = resource.loose ? null : RESOURCES[resource.kind].regrow;
    if (regrow !== null) resource.regrowAt = state.time.elapsed + regrow;
    else state.resources.splice(state.resources.indexOf(resource), 1);
  }
  const { id, kind, x, y } = resource;
  state.events.push({ type: 'gather', id, item: kind, kind, count: 1, x, y });
  return null;
}

export function regrowResources(state) {
  for (let index = state.resources.length - 1; index >= 0; index -= 1) {
    const resource = state.resources[index];
    if (resource.expiresAt?.[0] <= state.time.elapsed) {
      resource.expiresAt = resource.expiresAt.filter((deadline) => deadline > state.time.elapsed);
      resource.remaining = resource.expiresAt.length;
      if (!resource.remaining) state.resources.splice(index, 1);
    }
    if (resource.wobbleTimer > 0) resource.wobbleTimer = Math.max(0, resource.wobbleTimer - STEP);
    if (resource.regrowAt === null || resource.regrowAt > state.time.elapsed) continue;
    resource.remaining = resource.capacity;
    resource.regrowAt = null;
  }
}
