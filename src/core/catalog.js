/**
 * DROPWORKS Master Content Catalog
 * - 16 Gadget Pegs (spatial board-building deck)
 * - 20 Relic Modules (reorderable passive synergy engines)
 * - 8 Orb Types (curated launch magazine)
 * - 8 Boss Tribulations (round-3 sector modifiers)
 * - 3 Foundry Tables (distinct board geometries & mechanics)
 * - 3 Difficulty Stakes
 * - 12 Achievements
 */

export const RARITY_WEIGHTS = {
  common: 54,
  uncommon: 30,
  rare: 13,
  legendary: 3
};

export const RARITY_PRICES = {
  common: 4,
  uncommon: 6,
  rare: 9,
  legendary: 13
};

export const PEG_TYPES = {
  iron_pin: {
    id: 'iron_pin',
    name: 'Iron Pin',
    glyph: '•',
    rarity: 'starter',
    cost: 0,
    sparks: 12,
    heatAdd: 0,
    heatMult: 1,
    restitution: 0.78,
    radius: 10,
    color: '#8f887d',
    accent: '#c8c0b4',
    summary: '+12 Sparks on hit.',
    detail: 'Standard industrial foundry pin. Replace or buff it with Gadget Pegs.'
  },
  copper_bumper: {
    id: 'copper_bumper',
    name: 'Copper Bumper',
    glyph: '◎',
    rarity: 'common',
    cost: 4,
    sparks: 28,
    heatAdd: 0.25,
    heatMult: 1,
    restitution: 1.32,
    radius: 14,
    color: '#d97736',
    accent: '#fbd38d',
    summary: '+28 Sparks, +0.25 Heat, high upward bounce.',
    detail: ' pressurized coil ring that rebounds orbs upward into upper peg clusters.'
  },
  blaze_coil: {
    id: 'blaze_coil',
    name: 'Blaze Coil',
    glyph: '▲',
    rarity: 'common',
    cost: 4,
    sparks: 10,
    heatAdd: 1.5,
    heatMult: 1,
    restitution: 0.86,
    radius: 12,
    color: '#e0533c',
    accent: '#feb2b2',
    summary: '+10 Sparks and +1.5 Heat per hit.',
    detail: 'Induction heater that rapidly builds your drop Heat multiplier.'
  },
  mint_stamp: {
    id: 'mint_stamp',
    name: 'Mint Stamp',
    glyph: '$',
    rarity: 'common',
    cost: 4,
    sparks: 18,
    heatAdd: 0,
    heatMult: 1,
    restitution: 0.84,
    radius: 12,
    color: '#e5a93c',
    accent: '#fefcbf',
    summary: '+18 Sparks. Mints +$1 Bullion every 2nd hit.',
    detail: 'Stamps fresh foundry bullion mid-drop (up to $6 per drop per stamp).'
  },
  battery_node: {
    id: 'battery_node',
    name: 'Battery Node',
    glyph: '⚡',
    rarity: 'common',
    cost: 4,
    sparks: 22,
    heatAdd: 0.4,
    heatMult: 1,
    restitution: 0.9,
    radius: 12,
    color: '#2fb599',
    accent: '#9decf9',
    summary: '+22 Sparks, +0.4 Heat. Restores +1 MAG-PULSE (1/drop).',
    detail: 'Recharges your active electromagnetic pulse mid-drop for extra upward kicks.'
  },
  amplifier_gear: {
    id: 'amplifier_gear',
    name: 'Amplifier Gear',
    glyph: '⚙',
    rarity: 'uncommon',
    cost: 6,
    sparks: 16,
    heatAdd: 0.5,
    heatMult: 1,
    restitution: 0.88,
    radius: 13,
    color: '#57b894',
    accent: '#c6f6d5',
    summary: '+16 Sparks, +0.5 Heat. Adjacent pegs give +50% output!',
    detail: 'Spatial synergy gear: every peg within 95px gains +50% Sparks and additive Heat.'
  },
  splitter_saw: {
    id: 'splitter_saw',
    name: 'Splitter Saw',
    glyph: '❖',
    rarity: 'uncommon',
    cost: 6,
    sparks: 20,
    heatAdd: 0.5,
    heatMult: 1,
    restitution: 0.95,
    radius: 13,
    color: '#38b2ac',
    accent: '#e6fffa',
    summary: '+20 Sparks, +0.5 Heat. Splits orb into 2 orbs (2/drop).',
    detail: 'Cleaves an incoming orb into twin kinetic orbs that both trigger pegs and gates.'
  },
  blast_charge: {
    id: 'blast_charge',
    name: 'Blast Charge',
    glyph: '✸',
    rarity: 'uncommon',
    cost: 6,
    sparks: 35,
    heatAdd: 1.0,
    heatMult: 1,
    restitution: 1.18,
    radius: 13,
    color: '#dd6b20',
    accent: '#fbd38d',
    summary: 'Detonates (2/drop), triggering all pegs within 105px!',
    detail: 'Explosive shockwave remotely triggers nearby pegs and knocks the orb skyward.'
  },
  gravity_well: {
    id: 'gravity_well',
    name: 'Gravity Well',
    glyph: '◉',
    rarity: 'uncommon',
    cost: 6,
    sparks: 24,
    heatAdd: 1.2,
    heatMult: 1,
    restitution: 0.75,
    radius: 13,
    color: '#4a90a4',
    accent: '#bee3f8',
    summary: 'Pulls nearby orbs inward, adding Sparks while orbiting.',
    detail: 'Curves falling orbs back toward dense peg zones and adds +24 Sparks, +1.2 Heat on contact.'
  },
  warp_chute: {
    id: 'warp_chute',
    name: 'Warp Chute',
    glyph: '⇑',
    rarity: 'uncommon',
    cost: 6,
    sparks: 25,
    heatAdd: 2.0,
    heatMult: 1,
    restitution: 1.0,
    radius: 13,
    color: '#d69e2e',
    accent: '#fefcbf',
    summary: 'Teleports orb back to top rail with +2.0 Heat (2/drop).',
    detail: 'Pneumatic return tube sends the orb back to the top of the board for a full extra pass.'
  },
  forge_anvil: {
    id: 'forge_anvil',
    name: 'Forge Anvil',
    glyph: '⬟',
    rarity: 'rare',
    cost: 8,
    sparks: 30,
    heatAdd: 0.5,
    heatMult: 1,
    restitution: 0.92,
    radius: 14,
    color: '#c05621',
    accent: '#feebc8',
    summary: '+30 Sparks. Permanently gains +8 Sparks every time hit!',
    detail: 'Run-long scaling anvil: tempers itself hotter on every single impact across all rounds.'
  },
  thermal_mult: {
    id: 'thermal_mult',
    name: 'Thermal Reactor',
    glyph: '×',
    rarity: 'rare',
    cost: 9,
    sparks: 20,
    heatAdd: 0.6,
    heatMult: 1.2,
    restitution: 0.96,
    radius: 14,
    color: '#e0533c',
    accent: '#fff5f5',
    summary: 'Multiplies current Drop Heat by ×1.20 (up to 2/drop).',
    detail: 'Exponential furnace core: turns high additive Heat into multiplicative surges.'
  },
  chain_arc: {
    id: 'chain_arc',
    name: 'Tesla Coil',
    glyph: '↯',
    rarity: 'rare',
    cost: 9,
    sparks: 26,
    heatAdd: 0.8,
    heatMult: 1,
    restitution: 0.94,
    radius: 13,
    color: '#319795',
    accent: '#b2f5ea',
    summary: 'Arcs lightning to 3 nearest pegs, triggering them at 100%!',
    detail: 'High-voltage discharge remotely activates the 3 closest pegs (up to 3/drop).'
  },
  golden_jackpot: {
    id: 'golden_jackpot',
    name: 'Bullion Vault',
    glyph: '♛',
    rarity: 'rare',
    cost: 9,
    sparks: 40,
    heatAdd: 0.5,
    heatMult: 1,
    restitution: 1.05,
    radius: 14,
    color: '#ecc94b',
    accent: '#fffff0',
    summary: '+40 Sparks, +$1 (2/drop), and +0.6 Heat per $5 held!',
    detail: 'Turns hoarded Bullion into massive Heat spikes every time an orb strikes the vault.'
  },
  chrono_bumper: {
    id: 'chrono_bumper',
    name: 'Chrono Resetter',
    glyph: '↻',
    rarity: 'rare',
    cost: 8,
    sparks: 32,
    heatAdd: 1.2,
    heatMult: 1,
    restitution: 1.22,
    radius: 14,
    color: '#68d391',
    accent: '#f0fff4',
    summary: 'Resets per-drop cooldowns of nearby non-Chrono pegs (1/drop)!',
    detail: 'Re-arms adjacent Splitters, Blast Charges, Warp Chutes, Batteries, and Reactors.'
  },
  overclock_core: {
    id: 'overclock_core',
    name: 'Overclock Core',
    glyph: '★',
    rarity: 'legendary',
    cost: 13,
    sparks: 55,
    heatAdd: 1.5,
    heatMult: 1.32,
    restitution: 1.15,
    radius: 15,
    color: '#f56565',
    accent: '#fffaf0',
    summary: '+55 Sparks, ×1.32 Heat (2/drop), and zaps 2 nearby pegs!',
    detail: 'Apex foundry core combining exponential Heat multiplication with chain-lightning.'
  },
  singularity_prism: {
    id: 'singularity_prism',
    name: 'Solar Prism',
    glyph: '✦',
    rarity: 'legendary',
    cost: 13,
    sparks: 65,
    heatAdd: 2.0,
    heatMult: 1.25,
    restitution: 1.25,
    radius: 15,
    color: '#ed8936',
    accent: '#fffff0',
    summary: 'Launches all orbs upward, clones 1 orb, +65 Sparks, ×1.25 Heat (1/drop)!',
    detail: 'Masterwork prism that levitates every active orb on the table and duplicates the striker.'
  },
  magnet_vortex: {
    id: 'magnet_vortex',
    name: 'Vortex Coil',
    glyph: '◉',
    rarity: 'uncommon',
    cost: 6,
    sparks: 32,
    heatAdd: 0.45,
    heatMult: 1,
    restitution: 1.12,
    radius: 13,
    color: '#38b2ac',
    accent: '#e6fffa',
    summary: 'Pulls nearby orbs inward & slingshots upward (+32 Sparks, +0.45 Heat, 2/drop).',
    detail: 'Generates a 115px magnetic funnel that curves trajectories into center combos.'
  },
  echo_bell: {
    id: 'echo_bell',
    name: 'Resonance Bell',
    glyph: '♫',
    rarity: 'rare',
    cost: 8,
    sparks: 36,
    heatAdd: 0.6,
    heatMult: 1,
    restitution: 1.18,
    radius: 14,
    color: '#d69e2e',
    accent: '#fefcbf',
    summary: 'Rings a sonic wave triggering 2 nearest Gadget Pegs remotely (3/drop)!',
    detail: 'Activates adjacent/nearby specialty pegs without physical contact and scales with Amplifier Gears.'
  },
  supernova_core: {
    id: 'supernova_core',
    name: 'Supernova Core',
    glyph: '✹',
    rarity: 'legendary',
    cost: 14,
    sparks: 70,
    heatAdd: 1.8,
    heatMult: 1.38,
    restitution: 1.24,
    radius: 15,
    color: '#f97316',
    accent: '#fff7ed',
    summary: '+70 Sparks, ×1.38 Heat, plasma blast, and +1 MAG-PULSE (1/drop)!',
    detail: 'Volatile stellar reactor combining exponential Heat with board-wide detonation and pulse recharge.'
  }
};

