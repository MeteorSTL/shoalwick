// Weathered brass & slate nautical HUD: vitals, clock, boss bar, 7-slot hotbar, grouped craft drawer.

import { COMBAT, DASH, INVENTORY_SLOTS, ITEMS, RECIPES, SURVIVOR } from '../config.js';
import { canCraft, craftHut } from '../systems/crafting.js';
import { countItem } from '../systems/inventory.js';
import { circ, ell, line, poly, rrect } from './shapes.js';

const SERIF = 'Georgia, "Palatino Linotype", serif';
const UI = 'bold "Trebuchet MS", "Segoe UI", sans-serif';

const HINTS = {
  campfire: 'Light + Cook', torch: 'Mobile Light', spear: 'Long-Reach Strike',
  glassSpear: 'Crystal Heavy Strike', palisade: 'Links Into Wall', gate: 'Player Pass · Blocks Fog',
  lantern: 'Wide Safe Light', dryingRack: 'Dries Raw Fish', hut: 'Shelter + 8 Storage', snare: 'Roots Threats',
  stakeBed: 'Damages + Slows', poultice: 'Restores Health', lure: 'Attracts to Traps',
  chest: '+4 Hut Storage', pen: 'Houses 4 Livestock',
};

const GROUPS = [
  ['shelter', 'SHELTER & LIGHT'],
  ['defense', 'TRAPS & DEFENSE'],
  ['supplies', 'TOOLS & SUPPLIES'],
];

export function drawBrassPanel(ctx, x, y, w, h, r = 8) {
  ctx.save();
  rrect(ctx, x, y, w, h, r, 'rgba(13,23,31,0.90)', '#BA8D4B', 2);
  rrect(ctx, x + 2, y + 2, w - 4, h - 4, Math.max(2, r - 2), null, 'rgba(6,10,14,0.85)', 1);
  for (const [cx, cy] of [[x + 6, y + 6], [x + w - 6, y + 6], [x + 6, y + h - 6], [x + w - 6, y + h - 6]]) {
    circ(ctx, cx, cy, 1.7, '#E6C27A');
  }
  ctx.restore();
}

