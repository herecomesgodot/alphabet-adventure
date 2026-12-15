// Life in the park: visitors strolling the paths, creatures that react when tapped,
// and rides that move. Visitors are just for show; they never earn anything.
(function (root) {
  'use strict';
  const AA = root.AA;

  const gifts = {
    balloons: '<path d="M18 23Q30 12 24 -2" fill="none" stroke="#78484d" stroke-width=".8"/><ellipse cx="24" cy="-7" rx="5.5" ry="7" fill="#fd4967"/><circle cx="22" cy="-10" r="1.6" fill="white"/>',
    'ice-cream':'<path d="M19 24L15 15H22Z" fill="#efab4b"/><circle cx="18" cy="14" r="4" fill="#ff84b6"/><circle cx="18" cy="11" r="2.6" fill="#fff5cc"/>',
    popcorn:'<path d="M16 25L14 16H23L21 25Z" fill="#f44541"/><path d="M18 25V16M21 25L22 16" stroke="white"/><path d="M14 17Q12 12 16 13Q17 9 20 13Q25 12 23 17Z" fill="#ffeb86"/>',
    flowers:'<path d="M17 24L21 13" stroke="green" stroke-width="1.5"/><circle cx="21" cy="13" r="4" fill="#ff8e9b"/><circle cx="21" cy="13" r="2" fill="#fff5ab"/>',
  };
  // Joint locations measured on the original 256px-tall visitor illustrations.
  // The two legs each have a hip, knee and ankle. Splits follow the gap between
  // the trouser legs, and the coat/skirt overlaps the top of the legs.
  const visitorsArt = [
    { id:'visitor-1', height:29, anchor:45, seam:45, hem:165, stride:18,
      legs:[[31,160, 28,193, 23,227], [59,160, 59,193, 62,227]] },
    { id:'visitor-2', height:39, anchor:39, seam:41, hem:149, stride:23,
      legs:[[32,143, 25,188, 21,231], [54,143, 51,188, 52,231]] },
    { id:'visitor-3', height:37, anchor:39, seam:43, hem:176, stride:17, covered:true,
      legs:[[34,168, 24,198, 16,232], [54,168, 51,198, 51,232]] },
    { id:'visitor-4', height:31, anchor:39, seam:40, hem:188, stride:14, covered:true,
      legs:[[28,182, 25,208, 22,234], [52,182, 52,208, 52,234]] },
  ];
  const FRAMES = 24;
  const poseCache = new Map();
  const sourceWidth = 184, sourceHeight = 276, groundY = 268;
  const TAU = Math.PI*2;

  // All guests with the same art reuse the same poses. Only render a frame the
  // first time it is visible. Source images are never modified or exported.
  function renderPose(image, art, frame) {
    const canvas = document.createElement('canvas');
    canvas.width = 115;
    canvas.height = 173;
    const g = canvas.getContext('2d');
    g.scale(canvas.width/sourceWidth,canvas.height/sourceHeight);
    g.translate(sourceWidth/2-art.anchor,groundY-253);
    const draw = (x,y,w,h) => g.drawImage(image,x,y,w,h,x,y,w,h);
    if (frame === 'still') {
      g.drawImage(image,0,0);
      return canvas;
    }
    if (frame === 'seated') {
      // Anchor the waist to the seat regardless of the length of the legs.
      g.translate(0,253-art.hem);
      draw(0,0,image.width,art.hem);
      return canvas;
    }

    const phase = frame/FRAMES;
    const bob = 2.6 * (1+Math.cos(2*TAU*phase));
    const sway = Math.sin(TAU*phase);
    // Rotate each cut around its original joint. At the knee and ankle, a
    // few pixels of overlap keep the parts connected throughout the stride.
    function rotate(x,y,angle) {
      g.translate(x,y);
      g.rotate(angle);
      g.translate(-x,-y);
    }
    art.legs.forEach(([hx,hy,kx,ky,ax,ay],side)=>{
      const t = (phase + side*.5)%1;
      const swing = Math.max(0,(t-.5)*2);
      const lift = Math.sin(swing*Math.PI);
      const stride = t<.5 ? 1-4*t : -Math.cos(swing*Math.PI);
      const reach = ay-hy;
      const stepX = (ax-hx)*.68 + art.stride*stride;
      const stepY = reach - lift*reach*.16 - bob;
      // Two-link inverse kinematics. The planted shoe travels backwards
      // relative to the hips, then lifts and swings through for the next step.
      const upper = Math.hypot(kx-hx,ky-hy);
      const lower = Math.hypot(ax-kx,ay-ky);
      const d = Math.min(upper+lower,Math.hypot(stepX,stepY));
      const bend = Math.acos(Math.min(1,Math.max(-1,(upper*upper+d*d-lower*lower)/(2*upper*d))));
      const thigh = Math.atan2(stepX,stepY)+bend;
      const shin = Math.atan2(stepX-upper*Math.sin(thigh),stepY-upper*Math.cos(thigh));
      const hipRotation = Math.atan2(kx-hx,ky-hy)-thigh;
      const shinRotation = Math.atan2(ax-kx,ay-ky)-shin;
      const x = side ? art.seam : 0;
      const w = side ? image.width-art.seam : art.seam;
      g.save();
      g.translate(0,bob);
      rotate(hx,hy,hipRotation);
      // Keep the moving legs underneath the stationary coat or dress.
      // Extend only the first row of leg pixels up under its edge.
      const start = art.covered ? art.hem : hy-4;
      if (art.covered) g.drawImage(image,x,start,w,2,x,hy-5,w,start-hy+6);
      g.save();
      g.beginPath();
      g.rect(x,start,w,ky-start);
      g.moveTo(kx+9,ky);
      g.arc(kx,ky,9,0,TAU);
      g.clip();
      draw(x,start,w,ky-start+9);
      g.restore();
      rotate(kx,ky,shinRotation-hipRotation);
      g.save();
      g.beginPath();
      g.rect(x,ky,w,ay-ky+3);
      g.moveTo(kx+9,ky);
      g.arc(kx,ky,9,0,TAU);
      g.clip();
      draw(x,ky-9,w,ay-ky+12);
      g.restore();
      rotate(ax,ay,-shinRotation+lift*.28);
      // Exclude the faint painted ground shadow between the original shoes.
      const footX=side?x+1:0;
      draw(footX,ay-3,side?image.width-footX:w-6,259-ay);
      g.restore();
    });
    g.translate(0,bob);
    rotate(art.anchor,art.hem, .014*sway);
    draw(0,0,image.width,art.hem);
    return canvas;
  }

  function guest(i, manifest, el) {
    const art = visitorsArt[i%visitorsArt.length];
    const src = manifest[art.id]?.src || 'art/visitors/'+art.id+'.webp';
    if (!poseCache.has(src)) {
      const image = new Image();
      image.src = src;
      poseCache.set(src,{image,frames:new Map()});
    }
    const {image,frames}=poseCache.get(src);
    const node=el('div','park-visitor');
    node.dataset.art=art.id;
    node.setAttribute('aria-hidden','true');
    const canvas=el('canvas','guest-art');
    canvas.width=115;
    canvas.height=173;
    node.style.width=art.height*sourceWidth/256+'px';
    node.style.height=art.height+'px';
    const gift=el('span','souvenir','<svg viewBox="0 0 24 39" overflow="visible"></svg>');
    node.append(canvas,gift);
    const ctx=canvas.getContext('2d');
    let lastFrame;
    function paint(frame, scale=6) {
      if (!image.complete || !image.naturalWidth) return;
      // Match the display at park scale to avoid shimmering on tiny faces.
      const pixels = Math.max(16, Math.min(173, Math.round(scale*devicePixelRatio*art.height*sourceHeight/256*1.4)));
      if (lastFrame===frame && canvas.height===pixels) return;
      if (canvas.height!==pixels) {
        canvas.width=Math.round(pixels*sourceWidth/sourceHeight);
        canvas.height=pixels;
        ctx.imageSmoothingQuality='high';
      }
      if(!frames.has(frame))frames.set(frame,renderPose(image,art,frame));
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(frames.get(frame),0,0,canvas.width,canvas.height);
      lastFrame=frame;
    }
    return {node,paint,art,phase:(i*.317)%1};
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

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const visitors=[];
    const worldPoint=p=>at(...L.walkPoint(...p));
    const park=ctx.progress.park;
    const rides=new Map();
    const destinations=()=>[...park.attractions,...park.creatures];
    const site=a=>a.letter?L.SPOTS[a.spot]:L.PLOTS[a.plot];
    const entryNode=a=>api.placed.get(a.letter?'creature:'+a.letter:'attraction:'+a.id);
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

    // Riders travel on an elliptical platform in front of and behind the hub.
    // Keep the illustrated canopy and base. The middle is independently animated.
    function rotatingRide(node,id) {
      const carousel=id==='carousel';
      const disk=el('div','ride-stage');
      node.classList.add(carousel?'merry':'cups');
      disk.append(el('div','ride-post'));
      const seats=[];
      for(let i=0;i<(carousel?5:3);i++){
        const color=['#ec5967','#56b7df','#93ba46','#bc6be2','#f4a448'][i];
        const seat=el('div','ride-seat');
        const shape=carousel
          ? '<path d="M5 15l-3 6m14 -6 4 5M4 12Q-1 9 0 17" stroke="#e1a457" stroke-width="3" stroke-linecap="round"/><path d="M5 10Q1 12 5 17H17L22 9L26 10L27 6L22 2V0L17 3L15 11Z" fill="#fff8df" stroke="#cb8149"/><path d="M16 10L18 3L22 2" stroke="'+color+'" stroke-width="3"/><circle cx="22" cy="6" r="1" fill="#3d2431"/><path d="M8 10Q13 18 16 10Z" fill="'+color+'"/>'
          : '<path d="M23 8Q34 4 29 13L23 15" fill="none" stroke="#ffd75b" stroke-width="3"/><path d="M1 6Q1 23 14 23Q26 23 26 6Z" fill="'+color+'" stroke="#eabc48" stroke-width="1.5"/><path d="M2 9Q12 12 25 9" stroke="#fff2b9" stroke-width="1.6" fill="none"/><circle cx="13" cy="16" r="2.3" fill="#fff5ae"/>';
        seat.innerHTML='<svg viewBox="0 0 30 24" overflow="visible">'+shape+'</svg>';
        disk.append(seat);
        seats.push(seat);
      }
      node.append(disk);
      return seats;
    }
    function refreshRides(){
      for(const [id,r] of rides) {
        if(r.node!==entryNode(r.entry) || !park.attractions.includes(r.entry)){
          if(r.rider)leave(r.rider);
          rides.delete(id);
        }
      }
      for(const a of park.attractions){
        const node=entryNode(a);
        if(!node || rides.has(a.id))continue;
        const wheel=a.id==='ferris';
        const seats=wheel?[...node.querySelectorAll('.wheel-swing')]:
          ['carousel','teacups'].includes(a.id)?rotatingRide(node,a.id):[];
        rides.set(a.id,{entry:a,node,seats,wheel,phase:0,queue:[],rider:null,boost:0});
      }
    }
    function turn(r,dt) {
      if(!r.seats.length)return;
      const delta=dt/(r.wheel?13500:7700)*(r.boost>0?1.8:1);
      r.boost-=dt;
      r.phase=(r.phase+delta)%1;
      if(r.wheel) {
        r.node.querySelector('.wheel-rim').style.transform='rotate('+r.phase*360+'deg)';
        for(const seat of r.seats)seat.style.transform='rotate('+(-r.phase*360)+'deg)';
      } else {
        r.seats.forEach((seat,i)=>{
          const a=2*Math.PI*(r.phase+i/r.seats.length);
          const depth=Math.sin(a);
          const bob=r.entry.id==='carousel'?Math.sin(a*3)*3:0;
          seat.style.transform='translate('+Math.cos(a)*32+'px,'+(depth*8+bob)+'px) scale('+(1+.13*depth)+')';
          seat.style.zIndex=String(Math.round(10+depth*8));
        });
      }
      if(r.rider && (r.rider.turns+=delta)>=1)leave(r.rider);
    }
    function board(v,r){
      // Pick the lowest car as it passes the loading platform.
      const seats=r.seats;
      const index=Math.round(((r.wheel ? .5 : .25)-r.phase+1)*seats.length)%seats.length;
      v.turns=0;
      v.state='riding';
      v.node.classList.remove('walking');
      v.node.style.transform='';
      v.node.classList.add('aboard');
      seats[index].prepend(v.node);
      r.rider=v;
    }
    function removeFromLine(v){
      if(!v.ride)return;
      const r=v.ride;
      r.queue=r.queue.filter(w=>w!==v);
      if(r.rider===v)r.rider=null;
      v.ride=null;
    }
    function leave(v){
      removeFromLine(v);
      v.node.classList.remove('aboard','sitting');
      if(v.node.parentNode!==items)items.append(v.node);
      v.state='rest';
      v.target=null;
      v.wait=350;
      v.node.classList.remove('walking');
    }
    function visit(v){
      v.node.classList.remove('walking');
      const r=v.target && rides.get(v.target.id);
      if(v.target && site(v.target)){
        const [x,y]=at(...L.center(site(v.target)));
        v.left=x<v.pos[0];
      }
      if(!r || r.queue.length>=2) {
        v.state='rest';
        v.wait=800+Math.random()*900;
        return;
      }
      r.queue.push(v);
      v.ride=r;
      v.state='queue';
      v.wait=420;
    }
    function serve(v,dt){
      const r=v.ride;
      if(r.queue[0]!==v || r.rider)return;
      v.wait-=dt;
      if(v.wait>0)return;
      if(v.state==='service'){leave(v);return;}
      if(r.seats.length) {
        const n=r.seats.length;
        const phase=(r.phase-(r.wheel ? .5 : .25))*n;
        if(Math.abs(phase-Math.round(phase))<.09)board(v,r);
        return;
      }
      v.state='service';
      v.wait=r.entry.id==='bench'?3100:1150;
      v.node.classList.toggle('sitting',r.entry.id==='bench');
      const gift=gifts[r.entry.id];
      if(gift) {
        const alreadyHolding = (r.entry.id==='balloons' && v.art.id==='visitor-4') ||
          (r.entry.id==='ice-cream' && v.art.id==='visitor-3');
        v.node.querySelector('.souvenir svg').innerHTML=alreadyHolding?'':gift;
        v.gift=11000;
      }
    }

    function plan(v,target){
      const place=target && site(target);
      const end=place?L.front(place):L.PATHS[Math.floor(Math.random()*L.PATHS.length)];
      v.target=target;
      v.steps=L.route(v.point,end);
      v.state='walk';
      v.node.classList.add('walking');
    }
    function decide(v){
      const options=destinations().filter(a=>a!==v.target && site(a));
      const target=options.length && Math.random()<.8?options[Math.floor(Math.random()*options.length)]:null;
      plan(v,target);
    }
    function spawn(i) {
      const figure=guest(i,api.manifest,el);
      const {node}=figure;
      items.append(node);
      const available=destinations().filter(a=>site(a));
      const target=available.length?available[i%available.length]:null;
      const origin=target?L.front(site(target)):[14,15];
      const nearby=L.PATHS.filter(p=>dist(p,origin)>1 && dist(p,origin)<5);
      const point=nearby[(i*7)%nearby.length] || origin;
      const v={...figure,point,pos:worldPoint(point),speed:24+(i%5)*1.75,state:'rest',wait:i*80,gift:0};
      visitors.push(v);
      if(target)plan(v,target);
    }
    function syncCount(){
      const count=AA.park.visitorCount(ctx.progress);
      while(visitors.length<count)spawn(visitors.length);
      while(visitors.length>count){
        const v=visitors.pop();
        removeFromLine(v);
        v.node.remove();
      }
    }
    function invite(id) {
      const target=destinations().find(a=>a.id===id);
      if(!target || !site(target))return;
      const front=worldPoint(L.front(site(target)));
      const next=visitors.filter(v=>!v.ride).sort((a,b)=>dist(a.pos,front)-dist(b.pos,front))[0];
      if(next)next.nextTarget=target;
    }
    api.invite=invite;
    onTap.attraction=node=>{
      const id=node.dataset.id;
      const r=rides.get(id);
      if(r)r.boost=4000;
      invite(id);
      const amount=id==='popcorn'?11:5;
      for(let i=0;i<amount;i++) {
        const particle=el('i',id==='popcorn'?'kernel':'ride-spark');
        particle.style.setProperty('--fly-x',Math.round((Math.random()-.5)*70)+'px');
        particle.style.animationDelay=i*.05+'s';
        node.append(particle);
        particle.onanimationend=()=>particle.remove();
      }
    };

    function update(v,dt) {
      if(v.gift>0 && (v.gift-=dt)<=0)v.node.querySelector('.souvenir svg').replaceChildren();
      if(v.state==='riding')return;
      if(v.ride){serve(v,dt);return;}
      if(v.state==='rest'){
        if((v.wait-=dt)>0 && !v.nextTarget)return;
        decide(v);
      }
      // Finish the current step before turning toward a newly tapped ride.
      if(!v.edge){
        if(v.nextTarget){plan(v,v.nextTarget);v.nextTarget=null;}
        const end=v.steps.shift();
        if(!end){visit(v);return;}
        const dest=worldPoint(end);
        v.edge={end,t:0,length:Math.max(1,dist(v.pos,dest))};
        v.left=dest[0]<v.pos[0];
      }
      const e=v.edge;
      const t=e.t=Math.min(1,e.t+dt*v.speed/(1000*e.length));
      const [x,y]=v.point;
      const next=worldPoint([x+(e.end[0]-x)*t,y+(e.end[1]-y)*t]);
      // The paths run diagonally into the scene, so the illustrated
      // horizontal stride is only part of each full step.
      const cycle=v.art.height * v.art.stride * 4 / (256 * .61);
      v.phase=(v.phase+dist(v.pos,next)/cycle)%1;
      v.pos=next;
      if(t===1){v.point=e.end;v.edge=null;}
    }

    function draw(v,scale){
      if(v.state==='riding') {v.paint('seated',scale);return;}
      const walking=v.state==='walk' && !reduced.matches;
      v.paint(walking ? Math.round(v.phase*FRAMES)%FRAMES : 'still',scale);
      let [x,y]=v.pos;
      let z=y;
      if(v.ride) {
        const r=v.ride;
        const [u,w]=at(...L.center(site(r.entry)));
        const index=r.queue.indexOf(v);
        v.left=u<x;
        if(v.node.classList.contains('sitting')){x=u;y=w-1;}
        else if(index>0){x+=v.left?14:-14;y+=6;}
        z=Math.max(w+1,y);
      }
      v.node.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-100%)'+(v.left?' scaleX(-1)':'');
      const order=String(Math.round(z));
      if(v.node.style.zIndex!==order)v.node.style.zIndex=order;
    }
    let raf,last=performance.now();
    function frame(now) {
      if(!alive)return;
      const dt=Math.min(80,now-last);
      last=now;
      if(!document.hidden && !screen.querySelector('.park-sheet')) {
        for(const r of rides.values())turn(r,dt);
        const {panX,panY,vw,vh,scale}=api.view();
        for(const v of visitors){
          update(v,dt);
          const x=panX+v.pos[0]*scale,y=panY+v.pos[1]*scale;
          const off=v.state!=='riding' && (x< -100 || x>vw+100 || y< -100 || y>vh+180);
          if(v.off!==off){v.node.hidden=off;v.off=off;}
          if(!off)draw(v,scale);
        }
      }
      raf=requestAnimationFrame(frame);
    }
    function sync(){
      refreshRides();
      syncCount();
      for(const v of visitors){
        if(v.ride && rides.get(v.ride.entry.id)!==v.ride)leave(v);
        if(v.target && !destinations().includes(v.target))v.target=null;
        if(v.nextTarget && !destinations().includes(v.nextTarget))v.nextTarget=null;
        if(v.target && !v.ride && v.state==='walk') v.nextTarget=v.target;
      }
    }
    api.syncVisitors=sync;
    sync();
    raf=requestAnimationFrame(frame);
    return ()=>{alive=false;cancelAnimationFrame(raf);observer.disconnect();};
  });
})(self);
