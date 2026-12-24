// Deterministic pseudo-randomness.
//
// Every value the populator generates comes from here, so the same --seed always
// produces the same database. That matters for reproducing a bug against a known
// dataset and for the factory tests, which assert on generated rows.

/** mulberry32 — small, fast, good enough for test data. */
export const createRng = (seed = 1) => {
  let state = seed >>> 0;

  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const int = (min, max) => min + Math.floor(next() * (max - min + 1));
  const pick = (items) => items[int(0, items.length - 1)];
  const bool = (probability = 0.5) => next() < probability;

  const sample = (items, count) => {
    const pool = [...items];
    const take = Math.min(count, pool.length);
    const out = [];
    for (let i = 0; i < take; i += 1) {
      out.push(pool.splice(int(0, pool.length - 1), 1)[0]);
    }
    return out;
  };

  const shuffle = (items) => sample(items, items.length);

  /** Weighted pick: entries are [value, weight]. */
  const weighted = (entries) => {
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
    let roll = next() * total;
    for (const [value, weight] of entries) {
      roll -= weight;
      if (roll <= 0) return value;
    }
    return entries[entries.length - 1][0];
  };

  const decimal = (min, max, places = 2) => Number((min + next() * (max - min)).toFixed(places));

  return { next, int, pick, bool, sample, shuffle, weighted, decimal };
};

/** Deterministic UUID v4-shaped string, so generated rows can carry stable ids. */
export const createUuidFactory = (rng) => () => {
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 32; i += 1) {
    if (i === 12) {
      out += '4';
    } else if (i === 16) {
      out += hex[(rng.int(0, 15) & 0x3) | 0x8];
    } else {
      out += hex[rng.int(0, 15)];
    }
  }
  return `${out.slice(0, 8)}-${out.slice(8, 12)}-${out.slice(12, 16)}-${out.slice(16, 20)}-${out.slice(20)}`;
};

// --- date helpers -----------------------------------------------------------

export const toDateOnly = (date) => date.toISOString().slice(0, 10);

export const addDays = (date, days) => {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
};

/** Weekdays only, walking backwards from `end`. Attendance is not taken at weekends. */
export const recentSchoolDays = (end, count) => {
  const days = [];
  const cursor = new Date(end.getTime());

  while (days.length < count) {
    const weekday = cursor.getUTCDay();
    if (weekday !== 0 && weekday !== 6) {
      days.push(new Date(cursor.getTime()));
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  return days.reverse();
};
