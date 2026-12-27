# ⚙ DROPWORKS — Tactile Industrial Physics Roguelike

**DROPWORKS** is a zero-dependency HTML5 Canvas & Web Audio physics-roguelike inspired by the breakout viral indie mechanics of *Balatro*, *Ballionaire*, *Nubby's Number Factory*, and *Peglin*.

Engineer your own kinetic foundry pegboard, chain **`Sparks × Heat`** multipliers, fire active **`MAG-PULSES`** mid-drop, combine **Relic Modules**, and conquer **8 escalating Sector Quotas** (plus **Endless Overdrive**, **Daily Seeded Challenges**, and a full **Sandbox Engineer Lab**).

---

## ▶ Play Instantly (Zero Install)

1. **GitHub Actions & Pages**: `.github/workflows/ci-and-pages.yml` uploads the standalone build artifact (`dropworks-standalone`) on every push and auto-deploys to GitHub Pages whenever Pages is enabled on the repository.
2. **Single-File Offline Bundle**: Open [`dist/dropworks-standalone.html`](./dist/dropworks-standalone.html) directly in any desktop or mobile browser—no server, build tools, or internet connection required!
3. **Local Static Server**:
   ```bash
   python3 -m http.server 8123
   # Open http://localhost:8123
   ```

---

## 🎮 Core Loop & Controls

- **Aim & Drop**: Move your mouse/finger across the board (or press `A`/`D` / `←`/`→`) to position the top launch carriage and sightline. Click the board, click **DROP ORB**, or press `SPACE` to launch.
- **Active `MAG-PULSE` (Mid-Drop Skill)**: While orbs are falling, press `SPACE`, `SHIFT`, `Right-Click`, or tap **⚡ PULSE** to fire an electromagnetic upward shockwave that kicks orbs back into dense peg clusters.
- **Cycle Hopper (`C`)**: Spend a tactical Cycle charge to rotate the next Orb in your Launch Hopper before dropping.
- **Speed Toggle**: Switch smoothly between `1.0×`, `1.5×`, and `2.0×` physics speed.
- **Foundry Workshop (Between Rounds)**:
  - Earn **Base Wage + Unused Drop Bonus + Bullion Interest (`$1` per `$5` held)**.
  - Claim **1 FREE Post-Round Blueprint Peg** and spend **Bullion (`$`)** on Gadget Pegs, Relic Modules, Specialty Orbs, and Rerolls.
  - Click any peg slot directly on the live board (or use **Smart-Place**) to engineer spatial combos around **Amplifier Gears**.

---

## ⚙ Content & Features

- **3 Foundry Machine Tables**:
  - **The Standard Mill**: Balanced 39-peg staggered lattice with a `×3.0 CORE +$1` center gate.
  - **The Twin Turbine**: Dual concentric turbine rings with oscillating lower repulsor paddles.
  - **The Alchemist Funnel**: Dense central pyramid flanked by high-risk, high-reward `×3.25 GOLD +$1` outer vaults.
- **16 Craftable Gadget Pegs** (+ Standard Iron Pins): *Copper Bumper, Blaze Coil, Mint Stamp, Battery Node, Amplifier Gear (+50% adjacency aura), Splitter Saw, Blast Charge, Gravity Well, Warp Chute, Forge Anvil (permanent run-long scaling), Thermal Reactor, Tesla Coil, Bullion Vault, Chrono Resetter, Overclock Core,* and *Solar Prism*.
- **20 Reorderable Relic Modules**: Stack passive triggers, wall-ricochet engines, interest expanders, multi-ball swarm protocols, flank gate inverters, and final-drop overdrives.
- **8 Specialty Hopper Orbs**: *Steel, Superball, Tungsten Heavy (double-trigger), Mitosis, Midas Bullion, Plasma Arc, Phase-Wrap,* and *Supernova*.
- **8 Boss Tribulations**: Sector-ending modifiers (*The Rust Dampener, Crosswind Turbine, Cryo Slag, Core Lockout, EMP Static, The Bullion Auditor, Titan Quota,* and Sector 8-3's **THE GRAND OVERSEER**).
- **Bilingual English & Vietnamese (`EN` / `VI`)**: Instant 1-click language switching across the entire UI, Canvas gate labels, Codex, Guide, Tutorial, and Shareable Run Receipts (auto-detects browser locale and saves preference).
- **Player Guide & 5-Step Interactive Tutorial**: Built-in strategy manual (`? Guide`) and non-blocking on-board Tutorial Coach that spotlights controls and auto-advances through aiming, `MAG-PULSE`, scoring math, cycling/interest, and Workshop peg installation.
- **Daily Seeded Challenge, Custom Seeds, Shareable Run Receipts, Sandbox Lab, Codex, 12 Milestones, & Procedural Web Audio Synthesizer**.

---

## 🧪 Development & Verification

Requires **Node.js 20+** (zero external npm packages required):

```bash
# Run deterministic PRNG, 2D physics, and full 8-sector state unit tests
npm test

# Run 108-run Monte Carlo headless physics balance simulation
npm run simulate

# Bundle single-file offline HTML into dist/dropworks-standalone.html
npm run build

# Run full verification pipeline
npm run verify
```
