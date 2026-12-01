// Distinct procedural creatures (Mistling & Lurker), snare wraps, piercing eyes, and edge indicators.

import { CREATURES } from '../config.js';
import { worldToScreen } from './camera.js';
import { circ, ell, glow, line, miniBar, poly } from './shapes.js';

function isBoss(c) {
  return c.kind === 'wickeater' || Boolean(c.boss);
}

function heading(c, state) {
  if (Number.isFinite(c.angle)) return c.angle;
  let tx = state.player.x;
  let ty = state.player.y;
  if (c.kind === 'lurker') {
    let best = Math.hypot(tx - c.x, ty - c.y);
    for (const b of state.buildings) {
      const d = Math.hypot(b.x - c.x, b.y - c.y);
      if (d < best) { best = d; tx = b.x; ty = b.y; }
    }
  }
  const a = Math.atan2(ty - c.y, tx - c.x);
  return c.fleeing || c.aiState === 'flee' ? a + Math.PI : a;
}

function drawMistling(ctx, c, angle, elapsed) {
  const pulse = Math.sin(elapsed * 8 + c.id * 1.7);
  const scale = Math.max(1.15, (c.radius || 10) / 10);
  const flee = Boolean(c.fleeing || c.aiState === 'flee');
  const hitA = (c.hitTimer || 0) > 0.06 ? Math.min(0.45, c.hitTimer * 2.5) : 0;

  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  ell(ctx, -2, 5, 11, 5.5, 0, 'rgba(8,28,34,0.36)');
  ctx.lineCap = 'round';
  for (const [i, ty] of [-4.5, 0, 4.5].entries()) {
    const wave = Math.sin(elapsed * 10 + c.id + i * 1.4) * (flee ? 4.2 : 2.6);
    const len = i === 1 ? 18 : 14;
    ctx.strokeStyle = flee ? 'rgba(176,255,248,0.78)' : 'rgba(109,228,214,0.58)';
    ctx.lineWidth = i === 1 ? 3 : 2.2;
    ctx.beginPath();
    ctx.moveTo(-4, ty);
    ctx.quadraticCurveTo(-len * 0.55, ty + wave, -len, ty - wave * 0.6);
    ctx.stroke();
  }

  ctx.fillStyle = flee ? '#9CF7EE' : '#5FD4C7';
  ctx.strokeStyle = '#0D2A32';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(12, 0); ctx.quadraticCurveTo(8, -10, -2, -10.5); ctx.lineTo(3, -5.5);
  ctx.quadraticCurveTo(-7, -5, -9, 0); ctx.quadraticCurveTo(-7, 5, 3, 5.5);
  ctx.lineTo(-2, 10.5); ctx.quadraticCurveTo(8, 10, 12, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (hitA > 0) { ctx.fillStyle = `rgba(255,255,255,${hitA})`; ctx.fill(); }

  ell(ctx, 2, 0, 5.8 + pulse * 0.4, 4.2, 0, '#0D242C');
  ell(ctx, 5.5, -2.5, 2.3, 1.1, -0.25, '#D4FFFB');
  ell(ctx, 5.5, 2.5, 2.3, 1.1, 0.25, '#D4FFFB');
  ctx.restore();
}

function drawLurker(ctx, c, angle, elapsed) {
  const stomp = Math.sin(elapsed * 5 + c.id * 1.3);
  const scale = Math.max(1.22, (c.radius || 17) / 17);
  const wind = (c.tellTimer || 0) > 0 ? Math.max(0.15, 1 - c.tellTimer / (CREATURES.lurker.slamWindup || 0.42)) : 0;
  const hitA = (c.hitTimer || 0) > 0.06 ? Math.min(0.36, c.hitTimer * 2.1) : 0;
  const hull = [[15, 0], [9, -14], [-7, -16], [-17, -9], [-19, 0], [-17, 9], [-7, 16], [9, 14]];

  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  ell(ctx, -2, 6, 22, 16, 0, 'rgba(10,6,16,0.5)');
  if (wind > 0) {
    ctx.fillStyle = `rgba(255,79,123,${0.16 + wind * 0.28})`;
    ctx.strokeStyle = `rgba(255,130,162,${0.45 + wind * 0.45})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.arc(8, 0, 22 + wind * 10, -0.58, 0.58); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  ctx.lineCap = 'round';
  for (const [i, lx] of [-8, 3].entries()) {
    const step = (i === 0 ? stomp : -stomp) * 2.4;
    line(ctx, lx, -12, lx + step, -19, '#1E1124', 4);
    line(ctx, lx, 12, lx - step, 19, '#1E1124', 4);
  }

  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(8 - wind * 5.5, side * 12);
    ctx.rotate(side * (-0.28 + wind * 0.42));
    ctx.fillStyle = '#3E2747'; ctx.strokeStyle = hitA > 0 ? '#FFD4E0' : '#150B1A'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -3 * side); ctx.quadraticCurveTo(10, -8 * side, 18, 2 * side);
    ctx.quadraticCurveTo(9, 7 * side, -2, 3 * side); ctx.closePath();
    ctx.fill(); ctx.stroke();
    if (hitA > 0) { ctx.fillStyle = `rgba(255,224,234,${hitA})`; ctx.fill(); }
    ctx.strokeStyle = '#8F739C'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(2, -3 * side); ctx.quadraticCurveTo(10, -4 * side, 15, 1 * side); ctx.stroke();
    ctx.restore();
  }

  poly(ctx, hull, '#2B1A33', hitA > 0 ? '#FFD4E0' : '#120A17', hitA > 0 ? 2.4 : 2);
  poly(ctx, [[6, 0], [1, -10], [-10, -10], [-14, 0], [-10, 10], [1, 10]], '#5D4866');
  if (hitA > 0) poly(ctx, hull, `rgba(255,214,228,${hitA})`);

  ctx.strokeStyle = wind > 0 ? '#FF5E88' : '#D93460';
  ctx.lineWidth = wind > 0 ? 2.6 : 2;
  ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-2, -3); ctx.lineTo(3, 2); ctx.stroke();

  circ(ctx, 10, -5, 2.3, '#FF4F7B');
  circ(ctx, 12, 0, 2.7, '#FF4F7B');
  circ(ctx, 10, 5, 2.3, '#FF4F7B');
  circ(ctx, 12.5, 0, 1.1, '#FFD1DE');
  ctx.restore();
}

function drawWickeater(ctx, c, angle, elapsed) {
  const pulse = Math.sin(elapsed * 5.5 + c.id);
  const scale = Math.max(1.22, (c.radius || 26) / 24);
  const wind = (c.tellTimer || 0) > 0 ? Math.max(0.2, 1 - c.tellTimer / (CREATURES.wickeater?.slamWindup || 0.55)) : 0;
  const hitA = (c.hitTimer || 0) > 0.06 ? Math.min(0.35, c.hitTimer * 2) : 0;
  const hull = [[25, 0], [16, -21], [-5, -24], [-22, -16], [-26, 0], [-22, 16], [-5, 24], [16, 21]];

  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Dark abyssal boss vortex aura
  glow(ctx, -2, 0, 38 + pulse * 3, 'rgba(130,28,74,0.34)', 'rgba(20,10,32,0.28)', 'rgba(20,10,32,0)');

  if (wind > 0) {
    ctx.fillStyle = `rgba(255,64,108,${0.18 + wind * 0.28})`;
    ctx.strokeStyle = `rgba(255,190,110,${0.5 + wind * 0.45})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.arc(12, 0, 34 + wind * 14, -0.68, 0.68); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // Four writhing abyssal fog tendrils trailing behind
  ctx.lineCap = 'round';
  for (const [i, ty] of [-13, -4.5, 4.5, 13].entries()) {
    const w = Math.sin(elapsed * 7 + i * 1.6) * 5;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(109,228,214,0.52)' : 'rgba(220,56,104,0.5)';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(-14, ty);
    ctx.quadraticCurveTo(-28, ty + w, -40, ty - w * 0.7);
    ctx.stroke();
  }

  // Twin towering serrated driftwood-bone antlers / devouring mandibles
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(12 - wind * 6, s * 17);
    ctx.rotate(s * (-0.22 + wind * 0.36));
    poly(ctx, [[-4, -4 * s], [16, -9 * s], [28, 3 * s], [11, 7 * s]], '#381B45', hitA > 0 ? '#FFE2EC' : '#120718', 1.8);
    line(ctx, 2, -4 * s, 21, 1 * s, '#B884C9', 1.5);
    ctx.restore();
  }

  // Massive jagged obsidian carapace + cracked ribs
  poly(ctx, hull, '#1C0E26', hitA > 0 ? '#FFE2EC' : '#09040E', 2.4);
  poly(ctx, [[12, 0], [5, -15], [-13, -15], [-19, 0], [-13, 15], [5, 15]], '#3F2452');
  if (hitA > 0) poly(ctx, hull, `rgba(255,214,228,${hitA})`);

  // Hollow iron lantern-cage ribcore burning with a stolen flickering wick flame!
  glow(ctx, -2, 0, 14 + pulse * 2, 'rgba(255,180,72,0.9)', 'rgba(255,58,108,0.45)', 'rgba(255,58,108,0)');
  ell(ctx, -2, 0, 7.5, 6, 0, '#FF8A38', '#14081A', 1.6);
  circ(ctx, -1, 0, 3.6 + pulse * 0.4, '#FFE68A');
  line(ctx, -8, -4, 4, -4, '#241230', 1.6);
  line(ctx, -8, 4, 4, 4, '#241230', 1.6);

  // Five blazing crown eyes (golden-crimson center + 4 crimson flankers)
  for (const [ex, ey, er, col] of [[15, -9, 2.3, '#FF3B72'], [18, -4.5, 2.5, '#FF4F7B'], [20, 0, 3.4, '#FFE066'], [18, 4.5, 2.5, '#FF4F7B'], [15, 9, 2.3, '#FF3B72']]) {
    circ(ctx, ex, ey, er, col);
  }
  ctx.restore();
}

function drawSnareWrap(ctx, c, elapsed) {
  if ((c.slowedFor || 0) > 0) {
    ell(ctx, c.x, c.y + 4, (c.radius || 12) * 1.15, (c.radius || 12) * 0.55, 0, null, 'rgba(222,172,96,0.65)', 2);
  }
  if ((c.snaredFor || c.rootedFor || c.trappedFor || 0) <= 0) return;
  const r = (c.radius || 12) * 1.25;
  ctx.save();
  ctx.translate(c.x + Math.sin(elapsed * 26 + c.id) * 1.5, c.y);
  ell(ctx, 0, 2, r, r * 0.65, 0.3, null, '#E5C67E', 2.4);
  ell(ctx, 0, 2, r, r * 0.65, -0.35, null, '#E5C67E', 2.4);
  ctx.restore();
}

export function drawCreatures(ctx, state) {
  const elapsed = state.time.elapsed;
  for (const c of state.creatures) {
    const a = heading(c, state);
    if (isBoss(c)) drawWickeater(ctx, c, a, elapsed);
    else if (c.kind === 'lurker') drawLurker(ctx, c, a, elapsed);
    else drawMistling(ctx, c, a, elapsed);
    drawSnareWrap(ctx, c, elapsed);
    if (c.health < c.maxHealth && !isBoss(c)) {
      miniBar(ctx, c.x, c.y - (c.kind === 'lurker' ? 28 : 18), c.kind === 'lurker' ? 38 : 24,
        c.health / c.maxHealth, c.kind === 'lurker' ? '#FF4F7B' : '#6DE4D6');
    }
  }
}

export function drawCreatureEyesOverlay(ctx, state) {
  if (state.creatures.length === 0) return;
  const elapsed = state.time.elapsed;
  ctx.save();
  for (const c of state.creatures) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(heading(c, state));
    if (isBoss(c)) {
      const sc = Math.max(1.22, (c.radius || 26) / 24);
      ctx.scale(sc, sc);
      ctx.shadowColor = '#FF386B'; ctx.shadowBlur = 14;
      circ(ctx, -1, 0, 3.8, '#FFC966');
      circ(ctx, 18, -4.5, 2.4, '#FF4F7B');
      circ(ctx, 20, 0, 3.2, '#FFE878');
      circ(ctx, 18, 4.5, 2.4, '#FF4F7B');
    } else if (c.kind === 'lurker') {
      const sc = Math.max(1.22, (c.radius || 17) / 17);
      ctx.scale(sc, sc);
      ctx.shadowColor = '#FF386B'; ctx.shadowBlur = 10;
      circ(ctx, 10, -5, 2.2, '#FF5E88');
      circ(ctx, 12, 0, 2.6, '#FF5E88');
      circ(ctx, 10, 5, 2.2, '#FF5E88');
    } else {
      const sc = Math.max(1.15, (c.radius || 10) / 10);
      ctx.scale(sc, sc);
      ctx.shadowColor = '#6DE4D6'; ctx.shadowBlur = 8;
      ctx.globalAlpha = 0.8 + Math.sin(elapsed * 9 + c.id) * 0.2;
      ell(ctx, 5.5, -2.5, 2.1, 1, -0.25, '#CCFFFA');
      ell(ctx, 5.5, 2.5, 2.1, 1, 0.25, '#CCFFFA');
    }
    ctx.restore();
  }
  ctx.restore();
}

