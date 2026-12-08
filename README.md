# midnight-league-soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/khairuliqbal01/midnight-league-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/khairuliqbal01/midnight-league-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Midnight League** — a 5v5 night soccer league under floodlights. You coach the yellow Midnight side through an eight-round league against 8 AI clubs, each with its own patterned kit, formation, rated squad and way of playing: Teal Tide presses high, Crimson Counter breaks at pace, Violet Possession keeps the ball, Amber Longshots shoots from anywhere, Iron Wall defends deep behind a superb keeper, Neon Sprint dribbles at you, Skyline Wings stretches you wide and crosses early, and Tempest Tempo never lets the game breathe. Win the league across eight rounds — the other fixtures are simulated every round, the table updates live, and drawn matches go to a penalty shootout for a bonus point.

- **A real league**: 9 teams, 8 rounds, a live table (points, goal difference, shootout wins), simulated results for the matches you do not play, and a champion screen after round 8
- **48 named players** with pace/shot/pass/stamina ratings that change how they run, pass, shoot and tire — names and stamina bars float over every player, yellow-card chips included, and every club wears a distinct kit pattern (stripes, sash, split, hoops)
- **Full set pieces**: throw-ins, corners with contested headers, clearances, keeper claims and short-corner options, goal kicks, free kicks against a two-man wall (shoot or pass), and penalties for fouls in the box
- **Fouls and cards**: standing tackles and risky slide tackles, yellow cards, red cards for two yellows, and teams playing 4v5 after a sending-off
- **Tactics that matter**: 6 formations (Balanced 2-1-1, Attack 1-1-2, The Wall 3-1-0, Diamond 1-2-1, Wings 1-2-1 Wide, Counter 2-0-2), 3 mentalities plus a half-time team talk, a 3-man bench with up to 3 substitutions, 3 difficulties, and 3 weathers (clear, rain, fog) that change ball friction, sprint speed and keeper reactions
- **Depth on the ball**: short passes, through balls into space, third-man runs beyond the receiver, coordinated press traps that cut the dangerous lane, charged shots that rise and bend with a golden trail, chip shots over an advancing keeper, pass streaks, assists, a momentum meter, a crowd that waves as attacks build, and a live commentary ticker with 160 written lines reacting to goals, saves, cards, press traps and set pieces
- **Shootouts**: five rounds plus sudden death when a league match is drawn — aim with the mouse, charge with Space, and dive with A/D when the AI shoots
- **Full-time depth**: four big-stat tiles (possession, shots, on target, pass accuracy) over ten statistics (passes, corners, fouls, cards, tackles, saves included), scorers, assists, player of the match, the league table and the round's other results
- **Feel**: passes travel with weight, shots rise and curve, the net ripples, the scorer wheels to the corner flag under confetti while the crowd banner changes, and every whistle, kick, post clang, save and crowd swell is procedural WebAudio
- No assets, no network requests, no build step — plain canvas and ES modules, playable offline

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Play with keyboard and mouse: WASD or arrows move, Shift sprints (stamina), X or click passes short, C plays a through ball, hold Space to charge a shot and release to strike, E chips, Q switches player, Z tackles standing, V slide-tackles (foul risk), F cycles formation, T cycles mentality, B substitutes, P pauses, H shows help, M returns to the league menu, and the mouse aims passes, shots, corners and penalties. At set pieces, Space delivers the cross or shot and X plays it short. Enter starts the next league match; the menu also offers penalty practice.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`. Screenshots are real renders of the game staged deterministically with `?shot=cover|corner|goal|fulltime` (see `shots.json`).

## Source layout

- `game/src/config.js` — pitch geometry, palette, formations, difficulties, weathers, squads, match tuning
- `game/src/league.js` — the 8 AI clubs, fixtures, table, simulated results, shootout bonus points
- `game/src/world.js` — players, ball physics, clock, goals, set pieces, fouls and cards, third-man runs, crowd waves, shootouts, statistics
- `game/src/ai.js` — formation shape, press traps, passing choices, wing crosses, keeper dives
- `game/src/commentary.js` — the 160-line live commentary feed
- `game/src/render.js` — night pitch, kits, crowd, scoreboard, banners, league and result screens
- `game/src/input.js` — keyboard, mouse aim, switching, menu buttons
- `game/src/audio.js` — procedural whistle, kicks, post, saves, cards and crowd
- `game/src/shots.js` — deterministic screenshot stages
- `game/src/main.js` — game loop, player actions, state changes

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
