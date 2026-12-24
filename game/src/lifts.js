// lifts.js — four rope lift-cages that carry the courier between tiers.
// Stand in a cage and press E to ride; the counterweight, operator and
// hanging lanterns all move with it.

import { TIERS, INK } from './terraces.js';

// Each lift joins tier `from` to the tier above it.
export const LIFTS = [
  { x: 2050, from: 0, name: 'Dock Lift',      phase: 0.0 },
  { x: 3400, from: 1, name: 'Market Lift',    phase: 0.45 },
  { x: 1500, from: 2, name: 'Kitewright Lift', phase: 0.2 },
  { x: 3300, from: 3, name: 'Shrine Lift',    phase: 0.7 },
];

export const LIFT_SPEED = 150; // world units per second

export function liftTopY(lift) { return TIERS[lift.from + 1].y; }
export function liftBottomY(lift) { return TIERS[lift.from].y; }

// Cage floor y for a lift in state s: { u: 0 bottom .. 1 top, dir, riding }
export function liftFloorY(lift, s) {
  return liftBottomY(lift) + (liftTopY(lift) - liftBottomY(lift)) * s.u;
}

export function makeLiftStates() {
  return LIFTS.map((l) => ({ u: l.phase, dir: 1, riding: false, dwell: 0 }));
}

// Idle cages shuttle on their own; a ridden cage goes where the courier asks.
export function updateLifts(states, dt) {
  LIFTS.forEach((lift, i) => {
    const s = states[i];
    const span = Math.abs(liftTopY(lift) - liftBottomY(lift));
    if (s.dwell > 0) { s.dwell -= dt; return; }
    s.u += s.dir * (LIFT_SPEED / span) * dt;
    if (s.u >= 1) { s.u = 1; s.dir = -1; s.dwell = s.riding ? 0.4 : 2.2; }
    if (s.u <= 0) { s.u = 0; s.dir = 1; s.dwell = s.riding ? 0.4 : 2.2; }
  });
}

export function liftAtCourier(states, player) {
  for (let i = 0; i < LIFTS.length; i++) {
    const floorY = liftFloorY(LIFTS[i], states[i]);
    if (Math.abs(player.x - LIFTS[i].x) < 62 && Math.abs(player.y - floorY) < 26) return i;
  }
  return -1;
}

export function drawLifts(ctx, states, cam, view, t) {
  const vx0 = cam.x - 200, vx1 = cam.x + view.w / cam.zoom + 200;
  LIFTS.forEach((lift, i) => {
    if (lift.x < vx0 || lift.x > vx1) return;
    drawLiftShaft(ctx, lift, t);
    drawLiftCage(ctx, lift, states[i], t);
  });
}

function drawLiftShaft(ctx, lift, t) {
  const top = liftTopY(lift), bottom = liftBottomY(lift);
  // Twin guide rails bolted to the cliff, with cross braces.
  ctx.strokeStyle = 'rgba(20,33,61,0.9)'; ctx.lineWidth = 6;
  for (const dx of [-56, 56]) {
    ctx.beginPath(); ctx.moveTo(lift.x + dx, top - 150); ctx.lineTo(lift.x + dx, bottom + 8); ctx.stroke();
  }
  ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(254,250,224,0.4)';
  for (let y = top - 110; y < bottom; y += 92) {
    ctx.beginPath(); ctx.moveTo(lift.x - 56, y); ctx.lineTo(lift.x + 56, y + 46); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(lift.x + 56, y); ctx.lineTo(lift.x - 56, y + 46); ctx.stroke();
  }
  // Headframe, great wheel and the lift's name board at the top.
  ctx.fillStyle = '#5b3a29';
  ctx.fillRect(lift.x - 84, top - 196, 168, 22);
  ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.strokeRect(lift.x - 84, top - 196, 168, 22);
  ctx.save(); ctx.translate(lift.x, top - 150); ctx.rotate(t * 0.7);
  ctx.strokeStyle = '#bc6c25'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(0, 0, 40, 0, 7); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -40); ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(lift.x, top - 150, 10, 0, 7); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fefae0'; ctx.fillRect(lift.x - 78, top - 240, 156, 30);
  ctx.strokeRect(lift.x - 78, top - 240, 156, 30);
  ctx.fillStyle = INK; ctx.font = '800 15px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(lift.name.toUpperCase(), lift.x, top - 224);
  // Waiting benches and crates at both landings.
  for (const y of [top, bottom]) {
    ctx.fillStyle = '#bc6c25'; ctx.fillRect(lift.x + 74, y - 18, 58, 10);
    ctx.fillRect(lift.x + 80, y - 8, 8, 8); ctx.fillRect(lift.x + 116, y - 8, 8, 8);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.strokeRect(lift.x + 74, y - 18, 58, 10);
    ctx.fillStyle = '#8a5a33'; ctx.fillRect(lift.x - 128, y - 34, 36, 34);
    ctx.strokeRect(lift.x - 128, y - 34, 36, 34);
  }
}

