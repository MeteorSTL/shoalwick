// Day/night ambient lighting, dual-pass warm hearth halos, rolling fog wall, and rain/snow/fog weather.

import { LIGHTHOUSE } from '../config.js';
import { worldToScreen } from './camera.js';
import { circ, glow } from './shapes.js';

export function createLightingLayer() {
  const canvas = document.createElement('canvas');
  canvas.width = 640; canvas.height = 360;
  return { canvas, ctx: canvas.getContext('2d') };
}

function ambientFor(time) {
  const p = Math.max(0, Math.min(1, time.phaseProgress || 0));
  if (time.phase === 'day') return { r: 255, g: 245, b: 215, alpha: 0, wash: 0.06 };
  if (time.phase === 'dusk') return { r: 28, g: 24, b: 48, alpha: 0.12 + p * 0.24, wash: 0.24 * (1 - p * 0.25) };
  if (time.phase === 'night') return { r: 7, g: 19, b: 29, alpha: 0.42 + Math.min(1, p * 4) * 0.36, wash: 0 };
  return { r: 36, g: 32, b: 56, alpha: 0.74 * (1 - p), wash: 0.12 * p };
}

export function drawLightingAndFog(ctx, state, cam, layer, vw, vh, fx = null) {
  const amb = ambientFor(state.time);
  const t = state.time.elapsed;
  const dissolves = fx?.dissolves || [];
  const dark = state.time.phase === 'dusk' || state.time.phase === 'night';
  const beacons = (state.buildings || []).filter((b) => b.kind === 'lighthouse' && (b.active || (b.repaired && (dark || b.lit))));
  if (amb.wash > 0.005) {
    const g = ctx.createLinearGradient(0, 0, 0, vh);
    const c = state.time.phase === 'dusk' ? '224,108,56' : state.time.phase === 'dawn' ? '236,170,124' : '255,246,214';
    g.addColorStop(0, `rgba(${c},${amb.wash})`); g.addColorStop(1, `rgba(${c},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh);
  }
  if (amb.alpha > 0.01) {
    const lw = Math.max(320, Math.round(vw * 0.5)); const lh = Math.max(180, Math.round(vh * 0.5));
    if (layer.canvas.width !== lw || layer.canvas.height !== lh) { layer.canvas.width = lw; layer.canvas.height = lh; }
    const lctx = layer.ctx; const sx = lw / vw; const sy = lh / vh;
    lctx.globalCompositeOperation = 'source-over'; lctx.clearRect(0, 0, lw, lh);
    lctx.fillStyle = `rgba(${amb.r},${amb.g},${amb.b},${amb.alpha})`; lctx.fillRect(0, 0, lw, lh);
    lctx.globalCompositeOperation = 'destination-out';
    const ps = worldToScreen(cam, state.player.x, state.player.y, vw, vh);
    glow(lctx, ps.x * sx, ps.y * sy, 48 * cam.zoom * sx, 'rgba(0,0,0,0.78)', 'rgba(0,0,0,0)');
    for (const l of state.lights) {
      const pos = worldToScreen(cam, l.x, l.y, vw, vh);
      const steady = l.kind === 'lantern' || l.kind === 'lighthouse';
      const fl = steady ? 1 + Math.sin(t * 3.5 + (l.id || 1)) * 0.015 : 1 + Math.sin(t * 11 + (l.id || 1)) * 0.035 + Math.cos(t * 17) * 0.02;
      glow(lctx, pos.x * sx, pos.y * sy, l.radius * 1.18 * cam.zoom * sx * fl, 'rgba(0,0,0,1)', 'rgba(0,0,0,0.88)', 'rgba(0,0,0,0)');
    }
    // Restored lighthouse: carve safe circular beacon + twin rotating searchlight cones through darkness
    for (const b of beacons) {
      const base = worldToScreen(cam, b.x, b.y, vw, vh);
      const top = worldToScreen(cam, b.x, b.y - 44, vw, vh);
      const sr = (b.light || b.slowRadius || LIGHTHOUSE?.radius || 190) * 1.15 * cam.zoom * sx;
      glow(lctx, base.x * sx, base.y * sy, sr, 'rgba(0,0,0,1)', 'rgba(0,0,0,0.85)', 'rgba(0,0,0,0)');
      const ang = t * 0.72 + (b.id || 1);
      const beamR = 290 * cam.zoom * sx;
      for (const dir of [0, Math.PI]) {
        const g = lctx.createRadialGradient(top.x * sx, top.y * sy, 4, top.x * sx, top.y * sy, beamR);
        g.addColorStop(0, 'rgba(0,0,0,0.96)'); g.addColorStop(0.55, 'rgba(0,0,0,0.68)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = g;
        lctx.beginPath(); lctx.moveTo(top.x * sx, top.y * sy);
        lctx.arc(top.x * sx, top.y * sy, beamR, ang + dir - 0.22, ang + dir + 0.22);
        lctx.closePath(); lctx.fill();
      }
    }
    // Dying Wickeater furnace blasts open the night darkness across a huge 240px radius!
    for (const d of dissolves) {
      const fade = Math.max(0, 1 - d.age / d.life);
      const pos = worldToScreen(cam, d.x, d.y, vw, vh);
      glow(lctx, pos.x * sx, pos.y * sy, (210 + d.age * 45) * cam.zoom * sx, `rgba(0,0,0,${Math.min(1, fade * 1.3)})`, `rgba(0,0,0,${fade * 0.85})`, 'rgba(0,0,0,0)');
    }
    ctx.drawImage(layer.canvas, 0, 0, vw, vh);
  }
  if (beacons.length) {
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (const b of beacons) {
      const top = worldToScreen(cam, b.x, b.y - 44, vw, vh);
      const ang = t * 0.72 + (b.id || 1);
      const beamR = 290 * cam.zoom;
      for (const dir of [0, Math.PI]) {
        const g = ctx.createRadialGradient(top.x, top.y, 4, top.x, top.y, beamR);
        g.addColorStop(0, 'rgba(255,248,196,0.36)'); g.addColorStop(0.45, 'rgba(255,212,110,0.18)'); g.addColorStop(1, 'rgba(240,174,64,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(top.x, top.y);
        ctx.arc(top.x, top.y, beamR, ang + dir - 0.21, ang + dir + 0.21);
        ctx.closePath(); ctx.fill();
        const inner = ctx.createRadialGradient(top.x, top.y, 2, top.x, top.y, beamR * 0.85);
        inner.addColorStop(0, 'rgba(255,254,230,0.42)'); inner.addColorStop(0.5, 'rgba(255,232,146,0.14)'); inner.addColorStop(1, 'rgba(255,212,110,0)');
        ctx.fillStyle = inner;
        ctx.beginPath(); ctx.moveTo(top.x, top.y);
        ctx.arc(top.x, top.y, beamR * 0.85, ang + dir - 0.08, ang + dir + 0.08);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }
  if (dissolves.length) {
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (const d of dissolves) {
      const fade = Math.max(0, 1 - d.age / d.life);
      const pos = worldToScreen(cam, d.x, d.y, vw, vh);
      glow(ctx, pos.x, pos.y, (190 + d.age * 55) * cam.zoom, `rgba(255,196,86,${0.26 * fade})`, `rgba(240,126,34,${0.16 * fade})`, 'rgba(180,60,16,0)');
    }
    ctx.restore();
  }
  if (state.lights.length) {
    const d = state.time.phase === 'day'; const u = state.time.phase === 'dusk';
    const warm = d ? 0.08 : u ? 0.22 : 0.24; const core = d ? 0.1 : u ? 0.24 : 0.28;
    const exp = state.weather.kind === 'fog' ? 1.14 : 1;
    for (const pass of [0, 1]) {
      ctx.save(); if (pass) ctx.globalCompositeOperation = 'screen';
      for (const l of state.lights) {
        const pos = worldToScreen(cam, l.x, l.y, vw, vh);
        const lan = l.kind === 'lantern' || l.kind === 'lighthouse';
        const torch = l.kind === 'torch';
        const r = l.radius * (pass ? 0.85 : 1) * cam.zoom * (lan ? 1 : 1 + Math.sin(t * 12 + (l.id || 1)) * 0.03) * exp;
        // Keep handheld torch bloom gentle so it never washes out the keeper's yellow hat & coat
        const a = (pass ? core : warm) * (torch ? 0.45 : l.kind === 'lighthouse' ? 0.72 : 1);
        glow(ctx, pos.x, pos.y, r,
          lan ? `rgba(255,${pass ? 236 : 212},${pass ? 162 : 108},${a * 0.88})` : `rgba(255,${pass ? 184 : 164},${pass ? 72 : 56},${a})`,
          lan ? `rgba(242,166,58,${a * 0.38})` : `rgba(234,112,34,${a * 0.42})`,
          lan ? 'rgba(220,120,36,0)' : 'rgba(180,62,18,0)');
      }
      ctx.restore();
    }
  }
  const wi = Number.isFinite(state.weather?.intensity) ? state.weather.intensity : 0;
  const fogStr = Math.max(state.time.fog || 0, state.weather.kind === 'fog' ? Math.max(0.55, wi) : 0);
  if (fogStr > 0.12) {
    const inten = Math.min(1, (fogStr - 0.1) / 0.9);
    const sp = state.world?.spawn || state.player;
    const c = worldToScreen(cam, sp.x, sp.y, vw, vh);
    const innerR = Math.max(60, (Number.isFinite(state.fog?.radius) ? state.fog.radius : 420) * cam.zoom);
    ctx.save();
    const wg = ctx.createRadialGradient(c.x, c.y, innerR * 0.78, c.x, c.y, innerR + 180 * cam.zoom);
    wg.addColorStop(0, 'rgba(20,50,62,0)'); wg.addColorStop(0.45, `rgba(28,66,78,${0.26 * inten})`); wg.addColorStop(1, `rgba(15,40,52,${0.68 * inten})`);
    ctx.fillStyle = wg; ctx.fillRect(0, 0, vw, vh);
    if (inten > 0.2) {
      for (let i = 0; i < 24; i += 1) {
        const a = (i / 24) * Math.PI * 2 + t * 0.035 * (i % 2 ? -1 : 1);
        const rad = innerR + 24 * cam.zoom + Math.sin(a * 5 + t * 0.7 + i) * 18;
        glow(ctx, c.x + Math.cos(a) * rad, c.y + Math.sin(a) * rad, (54 + (i % 3) * 18) * cam.zoom,
          `rgba(98,152,164,${0.15 * inten})`, `rgba(42,86,98,${0.1 * inten})`, 'rgba(22,54,66,0)');
      }
    }
    for (let i = 0; i < (state.weather.kind === 'fog' ? 6 : 4); i += 1) {
      const rx = ((t * (12 + i * 3) * (i % 2 ? -1 : 1) + i * 310) % (vw + 460) + (vw + 460)) % (vw + 460) - 230;
      glow(ctx, rx, i % 2 === 0 ? 28 + i * 22 : vh - 36 - i * 18, 240 + (i % 3) * 65,
        `rgba(116,168,178,${0.12 * inten})`, `rgba(74,126,138,${0.06 * inten})`, 'rgba(66,114,126,0)');
    }
    ctx.restore();
  }
}

export function drawWeather(ctx, state, vw, vh) {
  const kind = state.weather?.kind || 'clear';
  const w = Number.isFinite(state.weather?.intensity) && state.weather.intensity > 0 ? state.weather.intensity : 0.7;
  const t = state.time.elapsed;
  if (kind === 'rain') {
    ctx.save(); ctx.fillStyle = `rgba(18,42,58,${0.14 * w})`; ctx.fillRect(0, 0, vw, vh);
    ctx.strokeStyle = `rgba(184,218,232,${0.52 * w})`; ctx.lineWidth = 1.4; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i < Math.round(48 + 52 * w); i += 1) {
      const s = (i * 1973 + 9277) % 10000;
      const x = ((s * 1.37 - t * 140) % (vw + 120) + (vw + 120)) % (vw + 120) - 60;
      const y = ((s * 2.13 + t * (520 + (s % 220))) % (vh + 80)) - 40;
      const len = 18 + (s % 10);
      ctx.moveTo(x, y); ctx.lineTo(x - len * 0.28, y + len);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(202,232,240,0.34)'; ctx.lineWidth = 1.1;
    for (let i = 0; i < 16; i += 1) {
      const cyc = (t * 1.8 + i * 0.31) % 1; ctx.globalAlpha = (1 - cyc) * 0.45 * w;
      ctx.beginPath(); ctx.ellipse(((i * 317 + 91) % Math.max(1, vw - 100)) + 50, ((i * 211 + 67) % Math.max(1, vh - 120)) + 60, 2 + cyc * 11, 1 + cyc * 5.5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  } else if (kind === 'snow') {
    ctx.save(); ctx.fillStyle = `rgba(186,218,240,${0.1 * w})`; ctx.fillRect(0, 0, vw, vh);
    for (let i = 0; i < Math.round(62 + 48 * w); i += 1) {
      const s = (i * 2311 + 7919) % 10000; const d = i % 3 === 0 ? 1.45 : 0.88;
      const x = ((s * 1.43 - t * 24 * d + Math.sin(t * 1.15 + s * 0.07) * 14 * d) % (vw + 80) + (vw + 80)) % (vw + 80) - 40;
      const y = ((s * 1.91 + t * (44 + (s % 36)) * d) % (vh + 60)) - 30;
      circ(ctx, x, y, d > 1 ? 2.6 : 1.5, d > 1 ? 'rgba(242,250,255,0.86)' : 'rgba(218,238,252,0.58)');
    }
    if (typeof state.player?.warmth === 'number' && state.player.warmth < 55) {
      const cold = Math.min(1, (55 - state.player.warmth) / 55); const rad = Math.max(vw, vh) * 0.68;
      const fg = ctx.createRadialGradient(vw * 0.5, vh * 0.5, rad * 0.48, vw * 0.5, vh * 0.5, rad);
      fg.addColorStop(0, 'rgba(140,210,245,0)'); fg.addColorStop(1, `rgba(120,198,238,${0.34 * cold})`);
      ctx.fillStyle = fg; ctx.fillRect(0, 0, vw, vh);
    }
    ctx.restore();
  } else if (kind === 'fog') {
    ctx.save(); ctx.fillStyle = `rgba(148,192,198,${0.15 * w})`; ctx.fillRect(0, 0, vw, vh);
    for (let i = 0; i < 6; i += 1) {
      const x = ((t * (18 + i * 5) * (i % 2 ? -1 : 1) + i * 280) % (vw + 520) + (vw + 520)) % (vw + 520) - 260;
      glow(ctx, x, 70 + i * (vh * 0.17), 250, `rgba(182,220,224,${0.2 * w})`, `rgba(136,184,192,${0.1 * w})`, 'rgba(110,158,166,0)');
    }
    ctx.restore();
  }
}
