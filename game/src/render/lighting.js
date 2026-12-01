// Day/night ambient lighting, dual-pass warm hearth halos, rolling fog wall, and rain/snow/fog weather.

import { worldToScreen } from './camera.js';
import { circ, glow } from './shapes.js';

export function createLightingLayer() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  return { canvas, ctx: canvas.getContext('2d') };
}

function ambientFor(time) {
  const p = Math.max(0, Math.min(1, time.phaseProgress || 0));
  if (time.phase === 'day') return { r: 255, g: 245, b: 215, alpha: 0, wash: 0.05 };
  if (time.phase === 'dusk') return { r: 54, g: 24, b: 36, alpha: 0.08 + p * 0.30, wash: 0.18 * (1 - p * 0.3) };
  if (time.phase === 'night') return { r: 7, g: 19, b: 29, alpha: 0.42 + Math.min(1, p * 4) * 0.36, wash: 0 };
  return { r: 36, g: 32, b: 56, alpha: 0.74 * (1 - p), wash: 0.1 * p };
}

export function drawLightingAndFog(ctx, state, camera, layer, viewW, viewH) {
  const amb = ambientFor(state.time);
  const t = state.time.elapsed;

  if (amb.wash > 0.005) {
    const g = ctx.createLinearGradient(0, 0, 0, viewH);
    const c = state.time.phase === 'dusk' ? '224,108,56' : state.time.phase === 'dawn' ? '236,170,124' : '255,246,214';
    g.addColorStop(0, `rgba(${c},${amb.wash})`);
    g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  if (amb.alpha > 0.01) {
    const lw = Math.max(320, Math.round(viewW * 0.5));
    const lh = Math.max(180, Math.round(viewH * 0.5));
    if (layer.canvas.width !== lw || layer.canvas.height !== lh) { layer.canvas.width = lw; layer.canvas.height = lh; }
    const lctx = layer.ctx;
    const sx = lw / viewW;
    const sy = lh / viewH;

    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lw, lh);
    lctx.fillStyle = `rgba(${amb.r},${amb.g},${amb.b},${amb.alpha})`;
    lctx.fillRect(0, 0, lw, lh);

    lctx.globalCompositeOperation = 'destination-out';
    const ps = worldToScreen(camera, state.player.x, state.player.y, viewW, viewH);
    glow(lctx, ps.x * sx, ps.y * sy, 44 * camera.zoom * sx, 'rgba(0,0,0,0.72)', 'rgba(0,0,0,0)');

    for (const light of state.lights) {
      const pos = worldToScreen(camera, light.x, light.y, viewW, viewH);
      const flick = light.kind === 'lantern'
        ? 1 + Math.sin(t * 3.5 + (light.id || 1)) * 0.015
        : 1 + Math.sin(t * 11 + (light.id || 1)) * 0.035 + Math.cos(t * 17) * 0.02;
      const rad = light.radius * 1.18 * camera.zoom * sx * flick;
      glow(lctx, pos.x * sx, pos.y * sy, rad, 'rgba(0,0,0,1)', 'rgba(0,0,0,0.88)', 'rgba(0,0,0,0)');
    }
    ctx.drawImage(layer.canvas, 0, 0, viewW, viewH);
  }

  // Dual-pass hearth warmth: amber surface wash + incandescent screen core
  if (state.lights.length > 0) {
    const isDay = state.time.phase === 'day';
    const isDusk = state.time.phase === 'dusk';
    const warm = isDay ? 0.10 : isDusk ? 0.25 : 0.28;
    const core = isDay ? 0.14 : isDusk ? 0.34 : 0.42;
    const expand = state.weather.kind === 'fog' ? 1.16 : 1;

    for (const pass of [0, 1]) {
      ctx.save();
      if (pass === 1) ctx.globalCompositeOperation = 'screen';
      for (const light of state.lights) {
        const pos = worldToScreen(camera, light.x, light.y, viewW, viewH);
        const lan = light.kind === 'lantern';
        const flick = lan ? 1 : 1 + Math.sin(t * 12 + (light.id || 1)) * 0.03;
        const r = light.radius * (pass ? 0.88 : 1) * camera.zoom * flick * expand;
        const a = pass ? core : warm;
        if (lan) {
          glow(ctx, pos.x, pos.y, r, `rgba(255,${pass ? 238 : 214},${pass ? 168 : 112},${a * 0.9})`,
            `rgba(242,166,58,${a * 0.4})`, 'rgba(220,120,36,0)');
        } else {
          glow(ctx, pos.x, pos.y, r, `rgba(255,${pass ? 188 : 168},${pass ? 78 : 62},${a})`,
            `rgba(234,112,34,${a * 0.46})`, 'rgba(180,62,18,0)');
        }
      }
      ctx.restore();
    }
  }

  const wInt = Number.isFinite(state.weather?.intensity) ? state.weather.intensity : 0;
  const fogStr = Math.max(state.time.fog || 0, state.weather.kind === 'fog' ? Math.max(0.55, wInt) : 0);
  if (fogStr > 0.12) drawFogPerimeter(ctx, state, camera, fogStr, viewW, viewH);
}

