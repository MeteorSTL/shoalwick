// Procedural coastal island terrain, gatherable resources, player structures, and the Wick-Keeper.

import { BUILDINGS, ITEMS, VISUAL_TIMING } from '../config.js';

function hash2d(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + (seed >>> 0) * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 0xffffffff;
}

function tileKind(world, col, row) {
  if (col < 0 || row < 0 || col >= world.width || row >= world.height) return 'water';
  return world.tiles[row * world.width + col] || 'water';
}

function hasNeighborKind(world, col, row, kind, dist = 1) {
  for (let dy = -dist; dy <= dist; dy += 1) {
    for (let dx = -dist; dx <= dist; dx += 1) {
      if (dx === 0 && dy === 0) continue;
      if (tileKind(world, col + dx, row + dy) === kind) return true;
    }
  }
  return false;
}

export function createTerrainCache(world, seed = 1) {
  const w = world.width * world.tileSize;
  const h = world.height * world.tileSize;
  const ts = world.tileSize;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // 1. Deep sea backdrop
  ctx.fillStyle = '#0C1D28';
  ctx.fillRect(0, 0, w, h);

  // Mid sea & tidal shoal shelves around island
  const shorelineTiles = [];
  for (let row = 0; row < world.height; row += 1) {
    for (let col = 0; col < world.width; col += 1) {
      const kind = tileKind(world, col, row);
      if (kind !== 'water') continue;
      const cx = (col + 0.5) * ts;
      const cy = (row + 0.5) * ts;
      const nearLand1 = !hasNeighborKind(world, col, row, 'sand', 1)
        ? hasNeighborKind(world, col, row, 'grass', 1)
        : true;
      const nearLand2 = nearLand1 || hasNeighborKind(world, col, row, 'sand', 2) || hasNeighborKind(world, col, row, 'grass', 2);
      const nearLand3 = nearLand2 || hasNeighborKind(world, col, row, 'sand', 3);

      if (nearLand3) {
        ctx.fillStyle = '#13303F';
        ctx.beginPath();
        ctx.arc(cx, cy, ts * 0.95, 0, Math.PI * 2);
        ctx.fill();
      }
      if (nearLand1) {
        ctx.fillStyle = '#214B59';
        ctx.beginPath();
        ctx.arc(cx, cy, ts * 0.8, 0, Math.PI * 2);
        ctx.fill();
        shorelineTiles.push({ x: cx, y: cy, phase: hash2d(col, row, seed) * Math.PI * 2 });
      }
    }
  }

  // 2. Wet sand & dry sand coastal shelf (organic overlapping rounded shapes)
  for (let row = 0; row < world.height; row += 1) {
    for (let col = 0; col < world.width; col += 1) {
      const kind = tileKind(world, col, row);
      if (kind === 'water') continue;
      const cx = (col + 0.5) * ts;
      const cy = (row + 0.5) * ts;
      const jitterX = (hash2d(col, row, seed + 1) - 0.5) * 4;
      const jitterY = (hash2d(col, row, seed + 2) - 0.5) * 4;

      ctx.fillStyle = '#9B8A6F';
      ctx.beginPath();
      ctx.arc(cx + jitterX, cy + jitterY, ts * 0.74, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let row = 0; row < world.height; row += 1) {
    for (let col = 0; col < world.width; col += 1) {
      const kind = tileKind(world, col, row);
      if (kind === 'water') continue;
      const cx = (col + 0.5) * ts;
      const cy = (row + 0.5) * ts;
      const jitterX = (hash2d(col, row, seed + 3) - 0.5) * 3;
      const jitterY = (hash2d(col, row, seed + 4) - 0.5) * 3;

      ctx.fillStyle = '#C4B18C';
      ctx.beginPath();
      ctx.arc(cx + jitterX, cy + jitterY, ts * 0.64, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Coastal mossy turf (inland grass)
  for (let row = 0; row < world.height; row += 1) {
    for (let col = 0; col < world.width; col += 1) {
      const kind = tileKind(world, col, row);
      if (kind !== 'grass' && kind !== 'rock') continue;
      const cx = (col + 0.5) * ts;
      const cy = (row + 0.5) * ts;
      const jx = (hash2d(col, row, seed + 5) - 0.5) * 4;
      const jy = (hash2d(col, row, seed + 6) - 0.5) * 4;

      ctx.fillStyle = '#3C5440';
      ctx.beginPath();
      ctx.arc(cx + jx, cy + jy, ts * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  for (let row = 0; row < world.height; row += 1) {
    for (let col = 0; col < world.width; col += 1) {
      const kind = tileKind(world, col, row);
      if (kind !== 'grass' && kind !== 'rock') continue;
      const cx = (col + 0.5) * ts;
      const cy = (row + 0.5) * ts;
      const jx = (hash2d(col, row, seed + 7) - 0.5) * 3;
      const jy = (hash2d(col, row, seed + 8) - 0.5) * 3;
      const tone = hash2d(col, row, seed + 9);

      ctx.fillStyle = tone > 0.55 ? '#546E51' : '#4A644B';
      ctx.beginPath();
      ctx.arc(cx + jx, cy + jy, ts * 0.63, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Basalt rock outcrops & subtle surface details
  for (let row = 0; row < world.height; row += 1) {
    for (let col = 0; col < world.width; col += 1) {
      const kind = tileKind(world, col, row);
      const cx = (col + 0.5) * ts;
      const cy = (row + 0.5) * ts;
      const r1 = hash2d(col, row, seed + 11);
      const r2 = hash2d(col, row, seed + 12);

      if (kind === 'rock') {
        ctx.fillStyle = '#313942';
        ctx.beginPath();
        ctx.ellipse(cx + 2, cy + 3, ts * 0.6, ts * 0.52, r1 * 0.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4B5560';
        ctx.beginPath();
        ctx.ellipse(cx, cy, ts * 0.56, ts * 0.48, r1 * 0.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#687481';
        ctx.beginPath();
        ctx.ellipse(cx - 3, cy - 3, ts * 0.34, ts * 0.24, r1 * 0.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'sand' && r1 > 0.42) {
        // Scattered tide pebbles
        ctx.fillStyle = r2 > 0.5 ? 'rgba(110, 96, 74, 0.45)' : 'rgba(222, 209, 178, 0.45)';
        ctx.beginPath();
        ctx.arc(cx + (r1 - 0.5) * 18, cy + (r2 - 0.5) * 18, 1.5 + r2 * 1.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'grass' && r1 > 0.35) {
        // Subtle coastal heath tuft strokes
        const gx = cx + (r1 - 0.5) * 16;
        const gy = cy + (r2 - 0.5) * 16;
        ctx.strokeStyle = r2 > 0.5 ? 'rgba(110, 138, 96, 0.5)' : 'rgba(46, 68, 50, 0.45)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(gx - 3, gy + 2);
        ctx.lineTo(gx - 4, gy - 3);
        ctx.moveTo(gx, gy + 2);
        ctx.lineTo(gx + 1, gy - 4);
        ctx.moveTo(gx + 3, gy + 2);
        ctx.lineTo(gx + 5, gy - 2);
        ctx.stroke();
      }
    }
  }

  return { canvas, shorelineTiles, seed };
}

export function drawWorld(ctx, state, terrainCache) {
  ctx.drawImage(terrainCache.canvas, 0, 0);

  // Live gentle coastal surf foam along shoreline tiles
  const t = state.time.elapsed;
  ctx.save();
  ctx.strokeStyle = '#C9E2E4';
  ctx.lineWidth = 1.6;

  for (let i = 0; i < terrainCache.shorelineTiles.length; i += 2) {
    const s = terrainCache.shorelineTiles[i];
    const wave = (Math.sin(t * 1.6 + s.phase) + 1) * 0.5;
    ctx.globalAlpha = 0.14 + wave * 0.22;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 11 + wave * 6, s.phase, s.phase + 1.9);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWoodNode(ctx, x, y, remaining, id) {
  const angle = ((id * 53) % 100) / 100 * 1.1 - 0.55;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  if (remaining <= 0) {
    // Cut driftwood stub
    ctx.fillStyle = 'rgba(20, 28, 22, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#73563B';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C9A882';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Ground shadow
  ctx.fillStyle = 'rgba(12, 20, 18, 0.34)';
  ctx.beginPath();
  ctx.ellipse(1, 4, 14, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Primary driftwood log
  ctx.fillStyle = '#8A6746';
  ctx.strokeStyle = '#422D1B';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-13, -4, 26, 8, 3.5);
  ctx.fill();
  ctx.stroke();

  // Salt-bleached top grain highlight
  ctx.strokeStyle = '#C4A47E';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-9, -1.5);
  ctx.lineTo(8, -1.5);
  ctx.stroke();

  // Cut end ring
  ctx.fillStyle = '#C9A982';
  ctx.beginPath();
  ctx.ellipse(12, 0, 2.3, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();

  if (remaining > 1) {
    // Second crossed branch
    ctx.rotate(0.42);
    ctx.fillStyle = '#7A593A';
    ctx.beginPath();
    ctx.roundRect(-10, -7, 20, 6, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#422D1B';
    ctx.stroke();
  }
  ctx.restore();
}

function drawStoneNode(ctx, x, y, remaining) {
  if (remaining <= 0) return;
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(10, 16, 20, 0.35)';
  ctx.beginPath();
  ctx.ellipse(1, 5, 13, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main basalt rock
  ctx.fillStyle = '#5B6672';
  ctx.strokeStyle = '#252C33';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-11, 3);
  ctx.lineTo(-8, -7);
  ctx.lineTo(2, -9);
  ctx.lineTo(11, -2);
  ctx.lineTo(9, 6);
  ctx.lineTo(-4, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lit bevel facet
  ctx.fillStyle = '#8B98A6';
  ctx.beginPath();
  ctx.moveTo(-7, -6);
  ctx.lineTo(2, -8);
  ctx.lineTo(7, -3);
  ctx.lineTo(-2, -1);
  ctx.closePath();
  ctx.fill();

  if (remaining > 1) {
    ctx.fillStyle = '#4A545E';
    ctx.beginPath();
    ctx.arc(8, 4, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawReedNode(ctx, x, y, remaining, elapsed, id) {
  if (remaining <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  const sway = Math.sin(elapsed * 2.1 + id * 0.9) * 3.2;

  ctx.fillStyle = 'rgba(16, 26, 20, 0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 10, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const stalks = remaining > 1 ? [-6, -2, 2, 6, 0] : [-3, 1, 4];
  for (let i = 0; i < stalks.length; i += 1) {
    const sx = stalks[i];
    const h = 13 + (i % 3) * 3;
    ctx.strokeStyle = i % 2 === 0 ? '#7E9654' : '#657C43';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx, 4);
    ctx.quadraticCurveTo(sx + sway * 0.5, 4 - h * 0.55, sx + sway, 4 - h);
    ctx.stroke();

    // Golden reed tip
    ctx.fillStyle = '#C9B574';
    ctx.beginPath();
    ctx.ellipse(sx + sway, 4 - h, 1.8, 3.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBerryNode(ctx, x, y, remaining) {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = 'rgba(12, 20, 16, 0.34)';
  ctx.beginPath();
  ctx.ellipse(1, 5, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Coastal bush foliage
  ctx.fillStyle = '#2B4A38';
  ctx.strokeStyle = '#182C21';
  ctx.lineWidth = 1.3;
  const puffs = [[-5, 1, 7], [5, 1, 7], [0, -4, 8]];
  for (const [px, py, pr] of puffs) {
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.fillStyle = '#3E6B4F';
  ctx.beginPath();
  ctx.arc(-2, -4, 5, 0, Math.PI * 2);
  ctx.fill();

  if (remaining > 0) {
    const berries = remaining > 1
      ? [[-5, -2], [3, -5], [6, 1], [-1, 3], [-6, 3], [2, 1]]
      : [[-3, -2], [4, 0], [0, 3]];
    for (const [bx, by] of berries) {
      ctx.fillStyle = '#E64545';
      ctx.beginPath();
      ctx.arc(bx, by, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFB3B3';
      ctx.beginPath();
      ctx.arc(bx - 0.7, by - 0.7, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFishNode(ctx, x, y, remaining, elapsed, id) {
  if (remaining <= 0) return;
  ctx.save();
  ctx.translate(x, y);

  const ripple = (elapsed * 0.8 + id * 0.37) % 1;
  ctx.strokeStyle = `rgba(210, 240, 244, ${(1 - ripple) * 0.55})`;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(0, 0, 5 + ripple * 13, 0, Math.PI * 2);
  ctx.stroke();

  const swimAngle = elapsed * 1.4 + id;
  const fx = Math.cos(swimAngle) * 4;
  const fy = Math.sin(swimAngle * 2) * 2.5;
  const heading = Math.atan2(Math.cos(swimAngle * 2) * 5, -Math.sin(swimAngle) * 4);

  ctx.translate(fx, fy);
  ctx.rotate(heading);
  ctx.fillStyle = '#7EC4D4';
  ctx.strokeStyle = '#153442';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, 0, 6.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tail fin
  ctx.beginPath();
  ctx.moveTo(-6, 0);
  ctx.lineTo(-10, -3.2);
  ctx.lineTo(-10, 3.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMistglassNode(ctx, x, y, remaining, elapsed, id) {
  if (remaining <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  const pulse = 0.78 + Math.sin(elapsed * 3.5 + id) * 0.22;

  // Soft luminous ground halo
  const grad = ctx.createRadialGradient(0, 0, 1, 0, 0, 16);
  grad.addColorStop(0, `rgba(126, 242, 230, ${0.42 * pulse})`);
  grad.addColorStop(1, 'rgba(126, 242, 230, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();

  // Crystal shards
  ctx.fillStyle = '#5FD9CE';
  ctx.strokeStyle = '#144247';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(5, -2);
  ctx.lineTo(3, 6);
  ctx.lineTo(-4, 5);
  ctx.lineTo(-6, -3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#D9FFFB';
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(2, -1);
  ctx.lineTo(-2, -1);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawResources(ctx, state) {
  const elapsed = state.time.elapsed;
  const maxWobble = VISUAL_TIMING.gather || 0.2;
  for (const r of state.resources) {
    const wob = (r.wobbleTimer || 0) > 0 ? r.wobbleTimer / maxWobble : 0;
    if (wob > 0) {
      ctx.save();
      const s = Math.sin(wob * Math.PI * 3) * 0.16 * wob;
      ctx.translate(r.x, r.y);
      ctx.scale(1 + s, 1 - s);
      ctx.translate(-r.x, -r.y);
    }
    switch (r.kind) {
      case 'wood':
        drawWoodNode(ctx, r.x, r.y, r.remaining, r.id);
        break;
      case 'stone':
        drawStoneNode(ctx, r.x, r.y, r.remaining);
        break;
      case 'reed':
        drawReedNode(ctx, r.x, r.y, r.remaining, elapsed, r.id);
        break;
      case 'berries':
        drawBerryNode(ctx, r.x, r.y, r.remaining);
        break;
      case 'fish':
        drawFishNode(ctx, r.x, r.y, r.remaining, elapsed, r.id);
        break;
      case 'mistglass':
        drawMistglassNode(ctx, r.x, r.y, r.remaining, elapsed, r.id);
        break;
      default:
        break;
    }
    if (wob > 0) {
      ctx.restore();
    }
  }
}

function drawMiniBar(ctx, x, y, width, ratio, fillColor) {
  const clamped = Math.max(0, Math.min(1, ratio));
  ctx.fillStyle = 'rgba(10, 16, 22, 0.85)';
  ctx.fillRect(x - width * 0.5 - 1, y - 1, width + 2, 6);
  ctx.fillStyle = fillColor;
  ctx.fillRect(x - width * 0.5, y, width * clamped, 4);
}

function drawCampfire(ctx, b, elapsed) {
  ctx.save();
  ctx.translate(b.x, b.y);
  const fuelRatio = b.maxFuel > 0 ? Math.max(0, Math.min(1, b.fuel / b.maxFuel)) : 0;

  // Ground scorch & shadow
  ctx.fillStyle = 'rgba(14, 12, 10, 0.48)';
  ctx.beginPath();
  ctx.arc(0, 1, 17, 0, Math.PI * 2);
  ctx.fill();

  // Stone ring (7 river stones)
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2;
    const sx = Math.cos(a) * 13.5;
    const sy = Math.sin(a) * 12;
    ctx.fillStyle = i % 2 === 0 ? '#677380' : '#535E69';
    ctx.strokeStyle = '#21272E';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 4.4, 3.6, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Crossed firewood logs
  ctx.strokeStyle = '#593A22';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -5);
  ctx.lineTo(8, 5);
  ctx.moveTo(8, -5);
  ctx.lineTo(-8, 5);
  ctx.stroke();

  if (fuelRatio > 0) {
    const flicker = Math.sin(elapsed * 14 + b.id) * 0.12 + Math.cos(elapsed * 23 + b.id) * 0.08;
    const scale = (0.55 + fuelRatio * 0.55) * (1 + flicker);

    // Ember glow base
    const glow = ctx.createRadialGradient(0, -1, 1, 0, -1, 18 * scale);
    glow.addColorStop(0, 'rgba(255, 224, 130, 0.95)');
    glow.addColorStop(0.55, 'rgba(255, 138, 36, 0.65)');
    glow.addColorStop(1, 'rgba(200, 64, 18, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -1, 18 * scale, 0, Math.PI * 2);
    ctx.fill();

    // Outer flame tongue
    ctx.fillStyle = '#F27B22';
    ctx.beginPath();
    ctx.moveTo(-7 * scale, 2);
    ctx.quadraticCurveTo(-8 * scale, -8 * scale, Math.sin(elapsed * 11) * 2.5, -16 * scale);
    ctx.quadraticCurveTo(8 * scale, -8 * scale, 7 * scale, 2);
    ctx.closePath();
    ctx.fill();

    // Inner bright flame core
    ctx.fillStyle = '#FFE484';
    ctx.beginPath();
    ctx.moveTo(-4 * scale, 2);
    ctx.quadraticCurveTo(-4 * scale, -5 * scale, -Math.sin(elapsed * 15) * 1.5, -10 * scale);
    ctx.quadraticCurveTo(4 * scale, -5 * scale, 4 * scale, 2);
    ctx.closePath();
    ctx.fill();
  } else {
    // Grey ash pile when extinguished
    ctx.fillStyle = '#4B5056';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Roasting fish skewer cue when cookingTimer > 0
  if ((b.cookingTimer || 0) > 0 && fuelRatio > 0) {
    ctx.strokeStyle = '#6E4B2B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-11, -10);
    ctx.lineTo(11, -10);
    ctx.stroke();
    ctx.fillStyle = '#E89D48';
    ctx.strokeStyle = '#4A2408';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(0, -10, 5.5, 2.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  if (fuelRatio > 0 && fuelRatio < 0.35) {
    drawMiniBar(ctx, b.x, b.y - 24, 28, fuelRatio, '#FF9E2C');
  }
}

function drawPalisade(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);

  // Drop shadow
  ctx.fillStyle = 'rgba(10, 16, 14, 0.38)';
  ctx.beginPath();
  ctx.ellipse(2, 8, 17, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crossbar lashing behind stakes
  ctx.fillStyle = '#5C4028';
  ctx.fillRect(-15, -3, 30, 5);

  // Three sharpened timber stakes
  const stakes = [-10, 0, 10];
  for (let i = 0; i < stakes.length; i += 1) {
    const sx = stakes[i];
    ctx.fillStyle = i === 1 ? '#8F6844' : '#7D5939';
    ctx.strokeStyle = '#382414';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sx - 4.5, 9);
    ctx.lineTo(sx - 4.5, -7);
    ctx.lineTo(sx, -14);
    ctx.lineTo(sx + 4.5, -7);
    ctx.lineTo(sx + 4.5, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Beveled highlight on pointed tip
    ctx.fillStyle = '#C9A47C';
    ctx.beginPath();
    ctx.moveTo(sx - 2.5, -7);
    ctx.lineTo(sx, -12.5);
    ctx.lineTo(sx + 1, -7);
    ctx.closePath();
    ctx.fill();
  }

  // Rope lashings
  ctx.strokeStyle = '#CDB384';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, -1);
  ctx.lineTo(14, -1);
  ctx.moveTo(-14, 5);
  ctx.lineTo(14, 5);
  ctx.stroke();

  ctx.restore();

  if (b.health < b.maxHealth) {
    drawMiniBar(ctx, b.x, b.y - 21, 30, b.health / b.maxHealth, '#E66B4C');
  }
}

function drawLanternPost(ctx, b, elapsed) {
  ctx.save();
  ctx.translate(b.x, b.y);
  const lit = b.fuel > 0;
  const sway = Math.sin(elapsed * 2.2 + b.id) * 1.4;

  // Shadow
  ctx.fillStyle = 'rgba(10, 16, 20, 0.4)';
  ctx.beginPath();
  ctx.ellipse(1, 7, 12, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stone base plinth
  ctx.fillStyle = '#5E6A75';
  ctx.strokeStyle = '#222830';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-9, 1, 18, 8, 3);
  ctx.fill();
  ctx.stroke();

  // Curved iron post
  ctx.strokeStyle = '#252E38';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, 3);
  ctx.lineTo(-2, -16);
  ctx.quadraticCurveTo(-2, -23, 6, -21);
  ctx.stroke();

  // Hanging lantern housing
  const lx = 6 + sway;
  const ly = -14;
  if (lit) {
    const halo = ctx.createRadialGradient(lx, ly, 1, lx, ly, 18);
    halo.addColorStop(0, 'rgba(255, 245, 190, 0.9)');
    halo.addColorStop(0.55, 'rgba(245, 184, 72, 0.45)');
    halo.addColorStop(1, 'rgba(245, 184, 72, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(lx, ly, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = lit ? '#FFF0A8' : '#3C4A52';
  ctx.strokeStyle = '#B88B4A';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(lx - 4.5, ly - 5.5, 9, 11, 2);
  ctx.fill();
  ctx.stroke();

  // Brass cap
  ctx.fillStyle = '#B88B4A';
  ctx.beginPath();
  ctx.moveTo(lx - 6, ly - 5.5);
  ctx.lineTo(lx, ly - 9.5);
  ctx.lineTo(lx + 6, ly - 5.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  if (b.health < b.maxHealth) {
    drawMiniBar(ctx, b.x, b.y - 28, 28, b.health / b.maxHealth, '#E66B4C');
  }
}

function drawDryingRack(ctx, b, elapsed) {
  ctx.save();
  ctx.translate(b.x, b.y);
  const sway = Math.sin(elapsed * 2 + b.id) * 1.1;

  ctx.fillStyle = 'rgba(10, 16, 14, 0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 8, 17, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Timber A-frame supports
  ctx.strokeStyle = '#6E4F32';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, 8);
  ctx.lineTo(-10, -10);
  ctx.moveTo(14, 8);
  ctx.lineTo(10, -10);
  ctx.moveTo(-13, -9);
  ctx.lineTo(13, -9);
  ctx.stroke();

  // Hanging silver-blue fish silhouettes
  const xs = [-6, 0, 6];
  for (let i = 0; i < xs.length; i += 1) {
    const fx = xs[i];
    ctx.strokeStyle = '#C9B38C';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(fx, -9);
    ctx.lineTo(fx + sway * 0.5, -4);
    ctx.stroke();

    ctx.fillStyle = '#8FB4C2';
    ctx.strokeStyle = '#243C47';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(fx + sway, 0, 2.5, 5.2, 0.08 * sway, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  if (b.health < b.maxHealth) {
    drawMiniBar(ctx, b.x, b.y - 18, 28, b.health / b.maxHealth, '#E66B4C');
  }
}

export function drawBuildings(ctx, state) {
  const elapsed = state.time.elapsed;
  const maxHit = VISUAL_TIMING.hit || 0.18;
  for (const b of state.buildings) {
    const hit = (b.hitTimer || 0) > 0 ? b.hitTimer / maxHit : 0;
    if (hit > 0) {
      ctx.save();
      const jx = Math.sin(hit * Math.PI * 5) * 2.5 * hit;
      ctx.translate(jx, 0);
    }
    switch (b.kind) {
      case 'campfire':
        drawCampfire(ctx, b, elapsed);
        break;
      case 'palisade':
        drawPalisade(ctx, b);
        break;
      case 'lantern':
        drawLanternPost(ctx, b, elapsed);
        break;
      case 'dryingRack':
        drawDryingRack(ctx, b, elapsed);
        break;
      default:
        break;
    }
    if (hit > 0) {
      // Crisp brief impact flash overlay
      ctx.fillStyle = `rgba(255, 232, 214, ${0.42 * hit})`;
      ctx.beginPath();
      ctx.arc(b.x, b.y, (b.radius || 16) + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

export function drawBuildPreview(ctx, state, preview) {
  if (!preview || !preview.kind) return;
  const spec = BUILDINGS[preview.kind];
  if (!spec) return;

  const { x, y, valid } = preview;
  const tint = valid ? 'rgba(116, 224, 148, 0.38)' : 'rgba(232, 90, 82, 0.38)';
  const stroke = valid ? '#7EE89B' : '#F26D63';

  ctx.save();
  // Show future safe light radius for Campfire and Lantern Post
  if (spec.light) {
    ctx.strokeStyle = valid ? 'rgba(255, 218, 122, 0.58)' : 'rgba(242, 109, 99, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(x, y, spec.light, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.fillStyle = tint;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, spec.radius || 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Draw translucent silhouette of the building itself
  ctx.globalAlpha = 0.65;
  const ghost = { id: 0, kind: preview.kind, x, y, health: spec.health, maxHealth: spec.health, fuel: spec.fuel || 0, maxFuel: spec.maxFuel || 1 };
  if (preview.kind === 'campfire') drawCampfire(ctx, ghost, state.time.elapsed);
  else if (preview.kind === 'palisade') drawPalisade(ctx, ghost);
  else if (preview.kind === 'lantern') drawLanternPost(ctx, ghost, state.time.elapsed);
  else if (preview.kind === 'dryingRack') drawDryingRack(ctx, ghost, state.time.elapsed);
  ctx.restore();
}

function playerHasSpear(state) {
  return state.inventory.slots.some((slot) => slot && slot.item === 'spear' && slot.count > 0);
}

export function drawPlayer(ctx, state) {
  const p = state.player;
  const elapsed = state.time.elapsed;
  const angle = Math.atan2(p.facingY || 0, p.facingX || 1);
  const bob = Number.isFinite(p.walkPhase) && p.moving
    ? Math.sin(p.walkPhase * Math.PI * 2) * 1.9
    : p.moving
      ? Math.sin(elapsed * 14) * 1.8
      : Math.sin(elapsed * 2.5) * 0.4;
  const swingMax = VISUAL_TIMING.swing || 0.22;
  const swingProgress = (p.swingTimer || 0) > 0 ? p.swingTimer / swingMax : 0;
  const thrust = swingProgress > 0
    ? Math.sin(swingProgress * Math.PI) * (p.swingKind === 'spear' ? 10 : 6)
    : 0;
  const hurtFlash = p.hurtFor > 0.55;
  const hasSpear = playerHasSpear(state);
  const selected = state.inventory.slots[state.inventory.selected];
  const holdingTorch = p.torchFuel > 0 || (selected && selected.item === 'torch');

  ctx.save();
  ctx.translate(p.x, p.y);

  // Soft landing shadow
  ctx.fillStyle = 'rgba(8, 14, 18, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 7, 13, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);
  ctx.rotate(angle);

  // Right hand: Harpoon Spear (if crafted) or driftwood gathering grip
  if (hasSpear) {
    ctx.save();
    ctx.translate(4 + thrust, 8);
    ctx.strokeStyle = '#6E4B2B';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(13, 0);
    ctx.stroke();

    // Steel harpoon tip
    ctx.fillStyle = '#E4EFF5';
    ctx.strokeStyle = '#2B3A45';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(11, -3.5);
    ctx.lineTo(13, 0);
    ctx.lineTo(11, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Left hand: Brass storm lantern / lit torch
  ctx.save();
  ctx.translate(7, -8.5);
  if (p.torchFuel > 0) {
    const glow = ctx.createRadialGradient(2, 0, 1, 2, 0, 14);
    glow.addColorStop(0, 'rgba(255, 232, 148, 0.95)');
    glow.addColorStop(0.55, 'rgba(255, 148, 42, 0.55)');
    glow.addColorStop(1, 'rgba(255, 148, 42, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(2, 0, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = holdingTorch ? '#FFC857' : '#B88B4A';
  ctx.strokeStyle = '#382714';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(1, 0, 3.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Weathered navy coastal rain cloak shoulders
  ctx.fillStyle = hurtFlash ? '#F2B8B0' : '#243647';
  ctx.strokeStyle = '#111A22';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 10.5, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Brass cloak clasp
  ctx.fillStyle = '#E5B85B';
  ctx.beginPath();
  ctx.arc(5, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Iconic high-contrast mustard-yellow waxed oilskin sou'wester hat
  ctx.fillStyle = hurtFlash ? '#FFFFFF' : '#DDA237';
  ctx.strokeStyle = '#593A12';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(-1.5, 0, 9.2, 9.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Raised hat crown & warm sunlit crescent highlight
  ctx.fillStyle = hurtFlash ? '#FFF0EB' : '#F2C057';
  ctx.beginPath();
  ctx.arc(1.2, -1, 5.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#8C5E1C';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(-0.5, 0, 5.8, -1.2, 1.2);
  ctx.stroke();

  ctx.restore();
}

export function getSelectedBuildKind(state) {
  const slot = state.inventory.slots[state.inventory.selected];
  if (!slot || slot.count <= 0) return null;
  return ITEMS[slot.item]?.building || null;
}
