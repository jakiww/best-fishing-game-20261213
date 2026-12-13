// A tiny seeded random generator (mulberry32) so a day on the lake
// can be replayed exactly — screenshots and tests use fixed seeds.

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => Math.floor(lo + next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    // Weighted pick over rows carrying a numeric `w`. Returns null
    // when the table is empty or every weight is zero, so callers
    // can treat "nothing bites" as a value, not an exception.
    weighted(rows) {
      let total = 0;
      for (const r of rows) total += r.w;
      if (!(total > 0)) return null;
      let roll = next() * total;
      for (const r of rows) { roll -= r.w; if (roll <= 0) return r; }
      return rows[rows.length - 1];
    },
  };
}
