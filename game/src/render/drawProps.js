// Coastal resources, baits, player structures (Campfire, Hut, Snare, Stake Bed, Chest, Pen), and previews.

import { BUILDINGS, ITEMS, LIGHTHOUSE, VISUAL_TIMING, WALL } from '../config.js';
import { chestHutAt } from '../systems/storage.js';
import { tileAt } from '../world/terrain.js';
import { drawPenOccupants } from './drawAnimals.js';
import { drawItemIcon } from './hud.js';
import { circ, ell, glow, line, miniBar, poly, rrect } from './shapes.js';

function drawCoastalPine(ctx, x, y, rem, t, id, snow) {
  ctx.save(); ctx.translate(x, y);
  if (rem <= 0) {
    ell(ctx, 2, 3, 9, 4.5, 0, 'rgba(12,20,18,0.32)');
    rrect(ctx, -4.5, -3, 9, 6, 2, '#694A2E', '#2E1E10', 1.2);
    ell(ctx, 0, -3, 4.5, 2.5, 0, '#CFAF86', '#4A311B', 1);
    ctx.restore();
    return;
  }
  const sway = Math.sin(t * 1.6 + id * 0.8) * 1.8;
  const lean = 4.5 + (id % 3) * 1.4; // wind-bent coastal slant
  const full = rem > 1;
  // Long dramatic diagonal ground shadow for vertical island depth
  ell(ctx, 13, 6, full ? 21 : 16, full ? 8.5 : 7, 0.24, 'rgba(8,18,16,0.36)');
  // Wind-bent driftwood-pine trunk
  ctx.lineCap = 'round';
  line(ctx, 0, 5, lean * 0.5, -13, '#4E341E', 5);
  line(ctx, -0.8, 4, lean * 0.5 - 0.8, -12, '#7D5838', 2);
  // Layered wind-swept evergreen pine boughs (dusted with frost in snow!)
  const tiers = full
    ? [[lean * 0.45 + sway * 0.4, -10, 15, 8.5, '#1D382B', '#2B4F3B'],
       [lean * 0.72 + sway * 0.7, -18, 12.5, 7.5, '#264937', '#386649'],
       [lean + sway, -25, 9, 6.2, '#325C44', '#4A7D5B']]
    : [[lean * 0.45 + sway * 0.5, -11, 12, 7.2, '#224132', '#335E45'],
       [lean * 0.8 + sway * 0.9, -18, 8.5, 5.8, '#325C44', '#4A7D5B']];
  for (const [bx, by, rx, ry, dark, lit] of tiers) {
    poly(ctx, [[bx - rx, by + ry * 0.55], [bx + 2, by - ry], [bx + rx * 1.12, by + ry * 0.4], [bx, by + ry * 0.8]], dark, '#11221A', 1.3);
    poly(ctx, [[bx - rx * 0.65, by + ry * 0.25], [bx + 2, by - ry * 0.92], [bx + rx * 0.78, by + ry * 0.15]], snow ? '#D6EAF5' : lit);
  }
  ctx.restore();
}

function drawWood(ctx, x, y, rem, id) {
  ctx.save(); ctx.translate(x, y); ctx.rotate((((id * 53) % 100) / 100) * 1.1 - 0.55);
  if (rem <= 0) { ell(ctx, 0, 2, 7, 4, 0, 'rgba(20,28,22,0.25)'); circ(ctx, 0, 0, 4.5, '#73563B'); circ(ctx, 0, 0, 3, '#C9A882'); }
  else {
    ell(ctx, 1, 4, 14, 6, 0, 'rgba(12,20,18,0.34)');
    rrect(ctx, -13, -4, 26, 8, 3.5, '#8A6746', '#422D1B', 1.4);
    line(ctx, -9, -1.5, 8, -1.5, '#C4A47E', 1.3);
    ell(ctx, 12, 0, 2.3, 3.6, 0, '#C9A982');
    if (rem > 1) { ctx.rotate(0.42); rrect(ctx, -10, -7, 20, 6, 2.5, '#7A593A', '#422D1B', 1.4); }
  }
  ctx.restore();
}

function drawStone(ctx, x, y, rem) {
  if (rem <= 0) return;
  ctx.save(); ctx.translate(x, y);
  ell(ctx, 1, 5, 13, 7, 0, 'rgba(10,16,20,0.35)');
  poly(ctx, [[-11, 3], [-8, -7], [2, -9], [11, -2], [9, 6], [-4, 7]], '#5B6672', '#252C33', 1.4);
  poly(ctx, [[-7, -6], [2, -8], [7, -3], [-2, -1]], '#8B98A6');
  if (rem > 1) circ(ctx, 8, 4, 5, '#4A545E', '#252C33', 1.4);
  ctx.restore();
}

function drawReed(ctx, x, y, rem, t, id) {
  if (rem <= 0) return;
  const sw = Math.sin(t * 2.1 + id * 0.9) * 3.2;
  ctx.save(); ctx.translate(x, y); ell(ctx, 0, 4, 10, 4.5, 0, 'rgba(16,26,20,0.25)');
  const stalks = rem > 1 ? [-6, -2, 2, 6, 0] : [-3, 1, 4];
  for (let i = 0; i < stalks.length; i += 1) {
    const sx = stalks[i]; const h = 13 + (i % 3) * 3;
    ctx.strokeStyle = i % 2 ? '#657C43' : '#7E9654'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(sx, 4); ctx.quadraticCurveTo(sx + sw * 0.5, 4 - h * 0.55, sx + sw, 4 - h); ctx.stroke();
    ell(ctx, sx + sw, 4 - h, 1.8, 3.5, 0.2, '#C9B574');
  }
  ctx.restore();
}

