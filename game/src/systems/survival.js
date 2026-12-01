import { BUILDINGS, ITEMS, RECOVERY, STEP, SURVIVOR, WARMTH } from '../config.js';
import { removeItem, selectedItem } from './inventory.js';

export function updateSurvival(state) {
  const { player } = state;
  player.hunger = Math.max(0, player.hunger - SURVIVOR.hungerPerSecond * STEP);
  player.warmth = Math.max(0, Math.min(player.maxWarmth, player.warmth + warmthRate(state) * STEP));

  const starvation = player.hunger === 0 ? SURVIVOR.starvationPerSecond : 0;
  const cold = player.warmth === 0 ? WARMTH.damagePerSecond : 0;
  player.health = Math.max(0, player.health - (starvation + cold) * STEP);
  if (player.health === 0) {
    die(state, starvation ? 'starvation' : 'cold');
    return;
  }
  if (player.hurtFor === 0 && player.hunger >= RECOVERY.minHunger && player.warmth >= RECOVERY.minWarmth) {
    const rate = recoveryRate(state);
    player.health = Math.min(SURVIVOR.maxHealth, player.health + rate * STEP);
  }
}

function recoveryRate(state) {
  const { player, creatures, animals, time } = state;
  if (player.shelterId === null) return RECOVERY.rate;
  const near = (foe) => Math.hypot(foe.x - player.x, foe.y - player.y) <= RECOVERY.threatRadius;
  if (time.phase === 'night' && !creatures.some(near) &&
      !animals.some((animal) => (animal.tellTimer > 0 || animal.chargeFor > 0) && near(animal))) return RECOVERY.restRate;
  return RECOVERY.shelterRate;
}

function warmthRate(state) {
  const { player, weather, time, buildings } = state;
  const hut = buildings.find((building) => building.kind === 'hut' &&
    Math.hypot(player.x - building.x, player.y - building.y) <= BUILDINGS.hut.shelterRadius);
  player.shelterId = hut?.id ?? null;
  if (hut) return WARMTH.shelterRate;
  let rate = WARMTH.ambientRate[time.phase];
  if (weather.kind === 'rain') rate -= WARMTH.rainCooling * weather.intensity;
  if (weather.kind === 'snow') rate -= WARMTH.snowCooling * weather.intensity;
  let heat = player.torchFuel > 0 ? WARMTH.sourceRate.torch : 0;
  for (const { x, y, kind, fuel } of buildings) {
    if (fuel <= 0 || Math.hypot(player.x - x, player.y - y) >= BUILDINGS[kind].light) continue;
    heat = Math.max(heat, WARMTH.sourceRate[kind]);
  }
  return rate + heat;
}

export function eat(state) {
  const { inventory, player } = state;
  const item = selectedItem(inventory);
  const food = ITEMS[item];
  if (!food?.hunger && !food?.health) return 'selectFood';
  const hunger = Math.min(food.hunger ?? 0, SURVIVOR.maxHunger - player.hunger);
  const health = Math.min(food.health ?? 0, SURVIVOR.maxHealth - player.health);
  if (hunger === 0 && health === 0) return food.hunger ? 'alreadyFull' : 'alreadyHealthy';
  removeItem(inventory, item);
  player.hunger += hunger;
  player.health += health;
  if (food.hunger) state.events.push({ type: 'eat', item, hunger });
  if (health > 0) state.events.push({ type: 'heal', item, amount: health, x: player.x, y: player.y });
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
