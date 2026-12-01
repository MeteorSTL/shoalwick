// Weathered brass & slate nautical HUD: vitals, day/night dial, fire card, 7-slot hotbar, craft drawer.

import { INVENTORY_SLOTS, ITEMS, RECIPES, SURVIVOR } from '../config.js';
import { canCraft } from '../systems/crafting.js';
import { countItem } from '../systems/inventory.js';
import { circ, ell, line, poly, rrect } from './shapes.js';

const FONT_SERIF = 'Georgia, "Palatino Linotype", serif';
const FONT_UI = 'bold "Trebuchet MS", "Segoe UI", sans-serif';

const RECIPE_HINTS = {
  campfire: 'Light + Cook',
  torch: 'Mobile Light',
  spear: 'Long-Reach Strike',
  palisade: 'Blocks Threats',
  lantern: 'Wide Safe Light',
  dryingRack: 'Dries Raw Fish',
  hut: 'Shelter + Warmth',
  snare: 'Roots Threats',
  stakeBed: 'Damages + Slows',
  spikes: 'Damages + Slows',
  poultice: 'Restores Health',
  kelpPoultice: 'Restores Health',
  chest: 'Stores Supplies',
  pen: 'Houses Livestock',
};

const CRAFT_GROUPS = [
  { key: 'shelter', label: 'SHELTER & LIGHT' },
  { key: 'defense', label: 'TRAPS & DEFENSE' },
  { key: 'supplies', label: 'TOOLS & SUPPLIES' },
];

export function drawBrassPanel(ctx, x, y, w, h, radius = 8) {
  ctx.save();
  rrect(ctx, x, y, w, h, radius, 'rgba(13, 23, 31, 0.90)', '#BA8D4B', 2);
  rrect(ctx, x + 2, y + 2, w - 4, h - 4, Math.max(2, radius - 2), null, 'rgba(6, 10, 14, 0.85)', 1);
  for (const [cx, cy] of [[x + 6, y + 6], [x + w - 6, y + 6], [x + 6, y + h - 6], [x + w - 6, y + h - 6]]) {
    circ(ctx, cx, cy, 1.7, '#E6C27A');
  }
  ctx.restore();
}

