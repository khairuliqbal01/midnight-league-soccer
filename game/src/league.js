// The Midnight League: eight AI clubs with distinct styles, kit patterns
// and squads, a nine-team table, eight rounds of fixtures, simulated
// results for the matches Midnight does not play, and a champion at the
// end of round eight. A drawn league match goes to a penalty shootout;
// the shootout winner earns one bonus point on top of the draw point.
import { WEATHER_BY_ROUND, clamp } from "./config.js";

export const MIDNIGHT_TEAM = {
  id: "midnight",
  name: "Midnight",
  short: "MID",
  styleLabel: "Your side",
  colors: { jersey: "#f7c948", dark: "#b97d0a", shorts: "#17365d", keeper: "#ff7a59" },
};
export const CLUBS = [
  {
    id: "teal-tide",
    name: "Teal Tide",
    short: "TID",
    styleLabel: "High press",
    blurb: "Presses in pairs and hunts the ball. Pass quickly or lose it.",
    formation: "balanced",
    colors: { jersey: "#19b8a6", dark: "#087f73", shorts: "#102a43", keeper: "#b388ff" },
    pattern: "stripes",
    style: { press: 0.92, line: 0.72, passRisk: 0.5, shootRange: 245, pace: 1.0, keeper: 0.55, tackle: 1.15, dribble: 0.4 },
    strength: { att: 74, def: 72 },
    squad: [
      { name: "Nilo", pace: 74, shot: 58, pass: 72, stam: 84 },
      { name: "Vega", pace: 82, shot: 64, pass: 70, stam: 90 },
      { name: "Oren", pace: 80, shot: 60, pass: 68, stam: 92 },
      { name: "Tara", pace: 86, shot: 72, pass: 80, stam: 88 },
      { name: "Juno", pace: 88, shot: 84, pass: 74, stam: 86 },
    ],
  },
  {
    id: "crimson-counter",
    name: "Crimson Counter",
    short: "CRI",
    styleLabel: "Counter-attack",
    blurb: "Sits deep, then breaks at pace with through balls.",
    formation: "diamond",
    colors: { jersey: "#e63946", dark: "#9d1b2e", shorts: "#1d3557", keeper: "#4cc9f0" },
    pattern: "sash",
    style: { press: 0.32, line: 0.24, passRisk: 0.85, shootRange: 265, pace: 1.09, keeper: 0.6, tackle: 0.95, dribble: 0.55 },
    strength: { att: 78, def: 70 },
    squad: [
      { name: "Rhea", pace: 76, shot: 60, pass: 70, stam: 82 },
      { name: "Koda", pace: 84, shot: 66, pass: 72, stam: 84 },
      { name: "Mira", pace: 92, shot: 74, pass: 82, stam: 88 },
      { name: "Sable", pace: 90, shot: 78, pass: 80, stam: 86 },
      { name: "Rocco", pace: 94, shot: 88, pass: 72, stam: 84 },
    ],
  },
  {
    id: "violet-possession",
    name: "Violet Possession",
    short: "VIO",
    styleLabel: "Possession",
    blurb: "Keeps the ball with short passes and waits for the gap.",
    formation: "diamond",
    colors: { jersey: "#9b5de5", dark: "#5a189a", shorts: "#10002b", keeper: "#00f5d4" },
    pattern: "split",
    style: { press: 0.5, line: 0.55, passRisk: 0.18, shootRange: 205, pace: 0.97, keeper: 0.62, tackle: 0.85, dribble: 0.3 },
    strength: { att: 76, def: 76 },
    squad: [
      { name: "Ivy", pace: 72, shot: 56, pass: 78, stam: 84 },
      { name: "Noor", pace: 76, shot: 62, pass: 84, stam: 86 },
      { name: "Pax", pace: 80, shot: 68, pass: 90, stam: 88 },
      { name: "Lumi", pace: 82, shot: 74, pass: 92, stam: 90 },
      { name: "Otto", pace: 84, shot: 82, pass: 86, stam: 86 },
    ],
  },
  {
    id: "amber-longshots",
    name: "Amber Longshots",
    short: "AMB",
    styleLabel: "Long shots",
    blurb: "Shoots from anywhere. Close them down early.",
    formation: "attack",
    colors: { jersey: "#fb8500", dark: "#b35c00", shorts: "#023047", keeper: "#8ecae6" },
    pattern: "hoops",
    style: { press: 0.52, line: 0.5, passRisk: 0.45, shootRange: 345, pace: 1.0, keeper: 0.58, tackle: 0.95, dribble: 0.35 },
    strength: { att: 80, def: 68 },
    squad: [
      { name: "Bram", pace: 74, shot: 64, pass: 66, stam: 82 },
      { name: "Sika", pace: 80, shot: 78, pass: 70, stam: 84 },
      { name: "Timo", pace: 78, shot: 84, pass: 74, stam: 84 },
      { name: "Alda", pace: 84, shot: 88, pass: 76, stam: 86 },
      { name: "Voss", pace: 86, shot: 93, pass: 72, stam: 84 },
    ],
  },
  {
    id: "iron-wall",
    name: "Iron Wall",
    short: "IRN",
    styleLabel: "Defensive wall",
    blurb: "Three defenders and a superb keeper. Patience required.",
    formation: "wall",
    colors: { jersey: "#adb5bd", dark: "#495057", shorts: "#212529", keeper: "#06d6a0" },
    pattern: "split",
    style: { press: 0.36, line: 0.14, passRisk: 0.3, shootRange: 215, pace: 0.95, keeper: 0.88, tackle: 1.2, dribble: 0.22 },
    strength: { att: 68, def: 86 },
    squad: [
      { name: "Hugo", pace: 70, shot: 54, pass: 70, stam: 86 },
      { name: "Ferro", pace: 74, shot: 60, pass: 66, stam: 92 },
      { name: "Dain", pace: 76, shot: 62, pass: 68, stam: 94 },
      { name: "Marek", pace: 78, shot: 66, pass: 70, stam: 92 },
      { name: "Sten", pace: 84, shot: 80, pass: 72, stam: 88 },
    ],
  },
  {
    id: "neon-sprint",
    name: "Neon Sprint",
    short: "NEO",
    styleLabel: "Pace and dribble",
    blurb: "The fastest side in the league. They run at you all night.",
    formation: "attack",
    colors: { jersey: "#00f5d4", dark: "#00a896", shorts: "#3a0ca3", keeper: "#f72585" },
    pattern: "stripes",
    style: { press: 0.62, line: 0.58, passRisk: 0.55, shootRange: 255, pace: 1.16, keeper: 0.57, tackle: 0.9, dribble: 0.8 },
    strength: { att: 82, def: 66 },
    squad: [
      { name: "Zed", pace: 80, shot: 60, pass: 68, stam: 84 },
      { name: "Kiki", pace: 90, shot: 68, pass: 74, stam: 88 },
      { name: "Rune", pace: 92, shot: 72, pass: 78, stam: 90 },
      { name: "Vex", pace: 95, shot: 80, pass: 76, stam: 90 },
      { name: "Nova", pace: 96, shot: 89, pass: 74, stam: 88 },
    ],
  },
  {
    id: "skyline-wings",
    name: "Skyline Wings",
    short: "SKY",
    styleLabel: "Wing play",
    blurb: "Stretches you wide and crosses early for the far-post runner.",
    formation: "wings",
    colors: { jersey: "#48cae4", dark: "#0077b6", shorts: "#03045e", keeper: "#ffb703" },
    pattern: "hoops",
    style: { press: 0.58, line: 0.62, passRisk: 0.6, shootRange: 232, pace: 1.05, keeper: 0.6, tackle: 0.9, dribble: 0.5, cross: 0.75 },
    strength: { att: 79, def: 71 },
    squad: [
      { name: "Alto", pace: 76, shot: 58, pass: 74, stam: 84 },
      { name: "Wren", pace: 88, shot: 66, pass: 82, stam: 86 },
      { name: "Cielo", pace: 90, shot: 70, pass: 86, stam: 88 },
      { name: "Marlin", pace: 86, shot: 80, pass: 78, stam: 86 },
      { name: "Heron", pace: 84, shot: 87, pass: 74, stam: 84 },
    ],
  },
  {
    id: "tempest-tempo",
    name: "Tempest Tempo",
    short: "TEM",
    styleLabel: "Relentless tempo",
    blurb: "Never lets the game breathe. Quick restarts, quicker decisions.",
    formation: "counter",
    colors: { jersey: "#ff5d8f", dark: "#b5174a", shorts: "#240046", keeper: "#ffd166" },
    pattern: "sash",
    style: { press: 0.8, line: 0.66, passRisk: 0.38, shootRange: 242, pace: 1.08, keeper: 0.64, tackle: 1.05, dribble: 0.45, tempo: 0.62 },
    strength: { att: 77, def: 75 },
    squad: [
      { name: "Gale", pace: 80, shot: 60, pass: 74, stam: 90 },
      { name: "Rush", pace: 90, shot: 68, pass: 78, stam: 92 },
      { name: "Bolt", pace: 92, shot: 74, pass: 80, stam: 90 },
      { name: "Squall", pace: 88, shot: 82, pass: 82, stam: 92 },
      { name: "Cyclone", pace: 91, shot: 90, pass: 76, stam: 90 },
    ],
  },
];
export const TOTAL_ROUNDS = CLUBS.length;
export function clubById(id) {
  return CLUBS.find((c) => c.id === id) || CLUBS[0];
}
export function freshRow(team) {
  return { id: team.id, name: team.name, short: team.short, P: 0, W: 0, D: 0, L: 0, GF: 0, GA: 0, GD: 0, Pts: 0, SO: 0 };
}
export function createLeague() {
  const table = {};
  table[MIDNIGHT_TEAM.id] = freshRow(MIDNIGHT_TEAM);
  for (const club of CLUBS) table[club.id] = freshRow(club);
  return {
    round: 1,
    complete: false,
    championId: null,
    table,
    rounds: [],
    settings: { difficulty: "pro", formation: "balanced", mentality: "balanced" },
  };
}
export function nextOpponent(league) {
  if (league.complete) return null;
  return CLUBS[league.round - 1] || null;
}
export function weatherForRound(round) {
  return WEATHER_BY_ROUND[(round - 1) % WEATHER_BY_ROUND.length];
}
export function applyResult(row, gf, ga, shootoutWin) {
  row.P++;
  row.GF += gf;
  row.GA += ga;
  row.GD = row.GF - row.GA;
  if (gf > ga) { row.W++; row.Pts += 3; }
  else if (gf < ga) { row.L++; }
  else {
    row.D++;
    row.Pts += 1;
    if (shootoutWin) { row.Pts += 1; row.SO++; }
  }
}
export function simulateScore(att, def) {
  const lambda = clamp(1.15 + (att - def) * 0.045, 0.25, 3.2);
  let goals = 0;
  let p = Math.exp(-lambda);
  let cumulative = p;
  const roll = Math.random();
  while (roll > cumulative && goals < 6) {
    goals++;
    p *= lambda / goals;
    cumulative += p;
  }
  return goals;
}
export function recordMatch(league, homeGoals, awayGoals, shootoutWinner) {
  const opponent = nextOpponent(league);
  if (!opponent) return null;
  const results = [];
  applyResult(league.table[MIDNIGHT_TEAM.id], homeGoals, awayGoals, shootoutWinner === "home");
  applyResult(league.table[opponent.id], awayGoals, homeGoals, shootoutWinner === "away");
  results.push({
    homeId: MIDNIGHT_TEAM.id, awayId: opponent.id, home: homeGoals, away: awayGoals,
    note: shootoutWinner ? `shootout: ${shootoutWinner === "home" ? MIDNIGHT_TEAM.name : opponent.name}` : "",
  });
  const others = CLUBS.filter((c) => c.id !== opponent.id);
  const bye = others[league.round % others.length];
  applyResult(league.table[bye.id], 0, 0, Math.random() < 0.5);
  const playing = others.filter((c) => c.id !== bye.id);
  const rotated = playing.slice(league.round % 2).concat(playing.slice(0, league.round % 2));
  for (let i = 0; i + 1 < rotated.length; i += 2) {
    const a = rotated[i], b = rotated[i + 1];
    const ga = simulateScore(a.strength.att, b.strength.def);
    const gb = simulateScore(b.strength.att, a.strength.def);
    const soWinner = ga === gb ? (Math.random() < 0.5 ? "home" : "away") : null;
    applyResult(league.table[a.id], ga, gb, soWinner === "home");
    applyResult(league.table[b.id], gb, ga, soWinner === "away");
    results.push({ homeId: a.id, awayId: b.id, home: ga, away: gb, note: soWinner ? "shootout" : "" });
  }
  league.rounds.push({ round: league.round, results, byeId: bye.id });
  league.round++;
  if (league.round > TOTAL_ROUNDS) {
    league.complete = true;
    league.championId = sortedTable(league)[0].id;
  }
  return results;
}
export function sortedTable(league) {
  return Object.values(league.table).sort((a, b) =>
    b.Pts - a.Pts || b.GD - a.GD || b.GF - a.GF || a.name.localeCompare(b.name));
}
export function teamName(league, id) {
  if (id === MIDNIGHT_TEAM.id) return MIDNIGHT_TEAM.name;
  return clubById(id).name;
}
export function teamShort(id) {
  if (id === MIDNIGHT_TEAM.id) return MIDNIGHT_TEAM.short;
  return clubById(id).short;
}
