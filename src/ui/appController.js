/**
 * DROPWORKS Interactive Application & UI Controller
 * Coordinates input (mouse, touch, keyboard), 60fps animation loop, Workshop shop,
 * spatial peg installation, Sandbox lab, Codex, audio, and local autosaving.
 */

import {
  PEG_TYPES,
  DRAFTABLE_PEG_IDS,
  RELICS,
  RELIC_MAP,
  ORB_TYPES,
  BOSS_TRIBULATIONS,
  FOUNDRY_TABLES,
  DIFFICULTY_STAKES,
  ACHIEVEMENTS,
  buildTablePegLayout
} from '../core/catalog.js';
import {
  BOARD_WIDTH,
  BOARD_HEIGHT,
  WALL_LEFT,
  WALL_RIGHT,
  clamp
} from '../core/physics.js';
import {
  createNewRun,
  getActiveBossForRound,
  getUpcomingBoss,
  peekCurrentOrb,
  cycleCurrentOrb,
  startDropFromRun,
  commitDropResult,
  rerollWorkshopShop,
  installPegOnBoard,
  buyRelicFromShop,
  grantSandboxRelic,
  sellRelic,
  moveRelicSlot,
  buyOrbFromShop,
  addSandboxOrb,
  removeOrbFromMagazine,
  advanceToNextRound,
  buildShareableReceipt,
  formatNumber
} from '../core/runState.js';
import {
  loadProfile,
  saveProfile,
  loadActiveRun,
  saveActiveRun
} from '../core/storage.js';
import { getTodayDailySeed } from '../core/rng.js';
import { SoundEngine } from '../audio/soundEngine.js';
import { CanvasRenderer } from '../render/canvasRenderer.js';

export class AppController {
  constructor() {
    this.profile = loadProfile();
    this.sound = new SoundEngine();
    this.sound.applySettings(this.profile.settings);

    this.canvas = document.getElementById('foundry-canvas');
    this.renderer = new CanvasRenderer(this.canvas);

    this.selectedTableId = 'standard_mill';
    this.selectedStakeId = 'foreman';
    this.activeCodexTab = 'pegs';

    this.run = null;
    this.activeSim = null;

    this.launchX = 300;
    this.aimX = 300;
    this.aimY = 320;
    this.keysDown = new Set();
    this.lastFrameTs = performance.now();

    this.bindElements();
    this.bindEvents();
    this.populateSandboxSelectors();
    this.syncSettingsControls();
    this.renderTitleScreen();

    // Load background attraction board while title modal is open
    this.run = createNewRun({
      mode: 'standard',
      tableId: this.selectedTableId,
      stakeId: this.selectedStakeId
    });
    this.syncAllUI();

    requestAnimationFrame((ts) => this.loop(ts));
  }

  bindElements() {
    const $ = (id) => document.getElementById(id);
    this.el = {
      modeBadge: $('hud-mode-badge'),
      magCount: $('hud-mag-count'),
      muteToggle: $('btn-mute-toggle'),
      installBanner: $('install-banner'),
      installTitle: $('install-banner-title'),
      installSub: $('install-banner-sub'),
      btnSmartInstall: $('btn-smart-install'),
      btnCancelInstall: $('btn-cancel-install'),
      inspectorText: $('inspector-text'),
      inspectorCoords: $('inspector-coords'),
      btnDrop: $('btn-drop-orb'),
      btnPulse: $('btn-mag-pulse'),
      pulseCount: $('hud-pulse-count'),
      btnCycle: $('btn-cycle-orb'),
      cycleCount: $('hud-cycle-count'),
      btnSpeed: $('btn-speed-toggle'),
      sector: $('hud-sector'),
      drops: $('hud-drops'),
      cash: $('hud-cash'),
      combo: $('hud-combo'),
      roundLabel: $('hud-round-label'),
      roundOutput: $('hud-round-output'),
      targetQuota: $('hud-target-quota'),
      quotaBar: $('hud-quota-bar'),
      bossPlate: $('hud-boss-plate'),
      bossGlyph: $('hud-boss-glyph'),
      bossTitle: $('hud-boss-title'),
      bossDesc: $('hud-boss-desc'),
      gateBadge: $('hud-gate-badge'),
      odoSparks: $('odo-sparks'),
      odoHeat: $('odo-heat'),
      odoOutput: $('odo-output'),
      relicCount: $('hud-relic-count'),
      relicSlots: $('relic-slots-container'),
      panelHopper: $('panel-hopper'),
      orbQueue: $('orb-queue-container'),
      panelWorkshop: $('panel-workshop'),
      payoutBox: $('workshop-payout-box'),
      blueprintStatus: $('blueprint-status-tag'),
      blueprintsGrid: $('workshop-blueprints-grid'),
      pegsGrid: $('workshop-pegs-grid'),
      relicsOrbsGrid: $('workshop-relics-orbs-grid'),
      btnReroll: $('btn-reroll-shop'),
      btnNextRound: $('btn-next-round'),
      panelSandbox: $('panel-sandbox'),
      sandboxPegSelect: $('sandbox-peg-select'),
      sandboxRelicSelect: $('sandbox-relic-select'),
      sandboxOrbSelect: $('sandbox-orb-select'),
      modalTitle: $('modal-title'),
      btnCloseTitle: $('btn-close-title'),
      resumeBanner: $('resume-saved-banner'),
      resumeDesc: $('resume-saved-desc'),
      btnResumeSaved: $('btn-resume-saved'),
      tablesGrid: $('title-tables-grid'),
      stakesGrid: $('title-stakes-grid'),
      seedInput: $('input-custom-seed'),
      profileStatsBar: $('profile-stats-bar'),
      modalMagazine: $('modal-magazine'),
      magazineGrid: $('magazine-cards-grid'),
      modalCodex: $('modal-codex'),
      codexTabs: $('codex-tabs'),
      codexGrid: $('codex-content-grid'),
      modalSettings: $('modal-settings'),
      settingSfx: $('setting-sfx'),
      settingMusic: $('setting-music'),
      settingShake: $('setting-shake'),
      settingReducedMotion: $('setting-reduced-motion'),
      settingHighContrast: $('setting-high-contrast'),
      modalEndgame: $('modal-endgame'),
      endgameHeading: $('endgame-heading'),
      endgameSubtitle: $('endgame-subtitle'),
      endgameReceipt: $('endgame-receipt'),
      btnEndless: $('btn-endless-continue'),
      toastContainer: $('toast-container')
    };
  }

