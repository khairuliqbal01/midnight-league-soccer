// Deterministic screenshot stages: ?shot=cover|goal|through|fulltime freezes a readable match moment.
import { PITCH, pitchPoint } from "./config.js";
import { giveBall, playerById, spawnConfetti } from "./world.js";

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot") || "";
  const map = { start: "cover", play: "cover", end: "fulltime", cover: "cover", goal: "goal", through: "through", fulltime: "fulltime" };
  return map[shot] || "";
}
export function place(state, id, nx, ny, facing) {
  const p = playerById(state, id);
  const point = pitchPoint(nx, ny);
  p.x = point.x; p.y = point.y; p.vx = 0; p.vy = 0;
  if (facing !== undefined) p.facing = facing;
  return p;
}
export function stageAttackShape(state) {
  place(state, "home-0", 0.05, 0.50, 0);
  place(state, "home-1", 0.30, 0.22, 0.2);
  place(state, "home-2", 0.32, 0.78, -0.2);
  place(state, "home-3", 0.60, 0.42, 0.1);
  place(state, "home-4", 0.74, 0.52, 0);
  place(state, "away-0", 0.93, 0.48, Math.PI);
  place(state, "away-1", 0.80, 0.36, Math.PI - 0.3);
  place(state, "away-2", 0.78, 0.72, Math.PI + 0.3);
  place(state, "away-3", 0.66, 0.58, Math.PI);
  place(state, "away-4", 0.50, 0.64, Math.PI + 0.2);
}
export function applyShotStage(state, shot) {
  if (!shot) return false;
  state.shotStage = shot;
  state.mode = "playing";
  state.paused = false;
  state.confetti = [];
  if (shot === "cover") {
    state.score = { home: 2, away: 1 };
    state.clock = 78 * 60 + 24;
    state.half = 2;
    stageAttackShape(state);
    const fw = playerById(state, "home-4");
    fw.stamina = 72;
    giveBall(state, fw);
    state.activeId = fw.id;
    state.stats.shots = { home: 9, away: 6 };
    state.stats.onTarget = { home: 5, away: 3 };
    state.stats.passes = { home: 64, away: 48 };
    state.stats.saves = { home: 2, away: 3 };
    state.stats.possessionTime = { home: 118, away: 84 };
    state.message = "Through ball is on: press C into the space";
    state.messageT = 999;
    state.crowdEnergy = 0.45;
  } else if (shot === "goal") {
    state.score = { home: 3, away: 1 };
    state.clock = 78 * 60 + 31;
    state.half = 2;
    stageAttackShape(state);
    place(state, "home-4", 0.86, 0.47, 0);
    place(state, "away-0", 0.94, 0.62, Math.PI);
    const keeper = playerById(state, "away-0");
    keeper.diveT = 0.5; keeper.diveDir = 1;
    state.ball.owner = null;
    for (const p of state.players) p.hasBall = false;
    state.ball.x = PITCH.x + PITCH.w + 12;
    state.ball.y = PITCH.y + PITCH.h / 2 - 18;
    state.ball.z = 10; state.ball.vx = 0; state.ball.vy = 0;
    state.ball.shotBy = "home-4";
    state.lastScorer = "Dimas";
    state.mode = "celebration";
    state.celebrationT = 999;
    state.crowdEnergy = 1;
    spawnConfetti(state, "home");
    for (const c of state.confetti) { c.y = 90 + Math.random() * 260; c.life = 999; }
    state.stats.shots = { home: 10, away: 6 };
    state.stats.onTarget = { home: 6, away: 3 };
    state.stats.passes = { home: 66, away: 48 };
    state.stats.saves = { home: 2, away: 3 };
    state.stats.possessionTime = { home: 120, away: 84 };
  } else if (shot === "through") {
    state.score = { home: 1, away: 1 };
    state.clock = 63 * 60 + 10;
    state.half = 2;
    stageAttackShape(state);
    place(state, "home-3", 0.58, 0.44, 0.15);
    place(state, "home-4", 0.72, 0.34, -0.15);
    place(state, "away-0", 0.90, 0.44, Math.PI);
    place(state, "away-1", 0.70, 0.58, Math.PI);
    const runner = playerById(state, "home-4");
    runner.stamina = 58; runner.sprinting = true; runner.vx = 260; runner.vy = -40;
    for (const p of state.players) p.hasBall = false;
    state.ball.owner = null;
    const from = pitchPoint(0.62, 0.42);
    const to = pitchPoint(0.84, 0.32);
    state.ball.x = from.x; state.ball.y = from.y; state.ball.z = 0;
    state.ball.vx = 430; state.ball.vy = -90;
    state.ball.through = { x: to.x, y: to.y, receiverId: runner.id, t: 0 };
    state.activeId = runner.id;
    state.message = "Through ball into space — keeper is coming out";
    state.messageT = 999;
    state.crowdEnergy = 0.5;
    state.stats.shots = { home: 6, away: 5 };
    state.stats.onTarget = { home: 3, away: 2 };
    state.stats.passes = { home: 48, away: 40 };
    state.stats.saves = { home: 1, away: 2 };
    state.stats.possessionTime = { home: 88, away: 76 };
  } else if (shot === "fulltime") {
    state.score = { home: 3, away: 2 };
    state.clock = 90 * 60;
    state.half = 2;
    stageAttackShape(state);
    const fw = playerById(state, "home-4");
    giveBall(state, fw);
    state.activeId = fw.id;
    state.mode = "fulltime";
    state.stats.shots = { home: 12, away: 9 };
    state.stats.onTarget = { home: 7, away: 5 };
    state.stats.passes = { home: 82, away: 64 };
    state.stats.saves = { home: 3, away: 4 };
    state.stats.tackles = { home: 11, away: 9 };
    state.stats.possessionTime = { home: 104, away: 76 };
    playerById(state, "home-4").goals = 2;
    playerById(state, "home-3").goals = 1;
    playerById(state, "away-4").goals = 2;
    state.crowdEnergy = 0.8;
  }
  return true;
}
export function stepShotStage(state, dt) {
  state.time += dt;
  if (state.shotStage === "goal") {
    for (const c of state.confetti) {
      c.x += c.vx * dt * 0.25; c.y += c.vy * dt * 0.25; c.rot += c.vr * dt;
      if (c.y > 560) c.y = 90;
    }
  }
  if (state.shotStage === "through") {
    const runner = playerById(state, "home-4");
    runner.runPhase += dt * 12;
  }
  if (state.shotStage === "cover") {
    const fw = playerById(state, "home-4");
    fw.runPhase += dt * 4;
  }
}
