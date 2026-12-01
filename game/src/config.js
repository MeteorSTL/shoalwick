// The simulation advances in seconds independently of the display's refresh rate.
export const STEP = 1 / 60;

export const DEFAULT_SEED = 0x19f067a2;
export const FEATURES = { connectedWalls: true, lighthouse: true, expandedPen: true };
export const ISLAND = { width: 48, height: 36, tileSize: 32 };
export const SURVIVOR = {
  radius: 10,
  speed: 120,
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
export const RECOVERY = { minHunger: 60, minWarmth: 55, rate: 0.6, shelterRate: 1.5, restRate: 4, threatRadius: 145 };
export const VISUAL_TIMING = { gather: 0.20, swing: 0.22, hit: 0.18, cook: 1.2 };
export const DASH = { duration: 0.15, speed: 420, cooldown: 3, pierceGrace: 0.22 };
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
  spear: { label: 'Spear', stack: 3 },
  glassSpear: { label: 'Glass Spear', stack: 3 },
  palisadeKit: { label: 'Palisade Kit', stack: 6, building: 'palisade' },
  gateKit: { label: 'Palisade Gate Kit', stack: 4, building: 'gate' },
  lanternKit: { label: 'Lantern Kit', stack: 4, building: 'lantern' },
  dryingRackKit: { label: 'Drying Rack Kit', stack: 4, building: 'dryingRack' },
  hutKit: { label: 'Driftwood Hut Kit', stack: 2, building: 'hut' },
  snareKit: { label: 'Snare Kit', stack: 5, building: 'snare' },
  chestKit: { label: 'Sea Chest Kit', stack: 2, building: 'chest' },
  penKit: { label: 'Driftwood Pen Kit', stack: 2, building: 'pen' },
  meat: { label: 'Raw Meat', stack: 8, hunger: 14 },
  cookedMeat: { label: 'Cooked Meat', stack: 8, hunger: 40, health: 10 },
  lure: { label: 'Lure', stack: 8 },
  egg: { label: 'Egg', stack: 8, hunger: 15 },
  poultice: { label: 'Kelp Poultice', stack: 5, health: 24 },
  stakeBedKit: { label: 'Stake Bed Kit', stack: 4, building: 'stakeBed' },
};

export const RECIPES = {
  campfire: { label: 'Campfire', group: 'shelter', cost: { wood: 3, stone: 2 }, item: 'campfireKit' },
  torch: { label: 'Torch', group: 'supplies', cost: { wood: 1, reed: 1 }, item: 'torch' },
  spear: { label: 'Spear', group: 'supplies', cost: { wood: 2, stone: 1 }, item: 'spear' },
  glassSpear: { label: 'Glass Spear', group: 'supplies', cost: { wood: 2, mistglass: 2 }, item: 'glassSpear' },
  palisade: { label: 'Palisade', group: 'defense', cost: { wood: 2 }, item: 'palisadeKit' },
  ...(FEATURES.connectedWalls ? {
    gate: { label: 'Palisade Gate', group: 'defense', cost: { wood: 3, reed: 1 }, item: 'gateKit' },
  } : {}),
  lantern: { label: 'Lantern Post', group: 'shelter', cost: { stone: 2, mistglass: 1 }, item: 'lanternKit' },
  dryingRack: { label: 'Drying Rack', group: 'supplies', cost: { wood: 3, reed: 2 }, item: 'dryingRackKit' },
  hut: { label: 'Driftwood Hut', group: 'shelter', cost: { wood: 5, reed: 3, stone: 2 }, item: 'hutKit' },
  snare: { label: 'Snare', group: 'defense', cost: { wood: 1, reed: 2 }, item: 'snareKit' },
  chest: { label: 'Sea Chest', group: 'supplies', cost: { wood: 3, stone: 1 }, item: 'chestKit' },
  pen: { label: 'Driftwood Pen', group: 'supplies', cost: { wood: 4, reed: 3 }, item: 'penKit' },
  poultice: { label: 'Kelp Poultice', group: 'supplies', cost: { reed: 1, berries: 2 }, item: 'poultice' },
  lure: { label: 'Lure', group: 'supplies', cost: { fish: 1, meat: 1 }, item: 'lure' },
  stakeBed: { label: 'Stake Bed', group: 'defense', cost: { wood: 3, stone: 1 }, item: 'stakeBedKit' },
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
  gate: { radius: 21, health: 110, playerPassable: true },
  lighthouse: { radius: 14, health: 160, passable: true },
  lantern: { radius: 14, health: 100, light: 132, fuel: 100, maxFuel: 195, woodFuel: 65 },
  dryingRack: { radius: 19, health: 70 },
  hut: { radius: 33, health: 170, shelterRadius: 32, storageRadius: 110, slots: 8 },
  snare: { radius: 12, health: 35, holdSeconds: 4, passable: true },
  chest: { radius: 16, health: 100, slots: 4, attachmentReach: 86 },
  pen: { radius: FEATURES.expandedPen ? 52 : 34, health: 125, passable: true,
    capacity: FEATURES.expandedPen ? 4 : 3, productLimit: 6, captureReach: 128 },
  stakeBed: { radius: 15, health: 6, passable: true, damage: 24, cooldown: 1.4, slowSeconds: 2.2, speedFactor: 0.55 },
};

export const WALL = { linkReach: 72, radius: 5, health: 85 };
export const LIGHTHOUSE = { cost: { mistglass: 2, stone: 4, wood: 6 }, radius: 190 };

export const WILDLIFE = {
  shorefowl: { count: 4, radius: 8, health: 24, pace: 24, flee: 97, habitat: 'sand', drop: { meat: 1 }, product: 'egg', interval: 24 },
  boar: { count: 3, radius: 13, health: 70, pace: 32, flee: 122, habitat: 'grass', drop: { meat: 3 }, product: 'meat', interval: 42,
    charge: { range: 72, windup: 0.38, duration: 0.52, speed: 207, damage: 14, cooldown: 4.2 } },
};

export const CREATURES = {
  mistling: { radius: 10, health: 35, speed: 64, damage: 12, interval: 1.05, slamWindup: 0.22, siegeScale: 0.35 },
  lurker: { radius: 17, health: 90, speed: 44, damage: 22, interval: 1.45, slamWindup: 0.42, siegeScale: 1 },
  wickeater: { radius: 26, health: 300, speed: 49, damage: 35, interval: 1.65, slamWindup: 0.72, siegeScale: 1.3 },
};

export const COMBAT = {
  strikes: {
    unarmed: { reach: 45, arc: Math.PI * 0.29, damage: 12 },
    spear: { reach: 64, slashReach: 55, pierceReach: 146, arc: Math.PI * 0.29, width: 32, damage: 30, throwDamage: 34 },
    glassSpear: { reach: 76, slashReach: 65, pierceReach: 171, arc: Math.PI * 0.29, width: 35, damage: 46, throwDamage: 50 },
  },
  cooldown: 1,
  knockback: 18,
  knockbackTime: 0.2,
  thrustFacing: Math.cos(Math.PI / 8),
  pierce: { damageScale: 1.55, widthBonus: 14, knockback: 64 },
  throw: { reach: 160, speed: 640, radius: 2 },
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