export const DRAFTABLE_PEG_IDS = Object.keys(PEG_TYPES).filter((id) => id !== 'iron_pin');

export const RELICS = [
  {
    id: 'kinetic_dynamo',
    name: 'Kinetic Dynamo',
    glyph: '⚙',
    rarity: 'common',
    cost: 5,
    summary: 'Every 5 bounces in a single drop adds +2.0 Heat.',
    detail: 'Rewards bouncy boards and multi-ball swarms with steady Heat growth.'
  },
  {
    id: 'wall_ricochet',
    name: 'Chassis Ricochet',
    glyph: '⇄',
    rarity: 'common',
    cost: 5,
    summary: 'Left/right wall bounces grant +22 Sparks and +0.6 Heat.',
    detail: 'Bank angled shots off the outer steel walls to rack up effortless multipliers.'
  },
  {
    id: 'compound_ledger',
    name: 'Brass Ledger',
    glyph: '▤',
    rarity: 'common',
    cost: 5,
    summary: 'Raises end-of-round interest cap from $5 to $10 ($1 per $5).',
    detail: 'Hold $50 Bullion to earn a full +$10 interest payout after every round.'
  },
  {
    id: 'scrap_recycler',
    name: 'Scrap Recycler',
    glyph: '♻',
    rarity: 'common',
    cost: 4,
    summary: 'Unused Drops pay +$4 each at round clear (up from +$2).',
    detail: 'One-shotting a round quota floods your treasury with extra Bullion.'
  },
  {
    id: 'heavy_metallurgy',
    name: 'First-Strike Hammer',
    glyph: '🔨',
    rarity: 'common',
    cost: 5,
    summary: 'The first peg hit each drop triggers twice and gives +40 Sparks.',
    detail: 'Aim your laser sight directly at your strongest rare peg for a guaranteed double-proc.'
  },
  {
    id: 'capacitor_bank',
    name: 'Capacitor Bank',
    glyph: '⚡',
    rarity: 'common',
    cost: 5,
    summary: '+1 starting MAG-PULSE every drop; using Pulse grants +2.0 Heat.',
    detail: 'Turns your active mid-drop electromagnetic pulse into a direct scoring engine.'
  },
  {
    id: 'swarm_protocol',
    name: 'Swarm Protocol',
    glyph: '❖',
    rarity: 'uncommon',
    cost: 7,
    summary: 'Whenever an orb splits/clones, gain +45 Sparks and +1.8 Heat.',
    detail: 'Pairs explosively with Splitter Saws, Splitter Orbs, and Solar Prisms.'
  },
  {
    id: 'demolition_permit',
    name: 'Demolition Permit',
    glyph: '✸',
    rarity: 'uncommon',
    cost: 7,
    summary: 'Explosions have +35% radius and grant +3.0 Heat.',
    detail: 'Supercharges Blast Charges and Nova Orbs into screen-clearing chain reactions.'
  },
  {
    id: 'edge_runner',
    name: 'Flank Inverter',
    glyph: '⇹',
    rarity: 'uncommon',
    cost: 7,
    summary: 'Outer two Catcher Gates upgrade from ×0.5 Scrap to ×3.5!',
    detail: 'Turns the risky outer gutters into the highest-paying jackpots on the machine.'
  },
  {
    id: 'bullion_furnace',
    name: 'Bullion Furnace',
    glyph: '🔥',
    rarity: 'uncommon',
    cost: 7,
    summary: 'Start every drop with +1.0 Heat for every $4 Bullion held.',
    detail: 'Holding $28 gives every single drop a +7.0 starting Heat baseline.'
  },
  {
    id: 'backup_magazine',
    name: 'Extended Hopper',
    glyph: '⊞',
    rarity: 'uncommon',
    cost: 7,
    summary: '+1 extra Drop every round.',
    detail: 'More drops per round means both higher total output and larger early-clear payouts.'
  },
  {
    id: 'pinball_wizard',
    name: 'Combo Flywheel',
    glyph: '◎',
    rarity: 'uncommon',
    cost: 7,
    summary: 'Drops reaching 14+ bounces multiply final Heat by ×1.75.',
    detail: 'Keep orbs airborne with Bumpers, Flippers, Warp Chutes, and Mag-Pulses.'
  },
  {
    id: 'alchemist_lens',
    name: 'Midas Condenser',
    glyph: '◈',
    rarity: 'uncommon',
    cost: 7,
    summary: 'Every +$1 minted mid-drop grants +35 Sparks and +1.2 Heat.',
    detail: 'Turns Mint Stamps, Bullion Vaults, and Midas Orbs into runaway score generators.'
  },
  {
    id: 'chain_reactor',
    name: 'Arc Superconductor',
    glyph: '↯',
    rarity: 'uncommon',
    cost: 7,
    summary: 'Remote Blast & Lightning triggers add +15 Sparks and count as bounces.',
    detail: 'Accelerates Kinetic Dynamo and Combo Flywheel without needing physical collisions.'
  },
  {
    id: 'perpetual_motion',
    name: 'Return Elevator',
    glyph: '⇑',
    rarity: 'rare',
    cost: 9,
    summary: 'The first orb to enter a Gate each drop relaunches from the top!',
    detail: 'Effectively doubles the lifespan of your lead orb on every single drop.'
  },
  {
    id: 'sniper_sight',
    name: 'Precision Monocle',
    glyph: '⊕',
    rarity: 'rare',
    cost: 9,
    summary: 'Drops with 6 or fewer bounces multiply final Output by ×3.75!',
    detail: 'Enables surgical minimal-bounce trickshot builds.',
  },
  {
    id: 'overtime_shift',
    name: 'Final-Drop Overdrive',
    glyph: '⏱',
    rarity: 'rare',
    cost: 9,
    summary: 'On your final Drop of a round, multiply Drop Heat by ×2.5!',
    detail: 'Clutch insurance that turns last-chance drops into boss-melting nukes.'
  },
  {
    id: 'glass_cannon',
    name: 'Volatile Core',
    glyph: '☢',
    rarity: 'rare',
    cost: 9,
    summary: 'Multiply all Drop Heat by ×1.65, but -1 Drop per round (min 2).',
    detail: 'High-stakes power boost for confident engineers.'
  },
  {
    id: 'master_blueprint',
    name: 'Centerpiece Gear',
    glyph: '♕',
    rarity: 'legendary',
    cost: 12,
    summary: 'Gadget Pegs in the middle third of the board trigger TWICE!',
    detail: 'Place your Thermal Reactors, Anvils, and Coils down the center column for double value.'
  },
  {
    id: 'harmonic_resonator',
    name: 'Harmonic Resonator',
    glyph: '✦',
    rarity: 'legendary',
    cost: 12,
    summary: 'Each distinct Gadget Peg type hit in a drop multiplies Heat by ×1.12!',
    detail: 'Hitting 6 different gadget types in one drop multiplies total Heat by ×1.97!'
  },
  {
    id: 'echo_tuner',
    name: 'Resonance Fork',
    glyph: '♪',
    rarity: 'uncommon',
    cost: 7,
    summary: 'Every 8 bounces in a single drop rings +55 Sparks and +1.4 Heat.',
    detail: 'Turns sustained bounce chains into rhythmic acoustic bursts.'
  },
  {
    id: 'amp_conduit',
    name: 'Amplifier Conduit',
    glyph: '⟐',
    rarity: 'rare',
    cost: 9,
    summary: 'Amplifier Gears boost linked pegs by +85% (instead of +50%) and grant +$2/round.',
    detail: 'Supercharges spatial Amplifier Gear networks across your pegboard.'
  },
  {
    id: 'phoenix_crucible',
    name: 'Phoenix Crucible',
    glyph: '🔥',
    rarity: 'legendary',
    cost: 12,
    summary: 'Reaching 20× Combo in a drop grants ×1.35 Heat, spawns 1 clone orb, and +1 MAG-PULSE!',
    detail: 'Rewards high-combo engineering with an explosive mid-drop second wind.'
  }
];

