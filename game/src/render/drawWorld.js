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

  // 1. Deep coastal sea backdrop with gentle depth bands
  ctx.fillStyle = '#0B1C27';
  ctx.fillRect(0, 0, w, h);

  const shorelineTiles = [];
  for (let row = 0; row < world.height; row += 1) {
    for (let col = 0; col < world.width; col += 1) {
      if (tileKind(world, col, row) !== 'water') continue;
      const cx = (col + 0.5) * ts;
      const cy = (row + 0.5) * ts;
      const near1 = hasNeighborKind(world, col, row, 'sand', 1) || hasNeighborKind(world, col, row, 'grass', 1);
      const near2 = near1 || hasNeighborKind(world, col, row, 'sand', 2) || hasNeighborKind(world, col, row, 'grass', 2);
      const near3 = near2 || hasNeighborKind(world, col, row, 'sand', 3);

      if (near3) {
        ctx.fillStyle = '#133140';
        ctx.beginPath();
        ctx.arc(cx, cy, ts * 1.02, 0, Math.PI * 2);
        ctx.fill();
      }
      if (near1) {
        ctx.fillStyle = '#224F5E';
        ctx.beginPath();
        ctx.arc(cx, cy, ts * 0.86, 0, Math.PI * 2);
        ctx.fill();
        shorelineTiles.push({ x: cx, y: cy, phase: hash2d(col, row, seed) * Math.PI * 2 });
      }
    }
  }

  // 2. Smooth unified coastal sand shelf (wet border + warm dry sand interior, zero tile seams)
  ctx.fillStyle = '#99876C';
  for (let row = 0; row < world.height; row += 1) {
    for (let col = 0; col < world.width; col += 1) {
      if (tileKind(world, col, row) === 'water') continue;
      const cx = (col + 0.5) * ts;
      const cy = (row + 0.5) * ts;
      const jx = (hash2d(col, row, seed + 1) - 0.5) * 4;
      const jy = (hash2d(col, row, seed + 2) - 0.5) * 4;
      ctx.beginPath();
      ctx.arc(cx + jx, cy + jy, ts * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = '#C6B38E';
  for (let row = 0; row < world.height; row += 1) {
    for (let col = 0; col < world.width; col += 1) {
      if (tileKind(world, col, row) === 'water') continue;
      const cx = (col + 0.5) * ts;
      const cy = (row + 0.5) * ts;
      const jx = (hash2d(col, row, seed + 3) - 0.5) * 3;
      const jy = (hash2d(col, row, seed + 4) - 0.5) * 3;
      ctx.beginPath();
      ctx.arc(cx + jx, cy + jy, ts * 0.68, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 3. Smooth unified mossy coastal turf (single cohesive tone, NO fish-scale alternating dots!)
  ctx.fillStyle = '#3B523F';
  for (let row = 0; row < world.height; row += 1) {
    for (let col = 0; col < world.width; col += 1) {
      const kind = tileKind(world, col, row);
      if (kind !== 'grass' && kind !== 'rock') continue;
      const cx = (col + 0.5) * ts;
      const cy = (row + 0.5) * ts;
      const jx = (hash2d(col, row, seed + 5) - 0.5) * 4;
      const jy = (hash2d(col, row, seed + 6) - 0.5) * 4;
      ctx.beginPath();
      ctx.arc(cx + jx, cy + jy, ts * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = '#4E694D';
  for (let row = 0; row < world.height; row += 1) {
    for (let col = 0; col < world.width; col += 1) {
      const kind = tileKind(world, col, row);
      if (kind !== 'grass' && kind !== 'rock') continue;
      const cx = (col + 0.5) * ts;
      const cy = (row + 0.5) * ts;
      const jx = (hash2d(col, row, seed + 7) - 0.5) * 3;
      const jy = (hash2d(col, row, seed + 8) - 0.5) * 3;
      ctx.beginPath();
      ctx.arc(cx + jx, cy + jy, ts * 0.7, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft painterly watercolor moss/meadow variation patches clipped cleanly inside grass
  for (let row = 1; row < world.height - 1; row += 2) {
    for (let col = 1; col < world.width - 1; col += 2) {
      if (tileKind(world, col, row) !== 'grass') continue;
      const r1 = hash2d(col, row, seed + 19);
      if (r1 < 0.45) continue;
      const cx = (col + 0.5) * ts + (r1 - 0.5) * 18;
      const cy = (row + 0.5) * ts + (hash2d(col, row, seed + 20) - 0.5) * 18;
      const radius = 34 + hash2d(col, row, seed + 21) * 36;
      const lightPatch = hash2d(col, row, seed + 22) > 0.45;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
      if (lightPatch) {
        grad.addColorStop(0, 'rgba(104, 134, 88, 0.24)');
        grad.addColorStop(1, 'rgba(104, 134, 88, 0)');
      } else {
        grad.addColorStop(0, 'rgba(42, 64, 48, 0.22)');
        grad.addColorStop(1, 'rgba(42, 64, 48, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 4. Organic jagged basalt crags (faceted layered stone outcrops, zero square grid bricks)
  const rockTiles = [];
  for (let row = 0; row < world.height; row += 1) {
    for (let col = 0; col < world.width; col += 1) {
      if (tileKind(world, col, row) === 'rock') rockTiles.push({ col, row });
    }
  }

  const traceCrag = (cx, cy, baseR, col, row, salt, squashY = 0.88) => {
    const verts = 7;
    ctx.beginPath();
    for (let i = 0; i < verts; i += 1) {
      const a = (i / verts) * Math.PI * 2 + hash2d(col, row, seed + salt) * 0.6;
      const jitter = 0.78 + hash2d(col * 7 + i, row * 11 + salt, seed + 41) * 0.4;
      const r = baseR * jitter;
      const vx = cx + Math.cos(a) * r;
      const vy = cy + Math.sin(a) * r * squashY;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
  };

  // Ground drop shadow under crag cluster
  ctx.fillStyle = 'rgba(18, 25, 30, 0.52)';
  for (const { col, row } of rockTiles) {
    const cx = (col + 0.5) * ts + (hash2d(col, row, seed + 42) - 0.5) * 6;
    const cy = (row + 0.5) * ts + (hash2d(col, row, seed + 43) - 0.5) * 6;
    traceCrag(cx + 3, cy + 5, ts * 0.76, col, row, 44, 0.84);
    ctx.fill();
  }
  // Dark basalt cliff base skirt
  ctx.fillStyle = '#343E48';
  for (const { col, row } of rockTiles) {
    const cx = (col + 0.5) * ts + (hash2d(col, row, seed + 42) - 0.5) * 6;
    const cy = (row + 0.5) * ts + (hash2d(col, row, seed + 43) - 0.5) * 6;
    traceCrag(cx, cy + 2, ts * 0.72, col, row, 44, 0.86);
    ctx.fill();
  }
  // Mid weathered slate ridge body
  ctx.fillStyle = '#4E5A66';
  for (const { col, row } of rockTiles) {
    const cx = (col + 0.5) * ts + (hash2d(col, row, seed + 42) - 0.5) * 6;
    const cy = (row + 0.5) * ts + (hash2d(col, row, seed + 43) - 0.5) * 6;
    traceCrag(cx - 1, cy - 1, ts * 0.62, col, row, 45, 0.84);
    ctx.fill();
  }
  // Sunlit faceted upper stone caps & subtle crag striations
  for (const { col, row } of rockTiles) {
    const cx = (col + 0.5) * ts + (hash2d(col, row, seed + 42) - 0.5) * 6;
    const cy = (row + 0.5) * ts + (hash2d(col, row, seed + 43) - 0.5) * 6;
    const r1 = hash2d(col, row, seed + 46);
    if (r1 > 0.25) {
      ctx.fillStyle = '#6A7785';
      traceCrag(cx - 3, cy - 3.5, ts * 0.36, col, row, 47, 0.78);
      ctx.fill();
    }
    if (r1 > 0.58) {
      ctx.strokeStyle = 'rgba(22, 28, 34, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy + 1);
      ctx.lineTo(cx + 1, cy - 2);
      ctx.lineTo(cx + 7, cy + 3);
      ctx.stroke();
    }
  }

  // 5. Delicate organic micro-details: tide pebbles on sand, soft grass tufts on turf
  for (let row = 0; row < world.height; row += 1) {
    for (let col = 0; col < world.width; col += 1) {
      const kind = tileKind(world, col, row);
      const cx = (col + 0.5) * ts;
      const cy = (row + 0.5) * ts;
      const r1 = hash2d(col, row, seed + 11);
      const r2 = hash2d(col, row, seed + 12);

      if (kind === 'sand' && r1 > 0.48) {
        ctx.fillStyle = r2 > 0.5 ? 'rgba(116, 100, 76, 0.42)' : 'rgba(230, 218, 190, 0.45)';
        ctx.beginPath();
        ctx.arc(cx + (r1 - 0.5) * 18, cy + (r2 - 0.5) * 18, 1.4 + r2 * 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (kind === 'grass' && r1 > 0.58) {
        const gx = cx + (r1 - 0.5) * 18;
        const gy = cy + (r2 - 0.5) * 18;
        ctx.strokeStyle = r2 > 0.5 ? 'rgba(122, 152, 104, 0.52)' : 'rgba(44, 68, 48, 0.42)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(gx - 3, gy + 2);
        ctx.lineTo(gx - 4.5, gy - 3);
        ctx.moveTo(gx, gy + 2);
        ctx.lineTo(gx + 0.8, gy - 4.5);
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

  // Subtle snow accumulation veil across the island during snow weather (melted around warm lights)
  if (state.weather?.kind === 'snow') {
    const w = state.world.width * state.world.tileSize;
    const h = state.world.height * state.world.tileSize;
    const weight = Math.max(0.45, state.weather.intensity || 0.8);
    ctx.save();
    ctx.fillStyle = `rgba(216, 234, 246, ${0.22 * weight})`;
    ctx.fillRect(0, 0, w, h);
    // Soft snowdrift highlights scattered across land
    ctx.fillStyle = `rgba(240, 249, 255, ${0.18 * weight})`;
    for (let i = 0; i < 28; i += 1) {
      const sx = ((i * 257 + 193) % Math.max(1, w - 240)) + 120;
      const sy = ((i * 199 + 149) % Math.max(1, h - 220)) + 110;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 34 + (i % 4) * 14, 14 + (i % 3) * 6, (i % 5) * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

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
  for (const bait of state.baits) drawBait(ctx, bait, elapsed);
}

function drawBait(ctx, bait, elapsed) {
  ctx.save();
  ctx.translate(bait.x, bait.y);
  ctx.strokeStyle = '#F1CE8A';
  ctx.lineWidth = 1;
  const pulse = 0.5 + 0.5 * Math.sin(elapsed * 8 + bait.id);
  ctx.globalAlpha = 0.52 + pulse * 0.4;
  ctx.beginPath();
  ctx.ellipse(0, 1, 13 + pulse * 3, 6 + pulse * 2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#A7CCD0';
  ctx.beginPath();
  ctx.ellipse(1, 0, 6, 2.7, 0, 0, Math.PI * 2);
  ctx.moveTo(-4, 0);
  ctx.lineTo(-8, -3);
  ctx.lineTo(-8, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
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

function drawHut(ctx, b, state) {
  const snow = state.weather?.kind === 'snow';
  const p = state.player;
  const inside = Math.hypot(p.x - b.x, p.y - b.y) < (b.radius || 32) + 14;

  ctx.save();
  ctx.translate(b.x, b.y);

  // Ground shadow
  ctx.fillStyle = 'rgba(8, 14, 18, 0.44)';
  ctx.beginPath();
  ctx.ellipse(2, 14, 30, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sheltered warm plank floor visible inside hut
  ctx.fillStyle = '#3D2B1D';
  ctx.strokeStyle = '#24180E';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(-22, -10, 44, 24, 4);
  ctx.fill();
  ctx.stroke();

  // Warm interior hearth tint when player shelters inside
  if (inside) {
    ctx.fillStyle = 'rgba(255, 188, 92, 0.16)';
    ctx.fillRect(-19, -8, 38, 20);
  }

  // Timber walls & open south doorway
  ctx.fillStyle = '#6E4C2F';
  ctx.fillRect(-23, -8, 5, 22);
  ctx.fillRect(18, -8, 5, 22);
  ctx.fillStyle = '#20150D';
  ctx.fillRect(-7, 4, 14, 11);

  // Pitched driftwood & reed roof (fades softly when player steps inside)
  ctx.globalAlpha = inside ? 0.42 : 1;
  ctx.fillStyle = '#8F6A44';
  ctx.strokeStyle = '#382414';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-28, 3);
  ctx.lineTo(-22, -16);
  ctx.lineTo(0, -24);
  ctx.lineTo(22, -16);
  ctx.lineTo(28, 3);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Thatched reed roof slopes
  ctx.fillStyle = snow ? '#CFE2EE' : '#B59D69';
  ctx.beginPath();
  ctx.moveTo(-25, 0);
  ctx.lineTo(-19, -14);
  ctx.lineTo(0, -21);
  ctx.lineTo(19, -14);
  ctx.lineTo(25, 0);
  ctx.closePath();
  ctx.fill();

  // Ridge beam & plank lines
  ctx.strokeStyle = snow ? '#8FAAC0' : '#6E5530';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(0, 1);
  ctx.moveTo(-14, -10);
  ctx.lineTo(14, -10);
  ctx.moveTo(-20, -4);
  ctx.lineTo(20, -4);
  ctx.stroke();

  ctx.restore();

  if (b.health < b.maxHealth) {
    drawMiniBar(ctx, b.x, b.y - 30, 38, b.health / b.maxHealth, '#E66B4C');
  }
}

function drawSnare(ctx, b) {
  const sprung = Boolean(b.triggered || b.sprung || b.cooldown > 0);
  ctx.save();
  ctx.translate(b.x, b.y);

  ctx.fillStyle = 'rgba(10, 16, 18, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 13, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Coiled hemp snare rope & brass teeth ring
  ctx.strokeStyle = sprung ? '#8A7858' : '#D4B982';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, sprung ? 7 : 11, sprung ? 5 : 7.5, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#B88B4A';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, sprung ? 4.5 : 7, 0, Math.PI * 2);
  ctx.stroke();

  // Four corner anchor stakes
  ctx.fillStyle = '#5C3D22';
  for (const [px, py] of [[-9, -5], [9, -5], [-9, 5], [9, 5]]) {
    ctx.beginPath();
    ctx.arc(px, py, 2.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  if (b.health < b.maxHealth) {
    drawMiniBar(ctx, b.x, b.y - 14, 24, b.health / b.maxHealth, '#E66B4C');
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
      case 'hut':
        drawHut(ctx, b, state);
        break;
      case 'snare':
        drawSnare(ctx, b);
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
  else if (preview.kind === 'hut') drawHut(ctx, ghost, state);
  else if (preview.kind === 'snare') drawSnare(ctx, ghost);
  ctx.restore();
}

function playerHasSpear(state) {
  return state.inventory.slots.some((slot) => slot && slot.item === 'spear' && slot.count > 0);
}

export function drawPlayer(ctx, state) {
  const p = state.player;
  const elapsed = state.time.elapsed;
  const fx = p.facingX || 1;
  const fy = p.facingY || 0;
  const aimAngle = Math.atan2(fy, fx);
  const flip = fx < -0.15 ? -1 : 1;

  const stride = Number.isFinite(p.walkPhase) && p.moving
    ? Math.sin(p.walkPhase * Math.PI * 2)
    : p.moving
      ? Math.sin(elapsed * 14)
      : 0;
  const bob = p.moving ? Math.abs(stride) * -2.6 : Math.sin(elapsed * 2.5) * 0.6;
  const swingMax = VISUAL_TIMING.swing || 0.22;
  const swingProgress = (p.swingTimer || 0) > 0 ? p.swingTimer / swingMax : 0;
  const thrust = swingProgress > 0
    ? Math.sin(swingProgress * Math.PI) * (p.swingKind === 'spear' ? 12 : 7)
    : 0;
  const hurtFlash = p.hurtFor > 0.55;
  const hasSpear = playerHasSpear(state);
  const selected = state.inventory.slots[state.inventory.selected];
  const holdingTorch = p.torchFuel > 0 || (selected && selected.item === 'torch');

  ctx.save();
  ctx.translate(p.x, p.y);

  // Ground shadow anchored under boots
  ctx.fillStyle = 'rgba(7, 13, 18, 0.48)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 15, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  // 1. Stepping dark maritime boots (reads unmistakably as a standing character!)
  const leftFootY = 10 + stride * 2.4;
  const rightFootY = 10 - stride * 2.4;
  ctx.fillStyle = '#182028';
  ctx.strokeStyle = '#0A0F14';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-4.5, leftFootY, 4.2, 3, 0, 0, Math.PI * 2);
  ctx.ellipse(4.5, rightFootY, 4.2, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.translate(0, bob);

  // 2. Harpoon Spear aimed smoothly along aimAngle (drawn behind or in front depending on aim)
  const drawSpear = () => {
    if (!hasSpear) return;
    ctx.save();
    ctx.translate(flip * 4, 1);
    ctx.rotate(aimAngle);
    ctx.translate(thrust, 0);

    // Thick weathered driftwood shaft (longer reach silhouette)
    ctx.strokeStyle = '#754F2C';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(24, 0);
    ctx.stroke();

    // Rope binding near tip
    ctx.strokeStyle = '#D4B888';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(18, -1.2);
    ctx.lineTo(21, 1.2);
    ctx.stroke();

    // Glinting barbed steel spearhead
    ctx.fillStyle = '#E8F4FA';
    ctx.strokeStyle = '#243542';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(33, 0);
    ctx.lineTo(22, -4.8);
    ctx.lineTo(24.5, 0);
    ctx.lineTo(22, 4.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  if (fy < -0.25) drawSpear();

  // 3. Flared weathered navy-slate oilskin raincoat / cloak body (3/4 top-down proportions)
  ctx.fillStyle = hurtFlash ? '#F5BCB2' : '#25394A';
  ctx.strokeStyle = '#0E171F';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-9, -4);
  ctx.quadraticCurveTo(-13, 4, -12, 10);
  ctx.quadraticCurveTo(0, 13, 12, 10);
  ctx.quadraticCurveTo(13, 4, 9, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lighter coastal-blue coat front panel & weathered center seam
  ctx.fillStyle = hurtFlash ? '#FFE5E0' : '#355066';
  ctx.beginPath();
  ctx.moveTo(-5, -3);
  ctx.lineTo(-6, 10);
  ctx.lineTo(6, 10);
  ctx.lineTo(5, -3);
  ctx.closePath();
  ctx.fill();

  // Leather belt & glowing brass buckle
  ctx.fillStyle = '#4A311A';
  ctx.fillRect(-10.5, 3.5, 21, 3);
  ctx.fillStyle = '#EBC263';
  ctx.fillRect(-2.5, 3, 5, 4);

  // Crimson knitted sea-scarf tucked around collar
  ctx.fillStyle = '#B54238';
  ctx.strokeStyle = '#471713';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(0, -4.5, 8.5, 3.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Scarf tail trailing slightly
  ctx.fillStyle = '#9E362D';
  ctx.beginPath();
  ctx.moveTo(-flip * 4, -3);
  ctx.lineTo(-flip * 10, 2);
  ctx.lineTo(-flip * 6.5, 4);
  ctx.lineTo(-flip * 2, -2);
  ctx.closePath();
  ctx.fill();

  // 4. Head & expressive face peeking under the sou'wester hat
  ctx.fillStyle = hurtFlash ? '#FFFFFF' : '#EBC7A4';
  ctx.strokeStyle = '#4A311E';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, -9, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Eyes looking slightly toward aim direction (unless facing straight up)
  if (fy > -0.65) {
    const lookX = fx * 2.2;
    const lookY = Math.max(-1, fy * 1.4);
    ctx.fillStyle = '#182129';
    ctx.beginPath();
    ctx.arc(-2.3 + lookX, -8.5 + lookY, 1.3, 0, Math.PI * 2);
    ctx.arc(2.3 + lookX, -8.5 + lookY, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Iconic oversized bright mustard-yellow coastal Sou'wester fisherman hat!
  // Drooping wide back/side brim
  ctx.fillStyle = hurtFlash ? '#FFFFFF' : '#C98E2B';
  ctx.strokeStyle = '#4F320D';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(-flip * 1.2, -13.5, 12.2, 6.5, -flip * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tall domed oiled-canvas hat crown
  ctx.fillStyle = hurtFlash ? '#FFF2EB' : '#E5AA3C';
  ctx.beginPath();
  ctx.arc(0, -15, 7.6, Math.PI, 0);
  ctx.quadraticCurveTo(8, -11.5, 0, -11.5);
  ctx.quadraticCurveTo(-8, -11.5, -7.6, -15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bright warm sunlit highlight ridge on crown
  ctx.fillStyle = '#FAD06E';
  ctx.beginPath();
  ctx.ellipse(-1.5, -17.2, 4.2, 2.2, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // 6. Extended lantern-hand holding a distinct glowing brass storm lantern!
  const lx = -flip * 12;
  const ly = 2 + Math.sin(elapsed * 4) * 0.8;
  // Sleeve arm
  ctx.strokeStyle = '#25394A';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-flip * 8, -1);
  ctx.lineTo(lx, ly - 2);
  ctx.stroke();

  if (p.torchFuel > 0 || holdingTorch) {
    const glowR = p.torchFuel > 0 ? 18 : 11;
    const glow = ctx.createRadialGradient(lx, ly + 2, 1, lx, ly + 2, glowR);
    glow.addColorStop(0, 'rgba(255, 236, 152, 0.95)');
    glow.addColorStop(0.55, 'rgba(255, 152, 42, 0.5)');
    glow.addColorStop(1, 'rgba(255, 152, 42, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lx, ly + 2, glowR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Brass lantern housing
  ctx.fillStyle = p.torchFuel > 0 || holdingTorch ? '#FFE88A' : '#8C7A56';
  ctx.strokeStyle = '#B88B4A';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(lx - 3.6, ly - 2.5, 7.2, 8.5, 1.8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#B88B4A';
  ctx.beginPath();
  ctx.moveTo(lx - 5, ly - 2.5);
  ctx.lineTo(lx, ly - 6);
  ctx.lineTo(lx + 5, ly - 2.5);
  ctx.closePath();
  ctx.fill();

  if (fy >= -0.25) drawSpear();

  ctx.restore();
}

export function getSelectedBuildKind(state) {
  const slot = state.inventory.slots[state.inventory.selected];
  if (!slot || slot.count <= 0) return null;
  return ITEMS[slot.item]?.building || null;
}
