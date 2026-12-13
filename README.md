# MIRRORMAZE — 1 keyboard, 2 mirrored runners, 2 keys, 2 gates, 12 mazes

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/c/best-maze-game-20261212-1200?utm_source=badge&utm_medium=readme)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/msgoone/mirrormaze/rank.svg)](https://make.fun/c/best-maze-game-20261212-1200/leaderboard?utm_source=badge&utm_medium=readme)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/msgoone/mirrormaze/reward.svg)](https://make.fun/c/best-maze-game-20261212-1200/leaderboard?utm_source=badge&utm_medium=readme)

One keyboard drives two runners at once. Cyan follows your input; pink
mirrors it left-right across the golden seam. The maze itself is perfectly
symmetric — until colour doors, placed at deliberately non-mirrored spots,
block one twin and not the other. The twins desync, the SYNC meter drops,
and you must re-align them (or find a mirror pad) before both can lock
into their gates.

## How to play

- **WASD / arrows** — move BOTH runners; pink flips left and right
- **Click a cell** — joint-state pathfinding walks cyan there, pink mirrors
- **Keys** — each twin needs its own colour key to unlock its gate
- **Colour doors** — barred cells only that colour cannot enter; they desync you
- **Mirror pads** — step on one to snap your twin back to perfect mirror
- **P** pause · **R** restart · **M** mute · **Enter** next maze

## What is counted, every frame

Time to 0.01s, steps against solver par, mirror SYNC %, keys 0–2, gates
0–2, each twin's exact steps-to-gate, explored %, best time, and a minimap
that fills as both twins explore. The living system is the sync itself:
every move recomputes how far the twins are from perfect mirror alignment,
with desync and re-sync called out the moment they happen.

## Depth

- 12 campaign mazes with rising colour-door counts, plus daily-seed and
  custom-seed modes (`?daily=1`, `?seed=123`)
- Every maze is proven beatable before it is shown: an A* search over the
  joint state (both runners, both keys, both locks) finds the par solution
- Braided symmetric mazes: a wrong turn costs steps, not the run
- Win ranks S/A/B/C by steps versus par, best times saved per maze
- Procedural WebAudio: twin step blips, key chimes, desync alarm, win arp
- Screenshot presets: `?shot=hero|desync|map|win`, fuzz check `?fuzz=50`

Static files, no build step, no network. Open `game/index.html` in a
desktop browser, or serve the folder with any static HTTP server.
