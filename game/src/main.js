// main.js — Terracefall Courier: a vertical cliff-city open world.
// Climb five terraced tiers on foot, by lift-cage and by thermal glider,
// light 30 beacon shrines to open wind routes, and deliver parcels to
// sixteen named landmarks. This file wires input, camera, tasks and the
// frame loop; the world itself lives in the named modules beside it.

import {
  WORLD, TIERS, drawBackdrop, drawCliffWall, drawTerraces, updateCrowd, tierOfY,
} from './terraces.js';
import { LANDMARKS, landmarkY, nearestLandmark, drawLandmarks } from './landmarks.js';
import {
  BEACONS, nearestBeacon, nextUnlitBeacon, drawBeacons, drawWindRoutes, drawRouteGuide,
} from './beacons.js';
import { LIFTS, makeLiftStates, updateLifts, liftAtCourier, liftFloorY, drawLifts } from './lifts.js';
import { makeCourier, stepCourier, drawCourier, drawThermals, thermalAt } from './glider-physics.js';
import { drawHud } from './hud-altitude.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const view = { w: 1280, h: 720 };

function resizeCanvas() {
  const scale = Math.min(window.innerWidth / view.w, window.innerHeight / view.h);
  canvas.width = view.w; canvas.height = view.h;
  canvas.style.width = `${view.w * scale}px`;
  canvas.style.height = `${view.h * scale}px`;
  canvas.style.margin = `${(window.innerHeight - view.h * scale) / 2}px auto`;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Five deliveries that pull the courier up the whole city, tier by tier.
function makeDeliveryTasks() {
  const byName = (name) => LANDMARKS.find((l) => l.name === name);
  const job = (title, detail, lmName) => {
    const lm = byName(lmName);
    return { title, detail, x: lm.x, y: landmarkY(lm), landmark: lmName };
  };
  return [
    job('Parcel of tide charts', 'To Tide Bell Pier · Tier 1 Lantern Docks', 'Tide Bell Pier'),
    job('Crate of cinnamon', 'To Spice Clock Tower · Tier 2 Market Steps', 'Spice Clock Tower'),
    job('New wing-cloth, crimson', 'To Kitewright Guild · Tier 3 Kitewright Row', 'Kitewright Guild'),
    job('Bottled morning cloud', 'To Glasshouse of Clouds · Tier 4 Shrine Gardens', 'Glasshouse of Clouds'),
    job('Star atlas, final volume', 'To Crown Observatory · Tier 5, the city top', 'Crown Observatory'),
  ];
}

const state = {
  t: 0,
  player: makeCourier(),
  cam: { x: 0, y: 2050, zoom: 0.95 },
  lit: new Set(), litOrder: [],
  discovered: new Set(),
  tasks: makeDeliveryTasks(), taskIndex: 0, stamps: 0,
  lifts: makeLiftStates(),
  wind: 0.4, routeBoost: false,
  showMap: false, showQuests: false,
  toast: null, prompt: null, pin: null,
  particles: [],
};

function showToast(text, seconds = 3.4) {
  state.toast = { text, until: state.t + seconds };
}

function lightBeacon(beacon) {
  state.lit.add(beacon.id);
  state.litOrder.push(beacon.id);
  burst(beacon.x, beacon.y - 110, '#ffd166', 42);
  chime(520 + state.lit.size * 14);
  if (state.lit.size >= 30) showToast('★ All 30 beacons lit — every wind route is open! ★', 6);
  else showToast(`🔥 ${beacon.name} lit — ${state.lit.size}/30 · a wind route opens`);
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 260;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90,
      life: 0.9 + Math.random() * 0.8, color, r: 2.4 + Math.random() * 3.4,
    });
  }
}

// Tiny WebAudio chimes, created on first input (no audio files needed).
let audio = null;
function chime(freq) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.16, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.7);
    osc.connect(gain).connect(audio.destination);
    osc.start(); osc.stop(audio.currentTime + 0.72);
  } catch { /* sound is a garnish, never a blocker */ }
}

