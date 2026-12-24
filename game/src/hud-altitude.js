// hud-altitude.js — the dense courier HUD: title plate, beacon count,
// wind meter, altitude ribbon with the five tiers, minimap strip, the
// full cliff map overlay (M) and the delivery quest panel (Q).

import { TIERS, WORLD, INK, tierOfY } from './terraces.js';
import { BEACONS } from './beacons.js';
import { LANDMARKS, landmarkY } from './landmarks.js';
import { THERMALS } from './glider-physics.js';

const SERIF = 'Fraunces, Georgia, "Times New Roman", serif';
const SANS = '"Space Grotesk", system-ui, sans-serif';

function plate(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill || 'rgba(20,33,61,0.88)';
  ctx.strokeStyle = '#f4a261'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}

export function drawHud(ctx, state, view) {
  drawTitlePlate(ctx, state);
  drawQuestCard(ctx, state);
  drawWindMeter(ctx, state, view);
  drawAltitudeRibbon(ctx, state, view);
  drawMinimapStrip(ctx, state, view);
  drawControlsStrip(ctx, view);
  if (state.toast && state.toast.until > state.t) drawToast(ctx, state, view);
  if (state.prompt) drawPrompt(ctx, state, view);
  if (state.showQuests) drawQuestPanel(ctx, state, view);
  if (state.showMap) drawMapOverlay(ctx, state, view);
}

function drawTitlePlate(ctx, state) {
  plate(ctx, 16, 14, 356, 78);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fefae0'; ctx.font = `700 27px ${SERIF}`;
  ctx.fillText('Terracefall Courier', 32, 40);
  ctx.fillStyle = '#a8dadc'; ctx.font = `600 13.5px ${SANS}`;
  const tier = TIERS[tierOfY(state.player.y)];
  ctx.fillText(`${tier.name} · altitude ${Math.max(0, Math.round((2860 - state.player.y) / 4))} m`, 32, 68);
  // Beacon flame count, top centre.
  plate(ctx, 508, 14, 264, 52);
  ctx.fillStyle = '#ffd166'; ctx.font = `800 24px ${SANS}`; ctx.textAlign = 'center';
  ctx.fillText(`🔥 ${state.lit.size} / 30 beacons`, 640, 41);
}

function drawQuestCard(ctx, state) {
  const task = state.tasks[state.taskIndex];
  plate(ctx, 16, 104, 330, 104, 'rgba(254,250,224,0.94)');
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e63946'; ctx.font = `800 13px ${SANS}`;
  ctx.fillText('✉  CURRENT DELIVERY', 32, 124);
  ctx.fillStyle = INK; ctx.font = `700 19px ${SERIF}`;
  ctx.fillText(task ? task.title : 'All parcels delivered!', 32, 150);
  ctx.font = `600 12.5px ${SANS}`; ctx.fillStyle = '#457b9d';
  ctx.fillText(task ? task.detail : 'The city glows. Free flight, courier.', 32, 176);
  ctx.fillStyle = '#bc6c25'; ctx.font = `800 13px ${SANS}`;
  ctx.fillText(`★ stamps ${state.stamps}   ·   landmarks ${state.discovered.size} / 16   ·   Q tasks`, 32, 196);
}

function drawWindMeter(ctx, state, view) {
  const x = view.w - 292, y = 14;
  plate(ctx, x, y, 276, 78);
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#a8dadc'; ctx.font = `800 13px ${SANS}`;
  ctx.fillText('WIND', x + 18, y + 22);
  const dir = state.wind >= 0 ? 'east →' : '← west';
  ctx.fillStyle = '#fefae0'; ctx.font = `700 19px ${SERIF}`;
  ctx.fillText(`${dir}  ${Math.abs(Math.round(state.wind * 38))} km/h`, x + 74, y + 22);
  // Gust bar.
  ctx.fillStyle = 'rgba(254,250,224,0.22)';
  ctx.beginPath(); ctx.roundRect(x + 18, y + 42, 240, 12, 6); ctx.fill();
  const mid = x + 138;
  ctx.fillStyle = state.routeBoost ? '#ffd166' : '#a8dadc';
  const bw = state.wind * 118;
  ctx.beginPath(); ctx.roundRect(Math.min(mid, mid + bw), y + 42, Math.abs(bw), 12, 6); ctx.fill();
  ctx.fillStyle = '#fefae0'; ctx.fillRect(mid - 1.5, y + 39, 3, 18);
  ctx.font = `600 11.5px ${SANS}`; ctx.fillStyle = '#f4a261';
  ctx.fillText(state.routeBoost ? 'ON A WIND ROUTE — BOOST!' : 'ride lit routes + thermals to climb', x + 18, y + 68);
}