export const FOUNDRY_EVENTS = [
  {
    id: 'molten_surge',
    glyph: '🌋',
    name: 'Molten Surge',
    desc: 'Superheated slag floods the upper channels. Harness it or vent the pressure valve.',
    choiceA: 'Temper 2 Gadget Pegs (+18 Sparks perm.)',
    choiceB: 'Vent steam for +$6 Bullion'
  },
  {
    id: 'rogue_tinkerer',
    glyph: '🔧',
    name: 'Rogue Tinkerer',
    desc: 'A wandering mechanic offers to retrofit one of your base iron pins.',
    choiceA: 'Pay $3 → Upgrade 1 Iron Pin to Rare Gadget',
    choiceB: 'Salvage spare parts (+$4 Bullion)'
  },
  {
    id: 'volatile_capacitor',
    glyph: '⚡',
    name: 'Volatile Capacitor',
    desc: 'An unstable dynamo hums beside your Orb Hopper.',
    choiceA: 'Duplicate 1 random Orb in Hopper',
    choiceB: 'Boost all Gadget Pegs (+10 Sparks perm.)'
  },
  {
    id: 'guild_auditor',
    glyph: '⚖',
    name: 'Guild Auditor',
    desc: 'The Foundry Guild inspects your ledger and offers a special requisition.',
    choiceA: 'Pay $4 → Random Uncommon/Rare Relic (<5 slots)',
    choiceB: 'Accept +$5 Bullion grant'
  },
  {
    id: 'overclock_rite',
    glyph: '🔥',
    name: 'Overclock Rite',
    desc: 'Push the drop pistons past redline or cool them down for the Workshop.',
    choiceA: '+1 Extra Drop next round',
    choiceB: '+$5 Bullion & next Reroll costs $0'
  },
  {
    id: 'prism_convergence',
    glyph: '✦',
    name: 'Prism Convergence',
    desc: 'Solar dust settles across the peg matrix, crystallizing empty iron pins.',
    choiceA: 'Mutate 2 Iron Pins into Uncommon Gadgets',
    choiceB: 'Harvest prism dust (+$6 Bullion)'
  }
];