function drawBerries(ctx, x, y, rem) {
  ctx.save(); ctx.translate(x, y); ell(ctx, 1, 5, 12, 7, 0, 'rgba(12,20,16,0.34)');
  for (const [px, py, pr] of [[-5, 1, 7], [5, 1, 7], [0, -4, 8]]) circ(ctx, px, py, pr, '#2B4A38', '#182C21', 1.3);
  circ(ctx, -2, -4, 5, '#3E6B4F');
  if (rem > 0) {
    for (const [bx, by] of (rem > 1 ? [[-5, -2], [3, -5], [6, 1], [-1, 3], [-6, 3], [2, 1]] : [[-3, -2], [4, 0], [0, 3]])) {
      circ(ctx, bx, by, 2.4, '#E64545'); circ(ctx, bx - 0.7, by - 0.7, 0.8, '#FFB3B3');
    }
  }
  ctx.restore();
}

function drawFish(ctx, x, y, rem, t, id) {
  if (rem <= 0) return;
  const rip = (t * 0.8 + id * 0.37) % 1;
  ctx.save(); ctx.translate(x, y);
  circ(ctx, 0, 0, 5 + rip * 13, null, `rgba(210,240,244,${(1 - rip) * 0.55})`, 1.3);
  const a = t * 1.4 + id;
  ctx.translate(Math.cos(a) * 4, Math.sin(a * 2) * 2.5);
  ctx.rotate(Math.atan2(Math.cos(a * 2) * 5, -Math.sin(a) * 4));
  ell(ctx, 0, 0, 6.5, 3, 0, '#7EC4D4', '#153442', 1);
  poly(ctx, [[-6, 0], [-10, -3.2], [-10, 3.2]], '#7EC4D4');
  ctx.restore();
}

function drawMistglass(ctx, x, y, rem, t, id) {
  if (rem <= 0) return;
  const p = 0.78 + Math.sin(t * 3.5 + id) * 0.22;
  ctx.save(); ctx.translate(x, y);
  glow(ctx, 0, 0, 16, `rgba(126,242,230,${0.42 * p})`, 'rgba(126,242,230,0)');
  poly(ctx, [[0, -10], [5, -2], [3, 6], [-4, 5], [-6, -3]], '#5FD9CE', '#144247', 1.2);
  poly(ctx, [[0, -9], [2, -1], [-2, -1]], '#D9FFFB');
  ctx.restore();
}

function drawLoose(ctx, x, y, kind, t, id) {
  const bob = Math.sin(t * 3.2 + id) * 1.4;
  if (kind === 'spear' || kind === 'glassSpear') {
    const glass = kind === 'glassSpear';
    ctx.save(); ctx.translate(x, y);
    ell(ctx, 0, 5, 11, 4.5, 0, 'rgba(10,16,20,0.36)');
    ctx.rotate(-0.65);
    line(ctx, -14, 0, 12, 0, glass ? '#4B606E' : '#754F2C', 3);
    if (glass) glow(ctx, 14, 0, 11, 'rgba(126,242,230,0.55)', 'rgba(126,242,230,0)');
    poly(ctx, [[20, 0], [10, -4.2], [12, 0], [10, 4.2]], glass ? '#6AE6DA' : '#E8F4FA', glass ? '#144B52' : '#243542', 1.2);
    ctx.restore();
    return;
  }
  ctx.save(); ctx.translate(x, y + bob);
  ell(ctx, 0, 6 - bob, 8.5, 4, 0, 'rgba(10,16,20,0.36)');
  circ(ctx, 0, 0, 8.5, 'rgba(20,30,36,0.72)', '#B88D4B', 1.2);
  drawItemIcon(ctx, kind, 0, 0, 14);
  ctx.restore();
}

export function drawResources(ctx, state) {
  const t = state.time.elapsed;
  const maxW = VISUAL_TIMING.gather || 0.2;
  const snow = (state.weather?.snowCover || 0) > 0.2 || state.weather?.kind === 'snow';
  for (const r of state.resources) {
    const wob = (r.wobbleTimer || 0) > 0 ? r.wobbleTimer / maxW : 0;
    if (wob > 0) { ctx.save(); const s = Math.sin(wob * Math.PI * 3) * 0.16 * wob; ctx.translate(r.x, r.y); ctx.scale(1 + s, 1 - s); ctx.translate(-r.x, -r.y); }
    if (r.loose) { if (r.remaining > 0) drawLoose(ctx, r.x, r.y, r.kind, t, r.id); }
    else if (r.kind === 'wood') {
      if (tileAt(state.world, r.x, r.y) === 'sand') drawWood(ctx, r.x, r.y, r.remaining, r.id);
      else drawCoastalPine(ctx, r.x, r.y, r.remaining, t, r.id, snow);
    }
    else if (r.kind === 'stone') drawStone(ctx, r.x, r.y, r.remaining);
    else if (r.kind === 'reed') drawReed(ctx, r.x, r.y, r.remaining, t, r.id);
    else if (r.kind === 'berries') drawBerries(ctx, r.x, r.y, r.remaining);
    else if (r.kind === 'fish') drawFish(ctx, r.x, r.y, r.remaining, t, r.id);
    else if (r.kind === 'mistglass') drawMistglass(ctx, r.x, r.y, r.remaining, t, r.id);
    else if (r.remaining > 0) drawLoose(ctx, r.x, r.y, r.kind, t, r.id);
    if (wob > 0) ctx.restore();
  }
  for (const b of state.baits || []) {
    const p = (t * 0.9 + (b.id || 1) * 0.3) % 1;
    ctx.save(); ctx.translate(b.x, b.y);
    circ(ctx, 0, 0, 7 + p * 17, null, b.feeding ? `rgba(126,242,230,${(1 - p) * 0.6})` : `rgba(245,204,118,${(1 - p) * 0.45})`, 1.4);
    ell(ctx, 0, 3.5, 8.5, 4, 0, 'rgba(10,18,22,0.34)');
    ell(ctx, -2, 1, 6, 3.8, -0.3, '#CC544B', '#4A1D19', 1.1);
    ell(ctx, 2.5, -0.5, 6, 3.2, 0.3, '#84C9D6', '#183340', 1.1);
    line(ctx, -5, -2.5, 5, 3, '#E5C67E', 1.6);
    ctx.restore();
  }
}

