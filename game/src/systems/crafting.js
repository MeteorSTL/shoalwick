import { RECIPES } from '../config.js';
import { exchangeItems } from './inventory.js';

export function canCraft(inventory, recipe) {
  if (!Object.hasOwn(RECIPES, recipe)) return false;
  const { cost, item } = RECIPES[recipe];
  return exchangeItems(inventory, cost, item, false) === null;
}

export function craft(state, recipe) {
  if (!Object.hasOwn(RECIPES, recipe)) return 'unknownRecipe';
  const { cost, item } = RECIPES[recipe];
  const failure = exchangeItems(state.inventory, cost, item);
  if (failure) return failure;
  state.events.push({ type: 'craft', item });
  return null;
}