export function drawItemIcon(ctx, item, cx, cy, size = 28) {
  const s = size / 28;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  switch (item) {
    case 'wood':
      ctx.rotate(-0.4);
      rrect(ctx, -11, -4, 22, 8, 3, '#916B47', '#3B2614', 1.5);
      ell(ctx, 10, 0, 2.2, 3.6, 0, '#CFAF86');
      break;
    case 'stone':
      poly(ctx, [[-10, 4], [-7, -7], [3, -9], [10, -1], [7, 8], [-5, 8]], '#6B7785', '#21272E', 1.5);
      poly(ctx, [[-6, -6], [3, -8], [6, -2], [-1, -1]], '#9AA7B5');
      break;
    case 'reed':
      ctx.lineCap = 'round';
      for (const ox of [-5, 0, 5]) {
        ctx.strokeStyle = '#89A35B'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(ox, 10); ctx.quadraticCurveTo(ox + 2, 0, ox + 3, -9); ctx.stroke();
        ell(ctx, ox + 3, -8, 1.8, 3.4, 0.2, '#D4BE78');
      }
      break;
    case 'berries':
      ell(ctx, -4, -5, 6, 3.5, -0.5, '#396348');
      ell(ctx, 5, -5, 6, 3.5, 0.5, '#396348');
      for (const [bx, by] of [[-5, 2], [4, 2], [0, -1], [0, 6]]) {
        circ(ctx, bx, by, 4, '#E64545', '#521515', 1.1);
        circ(ctx, bx - 1.2, by - 1.2, 1.1, '#FFC2C2');
      }
      break;
    case 'fish':
    case 'cookedFish':
    case 'driedFish': {
      const body = item === 'cookedFish' ? '#E39A4B' : item === 'driedFish' ? '#A4BCC4' : '#7BC4D4';
      const fin = item === 'cookedFish' ? '#A3581E' : item === 'driedFish' ? '#5E7782' : '#3C7F91';
      ctx.rotate(-0.35);
      poly(ctx, [[-7, 0], [-13, -5], [-13, 5]], fin);
      ell(ctx, 1, 0, 10, 5.2, 0, body, '#1E2C36', 1.4);
      circ(ctx, 7, -1, 1.3, '#131D24');
      if (item === 'cookedFish') {
        line(ctx, -2, -3.5, -1, 3.5, '#733710', 1.3);
        line(ctx, 2, -3.5, 3, 3.5, '#733710', 1.3);
      }
      break;
    }
    case 'mistglass':
      poly(ctx, [[0, -11], [7, -2], [4, 9], [-5, 8], [-8, -3]], '#6AE6DA', '#154B52', 1.4);
      poly(ctx, [[0, -9], [3, 0], [-2, 0]], '#DCFFFC');
      break;
    case 'egg':
      ell(ctx, 0, 1, 6.5, 8.5, 0.1, '#F5EFE0', '#7D6E56', 1.4);
      ell(ctx, -2, -2, 2, 3, 0.1, '#FFFFFF');
      break;
    case 'meat':
    case 'cookedMeat':
      ell(ctx, 0, 0, 9.5, 6.2, -0.3, item === 'cookedMeat' ? '#B8622E' : '#CC544B', '#4A1D19', 1.4);
      circ(ctx, 3, -1, 2.5, item === 'cookedMeat' ? '#E8C59B' : '#F2E2CC');
      break;
    case 'torch':
      ctx.rotate(0.45);
      ctx.lineCap = 'round';
      line(ctx, 0, 11, 0, -2, '#7A5430', 3.5);
      circ(ctx, 0, -5, 5, '#F28627');
      circ(ctx, 0, -6, 2.8, '#FFE484');
      break;
    case 'spear':
      ctx.rotate(-0.7);
      ctx.lineCap = 'round';
      line(ctx, -11, 0, 6, 0, '#855C36', 2.8);
      poly(ctx, [[13, 0], [4, -4.5], [6, 0], [4, 4.5]], '#E4EFF5', '#2B3A45', 1.2);
      break;
    case 'campfireKit':
    case 'campfire':
      line(ctx, -8, 7, 8, 2, '#6B4829', 3.2);
      line(ctx, 8, 7, -8, 2, '#6B4829', 3.2);
      ctx.fillStyle = '#F27D24';
      ctx.beginPath(); ctx.moveTo(-7, 4); ctx.quadraticCurveTo(-8, -6, 0, -11); ctx.quadraticCurveTo(8, -6, 7, 4); ctx.fill();
      ctx.fillStyle = '#FFE484';
      ctx.beginPath(); ctx.moveTo(-3.5, 4); ctx.quadraticCurveTo(-4, -2, 0, -6); ctx.quadraticCurveTo(4, -2, 3.5, 4); ctx.fill();
      break;
    case 'palisadeKit':
    case 'palisade':
      for (const px of [-7, 0, 7]) poly(ctx, [[px - 3, 9], [px - 3, -4], [px, -10], [px + 3, -4], [px + 3, 9]], '#8A6340', '#332011', 1.2);
      line(ctx, -10, 1, 10, 1, '#D1B88C', 1.8);
      break;
    case 'lanternKit':
    case 'lantern':
      ctx.strokeStyle = '#2B3540'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-5, 10); ctx.lineTo(-5, -8); ctx.quadraticCurveTo(-5, -12, 3, -10); ctx.stroke();
      rrect(ctx, -1, -7, 8, 10, 2, '#FFF0A8', '#C4944E', 1.5);
      break;
    case 'dryingRackKit':
    case 'dryingRack':
      line(ctx, -10, 9, -7, -7, '#7D5A38', 2.4);
      line(ctx, 10, 9, 7, -7, '#7D5A38', 2.4);
      line(ctx, -9, -6, 9, -6, '#7D5A38', 2.4);
      ell(ctx, -3, 1, 2.2, 4.5, 0, '#8FB4C2');
      ell(ctx, 3, 1, 2.2, 4.5, 0, '#8FB4C2');
      break;
    case 'hutKit':
    case 'hut':
      ctx.fillStyle = '#6E4C2F'; ctx.fillRect(-8, -1, 16, 10);
      ctx.fillStyle = '#20150D'; ctx.fillRect(-3, 2, 6, 7);
      poly(ctx, [[-11, 0], [0, -10], [11, 0]], '#B59D69', '#382414', 1.4);
      break;
    case 'snareKit':
    case 'snare':
      ell(ctx, 0, 1, 9.5, 6.5, 0, null, '#D4B982', 2.2);
      circ(ctx, 0, 1, 5.5, null, '#B88B4A', 1.6);
      break;
    case 'stakeBedKit':
    case 'stakeBed':
    case 'spikesKit':
    case 'spikes':
      rrect(ctx, -10, -5, 20, 12, 2, '#5E4228', '#2A1B0E', 1.2);
      for (const sx of [-6, 0, 6]) {
        poly(ctx, [[sx - 2.4, 3], [sx, -8], [sx + 2.4, 3]], '#A87E52', '#2E1D0E', 1);
      }
      break;
    case 'poultice':
    case 'kelpPoultice':
      ell(ctx, 0, 1, 9, 8, 0, '#3D7D58', '#173824', 1.4);
      line(ctx, -7, 1, 7, 1, '#DEC078', 2);
      ctx.fillStyle = '#ED584A';
      ctx.fillRect(-1.6, -4, 3.2, 8.5);
      ctx.fillRect(-4.2, -1.3, 8.4, 3.2);
      break;
    case 'chestKit':
    case 'chest':
      rrect(ctx, -9, -6, 18, 13, 2, '#7A5230', '#2E1D0E', 1.4);
      line(ctx, -9, 0, 9, 0, '#D9B15E', 1.8);
      ctx.fillStyle = '#F2CE74'; ctx.fillRect(-2, -2, 4, 4);
      break;
    case 'penKit':
    case 'pen':
      ctx.strokeStyle = '#8C6642'; ctx.lineWidth = 2; ctx.strokeRect(-9, -7, 18, 14);
      ctx.fillStyle = '#5C3D22';
      for (const [x, y] of [[-9, -7], [9, -7], [-9, 7], [9, 7]]) ctx.fillRect(x - 1.8, y - 1.8, 3.6, 3.6);
      break;
    default:
      break;
  }
  ctx.restore();
}