function drawCampfire(ctx, b, t) {
  const fr = b.maxFuel > 0 ? Math.max(0, Math.min(1, b.fuel / b.maxFuel)) : 0;
  ctx.save(); ctx.translate(b.x, b.y);
  // Lived-in trodden hearth clearing around campfire
  glow(ctx, 0, 2, 36, 'rgba(98,80,54,0.38)', 'rgba(84,70,48,0.16)', 'rgba(84,70,48,0)');
  circ(ctx, 0, 1, 17, 'rgba(14,12,10,0.48)');
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    ell(ctx, Math.cos(a) * 13.5, Math.sin(a) * 12, 4.4, 3.6, a, i % 2 ? '#535E69' : '#677380', '#21272E', 1.2);
  }
  ctx.lineCap = 'round'; line(ctx, -8, -5, 8, 5, '#593A22', 4); line(ctx, 8, -5, -8, 5, '#593A22', 4);
  if (fr > 0) {
    const sc = (0.55 + fr * 0.55) * (1 + Math.sin(t * 14 + b.id) * 0.12 + Math.cos(t * 23 + b.id) * 0.08);
    glow(ctx, 0, -1, 22 * sc, 'rgba(255,228,136,0.95)', 'rgba(255,134,32,0.68)', 'rgba(200,64,18,0)');
    ctx.fillStyle = '#F27B22'; ctx.beginPath(); ctx.moveTo(-7 * sc, 2); ctx.quadraticCurveTo(-8 * sc, -8 * sc, Math.sin(t * 11) * 2.5, -17 * sc); ctx.quadraticCurveTo(8 * sc, -8 * sc, 7 * sc, 2); ctx.fill();
    ctx.fillStyle = '#FFE88A'; ctx.beginPath(); ctx.moveTo(-4 * sc, 2); ctx.quadraticCurveTo(-4 * sc, -5 * sc, -Math.sin(t * 15) * 1.5, -11 * sc); ctx.quadraticCurveTo(4 * sc, -5 * sc, 4 * sc, 2); ctx.fill();
    // Deterministic rising golden sparks so every frame sparkles with fire life
    for (let i = 0; i < 4; i += 1) {
      const cyc = (t * 0.9 + i * 0.27 + b.id * 0.13) % 1;
      const sx = Math.sin(cyc * 7 + i * 2.1) * 8;
      const sy = -6 - cyc * 24;
      circ(ctx, sx, sy, 1.8 * (1 - cyc * 0.6), `rgba(255,222,126,${(1 - cyc) * 0.9})`);
    }
  } else circ(ctx, 0, 0, 6, '#4B5056');
  if ((b.cookingTimer || 0) > 0 && fr > 0) { line(ctx, -11, -10, 11, -10, '#6E4B2B', 1.6); ell(ctx, 0, -10, 5.5, 2.8, 0, '#E89D48', '#4A2408', 1); }
  ctx.restore();
  if (fr > 0 && fr < 0.35) miniBar(ctx, b.x, b.y - 24, 28, fr, '#FF9E2C');
}

function collectWallLinks(state) {
  const segs = state.wallSegments || state.walls;
  const byId = new Map();
  for (const b of state.buildings || []) byId.set(b.id, b);
  if (Array.isArray(segs)) {
    return segs.map((s) => {
      const a = byId.get(s.aId ?? s.a ?? s.fromId ?? s.from);
      const b = byId.get(s.bId ?? s.b ?? s.toId ?? s.to);
      const x1 = s.x1 ?? a?.x; const y1 = s.y1 ?? a?.y;
      const x2 = s.x2 ?? b?.x; const y2 = s.y2 ?? b?.y;
      if (!Number.isFinite(x1) || !Number.isFinite(x2)) return null;
      const hpRatio = s.maxHealth > 0 ? Math.max(0, Math.min(1, s.health / s.maxHealth)) : 1;
      return { x1, y1, x2, y2, hpRatio, hitTimer: s.hitTimer || 0 };
    }).filter(Boolean);
  }
  const walls = (state.buildings || []).filter((b) => b.kind === 'palisade' || b.kind === 'gate');
  const reach = (WALL?.linkReach || 72) + 2;
  const out = [];
  for (let i = 0; i < walls.length; i += 1) {
    const a = walls[i];
    for (let j = i + 1; j < walls.length; j += 1) {
      const b = walls[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > 4 && d <= reach) out.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, hpRatio: 1, hitTimer: 0 });
    }
  }
  return out;
}

