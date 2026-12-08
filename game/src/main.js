// Midnight League entry point: league flow, player actions (passes, chip
// shots, tackles, formations, mentality, substitutions, set pieces and
// shootout kicks), event-driven commentary and momentum, and module wiring.
import { DIFFICULTIES, FORMATIONS, HOME_FORMATION_KEYS, MENTALITY_KEYS, PITCH, SHOT, clamp, goalCenterY } from "./config.js";
import {
  activePlayer, applyFormation, chipBall, createMatch, deliverPenalty, deliverSetPiece, keeperOf,
  makeSubstitution, movePlayer, penaltyShoot, playerById, resetKickoff, shootBall, shortPass,
  spawnConfetti, startPenaltyPractice, stepBall, stepClock, stepPenalty, stepRestart, stepShootout,
  throughBall, tryTackle,
} from "./world.js";
import { autoSwitchOnCollect, bestPassTarget, formationTarget, moveToward, switchActivePlayer, updateAI } from "./ai.js";
import { createInput, pollInput, consumePressed, endInputFrame, aimPoint, pointInRect, MENU_BUTTONS } from "./input.js";
import { createAudio, ensureAudio, handleAudioEvents, playKick } from "./audio.js";
import { drawGame } from "./render.js";
import { applyShotStage, shotFromUrl, stepShotStage } from "./shots.js";
import { createLeague, recordMatch, teamName } from "./league.js";
import { addMomentum, decayMomentum, pushCommentary } from "./commentary.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let league = createLeague();
const state = createMatch(league);
const input = createInput(canvas);
const audio = createAudio();
const shotStage = shotFromUrl();
if (shotStage) applyShotStage(state, shotStage);
let lastTime = performance.now();

