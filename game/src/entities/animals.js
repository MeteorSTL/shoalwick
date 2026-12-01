import { STEP, WILDLIFE } from '../config.js';
import { createRng } from '../rng.js';
import { isWalkable, tileAt, tileCenter } from '../world/terrain.js';
import { overlaps, updateSnared } from '../systems/building.js';
import { moveBody } from './player.js';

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
          animals.some((entry) => Math.hypot(entry.x - point.x, entry.y - point.y) < 65)) continue;
      const angle = random() * Math.PI * 2;
      animals.push({
        id: state.nextId++, kind, ...point, homeX: point.x, homeY: point.y, angle,
        radius: spec.radius, health: spec.health, maxHealth: spec.health, hitTimer: 0,
        snaredFor: 0, aiState: 'wander', turnAt: state.time.elapsed + 2,
      });
      missing -= 1;
    }
  }
}

export function updateAnimals(state) {
  for (const animal of state.animals) {
    animal.hitTimer = Math.max(0, animal.hitTimer - STEP);
    if (updateSnared(state, animal)) {
      animal.aiState = 'snared';
      continue;
    }
    const spec = WILDLIFE[animal.kind];
    const awayX = animal.x - state.player.x;
    const awayY = animal.y - state.player.y;
    const fleeing = Math.hypot(awayX, awayY) < 93;
    animal.aiState = fleeing ? 'flee' : 'wander';
    if (fleeing) {
      animal.angle = Math.atan2(awayY, awayX);
    } else if (Math.hypot(animal.homeX - animal.x, animal.homeY - animal.y) > 106) {
      animal.angle = Math.atan2(animal.homeY - animal.y, animal.homeX - animal.x);
    } else if (state.time.elapsed >= animal.turnAt) {
      const random = createRng(state.seed, `wander:${animal.id}:${state.time.tick}`);
      animal.angle += (random() - 0.5) * Math.PI * 1.45;
      animal.turnAt = state.time.elapsed + 1.4 + random() * 2.1;
    }
    const distance = (fleeing ? spec.flee : spec.pace) * STEP;
    const dx = Math.cos(animal.angle) * distance;
    const dy = Math.sin(animal.angle) * distance;
    if (moveBody(state, animal, dx, dy) || moveBody(state, animal, -dy, dx)) continue;
    moveBody(state, animal, dy, -dx);
  }
}
