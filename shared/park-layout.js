// The map is measured in logical tiles. Saves store stable plot and habitat
// numbers, independent of the shape of the paths or the camera.
(function (root) {
  'use strict';
  const W = 30, H = 30, TILE_W = 64, TILE_H = 32;
  const ENTRANCE = { x: 29, y: 25 };
  const key = (x,y) => x + ',' + y;
  const N4 = [[1,0],[-1,0],[0,1],[0,-1]];
  const TRAILS = [
    [4,4,25,4], [25,4,25,25], [4,25,25,25], [4,4,4,25],
    [4,15,25,15], [14,4,14,25], [25,25,29,25],
  ];
  const PATHS = [];
  const isPath = new Set();
  for (const [x,y,u,v] of TRAILS) {
    const n = u-x + v-y;
    for(let i=0; i<=n; i++) {
      const point = [x+(x<u?i:0), y+(y<v?i:0)];
      if (!isPath.has(key(...point))) PATHS.push(point);
      isPath.add(key(...point));
    }
  }
  const tiles = (x,y,n) => {
    const out = [];
    for(let i=0;i<n;i++) for(let j=0;j<n;j++) out.push([x+i,y+j]);
    return out;
  };
  const toScreen = (x,y) => [(x-y)*TILE_W/2,(x+y)*TILE_H/2];

  // Apply one continuous deformation to paths, plots and guests. Outside
  // corners recede into the grass; the central promenades curve independently.
  function landscape(x,y) {
    let u = x + .63*Math.sin((y-15)*.43) * Math.sin(x*Math.PI/W);
    let v = y + .72*Math.sin((x-15)*.36) * Math.sin(y*Math.PI/H);
    for (const a of [4.5,25.5]) for (const b of [4.5,25.5]) {
      const r = Math.hypot(x-a,y-b);
      const bend = .95 * Math.max(0,1-r/3.6)**2;
      u += (a<15?1:-1)*bend;
      v += (b<15?1:-1)*bend;
    }
    return [u,v];
  }
  const walkPoint = (x,y) => landscape(x+.5,y+.5);
  const center = site => landscape(site.x+(site.size||1)/2, site.y+(site.size||1)/2);

  const used = new Set(isPath);
  const PLOTS = [], SPOTS = [];
  function reserve(list,x,y,size) {
    for (const p of tiles(x,y,size)) {
      if (used.has(key(...p))) throw Error('Park site overlap');
      used.add(key(...p));
    }
    list.push({x,y,size});
  }
  // Keep the first five small lots and the next six large lots compatible
  // with existing parks. The additional lots are appended, never inserted.
  for (const [x,y] of [[13,12],[9,24],[23,5],[5,18],[17,14]]) reserve(PLOTS,x,y,1);
  for (const [x,y] of [[18,2],[2,17],[13,2],[2,12],[8,2],[2,7]]) reserve(PLOTS,x,y,2);
  for (const [x,y] of [[23,2],[2,22]]) reserve(PLOTS,x,y,2);
  for (const [x,y] of [[26,18],[19,26],[8,14],[13,7],[24,10],[5,8],[15,21]]) reserve(PLOTS,x,y,1);

  // Favour generous front lawns and alternate sides as the collection grows.
  const lawns = [
    [27,24],[27,26],[23,26],[26,22],[21,24],[18,24],[23,16],[24,19],
    [16,26],[26,15],[13,26],[12,24],[26,12],[24,13],[10,26],[26,9],
    [7,26],[26,6],[4,26],[15,18],[11,16],[20,16],[16,16],[12,14],
    [10,5],[19,5],[5,11],[5,21],[7,16],[15,9],[13,19],[21,14],
    [5,5],[16,5],[15,12],[13,22],[24,7],[24,23],
  ];
  for (const [x,y] of lawns) reserve(SPOTS,x,y,1);
  function bounds() {
    return { minX: -W*TILE_W/2, maxX: W*TILE_W/2, minY:0, maxY:H*TILE_H };
  }
  // All guests use path edges only, including on their way to a queue.
  const neighbors = new Map(PATHS.map(([x,y]) => [key(x,y),
    N4.map(([dx,dy]) => [x+dx,y+dy]).filter(p => isPath.has(key(...p)))]));
  function route(from, target) {
    const q = [{ point: from, steps: [] }];
    const seen = new Set([key(...from)]);
    for (const {point, steps} of q) {
      if (point[0] === target[0] && point[1] === target[1]) return steps;
      for (const next of neighbors.get(key(...point)) || []) {
        if (seen.has(key(...next))) continue;
        seen.add(key(...next));
        q.push({point: next, steps: steps.concat([next])});
      }
    }
    return [];
  }

  function front(site) {
    const n = site.size || 1;
    const [cx,cy] = toScreen(...center(site));
    let best, score = Infinity;
    for (const [x,y] of tiles(site.x,site.y,n)) {
      for (const [dx,dy] of N4) {
        const point = [x+dx,y+dy];
        if (!isPath.has(key(...point))) continue;
        const [px,py] = toScreen(...walkPoint(...point));
        const cost = Math.hypot(px-cx,py-cy) + (py < cy ? 18 : 0);
        if (cost < score) { score = cost; best = point; }
      }
    }
    return best;
  }

  // Recheck every pair each time an additional location changes the zoom.
  function groupSites(vw,vh,sites,options) {
    const groups=[];
    const rest=options.map(index=>({index,pos:toScreen(...center(sites[index]))}));
    const distance=(a,b)=>Math.hypot(a.pos[0]-b.pos[0],a.pos[1]-b.pos[1]);
    while(rest.length) {
      const group=[rest.shift()];
      rest.sort((a,b)=>distance(group[0],a)-distance(group[0],b));
      for(let i=0;i<rest.length && group.length<5;i++){
        const candidate=rest[i];
        const next=group.concat(candidate);
        const span=k=>Math.max(...next.map(n=>n.pos[k]))-Math.min(...next.map(n=>n.pos[k]));
        const ratio=Math.min(1.8,(vw-110)/Math.max(span(0),1),(vh-220)/Math.max(span(1),1));
        if(ratio<.65 || next.some((a,j)=>next.slice(j+1).some(b=>distance(a,b)*ratio<72)))continue;
        group.push(rest.splice(i--,1)[0]);
      }
      groups.push(group);
    }
    return groups;
  }

  const api = { groupSites, route, front, walkPoint, TRAILS, center, landscape, W, H, TILE_W, TILE_H, toScreen, PATHS, ENTRANCE, SPOTS, PLOTS, bounds };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    (root.AA = root.AA || {}).parkLayout = api;
    if (root.AA.park) root.AA.park.configure({ spots: SPOTS, plots: PLOTS });
  }
})(typeof self !== 'undefined' ? self : globalThis);
