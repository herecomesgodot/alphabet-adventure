// Park rules: what's waiting to be chosen, what can be built, saving up and spending stars.
// Pure logic — the art manifest is passed in, so the rules never depend on what's loaded.
(function (root) {
  'use strict';
  const AA = root.AA || {};
  const C = AA.parkCatalog || require('./park-catalog.js');
  const E = AA.engine || require('./engine.js');

  const VISITOR_CAP = 24;
  let layout = { spots: [], plots: [] };

  function configure(l) { layout = l; }

  function ensure(progress) {
    if (!progress.park) progress.park = { creatures: [], attractions: [], goal: null, spent: 0 };
    return progress.park;
  }

  const wallet = (progress) => Math.max(0, progress.stars - ensure(progress).spent);

  function choicesFor(letter, manifest) {
    const withArt = C.CREATURES[letter].filter((c) => manifest[c.id]).map((c) => c.id);
    return withArt.length ? withArt : [C.statueId(letter)];
  }

  // Mastered letters still owed a creature, oldest first. A statue is owed a real
  // creature once art for its letter exists.
  function pending(progress, manifest) {
    const park = ensure(progress);
    return E.mastered(progress).filter((L) => {
      const have = park.creatures.find((c) => c.letter === L);
      if (!have) return true;
      return C.isStatue(have.id) && !C.isStatue(choicesFor(L, manifest)[0]);
    });
  }

  function nextSpot(park) {
    const used = new Set(park.creatures.map((c) => c.spot));
    for (let i = 0; i < layout.spots.length; i++) if (!used.has(i)) return i;
    return null;
  }

  function nextPlot(park, size) {
    const used = new Set(park.attractions.map((a) => a.plot));
    for (let i = 0; i < layout.plots.length; i++) {
      if (!used.has(i) && layout.plots[i].size === size) return i;
    }
    return null;
  }

  function choose(progress, letter, id) {
    const park = ensure(progress);
    const existing = park.creatures.find((c) => c.letter === letter);
    if (existing) {
      existing.id = id;
      return { spot: existing.spot };
    }
    const spot = nextSpot(park);
    if (spot === null) return { spot: null };
    park.creatures.push({ letter, id, spot });
    return { spot };
  }

  const owned = (park, id) => park.attractions.some((a) => a.id === id);
  const ownedInTier = (park, tier) => park.attractions.filter((a) => {
    const item = C.attractionById(a.id);
    return item && item.tier === tier;
  }).length;

  function unlockedTier(progress) {
    const park = ensure(progress);
    let tier = 1;
    while (tier < 5 && ownedInTier(park, tier) >= 2) tier++;
    return tier;
  }

  function buildMenu(progress, manifest) {
    const park = ensure(progress);
    const top = unlockedTier(progress);
    return C.ATTRACTIONS
      .map((a, i) => ({ a, i }))
      .filter(({ a }) => a.tier <= top && manifest[a.id] && !owned(park, a.id))
      .sort((x, y) => x.a.price - y.a.price || x.i - y.i)
      .slice(0, 3)
      .map(({ a }) => a.id);
  }

  function setGoal(progress, id) { ensure(progress).goal = id; }

  // Builds the goal when the jar is full. Returns the built id, or null.
  function checkGoal(progress, manifest) {
    const park = ensure(progress);
    if (!park.goal) return null;
    const item = C.attractionById(park.goal);
    if (!item || owned(park, item.id) || !manifest[item.id]) {
      park.goal = null;
      return null;
    }
    if (wallet(progress) < item.price) return null;
    const plot = nextPlot(park, item.size);
    if (plot === null) return null;
    park.attractions.push({ id: item.id, plot });
    park.spent += item.price;
    park.goal = null;
    return item.id;
  }

  function visitorCount(progress) {
    const park = ensure(progress);
    return Math.min(VISITOR_CAP, 2 + park.creatures.length + 2 * park.attractions.length);
  }

  const api = {
    configure, ensure, wallet, pending, choicesFor, choose, buildMenu, setGoal, checkGoal,
    unlockedTier, visitorCount, nextSpot, nextPlot,
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else (root.AA = root.AA || {}).park = api;
})(typeof self !== 'undefined' ? self : globalThis);
