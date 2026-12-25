'use strict';
/* Two static neighbours who mark the town and the dock. Their short request
   bubbles teach the systems in-world: sluices, tram, wind, raft current. */
RL.talkToNpc = function (S, npc) {
  const index = RL.NPCS.indexOf(npc);
  S.npcTalk = { index, line: (S.npcTalk && S.npcTalk.index === index ? S.npcTalk.line + 1 : 0) % npc.lines.length,
    until: S.time + 6 };
  if (RL.audioJingle) RL.audioJingle();
  /* Talking also plans a helpful gold route to the nearest closed sluice. */
  const near = RL.nearestClosedSluice(S);
  if (near) RL.planRouteTo(S, near.sluice.x, near.sluice.y, near.sluice.name);
};
RL.drawNpcBubbles = function (ctx, S) {
  RL.NPCS.forEach((npc, i) => {
    const near = RL.dist(S.player.x, S.player.y, npc.x, npc.y) < 185 && !S.shot;
    const talking = S.npcTalk && S.npcTalk.index === i && S.time < S.npcTalk.until;
    if (!near && !talking) return;
    const s = RL.toScreen(S, npc.x, npc.y);
    if (s.x < -260 || s.x > S.view.w + 260 || s.y < -80 || s.y > S.view.h + 80) return;
    const text = talking ? npc.lines[S.npcTalk.line] : npc.lines[0];
    ctx.font = '700 16px Georgia, serif';
    const w = Math.min(360, ctx.measureText(text).width + 30);
    const x = RL.clamp(s.x - w / 2, 10, S.view.w - w - 10), y = Math.max(76, s.y - 182);
    ctx.fillStyle = 'rgba(255,248,228,0.96)';
    RL.roundRect(ctx, x, y, w, 82, 12); ctx.fill();
    ctx.strokeStyle = '#8A6A3A'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(s.x - 9, y + 82); ctx.lineTo(s.x + 9, y + 82); ctx.lineTo(s.x, y + 98);
    ctx.closePath(); ctx.fillStyle = 'rgba(255,248,228,0.96)'; ctx.fill();
    ctx.fillStyle = '#8A4A2A'; ctx.font = '900 13px Georgia, serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(npc.name.toUpperCase(), x + 14, y + 15);
    ctx.fillStyle = '#2E2418'; ctx.font = '700 15px Georgia, serif';
    RL.wrapTextLeft(ctx, text, x + 14, y + 37, w - 28, 19);
  });
};
RL.wrapTextLeft = function (ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' '); let line = '', yy = y, lines = 0;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy); line = word; yy += lineHeight;
      if (++lines >= 2) { line = ''; break; }
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
};
