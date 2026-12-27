import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createNewRun,
  cycleCurrentOrb,
  startDropFromRun,
  commitDropResult,
  installPegOnBoard,
  buyRelicFromShop,
  moveRelicSlot,
  sellRelic,
  buyOrbFromShop,
  removeOrbFromMagazine,
  rerollWorkshopShop,
  advanceToNextRound,
  buildShareableReceipt,
  getPegSalvageValue,
  canModifyBoardLayout,
  swapBoardPegs,
  salvageBoardPeg,
  replaceRelicFromShop,
  computeCurrentInterest
} from '../src/core/runState.js';
import { RELICS } from '../src/core/catalog.js';
import { createDefaultProfile, clearAllStorageForTests } from '../src/core/storage.js';

test('new run initializes valid board, hopper, and quota across modes', () => {
  clearAllStorageForTests();
  const std = createNewRun({ mode: 'standard', tableId: 'standard_mill', stakeId: 'foreman', seed: 'TESTSEED' });
  assert.equal(std.sector, 1);
  assert.equal(std.roundInSector, 1);
  assert.equal(std.pegs.length, 39);
  assert.equal(std.dropsRemaining, 4);

  const dailyA = createNewRun({ mode: 'daily' });
  const dailyB = createNewRun({ mode: 'daily' });
  assert.equal(dailyA.seedCode, dailyB.seedCode);
  assert.equal(dailyA.tableId, dailyB.tableId);
  assert.equal(dailyA.sectorBossId, dailyB.sectorBossId);

  const sandbox = createNewRun({ mode: 'sandbox' });
  assert.equal(sandbox.cash, 999);
});

test('full round clear, workshop blueprints, shop purchases, relic reorder, and sector advance work end-to-end', () => {
  const profile = createDefaultProfile();
  const run = createNewRun({ mode: 'standard', seed: 'PROGRESSION-1' });

  assert.equal(cycleCurrentOrb(run), true);
  assert.equal(run.cyclesRemaining, 1);

  // Simulate winning Drop 1 with high output
  const sim = startDropFromRun(run, 290, 300, 300);
  const realSum = sim.runToCompletion();
  assert.ok(realSum.output > 0);

  // Force quota smash on next commit if Drop 1 didn't already clear
  let outcomeObj = commitDropResult(run, { ...realSum, output: run.targetQuota + 500 }, profile);
  assert.equal(outcomeObj.outcome, 'round_cleared');
  assert.equal(run.phase, 'shop');
  assert.ok(run.shop);
  assert.ok(profile.achievements.includes('one_shot'));

  // Claim free blueprint onto peg slot #0
  const bpInstalled = installPegOnBoard(run, 0, 'blueprint', 0, profile);
  assert.equal(bpInstalled, true);
  assert.equal(run.shop.blueprintClaimed, true);

  // Give plenty of bullion to test shop operations
  run.cash = 80;
  assert.equal(installPegOnBoard(run, 1, 'shop', 0, profile), true);

  if (run.shop.relicOffers.length >= 2) {
    assert.equal(buyRelicFromShop(run, 0, profile).ok, true);
    assert.equal(buyRelicFromShop(run, 1, profile).ok, true);
    const firstId = run.relics[0];
    assert.equal(moveRelicSlot(run, 0, 1), true);
    assert.equal(run.relics[1], firstId);
    assert.equal(sellRelic(run, 1), true);
    assert.equal(run.relics.length, 1);
  }

  assert.equal(buyOrbFromShop(run, profile), true);
  assert.equal(run.magazine.length, 6);
  assert.equal(removeOrbFromMagazine(run, 0, 2), true);
  assert.equal(run.magazine.length, 5);

  assert.equal(rerollWorkshopShop(run), true);
  assert.equal(advanceToNextRound(run), true);
  assert.equal(run.phase, 'playing');
  assert.equal(run.roundInSector, 2);
});

test('clearing Sector 8-3 triggers Victory, generates Shareable Receipt, and unlocks Endless Overdrive', () => {
  const profile = createDefaultProfile();
  const run = createNewRun({ mode: 'standard', stakeId: 'overclock', seed: 'FINALE-WIN' });
  run.sector = 8;
  run.roundInSector = 3;
  run.sectorBossId = 'grand_overseer';
  run.targetQuota = 1000000;

  const res = commitDropResult(
    run,
    {
      sparks: 25000,
      rawHeat: 25,
      gateMultiplier: 3.0,
      finalHeat: 75,
      output: 1875000,
      totalBounces: 42,
      maxSimultaneousOrbs: 7,
      distinctGadgetCount: 6,
      cashDelta: 4,
      tollTaxedCash: 0,
      maxAnvilSparks: 126,
      triggeredRelics: []
    },
    profile
  );

  assert.equal(res.outcome, 'victory');
  assert.equal(run.phase, 'victory');
  assert.equal(profile.wins, 1);
  assert.ok(profile.achievements.includes('win_run'));
  assert.ok(profile.achievements.includes('win_overclock'));
  assert.ok(profile.achievements.includes('big_drop_1m'));

  const receipt = buildShareableReceipt(run);
  assert.ok(receipt.includes('DROPWORKS [FINALE-WIN]'));
  assert.ok(receipt.includes('VICTORY'));

  // Enter Endless Overdrive
  assert.equal(advanceToNextRound(run), true);
  assert.equal(run.endlessActive, true);
  assert.equal(run.sector, 9);
  assert.equal(run.roundInSector, 1);
  assert.equal(run.phase, 'playing');
});

