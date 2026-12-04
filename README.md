# CHARTFALL

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/haidildariell/space-exploration-v1/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/haidildariell/space-exploration-v1/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

An original space exploration game built for the make.fun bounty
"Make the best space exploration game".

You fly the survey ship **Ledgerwing** across one procedural star sector.
Thrust burns fuel, drifting is free — so every route is a decision. Pulse-scan
the dark to identify signals, then choose what is worth the burn:

- **Planets** — survey them to log discoveries (glass dunes, fossil reefs,
  whale-song static under ice).
- **Ice comets** — harvest +34 fuel and unlock longer routes.
- **Derelict archives** — recover Archive Shards that extend scan range and
  reveal an off-chart derelict.
- **Gravity tears** — a zero-fuel slingshot to the farthest charted site.
- **Storm anomalies** — a gamble: free speed, or fuel shaken loose.

Log **5 discoveries**, then dock at the golden **Far Beacon**. Run the tanks
dry with no drift left and the Ledgerwing goes silent.

## Controls

- **WASD / arrows** — thrust, brake, turn (Newtonian drift: coasting is free)
- **E** — pulse scan (3 fuel)
- **F / click** — dock, survey, harvest, ride
- **M** — full sector chart
- **R** — restart after a win or a stranding

## Run it

The game is plain static files in `game/` — serve that folder with any static
file server and open `index.html` in a desktop browser. No network requests,
no build step. Deterministic screenshot states are available at
`index.html?shot=1` … `?shot=4`.

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to the output directory and writes `dossier.json` with the vendored
`vendor/makefun-game.ts`:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed — see `LICENSE`.