function buildCraftRows(x, topY, w) {
  const all = Object.keys(RECIPES);
  const grouped = CRAFT_GROUPS.map((g) => ({
    label: g.label,
    ids: all.filter((id) => (RECIPES[id].group || 'supplies') === g.key),
  }));

  const totalRecipes = all.length;
  const rowH = totalRecipes > 10 ? 32 : totalRecipes > 7 ? 36 : 44;
  const groupH = 16;
  const headerH = 26;
  const rows = [];
  const recipeIds = [];
  const recipeRects = {};
  let y = topY + headerH;

  for (const g of grouped) {
    if (!g.ids.length) continue;
    rows.push({ kind: 'header', label: g.label, x: x + 10, y, w: w - 20, h: groupH });
    y += groupH;
    for (const id of g.ids) {
      const rect = { kind: 'recipe', id, x: x + 10, y, w: w - 20, h: rowH };
      rows.push(rect);
      recipeIds.push(id);
      recipeRects[id] = rect;
      y += rowH;
    }
  }

  return { x, y: topY, w, h: (y - topY) + 8, headerH, rowH, groupH, rows, recipeIds, recipeRects };
}

export function getHudLayout(viewWidth, viewHeight, state) {
  const slotSize = 54;
  const slotGap = 6;
  const hotbarW = INVENTORY_SLOTS * slotSize + (INVENTORY_SLOTS - 1) * slotGap + 18;
  const hotbarH = slotSize + 18;
  const hotbarX = Math.round((viewWidth - hotbarW) * 0.5);
  const hotbarY = viewHeight - hotbarH - 14;

  const hasWarmth = typeof state?.player?.warmth === 'number';
  const vitals = { x: 16, y: 14, w: 252, h: hasWarmth ? 108 : 80 };
  const clock = { x: Math.round((viewWidth - 266) * 0.5), y: 14, w: 266, h: 60 };
  const camp = { x: viewWidth - 258, y: 14, w: 242, h: 78 };
  const craft = buildCraftRows(16, vitals.y + vitals.h + 8, 382);

  const slots = Array.from({ length: INVENTORY_SLOTS }, (_, i) => ({
    index: i, x: hotbarX + 9 + i * (slotSize + slotGap), y: hotbarY + 9, w: slotSize, h: slotSize,
  }));

  return { vitals, clock, camp, hotbar: { x: hotbarX, y: hotbarY, w: hotbarW, h: hotbarH }, slots, craft };
}

