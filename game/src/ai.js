// Team AI: formation shape with mentality shifts, coordinated press traps
// (one hunter presses, the next cuts the dangerous lane), third-man runs
// beyond the receiver, passing choices, carrier decisions per club
// identity (press, counter, possession, long shots, wall, sprint, wing
// crosses, relentless tempo), chip shots over an advanced keeper, slide
// tackles, and goalkeeper positioning and dives.
import { MENTALITIES, PASS, PITCH, PLAYER, clamp, dist, passFactor } from "./config.js";
import { activePlayer, chipBall, keeperOf, kickBall, movePlayer, outfielders, playerById, shootBall, shortPass, teamPlayers, throughBall, tryTackle } from "./world.js";

export function styleFor(state, team) {
  if (team === "away") return state.clubStyle;
  const m = MENTALITIES[state.mentality] || MENTALITIES.balanced;
  return { press: clamp(0.55 + m.pressBonus, 0.1, 1), line: 0.5, passRisk: 0.45, shootRange: 255, pace: 1, keeper: 0.66, tackle: 1, dribble: 0.45 };
}
export function pressTrapLaneTarget(state, owner, defendingTeam) {
  // The trap's second hunter does not chase the ball: it stands in the
  // passing lane to the carrier's most dangerous outlet — the teammate
  // furthest forward with the most open grass around him.
  const dir = owner.team === "home" ? 1 : -1;
  const mates = outfielders(state, owner.team).filter((p) => p.id !== owner.id);
  if (!mates.length) return { x: owner.x, y: owner.y };
  let best = mates[0], bestScore = -1e9;
  for (const mate of mates) {
    const forward = (mate.x - owner.x) * dir;
    const openness = Math.min(nearestOpponent(state, mate).distance, 200);
    const score = forward * 1.3 + openness * 0.8 - dist(owner, mate) * 0.25;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return {
    x: owner.x + (best.x - owner.x) * 0.62,
    y: owner.y + (best.y - owner.y) * 0.62,
  };
}
export function formationTarget(state, player) {
  const style = styleFor(state, player.team);
  const dir = player.team === "home" ? 1 : -1;
  const ballShift = (state.ball.x - (PITCH.x + PITCH.w / 2)) * 0.16;
  const laneShift = (state.ball.y - (PITCH.y + PITCH.h / 2)) * 0.08;
  let x = player.homeX + ballShift + dir * (style.line - 0.5) * 90;
  let y = player.homeY + laneShift;
  if (player.team === "home") {
    const m = MENTALITIES[state.mentality] || MENTALITIES.balanced;
    x += m.lineShift * (player.role === "GK" ? 0.2 : 1);
  }
  const owner = state.ball.owner ? playerById(state, state.ball.owner) : null;
  if (owner && owner.team === player.team && player.role !== "GK") {
    const push = player.team === "home" ? (MENTALITIES[state.mentality]?.pushBonus || 0) : 0;
    if (player.role === "FW") x += dir * (70 + push);
    if (player.role === "MF") x += dir * (42 + push * 0.7);
    if (player.role === "DF") x += dir * push * 0.35;
    y += (player.index % 2 === 0 ? -34 : 34);
  }
  if (owner && owner.team !== player.team && player.role !== "GK") {
    x += (player.team === "home" ? -1 : 1) * 26;
  }
  return { x: clamp(x, PITCH.x + 24, PITCH.x + PITCH.w - 24), y: clamp(y, PITCH.y + 24, PITCH.y + PITCH.h - 24) };
}
export function moveToward(state, player, target, dt, sprint) {
  const dx = target.x - player.x, dy = target.y - player.y;
  const d = Math.hypot(dx, dy);
  if (d < 6) { movePlayer(state, player, 0, 0, dt, false); return; }
  movePlayer(state, player, dx, dy, dt, sprint && d > 90);
}
export function nearestOpponent(state, player) {
  let best = null, bestD = 1e9;
  for (const p of state.players) {
    if (p.team === player.team || p.sentOff) continue;
    const d = dist(p, player);
    if (d < bestD) { bestD = d; best = p; }
  }
  return { player: best, distance: bestD };
}
export function bestPassTarget(state, passer, aimPoint, through) {
  const mates = teamPlayers(state, passer.team).filter((p) => p.id !== passer.id && p.role !== "GK");
  if (!mates.length) return null;
  const dir = passer.team === "home" ? 1 : -1;
  const passerPressure = nearestOpponent(state, passer).distance;
  let best = null, bestScore = -1e9;
  for (const mate of mates) {
    let score = 0;
    const forward = (mate.x - passer.x) * dir;
    score += forward * (through ? 1.5 : 1.0);
    if (forward < -40 && passerPressure > 110) score -= 90;
    score -= dist(passer, mate) * 0.35;
    const opp = nearestOpponent(state, mate);
    score += Math.min(opp.distance, 180) * 0.9;
    score += mate.rating.pass * 0.15;
    if (aimPoint) score -= dist(mate, aimPoint) * 1.1;
    if (through) {
      const lane = state.players.filter((p) => p.team !== passer.team && !p.sentOff && Math.abs(p.y - mate.y) < PASS.laneWidth && (p.x - mate.x) * dir > 0 && (p.x - mate.x) * dir < 190);
      score -= lane.length * 90;
      score += mate.rating.pace * 0.4;
    }
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}
export function updateKeeper(state, keeper, dt) {
  const goalX = keeper.team === "home" ? PITCH.x + 34 : PITCH.x + PITCH.w - 34;
  const cy = PITCH.y + PITCH.h / 2;
  const ball = state.ball;
  const threat = ball.shotBy && playerById(state, ball.shotBy)?.team !== keeper.team;
  let targetY = clamp(cy + (ball.y - cy) * 0.42, cy - 86, cy + 86);
  let targetX = goalX + (keeper.team === "home" ? 1 : -1) * clamp(120 - Math.abs(ball.x - goalX) * 0.06, 4, 42);
  if (threat) {
    const t = Math.abs(ball.vx) > 1 ? Math.abs((goalX - ball.x) / ball.vx) : 0.4;
    targetY = clamp(ball.y + ball.vy * clamp(t, 0, 0.8), cy - 96, cy + 96);
    if (keeper.diveT <= 0 && Math.abs(ball.x - goalX) < state.weather.keeperDiveDist) {
      keeper.diveT = 0.55;
      keeper.diveDir = Math.sign(targetY - keeper.y) || 1;
    }
  }
  if (keeper.diveT > 0) {
    keeper.diveT -= dt;
    if (ball.penaltyShot) {
      keeper.y = clamp(keeper.y + keeper.diveDir * 150 * dt, cy - 110, cy + 110);
      keeper.facing = keeper.diveDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      return;
    }
    movePlayer(state, keeper, (keeper.team === "home" ? 1 : -1) * 0.25, keeper.diveDir * 2.2, dt, true);
    return;
  }
  if (keeper.hasBall) {
    keeper.holdT = (keeper.holdT || 0) + dt;
    moveToward(state, keeper, { x: targetX, y: targetY }, dt, false);
    if (keeper.holdT > 0.9) {
      keeper.holdT = 0;
      if (Math.random() < 0.5) distributeFromKeeper(state, keeper);
      else {
        const target = bestPassTarget(state, keeper, null, false);
        if (target) shortPass(state, keeper, target);
      }
    }
    return;
  }
  keeper.holdT = 0;
  moveToward(state, keeper, { x: targetX, y: targetY }, dt, Math.abs(targetY - keeper.y) > 60);
}
export function keeperAdvanced(state, team) {
  const keeper = keeperOf(state, team === "home" ? "away" : "home");
  const lineX = keeper.team === "home" ? PITCH.x : PITCH.x + PITCH.w;
  return Math.abs(keeper.x - lineX) > 55;
}
export function updateCarrierAI(state, carrier, dt, events) {
  const style = styleFor(state, carrier.team);
  const dir = carrier.team === "home" ? 1 : -1;
  const goal = { x: dir === 1 ? PITCH.x + PITCH.w - 20 : PITCH.x + 20, y: PITCH.y + PITCH.h / 2 };
  const pressure = nearestOpponent(state, carrier);
  const distGoal = dist(carrier, goal);
  carrier.thinkT = (carrier.thinkT || 0) - dt;
  if (carrier.thinkT <= 0) {
    carrier.thinkT = (0.5 + Math.random() * 0.35) * state.difficulty.think * (style.tempo || 1);
    const shootRange = style.shootRange * (0.85 + carrier.rating.shot / 300);
    const cy = PITCH.y + PITCH.h / 2;
    if (style.cross && Math.abs(carrier.y - cy) > 138 && distGoal < 475 && Math.random() < style.cross * 0.72) {
      // Wing play: the wide carrier swings an early cross for the far post.
      const goalX = dir === 1 ? PITCH.x + PITCH.w : PITCH.x;
      const tx = goalX - dir * 72;
      const ty = cy + (Math.random() * 90 - 45);
      kickBall(state, carrier, tx, ty, 545 * passFactor(carrier), 255, dir * 42);
      state.ball.cross = { team: carrier.team, x: tx, y: ty, takerId: carrier.id, t: 0 };
      events.push({ type: "kick" });
      return;
    }
    const angleOk = Math.abs(carrier.y - goal.y) < 300 || distGoal < 190;
    if (distGoal < 300 && keeperAdvanced(state, carrier.team) && Math.random() < 0.3) {
      chipBall(state, carrier, goal.y + (Math.random() * 50 - 25));
      events.push({ type: "kick" });
      return;
    }
    if (angleOk && distGoal < shootRange && Math.random() < 0.42) {
      const power = clamp(0.45 + (320 - distGoal) / 420 + Math.random() * 0.25, 0.3, 1);
      shootBall(state, carrier, power, goal.y + (Math.random() * 96 - 48));
      events.push({ type: "kick" });
      return;
    }
    if (pressure.distance < 78) {
      if (Math.random() < style.passRisk) {
        const throughMate = bestPassTarget(state, carrier, null, true);
        if (throughMate && throughBall(state, carrier, throughMate, null)) { events.push({ type: "kick" }); return; }
      }
      const mate = bestPassTarget(state, carrier, null, false);
      if (mate && shortPass(state, carrier, mate)) { events.push({ type: "kick" }); return; }
    }
    const idlePassChance = style.passRisk < 0.25 ? 0.3 : 0.12;
    if (Math.random() < idlePassChance) {
      const mate = bestPassTarget(state, carrier, null, false);
      if (mate && shortPass(state, carrier, mate)) { events.push({ type: "kick" }); return; }
    }
  }
  const avoid = pressure.player && pressure.distance < 120
    ? { x: carrier.x + (carrier.x - pressure.player.x) * 0.8, y: carrier.y + (carrier.y - pressure.player.y) * 0.8 }
    : goal;
  const dribbleWeave = Math.sin(state.time * (2 + style.dribble * 2) + carrier.index) * (10 + style.dribble * 22);
  // Wing carriers hug the touchline longer so the cross stays on.
  const wideHold = style.cross ? 0.3 : 0;
  const target = { x: goal.x * 0.82 + avoid.x * 0.18, y: goal.y * (0.62 - wideHold) + avoid.y * 0.38 + carrier.y * wideHold + dribbleWeave };
  moveToward(state, carrier, target, dt, distGoal > 220 && carrier.stamina > 30 && pressure.distance > 130);
}
export function updatePressing(state, team, dt, events) {
  // Coordinated press trap: the nearest hunter presses the carrier, the
  // next hunter cuts the most dangerous passing lane, and a carrier
  // pinned near the touchline draws a third hunter to close the trap.
  const owner = state.ball.owner ? playerById(state, state.ball.owner) : null;
  const mates = teamPlayers(state, team).filter((p) => p.role !== "GK" && !(team === "home" && p.id === state.activeId));
  if (!owner || owner.team === team) return;
  const style = styleFor(state, team);
  const cy = PITCH.y + PITCH.h / 2;
  let pressCount = style.press * state.difficulty.press > 0.72 ? 2 : 1;
  if (Math.abs(owner.y - cy) > 205) pressCount = Math.min(3, pressCount + 1);
  const sorted = [...mates].sort((a, b) => dist(a, owner) - dist(b, owner));
  const lane = pressTrapLaneTarget(state, owner, team);
  sorted.forEach((p, i) => {
    if (i < pressCount) {
      moveToward(state, p, owner, dt, p.stamina > 24);
      const d = dist(p, owner);
      if (d < PLAYER.tackleRange + 10) {
        const slide = Math.random() < 0.12 * style.tackle * state.difficulty.tackle;
        tryTackle(state, p, events, slide);
      } else if (d < PLAYER.tackleRange + 26 && Math.random() < 0.18 * style.tackle) {
        tryTackle(state, p, events, true);
      }
    } else if (i === pressCount) {
      moveToward(state, p, lane, dt, p.stamina > 30);
      const laneClosed = dist(p, lane) < 55;
      const carrierPressed = sorted[0] && dist(sorted[0], owner) < 100;
      if (laneClosed && carrierPressed && state.time - (state._trapCommAt || -99) > 20) {
        state._trapCommAt = state.time;
        events.push({ type: "pressTrap", team, player: p.name });
      }
      if (dist(p, owner) < PLAYER.tackleRange + 8) tryTackle(state, p, events, false);
    } else {
      moveToward(state, p, formationTarget(state, p), dt, false);
    }
  });
}
export function chaseLooseBall(state, dt) {
  if (state.ball.owner) return;
  const throughId = state.ball.through?.receiverId || state.ball.passTargetId;
  for (const team of ["home", "away"]) {
    const mates = teamPlayers(state, team).filter((p) => p.role !== "GK" && !(team === "home" && p.id === state.activeId));
    let chaser = null, bestD = 1e9;
    for (const p of mates) {
      const d = dist(p, state.ball) - (p.id === throughId ? 220 : 0);
      if (d < bestD) { bestD = d; chaser = p; }
    }
    if (chaser) {
      const target = state.ball.through && chaser.id === throughId
        ? { x: state.ball.through.x, y: state.ball.through.y }
        : { x: state.ball.x + state.ball.vx * 0.18, y: state.ball.y + state.ball.vy * 0.18 };
      moveToward(state, chaser, target, dt, chaser.stamina > 20);
    }
  }
}
export function updateAI(state, dt, events) {
  for (const team of ["home", "away"]) updateKeeper(state, keeperOf(state, team), dt);
  if (state.ball.cross) {
    const cross = state.ball.cross;
    for (const p of state.players) {
      if (p.role === "GK" || p.sentOff || p.id === cross.takerId) continue;
      if (p.team === "home" && p.id === state.activeId) continue;
      const offset = p.team === cross.team ? (p.index % 2 === 0 ? -22 : 22) : (p.index % 2 === 0 ? 14 : -14);
      moveToward(state, p, { x: cross.x, y: cross.y + offset }, dt, true);
    }
    return;
  }
  const owner = state.ball.owner ? playerById(state, state.ball.owner) : null;
  if (state.thirdMan && (state.time > state.thirdMan.until || !owner || owner.team !== state.thirdMan.team)) {
    state.thirdMan = null;
  }
  for (const p of state.players) {
    if (p.role === "GK" || p.sentOff) continue;
    if (p.hasBall) {
      if (p.team === "away") updateCarrierAI(state, p, dt, events);
      continue;
    }
    if (p.team === "home" && p.id === state.activeId) continue;
    if (owner && owner.team !== p.team) continue;
    if (!owner) continue;
    if (state.thirdMan && p.id === state.thirdMan.runnerId && state.time < state.thirdMan.until && owner.team === p.team) {
      // Third-man run: sprint beyond the receiver into the vacated space.
      moveToward(state, p, state.thirdMan.target, dt, p.stamina > 22);
      continue;
    }
    moveToward(state, p, formationTarget(state, p), dt, false);
  }
  updatePressing(state, "away", dt, events);
  updatePressing(state, "home", dt, events);
  chaseLooseBall(state, dt);
}
export function switchActivePlayer(state) {
  const mates = teamPlayers(state, "home").filter((p) => p.role !== "GK");
  if (!mates.length) return null;
  const owner = state.ball.owner ? playerById(state, state.ball.owner) : null;
  if (owner && owner.team === "home") { state.activeId = owner.id; return owner; }
  let best = mates[0], bestD = 1e9;
  for (const p of mates) {
    const d = dist(p, state.ball);
    if (d < bestD) { bestD = d; best = p; }
  }
  state.activeId = best.id;
  return best;
}
export function autoSwitchOnCollect(state) {
  const owner = state.ball.owner ? playerById(state, state.ball.owner) : null;
  if (owner && owner.team === "home") state.activeId = owner.id;
  else if (owner && owner.team === "away") switchActivePlayer(state);
}
export function homeCarrier(state) {
  const a = activePlayer(state);
  return a && a.hasBall ? a : null;
}
export function distributeFromKeeper(state, keeper) {
  const target = bestPassTarget(state, keeper, null, true);
  if (target) throughBall(state, keeper, target, null);
}
