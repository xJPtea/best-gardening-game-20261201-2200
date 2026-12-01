# Sunpatch Garden — Mira's Four Seasons

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/xJPtea/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/xJPtea/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original gardening game for the [Make the best gardening game](https://make.fun/c/best-gardening-game-20261201-2200) bounty on make.fun.

You are Mira, gardener of Sunpatch Garden. One year lasts four seasons —
Spring, Summer, Autumn, Winter — ten days each. Plant tomatoes, carrots,
pumpkins and sunflowers in 18 beds, keep the soil moist (rainy days water
everything for free), and sell ripe crops for coins. Every action costs
energy, refilled at dawn. Coins buy more seeds, fertiliser that doubles a
bed's growth, and watering-can upgrades: the Tin Can waters one bed, the
Brass Can a whole row, the Golden Can the whole garden. On the last day of
every season the Grub King crawls in with his minions to eat the crop —
spray them off and beat the King for a +50 coin bonus. The year ends after
Winter day 10 with a big FINAL SCORE.

The game plays itself in demo mode the moment the page opens — move the
mouse or press a key to take over. Keyboard (arrows / WASD to walk, Space
to water, E to harvest, B to upgrade the can, F to fertilise, 1-4 to pick a
seed) and mouse both work. No network requests, no build step: static
files only.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Files

- `game/index.html` — the playable game; opens in desktop Chrome.
- `game/src/` — the game: `config.js` (tuning), `world.js` (rules),
  `render.js` (drawing), `input.js`, `shots.js` (screenshot scenes),
  `main.js` (boot and loop), `random.js` (seeded RNG).
- `screenshots/` — 4 real renders of the game: title, mid-summer play,
  Grub King fight, end of the year.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to
  `$MAKEFUN_OUTPUT_DIR` and writes `dossier.json`.
- `PLAN.md` — the technical plan. `BUILD_LOG.md` — how it was built and
  tested.

## Screenshots

The four shots are staged from the real rules with a fixed seed
(`shots.json` lists the `?shot=` query for each), rendered in headless
Chrome at 1280x720:

1. `1-start.jpg` — title over a live garden, full HUD.
2. `2-play.jpg` — mid-game play: crops at several stages, Mira watering,
   seed and harvest inventory.
3. `3-boss.jpg` — the Grub King fight on the last day of Spring, HP bar
   and season calendar.
4. `4-end.jpg` — end of the year, FINAL SCORE.
