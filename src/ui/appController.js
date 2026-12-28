/**
 * DROPWORKS Interactive Application & UI Controller
 * Coordinates input (mouse, touch, keyboard), 60fps animation loop, Workshop shop,
 * Active Loadout & Board Manager, direct peg relocation/swap/salvage, Relic quick-swap,
 * Bilingual EN/VI i18n, Player Guide, 5-step Tutorial Coach, audio, and local autosaving.
 */

import {
  PEG_TYPES,
  RELICS,
  RELIC_MAP,
  ORB_TYPES,
  BOSS_TRIBULATIONS,
  FOUNDRY_TABLES,
  DIFFICULTY_STAKES,
  ACHIEVEMENTS,
  FOUNDRY_EVENTS,
  buildTablePegLayout
} from '../core/catalog.js';
import {
  t,
  localizeRarity,
  localizePeg,
  localizeRelic,
  localizeOrb,
  localizeBoss,
  localizeTable,
  localizeStake,
  localizeAchievement,
  localizeEvent,
  GUIDE_SECTIONS,
  TUTORIAL_STEPS
} from '../core/i18n.js';
import {
  BOARD_WIDTH,
  BOARD_HEIGHT,
  WALL_LEFT,
  WALL_RIGHT,
  computePegAdjacencyLinks,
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
  replaceRelicFromShop,
  grantSandboxRelic,
  sellRelic,
  moveRelicSlot,
  getPegSalvageValue,
  canModifyBoardLayout,
  swapBoardPegs,
  salvageBoardPeg,
  computeCurrentInterest,
  buyOrbFromShop,
  addSandboxOrb,
  removeOrbFromMagazine,
  advanceToNextRound,
  resolveFoundryEvent,
  generateDailyRivalEntries,
  canUseRewardedPlacement,
  claimWorkshopSupplyReward,
  claimWorkshopFreeReroll,
  claimEmergencyBailout,
  buildShareableReceipt,
  formatNumber
} from '../core/runState.js';
import {
  FOUNDRY_THEMES,
  STORE_PRODUCTS,
  detectDistributionChannel,
  isAdFree,
  hasSupporterBadge,
  isThemeUnlocked,
  isProductOwned,
  verifyAndRedeemUnlockKey,
  verifyUnlockKeyWithBackend,
  notifyPortalLifecycle,
  requestRewardedPlacement,
  purchaseStoreProduct,
  exportSaveBundle,
  importSaveBundle,
  exportRunProof,
  importRunProof,
  getCloudApiBase,
  syncCloudSave,
  syncCloudLeaderboard
} from '../core/monetization.js';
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
    this.activeLoadoutTab = 'pegs';
    this.loadoutSortByRarity = false;
    this.activeStoreTab = 'themes';
    this.activeLeaderboardTab = 'daily';
    this.cloudLeaderboardCache = [];
    this.lastComboMilestoneTier = 0;
    this.storeOpenerEl = null;
    this.adBreakCancel = null;
    this.touchAimState = null;

    this.tutorialActive = false;
    this.tutorialStepIndex = 0;

    this.relocatingPegIndex = -1;
    this.pendingRelicSwapOfferIndex = -1;
    this.inspectedRelicSlot = -1;
    this.skipBlueprintConfirm = false;

    this.run = null;
    this.activeSim = null;

    this.launchX = 300;
    this.aimX = 300;
    this.aimY = 320;
    this.keysDown = new Set();
    this.lastFrameTs = performance.now();

    this.bindElements();
    this.bindEvents();
    this.applyFontScale();
    this.applyActiveTheme();
    this.applyStaticTranslations();
    this.populateSandboxSelectors();
    this.syncSettingsControls();
    this.renderGuideModal();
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

  getLang() {
    return this.profile?.settings?.lang === 'vi' ? 'vi' : 'en';
  }

  tr(key, params = {}) {
    return t(this.getLang(), key, params);
  }

  applyFontScale() {
    const scale = Number(this.profile?.settings?.fontScale) || 1.0;
    const clamped = clamp(scale, 0.92, 1.25);
    if (typeof document !== 'undefined') {
      document.documentElement.style.fontSize = `${(16.5 * clamped).toFixed(2)}px`;
    }
  }

  rarityRank(rarity) {
    return { starter: 0, common: 1, uncommon: 2, rare: 3, legendary: 4 }[rarity] ?? 1;
  }

  rarityBadgeHtml(rarity, extraClass = '') {
    const tier = rarity || 'common';
    const cls = extraClass ? ` ${extraClass}` : '';
    return `<span class="rarity-tag${cls} rarity-${tier}">${localizeRarity(this.getLang(), tier)}</span>`;
  }

  getChannel() {
    return detectDistributionChannel(this.profile);
  }

  applyActiveTheme() {
    if (!this.profile.monetization) return;
    const desired = this.profile.monetization.activeTheme || 'classic_iron';
    const actual = isThemeUnlocked(this.profile, desired) ? desired : 'classic_iron';
    this.profile.monetization.activeTheme = actual;
    this.renderer.setTheme(actual);
  }

  triggerHaptic(ms = 14) {
    if (
      this.profile?.settings?.haptics !== false &&
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      try {
        navigator.vibrate(ms);
      } catch {
        /* ignore unsupported haptic errors */
      }
    }
  }

  setLanguage(lang) {
    const normalized = lang === 'vi' ? 'vi' : 'en';
    this.profile.settings.lang = normalized;
    saveProfile(this.profile);
    this.applyStaticTranslations();
    this.populateSandboxSelectors();
    this.syncSettingsControls();
    this.renderGuideModal();
    this.renderTitleScreen(!this.el.btnCloseTitle.hidden);
    if (!this.el.modalMagazine.hidden) this.renderMagazineModal();
    if (!this.el.modalCodex.hidden) this.renderCodexModal();
    if (!this.el.modalLoadout.hidden) this.renderLoadoutModal();
    if (!this.el.modalStore.hidden) this.renderStoreModal();
    if (!this.el.modalLeaderboard.hidden) this.renderLeaderboardModal();
    if (!this.el.modalEndgame.hidden && this.run) {
      this.openEndgameModal(this.run.phase === 'victory');
    }
    this.syncAllUI();
    this.syncTutorialCoachUI();
  }

  applyStaticTranslations() {
    const lang = this.getLang();
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      el.textContent = this.tr(el.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-html]').forEach((el) => {
      el.innerHTML = this.tr(el.dataset.i18nHtml);
    });

    if (this.el.seedInput) {
      this.el.seedInput.placeholder = this.tr('seedPlaceholder');
    }
    if (this.el.btnLangToggle) {
      this.el.btnLangToggle.textContent = this.tr('navLangBtn');
    }
    if (this.el.btnSpeed) {
      this.el.btnSpeed.title = this.tr('speedTooltip');
    }

    document.querySelectorAll('[data-set-lang]').forEach((btn) => {
      btn.classList.toggle('btn-primary', btn.dataset.setLang === lang);
    });
  }

  bindElements() {
    const $ = (id) => document.getElementById(id);
    this.el = {
      modeBadge: $('hud-mode-badge'),
      magCount: $('hud-mag-count'),
      btnLangToggle: $('btn-lang-toggle'),
      muteToggle: $('btn-mute-toggle'),
      installBanner: $('install-banner'),
      installTitle: $('install-banner-title'),
      installSub: $('install-banner-sub'),
      btnSmartInstall: $('btn-smart-install'),
      btnInstallOpenLoadout: $('btn-install-open-loadout'),
      btnSalvageSelected: $('btn-salvage-selected'),
      btnCancelInstall: $('btn-cancel-install'),
      inspectorText: $('inspector-text'),
      inspectorCoords: $('inspector-coords'),
      btnDrop: $('btn-drop-orb'),
      btnPulse: $('btn-mag-pulse'),
      pulseCount: $('hud-pulse-count'),
      btnCycle: $('btn-cycle-orb'),
      cycleCount: $('hud-cycle-count'),
      btnSpeed: $('btn-speed-toggle'),
      tutorialCoach: $('tutorial-coach'),
      tutorialBadge: $('tutorial-step-badge'),
      tutorialTitle: $('tutorial-step-title'),
      tutorialBody: $('tutorial-step-body'),
      btnTutorialPrev: $('btn-tutorial-prev'),
      btnTutorialNext: $('btn-tutorial-next'),
      btnTutorialSkip: $('btn-tutorial-skip'),
      sector: $('hud-sector'),
      drops: $('hud-drops'),
      cash: $('hud-cash'),
      interestSub: $('hud-interest-sub'),
      combo: $('hud-combo'),
      roundLabel: $('hud-round-label'),
      quotaNeed: $('hud-quota-need'),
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
      relicDetailBar: $('relic-detail-bar'),
      panelHopper: $('panel-hopper'),
      orbQueue: $('orb-queue-container'),
      panelWorkshop: $('panel-workshop'),
      payoutBox: $('workshop-payout-box'),
      swapBox: $('workshop-swap-box'),
      swapTitle: $('workshop-swap-title'),
      swapGrid: $('workshop-swap-grid'),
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
      modalLoadout: $('modal-loadout'),
      loadoutTabs: $('loadout-tabs'),
      loadoutSummary: $('loadout-summary-bar'),
      loadoutGrid: $('loadout-content-grid'),
      modalGuide: $('modal-guide'),
      guideGrid: $('guide-sections-grid'),
      modalMagazine: $('modal-magazine'),
      magazineGrid: $('magazine-cards-grid'),
      modalCodex: $('modal-codex'),
      codexTabs: $('codex-tabs'),
      codexGrid: $('codex-content-grid'),
      modalSettings: $('modal-settings'),
      settingLang: $('setting-lang'),
      settingFontScale: $('setting-font-scale'),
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
      btnOpenStore: $('btn-open-store'),
      btnTitleStore: $('btn-title-store'),
      rewardBar: $('workshop-reward-bar'),
      rewardLabel: $('workshop-reward-label'),
      btnAdSupply: $('btn-ad-supply'),
      btnAdReroll: $('btn-ad-reroll'),
      settingTouchFire: $('setting-touch-fire'),
      settingHaptics: $('setting-haptics'),
      btnEndgameBailout: $('btn-endgame-bailout'),
      modalStore: $('modal-store'),
      storeChannelBadge: $('store-channel-badge'),
      btnCloseStore: $('btn-close-store'),
      storeTabs: $('store-tabs'),
      storeContent: $('store-content-area'),
      modalAdBreak: $('modal-ad-break'),
      adBreakDesc: $('ad-break-desc'),
      adBreakBar: $('ad-break-bar'),
      adBreakTimer: $('ad-break-timer'),
      btnCancelAdBreak: $('btn-cancel-ad-break'),
      btnOpenLeaderboard: $('btn-open-leaderboard'),
      btnEndgameLeaderboard: $('btn-endgame-leaderboard'),
      workshopEventBox: $('workshop-event-box'),
      modalLeaderboard: $('modal-leaderboard'),
      btnCloseLeaderboard: $('btn-close-leaderboard'),
      leaderboardTabs: $('leaderboard-tabs'),
      inputLbCallsign: $('input-lb-callsign'),
      btnSaveCallsign: $('btn-save-callsign'),
      leaderboardTableWrap: $('leaderboard-table-wrap'),
      btnCopyRunProof: $('btn-copy-run-proof'),
      inputRunProof: $('input-run-proof'),
      btnImportRunProof: $('btn-import-run-proof'),
      toastContainer: $('toast-container')
    };
  }

  bindEvents() {
    window.addEventListener('resize', () => this.renderer.resize());

    // Canvas pointer aiming, hovering, firing, Workshop peg installation, and direct relocation/swapping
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

      // 1. Check pending peg installation from Workshop or Sandbox brush
      const pending = this.getPendingInstall();
      if (pending) {
        const idx = this.findNearestPegIndex(pt.x, pt.y, 34);
        if (idx >= 0) {
          this.completePegInstall(idx);
        }
        return;
      }

      // 2. Check active board relocation / swap
      if (this.relocatingPegIndex >= 0) {
        const idx = this.findNearestPegIndex(pt.x, pt.y, 34);
        if (idx >= 0 && idx !== this.relocatingPegIndex) {
          this.completePegSwap(this.relocatingPegIndex, idx);
        } else if (idx === this.relocatingPegIndex) {
          this.cancelPendingInstall();
        }
        return;
      }

      // 3. Direct click-to-relocate Gadget Peg when board layout is editable
      if (this.run && !this.activeSim && canModifyBoardLayout(this.run)) {
        const idx = this.findNearestPegIndex(pt.x, pt.y, 26);
        if (idx >= 0 && this.run.pegs[idx].type !== 'iron_pin' && this.run.phase === 'shop') {
          this.startRelocatingPeg(idx);
          return;
        }
        // Before drop 1 of a round, clicking a peg while holding Shift selects it for swapping
        if (idx >= 0 && this.run.pegs[idx].type !== 'iron_pin' && e.shiftKey) {
          this.startRelocatingPeg(idx);
          return;
        }
      }

      // 4. Otherwise fire orb if in playing phase (touch supports drag-to-aim), or fire MAG-PULSE if mid-drop on touch
      if (this.activeSim) {
        if (e.pointerType === 'touch') {
          this.triggerHaptic(18);
          this.handleMagPulse(pt.x, pt.y);
        }
      } else if (this.run && this.run.phase === 'playing') {
        if (e.pointerType === 'touch') {
          this.touchAimState = { pointerId: e.pointerId, startX: pt.x, startY: pt.y };
          try {
            this.canvas.setPointerCapture(e.pointerId);
          } catch {
            /* ignore */
          }
        } else {
          this.handleFireDrop();
        }
      }
    });

    this.canvas.addEventListener('pointerup', (e) => {
      if (!this.touchAimState || e.pointerId !== this.touchAimState.pointerId) return;
      const pt = toBoardCoords(e.clientX, e.clientY);
      const dragDist = Math.hypot(pt.x - this.touchAimState.startX, pt.y - this.touchAimState.startY);
      this.touchAimState = null;
      this.updatePointerHover(pt.x, pt.y);
      if (
        !this.activeSim &&
        this.run &&
        this.run.phase === 'playing' &&
        (this.profile.settings.touchFireMode === 'release' || (pt.y <= 92 && dragDist < 14))
      ) {
        this.handleFireDrop();
      }
    });

    this.canvas.addEventListener('pointercancel', (e) => {
      if (this.touchAimState && e.pointerId === this.touchAimState.pointerId) {
        this.touchAimState = null;
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Keyboard controls & QoL shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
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
      } else if (e.code === 'KeyM') {
        if (this.el.modalTitle.hidden) {
          this.sound.playClick();
          if (!this.el.modalLoadout.hidden) {
            this.el.modalLoadout.hidden = true;
          } else {
            this.openLoadoutModal('pegs');
          }
        }
      } else if (e.code === 'KeyG') {
        if (this.el.modalTitle.hidden) {
          this.sound.playClick();
          if (!this.el.modalGuide.hidden) {
            this.el.modalGuide.hidden = true;
          } else {
            this.renderGuideModal();
            this.el.modalGuide.hidden = false;
          }
        }
      } else if (
        this.run &&
        this.run.phase === 'shop' &&
        this.run.shop &&
        !this.run.shop.blueprintClaimed &&
        !this.isAnyModalOpen() &&
        (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3')
      ) {
        const bpIdx = Number(e.code.replace('Digit', '')) - 1;
        const pegId = this.run.shop.freeBlueprints[bpIdx];
        if (pegId) {
          this.relocatingPegIndex = -1;
          this.run.shop.pendingPegInstall = { source: 'blueprint', offerIndex: bpIdx, pegTypeId: pegId };
          this.sound.playClick();
          this.syncInstallBanner();
          this.renderWorkshopPanel();
        }
      } else if (e.code === 'Escape') {
        if (!this.el.modalAdBreak.hidden && this.adBreakCancel) {
          this.adBreakCancel();
          return;
        }
        this.cancelPendingInstall();
        this.pendingRelicSwapOfferIndex = -1;
        this.el.modalLoadout.hidden = true;
        this.el.modalGuide.hidden = true;
        this.el.modalMagazine.hidden = true;
        this.el.modalCodex.hidden = true;
        this.el.modalSettings.hidden = true;
        this.el.modalLeaderboard.hidden = true;
        if (!this.el.modalStore.hidden) this.closeStoreModal();
        if (this.run && this.run.phase === 'shop') this.renderWorkshopPanel();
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

    // Install & relocate banner actions
    if (this.el.btnInstallOpenLoadout) {
      this.el.btnInstallOpenLoadout.addEventListener('click', () => {
        this.sound.playClick();
        this.openLoadoutModal('pegs');
      });
    }
    this.el.btnSmartInstall.addEventListener('click', () => {
      const pending = this.getPendingInstall();
      if (!pending) return;
      const bestSlot = this.findSmartPegSlot(pending.pegTypeId);
      this.completePegInstall(bestSlot);
    });
    this.el.btnSalvageSelected.addEventListener('click', () => {
      if (this.relocatingPegIndex < 0) return;
      this.handleSalvagePeg(this.relocatingPegIndex);
    });
    this.el.btnCancelInstall.addEventListener('click', () => this.cancelPendingInstall());

    // Language switchers (Top bar, Title screen, Settings modal)
    this.el.btnLangToggle.addEventListener('click', () => {
      this.sound.playClick();
      this.setLanguage(this.getLang() === 'vi' ? 'en' : 'vi');
    });
    document.querySelectorAll('[data-set-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.playClick();
        this.setLanguage(btn.dataset.setLang);
      });
    });
    this.el.settingLang.addEventListener('change', (e) => {
      this.sound.playClick();
      this.setLanguage(e.target.value);
    });
    this.el.settingFontScale.addEventListener('change', (e) => {
      this.profile.settings.fontScale = Number(e.target.value) || 1.0;
      this.applyFontScale();
      saveProfile(this.profile);
      this.sound.playClick();
    });

    // Tutorial Coach buttons
    this.el.btnTutorialPrev.addEventListener('click', () => {
      this.sound.playClick();
      this.setTutorialStep(Math.max(0, this.tutorialStepIndex - 1));
    });
    this.el.btnTutorialNext.addEventListener('click', () => {
      this.sound.playClick();
      const total = this.getTutorialSteps().length;
      if (this.tutorialStepIndex >= total - 1) {
        this.finishTutorial(true);
      } else {
        this.setTutorialStep(this.tutorialStepIndex + 1);
      }
    });
    this.el.btnTutorialSkip.addEventListener('click', () => {
      this.sound.playClick();
      this.finishTutorial(false);
    });

    // Loadout Manager buttons & tabs
    document.getElementById('btn-open-loadout').addEventListener('click', () => {
      this.sound.playClick();
      this.openLoadoutModal('pegs');
    });
    document.getElementById('btn-relics-manage').addEventListener('click', () => {
      this.sound.playClick();
      this.openLoadoutModal('relics');
    });
    document.getElementById('btn-workshop-manage').addEventListener('click', () => {
      this.sound.playClick();
      this.openLoadoutModal('pegs');
    });
    document.getElementById('btn-close-loadout').addEventListener('click', () => {
      this.el.modalLoadout.hidden = true;
    });
    this.el.loadoutTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-loadout-tab]');
      if (!btn) return;
      this.sound.playClick();
      this.activeLoadoutTab = btn.dataset.loadoutTab;
      this.renderLoadoutModal();
    });

    // Relic Quick-Swap cancel button
    document.getElementById('btn-cancel-relic-swap').addEventListener('click', () => {
      this.pendingRelicSwapOfferIndex = -1;
      this.sound.playClick();
      this.renderWorkshopPanel();
    });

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

    const openGuide = () => {
      this.sound.playClick();
      this.renderGuideModal();
      this.el.modalGuide.hidden = false;
    };
    document.getElementById('btn-open-guide').addEventListener('click', openGuide);
    document.getElementById('btn-title-guide').addEventListener('click', openGuide);
    document.getElementById('btn-close-guide').addEventListener('click', () => {
      this.el.modalGuide.hidden = true;
    });
    document.getElementById('btn-guide-start-tutorial').addEventListener('click', () => {
      this.el.modalGuide.hidden = true;
      this.startTutorialRun();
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
    document.getElementById('btn-replay-tutorial').addEventListener('click', () => {
      this.el.modalSettings.hidden = true;
      this.startTutorialRun();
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
    if (this.el.settingTouchFire) {
      this.el.settingTouchFire.addEventListener('change', (e) => {
        this.profile.settings.touchFireMode = e.target.value === 'release' ? 'release' : 'button';
        saveProfile(this.profile);
      });
    }
    if (this.el.settingHaptics) {
      this.el.settingHaptics.addEventListener('change', (e) => {
        this.profile.settings.haptics = e.target.checked;
        saveProfile(this.profile);
      });
    }

    // Leaderboard controls & backdrop light-dismiss (modern-web-guidance)
    if (this.el.btnOpenLeaderboard) {
      this.el.btnOpenLeaderboard.addEventListener('click', () => {
        const defaultTab = this.run && this.run.mode === 'daily' ? 'daily' : 'alltime';
        this.openLeaderboardModal(defaultTab);
      });
    }
    if (this.el.btnEndgameLeaderboard) {
      this.el.btnEndgameLeaderboard.addEventListener('click', () => {
        this.el.modalEndgame.hidden = true;
        const defaultTab = this.run && this.run.mode === 'daily' ? 'daily' : 'alltime';
        this.openLeaderboardModal(defaultTab);
      });
    }
    if (this.el.btnCloseLeaderboard) {
      this.el.btnCloseLeaderboard.addEventListener('click', () => {
        this.el.modalLeaderboard.hidden = true;
      });
    }
    if (this.el.leaderboardTabs) {
      this.el.leaderboardTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-lb-tab]');
        if (!btn) return;
        this.sound.playClick();
        this.activeLeaderboardTab = btn.dataset.lbTab === 'alltime' ? 'alltime' : 'daily';
        this.renderLeaderboardModal();
      });
    }
    if (this.el.btnSaveCallsign) {
      this.el.btnSaveCallsign.addEventListener('click', () => {
        const cleaned = String(this.el.inputLbCallsign.value || '')
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9 _-]/g, '')
          .slice(0, 14) || 'FOREMAN';
        this.profile.callsign = cleaned;
        this.el.inputLbCallsign.value = cleaned;
        saveProfile(this.profile);
        this.sound.playClick();
        this.showToast(this.tr('toastCallsignSaved', { name: cleaned }));
        this.renderLeaderboardModal();
      });
    }
    if (this.el.btnCopyRunProof) {
      this.el.btnCopyRunProof.addEventListener('click', () => {
        const todaySeed = getTodayDailySeed();
        const runs = Array.isArray(this.profile.leaderboardRuns) ? this.profile.leaderboardRuns : [];
        const ownRuns = runs.filter((r) => !r.isImported);
        const candidates = this.activeLeaderboardTab === 'daily'
          ? ownRuns.filter((r) => r.mode === 'daily' && r.seed === todaySeed)
          : ownRuns;
        const best = candidates[0] || ownRuns[0] || (this.run
          ? {
              mode: this.run.mode,
              seed: this.run.seedCode,
              tableId: this.run.tableId,
              stakeId: this.run.stakeId,
              won: this.run.phase === 'victory',
              sector: this.run.sector,
              round: this.run.roundInSector,
              totalOutput: (this.run.stats && this.run.stats.totalOutput) || 0,
              bestDrop: (this.run.stats && this.run.stats.bestSingleDrop) || 0,
              highestCombo: (this.run.stats && this.run.stats.highestCombo) || 0,
              relics: this.run.relics || []
            }
          : null);
        if (!best) {
          this.showToast(this.tr('lbEmpty'));
          return;
        }
        const proof = exportRunProof(best, this.profile.callsign);
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          navigator.clipboard.writeText(proof).catch(() => {});
        }
        if (this.el.inputRunProof) this.el.inputRunProof.value = proof;
        this.sound.playClick();
        this.showToast(this.tr('toastProofCopied'));
      });
    }
    if (this.el.btnImportRunProof) {
      this.el.btnImportRunProof.addEventListener('click', () => {
        const res = importRunProof(this.el.inputRunProof.value);
        if (!res.ok) {
          this.showToast(this.tr('toastProofInvalid', { reason: res.reason }));
          return;
        }
        if (!Array.isArray(this.profile.leaderboardRuns)) this.profile.leaderboardRuns = [];
        const e = { ...res.entry, isImported: true };
        const dup = this.profile.leaderboardRuns.some(
          (x) => x.callsign === e.callsign && x.seed === e.seed && x.totalOutput === e.totalOutput && x.date === e.date
        );
        if (!dup) {
          this.profile.leaderboardRuns.push(e);
          this.profile.leaderboardRuns.sort((a, b) => (b.totalOutput || 0) - (a.totalOutput || 0));
          this.profile.leaderboardRuns = this.profile.leaderboardRuns.slice(0, 25);
          saveProfile(this.profile);
        }
        this.el.inputRunProof.value = '';
        this.sound.playRoundClear();
        this.showToast(this.tr('toastProofImported'));
        this.renderLeaderboardModal();
      });
    }

    [
      this.el.modalGuide,
      this.el.modalMagazine,
      this.el.modalCodex,
      this.el.modalSettings,
      this.el.modalLoadout,
      this.el.modalLeaderboard,
      this.el.modalStore
    ].forEach((backdrop) => {
      if (!backdrop) return;
      backdrop.addEventListener('click', (e) => {
        if (e.target !== backdrop) return;
        if (backdrop === this.el.modalStore) this.closeStoreModal();
        else backdrop.hidden = true;
      });
    });

    // Store, rewarded placements & ad-break controls
    this.el.btnOpenStore.addEventListener('click', () => this.openStoreModal('themes', this.el.btnOpenStore));
    this.el.btnTitleStore.addEventListener('click', () => this.openStoreModal('themes', this.el.btnTitleStore));
    this.el.btnCloseStore.addEventListener('click', () => this.closeStoreModal());
    this.el.storeTabs.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-store-tab]');
      if (!btn) return;
      this.sound.playClick();
      this.activeStoreTab = btn.dataset.storeTab;
      this.renderStoreModal();
    });
    this.el.btnAdSupply.addEventListener('click', () => this.handleRewardedAction('workshop_supply'));
    this.el.btnAdReroll.addEventListener('click', () => this.handleRewardedAction('workshop_reroll'));
    this.el.btnEndgameBailout.addEventListener('click', () => this.handleRewardedAction('emergency_bailout'));
    this.el.btnCancelAdBreak.addEventListener('click', () => {
      if (this.adBreakCancel) this.adBreakCancel();
    });

    // Title modal run starters
    document.getElementById('btn-start-standard').addEventListener('click', () => {
      this.startRun('standard', false);
    });
    document.getElementById('btn-start-tutorial').addEventListener('click', () => {
      this.startTutorialRun();
    });
    document.getElementById('btn-start-daily').addEventListener('click', () => {
      this.startRun('daily', false);
    });
    document.getElementById('btn-start-sandbox').addEventListener('click', () => {
      this.startRun('sandbox', false);
    });
    this.el.btnResumeSaved.addEventListener('click', () => {
      const saved = loadActiveRun();
      if (saved) {
        this.sound.playClick();
        this.activeSim = null;
        this.run = saved;
        this.relocatingPegIndex = -1;
        this.pendingRelicSwapOfferIndex = -1;
        this.skipBlueprintConfirm = false;
        this.el.modalTitle.hidden = true;
        this.syncAllUI();
      }
    });

    // Workshop buttons
    this.el.btnReroll.addEventListener('click', () => {
      if (rerollWorkshopShop(this.run)) {
        this.pendingRelicSwapOfferIndex = -1;
        this.skipBlueprintConfirm = false;
        this.sound.playClick();
        this.persistActiveRun();
        this.syncAllUI();
      }
    });
    this.el.btnNextRound.addEventListener('click', () => {
      // Unclaimed Free Blueprint guard so players never accidentally lose a free upgrade
      if (
        this.run &&
        this.run.phase === 'shop' &&
        this.run.shop &&
        !this.run.shop.blueprintClaimed &&
        !this.skipBlueprintConfirm
      ) {
        this.skipBlueprintConfirm = true;
        this.sound.playClick();
        this.showToast(this.tr('toastBlueprintReminder'));
        const bpSection = document.getElementById('workshop-blueprint-section');
        if (bpSection) {
          bpSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          bpSection.classList.add('tutorial-highlight');
          setTimeout(() => bpSection.classList.remove('tutorial-highlight'), 1800);
        }
        return;
      }

      this.cancelPendingInstall();
      this.pendingRelicSwapOfferIndex = -1;
      this.skipBlueprintConfirm = false;
      if (this.tutorialActive && this.tutorialStepIndex === 4) {
        this.finishTutorial(true);
      }
      if (advanceToNextRound(this.run)) {
        this.sound.playInstall();
        this.persistActiveRun();
        this.syncAllUI();
      }
    });

    // Sandbox controls
    document.getElementById('btn-sandbox-arm-peg').addEventListener('click', () => {
      if (!this.run || this.run.mode !== 'sandbox') return;
      this.relocatingPegIndex = -1;
      this.sandboxPendingPegId = this.el.sandboxPegSelect.value;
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
        this.showToast(this.tr('toastSandboxRelicFull'));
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
      this.relocatingPegIndex = -1;
      this.sound.playClick();
      this.syncAllUI();
    });

    // Endgame buttons
    document.getElementById('btn-copy-receipt').addEventListener('click', () => {
      const text = this.el.endgameReceipt.textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          this.showToast(this.tr('toastReceiptCopied'));
        }).catch(() => {
          this.showToast(this.tr('toastReceiptFallback'));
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

  openLoadoutModal(tab = 'pegs') {
    this.activeLoadoutTab = tab;
    this.renderLoadoutModal();
    this.el.modalLoadout.hidden = false;
  }

  startRelocatingPeg(pegSlotIndex) {
    if (!this.run || !canModifyBoardLayout(this.run)) return;
    if (pegSlotIndex < 0 || pegSlotIndex >= this.run.pegs.length) return;
    if (this.run.shop) this.run.shop.pendingPegInstall = null;
    this.sandboxPendingPegId = null;
    this.relocatingPegIndex = pegSlotIndex;
    this.sound.playClick();
    this.syncInstallBanner();
  }

  completePegSwap(idxA, idxB) {
    if (!this.run) return;
    if (swapBoardPegs(this.run, idxA, idxB)) {
      const pA = this.run.pegs[idxA];
      const pB = this.run.pegs[idxB];
      this.sound.playInstall();
      this.renderer.spawnParticles(pA.x, pA.y, '#62e8cd', 10, 140, this.profile.settings);
      this.renderer.spawnParticles(pB.x, pB.y, '#62e8cd', 10, 140, this.profile.settings);
      this.renderer.spawnPopup(pB.x, pB.y - 12, this.tr('popupSwapped'), 'sparks');
      this.showToast(this.tr('toastPegSwapped', { a: idxA + 1, b: idxB + 1 }));
      this.relocatingPegIndex = -1;
      this.persistActiveRun();
      this.syncAllUI();
      if (!this.el.modalLoadout.hidden) this.renderLoadoutModal();
    }
  }

  handleSalvagePeg(pegSlotIndex) {
    if (!this.run || this.activeSim) return;
    const oldType = this.run.pegs[pegSlotIndex]?.type;
    const res = salvageBoardPeg(this.run, pegSlotIndex);
    if (res.ok) {
      const def = localizePeg(this.getLang(), PEG_TYPES[oldType] || PEG_TYPES.iron_pin);
      const p = this.run.pegs[pegSlotIndex];
      this.sound.playCoin();
      this.renderer.spawnParticles(p.x, p.y, '#fbd274', 12, 145, this.profile.settings);
      this.showToast(this.tr('toastPegSalvaged', { name: def.name, refund: res.refund }));
      if (this.relocatingPegIndex === pegSlotIndex) {
        this.relocatingPegIndex = -1;
      }
      this.persistActiveRun();
      this.syncAllUI();
      if (!this.el.modalLoadout.hidden) this.renderLoadoutModal();
    }
  }

  getTutorialSteps() {
    return TUTORIAL_STEPS[this.getLang()] || TUTORIAL_STEPS.en;
  }

  clearTutorialHighlights() {
    document.querySelectorAll('.tutorial-highlight').forEach((node) => {
      node.classList.remove('tutorial-highlight');
    });
  }

  startTutorialRun() {
    this.selectedTableId = 'standard_mill';
    this.selectedStakeId = 'apprentice';
    this.startRun('standard', true);
  }

  setTutorialStep(idx) {
    const steps = this.getTutorialSteps();
    this.tutorialStepIndex = clamp(idx, 0, steps.length - 1);
    this.syncTutorialCoachUI();
  }

  advanceTutorialOnEvent(eventName) {
    if (!this.tutorialActive) return;
    if (eventName === 'drop_started' && this.tutorialStepIndex === 0) {
      this.setTutorialStep(1);
    } else if (eventName === 'mag_pulse' && this.tutorialStepIndex === 1) {
      this.setTutorialStep(2);
    } else if (eventName === 'drop_finished' && this.tutorialStepIndex === 1) {
      this.setTutorialStep(2);
    } else if (eventName === 'round_cleared') {
      this.setTutorialStep(4);
    } else if (eventName === 'peg_installed' && this.tutorialStepIndex === 4) {
      this.finishTutorial(true);
    }
  }

  finishTutorial(showDoneToast = false) {
    this.tutorialActive = false;
    this.tutorialStepIndex = 0;
    this.profile.tutorialCompleted = true;
    saveProfile(this.profile);
    this.clearTutorialHighlights();
    if (this.el.tutorialCoach) {
      this.el.tutorialCoach.hidden = true;
    }
    if (showDoneToast) {
      this.showToast(this.tr('toastTutorialComplete'));
    }
  }

  syncTutorialCoachUI() {
    this.clearTutorialHighlights();
    if (!this.tutorialActive || !this.el.tutorialCoach) {
      if (this.el.tutorialCoach) this.el.tutorialCoach.hidden = true;
      return;
    }

    const steps = this.getTutorialSteps();
    const step = steps[this.tutorialStepIndex];
    if (!step) return;

    this.el.tutorialCoach.hidden = false;
    this.el.tutorialBadge.textContent = this.tr('tutorialBadge', {
      step: this.tutorialStepIndex + 1,
      total: steps.length
    });
    this.el.tutorialTitle.textContent = step.title;
    this.el.tutorialBody.innerHTML = step.body;
    this.el.btnTutorialPrev.disabled = this.tutorialStepIndex === 0;
    this.el.btnTutorialNext.textContent =
      this.tutorialStepIndex >= steps.length - 1
        ? this.tr('btnTutorialFinish')
        : this.tr('btnTutorialNext');

    if (step.targetSelector) {
      const target = document.querySelector(step.targetSelector);
      if (target && !target.hidden) target.classList.add('tutorial-highlight');
    }
    if (step.extraSelector) {
      const extra = document.querySelector(step.extraSelector);
      if (extra && !extra.hidden) extra.classList.add('tutorial-highlight');
    }
  }

  isAnyModalOpen() {
    return (
      !this.el.modalTitle.hidden ||
      !this.el.modalLoadout.hidden ||
      !this.el.modalGuide.hidden ||
      !this.el.modalMagazine.hidden ||
      !this.el.modalCodex.hidden ||
      !this.el.modalSettings.hidden ||
      !this.el.modalEndgame.hidden ||
      !this.el.modalStore.hidden ||
      !this.el.modalLeaderboard.hidden ||
      !this.el.modalAdBreak.hidden
    );
  }

  populateSandboxSelectors() {
    const lang = this.getLang();
    const prevPeg = this.el.sandboxPegSelect.value || 'overclock_core';
    const prevRelic = this.el.sandboxRelicSelect.value;
    const prevOrb = this.el.sandboxOrbSelect.value || 'nova';

    this.el.sandboxPegSelect.innerHTML = Object.values(PEG_TYPES)
      .map((raw) => {
        const p = localizePeg(lang, raw);
        return `<option value="${p.id}">${p.glyph} ${p.name} (${localizeRarity(lang, p.rarity)})</option>`;
      })
      .join('');
    this.el.sandboxPegSelect.value = prevPeg;

    this.el.sandboxRelicSelect.innerHTML = RELICS
      .map((raw) => {
        const r = localizeRelic(lang, raw);
        return `<option value="${r.id}">${r.glyph} ${r.name} (${localizeRarity(lang, r.rarity)})</option>`;
      })
      .join('');
    if (prevRelic) this.el.sandboxRelicSelect.value = prevRelic;

    this.el.sandboxOrbSelect.innerHTML = Object.values(ORB_TYPES)
      .map((raw) => {
        const o = localizeOrb(lang, raw);
        return `<option value="${o.id}">${o.glyph} ${o.name}</option>`;
      })
      .join('');
    this.el.sandboxOrbSelect.value = prevOrb;
  }

  syncSettingsControls() {
    const s = this.profile.settings;
    const lang = this.getLang();
    if (this.el.settingLang) this.el.settingLang.value = lang;
    if (this.el.settingFontScale) this.el.settingFontScale.value = String(s.fontScale || 1);
    this.el.settingSfx.value = Math.round((s.sfxVolume ?? 0.75) * 100);
    this.el.settingMusic.value = Math.round((s.musicVolume ?? 0.45) * 100);
    this.el.settingShake.checked = s.screenShake !== false;
    this.el.settingReducedMotion.checked = Boolean(s.reducedMotion);
    this.el.settingHighContrast.checked = Boolean(s.highContrast);
    if (this.el.settingTouchFire) this.el.settingTouchFire.value = s.touchFireMode === 'release' ? 'release' : 'button';
    if (this.el.settingHaptics) this.el.settingHaptics.checked = s.haptics !== false;
    this.el.muteToggle.textContent = s.muted ? this.tr('navMuted') : this.tr('navSfx');
    this.el.btnSpeed.textContent = `${(s.simSpeed || 1.0).toFixed(1)}×`;
    this.el.btnLangToggle.textContent = this.tr('navLangBtn');
  }

  cycleSimSpeed() {
    const speeds = [1.0, 1.5, 2.0, 3.0];
    const curr = this.profile.settings.simSpeed || 1.0;
    const next = speeds[(speeds.indexOf(curr) + 1) % speeds.length] || 1.0;
    this.profile.settings.simSpeed = next;
    saveProfile(this.profile);
    this.el.btnSpeed.textContent = `${next.toFixed(1)}×`;
    this.sound.playClick();
  }

  startRun(mode = 'standard', forceTutorial = false) {
    this.sound.unlock();
    this.sound.playInstall();
    this.activeSim = null;
    this.sandboxPendingPegId = null;
    this.relocatingPegIndex = -1;
    this.pendingRelicSwapOfferIndex = -1;
    this.inspectedRelicSlot = -1;
    this.skipBlueprintConfirm = false;

    const customSeed = this.el.seedInput.value.trim();
    this.run = createNewRun({
      mode,
      tableId: this.selectedTableId,
      stakeId: this.selectedStakeId,
      seed: mode === 'standard' && customSeed && !forceTutorial ? customSeed : null
    });

    this.launchX = 300;
    this.aimX = 300;
    this.aimY = 300;
    this.el.modalTitle.hidden = true;
    this.el.modalGuide.hidden = true;
    this.el.modalLoadout.hidden = true;
    this.el.modalEndgame.hidden = true;

    const autoStartTutorial =
      mode === 'standard' && !this.profile.tutorialCompleted && this.profile.totalRuns === 0;
    if (forceTutorial || autoStartTutorial) {
      this.tutorialActive = true;
      this.tutorialStepIndex = 0;
    } else {
      this.tutorialActive = false;
      this.clearTutorialHighlights();
    }

    this.persistActiveRun();
    notifyPortalLifecycle('gameplayStart');
    this.syncAllUI();
    this.syncTutorialCoachUI();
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
    this.relocatingPegIndex = -1;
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
    let bestIdx = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < this.run.pegs.length; i++) {
      const p = this.run.pegs[i];
      let score = p.type === 'iron_pin' ? 1000 : -200;
      score -= Math.abs(p.x - 300) * 0.8;
      score -= Math.abs(p.y - 310) * 0.4;
      if (pegTypeId === 'amplifier_gear') {
        const gadgetsNearby = this.run.pegs.filter(
          (other, idx) => idx !== i && other.type !== 'iron_pin' && Math.hypot(other.x - p.x, other.y - p.y) <= 98
        ).length;
        score += gadgetsNearby * 90;
      } else {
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
      if (pending.source === 'blueprint') {
        this.skipBlueprintConfirm = false;
      }
      const p = this.run.pegs[pegSlotIndex];
      const def = localizePeg(this.getLang(), PEG_TYPES[p.type] || PEG_TYPES.iron_pin);
      this.sound.playInstall();
      this.renderer.spawnParticles(p.x, p.y, def.color, 14, 165, this.profile.settings);
      this.renderer.spawnPopup(
        p.x,
        p.y - 14,
        this.tr('popupInstalled', { name: def.name.toUpperCase() }),
        'cash'
      );
      if (pending.source !== 'sandbox') {
        this.sandboxPendingPegId = null;
      }
      saveProfile(this.profile);
      this.persistActiveRun();
      this.syncAllUI();
      if (!this.el.modalLoadout.hidden) this.renderLoadoutModal();
      this.advanceTutorialOnEvent('peg_installed');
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

    const lang = this.getLang();
    if (nearIdx >= 0 && this.run) {
      const p = this.run.pegs[nearIdx];
      const def = localizePeg(lang, PEG_TYPES[p.type] || PEG_TYPES.iron_pin);
      const bonus = p.bonusSparks ? this.tr('inspectorScaled', { bonus: p.bonusSparks }) : '';
      this.el.inspectorText.innerHTML = `<strong style="color:${def.accent}">${def.glyph} ${def.name}</strong>${bonus} ${this.rarityBadgeHtml(def.rarity, 'rarity-tag-xs')} — ${def.summary}`;
      this.el.inspectorCoords.textContent = this.tr('inspectorSlot', { slot: nearIdx + 1 });
    } else if (this.relocatingPegIndex >= 0 && this.run) {
      const p = this.run.pegs[this.relocatingPegIndex];
      const def = localizePeg(lang, PEG_TYPES[p.type] || PEG_TYPES.iron_pin);
      this.el.inspectorText.innerHTML = `${this.tr('inspectorRelocate', { name: def.name })} ${this.rarityBadgeHtml(def.rarity, 'rarity-tag-xs')}`;
      this.el.inspectorCoords.textContent = this.tr('inspectorSlot', { slot: this.relocatingPegIndex + 1 });
    } else {
      const pending = this.getPendingInstall();
      if (pending) {
        const def = localizePeg(lang, PEG_TYPES[pending.pegTypeId]);
        this.el.inspectorText.innerHTML = `${this.tr('inspectorInstall', { name: def.name })} ${this.rarityBadgeHtml(def.rarity, 'rarity-tag-xs')}`;
        this.el.inspectorCoords.textContent = this.tr('inspectorInstallTag');
      } else if (this.activeSim) {
        this.el.inspectorText.textContent = this.tr('inspectorLive');
        this.el.inspectorCoords.textContent = this.tr('inspectorLiveTag');
      } else {
        this.el.inspectorText.textContent = this.tr('inspectorDefault');
        this.el.inspectorCoords.textContent = `X:${Math.round(this.launchX)}`;
      }
    }
  }

  handleFireDrop() {
    if (!this.run || this.activeSim || this.run.phase !== 'playing' || this.run.dropsRemaining <= 0) {
      return;
    }
    this.relocatingPegIndex = -1;
    this.triggerHaptic(12);
    this.sound.playLaunch();
    this.activeSim = startDropFromRun(this.run, this.launchX, this.aimX, this.aimY);
    this.syncControlsState();
    this.syncInstallBanner();
    this.advanceTutorialOnEvent('drop_started');
  }

  handleMagPulse(tx, ty) {
    if (!this.activeSim) return;
    if (this.activeSim.triggerMagPulse(tx, ty)) {
      this.sound.playMagPulse();
      this.syncLiveOdometer();
      this.advanceTutorialOnEvent('mag_pulse');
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

    // Step physics simulation (supports Turbo 3.0×)
    if (this.activeSim) {
      const simSpeed = this.profile.settings.simSpeed || 1.0;
      const steps = simSpeed >= 2.9 ? 3 : simSpeed >= 1.9 ? 2 : 1;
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
      if (this.activeSim) {
        const snap = this.activeSim.getSnapshot();
        const bounces = snap.totalBounces || 0;
        this.sound.setComboIntensity(bounces);
        const tier = bounces >= 30 ? 3 : bounces >= 20 ? 2 : bounces >= 10 ? 1 : 0;
        if (tier > this.lastComboMilestoneTier) {
          this.lastComboMilestoneTier = tier;
          this.sound.playComboMilestone(tier);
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
      relocatingPegIndex: this.relocatingPegIndex,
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
      else if (ev.type === 'sonic_ring') this.sound.playPegHit(14, 'echo_bell');
      else if (ev.type === 'gate_enter') this.sound.playGate(ev.mult);
    }
  }

  onDropFinished(summary) {
    if (!this.run) return;
    this.sound.setComboIntensity(0);
    this.lastComboMilestoneTier = 0;
    const lang = this.getLang();
    const { outcome, newlyUnlocked } = commitDropResult(this.run, summary, this.profile);
    saveProfile(this.profile);
    this.persistActiveRun();

    for (const achId of newlyUnlocked) {
      const rawAch = ACHIEVEMENTS.find((a) => a.id === achId);
      if (rawAch) {
        const ach = localizeAchievement(lang, rawAch);
        this.showToast(this.tr('toastMilestone', { name: ach.name }));
      }
    }

    if (outcome === 'round_cleared') {
      this.skipBlueprintConfirm = false;
      this.pendingRelicSwapOfferIndex = -1;
      this.sound.playRoundClear();
      this.showToast(this.tr('toastQuotaSmashed', { amount: this.run.lastRoundReward.totalPayout }));
      this.advanceTutorialOnEvent('round_cleared');
    } else if (outcome === 'victory') {
      notifyPortalLifecycle('happytime');
      notifyPortalLifecycle('gameplayStop');
      this.sound.playVictory();
      this.finishTutorial(false);
      this.maybeUploadLatestRunToCloud();
      this.openEndgameModal(true);
    } else if (outcome === 'gameover') {
      notifyPortalLifecycle('gameplayStop');
      this.sound.playGameOver();
      this.finishTutorial(false);
      this.maybeUploadLatestRunToCloud();
      this.openEndgameModal(false);
    } else {
      this.advanceTutorialOnEvent('drop_finished');
    }

    this.syncAllUI();
  }

  openEndgameModal(won) {
    this.el.endgameHeading.textContent = won
      ? this.tr('endgameVictoryTitle')
      : this.tr('endgameDefeatTitle');
    this.el.endgameHeading.className = won ? 'hero-title text-brass' : 'hero-title text-coral';
    this.el.endgameSubtitle.textContent = won
      ? this.tr('endgameVictorySub')
      : this.tr('endgameDefeatSub', {
          sector: this.run.sector,
          round: this.run.roundInSector,
          output: formatNumber(this.run.roundOutput),
          quota: formatNumber(this.run.targetQuota)
        });
    this.el.endgameReceipt.textContent = buildShareableReceipt(
      this.run,
      this.getLang(),
      hasSupporterBadge(this.profile)
    );
    const canBailout = !won && canUseRewardedPlacement(this.run, 'emergency_bailout', this.getChannel());
    this.el.btnEndgameBailout.hidden = !canBailout;
    if (canBailout) {
      this.el.btnEndgameBailout.textContent = isAdFree(this.profile)
        ? this.tr('btnEndgameBailoutPro')
        : this.tr('btnEndgameBailout');
    }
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
    const lang = this.getLang();

    const modeLabel =
      r.mode === 'daily'
        ? this.tr('modeDaily', { seed: r.seedCode })
        : r.mode === 'sandbox'
          ? this.tr('modeSandbox')
          : this.tr('modeSeed', { seed: r.seedCode });
    this.el.modeBadge.textContent = modeLabel;
    this.el.magCount.textContent = String(r.magazine.length);

    this.el.sector.textContent = `${r.sector}-${r.roundInSector}`;
    this.el.drops.textContent = String(r.dropsRemaining);
    this.el.cash.textContent = `$${r.cash}`;

    const interestCap = r.relics.includes('compound_ledger') ? 10 : 5;
    const nextInterest = computeCurrentInterest(r);
    this.el.interestSub.textContent = this.tr('interestSub', {
      amount: nextInterest,
      cap: interestCap
    });

    const roundType =
      r.roundInSector === 3
        ? this.tr('roundBoss')
        : r.roundInSector === 2
          ? this.tr('roundRefinery')
          : this.tr('roundStandard');
    this.el.roundLabel.textContent = this.tr('roundLabel', {
      sector: r.sector,
      round: r.roundInSector,
      type: roundType
    });
    this.el.roundOutput.textContent = formatNumber(r.roundOutput);
    this.el.targetQuota.textContent = formatNumber(r.targetQuota);

    const remaining = Math.max(0, r.targetQuota - r.roundOutput);
    const isMet = remaining <= 0;
    this.el.quotaNeed.textContent = isMet
      ? this.tr('quotaMet')
      : this.tr('quotaRemaining', { amount: formatNumber(remaining) });
    this.el.quotaNeed.classList.toggle('is-met', isMet);

    const pct = Math.min(100, (r.roundOutput / Math.max(1, r.targetQuota)) * 100);
    this.el.quotaBar.style.width = `${pct.toFixed(1)}%`;

    // Boss forecast / active plate
    const rawBoss = getUpcomingBoss(r);
    if (rawBoss) {
      const boss = localizeBoss(lang, rawBoss);
      const isBossNow = r.roundInSector === 3;
      this.el.bossPlate.classList.toggle('is-active', isBossNow);
      this.el.bossGlyph.textContent = boss.glyph;
      this.el.bossTitle.textContent = isBossNow
        ? this.tr('bossActive', { name: boss.name })
        : this.tr('bossForecast', { sector: r.sector, name: boss.name });
      this.el.bossDesc.textContent = boss.summary;
    }

    if (!this.getPendingInstall() && this.relocatingPegIndex < 0 && !this.activeSim && this.renderer.hoveredPegIndex < 0) {
      this.el.inspectorText.textContent = this.tr('inspectorDefault');
      this.el.inspectorCoords.textContent = this.tr('inspectorReady');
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
    this.syncTutorialCoachUI();
  }

  syncLiveOdometer() {
    if (!this.run) return;
    if (this.activeSim) {
      const snap = this.activeSim.getSnapshot();
      this.el.odoSparks.textContent = formatNumber(snap.sparks);
      this.el.odoHeat.textContent = `${snap.heat.toFixed(2)}×`;
      this.el.odoOutput.textContent = formatNumber(snap.projectedOutput);
      this.el.combo.textContent = `${snap.totalBounces}×`;
      this.el.gateBadge.textContent = this.tr('gateCurrent', { mult: snap.gateMultiplier.toFixed(2) });
      this.el.pulseCount.textContent = String(snap.pulseCharges);
      this.el.btnPulse.disabled = snap.pulseCharges <= 0;
      const previewCash = Math.max(0, this.run.cash + snap.cashEarnedThisDrop);
      this.el.cash.textContent = `$${previewCash}`;
      const interestCap = this.run.relics.includes('compound_ledger') ? 10 : 5;
      const previewInterest = Math.min(interestCap, Math.floor(previewCash / 5));
      this.el.interestSub.textContent = this.tr('interestSub', {
        amount: previewInterest,
        cap: interestCap
      });
    } else if (this.run.lastDropSummary && this.run.dropsUsedThisRound > 0) {
      const s = this.run.lastDropSummary;
      this.el.odoSparks.textContent = formatNumber(s.sparks);
      this.el.odoHeat.textContent = `${s.finalHeat.toFixed(2)}×`;
      this.el.odoOutput.textContent = formatNumber(s.output);
      this.el.combo.textContent = `${s.totalBounces}×`;
      this.el.gateBadge.textContent = this.tr('gateLast', { mult: s.gateMultiplier.toFixed(2) });
    } else {
      const orb = ORB_TYPES[peekCurrentOrb(this.run)] || ORB_TYPES.steel;
      this.el.odoSparks.textContent = String(orb.baseSparks);
      this.el.odoHeat.textContent = `${orb.baseHeat.toFixed(2)}×`;
      this.el.odoOutput.textContent = String(Math.round(orb.baseSparks * orb.baseHeat));
      this.el.combo.textContent = '0×';
      this.el.gateBadge.textContent = this.tr('gateReady');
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
    const lang = this.getLang();

    if (pending) {
      const def = localizePeg(lang, PEG_TYPES[pending.pegTypeId] || PEG_TYPES.iron_pin);
      this.el.installBanner.hidden = false;
      this.el.installBanner.classList.remove('is-relocating');
      this.el.installTitle.innerHTML = `${this.tr('installTitle', {
        glyph: def.glyph,
        name: def.name.toUpperCase()
      })} ${this.rarityBadgeHtml(def.rarity, 'rarity-tag-xs')}`;
      this.el.installSub.textContent = this.tr('installSub', { summary: def.summary });
      this.el.btnSmartInstall.hidden = false;
      if (this.el.btnInstallOpenLoadout) {
        this.el.btnInstallOpenLoadout.hidden = !(this.run && this.run.pegs.some((p) => p.type !== 'iron_pin'));
      }
      this.el.btnSalvageSelected.hidden = true;
      return;
    }

    if (this.relocatingPegIndex >= 0 && this.run && this.run.pegs[this.relocatingPegIndex]) {
      const p = this.run.pegs[this.relocatingPegIndex];
      const def = localizePeg(lang, PEG_TYPES[p.type] || PEG_TYPES.iron_pin);
      const refund = getPegSalvageValue(p.type);
      this.el.installBanner.hidden = false;
      this.el.installBanner.classList.add('is-relocating');
      this.el.installTitle.innerHTML = `${this.tr('relocateBannerTitle', {
        glyph: def.glyph,
        name: def.name.toUpperCase(),
        slot: this.relocatingPegIndex + 1
      })} ${this.rarityBadgeHtml(def.rarity, 'rarity-tag-xs')}`;
      this.el.installSub.textContent = this.tr('relocateBannerSub');
      this.el.btnSmartInstall.hidden = true;
      if (this.el.btnInstallOpenLoadout) this.el.btnInstallOpenLoadout.hidden = true;
      this.el.btnSalvageSelected.hidden = p.type === 'iron_pin' || Boolean(this.activeSim);
      this.el.btnSalvageSelected.textContent = this.tr('btnSalvagePeg', { refund });
      return;
    }

    this.el.installBanner.hidden = true;
    this.el.installBanner.classList.remove('is-relocating');
    if (this.el.btnInstallOpenLoadout) this.el.btnInstallOpenLoadout.hidden = true;
  }

  renderRelicDetailBar() {
    if (!this.el.relicDetailBar) return;
    if (this.inspectedRelicSlot >= 0 && this.run.relics[this.inspectedRelicSlot]) {
      const def = localizeRelic(this.getLang(), RELIC_MAP[this.run.relics[this.inspectedRelicSlot]]);
      this.el.relicDetailBar.innerHTML = `<strong class="text-brass">${def.glyph} ${def.name}</strong> ${this.rarityBadgeHtml(def.rarity, 'rarity-tag-xs')}: ${def.summary}`;
    } else {
      this.el.relicDetailBar.textContent = this.tr('relicDetailDefault');
    }
  }

  renderRelicsRack() {
    const lang = this.getLang();
    if (this.inspectedRelicSlot >= this.run.relics.length) {
      this.inspectedRelicSlot = -1;
    }
    const slots = [];
    for (let i = 0; i < 5; i++) {
      const relicId = this.run.relics[i];
      if (!relicId) {
        slots.push(`<div class="relic-card empty"><span>${this.tr('relicSlotEmpty', { num: i + 1 })}</span></div>`);
        continue;
      }
      const def = localizeRelic(lang, RELIC_MAP[relicId]);
      const refund = Math.max(2, Math.floor(def.cost / 2));
      const isActive = this.inspectedRelicSlot === i;
      slots.push(`
        <div class="relic-card card-rarity-${def.rarity} ${isActive ? 'is-inspected' : ''}" data-relic-inspect="${i}" title="${def.name} [${localizeRarity(lang, def.rarity)}]: ${def.summary}">
          <span class="relic-icon">${def.glyph}</span>
          <span class="relic-name">${def.name}</span>
          ${this.rarityBadgeHtml(def.rarity, 'rarity-tag-xs')}
          <div class="relic-controls">
            ${i > 0 ? `<button type="button" class="mini-btn" data-relic-move="${i}:-1" title="${this.tr('relicMoveLeft')}">←</button>` : ''}
            ${i < this.run.relics.length - 1 ? `<button type="button" class="mini-btn" data-relic-move="${i}:1" title="${this.tr('relicMoveRight')}">→</button>` : ''}
            <button type="button" class="mini-btn text-brass" data-relic-sell="${i}" title="${this.tr('relicSellTitle', { refund })}">$${refund}</button>
          </div>
        </div>
      `);
    }
    this.el.relicCount.textContent = String(this.run.relics.length);
    this.el.relicSlots.innerHTML = slots.join('');
    this.renderRelicDetailBar();

    this.el.relicSlots.querySelectorAll('[data-relic-inspect]').forEach((card) => {
      const idx = Number(card.dataset.relicInspect);
      const showDetail = () => {
        this.inspectedRelicSlot = idx;
        this.el.relicSlots.querySelectorAll('.relic-card').forEach((c) => c.classList.remove('is-inspected'));
        card.classList.add('is-inspected');
        this.renderRelicDetailBar();
      };
      card.addEventListener('pointerenter', showDetail);
      card.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        showDetail();
      });
    });

    this.el.relicSlots.querySelectorAll('[data-relic-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.activeSim) return;
        const [idxStr, dirStr] = btn.dataset.relicMove.split(':');
        const idx = Number(idxStr);
        const dir = Number(dirStr);
        if (moveRelicSlot(this.run, idx, idx + dir)) {
          this.inspectedRelicSlot = idx + dir;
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
          this.inspectedRelicSlot = -1;
          this.sound.playCoin();
          this.persistActiveRun();
          this.syncAllUI();
        }
      });
    });
  }

  renderOrbQueue() {
    const lang = this.getLang();
    const queue = this.run.orbQueue.slice(0, 5);
    this.el.orbQueue.innerHTML = queue
      .map((orbId, idx) => {
        const def = localizeOrb(lang, ORB_TYPES[orbId] || ORB_TYPES.steel);
        return `
          <div class="orb-pill ${idx === 0 ? 'active-next' : ''}" data-orb-inspect="${orbId}" title="${def.summary}">
            <span class="orb-dot" style="background:${def.color}"></span>
            <span>${idx === 0 ? this.tr('orbNextPrefix') : ''}${def.name}</span>
          </div>
        `;
      })
      .join('');

    this.el.orbQueue.querySelectorAll('[data-orb-inspect]').forEach((pill) => {
      const def = localizeOrb(lang, ORB_TYPES[pill.dataset.orbInspect] || ORB_TYPES.steel);
      const inspect = () => {
        this.el.inspectorText.innerHTML = `<strong style="color:${def.color}">${def.glyph} ${def.name}</strong> — ${def.summary}`;
        this.el.inspectorCoords.textContent = `$${def.cost}`;
      };
      pill.addEventListener('pointerenter', inspect);
      pill.addEventListener('click', inspect);
    });
  }

  renderWorkshopPanel() {
    const shop = this.run.shop;
    if (!shop) return;
    const lang = this.getLang();

    const rw = this.run.lastRoundReward;
    if (rw) {
      const parts = [
        this.tr('payoutBase', { amount: rw.baseWage }),
        this.tr('payoutUnused', { amount: rw.unusedBonus }),
        this.tr('payoutInterest', { amount: rw.interest })
      ];
      if (rw.bossBonus > 0) parts.push(this.tr('payoutBoss', { amount: rw.bossBonus }));
      this.el.payoutBox.innerHTML = `
        <span><strong class="text-mint">${this.tr('payoutCleared', { sector: rw.clearedSector, round: rw.clearedRound })}</strong> (${parts.join(' • ')})</span>
        <strong class="text-brass">${this.tr('payoutTotal', { amount: rw.totalPayout })}</strong>
      `;
    }

    const evState = shop.foundryEvent;
    if (this.el.workshopEventBox) {
      const rawEv = evState ? FOUNDRY_EVENTS.find((e) => e.id === evState.id) : null;
      if (!rawEv) {
        this.el.workshopEventBox.hidden = true;
        this.el.workshopEventBox.innerHTML = '';
      } else {
        const ev = localizeEvent(lang, rawEv);
        const tag = evState.resolved ? this.tr('eventResolvedTag') : this.tr('eventBannerTag');
        this.el.workshopEventBox.hidden = false;
        this.el.workshopEventBox.innerHTML = `
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <strong class="text-brass">${ev.glyph} ${ev.name}</strong>
            <span class="badge ${evState.resolved ? 'badge-mint' : 'badge-brass'}">${tag}</span>
          </div>
          <div style="font-size:0.78rem; color:var(--ink-secondary); margin-top:4px;">${ev.desc}</div>
          <div class="foundry-event-actions">
            <button type="button" class="btn btn-sm ${evState.chosen === 'A' ? 'btn-teal' : 'btn-primary'}" data-event-choice="A" ${evState.resolved ? 'disabled' : ''}>A: ${ev.choiceA}</button>
            <button type="button" class="btn btn-sm ${evState.chosen === 'B' ? 'btn-teal' : ''}" data-event-choice="B" ${evState.resolved ? 'disabled' : ''}>B: ${ev.choiceB}</button>
          </div>
        `;
        if (!evState.resolved) {
          this.el.workshopEventBox.querySelectorAll('[data-event-choice]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const res = resolveFoundryEvent(this.run, btn.dataset.eventChoice, this.profile);
              if (res.ok) {
                this.sound.playEventResolve();
                saveProfile(this.profile);
                this.persistActiveRun();
                this.showToast(this.tr('toastEventResolved', { name: ev.name }));
                this.syncAllUI();
                this.renderWorkshopPanel();
              } else if (res.reason === 'cash') {
                this.showToast(this.tr('toastEventNeedCash'));
              } else if (res.reason === 'relics_full') {
                this.showToast(this.tr('toastEventRelicsFull'));
              }
            });
          });
        }
      }
    }

    const ch = this.getChannel();
    const showRewardBar = this.run.mode === 'standard' && ch !== 'pc_premium';
    this.el.rewardBar.hidden = !showRewardBar;
    if (showRewardBar) {
      const adFree = isAdFree(this.profile);
      this.el.rewardLabel.textContent = this.tr(adFree ? 'rewardBarLabelPro' : 'rewardBarLabel');
      this.el.btnAdSupply.disabled = Boolean(shop.adSupplyClaimed);
      this.el.btnAdSupply.textContent = shop.adSupplyClaimed
        ? this.tr('btnAdClaimed')
        : this.tr(adFree ? 'btnAdSupplyPro' : 'btnAdSupply');
      this.el.btnAdReroll.disabled = Boolean(shop.adRerollClaimed);
      this.el.btnAdReroll.textContent = shop.adRerollClaimed
        ? this.tr('btnAdClaimed')
        : this.tr(adFree ? 'btnAdRerollPro' : 'btnAdReroll');
    }

    const rerollCost = this.run.mode === 'sandbox' ? 0 : shop.rerollCost;
    this.el.btnReroll.textContent = this.tr('btnReroll', { cost: rerollCost });
    this.el.btnReroll.disabled = this.run.cash < rerollCost;

    // Inline Quick-Swap box when 5/5 Relic slots are full
    if (
      this.pendingRelicSwapOfferIndex >= 0 &&
      shop.relicOffers[this.pendingRelicSwapOfferIndex] &&
      !shop.relicOffers[this.pendingRelicSwapOfferIndex].sold &&
      this.run.relics.length >= 5
    ) {
      const offer = shop.relicOffers[this.pendingRelicSwapOfferIndex];
      const newDef = localizeRelic(lang, RELIC_MAP[offer.id]);
      const newCost = this.run.mode === 'sandbox' ? 0 : offer.cost;
      this.el.swapBox.hidden = false;
      this.el.swapTitle.innerHTML = `${this.tr('swapBoxTitle', {
        name: newDef.name,
        cost: newCost
      })} ${this.rarityBadgeHtml(newDef.rarity, 'rarity-tag-xs')}`;
      this.el.swapGrid.innerHTML = this.run.relics
        .map((oldId, slotIdx) => {
          const oldDef = localizeRelic(lang, RELIC_MAP[oldId]);
          const refund = Math.max(2, Math.floor(oldDef.cost / 2));
          const net = newCost - refund;
          const canAfford = this.run.cash >= net;
          const netLabel =
            net > 0
              ? this.tr('swapNetPay', { amount: net })
              : this.tr('swapNetGain', { amount: Math.abs(net) });
          return `
            <div class="shop-item card-rarity-${oldDef.rarity}">
              <div class="item-top">
                <span class="item-name">${oldDef.glyph} ${oldDef.name}</span>
                <span class="item-tags">${this.rarityBadgeHtml(oldDef.rarity)}<span class="rarity-tag">+$${refund}</span></span>
              </div>
              <div class="item-desc">${oldDef.summary}</div>
              <button type="button" class="btn btn-sm btn-primary" data-confirm-relic-swap="${slotIdx}" ${canAfford ? '' : 'disabled'}>
                ⇄ ${netLabel}
              </button>
            </div>
          `;
        })
        .join('');

      this.el.swapGrid.querySelectorAll('[data-confirm-relic-swap]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const slotIdx = Number(btn.dataset.confirmRelicSwap);
          const oldName = localizeRelic(lang, RELIC_MAP[this.run.relics[slotIdx]]).name;
          const res = replaceRelicFromShop(
            this.run,
            this.pendingRelicSwapOfferIndex,
            slotIdx,
            this.profile
          );
          if (res.ok) {
            this.pendingRelicSwapOfferIndex = -1;
            this.sound.playInstall();
            this.showToast(
              this.tr('toastRelicSwapped', { oldName, newName: newDef.name })
            );
            saveProfile(this.profile);
            this.persistActiveRun();
            this.syncAllUI();
          }
        });
      });
    } else {
      this.el.swapBox.hidden = true;
    }

    // Free blueprints
    this.el.blueprintStatus.textContent = shop.blueprintClaimed
      ? this.tr('blueprintClaimed')
      : this.tr('blueprintFreePick');
    this.el.blueprintsGrid.innerHTML = shop.freeBlueprints
      .map((pegId, idx) => {
        const def = localizePeg(lang, PEG_TYPES[pegId]);
        const isSelected =
          shop.pendingPegInstall &&
          shop.pendingPegInstall.source === 'blueprint' &&
          shop.pendingPegInstall.offerIndex === idx;
        return `
          <div class="shop-item ${shop.blueprintClaimed ? 'sold' : ''} ${isSelected ? 'selected' : ''}">
            <div>
              <div class="item-top">
                <span class="item-name">${def.glyph} ${def.name}</span>
                <span class="rarity-tag rarity-${def.rarity}">${localizeRarity(lang, def.rarity)}</span>
              </div>
              <div class="item-desc">${def.summary}</div>
            </div>
            <button
              type="button"
              class="btn btn-sm ${isSelected ? 'btn-coral' : 'btn-primary'}"
              data-bp-pick="${idx}"
              ${shop.blueprintClaimed ? 'disabled' : ''}
            >
              ${shop.blueprintClaimed ? this.tr('btnClaimed') : isSelected ? this.tr('btnSmartPlaceNow') : this.tr('btnInstallFree')}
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
        this.relocatingPegIndex = -1;
        shop.pendingPegInstall = { source: 'blueprint', offerIndex: idx, pegTypeId: pegId };
        this.sound.playClick();
        this.syncInstallBanner();
        this.renderWorkshopPanel();
      });
    });

    // Paid Gadget Pegs
    this.el.pegsGrid.innerHTML = shop.pegOffers
      .map((offer, idx) => {
        const def = localizePeg(lang, PEG_TYPES[offer.id]);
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
                <span class="rarity-tag rarity-${def.rarity}">${localizeRarity(lang, def.rarity)}</span>
              </div>
              <div class="item-desc">${def.summary}</div>
            </div>
            <button
              type="button"
              class="btn btn-sm ${isSelected ? 'btn-coral' : ''}"
              data-shop-peg="${idx}"
              ${offer.sold || !canAfford ? 'disabled' : ''}
            >
              ${offer.sold ? this.tr('btnInstalled') : isSelected ? this.tr('btnSmartPlaceNow') : this.tr('btnBuyInstall', { cost })}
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
        this.relocatingPegIndex = -1;
        shop.pendingPegInstall = { source: 'shop', offerIndex: idx, pegTypeId: offer.id };
        this.sound.playClick();
        this.syncInstallBanner();
        this.renderWorkshopPanel();
      });
    });

    // Relics + Orb offer (with 5/5 Quick-Swap support!)
    const maxRefund = this.run.relics.reduce(
      (max, id) => Math.max(max, Math.max(2, Math.floor((RELIC_MAP[id]?.cost || 4) / 2))),
      0
    );
    const cards = [];
    shop.relicOffers.forEach((offer, idx) => {
      const def = localizeRelic(lang, RELIC_MAP[offer.id]);
      const cost = this.run.mode === 'sandbox' ? 0 : offer.cost;
      const isFull = this.run.relics.length >= 5;
      const canBuyDirect = !offer.sold && !isFull && this.run.cash >= cost;
      const canSwap = !offer.sold && isFull && this.run.cash + maxRefund >= cost;
      const isSwapSelected = this.pendingRelicSwapOfferIndex === idx;
      cards.push(`
        <div class="shop-item ${offer.sold ? 'sold' : ''} ${isSwapSelected ? 'selected' : ''}">
          <div>
            <div class="item-top">
              <span class="item-name">${def.glyph} ${def.name}</span>
              <span class="rarity-tag rarity-${def.rarity}">${this.tr('tagRelic', { rarity: localizeRarity(lang, def.rarity) })}</span>
            </div>
            <div class="item-desc">${def.summary}</div>
          </div>
          <button
            type="button"
            class="btn btn-sm ${isFull ? 'btn-primary' : 'btn-teal'}"
            data-shop-relic="${idx}"
            data-is-swap="${isFull ? '1' : '0'}"
            ${canBuyDirect || canSwap ? '' : 'disabled'}
          >
            ${
              offer.sold
                ? this.tr('btnEquipped')
                : isFull
                  ? this.tr('btnSwapRelic', { cost })
                  : this.tr('btnEquipRelic', { cost })
            }
          </button>
        </div>
      `);
    });

    if (shop.orbOffer) {
      const o = shop.orbOffer;
      const def = localizeOrb(lang, ORB_TYPES[o.id]);
      const cost = this.run.mode === 'sandbox' ? 0 : o.cost;
      const canBuy = !o.sold && this.run.cash >= cost;
      cards.push(`
        <div class="shop-item ${o.sold ? 'sold' : ''}">
          <div>
            <div class="item-top">
              <span class="item-name">${def.glyph} ${def.name}</span>
              <span class="rarity-tag rarity-uncommon">${this.tr('tagHopperOrb')}</span>
            </div>
            <div class="item-desc">${def.summary}</div>
          </div>
          <button type="button" class="btn btn-sm" id="btn-buy-shop-orb" ${canBuy ? '' : 'disabled'}>
            ${o.sold ? this.tr('btnAddedHopper') : this.tr('btnAddOrb', { cost })}
          </button>
        </div>
      `);
    }

    this.el.relicsOrbsGrid.innerHTML = cards.join('');

    this.el.relicsOrbsGrid.querySelectorAll('[data-shop-relic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.shopRelic);
        if (btn.dataset.isSwap === '1') {
          this.pendingRelicSwapOfferIndex = idx;
          this.sound.playClick();
          this.renderWorkshopPanel();
          this.el.swapBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          return;
        }
        const res = buyRelicFromShop(this.run, idx, this.profile);
        if (res.ok) {
          this.sound.playInstall();
          for (const achId of res.newlyUnlocked) {
            const rawAch = ACHIEVEMENTS.find((a) => a.id === achId);
            if (rawAch) {
              const ach = localizeAchievement(lang, rawAch);
              this.showToast(this.tr('toastMilestone', { name: ach.name }));
            }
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

  renderLoadoutModal() {
    if (!this.run || !this.el.modalLoadout) return;
    const lang = this.getLang();
    const r = this.run;
    const gadgets = r.pegs.filter((p) => p.type !== 'iron_pin');
    const canRearrange = !this.activeSim && canModifyBoardLayout(r);
    const canSalvage = !this.activeSim && (r.phase === 'shop' || r.phase === 'playing');
    const pendingInstall = this.getPendingInstall();

    // Update tab labels with live counts
    this.el.loadoutTabs.querySelectorAll('[data-loadout-tab]').forEach((btn) => {
      const tab = btn.dataset.loadoutTab;
      btn.classList.toggle('btn-primary', tab === this.activeLoadoutTab);
      if (tab === 'pegs') btn.textContent = this.tr('loadoutTabPegs', { count: gadgets.length });
      if (tab === 'relics') btn.textContent = this.tr('loadoutTabRelics', { count: r.relics.length });
      if (tab === 'orbs') btn.textContent = this.tr('loadoutTabOrbs', { count: r.magazine.length });
    });

    if (this.activeLoadoutTab === 'pegs') {
      const { ampCounts } = computePegAdjacencyLinks(r.pegs);
      const ampedTotal = r.pegs.filter((p, i) => p.type !== 'iron_pin' && ampCounts[i] > 0).length;
      const ironCount = r.pegs.length - gadgets.length;
      const pegRarityCounts = {};
      for (const gp of gadgets) {
        const rr = (PEG_TYPES[gp.type] || PEG_TYPES.iron_pin).rarity || 'common';
        pegRarityCounts[rr] = (pegRarityCounts[rr] || 0) + 1;
      }
      const rarityPills = ['common', 'uncommon', 'rare', 'legendary']
        .filter((rr) => pegRarityCounts[rr] > 0)
        .map((rr) => `${this.rarityBadgeHtml(rr, 'rarity-tag-xs')} ×${pegRarityCounts[rr]}`)
        .join(' ');
      const incomingPegHtml = pendingInstall
        ? (() => {
            const inc = localizePeg(lang, PEG_TYPES[pendingInstall.pegTypeId] || PEG_TYPES.iron_pin);
            return `<div style="width:100%; margin-top:4px; font-size:0.84rem;">${this.tr('loadoutReplacingPeg', { glyph: inc.glyph, name: inc.name })} ${this.rarityBadgeHtml(inc.rarity, 'rarity-tag-xs')}</div>`;
          })()
        : '';

      this.el.loadoutSummary.innerHTML = `
        <span>${this.tr('loadoutSummaryPegs', { gadgets: gadgets.length, iron: ironCount, amped: ampedTotal })}</span>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          ${rarityPills}
          <button type="button" class="btn btn-sm" id="btn-loadout-sort">${this.tr(this.loadoutSortByRarity ? 'loadoutSortRarity' : 'loadoutSortSlot')}</button>
        </div>
        ${!canRearrange ? `<span class="text-brass">${this.tr('loadoutBoardLocked')}</span>` : ''}
        ${incomingPegHtml}
      `;
      const sortBtn = document.getElementById('btn-loadout-sort');
      if (sortBtn) {
        sortBtn.addEventListener('click', () => {
          this.loadoutSortByRarity = !this.loadoutSortByRarity;
          this.sound.playClick();
          this.renderLoadoutModal();
        });
      }

      if (gadgets.length === 0) {
        this.el.loadoutGrid.innerHTML = `<div class="item-desc">${this.tr('loadoutNoGadgets')}</div>`;
        return;
      }

      const pegItems = r.pegs
        .map((p, idx) => ({ p, idx, amp: ampCounts[idx] || 0 }))
        .filter((item) => item.p.type !== 'iron_pin');
      if (this.loadoutSortByRarity) {
        pegItems.sort((a, b) => {
          const ra = this.rarityRank((PEG_TYPES[a.p.type] || PEG_TYPES.iron_pin).rarity);
          const rb = this.rarityRank((PEG_TYPES[b.p.type] || PEG_TYPES.iron_pin).rarity);
          return ra - rb || a.idx - b.idx;
        });
      }

      this.el.loadoutGrid.innerHTML = pegItems
        .map(({ p, idx, amp }) => {
          const def = localizePeg(lang, PEG_TYPES[p.type] || PEG_TYPES.iron_pin);
          const refund = getPegSalvageValue(p.type);
          const lane = p.x < 215 ? this.tr('laneLeft') : p.x > 385 ? this.tr('laneRight') : this.tr('laneCenter');
          const ampTag = amp > 0 ? `<span class="amp-badge">${this.tr('tagAmped', { pct: amp * 50 })}</span>` : '';
          const scaledTag = p.bonusSparks ? this.tr('inspectorScaled', { bonus: p.bonusSparks }) : '';
          return `
            <div class="shop-item card-rarity-${def.rarity}">
              <div>
                <div class="item-top">
                  <span class="item-name" style="color:${def.accent}">${def.glyph} ${def.name}${scaledTag}</span>
                  <span class="item-tags">${this.rarityBadgeHtml(def.rarity)}<span class="rarity-tag">#${idx + 1} • ${lane}</span></span>
                </div>
                <div class="item-desc" style="margin-top:4px;">${ampTag}${def.summary}</div>
              </div>
              <div class="loadout-actions">
                ${
                  pendingInstall
                    ? `<button type="button" class="btn btn-sm btn-primary" data-loadout-replace="${idx}">${this.tr('btnReplaceHere')}</button>`
                    : ''
                }
                <button type="button" class="btn btn-sm btn-teal" data-loadout-move="${idx}" ${canRearrange ? '' : 'disabled'}>
                  ${this.tr('btnMoveSwap')}
                </button>
                <button type="button" class="btn btn-sm" data-loadout-salvage="${idx}" ${canSalvage ? '' : 'disabled'}>
                  ${this.tr('btnSalvagePeg', { refund })}
                </button>
              </div>
            </div>
          `;
        })
        .join('');

      this.el.loadoutGrid.querySelectorAll('[data-loadout-replace]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.loadoutReplace);
          this.el.modalLoadout.hidden = true;
          this.completePegInstall(idx);
        });
      });
      this.el.loadoutGrid.querySelectorAll('[data-loadout-move]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.loadoutMove);
          this.el.modalLoadout.hidden = true;
          this.startRelocatingPeg(idx);
        });
      });
      this.el.loadoutGrid.querySelectorAll('[data-loadout-salvage]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.handleSalvagePeg(Number(btn.dataset.loadoutSalvage));
        });
      });
    } else if (this.activeLoadoutTab === 'relics') {
      const relicRarityCounts = {};
      for (const rid of r.relics) {
        const rr = RELIC_MAP[rid]?.rarity || 'common';
        relicRarityCounts[rr] = (relicRarityCounts[rr] || 0) + 1;
      }
      const relicRarityPills = ['common', 'uncommon', 'rare', 'legendary']
        .filter((rr) => relicRarityCounts[rr] > 0)
        .map((rr) => `${this.rarityBadgeHtml(rr, 'rarity-tag-xs')} ×${relicRarityCounts[rr]}`)
        .join(' ');
      const activeSwapOffer =
        r.phase === 'shop' &&
        r.shop &&
        this.pendingRelicSwapOfferIndex >= 0 &&
        r.shop.relicOffers[this.pendingRelicSwapOfferIndex] &&
        !r.shop.relicOffers[this.pendingRelicSwapOfferIndex].sold &&
        r.relics.length >= 5
          ? r.shop.relicOffers[this.pendingRelicSwapOfferIndex]
          : null;
      const incomingRelicDef = activeSwapOffer ? localizeRelic(lang, RELIC_MAP[activeSwapOffer.id]) : null;
      const incomingRelicCost = activeSwapOffer ? (r.mode === 'sandbox' ? 0 : activeSwapOffer.cost) : 0;
      const incomingRelicHtml = incomingRelicDef
        ? `<div style="width:100%; margin-top:4px; font-size:0.84rem;">${this.tr('loadoutReplacingRelic', { glyph: incomingRelicDef.glyph, name: incomingRelicDef.name, cost: incomingRelicCost })} ${this.rarityBadgeHtml(incomingRelicDef.rarity, 'rarity-tag-xs')}</div>`
        : '';

      this.el.loadoutSummary.innerHTML = `
        <span>${this.tr('loadoutSummaryRelics', { count: r.relics.length, interest: computeCurrentInterest(r) })}</span>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          ${relicRarityPills}
          <button type="button" class="btn btn-sm" id="btn-loadout-sort">${this.tr(this.loadoutSortByRarity ? 'loadoutSortRarity' : 'loadoutSortSlot')}</button>
        </div>
        ${incomingRelicHtml}
      `;
      const sortBtn = document.getElementById('btn-loadout-sort');
      if (sortBtn) {
        sortBtn.addEventListener('click', () => {
          this.loadoutSortByRarity = !this.loadoutSortByRarity;
          this.sound.playClick();
          this.renderLoadoutModal();
        });
      }
      if (r.relics.length === 0) {
        this.el.loadoutGrid.innerHTML = `<div class="item-desc">${this.tr('loadoutNoRelics')}</div>`;
        return;
      }

      const relicItems = r.relics.map((relicId, i) => ({ relicId, i }));
      if (this.loadoutSortByRarity) {
        relicItems.sort((a, b) => {
          const ra = this.rarityRank(RELIC_MAP[a.relicId]?.rarity);
          const rb = this.rarityRank(RELIC_MAP[b.relicId]?.rarity);
          return ra - rb || a.i - b.i;
        });
      }

      this.el.loadoutGrid.innerHTML = relicItems
        .map(({ relicId, i }) => {
          const def = localizeRelic(lang, RELIC_MAP[relicId]);
          const refund = Math.max(2, Math.floor(def.cost / 2));
          let swapBtnHtml = '';
          if (activeSwapOffer && incomingRelicDef) {
            const net = incomingRelicCost - refund;
            const canAfford = r.cash >= net;
            const netLabel =
              net > 0
                ? this.tr('swapNetPay', { amount: net })
                : this.tr('swapNetGain', { amount: Math.abs(net) });
            swapBtnHtml = `<button type="button" class="btn btn-sm btn-primary" data-lr-swap="${i}" ${canAfford ? '' : 'disabled'}>⇄ ${netLabel}</button>`;
          }
          return `
            <div class="shop-item card-rarity-${def.rarity}">
              <div>
                <div class="item-top">
                  <span class="item-name">${def.glyph} ${def.name}</span>
                  <span class="item-tags">${this.rarityBadgeHtml(def.rarity)}<span class="rarity-tag">#${i + 1}</span></span>
                </div>
                <div class="item-desc" style="margin-top:4px;">${def.summary}</div>
                <div class="item-detail" style="margin-top:3px;">${def.detail}</div>
              </div>
              <div class="loadout-actions">
                ${swapBtnHtml}
                <button type="button" class="btn btn-sm" data-lr-move="${i}:-1" ${i === 0 || this.activeSim || this.loadoutSortByRarity ? 'disabled' : ''}>←</button>
                <button type="button" class="btn btn-sm" data-lr-move="${i}:1" ${i === r.relics.length - 1 || this.activeSim || this.loadoutSortByRarity ? 'disabled' : ''}>→</button>
                <button type="button" class="btn btn-sm btn-coral" data-lr-sell="${i}" ${this.activeSim ? 'disabled' : ''}>
                  ${this.tr('btnSellRelicFull', { refund })}
                </button>
              </div>
            </div>
          `;
        })
        .join('');

      this.el.loadoutGrid.querySelectorAll('[data-lr-swap]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const slotIdx = Number(btn.dataset.lrSwap);
          const oldName = localizeRelic(lang, RELIC_MAP[r.relics[slotIdx]]).name;
          const res = replaceRelicFromShop(r, this.pendingRelicSwapOfferIndex, slotIdx, this.profile);
          if (res.ok && incomingRelicDef) {
            this.pendingRelicSwapOfferIndex = -1;
            this.sound.playInstall();
            this.showToast(this.tr('toastRelicSwapped', { oldName, newName: incomingRelicDef.name }));
            saveProfile(this.profile);
            this.persistActiveRun();
            this.renderLoadoutModal();
            this.syncAllUI();
          }
        });
      });

      this.el.loadoutGrid.querySelectorAll('[data-lr-move]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const [idxStr, dirStr] = btn.dataset.lrMove.split(':');
          if (moveRelicSlot(r, Number(idxStr), Number(idxStr) + Number(dirStr))) {
            this.sound.playClick();
            this.persistActiveRun();
            this.renderLoadoutModal();
            this.syncAllUI();
          }
        });
      });
      this.el.loadoutGrid.querySelectorAll('[data-lr-sell]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (sellRelic(r, Number(btn.dataset.lrSell))) {
            this.sound.playCoin();
            this.persistActiveRun();
            this.renderLoadoutModal();
            this.syncAllUI();
          }
        });
      });
    } else if (this.activeLoadoutTab === 'orbs') {
      const totalOrbs = r.magazine.length;
      const pct = totalOrbs > 0 ? Math.round(100 / totalOrbs) : 0;
      const trimCost = r.mode === 'sandbox' ? 0 : 2;
      const canTrim = !this.activeSim && totalOrbs > 3 && (r.cash >= 2 || r.mode === 'sandbox');
      this.el.loadoutSummary.innerHTML = `<span>${this.tr('loadoutSummaryOrbs', { count: totalOrbs })}</span>`;

      this.el.loadoutGrid.innerHTML = r.magazine
        .map((orbId, idx) => {
          const def = localizeOrb(lang, ORB_TYPES[orbId] || ORB_TYPES.steel);
          return `
            <div class="shop-item">
              <div>
                <div class="item-top">
                  <span class="item-name"><span class="orb-dot" style="background:${def.color}"></span> ${def.name}</span>
                  <span class="rarity-tag">${this.tr('orbChanceLabel', { pct })}</span>
                </div>
                <div class="item-desc" style="margin-top:4px;">${def.summary}</div>
              </div>
              <button type="button" class="btn btn-sm" data-lo-trim="${idx}" ${canTrim ? '' : 'disabled'}>
                ${totalOrbs <= 3 ? this.tr('magMinOrbs') : this.tr('magScrapOrb', { cost: trimCost })}
              </button>
            </div>
          `;
        })
        .join('');

      this.el.loadoutGrid.querySelectorAll('[data-lo-trim]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (removeOrbFromMagazine(r, Number(btn.dataset.loTrim), 2)) {
            this.sound.playClick();
            this.persistActiveRun();
            this.renderLoadoutModal();
            this.syncAllUI();
          }
        });
      });
    }
  }

  renderGuideModal() {
    if (!this.el.guideGrid) return;
    const sections = GUIDE_SECTIONS[this.getLang()] || GUIDE_SECTIONS.en;
    this.el.guideGrid.innerHTML = sections
      .map(
        (sec) => `
          <div class="guide-card">
            <h3 class="guide-card-title"><span>${sec.icon}</span><span>${sec.title}</span></h3>
            <ul class="guide-list">
              ${sec.bullets.map((b) => `<li>${b}</li>`).join('')}
            </ul>
          </div>
        `
      )
      .join('');
  }

  renderTitleScreen(allowClose = false) {
    const lang = this.getLang();
    this.el.btnCloseTitle.hidden = !allowClose;

    const saved = loadActiveRun();
    const hasProgress =
      saved &&
      saved.phase !== 'gameover' &&
      saved.phase !== 'victory' &&
      (saved.sector > 1 || saved.roundInSector > 1 || (saved.stats && saved.stats.totalDropsFired > 0));
    if (hasProgress) {
      const rawTbl = FOUNDRY_TABLES.find((tbl) => tbl.id === saved.tableId) || FOUNDRY_TABLES[0];
      const tbl = localizeTable(lang, rawTbl);
      this.el.resumeBanner.hidden = false;
      this.el.resumeDesc.textContent = this.tr('resumeDesc', {
        table: tbl.name,
        sector: saved.sector,
        round: saved.roundInSector,
        cash: saved.cash
      });
    } else {
      this.el.resumeBanner.hidden = true;
    }

    this.el.tablesGrid.innerHTML = FOUNDRY_TABLES.map((raw) => {
      const tbl = localizeTable(lang, raw);
      return `
        <button type="button" class="choice-tile ${this.selectedTableId === tbl.id ? 'active' : ''}" data-select-table="${tbl.id}">
          <div class="choice-title">${tbl.name}</div>
          <div class="choice-sub">${tbl.subtitle}</div>
          <div class="choice-desc">${tbl.description}</div>
        </button>
      `;
    }).join('');

    this.el.tablesGrid.querySelectorAll('[data-select-table]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.playClick();
        this.selectedTableId = btn.dataset.selectTable;
        this.renderTitleScreen(allowClose);
      });
    });

    this.el.stakesGrid.innerHTML = DIFFICULTY_STAKES.map((raw) => {
      const s = localizeStake(lang, raw);
      return `
        <button type="button" class="choice-tile ${this.selectedStakeId === s.id ? 'active' : ''}" data-select-stake="${s.id}">
          <div class="choice-title">${s.name}</div>
          <div class="choice-sub">${this.tr('stakeMeta', { cash: s.startingCash, scale: s.quotaScale })}</div>
          <div class="choice-desc">${s.summary}</div>
        </button>
      `;
    }).join('');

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
      <span>${this.tr('statsRunsWins', { runs: this.profile.totalRuns, wins: this.profile.wins })}</span>
      <span>${this.tr('statsBestDrop', { best: formatNumber(this.profile.bestSingleDrop) })}</span>
      <span>${this.tr('statsToday', { seed: todaySeed, val: dailyBest > 0 ? formatNumber(dailyBest) : this.tr('statsUnplayed') })}</span>
    `;
  }

  renderMagazineModal() {
    if (!this.run) return;
    const lang = this.getLang();
    const canTrim = !this.activeSim && this.run.magazine.length > 3 && (this.run.cash >= 2 || this.run.mode === 'sandbox');
    const trimCost = this.run.mode === 'sandbox' ? 0 : 2;
    this.el.magazineGrid.innerHTML = this.run.magazine
      .map((orbId, idx) => {
        const def = localizeOrb(lang, ORB_TYPES[orbId] || ORB_TYPES.steel);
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
              ${this.run.magazine.length <= 3 ? this.tr('magMinOrbs') : this.tr('magScrapOrb', { cost: trimCost })}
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
    const lang = this.getLang();
    this.el.codexTabs.querySelectorAll('[data-codex-tab]').forEach((btn) => {
      btn.classList.toggle('btn-primary', btn.dataset.codexTab === this.activeCodexTab);
    });

    let html = '';
    if (this.activeCodexTab === 'pegs') {
      html = Object.values(PEG_TYPES)
        .map((raw) => {
          const p = localizePeg(lang, raw);
          const seen = this.profile.discoveredPegs.includes(p.id);
          return `
            <div class="shop-item card-rarity-${p.rarity}">
              <div class="item-top">
                <span class="item-name" style="color:${p.accent}">${p.glyph} ${p.name}</span>
                <span class="item-tags">${this.rarityBadgeHtml(p.rarity)}${!seen ? `<span class="rarity-tag">${this.tr('codexNew')}</span>` : ''}</span>
              </div>
              <div class="item-desc">${p.summary}</div>
              <div class="item-detail">${p.detail}</div>
            </div>
          `;
        })
        .join('');
    } else if (this.activeCodexTab === 'relics') {
      html = RELICS.map((raw) => {
        const r = localizeRelic(lang, raw);
        const seen = this.profile.discoveredRelics.includes(r.id);
        return `
          <div class="shop-item card-rarity-${r.rarity}">
            <div class="item-top">
              <span class="item-name">${r.glyph} ${r.name}</span>
              <span class="item-tags">${this.rarityBadgeHtml(r.rarity)}${seen ? `<span class="rarity-tag text-mint">${this.tr('codexDiscovered')}</span>` : ''}</span>
            </div>
            <div class="item-desc">${r.summary}</div>
            <div class="item-detail">${r.detail}</div>
          </div>
        `;
      }).join('');
    } else if (this.activeCodexTab === 'orbs') {
      html = Object.values(ORB_TYPES)
        .map((raw) => {
          const o = localizeOrb(lang, raw);
          return `
            <div class="shop-item">
              <div class="item-top">
                <span class="item-name"><span class="orb-dot" style="background:${o.color}"></span> ${o.name}</span>
                <span class="rarity-tag">$${o.cost}</span>
              </div>
              <div class="item-desc">${o.summary}</div>
            </div>
          `;
        })
        .join('');
    } else if (this.activeCodexTab === 'bosses') {
      html = BOSS_TRIBULATIONS.map((raw) => {
        const b = localizeBoss(lang, raw);
        return `
          <div class="shop-item">
            <div class="item-top">
              <span class="item-name" style="color:${b.color}">${b.glyph} ${b.name}</span>
              <span class="rarity-tag">${this.tr('codexSectorMin', { min: b.minSector })}</span>
            </div>
            <div class="item-desc">${b.summary}</div>
          </div>
        `;
      }).join('');
    } else if (this.activeCodexTab === 'achievements') {
      html = ACHIEVEMENTS.map((raw) => {
        const a = localizeAchievement(lang, raw);
        const unlocked = this.profile.achievements.includes(a.id);
        return `
          <div class="shop-item ${unlocked ? 'selected' : ''}">
            <div class="item-top">
              <span class="item-name">${unlocked ? '🏆' : '🔒'} ${a.name}</span>
              <span class="rarity-tag ${unlocked ? 'text-mint' : ''}">${unlocked ? this.tr('codexUnlocked') : this.tr('codexLocked')}</span>
            </div>
            <div class="item-desc">${a.desc}</div>
          </div>
        `;
      }).join('');
    }

    this.el.codexGrid.innerHTML = html;
  }

  channelLabel(channel) {
    if (channel === 'pc_premium') return this.tr('channelPcPremium');
    if (channel === 'mobile_hybrid') return this.tr('channelMobileHybrid');
    return this.tr('channelWebPortal');
  }

  openStoreModal(tab = 'themes', opener = null) {
    this.sound.playClick();
    this.storeOpenerEl = opener || document.activeElement;
    this.activeStoreTab = tab;
    this.renderStoreModal();
    this.el.modalStore.hidden = false;
    this.el.btnCloseStore.focus();
  }

  closeStoreModal() {
    this.el.modalStore.hidden = true;
    if (this.storeOpenerEl && typeof this.storeOpenerEl.focus === 'function') {
      try {
        this.storeOpenerEl.focus();
      } catch {
        /* ignore detached opener */
      }
    }
    this.storeOpenerEl = null;
  }

  runSimulatedAdBreak(placement) {
    return new Promise((resolve) => {
      const opener = document.activeElement;
      const totalMs = this.profile?.settings?.reducedMotion ? 300 : 3000;
      const startTs = Date.now();
      let settled = false;

      this.el.adBreakDesc.textContent = this.tr('adBreakDesc');
      this.el.adBreakBar.style.width = '0%';
      this.el.adBreakTimer.textContent = this.tr('adBreakTimer', { sec: Math.ceil(totalMs / 1000) });
      this.el.modalAdBreak.hidden = false;
      this.el.btnCancelAdBreak.focus();

      const finish = (ok) => {
        if (settled) return;
        settled = true;
        clearInterval(timer);
        this.adBreakCancel = null;
        this.el.modalAdBreak.hidden = true;
        if (opener && typeof opener.focus === 'function') {
          try {
            opener.focus();
          } catch {
            /* ignore */
          }
        }
        resolve(ok);
      };

      this.adBreakCancel = () => finish(false);
      const timer = setInterval(() => {
        const elapsed = Date.now() - startTs;
        const pct = Math.min(100, (elapsed / totalMs) * 100);
        const remSec = Math.max(0, Math.ceil((totalMs - elapsed) / 1000));
        this.el.adBreakBar.style.width = `${pct.toFixed(0)}%`;
        this.el.adBreakTimer.textContent = this.tr('adBreakTimer', { sec: remSec });
        if (elapsed >= totalMs) finish(true);
      }, 100);
    });
  }

  async handleRewardedAction(placement) {
    if (!this.run || !canUseRewardedPlacement(this.run, placement, this.getChannel())) return;
    const res = await requestRewardedPlacement({
      placement,
      profile: this.profile,
      channel: this.getChannel(),
      onMuteAudio: () => this.sound.applySettings({ ...this.profile.settings, muted: true }),
      onRestoreAudio: () => this.sound.applySettings(this.profile.settings),
      onSimulateBreak: (p) => this.runSimulatedAdBreak(p)
    });
    if (!res.ok) {
      if (res.reason !== 'premium_channel') this.showToast(this.tr('toastAdCancelled'));
      return;
    }

    if (placement === 'workshop_supply' && claimWorkshopSupplyReward(this.run, 4)) {
      this.sound.playRoundClear();
      this.showToast(this.tr('toastRewardSupply'));
    } else if (placement === 'workshop_reroll' && claimWorkshopFreeReroll(this.run)) {
      this.sound.playClick();
      this.showToast(this.tr('toastRewardReroll'));
    } else if (placement === 'emergency_bailout' && claimEmergencyBailout(this.run)) {
      this.sound.playInstall();
      this.el.modalEndgame.hidden = true;
      notifyPortalLifecycle('gameplayStart');
      this.showToast(this.tr('toastRewardBailout'));
    }

    saveProfile(this.profile);
    this.persistActiveRun();
    this.syncAllUI();
    if (this.run.phase === 'shop') this.renderWorkshopPanel();
  }

  renderStoreModal() {
    const lang = this.getLang();
    const channel = this.getChannel();
    const m = this.profile.monetization || {};
    this.el.storeChannelBadge.textContent = this.channelLabel(channel);
    this.el.storeTabs.querySelectorAll('[data-store-tab]').forEach((btn) => {
      btn.classList.toggle('btn-primary', btn.dataset.storeTab === this.activeStoreTab);
    });

    if (this.activeStoreTab === 'themes') {
      const cards = Object.values(FOUNDRY_THEMES)
        .map((theme) => {
          const unlocked = isThemeUnlocked(this.profile, theme.id);
          const active = (m.activeTheme || 'classic_iron') === theme.id;
          const swatches = theme.swatch
            .map((c) => `<span class="theme-swatch-dot" style="background:${c}"></span>`)
            .join('');
          const actionLabel = active
            ? this.tr('btnThemeActive')
            : unlocked
              ? this.tr('btnThemeApply')
              : this.tr('btnThemeLocked');
          return `
            <div class="shop-item ${active ? 'selected' : ''}">
              <div class="item-top">
                <span class="item-name">${this.tr(`theme_${theme.id}_name`)}</span>
              </div>
              <div class="theme-swatch-row">${swatches}</div>
              <div class="item-desc">${this.tr(`theme_${theme.id}_desc`)}</div>
              <button type="button" class="btn btn-sm ${active ? 'btn-teal' : unlocked ? 'btn-primary' : ''}" data-theme-action="${theme.id}" ${active ? 'disabled' : ''}>${actionLabel}</button>
            </div>
          `;
        })
        .join('');
      this.el.storeContent.innerHTML = `<div class="codex-grid">${cards}</div>`;
      this.el.storeContent.querySelectorAll('[data-theme-action]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const themeId = btn.dataset.themeAction;
          if (!isThemeUnlocked(this.profile, themeId)) {
            this.activeStoreTab = 'passes';
            this.renderStoreModal();
            return;
          }
          this.profile.monetization.activeTheme = themeId;
          saveProfile(this.profile);
          this.applyActiveTheme();
          this.sound.playInstall();
          this.renderStoreModal();
        });
      });
      return;
    }

    if (this.activeStoreTab === 'passes') {
      const skus = Object.values(STORE_PRODUCTS)
        .map((prod) => {
          const owned = isProductOwned(this.profile, prod.id);
          const price = lang === 'vi' ? `${prod.priceVnd} / ${prod.priceUsd}` : prod.priceUsd;
          return `
            <div class="shop-item ${owned ? 'selected' : ''}">
              <div class="item-top">
                <span class="item-name">${this.tr(`sku_${prod.id}_name`)}</span>
                <span class="sku-price-pill">${price}</span>
              </div>
              <div class="item-desc">${this.tr(`sku_${prod.id}_desc`)}</div>
              <button type="button" class="btn btn-sm ${owned ? 'btn-teal' : 'btn-primary'}" data-buy-sku="${prod.id}" ${owned ? 'disabled' : ''}>${owned ? this.tr('btnSkuOwned') : this.tr('btnSkuBuy')}</button>
            </div>
          `;
        })
        .join('');

      this.el.storeContent.innerHTML = `
        <div class="payout-summary" style="margin-bottom: 10px;">
          <span style="font-size: 0.85rem;">${this.tr('storeFairNotice')}</span>
        </div>
        <div class="codex-grid">${skus}</div>
        <div class="store-section-box">
          <div style="font-weight: 700; font-size: 0.9rem;">${this.tr('keyRedeemHeading')}</div>
          <div style="font-size: 0.82rem; color: var(--ink-secondary); margin: 4px 0 8px;">${this.tr('keyRedeemHint')}</div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <input type="text" id="input-license-key" class="seed-input" style="flex: 1; min-width: 200px;" placeholder="${this.tr('keyRedeemPlaceholder')}" />
            <button type="button" class="btn btn-sm btn-primary" id="btn-redeem-key">${this.tr('btnRedeemKey')}</button>
          </div>
        </div>
        <details class="store-section-box">
          <summary>${this.tr('devPreviewSummary')}</summary>
          <div class="settings-list" style="margin-top: 10px;">
            <label class="setting-row">
              <span>${this.tr('devChannelLabel')}</span>
              <select id="select-channel-override" class="seed-input" style="width: auto; text-transform: none;">
                <option value="" ${!m.channelOverride ? 'selected' : ''}>${this.tr('devChannelAuto')}</option>
                <option value="web_portal" ${m.channelOverride === 'web_portal' ? 'selected' : ''}>${this.tr('channelWebPortal')}</option>
                <option value="mobile_hybrid" ${m.channelOverride === 'mobile_hybrid' ? 'selected' : ''}>${this.tr('channelMobileHybrid')}</option>
                <option value="pc_premium" ${m.channelOverride === 'pc_premium' ? 'selected' : ''}>${this.tr('channelPcPremium')}</option>
              </select>
            </label>
            <label class="setting-row">
              <span>${this.tr('devSandboxModeLabel')}</span>
              <input type="checkbox" id="check-sandbox-store" ${m.sandboxStoreMode ? 'checked' : ''} />
            </label>
          </div>
        </details>
      `;

      this.el.storeContent.querySelectorAll('[data-buy-sku]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const productId = btn.dataset.buySku;
          const res = await purchaseStoreProduct({
            productId,
            profile: this.profile,
            channel: this.getChannel()
          });
          if (res.ok) {
            saveProfile(this.profile);
            this.sound.playRoundClear();
            this.showToast(this.tr('toastPurchaseSuccess', { product: this.tr(`sku_${productId}_name`) }));
            this.renderStoreModal();
            if (this.run && this.run.phase === 'shop') this.renderWorkshopPanel();
          } else if (res.reason === 'external_checkout') {
            this.showToast(this.tr('toastExternalCheckout'));
          } else if (res.reason === 'needs_sandbox_or_key') {
            this.showToast(this.tr('toastNeedKeyOrSandbox'));
          }
        });
      });

      const keyBtn = document.getElementById('btn-redeem-key');
      const keyInput = document.getElementById('input-license-key');
      keyBtn.addEventListener('click', async () => {
        keyBtn.disabled = true;
        try {
          const res = await verifyUnlockKeyWithBackend(this.profile, keyInput.value);
          if (res.ok) {
            saveProfile(this.profile);
            this.sound.playVictory();
            this.showToast(this.tr('toastKeySuccess', { product: this.tr(`sku_${res.productId}_name`) }));
            keyInput.value = '';
            this.renderStoreModal();
            if (this.run && this.run.phase === 'shop') this.renderWorkshopPanel();
          } else if (res.reason === 'duplicate') {
            this.showToast(this.tr('toastKeyDuplicate'));
          } else if (res.reason === 'claimed_other') {
            this.showToast(this.tr('toastKeyClaimedOther'));
          } else {
            this.showToast(this.tr('toastKeyInvalid', { reason: res.reason }));
          }
        } finally {
          keyBtn.disabled = false;
        }
      });

      document.getElementById('select-channel-override').addEventListener('change', (e) => {
        this.profile.monetization.channelOverride = e.target.value;
        saveProfile(this.profile);
        this.renderStoreModal();
        if (this.run && this.run.phase === 'shop') this.renderWorkshopPanel();
        if (!this.el.modalEndgame.hidden && this.run) {
          this.openEndgameModal(this.run.phase === 'victory');
        }
      });
      document.getElementById('check-sandbox-store').addEventListener('change', (e) => {
        this.profile.monetization.sandboxStoreMode = e.target.checked;
        saveProfile(this.profile);
      });
      return;
    }

    // Sync tab: DW1 bundle + Download Backup + 3-Slot Local Save Vault + Pluggable Cloud Backend
    const exportCode = exportSaveBundle(this.profile, this.run);
    const vault = (this.profile.saveVault && typeof this.profile.saveVault === 'object') ? this.profile.saveVault : {};
    const cloudUrl = this.escapeHtml((this.profile.monetization && this.profile.monetization.cloudEndpoint) || '');
    const vaultCards = ['1', '2', '3'].map((slot) => {
      const entry = vault[slot];
      const meta = entry
        ? `${this.escapeHtml(entry.label || '')} • ${this.escapeHtml(entry.savedAt || '')}`
        : this.tr('vaultSlotEmpty');
      return `
        <div class="vault-slot-card">
          <div>
            <strong style="font-size:0.84rem;">#${slot}</strong>
            <div style="font-size:0.74rem; color:var(--ink-secondary); margin-top:2px;">${meta}</div>
          </div>
          <div style="display:flex; gap:6px; margin-top:8px;">
            <button type="button" class="btn btn-sm btn-primary" data-vault-save="${slot}">${this.tr('btnVaultSave')}</button>
            <button type="button" class="btn btn-sm btn-teal" data-vault-load="${slot}" ${entry ? '' : 'disabled'}>${this.tr('btnVaultLoad')}</button>
          </div>
        </div>
      `;
    }).join('');

    this.el.storeContent.innerHTML = `
      <div class="store-section-box" style="margin-top: 0;">
        <div style="font-weight: 700; font-size: 0.9rem;">${this.tr('vaultHeading')}</div>
        <div class="vault-slots-grid" style="margin-top: 8px;">${vaultCards}</div>
      </div>
      <div class="store-section-box">
        <div style="font-weight: 700; font-size: 0.9rem;">${this.tr('cloudEndpointHeading')}</div>
        <div style="font-size: 0.78rem; color: var(--ink-secondary); margin-top: 4px;">${this.tr('cloudEndpointHint')}</div>
        <div style="display:flex; flex-wrap:wrap; gap:8px; margin-top:8px; align-items:center;">
          <input id="input-cloud-endpoint" class="seed-input" type="url" style="flex:1; min-width:200px; text-transform:none;" value="${cloudUrl}" placeholder="${this.tr('cloudEndpointPlaceholder')}" />
          <button type="button" class="btn btn-sm btn-primary" id="btn-cloud-push">${this.tr('btnCloudPush')}</button>
          <button type="button" class="btn btn-sm btn-teal" id="btn-cloud-pull">${this.tr('btnCloudPull')}</button>
        </div>
      </div>
      <div class="store-section-box">
        <div style="font-weight: 700; font-size: 0.9rem;">${this.tr('syncExportHeading')}</div>
        <div style="font-size: 0.82rem; color: var(--ink-secondary); margin-top: 4px;">${this.tr('syncExportDesc')}</div>
        <textarea id="textarea-save-export" class="sync-textarea" readonly>${exportCode}</textarea>
        <div style="margin-top: 8px; display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap;">
          <button type="button" class="btn btn-sm" id="btn-download-save-file">${this.tr('btnDownloadSaveFile')}</button>
          <button type="button" class="btn btn-sm btn-primary" id="btn-copy-save-code">${this.tr('btnCopySaveCode')}</button>
        </div>
      </div>
      <div class="store-section-box">
        <div style="font-weight: 700; font-size: 0.9rem;">${this.tr('syncImportHeading')}</div>
        <textarea id="textarea-save-import" class="sync-textarea" placeholder="${this.tr('syncImportPlaceholder')}"></textarea>
        <div style="margin-top: 8px; display: flex; justify-content: flex-end;">
          <button type="button" class="btn btn-sm btn-teal" id="btn-import-save-code">${this.tr('btnImportSaveCode')}</button>
        </div>
      </div>
    `;

    const applyImportedState = (importedProfile, importedRun, keepCloud = true) => {
      const prevVault = this.profile.saveVault ? { ...this.profile.saveVault } : {};
      const prevEndpoint = this.profile.monetization ? this.profile.monetization.cloudEndpoint || '' : '';
      importedProfile.saveVault = { ...prevVault, ...(importedProfile.saveVault || {}) };
      if (keepCloud && prevEndpoint && (!importedProfile.monetization || !importedProfile.monetization.cloudEndpoint)) {
        if (!importedProfile.monetization) importedProfile.monetization = {};
        importedProfile.monetization.cloudEndpoint = prevEndpoint;
      }
      saveProfile(importedProfile);
      this.profile = loadProfile();
      if (importedRun) {
        this.run = importedRun;
        this.activeSim = null;
        saveActiveRun(this.run);
      }
      this.applyFontScale();
      this.applyActiveTheme();
      this.sound.applySettings(this.profile.settings);
      this.setLanguage(this.profile.settings.lang || 'en');
    };

    this.el.storeContent.querySelectorAll('[data-vault-save]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.vaultSave;
        if (!this.profile.saveVault || typeof this.profile.saveVault !== 'object') this.profile.saveVault = {};
        // shortcut: strip saveVault from the bundle snapshot to avoid nested quadratic growth
        const profileClone = { ...this.profile, saveVault: {} };
        const bundle = exportSaveBundle(profileClone, this.run);
        const label = this.run
          ? `S${this.run.sector}-${this.run.roundInSector} (${formatNumber((this.run.stats && this.run.stats.totalOutput) || 0)})`
          : `${this.profile.callsign || 'FOREMAN'}`;
        this.profile.saveVault[slot] = {
          savedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
          label,
          bundle
        };
        saveProfile(this.profile);
        this.sound.playClick();
        this.showToast(this.tr('toastVaultSaved', { slot }));
        this.renderStoreModal();
      });
    });

    this.el.storeContent.querySelectorAll('[data-vault-load]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = btn.dataset.vaultLoad;
        const entry = this.profile.saveVault && this.profile.saveVault[slot];
        if (!entry || !entry.bundle) return;
        const res = importSaveBundle(entry.bundle);
        if (!res.ok) {
          this.showToast(this.tr('toastSaveInvalid', { reason: res.reason }));
          return;
        }
        applyImportedState(res.profile, res.run, true);
        this.sound.playVictory();
        this.showToast(this.tr('toastVaultLoaded', { slot }));
        this.renderStoreModal();
      });
    });

    const cloudInput = document.getElementById('input-cloud-endpoint');
    const persistCloudEndpoint = () => {
      if (!this.profile.monetization) this.profile.monetization = {};
      this.profile.monetization.cloudEndpoint = String(cloudInput.value || '').trim().replace(/\/+$/, '');
      saveProfile(this.profile);
    };
    cloudInput.addEventListener('change', persistCloudEndpoint);

    document.getElementById('btn-cloud-push').addEventListener('click', async () => {
      persistCloudEndpoint();
      const res = await syncCloudSave(this.profile, this.run, 'push');
      if (res.ok) {
        this.sound.playRoundClear();
        this.showToast(this.tr('toastCloudPushed'));
      } else {
        this.showToast(this.tr('toastCloudError', { reason: res.reason }));
      }
    });

    document.getElementById('btn-cloud-pull').addEventListener('click', async () => {
      persistCloudEndpoint();
      const res = await syncCloudSave(this.profile, null, 'pull');
      if (!res.ok) {
        this.showToast(this.tr('toastCloudError', { reason: res.reason }));
        return;
      }
      applyImportedState(res.profile, res.run, true);
      this.sound.playVictory();
      this.showToast(this.tr('toastCloudPulled'));
      this.renderStoreModal();
    });

    document.getElementById('btn-download-save-file').addEventListener('click', () => {
      const blob = new Blob([exportCode], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dropworks-save-${(this.profile.callsign || 'foreman').toLowerCase()}.dw1.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      this.sound.playClick();
    });

    document.getElementById('btn-copy-save-code').addEventListener('click', () => {
      const ta = document.getElementById('textarea-save-export');
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(ta.value).catch(() => {});
      } else {
        ta.select();
      }
      this.sound.playClick();
      this.showToast(this.tr('toastSaveCopied'));
    });

    document.getElementById('btn-import-save-code').addEventListener('click', () => {
      const raw = document.getElementById('textarea-save-import').value;
      const res = importSaveBundle(raw);
      if (!res.ok) {
        this.showToast(this.tr('toastSaveInvalid', { reason: res.reason }));
        return;
      }
      applyImportedState(res.profile, res.run, true);
      this.sound.playVictory();
      this.showToast(this.tr('toastSaveImported'));
      this.renderStoreModal();
    });
  }

  escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  maybeUploadLatestRunToCloud() {
    if (!getCloudApiBase(this.profile)) return;
    const latest = Array.isArray(this.profile.leaderboardRuns)
      ? this.profile.leaderboardRuns.find((e) => !e.isImported)
      : null;
    if (!latest) return;
    syncCloudLeaderboard(this.profile, latest).catch(() => {});
  }

  openLeaderboardModal(tab = 'daily') {
    this.activeLeaderboardTab = tab === 'alltime' ? 'alltime' : 'daily';
    if (this.el.inputLbCallsign) {
      this.el.inputLbCallsign.value = this.profile.callsign || 'FOREMAN';
    }
    this.sound.playClick();
    this.el.modalLeaderboard.hidden = false;
    this.renderLeaderboardModal();

    if (getCloudApiBase(this.profile)) {
      syncCloudLeaderboard(this.profile, null, '').then((res) => {
        if (res.ok && Array.isArray(res.entries)) {
          this.cloudLeaderboardCache = res.entries;
          if (!this.el.modalLeaderboard.hidden) this.renderLeaderboardModal();
        }
      }).catch(() => {});
    }
  }

  renderLeaderboardModal() {
    if (!this.el.leaderboardTableWrap) return;
    const tab = this.activeLeaderboardTab;
    this.el.leaderboardTabs.querySelectorAll('[data-lb-tab]').forEach((btn) => {
      btn.classList.toggle('btn-primary', btn.dataset.lbTab === tab);
    });

    const todaySeed = getTodayDailySeed();
    const myCallsign = this.profile.callsign || 'FOREMAN';
    const localRuns = Array.isArray(this.profile.leaderboardRuns) ? this.profile.leaderboardRuns : [];
    const cloudRuns = Array.isArray(this.cloudLeaderboardCache) ? this.cloudLeaderboardCache : [];

    let rows = [];
    if (tab === 'daily') {
      const rivals = generateDailyRivalEntries(todaySeed);
      const localDaily = localRuns
        .filter((r) => r.mode === 'daily' && r.seed === todaySeed)
        .map((r) => ({ ...r, isYou: !r.isImported, isFriend: Boolean(r.isImported) }));
      const cloudDaily = cloudRuns
        .filter((r) => r.seed === todaySeed)
        .map((r) => ({ ...r, isFriend: true }));
      rows = [...rivals, ...localDaily, ...cloudDaily];
    } else {
      const localAll = localRuns.map((r) => ({ ...r, isYou: !r.isImported, isFriend: Boolean(r.isImported) }));
      const cloudAll = cloudRuns.map((r) => ({ ...r, isFriend: true }));
      rows = [...localAll, ...cloudAll];
    }

    // Deduplicate identical entries (preferring local YOU badge over cloud copy)
    const seen = new Set();
    const deduped = [];
    rows.sort((a, b) => (b.totalOutput || 0) - (a.totalOutput || 0));
    for (const r of rows) {
      const key = `${r.callsign || myCallsign}|${r.seed}|${r.totalOutput}|${r.bestDrop}`;
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(r);
    }

    if (deduped.length === 0) {
      this.el.leaderboardTableWrap.innerHTML = `<div class="empty-note" style="padding:18px; text-align:center;">${this.tr('lbEmpty')}</div>`;
      return;
    }

    const bodyRows = deduped.slice(0, 25).map((r, idx) => {
      const badge = r.isBot
        ? `<span class="badge">${this.tr('lbBadgeBot')}</span>`
        : r.isYou
          ? `<span class="badge badge-mint">${this.tr('lbBadgeYou')}</span>`
          : `<span class="badge badge-brass">${this.tr('lbBadgeFriend')}</span>`;
      const rowCls = r.isYou ? ' class="lb-row-you"' : '';
      const modeTag = r.mode === 'daily' ? `📅 ${this.escapeHtml(r.seed)}` : this.escapeHtml(r.seed || 'STD');
      const sectorTxt = `${r.sector || 1}-${r.round || 1}${r.won ? ' ★' : ''}`;
      return `
        <tr${rowCls}>
          <td><strong>#${idx + 1}</strong></td>
          <td>${this.escapeHtml(r.callsign || myCallsign)} ${badge}</td>
          <td style="font-family:var(--font-mono); font-size:0.76rem;">${modeTag}</td>
          <td style="font-family:var(--font-mono);">${sectorTxt}</td>
          <td style="font-family:var(--font-mono);">${formatNumber(r.bestDrop || 0)}</td>
          <td style="font-family:var(--font-mono); font-weight:700; color:var(--brass);">${formatNumber(r.totalOutput || 0)}</td>
        </tr>
      `;
    }).join('');

    this.el.leaderboardTableWrap.innerHTML = `
      <table class="leaderboard-table">
        <thead>
          <tr>
            <th>${this.tr('lbColRank')}</th>
            <th>${this.tr('lbColForeman')}</th>
            <th>${this.tr('lbColMode')}</th>
            <th>${this.tr('lbColSector')}</th>
            <th>${this.tr('lbColBestDrop')}</th>
            <th>${this.tr('lbColTotal')}</th>
          </tr>
        </thead>
        <tbody>${bodyRows}</tbody>
      </table>
    `;
  }
}