export function refreshMenuState() {
  const fresh = createMatch(league);
  Object.assign(state, fresh);
  state.mode = "menu";
}
export function startLeagueMatch() {
  const fresh = createMatch(league);
  Object.assign(state, fresh);
  state.mode = "playing";
  pushCommentary(state, "kickoff");
  if (state.weatherKey === "rain") pushCommentary(state, "weatherRain");
  if (state.weatherKey === "fog") pushCommentary(state, "weatherFog");
  showMessage(`Round ${league.round}: Midnight vs ${state.teams.away.name} — ${state.teams.away.styleLabel}`);
  ensureAudio(audio);
}
export function startMatch() {
  startLeagueMatch();
}
export function showMessage(text) {
  state.message = text;
  state.messageT = 2.6;
}
export function clickedIn(rect) {
  return input.mouse.clicked && input.mouse.inside && pointInRect(input.mouse, rect);
}
export function handleMenuActions() {
  if (consumePressed(input, "h") || clickedIn(MENU_BUTTONS.help)) {
    state.showHelp = !state.showHelp;
    return true;
  }
  if (state.showHelp) return false;
  if (clickedIn(MENU_BUTTONS.diffAmateur)) { league.settings.difficulty = "amateur"; refreshMenuState(); return true; }
  if (clickedIn(MENU_BUTTONS.diffPro)) { league.settings.difficulty = "pro"; refreshMenuState(); return true; }
  if (clickedIn(MENU_BUTTONS.diffLegend)) { league.settings.difficulty = "legend"; refreshMenuState(); return true; }
  if (clickedIn(MENU_BUTTONS.formBalanced)) { league.settings.formation = "balanced"; refreshMenuState(); return true; }
  if (clickedIn(MENU_BUTTONS.formAttack)) { league.settings.formation = "attack"; refreshMenuState(); return true; }
  if (clickedIn(MENU_BUTTONS.formWall)) { league.settings.formation = "wall"; refreshMenuState(); return true; }
  if (consumePressed(input, "t") || clickedIn(MENU_BUTTONS.practice)) {
    startPenaltyPractice(state);
    showMessage("Penalty practice: aim, charge, strike.");
    ensureAudio(audio);
    return true;
  }
  if (consumePressed(input, "enter") || clickedIn(MENU_BUTTONS.play)) {
    if (league.complete) {
      league = createLeague();
      refreshMenuState();
      showMessage("New league. Eight rounds, one trophy.");
    } else {
      startLeagueMatch();
    }
    return true;
  }
  return false;
}
export function handleFullTimeActions() {
  if (consumePressed(input, "m") || clickedIn(MENU_BUTTONS.menuBtn)) {
    refreshMenuState();
    return true;
  }
  if (consumePressed(input, "enter") || consumePressed(input, "r") || clickedIn(MENU_BUTTONS.again)) {
    if (league.complete && state.leagueRecorded) {
      league = createLeague();
      refreshMenuState();
      showMessage("New league. Eight rounds, one trophy.");
    } else if (state.leagueMatch) {
      startLeagueMatch();
    } else {
      startPenaltyPractice(state);
      showMessage("Penalty practice: aim, charge, strike.");
    }
    return true;
  }
  return false;
}
export function cycleFormation() {
  const idx = HOME_FORMATION_KEYS.indexOf(state.formation.home);
  const next = HOME_FORMATION_KEYS[(idx + 1) % HOME_FORMATION_KEYS.length];
  applyFormation(state, "home", next);
  league.settings.formation = next;
  pushCommentary(state, "formation", { team: "Midnight" });
  showMessage(`Formation: ${FORMATIONS[next].label}`);
}
export function setMentality(key) {
  state.mentality = key;
  league.settings.mentality = key;
  pushCommentary(state, "mentality", { team: "Midnight" });
  showMessage(`Mentality: ${key}`);
}
export function cycleMentality() {
  const idx = MENTALITY_KEYS.indexOf(state.mentality);
  setMentality(MENTALITY_KEYS[(idx + 1) % MENTALITY_KEYS.length]);
}
export function playerShoot(events) {
  const carrier = activePlayer(state);
  if (!carrier || !carrier.hasBall) return;
  const aim = aimPoint(input);
  const aimY = aim && aim.x > carrier.x ? aim.y : undefined;
  shootBall(state, carrier, Math.max(0.18, state.charge), aimY);
  playKick(audio, state.charge);
  events.push({ type: "kick" });
  state.charge = 0; state.charging = false;
}
export function playerChip(events) {
  const carrier = activePlayer(state);
  if (!carrier || !carrier.hasBall) return;
  const aim = aimPoint(input);
  const aimY = aim && aim.x > carrier.x ? aim.y : undefined;
  chipBall(state, carrier, aimY);
  playKick(audio, 0.35);
  events.push({ type: "kick" });
  showMessage("Chipped it!");
}
export function playerPass(events, through) {
  const carrier = activePlayer(state);
  if (!carrier || !carrier.hasBall) return false;
  const aim = aimPoint(input);
  const target = bestPassTarget(state, carrier, aim, through);
  if (!target) return false;
  const ok = through ? throughBall(state, carrier, target, aim) : shortPass(state, carrier, target);
  if (ok) { playKick(audio, 0.25); events.push({ type: "kick" }); }
  return ok;
}
export function handleTacticsKeys(events) {
  if (consumePressed(input, "f")) cycleFormation();
  if (consumePressed(input, "t")) cycleMentality();
  if (consumePressed(input, "b")) {
    if (makeSubstitution(state, events)) showMessage("Substitution made.");
    else showMessage("No substitutions left.");
  }
}
export function updatePlayerControl(dt, events) {
  pollInput(input);
  const active = activePlayer(state);
  if (!active) return;
  if (state.mode === "penalty") {
    updatePenaltyControl(dt, events);
    return;
  }
  if (consumePressed(input, "q")) switchActivePlayer(state);
  if (consumePressed(input, "p")) state.paused = !state.paused;
  if (state.paused) {
    if (consumePressed(input, "enter")) state.paused = false;
    return;
  }
  handleTacticsKeys(events);
  const current = activePlayer(state);
  movePlayer(state, current, input.moveX, input.moveY, dt, input.sprint);
  if (input.mouse.clicked && input.mouse.inside && current.hasBall) {
    playerPass(events, false);
  }
  if (consumePressed(input, "x")) playerPass(events, false);
  if (consumePressed(input, "c")) {
    if (playerPass(events, true)) showMessage("Through ball! Run onto it.");
  }
  if (consumePressed(input, "e")) playerChip(events);
  if (consumePressed(input, "z")) {
    const tackled = tryTackle(state, current, events, false);
    if (tackled && current.hasBall) showMessage("Won it back!");
  }
  if (consumePressed(input, "v")) {
    const tackled = tryTackle(state, current, events, true);
    if (tackled && current.hasBall) showMessage("Slide tackle wins it!");
  }
  const spaceHeld = input.keys.has(" ");
  if (spaceHeld && current.hasBall) {
    state.charging = true;
    state.charge = clamp(state.charge + dt / SHOT.chargeSeconds, 0, 1);
  } else if (state.charging) {
    playerShoot(events);
  }
  if (!current.hasBall && consumePressed(input, " ")) {
    tryTackle(state, current, events, false);
  }
}
export function updateRestartControl(dt, events) {
  pollInput(input);
  if (consumePressed(input, "p")) state.paused = !state.paused;
  if (state.paused) {
    if (consumePressed(input, "enter")) state.paused = false;
    return;
  }
  handleTacticsKeys(events);
  const sp = state.setPiece;
  if (!sp || sp.phase !== "ready") return;
  const cy = goalCenterY();
  if (sp.type === "penalty" && sp.team === "away") {
    if (consumePressed(input, "a") || consumePressed(input, "arrowleft")) sp.diveChoice = -1;
    if (consumePressed(input, "d") || consumePressed(input, "arrowright")) sp.diveChoice = 1;
    return;
  }
  if (sp.team !== "home") return;
  if (sp.type === "penalty") {
    if (input.mouse.inside) sp.aimY = clamp(input.mouse.y, cy - 95, cy + 95);
    if (input.keys.has("w") || input.keys.has("arrowup")) sp.aimY = clamp(sp.aimY - 260 * dt, cy - 95, cy + 95);
    if (input.keys.has("s") || input.keys.has("arrowdown")) sp.aimY = clamp(sp.aimY + 260 * dt, cy - 95, cy + 95);
    const spaceHeld = input.keys.has(" ");
    if (spaceHeld) {
      state.charging = true;
      state.charge = clamp(state.charge + dt / SHOT.chargeSeconds, 0, 1);
    } else if (state.charging) {
      deliverPenalty(state, Math.max(0.3, state.charge), sp.aimY, events);
      playKick(audio, state.charge);
      state.charge = 0; state.charging = false;
    }
    if (input.mouse.clicked && input.mouse.inside) {
      deliverPenalty(state, 0.65, sp.aimY, events);
      playKick(audio, 0.65);
    }
    return;
  }
  if (sp.type === "corner" && input.mouse.inside) sp.aimY = clamp(input.mouse.y, cy - 100, cy + 100);
  const space = consumePressed(input, " ");
  const x = consumePressed(input, "x");
  const click = input.mouse.clicked && input.mouse.inside;
  if (sp.type === "corner") {
    if (space || click) { deliverSetPiece(state, "cross", events, sp.aimY); playKick(audio, 0.5); }
    else if (x) { deliverSetPiece(state, "short", events); playKick(audio, 0.25); }
  } else if (sp.type === "freekick") {
    if (space) { deliverSetPiece(state, "shoot", events, input.mouse.inside ? input.mouse.y : undefined); playKick(audio, 0.6); }
    else if (x || click) { deliverSetPiece(state, "pass", events); playKick(audio, 0.25); }
  } else if (sp.type === "throwin") {
    if (x || space || click) { deliverSetPiece(state, "throw", events); playKick(audio, 0.2); }
  } else if (sp.type === "goalkick") {
    if (x || space || click) { deliverSetPiece(state, "distribute", events); playKick(audio, 0.4); }
  }
}
export function updateShootoutControl(dt, events) {
  pollInput(input);
  if (consumePressed(input, "p")) state.paused = !state.paused;
  if (state.paused) return;
  const so = state.shootout;
  if (!so) return;
  const cy = goalCenterY();
  if (so.phase === "aim") {
    if (input.mouse.inside) so.aimY = clamp(input.mouse.y, cy - 95, cy + 95);
    if (input.keys.has("w") || input.keys.has("arrowup")) so.aimY = clamp(so.aimY - 260 * dt, cy - 95, cy + 95);
    if (input.keys.has("s") || input.keys.has("arrowdown")) so.aimY = clamp(so.aimY + 260 * dt, cy - 95, cy + 95);
    const spaceHeld = input.keys.has(" ");
    if (spaceHeld) {
      state.charging = true;
      state.charge = clamp(state.charge + dt / SHOT.chargeSeconds, 0, 1);
    } else if (state.charging) {
      so.power = Math.max(0.3, state.charge);
      so.shoot = true;
      playKick(audio, state.charge);
      state.charge = 0; state.charging = false;
    }
    if (input.mouse.clicked && input.mouse.inside) {
      so.power = 0.65;
      so.shoot = true;
      playKick(audio, 0.65);
    }
  } else if (so.phase === "windup") {
    if (consumePressed(input, "a") || consumePressed(input, "arrowleft")) so.diveChoice = -1;
    if (consumePressed(input, "d") || consumePressed(input, "arrowright")) so.diveChoice = 1;
  }
  void events;
}
export function updatePenaltyControl(dt, events) {
  const pen = state.penalty;
  if (!pen) return;
  if (consumePressed(input, "p")) state.paused = !state.paused;
  if (state.paused) return;
  if (pen.phase === "aim") {
    if (input.mouse.inside) pen.aimY = clamp(input.mouse.y, 330, 490);
    if (input.keys.has("w") || input.keys.has("arrowup")) pen.aimY = clamp(pen.aimY - 260 * dt, 330, 490);
    if (input.keys.has("s") || input.keys.has("arrowdown")) pen.aimY = clamp(pen.aimY + 260 * dt, 330, 490);
    const spaceHeld = input.keys.has(" ");
    if (spaceHeld) {
      state.charging = true;
      state.charge = clamp(state.charge + dt / SHOT.chargeSeconds, 0, 1);
    } else if (state.charging) {
      penaltyShoot(state, Math.max(0.25, state.charge), events);
      playKick(audio, state.charge);
      state.charge = 0; state.charging = false;
    }
    if (input.mouse.clicked) {
      penaltyShoot(state, 0.62, events);
      playKick(audio, 0.62);
    }
  }
}
export function stepCelebration(dt, events) {
  state.celebrationT -= dt;
  stepConfetti(dt);
  const scorer = state.lastScorerId ? playerById(state, state.lastScorerId) : null;
  if (scorer) {
    const corners = [
      { x: PITCH.x + 34, y: PITCH.y + 34 }, { x: PITCH.x + PITCH.w - 34, y: PITCH.y + 34 },
      { x: PITCH.x + PITCH.w - 34, y: PITCH.y + PITCH.h - 34 }, { x: PITCH.x + 34, y: PITCH.y + PITCH.h - 34 },
    ];
    const target = corners.sort((a, b) => Math.hypot(a.x - scorer.x, a.y - scorer.y) - Math.hypot(b.x - scorer.x, b.y - scorer.y))[0];
    moveToward(state, scorer, target, dt, true);
    for (const p of state.players) {
      if (p.id === scorer.id || p.sentOff) continue;
      if (p.team === scorer.team) moveToward(state, p, scorer, dt, true);
      else moveToward(state, p, formationTarget(state, p), dt, false);
    }
  }
  stepBall(state, dt, events);
  if (state.celebrationT <= 0) {
    const conceded = state.lastGoalTeam === "home" ? "away" : "home";
    resetKickoff(state, conceded);
    state.mode = "playing";
    showMessage("Kick off again. Shape the next move.");
  }
}
export function stepConfetti(dt) {
  for (const c of state.confetti) {
    c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.vr * dt; c.life -= dt;
  }
  state.confetti = state.confetti.filter((c) => c.life > 0 && c.y < 820);
}
export function stepPlaying(dt, events) {
  updatePlayerControl(dt, events);
  if (state.paused) return;
  updateAI(state, dt, events);
  stepBall(state, dt, events);
  autoSwitchOnCollect(state);
  stepClock(state, dt, events);
  for (const p of state.players) {
    if (p.kickT > 0) p.kickT -= dt;
    if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
  }
}
export function handleEvents(events) {
  for (const event of events) {
    const teamNameOf = (t) => (t === "home" ? "Midnight" : state.teams.away.name);
    switch (event.type) {
      case "goal":
        state.lastGoalTeam = event.team;
        pushCommentary(state, event.team === "home" ? "goalHome" : "goalAway", { scorer: event.scorer, team: teamNameOf(event.team) });
        addMomentum(state, event.team, 26);
        showMessage(`GOAL! ${event.scorer} scores!`);
        break;
      case "penaltyGoal":
        state.lastGoalTeam = event.team;
        pushCommentary(state, "penaltyGoal", { player: event.player, team: teamNameOf(event.team) });
        addMomentum(state, event.team, 26);
        showMessage(`Penalty scored by ${event.player}!`);
        break;
      case "assist":
        pushCommentary(state, "assist", { scorer: event.scorer, assist: event.assist });
        break;
      case "save":
      case "claim":
        pushCommentary(state, "save", { keeper: event.keeper });
        addMomentum(state, event.team, 8);
        showMessage(`Saved by ${event.keeper}!`);
        break;
      case "penaltyMiss":
        pushCommentary(state, "penaltyMiss", { keeper: event.keeper });
        addMomentum(state, event.team, 12);
        showMessage(`Penalty saved by ${event.keeper}!`);
        break;
      case "post":
        pushCommentary(state, "post");
        showMessage("Off the post!");
        break;
      case "wide":
        pushCommentary(state, "wide", { player: event.player });
        addMomentum(state, event.team, -4);
        break;
      case "tackle":
        pushCommentary(state, "tackle", { player: event.player });
        addMomentum(state, event.team, 4);
        break;
      case "block":
        pushCommentary(state, "clearance", { player: event.player });
        addMomentum(state, event.team, 5);
        break;
      case "foul":
        pushCommentary(state, "foul", { player: event.player });
        break;
      case "card":
        pushCommentary(state, event.color === "red" ? "red" : "yellow", { player: event.player, team: teamNameOf(event.team) });
        showMessage(event.color === "red" ? `RED CARD! ${event.player} is sent off!` : `Yellow card for ${event.player}`);
        addMomentum(state, event.team, -8);
        break;
      case "corner":
        pushCommentary(state, "corner", { team: teamNameOf(event.team), player: event.player });
        addMomentum(state, event.team, 5);
        break;
      case "throwin":
        pushCommentary(state, "throwin", { team: teamNameOf(event.team) });
        break;
      case "goalkick":
        pushCommentary(state, "goalkick", { team: teamNameOf(event.team), keeper: event.keeper });
        break;
      case "freekick":
        pushCommentary(state, "freekick", { team: teamNameOf(event.team) });
        break;
      case "penaltyAwarded":
        pushCommentary(state, "penaltyAwarded", { team: teamNameOf(event.team), player: event.player });
        showMessage(`PENALTY to ${teamNameOf(event.team)}!`);
        addMomentum(state, event.team, 10);
        break;
      case "sub":
        pushCommentary(state, "sub", { team: "Midnight", player: event.player });
        break;
      case "header":
        pushCommentary(state, "header", { player: event.player });
        addMomentum(state, event.team, 6);
        break;
      case "clearance":
        pushCommentary(state, "clearance", { player: event.player });
        break;
      case "chip":
        pushCommentary(state, "chip", { player: event.player });
        break;
      case "passStreak":
        pushCommentary(state, "passStreak", { team: teamNameOf(event.team) });
        addMomentum(state, event.team, 5);
        break;
      case "pressTrap":
        pushCommentary(state, "pressTrap", { team: teamNameOf(event.team), player: event.player });
        addMomentum(state, event.team, 4);
        break;
      case "thirdMan":
        pushCommentary(state, "thirdMan", { team: teamNameOf(event.team), player: event.player });
        addMomentum(state, event.team, 3);
        break;
      case "risingShot":
        pushCommentary(state, "risingShot", { team: teamNameOf(event.team), player: event.player });
        break;
      case "crowdWave":
        pushCommentary(state, "crowdWave", { team: teamNameOf(event.team) });
        addMomentum(state, event.team, 3);
        break;
      case "lateDrama":
        pushCommentary(state, "lateDrama");
        break;
      case "halftime":
        pushCommentary(state, "halftime");
        break;
      case "shootoutStart":
        pushCommentary(state, "shootout");
        showMessage("Draw! Penalty shootout for the bonus point.");
        break;
      case "shootoutKick":
        if (event.scored) pushCommentary(state, "shootout", { player: event.player });
        else pushCommentary(state, "penaltyMiss", { keeper: keeperOf(state, event.team === "home" ? "away" : "home").name });
        break;
      case "shootoutDone":
        pushCommentary(state, "shootoutWin", { team: teamNameOf(event.winner) });
        break;
      case "fulltime": {
        if (event.winner === "home") pushCommentary(state, "fulltimeWin");
        else if (event.winner === "away") pushCommentary(state, "fulltimeLoss");
        else pushCommentary(state, "fulltimeDraw");
        if (state.leagueMatch && !state.leagueRecorded) {
          const soWinner = state.shootout && state.shootout.winner ? state.shootout.winner : null;
          recordMatch(league, state.score.home, state.score.away, soWinner);
          state.leagueRecorded = true;
          if (league.complete && league.championId === "midnight") {
            pushCommentary(state, "champion", { team: "Midnight" });
            spawnConfetti(state, "home");
            state.crowdEnergy = 1;
          }
        }
        break;
      }
      default:
        break;
    }
  }
}
export function stepGame(dt) {
  const events = [];
  state.time += dt;
  if (state.messageT > 0 && state.messageT < 900) state.messageT -= dt;
  if (state.crowdBannerT > 0 && state.crowdBannerT < 900) state.crowdBannerT -= dt;
  state.crowdEnergy = clamp(state.crowdEnergy - dt * 0.18, 0.22, 1);
  decayMomentum(state, dt);
  if (shotStage) {
    stepShotStage(state, dt);
    endInputFrame(input);
    return;
  }
  if (state.mode === "menu") {
    handleMenuActions();
  } else if (state.mode === "fulltime") {
    handleFullTimeActions();
    stepConfetti(dt);
  } else if (state.mode === "celebration") {
    stepCelebration(dt, events);
  } else if (state.mode === "halftime") {
    state.halfTimeT -= dt;
    if (consumePressed(input, "1") || clickedIn(MENU_BUTTONS.mentDef)) setMentality("defensive");
    if (consumePressed(input, "2") || clickedIn(MENU_BUTTONS.mentBal)) setMentality("balanced");
    if (consumePressed(input, "3") || clickedIn(MENU_BUTTONS.mentAtt)) setMentality("attacking");
    if (consumePressed(input, "f")) cycleFormation();
    if (consumePressed(input, "enter") || state.halfTimeT <= 0) {
      resetKickoff(state, "away");
      state.mode = "playing";
      pushCommentary(state, "kickoff");
      showMessage(`Second half. ${state.teams.away.name} kick off.`);
    }
  } else if (state.mode === "penalty") {
    updatePlayerControl(dt, events);
    if (!state.paused) {
      updateAI(state, dt, events);
      stepPenalty(state, dt, events);
    }
  } else if (state.mode === "restart") {
    updateRestartControl(dt, events);
    if (!state.paused) {
      stepRestart(state, dt, events);
      autoSwitchOnCollect(state);
    }
  } else if (state.mode === "shootout") {
    updateShootoutControl(dt, events);
    if (!state.paused) stepShootout(state, dt, events);
  } else if (state.mode === "playing") {
    stepPlaying(dt, events);
  }
  handleEvents(events);
  handleAudioEvents(audio, events);
  endInputFrame(input);
}
export function frame(now) {
  const dt = clamp((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;
  stepGame(dt);
  drawGame(ctx, state, input);
  requestAnimationFrame(frame);
}
canvas.addEventListener("pointerdown", () => ensureAudio(audio));
window.addEventListener("keydown", () => ensureAudio(audio), { once: true });
window.__midnightLeague = { state, startMatch, startLeagueMatch, playerById, getLeague: () => league };
requestAnimationFrame(frame);
void DIFFICULTIES;
void teamName;
