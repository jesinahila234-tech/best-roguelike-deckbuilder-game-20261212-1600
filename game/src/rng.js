// rng.js — seedable random numbers, so a run (and every screenshot) is reproducible.
// A tiny mulberry32 generator: same seed in, same shuffled deck and same map out.

export function hashSeed(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < String(text).length; i++) {
    h ^= String(text).charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export class Rng {
  constructor(seed) {
    this.state = (typeof seed === 'number' ? seed >>> 0 : hashSeed(seed ?? 'ember')) || 1;
    this.seedLabel = String(seed ?? 'ember');
  }
  next() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(min, max) { return min + Math.floor(this.next() * (max - min + 1)); }
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
  chance(p) { return this.next() < p; }
  shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  // Weighted pick from [{item, w}] entries.
  weighted(entries) {
    const total = entries.reduce((s, e) => s + e.w, 0);
    let roll = this.next() * total;
    for (const e of entries) { roll -= e.w; if (roll <= 0) return e.item; }
    return entries[entries.length - 1].item;
  }
}
