// terraces.js — the vertical cliff-city: five named tiers, their platforms,
// stacked houses, crowds, lantern strings and the dusk backdrop behind them.

export const WORLD = { width: 5200, height: 3050 };
export const INK = '#14213d';
export const PALETTE = {
  indigo: '#1d3557', crimson: '#e63946', sand: '#f4a261',
  cyan: '#a8dadc', paper: '#fefae0', deep: '#0f1e38',
};

// Five tiers, lowest first. y is the walking surface of the main terrace.
export const TIERS = [
  { name: 'Lantern Docks',      y: 2640, hue: '#274b73', accent: '#f4a261' },
  { name: 'Market Steps',       y: 2160, hue: '#2c5f7c', accent: '#e63946' },
  { name: 'Kitewright Row',     y: 1680, hue: '#35617e', accent: '#a8dadc' },
  { name: 'Shrine Gardens',     y: 1200, hue: '#3d6a80', accent: '#f4a261' },
  { name: 'Crown Observatory',  y: 720,  hue: '#466f83', accent: '#e63946' },
];

// Terrace segments per tier: [x, width, dy]. Gaps between segments are
// crossed by plank bridges (kind 'bridge') or by gliding.
const SEGMENTS = [
  [[40, 980, 0], [1120, 900, -46], [2120, 940, 18], [3160, 880, -30], [4140, 1020, 0]],
  [[40, 860, -20], [1000, 980, 30], [2080, 820, -52], [3000, 1020, 12], [4120, 1040, -34]],
  [[40, 1020, 26], [1160, 840, -38], [2100, 980, 8], [3180, 860, -44], [4140, 1020, 20]],
  [[40, 900, -30], [1040, 920, 22], [2060, 880, -40], [3040, 1000, 16], [4140, 1020, -18]],
  [[40, 1080, 14], [1220, 900, -26], [2220, 940, 30], [3260, 840, -36], [4200, 960, 8]],
];

export const PLATFORMS = [];
SEGMENTS.forEach((segs, tier) => {
  segs.forEach(([x, w, dy], i) => {
    PLATFORMS.push({ x, y: TIERS[tier].y + dy, w, tier, kind: 'terrace' });
    const next = segs[i + 1];
    if (next) {
      const gapX = x + w, gapW = next[0] - gapX;
      if (gapW > 30 && gapW < 260) {
        PLATFORMS.push({
          x: gapX - 6, y: Math.min(TIERS[tier].y + dy, TIERS[tier].y + next[2]) + 26,
          w: gapW + 12, tier, kind: 'bridge',
        });
      }
    }
  });
});

export function platformAt(x, y) {
  let best = null;
  for (const p of PLATFORMS) {
    if (x >= p.x && x <= p.x + p.w && Math.abs(p.y - y) < 4) best = p;
  }
  return best;
}

export function tierOfY(y) {
  let best = 0, dist = 1e9;
  TIERS.forEach((t, i) => { const d = Math.abs(t.y - y); if (d < dist) { dist = d; best = i; } });
  return best;
}

// Deterministic seeded random so the city is the same every visit.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const SIGNS = ['TEA HOUSE', 'MAPS', 'KITES', 'BREAD', 'POST', 'INN', 'NOODLES',
  'GLIDER REPAIR', 'LANTERNS', 'SPICES', 'BOOKS', 'FERRY', 'WIND CHARTS',
  'HOT SOUP', 'ROPE + SAIL', 'BEACON OIL', 'ORANGES', 'CLOCKS', 'INK', 'HONEY'];
const WALLS = ['#fefae0', '#f4a261', '#a8dadc', '#e9c46a', '#f1fa8c', '#e63946', '#457b9d', '#fefae0'];
const ROOFS = ['#e63946', '#1d3557', '#bc4749', '#2a9d8f', '#f4a261'];

// Houses stacked along every terrace: a tall back row and a front row.
export const HOUSES = [];
{
  const rng = makeRng(20261224);
  for (const p of PLATFORMS) {
    if (p.kind !== 'terrace') continue;
    for (const row of [0, 1]) {
      let x = p.x + 14 + rng() * 30;
      const baseY = p.y - row * 86;
      while (x < p.x + p.w - 70) {
        const w = 68 + rng() * 64, h = (row ? 74 : 104) + rng() * 92;
        HOUSES.push({
          x, y: baseY, w, h, row, tier: p.tier,
          wall: WALLS[(rng() * WALLS.length) | 0],
          roof: ROOFS[(rng() * ROOFS.length) | 0],
          sign: rng() < 0.34 ? SIGNS[(rng() * SIGNS.length) | 0] : null,
          seed: rng() * 1000,
        });
        x += w + 4 + rng() * 16;
      }
    }
  }
}

