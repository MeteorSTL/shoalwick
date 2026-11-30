import { ITEMS, STEP, SURVIVOR } from '../config.js';
import { removeItem, selectedItem } from './inventory.js';

export function updateSurvival(state) {
  const { player } = state;
  player.hunger = Math.max(0, player.hunger - SURVIVOR.hungerPerSecond * STEP);
  if (player.hunger === 0) {
    player.health = Math.max(0, player.health - SURVIVOR.starvationPerSecond * STEP);
    if (player.health === 0) die(state, 'starvation');
  }
}

export function eat(state) {
  const { inventory, player } = state;
  const item = selectedItem(inventory);
  const food = ITEMS[item];
  if (!food?.hunger) return 'selectFood';
  if (player.hunger >= SURVIVOR.maxHunger && (!food.health || player.health >= SURVIVOR.maxHealth)) return 'alreadyFull';
  removeItem(inventory, item);
  player.hunger = Math.min(SURVIVOR.maxHunger, player.hunger + food.hunger);
  player.health = Math.min(SURVIVOR.maxHealth, player.health + (food.health ?? 0));
  state.events.push({ type: 'eat', item });
  return null;
}

export function lightTorch(state) {
  if (state.player.torchFuel > 0) return 'torchAlreadyLit';
  if (!removeItem(state.inventory, 'torch')) return 'needTorch';
  state.player.torchFuel = SURVIVOR.torchDuration;
  state.events.push({ type: 'torch' });
  return null;
}

export function damagePlayer(state, amount, cause) {
  const { player } = state;
  if (player.hurtFor > 0 || state.status !== 'playing') return false;
  player.health = Math.max(0, player.health - amount);
  player.hurtFor = SURVIVOR.hitImmunity;
  state.events.push({ type: 'damage', amount, cause });
  if (player.health === 0) die(state, cause);
  return true;
}

function die(state, cause) {
  state.status = 'dead';
  state.deathCause = cause;
  state.player.moving = false;
  state.player.vx = 0;
  state.player.vy = 0;
  state.events.push({ type: 'death', cause });
}