function drawLiftCage(ctx, lift, s, t) {
  const floorY = liftFloorY(lift, s);
  const x = lift.x, top = liftTopY(lift);
  // Hoist rope and the counterweight sliding opposite the cage.
  ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(x, top - 150); ctx.lineTo(x, floorY - 150); ctx.stroke();
  const cwY = liftBottomY(lift) - 60 + (top - liftBottomY(lift)) * s.u;
  ctx.beginPath(); ctx.moveTo(x + 84, top - 168); ctx.lineTo(x + 84, cwY); ctx.stroke();
  ctx.fillStyle = '#343a40'; ctx.fillRect(x + 66, cwY, 36, 58);
  ctx.strokeRect(x + 66, cwY, 36, 58);
  ctx.fillStyle = '#ffd166'; ctx.font = '800 12px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.fillText('2t', x + 84, cwY + 32);

  // Cage: plank floor, barred sides, striped canopy, lantern corners.
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(x - 58, floorY - 10, 116, 12);
  ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.strokeRect(x - 58, floorY - 10, 116, 12);
  ctx.strokeStyle = 'rgba(20,33,61,0.92)'; ctx.lineWidth = 4;
  for (const dx of [-54, -36, -18, 18, 36, 54]) {
    ctx.beginPath(); ctx.moveTo(x + dx, floorY - 10); ctx.lineTo(x + dx, floorY - 118); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(x - 58, floorY - 66); ctx.lineTo(x + 58, floorY - 66); ctx.stroke();
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.moveTo(x - 72, floorY - 116); ctx.lineTo(x, floorY - 156); ctx.lineTo(x + 72, floorY - 116);
  ctx.lineTo(x + 58, floorY - 106); ctx.lineTo(x - 58, floorY - 106);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.stroke();
  ctx.fillStyle = '#fefae0';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.arc(x - 54 + i * 18, floorY - 108, 8, 0, Math.PI); ctx.fill();
  }
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x - 62, floorY - 108); ctx.lineTo(x + 62, floorY - 108); ctx.stroke();
  for (const dx of [-62, 62]) {
    const sway = Math.sin(t * 2.6 + dx) * 3;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.ellipse(x + dx + sway, floorY - 100, 9, 12, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,209,102,0.32)';
    ctx.beginPath(); ctx.arc(x + dx + sway, floorY - 100, 20, 0, 7); ctx.fill();
  }
  // The lift operator, waving travellers aboard.
  const bob = Math.sin(t * 3.2) * 2;
  ctx.fillStyle = '#457b9d';
  ctx.beginPath(); ctx.moveTo(x + 34, floorY - 10); ctx.lineTo(x + 48, floorY - 10);
  ctx.lineTo(x + 45, floorY - 44 + bob); ctx.lineTo(x + 37, floorY - 44 + bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#f2c29b'; ctx.beginPath(); ctx.arc(x + 41, floorY - 53 + bob, 8, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 45, floorY - 40 + bob);
  ctx.lineTo(x + 58, floorY - 58 + Math.sin(t * 6) * 6); ctx.stroke();
}
