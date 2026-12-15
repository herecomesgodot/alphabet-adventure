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
    const save = () => ctx.save().catch(() => {
      if (!alive || screen.querySelector('.save-note')) return;
      const note=el('div','save-note');
      note.textContent='Changes are on screen only. Check device storage.';
      screen.append(note);
      setTimeout(()=>note.remove(),6000);
    });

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

    // A placement is provisional until a glowing site is tapped.
    const P=ctx.progress.park;
    const rules=AA.park, L=AA.parkLayout;
    const tool=(name,path,fn)=>{
      const button=el('button','map-tool','<svg viewBox="0 0 40 40" aria-hidden="true"><path d="'+path+'" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" fill="none"/></svg>');
      button.setAttribute('aria-label',name);
      button.onclick=fn;
      return button;
    };
    const cross='M11 11L29 29M29 11L11 29';
    const moveButton=tool('Move something','M20 4v32M4 20h32M15 9l5 -5 5 5M15 31l5 5 5 -5M9 15l-5 5 5 5M31 15l5 5 -5 5',openMove);
    const undoButton=tool('Undo','M13 7L4 16l9 9M5 16h19a10 9 0 1 1 0 18h-8',undo);
    const toolbar=el('div','park-tools');
    toolbar.append(moveButton,undoButton);
    api.overlay.append(toolbar);
    let undoState=null, stopPicking=null;
    function refreshButtons() {
      const affordable=rules.readyGoal(ctx.progress,manifest);
      jar.classList.toggle('full',!!affordable);
      buildBtn.classList.toggle('ready',!!affordable || (!P.goal && !!rules.buildMenu(ctx.progress,manifest).length));
      moveButton.hidden=!P.creatures.length && !P.attractions.length;
      undoButton.hidden=!undoState;
      api.refreshJar();
    }
    function undo() {
      if(!undoState || busy) return;
      const {snapshot,center}=undoState;
      Object.assign(P,snapshot);
      undoState=null;
      save();
      api.redraw();
      api.focusOn(...center,true);
      refreshButtons();
      buddy.set('wave',800);
    }
    function openMove() {
      if(busy) return;
      const sheet=el('div','park-sheet park-move');
      const close=tool('Close',cross,()=>{ AA.voice.stop();sheet.remove(); });
      close.classList.add('sheet-close');
      const row=el('div','move-list');
      for(const entry of [...P.attractions,...P.creatures]) {
        const kind=entry.letter?'creature':'attraction';
        const info=entry.letter?C.creatureById(entry.id):C.attractionById(entry.id);
        if(!info)continue;
        const button=el('button','pick-card',pictureFor(entry.id,entry.letter));
        button.setAttribute('aria-label','Move '+(info.name||entry.letter));
        button.onclick=()=>{sheet.remove(); pickSite(kind,entry.id,entry.letter,true);};
        row.append(button);
      }
      sheet.append(row,close);
      screen.append(sheet);
      buddy.say([AA.clips.part('pick-move')]);
    }

    function pickSite(kind,id,letter,moving=false) {
      const animal=kind==='creature';
      const sites=animal?L.SPOTS:L.PLOTS;
      const options=rules.available(P,kind,id,moving);
      if(!options.length){ busy=false;return; }
      busy=true;
      const sheet=el('div','park-sheet site-picker');
      const close=tool('Close',cross,cancel);
      close.classList.add('sheet-close');
      const card=el('div','site-preview',pictureFor(id,letter));
      const pins=el('div','site-pins');
      const pages=el('div','site-pages');
      sheet.append(pins,close,card,pages);
      screen.classList.add('placing');
      screen.append(sheet);
      AA.voice.stop();
      buddy.say([AA.clips.part('pick-site')]);
      let page=0,done=false;
      // Nearby sites are presented together. Split the group whenever the
      // map would have to shrink too far or two touch targets would collide.
      function show() {
        const {vw,vh}=api.view();
        const groups=L.groupSites(vw,vh,sites,options);
        for(const group of groups)for(const g of group)g.pos=api.at(...L.center(sites[g.index]));
        page=(page+groups.length)%groups.length;
        const group=groups[page];
        api.frameSites(group.map(g=>g.pos));
        const {panX,panY,scale}=api.view();
        pins.replaceChildren();
        for(const {index,pos} of group) {
          const button=tool('Place here '+(index+1),'M20 8v24M8 20h24',()=>commit(index));
          button.classList.add('site-pin');
          button.dataset.index=index;
          button.style.left=(panX+scale*pos[0])+'px';
          button.style.top=(panY+scale*pos[1])+'px';
          pins.append(button);
        }
        pages.replaceChildren();
        if(groups.length>1){
          const dots=el('div','site-dots');
          groups.forEach((_,i)=>dots.append(el('i',page===i?'active':'')));
          pages.append(tool('Previous spots','M24 9L13 20l11 11',()=>{page--;show();}),dots,
            tool('More spots','M16 9l11 11 -11 11',()=>{page++;show();}));
        }
      }
      function finish() {
        done=true;
        removeEventListener('resize',show);
        sheet.remove();
        screen.classList.remove('placing');
        api.frameSites(null);
        stopPicking=null;
        AA.voice.stop();
      }
      function cancel(){
        if(done)return;
        finish();
        busy=false;
        refreshButtons();
      }
      function commit(index) {
        if(done || !alive)return;
        const snapshot=JSON.parse(JSON.stringify(P));
        const ok=moving ? rules.move(P,kind,id,index)
          : animal ? rules.choose(ctx.progress,letter,id,index).spot===index
          : P.goal===id && rules.checkGoal(ctx.progress,manifest,index)===id;
        if(!ok){cancel();return;}
        const center=L.center(sites[index]);
        const original=(animal?snapshot.creatures:snapshot.attractions).find(e=>e.id===id);
        undoState={snapshot,center:original?L.center(sites[animal?original.spot:original.plot]):center};
        finish();
        reveal(kind,id,letter,moving);
      }
      stopPicking=finish;
      addEventListener('resize',show);
      show();
    }
    async function reveal(kind,id,letter,moving) {
      save();
      refreshButtons();
      api.redraw();
      const node=api.placed.get(kind+':'+(letter||id));
      if(!node){busy=false;return;}
      buddy.set('cheer',1300);
      await arrive(node);
      if(!alive)return;
      api.invite?.(id);
      busy=false;
      if(!moving){
        if(letter && !C.isStatue(id)) await buddy.say(AA.clips.compose('meet',letter,AA.voice.recorded,id));
        else if(!letter) buddy.say([AA.clips.part('we-built')]);
        if(letter && alive && !busy && !screen.querySelector('.park-sheet')) tryBuild();
      }
    }
    function pick(letter,id,sheet) {
      if(!sheet.isConnected)return;
      sheet.remove();
      AA.voice.stop();
      const current=P.creatures.find(c=>c.letter===letter);
      if(current) {
        rules.choose(ctx.progress,letter,id);
        reveal('creature',id,letter,false);
      } else pickSite('creature',id,letter);
    }
    function tryBuild() {
      refreshButtons();
      const id=rules.readyGoal(ctx.progress,manifest);
      if(!id)return false;
      pickSite('attraction',id);
      return true;
    }
    function showBuildMenu() {
      if (busy || screen.querySelector('.park-sheet')) return;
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
        card.addEventListener('click', () => {
          if (!sheet.isConnected || busy) return;
          AA.park.setGoal(ctx.progress, id);
          save();
          sheet.remove();
          api.refreshJar();
          if (!tryBuild()) buddy.set('cheer', 900);
        });
        row.appendChild(card);
      }
      sheet.append(close, row);
      sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.remove(); });
      screen.appendChild(sheet);
    }

    buildBtn.addEventListener('click',showBuildMenu);
    jar.addEventListener('click',()=>{if(!busy && !tryBuild())showBuildMenu();});

    // One creature offer per visit; otherwise see whether a saved-up goal can be built.
    const start = setTimeout(async () => {
      if (!alive) return;
      const waiting = AA.park.pending(ctx.progress, manifest);
      busy = false;
      if (waiting.length) showChoice(waiting[0]);
      else await tryBuild();
    }, 450);
    refreshButtons();

    return () => { alive = false; clearTimeout(start); stopPicking?.(); };
  });
})(self);
