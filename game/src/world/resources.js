import { RESOURCES, STEP, VISUAL_TIMING } from '../config.js';
import { createRng } from '../rng.js';
import { tileAt, tileCenter } from './terrain.js';
import { addItem, countItem } from '../systems/inventory.js';

const starterNodes = [
  ['wood', -2, -1], ['wood', 1, -2], ['stone', 2, 0], ['stone', -3, 1],
  ['berries', 0, 2], ['reed', -1, 2],
];

export function generateResources(world, seed) {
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
      const kind = tileAt(world, point.x, point.y);
      if (kind === 'sand') shore.push(point);
      if (kind === 'grass' && Math.hypot(point.x - world.spawn.x, point.y - world.spawn.y) > 44) inland.push(point);
      if (kind === 'rock') rocks.push(point);
      if (kind === 'water' && bordersLand(world, point)) ponds.push(point);
    }
  }

  for (const [kind, choices] of Object.entries({
    wood: [...shore, ...inland], stone: [...rocks, ...inland], reed: [...shore],
    berries: [...inland], fish: ponds,
  })) {
    let remaining = RESOURCES[kind].count - nodes.filter((entry) => entry.kind === kind).length;
    while (remaining > 0 && choices.length > 0) {
      const index = Math.floor(random() * choices.length);
      const [point] = choices.splice(index, 1);
      const key = tileKey(world, point.x, point.y);
      if (used.has(key)) continue;
      used.add(key);
      nodes.push(node(nodes.length + 1, kind, point.x, point.y));
      remaining -= 1;
    }
  }
  return nodes;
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

export function gatherResource(state, resource) {
  if (resource.kind === 'fish' && countItem(state.inventory, 'spear') === 0) return 'needSpear';
  if (!addItem(state.inventory, resource.kind)) return 'inventoryFull';
  resource.remaining -= 1;
  resource.wobbleTimer = VISUAL_TIMING.gather;
  if (resource.remaining === 0) {
    const { regrow } = RESOURCES[resource.kind];
    if (regrow !== null) resource.regrowAt = state.time.elapsed + regrow;
    else state.resources.splice(state.resources.indexOf(resource), 1);
  }
  const { id, kind, x, y } = resource;
  state.events.push({ type: 'gather', id, item: kind, kind, count: 1, x, y });
  return null;
}

export function regrowResources(state) {
  for (const resource of state.resources) {
    if (resource.wobbleTimer > 0) resource.wobbleTimer = Math.max(0, resource.wobbleTimer - STEP);
    if (resource.regrowAt === null || resource.regrowAt > state.time.elapsed) continue;
    resource.remaining = resource.capacity;
    resource.regrowAt = null;
  }
}
