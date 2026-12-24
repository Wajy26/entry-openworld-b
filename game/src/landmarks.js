// landmarks.js — sixteen named places that pull the courier across the city.
// Each has a bold silhouette, a name plaque, and a delivery task tied to it.

import { TIERS, INK } from './terraces.js';

// x is world position; tier picks the terrace it stands on.
export const LANDMARKS = [
  { name: 'Tide Bell Pier',       x: 420,  tier: 0, kind: 'bell',       blurb: 'Ring it and the ferries answer.' },
  { name: 'Salt Crane',           x: 1480, tier: 0, kind: 'crane',      blurb: 'Lifts whole boats to Market Steps.' },
  { name: 'Ferry Lantern Arch',   x: 2560, tier: 0, kind: 'arch',       blurb: 'Every crossing starts under its light.' },
  { name: 'Night Market Hall',    x: 3560, tier: 0, kind: 'hall',       blurb: 'Soup, silk and second-hand gliders.' },
  { name: 'Old Customs House',    x: 4620, tier: 0, kind: 'customs',    blurb: 'Stamps for every parcel in the city.' },
  { name: 'Spice Clock Tower',    x: 700,  tier: 1, kind: 'clock',      blurb: 'It chimes in cinnamon at noon.' },
  { name: 'Fountain of Kites',    x: 1900, tier: 1, kind: 'fountain',   blurb: 'Wishes are tied to kite tails here.' },
  { name: 'Grand Stair Gate',     x: 3100, tier: 1, kind: 'gate',       blurb: 'Nine hundred steps, counted twice.' },
  { name: 'Weavers’ Gallery',     x: 4480, tier: 1, kind: 'gallery',    blurb: 'Wing-cloth dyed crimson and sand.' },
  { name: 'Kitewright Guild',     x: 560,  tier: 2, kind: 'guild',      blurb: 'Where every glider earns its name.' },
  { name: 'Windmill of Charts',   x: 1760, tier: 2, kind: 'windmill',   blurb: 'Its sails read tomorrow’s wind.' },
  { name: 'Rooftop Post Office',  x: 2860, tier: 2, kind: 'post',       blurb: 'Parcels in, parcels out, all by air.' },
  { name: 'Thermal Shrine',       x: 4100, tier: 2, kind: 'shrine',     blurb: 'Warm air rises through its chimney.' },
  { name: 'Garden of Bells',      x: 980,  tier: 3, kind: 'bells',      blurb: 'A hundred bells, one soft chord.' },
  { name: 'Glasshouse of Clouds', x: 2480, tier: 3, kind: 'glasshouse', blurb: 'Clouds are grown and bottled here.' },
  { name: 'Crown Observatory',    x: 3920, tier: 4, kind: 'observatory', blurb: 'The top of the city; stars by day.' },
];

export function landmarkY(lm) { return TIERS[lm.tier].y; }

export function nearestLandmark(x, y, maxDist) {
  let best = null, bd = maxDist;
  for (const lm of LANDMARKS) {
    const d = Math.hypot(lm.x - x, landmarkY(lm) - y);
    if (d < bd) { bd = d; best = lm; }
  }
  return best;
}

export function drawLandmarks(ctx, cam, view, t, discovered) {
  const vx0 = cam.x - 220, vx1 = cam.x + view.w / cam.zoom + 220;
  for (const lm of LANDMARKS) {
    if (lm.x < vx0 || lm.x > vx1) continue;
    const y = landmarkY(lm);
    if (y < cam.y - 420 || y > cam.y + view.h / cam.zoom + 200) continue;
    drawLandmarkShape(ctx, lm, y, t);
    drawNamePlaque(ctx, lm, y, discovered.has(lm.name));
  }
}

