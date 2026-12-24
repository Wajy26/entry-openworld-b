// beacons.js — thirty beacon shrines. Lighting one opens a wind route:
// a glowing arc to the next lit shrine that boosts a glider riding it.

import { TIERS, INK } from './terraces.js';

const BEACON_X = [
  [240, 980, 1780, 2620, 3480, 4360],
  [360, 1240, 2080, 2920, 3780, 4660],
  [300, 1120, 1960, 2760, 3620, 4500],
  [440, 1320, 2160, 2980, 3840, 4700],
  [520, 1400, 2240, 3060, 3920, 4780],
];

export const BEACONS = [];
BEACON_X.forEach((xs, tier) => {
  xs.forEach((x, i) => {
    BEACONS.push({
      id: tier * 6 + i, x, y: TIERS[tier].y, tier,
      name: `${TIERS[tier].name.split(' ')[0]} Beacon ${['I', 'II', 'III', 'IV', 'V', 'VI'][i]}`,
    });
  });
});

export function nearestBeacon(x, y, lit, maxDist) {
  let best = null, bd = maxDist;
  for (const b of BEACONS) {
    if (lit.has(b.id)) continue;
    const d = Math.hypot(b.x - x, b.y - 40 - y);
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}

export function nextUnlitBeacon(lit) {
  return BEACONS.find((b) => !lit.has(b.id)) || null;
}

// Wind routes join lit beacons in lighting order with a shallow arc.
export function drawWindRoutes(ctx, litOrder, t) {
  if (litOrder.length < 2) return;
  ctx.lineCap = 'round';
  for (let i = 0; i < litOrder.length - 1; i++) {
    const a = BEACONS[litOrder[i]], b = BEACONS[litOrder[i + 1]];
    const mx = (a.x + b.x) / 2, my = Math.min(a.y, b.y) - 300 - Math.abs(b.x - a.x) * 0.08;
    ctx.strokeStyle = 'rgba(255,209,102,0.42)'; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.moveTo(a.x, a.y - 96);
    ctx.quadraticCurveTo(mx, my, b.x, b.y - 96); ctx.stroke();
    ctx.strokeStyle = 'rgba(254,250,224,0.95)'; ctx.lineWidth = 4.6;
    ctx.setLineDash([16, 22]); ctx.lineDashOffset = -t * 90;
    ctx.beginPath(); ctx.moveTo(a.x, a.y - 96);
    ctx.quadraticCurveTo(mx, my, b.x, b.y - 96); ctx.stroke();
    ctx.setLineDash([]);
    // Chevrons flowing along the route show its direction.
    for (let k = 0; k < 3; k++) {
      const u = ((t * 0.14 + k / 3 + i * 0.21) % 1);
      const px = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * mx + u * u * b.x;
      const py = (1 - u) * (1 - u) * (a.y - 96) + 2 * (1 - u) * u * my + u * u * (b.y - 96);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(px, py, 6, 0, 7); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
    }
  }
}

// A dashed guide line from the courier to the next dark beacon.
export function drawRouteGuide(ctx, player, target, t) {
  if (!target) return;
  ctx.strokeStyle = 'rgba(230,57,70,0.9)'; ctx.lineWidth = 3.6;
  ctx.setLineDash([4, 14]); ctx.lineDashOffset = -t * 70; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(player.x, player.y - 70);
  ctx.quadraticCurveTo((player.x + target.x) / 2,
    Math.min(player.y, target.y) - 260, target.x, target.y - 110);
  ctx.stroke(); ctx.setLineDash([]);
  const bob = Math.sin(t * 4) * 7;
  ctx.fillStyle = '#e63946';
  ctx.beginPath();
  ctx.moveTo(target.x, target.y - 176 + bob);
  ctx.lineTo(target.x - 15, target.y - 206 + bob);
  ctx.lineTo(target.x + 15, target.y - 206 + bob);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
}

export function drawBeacons(ctx, cam, view, t, lit) {
  const vx0 = cam.x - 160, vx1 = cam.x + view.w / cam.zoom + 160;
  for (const b of BEACONS) {
    if (b.x < vx0 || b.x > vx1) continue;
    if (b.y < cam.y - 340 || b.y > cam.y + view.h / cam.zoom + 160) continue;
    drawBeaconShrine(ctx, b, t, lit.has(b.id));
  }
}

function drawBeaconShrine(ctx, b, t, isLit) {
  const x = b.x, y = b.y;
  // Stepped stone base and twin pillars holding the fire bowl.
  ctx.fillStyle = '#6c757d';
  ctx.fillRect(x - 44, y - 16, 88, 16); ctx.fillRect(x - 34, y - 32, 68, 16);
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.strokeRect(x - 44, y - 16, 88, 16); ctx.strokeRect(x - 34, y - 32, 68, 16);
  ctx.fillStyle = '#495057';
  ctx.fillRect(x - 30, y - 92, 13, 60); ctx.fillRect(x + 17, y - 92, 13, 60);
  ctx.strokeRect(x - 30, y - 92, 13, 60); ctx.strokeRect(x + 17, y - 92, 13, 60);
  // Little roof on posts, crimson when lit, slate when dark.
  ctx.fillStyle = isLit ? '#e63946' : '#457b9d';
  ctx.beginPath();
  ctx.moveTo(x - 52, y - 128); ctx.quadraticCurveTo(x, y - 166, x + 52, y - 128);
  ctx.lineTo(x + 40, y - 116); ctx.lineTo(x - 40, y - 116); ctx.closePath();
  ctx.fill(); ctx.stroke();
  // The bowl.
  ctx.fillStyle = '#343a40';
  ctx.beginPath(); ctx.moveTo(x - 30, y - 92); ctx.lineTo(x + 30, y - 92);
  ctx.quadraticCurveTo(x, y - 66, x - 30, y - 92); ctx.fill(); ctx.stroke();

  if (isLit) {
    const flick = Math.sin(t * 11 + b.id * 2.4) * 5;
    const glow = ctx.createRadialGradient(x, y - 104, 4, x, y - 104, 96);
    glow.addColorStop(0, 'rgba(255,209,102,0.75)');
    glow.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y - 104, 96, 0, 7); ctx.fill();
    for (const [w, h, col] of [[30, 58, '#e76f51'], [20, 44, '#f4a261'], [11, 30, '#ffd166']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y - 92);
      ctx.quadraticCurveTo(x - w / 2, y - 92 - h * 0.6, x + flick, y - 92 - h);
      ctx.quadraticCurveTo(x + w / 2, y - 92 - h * 0.6, x + w / 2, y - 92);
      ctx.closePath(); ctx.fill();
    }
    // Sparks drifting up into the wind route.
    ctx.fillStyle = '#ffd166';
    for (let i = 0; i < 6; i++) {
      const u = (t * 0.5 + i / 6 + b.id * 0.13) % 1;
      ctx.globalAlpha = 1 - u;
      ctx.beginPath();
      ctx.arc(x + Math.sin(u * 9 + i) * 16, y - 110 - u * 96, 3.2 - u * 1.6, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    // Cold coals and a hanging "unlit" tag.
    ctx.fillStyle = '#212529';
    ctx.beginPath(); ctx.ellipse(x, y - 94, 20, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fefae0'; ctx.fillRect(x - 26, y - 58, 52, 19);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2; ctx.strokeRect(x - 26, y - 58, 52, 19);
    ctx.fillStyle = INK; ctx.font = '800 11px "Space Grotesk", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('UNLIT', x, y - 48);
  }
  // Prayer ribbons tied to the pillars.
  const cols = ['#e63946', '#f4a261', '#a8dadc'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = cols[i];
    const sway = Math.sin(t * 3.4 + b.id + i) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 34 + i * 4, y - 84 + i * 12);
    ctx.lineTo(x - 58 + sway, y - 74 + i * 12);
    ctx.lineTo(x - 34 + i * 4, y - 66 + i * 12);
    ctx.closePath(); ctx.fill();
  }
}
