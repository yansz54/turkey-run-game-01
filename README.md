# Gobble Run — The Great Thanksgiving Escape

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/yansz54/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/yansz54/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Pip the turkey is on the menu tonight. She disagrees. Run her out of the
farmyard, through the barn, and across the kitchen — past the farmer, the
dog, the falling hay bales, the glowing oven and the carving knife — and
burst through the window to the forest. A complete, original 2D canvas
escape game that plays offline in a desktop browser, keyboard and mouse.

## How to play

- **← → / A D** — run (steer your speed)
- **SPACE / ↑ / CLICK** — jump (hold for higher)
- **SHIFT** — dash (uses stamina)
- **↓ / H** near a haystack, bush or cupboard — hide from the farmer
- **P** pause, **M** mute, **R** restart

Three stages of rising danger — Farmyard, Barn, Kitchen — with a farmer
who patrols, gets suspicious, chases, searches and corners; corn to collect
(combo up to x5), golden feathers for a rare extra life, and a best score
that persists between runs. 3 lives. Get caught and it's dinner. Escape
and Pip lives to gobble another day.

## The game

- `game/index.html` + `game/src/` — the whole game, vanilla canvas JS,
  no libraries, no network requests, all art drawn in code, all sound
  synthesized with WebAudio.
- `game/src/config.js` — tuning, palette, stage definitions
- `game/src/input.js` — keyboard + mouse
- `game/src/audio.js` — synthesized sound effects
- `game/src/turkey.js` — Pip: running, jumping, hiding, dashing, lives
- `game/src/farmer.js` — the farmer's AI: patrol, suspicious, chase, search
- `game/src/world.js` — stages, obstacles, items, spawning, collisions
- `game/src/render.js` — every pixel: turkey, farmer, farm, kitchen, HUD
- `game/src/main.js` — boot, game loop, states, scoring
- `screenshots/` — real renders of the game in a browser (cover first)

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080 in desktop Chrome
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored make.fun library. It runs twice and writes the same bytes.
