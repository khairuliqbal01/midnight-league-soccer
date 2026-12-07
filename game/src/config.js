// Midnight League configuration: pitch geometry, palette, teams and match tuning.
export const VIEW = { width: 1280, height: 800 };
export const SCOREBAR_H = 58;
export const CROWD_TOP_H = 52;
export const CROWD_BOTTOM_H = 58;
export const PITCH = { x: 72, y: 118, w: 1136, h: 612 };
export const GOAL = { depth: 26, mouth: 132, postRadius: 5, barHeight: 46 };
export const MATCH = {
  realSeconds: 180,
  matchMinutes: 90,
  halfMinute: 45,
  celebrationSeconds: 2.6,
  halfTimeSeconds: 3.2,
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
export const SHOT = { minSpeed: 520, maxSpeed: 980, chargeSeconds: 0.85, lift: 190, curve: 150 };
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
};
export const FORMATION_HOME = [
  { role: "GK", x: 0.045, y: 0.50 },
  { role: "DF", x: 0.20, y: 0.24 },
  { role: "DF", x: 0.20, y: 0.76 },
  { role: "MF", x: 0.40, y: 0.50 },
  { role: "FW", x: 0.58, y: 0.50 },
];
export const FORMATION_AWAY = FORMATION_HOME.map((p) => ({ role: p.role, x: 1 - p.x, y: p.y }));
export const HOME_NAMES = ["Raka", "Bimo", "Seno", "Arka", "Dimas"];
export const AWAY_NAMES = ["Nilo", "Vega", "Oren", "Tara", "Juno"];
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
