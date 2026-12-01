import { BUILDINGS } from '../config.js';
import { damageBuilding, overlaps } from './building.js';
import { damageCreature } from './combat.js';

export function triggerStakeBeds(state) {
  const { damage, cooldown, slowSeconds } = BUILDINGS.stakeBed;
  for (let index = state.buildings.length - 1; index >= 0; index -= 1) {
    const bed = state.buildings[index];
    if (bed.kind !== 'stakeBed' || bed.readyAt > state.time.elapsed) continue;
    const target = state.creatures.find((entry) => overlaps(bed, entry.x, entry.y, entry.radius));
    if (!target) continue;
    bed.readyAt = state.time.elapsed + cooldown;
    target.slowedFor = Math.max(target.slowedFor ?? 0, slowSeconds);
    const dealt = damageCreature(state, target, damage, 'stakeBed');
    state.events.push({ type: 'stakeHit', id: bed.id, targetId: target.id,
      kind: target.kind, x: bed.x, y: bed.y, damage: dealt });
    damageBuilding(state, bed, 1);
  }
}