function drawNamePlaque(ctx, lm, y, found) {
  ctx.font = '800 15px "Space Grotesk", system-ui, sans-serif';
  const w = ctx.measureText(lm.name).width + 30;
  const x = lm.x - w / 2, py = y - 252;
  ctx.fillStyle = found ? '#e63946' : '#1d3557';
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, py, w, 30, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fefae0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText((found ? '★ ' : '') + lm.name, lm.x, py + 16);
  ctx.strokeStyle = 'rgba(20,33,61,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(lm.x, py + 30); ctx.lineTo(lm.x, py + 52); ctx.stroke();
}

function tower(ctx, x, y, w, h, wall, roof) {
  ctx.fillStyle = wall; ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 - 16, y - h + 6);
  ctx.quadraticCurveTo(x, y - h - 58, x + w / 2 + 16, y - h + 6);
  ctx.lineTo(x + w / 2 - 4, y - h + 18); ctx.lineTo(x - w / 2 + 4, y - h + 18);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd166';
  for (let wy = y - h + 34; wy < y - 34; wy += 46) {
    ctx.fillRect(x - 26, wy, 17, 24); ctx.fillRect(x + 10, wy, 17, 24);
    ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.strokeRect(x - 26, wy, 17, 24); ctx.strokeRect(x + 10, wy, 17, 24);
  }
  ctx.fillStyle = '#5b3a29'; ctx.fillRect(x - 16, y - 54, 32, 54);
  ctx.strokeRect(x - 16, y - 54, 32, 54);
}