function drawFogPerimeter(ctx, state, camera, fogStr, viewW, viewH) {
  const t = state.time.elapsed;
  const intensity = Math.min(1, (fogStr - 0.1) / 0.9);
  const spawn = state.world?.spawn || state.player;
  const c = worldToScreen(camera, spawn.x, spawn.y, viewW, viewH);
  const innerR = Math.max(60, (Number.isFinite(state.fog?.radius) ? state.fog.radius : 420) * camera.zoom);
  const outerR = innerR + 180 * camera.zoom;

  ctx.save();
  const wg = ctx.createRadialGradient(c.x, c.y, innerR * 0.78, c.x, c.y, outerR);
  wg.addColorStop(0, 'rgba(20,50,62,0)');
  wg.addColorStop(0.45, `rgba(28,66,78,${0.26 * intensity})`);
  wg.addColorStop(1, `rgba(15,40,52,${0.68 * intensity})`);
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, viewW, viewH);

  if (intensity > 0.2) {
    for (let i = 0; i < 24; i += 1) {
      const a = (i / 24) * Math.PI * 2 + t * 0.035 * (i % 2 ? -1 : 1);
      const rad = innerR + 24 * camera.zoom + Math.sin(a * 5 + t * 0.7 + i) * 18;
      const pr = (54 + (i % 3) * 18) * camera.zoom;
      glow(ctx, c.x + Math.cos(a) * rad, c.y + Math.sin(a) * rad, pr,
        `rgba(98,152,164,${0.15 * intensity})`, `rgba(42,86,98,${0.1 * intensity})`, 'rgba(22,54,66,0)');
    }
  }

  const ribCount = state.weather.kind === 'fog' ? 6 : 4;
  for (let i = 0; i < ribCount; i += 1) {
    const dir = i % 2 ? -1 : 1;
    const rx = ((t * (12 + i * 3) * dir + i * 310) % (viewW + 460) + (viewW + 460)) % (viewW + 460) - 230;
    const ry = i % 2 === 0 ? 28 + i * 22 : viewH - 36 - i * 18;
    glow(ctx, rx, ry, 240 + (i % 3) * 65,
      `rgba(116,168,178,${0.12 * intensity})`, `rgba(74,126,138,${0.06 * intensity})`, 'rgba(66,114,126,0)');
  }
  ctx.restore();
}

export function drawWeather(ctx, state, viewW, viewH) {
  const kind = state.weather?.kind || 'clear';
  const w = Number.isFinite(state.weather?.intensity) && state.weather.intensity > 0 ? state.weather.intensity : 0.7;
  const t = state.time.elapsed;

  if (kind === 'rain') {
    ctx.save();
    ctx.fillStyle = `rgba(18,42,58,${0.14 * w})`;
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.strokeStyle = `rgba(184,218,232,${0.52 * w})`;
    ctx.lineWidth = 1.4; ctx.lineCap = 'round';
    ctx.beginPath();
    const count = Math.round(48 + 52 * w);
    for (let i = 0; i < count; i += 1) {
      const s = (i * 1973 + 9277) % 10000;
      const x = ((s * 1.37 - t * 140) % (viewW + 120) + (viewW + 120)) % (viewW + 120) - 60;
      const y = ((s * 2.13 + t * (520 + (s % 220))) % (viewH + 80)) - 40;
      const len = 18 + (s % 10);
      ctx.moveTo(x, y); ctx.lineTo(x - len * 0.28, y + len);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(202,232,240,0.34)'; ctx.lineWidth = 1.1;
    for (let i = 0; i < 16; i += 1) {
      const cyc = (t * 1.8 + i * 0.31) % 1;
      ctx.globalAlpha = (1 - cyc) * 0.45 * w;
      ctx.beginPath();
      ctx.ellipse(((i * 317 + 91) % Math.max(1, viewW - 100)) + 50,
        ((i * 211 + 67) % Math.max(1, viewH - 120)) + 60, 2 + cyc * 11, 1 + cyc * 5.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (kind === 'snow') {
    ctx.save();
    ctx.fillStyle = `rgba(186,218,240,${0.1 * w})`;
    ctx.fillRect(0, 0, viewW, viewH);
    const count = Math.round(62 + 48 * w);
    for (let i = 0; i < count; i += 1) {
      const s = (i * 2311 + 7919) % 10000;
      const d = i % 3 === 0 ? 1.45 : 0.88;
      // Steady gentle diagonal breeze + bounded slow flutter (never scaled by elapsed t!)
      const sway = Math.sin(t * 1.15 + s * 0.07) * 14 * d;
      const x = ((s * 1.43 - t * 24 * d + sway) % (viewW + 80) + (viewW + 80)) % (viewW + 80) - 40;
      const y = ((s * 1.91 + t * (44 + (s % 36)) * d) % (viewH + 60)) - 30;
      circ(ctx, x, y, d > 1 ? 2.6 : 1.5, d > 1 ? 'rgba(242,250,255,0.86)' : 'rgba(218,238,252,0.58)');
    }
    if (typeof state.player?.warmth === 'number' && state.player.warmth < 55) {
      const cold = Math.min(1, (55 - state.player.warmth) / 55);
      const rad = Math.max(viewW, viewH) * 0.68;
      const fg = ctx.createRadialGradient(viewW * 0.5, viewH * 0.5, rad * 0.48, viewW * 0.5, viewH * 0.5, rad);
      fg.addColorStop(0, 'rgba(140,210,245,0)');
      fg.addColorStop(1, `rgba(120,198,238,${0.34 * cold})`);
      ctx.fillStyle = fg; ctx.fillRect(0, 0, viewW, viewH);
    }
    ctx.restore();
  } else if (kind === 'fog') {
    ctx.save();
    ctx.fillStyle = `rgba(148,192,198,${0.15 * w})`;
    ctx.fillRect(0, 0, viewW, viewH);
    for (let i = 0; i < 6; i += 1) {
      const dir = i % 2 ? -1 : 1;
      const x = ((t * (18 + i * 5) * dir + i * 280) % (viewW + 520) + (viewW + 520)) % (viewW + 520) - 260;
      glow(ctx, x, 70 + i * (viewH * 0.17), 250,
        `rgba(182,220,224,${0.2 * w})`, `rgba(136,184,192,${0.1 * w})`, 'rgba(110,158,166,0)');
    }
    ctx.restore();
  }
}
