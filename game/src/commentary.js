// Live commentary: template pools that react to match events with player
// and club names, the score and the clock. The ticker shows the latest
// line large and the previous line faded; the full feed keeps 40 lines.
import { clamp, formatClock } from "./config.js";

export const POOLS = {
  kickoff: [
    "Kick-off under the floodlights. {team} in yellow, {opp} ready to press.",
    "We are under way in the Midnight League. {team} start with the ball.",
    "The night crowd is loud already. {team} against {opp} — here we go.",
    "Floodlights on, scarves up. {team} and {opp} under the lights — kick-off!",
  ],
  goalHome: [
    "GOAL! {scorer} finishes it for {team}! {score} and the night erupts!",
    "It's in! {scorer} strikes and {team} lead {score}!",
    "{scorer} scores! The move was built patiently and finished ruthlessly. {score}.",
    "GOAL for {team}! {scorer} wheels away toward the corner flag!",
    "Clinical from {scorer}! {team} {score} — the crowd is bouncing!",
    "Buried! {scorer} smashes it home and {team} take control at {score}!",
    "What a finish from {scorer}! Top bins, no keeper in the world saves that!",
    "{scorer} again! The night belongs to {team} at {score}!",
  ],
  goalAway: [
    "Goal for {opp}. {scorer} finds the corner. {score}.",
    "{opp} score through {scorer}. {team} must respond now.",
    "It is {scorer} for {opp} — {score}, and the away end loves it.",
    "A sucker punch from {scorer}. {opp} lead {score}.",
    "{scorer} punishes the loose touch. {opp} in front, {score}.",
    "Against the run of play, {scorer} strikes for {opp}. {score}.",
  ],
  assist: [
    "The assist from {assist} made that goal — vision and weight in one pass.",
    "{assist} created it, {scorer} finished it. Beautiful combination play.",
    "Credit {assist} for the final pass. That split the whole defence.",
  ],
  save: [
    "Saved by {keeper}! Strong hands at full stretch!",
    "{keeper} reads it all the way and pushes it away!",
    "What a stop from {keeper}! That was heading for the corner!",
    "{keeper} flies across goal and keeps it out!",
    "Fingertips! {keeper} turns a certain goal around the post!",
    "{keeper} stands tall in the one-on-one — huge moment!",
  ],
  post: [
    "Off the post! So close — the woodwork saves the keeper!",
    "Clang! The post rattles and the ball spins away!",
    "Inches away! The strike beats the keeper but not the post!",
    "The post is still shaking! How did that stay out?!",
    "Off the upright and away — the keeper was beaten all ends up!",
  ],
  wide: [
    "{player} drags it wide. The chance goes begging.",
    "Wide! {player} leans back and the shot sails past the post.",
    "Not this time — {player}'s effort bends away from goal.",
    "{player} shoots early and it whistles past the upright.",
    "{player} snatches at it — wide, and the crowd groans as one.",
    "Just past the post! {player} holds the head in disbelief.",
  ],
  tackle: [
    "{player} wins it back with a perfectly timed tackle!",
    "Strong challenge from {player} — possession changes hands!",
    "{player} reads the dribble and steps in cleanly!",
    "Crunching but fair from {player} — ball won, crowd up!",
    "{player} slides in and takes ball and momentum with it!",
  ],
  foul: [
    "Foul by {player}. The referee's whistle stops play.",
    "Late from {player} — free kick, and a word from the referee.",
    "{player} catches the ankle. That is a foul all day.",
  ],
  yellow: [
    "Yellow card for {player}. One more and it is an early bath.",
    "The card comes out — {player} goes into the book.",
    "A booking for {player}. The next tackle must be perfect.",
  ],
  red: [
    "RED CARD! {player} is sent off! {team} must finish a player short!",
    "Second yellow — {player} walks. The whole shape of the match changes!",
  ],
  corner: [
    "Corner to {team}. The big players come up from the back.",
    "{team} win a corner — a real chance to load the box.",
    "Deflected behind! {team} will swing it in from the corner flag.",
    "Corner ball. {player} places it and the crowd rises.",
    "Another corner for {team} — the box is loaded, the keeper is nervous.",
    "{player} will swing this one in. Near post runners, far post lurkers.",
  ],
  throwin: [
    "Throw-in to {team} on the far side.",
    "Out of play — {team} restart with the throw.",
  ],
  goalkick: [
    "Goal kick. {keeper} will restart for {team}.",
    "Behind for a goal kick. {keeper} takes a breath and plays out.",
  ],
  freekick: [
    "Free kick to {team} in a dangerous area. The wall is being set.",
    "{team} have a free kick — shoot or swing it in?",
    "A chance from the dead ball for {team}.",
    "The wall jumps as one — {team} size up the free kick.",
    "Dead-ball danger for {team}. The keeper is shouting at the wall.",
  ],
  penaltyAwarded: [
    "PENALTY! The foul was inside the box — {team} have a spot kick!",
    "The referee points to the spot! Penalty to {team}!",
    "No doubt about it — penalty! {player} steps up for {team}.",
  ],
  penaltyGoal: [
    "Penalty converted! {player} sends the keeper the wrong way!",
    "Cool as ice from {player} — penalty scored for {team}!",
    "{player} buries the penalty! {score}!",
  ],
  penaltyMiss: [
    "Saved! {keeper} guesses right and keeps the penalty out!",
    "The penalty is missed! {player} cannot believe it!",
    "{keeper} is the hero — penalty saved!",
  ],
  sub: [
    "Substitution for {team}: {player} comes on with fresh legs.",
    "Fresh legs for {team} — {player} enters the match.",
    "{team} make a change. {player} is on, the crowd applauds.",
    "The board goes up — {player} sprints on to change the tempo.",
  ],
  formation: [
    "{team} change shape — the formation shifts and the spaces move with it.",
    "A tactical switch from {team}. Watch the full-backs push on.",
  ],
  mentality: [
    "{team} turn the dial — the whole team squeezes higher up the pitch.",
    "The mentality changes and so does the territory. {team} commit forward.",
    "You can feel the shift — {team} squeeze the pitch and hunt in packs.",
  ],
  halftime: [
    "Half time: {score}. Time for the team talk and a tactical tweak.",
    "The whistle goes for the break. {score} — everything still to play for.",
    "Half time under the lights. {team} {score} {opp}.",
    "The teams head in at {score}. The second half promises fireworks.",
  ],
  fulltimeWin: [
    "Full time! {team} win {score} — three points and the night is theirs!",
    "The whistle confirms it: {team} {score} {opp}. A famous night win!",
    "Victory for {team}! {score}, and the league table smiles on them.",
  ],
  fulltimeDraw: [
    "Full time, level at {score}. The shootout will settle the bonus point.",
    "Honours even at {score} — now the nerve test: penalties.",
  ],
  fulltimeLoss: [
    "Full time: {opp} take it {score}. {team} fought but fell short.",
    "Defeat for {team}, {score}. The table makes hard reading tonight.",
    "The whistle ends it. {opp} win {score} under the lights.",
  ],
  shootout: [
    "Penalty shootout! Five kicks each, one bonus point on the line.",
    "It comes down to nerve from twelve yards. The crowd holds its breath.",
    "Sudden death in the shootout — the next miss could end it!",
    "{player} scores in the shootout! Ice in the veins!",
    "The walk from halfway feels like a mile. {player} breathes, places it, scores!",
    "Shootout nerves! The keeper dances on the line, the crowd cannot watch!",
  ],
  shootoutWin: [
    "{team} win the shootout and take the bonus point!",
    "The shootout belongs to {team}! Nerves of steel from the spot!",
  ],
  passStreak: [
    "{team} are keeping the ball beautifully — pass after pass, no panic.",
    "Patient build-up from {team}. The press cannot get near it.",
    "Lovely one-touch football from {team} in midfield.",
    "Five passes, six passes — {team} are toying with the press now.",
    "The ball does the running for {team}. Control, patience, purpose.",
  ],
  weatherRain: [
    "Rain sweeping across the pitch — the ball will skid tonight.",
    "The surface is slick. First touches must be perfect in this rain.",
    "Puddles forming on the wings — sliding tackles will travel tonight.",
  ],
  weatherFog: [
    "Fog rolling in over the stadium. Keepers will see shots late tonight.",
    "Thick fog under the floodlights — long shots could catch anyone out.",
    "The far goal is a ghost in the fog. Keepers, beware the early strike.",
  ],
  lateDrama: [
    "Into the final fifteen minutes. One goal changes everything now.",
    "The clock is the enemy now. {team} need urgency, not panic.",
    "Late drama brewing — tired legs, loud crowd, everything on the line.",
    "Every clearance is cheered like a goal now. Nerves everywhere.",
    "The bench is up, the crowd is up — this finish has everything.",
  ],
  chip: [
    "The chip! {player} lifts it over the keeper — audacious!",
    "{player} dinks it! The keeper is stranded off the line!",
    "Ice-cold from {player} — the chip floats over the keeper's despairing glove!",
    "Audacity! {player} lifts it and the whole stadium gasps as one!",
  ],
  header: [
    "The header! {player} attacks the cross and powers it goalwards!",
    "{player} rises highest — header on target!",
    "A thumping header from {player} from the corner!",
    "{player} wins the aerial duel — the header flashes goalwards!",
    "Two jump, one wins it: {player} meets the cross at full stretch!",
  ],
  clearance: [
    "Headed clear! The defence survives the corner.",
    "{player} clears the danger with a towering header.",
    "Away by {player}! The defence breathes again — for now.",
    "{player} hammers the clearance into the night sky!",
  ],
  champion: [
    "CHAMPIONS! {team} lift the Midnight League trophy under the lights!",
    "The title belongs to {team}! What a season under the floodlights!",
  ],
  pressTrap: [
    "The press trap snaps shut — one presses, one cuts the pass! {team} have nowhere to go!",
    "{player} jumps the passing lane! The trap was set two passes ago!",
    "Coordinated pressing from {team} — the carrier is boxed in against the line!",
    "Two hunters, one ball. {player} reads the escape pass and steals it!",
    "The trap springs! {team} win it high and the crowd roars them forward!",
    "No way out — the press trap forces the error and {team} pounce!",
  ],
  thirdMan: [
    "The third-man run! {player} is already beyond the receiver — brilliant movement!",
    "One touch, then {player} arrives from deep. That is how you beat a press!",
    "Watch {player} — the run started before the pass was even played!",
    "Third man running! {team} slice through the lines with one combination!",
    "{player} ghosts into the space the press vacated. Textbook build-up!",
    "The layoff, the spin, the third man — {team} are playing in triangles!",
  ],
  risingShot: [
    "{player} lets fly — rising, bending, arrowing toward the top corner!",
    "Struck with venom! The shot climbs over the keeper's gloves!",
    "That is a rocket from {player}! The net is still rippling!",
    "Hit early and hit rising — {player} gave the keeper no chance!",
    "The ball is still going up as it crosses the line! What a strike!",
    "{player} bends it away from the keeper and into the far corner!",
    "Pick that out! {player} finds the postage stamp with a rising curler!",
  ],
  crowdWave: [
    "The crowd is on its feet — Midnight are camped in the final third!",
    "Listen to this noise! Every attack lifts the stadium another notch!",
    "The wave rolls around the ground as {team} push for the goal!",
    "Scarves up, voices up — the home crowd senses the moment!",
    "The stadium shakes! {team} are knocking on the door!",
    "Flags waving, drums rolling — the night crowd wills {team} forward!",
  ],
};
export const COMMENTARY_COUNT = Object.values(POOLS).reduce((sum, pool) => sum + pool.length, 0);
export function fillTemplate(template, ctx) {
  return template
    .replaceAll("{player}", ctx.player || "the midfielder")
    .replaceAll("{scorer}", ctx.scorer || ctx.player || "the striker")
    .replaceAll("{assist}", ctx.assist || "the playmaker")
    .replaceAll("{keeper}", ctx.keeper || "the keeper")
    .replaceAll("{team}", ctx.team || "Midnight")
    .replaceAll("{opp}", ctx.opp || "the visitors")
    .replaceAll("{score}", ctx.score || "");
}
export function scoreText(state) {
  return `${state.score.home}-${state.score.away}`;
}
export function pushCommentary(state, type, ctx = {}) {
  const pool = POOLS[type];
  if (!pool || !pool.length) return null;
  state._commIdx = state._commIdx || {};
  let idx = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && idx === state._commIdx[type]) idx = (idx + 1) % pool.length;
  state._commIdx[type] = idx;
  const merged = {
    team: state.teams ? state.teams.home.name : "Midnight",
    opp: state.teams ? state.teams.away.name : "the visitors",
    score: scoreText(state),
    ...ctx,
  };
  const text = fillTemplate(pool[idx], merged);
  const line = { clock: formatClock(state.clock), text, kind: type };
  state.commentary.push(line);
  if (state.commentary.length > 40) state.commentary.shift();
  return line;
}
export function addMomentum(state, team, amount) {
  const sign = team === "home" ? 1 : -1;
  state.momentum = clamp(state.momentum + sign * amount, -100, 100);
}
export function decayMomentum(state, dt) {
  state.momentum *= Math.pow(0.94, dt);
  if (Math.abs(state.momentum) < 0.5) state.momentum = 0;
}