export function drawItemIcon(ctx, item, cx, cy, size = 28) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 28, size / 28);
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
    case 'fish': case 'cookedFish': case 'driedFish': {
      const b = item === 'cookedFish' ? '#E39A4B' : item === 'driedFish' ? '#A4BCC4' : '#7BC4D4';
      const f = item === 'cookedFish' ? '#A3581E' : item === 'driedFish' ? '#5E7782' : '#3C7F91';
      ctx.rotate(-0.35);
      poly(ctx, [[-7, 0], [-13, -5], [-13, 5]], f);
      ell(ctx, 1, 0, 10, 5.2, 0, b, '#1E2C36', 1.4);
      circ(ctx, 7, -1, 1.3, '#131D24');
      if (item === 'cookedFish') { line(ctx, -2, -3.5, -1, 3.5, '#733710', 1.3); line(ctx, 2, -3.5, 3, 3.5, '#733710', 1.3); }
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
    case 'meat': case 'cookedMeat':
      ell(ctx, 0, 0, 9.5, 6.2, -0.3, item === 'cookedMeat' ? '#B8622E' : '#CC544B', '#4A1D19', 1.4);
      circ(ctx, 3, -1, 2.5, item === 'cookedMeat' ? '#E8C59B' : '#F2E2CC');
      break;
    case 'torch':
      ctx.rotate(0.45); ctx.lineCap = 'round';
      line(ctx, 0, 11, 0, -2, '#7A5430', 3.5);
      circ(ctx, 0, -5, 5, '#F28627'); circ(ctx, 0, -6, 2.8, '#FFE484');
      break;
    case 'spear': case 'glassSpear':
      ctx.rotate(-0.7); ctx.lineCap = 'round';
      line(ctx, -11, 0, 6, 0, item === 'glassSpear' ? '#495E6B' : '#855C36', 2.8);
      poly(ctx, [[13.5, 0], [4, -4.8], [6, 0], [4, 4.8]], item === 'glassSpear' ? '#6AE6DA' : '#E4EFF5', item === 'glassSpear' ? '#144B52' : '#2B3A45', 1.2);
      if (item === 'glassSpear') poly(ctx, [[12, 0], [6.5, -2.2], [7.5, 0], [6.5, 2.2]], '#DCFFFC');
      break;
    case 'campfireKit': case 'campfire':
      line(ctx, -8, 7, 8, 2, '#6B4829', 3.2); line(ctx, 8, 7, -8, 2, '#6B4829', 3.2);
      ctx.fillStyle = '#F27D24'; ctx.beginPath(); ctx.moveTo(-7, 4); ctx.quadraticCurveTo(-8, -6, 0, -11); ctx.quadraticCurveTo(8, -6, 7, 4); ctx.fill();
      ctx.fillStyle = '#FFE484'; ctx.beginPath(); ctx.moveTo(-3.5, 4); ctx.quadraticCurveTo(-4, -2, 0, -6); ctx.quadraticCurveTo(4, -2, 3.5, 4); ctx.fill();
      break;
    case 'palisadeKit': case 'palisade':
      for (const px of [-7, 0, 7]) poly(ctx, [[px - 3, 9], [px - 3, -4], [px, -10], [px + 3, -4], [px + 3, 9]], '#8A6340', '#332011', 1.2);
      line(ctx, -10, 1, 10, 1, '#D1B88C', 1.8);
      break;
    case 'gateKit': case 'gate':
      rrect(ctx, -8, -5, 16, 11, 1.5, '#9A7248', '#332011', 1.3);
      line(ctx, -6, -3, 6, 4, '#6B4828', 1.8); line(ctx, -6, 4, 6, -3, '#6B4828', 1.8);
      for (const gx of [-9.5, 9.5]) { rrect(ctx, gx - 2.6, -8, 5.2, 16, 1.5, '#694628', '#26170A', 1.2); circ(ctx, gx, -7.5, 2, '#E0B866'); }
      circ(ctx, 4.5, 0.5, 1.6, '#FFD375');
      break;
    case 'lanternKit': case 'lantern':
      ctx.strokeStyle = '#2B3540'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(-5, 10); ctx.lineTo(-5, -8); ctx.quadraticCurveTo(-5, -12, 3, -10); ctx.stroke();
      rrect(ctx, -1, -7, 8, 10, 2, '#FFF0A8', '#C4944E', 1.5);
      break;
    case 'dryingRackKit': case 'dryingRack':
      line(ctx, -10, 9, -7, -7, '#7D5A38', 2.4); line(ctx, 10, 9, 7, -7, '#7D5A38', 2.4); line(ctx, -9, -6, 9, -6, '#7D5A38', 2.4);
      ell(ctx, -3, 1, 2.2, 4.5, 0, '#8FB4C2'); ell(ctx, 3, 1, 2.2, 4.5, 0, '#8FB4C2');
      break;
    case 'hutKit': case 'hut':
      ctx.fillStyle = '#6E4C2F'; ctx.fillRect(-8, -1, 16, 10);
      ctx.fillStyle = '#20150D'; ctx.fillRect(-3, 2, 6, 7);
      poly(ctx, [[-11, 0], [0, -10], [11, 0]], '#B59D69', '#382414', 1.4);
      break;
    case 'snareKit': case 'snare':
      ell(ctx, 0, 1, 9.5, 6.5, 0, null, '#D4B982', 2.2);
      circ(ctx, 0, 1, 5.5, null, '#B88B4A', 1.6);
      break;
    case 'stakeBedKit': case 'stakeBed':
      rrect(ctx, -10, -5, 20, 12, 2, '#5E4228', '#2A1B0E', 1.2);
      for (const sx of [-6, 0, 6]) poly(ctx, [[sx - 2.4, 3], [sx, -8], [sx + 2.4, 3]], '#A87E52', '#2E1D0E', 1);
      break;
    case 'poultice':
      ell(ctx, 0, 1, 9, 8, 0, '#3D7D58', '#173824', 1.4);
      line(ctx, -7, 1, 7, 1, '#DEC078', 2);
      ctx.fillStyle = '#ED584A'; ctx.fillRect(-1.6, -4, 3.2, 8.5); ctx.fillRect(-4.2, -1.3, 8.4, 3.2);
      break;
    case 'lure':
      ell(ctx, -2, 2, 7.5, 4.6, -0.3, '#CC544B', '#4A1D19', 1.2);
      ell(ctx, 3, -1, 7, 3.8, 0.35, '#84C9D6', '#1C3642', 1.2);
      line(ctx, -6, -3, 6, 4, '#E5C67E', 1.8);
      circ(ctx, 0, -8, 1.5, '#FFE084'); circ(ctx, 6, -6, 1.2, '#8CF5EA');
      break;
    case 'chestKit': case 'chest':
      rrect(ctx, -9, -6, 18, 13, 2, '#7A5230', '#2E1D0E', 1.4);
      line(ctx, -9, 0, 9, 0, '#D9B15E', 1.8);
      ctx.fillStyle = '#F2CE74'; ctx.fillRect(-2, -2, 4, 4);
      break;
    case 'penKit': case 'pen':
      ctx.strokeStyle = '#8C6642'; ctx.lineWidth = 2; ctx.strokeRect(-9, -7, 18, 14);
      ctx.fillStyle = '#5C3D22';
      for (const [x, y] of [[-9, -7], [9, -7], [-9, 7], [9, 7]]) ctx.fillRect(x - 1.8, y - 1.8, 3.6, 3.6);
      break;
    default: break;
  }
  ctx.restore();
}

