// Original coastal wildlife renderer: warm-cream Shorefowl and russet Tusk Boar (free & penned).

import { WILDLIFE } from '../config.js';
import { circ, ell, line, miniBar, poly } from './shapes.js';

export function drawShorefowl(ctx, a, t, scale = 1) {
  const sleep = a.aiState === 'sleep' || a.aiState === 'sleeping' || Boolean(a.sleeping);
  const flee = !sleep && a.aiState === 'flee';
  const hop = sleep ? 0 : Math.abs(Math.sin(t * (flee ? 16 : 6) + (a.id || 1))) * (flee ? 3 : 1.2);
  const flap = flee ? Math.sin(t * 26 + (a.id || 1)) * 5 : 0;
  const hitA = (a.hitTimer || 0) > 0.05 ? Math.min(0.45, a.hitTimer * 2.5) : 0;
  const flip = Math.cos(Number.isFinite(a.angle) ? a.angle : 0) < -0.1 ? -1 : 1;
  ctx.save(); ctx.translate(a.x, a.y); ctx.scale(scale, scale);
  ell(ctx, 0, 6, 9, 4.2, 0, 'rgba(10,18,22,0.34)');
  ctx.translate(0, sleep ? 2 : -hop); ctx.scale(flip, 1);
  if (!sleep) { line(ctx, -2, 3, -3, 7, '#E07D30', 1.6); line(ctx, 2, 3, 3, 7, '#E07D30', 1.6); }
  poly(ctx, [[-7, 0], [-13, -3], [-12, 2]], '#58707D', '#24333B', 1);
  ell(ctx, 0, 0, 8.5, sleep ? 5.4 : 6.2, 0, '#F5EFE0', '#5E5648', 1.3);
  ell(ctx, -1, -1 - flap * 0.4, 5.5, 3.2 + Math.abs(flap) * 0.25, -0.25 - flap * 0.06, '#647C8A', '#26363F', 1.1);
  circ(ctx, 6.5, sleep ? -2.5 : -5, 4.4, '#FAF6EA', '#5E5648', 1.2);
  poly(ctx, [[10, sleep ? -3 : -5.5], [15.5, sleep ? -1.5 : -4], [10, sleep ? 0 : -2.5]], '#EB8838', '#7A3E10', 1);
  if (sleep) line(ctx, 6.6, -2.6, 9.2, -2.6, '#182128', 1.2);
  else circ(ctx, 8, -5.8, 1.1, '#182128');
  if (hitA > 0) ell(ctx, 1, -1, 10, 7, 0, `rgba(255,255,255,${hitA})`);
  ctx.restore();
}

export function drawBoar(ctx, a, t, scale = 1) {
  const sleep = a.aiState === 'sleep' || a.aiState === 'sleeping' || Boolean(a.sleeping);
  const wind = !sleep && a.aiState === 'windup' && (a.tellTimer || 0) > 0 ? Math.max(0.15, 1 - a.tellTimer / (WILDLIFE.boar?.charge?.windup || 0.38)) : 0;
  const chg = !sleep && (a.aiState === 'charge' || (a.chargeFor || 0) > 0);
  const hitA = (a.hitTimer || 0) > 0.05 ? Math.min(0.4, a.hitTimer * 2.2) : 0;
  const ang = Number.isFinite(a.angle) ? a.angle : 0;
  const flip = Math.cos(ang) < -0.1 ? -1 : 1;
  const trot = sleep ? 0 : Math.sin(t * (chg ? 22 : 8) + (a.id || 1)) * (chg ? 3.5 : 1.8);
  ctx.save(); ctx.translate(a.x, a.y);
  if (wind > 0) {
    ctx.save(); ctx.rotate(ang);
    ctx.fillStyle = `rgba(245,168,66,${0.18 + wind * 0.24})`; ctx.strokeStyle = `rgba(255,206,118,${0.45 + wind * 0.45})`; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(10, -10, 44 + wind * 24, 20, 6); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  if (chg) {
    ctx.save(); ctx.rotate(ang);
    ell(ctx, -13, 0, 12, 7.5, 0, 'rgba(148,92,48,0.32)'); ell(ctx, -25, 0, 12, 7.5, 0, 'rgba(148,92,48,0.16)');
    line(ctx, -10, -7, -30, -7, 'rgba(255,224,158,0.6)', 1.8); line(ctx, -12, 7, -32, 7, 'rgba(255,224,158,0.55)', 1.8);
    ctx.restore();
  }
  ctx.scale(scale, scale); ell(ctx, 0, 8, 16, 7.5, 0, 'rgba(10,14,16,0.44)');
  if (wind > 0) ctx.translate(Math.sin(t * 40) * 1.4, 0);
  if (sleep) ctx.translate(0, 2.5);
  ctx.scale(flip, 1); ctx.lineCap = 'round';
  if (!sleep) for (const [lx, s] of [[-8, 1], [-3, -1], [5, -1], [9, 1]]) line(ctx, lx, 3, lx + trot * s, 9.5, '#2E1A0E', 3.2);
  line(ctx, -13, -1, -17, -4, '#4A2B17', 1.8);
  ell(ctx, 0, 0, 14, sleep ? 8.4 : 9.2, 0, '#85502E', '#331C0E', 1.6);
  ell(ctx, -1, -5.5, 10.5, 3.2, -0.08, '#4D2C16');
  ell(ctx, 11, sleep ? 1 : -1, 7.2, 6, 0.1, '#754426', '#331C0E', 1.4);
  ell(ctx, 16.5, sleep ? 2.5 : 0.5, 3.4, 3.8, 0, '#C98E76', '#4A2B17', 1.1);
  poly(ctx, [[14, 2.5], [21.5, -3.5], [16.5, 4.2]], '#FFF8EC', '#6E5E48', 1);
  poly(ctx, [[12.5, -2], [18.5, -7], [14.5, -0.5]], '#FFF8EC', '#6E5E48', 1);
  if (sleep) line(ctx, 10.5, -1, 13.8, -1, '#1F140E', 1.4);
  else circ(ctx, 12.2, -3.2, 1.5, wind > 0 || chg ? '#FFD25E' : '#1F140E');
  if (hitA > 0) ell(ctx, 2, 0, 16, 10, 0, `rgba(255,230,210,${hitA})`);
  ctx.restore();
}

function drawSleepZzz(ctx, x, y, t, id) {
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < 3; i += 1) {
    const cyc = (t * 0.55 + i * 0.33 + (id || 1) * 0.17) % 1;
    const zx = x + 6 + cyc * 9 + Math.sin(cyc * 6) * 2.5;
    const zy = y - 10 - cyc * 18;
    ctx.globalAlpha = cyc < 0.2 ? cyc * 4.5 : Math.max(0, (1 - cyc) * 1.15);
    ctx.font = `bold ${Math.round(7 + cyc * 4)}px "Trebuchet MS", sans-serif`;
    ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(8,14,22,0.9)';
    const ch = cyc > 0.55 ? 'Z' : 'z';
    ctx.strokeText(ch, zx, zy); ctx.fillStyle = '#D8EEFF'; ctx.fillText(ch, zx, zy);
  }
  ctx.restore();
}