export const RELIC_MAP = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const ORB_TYPES = {
  steel: {
    id: 'steel',
    name: 'Steel Orb',
    glyph: '●',
    cost: 3,
    baseSparks: 15,
    baseHeat: 1.0,
    gravityScale: 1.0,
    restitution: 0.96,
    color: '#e2dcd3',
    trail: '#94a3b8',
    summary: 'Balanced foundry sphere (15 Sparks, 1.0 Heat).'
  },
  rubber: {
    id: 'rubber',
    name: 'Superball Orb',
    glyph: '◎',
    cost: 4,
    baseSparks: 12,
    baseHeat: 1.2,
    gravityScale: 0.88,
    restitution: 1.16,
    color: '#2fb599',
    trail: '#2fb599',
    summary: 'Light & ultra-bouncy (12 Sparks, 1.2 Heat, high rebound).'
  },
  tungsten: {
    id: 'tungsten',
    name: 'Tungsten Heavy',
    glyph: '⬢',
    cost: 5,
    baseSparks: 35,
    baseHeat: 1.3,
    gravityScale: 1.22,
    restitution: 0.84,
    color: '#cbd5e0',
    trail: '#ed8936',
    summary: 'Heavy slug: triggers every peg hit TWICE (35 Sparks, 1.3 Heat)!'
  },
  splitter: {
    id: 'splitter',
    name: 'Mitosis Orb',
    glyph: '❖',
    cost: 5,
    baseSparks: 14,
    baseHeat: 1.1,
    gravityScale: 0.95,
    restitution: 1.02,
    color: '#4fd1c5',
    trail: '#81e6d9',
    summary: 'Splits into 2 full orbs on its 3rd peg bounce!'
  },
  midas: {
    id: 'midas',
    name: 'Midas Bullion Orb',
    glyph: '$',
    cost: 5,
    baseSparks: 20,
    baseHeat: 1.1,
    gravityScale: 1.0,
    restitution: 0.98,
    color: '#ecc94b',
    trail: '#f6e05e',
    summary: 'Mints +$1 every 4 bounces (max $3) and +12 Sparks per $5 held.'
  },
  plasma: {
    id: 'plasma',
    name: 'Plasma Arc Orb',
    glyph: '↯',
    cost: 6,
    baseSparks: 18,
    baseHeat: 1.4,
    gravityScale: 0.94,
    restitution: 1.04,
    color: '#63b3ed',
    trail: '#4fd1c5',
    summary: 'Fires chain lightning to a nearby peg every 3rd bounce!'
  },
  ghost: {
    id: 'ghost',
    name: 'Phase-Wrap Orb',
    glyph: '◌',
    cost: 5,
    baseSparks: 22,
    baseHeat: 1.35,
    gravityScale: 0.84,
    restitution: 1.06,
    color: '#b2f5ea',
    trail: '#68d391',
    summary: 'Wraps across left/right walls (+1.0 Heat per wrap) with floaty gravity.'
  },
  nova: {
    id: 'nova',
    name: 'Supernova Orb',
    glyph: '✸',
    cost: 6,
    baseSparks: 25,
    baseHeat: 1.5,
    gravityScale: 1.0,
    restitution: 1.05,
    color: '#f56565',
    trail: '#ed8936',
    summary: 'Detonates a peg-triggering blast wave every 5th bounce!'
  }
};