const TAB_LABELS = { shelter: 'SHELTER', defense: 'TRAPS', supplies: 'TOOLS' };

function buildCraftRows(x, topY, w, craftGroup = null) {
  const all = Object.keys(RECIPES);
  const filtered = craftGroup ? GROUPS.filter(([k]) => k === craftGroup) : GROUPS;
  const visibleCount = filtered.reduce((n, [k]) => n + all.filter((id) => (RECIPES[id].group || 'supplies') === k).length, 0);
  const rowH = craftGroup ? 42 : visibleCount >= 15 ? 31 : visibleCount > 12 ? 34 : visibleCount > 10 ? 36 : visibleCount > 7 ? 38 : 44;
  const headerH = craftGroup ? 54 : visibleCount >= 15 ? 26 : 30;
  const groupH = visibleCount >= 15 ? 17 : 19;
  const tabs = craftGroup ? GROUPS.map(([key], i) => {
    const tw = Math.floor((w - 28) / 3);
    return { key, label: TAB_LABELS[key], x: x + 10 + i * (tw + 4), y: topY + 26, w: tw, h: 22 };
  }) : [];
  const rows = [];
  const recipeIds = [];
  const recipeRects = {};
  let y = topY + headerH;
  for (const [key, label] of filtered) {
    const ids = all.filter((id) => (RECIPES[id].group || 'supplies') === key);
    if (!ids.length) continue;
    if (!craftGroup) {
      rows.push({ kind: 'header', label, x: x + 10, y, w: w - 20, h: groupH });
      y += groupH;
    }
    for (const id of ids) {
      const rect = { kind: 'recipe', id, x: x + 10, y, w: w - 20, h: rowH };
      rows.push(rect); recipeIds.push(id); recipeRects[id] = rect;
      y += rowH;
    }
  }
  return { x, y: topY, w, h: (y - topY) + 8, headerH, rowH, groupH, rows, tabs, craftGroup, recipeIds, recipeRects };
}

export function getHudLayout(viewW, viewH, state, ui = {}) {
  const s = 54; const gap = 6;
  const hw = INVENTORY_SLOTS * s + (INVENTORY_SLOTS - 1) * gap + 18;
  const hx = Math.round((viewW - hw) * 0.5);
  const hy = viewH - s - 32;
  const vitals = { x: 16, y: 14, w: 252, h: typeof state?.player?.warmth === 'number' ? 108 : 80 };
  const clock = { x: Math.round((viewW - 266) * 0.5), y: 14, w: 266, h: 60 };
  const camp = { x: viewW - 258, y: 14, w: 242, h: 78 };
  const craft = buildCraftRows(16, vitals.y + vitals.h + 6, 392, ui.craftGroup || null);
  const slots = Array.from({ length: INVENTORY_SLOTS }, (_, i) => ({ index: i, x: hx + 9 + i * (s + gap), y: hy + 9, w: s, h: s }));
  return { vitals, clock, camp, hotbar: { x: hx, y: hy, w: hw, h: s + 18 }, slots, craft };
}

export function hitTestHud(sx, sy, state, viewW, viewH, ui = {}) {
  const { slots, craft } = getHudLayout(viewW, viewH, state, ui);
  for (const s of slots) if (sx >= s.x && sx <= s.x + s.w && sy >= s.y && sy <= s.y + s.h) return { kind: 'slot', slot: s.index };
  if (ui.craftOpen && sx >= craft.x && sx <= craft.x + craft.w && sy >= craft.y && sy <= craft.y + craft.h) {
    for (const t of craft.tabs || []) if (sx >= t.x && sx <= t.x + t.w && sy >= t.y && sy <= t.y + t.h) return { kind: 'craftGroup', group: t.key };
    for (const r of craft.rows) if (r.kind === 'recipe' && sy >= r.y && sy <= r.y + r.h) return { kind: 'recipe', recipe: r.id };
    return { kind: 'panel' };
  }
  return null;
}

