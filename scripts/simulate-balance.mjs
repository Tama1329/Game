/**
 * Monte Carlo Headless Gameplay & Balance Simulator
 * Simulates full AI-played roguelike runs using the actual 2D physics engine
 * to verify zero crashes/NaNs and validate real win-rate & progression curves.
 */

import { PEG_TYPES, RELIC_MAP, FOUNDRY_TABLES } from '../src/core/catalog.js';
import {
  createNewRun,
  startDropFromRun,
  commitDropResult,
  installPegOnBoard,
  buyRelicFromShop,
  buyOrbFromShop,
  advanceToNextRound,
  formatNumber
} from '../src/core/runState.js';
import { predictAimTrajectory } from '../src/core/physics.js';

const PEG_PRIORITY = {
  overclock_core: 100,
  singularity_prism: 98,
  thermal_mult: 90,
  chain_arc: 86,
  forge_anvil: 84,
  splitter_saw: 80,
  blast_charge: 78,
  warp_chute: 75,
  amplifier_gear: 74,
  chrono_bumper: 72,
  golden_jackpot: 70,
  blaze_coil: 60,
  copper_bumper: 56,
  gravity_well: 54,
  battery_node: 50,
  mint_stamp: 48
};

function chooseBestAimX(run) {
  let bestX = 300;
  let bestScore = -Infinity;
  for (let x = 95; x <= 505; x += 26) {
    const pts = predictAimTrajectory(run.pegs, x, x, 300, run.orbQueue[0] || 'steel');
    let score = 0;
    for (const pt of pts) {
      if (typeof pt.hitPegIndex === 'number') {
        const peg = run.pegs[pt.hitPegIndex];
        score += PEG_PRIORITY[peg.type] || 10;
      }
    }
    // Slight preference toward center clusters
    score -= Math.abs(x - 300) * 0.05;
    if (score > bestScore) {
      bestScore = score;
      bestX = x;
    }
  }
  return bestX;
}

