// Composes one frame in draw order: world, props and actors under the camera; then light, fog and
// weather in screen space; glowing eyes and popups above the dark; then the HUD on top.

import { applyCameraTransform } from './camera.js';
import { createLightingLayer, drawLightingAndFog, drawWeather } from './lighting.js';
import { drawCreatureEyesOverlay, drawCreatures, drawThreatIndicators } from './drawCreatures.js';
import { drawChestPanel } from '../ui/chestPanel.js';
import { drawCampLog } from '../ui/campLog.js';
import { createMinimapCache, drawMinimap } from './minimap.js';
import { drawBuildings, drawBuildPreview, drawResources } from './drawProps.js';
import { createTerrainCache, drawWorld } from './drawTerrain.js';
import { drawPlayer } from './drawKeeper.js';
import { drawAnimals } from './drawAnimals.js';
import { drawHud } from './hud.js';
import { openChest } from '../controls.js';
import { drawBossRemains, drawFloatingTexts, drawParticles } from './particles.js';

/** Per-run render caches: the baked terrain, minimap sea chart, and offscreen light map. */
export function createSceneCache(state) {
  return {
    terrain: createTerrainCache(state.world, state.seed),
    minimap: createMinimapCache(state.world, state.seed),
    lighting: createLightingLayer(),
    seed: state.seed,
  };
}

/**
 * Draws `state` through `camera` onto `ctx` at the logical `view` size. `fx` is the particle
 * system, `controls` gives the craft drawer and build ghost; `hud: false` leaves the HUD off.
 */
export function drawScene(ctx, view, state, camera, cache, fx, controls, { hud = true } = {}) {
  const { width, height } = view;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0C1D28';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  applyCameraTransform(ctx, camera, width, height);
  drawWorld(ctx, state, cache.terrain);
  drawResources(ctx, state);
  drawBuildings(ctx, state);
  if (controls?.preview) drawBuildPreview(ctx, state, controls.preview);
  drawAnimals(ctx, state);
  drawCreatures(ctx, state);
  drawBossRemains(ctx, fx);
  if (state.status === 'playing') drawPlayer(ctx, state);
  drawParticles(ctx, fx);
  ctx.restore();

  drawLightingAndFog(ctx, state, camera, cache.lighting, width, height, fx);

  ctx.save();
  applyCameraTransform(ctx, camera, width, height);
  drawCreatureEyesOverlay(ctx, state);
  drawFloatingTexts(ctx, fx);
  ctx.restore();

  drawWeather(ctx, state, width, height);
  if (!hud) return;
  drawThreatIndicators(ctx, state, camera, width, height);
  drawHud(ctx, state, width, height, { craftOpen: Boolean(controls?.craftOpen), craftGroup: controls?.craftGroup || null, fx });
  const chest = controls ? openChest(controls, state) : null;
  if (chest) drawChestPanel(ctx, view, chest);
  if (controls?.log && (!controls.craftOpen || controls.craftGroup)) drawCampLog(ctx, view, controls.log);
  if (controls?.minimap !== false) drawMinimap(ctx, state, cache.minimap, width, height);
}
