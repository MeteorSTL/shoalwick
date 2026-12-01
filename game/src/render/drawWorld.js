// Split into drawTerrain.js, drawProps.js, and drawKeeper.js (safe to git rm).
export { createTerrainCache, drawWorld } from './drawTerrain.js';
export { drawBuildings, drawBuildPreview, drawResources, getSelectedBuildKind } from './drawProps.js';
export { drawPlayer } from './drawKeeper.js';
