'use strict';
/* WHERE THE RAIN LEANS — authored monsoon valley: 9 landmarks, 6 sluices,
   one river, one tram line, four ways to cross. All coordinates are world
   units in a single continuous 3400 x 2500 valley (no loading, no islands). */
const RL = {};
RL.WORLD = { w: 3400, h: 2500 };
RL.PALETTE = {
  sage: '#4A6B62', slate: '#5A6468', silver: '#8FA8B2', terra: '#B86E58',
  ochre: '#C8A252', pine: '#27403B', indigo: '#263849', foam: '#CBE6EC',
  vermilion: '#E04F33', gold: '#F4C95D', cream: '#FFF3D6', ink: '#1D2B33'
};
/* Deterministic seeded random so decoration and screenshots never drift. */
RL.seededRandom = function (seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};
RL.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
RL.dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
RL.lerp = (a, b, t) => a + (b - a) * t;

RL.LANDMARKS = [
  { id: 'sail',    name: 'Sail Mountain',           x: 900,  y: 300,  kind: 'volcano' },
  { id: 'falls',   name: 'Seven Falls',             x: 1520, y: 430,  kind: 'falls' },
  { id: 'mirror',  name: 'Thousand Mirror Terraces',x: 640,  y: 1060, kind: 'terraces' },
  { id: 'bamboo',  name: 'Bamboo Hollow',           x: 500,  y: 1880, kind: 'bamboo' },
  { id: 'town',    name: 'Morning Market Town',     x: 1780, y: 1760, kind: 'town' },
  { id: 'bridge',  name: 'Gorge Tram Bridge',       x: 2540, y: 1060, kind: 'bridge' },
  { id: 'tower',   name: 'Wind Tower',              x: 2920, y: 500,  kind: 'tower' },
  { id: 'salt',    name: 'Salt Pans',               x: 2860, y: 1980, kind: 'salt' },
  { id: 'delta',   name: 'Mangrove Delta',          x: 2120, y: 2300, kind: 'delta' }
];
/* Six sluice gates in free order. Opening one diverts flood water into a
   side channel: the river drops, a raft shortcut opens, the town is safer. */
RL.SLUICES = [
  { id: 0, name: 'Falls Sluice',    x: 1530, y: 640 },
  { id: 1, name: 'Terrace Sluice',  x: 1390, y: 1010 },
  { id: 2, name: 'Gorge Sluice',    x: 2360, y: 1300 },
  { id: 3, name: 'Market Sluice',   x: 1630, y: 1530 },
  { id: 4, name: 'Delta Sluice',    x: 1960, y: 2130 },
  { id: 5, name: 'Salt Sluice',     x: 2700, y: 1740 }
];
/* Main river: Seven Falls -> terraces -> market town -> mangrove delta.
   East branch: gorge -> salt pans. Rafts ride the current downstream. */
