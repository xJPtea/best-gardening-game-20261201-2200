# BUILD_LOG — Sunpatch Garden

## 2 Dec 2026 ~06:10 WIB — build session (started after the 05:00 WIB open)
- Read the kit: competition.yaml, starter structure (index.html, main.ts,
  serve.ts, src modules, shots.json). Wrote PLAN.md first.
- Wrote the game from scratch in this session: `game/src/config.js`,
  `random.js`, `world.js`, `render.js`, `input.js`, `shots.js`, `main.js`,
  plus `game/index.html`. No code copied from any earlier make.fun entry.
- Wrote `main.ts` (own words), `serve.ts`, `README.md`, `.makefun/owner.json`.
- Design: 18 beds, 4 crops, 4 growth stages, water/moisture, energy,
  seasons + weather + calendar strip, seed tiers + watering-can upgrades +
  fertiliser, Grub King boss + minions on each season's last day, demo
  autopilot on the title screen, FINAL SCORE at the end of the year.

## 2 Dec 2026 ~06:10-06:20 WIB — test & fix (revisi 1)
- Served game/ on :8080, headless Chrome screenshots (?shot=start|play|
  boss|end&seed=1). Found: autopilot stuck (reach 70 < 88px walk target),
  end screen blank (season index 4 crash), viewport 1280x633 not 720.
- Fixed: reach 70→100, clamped season index in render, window 1280x807
  + crop PNG to 1280x720, HUD day moved to x=700, sun to left margin,
  boss spawn inside garden, no banner on the over screen.

## 2 Dec 2026 ~06:20-06:30 WIB — test & fix (revisi 2)
- Node simulation of the world (seed 1) showed the garden stays sparse:
  gardener too slow, autopilot deferred planting. Fixed: speed 300→460,
  plant first when >=4 beds empty, demo keeps 2 seeds of each type.
- Ripe crops were harvested instantly, never visible. Fixed: autopilot
  waits 2s after ripening before harvesting (player clicks stay instant).
- Staging picked from the sim: start 6s, play 19.5s (Spring day 8,
  3 ripe), boss 24s (Spring day 10, king + minions), end full year.

## 2 Dec 2026 ~06:30 WIB — verification
- 4 screenshots viewed: 1-start (title over live garden, HUD complete),
  2-play (ripe sunflower + tomatoes, gardener watering, seeds x2,
  harvest x4/x5/x3/x2), 3-boss (crowned Grub King, 30 HP bar, banner,
  2 ripe carrot beds), 4-end (FINAL SCORE 1276, 75 harvests, 3 kings).
  All 1280x720 JPEG, 100-116 KiB (cap 256 KiB).
- Live boot (no ?shot) verified: title panel + demo gardening.
- `main.ts` run twice → output byte-identical (deterministic).
- Full-year Node sim: score 1276, 75 harvests, 3 bosses beaten.
- `makefun check`: 4 passed, 1 failed (transcripts_present — parent
  bundles at submit), 15 skipped, 5 at-submission. Repo pushed
  (commit 3d59e82), public, About topics + homepage set via GitHub API.
- NOT submitted — parent bundles + submits.
