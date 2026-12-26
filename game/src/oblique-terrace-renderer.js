'use strict';
/* Oblique 2.5D canvas renderer, written from scratch (no library).
   World -> screen: x scales by zoom, y is squashed to 0.82 for the oblique
   tilt, buildings extrude upward, entities depth-sort by world y. */
RL.OBLIQUE = 0.82;
RL.toScreen = function (S, wx, wy) {
  return { x: (wx - S.cam.x) * S.cam.zoom + S.view.w / 2,
           y: (wy - S.cam.y) * S.cam.zoom * RL.OBLIQUE + S.view.h / 2 };
};
/* Figures keep a readable minimum size even when the camera zooms far out. */
RL.figureScale = function (S) { return Math.max(S.cam.zoom, 0.68); };
RL.roundRect = function (ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
};
RL.labelPill = function (ctx, x, y, text, size, bg, fg) {
  ctx.font = '700 ' + size + 'px Georgia, serif';
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = bg || 'rgba(38,56,73,0.78)';
  RL.roundRect(ctx, x - w / 2, y - size * 0.85, w, size * 1.55, size * 0.7); ctx.fill();
  ctx.fillStyle = fg || '#FFF3D6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
};
RL.strokeWorldPath = function (ctx, S, line, width, color, dash) {
  ctx.beginPath();
  line.forEach((p, i) => { const s = RL.toScreen(S, p[0], p[1]); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); });
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.setLineDash(dash || []); ctx.stroke(); ctx.setLineDash([]);
};

