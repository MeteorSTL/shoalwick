// Original coastal wildlife renderer: warm-cream Shorefowl and russet Tusk Boar (free & penned).

import { WILDLIFE } from '../config.js';
import { circ, ell, line, miniBar, poly } from './shapes.js';

export function drawShorefowl(ctx, a, elapsed, scale = 1) {
  const flee = a.aiState === 'flee';
  const hop = Math.abs(Math.sin(elapsed * (flee ? 16 : 6) + (a.id || 1))) * (flee ? 3 : 1.2);
  const flap = flee ? Math.sin(elapsed * 26 + (a.id || 1)) * 5 : 0;
  const hitA = (a.hitTimer || 0) > 0.05 ? Math.min(0.45, a.hitTimer * 2.5) : 0;
  const flip = Math.cos(Number.isFinite(a.angle) ? a.angle : 0) < -0.1 ? -1 : 1;

  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.scale(scale, scale);
  ell(ctx, 0, 6, 9, 4.2, 0, 'rgba(10,18,22,0.34)');
  ctx.translate(0, -hop);
  ctx.scale(flip, 1);

  line(ctx, -2, 3, -3, 7, '#E07D30', 1.6);
  line(ctx, 2, 3, 3, 7, '#E07D30', 1.6);
  poly(ctx, [[-7, 0], [-13, -3], [-12, 2]], '#58707D', '#24333B', 1);
  ell(ctx, 0, 0, 8.5, 6.2, 0, '#F5EFE0', '#5E5648', 1.3);
  ell(ctx, -1, -1 - flap * 0.4, 5.5, 3.2 + Math.abs(flap) * 0.25, -0.25 - flap * 0.06, '#647C8A', '#26363F', 1.1);
  circ(ctx, 6.5, -5, 4.4, '#FAF6EA', '#5E5648', 1.2);
  poly(ctx, [[10, -5.5], [15.5, -4], [10, -2.5]], '#EB8838', '#7A3E10', 1);
  circ(ctx, 8, -5.8, 1.1, '#182128');
  if (hitA > 0) ell(ctx, 1, -1, 10, 7, 0, `rgba(255,255,255,${hitA})`);
  ctx.restore();
}

