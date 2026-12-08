// Input: keyboard movement, sprint, passes, charged shots, switching and mouse aim.
import { VIEW, clamp } from "./config.js";

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: VIEW.width / 2, y: VIEW.height / 2, inside: false, down: false, clicked: false },
    moveX: 0, moveY: 0, sprint: false,
  };
  window.addEventListener("keydown", (event) => {
    const key = normalizeKey(event);
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
    if (!input.keys.has(key)) input.pressed.add(key);
    input.keys.add(key);
  });
  window.addEventListener("keyup", (event) => {
    input.keys.delete(normalizeKey(event));
  });
  window.addEventListener("blur", () => { input.keys.clear(); });
  canvas.addEventListener("mousemove", (event) => updateMouse(input, canvas, event));
  canvas.addEventListener("mouseenter", (event) => { input.mouse.inside = true; updateMouse(input, canvas, event); });
  canvas.addEventListener("mouseleave", () => { input.mouse.inside = false; input.mouse.down = false; });
  canvas.addEventListener("mousedown", (event) => { updateMouse(input, canvas, event); input.mouse.down = true; input.mouse.clicked = true; });
  window.addEventListener("mouseup", () => { input.mouse.down = false; });
  canvas.addEventListener("touchstart", (event) => handleTouch(input, canvas, event), { passive: false });
  canvas.addEventListener("touchmove", (event) => handleTouch(input, canvas, event), { passive: false });
  canvas.addEventListener("touchend", () => { input.mouse.down = false; input.moveX = 0; input.moveY = 0; });
  return input;
}
export function normalizeKey(event) {
  if (event.key === " ") return " ";
  return event.key.toLowerCase();
}
export function updateMouse(input, canvas, event) {
  const rect = canvas.getBoundingClientRect();
  input.mouse.x = clamp(((event.clientX - rect.left) / rect.width) * VIEW.width, 0, VIEW.width);
  input.mouse.y = clamp(((event.clientY - rect.top) / rect.height) * VIEW.height, 0, VIEW.height);
  input.mouse.inside = true;
}
export function handleTouch(input, canvas, event) {
  event.preventDefault();
  const touch = event.touches[0];
  if (!touch) return;
  updateMouse(input, canvas, touch);
  input.mouse.clicked = true;
}
export function pollInput(input) {
  const k = input.keys;
  let x = 0, y = 0;
  if (k.has("a") || k.has("arrowleft")) x -= 1;
  if (k.has("d") || k.has("arrowright")) x += 1;
  if (k.has("w") || k.has("arrowup")) y -= 1;
  if (k.has("s") || k.has("arrowdown")) y += 1;
  input.moveX = x; input.moveY = y;
  input.sprint = k.has("shift");
  return input;
}
export function consumePressed(input, key) {
  if (!input.pressed.has(key)) return false;
  input.pressed.delete(key);
  return true;
}
export function endInputFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
export function aimPoint(input) {
  return input.mouse.inside ? { x: input.mouse.x, y: input.mouse.y } : null;
}
export function pointInRect(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}
export const MENU_BUTTONS = {
  play: { x: 532, y: 474, w: 680, h: 54 },
  newLeague: { x: 532, y: 474, w: 680, h: 54 },
  practice: { x: 532, y: 538, w: 680, h: 44 },
  help: { x: 532, y: 590, w: 680, h: 40 },
  diffAmateur: { x: 532, y: 356, w: 216, h: 40 },
  diffPro: { x: 756, y: 356, w: 216, h: 40 },
  diffLegend: { x: 980, y: 356, w: 216, h: 40 },
  formBalanced: { x: 532, y: 422, w: 216, h: 40 },
  formAttack: { x: 756, y: 422, w: 216, h: 40 },
  formWall: { x: 980, y: 422, w: 216, h: 40 },
  again: { x: 360, y: 656, w: 260, h: 46 },
  menuBtn: { x: 660, y: 656, w: 260, h: 46 },
  mentDef: { x: 352, y: 430, w: 176, h: 44 },
  mentBal: { x: 540, y: 430, w: 176, h: 44 },
  mentAtt: { x: 728, y: 430, w: 176, h: 44 },
};
