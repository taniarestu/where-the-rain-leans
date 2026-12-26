'use strict';
/* Depth and life pass: layered northern horizon with haze, patchwork
   fields, fences, market lanterns, river boats, birds, grass tufts,
   flowers and rocks — all procedural and seeded, no external assets.
   These layers turn the flat oblique map into a valley with a far edge,
   a worked middle and a lived-in foreground. */
RL.valleyLifeCache = null;
RL.buildValleyLife = function () {
  if (RL.valleyLifeCache) return RL.valleyLifeCache;
  const rnd = RL.seededRandom(20261226);
  const fieldColors = ['#7FA653', '#C8A252', '#5E8F6E', '#A8B56B', '#93A85C', '#D9B45C', '#6FA287'];
  const fields = [];
  const zones = [
    { x: 860, y: 1300, cols: 4, rows: 3, rot: -0.16 },
    { x: 1080, y: 1980, cols: 4, rows: 3, rot: 0.12 },
    { x: 2280, y: 430, cols: 4, rows: 2, rot: 0.2 },
    { x: 330, y: 640, cols: 3, rows: 3, rot: -0.24 },
    { x: 2150, y: 2020, cols: 3, rows: 2, rot: -0.1 }
  ];
  for (const zone of zones) {
    for (let r = 0; r < zone.rows; r++) for (let c = 0; c < zone.cols; c++) {
      const lx = c * 168, ly = r * 118;
      const x = zone.x + lx * Math.cos(zone.rot) - ly * Math.sin(zone.rot);
      const y = zone.y + lx * Math.sin(zone.rot) + ly * Math.cos(zone.rot);
      if (RL.distanceToRiver(x, y) < 130) continue;
      if (x > 1580 && x < 2280 && y > 1520 && y < 2020) continue;   /* town */
      if (RL.dist(x, y, 640, 1060) < 480) continue;                 /* terraces */
      if (x > 2380 && y > 1620) continue;                           /* salt pans */
      fields.push({ x, y, w: 152, h: 102, rot: zone.rot,
        color: fieldColors[Math.floor(rnd() * fieldColors.length)], seed: rnd() });
    }
  }
  const tufts = [], flowers = [], rocks = [];
  for (let i = 0; i < 300; i++) {
    const x = 90 + rnd() * 3220, y = 380 + rnd() * 2050;
    if (RL.distanceToRiver(x, y) < 62) continue;
    tufts.push({ x, y, s: 0.7 + rnd() * 0.9, lean: rnd() * 6 - 3 });
  }
  const flowerColors = ['#F4C95D', '#E8836B', '#FFF3D6', '#D96C9E'];
  for (let i = 0; i < 150; i++) {
    const x = 120 + rnd() * 3160, y = 420 + rnd() * 1980;
    if (RL.distanceToRiver(x, y) < 58) continue;
    flowers.push({ x, y, color: flowerColors[Math.floor(rnd() * 4)], s: 0.8 + rnd() * 0.8 });
  }
  for (let i = 0; i < 80; i++) {
    const x = 100 + rnd() * 3200, y = 400 + rnd() * 2020;
    rocks.push({ x, y, r: 7 + rnd() * 15, seed: rnd() });
  }
  /* Fence lines hugging the dirt paths, posts sampled along each path. */
  const fences = [];
  for (const path of RL.PATHS) {
    for (let i = 0; i < path.length - 1; i++) {
      const [ax, ay] = path[i], [bx, by] = path[i + 1];
      const len = RL.dist(ax, ay, bx, by), steps = Math.floor(len / 86);
      const nx = -(by - ay) / (len || 1), ny = (bx - ax) / (len || 1);
      for (let k = 0; k < steps; k++) {
        const t0 = k / steps, t1 = (k + 1) / steps, side = (i % 2 ? -1 : 1) * 30;
        fences.push({
          x0: RL.lerp(ax, bx, t0) + nx * side, y0: RL.lerp(ay, by, t0) + ny * side,
          x1: RL.lerp(ax, bx, t1) + nx * side, y1: RL.lerp(ay, by, t1) + ny * side
        });
      }
    }
  }
  /* Lantern strings across the market streets and along the docks. */
  const lanternStrings = [
    [1660, 1660, 1960, 1640], [1640, 1780, 1980, 1760], [1680, 1900, 1960, 1880],
    [1720, 1600, 1900, 1960], [1460, 1740, 1640, 1860]
  ];
  const boats = [
    { x: 1452, y: 830, ang: 0.4, sail: '#FFF3D6' }, { x: 1585, y: 1330, ang: -0.3, sail: '#7FB3C8' },
    { x: 2070, y: 1262, ang: 0.15, sail: '#F4C95D' }, { x: 1680, y: 1940, ang: 0.5, sail: '#E8836B' },
    { x: 2668, y: 1630, ang: -0.45, sail: '#FFF3D6' }
  ];
  RL.valleyLifeCache = { fields, tufts, flowers, rocks, fences, lanternStrings, boats };
  return RL.valleyLifeCache;
};
/* Three hazy ridge silhouettes on the northern edge: the horizon the
   camera pulls toward, strongest when zoomed out over the whole valley. */
