# makefun-best-space-exploration-game-20261204-1200

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/menonpizzino538-cloud/makefun-best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/menonpizzino538-cloud/makefun-best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Starlight Survey** — a complete, original space exploration game that plays offline in a desktop browser. Pilot the survey ship **SS Wayfinder** across the Sol Prime system, survey all six planets, manage fuel and hull, and bring the data home.

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in desktop Chrome. `game/index.html` plays offline: no build step, no libraries, no network requests (ES modules need HTTP, so `file://` will not load them).

---

Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards

## About the game

Six planets orbit the star Sol Prime: desert Aurelia, ice Brume, volcanic Cinder, ocean Halcyon, gas giant Kestrel and jungle Vireo. Each hides a discovery worth data and credits. Between them drift an asteroid belt, glowing fuel cells and Haven Station.

You win by surveying all six planets. You lose if your hull is destroyed or you run out of fuel adrift. Docking slowly at Haven Station repairs the hull; skimming the star scoops fuel.

### Controls

| Key / mouse | What it does |
| --- | --- |
| **WASD / arrows** | thrust |
| **Shift** | boost (burns extra fuel) |
| **E** (hold) or **mouse button** | survey a nearby planet — fly slower than 70 speed |
| **Click** | set an autopilot waypoint (click a planet to fly to it) |
| **Space** | brake |
| **P** | pause · **M** — mute · **R** — restart · **Enter** — start |

The HUD shows fuel, hull, data, credits, planets surveyed and mission time, plus a star map and the ship's log of everything found. The best score is kept in `localStorage`.

## The rules, as they are in the code

- Fixed-step simulation (1/60 s) with a seeded world (`seed 20261204`): the same inputs always produce the same run.
- Scanning takes ~3 s of holding E near a slow-moving planet and pays that planet's fixed data + credits.
- Asteroid hits cost 8 hull with 1.5 s of invulnerability; the belt sits between Cinder's and Halcyon's orbits.
- Fuel burns on thrust, refills by scooping near the star (+12/s) or by collecting fuel cells (+30).
- Score at victory = credits + hull + time bonus against a 360 s par.

## Layout

```
main.ts                  hand-in program: copies game/ + screenshots/ to the
                         output dir and writes dossier.json with buildDossier
                         from vendor/makefun-game.ts (Node 22+, stdlib only)
vendor/makefun-game.ts   the kit's dossier library, copied unchanged (do not edit)
serve.ts                 static server for local play (http://localhost:8080)
game/index.html          the page: canvas, title / pause / end panels, all styles
game/src/config.js       every planet, colour and tuning number
game/src/world.js        the run: orbits, thrust, collisions, scanning, win/lose
game/src/render.js       all art: starfield, planets, ship, HUD, minimap, log
game/src/sound.js        WebAudio bleeps (no audio files)
game/src/input.js        keyboard + mouse, as plain data for the simulation
game/src/shots.js        deterministic staging (?shot=title|flight|survey|victory)
                         and the scripted full-mission used by the smoke test
game/src/main.js         browser wiring: fixed-step loop, screens, panels
screenshots/             3–4 real renders of the game's own code (see NOTES.md)
```

## Handing it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` checks that `game/index.html` exists, that `screenshots/` holds 3–4 images each under 256 KiB, and that no shipped game file references a remote URL; then it copies `game/` and `screenshots/` into the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts` (the kit's copy, unchanged). Running it twice over the same inputs produces identical bytes.

## Screenshots

Four staged shots, each a real render of the game's own code in headless Chrome: title screen, mid-flight with autopilot, a survey in progress (scan ring + log), and the victory panel. Staging runs the real simulation with scripted inputs via `?shot=...` — see `game/src/shots.js` and `NOTES.md` for the current status.

## License

MIT — see [LICENSE](LICENSE).
