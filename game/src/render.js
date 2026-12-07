// Rendering: night pitch, marked areas, kits, crowd, scoreboard, banners and result screens.
import { GOAL, PALETTE, PITCH, SCOREBAR_H, VIEW, clamp, formatClock } from "./config.js";
import { activePlayer, possessionPercent } from "./world.js";

export function drawGame(ctx, state, input) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawNightBackdrop(ctx, state);
  drawCrowd(ctx, state, true);
  drawPitch(ctx, state);
  drawThroughLane(ctx, state);
  drawPlayers(ctx, state);
  drawBall(ctx, state);
  drawCrowd(ctx, state, false);
  drawScoreboard(ctx, state);
  drawStaminaAndCharge(ctx, state, input);
  drawBanner(ctx, state);
  if (state.mode === "menu") drawMenu(ctx, state);
  if (state.mode === "fulltime") drawFullTime(ctx, state);
  if (state.mode === "penalty") drawPenaltyHud(ctx, state);
  drawConfetti(ctx, state);
}
export function drawNightBackdrop(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.nightEdge);
  grad.addColorStop(0.5, PALETTE.night);
  grad.addColorStop(1, "#04101f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 46; i++) {
    const x = (i * 173 + 41) % VIEW.width;
    const y = 8 + ((i * 67) % 44);
    ctx.fillRect(x, y, 2, 2);
  }
  const moon = ctx.createRadialGradient(1160, 34, 4, 1160, 34, 44);
  moon.addColorStop(0, "rgba(255,241,180,0.95)");
  moon.addColorStop(1, "rgba(255,241,180,0)");
  ctx.fillStyle = moon;
  ctx.beginPath(); ctx.arc(1160, 34, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff3b0";
  ctx.beginPath(); ctx.arc(1160, 34, 15, 0, Math.PI * 2); ctx.fill();
  drawFloodlightGlow(ctx, 120, 70);
  drawFloodlightGlow(ctx, 1160, 70);
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  ctx.fillRect(0, SCOREBAR_H, VIEW.width, 3);
  if (state.crowdEnergy > 0.6) {
    ctx.fillStyle = "rgba(255,209,102,0.08)";
    ctx.fillRect(0, SCOREBAR_H, VIEW.width, 54);
  }
}
export function drawFloodlightGlow(ctx, x, y) {
  const g = ctx.createRadialGradient(x, y, 4, x, y, 130);
  g.addColorStop(0, "rgba(255,255,220,0.34)");
  g.addColorStop(1, "rgba(255,255,220,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, 130, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#eef6ff";
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(x + i * 13, y, 4, 0, Math.PI * 2); ctx.fill(); }
}
export function drawCrowd(ctx, state, top) {
  const y0 = top ? SCOREBAR_H + 4 : PITCH.y + PITCH.h + 8;
  const rows = top ? 3 : 3;
  const jump = state.crowdEnergy > 0.55 ? Math.abs(Math.sin(state.time * 9)) * 7 : Math.abs(Math.sin(state.time * 2.2)) * 1.5;
  ctx.fillStyle = top ? "#102a43" : "#0b2038";
  ctx.fillRect(40, y0, VIEW.width - 80, rows * 13 + 6);
  const colors = ["#f7c948", "#19b8a6", "#ffffff", "#ff7a59", "#b388ff", "#7dd3fc"];
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < 92; i++) {
      const x = 52 + i * 12.7 + (r % 2) * 5;
      const y = y0 + 8 + r * 13 - ((i + r) % 3 === 0 ? jump : jump * 0.35);
      ctx.fillStyle = colors[(i * 7 + r * 3) % colors.length];
      ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(x - 3, y + 3, 6, 5);
    }
  }
  if (top) {
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(4,18,36,0.88)";
    const label = "MIDNIGHT LEAGUE  •  NIGHT STADIUM";
    const w = ctx.measureText(label).width + 28;
    roundRect(ctx, VIEW.width / 2 - w / 2, y0 + 2, w, 18, 8); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.fillText(label, VIEW.width / 2, y0 + 15);
  }
}
export function drawPitch(ctx, state) {
  const { x, y, w, h } = PITCH;
  ctx.fillStyle = "#0a2e18";
  roundRect(ctx, x - 18, y - 14, w + 36, h + 28, 18); ctx.fill();
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }
  const light = ctx.createRadialGradient(VIEW.width / 2, y + h / 2, 80, VIEW.width / 2, y + h / 2, 720);
  light.addColorStop(0, "rgba(255,255,255,0.10)");
  light.addColorStop(1, "rgba(0,0,0,0.18)");
  ctx.fillStyle = light; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.grassLine;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  line(ctx, x + w / 2, y, x + w / 2, y + h);
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 82, 0, Math.PI * 2); ctx.stroke();
  spot(ctx, x + w / 2, y + h / 2);
  drawPenaltyArea(ctx, x, y, w, h, 1);
  drawPenaltyArea(ctx, x, y, w, h, -1);
  cornerArc(ctx, x, y, 0);
  cornerArc(ctx, x + w, y, Math.PI / 2);
  cornerArc(ctx, x + w, y + h, Math.PI);
  cornerArc(ctx, x, y + h, -Math.PI / 2);
  drawGoal(ctx, x, y + h / 2, -1);
  drawGoal(ctx, x + w, y + h / 2, 1);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.font = "bold 22px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("MIDNIGHT LEAGUE", x + w / 2, y + h - 18);
}
export function drawPenaltyArea(ctx, x, y, w, h, side) {
  const cy = y + h / 2;
  const boxW = 150, boxH = 330, smallW = 58, smallH = 170;
  ctx.strokeStyle = PALETTE.grassLine; ctx.lineWidth = 3;
  if (side === 1) {
    ctx.strokeRect(x, cy - boxH / 2, boxW, boxH);
    ctx.strokeRect(x, cy - smallH / 2, smallW, smallH);
    spot(ctx, x + 104, cy);
    ctx.beginPath(); ctx.arc(x + 104, cy, 64, -0.95, 0.95); ctx.stroke();
  } else {
    ctx.strokeRect(x + w - boxW, cy - boxH / 2, boxW, boxH);
    ctx.strokeRect(x + w - smallW, cy - smallH / 2, smallW, smallH);
    spot(ctx, x + w - 104, cy);
    ctx.beginPath(); ctx.arc(x + w - 104, cy, 64, Math.PI - 0.95, Math.PI + 0.95); ctx.stroke();
  }
}
export function drawGoal(ctx, gx, cy, dir) {
  const top = cy - GOAL.mouth / 2, bottom = cy + GOAL.mouth / 2;
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(dir === 1 ? gx : gx - GOAL.depth, top, GOAL.depth, GOAL.mouth);
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const yy = top + (GOAL.mouth / 4) * i;
    line(ctx, dir === 1 ? gx : gx - GOAL.depth, yy, dir === 1 ? gx + GOAL.depth : gx, yy);
  }
  for (let i = 0; i <= 3; i++) {
    const xx = gx + dir * (GOAL.depth / 3) * i;
    line(ctx, xx, top, xx, bottom);
  }
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5;
  line(ctx, gx, top, gx, bottom);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(gx, top, GOAL.postRadius, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gx, bottom, GOAL.postRadius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dir === 1 ? PALETTE.away : PALETTE.home;
  ctx.font = "bold 10px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(dir === 1 ? "AWAY GOAL" : "HOME GOAL", gx + dir * 14, top - 8);
}
export function drawThroughLane(ctx, state) {
  const b = state.ball;
  if (b.through) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,209,102,0.95)";
    ctx.lineWidth = 4; ctx.setLineDash([12, 9]);
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.through.x, b.through.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255,209,102,0.95)";
    ctx.beginPath(); ctx.arc(b.through.x, b.through.y, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#102a43"; ctx.font = "bold 12px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("SPACE", b.through.x, b.through.y - 16);
    ctx.restore();
  }
  if (state.shotStage === "cover" || state.shotStage === "through") {
    const a = activePlayer(state);
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + 190, a.y - 66); ctx.stroke();
    ctx.restore();
  }
}
export function drawPlayers(ctx, state) {
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, state, p);
}
export function drawPlayer(ctx, state, p) {
  const isActive = p.id === state.activeId && p.team === "home";
  const dive = p.diveT > 0;
  ctx.fillStyle = "rgba(0,0,0,0.30)";
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 15, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (isActive) {
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y + 2, 21 + Math.sin(state.time * 6) * 1.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 34); ctx.lineTo(p.x - 7, p.y - 44); ctx.lineTo(p.x + 7, p.y - 44); ctx.closePath(); ctx.fill();
  }
  const bob = Math.sin(p.runPhase) * (Math.hypot(p.vx, p.vy) > 10 ? 1.6 : 0.4);
  const stretch = dive ? 1.45 : 1;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  if (dive) ctx.rotate(p.diveDir * 0.55);
  ctx.scale(stretch * 1.18, 1.18);
  const jersey = p.role === "GK" ? (p.team === "home" ? PALETTE.keeperHome : PALETTE.keeperAway) : (p.team === "home" ? PALETTE.home : PALETTE.away);
  const trim = p.team === "home" ? PALETTE.homeDark : PALETTE.awayDark;
  const shorts = p.team === "home" ? PALETTE.homeShorts : PALETTE.awayShorts;
  ctx.fillStyle = shorts;
  roundRect(ctx, -9, 6, 18, 11, 4); ctx.fill();
  ctx.strokeStyle = trim; ctx.lineWidth = 4; ctx.lineCap = "round";
  const legSwing = Math.sin(p.runPhase) * 6;
  line(ctx, -5, 15, -6 + legSwing * 0.4, 24);
  line(ctx, 5, 15, 6 - legSwing * 0.4, 24);
  ctx.fillStyle = jersey;
  roundRect(ctx, -12, -10, 24, 19, 7); ctx.fill();
  ctx.fillStyle = trim; ctx.fillRect(-12, 3, 24, 4);
  ctx.strokeStyle = jersey; ctx.lineWidth = 5;
  const arm = p.kickT > 0 ? 10 : Math.sin(p.runPhase) * 4;
  line(ctx, -11, -4, -17, 4 + arm * 0.3);
  line(ctx, 11, -4, 17, 4 - arm * 0.3);
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(0, -17, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#1c2430";
  ctx.beginPath(); ctx.arc(0, -20, 8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 10px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(String(p.index + 1), 0, 3);
  ctx.restore();
  if (p.hasBall) {
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "bold 10px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(p.name.toUpperCase(), p.x, p.y - 30);
  }
  if (isActive) drawMiniStamina(ctx, p);
}
export function drawMiniStamina(ctx, p) {
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  roundRect(ctx, p.x - 20, p.y + 27, 40, 6, 3); ctx.fill();
  ctx.fillStyle = p.stamina > 35 ? "#7CFC9A" : "#ff7a59";
  roundRect(ctx, p.x - 19, p.y + 28, 38 * clamp(p.stamina / 100, 0, 1), 4, 2); ctx.fill();
}
export function drawBall(ctx, state) {
  const b = state.ball;
  ctx.save();
  for (let i = 0; i < b.trail.length; i++) {
    const t = b.trail[i];
    ctx.fillStyle = `rgba(255,255,255,${0.05 + i * 0.016})`;
    ctx.beginPath(); ctx.arc(t.x, t.y - t.z * 0.35, 5 + i * 0.25, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 7, 10 + b.z * 0.04, 4, 0, 0, Math.PI * 2); ctx.fill();
  const by = b.y - b.z * 0.42;
  ctx.fillStyle = PALETTE.ball;
  ctx.strokeStyle = "#102a43"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(b.x, by, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.ballPatch;
  ctx.beginPath(); ctx.arc(b.x - 2, by - 1, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + 4.5, by + 3.5, 2.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + 3.5, by - 4.5, 2.3, 0, Math.PI * 2); ctx.fill();
  if (b.z > 8) {
    ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.setLineDash([3, 4]);
    line(ctx, b.x, by + 9, b.x, b.y + 6);
  }
  ctx.restore();
}
export function drawScoreboard(ctx, state) {
  ctx.fillStyle = "rgba(4,18,36,0.96)";
  ctx.fillRect(0, 0, VIEW.width, SCOREBAR_H);
  ctx.fillStyle = PALETTE.gold; ctx.fillRect(0, SCOREBAR_H - 3, VIEW.width, 3);
  ctx.textAlign = "left";
  ctx.fillStyle = PALETTE.home; ctx.font = "bold 17px system-ui, sans-serif";
  ctx.fillText("MIDNIGHT", 26, 24);
  ctx.fillStyle = PALETTE.muted; ctx.font = "12px system-ui, sans-serif";
  ctx.fillText("yellow kits  •  you", 26, 43);
  ctx.fillStyle = PALETTE.away; ctx.font = "bold 17px system-ui, sans-serif"; ctx.textAlign = "right";
  ctx.fillText("VISITORS", VIEW.width - 26, 24);
  ctx.fillStyle = PALETTE.muted; ctx.font = "12px system-ui, sans-serif";
  ctx.fillText("teal kits  •  AI", VIEW.width - 26, 43);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 34px system-ui, sans-serif";
  ctx.fillText(`${state.score.home}  -  ${state.score.away}`, VIEW.width / 2 - 72, 39);
  ctx.fillStyle = PALETTE.gold; ctx.font = "bold 26px system-ui, sans-serif";
  ctx.fillText(formatClock(state.clock), VIEW.width / 2 + 104, 39);
  ctx.fillStyle = PALETTE.muted; ctx.font = "bold 11px system-ui, sans-serif";
  ctx.fillText(state.mode === "fulltime" ? "FULL TIME" : state.half === 1 ? "1ST HALF" : "2ND HALF", VIEW.width / 2 + 104, 52);
  ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.font = "11px system-ui, sans-serif";
  ctx.fillText("SCORE", VIEW.width / 2 - 72, 52);
  ctx.fillText("MATCH CLOCK", VIEW.width / 2 + 104, 14);
  const poss = possessionPercent(state);
  ctx.fillStyle = PALETTE.home; ctx.fillRect(300, 47, poss.home * 1.5, 5);
  ctx.fillStyle = PALETTE.away; ctx.fillRect(300 + poss.home * 1.5, 47, poss.away * 1.5, 5);
  ctx.fillStyle = PALETTE.muted; ctx.font = "10px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(`possession ${poss.home}%`, 300, 43);
}
export function drawStaminaAndCharge(ctx, state, input) {
  const a = activePlayer(state);
  ctx.fillStyle = "rgba(4,18,36,0.88)";
  roundRect(ctx, 24, VIEW.height - 54, 300, 40, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelLine; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 12px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(`STAMINA  ${a.name}`, 38, VIEW.height - 36);
  ctx.fillStyle = "rgba(255,255,255,0.18)"; roundRect(ctx, 38, VIEW.height - 30, 170, 9, 4); ctx.fill();
  ctx.fillStyle = a.stamina > 35 ? "#7CFC9A" : "#ff7a59";
  roundRect(ctx, 38, VIEW.height - 30, 170 * clamp(a.stamina / 100, 0, 1), 9, 4); ctx.fill();
  ctx.fillStyle = PALETTE.muted; ctx.font = "11px system-ui, sans-serif";
  ctx.fillText(a.sprinting ? "SPRINTING" : "Shift sprint", 218, VIEW.height - 22);
  if (state.charging || state.charge > 0) {
    ctx.fillStyle = "rgba(4,18,36,0.9)";
    roundRect(ctx, VIEW.width / 2 - 130, VIEW.height - 58, 260, 44, 10); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 12px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("SHOT POWER", VIEW.width / 2, VIEW.height - 40);
    ctx.fillStyle = "rgba(255,255,255,0.18)"; roundRect(ctx, VIEW.width / 2 - 105, VIEW.height - 32, 210, 11, 5); ctx.fill();
    const grad = ctx.createLinearGradient(VIEW.width / 2 - 105, 0, VIEW.width / 2 + 105, 0);
    grad.addColorStop(0, "#7CFC9A"); grad.addColorStop(0.6, "#ffd166"); grad.addColorStop(1, "#ff5a5a");
    ctx.fillStyle = grad; roundRect(ctx, VIEW.width / 2 - 105, VIEW.height - 32, 210 * clamp(state.charge, 0, 1), 11, 5); ctx.fill();
  }
  ctx.font = "12px system-ui, sans-serif";
  const hint = "WASD move  •  X pass  •  C through ball  •  Hold Space shoot  •  Q switch";
  const hintW = ctx.measureText(hint).width + 24;
  ctx.fillStyle = "rgba(4,18,36,0.88)";
  roundRect(ctx, VIEW.width - 24 - hintW, VIEW.height - 54, hintW, 40, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelLine; ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.92)"; ctx.textAlign = "right";
  ctx.fillText(hint, VIEW.width - 36, VIEW.height - 29);
  if (input && input.mouse && input.mouse.inside) {
    ctx.strokeStyle = "rgba(255,209,102,0.9)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(input.mouse.x, input.mouse.y, 10, 0, Math.PI * 2); ctx.stroke();
    line(ctx, input.mouse.x - 14, input.mouse.y, input.mouse.x + 14, input.mouse.y);
    line(ctx, input.mouse.x, input.mouse.y - 14, input.mouse.x, input.mouse.y + 14);
  }
}
export function drawBanner(ctx, state) {
  if (state.mode === "celebration") {
    ctx.fillStyle = "rgba(4,18,36,0.35)"; ctx.fillRect(0, 210, VIEW.width, 170);
    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.gold; ctx.font = "bold 92px system-ui, sans-serif";
    ctx.fillText("GOAL!", VIEW.width / 2, 300);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 26px system-ui, sans-serif";
    ctx.fillText(`${state.lastScorer} scores  •  Midnight ${state.score.home} - ${state.score.away} Visitors`, VIEW.width / 2, 342);
  }
  if (state.mode === "halftime") {
    panel(ctx, VIEW.width / 2 - 250, 270, 500, 150, "HALF TIME");
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 34px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(`${state.score.home}  -  ${state.score.away}`, VIEW.width / 2, 345);
    ctx.fillStyle = PALETTE.muted; ctx.font = "16px system-ui, sans-serif";
    ctx.fillText("Second half starts in a moment. Press Enter to continue now.", VIEW.width / 2, 378);
  }
  if (state.messageT > 0 && state.message) {
    ctx.fillStyle = "rgba(4,18,36,0.9)";
    roundRect(ctx, VIEW.width / 2 - 260, 132, 520, 42, 12); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 18px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(state.message, VIEW.width / 2, 160);
  }
  if (state.paused) {
    panel(ctx, VIEW.width / 2 - 210, 300, 420, 130, "PAUSED");
    ctx.fillStyle = PALETTE.muted; ctx.font = "16px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Press P or Enter to resume", VIEW.width / 2, 380);
  }
}
export function drawMenu(ctx, state) {
  ctx.fillStyle = "rgba(3,14,28,0.58)"; ctx.fillRect(0, SCOREBAR_H, VIEW.width, VIEW.height - SCOREBAR_H);
  panel(ctx, VIEW.width / 2 - 360, 150, 720, 470, "");
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.gold; ctx.font = "bold 58px system-ui, sans-serif";
  ctx.fillText("MIDNIGHT LEAGUE", VIEW.width / 2, 228);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 22px system-ui, sans-serif";
  ctx.fillText("5v5 night soccer  •  stamina  •  through balls  •  full time", VIEW.width / 2, 264);
  ctx.fillStyle = PALETTE.muted; ctx.font = "16px system-ui, sans-serif";
  ctx.fillText("Build the move. Sprinting drains stamina, a through ball beats the press,", VIEW.width / 2, 300);
  ctx.fillText("and a charged shot rises and bends. Chasing the ball alone will not win.", VIEW.width / 2, 324);
  drawButton(ctx, VIEW.width / 2 - 170, 352, 340, 56, "▶  PLAY MATCH  (Enter)", true);
  drawButton(ctx, VIEW.width / 2 - 170, 422, 340, 50, "PENALTY PRACTICE  (T)", false);
  ctx.fillStyle = "#ffffff"; ctx.font = "15px system-ui, sans-serif";
  ctx.fillText("WASD / arrows move   Shift sprint   X short pass   C through ball", VIEW.width / 2, 512);
  ctx.fillText("Hold Space to charge a shot, release to strike   Q switch   Mouse aims passes", VIEW.width / 2, 538);
  ctx.fillStyle = PALETTE.muted; ctx.font = "13px system-ui, sans-serif";
  ctx.fillText("A 3-minute match plays to a 90:00 clock, with half time, saves, posts and a result screen.", VIEW.width / 2, 574);
}
export function drawFullTime(ctx, state) {
  ctx.fillStyle = "rgba(3,14,28,0.62)"; ctx.fillRect(0, SCOREBAR_H, VIEW.width, VIEW.height - SCOREBAR_H);
  panel(ctx, VIEW.width / 2 - 380, 128, 760, 520, "");
  ctx.textAlign = "center";
  drawTrophy(ctx, VIEW.width / 2, 196);
  ctx.fillStyle = PALETTE.gold; ctx.font = "bold 44px system-ui, sans-serif";
  ctx.fillText("FULL TIME", VIEW.width / 2, 286);
  const winner = state.score.home > state.score.away ? "Midnight win the night!" : state.score.away > state.score.home ? "Visitors take it" : "Honours even";
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 28px system-ui, sans-serif";
  ctx.fillText(`Midnight  ${state.score.home}  -  ${state.score.away}  Visitors`, VIEW.width / 2, 328);
  ctx.fillStyle = PALETTE.muted; ctx.font = "17px system-ui, sans-serif";
  ctx.fillText(winner, VIEW.width / 2, 356);
  const poss = possessionPercent(state);
  const rows = [
    ["Shots", state.stats.shots.home, state.stats.shots.away],
    ["On target", state.stats.onTarget.home, state.stats.onTarget.away],
    ["Passes", state.stats.passes.home, state.stats.passes.away],
    ["Saves", state.stats.saves.home, state.stats.saves.away],
    ["Tackles", state.stats.tackles.home, state.stats.tackles.away],
    ["Possession", `${poss.home}%`, `${poss.away}%`],
  ];
  ctx.font = "bold 16px system-ui, sans-serif";
  rows.forEach((row, i) => {
    const y = 402 + i * 30;
    ctx.fillStyle = PALETTE.home; ctx.textAlign = "right"; ctx.fillText(String(row[1]), VIEW.width / 2 - 90, y);
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.fillText(row[0], VIEW.width / 2, y);
    ctx.fillStyle = PALETTE.away; ctx.textAlign = "left"; ctx.fillText(String(row[2]), VIEW.width / 2 + 90, y);
  });
  const scorers = state.players.filter((p) => p.goals > 0).map((p) => `${p.name} ${p.goals}`).join("  •  ") || "No goals";
  ctx.fillStyle = PALETTE.muted; ctx.font = "14px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(`Scorers: ${scorers}`, VIEW.width / 2, 596);
  drawButton(ctx, VIEW.width / 2 - 160, 616, 320, 48, "PLAY AGAIN  (Enter)", true);
}
export function drawPenaltyHud(ctx, state) {
  const pen = state.penalty;
  if (!pen) return;
  ctx.fillStyle = "rgba(4,18,36,0.92)";
  roundRect(ctx, VIEW.width / 2 - 280, 126, 560, 86, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelLine; ctx.stroke();
  ctx.textAlign = "center"; ctx.fillStyle = "#ffffff"; ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillText(`PENALTY PRACTICE  •  Round ${Math.min(pen.round, 5)}/5  •  Scored ${pen.scored}`, VIEW.width / 2, 160);
  ctx.fillStyle = PALETTE.muted; ctx.font = "15px system-ui, sans-serif";
  ctx.fillText(pen.phase === "aim" ? "Move mouse or W/S to aim, hold Space and release to shoot" : pen.result || "Shot away...", VIEW.width / 2, 190);
  if (pen.phase === "aim") {
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(PITCH.x + PITCH.w, pen.aimY, 14, 0, Math.PI * 2); ctx.stroke();
    line(ctx, PITCH.x + PITCH.w - 20, pen.aimY, PITCH.x + PITCH.w + 20, pen.aimY);
  }
}
export function drawConfetti(ctx, state) {
  for (const c of state.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y); ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}
export function drawTrophy(ctx, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath(); ctx.moveTo(-28, -28); ctx.lineTo(28, -28); ctx.lineTo(20, 8); ctx.quadraticCurveTo(0, 24, -20, 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(-34, -12, 14, Math.PI * 0.4, Math.PI * 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(34, -12, 14, -Math.PI * 0.5, Math.PI * 0.6); ctx.stroke();
  ctx.fillRect(-5, 20, 10, 16); ctx.fillRect(-22, 36, 44, 8);
  ctx.fillStyle = "#102a43"; ctx.font = "bold 20px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("★", 0, 2);
  ctx.restore();
}
export function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = PALETTE.panelLine; ctx.lineWidth = 2; ctx.stroke();
  if (title) {
    ctx.fillStyle = PALETTE.gold; ctx.font = "bold 30px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(title, x + w / 2, y + 46);
  }
}
export function drawButton(ctx, x, y, w, h, label, primary) {
  ctx.fillStyle = primary ? PALETTE.gold : "rgba(255,255,255,0.12)";
  roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = primary ? "#fff3b0" : PALETTE.panelLine; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = primary ? "#102a43" : "#ffffff";
  ctx.font = "bold 18px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(label, x + w / 2, y + h / 2 + 7);
}
export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y); ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr); ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr); ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}
export function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
export function spot(ctx, x, y) {
  ctx.fillStyle = PALETTE.grassLine;
  ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
}
export function cornerArc(ctx, x, y, start) {
  ctx.beginPath(); ctx.arc(x, y, 16, start, start + Math.PI / 2); ctx.stroke();
}
