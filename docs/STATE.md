# Simulation contract

The browser entry point imports `createState(seed)` and `stepSimulation(state, input)` from `game/src/simulation.js`, and `STEP` from `game/src/config.js`. `STEP` is seconds per tick (1/60). The main loop accumulates real seconds, caps elapsed time after tab suspension and calls the simulation once per full step. Renderers read state after the last step. The same seed and tick inputs reproduce a run.

## State

Positions and distances use world pixels. The tile grid starts at (0, 0). The inventory and entity arrays preserve insertion order.

| Field | Shape |
| --- | --- |
| `seed` | Unsigned normalized 32-bit seed |
| `status` | `playing` or `dead` |
| `deathCause` | `null`, `starvation` or a creature kind |
| `nextId` | Monotonic ID counter shared by builds, creatures and dropped loot |
| `time` | `{ tick, elapsed, day, phase, phaseProgress, cycleProgress, fog, nightsSurvived }`. Day is 1-based. Phase is `day`, `dusk`, `night` or `dawn`. Progress and fog are 0–1. A night is credited on entering dawn alive. |
| `weather` | `{ kind, intensity }`. Kind is `clear`, `fog` or `rain`. The first day is clear. Intensity is a visual weight from 0–1. |
| `fog` | `{ radius, targetRadius }`. Radii in world pixels around `world.spawn`. `radius` follows the current strength; `targetRadius` is the radius at the end of the current period. |
| `world` | `{ width, height, tileSize, tiles, spawn }`. Dimensions count tiles. `tiles[y * width + x]` is `water`, `sand`, `grass` or `rock`. `spawn` is `{x,y}`. Use `tileAt(world,x,y)` for world coordinates. |
| `player` | `{ x, y, vx, vy, radius, facingX, facingY, moving, walkPhase, health, hunger, hurtFor, attackCooldown, swingTimer, swingKind, torchFuel }`. Velocity is in pixels per second after collision. Walk phase loops from 0 to 1 with distance walked. Swing kind is `spear`, `unarmed` or `null`. |
| `inventory` | `{ slots, selected }`. Seven slots, each `null` or `{item, count}`. Selected is a zero-based slot index. |
| `resources` | `{ id, kind, x, y, remaining, capacity, regrowAt, wobbleTimer }` entries. Kind is `wood`, `stone`, `reed`, `berries`, `fish` or `mistglass`. Exhausted entries have `remaining: 0`; `regrowAt` is either an elapsed time or `null`. |
| `buildings` | `{ id, kind, x, y, radius, health, maxHealth, fuel, maxFuel, hitTimer, cookingTimer }` entries. Kind is `campfire`, `palisade`, `lantern` or `dryingRack`. The cooking timer drives the visual cue after food is prepared. |
| `creatures` | `{ id, kind, x, y, vx, vy, angle, radius, health, maxHealth, aiState, attackCooldown, fleeing, tellTimer, hitTimer }` entries. Kind is `mistling` or `lurker`. AI state is `chase`, `flee`, `attack` or `siege`. A positive tell timer means the Lurker is winding up, facing its target at `angle` radians. |
| `lights` | `{ id, kind, x, y, radius }` entries for lit builds and the lit torch. Recomputed each tick. |
| `events` | One tick's events. Copy or consume them after every step for audio, particles and HUD feedback. |

All timers and fuel values are seconds. The effect durations are in `VISUAL_TIMING` and the Lurker wind-up duration is `CREATURES.lurker.slamWindup` in `config.js`.

## ART.md §8 field mapping