// Vertical ribbon on the right edge: five tiers, courier marker, beacons.
function drawAltitudeRibbon(ctx, state, view) {
  const x = view.w - 52, y0 = 118, y1 = view.h - 96;
  plate(ctx, x - 8, y0 - 26, 48, y1 - y0 + 52);
  ctx.fillStyle = '#a8dadc'; ctx.font = `800 11px ${SANS}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('ALT', x + 16, y0 - 13);
  const toRibbon = (wy) => y0 + ((wy - 430) / (2920 - 430)) * (y1 - y0);
  TIERS.forEach((tier, i) => {
    const y = toRibbon(tier.y);
    ctx.fillStyle = tier.accent; ctx.fillRect(x, y - 3, 32, 6);
    ctx.fillStyle = '#fefae0'; ctx.font = `800 12px ${SANS}`;
    ctx.fillText(String(i + 1), x + 16, y - 13);
  });
  for (const b of BEACONS) {
    ctx.fillStyle = state.lit.has(b.id) ? '#ffd166' : 'rgba(254,250,224,0.4)';
    ctx.beginPath(); ctx.arc(x + 6 + (b.id % 6) * 4.4, toRibbon(b.y) + 9, 2.4, 0, 7); ctx.fill();
  }
  const py = toRibbon(state.player.y);
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.moveTo(x - 4, py); ctx.lineTo(x + 14, py - 9); ctx.lineTo(x + 14, py + 9);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fefae0'; ctx.lineWidth = 2; ctx.stroke();
}

// Bottom minimap strip: the whole cliff-city in profile.
function drawMinimapStrip(ctx, state, view) {
  const w = 560, h = 74, x = (view.w - w) / 2, y = view.h - h - 44;
  plate(ctx, x, y, w, h, 'rgba(20,33,61,0.9)');
  const mx = (wx) => x + 14 + (wx / WORLD.width) * (w - 28);
  const my = (wy) => y + 8 + ((wy - 430) / (2920 - 430)) * (h - 18);
  TIERS.forEach((tier, i) => {
    ctx.fillStyle = i % 2 ? 'rgba(168,218,220,0.16)' : 'rgba(244,162,97,0.16)';
    ctx.fillRect(mx(40), my(tier.y) - 6, mx(WORLD.width - 40) - mx(40), 9);
    ctx.strokeStyle = tier.accent; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(mx(40), my(tier.y) + 3); ctx.lineTo(mx(WORLD.width - 40), my(tier.y) + 3); ctx.stroke();
    ctx.fillStyle = '#fefae0'; ctx.font = `800 9.5px ${SANS}`; ctx.textAlign = 'left';
    ctx.fillText(String(i + 1), mx(40) + 2, my(tier.y) - 1);
  });
  for (const lm of LANDMARKS) {
    ctx.fillStyle = state.discovered.has(lm.name) ? '#ffd166' : '#a8dadc';
    ctx.fillRect(mx(lm.x) - 2.4, my(landmarkY(lm)) - 7, 4.8, 7);
  }
  for (const b of BEACONS) {
    ctx.fillStyle = state.lit.has(b.id) ? '#ffd166' : 'rgba(254,250,224,0.45)';
    ctx.beginPath(); ctx.arc(mx(b.x), my(b.y) - 4, state.lit.has(b.id) ? 3 : 2, 0, 7); ctx.fill();
  }
  const task = state.tasks[state.taskIndex];
  if (task) {
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(mx(task.x), my(task.y) - 6, 7 + Math.sin(state.t * 5) * 1.6, 0, 7); ctx.stroke();
  }
  ctx.fillStyle = '#e63946';
  ctx.beginPath(); ctx.arc(mx(state.player.x), my(state.player.y) - 4, 5.4, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fefae0'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#a8dadc'; ctx.font = `800 10.5px ${SANS}`; ctx.textAlign = 'left';
  ctx.fillText('CLIFF-CITY · M MAP', x + 14, y + h - 8);
}

function drawControlsStrip(ctx, view) {
  plate(ctx, 16, view.h - 40, 700, 28, 'rgba(20,33,61,0.82)');
  ctx.fillStyle = '#fefae0'; ctx.font = `600 13px ${SANS}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('A/D walk · SPACE jump · hold F / SHIFT glide · W dive · S flare · E light / ride / deliver · M map · Q tasks · click: set route pin', 30, view.h - 25);
}

