import { ISLAND } from '../config.js';
import { createRng } from '../rng.js';

export function generateTerrain(seed) {
  const { width, height, tileSize } = ISLAND;
  const random = createRng(seed, 'terrain');
  const offset = random() * Math.PI * 2;
  const centerX = Math.floor(width / 2);
  const centerY = Math.floor(height / 2);
  const tiles = [];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const dx = (x - centerX) / 20;
      const dy = (y - centerY) / 14.5;
      const angle = Math.atan2(dy, dx);
      const edge = 1 + Math.sin(angle * 3 + offset) * 0.12 + Math.cos(angle * 5 - offset) * 0.065;
      const distance = Math.hypot(dx, dy) / edge;
      const ledge = Math.sin(x * 0.50 + offset) + Math.cos(y * 0.56 - offset);
      let kind = 'grass';
      if (distance >= 1) kind = 'water';
      else if (distance >= 0.82) kind = 'sand';
      else if (distance >= 0.33 && ledge > 1.48) kind = 'rock';
      tiles.push(kind);
    }
  }

  return {
    width, height, tileSize, tiles,
    spawn: tileCenter({ tileSize }, centerX, centerY),
  };
}

export function tileCenter(world, column, row) {
  return { x: (column + 0.5) * world.tileSize, y: (row + 0.5) * world.tileSize };
}

export function tileAt(world, x, y) {
  const column = Math.floor(x / world.tileSize);
  const row = Math.floor(y / world.tileSize);
  if (column < 0 || row < 0 || column >= world.width || row >= world.height) return 'water';
  return world.tiles[row * world.width + column] ?? 'water';
}

export function isWalkable(world, x, y, radius = 0) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(radius) || radius < 0) return false;
  for (let row = Math.floor((y - radius) / world.tileSize); row <= Math.floor((y + radius) / world.tileSize); row += 1) {
    for (let column = Math.floor((x - radius) / world.tileSize); column <= Math.floor((x + radius) / world.tileSize); column += 1) {
      if (tileAt(world, column * world.tileSize, row * world.tileSize) !== 'water') continue;
      const nearestX = Math.max(column * world.tileSize, Math.min(x, (column + 1) * world.tileSize));
      const nearestY = Math.max(row * world.tileSize, Math.min(y, (row + 1) * world.tileSize));
      if ((nearestX - x) ** 2 + (nearestY - y) ** 2 <= radius ** 2) return false;
    }
  }
  return true;
}
