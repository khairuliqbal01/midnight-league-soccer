// Deterministic screenshot stages: ?shot=cover|corner|goal|fulltime freezes
// a readable league moment — a live attack with commentary and momentum, a
// corner about to be delivered, a goal celebration at the corner flag, and
// the full-time statistics and league table screen.
import { PITCH, goalCenterY, pitchPoint } from "./config.js";
import { applyFormation, createMatch, giveBall, playerById, spawnConfetti, startSetPiece } from "./world.js";
import { createLeague, recordMatch } from "./league.js";
import { pushCommentary } from "./commentary.js";

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot") || "";
  const map = { start: "cover", play: "cover", end: "fulltime", cover: "cover", corner: "corner", goal: "goal", through: "cover", fulltime: "fulltime" };
  return map[shot] || "";
}
export function stagedLeague() {
  const league = createLeague();
  recordMatch(league, 2, 0, null);
  return league;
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
export function richStats(state, home, away) {
  state.stats.shots = { home: home.shots, away: away.shots };
  state.stats.onTarget = { home: home.onTarget, away: away.onTarget };
  state.stats.passes = { home: home.passes, away: away.passes };
  state.stats.passesCompleted = { home: home.completed, away: away.completed };
  state.stats.saves = { home: home.saves, away: away.saves };
  state.stats.tackles = { home: home.tackles, away: away.tackles };
  state.stats.corners = { home: home.corners, away: away.corners };
  state.stats.fouls = { home: home.fouls, away: away.fouls };
  state.stats.yellow = { home: home.yellow, away: away.yellow };
  state.stats.possessionTime = { home: home.poss, away: away.poss };
}
export function applyShotStage(state, shot) {
  if (!shot) return false;
  const league = stagedLeague();
  const fresh = createMatch(league);
  Object.assign(state, fresh);
  state.shotStage = shot;
  state.mode = "playing";
  state.paused = false;
  state.confetti = [];
  const cy = goalCenterY();
  if (shot === "cover") {
    state.score = { home: 2, away: 1 };
    state.half = 2;
    applyFormation(state, "home", "attack");
    stageAttackShape(state);
    const fw = playerById(state, "home-4");
    fw.stamina = 72;
    playerById(state, "home-3").stamina = 64;
    playerById(state, "away-3").stamina = 58;
    playerById(state, "away-3").yellow = 1;
    giveBall(state, fw);
    state.activeId = fw.id;
    richStats(state,
      { shots: 9, onTarget: 5, passes: 64, completed: 51, saves: 2, tackles: 8, corners: 4, fouls: 3, yellow: 0, poss: 118 },
      { shots: 6, onTarget: 3, passes: 48, completed: 33, saves: 3, tackles: 7, corners: 2, fouls: 5, yellow: 1, poss: 84 });
    state.clock = 74 * 60 + 10;
    pushCommentary(state, "save", { keeper: "Raka" });
    state.clock = 76 * 60 + 40;
    pushCommentary(state, "corner", { team: "Midnight", player: "Arka" });
    state.clock = 78 * 60 + 24;
    pushCommentary(state, "passStreak", { team: "Midnight" });
    state.momentum = 38;
    state.message = "Through ball is on: press C into the space";
    state.messageT = 999;
    state.crowdEnergy = 0.5;
  } else if (shot === "corner") {
    state.score = { home: 2, away: 1 };
    state.clock = 81 * 60 + 12;
    state.half = 2;
    applyFormation(state, "home", "attack");
    stageAttackShape(state);
    richStats(state,
      { shots: 10, onTarget: 5, passes: 70, completed: 55, saves: 2, tackles: 9, corners: 5, fouls: 4, yellow: 0, poss: 124 },
      { shots: 6, onTarget: 3, passes: 50, completed: 34, saves: 3, tackles: 8, corners: 2, fouls: 6, yellow: 1, poss: 86 });
    const events = [];
    startSetPiece(state, "corner", "home", PITCH.x + PITCH.w - 16, PITCH.y + 16, events);
    for (const p of state.players) {
      if (p.spTarget) { p.x = p.spTarget.x; p.y = p.spTarget.y; }
    }
    state.setPiece.phase = "ready";
    state.setPiece.t = 0;
    state.setPiece.aimY = cy - 18;
    state.activeId = state.setPiece.takerId;
    pushCommentary(state, "corner", { team: "Midnight", player: playerById(state, state.setPiece.takerId).name });
    state.momentum = 45;
    state.crowdEnergy = 0.62;
  } else if (shot === "goal") {
    state.score = { home: 3, away: 1 };
    state.clock = 78 * 60 + 31;
    state.half = 2;
    applyFormation(state, "home", "attack");
    stageAttackShape(state);
    place(state, "home-4", 0.962, 0.07, -0.6);
    place(state, "home-3", 0.90, 0.16, -0.4);
    place(state, "home-2", 0.85, 0.10, -0.3);
    place(state, "away-0", 0.94, 0.62, Math.PI);
    const keeper = playerById(state, "away-0");
    keeper.diveT = 0.5; keeper.diveDir = 1;
    state.ball.owner = null;
    for (const p of state.players) p.hasBall = false;
    state.ball.x = PITCH.x + PITCH.w + 12;
    state.ball.y = cy - 18;
    state.ball.z = 10; state.ball.vx = 0; state.ball.vy = 0;
    state.ball.shotBy = "home-4";
    state.lastScorer = "Dimas";
    state.lastScorerId = "home-4";
    state.lastAssist = "Arka";
    state.lastGoalTeam = "home";
    playerById(state, "home-4").goals = 2;
    playerById(state, "home-3").assists = 1;
    state.mode = "celebration";
    state.celebrationT = 999;
    state.crowdEnergy = 1;
    state.crowdBanner = "MIDNIGHT! MIDNIGHT!";
    state.crowdBannerT = 999;
    spawnConfetti(state, "home");
    for (const c of state.confetti) { c.y = 90 + Math.random() * 280; c.life = 999; }
    richStats(state,
      { shots: 10, onTarget: 6, passes: 66, completed: 52, saves: 2, tackles: 8, corners: 4, fouls: 3, yellow: 0, poss: 120 },
      { shots: 6, onTarget: 3, passes: 48, completed: 33, saves: 3, tackles: 7, corners: 2, fouls: 5, yellow: 1, poss: 84 });
    pushCommentary(state, "goalHome", { scorer: "Dimas" });
    pushCommentary(state, "assist", { scorer: "Dimas", assist: "Arka" });
    state.momentum = 64;
  } else if (shot === "fulltime") {
    state.score = { home: 3, away: 2 };
    state.clock = 90 * 60;
    state.half = 2;
    stageAttackShape(state);
    const fw = playerById(state, "home-4");
    giveBall(state, fw);
    state.activeId = fw.id;
    richStats(state,
      { shots: 12, onTarget: 7, passes: 82, completed: 66, saves: 3, tackles: 11, corners: 6, fouls: 4, yellow: 1, poss: 104 },
      { shots: 9, onTarget: 5, passes: 64, completed: 44, saves: 4, tackles: 9, corners: 3, fouls: 7, yellow: 2, poss: 76 });
    playerById(state, "home-4").goals = 2;
    playerById(state, "home-4").assists = 1;
    playerById(state, "home-3").goals = 1;
    playerById(state, "home-3").assists = 1;
    playerById(state, "away-4").goals = 2;
    playerById(state, "away-2").assists = 1;
    playerById(state, "home-0").saves = 3;
    recordMatch(league, 3, 2, null);
    state.leagueRecorded = true;
    state.mode = "fulltime";
    pushCommentary(state, "fulltimeWin");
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
    const fw = playerById(state, "home-4");
    if (fw) fw.runPhase += dt * 6;
  }
  if (state.shotStage === "cover") {
    const fw = playerById(state, "home-4");
    if (fw) fw.runPhase += dt * 4;
  }
  if (state.shotStage === "corner") {
    const taker = state.setPiece ? playerById(state, state.setPiece.takerId) : null;
    if (taker) taker.runPhase += dt * 2;
  }
}
