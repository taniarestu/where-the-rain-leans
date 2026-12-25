'use strict';
/* Heads-up display built for thumbnail reading: one big task line, a wind
   arrow that matches the leaning rain, a compass strip, stamina, the
   current way of crossing, banners, and the always-on minimap. */
RL.drawHud = function (ctx, S, t) {
  const opened = RL.openedCount(S);
  ctx.fillStyle = 'rgba(29,43,51,0.88)';
  RL.roundRect(ctx, 18, 16, 470, 112, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(244,201,93,0.9)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F4C95D'; ctx.font = '900 34px Georgia, serif';
  ctx.fillText('SLUICE ' + opened + '/6 · FLOOD ' + RL.formatClock(S.floodT), 38, 48);
  ctx.fillStyle = '#FFF3D6'; ctx.font = '700 18px Georgia, serif';
  ctx.fillText(S.finale ? 'All sluices open — Morning Market Town is safe'
    : 'Open 6 sluices before the flood reaches Morning Market Town', 38, 84);
  /* Stamina bar: empties while sprinting, hero slows when it is spent. */
  ctx.fillStyle = 'rgba(255,243,214,0.25)';
  RL.roundRect(ctx, 38, 104, 190, 13, 6); ctx.fill();
  ctx.fillStyle = S.player.stamina < 0.2 ? '#E04F33' : '#7FC98F';
  if (S.player.stamina > 0.01) { RL.roundRect(ctx, 38, 104, 190 * S.player.stamina, 13, 6); ctx.fill(); }
  ctx.fillStyle = '#FFF3D6'; ctx.font = '900 14px Georgia, serif';
  ctx.fillText(S.player.stamina < 0.2 ? 'STAMINA SPENT — slow!' : 'STAMINA', 238, 111);
  ctx.fillStyle = '#F4C95D'; ctx.font = '900 16px Georgia, serif'; ctx.textAlign = 'right';
  ctx.fillText(S.mode.toUpperCase() + ' · ways ' + S.ways.length + '/4', 470, 111);
  ctx.textAlign = 'left';
  /* Wind dial beside the task panel: arrow = direction rain leans. */
  RL.drawWindArrow(ctx, 566, 62, 34, S);
  ctx.fillStyle = 'rgba(29,43,51,0.82)';
  RL.roundRect(ctx, 518, 112, 96, 24, 8); ctx.fill();
  ctx.fillStyle = '#FFF3D6'; ctx.font = '900 14px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('turns ' + RL.formatClock(S.wind.timer), 566, 125);
  RL.drawCompassStrip(ctx, S);
  RL.drawMinimap(ctx, S);
  /* Controls reminder, small but always present. */
  ctx.fillStyle = 'rgba(29,43,51,0.78)';
  RL.roundRect(ctx, 18, S.view.h - 58, 560, 42, 11); ctx.fill();
  ctx.fillStyle = '#FFF3D6'; ctx.font = '700 16px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('WASD move · Shift sprint · Space hop · E use · M map · P pause · R restart', 34, S.view.h - 36);
  if (S.banner && S.time < S.banner.until) RL.drawBanner(ctx, S);
  const prompt = S.mapOpen || S.fail ? null : RL.currentInteraction(S);
  if (prompt && !S.shot) {
    ctx.font = '900 21px Georgia, serif';
    const w = ctx.measureText(prompt.label).width + 44;
    ctx.fillStyle = 'rgba(38,56,73,0.94)';
    RL.roundRect(ctx, (S.view.w - w) / 2, S.view.h - 118, w, 46, 13); ctx.fill();
    ctx.strokeStyle = '#F4C95D'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = '#FFF3D6'; ctx.textAlign = 'center';
    ctx.fillText(prompt.label, S.view.w / 2, S.view.h - 94);
  }
  if (S.paused) {
    ctx.fillStyle = 'rgba(20,34,48,0.62)'; ctx.fillRect(0, 0, S.view.w, S.view.h);
    ctx.fillStyle = '#FFF3D6'; ctx.font = '900 52px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('PAUSED', S.view.w / 2, S.view.h / 2 - 20);
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText('P or Esc to resume · M map · click MUTE for sound', S.view.w / 2, S.view.h / 2 + 30);
  }
};
RL.drawCompassStrip = function (ctx, S) {
  const w = 310, x = Math.min(S.view.w - w - 330, 648), y = 16;
  ctx.fillStyle = 'rgba(29,43,51,0.82)';
  RL.roundRect(ctx, x, y, w, 40, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(244,201,93,0.7)'; ctx.lineWidth = 2; ctx.stroke();
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  points.forEach((label, i) => {
    const px = x + 28 + i * ((w - 56) / 7);
    const isWind = RL.WIND_POINTS[S.wind.index] === label;
    ctx.fillStyle = isWind ? '#F4C95D' : 'rgba(255,243,214,0.75)';
    ctx.font = (isWind ? '900 20px' : '700 16px') + ' Georgia, serif';
    ctx.fillText(label, px, y + 21);
    if (isWind) {
      ctx.fillStyle = '#E04F33';
      ctx.beginPath(); ctx.moveTo(px - 8, y + 34); ctx.lineTo(px + 8, y + 34); ctx.lineTo(px, y + 26);
      ctx.closePath(); ctx.fill();
    }
  });
};
RL.drawBanner = function (ctx, S) {
  ctx.font = '900 27px Georgia, serif';
  const w = Math.min(S.view.w - 80, ctx.measureText(S.banner.text).width + 56);
  const x = (S.view.w - w) / 2, y = 148;
  ctx.fillStyle = 'rgba(224,79,51,0.94)';
  RL.roundRect(ctx, x, y, w, 54, 14); ctx.fill();
  ctx.strokeStyle = '#FFF3D6'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#FFF3D6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(S.banner.text, S.view.w / 2, y + 28);
};