// Townsfolk who stroll each terrace, plus cats on the ledges.
export const CROWD = [];
{
  const rng = makeRng(777);
  for (const p of PLATFORMS) {
    if (p.kind !== 'terrace') continue;
    const n = 5 + ((rng() * 5) | 0);
    for (let i = 0; i < n; i++) {
      CROWD.push({
        x: p.x + 40 + rng() * (p.w - 80), y: p.y, min: p.x + 30, max: p.x + p.w - 30,
        speed: (8 + rng() * 16) * (rng() < 0.5 ? -1 : 1),
        coat: WALLS[(rng() * WALLS.length) | 0], phase: rng() * 9, cat: rng() < 0.14,
      });
    }
  }
}

export function updateCrowd(dt) {
  for (const c of CROWD) {
    if (c.cat) continue;
    c.x += c.speed * dt;
    if (c.x < c.min || c.x > c.max) c.speed *= -1;
  }
}

// ---------------------------------------------------------------- backdrop
export function drawBackdrop(ctx, cam, view, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, view.h);
  sky.addColorStop(0, '#1d3557'); sky.addColorStop(0.42, '#457b9d');
  sky.addColorStop(0.68, '#f4a261'); sky.addColorStop(1, '#e76f51');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, view.w, view.h);

  // Stars fading into the dusk, a low sun and a pale moon.
  const rng = makeRng(42);
  ctx.fillStyle = 'rgba(254,250,224,0.85)';
  for (let i = 0; i < 130; i++) {
    const sx = rng() * view.w, sy = rng() * view.h * 0.4;
    ctx.globalAlpha = 0.25 + rng() * 0.7; ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  const sunX = view.w * 0.78 - cam.x * 0.03, sunY = view.h * 0.19 - cam.y * 0.02;
  ctx.fillStyle = '#f4a261'; ctx.beginPath(); ctx.arc(sunX, sunY, 92, 0, 7); ctx.fill();
  ctx.fillStyle = '#fefae0'; ctx.beginPath(); ctx.arc(sunX, sunY, 74, 0, 7); ctx.fill();
  ctx.fillStyle = '#a8dadc'; ctx.beginPath();
  ctx.arc(view.w * 0.12 - cam.x * 0.02, 84 - cam.y * 0.01, 30, 0, 7); ctx.fill();
  ctx.fillStyle = '#457b9d'; ctx.beginPath();
  ctx.arc(view.w * 0.12 - cam.x * 0.02 + 14, 76 - cam.y * 0.01, 26, 0, 7); ctx.fill();

  // Layered parallax ridges with a far cliff-city silhouette.
  ridgeLayer(ctx, cam, view, 0.12, 0.52, '#2a4a73', 150, 7);
  farCity(ctx, cam, view, t);
  ridgeLayer(ctx, cam, view, 0.26, 0.66, '#1d3557', 190, 13);
  drawClouds(ctx, cam, view, t);
  drawBirds(ctx, cam, view, t);
}

function ridgeLayer(ctx, cam, view, par, base, color, amp, seed) {
  const rng = makeRng(seed);
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-40, view.h);
  for (let x = -40; x <= view.w + 40; x += 90) {
    const wx = x + cam.x * par;
    const y = view.h * base - Math.abs(Math.sin(wx * 0.0016 + seed)) * amp
      - Math.sin(wx * 0.006 + seed * 2) * 26 - cam.y * par * 0.35;
    ctx.lineTo(x, y);
    if (rng() < 0.5) { ctx.lineTo(x + 26, y - 34 - rng() * 30); ctx.lineTo(x + 52, y); }
  }
  ctx.lineTo(view.w + 40, view.h); ctx.closePath(); ctx.fill();
}