function drawWallSegment(ctx, seg) {
  const { x1, y1, x2, y2, hpRatio, hitTimer } = seg;
  const dx = x2 - x1; const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;
  const maxH = VISUAL_TIMING.hit || 0.18;
  const hit = hitTimer > 0 ? hitTimer / maxH : 0;
  ctx.save(); ctx.lineCap = 'round';
  if (hit > 0) ctx.translate(Math.sin(hit * Math.PI * 5) * 2 * hit, 0);
  // Continuous ground shadow & sturdy twin cross-beams joining the posts
  line(ctx, x1, y1 + 8, x2, y2 + 8, 'rgba(10,16,14,0.34)', 9);
  line(ctx, x1, y1 + 1, x2, y2 + 1, '#382414', 8);
  line(ctx, x1, y1 + 1, x2, y2 + 1, '#6E4D30', 5);
  // Upright sharpened driftwood stakes spaced evenly along the wall span
  const count = Math.max(1, Math.floor((len - 4) / 10));
  for (let i = 1; i <= count; i += 1) {
    const u = i / (count + 1);
    const sx = x1 + dx * u; const sy = y1 + dy * u;
    poly(ctx, [[sx - 4, sy + 8], [sx - 4, sy - 6], [sx, sy - 12.5], [sx + 4, sy - 6], [sx + 4, sy + 8]],
      i % 2 ? '#87603E' : '#745132', '#382414', 1.3);
    poly(ctx, [[sx - 2, sy - 6], [sx, sy - 11.2], [sx + 1, sy - 6]], '#C9A47C');
  }
  line(ctx, x1, y1 - 1, x2, y2 - 1, '#CDB384', 1.9);
  line(ctx, x1, y1 + 4.5, x2, y2 + 4.5, '#CDB384', 1.9);
  if (hit > 0) line(ctx, x1, y1, x2, y2, `rgba(255,232,214,${0.48 * hit})`, 10);
  ctx.restore();
  if (hpRatio < 0.999) miniBar(ctx, (x1 + x2) * 0.5, (y1 + y2) * 0.5 - 19, 26, hpRatio, '#E66B4C');
}

function drawPalisade(ctx, b) {
  ctx.save(); ctx.translate(b.x, b.y);
  ell(ctx, 2, 8, 17, 7, 0, 'rgba(10,16,14,0.38)');
  ctx.fillStyle = '#5C4028'; ctx.fillRect(-15, -3, 30, 5);
  for (const [i, sx] of [-10, 0, 10].entries()) {
    poly(ctx, [[sx - 4.5, 9], [sx - 4.5, -7], [sx, -14], [sx + 4.5, -7], [sx + 4.5, 9]], i === 1 ? '#8F6844' : '#7D5939', '#382414', 1.4);
    poly(ctx, [[sx - 2.5, -7], [sx, -12.5], [sx + 1, -7]], '#C9A47C');
  }
  line(ctx, -14, -1, 14, -1, '#CDB384', 2); line(ctx, -14, 5, 14, 5, '#CDB384', 2);
  ctx.restore();
  if (b.health < b.maxHealth) miniBar(ctx, b.x, b.y - 21, 30, b.health / b.maxHealth, '#E66B4C');
}

function drawGate(ctx, b, _, state) {
  // Align gate smoothly with linked wall spans or neighboring posts
  let ang = 0; let found = false;
  for (const w of state?.walls || []) {
    if (w.aId === b.id || w.bId === b.id) {
      ang = Math.atan2(w.y2 - w.y1, w.x2 - w.x1);
      if (ang > Math.PI * 0.5 || ang < -Math.PI * 0.5) ang += Math.PI;
      found = true; break;
    }
  }
  if (!found) {
    const reach = (WALL?.linkReach || 72) + 2;
    for (const o of state?.buildings || []) {
      if (o.id === b.id || (o.kind !== 'palisade' && o.kind !== 'gate')) continue;
      const d = Math.hypot(o.x - b.x, o.y - b.y);
      if (d > 6 && d <= reach) {
        ang = Math.atan2(o.y - b.y, o.x - b.x);
        if (ang > Math.PI * 0.5 || ang < -Math.PI * 0.5) ang += Math.PI;
        break;
      }
    }
  }
  const near = state?.player && Math.hypot(state.player.x - b.x, state.player.y - b.y) < (b.radius || 21) + 26;
  const open = Boolean(b.open || near);
  ctx.save(); ctx.translate(b.x, b.y);
  ell(ctx, 0, 7, 23, 9, ang * 0.35, 'rgba(10,16,14,0.34)');
  ctx.save(); ctx.rotate(ang);
  // Warm stone-and-plank pass-through threshold mat meeting wall jambs cleanly
  rrect(ctx, -19, -6.5, 38, 13, 3, '#6D5D49', '#2E2216', 1.2);
  line(ctx, -14, -3, 14, -3, '#8D7B63', 1.3); line(ctx, -14, 3, 14, 3, '#8D7B63', 1.3);
  // Hinged cross-braced wooden gate leaf (swings open smoothly as the keeper walks through!)
  ctx.save();
  ctx.translate(-15, 0);
  if (open) ctx.rotate(-1.08);
  rrect(ctx, 0, -4.8, 30, 9.6, 2, '#9A7248', '#332010', 1.5);
  line(ctx, 2.5, -2.6, 27.5, 2.6, '#6B4828', 2.2);
  line(ctx, 2.5, 2.6, 27.5, -2.6, '#6B4828', 2.2);
  // Brass strap hinges & central latch bar
  rrect(ctx, 0.5, -3.6, 6.5, 2.4, 1, '#E6C27A');
  rrect(ctx, 0.5, 1.2, 6.5, 2.4, 1, '#E6C27A');
  circ(ctx, 26, 0, 2.1, open ? '#96F0A6' : '#FFD375', '#3B280D', 1);
  ctx.restore();
  // Heavy twin gatehouse posts with brass finial caps at ±18px (flush with wall jambs!)
  for (const px of [-18, 18]) {
    rrect(ctx, px - 4.6, -8.5, 9.2, 15, 2.5, '#694628', '#26170A', 1.5);
    circ(ctx, px, -5.8, 3.2, '#E0B866', '#4A3110', 1.2);
  }
  ctx.restore();
  ctx.restore();
  if (b.health < b.maxHealth) miniBar(ctx, b.x, b.y - 23, 32, b.health / b.maxHealth, '#E66B4C');
}

