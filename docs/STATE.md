# Simulation contract

The browser entry point imports `createState(seed)` and `stepSimulation(state, input)` from `game/src/simulation.js`, and `STEP` from `game/src/config.js`. `STEP` is seconds per tick (1/60). The main loop accumulates real seconds, caps elapsed time after tab suspension and calls the simulation once per full step. Renderers read state after the last step. The same seed and tick inputs reproduce a run.

## State

Positions and distances use world pixels. The tile grid starts at (0, 0). The inventory and entity arrays preserve insertion order.

| Field | Shape |
| --- | --- |
| `seed` | Unsigned normalized 32-bit seed |
| `status` | `playing` or `dead` |
| `deathCause` | `null`, `starvation`, `cold`, `boar` or a fog creature kind, including `wickeater` |
| `nextId` | Monotonic ID counter shared by builds, creatures, bait and dropped loot |
| `time` | `{ tick, elapsed, day, phase, phaseProgress, cycleProgress, fog, nightsSurvived, waveDay }`. Day is 1-based. Phase is `day`, `dusk`, `night` or `dawn`. Progress and fog are 0–1. A night is credited on entering dawn alive. `waveDay` records the day of the most recent spawn. |
| `weather` | `{ kind, intensity, snowCover }`. Kind is `clear`, `fog`, `rain` or `snow`. The first day is clear. Intensity and snow cover are from 0–1. |
| `fog` | `{ radius, targetRadius }`. Radii in world pixels around `world.spawn`. `radius` follows the current strength; `targetRadius` is the radius at the end of the current period. |
| `world` | `{ width, height, tileSize, tiles, spawn }`. Dimensions count tiles. `tiles[y * width + x]` is `water`, `sand`, `grass` or `rock`. `spawn` is `{x,y}`. Use `tileAt(world,x,y)` for world coordinates. |
| `player` | `{ x, y, vx, vy, radius, facingX, facingY, moving, walkPhase, health, hunger, warmth, maxWarmth, hurtFor, attackCooldown, swingTimer, swingKind, torchFuel }`. Velocity is in pixels per second after collision. Walk phase loops from 0 to 1 with distance walked. Swing kind is `spear`, `glassSpear`, `unarmed` or `null`. |
| `inventory` | `{ slots, selected, elapsed }`. Seven slots, each `null` or `{item, count}`. Raw fish slots also have `expiresAt`, an ordered array of per-fish timestamps in elapsed seconds. Selected is zero-based. |
| `resources` | `{ id, kind, x, y, remaining, capacity, regrowAt, wobbleTimer }` entries. Kind is `wood`, `stone`, `reed`, `berries`, `fish` or `mistglass`. Exhausted entries have `remaining: 0`; `regrowAt` is either an elapsed time or `null`. |
| `buildings` | `{ id, kind, x, y, radius, health, maxHealth, fuel, maxFuel, hitTimer, cookingTimer }` entries. Kind is `campfire`, `palisade`, `lantern`, `dryingRack`, `hut`, `snare`, `chest` or `pen`. Optional kind-specific fields are below. |
| `creatures` | `{ id, kind, x, y, vx, vy, angle, radius, health, maxHealth, aiState, attackCooldown, fleeing, tellTimer, hitTimer }` entries. Kind is `mistling` or `lurker`. AI state is `chase`, `flee`, `attack`, `siege`, `lured` or `feed`. A positive tell timer means the Lurker is winding up, facing its target at `angle` radians. |
| `baits` | `{ id, x, y, trapId, expiresAt, feeding }` entries. Expiry shortens after the first creature feeds. |
| `lights` | `{ id, kind, x, y, radius }` entries for lit builds and the lit torch. Recomputed each tick. |
| `projectiles` | Thrown Spear and Glass Spear in flight, see Wave E. |
| `events` | One tick's events. Copy or consume them after every step for audio, particles and HUD feedback. |

All timers and fuel values are seconds. The effect durations are in `VISUAL_TIMING` and the Lurker wind-up duration is `CREATURES.lurker.slamWindup` in `config.js`.

## ART.md §8 field mapping

