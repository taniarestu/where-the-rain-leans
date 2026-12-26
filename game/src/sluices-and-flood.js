'use strict';
/* The task: open 6 sluices in any order before the blue flood line reaches
   Morning Market Town. Every sluice is a checkpoint and buys time; running
   out of time gives an informative flood report, never a bare game over. */
RL.FLOOD_START_Y = 520;
RL.FLOOD_TOWN_Y = 1760;
RL.FLOOD_SECONDS = 600;
RL.openedCount = function (S) { return S.opened.filter(Boolean).length; };
RL.floodFrontY = function (S) {
  const k = 1 - RL.clamp(S.floodT / RL.FLOOD_SECONDS, 0, 1);
  return RL.lerp(RL.FLOOD_START_Y, RL.FLOOD_TOWN_Y, k);
};
RL.formatClock = function (seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
};
RL.showBanner = function (S, text, seconds) {
  S.banner = { text, until: S.time + (seconds || 3) };
};
RL.saveCheckpoint = function (S) {
  S.checkpoint = { x: S.player.x, y: S.player.y, opened: S.opened.slice(),
    floodT: Math.max(S.floodT, 210), visited: S.visited.slice(), ways: S.ways.slice() };
};
RL.openSluice = function (S, index) {
  if (S.opened[index]) return false;
  S.opened[index] = true;
  const n = RL.openedCount(S);
  S.floodT = Math.min(RL.FLOOD_SECONDS, S.floodT + 45);
  S.surgeAt = S.time;
  RL.saveCheckpoint(S);
  if (RL.audioSurge) RL.audioSurge();
  if (n >= 6) {
    S.finale = true; S.duskTarget = 1;
    RL.showBanner(S, 'ALL 6 SLUICES OPEN — the flood turns aside from Morning Market Town', 6);
    if (RL.audioJingle) RL.audioJingle();
  } else {
    RL.showBanner(S, 'SLUICE ' + n + '/6 OPEN — river shortcut open, flood slowed (+0:45)', 4);
  }
  RL.persistSave(S);
  return true;
};
RL.nearestClosedSluice = function (S) {
  let best = null;
  RL.SLUICES.forEach((sl, i) => {
    if (S.opened[i]) return;
    const d = RL.dist(S.player.x, S.player.y, sl.x, sl.y);
    if (!best || d < best.d) best = { sluice: sl, index: i, d };
  });
  return best;
};
RL.updateFlood = function (S, dt) {
  if (S.shot || S.finale || S.fail) return;
  S.floodT -= dt;
  S.elapsed += dt;
  if (S.floodT <= 0) {
    S.floodT = 0;
    const near = RL.nearestClosedSluice(S);
    S.fail = {
      flooded: 'Morning Market Town market square and the lower stalls',
      nearest: near ? near.sluice.name : 'none left',
      advice: near ? 'From your checkpoint, head for ' + near.sluice.name +
        ' first, then follow the gold route. The tram and a downwind kite beat walking.'
        : 'Every sluice was open — this should not happen.'
    };
    if (RL.audioSurge) RL.audioSurge();
  }
};
RL.retryFromCheckpoint = function (S) {
  const c = S.checkpoint;
  S.player.x = c.x; S.player.y = c.y; S.player.alt = 0;
  S.opened = c.opened.slice();
  S.floodT = Math.max(c.floodT, 240);
  S.visited = c.visited.slice(); S.ways = c.ways.slice();
  S.mode = 'foot'; S.fail = null; S.finale = false; S.duskTarget = 0;
  RL.showBanner(S, 'BACK AT YOUR CHECKPOINT — ' + RL.openedCount(S) + '/6 sluices open, flood ' + RL.formatClock(S.floodT), 3.4);
};
/* What the E key would do right now, also drawn as the on-screen prompt. */
RL.currentInteraction = function (S) {
  const p = S.player;
  if (S.mode === 'raft') {
    const dock = RL.DOCKS.find(d => RL.dist(p.x, p.y, d.x, d.y) < 190);
    return dock ? { label: 'E — step ashore at ' + dock.name, run: () => RL.leaveRaft(S) } : null;
  }
  if (S.mode === 'tram') {
    const st = RL.STATIONS.find(d => RL.dist(p.x, p.y, d.x, d.y) < 190);
    return st ? { label: 'E — step off at ' + st.name, run: () => RL.leaveTram(S) } : null;
  }
  if (S.mode !== 'foot') return null;
  for (let i = 0; i < RL.SLUICES.length; i++) {
    const sl = RL.SLUICES[i];
    if (!S.opened[i] && RL.dist(p.x, p.y, sl.x, sl.y) < 130)
      return { label: 'E — turn the wheel: open ' + sl.name, run: () => RL.openSluice(S, i) };
  }
  const kite = RL.KITE_POINTS.find(k => RL.dist(p.x, p.y, k.x, k.y) < 120);
  if (kite) return { label: 'E — launch kite glide from ' + kite.name, run: () => RL.launchKite(S, kite) };
  const station = RL.STATIONS.find(d => RL.dist(p.x, p.y, d.x, d.y) < 130);
  if (station) {
    const tramPos = RL.tramPosition(S);
    if (RL.dist(tramPos.x, tramPos.y, station.x, station.y) < 300)
      return { label: 'E — board the gorge tram', run: () => RL.boardTram(S) };
    return { label: 'The tram is crossing the gorge — it will be back soon', run: () => RL.showBanner(S, 'Wait on the platform — the tram loops back', 2.4) };
  }
  const dock = RL.DOCKS.find(d => RL.dist(p.x, p.y, d.x, d.y) < 130);
  if (dock) return { label: 'E — board the raft at ' + dock.name, run: () => RL.boardRaft(S) };
  const npc = RL.NPCS.find(n => RL.dist(p.x, p.y, n.x, n.y) < 110);
  if (npc) return { label: 'E — talk to ' + npc.name, run: () => RL.talkToNpc(S, npc) };
  return null;
};
RL.finaleRating = function (S) {
  const score = S.visited.length + S.ways.length * 2 + (S.floodT > 180 ? 3 : S.floodT > 60 ? 2 : 1);
  return score >= 18 ? 'S — Keeper of the Leaning Rain' :
         score >= 14 ? 'A — Friend of the Market Town' :
         score >= 10 ? 'B — Sluice Runner' : 'C — Still Dry, Just Barely';
};
RL.drawFailPanel = function (ctx, S) {
  if (!S.fail) return;
  const w = Math.min(760, S.view.w - 60), h = 340, x = (S.view.w - w) / 2, y = (S.view.h - h) / 2;
  ctx.fillStyle = 'rgba(20,34,48,0.72)'; ctx.fillRect(0, 0, S.view.w, S.view.h);
  ctx.fillStyle = '#F3E7C8'; RL.roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#263849'; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#263849'; ctx.font = '900 40px Georgia, serif';
  ctx.fillText('THE FLOOD REACHED THE TOWN', S.view.w / 2, y + 52);
  ctx.font = '700 21px Georgia, serif'; ctx.fillStyle = '#5A4632';
  ctx.fillText('What flooded: ' + S.fail.flooded, S.view.w / 2, y + 108);
  ctx.fillText('Sluices open: ' + RL.openedCount(S) + '/6 · Nearest closed sluice: ' + S.fail.nearest, S.view.w / 2, y + 146);
  ctx.font = '19px Georgia, serif';
  RL.wrapText(ctx, S.fail.advice, S.view.w / 2, y + 192, w - 90, 27);
  ctx.fillStyle = '#E04F33'; RL.roundRect(ctx, S.view.w / 2 - 235, y + h - 74, 470, 50, 12); ctx.fill();
  ctx.fillStyle = '#FFF3D6'; ctx.font = '900 22px Georgia, serif';
  ctx.fillText('RETRY FROM CHECKPOINT  (Enter)', S.view.w / 2, y + h - 48);
};
RL.drawFinalePanel = function (ctx, S) {
  if (!S.finale || S.finaleDismissed) return;
  /* Compact and translucent: the canal ring, the saved town and the
     kite stay visible above and through the panel. */
  const w = Math.min(730, S.view.w - 60), h = 188, x = (S.view.w - w) / 2, y = S.view.h - h - 18;
  ctx.fillStyle = 'rgba(29,43,51,0.76)'; RL.roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#F4C95D'; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F4C95D'; ctx.font = '900 36px Georgia, serif';
  ctx.fillText('THE TOWN STAYS DRY', S.view.w / 2, y + 34);
  ctx.fillStyle = '#FFF3D6'; ctx.font = '900 27px Georgia, serif';
  ctx.fillText('LANDMARKS ' + S.visited.length + '/9  ·  SLUICES 6/6  ·  WAYS CROSSED ' + S.ways.length + '/4', S.view.w / 2, y + 78);
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('Time ' + RL.formatClock(S.elapsed) + '  ·  Flood held back with ' + RL.formatClock(S.floodT) + ' to spare', S.view.w / 2, y + 112);
  ctx.fillStyle = '#F4C95D'; ctx.font = '900 26px Georgia, serif';
  ctx.fillText(RL.finaleRating(S), S.view.w / 2, y + 146);
  ctx.fillStyle = 'rgba(255,243,214,0.85)'; ctx.font = '16px Georgia, serif';
  ctx.fillText('Press Enter to keep exploring the valley', S.view.w / 2, y + 172);
};
RL.wrapText = function (ctx, text, cx, y, maxWidth, lineHeight) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) { ctx.fillText(line, cx, yy); line = word; yy += lineHeight; }
    else line = test;
  }
  if (line) ctx.fillText(line, cx, yy);
};
