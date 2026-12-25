'use strict';
/* Four ways to cross one valley: foot (sprint + stamina + hop), river raft
   (current + wind sail), gorge tram (always running, board at stations),
   and kite glide (launch high, ride the downwind lane, land anywhere). */
RL.MODES = ['foot', 'raft', 'tram', 'kite'];
RL.recordWayCrossed = function (S, mode) {
  if (!S.ways.includes(mode)) {
    S.ways.push(mode);
    if (mode !== 'foot') RL.showBanner(S, 'WAY CROSSED: ' + mode.toUpperCase() + '  (' + S.ways.length + '/4 ways)', 2.6);
  }
};
RL.tramPosition = function (S) {
  const pos = RL.polylinePointAt(RL.TRAM_LINE, S.tram.t);
  if (S.tram.dir < 0) pos.ang += Math.PI;
  return pos;
};
RL.updateTram = function (S, dt) {
  S.tram.t += S.tram.dir * dt * 0.07; /* about 14 seconds station to station */
  if (S.tram.t >= 1) { S.tram.t = 1; S.tram.dir = -1; if (RL.audioBell) RL.audioBell(); }
  if (S.tram.t <= 0) { S.tram.t = 0; S.tram.dir = 1; if (RL.audioBell) RL.audioBell(); }
  if (S.mode === 'tram') {
    const pos = RL.tramPosition(S);
    S.player.x = pos.x; S.player.y = pos.y;
  }
};
RL.inputVector = function (S) {
  const k = S.keys;
  let x = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0);
  let y = (k.s || k.arrowdown ? 1 : 0) - (k.w || k.arrowup ? 1 : 0);
  const len = Math.hypot(x, y);
  if (len > 0) { x /= len; y /= len; }
  return { x, y, moving: len > 0 };
};
RL.updateFoot = function (S, dt) {
  const p = S.player, v = RL.inputVector(S);
  const wantSprint = (S.keys.shift) && v.moving && p.stamina > 0.02;
  p.sprinting = wantSprint;
  if (wantSprint) p.stamina = Math.max(0, p.stamina - dt * 0.34);
  else p.stamina = Math.min(1, p.stamina + dt * (v.moving ? 0.10 : 0.22));
  const inWater = RL.distanceToRiver(p.x, p.y) < 52;
  let speed = wantSprint ? 415 : 262;
  if (p.stamina <= 0.02 && S.keys.shift) speed = 168; /* spent: clearly slower */
  if (inWater) speed *= 0.52;                        /* wading the shallows */
  if (v.moving) {
    p.x += v.x * speed * dt; p.y += v.y * speed * dt;
    p.face = v.x < -0.1 ? -1 : (v.x > 0.1 ? 1 : p.face);
    p.walkPhase += dt * (wantSprint ? 15 : 10);
    p.heading = Math.atan2(v.y, v.x);
  }
  if (p.jump > 0) p.jump = Math.max(0, p.jump - dt * 2.4);
  p.x = RL.clamp(p.x, 70, RL.WORLD.w - 70);
  p.y = RL.clamp(p.y, 330, RL.WORLD.h - 60);
};
RL.updateRaft = function (S, dt) {
  const p = S.player, v = RL.inputVector(S);
  const cur = RL.riverCurrentAt(p.x, p.y);
  const heading = v.moving ? Math.atan2(v.y, v.x) : S.raft.ang;
  const sailBoost = 1 + 0.85 * Math.max(0, RL.windHelp(S, heading));   /* downwind sail */
  const headwind = 1 - 0.35 * Math.max(0, -RL.windHelp(S, heading));
  const paddle = 235 * sailBoost * headwind;
  let nx = p.x + (v.x * paddle + cur.dx * 118) * dt;                    /* river current */
  let ny = p.y + (v.y * paddle + cur.dy * 118) * dt;
  if (RL.distanceToRiver(nx, ny) > 96) {                                /* stay in the channel */
    const snap = RL.riverCurrentAt(nx, ny);
    nx = RL.lerp(nx, snap.x, 0.55); ny = RL.lerp(ny, snap.y, 0.55);
  }
  p.x = RL.clamp(nx, 70, RL.WORLD.w - 70);
  p.y = RL.clamp(ny, 380, RL.WORLD.h - 50);
  if (v.moving) { S.raft.ang = heading; p.face = v.x < 0 ? -1 : 1; }
  S.raft.x = p.x; S.raft.y = p.y;
};
RL.updateKite = function (S, dt) {
  const p = S.player, v = RL.inputVector(S);
  let steer = 0;
  if (v.moving) {
    const want = Math.atan2(v.y, v.x);
    let diff = want - p.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    steer = RL.clamp(diff, -1.7 * dt, 1.7 * dt);
  } else if (S.mouse.down) {
    const s = RL.toScreen(S, p.x, p.y);
    const want = Math.atan2(S.mouse.y - s.y, S.mouse.x - s.x);
    let diff = want - p.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    steer = RL.clamp(diff, -1.7 * dt, 1.7 * dt);
  }
  p.heading += steer;
  const lift = RL.windHelp(S, p.heading);          /* downwind lane lifts the kite */
  const speed = 330 + 210 * Math.max(0, lift);
  p.alt += (lift > 0.45 ? 9.5 : -11) * dt;
  p.alt = Math.min(p.alt, 46);
  p.x += Math.cos(p.heading) * speed * dt;
  p.y += Math.sin(p.heading) * speed * dt;
  p.face = Math.cos(p.heading) < 0 ? -1 : 1;
  p.x = RL.clamp(p.x, 70, RL.WORLD.w - 70);
  p.y = RL.clamp(p.y, 330, RL.WORLD.h - 60);
  if (p.alt <= 0) {
    p.alt = 0; S.mode = 'foot';
    RL.showBanner(S, 'LANDED — the rain leans ' + RL.WIND_POINTS[S.wind.index] + ' for the next glide', 2.6);
    if (RL.audioSplash) RL.audioSplash();
  }
};
RL.boardRaft = function (S) {
  const dock = RL.DOCKS.reduce((a, b) => RL.dist(S.player.x, S.player.y, a.x, a.y) < RL.dist(S.player.x, S.player.y, b.x, b.y) ? a : b);
  S.raft.x = dock.x + 70; S.raft.y = dock.y + 10;
  S.player.x = S.raft.x; S.player.y = S.raft.y;
  S.mode = 'raft'; RL.recordWayCrossed(S, 'raft');
  RL.showBanner(S, 'RAFT — ride the current, sail with the ' + RL.WIND_POINTS[S.wind.index] + ' wind', 3);
  if (RL.audioSplash) RL.audioSplash();
};
RL.leaveRaft = function (S) {
  const dock = RL.DOCKS.reduce((a, b) => RL.dist(S.player.x, S.player.y, a.x, a.y) < RL.dist(S.player.x, S.player.y, b.x, b.y) ? a : b);
  S.player.x = dock.x; S.player.y = dock.y;
  S.mode = 'foot';
  RL.showBanner(S, 'ASHORE at ' + dock.name, 2.2);
};
RL.boardTram = function (S) {
  S.mode = 'tram'; RL.recordWayCrossed(S, 'tram');
  const pos = RL.tramPosition(S);
  S.player.x = pos.x; S.player.y = pos.y;
  RL.showBanner(S, 'TRAM — crossing the gorge. Press E at a station to step off', 3.2);
  if (RL.audioBell) RL.audioBell();
};
RL.leaveTram = function (S) {
  const st = RL.STATIONS.reduce((a, b) => RL.dist(S.player.x, S.player.y, a.x, a.y) < RL.dist(S.player.x, S.player.y, b.x, b.y) ? a : b);
  S.player.x = st.x; S.player.y = st.y + 46;
  S.mode = 'foot';
  RL.showBanner(S, 'STEPPED OFF at ' + st.name, 2.2);
};
RL.launchKite = function (S, point) {
  S.mode = 'kite'; RL.recordWayCrossed(S, 'kite');
  S.player.alt = 34;
  S.player.heading = S.wind.ang;
  RL.showBanner(S, 'KITE GLIDE from ' + point.name + ' — steer with WASD or mouse, ride the downwind lane', 3.4);
  if (RL.audioWhoosh) RL.audioWhoosh();
};
RL.updateMovement = function (S, dt) {
  if (S.mode === 'foot') RL.updateFoot(S, dt);
  else if (S.mode === 'raft') RL.updateRaft(S, dt);
  else if (S.mode === 'kite') RL.updateKite(S, dt);
  RL.updateTram(S, dt);
  for (const lm of RL.LANDMARKS) {
    if (!S.visited.includes(lm.id) && RL.dist(S.player.x, S.player.y, lm.x, lm.y) < 300) {
      S.visited.push(lm.id);
      RL.showBanner(S, 'LANDMARK ' + S.visited.length + '/9 — ' + lm.name, 2.8);
      if (RL.audioJingle) RL.audioJingle();
    }
  }
};
