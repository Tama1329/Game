/**
 * DROPWORKS Deterministic 2D Physics & Combo Resolution Engine
 * Pure ES module (zero DOM dependencies) — runs identically in browser at 60fps
 * and in headless Node.js balance simulations / unit tests.
 */

import { PEG_TYPES, ORB_TYPES, FOUNDRY_TABLES } from './catalog.js';

export const BOARD_WIDTH = 600;
export const BOARD_HEIGHT = 680;
export const WALL_LEFT = 36;
export const WALL_RIGHT = 564;
export const LAUNCH_Y = 66;
export const GATE_TOP_Y = 584;
export const GATE_CAPTURE_Y = 618;
export const MAX_ACTIVE_ORBS = 12;
export const BASE_ORB_RADIUS = 9.5;
const GRAVITY = 690;
const MAX_SPEED = 820;

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function computeEffectiveGates(tableId, relicIds = [], bossId = null, elapsedTime = 0) {
  const table = FOUNDRY_TABLES.find((t) => t.id === tableId) || FOUNDRY_TABLES[0];
  const hasEdgeRunner = relicIds.includes('edge_runner');
  return table.gates.map((g, idx) => {
    let mult = g.mult;
    let label = g.label;
    let color = g.color;
    let bonusCash = g.bonusCash || 0;

    if (hasEdgeRunner && (idx === 0 || idx === table.gates.length - 1)) {
      mult = Math.max(mult, 3.5);
      label = 'FLANK★';
      color = '#e5a93c';
    }
    if (bossId === 'center_blackout') {
      if (idx === 3) {
        mult = 0.75;
        label = 'LOCKED';
        color = '#524c44';
        bonusCash = 0;
      } else if (idx === 1 || idx === 5) {
        mult = Number((mult + 0.75).toFixed(2));
      }
    }
    if (bossId === 'grand_overseer') {
      // Core jackpot shifts smoothly across the middle 3 gates every 2.4s
      const hotIdx = 2 + (Math.floor(elapsedTime / 2.4) % 3);
      if (idx === hotIdx) {
        mult = 3.5;
        label = 'TARGET';
        color = '#e0533c';
        bonusCash = 1;
      } else if (idx >= 2 && idx <= 4) {
        mult = 0.9;
        label = 'WARD';
        color = '#524c44';
        bonusCash = 0;
      }
    }
    return { index: idx, label, mult, bonusCash, color };
  });
}

export function computePegAdjacencyLinks(pegs) {
  const links = [];
  const ampCounts = new Array(pegs.length).fill(0);

  for (let i = 0; i < pegs.length; i++) {
    if (pegs[i].type !== 'amplifier_gear') continue;
    for (let j = 0; j < pegs.length; j++) {
      if (i === j) continue;
      const dx = pegs[j].x - pegs[i].x;
      const dy = pegs[j].y - pegs[i].y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 98) {
        ampCounts[j] += 1;
        links.push({ from: i, to: j, x1: pegs[i].x, y1: pegs[i].y, x2: pegs[j].x, y2: pegs[j].y });
      }
    }
  }
  return { links, ampCounts };
}

export function computeLaunchVelocity(launchX, aimX, aimY) {
  const dx = aimX - launchX;
  const dy = Math.max(70, aimY - LAUNCH_Y);
  const rawAngle = Math.atan2(dx, dy); // 0 = straight down
  const clampedAngle = clamp(rawAngle, -0.48, 0.48);
  const launchSpeed = 255;
  return {
    vx: Math.sin(clampedAngle) * launchSpeed,
    vy: Math.cos(clampedAngle) * launchSpeed,
    angle: clampedAngle
  };
}

/**
 * Computes predictive laser points up to the first peg/wall bounce + short post-bounce vector.
 */
export function predictAimTrajectory(pegs, launchX, aimX, aimY, orbTypeId = 'steel') {
  const orbDef = ORB_TYPES[orbTypeId] || ORB_TYPES.steel;
  const { vx: ivx, vy: ivy } = computeLaunchVelocity(launchX, aimX, aimY);
  let x = clamp(launchX, WALL_LEFT + 18, WALL_RIGHT - 18);
  let y = LAUNCH_Y;
  let vx = ivx;
  let vy = ivy;
  const dt = 1 / 90;
  const points = [{ x, y }];
  let bounced = false;
  let postSteps = 0;

  for (let step = 0; step < 110; step++) {
    vy += GRAVITY * orbDef.gravityScale * dt;
    x += vx * dt;
    y += vy * dt;

    if (x - BASE_ORB_RADIUS < WALL_LEFT) {
      x = WALL_LEFT + BASE_ORB_RADIUS;
      vx = Math.abs(vx) * 0.85;
      bounced = true;
    } else if (x + BASE_ORB_RADIUS > WALL_RIGHT) {
      x = WALL_RIGHT - BASE_ORB_RADIUS;
      vx = -Math.abs(vx) * 0.85;
      bounced = true;
    }

    for (let i = 0; i < pegs.length; i++) {
      const p = pegs[i];
      const pDef = PEG_TYPES[p.type] || PEG_TYPES.iron_pin;
      const minDist = BASE_ORB_RADIUS + pDef.radius;
      const dx = x - p.x;
      const dy = y - p.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < minDist * minDist && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const nx = dx / d;
        const ny = dy / d;
        x = p.x + nx * (minDist + 0.5);
        y = p.y + ny * (minDist + 0.5);
        const dot = vx * nx + vy * ny;
        if (dot < 0) {
          const rest = Math.min(1.35, pDef.restitution * orbDef.restitution);
          vx = (vx - (1 + rest) * dot * nx);
          vy = (vy - (1 + rest) * dot * ny);
        }
        points.push({ x, y, hitPegIndex: i });
        bounced = true;
        break;
      }
    }

    if (step % 2 === 0) {
      points.push({ x, y });
    }
    if (y >= GATE_TOP_Y) break;
    if (bounced) {
      postSteps++;
      if (postSteps > 16) break;
    }
  }
  return points;
}