  bindEvents() {
    window.addEventListener('resize', () => this.renderer.resize());

    // Canvas pointer aiming, hovering, firing, and Workshop peg installation
    const toBoardCoords = (clientX, clientY) => {
      const rect = this.canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * BOARD_WIDTH;
      const y = ((clientY - rect.top) / rect.height) * BOARD_HEIGHT;
      return { x: clamp(x, 0, BOARD_WIDTH), y: clamp(y, 0, BOARD_HEIGHT) };
    };

    this.canvas.addEventListener('pointermove', (e) => {
      const pt = toBoardCoords(e.clientX, e.clientY);
      this.updatePointerHover(pt.x, pt.y);
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.sound.unlock();
      const pt = toBoardCoords(e.clientX, e.clientY);
      this.updatePointerHover(pt.x, pt.y);

      if (e.button === 2) {
        e.preventDefault();
        this.handleMagPulse(pt.x, pt.y);
        return;
      }

      // Check pending peg installation first!
      const pending = this.getPendingInstall();
      if (pending) {
        const idx = this.findNearestPegIndex(pt.x, pt.y, 34);
        if (idx >= 0) {
          this.completePegInstall(idx);
        }
        return;
      }

      // Otherwise fire orb if in playing phase & not mid-drop, or fire MAG-PULSE if mid-drop on touch!
      if (this.activeSim) {
        if (e.pointerType === 'touch') {
          this.handleMagPulse(pt.x, pt.y);
        }
      } else if (this.run && this.run.phase === 'playing') {
        this.handleFireDrop();
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      this.keysDown.add(e.code);

      if (e.code === 'Space') {
        if (!this.isAnyModalOpen()) {
          e.preventDefault();
          if (this.activeSim) {
            this.handleMagPulse(this.aimX, this.aimY);
          } else if (this.run && this.run.phase === 'playing') {
            this.handleFireDrop();
          }
        }
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') {
        if (this.activeSim && !this.isAnyModalOpen()) {
          e.preventDefault();
          this.handleMagPulse(this.aimX, this.aimY);
        }
      } else if (e.code === 'KeyC') {
        if (!this.activeSim && !this.isAnyModalOpen()) {
          this.handleCycleOrb();
        }
      } else if (e.code === 'Escape') {
        this.cancelPendingInstall();
        this.el.modalMagazine.hidden = true;
        this.el.modalCodex.hidden = true;
        this.el.modalSettings.hidden = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.code);
    });

    // Control deck buttons
    this.el.btnDrop.addEventListener('click', () => this.handleFireDrop());
    this.el.btnPulse.addEventListener('click', () => this.handleMagPulse(300, 350));
    this.el.btnCycle.addEventListener('click', () => this.handleCycleOrb());
    this.el.btnSpeed.addEventListener('click', () => this.cycleSimSpeed());

    // Install banner actions
    this.el.btnSmartInstall.addEventListener('click', () => {
      const pending = this.getPendingInstall();
      if (!pending) return;
      const bestSlot = this.findSmartPegSlot(pending.pegTypeId);
      this.completePegInstall(bestSlot);
    });
    this.el.btnCancelInstall.addEventListener('click', () => this.cancelPendingInstall());

    // Topbar modals
    document.getElementById('btn-open-title').addEventListener('click', () => {
      this.sound.playClick();
      this.renderTitleScreen(true);
      this.el.modalTitle.hidden = false;
    });
    this.el.btnCloseTitle.addEventListener('click', () => {
      this.sound.playClick();
      this.el.modalTitle.hidden = true;
    });

    const openMag = () => {
      this.sound.playClick();
      this.renderMagazineModal();
      this.el.modalMagazine.hidden = false;
    };
    document.getElementById('btn-open-magazine').addEventListener('click', openMag);
    document.getElementById('btn-inspect-deck').addEventListener('click', openMag);
    document.getElementById('btn-close-magazine').addEventListener('click', () => {
      this.el.modalMagazine.hidden = true;
    });

    document.getElementById('btn-open-codex').addEventListener('click', () => {
      this.sound.playClick();
      this.renderCodexModal();
      this.el.modalCodex.hidden = false;
    });
    document.getElementById('btn-close-codex').addEventListener('click', () => {
      this.el.modalCodex.hidden = true;
    });
    this.el.codexTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-codex-tab]');
      if (!btn) return;
      this.sound.playClick();
      this.activeCodexTab = btn.dataset.codexTab;
      this.renderCodexModal();
    });

    document.getElementById('btn-open-settings').addEventListener('click', () => {
      this.sound.playClick();
      this.el.modalSettings.hidden = false;
    });
    document.getElementById('btn-close-settings').addEventListener('click', () => {
      this.el.modalSettings.hidden = true;
    });

    this.el.muteToggle.addEventListener('click', () => {
      this.profile.settings.muted = !this.profile.settings.muted;
      this.sound.applySettings(this.profile.settings);
      saveProfile(this.profile);
      this.syncSettingsControls();
      if (!this.profile.settings.muted) this.sound.playClick();
    });

    // Settings inputs
    this.el.settingSfx.addEventListener('input', (e) => {
      this.profile.settings.sfxVolume = Number(e.target.value) / 100;
      this.sound.applySettings(this.profile.settings);
      saveProfile(this.profile);
    });
    this.el.settingMusic.addEventListener('input', (e) => {
      this.profile.settings.musicVolume = Number(e.target.value) / 100;
      this.sound.applySettings(this.profile.settings);
      saveProfile(this.profile);
    });
    this.el.settingShake.addEventListener('change', (e) => {
      this.profile.settings.screenShake = e.target.checked;
      saveProfile(this.profile);
    });
    this.el.settingReducedMotion.addEventListener('change', (e) => {
      this.profile.settings.reducedMotion = e.target.checked;
      saveProfile(this.profile);
    });
    this.el.settingHighContrast.addEventListener('change', (e) => {
      this.profile.settings.highContrast = e.target.checked;
      saveProfile(this.profile);
    });

    // Title modal run starters
    document.getElementById('btn-start-standard').addEventListener('click', () => {
      this.startRun('standard');
    });
    document.getElementById('btn-start-daily').addEventListener('click', () => {
      this.startRun('daily');
    });
    document.getElementById('btn-start-sandbox').addEventListener('click', () => {
      this.startRun('sandbox');
    });
    this.el.btnResumeSaved.addEventListener('click', () => {
      const saved = loadActiveRun();
      if (saved) {
        this.sound.playClick();
        this.activeSim = null;
        this.run = saved;
        this.el.modalTitle.hidden = true;
        this.syncAllUI();
      }
    });

    // Workshop buttons
    this.el.btnReroll.addEventListener('click', () => {
      if (rerollWorkshopShop(this.run)) {
        this.sound.playClick();
        this.persistActiveRun();
        this.syncAllUI();
      }
    });
    this.el.btnNextRound.addEventListener('click', () => {
      this.cancelPendingInstall();
      if (advanceToNextRound(this.run)) {
        this.sound.playInstall();
        this.persistActiveRun();
        this.syncAllUI();
      }
    });

    // Sandbox controls
    document.getElementById('btn-sandbox-arm-peg').addEventListener('click', () => {
      if (!this.run || this.run.mode !== 'sandbox') return;
      const pegId = this.el.sandboxPegSelect.value;
      this.sandboxPendingPegId = pegId;
      this.sound.playClick();
      this.syncInstallBanner();
    });
    document.getElementById('btn-sandbox-add-relic').addEventListener('click', () => {
      if (!this.run || this.run.mode !== 'sandbox') return;
      const relicId = this.el.sandboxRelicSelect.value;
      if (grantSandboxRelic(this.run, relicId, this.profile)) {
        this.sound.playInstall();
        saveProfile(this.profile);
        this.syncAllUI();
      } else {
        this.showToast('Relic already equipped or 5/5 slots full.');
      }
    });
    document.getElementById('btn-sandbox-add-orb').addEventListener('click', () => {
      if (!this.run || this.run.mode !== 'sandbox') return;
      const orbId = this.el.sandboxOrbSelect.value;
      if (addSandboxOrb(this.run, orbId, this.profile)) {
        this.sound.playInstall();
        saveProfile(this.profile);
        this.syncAllUI();
      }
    });
    document.getElementById('btn-sandbox-clear-board').addEventListener('click', () => {
      if (!this.run || this.run.mode !== 'sandbox') return;
      this.run.pegs = buildTablePegLayout(this.run.tableId);
      this.sound.playClick();
      this.syncAllUI();
    });

    // Endgame buttons
    document.getElementById('btn-copy-receipt').addEventListener('click', () => {
      const text = this.el.endgameReceipt.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          this.showToast('Run Receipt copied to clipboard!');
        }).catch(() => {
          this.showToast('Select the receipt box to copy.');
        });
      }
    });
    this.el.btnEndless.addEventListener('click', () => {
      if (advanceToNextRound(this.run)) {
        this.sound.playInstall();
        this.el.modalEndgame.hidden = true;
        this.persistActiveRun();
        this.syncAllUI();
      }
    });
    document.getElementById('btn-endgame-new-run').addEventListener('click', () => {
      this.sound.playClick();
      this.el.modalEndgame.hidden = true;
      this.renderTitleScreen(false);
      this.el.modalTitle.hidden = false;
    });
  }

  isAnyModalOpen() {
    return (
      !this.el.modalTitle.hidden ||
      !this.el.modalMagazine.hidden ||
      !this.el.modalCodex.hidden ||
      !this.el.modalSettings.hidden ||
      !this.el.modalEndgame.hidden
    );
  }

  populateSandboxSelectors() {
    this.el.sandboxPegSelect.innerHTML = Object.values(PEG_TYPES)
      .map((p) => `<option value="${p.id}">${p.glyph} ${p.name} (${p.rarity})</option>`)
      .join('');
    this.el.sandboxPegSelect.value = 'overclock_core';

    this.el.sandboxRelicSelect.innerHTML = RELICS
      .map((r) => `<option value="${r.id}">${r.glyph} ${r.name}</option>`)
      .join('');

    this.el.sandboxOrbSelect.innerHTML = Object.values(ORB_TYPES)
      .map((o) => `<option value="${o.id}">${o.glyph} ${o.name}</option>`)
      .join('');
    this.el.sandboxOrbSelect.value = 'nova';
  }

  syncSettingsControls() {
    const s = this.profile.settings;
    this.el.settingSfx.value = Math.round((s.sfxVolume ?? 0.75) * 100);
    this.el.settingMusic.value = Math.round((s.musicVolume ?? 0.45) * 100);
    this.el.settingShake.checked = s.screenShake !== false;
    this.el.settingReducedMotion.checked = Boolean(s.reducedMotion);
    this.el.settingHighContrast.checked = Boolean(s.highContrast);
    this.el.muteToggle.textContent = s.muted ? '🔇 Muted' : '🔊 SFX';
    this.el.btnSpeed.textContent = `${(s.simSpeed || 1.0).toFixed(1)}×`;
  }

  cycleSimSpeed() {
    const speeds = [1.0, 1.5, 2.0];
    const curr = this.profile.settings.simSpeed || 1.0;
    const next = speeds[(speeds.indexOf(curr) + 1) % speeds.length] || 1.0;
    this.profile.settings.simSpeed = next;
    saveProfile(this.profile);
    this.el.btnSpeed.textContent = `${next.toFixed(1)}×`;
    this.sound.playClick();
  }

  startRun(mode = 'standard') {
    this.sound.unlock();
    this.sound.playInstall();
    this.activeSim = null;
    this.sandboxPendingPegId = null;

    const customSeed = this.el.seedInput.value.trim();
    this.run = createNewRun({
      mode,
      tableId: this.selectedTableId,
      stakeId: this.selectedStakeId,
      seed: mode === 'standard' && customSeed ? customSeed : null
    });

    this.launchX = 300;
    this.aimX = 300;
    this.aimY = 300;
    this.el.modalTitle.hidden = true;
    this.el.modalEndgame.hidden = true;

    this.persistActiveRun();
    this.syncAllUI();
  }

  persistActiveRun() {
    if (!this.run) return;
    if (this.run.mode === 'sandbox') return;
    if (this.run.phase === 'gameover' || this.run.phase === 'victory') {
      saveActiveRun(null);
    } else {
      saveActiveRun(this.run);
    }
  }

  getPendingInstall() {
    if (this.run && this.run.mode === 'sandbox' && this.sandboxPendingPegId) {
      return {
        source: 'sandbox',
        offerIndex: this.sandboxPendingPegId,
        pegTypeId: this.sandboxPendingPegId
      };
    }
    if (this.run && this.run.phase === 'shop' && this.run.shop && this.run.shop.pendingPegInstall) {
      return this.run.shop.pendingPegInstall;
    }
    return null;
  }

  cancelPendingInstall() {
    this.sandboxPendingPegId = null;
    if (this.run && this.run.shop) {
      this.run.shop.pendingPegInstall = null;
    }
    this.syncInstallBanner();
    if (this.run && this.run.phase === 'shop') {
      this.renderWorkshopPanel();
    }
  }

  findNearestPegIndex(x, y, maxDist = 28) {
    if (!this.run) return -1;
    let bestIdx = -1;
    let bestD = maxDist;
    for (let i = 0; i < this.run.pegs.length; i++) {
      const p = this.run.pegs[i];
      const d = Math.hypot(p.x - x, p.y - y);
      if (d <= bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  findSmartPegSlot(pegTypeId) {
    if (!this.run || this.run.pegs.length === 0) return 0;
    // Prefer unupgraded iron_pin slots near center & amplifiers
    let bestIdx = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < this.run.pegs.length; i++) {
      const p = this.run.pegs[i];
      let score = p.type === 'iron_pin' ? 1000 : -200;
      // Favor central high-traffic zone
      score -= Math.abs(p.x - 300) * 0.8;
      score -= Math.abs(p.y - 310) * 0.4;
      if (pegTypeId === 'amplifier_gear') {
        // Count nearby gadget pegs to buff
        const gadgetsNearby = this.run.pegs.filter(
          (other, idx) => idx !== i && other.type !== 'iron_pin' && Math.hypot(other.x - p.x, other.y - p.y) <= 98
        ).length;
        score += gadgetsNearby * 90;
      } else {
        // Favor slots already buffed by an amplifier_gear
        const ampsNearby = this.run.pegs.filter(
          (other, idx) => idx !== i && other.type === 'amplifier_gear' && Math.hypot(other.x - p.x, other.y - p.y) <= 98
        ).length;
        score += ampsNearby * 120;
      }
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  completePegInstall(pegSlotIndex) {
    const pending = this.getPendingInstall();
    if (!pending || !this.run) return;
    const ok = installPegOnBoard(
      this.run,
      pegSlotIndex,
      pending.source,
      pending.offerIndex,
      this.profile
    );
    if (ok) {
      const p = this.run.pegs[pegSlotIndex];
      const def = PEG_TYPES[p.type] || PEG_TYPES.iron_pin;
      this.sound.playInstall();
      this.renderer.spawnParticles(p.x, p.y, def.color, 14, 165, this.profile.settings);
      this.renderer.spawnPopup(p.x, p.y - 14, `INSTALLED ${def.name.toUpperCase()}!`, 'cash');
      if (pending.source !== 'sandbox') {
        this.sandboxPendingPegId = null;
      }
      saveProfile(this.profile);
      this.persistActiveRun();
      this.syncAllUI();
    }
  }

  updatePointerHover(x, y) {
    this.aimX = x;
    this.aimY = Math.max(120, y);
    if (!this.activeSim) {
      this.launchX = clamp(x, WALL_LEFT + 18, WALL_RIGHT - 18);
    }

    const nearIdx = this.findNearestPegIndex(x, y, 24);
    this.renderer.hoveredPegIndex = nearIdx;

    if (nearIdx >= 0 && this.run) {
      const p = this.run.pegs[nearIdx];
      const def = PEG_TYPES[p.type] || PEG_TYPES.iron_pin;
      const bonus = p.bonusSparks ? ` (+${p.bonusSparks} scaled)` : '';
      this.el.inspectorText.innerHTML = `<strong style="color:${def.accent}">${def.glyph} ${def.name}</strong>${bonus} — ${def.summary}`;
      this.el.inspectorCoords.textContent = `SLOT #${nearIdx + 1}`;
    } else {
      const pending = this.getPendingInstall();
      if (pending) {
        const def = PEG_TYPES[pending.pegTypeId];
        this.el.inspectorText.textContent = `Select any peg slot on the machine to install ${def.name}.`;
        this.el.inspectorCoords.textContent = 'INSTALL';
      } else if (this.activeSim) {
        this.el.inspectorText.textContent = 'Drop in progress — trigger MAG-PULSE [SPACE / Right-Click] to kick orbs upward!';
        this.el.inspectorCoords.textContent = 'LIVE';
      } else {
        this.el.inspectorText.textContent = 'Aim along the top rail & click or press SPACE to drop. Hover any peg to inspect.';
        this.el.inspectorCoords.textContent = `X:${Math.round(this.launchX)}`;
      }
    }
  }

  handleFireDrop() {
    if (!this.run || this.activeSim || this.run.phase !== 'playing' || this.run.dropsRemaining <= 0) {
      return;
    }
    this.sound.playLaunch();
    this.activeSim = startDropFromRun(this.run, this.launchX, this.aimX, this.aimY);
    this.syncControlsState();
  }

  handleMagPulse(tx, ty) {
    if (!this.activeSim) return;
    if (this.activeSim.triggerMagPulse(tx, ty)) {
      this.sound.playMagPulse();
      this.syncLiveOdometer();
    }
  }

  handleCycleOrb() {
    if (!this.run || this.activeSim) return;
    if (cycleCurrentOrb(this.run)) {
      this.sound.playClick();
      this.persistActiveRun();
      this.syncAllUI();
    }
  }

  loop(ts) {
    const rawDt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrameTs) / 1000));
    this.lastFrameTs = ts;

    // Keyboard rail movement
    if (!this.activeSim && !this.isAnyModalOpen()) {
      const moveDir =
        (this.keysDown.has('ArrowRight') || this.keysDown.has('KeyD') ? 1 : 0) -
        (this.keysDown.has('ArrowLeft') || this.keysDown.has('KeyA') ? 1 : 0);
      if (moveDir !== 0) {
        this.launchX = clamp(this.launchX + moveDir * 320 * rawDt, WALL_LEFT + 18, WALL_RIGHT - 18);
        this.aimX = this.launchX + moveDir * 24;
        this.aimY = 260;
      }
    }

    // Step physics simulation
    if (this.activeSim) {
      const simSpeed = this.profile.settings.simSpeed || 1.0;
      const steps = simSpeed >= 1.9 ? 2 : 1;
      const scaledDt = simSpeed === 1.5 ? rawDt * 1.45 : rawDt;

      for (let s = 0; s < steps; s++) {
        const res = this.activeSim.stepFrame(scaledDt);
        if (res.events.length > 0) {
          this.renderer.ingestPhysicsEvents(res.events, this.profile.settings);
          this.playAudioForEvents(res.events);
        }
        if (res.finished) {
          const finishedSummary = res.summary;
          this.activeSim = null;
          this.onDropFinished(finishedSummary);
          break;
        }
      }
      this.syncLiveOdometer();
    }

    this.renderer.stepVisuals(rawDt);

    const activeBoss = this.run ? getActiveBossForRound(this.run) : null;
    const pending = this.getPendingInstall();
    this.renderer.render({
      run: this.run,
      activeSim: this.activeSim,
      launchX: this.launchX,
      aimX: this.aimX,
      aimY: this.aimY,
      currentOrbId: this.run ? peekCurrentOrb(this.run) : 'steel',
      activeBossId: activeBoss ? activeBoss.id : null,
      installPendingPegId: pending ? pending.pegTypeId : null,
      settings: this.profile.settings
    });

    requestAnimationFrame((nextTs) => this.loop(nextTs));
  }

  playAudioForEvents(events) {
    for (const ev of events) {
      if (ev.type === 'peg_hit') this.sound.playPegHit(ev.combo, ev.pegType);
      else if (ev.type === 'cash') this.sound.playCoin();
      else if (ev.type === 'split') this.sound.playSplit();
      else if (ev.type === 'explosion') this.sound.playExplosion();
      else if (ev.type === 'lightning') this.sound.playLightning();
      else if (ev.type === 'gate_enter') this.sound.playGate(ev.mult);
    }
  }

  onDropFinished(summary) {
    if (!this.run) return;
    const { outcome, newlyUnlocked } = commitDropResult(this.run, summary, this.profile);
    saveProfile(this.profile);
    this.persistActiveRun();

    for (const achId of newlyUnlocked) {
      const ach = ACHIEVEMENTS.find((a) => a.id === achId);
      if (ach) this.showToast(`🏆 Milestone Unlocked: ${ach.name}`);
    }

    if (outcome === 'round_cleared') {
      this.sound.playRoundClear();
      this.showToast(`Quota Smashed! +$${this.run.lastRoundReward.totalPayout} Bullion`);
    } else if (outcome === 'victory') {
      this.sound.playVictory();
      this.openEndgameModal(true);
    } else if (outcome === 'gameover') {
      this.sound.playGameOver();
      this.openEndgameModal(false);
    }

    this.syncAllUI();
  }

  openEndgameModal(won) {
    this.el.endgameHeading.textContent = won ? '🏆 GRAND FOUNDRY VICTORY!' : '⚙ QUOTA SHORTFALL';
    this.el.endgameHeading.className = won ? 'hero-title text-brass' : 'hero-title text-coral';
    this.el.endgameSubtitle.textContent = won
      ? 'You conquered Sector 8-3 (The Grand Overseer)! Copy your Run Receipt or push your machine into Endless Overdrive.'
      : `Your shift ended in Sector ${this.run.sector}-${this.run.roundInSector} (${formatNumber(this.run.roundOutput)} / ${formatNumber(this.run.targetQuota)}).`;
    this.el.endgameReceipt.textContent = buildShareableReceipt(this.run);
    this.el.btnEndless.hidden = !won;
    this.el.modalEndgame.hidden = false;
  }

  showToast(message) {
    const div = document.createElement('div');
    div.className = 'toast';
    div.textContent = message;
    this.el.toastContainer.appendChild(div);
    setTimeout(() => {
      div.remove();
    }, 3400);
  }

  syncAllUI() {
    if (!this.run) return;
    const r = this.run;

    const modeLabel =
      r.mode === 'daily'
        ? `DAILY [${r.seedCode}]`
        : r.mode === 'sandbox'
          ? 'SANDBOX LAB'
          : `SEED ${r.seedCode}`;
    this.el.modeBadge.textContent = modeLabel;
    this.el.magCount.textContent = String(r.magazine.length);

    this.el.sector.textContent = `${r.sector}-${r.roundInSector}`;
    this.el.drops.textContent = String(r.dropsRemaining);
    this.el.cash.textContent = `$${r.cash}`;

    const roundType =
      r.roundInSector === 3
        ? 'BOSS TRIBULATION QUOTA'
        : r.roundInSector === 2
          ? 'REFINERY QUOTA'
          : 'STANDARD QUOTA';
    this.el.roundLabel.textContent = `SECTOR ${r.sector}-${r.roundInSector} • ${roundType}`;
    this.el.roundOutput.textContent = formatNumber(r.roundOutput);
    this.el.targetQuota.textContent = formatNumber(r.targetQuota);

    const pct = Math.min(100, (r.roundOutput / Math.max(1, r.targetQuota)) * 100);
    this.el.quotaBar.style.width = `${pct.toFixed(1)}%`;

    // Boss forecast / active plate
    const boss = getUpcomingBoss(r);
    if (boss) {
      const isBossNow = r.roundInSector === 3;
      this.el.bossPlate.classList.toggle('is-active', isBossNow);
      this.el.bossGlyph.textContent = boss.glyph;
      this.el.bossTitle.textContent = isBossNow
        ? `ACTIVE TRIBULATION: ${boss.name}`
        : `Round ${r.sector}-3 Boss Forecast: ${boss.name}`;
      this.el.bossDesc.textContent = boss.summary;
    }

    this.syncLiveOdometer();
    this.syncControlsState();
    this.syncInstallBanner();
    this.renderRelicsRack();
    this.renderOrbQueue();

    const isShop = r.phase === 'shop';
    this.el.panelWorkshop.hidden = !isShop;
    this.el.panelHopper.hidden = isShop;
    this.el.panelSandbox.hidden = r.mode !== 'sandbox';

    if (isShop) {
      this.renderWorkshopPanel();
    }
  }

  syncLiveOdometer() {
    if (!this.run) return;
    if (this.activeSim) {
      const snap = this.activeSim.getSnapshot();
      this.el.odoSparks.textContent = formatNumber(snap.sparks);
      this.el.odoHeat.textContent = `${snap.heat.toFixed(2)}×`;
      this.el.odoOutput.textContent = formatNumber(snap.projectedOutput);
      this.el.combo.textContent = `${snap.totalBounces}×`;
      this.el.gateBadge.textContent = `GATE ×${snap.gateMultiplier.toFixed(2)}`;
      this.el.pulseCount.textContent = String(snap.pulseCharges);
      this.el.btnPulse.disabled = snap.pulseCharges <= 0;
      const previewCash = Math.max(0, this.run.cash + snap.cashEarnedThisDrop);
      this.el.cash.textContent = `$${previewCash}`;
    } else if (this.run.lastDropSummary && this.run.dropsUsedThisRound > 0) {
      const s = this.run.lastDropSummary;
      this.el.odoSparks.textContent = formatNumber(s.sparks);
      this.el.odoHeat.textContent = `${s.finalHeat.toFixed(2)}×`;
      this.el.odoOutput.textContent = formatNumber(s.output);
      this.el.combo.textContent = `${s.totalBounces}×`;
      this.el.gateBadge.textContent = `LAST GATE ×${s.gateMultiplier.toFixed(2)}`;
    } else {
      const orb = ORB_TYPES[peekCurrentOrb(this.run)] || ORB_TYPES.steel;
      this.el.odoSparks.textContent = String(orb.baseSparks);
      this.el.odoHeat.textContent = `${orb.baseHeat.toFixed(2)}×`;
      this.el.odoOutput.textContent = String(Math.round(orb.baseSparks * orb.baseHeat));
      this.el.combo.textContent = '0×';
      this.el.gateBadge.textContent = 'READY';
    }
  }

  syncControlsState() {
    if (!this.run) return;
    const canFire = !this.activeSim && this.run.phase === 'playing' && this.run.dropsRemaining > 0;
    this.el.btnDrop.disabled = !canFire;

    const basePulses =
      this.run.roundInSector === 3 && this.run.sectorBossId === 'emp_interference'
        ? 0
        : 2 + (this.run.relics.includes('capacitor_bank') ? 1 : 0);

    if (!this.activeSim) {
      this.el.pulseCount.textContent = String(basePulses);
      this.el.btnPulse.disabled = true;
    }

    this.el.cycleCount.textContent = String(this.run.cyclesRemaining);
    this.el.btnCycle.disabled =
      Boolean(this.activeSim) || this.run.phase !== 'playing' || this.run.cyclesRemaining <= 0;
  }

  syncInstallBanner() {
    const pending = this.getPendingInstall();
    if (!pending) {
      this.el.installBanner.hidden = true;
      return;
    }
    const def = PEG_TYPES[pending.pegTypeId] || PEG_TYPES.iron_pin;
    this.el.installBanner.hidden = false;
    this.el.installTitle.textContent = `INSTALLING: ${def.glyph} ${def.name.toUpperCase()}`;
    this.el.installSub.textContent = `${def.summary} — Click any peg slot on the machine or click Smart-Place.`;
  }

  renderRelicsRack() {
    const slots = [];
    for (let i = 0; i < 5; i++) {
      const relicId = this.run.relics[i];
      if (!relicId) {
        slots.push(`<div class="relic-card empty"><span>Slot ${i + 1}</span></div>`);
        continue;
      }
      const def = RELIC_MAP[relicId];
      const refund = Math.max(2, Math.floor(def.cost / 2));
      slots.push(`
        <div class="relic-card" title="${def.name}: ${def.summary}">
          <span class="relic-icon">${def.glyph}</span>
          <span class="relic-name">${def.name}</span>
          <div class="relic-controls">
            ${i > 0 ? `<button type="button" class="mini-btn" data-relic-move="${i}:-1" title="Move Left">←</button>` : ''}
            ${i < this.run.relics.length - 1 ? `<button type="button" class="mini-btn" data-relic-move="${i}:1" title="Move Right">→</button>` : ''}
            <button type="button" class="mini-btn text-brass" data-relic-sell="${i}" title="Sell for $${refund}">$${refund}</button>
          </div>
        </div>
      `);
    }
    this.el.relicCount.textContent = String(this.run.relics.length);
    this.el.relicSlots.innerHTML = slots.join('');

    this.el.relicSlots.querySelectorAll('[data-relic-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.activeSim) return;
        const [idxStr, dirStr] = btn.dataset.relicMove.split(':');
        const idx = Number(idxStr);
        const dir = Number(dirStr);
        if (moveRelicSlot(this.run, idx, idx + dir)) {
          this.sound.playClick();
          this.persistActiveRun();
          this.syncAllUI();
        }
      });
    });

    this.el.relicSlots.querySelectorAll('[data-relic-sell]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.activeSim) return;
        const idx = Number(btn.dataset.relicSell);
        if (sellRelic(this.run, idx)) {
          this.sound.playCoin();
          this.persistActiveRun();
          this.syncAllUI();
        }
      });
    });
  }

  renderOrbQueue() {
    const queue = this.run.orbQueue.slice(0, 5);
    this.el.orbQueue.innerHTML = queue
      .map((orbId, idx) => {
        const def = ORB_TYPES[orbId] || ORB_TYPES.steel;
        return `
          <div class="orb-pill ${idx === 0 ? 'active-next' : ''}" title="${def.summary}">
            <span class="orb-dot" style="background:${def.color}"></span>
            <span>${idx === 0 ? 'NEXT: ' : ''}${def.name}</span>
          </div>
        `;
      })
      .join('');
  }

  renderWorkshopPanel() {
    const shop = this.run.shop;
    if (!shop) return;

    const rw = this.run.lastRoundReward;
    if (rw) {
      const parts = [
        `Base +$${rw.baseWage}`,
        `Unused Drops +$${rw.unusedBonus}`,
        `Interest +$${rw.interest}`
      ];
      if (rw.bossBonus > 0) parts.push(`Auditor Clear +$${rw.bossBonus}`);
      this.el.payoutBox.innerHTML = `
        <span><strong class="text-mint">✓ Sector ${rw.clearedSector}-${rw.clearedRound} Cleared!</strong> (${parts.join(' • ')})</span>
        <strong class="text-brass">Total Payout: +$${rw.totalPayout}</strong>
      `;
    }

    const rerollCost = this.run.mode === 'sandbox' ? 0 : shop.rerollCost;
    this.el.btnReroll.textContent = `↻ Reroll ($${rerollCost})`;
    this.el.btnReroll.disabled = this.run.cash < rerollCost;

    // Free blueprints
    this.el.blueprintStatus.textContent = shop.blueprintClaimed ? '✓ CLAIMED' : '1 FREE PICK';
    this.el.blueprintsGrid.innerHTML = shop.freeBlueprints
      .map((pegId, idx) => {
        const def = PEG_TYPES[pegId];
        const isSelected =
          shop.pendingPegInstall &&
          shop.pendingPegInstall.source === 'blueprint' &&
          shop.pendingPegInstall.offerIndex === idx;
        return `
          <div class="shop-item ${shop.blueprintClaimed ? 'sold' : ''} ${isSelected ? 'selected' : ''}">
            <div>
              <div class="item-top">
                <span class="item-name">${def.glyph} ${def.name}</span>
                <span class="rarity-tag rarity-${def.rarity}">${def.rarity}</span>
              </div>
              <div class="item-desc">${def.summary}</div>
            </div>
            <button
              type="button"
              class="btn btn-sm ${isSelected ? 'btn-coral' : 'btn-primary'}"
              data-bp-pick="${idx}"
              ${shop.blueprintClaimed ? 'disabled' : ''}
            >
              ${shop.blueprintClaimed ? 'Claimed' : isSelected ? 'Smart-Place Now ▶' : 'Install FREE'}
            </button>
          </div>
        `;
      })
      .join('');

    this.el.blueprintsGrid.querySelectorAll('[data-bp-pick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.bpPick);
        const pegId = shop.freeBlueprints[idx];
        const alreadySelected =
          shop.pendingPegInstall &&
          shop.pendingPegInstall.source === 'blueprint' &&
          shop.pendingPegInstall.offerIndex === idx;
        if (alreadySelected) {
          this.completePegInstall(this.findSmartPegSlot(pegId));
          return;
        }
        shop.pendingPegInstall = { source: 'blueprint', offerIndex: idx, pegTypeId: pegId };
        this.sound.playClick();
        this.syncInstallBanner();
        this.renderWorkshopPanel();
      });
    });

    // Paid Gadget Pegs
    this.el.pegsGrid.innerHTML = shop.pegOffers
      .map((offer, idx) => {
        const def = PEG_TYPES[offer.id];
        const cost = this.run.mode === 'sandbox' ? 0 : offer.cost;
        const isSelected =
          shop.pendingPegInstall &&
          shop.pendingPegInstall.source === 'shop' &&
          shop.pendingPegInstall.offerIndex === idx;
        const canAfford = this.run.cash >= cost;
        return `
          <div class="shop-item ${offer.sold ? 'sold' : ''} ${isSelected ? 'selected' : ''}">
            <div>
              <div class="item-top">
                <span class="item-name">${def.glyph} ${def.name}</span>
                <span class="rarity-tag rarity-${def.rarity}">${def.rarity}</span>
              </div>
              <div class="item-desc">${def.summary}</div>
            </div>
            <button
              type="button"
              class="btn btn-sm ${isSelected ? 'btn-coral' : ''}"
              data-shop-peg="${idx}"
              ${offer.sold || !canAfford ? 'disabled' : ''}
            >
              ${offer.sold ? 'Installed' : isSelected ? 'Smart-Place Now ▶' : `Buy & Install ($${cost})`}
            </button>
          </div>
        `;
      })
      .join('');

    this.el.pegsGrid.querySelectorAll('[data-shop-peg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.shopPeg);
        const offer = shop.pegOffers[idx];
        const alreadySelected =
          shop.pendingPegInstall &&
          shop.pendingPegInstall.source === 'shop' &&
          shop.pendingPegInstall.offerIndex === idx;
        if (alreadySelected) {
          this.completePegInstall(this.findSmartPegSlot(offer.id));
          return;
        }
        shop.pendingPegInstall = { source: 'shop', offerIndex: idx, pegTypeId: offer.id };
        this.sound.playClick();
        this.syncInstallBanner();
        this.renderWorkshopPanel();
      });
    });

    // Relics + Orb offer
    const cards = [];
    shop.relicOffers.forEach((offer, idx) => {
      const def = RELIC_MAP[offer.id];
      const cost = this.run.mode === 'sandbox' ? 0 : offer.cost;
      const canBuy = !offer.sold && this.run.cash >= cost && this.run.relics.length < 5;
      cards.push(`
        <div class="shop-item ${offer.sold ? 'sold' : ''}">
          <div>
            <div class="item-top">
              <span class="item-name">${def.glyph} ${def.name}</span>
              <span class="rarity-tag rarity-${def.rarity}">RELIC • ${def.rarity}</span>
            </div>
            <div class="item-desc">${def.summary}</div>
          </div>
          <button type="button" class="btn btn-sm btn-teal" data-shop-relic="${idx}" ${canBuy ? '' : 'disabled'}>
            ${offer.sold ? 'Equipped' : this.run.relics.length >= 5 ? 'Slots Full (5/5)' : `Equip Relic ($${cost})`}
          </button>
        </div>
      `);
    });

    if (shop.orbOffer) {
      const o = shop.orbOffer;
      const def = ORB_TYPES[o.id];
      const cost = this.run.mode === 'sandbox' ? 0 : o.cost;
      const canBuy = !o.sold && this.run.cash >= cost;
      cards.push(`
        <div class="shop-item ${o.sold ? 'sold' : ''}">
          <div>
            <div class="item-top">
              <span class="item-name">${def.glyph} ${def.name}</span>
              <span class="rarity-tag rarity-uncommon">HOPPER ORB</span>
            </div>
            <div class="item-desc">${def.summary}</div>
          </div>
          <button type="button" class="btn btn-sm" id="btn-buy-shop-orb" ${canBuy ? '' : 'disabled'}>
            ${o.sold ? 'Added to Hopper' : `Add Orb ($${cost})`}
          </button>
        </div>
      `);
    }

    this.el.relicsOrbsGrid.innerHTML = cards.join('');

    this.el.relicsOrbsGrid.querySelectorAll('[data-shop-relic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.shopRelic);
        const res = buyRelicFromShop(this.run, idx, this.profile);
        if (res.ok) {
          this.sound.playInstall();
          for (const achId of res.newlyUnlocked) {
            const ach = ACHIEVEMENTS.find((a) => a.id === achId);
            if (ach) this.showToast(`🏆 Milestone Unlocked: ${ach.name}`);
          }
          saveProfile(this.profile);
          this.persistActiveRun();
          this.syncAllUI();
        }
      });
    });

    const orbBtn = document.getElementById('btn-buy-shop-orb');
    if (orbBtn) {
      orbBtn.addEventListener('click', () => {
        if (buyOrbFromShop(this.run, this.profile)) {
          this.sound.playInstall();
          saveProfile(this.profile);
          this.persistActiveRun();
          this.syncAllUI();
        }
      });
    }
  }

  renderTitleScreen(allowClose = false) {
    this.el.btnCloseTitle.hidden = !allowClose;

    const saved = loadActiveRun();
    const hasProgress =
      saved &&
      saved.phase !== 'gameover' &&
      saved.phase !== 'victory' &&
      (saved.sector > 1 || saved.roundInSector > 1 || (saved.stats && saved.stats.totalDropsFired > 0));
    if (hasProgress) {
      const tbl = FOUNDRY_TABLES.find((t) => t.id === saved.tableId) || FOUNDRY_TABLES[0];
      this.el.resumeBanner.hidden = false;
      this.el.resumeDesc.textContent = `${tbl.name} • Sector ${saved.sector}-${saved.roundInSector} • $${saved.cash} Bullion`;
    } else {
      this.el.resumeBanner.hidden = true;
    }

    this.el.tablesGrid.innerHTML = FOUNDRY_TABLES.map((t) => `
      <button type="button" class="choice-tile ${this.selectedTableId === t.id ? 'active' : ''}" data-select-table="${t.id}">
        <div class="choice-title">${t.name}</div>
        <div class="choice-sub">${t.subtitle}</div>
        <div class="choice-desc">${t.description}</div>
      </button>
    `).join('');

    this.el.tablesGrid.querySelectorAll('[data-select-table]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.playClick();
        this.selectedTableId = btn.dataset.selectTable;
        this.renderTitleScreen(allowClose);
      });
    });

    this.el.stakesGrid.innerHTML = DIFFICULTY_STAKES.map((s) => `
      <button type="button" class="choice-tile ${this.selectedStakeId === s.id ? 'active' : ''}" data-select-stake="${s.id}">
        <div class="choice-title">${s.name}</div>
        <div class="choice-sub">$${s.startingCash} Start • ${s.quotaScale}× Quota</div>
        <div class="choice-desc">${s.summary}</div>
      </button>
    `).join('');

    this.el.stakesGrid.querySelectorAll('[data-select-stake]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.playClick();
        this.selectedStakeId = btn.dataset.selectStake;
        this.renderTitleScreen(allowClose);
      });
    });

    const todaySeed = getTodayDailySeed();
    const dailyBest = this.profile.dailyRecords?.[todaySeed] || 0;
    this.el.profileStatsBar.innerHTML = `
      <span>RUNS: ${this.profile.totalRuns} | WINS: ${this.profile.wins}</span>
      <span>BEST DROP: ${formatNumber(this.profile.bestSingleDrop)}</span>
      <span>TODAY (${todaySeed}): ${dailyBest > 0 ? formatNumber(dailyBest) : 'UNPLAYED'}</span>
    `;
  }

  renderMagazineModal() {
    if (!this.run) return;
    const canTrim = !this.activeSim && this.run.magazine.length > 3 && (this.run.cash >= 2 || this.run.mode === 'sandbox');
    const trimCost = this.run.mode === 'sandbox' ? 0 : 2;
    this.el.magazineGrid.innerHTML = this.run.magazine
      .map((orbId, idx) => {
        const def = ORB_TYPES[orbId] || ORB_TYPES.steel;
        return `
          <div class="shop-item">
            <div>
              <div class="item-top">
                <span class="item-name"><span class="orb-dot" style="background:${def.color}"></span> ${def.name}</span>
                <span class="rarity-tag">#${idx + 1}</span>
              </div>
              <div class="item-desc">${def.summary}</div>
            </div>
            <button type="button" class="btn btn-sm" data-trim-orb="${idx}" ${canTrim ? '' : 'disabled'}>
              ${this.run.magazine.length <= 3 ? 'Min 3 Orbs' : `Scrap Orb ($${trimCost})`}
            </button>
          </div>
        `;
      })
      .join('');

    this.el.magazineGrid.querySelectorAll('[data-trim-orb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.trimOrb);
        if (removeOrbFromMagazine(this.run, idx, 2)) {
          this.sound.playClick();
          this.persistActiveRun();
          this.renderMagazineModal();
          this.syncAllUI();
        }
      });
    });
  }

  renderCodexModal() {
    this.el.codexTabs.querySelectorAll('[data-codex-tab]').forEach((btn) => {
      btn.classList.toggle('btn-primary', btn.dataset.codexTab === this.activeCodexTab);
    });

    let html = '';
    if (this.activeCodexTab === 'pegs') {
      html = Object.values(PEG_TYPES)
        .map((p) => {
          const seen = this.profile.discoveredPegs.includes(p.id);
          return `
            <div class="shop-item">
              <div class="item-top">
                <span class="item-name" style="color:${p.accent}">${p.glyph} ${p.name}</span>
                <span class="rarity-tag rarity-${p.rarity}">${seen ? p.rarity : 'NEW'}</span>
              </div>
              <div class="item-desc">${p.summary}</div>
              <div style="font-size:0.7rem;color:var(--ink-muted)">${p.detail}</div>
            </div>
          `;
        })
        .join('');
    } else if (this.activeCodexTab === 'relics') {
      html = RELICS.map((r) => {
        const seen = this.profile.discoveredRelics.includes(r.id);
        return `
          <div class="shop-item">
            <div class="item-top">
              <span class="item-name">${r.glyph} ${r.name}</span>
              <span class="rarity-tag rarity-${r.rarity}">${seen ? 'DISCOVERED' : r.rarity}</span>
            </div>
            <div class="item-desc">${r.summary}</div>
            <div style="font-size:0.7rem;color:var(--ink-muted)">${r.detail}</div>
          </div>
        `;
      }).join('');
    } else if (this.activeCodexTab === 'orbs') {
      html = Object.values(ORB_TYPES)
        .map((o) => `
          <div class="shop-item">
            <div class="item-top">
              <span class="item-name"><span class="orb-dot" style="background:${o.color}"></span> ${o.name}</span>
              <span class="rarity-tag">$${o.cost}</span>
            </div>
            <div class="item-desc">${o.summary}</div>
          </div>
        `)
        .join('');
    } else if (this.activeCodexTab === 'bosses') {
      html = BOSS_TRIBULATIONS.map((b) => `
        <div class="shop-item">
          <div class="item-top">
            <span class="item-name" style="color:${b.color}">${b.glyph} ${b.name}</span>
            <span class="rarity-tag">Sector ${b.minSector}+</span>
          </div>
          <div class="item-desc">${b.summary}</div>
        </div>
      `).join('');
    } else if (this.activeCodexTab === 'achievements') {
      html = ACHIEVEMENTS.map((a) => {
        const unlocked = this.profile.achievements.includes(a.id);
        return `
          <div class="shop-item ${unlocked ? 'selected' : ''}">
            <div class="item-top">
              <span class="item-name">${unlocked ? '🏆' : '🔒'} ${a.name}</span>
              <span class="rarity-tag ${unlocked ? 'text-mint' : ''}">${unlocked ? 'UNLOCKED' : 'LOCKED'}</span>
            </div>
            <div class="item-desc">${a.desc}</div>
          </div>
        `;
      }).join('');
    }

    this.el.codexGrid.innerHTML = html;
  }
}
