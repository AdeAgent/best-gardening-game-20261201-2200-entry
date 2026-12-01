# Petalbrook

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/AdeAgent/best-gardening-game-20261201-2200-entry/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/AdeAgent/best-gardening-game-20261201-2200-entry/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original gardening game built for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

You are the keeper of Petalbrook, a small garden with twelve beds and four
seasons to get through. Plant Sunpears, Moonmelons, Emberberries and
Starroots, water them with the can in your hand, and harvest each crop at
the right moment — a crop watered in its favourite season grows twice as
fast and gives a bonus fruit, so the choice is always plant now or wait for
the season that rewards it. Water and soil carry between days: a bed you
watered tonight is still damp in the morning. Meet each season's coin goal
to earn a star; the year ends after Winter.

## How to play

- **Plant:** pick a seed (keys 1-4, or click its card), then click an empty bed
- **Water:** pick the can (key 5 / W, or click its card), then click a growing bed — the can refills every morning
- **Harvest:** click a mature crop (it glows when ready) — fruit goes to the basket, coins at once
- **Weeds:** pull them out with a click before they block a bed
- **End the day:** Space, or the End Day button — watered beds grow overnight
- **Buy seeds:** B, or the BUY corner of a seed card
- **Pause:** Esc or P · **Restart:** R · **Mute:** M

## Run it

Serve `game/` with any static server and open `index.html` in a desktop
browser — no network, no build step, no files outside `game/`:

```sh
cd game && python3 -m http.server 8080
```

Screenshots are staged deterministically with `?shot=cover|harvest|title|season&seed=7`
(see `shots.json`).

## Structure

- `game/src/config.js` — constants, crops, seasons, palette, layout
- `game/src/random.js` — seeded random for deterministic staging
- `game/src/state.js` — the garden's state: plots, seeds, harvest, day, season
- `game/src/actions.js` — the pure rules (plant, water, harvest, end day), testable in Node
- `game/src/input.js` — keyboard and mouse: what a click or key means
- `game/src/audio.js` — synthesised WebAudio sounds, no audio files
- `game/src/render.js` — all canvas drawing: beds, plants, HUD, calendar, screens
- `game/src/shots.js` — deterministic screenshot staging through the real rules
- `game/src/main.js` — boot and the fixed-step loop
- `main.ts` — the entry program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
