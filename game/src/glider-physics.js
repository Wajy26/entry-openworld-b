// glider-physics.js — the courier's body: walking, climbing, jumping and
// the thermal glider. Wind, thermals and lit wind routes all push the wing.

import { PLATFORMS, WORLD, INK } from './terraces.js';

// Warm-air columns rising off shrines, chimneys and sunlit rock.
export const THERMALS = [
  { x: 900,  top: 780,  bottom: 2660, width: 150 },
  { x: 1960, top: 560,  bottom: 2200, width: 170 },
  { x: 2860, top: 640,  bottom: 2640, width: 150 },
  { x: 3760, top: 500,  bottom: 1740, width: 180 },
  { x: 4620, top: 700,  bottom: 2220, width: 150 },
  { x: 560,  top: 1080, bottom: 2200, width: 140 },
  { x: 2400, top: 520,  bottom: 1260, width: 160 },
  { x: 4200, top: 560,  bottom: 1280, width: 150 },
];

export function thermalAt(x, y) {
  return THERMALS.find((th) => Math.abs(x - th.x) < th.width / 2 && y > th.top && y < th.bottom) || null;
}

export function makeCourier() {
  return {
    x: 640, y: 2640, vx: 0, vy: 0, face: 1,
    mode: 'walk', // walk | air | glide | lift
    grounded: true, runPhase: 0, bank: 0, liftIndex: -1,
  };
}

const GRAVITY = 1500, WALK_SPEED = 300, JUMP_SPEED = 640;

// Advance the courier one step. input: {left,right,up,down,jump,glideHeld,
// mouseX, mouseY in world coords}. wind: -1..1. routeBoost: boolean.
export function stepCourier(p, input, dt, wind, routeBoost) {
  if (p.mode === 'lift') return; // the cage carries the courier

  if (input.glideHeld && !p.grounded && p.mode !== 'glide') p.mode = 'glide';
  if (!input.glideHeld && p.mode === 'glide') p.mode = 'air';

  if (p.mode === 'glide') stepGlide(p, input, dt, wind, routeBoost);
  else stepOnFoot(p, input, dt);

  p.x = Math.max(50, Math.min(WORLD.width - 50, p.x));
  if (p.y > WORLD.height - 60) { // caught by the harbour nets, back to the docks
    p.x = 640; p.y = 2640; p.vx = 0; p.vy = 0; p.mode = 'walk'; p.grounded = true;
  }
  p.runPhase += Math.abs(p.vx) * dt * 0.045;
  if (Math.abs(p.vx) > 24) p.face = p.vx > 0 ? 1 : -1;
}

function stepOnFoot(p, input, dt) {
  const want = (input.right ? WALK_SPEED : 0) - (input.left ? WALK_SPEED : 0);
  const accel = p.grounded ? 2600 : 900;
  p.vx += Math.max(-accel * dt, Math.min(accel * dt, want - p.vx));
  if (input.jump && p.grounded) { p.vy = -JUMP_SPEED; p.grounded = false; p.mode = 'air'; }
  if (input.up && p.grounded) { p.vy = -JUMP_SPEED * 0.82; p.grounded = false; p.mode = 'air'; }
  p.vy += GRAVITY * dt * (input.down && !p.grounded ? 1.7 : 1);
  p.vy = Math.min(p.vy, 980);
  moveAndLand(p, dt);
  if (p.grounded) p.mode = 'walk';
}

function stepGlide(p, input, dt, wind, routeBoost) {
  // Steer with A/D or by pointing the mouse; W dives for speed, S flares.
  let steer = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (input.mouseX != null && Math.abs(input.mouseX - p.x) > 90) {
    steer = Math.sign(input.mouseX - p.x) * 0.85;
  }
  const cruise = 430 + (routeBoost ? 190 : 0);
  p.vx += (steer * cruise + wind * 130 - p.vx) * Math.min(1, dt * 1.7);
  const thermal = thermalAt(p.x, p.y);
  let sink = input.down ? 210 : input.up ? -60 : 74; // up = dive keys swapped for feel
  if (input.up) sink = 235;                          // W: nose down, trade height for speed
  if (input.down) sink = 26;                         // S: flare, float on the wind
  if (thermal) sink -= 330;                          // the column carries the wing up
  if (routeBoost) sink -= 46;
  p.vy += (sink - p.vy) * Math.min(1, dt * 2.4);
  p.bank += ((steer * 0.34) - p.bank) * Math.min(1, dt * 5);
  moveAndLand(p, dt);
  if (p.grounded) { p.mode = 'walk'; p.bank = 0; }
}