| ART.md name | Simulation field or renderer input |
| --- | --- |
| `time.period` and numeric `time.phase` | `time.phase` is the named period. `time.cycleProgress` is the numeric position in the full cycle. `time.phaseProgress` runs from 0–1 within the named period. |
| Weather and fog | `weather.kind`, `weather.intensity`, `fog.radius` and `fog.targetRadius`. `time.fog` remains the normalized strength for the existing fog overlay. |
| Player health, angle and held slot | `player.health`, `SURVIVOR.maxHealth`, `SURVIVOR.maxHunger`, `Math.atan2(player.facingY, player.facingX)`, `player.hurtFor`, `inventory.selected` and `inventory.slots[inventory.selected]?.item`. Warmth is scheduled for M2. |
| Inventory item `id` and durability | `inventory.slots[index].item` is the key in `ITEMS`. A lit torch uses `player.torchFuel`. |
| Island seed, terrain and radius | `state.seed`, `world.tiles`, `world.tileSize`, `world.spawn` and `tileAt(world,x,y)`. The irregular shoreline comes from the tiles. |
| Resource `hp`, `maxHp`, `depleted`, `berry` | `remaining`, `capacity`, `remaining === 0`, `berries`. |
| `structures`, `hp`, `maxHp`, `lightRadius`, `drying_rack` | `buildings`, `health`, `maxHealth`, `BUILDINGS[kind].light` and `dryingRack`. For an active light use the matching build ID in `state.lights`. |
| `drops` and `bobPhase` | Dawn and combat loot are `mistglass` entries in `resources`. Use `time.elapsed` and the entry ID for a stable animation offset. |
| Creature HP and `animPhase` | `health` and `maxHealth`. Use `time.elapsed` and the creature ID for procedural animation. |
| `ui` | Main loop UI state passed separately to the renderer. Use `canPlaceBuilding` for the preview validity. |

## Input

`input = { moveX: 0, moveY: 0, actions: [] }`. Movement is normalized on diagonals. Pass held movement each step and drain queued actions once, in order, at the next step.

| Action | Payload and behavior |
| --- | --- |
| `select` | `slot`, zero-based |
| `interact` | `x, y`. Hit a creature, gather a resource, feed a fire if wood is selected, cook fish at a lit build if fish is selected, or dry fish at a rack. Fishing requires a spear in the bag. Select the spear to use it in combat. |
| `craft` | `recipe`, ID from `RECIPES` |
| `build` | `x, y`. Places the selected kit. An optional `item` explicitly identifies a kit in the bag. |
| `eat` | Eats selected food |
| `torch` | Lights one torch from the bag |

All targeted actions use world coordinates. Use `RECIPES`, `ITEMS` and `BUILDINGS` from `config.js` to populate menus and HUD. `canCraft(inventory,recipe)` in `systems/crafting.js` checks materials and the resulting bag capacity. `canPlaceBuilding(state,item,x,y)` in `systems/building.js` returns a boolean for the placement preview. Crafting a build gives a kit and uses one inventory slot if a compatible stack is unavailable. The bag starts empty. Two nearby driftwood nodes and a stone node are within reach of spawn, and provide enough material for a campfire and one refuel.

A failed placement or craft preserves materials. Targets must be within reach of the player independently of cursor distance.

## Events

| Type | Payload and use |
| --- | --- |
| `phase`, `weather` | `{phase, day}`, `{kind, intensity}` |
| `gather` | `{id, kind, item, count, x, y}`. Drive both gathering effects and pickup feedback from this event. |
| `craft`, `build`, `fuel`, `cook`, `eat`, `torch` | `{item}`, `{kind, x, y}`, `{x, y}`, `{item, x, y}`, `{item}`, and no payload, respectively. `fuel` is the stoke event. |
| `hit` | `{id, kind, x, y, damage}`. Damage is the creature HP actually lost. |
| `slam` | `{id, kind, x, y, amount, sourceId}`. The first ID refers to the struck building, and the source ID to the Lurker. Use this event for wood chips or impact audio. |
| `hiss`, `break` | `{id, kind, x, y}` for a Mistling in light, `{kind, x, y}` for a destroyed structure. |
| `damage`, `death`, `actionFailed` | `{amount, cause}`, `{cause}`, `{action, reason}` |

For a reproducible first night, build and refuel during dusk (starting at tick 3120). The first wave spawns at nightfall (tick 3840) and disperses at dawn (tick 6240). An active light's radius is available in `state.lights`.
