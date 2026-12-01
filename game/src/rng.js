// Seeded RNG for Embervale: deterministic world generation from one seed.
window.EV = window.EV || {};

EV.makeRng = function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

EV.randRange = function randRange(rng, min, max) {
  return min + rng() * (max - min);
};

EV.randInt = function randInt(rng, min, max) {
  return Math.floor(EV.randRange(rng, min, max + 1));
};

EV.pick = function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
};