| ART.md name | Simulation field or renderer input |
| --- | --- |
| `time.period` and numeric `time.phase` | `time.phase` is the named period. `time.cycleProgress` is the numeric position in the full cycle. `time.phaseProgress` runs from 0–1 within the named period. |
| Weather and fog | `weather.kind`, `weather.intensity`, `fog.radius` and `fog.targetRadius`. `time.fog` remains the normalized strength for the existing fog overlay. |
| Player vitals, angle and held slot | `player.health`, `SURVIVOR.maxHealth`, `SURVIVOR.maxHunger`, `player.warmth`, `player.maxWarmth`, `Math.atan2(player.facingY, player.facingX)`, `player.hurtFor`, `inventory.selected` and `inventory.slots[inventory.selected]?.item`. |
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
| `interact` | `x, y`. Hit a creature, gather a resource, feed a fire if wood is selected, cook fish at a lit build if fish is selected, or dry fish at a rack. Fishing requires either spear in the bag. Select a spear to use it in combat. |
| `craft` | `recipe`, ID from `RECIPES` |
| `build` | `x, y`. Places the selected kit. An optional `item` explicitly identifies a kit in the bag. |
| `eat` | Eats selected food |
| `torch` | Lights one torch from the bag |
| `bait` | `x, y`. Places one crafted `lure` from the bag near the keeper. Snaps to a snare or stake bed when aimed at its footprint. The browser sends this action on Q. |
| `drop` | Optional `slot`, zero-based and defaults to the selected slot. Places that entire stack on the ground, preserving fish expiry. |
| `dash` | No payload. Dashes along current movement input, or the keeper's facing if stationary. |
| `throw` | `x, y`. Throws one selected Spear or Glass Spear toward the cursor. |
| `toggleAutoFuel` | `id` is the shared-storage hut ID. Toggles automatic use of stored driftwood by nearby light sources while the store is in reach. |

All targeted actions use world coordinates. Use `RECIPES`, `ITEMS` and `BUILDINGS` from `config.js` to populate menus and HUD. `canCraft(inventory,recipe)` in `systems/crafting.js` checks materials and the resulting bag capacity. `canPlaceBuilding(state,item,x,y)` in `systems/building.js` returns a boolean for the placement preview. Crafting a build gives a kit and uses one inventory slot if a compatible stack is unavailable. The bag starts empty. Two nearby driftwood nodes and a stone node are within reach of spawn, and provide enough material for a campfire and one refuel.

A failed placement or craft preserves materials. Targets must be within reach of the player independently of cursor distance.

Night and rain lower warmth. A lit campfire, lantern or torch offsets the cold. At zero warmth the player loses health. Raw fish spoils individually after 66 seconds, and cooking or drying a fish removes its expiry. Lure attracts wildlife and Mistlings outside active light. Lurkers and the Wickeater ignore it.

## Events

| Type | Payload and use |
| --- | --- |
| `phase`, `weather` | `{phase, day}`, `{kind, intensity}` |
| `gather` | `{id, kind, item, count, x, y}`. Drive both gathering effects and pickup feedback from this event. |
| `craft`, `build`, `fuel`, `cook`, `eat`, `torch` | `{item}`, `{kind, x, y}`, `{x, y}`, `{item, x, y}`, `{item}`, and no payload, respectively. `fuel` is the stoke event. |
| `hit` | `{id, kind, x, y, damage, source, pierce}`. Damage is the creature HP actually lost. Source is `strike` or `throw`. |
| `kill` | `{id, kind, x, y, source}`. Emitted once for a lethal player strike, thrown spear or stake bed hit. |
| `bait`, `baitFeed`, `spoil` | `{id, x, y, trapId}`, `{id, x, y, sourceId}`, `{item, count}`. `baitFeed` marks the first animal or Mistling to feed. |
| `slam` | `{id, kind, x, y, amount, sourceId, sourceKind}`. The first ID refers to the struck building and the source ID to the creature. |
| `hiss`, `break` | `{id, kind, x, y}` for a Mistling in light, `{kind, x, y}` for a destroyed structure. |
| `damage`, `death`, `actionFailed` | `{amount, cause}`, `{cause}`, `{action, reason}` |

For a reproducible first night, build and refuel during dusk (starting at tick 3120). The wave spawns near the fog front at 64% of dusk (tick 3581 on day one) and disperses at dawn (tick 6240). An active light's radius is available in `state.lights`.

