// Baked coastal island terrain: smooth ocean shelves, organic sand/turf, crags, ruined lighthouse, snow layer.

import { circ, ell, glow, line, poly, rrect } from './shapes.js';

function hash2d(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + (s >>> 0) * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 0xffffffff;
}

function tileAt(w, c, r) {
  return c < 0 || r < 0 || c >= w.width || r >= w.height ? 'water' : (w.tiles[r * w.width + c] || 'water');
}

function nearLand(w, col, row, d) {
  for (let dy = -d; dy <= d; dy += 1) for (let dx = -d; dx <= d; dx += 1) {
    if ((dx || dy) && (tileAt(w, col + dx, row + dy) === 'sand' || tileAt(w, col + dx, row + dy) === 'grass')) return true;
  }
  return false;
}

function drawLighthouseRuin(ctx, x, y) {
  ctx.save(); ctx.translate(x, y);
  // Long weathered stone shadow
  ell(ctx, 18, 12, 34, 15, 0.22, 'rgba(8,16,20,0.42)');
  // Crumbled circular masonry base & fallen stones
  circ(ctx, 0, 4, 21, '#49545E', '#1E252B', 1.8);
  circ(ctx, -1, 1, 17, '#64717D', '#283038', 1.5);
  // Broken tower shaft leaning slightly with jagged masonry rim
  poly(ctx, [[-13, 4], [-11, -24], [-4, -29], [2, -23], [8, -27], [12, -16], [13, 4]], '#75828E', '#252D35', 1.8);
  // Weathered red-rust coastal stripe band around ruin tower
  poly(ctx, [[-12, -8], [-11.5, -16], [11.5, -16], [12, -8]], '#8F493C');
  // Dark arched keeper doorway & cracked window slit
  rrect(ctx, -4.5, -3, 9, 10, 4, '#182026', '#2B353D', 1.2);
  rrect(ctx, -2, -21, 4, 6, 1.5, '#1A242B');
  // Creeping coastal moss ivy & tumbled rusted brass lantern cap beside ruin
  circ(ctx, -10, -2, 4.5, '#3E6347'); circ(ctx, -7, 3, 4, '#4B7553');
  ell(ctx, 21, 10, 8, 5, 0.4, '#6B5230', '#2E2110', 1.4);
  line(ctx, 16, 8, 26, 12, '#C9A258', 1.4);
  circ(ctx, -18, 12, 4.2, '#5C6873', '#232B32', 1.2);
  circ(ctx, 14, -4, 3.5, '#535F6A', '#232B32', 1.2);
  ctx.restore();
}

