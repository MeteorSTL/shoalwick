import { RECIPES } from '../config.js';
import { exchangeItems } from './inventory.js';
import { nearbyStorageHut } from './storage.js';

export function craftHut(state) {
  return nearbyStorageHut(state, state.player);
}

export function canCraft(inventory, recipe, storage) {
  if (!Object.hasOwn(RECIPES, recipe)) return false;
  const { cost, item } = RECIPES[recipe];
  return exchangeItems(inventory, cost, item, false, storage) === null;
}

export function craft(state, recipe) {
  if (!Object.hasOwn(RECIPES, recipe)) return 'unknownRecipe';
  const { cost, item } = RECIPES[recipe];
  const failure = exchangeItems(state.inventory, cost, item, true, craftHut(state)?.storage);
  if (failure) return failure;
  state.events.push({ type: 'craft', item });
  return null;
}
