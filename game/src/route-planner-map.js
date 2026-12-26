'use strict';
/* Parchment map of the whole valley (open from the start, contours and all)
   plus a route planner: click a destination and the gold dashed route is
   drawn on the map, the minimap and the world itself, with the fastest way
   to cross right now, given the wind and the river. */
RL.planRouteTo = function (S, destX, destY, label) {
  const p = S.player;
  const midX = (p.x + destX) / 2, midY = (p.y + destY) / 2;
  const bend = RL.clamp(RL.dist(p.x, p.y, destX, destY) * 0.16, 0, 260);
  const ang = Math.atan2(destY - p.y, destX - p.x) + Math.PI / 2;
  S.route = {
    pts: [[p.x, p.y], [midX + Math.cos(ang) * bend * 0.4, midY + Math.sin(ang) * bend * 0.4], [destX, destY]],
    label: label || 'your mark'
  };
  S.route.estimate = RL.estimateFastestWay(S, destX, destY);
  RL.showBanner(S, 'ROUTE to ' + S.route.label + ' — fastest: ' + S.route.estimate, 3.6);
  return S.route;
};
RL.estimateFastestWay = function (S, destX, destY) {
  const p = S.player, d = RL.dist(p.x, p.y, destX, destY);
  const heading = Math.atan2(destY - p.y, destX - p.x);
  const wind = RL.windHelp(S, heading);
  const options = [
    { name: 'on foot', seconds: d / 300 },
    { name: 'by raft' + (wind > 0.4 ? ' with the wind in the sail' : ' riding the current'),
      seconds: (RL.distanceToRiver(destX, destY) < 260 ? d / (330 + 150 * Math.max(0, wind)) : 1e9) },
    { name: 'by tram across the gorge', seconds: (destX > 2200 && p.x < 2200) || (destX < 2200 && p.x > 2200) ? d / 520 + 25 : 1e9 },
    { name: 'by kite' + (wind > 0.45 ? ' in the downwind lane' : ' (wind is against you)'),
      seconds: d / (360 + 190 * Math.max(0, wind)) + 30 }
  ];
  options.sort((a, b) => a.seconds - b.seconds);
  const best = options[0];
  return best.name + ' · about ' + Math.max(1, Math.round(best.seconds / 12)) / 5 + ' min';
};
RL.mapTransform = function (S, rect) {
  /* The parchment stretches the valley to fill the sheet; topology, river,
     flood line and route stay true, and clicks invert the same transform. */
  const sx = rect.w / RL.WORLD.w, sy = rect.h / RL.WORLD.h;
  return { scale: sy, sx, sy, ox: rect.x, oy: rect.y,
    toMap: (wx, wy) => ({ x: rect.x + wx * sx, y: rect.y + wy * sy }),
    toWorld: (mx, my) => ({ x: (mx - rect.x) / sx, y: (my - rect.y) / sy }) };
};
RL.drawValleySilhouette = function (ctx, S, rect, parchment) {
  const m = RL.mapTransform(S, rect);
  ctx.save();
  RL.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 16); ctx.clip();
  const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (parchment) { g.addColorStop(0, '#EFE0B2'); g.addColorStop(0.55, '#E2D096'); g.addColorStop(1, '#D3BC7E'); }
  else { g.addColorStop(0, 'rgba(82,122,104,0.94)'); g.addColorStop(1, 'rgba(38,56,73,0.95)'); }
  ctx.fillStyle = g; ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  /* Coloured terrain on the parchment: the same patchwork fields as the
     world, forest masses and meadow washes, so the map matches the land. */
  ctx.globalAlpha = parchment ? 0.78 : 0.65;
  for (const f of RL.buildValleyLife().fields) {
    const c = m.toMap(f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(f.rot);
    ctx.fillRect(-f.w * m.sx / 2, -f.h * m.sy / 2, f.w * m.sx, f.h * m.sy);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  const forests = [[500, 1880, 300, 250], [2750, 620, 420, 300], [420, 900, 330, 420],
    [2350, 2250, 520, 260], [1250, 520, 380, 240], [3050, 1350, 300, 380]];
  for (const [fx, fy, frx, fry] of forests) {
    const p = m.toMap(fx, fy);
    ctx.fillStyle = parchment ? 'rgba(62,102,74,0.34)' : 'rgba(39,64,59,0.7)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, frx * 0.82 * m.sx, fry * 0.82 * m.sy, 0.25, 0, 7); ctx.fill();
    ctx.fillStyle = parchment ? 'rgba(39,64,59,0.45)' : 'rgba(82,122,104,0.8)';
    for (let i = 0; i < 7; i++) {
      const tx = p.x + Math.sin(i * 2.7 + fx) * frx * m.sx * 0.62;
      const ty = p.y + Math.cos(i * 3.1 + fy) * fry * m.sy * 0.55;
      const tr = Math.max(3, 42 * m.scale);
      ctx.beginPath(); ctx.moveTo(tx, ty - tr); ctx.lineTo(tx + tr * 0.75, ty + tr * 0.6);
      ctx.lineTo(tx - tr * 0.75, ty + tr * 0.6); ctx.closePath(); ctx.fill();
    }
  }
  /* Elevation contours around the mountain, terraces and tower hill. */
  ctx.strokeStyle = parchment ? 'rgba(140,110,64,0.55)' : 'rgba(255,243,214,0.35)';
  ctx.lineWidth = 1.4;
  for (const c of [[900, 380, 520], [2920, 540, 360], [2540, 1060, 330]]) {
    for (let i = 1; i <= 4; i++) {
      const p = m.toMap(c[0], c[1]);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, c[2] * m.sx * i / 4, c[2] * 0.66 * m.sy * i / 4, -0.2, 0, 7); ctx.stroke();
    }
  }
  const terra = m.toMap(640, 1060);
  /* Same open arc sectors as the world terraces, centres stepping uphill. */
  ctx.strokeStyle = parchment ? 'rgba(74,107,98,0.8)' : 'rgba(169,198,207,0.95)';
  ctx.lineCap = 'round';
  for (let i = 5; i >= 1; i--) {
    ctx.lineWidth = Math.max(1.6, 30 * m.scale);
    ctx.beginPath();
    ctx.ellipse(terra.x - (5 - i) * 26 * m.sx, terra.y - (5 - i) * 18 * m.sy,
      i * 88 * m.sx, i * 58 * m.sy, -0.1, 2.4 + (i % 3) * 0.2, 5.95 - (i % 4) * 0.14);
    ctx.stroke();
  }
  const salt = m.toMap(2860, 1980);
  const saltColors = ['#E8D9B8', '#C8A252', '#B86E58', '#CBE6EC'];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
    ctx.fillStyle = saltColors[(r * 5 + c) % saltColors.length];
    ctx.globalAlpha = parchment ? 0.85 : 0.9;
    ctx.fillRect(salt.x - 200 * m.sx + c * 80 * m.sx, salt.y - 130 * m.sy + r * 65 * m.sy,
      74 * m.sx, 59 * m.sy);
  }
  ctx.globalAlpha = 1;
  const sail = m.toMap(900, 340);
  ctx.fillStyle = parchment ? '#7A6A4E' : '#8FA8B2';   /* shaded west face */
  ctx.beginPath(); ctx.moveTo(sail.x - 170 * m.sx, sail.y + 120 * m.sy);
  ctx.lineTo(sail.x, sail.y - 170 * m.sy); ctx.lineTo(sail.x, sail.y + 120 * m.sy);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = parchment ? '#A08A64' : '#CBE6EC';   /* lit east face */
  ctx.beginPath(); ctx.moveTo(sail.x, sail.y - 170 * m.sy);
  ctx.lineTo(sail.x + 170 * m.sx, sail.y + 120 * m.sy); ctx.lineTo(sail.x, sail.y + 120 * m.sy);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#FFF8E4';                            /* pale summit */
  ctx.beginPath(); ctx.moveTo(sail.x - 42 * m.sx, sail.y - 92 * m.sy);
  ctx.lineTo(sail.x, sail.y - 170 * m.sy); ctx.lineTo(sail.x + 42 * m.sx, sail.y - 92 * m.sy);
  ctx.lineTo(sail.x, sail.y - 66 * m.sy); ctx.closePath(); ctx.fill();
  for (const line of [RL.RIVER, RL.BRANCH]) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    line.forEach((pt, i) => { const p = m.toMap(pt[0], pt[1]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.strokeStyle = parchment ? '#3E7492' : '#5E93A8';
    ctx.lineWidth = Math.max(3.5, 58 * m.scale); ctx.stroke();
    ctx.beginPath();
    line.forEach((pt, i) => { const p = m.toMap(pt[0], pt[1]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.strokeStyle = parchment ? '#8FC3D4' : '#CBE6EC';
    ctx.lineWidth = Math.max(1.8, 30 * m.scale); ctx.stroke();
  }
  /* Dirt paths, then the tram railway with its two stations. */
  ctx.strokeStyle = parchment ? 'rgba(150,118,74,0.75)' : 'rgba(224,198,150,0.65)';
  ctx.lineWidth = Math.max(1.2, 7 * m.scale); ctx.setLineDash([5, 4]);
  for (const path of RL.PATHS) {
    ctx.beginPath();
    path.forEach((pt, i) => { const p = m.toMap(pt[0], pt[1]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.beginPath();
  RL.TRAM_LINE.forEach((pt, i) => { const p = m.toMap(pt[0], pt[1]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
  ctx.strokeStyle = parchment ? '#5E4630' : '#FFF3D6';
  ctx.lineWidth = Math.max(2.4, 13 * m.scale); ctx.stroke();
  ctx.beginPath();
  RL.TRAM_LINE.forEach((pt, i) => { const p = m.toMap(pt[0], pt[1]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
  ctx.strokeStyle = parchment ? '#B86E58' : '#F4C95D';
  ctx.lineWidth = Math.max(1.6, 7 * m.scale); ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);
  for (const st of RL.STATIONS) {
    const p = m.toMap(st.x, st.y), r = Math.max(4, 20 * m.scale);
    ctx.fillStyle = '#B86E58'; ctx.fillRect(p.x - r, p.y - r * 0.7, r * 2, r * 1.4);
    ctx.fillStyle = '#263849';
    ctx.beginPath(); ctx.moveTo(p.x - r * 1.2, p.y - r * 0.7); ctx.lineTo(p.x, p.y - r * 1.7);
    ctx.lineTo(p.x + r * 1.2, p.y - r * 0.7); ctx.closePath(); ctx.fill();
  }
  /* Blue flood line advancing on the town. */
  const fy = RL.floodFrontY(S), fa = m.toMap(1050, fy), fb = m.toMap(2650, fy);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(5, 22 * m.scale); ctx.setLineDash([15, 9]);
  ctx.beginPath(); ctx.moveTo(fa.x, fa.y); ctx.lineTo(fb.x, fb.y); ctx.stroke();
  ctx.strokeStyle = '#1D6FB8'; ctx.lineWidth = Math.max(3.6, 15 * m.scale);
  ctx.beginPath(); ctx.moveTo(fa.x, fa.y); ctx.lineTo(fb.x, fb.y); ctx.stroke(); ctx.setLineDash([]);
  if (S.route && S.route.pts.length > 1) {
    const traceRoute = () => {
      ctx.beginPath();
      S.route.pts.forEach((pt, i) => { const p = m.toMap(pt[0], pt[1]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    traceRoute();
    ctx.strokeStyle = 'rgba(29,43,51,0.9)'; ctx.lineWidth = Math.max(7.5, 24 * m.scale);
    ctx.setLineDash([15, 10]); ctx.stroke();
    traceRoute();
    ctx.strokeStyle = '#F4C95D'; ctx.lineWidth = Math.max(5, 15 * m.scale);
    ctx.stroke(); ctx.setLineDash([]);
    const end = S.route.pts[S.route.pts.length - 1], ep = m.toMap(end[0], end[1]);
    ctx.fillStyle = '#E04F33'; ctx.beginPath(); ctx.arc(ep.x, ep.y, Math.max(5, 22 * m.scale), 0, 7); ctx.fill();
    ctx.fillStyle = '#FFF3D6'; ctx.beginPath(); ctx.arc(ep.x, ep.y, Math.max(2.4, 9 * m.scale), 0, 7); ctx.fill();
  }
  RL.SLUICES.forEach((sl, i) => {
    const p = m.toMap(sl.x, sl.y);
    ctx.fillStyle = S.opened[i] ? '#4A9A6B' : '#F4C95D';
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(5, 26 * m.scale), 0, 7); ctx.fill();
    ctx.strokeStyle = '#263849'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#263849'; ctx.font = '900 ' + Math.max(9, Math.round(30 * m.scale)) + 'px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(S.opened[i] ? '✓' : String(i + 1), p.x, p.y);
  });
  const town = m.toMap(1780, 1760);
  /* A cluster of tiny roofed houses so the town reads as a town. */
  const roofColors = ['#B86E58', '#C8A252', '#E04F33', '#4A6B62'];
  for (let i = 0; i < 14; i++) {
    const hx = town.x + Math.sin(i * 2.39) * 120 * m.sx + (i % 4 - 1.5) * 44 * m.sx;
    const hy = town.y + Math.cos(i * 1.71) * 80 * m.sy + (Math.floor(i / 4) - 1.5) * 40 * m.sy;
    const hw = Math.max(9, 44 * m.sx), hh = Math.max(7, 34 * m.sy);
    ctx.fillStyle = parchment ? '#FFF3D6' : '#E9DCC0';
    ctx.fillRect(hx - hw / 2, hy - hh / 2, hw, hh);
    ctx.fillStyle = roofColors[i % roofColors.length];
    ctx.beginPath(); ctx.moveTo(hx - hw * 0.62, hy - hh / 2); ctx.lineTo(hx, hy - hh * 1.15);
    ctx.lineTo(hx + hw * 0.62, hy - hh / 2); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#E04F33';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 11 : 24) * Math.max(m.scale, 0.24);
    const px = town.x + Math.cos(ang) * r, py = town.y + Math.sin(ang) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  const hero = m.toMap(S.player.x, S.player.y);
  ctx.fillStyle = '#E04F33'; ctx.beginPath(); ctx.arc(hero.x, hero.y, Math.max(5, 24 * m.scale), 0, 7); ctx.fill();
  ctx.strokeStyle = '#FFF3D6'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = parchment ? '#8A6A3A' : 'rgba(244,201,93,0.85)';
  ctx.lineWidth = parchment ? 4 : 2.5;
  RL.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 16); ctx.stroke();
  return m;
};
RL.drawFullMap = function (ctx, S) {
  ctx.fillStyle = 'rgba(20,34,48,0.66)'; ctx.fillRect(0, 0, S.view.w, S.view.h);
  const rect = { x: 46, y: 30, w: S.view.w - 92, h: S.view.h - 60 };
  ctx.fillStyle = '#F0DFB4';
  RL.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 16); ctx.fill();
  ctx.strokeStyle = '#8A6A3A'; ctx.lineWidth = 4; ctx.stroke();
  const worldRect = { x: rect.x + 14, y: rect.y + 62, w: rect.w - 28, h: rect.h - 168 };
  const m = RL.drawValleySilhouette(ctx, S, worldRect, true);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#4A3820'; ctx.font = '900 30px Georgia, serif';
  ctx.fillText('WHERE THE RAIN LEANS — one monsoon valley', S.view.w / 2, rect.y + 26);
  ctx.font = '700 16px Georgia, serif'; ctx.fillStyle = '#6E5236';
  ctx.fillText('Click anywhere to plan a gold route · M or Esc closes the map', S.view.w / 2, rect.y + 50);
  /* Hand-placed label offsets so no two names collide on the sheet. */
  const labelOffsets = {
    sail: [-128, -38], falls: [86, -26], mirror: [0, -30], bamboo: [10, -34],
    town: [0, -52], bridge: [0, -40], tower: [0, -44], salt: [-16, 44], delta: [44, -34]
  };
  for (const lm of RL.LANDMARKS) {
    const p = m.toMap(lm.x, lm.y);
    const off = labelOffsets[lm.id] || [0, -30];
    const lx = RL.clamp(p.x + off[0], rect.x + 110, rect.x + rect.w - 110);
    const ly = p.y + off[1];
    const visited = S.visited.includes(lm.id);
    ctx.font = '900 17px Georgia, serif';
    const w = ctx.measureText((visited ? '✓ ' : '') + lm.name).width + 16;
    ctx.strokeStyle = 'rgba(110,82,54,0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(lx, ly + (off[1] < 0 ? 14 : -14)); ctx.stroke();
    ctx.fillStyle = 'rgba(255,248,228,0.94)';
    RL.roundRect(ctx, lx - w / 2, ly - 14, w, 28, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(110,82,54,0.7)'; ctx.stroke();
    ctx.fillStyle = '#3A2C18';
    ctx.fillText((visited ? '✓ ' : '') + lm.name, lx, ly);
  }
  const fy = RL.floodFrontY(S), fp = m.toMap(2650, fy);
  ctx.fillStyle = '#1D5E96'; ctx.font = '900 18px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('FLOOD LINE → town in ' + RL.formatClock(S.floodT), fp.x - 250, fp.y - 18);
  /* Quest panel and four-ways legend along the bottom of the parchment. */
  const panelY = rect.y + rect.h - 86;
  ctx.fillStyle = 'rgba(38,56,73,0.92)';
  RL.roundRect(ctx, rect.x + 18, panelY, rect.w - 36, 68, 12); ctx.fill();
  ctx.textAlign = 'left'; ctx.fillStyle = '#F4C95D'; ctx.font = '900 21px Georgia, serif';
  ctx.fillText('QUEST ' + RL.openedCount(S) + '/6 sluices open', rect.x + 38, panelY + 24);
  ctx.fillStyle = '#FFF3D6'; ctx.font = '700 17px Georgia, serif';
  const routeText = S.route ? 'Route to ' + S.route.label + ' — fastest: ' + S.route.estimate
    : 'Open every numbered sluice before the blue line reaches the red star town.';
  ctx.fillText(routeText, rect.x + 38, panelY + 50);
  ctx.textAlign = 'right'; ctx.font = '900 19px Georgia, serif'; ctx.fillStyle = '#F4C95D';
  ctx.fillText('FOOT · RAFT · TRAM · KITE', rect.x + rect.w - 38, panelY + 24);
  ctx.font = '700 16px Georgia, serif'; ctx.fillStyle = '#FFF3D6';
  ctx.fillText('ways crossed ' + S.ways.length + '/4 · landmarks ' + S.visited.length + '/9', rect.x + rect.w - 38, panelY + 50);
  S.mapRect = worldRect;
};
RL.drawMinimap = function (ctx, S) {
  const rect = { x: S.view.w - 286, y: S.view.h - 222, w: 262, h: 198 };
  RL.drawValleySilhouette(ctx, S, rect, false);
  ctx.fillStyle = 'rgba(38,56,73,0.85)';
  RL.roundRect(ctx, rect.x + 8, rect.y + 8, 118, 26, 8); ctx.fill();
  ctx.fillStyle = '#FFF3D6'; ctx.font = '900 15px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('MAP · M', rect.x + 67, rect.y + 22);
  S.minimapRect = rect;
};