export function hitTestHud(sx, sy, state, viewWidth, viewHeight, ui = {}) {
  const layout = getHudLayout(viewWidth, viewHeight, state);
  for (const s of layout.slots) {
    if (sx >= s.x && sx <= s.x + s.w && sy >= s.y && sy <= s.y + s.h) return { kind: 'slot', slot: s.index };
  }
  if (ui.craftOpen) {
    const c = layout.craft;
    if (sx >= c.x && sx <= c.x + c.w && sy >= c.y && sy <= c.y + c.h) {
      for (const row of c.rows) {
        if (row.kind === 'recipe' && sy >= row.y && sy <= row.y + row.h) return { kind: 'recipe', recipe: row.id };
      }
      return { kind: 'panel' };
    }
  }
  return null;
}

function drawVitalBar(ctx, x, y, w, label, value, maxVal, top, bot, kind) {
  const ratio = Math.max(0, Math.min(1, value / Math.max(1, maxVal)));
  const bx = x + 78;
  const bw = w - 84;
  ctx.save();
  if (kind === 'heart') {
    ctx.fillStyle = '#E65345';
    ctx.beginPath();
    ctx.arc(x + 6, y + 6, 4, 0, Math.PI * 2);
    ctx.arc(x + 12, y + 6, 4, 0, Math.PI * 2);
    ctx.moveTo(x + 2, y + 7.5); ctx.lineTo(x + 9, y + 15); ctx.lineTo(x + 16, y + 7.5);
    ctx.fill();
  } else if (kind === 'hunger') {
    ell(ctx, x + 10, y + 8.5, 6.5, 4, 0, '#E89B38');
    poly(ctx, [[x + 4, y + 8.5], [x, y + 4.5], [x, y + 12.5]], '#E89B38');
  } else {
    ctx.fillStyle = '#62B8D9';
    ctx.beginPath();
    ctx.moveTo(x + 9, y + 1); ctx.quadraticCurveTo(x + 16, y + 9, x + 9, y + 15); ctx.quadraticCurveTo(x + 2, y + 9, x + 9, y + 1);
    ctx.fill();
  }

  ctx.font = `12px ${FONT_UI}`;
  ctx.fillStyle = '#E8DCC2';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 21, y + 9);

  rrect(ctx, bx, y, bw, 17, 4, '#080F14', '#735832', 1.2);
  if (ratio > 0) {
    const g = ctx.createLinearGradient(bx, y, bx, y + 17);
    g.addColorStop(0, top); g.addColorStop(1, bot);
    rrect(ctx, bx + 1, y + 1, Math.max(4, (bw - 2) * ratio), 15, 3, g);
  }
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(7, 12, 16, 0.9)';
  const num = `${Math.ceil(value)} / ${maxVal}`;
  ctx.strokeText(num, bx + bw * 0.5, y + 9);
  ctx.fillStyle = '#FFF7E6';
  ctx.fillText(num, bx + bw * 0.5, y + 9);
  ctx.restore();
}

