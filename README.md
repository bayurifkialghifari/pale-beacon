# Pale Beacon

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/bayurifkialghifari/pale-beacon/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/bayurifkialghifari/pale-beacon/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A deep-field survey game: fly the cutter *Meridian* through the Kestrel Deep, chart its worlds, land a rover for cores, and wake the far lighthouse with three archive keys.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or hand it in the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `vendor/makefun-game.ts`.

## Play

- **W / S** thrust and retro, **A / D** turn. The ship drifts, so a burn is a decision.
- **Space** scans a site inside its ring; the scan takes a moment and pays fuel, samples or an archive key.
- **E** lands on a world with a surface: drive the rover with **A / D**, take a core with **Space**, return with **Q**.
- **F** engages the autopilot on the site you clicked; **R** trades five samples at Port Meridian, or burns an archive key for an emergency reserve.
- Three archive keys wake the Pale Beacon. The chart has more keys than the cradle needs: the route is yours.

## Design

The game is plain static files under `game/`, no build step and no network request. The source is split by job: `world.js` is the simulation, `render.js` paints space, `surface.js` runs the rover survey, `hud.js` writes the log and gauges, `input.js` reads keyboard and mouse, `shots.js` stages the three screenshots, and `main.js` owns the loop. The sector is seeded, so a given seed always draws the same stars, worlds and surface.

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