function drawVitalBar(ctx, x, y, w, label, val, max, top, bot, kind) {
  const ratio = Math.max(0, Math.min(1, val / Math.max(1, max)));
  const bx = x + 78; const bw = w - 84;
  ctx.save();
  if (kind === 'heart') {
    ctx.fillStyle = '#E65345';
    ctx.beginPath(); ctx.arc(x + 6, y + 6, 4, 0, Math.PI * 2); ctx.arc(x + 12, y + 6, 4, 0, Math.PI * 2);
    ctx.moveTo(x + 2, y + 7.5); ctx.lineTo(x + 9, y + 15); ctx.lineTo(x + 16, y + 7.5); ctx.fill();
  } else if (kind === 'hunger') {
    ell(ctx, x + 10, y + 8.5, 6.5, 4, 0, '#E89B38');
    poly(ctx, [[x + 4, y + 8.5], [x, y + 4.5], [x, y + 12.5]], '#E89B38');
  } else {
    // Crisp two-tone campfire flame icon for WARMTH (replaces old water-drop shape)
    ctx.fillStyle = '#F27D24';
    ctx.beginPath();
    ctx.moveTo(x + 9, y + 0.5);
    ctx.quadraticCurveTo(x + 16, y + 7.5, x + 13.5, y + 13.5);
    ctx.quadraticCurveTo(x + 9, y + 16.5, x + 4.5, y + 13.5);
    ctx.quadraticCurveTo(x + 2, y + 7.5, x + 9, y + 0.5);
    ctx.fill();
    ctx.fillStyle = '#FFE484';
    ctx.beginPath();
    ctx.moveTo(x + 9, y + 6);
    ctx.quadraticCurveTo(x + 12.5, y + 10.5, x + 9, y + 14.2);
    ctx.quadraticCurveTo(x + 5.5, y + 10.5, x + 9, y + 6);
    ctx.fill();
  }
  ctx.font = `12px ${UI}`; ctx.fillStyle = '#E8DCC2'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 21, y + 9);
  rrect(ctx, bx, y, bw, 17, 4, '#080F14', '#735832', 1.2);
  if (ratio > 0) {
    const g = ctx.createLinearGradient(bx, y, bx, y + 17);
    g.addColorStop(0, top); g.addColorStop(1, bot);
    rrect(ctx, bx + 1, y + 1, Math.max(4, (bw - 2) * ratio), 15, 3, g);
  }
  ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(7,12,16,0.9)';
  const txt = `${Math.ceil(val)} / ${max}`;
  ctx.strokeText(txt, bx + bw * 0.5, y + 9); ctx.fillStyle = '#FFF7E6'; ctx.fillText(txt, bx + bw * 0.5, y + 9);
  ctx.restore();
}