export const SHOP_ORB_IDS = Object.keys(ORB_TYPES).filter((id) => id !== 'steel');

export const BOSS_TRIBULATIONS = [
  {
    id: 'the_dampener',
    name: 'The Rust Dampener',
    minSector: 1,
    glyph: '⊘',
    color: '#d97736',
    summary: 'Unupgraded Iron Pins yield 0 Sparks. Gadget Pegs score normally!'
  },
  {
    id: 'crosswind_turbine',
    name: 'Crosswind Turbine',
    minSector: 1,
    glyph: '≋',
    color: '#38b2ac',
    summary: 'Alternating lateral gusts push falling orbs left and right.'
  },
  {
    id: 'frost_crust',
    name: 'Cryo Slag',
    minSector: 1,
    glyph: '❄',
    color: '#63b3ed',
    summary: '6 pegs start iced over; first strike shatters the ice before scoring.'
  },
  {
    id: 'center_blackout',
    name: 'Core Lockout',
    minSector: 2,
    glyph: '⊠',
    color: '#e0533c',
    summary: 'Center Catcher Gate drops to ×0.75; flank Gates gain +×0.75!'
  },
  {
    id: 'emp_interference',
    name: 'EMP Static',
    minSector: 2,
    glyph: '⚡',
    color: '#ecc94b',
    summary: 'Start each drop with 0 MAG-PULSE charges (Battery Nodes still recharge!).'
  },
  {
    id: 'toll_collector',
    name: 'The Bullion Auditor',
    minSector: 3,
    glyph: '$',
    color: '#e5a93c',
    summary: 'Each drop taxes $1 (or -15% Sparks at $0), but clearing pays +$7 bonus!'
  },
  {
    id: 'armor_plating',
    name: 'Titan Quota',
    minSector: 4,
    glyph: '⛨',
    color: '#ed8936',
    summary: 'Quota is +45% higher, but every 8th bounce grants ×1.25 Heat!'
  },
  {
    id: 'grand_overseer',
    name: 'THE GRAND OVERSEER',
    minSector: 8,
    bossFinale: true,
    glyph: '♛',
    color: '#f56565',
    summary: 'Sector 8 Finale: Oscillating Crosswind + 5 Cryo Pegs + Shifting Core Gate!'
  }
];

