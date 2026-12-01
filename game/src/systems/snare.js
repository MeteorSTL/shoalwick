import { BUILDINGS, STEP } from '../config.js';
import { overlaps } from './building.js';

export function updateSnared(state, target) {
  if (target.snaredFor > 0) {
    target.snaredFor = Math.max(0, target.snaredFor - STEP);
    if (target.snaredFor > 1e-9) return true;
    target.snaredFor = 0;
  }
  const trap = state.buildings.find((entry) => entry.armed && overlaps(entry, target.x, target.y, target.radius));
  if (!trap) return false;
  trap.armed = false;
  target.snaredFor = BUILDINGS.snare.holdSeconds;
  state.events.push({ type: 'snared', id: trap.id, targetId: target.id, kind: target.kind, x: trap.x, y: trap.y });
  return true;
}