function drawClockPanel(ctx, state, r) {
  drawBrassPanel(ctx, r.x, r.y, r.w, r.h);
  const { day, phase, cycleProgress } = state.time;
  const w = (state.weather?.kind || 'clear').toUpperCase();
  const dark = phase === 'night' || phase === 'dawn';
  ctx.save();
  ctx.strokeStyle = '#99753E'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(r.x + 34, r.y + 38, 17, Math.PI, 0); ctx.stroke();
  const a = Math.PI + cycleProgress * Math.PI;
  circ(ctx, r.x + 34 + Math.cos(a) * 17, r.y + 38 + Math.sin(a) * 17, 4.4, dark ? '#C8E6F7' : '#FFD166');
  ctx.font = `bold 16px ${SERIF}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = phase === 'night' ? '#9EE6E0' : phase === 'dusk' ? '#FFBE78' : '#FFF2D6';
  ctx.fillText(`DAY ${day} · ${phase.toUpperCase()}`, r.x + 62, r.y + 20);
  ctx.font = `11px ${UI}`;
  ctx.fillStyle = w === 'SNOW' ? '#D9F2FF' : w === 'RAIN' ? '#6CC4E0' : w === 'FOG' ? '#7FE0D4' : '#E8C574';
  ctx.fillText(`WEATHER: ${w}`, r.x + 62, r.y + 40);
  ctx.fillStyle = '#091118'; ctx.fillRect(r.x + 14, r.y + r.h - 9, r.w - 28, 3);
  ctx.fillStyle = dark ? '#69D4C9' : '#E8AE4F';
  ctx.fillRect(r.x + 14, r.y + r.h - 9, (r.w - 28) * Math.max(0, Math.min(1, cycleProgress)), 3);
  ctx.restore();
}

function drawCampPanel(ctx, state, r) {
  drawBrassPanel(ctx, r.x, r.y, r.w, r.h);
  let best = null; let br = -1;
  for (const b of state.buildings) {
    if (b.kind !== 'campfire' && b.kind !== 'lantern') continue;
    const rat = b.maxFuel > 0 ? b.fuel / b.maxFuel : 0;
    if (rat > br) { br = rat; best = b; }
  }
  ctx.save();
  const bx = r.x + 12; const by = r.y + 13; const bw = r.w - 24;
  ctx.font = `12px ${UI}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  if (best && br > 0) {
    const pct = Math.round(br * 100);
    ctx.fillStyle = pct < 25 ? '#FF7B54' : '#FFE099';
    ctx.fillText(`${best.kind === 'lantern' ? 'LANTERN' : 'FIRE'} FUEL: ${pct}%`, bx, by + 6);
    rrect(ctx, bx, by + 16, bw, 10, 3, '#080F14', '#735832', 1);
    rrect(ctx, bx + 1, by + 17, Math.max(3, (bw - 2) * br), 8, 2, pct < 25 ? '#E8563A' : '#F2A33C');
  } else if (state.player.torchFuel > 0) {
    const pct = Math.round((state.player.torchFuel / SURVIVOR.torchDuration) * 100);
    ctx.fillStyle = '#FFD074'; ctx.fillText(`TORCH LIT: ${pct}%`, bx, by + 6);
    rrect(ctx, bx, by + 16, bw, 10, 3, '#080F14');
    rrect(ctx, bx + 1, by + 17, Math.max(3, (bw - 2) * (pct / 100)), 8, 2, '#FFC857');
  } else {
    ctx.fillStyle = state.time.phase === 'day' ? '#B9C7CE' : '#FF846B';
    ctx.fillText(state.time.phase === 'day' ? 'CAMP: NO FIRE BUILT' : 'WARNING: LIGHT A FIRE!', bx, by + 12);
  }
  ctx.font = `11px ${UI}`; ctx.fillStyle = '#A8BCC7';
  ctx.fillText('WASD Move · Space Dash · Q Lure', bx, r.y + 52);
  ctx.fillText('LMB Act · RMB Throw · C Craft · X Drop', bx, r.y + 66);
  ctx.restore();
}

function selectedHint(slot, elapsed) {
  if (!slot) return 'Empty Slot — Gather Driftwood, Stone, Reed, Berries & Fish';
  const d = ITEMS[slot.item];
  const n = `${d?.label || slot.item} (${slot.count})`;
  if (d?.building) return `${n} — Click Ground to Place`;
  if (slot.item === 'wood') return `${n} — [F] Stoke Fire · [C] Craft`;
  if (slot.item === 'fish') {
    const exp = slot.expiresAt?.[0];
    return `${n} — Cook at Fire · [E] Eat · [C] Craft Lure${exp === undefined ? '' : ` · Spoils ${Math.max(0, Math.ceil(exp - elapsed))}s`}`;
  }
  if (slot.item === 'lure') return `${n} — [Q] Place Lure on Ground / Trap · [X] Drop`;
  if (slot.item === 'meat') return `${n} — Click Fire to Cook · [E] Eat`;
  if (slot.item === 'torch') return `${n} — Press [T] to Light Torch`;
  if (d?.health && !d?.hunger) return `${n} — Press [E] to Heal (+${d.health} Health)`;
  if (d?.hunger) return `${n} — Press [E] to Eat (+${d.hunger} Hunger${d.health ? ` · +${d.health} HP` : ''})`;
  if (slot.item === 'mistglass') return `${n} — for Lighthouse / Lantern / Glass Spear`;
  if (slot.item === 'glassSpear') return `${n} — LMB Crystal Strike · RMB Throw`;
  if (slot.item === 'spear') return `${n} — LMB Strike · RMB Throw`;
  return `${n} — Press [C] to Craft`;
}