export function drawThreatIndicators(ctx, state, camera, viewW, viewH) {
  if (state.creatures.length === 0) return;
  const pad = 34;
  ctx.save();
  for (const c of state.creatures) {
    const pos = worldToScreen(camera, c.x, c.y, viewW, viewH);
    if (pos.x >= 20 && pos.x <= viewW - 20 && pos.y >= 20 && pos.y <= viewH - 20) continue;
    const dx = pos.x - viewW * 0.5;
    const dy = pos.y - viewH * 0.5;
    if (Math.hypot(dx, dy) > Math.max(viewW, viewH) * 1.15) continue;
    const a = Math.atan2(dy, dx);
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const t = Math.min(Math.abs(cos) > 0.001 ? (viewW * 0.5 - pad) / Math.abs(cos) : 9999,
      Math.abs(sin) > 0.001 ? (viewH * 0.5 - pad) / Math.abs(sin) : 9999);
    const big = c.kind === 'lurker';
    ctx.save();
    ctx.translate(viewW * 0.5 + cos * t, viewH * 0.5 + sin * t);
    ctx.rotate(a);
    ctx.globalAlpha = 0.65 + Math.sin(state.time.elapsed * 7 + c.id) * 0.35;
    poly(ctx, [[big ? 12 : 9, 0], [-6, big ? -7 : -5], [-3, 0], [-6, big ? 7 : 5]], big ? '#FF4F7B' : '#6DE4D6', '#0A131A', 2);
    ctx.restore();
  }
  ctx.restore();
}