// Integrate and land on terrace tops (one-way: jump up through ledges).
function moveAndLand(p, dt) {
  const prevY = p.y;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  const wasGrounded = p.grounded;
  p.grounded = false;
  if (p.vy >= -40) {
    for (const plat of PLATFORMS) {
      if (p.x < plat.x - 8 || p.x > plat.x + plat.w + 8) continue;
      const stepUp = wasGrounded && Math.abs(plat.y - prevY) < 58;
      if ((prevY <= plat.y + 2 && p.y >= plat.y) || (stepUp && p.y >= plat.y - 58 && p.y <= plat.y + 6)) {
        p.y = plat.y; p.vy = 0; p.grounded = true; break;
      }
    }
  }
}

export function drawThermals(ctx, cam, view, t) {
  const vx0 = cam.x - 200, vx1 = cam.x + view.w / cam.zoom + 200;
  for (const th of THERMALS) {
    if (th.x < vx0 || th.x > vx1) continue;
    const grad = ctx.createLinearGradient(th.x, th.top, th.x, th.bottom);
    grad.addColorStop(0, 'rgba(244,162,97,0)');
    grad.addColorStop(0.5, 'rgba(244,162,97,0.20)');
    grad.addColorStop(1, 'rgba(244,162,97,0.05)');
    ctx.fillStyle = grad;
    ctx.fillRect(th.x - th.width / 2, th.top, th.width, th.bottom - th.top);
    // Spiralling leaves and sparks show the rising air.
    for (let i = 0; i < 16; i++) {
      const u = (t * 0.16 + i / 16 + th.x * 0.001) % 1;
      const y = th.bottom - u * (th.bottom - th.top);
      const x = th.x + Math.sin(u * 14 + i * 2.1) * (th.width / 2 - 16);
      ctx.fillStyle = i % 3 ? 'rgba(255,209,102,0.9)' : 'rgba(168,218,220,0.9)';
      ctx.beginPath(); ctx.ellipse(x, y, 7, 4, u * 9, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(254,250,224,0.85)';
    ctx.font = '800 12px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('THERMAL ↑', th.x, th.bottom - 14);
  }
}

// The courier, drawn LARGE: crimson cloak, parcel satchel, flowing scarf,
// and a great ink-outlined wing when gliding.
export function drawCourier(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1.18, 1.18);
  // Soft shadow on the terrace below.
  if (p.grounded) {
    ctx.fillStyle = 'rgba(20,33,61,0.35)';
    ctx.beginPath(); ctx.ellipse(0, 4, 34, 8, 0, 0, 7); ctx.fill();
  }
  if (p.mode === 'glide') drawGliderWing(ctx, p, t);
  ctx.scale(p.face, 1);
  const air = !p.grounded && p.mode !== 'glide';
  const run = p.grounded && Math.abs(p.vx) > 30;
  const swing = run ? Math.sin(p.runPhase * 6) * 17 : 0;
  const bob = run ? Math.abs(Math.sin(p.runPhase * 6)) * -4 : Math.sin(t * 2.4) * 1.6;

  // Legs and boots.
  ctx.strokeStyle = '#1d3557'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath();
  if (p.mode === 'glide') {
    ctx.moveTo(0, -46); ctx.lineTo(-30, -14); ctx.moveTo(0, -46); ctx.lineTo(-16, -6);
  } else if (air) {
    ctx.moveTo(0, -48); ctx.lineTo(16, -18); ctx.moveTo(0, -48); ctx.lineTo(-14, -24);
  } else {
    ctx.moveTo(0, -48 + bob); ctx.lineTo(swing, -2);
    ctx.moveTo(0, -48 + bob); ctx.lineTo(-swing, -2);
  }
  ctx.stroke();
  // Crimson cloak, billowing behind.
  const billow = p.mode === 'glide' ? 52 : run ? 30 : 16;
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.moveTo(4, -98 + bob);
  ctx.quadraticCurveTo(-billow - 16, -84 + Math.sin(t * 6) * 6, -billow - 20, -22 + Math.cos(t * 5) * 7);
  ctx.quadraticCurveTo(-26, -30, -14, -40 + bob);
  ctx.lineTo(-10, -92 + bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke();
  // Tunic body with a sand sash.
  ctx.fillStyle = '#457b9d';
  ctx.beginPath();
  ctx.moveTo(-15, -46 + bob); ctx.lineTo(16, -46 + bob);
  ctx.lineTo(12, -94 + bob); ctx.lineTo(-11, -94 + bob);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#f4a261'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-12, -88 + bob); ctx.lineTo(14, -54 + bob); ctx.stroke();
  // Parcel satchel with a stamped letter poking out.
  ctx.fillStyle = '#bc6c25'; ctx.fillRect(-26, -66 + bob, 30, 26);
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(-26, -66 + bob, 30, 26);
  ctx.fillStyle = '#fefae0'; ctx.fillRect(-21, -78 + bob, 20, 14);
  ctx.strokeRect(-21, -78 + bob, 20, 14);
  ctx.fillStyle = '#e63946'; ctx.fillRect(-6, -76 + bob, 5, 5);
  // Arms: holding the wing bar, or swinging as she runs.
  ctx.strokeStyle = '#f2c29b'; ctx.lineWidth = 9;
  ctx.beginPath();
  if (p.mode === 'glide') {
    ctx.moveTo(6, -88); ctx.lineTo(34, -112); ctx.moveTo(2, -88); ctx.lineTo(-26, -110);
  } else if (air) {
    ctx.moveTo(6, -88); ctx.lineTo(30, -116); ctx.moveTo(2, -88); ctx.lineTo(-26, -104);
  } else {
    ctx.moveTo(6, -88 + bob); ctx.lineTo(10 - swing * 0.7, -56 + bob);
    ctx.moveTo(2, -88 + bob); ctx.lineTo(-8 + swing * 0.7, -58 + bob);
  }
  ctx.stroke();
  // Head, hair bun, goggles and the long sand scarf.
  ctx.fillStyle = '#f2c29b';
  ctx.beginPath(); ctx.arc(3, -108 + bob, 15, 0, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#14213d';
  ctx.beginPath(); ctx.arc(0, -118 + bob, 14, Math.PI * 0.9, Math.PI * 1.95); ctx.fill();
  ctx.beginPath(); ctx.arc(-13, -122 + bob, 7.5, 0, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-11, -110 + bob); ctx.lineTo(17, -110 + bob); ctx.stroke();
  ctx.fillStyle = '#a8dadc';
  ctx.beginPath(); ctx.arc(11, -110 + bob, 6.4, 0, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(14, -101 + bob, 2.2, 0, 7); ctx.fill();
  ctx.strokeStyle = '#f4a261'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-8, -94 + bob);
  ctx.quadraticCurveTo(-34, -84 + Math.sin(t * 7) * 6, -52 - billow * 0.4, -66 + Math.cos(t * 6) * 8);
  ctx.stroke();
  ctx.strokeStyle = '#e76f51'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-8, -90 + bob);
  ctx.quadraticCurveTo(-30, -76 + Math.cos(t * 6.4) * 6, -44 - billow * 0.35, -54 + Math.sin(t * 7.2) * 7);
  ctx.stroke();
  ctx.restore();
}

function drawGliderWing(ctx, p, t) {
  ctx.save();
  ctx.rotate(p.bank);
  const flap = Math.sin(t * 3.1) * 7;
  // Great crescent wing, crimson and paper panels, ink outline.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#e63946';
    ctx.beginPath();
    ctx.moveTo(0, -128);
    ctx.quadraticCurveTo(side * 110, -168 - flap, side * 196, -138 - flap * 1.6);
    ctx.quadraticCurveTo(side * 120, -116, side * 34, -112);
    ctx.quadraticCurveTo(side * 12, -118, 0, -128);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4.4; ctx.stroke();
    ctx.fillStyle = '#fefae0';
    ctx.beginPath();
    ctx.moveTo(side * 34, -126);
    ctx.quadraticCurveTo(side * 104, -152 - flap, side * 162, -134 - flap * 1.4);
    ctx.quadraticCurveTo(side * 104, -120, side * 44, -116);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4a261';
    ctx.beginPath(); ctx.arc(side * 150, -132 - flap * 1.4, 11, 0, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
    // Ribs and rigging lines to the harness.
    ctx.strokeStyle = 'rgba(20,33,61,0.65)'; ctx.lineWidth = 2.2;
    for (const k of [0.3, 0.55, 0.8]) {
      ctx.beginPath(); ctx.moveTo(0, -124);
      ctx.lineTo(side * 196 * k, -128 - flap * 1.5 * k - 16 * Math.sin(k * Math.PI));
      ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(side * 120, -130 - flap); ctx.lineTo(side * 26, -104); ctx.stroke();
  }
  // Tail fin and streamers.
  ctx.fillStyle = '#a8dadc';
  ctx.beginPath(); ctx.moveTo(-6, -118); ctx.lineTo(-58, -96 + Math.sin(t * 8) * 5);
  ctx.lineTo(-8, -100); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  for (const [col, dy] of [['#f4a261', 0], ['#e63946', 12]]) {
    ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-52, -98 + dy);
    ctx.quadraticCurveTo(-96, -92 + dy + Math.sin(t * 9 + dy) * 9, -132, -84 + dy + Math.cos(t * 8) * 11);
    ctx.stroke();
  }
  ctx.restore();
}