function drawHotbar(ctx, state, { hotbar, slots }) {
  const hint = selectedHint(state.inventory.slots[state.inventory.selected], state.time.elapsed);
  ctx.save();
  ctx.font = `12px ${UI}`;
  const tw = Math.min(hotbar.w, ctx.measureText(hint).width + 26);
  rrect(ctx, Math.round(hotbar.x + (hotbar.w - tw) * 0.5), hotbar.y - 26, tw, 22, 6, 'rgba(11,20,27,0.86)', '#9E7941', 1.4);
  ctx.fillStyle = '#F5E7C8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(hint, hotbar.x + hotbar.w * 0.5, hotbar.y - 15);
  ctx.restore();

  drawBrassPanel(ctx, hotbar.x, hotbar.y, hotbar.w, hotbar.h, 10);
  for (const s of slots) {
    const e = state.inventory.slots[s.index];
    const act = state.inventory.selected === s.index;
    ctx.save();
    rrect(ctx, s.x, s.y, s.w, s.h, 6, act ? 'rgba(64,52,28,0.92)' : 'rgba(9,16,22,0.88)', act ? '#FFD375' : '#57462C', act ? 2.4 : 1.3);
    ctx.font = `10px ${UI}`; ctx.fillStyle = act ? '#FFE099' : '#7E8E99';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(String(s.index + 1), s.x + 5, s.y + 4);
    if (e && e.count > 0) {
      drawItemIcon(ctx, e.item, s.x + s.w * 0.5, s.y + s.h * 0.5 - 1, 30);
      if (e.item === 'fish' && e.expiresAt?.length) {
        const now = Number.isFinite(state.inventory.elapsed) ? state.inventory.elapsed : state.time.elapsed;
        const rat = Math.max(0, Math.min(1, (e.expiresAt[0] - now) / (ITEMS.fish.spoilAfter || 66)));
        ctx.fillStyle = 'rgba(6,10,14,0.8)'; ctx.fillRect(s.x + 7, s.y + s.h - 7, s.w - 14, 3);
        ctx.fillStyle = rat < 0.3 ? '#EB6054' : rat < 0.6 ? '#E8AE4F' : '#7DD4E0';
        ctx.fillRect(s.x + 7, s.y + s.h - 7, Math.max(2, (s.w - 14) * rat), 3);
      }
      ctx.font = `12px ${UI}`; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(7,12,16,0.95)';
      ctx.strokeText(String(e.count), s.x + s.w - 4, s.y + s.h - 3);
      ctx.fillStyle = '#FFF7E2'; ctx.fillText(String(e.count), s.x + s.w - 4, s.y + s.h - 3);
    }
    ctx.restore();
  }
}