RL.drawLayeredHorizon = function (ctx, S, t) {
  const baseY = RL.toScreen(S, S.cam.x, 90).y;
  if (baseY < -30 || baseY > S.view.h * 0.55) return;
  const layers = [
    { color: 'rgba(143,168,178,0.50)', h: 118, par: 0.05,
      peaks: [0.4, 0.85, 0.55, 1, 0.62, 0.9, 0.45, 0.78, 0.58, 0.95, 0.5, 0.72] },
    { color: 'rgba(74,107,98,0.62)', h: 84, par: 0.1,
      peaks: [0.7, 0.42, 0.95, 0.55, 0.82, 0.48, 1, 0.6, 0.44, 0.88, 0.52, 0.76] },
    { color: 'rgba(39,64,59,0.82)', h: 52, par: 0.16,
      peaks: [0.5, 0.9, 0.45, 0.72, 0.4, 0.85, 0.55, 0.95, 0.42, 0.68, 0.5, 0.8] }
  ];
  /* Pale monsoon sun burning through the haze in the north-east. */
  const sunX = S.view.w * 0.74, sunY = Math.max(46, baseY - 104);
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,243,214,0.65)'); glow.addColorStop(1, 'rgba(255,243,214,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sunX, sunY, 130, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,248,228,0.8)';
  ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, 7); ctx.fill();
  for (const layer of layers) {
    const seg = S.view.w / 6;
    const off = -((S.cam.x * S.cam.zoom * layer.par) % (seg * 2));
    ctx.fillStyle = layer.color;
    ctx.beginPath(); ctx.moveTo(-seg * 2, baseY + 42);
    for (let i = -2; i <= 14; i++) {
      const px = off + i * seg;
      const peak = layer.peaks[((i % 12) + 12) % 12];
      ctx.lineTo(px + seg * 0.5, baseY - layer.h * peak);
      ctx.lineTo(px + seg, baseY - layer.h * 0.22);
    }
    ctx.lineTo(S.view.w + seg * 2, baseY + 42); ctx.closePath(); ctx.fill();
  }
  /* Haze band softening where the ridges meet the valley floor. */
  const hz = ctx.createLinearGradient(0, baseY - 60, 0, baseY + 90);
  hz.addColorStop(0, 'rgba(203,230,236,0)');
  hz.addColorStop(0.55, 'rgba(203,230,236,0.34)');
  hz.addColorStop(1, 'rgba(203,230,236,0)');
  ctx.fillStyle = hz; ctx.fillRect(0, baseY - 60, S.view.w, 150);
};
/* Coloured patchwork fields with pale bunds and crop rows: worked land
   the eye can measure distance against, instead of empty green. */
