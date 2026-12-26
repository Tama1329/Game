/**
 * Deterministic PRNG utilities (Mulberry32 + FNV-1a string seed hashing)
 * Supports standard random runs, custom alphanumeric seeds, and YYYY-MM-DD daily challenges.
 */

export function hashSeedString(input) {
  const str = String(input ?? 'DROPWORKS');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 0x9e3779b9;
}

export function createRng(seedInput) {
  let state = typeof seedInput === 'number'
    ? (seedInput >>> 0) || 0x6d2b79f5
    : hashSeedString(seedInput);

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    getState() {
      return state >>> 0;
    },
    setState(newState) {
      state = (newState >>> 0) || 0x6d2b79f5;
    },
    range(min, max) {
      return min + next() * (max - min);
    },
    int(min, maxInclusive) {
      return Math.floor(min + next() * (maxInclusive - min + 1));
    },
    chance(probability) {
      return next() < probability;
    },
    pick(array) {
      if (!array || array.length === 0) return undefined;
      return array[Math.floor(next() * array.length)];
    },
    shuffle(array) {
      const copy = [...array];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    },
    fork(salt = '') {
      const combined = `${state}:${salt}`;
      return createRng(hashSeedString(combined));
    }
  };
}

export function generateRandomSeedCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function getTodayDailySeed(dateObj = new Date()) {
  const y = dateObj.getUTCFullYear();
  const m = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getUTCDate()).padStart(2, '0');
  return `DAILY-${y}-${m}-${d}`;
}