function farCity(ctx, cam, view, t) {
  const rng = makeRng(99);
  ctx.fillStyle = 'rgba(20,33,61,0.72)';
  for (let i = 0; i < 46; i++) {
    const wx = i * 150 + rng() * 60;
    const x = wx - cam.x * 0.18 % 6900 - 200;
    if (x < -160 || x > view.w + 160) continue;
    const tierY = view.h * (0.40 + (i % 4) * 0.11) - cam.y * 0.06;
    const w = 54 + rng() * 60, h = 60 + rng() * 110;
    ctx.fillRect(x, tierY - h, w, h);
    ctx.beginPath(); ctx.moveTo(x - 6, tierY - h); ctx.lineTo(x + w / 2, tierY - h - 26);
    ctx.lineTo(x + w + 6, tierY - h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(244,162,97,0.9)';
    for (let k = 0; k < 5; k++) if (rng() < 0.8) ctx.fillRect(x + 8 + rng() * (w - 16), tierY - h + 12 + rng() * (h - 24), 5, 7);
    ctx.fillStyle = 'rgba(20,33,61,0.72)';
  }
}

function drawClouds(ctx, cam, view, t) {
  const rng = makeRng(5);
  for (let i = 0; i < 16; i++) {
    const drift = (t * (4 + i)) % (view.w + 500);
    const x = ((rng() * (view.w + 500) + drift - cam.x * 0.15) % (view.w + 500)) - 250;
    const y = 40 + rng() * view.h * 0.42 - cam.y * 0.05;
    const s = 0.6 + rng() * 1.1;
    ctx.fillStyle = i % 3 ? 'rgba(254,250,224,0.75)' : 'rgba(244,162,97,0.65)';
    ctx.beginPath();
    ctx.ellipse(x, y, 86 * s, 22 * s, 0, 0, 7);
    ctx.ellipse(x + 52 * s, y + 8 * s, 62 * s, 18 * s, 0, 0, 7);
    ctx.ellipse(x - 58 * s, y + 10 * s, 54 * s, 16 * s, 0, 0, 7);
    ctx.fill();
  }
}

function drawBirds(ctx, cam, view, t) {
  ctx.strokeStyle = 'rgba(20,33,61,0.85)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const x = ((i * 263 + t * (26 + i * 3) - cam.x * 0.3) % (view.w + 240)) - 120;
    const y = 70 + (i * 53) % 260 + Math.sin(t * 2 + i) * 7 - cam.y * 0.04;
    const flap = Math.sin(t * 9 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(x - 13, y + flap); ctx.quadraticCurveTo(x - 4, y - 5, x, y);
    ctx.quadraticCurveTo(x + 4, y - 5, x + 13, y + flap); ctx.stroke();
  }
}

// ------------------------------------------------------------- cliff + city
export function drawCliffWall(ctx, cam, view, t) {
  // The great stepped cliff the city clings to, strata and carved windows.
  const grad = ctx.createLinearGradient(0, 420, 0, WORLD.height);
  grad.addColorStop(0, '#5b4a68'); grad.addColorStop(0.45, '#43354f'); grad.addColorStop(1, '#241b33');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-200, WORLD.height);
  ctx.lineTo(-200, 900); ctx.lineTo(300, 620); ctx.lineTo(1500, 520);
  ctx.lineTo(3000, 560); ctx.lineTo(4400, 500); ctx.lineTo(5400, 760);
  ctx.lineTo(5400, WORLD.height); ctx.closePath(); ctx.fill();

  ctx.strokeStyle = 'rgba(254,250,224,0.13)'; ctx.lineWidth = 5;
  for (let y = 640; y < WORLD.height; y += 118) {
    ctx.beginPath();
    for (let x = -100; x <= WORLD.width + 100; x += 160) {
      ctx.lineTo(x, y + Math.sin(x * 0.004 + y) * 14);
    }
    ctx.stroke();
  }
  // Carved cave windows glowing between the tiers.
  const rng = makeRng(314);
  for (let i = 0; i < 340; i++) {
    const x = rng() * WORLD.width, y = 600 + rng() * 2350;
    if (x < cam.x - 80 || x > cam.x + view.w / cam.zoom + 80) continue;
    if (y < cam.y - 80 || y > cam.y + view.h / cam.zoom + 80) continue;
    ctx.fillStyle = rng() < 0.72 ? 'rgba(244,162,97,0.85)' : 'rgba(168,218,220,0.7)';
    ctx.beginPath(); ctx.arc(x, y, 5 + rng() * 4, Math.PI, 0); ctx.fillRect(x - 5, y, 10, 9); ctx.fill();
  }
  drawWaterfalls(ctx, t);
  drawHangingGardens(ctx, t);
  drawCliffDwellings(ctx, cam, view, t);
  drawCliffStairs(ctx, t);
}

