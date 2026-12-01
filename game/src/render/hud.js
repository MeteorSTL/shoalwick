// Weathered brass & slate nautical HUD: vitals, day/night compass, fire status, 8-slot hotbar, and crafting drawer.

import { INVENTORY_SLOTS, ITEMS, RECIPES, SURVIVOR } from '../config.js';
import { canCraft } from '../systems/crafting.js';
import { countItem } from '../systems/inventory.js';

const FONT_SERIF = 'Georgia, "Palatino Linotype", serif';
const FONT_UI = 'bold "Trebuchet MS", "Segoe UI", sans-serif';

const RECIPE_HINTS = {
  campfire: 'Light + Cook',
  torch: 'Mobile Light',
  spear: 'Long-Reach Strike',
  palisade: 'Blocks Lurkers',
  lantern: 'Wide Safe Light',
  dryingRack: 'Dries Raw Fish',
  hut: 'Shelter + Warmth',
  snare: 'Roots Threats',
  chest: 'Stores Supplies',
  pen: 'Houses Livestock',
};

export function drawBrassPanel(ctx, x, y, w, h, radius = 8) {
  ctx.save();
  ctx.fillStyle = 'rgba(13, 23, 31, 0.90)';
  ctx.strokeStyle = '#BA8D4B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();

  // Inner dark bevel
  ctx.strokeStyle = 'rgba(6, 10, 14, 0.85)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, w - 4, h - 4, Math.max(2, radius - 2));
  ctx.stroke();

  // Four corner brass rivets
  ctx.fillStyle = '#E6C27A';
  const r = 1.7;
  const inset = 6;
  const corners = [
    [x + inset, y + inset],
    [x + w - inset, y + inset],
    [x + inset, y + h - inset],
    [x + w - inset, y + h - inset],
  ];
  for (const [cx, cy] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawItemIcon(ctx, item, cx, cy, size = 28) {
  const s = size / 28;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);

  switch (item) {
    case 'wood': {
      ctx.rotate(-0.4);
      ctx.fillStyle = '#916B47';
      ctx.strokeStyle = '#3B2614';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-11, -4, 22, 8, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#CFAF86';
      ctx.beginPath();
      ctx.ellipse(10, 0, 2.2, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'stone': {
      ctx.fillStyle = '#6B7785';
      ctx.strokeStyle = '#21272E';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-10, 4);
      ctx.lineTo(-7, -7);
      ctx.lineTo(3, -9);
      ctx.lineTo(10, -1);
      ctx.lineTo(7, 8);
      ctx.lineTo(-5, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9AA7B5';
      ctx.beginPath();
      ctx.moveTo(-6, -6);
      ctx.lineTo(3, -8);
      ctx.lineTo(6, -2);
      ctx.lineTo(-1, -1);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'reed': {
      ctx.strokeStyle = '#89A35B';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (const ox of [-5, 0, 5]) {
        ctx.beginPath();
        ctx.moveTo(ox, 10);
        ctx.quadraticCurveTo(ox + 2, 0, ox + 3, -9);
        ctx.stroke();
        ctx.fillStyle = '#D4BE78';
        ctx.beginPath();
        ctx.ellipse(ox + 3, -8, 1.8, 3.4, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'berries': {
      ctx.fillStyle = '#396348';
      ctx.beginPath();
      ctx.ellipse(-4, -5, 6, 3.5, -0.5, 0, Math.PI * 2);
      ctx.ellipse(5, -5, 6, 3.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      for (const [bx, by] of [[-5, 2], [4, 2], [0, -1], [0, 6]]) {
        ctx.fillStyle = '#E64545';
        ctx.strokeStyle = '#521515';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFC2C2';
        ctx.beginPath();
        ctx.arc(bx - 1.2, by - 1.2, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'fish':
    case 'cookedFish':
    case 'driedFish': {
      const bodyColor = item === 'cookedFish' ? '#E39A4B' : item === 'driedFish' ? '#A4BCC4' : '#7BC4D4';
      const finColor = item === 'cookedFish' ? '#A3581E' : item === 'driedFish' ? '#5E7782' : '#3C7F91';
      ctx.rotate(-0.35);
      ctx.fillStyle = finColor;
      ctx.beginPath();
      ctx.moveTo(-7, 0);
      ctx.lineTo(-13, -5);
      ctx.lineTo(-13, 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = bodyColor;
      ctx.strokeStyle = '#1E2C36';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(1, 0, 10, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#131D24';
      ctx.beginPath();
      ctx.arc(7, -1, 1.3, 0, Math.PI * 2);
      ctx.fill();
      if (item === 'cookedFish') {
        ctx.strokeStyle = '#733710';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-2, -3.5);
        ctx.lineTo(-1, 3.5);
        ctx.moveTo(2, -3.5);
        ctx.lineTo(3, 3.5);
        ctx.stroke();
      }
      break;
    }
    case 'mistglass': {
      ctx.fillStyle = '#6AE6DA';
      ctx.strokeStyle = '#154B52';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(7, -2);
      ctx.lineTo(4, 9);
      ctx.lineTo(-5, 8);
      ctx.lineTo(-8, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#DCFFFC';
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(3, 0);
      ctx.lineTo(-2, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'torch': {
      ctx.rotate(0.45);
      ctx.strokeStyle = '#7A5430';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 11);
      ctx.lineTo(0, -2);
      ctx.stroke();
      ctx.fillStyle = '#F28627';
      ctx.beginPath();
      ctx.arc(0, -5, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFE484';
      ctx.beginPath();
      ctx.arc(0, -6, 2.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'spear': {
      ctx.rotate(-0.7);
      ctx.strokeStyle = '#855C36';
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(6, 0);
      ctx.stroke();
      ctx.fillStyle = '#E4EFF5';
      ctx.strokeStyle = '#2B3A45';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(13, 0);
      ctx.lineTo(4, -4.5);
      ctx.lineTo(6, 0);
      ctx.lineTo(4, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'campfireKit':
    case 'campfire': {
      ctx.strokeStyle = '#6B4829';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-8, 7);
      ctx.lineTo(8, 2);
      ctx.moveTo(8, 7);
      ctx.lineTo(-8, 2);
      ctx.stroke();
      ctx.fillStyle = '#F27D24';
      ctx.beginPath();
      ctx.moveTo(-7, 4);
      ctx.quadraticCurveTo(-8, -6, 0, -11);
      ctx.quadraticCurveTo(8, -6, 7, 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFE484';
      ctx.beginPath();
      ctx.moveTo(-3.5, 4);
      ctx.quadraticCurveTo(-4, -2, 0, -6);
      ctx.quadraticCurveTo(4, -2, 3.5, 4);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'palisadeKit':
    case 'palisade': {
      for (const px of [-7, 0, 7]) {
        ctx.fillStyle = '#8A6340';
        ctx.strokeStyle = '#332011';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px - 3, 9);
        ctx.lineTo(px - 3, -4);
        ctx.lineTo(px, -10);
        ctx.lineTo(px + 3, -4);
        ctx.lineTo(px + 3, 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.strokeStyle = '#D1B88C';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-10, 1);
      ctx.lineTo(10, 1);
      ctx.stroke();
      break;
    }
    case 'lanternKit':
    case 'lantern': {
      ctx.strokeStyle = '#2B3540';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-5, 10);
      ctx.lineTo(-5, -8);
      ctx.quadraticCurveTo(-5, -12, 3, -10);
      ctx.stroke();
      ctx.fillStyle = '#FFF0A8';
      ctx.strokeStyle = '#C4944E';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-1, -7, 8, 10, 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'dryingRackKit':
    case 'dryingRack': {
      ctx.strokeStyle = '#7D5A38';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-10, 9);
      ctx.lineTo(-7, -7);
      ctx.moveTo(10, 9);
      ctx.lineTo(7, -7);
      ctx.moveTo(-9, -6);
      ctx.lineTo(9, -6);
      ctx.stroke();
      ctx.fillStyle = '#8FB4C2';
      ctx.beginPath();
      ctx.ellipse(-3, 1, 2.2, 4.5, 0, 0, Math.PI * 2);
      ctx.ellipse(3, 1, 2.2, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hutKit':
    case 'hut': {
      ctx.fillStyle = '#6E4C2F';
      ctx.fillRect(-8, -1, 16, 10);
      ctx.fillStyle = '#20150D';
      ctx.fillRect(-3, 2, 6, 7);
      ctx.fillStyle = '#B59D69';
      ctx.strokeStyle = '#382414';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(0, -10);
      ctx.lineTo(11, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'snareKit':
    case 'snare': {
      ctx.strokeStyle = '#D4B982';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 1, 9.5, 6.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#B88B4A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 1, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'chestKit':
    case 'chest': {
      ctx.fillStyle = '#7A5230';
      ctx.strokeStyle = '#2E1D0E';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(-9, -6, 18, 13, 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#D9B15E';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(9, 0);
      ctx.stroke();
      ctx.fillStyle = '#F2CE74';
      ctx.fillRect(-2, -2, 4, 4);
      break;
    }
    case 'penKit':
    case 'pen': {
      ctx.strokeStyle = '#8C6642';
      ctx.lineWidth = 2;
      ctx.strokeRect(-9, -7, 18, 14);
      ctx.fillStyle = '#5C3D22';
      for (const [x, y] of [[-9, -7], [9, -7], [-9, 7], [9, 7]]) {
        ctx.fillRect(x - 1.8, y - 1.8, 3.6, 3.6);
      }
      break;
    }
    default:
      break;
  }

  ctx.restore();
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

  const recipeIds = Object.keys(RECIPES);
  const craftW = 368;
  const craftRowH = recipeIds.length > 7 ? 40 : 48;
  const craftH = 38 + recipeIds.length * craftRowH + 8;
  const craft = { x: 16, y: vitals.y + vitals.h + 10, w: craftW, h: craftH, rowH: craftRowH, recipeIds };

  const slots = [];
  for (let i = 0; i < INVENTORY_SLOTS; i += 1) {
    slots.push({
      index: i,
      x: hotbarX + 9 + i * (slotSize + slotGap),
      y: hotbarY + 9,
      w: slotSize,
      h: slotSize,
    });
  }

  return { vitals, clock, camp, hotbar: { x: hotbarX, y: hotbarY, w: hotbarW, h: hotbarH }, slots, craft };
}

export function hitTestHud(sx, sy, state, viewWidth, viewHeight, ui = {}) {
  const layout = getHudLayout(viewWidth, viewHeight, state);

  for (const s of layout.slots) {
    if (sx >= s.x && sx <= s.x + s.w && sy >= s.y && sy <= s.y + s.h) {
      return { kind: 'slot', slot: s.index };
    }
  }

  if (ui.craftOpen) {
    const c = layout.craft;
    if (sx >= c.x && sx <= c.x + c.w && sy >= c.y && sy <= c.y + c.h) {
      const idx = Math.floor((sy - (c.y + 36)) / c.rowH);
      if (idx >= 0 && idx < c.recipeIds.length) {
        return { kind: 'recipe', recipe: c.recipeIds[idx] };
      }
      return { kind: 'panel' };
    }
  }

  return null;
}

function drawVitalBar(ctx, x, y, w, label, value, maxValue, fillTop, fillBottom, iconKind) {
  const ratio = Math.max(0, Math.min(1, value / Math.max(1, maxValue)));
  const barX = x + 78;
  const barW = w - 84;
  const barH = 17;

  // Mini brass icon
  ctx.save();
  if (iconKind === 'heart') {
    ctx.fillStyle = '#E65345';
    ctx.beginPath();
    ctx.arc(x + 6, y + 6, 4, 0, Math.PI * 2);
    ctx.arc(x + 12, y + 6, 4, 0, Math.PI * 2);
    ctx.moveTo(x + 2, y + 7.5);
    ctx.lineTo(x + 9, y + 15);
    ctx.lineTo(x + 16, y + 7.5);
    ctx.fill();
  } else if (iconKind === 'hunger') {
    ctx.fillStyle = '#E89B38';
    ctx.beginPath();
    ctx.ellipse(x + 10, y + 8.5, 6.5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 4, y + 8.5);
    ctx.lineTo(x + 0, y + 4.5);
    ctx.lineTo(x + 0, y + 12.5);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#62B8D9';
    ctx.beginPath();
    ctx.moveTo(x + 9, y + 1);
    ctx.quadraticCurveTo(x + 16, y + 9, x + 9, y + 15);
    ctx.quadraticCurveTo(x + 2, y + 9, x + 9, y + 1);
    ctx.fill();
  }

  ctx.font = `12px ${FONT_UI}`;
  ctx.fillStyle = '#E8DCC2';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 21, y + 9);

  // Bar trough
  ctx.fillStyle = '#080F14';
  ctx.strokeStyle = '#735832';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(barX, y, barW, barH, 4);
  ctx.fill();
  ctx.stroke();

  if (ratio > 0) {
    const grad = ctx.createLinearGradient(barX, y, barX, y + barH);
    grad.addColorStop(0, fillTop);
    grad.addColorStop(1, fillBottom);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(barX + 1, y + 1, Math.max(4, (barW - 2) * ratio), barH - 2, 3);
    ctx.fill();
  }

  // Numeric readout right on the bar (high contrast for thumbnail readability)
  ctx.font = `12px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(7, 12, 16, 0.9)';
  const numText = `${Math.ceil(value)} / ${maxValue}`;
  ctx.strokeText(numText, barX + barW * 0.5, y + 9);
  ctx.fillStyle = '#FFF7E6';
  ctx.fillText(numText, barX + barW * 0.5, y + 9);
  ctx.restore();
}

function drawVitalsPanel(ctx, state, rect) {
  drawBrassPanel(ctx, rect.x, rect.y, rect.w, rect.h);
  const p = state.player;
  drawVitalBar(ctx, rect.x + 12, rect.y + 15, rect.w - 24, 'HEALTH', p.health, SURVIVOR.maxHealth, '#ED584A', '#B52B22', 'heart');
  drawVitalBar(ctx, rect.x + 12, rect.y + 44, rect.w - 24, 'HUNGER', p.hunger, SURVIVOR.maxHunger, '#F2A944', '#C4711D', 'hunger');
  if (typeof p.warmth === 'number') {
    const cold = p.warmth < 35;
    drawVitalBar(
      ctx,
      rect.x + 12,
      rect.y + 73,
      rect.w - 24,
      'WARMTH',
      p.warmth,
      p.maxWarmth,
      cold ? '#68C2E8' : '#F0B85A',
      cold ? '#2F7BA3' : '#C97B2A',
      'warmth',
    );
  }
}

function drawClockPanel(ctx, state, rect) {
  drawBrassPanel(ctx, rect.x, rect.y, rect.w, rect.h);
  const { day, phase, cycleProgress } = state.time;
  const weather = (state.weather?.kind || 'clear').toUpperCase();
  const phaseLabel = phase.toUpperCase();

  ctx.save();
  // Mini brass horizon arc with sun/moon dot
  const arcCx = rect.x + 34;
  const arcCy = rect.y + 38;
  const arcR = 17;
  ctx.strokeStyle = '#99753E';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(arcCx, arcCy, arcR, Math.PI, 0);
  ctx.stroke();

  const orbAngle = Math.PI + cycleProgress * Math.PI;
  const ox = arcCx + Math.cos(orbAngle) * arcR;
  const oy = arcCy + Math.sin(orbAngle) * arcR;
  const isNightish = phase === 'night' || phase === 'dawn';
  ctx.fillStyle = isNightish ? '#C8E6F7' : '#FFD166';
  ctx.beginPath();
  ctx.arc(ox, oy, 4.4, 0, Math.PI * 2);
  ctx.fill();

  // Main Day & Phase text
  ctx.font = `bold 16px ${FONT_SERIF}`;
  ctx.fillStyle = phase === 'night' ? '#9EE6E0' : phase === 'dusk' ? '#FFBE78' : '#FFF2D6';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`DAY ${day} · ${phaseLabel}`, rect.x + 62, rect.y + 20);

  // Weather badge pill
  const pillX = rect.x + 62;
  const pillY = rect.y + 40;
  const wColor = weather === 'SNOW' ? '#D9F2FF' : weather === 'RAIN' ? '#6CC4E0' : weather === 'FOG' ? '#7FE0D4' : '#E8C574';
  ctx.font = `11px ${FONT_UI}`;
  ctx.fillStyle = wColor;
  ctx.fillText(`WEATHER: ${weather}`, pillX, pillY);

  // Cycle progress strip along bottom
  const barX = rect.x + 14;
  const barY = rect.y + rect.h - 9;
  const barW = rect.w - 28;
  ctx.fillStyle = '#091118';
  ctx.fillRect(barX, barY, barW, 3);
  ctx.fillStyle = isNightish ? '#69D4C9' : '#E8AE4F';
  ctx.fillRect(barX, barY, barW * Math.max(0, Math.min(1, cycleProgress)), 3);

  ctx.restore();
}

function drawCampStatusPanel(ctx, state, rect) {
  drawBrassPanel(ctx, rect.x, rect.y, rect.w, rect.h);

  // Find active fire/lantern fuel status
  let bestFire = null;
  let bestRatio = -1;
  for (const b of state.buildings) {
    if (b.kind !== 'campfire' && b.kind !== 'lantern') continue;
    const ratio = b.maxFuel > 0 ? b.fuel / b.maxFuel : 0;
    if (ratio > bestRatio) {
      bestRatio = ratio;
      bestFire = b;
    }
  }

  ctx.save();
  const bx = rect.x + 12;
  const by = rect.y + 13;
  const bw = rect.w - 24;

  ctx.font = `12px ${FONT_UI}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  if (bestFire && bestRatio > 0) {
    const pct = Math.round(bestRatio * 100);
    const label = bestFire.kind === 'lantern' ? 'LANTERN FUEL' : 'FIRE FUEL';
    ctx.fillStyle = pct < 25 ? '#FF7B54' : '#FFE099';
    ctx.fillText(`${label}: ${pct}%`, bx, by + 6);

    ctx.fillStyle = '#080F14';
    ctx.strokeStyle = '#735832';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by + 16, bw, 10, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pct < 25 ? '#E8563A' : '#F2A33C';
    ctx.beginPath();
    ctx.roundRect(bx + 1, by + 17, Math.max(3, (bw - 2) * bestRatio), 8, 2);
    ctx.fill();
  } else if (state.player.torchFuel > 0) {
    const pct = Math.round((state.player.torchFuel / SURVIVOR.torchDuration) * 100);
    ctx.fillStyle = '#FFD074';
    ctx.fillText(`TORCH LIT: ${pct}%`, bx, by + 6);
    ctx.fillStyle = '#080F14';
    ctx.fillRect(bx, by + 16, bw, 10);
    ctx.fillStyle = '#FFC857';
    ctx.fillRect(bx + 1, by + 17, Math.max(3, (bw - 2) * (pct / 100)), 8);
  } else {
    ctx.fillStyle = state.time.phase === 'day' ? '#B9C7CE' : '#FF846B';
    ctx.fillText(state.time.phase === 'day' ? 'CAMP: NO FIRE BUILT' : 'WARNING: LIGHT A FIRE!', bx, by + 12);
  }

  // Concise keybind legend (matches controls.js)
  ctx.font = `11px ${FONT_UI}`;
  ctx.fillStyle = '#A8BCC7';
  ctx.fillText('WASD Move · LMB Act · Q Bait', bx, rect.y + 52);
  ctx.fillText('C Craft · F Stoke · E Eat · T Torch', bx, rect.y + 66);
  ctx.restore();
}

function getSelectedActionHint(slot, elapsed) {
  if (!slot) return 'Empty Slot — Gather Driftwood, Stone, Reed, Berries & Fish';
  const def = ITEMS[slot.item];
  const name = `${def?.label || slot.item} (${slot.count})`;
  if (def?.building) return `${name} — Click Ground to Place`;
  if (slot.item === 'wood') return `${name} — [F] Stoke Fire · [C] Craft`;
  if (slot.item === 'fish') {
    const bestBefore = slot.expiresAt?.[0];
    const freshness = bestBefore === undefined ? '' : ` · Next spoils in ${Math.max(0, Math.ceil(bestBefore - elapsed))}s`;
    return `${name} — Click Fire to Cook · [Q] Bait · [E] Eat${freshness}`;
  }
  if (slot.item === 'torch') return `${name} — Press [T] to Light Torch`;
  if (def?.hunger) return `${name} — Press [E] to Eat (+${def.hunger} Hunger)`;
  if (slot.item === 'spear') return `${name} — Equipped (LMB to Strike)`;
  return `${name} — Press [C] to Craft`;
}

function drawHotbar(ctx, state, layout) {
  const { hotbar, slots } = layout;
  const selectedSlot = state.inventory.slots[state.inventory.selected];

  // Contextual caption pill directly above hotbar
  const hint = getSelectedActionHint(selectedSlot, state.time.elapsed);
  ctx.save();
  ctx.font = `12px ${FONT_UI}`;
  const textW = Math.min(hotbar.w, ctx.measureText(hint).width + 26);
  const capX = Math.round(hotbar.x + (hotbar.w - textW) * 0.5);
  const capY = hotbar.y - 26;
  ctx.fillStyle = 'rgba(11, 20, 27, 0.86)';
  ctx.strokeStyle = '#9E7941';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(capX, capY, textW, 22, 6);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F5E7C8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(hint, hotbar.x + hotbar.w * 0.5, capY + 11, textW - 14);
  ctx.restore();

  // Main hotbar brass tray
  drawBrassPanel(ctx, hotbar.x, hotbar.y, hotbar.w, hotbar.h, 10);

  for (const s of slots) {
    const entry = state.inventory.slots[s.index];
    const isSelected = state.inventory.selected === s.index;

    ctx.save();
    ctx.fillStyle = isSelected ? 'rgba(64, 52, 28, 0.92)' : 'rgba(9, 16, 22, 0.88)';
    ctx.strokeStyle = isSelected ? '#FFD375' : '#57462C';
    ctx.lineWidth = isSelected ? 2.4 : 1.3;
    ctx.beginPath();
    ctx.roundRect(s.x, s.y, s.w, s.h, 6);
    ctx.fill();
    ctx.stroke();

    // Key number badge (1-8)
    ctx.font = `10px ${FONT_UI}`;
    ctx.fillStyle = isSelected ? '#FFE099' : '#7E8E99';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(String(s.index + 1), s.x + 5, s.y + 4);

    if (entry && entry.count > 0) {
      drawItemIcon(ctx, entry.item, s.x + s.w * 0.5, s.y + s.h * 0.5 - 1, 30);

      // Raw fish freshness indicator bar when expiresAt is tracked
      if (entry.item === 'fish' && Array.isArray(entry.expiresAt) && entry.expiresAt.length > 0) {
        const now = Number.isFinite(state.inventory.elapsed) ? state.inventory.elapsed : state.time.elapsed;
        const left = Math.max(0, entry.expiresAt[0] - now);
        const ratio = Math.min(1, left / 66);
        const barW = s.w - 14;
        ctx.fillStyle = 'rgba(6, 10, 14, 0.8)';
        ctx.fillRect(s.x + 7, s.y + s.h - 7, barW, 3);
        ctx.fillStyle = ratio < 0.3 ? '#EB6054' : ratio < 0.6 ? '#E8AE4F' : '#7DD4E0';
        ctx.fillRect(s.x + 7, s.y + s.h - 7, Math.max(2, barW * ratio), 3);
      }

      // High-contrast quantity badge
      ctx.font = `12px ${FONT_UI}`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(7, 12, 16, 0.95)';
      ctx.strokeText(String(entry.count), s.x + s.w - 4, s.y + s.h - 3);
      ctx.fillStyle = '#FFF7E2';
      ctx.fillText(String(entry.count), s.x + s.w - 4, s.y + s.h - 3);
    }
    ctx.restore();
  }
}

function drawCraftDrawer(ctx, state, rect) {
  drawBrassPanel(ctx, rect.x, rect.y, rect.w, rect.h);

  ctx.save();
  ctx.font = `bold 14px ${FONT_SERIF}`;
  ctx.fillStyle = '#FFE4A8';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CRAFT & BUILD  [C]', rect.x + 14, rect.y + 21);

  let rowY = rect.y + 38;
  for (const id of rect.recipeIds) {
    const recipe = RECIPES[id];
    const affordable = canCraft(state.inventory, id);
    const boxH = rect.rowH - 6;

    ctx.fillStyle = affordable ? 'rgba(34, 56, 46, 0.88)' : 'rgba(18, 28, 36, 0.78)';
    ctx.strokeStyle = affordable ? '#7EC98A' : '#3E4C57';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(rect.x + 10, rowY, rect.w - 20, boxH, 6);
    ctx.fill();
    ctx.stroke();

    drawItemIcon(ctx, recipe.item, rect.x + 30, rowY + boxH * 0.5, 25);

    // Left text column (recipe name + role subtitle, generously separated from right pills)
    const compact = rect.rowH <= 42;
    ctx.font = `${compact ? 12 : 13}px ${FONT_UI}`;
    ctx.fillStyle = affordable ? '#FFF5DC' : '#9AAAB5';
    ctx.textAlign = 'left';
    ctx.fillText(recipe.label, rect.x + 52, rowY + (compact ? 12 : 15));

    ctx.font = `${compact ? 10 : 11}px ${FONT_UI}`;
    ctx.fillStyle = '#9BB2BD';
    ctx.fillText(RECIPE_HINTS[id] || '', rect.x + 52, rowY + (compact ? 25 : 31));

    // Right-aligned compact ingredient badges
    let cx = rect.x + rect.w - 16;
    ctx.font = `11px ${FONT_UI}`;
    const entries = Object.entries(recipe.cost).reverse();
    for (const [mat, need] of entries) {
      const have = countItem(state.inventory, mat);
      const shortName = mat === 'mistglass' ? 'Glass' : mat.charAt(0).toUpperCase() + mat.slice(1);
      const txt = `${shortName} ${have}/${need}`;
      const pillW = Math.ceil(ctx.measureText(txt).width) + 12;
      const pillX = cx - pillW;
      const pillY = rowY + Math.round((boxH - 22) * 0.5);

      ctx.fillStyle = have >= need ? 'rgba(30, 62, 42, 0.9)' : 'rgba(66, 26, 26, 0.88)';
      ctx.strokeStyle = have >= need ? 'rgba(126, 206, 140, 0.7)' : 'rgba(232, 118, 108, 0.65)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, 22, 4);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = have >= need ? '#96F0A6' : '#F5938A';
      ctx.fillText(txt, pillX + pillW * 0.5, pillY + 11.5);
      cx = pillX - 6;
    }

    rowY += rect.rowH;
  }
  ctx.restore();
}

export function drawHud(ctx, state, viewWidth, viewHeight, ui = {}) {
  const layout = getHudLayout(viewWidth, viewHeight, state);
  drawVitalsPanel(ctx, state, layout.vitals);
  drawClockPanel(ctx, state, layout.clock);
  drawCampStatusPanel(ctx, state, layout.camp);
  drawHotbar(ctx, state, layout);

  if (ui.craftOpen) {
    drawCraftDrawer(ctx, state, layout.craft);
  }
}