export function createTerrainCache(world, seed = 1) {
  const ts = world.tileSize; const w = world.width * ts; const h = world.height * ts;
  const make = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const [canvas, ctx] = make();
  ctx.fillStyle = '#0A1A24'; ctx.fillRect(0, 0, w, h);

  const shorelineTiles = []; const land = []; const turf = []; const rocks = []; const sand = [];
  for (let r = 0; r < world.height; r += 1) for (let c = 0; c < world.width; c += 1) {
    const k = tileAt(world, c, r); const cx = (c + 0.5) * ts; const cy = (r + 0.5) * ts;
    if (k === 'water') {
      if (nearLand(world, c, r, 1)) shorelineTiles.push({ x: cx, y: cy, phase: hash2d(c, r, seed) * Math.PI * 2 });
    } else {
      land.push([c, r, cx, cy]);
      if (k === 'sand') sand.push([c, r, cx, cy]);
      else turf.push([c, r, cx, cy]);
      if (k === 'rock') rocks.push([c, r, cx, cy]);
    }
  }

  // Smooth unified coastal ocean depth bands radiating cleanly from land (zero scalloped semicircle grid!)
  const layer = (g, list, fill, rad, s1, s2, jit) => {
    g.fillStyle = fill;
    for (const [c, r, cx, cy] of list) {
      g.beginPath(); g.arc(cx + (hash2d(c, r, seed + s1) - 0.5) * jit, cy + (hash2d(c, r, seed + s2) - 0.5) * jit, ts * rad, 0, Math.PI * 2); g.fill();
    }
  };
  layer(ctx, land, '#102938', 2.85, 1, 2, 6);
  layer(ctx, land, '#173A4B', 2.05, 1, 2, 5);
  layer(ctx, land, '#235464', 1.38, 1, 2, 4);
  layer(ctx, land, '#99876C', 0.86, 1, 2, 4);
  layer(ctx, land, '#C6B38E', 0.72, 3, 4, 3);
  layer(ctx, turf, '#3B523F', 0.80, 5, 6, 4);
  layer(ctx, turf, '#4E694D', 0.72, 7, 8, 3);

  for (let r = 1; r < world.height - 1; r += 2) for (let c = 1; c < world.width - 1; c += 2) {
    if (tileAt(world, c, r) !== 'grass') continue;
    const r1 = hash2d(c, r, seed + 19); if (r1 < 0.45) continue;
    const col = hash2d(c, r, seed + 22) > 0.45 ? '104,134,88' : '42,64,48';
    glow(ctx, (c + 0.5) * ts + (r1 - 0.5) * 18, (r + 0.5) * ts + (hash2d(c, r, seed + 20) - 0.5) * 18,
      34 + hash2d(c, r, seed + 21) * 36, `rgba(${col},0.23)`, `rgba(${col},0)`);
  }

  const crag = (cx, cy, br, c, r, salt, sy) => {
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2 + hash2d(c, r, seed + salt) * 0.6;
      const rad = br * (0.78 + hash2d(c * 7 + i, r * 11 + salt, seed + 41) * 0.4);
      const vx = cx + Math.cos(a) * rad; const vy = cy + Math.sin(a) * rad * sy;
      if (i) ctx.lineTo(vx, vy); else ctx.moveTo(vx, vy);
    }
    ctx.closePath(); ctx.fill();
  };
  const rpos = rocks.map(([c, r, cx, cy]) => [c, r, cx + (hash2d(c, r, seed + 42) - 0.5) * 6, cy + (hash2d(c, r, seed + 43) - 0.5) * 6]);
  for (const [fill, dx, dy, r, salt, sy] of [['rgba(18,25,30,0.52)', 3, 5, 0.76, 44, 0.84], ['#343E48', 0, 2, 0.72, 44, 0.86], ['#4E5A66', -1, -1, 0.62, 45, 0.84]]) {
    ctx.fillStyle = fill;
    for (const [c, row, cx, cy] of rpos) crag(cx + dx, cy + dy, ts * r, c, row, salt, sy);
  }
  for (const [c, row, cx, cy] of rpos) {
    const r1 = hash2d(c, row, seed + 46);
    if (r1 > 0.25) { ctx.fillStyle = '#6A7785'; crag(cx - 3, cy - 3.5, ts * 0.36, c, row, 47, 0.78); }
    if (r1 > 0.58) { ctx.strokeStyle = 'rgba(22,28,34,0.42)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx - 8, cy + 1); ctx.lineTo(cx + 1, cy - 2); ctx.lineTo(cx + 7, cy + 3); ctx.stroke(); }
  }

  for (const [c, r, cx, cy] of land) {
    const k = tileAt(world, c, r); const r1 = hash2d(c, r, seed + 11); const r2 = hash2d(c, r, seed + 12);
    if (k === 'sand' && r1 > 0.44) {
      circ(ctx, cx + (r1 - 0.5) * 18, cy + (r2 - 0.5) * 18, 1.4 + r2 * 1.5, r2 > 0.5 ? 'rgba(116,100,76,0.42)' : 'rgba(230,218,190,0.45)');
      if (r1 > 0.86) circ(ctx, cx + (r2 - 0.5) * 14, cy + (r1 - 0.5) * 14, 2.3, 'rgba(72,102,82,0.34)');
    } else if (k === 'grass' && r1 > 0.48) {
      const gx = cx + (r1 - 0.5) * 18; const gy = cy + (r2 - 0.5) * 18;
      ctx.strokeStyle = r2 > 0.5 ? 'rgba(128,160,108,0.55)' : 'rgba(44,68,48,0.45)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(gx - 3, gy + 2); ctx.lineTo(gx - 4.5, gy - 3); ctx.moveTo(gx, gy + 2); ctx.lineTo(gx + 0.8, gy - 4.5); ctx.moveTo(gx + 3, gy + 2); ctx.lineTo(gx + 5, gy - 2); ctx.stroke();
      if (r1 > 0.88) circ(ctx, gx + 2, gy - 3, 1.5, r2 > 0.5 ? 'rgba(240,224,168,0.68)' : 'rgba(232,240,234,0.62)');
    }
  }

  // Atmospheric coastal landmark: weathered stone lighthouse ruin perched on an outer headland
  const sp = world.spawn || { x: w * 0.5, y: h * 0.5 };
  const ruinSpot = (rpos.length ? rpos : sand)
    .filter(([, , cx, cy]) => Math.hypot(cx - sp.x, cy - sp.y) > 190 && cx < sp.x + 80)
    .sort((a, b) => Math.hypot(a[2] - sp.x, a[3] - sp.y) - Math.hypot(b[2] - sp.x, b[3] - sp.y))[0];
  if (ruinSpot) drawLighthouseRuin(ctx, ruinSpot[2], ruinSpot[3]);

  const [snowCanvas, sctx] = make();
  layer(sctx, turf, '#E4F0F7', 0.72, 7, 8, 3);
  sctx.globalCompositeOperation = 'source-atop';
  for (let r = 1; r < world.height - 1; r += 2) for (let c = 1; c < world.width - 1; c += 2) {
    if (tileAt(world, c, r) !== 'grass') continue;
    const r1 = hash2d(c, r, seed + 61); if (r1 < 0.35) continue;
    const col = hash2d(c, r, seed + 64) > 0.48 ? '255,255,255' : '176,202,224';
    glow(sctx, (c + 0.5) * ts + (r1 - 0.5) * 20, (r + 0.5) * ts + (hash2d(c, r, seed + 62) - 0.5) * 20,
      42 + hash2d(c, r, seed + 63) * 44, `rgba(${col},0.36)`, `rgba(${col},0)`);
  }
  sctx.globalCompositeOperation = 'source-over';
  return { canvas, snowCanvas, shorelineTiles, seed };
}

