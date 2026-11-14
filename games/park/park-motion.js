// Life in the park: visitors strolling the paths, creatures that react when tapped,
// and rides that move. Visitors are just for show; they never earn anything.
(function (root) {
  'use strict';
  const AA = root.AA;

  const SKIN = ['#F7D7C4', '#E8B996', '#C68E64', '#8D5A3B'];
  const SHIRTS = ['#EF476F', '#118AB2', '#06D6A0', '#FFD23F', '#8E6CEF', '#FF9F1C'];
  const STEP_MS = 900; // time to walk one tile

  function personSvg(i) {
    const skin = SKIN[i % SKIN.length];
    const shirt = SHIRTS[(i * 7) % SHIRTS.length];
    const pants = ['#2B2D42', '#3D5A80', '#6D597A'][i % 3];
    const kid = i % 3 !== 0;
    const s = kid ? 0.8 : 1;
    return `<svg viewBox="0 0 24 44" width="${20 * s}" height="${37 * s}" aria-hidden="true">
      <ellipse cx="12" cy="42" rx="7" ry="2" fill="rgba(0,0,0,.2)"/>
      <rect class="leg-l" x="7" y="28" width="4" height="13" rx="2" fill="${pants}"/>
      <rect class="leg-r" x="13" y="28" width="4" height="13" rx="2" fill="${pants}"/>
      <rect x="5" y="14" width="14" height="17" rx="6" fill="${shirt}"/>
      <circle cx="12" cy="9" r="7" fill="${skin}"/>
      <path d="M5 8 q7 -9 14 0 q-2 -5 -7 -5 q-5 0 -7 5z" fill="${['#2B2D42', '#8B5A2B', '#E0B04A', '#B5462E'][i % 4]}"/>
      ${i % 4 === 1 ? '<circle cx="18" cy="2" r="3.5" fill="#FF8FB1"/><line x1="18" y1="5.5" x2="16" y2="16" stroke="#999" stroke-width=".8"/>' : ''}
    </svg>`;
  }

  AA.games.park.hooks.push((api) => {
    const { ctx, items, at, onTap, buddy, screen } = api;
    const L = AA.parkLayout;
    const C = AA.parkCatalog;
    const el = AA.app.el;
    let alive = true;

    // ---- Creatures: idle breathing, and a reaction when tapped ---------------

    function stagger() {
      items.querySelectorAll('.park-creature').forEach((n, i) => { n.style.setProperty('--idle-delay', (-i * 0.73) + 's'); });
    }
    stagger();
    const observer = new MutationObserver(stagger);
    observer.observe(items, { childList: true });

    function puff(node) {
      const r = node.getBoundingClientRect();
      const s = screen.getBoundingClientRect();
      for (let i = 0; i < 5; i++) {
        const p = el('span', 'smoke-puff');
        p.style.left = r.right - s.left - r.width * 0.15 + 'px';
        p.style.top = r.top - s.top + r.height * 0.25 + 'px';
        p.style.animationDelay = i * 0.12 + 's';
        screen.appendChild(p);
        setTimeout(() => p.remove(), 1600);
      }
    }

    onTap.creature = (node) => {
      node.classList.remove('tapped');
      void node.offsetWidth;
      node.classList.add('tapped');
      const { id, letter } = node.dataset;
      if (id === 'dragon') puff(node);
      const r = node.getBoundingClientRect();
      const s = screen.getBoundingClientRect();
      AA.celebrate(screen, { x: ((r.left + r.width / 2 - s.left) / s.width) * 100, y: ((r.top - s.top) / s.height) * 100, speak: false });
      buddy.say(C.isStatue(id)
        ? AA.clips.compose('sound', letter, AA.voice.recorded)
        : AA.clips.compose('meet', letter, AA.voice.recorded, id));
    };

    onTap.attraction = (node) => {
      node.classList.remove('tapped');
      void node.offsetWidth;
      node.classList.add('tapped', 'fast');
      clearTimeout(node._fastTimer);
      node._fastTimer = setTimeout(() => node.classList.remove('fast'), 3000);
    };

    // ---- Visitors ------------------------------------------------------------

    const pathSet = new Set(L.PATHS.map(([x, y]) => x + ',' + y));
    const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const nearAttraction = (x, y) => ctx.progress.park.attractions.some((a) => {
      const p = L.PLOTS[a.plot];
      return p && x >= p.x - 1 && x <= p.x + p.size && y >= p.y - 1 && y <= p.y + p.size;
    });

    const visitors = [];
    // Visitor pictures from the art batch when there are any; drawn people otherwise.
    const VISITOR_H = { 'visitor-1': 34, 'visitor-2': 42, 'visitor-3': 42, 'visitor-4': 34 };
    const visitorArt = Object.keys(VISITOR_H).filter((id) => api.manifest[id]);
    function visitorLook(i) {
      if (!visitorArt.length) return personSvg(i);
      const id = visitorArt[i % visitorArt.length];
      const art = api.manifest[id];
      const h = VISITOR_H[id];
      return `<img src="${art.src}" alt="" draggable="false" style="height:${h}px;width:${Math.round(art.w * h / art.h)}px">`;
    }
    function spawn(i) {
      const node = el('div', 'park-visitor walking', visitorLook(i));
      items.appendChild(node);
      // Start somewhere along the paths, spread out.
      const [x, y] = L.PATHS[(i * 7 + 3) % L.PATHS.length];
      visitors.push({ node, x, y, fx: x, fy: y, tx: x, ty: y, t: 1, wait: Math.random() * 1500, prev: null });
    }
    function syncCount() {
      const want = AA.park.visitorCount(ctx.progress);
      while (visitors.length < want) spawn(visitors.length);
      while (visitors.length > want) visitors.pop().node.remove();
    }
    syncCount();

    function nextTile(v) {
      const options = N4.map(([dx, dy]) => [v.x + dx, v.y + dy]).filter(([x, y]) => pathSet.has(x + ',' + y));
      // Prefer not to turn straight back unless it's a dead end.
      const forward = options.filter(([x, y]) => !v.prev || x !== v.prev[0] || y !== v.prev[1]);
      const list = forward.length ? forward : options;
      return list[Math.floor(Math.random() * list.length)];
    }

    let raf = 0;
    let last = performance.now();
    function frame(now) {
      if (!alive) return;
      const dt = Math.min(100, now - last);
      last = now;
      // Pause while a choice or shop screen covers the park, or the page is hidden.
      if (!document.hidden && !screen.querySelector('.park-sheet')) {
        const { panX, panY, scale, vw, vh } = api.view();
        for (const v of visitors) {
          if (v.wait > 0) {
            v.wait -= dt;
            if (v.wait <= 0) v.node.classList.add('walking');
            continue;
          }
          v.t += dt / STEP_MS;
          if (v.t >= 1) {
            v.prev = [v.x, v.y];
            v.x = v.tx; v.y = v.ty;
            if (nearAttraction(v.x, v.y) && Math.random() < 0.35) {
              v.wait = 1000 + Math.random() * 2000;
              v.node.classList.remove('walking');
            }
            const [nx, ny] = nextTile(v);
            v.fx = v.x; v.fy = v.y; v.tx = nx; v.ty = ny; v.t = 0;
          }
          const x = v.fx + (v.tx - v.fx) * v.t + 0.5;
          const y = v.fy + (v.ty - v.fy) * v.t + 0.5;
          const [px, py] = at(x, y);
          // Off-screen visitors keep walking but skip drawing.
          const sx = panX + px * scale, sy = panY + py * scale;
          const off = sx < -60 || sx > vw + 60 || sy < -60 || sy > vh + 120;
          if (off !== v.off) { v.off = off; v.node.style.visibility = off ? 'hidden' : ''; }
          if (off) continue;
          const facingLeft = (v.tx - v.fx) - (v.ty - v.fy) < 0;
          v.node.style.transform = `translate(${px}px, ${py}px) translate(-50%, -100%)${facingLeft ? ' scaleX(-1)' : ''}`;
          const z = Math.round(py);
          if (z !== v.z) { v.z = z; v.node.style.zIndex = z; }
        }
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    // New creatures and rides bring more visitors.
    const recount = setInterval(syncCount, 1500);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      clearInterval(recount);
      observer.disconnect();
    };
  });
})(self);
