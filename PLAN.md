# PLAN — Sunpatch Garden (best-gardening-game-20261201-2200)

## Entry type
Original 2D gardening game, plain Canvas + ES modules, static files under
`game/`, no network requests, no build step. Played with keyboard and mouse.
Node 22 program at `main.ts` hands the game, its screenshots and a
`dossier.json` to the judge.

## The game
You are Mira, gardener of Sunpatch Garden. One year = 4 seasons (Spring,
Summer, Autumn, Winter), 10 days each. Each day lasts 2.5 seconds of play.

- 18 beds (6 x 3). Plant 4 seed types (Tomato, Carrot, Pumpkin, Sunflower),
  each with its own cost, grow time and sale value. Crops show 4 growth
  stages: seed, sprout, bush, ripe.
- Water matters: a planted crop only grows while its soil is moist. Rainy
  days water every bed for free.
- Energy: every action (plant, water, harvest, spray) costs 1 energy; energy
  refills at dawn. Running out of energy means resting until tomorrow.
- Progression 1 — seasons + weather: a season calendar strip shows all 4
  seasons and the current day; growth speed and the sky change per season,
  and each day rolls Sunny / Cloudy / Rainy weather.
- Progression 2 — seeds, tools and upgrades: coins earned from harvests buy
  seeds, fertiliser (doubles one bed's growth) and watering-can upgrades
  (Lv1 waters 1 bed, Lv2 a whole row, Lv3 the whole garden).
- Boss — the Grub King: on the last day of every season a giant grub and
  its minions crawl in to eat the crops. Spray them to drive them off; beat
  the King for a +50 coin bonus. Its HP bar sits over the garden.
- Score = total coins ever earned. The year ends after Winter day 10 with a
  big FINAL SCORE screen (coins, crops harvested, bosses beaten).

## Judging rule
An AI judge compares games pairwise from their screenshots and a source
outline; the 50 best share $100 (1st $20). So every screenshot must read at
a glance: beds with crops at several stages, a watering can in the
gardener's hand, seed + harvest inventory, the season calendar, and a HUD
with coins, day/season and energy.

## Screenshots (real renders, 1280x720, via `?shot=` + headless Chrome)
1. `1-start.jpg` — title over a live garden, full HUD.
2. `2-play.jpg` — mid-Summer play: crops at several stages, Mira watering,
   inventory full.
3. `3-boss.jpg` — Grub King fight on the last day of Spring, HP bar +
   season calendar.
4. `4-end.jpg` — end of the year, FINAL SCORE big.

## Key files
- `game/index.html` — canvas page, loads `src/main.js`.
- `game/src/config.js` — tuning numbers, palette, crop table.
- `game/src/random.js` — seeded RNG (mulberry32).
- `game/src/world.js` — rules only: beds, growth, water, seasons, weather,
  energy, pests, boss, coins, score. No drawing, no browser.
- `game/src/render.js` — drawing only.
- `game/src/input.js` — keyboard + mouse.
- `game/src/shots.js` — staged scenes for the screenshots: plays the real
  rules forward with an autopilot from a fixed seed.
- `game/src/main.js` — boot, fixed-step loop, demo autopilot on the title
  screen, `window.__shotReady` for screenshots.
- `main.ts` — copies `game/` + `screenshots/` to `$MAKEFUN_OUTPUT_DIR`
  and writes `dossier.json` with the vendored library. Writes nowhere else.
- `serve.ts` — tiny static server for local play-testing.

## Risks
- Screenshots must show gameplay, not a menu: the title shot keeps the
  live garden behind the panel, and the other three are pure gameplay.
- `main.ts` must write only to `$MAKEFUN_OUTPUT_DIR` (the grading sandbox
  mounts the repo read-only).
- Each screenshot must stay under 256 KiB: export as JPEG quality ~82.
- Deadline 3 Dec 2026 05:00 WIB; build + check + fix must finish well
  before it.
