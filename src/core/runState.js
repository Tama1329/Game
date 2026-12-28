/**
 * DROPWORKS Complete Roguelike Run State Machine
 * Manages:
 * - 8 Sectors x 3 Rounds + Endless Overdrive Mode
 * - Standard, Daily Challenge, Seeded, and Sandbox Lab modes
 * - Orb Magazine deck & tactical Orb Cycling
 * - Post-round payout (Base Wage + Unused Drop Bonus + Bullion Interest)
 * - Free Blueprint Peg Draft + Full Foundry Workshop Shop (Pegs, Relics, Orbs, Rerolls)
 * - Spatial peg installation, Relic slot reordering & selling
 * - Achievements, Codex discovery tracking, Serialization & Shareable Run Receipt
 */

import {
  PEG_TYPES,
  DRAFTABLE_PEG_IDS,
  RELICS,
  RELIC_MAP,
  ORB_TYPES,
  SHOP_ORB_IDS,
  BOSS_TRIBULATIONS,
  FOUNDRY_TABLES,
  DIFFICULTY_STAKES,
  SECTOR_BASE_QUOTAS,
  RARITY_WEIGHTS,
  FOUNDRY_EVENTS,
  buildTablePegLayout
} from './catalog.js';
import { createRng, generateRandomSeedCode, getTodayDailySeed } from './rng.js';
import { createDropSimulation } from './physics.js';
import { t, localizeTable, localizeStake } from './i18n.js';

export const MAX_RELIC_SLOTS = 5;

