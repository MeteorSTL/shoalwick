# SHOALWICK — Keep the Wick Lit. Outlast the Fog.

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/MeteorSTL/shoalwick/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/MeteorSTL/shoalwick/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

An original top-down survival game for the browser, entered in make.fun's
[Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200) bounty.

You are the last wick-keeper of a shoal island that the sea fog swallows every night.
By day you gather driftwood, stone, reeds, berries and fish. At dusk the fog wall rolls in, and
with the dark come the mistlings, quick and afraid of light, and the lurkers, slow and heavy,
which break walls. The firelight is your only safe ground, and it burns the same wood you need
for walls: each log goes either to tonight's fire or to tomorrow's palisade.

![cover](screenshots/1-cover.jpg)

## Play

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Open it in desktop Chrome or Edge. It loads nothing from the network: every script, drawing and
sound is in `game/`, and the art is drawn and the sound synthesised in code.

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| Left click (hold) | Gather, strike, or place the selected kit |
| Right click on the world | Throw the selected spear. Pick it up where it lands |
| Space | Dash. Strike with a spear during or just after the dash for a stronger hit |
| 1–7 / wheel | Choose an item |
| C | Craft and build drawer |
| E | Eat or apply the selected Kelp Poultice |
| F | Stoke the nearest fire with driftwood |
| T | Light a torch |
| Q | Place a crafted Lure at the cursor or on a trap |
| X / right-click a hotbar slot | Drop the entire stack |
| Esc | Pause |

Rain and darkness drain warmth. Stay near a lit fire or lantern to warm up. Cook or dry raw fish before it spoils.
Keeping hunger at 60 or higher and warmth at 55 or higher restores health over time. A hut speeds up recovery, and cooked food or a Kelp Poultice can restore health immediately.
The Wickeater leads every fifth night. The next cycle starts with fewer creatures that hit harder and take more damage to defeat.
Pick up Mistglass from fallen fog creatures to craft a Lantern Post or a longer-reaching Glass Spear.
Craft a Lure from raw fish and meat to draw Mistlings and wildlife toward traps. A Driftwood Hut has eight shared storage slots, and every Sea Chest built beside it adds four more.

## Layout

- `game/src/simulation.js` runs the rules one fixed step at a time: `world/`, `entities/` and
  `systems/` (survival, inventory, crafting, building, combat). They never touch the page.
- `game/src/render/` draws the world, creatures, light and fog, particles and the HUD.
- `game/src/main.js`, `input.js`, `controls.js` and `ui/` run the loop, the input and the screens.
- `game/src/shots.js` holds the screenshot scenes (`?shot=cover|day|craft|storm`), which play the
  real rules forward from a seed; `tools/take-screenshots.ps1` renders them into `screenshots/`.
- `main.ts` hands the entry in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT, see [LICENSE](LICENSE).
