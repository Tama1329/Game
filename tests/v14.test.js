import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import {
  PEG_TYPES,
  RELICS,
  FOUNDRY_EVENTS
} from '../src/core/catalog.js';
import { createDropSimulation } from '../src/core/physics.js';
import { createRng } from '../src/core/rng.js';
import {
  createNewRun,
  computeMaxDropsForRound,
  generateWorkshopShop,
  resolveFoundryEvent,
  advanceToNextRound,
  recordRunToProfile,
  generateDailyRivalEntries
} from '../src/core/runState.js';
import { createDefaultProfile } from '../src/core/storage.js';
import {
  generateUnlockKey,
  exportRunProof,
  importRunProof,
  verifyUnlockKeyWithBackend,
  syncCloudSave,
  syncCloudLeaderboard
} from '../src/core/monetization.js';
import { createReferenceBackendServer } from '../packaging/reference-backend-server.mjs';

test('v1.4 catalog contains 20 pegs, 23 relics, and 6 foundry events', () => {
  assert.equal(Object.keys(PEG_TYPES).length, 20);
  assert.equal(RELICS.length, 23);
  assert.equal(FOUNDRY_EVENTS.length, 6);
  assert.equal(PEG_TYPES.magnet_vortex.rarity, 'uncommon');
  assert.equal(PEG_TYPES.echo_bell.rarity, 'rare');
  assert.equal(PEG_TYPES.supernova_core.rarity, 'legendary');
});

test('new v1.4 pegs (magnet_vortex, echo_bell, supernova_core) and relics simulate cleanly', () => {
  const pegs = [
    { x: 300, y: 170, type: 'magnet_vortex', bonusSparks: 0 },
    { x: 300, y: 230, type: 'echo_bell', bonusSparks: 0 },
    { x: 250, y: 250, type: 'brass_bumper', bonusSparks: 0 },
    { x: 350, y: 250, type: 'amp_gear', bonusSparks: 0 },
    { x: 300, y: 310, type: 'supernova_core', bonusSparks: 0 }
  ];
  const sim = createDropSimulation({
    pegs,
    tableId: 'standard_mill',
    relicIds: ['echo_tuner', 'amp_conduit', 'phoenix_crucible'],
    orbTypeId: 'steel',
    launchX: 300,
    aimX: 300,
    aimY: 250,
    rng: createRng('V14SIM')
  });

  const allEvents = [];
  let finished = null;
  for (let i = 0; i < 600 && !finished; i++) {
    const step = sim.stepFrame(1 / 60);
    allEvents.push(...step.events);
    if (step.finished) finished = step.summary;
  }
  assert.ok(finished, 'drop simulation should finish within 600 frames');
  assert.ok(finished.output > 0, 'output should be positive');
  assert.ok(allEvents.some((e) => e.type === 'sonic_ring'), 'should emit sonic_ring from vortex/echo_bell');
  assert.ok(allEvents.some((e) => e.type === 'peg_hit' && e.isRemote), 'echo_bell should trigger remote peg_hit via activatePeg');
});

test('all 6 Foundry Events resolve cleanly for Choice A and B, including guards and bonusDropsNextRound', () => {
  const profile = createDefaultProfile();

  for (const ev of FOUNDRY_EVENTS) {
    for (const choice of ['A', 'B']) {
      const run = createNewRun({ mode: 'standard', seed: `EV_${ev.id}_${choice}` });
      run.cash = 20;
      run.phase = 'shop';
      run.shop = generateWorkshopShop(run);
      run.shop.foundryEvent = { id: ev.id, resolved: false, chosen: null };

      const res = resolveFoundryEvent(run, choice, profile);
      assert.equal(res.ok, true, `Event ${ev.id} choice ${choice} should succeed`);
      assert.equal(run.shop.foundryEvent.resolved, true);
      assert.equal(run.shop.foundryEvent.chosen, choice);

      const dup = resolveFoundryEvent(run, choice, profile);
      assert.equal(dup.ok, false);
      assert.equal(dup.reason, 'resolved');
    }
  }

  // Cash guard on rogue_tinkerer A
  const poorRun = createNewRun({ mode: 'standard', seed: 'EV_POOR' });
  poorRun.cash = 0;
  poorRun.phase = 'shop';
  poorRun.shop = generateWorkshopShop(poorRun);
  poorRun.shop.foundryEvent = { id: 'rogue_tinkerer', resolved: false, chosen: null };
  assert.equal(resolveFoundryEvent(poorRun, 'A', profile).reason, 'cash');

  // Relics full guard on guild_auditor A
  const fullRun = createNewRun({ mode: 'standard', seed: 'EV_FULL' });
  fullRun.cash = 20;
  fullRun.relics = ['oil_can', 'slag_furnace', 'copper_coil', 'magnet_boots', 'lucky_coin'];
  fullRun.phase = 'shop';
  fullRun.shop = generateWorkshopShop(fullRun);
  fullRun.shop.foundryEvent = { id: 'guild_auditor', resolved: false, chosen: null };
  assert.equal(resolveFoundryEvent(fullRun, 'A', profile).reason, 'relics_full');

  // Overclock Rite A grants +1 extra drop on next round
  const ocRun = createNewRun({ mode: 'standard', seed: 'EV_OC' });
  ocRun.phase = 'shop';
  ocRun.shop = generateWorkshopShop(ocRun);
  ocRun.shop.foundryEvent = { id: 'overclock_rite', resolved: false, chosen: null };
  const baseDrops = computeMaxDropsForRound(ocRun.stakeId, ocRun.relics);
  assert.equal(resolveFoundryEvent(ocRun, 'A', profile).ok, true);
  assert.equal(ocRun.bonusDropsNextRound, 1);
  advanceToNextRound(ocRun);
  assert.equal(ocRun.dropsRemaining, baseDrops + 1);
  assert.equal(ocRun.bonusDropsNextRound, 0);
});

