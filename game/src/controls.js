// Turns one frame of raw input into simulation actions and HUD toggles while a run is in play.
// Keys: WASD move · LMB act/build · RMB act (on a hotbar slot: drop) · 1-7 or wheel select · C craft · E eat ·
// F stoke · T torch · Q lure · X drop the selected stack · Space dash · RMB with a spear selected: throw it.

import { BUILDINGS, ITEMS, SURVIVOR } from './config.js';
import { canPlaceBuilding } from './systems/building.js';
import { hitTestHud } from './render/hud.js';
import { screenToWorld } from './render/camera.js';
import { reachableChest } from './systems/storage.js';
import { nearbyLighthouse } from './systems/lighthouse.js';
import { AUTO_FUEL_SWITCH, hitChestPanel } from './ui/chestPanel.js';
import { createCampLog } from './ui/campLog.js';

/** Foods tried by E when the selected slot is not food: the most filling first. */
const FOOD_ORDER = ['cookedMeat', 'cookedFish', 'driedFish', 'berries', 'egg', 'meat', 'fish'];
/** Items a right-click throws instead of using. */
const THROWN = new Set(['spear', 'glassSpear']);
/** Seconds between repeated gathers or strikes while the left button is held. */
const HOLD_REPEAT = 0.3;

export function createControls() {
  return { craftOpen: false, holdTimer: 0, preview: null, chestId: null, log: createCampLog() };
}

/** The open chest while the keeper still stands within reach of it; closes it otherwise. */
export function openChest(controls, state) {
  const chest = controls.chestId === null ? null : reachableChest(state, controls.chestId);
  if (!chest) controls.chestId = null;
  return chest;
}

/** Follows the simulation's chestOpen events: clicking a chest opens it, clicking it again closes it. */
export function noteChestEvents(controls, events) {
  for (const event of events) {
    if (event.type === 'chestOpen') controls.chestId = controls.chestId === event.id ? null : event.id;
  }
}

/**
 * Reads `frame` (from drainInput) and the held pointer, returns the actions for the next step and
 * updates `controls` (craft drawer, build preview). `view` is the canvas's logical size.
 */
export function collectActions(controls, frame, input, state, camera, view, dt) {
  const actions = [];
  const { inventory } = state;
  const worldAt = (point) => screenToWorld(camera, point.x, point.y, view.width, view.height);

  for (const code of frame.pressed) {
    if (code.startsWith('Digit')) {
      const slot = Number(code.slice(5)) - 1;
      if (slot >= 0 && slot < inventory.slots.length) actions.push({ type: 'select', slot });
    } else if (code === 'KeyC' || code === 'Tab') {
      controls.craftOpen = !controls.craftOpen;
    } else if (code === 'KeyE') {
      actions.push(...eatActions(state));
    } else if (code === 'KeyF') {
      actions.push(...stokeActions(state));
    } else if (code === 'KeyT') {
      actions.push({ type: 'torch' });
    } else if (code === 'KeyQ' && input.pointer.inside) {
      const at = worldAt(input.pointer);
      actions.push({ type: 'bait', x: at.x, y: at.y });
    } else if (code === 'KeyX' && inventory.slots[inventory.selected]) {
      actions.push({ type: 'drop', slot: inventory.selected });
    } else if (code === 'Space') {
      actions.push({ type: 'dash' });
    }
  }

  if (frame.wheel !== 0) {
    const size = inventory.slots.length;
    actions.push({ type: 'select', slot: (inventory.selected + frame.wheel + size * 4) % size });
  }

  const kit = buildKitSelected(state);
  const chest = openChest(controls, state);
  for (const click of frame.clicks) {
    const inChest = chest ? hitChestPanel(view, chest, click.x, click.y) : null;
    if (inChest === AUTO_FUEL_SWITCH) {
      actions.push({ type: 'toggleAutoFuel', id: chest.id });
      continue;
    }
    if (inChest !== null) {
      const stack = inChest >= 0 ? chest.storage.slots[inChest] : null;
      if (stack) actions.push({ type: 'transfer', id: chest.id, direction: 'withdraw', slot: inChest, count: stack.count });
      continue;
    }
    const hit = hitTestHud(click.x, click.y, state, view.width, view.height, { craftOpen: controls.craftOpen });
    if (hit?.kind === 'slot' && click.button === 2) {
      // Right-click a hotbar slot to drop that stack at the keeper's feet.
      if (inventory.slots[hit.slot]) actions.push({ type: 'drop', slot: hit.slot });
    } else if (hit?.kind === 'slot' && chest && inventory.slots[hit.slot]) {
      actions.push({ type: 'transfer', id: chest.id, direction: 'deposit', slot: hit.slot, count: inventory.slots[hit.slot].count });
    } else if (hit?.kind === 'slot') actions.push({ type: 'select', slot: hit.slot });
    else if (hit?.kind === 'recipe') actions.push({ type: 'craft', recipe: hit.recipe });
    else if (hit) continue;
    else {
      const at = worldAt(click);
      const held = inventory.slots[inventory.selected]?.item;
      if (kit && click.button === 0) {
        const site = buildPreview(state, kit, at);
        actions.push({ type: 'build', item: kit, x: site.x, y: site.y });
      } else if (click.button === 2 && THROWN.has(held)) {
        // Right-click hurls the selected spear toward the cursor; walk over it to pick it back up.
        actions.push({ type: 'throw', x: at.x, y: at.y });
      } else actions.push(actionAt(state, at));
      controls.holdTimer = HOLD_REPEAT;
    }
  }

  // Holding the button keeps chopping, digging or striking toward the cursor.
  if (input.mouseDown && !kit && frame.clicks.length === 0) {
    controls.holdTimer -= dt;
    if (controls.holdTimer <= 0 && !hitTestHud(input.pointer.x, input.pointer.y, state, view.width, view.height, { craftOpen: controls.craftOpen })) {
      actions.push(actionAt(state, worldAt(input.pointer)));
      controls.holdTimer = HOLD_REPEAT;
    }
  }

  controls.preview = kit && input.pointer.inside ? buildPreview(state, kit, worldAt(input.pointer)) : null;
  return actions;
}