function drawCraftDrawer(ctx, state, rect) {
  const storage = craftHut(state)?.storage;
  drawBrassPanel(ctx, rect.x, rect.y, rect.w, rect.h);
  const compact = rect.rowH <= 32;
  const tight = rect.rowH <= 35;
  ctx.save();
  ctx.font = `bold 13px ${SERIF}`; ctx.fillStyle = '#FFE4A8';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('CRAFT & BUILD  [C]', rect.x + 14, rect.y + (compact ? 13 : 15));

  for (const tab of rect.tabs || []) {
    const active = tab.key === rect.craftGroup;
    rrect(ctx, tab.x, tab.y, tab.w, tab.h, 4, active ? 'rgba(84,64,30,0.95)' : 'rgba(14,24,32,0.86)', active ? '#FFD375' : '#4E412A', active ? 1.5 : 1);
    ctx.font = `10.5px ${UI}`; ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#FFF2C8' : '#8FA3AE';
    ctx.fillText(tab.label, tab.x + tab.w * 0.5, tab.y + tab.h * 0.5 + 0.5);
  }

  for (const row of rect.rows) {
    if (row.kind === 'header') {
      ctx.font = `10px ${UI}`; ctx.fillStyle = '#D9B166'; ctx.textAlign = 'left';
      const hy = row.y + row.h * 0.5 + 1;
      ctx.fillText(row.label, row.x + 4, hy);
      line(ctx, row.x + ctx.measureText(row.label).width + 10, hy, row.x + row.w - 2, hy, 'rgba(186,141,75,0.35)', 1);
      continue;
    }
    const rec = RECIPES[row.id];
    const ok = canCraft(state.inventory, row.id, storage);
    const bh = row.h - (compact ? 3 : 4);
    rrect(ctx, row.x, row.y, row.w, bh, 5, ok ? 'rgba(34,56,46,0.88)' : 'rgba(18,28,36,0.78)', ok ? '#7EC98A' : '#3E4C57', 1.1);
    drawItemIcon(ctx, rec.item, row.x + 18, row.y + bh * 0.5, compact ? 18 : tight ? 20 : 22);
    ctx.font = `${compact ? 11 : tight ? 11.5 : 12}px ${UI}`; ctx.fillStyle = ok ? '#FFF5DC' : '#9AAAB5'; ctx.textAlign = 'left';
    ctx.fillText(rec.label, row.x + 38, row.y + (compact ? 8.5 : tight ? 9.5 : 11.5));
    ctx.font = `${compact ? 9 : tight ? 9.5 : 10}px ${UI}`; ctx.fillStyle = '#9BB2BD';
    ctx.fillText(HINTS[row.id] || '', row.x + 38, row.y + (compact ? 19.5 : tight ? 22 : 24));

    const costs = Object.entries(rec.cost);
    const stacked = costs.length >= 3;
    const ph = stacked ? Math.min(compact ? 11.5 : 13, Math.floor((bh - 3) / 2)) : compact ? 17 : tight ? 18 : 19;
    ctx.font = `${stacked ? (compact ? 8.8 : 9.5) : 10}px ${UI}`;
    const drawPills = (list, py) => {
      let cx = row.x + row.w - 6;
      for (const [m, need] of list.slice().reverse()) {
        const have = countItem(state.inventory, m) + (storage ? countItem(storage, m) : 0);
        const txt = `${m[0].toUpperCase() + m.slice(1)} ${have}/${need}`;
        const pw = Math.ceil(ctx.measureText(txt).width) + (stacked ? 8 : 10);
        const px = cx - pw;
        rrect(ctx, px, py, pw, ph, 3.5, have >= need ? 'rgba(30,62,42,0.9)' : 'rgba(66,26,26,0.88)',
          have >= need ? 'rgba(126,206,140,0.7)' : 'rgba(232,118,108,0.65)', 1);
        ctx.textAlign = 'center'; ctx.fillStyle = have >= need ? '#96F0A6' : '#F5938A';
        ctx.fillText(txt, px + pw * 0.5, py + ph * 0.5 + 0.5);
        cx = px - 4;
      }
    };
    if (stacked) { drawPills(costs.slice(0, 2), row.y + 1.5); drawPills(costs.slice(2), row.y + ph + 2.5); }
    else drawPills(costs, row.y + Math.round((bh - ph) * 0.5));
  }
  ctx.restore();
}

function drawBossBar(ctx, state, viewW, clk, fx = null) {
  const boss = state.creatures.find((c) => c.kind === 'wickeater' || c.boss);
  const dissolve = !boss && fx?.dissolves?.length ? fx.dissolves[0] : null;
  if (!boss && !dissolve) return;
  const w = 360; const x = Math.round((viewW - w) * 0.5); const y = clk.y + clk.h + 8;
  const defeated = Boolean(dissolve);
  const maxHp = boss ? boss.maxHealth : 300;
  const hp = boss ? boss.health : 0;
  const rat = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  drawBrassPanel(ctx, x, y, w, 38, 7);
  ctx.save();
  ctx.font = `bold 12px ${SERIF}`; ctx.fillStyle = defeated ? '#FFE884' : '#FFD480'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(defeated ? 'THE WICKEATER · DEFEATED' : 'THE WICKEATER', x + 14, y + 12);
  ctx.font = `11px ${UI}`; ctx.fillStyle = defeated ? '#A8F0B4' : '#FFE4A8'; ctx.textAlign = 'right';
  ctx.fillText(`${Math.ceil(hp)} / ${maxHp}`, x + w - 14, y + 12);
  rrect(ctx, x + 12, y + 21, w - 24, 10, 3, '#100A06', defeated ? '#D9AD5B' : '#9C6B28', 1);
  if (rat > 0) {
    const g = ctx.createLinearGradient(x + 12, y, x + w - 12, y);
    g.addColorStop(0, '#B85214'); g.addColorStop(0.55, '#EB8A28'); g.addColorStop(1, '#FFE47A');
    rrect(ctx, x + 13, y + 22, Math.max(4, (w - 26) * rat), 8, 2, g);
  } else if (defeated) {
    const fade = Math.max(0, 1 - dissolve.age / dissolve.life);
    rrect(ctx, x + 13, y + 22, w - 26, 8, 2, `rgba(255,212,110,${0.25 * fade})`);
  }
  ctx.restore();
}