// Balcony dwellings carved into the cliff between tiers, so no band of
// rock is ever empty: arched doors, awnings, planters, hanging signs and
// diagonal strings of lanterns stitching one home to the next.
function drawCliffDwellings(ctx, cam, view, t) {
  const words = ['WIND', 'POST', 'TEA', 'KITES', 'INN', 'MAPS', 'SOUP', 'INK'];
  const vx0 = cam.x - 200, vx1 = cam.x + view.w / cam.zoom + 200;
  const vy0 = cam.y - 200, vy1 = cam.y + view.h / cam.zoom + 200;
  for (let tier = 1; tier < TIERS.length; tier++) {
    for (const rowDy of [215, 345]) {
      const baseY = TIERS[tier].y + rowDy;
      if (baseY < vy0 || baseY > vy1) continue;
      const rng = makeRng(tier * 1000 + rowDy);
      let prev = null;
      for (let x = 90 + rng() * 120; x < WORLD.width - 120; x += 215 + rng() * 110) {
        const w = 92 + rng() * 44, h = 78 + rng() * 30;
        const wall = WALLS[(rng() * WALLS.length) | 0];
        if (x + w > vx0 && x < vx1) {
          ctx.globalAlpha = 0.92;
          ctx.fillStyle = wall; ctx.fillRect(x, baseY - h, w, h);
          ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.strokeRect(x, baseY - h, w, h);
          ctx.fillStyle = ROOFS[(rng() * ROOFS.length) | 0];
          ctx.beginPath(); ctx.moveTo(x - 9, baseY - h + 3);
          ctx.quadraticCurveTo(x + w / 2, baseY - h - 26, x + w + 9, baseY - h + 3);
          ctx.lineTo(x + w - 3, baseY - h + 12); ctx.lineTo(x + 3, baseY - h + 12);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Arched lit doorway and a round window.
          ctx.fillStyle = '#ffd166';
          ctx.beginPath(); ctx.arc(x + w * 0.32, baseY - 40, 13, Math.PI, 0);
          ctx.fillRect(x + w * 0.32 - 13, baseY - 40, 26, 40); ctx.fill();
          ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
          ctx.beginPath(); ctx.arc(x + w * 0.32, baseY - 40, 13, Math.PI, 0);
          ctx.lineTo(x + w * 0.32 + 13, baseY); ctx.lineTo(x + w * 0.32 - 13, baseY);
          ctx.closePath(); ctx.stroke();
          ctx.fillStyle = rng() < 0.7 ? '#ffd166' : '#a8dadc';
          ctx.beginPath(); ctx.arc(x + w * 0.72, baseY - h + 34, 11, 0, 7); ctx.fill(); ctx.stroke();
          // Balcony slab, railing and planter boxes.
          ctx.fillStyle = '#3a2c47'; ctx.fillRect(x - 12, baseY, w + 24, 11);
          ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.strokeRect(x - 12, baseY, w + 24, 11);
          ctx.strokeStyle = 'rgba(254,250,224,0.75)'; ctx.lineWidth = 2;
          for (let bx = x - 6; bx < x + w + 8; bx += 15) {
            ctx.beginPath(); ctx.moveTo(bx, baseY); ctx.lineTo(bx, baseY - 17); ctx.stroke();
          }
          ctx.beginPath(); ctx.moveTo(x - 10, baseY - 17); ctx.lineTo(x + w + 10, baseY - 17); ctx.stroke();
          ctx.fillStyle = '#2a9d8f';
          for (let px = x + 6; px < x + w - 8; px += 26) {
            ctx.beginPath(); ctx.arc(px, baseY - 20, 8, 0, 7); ctx.fill();
          }
          ctx.fillStyle = '#e63946';
          for (let px = x + 12; px < x + w - 8; px += 26) {
            ctx.beginPath(); ctx.arc(px, baseY - 26, 3.6, 0, 7); ctx.fill();
          }
          if (rng() < 0.42) { // vertical hanging sign
            const word = words[(rng() * words.length) | 0];
            ctx.fillStyle = '#e63946'; ctx.fillRect(x + w - 4, baseY - h + 16, 24, 22 + word.length * 15);
            ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
            ctx.strokeRect(x + w - 4, baseY - h + 16, 24, 22 + word.length * 15);
            ctx.fillStyle = '#fefae0'; ctx.font = '800 13px "Space Grotesk", system-ui, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            [...word].forEach((ch, i) => ctx.fillText(ch, x + w + 8, baseY - h + 34 + i * 15));
          }
          ctx.globalAlpha = 1;
          // Lantern string to the previous dwelling.
          if (prev) {
            ctx.strokeStyle = 'rgba(20,33,61,0.85)'; ctx.lineWidth = 2.2;
            ctx.beginPath(); ctx.moveTo(prev.x + prev.w, prev.y - 58);
            ctx.quadraticCurveTo((prev.x + prev.w + x) / 2, prev.y - 22, x, baseY - 58);
            ctx.stroke();
            for (let i = 1; i < 6; i++) {
              const k = i / 6;
              const lx = prev.x + prev.w + (x - prev.x - prev.w) * k;
              const ly = baseY - 58 + Math.sin(k * Math.PI) * 26 + Math.sin(t * 2.4 + lx * 0.04) * 2;
              ctx.fillStyle = ['#e63946', '#f4a261', '#ffd166', '#a8dadc'][i % 4];
              ctx.beginPath(); ctx.ellipse(lx, ly, 6.5, 8.5, 0, 0, 7); ctx.fill();
              ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
            }
          }
        }
        prev = { x, w, y: baseY };
      }
    }
  }
}