/** Pixels around the cursor that count as "on" a node, build or snared animal. */
const POINT_SLACK = 26;

/**
 * A click on something usable (a resource, a build, a snared animal) uses it; a click anywhere
 * else swings toward the cursor, so a strike never needs a pixel-perfect aim at a creature.
 */
export function actionAt(state, at) {
  const under = (entry, radius = 0) => Math.hypot(entry.x - at.x, entry.y - at.y) <= Math.max(POINT_SLACK, radius);
  const usable = state.resources.some((node) => node.remaining > 0 && under(node)) ||
    state.buildings.some((building) => under(building, building.radius)) ||
    (state.animals ?? []).some((animal) => animal.snaredFor > 0 && under(animal, animal.radius));
  return { type: usable ? 'interact' : 'strike', x: at.x, y: at.y };
}

/** The kit item in the selected slot, or null when the slot holds no buildable kit. */
export function buildKitSelected(state) {
  const slot = state.inventory.slots[state.inventory.selected];
  return slot && ITEMS[slot.item]?.building ? slot.item : null;
}

/** Ghost of the selected kit at the cursor, pulled within reach so the green/red tint is honest. */
export function buildPreview(state, item, at) {
  const { player } = state;
  const dx = at.x - player.x;
  const dy = at.y - player.y;
  const distance = Math.hypot(dx, dy);
  const reach = SURVIVOR.reach - 2;
  const scale = distance > reach ? reach / distance : 1;
  const x = player.x + dx * scale;
  const y = player.y + dy * scale;
  const kind = ITEMS[item].building;
  return { kind, item, x, y, valid: canPlaceBuilding(state, item, x, y), radius: BUILDINGS[kind].radius };
}

/** E: eat the selected food, else the most filling food in the bag, then reselect the old slot. */
function eatActions(state) {
  const { slots, selected } = state.inventory;
  const item = ITEMS[slots[selected]?.item];
  if (item?.hunger || item?.health) return [{ type: 'eat' }];
  for (const food of FOOD_ORDER) {
    const slot = slots.findIndex((entry) => entry?.item === food);
    if (slot >= 0) return [{ type: 'select', slot }, { type: 'eat' }, { type: 'select', slot: selected }];
  }
  return [{ type: 'eat' }];
}

/** F: beside the ruined lighthouse, pour materials into its repair; else feed the nearest fire or lantern. */
function stokeActions(state) {
  if (nearbyLighthouse(state)) return [{ type: 'repairLighthouse' }];
  const { player, inventory } = state;
  const wood = inventory.slots.findIndex((entry) => entry?.item === 'wood');
  let target = null;
  let best = SURVIVOR.reach;
  for (const building of state.buildings) {
    if (!BUILDINGS[building.kind].light) continue;
    const distance = Math.hypot(building.x - player.x, building.y - player.y);
    if (distance <= best) {
      best = distance;
      target = building;
    }
  }
  if (!target || wood < 0) return [{ type: 'interact', x: player.x + player.facingX * 30, y: player.y + player.facingY * 30 }];
  return [
    { type: 'select', slot: wood },
    { type: 'interact', x: target.x, y: target.y },
    { type: 'select', slot: inventory.selected },
  ];
}