export function drawAnimals(ctx, state) {
  if (!state.animals?.length) return;
  const t = state.time.elapsed;
  for (const a of state.animals) {
    if (a.kind === 'boar') drawBoar(ctx, a, t); else drawShorefowl(ctx, a, t);
    if (a.aiState === 'sleep' || a.aiState === 'sleeping' || a.sleeping) {
      drawSleepZzz(ctx, a.x, a.y - (a.kind === 'boar' ? 5 : 2), t, a.id);
    }
    if ((a.snaredFor || 0) > 0 || a.aiState === 'snared') {
      const r = (a.radius || 10) * 1.3;
      ctx.save(); ctx.translate(a.x + Math.sin(t * 24 + (a.id || 1)) * 1.4, a.y);
      ell(ctx, 0, 2, r, r * 0.62, 0.28, null, '#E5C67E', 2.2); ell(ctx, 0, 2, r, r * 0.62, -0.32, null, '#E5C67E', 2.2);
      ctx.restore();
    }
    if (a.health < a.maxHealth) miniBar(ctx, a.x, a.y - (a.kind === 'boar' ? 20 : 15), a.kind === 'boar' ? 30 : 20, a.health / a.maxHealth, '#E8A948');
  }
}

export function drawPenOccupants(ctx, pen, t) {
  const r = pen.radius || 34;
  const ry = r * 0.74;
  const eggs = pen.products?.egg || 0;
  const meat = pen.products?.meat || 0;
  // Visible speckled shorefowl eggs nestled on a woven straw nest on the pen floor!
  if (eggs > 0) {
    const nx = pen.x - r * 0.42; const ny = pen.y + ry * 0.34;
    ell(ctx, nx, ny + 2, 13.5, 8.5, 0, 'rgba(30,22,12,0.34)');
    ell(ctx, nx, ny, 13, 8, 0, '#9E7F43', '#523C1B', 1.4);
    ell(ctx, nx, ny, 9.5, 5.6, 0, '#C7A65C');
    const offsets = [[-4.5, -1.2], [2.5, -2], [-1, 2.2], [5.5, 1.5], [-6.5, 2.5], [1.5, -4.5]];
    const shown = Math.min(eggs, offsets.length);
    for (let i = 0; i < shown; i += 1) {
      const [ox, oy] = offsets[i];
      ell(ctx, nx + ox, ny + oy + 1.4, 3.8, 2.2, 0, 'rgba(20,16,10,0.28)');
      ell(ctx, nx + ox, ny + oy, 3.8, 4.9, (i % 2 ? 0.18 : -0.15), '#F7F1E2', '#6E5D46', 1.15);
      ell(ctx, nx + ox - 1.1, ny + oy - 1.4, 1.2, 1.8, -0.1, '#FFFFFF');
      circ(ctx, nx + ox + 1.1, ny + oy + 1, 0.7, '#B09876');
    }
  }
  const caps = pen.animals || [];
  for (const [i, cap] of caps.entries()) {
    const o = t * 0.45 + i * ((Math.PI * 2) / Math.max(1, caps.length)) + 0.4;
    const radScale = caps.length > 2 ? (i % 2 ? 0.52 : 0.34) : 0.42;
    const p = {
      id: cap.id || i + 1,
      x: pen.x + Math.cos(o) * r * radScale,
      y: pen.y + Math.sin(o) * ry * (radScale * 0.88),
      angle: o + 1.57,
      aiState: 'wander',
    };
    if (cap.kind === 'boar') drawBoar(ctx, p, t, r >= 44 ? 0.82 : 0.72);
    else drawShorefowl(ctx, p, t, r >= 44 ? 0.94 : 0.85);
  }
  if (meat > 0) {
    const bx = pen.x + r - 11; const by = pen.y + ry * 0.62;
    circ(ctx, bx, by, 8.5, 'rgba(20,30,36,0.88)', '#E6C27A', 1.4);
    ell(ctx, bx, by, 4.4, 2.9, -0.3, '#CC544B', '#4A1D19', 1);
  }
}
