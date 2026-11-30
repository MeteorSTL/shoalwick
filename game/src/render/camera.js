// Smooth world camera with subtle aim-lead, threat anticipation, and screen shake.

const BASE_WIDTH = 1280;
const BASE_HEIGHT = 720;
const BASE_ZOOM = 1.5;

export function createCamera(x = 0, y = 0) {
  return {
    x,
    y,
    zoom: BASE_ZOOM,
    shake: 0,
    shakeX: 0,
    shakeY: 0,
    leadX: 0,
    leadY: 0,
  };
}

export function addCameraShake(camera, amount) {
  camera.shake = Math.min(14, Math.max(camera.shake, amount));
}

export function computeViewportZoom(viewWidth, viewHeight) {
  const scale = Math.min(viewWidth / BASE_WIDTH, viewHeight / BASE_HEIGHT);
  return Math.max(0.85, BASE_ZOOM * scale);
}

function clampToWorld(camera, world, viewWidth, viewHeight) {
  const worldW = world.width * world.tileSize;
  const worldH = world.height * world.tileSize;
  const halfW = viewWidth / (2 * camera.zoom);
  const halfH = viewHeight / (2 * camera.zoom);

  if (worldW <= halfW * 2) {
    camera.x = worldW * 0.5;
  } else {
    camera.x = Math.max(halfW, Math.min(worldW - halfW, camera.x));
  }

  if (worldH <= halfH * 2) {
    camera.y = worldH * 0.5;
  } else {
    camera.y = Math.max(halfH, Math.min(worldH - halfH, camera.y));
  }
}

export function snapCamera(camera, state, viewWidth, viewHeight, offsetX = 0, offsetY = 0) {
  camera.zoom = computeViewportZoom(viewWidth, viewHeight);
  camera.x = state.player.x + offsetX;
  camera.y = state.player.y + offsetY;
  camera.leadX = offsetX;
  camera.leadY = offsetY;
  camera.shake = 0;
  camera.shakeX = 0;
  camera.shakeY = 0;
  clampToWorld(camera, state.world, viewWidth, viewHeight);
}

export function updateCamera(camera, state, viewWidth, viewHeight, dt, pointer = null) {
  camera.zoom = computeViewportZoom(viewWidth, viewHeight);

  // Subtle lead toward cursor or facing direction
  let desiredLeadX = (state.player.facingX || 0) * 16;
  let desiredLeadY = (state.player.facingY || 0) * 16;

  if (pointer && Number.isFinite(pointer.x) && Number.isFinite(pointer.y)) {
    const nx = (pointer.x / Math.max(1, viewWidth) - 0.5) * 2;
    const ny = (pointer.y / Math.max(1, viewHeight) - 0.5) * 2;
    desiredLeadX = nx * 28;
    desiredLeadY = ny * 20;
  }

  // Threat-anticipation nudge: gently shift toward closest approaching creature
  let threatX = 0;
  let threatY = 0;
  let nearestDist = 340;
  for (const c of state.creatures) {
    const dx = c.x - state.player.x;
    const dy = c.y - state.player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 24 && dist < nearestDist) {
      nearestDist = dist;
      const weight = 1 - dist / 340;
      threatX = (dx / dist) * 34 * weight;
      threatY = (dy / dist) * 26 * weight;
    }
  }

  const targetLeadX = desiredLeadX + threatX;
  const targetLeadY = desiredLeadY + threatY;
  const leadRate = 1 - Math.exp(-5 * dt);
  camera.leadX += (targetLeadX - camera.leadX) * leadRate;
  camera.leadY += (targetLeadY - camera.leadY) * leadRate;

  const targetX = state.player.x + camera.leadX;
  const targetY = state.player.y + camera.leadY;
  const followRate = 1 - Math.exp(-8 * dt);
  camera.x += (targetX - camera.x) * followRate;
  camera.y += (targetY - camera.y) * followRate;

  clampToWorld(camera, state.world, viewWidth, viewHeight);

  // Decay screen shake deterministically using elapsed time
  if (camera.shake > 0.05) {
    const t = state.time.elapsed * 55;
    camera.shakeX = Math.sin(t * 1.7) * camera.shake;
    camera.shakeY = Math.cos(t * 2.3) * camera.shake;
    camera.shake = Math.max(0, camera.shake - dt * 28);
  } else {
    camera.shake = 0;
    camera.shakeX = 0;
    camera.shakeY = 0;
  }
}

export function worldToScreen(camera, wx, wy, viewWidth, viewHeight) {
  return {
    x: (wx - camera.x) * camera.zoom + viewWidth * 0.5 + camera.shakeX,
    y: (wy - camera.y) * camera.zoom + viewHeight * 0.5 + camera.shakeY,
  };
}

export function screenToWorld(camera, sx, sy, viewWidth, viewHeight) {
  return {
    x: (sx - viewWidth * 0.5 - camera.shakeX) / camera.zoom + camera.x,
    y: (sy - viewHeight * 0.5 - camera.shakeY) / camera.zoom + camera.y,
  };
}

export function applyCameraTransform(ctx, camera, viewWidth, viewHeight) {
  ctx.translate(viewWidth * 0.5 + camera.shakeX, viewHeight * 0.5 + camera.shakeY);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
}
