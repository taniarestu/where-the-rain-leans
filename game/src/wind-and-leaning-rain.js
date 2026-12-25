'use strict';
/* The twist: monsoon wind turns to a new compass point every 90 seconds.
   Rain visibly leans with it, raft sails and kite lanes speed up downwind,
   and the HUD arrow + compass always show where the lean is heading. */
RL.WIND_POINTS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
RL.newWind = function () {
  return { index: 7, ang: -Math.PI / 4, dx: Math.SQRT1_2, dy: -Math.SQRT1_2, timer: 90, strength: 1 };
};
RL.turnWind = function (S, nextIndex) {
  S.wind.index = ((nextIndex % 8) + 8) % 8;
  S.wind.ang = S.wind.index * Math.PI / 4;
  S.wind.dx = Math.cos(S.wind.ang);
  S.wind.dy = Math.sin(S.wind.ang);
  S.wind.timer = 90;
  RL.showBanner(S, 'WIND TURNS ' + RL.WIND_POINTS[S.wind.index] + ' — rain, sails and kites lean ' + RL.WIND_POINTS[S.wind.index], 3.2);
  if (RL.audioWhoosh) RL.audioWhoosh();
};
RL.updateWind = function (S, dt) {
  if (S.shot) return;
  S.wind.timer -= dt;
  if (S.wind.timer <= 0) RL.turnWind(S, S.wind.index + 1 + Math.floor(Math.random() * 2));
};
/* How much the wind helps a heading: +1 dead downwind, -1 straight into it. */
RL.windHelp = function (S, headingAng) {
  return Math.cos(headingAng - S.wind.ang);
};
RL.makeRain = function () {
  const rnd = RL.seededRandom(777), drops = [];
  for (let i = 0; i < 240; i++) drops.push({ x: rnd(), y: rnd(), len: 12 + rnd() * 16, speed: 0.75 + rnd() * 0.6 });
  return drops;
};
RL.drawLeaningRain = function (ctx, S, t) {
  if (S.rainAmount <= 0.02) return;
  const leanX = S.wind.dx * 26, leanY = 34 + S.wind.dy * 10;
  ctx.strokeStyle = 'rgba(220,240,248,' + 0.52 * S.rainAmount + ')';
  ctx.lineWidth = 1.9; ctx.lineCap = 'round';
  ctx.beginPath();
  for (const d of S.rain) {
    const x = ((d.x + t * 0.05 * S.wind.dx * d.speed) % 1 + 1) % 1 * (S.view.w + 80) - 40;
    const y = ((d.y + t * 0.34 * d.speed) % 1) * (S.view.h + 60) - 30;
    ctx.moveTo(x, y);
    ctx.lineTo(x + leanX * d.len / 22, y + leanY * d.len / 22);
  }
  ctx.stroke();
  /* Puddle glints on the ground, stretched along the lean. */
  ctx.fillStyle = 'rgba(203,230,236,0.20)';
  const rnd = RL.seededRandom(4242);
  for (let i = 0; i < 26; i++) {
    const px = rnd() * S.view.w, py = S.view.h * 0.35 + rnd() * S.view.h * 0.62;
    ctx.beginPath(); ctx.ellipse(px, py, 16 + rnd() * 30, 4 + rnd() * 5, S.wind.dx * 0.25, 0, 7); ctx.fill();
  }
};
RL.drawWindArrow = function (ctx, x, y, r, S) {
  ctx.fillStyle = 'rgba(38,56,73,0.85)';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#F4C95D'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.save(); ctx.translate(x, y); ctx.rotate(S.wind.ang);
  ctx.fillStyle = '#F4C95D';
  ctx.beginPath(); ctx.moveTo(r * 0.72, 0); ctx.lineTo(-r * 0.3, -r * 0.34);
  ctx.lineTo(-r * 0.12, 0); ctx.lineTo(-r * 0.3, r * 0.34); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#FFF3D6'; ctx.font = '900 13px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(RL.WIND_POINTS[S.wind.index], x, y + r + 11);
};