export const FOUNDRY_TABLES = [
  {
    id: 'standard_mill',
    name: 'The Standard Mill',
    subtitle: 'Balanced Lattice • 39 Pegs',
    difficultyLabel: 'Classic',
    accent: '#e5a93c',
    description: 'Classic staggered brass pegboard with dual rebound shoulders and a ×3.0 central Core Gate.',
    gates: [
      { label: 'SCRAP', mult: 0.5, bonusCash: 0, color: '#524c44' },
      { label: 'FORGE', mult: 1.5, bonusCash: 0, color: '#2fb599' },
      { label: 'KILN', mult: 2.0, bonusCash: 0, color: '#d97736' },
      { label: 'CORE', mult: 3.0, bonusCash: 1, color: '#e0533c' },
      { label: 'KILN', mult: 2.0, bonusCash: 0, color: '#d97736' },
      { label: 'FORGE', mult: 1.5, bonusCash: 0, color: '#2fb599' },
      { label: 'SCRAP', mult: 0.5, bonusCash: 0, color: '#524c44' }
    ]
  },
  {
    id: 'twin_turbine',
    name: 'The Twin Turbine',
    subtitle: 'Dual Rings + Kinetic Bumpers • 38 Pegs',
    difficultyLabel: 'Technical',
    accent: '#2fb599',
    description: 'Twin circular turbine rings with oscillating repulsor paddles near the lower chute that kick orbs back into orbit.',
    hasRepulsors: true,
    gates: [
      { label: 'VENT', mult: 0.75, bonusCash: 0, color: '#524c44' },
      { label: 'COIL', mult: 2.25, bonusCash: 0, color: '#2fb599' },
      { label: 'DUCT', mult: 1.5, bonusCash: 0, color: '#d97736' },
      { label: 'APEX', mult: 2.75, bonusCash: 1, color: '#e0533c' },
      { label: 'DUCT', mult: 1.5, bonusCash: 0, color: '#d97736' },
      { label: 'COIL', mult: 2.25, bonusCash: 0, color: '#2fb599' },
      { label: 'VENT', mult: 0.75, bonusCash: 0, color: '#524c44' }
    ]
  },
  {
    id: 'prism_alchemist',
    name: 'The Alchemist Funnel',
    subtitle: 'Pyramid Crucible + Flank Vaults • 40 Pegs',
    difficultyLabel: 'High Risk / Reward',
    accent: '#e0533c',
    description: 'Dense central pyramid flanked by volatile ×3.25 outer Alchemical Gates and dangerous ×0.5 inner slag traps.',
    gates: [
      { label: 'GOLD', mult: 3.25, bonusCash: 1, color: '#e5a93c' },
      { label: 'SLAG', mult: 0.6, bonusCash: 0, color: '#524c44' },
      { label: 'RETORT', mult: 2.0, bonusCash: 0, color: '#2fb599' },
      { label: 'AETHER', mult: 2.5, bonusCash: 0, color: '#e0533c' },
      { label: 'RETORT', mult: 2.0, bonusCash: 0, color: '#2fb599' },
      { label: 'SLAG', mult: 0.6, bonusCash: 0, color: '#524c44' },
      { label: 'GOLD', mult: 3.25, bonusCash: 1, color: '#e5a93c' }
    ]
  }
];

