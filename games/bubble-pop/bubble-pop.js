// Bubble Pop. The six pearls show progress through one lesson without a timer.
(function(root){
  'use strict';
  const AA=root.AA;
  AA.games=AA.games||{};
  AA.games['bubble-pop']={
    mount(screen,ctx){
      const el=AA.app.el;
      screen.classList.add('sea');
      screen.innerHTML=`<div aria-hidden="true" class="dive-depth">
  <canvas class="reef-view"></canvas>
  <canvas class="reef-life"></canvas>
  <img class="reef-edge reef-west" src="art/reef/reef-0.webp" alt="">
  <img class="reef-edge reef-east" src="art/reef/reef-1.webp" alt="">
</div>
<div class="panda-sub" aria-hidden="true">
  <svg viewBox="0 0 228 144" class="hull">
    <defs>
      <linearGradient id="honey" x2="0" y2="1">
        <stop stop-color="#fffabb"/><stop offset=".17" stop-color="#ffdc39"/><stop offset=".63" stop-color="#ffb817"/><stop offset="1" stop-color="#eb591b"/>
      </linearGradient>
      <linearGradient id="rim" x2=".25" y2="1">
        <stop stop-color="#fffbc7"/><stop offset=".48" stop-color="#ffab3c"/><stop offset="1" stop-color="#d24e20"/>
      </linearGradient>
      <radialGradient id="glass" cx=".42" cy=".32" r=".67">
        <stop stop-color="#87f8ff"/><stop offset=".68" stop-color="#41ccec"/><stop offset="1" stop-color="#0766ac"/>
      </radialGradient>
    </defs>
    <path d="M81 44V19Q81 13 74 13H59" fill="none" stroke="#195887" stroke-width="13" stroke-linejoin="round"/>
    <path d="M81 44V19Q81 13 74 13H59" fill="none" stroke="#ffd220" stroke-width="8"/>
    <rect x="55" y="5" width="10" height="17" rx="4" fill="#ed5830"/>
    <path d="M56 67Q29 36 45 34Q78 40 84 68M54 97Q27 132 47 126Q73 120 86 97" fill="#ff723a" stroke="#bd4e29" stroke-width="3"/>
    <rect x="21" y="76" width="38" height="14" rx="5" fill="#26678c"/>
    <g class="rotor" fill="#ff6948" stroke="#cc492e" stroke-width="2">
      <ellipse cx="23" cy="69" rx="7" ry="16" transform="rotate(17 23 69)"/>
      <ellipse cx="15" cy="97" rx="7" ry="16" transform="rotate(17 15 97)"/>
    </g>
    <circle cx="19" cy="83" r="7" fill="#fff38d"/>
    <path d="M47 61Q64 34 133 29Q196 22 205 77Q213 121 154 132Q92 142 51 108Q29 85 47 61Z" fill="url(#honey)" stroke="#d77722" stroke-width="2.5"/>
    <path d="M53 66Q73 44 94 44" stroke="#fff9af" stroke-linecap="round" stroke-width="7" fill="none"/>
    <path d="M60 105Q117 139 194 106" stroke="#ffda36" fill="none" stroke-width="5"/>
    <rect x="197" y="69" width="18" height="29" rx="8" fill="#215681"/>
    <ellipse cx="213" cy="83" rx="8" ry="12" fill="#fff9a9"/>
    <circle cx="131" cy="78" r="59" fill="#d96b22"/>
    <circle cx="131" cy="76" r="59" fill="url(#rim)" stroke="#ed9533" stroke-width="2"/>
    <circle cx="131" cy="76" r="50" fill="url(#glass)" stroke="#146491" stroke-width="5"/>
    <g fill="#fffec4">
      <circle cx="131" cy="20" r="2.45"/><circle cx="131" cy="132" r="2.45"/>
      <circle cx="75" cy="76" r="2.45"/><circle cx="187" cy="76" r="2.45"/>
      <circle cx="91" cy="36" r="2.45"/><circle cx="171" cy="36" r="2.45"/>
      <circle cx="91" cy="116" r="2.45"/><circle cx="171" cy="116" r="2.45"/>
    </g>
  </svg>
  <div class="sea-buddy"></div>
  <svg viewBox="0 0 228 144" class="lens">
    <path d="M91 59Q96 43 113 37" fill="none" stroke="white" stroke-linecap="round" stroke-width="6" opacity=".63"/>
    <path d="M154 112Q164 106 169 96" fill="none" stroke="#bdfbff" stroke-linecap="round" stroke-width="4" opacity=".75"/>
  </svg>
  <i></i><i></i><i></i>
</div>
<div class="shell-bank" role="progressbar" aria-label="Pearls collected" aria-valuemin="0" aria-valuemax="6" aria-valuenow="0">
  <svg viewBox="0 0 300 94" aria-hidden="true">
    <defs>
      <linearGradient id="fluted" x2="0" y2="1">
        <stop stop-color="#fff7cf"/><stop offset=".22" stop-color="#ffb8b2"/><stop offset=".65" stop-color="#fc7699"/><stop offset="1" stop-color="#ad3c79"/>
      </linearGradient>
      <linearGradient id="mussel" x2="0" y2="1">
        <stop stop-color="#ffd6bf"/><stop offset=".4" stop-color="#ff9d94"/><stop offset="1" stop-color="#d45081"/>
      </linearGradient>
    </defs>
    <ellipse cx="148" cy="79" rx="123" ry="12" fill="#994926" opacity=".23"/>
    <path d="M19 62Q-3 25 41 25Q48 6 85 14Q110 -2 132 9Q152 -3 171 9Q202 0 216 15Q247 6 259 26Q303 25 279 62Z" stroke="#d66882" stroke-width="2.5" fill="url(#fluted)"/>
    <path d="M40 25L68 57M85 15L105 51M131 9L138 51M171 9L161 51M216 15L195 51M259 26L232 57" stroke="#ed7d95" stroke-width="5" fill="none"/>
    <path d="M13 50C27 22 273 22 287 50Q293 86 150 87Q7 86 13 50" fill="url(#mussel)" stroke="#df6485" stroke-width="2"/>
    <ellipse cx="150" cy="51" rx="133" ry="24" fill="#873975" stroke="#ffe7bf" stroke-width="5"/>
    <path d="M47 70Q150 95 253 70" stroke="#ffe2ad" fill="none" stroke-width="4" stroke-linecap="round"/>
  </svg>
  <div class="pearl-row"></div>
</div>`;
      const lagoon=AA.lagoon(screen);
      const field=el('div','bubble-field');
      const buddy=AA.buddy.mount(screen.querySelector('.sea-buddy'));
      const replay=el('button','replay round-btn',AA.art.speakerIcon());
      replay.setAttribute('aria-label','Say it again');
      screen.append(field,replay);
      const round=AA.app.newRound();
      const bank=screen.querySelector('.shell-bank');
      const row=bank.querySelector('.pearl-row');
      bank.setAttribute('aria-valuemax',String(round.length));
      const slots=Array.from({length:round.length},()=>el('span','pearl-slot'));
      row.append(...slots);
      const motion=matchMedia('(prefers-reduced-motion: reduce)');
      let bubbles=[],busy=false,alive=true,raf,last=performance.now(),time=0;
      let pearlTimer,initial;
      const prompt=()=>buddy.say(ctx.parts('pop',round.prompt.target));
      replay.addEventListener('click',()=>{
        clearTimeout(initial);
        if(!busy)prompt();
      });
      function touchWater(e){
        if(!busy&&!motion.matches&&!e.target.closest('button'))lagoon.react(e.clientX,e.clientY,false);
      }
      screen.addEventListener('pointerdown',touchWater);

      function layout(){
        const w=field.clientWidth,h=field.clientHeight,n=bubbles.length;
        // On a tall phone three letters form a triangle, four use two rows.
        const rows=n>2&&h>w*.84 ? 2 : 1;
        const width=w/(rows===2?2:n);
        const height=h/rows;
        const size=Math.min(width*.81,height*(rows===2 ? .79:.68),224);
        bubbles.forEach((b,i)=>{
          const column=rows===2?i%2:i;
          b.el.style.width=b.el.style.height=size+'px';
          b.x=(rows===2&&n===3&&i===2?w/2:(column+.5)*width)-size/2;
          b.y=height*(rows===2?Math.floor(i/2)+.5:(i%2===0 ? .41:.59))-size/2;
          b.dx=Math.min((width-size)*.36,size*.086);
          b.dy=Math.min((height-size)*.24,h*(rows===2 ? .036:.088));
        });
        position();
      }
      function position(){
        for(const b of bubbles){
          if(b.popped)continue;
          const a=time*.81+b.phase;
          const x=b.x+(motion.matches?0:b.dx*Math.sin(a*.87));
          const y=b.y+(motion.matches?0:b.dy*Math.sin(a));
          b.el.style.transform='translate3d('+x+'px,'+y+'px,0)';
        }
      }
      function makeBubbles(){
        bubbles=round.prompt.choices.map((letter,i)=>{
          const b={letter,phase:time*.2+i*2.74,el:el('button','bubble')};
          b.el.innerHTML=AA.art.letter(letter,{color:'#073e65',width:14});
          b.el.setAttribute('aria-label',letter);
          b.el.addEventListener('pointerdown',e=>{e.preventDefault();onTap(b);});
          b.el.addEventListener('click',e=>{if(e.detail===0)onTap(b);});
          return b;
        });
        field.replaceChildren(...bubbles.map(b=>b.el));
        layout();
      }
      function frame(now){
        if(!alive)return;
        const dt=Math.min(.055,Math.max(0,(now-last)/1000));
        last=now;
        if(!motion.matches&&!document.hidden){
          time+=dt;
          position();
          lagoon.tick(dt,false);
        }
        raf=requestAnimationFrame(frame);
      }
      function collect(x,y){
        const index=round.prompt.index;
        const slot=slots[index];
        const fill=()=>{
          slot.classList.add('collected');
          bank.setAttribute('aria-valuenow',index+1);
          if(index+1===slots.length){
            bank.classList.add('full');
            if(!motion.matches){
              screen.classList.add('reef-finale');
              lagoon.hatch(bank.getBoundingClientRect(),slots.length);
            }
          }
        };
        if(motion.matches){fill();return;}
        lagoon.react(x,y,true);
        const destination=slot.getBoundingClientRect();
        const pearl=el('i','flying-pearl');
        pearl.style.left=x+'px';
        pearl.style.top=y+'px';
        pearl.style.setProperty('--to-x',destination.left+destination.width*.5-x+'px');
        pearl.style.setProperty('--to-y',destination.top+destination.height*.5-y+'px');
        screen.appendChild(pearl);
        pearlTimer=setTimeout(()=>{
          pearl.remove();
          if(alive)fill();
        },690);
      }
      async function onTap(b){
        if(busy||b.popped||!alive)return;
        clearTimeout(initial);
        const r=round.tap(b.letter);
        if(r.result==='ignored')return;
        const rect=b.el.getBoundingClientRect();
        const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
        if(r.result==='wrong'){
          b.el.classList.remove('wobble');
          void b.el.offsetWidth;
          b.el.classList.add('wobble');
          if(!motion.matches)lagoon.react(x,y,false);
          if(r.glow)bubbles.find(v=>v.letter===round.prompt.target).el.classList.add('glow');
          await buddy.say(ctx.parts('thats',b.letter).concat(ctx.parts('find',round.prompt.target)));
          return;
        }
        busy=true;
        b.popped=true;
        b.el.classList.add('popped');
        buddy.set('cheer',1300);
        AA.voice.bubblePop();
        collect(x,y);
        const saving=AA.app.saveIfDirty(round);
        const finale=round.prompt.index+1===slots.length&&!motion.matches;
        await Promise.all([
          saving,
          AA.celebrate(screen,{x:x/screen.clientWidth*100,y:y/screen.clientHeight*100}),
          finale?new Promise(done=>setTimeout(done,2670)):null
        ]);
        if(!alive)return;
        if(round.next()){
          makeBubbles();busy=false;prompt();
        }else{
          await AA.app.finishRound(screen,round);
        }
      }
      function resize(){
        layout();
        lagoon.resize();
        lagoon.tick(0,motion.matches);
      }
      addEventListener('resize',resize);
      motion.addEventListener('change',resize);
      makeBubbles();
      lagoon.tick(0,motion.matches);
      raf=requestAnimationFrame(frame);
      initial=setTimeout(()=>{if(alive&&!busy)prompt();},300);
      return ()=>{
        alive=false;
        clearTimeout(initial);
        clearTimeout(pearlTimer);
        cancelAnimationFrame(raf);
        screen.removeEventListener('pointerdown',touchWater);
        removeEventListener('resize',resize);
        motion.removeEventListener('change',resize);
      };
    }
  };
})(self);
