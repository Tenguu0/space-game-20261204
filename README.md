# STARLIGHT CHART — Survey of the Ember Reach

[![make.fun competition](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![make.fun rank](https://make.fun/badge/Tenguu0/space-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![make.fun reward](https://make.fun/badge/Tenguu0/space-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

[View the bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200) · [Leaderboard](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard)

A complete, original space exploration game for the make.fun bounty
**best-space-exploration-game-20261204-1200** ($175, top 50 paid).

Pilot the survey skiff **KESTREL** across the Ember Reach. Chart all 9 worlds
before the 6:00 sol window closes — fuel burns when you thrust, so every route
is a decision. Scan to appraise worlds and find what hides: a derelict with
salvageable fuel, an ancient beacon that lights the whole map, an ion storm to
route around. Dock at stations to refuel. The far worlds pay the most.

## How to play

| Key | Action |
|---|---|
| W / ↑ | Thrust (burns He-3 fuel, ship keeps drifting) |
| A D / ← → | Steer |
| S / ↓ | Brake |
| SPACE | Scan — appraises nearby worlds, reveals hidden anomalies |
| E (hold) | Survey — hold near a planet to chart it |
| Click | Set a waypoint / target a world (the ship steers there) |
| R | Fly again after the run ends |

Win by charting all 9 worlds (230 data). Lose by running out of fuel adrift
or by the sol ending. Score = data × 10 + discoveries × 50 + fuel and time
bonuses + 500 for a full chart.

## What the screenshots show

1. **Title** — the sector, the skiff, and the whole game in one frame.
2. **Survey** — thrust flame and drift past Thessa, scan ring out, discovery log filling.
3. **Discovery** — the Ancient Beacon found: banner, lit map, log entries.
4. **Complete** — SECTOR CHARTED with the full score breakdown (9/9, 230/230, 3/3).

## Structure (one clear job per file)

- `game/src/config.js` — tuning numbers + the three visual themes
- `game/src/random.js` — seeded RNG (mulberry32); every sector is reproducible
- `game/src/starmap.js` — sector generation: 9 planets, 2 stations, 3 anomalies
- `game/src/ship.js` — KESTREL physics: thrust, drift, braking, fuel
- `game/src/scan.js` — scan, survey, discoveries, discovery log
- `game/src/render.js` — all canvas drawing: planets, ship, HUD, minimap, log
- `game/src/audio.js` — synthesized WebAudio bleeps, no audio files
- `game/src/input.js` — keyboard + mouse
- `game/src/main.js` — state machine, fixed-step loop, camera, scoring
- `game/src/shots.js` — deterministic staged states for the screenshots

No libraries, no network requests, no assets — everything is drawn in canvas
and synthesized in code. Three themes were graded side by side (ember /
verdant / abyssal); **ember** shipped: warmest contrast, most visible thrust,
least generic next to typical blue space games. See `GRADING.md`.

## Run it

```sh
node serve.ts          # http://localhost:8080
```

Hand-in check (writes `out/` with `game/`, `screenshots/`, `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game's own code, staged with
`?shot=title|survey|discovery|complete&theme=ember&seed=1` (see `shots.json`).
