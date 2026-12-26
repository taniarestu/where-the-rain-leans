# WHERE THE RAIN LEANS

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/taniarestu/where-the-rain-leans/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/taniarestu/where-the-rain-leans/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

Cross one monsoon valley on **foot, raft, tram and kite**: open **6 sluices**
in any order before the blue flood line reaches **Morning Market Town**.

A complete open-world game in plain canvas 2D — oblique 2.5D renderer written
from scratch, no library, no network requests, keyboard + mouse. One continuous
3400×2500 valley: Sail Mountain smoking in the north, Seven Falls, the Thousand
Mirror Terraces, Bamboo Hollow, the market town, the Gorge Tram Bridge, Wind
Tower, geometric Salt Pans and the Mangrove Delta — 9 named landmarks, a full
parchment map with a click-to-plan gold route, and a minimap that always shows
the flood line and your route.

## The twist

Monsoon wind turns to a new compass point **every 90 seconds**, and the rain
visibly leans with it. Raft sails and kite glide lanes speed up downwind, so
the fastest way across changes while you play. The route planner re-estimates
foot vs raft vs tram vs kite for the wind and river right now.

## How to play

Open `game/index.html` in a desktop browser (or serve the `game/` folder with
any static file server). Sound starts after your first key press or click.

- **WASD / arrows** — move (steer the kite and raft too; mouse also steers the kite)
- **Shift** — sprint (stamina bar; spent stamina slows you down)
- **Space** — little hop
- **E** — use: turn a sluice wheel, board/leave the raft, board/step off the
  tram at its two stations, launch a kite glide from three high points, talk
  to Sari the stall-keeper and Old Bimo the ferryman
- **M** or click the minimap — parchment map; click a destination to plan a route
- **Mouse wheel** — zoom · **P / Esc** — pause · **R** — restart
- **MUTE button** (top right) or key **0** — silence the gamelan, rain and wind

Every sluice you open is a checkpoint and buys the town 45 seconds. If the
flood arrives first you get a flood report — what flooded, the nearest closed
sluice, and a suggested route — then retry from your checkpoint. Open all six
for the finale panel: landmarks visited, sluices, ways crossed, time, rating.

Progress saves in `localStorage`. Deterministic screenshot staging lives at
`?shot=cover`, `?shot=map`, `?shot=sluice`, `?shot=finale` (real renders of
the game), and `?test=1` runs a logic self-test of all four ways to cross.

## Source layout

Each file in `game/src/` has one job, named for what it does:
`monsoon-valley-world.js` (authored valley data), `oblique-terrace-renderer.js`
(2.5D canvas engine), `valley-depth-and-life.js` (layered horizon, patchwork
fields, lanterns, boats, birds), `wind-and-leaning-rain.js`, `four-ways-to-cross.js`,
`sluices-and-flood.js`, `route-planner-map.js`, `npc-requests.js`,
`hud-compass-minimap.js`, `gamelan-rain-audio.js` (synthesized WebAudio),
`shot-mode-screenshots.js`, `main.js` (bootstrap, input, loop, save).

`main.ts` at the repository root hands the game in: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json`.

MIT licensed — see `LICENSE`.
