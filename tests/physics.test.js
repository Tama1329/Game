import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTablePegLayout, FOUNDRY_TABLES } from '../src/core/catalog.js';
import { createRng } from '../src/core/rng.js';
import {
  createDropSimulation,
  computePegAdjacencyLinks,
  predictAimTrajectory,
  MAX_ACTIVE_ORBS
} from '../src/core/physics.js';

test('predictAimTrajectory generates finite valid sightline points', () => {
  const pegs = buildTablePegLayout('standard_mill');
  const pts = predictAimTrajectory(pegs, 290, 310, 340, 'steel');
  assert.ok(pts.length > 5);
  for (const pt of pts) {
    assert.ok(Number.isFinite(pt.x) && Number.isFinite(pt.y));
  }
});

test('identical drop configuration produces identical deterministic output', () => {
  const pegsA = buildTablePegLayout('standard_mill');
  const pegsB = buildTablePegLayout('standard_mill');

  const simA = createDropSimulation({
    pegs: pegsA,
    tableId: 'standard_mill',
    orbTypeId: 'steel',
    launchX: 245,
    aimX: 265,
    aimY: 320,
    relicIds: ['kinetic_dynamo', 'wall_ricochet'],
    rng: createRng('DROP-TEST-1')
  });

  const simB = createDropSimulation({
    pegs: pegsB,
    tableId: 'standard_mill',
    orbTypeId: 'steel',
    launchX: 245,
    aimX: 265,
    aimY: 320,
    relicIds: ['kinetic_dynamo', 'wall_ricochet'],
    rng: createRng('DROP-TEST-1')
  });

  const sumA = simA.runToCompletion();
  const sumB = simB.runToCompletion();
  assert.deepEqual(sumA, sumB);
  assert.ok(sumA.output > 0);
});

test('MAG-PULSE kicks active orbs upward and triggers Capacitor Bank heat', () => {
  const pegs = buildTablePegLayout('standard_mill');
  const sim = createDropSimulation({
    pegs,
    tableId: 'standard_mill',
    orbTypeId: 'rubber',
    launchX: 300,
    aimX: 300,
    aimY: 300,
    relicIds: ['capacitor_bank'],
    rng: createRng('PULSE-TEST')
  });

  for (let i = 0; i < 15; i++) sim.stepFrame(1 / 60);
  const before = sim.getSnapshot();
  assert.equal(before.pulseCharges, 3);

  const ok = sim.triggerMagPulse(300, 260);
  assert.equal(ok, true);
  const after = sim.getSnapshot();
  assert.equal(after.pulseCharges, 2);
  assert.ok(after.rawHeat >= before.rawHeat + 2.0);

  const finalSum = sim.runToCompletion();
  assert.ok(finalSum.output > 0);
});

test('heavy chaos board with splitters, blasts, arcs, warps, and prisms finishes cleanly under orb cap', () => {
  const gadgetCycle = [
    'splitter_saw',
    'blast_charge',
    'chain_arc',
    'warp_chute',
    'singularity_prism',
    'overclock_core',
    'forge_anvil',
    'chrono_bumper',
    'amplifier_gear',
    'golden_jackpot'
  ];

  for (const table of FOUNDRY_TABLES) {
    const pegs = buildTablePegLayout(table.id);
    pegs.forEach((p, idx) => {
      p.type = gadgetCycle[idx % gadgetCycle.length];
    });

    const { links } = computePegAdjacencyLinks(pegs);
    assert.ok(links.length > 0);

    const sim = createDropSimulation({
      pegs,
      tableId: table.id,
      orbTypeId: 'nova',
      launchX: 295,
      aimX: 305,
      aimY: 300,
      relicIds: [
        'swarm_protocol',
        'demolition_permit',
        'chain_reactor',
        'perpetual_motion',
        'harmonic_resonator'
      ],
      bossId: 'grand_overseer',
      startingCash: 35,
      isFinalDrop: true,
      rng: createRng(`CHAOS-${table.id}`)
    });

    const summary = sim.runToCompletion(2000);
    assert.equal(sim.getSnapshot().finished, true);
    assert.ok(Number.isFinite(summary.output) && summary.output > 1000);
    assert.ok(summary.maxSimultaneousOrbs <= MAX_ACTIVE_ORBS);
  }
});
