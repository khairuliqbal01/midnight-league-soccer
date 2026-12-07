// Match world: players, ball physics, clock, goals, stamina and statistics.
import { BALL, FORMATION_AWAY, FORMATION_HOME, GOAL, HOME_NAMES, AWAY_NAMES, MATCH, PALETTE, PASS, PITCH, PLAYER, SHOT, clamp, dist, pitchPoint } from "./config.js";

export function createPlayer(team, index, spot) {
  const home = pitchPoint(spot.x, spot.y);
  return {
    id: `${team}-${index}`,
    team,
    index,
    role: spot.role,
    name: team === "home" ? HOME_NAMES[index] : AWAY_NAMES[index],
    x: home.x, y: home.y, homeX: home.x, homeY: home.y,
    vx: 0, vy: 0, facing: team === "home" ? 0 : Math.PI,
    stamina: 100, sprinting: false, hasBall: false,
    diveT: 0, diveDir: 0, kickT: 0, tackleCooldown: 0, runPhase: Math.random() * 6.28,
    skin: PALETTE.skin[index % PALETTE.skin.length],
    goals: 0,
  };
}
export function createBall() {
  const c = pitchPoint(0.5, 0.5);
  return { x: c.x, y: c.y, vx: 0, vy: 0, z: 0, vz: 0, spin: 0, owner: null, lastTouch: null, trail: [], shotBy: null, shotPower: 0, through: null };
}
export function createMatch() {
  const state = {
    mode: "menu",
    players: [],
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
    stats: freshStats(),
    possessionTeam: "home",
    lastScorer: "",
    penalty: null,
    paused: false,
    time: 0,
    shotStage: "",
  };
  for (let i = 0; i < 5; i++) state.players.push(createPlayer("home", i, FORMATION_HOME[i]));
  for (let i = 0; i < 5; i++) state.players.push(createPlayer("away", i, FORMATION_AWAY[i]));
  resetKickoff(state, "home");
  return state;
}
export function freshStats() {
  return {
    shots: { home: 0, away: 0 },
    onTarget: { home: 0, away: 0 },
    passes: { home: 0, away: 0 },
    saves: { home: 0, away: 0 },
    possessionTime: { home: 0, away: 0 },
    tackles: { home: 0, away: 0 },
  };
}
export function playerById(state, id) {
  return state.players.find((p) => p.id === id) || null;
}
export function activePlayer(state) {
  return playerById(state, state.activeId) || state.players[4];
}
export function teamPlayers(state, team) {
  return state.players.filter((p) => p.team === team);
}
export function keeperOf(state, team) {
  return state.players.find((p) => p.team === team && p.role === "GK");
}
export function resetKickoff(state, teamWithBall) {
  for (const p of state.players) {
    const spot = p.team === "home" ? FORMATION_HOME[p.index] : FORMATION_AWAY[p.index];
    const home = pitchPoint(spot.x, spot.y);
    p.homeX = home.x; p.homeY = home.y;
    p.x = home.x; p.y = home.y; p.vx = 0; p.vy = 0; p.hasBall = false; p.diveT = 0; p.kickT = 0;
  }
  const c = pitchPoint(0.5, 0.5);
  const taker = state.players.find((p) => p.team === teamWithBall && p.role === "FW");
  taker.x = c.x + (teamWithBall === "home" ? -14 : 14); taker.y = c.y;
  const support = state.players.find((p) => p.team === teamWithBall && p.role === "MF");
  support.x = c.x + (teamWithBall === "home" ? -90 : 90); support.y = c.y + 54;
  state.ball = createBall();
  giveBall(state, taker);
  state.kickoffGrace = 1.6;
  state.charge = 0; state.charging = false;
  if (teamWithBall === "home") state.activeId = taker.id;
}
export function giveBall(state, player) {
  for (const p of state.players) p.hasBall = false;
  player.hasBall = true;
  state.ball.owner = player.id;
  state.ball.shotBy = null; state.ball.shotPower = 0; state.ball.through = null;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0; state.ball.spin = 0;
  state.ball.lastTouch = player.team;
  state.possessionTeam = player.team;
  placeBallAtFeet(state, player);
}
export function placeBallAtFeet(state, player) {
  state.ball.x = player.x + Math.cos(player.facing) * BALL.dribbleOffset;
  state.ball.y = player.y + Math.sin(player.facing) * BALL.dribbleOffset;
}
export function movePlayer(state, player, dx, dy, dt, sprint) {
  const len = Math.hypot(dx, dy);
  if (len < 0.01) { player.vx = 0; player.vy = 0; player.sprinting = false; regenStamina(player, dt, false); return; }
  const tired = player.stamina < 18 ? 0.62 : player.stamina < 45 ? 0.82 : 1;
  const base = player.team === "home" && player.id === state.activeId ? PLAYER.walkSpeed : PLAYER.aiSpeed;
  const sprintBase = player.team === "home" && player.id === state.activeId ? PLAYER.sprintSpeed : PLAYER.aiSprintSpeed;
  const canSprint = sprint && player.stamina > 2;
  const speed = (canSprint ? sprintBase : base) * tired * (player.role === "GK" ? 1.15 : 1);
  player.vx = (dx / len) * speed;
  player.vy = (dy / len) * speed;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.facing = Math.atan2(dy, dx);
  player.sprinting = canSprint;
  player.runPhase += dt * (canSprint ? 13 : 9);
  if (canSprint) player.stamina = clamp(player.stamina - PLAYER.staminaDrain * dt, 0, 100);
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
}
export function shortPass(state, player, target) {
  if (!target) return false;
  const lead = 0.22;
  kickBall(state, player, target.x + target.vx * lead, target.y + target.vy * lead, PASS.shortSpeed, 0, 0);
  state.ball.through = null;
  state.stats.passes[player.team]++;
  return true;
}
export function throughBall(state, player, target, aimPoint) {
  if (!target) return false;
  const dir = player.team === "home" ? 1 : -1;
  const tx = aimPoint ? aimPoint.x : clamp(target.x + dir * 150 + target.vx * PASS.leadSeconds, PITCH.x + 30, PITCH.x + PITCH.w - 30);
  const ty = aimPoint ? aimPoint.y : clamp(target.y + target.vy * PASS.leadSeconds, PITCH.y + 30, PITCH.y + PITCH.h - 30);
  kickBall(state, player, tx, ty, PASS.throughSpeed, 0, 0);
  state.ball.through = { x: tx, y: ty, receiverId: target.id, t: 0 };
  state.stats.passes[player.team]++;
  return true;
}
export function shootBall(state, player, power, aimY) {
  const goalX = player.team === "home" ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = aimY !== undefined ? aimY : PITCH.y + PITCH.h / 2 + (Math.random() * 70 - 35);
  const speed = SHOT.minSpeed + (SHOT.maxSpeed - SHOT.minSpeed) * clamp(power, 0, 1);
  const curve = clamp(Math.sin(player.facing) * 0.6 + (player.vy / 320), -1, 1) * SHOT.curve * (0.4 + power * 0.6);
  kickBall(state, player, goalX, goalY, speed, SHOT.lift * (0.35 + power * 0.85), curve);
  state.ball.shotBy = player.id;
  state.ball.shotPower = power;
  state.stats.shots[player.team]++;
  return true;
}
export function stepBall(state, dt, events) {
  const b = state.ball;
  b.trail.push({ x: b.x, y: b.y, z: b.z });
  if (b.trail.length > 14) b.trail.shift();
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
  const drag = Math.pow(BALL.friction, dt);
  if (b.z === 0) { b.vx *= drag; b.vy *= drag; }
  if (b.through) b.through.t += dt;
  bouncePosts(state, events);
  checkGoal(state, events);
  if (state.mode !== "playing") return;
  keepBallInPlay(state, events);
  tryCollectBall(state, events);
}
export function bouncePosts(state, events) {
  const b = state.ball;
  const cy = PITCH.y + PITCH.h / 2;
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
      events.push({ type: "post" });
    }
  }
}
export function checkGoal(state, events) {
  if (state.mode !== "playing" && state.mode !== "penalty") return;
  const b = state.ball;
  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(b.y - cy) < GOAL.mouth / 2 - 4 && b.z < GOAL.barHeight;
  if (!inMouth) return;
  if (b.x >= PITCH.x + PITCH.w - 2) scoreGoal(state, "home", events);
  else if (b.x <= PITCH.x + 2) scoreGoal(state, "away", events);
}
export function scoreGoal(state, team, events) {
  if (state.mode !== "penalty") state.score[team]++;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0; state.ball.spin = 0;
  const scorer = state.ball.shotBy ? playerById(state, state.ball.shotBy) : null;
  if (scorer) scorer.goals++;
  state.lastScorer = scorer ? scorer.name : (team === "home" ? "Midnight" : "Visitors");
  if (state.ball.shotBy) state.stats.onTarget[team]++;
  state.mode = "celebration";
  state.celebrationT = MATCH.celebrationSeconds;
  state.crowdEnergy = 1;
  spawnConfetti(state, team);
  events.push({ type: "goal", team, scorer: state.lastScorer });
}
export function spawnConfetti(state, team) {
  const colors = team === "home" ? ["#f7c948", "#ffffff", "#ffd166", "#19b8a6"] : ["#19b8a6", "#ffffff", "#b388ff", "#f7c948"];
  for (let i = 0; i < 130; i++) {
    state.confetti.push({
      x: 120 + Math.random() * 1040, y: 70 + Math.random() * 90,
      vx: Math.random() * 90 - 45, vy: 70 + Math.random() * 170,
      size: 4 + Math.random() * 7, rot: Math.random() * 6.28, vr: Math.random() * 8 - 4,
      color: colors[i % colors.length], life: 2.4 + Math.random(),
    });
  }
}
export function keepBallInPlay(state, events) {
  const b = state.ball;
  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(b.y - cy) < GOAL.mouth / 2;
  if (b.y < PITCH.y + BALL.radius) { b.y = PITCH.y + BALL.radius; b.vy = Math.abs(b.vy) * 0.55; events.push({ type: "throwin" }); }
  if (b.y > PITCH.y + PITCH.h - BALL.radius) { b.y = PITCH.y + PITCH.h - BALL.radius; b.vy = -Math.abs(b.vy) * 0.55; events.push({ type: "throwin" }); }
  if (!inMouth && b.x < PITCH.x + BALL.radius) { b.x = PITCH.x + BALL.radius; b.vx = Math.abs(b.vx) * 0.5; events.push({ type: "goalkick", team: "home" }); }
  if (!inMouth && b.x > PITCH.x + PITCH.w - BALL.radius) { b.x = PITCH.x + PITCH.w - BALL.radius; b.vx = -Math.abs(b.vx) * 0.5; events.push({ type: "goalkick", team: "away" }); }
  if (inMouth) {
    if (b.x < PITCH.x - GOAL.depth) { b.x = PITCH.x - GOAL.depth; b.vx = 0; }
    if (b.x > PITCH.x + PITCH.w + GOAL.depth) { b.x = PITCH.x + PITCH.w + GOAL.depth; b.vx = 0; }
  }
}
export function tryCollectBall(state, events) {
  const b = state.ball;
  const speed = Math.hypot(b.vx, b.vy);
  let best = null, bestD = 1e9;
  for (const p of state.players) {
    const d = dist(p, b);
    const range = p.role === "GK" ? PLAYER.controlRange + 16 + (p.diveT > 0 ? 18 : 0) : PLAYER.controlRange;
    if (d < range && b.z < 34 && d < bestD) { best = p; bestD = d; }
  }
  if (!best) return;
  if (best.role === "GK" && b.shotBy && playerById(state, b.shotBy)?.team !== best.team) {
    const saveChance = clamp(0.9 - b.shotPower * 0.32 - bestD * 0.004, 0.25, 0.92);
    if (Math.random() < saveChance) {
      state.stats.saves[best.team]++;
      state.stats.onTarget[playerById(state, b.shotBy).team]++;
      events.push({ type: "save", keeper: best.name });
      giveBall(state, best);
      return;
    }
    b.vx *= 0.55; b.vy *= 0.55;
    return;
  }
  if (speed > 620 && best.role !== "GK") { b.vx *= 0.45; b.vy *= 0.45; return; }
  giveBall(state, best);
  events.push({ type: "collect", player: best.id });
}
export function tryTackle(state, tackler, events) {
  const b = state.ball;
  if (!b.owner) return false;
  if (state.kickoffGrace > 0) return false;
  if (tackler.tackleCooldown > 0) return false;
  const owner = playerById(state, b.owner);
  if (!owner || owner.team === tackler.team) return false;
  if (dist(tackler, owner) > PLAYER.tackleRange + 8) return false;
  tackler.tackleCooldown = 0.95;
  const chance = owner.sprinting ? 0.25 : 0.38;
  if (Math.random() < chance) {
    state.stats.tackles[tackler.team]++;
    giveBall(state, tackler);
    events.push({ type: "tackle", player: tackler.id });
    return true;
  }
  tackler.stamina = clamp(tackler.stamina - 6, 0, 100);
  return false;
}
export function stepClock(state, dt, events) {
  if (state.kickoffGrace > 0) state.kickoffGrace -= dt;
  const speed = (MATCH.matchMinutes * 60) / MATCH.realSeconds;
  state.clock += dt * speed;
  state.stats.possessionTime[state.possessionTeam] += dt;
  if (state.half === 1 && state.clock >= MATCH.halfMinute * 60) {
    state.mode = "halftime";
    state.halfTimeT = MATCH.halfTimeSeconds;
    state.half = 2;
    events.push({ type: "halftime" });
  }
  if (state.clock >= MATCH.matchMinutes * 60) {
    state.clock = MATCH.matchMinutes * 60;
    state.mode = "fulltime";
    events.push({ type: "fulltime" });
  }
}
export function possessionPercent(state) {
  const h = state.stats.possessionTime.home, a = state.stats.possessionTime.away;
  const total = Math.max(1, h + a);
  return { home: Math.round((h / total) * 100), away: Math.round((a / total) * 100) };
}
export function startPenaltyPractice(state) {
  state.mode = "penalty";
  state.penalty = { round: 1, scored: 0, aimY: PITCH.y + PITCH.h / 2, phase: "aim", t: 0, result: "" };
  resetKickoff(state, "home");
  const fw = state.players.find((p) => p.id === "home-4");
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
    if (pen.round > 5) { state.mode = "fulltime"; state.message = `Penalty practice: ${pen.scored}/5`; events.push({ type: "fulltime" }); }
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
