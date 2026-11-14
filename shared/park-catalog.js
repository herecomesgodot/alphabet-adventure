// What can go in the park: a creature choice per letter, and attractions bought with stars.
(function (root) {
  'use strict';

  // Each creature starts with its letter's taught sound, except those marked
  // soundMatches: false (the panda says "U is for Unicorn" for those).
  const LIST = {
    A: ['Alligator', 'Ant', 'Axolotl'], B: ['Bear', 'Bunny', 'Bee'], C: ['Cat', 'Camel', 'Cow'],
    D: ['Dog', 'Dinosaur', 'Dragon'], E: ['Elephant', 'Elk', 'Elf'], F: ['Fox', 'Frog', 'Fairy'],
    G: ['Gorilla', 'Goose', 'Griffin'], H: ['Hippo', 'Horse', 'Hedgehog'], I: ['Iguana', 'Impala', 'Inchworm'],
    J: ['Jaguar', 'Jellyfish', 'Jackalope'], K: ['Kangaroo', 'Koala', 'Kitten'], L: ['Lion', 'Llama', 'Ladybug'],
    M: ['Monkey', 'Mermaid', 'Moose'], N: ['Narwhal', 'Newt', 'Numbat'], O: ['Octopus', 'Otter', 'Ostrich'],
    P: ['Penguin', 'Parrot', 'Pegasus'], Q: ['Quail', 'Quokka', 'Queen bee'], R: ['Rhino', 'Raccoon', 'Reindeer'],
    S: ['Seal', 'Sloth', 'Snake'], T: ['Tiger', 'Turtle', 'T. rex'], U: ['Unicorn', 'Umbrellabird'],
    V: ['Vampire bat', 'Vole', 'Velociraptor'], W: ['Whale', 'Walrus', 'Wolf'], X: ['Ox', 'X-ray fish'],
    Y: ['Yak', 'Yeti'], Z: ['Zebra', 'Zebu'],
  };
  const OFF_SOUND = ['unicorn', 'ox', 'x-ray-fish'];
  const WATER = ['narwhal', 'whale', 'jellyfish', 'seal', 'octopus', 'x-ray-fish'];

  const toId = (name) => name.toLowerCase().replace(/\./g, '').replace(/\s+/g, '-');

  const CREATURES = {};
  const byId = {};
  for (const L of Object.keys(LIST)) {
    CREATURES[L] = LIST[L].map((name) => {
      const id = toId(name);
      const c = { id, name, letter: L, soundMatches: !OFF_SOUND.includes(id), water: WATER.includes(id) };
      byId[id] = c;
      return c;
    });
  }

  const PRICE = { 1: 8, 2: 15, 3: 30, 4: 50, 5: 80 };
  const ATTRACTIONS = [
    ['balloons', 'Balloons', 1, 1], ['flowers', 'Flowers', 1, 1], ['bench', 'Bench', 1, 1],
    ['popcorn', 'Popcorn', 2, 1], ['ice-cream', 'Ice cream', 2, 1],
    ['carousel', 'Carousel', 3, 2], ['teacups', 'Teacups', 3, 2],
    ['ferris', 'Ferris wheel', 4, 2], ['bumper-cars', 'Bumper cars', 4, 2],
    ['coaster', 'Roller coaster', 5, 2],
  ].map(([id, name, tier, size]) => ({ id, name, tier, price: PRICE[tier], size }));

  const statueId = (L) => 'statue-' + L;
  const isStatue = (id) => /^statue-[A-Z]$/.test(id);

  function creatureById(id) {
    if (isStatue(id)) return { id, name: '', letter: id.slice(-1), soundMatches: true, water: false, statue: true };
    return byId[id] || null;
  }
  const attractionById = (id) => ATTRACTIONS.find((a) => a.id === id) || null;

  const api = { CREATURES, ATTRACTIONS, PRICE, statueId, isStatue, creatureById, attractionById };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else (root.AA = root.AA || {}).parkCatalog = api;
})(typeof self !== 'undefined' ? self : globalThis);