function lighthouseProgress(b) {
  if (b.repaired) return 1;
  const r = b.repair;
  if (typeof r === 'number') return Math.max(0, Math.min(1, r > 1 ? r / 12 : r));
  if (!r || typeof r !== 'object') return 0;
  if (typeof r.progress === 'number') return Math.max(0, Math.min(1, r.progress));
  if (typeof r.done === 'number' && typeof r.total === 'number' && r.total > 0) return Math.max(0, Math.min(1, r.done / r.total));
  const req = r.required || r.need || { mistglass: 2, stone: 4, wood: 6 };
  const keys = ['mistglass', 'stone', 'wood'];
  const total = keys.reduce((s, k) => s + (req[k] || 0), 0) || 12;
  if (r.remaining && typeof r.remaining === 'object') {
    const rem = keys.reduce((s, k) => s + Math.max(0, r.remaining[k] || 0), 0);
    return Math.max(0, Math.min(1, 1 - rem / total));
  }
  const src = r.added || r.paid || r.delivered || r;
  const done = keys.reduce((s, k) => s + Math.min(req[k] || 0, Math.max(0, src[k] || 0)), 0);
  return Math.max(0, Math.min(1, done / total));
}

function drawLighthouse(ctx, b, t, state) {
  const prog = lighthouseProgress(b);
  const dark = state?.time?.phase === 'dusk' || state?.time?.phase === 'night';
  const lit = Boolean(b.active || (b.repaired && (dark || b.lit)));
  ctx.save(); ctx.translate(b.x, b.y);

  // Pale-cyan monster-slowing ground aura when repaired and lit at dusk/night
  if (lit) {
    const sr = b.slowRadius || b.light || LIGHTHOUSE?.radius || 190;
    const pulse = 0.88 + Math.sin(t * 2.4) * 0.12;
    glow(ctx, 0, 0, sr, `rgba(126,240,234,${0.14 * pulse})`, `rgba(82,210,218,${0.08 * pulse})`, 'rgba(64,180,196,0)');
    ctx.save();
    ctx.rotate(t * 0.08);
    ctx.setLineDash([12, 9]);
    circ(ctx, 0, 0, sr, null, `rgba(148,246,240,${0.44 * pulse})`, 2.1);
    ctx.setLineDash([]);
    circ(ctx, 0, 0, sr * 0.72, null, 'rgba(126,232,226,0.16)', 1.2);
    ctx.restore();
  }

  // Long weathered coastal tower shadow
  ell(ctx, 20, 12, b.repaired ? 38 : 34, 15, 0.22, 'rgba(8,16,20,0.42)');

  if (b.repaired) {
    // State 3: Restored coastal lighthouse with whitewashed masonry, crimson bands, lantern gallery & cupola
    circ(ctx, 0, 5, 22, '#586470', '#1D242B', 1.8);
    circ(ctx, 0, 2, 18, '#778592', '#262F38', 1.4);
    poly(ctx, [[-14, 4], [-10.5, -36], [10.5, -36], [14, 4]], '#E4ECF0', '#1E2730', 1.9);
    poly(ctx, [[1, 4], [1, -36], [10.5, -36], [14, 4]], 'rgba(130,152,168,0.34)');
    // Bold crimson maritime stripe bands
    poly(ctx, [[-12.6, -7], [-11.8, -16], [11.8, -16], [12.6, -7]], '#B8392E');
    poly(ctx, [[-11.2, -24], [-10.7, -31], [10.7, -31], [11.2, -24]], '#B8392E');
    // Arched oak keeper door & porthole window
    rrect(ctx, -4.5, -3.5, 9, 10.5, 4, '#2C1D11', '#D4A852', 1.3);
    circ(ctx, 2, 2, 1.1, '#FFE294');
    circ(ctx, 0, -20, 3.2, lit ? '#FFE48A' : '#263844', '#C49A4E', 1.3);
    // Brass lantern gallery balcony & glass Fresnel lantern room
    rrect(ctx, -13.5, -38.5, 27, 4.5, 2, '#B88B4A', '#3B280E', 1.4);
    rrect(ctx, -9, -50, 18, 12, 2.5, lit ? '#FFF5B8' : '#8EB5C2', '#B88B4A', 1.6);
    line(ctx, -3, -50, -3, -38, '#7A5928', 1.2); line(ctx, 3, -50, 3, -38, '#7A5928', 1.2);
    if (lit) {
      glow(ctx, 0, -44, 28, 'rgba(255,250,204,0.95)', 'rgba(255,204,88,0.5)', 'rgba(255,176,56,0)');
      circ(ctx, 0, -44, 4.2, '#FFFFFF');
    }
    // Verdigris copper-brass cupola dome & finial
    poly(ctx, [[-11, -50], [-6.5, -56.5], [0, -59], [6.5, -56.5], [11, -50]], '#488276', '#1A302B', 1.5);
    line(ctx, 0, -59, 0, -64, '#E8C272', 1.8);
    circ(ctx, 0, -64.5, 1.8, '#FFE894');
  } else if (prog > 0.001) {
    // State 2: Under repair — rebuilt stone core, lashed timber scaffolding, partial lantern frame
    const topY = -28 - prog * 12;
    circ(ctx, 0, 4, 21, '#505C68', '#1E252B', 1.8);
    circ(ctx, -0.5, 1, 17, '#6D7A87', '#283038', 1.4);
    poly(ctx, [[-13.5, 4], [-11, topY], [11, topY], [13.5, 4]], '#8C9AA6', '#242D36', 1.8);
    poly(ctx, [[-12.2, -8], [-11.6, -16], [11.6, -16], [12.2, -8]], '#A3453A');
    rrect(ctx, -4.5, -3, 9, 10, 4, '#211B16', '#3B3026', 1.2);
    // Partial mistglass lantern frame emerging at top once > 25% repaired
    if (prog >= 0.2) {
      rrect(ctx, -8.5, topY - 9, 17, 9, 2, prog > 0.55 ? 'rgba(132,238,230,0.68)' : 'rgba(90,140,152,0.45)', '#B88B4A', 1.4);
    }
    // Lashed timber scaffolding poles & planks around the tower
    line(ctx, -16, 7, -15, topY - 4, '#7D5836', 2.8);
    line(ctx, 16, 7, 15, topY - 4, '#7D5836', 2.8);
    line(ctx, -17, -6, 17, -6, '#A67C4E', 3);
    line(ctx, -16, topY + 6, 16, topY + 6, '#A67C4E', 2.6);
    line(ctx, -15, 5, 15, -6, '#6E4B2B', 1.6);
    // Stacked driftwood & stone repair supplies beside base
    rrect(ctx, 14, 4, 11, 5, 2, '#8A6746', '#382414', 1.1);
    circ(ctx, -17, 10, 4.2, '#6A7785', '#232B32', 1.2);
  } else {
    // State 1: Ruined headland lighthouse (crumbled masonry, creeping moss, fallen brass cap)
    circ(ctx, 0, 4, 21, '#49545E', '#1E252B', 1.8);
    circ(ctx, -1, 1, 17, '#64717D', '#283038', 1.5);
    poly(ctx, [[-13, 4], [-11, -24], [-4, -29], [2, -23], [8, -27], [12, -16], [13, 4]], '#75828E', '#252D35', 1.8);
    poly(ctx, [[-12, -8], [-11.5, -16], [11.5, -16], [12, -8]], '#8F493C');
    rrect(ctx, -4.5, -3, 9, 10, 4, '#182026', '#2B353D', 1.2);
    rrect(ctx, -2, -21, 4, 6, 1.5, '#1A242B');
    circ(ctx, -10, -2, 4.5, '#3E6347'); circ(ctx, -7, 3, 4, '#4B7553');
    ell(ctx, 21, 10, 8, 5, 0.4, '#6B5230', '#2E2110', 1.4);
    line(ctx, 16, 8, 26, 12, '#C9A258', 1.4);
    circ(ctx, -18, 12, 4.2, '#5C6873', '#232B32', 1.2);
    circ(ctx, 14, -4, 3.5, '#535F6A', '#232B32', 1.2);
  }
  ctx.restore();
  if (!b.repaired && prog > 0.001) miniBar(ctx, b.x, b.y - 54, 42, prog, '#72E6DC');
}