test('board peg swap and salvage honor layout locks and bullion refunds', () => {
  const profile = createDefaultProfile();
  const run = createNewRun({ mode: 'standard', seed: 'LOADOUT-OPS' });

  // Before Drop 1 in playing phase, layout can be modified
  assert.equal(canModifyBoardLayout(run), true);
  run.pegs[0].type = 'copper_bumper';
  run.pegs[0].bonusSparks = 14;
  run.pegs[1].type = 'iron_pin';
  run.pegs[1].bonusSparks = 0;

  assert.equal(swapBoardPegs(run, 0, 1), true);
  assert.equal(run.pegs[0].type, 'iron_pin');
  assert.equal(run.pegs[0].bonusSparks, 0);
  assert.equal(run.pegs[1].type, 'copper_bumper');
  assert.equal(run.pegs[1].bonusSparks, 14);
  assert.equal(swapBoardPegs(run, 1, 1), false);
  assert.equal(swapBoardPegs(run, -1, 1), false);

  // After Drop 1 is used in playing phase, swapping is locked
  run.dropsUsedThisRound = 1;
  assert.equal(canModifyBoardLayout(run), false);
  assert.equal(swapBoardPegs(run, 0, 1), false);

  // Salvage rejects iron_pin and refunds Gadget Peg value
  const ironRes = salvageBoardPeg(run, 0);
  assert.equal(ironRes.ok, false);
  const expectedRefund = getPegSalvageValue('copper_bumper');
  assert.ok(expectedRefund >= 1);
  const cashBefore = run.cash;
  const salvageRes = salvageBoardPeg(run, 1);
  assert.equal(salvageRes.ok, true);
  assert.equal(salvageRes.removedType, 'copper_bumper');
  assert.equal(salvageRes.refund, expectedRefund);
  assert.equal(run.pegs[1].type, 'iron_pin');
  assert.equal(run.pegs[1].bonusSparks, 0);
  assert.equal(run.cash, cashBefore + expectedRefund);

  // In shop phase, layout is unlocked again
  const sim = startDropFromRun(run, 290, 300, 300);
  const sum = sim.runToCompletion();
  commitDropResult(run, { ...sum, output: run.targetQuota + 200 }, profile);
  assert.equal(run.phase, 'shop');
  assert.equal(canModifyBoardLayout(run), true);
  assert.equal(getPegSalvageValue('iron_pin'), 0);
});

test('replaceRelicFromShop swaps into full 5/5 rack using refund offset and tracks discovery', () => {
  const profile = createDefaultProfile();
  const run = createNewRun({ mode: 'standard', seed: 'RELIC-SWAP' });
  const sim = startDropFromRun(run, 290, 300, 300);
  const sum = sim.runToCompletion();
  commitDropResult(run, { ...sum, output: run.targetQuota + 200 }, profile);
  assert.equal(run.phase, 'shop');

  const offer = run.shop.relicOffers[0];
  assert.ok(offer);
  // Fill all 5 relic slots with relics distinct from offer.id
  const fillers = RELICS.filter((r) => r.id !== offer.id).slice(0, 5);
  run.relics = fillers.map((r) => r.id);
  const replacedSlot = 2;
  const oldDef = fillers[replacedSlot];
  const expectedRefund = Math.max(2, Math.floor(oldDef.cost / 2));
  const netCost = offer.cost - expectedRefund;

  // Test insufficient cash blocks swap cleanly
  run.cash = Math.max(0, netCost - 1);
  if (netCost > 0) {
    assert.equal(replaceRelicFromShop(run, 0, replacedSlot, profile).ok, false);
    assert.equal(run.relics[replacedSlot], oldDef.id);
    assert.equal(offer.sold, false);
  }

  // Exact netCost succeeds
  run.cash = Math.max(0, netCost);
  const res = replaceRelicFromShop(run, 0, replacedSlot, profile);
  assert.equal(res.ok, true);
  assert.equal(res.refund, expectedRefund);
  assert.equal(res.netCost, netCost);
  assert.equal(res.replacedId, oldDef.id);
  assert.equal(run.relics[replacedSlot], offer.id);
  assert.equal(offer.sold, true);
  assert.equal(run.cash, Math.max(0, netCost) - netCost);
  assert.ok(profile.discoveredRelics.includes(offer.id));
});

test('computeCurrentInterest respects standard cap and compound ledger cap', () => {
  const run = createNewRun({ mode: 'standard', seed: 'INTEREST-CAP' });
  run.cash = 14;
  assert.equal(computeCurrentInterest(run), 2);
  run.cash = 40;
  assert.equal(computeCurrentInterest(run), 5);
  run.relics = ['compound_ledger'];
  assert.equal(computeCurrentInterest(run), 8);
  run.cash = 80;
  assert.equal(computeCurrentInterest(run), 10);
});

