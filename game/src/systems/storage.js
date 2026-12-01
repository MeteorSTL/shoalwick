import { SURVIVOR } from '../config.js';
import { transferStack } from './inventory.js';

export function reachableChest(state, id) {
  const chest = state.buildings.find((building) => building.kind === 'chest' && building.id === id);
  if (!chest || Math.hypot(state.player.x - chest.x, state.player.y - chest.y) > SURVIVOR.reach) return null;
  return chest;
}

export function transferChest(state, { id, direction, slot, count = 1 }) {
  const chest = reachableChest(state, id);
  if (!chest) return 'chestOutOfReach';
  if (direction !== 'deposit' && direction !== 'withdraw') return 'invalidTransfer';
  const [source, target] = direction === 'deposit'
    ? [state.inventory, chest.storage]
    : [chest.storage, state.inventory];
  const item = source.slots[slot]?.item;
  const failure = transferStack(source, target, slot, count);
  if (failure) return failure;
  state.events.push({ type: 'transfer', id, direction, item, count, x: chest.x, y: chest.y });
  return null;
}