function drawLanternPost(ctx, b, t) {
  const lit = b.fuel > 0; const lx = 6 + Math.sin(t * 2.2 + b.id) * 1.4; const ly = -14;
  ctx.save(); ctx.translate(b.x, b.y);
  ell(ctx, 1, 7, 12, 6, 0, 'rgba(10,16,20,0.4)');
  rrect(ctx, -9, 1, 18, 8, 3, '#5E6A75', '#222830', 1.4);
  ctx.strokeStyle = '#252E38'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-2, 3); ctx.lineTo(-2, -16); ctx.quadraticCurveTo(-2, -23, 6, -21); ctx.stroke();
  if (lit) glow(ctx, lx, ly, 18, 'rgba(255,245,190,0.9)', 'rgba(245,184,72,0.45)', 'rgba(245,184,72,0)');
  rrect(ctx, lx - 4.5, ly - 5.5, 9, 11, 2, lit ? '#FFF0A8' : '#3C4A52', '#B88B4A', 1.6);
  poly(ctx, [[lx - 6, ly - 5.5], [lx, ly - 9.5], [lx + 6, ly - 5.5]], '#B88B4A');
  ctx.restore();
  if (b.health < b.maxHealth) miniBar(ctx, b.x, b.y - 28, 28, b.health / b.maxHealth, '#E66B4C');
}

function drawDryingRack(ctx, b, t) {
  const sw = Math.sin(t * 2 + b.id) * 1.1;
  ctx.save(); ctx.translate(b.x, b.y); ell(ctx, 0, 8, 17, 6, 0, 'rgba(10,16,14,0.32)');
  ctx.lineCap = 'round'; line(ctx, -14, 8, -10, -10, '#6E4F32', 3); line(ctx, 14, 8, 10, -10, '#6E4F32', 3); line(ctx, -13, -9, 13, -9, '#6E4F32', 3);
  for (const fx of [-6, 0, 6]) { line(ctx, fx, -9, fx + sw * 0.5, -4, '#C9B38C', 1); ell(ctx, fx + sw, 0, 2.5, 5.2, 0.08 * sw, '#8FB4C2', '#243C47', 1); }
  ctx.restore();
  if (b.health < b.maxHealth) miniBar(ctx, b.x, b.y - 18, 28, b.health / b.maxHealth, '#E66B4C');
}

