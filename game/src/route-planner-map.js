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
  if (parchment) { g.addColorStop(0, '#F0DFB4'); g.addColorStop(1, '#DEC794'); }
  else { g.addColorStop(0, 'rgba(74,107,98,0.92)'); g.addColorStop(1, 'rgba(38,56,73,0.94)'); }
  ctx.fillStyle = g; ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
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
  ctx.fillStyle = parchment ? 'rgba(184,110,88,0.65)' : 'rgba(200,162,82,0.75)';
  ctx.fillRect(salt.x - 190 * m.sx, salt.y - 120 * m.sy, 380 * m.sx, 240 * m.sy);
  const bamboo = m.toMap(500, 1880);
  ctx.fillStyle = parchment ? 'rgba(39,64,59,0.55)' : 'rgba(39,64,59,0.85)';
  ctx.beginPath(); ctx.ellipse(bamboo.x, bamboo.y, 230 * m.sx, 190 * m.sy, 0.3, 0, 7); ctx.fill();
  const sail = m.toMap(900, 340);
  ctx.fillStyle = parchment ? '#8A7A5E' : '#CBE6EC';
  ctx.beginPath(); ctx.moveTo(sail.x - 150 * m.sx, sail.y + 110 * m.sy);
  ctx.lineTo(sail.x, sail.y - 150 * m.sy); ctx.lineTo(sail.x + 150 * m.sx, sail.y + 110 * m.sy);
  ctx.closePath(); ctx.fill();
  for (const line of [RL.RIVER, RL.BRANCH]) {
    ctx.beginPath();
    line.forEach((pt, i) => { const p = m.toMap(pt[0], pt[1]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.strokeStyle = parchment ? '#4E86A0' : '#8FC3D4';
    ctx.lineWidth = Math.max(2.5, 46 * m.scale); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  }
  ctx.beginPath();
  RL.TRAM_LINE.forEach((pt, i) => { const p = m.toMap(pt[0], pt[1]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
  ctx.strokeStyle = parchment ? '#7A5A3A' : '#F4C95D';
  ctx.lineWidth = Math.max(1.6, 9 * m.scale); ctx.setLineDash([7, 5]); ctx.stroke(); ctx.setLineDash([]);
  /* Blue flood line advancing on the town. */
  const fy = RL.floodFrontY(S), fa = m.toMap(1050, fy), fb = m.toMap(2650, fy);
  ctx.strokeStyle = '#2E7FC2'; ctx.lineWidth = Math.max(3, 15 * m.scale); ctx.setLineDash([13, 8]);
  ctx.beginPath(); ctx.moveTo(fa.x, fa.y); ctx.lineTo(fb.x, fb.y); ctx.stroke(); ctx.setLineDash([]);
  if (S.route && S.route.pts.length > 1) {
    ctx.beginPath();
    S.route.pts.forEach((pt, i) => { const p = m.toMap(pt[0], pt[1]); i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    ctx.strokeStyle = '#B8860B'; ctx.lineWidth = Math.max(3, 13 * m.scale);
    ctx.setLineDash([11, 8]); ctx.stroke(); ctx.setLineDash([]);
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
  for (const lm of RL.LANDMARKS) {
    const p = m.toMap(lm.x, lm.y);
    const visited = S.visited.includes(lm.id);
    ctx.font = '900 17px Georgia, serif';
    const w = ctx.measureText((visited ? '✓ ' : '') + lm.name).width + 16;
    ctx.fillStyle = 'rgba(255,248,228,0.92)';
    RL.roundRect(ctx, p.x - w / 2, p.y - 34, w, 26, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(110,82,54,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#3A2C18';
    ctx.fillText((visited ? '✓ ' : '') + lm.name, p.x, p.y - 20);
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
