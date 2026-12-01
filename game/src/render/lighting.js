// Day/night ambient lighting, warm lantern/campfire pools, encroaching coastal fog wall, and weather effects.

import { worldToScreen } from './camera.js';

export function createLightingLayer() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  return {
    canvas,
    ctx: canvas.getContext('2d'),
  };
}

function getAmbientOverlay(time) {
  const { phase, phaseProgress } = time;
  const p = Math.max(0, Math.min(1, phaseProgress || 0));

  if (phase === 'day') {
    return { r: 255, g: 245, b: 215, alpha: 0, warmWash: 0.05 };
  }
  if (phase === 'dusk') {
    // Kept strictly <= 0.38 so dusk cover screenshots stay crisp, vivid, and never muddy.
    const alpha = 0.08 + p * 0.30;
    return { r: 54, g: 24, b: 36, alpha, warmWash: 0.18 * (1 - p * 0.3) };
  }
  if (phase === 'night') {
    const rise = Math.min(1, p * 4);
    const alpha = 0.42 + rise * 0.36; // max 0.78
    return { r: 7, g: 19, b: 29, alpha, warmWash: 0 };
  }
  // dawn
  const alpha = 0.74 * (1 - p);
  return { r: 36, g: 32, b: 56, alpha, warmWash: 0.1 * p };
}

