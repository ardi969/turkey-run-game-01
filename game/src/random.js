// A tiny seeded random generator (mulberry32) so a screenshot seed always
// replays the same farm, the same knives and the same corn.

export function makeRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [min, max). */
export function randomInt(random, min, max) {
  return min + Math.floor(random() * (max - min));
}

/** Pick one entry of an array. */
export function randomPick(random, list) {
  return list[Math.floor(random() * list.length)];
}

/** A number in [min, max). */
export function randomRange(random, min, max) {
  return min + random() * (max - min);
}
