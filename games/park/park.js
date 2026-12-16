// Panda Park — the home screen. An isometric park he swipes around; creatures from
// mastered letters, attractions bought with stars, and gates to the letter games.
(function (root) {
  'use strict';
  const AA = root.AA;
  const NS = 'http://www.w3.org/2000/svg';

  // How tall each thing stands in the park, in world pixels (a tile is 64×32).
  const HEIGHTS = { dragon: 50, penguin: 19, otter: 15, octopus: 25, ostrich: 46, unicorn: 43 };
  const ATTRACTION_H = {
    balloons: 58, flowers: 25, bench: 21, popcorn: 63, 'ice-cream': 60,
    carousel: 126, teacups: 87, ferris: 165, 'bumper-cars': 120, coaster: 170,
  };
  const TAP_SLOP = 10; // px a finger may wander and still count as a tap

  const GATES = [
    { place: 'beach', route: '#/bubble-pop', label: 'Bubble Pop' },
    { place: 'garden', route: '#/peekaboo', label: 'Peekaboo' },
    { place: 'hill', route: '#/trace', label: 'Trace' },
    { place: 'train', route: '#/word-train', label: 'Word Train' },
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
    const PAD = 300; // room above the map for tall rides, and around the island edge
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

    const [cx,cy] = at(15,15);
    const pools = [[9,9.6,138,59],[20,20,119,53],[20,9,98,45],[8,20,76,35]];
    const defs = `<defs>
      <linearGradient id="grass" x2=".22" y2="1"><stop stop-color="#7aba69"/><stop offset=".31" stop-color="#b8d972"/><stop offset=".65" stop-color="#a7d46b"/><stop offset="1" stop-color="#78bb61"/></linearGradient>
      <radialGradient id="pool" cx=".45" cy=".38" r=".62"><stop stop-color="#329db1"/><stop offset=".68" stop-color="#49c4c5"/><stop offset="1" stop-color="#90ead6"/></radialGradient>
      <radialGradient id="leaf" cx=".32" cy=".19" r=".81"><stop stop-color="#cfed73"/><stop offset=".46" stop-color="#83c752"/><stop offset=".84" stop-color="#409659"/><stop offset="1" stop-color="#2b7953"/></radialGradient>
      <radialGradient id="fir" cx=".32" cy=".17" r=".86"><stop stop-color="#88d579"/><stop offset=".55" stop-color="#45b270"/><stop offset="1" stop-color="#1b715a"/></radialGradient>
      <radialGradient id="blush" cx=".32" cy=".17" r=".86"><stop stop-color="#ffe0bb"/><stop offset=".58" stop-color="#ffa288"/><stop offset="1" stop-color="#c85865"/></radialGradient>
      <linearGradient id="bark"><stop stop-color="#ae7946"/><stop offset=".55" stop-color="#895438"/><stop offset="1" stop-color="#694538"/></linearGradient>
      <g id="grass-tuft"><path d="M-5 0l-4 -6 6 4 -1 -9 4 8 6 -5 -3 7z" fill="#509558" opacity=".55"/><path d="M0 0l-3 -7 4 5 7 -2 -4 4z" fill="#f4ef89"/></g>
    </defs>`;
    const shore = 'M-961 -30 C-958 -108 -821 -123 -770 -166 S-630 -207 -556 -263 Q-508 -311 -405 -321 C-246 -337 -216 -489 -45 -493 Q48 -518 132 -466 C245 -388 345 -419 449 -329 S630 -258 714 -175 C797 -120 961 -132 968 -12 Q987 98 824 125 C737 141 706 228 597 227 S405 368 314 364 Q221 380 206 439 Q139 542 36 509 C-86 486 -190 414 -341 379 S-445 298 -565 268 Q-682 255 -734 197 C-791 133 -973 149 -961 -30Z';
    const path=(d,fill,attrs='')=>'<path d="'+d+'" fill="'+fill+'" '+attrs+'/>';
    const oval=(x,y,rx,ry,c,attrs='')=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'" '+attrs+'/>';
    const group=(x,y,s,body)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+body+'</g>';
    const point=(x,y)=>at(...L.landscape(x,y));
    function shoreScene() {
      let s=defs+'<g transform="translate('+cx+' '+cy+')">';
      for(const [dy,color,width] of [[20,'#61d7ce',112],[19,'#85e4d4',66],[18,'#d3fff0',28],[16,'#f6d28a',20],[9,'#ffe5a1',17],[5,'#bd9154',7],[3,'#589453',4],[0,'url(#grass)',0]]) {
        s+=path(shore,color,'transform="translate(0 '+dy+')" stroke="'+color+'" stroke-width="'+width+'"');
      }
      s+=path(shore,'none','transform="translate(0 20) scale(1.043 1.088)" stroke="#f5ffff" stroke-dasharray="3 19 32 12 9 56" stroke-linecap="round" stroke-width="3" class="shore-foam"');
      s+='</g>';
      // Broken glints run along the open water.
      for(let i=1;i<=220;i++){
        const x=Math.round(hash(14,i)*worldW),y=Math.round(hash(15,i)*worldH);
        if(Math.abs(x-cx)+2*Math.abs(y-cy)<1130)continue;
        s+=group(x,y,.45+hash(16,i),path('M-14 0q6 3 12 0t12 0 M11 5h5','none','stroke="#e4fff5" stroke-width="2" stroke-linecap="round" opacity=".54"'));
      }
      return s;
    }
    function lake(x,y,w,h) {
      let s='<g transform="translate('+x+' '+y+') scale('+w/100+' '+h/50+')">';
      const water=w===98?'M-95 0Q-75 -48 13 -39Q78 -35 97 -13Q109 28 36 39Q-102 46 -95 0Z':
        w===119?'M-96 -12Q-36 -51 23 -32Q70 -30 94 -4Q106 23 65 34Q-37 59 -82 25Q-99 12 -96 -12Z':'M-93 -6 Q-84 -27 -54 -22 C-8 -15 -22 -53 25 -46 S59 -24 78 -18 C113 -6 101 19 62 23 Q28 25 6 39 C-19 55 -114 36 -93 -6Z';
      for(const [dy,c,width] of [[0,'#92bb5a',16],[0,'#e6da87',8],[-2,'#699b58',3],[1,'url(#pool)',0]])s+=path(water,c,'stroke="'+c+'" stroke-width="'+width+'" transform="translate(0 '+dy+')"');
      s+=path('M-62 -8q20 5 37 -2 M12 12q17 4 29 0 M25 -23h14 M-31 23h16','none','stroke="#bffbe2" stroke-width="2" stroke-linecap="round" class="lake-glint"');
      for(const [u,v] of [[-69,16],[-55,22],[-52,10],[63,-3],[48,-11]]) {
        s+=oval(u,v,8,4,'#3c9373')+oval(u,v-2,8,4,'#a9da63');
      }
      for(const [u,v] of [[-52,8],[63,-6]]) s+=group(u,v,1,path('M0 0Q-8 -1 -6 -6L-2 -5 0 -11 3 -5 7 -6Q7 0 0 0','#fff5f0')+oval(0,-3,3,2,'#ff9795'));
      for(const [u,v] of [[-75,-22],[-49,-24],[67,-19],[42,30],[-37,42]])s+=group(u,v,1.4,'<use href="#grass-tuft"/>');
      return s+'</g>';
    }
    function waterfall() {
      const [x,y]=point(9,9.6);
      let rocks='';
      for(const [u,v,r] of [[-63,-28,32],[38,-43,38],[-26,-45,42],[6,-54,31],[67,-36,24],[-46,-20,21],[28,-29,19]]) {
        rocks+=group(u,v,r/30,
          path('M-28 0Q-33 -11 -21 -23L2 -34 25 -22 31 -4Q21 14 -16 10Z','#788483')+
          path('M-28 0L-21 -23 2 -34 5 -16 -5 -8 -11 9Z','#b4b29b')+
          path('M-22 -21L-17 -29 1 -37 25 -24 14 -17 -4 -15Z','#8abc4f')+
          path('M-22 -21L-17 -29 1 -37 13 -32 -2 -27Z','#c6e276'));
      }
      return group(x,y,1,rocks+
        path('M-29 -62Q-8 -67 8 -62C-2 -53 12 -35 4 -27Q12 -23 13 -6Q-6 6 -41 -2C-31 -13 -37 -21 -29 -29Q-34 -47 -29 -62','#85edec')+
        path('M-25 -59C-29 -48 -23 -41 -26 -32M-19 -23L-25 -4M-5 -58L-4 -36M1 -21L4 -7','none','class="falls" stroke="#faffed" stroke-width="4" stroke-linecap="round"')+
        oval(-12,-28,20,4,'#defdff')+oval(-15,-1,34,7,'#acede2')+
        [-41,-32,-22,-14,-6,5,12].map((x,i)=>oval(x,-4,6+i%3,4+i%3,'#f6ffff')).join(''));
    }
    function gardens() {
      const [x,y]=point(8,20);
      let bed=oval(0,0,94,41,'#8ab84c')+oval(0,-2,84,36,'#ffedb1')+oval(0,-4,79,33,'#67a74b');
      // A ring of wildflowers around a little garden pavilion.
      for(let i=0;i<56;i++){
        const a=i*Math.PI/28, u=69*Math.cos(a), v=26*Math.sin(a)-4;
        bed+=oval(u,v,8,5,'url(#leaf)')+oval(u,v-4,4,3,['#ff9f91','#fff7cf','#ffcf60'][i%3]);
      }
      bed+=oval(0,0,46,18,'#ac6944')+oval(0,-5,46,18,'#ffdd9c');
      for(const u of [-34,-17,17,34])bed+=path('M'+u+' -54v46','none','stroke="#fffae1" stroke-width="5"');
      bed+=path('M-49 -47Q-21 -63 0 -91Q24 -61 49 -47L25 -34H-25Z','#c85648')+
        path('M-49 -47Q-20 -63 0 -91L-25 -34Z M0 -91L25 -34H5Z','#ff9b65')+
        path('M-49 -47L-25 -34H25L49 -47','none','stroke="#fff1bb" stroke-width="5"')+oval(0,-91,5,5,'#ffc740');
      return group(x,y,.88,bed);
    }
    function ducks() {
      const [x,y]=point(20,20);
      const duck=path('M-22 6l-8 1M-20 9l-14 3','none','stroke="#ccfcf3" stroke-width="2"')+
        oval(-3,7,15,3,'#269f9e')+path('M-17 -5Q-11 14 8 4L8 -3Q-3 -1 -17 -5','currentColor')+
        oval(6,-6,6,6,'currentColor')+oval(8,-7,1.2,1.2,'#254450')+oval(13,-5,3.5,1.6,'#f69740');
      return group(x,y,.78,'<g class="duck-family" color="#fffcea">'+duck+
        '<g color="#ffdb55">'+group(-37,1,.56,duck)+group(-60,6,.55,duck)+group(-82,1,.48,duck)+'</g></g>');
    }
    function gateway() {
      const [x,y]=at(...L.walkPoint(29,25));
      let gate=oval(0,0,51,14,'#52894d','opacity=".47"');
      for(const u of [-32,32]){
        gate+=group(u,-u*.46,1,
          path('M-7 0V-69H7V0Z','#fff5cb')+path('M3 0V-69H8V0Z','#ce9056')+
          path('M-10 -1V-13H10V-1Z M-12 -66L0 -91 12 -66Z','#ec5651')+oval(0,-92,4,4,'#ffcd51'));
      }
      gate+=path('M-34 -34L-34 -56Q-3 -94 33 -86L33 -64Q0 -70 -34 -34Z','#167e89','stroke="#ffcf58" stroke-width="4"')+
        '<g transform="translate(0 -68) rotate(-23)">'+path('M0 -14L4 -5 14 -4 7 3 9 13 0 8 -9 13 -7 3 -14 -4 -4 -5Z','#ffda4a','stroke="white" stroke-width="2"')+'</g>';
      return group(x,y,.8,gate);
    }
    function terrain() {
      let s=shoreScene();
      let blades='',light='',shade='';
      for(let i=1;i<=530;i++){
        const x=1+hash(i,4)*28,y=1+hash(i,5)*28;
        const [px,py]=point(x,y).map(Math.round);
        const r=Math.round(4+hash(i,2)**4*41);
        const blob='M'+px+' '+py+'m-'+r+' 0a'+r+' '+r*.44+' 0 1 0 '+r*2+' 0a'+r+' '+r*.44+' 0 1 0 -'+r*2+' 0';
        if(i%2) light+=blob; else shade+=blob;
        if(i%4===0) blades+=group(px,py,.45+hash(i,2)*.6,'<use href="#grass-tuft"/>');
        if(i%12===0){
          const petals=['#ffae79','#fff7d0','#ff92a3','#b696ed'][i%5%4];
          for(let j=0;j<8;j++){
            const tx=px+Math.round(hash(i,j)*34)-17,ty=py+Math.round(hash(j,i)*16)-8;
            blades+=oval(tx,ty+2,3.2,1.6,'#79ae50')+oval(tx,ty,2.5,2.1,petals)+oval(tx-.6,ty-.4,1,1,'#ffe978');
          }
        }
      }
      s+=path(light,'#f7f58b','opacity=".20"')+path(shade,'#589954','opacity=".12"')+blades;
      for(const [x,y,w,h] of pools.slice(0,3))s+=lake(...point(x,y),w,h);
      s+=waterfall()+gardens()+ducks();
      const d=L.TRAILS.map(([x,y,u,v])=>{
        const n=(u-x+v-y)*8;
        return Array.from({length:n+1},(_,i)=>(i?'L':'M')+at(...L.walkPoint(x+(u-x)*i/n,y+(v-y)*i/n)).map(Math.round).join(',')).join('');
      }).join('');
      for(const [width,stroke] of [[33,'#8abd55'],[29,'#c39652'],[26,'#ffedbb'],[21,'#f4cf92'],[17,'#ffdfa5']]){
        s+=path(d,'none','stroke="'+stroke+'" stroke-width="'+width+'" stroke-linecap="round" stroke-linejoin="round"');
      }
      s+=path(d,'none','stroke="#fff2bf" stroke-width="2.5" stroke-dasharray="1 16 3 31 1 7 2 26" stroke-linecap="round"');
      // A broad plaza ties the central avenues together.
      const [fx,fy]=at(...L.walkPoint(14,15));
      s+=oval(fx,fy,58,30,'#f8d8a0','stroke="#fff0bd" stroke-width="3"');
      // A paw-print mosaic on the plaza stays clear of the walkers.
      s+=oval(fx,fy,50,25,'#ffe9ac','stroke="#d6a866" stroke-width="2" stroke-dasharray="4 4"');
      s+=group(fx,fy,1,oval(0,6,15,7,'#c78549')+
        [[-19,-2],[-7,-9],[7,-9],[19,-2]].map(([u,v])=>oval(u,v,5,4,'#c78549')).join(''));
      return s+gateway();
    }
    ground.innerHTML=terrain();
    const sites=svgEl('g',{});
    ground.appendChild(sites);
    function drawGround() {
      let s='';
      const P=ctx.progress.park;
      for(const a of P.attractions) {
        const lot=L.PLOTS[a.plot];
        if(!lot)continue;
        const [x,y]=at(...L.center(lot));
        const r=lot.size===2?52:23;
        s+=oval(x,y+1,r+3,r*.48,'#c29a56')+oval(x,y-1,r+3,r*.48,'#ffedb2')+oval(x,y-1,r,r*.44,'#ecc486');
      }
      for(const c of P.creatures){
        const site=L.SPOTS[c.spot];
        if(!site)continue;
        const [x,y]=at(...L.center(site));
        if(AA.parkCatalog.creatureById(c.id)?.water) s+=lake(x,y,27,14);
        else s+=oval(x,y,25,12,'#7ebd51')+oval(x,y-2,24,11,'#c0df72')+group(x-17,y,.8,'<use href="#grass-tuft"/>');
        s+=oval(x,y,14,5,'#246143','opacity=".2"');
      }
      sites.innerHTML=s;
    }

    const items = el('div', 'park-items');
    world.appendChild(items);
    function prop(x,y,body,z=0) {
      const [px,py]=point(x,y);
      const node=el('div','park-prop',body);
      node.style.left=px+'px';
      node.style.top=py+'px';
      node.style.zIndex=Math.round(py)+z;
      items.append(node);
    }
    function drawProps() {
      const reserved=[...L.SPOTS,...L.PLOTS].map(site=>at(...L.center(site)));
      const trails=L.PATHS.map(p=>at(...L.walkPoint(...p)));
      const clear=(x,y,points,w,h)=>points.every(([a,b])=>Math.abs(x-a)>w || Math.abs(y-b)>h);
      const planted=[];
      for(let i=1;i<=640;i++) {
        const x=1+hash(i,18)*28,y=1+hash(i,33)*28;
        const [px,py]=point(x,y);
        const big=hash(i,26)>.42;
        const size=(big?46:24)*(1+hash(i,3)*.7);
        if(!clear(px,py-size*.33,reserved,size*.5+25,size*.48+30) ||
           !clear(px,py-size*.3,trails,size*.33+15,size*.38+9) ||
           !clear(px,py,planted,24,14) ||
           pools.some(([a,b,w,h])=>{const [u,v]=point(a,b);return ((px-u)/w)**2+((py-v)/h)**2<1.16;})) continue;
        planted.push([px,py]);
        const pine=big && hash(i,31)>.55;
        const fill=hash(i,17)<.12?'url(#blush)':pine?'url(#fir)':'url(#leaf)';
        const foliage=pine
          ? [1,.83,.67].map((n,k)=>group(30,54-k*15,n,path('M-23 3 Q-12 -8 0 -41 Q12 -8 23 3 Q6 14 -3 10 Q-20 8 -23 3',fill))).join('')
          : [[32,39,23],[17,41,15],[45,36,14],[29,26,20],[16,28,11]].map(([u,v,r])=>oval(u,v,r,r*1.06,fill)).join('');
        prop(x,y,'<svg width="'+size*.76+'" height="'+size+'" viewBox="0 0 60 80">'+
          oval(33,72,23,6,'rgba(29,90,47,.23)')+
          path('M24 73Q30 67 26 54L13 42 28 50 31 32 34 52 46 39 35 59 37 73Z','url(#bark)')+foliage+'</svg>');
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
        w = 34; h = 45;
        node.classList.add('park-statue');
        node.innerHTML = `<div class="statue-art">${AA.art.sticker(c.letter)}</div>
          <svg class="statue-base" viewBox="0 0 64 40"><path d="M6 14 L32 2 L58 14 L32 26Z" fill="#E7E2D8"/><path d="M6 14 L32 26 V38 L6 26Z" fill="#BDB5A6"/><path d="M58 14 L32 26 V38 L58 26Z" fill="#A69D8C"/></svg>`;
      } else {
        const art = manifest[c.id];
        const s = (HEIGHTS[c.id] || 32) / art.h;
        w = art.w * s; h = art.h * s;
        node.appendChild(imgFor(art, s));
      }
      node.style.width = w + 'px';
      node.style.height = h + 'px';
      const [cx,cy]=L.center(spot);
      stand(node,cx,cy,w/2,h);
      node.dataset.tx=cx;
      node.dataset.ty=cy;
      return node;
    }

    function attractionNode(a) {
      const plot = L.PLOTS[a.plot];
      const art = manifest[a.id];
      const node = el('button', 'park-item park-attraction');
      node.dataset.kind = 'attraction';
      node.dataset.id = a.id;
      node.setAttribute('aria-label', (AA.parkCatalog.attractionById(a.id) || {}).name || a.id);
      const [cx,cy]=L.center(plot);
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
      if (old) return old;
      const node = kind === 'creature' ? creatureNode(entry) : attractionNode(entry);
      items.appendChild(node);
      node.dataset.location=entry.plot ?? entry.spot;
      placed.set(keyName, node);
      return node;
    }

    function drawItems() {
      for (const c of ctx.progress.park.creatures) if (L.SPOTS[c.spot]) placeItem(c, 'creature');
      for (const a of ctx.progress.park.attractions) if (L.PLOTS[a.plot] && manifest[a.id]) placeItem(a, 'attraction');
    }

    // ---- Panning -----------------------------------------------------------

    let priorScale;
    const fingers = new Map();
    let scale = 1, panX = 0, panY = 0, glide = 0, pinch, drag, beforePick;
    const onTap = {};
    const view = () => ({ panX, panY, scale, vw:viewport.clientWidth, vh:viewport.clientHeight });
    const minZoom = () => Math.min(viewport.clientWidth / 2110, viewport.clientHeight / 1240, .85);
    const limit = n => Math.min(3, Math.max(minZoom(), n));
    const fitScale = () => { scale = limit(Math.max(.88, Math.min(viewport.clientWidth/1130, viewport.clientHeight/750))); };
    function apply() {
      const bound = (v,w,offset) => w <= v ? (v-w)/2 : Math.max(v-w,Math.min(0,offset));
      panX = bound(viewport.clientWidth,worldW*scale,panX);
      panY = bound(viewport.clientHeight,worldH*scale,panY);
      world.style.transform = 'translate('+panX+'px,'+panY+'px) scale('+scale+')';
      if (scale!==priorScale) {
        world.style.setProperty('--hit-size', (48/scale)+'px');
        priorScale=scale;
      }
    }
    function halt() {
      cancelAnimationFrame(glide);
      world.classList.remove('gliding');
    }
    function focusOn(x,y,smooth) {
      halt();
      const [px,py] = at(x,y);
      panX = viewport.clientWidth/2 - px*scale;
      panY = viewport.clientHeight*.52 - py*scale;
      world.classList.toggle('gliding',!!smooth);
      apply();
    }
    function frameSites(points) {
      halt();
      fingers.clear();
      drag = pinch = null;
      if (!points) {
        if (beforePick) ({scale,panX,panY}=beforePick);
        beforePick=null;
        apply();
        return;
      }
      beforePick ||= view();
      const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
      const x=Math.min(...xs), y=Math.min(...ys);
      const w=Math.max(...xs)-x, h=Math.max(...ys)-y;
      const {vw,vh}=view();
      scale=limit(Math.min(1.8,(vw-110)/Math.max(1,w),(vh-220)/Math.max(1,h)));
      panX=vw/2-(x+w/2)*scale;
      panY=vh*.52-(y+h/2)*scale;
      apply();
    }
    function zoomAt(value,x,y,originX=(x-panX)/scale,originY=(y-panY)/scale) {
      halt();
      scale = limit(value);
      panX = x-originX*scale;
      panY = y-originY*scale;
      apply();
    }
    function pair() {
      const [a,b]=fingers.values();
      return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(6,Math.hypot(a.x-b.x,a.y-b.y))};
    }
    function anchor(point,item=null,moved=false) {
      drag={...point,px:panX,py:panY,item,moved,vx:0,vy:0,last:point,time:performance.now()};
    }
    viewport.addEventListener('pointerdown',e=>{
      if (beforePick || fingers.size>=2 || e.button!==0) return;
      halt();
      const point={x:e.clientX,y:e.clientY};
      fingers.set(e.pointerId,point);
      try { viewport.setPointerCapture(e.pointerId); } catch {}
      if(fingers.size===1) anchor(point,e.target.closest('.park-item'));
      else {
        const {x,y,d}=pair();
        pinch={x:(x-panX)/scale,y:(y-panY)/scale,d,scale};
        drag=null;
      }
    });
    viewport.addEventListener('pointermove',e=>{
      if (!fingers.has(e.pointerId)) return;
      const point={x:e.clientX,y:e.clientY};
      fingers.set(e.pointerId,point);
      if(pinch) {
        const {x,y,d}=pair();
        zoomAt(pinch.scale*d/pinch.d,x,y,pinch.x,pinch.y);
        return;
      }
      const dx=point.x-drag.x,dy=point.y-drag.y;
      if(!drag.moved && Math.hypot(dx,dy)<TAP_SLOP) return;
      const now=performance.now(), dt=Math.max(8,now-drag.time);
      drag.vx=(point.x-drag.last.x)/dt;
      drag.vy=(point.y-drag.last.y)/dt;
      drag.time=now;
      drag.last=point;
      drag.moved=true;
      panX=drag.px+dx;
      panY=drag.py+dy;
      apply();
    });
    function release(e) {
      if(!fingers.delete(e.pointerId)) return;
      pinch=null;
      if(fingers.size) {anchor([...fingers.values()][0],null,true);return;}
      const end=drag;
      drag=null;
      if(e.type!=='pointerup'||!end) return;
      if(!end.moved) {
        if(end.item?.isConnected) onTap[end.item.dataset.kind]?.(end.item);
        return;
      }
      if(performance.now()-end.time>80) return;
      const speed=Math.hypot(end.vx,end.vy);
      if(!speed) return;
      const factor=Math.min(1,1.9/speed);
      let last=performance.now(), decay=factor;
      const step=now=>{
        const dt=Math.max(0,Math.min(40,now-last));
        last=now;
        panX+=end.vx*dt*decay;
        panY+=end.vy*dt*decay;
        decay*=Math.exp(-dt/160);
        apply();
        if(speed*decay>.02) glide=requestAnimationFrame(step);
      };
      glide=requestAnimationFrame(step);
    }
    for (const event of ['pointerup','pointercancel','lostpointercapture']) viewport.addEventListener(event,release);
    viewport.addEventListener('wheel', e=>{
      e.preventDefault();
      if(!beforePick) zoomAt(scale*Math.exp(-e.deltaY*.002),e.clientX,e.clientY);
    },{passive:false});
    const zoomBar=el('div','park-zoom');
    for(const [name,mark,factor] of [['Zoom in','+',1.4],['Zoom out','&#8722;',1/1.4],['Whole island','',0]]) {
      const button=el('button','map-tool',factor?mark:'<svg viewBox="0 0 32 32"><path d="M12 5H5v7m15-7h7v7M5 20v7h7m8 0h7v-7" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/></svg>');
      button.setAttribute('aria-label',name);
      button.onclick=()=>{
        if(!factor){scale=minZoom();focusOn(15,15,true);}
        else zoomAt(scale*factor,viewport.clientWidth/2,viewport.clientHeight/2);
      };
      zoomBar.append(button);
    }
    overlay.append(zoomBar);

    // ---- Overlay -----------------------------------------------------------

    const gates = el('div', 'park-gates');
    for (const g of GATES) {
      // An installed copy may briefly have the previous page during an update.
      if(g.place==='train' && (!AA.station || !AA.words || !AA.games['word-train']))continue;
      const btn = el('button', 'park-gate', AA.art.place(g.place));
      btn.setAttribute('aria-label', g.label);
      btn.addEventListener('click', () => ctx.go(g.route));
      gates.appendChild(btn);
    }
    overlay.appendChild(gates);

    const jar = el('button', 'park-jar');
    jar.setAttribute('aria-label', 'Choose a goal');
    overlay.appendChild(jar);
    const buildBtn = el('button', 'park-build round-btn', `<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="#FFD23F"/><g transform="rotate(38 50 50)" stroke="#613e2b" stroke-width="3"><rect x="42" y="31" width="15" height="53" rx="6" fill="#ed8744"/><path d="M23 24h31q18 0 24 19l-14 -5H50l-8 5H23Z" fill="#406580"/><rect x="20" y="21" width="10" height="25" rx="3" fill="#f1ffff"/></g></svg>`);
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
    function redraw() {
      const P=ctx.progress.park;
      for (const [key,node] of placed) {
        const a=P.attractions.find(item=>item.id===node.dataset.id);
        const c=P.creatures.find(item=>item.id===node.dataset.id);
        if ((!a && !c) || String(a?a.plot:c.spot)!==node.dataset.location) {
          node.remove();
          placed.delete(key);
        }
      }
      drawGround();
      drawItems();
      api.syncVisitors?.();
    }
    focusOn(15,15);
    let lastView=view();
    const onResize = () => {
      const {vw,vh}=view();
      if (!beforePick) {
        const centerX=(lastView.vw/2-panX)/scale, centerY=(lastView.vh/2-panY)/scale;
        zoomAt(scale,vw/2,vh/2,centerX,centerY);
      }
      lastView=view();
    };
    addEventListener('resize', onResize);

    // Shared with the flows and motion added to this screen.

    const api = { ctx, screen, world, items, overlay, buddy, jar, buildBtn, manifest, at, placeItem, placed, drawGround, redraw, frameSites, focusOn, refreshJar, onTap, view };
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