## Wave A

| Feature | Simulation contract |
| --- | --- |
| Directional strike | `{type:'strike', x, y}` aims a swing toward the cursor in world coordinates. Swinging into empty space uses the cooldown. The nearest target inside the strike shape takes the hit. `COMBAT.strikes` defines damage and reach (see Wave F). `player.swingAngle` persists for `swingTimer`. The existing `attack` action is accepted as an alias. |
| Glass Spear | Recipe and item key `glassSpear`. The Tools & Supplies recipe consumes two Driftwood and two Mistglass. It shares the regular spear's arc and cooldown. Both `player.swingKind` and `swing.kind` are `glassSpear` during its strike. |
| Driftwood Hut | Recipe `hut` yields `hutKit`. The keeper walks through the hut footprint and receives warmth and precipitation shelter in its inner area. `player.shelterId` is the hut ID inside that area, or `null`. Creatures collide with huts, and Lurkers can batter them. |
| Snow | `weather.kind` may be `snow`. `weather.intensity` is the snowfall weight and `weather.snowCover` accumulates and melts from 0–1. `weatherKindForDay(seed,day)` in `world/weather.js` previews a day's weather for screenshot staging. |
| Snare | Recipe `snare` yields `snareKit`. A snare is passable, uses `building.armed`, and restrains one creature for four seconds. Read the creature's `snaredFor` and `aiState === 'snared'`. Click an empty spent snare to rearm. |

`swing` supplies `{x, y, angle, reach, kind}` for hit and missed swings. `snared` supplies `{id, targetId, kind, x, y}`; `rearm` supplies `{id, x, y}`. `weather` emits `kind: 'snow'` on entering a snowy day. Position-specific precipitation effects can check `player.shelterId`.

## Wave B

| Feature | Simulation contract |
| --- | --- |
| Sea Chest | Recipe `chest` yields `chestKit`. It extends a hut's shared storage. See Wave D for placement, access, and slot ownership. |
| Transfer | `{type:'transfer', id, direction:'deposit' or 'withdraw', slot, count}`. Slot is the source index. Count defaults to 1. Transfers are all-or-nothing and preserve per-fish expiry. A successful action emits `transfer {id,direction,item,count,x,y}`. |
| Free wildlife | `state.animals[]` holds `{id,kind,x,y,radius,angle,health,maxHealth,aiState,snaredFor,hitTimer}`. Kinds are `shorefowl` and `boar`. Both can `wander`, `flee` and be `snared`. When startled within 93 px by day or after a hit, wildlife keeps fleeing for 1.5 seconds or until 140 px from the keeper, and waits 4 seconds after the scare before returning home. `fleeUntil` and `returnHomeAt` are elapsed deadlines. Tusk Boars enter `windup` (`tellTimer` seconds left) and then `charge` (`chargeFor` seconds left) along their locked `angle`. Wildlife can be hit by a strike and drops loose item nodes in `state.resources`. |
| Driftwood Pen | Recipe `pen` yields `penKit`. A pen has `animals` (captives with `id`, `kind` and `nextProduceAt`) and `products` (`egg` and `meat` counts). It holds three animals. Click a snared animal or send `{type:'capture',targetId,penId?}` to capture within player reach and 128 px of a pen. Click the pen to collect products. |

`capture` emits `{id,penId,kind,x,y}`; `produce` emits `{id,item,count,x,y}`. Shorefowl lay `egg`, and Tusk Boars yield `meat`. Hunting either yields loose meat, and selecting raw meat near a lit fire lets the keeper make `cookedMeat`. `boarCharge` supplies `{id,kind,x,y,angle}` when a boar starts its forward rush.

## Wave C

