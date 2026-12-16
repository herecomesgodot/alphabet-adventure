// Every spoken clip, its device-voice fallback text, and how prompts are built from them.
(function (root) {
  'use strict';
  const D = root.AA && root.AA.data ? root.AA.data : require('./data.js');
  const P = root.AA && root.AA.parkCatalog ? root.AA.parkCatalog : require('./park-catalog.js');

  const W = root.AA?.words || (typeof require==='function' ? require('./words.js') : {words:[]});
  const CATALOGUE = {};
  for (const L of D.LETTERS) {
    CATALOGUE['sound-' + L] = { text: L, group: 'sound' };
    CATALOGUE['name-' + L] = { text: L, group: 'name' };
  }
  const add = (group, entries) => {
    for (const [id, text] of entries) CATALOGUE[id] = { text, group };
  };
  add('child', [['child-name', '']]);
  add('instruction', [
    ['pop-the', 'Pop the'], ['where-is', "Where's"], ['can-you-find', 'Can you find'],
    ['trace-the', "Let's trace"], ['thats', "That's"], ['like', 'like'],
  ]);
  add('train', [
    ['train-open','Tap the presents.'],
    ['train-match','Move each letter to its match.'],
    ['train-help','Try this one.'],
    ...W.words.map(word=>['train-'+word,word[0]+word.slice(1).toLowerCase()]),
  ]);
  add('praise', [
    ['praise-1', 'You did it!'], ['praise-2', 'Great job!'], ['praise-3', 'Wow!'], ['praise-4', 'Yes!'],
    ['praise-5', 'Super!'], ['praise-6', 'You found it!'], ['praise-7', 'Hooray!'], ['praise-8', 'Amazing!'],
  ]);
  add('other', [
    ['hi', 'Hi'], ['goodbye', 'Bye bye! See you soon'], ['rest', 'Time to rest. Night night!'],
    ['sticker-new', 'A new sticker!'],
  ]);
  add('park', [
    ['pick-site', 'Tap a glowing spot!'], ['pick-move', 'What shall we move?'],
    ['pick-friend', 'Pick a friend!'], ['or', 'or'], ['we-built', 'Look what we built!'],
    ['says', 'says'], ['is-for', 'is for'], ['is-in', 'is in'],
  ]);
  for (const L of D.LETTERS) {
    for (const c of P.CREATURES[L]) CATALOGUE['creature-' + c.id] = { text: c.name, group: 'park' };
  }

  const part = (id) => ({ id, text: CATALOGUE[id].text });

  function letterPart(L, recorded) {
    return part(recorded.has('sound-' + L) ? 'sound-' + L : 'name-' + L);
  }

  const LEAD = { pop: 'pop-the', where: 'where-is', find: 'can-you-find', trace: 'trace-the' };

  // Letter sound when the creature starts with it; otherwise the letter's name.
  function creatureLetter(L, recorded, id) {
    const c = P.creatureById(id);
    return c && !c.soundMatches ? part('name-' + L) : letterPart(L, recorded);
  }

  // extra: a creature id for 'meet', a list of creature ids for 'offer'.
  function compose(kind, letter, recorded, extra) {
    if (kind === 'meet') {
      const c = P.creatureById(extra);
      if (c && !c.soundMatches) return [part('name-' + letter), part(extra === 'ox' ? 'is-in' : 'is-for'), part('creature-' + extra)];
      return [letterPart(letter, recorded), part('creature-' + extra)];
    }
    if (kind === 'offer') {
      const names = extra.filter((id) => CATALOGUE['creature-' + id]).map((id) => part('creature-' + id));
      if (names.length > 1) names.splice(names.length - 1, 0, part('or'));
      return [creatureLetter(letter, recorded, extra[0]), part('pick-friend')].concat(names);
    }
    if (kind === 'greet') return [part('hi'), part('child-name')];
    if (kind === 'thats') return [part('thats'), part('name-' + letter)];
    if (kind === 'sound') return [letterPart(letter, recorded)];
    return [part(LEAD[kind]), letterPart(letter, recorded)];
  }

  const PRAISE_IDS = Object.keys(CATALOGUE).filter((id) => CATALOGUE[id].group === 'praise');

  const api = { CATALOGUE, PRAISE_IDS, compose, part };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else (root.AA = root.AA || {}).clips = api;
})(typeof self !== 'undefined' ? self : globalThis);