function drawCooldownRing(ctx, cx, cy, r, cd, maxCd, tag, kind, boosted = false) {
  const frac = maxCd > 0 ? Math.max(0, Math.min(1, cd / maxCd)) : 0;
  const ready = frac <= 0.005;
  ctx.save();
  // Dark slate dial + brass bezel
  circ(ctx, cx, cy, r, 'rgba(13,23,31,0.90)', boosted ? '#FFE47A' : ready ? '#D9AD5B' : '#6B5535', boosted ? 2.6 : 2);
  // Crisp emblem inside dial
  if (kind === 'atk') {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.7); ctx.lineCap = 'round';
    line(ctx, -9, 0, 5, 0, ready ? '#C9A472' : '#6E6454', 2.4);
    poly(ctx, [[11, 0], [3, -3.8], [5, 0], [3, 3.8]], ready ? '#E8F4FA' : '#7D8B94', '#1E2A33', 1);
    ctx.restore();
  } else {
    // Winged wind-dash double chevron icon
    ctx.strokeStyle = boosted ? '#FFF2A6' : ready ? '#8CF5EA' : '#5E7478';
    ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const ox of [-4, 3]) {
      ctx.beginPath(); ctx.moveTo(cx + ox - 4, cy - 6); ctx.lineTo(cx + ox + 3, cy); ctx.lineTo(cx + ox - 4, cy + 6); ctx.stroke();
    }
  }
  // Clockwise radial pie wipe while on cooldown
  if (!ready) {
    ctx.fillStyle = 'rgba(6,11,16,0.68)';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r - 1.5, -Math.PI * 0.5, -Math.PI * 0.5 + frac * Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    // Sweep progress edge arc
    ctx.strokeStyle = kind === 'dash' ? '#7FE0D4' : '#F2B857';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1, -Math.PI * 0.5, -Math.PI * 0.5 + frac * Math.PI * 2);
    ctx.stroke();
    // Numeric remaining seconds
    ctx.font = `11px ${UI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,10,14,0.95)';
    const num = (Math.ceil(cd * 10 - 1e-9) / 10).toFixed(1).replace(/^0\./, '.');
    ctx.strokeText(num, cx, cy + 1); ctx.fillStyle = '#FFF5DC'; ctx.fillText(num, cx, cy + 1);
  }
  // Tiny key pill beneath dial
  ctx.font = `9.5px ${UI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(6,10,14,0.9)';
  ctx.strokeText(tag, cx, cy + r + 3); ctx.fillStyle = ready ? '#E8DCC2' : '#8A9AA3'; ctx.fillText(tag, cx, cy + r + 3);
  ctx.restore();
}

export function drawHud(ctx, state, viewW, viewH, ui = {}) {
  const layout = getHudLayout(viewW, viewH, state, ui);
  const p = state.player;
  drawBrassPanel(ctx, layout.vitals.x, layout.vitals.y, layout.vitals.w, layout.vitals.h);
  drawVitalBar(ctx, layout.vitals.x + 12, layout.vitals.y + 15, layout.vitals.w - 24, 'HEALTH', p.health, SURVIVOR.maxHealth, '#ED584A', '#B52B22', 'heart');
  drawVitalBar(ctx, layout.vitals.x + 12, layout.vitals.y + 44, layout.vitals.w - 24, 'HUNGER', p.hunger, SURVIVOR.maxHunger, '#F2A944', '#C4711D', 'hunger');
  if (typeof p.warmth === 'number') {
    const mw = p.maxWarmth || 100; const cold = p.warmth < mw * 0.35;
    drawVitalBar(ctx, layout.vitals.x + 12, layout.vitals.y + 73, layout.vitals.w - 24, 'WARMTH', p.warmth, mw, cold ? '#68C2E8' : '#F0B85A', cold ? '#2F7BA3' : '#C97B2A', 'warmth');
  }
  // Circular radial Attack & Dash cooldown icons beside Vitals panel
  const cdY = layout.vitals.y + 30;
  const cdX = layout.vitals.x + layout.vitals.w + 30;
  drawCooldownRing(ctx, cdX, cdY, 20, p.attackCooldown, COMBAT.cooldown, 'ATK', 'atk');
  drawCooldownRing(ctx, cdX + 50, cdY, 20, p.dashCooldown, DASH.cooldown, 'DASH', 'dash', p.dashTimer > 0 || p.pierceWindow > 0);
  drawClockPanel(ctx, state, layout.clock);
  drawBossBar(ctx, state, viewW, layout.clock, ui.fx || null);
  drawCampPanel(ctx, state, layout.camp);
  drawHotbar(ctx, state, layout);
  if (ui.craftOpen) drawCraftDrawer(ctx, state, layout.craft);
}
