'use strict';
/* Deterministic screenshot staging (?shot=cover|map|sluice|finale) and a
   headless self-test (?test=1). Shot mode ignores any saved game, fixes the
   seed, wind and clock, and poses real gameplay states for the camera. */
RL.shotModeFromUrl = function () {
  const match = /[?&]shot=([a-z]+)/.exec(window.location.search);
  return match ? match[1] : null;
};
RL.stageShot = function (S, shot) {
  S.shot = shot;
  S.rainAmount = 1;
  S.wind = RL.newWind();                       /* NE wind: rain leans right */
  S.wind.timer = 42;
  if (shot === 'cover') {
    /* One zoomed-out gameplay framing: volcano horizon, hero + raft lower
       left, tram on the gorge bridge, gold route to a pinned sluice. */
    S.opened = [true, true, false, true, false, false];
    S.visited = ['sail', 'falls', 'mirror', 'town'];
    S.ways = ['foot', 'raft', 'tram'];
    S.floodT = 252; S.elapsed = 348;
    S.mode = 'foot';
    S.player.x = 1460; S.player.y = 1600;
    S.raft.x = 1280; S.raft.y = 1730; S.raft.ang = -0.5;
    S.tram.t = 0.64; S.tram.dir = 1;           /* east span of the bridge */
    /* Wide valley framing with the layered northern horizon on top:
       Sail Mountain's cone and smoke clear the top-left HUD, the hero
       and raft anchor the lower left, town and salt pans the bottom. */
    S.cam.x = 1920; S.cam.y = 690; S.cam.zoom = 0.34; S.cam.locked = true;
    S.route = { pts: [[1420, 1620], [1880, 1560], [2360, 1300]], label: 'Gorge Sluice',
      estimate: 'by tram across the gorge · about 1.4 min' };
    S.banner = null;
  } else if (shot === 'map') {
    S.opened = [true, true, false, true, false, false];
    S.visited = ['sail', 'falls', 'mirror', 'bamboo', 'town'];
    S.ways = ['foot', 'raft', 'tram'];
    S.floodT = 252; S.elapsed = 348;
    S.player.x = 1780; S.player.y = 1760;
    S.cam.x = 1780; S.cam.y = 1500; S.cam.zoom = 0.5; S.cam.locked = true;
    S.route = { pts: [[1780, 1760], [2140, 1520], [2360, 1300]], label: 'Gorge Sluice',
      estimate: 'by tram across the gorge · about 1.4 min' };
    S.mapOpen = true;
  } else if (shot === 'sluice') {
    S.opened = [true, true, true, true, false, false];
    S.visited = ['sail', 'falls', 'mirror', 'town', 'bridge'];
    S.ways = ['foot', 'raft', 'tram'];
    S.floodT = 318; S.elapsed = 420;
    S.mode = 'raft';
    S.player.x = 2290; S.player.y = 1405;
    S.raft.x = 2290; S.raft.y = 1405; S.raft.ang = -0.65;
    S.tram.t = 0.47; S.tram.dir = 1;
    S.cam.x = 2330; S.cam.y = 1260; S.cam.zoom = 0.95; S.cam.locked = true;
    S.route = null;
    S.banner = { text: 'SLUICE 4/6 OPEN — river shortcut open', until: 1e9 };
    S.rainAmount = 0.55;
  } else if (shot === 'finale') {
    S.opened = [true, true, true, true, true, true];
    S.visited = RL.LANDMARKS.map(l => l.id);
    S.ways = ['foot', 'raft', 'tram', 'kite'];
    S.floodT = 214; S.elapsed = 512;
    S.finale = true; S.dusk = 1; S.duskTarget = 1; S.rainAmount = 0.12;
    S.mode = 'kite';
    S.player.x = 1980; S.player.y = 1240; S.player.alt = 34; S.player.heading = -0.5;
    S.raft.x = 1595; S.raft.y = 1845;
    S.tram.t = 0.45; S.tram.dir = 1;
    /* Pulled back and south so the glowing canal ring and the saved
       town stay visible above the compact finale panel. */
    S.cam.x = 1900; S.cam.y = 1350; S.cam.zoom = 0.42; S.cam.locked = true;
    S.route = null; S.banner = null;
  } else if (shot === 'fail') {
    S.opened = [true, true, false, false, false, false];
    S.floodT = 0; S.elapsed = 600;
    S.player.x = 1780; S.player.y = 1760;
    S.cam.x = 1780; S.cam.y = 1650; S.cam.zoom = 0.7; S.cam.locked = true;
    const near = RL.nearestClosedSluice(S);
    S.fail = { flooded: 'Morning Market Town market square and the lower stalls',
      nearest: near.sluice.name,
      advice: 'From your checkpoint, head for ' + near.sluice.name +
        ' first, then follow the gold route. The tram and a downwind kite beat walking.' };
  }
};
/* Logic playtest without a human: exercises every way to cross, a sluice,
   the route planner and the flood-fail panel, then reports into the DOM. */
