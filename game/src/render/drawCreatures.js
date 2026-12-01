// Procedural hostile creatures: cyan Mistling, purple Lurker, and charred-gold Wickeater boss.

import { CREATURES } from '../config.js';
import { worldToScreen } from './camera.js';
import { circ, ell, glow, line, miniBar, poly } from './shapes.js';

const isBoss = (c) => c.kind === 'wickeater' || Boolean(c.boss);

function heading(c, state) {
  if (Number.isFinite(c.angle)) return c.angle;
  const a = Math.atan2(state.player.y - c.y, state.player.x - c.x);
  return c.fleeing || c.aiState === 'flee' ? a + Math.PI : a;
}

function drawMistling(ctx, c, angle, t) {
  const pulse = Math.sin(t * 8 + c.id * 1.7);
  const sc = Math.max(1.15, (c.radius || 10) / 10);
  const flee = Boolean(c.fleeing || c.aiState === 'flee');
  const hitA = (c.hitTimer || 0) > 0.06 ? Math.min(0.45, c.hitTimer * 2.5) : 0;
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(angle); ctx.scale(sc, sc);
  ell(ctx, -2, 5, 11, 5.5, 0, 'rgba(8,28,34,0.36)');
  ctx.lineCap = 'round';
  for (const [i, ty] of [-4.5, 0, 4.5].entries()) {
    const w = Math.sin(t * 10 + c.id + i * 1.4) * (flee ? 4.2 : 2.6);
    const len = i === 1 ? 18 : 14;
    ctx.strokeStyle = flee ? 'rgba(176,255,248,0.78)' : 'rgba(109,228,214,0.58)'; ctx.lineWidth = i === 1 ? 3 : 2.2;
    ctx.beginPath(); ctx.moveTo(-4, ty); ctx.quadraticCurveTo(-len * 0.55, ty + w, -len, ty - w * 0.6); ctx.stroke();
  }
  ctx.fillStyle = flee ? '#9CF7EE' : '#5FD4C7'; ctx.strokeStyle = '#0D2A32'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(12, 0); ctx.quadraticCurveTo(8, -10, -2, -10.5); ctx.lineTo(3, -5.5);
  ctx.quadraticCurveTo(-7, -5, -9, 0); ctx.quadraticCurveTo(-7, 5, 3, 5.5); ctx.lineTo(-2, 10.5); ctx.quadraticCurveTo(8, 10, 12, 0);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  if (hitA > 0) { ctx.fillStyle = `rgba(255,255,255,${hitA})`; ctx.fill(); }
  ell(ctx, 2, 0, 5.8 + pulse * 0.4, 4.2, 0, '#0D242C');
  ell(ctx, 5.5, -2.5, 2.3, 1.1, -0.25, '#D4FFFB'); ell(ctx, 5.5, 2.5, 2.3, 1.1, 0.25, '#D4FFFB');
  ctx.restore();
}