// Zigzag staircases cut into the cliff face between neighbouring tiers.
function drawCliffStairs(ctx, t) {
  for (let tier = 0; tier < TIERS.length - 1; tier++) {
    for (const sx of [1120, 2620, 4120]) {
      const topY = TIERS[tier + 1].y + 30, botY = TIERS[tier].y - 6;
      const dir = (tier + sx) % 2 ? 1 : -1;
      ctx.strokeStyle = '#fefae0'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath();
      const steps = 16;
      for (let i = 0; i <= steps; i++) {
        const x = sx + dir * i * 17, y = botY - (i / steps) * (botY - topY);
        if (i === 0) ctx.moveTo(x, y);
        else { ctx.lineTo(x, y + (botY - topY) / steps); ctx.lineTo(x, y); }
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(230,57,70,0.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx, botY - 34);
      ctx.lineTo(sx + dir * steps * 17, topY - 34); ctx.stroke();
      for (let i = 0; i <= steps; i += 2) {
        const x = sx + dir * i * 17, y = botY - (i / steps) * (botY - topY);
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 34); ctx.stroke();
      }
    }
  }
}

function drawWaterfalls(ctx, t) {
  for (const [x, y, len] of [[760, 760, 1500], [2680, 700, 1750], [4520, 820, 1400], [1620, 1240, 1050]]) {
    const grad = ctx.createLinearGradient(x, y, x, y + len);
    grad.addColorStop(0, 'rgba(168,218,220,0.85)'); grad.addColorStop(1, 'rgba(168,218,220,0.12)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - 17, y);
    for (let yy = y; yy <= y + len; yy += 90) ctx.lineTo(x - 17 + Math.sin(yy * 0.02 + t) * 6, yy);
    for (let yy = y + len; yy >= y; yy -= 90) ctx.lineTo(x + 17 + Math.sin(yy * 0.02 + t + 2) * 6, yy);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(254,250,224,0.75)'; ctx.lineWidth = 2;
    for (let k = 0; k < 5; k++) {
      const fx = x - 12 + k * 6, off = ((t * 260 + k * 97) % len);
      ctx.beginPath(); ctx.moveTo(fx, y + off); ctx.lineTo(fx, y + off + 54); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(254,250,224,0.55)';
    ctx.beginPath(); ctx.ellipse(x, y + len + 8, 44, 13, 0, 0, 7); ctx.fill();
  }
}

function drawHangingGardens(ctx, t) {
  const rng = makeRng(2718);
  for (let i = 0; i < 90; i++) {
    const x = rng() * WORLD.width, y = 640 + rng() * 2200, len = 40 + rng() * 110;
    ctx.strokeStyle = 'rgba(42,157,143,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.sin(t + i) * 8, y + len / 2, x + Math.sin(t * 0.8 + i) * 12, y + len);
    ctx.stroke();
    ctx.fillStyle = i % 4 ? '#2a9d8f' : '#e63946';
    for (let k = 0; k < 4; k++) {
      ctx.beginPath(); ctx.arc(x + Math.sin(k + i) * 9, y + (len / 4) * k + 12, 5, 0, 7); ctx.fill();
    }
  }
}

// One terrace: rock ledge, houses, signs, lantern strings, banners, crowd.
export function drawTerraces(ctx, cam, view, t) {
  const vx0 = cam.x - 160, vx1 = cam.x + view.w / cam.zoom + 160;
  const vy0 = cam.y - 260, vy1 = cam.y + view.h / cam.zoom + 160;
  for (const p of PLATFORMS) {
    if (p.x + p.w < vx0 || p.x > vx1 || p.y < vy0 - 320 || p.y > vy1) continue;
    if (p.kind === 'bridge') drawBridge(ctx, p, t); else drawLedge(ctx, p);
  }
  for (const row of [1, 0]) {
    for (const h of HOUSES) {
      if (h.row !== row || h.x + h.w < vx0 || h.x > vx1 || h.y < vy0 - 60 || h.y - h.h > vy1) continue;
      drawHouse(ctx, h, t);
    }
  }
  for (const p of PLATFORMS) {
    if (p.kind !== 'terrace' || p.x + p.w < vx0 || p.x > vx1 || p.y < vy0 || p.y > vy1 + 200) continue;
    drawLanternString(ctx, p, t);
    drawTerraceProps(ctx, p, t);
  }
  drawCrowd(ctx, vx0, vx1, vy0, vy1, t);
}

function drawLedge(ctx, p) {
  const tier = TIERS[p.tier];
  ctx.fillStyle = '#3a2c47';
  ctx.beginPath();
  ctx.moveTo(p.x - 18, p.y); ctx.lineTo(p.x + p.w + 18, p.y);
  ctx.lineTo(p.x + p.w - 60, p.y + 118); ctx.lineTo(p.x + 70, p.y + 132);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = tier.hue; ctx.fillRect(p.x - 18, p.y - 13, p.w + 36, 15);
  ctx.fillStyle = tier.accent; ctx.fillRect(p.x - 18, p.y - 13, p.w + 36, 5);
  // Stone paving ticks and support corbels.
  ctx.strokeStyle = 'rgba(254,250,224,0.35)'; ctx.lineWidth = 2;
  for (let x = p.x + 24; x < p.x + p.w; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, p.y - 11); ctx.lineTo(x - 7, p.y + 1); ctx.stroke();
  }
  ctx.fillStyle = '#241b33';
  for (let x = p.x + 50; x < p.x + p.w - 30; x += 150) {
    ctx.beginPath(); ctx.moveTo(x, p.y + 4); ctx.lineTo(x + 34, p.y + 4);
    ctx.lineTo(x + 17, p.y + 66); ctx.closePath(); ctx.fill();
  }
  // Lanterns and vines hanging from the ledge lip.
  const cols = ['#e63946', '#f4a261', '#ffd166', '#a8dadc'];
  for (let x = p.x + 36, i = 0; x < p.x + p.w - 20; x += 92, i++) {
    ctx.strokeStyle = 'rgba(20,33,61,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, p.y + 6); ctx.lineTo(x, p.y + 30); ctx.stroke();
    ctx.fillStyle = cols[i % 4];
    ctx.beginPath(); ctx.ellipse(x, p.y + 40, 7, 9.5, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.strokeStyle = 'rgba(42,157,143,0.85)'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(x + 34, p.y + 4);
    ctx.quadraticCurveTo(x + 42, p.y + 44, x + 32, p.y + 78); ctx.stroke();
    ctx.fillStyle = '#2a9d8f';
    ctx.beginPath(); ctx.arc(x + 36, p.y + 52, 6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 31, p.y + 76, 5, 0, 7); ctx.fill();
  }
}

function drawBridge(ctx, p, t) {
  const sag = 16;
  ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 44);
  ctx.quadraticCurveTo(p.x + p.w / 2, p.y - 44 + sag, p.x + p.w, p.y - 44); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(p.x, p.y + 2);
  ctx.quadraticCurveTo(p.x + p.w / 2, p.y + 2 + sag, p.x + p.w, p.y + 2); ctx.stroke();
  for (let x = p.x + 8; x < p.x + p.w; x += 26) {
    const k = (x - p.x) / p.w, dip = sag * 4 * k * (1 - k);
    ctx.fillStyle = '#bc6c25'; ctx.fillRect(x, p.y - 4 + dip, 20, 8);
    ctx.strokeStyle = 'rgba(20,33,61,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 10, p.y - 44 + dip); ctx.lineTo(x + 10, p.y - 4 + dip); ctx.stroke();
  }
  // Prayer flags along the bridge.
  const cols = ['#e63946', '#f4a261', '#a8dadc', '#fefae0', '#2a9d8f'];
  for (let i = 0; i < 9; i++) {
    const k = (i + 0.5) / 9, x = p.x + p.w * k, y = p.y - 44 + sag * 4 * k * (1 - k);
    ctx.fillStyle = cols[i % 5];
    ctx.beginPath(); ctx.moveTo(x - 9, y); ctx.lineTo(x + 9, y);
    ctx.lineTo(x + Math.sin(t * 5 + i) * 4, y + 20); ctx.closePath(); ctx.fill();
  }
}

function drawHouse(ctx, h, t) {
  const top = h.y - h.h;
  ctx.globalAlpha = h.row ? 0.82 : 1;
  ctx.fillStyle = h.wall; ctx.fillRect(h.x, top, h.w, h.h);
  ctx.strokeStyle = INK; ctx.lineWidth = h.row ? 3 : 4;
  ctx.strokeRect(h.x, top, h.w, h.h);
  // Gouache shading stripe and tiled roof with upturned eaves.
  ctx.fillStyle = 'rgba(29,53,87,0.22)'; ctx.fillRect(h.x + h.w - 16, top, 16, h.h);
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(h.x - 12, top + 6); ctx.lineTo(h.x + h.w * 0.22, top - 20);
  ctx.lineTo(h.x + h.w * 0.78, top - 20); ctx.lineTo(h.x + h.w + 12, top + 6);
  ctx.lineTo(h.x + h.w - 4, top + 14); ctx.lineTo(h.x + 4, top + 14); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.stroke();
  // Lit windows with shutters.
  const rng = makeRng((h.seed * 997) | 0);
  const cols = Math.max(1, (h.w / 34) | 0), rows = Math.max(1, ((h.h - 44) / 42) | 0);
  for (let cx = 0; cx < cols; cx++) for (let cy = 0; cy < rows; cy++) {
    const wx = h.x + 12 + cx * 34, wy = top + 26 + cy * 42;
    ctx.fillStyle = rng() < 0.78 ? '#ffd166' : '#457b9d';
    ctx.fillRect(wx, wy, 17, 23);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(wx, wy, 17, 23);
    ctx.beginPath(); ctx.moveTo(wx + 8.5, wy); ctx.lineTo(wx + 8.5, wy + 23); ctx.stroke();
    if (rng() < 0.4) { ctx.fillStyle = '#2a9d8f'; ctx.fillRect(wx - 6, wy, 5, 23); ctx.fillRect(wx + 18, wy, 5, 23); }
  }
  if (!h.row) {
    // Door, awning and a hanging shop sign.
    ctx.fillStyle = '#5b3a29'; ctx.fillRect(h.x + h.w / 2 - 13, h.y - 46, 26, 46);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.strokeRect(h.x + h.w / 2 - 13, h.y - 46, 26, 46);
    ctx.fillStyle = h.roof;
    ctx.beginPath(); ctx.moveTo(h.x + 6, h.y - 52); ctx.lineTo(h.x + h.w - 6, h.y - 52);
    ctx.lineTo(h.x + h.w - 14, h.y - 38); ctx.lineTo(h.x + 14, h.y - 38); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (h.sign) {
      ctx.fillStyle = '#fefae0';
      const sw = Math.min(h.w - 8, 16 + h.sign.length * 7.4);
      ctx.fillRect(h.x + h.w / 2 - sw / 2, top + 16, sw, 21);
      ctx.strokeRect(h.x + h.w / 2 - sw / 2, top + 16, sw, 21);
      ctx.fillStyle = INK; ctx.font = '700 11px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(h.sign, h.x + h.w / 2, top + 27);
    }
    // Chimney smoke curls.
    if (h.seed % 3 < 1) {
      ctx.strokeStyle = 'rgba(254,250,224,0.55)'; ctx.lineWidth = 3;
      ctx.beginPath();
      const sx = h.x + h.w - 18;
      ctx.moveTo(sx, top - 16);
      ctx.quadraticCurveTo(sx + 12 + Math.sin(t + h.seed) * 5, top - 40, sx + 4, top - 62);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}

function drawLanternString(ctx, p, t) {
  const cols = ['#e63946', '#f4a261', '#ffd166', '#a8dadc'];
  const y0 = p.y - 168;
  for (let x0 = p.x + 30; x0 < p.x + p.w - 180; x0 += 230) {
    ctx.strokeStyle = 'rgba(20,33,61,0.85)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x0 + 105, y0 + 46, x0 + 210, y0); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const k = (i + 0.5) / 7;
      const x = x0 + 210 * k, y = y0 + 92 * k * (1 - k) + 10;
      const sway = Math.sin(t * 2.2 + x * 0.05) * 3;
      ctx.fillStyle = cols[(i + ((x0 / 230) | 0)) % 4];
      ctx.beginPath(); ctx.ellipse(x + sway, y, 7, 9.5, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = 'rgba(255,209,102,0.20)';
      ctx.beginPath(); ctx.arc(x + sway, y, 13, 0, 7); ctx.fill();
    }
  }
}

function drawTerraceProps(ctx, p, t) {
  const rng = makeRng((p.x * 7 + p.tier * 131) | 0);
  for (let x = p.x + 60; x < p.x + p.w - 40; x += 120 + rng() * 130) {
    const kind = (rng() * 5) | 0;
    if (kind === 0) { // market stall with striped canopy and crates
      ctx.fillStyle = '#bc6c25'; ctx.fillRect(x - 34, p.y - 30, 68, 30);
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(x - 34, p.y - 30, 68, 30);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 ? '#fefae0' : '#e63946';
        ctx.beginPath(); ctx.moveTo(x - 44 + i * 15, p.y - 62); ctx.lineTo(x - 29 + i * 15, p.y - 62);
        ctx.lineTo(x - 24 + i * 15, p.y - 42); ctx.lineTo(x - 39 + i * 15, p.y - 42); ctx.closePath(); ctx.fill();
      }
      const goods = ['#f4a261', '#e63946', '#2a9d8f', '#ffd166'];
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = goods[i % 4];
        ctx.beginPath(); ctx.arc(x - 26 + (i % 5) * 13, p.y - 36 - ((i / 5) | 0) * 9, 6, 0, 7); ctx.fill();
      }
    } else if (kind === 1) { // potted tree
      ctx.fillStyle = '#bc4749'; ctx.fillRect(x - 13, p.y - 22, 26, 22);
      ctx.strokeStyle = '#5b3a29'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(x, p.y - 20); ctx.lineTo(x + 3, p.y - 58); ctx.stroke();
      ctx.fillStyle = '#2a9d8f';
      for (const [dx, dy, r] of [[0, -84, 30], [-24, -64, 21], [25, -66, 22]]) {
        ctx.beginPath(); ctx.arc(x + dx, p.y + dy, r, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#e63946';
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x - 22 + rng() * 44, p.y - 96 + rng() * 40, 4, 0, 7); ctx.fill(); }
    } else if (kind === 2) { // banner pole, English tier motto
      const words = ['RIDE THE WIND', 'LIGHT THE WAY', 'POST + PARCELS', 'MIND THE GAP', 'FRESH BREAD', 'HOT SOUP', 'KITES FOR SALE', 'MIND THE THERMAL'];
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x, p.y); ctx.lineTo(x, p.y - 132); ctx.stroke();
      ctx.fillStyle = TIERS[p.tier].accent;
      const wave = Math.sin(t * 3 + x) * 6;
      ctx.beginPath(); ctx.moveTo(x, p.y - 132); ctx.lineTo(x + 86, p.y - 122 + wave);
      ctx.lineTo(x + 86, p.y - 92 + wave); ctx.lineTo(x, p.y - 100); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.fillStyle = '#fefae0'; ctx.font = '800 12px "Space Grotesk", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(words[((x / 137) | 0) % words.length], x + 43, p.y - 111 + wave / 2);
    } else if (kind === 3) { // barrels and rope coils
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = '#8a5a33'; ctx.fillRect(x - 30 + i * 24, p.y - 30, 21, 30);
        ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.strokeRect(x - 30 + i * 24, p.y - 30, 21, 30);
        ctx.beginPath(); ctx.moveTo(x - 30 + i * 24, p.y - 20); ctx.lineTo(x - 9 + i * 24, p.y - 20); ctx.stroke();
      }
    } else { // stone lantern, lit
      ctx.fillStyle = '#6c757d'; ctx.fillRect(x - 5, p.y - 44, 10, 44);
      ctx.fillRect(x - 15, p.y - 66, 30, 24);
      ctx.beginPath(); ctx.moveTo(x - 20, p.y - 66); ctx.lineTo(x, p.y - 82); ctx.lineTo(x + 20, p.y - 66);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd166'; ctx.fillRect(x - 8, p.y - 61, 16, 14);
      ctx.fillStyle = 'rgba(255,209,102,0.30)';
      ctx.beginPath(); ctx.arc(x, p.y - 54, 26, 0, 7); ctx.fill();
    }
  }
}

