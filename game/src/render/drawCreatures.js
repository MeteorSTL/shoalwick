// Distinct procedural creatures (Mistling & Lurker), piercing fog-eyes, and off-screen threat indicators.

import { CREATURES } from '../config.js';
import { worldToScreen } from './camera.js';

function creatureHeading(c, state) {
  if (Number.isFinite(c.angle)) return c.angle;

  let targetX = state.player.x;
  let targetY = state.player.y;

  // Fallback heading if angle is absent
  if (c.kind === 'lurker' && state.buildings.length > 0) {
    let bestD = Math.hypot(targetX - c.x, targetY - c.y);
    for (const b of state.buildings) {
      const d = Math.hypot(b.x - c.x, b.y - c.y);
      if (d < bestD) {
        bestD = d;
        targetX = b.x;
        targetY = b.y;
      }
    }
  }

  let angle = Math.atan2(targetY - c.y, targetX - c.x);
  if (c.fleeing || c.aiState === 'flee') angle += Math.PI;
  return angle;
}

function drawMistling(ctx, c, angle, elapsed) {
  const pulse = Math.sin(elapsed * 8 + c.id * 1.7);
  const scale = Math.max(1.15, (c.radius || 10) / 10);
  const fleeing = Boolean(c.fleeing || c.aiState === 'flee');
  const hitAlpha = (c.hitTimer || 0) > 0.06 ? Math.min(0.45, (c.hitTimer || 0) * 2.5) : 0;

  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Ghostly ground shadow
  ctx.fillStyle = 'rgba(8, 28, 34, 0.36)';
  ctx.beginPath();
  ctx.ellipse(-2, 5, 11, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Three tattered trailing mist-ribbons
  const tails = [-4.5, 0, 4.5];
  for (let i = 0; i < tails.length; i += 1) {
    const ty = tails[i];
    const wave = Math.sin(elapsed * 10 + c.id + i * 1.4) * (fleeing ? 4.2 : 2.6);
    const len = i === 1 ? 18 : 14;
    ctx.strokeStyle = fleeing ? 'rgba(176, 255, 248, 0.78)' : 'rgba(109, 228, 214, 0.58)';
    ctx.lineWidth = i === 1 ? 3 : 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, ty);
    ctx.quadraticCurveTo(-len * 0.55, ty + wave, -len, ty - wave * 0.6);
    ctx.stroke();
  }

  // Translucent spectral cyan outer mantle with crescent horns
  ctx.fillStyle = fleeing ? '#9CF7EE' : '#5FD4C7';
  ctx.strokeStyle = '#0D2A32';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.quadraticCurveTo(8, -10, -2, -10.5);
  ctx.lineTo(3, -5.5);
  ctx.quadraticCurveTo(-7, -5, -9, 0);
  ctx.quadraticCurveTo(-7, 5, 3, 5.5);
  ctx.lineTo(-2, 10.5);
  ctx.quadraticCurveTo(8, 10, 12, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (hitAlpha > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${hitAlpha})`;
    ctx.fill();
  }

  // Dark hollow abyssal core
  ctx.fillStyle = '#0D242C';
  ctx.beginPath();
  ctx.ellipse(2, 0, 5.8 + pulse * 0.4, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Twin bright electric-cyan slit eyes
  ctx.fillStyle = '#D4FFFB';
  ctx.beginPath();
  ctx.ellipse(5.5, -2.5, 2.3, 1.1, -0.25, 0, Math.PI * 2);
  ctx.ellipse(5.5, 2.5, 2.3, 1.1, 0.25, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawLurker(ctx, c, angle, elapsed) {
  const stomp = Math.sin(elapsed * 5 + c.id * 1.3);
  const scale = Math.max(1.22, (c.radius || 17) / 17);
  const windupMax = CREATURES.lurker.slamWindup || 0.42;
  // tellTimer counts down from slamWindup -> 0 while winding up a slam
  const windup = (c.tellTimer || 0) > 0 ? Math.max(0.15, 1 - c.tellTimer / windupMax) : 0;
  // Translucent hit rim tint preserves dark-purple silhouette and crimson eyes on impact
  const hitAlpha = (c.hitTimer || 0) > 0.06 ? Math.min(0.36, (c.hitTimer || 0) * 2.1) : 0;

  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Heavy ground shadow
  ctx.fillStyle = 'rgba(10, 6, 16, 0.5)';
  ctx.beginPath();
  ctx.ellipse(-2, 6, 22, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Telegraph crimson slam wedge oriented along c.angle when tellTimer > 0
  if (windup > 0) {
    const wedgeAlpha = 0.16 + windup * 0.28;
    ctx.fillStyle = `rgba(255, 79, 123, ${wedgeAlpha})`;
    ctx.strokeStyle = `rgba(255, 130, 162, ${0.45 + windup * 0.45})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.arc(8, 0, 22 + windup * 10, -0.58, 0.58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Four articulated stubby siege legs
  ctx.strokeStyle = '#1E1124';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const legPairs = [-8, 3];
  for (let i = 0; i < legPairs.length; i += 1) {
    const lx = legPairs[i];
    const step = (i === 0 ? stomp : -stomp) * 2.4;
    ctx.beginPath();
    ctx.moveTo(lx, -12);
    ctx.lineTo(lx + step, -19);
    ctx.moveTo(lx, 12);
    ctx.lineTo(lx - step, 19);
    ctx.stroke();
  }

  // Two massive curved ramming pincer arms (pull back smoothly during tellTimer windup)
  const clawPull = windup * 5.5;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(8 - clawPull, side * 12);
    ctx.rotate(side * (-0.28 + windup * 0.42));

    ctx.fillStyle = '#3E2747';
    ctx.strokeStyle = hitAlpha > 0 ? '#FFD4E0' : '#150B1A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -3 * side);
    ctx.quadraticCurveTo(10, -8 * side, 18, 2 * side);
    ctx.quadraticCurveTo(9, 7 * side, -2, 3 * side);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (hitAlpha > 0) {
      ctx.fillStyle = `rgba(255, 224, 234, ${hitAlpha})`;
      ctx.fill();
    }

    // Jagged pale-violet claw ridge
    ctx.strokeStyle = '#8F739C';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(2, -3 * side);
    ctx.quadraticCurveTo(10, -4 * side, 15, 1 * side);
    ctx.stroke();
    ctx.restore();
  }

  // Broad barnacle-crusted carapace (always retains deep plum identity!)
  ctx.fillStyle = '#2B1A33';
  ctx.strokeStyle = hitAlpha > 0 ? '#FFD4E0' : '#120A17';
  ctx.lineWidth = hitAlpha > 0 ? 2.4 : 2;
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(9, -14);
  ctx.lineTo(-7, -16);
  ctx.lineTo(-17, -9);
  ctx.lineTo(-19, 0);
  ctx.lineTo(-17, 9);
  ctx.lineTo(-7, 16);
  ctx.lineTo(9, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Layered armored dorsal plates (barnacle slate)
  ctx.fillStyle = '#5D4866';
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(1, -10);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-10, 10);
  ctx.lineTo(1, 10);
  ctx.closePath();
  ctx.fill();

  if (hitAlpha > 0) {
    ctx.fillStyle = `rgba(255, 214, 228, ${hitAlpha})`;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(9, -14);
    ctx.lineTo(-7, -16);
    ctx.lineTo(-17, -9);
    ctx.lineTo(-19, 0);
    ctx.lineTo(-17, 9);
    ctx.lineTo(-7, 16);
    ctx.lineTo(9, 14);
    ctx.closePath();
    ctx.fill();
  }

  // Glowing cracked crimson dorsal fissure (pulses brighter during slam windup)
  ctx.strokeStyle = windup > 0 ? '#FF5E88' : '#D93460';
  ctx.lineWidth = windup > 0 ? 2.6 : 2;
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(-2, -3);
  ctx.lineTo(3, 2);
  ctx.stroke();

  // Three glowing toxic crimson-magenta eyes
  ctx.fillStyle = '#FF4F7B';
  ctx.beginPath();
  ctx.arc(10, -5, 2.3, 0, Math.PI * 2);
  ctx.arc(12, 0, 2.7, 0, Math.PI * 2);
  ctx.arc(10, 5, 2.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFD1DE';
  ctx.beginPath();
  ctx.arc(12.5, 0, 1.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCreatureHealthBar(ctx, c) {
  if (c.health >= c.maxHealth) return;
  const w = c.kind === 'lurker' ? 38 : 24;
  const yOffset = c.kind === 'lurker' ? 28 : 18;
  const ratio = Math.max(0, Math.min(1, c.health / c.maxHealth));

  ctx.fillStyle = 'rgba(10, 12, 18, 0.85)';
  ctx.fillRect(c.x - w * 0.5 - 1, c.y - yOffset - 1, w + 2, 6);
  ctx.fillStyle = c.kind === 'lurker' ? '#FF4F7B' : '#6DE4D6';
  ctx.fillRect(c.x - w * 0.5, c.y - yOffset, w * ratio, 4);
}

function drawSnareWrap(ctx, c, elapsed) {
  const snared = (c.snaredFor || c.rootedFor || c.trappedFor || 0) > 0;
  if (!snared) return;
  const r = (c.radius || 12) * 1.25;
  const shake = Math.sin(elapsed * 26 + c.id) * 1.5;
  ctx.save();
  ctx.translate(c.x + shake, c.y);
  ctx.strokeStyle = '#E5C67E';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 2, r, r * 0.65, 0.3, 0, Math.PI * 2);
  ctx.ellipse(0, 2, r, r * 0.65, -0.35, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawCreatures(ctx, state) {
  const elapsed = state.time.elapsed;
  for (const c of state.creatures) {
    const angle = creatureHeading(c, state);
    if (c.kind === 'lurker') {
      drawLurker(ctx, c, angle, elapsed);
    } else {
      drawMistling(ctx, c, angle, elapsed);
    }
    drawSnareWrap(ctx, c, elapsed);
    drawCreatureHealthBar(ctx, c);
  }
}

// Drawn ABOVE the night darkness overlay so menacing eyes pierce through deep fog.
export function drawCreatureEyesOverlay(ctx, state) {
  if (state.creatures.length === 0) return;
  const elapsed = state.time.elapsed;
  ctx.save();
  for (const c of state.creatures) {
    const angle = creatureHeading(c, state);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(angle);
    if (c.kind === 'lurker') {
      const scale = Math.max(1.22, (c.radius || 17) / 17);
      ctx.scale(scale, scale);
      ctx.shadowColor = '#FF386B';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#FF5E88';
      ctx.beginPath();
      ctx.arc(10, -5, 2.2, 0, Math.PI * 2);
      ctx.arc(12, 0, 2.6, 0, Math.PI * 2);
      ctx.arc(10, 5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const scale = Math.max(1.15, (c.radius || 10) / 10);
      ctx.scale(scale, scale);
      ctx.shadowColor = '#6DE4D6';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#CCFFFA';
      const glow = 0.8 + Math.sin(elapsed * 9 + c.id) * 0.2;
      ctx.globalAlpha = glow;
      ctx.beginPath();
      ctx.ellipse(5.5, -2.5, 2.1, 1.0, -0.25, 0, Math.PI * 2);
      ctx.ellipse(5.5, 2.5, 2.1, 1.0, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

// Subtle screen-edge chevrons so players spot approaching threats before they arrive.
export function drawThreatIndicators(ctx, state, camera, viewWidth, viewHeight) {
  if (state.creatures.length === 0) return;
  const pad = 34;

  ctx.save();
  for (const c of state.creatures) {
    const pos = worldToScreen(camera, c.x, c.y, viewWidth, viewHeight);
    if (pos.x >= 20 && pos.x <= viewWidth - 20 && pos.y >= 20 && pos.y <= viewHeight - 20) {
      continue;
    }

    const dx = pos.x - viewWidth * 0.5;
    const dy = pos.y - viewHeight * 0.5;
    const dist = Math.hypot(dx, dy);
    if (dist > Math.max(viewWidth, viewHeight) * 1.15) continue;

    const angle = Math.atan2(dy, dx);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const maxW = viewWidth * 0.5 - pad;
    const maxH = viewHeight * 0.5 - pad;
    const t = Math.min(
      Math.abs(cos) > 0.001 ? maxW / Math.abs(cos) : 9999,
      Math.abs(sin) > 0.001 ? maxH / Math.abs(sin) : 9999,
    );
    const ix = viewWidth * 0.5 + cos * t;
    const iy = viewHeight * 0.5 + sin * t;
    const isLurker = c.kind === 'lurker';
    const pulse = 0.65 + Math.sin(state.time.elapsed * 7 + c.id) * 0.35;

    ctx.save();
    ctx.translate(ix, iy);
    ctx.rotate(angle);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = isLurker ? '#FF4F7B' : '#6DE4D6';
    ctx.strokeStyle = '#0A131A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(isLurker ? 12 : 9, 0);
    ctx.lineTo(-6, isLurker ? -7 : -5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-6, isLurker ? 7 : 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