export const DIFFICULTY_STAKES = [
  {
    id: 'apprentice',
    name: 'Apprentice Shift',
    quotaScale: 0.85,
    startingCash: 7,
    dropsPerRound: 4,
    summary: '0.85× Quotas, $7 starting Bullion. Ideal for learning board synergies.'
  },
  {
    id: 'foreman',
    name: 'Foreman Standard',
    quotaScale: 1.0,
    startingCash: 6,
    dropsPerRound: 4,
    summary: '1.0× Standard Quotas, $6 starting Bullion. The intended DROPWORKS challenge.'
  },
  {
    id: 'overclock',
    name: 'Master Overclock',
    quotaScale: 1.5,
    startingCash: 5,
    dropsPerRound: 4,
    summary: '1.5× Brutal Quotas, $5 starting Bullion. Demands tight synergy engineering.'
  }
];

export const SECTOR_BASE_QUOTAS = [
  [850, 1450, 2400],             // Sector 1
  [4200, 6800, 11000],           // Sector 2
  [18500, 30000, 48000],         // Sector 3
  [80000, 130000, 210000],       // Sector 4
  [360000, 580000, 950000],      // Sector 5
  [1600000, 2600000, 4200000],   // Sector 6
  [7200000, 11800000, 19500000], // Sector 7
  [32000000, 50000000, 78000000] // Sector 8 (Finale)
];

export const ACHIEVEMENTS = [
  { id: 'first_clear', name: 'Shift Certified', desc: 'Clear Sector 1 by defeating your first Boss Tribulation.' },
  { id: 'big_drop_10k', name: 'Kilowatt Surge', desc: 'Score 10,000+ Output in a single Drop.' },
  { id: 'big_drop_1m', name: 'Megawatt Meltdown', desc: 'Score 1,000,000+ Output in a single Drop.' },
  { id: 'combo_35', name: 'Pinball Savant', desc: 'Land 35+ peg bounces in a single Drop.' },
  { id: 'multiball_6', name: 'Swarm Foundry', desc: 'Have 6 or more active orbs bouncing simultaneously.' },
  { id: 'wealthy_40', name: 'Brass Tycoon', desc: 'Hold $40+ Bullion at once.' },
  { id: 'one_shot', name: 'One-Drop Wonder', desc: 'Beat a Round Quota on your very first Drop.' },
  { id: 'full_relics', name: 'Fully Modular', desc: 'Fill all 5 Relic Module slots.' },
  { id: 'anvil_scaler', name: 'Master Blacksmith', desc: 'Scale a Forge Anvil peg to 110+ Sparks.' },
  { id: 'win_run', name: 'Grand Foreman', desc: 'Defeat Sector 8-3 (The Grand Overseer) and win a run!' },
  { id: 'win_overclock', name: 'Overclocked Legend', desc: 'Win a run on Master Overclock difficulty.' },
  { id: 'daily_player', name: 'Daily Clock-In', desc: 'Complete a round in the Daily Foundry Challenge.' }
];