| Feature | Simulation contract |
| --- | --- |
| Obstructed creatures | Mistling, Lurker and Wickeater can all enter `aiState: 'siege'`. A positive `tellTimer` precedes a hit. The existing `slam` event also provides `sourceKind`. Creatures skirting light use `aiState: 'orbit'` and keep the same orbit direction for the active light. |
| Recovery | At least 60 hunger and 55 warmth recover HP over time, faster when `player.shelterId` is set. Cooked fish and meat grant immediate HP. Recipe `poultice` turns reed and berries into a Kelp Poultice. Select it and use the existing `eat` action. Instant healing emits `heal {item,amount,x,y}`. |
| Five-night progression | `waveForDay(day)` in `entities/creatures.js` returns `{cycle, night, escorts, boss, healthScale, damageScale}`. Nights 1–4 start with 4–7 regular creatures. Night 5 adds a `wickeater` to 9 escorts. Night 6 restarts the count and raises health and damage. Both `creature.damage` and `maxHealth` include scaling. `bossSpawn` provides `{id,kind,x,y,day,cycle}` at the normal late-dusk spawn. |
| Stake Bed | Recipe, building and kit keys are `stakeBed`, `stakeBed` and `stakeBedKit`. The trap is passable, fires automatically on hostile fog creatures and takes one wear per activation. Use `building.health/maxHealth` for remaining uses, `readyAt` for the next possible activation, `creature.slowedFor` for the remaining slow, and `stakeHit {id,targetId,kind,x,y,damage}` for audiovisual effects. |

## Wave D

| Feature | Simulation contract |
| --- | --- |
| Drop | `{type:'drop', slot?}` drops the entire stack. `drop` emits `{id,item,count,x,y}`. The stack is a `loose:true` resource; raw fish retains `expiresAt`. |
| Lure | Recipe and item `lure` uses one raw `fish` and one raw `meat`. `{type:'bait',x,y}` emits `bait {id,x,y,trapId}`; `trapId` is null on open ground. `baitFeed` retains its event shape. An attracted animal uses `aiState:'lured'` or `'feed'`. An active boar rush takes priority over scent. |
| Storage | A hut starts with eight `storage.slots`. A chest has `hutId` and adds four slots to its owner. Both entrances emit `chestOpen {id,x,y}` with the hut ID, while `x,y` are the entrance clicked. `reachableChest(state,id)` resolves to the hut when the keeper is within reach of the hut or any attached chest. `transfer` uses the hut ID. |
| Placement | The nearest hut within `BUILDINGS.chest.attachmentReach` owns a chest. The minimum center distance is the sum of the hut and chest radii. `chestHutAt(state,x,y)` in `systems/storage.js` returns the eligible owner, and `canPlaceBuilding` adds the normal terrain, occupancy, kit and reach checks. Missing an eligible hut returns `needNearbyHut`. |
| Destruction | Losing a chest spills its four slots near that chest and preserves other slots in order. Losing a hut also breaks its connected chests and spills the whole store. |

## Wave E

| Feature | Simulation contract |
| --- | --- |
| Cooldowns | `player.attackCooldown` and `player.dashCooldown` count down in seconds. Their full values are `COMBAT.cooldown` (1 s) and `DASH.cooldown` (3 s). Throwing shares the attack cooldown. |
| Dash | `player.dashTimer` is seconds of forward movement left; `dashX/dashY` is the locked unit direction. `dash` emits `{x,y,angle}`. `DASH.duration` and `DASH.speed` define the movement burst. |
| Pierce | Each dash grants one boosted spear strike during the dash or its brief follow-through (`player.pierceWindow`). `swing` and `hit` use `pierce: true` for that strike. `swing.kind` remains `spear` or `glassSpear`. A boosted hit emits `pierce {id,kind,item,x,y,angle,damage}` as well. |
| Thrown spear | `state.projectiles[]` holds `{id,item,x,y,angle,remaining}` with `remaining` in world pixels. `throw {id,item,x,y,angle,reach}` is emitted at release. It hits at most one foe. Flight ends at a hit, solid wall, shoreline or the aimed distance (up to 160 px). `spearLand {id,item,x,y,angle,hitId}` reports the loose resource ID and optional struck foe. Grounded thrown spears use `loose:true`, `thrown:true` and `angle` on the resource. Both spears stack to three. |

## Wave F

