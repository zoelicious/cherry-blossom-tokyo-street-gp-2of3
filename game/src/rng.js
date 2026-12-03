// Seeded random numbers (mulberry32). Screenshot setups and the city layout
// must look identical on every load, so nothing in the game rolls dice from
// Math.random at build time — it takes a seeded rng instead.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(rng, min, max) {
  return min + rng() * (max - min);
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length) % list.length];
}

// A deterministic integer in [min, max] — used for window lights and
// building heights so the city never reshuffles between loads.
export function intRange(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}