RL.RIVER = [[1520,470],[1470,700],[1420,950],[1560,1200],[1600,1450],[1560,1760],[1760,2030],[2050,2280],[2180,2460]];
RL.BRANCH = [[1560,1200],[1950,1230],[2360,1300],[2620,1520],[2700,1740],[2830,1960]];
RL.DOCKS = [
  { name: 'Falls Dock', x: 1460, y: 720 }, { name: 'Terrace Dock', x: 1330, y: 1040 },
  { name: 'Market Dock', x: 1500, y: 1790 }, { name: 'Delta Dock', x: 1900, y: 2150 },
  { name: 'Salt Dock', x: 2640, y: 1780 }
];
RL.TRAM_LINE = [[1980,1600],[2220,1400],[2540,1060],[2760,900],[2980,800]];
RL.STATIONS = [
  { name: 'Market Station', x: 1980, y: 1600 },
  { name: 'Wind Station', x: 2980, y: 800 }
];
RL.KITE_POINTS = [
  { name: 'Sail Shoulder', x: 1080, y: 560 },
  { name: 'Gorge Cliff', x: 2470, y: 930 },
  { name: 'Wind Tower Top', x: 2920, y: 560 }
];
RL.NPCS = [
  { name: 'Sari the stall-keeper', x: 1740, y: 1710, color: '#C8A252',
    lines: ['Sandbags are ready. Open the sluices before the flood line reaches my stall!',
            'The tram crosses the gorge all day. Board at Market Station, east of town.',
            'Glide from Wind Tower when the wind arrow points your way.'] },
  { name: 'Old Bimo the ferryman', x: 1530, y: 1830, color: '#4A6B62',
    lines: ['Wind turns every 90 seconds, and the rain leans with it. Sail with the lean!',
            'My raft rides the current south. Paddle north only with a following wind.',
            'Six sluices, any order. Each one buys the town more time.'] }
];
RL.PATHS = [
  [[1500,1790],[1660,1770],[1780,1760],[1980,1600]],
  [[1780,1760],[1700,1450],[1630,1530]],
  [[1980,1600],[2300,1450],[2540,1200],[2470,930]],
  [[1780,1760],[2100,2000],[2400,2050],[2860,1980]],
  [[1660,1770],[1200,1600],[800,1500],[500,1880]],
  [[1200,1600],[900,1200],[640,1060]],
  [[2980,800],[2920,560]],
  [[1080,560],[1250,800],[1390,1010]]
];
/* Seeded decoration, generated once: market houses, trees, bamboo, stalls. */
RL.buildDecoration = function () {
  const rnd = RL.seededRandom(20261225);
  const houses = [], trees = [], bamboo = [], stalls = [], patches = [];
  const roofColors = ['#B86E58', '#C8A252', '#4A6B62', '#E04F33', '#8FA8B2', '#B86E58'];
  for (let i = 0; i < 34; i++) {
    const gx = 1660 + (i % 6) * 92 + rnd() * 34, gy = 1630 + Math.floor(i / 6) * 78 + rnd() * 26;
    if (Math.abs(gx - 1780) < 70 && Math.abs(gy - 1760) < 60) continue; /* plaza */
    houses.push({ x: gx, y: gy, w: 54 + rnd() * 26, h: 40 + rnd() * 18,
      tall: 26 + rnd() * 30, roof: roofColors[i % roofColors.length], seed: rnd() });
  }
  for (let i = 0; i < 9; i++) stalls.push({ x: 1700 + i * 34 + rnd() * 10, y: 1736 + (i % 2) * 52,
    color: roofColors[(i + 2) % roofColors.length] });
  for (let i = 0; i < 150; i++) {
    const x = 120 + rnd() * 3160, y = 420 + rnd() * 1980;
    if (RL.distanceToRiver(x, y) < 120) continue;
    if (x > 1600 && x < 2250 && y > 1560 && y < 1980) continue;       /* town */
    if (x > 2400 && y > 1650) continue;                               /* salt pans */
    if (RL.dist(x, y, 640, 1060) < 430) continue;                     /* terraces */
    trees.push({ x, y, r: 22 + rnd() * 26, tone: rnd() });
  }
  for (let i = 0; i < 90; i++) bamboo.push({ x: 300 + rnd() * 460, y: 1660 + rnd() * 470, h: 60 + rnd() * 70, lean: rnd() * 10 - 5 });
  for (let i = 0; i < 46; i++) patches.push({ x: rnd() * 3400, y: 300 + rnd() * 2200,
    rx: 180 + rnd() * 420, ry: 70 + rnd() * 150, tone: rnd() });
  return { houses, trees, bamboo, stalls, patches };
};
/* Distance from a point to the nearest river segment (raft water test). */
RL.nearestOnPolyline = function (x, y, line) {
  let best = { d: 1e9, x: line[0][0], y: line[0][1], dx: 0, dy: 1 };
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i], [bx, by] = line[i + 1];
    const vx = bx - ax, vy = by - ay, len2 = vx * vx + vy * vy || 1;
    const t = RL.clamp(((x - ax) * vx + (y - ay) * vy) / len2, 0, 1);
    const px = ax + vx * t, py = ay + vy * t, d = RL.dist(x, y, px, py);
    if (d < best.d) { const l = Math.sqrt(len2); best = { d, x: px, y: py, dx: vx / l, dy: vy / l }; }
  }
  return best;
};
RL.distanceToRiver = function (x, y) {
  return Math.min(RL.nearestOnPolyline(x, y, RL.RIVER).d, RL.nearestOnPolyline(x, y, RL.BRANCH).d);
};
RL.riverCurrentAt = function (x, y) {
  const a = RL.nearestOnPolyline(x, y, RL.RIVER), b = RL.nearestOnPolyline(x, y, RL.BRANCH);
  return a.d <= b.d ? a : b;
};
RL.polylinePointAt = function (line, t) {
  let total = 0; const segs = [];
  for (let i = 0; i < line.length - 1; i++) { const l = RL.dist(line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]); segs.push(l); total += l; }
  let want = RL.clamp(t, 0, 1) * total;
  for (let i = 0; i < segs.length; i++) {
    if (want <= segs[i]) { const k = segs[i] ? want / segs[i] : 0;
      return { x: RL.lerp(line[i][0], line[i + 1][0], k), y: RL.lerp(line[i][1], line[i + 1][1], k),
        ang: Math.atan2(line[i + 1][1] - line[i][1], line[i + 1][0] - line[i][0]) }; }
    want -= segs[i];
  }
  const last = line[line.length - 1];
  return { x: last[0], y: last[1], ang: 0 };
};
