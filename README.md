# Sunset Harbor GP — Kart Racer

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/wahyunp26-source/best-kart-racer-game-20261222-1600-entry-v2/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/wahyunp26-source/best-kart-racer-game-20261222-1600-entry-v2/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

🏎️🌅 A pseudo-3D kart racer around a tropical harbor at golden hour.
**8 karts, 3 laps, 2 tracks** — cranes on the skyline, containers on the
verges, item boxes on the racing line, and a field that never lets the
leader relax.

## How to play

- **↑ / W** drive · **↓ / S** brake · **←→ / A D** steer
- **SHIFT / Z** drift through bends — hold it to charge a two-tier boost,
  release to fire it (blue, then pink for max)
- **SPACE / X** use your item · **R** restart · **←→** on the cover picks a track
- Off-road grass is slow; the racing line is everything.

## What's inside (real numbers)

- **2 tracks** — Sunset Harbor and Lighthouse Loop, each built from
  12 authored sections (straights, sweepers, hairpins, hills) expanded into
  200+ road segments with curves, elevation and fog.
- **8 racers** with names, colors and skill levels; AI steers its own line,
  brakes for hairpins, drifts, uses items, and rubber-bands gently so the
  pack stays honest.
- **5 comeback items** — turbo, homing shell, banana, star (boost + shield)
  and lightning bolt. Rolls are position-weighted: leaders get defense,
  last place gets the bolt. Nobody is ever out of the race.
- **Drift system** — two charge tiers, centrifugal push in bends, kart-kart
  bumps, spin-outs, shield rams.
- **Full race loop** — countdown, live position/lap/time/speed HUD, item
  slot, standings strip, progress bar, final-lap call, results table with
  finish times.
- **Pure stdlib** — one canvas, vector art only, no images, no libraries,
  no network. Deterministic seeded logic with **18 Node tests** proving
  physics, items, AI, laps and a full simulated race.

![cover](screenshots/cover.png)
![race](screenshots/race.png)
