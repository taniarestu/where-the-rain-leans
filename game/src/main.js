'use strict';
/* Bootstrap, input and the game loop. Keyboard + mouse, pause, restart,
   map, mute, localStorage save (ignored in shot mode so screenshots and
   first impressions are never polluted by an old save). */
RL.newGameState = function () {
  return {
    view: { w: 1280, h: 720 }, time: 0, elapsed: 0,
    deco: RL.buildDecoration(), rain: RL.makeRain(), rainAmount: 0.85,
    player: { x: 1660, y: 1770, face: 1, heading: 0, walkPhase: 0, stamina: 1, jump: 0, alt: 0, sprinting: false },
    mode: 'foot', ways: ['foot'], visited: ['town'],
    opened: [false, false, false, false, false, false],
    floodT: RL.FLOOD_SECONDS, finale: false, finaleDismissed: false, fail: null,
    wind: RL.newWind(), tram: { t: 0.18, dir: 1 },
    raft: { x: 1595, y: 1845, ang: -0.5 },
    cam: { x: 1780, y: 1650, zoom: 0.92, locked: false },
    keys: {}, mouse: { x: 0, y: 0, down: false },
    mapOpen: false, paused: false, banner: null, route: null,
    npcTalk: null, dusk: 0, duskTarget: 0, shot: null, surgeAt: -9,
    checkpoint: null, mapRect: null, minimapRect: null
  };
};
RL.persistSave = function (S) {
  if (S.shot) return;
  try {
    window.localStorage.setItem('where-the-rain-leans-save', JSON.stringify({
      x: S.player.x, y: S.player.y, opened: S.opened, floodT: S.floodT,
      visited: S.visited, ways: S.ways, elapsed: S.elapsed
    }));
  } catch (err) { /* private mode: play on without saving */ }
};
RL.restoreSave = function (S) {
  try {
    const raw = window.localStorage.getItem('where-the-rain-leans-save');
    if (!raw) return false;
    const save = JSON.parse(raw);
    if (!Array.isArray(save.opened) || save.opened.length !== 6) return false;
    S.player.x = RL.clamp(Number(save.x) || 1660, 70, RL.WORLD.w - 70);
    S.player.y = RL.clamp(Number(save.y) || 1770, 330, RL.WORLD.h - 60);
    S.opened = save.opened.map(Boolean);
    S.floodT = RL.clamp(Number(save.floodT) || RL.FLOOD_SECONDS, 60, RL.FLOOD_SECONDS);
    S.visited = Array.isArray(save.visited) ? save.visited : ['town'];
    S.ways = Array.isArray(save.ways) && save.ways.length ? save.ways : ['foot'];
    S.elapsed = Number(save.elapsed) || 0;
    S.finale = RL.openedCount(S) >= 6;
    return true;
  } catch (err) { return false; }
};
RL.restartGame = function (S) {
  const fresh = RL.newGameState();
  fresh.view = S.view; fresh.deco = S.deco; fresh.rain = S.rain;
  Object.assign(S, fresh);
  RL.saveCheckpoint(S);
  RL.showBanner(S, 'WHERE THE RAIN LEANS — open 6 sluices before the flood reaches the town', 4.5);
  RL.persistSave(S);
};
RL.updateCamera = function (S, dt) {
  if (S.cam.locked) return;
  const targetZoom = S.mode === 'kite' ? 0.62 : (S.mode === 'tram' ? 0.78 : 0.92);
  S.cam.zoom = RL.lerp(S.cam.zoom, targetZoom, Math.min(1, dt * 2.2));
  const lookX = S.player.x + Math.cos(S.player.heading) * 60;
  const lookY = S.player.y + Math.sin(S.player.heading) * 40;
  S.cam.x = RL.lerp(S.cam.x, lookX, Math.min(1, dt * 3.2));
  S.cam.y = RL.lerp(S.cam.y, lookY, Math.min(1, dt * 3.2));
  const halfW = S.view.w / 2 / S.cam.zoom, halfH = S.view.h / 2 / S.cam.zoom / RL.OBLIQUE;
  S.cam.x = RL.clamp(S.cam.x, Math.min(halfW, 1700), Math.max(RL.WORLD.w - halfW, 1700));
  S.cam.y = RL.clamp(S.cam.y, Math.min(halfH + 120, 1250), Math.max(RL.WORLD.h - halfH, 1250));
};
RL.handleMapClick = function (S, mx, my) {
  if (S.mapOpen && S.mapRect) {
    const m = RL.mapTransform(S, S.mapRect);
    const world = m.toWorld(mx, my);
    if (world.x < 0 || world.x > RL.WORLD.w || world.y < 0 || world.y > RL.WORLD.h) return true;
    let label = 'your mark', best = 260;
    for (const lm of RL.LANDMARKS) {
      const d = RL.dist(world.x, world.y, lm.x, lm.y);
      if (d < best) { best = d; label = lm.name; }
    }
    RL.SLUICES.forEach(sl => {
      const d = RL.dist(world.x, world.y, sl.x, sl.y);
      if (d < best) { best = d; label = sl.name; }
    });
    RL.planRouteTo(S, RL.clamp(world.x, 70, RL.WORLD.w - 70), RL.clamp(world.y, 330, RL.WORLD.h - 60), label);
    return true;
  }
  if (S.minimapRect && mx >= S.minimapRect.x && mx <= S.minimapRect.x + S.minimapRect.w &&
      my >= S.minimapRect.y && my <= S.minimapRect.y + S.minimapRect.h) {
    S.mapOpen = true;
    return true;
  }
  return false;
};
RL.bootWhereTheRainLeans = function () {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const S = RL.newGameState();
  window.__rainLeansState = S;
  const shot = RL.shotModeFromUrl();
  const isTest = /[?&]test=1/.test(window.location.search);
  if (shot) RL.stageShot(S, shot);
  else if (!isTest && RL.restoreSave(S)) {
    S.cam.x = S.player.x; S.cam.y = S.player.y;
    RL.showBanner(S, 'WELCOME BACK — ' + RL.openedCount(S) + '/6 sluices open, flood ' + RL.formatClock(S.floodT), 4);
  } else {
    RL.showBanner(S, 'WHERE THE RAIN LEANS — open 6 sluices before the flood reaches Morning Market Town', 5);
  }
  RL.saveCheckpoint(S);
  if (shot === 'cover' || shot === 'sluice' || shot === 'finale') {
    S.checkpoint.opened = S.opened.slice();
  }
  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    S.view.w = window.innerWidth; S.view.h = window.innerHeight;
    S.dpr = dpr;
  }
  window.addEventListener('resize', resize);
  resize();
  if (shot) document.getElementById('helpStrip').style.display = 'none';
  else setTimeout(() => { document.getElementById('helpStrip').style.display = 'none'; }, 14000);
  const muteButton = document.getElementById('muteButton');
  muteButton.addEventListener('click', () => { RL.startAudio(); RL.setMuted(!RL.audio.muted); });
  document.getElementById('mapButton').addEventListener('click', () => { RL.startAudio(); S.mapOpen = !S.mapOpen; });
  window.addEventListener('keydown', event => {
    RL.startAudio();
    const key = event.key.toLowerCase();
    S.keys[key] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (key === 'shift') S.keys.shift = true;
    if (key === 'm') S.mapOpen = !S.mapOpen;
    if (key === '0') RL.setMuted(!RL.audio.muted);
    if (key === 'p' || key === 'escape') {
      if (S.mapOpen && key === 'escape') S.mapOpen = false;
      else S.paused = !S.paused;
    }
    if (key === 'r' && !S.shot) RL.restartGame(S);
    if (key === ' ' && S.mode === 'foot' && S.player.jump <= 0) S.player.jump = 1;
    if (key === 'enter') {
      if (S.fail) RL.retryFromCheckpoint(S);
      else if (S.finale) S.finaleDismissed = true;
    }
    if (key === 'e' && !S.mapOpen && !S.paused && !S.fail) {
      const action = RL.currentInteraction(S);
      if (action) action.run();
    }
  });
  window.addEventListener('keyup', event => {
    const key = event.key.toLowerCase();
    S.keys[key] = false;
    if (key === 'shift') S.keys.shift = false;
  });
  canvas.addEventListener('mousemove', event => { S.mouse.x = event.clientX; S.mouse.y = event.clientY; });
  canvas.addEventListener('mousedown', event => {
    RL.startAudio();
    S.mouse.x = event.clientX; S.mouse.y = event.clientY; S.mouse.down = true;
    if (S.fail) { RL.retryFromCheckpoint(S); return; }
    RL.handleMapClick(S, event.clientX, event.clientY);
  });
  window.addEventListener('mouseup', () => { S.mouse.down = false; });
  canvas.addEventListener('wheel', event => {
    if (S.cam.locked) return;
    S.cam.zoom = RL.clamp(S.cam.zoom * (event.deltaY < 0 ? 1.09 : 0.92), 0.34, 1.35);
  }, { passive: true });
  let last = performance.now(), saveTimer = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!S.paused && !S.mapOpen && !S.fail) {
      S.time += dt;
      RL.updateWind(S, dt);
      if (!S.shot) {
        RL.updateMovement(S, dt);
        RL.updateFlood(S, dt);
      } else {
        RL.updateTram(S, dt * 0.25); /* gentle life in staged shots */
        if (S.mode === 'tram') { const pos = RL.tramPosition(S); S.player.x = pos.x; S.player.y = pos.y; }
      }
      S.dusk = RL.lerp(S.dusk, S.duskTarget, Math.min(1, dt * 0.8));
      RL.updateCamera(S, dt);
      saveTimer += dt;
      if (saveTimer > 4) { saveTimer = 0; RL.persistSave(S); }
    } else if (S.mapOpen || S.fail) {
      S.time += dt * 0.25;
    }
    ctx.setTransform(S.dpr || 1, 0, 0, S.dpr || 1, 0, 0);
    RL.drawWorld(ctx, S, S.time);
    RL.drawNpcBubbles(ctx, S);
    RL.drawHud(ctx, S, S.time);
    if (S.mapOpen) RL.drawFullMap(ctx, S);
    RL.drawFailPanel(ctx, S);
    RL.drawFinalePanel(ctx, S);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  if (isTest) RL.runSelfTest(S);
};
document.addEventListener('DOMContentLoaded', RL.bootWhereTheRainLeans);