function drawCrowd(ctx, vx0, vx1, vy0, vy1, t) {
  for (const c of CROWD) {
    if (c.x < vx0 || c.x > vx1 || c.y < vy0 || c.y > vy1 + 120) continue;
    if (c.cat) {
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(c.x, c.y - 7, 15, 7, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(c.x + 14, c.y - 13, 7, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(c.x + 9, c.y - 18); ctx.lineTo(c.x + 12, c.y - 26);
      ctx.lineTo(c.x + 16, c.y - 18); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(c.x - 14, c.y - 8);
      ctx.quadraticCurveTo(c.x - 26, c.y - 22, c.x - 20 + Math.sin(t * 3 + c.phase) * 4, c.y - 30);
      ctx.stroke();
      continue;
    }
    const bob = Math.abs(Math.sin(t * 7 + c.phase)) * 3;
    const dir = c.speed > 0 ? 1 : -1;
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(c.x, c.y - 26 - bob);
    ctx.lineTo(c.x + dir * Math.sin(t * 7 + c.phase) * 9, c.y);
    ctx.moveTo(c.x, c.y - 26 - bob);
    ctx.lineTo(c.x - dir * Math.sin(t * 7 + c.phase) * 9, c.y);
    ctx.stroke();
    ctx.fillStyle = c.coat;
    ctx.beginPath();
    ctx.moveTo(c.x - 10, c.y - 24 - bob); ctx.lineTo(c.x + 10, c.y - 24 - bob);
    ctx.lineTo(c.x + 7, c.y - 52 - bob); ctx.lineTo(c.x - 7, c.y - 52 - bob);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = '#f2c29b';
    ctx.beginPath(); ctx.arc(c.x, c.y - 60 - bob, 8.5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.ellipse(c.x, c.y - 67 - bob, 13, 4.4, 0, 0, 7); ctx.fill();
  }
}