RL.runSelfTest = function (S) {
  const results = [];
  const check = (name, ok) => results.push(name + ':' + (ok ? 'PASS' : 'FAIL'));
  try {
    S.player.x = RL.SLUICES[3].x; S.player.y = RL.SLUICES[3].y + 40;
    check('sluice-open', RL.openSluice(S, 3) && RL.openedCount(S) === 1);
    S.player.x = RL.DOCKS[2].x; S.player.y = RL.DOCKS[2].y;
    RL.boardRaft(S);
    const raftStart = { x: S.player.x, y: S.player.y };
    S.keys = { s: true };
    for (let i = 0; i < 60; i++) RL.updateRaft(S, 1 / 30);
    check('raft-moves', RL.dist(raftStart.x, raftStart.y, S.player.x, S.player.y) > 60 && S.mode === 'raft');
    RL.leaveRaft(S);
    check('raft-ashore', S.mode === 'foot');
    S.tram.t = 0; S.tram.dir = 1;
    RL.boardTram(S);
    for (let i = 0; i < 90; i++) RL.updateTram(S, 1 / 30);
    check('tram-crosses', S.mode === 'tram' && S.player.x > 2050);
    S.tram.t = 1; RL.updateTram(S, 0.01); RL.leaveTram(S);
    check('tram-alight', S.mode === 'foot');
    RL.launchKite(S, RL.KITE_POINTS[2]);
    const kiteStart = { x: S.player.x, y: S.player.y };
    for (let i = 0; i < 90; i++) RL.updateKite(S, 1 / 30);
    check('kite-glides', RL.dist(kiteStart.x, kiteStart.y, S.player.x, S.player.y) > 200);
    check('ways-4', S.ways.length === 4);
    const route = RL.planRouteTo(S, RL.SLUICES[2].x, RL.SLUICES[2].y, 'Gorge Sluice');
    check('route-planner', route.pts.length === 3 && /fastest|by|on foot/.test(route.estimate));
    S.floodT = 0.01; S.finale = false;
    RL.updateFlood(S, 0.05);
    check('flood-fail-panel', !!S.fail && /Market/.test(S.fail.flooded));
    RL.retryFromCheckpoint(S);
    check('checkpoint-retry', !S.fail && S.floodT > 200);
    RL.turnWind(S, S.wind.index + 2);
    check('wind-turns', S.wind.timer === 90);
    for (let i = 0; i < 6; i++) RL.openSluice(S, i);
    check('finale', S.finale && RL.openedCount(S) === 6);
  } catch (err) {
    results.push('exception:' + (err && err.message));
  }
  const verdict = results.every(r => r.endsWith(':PASS')) ? 'SELFTEST PASS' : 'SELFTEST FAIL';
  document.title = verdict + ' ' + results.join(' ');
  const div = document.createElement('div');
  div.id = 'selftest-result';
  div.textContent = verdict + ' ' + results.join(' ') + ' view:' + window.innerWidth + 'x' + window.innerHeight;
  document.body.appendChild(div);
};