function drawHut(ctx, b, state) {
  const snow = (state.weather?.snowCover || 0) > 0.2 || state.weather?.kind === 'snow';
  const inside = (state.player.shelterId != null && state.player.shelterId === b.id) || Math.hypot(state.player.x - b.x, state.player.y - b.y) < (b.radius || 32) + 8;
  ctx.save(); ctx.translate(b.x, b.y);
  ell(ctx, 2, 14, 30, 14, 0, 'rgba(8,14,18,0.44)');
  rrect(ctx, -22, -10, 44, 24, 4, '#3D2B1D', '#24180E', 1.6);
  if (inside) { ctx.fillStyle = 'rgba(255,188,92,0.18)'; ctx.fillRect(-19, -8, 38, 20); }
  ctx.fillStyle = '#6E4C2F'; ctx.fillRect(-23, -8, 5, 22); ctx.fillRect(18, -8, 5, 22);
  ctx.fillStyle = '#20150D'; ctx.fillRect(-7, 4, 14, 11);
  // Cozy warm hearth window beside hut doorway (glows in dusk/night!)
  const duskOrNight = state.time?.phase === 'dusk' || state.time?.phase === 'night';
  rrect(ctx, -17, 5, 6, 6, 1, duskOrNight ? '#FFD878' : '#7D929E', '#3A2614', 1.1);
  if (duskOrNight) glow(ctx, -14, 8, 13, 'rgba(255,210,104,0.45)', 'rgba(255,160,52,0)');
  // Subtle built-in hut storage trunk tucked inside east wall
  rrect(ctx, 9, 4, 8, 6, 1.5, '#7A5230', '#D9B15E', 1);
  ctx.globalAlpha = inside ? 0.42 : 1;
  poly(ctx, [[-28, 3], [-22, -16], [0, -24], [22, -16], [28, 3]], '#8F6A44', '#382414', 1.8);
  poly(ctx, [[-25, 0], [-19, -14], [0, -21], [19, -14], [25, 0]], snow ? '#CFE2EE' : '#B59D69');
  const rib = snow ? '#8FAAC0' : '#6E5530';
  line(ctx, 0, -22, 0, 1, rib, 1.5); line(ctx, -14, -10, 14, -10, rib, 1.5); line(ctx, -20, -4, 20, -4, rib, 1.5);
  ctx.restore();
  if (b.health < b.maxHealth) miniBar(ctx, b.x, b.y - 30, 38, b.health / b.maxHealth, '#E66B4C');
}

function drawSnare(ctx, b) {
  const arm = b.armed !== undefined ? b.armed : !(b.triggered || b.sprung);
  ctx.save(); ctx.translate(b.x, b.y); ell(ctx, 0, 2, 13, 8, 0, 'rgba(10,16,18,0.3)');
  ell(ctx, 0, 0, arm ? 11 : 7, arm ? 7.5 : 5, 0, null, arm ? '#D4B982' : '#7A6C52', 2);
  circ(ctx, 0, 0, arm ? 7 : 4.5, null, arm ? '#B88B4A' : '#61533E', 1.6);
  for (const [px, py] of [[-9, -5], [9, -5], [-9, 5], [9, 5]]) circ(ctx, px, py, 2.1, '#5C3D22');
  ctx.restore();
  if (b.health < b.maxHealth) miniBar(ctx, b.x, b.y - 14, 24, b.health / b.maxHealth, '#E66B4C');
}

function drawStakeBed(ctx, b) {
  ctx.save(); ctx.translate(b.x, b.y);
  rrect(ctx, -14, -10, 28, 20, 4, 'rgba(10,16,18,0.34)');
  rrect(ctx, -13, -9, 26, 18, 3, '#5E4228', '#2A1B0E', 1.4);
  line(ctx, -11, -3, 11, -3, '#3D2816', 1.2); line(ctx, -11, 3, 11, 3, '#3D2816', 1.2);
  for (const sy of [-5, 1, 7]) for (const sx of [-8, 0, 8]) {
    poly(ctx, [[sx - 2.6, sy + 1], [sx, sy - 7.5], [sx + 2.6, sy + 1]], '#9A7249', '#2E1D0E', 1.1);
    poly(ctx, [[sx - 1.2, sy - 3], [sx, sy - 7.2], [sx + 0.8, sy - 3]], '#EDD5AA');
  }
  ctx.restore();
  if (b.health < b.maxHealth) miniBar(ctx, b.x, b.y - 16, 26, b.health / b.maxHealth, '#E66B4C');
}

function drawChest(ctx, b) {
  ctx.save(); ctx.translate(b.x, b.y);
  ell(ctx, 1, 8, 16, 7, 0, 'rgba(10,16,20,0.42)');
  rrect(ctx, -14, -9, 28, 19, 3, '#7A5230', '#2E1D0E', 1.6);
  line(ctx, -14, 0, 14, 0, '#D9B15E', 2);
  rrect(ctx, -3, -3, 6, 6, 1, '#F2CE74', '#4A3312', 1);
  ctx.restore();
  if (b.health < b.maxHealth) miniBar(ctx, b.x, b.y - 16, 28, b.health / b.maxHealth, '#E66B4C');
}

function drawPen(ctx, b, t) {
  const r = b.radius || 34; const ry = Math.round(r * 0.74);
  const sc = r / 34;
  ctx.save(); ctx.translate(b.x, b.y);
  rrect(ctx, -r - 2, -ry - 2, r * 2 + 4, ry * 2 + 4, 8, 'rgba(14,18,16,0.32)');
  rrect(ctx, -r + 2, -ry + 2, r * 2 - 4, ry * 2 - 4, 6, '#6E583D');
  ell(ctx, -5 * sc, 3 * sc, r * 0.66, ry * 0.56, -0.1, 'rgba(186,158,92,0.52)');
  ctx.lineCap = 'round';
  for (const [x1, y1, x2, y2] of [[-18, -7, -9, -4], [8, -10, 17, -7], [-14, 9, -4, 12], [6, 7, 15, 4], [-3, -14, 7, -12], [-22, 2, -13, 5]]) {
    line(ctx, x1 * sc, y1 * sc, x2 * sc, y2 * sc, '#D9C07C', 1.7);
  }
  rrect(ctx, -r + 8, -ry + 6, Math.round(16 * Math.min(1.3, sc)), 8, 2, '#573B22', '#26170A', 1.2);
  ctx.fillStyle = '#D9BD73'; ctx.fillRect(-r + 10, -ry + 8, Math.round(12 * Math.min(1.3, sc)), 3.5);
  rrect(ctx, -r, -ry + 3, r * 2, ry * 2 - 2, 6, null, '#3D2714', 4.8);
  rrect(ctx, -r, -ry, r * 2, ry * 2, 6, null, '#9A7248', 3.5);
  const posts = r >= 44
    ? [[-r, -ry], [-r * 0.38, -ry], [r * 0.38, -ry], [r, -ry], [-r, -ry * 0.25], [-r, ry * 0.35], [r, -ry * 0.25], [r, ry * 0.35], [-r, ry], [-r * 0.45, ry], [-11, ry], [11, ry], [r * 0.45, ry], [r, ry]]
    : [[-r, -ry], [0, -ry], [r, -ry], [-r, 0], [r, 0], [-r, ry], [-10, ry], [10, ry], [r, ry]];
  for (const [px, py] of posts) {
    rrect(ctx, px - 3.6, py - 5, 7.2, 9.5, 2, '#694628', '#26170A', 1.4);
    circ(ctx, px, py - 4, 2.3, '#CFAF82');
  }
  ctx.restore();
  drawPenOccupants(ctx, b, t);
  if (b.health < b.maxHealth) miniBar(ctx, b.x, b.y - ry - 10, 42, b.health / b.maxHealth, '#E66B4C');
}