function drawToast(ctx, state, view) {
  ctx.font = `700 21px ${SERIF}`;
  const w = ctx.measureText(state.toast.text).width + 52;
  plate(ctx, (view.w - w) / 2, 82, w, 44, 'rgba(230,57,70,0.94)');
  ctx.fillStyle = '#fefae0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(state.toast.text, view.w / 2, 105);
}

function drawPrompt(ctx, state, view) {
  ctx.font = `800 17px ${SANS}`;
  const w = ctx.measureText(state.prompt).width + 44;
  plate(ctx, (view.w - w) / 2, view.h - 158, w, 40, 'rgba(254,250,224,0.96)');
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(state.prompt, view.w / 2, view.h - 137);
}

// Full map: tier bands, all 16 landmarks named, beacons, thermals, routes.
export function drawMapOverlay(ctx, state, view) {
  ctx.fillStyle = 'rgba(15,30,56,0.72)'; ctx.fillRect(0, 0, view.w, view.h);
  const x = 86, y = 58, w = view.w - 172, h = view.h - 116;
  plate(ctx, x, y, w, h, '#fefae0');
  ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = INK; ctx.font = `700 30px ${SERIF}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('Map of Terracefall — the cliff-city in profile', x + 28, y + 36);
  ctx.font = `600 14px ${SANS}`; ctx.fillStyle = '#457b9d';
  ctx.fillText('Light 30 beacons to open wind routes · deliver parcels tier by tier · thermals carry your glider up', x + 28, y + 64);

  const mx = (wx) => x + 150 + (wx / WORLD.width) * (w - 196);
  const my = (wy) => y + 92 + ((wy - 430) / (2920 - 430)) * (h - 148);
  // Tier bands with names on the left.
  TIERS.forEach((tier, i) => {
    ctx.fillStyle = i % 2 ? 'rgba(168,218,220,0.35)' : 'rgba(244,162,97,0.30)';
    ctx.fillRect(mx(0), my(tier.y) - 17, mx(WORLD.width) - mx(0), 34);
    ctx.strokeStyle = tier.accent; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(mx(0), my(tier.y) + 14); ctx.lineTo(mx(WORLD.width), my(tier.y) + 14); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = `800 14.5px ${SANS}`; ctx.textAlign = 'right';
    ctx.fillText(`${i + 1}. ${tier.name}`, mx(0) - 12, my(tier.y) - 2);
    ctx.font = `600 11.5px ${SANS}`; ctx.fillStyle = '#457b9d';
    ctx.fillText(`${Math.round((2860 - tier.y) / 4)} m`, mx(0) - 12, my(tier.y) + 14);
  });
  // Thermals as rising columns.
  for (const th of THERMALS) {
    ctx.fillStyle = 'rgba(244,162,97,0.4)';
    ctx.fillRect(mx(th.x) - 7, my(th.top), 14, my(th.bottom) - my(th.top));
    ctx.fillStyle = '#bc6c25'; ctx.font = `800 12px ${SANS}`; ctx.textAlign = 'center';
    ctx.fillText('↑', mx(th.x), my(th.top) + 12);
  }
  // Lit wind routes.
  ctx.strokeStyle = '#e76f51'; ctx.lineWidth = 2.6; ctx.setLineDash([7, 6]);
  ctx.beginPath();
  state.litOrder.forEach((id, i) => {
    const b = BEACONS[id];
    if (i === 0) ctx.moveTo(mx(b.x), my(b.y) - 10);
    else ctx.lineTo(mx(b.x), my(b.y) - 10);
  });
  ctx.stroke(); ctx.setLineDash([]);
  // Beacons.
  for (const b of BEACONS) {
    ctx.fillStyle = state.lit.has(b.id) ? '#e76f51' : '#ffffff';
    ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(mx(b.x), my(b.y) - 10, 5, 0, 7); ctx.fill(); ctx.stroke();
  }
  // Landmarks, named, labels alternating above/below to stay readable.
  ctx.font = `700 11.5px ${SANS}`;
  LANDMARKS.forEach((lm, i) => {
    const lx = mx(lm.x), ly = my(landmarkY(lm));
    ctx.fillStyle = state.discovered.has(lm.name) ? '#e63946' : '#1d3557';
    ctx.beginPath(); ctx.moveTo(lx, ly - 20); ctx.lineTo(lx + 7, ly - 7); ctx.lineTo(lx - 7, ly - 7);
    ctx.closePath(); ctx.fill();
    const above = i % 2 === 0;
    ctx.fillStyle = INK; ctx.textAlign = 'center';
    ctx.fillText(lm.name, lx, above ? ly - 28 : ly + 30);
  });
  // Route pin and the courier.
  if (state.pin) {
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(mx(state.pin.x), my(state.pin.y), 10, 0, 7); ctx.stroke();
    ctx.fillStyle = '#e63946'; ctx.font = `800 12px ${SANS}`; ctx.textAlign = 'center';
    ctx.fillText('PIN', mx(state.pin.x) + 42, my(state.pin.y) - 4);
  }
  const px = mx(state.player.x), py = my(state.player.y);
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(px, py - 8, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fefae0'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = INK; ctx.font = `800 13px ${SANS}`; ctx.textAlign = 'center';
  ctx.fillText('YOU', px, py - 26);
  // Legend.
  ctx.textAlign = 'left'; ctx.font = `600 13.5px ${SANS}`; ctx.fillStyle = INK;
  ctx.fillText('● lit beacon   ○ dark beacon   ▲ landmark   ↑ thermal   - - wind route        M / TAB close map', x + 28, y + h - 26);
}

// Delivery list with stamps, opened with Q.
export function drawQuestPanel(ctx, state, view) {
  const w = 520, h = 92 + state.tasks.length * 62;
  const x = view.w - w - 84, y = 118;
  plate(ctx, x, y, w, h, 'rgba(254,250,224,0.97)');
  ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = INK; ctx.font = `700 25px ${SERIF}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('Courier’s delivery book', x + 26, y + 34);
  ctx.font = `600 13.5px ${SANS}`; ctx.fillStyle = '#457b9d';
  ctx.fillText(`Beacons lit ${state.lit.size}/30 · landmarks found ${state.discovered.size}/16 · stamps ${state.stamps}`, x + 26, y + 62);
  state.tasks.forEach((task, i) => {
    const ty = y + 100 + i * 62;
    const done = i < state.taskIndex, current = i === state.taskIndex;
    ctx.fillStyle = current ? 'rgba(230,57,70,0.14)' : 'rgba(29,53,87,0.06)';
    ctx.beginPath(); ctx.roundRect(x + 18, ty - 24, w - 36, 52, 9); ctx.fill();
    ctx.fillStyle = done ? '#2a9d8f' : current ? '#e63946' : '#6c757d';
    ctx.font = `800 19px ${SANS}`;
    ctx.fillText(done ? '✓' : current ? '➤' : '·', x + 34, ty + 2);
    ctx.fillStyle = INK; ctx.font = `700 17.5px ${SERIF}`;
    ctx.fillText(task.title, x + 64, ty - 8);
    ctx.font = `600 13px ${SANS}`; ctx.fillStyle = '#457b9d';
    ctx.fillText(task.detail, x + 64, ty + 14);
    if (done) {
      ctx.save(); ctx.translate(x + w - 74, ty); ctx.rotate(-0.18);
      ctx.strokeStyle = '#e63946'; ctx.lineWidth = 2.6;
      ctx.strokeRect(-42, -15, 84, 30);
      ctx.fillStyle = '#e63946'; ctx.font = `800 13px ${SANS}`; ctx.textAlign = 'center';
      ctx.fillText('DELIVERED', 0, 1); ctx.restore(); ctx.textAlign = 'left';
    }
  });
}
