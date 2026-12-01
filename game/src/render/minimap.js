// Weathered brass nautical sea-chart minimap: island silhouette, fog wall, camp, threats, weather & temp.

import { LIGHTHOUSE } from '../config.js';
import { circ, line, poly, rrect } from './shapes.js';
import { drawBrassPanel } from './hud.js';

const UI = 'bold "Trebuchet MS", "Segoe UI", sans-serif';
const MAP_W = 168;
const MAP_H = 126;

function tileAt(world, c, r) {
  return c < 0 || r < 0 || c >= world.width || r >= world.height ? 'water' : (world.tiles[r * world.width + c] || 'water');
}

export function createMinimapCache(world, seed = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = MAP_W; canvas.height = MAP_H;
  const ctx = canvas.getContext('2d');
  const tw = MAP_W / world.width;
  const th = MAP_H / world.height;

  ctx.fillStyle = '#0A1E2B';
  ctx.fillRect(0, 0, MAP_W, MAP_H);

  // Subtle nautical rhumb / graticule chart lines
  ctx.strokeStyle = 'rgba(186,141,75,0.12)';
  ctx.lineWidth = 0.8;
  for (let i = 1; i < 4; i += 1) {
    const gx = Math.round((MAP_W * i) / 4) + 0.5;
    const gy = Math.round((MAP_H * i) / 4) + 0.5;
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, MAP_H); ctx.moveTo(0, gy); ctx.lineTo(MAP_W, gy); ctx.stroke();
  }

  // Shallow coastal shelf ring
  ctx.fillStyle = '#183F52';
  for (let r = 0; r < world.height; r += 1) {
    for (let c = 0; c < world.width; c += 1) {
      if (tileAt(world, c, r) === 'water') continue;
      ctx.beginPath();
      ctx.arc((c + 0.5) * tw, (r + 0.5) * th, tw * 1.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Land terrain silhouette (sand shoal, coastal turf, basalt crags)
  for (let r = 0; r < world.height; r += 1) {
    for (let c = 0; c < world.width; c += 1) {
      const k = tileAt(world, c, r);
      if (k === 'water') continue;
      ctx.fillStyle = k === 'sand' ? '#C7B288' : k === 'rock' ? '#606D7A' : '#45644A';
      ctx.fillRect(c * tw - 0.3, r * th - 0.3, tw + 0.6, th + 0.6);
    }
  }

  return { canvas, seed, worldW: world.width * world.tileSize, worldH: world.height * world.tileSize };
}

function ambientTempC(state) {
  const phase = state.time?.phase || 'day';
  const weather = state.weather?.kind || 'clear';
  const base = phase === 'day' ? 12 : phase === 'dusk' ? 5 : phase === 'dawn' ? 3 : -1;
  const wShift = weather === 'snow' ? -9 : weather === 'rain' ? -4 : weather === 'fog' ? -2 : 0;
  const p = state.player;
  let heat = 0;
  for (const l of state.lights || []) {
    if (l.kind === 'campfire' || l.kind === 'lantern') {
      const d = Math.hypot(p.x - l.x, p.y - l.y);
      if (d < l.radius * 0.95) heat = Math.max(heat, l.kind === 'campfire' ? 8 : 5);
    }
  }
  if (p.shelterId != null) heat = Math.max(heat, 6);
  return Math.round(base + wShift + heat);
}

function drawWeatherGlyph(ctx, kind, cx, cy) {
  ctx.save(); ctx.translate(cx, cy);
  if (kind === 'snow') {
    ctx.strokeStyle = '#CBEAFF'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i += 1) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath(); ctx.moveTo(-Math.cos(a) * 5, -Math.sin(a) * 5); ctx.lineTo(Math.cos(a) * 5, Math.sin(a) * 5); ctx.stroke();
    }
    circ(ctx, 0, 0, 1.5, '#FFFFFF');
  } else if (kind === 'rain') {
    ctx.fillStyle = '#7AA8BD';
    ctx.beginPath(); ctx.arc(-2.5, -1.5, 3, 0, Math.PI * 2); ctx.arc(1.5, -2.5, 3.4, 0, Math.PI * 2); ctx.arc(4.5, -1, 2.4, 0, Math.PI * 2); ctx.fill();
    line(ctx, -2, 2.5, -3.2, 5.5, '#86D6F2', 1.2);
    line(ctx, 1.5, 2.5, 0.3, 5.5, '#86D6F2', 1.2);
    line(ctx, 4.5, 2.5, 3.3, 5.5, '#86D6F2', 1.2);
  } else if (kind === 'fog') {
    line(ctx, -5, -3, 4.5, -3, '#8CE0D6', 1.4);
    line(ctx, -4, 0.5, 5.5, 0.5, '#A9ECE4', 1.4);
    line(ctx, -5, 4, 3.5, 4, '#6EC4BA', 1.4);
  } else {
    circ(ctx, 0, 0, 3.1, '#FFD56B');
    ctx.strokeStyle = '#FFD56B'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 4.4, Math.sin(a) * 4.4); ctx.lineTo(Math.cos(a) * 6, Math.sin(a) * 6); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawThermometer(ctx, cx, cy, tempC) {
  const cold = tempC <= 0;
  const warm = tempC >= 11;
  const col = cold ? '#7CD4F7' : warm ? '#F5A642' : '#E8D5A7';
  const fill = Math.max(0.18, Math.min(1, (tempC + 12) / 30));
  ctx.save(); ctx.translate(cx, cy);
  rrect(ctx, -2, -6.5, 4, 9.5, 2, '#101B24', '#BA8D4B', 1.1);
  circ(ctx, 0, 4, 3, col, '#BA8D4B', 1.1);
  ctx.fillStyle = col;
  ctx.fillRect(-1, 2.5 - fill * 7.5, 2, fill * 7.5 + 1);
  ctx.restore();
}

export function drawMinimap(ctx, state, cache, viewW, viewH) {
  if (!cache || viewW < 640 || viewH < 420) return;
  const w = MAP_W + 16;
  const h = MAP_H + 36;
  const x = viewW - w - 16;
  const y = viewH - h - 14;
  const mx = x + 8;
  const my = y + 8;
  const sx = MAP_W / cache.worldW;
  const sy = MAP_H / cache.worldH;
  const toX = (wx) => mx + wx * sx;
  const toY = (wy) => my + wy * sy;
  const t = state.time?.elapsed || 0;
  const dark = state.time?.phase === 'dusk' || state.time?.phase === 'night';

  drawBrassPanel(ctx, x, y, w, h, 8);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(mx, my, MAP_W, MAP_H, 4); ctx.clip();
  ctx.drawImage(cache.canvas, mx, my);

  // Closing fog wall ring centered on camp spawn
  const sp = state.world?.spawn || state.player;
  const fogR = Number.isFinite(state.fog?.radius) ? state.fog.radius : 480;
  const fx = toX(sp.x); const fy = toY(sp.y);
  const frx = fogR * sx; const fry = fogR * sy;
  if ((state.time?.fog || 0) > 0.12 || state.weather?.kind === 'fog') {
    ctx.save();
    ctx.fillStyle = `rgba(9,28,38,${Math.min(0.5, 0.18 + (state.time?.fog || 0) * 0.34)})`;
    ctx.beginPath();
    ctx.rect(mx, my, MAP_W, MAP_H);
    ctx.ellipse(fx, fy, Math.max(4, frx), Math.max(4, fry), 0, 0, Math.PI * 2);
    ctx.fill('evenodd');
    ctx.restore();
  }
  ctx.save();
  ctx.setLineDash([4, 3]);
  ctx.strokeStyle = dark ? 'rgba(130,234,228,0.78)' : 'rgba(130,224,218,0.42)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(fx, fy, Math.max(4, frx), Math.max(4, fry), 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // Structures & camp markers
  const walls = [];
  for (const b of state.buildings || []) {
    const bx = toX(b.x); const by = toY(b.y);
    if (b.kind === 'palisade' || b.kind === 'gate') {
      walls.push([bx, by, b.kind === 'gate']);
    } else if (b.kind === 'campfire') {
      if (b.fuel > 0) circ(ctx, bx, by, 5.5, 'rgba(255,176,62,0.28)');
      circ(ctx, bx, by, 2.5, b.fuel > 0 ? '#FFB84A' : '#6A757D', '#1B140C', 0.8);
    } else if (b.kind === 'lantern') {
      circ(ctx, bx, by, 2.1, b.fuel > 0 ? '#FFF0A0' : '#58646C', '#1A1610', 0.7);
    } else if (b.kind === 'hut') {
      rrect(ctx, bx - 3, by - 2.6, 6, 5.2, 1, '#D9B166', '#2B1D0E', 1);
    } else if (b.kind === 'pen') {
      rrect(ctx, bx - 3.6, by - 2.8, 7.2, 5.6, 1, 'rgba(176,142,90,0.42)', '#C9A56B', 0.9);
    } else if (b.kind === 'lighthouse') {
      const lit = Boolean(b.active || (b.repaired && (dark || b.lit)));
      if (lit) {
        const sr = (b.slowRadius || b.light || LIGHTHOUSE?.radius || 190) * sx;
        circ(ctx, bx, by, sr, 'rgba(120,236,230,0.12)', 'rgba(126,238,230,0.5)', 0.9);
        const a = t * 0.72 + (b.id || 1);
        for (const dir of [0, Math.PI]) {
          ctx.fillStyle = 'rgba(255,232,142,0.34)';
          ctx.beginPath(); ctx.moveTo(bx, by);
          ctx.arc(bx, by, sr * 1.15, a + dir - 0.24, a + dir + 0.24);
          ctx.closePath(); ctx.fill();
        }
      }
      circ(ctx, bx, by, b.repaired ? 3.2 : 2.6, b.repaired ? '#FFF2A6' : '#A9B6C2', '#1C242C', 1);
    }
  }
  if (Array.isArray(state.walls)) {
    for (const seg of state.walls) line(ctx, toX(seg.x1), toY(seg.y1), toX(seg.x2), toY(seg.y2), '#B08556', 1.5);
    for (const [x1, y1, g1] of walls) circ(ctx, x1, y1, g1 ? 1.9 : 1.4, g1 ? '#F2CE74' : '#9E7348');
  } else {
    for (let i = 0; i < walls.length; i += 1) {
      const [x1, y1, g1] = walls[i];
      for (let j = i + 1; j < walls.length; j += 1) {
        const [x2, y2] = walls[j];
        if (Math.hypot(x1 - x2, y1 - y2) <= 74 * sx + 1.5) line(ctx, x1, y1, x2, y2, '#B08556', 1.4);
      }
      circ(ctx, x1, y1, g1 ? 1.8 : 1.4, g1 ? '#F2CE74' : '#9E7348');
    }
  }

  // Creature threat dots (crimson alerts + molten boss diamond)
  for (const c of state.creatures || []) {
    const cx = toX(c.x); const cy = toY(c.y);
    if (c.kind === 'wickeater' || c.boss) {
      poly(ctx, [[cx, cy - 4.6], [cx + 4.6, cy], [cx, cy + 4.6], [cx - 4.6, cy]], '#FF5E3A', '#FFE47A', 1.2);
    } else {
      circ(ctx, cx, cy, c.kind === 'lurker' ? 2.8 : 2.1, c.kind === 'lurker' ? '#FF456A' : '#FF5A4E', '#26080E', 0.8);
    }
  }

  // Wick-Keeper player marker with facing pointer
  const p = state.player;
  const px = toX(p.x); const py = toY(p.y);
  const ang = Math.atan2(p.facingY || 0, p.facingX || 1);
  ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
  poly(ctx, [[5.4, 0], [-3.2, -3.2], [-1.8, 0], [-3.2, 3.2]], '#FFF5C2', '#0A131A', 1.2);
  ctx.restore();

  // Mini brass compass N indicator
  circ(ctx, mx + 11, my + 11, 7.5, 'rgba(10,20,28,0.72)', 'rgba(186,141,75,0.65)', 1);
  ctx.font = `8.5px ${UI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFE099'; ctx.fillText('N', mx + 11, my + 11.5);
  ctx.restore();

  // Inner brass map bezel
  rrect(ctx, mx, my, MAP_W, MAP_H, 4, null, '#8A6836', 1.3);

  // Footer strip: Weather icon + label | Thermometer + coastal temperature
  const fyBar = my + MAP_H + 14;
  const wKind = state.weather?.kind || 'clear';
  const tempC = ambientTempC(state);
  drawWeatherGlyph(ctx, wKind, mx + 10, fyBar);
  ctx.save();
  ctx.font = `10.5px ${UI}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = wKind === 'snow' ? '#D6F0FF' : wKind === 'rain' ? '#79CAE6' : wKind === 'fog' ? '#8BE4DA' : '#FFE099';
  ctx.fillText(wKind.toUpperCase(), mx + 22, fyBar + 0.5);

  drawThermometer(ctx, mx + MAP_W - 42, fyBar, tempC);
  ctx.textAlign = 'right';
  ctx.fillStyle = tempC <= 0 ? '#8BE0FF' : tempC >= 11 ? '#FFD27A' : '#E8DCC2';
  ctx.fillText(`${tempC}°C`, mx + MAP_W - 3, fyBar + 0.5);
  ctx.restore();
}