function drawLurker(ctx, c, angle, t) {
  const stomp = Math.sin(t * 5 + c.id * 1.3);
  const sc = Math.max(1.22, (c.radius || 17) / 17);
  const wind = (c.tellTimer || 0) > 0 ? Math.max(0.15, 1 - c.tellTimer / (CREATURES.lurker.slamWindup || 0.42)) : 0;
  const hitA = (c.hitTimer || 0) > 0.06 ? Math.min(0.36, c.hitTimer * 2.1) : 0;
  const hull = [[15, 0], [9, -14], [-7, -16], [-17, -9], [-19, 0], [-17, 9], [-7, 16], [9, 14]];
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(angle); ctx.scale(sc, sc);
  ell(ctx, -2, 6, 22, 16, 0, 'rgba(10,6,16,0.5)');
  if (wind > 0) {
    ctx.fillStyle = `rgba(255,79,123,${0.16 + wind * 0.28})`; ctx.strokeStyle = `rgba(255,130,162,${0.45 + wind * 0.45})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.arc(8, 0, 22 + wind * 10, -0.58, 0.58); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.lineCap = 'round';
  for (const [i, lx] of [-8, 3].entries()) {
    const s = (i === 0 ? stomp : -stomp) * 2.4;
    line(ctx, lx, -12, lx + s, -19, '#1E1124', 4); line(ctx, lx, 12, lx - s, 19, '#1E1124', 4);
  }
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(8 - wind * 5.5, s * 12); ctx.rotate(s * (-0.28 + wind * 0.42));
    ctx.fillStyle = '#3E2747'; ctx.strokeStyle = hitA > 0 ? '#FFD4E0' : '#150B1A'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(-4, -3 * s); ctx.quadraticCurveTo(10, -8 * s, 18, 2 * s); ctx.quadraticCurveTo(9, 7 * s, -2, 3 * s); ctx.closePath();
    ctx.fill(); ctx.stroke();
    if (hitA > 0) { ctx.fillStyle = `rgba(255,224,234,${hitA})`; ctx.fill(); }
    ctx.strokeStyle = '#8F739C'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(2, -3 * s); ctx.quadraticCurveTo(10, -4 * s, 15, 1 * s); ctx.stroke();
    ctx.restore();
  }
  poly(ctx, hull, '#2B1A33', hitA > 0 ? '#FFD4E0' : '#120A17', hitA > 0 ? 2.4 : 2);
  poly(ctx, [[6, 0], [1, -10], [-10, -10], [-14, 0], [-10, 10], [1, 10]], '#5D4866');
  if (hitA > 0) poly(ctx, hull, `rgba(255,214,228,${hitA})`);
  ctx.strokeStyle = wind > 0 ? '#FF5E88' : '#D93460'; ctx.lineWidth = wind > 0 ? 2.6 : 2;
  ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-2, -3); ctx.lineTo(3, 2); ctx.stroke();
  for (const [x, y, r, col] of [[10, -5, 2.3, '#FF4F7B'], [12, 0, 2.7, '#FF4F7B'], [10, 5, 2.3, '#FF4F7B'], [12.5, 0, 1.1, '#FFD1DE']]) circ(ctx, x, y, r, col);
  ctx.restore();
}

function drawWickeater(ctx, c, angle, t) {
  const pulse = Math.sin(t * 5.5 + c.id);
  const sc = Math.max(1.26, (c.radius || 26) / 23);
  const wind = (c.tellTimer || 0) > 0 ? Math.max(0.2, 1 - c.tellTimer / (CREATURES.wickeater?.slamWindup || 0.72)) : 0;
  const hitA = (c.hitTimer || 0) > 0.06 ? Math.min(0.35, c.hitTimer * 2) : 0;
  const hull = [[26, 0], [17, -22], [-5, -25], [-23, -17], [-27, 0], [-23, 17], [-5, 25], [17, 22]];
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(angle); ctx.scale(sc, sc);
  glow(ctx, 0, 0, 44 + pulse * 3, 'rgba(255,164,52,0.38)', 'rgba(28,18,10,0.42)', 'rgba(18,12,8,0)');
  if (wind > 0) {
    ctx.fillStyle = `rgba(255,148,44,${0.2 + wind * 0.28})`; ctx.strokeStyle = `rgba(255,228,120,${0.55 + wind * 0.42})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.arc(12, 0, 34 + wind * 14, -0.68, 0.68); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.lineCap = 'round';
  for (const [i, ty] of [-14, -5, 5, 14].entries()) {
    const w = Math.sin(t * 7 + i * 1.6) * 5;
    ctx.strokeStyle = i % 2 ? 'rgba(54,40,28,0.68)' : 'rgba(255,176,64,0.58)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-14, ty); ctx.quadraticCurveTo(-28, ty + w, -42, ty - w * 0.7); ctx.stroke();
  }
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(12 - wind * 6, s * 17); ctx.rotate(s * (-0.22 + wind * 0.36));
    poly(ctx, [[-4, -4 * s], [16, -9 * s], [30, 3 * s], [11, 7 * s]], '#2B2118', hitA > 0 ? '#FFF2CC' : '#0E0A07', 1.8);
    line(ctx, 2, -4 * s, 23, 1 * s, '#E2B14D', 2); ctx.restore();
  }
  poly(ctx, hull, '#16120F', hitA > 0 ? '#FFF2CC' : '#080605', 2.4);
  poly(ctx, [[13, 0], [5, -16], [-13, -16], [-20, 0], [-13, 16], [5, 16]], '#3B2D1E', '#B8893A', 1.6);
  if (hitA > 0) poly(ctx, hull, `rgba(255,236,196,${hitA})`);
  glow(ctx, -1, 0, 24 + pulse * 3, 'rgba(255,232,128,0.95)', 'rgba(255,134,32,0.62)', 'rgba(255,110,20,0)');
  ell(ctx, -1, 0, 11.5, 9.5, 0, '#FF8C24', '#1A120A', 1.8);
  ell(ctx, 0, 0, 7.2 + pulse * 0.6, 6 + pulse * 0.5, 0, '#FFF29C');
  line(ctx, -11, -5, 9, -5, '#1D150E', 2); line(ctx, -11, 5, 9, 5, '#1D150E', 2); line(ctx, -1, -9, -1, 9, '#1D150E', 1.8);
  for (const [x, y, r, col] of [[15, -9.5, 2.4, '#FF9E2C'], [18.5, -4.8, 2.7, '#FFC44D'], [21, 0, 3.8, '#FFF7B2'], [18.5, 4.8, 2.7, '#FFC44D'], [15, 9.5, 2.4, '#FF9E2C']]) circ(ctx, x, y, r, col);
  ctx.restore();
}