function drawVitalsPanel(ctx, state, rect) {
  drawBrassPanel(ctx, rect.x, rect.y, rect.w, rect.h);
  const p = state.player;
  drawVitalBar(ctx, rect.x + 12, rect.y + 15, rect.w - 24, 'HEALTH', p.health, SURVIVOR.maxHealth, '#ED584A', '#B52B22', 'heart');
  drawVitalBar(ctx, rect.x + 12, rect.y + 44, rect.w - 24, 'HUNGER', p.hunger, SURVIVOR.maxHunger, '#F2A944', '#C4711D', 'hunger');
  if (typeof p.warmth === 'number') {
    const maxW = p.maxWarmth || 100;
    const cold = p.warmth < maxW * 0.35;
    drawVitalBar(ctx, rect.x + 12, rect.y + 73, rect.w - 24, 'WARMTH', p.warmth, maxW, cold ? '#68C2E8' : '#F0B85A', cold ? '#2F7BA3' : '#C97B2A', 'warmth');
  }
}

function drawClockPanel(ctx, state, rect) {
  drawBrassPanel(ctx, rect.x, rect.y, rect.w, rect.h);
  const { day, phase, cycleProgress } = state.time;
  const weather = (state.weather?.kind || 'clear').toUpperCase();
  const isNight = phase === 'night' || phase === 'dawn';

  ctx.save();
  ctx.strokeStyle = '#99753E'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(rect.x + 34, rect.y + 38, 17, Math.PI, 0); ctx.stroke();
  const a = Math.PI + cycleProgress * Math.PI;
  circ(ctx, rect.x + 34 + Math.cos(a) * 17, rect.y + 38 + Math.sin(a) * 17, 4.4, isNight ? '#C8E6F7' : '#FFD166');

  ctx.font = `bold 16px ${FONT_SERIF}`;
  ctx.fillStyle = phase === 'night' ? '#9EE6E0' : phase === 'dusk' ? '#FFBE78' : '#FFF2D6';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(`DAY ${day} · ${phase.toUpperCase()}`, rect.x + 62, rect.y + 20);

  ctx.font = `11px ${FONT_UI}`;
  ctx.fillStyle = weather === 'SNOW' ? '#D9F2FF' : weather === 'RAIN' ? '#6CC4E0' : weather === 'FOG' ? '#7FE0D4' : '#E8C574';
  ctx.fillText(`WEATHER: ${weather}`, rect.x + 62, rect.y + 40);

  ctx.fillStyle = '#091118';
  ctx.fillRect(rect.x + 14, rect.y + rect.h - 9, rect.w - 28, 3);
  ctx.fillStyle = isNight ? '#69D4C9' : '#E8AE4F';
  ctx.fillRect(rect.x + 14, rect.y + rect.h - 9, (rect.w - 28) * Math.max(0, Math.min(1, cycleProgress)), 3);
  ctx.restore();
}