RL.drawPatchworkFields = function (ctx, S) {
  const life = RL.buildValleyLife(), z = S.cam.zoom;
  for (const f of life.fields) {
    const c = RL.toScreen(S, f.x, f.y);
    if (c.x < -260 || c.x > S.view.w + 260 || c.y < -180 || c.y > S.view.h + 180) continue;
    const corners = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([u, v]) => {
      const lx = u * f.w, ly = v * f.h;
      return RL.toScreen(S, f.x + lx * Math.cos(f.rot) - ly * Math.sin(f.rot),
        f.y + lx * Math.sin(f.rot) + ly * Math.cos(f.rot));
    });
    ctx.fillStyle = f.color;
    ctx.beginPath();
    corners.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,243,214,0.5)'; ctx.lineWidth = Math.max(1.2, 3.4 * z); ctx.stroke();
    ctx.strokeStyle = 'rgba(29,43,51,0.20)'; ctx.lineWidth = Math.max(1, 2.4 * z);
    for (let r = 1; r <= 3; r++) {
      const a = { x: RL.lerp(corners[0].x, corners[3].x, r / 4), y: RL.lerp(corners[0].y, corners[3].y, r / 4) };
      const b = { x: RL.lerp(corners[1].x, corners[2].x, r / 4), y: RL.lerp(corners[1].y, corners[2].y, r / 4) };
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    if (f.seed > 0.72) { /* flooded plot glinting like the terraces */
      ctx.fillStyle = 'rgba(255,255,255,0.30)';
      ctx.beginPath(); ctx.ellipse(c.x, c.y, f.w * 0.3 * z, f.h * 0.2 * z * RL.OBLIQUE, f.rot, 0, 7); ctx.fill();
    }
  }
};
/* Ground-level life: grass tufts, flower flecks, rocks and path fences. */
RL.drawGroundLife = function (ctx, S, t) {
  const life = RL.buildValleyLife(), z = Math.max(S.cam.zoom, 0.42);
  ctx.lineCap = 'round';
  for (const rock of life.rocks) {
    const s = RL.toScreen(S, rock.x, rock.y);
    if (s.x < -40 || s.x > S.view.w + 40 || s.y < -40 || s.y > S.view.h + 40) continue;
    ctx.fillStyle = 'rgba(20,40,38,0.25)';
    ctx.beginPath(); ctx.ellipse(s.x + 3 * z, s.y + 2 * z, rock.r * z, rock.r * 0.4 * z, 0, 0, 7); ctx.fill();
    ctx.fillStyle = rock.seed > 0.5 ? '#8A949A' : '#6E7C80';
    ctx.beginPath();
    ctx.moveTo(s.x - rock.r * z, s.y); ctx.lineTo(s.x - rock.r * 0.4 * z, s.y - rock.r * 0.8 * z);
    ctx.lineTo(s.x + rock.r * 0.5 * z, s.y - rock.r * 0.62 * z); ctx.lineTo(s.x + rock.r * z, s.y);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.moveTo(s.x - rock.r * 0.4 * z, s.y - rock.r * 0.8 * z);
    ctx.lineTo(s.x + rock.r * 0.1 * z, s.y - rock.r * 0.68 * z); ctx.lineTo(s.x - rock.r * 0.1 * z, s.y - rock.r * 0.3 * z);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(127,166,83,0.9)'; ctx.lineWidth = Math.max(1.2, 2.6 * z);
  ctx.beginPath();
  for (const tuft of life.tufts) {
    const s = RL.toScreen(S, tuft.x, tuft.y);
    if (s.x < -30 || s.x > S.view.w + 30 || s.y < -30 || s.y > S.view.h + 30) continue;
    const sway = (tuft.lean + S.wind.dx * 5 + Math.sin(t * 2.4 + tuft.x * 0.02) * 1.6) * z;
    for (let b = -1; b <= 1; b++) {
      ctx.moveTo(s.x + b * 4 * z, s.y);
      ctx.quadraticCurveTo(s.x + b * 5 * z + sway * 0.5, s.y - 9 * tuft.s * z,
        s.x + b * 7 * z + sway, s.y - 15 * tuft.s * z);
    }
  }
  ctx.stroke();
  for (const flower of life.flowers) {
    const s = RL.toScreen(S, flower.x, flower.y);
    if (s.x < -20 || s.x > S.view.w + 20 || s.y < -20 || s.y > S.view.h + 20) continue;
    ctx.fillStyle = flower.color;
    ctx.beginPath(); ctx.arc(s.x, s.y - 5 * z, 3.4 * flower.s * z, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(s.x, s.y - 5 * z, 1.3 * flower.s * z, 0, 7); ctx.fill();
  }
  /* Fences: two rails and a post per span, following the dirt paths. */
  ctx.strokeStyle = 'rgba(110,82,54,0.62)'; ctx.lineWidth = Math.max(1.1, 2.6 * z);
  ctx.beginPath();
  for (const seg of life.fences) {
    const a = RL.toScreen(S, seg.x0, seg.y0), b = RL.toScreen(S, seg.x1, seg.y1);
    if (a.x < -90 || a.x > S.view.w + 90 || a.y < -90 || a.y > S.view.h + 90) continue;
    ctx.moveTo(a.x, a.y - 13 * z); ctx.lineTo(b.x, b.y - 13 * z);
    if (S.cam.zoom > 0.55) { ctx.moveTo(a.x, a.y - 6 * z); ctx.lineTo(b.x, b.y - 6 * z); }
    ctx.moveTo(a.x, a.y); ctx.lineTo(a.x, a.y - 16 * z);
  }
  ctx.stroke();
};
/* Small working boats riding the current, wakes trailing behind them. */
RL.drawRiverBoats = function (ctx, S, t) {
  const life = RL.buildValleyLife(), f = RL.figureScale(S) * 0.82;
  for (const boat of life.boats) {
    const bob = Math.sin(t * 2 + boat.x * 0.01) * 2.4;
    const s = RL.toScreen(S, boat.x, boat.y);
    if (s.x < -90 || s.x > S.view.w + 90 || s.y < -110 || s.y > S.view.h + 70) continue;
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.ellipse(s.x - 26 * f, s.y + 9 * f + bob, 30 * f, 7 * f, 0.2, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(s.x, s.y + bob); ctx.rotate(boat.ang * 0.35);
    ctx.fillStyle = '#6E5236';
    ctx.beginPath(); ctx.moveTo(-34 * f, 0); ctx.lineTo(38 * f, 0); ctx.lineTo(26 * f, 11 * f);
    ctx.lineTo(-24 * f, 11 * f); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4A3A2A'; ctx.lineWidth = 3.4 * f;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -52 * f); ctx.stroke();
    ctx.fillStyle = boat.sail;
    ctx.beginPath(); ctx.moveTo(2 * f, -52 * f);
    ctx.quadraticCurveTo(26 * f, -30 * f, 28 * f, -4 * f); ctx.lineTo(2 * f, -4 * f);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#E04F33'; ctx.beginPath(); ctx.arc(-18 * f, -7 * f, 5 * f, 0, 7); ctx.fill();
    ctx.restore();
  }
};
/* Glowing lantern strings over the market streets: the town is awake. */
RL.drawMarketLanterns = function (ctx, S, t) {
  const life = RL.buildValleyLife(), f = RL.figureScale(S);
  const colors = ['#F4C95D', '#E04F33', '#FFF3D6', '#E8836B'];
  life.lanternStrings.forEach((line, li) => {
    const a = RL.toScreen(S, line[0], line[1]), b = RL.toScreen(S, line[2], line[3]);
    if (Math.max(a.x, b.x) < -60 || Math.min(a.x, b.x) > S.view.w + 60) return;
    const lift = 58 * f, sag = 26 * f;
    ctx.strokeStyle = 'rgba(29,43,51,0.65)'; ctx.lineWidth = Math.max(1, 1.8 * f);
    ctx.beginPath(); ctx.moveTo(a.x, a.y - lift);
    ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - lift + sag * 2, b.x, b.y - lift);
    ctx.stroke();
    for (let i = 1; i <= 7; i++) {
      const k = i / 8;
      const x = RL.lerp(a.x, b.x, k);
      const y = RL.lerp(a.y, b.y, k) - lift + Math.sin(k * Math.PI) * sag
        + Math.sin(t * 2.2 + li * 3 + i) * 1.8;
      const r = 6.5 * f;
      ctx.fillStyle = 'rgba(244,201,93,0.30)';
      ctx.beginPath(); ctx.arc(x, y, r * 2.1, 0, 7); ctx.fill();
      ctx.fillStyle = colors[(li + i) % colors.length];
      ctx.beginPath(); ctx.ellipse(x, y, r * 0.82, r, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(x - r * 0.25, y - r * 0.3, r * 0.28, 0, 7); ctx.fill();
    }
  });
};
/* A flock crossing the valley with the wind, wings beating. */
RL.drawBirdFlock = function (ctx, S, t) {
  const span = S.view.w + 420;
  const baseX = ((t * 26 * (0.6 + Math.abs(S.wind.dx)) + 300) % span) - 210;
  const baseY = S.view.h * 0.2 + Math.sin(t * 0.5) * 18;
  ctx.strokeStyle = 'rgba(29,43,51,0.72)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
    const x = baseX - row * 34, y = baseY + side * row * 17 + Math.sin(t * 3 + i) * 3;
    if (x < -30 || x > S.view.w + 30) continue;
    const flap = Math.sin(t * 9 + i * 1.3) * 6;
    ctx.moveTo(x - 11, y - flap); ctx.quadraticCurveTo(x - 4, y + 3, x, y);
    ctx.quadraticCurveTo(x + 4, y + 3, x + 11, y - flap);
  }
  ctx.stroke();
};
/* Slow cloud shadows drifting over the fields with the monsoon wind. */
RL.drawCloudShadows = function (ctx, S, t) {
  const span = S.view.w + 900;
  for (let i = 0; i < 5; i++) {
    const x = (((i * 0.23 + t * 0.006 * (0.5 + S.wind.dx)) % 1) + 1) % 1 * span - 450;
    const y = S.view.h * (0.16 + i * 0.19);
    const rx = 240 + (i % 3) * 90, ry = 52 + (i % 2) * 26;
    const g = ctx.createRadialGradient(x, y, 10, x, y, rx);
    g.addColorStop(0, 'rgba(24,44,52,0.20)'); g.addColorStop(1, 'rgba(24,44,52,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0.12, 0, 7); ctx.fill();
  }
};
/* Twin steel rails on wooden sleepers with an overhead wire, so the tram
   line reads as a railway and not a road. */
RL.drawTramRailsWithSleepers = function (ctx, S) {
  const z = S.cam.zoom, f = RL.figureScale(S);
  const offsetLine = (dist) => {
    const pts = [];
    for (let i = 0; i < RL.TRAM_LINE.length; i++) {
      const [x, y] = RL.TRAM_LINE[i];
      const [px, py] = RL.TRAM_LINE[Math.max(0, i - 1)];
      const [qx, qy] = RL.TRAM_LINE[Math.min(RL.TRAM_LINE.length - 1, i + 1)];
      const len = Math.hypot(qx - px, qy - py) || 1;
      pts.push([x - (qy - py) / len * dist, y + (qx - px) / len * dist]);
    }
    return pts;
  };
  RL.strokeWorldPath(ctx, S, RL.TRAM_LINE, Math.max(3, 20 * z), 'rgba(90,74,54,0.85)');
  ctx.strokeStyle = 'rgba(74,58,42,0.95)'; ctx.lineWidth = Math.max(2, 6 * z); ctx.lineCap = 'round';
  ctx.beginPath();
  for (let k = 0; k <= 40; k++) {
    const p = RL.polylinePointAt(RL.TRAM_LINE, k / 40);
    const s = RL.toScreen(S, p.x, p.y);
    if (s.x < -60 || s.x > S.view.w + 60 || s.y < -60 || s.y > S.view.h + 60) continue;
    const nx = -Math.sin(p.ang), ny = Math.cos(p.ang) * RL.OBLIQUE;
    const half = 15 * f;
    ctx.moveTo(s.x - nx * half, s.y - ny * half);
    ctx.lineTo(s.x + nx * half, s.y + ny * half);
  }
  ctx.stroke();
  RL.strokeWorldPath(ctx, S, offsetLine(-11), Math.max(1.6, 3.6 * z), '#E8EEF2');
  RL.strokeWorldPath(ctx, S, offsetLine(11), Math.max(1.6, 3.6 * z), '#E8EEF2');
  /* Overhead catenary wire the pantograph reaches for. */
  const wire = RL.TRAM_LINE.map(([x, y]) => [x, y - 96]);
  RL.strokeWorldPath(ctx, S, wire, Math.max(1, 1.8 * z), 'rgba(29,43,51,0.55)');
  ctx.strokeStyle = 'rgba(29,43,51,0.6)'; ctx.lineWidth = Math.max(1.4, 3 * z);
  ctx.beginPath();
  for (let k = 0; k <= 10; k++) {
    const p = RL.polylinePointAt(RL.TRAM_LINE, k / 10);
    const base = RL.toScreen(S, p.x + 26, p.y + 14), top = RL.toScreen(S, p.x, p.y - 96);
    if (base.x < -60 || base.x > S.view.w + 60) continue;
    ctx.moveTo(base.x, base.y); ctx.lineTo(top.x, top.y);
    ctx.lineTo(top.x + 20 * f, top.y);
  }
  ctx.stroke();
};
/* Final grade: gentle vignette and a warm breath from the north-east,
   so the frame has a centre and the colours sit richer. */
RL.drawVignetteAndGrade = function (ctx, S) {
  const cx = S.view.w / 2, cy = S.view.h * 0.46;
  const r = Math.max(S.view.w, S.view.h) * 0.72;
  const g = ctx.createRadialGradient(cx, cy, r * 0.42, cx, cy, r);
  g.addColorStop(0, 'rgba(16,30,38,0)');
  g.addColorStop(1, 'rgba(16,30,38,0.34)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S.view.w, S.view.h);
  const warm = ctx.createLinearGradient(S.view.w, 0, 0, S.view.h);
  warm.addColorStop(0, 'rgba(244,201,93,0.07)');
  warm.addColorStop(0.5, 'rgba(244,201,93,0)');
  warm.addColorStop(1, 'rgba(38,86,110,0.06)');
  ctx.fillStyle = warm; ctx.fillRect(0, 0, S.view.w, S.view.h);
};
