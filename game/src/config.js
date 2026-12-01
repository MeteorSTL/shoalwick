// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 664 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  width: 72,
  height: 24,
  speed: 560,
  invulnerable: 1.5,
};

export const LIVES = 3;

export const BLOCK = {
  minWidth: 40,
  maxWidth: 110,
  height: 36,
  speed: 240,
  speedPerLevel: 30,
  speedJitter: 90,
  interval: 0.55,
  intervalScale: 0.88,
  minInterval: 0.14,
  dodgePoints: 1,
};

export const COIN = {
  size: 24,
  speed: 190,
  speedPerLevel: 14,
  interval: 1.4,
  intervalJitter: 0.8,
  points: 10,
};

/** Seconds of play per level, and the last level: speeds and spawn rates stop growing there. */
export const LEVEL = { seconds: 12, max: 12 };

/** How many falling things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 64;

export const PALETTE = {
  backdrop: '#11141b',
  sky: '#1b1f2a',
  ground: '#2a3040',
  player: '#4fc3f7',
  block: '#e5534b',
  coin: '#f2c94c',
  panel: '#252b38',
  text: '#eef1f5',
  muted: '#8b93a3',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'block-dodger.best';

export const DEFAULT_SEED = 0x19f067a2;
export const ISLAND = { width: 48, height: 36, tileSize: 32 };
export const SURVIVOR = {
  radius: 10,
  speed: 156,
  reach: 82,
  targetRadius: 25,
  maxHealth: 100,
  maxHunger: 100,
  hungerPerSecond: 0.54,
  starvationPerSecond: 4,
  hitImmunity: 0.75,
  torchDuration: 32,
  torchRadius: 60,
};

export const PHASES = [
  { kind: 'day', seconds: 52, startFog: 0.10, endFog: 0.10 },
  { kind: 'dusk', seconds: 12, startFog: 0.10, endFog: 0.86 },
  { kind: 'night', seconds: 40, startFog: 0.86, endFog: 1 },
  { kind: 'dawn', seconds: 8, startFog: 1, endFog: 0.10 },
];

export const FOG = { outerRadius: 760, innerRadius: 140 };
export const WAVE = { duskProgress: 0.64, fogBand: 55, minDistance: 135, preferredDistance: 390 };
export const VISUAL_TIMING = { gather: 0.20, swing: 0.22, hit: 0.18, cook: 1.2 };
export const WARMTH = {
  max: 100,
  ambientRate: { day: 1.6, dusk: -0.45, night: -1.55, dawn: 0.65 },
  rainCooling: 1.7,
  snowCooling: 3.0,
  shelterRate: 2.8,
  sourceRate: { campfire: 4.8, lantern: 3.3, torch: 1.25 },
  damagePerSecond: 2.4,
};
export const BAIT = { reach: 128, attractionRadius: 220, feedRadius: 17, duration: 12, feedingDuration: 3 };

export const INVENTORY_SLOTS = 7;
export const ITEMS = {
  wood: { label: 'Driftwood', stack: 12 },
  stone: { label: 'Stone', stack: 12 },
  reed: { label: 'Reed', stack: 12 },
  berries: { label: 'Berries', stack: 8, hunger: 18 },
  fish: { label: 'Raw Fish', stack: 8, hunger: 12, spoilAfter: 66 },
  cookedFish: { label: 'Cooked Fish', stack: 8, hunger: 38, health: 8 },
  driedFish: { label: 'Dried Fish', stack: 8, hunger: 27 },
  mistglass: { label: 'Mistglass', stack: 8 },
  campfireKit: { label: 'Campfire Kit', stack: 4, building: 'campfire' },
  torch: { label: 'Torch', stack: 4 },
  spear: { label: 'Spear', stack: 1 },
  palisadeKit: { label: 'Palisade Kit', stack: 6, building: 'palisade' },
  lanternKit: { label: 'Lantern Kit', stack: 4, building: 'lantern' },
  dryingRackKit: { label: 'Drying Rack Kit', stack: 4, building: 'dryingRack' },
  hutKit: { label: 'Driftwood Hut Kit', stack: 2, building: 'hut' },
  snareKit: { label: 'Snare Kit', stack: 5, building: 'snare' },
};

export const RECIPES = {
  campfire: { label: 'Campfire', cost: { wood: 3, stone: 2 }, item: 'campfireKit' },
  torch: { label: 'Torch', cost: { wood: 1, reed: 1 }, item: 'torch' },
  spear: { label: 'Spear', cost: { wood: 2, stone: 1 }, item: 'spear' },
  palisade: { label: 'Palisade', cost: { wood: 2 }, item: 'palisadeKit' },
  lantern: { label: 'Lantern Post', cost: { stone: 2, mistglass: 1 }, item: 'lanternKit' },
  dryingRack: { label: 'Drying Rack', cost: { wood: 3, reed: 2 }, item: 'dryingRackKit' },
  hut: { label: 'Driftwood Hut', cost: { wood: 5, reed: 3, stone: 2 }, item: 'hutKit' },
  snare: { label: 'Snare', cost: { wood: 1, reed: 2 }, item: 'snareKit' },
};

export const RESOURCES = {
  wood: { count: 20, capacity: 2, regrow: 98 },
  stone: { count: 18, capacity: 2, regrow: 150 },
  reed: { count: 12, capacity: 2, regrow: 90 },
  berries: { count: 14, capacity: 2, regrow: 75 },
  fish: { count: 16, capacity: 2, regrow: 72 },
  mistglass: { capacity: 1, regrow: null },
};

export const BUILDINGS = {
  campfire: { radius: 17, health: 85, light: 101, fuel: 36, maxFuel: 110, woodFuel: 34 },
  palisade: { radius: 17, health: 110 },
  lantern: { radius: 14, health: 100, light: 132, fuel: 100, maxFuel: 195, woodFuel: 65 },
  dryingRack: { radius: 19, health: 70 },
  hut: { radius: 33, health: 170, shelterRadius: 26 },
  snare: { radius: 12, health: 35, holdSeconds: 4, passable: true },
};

export const CREATURES = {
  mistling: { radius: 10, health: 35, speed: 64, damage: 12, interval: 1.05 },
  lurker: { radius: 17, health: 90, speed: 44, damage: 22, interval: 1.45, slamWindup: 0.42 },
};

export const COMBAT = {
  unarmedReach: 45,
  spearReach: 120,
  unarmedArc: Math.PI * 0.29,
  spearArc: Math.PI * 0.19,
  unarmedDamage: 12,
  spearDamage: 30,
  cooldown: 0.38,
  knockback: 18,
};

export const WEATHER = {
  rainBurnRate: 1.35,
  rainChance: 0.27,
  fogChance: 0.23,
  snowChance: 0.20,
  snowBuildSeconds: 26,
  snowMeltSeconds: 35,
  intensity: { clear: 0, fog: 0.55, rain: 0.75, snow: 0.85 },
};