export function drawLightingAndFog(ctx, state, camera, lightingLayer, viewWidth, viewHeight) {
  const ambient = getAmbientOverlay(state.time);
  const elapsed = state.time.elapsed;

  // 1. Subtle golden sun / twilight horizon wash
  if (ambient.warmWash > 0.005) {
    ctx.save();
    const wash = ctx.createLinearGradient(0, 0, 0, viewHeight);
    if (state.time.phase === 'dusk') {
      wash.addColorStop(0, `rgba(224, 108, 56, ${ambient.warmWash})`);
      wash.addColorStop(1, 'rgba(60, 26, 40, 0)');
    } else if (state.time.phase === 'dawn') {
      wash.addColorStop(0, `rgba(236, 170, 124, ${ambient.warmWash})`);
      wash.addColorStop(1, 'rgba(38, 34, 62, 0)');
    } else {
      wash.addColorStop(0, `rgba(255, 246, 214, ${ambient.warmWash})`);
      wash.addColorStop(1, 'rgba(255, 246, 214, 0)');
    }
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, viewWidth, viewHeight);
    ctx.restore();
  }

  // 2. Darkness lightmap carved cleanly by active fires, lanterns, and torch
  if (ambient.alpha > 0.01) {
    const lw = Math.max(320, Math.round(viewWidth * 0.5));
    const lh = Math.max(180, Math.round(viewHeight * 0.5));
    if (lightingLayer.canvas.width !== lw || lightingLayer.canvas.height !== lh) {
      lightingLayer.canvas.width = lw;
      lightingLayer.canvas.height = lh;
    }

    const lctx = lightingLayer.ctx;
    const sx = lw / viewWidth;
    const sy = lh / viewHeight;

    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, lw, lh);
    lctx.fillStyle = `rgba(${ambient.r}, ${ambient.g}, ${ambient.b}, ${ambient.alpha})`;
    lctx.fillRect(0, 0, lw, lh);

    // Punch light pools out of darkness
    lctx.globalCompositeOperation = 'destination-out';

    // Subtle personal visibility halo around player so Wick-Keeper is always legible
    const pScreen = worldToScreen(camera, state.player.x, state.player.y, viewWidth, viewHeight);
    const pRad = 44 * camera.zoom * sx;
    const pGrad = lctx.createRadialGradient(pScreen.x * sx, pScreen.y * sy, pRad * 0.15, pScreen.x * sx, pScreen.y * sy, pRad);
    pGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
    pGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    lctx.fillStyle = pGrad;
    lctx.beginPath();
    lctx.arc(pScreen.x * sx, pScreen.y * sy, pRad, 0, Math.PI * 2);
    lctx.fill();

    // Active world light sources
    for (const light of state.lights) {
      const pos = worldToScreen(camera, light.x, light.y, viewWidth, viewHeight);
      const isLantern = light.kind === 'lantern';
      const flicker = isLantern
        ? 1 + Math.sin(elapsed * 3.5 + (light.id || 1)) * 0.015
        : 1 + Math.sin(elapsed * 11 + (light.id || 1)) * 0.035 + Math.cos(elapsed * 17) * 0.02;
      const radius = light.radius * 1.18 * camera.zoom * sx * flicker;

      const grad = lctx.createRadialGradient(pos.x * sx, pos.y * sy, radius * 0.18, pos.x * sx, pos.y * sy, radius);
      grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
      grad.addColorStop(0.62, 'rgba(0, 0, 0, 0.88)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lctx.fillStyle = grad;
      lctx.beginPath();
      lctx.arc(pos.x * sx, pos.y * sy, radius, 0, Math.PI * 2);
      lctx.fill();
    }

    ctx.save();
    ctx.drawImage(lightingLayer.canvas, 0, 0, viewWidth, viewHeight);
    ctx.restore();
  }

  // 3. Rich hearth amber warmth + incandescent core halos (gives true warm-amber vs cold-teal contrast!)
  if (state.lights.length > 0) {
    const isDay = state.time.phase === 'day';
    const isDusk = state.time.phase === 'dusk';
    const warmTint = isDay ? 0.10 : isDusk ? 0.25 : 0.28;
    const coreBoost = isDay ? 0.14 : isDusk ? 0.34 : 0.42;
    const mistyExpand = state.weather.kind === 'fog' ? 1.16 : 1;

    // Pass A: warm amber-orange surface wash (source-over prevents olive washout on green turf)
    ctx.save();
    for (const light of state.lights) {
      const pos = worldToScreen(camera, light.x, light.y, viewWidth, viewHeight);
      const isLantern = light.kind === 'lantern';
      const flicker = isLantern ? 1 : 1 + Math.sin(elapsed * 12 + (light.id || 1)) * 0.03;
      const r = light.radius * camera.zoom * flicker * mistyExpand;

      const tintGrad = ctx.createRadialGradient(pos.x, pos.y, r * 0.04, pos.x, pos.y, r);
      if (isLantern) {
        tintGrad.addColorStop(0, `rgba(255, 214, 112, ${warmTint * 0.9})`);
        tintGrad.addColorStop(0.55, `rgba(238, 158, 54, ${warmTint * 0.45})`);
        tintGrad.addColorStop(1, 'rgba(220, 120, 36, 0)');
      } else {
        tintGrad.addColorStop(0, `rgba(255, 168, 62, ${warmTint})`);
        tintGrad.addColorStop(0.5, `rgba(232, 110, 34, ${warmTint * 0.52})`);
        tintGrad.addColorStop(1, 'rgba(180, 62, 18, 0)');
      }
      ctx.fillStyle = tintGrad;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Pass B: bright incandescent screen bloom around flame cores
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (const light of state.lights) {
      const pos = worldToScreen(camera, light.x, light.y, viewWidth, viewHeight);
      const isLantern = light.kind === 'lantern';
      const flicker = isLantern ? 1 : 1 + Math.sin(elapsed * 12 + (light.id || 1)) * 0.03;
      const r = light.radius * 0.88 * camera.zoom * flicker * mistyExpand;

      const grad = ctx.createRadialGradient(pos.x, pos.y, r * 0.04, pos.x, pos.y, r);
      if (isLantern) {
        grad.addColorStop(0, `rgba(255, 238, 168, ${coreBoost})`);
        grad.addColorStop(0.55, `rgba(245, 174, 62, ${coreBoost * 0.36})`);
        grad.addColorStop(1, 'rgba(245, 174, 62, 0)');
      } else {
        grad.addColorStop(0, `rgba(255, 188, 78, ${coreBoost})`);
        grad.addColorStop(0.5, `rgba(236, 112, 34, ${coreBoost * 0.42})`);
        grad.addColorStop(1, 'rgba(180, 62, 18, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. Encroaching coastal Fog Wall using world-space state.fog.radius around island center
  const weatherIntensity = Number.isFinite(state.weather?.intensity) ? state.weather.intensity : 0;
  const fogStrength = Math.max(state.time.fog || 0, state.weather.kind === 'fog' ? Math.max(0.55, weatherIntensity) : 0);
  if (fogStrength > 0.12) {
    drawFogPerimeter(ctx, state, camera, fogStrength, viewWidth, viewHeight);
  }
}

function drawFogPerimeter(ctx, state, camera, fogStrength, viewWidth, viewHeight) {
  const t = state.time.elapsed;
  const intensity = Math.min(1, (fogStrength - 0.1) / 0.9);
  const spawn = state.world?.spawn || { x: state.player.x, y: state.player.y };
  const centerScreen = worldToScreen(camera, spawn.x, spawn.y, viewWidth, viewHeight);
  const worldFogRadius = Number.isFinite(state.fog?.radius) ? state.fog.radius : 420;
  const innerR = Math.max(60, worldFogRadius * camera.zoom);
  const outerR = innerR + 180 * camera.zoom;

  ctx.save();
  // World-aligned encroaching coastal fog wall outside state.fog.radius
  const wGrad = ctx.createRadialGradient(centerScreen.x, centerScreen.y, innerR * 0.78, centerScreen.x, centerScreen.y, outerR);
  wGrad.addColorStop(0, 'rgba(20, 50, 62, 0)');
  wGrad.addColorStop(0.45, `rgba(28, 66, 78, ${0.26 * intensity})`);
  wGrad.addColorStop(1, `rgba(15, 40, 52, ${0.68 * intensity})`);
  ctx.fillStyle = wGrad;
  ctx.fillRect(0, 0, viewWidth, viewHeight);

  // Soft billowing mist puffs scattered organically along the advancing fog rim (no hard wireframe!)
  if (intensity > 0.2) {
    const puffCount = 24;
    for (let i = 0; i < puffCount; i += 1) {
      const a = (i / puffCount) * Math.PI * 2 + t * 0.035 * (i % 2 === 0 ? 1 : -1);
      const radialWobble = Math.sin(a * 5 + t * 0.7 + i) * 18;
      const px = centerScreen.x + Math.cos(a) * (innerR + 24 * camera.zoom + radialWobble);
      const py = centerScreen.y + Math.sin(a) * (innerR + 24 * camera.zoom + radialWobble);
      const puffR = (54 + (i % 3) * 18) * camera.zoom;

      const pGrad = ctx.createRadialGradient(px, py, 6, px, py, puffR);
      pGrad.addColorStop(0, `rgba(98, 152, 164, ${0.15 * intensity})`);
      pGrad.addColorStop(0.55, `rgba(42, 86, 98, ${0.1 * intensity})`);
      pGrad.addColorStop(1, 'rgba(22, 54, 66, 0)');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, puffR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft layered coastal mist wisps (organic blurred gradients, never hard ovals)
  const ribbonCount = state.weather.kind === 'fog' ? 6 : 4;
  for (let i = 0; i < ribbonCount; i += 1) {
    const dir = i % 2 === 0 ? 1 : -1;
    const rx = ((t * (12 + i * 3) * dir + i * 310) % (viewWidth + 460) + (viewWidth + 460)) % (viewWidth + 460) - 230;
    const ry = i % 2 === 0 ? 28 + (i * 22) : viewHeight - 36 - (i * 18);
    const rw = 240 + (i % 3) * 65;

    const rGrad = ctx.createRadialGradient(rx, ry, 10, rx, ry, rw);
    rGrad.addColorStop(0, `rgba(116, 168, 178, ${0.12 * intensity})`);
    rGrad.addColorStop(0.55, `rgba(74, 126, 138, ${0.06 * intensity})`);
    rGrad.addColorStop(1, 'rgba(66, 114, 126, 0)');
    ctx.fillStyle = rGrad;
    ctx.beginPath();
    ctx.arc(rx, ry, rw, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawWeather(ctx, state, viewWidth, viewHeight) {
  const kind = state.weather?.kind || 'clear';
  const weight = Number.isFinite(state.weather?.intensity) && state.weather.intensity > 0 ? state.weather.intensity : 0.7;
  const t = state.time.elapsed;

  if (kind === 'rain') {
    ctx.save();
    // Subtle cool squall wash
    ctx.fillStyle = `rgba(18, 42, 58, ${0.14 * weight})`;
    ctx.fillRect(0, 0, viewWidth, viewHeight);

    // Slanted silver-blue rain streaks (deterministic per elapsed time)
    ctx.strokeStyle = `rgba(184, 218, 232, ${0.52 * weight})`;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const dropCount = Math.round(48 + 52 * weight);
    for (let i = 0; i < dropCount; i += 1) {
      const seed = (i * 1973 + 9277) % 10000;
      const speed = 520 + (seed % 220);
      const x = ((seed * 1.37 - t * 140) % (viewWidth + 120) + (viewWidth + 120)) % (viewWidth + 120) - 60;
      const y = ((seed * 2.13 + t * speed) % (viewHeight + 80)) - 40;
      const len = 18 + (seed % 10);
      ctx.moveTo(x, y);
      ctx.lineTo(x - len * 0.28, y + len);
    }
    ctx.stroke();

    // Expanding raindrop puddle ripples
    ctx.strokeStyle = 'rgba(202, 232, 240, 0.34)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 16; i += 1) {
      const cycle = (t * 1.8 + i * 0.31) % 1;
      const rx = ((i * 317 + 91) % Math.max(1, viewWidth - 100)) + 50;
      const ry = ((i * 211 + 67) % Math.max(1, viewHeight - 120)) + 60;
      ctx.globalAlpha = (1 - cycle) * 0.45 * weight;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 2 + cycle * 11, 1 + cycle * 5.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (kind === 'snow') {
    ctx.save();
    // Crisp frosty coastal winter air wash
    ctx.fillStyle = `rgba(186, 218, 240, ${0.1 * weight})`;
    ctx.fillRect(0, 0, viewWidth, viewHeight);

    // Two-layer drifting coastal snowflakes (slanted wind + gentle sway)
    const flakeCount = Math.round(62 + 48 * weight);
    for (let i = 0; i < flakeCount; i += 1) {
      const seed = (i * 2311 + 7919) % 10000;
      const depth = i % 3 === 0 ? 1.55 : 0.9;
      const speedY = (48 + (seed % 45)) * depth;
      const driftX = -28 * depth + Math.sin(t * 1.6 + seed) * 16;
      const x = ((seed * 1.43 + t * driftX) % (viewWidth + 80) + (viewWidth + 80)) % (viewWidth + 80) - 40;
      const y = ((seed * 1.91 + t * speedY) % (viewHeight + 60)) - 30;
      const r = depth > 1 ? 2.6 : 1.5;
      ctx.fillStyle = depth > 1 ? 'rgba(242, 250, 255, 0.85)' : 'rgba(218, 238, 252, 0.58)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Frosty icy corner vignette when warmth drops low
    if (typeof state.player?.warmth === 'number' && state.player.warmth < 55) {
      const cold = Math.min(1, (55 - state.player.warmth) / 55);
      const rad = Math.max(viewWidth, viewHeight) * 0.68;
      const fGrad = ctx.createRadialGradient(viewWidth * 0.5, viewHeight * 0.5, rad * 0.48, viewWidth * 0.5, viewHeight * 0.5, rad);
      fGrad.addColorStop(0, 'rgba(140, 210, 245, 0)');
      fGrad.addColorStop(1, `rgba(120, 198, 238, ${0.34 * cold})`);
      ctx.fillStyle = fGrad;
      ctx.fillRect(0, 0, viewWidth, viewHeight);
    }
    ctx.restore();
    return;
  }

  if (kind === 'fog') {
    // Unmistakable coastal sea-fog veil + drifting foreground mist banks
    ctx.save();
    ctx.fillStyle = `rgba(148, 192, 198, ${0.15 * weight})`;
    ctx.fillRect(0, 0, viewWidth, viewHeight);
    for (let i = 0; i < 6; i += 1) {
      const dir = i % 2 === 0 ? 1 : -1;
      const x = ((t * (18 + i * 5) * dir + i * 280) % (viewWidth + 520) + (viewWidth + 520)) % (viewWidth + 520) - 260;
      const y = 70 + i * (viewHeight * 0.17);
      const grad = ctx.createRadialGradient(x, y, 16, x, y, 250);
      grad.addColorStop(0, `rgba(182, 220, 224, ${0.2 * weight})`);
      grad.addColorStop(0.55, `rgba(136, 184, 192, ${0.1 * weight})`);
      grad.addColorStop(1, 'rgba(110, 158, 166, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, 250, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