function drawLandmarkShape(ctx, lm, y, t) {
  const x = lm.x;
  ctx.lineCap = 'round';
  switch (lm.kind) {
    case 'observatory': {
      tower(ctx, x, y, 150, 190, '#a8dadc', '#1d3557');
      ctx.fillStyle = '#457b9d';
      ctx.beginPath(); ctx.arc(x, y - 196, 82, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#fefae0';
      for (let i = 0; i < 9; i++) {
        ctx.beginPath(); ctx.arc(x - 58 + i * 15, y - 232 - Math.sin(i) * 22, 3.4, 0, 7); ctx.fill();
      }
      ctx.strokeStyle = '#e63946'; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(x + 8, y - 238); ctx.lineTo(x + 118, y - 322); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + 8, y - 238); ctx.lineTo(x + 118, y - 322); ctx.stroke();
      ctx.fillStyle = '#f4a261'; ctx.beginPath(); ctx.arc(x + 124, y - 326, 13, 0, 7); ctx.fill(); ctx.stroke();
      break;
    }
    case 'windmill': {
      tower(ctx, x, y, 104, 210, '#fefae0', '#bc4749');
      ctx.save(); ctx.translate(x, y - 224); ctx.rotate(t * 0.55);
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.fillStyle = i % 2 ? '#a8dadc' : '#f4a261';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, -104); ctx.lineTo(46, -96); ctx.lineTo(14, -8);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(x, y - 224, 13, 0, 7); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      break;
    }
    case 'clock': {
      tower(ctx, x, y, 96, 246, '#f4a261', '#1d3557');
      ctx.fillStyle = '#fefae0'; ctx.beginPath(); ctx.arc(x, y - 196, 37, 0, 7); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.moveTo(x, y - 196);
      ctx.lineTo(x + Math.sin(t * 0.4) * 24, y - 196 - Math.cos(t * 0.4) * 24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - 196); ctx.lineTo(x + 17, y - 186); ctx.stroke();
      ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(x, y - 196, 5, 0, 7); ctx.fill();
      break;
    }
    case 'crane': {
      ctx.strokeStyle = '#5b3a29'; ctx.lineWidth = 15;
      ctx.beginPath(); ctx.moveTo(x - 60, y); ctx.lineTo(x - 60, y - 238); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 60, y - 238); ctx.lineTo(x + 128, y - 196); ctx.stroke();
      ctx.lineWidth = 5; ctx.strokeStyle = INK;
      ctx.beginPath(); ctx.moveTo(x - 60, y - 238); ctx.lineTo(x + 128, y - 196); ctx.stroke();
      const sway = Math.sin(t * 0.9) * 12;
      ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + 104, y - 202); ctx.lineTo(x + 104 + sway, y - 104); ctx.stroke();
      ctx.fillStyle = '#bc6c25'; ctx.fillRect(x + 66 + sway, y - 104, 76, 52);
      ctx.strokeRect(x + 66 + sway, y - 104, 76, 52);
      ctx.fillStyle = '#e63946'; ctx.font = '800 15px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.fillText('SALT', x + 104 + sway, y - 74);
      ctx.strokeStyle = '#5b3a29'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(x - 60, y - 120); ctx.lineTo(x + 30, y); ctx.stroke();
      break;
    }
    case 'arch': case 'gate': {
      ctx.fillStyle = '#e63946';
      ctx.fillRect(x - 104, y - 196, 34, 196); ctx.fillRect(x + 70, y - 196, 34, 196);
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.strokeRect(x - 104, y - 196, 34, 196); ctx.strokeRect(x + 70, y - 196, 34, 196);
      ctx.fillStyle = '#1d3557'; ctx.fillRect(x - 138, y - 232, 276, 40);
      ctx.strokeRect(x - 138, y - 232, 276, 40);
      ctx.fillStyle = '#f4a261'; ctx.fillRect(x - 118, y - 158, 236, 24); ctx.strokeRect(x - 118, y - 158, 236, 24);
      for (let i = 0; i < 7; i++) {
        const lx = x - 90 + i * 30;
        ctx.fillStyle = i % 2 ? '#ffd166' : '#e63946';
        ctx.beginPath(); ctx.ellipse(lx, y - 118 + Math.sin(t * 2 + i) * 3, 10, 14, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      }
      break;
    }
    case 'fountain': {
      ctx.fillStyle = '#457b9d';
      ctx.beginPath(); ctx.ellipse(x, y - 12, 104, 24, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = '#a8dadc';
      ctx.beginPath(); ctx.ellipse(x, y - 16, 88, 17, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#6c757d'; ctx.fillRect(x - 12, y - 118, 24, 104); ctx.strokeRect(x - 12, y - 118, 24, 104);
      ctx.strokeStyle = 'rgba(168,218,220,0.95)'; ctx.lineWidth = 4;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(x, y - 118);
        ctx.quadraticCurveTo(x + i * 30, y - 176 - Math.abs(i) * -6, x + i * 34, y - 22);
        ctx.stroke();
      }
      // Kites tied above the fountain.
      for (let i = 0; i < 4; i++) {
        const kx = x - 80 + i * 54 + Math.sin(t * 1.6 + i * 2) * 12;
        const ky = y - 216 - (i % 2) * 36 + Math.cos(t * 2 + i) * 8;
        ctx.strokeStyle = 'rgba(20,33,61,0.6)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x, y - 118); ctx.quadraticCurveTo(x + i * 20 - 30, y - 170, kx, ky); ctx.stroke();
        ctx.fillStyle = ['#e63946', '#f4a261', '#a8dadc', '#ffd166'][i];
        ctx.beginPath(); ctx.moveTo(kx, ky - 20); ctx.lineTo(kx + 16, ky); ctx.lineTo(kx, ky + 24);
        ctx.lineTo(kx - 16, ky); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.stroke();
      }
      break;
    }
    case 'glasshouse': {
      ctx.fillStyle = 'rgba(168,218,220,0.55)';
      ctx.beginPath(); ctx.arc(x, y, 118, Math.PI, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = 'rgba(29,53,87,0.8)'; ctx.lineWidth = 3;
      for (const r of [118, 84, 50]) { ctx.beginPath(); ctx.arc(x, y, r, Math.PI, 0); ctx.stroke(); }
      for (let i = 0; i <= 6; i++) {
        const a = Math.PI + (i / 6) * Math.PI;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 118, y + Math.sin(a) * 118); ctx.stroke();
      }
      ctx.fillStyle = '#2a9d8f';
      for (let i = 0; i < 7; i++) {
        ctx.beginPath(); ctx.arc(x - 78 + i * 26, y - 26 - (i % 3) * 20, 19, 0, 7); ctx.fill();
      }
      ctx.fillStyle = 'rgba(254,250,224,0.9)';
      ctx.beginPath(); ctx.ellipse(x - 30, y - 84 + Math.sin(t) * 4, 34, 13, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 38, y - 62 + Math.cos(t * 1.3) * 4, 26, 11, 0, 0, 7); ctx.fill();
      break;
    }
    case 'bells': case 'bell': {
      ctx.strokeStyle = '#5b3a29'; ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(x - 96, y); ctx.lineTo(x - 96, y - 206); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 96, y); ctx.lineTo(x + 96, y - 206); ctx.stroke();
      ctx.fillStyle = '#1d3557'; ctx.fillRect(x - 126, y - 240, 252, 36);
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(x - 126, y - 240, 252, 36);
      for (let i = 0; i < 5; i++) {
        const bx = x - 72 + i * 36, swing = Math.sin(t * 1.8 + i * 1.3) * 0.16;
        ctx.save(); ctx.translate(bx, y - 204); ctx.rotate(swing);
        ctx.fillStyle = '#ffd166';
        ctx.beginPath(); ctx.moveTo(-13, 34); ctx.quadraticCurveTo(-11, 2, 0, 0);
        ctx.quadraticCurveTo(11, 2, 13, 34); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
        ctx.fillStyle = '#bc6c25'; ctx.beginPath(); ctx.arc(0, 38, 5, 0, 7); ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'shrine': {
      tower(ctx, x, y, 118, 132, '#fefae0', '#e63946');
      ctx.fillStyle = '#e63946'; ctx.fillRect(x - 74, y - 196, 148, 26);
      ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.strokeRect(x - 74, y - 196, 148, 26);
      ctx.fillRect(x - 62, y - 196, 20, 66); ctx.fillRect(x + 42, y - 196, 20, 66);
      ctx.strokeRect(x - 62, y - 196, 20, 66); ctx.strokeRect(x + 42, y - 196, 20, 66);
      ctx.strokeStyle = 'rgba(254,250,224,0.8)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x, y - 210);
      ctx.bezierCurveTo(x - 26, y - 258, x + 26, y - 292, x + Math.sin(t * 2) * 14, y - 340);
      ctx.stroke();
      break;
    }
    default: { // hall, customs, gallery, guild, post — grand signed buildings
      const labels = { hall: 'NIGHT MARKET', customs: 'CUSTOMS', gallery: 'WEAVERS',
        guild: 'KITEWRIGHTS', post: 'POST OFFICE' };
      const walls = { hall: '#f4a261', customs: '#a8dadc', gallery: '#fefae0', guild: '#e9c46a', post: '#f1fa8c' };
      tower(ctx, x, y, 196, 176, walls[lm.kind] || '#fefae0', '#e63946');
      ctx.fillStyle = '#1d3557'; ctx.fillRect(x - 92, y - 150, 184, 34);
      ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.strokeRect(x - 92, y - 150, 184, 34);
      ctx.fillStyle = '#fefae0'; ctx.font = '800 20px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(labels[lm.kind] || 'HALL', x, y - 132);
      // Wing emblem over the door for the guild and post office.
      if (lm.kind === 'guild' || lm.kind === 'post') {
        ctx.fillStyle = '#e63946';
        ctx.beginPath(); ctx.moveTo(x - 58, y - 196); ctx.quadraticCurveTo(x, y - 228, x + 58, y - 196);
        ctx.quadraticCurveTo(x, y - 210, x - 58, y - 196); ctx.fill();
        ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
      }
    }
  }
}