export function drawBoar(ctx, a, elapsed, scale = 1) {
  const windMax = WILDLIFE.boar?.charge?.windup || 0.38;
  const wind = a.aiState === 'windup' && (a.tellTimer || 0) > 0 ? Math.max(0.15, 1 - a.tellTimer / windMax) : 0;
  const charge = a.aiState === 'charge' || (a.chargeFor || 0) > 0;
  const hitA = (a.hitTimer || 0) > 0.05 ? Math.min(0.4, a.hitTimer * 2.2) : 0;
  const ang = Number.isFinite(a.angle) ? a.angle : 0;
  const flip = Math.cos(ang) < -0.1 ? -1 : 1;
  const trot = Math.sin(elapsed * (charge ? 22 : 8) + (a.id || 1)) * (charge ? 3.5 : 1.8);

  ctx.save();
  ctx.translate(a.x, a.y);

  // Windup charge lane telegraph along locked angle
  if (wind > 0) {
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = `rgba(245,168,66,${0.18 + wind * 0.24})`;
    ctx.strokeStyle = `rgba(255,206,118,${0.45 + wind * 0.45})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.roundRect(10, -10, 44 + wind * 24, 20, 6); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Afterimage drag trails & speed streaks behind boar along angle during charge
  if (charge) {
    ctx.save();
    ctx.rotate(ang);
    for (const [ox, alpha] of [[-13, 0.32], [-25, 0.16]]) {
      ell(ctx, ox, 0, 12, 7.5, 0, `rgba(148,92,48,${alpha})`);
    }
    line(ctx, -10, -7, -30, -7, 'rgba(255,224,158,0.6)', 1.8);
    line(ctx, -12, 7, -32, 7, 'rgba(255,224,158,0.55)', 1.8);
    ctx.restore();
  }

  ctx.scale(scale, scale);
  ell(ctx, 0, 8, 16, 7.5, 0, 'rgba(10,14,16,0.44)');
  if (wind > 0) ctx.translate(Math.sin(elapsed * 40) * 1.4, 0);
  ctx.scale(flip, 1);

  ctx.lineCap = 'round';
  for (const [lx, s] of [[-8, 1], [-3, -1], [5, -1], [9, 1]]) line(ctx, lx, 3, lx + trot * s, 9.5, '#2E1A0E', 3.2);
  line(ctx, -13, -1, -17, -4, '#4A2B17', 1.8);
  ell(ctx, 0, 0, 14, 9.2, 0, '#85502E', '#331C0E', 1.6);
  ell(ctx, -1, -5.5, 10.5, 3.2, -0.08, '#4D2C16');
  ell(ctx, 11, -1, 7.2, 6, 0.1, '#754426', '#331C0E', 1.4);
  ell(ctx, 16.5, 0.5, 3.4, 3.8, 0, '#C98E76', '#4A2B17', 1.1);
  poly(ctx, [[14, 2.5], [21.5, -3.5], [16.5, 4.2]], '#FFF8EC', '#6E5E48', 1);
  poly(ctx, [[12.5, -2], [18.5, -7], [14.5, -0.5]], '#FFF8EC', '#6E5E48', 1);
  circ(ctx, 12.2, -3.2, 1.5, wind > 0 || charge ? '#FFD25E' : '#1F140E');
  if (hitA > 0) ell(ctx, 2, 0, 16, 10, 0, `rgba(255,230,210,${hitA})`);
  ctx.restore();
}

export function drawAnimals(ctx, state) {
  if (!state.animals?.length) return;
  const elapsed = state.time.elapsed;
  for (const a of state.animals) {
    if (a.kind === 'boar') drawBoar(ctx, a, elapsed);
    else drawShorefowl(ctx, a, elapsed);
    if ((a.snaredFor || 0) > 0 || a.aiState === 'snared') {
      const r = (a.radius || 10) * 1.3;
      ctx.save();
      ctx.translate(a.x + Math.sin(elapsed * 24 + (a.id || 1)) * 1.4, a.y);
      ell(ctx, 0, 2, r, r * 0.62, 0.28, null, '#E5C67E', 2.2);
      ell(ctx, 0, 2, r, r * 0.62, -0.32, null, '#E5C67E', 2.2);
      ctx.restore();
    }
    if (a.health < a.maxHealth) {
      miniBar(ctx, a.x, a.y - (a.kind === 'boar' ? 20 : 15), a.kind === 'boar' ? 30 : 20, a.health / a.maxHealth, '#E8A948');
    }
  }
}

export function drawPenOccupants(ctx, pen, elapsed) {
  const list = pen.animals || [];
  for (let i = 0; i < list.length; i += 1) {
    const cap = list[i];
    const o = elapsed * 0.45 + i * 2.1;
    const proxy = { id: cap.id || i + 1, x: pen.x + Math.cos(o) * (pen.radius * 0.42), y: pen.y + Math.sin(o) * (pen.radius * 0.28), angle: o + 1.57, aiState: 'wander' };
    if (cap.kind === 'boar') drawBoar(ctx, proxy, elapsed, 0.72);
    else drawShorefowl(ctx, proxy, elapsed, 0.85);
  }
  const eggs = pen.products?.egg || 0;
  const meat = pen.products?.meat || 0;
  if (eggs + meat > 0) {
    const bx = pen.x + (pen.radius || 34) - 10;
    const by = pen.y + (pen.radius || 34) * 0.52;
    circ(ctx, bx, by, 8.5, 'rgba(20,30,36,0.88)', '#E6C27A', 1.4);
    if (eggs > 0) ell(ctx, bx - (meat > 0 ? 2.2 : 0), by, 3, 4, 0.1, '#F5EFE0', '#7D6E56', 0.9);
    if (meat > 0) ell(ctx, bx + (eggs > 0 ? 2.5 : 0), by, 4, 2.6, -0.3, '#CC544B', '#4A1D19', 0.9);
  }
}
