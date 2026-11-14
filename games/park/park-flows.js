// What happens when he arrives at the park: pick a creature for a newly mastered
// letter, watch something he saved for build itself, or choose what to save for next.
(function (root) {
  'use strict';
  const AA = root.AA;

  AA.games.park.hooks.push((api) => {
    const { ctx, screen, buddy, jar, buildBtn, manifest } = api;
    const el = AA.app.el;
    const C = AA.parkCatalog;
    let alive = true;
    let busy = true; // until the arrival step has run, so nothing opens on top of it
    const save = () => ctx.save().catch(() => {});

    function pictureFor(id, letter) {
      const art = manifest[id];
      if (!art || C.isStatue(id)) return `<div class="pick-statue">${AA.art.sticker(letter)}</div>`;
      const src = art.src || (art.parts && art.parts.stand && art.parts.stand.src);
      return `<img src="${src}" alt="">`;
    }

    function itemCenter(node) {
      const r = node.getBoundingClientRect();
      const s = screen.getBoundingClientRect();
      return { x: ((r.left + r.width / 2 - s.left) / s.width) * 100, y: ((r.top + r.height * 0.4 - s.top) / s.height) * 100 };
    }

    async function arrive(node) {
      node.classList.add('arriving');
      api.focusOn(...arriveTarget(node), true);
      await new Promise((r) => setTimeout(r, 650));
      if (!alive) return;
      AA.celebrate(screen, Object.assign(itemCenter(node), { speak: false }));
    }
    // Map point to focus on for a placed node: its stored tile.
    function arriveTarget(node) {
      return [Number(node.dataset.tx), Number(node.dataset.ty)];
    }

    // ---- Creature choice --------------------------------------------------

    function showChoice(letter) {
      busy = true;
      screen.querySelectorAll('.park-sheet').forEach((sheet) => sheet.remove());
      const ids = AA.park.choicesFor(letter, manifest);
      const sheet = el('div', 'park-sheet park-choice');
      sheet.innerHTML = `<div class="choice-letter">${AA.art.letter(letter, { color: '#fff', width: 15 })}</div>`;
      const row = el('div', 'choice-row');
      ids.forEach((id, i) => {
        const card = el('button', 'pick-card', pictureFor(id, letter));
        card.style.animationDelay = 0.15 * i + 's';
        card.setAttribute('aria-label', (C.creatureById(id) || {}).name || letter);
        card.addEventListener('click', () => pick(letter, id, sheet));
        row.appendChild(card);
      });
      sheet.appendChild(row);
      screen.appendChild(sheet);
      if (C.isStatue(ids[0])) buddy.say(AA.clips.compose('sound', letter, AA.voice.recorded));
      else buddy.say(AA.clips.compose('offer', letter, AA.voice.recorded, ids));
    }

    async function pick(letter, id, sheet) {
      if (sheet.dataset.done) return;
      sheet.dataset.done = '1';
      AA.voice.stop();
      AA.park.choose(ctx.progress, letter, id);
      await save();
      sheet.classList.add('closing');
      setTimeout(() => sheet.remove(), 300);
      api.drawGround();
      const entry = ctx.progress.park.creatures.find((c) => c.letter === letter);
      const node = api.placeItem(entry, 'creature');
      buddy.set('cheer', 1600);
      await arrive(node);
      if (!alive) return;
      if (!C.isStatue(id)) await buddy.say(AA.clips.compose('meet', letter, AA.voice.recorded, id));
      busy = false;
      // Then anything he saved up for builds on the same visit.
      if (alive) await tryBuild();
    }

    // ---- Building ----------------------------------------------------------

    async function tryBuild() {
      const built = AA.park.checkGoal(ctx.progress, manifest);
      api.refreshJar();
      refreshButtons();
      if (!built) return false;
      busy = true;
      await save();
      api.drawGround();
      const entry = ctx.progress.park.attractions.find((a) => a.id === built);
      const node = api.placeItem(entry, 'attraction');
      buddy.set('cheer', 1600);
      await arrive(node);
      if (!alive) return true;
      await buddy.say([AA.clips.part('we-built')]);
      busy = false;
      api.refreshJar();
      refreshButtons();
      return true;
    }

    function showBuildMenu() {
      if (busy) return;
      const ids = AA.park.buildMenu(ctx.progress, manifest);
      if (!ids.length) { buddy.set('wave', 1500); return; }
      const sheet = el('div', 'park-sheet park-shop');
      const close = el('button', 'sheet-close round-btn', '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#fff"/><path d="M34 34 L66 66 M66 34 L34 66" stroke="#2B2D42" stroke-width="10" stroke-linecap="round"/></svg>');
      close.setAttribute('aria-label', 'Close');
      close.addEventListener('click', () => sheet.remove());
      const row = el('div', 'choice-row');
      const wallet = AA.park.wallet(ctx.progress);
      for (const id of ids) {
        const item = C.attractionById(id);
        const card = el('button', 'pick-card shop-card', pictureFor(id));
        const fill = Math.min(1, wallet / item.price);
        // How far the jar would be toward this one — a picture of the cost, no numbers.
        card.insertAdjacentHTML('beforeend', `<div class="mini-jar"><div style="height:${Math.round(fill * 100)}%"></div></div>`);
        card.setAttribute('aria-label', item.name);
        card.addEventListener('click', async () => {
          AA.park.setGoal(ctx.progress, id);
          await save();
          sheet.remove();
          api.refreshJar();
          if (!(await tryBuild())) buddy.set('cheer', 900);
        });
        row.appendChild(card);
      }
      sheet.append(close, row);
      sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.remove(); });
      screen.appendChild(sheet);
    }

    function refreshButtons() {
      const P = ctx.progress.park;
      const goal = P.goal && C.attractionById(P.goal);
      jar.classList.toggle('full', !!goal && AA.park.wallet(ctx.progress) >= goal.price);
      buildBtn.classList.toggle('ready', !P.goal && AA.park.buildMenu(ctx.progress, manifest).length > 0);
    }

    buildBtn.addEventListener('click', showBuildMenu);
    jar.addEventListener('click', showBuildMenu);

    // One creature offer per visit; otherwise see whether a saved-up goal can be built.
    const start = setTimeout(async () => {
      if (!alive) return;
      const waiting = AA.park.pending(ctx.progress, manifest);
      busy = false;
      if (waiting.length) showChoice(waiting[0]);
      else await tryBuild();
    }, 450);
    refreshButtons();

    return () => { alive = false; clearTimeout(start); };
  });
})(self);
