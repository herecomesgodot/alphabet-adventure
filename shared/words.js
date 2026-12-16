// Picture order is shared with the Blender picture sheet. Each tile has an
// identity, so the two B blocks in BIB can be used in either order.
(function(root){
  'use strict';
  const E=root.AA?.engine || require('./engine.js');
  const words=['CAT','HAT','JAM','BED','HEN','NET','PIG','PIN','BIB','DOG','LOG','POT','SUN','BUS','CUP'];
  const length=3;
  function deck(intro,rng=Math.random){
    const first=intro ? ['CAT','HAT','SUN'] : [];
    return first.concat(E.shuffle(words.filter(w=>!first.includes(w)),rng));
  }
  function puzzle(word,rng=Math.random){
    const letters=E.shuffle([...word],rng);
    if(letters.join('')===word)letters.push(letters.shift());
    const tiles=letters.map(letter=>({letter,open:false,slot:null,misses:0}));
    const slots=[null,null,null];
    function reveal(id){
      const tile=tiles[id];
      if(!tile||tile.open)return false;
      tile.open=true;
      return true;
    }
    function matches(id){
      return slots.flatMap((index,i)=>index===null && word[i]===tiles[id]?.letter ? [i] : []);
    }
    function place(id,index){
      const tile=tiles[id];
      if(!tile?.open||tile.slot!==null||slots[index]!==null)return 'ignored';
      if(tile.letter!==word[index]){
        tile.misses++;
        return tile.misses>=2?'hint':'retry';
      }
      tile.slot=index;
      slots[index]=id;
      return slots.includes(null)?'placed':'solved';
    }
    return {word,tiles,slots,matches,reveal,place};
  }
  function round(progress,list,rng=Math.random){
    let turn=0,finished=false,current=puzzle(list[0],rng);
    return {
      get current(){return current;},
      get turn(){return turn;},
      advance(){
        if(finished||current.slots.includes(null))return false;
        if(++turn<length){
          current=puzzle(list[turn],rng);
          return true;
        }
        // These are supported matches with visible outlines. Only the earned
        // park star is recorded, just like a completed tracing round.
        finished=true;
        E.finishRound(progress);
        return false;
      }
    };
  }
  const api={words,length,deck,puzzle,round};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.AA.words=api;
})(typeof self!=='undefined'?self:globalThis);
