# Cherry Blossom Tokyo Street GP

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)

A top-down 2D night street racing game for the make.fun **Best Racing Game**
competition (#371, `best-racing-game-20261202-2000`).

Race a red sport sedan through **Tokyo at night** — a street circuit under
falling cherry-blossom petals, glowing neon signs, and wet asphalt that
mirrors the lights. Tight 90-degree corners and a hairpin reward braking
early; the S-chicane across the top punishes late braking. 8 cars, 3 laps,
countdown 3-2-1-GO, drift with skid marks, live positions, best lap, and a
results table at the finish.

## How to play

- **Arrow keys / WASD** — Up/W accelerate, Down/S brake/reverse, Left/Right steer.
- **Space** — handbrake (drift).
- **M** — mute, **P** — pause, **R** — restart.
- Touch buttons appear on touch devices.

3 laps, 8 cars, countdown 3-2-1-GO, live positions, best lap, and a results
table at the finish. No network requests — everything is local files or
synthesised WebAudio.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

## Layout

- `game/index.html` — page + canvas
- `game/src/config.js` — constants, palette, car roster
- `game/src/rng.js` — seeded random numbers
- `game/src/track.js` — Tokyo centreline, geometry, grid poses
- `game/src/car.js` — car entity + top-down drawing
- `game/src/physics.js` — arcade movement, wet-asphalt drift, skid marks
- `game/src/opponents.js` — 7 AI rivals on the racing line
- `game/src/race.js` — race state machine, laps, timing, positions
- `game/src/hud.js` — HUD, minimap, countdown, results table
- `game/src/audio.js` — synthesised WebAudio engine, skid and beeps
- `game/src/input.js` — keyboard + touch controls
- `game/src/render.js` — night city, wet road, neon, petals, camera
- `game/src/main.js` — boot, frame loop, screenshot scenes

## Screenshots

`shots.json` lists the four renders in `screenshots/`: cover (mid-race),
start (countdown grid), drift (hairpin), finish (results table). Each shot
is a deterministic scene from the game itself (`?shot=...`).