const BUILD_DRAW = {
  campfire: drawCampfire, palisade: drawPalisade, gate: drawGate, lighthouse: drawLighthouse,
  lantern: drawLanternPost, dryingRack: drawDryingRack,
  hut: (ctx, b, _, st) => drawHut(ctx, b, st), snare: drawSnare, stakeBed: drawStakeBed,
  chest: (ctx, b, _, st) => drawChest(ctx, b, st), pen: drawPen,
};

function drawThrownSpears(ctx, state) {
  for (const { x, y, angle, item } of state.projectiles) {
    const glass = item === 'glassSpear';
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    // Flight motion trail
    ctx.lineCap = 'round';
    line(ctx, -12, 0, -34, 0, glass ? 'rgba(140,245,234,0.62)' : 'rgba(232,244,250,0.52)', 2.4);
    line(ctx, -16, 0, 14, 0, glass ? '#4B606E' : '#754F2C', 3);
    if (glass) glow(ctx, 18, 0, 10, 'rgba(126,242,230,0.7)', 'rgba(126,242,230,0)');
    poly(ctx, [[24, 0], [12, -4.6], [14.5, 0], [12, 4.6]], glass ? '#6AE6DA' : '#E8F4FA', glass ? '#144B52' : '#243542', 1.2);
    ctx.restore();
  }
}

export function drawBuildings(ctx, state) {
  const t = state.time.elapsed;
  const maxH = VISUAL_TIMING.hit || 0.18;
  // Connected palisade & gate wall spans drawn beneath posts so joints cap cleanly
  for (const seg of collectWallLinks(state)) drawWallSegment(ctx, seg);
  for (const b of state.buildings) {
    const hit = (b.hitTimer || 0) > 0 ? b.hitTimer / maxH : 0;
    if (hit > 0) { ctx.save(); ctx.translate(Math.sin(hit * Math.PI * 5) * 2.5 * hit, 0); }
    BUILD_DRAW[b.kind]?.(ctx, b, t, state);
    if (hit > 0) { circ(ctx, b.x, b.y, (b.radius || 16) + 2, `rgba(255,232,214,${0.42 * hit})`); ctx.restore(); }
  }
  drawThrownSpears(ctx, state);
}

export function drawBuildPreview(ctx, state, preview) {
  const spec = preview?.kind && BUILDINGS[preview.kind];
  if (!spec) return;
  const { x, y, valid } = preview;
  ctx.save();
  if (spec.light) { ctx.setLineDash([7, 6]); circ(ctx, x, y, spec.light, null, valid ? 'rgba(255,218,122,0.58)' : 'rgba(242,109,99,0.45)', 1.8); ctx.setLineDash([]); }
  if (preview.kind === 'palisade' || preview.kind === 'gate') {
    const reach = WALL?.linkReach || 72;
    ctx.setLineDash([5, 4]);
    for (const w of state.buildings || []) {
      if (w.kind !== 'palisade' && w.kind !== 'gate') continue;
      if (Math.hypot(w.x - x, w.y - y) <= reach) line(ctx, x, y, w.x, w.y, valid ? 'rgba(240,204,116,0.82)' : 'rgba(242,109,99,0.5)', 2.4);
    }
    ctx.setLineDash([]);
  }
  // Show attachment rings & dashed link ONLY during chest build preview (never after built)
  if (preview.kind === 'chest') {
    ctx.setLineDash([6, 5]);
    for (const h of state.buildings) {
      if (h.kind !== 'hut') continue;
      circ(ctx, h.x, h.y, spec.attachmentReach, null, 'rgba(240,204,116,0.68)', 1.8);
      circ(ctx, h.x, h.y, h.radius + spec.radius, null, 'rgba(240,204,116,0.42)', 1.2);
    }
    const owner = valid ? chestHutAt(state, x, y) : null;
    if (owner) line(ctx, x, y, owner.x, owner.y, '#96F0A6', 2.4);
    ctx.setLineDash([]);
  }
  circ(ctx, x, y, spec.radius || 16, valid ? 'rgba(116,224,148,0.35)' : 'rgba(232,90,82,0.35)', valid ? '#7EE89B' : '#F26D63', 2);
  ctx.globalAlpha = 0.65;
  const ghost = { id: 0, kind: preview.kind, x, y, radius: spec.radius, health: spec.health, maxHealth: spec.health,
    fuel: spec.fuel || 0, maxFuel: spec.maxFuel || 1, armed: true };
  BUILD_DRAW[preview.kind]?.(ctx, ghost, state.time.elapsed, state);
  ctx.restore();
}

export function getSelectedBuildKind(state) {
  const s = state.inventory.slots[state.inventory.selected];
  return s && s.count > 0 ? (ITEMS[s.item]?.building || null) : null;
}
