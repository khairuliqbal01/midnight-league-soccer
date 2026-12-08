// Match world: players with ratings, ball physics, the clock, goals with
// assists, set pieces (throw-ins, corners, goal kicks, free kicks and
// penalties), fouls and cards, substitutions, a penalty shootout for drawn
// league matches, stamina, momentum hooks and match statistics.
import {
  BALL, BOX, DIFFICULTIES, GOAL, MATCH, MIDNIGHT_SQUAD, PALETTE, PASS, PITCH, PLAYER, SHOT, WEATHERS,
  clamp, dist, formationSpots, goalCenterY, inOwnBox, paceFactor, passFactor, pitchPoint, shotFactor, staminaFactor,
} from "./config.js";
import { MIDNIGHT_TEAM, nextOpponent, weatherForRound } from "./league.js";

export function createPlayer(team, index, spot, entry, saveSkill) {
  const home = pitchPoint(spot.x, spot.y);
  return {
    id: `${team}-${index}`,
    team,
    index,
    role: spot.role,
    name: entry.name,
    rating: { pace: entry.pace, shot: entry.shot, pass: entry.pass, stam: entry.stam },
    saveSkill: saveSkill || 0.62,
    x: home.x, y: home.y, homeX: home.x, homeY: home.y,
    vx: 0, vy: 0, facing: team === "home" ? 0 : Math.PI,
    stamina: 100, sprinting: false, hasBall: false,
    diveT: 0, diveDir: 0, kickT: 0, tackleCooldown: 0, runPhase: Math.random() * 6.28,
    skin: PALETTE.skin[index % PALETTE.skin.length],
    goals: 0, assists: 0, saves: 0, tacklesWon: 0, passesMade: 0,
    yellow: 0, sentOff: false, onBench: false, usedSub: false,
    thinkT: 0, holdT: 0, spTarget: null, jumpT: 0,
  };
}
export function createBall() {
  const c = pitchPoint(0.5, 0.5);
  return {
    x: c.x, y: c.y, vx: 0, vy: 0, z: 0, vz: 0, spin: 0, owner: null, lastTouch: null,
    trail: [], shotBy: null, shotPower: 0, shotAge: 0, through: null, cross: null,
    passFrom: null, lastPasserId: null, lastPassAt: -99, chip: false, header: false,
  };
}
export function createMatch(league) {
  const opponent = nextOpponent(league) || null;
  const club = opponent || { name: "Visitors", short: "VIS", formation: "balanced", colors: { jersey: PALETTE.away, dark: PALETTE.awayDark, shorts: PALETTE.awayShorts, keeper: PALETTE.keeperAway }, style: { press: 0.55, line: 0.5, passRisk: 0.45, shootRange: 250, pace: 1, keeper: 0.6, tackle: 1, dribble: 0.4 }, squad: MIDNIGHT_SQUAD.starters };
  const weatherKey = opponent ? weatherForRound(league.round) : "clear";
  const state = {
    mode: "menu",
    league,
    leagueMatch: !!opponent,
    leagueRecorded: false,
    teams: { home: MIDNIGHT_TEAM, away: club },
    clubStyle: club.style,
    weather: WEATHERS[weatherKey],
    weatherKey,
    difficulty: DIFFICULTIES[league.settings.difficulty] || DIFFICULTIES.pro,
    formation: { home: league.settings.formation || "balanced", away: club.formation || "balanced" },
    mentality: league.settings.mentality || "balanced",
    players: [],
    bench: [],
    ball: createBall(),
    score: { home: 0, away: 0 },
    clock: 0,
    half: 1,
    activeId: "home-4",
    charge: 0,
    charging: false,
    message: "",
    messageT: 0,
    celebrationT: 0,
    halfTimeT: 0,
    kickoffGrace: 0,
    confetti: [],
    crowdEnergy: 0.25,
    crowdBanner: "",
    crowdBannerT: 0,
    netRippleAt: -99,
    netRippleSide: 0,
    thirdMan: null,
    stats: freshStats(),
    possessionTeam: "home",
    lastScorer: "",
    lastScorerId: null,
    lastAssist: "",
    penalty: null,
    setPiece: null,
    shootout: null,
    subsUsed: 0,
    commentary: [],
    momentum: 0,
    passStreak: { team: null, count: 0 },
    lateDramaShown: false,
    ballIdleT: 0,
    paused: false,
    showHelp: false,
    time: 0,
    shotStage: "",
  };
  const homeSpots = formationSpots(state.formation.home, "home");
  const awaySpots = formationSpots(state.formation.away, "away");
  for (let i = 0; i < 5; i++) state.players.push(createPlayer("home", i, homeSpots[i], MIDNIGHT_SQUAD.starters[i], 0.70));
  for (let i = 0; i < 5; i++) {
    const saveSkill = i === 0 ? club.style.keeper * state.difficulty.keeper : 0.5;
    state.players.push(createPlayer("away", i, awaySpots[i], club.squad[i], saveSkill));
  }
  MIDNIGHT_SQUAD.bench.forEach((entry, i) => {
    const p = createPlayer("home", 5 + i, { role: "MF", x: 0.5, y: 0.5 }, entry, 0.5);
    p.onBench = true;
    p.x = PITCH.x + 120 + i * 90;
    p.y = PITCH.y + PITCH.h + 36;
    state.bench.push(p);
  });
  resetKickoff(state, "home");
  return state;
}
export function freshStats() {
  return {
    shots: { home: 0, away: 0 },
    onTarget: { home: 0, away: 0 },
    passes: { home: 0, away: 0 },
    passesCompleted: { home: 0, away: 0 },
    saves: { home: 0, away: 0 },
    possessionTime: { home: 0, away: 0 },
    tackles: { home: 0, away: 0 },
    corners: { home: 0, away: 0 },
    fouls: { home: 0, away: 0 },
    yellow: { home: 0, away: 0 },
    red: { home: 0, away: 0 },
  };
}
export function playerById(state, id) {
  return state.players.find((p) => p.id === id) || state.bench.find((p) => p.id === id) || null;
}
export function activePlayer(state) {
  const p = playerById(state, state.activeId);
  if (p && !p.sentOff && !p.onBench) return p;
  return state.players.find((q) => q.team === "home" && q.role !== "GK" && !q.sentOff) || state.players[4];
}
export function teamPlayers(state, team) {
  return state.players.filter((p) => p.team === team && !p.sentOff);
}
export function keeperOf(state, team) {
  return state.players.find((p) => p.team === team && p.role === "GK");
}
export function outfielders(state, team) {
  return teamPlayers(state, team).filter((p) => p.role !== "GK");
}
export function applyFormation(state, team, key) {
  state.formation[team] = key;
  const spots = formationSpots(key, team);
  const squad = state.players.filter((p) => p.team === team).sort((a, b) => a.index - b.index);
  squad.forEach((p, i) => {
    const home = pitchPoint(spots[i].x, spots[i].y);
    p.homeX = home.x; p.homeY = home.y; p.role = spots[i].role;
  });
}
export function resetKickoff(state, teamWithBall) {
  for (const team of ["home", "away"]) {
    const spots = formationSpots(state.formation[team], team);
    const squad = state.players.filter((p) => p.team === team).sort((a, b) => a.index - b.index);
    squad.forEach((p, i) => {
      const home = pitchPoint(spots[i].x, spots[i].y);
      p.homeX = home.x; p.homeY = home.y; p.role = spots[i].role;
      if (!p.sentOff) { p.x = home.x; p.y = home.y; }
      p.vx = 0; p.vy = 0; p.hasBall = false; p.diveT = 0; p.kickT = 0; p.spTarget = null; p.jumpT = 0;
    });
  }
  const c = pitchPoint(0.5, 0.5);
  const taker = kickoffTaker(state, teamWithBall);
  taker.x = c.x + (teamWithBall === "home" ? -14 : 14); taker.y = c.y;
  const support = outfielders(state, teamWithBall).find((p) => p.id !== taker.id);
  if (support) { support.x = c.x + (teamWithBall === "home" ? -90 : 90); support.y = c.y + 54; }
  state.ball = createBall();
  giveBall(state, taker);
  state.kickoffGrace = 1.6;
  state.charge = 0; state.charging = false;
  state.setPiece = null;
  if (teamWithBall === "home") state.activeId = taker.id;
}
export function kickoffTaker(state, team) {
  const out = outfielders(state, team);
  return out.find((p) => p.role === "FW") || out.find((p) => p.role === "MF") || out[0];
}
export function giveBall(state, player) {
  for (const p of state.players) p.hasBall = false;
  player.hasBall = true;
  state.ball.owner = player.id;
  state.ball.shotBy = null; state.ball.shotPower = 0; state.ball.through = null; state.ball.cross = null;
  state.ball.passFrom = null; state.ball.passTargetId = null; state.ball.chip = false; state.ball.header = false;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0; state.ball.spin = 0;
  state.ball.lastTouch = player.team;
  state.possessionTeam = player.team;
  state.ballIdleT = 0;
  placeBallAtFeet(state, player);
}
export function placeBallAtFeet(state, player) {
  state.ball.x = player.x + Math.cos(player.facing) * BALL.dribbleOffset;
  state.ball.y = player.y + Math.sin(player.facing) * BALL.dribbleOffset;
}
export function movePlayer(state, player, dx, dy, dt, sprint) {
  if (player.sentOff || player.onBench) return;
  const len = Math.hypot(dx, dy);
  if (len < 0.01) { player.vx = 0; player.vy = 0; player.sprinting = false; regenStamina(player, dt, false); return; }
  const tired = player.stamina < 18 ? 0.62 : player.stamina < 45 ? 0.82 : 1;
  const isActive = player.team === "home" && player.id === state.activeId;
  const base = isActive ? PLAYER.walkSpeed : PLAYER.aiSpeed;
  const sprintBase = isActive ? PLAYER.sprintSpeed : PLAYER.aiSprintSpeed;
  const canSprint = sprint && player.stamina > 2;
  let speed = (canSprint ? sprintBase : base) * tired * paceFactor(player) * state.weather.playerSpeed;
  if (player.role === "GK") speed *= 1.15;
  if (player.team === "away") speed *= state.difficulty.aiSpeed * state.clubStyle.pace;
  player.vx = (dx / len) * speed;
  player.vy = (dy / len) * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.facing = Math.atan2(dy, dx);
  player.sprinting = canSprint;
  player.runPhase += dt * (canSprint ? 13 : 9);
  if (canSprint) player.stamina = clamp(player.stamina - PLAYER.staminaDrain * staminaFactor(player) * dt, 0, 100);
  else regenStamina(player, dt, true);
  keepOnPitch(player);
  if (player.hasBall) placeBallAtFeet(state, player);
}
export function regenStamina(player, dt, moving) {
  player.stamina = clamp(player.stamina + PLAYER.staminaRegen * dt * (moving ? 0.55 : 1), 0, 100);
}
export function keepOnPitch(player) {
  player.x = clamp(player.x, PITCH.x + 12, PITCH.x + PITCH.w - 12);
  player.y = clamp(player.y, PITCH.y + 12, PITCH.y + PITCH.h - 12);
}
export function kickBall(state, player, tx, ty, speed, lift, spin) {
  const dx = tx - state.ball.x, dy = ty - state.ball.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const weak = player.stamina < 20 ? 0.78 : 1;
  state.ball.vx = (dx / len) * speed * weak;
  state.ball.vy = (dy / len) * speed * weak;
  state.ball.vz = lift || 0;
  state.ball.spin = spin || 0;
  state.ball.owner = null;
  player.hasBall = false;
  player.kickT = 0.28;
  state.ball.lastTouch = player.team;
  state.ball.shotBy = null;
  state.ball.chip = false;
  state.ball.header = false;
  state.ball.noCollectId = player.id;
  state.ball.noCollectT = 0.35;
  state.ball.penaltyShot = false;
  state.ball.saveAttempted = false;
  state.ballIdleT = 0;
}
export function markPass(state, player) {
  state.ball.passFrom = { id: player.id, team: player.team, t: state.time };
  state.ball.lastPasserId = player.id;
  state.ball.lastPassAt = state.time;
}
export function shortPass(state, player, target) {
  if (!target) return false;
  const lead = 0.3;
  const d = dist(player, target);
  const speed = clamp(d * 2.2, 380, 620) * passFactor(player);
  kickBall(state, player, target.x + target.vx * lead, target.y + target.vy * lead, speed, 0, 0);
  state.ball.through = null;
  state.ball.passTargetId = target.id;
  markPass(state, player);
  state.stats.passes[player.team]++;
  return true;
}
export function throughBall(state, player, target, aimPoint) {
  if (!target) return false;
  const dir = player.team === "home" ? 1 : -1;
  const tx = aimPoint ? aimPoint.x : clamp(target.x + dir * 150 + target.vx * PASS.leadSeconds, PITCH.x + 30, PITCH.x + PITCH.w - 30);
  const ty = aimPoint ? aimPoint.y : clamp(target.y + target.vy * PASS.leadSeconds, PITCH.y + 30, PITCH.y + PITCH.h - 30);
  kickBall(state, player, tx, ty, PASS.throughSpeed * passFactor(player), 0, 0);
  state.ball.through = { x: tx, y: ty, receiverId: target.id, t: 0 };
  markPass(state, player);
  state.stats.passes[player.team]++;
  return true;
}
export function shootBall(state, player, power, aimY, opts = {}) {
  const goalX = player.team === "home" ? PITCH.x + PITCH.w : PITCH.x;
  const cy = goalCenterY();
  let goalY = aimY !== undefined ? aimY : cy + (Math.random() * 70 - 35);
  const p = clamp(power, 0, 1);
  const spreadBase = p > 0.8 ? (p - 0.8) * 170 : 9;
  const accFactor = player.team === "away" ? 2 - state.difficulty.shotAcc : 1;
  goalY += (Math.random() - 0.5) * 2 * spreadBase * state.weather.shotSpread * accFactor * (opts.header ? 0.7 : 1) * (opts.penalty ? 0.45 : 1);
  const speed = (SHOT.minSpeed + (SHOT.maxSpeed - SHOT.minSpeed) * p) * shotFactor(player);
  const curve = clamp(Math.sin(player.facing) * 0.6 + (player.vy / 320), -1, 1) * SHOT.curve * (0.4 + p * 0.6);
  kickBall(state, player, goalX, goalY, speed, SHOT.lift * (0.35 + p * 0.85), curve);
  state.ball.shotBy = player.id;
  state.ball.shotPower = p;
  state.ball.shotAge = 0;
  state.ball.header = !!opts.header;
  if (p > 0.68 && !opts.header && !opts.penalty) {
    state._risingShot = { player: player.name, team: player.team, at: state.time };
  }
  state.stats.shots[player.team]++;
  return true;
}
export function chipBall(state, player, aimY) {
  const goalX = player.team === "home" ? PITCH.x + PITCH.w : PITCH.x;
  const cy = goalCenterY();
  const goalY = aimY !== undefined ? aimY : cy + (Math.random() * 40 - 20);
  kickBall(state, player, goalX, goalY, 455 * shotFactor(player), 335, 0);
  state.ball.shotBy = player.id;
  state.ball.shotPower = 0.45;
  state.ball.shotAge = 0;
  state.ball.chip = true;
  state.stats.shots[player.team]++;
  return true;
}
export function updateCrowdForAttack(state, dt, events) {
  // The crowd rises as an attack reaches the final third: energy climbs,
  // the banner urges the home side on, and a wave rolls around the ground.
  const b = state.ball;
  const owner = b.owner ? playerById(state, b.owner) : null;
  const homeFinalThird = b.x > PITCH.x + PITCH.w * 0.66 && (!owner || owner.team === "home");
  const awayFinalThird = b.x < PITCH.x + PITCH.w * 0.34 && (!owner || owner.team === "away");
  if (homeFinalThird) {
    state.crowdEnergy = clamp(state.crowdEnergy + dt * 0.85, 0.22, 1);
    if (state.crowdBannerT <= 0 && state.mode === "playing") {
      state.crowdBanner = Math.floor(state.clock / 60) % 2 === 0 ? "ATTACK! ATTACK!" : "SHOOT! SHOOT!";
      state.crowdBannerT = 2.5;
    }
    if (state.crowdEnergy > 0.72 && state.time - (state._crowdWaveAt || -99) > 26) {
      state._crowdWaveAt = state.time;
      events.push({ type: "crowdWave", team: "home" });
    }
  } else if (awayFinalThird) {
    state.crowdEnergy = clamp(state.crowdEnergy + dt * 0.4, 0.22, 0.85);
  }
}
export function stepBall(state, dt, events) {
  const b = state.ball;
  b.trail.push({ x: b.x, y: b.y, z: b.z });
  const trailCap = b.shotBy ? 26 : 12;
  while (b.trail.length > trailCap) b.trail.shift();
  for (const p of state.players) if (p.jumpT > 0) p.jumpT -= dt;
  if (state._risingShot) {
    events.push({ type: "risingShot", player: state._risingShot.player, team: state._risingShot.team });
    state._risingShot = null;
  }
  updateCrowdForAttack(state, dt, events);
  if (b.owner) {
    const owner = playerById(state, b.owner);
    if (owner) placeBallAtFeet(state, owner);
    return;
  }
  if (Math.abs(b.spin) > 1) {
    const sp = Math.hypot(b.vx, b.vy) || 1;
    b.vx += (-b.vy / sp) * b.spin * dt;
    b.vy += (b.vx / sp) * b.spin * dt;
    b.spin *= Math.pow(0.35, dt);
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.z += b.vz * dt; b.vz -= 520 * dt;
  if (b.z <= 0) { b.z = 0; b.vz = Math.abs(b.vz) > 90 ? -b.vz * 0.32 : 0; }
  const drag = Math.pow(state.weather.ballFriction, dt);
  if (b.z === 0) { b.vx *= drag; b.vy *= drag; }
  if (b.through) b.through.t += dt;
  if (b.shotBy) b.shotAge += dt;
  if (b.noCollectT > 0) b.noCollectT -= dt;
  bouncePosts(state, events);
  checkGoal(state, events);
  if (state.mode === "celebration" || state.mode === "fulltime") return;
  if (b.cross) resolveCross(state, dt, events);
  if (state.mode === "celebration") return;
  if (b.shotBy && b.shotAge < 0.45 && b.z < 30) checkBlock(state, events);
  if (b.cross) return;
  if (state.mode === "playing") {
    if (checkOutOfBounds(state, events)) return;
    tryCollectBall(state, events);
    stepBallIdle(state, dt, events);
  } else if (state.mode === "restart" || state.mode === "shootout" || state.mode === "penalty") {
    tryCollectBall(state, events);
  }
}
export function stepBallIdle(state, dt, events) {
  const b = state.ball;
  const speed = Math.hypot(b.vx, b.vy);
  if (!b.owner && speed < 10 && b.z === 0) {
    state.ballIdleT += dt;
    if (state.ballIdleT > 3) {
      let best = null, bestD = 1e9;
      for (const p of state.players) {
        if (p.sentOff || p.role === "GK") continue;
        const d = dist(p, b);
        if (d < bestD) { bestD = d; best = p; }
      }
      if (best) { giveBall(state, best); events.push({ type: "collect", player: best.id }); }
    }
  } else state.ballIdleT = 0;
}
export function bouncePosts(state, events) {
  const b = state.ball;
  const cy = goalCenterY();
  const posts = [
    { x: PITCH.x, y: cy - GOAL.mouth / 2 }, { x: PITCH.x, y: cy + GOAL.mouth / 2 },
    { x: PITCH.x + PITCH.w, y: cy - GOAL.mouth / 2 }, { x: PITCH.x + PITCH.w, y: cy + GOAL.mouth / 2 },
  ];
  for (const post of posts) {
    if (dist(b, post) < BALL.radius + GOAL.postRadius && b.z < GOAL.barHeight) {
      const dx = b.x - post.x, dy = b.y - post.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      b.vx = (dx / len) * Math.abs(b.vx) * 0.72;
      b.vy = (dy / len) * Math.abs(b.vy || 160) * 0.72;
      b.x = post.x + (dx / len) * (BALL.radius + GOAL.postRadius + 1);
      b.y = post.y + (dy / len) * (BALL.radius + GOAL.postRadius + 1);
      if (b.shotBy) state.stats.onTarget[playerById(state, b.shotBy).team]++;
      events.push({ type: "post" });
    }
  }
}
export function checkGoal(state, events) {
  if (!["playing", "penalty", "shootout", "restart"].includes(state.mode)) return;
  const b = state.ball;
  const cy = goalCenterY();
  const inMouth = Math.abs(b.y - cy) < GOAL.mouth / 2 - 4 && b.z < GOAL.barHeight;
  if (!inMouth) return;
  if (b.x >= PITCH.x + PITCH.w - 2) scoreGoal(state, "home", events);
  else if (b.x <= PITCH.x + 2) scoreGoal(state, "away", events);
}
export function scoreGoal(state, team, events) {
  const b = state.ball;
  b.vx = 0; b.vy = 0; b.vz = 0; b.spin = 0;
  const scorer = b.shotBy ? playerById(state, b.shotBy) : null;
  if (state.mode === "shootout") {
    if (state.shootout) state.shootout.scored = true;
    return;
  }
  if (state.mode !== "penalty") state.score[team]++;
  if (scorer) scorer.goals++;
  state.lastScorer = scorer ? scorer.name : state.teams[team].name;
  state.lastScorerId = scorer ? scorer.id : null;
  state.lastAssist = "";
  const passer = b.lastPasserId ? playerById(state, b.lastPasserId) : null;
  if (scorer && passer && passer.id !== scorer.id && passer.team === team && state.time - b.lastPassAt < 8) {
    passer.assists++;
    state.lastAssist = passer.name;
  }
  if (b.shotBy) state.stats.onTarget[team]++;
  const wasPenalty = state.setPiece && state.setPiece.type === "penalty";
  state.setPiece = null;
  state.mode = "celebration";
  state.celebrationT = MATCH.celebrationSeconds;
  state.crowdEnergy = 1;
  state.crowdBanner = team === "home" ? "MIDNIGHT! MIDNIGHT!" : `${state.teams.away.name.toUpperCase()}!`;
  state.crowdBannerT = 4;
  state.netRippleAt = state.time;
  state.netRippleSide = team === "home" ? 1 : -1;
  state.thirdMan = null;
  spawnConfetti(state, team);
  events.push({ type: wasPenalty ? "penaltyGoal" : "goal", team, scorer: state.lastScorer, assist: state.lastAssist, player: state.lastScorer });
  if (state.lastAssist) events.push({ type: "assist", team, scorer: state.lastScorer, assist: state.lastAssist });
  if (b.chip && scorer) events.push({ type: "chip", team, player: scorer.name });
}
export function spawnConfetti(state, team) {
  const colors = team === "home" ? ["#f7c948", "#ffffff", "#ffd166", "#19b8a6"] : [state.teams.away.colors.jersey, "#ffffff", "#b388ff", "#f7c948"];
  for (let i = 0; i < 130; i++) {
    state.confetti.push({
      x: 120 + Math.random() * 1040, y: 70 + Math.random() * 90,
      vx: Math.random() * 90 - 45, vy: 70 + Math.random() * 170,
      size: 4 + Math.random() * 7, rot: Math.random() * 6.28, vr: Math.random() * 8 - 4,
      color: colors[i % colors.length], life: 2.4 + Math.random(),
    });
  }
}
export function checkOutOfBounds(state, events) {
  const b = state.ball;
  const cy = goalCenterY();
  if (b.y < PITCH.y - 2 || b.y > PITCH.y + PITCH.h + 2) {
    const team = b.lastTouch === "home" ? "away" : "home";
    const x = clamp(b.x, PITCH.x + 20, PITCH.x + PITCH.w - 20);
    const y = b.y < PITCH.y ? PITCH.y + 14 : PITCH.y + PITCH.h - 14;
    startSetPiece(state, "throwin", team, x, y, events);
    return true;
  }
  const outLeft = b.x < PITCH.x - 2;
  const outRight = b.x > PITCH.x + PITCH.w + 2;
  if (outLeft || outRight) {
    const defending = outLeft ? "home" : "away";
    const attacking = outLeft ? "away" : "home";
    if (b.shotBy) {
      const shooter = playerById(state, b.shotBy);
      if (shooter && shooter.team === attacking) events.push({ type: "wide", team: attacking, player: shooter.name });
    }
    if (b.lastTouch === defending) {
      const cx = outLeft ? PITCH.x + 16 : PITCH.x + PITCH.w - 16;
      const cyy = b.y < cy ? PITCH.y + 16 : PITCH.y + PITCH.h - 16;
      startSetPiece(state, "corner", attacking, cx, cyy, events);
    } else {
      const gx = outLeft ? PITCH.x + 40 : PITCH.x + PITCH.w - 40;
      startSetPiece(state, "goalkick", defending, gx, cy, events);
    }
    return true;
  }
  return false;
}
export function checkBlock(state, events) {
  const b = state.ball;
  const shooter = playerById(state, b.shotBy);
  if (!shooter) return;
  for (const p of state.players) {
    if (p.sentOff || p.team === shooter.team || p.role === "GK") continue;
    if (dist(p, b) < 17) {
      if (Math.random() < 0.82) {
        const cy = goalCenterY();
        const sideSign = Math.abs(b.y - cy) > 24 ? Math.sign(b.y - cy) : (Math.random() < 0.5 ? -1 : 1);
        b.vx = (p.team === "home" ? -1 : 1) * 130;
        b.vy = sideSign * 430;
        b.vz = 120;
        b.shotBy = null;
        b.lastTouch = p.team;
        events.push({ type: "block", team: p.team, player: p.name });
      }
      return;
    }
  }
}
export function tryCollectBall(state, events) {
  const b = state.ball;
  const speed = Math.hypot(b.vx, b.vy);
  let best = null, bestD = 1e9;
  for (const p of state.players) {
    if (p.sentOff) continue;
    if (b.noCollectT > 0 && p.id === b.noCollectId) continue;
    const d = dist(p, b);
    const range = p.role === "GK" ? PLAYER.controlRange + 16 + (p.diveT > 0 ? 18 : 0) : PLAYER.controlRange + (p.id === b.passTargetId ? 14 : 0);
    if (d < range && b.z < 34 && d < bestD) { best = p; bestD = d; }
  }
  if (b.passTargetId && !b.shotBy) {
    const target = playerById(state, b.passTargetId);
    if (target && !target.sentOff && dist(target, b) < PLAYER.controlRange + 14 && b.z < 34) best = target;
  }
  if (!best) return;
  if (best.role === "GK" && b.shotBy && playerById(state, b.shotBy)?.team !== best.team) {
    if (b.saveAttempted) return;
    b.saveAttempted = true;
    const goalLineX = best.team === "home" ? PITCH.x : PITCH.x + PITCH.w;
    const offLine = Math.abs(best.x - goalLineX);
    let saveChance = 0.52 + best.saveSkill * 0.38 - b.shotPower * 0.26 - bestD * 0.003;
    if (best.diveT > 0) {
      const side = Math.sign(b.y - best.y) || 1;
      saveChance += side === best.diveDir ? 0.24 : -0.12;
    }
    if (b.chip) saveChance += offLine > 55 ? -0.38 : 0.10;
    if (state.mode === "shootout" || b.penaltyShot) {
      saveChance = 0.22 + best.saveSkill * 0.22 - b.shotPower * 0.16;
      const predY = Math.abs(b.vx) > 1 ? b.y + b.vy * ((goalLineX - b.x) / b.vx) : b.y;
      if (best.diveDir === 0) {
        saveChance += Math.abs(predY - goalCenterY()) < 22 ? 0.28 : -0.05;
      } else if (best.diveT > 0) {
        const side = Math.sign(predY - goalCenterY()) || 1;
        saveChance += side === best.diveDir ? 0.20 : -0.20;
      }
      if (Math.abs(predY - goalCenterY()) > 32) saveChance -= 0.16;
    }
    saveChance = clamp(saveChance, 0.05, 0.95);
    if (Math.random() < saveChance) {
      state.stats.saves[best.team]++;
      best.saves++;
      state.stats.onTarget[playerById(state, b.shotBy).team]++;
      const wasPenalty = state.setPiece && state.setPiece.type === "penalty";
      events.push({ type: wasPenalty ? "penaltyMiss" : "save", team: best.team, keeper: best.name });
      if (state.mode === "shootout" && state.shootout) {
        state.shootout.scored = false;
        state.shootout.saved = true;
      }
      if (Math.random() < 0.55) {
        const cy = goalCenterY();
        const sideSign = Math.abs(b.y - cy) > 24 ? Math.sign(b.y - cy) : (Math.random() < 0.5 ? -1 : 1);
        b.vx = (best.team === "home" ? -1 : 1) * 170;
        b.vy = sideSign * 390;
        b.vz = 150;
        b.shotBy = null;
        b.passFrom = null;
        b.lastTouch = best.team;
        return;
      }
      giveBall(state, best);
      return;
    }
    return;
  }
  if (speed > 620 && best.role !== "GK") { b.vx *= 0.45; b.vy *= 0.45; return; }
  if (b.passFrom && best.team === b.passFrom.team && best.id !== b.passFrom.id) {
    state.stats.passesCompleted[best.team]++;
    const passer = playerById(state, b.passFrom.id);
    if (passer) passer.passesMade++;
    if (state.passStreak.team === best.team) state.passStreak.count++;
    else state.passStreak = { team: best.team, count: 1 };
    if (state.passStreak.count === 5) events.push({ type: "passStreak", team: best.team });
    startThirdManRun(state, best, b.passFrom.id, events);
  } else if (b.passFrom && best.team !== b.passFrom.team) {
    state.passStreak = { team: null, count: 0 };
  }
  giveBall(state, best);
  events.push({ type: "collect", player: best.id });
}
export function startThirdManRun(state, receiver, passerId, events) {
  // After a completed pass, a third teammate sprints beyond the receiver
  // into the space the press vacated. Stamina gates how often it fires.
  const dir = receiver.team === "home" ? 1 : -1;
  const cy = goalCenterY();
  const candidates = outfielders(state, receiver.team).filter((p) =>
    p.id !== receiver.id && p.id !== passerId && p.stamina > 38 && (receiver.team !== "home" || p.id !== state.activeId));
  if (!candidates.length) return;
  candidates.sort((a, b2) => {
    const roleScore = (p) => (p.role === "FW" ? 0 : p.role === "MF" ? 60 : 140);
    return roleScore(a) + dist(a, receiver) * 0.4 - (roleScore(b2) + dist(b2, receiver) * 0.4);
  });
  const runner = candidates[0];
  const target = {
    x: clamp(receiver.x + dir * 185, PITCH.x + 30, PITCH.x + PITCH.w - 30),
    y: clamp(receiver.y + (receiver.y < cy ? 105 : -105), PITCH.y + 30, PITCH.y + PITCH.h - 30),
  };
  state.thirdMan = { team: receiver.team, runnerId: runner.id, target, until: state.time + 2.4 };
  if (state.time - (state._thirdManCommAt || -99) > 22) {
    state._thirdManCommAt = state.time;
    events.push({ type: "thirdMan", team: receiver.team, player: runner.name });
  }
}
export function tryTackle(state, tackler, events, slide = false) {
  const b = state.ball;
  if (!b.owner) return false;
  if (state.kickoffGrace > 0) return false;
  if (tackler.tackleCooldown > 0 || tackler.sentOff) return false;
  const owner = playerById(state, b.owner);
  if (!owner || owner.team === tackler.team) return false;
  const range = PLAYER.tackleRange + (slide ? 24 : 8);
  if (dist(tackler, owner) > range) return false;
  tackler.tackleCooldown = slide ? 1.45 : 0.95;
  const winChance = slide ? (owner.sprinting ? 0.34 : 0.5) : (owner.sprinting ? 0.25 : 0.38);
  const foulChance = slide ? 0.34 : 0.05;
  if (Math.random() < winChance && Math.random() >= (slide ? 0.14 : 0.02)) {
    state.stats.tackles[tackler.team]++;
    tackler.tacklesWon++;
    giveBall(state, tackler);
    events.push({ type: "tackle", team: tackler.team, player: tackler.name });
    return true;
  }
  tackler.stamina = clamp(tackler.stamina - (slide ? 11 : 6), 0, 100);
  if (Math.random() < foulChance) {
    commitFoul(state, tackler, owner, slide, events);
    return true;
  }
  return false;
}
export function commitFoul(state, tackler, victim, slide, events) {
  state.stats.fouls[tackler.team]++;
  events.push({ type: "foul", team: tackler.team, player: tackler.name });
  const yellowChance = slide ? 0.3 : 0.08;
  if (Math.random() < yellowChance) {
    tackler.yellow++;
    state.stats.yellow[tackler.team]++;
    if (tackler.yellow >= 2) {
      sendOff(state, tackler, events);
    } else {
      events.push({ type: "card", team: tackler.team, player: tackler.name, color: "yellow" });
    }
  }
  const spot = { x: victim.x, y: victim.y };
  if (inOwnBox(tackler.team, spot.x, spot.y)) {
    startSetPiece(state, "penalty", victim.team, spot.x, spot.y, events);
    events.push({ type: "penaltyAwarded", team: victim.team, player: victim.name });
  } else {
    startSetPiece(state, "freekick", victim.team, spot.x, spot.y, events);
  }
}
export function sendOff(state, player, events) {
  player.sentOff = true;
  player.hasBall = false;
  state.stats.red[player.team]++;
  player.x = PITCH.x + 140 + player.index * 80;
  player.y = PITCH.y + PITCH.h + 34;
  player.vx = 0; player.vy = 0;
  events.push({ type: "card", team: player.team, player: player.name, color: "red" });
  if (player.team === "home" && state.activeId === player.id) {
    const next = outfielders(state, "home")[0];
    if (next) state.activeId = next.id;
  }
}
export function startSetPiece(state, type, team, x, y, events) {
  const cy = goalCenterY();
  const b = state.ball;
  b.vx = 0; b.vy = 0; b.vz = 0; b.z = 0; b.spin = 0; b.owner = null; b.shotBy = null; b.through = null; b.cross = null; b.passFrom = null;
  for (const p of state.players) p.hasBall = false;
  let bx = x, by = y;
  if (type === "penalty") {
    bx = team === "home" ? PITCH.x + PITCH.w - BOX.spot : PITCH.x + BOX.spot;
    by = cy;
  }
  b.x = bx; b.y = by;
  const taker = pickSetPieceTaker(state, type, team, bx, by);
  state.setPiece = { type, team, x: bx, y: by, t: 0, phase: "setup", takerId: taker.id, aimY: cy, diveChoice: 0, power: 0.7 };
  state.mode = "restart";
  positionForSetPiece(state, state.setPiece);
  if (type === "corner") {
    state.stats.corners[team]++;
    events.push({ type: "corner", team, player: taker.name });
  } else if (type === "throwin") events.push({ type: "throwin", team, player: taker.name });
  else if (type === "goalkick") events.push({ type: "goalkick", team, keeper: taker.name });
  else if (type === "freekick") events.push({ type: "freekick", team, player: taker.name });
}
export function pickSetPieceTaker(state, type, team, bx, by) {
  if (type === "goalkick") return keeperOf(state, team);
  const out = outfielders(state, team);
  if (type === "penalty") {
    return [...out].sort((a, b) => b.rating.shot - a.rating.shot)[0];
  }
  let best = out[0], bestD = 1e9;
  for (const p of out) {
    const d = dist(p, { x: bx, y: by }) - (type === "corner" ? p.rating.pass * 0.3 : 0);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
export function positionForSetPiece(state, sp) {
  const cy = goalCenterY();
  const dir = sp.team === "home" ? 1 : -1;
  const goalX = sp.team === "home" ? PITCH.x + PITCH.w : PITCH.x;
  const taker = playerById(state, sp.takerId);
  const attackers = outfielders(state, sp.team).filter((p) => p.id !== sp.takerId);
  const defenders = outfielders(state, sp.team === "home" ? "away" : "home");
  const defKeeper = keeperOf(state, sp.team === "home" ? "away" : "home");
  const attKeeper = keeperOf(state, sp.team);
  const set = (p, x, y) => { if (p) p.spTarget = { x: clamp(x, PITCH.x + 14, PITCH.x + PITCH.w - 14), y: clamp(y, PITCH.y + 14, PITCH.y + PITCH.h - 14) }; };
  set(taker, sp.x - dir * 16, sp.y);
  if (sp.type === "corner") {
    // Spread the box so every duel is readable: near post, penalty spot,
    // far post, plus an edge-of-box option on each side.
    const boxSpots = [
      { x: goalX - dir * 44, y: cy - 68 }, { x: goalX - dir * 96, y: cy - 4 }, { x: goalX - dir * 48, y: cy + 62 },
    ];
    const byNearGoal = [...attackers].sort((a, b) => Math.abs(a.x - goalX) - Math.abs(b.x - goalX));
    byNearGoal.forEach((p, i) => {
      if (i < boxSpots.length) set(p, boxSpots[i].x, boxSpots[i].y);
      else set(p, goalX - dir * 205, cy - 46);
    });
    const defByNearGoal = [...defenders].sort((a, b) => Math.abs(a.x - goalX) - Math.abs(b.x - goalX));
    defByNearGoal.forEach((p, i) => {
      if (i < boxSpots.length) set(p, boxSpots[i].x - dir * 24, boxSpots[i].y + (i === 1 ? 30 : -28));
      else set(p, goalX - dir * 185, cy + 52);
    });
    set(defKeeper, goalX - dir * 24, cy + clamp((sp.y - cy) * 0.22, -34, 34));
    set(attKeeper, attKeeper.homeX, attKeeper.homeY);
  } else if (sp.type === "freekick") {
    const distGoal = Math.abs(goalX - sp.x);
    attackers.forEach((p, i) => set(p, sp.x + dir * (60 + i * 40), sp.y + (i % 2 ? 70 : -70)));
    defenders.forEach((p, i) => {
      if (distGoal < 350 && i < 2) set(p, sp.x + dir * 72, sp.y + (i === 0 ? -12 : 12));
      else set(p, p.homeX, p.homeY);
    });
    set(defKeeper, goalX - dir * 26, cy + clamp((sp.y - cy) * 0.3, -50, 50));
    set(attKeeper, attKeeper.homeX, attKeeper.homeY);
  } else if (sp.type === "penalty") {
    attackers.forEach((p, i) => set(p, sp.x - dir * (120 + i * 30), cy + (i % 2 ? 130 : -130)));
    defenders.forEach((p, i) => set(p, sp.x - dir * (120 + i * 30), cy + (i % 2 ? -150 : 150)));
    set(defKeeper, goalX - dir * 16, cy);
    set(attKeeper, attKeeper.homeX, attKeeper.homeY);
  } else if (sp.type === "goalkick") {
    attackers.forEach((p, i) => set(p, sp.x + dir * (120 + i * 50), cy + (i - 1) * 130));
    defenders.forEach((p) => set(p, p.homeX, p.homeY));
    set(defKeeper, defKeeper.homeX, defKeeper.homeY);
  } else {
    attackers.forEach((p, i) => set(p, sp.x + dir * (50 + i * 45), sp.y + (i % 2 ? 55 : -55)));
    defenders.forEach((p) => set(p, p.homeX, p.homeY));
    set(defKeeper, defKeeper.homeX, defKeeper.homeY);
    set(attKeeper, attKeeper.homeX, attKeeper.homeY);
  }
}
export function defaultSetPieceChoice(state, sp) {
  if (sp.type === "corner") return Math.random() < 0.82 ? "cross" : "short";
  if (sp.type === "freekick") {
    const goalX = sp.team === "home" ? PITCH.x + PITCH.w : PITCH.x;
    const shootProb = sp.team === "away" ? clamp(state.clubStyle.shootRange / 420, 0.3, 0.85) : 0.55;
    return Math.abs(goalX - sp.x) < 340 && Math.random() < shootProb ? "shoot" : "pass";
  }
  if (sp.type === "throwin") return "throw";
  if (sp.type === "goalkick") return "distribute";
  return "pass";
}
export function deliverSetPiece(state, choice, events, aimY) {
  const sp = state.setPiece;
  if (!sp || sp.phase !== "ready") return false;
  const taker = playerById(state, sp.takerId);
  const cy = goalCenterY();
  const dir = sp.team === "home" ? 1 : -1;
  const goalX = sp.team === "home" ? PITCH.x + PITCH.w : PITCH.x;
  state.setPiece = null;
  state.mode = "playing";
  for (const p of state.players) p.spTarget = null;
  giveBall(state, taker);
  if (sp.type === "throwin") {
    const mates = outfielders(state, sp.team).filter((p) => p.id !== taker.id);
    const target = mates.sort((a, b) => dist(a, taker) - dist(b, taker))[0];
    kickBall(state, taker, target.x, target.y, 330, 70, 0);
    markPass(state, taker);
    state.stats.passes[sp.team]++;
    events.push({ type: "kick" });
    return true;
  }
  if (sp.type === "corner") {
    if (choice === "short") {
      const mates = outfielders(state, sp.team).filter((p) => p.id !== taker.id);
      const target = mates.sort((a, b) => dist(a, taker) - dist(b, taker))[0];
      shortPass(state, taker, target);
      events.push({ type: "kick" });
      return true;
    }
    const ty = aimY !== undefined ? clamp(aimY, cy - 100, cy + 100) : cy + (Math.random() * 110 - 55);
    const tx = goalX - dir * 66;
    kickBall(state, taker, tx, ty, 540 * passFactor(taker), 250, dir * 40);
    state.ball.cross = { team: sp.team, x: tx, y: ty, takerId: taker.id, t: 0 };
    markPass(state, taker);
    state.stats.passes[sp.team]++;
    events.push({ type: "kick" });
    return true;
  }
  if (sp.type === "freekick") {
    if (choice === "shoot") {
      const d = Math.abs(goalX - sp.x);
      const power = clamp(0.5 + d / 700, 0.55, 0.95);
      shootBall(state, taker, power, aimY !== undefined ? aimY : cy + (Math.random() * 80 - 40));
      events.push({ type: "kick" });
      return true;
    }
    const mates = outfielders(state, sp.team).filter((p) => p.id !== taker.id);
    const target = mates.sort((a, b) => (b.x - a.x) * dir - 0)[0] || mates[0];
    shortPass(state, taker, target);
    events.push({ type: "kick" });
    return true;
  }
  if (sp.type === "goalkick") {
    const mates = outfielders(state, sp.team);
    const target = mates.sort((a, b) => (b.x - a.x) * dir)[0] || mates[0];
    kickBall(state, taker, target.x + dir * 60, target.y, 560, 150, 0);
    markPass(state, taker);
    state.stats.passes[sp.team]++;
    events.push({ type: "kick" });
    return true;
  }
  return false;
}
export function deliverPenalty(state, power, aimY, events) {
  const sp = state.setPiece;
  if (!sp || sp.type !== "penalty" || sp.phase !== "ready") return false;
  const taker = playerById(state, sp.takerId);
  const keeper = keeperOf(state, sp.team === "home" ? "away" : "home");
  giveBall(state, taker);
  shootBall(state, taker, clamp(power, 0.3, 1), aimY, { penalty: true });
  state.ball.penaltyShot = true;
  if (sp.team === "away") {
    keeper.diveDir = sp.diveChoice || 0;
    if (keeper.diveDir !== 0) keeper.diveT = 0.55;
  } else if (keeper.diveT <= 0) {
    const read = Math.random() < 0.3 + state.difficulty.keeper * 0.18;
    if (Math.abs(aimY - goalCenterY()) < 20 && Math.random() < 0.55) {
      keeper.diveDir = 0;
      keeper.diveT = 0;
    } else {
      keeper.diveDir = read ? (Math.sign(aimY - keeper.y) || 1) : (Math.random() < 0.5 ? -1 : 1);
      keeper.diveT = 0.55;
    }
  }
  sp.phase = "shot";
  sp.t = 0;
  events.push({ type: "kick" });
  return true;
}
export function stepRestart(state, dt, events) {
  const sp = state.setPiece;
  if (!sp) { state.mode = "playing"; return; }
  sp.t += dt;
  for (const p of state.players) {
    if (p.sentOff) continue;
    if (p.spTarget) {
      const dx = p.spTarget.x - p.x, dy = p.spTarget.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d > 8) movePlayer(state, p, dx, dy, dt, d > 120);
      else movePlayer(state, p, 0, 0, dt, false);
    }
    if (p.kickT > 0) p.kickT -= dt;
    if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
    if (p.diveT > 0) p.diveT -= dt;
  }
  const setupSeconds = sp.type === "corner" ? 2.4 : sp.type === "freekick" || sp.type === "penalty" ? 1.6 : 0.9;
  if (sp.phase === "setup" && sp.t > setupSeconds) { sp.phase = "ready"; sp.t = 0; }
  if (sp.phase === "ready") {
    if (sp.type === "penalty") {
      if (sp.team === "away" && sp.t > 1.25) {
        const cy = goalCenterY();
        const taker = playerById(state, sp.takerId);
        const zones = [-56, -30, 30, 56];
        const aimY = cy + zones[Math.floor(Math.random() * zones.length)] + (Math.random() * 16 - 8);
        deliverPenalty(state, 0.6 + Math.random() * 0.3, aimY, events);
        void taker;
      } else if (sp.team === "home" && sp.t > 9) {
        deliverPenalty(state, 0.72, sp.aimY, events);
      }
    } else if (sp.team === "away" && sp.t > 1.3) {
      deliverSetPiece(state, defaultSetPieceChoice(state, sp), events);
    } else if (sp.team === "home" && sp.t > 8) {
      deliverSetPiece(state, defaultSetPieceChoice(state, sp), events);
    }
  }
  if (sp.phase === "shot") {
    const keeper = keeperOf(state, sp.team === "home" ? "away" : "home");
    if (keeper.diveT > 0 && keeper.diveDir !== 0) {
      keeper.y = clamp(keeper.y + keeper.diveDir * 150 * dt, goalCenterY() - 110, goalCenterY() + 110);
      keeper.facing = keeper.diveDir > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    stepBall(state, dt, events);
    if (state.mode === "celebration") return;
    const b = state.ball;
    if (b.owner) {
      const owner = playerById(state, b.owner);
      if (owner && owner.role === "GK") {
        state.setPiece = null;
        state.mode = "playing";
        for (const p of state.players) p.spTarget = null;
      }
    } else if (sp.t > 1.7 || b.x < PITCH.x - 2 || b.x > PITCH.x + PITCH.w + 2) {
      const defending = sp.team === "home" ? "away" : "home";
      const gx = defending === "home" ? PITCH.x + 40 : PITCH.x + PITCH.w - 40;
      startSetPiece(state, "goalkick", defending, gx, goalCenterY(), events);
    }
  }
  stepClock(state, dt, events);
}
export function resolveCross(state, dt, events) {
  const b = state.ball;
  const cross = b.cross;
  cross.t += dt;
  const nearTarget = dist(b, cross) < 52;
  if (!nearTarget && cross.t < 1.7) return;
  b.cross = null;
  const cy = goalCenterY();
  const keeper = keeperOf(state, cross.team === "home" ? "away" : "home");
  const attackers = outfielders(state, cross.team).filter((p) => p.id !== cross.takerId && dist(p, cross) < 105);
  const defenders = outfielders(state, cross.team === "home" ? "away" : "home").filter((p) => dist(p, cross) < 105);
  const keeperDist = dist(keeper, cross);
  if (keeperDist < 58 && Math.random() < 0.42 * keeper.saveSkill + 0.12) {
    state.stats.saves[keeper.team]++;
    keeper.saves++;
    events.push({ type: "claim", team: keeper.team, keeper: keeper.name });
    giveBall(state, keeper);
    return;
  }
  const attacker = attackers.sort((a, b2) => dist(a, cross) - dist(b2, cross))[0];
  const defender = defenders.sort((a, b2) => dist(a, cross) - dist(b2, cross))[0];
  // Both duelists leave the ground for the header contest.
  if (attacker) attacker.jumpT = 0.5;
  if (defender) defender.jumpT = 0.5;
  if (attacker) {
    const headerChance = clamp(0.34 + attacker.rating.shot / 260 - defenders.length * 0.07, 0.12, 0.72);
    if (Math.random() < headerChance) {
      b.x = attacker.x; b.y = attacker.y; b.z = 26;
      giveBall(state, attacker);
      shootBall(state, attacker, 0.5 + Math.random() * 0.3, cy + (Math.random() * 90 - 45), { header: true });
      events.push({ type: "header", team: cross.team, player: attacker.name });
      return;
    }
  }
  if (defender) {
    b.x = defender.x; b.y = defender.y;
    giveBall(state, defender);
    const dir = defender.team === "home" ? 1 : -1;
    kickBall(state, defender, defender.x + dir * 320, defender.y + (Math.random() * 240 - 120), 620, 170, 0);
    events.push({ type: "clearance", team: defender.team, player: defender.name });
    return;
  }
  if (attacker) giveBall(state, attacker);
}
export function makeSubstitution(state, events) {
  if (state.subsUsed >= MATCH.maxSubs) return false;
  const bench = state.bench.filter((p) => !p.usedSub);
  if (!bench.length) return false;
  const onPitch = outfielders(state, "home");
  if (!onPitch.length) return false;
  const active = activePlayer(state);
  let out = active && active.role !== "GK" && active.stamina < 42 ? active : null;
  if (!out) out = [...onPitch].sort((a, b) => a.stamina - b.stamina)[0];
  const incoming = [...bench].sort((a, b) => (b.rating.pace + b.rating.shot + b.rating.pass) - (a.rating.pace + a.rating.shot + a.rating.pass))[0];
  incoming.usedSub = true;
  incoming.onBench = false;
  incoming.index = out.index;
  incoming.role = out.role;
  incoming.homeX = out.homeX; incoming.homeY = out.homeY;
  incoming.x = out.x; incoming.y = out.y;
  incoming.stamina = 100;
  incoming.facing = out.facing;
  const hadBall = out.hasBall;
  out.onBench = true;
  out.hasBall = false;
  out.x = PITCH.x + 120 + state.subsUsed * 90;
  out.y = PITCH.y + PITCH.h + 36;
  state.players = state.players.filter((p) => p.id !== out.id);
  state.players.push(incoming);
  state.bench = state.bench.filter((p) => p.id !== incoming.id);
  state.bench.push(out);
  state.subsUsed++;
  if (hadBall) giveBall(state, incoming);
  if (state.activeId === out.id) state.activeId = incoming.id;
  events.push({ type: "sub", team: "home", player: incoming.name, out: out.name });
  return true;
}
export function stepClock(state, dt, events) {
  if (state.kickoffGrace > 0) state.kickoffGrace -= dt;
  const speed = (MATCH.matchMinutes * 60) / MATCH.realSeconds;
  state.clock += dt * speed;
  state.stats.possessionTime[state.possessionTeam] += dt;
  if (!state.lateDramaShown && state.clock >= 75 * 60) {
    state.lateDramaShown = true;
    events.push({ type: "lateDrama" });
  }
  if (state.half === 1 && state.clock >= MATCH.halfMinute * 60) {
    state.setPiece = null;
    state.mode = "halftime";
    state.halfTimeT = MATCH.halfTimeSeconds;
    state.half = 2;
    events.push({ type: "halftime" });
    return;
  }
  if (state.clock >= MATCH.matchMinutes * 60) {
    state.clock = MATCH.matchMinutes * 60;
    finishMatch(state, events);
  }
}
export function finishMatch(state, events) {
  state.setPiece = null;
  if (state.leagueMatch && state.score.home === state.score.away) {
    startShootout(state, events);
    return;
  }
  state.mode = "fulltime";
  const winner = state.score.home > state.score.away ? "home" : state.score.away > state.score.home ? "away" : "draw";
  events.push({ type: "fulltime", winner });
}
export function startShootout(state, events) {
  state.mode = "shootout";
  state.shootout = {
    round: 1, turn: "home", phase: "setup", t: 0,
    home: [], away: [], aimY: goalCenterY(), diveChoice: 0,
    shoot: false, power: 0.7, scored: null, saved: false, winner: null, result: "",
  };
  events.push({ type: "shootoutStart" });
  setupShootoutKick(state);
}
export function shootoutTaker(state, team) {
  const so = state.shootout;
  const kicks = team === "home" ? so.home : so.away;
  const order = [...outfielders(state, team)].sort((a, b) => b.rating.shot - a.rating.shot);
  if (!order.length) return keeperOf(state, team);
  return order[kicks.length % order.length];
}
export function setupShootoutKick(state) {
  const so = state.shootout;
  const cy = goalCenterY();
  const team = so.turn;
  const taker = shootoutTaker(state, team);
  const keeper = keeperOf(state, team === "home" ? "away" : "home");
  const goalX = team === "home" ? PITCH.x + PITCH.w : PITCH.x;
  const dir = team === "home" ? 1 : -1;
  for (const p of state.players) {
    if (p.sentOff) continue;
    p.spTarget = null;
    if (p.id === taker.id) { p.x = goalX - dir * BOX.spot; p.y = cy; p.facing = dir === 1 ? 0 : Math.PI; }
    else if (p.id === keeper.id) { p.x = goalX - dir * 16; p.y = cy; p.diveT = 0; }
    else { p.x = PITCH.x + PITCH.w / 2 + (p.index - 2) * 46; p.y = cy + (p.team === "home" ? -120 : 120); }
  }
  state.ball = createBall();
  giveBall(state, taker);
  so.aimY = cy;
  so.diveChoice = 0;
  so.shoot = false;
  so.scored = null;
  so.saved = false;
  so.phase = team === "home" ? "aim" : "windup";
  so.t = 0;
  if (team === "home") state.activeId = taker.id;
}
export function shootoutShoot(state, power, aimY, events) {
  const so = state.shootout;
  const taker = shootoutTaker(state, so.turn);
  const keeper = keeperOf(state, so.turn === "home" ? "away" : "home");
  giveBall(state, taker);
  shootBall(state, taker, clamp(power, 0.3, 1), aimY, { penalty: true });
  state.ball.penaltyShot = true;
  if (so.turn === "away") {
    keeper.diveDir = so.diveChoice || 0;
    if (keeper.diveDir !== 0) keeper.diveT = 0.55;
  } else {
    const readProb = 0.22 + state.difficulty.keeper * 0.2;
    const side = Math.sign(aimY - keeper.y) || 1;
    if (Math.abs(aimY - goalCenterY()) < 20 && Math.random() < 0.55) {
      keeper.diveDir = 0;
      keeper.diveT = 0;
    } else {
      keeper.diveDir = Math.random() < readProb ? side : (Math.random() < 0.5 ? -1 : 1);
      keeper.diveT = 0.55;
    }
  }
  so.phase = "shot";
  so.t = 0;
  events.push({ type: "kick" });
}
export function shootoutDecided(so) {
  const h = so.home.filter(Boolean).length;
  const a = so.away.filter(Boolean).length;
  const hTaken = so.home.length, aTaken = so.away.length;
  if (hTaken >= 12 && aTaken >= 12) return h >= a ? "home" : "away";
  if (hTaken <= 5 && aTaken <= 5) {
    const hLeft = 5 - hTaken, aLeft = 5 - aTaken;
    if (h > a + aLeft) return "home";
    if (a > h + hLeft) return "away";
    if (hTaken === 5 && aTaken === 5 && h !== a) return h > a ? "home" : "away";
    return null;
  }
  if (hTaken === aTaken && h !== a) return h > a ? "home" : "away";
  return null;
}
export function stepShootout(state, dt, events) {
  const so = state.shootout;
  if (!so) return;
  so.t += dt;
  const keeper = keeperOf(state, so.turn === "home" ? "away" : "home");
  if (keeper.diveT > 0) {
    keeper.diveT -= dt;
    keeper.y = clamp(keeper.y + keeper.diveDir * 150 * dt, goalCenterY() - 110, goalCenterY() + 110);
    keeper.facing = keeper.diveDir > 0 ? Math.PI / 2 : -Math.PI / 2;
  }
  if (so.phase === "aim") {
    if (so.shoot) shootoutShoot(state, so.power, so.aimY, events);
    else if (so.t > 10) shootoutShoot(state, 0.7, so.aimY, events);
  } else if (so.phase === "windup") {
    if (so.t > 1.25) {
      const cy = goalCenterY();
      const zones = [-58, -32, 32, 58];
      const taker = shootoutTaker(state, "away");
      const spread = (100 - taker.rating.shot) * 0.35 * (2 - state.difficulty.shotAcc);
      const aimY = cy + zones[Math.floor(Math.random() * zones.length)] + (Math.random() * 2 - 1) * spread;
      shootoutShoot(state, 0.58 + Math.random() * 0.34, aimY, events);
    }
  } else if (so.phase === "shot") {
    stepBall(state, dt, events);
    const b = state.ball;
    const crossed = b.x < PITCH.x - 2 || b.x > PITCH.x + PITCH.w + 2;
    if (so.scored === true || so.saved || crossed || so.t > 1.9) {
      const scored = so.scored === true;
      const taker = shootoutTaker(state, so.turn);
      (so.turn === "home" ? so.home : so.away).push(scored);
      so.result = scored ? "GOAL" : so.saved ? "SAVED" : "MISSED";
      events.push({ type: "shootoutKick", team: so.turn, scored, player: taker.name });
      so.phase = "result";
      so.t = 0;
    }
  } else if (so.phase === "result" && so.t > 1.25) {
    const winner = shootoutDecided(so);
    if (winner) {
      so.winner = winner;
      state.mode = "fulltime";
      events.push({ type: "shootoutDone", winner });
      events.push({ type: "fulltime", winner: "draw" });
      return;
    }
    if (so.turn === "home") so.turn = "away";
    else { so.turn = "home"; so.round++; }
    setupShootoutKick(state);
  }
}
export function possessionPercent(state) {
  const h = state.stats.possessionTime.home, a = state.stats.possessionTime.away;
  const total = Math.max(1, h + a);
  return { home: Math.round((h / total) * 100), away: Math.round((a / total) * 100) };
}
export function passAccuracy(state, team) {
  const attempted = state.stats.passes[team];
  if (!attempted) return 0;
  return Math.round((state.stats.passesCompleted[team] / attempted) * 100);
}
export function manOfMatch(state) {
  let best = null, bestScore = -1;
  for (const p of state.players) {
    const score = p.goals * 3 + p.assists * 2 + p.saves * 0.8 + p.tacklesWon * 0.35 + p.passesMade * 0.06;
    if (score > bestScore) { bestScore = score; best = p; }
  }
  return best;
}
export function startPenaltyPractice(state) {
  state.leagueMatch = false;
  state.mode = "penalty";
  state.penalty = { round: 1, scored: 0, aimY: goalCenterY(), phase: "aim", t: 0, result: "" };
  resetKickoff(state, "home");
  const fw = state.players.find((p) => p.id === "home-4") || kickoffTaker(state, "home");
  const spot = pitchPoint(0.82, 0.5);
  fw.x = spot.x; fw.y = spot.y; fw.facing = 0;
  giveBall(state, fw);
  state.activeId = fw.id;
}
export function stepPenalty(state, dt, events) {
  const pen = state.penalty;
  if (!pen) return;
  pen.t += dt;
  if (pen.phase === "shot") {
    stepBall(state, dt, events);
    if (state.mode === "celebration") { pen.scored++; pen.result = "GOAL"; pen.phase = "result"; pen.t = 0; state.mode = "penalty"; }
    else if (pen.t > 1.6) { pen.result = "SAVED / WIDE"; pen.phase = "result"; pen.t = 0; }
  } else if (pen.phase === "result" && pen.t > 1.4) {
    pen.round++;
    if (pen.round > 5) { state.mode = "fulltime"; state.message = `Penalty practice: ${pen.scored}/5`; events.push({ type: "fulltime", winner: "draw" }); }
    else startPenaltyPracticeRound(state);
  }
}
export function startPenaltyPracticeRound(state) {
  const keep = state.penalty;
  startPenaltyPractice(state);
  state.penalty.round = keep.round; state.penalty.scored = keep.scored;
}
export function penaltyShoot(state, power, events) {
  const pen = state.penalty;
  if (!pen || pen.phase !== "aim") return;
  const fw = activePlayer(state);
  shootBall(state, fw, power, pen.aimY);
  pen.phase = "shot"; pen.t = 0;
  events.push({ type: "kick" });
}