function drawCampStatusPanel(ctx, state, rect) {
  drawBrassPanel(ctx, rect.x, rect.y, rect.w, rect.h);
  let best = null;
  let bestR = -1;
  for (const b of state.buildings) {
    if (b.kind !== 'campfire' && b.kind !== 'lantern') continue;
    const r = b.maxFuel > 0 ? b.fuel / b.maxFuel : 0;
    if (r > bestR) { bestR = r; best = b; }
  }

  ctx.save();
  const bx = rect.x + 12;
  const by = rect.y + 13;
  const bw = rect.w - 24;
  ctx.font = `12px ${FONT_UI}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';

  if (best && bestR > 0) {
    const pct = Math.round(bestR * 100);
    ctx.fillStyle = pct < 25 ? '#FF7B54' : '#FFE099';
    ctx.fillText(`${best.kind === 'lantern' ? 'LANTERN' : 'FIRE'} FUEL: ${pct}%`, bx, by + 6);
    rrect(ctx, bx, by + 16, bw, 10, 3, '#080F14', '#735832', 1);
    rrect(ctx, bx + 1, by + 17, Math.max(3, (bw - 2) * bestR), 8, 2, pct < 25 ? '#E8563A' : '#F2A33C');
  } else if (state.player.torchFuel > 0) {
    const pct = Math.round((state.player.torchFuel / SURVIVOR.torchDuration) * 100);
    ctx.fillStyle = '#FFD074';
    ctx.fillText(`TORCH LIT: ${pct}%`, bx, by + 6);
    rrect(ctx, bx, by + 16, bw, 10, 3, '#080F14');
    rrect(ctx, bx + 1, by + 17, Math.max(3, (bw - 2) * (pct / 100)), 8, 2, '#FFC857');
  } else {
    ctx.fillStyle = state.time.phase === 'day' ? '#B9C7CE' : '#FF846B';
    ctx.fillText(state.time.phase === 'day' ? 'CAMP: NO FIRE BUILT' : 'WARNING: LIGHT A FIRE!', bx, by + 12);
  }

  ctx.font = `11px ${FONT_UI}`;
  ctx.fillStyle = '#A8BCC7';
  ctx.fillText('WASD Move · LMB Act/Strike · Q Bait', bx, rect.y + 52);
  ctx.fillText('C Craft · F Stoke · E Eat · T Torch', bx, rect.y + 66);
  ctx.restore();
}

function getSelectedHint(slot, elapsed) {
  if (!slot) return 'Empty Slot — Gather Driftwood, Stone, Reed, Berries & Fish';
  const def = ITEMS[slot.item];
  const name = `${def?.label || slot.item} (${slot.count})`;
  if (def?.building) return `${name} — Click Ground to Place`;
  if (slot.item === 'wood') return `${name} — [F] Stoke Fire · [C] Craft`;
  if (slot.item === 'fish') {
    const exp = slot.expiresAt?.[0];
    const left = exp === undefined ? '' : ` · Spoils in ${Math.max(0, Math.ceil(exp - elapsed))}s`;
    return `${name} — Cook at Fire · [Q] Bait · [E] Eat${left}`;
  }
  if (slot.item === 'meat') return `${name} — Click Fire to Cook · [E] Eat`;
  if (slot.item === 'torch') return `${name} — Press [T] to Light Torch`;
  if (def?.health && !def?.hunger) return `${name} — Press [E] to Heal (+${def.health} Health)`;
  if (def?.hunger) {
    const heal = def.health ? ` · +${def.health} Health` : '';
    return `${name} — Press [E] to Eat (+${def.hunger} Hunger${heal})`;
  }
  if (slot.item === 'spear') return `${name} — Equipped (LMB to Strike)`;
  return `${name} — Press [C] to Craft`;
}

function drawHotbar(ctx, state, layout) {
  const { hotbar, slots } = layout;
  const sel = state.inventory.slots[state.inventory.selected];
  const hint = getSelectedHint(sel, state.time.elapsed);

  ctx.save();
  ctx.font = `12px ${FONT_UI}`;
  const tw = Math.min(hotbar.w, ctx.measureText(hint).width + 26);
  rrect(ctx, Math.round(hotbar.x + (hotbar.w - tw) * 0.5), hotbar.y - 26, tw, 22, 6, 'rgba(11,20,27,0.86)', '#9E7941', 1.4);
  ctx.fillStyle = '#F5E7C8';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(hint, hotbar.x + hotbar.w * 0.5, hotbar.y - 15);
  ctx.restore();

  drawBrassPanel(ctx, hotbar.x, hotbar.y, hotbar.w, hotbar.h, 10);
  for (const s of slots) {
    const entry = state.inventory.slots[s.index];
    const active = state.inventory.selected === s.index;
    ctx.save();
    rrect(ctx, s.x, s.y, s.w, s.h, 6, active ? 'rgba(64,52,28,0.92)' : 'rgba(9,16,22,0.88)', active ? '#FFD375' : '#57462C', active ? 2.4 : 1.3);
    ctx.font = `10px ${FONT_UI}`;
    ctx.fillStyle = active ? '#FFE099' : '#7E8E99';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(String(s.index + 1), s.x + 5, s.y + 4);

    if (entry && entry.count > 0) {
      drawItemIcon(ctx, entry.item, s.x + s.w * 0.5, s.y + s.h * 0.5 - 1, 30);
      if (entry.item === 'fish' && entry.expiresAt?.length > 0) {
        const now = Number.isFinite(state.inventory.elapsed) ? state.inventory.elapsed : state.time.elapsed;
        const ratio = Math.max(0, Math.min(1, (entry.expiresAt[0] - now) / (ITEMS.fish.spoilAfter || 66)));
        const bw = s.w - 14;
        ctx.fillStyle = 'rgba(6,10,14,0.8)'; ctx.fillRect(s.x + 7, s.y + s.h - 7, bw, 3);
        ctx.fillStyle = ratio < 0.3 ? '#EB6054' : ratio < 0.6 ? '#E8AE4F' : '#7DD4E0';
        ctx.fillRect(s.x + 7, s.y + s.h - 7, Math.max(2, bw * ratio), 3);
      }
      ctx.font = `12px ${FONT_UI}`;
      ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(7,12,16,0.95)';
      ctx.strokeText(String(entry.count), s.x + s.w - 4, s.y + s.h - 3);
      ctx.fillStyle = '#FFF7E2';
      ctx.fillText(String(entry.count), s.x + s.w - 4, s.y + s.h - 3);
    }
    ctx.restore();
  }
}

function drawCraftDrawer(ctx, state, rect) {
  drawBrassPanel(ctx, rect.x, rect.y, rect.w, rect.h);
  const tight = rect.rowH <= 34;
  ctx.save();
  ctx.font = `bold 13px ${FONT_SERIF}`;
  ctx.fillStyle = '#FFE4A8';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('CRAFT & BUILD  [C]', rect.x + 14, rect.y + 15);

  for (const row of rect.rows) {
    if (row.kind === 'header') {
      ctx.font = `10px ${FONT_UI}`;
      ctx.fillStyle = '#D9B166';
      ctx.textAlign = 'left';
      ctx.fillText(row.label, row.x + 4, row.y + row.h * 0.5 + 1);
      line(ctx, row.x + ctx.measureText(row.label).width + 10, row.y + row.h * 0.5 + 1, row.x + row.w - 2, row.y + row.h * 0.5 + 1, 'rgba(186,141,75,0.35)', 1);
      continue;
    }
    const id = row.id;
    const recipe = RECIPES[id];
    const ok = canCraft(state.inventory, id);
    const bh = row.h - 4;
    const y = row.y;
    rrect(ctx, row.x, y, row.w, bh, 5, ok ? 'rgba(34,56,46,0.88)' : 'rgba(18,28,36,0.78)', ok ? '#7EC98A' : '#3E4C57', 1.1);
    drawItemIcon(ctx, recipe.item, row.x + 18, y + bh * 0.5, tight ? 19 : 22);

    ctx.font = `${tight ? 11 : 12}px ${FONT_UI}`;
    ctx.fillStyle = ok ? '#FFF5DC' : '#9AAAB5';
    ctx.textAlign = 'left';
    ctx.fillText(recipe.label, row.x + 38, y + (tight ? 9.5 : 11.5));
    ctx.font = `${tight ? 9 : 10}px ${FONT_UI}`;
    ctx.fillStyle = '#9BB2BD';
    ctx.fillText(RECIPE_HINTS[id] || '', row.x + 38, y + (tight ? 20.5 : 23.5));

    const costList = Object.entries(recipe.cost);
    const stacked = costList.length >= 3;
    const pillH = stacked ? 13 : tight ? 17 : 19;
    ctx.font = `${stacked || tight ? 9.5 : 10.5}px ${FONT_UI}`;
    const drawPillRow = (entries, py) => {
      let cx = row.x + row.w - 6;
      for (const [mat, need] of entries.slice().reverse()) {
        const have = countItem(state.inventory, mat);
        const tag = mat === 'mistglass' ? 'Glass' : mat.charAt(0).toUpperCase() + mat.slice(1);
        const txt = `${tag} ${have}/${need}`;
        const pw = Math.ceil(ctx.measureText(txt).width) + (stacked ? 8 : 10);
        const px = cx - pw;
        rrect(ctx, px, py, pw, pillH, 3.5, have >= need ? 'rgba(30,62,42,0.9)' : 'rgba(66,26,26,0.88)',
          have >= need ? 'rgba(126,206,140,0.7)' : 'rgba(232,118,108,0.65)', 1);
        ctx.textAlign = 'center';
        ctx.fillStyle = have >= need ? '#96F0A6' : '#F5938A';
        ctx.fillText(txt, px + pw * 0.5, py + pillH * 0.5 + 0.5);
        cx = px - 4;
      }
    };
    if (stacked) {
      drawPillRow(costList.slice(0, 2), y + 1.5);
      drawPillRow(costList.slice(2), y + pillH + 2.5);
    } else {
      drawPillRow(costList, y + Math.round((bh - pillH) * 0.5));
    }
  }
  ctx.restore();
}

function drawBossBar(ctx, state, viewW, clockRect) {
  const boss = state.creatures.find((c) => c.kind === 'wickeater' || c.boss);
  if (!boss) return;
  const w = 360;
  const h = 38;
  const x = Math.round((viewW - w) * 0.5);
  const y = clockRect.y + clockRect.h + 8;
  const ratio = Math.max(0, Math.min(1, boss.health / Math.max(1, boss.maxHealth)));

  drawBrassPanel(ctx, x, y, w, h, 7);
  ctx.save();
  ctx.font = `bold 12px ${FONT_SERIF}`;
  ctx.fillStyle = '#FFD480';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('THE WICKEATER', x + 14, y + 12);
  ctx.font = `11px ${FONT_UI}`;
  ctx.fillStyle = '#FFC2D1';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(boss.health)} / ${boss.maxHealth}`, x + w - 14, y + 12);

  rrect(ctx, x + 12, y + 21, w - 24, 10, 3, '#100A06', '#9C6B28', 1);
  if (ratio > 0) {
    const g = ctx.createLinearGradient(x + 12, y, x + w - 12, y);
    g.addColorStop(0, '#B85214'); g.addColorStop(0.55, '#EB8A28'); g.addColorStop(1, '#FFE47A');
    rrect(ctx, x + 13, y + 22, Math.max(4, (w - 26) * ratio), 8, 2, g);
  }
  ctx.restore();
}

export function drawHud(ctx, state, viewWidth, viewHeight, ui = {}) {
  const layout = getHudLayout(viewWidth, viewHeight, state);
  drawVitalsPanel(ctx, state, layout.vitals);
  drawClockPanel(ctx, state, layout.clock);
  drawBossBar(ctx, state, viewWidth, layout.clock);
  drawCampStatusPanel(ctx, state, layout.camp);
  drawHotbar(ctx, state, layout);
  if (ui.craftOpen) drawCraftDrawer(ctx, state, layout.craft);
}
