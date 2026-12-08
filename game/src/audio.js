// Procedural WebAudio: whistle, kicks, post clang, saves and crowd reactions. No audio files.
export function createAudio() {
  return { ctx: null, master: null, enabled: true, crowdGain: null };
}
export function ensureAudio(audio) {
  if (!audio.enabled) return null;
  if (!audio.ctx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) { audio.enabled = false; return null; }
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.ctx.destination);
    startCrowdBed(audio);
  }
  if (audio.ctx.state === "suspended") audio.ctx.resume();
  return audio.ctx;
}
export function startCrowdBed(audio) {
  const ctx = audio.ctx;
  const buffer = noiseBuffer(ctx, 2);
  const source = ctx.createBufferSource();
  source.buffer = buffer; source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass"; filter.frequency.value = 520; filter.Q.value = 0.7;
  audio.crowdGain = ctx.createGain();
  audio.crowdGain.gain.value = 0.035;
  source.connect(filter); filter.connect(audio.crowdGain); audio.crowdGain.connect(audio.master);
  source.start();
}
export function noiseBuffer(ctx, seconds) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
export function tone(audio, freq, duration, type, volume, slideTo) {
  const ctx = ensureAudio(audio);
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), ctx.currentTime + duration);
  gain.gain.setValueAtTime(volume || 0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain); gain.connect(audio.master);
  osc.start(); osc.stop(ctx.currentTime + duration + 0.02);
}
export function noiseBurst(audio, duration, volume, freq) {
  const ctx = ensureAudio(audio);
  if (!ctx) return;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(ctx, duration);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass"; filter.frequency.value = freq || 900; filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  source.connect(filter); filter.connect(gain); gain.connect(audio.master);
  source.start(); source.stop(ctx.currentTime + duration + 0.02);
}
export function playWhistle(audio, long) {
  const ctx = ensureAudio(audio);
  if (!ctx) return;
  const blasts = long ? [0, 0.32, 0.64] : [0];
  for (const delay of blasts) {
    window.setTimeout(() => {
      tone(audio, 2350, long ? 0.24 : 0.16, "square", 0.05, 2100);
      noiseBurst(audio, long ? 0.22 : 0.14, 0.05, 2600);
    }, delay * 1000);
  }
}
export function playKick(audio, power) {
  tone(audio, 150 - (power || 0) * 40, 0.09, "sine", 0.16 + (power || 0) * 0.12, 55);
  noiseBurst(audio, 0.05, 0.05, 700);
}
export function playPost(audio) {
  tone(audio, 620, 0.28, "triangle", 0.14, 590);
  tone(audio, 1240, 0.18, "sine", 0.06, 1180);
}
export function playSave(audio) {
  noiseBurst(audio, 0.18, 0.12, 500);
  tone(audio, 220, 0.12, "sine", 0.08, 140);
}
export function playGoalCrowd(audio) {
  const ctx = ensureAudio(audio);
  if (!ctx) return;
  if (audio.crowdGain) {
    audio.crowdGain.gain.cancelScheduledValues(ctx.currentTime);
    audio.crowdGain.gain.setValueAtTime(0.22, ctx.currentTime);
    audio.crowdGain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 2.6);
  }
  noiseBurst(audio, 1.8, 0.16, 850);
  [523, 659, 784, 1046].forEach((f, i) => window.setTimeout(() => tone(audio, f, 0.22, "triangle", 0.07), i * 110));
}
export function playTackle(audio) {
  noiseBurst(audio, 0.08, 0.07, 420);
}
export function handleAudioEvents(audio, events) {
  for (const event of events) {
    if (event.type === "goal" || event.type === "penaltyGoal") { playGoalCrowd(audio); playWhistle(audio, false); }
    else if (event.type === "kick") playKick(audio, 0.4);
    else if (event.type === "post") playPost(audio);
    else if (event.type === "save" || event.type === "claim") playSave(audio);
    else if (event.type === "tackle" || event.type === "block") playTackle(audio);
    else if (event.type === "foul" || event.type === "penaltyAwarded") playWhistle(audio, false);
    else if (event.type === "card") { playWhistle(audio, false); tone(audio, event.color === "red" ? 300 : 520, 0.18, "square", 0.06); }
    else if (event.type === "corner") noiseBurst(audio, 0.7, 0.09, 800);
    else if (event.type === "header" || event.type === "clearance") playKick(audio, 0.55);
    else if (event.type === "sub") tone(audio, 660, 0.12, "triangle", 0.07);
    else if (event.type === "shootoutStart") playWhistle(audio, false);
    else if (event.type === "shootoutKick") { if (event.scored) playGoalCrowd(audio); else playSave(audio); }
    else if (event.type === "penaltyMiss") playSave(audio);
    else if (event.type === "halftime") playWhistle(audio, false);
    else if (event.type === "fulltime") playWhistle(audio, true);
  }
}
