// Midnight League configuration: pitch geometry, palette, formations, weather,
// difficulty levels, the Midnight squad with player ratings, and match tuning.
export const VIEW = { width: 1280, height: 800 };
export const SCOREBAR_H = 58;
export const CROWD_TOP_H = 52;
export const CROWD_BOTTOM_H = 58;
export const PITCH = { x: 72, y: 118, w: 1136, h: 612 };
export const GOAL = { depth: 26, mouth: 132, postRadius: 5, barHeight: 46 };
export const BOX = { w: 150, h: 330, spot: 104 };
export const MATCH = {
  realSeconds: 180,
  matchMinutes: 90,
  halfMinute: 45,
  celebrationSeconds: 3.0,
  halfTimeSeconds: 12,
  maxSubs: 3,
};
export const BALL = { radius: 9, friction: 0.62, maxSpeed: 980, dribbleOffset: 17 };
export const PLAYER = {
  radius: 14,
  walkSpeed: 196,
  sprintSpeed: 312,
  aiSpeed: 188,
  aiSprintSpeed: 286,
  keeperSpeed: 252,
  staminaDrain: 23,
  staminaRegen: 9,
  tackleRange: 24,
  controlRange: 25,
};
export const PASS = { shortSpeed: 430, throughSpeed: 520, leadSeconds: 0.85, laneWidth: 92 };
export const SHOT = { minSpeed: 520, maxSpeed: 1020, chargeSeconds: 0.85, lift: 215, curve: 175 };
export const PALETTE = {
  night: "#07182e",
  nightEdge: "#0b2442",
  grassA: "#1d7a3a",
  grassB: "#176b32",
  grassLine: "#f4fff6",
  home: "#f7c948",
  homeDark: "#b97d0a",
  homeShorts: "#17365d",
  away: "#19b8a6",
  awayDark: "#087f73",
  awayShorts: "#102a43",
  keeperHome: "#ff7a59",
  keeperAway: "#b388ff",
  skin: ["#f2c094", "#c68642", "#8d5524", "#ffdbac", "#e0ac69"],
  ball: "#ffffff",
  ballPatch: "#17202a",
  gold: "#ffd166",
  panel: "rgba(6, 24, 44, 0.92)",
  panelLine: "rgba(255,255,255,0.28)",
  text: "#ffffff",
  muted: "#cfe6ff",
  yellowCard: "#ffd60a",
  redCard: "#ef476f",
};
// Six formation shapes. The player cycles all six with F; AI clubs each
// favour one shape. Spots are normalised pitch coordinates for the home
// team attacking right; the away team mirrors x.
export const FORMATIONS = {
  balanced: {
    label: "Balanced 2-1-1",
    spots: [
      { role: "GK", x: 0.045, y: 0.50 },
      { role: "DF", x: 0.20, y: 0.24 },
      { role: "DF", x: 0.20, y: 0.76 },
      { role: "MF", x: 0.40, y: 0.50 },
      { role: "FW", x: 0.58, y: 0.50 },
    ],
  },
  attack: {
    label: "Attack 1-1-2",
    spots: [
      { role: "GK", x: 0.045, y: 0.50 },
      { role: "DF", x: 0.20, y: 0.50 },
      { role: "MF", x: 0.38, y: 0.50 },
      { role: "FW", x: 0.58, y: 0.26 },
      { role: "FW", x: 0.58, y: 0.74 },
    ],
  },
  wall: {
    label: "The Wall 3-1-0",
    spots: [
      { role: "GK", x: 0.045, y: 0.50 },
      { role: "DF", x: 0.16, y: 0.20 },
      { role: "DF", x: 0.16, y: 0.50 },
      { role: "DF", x: 0.16, y: 0.80 },
      { role: "MF", x: 0.38, y: 0.50 },
    ],
  },
  diamond: {
    label: "Diamond 1-2-1",
    spots: [
      { role: "GK", x: 0.045, y: 0.50 },
      { role: "DF", x: 0.20, y: 0.50 },
      { role: "MF", x: 0.36, y: 0.22 },
      { role: "MF", x: 0.36, y: 0.78 },
      { role: "FW", x: 0.58, y: 0.50 },
    ],
  },
  wings: {
    label: "Wings 1-2-1 Wide",
    spots: [
      { role: "GK", x: 0.045, y: 0.50 },
      { role: "DF", x: 0.20, y: 0.50 },
      { role: "MF", x: 0.42, y: 0.10 },
      { role: "MF", x: 0.42, y: 0.90 },
      { role: "FW", x: 0.58, y: 0.50 },
    ],
  },
  counter: {
    label: "Counter 2-0-2",
    spots: [
      { role: "GK", x: 0.045, y: 0.50 },
      { role: "DF", x: 0.18, y: 0.30 },
      { role: "DF", x: 0.18, y: 0.70 },
      { role: "FW", x: 0.52, y: 0.20 },
      { role: "FW", x: 0.52, y: 0.80 },
    ],
  },
};
export const HOME_FORMATION_KEYS = ["balanced", "attack", "wall", "diamond", "wings", "counter"];
export const MENTALITIES = {
  defensive: { label: "Defensive", lineShift: -46, pressBonus: -0.12, pushBonus: -30 },
  balanced: { label: "Balanced", lineShift: 0, pressBonus: 0, pushBonus: 0 },
  attacking: { label: "Attacking", lineShift: 52, pressBonus: 0.16, pushBonus: 44 },
};
export const MENTALITY_KEYS = ["defensive", "balanced", "attacking"];
// Three night conditions rotate through the league rounds. Rain makes the
// ball skid and legs heavy; fog shortens the keeper's reaction distance.
export const WEATHERS = {
  clear: { label: "Clear Night", ballFriction: 0.62, playerSpeed: 1, keeperDiveDist: 330, shotSpread: 1 },
  rain: { label: "Rain", ballFriction: 0.80, playerSpeed: 0.96, keeperDiveDist: 300, shotSpread: 1.12 },
  fog: { label: "Fog", ballFriction: 0.62, playerSpeed: 0.99, keeperDiveDist: 225, shotSpread: 1.05 },
};
export const WEATHER_BY_ROUND = ["clear", "rain", "fog", "clear", "fog", "rain", "clear", "fog"];
export const DIFFICULTIES = {
  amateur: { label: "Amateur", aiSpeed: 0.88, think: 1.35, shotAcc: 0.78, keeper: 0.78, press: 0.68, tackle: 0.8 },
  pro: { label: "Pro", aiSpeed: 1, think: 1, shotAcc: 1, keeper: 1, press: 1, tackle: 1 },
  legend: { label: "Legend", aiSpeed: 1.09, think: 0.72, shotAcc: 1.18, keeper: 1.16, press: 1.22, tackle: 1.18 },
};
export const DIFFICULTY_KEYS = ["amateur", "pro", "legend"];
// Midnight squad: five starters plus a three-player bench. Ratings run
// 60-95 and drive pace, shot power, pass speed and stamina economy.
export const MIDNIGHT_SQUAD = {
  starters: [
    { name: "Raka", pace: 72, shot: 55, pass: 74, stam: 82 },
    { name: "Bimo", pace: 78, shot: 62, pass: 70, stam: 88 },
    { name: "Seno", pace: 84, shot: 66, pass: 76, stam: 80 },
    { name: "Arka", pace: 86, shot: 74, pass: 88, stam: 84 },
    { name: "Dimas", pace: 90, shot: 91, pass: 78, stam: 86 },
  ],
  bench: [
    { name: "Galih", pace: 88, shot: 80, pass: 72, stam: 92 },
    { name: "Putra", pace: 82, shot: 70, pass: 84, stam: 90 },
    { name: "Eka", pace: 76, shot: 64, pass: 68, stam: 94 },
  ],
};
export function formationSpots(key, team) {
  const spots = (FORMATIONS[key] || FORMATIONS.balanced).spots;
  return spots.map((s) => ({ role: s.role, x: team === "home" ? s.x : 1 - s.x, y: s.y }));
}
export function paceFactor(player) {
  return 0.82 + (player.rating ? player.rating.pace : 75) / 300;
}
export function shotFactor(player) {
  return 0.88 + (player.rating ? player.rating.shot : 70) / 500;
}
export function passFactor(player) {
  return 0.88 + (player.rating ? player.rating.pass : 70) / 500;
}
export function staminaFactor(player) {
  return 1.18 - (player.rating ? player.rating.stam : 80) / 400;
}
export function pitchPoint(nx, ny) {
  return { x: PITCH.x + nx * PITCH.w, y: PITCH.y + ny * PITCH.h };
}
export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}
export function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
export function formatClock(matchSeconds) {
  const total = Math.max(0, Math.floor(matchSeconds));
  const mm = String(Math.floor(total / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}
export function goalCenterY() {
  return PITCH.y + PITCH.h / 2;
}
export function inOwnBox(team, x, y) {
  const cy = goalCenterY();
  if (Math.abs(y - cy) > BOX.h / 2) return false;
  return team === "home" ? x < PITCH.x + BOX.w : x > PITCH.x + PITCH.w - BOX.w;
}