function chooseSmartSlot(run, pegTypeId) {
  let bestIdx = 0;
  let bestScore = -Infinity;
  for (let i = 0; i < run.pegs.length; i++) {
    const p = run.pegs[i];
    let score = p.type === 'iron_pin' ? 1000 : -400;
    score -= Math.abs(p.x - 300) * 0.75;
    score -= Math.abs(p.y - 300) * 0.4;
    if (pegTypeId === 'amplifier_gear') {
      const gadgets = run.pegs.filter(
        (o, idx) => idx !== i && o.type !== 'iron_pin' && Math.hypot(o.x - p.x, o.y - p.y) <= 98
      ).length;
      score += gadgets * 100;
    } else {
      const amps = run.pegs.filter(
        (o, idx) => idx !== i && o.type === 'amplifier_gear' && Math.hypot(o.x - p.x, o.y - p.y) <= 98
      ).length;
      score += amps * 130;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function playWorkshopAI(run) {
  const shop = run.shop;
  if (!shop) return;

  // 1. Always pick best free blueprint
  let bestBpIdx = 0;
  let bestBpVal = -1;
  shop.freeBlueprints.forEach((id, idx) => {
    const val = PEG_PRIORITY[id] || 20;
    if (val > bestBpVal) {
      bestBpVal = val;
      bestBpIdx = idx;
    }
  });
  const slot = chooseSmartSlot(run, shop.freeBlueprints[bestBpIdx]);
  installPegOnBoard(run, slot, 'blueprint', bestBpIdx);

  // 2. Buy strong relics if slots open and affordable (keep minor interest reserve when possible)
  shop.relicOffers.forEach((offer, idx) => {
    if (!offer.sold && run.relics.length < 5 && run.cash >= offer.cost) {
      const def = RELIC_MAP[offer.id];
      // Avoid sniper_sight if building multi-bounce boards
      if (def && def.id !== 'sniper_sight') {
        buyRelicFromShop(run, idx);
      }
    }
  });

  // 3. Buy highest-priority affordable shop pegs
  const sortedPegIdxs = shop.pegOffers
    .map((o, idx) => ({ o, idx, prio: PEG_PRIORITY[o.id] || 20 }))
    .sort((a, b) => b.prio - a.prio);

  for (const item of sortedPegIdxs) {
    if (!item.o.sold && run.cash >= item.o.cost + (run.sector <= 2 ? 0 : 4)) {
      const s = chooseSmartSlot(run, item.o.id);
      installPegOnBoard(run, s, 'shop', item.idx);
    }
  }

  // 4. Buy specialty orb occasionally
  if (shop.orbOffer && !shop.orbOffer.sold && run.magazine.length < 8 && run.cash >= shop.orbOffer.cost + 5) {
    buyOrbFromShop(run);
  }
}

function simulateSingleRun(tableId, stakeId, seed) {
  const run = createNewRun({ mode: 'standard', tableId, stakeId, seed });

  let safetyRounds = 0;
  while (run.phase === 'playing' || run.phase === 'shop') {
    if (++safetyRounds > 60) break;

    if (run.phase === 'playing') {
      const aimX = chooseBestAimX(run);
      const sim = startDropFromRun(run, aimX, aimX, 300);

      // Step frame-by-frame and fire MAG-PULSE smartly when orb drops low!
      for (let f = 0; f < 1600; f++) {
        const res = sim.stepFrame(1 / 60);
        if (res.finished) break;
        const snap = sim.getSnapshot();
        if (
          snap.pulseCharges > 0 &&
          snap.orbs.some((o) => o.y > 495 && o.vy > 80)
        ) {
          sim.triggerMagPulse(300, 290);
        }
      }
      const summary = sim.getSnapshot().summary || sim.runToCompletion();
      if (!Number.isFinite(summary.output) || summary.output < 0) {
        throw new Error(`Invalid drop output ${summary.output} on seed ${seed}`);
      }
      commitDropResult(run, summary);
    } else if (run.phase === 'shop') {
      playWorkshopAI(run);
      advanceToNextRound(run);
    }
  }

  return run;
}

const RUNS_PER_TABLE = 24;
let totalRuns = 0;
let sector1Clears = 0;
let totalWins = 0;
let highestDrop = 0;
const sectorReachedSum = {};

console.log('=== DROPWORKS Monte Carlo Physics Balance Simulation ===');
for (const table of FOUNDRY_TABLES) {
  let tableWins = 0;
  let tableSec1 = 0;
  let secSum = 0;

  for (let i = 0; i < RUNS_PER_TABLE; i++) {
    totalRuns++;
    const run = simulateSingleRun(table.id, 'foreman', `SIM-${table.id}-${i}`);
    if (run.sector >= 2 || run.phase === 'victory') {
      sector1Clears++;
      tableSec1++;
    }
    if (run.phase === 'victory') {
      totalWins++;
      tableWins++;
    }
    secSum += run.sector;
    if (run.stats.bestSingleDrop > highestDrop) {
      highestDrop = run.stats.bestSingleDrop;
    }
  }

  sectorReachedSum[table.id] = (secSum / RUNS_PER_TABLE).toFixed(2);
  console.log(
    `Table [${table.name}]: Sector 1 Clear = ${Math.round((tableSec1 / RUNS_PER_TABLE) * 100)}% | ` +
      `Avg Sector = ${sectorReachedSum[table.id]} | Wins = ${tableWins}/${RUNS_PER_TABLE} (${Math.round((tableWins / RUNS_PER_TABLE) * 100)}%)`
  );
}

console.log('--------------------------------------------------------');
console.log(
  `Overall Foreman (${totalRuns} simulated runs): Sector 1 Clear = ${Math.round((sector1Clears / totalRuns) * 100)}% | ` +
    `Full 8-Sector Win Rate = ${Math.round((totalWins / totalRuns) * 100)}% | Peak Single Drop = ${formatNumber(highestDrop)}`
);

for (const stake of ['apprentice', 'overclock']) {
  let wins = 0;
  const n = 18;
  for (let i = 0; i < n; i++) {
    const tbl = FOUNDRY_TABLES[i % FOUNDRY_TABLES.length].id;
    const r = simulateSingleRun(tbl, stake, `STAKE-${stake}-${i}`);
    if (r.phase === 'victory') wins++;
  }
  console.log(`Stake [${stake.toUpperCase()}]: Win Rate = ${wins}/${n} (${Math.round((wins / n) * 100)}%)`);
}
