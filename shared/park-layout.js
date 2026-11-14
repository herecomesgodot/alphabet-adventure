// The park map: paths, creature spots, attraction plots, and the isometric projection.
// Spots and plots are found from the paths, then each list is ordered by walking
// distance from the entrance so the park fills outward from the gate.
(function (root) {
  'use strict';

  const W = 16;
  const H = 16;
  const TILE_W = 64;
  const TILE_H = 32;

  const toScreen = (x, y) => [(x - y) * (TILE_W / 2), (x + y) * (TILE_H / 2)];

  // A square loop with a cross-walk through the middle, and a path out to the gate.
  const ENTRANCE = { x: 15, y: 12 };
  const PATHS = [];
  const addPath = (x, y) => { if (!PATHS.some(([px, py]) => px === x && py === y)) PATHS.push([x, y]); };
  for (let i = 3; i <= 12; i++) { addPath(i, 3); addPath(i, 12); addPath(3, i); addPath(12, i); addPath(i, 7); }
  for (let x = 13; x <= 15; x++) addPath(x, 12);

  const key = (x, y) => x + ',' + y;
  const isPath = new Set(PATHS.map(([x, y]) => key(x, y)));
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  // Walking distance along paths from the entrance.
  const dist = new Map([[key(ENTRANCE.x, ENTRANCE.y), 0]]);
  const queue = [[ENTRANCE.x, ENTRANCE.y]];
  while (queue.length) {
    const [x, y] = queue.shift();
    for (const [dx, dy] of N4) {
      const k = key(x + dx, y + dy);
      if (isPath.has(k) && !dist.has(k)) { dist.set(k, dist.get(key(x, y)) + 1); queue.push([x + dx, y + dy]); }
    }
  }

  const taken = new Set();
  const tiles = (x, y, n) => {
    const out = [];
    for (let dx = 0; dx < n; dx++) for (let dy = 0; dy < n; dy++) out.push([x + dx, y + dy]);
    return out;
  };
  // Distance of a footprint = nearest path tile beside it (Infinity if none).
  function footDist(x, y, n) {
    let best = Infinity;
    for (const [tx, ty] of tiles(x, y, n)) {
      for (const [dx, dy] of N4) {
        const d = dist.get(key(tx + dx, ty + dy));
        if (d !== undefined && d < best) best = d;
      }
    }
    return best;
  }
  function free(x, y, n) {
    return tiles(x, y, n).every(([tx, ty]) => tx >= 0 && ty >= 0 && tx < W && ty < H
      && !isPath.has(key(tx, ty)) && !taken.has(key(tx, ty)));
  }
  // gap: also keep the 8 tiles around each footprint clear of the same kind (pens get elbow room).
  const roomy = new Set();
  function clearAround(x, y, n) {
    for (let tx = x - 1; tx <= x + n; tx++) for (let ty = y - 1; ty <= y + n; ty++) if (roomy.has(key(tx, ty))) return false;
    return true;
  }
  function reserve(count, n, backFirst, gap) {
    const found = [];
    const candidates = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const d = footDist(x, y, n);
      if (d !== Infinity) candidates.push({ x, y, d });
    }
    candidates.sort((a, b) => a.d - b.d || (a.x + a.y) - (b.x + b.y) || a.x - b.x);
    // Pick from the back (small x+y is far from the viewer), then order by walking distance.
    const pickOrder = backFirst ? candidates.slice().sort((a, b) => (a.x + a.y) - (b.x + b.y) || a.d - b.d) : candidates;
    for (const c of pickOrder) {
      if (found.length === count) break;
      if (!free(c.x, c.y, n)) continue;
      if (gap && !clearAround(c.x, c.y, n)) continue;
      for (const [tx, ty] of tiles(c.x, c.y, n)) { taken.add(key(tx, ty)); if (gap) roomy.add(key(tx, ty)); }
      found.push({ x: c.x, y: c.y, size: n, dist: c.d });
    }
    return found.sort((a, b) => a.dist - b.dist || (a.x + a.y) - (b.x + b.y));
  }

  // Big rides claim the 2x2 room at the back of the park first (so they never hide
  // anything), then creature pens take the spots nearest the gate, then stands.
  const BIG = reserve(6, 2, true);
  const SPOTS = reserve(26, 1, false, true).map(({ x, y, dist: d }) => ({ x, y, dist: d }));
  const SMALL = reserve(5, 1, false, true);
  const PLOTS = SMALL.concat(BIG);

  function bounds() {
    const corners = [toScreen(0, 0), toScreen(W, 0), toScreen(0, H), toScreen(W, H)];
    return {
      minX: Math.min(...corners.map((c) => c[0])), maxX: Math.max(...corners.map((c) => c[0])),
      minY: Math.min(...corners.map((c) => c[1])), maxY: Math.max(...corners.map((c) => c[1])),
    };
  }

  const api = { W, H, TILE_W, TILE_H, toScreen, PATHS, ENTRANCE, SPOTS, PLOTS, bounds };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    (root.AA = root.AA || {}).parkLayout = api;
    if (root.AA.park) root.AA.park.configure({ spots: SPOTS, plots: PLOTS });
  }
})(typeof self !== 'undefined' ? self : globalThis);