// ------------------------------------------------------------------- input
const keys = new Set();
const mouse = { x: 0, y: 0, down: false, moved: false };
window.addEventListener('keydown', (e) => {
  if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  if (e.code === 'KeyM' || e.code === 'Tab') state.showMap = !state.showMap;
  if (e.code === 'KeyQ') state.showQuests = !state.showQuests;
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyR') { state.player.x = 640; state.player.y = 2640; state.player.mode = 'walk'; }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
canvas.addEventListener('mousemove', (e) => {
  mouse.moved = true;
  const rect = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - rect.left) / rect.width * view.w;
  mouse.y = (e.clientY - rect.top) / rect.height * view.h;
});
canvas.addEventListener('mousedown', () => {
  mouse.down = true;
  const wx = state.cam.x + mouse.x / state.cam.zoom;
  const wy = state.cam.y + mouse.y / state.cam.zoom;
  state.pin = { x: wx, y: wy };
  showToast('📍 Route pin set — follow the red guide line', 2.2);
});
window.addEventListener('mouseup', () => { mouse.down = false; });

function readInput() {
  return {
    left: keys.has('KeyA') || keys.has('ArrowLeft'),
    right: keys.has('KeyD') || keys.has('ArrowRight'),
    up: keys.has('KeyW') || keys.has('ArrowUp'),
    down: keys.has('KeyS') || keys.has('ArrowDown'),
    jump: keys.has('Space'),
    glideHeld: state.autoGlide || keys.has('KeyF') || keys.has('ShiftLeft') || keys.has('ShiftRight') || mouse.down && !state.player.grounded,
    mouseX: mouse.moved ? state.cam.x + mouse.x / state.cam.zoom : null,
    mouseY: state.cam.y + mouse.y / state.cam.zoom,
  };
}

// E does whatever the courier stands next to: light, ride, or deliver.
function interact() {
  const p = state.player;
  const task = state.tasks[state.taskIndex];
  if (task && Math.hypot(task.x - p.x, task.y - p.y) < 130) {
    state.taskIndex += 1; state.stamps += 1;
    burst(task.x, task.y - 120, '#e63946', 36);
    chime(880);
    const next = state.tasks[state.taskIndex];
    showToast(next ? `✉ Delivered! Next: ${next.title}` : '✉ Every parcel delivered — Terracefall is yours!', 4.5);
    return;
  }
  const beacon = nearestBeacon(p.x, p.y, state.lit, 120);
  if (beacon) { lightBeacon(beacon); return; }
  const liftIndex = liftAtCourier(state.lifts, p);
  if (liftIndex >= 0) {
    if (p.mode === 'lift') {
      p.mode = 'walk'; p.grounded = true;
      state.lifts[liftIndex].riding = false;
      showToast(`Stepped off the ${LIFTS[liftIndex].name}`);
    } else {
      p.mode = 'lift'; p.liftIndex = liftIndex; p.vx = 0; p.vy = 0;
      state.lifts[liftIndex].riding = true;
      state.lifts[liftIndex].dwell = 0;
      const goingUp = state.lifts[liftIndex].u < 0.5;
      state.lifts[liftIndex].dir = goingUp ? 1 : -1;
      showToast(`Riding the ${LIFTS[liftIndex].name} ${goingUp ? 'up' : 'down'} — E to step off`);
    }
  }
}

function updatePrompt() {
  const p = state.player;
  const task = state.tasks[state.taskIndex];
  if (p.mode === 'lift') { state.prompt = 'E — step off the lift-cage'; return; }
  if (task && Math.hypot(task.x - p.x, task.y - p.y) < 130) {
    state.prompt = `E — deliver “${task.title}”`; return;
  }
  const beacon = nearestBeacon(p.x, p.y, state.lit, 120);
  if (beacon) { state.prompt = `E — light the ${beacon.name}`; return; }
  const liftIndex = liftAtCourier(state.lifts, p);
  if (liftIndex >= 0) { state.prompt = `E — ride the ${LIFTS[liftIndex].name}`; return; }
  const lm = nearestLandmark(p.x, p.y, 150);
  state.prompt = lm ? `${lm.name} — ${lm.blurb}` : null;
}

// ------------------------------------------------------------------ update
function update(dt) {
  state.t += dt;
  state.wind = Math.sin(state.t * 0.23) * 0.72 + Math.sin(state.t * 0.061) * 0.28;
  updateCrowd(dt);
  updateLifts(state.lifts, dt);

  const p = state.player;
  if (p.mode === 'lift') {
    const lift = LIFTS[p.liftIndex];
    p.x += (lift.x - 14 - p.x) * Math.min(1, dt * 6);
    p.y = liftFloorY(lift, state.lifts[p.liftIndex]);
    p.grounded = true;
  } else {
    // Riding a lit wind route: near any lit beacon arc, the wing surges.
    state.routeBoost = p.mode === 'glide' && state.litOrder.some((id) => {
      const b = BEACONS[id];
      return Math.hypot(b.x - p.x, b.y - 160 - p.y) < 430;
    });
    stepCourier(p, readInput(), dt, state.wind, state.routeBoost);
  }

  // Landmark discovery.
  const lm = nearestLandmark(p.x, p.y, 190);
  if (lm && !state.discovered.has(lm.name)) {
    state.discovered.add(lm.name);
    showToast(`★ Landmark found: ${lm.name} (${state.discovered.size}/16)`);
    chime(660);
  }
  // Thermal sparkle trail while climbing.
  if (p.mode === 'glide' && thermalAt(p.x, p.y) && Math.random() < 0.7) {
    state.particles.push({
      x: p.x + (Math.random() - 0.5) * 160, y: p.y - 90,
      vx: 0, vy: -160, life: 0.8, color: '#ffd166', r: 3,
    });
  }
  state.particles = state.particles.filter((pt) => {
    pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 240 * dt;
    return pt.life > 0;
  });
  updatePrompt();
  updateCamera(dt);
}

function updateCamera(dt) {
  const p = state.player;
  const targetZoom = p.mode === 'glide' ? 0.8 : 0.98;
  state.cam.zoom += (targetZoom - state.cam.zoom) * Math.min(1, dt * 1.6);
  const lookX = p.x + p.vx * 0.32, lookY = p.y - 190 + p.vy * 0.14;
  const tx = lookX - view.w / state.cam.zoom / 2;
  const ty = lookY - view.h / state.cam.zoom / 2;
  state.cam.x += (tx - state.cam.x) * Math.min(1, dt * 3.2);
  state.cam.y += (ty - state.cam.y) * Math.min(1, dt * 3.2);
  state.cam.x = Math.max(-160, Math.min(WORLD.width - view.w / state.cam.zoom + 160, state.cam.x));
  state.cam.y = Math.max(120, Math.min(WORLD.height - view.h / state.cam.zoom + 80, state.cam.y));
}

// -------------------------------------------------------------------- draw
function draw() {
  const { cam } = state;
  drawBackdrop(ctx, cam, view, state.t);
  ctx.save();
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  drawCliffWall(ctx, cam, view, state.t);
  drawThermals(ctx, cam, view, state.t);
  drawTerraces(ctx, cam, view, state.t);
  drawLandmarks(ctx, cam, view, state.t, state.discovered);
  drawLifts(ctx, state.lifts, cam, view, state.t);
  drawWindRoutes(ctx, state.litOrder, state.t);
  drawBeacons(ctx, cam, view, state.t, state.lit);
  drawRouteGuide(ctx, state.player, guideTarget(), state.t);
  if (state.pin) drawRoutePin(ctx, state.pin, state.t);
  drawParticles(ctx);
  drawCourier(ctx, state.player, state.t);
  ctx.restore();
  drawHud(ctx, state, view);
}

function guideTarget() {
  if (state.pin) return { x: state.pin.x, y: state.pin.y + 110 };
  const task = state.tasks[state.taskIndex];
  if (task) return { x: task.x, y: task.y };
  return nextUnlitBeacon(state.lit);
}

function drawRoutePin(ctx, pin, t) {
  ctx.strokeStyle = '#e63946'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(pin.x, pin.y - 34 + Math.sin(t * 4) * 5, 17, 0, 7); ctx.stroke();
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.moveTo(pin.x, pin.y + Math.sin(t * 4) * 5);
  ctx.lineTo(pin.x - 11, pin.y - 26 + Math.sin(t * 4) * 5);
  ctx.lineTo(pin.x + 11, pin.y - 26 + Math.sin(t * 4) * 5);
  ctx.closePath(); ctx.fill();
}

function drawParticles(ctx) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.min(1, pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------- screenshot presets
// Deterministic scenes for the entry screenshots (also handy for testing):
// #hero gliding over lit terraces, #map the cliff map, #lift mid-ride,
// #market on foot at a shrine with the delivery book open.
function applyPreset(name) {
  const p = state.player;
  const lightMany = (n) => {
    for (let i = 0; i < n; i++) { state.lit.add(BEACONS[i].id); state.litOrder.push(BEACONS[i].id); }
  };
  const find = (n) => LANDMARKS.filter((l) => n.includes(l.name)).forEach((l) => state.discovered.add(l.name));
  if (name === 'hero') {
    lightMany(17);
    for (const id of [20, 21]) { state.lit.add(id); state.litOrder.push(id); }
    find(['Tide Bell Pier', 'Spice Clock Tower', 'Kitewright Guild', 'Windmill of Charts', 'Garden of Bells', 'Glasshouse of Clouds']);
    state.taskIndex = 3; state.stamps = 3;
    state.autoGlide = true;
    p.x = 2420; p.y = 920; p.vx = 300; p.vy = -40; p.mode = 'glide'; p.grounded = false; p.face = 1;
    state.cam = { x: 2420 - view.w / 0.76 / 2, y: 335, zoom: 0.76 };
    state.routeBoost = true;
    showToast('🔥 Shrine Beacon IV lit — 19/30 · a wind route opens', 99);
  } else if (name === 'map') {
    lightMany(12); find(['Tide Bell Pier', 'Salt Crane', 'Spice Clock Tower', 'Fountain of Kites', 'Kitewright Guild']);
    state.taskIndex = 2; state.stamps = 2;
    p.x = 1480; p.y = TIERS[1].y; p.mode = 'walk'; p.grounded = true;
    state.cam = { x: 1200, y: 1680, zoom: 0.95 };
    state.showMap = true;
    state.pin = { x: 3920, y: TIERS[4].y };
  } else if (name === 'lift') {
    lightMany(9); find(['Tide Bell Pier', 'Spice Clock Tower']);
    state.taskIndex = 1; state.stamps = 1;
    state.lifts[1].u = 0.52; state.lifts[1].dir = 1; state.lifts[1].riding = true;
    p.mode = 'lift'; p.liftIndex = 1; p.x = LIFTS[1].x - 14;
    p.y = liftFloorY(LIFTS[1], state.lifts[1]); p.grounded = true;
    state.cam = { x: LIFTS[1].x - view.w / 0.98 / 2, y: p.y - 430, zoom: 0.98 };
    showToast('Riding the Market Lift up — E to step off', 99);
  } else if (name === 'market') {
    lightMany(14); find(['Tide Bell Pier', 'Spice Clock Tower', 'Kitewright Guild', 'Rooftop Post Office']);
    state.taskIndex = 2; state.stamps = 2;
    p.x = 2680; p.y = TIERS[2].y; p.mode = 'walk'; p.grounded = true; p.face = 1;
    state.cam = { x: 2240, y: TIERS[2].y - 520, zoom: 0.98 };
    state.showQuests = true;
  } else {
    showToast('✉ Terracefall Courier — light the beacons, ride the wind', 5);
  }
  state.t = 12.5; // a settled moment: lanterns lit, crowds mid-stroll
  if (name) state.frozen = true; // hold the preset scene; lanterns still sway
  updatePrompt();
  if (name === 'hero') state.prompt = null;
}
applyPreset(location.hash.replace('#', ''));

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.frozen) state.t += dt * 0.35;
  else update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