test('leaderboard recording, deterministic daily rivals, and signed DWR1 run proof verification', () => {
  const rivalsA = generateDailyRivalEntries('DAILY-2026-12-28');
  const rivalsB = generateDailyRivalEntries('DAILY-2026-12-28');
  assert.equal(rivalsA.length, 6);
  assert.deepEqual(rivalsA, rivalsB);

  const profile = createDefaultProfile();
  profile.callsign = 'TAMA-ACE';
  const run = createNewRun({ mode: 'daily', seed: 'DAILY-2026-12-28' });
  run.stats.totalOutput = 48200;
  run.stats.bestSingleDrop = 19500;
  run.stats.highestCombo = 27;
  recordRunToProfile(run, profile, true);
  assert.equal(profile.leaderboardRuns.length, 1);
  assert.equal(profile.leaderboardRuns[0].callsign, 'TAMA-ACE');

  const proof = exportRunProof(profile.leaderboardRuns[0], profile.callsign);
  assert.ok(proof.startsWith('DWR1.'));
  const verified = importRunProof(proof);
  assert.equal(verified.ok, true);
  assert.equal(verified.entry.totalOutput, 48200);
  assert.equal(verified.entry.callsign, 'TAMA-ACE');

  // Tamper check
  const tampered = proof.slice(0, -2) + 'XX';
  const bad = importRunProof(tampered);
  assert.equal(bad.ok, false);
  assert.equal(bad.reason, 'signature');
});

test('reference HTTP backend server verifies keys (single-claim), syncs saves, and serves leaderboards', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dropworks-backend-'));
  const dbFile = path.join(tmpDir, 'db.json');
  const server = createReferenceBackendServer({ dbFile });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // Health
    const healthRes = await fetch(`${baseUrl}/api/health`);
    const health = await healthRes.json();
    assert.equal(health.ok, true);

    // Key verification + single-claim enforcement
    const key = generateUnlockKey('pro_pass', 'TEST01');
    const p1 = createDefaultProfile();
    p1.callsign = 'ALICE';
    p1.monetization.cloudEndpoint = baseUrl;

    const r1 = await verifyUnlockKeyWithBackend(p1, key);
    assert.equal(r1.ok, true);
    assert.equal(r1.via, 'backend');
    assert.equal(r1.productId, 'pro_pass');

    const p2 = createDefaultProfile();
    p2.callsign = 'BOB';
    p2.monetization.cloudEndpoint = baseUrl;
    const r2 = await verifyUnlockKeyWithBackend(p2, key);
    assert.equal(r2.ok, false);
    assert.equal(r2.reason, 'claimed_other');

    // Cloud save push & pull
    const run = createNewRun({ mode: 'standard', seed: 'CLOUDRUN' });
    run.cash = 42;
    const pushRes = await syncCloudSave(p1, run, 'push');
    assert.equal(pushRes.ok, true);

    const pullRes = await syncCloudSave(p1, null, 'pull');
    assert.equal(pullRes.ok, true);
    assert.equal(pullRes.profile.callsign, 'ALICE');
    assert.equal(pullRes.run.cash, 42);

    // Cloud leaderboard submit & query
    const entry = {
      date: '2026-12-28',
      mode: 'daily',
      seed: 'DAILY-2026-12-28',
      won: true,
      sector: 8,
      round: 3,
      totalOutput: 77777,
      bestDrop: 25000,
      highestCombo: 31,
      callsign: 'ALICE',
      relics: ['phoenix_crucible']
    };
    const lbRes = await syncCloudLeaderboard(p1, entry, 'DAILY-2026-12-28');
    assert.equal(lbRes.ok, true);
    assert.equal(lbRes.entries.length, 1);
    assert.equal(lbRes.entries[0].totalOutput, 77777);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