export function drawCreatures(ctx, state) {
  const t = state.time.elapsed;
  for (const c of state.creatures) {
    const a = heading(c, state);
    if (isBoss(c)) drawWickeater(ctx, c, a, t);
    else if (c.kind === 'lurker') drawLurker(ctx, c, a, t);
    else drawMistling(ctx, c, a, t);
    if ((c.slowedFor || 0) > 0) ell(ctx, c.x, c.y + 4, (c.radius || 12) * 1.15, (c.radius || 12) * 0.55, 0, null, 'rgba(222,172,96,0.65)', 2);
    if ((c.snaredFor || 0) > 0) {
      const r = (c.radius || 12) * 1.25;
      ctx.save(); ctx.translate(c.x + Math.sin(t * 26 + c.id) * 1.5, c.y);
      ell(ctx, 0, 2, r, r * 0.65, 0.3, null, '#E5C67E', 2.4); ell(ctx, 0, 2, r, r * 0.65, -0.35, null, '#E5C67E', 2.4);
      ctx.restore();
    }
    if (c.health < c.maxHealth && !isBoss(c)) {
      miniBar(ctx, c.x, c.y - (c.kind === 'lurker' ? 28 : 18), c.kind === 'lurker' ? 38 : 24, c.health / c.maxHealth, c.kind === 'lurker' ? '#FF4F7B' : '#6DE4D6');
    }
  }
}

export function drawCreatureEyesOverlay(ctx, state) {
  if (!state.creatures.length) return;
  const t = state.time.elapsed;
  ctx.save();
  for (const c of state.creatures) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(heading(c, state));
    if (isBoss(c)) {
      const sc = Math.max(1.26, (c.radius || 26) / 23); ctx.scale(sc, sc);
      ctx.shadowColor = '#FF9E2C'; ctx.shadowBlur = 16;
      ell(ctx, 0, 0, 7.5, 6.2, 0, '#FFE47A');
      circ(ctx, 18.5, -4.8, 2.5, '#FFB84D'); circ(ctx, 21, 0, 3.5, '#FFF7B2'); circ(ctx, 18.5, 4.8, 2.5, '#FFB84D');
    } else if (c.kind === 'lurker') {
      const sc = Math.max(1.22, (c.radius || 17) / 17); ctx.scale(sc, sc);
      ctx.shadowColor = '#FF386B'; ctx.shadowBlur = 10;
      circ(ctx, 10, -5, 2.2, '#FF5E88'); circ(ctx, 12, 0, 2.6, '#FF5E88'); circ(ctx, 10, 5, 2.2, '#FF5E88');
    } else {
      const sc = Math.max(1.15, (c.radius || 10) / 10); ctx.scale(sc, sc);
      ctx.shadowColor = '#6DE4D6'; ctx.shadowBlur = 8; ctx.globalAlpha = 0.8 + Math.sin(t * 9 + c.id) * 0.2;
      ell(ctx, 5.5, -2.5, 2.1, 1, -0.25, '#CCFFFA'); ell(ctx, 5.5, 2.5, 2.1, 1, 0.25, '#CCFFFA');
    }
    ctx.restore();
  }
  ctx.restore();
}

export function drawThreatIndicators(ctx, state, cam, viewW, viewH) {
  if (!state.creatures.length) return;
  const pad = 34;
  ctx.save();
  for (const c of state.creatures) {
    const pos = worldToScreen(cam, c.x, c.y, viewW, viewH);
    if (pos.x >= 20 && pos.x <= viewW - 20 && pos.y >= 20 && pos.y <= viewH - 20) continue;
    const dx = pos.x - viewW * 0.5; const dy = pos.y - viewH * 0.5;
    if (Math.hypot(dx, dy) > Math.max(viewW, viewH) * 1.15) continue;
    const a = Math.atan2(dy, dx); const cos = Math.cos(a); const sin = Math.sin(a);
    const t = Math.min(Math.abs(cos) > 0.001 ? (viewW * 0.5 - pad) / Math.abs(cos) : 9999, Math.abs(sin) > 0.001 ? (viewH * 0.5 - pad) / Math.abs(sin) : 9999);
    const boss = isBoss(c); const big = boss || c.kind === 'lurker';
    ctx.save(); ctx.translate(viewW * 0.5 + cos * t, viewH * 0.5 + sin * t); ctx.rotate(a);
    ctx.globalAlpha = 0.65 + Math.sin(state.time.elapsed * 7 + c.id) * 0.35;
    poly(ctx, [[boss ? 15 : big ? 12 : 9, 0], [-6, big ? -7 : -5], [-3, 0], [-6, big ? 7 : 5]], boss ? '#FFC84D' : big ? '#FF4F7B' : '#6DE4D6', '#0A131A', 2);
    ctx.restore();
  }
  ctx.restore();
}