/**
 * Generates initial peg layout coordinates on a virtual 600x680 machine board.
 */
export function buildTablePegLayout(tableId) {
  const pegs = [];
  let idx = 0;

  if (tableId === 'twin_turbine') {
    // Two circular rings + upper & lower distributor pins (38 pegs)
    const centers = [
      { cx: 185, cy: 295, rOuter: 92, countOuter: 10, rInner: 42, countInner: 5 },
      { cx: 415, cy: 295, rOuter: 92, countOuter: 10, rInner: 42, countInner: 5 }
    ];
    // Top entry row (4 pegs)
    for (let i = 0; i < 4; i++) {
      pegs.push({ index: idx++, x: 135 + i * 110, y: 145, type: 'iron_pin', bonusSparks: 0 });
    }
    for (const c of centers) {
      for (let i = 0; i < c.countOuter; i++) {
        const a = (i / c.countOuter) * Math.PI * 2 - Math.PI / 2;
        pegs.push({
          index: idx++,
          x: Math.round(c.cx + Math.cos(a) * c.rOuter),
          y: Math.round(c.cy + Math.sin(a) * c.rOuter),
          type: 'iron_pin',
          bonusSparks: 0
        });
      }
      for (let i = 0; i < c.countInner; i++) {
        const a = (i / c.countInner) * Math.PI * 2;
        pegs.push({
          index: idx++,
          x: Math.round(c.cx + Math.cos(a) * c.rInner),
          y: Math.round(c.cy + Math.sin(a) * c.rInner),
          type: 'iron_pin',
          bonusSparks: 0
        });
      }
    }
    // Lower center bridge (4 pegs)
    const bridge = [
      [300, 225],
      [300, 315],
      [250, 445],
      [350, 445]
    ];
    for (const [x, y] of bridge) {
      pegs.push({ index: idx++, x, y, type: 'iron_pin', bonusSparks: 0 });
    }
    // Pre-installed starter gadgets so Drop 1 feels alive
    pegs[1].type = 'blaze_coil';
    pegs[2].type = 'battery_node';
    pegs[34].type = 'splitter_saw';
    pegs[36].type = 'copper_bumper';
    pegs[37].type = 'copper_bumper';
    return pegs;
  }

  if (tableId === 'prism_alchemist') {
    // Pyramid + side columns (40 pegs)
    const rows = [
      { y: 145, count: 3, span: 150 },
      { y: 205, count: 4, span: 220 },
      { y: 265, count: 5, span: 290 },
      { y: 325, count: 6, span: 360 },
      { y: 385, count: 7, span: 430 },
      { y: 445, count: 6, span: 380 },
      { y: 505, count: 5, span: 320 }
    ];
    for (const row of rows) {
      for (let i = 0; i < row.count; i++) {
        const x = row.count === 1
          ? 300
          : Math.round(300 - row.span / 2 + (i / (row.count - 1)) * row.span);
        pegs.push({ index: idx++, x, y: row.y, type: 'iron_pin', bonusSparks: 0 });
      }
    }
    // 4 flank alchemist pegs
    const flanks = [
      [78, 255],
      [522, 255],
      [78, 445],
      [522, 445]
    ];
    for (const [x, y] of flanks) {
      pegs.push({ index: idx++, x, y, type: 'iron_pin', bonusSparks: 0 });
    }
    pegs[1].type = 'blaze_coil';
    pegs[9].type = 'blast_charge';
    pegs[15].type = 'mint_stamp';
    pegs[24].type = 'blaze_coil';
    pegs[38].type = 'warp_chute';
    return pegs;
  }

  // Default: standard_mill (39 pegs in 7 staggered rows: 6,5,6,5,6,5,6)
  const rowY = [148, 208, 268, 328, 388, 448, 508];
  for (let r = 0; r < rowY.length; r++) {
    const isSix = r % 2 === 0;
    const count = isSix ? 6 : 5;
    const startX = isSix ? 85 : 128;
    const stepX = 86;
    for (let c = 0; c < count; c++) {
      pegs.push({
        index: idx++,
        x: startX + c * stepX,
        y: rowY[r],
        type: 'iron_pin',
        bonusSparks: 0
      });
    }
  }
  // Starter gadgets on Standard Mill
  pegs[7].type = 'blaze_coil';
  pegs[9].type = 'blaze_coil';
  pegs[14].type = 'mint_stamp';
  pegs[29].type = 'copper_bumper';
  pegs[31].type = 'copper_bumper';
  return pegs;
}