RL.drawValleyGround = function (ctx, S) {
  const g = ctx.createLinearGradient(0, 0, 0, S.view.h);
  g.addColorStop(0, '#93B4A2'); g.addColorStop(0.45, '#527A68'); g.addColorStop(1, '#2E5246');
  ctx.fillStyle = g; ctx.fillRect(0, 0, S.view.w, S.view.h);
  for (const p of S.deco.patches) {
    const s = RL.toScreen(S, p.x, p.y);
    if (s.x < -500 || s.x > S.view.w + 500 || s.y < -300 || s.y > S.view.h + 300) continue;
    ctx.fillStyle = p.tone > 0.6 ? 'rgba(216,178,92,0.22)' : (p.tone > 0.3 ? 'rgba(127,166,83,0.20)' : 'rgba(28,56,48,0.26)');
    ctx.beginPath(); ctx.ellipse(s.x, s.y, p.rx * S.cam.zoom, p.ry * S.cam.zoom * RL.OBLIQUE, 0.3, 0, 7); ctx.fill();
  }
  /* Northern haze horizon behind Sail Mountain. */
  const hz = ctx.createLinearGradient(0, 0, 0, S.view.h * 0.34);
  hz.addColorStop(0, 'rgba(203,230,236,0.55)'); hz.addColorStop(1, 'rgba(203,230,236,0)');
  ctx.fillStyle = hz; ctx.fillRect(0, 0, S.view.w, S.view.h * 0.34);
};
RL.drawMirrorTerraces = function (ctx, S, t) {
  /* Stepped flooded paddies, not rings: each level is an open arc sector
     whose centre steps uphill (north-west) as it rises, the south side
     left open to the path, with radial bunds dividing the plots. */
  const c = RL.toScreen(S, 640, 1060), z = S.cam.zoom;
  ctx.lineCap = 'round';
  for (let i = 10; i >= 1; i--) {
    const rx = i * 46 * z, ry = i * 30 * z * RL.OBLIQUE;
    const cx = c.x - (10 - i) * 9 * z, cy = c.y - (10 - i) * 6 * z;
    const a0 = 2.35 + (i % 3) * 0.22, a1 = 6.02 - (i % 4) * 0.15;
    ctx.strokeStyle = '#4A6B62'; ctx.lineWidth = Math.max(2, 32 * z);   /* grass bund */
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, -0.1, a0, a1); ctx.stroke();
    ctx.strokeStyle = i % 2 ? '#93B8C6' : '#6E97AC';                   /* silver-blue water */
    ctx.lineWidth = Math.max(1.5, 24 * z);
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, -0.1, a0, a1); ctx.stroke();
    if (i % 2) { /* sky reflection glints on the flooded steps */
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.3 + 0.15 * Math.sin(t * 2 + i)) + ')';
      ctx.lineWidth = Math.max(1, 3 * z);
      ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, -0.1, a0 + 0.7, a0 + 1.9); ctx.stroke();
    }
  }
  /* Radial bund walls splitting the arcs into separate mirror plots. */
  ctx.strokeStyle = 'rgba(255,243,214,0.55)'; ctx.lineWidth = Math.max(1, 3.2 * z);
  for (const a of [2.75, 3.45, 4.2, 4.95, 5.65]) {
    ctx.beginPath();
    ctx.moveTo(c.x - 81 * z + Math.cos(a) * 92 * z, c.y - 54 * z + Math.sin(a) * 60 * z * RL.OBLIQUE);
    ctx.lineTo(c.x + Math.cos(a) * 460 * z, c.y + Math.sin(a) * 300 * z * RL.OBLIQUE);
    ctx.stroke();
  }
  /* Topmost mirror pool at the offset uphill centre. */
  ctx.fillStyle = '#CBE6EC';
  ctx.beginPath(); ctx.ellipse(c.x - 81 * z, c.y - 54 * z, 52 * z, 30 * z * RL.OBLIQUE, -0.1, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(74,107,98,0.8)'; ctx.lineWidth = Math.max(1, 3 * z); ctx.stroke();
};
RL.drawSaltPans = function (ctx, S) {
  const z = S.cam.zoom, colors = ['#E8D9B8', '#C8A252', '#B86E58', '#CBE6EC', '#E4C9A8'];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
    const wx = 2480 + c * 128 + (r % 2) * 40, wy = 1800 + r * 96;
    const s = RL.toScreen(S, wx, wy);
    if (s.x < -160 || s.x > S.view.w + 160 || s.y < -120 || s.y > S.view.h + 120) continue;
    ctx.fillStyle = colors[(r * 6 + c) % colors.length];
    ctx.beginPath();
    ctx.moveTo(s.x, s.y - 34 * z); ctx.lineTo(s.x + 62 * z, s.y); ctx.lineTo(s.x, s.y + 34 * z); ctx.lineTo(s.x - 62 * z, s.y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,250,235,0.9)'; ctx.lineWidth = Math.max(1, 3 * z); ctx.stroke();
  }
};
RL.drawRiverAndFlood = function (ctx, S, t) {
  const z = S.cam.zoom;
  for (const line of [RL.RIVER, RL.BRANCH]) {
    RL.strokeWorldPath(ctx, S, line, 104 * z, '#D8BE8E');               /* sandy bank */
    RL.strokeWorldPath(ctx, S, line, 90 * z, 'rgba(255,255,255,0.75)'); /* foam edge */
    RL.strokeWorldPath(ctx, S, line, 80 * z, '#4E86A0');
    RL.strokeWorldPath(ctx, S, line, 58 * z, '#8FC3D4');
    RL.strokeWorldPath(ctx, S, line, 30 * z, 'rgba(203,230,236,0.55)');
    ctx.lineDashOffset = -t * 60;
    RL.strokeWorldPath(ctx, S, line, Math.max(1.6, 4.5 * z), 'rgba(255,255,255,0.55)', [10 * z, 36 * z]);
    ctx.lineDashOffset = 0;
  }
  /* Flood front: indigo wash north of the line, foam edge on the river. */
  const fy = RL.floodFrontY(S), a = RL.toScreen(S, 980, fy), b = RL.toScreen(S, 2720, fy);
  if (a.y > -80 && !S.finale) {
    const fg = ctx.createLinearGradient(0, Math.max(0, a.y - 130), 0, a.y + 30);
    fg.addColorStop(0, 'rgba(38,56,73,0)'); fg.addColorStop(1, 'rgba(38,56,73,0.42)');
    ctx.fillStyle = fg; ctx.fillRect(a.x, Math.max(0, a.y - 130), b.x - a.x, 160);
    ctx.strokeStyle = 'rgba(120,190,225,0.9)'; ctx.lineWidth = 4; ctx.setLineDash([18, 12]);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
  }
  if (S.finale) { /* diversion canal glowing around the saved town */
    const c = RL.toScreen(S, 1780, 1760);
    ctx.strokeStyle = 'rgba(110,200,240,0.95)'; ctx.lineWidth = Math.max(3, 16 * z);
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 430 * z, 300 * z * RL.OBLIQUE, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, 430 * z, 300 * z * RL.OBLIQUE, 0, 0, 7); ctx.stroke();
  }
};
RL.drawSailMountain = function (ctx, S, t) {
  const s = RL.toScreen(S, 900, 430), z = Math.max(S.cam.zoom, 0.36);
  const w = 560 * z, h = 400 * z;
  /* Pale haze halo so the cone and plume separate from the valley behind. */
  ctx.fillStyle = 'rgba(203,230,236,0.34)';
  ctx.beginPath(); ctx.ellipse(s.x + w * 0.12, s.y - h * 0.62, w * 0.78, h * 0.58, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(38,56,73,0.35)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 8, w * 0.62, 34 * z, 0, 0, 7); ctx.fill();
  const cone = ctx.createLinearGradient(s.x - w / 2, s.y, s.x + w / 2, s.y - h);
  cone.addColorStop(0, '#27403B'); cone.addColorStop(0.6, '#4A6B62'); cone.addColorStop(1, '#8FA8B2');
  ctx.fillStyle = cone;
  ctx.beginPath(); ctx.moveTo(s.x - w / 2, s.y); ctx.quadraticCurveTo(s.x - w * 0.18, s.y - h * 0.72, s.x, s.y - h);
  ctx.quadraticCurveTo(s.x + w * 0.2, s.y - h * 0.7, s.x + w / 2, s.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(203,230,236,0.85)'; /* pale summit cap */
  ctx.beginPath(); ctx.moveTo(s.x - w * 0.13, s.y - h * 0.8); ctx.lineTo(s.x, s.y - h);
  ctx.lineTo(s.x + w * 0.14, s.y - h * 0.79); ctx.quadraticCurveTo(s.x, s.y - h * 0.7, s.x - w * 0.13, s.y - h * 0.8); ctx.fill();
  ctx.fillStyle = '#E04F33'; ctx.beginPath(); ctx.ellipse(s.x, s.y - h + 4 * z, 17 * z, 6 * z, 0, 0, 7); ctx.fill();
  for (let i = 0; i < 8; i++) { /* smoke plume leaning east with the wind */
    const k = ((t * 0.07 + i / 8) % 1), px = s.x + k * (230 + S.wind.dx * 120) * z;
    const py = s.y - h - k * 68 * z, rw = (30 + k * 72) * z, rh = (19 + k * 38) * z;
    ctx.fillStyle = 'rgba(90,110,120,' + (0.34 * (1 - k * 0.65)) + ')';  /* slate under-shadow */
    ctx.beginPath(); ctx.ellipse(px + 5 * z, py + 6 * z, rw, rh, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(243,248,250,' + (0.78 * (1 - k * 0.65)) + ')';
    ctx.beginPath(); ctx.ellipse(px, py, rw, rh, 0, 0, 7); ctx.fill();
  }
};
RL.drawSevenFalls = function (ctx, S, t) {
  const s = RL.toScreen(S, 1520, 450), z = Math.max(S.cam.zoom, 0.45);
  ctx.fillStyle = '#5A6468';
  ctx.beginPath(); ctx.moveTo(s.x - 150 * z, s.y + 90 * z); ctx.lineTo(s.x - 105 * z, s.y - 120 * z);
  ctx.lineTo(s.x + 115 * z, s.y - 120 * z); ctx.lineTo(s.x + 155 * z, s.y + 90 * z); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6E7C80'; ctx.fillRect(s.x - 105 * z, s.y - 132 * z, 220 * z, 16 * z);
  for (let i = 0; i < 7; i++) {
    const fx = s.x + (i - 3) * 27 * z, sway = Math.sin(t * 5 + i * 1.7) * 3 * z;
    const wg = ctx.createLinearGradient(0, s.y - 120 * z, 0, s.y + 95 * z);
    wg.addColorStop(0, 'rgba(203,230,236,0.95)'); wg.addColorStop(1, 'rgba(143,195,212,0.75)');
    ctx.fillStyle = wg;
    ctx.beginPath(); ctx.moveTo(fx - 8 * z, s.y - 118 * z); ctx.lineTo(fx + 8 * z, s.y - 118 * z);
    ctx.lineTo(fx + 13 * z + sway, s.y + 92 * z); ctx.lineTo(fx - 13 * z + sway, s.y + 92 * z); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 98 * z, 120 * z, 20 * z, 0, 0, 7); ctx.fill();
};
RL.drawExtrudedHouse = function (ctx, S, house) {
  const s = RL.toScreen(S, house.x, house.y), z = Math.max(S.cam.zoom, 0.5);
  const w = house.w * z, d = house.h * z * RL.OBLIQUE, tall = house.tall * z;
  if (s.x < -120 || s.x > S.view.w + 120 || s.y < -140 || s.y > S.view.h + 80) return;
  ctx.fillStyle = 'rgba(20,40,38,0.30)';
  ctx.beginPath(); ctx.ellipse(s.x + 8 * z, s.y + d * 0.6, w * 0.62, d * 0.4, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#E9DCC0'; ctx.fillRect(s.x - w / 2, s.y - tall, w, tall);          /* front wall */
  ctx.fillStyle = '#C9B48C';
  ctx.beginPath(); ctx.moveTo(s.x + w / 2, s.y - tall); ctx.lineTo(s.x + w / 2 + d * 0.45, s.y - tall - d * 0.4);
  ctx.lineTo(s.x + w / 2 + d * 0.45, s.y - d * 0.4); ctx.lineTo(s.x + w / 2, s.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = house.roof;                                                          /* roof prism */
  ctx.beginPath(); ctx.moveTo(s.x - w / 2 - 5 * z, s.y - tall); ctx.lineTo(s.x, s.y - tall - d * 0.85);
  ctx.lineTo(s.x + w / 2 + d * 0.45 + 5 * z, s.y - tall - d * 0.4); ctx.lineTo(s.x + w / 2 + 5 * z, s.y - tall);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(29,43,51,0.35)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,243,214,0.55)'; ctx.lineWidth = Math.max(1, 2.4 * z);   /* roof ridge */
  ctx.beginPath(); ctx.moveTo(s.x, s.y - tall - d * 0.85);
  ctx.lineTo(s.x + w / 2 + d * 0.45 + 5 * z, s.y - tall - d * 0.4); ctx.stroke();
  /* Lit windows with a warm glow, a door, and a striped market awning. */
  const wins = 2 + Math.floor(house.seed * 3);
  for (let i = 0; i < wins; i++) {
    const wx = s.x - w / 2 + 8 * z + i * (w - 16 * z) / Math.max(1, wins - 1) - 4 * z;
    ctx.fillStyle = 'rgba(244,201,93,0.35)';
    ctx.beginPath(); ctx.arc(wx + 4 * z, s.y - tall * 0.58, 9 * z, 0, 7); ctx.fill();
    ctx.fillStyle = '#FFD98A'; ctx.fillRect(wx, s.y - tall * 0.68, 8 * z, 11 * z);
    ctx.strokeStyle = 'rgba(110,82,54,0.8)'; ctx.lineWidth = 1; ctx.strokeRect(wx, s.y - tall * 0.68, 8 * z, 11 * z);
  }
  ctx.fillStyle = '#6E5236'; ctx.fillRect(s.x - 5 * z, s.y - tall * 0.42, 10 * z, tall * 0.42);
  if (house.seed > 0.45) {
    const awnY = s.y - tall * 0.46;
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#FFF3D6' : house.roof;
      ctx.beginPath();
      ctx.moveTo(s.x - w * 0.42 + i * w * 0.168, awnY);
      ctx.lineTo(s.x - w * 0.42 + (i + 1) * w * 0.168, awnY);
      ctx.lineTo(s.x - w * 0.46 + (i + 1) * w * 0.184, awnY + 9 * z);
      ctx.lineTo(s.x - w * 0.46 + i * w * 0.184, awnY + 9 * z);
      ctx.closePath(); ctx.fill();
    }
  }
};
RL.drawTree = function (ctx, S, tree, t) {
  const s = RL.toScreen(S, tree.x, tree.y), z = Math.max(S.cam.zoom, 0.5);
  if (s.x < -80 || s.x > S.view.w + 80 || s.y < -100 || s.y > S.view.h + 60) return;
  const sway = Math.sin(t * 1.6 + tree.x * 0.01) * 2.5 * z + S.wind.dx * 3 * z;
  ctx.fillStyle = 'rgba(20,40,38,0.28)';
  ctx.beginPath(); ctx.ellipse(s.x + 6 * z, s.y, tree.r * 0.8 * z, tree.r * 0.3 * z, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#4A3A2A'; ctx.lineWidth = 5 * z;
  ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + sway, s.y - tree.r * 0.9 * z); ctx.stroke();
  const greens = ['#27403B', '#33544C', '#4A6B62'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = greens[i];
    ctx.beginPath(); ctx.ellipse(s.x + sway + (i - 1) * tree.r * 0.42 * z, s.y - tree.r * (0.95 + i * 0.28) * z,
      tree.r * (0.78 - i * 0.14) * z, tree.r * (0.55 - i * 0.09) * z, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = 'rgba(168,199,120,0.55)';   /* sunlit crown */
  ctx.beginPath(); ctx.ellipse(s.x + sway + tree.r * 0.3 * z, s.y - tree.r * 1.62 * z,
    tree.r * 0.34 * z, tree.r * 0.22 * z, -0.4, 0, 7); ctx.fill();
  if (tree.tone > 0.78) {                      /* fruiting / blossom tree */
    ctx.fillStyle = tree.tone > 0.9 ? '#E8836B' : '#F4C95D';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(s.x + sway + Math.sin(i * 2.4 + tree.x) * tree.r * 0.5 * z,
        s.y - tree.r * (1.05 + (i % 3) * 0.3) * z, 3.2 * z, 0, 7); ctx.fill();
    }
  }
};
RL.drawBamboo = function (ctx, S, stalk, t) {
  const s = RL.toScreen(S, stalk.x, stalk.y), z = Math.max(S.cam.zoom, 0.5);
  if (s.x < -60 || s.x > S.view.w + 60 || s.y < -140 || s.y > S.view.h + 40) return;
  const lean = (stalk.lean + S.wind.dx * 9 + Math.sin(t * 2 + stalk.x) * 2) * z;
  ctx.strokeStyle = '#2E5A46'; ctx.lineWidth = 4.5 * z;
  ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.quadraticCurveTo(s.x + lean * 0.4, s.y - stalk.h * 0.6 * z, s.x + lean, s.y - stalk.h * z); ctx.stroke();
  ctx.strokeStyle = '#4A7A5C'; ctx.lineWidth = 2.4 * z;
  for (let i = 0; i < 4; i++) {
    const ly = s.y - stalk.h * (0.55 + i * 0.13) * z, lx = s.x + lean * (0.55 + i * 0.13);
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.quadraticCurveTo(lx + 16 * z, ly - 7 * z, lx + 26 * z, ly + 3 * z); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.quadraticCurveTo(lx - 15 * z, ly - 8 * z, lx - 24 * z, ly + 2 * z); ctx.stroke();
  }
};
RL.drawTramBridgeAndLine = function (ctx, S) {
  const z = S.cam.zoom;
  /* Gorge chasm under the bridge. */
  const g1 = RL.toScreen(S, 2380, 760), g2 = RL.toScreen(S, 2720, 1420);
  ctx.fillStyle = 'rgba(29,43,51,0.55)';
  ctx.beginPath(); ctx.moveTo(g1.x, g1.y); ctx.lineTo(g2.x, g2.y);
  ctx.lineTo(g2.x + 90 * z, g2.y + 60 * z); ctx.lineTo(g1.x + 90 * z, g1.y + 60 * z); ctx.closePath(); ctx.fill();
  RL.drawTramRailsWithSleepers(ctx, S);
  /* Stone arch bridge deck across the gorge. */
  const a = RL.toScreen(S, 2400, 1160), b = RL.toScreen(S, 2680, 960), f = RL.figureScale(S);
  ctx.strokeStyle = '#9AA3A8'; ctx.lineWidth = 17 * f; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.strokeStyle = '#C9CFD2'; ctx.lineWidth = 11 * f;
  ctx.beginPath(); ctx.moveTo(a.x, a.y - 4 * f); ctx.lineTo(b.x, b.y - 4 * f); ctx.stroke();
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  ctx.strokeStyle = '#7C878D'; ctx.lineWidth = 9 * f;
  ctx.beginPath(); ctx.arc(mx, my + 26 * f, 52 * f, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  for (const st of RL.STATIONS) {
    const s = RL.toScreen(S, st.x, st.y);
    ctx.fillStyle = '#B86E58'; ctx.fillRect(s.x - 34 * f, s.y - 44 * f, 68 * f, 30 * f);
    ctx.fillStyle = '#263849';
    ctx.beginPath(); ctx.moveTo(s.x - 42 * f, s.y - 44 * f); ctx.lineTo(s.x, s.y - 68 * f); ctx.lineTo(s.x + 42 * f, s.y - 44 * f); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#F4C95D'; ctx.fillRect(s.x - 22 * f, s.y - 36 * f, 12 * f, 14 * f); ctx.fillRect(s.x + 10 * f, s.y - 36 * f, 12 * f, 14 * f);
  }
};
RL.drawWindTower = function (ctx, S, t) {
  const s = RL.toScreen(S, 2920, 540), f = RL.figureScale(S);
  ctx.fillStyle = 'rgba(20,40,38,0.3)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y, 52 * f, 15 * f, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#E9DCC0';
  ctx.beginPath(); ctx.moveTo(s.x - 26 * f, s.y); ctx.lineTo(s.x - 14 * f, s.y - 150 * f);
  ctx.lineTo(s.x + 14 * f, s.y - 150 * f); ctx.lineTo(s.x + 26 * f, s.y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#E04F33';
  ctx.beginPath(); ctx.moveTo(s.x - 24 * f, s.y - 148 * f); ctx.lineTo(s.x, s.y - 186 * f); ctx.lineTo(s.x + 24 * f, s.y - 148 * f); ctx.closePath(); ctx.fill();
  const cx = s.x, cy = s.y - 128 * f; /* spinning wind rose sails */
  ctx.strokeStyle = '#FFF3D6'; ctx.lineWidth = 5 * f;
  for (let i = 0; i < 4; i++) {
    const ang = t * (0.8 + Math.abs(S.wind.dx)) + i * Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * 44 * f, cy + Math.sin(ang) * 44 * f); ctx.stroke();
    ctx.fillStyle = i % 2 ? '#F4C95D' : '#E04F33';
    ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * 44 * f, cy + Math.sin(ang) * 44 * f, 8 * f, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#263849'; ctx.beginPath(); ctx.arc(cx, cy, 8 * f, 0, 7); ctx.fill();
};
RL.drawSluiceGate = function (ctx, S, sluice, open, t) {
  const s = RL.toScreen(S, sluice.x, sluice.y), f = RL.figureScale(S);
  if (s.x < -140 || s.x > S.view.w + 140 || s.y < -160 || s.y > S.view.h + 100) return;
  ctx.fillStyle = 'rgba(20,40,38,0.3)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 16 * f, 58 * f, 15 * f, 0, 0, 7); ctx.fill();
  if (open) { /* white surge pouring through the open gate */
    const sg = ctx.createLinearGradient(s.x, s.y, s.x, s.y + 120 * f);
    sg.addColorStop(0, 'rgba(255,255,255,0.95)'); sg.addColorStop(1, 'rgba(143,195,212,0.25)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.moveTo(s.x - 26 * f, s.y + 8 * f); ctx.lineTo(s.x + 26 * f, s.y + 8 * f);
    ctx.lineTo(s.x + 44 * f, s.y + 118 * f); ctx.lineTo(s.x - 44 * f, s.y + 118 * f); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 7; i++) {
      const k = (t * 1.4 + i / 7) % 1;
      ctx.beginPath(); ctx.ellipse(s.x + Math.sin(i * 9) * 30 * f, s.y + (18 + k * 95) * f, (10 + k * 20) * f, 6 * f, 0, 0, 7); ctx.fill();
    }
    /* Churning foam collar where the surge lands. */
    for (let i = 0; i < 9; i++) {
      const k = (t * 0.9 + i / 9) % 1;
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.75 * (1 - k)) + ')';
      ctx.lineWidth = 3.4 * f;
      ctx.beginPath(); ctx.ellipse(s.x, s.y + 104 * f, (18 + k * 58) * f, (6 + k * 16) * f, 0, 0, 7); ctx.stroke();
    }
  }
  ctx.fillStyle = '#8A949A';
  ctx.fillRect(s.x - 46 * f, s.y - 62 * f, 20 * f, 78 * f);
  ctx.fillRect(s.x + 26 * f, s.y - 62 * f, 20 * f, 78 * f);
  ctx.fillStyle = '#6E7C80'; ctx.fillRect(s.x - 52 * f, s.y - 76 * f, 104 * f, 16 * f);
  ctx.fillStyle = open ? '#7FB3C8' : '#5A6468';
  ctx.fillRect(s.x - 26 * f, s.y - (open ? 18 : 58) * f, 52 * f, (open ? 34 : 74) * f);
  ctx.strokeStyle = 'rgba(255,243,214,0.8)'; ctx.lineWidth = 2 * f;
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(s.x + i * 16 * f, s.y - (open ? 18 : 58) * f); ctx.lineTo(s.x + i * 16 * f, s.y + 16 * f); ctx.stroke(); }
  /* Gate wheel, turning while the sluice is open. */
  const wx = s.x + 58 * f, wy = s.y - 34 * f, rot = open ? t * 2.2 : 0.4;
  ctx.strokeStyle = '#8A6A3A'; ctx.lineWidth = 7 * f;
  ctx.beginPath(); ctx.moveTo(s.x + 40 * f, s.y - 20 * f); ctx.lineTo(wx, wy); ctx.stroke();
  ctx.strokeStyle = '#F4C95D'; ctx.lineWidth = 6 * f;
  ctx.beginPath(); ctx.arc(wx, wy, 21 * f, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#B8860B'; ctx.lineWidth = 4 * f;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(wx, wy);
    ctx.lineTo(wx + Math.cos(rot + i * Math.PI / 2) * 21 * f, wy + Math.sin(rot + i * Math.PI / 2) * 21 * f); ctx.stroke();
  }
  ctx.fillStyle = '#FFF3D6'; ctx.beginPath(); ctx.arc(wx, wy, 6 * f, 0, 7); ctx.fill();
  ctx.fillStyle = '#E04F33';
  ctx.beginPath(); ctx.arc(wx + Math.cos(rot) * 21 * f, wy + Math.sin(rot) * 21 * f, 6 * f, 0, 7); ctx.fill();
  /* Gold quest pin so the task reads at thumbnail size. */
  const bob = Math.sin(t * 3 + sluice.id) * 5;
  ctx.fillStyle = open ? '#4A9A6B' : '#F4C95D';
  ctx.beginPath(); ctx.arc(s.x, s.y - 104 * f + bob, 15 * f, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(s.x - 9 * f, s.y - 94 * f + bob); ctx.lineTo(s.x + 9 * f, s.y - 94 * f + bob);
  ctx.lineTo(s.x, s.y - 76 * f + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#263849'; ctx.font = '900 ' + Math.round(17 * f) + 'px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(open ? '✓' : String(sluice.id + 1), s.x, s.y - 103 * f + bob);
};
RL.drawDock = function (ctx, S, dock) {
  const s = RL.toScreen(S, dock.x, dock.y), f = RL.figureScale(S);
  ctx.fillStyle = '#8A6A48';
  for (let i = 0; i < 5; i++) ctx.fillRect(s.x - 40 * f + i * 17 * f, s.y - 6 * f, 14 * f, 34 * f);
  ctx.fillStyle = '#6E5236'; ctx.fillRect(s.x - 44 * f, s.y - 10 * f, 88 * f, 8 * f);
};
RL.drawPerson = function (ctx, x, y, f, cloak, hat, walkPhase, face) {
  ctx.fillStyle = 'rgba(20,40,38,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 3 * f, 17 * f, 6 * f, 0, 0, 7); ctx.fill();
  const step = Math.sin(walkPhase) * 7 * f;
  ctx.strokeStyle = '#263849'; ctx.lineWidth = 6 * f; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y - 16 * f); ctx.lineTo(x - 6 * f + step, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 16 * f); ctx.lineTo(x + 6 * f - step, y); ctx.stroke();
  ctx.fillStyle = cloak; /* flowing cloak, the vermilion hero silhouette */
  ctx.beginPath(); ctx.moveTo(x - 15 * f, y - 8 * f); ctx.quadraticCurveTo(x - 19 * f, y - 42 * f, x, y - 50 * f);
  ctx.quadraticCurveTo(x + 19 * f, y - 42 * f, x + 15 * f, y - 8 * f);
  ctx.quadraticCurveTo(x, y - 2 * f, x - 15 * f, y - 8 * f); ctx.fill();
  ctx.fillStyle = '#F4C95D'; ctx.fillRect(x - 11 * f, y - 34 * f, 22 * f, 6 * f);
  ctx.fillStyle = '#E8B48C'; ctx.beginPath(); ctx.arc(x, y - 56 * f, 10 * f, 0, 7); ctx.fill();
  ctx.fillStyle = hat;
  ctx.beginPath(); ctx.ellipse(x, y - 63 * f, 19 * f, 6 * f, face * 0.08, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y - 67 * f, 10 * f, 6 * f, 0, 0, 7); ctx.fill();
};
RL.drawKiteDiamond = function (ctx, x, y, f, tilt) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  ctx.fillStyle = '#E04F33';
  ctx.beginPath(); ctx.moveTo(0, -34 * f); ctx.lineTo(26 * f, 0); ctx.lineTo(0, 42 * f); ctx.lineTo(-26 * f, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#F4C95D';
  ctx.beginPath(); ctx.moveTo(0, -34 * f); ctx.lineTo(26 * f, 0); ctx.lineTo(0, 0); ctx.lineTo(-26 * f, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(38,56,73,0.7)'; ctx.lineWidth = 2 * f;
  ctx.beginPath(); ctx.moveTo(0, -34 * f); ctx.lineTo(0, 42 * f); ctx.moveTo(-26 * f, 0); ctx.lineTo(26 * f, 0); ctx.stroke();
  ctx.restore();
};
RL.drawRaft = function (ctx, S, x, y, ang, t) {
  const s = RL.toScreen(S, x, y), f = RL.figureScale(S) * 1.15 * (S.shot === 'cover' ? 1.5 : 1);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath(); ctx.ellipse(s.x - Math.cos(ang) * 34 * f, s.y - Math.sin(ang) * 20 * f + 8 * f, 40 * f, 11 * f, ang * 0.4, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(ang * 0.35);
  for (let i = -2; i <= 2; i++) {
    ctx.fillStyle = i % 2 ? '#8A6A48' : '#75552F';
    RL.roundRect(ctx, -46 * f, i * 11 * f - 5 * f, 92 * f, 10 * f, 5 * f); ctx.fill();
  }
  ctx.strokeStyle = '#4A3A2A'; ctx.lineWidth = 5 * f;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -86 * f); ctx.stroke();
  const belly = 14 * f + Math.abs(S.wind.dx) * 16 * f;
  ctx.fillStyle = '#E04F33'; /* big vermilion triangle sail */
  ctx.beginPath(); ctx.moveTo(2 * f, -86 * f);
  ctx.quadraticCurveTo((34 * f + belly), -48 * f, 40 * f, -8 * f);
  ctx.lineTo(2 * f, -8 * f); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#F4C95D';
  ctx.beginPath(); ctx.moveTo(2 * f, -86 * f); ctx.quadraticCurveTo(20 * f, -60 * f, 24 * f, -34 * f); ctx.lineTo(2 * f, -34 * f); ctx.closePath(); ctx.fill();
  ctx.restore();
};
RL.drawTramCar = function (ctx, S, x, y, ang) {
  const s = RL.toScreen(S, x, y), f = RL.figureScale(S) * 1.2;
  ctx.fillStyle = 'rgba(20,40,38,0.35)';
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 12 * f, 58 * f, 12 * f, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(RL.clamp(ang, -0.5, 0.5) * 0.45);
  ctx.fillStyle = '#1F4A44'; RL.roundRect(ctx, -56 * f, -46 * f, 112 * f, 48 * f, 9 * f); ctx.fill();
  ctx.fillStyle = '#FFF3D6'; RL.roundRect(ctx, -56 * f, -46 * f, 112 * f, 20 * f, 9 * f); ctx.fill();
  ctx.fillStyle = '#E04F33'; RL.roundRect(ctx, -60 * f, -58 * f, 120 * f, 15 * f, 7 * f); ctx.fill();
  ctx.fillStyle = '#F4C95D';
  for (let i = 0; i < 5; i++) ctx.fillRect((-46 + i * 21) * f, -40 * f, 15 * f, 13 * f);
  ctx.fillStyle = '#263849';
  for (const wx of [-36, 36]) { ctx.beginPath(); ctx.arc(wx * f, 6 * f, 10 * f, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#8A949A';   /* steel bogies riding the rails */
  for (const wx of [-36, 36]) ctx.fillRect((wx - 13) * f, 0, 26 * f, 6 * f);
  ctx.fillStyle = 'rgba(255,217,138,0.5)';   /* headlamp glow */
  ctx.beginPath(); ctx.arc(58 * f, -22 * f, 13 * f, 0, 7); ctx.fill();
  ctx.fillStyle = '#FFD98A'; ctx.beginPath(); ctx.arc(57 * f, -22 * f, 5.5 * f, 0, 7); ctx.fill();
  ctx.strokeStyle = '#263849'; ctx.lineWidth = 3 * f;
  ctx.beginPath(); ctx.moveTo(-14 * f, -58 * f); ctx.lineTo(0, -76 * f); ctx.lineTo(16 * f, -58 * f); ctx.stroke();
  ctx.strokeStyle = '#F4C95D'; ctx.lineWidth = 3.4 * f;   /* pantograph shoe on the wire */
  ctx.beginPath(); ctx.moveTo(-13 * f, -77 * f); ctx.lineTo(15 * f, -77 * f); ctx.stroke();
  ctx.restore();
  RL.labelPill(ctx, s.x, s.y + 40 * f, 'TRAM', Math.max(13, 15 * f), 'rgba(31,74,68,0.92)', '#FFF3D6');
};
RL.drawRouteInWorld = function (ctx, S, t) {
  if (!S.route || S.route.pts.length < 2) return;
  /* A fat gold ribbon with a dark casing: the planned route is the first
     thing the eye follows across the valley, even at thumbnail size. */
  ctx.lineDashOffset = -t * 52;
  RL.strokeWorldPath(ctx, S, S.route.pts, 15, 'rgba(29,43,51,0.85)', [30, 17]);
  RL.strokeWorldPath(ctx, S, S.route.pts, 9.5, '#F4C95D', [30, 17]);
  RL.strokeWorldPath(ctx, S, S.route.pts, 3.5, '#FFF3D6', [30, 17]);
  ctx.lineDashOffset = 0;
  const start = RL.toScreen(S, S.route.pts[0][0], S.route.pts[0][1]);
  ctx.strokeStyle = '#F4C95D'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(start.x, start.y + 4, 26, 10, 0, 0, 7); ctx.stroke();
  const end = S.route.pts[S.route.pts.length - 1], s = RL.toScreen(S, end[0], end[1]);
  const bob = Math.sin(t * 3.2) * 4;
  ctx.fillStyle = 'rgba(224,79,51,0.30)';
  ctx.beginPath(); ctx.arc(s.x, s.y - 40 + bob, 30, 0, 7); ctx.fill();
  ctx.fillStyle = '#E04F33'; ctx.beginPath(); ctx.arc(s.x, s.y - 40 + bob, 19, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(s.x - 12, s.y - 26 + bob); ctx.lineTo(s.x + 12, s.y - 26 + bob);
  ctx.lineTo(s.x, s.y - 4 + bob); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#FFF3D6'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(s.x, s.y - 40 + bob, 19, 0, 7); ctx.stroke();
  ctx.fillStyle = '#FFF3D6'; ctx.beginPath(); ctx.arc(s.x, s.y - 40 + bob, 8, 0, 7); ctx.fill();
  if (S.route.label) RL.labelPill(ctx, s.x - 72, s.y - 66 + bob, S.route.label, 16, 'rgba(224,79,51,0.94)');
};
RL.drawWorld = function (ctx, S, t) {
  RL.drawValleyGround(ctx, S);
  RL.drawLayeredHorizon(ctx, S, t);
  RL.drawPatchworkFields(ctx, S);
  RL.drawMirrorTerraces(ctx, S, t);
  RL.drawSaltPans(ctx, S);
  for (const path of RL.PATHS) {
    RL.strokeWorldPath(ctx, S, path, Math.max(3, 24 * S.cam.zoom), 'rgba(110,82,54,0.55)');
    RL.strokeWorldPath(ctx, S, path, Math.max(2.4, 17 * S.cam.zoom), 'rgba(224,198,150,0.95)');
    RL.strokeWorldPath(ctx, S, path, Math.max(1.2, 3 * S.cam.zoom), 'rgba(255,243,214,0.6)', [14 * S.cam.zoom, 18 * S.cam.zoom]);
  }
  RL.drawRiverAndFlood(ctx, S, t);
  RL.drawGroundLife(ctx, S, t);
  RL.drawRiverBoats(ctx, S, t);
  RL.drawTramBridgeAndLine(ctx, S);
  RL.drawSailMountain(ctx, S, t);
  RL.drawSevenFalls(ctx, S, t);
  RL.drawWindTower(ctx, S, t);
  for (const dock of RL.DOCKS) RL.drawDock(ctx, S, dock);
  /* Depth-sorted solid things: houses, trees, bamboo, sluices, people. */
  const solids = [];
  for (const h of S.deco.houses) solids.push({ y: h.y, draw: () => RL.drawExtrudedHouse(ctx, S, h) });
  for (const st of S.deco.stalls) solids.push({ y: st.y, draw: () => {
    const s = RL.toScreen(S, st.x, st.y), f = RL.figureScale(S);
    ctx.fillStyle = 'rgba(20,40,38,0.28)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y + 2 * f, 20 * f, 6 * f, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#8A6A48'; ctx.fillRect(s.x - 15 * f, s.y - 16 * f, 30 * f, 16 * f);
    ctx.fillStyle = '#F4C95D';   /* goods glowing on the counter */
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(s.x - 10 * f + i * 7 * f, s.y - 18 * f, 3.2 * f, 0, 7); ctx.fill(); }
    for (let i = 0; i < 4; i++) {   /* striped market canopy */
      ctx.fillStyle = i % 2 ? '#FFF3D6' : st.color;
      ctx.beginPath();
      ctx.moveTo(s.x - 20 * f + i * 10 * f, s.y - 17 * f);
      ctx.lineTo(s.x - 20 * f + (i + 1) * 10 * f, s.y - 17 * f);
      ctx.lineTo(s.x + (i - 1) * 4 * f, s.y - 36 * f);
      ctx.lineTo(s.x + (i - 2) * 4 * f, s.y - 36 * f);
      ctx.closePath(); ctx.fill();
    }
  }});
  for (const tr of S.deco.trees) solids.push({ y: tr.y, draw: () => RL.drawTree(ctx, S, tr, t) });
  for (const b of S.deco.bamboo) solids.push({ y: b.y, draw: () => RL.drawBamboo(ctx, S, b, t) });
  RL.SLUICES.forEach((sl, i) => solids.push({ y: sl.y + 30, draw: () => RL.drawSluiceGate(ctx, S, sl, S.opened[i], t) }));
  for (const npc of RL.NPCS) solids.push({ y: npc.y, draw: () => {
    const s = RL.toScreen(S, npc.x, npc.y), f = RL.figureScale(S);
    RL.drawPerson(ctx, s.x, s.y, f * 0.92, npc.color, '#C8A252', 0, 1);
    ctx.fillStyle = '#F4C95D'; ctx.beginPath(); ctx.arc(s.x + 20 * f, s.y - 72 * f, 9 * f, 0, 7); ctx.fill();
    ctx.fillStyle = '#263849'; ctx.font = '900 ' + Math.round(13 * f) + 'px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', s.x + 20 * f, s.y - 71 * f);
  }});
  solids.sort((a, b) => a.y - b.y).forEach(o => o.draw());
  RL.drawMarketLanterns(ctx, S, t);
  RL.drawCloudShadows(ctx, S, t);
  RL.drawRouteInWorld(ctx, S, t);
  /* Vehicles and hero above the sorted layer so they always read. */
  const tramPos = RL.tramPosition(S);
  RL.drawTramCar(ctx, S, tramPos.x, tramPos.y, tramPos.ang);
  if (S.mode !== 'raft') RL.drawRaft(ctx, S, S.raft.x, S.raft.y, S.raft.ang, t);
  RL.drawHero(ctx, S, t);
  /* Landmark name pills in the world. */
  for (const lm of RL.LANDMARKS) {
    const s = RL.toScreen(S, lm.x, lm.y);
    if (s.x < 40 || s.x > S.view.w - 40 || s.y < 30 || s.y > S.view.h + 90) continue;
    const lift = lm.kind === 'volcano' ? -38 : lm.kind === 'falls' ? 96 : lm.kind === 'tower' ? -34 : 58;
    let labelY = s.y - lift;
    if (labelY < 24 || labelY > S.view.h - 24) continue;
    let labelX = RL.clamp(s.x + (lm.kind === 'salt' ? -170 : 0), 96, S.view.w - 96);
    /* Keep name pills clear of the HUD panels and the minimap. */
    if (labelY < 150 && labelX < 660) labelY = 156;
    if (labelX > S.view.w - 310 && labelY > S.view.h - 250) { labelX = S.view.w - 430; labelY = Math.min(labelY, S.view.h - 262); }
    RL.labelPill(ctx, labelX, labelY, lm.name, S.cam.zoom < 0.55 ? 15 : 14);
  }
  for (const kp of RL.KITE_POINTS) {
    const s = RL.toScreen(S, kp.x, kp.y), f = RL.figureScale(S);
    if (s.x < -40 || s.x > S.view.w + 40 || s.y < -60 || s.y > S.view.h + 40) continue;
    RL.drawKiteDiamond(ctx, s.x + 26 * f, s.y - 74 * f, f * 0.62, Math.sin(t * 2 + kp.x) * 0.16);
    ctx.strokeStyle = 'rgba(255,243,214,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(s.x, s.y - 30 * f); ctx.lineTo(s.x + 26 * f, s.y - 48 * f); ctx.stroke();
  }
  if (S.dusk > 0) {
    const dg = ctx.createLinearGradient(0, 0, 0, S.view.h);
    dg.addColorStop(0, 'rgba(70,50,110,' + 0.24 * S.dusk + ')');
    dg.addColorStop(0.6, 'rgba(224,110,60,' + 0.14 * S.dusk + ')');
    dg.addColorStop(1, 'rgba(38,56,73,' + 0.18 * S.dusk + ')');
    ctx.fillStyle = dg; ctx.fillRect(0, 0, S.view.w, S.view.h);
  }
  RL.drawBirdFlock(ctx, S, t);
  RL.drawLeaningRain(ctx, S, t);
  RL.drawVignetteAndGrade(ctx, S);
};
RL.drawHero = function (ctx, S, t) {
  const p = S.player, s = RL.toScreen(S, p.x, p.y);
  /* Cover framing is wide, so the hero and kite read at 1.7x there. */
  const f = RL.figureScale(S) * 1.12 * (S.shot === 'cover' ? 1.7 : 1);
  if (S.mode === 'raft') {
    RL.drawRaft(ctx, S, p.x, p.y, S.raft.ang, t);
    RL.drawPerson(ctx, s.x - 32 * f, s.y - 4 * f, f * 0.95, '#E04F33', '#F4C95D', 0, p.face);
    return;
  }
  if (S.mode === 'tram') {
    RL.drawPerson(ctx, s.x, s.y - 30 * f, f * 0.8, '#E04F33', '#F4C95D', 0, p.face);
    return;
  }
  if (S.mode === 'kite') {
    const altPx = p.alt * f * 2.6;
    ctx.fillStyle = 'rgba(20,40,38,0.30)';
    ctx.beginPath(); ctx.ellipse(s.x + 26 * f, s.y + 8 * f, 30 * f, 9 * f, 0, 0, 7); ctx.fill();
    RL.drawKiteDiamond(ctx, s.x, s.y - altPx - 66 * f, f * 1.5, Math.sin(t * 2.4) * 0.14 + p.face * 0.1);
    ctx.strokeStyle = 'rgba(255,243,214,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s.x - 16 * f, s.y - altPx - 30 * f); ctx.lineTo(s.x, s.y - altPx - 58 * f);
    ctx.lineTo(s.x + 16 * f, s.y - altPx - 30 * f); ctx.stroke();
    RL.drawPerson(ctx, s.x, s.y - altPx, f, '#E04F33', '#F4C95D', t * 3, p.face);
    return;
  }
  const jumpY = p.jump > 0 ? Math.sin(p.jump * Math.PI) * 30 * f : 0;
  RL.drawPerson(ctx, s.x, s.y - jumpY, f, '#E04F33', '#F4C95D', p.walkPhase, p.face);
  /* The hero always carries the vermilion kite: a second pop of color. */
  const kx = s.x + (46 + S.wind.dx * 22) * f, ky = s.y - (118 + Math.sin(t * 2.2) * 7) * f;
  ctx.strokeStyle = 'rgba(255,243,214,0.85)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(s.x + 12 * f, s.y - 40 * f);
  ctx.quadraticCurveTo((s.x + kx) / 2, (s.y + ky) / 2 + 16 * f, kx, ky + 26 * f); ctx.stroke();
  RL.drawKiteDiamond(ctx, kx, ky, f * 0.92, Math.sin(t * 2.2) * 0.18 + S.wind.dx * 0.2);
};
