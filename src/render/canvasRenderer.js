/**
 * DROPWORKS High-DPI 60fps Canvas Foundry Renderer
 * Renders:
 * - Brushed cast-iron & brass industrial chassis with rotating mechanical flywheels
 * - Amplifier Gear spatial energy links (live + ghost hover preview during Workshop installs)
 * - Predictive first-bounce laser sightline & top rail launch carriage
 * - Color-coded Gadget Pegs with crisp glyphs, impact flashes, ice overlays, and install reticles
 * - Glowing Orb trails, chain lightning bolts, blast shockwaves, particles, and floating popups
 * - Illuminated Catcher Gates with dynamic impact flares
 */

import { PEG_TYPES, ORB_TYPES } from '../core/catalog.js';
import { FOUNDRY_THEMES } from '../core/monetization.js';
import {
  BOARD_WIDTH,
  BOARD_HEIGHT,
  WALL_LEFT,
  WALL_RIGHT,
  LAUNCH_Y,
  GATE_TOP_Y,
  BASE_ORB_RADIUS,
  computeEffectiveGates,
  computePegAdjacencyLinks,
  predictAimTrajectory,
  clamp
} from '../core/physics.js';
import { localizeGateLabel } from '../core/i18n.js';

export class CanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.bgCache = null;
    this.themeId = 'classic_iron';
    this.particles = [];
    this.popups = [];
    this.hitRings = [];
    this.embers = Array.from({ length: 14 }, (_, i) => ({
      x: 70 + ((i * 37) % 460),
      y: 120 + ((i * 53) % 470),
      vy: 14 + (i % 4) * 6,
      r: 1.2 + (i % 3) * 0.6,
      phase: i
    }));
    this.gateFlares = new Array(7).fill(0);
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.ambientTime = 0;
    this.hoveredPegIndex = -1;
    this.resize();
  }

  resize() {
    if (!this.canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.dpr = dpr;
    this.canvas.width = BOARD_WIDTH * dpr;
    this.canvas.height = BOARD_HEIGHT * dpr;
    this.buildBackgroundCache();
  }

  getTheme() {
    return FOUNDRY_THEMES[this.themeId] || FOUNDRY_THEMES.classic_iron;
  }

  setTheme(themeId) {
    const next = FOUNDRY_THEMES[themeId] ? themeId : 'classic_iron';
    if (next === this.themeId && this.bgCache) return;
    this.themeId = next;
    this.buildBackgroundCache();
  }

  buildBackgroundCache() {
    const theme = this.getTheme();
    const off = document.createElement('canvas');
    off.width = BOARD_WIDTH * this.dpr;
    off.height = BOARD_HEIGHT * this.dpr;
    const c = off.getContext('2d');
    c.scale(this.dpr, this.dpr);

    // Outer cast-iron bezel
    const outerGrad = c.createLinearGradient(0, 0, 0, BOARD_HEIGHT);
    outerGrad.addColorStop(0, theme.outer[0]);
    outerGrad.addColorStop(0.5, theme.outer[1]);
    outerGrad.addColorStop(1, theme.outer[2]);
    c.fillStyle = outerGrad;
    c.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

    // Inner recessed playfield chamber
    const chamberGrad = c.createRadialGradient(300, 310, 40, 300, 340, 410);
    chamberGrad.addColorStop(0, theme.chamber[0]);
    chamberGrad.addColorStop(0.7, theme.chamber[1]);
    chamberGrad.addColorStop(1, theme.chamber[2]);
    c.fillStyle = chamberGrad;
    this.roundRect(c, WALL_LEFT - 6, 30, WALL_RIGHT - WALL_LEFT + 12, BOARD_HEIGHT - 54, 14);
    c.fill();

    // Subtle horizontal brushed-metal texture lines (no grid!)
    c.strokeStyle = 'rgba(243, 237, 226, 0.018)';
    c.lineWidth = 1;
    for (let y = 38; y < BOARD_HEIGHT - 30; y += 5) {
      c.beginPath();
      c.moveTo(WALL_LEFT, y);
      c.lineTo(WALL_RIGHT, y);
      c.stroke();
    }

    // Left & right machined brass-edged inner rails
    c.strokeStyle = '#3d372f';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(WALL_LEFT - 2, 38);
    c.lineTo(WALL_LEFT - 2, GATE_TOP_Y + 64);
    c.moveTo(WALL_RIGHT + 2, 38);
    c.lineTo(WALL_RIGHT + 2, GATE_TOP_Y + 64);
    c.stroke();

    c.strokeStyle = theme.railAccent;
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(WALL_LEFT, 40);
    c.lineTo(WALL_LEFT, GATE_TOP_Y + 62);
    c.moveTo(WALL_RIGHT, 40);
    c.lineTo(WALL_RIGHT, GATE_TOP_Y + 62);
    c.stroke();

    // Top launcher steel track bar
    c.fillStyle = '#2a2621';
    c.fillRect(WALL_LEFT + 6, LAUNCH_Y - 6, WALL_RIGHT - WALL_LEFT - 12, 8);
    c.strokeStyle = 'rgba(243, 237, 226, 0.14)';
    c.strokeRect(WALL_LEFT + 6, LAUNCH_Y - 6, WALL_RIGHT - WALL_LEFT - 12, 8);

    // Corner brass rivets
    const rivets = [
      [18, 18],
      [BOARD_WIDTH - 18, 18],
      [18, BOARD_HEIGHT - 18],
      [BOARD_WIDTH - 18, BOARD_HEIGHT - 18],
      [18, 340],
      [BOARD_WIDTH - 18, 340]
    ];
    for (const [rx, ry] of rivets) {
      c.fillStyle = '#4a4237';
      c.beginPath();
      c.arc(rx, ry, 5.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#9c8355';
      c.beginPath();
      c.arc(rx - 1, ry - 1, 2.2, 0, Math.PI * 2);
      c.fill();
    }

    this.bgCache = off;
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  triggerShake(intensity = 4, duration = 0.14, settings = {}) {
    if (settings.screenShake === false || settings.reducedMotion === true) return;
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  spawnParticles(x, y, color, count = 8, speed = 130, settings = {}) {
    const actualCount = settings.reducedMotion ? Math.ceil(count * 0.35) : count;
    for (let i = 0; i < actualCount; i++) {
      if (this.particles.length > 180) this.particles.shift();
      const angle = (Math.PI * 2 * i) / actualCount + Math.random() * 0.5;
      const spd = speed * (0.45 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 35,
        life: 1.0,
        decay: 2.1 + Math.random() * 1.2,
        size: 2.2 + Math.random() * 2.4,
        color
      });
    }
  }

  spawnPopup(x, y, text, kind = 'sparks') {
    if (this.popups.length > 26) this.popups.shift();
    const colors = {
      sparks: '#4fd1c5',
      heat: '#f27457',
      mult: '#f6ad55',
      cash: '#f6e05e',
      info: '#f3ede2'
    };
    this.popups.push({
      x: clamp(x, WALL_LEFT + 34, WALL_RIGHT - 34),
      y,
      vy: -42,
      text,
      color: colors[kind] || colors.info,
      big: kind === 'mult' || kind === 'cash',
      life: 1.0
    });
  }

  ingestPhysicsEvents(events, settings = {}) {
    for (const ev of events) {
      switch (ev.type) {
        case 'peg_hit': {
          const def = PEG_TYPES[ev.pegType] || PEG_TYPES.iron_pin;
          this.spawnParticles(ev.x, ev.y, def.color, ev.heatAdd > 0 ? 8 : 5, 110, settings);
          if (ev.pegType !== 'iron_pin' || ev.combo % 3 === 1) {
            this.spawnPopup(ev.x, ev.y - 10, ev.label, ev.heatAdd >= 0.5 ? 'heat' : 'sparks');
          }
          if (ev.pegType !== 'iron_pin' && !settings.reducedMotion) {
            this.hitRings.push({
              x: ev.x,
              y: ev.y,
              r: def.radius,
              maxR: def.radius + 24,
              life: 1,
              color: def.accent || def.color
            });
          }
          if (ev.heatAdd >= 1.0) {
            this.triggerShake(2.5, 0.08, settings);
          }
          break;
        }
        case 'sonic_ring': {
          if (!settings.reducedMotion) {
            this.hitRings.push({ x: ev.x, y: ev.y, r: 10, maxR: 68, life: 1, color: ev.color || '#ecc94b' });
            this.hitRings.push({ x: ev.x, y: ev.y, r: 18, maxR: 98, life: 0.85, color: ev.color || '#38b2ac' });
          }
          this.spawnParticles(ev.x, ev.y, ev.color || '#ecc94b', 10, 155, settings);
          break;
        }
        case 'popup':
          this.spawnPopup(ev.x, ev.y, ev.text, ev.kind);
          break;
        case 'cash':
          this.spawnPopup(ev.x, ev.y - 8, ev.text || '+$1', 'cash');
          this.spawnParticles(ev.x, ev.y, '#f6e05e', 10, 145, settings);
          break;
        case 'explosion':
          this.triggerShake(7.5, 0.22, settings);
          this.spawnParticles(ev.x, ev.y, '#ed8936', 18, 210, settings);
          break;
        case 'split':
          this.spawnParticles(ev.x, ev.y, '#4fd1c5', 10, 150, settings);
          break;
        case 'mag_pulse':
          this.triggerShake(5, 0.16, settings);
          this.spawnParticles(ev.x, ev.y, '#2fb599', 16, 220, settings);
          break;
        case 'gate_enter': {
          this.gateFlares[ev.gateIndex] = 1.0;
          const gateTxt = localizeGateLabel(settings.lang || 'en', ev.label);
          this.spawnPopup(ev.x, GATE_TOP_Y - 16, `${gateTxt} ×${ev.mult}`, ev.mult >= 2 ? 'mult' : 'info');
          this.spawnParticles(ev.x, GATE_TOP_Y + 14, ev.mult >= 2 ? '#e5a93c' : '#94a3b8', 12, 140, settings);
          if (ev.mult >= 2.5) this.triggerShake(4.5, 0.15, settings);
          break;
        }
        default:
          break;
      }
    }
  }

  stepVisuals(dt) {
    this.ambientTime += dt;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      if (this.shakeTime === 0) this.shakeIntensity = 0;
    }

    for (let i = 0; i < this.gateFlares.length; i++) {
      if (this.gateFlares[i] > 0) {
        this.gateFlares[i] = Math.max(0, this.gateFlares[i] - dt * 2.4);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 280 * dt;
      pt.life -= pt.decay * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.hitRings.length - 1; i >= 0; i--) {
      const hr = this.hitRings[i];
      hr.r += (hr.maxR - hr.r) * Math.min(1, dt * 11);
      hr.life -= dt * 2.8;
      if (hr.life <= 0) this.hitRings.splice(i, 1);
    }
    for (const em of this.embers) {
      em.y -= em.vy * dt;
      em.x += Math.sin(this.ambientTime * 1.4 + em.phase) * 8 * dt;
      if (em.y < 60) {
        em.y = GATE_TOP_Y - 12;
        em.x = WALL_LEFT + 20 + ((em.x + 113) % (WALL_RIGHT - WALL_LEFT - 40));
      }
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
      pop.life -= dt * 1.25;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  drawDecorativeGear(ctx, cx, cy, radius, teeth, angle) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.strokeStyle = 'rgba(229, 169, 60, 0.055)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.45, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (radius - 4), Math.sin(a) * (radius - 4));
      ctx.lineTo(Math.cos(a) * (radius + 7), Math.sin(a) * (radius + 7));
      ctx.stroke();
    }
    ctx.restore();
  }

  render({
    run,
    activeSim,
    launchX,
    aimX,
    aimY,
    currentOrbId,
    activeBossId,
    installPendingPegId = null,
    relocatingPegIndex = -1,
    settings = {}
  }) {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    if (this.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity * 2;
      const sy = (Math.random() - 0.5) * this.shakeIntensity * 2;
      ctx.translate(sx, sy);
    }

    // 1. Cached brushed-metal chassis
    if (this.bgCache) {
      ctx.drawImage(this.bgCache, 0, 0, BOARD_WIDTH, BOARD_HEIGHT);
    }

    // 2. Subtle rotating foundry flywheel gears inside chamber
    const gearSpeed = settings.reducedMotion ? 0 : 0.22;
    this.drawDecorativeGear(ctx, 185, 295, 76, 16, this.ambientTime * gearSpeed);
    this.drawDecorativeGear(ctx, 415, 295, 76, 16, -this.ambientTime * gearSpeed);

    // Centerpiece Gear relic highlight zone
    if (run && run.relics.includes('master_blueprint')) {
      ctx.fillStyle = 'rgba(229, 169, 60, 0.045)';
      ctx.fillRect(200, 95, 200, GATE_TOP_Y - 105);
      ctx.strokeStyle = 'rgba(229, 169, 60, 0.16)';
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(200, 95, 200, GATE_TOP_Y - 105);
      ctx.setLineDash([]);
    }

    // Subtle drifting foundry embers + Combo Overdrive chamber glow
    if (!settings.reducedMotion) {
      const theme = this.getTheme();
      ctx.save();
      for (const em of this.embers) {
        ctx.globalAlpha = 0.16 + 0.1 * Math.sin(this.ambientTime * 2 + em.phase);
        ctx.fillStyle = theme.carriageStroke;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    const snap = activeSim ? activeSim.getSnapshot() : null;
    const liveCombo = snap ? snap.totalBounces || 0 : 0;
    if (liveCombo >= 10 && !settings.reducedMotion) {
      const glowColor = liveCombo >= 30 ? '#f97316' : liveCombo >= 20 ? '#ecc94b' : '#3fb8a8';
      const pulse = 0.18 + 0.12 * Math.sin(this.ambientTime * 8);
      ctx.save();
      ctx.strokeStyle = glowColor;
      ctx.globalAlpha = pulse;
      ctx.lineWidth = liveCombo >= 20 ? 5 : 3;
      ctx.strokeRect(WALL_LEFT + 3, 39, WALL_RIGHT - WALL_LEFT - 6, GATE_TOP_Y - 42);
      ctx.restore();
    }
    const pegs = snap ? snap.pegs : run ? run.pegs : [];
    const { links, ampCounts } = snap
      ? { links: snap.links, ampCounts: pegs.map((p) => p.ampCount || 0) }
      : computePegAdjacencyLinks(pegs);

    // Wind streamlines if crosswind boss is active
    const windVal = snap
      ? snap.windAccel
      : activeBossId === 'crosswind_turbine' || activeBossId === 'grand_overseer'
        ? Math.sin(this.ambientTime * 2.1)
        : 0;
    if (Math.abs(windVal) > 0.05) {
      ctx.save();
      ctx.strokeStyle = `rgba(79, 209, 197, ${0.12 * Math.abs(windVal)})`;
      ctx.lineWidth = 1.5;
      for (let wy = 130; wy <= 520; wy += 65) {
        const shift = ((this.ambientTime * 120 * Math.sign(windVal)) % 140 + 140) % 140;
        for (let wx = WALL_LEFT + 20; wx < WALL_RIGHT - 40; wx += 140) {
          const sx = WALL_LEFT + 15 + ((wx - WALL_LEFT + shift) % (WALL_RIGHT - WALL_LEFT - 50));
          ctx.beginPath();
          ctx.moveTo(sx, wy);
          ctx.lineTo(sx + 26 * windVal, wy);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 3. Amplifier Gear spatial synergy links
    if (links.length > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(104, 211, 145, 0.34)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      for (const lnk of links) {
        ctx.beginPath();
        ctx.moveTo(lnk.x1, lnk.y1);
        ctx.lineTo(lnk.x2, lnk.y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Ghost preview of Amplifier links when hovering a peg slot during install!
    if (installPendingPegId === 'amplifier_gear' && this.hoveredPegIndex >= 0 && pegs[this.hoveredPegIndex]) {
      const hp = pegs[this.hoveredPegIndex];
      ctx.save();
      ctx.strokeStyle = 'rgba(229, 169, 60, 0.72)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([3, 3]);
      for (let j = 0; j < pegs.length; j++) {
        if (j === this.hoveredPegIndex) continue;
        if (Math.hypot(pegs[j].x - hp.x, pegs[j].y - hp.y) <= 98) {
          ctx.beginPath();
          ctx.moveTo(hp.x, hp.y);
          ctx.lineTo(pegs[j].x, pegs[j].y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 4. Predictive Aim Trajectory & Top Rail Carriage (when aiming)
    let predictedHitPeg = -1;
    if (!activeSim && run && run.phase === 'playing') {
      const traj = predictAimTrajectory(pegs, launchX, aimX, aimY, currentOrbId);
      ctx.save();
      ctx.strokeStyle = this.getTheme().sightline;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      traj.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
        if (typeof pt.hitPegIndex === 'number') predictedHitPeg = pt.hitPegIndex;
      });
      ctx.stroke();
      ctx.restore();
    }

    // Top Rail Launch Carriage
    const carriageX = clamp(launchX, WALL_LEFT + 18, WALL_RIGHT - 18);
    ctx.save();
    ctx.fillStyle = '#3a342c';
    this.roundRect(ctx, carriageX - 20, LAUNCH_Y - 18, 40, 22, 6);
    ctx.fill();
    ctx.strokeStyle = this.getTheme().carriageStroke;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    if (!activeSim && run && run.phase === 'playing') {
      const previewOrb = ORB_TYPES[currentOrbId] || ORB_TYPES.steel;
      this.drawOrbBody(ctx, carriageX, LAUNCH_Y + 4, BASE_ORB_RADIUS, previewOrb);
    }
    ctx.restore();

    // 5. Render Catcher Gates at bottom
    const gates = snap
      ? snap.gates
      : computeEffectiveGates(
          run ? run.tableId : 'standard_mill',
          run ? run.relics : [],
          activeBossId,
          this.ambientTime
        );
    const gateWidth = (WALL_RIGHT - WALL_LEFT) / gates.length;

    for (let gi = 0; gi < gates.length; gi++) {
      const g = gates[gi];
      const gx = WALL_LEFT + gi * gateWidth;
      const flare = this.gateFlares[gi] || 0;

      ctx.save();
      if (flare > 0.05 && g.mult >= 2 && !settings.reducedMotion) {
        const beamGrad = ctx.createLinearGradient(0, GATE_TOP_Y, 0, GATE_TOP_Y - 68);
        beamGrad.addColorStop(0, g.color);
        beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = beamGrad;
        ctx.globalAlpha = flare * 0.36;
        ctx.fillRect(gx + 4, GATE_TOP_Y - 68, gateWidth - 8, 68);
      }
      ctx.fillStyle = g.color;
      ctx.globalAlpha = 0.22 + flare * 0.45;
      ctx.fillRect(gx + 2, GATE_TOP_Y + 4, gateWidth - 4, 62);

      ctx.globalAlpha = 1;
      ctx.strokeStyle = g.color;
      ctx.lineWidth = flare > 0.05 ? 2.6 : 1.4;
      ctx.strokeRect(gx + 2, GATE_TOP_Y + 4, gateWidth - 4, 62);

      ctx.fillStyle = '#f3ede2';
      ctx.font = '800 14.5px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`×${g.mult}`, gx + gateWidth / 2, GATE_TOP_Y + 29, gateWidth - 8);

      ctx.fillStyle = g.bonusCash > 0 ? '#fbd274' : '#d4cdc2';
      ctx.font = '700 11px "Be Vietnam Pro", system-ui, sans-serif';
      const localizedGate = localizeGateLabel(settings.lang || 'en', g.label);
      const subText = g.bonusCash > 0 ? `${localizedGate} +$${g.bonusCash}` : localizedGate;
      ctx.fillText(subText, gx + gateWidth / 2, GATE_TOP_Y + 49, gateWidth - 8);
      ctx.restore();

      if (gi > 0) {
        // Machined divider fin
        ctx.fillStyle = '#8c7858';
        ctx.beginPath();
        ctx.roundRect
          ? ctx.roundRect(gx - 3, GATE_TOP_Y - 3, 6, 70, 3)
          : ctx.rect(gx - 3, GATE_TOP_Y - 3, 6, 70);
        ctx.fill();
      }
    }

    // 6. Twin Turbine Repulsor Paddles
    const paddles = snap
      ? snap.paddles
      : run && run.tableId === 'twin_turbine'
        ? [
            { x: 185 + Math.sin(this.ambientTime * 2.6) * 46, y: 542, hw: 38, hh: 7 },
            { x: 415 - Math.sin(this.ambientTime * 2.6) * 46, y: 542, hw: 38, hh: 7 }
          ]
        : [];
    for (const pad of paddles) {
      ctx.save();
      ctx.fillStyle = '#2fb599';
      this.roundRect(ctx, pad.x - pad.hw, pad.y - pad.hh, pad.hw * 2, pad.hh * 2, 5);
      ctx.fill();
      ctx.strokeStyle = '#e6fffa';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // 7. Render Pegs
    const pulseAnim = 0.5 + 0.5 * Math.sin(this.ambientTime * 6.5);
    for (let i = 0; i < pegs.length; i++) {
      const p = pegs[i];
      const def = PEG_TYPES[p.type] || PEG_TYPES.iron_pin;
      const flash = p.flash || 0;
      const r = def.radius + flash * 3.5;
      const isAmped = (ampCounts[i] || 0) > 0;

      ctx.save();

      // Install or relocate mode reticle highlight
      if (relocatingPegIndex === i) {
        ctx.save();
        ctx.strokeStyle = '#62e8cd';
        ctx.lineWidth = 3;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (installPendingPegId || relocatingPegIndex >= 0) {
        const isHovered = this.hoveredPegIndex === i;
        ctx.strokeStyle = isHovered
          ? '#fbd274'
          : relocatingPegIndex >= 0
            ? `rgba(98, 232, 205, ${0.32 + pulseAnim * 0.4})`
            : p.type === 'iron_pin'
              ? `rgba(229, 169, 60, ${0.42 + pulseAnim * 0.45})`
              : 'rgba(243, 237, 226, 0.3)';
        ctx.lineWidth = isHovered ? 2.8 : 1.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + (isHovered ? 7 : 5), 0, Math.PI * 2);
        ctx.stroke();
      } else if (predictedHitPeg === i) {
        ctx.strokeStyle = '#fbd274';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Amplifier buff halo
      if (isAmped) {
        ctx.strokeStyle = 'rgba(116, 223, 160, 0.72)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.arc(p.x, p.y + 2.5, r, 0, Math.PI * 2);
      ctx.fill();

      // Peg body
      ctx.fillStyle = flash > 0.25 ? '#fffaf0' : def.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Crisp metallic rim
      ctx.strokeStyle = settings.highContrast ? '#ffffff' : def.accent;
      ctx.lineWidth = p.type === 'iron_pin' ? 1.2 : 2.1;
      ctx.stroke();

      // Frozen cryo ice shell
      if (p.frozen) {
        ctx.fillStyle = 'rgba(144, 205, 244, 0.58)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, r + 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ebf8ff';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      // Center glyph on Gadget Pegs (or high-contrast mode)
      if (p.type !== 'iron_pin' || settings.highContrast) {
        ctx.fillStyle = '#12110f';
        ctx.font = `800 ${p.type === 'iron_pin' ? 11 : 13.5}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(def.glyph, p.x, p.y + 0.5);
      }

      // Forge Anvil scaling badge
      if (p.type === 'forge_anvil' && p.bonusSparks > 0) {
        ctx.fillStyle = '#fefcbf';
        ctx.font = '700 10.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(12, 11, 9, 0.9)';
        ctx.lineWidth = 2.5;
        ctx.strokeText(`+${30 + p.bonusSparks}`, p.x, p.y + r + 11);
        ctx.fillText(`+${30 + p.bonusSparks}`, p.x, p.y + r + 11);
      }

      ctx.restore();
    }

    // 8. Shockwaves & Lightning Arcs
    if (snap) {
      for (const wave of snap.visualWaves) {
        ctx.save();
        ctx.strokeStyle = wave.color;
        ctx.globalAlpha = Math.max(0, wave.alpha);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const arc of snap.visualArcs) {
        ctx.save();
        ctx.strokeStyle = arc.color;
        ctx.globalAlpha = Math.max(0, arc.alpha);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(arc.x1, arc.y1);
        const midX = (arc.x1 + arc.x2) / 2 + (Math.random() - 0.5) * 18;
        const midY = (arc.y1 + arc.y2) / 2 + (Math.random() - 0.5) * 18;
        ctx.lineTo(midX, midY);
        ctx.lineTo(arc.x2, arc.y2);
        ctx.stroke();
        ctx.restore();
      }

      // 9. Active Orbs & Motion Trails
      for (const orb of snap.orbs) {
        const oDef = ORB_TYPES[orb.type] || ORB_TYPES.steel;
        if (orb.trail.length > 1 && !settings.reducedMotion) {
          for (let ti = 0; ti < orb.trail.length; ti++) {
            const pt = orb.trail[ti];
            const frac = (ti + 1) / orb.trail.length;
            ctx.fillStyle = oDef.trail;
            ctx.globalAlpha = frac * 0.28;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, orb.radius * frac * 0.85, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        this.drawOrbBody(ctx, orb.x, orb.y, orb.radius, oDef);
      }
    }

    // 9.5 Expanding Gadget & Sonic Hit Rings
    for (const hr of this.hitRings) {
      ctx.save();
      ctx.strokeStyle = hr.color;
      ctx.globalAlpha = Math.max(0, hr.life * 0.72);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(hr.x, hr.y, hr.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 10. Particles
    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 11. Floating Score Popups
    for (const pop of this.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, pop.life * 1.3));
      ctx.font = pop.big
        ? '800 15px "JetBrains Mono", ui-monospace, monospace'
        : '800 12.5px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(12, 11, 9, 0.92)';
      ctx.lineWidth = 3.2;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }

    ctx.restore();
  }

  drawOrbBody(ctx, x, y, radius, orbDef) {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.arc(x, y + 2, radius, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createRadialGradient(x - radius * 0.35, y - radius * 0.35, 1, x, y, radius);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.45, orbDef.color);
    grad.addColorStop(1, '#2d3748');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#12110f';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }
}
