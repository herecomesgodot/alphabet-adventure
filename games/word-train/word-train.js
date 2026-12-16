(function(root){
  'use strict';
  const AA=root.AA;
  let deck=[];
  AA.games['word-train']={
    mount(screen,ctx){
      const el=AA.app.el;
      const W=AA.words;
      if(deck.length<W.length)deck=W.deck(ctx.progress.stars===0);
      const lesson=W.round(ctx.progress,deck.splice(0,W.length));
      const reduced=matchMedia('(prefers-reduced-motion: reduce)');
      screen.classList.add('word-train');
      screen.innerHTML=AA.station.stage();
      const find=sel=>screen.querySelector(sel);
      const buddy=AA.buddy.mount(find('.driver'));
      const picture=find('.train-picture');
      const stars=find('.train-stars');
      const cars=find('.train-cars'),rack=find('.train-parcels');
      const train=find('.train-set');
      const replay=el('button','round-btn replay',AA.art.speakerIcon());
      replay.setAttribute('aria-label','Say it again');
      screen.append(replay);
      let alive=true,busy=false,held=null,selected=null,hint=null;
      let boxes=[],targets=[];
      const timers=new Set();
      function later(fn,ms){
        const timer=setTimeout(()=>{timers.delete(timer);if(alive)fn();},ms);
        timers.add(timer);
        return timer;
      }
      const wait=ms=>new Promise(resolve=>later(resolve,ms));
      const part=AA.clips.part;
      function wordPart(word=lesson.current.word){
        const creature='creature-'+word.toLowerCase();
        if(!AA.voice.recorded.has('train-'+word)&&AA.voice.recorded.has(creature))return part(creature);
        return part('train-'+word);
      }
      function prompt(){
        if(!alive||busy)return;
        const wrapped=lesson.current.tiles.some(t=>!t.open);
        buddy.say([wordPart(),part(wrapped?'train-open':'train-match')]);
      }
      function sayLetter(letter){
        return buddy.say(ctx.parts('sound',letter));
      }
      function outline(letter){
        const icon=el('span','car-letter',AA.art.letter(letter,{color:'#4a7186',width:18}));
        const stroke=icon.querySelector('path');
        const middle=stroke.cloneNode();
        middle.setAttribute('stroke-width','10');
        middle.setAttribute('stroke','var(--paper)');
        middle.classList.add('outline-gap');
        stroke.after(middle);
        return icon;
      }
      function select(id){
        selected=id;
        boxes.forEach((node,i)=>{
          node.classList.toggle('chosen',id===i);
          node.setAttribute('aria-pressed',String(id===i));
        });
        targets.forEach(node=>node.classList.remove('hint','near'));
      }
      function showHint(id){
        if(busy||selected!==id)return;
        for(const pos of lesson.current.matches(id))targets[pos].classList.add('hint');
      }
      function choose(id){
        const puzzle=lesson.current,tile=puzzle.tiles[id];
        if(busy||tile.slot!==null)return;
        clearTimeout(hint);
        select(id);
        const fresh=puzzle.reveal(id);
        if(fresh){
          boxes[id].classList.add('opened');
          boxes[id].setAttribute('aria-label',tile.letter+' block');
        }
        const parts=ctx.parts('sound',tile.letter);
        if(fresh&&puzzle.tiles.every(t=>t.open)&&puzzle.slots.every(v=>v===null)){
          parts.push(part('train-match'));
        }
        buddy.say(parts);
        hint=later(()=>showHint(id),4500);
      }
      async function complete(){
        busy=true;
        const index=lesson.turn;
        const solved=lesson.current;
        const more=lesson.advance();
        const saved=more?Promise.resolve():AA.app.saveIfDirty({dirty:true});
        const star=stars.children[index];
        stars.setAttribute('aria-valuenow',index+1);
        star.classList.add('earned');
        const r=star.getBoundingClientRect();
        AA.celebrate(screen,{x:(r.left+r.width/2)/screen.clientWidth*100,y:(r.top+r.height/2)/screen.clientHeight*100,speak:false});
        // Follow the whole word from left to right. Keep the lesson moving if
        // the device voice is slow to start or unavailable.
        for(let i=0;i<3;i++){
          if(!alive)return;
          const node=targets[i];
          node.classList.add('reading');
          await Promise.all([wait(355),Promise.race([sayLetter(solved.word[i]),wait(1400)])]);
          node.classList.remove('reading');
        }
        if(!alive)return;
        await Promise.all([wait(750),Promise.race([buddy.say([wordPart(solved.word)]),wait(1850)])]);
        if(!alive)return;
        buddy.set('cheer',1150);
        AA.voice.trainSound(true);
        train.classList.add('departing');
        await Promise.all([saved,wait(reduced.matches?320:1210)]);
        if(!alive)return;
        if(!more){
          await AA.app.endRound(screen);
          return;
        }
        train.classList.remove('departing');
        showWord();
      }
      function place(id,pos){
        if(busy||held||id===null)return;
        const puzzle=lesson.current,tile=puzzle.tiles[id];
        const result=puzzle.place(id,pos);
        if(result==='ignored')return;
        clearTimeout(hint);
        if(result==='retry'||result==='hint'){
          select(id);
          const box=boxes[id];
          box.classList.remove('retry');
          void box.offsetWidth;
          box.classList.add('retry');
          if(result==='hint'){
            showHint(id);
            buddy.say([part('train-help')]);
          }else{
            sayLetter(tile.letter);
            hint=later(()=>showHint(id),4000);
          }
          return;
        }
        select(null);
        boxes[id].classList.add('packed');
        boxes[id].disabled=true;
        const target=targets[pos];
        target.classList.add('loaded');
        AA.voice.trainSound(false);
        target.setAttribute('aria-label',tile.letter+' loaded');
        target.disabled=true;
        if(result==='solved')complete();
        else sayLetter(tile.letter);
      }
      function slotAt(x,y){
        let nearest=null,distance=Infinity;
        for(let i=0;i<targets.length;i++){
          if(targets[i].disabled)continue;
          const rect=targets[i].getBoundingClientRect();
          const dx=Math.abs(x-rect.left-rect.width*.5);
          const dy=Math.abs(y-rect.top-rect.height*.5);
          const d=Math.hypot(dx,dy);
          if(dx<rect.width*.61&&dy<rect.height*.73&&d<distance){
            nearest=i;
            distance=d;
          }
        }
        return nearest;
      }
      function stopDrag(){
        if(!held)return;
        const old=held;held=null;
        old.ghost?.remove();
        old.box.classList.remove('moving');
        if(old.box.hasPointerCapture(old.pointer))old.box.releasePointerCapture(old.pointer);
        targets.forEach(n=>n.classList.remove('near'));
      }
      function bindBox(box,id){
        box.addEventListener('pointerdown',e=>{
          if(busy||held||!e.isPrimary||e.button!==0||box.disabled)return;
          e.preventDefault();
          clearTimeout(hint);
          held={pointer:e.pointerId,box,id,x:e.clientX,y:e.clientY,ghost:null};
          box.setPointerCapture(e.pointerId);
        });
        box.addEventListener('pointermove',e=>{
          if(!held||held.pointer!==e.pointerId)return;
          const {clientX:x,clientY:y}=e;
          if(!held.ghost){
            if(Math.hypot(held.x-x,held.y-y)<8)return;
            choose(id);
            held.ghost=box.querySelector('.train-block').cloneNode(true);
            held.ghost.classList.add('carried');
            held.ghost.setAttribute('aria-hidden','true');
            screen.append(held.ghost);
            box.classList.add('moving');
          }
          held.ghost.style.left=x+'px';
          held.ghost.style.top=y+'px';
          const hit=slotAt(x,y);
          targets.forEach((n,i)=>n.classList.toggle('near',i===hit));
        });
        box.addEventListener('pointerup',e=>{
          if(!held||held.pointer!==e.pointerId)return;
          const drag=!!held.ghost;
          const pos=slotAt(e.clientX,e.clientY);
          stopDrag();
          if(!drag)choose(id);
          else if(pos!==null)place(id,pos);
        });
        for(const ev of ['lostpointercapture','pointercancel']){
          box.addEventListener(ev,e=>{if(held?.pointer===e.pointerId)stopDrag();});
        }
        box.addEventListener('click',e=>{if(!e.detail&&!held)choose(id);});
      }
      function showWord(){
        selected=null;
        busy=false;
        const puzzle=lesson.current;
        const at=W.words.indexOf(puzzle.word);
        picture.firstChild.style.backgroundPosition=(at%5*25)+'% '+(Math.floor(at/5)*50)+'%';
        picture.setAttribute('aria-label','Say '+puzzle.word.toLowerCase());
        targets=[...puzzle.word].map((letter,i)=>{
          const car=el('button','train-car',AA.station.wheels);
          car.setAttribute('aria-label','Match '+letter+', car '+(i+1));
          car.append(outline(letter));
          car.addEventListener('click',()=>{
            if(busy||held)return;
            if(selected===null)sayLetter(letter);
            else place(selected,i);
          });
          return car;
        });
        boxes=puzzle.tiles.map((tile,id)=>{
          const box=el('button','parcel',AA.station.gift);
          box.setAttribute('aria-label','Open present '+(id+1));
          box.append(el('span','train-block',AA.art.letter(tile.letter,{color:'#123f60',width:15})));
          bindBox(box,id);
          return box;
        });
        cars.replaceChildren(...targets);
        rack.replaceChildren(...boxes);
        train.classList.remove('rolling-in');
        void train.offsetWidth;
        train.classList.add('rolling-in');
        later(()=>{if(!held&&puzzle.tiles.every(v=>!v.open))prompt();},380);
      }
      replay.addEventListener('click',prompt);
      picture.addEventListener('click',()=>{if(!busy)buddy.say([wordPart()]);});
      addEventListener('resize',stopDrag);
      showWord();
      return ()=>{
        alive=false;
        stopDrag();
        for(const t of timers)clearTimeout(t);
        removeEventListener('resize',stopDrag);
      };
    }
  };
})(self);
