// Smooth world camera with subtle aim-lead, threat anticipation, and screen shake.

const BASE_W = 1280;
const BASE_H = 720;
const BASE_ZOOM = 1.4;

export function createCamera(x = 0, y = 0) {
  return { x, y, zoom: BASE_ZOOM, shake: 0, shakeX: 0, shakeY: 0, leadX: 0, leadY: 0 };
}

export function addCameraShake(camera, amount) {
  camera.shake = Math.min(14, Math.max(camera.shake, amount));
}

export function computeViewportZoom(viewW, viewH) {
  return Math.max(0.85, BASE_ZOOM * Math.min(viewW / BASE_W, viewH / BASE_H));
}

function clamp(camera, world, viewW, viewH) {
  const ww = world.width * world.tileSize;
  const wh = world.height * world.tileSize;
  const hw = viewW / (2 * camera.zoom);
  const hh = viewH / (2 * camera.zoom);
  camera.x = ww <= hw * 2 ? ww * 0.5 : Math.max(hw, Math.min(ww - hw, camera.x));
  camera.y = wh <= hh * 2 ? wh * 0.5 : Math.max(hh, Math.min(wh - hh, camera.y));
}

export function snapCamera(camera, state, viewW, viewH, ox = 0, oy = 0) {
  camera.zoom = computeViewportZoom(viewW, viewH);
  camera.x = state.player.x + ox;
  camera.y = state.player.y + oy;
  camera.leadX = ox;
  camera.leadY = oy;
  camera.shake = 0; camera.shakeX = 0; camera.shakeY = 0;
  clamp(camera, state.world, viewW, viewH);
}

export function updateCamera(camera, state, viewW, viewH, dt, pointer = null) {
  camera.zoom = computeViewportZoom(viewW, viewH);
  let lx = (state.player.facingX || 0) * 16;
  let ly = (state.player.facingY || 0) * 16;
  if (pointer && Number.isFinite(pointer.x) && Number.isFinite(pointer.y)) {
    lx = (pointer.x / Math.max(1, viewW) - 0.5) * 56;
    ly = (pointer.y / Math.max(1, viewH) - 0.5) * 40;
  }

  let tx = 0; let ty = 0; let near = 340;
  for (const c of state.creatures) {
    const dx = c.x - state.player.x;
    const dy = c.y - state.player.y;
    const d = Math.hypot(dx, dy);
    if (d > 24 && d < near) {
      near = d;
      const w = 1 - d / 340;
      tx = (dx / d) * 34 * w;
      ty = (dy / d) * 26 * w;
    }
  }

  const lr = 1 - Math.exp(-5 * dt);
  camera.leadX += (lx + tx - camera.leadX) * lr;
  camera.leadY += (ly + ty - camera.leadY) * lr;

  const fr = 1 - Math.exp(-8 * dt);
  camera.x += (state.player.x + camera.leadX - camera.x) * fr;
  camera.y += (state.player.y + camera.leadY - camera.y) * fr;
  clamp(camera, state.world, viewW, viewH);

  if (camera.shake > 0.05) {
    const t = state.time.elapsed * 55;
    camera.shakeX = Math.sin(t * 1.7) * camera.shake;
    camera.shakeY = Math.cos(t * 2.3) * camera.shake;
    camera.shake = Math.max(0, camera.shake - dt * 28);
  } else {
    camera.shake = 0; camera.shakeX = 0; camera.shakeY = 0;
  }
}

export function worldToScreen(camera, wx, wy, viewW, viewH) {
  return {
    x: (wx - camera.x) * camera.zoom + viewW * 0.5 + camera.shakeX,
    y: (wy - camera.y) * camera.zoom + viewH * 0.5 + camera.shakeY,
  };
}

export function screenToWorld(camera, sx, sy, viewW, viewH) {
  return {
    x: (sx - viewW * 0.5 - camera.shakeX) / camera.zoom + camera.x,
    y: (sy - viewH * 0.5 - camera.shakeY) / camera.zoom + camera.y,
  };
}

export function applyCameraTransform(ctx, camera, viewW, viewH) {
  ctx.translate(viewW * 0.5 + camera.shakeX, viewH * 0.5 + camera.shakeY);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
}
