// The hut's shared store (8 slots, +4 per attached Sea Chest), shown above the hotbar while open and in reach.
// Click a chest slot to take its stack; click a hotbar slot to stow that stack in the chest.

import { drawBrassPanel, drawItemIcon } from '../render/hud.js';

const SLOT = 48;
const GAP = 6;
const COLUMNS = 6;

/** Where the panel and each of its slots sit at the logical view size. */
export function chestLayout(view, chest) {
  const count = chest.storage.slots.length;
  const rows = Math.ceil(count / COLUMNS);
  const w = COLUMNS * SLOT + (COLUMNS - 1) * GAP + 24;
  const h = rows * SLOT + (rows - 1) * GAP + 60;
  // Docked under the camp-status card on the right, clear of the hotbar and its hint line.
  const x = view.width - w - 16;
  const y = 104;
  const slots = chest.storage.slots.map((_, index) => ({
    index,
    x: x + 12 + (index % COLUMNS) * (SLOT + GAP),
    y: y + 48 + Math.floor(index / COLUMNS) * (SLOT + GAP),
  }));
  return { x, y, w, h, slots };
}

/** The hut's AUTO-FUEL switch in the panel's top-right corner (huts only). */
function autoFuelSwitch(layout) {
  return { x: layout.x + layout.w - 108, y: layout.y + 8, w: 96, h: 20 };
}

/** Hit result for the AUTO-FUEL switch, distinct from any slot index. */
export const AUTO_FUEL_SWITCH = -2;

/**
 * The chest slot under (sx, sy), AUTO_FUEL_SWITCH on a hut's switch, `-1` for the panel's frame,
 * or null when the point is outside the panel.
 */
export function hitChestPanel(view, chest, sx, sy) {
  const layout = chestLayout(view, chest);
  if (sx < layout.x || sx > layout.x + layout.w || sy < layout.y || sy > layout.y + layout.h) return null;
  const toggle = autoFuelSwitch(layout);
  if (chest.kind === 'hut' && sx >= toggle.x && sx <= toggle.x + toggle.w && sy >= toggle.y && sy <= toggle.y + toggle.h) return AUTO_FUEL_SWITCH;
  const slot = layout.slots.find((entry) => sx >= entry.x && sx <= entry.x + SLOT && sy >= entry.y && sy <= entry.y + SLOT);
  return slot ? slot.index : -1;
}

export function drawChestPanel(ctx, view, chest) {
  const layout = chestLayout(view, chest);
  ctx.save();
  drawBrassPanel(ctx, layout.x, layout.y, layout.w, layout.h, 8);
  ctx.font = 'bold 15px Georgia, "Palatino Linotype", serif';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFD98A';
  ctx.fillText(chest.kind === 'hut' ? `HUT STORAGE · ${chest.storage.slots.length} SLOTS` : 'SEA CHEST', layout.x + 14, layout.y + 18);
  ctx.font = '12px "Trebuchet MS", "Segoe UI", sans-serif';
  ctx.fillStyle = '#CFE0DC';
  ctx.fillText('Click a slot to take · click the hotbar to stow', layout.x + 14, layout.y + 36);
  if (chest.kind === 'hut') {
    // AUTO-FUEL: fires and lanterns near the hut feed themselves driftwood from this store.
    const on = Boolean(chest.autoFuel);
    const toggle = autoFuelSwitch(layout);
    ctx.fillStyle = on ? 'rgba(126, 217, 135, 0.22)' : 'rgba(9, 18, 24, 0.85)';
    ctx.strokeStyle = on ? '#7ED987' : '#7C6340';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(toggle.x, toggle.y, toggle.w, toggle.h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.font = 'bold 11px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = on ? '#BFF5C4' : '#B9C4C0';
    ctx.fillText(`AUTO-FUEL ${on ? 'ON' : 'OFF'}`, toggle.x + toggle.w / 2, toggle.y + toggle.h / 2 + 1);
    ctx.textAlign = 'left';
  }

  for (const slot of layout.slots) {
    const stack = chest.storage.slots[slot.index];
    ctx.fillStyle = 'rgba(9, 18, 24, 0.85)';
    ctx.strokeStyle = '#7C6340';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(slot.x, slot.y, SLOT, SLOT, 6);
    ctx.fill();
    ctx.stroke();
    if (!stack) continue;
    drawItemIcon(ctx, stack.item, slot.x + SLOT / 2, slot.y + SLOT / 2 - 2, 26);
    ctx.font = 'bold 12px "Trebuchet MS", "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(6, 12, 18, 0.9)';
    ctx.strokeText(String(stack.count), slot.x + SLOT - 5, slot.y + SLOT - 8);
    ctx.fillStyle = '#FFE9B8';
    ctx.fillText(String(stack.count), slot.x + SLOT - 5, slot.y + SLOT - 8);
  }
  ctx.restore();
}