export function drawWorld(ctx, state, cache) {
  ctx.drawImage(cache.canvas, 0, 0);
  const sc = Number.isFinite(state.weather?.snowCover) ? state.weather.snowCover : (state.weather?.kind === 'snow' ? (state.weather.intensity || 0.8) : 0);
  if (sc > 0.02 && cache.snowCanvas) {
    ctx.save(); ctx.globalAlpha = Math.min(0.76, sc * 0.72); ctx.drawImage(cache.snowCanvas, 0, 0); ctx.globalAlpha = 1;
    for (const l of state.lights || []) {
      if (l.kind === 'campfire' || l.kind === 'lantern') glow(ctx, l.x, l.y, l.radius * 0.72, `rgba(86,104,72,${0.58 * sc})`, `rgba(86,104,72,${0.22 * sc})`, 'rgba(86,104,72,0)');
    }
    ctx.restore();
  }
  const t = state.time.elapsed;
  ctx.save(); ctx.strokeStyle = '#C9E2E4'; ctx.lineWidth = 1.6;
  for (let i = 0; i < cache.shorelineTiles.length; i += 2) {
    const s = cache.shorelineTiles[i]; const wave = (Math.sin(t * 1.6 + s.phase) + 1) * 0.5;
    ctx.globalAlpha = 0.14 + wave * 0.22;
    ctx.beginPath(); ctx.arc(s.x, s.y, 11 + wave * 6, s.phase, s.phase + 1.9); ctx.stroke();
  }
  ctx.restore();
}
