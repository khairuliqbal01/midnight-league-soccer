// Midnight League entry point: game loop, player actions, state changes and module wiring.
import { SHOT, clamp } from "./config.js";
import { createMatch, activePlayer, movePlayer, penaltyShoot, playerById, resetKickoff, shootBall, shortPass, startPenaltyPractice, stepBall, stepClock, stepPenalty, throughBall, tryTackle } from "./world.js";
import { autoSwitchOnCollect, bestPassTarget, switchActivePlayer, updateAI } from "./ai.js";
import { createInput, pollInput, consumePressed, endInputFrame, aimPoint, pointInRect, MENU_BUTTONS } from "./input.js";
import { createAudio, ensureAudio, handleAudioEvents, playKick } from "./audio.js";
import { drawGame } from "./render.js";
import { applyShotStage, shotFromUrl, stepShotStage } from "./shots.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const state = createMatch();
const input = createInput(canvas);
const audio = createAudio();
const shotStage = shotFromUrl();
if (shotStage) applyShotStage(state, shotStage);
let lastTime = performance.now();

export function startMatch() {
  const fresh = createMatch();
  Object.assign(state, fresh);
  state.mode = "playing";
  showMessage("Kick off! Build the move, then strike.");
  ensureAudio(audio);
}
export function showMessage(text) {
  state.message = text;
  state.messageT = 2.6;
}
export function handleMenuActions() {
  const clicked = input.mouse.clicked && input.mouse.inside;
  if (consumePressed(input, "enter") || (clicked && pointInRect(input.mouse, MENU_BUTTONS.play))) {
    startMatch();
    return true;
  }
  if (consumePressed(input, "t") || (clicked && pointInRect(input.mouse, MENU_BUTTONS.penalty))) {
    startPenaltyPractice(state);
    showMessage("Penalty practice: aim, charge, strike.");
    ensureAudio(audio);
    return true;
  }
  return false;
}
export function handleFullTimeActions() {
  const clicked = input.mouse.clicked && input.mouse.inside;
  if (consumePressed(input, "enter") || consumePressed(input, "r") || (clicked && pointInRect(input.mouse, MENU_BUTTONS.again))) {
    startMatch();
    return true;
  }
  if (consumePressed(input, "m")) { state.mode = "menu"; return true; }
  return false;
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
  const current = activePlayer(state);
  movePlayer(state, current, input.moveX, input.moveY, dt, input.sprint);
  if (input.mouse.clicked && input.mouse.inside && current.hasBall) {
    playerPass(events, false);
  }
  if (consumePressed(input, "x")) playerPass(events, false);
  if (consumePressed(input, "c")) {
    if (playerPass(events, true)) showMessage("Through ball! Run onto it.");
  }
  if (consumePressed(input, "z")) {
    const tackled = tryTackle(state, current, events);
    if (tackled) showMessage("Won it back!");
  }
  const spaceHeld = input.keys.has(" ");
  if (spaceHeld && current.hasBall) {
    state.charging = true;
    state.charge = clamp(state.charge + dt / SHOT.chargeSeconds, 0, 1);
  } else if (state.charging) {
    playerShoot(events);
  }
  if (!current.hasBall && consumePressed(input, " ")) {
    tryTackle(state, current, events);
  }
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
  stepBall(state, dt, events);
  if (state.celebrationT <= 0) {
    const conceded = state.lastScorer && state.players.find((p) => p.name === state.lastScorer)?.team === "home" ? "away" : "home";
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
export function stepGame(dt) {
  const events = [];
  state.time += dt;
  if (state.messageT > 0 && state.messageT < 900) state.messageT -= dt;
  state.crowdEnergy = clamp(state.crowdEnergy - dt * 0.18, 0.22, 1);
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
    if (consumePressed(input, "enter") || state.halfTimeT <= 0) {
      resetKickoff(state, "away");
      state.mode = "playing";
      showMessage("Second half. Visitors kick off.");
    }
  } else if (state.mode === "penalty") {
    updatePlayerControl(dt, events);
    if (!state.paused) {
      updateAI(state, dt, events);
      stepPenalty(state, dt, events);
    }
  } else if (state.mode === "playing") {
    stepPlaying(dt, events);
  }
  for (const event of events) {
    if (event.type === "save") showMessage(`Saved by ${event.keeper}!`);
    if (event.type === "post") showMessage("Off the post!");
    if (event.type === "goal") showMessage(`GOAL! ${event.scorer} scores!`);
  }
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
window.__midnightLeague = { state, startMatch, playerById };
requestAnimationFrame(frame);
