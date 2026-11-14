// Panda Park — the home screen. An isometric park he swipes around; creatures from
// mastered letters, attractions bought with stars, and gates to the letter games.
(function (root) {
  'use strict';
  const AA = root.AA;
  const NS = 'http://www.w3.org/2000/svg';

  // How tall each thing stands in the park, in world pixels (a tile is 64×32).
  const CREATURE_H = 92;
  const ATTRACTION_H = {
    balloons: 100, flowers: 56, bench: 56, popcorn: 120, 'ice-cream': 112,
    carousel: 150, teacups: 120, ferris: 175, 'bumper-cars': 120, coaster: 170,
  };
  const TAP_SLOP = 10; // px a finger may wander and still count as a tap

  const GATES = [
    { place: 'beach', route: '#/bubble-pop', label: 'Bubble Pop' },
    { place: 'garden', route: '#/peekaboo', label: 'Peekaboo' },
    { place: 'hill', route: '#/trace', label: 'Trace' },
  ];

  // Small, stable pseudo-random numbers so trees land in the same places every time.
  const hash = (x, y) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  function svgEl(tag, attrs) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  const park = {};

  park.mount = function (screen, ctx) {
    const el = AA.app.el;
    const L = AA.parkLayout;
    const manifest = AA.artManifest || {};
    AA.park.ensure(ctx.progress);
    screen.classList.add('park');

    const viewport = el('div', 'park-viewport');
    const world = el('div', 'park-world');
    viewport.appendChild(world);
    screen.appendChild(viewport);
    const overlay = el('div', 'park-overlay');
    screen.appendChild(overlay);

    const b = L.bounds();
    const PAD = 160; // room above the map for tall rides, and around the island edge
    const worldW = b.maxX - b.minX + PAD * 2;
    const worldH = b.maxY - b.minY + PAD * 2;
    world.style.width = worldW + 'px';
    world.style.height = worldH + 'px';
    // World pixel position of a map point.
    const at = (x, y) => {
      const [sx, sy] = L.toScreen(x, y);
      return [sx - b.minX + PAD, sy - b.minY + PAD];
    };

    // ---- Ground ----------------------------------------------------------

    const ground = svgEl('svg', { class: 'park-ground', width: worldW, height: worldH, viewBox: `0 0 ${worldW} ${worldH}` });
    world.appendChild(ground);

    function diamond(x, y, n = 1) {
      return [at(x, y), at(x + n, y), at(x + n, y + n), at(x, y + n)].map((p) => p.join(',')).join(' ');
    }

    function drawGround() {
      while (ground.firstChild) ground.removeChild(ground.firstChild);
      const P = ctx.progress.park;
      const pathSet = new Set(L.PATHS.map(([x, y]) => x + ',' + y));
      const pondSpots = new Set(P.creatures
        .filter((c) => (AA.parkCatalog.creatureById(c.id) || {}).water)
        .map((c) => L.SPOTS[c.spot]).filter(Boolean).map((s) => s.x + ',' + s.y));

      // Island edge: the cliff faces under the front two sides of the map.
      const DEPTH = 26;
      const [l, f, r] = [at(0, L.H), at(L.W, L.H), at(L.W, 0)];
      ground.appendChild(svgEl('polygon', { points: [l, f, [f[0], f[1] + DEPTH], [l[0], l[1] + DEPTH]].map((p) => p.join(',')).join(' '), fill: '#8A5A3B' }));
      ground.appendChild(svgEl('polygon', { points: [f, r, [r[0], r[1] + DEPTH], [f[0], f[1] + DEPTH]].map((p) => p.join(',')).join(' '), fill: '#6E4630' }));
      ground.appendChild(svgEl('polygon', { points: [[l[0], l[1] + DEPTH * 0.45], [f[0], f[1] + DEPTH * 0.45], [r[0], r[1] + DEPTH * 0.45]].map((p) => p.join(',')).join(' '), fill: 'none', stroke: '#5C3A27', 'stroke-width': 2, opacity: 0.5 }));

      for (let y = 0; y < L.H; y++) {
        for (let x = 0; x < L.W; x++) {
          const k = x + ',' + y;
          let fill = (x + y) % 2 ? '#7CCB5E' : '#86D366';
          if (pathSet.has(k)) fill = (x + y) % 2 ? '#EBD3A0' : '#F2DDAE';
          if (pondSpots.has(k)) fill = '#5EC4E8';
          ground.appendChild(svgEl('polygon', { points: diamond(x, y), fill }));
        }
      }
      // Paving under attraction plots that are in use.
      for (const a of P.attractions) {
        const plot = L.PLOTS[a.plot];
        if (plot) ground.appendChild(svgEl('polygon', { points: diamond(plot.x, plot.y, plot.size), fill: '#D9C9A8', stroke: '#C4B08A', 'stroke-width': 1.5 }));
      }
      // Low wooden fences around occupied creature pens.
      for (const c of P.creatures) {
        const s = L.SPOTS[c.spot];
        if (!s) continue;
        const pts = [at(s.x + 0.06, s.y + 0.06), at(s.x + 0.94, s.y + 0.06), at(s.x + 0.94, s.y + 0.94), at(s.x + 0.06, s.y + 0.94)];
        const up = (p) => [p[0], p[1] - 7];
        ground.appendChild(svgEl('polyline', { points: [pts[3], pts[0], pts[1]].map(up).map((p) => p.join(',')).join(' '), fill: 'none', stroke: '#B07A4B', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
        for (const p of [pts[3], pts[0], pts[1]]) ground.appendChild(svgEl('line', { x1: p[0], y1: p[1], x2: p[0], y2: p[1] - 9, stroke: '#8A5A3B', 'stroke-width': 2.5 }));
      }
    }

    // Trees and bushes on spare grass, as their own layer so they sort with items.
    const items = el('div', 'park-items');
    world.appendChild(items);

    function addProp(x, y, kind) {
      const [px, py] = at(x + 0.5, y + 0.5);
      const d = el('div', 'park-prop');
      const r = 0.8 + hash(x, y) * 0.5;
      d.innerHTML = kind === 'tree'
        ? `<svg viewBox="0 0 60 80" width="${48 * r}" height="${64 * r}"><ellipse cx="30" cy="74" rx="18" ry="5" fill="rgba(0,0,0,.18)"/><rect x="26" y="46" width="8" height="28" rx="3" fill="#8A5A3B"/><circle cx="30" cy="34" r="22" fill="#3E9B4F"/><circle cx="22" cy="28" r="14" fill="#55B463"/><circle cx="37" cy="24" r="10" fill="#6CC877"/></svg>`
        : `<svg viewBox="0 0 50 34" width="${40 * r}" height="${27 * r}"><ellipse cx="25" cy="30" rx="20" ry="4" fill="rgba(0,0,0,.15)"/><circle cx="16" cy="20" r="11" fill="#4CAF50"/><circle cx="32" cy="18" r="13" fill="#5CBF60"/><circle cx="26" cy="12" r="8" fill="#72D075"/><circle cx="20" cy="14" r="2.4" fill="#FF8FB1"/><circle cx="34" cy="12" r="2.4" fill="#FFD23F"/></svg>`;
      d.style.left = px + 'px';
      d.style.top = py + 'px';
      d.style.zIndex = Math.round(py);
      items.appendChild(d);
    }

    function drawProps() {
      const busy = new Set(L.PATHS.map(([x, y]) => x + ',' + y));
      for (const s of L.SPOTS) busy.add(s.x + ',' + s.y);
      for (const p of L.PLOTS) for (let dx = 0; dx < p.size; dx++) for (let dy = 0; dy < p.size; dy++) busy.add((p.x + dx) + ',' + (p.y + dy));
      const near = (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => busy.has((x + dx) + ',' + (y + dy)));
      for (let y = 0; y < L.H; y++) {
        for (let x = 0; x < L.W; x++) {
          if (near(x, y)) continue;
          const h = hash(x, y);
          if (h < 0.4) addProp(x, y, 'tree');
          else if (h < 0.55) addProp(x, y, 'bush');
        }
      }
    }

    // ---- Items -------------------------------------------------------------

    const placed = new Map(); // key → element

    function imgFor(entry, scale) {
      const img = document.createElement('img');
      img.src = entry.src;
      img.alt = '';
      img.draggable = false;
      img.style.width = entry.w * scale + 'px';
      img.style.height = entry.h * scale + 'px';
      return img;
    }

    // Puts an element so that its anchor sits on the map point (x, y).
    function stand(node, x, y, anchorX, anchorY) {
      const [px, py] = at(x, y);
      node.style.left = px - anchorX + 'px';
      node.style.top = py - anchorY + 'px';
      node.style.zIndex = Math.round(py);
    }

    function creatureNode(c) {
      const spot = L.SPOTS[c.spot];
      const node = el('button', 'park-item park-creature');
      node.dataset.kind = 'creature';
      node.dataset.id = c.id;
      node.dataset.letter = c.letter;
      node.setAttribute('aria-label', c.letter + ' ' + ((AA.parkCatalog.creatureById(c.id) || {}).name || ''));
      let w, h;
      if (AA.parkCatalog.isStatue(c.id) || !manifest[c.id]) {
        w = 64; h = 92;
        node.classList.add('park-statue');
        node.innerHTML = `<div class="statue-art">${AA.art.sticker(c.letter)}</div>
          <svg class="statue-base" viewBox="0 0 64 40"><path d="M6 14 L32 2 L58 14 L32 26Z" fill="#E7E2D8"/><path d="M6 14 L32 26 V38 L6 26Z" fill="#BDB5A6"/><path d="M58 14 L32 26 V38 L58 26Z" fill="#A69D8C"/></svg>`;
      } else {
        const art = manifest[c.id];
        const s = CREATURE_H / art.h;
        w = art.w * s; h = art.h * s;
        node.appendChild(imgFor(art, s));
      }
      node.style.width = w + 'px';
      node.style.height = h + 'px';
      stand(node, spot.x + 0.5, spot.y + 0.55, w / 2, h);
      node.dataset.tx = spot.x + 0.5;
      node.dataset.ty = spot.y + 0.5;
      return node;
    }

    function attractionNode(a) {
      const plot = L.PLOTS[a.plot];
      const art = manifest[a.id];
      const node = el('button', 'park-item park-attraction');
      node.dataset.kind = 'attraction';
      node.dataset.id = a.id;
      node.setAttribute('aria-label', (AA.parkCatalog.attractionById(a.id) || {}).name || a.id);
      const cx = plot.x + plot.size / 2;
      const cy = plot.y + plot.size / 2 + 0.05;
      node.dataset.tx = cx;
      node.dataset.ty = cy;
      const H = ATTRACTION_H[a.id] || 120;
      if (art.parts && art.parts.stand && art.parts.rim) {
        // A wheel: stand, a turning rim, and gondolas that stay upright.
        const k = H / art.parts.stand.h;
        const st = art.parts.stand;
        const w = st.w * k, h = st.h * k;
        node.style.width = w + 'px';
        node.style.height = h + 'px';
        node.classList.add('park-wheel');
        const standImg = imgFor(st, k);
        standImg.className = 'wheel-stand';
        const rim = el('div', 'wheel-rim');
        const R = art.parts.rim;
        rim.style.width = R.w * k + 'px';
        rim.style.height = R.h * k + 'px';
        rim.style.left = st.anchor[0] * k - R.anchor[0] * k + 'px';
        rim.style.top = st.anchor[1] * k - R.anchor[1] * k + 'px';
        rim.appendChild(imgFor(R, k));
        const G = art.parts.gondola;
        const radius = Math.min(R.w, R.h) * k * 0.45;
        for (let i = 0; i < 8; i++) {
          const arm = el('div', 'wheel-arm');
          arm.style.transform = `rotate(${i * 45}deg) translateY(${-radius}px)`;
          const g = el('div', 'wheel-gondola');
          g.style.transform = `rotate(${-i * 45}deg)`;
          const swing = el('div', 'wheel-swing');
          const gi = imgFor(G, k);
          gi.style.marginLeft = -G.anchor[0] * k + 'px';
          swing.appendChild(gi);
          g.appendChild(swing);
          arm.appendChild(g);
          rim.appendChild(arm);
        }
        node.append(standImg, rim);
        stand(node, cx, cy, w / 2, h);
      } else {
        const s = H / art.h;
        const w = art.w * s, h = art.h * s;
        node.style.width = w + 'px';
        node.style.height = h + 'px';
        node.appendChild(imgFor(art, s));
        stand(node, cx, cy, w / 2, h);
      }
      return node;
    }

    function placeItem(entry, kind) {
      const keyName = kind + ':' + (kind === 'creature' ? entry.letter : entry.id);
      const old = placed.get(keyName);
      if (old) old.remove();
      const node = kind === 'creature' ? creatureNode(entry) : attractionNode(entry);
      items.appendChild(node);
      placed.set(keyName, node);
      return node;
    }

    function drawItems() {
      for (const c of ctx.progress.park.creatures) if (L.SPOTS[c.spot]) placeItem(c, 'creature');
      for (const a of ctx.progress.park.attractions) if (L.PLOTS[a.plot] && manifest[a.id]) placeItem(a, 'attraction');
    }

    // ---- Panning -----------------------------------------------------------

    let scale = 1, panX = 0, panY = 0, vx = 0, vy = 0, glide = 0;

    function fitScale() {
      const vw = viewport.clientWidth, vh = viewport.clientHeight;
      scale = Math.max(0.75, Math.min(1.6, Math.min(vw, vh * 1.5) / 760));
    }
    function clamp() {
      const vw = viewport.clientWidth, vh = viewport.clientHeight;
      const w = worldW * scale, h = worldH * scale;
      const minX = Math.min(0, vw - w), minY = Math.min(0, vh - h);
      panX = w <= vw ? (vw - w) / 2 : Math.max(minX, Math.min(0, panX));
      panY = h <= vh ? (vh - h) / 2 : Math.max(minY, Math.min(0, panY));
    }
    function apply() {
      clamp();
      world.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
    }
    function focusOn(x, y, smooth) {
      const [px, py] = at(x, y);
      panX = viewport.clientWidth / 2 - px * scale;
      panY = viewport.clientHeight * 0.48 - py * scale;
      world.classList.toggle('gliding', !!smooth);
      apply();
      if (smooth) setTimeout(() => world.classList.remove('gliding'), 700);
    }

    let down = null;
    const onTap = { creature: null, attraction: null };
    // One finger at a time pans or taps. A new finger takes over from one that's just
    // resting (a palm on the screen), but is ignored while the first one is swiping.
    viewport.addEventListener('pointerdown', (e) => {
      if (down && down.moved) return;
      cancelAnimationFrame(glide);
      world.classList.remove('gliding');
      vx = 0; vy = 0;
      down = { id: e.pointerId, x: e.clientX, y: e.clientY, px: panX, py: panY, t: performance.now(), last: [e.clientX, e.clientY, performance.now()], moved: false,
        item: e.target.closest && e.target.closest('.park-item') };
      try { viewport.setPointerCapture(e.pointerId); } catch (err) { /* not capturable */ }
    });
    viewport.addEventListener('pointermove', (e) => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      if (!down.moved && Math.hypot(dx, dy) < TAP_SLOP) return;
      down.moved = true;
      const now = performance.now();
      const [lx, ly, lt] = down.last;
      const dt = Math.max(1, now - lt);
      vx = (e.clientX - lx) / dt; vy = (e.clientY - ly) / dt;
      down.last = [e.clientX, e.clientY, now];
      panX = down.px + dx; panY = down.py + dy;
      apply();
    });
    const release = (e) => {
      if (!down || e.pointerId !== down.id) return;
      const d = down;
      down = null;
      // A finger that stopped before lifting shouldn't fling the map.
      if (performance.now() - d.last[2] > 80) { vx = 0; vy = 0; }
      if (!d.moved) {
        if (d.item && onTap[d.item.dataset.kind]) onTap[d.item.dataset.kind](d.item);
        return;
      }
      // A little momentum after a flick.
      let lastT = performance.now();
      const step = (now) => {
        const dt = now - lastT; lastT = now;
        panX += vx * dt; panY += vy * dt;
        vx *= 0.92; vy *= 0.92;
        apply();
        if (Math.hypot(vx, vy) > 0.02) glide = requestAnimationFrame(step);
      };
      glide = requestAnimationFrame(step);
    };
    viewport.addEventListener('pointerup', release);
    viewport.addEventListener('pointercancel', (e) => { if (down && e.pointerId === down.id) down = null; });

    // ---- Overlay -----------------------------------------------------------

    const gates = el('div', 'park-gates');
    for (const g of GATES) {
      const btn = el('button', 'park-gate', AA.art.place(g.place));
      btn.setAttribute('aria-label', g.label);
      btn.addEventListener('click', () => ctx.go(g.route));
      gates.appendChild(btn);
    }
    overlay.appendChild(gates);

    const jar = el('div', 'park-jar');
    overlay.appendChild(jar);
    const buildBtn = el('button', 'park-build round-btn', `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#FFD23F"/><path d="M50 26 V74 M26 50 H74" stroke="#2B2D42" stroke-width="12" stroke-linecap="round"/></svg>`);
    buildBtn.setAttribute('aria-label', 'Build something');
    overlay.appendChild(buildBtn);

    const buddyBox = el('div', 'park-buddy');
    screen.appendChild(buddyBox); // above the choice screens, so he's seen talking
    const buddy = AA.buddy.mount(buddyBox);

    const gear = el('button', 'island-gear', AA.art.gear());
    gear.setAttribute('aria-label', 'Grown-ups: press and hold');
    overlay.appendChild(gear);
    const stopHold = AA.app.holdToOpen(gear, 3000, () => ctx.go('#/parents'));

    // The jar: the goal's picture inside, filling from the bottom as stars come in.
    function refreshJar() {
      const P = ctx.progress.park;
      const goal = P.goal && AA.parkCatalog.attractionById(P.goal);
      const fill = goal ? Math.min(1, AA.park.wallet(ctx.progress) / goal.price) : 0;
      const art = goal && manifest[goal.id] && (manifest[goal.id].src ? manifest[goal.id] : manifest[goal.id].parts.stand);
      jar.innerHTML = `
        <div class="jar-glass"><div class="jar-fill" style="height:${Math.round(fill * 100)}%"></div>
        ${art ? `<img class="jar-goal" src="${art.src}" alt="">` : '<div class="jar-empty"></div>'}</div>
        <div class="jar-lid"></div>`;
      jar.classList.toggle('has-goal', !!goal);
    }

    // ---- Start ---------------------------------------------------------------

    drawGround();
    drawProps();
    drawItems();
    refreshJar();
    fitScale();
    function focusNewest() {
      const last = ctx.progress.park.creatures[ctx.progress.park.creatures.length - 1];
      if (last && L.SPOTS[last.spot]) focusOn(L.SPOTS[last.spot].x + 0.5, L.SPOTS[last.spot].y + 0.5);
      else focusOn(L.ENTRANCE.x - 3, L.ENTRANCE.y - 3);
    }
    focusNewest();
    // Turning the device re-centres on the newest creature instead of leaving him lost.
    const onResize = () => { fitScale(); focusNewest(); };
    addEventListener('resize', onResize);

    // Shared with the flows and motion added to this screen.
    const view = () => ({ panX, panY, scale, vw: viewport.clientWidth, vh: viewport.clientHeight });
    const api = { ctx, screen, world, items, overlay, buddy, jar, buildBtn, manifest, at, placeItem, placed, drawGround, focusOn, refreshJar, onTap, view };
    park.current = api;
    const cleanups = [];
    for (const hook of park.hooks) {
      const c = hook(api);
      if (typeof c === 'function') cleanups.push(c);
    }

    return () => {
      cancelAnimationFrame(glide);
      removeEventListener('resize', onResize);
      stopHold();
      cleanups.forEach((c) => c());
      if (park.current === api) park.current = null;
    };
  };

  // Later parts (choosing, building, motion) register here and run on every mount.
  park.hooks = [];

  AA.games = AA.games || {};
  AA.games.park = park;
})(self);
