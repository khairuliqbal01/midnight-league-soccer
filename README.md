# midnight-league-soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/khairuliqbal01/midnight-league-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/khairuliqbal01/midnight-league-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Midnight League** — a 5v5 night soccer game under floodlights. You lead the yellow Midnight side against a teal AI team that presses in pairs, cuts passing lanes, and shoots when the angle opens. A three-minute match plays to a 90:00 clock with half time, a live scoreboard, stamina that punishes endless sprinting, short passes, through balls into space, charged shots that rise and bend, diving keepers, post bounces, a crowd that erupts at every goal, and a full-time screen with shots, saves, tackles and possession.

- Complete match: marked pitch with penalty boxes and spots, two goals, two readable kits, ball with a motion trail and a separate shadow when it lifts
- Depth over ball-chasing: build through passes, split the press with a through ball, manage stamina, and place charged shots past a keeper who reads the flight and dives
- Coordinated AI: nearest defender presses, the second covers the lane, teammates open space and call for the ball
- Feel: passes travel with weight, shots curve, the crowd jumps and confetti falls on goals, and every whistle, kick, post clang and save is procedural WebAudio
- Penalty practice mode: five rounds against the keeper, aim with mouse or keys
- No assets, no network requests, no build step — plain canvas and ES modules

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Play with keyboard and mouse: WASD or arrows move, Shift sprints (stamina), X passes short, C plays a through ball, hold Space to charge a shot and release to strike, Q switches player, Z tackles, P pauses, and the mouse aims passes and shots. Enter starts a match, T opens penalty practice.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`. Screenshots are real browser renders staged deterministically with `?shot=cover|goal|through|fulltime` (see `shots.json`).

## Source layout

- `game/src/config.js` — pitch geometry, palette, formations, match tuning
- `game/src/world.js` — players, ball physics, clock, goals, stamina, statistics
- `game/src/ai.js` — formation shape, pressing, passing choices, keeper dives
- `game/src/render.js` — night pitch, kits, crowd, scoreboard, banners, result screens
- `game/src/input.js` — keyboard, mouse aim, switching, menu buttons
- `game/src/audio.js` — procedural whistle, kicks, post, saves and crowd
- `game/src/shots.js` — deterministic screenshot stages
- `game/src/main.js` — game loop, player actions, state changes

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