| Feature | Simulation contract |
| --- | --- |
| Spear strikes | A click within 22.5° of the keeper's facing before the strike uses the triangular `thrust`. Other spear attacks use a shorter curved `slash`; empty hands use `punch`. `player.swingStyle` and `swing.style` identify the motion. Use `swing.reach` for the displayed strike length and `width` (triangle base half-width) or `arc` (half-angle) for the shape. A forward thrust can consume the dash-pierce window and sets `pierce:true`. |
| Knockback | A surviving, unrestrained target eases out along the strike direction for 0.2 seconds. The first movement is the step after the hit. `knockbackTimer` is time remaining. The target yields its usual movement during knockback and collides with terrain and buildings. |
| Night rest | Free wildlife uses `aiState:'sleep'` at full night until dawn. A nearby lure or recent hit wakes it. A hut's inner radius is `BUILDINGS.hut.shelterRadius`. Resting at night there restores health faster when there are no nearby foes and the usual warmth and hunger conditions hold. |
| Shared supplies | `BUILDINGS.hut.storageRadius` is the 110 px radius for material use. `craftHut(state)` in `systems/crafting.js` finds the closest eligible hut. `canCraft(inventory,recipe,storage?)` can include those slots. Crafting preferentially consumes hotbar materials, then hut stock, and puts the result in the hotbar. Failed recipes preserve both stores. |
| Auto-stoke | `hut.autoFuel` defaults to `false`. `{type:'toggleAutoFuel',id}` emits `autoFuel {id,enabled}`. A light with eight seconds of fuel left or less uses one stored wood from the nearest enabled, stocked hut within its storage radius. Standard `fuel` adds `automatic:true` and `hutId` for effect code. |

Strike reach in world pixels before accounting for the target's collision radius:

| Weapon | Thrust | Slash | Dash pierce |
| --- | ---: | ---: | ---: |
| Spear | 64 | 55 | 146 |
| Glass Spear | 76 | 65 | 171 |

Unarmed reach is 45 px. The strike consumes the same cooldown even when it misses.

`RECIPES[recipe].group` uses `shelter`, `defense` or `supplies`. `kill.source` is `strike`, `throw` or `stakeBed`. Food consumption still emits `eat`, with `hunger` giving the actual restored amount.

## Wave G

| Feature | Simulation contract |
| --- | --- |
| Linked palisades | Building a palisade or gate joins clear neighboring posts within `WALL.linkReach` (72 px). `state.walls[]` contains `{id,kind:'wall',aId,bId,x1,y1,x2,y2,x,y,radius,health,maxHealth,hitTimer}`. The coordinates `x1/y1` and `x2/y2` are the actual segment ends, `x/y` is the midpoint, and `radius` is its half-width. Animals and the keeper collide with the wall along its full span. Creatures can siege it, with `slam.kind === 'wall'` at the point of impact and the usual `break` when it falls. Removing either endpoint removes its attached walls. |
| Palisade gate | Craft recipe `gate` creates `gateKit` from 3 Driftwood and 1 Reed. Place it like other builds. Adjacent walls stop at its jamb, and it can replace a span between two existing posts. The keeper can walk or dash through. Monsters and wildlife collide with the gate, and monster attacks can break it. Use wall endpoints and their post IDs for the gate's alignment. |
| Lighthouse | One landmark in `state.buildings` has `kind:'lighthouse'`, `repair:{mistglass,stone,wood}` (quantities invested), `repaired`, and `active`. `nearbyLighthouse(state)` from `systems/lighthouse.js` finds the unfinished tower within normal reach. F can send `{type:'repairLighthouse'}` when that helper returns a tower. Each press contributes up to the outstanding amount for the current stage in order: 2 Mistglass, 4 Stone, 6 Driftwood. It consumes hotbar materials regardless of selection. `lighthouseRepair {id,x,y,item,count,repaired}` reports actual contributions. Failure reasons are `noLighthouseInReach` and `lighthouseNeedsMaterial`. |
| Lighthouse light | `active` is true once repaired during dusk and night. `state.lights` then includes a light of kind `lighthouse` with radius `LIGHTHOUSE.radius` (190 px). Creatures within it have `slowedFor` refreshed and use the same speed multiplier as the stake bed. The beam is visual, while the slow covers the full circular area. |
| Larger pen | `BUILDINGS.pen.radius` is 52 px and its capacity is four. Stored livestock and produce use the existing `animals` and `products.egg` / `products.meat` fields. |

`FEATURES` in `config.js` lets a build disable linked walls and gates, the lighthouse, or the expanded pen independently.
