// Coastal resources, baits, player structures (Campfire, Hut, Snare, Stake Bed, Chest, Pen), and previews.

import { BUILDINGS, ITEMS, VISUAL_TIMING } from '../config.js';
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
  ctx.save(); ctx.translate(b.x, b.y);
  rrect(ctx, -r - 2, -ry - 2, r * 2 + 4, ry * 2 + 4, 8, 'rgba(14,18,16,0.32)');
  rrect(ctx, -r + 2, -ry + 2, r * 2 - 4, ry * 2 - 4, 6, '#6E583D');
  ell(ctx, -6, 3, r * 0.62, ry * 0.52, -0.1, 'rgba(186,158,92,0.52)');
  ctx.lineCap = 'round';
  for (const [x1, y1, x2, y2] of [[-18, -7, -9, -4], [8, -10, 17, -7], [-14, 9, -4, 12], [6, 7, 15, 4]]) line(ctx, x1, y1, x2, y2, '#D9C07C', 1.7);
  rrect(ctx, -r + 7, -ry + 6, 15, 7, 2, '#573B22', '#26170A', 1.2);
  ctx.fillStyle = '#D9BD73'; ctx.fillRect(-r + 9, -ry + 8, 11, 3);
  rrect(ctx, -r, -ry + 3, r * 2, ry * 2 - 2, 6, null, '#3D2714', 4.6);
  rrect(ctx, -r, -ry, r * 2, ry * 2, 6, null, '#9A7248', 3.4);
  for (const [px, py] of [[-r, -ry], [0, -ry], [r, -ry], [-r, 0], [r, 0], [-r, ry], [-10, ry], [10, ry], [r, ry]]) {
    rrect(ctx, px - 3.6, py - 5, 7.2, 9.5, 2, '#694628', '#26170A', 1.4);
    circ(ctx, px, py - 4, 2.3, '#CFAF82');
  }
  ctx.restore();
  drawPenOccupants(ctx, b, t);
  if (b.health < b.maxHealth) miniBar(ctx, b.x, b.y - ry - 10, 38, b.health / b.maxHealth, '#E66B4C');
}

const BUILD_DRAW = {
  campfire: drawCampfire, palisade: drawPalisade, lantern: drawLanternPost, dryingRack: drawDryingRack,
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
