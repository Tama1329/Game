import test from 'node:test';
import assert from 'node:assert/strict';
import { createRng, hashSeedString, getTodayDailySeed } from '../src/core/rng.js';

test('deterministic PRNG produces identical sequences for same seed', () => {
  const a = createRng('FOUNDRY-2026');
  const b = createRng('FOUNDRY-2026');
  const seqA = Array.from({ length: 20 }, () => a.next());
  const seqB = Array.from({ length: 20 }, () => b.next());
  assert.deepEqual(seqA, seqB);
});

test('forked RNGs are deterministic and isolated', () => {
  const root1 = createRng('ALPHA');
  const root2 = createRng('ALPHA');
  const f1 = root1.fork('drop:1:1:0');
  root1.next();
  root1.next();
  const f2 = root2.fork('drop:1:1:0');
  assert.equal(f1.int(1, 10000), f2.int(1, 10000));
  assert.notEqual(hashSeedString('ALPHA'), hashSeedString('BETA'));
});

test('getTodayDailySeed formats UTC YYYY-MM-DD cleanly', () => {
  const d = new Date('2026-12-26T17:30:00Z');
  assert.equal(getTodayDailySeed(d), 'DAILY-2026-12-26');
});