/**
 * Creates a live DropSimulation instance for one ball drop.
 */
export function createDropSimulation({
  pegs,
  tableId,
  orbTypeId,
  launchX,
  aimX,
  aimY,
  relicIds = [],
  bossId = null,
  startingCash = 0,
  isFinalDrop = false,
  rng
}) {
  const orbDef = ORB_TYPES[orbTypeId] || ORB_TYPES.steel;
  const table = FOUNDRY_TABLES.find((t) => t.id === tableId) || FOUNDRY_TABLES[0];
  const { links, ampCounts } = computePegAdjacencyLinks(pegs);

  const hasRelic = (id) => relicIds.includes(id);

  // Prepare runtime peg state
  const runtimePegs = pegs.map((p, i) => ({
    ...p,
    ampCount: ampCounts[i],
    hitsThisDrop: 0,
    specialUses: 0,
    mintCounter: 0,
    frozen: false,
    flash: 0
  }));

  // Apply cryo peg boss tribulation
  if (bossId === 'frost_crust' || bossId === 'grand_overseer') {
    const count = bossId === 'grand_overseer' ? 5 : 6;
    const indices = rng.shuffle(runtimePegs.map((_, i) => i)).slice(0, count);
    for (const idx of indices) {
      runtimePegs[idx].frozen = true;
    }
  }

  let cashEarnedThisDrop = 0;
  let currentCash = startingCash;

  // Base Sparks & Heat
  let sparks = orbDef.baseSparks;
  if (orbTypeId === 'midas') {
    sparks += Math.floor(currentCash / 5) * 12;
  }
  let heat = orbDef.baseHeat;
  if (hasRelic('bullion_furnace')) {
    heat += Math.floor(currentCash / 4) * 1.0;
  }

  // Boss: Bullion Auditor toll
  let tollTaxedCash = 0;
  let sparkPenaltyMult = 1.0;
  if (bossId === 'toll_collector') {
    if (currentCash >= 1) {
      tollTaxedCash = 1;
      currentCash -= 1;
      cashEarnedThisDrop -= 1;
    } else {
      sparkPenaltyMult = 0.85;
    }
  }

  let basePulses = 2 + (hasRelic('capacitor_bank') ? 1 : 0);
  if (bossId === 'emp_interference') {
    basePulses = 0;
  }

  const startX = clamp(launchX, WALL_LEFT + 18, WALL_RIGHT - 18);
  const { vx, vy } = computeLaunchVelocity(startX, aimX, aimY);

  let nextOrbUid = 1;
  const orbs = [
    {
      uid: nextOrbUid++,
      type: orbTypeId,
      x: startX,
      y: LAUNCH_Y,
      vx,
      vy,
      radius: BASE_ORB_RADIUS,
      bounces: 0,
      isClone: false,
      lastPegIndex: -1,
      pegGrace: 0,
      orbitTick: 0,
      midasCashEarned: 0,
      anchorX: startX,
      anchorY: LAUNCH_Y,
      stuckTimer: 0,
      trail: []
    }
  ];

  const events = [];
  const visualArcs = [];
  const visualWaves = [];
  const distinctGadgetTypesHit = new Set();

  let totalBounces = 0;
  let armorCracks = 0;
  let firstPegTriggered = false;
  let perpetualUsed = false;
  let maxSimultaneousOrbs = 1;
  let gateOrbsDrained = 0;
  let gateMultiplier = 1.0;
  let elapsed = 0;
  let pulseCharges = basePulses;
  let finished = false;
  let finalSummary = null;

  function emit(type, payload) {
    events.push({ type, ...payload });
  }

  function addSparks(amount) {
    if (amount <= 0) return;
    sparks += amount * sparkPenaltyMult;
  }

  function addHeat(amount) {
    if (amount <= 0) return;
    heat += amount;
  }

  function multHeat(factor) {
    if (factor <= 0 || factor === 1) return;
    heat *= factor;
  }

  function awardMidDropCash(amount, x, y, label = '+$1') {
    if (amount <= 0) return;
    cashEarnedThisDrop += amount;
    currentCash += amount;
    emit('cash', { amount, x, y, text: label });
    if (hasRelic('alchemist_lens')) {
      addSparks(35 * amount);
      addHeat(1.2 * amount);
      emit('popup', { x, y: y - 16, text: 'MIDAS +35/+1.2×', kind: 'heat' });
    }
  }

  function incrementBounceCounter(x, y, countAsPhysical = true) {
    totalBounces += 1;
    if (hasRelic('kinetic_dynamo') && totalBounces % 5 === 0) {
      addHeat(2.0);
      emit('popup', { x, y: y - 18, text: 'DYNAMO +2.0×', kind: 'heat' });
    }
    if (hasRelic('echo_tuner') && totalBounces % 8 === 0) {
      addSparks(55);
      addHeat(1.4);
      emit('sonic_ring', { x, y, color: '#38b2ac' });
      emit('popup', { x, y: y - 20, text: 'ECHO +55/+1.4×', kind: 'sparks' });
    }
    if (hasRelic('phoenix_crucible') && totalBounces === 20) {
      multHeat(1.35);
      pulseCharges += 1;
      if (orbs[0]) spawnCloneOrb(orbs[0], 10, -240);
      emit('sonic_ring', { x, y, color: '#f97316' });
      emit('popup', { x, y: y - 24, text: 'PHOENIX ×1.35 +1⚡!', kind: 'mult' });
    }
    if (bossId === 'armor_plating' && totalBounces % 8 === 0 && armorCracks < 4) {
      armorCracks += 1;
      multHeat(1.2);
      emit('popup', { x, y: y - 22, text: 'ARMOR CRACK ×1.20', kind: 'mult' });
    }
    if (countAsPhysical) {
      emit('bounce_combo', { combo: totalBounces, x, y });
    }
  }

  function spawnCloneOrb(sourceOrb, offsetX = 6, upwardBoost = -165) {
    if (orbs.length >= MAX_ACTIVE_ORBS) return false;
    const speed = Math.max(190, Math.hypot(sourceOrb.vx, sourceOrb.vy));
    const angle = rng.range(-0.65, 0.65);
    const clone = {
      uid: nextOrbUid++,
      type: sourceOrb.type,
      x: clamp(sourceOrb.x + offsetX, WALL_LEFT + 14, WALL_RIGHT - 14),
      y: sourceOrb.y - 4,
      vx: Math.sin(angle) * speed * 0.85 - sourceOrb.vx * 0.35,
      vy: Math.min(upwardBoost, -Math.abs(sourceOrb.vy) * 0.55),
      radius: BASE_ORB_RADIUS * 0.9,
      bounces: 0,
      isClone: true,
      lastPegIndex: sourceOrb.lastPegIndex,
      pegGrace: 0.06,
      orbitTick: 0,
      midasCashEarned: 0,
      anchorX: sourceOrb.x,
      anchorY: sourceOrb.y,
      stuckTimer: 0,
      trail: []
    };
    orbs.push(clone);
    if (orbs.length > maxSimultaneousOrbs) {
      maxSimultaneousOrbs = orbs.length;
    }
    if (hasRelic('swarm_protocol')) {
      addSparks(45);
      addHeat(1.8);
      emit('popup', { x: clone.x, y: clone.y - 16, text: 'SWARM +45/+1.8×', kind: 'heat' });
    }
    emit('split', { x: clone.x, y: clone.y, activeOrbs: orbs.length });
    return true;
  }

  function triggerExplosion(cx, cy, sourcePegIndex = -1, depth = 0) {
    const radius = hasRelic('demolition_permit') ? 142 : 105;
    visualWaves.push({ x: cx, y: cy, radius: 10, maxRadius: radius, alpha: 1, color: '#ed8936' });
    emit('explosion', { x: cx, y: cy, radius });
    if (hasRelic('demolition_permit')) {
      addHeat(3.0);
    }
    if (depth >= 2) return;
    for (let i = 0; i < runtimePegs.length; i++) {
      if (i === sourcePegIndex) continue;
      const p = runtimePegs[i];
      if (Math.hypot(p.x - cx, p.y - cy) <= radius) {
        activatePeg(i, null, true, depth + 1);
      }
    }
  }

  function triggerLightningArc(sourceX, sourceY, sourcePegIndex, targetCount, depth = 0) {
    if (depth >= 2) return;
    const candidates = runtimePegs
      .map((p, idx) => ({ idx, p, dist: Math.hypot(p.x - sourceX, p.y - sourceY) }))
      .filter((item) => item.idx !== sourcePegIndex && item.dist <= 210)
      .sort((a, b) => a.dist - b.dist)
      .slice(0, targetCount);

    for (const c of candidates) {
      visualArcs.push({
        x1: sourceX,
        y1: sourceY,
        x2: c.p.x,
        y2: c.p.y,
        alpha: 1,
        color: '#4fd1c5'
      });
      emit('lightning', { x1: sourceX, y1: sourceY, x2: c.p.x, y2: c.p.y });
      activatePeg(c.idx, null, true, depth + 1);
    }
  }

  function activatePeg(pegIndex, strikingOrb = null, isRemote = false, depth = 0) {
    const peg = runtimePegs[pegIndex];
    if (!peg) return;
    peg.flash = 1.0;

    // Frozen check
    if (peg.frozen) {
      peg.frozen = false;
      emit('thaw', { x: peg.x, y: peg.y, pegIndex });
      emit('popup', { x: peg.x, y: peg.y - 12, text: 'THAW!', kind: 'info' });
      return;
    }

    const def = PEG_TYPES[peg.type] || PEG_TYPES.iron_pin;

    // Determine how many times this activation fires
    let triggerTimes = 1;
    if (!isRemote) {
      if (!firstPegTriggered) {
        firstPegTriggered = true;
        if (hasRelic('heavy_metallurgy')) {
          triggerTimes += 1;
          addSparks(40);
          emit('popup', { x: peg.x, y: peg.y - 20, text: 'HAMMER +40!', kind: 'sparks' });
        }
      }
      if (strikingOrb && strikingOrb.type === 'tungsten') {
        triggerTimes += 1;
      }
    }
    if (
      hasRelic('master_blueprint') &&
      peg.type !== 'iron_pin' &&
      peg.x >= 200 &&
      peg.x <= 400 &&
      depth === 0
    ) {
      triggerTimes += 1;
    }

    for (let t = 0; t < triggerTimes; t++) {
      peg.hitsThisDrop += 1;
      if (peg.type !== 'iron_pin') {
        distinctGadgetTypesHit.add(peg.type);
      }

      if (!isRemote) {
        incrementBounceCounter(peg.x, peg.y, t === 0);
      } else if (hasRelic('chain_reactor')) {
        addSparks(15);
        incrementBounceCounter(peg.x, peg.y, false);
      }

      const ampMult = 1 + (hasRelic('amp_conduit') ? 0.85 : 0.5) * peg.ampCount;
      let pegSparks = (def.sparks + (peg.bonusSparks || 0)) * ampMult;
      if (bossId === 'the_dampener' && peg.type === 'iron_pin') {
        pegSparks = 0;
      }

      const pegHeatAdd = def.heatAdd * ampMult;

      addSparks(pegSparks);
      addHeat(pegHeatAdd);

      if (pegSparks > 0 || pegHeatAdd > 0) {
        const label = pegHeatAdd >= 0.5
          ? `+${Math.round(pegSparks)} / +${pegHeatAdd.toFixed(1)}×`
          : `+${Math.round(pegSparks)}`;
        emit('peg_hit', {
          pegIndex,
          pegType: peg.type,
          x: peg.x,
          y: peg.y,
          sparks: pegSparks,
          heatAdd: pegHeatAdd,
          combo: totalBounces,
          isRemote,
          label
        });
      }

      // Special peg behaviors
      switch (peg.type) {
        case 'mint_stamp': {
          peg.mintCounter += 1;
          if (peg.mintCounter % 2 === 0 && peg.specialUses < 6) {
            peg.specialUses += 1;
            awardMidDropCash(1, peg.x, peg.y, 'MINT +$1');
          }
          break;
        }
        case 'battery_node': {
          if (peg.specialUses < 1) {
            peg.specialUses += 1;
            pulseCharges += 1;
            emit('popup', { x: peg.x, y: peg.y - 16, text: '+1 PULSE ⚡', kind: 'sparks' });
          }
          break;
        }
        case 'splitter_saw': {
          if (strikingOrb && peg.specialUses < 2) {
            if (spawnCloneOrb(strikingOrb, 8, -190)) {
              peg.specialUses += 1;
            }
          }
          break;
        }
        case 'blast_charge': {
          if (peg.specialUses < 2 && depth < 2) {
            peg.specialUses += 1;
            triggerExplosion(peg.x, peg.y, pegIndex, depth);
            if (strikingOrb) {
              strikingOrb.vy = Math.min(strikingOrb.vy, -280);
            }
          }
          break;
        }
        case 'warp_chute': {
          if (strikingOrb && !isRemote && peg.specialUses < 2) {
            peg.specialUses += 1;
            const destX = clamp(peg.x + rng.range(-75, 75), WALL_LEFT + 28, WALL_RIGHT - 28);
            visualArcs.push({
              x1: peg.x,
              y1: peg.y,
              x2: destX,
              y2: LAUNCH_Y + 8,
              alpha: 1,
              color: '#ecc94b'
            });
            strikingOrb.x = destX;
            strikingOrb.y = LAUNCH_Y + 8;
            strikingOrb.vx = rng.range(-85, 85);
            strikingOrb.vy = 165;
            strikingOrb.trail = [];
            emit('warp', { fromX: peg.x, fromY: peg.y, toX: destX, toY: LAUNCH_Y + 8 });
            emit('popup', { x: destX, y: LAUNCH_Y + 22, text: 'WARP +2.0×', kind: 'mult' });
          }
          break;
        }
        case 'forge_anvil': {
          // Permanent scaling on original peg reference too!
          peg.bonusSparks = (peg.bonusSparks || 0) + 8;
          if (pegs[pegIndex]) {
            pegs[pegIndex].bonusSparks = peg.bonusSparks;
          }
          emit('popup', { x: peg.x, y: peg.y - 16, text: `ANVIL UP (${30 + peg.bonusSparks})`, kind: 'sparks' });
          break;
        }
        case 'thermal_mult': {
          if (peg.specialUses < 2) {
            peg.specialUses += 1;
            multHeat(def.heatMult);
            emit('popup', { x: peg.x, y: peg.y - 18, text: '×1.20 HEAT!', kind: 'mult' });
          }
          break;
        }
        case 'chain_arc': {
          if (peg.specialUses < 3 && depth < 2) {
            peg.specialUses += 1;
            triggerLightningArc(peg.x, peg.y, pegIndex, 3, depth);
          }
          break;
        }
        case 'golden_jackpot': {
          const wealthHeat = Math.floor(currentCash / 5) * 0.6;
          if (wealthHeat > 0) {
            addHeat(wealthHeat);
          }
          if (peg.specialUses < 2) {
            peg.specialUses += 1;
            awardMidDropCash(1, peg.x, peg.y, 'VAULT +$1');
          }
          break;
        }
        case 'chrono_bumper': {
          if (peg.specialUses < 1) {
            peg.specialUses += 1;
            visualWaves.push({ x: peg.x, y: peg.y, radius: 10, maxRadius: 125, alpha: 1, color: '#68d391' });
            for (let k = 0; k < runtimePegs.length; k++) {
              if (k === pegIndex || runtimePegs[k].type === 'chrono_bumper') continue;
              if (Math.hypot(runtimePegs[k].x - peg.x, runtimePegs[k].y - peg.y) <= 125) {
                runtimePegs[k].specialUses = 0;
                runtimePegs[k].frozen = false;
                runtimePegs[k].flash = 0.9;
              }
            }
            emit('popup', { x: peg.x, y: peg.y - 18, text: 'CHRONO RESET!', kind: 'sparks' });
          }
          break;
        }
        case 'overclock_core': {
          if (peg.specialUses < 2) {
            peg.specialUses += 1;
            multHeat(def.heatMult);
            emit('popup', { x: peg.x, y: peg.y - 18, text: 'OVERCLOCK ×1.32!', kind: 'mult' });
            if (depth < 2) {
              triggerLightningArc(peg.x, peg.y, pegIndex, 2, depth);
            }
          }
          break;
        }
        case 'singularity_prism': {
          if (peg.specialUses < 1) {
            peg.specialUses += 1;
            multHeat(def.heatMult);
            for (const o of orbs) {
              o.vy = -315;
              o.vx += rng.range(-60, 60);
            }
            if (strikingOrb) {
              spawnCloneOrb(strikingOrb, -8, -260);
            }
            visualWaves.push({ x: peg.x, y: peg.y, radius: 12, maxRadius: 190, alpha: 1, color: '#ecc94b' });
            emit('popup', { x: peg.x, y: peg.y - 20, text: 'SOLAR LIFT ×1.25!', kind: 'mult' });
          }
          break;
        }
        case 'magnet_vortex': {
          if (strikingOrb && peg.specialUses < 2) {
            peg.specialUses += 1;
            strikingOrb.vy = Math.min(strikingOrb.vy, -235);
            visualWaves.push({ x: peg.x, y: peg.y, radius: 8, maxRadius: 95, alpha: 1, color: '#38b2ac' });
            emit('sonic_ring', { x: peg.x, y: peg.y, color: '#38b2ac' });
            emit('popup', { x: peg.x, y: peg.y - 16, text: 'VORTEX SLING!', kind: 'sparks' });
          }
          break;
        }
        case 'echo_bell': {
          if (peg.specialUses < 3 && depth < 2) {
            peg.specialUses += 1;
            if (peg.ampCount > 0) addHeat(0.35 * peg.ampCount);
            visualWaves.push({ x: peg.x, y: peg.y, radius: 10, maxRadius: 130, alpha: 1, color: '#ecc94b' });
            emit('sonic_ring', { x: peg.x, y: peg.y, color: '#ecc94b' });
            const targets = runtimePegs
              .map((rp, idx) => ({ rp, idx, d: Math.hypot(rp.x - peg.x, rp.y - peg.y) }))
              .filter((t) => t.idx !== pegIndex && t.rp.type !== 'iron_pin' && t.d <= 155)
              .sort((a, b) => a.d - b.d)
              .slice(0, 2);
            for (const t of targets) {
              visualArcs.push({ x1: peg.x, y1: peg.y, x2: t.rp.x, y2: t.rp.y, alpha: 1, color: '#ecc94b' });
              activatePeg(t.idx, null, true, depth + 1);
            }
            emit('popup', { x: peg.x, y: peg.y - 18, text: 'RESONANCE ♪', kind: 'mult' });
          }
          break;
        }
        case 'supernova_core': {
          if (peg.specialUses < 1 && depth < 2) {
            peg.specialUses += 1;
            multHeat(def.heatMult);
            pulseCharges += 1;
            triggerExplosion(peg.x, peg.y, pegIndex, depth);
            visualWaves.push({ x: peg.x, y: peg.y, radius: 14, maxRadius: 175, alpha: 1, color: '#f97316' });
            emit('popup', { x: peg.x, y: peg.y - 20, text: 'SUPERNOVA ×1.38 +1⚡!', kind: 'mult' });
          }
          break;
        }
        default:
          break;
      }
    }

    // Orb-intrinsic on-bounce abilities
    if (strikingOrb && !isRemote) {
      strikingOrb.bounces += 1;
      if (strikingOrb.type === 'splitter' && strikingOrb.bounces === 3 && !strikingOrb.isClone) {
        spawnCloneOrb(strikingOrb, 7, -185);
      }
      if (strikingOrb.type === 'midas' && strikingOrb.bounces % 4 === 0 && strikingOrb.midasCashEarned < 3) {
        strikingOrb.midasCashEarned += 1;
        awardMidDropCash(1, strikingOrb.x, strikingOrb.y, 'ORB +$1');
      }
      if (strikingOrb.type === 'plasma' && strikingOrb.bounces % 3 === 0) {
        triggerLightningArc(strikingOrb.x, strikingOrb.y, pegIndex, 1, 1);
      }
      if (strikingOrb.type === 'nova' && strikingOrb.bounces % 5 === 0) {
        triggerExplosion(strikingOrb.x, strikingOrb.y, pegIndex, 1);
      }
    }
  }

  function getRepulsorPaddles(timeSec) {
    if (!table.hasRepulsors) return [];
    const offset = Math.sin(timeSec * 2.6) * 46;
    return [
      { x: 185 + offset, y: 542, hw: 38, hh: 7 },
      { x: 415 - offset, y: 542, hw: 38, hh: 7 }
    ];
  }

  function triggerMagPulse(targetX = 300, targetY = 360) {
    if (finished || pulseCharges <= 0 || orbs.length === 0) return false;
    pulseCharges -= 1;

    const px = clamp(targetX, WALL_LEFT + 30, WALL_RIGHT - 30);
    const py = clamp(targetY, 120, GATE_TOP_Y - 20);
    visualWaves.push({ x: px, y: py, radius: 14, maxRadius: 240, alpha: 1, color: '#2fb599' });

    for (const orb of orbs) {
      const dx = px - orb.x;
      orb.vy = -375;
      orb.vx = clamp(orb.vx * 0.5 + dx * 0.85 + rng.range(-35, 35), -340, 340);
    }

    if (hasRelic('capacitor_bank')) {
      addHeat(2.0);
      emit('popup', { x: px, y: py - 18, text: 'CAPACITOR +2.0×', kind: 'heat' });
    }
    emit('mag_pulse', { x: px, y: py, remaining: pulseCharges });
    return true;
  }

  function finalizeDrop() {
    if (finished) return finalSummary;
    finished = true;

    // Apply end-of-drop relic multipliers in clear sequence
    const triggeredRelics = [];

    if (hasRelic('pinball_wizard') && totalBounces >= 14) {
      multHeat(1.75);
      triggeredRelics.push({ id: 'pinball_wizard', label: 'Flywheel ×1.75' });
    }
    if (hasRelic('harmonic_resonator') && distinctGadgetTypesHit.size > 0) {
      const factor = Math.pow(1.12, distinctGadgetTypesHit.size);
      multHeat(factor);
      triggeredRelics.push({ id: 'harmonic_resonator', label: `Resonator ×${factor.toFixed(2)}` });
    }
    if (hasRelic('overtime_shift') && isFinalDrop) {
      multHeat(2.5);
      triggeredRelics.push({ id: 'overtime_shift', label: 'Final Drop ×2.5' });
    }
    if (hasRelic('glass_cannon')) {
      multHeat(1.65);
      triggeredRelics.push({ id: 'glass_cannon', label: 'Volatile ×1.65' });
    }

    let finalHeat = heat * gateMultiplier;
    let totalOutput = Math.round(sparks * finalHeat);

    if (hasRelic('sniper_sight') && totalBounces <= 6) {
      totalOutput = Math.round(totalOutput * 3.75);
      finalHeat *= 3.75;
      triggeredRelics.push({ id: 'sniper_sight', label: 'Monocle ×3.75' });
    }

    const maxAnvilSparks = runtimePegs.reduce(
      (acc, p) => (p.type === 'forge_anvil' ? Math.max(acc, 30 + (p.bonusSparks || 0)) : acc),
      0
    );

    finalSummary = {
      sparks: Math.round(sparks),
      rawHeat: Number(heat.toFixed(2)),
      gateMultiplier: Number(gateMultiplier.toFixed(2)),
      finalHeat: Number(finalHeat.toFixed(2)),
      output: Math.max(0, totalOutput),
      totalBounces,
      maxSimultaneousOrbs,
      distinctGadgetCount: distinctGadgetTypesHit.size,
      cashDelta: cashEarnedThisDrop,
      tollTaxedCash,
      maxAnvilSparks,
      triggeredRelics
    };
    emit('drop_complete', finalSummary);
    return finalSummary;
  }

  function stepFrame(frameDt = 1 / 60) {
    events.length = 0;
    if (finished) return { finished: true, summary: finalSummary, events: [] };

    const clampedDt = Math.min(frameDt, 1 / 24);
    const subSteps = 2;
    const dt = clampedDt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      elapsed += dt;

      // Crosswind boss force
      let windAccel = 0;
      if (bossId === 'crosswind_turbine' || bossId === 'grand_overseer') {
        windAccel = Math.sin(elapsed * 2.1) * (bossId === 'grand_overseer' ? 165 : 145);
      }

      const paddles = getRepulsorPaddles(elapsed);
      const gates = computeEffectiveGates(tableId, relicIds, bossId, elapsed);
      const gateWidth = (WALL_RIGHT - WALL_LEFT) / gates.length;

      for (let oi = orbs.length - 1; oi >= 0; oi--) {
        const orb = orbs[oi];
        const oDef = ORB_TYPES[orb.type] || ORB_TYPES.steel;

        if (orb.pegGrace > 0) orb.pegGrace -= dt;

        // Gravity & wind
        orb.vy += GRAVITY * oDef.gravityScale * dt;
        orb.vx += windAccel * dt;

        // Gravity Well attraction
        for (let pi = 0; pi < runtimePegs.length; pi++) {
          const gp = runtimePegs[pi];
          if (gp.type !== 'gravity_well' || gp.frozen) continue;
          const dx = gp.x - orb.x;
          const dy = gp.y - orb.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 118 && dist > 12) {
            const pull = (1 - dist / 118) * 340;
            orb.vx += (dx / dist) * pull * dt;
            orb.vy += (dy / dist) * pull * dt;
            orb.orbitTick += dt;
            if (orb.orbitTick >= 0.2 && gp.specialUses < 12) {
              orb.orbitTick = 0;
              gp.specialUses += 1;
              addSparks(6);
            }
          }
        }

        // Vortex Coil continuous gentle magnetic pull
        for (const vp of runtimePegs) {
          if (vp.type !== 'magnet_vortex') continue;
          const dx = vp.x - orb.x;
          const dy = vp.y - orb.y;
          const dist = Math.hypot(dx, dy);
          if (dist > orb.radius + vp.radius + 2 && dist < 115) {
            const pull = (1 - dist / 115) * 195;
            orb.vx += (dx / dist) * pull * dt;
            orb.vy += (dy / dist) * pull * dt;
          }
        }

        // Clamp speed
        const spd = Math.hypot(orb.vx, orb.vy);
        if (spd > MAX_SPEED) {
          orb.vx = (orb.vx / spd) * MAX_SPEED;
          orb.vy = (orb.vy / spd) * MAX_SPEED;
        }

        orb.x += orb.vx * dt;
        orb.y += orb.vy * dt;

        // Ceiling clamp
        if (orb.y - orb.radius < 36) {
          orb.y = 36 + orb.radius;
          orb.vy = Math.abs(orb.vy) * 0.65;
        }

        // Left / Right wall collisions (or Ghost wrap!)
        if (orb.x - orb.radius < WALL_LEFT) {
          if (orb.type === 'ghost') {
            orb.x = WALL_RIGHT - orb.radius - 2;
            addHeat(1.0);
            emit('popup', { x: orb.x - 20, y: orb.y, text: 'PHASE +1.0×', kind: 'heat' });
          } else {
            orb.x = WALL_LEFT + orb.radius;
            orb.vx = Math.abs(orb.vx) * 0.86;
            if (hasRelic('wall_ricochet')) {
              addSparks(22);
              addHeat(0.6);
              emit('popup', { x: WALL_LEFT + 28, y: orb.y, text: 'WALL +22/+0.6×', kind: 'sparks' });
            }
            emit('wall_hit', { x: WALL_LEFT, y: orb.y });
          }
        } else if (orb.x + orb.radius > WALL_RIGHT) {
          if (orb.type === 'ghost') {
            orb.x = WALL_LEFT + orb.radius + 2;
            addHeat(1.0);
            emit('popup', { x: orb.x + 20, y: orb.y, text: 'PHASE +1.0×', kind: 'heat' });
          } else {
            orb.x = WALL_RIGHT - orb.radius;
            orb.vx = -Math.abs(orb.vx) * 0.86;
            if (hasRelic('wall_ricochet')) {
              addSparks(22);
              addHeat(0.6);
              emit('popup', { x: WALL_RIGHT - 28, y: orb.y, text: 'WALL +22/+0.6×', kind: 'sparks' });
            }
            emit('wall_hit', { x: WALL_RIGHT, y: orb.y });
          }
        }

        // Peg collisions
        for (let pi = 0; pi < runtimePegs.length; pi++) {
          if (orb.lastPegIndex === pi && orb.pegGrace > 0) continue;
          const p = runtimePegs[pi];
          const pDef = PEG_TYPES[p.type] || PEG_TYPES.iron_pin;
          const minDist = orb.radius + pDef.radius;
          const dx = orb.x - p.x;
          const dy = orb.y - p.y;
          const dSq = dx * dx + dy * dy;

          if (dSq < minDist * minDist) {
            const d = Math.max(0.001, Math.sqrt(dSq));
            const nx = dx / d;
            const ny = dy / d;

            orb.x = p.x + nx * (minDist + 0.4);
            orb.y = p.y + ny * (minDist + 0.4);

            const dot = orb.vx * nx + orb.vy * ny;
            if (dot < 0) {
              const rest = clamp(pDef.restitution * oDef.restitution, 0.55, 1.42);
              orb.vx = orb.vx - (1 + rest) * dot * nx;
              orb.vy = orb.vy - (1 + rest) * dot * ny;

              // Prevent dead-vertical balancing
              if (Math.abs(orb.vx) < 14) {
                orb.vx += (rng.chance(0.5) ? 1 : -1) * rng.range(24, 48);
              }
            }

            orb.lastPegIndex = pi;
            orb.pegGrace = 0.042;
            activatePeg(pi, orb, false, 0);
            break;
          }
        }

        // Repulsor paddles on Twin Turbine
        for (const pad of paddles) {
          if (
            orb.y + orb.radius >= pad.y - pad.hh &&
            orb.y - orb.radius <= pad.y + pad.hh &&
            orb.x + orb.radius >= pad.x - pad.hw &&
            orb.x - orb.radius <= pad.x + pad.hw &&
            orb.vy > 0
          ) {
            orb.y = pad.y - pad.hh - orb.radius - 0.5;
            const offsetNorm = (orb.x - pad.x) / pad.hw;
            orb.vy = -Math.max(295, Math.abs(orb.vy) * 1.18);
            orb.vx += offsetNorm * 165;
            addSparks(20);
            emit('paddle_hit', { x: orb.x, y: pad.y });
            emit('popup', { x: orb.x, y: pad.y - 16, text: 'TURBINE +20', kind: 'sparks' });
          }
        }

        // Gate divider fins
        if (orb.y >= GATE_TOP_Y - orb.radius) {
          for (let gi = 1; gi < gates.length; gi++) {
            const divX = WALL_LEFT + gi * gateWidth;
            const dx = orb.x - divX;
            const dy = orb.y - Math.max(GATE_TOP_Y, orb.y);
            const dist = Math.hypot(dx, dy);
            if (dist < orb.radius + 3.5) {
              const sign = dx >= 0 ? 1 : -1;
              orb.x = divX + sign * (orb.radius + 4);
              orb.vx = sign * Math.max(45, Math.abs(orb.vx) * 0.7);
            }
          }
        }

        // Anti-stuck jam protection
        if (Math.hypot(orb.x - orb.anchorX, orb.y - orb.anchorY) > 7) {
          orb.anchorX = orb.x;
          orb.anchorY = orb.y;
          orb.stuckTimer = 0;
        } else {
          orb.stuckTimer += dt;
          if (orb.stuckTimer > 0.95) {
            orb.stuckTimer = 0;
            orb.vy = -210;
            orb.vx = (orb.x < 300 ? 1 : -1) * rng.range(85, 135);
            orb.pegGrace = 0.09;
          }
        }

        // Gate capture check
        if (orb.y >= GATE_CAPTURE_Y || elapsed >= 22.0) {
          const gIdx = clamp(Math.floor((orb.x - WALL_LEFT) / gateWidth), 0, gates.length - 1);
          const gate = gates[gIdx];

          if (hasRelic('perpetual_motion') && !perpetualUsed && elapsed < 20.0) {
            perpetualUsed = true;
            const rx = clamp(orb.x, WALL_LEFT + 35, WALL_RIGHT - 35);
            orb.x = rx;
            orb.y = LAUNCH_Y + 6;
            orb.vx = rng.range(-75, 75);
            orb.vy = 165;
            orb.trail = [];
            emit('warp', { fromX: rx, fromY: GATE_CAPTURE_Y, toX: rx, toY: LAUNCH_Y + 6 });
            emit('popup', { x: rx, y: GATE_TOP_Y - 18, text: 'ELEVATOR RELAUNCH!', kind: 'mult' });
            continue;
          }

          gateOrbsDrained += 1;
          if (gateOrbsDrained === 1) {
            gateMultiplier = gate.mult;
          } else {
            gateMultiplier += gate.mult * 0.35;
          }

          if (gate.bonusCash > 0) {
            awardMidDropCash(gate.bonusCash, orb.x, GATE_TOP_Y - 6, `${gate.label} +$${gate.bonusCash}`);
          }

          emit('gate_enter', {
            gateIndex: gIdx,
            label: gate.label,
            mult: gate.mult,
            totalGateMult: Number(gateMultiplier.toFixed(2)),
            x: WALL_LEFT + (gIdx + 0.5) * gateWidth,
            y: GATE_CAPTURE_Y
          });

          orbs.splice(oi, 1);
        }
      }
    }

    // Update trails & decay visual flashes once per frame
    for (const orb of orbs) {
      orb.trail.push({ x: orb.x, y: orb.y });
      if (orb.trail.length > 11) orb.trail.shift();
    }
    for (const p of runtimePegs) {
      if (p.flash > 0) p.flash = Math.max(0, p.flash - clampedDt * 3.8);
    }
    for (let i = visualArcs.length - 1; i >= 0; i--) {
      visualArcs[i].alpha -= clampedDt * 4.2;
      if (visualArcs[i].alpha <= 0) visualArcs.splice(i, 1);
    }
    for (let i = visualWaves.length - 1; i >= 0; i--) {
      visualWaves[i].radius += (visualWaves[i].maxRadius - visualWaves[i].radius) * Math.min(1, clampedDt * 12);
      visualWaves[i].alpha -= clampedDt * 2.8;
      if (visualWaves[i].alpha <= 0) visualWaves.splice(i, 1);
    }

    if (orbs.length === 0) {
      finalizeDrop();
    }

    return {
      finished,
      summary: finalSummary,
      events: [...events]
    };
  }

  return {
    stepFrame,
    triggerMagPulse,
    getSnapshot() {
      return {
        orbs,
        pegs: runtimePegs,
        links,
        paddles: getRepulsorPaddles(elapsed),
        gates: computeEffectiveGates(tableId, relicIds, bossId, elapsed),
        visualArcs,
        visualWaves,
        sparks: Math.round(sparks),
        heat: Number((heat * gateMultiplier).toFixed(2)),
        rawHeat: Number(heat.toFixed(2)),
        gateMultiplier: Number(gateMultiplier.toFixed(2)),
        projectedOutput: Math.round(sparks * heat * gateMultiplier),
        totalBounces,
        pulseCharges,
        cashEarnedThisDrop,
        windAccel:
          bossId === 'crosswind_turbine' || bossId === 'grand_overseer'
            ? Math.sin(elapsed * 2.1)
            : 0,
        elapsed,
        finished,
        summary: finalSummary
      };
    },
    runToCompletion(maxFrames = 1600) {
      for (let f = 0; f < maxFrames && !finished; f++) {
        stepFrame(1 / 60);
      }
      if (!finished) {
        return finalizeDrop();
      }
      return finalSummary;
    }
  };
}
