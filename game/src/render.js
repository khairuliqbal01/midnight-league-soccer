// Rendering: night pitch with weather, patterned club kits with name
// labels and stamina bars, a crowd that waves as attacks build, net
// ripples on goals, scoreboard with momentum, live commentary ticker,
// set-piece and shootout HUDs, league menu, half-time team talk and the
// full-time big-stat tiles and table screens.
import { FORMATIONS, GOAL, MENTALITIES, PALETTE, PITCH, SCOREBAR_H, VIEW, clamp, formatClock } from "./config.js";
import { activePlayer, manOfMatch, passAccuracy, possessionPercent } from "./world.js";
import { sortedTable, teamName, TOTAL_ROUNDS } from "./league.js";
import { MENU_BUTTONS } from "./input.js";

export function drawGame(ctx, state, input) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawNightBackdrop(ctx, state);
  drawCrowd(ctx, state, true);
  drawPitch(ctx, state);
  drawThroughLane(ctx, state);
  drawPlayers(ctx, state);
  drawBall(ctx, state);
  drawWeather(ctx, state);
  drawCrowd(ctx, state, false);
  drawSentOff(ctx, state);
  drawScoreboard(ctx, state);
  drawBottomHud(ctx, state, input);
  drawBanner(ctx, state);
  if (state.mode === "restart") drawSetPieceHud(ctx, state);
  if (state.mode === "menu") drawMenu(ctx, state);
  if (state.mode === "fulltime") drawFullTime(ctx, state);
  if (state.mode === "penalty") drawPenaltyHud(ctx, state);
  if (state.mode === "shootout") drawShootoutHud(ctx, state);
  drawConfetti(ctx, state);
}
export function teamColors(state, team) {
  return state.teams[team].colors;
}
export function drawNightBackdrop(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.nightEdge);
  grad.addColorStop(0.5, PALETTE.night);
  grad.addColorStop(1, "#04101f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  if (state.weatherKey !== "fog") {
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    for (let i = 0; i < 46; i++) {
      const x = (i * 173 + 41) % VIEW.width;
      const y = 8 + ((i * 67) % 44);
      ctx.fillRect(x, y, 2, 2);
    }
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
  const rows = 3;
  const jump = state.crowdEnergy > 0.55 ? Math.abs(Math.sin(state.time * 9)) * 7 : Math.abs(Math.sin(state.time * 2.2)) * 1.5;
  ctx.fillStyle = top ? "#102a43" : "#0b2038";
  ctx.fillRect(40, y0, VIEW.width - 80, rows * 13 + 6);
  const colors = ["#f7c948", state.teams.away.colors.jersey, "#ffffff", "#ff7a59", "#b388ff", "#7dd3fc"];
  const wave = state.crowdEnergy > 0.6;
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < 92; i++) {
      const x = 52 + i * 12.7 + (r % 2) * 5;
      // A Mexican wave rolls along the stand while the attack builds.
      const lift = wave ? Math.max(0, Math.sin(state.time * 6.5 - i * 0.4 - r * 0.7)) * 8 : ((i + r) % 3 === 0 ? jump : jump * 0.35);
      const y = y0 + 8 + r * 13 - lift;
      ctx.fillStyle = colors[(i * 7 + r * 3) % colors.length];
      ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(x - 3, y + 3, 6, 5);
    }
  }
  if (top) {
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(4,18,36,0.88)";
    const label = state.crowdBannerT > 0 && state.crowdBanner ? state.crowdBanner : "MIDNIGHT LEAGUE  •  NIGHT STADIUM";
    const w = ctx.measureText(label).width + 28;
    roundRect(ctx, VIEW.width / 2 - w / 2, y0 + 2, w, 18, 8); ctx.fill();
    ctx.fillStyle = state.crowdBannerT > 0 ? PALETTE.gold : "rgba(255,255,255,0.92)";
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
  drawCornerFlags(ctx, state);
  drawGoal(ctx, state, x, y + h / 2, -1);
  drawGoal(ctx, state, x + w, y + h / 2, 1);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.font = "bold 22px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("MIDNIGHT LEAGUE", x + w / 2, y + h - 18);
}
export function drawCornerFlags(ctx, state) {
  const corners = [
    { x: PITCH.x, y: PITCH.y }, { x: PITCH.x + PITCH.w, y: PITCH.y },
    { x: PITCH.x + PITCH.w, y: PITCH.y + PITCH.h }, { x: PITCH.x, y: PITCH.y + PITCH.h },
  ];
  for (const c of corners) {
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
    line(ctx, c.x, c.y, c.x, c.y - 16);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.moveTo(c.x, c.y - 16); ctx.lineTo(c.x + 11, c.y - 12); ctx.lineTo(c.x, c.y - 8); ctx.closePath(); ctx.fill();
  }
  void state;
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
export function drawGoal(ctx, state, gx, cy, dir) {
  const top = cy - GOAL.mouth / 2, bottom = cy + GOAL.mouth / 2;
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(dir === 1 ? gx : gx - GOAL.depth, top, GOAL.depth, GOAL.mouth);
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const yy = top + (GOAL.mouth / 4) * i;
    line(ctx, dir === 1 ? gx : gx - GOAL.depth, yy, dir === 1 ? gx + GOAL.depth : gx, yy);
  }
  const rippleAge = state.time - (state.netRippleAt ?? -99);
  const bulge = state.netRippleSide === dir && rippleAge >= 0 && rippleAge < 0.8 ? Math.sin((rippleAge / 0.8) * Math.PI) * 11 : 0;
  for (let i = 0; i <= 3; i++) {
    const xx = gx + dir * ((GOAL.depth / 3) * i + bulge * (i / 3));
    line(ctx, xx, top, xx, bottom);
  }
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5;
  line(ctx, gx, top, gx, bottom);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(gx, top, GOAL.postRadius, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(gx, bottom, GOAL.postRadius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dir === 1 ? state.teams.away.colors.jersey : PALETTE.home;
  ctx.font = "bold 10px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(dir === 1 ? `${state.teams.away.short} GOAL` : "MID GOAL", clamp(gx + dir * 14, 44, VIEW.width - 44), top - 8);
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
  if (b.cross) {
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 3; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(b.cross.x, b.cross.y, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 11px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("CROSS", b.cross.x, b.cross.y - 24);
    ctx.restore();
  }
  const sp = state.setPiece;
  if (sp && sp.phase === "ready" && sp.type === "corner") {
    const dir = sp.team === "home" ? 1 : -1;
    const goalX = sp.team === "home" ? PITCH.x + PITCH.w : PITCH.x;
    const tx = goalX - dir * 66;
    const ty = clamp(sp.aimY, PITCH.y + PITCH.h / 2 - 100, PITCH.y + PITCH.h / 2 + 100);
    ctx.save();
    ctx.strokeStyle = "rgba(255,209,102,0.9)"; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(b.x, b.y);
    ctx.quadraticCurveTo((b.x + tx) / 2, Math.min(b.y, ty) - 60, tx, ty); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath(); ctx.arc(tx, ty, 8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (state.shotStage === "cover") {
    const a = activePlayer(state);
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.65)"; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(a.x + 190, a.y - 66); ctx.stroke();
    ctx.restore();
  }
}
export function drawPlayers(ctx, state) {
  const sorted = [...state.players].filter((p) => !p.sentOff).sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, state, p);
}
export function drawPlayer(ctx, state, p) {
  const isActive = p.id === state.activeId && p.team === "home";
  const dive = p.diveT > 0;
  const colors = teamColors(state, p.team);
  const jumpLift = p.jumpT > 0 ? Math.sin(((0.5 - p.jumpT) / 0.5) * Math.PI) * 11 : 0;
  ctx.fillStyle = "rgba(0,0,0,0.30)";
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, 16 - jumpLift * 0.35, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (isActive) {
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p.x, p.y + 3, 25 + Math.sin(state.time * 6) * 1.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(p.x, p.y - 46); ctx.lineTo(p.x - 7, p.y - 56); ctx.lineTo(p.x + 7, p.y - 56); ctx.closePath(); ctx.fill();
  }
  const bob = Math.sin(p.runPhase) * (Math.hypot(p.vx, p.vy) > 10 ? 1.6 : 0.4);
  const stretch = dive ? 1.45 : 1;
  ctx.save();
  ctx.translate(p.x, p.y + bob - jumpLift);
  if (dive) ctx.rotate(p.diveDir * 0.55);
  ctx.scale(stretch * 1.32, 1.32);
  const jersey = p.role === "GK" ? colors.keeper : colors.jersey;
  const trim = colors.dark;
  const shorts = colors.shorts;
  ctx.fillStyle = shorts;
  roundRect(ctx, -9, 6, 18, 11, 4); ctx.fill();
  ctx.strokeStyle = trim; ctx.lineWidth = 4; ctx.lineCap = "round";
  const legSwing = Math.sin(p.runPhase) * 6;
  line(ctx, -5, 15, -6 + legSwing * 0.4, 24);
  line(ctx, 5, 15, 6 - legSwing * 0.4, 24);
  ctx.fillStyle = jersey;
  roundRect(ctx, -12, -10, 24, 19, 7); ctx.fill();
  // Club kit patterns keep the two teams readable at full sprint.
  const pattern = p.role === "GK" ? "solid" : (state.teams[p.team].pattern || "solid");
  ctx.fillStyle = trim;
  if (pattern === "stripes") {
    ctx.fillRect(-9, -10, 4, 19); ctx.fillRect(-2, -10, 4, 19); ctx.fillRect(5, -10, 4, 19);
  } else if (pattern === "sash") {
    ctx.beginPath(); ctx.moveTo(-12, 2); ctx.lineTo(2, -10); ctx.lineTo(8, -10); ctx.lineTo(-6, 9); ctx.lineTo(-12, 9); ctx.closePath(); ctx.fill();
  } else if (pattern === "split") {
    ctx.fillRect(0, -10, 12, 19);
  } else if (pattern === "hoops") {
    ctx.fillRect(-12, -5, 24, 4); ctx.fillRect(-12, 3, 24, 4);
  }
  ctx.fillStyle = trim; ctx.fillRect(-12, 7, 24, 2);
  ctx.strokeStyle = jersey; ctx.lineWidth = 5;
  const arm = p.kickT > 0 ? 10 : Math.sin(p.runPhase) * 4;
  line(ctx, -11, -4, -17, 4 + arm * 0.3);
  line(ctx, 11, -4, 17, 4 - arm * 0.3);
  ctx.fillStyle = p.skin;
  ctx.beginPath(); ctx.arc(0, -17, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#1c2430";
  ctx.beginPath(); ctx.arc(0, -20, 8, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 11px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.strokeStyle = "rgba(4,18,36,0.65)"; ctx.lineWidth = 2.5;
  ctx.strokeText(String(p.index + 1), 0, 3);
  ctx.fillText(String(p.index + 1), 0, 3);
  ctx.restore();
  drawNameLabel(ctx, state, p, isActive);
  drawMiniStamina(ctx, p, isActive);
}
export function drawNameLabel(ctx, state, p, isActive) {
  const colors = teamColors(state, p.team);
  ctx.font = "bold 9px system-ui, sans-serif";
  const label = p.name.toUpperCase();
  const w = ctx.measureText(label).width + 10;
  const y = p.y - 38;
  ctx.fillStyle = isActive ? "rgba(255,209,102,0.95)" : "rgba(4,18,36,0.78)";
  roundRect(ctx, p.x - w / 2, y - 9, w, 13, 6); ctx.fill();
  ctx.fillStyle = colors.jersey;
  ctx.fillRect(p.x - w / 2 + 2, y - 7, 3, 9);
  ctx.fillStyle = isActive ? "#102a43" : "#ffffff";
  ctx.textAlign = "center";
  ctx.fillText(label, p.x + 2, y + 1);
  if (p.yellow > 0) {
    ctx.fillStyle = PALETTE.yellowCard;
    ctx.fillRect(p.x + w / 2 + 2, y - 8, 6, 9);
  }
}
export function drawMiniStamina(ctx, p, isActive) {
  const w = isActive ? 42 : 30;
  const h = isActive ? 6 : 4;
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  roundRect(ctx, p.x - w / 2, p.y + 34, w, h, 3); ctx.fill();
  ctx.fillStyle = p.stamina > 35 ? "#7CFC9A" : "#ff7a59";
  roundRect(ctx, p.x - w / 2 + 1, p.y + 35, (w - 2) * clamp(p.stamina / 100, 0, 1), h - 2, 2); ctx.fill();
}
export function drawSentOff(ctx, state) {
  for (const p of state.players) {
    if (!p.sentOff) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(0.8, 0.8);
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath(); ctx.ellipse(0, 12, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = teamColors(state, p.team).jersey;
    roundRect(ctx, -10, -8, 20, 16, 6); ctx.fill();
    ctx.fillStyle = p.skin;
    ctx.beginPath(); ctx.arc(0, -14, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = PALETTE.redCard;
    ctx.fillRect(p.x + 8, p.y - 20, 6, 9);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 8px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(p.name.toUpperCase(), p.x, p.y + 24);
  }
}
export function drawBall(ctx, state) {
  const b = state.ball;
  ctx.save();
  // Rising shots leave a long golden trail that shows the bend; the ball
  // itself grows with height while its shadow stays on the grass.
  const rising = !!b.shotBy;
  for (let i = 0; i < b.trail.length; i++) {
    const t = b.trail[i];
    const fade = i / Math.max(1, b.trail.length);
    ctx.fillStyle = rising ? `rgba(255,209,102,${0.06 + fade * 0.3})` : `rgba(255,255,255,${0.05 + fade * 0.2})`;
    ctx.beginPath(); ctx.arc(t.x, t.y - t.z * 0.42, 4 + fade * (rising ? 7 : 4), 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "rgba(0,0,0,0.38)";
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 8, 11 + b.z * 0.05, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  const by = b.y - b.z * 0.42;
  const radius = 12 + Math.min(4, b.z * 0.035);
  ctx.fillStyle = PALETTE.ball;
  ctx.strokeStyle = "#102a43"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(b.x, by, radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = PALETTE.ballPatch;
  ctx.beginPath(); ctx.arc(b.x - 2.5, by - 1, 3.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + 5, by + 4, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(b.x + 4, by - 5, 2.6, 0, Math.PI * 2); ctx.fill();
  if (b.z > 8) {
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.setLineDash([3, 4]);
    line(ctx, b.x, by + radius, b.x, b.y + 7);
  }
  ctx.restore();
}
export function drawWeather(ctx, state) {
  if (state.weatherKey === "rain") {
    ctx.save();
    ctx.strokeStyle = "rgba(174,216,255,0.5)";
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 110; i++) {
      const x = (i * 137 + state.time * 260) % (VIEW.width + 60) - 30;
      const y = (i * 89 + state.time * 520) % (VIEW.height + 40) - 20;
      line(ctx, x, y, x - 5, y + 13);
    }
    ctx.fillStyle = "rgba(90,140,200,0.07)";
    ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
    ctx.restore();
  } else if (state.weatherKey === "fog") {
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const x = ((i * 310 + state.time * 14) % (VIEW.width + 300)) - 150;
      const y = 170 + (i * 97) % 480;
      const g = ctx.createRadialGradient(x, y, 10, x, y, 190);
      g.addColorStop(0, "rgba(230,240,250,0.20)");
      g.addColorStop(1, "rgba(230,240,250,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(x, y, 210, 90, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "rgba(220,232,245,0.08)";
    ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
    ctx.restore();
  }
}
export function drawScoreboard(ctx, state) {
  ctx.fillStyle = "rgba(4,18,36,0.96)";
  ctx.fillRect(0, 0, VIEW.width, SCOREBAR_H);
  ctx.fillStyle = PALETTE.gold; ctx.fillRect(0, SCOREBAR_H - 3, VIEW.width, 3);
  ctx.textAlign = "left";
  ctx.fillStyle = PALETTE.home; ctx.font = "bold 17px system-ui, sans-serif";
  ctx.fillText("MIDNIGHT", 26, 24);
  ctx.fillStyle = PALETTE.muted; ctx.font = "11px system-ui, sans-serif";
  ctx.fillText(`you  •  ${FORMATIONS[state.formation.home].label}`, 26, 43);
  ctx.fillStyle = state.teams.away.colors.jersey; ctx.font = "bold 17px system-ui, sans-serif"; ctx.textAlign = "right";
  ctx.fillText(state.teams.away.name.toUpperCase(), VIEW.width - 26, 24);
  ctx.fillStyle = PALETTE.muted; ctx.font = "11px system-ui, sans-serif";
  const roundLabel = state.league.complete ? "LEAGUE COMPLETE" : `ROUND ${Math.min(state.league.round, TOTAL_ROUNDS)}/${TOTAL_ROUNDS}`;
  ctx.fillText(`${state.teams.away.styleLabel || "AI"}  •  ${roundLabel}  •  ${state.weather.label}`, VIEW.width - 26, 43);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 39px system-ui, sans-serif";
  ctx.fillText(`${state.score.home}  -  ${state.score.away}`, VIEW.width / 2 - 74, 40);
  ctx.fillStyle = PALETTE.gold; ctx.font = "bold 30px system-ui, sans-serif";
  ctx.fillText(formatClock(state.clock), VIEW.width / 2 + 106, 40);
  ctx.fillStyle = PALETTE.muted; ctx.font = "bold 11px system-ui, sans-serif";
  ctx.fillText(state.mode === "fulltime" ? "FULL TIME" : state.mode === "shootout" ? "SHOOTOUT" : state.half === 1 ? "1ST HALF" : "2ND HALF", VIEW.width / 2 + 104, 52);
  ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.font = "11px system-ui, sans-serif";
  ctx.fillText("SCORE", VIEW.width / 2 - 72, 52);
  ctx.fillText("MATCH CLOCK", VIEW.width / 2 + 104, 14);
  const poss = possessionPercent(state);
  ctx.fillStyle = PALETTE.home; ctx.fillRect(268, 46, poss.home * 1.1, 7);
  ctx.fillStyle = state.teams.away.colors.jersey; ctx.fillRect(268 + poss.home * 1.1, 46, poss.away * 1.1, 7);
  ctx.fillStyle = PALETTE.muted; ctx.font = "10px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(`possession ${poss.home}%`, 268, 43);
  const mx = 800, mw = 150;
  ctx.fillStyle = "rgba(255,255,255,0.16)"; ctx.fillRect(mx, 45, mw, 8);
  const mom = clamp(state.momentum, -100, 100);
  ctx.fillStyle = mom >= 0 ? PALETTE.home : state.teams.away.colors.jersey;
  if (mom >= 0) ctx.fillRect(mx + mw / 2, 45, (mom / 100) * (mw / 2), 8);
  else ctx.fillRect(mx + mw / 2 + (mom / 100) * (mw / 2), 45, (-mom / 100) * (mw / 2), 8);
  ctx.fillStyle = "#ffffff"; ctx.fillRect(mx + mw / 2 - 1, 43, 2, 12);
  ctx.fillStyle = PALETTE.muted; ctx.font = "10px system-ui, sans-serif";
  ctx.fillText("momentum", mx, 43);
}
export function drawBottomHud(ctx, state, input) {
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
  drawTicker(ctx, state);
  ctx.fillStyle = "rgba(4,18,36,0.88)";
  roundRect(ctx, VIEW.width - 324, VIEW.height - 54, 300, 40, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelLine; ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 11px system-ui, sans-serif"; ctx.textAlign = "left";
  const benchNames = state.bench.filter((p) => !p.usedSub).map((p) => p.name).join(" • ") || "none";
  ctx.fillText(`SUBS ${3 - state.subsUsed} LEFT (B)  •  ${MENTALITIES[state.mentality].label.toUpperCase()} (T)`, VIEW.width - 310, VIEW.height - 36);
  ctx.fillStyle = PALETTE.muted; ctx.font = "11px system-ui, sans-serif";
  ctx.fillText(`Bench: ${benchNames}`, VIEW.width - 310, VIEW.height - 21);
  if (state.charging || state.charge > 0) {
    ctx.fillStyle = "rgba(4,18,36,0.9)";
    roundRect(ctx, VIEW.width / 2 - 130, VIEW.height - 112, 260, 44, 10); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 12px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("SHOT POWER", VIEW.width / 2, VIEW.height - 94);
    ctx.fillStyle = "rgba(255,255,255,0.18)"; roundRect(ctx, VIEW.width / 2 - 105, VIEW.height - 86, 210, 11, 5); ctx.fill();
    const grad = ctx.createLinearGradient(VIEW.width / 2 - 105, 0, VIEW.width / 2 + 105, 0);
    grad.addColorStop(0, "#7CFC9A"); grad.addColorStop(0.6, "#ffd166"); grad.addColorStop(1, "#ff5a5a");
    ctx.fillStyle = grad; roundRect(ctx, VIEW.width / 2 - 105, VIEW.height - 86, 210 * clamp(state.charge, 0, 1), 11, 5); ctx.fill();
  }
  if (input && input.mouse && input.mouse.inside && state.mode === "playing") {
    ctx.strokeStyle = "rgba(255,209,102,0.9)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(input.mouse.x, input.mouse.y, 10, 0, Math.PI * 2); ctx.stroke();
    line(ctx, input.mouse.x - 14, input.mouse.y, input.mouse.x + 14, input.mouse.y);
    line(ctx, input.mouse.x, input.mouse.y - 14, input.mouse.x, input.mouse.y + 14);
  }
}
export function drawTicker(ctx, state) {
  const x = 340, w = 600, y = VIEW.height - 58;
  ctx.fillStyle = "rgba(4,18,36,0.9)";
  roundRect(ctx, x, y, w, 48, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelLine; ctx.stroke();
  ctx.fillStyle = PALETTE.gold; ctx.font = "bold 10px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("LIVE COMMENTARY", x + 12, y + 14);
  const lines = state.commentary;
  const latest = lines[lines.length - 1];
  const previous = lines[lines.length - 2];
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 14px system-ui, sans-serif";
  const latestText = latest ? `${latest.clock}  ${latest.text}` : "Welcome to the Midnight League.";
  ctx.fillText(truncate(ctx, latestText, w - 24), x + 12, y + 32);
  if (previous) {
    ctx.fillStyle = "rgba(207,230,255,0.65)"; ctx.font = "11px system-ui, sans-serif";
    ctx.fillText(truncate(ctx, `${previous.clock}  ${previous.text}`, w - 24), x + 12, y + 45);
  }
}
export function truncate(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let t = text;
  while (t.length > 4 && ctx.measureText(t + "…").width > maxWidth) t = t.slice(0, -1);
  return t + "…";
}
export function drawBanner(ctx, state) {
  if (state.mode === "celebration") {
    ctx.fillStyle = "rgba(4,18,36,0.35)"; ctx.fillRect(0, 210, VIEW.width, 180);
    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.gold; ctx.font = "bold 92px system-ui, sans-serif";
    ctx.fillText("GOAL!", VIEW.width / 2, 300);
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 26px system-ui, sans-serif";
    ctx.fillText(`${state.lastScorer} scores  •  Midnight ${state.score.home} - ${state.score.away} ${state.teams.away.name}`, VIEW.width / 2, 342);
    if (state.lastAssist) {
      ctx.fillStyle = PALETTE.muted; ctx.font = "bold 18px system-ui, sans-serif";
      ctx.fillText(`Assist: ${state.lastAssist}`, VIEW.width / 2, 370);
    }
  }
  if (state.mode === "halftime") drawHalfTime(ctx, state);
  if (state.messageT > 0 && state.message && state.mode !== "menu") {
    ctx.fillStyle = "rgba(4,18,36,0.9)";
    roundRect(ctx, VIEW.width / 2 - 280, 124, 560, 42, 12); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 17px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(truncate(ctx, state.message, 540), VIEW.width / 2, 151);
  }
  if (state.paused) {
    panel(ctx, VIEW.width / 2 - 210, 300, 420, 130, "PAUSED");
    ctx.fillStyle = PALETTE.muted; ctx.font = "16px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Press P or Enter to resume", VIEW.width / 2, 380);
  }
}
export function drawHalfTime(ctx, state) {
  panel(ctx, 320, 230, 640, 320, "HALF TIME");
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 36px system-ui, sans-serif";
  ctx.fillText(`Midnight ${state.score.home} - ${state.score.away} ${state.teams.away.name}`, VIEW.width / 2, 330);
  const poss = possessionPercent(state);
  ctx.fillStyle = PALETTE.muted; ctx.font = "15px system-ui, sans-serif";
  ctx.fillText(`Possession ${poss.home}%  •  Shots ${state.stats.shots.home}-${state.stats.shots.away}  •  Corners ${state.stats.corners.home}-${state.stats.corners.away}`, VIEW.width / 2, 360);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillText("Team talk — choose the mentality (1 / 2 / 3 or click):", VIEW.width / 2, 400);
  drawButton(ctx, MENU_BUTTONS.mentDef, "1  DEFENSIVE", state.mentality === "defensive");
  drawButton(ctx, MENU_BUTTONS.mentBal, "2  BALANCED", state.mentality === "balanced");
  drawButton(ctx, MENU_BUTTONS.mentAtt, "3  ATTACKING", state.mentality === "attacking");
  ctx.fillStyle = PALETTE.muted; ctx.font = "14px system-ui, sans-serif";
  ctx.fillText(`Formation ${FORMATIONS[state.formation.home].label} (F to change)  •  Enter: second half`, VIEW.width / 2, 520);
}
export function drawSetPieceHud(ctx, state) {
  const sp = state.setPiece;
  if (!sp) return;
  const teamName = sp.team === "home" ? "Midnight" : state.teams.away.name;
  const titles = { corner: "CORNER", throwin: "THROW-IN", goalkick: "GOAL KICK", freekick: "FREE KICK", penalty: "PENALTY" };
  let hint = "";
  if (sp.phase !== "ready") hint = "Players take their positions…";
  else if (sp.team === "away") hint = sp.type === "penalty" ? "Pick your dive: A/D or ←/→ before the kick!" : `${state.teams.away.name} to take it…`;
  else if (sp.type === "corner") hint = "Space: cross (mouse aims)  •  X: short corner";
  else if (sp.type === "freekick") hint = "Space: shoot  •  X: pass";
  else if (sp.type === "throwin") hint = "X: throw to a teammate";
  else if (sp.type === "goalkick") hint = "X or Space: distribute";
  else if (sp.type === "penalty") hint = "Aim with mouse or W/S  •  hold Space, release to shoot";
  ctx.fillStyle = "rgba(4,18,36,0.92)";
  roundRect(ctx, VIEW.width / 2 - 300, 126, 600, 64, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.gold; ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillText(`${titles[sp.type]} — ${teamName}`, VIEW.width / 2, 154);
  ctx.fillStyle = "#ffffff"; ctx.font = "15px system-ui, sans-serif";
  ctx.fillText(hint, VIEW.width / 2, 178);
  if (sp.type === "penalty" && sp.phase === "ready" && sp.team === "home") {
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(PITCH.x + PITCH.w, sp.aimY, 14, 0, Math.PI * 2); ctx.stroke();
    line(ctx, PITCH.x + PITCH.w - 20, sp.aimY, PITCH.x + PITCH.w + 20, sp.aimY);
  }
  if (sp.type === "penalty" && sp.phase === "ready" && sp.team === "away" && sp.diveChoice !== 0) {
    ctx.fillStyle = PALETTE.gold; ctx.font = "bold 16px system-ui, sans-serif";
    ctx.fillText(sp.diveChoice < 0 ? "◀ DIVE LEFT" : "DIVE RIGHT ▶", VIEW.width / 2, 212);
  }
}
export function drawLeagueTable(ctx, x, y, w, league, compact = false) {
  const rows = sortedTable(league);
  const rowH = compact ? 21 : 26;
  ctx.font = `bold ${compact ? 11 : 12}px system-ui, sans-serif`;
  ctx.fillStyle = PALETTE.gold; ctx.textAlign = "left";
  ctx.fillText("LEAGUE TABLE", x, y);
  ctx.fillStyle = PALETTE.muted; ctx.font = `${compact ? 10 : 11}px system-ui, sans-serif`;
  const cols = [
    { label: "#", dx: 0, align: "left" },
    { label: "TEAM", dx: 26, align: "left" },
    { label: "P", dx: w - 190, align: "right" },
    { label: "W", dx: w - 162, align: "right" },
    { label: "D", dx: w - 134, align: "right" },
    { label: "L", dx: w - 106, align: "right" },
    { label: "GD", dx: w - 70, align: "right" },
    { label: "PTS", dx: w - 28, align: "right" },
  ];
  for (const c of cols) { ctx.textAlign = c.align; ctx.fillText(c.label, x + c.dx, y + 18); }
  ctx.strokeStyle = "rgba(255,255,255,0.22)"; ctx.lineWidth = 1;
  line(ctx, x - 4, y + 24, x + w + 4, y + 24);
  rows.forEach((row, i) => {
    const ry = y + 38 + i * rowH;
    if (row.id === "midnight") {
      ctx.fillStyle = "rgba(255,209,102,0.18)";
      roundRect(ctx, x - 6, ry - 14, w + 12, rowH, 6); ctx.fill();
    }
    ctx.font = `${row.id === "midnight" ? "bold " : ""}${compact ? 11 : 13}px system-ui, sans-serif`;
    ctx.fillStyle = row.id === "midnight" ? "#ffffff" : PALETTE.muted;
    ctx.textAlign = "left"; ctx.fillText(String(i + 1), x, ry + 4);
    ctx.fillText(row.name, x + 26, ry + 4);
    ctx.textAlign = "right";
    ctx.fillText(String(row.P), x + w - 190, ry + 4);
    ctx.fillText(String(row.W), x + w - 162, ry + 4);
    ctx.fillText(String(row.D), x + w - 134, ry + 4);
    ctx.fillText(String(row.L), x + w - 106, ry + 4);
    ctx.fillText((row.GD > 0 ? "+" : "") + row.GD, x + w - 70, ry + 4);
    ctx.fillStyle = PALETTE.gold; ctx.font = `bold ${compact ? 12 : 14}px system-ui, sans-serif`;
    ctx.fillText(String(row.Pts), x + w - 28, ry + 4);
  });
  return y + 38 + rows.length * rowH;
}
export function drawMenu(ctx, state) {
  ctx.fillStyle = "rgba(3,14,28,0.62)"; ctx.fillRect(0, SCOREBAR_H, VIEW.width, VIEW.height - SCOREBAR_H);
  panel(ctx, 36, 104, 440, 576, "");
  const tableEnd = drawLeagueTable(ctx, 62, 140, 388, state.league);
  const lastRound = state.league.rounds[state.league.rounds.length - 1];
  ctx.fillStyle = PALETTE.gold; ctx.font = "bold 12px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(lastRound ? `ROUND ${lastRound.round} RESULTS` : "NO RESULTS YET", 62, tableEnd + 24);
  ctx.fillStyle = PALETTE.muted; ctx.font = "12px system-ui, sans-serif";
  if (lastRound) {
    lastRound.results.forEach((r, i) => {
      ctx.fillText(`${teamName(state.league, r.homeId)} ${r.home}-${r.away} ${teamName(state.league, r.awayId)}${r.note ? " (" + r.note + ")" : ""}`, 62, tableEnd + 46 + i * 20);
    });
  } else {
    ctx.fillText("Eight rounds, nine teams, one trophy.", 62, tableEnd + 46);
    ctx.fillText("Drawn matches go to a shootout for a bonus point.", 62, tableEnd + 66);
  }
  ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.font = "12px system-ui, sans-serif";
  ctx.fillText("Squad: Raka • Bimo • Seno • Arka • Dimas", 62, 620);
  ctx.fillText("Bench: Galih • Putra • Eka  (B to substitute)", 62, 640);
  panel(ctx, 500, 104, 744, 576, "");
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.gold; ctx.font = "bold 46px system-ui, sans-serif";
  ctx.fillText("MIDNIGHT LEAGUE", 872, 164);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 17px system-ui, sans-serif";
  ctx.fillText("8 AI clubs  •  6 formations  •  press traps, third-man runs & shootouts", 872, 192);
  if (state.showHelp) { drawHelp(ctx, state); return; }
  if (state.league.complete) {
    drawTrophy(ctx, 872, 258);
    ctx.fillStyle = PALETTE.gold; ctx.font = "bold 30px system-ui, sans-serif";
    ctx.fillText(`CHAMPIONS: ${teamName(state.league, state.league.championId).toUpperCase()}`, 872, 338);
    ctx.fillStyle = PALETTE.muted; ctx.font = "15px system-ui, sans-serif";
    ctx.fillText(state.league.championId === "midnight" ? "Midnight lift the trophy under the lights!" : "The trophy goes elsewhere this season. Run it back.", 872, 364);
    drawButton(ctx, MENU_BUTTONS.newLeague, "▶  NEW LEAGUE  (Enter)", true);
    drawButton(ctx, MENU_BUTTONS.practice, "PENALTY PRACTICE  (T)", false);
    drawButton(ctx, MENU_BUTTONS.help, "HOW TO PLAY  (H)", false);
    return;
  }
  const opp = state.teams.away;
  ctx.fillStyle = "rgba(255,255,255,0.07)";
  roundRect(ctx, 532, 210, 680, 116, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelLine; ctx.stroke();
  ctx.fillStyle = PALETTE.gold; ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText(`NEXT FIXTURE — ROUND ${state.league.round} OF ${TOTAL_ROUNDS}`, 872, 236);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 26px system-ui, sans-serif";
  ctx.fillText(`Midnight vs ${opp.name}`, 872, 268);
  ctx.fillStyle = PALETTE.muted; ctx.font = "14px system-ui, sans-serif";
  ctx.fillText(`${opp.styleLabel} — ${opp.blurb}`, 872, 292);
  ctx.fillText(`Weather: ${state.weather.label}  •  Their formation: ${FORMATIONS[opp.formation].label}`, 872, 314);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 13px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("DIFFICULTY", 532, 348);
  drawButton(ctx, MENU_BUTTONS.diffAmateur, "AMATEUR", state.league.settings.difficulty === "amateur");
  drawButton(ctx, MENU_BUTTONS.diffPro, "PRO", state.league.settings.difficulty === "pro");
  drawButton(ctx, MENU_BUTTONS.diffLegend, "LEGEND", state.league.settings.difficulty === "legend");
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 13px system-ui, sans-serif";
  ctx.fillText("YOUR FORMATION (F in match)", 532, 414);
  drawButton(ctx, MENU_BUTTONS.formBalanced, "BALANCED 2-1-1", state.league.settings.formation === "balanced");
  drawButton(ctx, MENU_BUTTONS.formAttack, "ATTACK 1-1-2", state.league.settings.formation === "attack");
  drawButton(ctx, MENU_BUTTONS.formWall, "THE WALL 3-1-0", state.league.settings.formation === "wall");
  drawButton(ctx, MENU_BUTTONS.play, "▶  PLAY LEAGUE MATCH  (Enter)", true);
  drawButton(ctx, MENU_BUTTONS.practice, "PENALTY PRACTICE  (T)", false);
  drawButton(ctx, MENU_BUTTONS.help, "HOW TO PLAY  (H)", false);
}
export function drawHelp(ctx, state) {
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 20px system-ui, sans-serif";
  ctx.fillText("How to play", 532, 238);
  const lines = [
    "Move WASD / arrows  •  Shift sprint (drains stamina)  •  Q switch player",
    "X short pass (or click)  •  C through ball  •  Hold Space, release to shoot",
    "E chip shot over an advanced keeper  •  Z tackle  •  V slide tackle (foul risk!)",
    "F change formation  •  T mentality  •  B substitute  •  P pause",
    "",
    "Build attacks through passes: stamina punishes endless sprinting, and a",
    "through ball beats the press. Ball out of play means throw-ins, corners",
    "and goal kicks. Fouls bring free kicks, cards — and penalties in the box.",
    "Two yellows and a player is sent off. Drawn league matches go to a",
    "penalty shootout for a bonus point: shoot with Space, dive with A/D.",
    "",
    "Eight rounds against eight AI clubs. Win the league table to lift the trophy.",
    "Rain makes the ball skid; fog hides shots from keepers until late.",
  ];
  ctx.font = "15px system-ui, sans-serif"; ctx.fillStyle = PALETTE.muted;
  lines.forEach((l, i) => ctx.fillText(l, 532, 270 + i * 24));
  drawButton(ctx, MENU_BUTTONS.help, "BACK  (H)", true);
  void state;
}
export function drawFullTime(ctx, state) {
  ctx.fillStyle = "rgba(3,14,28,0.66)"; ctx.fillRect(0, SCOREBAR_H, VIEW.width, VIEW.height - SCOREBAR_H);
  panel(ctx, 90, 92, 1100, 624, "");
  ctx.textAlign = "center";
  const leagueDone = state.league.complete && state.leagueRecorded;
  if (leagueDone && state.league.championId === "midnight") drawTrophy(ctx, VIEW.width / 2, 150);
  ctx.fillStyle = PALETTE.gold; ctx.font = "bold 40px system-ui, sans-serif";
  ctx.fillText(leagueDone ? "SEASON COMPLETE" : "FULL TIME", VIEW.width / 2, 190);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 30px system-ui, sans-serif";
  ctx.fillText(`Midnight  ${state.score.home}  -  ${state.score.away}  ${state.teams.away.name}`, VIEW.width / 2, 230);
  const so = state.shootout;
  let sub = "";
  if (so && so.winner) sub = `Shootout ${so.home.filter(Boolean).length}-${so.away.filter(Boolean).length} — bonus point to ${so.winner === "home" ? "Midnight" : state.teams.away.name}`;
  else if (state.score.home > state.score.away) sub = "Midnight win the night!";
  else if (state.score.away > state.score.home) sub = `${state.teams.away.name} take it`;
  else sub = "Honours even";
  if (leagueDone) sub = `Champions: ${teamName(state.league, state.league.championId)}`;
  ctx.fillStyle = PALETTE.muted; ctx.font = "17px system-ui, sans-serif";
  ctx.fillText(sub, VIEW.width / 2, 258);
  const poss = possessionPercent(state);
  const rows = [
    ["Possession", `${poss.home}%`, `${poss.away}%`],
    ["Shots", state.stats.shots.home, state.stats.shots.away],
    ["On target", state.stats.onTarget.home, state.stats.onTarget.away],
    ["Pass accuracy", `${passAccuracy(state, "home")}%`, `${passAccuracy(state, "away")}%`],
    ["Passes", state.stats.passes.home, state.stats.passes.away],
    ["Corners", state.stats.corners.home, state.stats.corners.away],
    ["Fouls", state.stats.fouls.home, state.stats.fouls.away],
    ["Cards", `${state.stats.yellow.home}Y ${state.stats.red.home}R`, `${state.stats.yellow.away}Y ${state.stats.red.away}R`],
    ["Tackles", state.stats.tackles.home, state.stats.tackles.away],
    ["Saves", state.stats.saves.home, state.stats.saves.away],
  ];
  // Four headline tiles keep the key numbers readable at any size.
  const tiles = [
    ["POSSESSION", `${poss.home}%`, `${poss.away}%`],
    ["SHOTS", state.stats.shots.home, state.stats.shots.away],
    ["ON TARGET", state.stats.onTarget.home, state.stats.onTarget.away],
    ["PASS ACCURACY", `${passAccuracy(state, "home")}%`, `${passAccuracy(state, "away")}%`],
  ];
  tiles.forEach((tile, i) => {
    const tx = 128 + i * 112;
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    roundRect(ctx, tx, 276, 102, 56, 10); ctx.fill();
    ctx.strokeStyle = PALETTE.panelLine; ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = PALETTE.muted; ctx.font = "bold 9px system-ui, sans-serif";
    ctx.fillText(tile[0], tx + 51, 292);
    ctx.fillStyle = PALETTE.gold; ctx.font = "bold 24px system-ui, sans-serif";
    ctx.fillText(String(tile[1]), tx + 51, 318);
    ctx.fillStyle = state.teams.away.colors.jersey; ctx.font = "bold 11px system-ui, sans-serif";
    ctx.fillText(`vs ${tile[2]}`, tx + 51, 330);
  });
  ctx.font = "bold 15px system-ui, sans-serif";
  rows.forEach((row, i) => {
    const y = 356 + i * 24;
    ctx.fillStyle = PALETTE.home; ctx.textAlign = "right"; ctx.fillText(String(row[1]), 250, y);
    ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.fillText(row[0], 340, y);
    ctx.fillStyle = state.teams.away.colors.jersey; ctx.textAlign = "left"; ctx.fillText(String(row[2]), 430, y);
  });
  const mom = manOfMatch(state);
  ctx.textAlign = "left";
  ctx.fillStyle = PALETTE.gold; ctx.font = "bold 15px system-ui, sans-serif";
  ctx.fillText(`★ Player of the match: ${mom ? mom.name : "—"}`, 130, 606);
  const scorers = state.players.filter((p) => p.goals > 0).map((p) => `${p.name} ${p.goals}`).join("  •  ") || "No goals";
  const assists = state.players.filter((p) => p.assists > 0).map((p) => `${p.name} ${p.assists}`).join("  •  ") || "—";
  ctx.fillStyle = PALETTE.muted; ctx.font = "13px system-ui, sans-serif";
  ctx.fillText(truncate(ctx, `Scorers: ${scorers}`, 430), 130, 628);
  ctx.fillText(truncate(ctx, `Assists: ${assists}`, 430), 130, 648);
  const ftTableEnd = drawLeagueTable(ctx, 610, 292, 500, state.league, true);
  const lastRound = state.league.rounds[state.league.rounds.length - 1];
  ctx.fillStyle = PALETTE.gold; ctx.font = "bold 12px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(lastRound ? `ROUND ${lastRound.round} RESULTS` : "RESULTS", 610, ftTableEnd + 20);
  ctx.fillStyle = PALETTE.muted; ctx.font = "13px system-ui, sans-serif";
  if (lastRound) {
    lastRound.results.forEach((r, i) => {
      ctx.fillText(`${teamName(state.league, r.homeId)} ${r.home}-${r.away} ${teamName(state.league, r.awayId)}${r.note ? " (" + r.note + ")" : ""}`, 610, ftTableEnd + 42 + i * 20);
    });
  }
  if (state.league.complete) {
    drawButton(ctx, MENU_BUTTONS.again, "NEW LEAGUE  (Enter)", true);
  } else {
    drawButton(ctx, MENU_BUTTONS.again, state.leagueMatch ? "NEXT MATCH  (Enter)" : "PLAY AGAIN  (Enter)", true);
  }
  drawButton(ctx, MENU_BUTTONS.menuBtn, "LEAGUE MENU  (M)", false);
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
export function drawShootoutHud(ctx, state) {
  const so = state.shootout;
  if (!so) return;
  ctx.fillStyle = "rgba(4,18,36,0.94)";
  roundRect(ctx, VIEW.width / 2 - 320, 118, 640, 150, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = PALETTE.gold; ctx.font = "bold 24px system-ui, sans-serif";
  ctx.fillText(`PENALTY SHOOTOUT — BONUS POINT  •  ROUND ${so.round}`, VIEW.width / 2, 150);
  drawShootoutDots(ctx, VIEW.width / 2 - 180, 182, "MID", so.home, PALETTE.home);
  drawShootoutDots(ctx, VIEW.width / 2 + 60, 182, state.teams.away.short, so.away, state.teams.away.colors.jersey);
  ctx.fillStyle = "#ffffff"; ctx.font = "bold 17px system-ui, sans-serif";
  let text = "";
  if (so.phase === "aim") text = "Your kick: mouse or W/S to aim, hold Space and release";
  else if (so.phase === "windup") text = "Their kick: pick your dive with A/D or ←/→";
  else if (so.phase === "shot") text = "Shot away…";
  else if (so.phase === "result") text = so.result === "GOAL" ? "GOAL!" : so.result === "SAVED" ? "SAVED!" : "MISSED!";
  ctx.fillText(text, VIEW.width / 2, 224);
  if (so.phase === "aim") {
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(PITCH.x + PITCH.w, so.aimY, 14, 0, Math.PI * 2); ctx.stroke();
    line(ctx, PITCH.x + PITCH.w - 20, so.aimY, PITCH.x + PITCH.w + 20, so.aimY);
  }
  if (so.phase === "windup" && so.diveChoice !== 0) {
    ctx.fillStyle = PALETTE.gold; ctx.font = "bold 16px system-ui, sans-serif";
    ctx.fillText(so.diveChoice < 0 ? "◀ DIVE LEFT" : "DIVE RIGHT ▶", VIEW.width / 2, 250);
  }
}
export function drawShootoutDots(ctx, x, y, label, kicks, color) {
  ctx.textAlign = "left";
  ctx.fillStyle = color; ctx.font = "bold 14px system-ui, sans-serif";
  ctx.fillText(label, x, y + 5);
  const total = Math.max(5, kicks.length);
  for (let i = 0; i < total; i++) {
    const cx = x + 52 + i * 24;
    ctx.beginPath(); ctx.arc(cx, y, 8, 0, Math.PI * 2);
    if (i < kicks.length) {
      ctx.fillStyle = kicks[i] ? "#7CFC9A" : "#ef476f";
      ctx.fill();
    } else {
      ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 2; ctx.stroke();
    }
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
export function drawButton(ctx, rect, label, selected) {
  ctx.fillStyle = selected ? PALETTE.gold : "rgba(255,255,255,0.12)";
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12); ctx.fill();
  ctx.strokeStyle = selected ? "#fff3b0" : PALETTE.panelLine; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = selected ? "#102a43" : "#ffffff";
  ctx.font = "bold 16px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 6);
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
