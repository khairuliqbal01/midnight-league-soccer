// Deterministic screenshot stages: ?shot=cover|corner|goal|fulltime freezes
// a readable league moment — a rising shot beating the diving keeper with
// the press trap beaten and the third man arriving, a corner cross in
// flight with two jumpers contesting the header, a goal celebration at
// the corner flag with the net still rippling, and the full-time big-stat
// tiles and league table screen.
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
  place(state, "home-1", 0.46, 0.26, 0.2);
  place(state, "home-2", 0.44, 0.76, -0.2);
  place(state, "home-3", 0.87, 0.70, 0.1);
  place(state, "home-4", 0.74, 0.52, 0);
  place(state, "away-0", 0.945, 0.40, Math.PI);
  place(state, "away-1", 0.83, 0.36, Math.PI - 0.3);
  place(state, "away-2", 0.84, 0.66, Math.PI + 0.3);
  place(state, "away-3", 0.70, 0.60, Math.PI);
  place(state, "away-4", 0.58, 0.38, Math.PI + 0.2);
}
export function stageBallTrail(state, fromNx, fromNy, toNx, toNy, peakZ) {
  const from = pitchPoint(fromNx, fromNy);
  const to = pitchPoint(toNx, toNy);
  state.ball.trail = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    state.ball.trail.push({
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 14,
      z: Math.sin(t * Math.PI * 0.85) * peakZ,
    });
  }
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
    // The cover moment: Dimas has just struck a rising shot. The press
    // trap (away-3 pressing, away-1 cutting the lane) was beaten by the
    // layoff, Arka arrives as the third man at the far post, and the
    // keeper is already airborne toward the top corner.
    state.score = { home: 2, away: 1 };
    state.half = 2;
    applyFormation(state, "home", "attack");
    stageAttackShape(state);
    const fw = playerById(state, "home-4");
    fw.stamina = 72;
    fw.kickT = 0.35;
    playerById(state, "home-3").stamina = 64;
    playerById(state, "away-3").stamina = 58;
    playerById(state, "away-3").yellow = 1;
    const keeper = playerById(state, "away-0");
    keeper.diveT = 0.45;
    keeper.diveDir = -1;
    for (const p of state.players) p.hasBall = false;
    const ballAt = pitchPoint(0.855, 0.46);
    state.ball.owner = null;
    state.ball.x = ballAt.x;
    state.ball.y = ballAt.y;
    state.ball.z = 30;
    state.ball.vx = 640;
    state.ball.vy = -70;
    state.ball.shotBy = "home-4";
    state.ball.shotPower = 0.85;
    stageBallTrail(state, 0.745, 0.52, 0.855, 0.46, 30);
    state.activeId = fw.id;
    richStats(state,
      { shots: 9, onTarget: 5, passes: 64, completed: 51, saves: 2, tackles: 8, corners: 4, fouls: 3, yellow: 0, poss: 118 },
      { shots: 6, onTarget: 3, passes: 48, completed: 33, saves: 3, tackles: 7, corners: 2, fouls: 5, yellow: 1, poss: 84 });
    state.clock = 76 * 60 + 40;
    pushCommentary(state, "thirdMan", { team: "Midnight", player: "Arka" });
    state.clock = 78 * 60 + 24;
    pushCommentary(state, "risingShot", { team: "Midnight", player: "Dimas" });
    state.commentary[state.commentary.length - 1].text = "Struck with venom! The shot climbs over the keeper's gloves!";
    state.momentum = 52;
    state.message = "Dimas lets fly — rising toward the top corner!";
    state.messageT = 999;
    state.crowdEnergy = 0.85;
    state.crowdBanner = "SHOOT! SHOOT!";
    state.crowdBannerT = 999;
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
    state.setPiece.aimY = cy - 24;
    state.activeId = state.setPiece.takerId;
    // Freeze the delivery mid-flight: the cross hangs over the six-yard
    // box, Arka and Koda jump for the header, the keeper comes to claim,
    // and Bimo waits at the edge as the short-corner option.
    place(state, "home-3", 0.912, 0.455, 0);
    place(state, "away-1", 0.934, 0.525, Math.PI);
    place(state, "away-2", 0.902, 0.605, Math.PI);
    place(state, "home-2", 0.882, 0.66, 0);
    place(state, "away-0", 0.944, 0.415, Math.PI);
    place(state, "home-1", 0.812, 0.295, 0.3);
    place(state, state.setPiece.takerId, 0.978, 0.05, -0.4);
    place(state, "away-3", 0.862, 0.40, Math.PI);
    place(state, "away-4", 0.802, 0.66, Math.PI);
    playerById(state, "home-3").jumpT = 0.25;
    playerById(state, "away-1").jumpT = 0.25;
    state._shotJumpers = ["home-3", "away-1"];
    const crossAt = pitchPoint(0.902, 0.29);
    state.ball.owner = null;
    state.ball.x = crossAt.x;
    state.ball.y = crossAt.y;
    state.ball.z = 34;
    state.ball.vx = -40;
    state.ball.vy = 320;
    state.ball.cross = { team: "home", x: PITCH.x + PITCH.w - 72, y: cy - 24, takerId: state.setPiece.takerId, t: 0.4 };
    stageBallTrail(state, 0.986, 0.04, 0.902, 0.29, 38);
    pushCommentary(state, "corner", { team: "Midnight", player: playerById(state, state.setPiece.takerId).name });
    pushCommentary(state, "crowdWave", { team: "Midnight" });
    state.momentum = 58;
    state.crowdEnergy = 0.8;
    state.crowdBanner = "ATTACK! ATTACK!";
    state.crowdBannerT = 999;
  } else if (shot === "goal") {
    state.score = { home: 3, away: 1 };
    state.clock = 78 * 60 + 31;
    state.half = 2;
    applyFormation(state, "home", "attack");
    stageAttackShape(state);
    place(state, "home-4", 0.962, 0.07, -0.6);
    place(state, "home-3", 0.905, 0.15, -0.4);
    place(state, "home-2", 0.855, 0.22, -0.3);
    place(state, "home-1", 0.36, 0.16, 0.2);
    place(state, "away-0", 0.94, 0.45, Math.PI);
    const keeper = playerById(state, "away-0");
    keeper.diveT = 0.4; keeper.diveDir = -1;
    state.ball.owner = null;
    for (const p of state.players) p.hasBall = false;
    state.ball.x = PITCH.x + PITCH.w + 14;
    state.ball.y = cy - 18;
    state.ball.z = 12; state.ball.vx = 0; state.ball.vy = 0;
    state.netRippleAt = state.time - 0.35;
    state.netRippleSide = 1;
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
    state.crowdEnergy = 1;
    state.netRippleAt = state.time - 0.35;
    for (const c of state.confetti) {
      c.x += c.vx * dt * 0.25; c.y += c.vy * dt * 0.25; c.rot += c.vr * dt;
      if (c.y > 560) c.y = 90;
    }
    const fw = playerById(state, "home-4");
    if (fw) fw.runPhase += dt * 6;
  }
  if (state.shotStage === "cover") {
    state.crowdEnergy = 0.85;
    const fw = playerById(state, "home-4");
    if (fw) fw.runPhase += dt * 4;
    const runner = playerById(state, "home-3");
    if (runner) runner.runPhase += dt * 7;
  }
  if (state.shotStage === "corner") {
    state.crowdEnergy = 0.8;
    const taker = state.setPiece ? playerById(state, state.setPiece.takerId) : null;
    if (taker) taker.runPhase += dt * 2;
    for (const id of state._shotJumpers || []) {
      const jumper = playerById(state, id);
      if (jumper) jumper.jumpT = 0.25;
    }
  }
}
