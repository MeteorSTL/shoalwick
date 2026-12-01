// Baked coastal island terrain cache, animated surf foam, and winter snow cover.

import { circ, glow } from './shapes.js';

function hash2d(x, y, seed) {
  let h = (x * 374761393 + y * 668265263 + (seed >>> 0) * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 0xffffffff;
}

function tileKind(world, col, row) {
  if (col < 0 || row < 0 || col >= world.width || row >= world.height) return 'water';
  return world.tiles[row * world.width + col] || 'water';
}

function nearKind(world, col, row, kinds, dist) {
  for (let dy = -dist; dy <= dist; dy += 1) {
    for (let dx = -dist; dx <= dist; dx += 1) {
      if ((dx || dy) && kinds.includes(tileKind(world, col + dx, row + dy))) return true;
    }
  }
  return false;
}

export function createTerrainCache(world, seed = 1) {
  const ts = world.tileSize;
  const w = world.width * ts;
  const h = world.height * ts;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0B1C27';
  ctx.fillRect(0, 0, w, h);

  const shorelineTiles = [];
  const land = [];
  const turf = [];
  const rocks = [];
  for (let row = 0; row < world.height; row += 1) {
    for (let col = 0; col < world.width; col += 1) {
      const k = tileKind(world, col, row);
      const cx = (col + 0.5) * ts;
      const cy = (row + 0.5) * ts;
      if (k === 'water') {
        const n1 = nearKind(world, col, row, ['sand', 'grass'], 1);
        const n3 = n1 || nearKind(world, col, row, ['sand', 'grass'], 3);
        if (n3) circ(ctx, cx, cy, ts * 1.02, '#133140');
        if (n1) {
          circ(ctx, cx, cy, ts * 0.86, '#224F5E');
          shorelineTiles.push({ x: cx, y: cy, phase: hash2d(col, row, seed) * Math.PI * 2 });
        }
      } else {
        land.push([col, row, cx, cy]);
        if (k === 'grass' || k === 'rock') turf.push([col, row, cx, cy]);
        if (k === 'rock') rocks.push([col, row, cx, cy]);
      }
    }
  }

  const paintLayer = (list, fill, rad, s1, s2, jit) => {
    ctx.fillStyle = fill;
    for (const [col, row, cx, cy] of list) {
      const jx = (hash2d(col, row, seed + s1) - 0.5) * jit;
      const jy = (hash2d(col, row, seed + s2) - 0.5) * jit;
      ctx.beginPath();
      ctx.arc(cx + jx, cy + jy, ts * rad, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  paintLayer(land, '#99876C', 0.8, 1, 2, 4);
  paintLayer(land, '#C6B38E', 0.68, 3, 4, 3);
  paintLayer(turf, '#3B523F', 0.78, 5, 6, 4);
  paintLayer(turf, '#4E694D', 0.7, 7, 8, 3);

  // Soft painterly moss variation patches
  for (let row = 1; row < world.height - 1; row += 2) {
    for (let col = 1; col < world.width - 1; col += 2) {
      if (tileKind(world, col, row) !== 'grass') continue;
      const r1 = hash2d(col, row, seed + 19);
      if (r1 < 0.45) continue;
      const cx = (col + 0.5) * ts + (r1 - 0.5) * 18;
      const cy = (row + 0.5) * ts + (hash2d(col, row, seed + 20) - 0.5) * 18;
      const rad = 34 + hash2d(col, row, seed + 21) * 36;
      const c = hash2d(col, row, seed + 22) > 0.45 ? '104, 134, 88' : '42, 64, 48';
      glow(ctx, cx, cy, rad, `rgba(${c}, 0.23)`, `rgba(${c}, 0)`);
    }
  }

  // Jagged organic basalt crag outcrops
  const crag = (cx, cy, baseR, col, row, salt, sy) => {
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + hash2d(col, row, seed + salt) * 0.6;
      const r = baseR * (0.78 + hash2d(col * 7 + i, row * 11 + salt, seed + 41) * 0.4);
      const vx = cx + Math.cos(a) * r;
      const vy = cy + Math.sin(a) * r * sy;
      if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
  };

  const rockPos = rocks.map(([col, row, cx, cy]) => [
    col, row, cx + (hash2d(col, row, seed + 42) - 0.5) * 6, cy + (hash2d(col, row, seed + 43) - 0.5) * 6,
  ]);
  for (const [fill, dx, dy, r, salt, sy] of [
    ['rgba(18, 25, 30, 0.52)', 3, 5, 0.76, 44, 0.84],
    ['#343E48', 0, 2, 0.72, 44, 0.86],
    ['#4E5A66', -1, -1, 0.62, 45, 0.84],
  ]) {
    ctx.fillStyle = fill;
    for (const [col, row, cx, cy] of rockPos) crag(cx + dx, cy + dy, ts * r, col, row, salt, sy);
  }
  for (const [col, row, cx, cy] of rockPos) {
    const r1 = hash2d(col, row, seed + 46);
    if (r1 > 0.25) { ctx.fillStyle = '#6A7785'; crag(cx - 3, cy - 3.5, ts * 0.36, col, row, 47, 0.78); }
    if (r1 > 0.58) {
      ctx.strokeStyle = 'rgba(22, 28, 34, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy + 1); ctx.lineTo(cx + 1, cy - 2); ctx.lineTo(cx + 7, cy + 3);
      ctx.stroke();
    }
  }

  // Pebbles & coastal grass tufts
  for (const [col, row, cx, cy] of land) {
    const k = tileKind(world, col, row);
    const r1 = hash2d(col, row, seed + 11);
    const r2 = hash2d(col, row, seed + 12);
    if (k === 'sand' && r1 > 0.48) {
      circ(ctx, cx + (r1 - 0.5) * 18, cy + (r2 - 0.5) * 18, 1.4 + r2 * 1.5,
        r2 > 0.5 ? 'rgba(116,100,76,0.42)' : 'rgba(230,218,190,0.45)');
    } else if (k === 'grass' && r1 > 0.58) {
      const gx = cx + (r1 - 0.5) * 18;
      const gy = cy + (r2 - 0.5) * 18;
      ctx.strokeStyle = r2 > 0.5 ? 'rgba(122,152,104,0.52)' : 'rgba(44,68,48,0.42)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(gx - 3, gy + 2); ctx.lineTo(gx - 4.5, gy - 3);
      ctx.moveTo(gx, gy + 2); ctx.lineTo(gx + 0.8, gy - 4.5);
      ctx.moveTo(gx + 3, gy + 2); ctx.lineTo(gx + 5, gy - 2);
      ctx.stroke();
    }
  }

  // Pre-bake smooth seamless winter snow layer (opaque land mask so zero overlapping circle seams!)
  const snowCanvas = document.createElement('canvas');
  snowCanvas.width = w;
  snowCanvas.height = h;
  const sctx = snowCanvas.getContext('2d');
  sctx.fillStyle = '#E4F0F7';
  for (const [col, row, cx, cy] of turf) {
    const jx = (hash2d(col, row, seed + 7) - 0.5) * 3;
    const jy = (hash2d(col, row, seed + 8) - 0.5) * 3;
    sctx.beginPath();
    sctx.arc(cx + jx, cy + jy, ts * 0.72, 0, Math.PI * 2);
    sctx.fill();
  }
  sctx.globalCompositeOperation = 'source-atop';
  for (let row = 1; row < world.height - 1; row += 2) {
    for (let col = 1; col < world.width - 1; col += 2) {
      if (tileKind(world, col, row) !== 'grass') continue;
      const r1 = hash2d(col, row, seed + 61);
      if (r1 < 0.35) continue;
      const cx = (col + 0.5) * ts + (r1 - 0.5) * 20;
      const cy = (row + 0.5) * ts + (hash2d(col, row, seed + 62) - 0.5) * 20;
      const rad = 42 + hash2d(col, row, seed + 63) * 44;
      const c = hash2d(col, row, seed + 64) > 0.48 ? '255, 255, 255' : '176, 202, 224';
      glow(sctx, cx, cy, rad, `rgba(${c}, 0.36)`, `rgba(${c}, 0)`);
    }
  }
  sctx.globalCompositeOperation = 'source-over';

  return { canvas, snowCanvas, shorelineTiles, seed };
}

export function drawWorld(ctx, state, terrainCache) {
  ctx.drawImage(terrainCache.canvas, 0, 0);

  const snowCover = Number.isFinite(state.weather?.snowCover)
    ? state.weather.snowCover
    : (state.weather?.kind === 'snow' ? (state.weather.intensity || 0.8) : 0);
  if (snowCover > 0.02 && terrainCache.snowCanvas) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.76, snowCover * 0.72);
    ctx.drawImage(terrainCache.snowCanvas, 0, 0);
    ctx.globalAlpha = 1;
    // Soft warm thawed ground clearings around lit fires & lanterns
    for (const light of state.lights || []) {
      if (light.kind !== 'campfire' && light.kind !== 'lantern') continue;
      glow(ctx, light.x, light.y, light.radius * 0.72,
        `rgba(86, 104, 72, ${0.58 * snowCover})`, `rgba(86, 104, 72, ${0.22 * snowCover})`, 'rgba(86, 104, 72, 0)');
    }
    ctx.restore();
  }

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