export function formatNumber(n) {
  const num = Number(n) || 0;
  if (Math.abs(num) >= 1e15) return num.toExponential(2).replace('+', '');
  if (Math.abs(num) >= 1e12) return `${(num / 1e12).toFixed(2)}T`;
  if (Math.abs(num) >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
  if (Math.abs(num) >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
  if (Math.abs(num) >= 1e5) return `${(num / 1e3).toFixed(1)}K`;
  return Math.round(num).toLocaleString('en-US');
}

function rollWeightedRarity(rng, sector = 1) {
  // Slightly better rare/legendary odds in deeper sectors
  const rareBoost = Math.min(12, (sector - 1) * 1.8);
  const legBoost = Math.min(5, (sector - 1) * 0.6);
  const weights = {
    common: Math.max(25, RARITY_WEIGHTS.common - rareBoost),
    uncommon: RARITY_WEIGHTS.uncommon,
    rare: RARITY_WEIGHTS.rare + rareBoost,
    legendary: RARITY_WEIGHTS.legendary + legBoost
  };
  const total = weights.common + weights.uncommon + weights.rare + weights.legendary;
  let roll = rng.next() * total;
  for (const [rarity, w] of Object.entries(weights)) {
    if (roll < w) return rarity;
    roll -= w;
  }
  return 'common';
}

export function pickRandomPegOffer(rng, sector = 1, excludeIds = []) {
  const targetRarity = rollWeightedRarity(rng, sector);
  let pool = DRAFTABLE_PEG_IDS.filter(
    (id) => PEG_TYPES[id].rarity === targetRarity && !excludeIds.includes(id)
  );
  if (pool.length === 0) {
    pool = DRAFTABLE_PEG_IDS.filter((id) => !excludeIds.includes(id));
  }
  const id = rng.pick(pool) || 'copper_bumper';
  const def = PEG_TYPES[id];
  return {
    kind: 'peg',
    id: def.id,
    cost: def.cost,
    sold: false
  };
}

export function pickRandomRelicOffer(rng, sector = 1, ownedAndExcludedIds = []) {
  const targetRarity = rollWeightedRarity(rng, sector);
  let pool = RELICS.filter(
    (r) => r.rarity === targetRarity && !ownedAndExcludedIds.includes(r.id)
  );
  if (pool.length === 0) {
    pool = RELICS.filter((r) => !ownedAndExcludedIds.includes(r.id));
  }
  if (pool.length === 0) return null;
  const def = rng.pick(pool);
  return {
    kind: 'relic',
    id: def.id,
    cost: def.cost,
    sold: false
  };
}

export function selectSectorBoss(rng, sector, usedBossIds = []) {
  if (sector === 8) {
    return 'grand_overseer';
  }
  let eligible = BOSS_TRIBULATIONS.filter(
    (b) => !b.bossFinale && b.minSector <= sector && !usedBossIds.includes(b.id)
  );
  if (eligible.length === 0) {
    eligible = BOSS_TRIBULATIONS.filter((b) => !b.bossFinale);
  }
  return rng.pick(eligible).id;
}

export function computeRoundQuota(sector, roundInSector, stakeId = 'foreman', bossId = null) {
  const stake = DIFFICULTY_STAKES.find((s) => s.id === stakeId) || DIFFICULTY_STAKES[1];
  let base;
  if (sector <= SECTOR_BASE_QUOTAS.length) {
    base = SECTOR_BASE_QUOTAS[sector - 1][roundInSector - 1];
  } else {
    // Endless Overdrive scaling past Sector 8
    const extraRounds = (sector - 8) * 3 + (roundInSector - 3);
    base = 78000000 * Math.pow(1.85, extraRounds);
  }
  let scaled = base * stake.quotaScale;
  if (roundInSector === 3 && bossId === 'armor_plating') {
    scaled *= 1.45;
  }
  // Round to clean numbers
  if (scaled >= 10000) return Math.round(scaled / 500) * 500;
  if (scaled >= 1000) return Math.round(scaled / 50) * 50;
  return Math.round(scaled / 10) * 10;
}

export function computeMaxDropsForRound(stakeId, relicIds = []) {
  const stake = DIFFICULTY_STAKES.find((s) => s.id === stakeId) || DIFFICULTY_STAKES[1];
  let drops = stake.dropsPerRound;
  if (relicIds.includes('backup_magazine')) drops += 1;
  if (relicIds.includes('glass_cannon')) drops -= 1;
  return Math.max(2, drops);
}

/**
 * Creates a fresh run state object.
 */
export function createNewRun({
  mode = 'standard', // 'standard' | 'daily' | 'sandbox'
  tableId = 'standard_mill',
  stakeId = 'foreman',
  seed = null
} = {}) {
  const effectiveMode = mode;
  const seedCode =
    effectiveMode === 'daily'
      ? getTodayDailySeed()
      : (seed && String(seed).trim().toUpperCase()) || generateRandomSeedCode();

  const effectiveTableId =
    effectiveMode === 'daily'
      ? FOUNDRY_TABLES[createRng(`${seedCode}:table`).int(0, FOUNDRY_TABLES.length - 1)].id
      : tableId;

  const effectiveStakeId = effectiveMode === 'daily' ? 'foreman' : stakeId;
  const stake = DIFFICULTY_STAKES.find((s) => s.id === effectiveStakeId) || DIFFICULTY_STAKES[1];

  const rng = createRng(seedCode);
  const pegs = buildTablePegLayout(effectiveTableId);
  const firstBossId = selectSectorBoss(rng, 1, []);
  const magazine = ['steel', 'steel', 'steel', 'rubber', 'midas'];
  const queue = rng.shuffle(magazine);

  const state = {
    version: 1,
    mode: effectiveMode,
    seedCode,
    rngState: rng.getState(),
    tableId: effectiveTableId,
    stakeId: effectiveStakeId,
    phase: 'playing', // 'playing' | 'shop' | 'victory' | 'gameover'
    endlessActive: false,
    sector: 1,
    roundInSector: 1, // 1, 2, 3 (3 = Boss)
    sectorBossId: firstBossId,
    usedBossIds: [firstBossId],
    cash: effectiveMode === 'sandbox' ? 999 : stake.startingCash,
    pegs,
    relics: [],
    magazine,
    orbQueue: queue,
    cyclesRemaining: 2,
    dropsRemaining: computeMaxDropsForRound(effectiveStakeId, []),
    dropsUsedThisRound: 0,
    roundOutput: 0,
    targetQuota: computeRoundQuota(1, 1, effectiveStakeId, null),
    lastDropSummary: null,
    lastRoundReward: null,
    shop: null,
    bailoutUsed: false,
    recordedToProfile: false,
    bonusDropsNextRound: 0,
    stats: {
      roundsCleared: 0,
      totalDropsFired: 0,
      totalOutput: 0,
      bestSingleDrop: 0,
      highestCombo: 0,
      maxSimultaneousOrbs: 1,
      pegsInstalled: 0,
      cashEarnedTotal: effectiveMode === 'sandbox' ? 999 : stake.startingCash
    }
  };

  return state;
}

function getRunRng(run) {
  const rng = createRng(run.seedCode);
  rng.setState(run.rngState);
  return rng;
}

function syncRunRng(run, rng) {
  run.rngState = rng.getState();
}

export function getActiveBossForRound(run) {
  if (run.roundInSector !== 3) return null;
  return BOSS_TRIBULATIONS.find((b) => b.id === run.sectorBossId) || null;
}

export function getUpcomingBoss(run) {
  return BOSS_TRIBULATIONS.find((b) => b.id === run.sectorBossId) || null;
}

export function peekCurrentOrb(run) {
  if (!run.orbQueue || run.orbQueue.length === 0) {
    const rng = getRunRng(run);
    run.orbQueue = rng.shuffle(run.magazine.length > 0 ? run.magazine : ['steel']);
    syncRunRng(run, rng);
  }
  return run.orbQueue[0];
}

export function cycleCurrentOrb(run) {
  if (run.phase !== 'playing' || run.cyclesRemaining <= 0 || run.magazine.length <= 1) {
    return false;
  }
  run.cyclesRemaining -= 1;
  const first = run.orbQueue.shift();
  run.orbQueue.push(first);
  return true;
}

/**
 * Starts a physics drop simulation for the current orb in `run`.
 */
export function startDropFromRun(run, launchX, aimX, aimY) {
  if (run.phase !== 'playing' || run.dropsRemaining <= 0) return null;
  const rng = getRunRng(run);
  const orbTypeId = peekCurrentOrb(run);
  const activeBoss = getActiveBossForRound(run);
  const isFinalDrop = run.dropsRemaining === 1;

  const dropRng = rng.fork(`drop:${run.sector}:${run.roundInSector}:${run.dropsUsedThisRound}`);
  // Advance run RNG slightly
  rng.next();
  syncRunRng(run, rng);

  return createDropSimulation({
    pegs: run.pegs,
    tableId: run.tableId,
    orbTypeId,
    launchX,
    aimX,
    aimY,
    relicIds: [...run.relics],
    bossId: activeBoss ? activeBoss.id : null,
    startingCash: run.cash,
    isFinalDrop,
    rng: dropRng
  });
}

/**
 * Applies the finished DropSimulation summary back into `run` and transitions round/shop/victory/gameover.
 * Returns any unlocked achievement IDs and state transition metadata.
 */
export function commitDropResult(run, summary, profile = null) {
  // Consume front orb from queue
  run.orbQueue.shift();
  if (run.orbQueue.length === 0) {
    const rng = getRunRng(run);
    run.orbQueue = rng.shuffle(run.magazine);
    syncRunRng(run, rng);
  }

  run.dropsRemaining = Math.max(0, run.dropsRemaining - 1);
  run.dropsUsedThisRound += 1;
  run.roundOutput += summary.output;
  run.cash = Math.max(0, run.cash + summary.cashDelta);
  if (run.mode === 'sandbox') {
    run.cash = Math.max(run.cash, 999);
  }
  run.lastDropSummary = summary;

  // Update stats
  run.stats.totalDropsFired += 1;
  run.stats.totalOutput += summary.output;
  if (summary.cashDelta > 0) {
    run.stats.cashEarnedTotal += summary.cashDelta;
  }
  if (summary.output > run.stats.bestSingleDrop) {
    run.stats.bestSingleDrop = summary.output;
  }
  if (summary.totalBounces > run.stats.highestCombo) {
    run.stats.highestCombo = summary.totalBounces;
  }
  if (summary.maxSimultaneousOrbs > run.stats.maxSimultaneousOrbs) {
    run.stats.maxSimultaneousOrbs = summary.maxSimultaneousOrbs;
  }

  const newlyUnlocked = [];
  const checkUnlock = (achId, cond) => {
    if (!cond) return;
    if (profile && !profile.achievements.includes(achId)) {
      profile.achievements.push(achId);
      newlyUnlocked.push(achId);
    }
  };

  checkUnlock('big_drop_10k', summary.output >= 10000);
  checkUnlock('big_drop_1m', summary.output >= 1000000);
  checkUnlock('combo_35', summary.totalBounces >= 35);
  checkUnlock('multiball_6', summary.maxSimultaneousOrbs >= 6);
  checkUnlock('wealthy_40', run.mode !== 'sandbox' && run.cash >= 40);
  checkUnlock('anvil_scaler', summary.maxAnvilSparks >= 110);

  let outcome = 'continue_round';

  if (run.roundOutput >= run.targetQuota) {
    // Round cleared!
    run.stats.roundsCleared += 1;
    checkUnlock('one_shot', run.dropsUsedThisRound === 1);
    checkUnlock('daily_player', run.mode === 'daily');

    const activeBoss = getActiveBossForRound(run);
    if (activeBoss && profile && !profile.discoveredBosses.includes(activeBoss.id)) {
      profile.discoveredBosses.push(activeBoss.id);
    }
    if (run.sector === 1 && run.roundInSector === 3) {
      checkUnlock('first_clear', true);
    }

    // Check Sector 8-3 Finale victory!
    if (run.sector === 8 && run.roundInSector === 3 && !run.endlessActive) {
      run.phase = 'victory';
      outcome = 'victory';
      checkUnlock('win_run', true);
      checkUnlock('win_overclock', run.stakeId === 'overclock');
      recordRunToProfile(run, profile, true);
      return { outcome, newlyUnlocked };
    }

    // Compute payout & generate Workshop Shop
    const ampConduitBonus = run.relics.includes('amp_conduit') && run.pegs.some((p) => p.type === 'amplifier_gear') ? 2 : 0;
    const baseWage = (run.roundInSector === 3 ? 6 : run.roundInSector === 2 ? 5 : 4) + ampConduitBonus;
    const unusedRate = run.relics.includes('scrap_recycler') ? 4 : 2;
    const unusedBonus = run.dropsRemaining * unusedRate;
    const interestCap = run.relics.includes('compound_ledger') ? 10 : 5;
    const interest = Math.min(interestCap, Math.floor(run.cash / 5));
    const bossBonus = activeBoss && activeBoss.id === 'toll_collector' ? 7 : 0;
    const totalPayout = baseWage + unusedBonus + interest + bossBonus;

    run.cash += totalPayout;
    if (run.mode === 'sandbox') run.cash = Math.max(run.cash, 999);
    run.stats.cashEarnedTotal += totalPayout;
    checkUnlock('wealthy_40', run.mode !== 'sandbox' && run.cash >= 40);

    run.lastRoundReward = {
      clearedSector: run.sector,
      clearedRound: run.roundInSector,
      roundOutput: run.roundOutput,
      targetQuota: run.targetQuota,
      baseWage,
      unusedDrops: run.dropsRemaining,
      unusedBonus,
      interest,
      bossBonus,
      totalPayout
    };

    run.phase = 'shop';
    run.shop = generateWorkshopShop(run);
    outcome = 'round_cleared';
  } else if (run.dropsRemaining <= 0) {
    run.phase = 'gameover';
    outcome = 'gameover';
    recordRunToProfile(run, profile, false);
  }

  return { outcome, newlyUnlocked };
}

export function generateWorkshopShop(run) {
  const rng = getRunRng(run);

  // 3 FREE post-round Blueprint Peg choices (pick 1 to install for free!)
  const freeBlueprintIds = [];
  for (let i = 0; i < 3; i++) {
    const offer = pickRandomPegOffer(rng, run.sector, freeBlueprintIds);
    freeBlueprintIds.push(offer.id);
  }

  // 3 Shop Gadget Pegs for purchase
  const pegOffers = [];
  const usedPegs = [];
  for (let i = 0; i < 3; i++) {
    const offer = pickRandomPegOffer(rng, run.sector, usedPegs);
    usedPegs.push(offer.id);
    pegOffers.push(offer);
  }

  // 2 Relic Module offers
  const relicOffers = [];
  const excludedRelics = [...run.relics];
  for (let i = 0; i < 2; i++) {
    const offer = pickRandomRelicOffer(rng, run.sector, excludedRelics);
    if (offer) {
      excludedRelics.push(offer.id);
      relicOffers.push(offer);
    }
  }

  // 1 Special Orb offer
  const orbId = rng.pick(SHOP_ORB_IDS);
  const orbDef = ORB_TYPES[orbId];
  const orbOffer = {
    kind: 'orb',
    id: orbDef.id,
    cost: orbDef.cost,
    sold: false
  };

  syncRunRng(run, rng);

  return {
    blueprintClaimed: false,
    freeBlueprints: freeBlueprintIds,
    pegOffers,
    relicOffers,
    orbOffer,
    rerollCost: 2,
    adSupplyClaimed: false,
    adRerollClaimed: false,
    foundryEvent: run.mode === 'sandbox' ? null : { id: rng.pick(FOUNDRY_EVENTS).id, resolved: false, chosen: null },
    pendingPegInstall: null // { source: 'blueprint'|'shop'|'sandbox', offerIndex, pegTypeId }
  };
}

export function rerollWorkshopShop(run) {
  if (run.phase !== 'shop' || !run.shop) return false;
  const cost = run.mode === 'sandbox' ? 0 : run.shop.rerollCost;
  if (run.cash < cost) return false;

  run.cash -= cost;
  const rng = getRunRng(run);

  const pegOffers = [];
  const usedPegs = [];
  for (let i = 0; i < 3; i++) {
    const offer = pickRandomPegOffer(rng, run.sector, usedPegs);
    usedPegs.push(offer.id);
    pegOffers.push(offer);
  }

  const relicOffers = [];
  const excludedRelics = [...run.relics];
  for (let i = 0; i < 2; i++) {
    const offer = pickRandomRelicOffer(rng, run.sector, excludedRelics);
    if (offer) {
      excludedRelics.push(offer.id);
      relicOffers.push(offer);
    }
  }

  const orbId = rng.pick(SHOP_ORB_IDS);
  const orbDef = ORB_TYPES[orbId];

  syncRunRng(run, rng);

  run.shop.pegOffers = pegOffers;
  run.shop.relicOffers = relicOffers;
  run.shop.orbOffer = { kind: 'orb', id: orbDef.id, cost: orbDef.cost, sold: false };
  run.shop.rerollCost += 1;
  run.shop.pendingPegInstall = null;
  return true;
}

/**
 * Installs a Gadget Peg onto `pegSlotIndex` from either a free Blueprint, a Shop offer, or Sandbox palette.
 */
export function installPegOnBoard(run, pegSlotIndex, source, offerIndexOrId, profile = null) {
  if (pegSlotIndex < 0 || pegSlotIndex >= run.pegs.length) return false;

  let pegTypeId = null;
  let cost = 0;

  if (source === 'sandbox') {
    if (run.mode !== 'sandbox') return false;
    pegTypeId = offerIndexOrId;
    if (!PEG_TYPES[pegTypeId]) return false;
  } else {
    if (run.phase !== 'shop' || !run.shop) return false;
    if (source === 'blueprint') {
      if (run.shop.blueprintClaimed) return false;
      pegTypeId = run.shop.freeBlueprints[offerIndexOrId];
      if (!pegTypeId) return false;
      cost = 0;
    } else if (source === 'shop') {
      const offer = run.shop.pegOffers[offerIndexOrId];
      if (!offer || offer.sold) return false;
      cost = run.mode === 'sandbox' ? 0 : offer.cost;
      if (run.cash < cost) return false;
      pegTypeId = offer.id;
    } else {
      return false;
    }
  }

  run.cash -= cost;
  run.pegs[pegSlotIndex].type = pegTypeId;
  run.pegs[pegSlotIndex].bonusSparks = 0;
  run.stats.pegsInstalled += 1;

  if (source === 'blueprint') {
    run.shop.blueprintClaimed = true;
    run.shop.pendingPegInstall = null;
  } else if (source === 'shop') {
    run.shop.pegOffers[offerIndexOrId].sold = true;
    run.shop.pendingPegInstall = null;
  }

  if (profile && !profile.discoveredPegs.includes(pegTypeId)) {
    profile.discoveredPegs.push(pegTypeId);
  }
  return true;
}

export function buyRelicFromShop(run, offerIndex, profile = null) {
  if (run.phase !== 'shop' || !run.shop) return { ok: false, reason: 'Not in shop' };
  if (run.relics.length >= MAX_RELIC_SLOTS) return { ok: false, reason: 'Relic slots full (5/5)' };
  const offer = run.shop.relicOffers[offerIndex];
  if (!offer || offer.sold) return { ok: false, reason: 'Unavailable' };
  if (run.relics.includes(offer.id)) return { ok: false, reason: 'Already equipped' };

  const cost = run.mode === 'sandbox' ? 0 : offer.cost;
  if (run.cash < cost) return { ok: false, reason: 'Insufficient Bullion' };

  run.cash -= cost;
  offer.sold = true;
  run.relics.push(offer.id);

  const newlyUnlocked = [];
  if (profile) {
    if (!profile.discoveredRelics.includes(offer.id)) {
      profile.discoveredRelics.push(offer.id);
    }
    if (run.relics.length >= MAX_RELIC_SLOTS && !profile.achievements.includes('full_relics')) {
      profile.achievements.push('full_relics');
      newlyUnlocked.push('full_relics');
    }
  }
  return { ok: true, newlyUnlocked };
}

export function grantSandboxRelic(run, relicId, profile = null) {
  if (run.mode !== 'sandbox') return false;
  if (run.relics.includes(relicId) || run.relics.length >= MAX_RELIC_SLOTS || !RELIC_MAP[relicId]) {
    return false;
  }
  run.relics.push(relicId);
  if (profile && !profile.discoveredRelics.includes(relicId)) {
    profile.discoveredRelics.push(relicId);
  }
  return true;
}

export function sellRelic(run, relicSlotIndex) {
  if (relicSlotIndex < 0 || relicSlotIndex >= run.relics.length) return false;
  const [removedId] = run.relics.splice(relicSlotIndex, 1);
  const def = RELIC_MAP[removedId];
  const refund = def ? Math.max(2, Math.floor(def.cost / 2)) : 2;
  run.cash += refund;
  return true;
}

export function moveRelicSlot(run, fromIndex, toIndex) {
  if (
    fromIndex < 0 ||
    fromIndex >= run.relics.length ||
    toIndex < 0 ||
    toIndex >= run.relics.length ||
    fromIndex === toIndex
  ) {
    return false;
  }
  const [item] = run.relics.splice(fromIndex, 1);
  run.relics.splice(toIndex, 0, item);
  return true;
}

export function getPegSalvageValue(pegTypeId) {
  if (!pegTypeId || pegTypeId === 'iron_pin') return 0;
  const def = PEG_TYPES[pegTypeId];
  return Math.max(1, Math.floor((def?.cost || 4) / 2));
}

export function canModifyBoardLayout(run) {
  return Boolean(
    run &&
      (run.mode === 'sandbox' ||
        run.phase === 'shop' ||
        (run.phase === 'playing' && run.dropsUsedThisRound === 0))
  );
}

export function swapBoardPegs(run, idxA, idxB) {
  if (!canModifyBoardLayout(run)) return false;
  if (
    idxA < 0 ||
    idxA >= run.pegs.length ||
    idxB < 0 ||
    idxB >= run.pegs.length ||
    idxA === idxB
  ) {
    return false;
  }
  const pegA = run.pegs[idxA];
  const pegB = run.pegs[idxB];
  const tmpType = pegA.type;
  const tmpBonus = pegA.bonusSparks || 0;
  pegA.type = pegB.type;
  pegA.bonusSparks = pegB.bonusSparks || 0;
  pegB.type = tmpType;
  pegB.bonusSparks = tmpBonus;
  return true;
}

export function salvageBoardPeg(run, pegSlotIndex) {
  if (!run || (run.phase !== 'shop' && run.phase !== 'playing')) {
    return { ok: false, reason: 'Invalid phase' };
  }
  if (pegSlotIndex < 0 || pegSlotIndex >= run.pegs.length) {
    return { ok: false, reason: 'Invalid slot' };
  }
  const peg = run.pegs[pegSlotIndex];
  if (!peg || peg.type === 'iron_pin') {
    return { ok: false, reason: 'Cannot salvage Iron Pin' };
  }
  const removedType = peg.type;
  const refund = getPegSalvageValue(removedType);
  peg.type = 'iron_pin';
  peg.bonusSparks = 0;
  run.cash += refund;
  if (run.mode === 'sandbox') {
    run.cash = Math.max(run.cash, 999);
  }
  return { ok: true, refund, removedType };
}

export function replaceRelicFromShop(run, offerIndex, replaceSlotIndex, profile = null) {
  if (run.phase !== 'shop' || !run.shop) return { ok: false, reason: 'Not in shop' };
  const offer = run.shop.relicOffers[offerIndex];
  if (!offer || offer.sold) return { ok: false, reason: 'Unavailable' };
  if (replaceSlotIndex < 0 || replaceSlotIndex >= run.relics.length) {
    return { ok: false, reason: 'Invalid slot' };
  }
  if (run.relics.includes(offer.id)) return { ok: false, reason: 'Already equipped' };

  const oldId = run.relics[replaceSlotIndex];
  const oldDef = RELIC_MAP[oldId];
  const refund = oldDef ? Math.max(2, Math.floor(oldDef.cost / 2)) : 2;
  const cost = run.mode === 'sandbox' ? 0 : offer.cost;
  const netCost = cost - refund;

  if (run.cash < netCost) return { ok: false, reason: 'Insufficient Bullion' };

  run.cash -= netCost;
  if (run.mode === 'sandbox') {
    run.cash = Math.max(run.cash, 999);
  }
  offer.sold = true;
  run.relics[replaceSlotIndex] = offer.id;

  if (profile && !profile.discoveredRelics.includes(offer.id)) {
    profile.discoveredRelics.push(offer.id);
  }
  return { ok: true, refund, netCost, replacedId: oldId };
}

export function computeCurrentInterest(run) {
  if (!run) return 0;
  const cap = run.relics.includes('compound_ledger') ? 10 : 5;
  return Math.min(cap, Math.floor(run.cash / 5));
}

export function buyOrbFromShop(run, profile = null) {
  if (run.phase !== 'shop' || !run.shop || !run.shop.orbOffer) return false;
  const offer = run.shop.orbOffer;
  if (offer.sold) return false;
  const cost = run.mode === 'sandbox' ? 0 : offer.cost;
  if (run.cash < cost) return false;

  run.cash -= cost;
  offer.sold = true;
  run.magazine.push(offer.id);

  if (profile && !profile.discoveredOrbs.includes(offer.id)) {
    profile.discoveredOrbs.push(offer.id);
  }
  return true;
}

export function addSandboxOrb(run, orbId, profile = null) {
  if (run.mode !== 'sandbox' || !ORB_TYPES[orbId]) return false;
  run.magazine.push(orbId);
  run.orbQueue.unshift(orbId);
  if (profile && !profile.discoveredOrbs.includes(orbId)) {
    profile.discoveredOrbs.push(orbId);
  }
  return true;
}

export function removeOrbFromMagazine(run, magIndex, costToRemove = 2) {
  if (run.magazine.length <= 3) return false; // Keep at least 3 orbs in hopper
  if (magIndex < 0 || magIndex >= run.magazine.length) return false;
  const actualCost = run.mode === 'sandbox' ? 0 : costToRemove;
  if (run.cash < actualCost) return false;

  run.cash -= actualCost;
  run.magazine.splice(magIndex, 1);
  const rng = getRunRng(run);
  run.orbQueue = rng.shuffle(run.magazine);
  syncRunRng(run, rng);
  return true;
}

/**
 * Leaves the Workshop Shop (or enters Endless Overdrive from Victory) to begin the next round!
 */
export function advanceToNextRound(run) {
  if (run.phase === 'victory') {
    run.endlessActive = true;
  } else if (run.phase !== 'shop') {
    return false;
  }

  const rng = getRunRng(run);

  if (run.roundInSector < 3) {
    run.roundInSector += 1;
  } else {
    run.sector += 1;
    run.roundInSector = 1;
    const nextBoss = selectSectorBoss(rng, run.sector, run.usedBossIds);
    run.sectorBossId = nextBoss;
    run.usedBossIds.push(nextBoss);
  }

  const activeBossId = run.roundInSector === 3 ? run.sectorBossId : null;
  run.targetQuota = computeRoundQuota(run.sector, run.roundInSector, run.stakeId, activeBossId);
  run.roundOutput = 0;
  run.dropsRemaining = computeMaxDropsForRound(run.stakeId, run.relics) + (run.bonusDropsNextRound || 0);
  run.bonusDropsNextRound = 0;
  run.dropsUsedThisRound = 0;
  run.cyclesRemaining = 2;
  run.orbQueue = rng.shuffle(run.magazine);
  run.shop = null;
  run.phase = 'playing';

  syncRunRng(run, rng);
  return true;
}

export function recordRunToProfile(run, profile, won = false) {
  if (!profile || run.mode === 'sandbox') return;
  const alreadyRecorded = Boolean(run.recordedToProfile);
  if (!alreadyRecorded) profile.totalRuns = (profile.totalRuns || 0) + 1;
  if (won) profile.wins = (profile.wins || 0) + 1;
  run.recordedToProfile = true;
  if (run.stats.totalOutput > (profile.bestRunOutput || 0)) {
    profile.bestRunOutput = run.stats.totalOutput;
  }
  if (run.stats.bestSingleDrop > (profile.bestSingleDrop || 0)) {
    profile.bestSingleDrop = run.stats.bestSingleDrop;
  }
  if (run.sector > (profile.highestSector || 1)) {
    profile.highestSector = run.sector;
  }
  if (run.mode === 'daily') {
    const prev = profile.dailyRecords[run.seedCode] || 0;
    if (run.stats.totalOutput > prev) {
      profile.dailyRecords[run.seedCode] = run.stats.totalOutput;
    }
  }
  const summaryEntry = {
    date: new Date().toISOString().slice(0, 10),
    mode: run.mode,
    seed: run.seedCode,
    tableId: run.tableId,
    stakeId: run.stakeId,
    won,
    sector: run.sector,
    round: run.roundInSector,
    totalOutput: run.stats.totalOutput,
    bestDrop: run.stats.bestSingleDrop,
    highestCombo: run.stats.highestCombo || 0,
    callsign: profile.callsign || 'FOREMAN',
    relics: [...run.relics]
  };
  const history = profile.recentRuns || [];
  if (alreadyRecorded && history.length > 0 && history[0].seed === run.seedCode) {
    profile.recentRuns = [summaryEntry, ...history.slice(1)].slice(0, 12);
  } else {
    profile.recentRuns = [summaryEntry, ...history].slice(0, 12);
  }
  const lb = Array.isArray(profile.leaderboardRuns) ? [...profile.leaderboardRuns] : [];
  const existingIdx = alreadyRecorded
    ? lb.findIndex((e) => !e.isImported && !e.isBot && e.seed === run.seedCode && e.date === summaryEntry.date)
    : -1;
  if (existingIdx >= 0) lb[existingIdx] = summaryEntry;
  else lb.push(summaryEntry);
  lb.sort((a, b) => (b.totalOutput || 0) - (a.totalOutput || 0));
  profile.leaderboardRuns = lb.slice(0, 25);
}

export function resolveFoundryEvent(run, choiceKey, profile = null) {
  if (!run || run.phase !== 'shop' || !run.shop || !run.shop.foundryEvent) return { ok: false, reason: 'none' };
  const evState = run.shop.foundryEvent;
  if (evState.resolved) return { ok: false, reason: 'resolved' };
  const evId = evState.id;
  const choice = choiceKey === 'B' ? 'B' : 'A';
  const rng = getRunRng(run);

  const pickPegIdsByRarity = (rarities) => DRAFTABLE_PEG_IDS.filter((id) => rarities.includes(PEG_TYPES[id].rarity));
  const ironPins = run.pegs.filter((p) => p.type === 'iron_pin');
  const gadgets = run.pegs.filter((p) => p.type !== 'iron_pin');

  if (evId === 'molten_surge') {
    if (choice === 'A') {
      const pool = gadgets.length > 0 ? rng.shuffle(gadgets).slice(0, 2) : rng.shuffle(run.pegs).slice(0, 2);
      for (const peg of pool) peg.bonusSparks = (peg.bonusSparks || 0) + 18;
    } else {
      run.cash += 6;
    }
  } else if (evId === 'rogue_tinkerer') {
    if (choice === 'A') {
      if (run.cash < 3 && run.mode !== 'sandbox') return { ok: false, reason: 'cash' };
      if (run.mode !== 'sandbox') run.cash -= 3;
      const target = ironPins.length > 0 ? rng.pick(ironPins) : rng.pick(run.pegs);
      const rareId = rng.pick(pickPegIdsByRarity(['rare']));
      if (target && rareId) {
        target.type = rareId;
        if (profile && !profile.discoveredPegs.includes(rareId)) profile.discoveredPegs.push(rareId);
      }
    } else {
      run.cash += 4;
    }
  } else if (evId === 'volatile_capacitor') {
    if (choice === 'A') {
      const orbId = rng.pick(run.magazine);
      if (orbId) {
        run.magazine.push(orbId);
        run.orbQueue = rng.shuffle(run.magazine);
      }
    } else {
      for (const peg of gadgets) peg.bonusSparks = (peg.bonusSparks || 0) + 10;
      if (gadgets.length === 0) run.cash += 4;
    }
  } else if (evId === 'guild_auditor') {
    if (choice === 'A') {
      if (run.relics.length >= 5) return { ok: false, reason: 'relics_full' };
      if (run.cash < 4 && run.mode !== 'sandbox') return { ok: false, reason: 'cash' };
      const pool = RELICS.filter((r) => (r.rarity === 'uncommon' || r.rarity === 'rare') && !run.relics.includes(r.id));
      if (pool.length === 0) return { ok: false, reason: 'relics_full' };
      if (run.mode !== 'sandbox') run.cash -= 4;
      const picked = rng.pick(pool);
      run.relics.push(picked.id);
      if (profile && !profile.discoveredRelics.includes(picked.id)) profile.discoveredRelics.push(picked.id);
    } else {
      run.cash += 5;
    }
  } else if (evId === 'overclock_rite') {
    if (choice === 'A') {
      run.bonusDropsNextRound = (run.bonusDropsNextRound || 0) + 1;
    } else {
      run.cash += 5;
      run.shop.rerollCost = 0;
    }
  } else if (evId === 'prism_convergence') {
    if (choice === 'A') {
      const pool = ironPins.length > 0 ? rng.shuffle(ironPins).slice(0, 2) : rng.shuffle(run.pegs).slice(0, 2);
      const uncPool = pickPegIdsByRarity(['uncommon']);
      for (const peg of pool) {
        const pid = rng.pick(uncPool);
        if (pid) {
          peg.type = pid;
          if (profile && !profile.discoveredPegs.includes(pid)) profile.discoveredPegs.push(pid);
        }
      }
    } else {
      run.cash += 6;
    }
  } else {
    return { ok: false, reason: 'unknown' };
  }

  evState.resolved = true;
  evState.chosen = choice;
  syncRunRng(run, rng);
  return { ok: true, eventId: evId, choiceKey: choice };
}

export function generateDailyRivalEntries(seedCode) {
  const rng = createRng(`${seedCode}:rivals`);
  const names = ['VULCAN-7', 'BRASS-OWL', 'KILN-ACE', 'TUNGSTEN', 'ARC-SMITH', 'IRON-99'];
  const today = new Date().toISOString().slice(0, 10);
  const relicIds = RELICS.map((r) => r.id);
  return names
    .map((name, idx) => {
      const tier = 5 - idx; // spread from contender to top ace
      const won = tier >= 3;
      const sector = won ? 8 : rng.int(4, 7);
      const round = won ? 3 : rng.int(1, 3);
      const totalOutput = Math.round((won ? 28000 : 8500) + tier * 24000 + rng.range(1000, 16000));
      const bestDrop = Math.round(totalOutput * rng.range(0.24, 0.44));
      return {
        date: today,
        mode: 'daily',
        seed: seedCode,
        tableId: 'standard_mill',
        stakeId: 'foreman',
        won,
        sector,
        round,
        totalOutput,
        bestDrop,
        highestCombo: rng.int(12 + tier * 3, 22 + tier * 5),
        callsign: name,
        isBot: true,
        relics: rng.shuffle(relicIds).slice(0, rng.int(2, 4))
      };
    })
    .sort((a, b) => b.totalOutput - a.totalOutput);
}

/* ------------------------------------------------------------------ */
/* Opt-in rewarded placements (never in Daily / Sandbox / PC premium)   */
/* ------------------------------------------------------------------ */

export function canUseRewardedPlacement(run, placement, channel = 'web_portal') {
  if (!run || channel === 'pc_premium') return false;
  if (run.mode === 'daily' || run.mode === 'sandbox') return false;
  if (placement === 'workshop_supply') {
    return run.phase === 'shop' && Boolean(run.shop) && !run.shop.adSupplyClaimed;
  }
  if (placement === 'workshop_reroll') {
    return run.phase === 'shop' && Boolean(run.shop) && !run.shop.adRerollClaimed;
  }
  if (placement === 'emergency_bailout') {
    return run.phase === 'gameover' && !run.bailoutUsed;
  }
  return false;
}

export function claimWorkshopSupplyReward(run, bonus = 4) {
  if (!run || run.phase !== 'shop' || !run.shop || run.shop.adSupplyClaimed) return false;
  run.shop.adSupplyClaimed = true;
  run.cash += bonus;
  return true;
}

export function claimWorkshopFreeReroll(run) {
  if (!run || run.phase !== 'shop' || !run.shop || run.shop.adRerollClaimed) return false;
  const savedCost = run.shop.rerollCost;
  const savedCash = run.cash;
  run.cash += savedCost;
  const ok = rerollWorkshopShop(run);
  if (!ok) {
    run.cash = savedCash;
    return false;
  }
  run.shop.rerollCost = savedCost;
  run.shop.adRerollClaimed = true;
  return true;
}

export function claimEmergencyBailout(run) {
  if (!run || run.phase !== 'gameover' || run.bailoutUsed) return false;
  if (run.mode === 'daily' || run.mode === 'sandbox') return false;
  run.bailoutUsed = true;
  run.dropsRemaining = 2;
  run.phase = 'playing';
  return true;
}

/**
 * Generates a compact shareable ASCII/Unicode Run Receipt for clipboard sharing.
 */
export function buildShareableReceipt(run, lang = 'en', supporterBadge = false) {
  const rawTable = FOUNDRY_TABLES.find((tbl) => tbl.id === run.tableId) || FOUNDRY_TABLES[0];
  const table = localizeTable(lang, rawTable);
  const rawStake = DIFFICULTY_STAKES.find((st) => st.id === run.stakeId);
  const stakeLabel = rawStake
    ? (lang === 'vi' ? localizeStake(lang, rawStake).name : run.stakeId.toUpperCase())
    : run.stakeId.toUpperCase();
  const status =
    run.phase === 'victory' || (run.endlessActive && run.sector > 8)
      ? t(lang, 'receiptVictory')
      : t(lang, 'receiptSector', { sector: run.sector, round: run.roundInSector });
  const relicGlyphs =
    run.relics.length > 0
      ? run.relics.map((id) => RELIC_MAP[id]?.glyph || '◈').join(' ')
      : t(lang, 'receiptNone');
  const gadgetCount = run.pegs.filter((p) => p.type !== 'iron_pin').length;

  return [
    `${supporterBadge ? '★ ' : ''}DROPWORKS [${run.seedCode}] — ${status}`,
    t(lang, 'receiptLineTable', { table: table.name, stake: stakeLabel }),
    t(lang, 'receiptLineScore', {
      best: formatNumber(run.stats.bestSingleDrop),
      total: formatNumber(run.stats.totalOutput)
    }),
    t(lang, 'receiptLineCombo', {
      combo: run.stats.highestCombo,
      gadgets: gadgetCount,
      totalPegs: run.pegs.length
    }),
    t(lang, 'receiptLineRelics', { relics: relicGlyphs })
  ].join('\n');
}
