/**
 * DROPWORKS Bilingual Localization (English & Vietnamese),
 * New-Player Strategy Guide, and 5-Step Interactive Tutorial Definitions.
 * Zero external dependencies — bundled identically in ES modules & standalone HTML.
 */

export const SUPPORTED_LANGUAGES = ['en', 'vi'];

export const UI_STRINGS = {
  en: {
    brandSub: 'FOUNDRY OS v1.0',
    navNewModes: 'New / Modes',
    navGuide: '? Guide',
    navHopper: 'Hopper',
    navCodex: 'Codex',
    navSfx: '🔊 SFX',
    navMuted: '🔇 Muted',
    navSettings: 'Settings',
    navLangBtn: '🌐 EN',

    installTitle: 'INSTALLING: {glyph} {name}',
    installSub: '{summary} — Click any peg slot on the machine or press Smart-Place.',
    btnSmartPlace: 'Smart-Place',
    btnCancel: 'Cancel',

    inspectorDefault: 'Aim along the top rail & click or press SPACE to drop. Hover any peg to inspect.',
    inspectorLive: 'Drop in progress — trigger MAG-PULSE [SPACE / Right-Click] to kick orbs upward!',
    inspectorInstall: 'Select any peg slot on the machine to install {name}.',
    inspectorReady: 'READY',
    inspectorLiveTag: 'LIVE',
    inspectorInstallTag: 'INSTALL',
    inspectorSlot: 'SLOT #{slot}',
    inspectorScaled: ' (+{bonus} scaled)',
    popupInstalled: 'INSTALLED {name}!',

    btnDropOrb: 'DROP ORB',
    btnPulse: '⚡ PULSE',
    btnCycle: '↻ CYCLE',
    speedTooltip: 'Toggle Physics Speed',

    statSector: 'Sector',
    statDropsLeft: 'Drops Left',
    statBullion: 'Bullion',
    statCombo: 'Combo',

    roundStandard: 'STANDARD QUOTA',
    roundRefinery: 'REFINERY QUOTA',
    roundBoss: 'BOSS TRIBULATION QUOTA',
    roundLabel: 'SECTOR {sector}-{round} • {type}',

    bossActive: 'ACTIVE TRIBULATION: {name}',
    bossForecast: 'Round {sector}-3 Boss Forecast: {name}',

    odometerTitle: 'Kinetic Output Computer',
    gateReady: 'READY',
    gateCurrent: 'GATE ×{mult}',
    gateLast: 'LAST GATE ×{mult}',
    odoSparks: 'Sparks',
    odoHeat: 'Heat',
    odoOutput: 'Drop Output',

    relicsTitle: 'Relic Modules',
    relicsHint: 'Hover for details • ←/→ reorder',
    relicSlotEmpty: 'Slot {num}',
    relicMoveLeft: 'Move Left',
    relicMoveRight: 'Move Right',
    relicSellTitle: 'Sell for ${refund}',

    hopperQueueTitle: 'Launch Hopper Queue',
    btnEditHopper: 'Edit Hopper',
    orbNextPrefix: 'NEXT: ',

    workshopTitle: '⚙ Foundry Workshop',
    btnReroll: '↻ Reroll (${cost})',
    btnNextRound: 'NEXT ROUND ▶',
    payoutCleared: '✓ Sector {sector}-{round} Cleared!',
    payoutBase: 'Base +${amount}',
    payoutUnused: 'Unused Drops +${amount}',
    payoutInterest: 'Interest +${amount}',
    payoutBoss: 'Auditor Clear +${amount}',
    payoutTotal: 'Total Payout: +${amount}',
    blueprintHeading: '★ Free Post-Round Blueprint (Pick 1 to Install)',
    blueprintFreePick: '1 FREE PICK',
    blueprintClaimed: '✓ CLAIMED',
    btnClaimed: 'Claimed',
    btnSmartPlaceNow: 'Smart-Place Now ▶',
    btnInstallFree: 'Install FREE',
    shopPegsHeading: 'Gadget Pegs (Install onto Board)',
    btnInstalled: 'Installed',
    btnBuyInstall: 'Buy & Install (${cost})',
    shopRelicsOrbsHeading: 'Relic Modules & Specialty Orbs',
    tagRelic: 'RELIC • {rarity}',
    tagHopperOrb: 'HOPPER ORB',
    btnEquipped: 'Equipped',
    btnSlotsFull: 'Slots Full (5/5)',
    btnEquipRelic: 'Equip Relic (${cost})',
    btnAddedHopper: 'Added to Hopper',
    btnAddOrb: 'Add Orb (${cost})',

    sandboxTitle: '🧪 Sandbox Engineer Palette',
    btnResetBoard: 'Reset Board',
    btnArmPegBrush: 'Arm Peg Brush',
    btnSandboxAddRelic: '+ Equip Relic',
    btnSandboxAddOrb: '+ Queue Orb',
    toastSandboxRelicFull: 'Relic already equipped or 5/5 slots full.',

    titleLead:
      'Engineer a custom pegboard machine, chain <strong>Sparks × Heat</strong> combos, fire active <strong>MAG-PULSES</strong> mid-drop, and conquer 8 escalating Sector Quotas.',
    btnResumeBoard: 'Resume Current Board ✕',
    btnTitleGuide: '📖 How to Play',
    resumeDetected: 'Saved Shift Detected:',
    resumeDesc: '{table} • Sector {sector}-{round} • ${cash} Bullion',
    btnResumeSaved: 'Resume Saved Run ▶',
    titleStep1: '1. Select Foundry Machine Table',
    titleStep2: '2. Select Shift Difficulty',
    stakeMeta: '${cash} Start • {scale}× Quota',
    labelSeed: 'Optional Seed:',
    seedPlaceholder: 'RANDOM',
    btnSandboxLab: '🧪 Sandbox Lab',
    btnDailyChallenge: '📅 Daily Challenge',
    btnStartTutorial: '🎓 Guided Tutorial',
    btnStartShift: 'START SHIFT ▶',
    statsRunsWins: 'RUNS: {runs} | WINS: {wins}',
    statsBestDrop: 'BEST DROP: {best}',
    statsToday: 'TODAY ({seed}): {val}',
    statsUnplayed: 'UNPLAYED',

    modeDaily: 'DAILY [{seed}]',
    modeSandbox: 'SANDBOX LAB',
    modeSeed: 'SEED {seed}',

    magTitle: 'Orb Launch Hopper',
    btnClose: 'Close ✕',
    magDesc:
      'Orbs are drawn in shuffled cycles from your Hopper. You can scrap unwanted orbs for <strong>$2 Bullion</strong> (minimum 3 orbs).',
    magMinOrbs: 'Min 3 Orbs',
    magScrapOrb: 'Scrap Orb (${cost})',

    codexTitle: 'Foundry Codex & Milestones',
    tabPegs: 'Gadget Pegs (20)',
    tabRelics: 'Relics (23)',
    tabOrbs: 'Orbs (8)',
    tabBosses: 'Tribulations (8)',
    tabAchievements: 'Milestones (12)',
    codexNew: 'NEW',
    codexDiscovered: 'DISCOVERED',
    codexSectorMin: 'Sector {min}+',
    codexUnlocked: 'UNLOCKED',
    codexLocked: 'LOCKED',

    guideTitle: '📖 Player Guide & Strategy Manual',
    guideLead: 'Learn the core loop, scoring math, active skills, and synergy tricks in 60 seconds.',
    btnGuideStartTutorial: '🎓 Start Interactive Tutorial',
    tutorialBadge: 'TUTORIAL • STEP {step}/{total}',
    btnTutorialPrev: '◀ Back',
    btnTutorialNext: 'Next ▶',
    btnTutorialFinish: 'Finish ✓',
    btnTutorialSkip: 'Skip ✕',
    toastTutorialComplete: '🎓 Tutorial Complete! Enjoy your shift, Foreman!',

    settingsTitle: 'Audio, Language & Accessibility',
    settingLanguage: 'Language / Ngôn ngữ',
    settingSfx: 'Sound Effects Volume',
    settingMusic: 'Foundry Ambience Hum',
    settingShake: 'Impact Screen Shake',
    settingReducedMotion: 'Reduced Motion',
    settingHighContrast: 'High-Contrast Peg Glyphs',
    btnReplayTutorial: '🎓 Replay Interactive Tutorial',

    toastMilestone: '🏆 Milestone Unlocked: {name}',
    toastQuotaSmashed: 'Quota Smashed! +${amount} Bullion',
    toastReceiptCopied: 'Run Receipt copied to clipboard!',
    toastReceiptFallback: 'Select the receipt box to copy.',

    endgameVictoryTitle: '🏆 GRAND FOUNDRY VICTORY!',
    endgameDefeatTitle: '⚙ QUOTA SHORTFALL',
    endgameVictorySub:
      'You conquered Sector 8-3 (The Grand Overseer)! Copy your Run Receipt or push your machine into Endless Overdrive.',
    endgameDefeatSub: 'Your shift ended in Sector {sector}-{round} ({output} / {quota}).',
    btnCopyReceipt: '📋 Copy Run Receipt',
    btnEndless: '∞ Enter Endless Overdrive',
    btnNewShift: 'New Shift ▶',

    receiptVictory: '🏆 VICTORY',
    receiptSector: '⚙ SECTOR {sector}-{round}',
    receiptLineTable: 'Table: {table} ({stake})',
    receiptLineScore: 'Best Drop: {best} | Total: {total}',
    receiptLineCombo: 'Max Combo: {combo}x | Gadgets: {gadgets}/{totalPegs}',
    receiptLineRelics: 'Relics: {relics}',
    receiptNone: 'None',

    rarityStarter: 'starter',
    rarityCommon: 'common',
    rarityUncommon: 'uncommon',
    rarityRare: 'rare',
    rarityLegendary: 'legendary',

    navLoadout: '🛠 Loadout',
    btnManageShort: '🛠 Manage',
    settingFontScale: 'UI Font Size',
    fontScaleNormal: 'Standard (100%)',
    fontScaleLarge: 'Large (108%)',
    fontScaleXL: 'Extra Large (116%)',

    interestSub: 'Interest +${amount} (max ${cap})',
    quotaRemaining: 'Need {amount}',
    quotaMet: '✓ QUOTA MET!',

    relicDetailDefault: 'Tap or hover any equipped Relic to read its full effect.',
    loadoutTitle: '🛠 Active Loadout & Board Manager',
    loadoutTabPegs: 'Board Pegs ({count})',
    loadoutTabRelics: 'Equipped Relics ({count}/5)',
    loadoutTabOrbs: 'Orb Hopper ({count})',
    loadoutSummaryPegs: 'Gadgets: {gadgets} • Iron Pins: {iron} • Boosted by Amp: {amped}',
    loadoutSummaryRelics: 'Relics Equipped: {count}/5 • Next Interest: +${interest}',
    loadoutSummaryOrbs: 'Hopper Size: {count} orbs • Equal chance per cycle',
    loadoutNoGadgets: 'No upgraded Gadget Pegs yet. Clear a round to draft free Blueprints!',
    loadoutNoRelics: 'No Relics equipped yet. Buy Relic Modules in the Foundry Workshop.',
    loadoutBoardLocked: 'Board rearranging is unlocked in the Workshop, Sandbox, or before your 1st Drop of a round.',
    laneLeft: 'Left',
    laneCenter: 'Center',
    laneRight: 'Right',
    tagAmped: '+{pct}% AMP',
    btnMoveSwap: '⇄ Move / Swap',
    btnSalvagePeg: '♻ Salvage +${refund}',
    btnReplaceHere: '⚡ Replace Here',
    btnSellRelicFull: '💰 Sell +${refund}',
    orbChanceLabel: '{pct}% chance',

    relocateBannerTitle: 'MOVING: {glyph} {name} (SLOT #{slot})',
    relocateBannerSub: 'Click any other peg on the board to swap positions, or salvage it for Bullion.',
    inspectorRelocate: 'Moving {name} — click another peg slot to swap positions!',
    popupSwapped: 'SWAPPED!',
    toastPegSwapped: '⇄ Swapped peg slots #{a} ↔ #{b}',
    toastPegSalvaged: '♻ Salvaged {name} (+${refund} Bullion)',
    toastBlueprintReminder: '★ You still have 1 FREE Blueprint! Click NEXT ROUND again to skip it.',

    btnSwapRelic: '⇄ Swap Relic (${cost})',
    swapBoxTitle: '⇄ Replace an Equipped Relic with {name} (${cost}):',
    swapNetPay: 'Pay ${amount}',
    swapNetGain: 'Get +${amount}',
    toastRelicSwapped: '⇄ Replaced {oldName} with {newName}!',

    navStore: '★ Store',
    btnTitleStore: '★ Store & Themes',
    storeTitle: '★ Foundry Store, Themes & Sync',
    storeTabThemes: 'Themes',
    storeTabPasses: 'Packs & Key',
    storeTabSync: 'Save Sync',
    channelPcPremium: 'PC PREMIUM',
    channelMobileHybrid: 'MOBILE HYBRID',
    channelWebPortal: 'WEB PORTAL',
    storeFairNotice: 'Fair-Play Guarantee: No pay-to-win stats and Daily Challenge leaderboards stay strictly pure. Pro Pass removes rewarded wait breaks.',

    theme_classic_iron_name: 'Classic Iron',
    theme_classic_iron_desc: 'Default warm obsidian & brass foundry.',
    theme_cryo_cobalt_name: 'Cryo Cobalt',
    theme_cryo_cobalt_desc: 'Unlock by winning a run (Grand Foreman) or owning Pro Pass / Packs.',
    theme_gilded_brass_name: 'Gilded Brass',
    theme_gilded_brass_desc: 'Unlock with Cosmetic Pack or Founder Bundle.',
    theme_crimson_overclock_name: 'Crimson Overclock',
    theme_crimson_overclock_desc: 'Unlock by winning Master Overclock or owning Cosmetic Pack / Founder Bundle.',
    btnThemeActive: '✓ Active',
    btnThemeApply: 'Apply Theme',
    btnThemeLocked: '🔒 Unlock in Packs',

    sku_pro_pass_name: 'Pro Pass (No Ads)',
    sku_pro_pass_desc: 'Instant rewarded supplies & bailouts with zero ad wait + Cryo Cobalt theme.',
    sku_cosmetic_pack_name: 'Foundry Cosmetic Pack',
    sku_cosmetic_pack_desc: 'All 3 premium themes + ★ Supporter Badge on shareable run receipts.',
    sku_founder_bundle_name: 'Founder Bundle (Best Value)',
    sku_founder_bundle_desc: 'Everything in Pro Pass + Cosmetic Pack (no ads, all themes, ★ Supporter Badge).',
    btnSkuOwned: '✓ Owned',
    btnSkuBuy: 'Unlock',

    keyRedeemHeading: 'Offline License Key (itch.io / Bundle)',
    keyRedeemHint: 'Enter a DW26-SKU-NONCE-SIG key to unlock permanently offline on this device.',
    keyRedeemPlaceholder: 'DW26-FND-XXXXXX-XXXXXX',
    btnRedeemKey: 'Redeem Key',
    toastKeySuccess: '★ Key redeemed! Unlocked {product}.',
    toastKeyDuplicate: 'This key was already activated on this profile.',
    toastKeyInvalid: 'Invalid license key ({reason}).',
    toastPurchaseSuccess: '★ Unlocked {product}!',
    toastNeedKeyOrSandbox: 'Live billing is not attached on this web build. Enter a DW26 key or enable Sandbox Store in Developer Preview below.',
    toastExternalCheckout: 'Opened external checkout in a new tab. Redeem your DW26 key once received.',
    devPreviewSummary: 'Developer / QA Channel Preview',
    devChannelLabel: 'Force Distribution Channel',
    devChannelAuto: 'Auto-Detect',
    devSandboxModeLabel: 'Enable Sandbox Test Purchases (Free Local Unlock)',

    syncExportHeading: 'Export Cross-Device Save Code',
    syncExportDesc: 'Copy this DW1 bundle to transfer your progress, themes, and active shift between PC and Mobile.',
    btnCopySaveCode: '📋 Copy Save Code',
    syncImportHeading: 'Import Save Code',
    syncImportPlaceholder: 'Paste DW1.XXXXXX... code here',
    btnImportSaveCode: 'Import Save',
    toastSaveCopied: '📋 Save bundle copied to clipboard!',
    toastSaveImported: '✓ Save bundle imported and applied!',
    toastSaveInvalid: 'Invalid or corrupted save code ({reason}).',

    rewardBarLabel: '🎬 Optional Sponsor Supply',
    rewardBarLabelPro: '★ PRO Instant Supply',
    btnAdSupply: '🎬 +$4 Supply',
    btnAdSupplyPro: '★ +$4 Supply',
    btnAdReroll: '🎬 Free Reroll',
    btnAdRerollPro: '★ Free Reroll',
    btnAdClaimed: '✓ Claimed',
    btnEndgameBailout: '🎬 +2 Emergency Drops',
    btnEndgameBailoutPro: '★ +2 Emergency Drops',
    adBreakTitle: '🎬 Foundry Sponsor Break',
    adBreakDesc: 'Simulated rewarded break (replaced automatically by CrazyGames, Poki, or native AdMob SDKs).',
    adBreakTimer: '{sec}s',
    toastRewardSupply: '★ Supply claimed: +$4 Bullion!',
    toastRewardReroll: '↻ Free Workshop Reroll claimed!',
    toastRewardBailout: '⚡ Emergency Bailout: +2 Drops remaining!',
    toastAdCancelled: 'Reward break cancelled — no reward granted.',

    settingTouchFire: 'Touch Aim & Fire',
    touchFireButton: 'Drag to Aim + Tap DROP',
    touchFireRelease: 'Drag & Release to Fire',
    settingHaptics: 'Touch Haptic Vibration',

    btnComparePegs: '⇄ Compare & Replace',
    loadoutSortSlot: 'Sort: Slot #',
    loadoutSortRarity: 'Sort: Rarity ↑',
    loadoutReplacingPeg: 'Installing {glyph} {name} — pick a peg below to replace:',
    loadoutReplacingRelic: 'Swapping in {glyph} {name} (${cost}) — pick a relic to replace:',

    navLeaderboard: '🏆 Ranks',
    btnOpenLeaderboard: '🏆 Ranks',
    leaderboardTitle: '🏆 Foundry Leaderboards',
    lbTabDaily: '📅 Daily Challenge',
    lbTabAllTime: '🔥 Gameplay Records',
    lbColRank: '#',
    lbColForeman: 'Foreman',
    lbColMode: 'Mode',
    lbColSector: 'Sector',
    lbColBestDrop: 'Best Drop',
    lbColTotal: 'Total Output',
    lbBadgeBot: 'RIVAL',
    lbBadgeYou: 'YOU',
    lbBadgeFriend: 'PROOF',
    lbEmpty: 'No recorded runs yet — finish a shift or import a DWR1 proof!',
    labelCallsign: 'Callsign:',
    btnSaveCallsign: 'Save',
    btnCopyRunProof: '📤 Copy Best Proof',
    btnImportRunProof: 'Import Proof',
    toastCallsignSaved: 'Callsign updated: {name}',
    toastProofCopied: '📤 Signed run proof copied!',
    toastProofImported: '✓ Verified run proof added to leaderboard!',
    toastProofInvalid: 'Invalid run proof ({reason}).',

    eventBannerTag: 'FOUNDRY EVENT',
    eventResolvedTag: '✓ RESOLVED',
    toastEventResolved: 'Event resolved: {name}',
    toastEventNeedCash: 'Not enough Bullion for Choice A — try Choice B!',
    toastEventRelicsFull: 'Relic rack is full (5/5) — choose Choice B!',

    vaultHeading: 'Local Save Vault (3 Slots)',
    vaultSlotEmpty: 'Empty Slot',
    btnVaultSave: 'Save',
    btnVaultLoad: 'Load',
    btnDownloadSaveFile: '⬇ Download Backup',
    cloudEndpointHeading: 'Real Backend / Cloud Server (Optional)',
    cloudEndpointHint: 'Leave blank for offline mode, or enter your running `npm run server:backend` URL (e.g. http://127.0.0.1:8787) to verify DW26 keys, sync saves, and share live leaderboards.',
    cloudEndpointPlaceholder: 'http://127.0.0.1:8787',
    btnCloudPush: '☁ Push Save',
    btnCloudPull: '☁ Pull Save',
    toastVaultSaved: 'Saved profile & run to Slot #{slot}.',
    toastVaultLoaded: 'Loaded Slot #{slot}!',
    toastCloudPushed: '☁ Cloud save synced!',
    toastCloudPulled: '☁ Cloud save restored!',
    toastCloudError: 'Cloud sync failed ({reason}).',
    toastKeyClaimedOther: 'This key was already claimed by another Foreman!'
  },

  vi: {
    brandSub: 'HỆ ĐIỀU HÀNH LÒ ĐÚC v1.0',
    navNewModes: 'Mới / Chế độ',
    navGuide: '? Hướng dẫn',
    navHopper: 'Băng đạn',
    navCodex: 'Từ điển',
    navSfx: '🔊 Âm thanh',
    navMuted: '🔇 Đã tắt',
    navSettings: 'Cài đặt',
    navLangBtn: '🌐 VI',

    installTitle: 'ĐANG LẮP: {glyph} {name}',
    installSub: '{summary} — Nhấn vào bất kỳ chốt nào trên bàn máy hoặc bấm Lắp thông minh.',
    btnSmartPlace: 'Lắp thông minh',
    btnCancel: 'Hủy',

    inspectorDefault: 'Rê chuột dọc thanh ray trên để ngắm & nhấn chuột hoặc SPACE để thả. Rê qua chốt để xem chi tiết.',
    inspectorLive: 'Bóng đang rơi — kích hoạt XUNG TỪ [SPACE / Chuột phải] để hất bóng bay ngược lên!',
    inspectorInstall: 'Chọn một vị trí chốt bất kỳ trên bàn máy để lắp {name}.',
    inspectorReady: 'SẴN SÀNG',
    inspectorLiveTag: 'ĐANG RƠI',
    inspectorInstallTag: 'ĐANG LẮP',
    inspectorSlot: 'Ô #{slot}',
    inspectorScaled: ' (+{bonus} đã rèn)',
    popupInstalled: 'ĐÃ LẮP {name}!',

    btnDropOrb: 'THẢ BÓNG',
    btnPulse: '⚡ XUNG TỪ',
    btnCycle: '↻ ĐỔI',
    speedTooltip: 'Đổi tốc độ vật lý',

    statSector: 'Khu vực',
    statDropsLeft: 'Lượt thả',
    statBullion: 'Vàng thỏi',
    statCombo: 'Combo',

    roundStandard: 'ĐỊNH MỨC TIÊU CHUẨN',
    roundRefinery: 'ĐỊNH MỨC TINH LUYỆN',
    roundBoss: 'ĐỊNH MỨC TRÙM KHU VỰC',
    roundLabel: 'KHU {sector}-{round} • {type}',

    bossActive: 'HIỆU ỨNG TRÙM ĐANG BẬT: {name}',
    bossForecast: 'Dự báo Trùm vòng {sector}-3: {name}',

    odometerTitle: 'Máy tính Sản lượng Động năng',
    gateReady: 'SẴN SÀNG',
    gateCurrent: 'CỔNG ×{mult}',
    gateLast: 'CỔNG TRƯỚC ×{mult}',
    odoSparks: 'Tia lửa',
    odoHeat: 'Nhiệt',
    odoOutput: 'Sản lượng',

    relicsTitle: 'Mô-đun Cổ vật',
    relicsHint: 'Rê để xem • ←/→ đổi thứ tự',
    relicSlotEmpty: 'Ô {num}',
    relicMoveLeft: 'Dịch trái',
    relicMoveRight: 'Dịch phải',
    relicSellTitle: 'Bán lấy ${refund}',

    hopperQueueTitle: 'Hàng đợi Băng đạn',
    btnEditHopper: 'Sửa băng đạn',
    orbNextPrefix: 'KẾ TIẾP: ',

    workshopTitle: '⚙ Xưởng Lò Đúc',
    btnReroll: '↻ Đổi mới (${cost})',
    btnNextRound: 'VÒNG TIẾP ▶',
    payoutCleared: '✓ Vượt Khu {sector}-{round}!',
    payoutBase: 'Lương +${amount}',
    payoutUnused: 'Lượt dư +${amount}',
    payoutInterest: 'Lãi +${amount}',
    payoutBoss: 'Thưởng Trùm +${amount}',
    payoutTotal: 'Tổng nhận: +${amount}',
    blueprintHeading: '★ Bản thiết kế Miễn phí sau vòng (Chọn 1 để lắp)',
    blueprintFreePick: '1 LƯỢT MIỄN PHÍ',
    blueprintClaimed: '✓ ĐÃ NHẬN',
    btnClaimed: 'Đã nhận',
    btnSmartPlaceNow: 'Lắp thông minh ngay ▶',
    btnInstallFree: 'Lắp MIỄN PHÍ',
    shopPegsHeading: 'Chốt Công nghệ (Lắp lên bàn máy)',
    btnInstalled: 'Đã lắp',
    btnBuyInstall: 'Mua & Lắp (${cost})',
    shopRelicsOrbsHeading: 'Cổ vật & Bóng đặc biệt',
    tagRelic: 'CỔ VẬT • {rarity}',
    tagHopperOrb: 'BÓNG MỚI',
    btnEquipped: 'Đã gắn',
    btnSlotsFull: 'Đầy ô (5/5)',
    btnEquipRelic: 'Gắn Cổ vật (${cost})',
    btnAddedHopper: 'Đã thêm vào băng đạn',
    btnAddOrb: 'Thêm bóng (${cost})',

    sandboxTitle: '🧪 Bảng Kỹ sư Sandbox',
    btnResetBoard: 'Đặt lại bàn',
    btnArmPegBrush: 'Chọn cọ lắp chốt',
    btnSandboxAddRelic: '+ Gắn Cổ vật',
    btnSandboxAddOrb: '+ Thêm bóng',
    toastSandboxRelicFull: 'Cổ vật đã được gắn hoặc đã đầy 5/5 ô.',

    titleLead:
      'Tự lắp ráp bàn máy chốt cơ khí, nối chuỗi combo <strong>Tia lửa × Nhiệt</strong>, kích hoạt <strong>XUNG TỪ</strong> giữa không trung và chinh phục 8 Khu vực thử thách.',
    btnResumeBoard: 'Quay lại bàn hiện tại ✕',
    btnTitleGuide: '📖 Hướng dẫn chơi',
    resumeDetected: 'Phát hiện ca chơi đang lưu:',
    resumeDesc: '{table} • Khu {sector}-{round} • ${cash} Vàng thỏi',
    btnResumeSaved: 'Tiếp tục ván lưu ▶',
    titleStep1: '1. Chọn Bàn Máy Lò Đúc',
    titleStep2: '2. Chọn Độ Khó',
    stakeMeta: 'Vốn ${cash} • Định mức {scale}×',
    labelSeed: 'Mã Seed (tùy chọn):',
    seedPlaceholder: 'NGẪU NHIÊN',
    btnSandboxLab: '🧪 Phòng Sandbox',
    btnDailyChallenge: '📅 Thử thách ngày',
    btnStartTutorial: '🎓 Chơi Hướng dẫn',
    btnStartShift: 'BẮT ĐẦU ▶',
    statsRunsWins: 'VÁN CHƠI: {runs} | THẮNG: {wins}',
    statsBestDrop: 'KỶ LỤC 1 LƯỢT: {best}',
    statsToday: 'HÔM NAY ({seed}): {val}',
    statsUnplayed: 'CHƯA CHƠI',

    modeDaily: 'NGÀY [{seed}]',
    modeSandbox: 'SANDBOX LAB',
    modeSeed: 'SEED {seed}',

    magTitle: 'Băng đạn Bóng',
    btnClose: 'Đóng ✕',
    magDesc:
      'Bóng được rút ngẫu nhiên theo vòng từ Băng đạn. Bạn có thể hủy bỏ bóng không cần thiết để nhận <strong>$2 Vàng thỏi</strong> (tối thiểu giữ 3 bóng).',
    magMinOrbs: 'Tối thiểu 3 bóng',
    magScrapOrb: 'Hủy bóng (${cost})',

    codexTitle: 'Từ điển Lò Đúc & Thành tựu',
    tabPegs: 'Chốt (20)',
    tabRelics: 'Cổ vật (23)',
    tabOrbs: 'Bóng (8)',
    tabBosses: 'Trùm (8)',
    tabAchievements: 'Thành tựu (12)',
    codexNew: 'MỚI',
    codexDiscovered: 'ĐÃ MỞ',
    codexSectorMin: 'Khu {min}+',
    codexUnlocked: 'ĐÃ ĐẠT',
    codexLocked: 'CHƯA ĐẠT',

    guideTitle: '📖 Cẩm nang & Hướng dẫn Tân thủ',
    guideLead: 'Nắm trọn mục tiêu, công thức tính điểm, kỹ năng chủ động và mẹo xây bàn máy chỉ trong 60 giây.',
    btnGuideStartTutorial: '🎓 Bắt đầu Ca Hướng dẫn',
    tutorialBadge: 'HƯỚNG DẪN • BƯỚC {step}/{total}',
    btnTutorialPrev: '◀ Trước',
    btnTutorialNext: 'Tiếp ▶',
    btnTutorialFinish: 'Hoàn tất ✓',
    btnTutorialSkip: 'Bỏ qua ✕',
    toastTutorialComplete: '🎓 Hoàn tất Hướng dẫn! Chúc bạn có những pha nổ combo cực đã!',

    settingsTitle: 'Âm thanh, Ngôn ngữ & Trợ năng',
    settingLanguage: 'Ngôn ngữ / Language',
    settingSfx: 'Âm lượng hiệu ứng (SFX)',
    settingMusic: 'Âm nền xưởng đúc',
    settingShake: 'Rung màn hình khi va chạm',
    settingReducedMotion: 'Giảm chuyển động',
    settingHighContrast: 'Tăng tương phản ký hiệu chốt',
    btnReplayTutorial: '🎓 Chơi lại Hướng dẫn tương tác',

    toastMilestone: '🏆 Mở khóa Thành tựu: {name}',
    toastQuotaSmashed: 'Vượt định mức! +${amount} Vàng thỏi',
    toastReceiptCopied: 'Đã sao chép Phiếu kết quả vào clipboard!',
    toastReceiptFallback: 'Hãy bôi đen khung kết quả để sao chép.',

    endgameVictoryTitle: '🏆 ĐẠI THẮNG LÒ ĐÚC!',
    endgameDefeatTitle: '⚙ KHÔNG ĐỦ ĐỊNH MỨC',
    endgameVictorySub:
      'Bạn đã hạ gục Khu 8-3 (Đại Giám Sát)! Hãy sao chép Phiếu kết quả hoặc bước vào Chế độ Vô tận.',
    endgameDefeatSub: 'Ca làm kết thúc tại Khu {sector}-{round} ({output} / {quota}).',
    btnCopyReceipt: '📋 Chép kết quả',
    btnEndless: '∞ Chế độ Vô tận',
    btnNewShift: 'Ván mới ▶',

    receiptVictory: '🏆 CHIẾN THẮNG',
    receiptSector: '⚙ KHU {sector}-{round}',
    receiptLineTable: 'Bàn máy: {table} ({stake})',
    receiptLineScore: 'Lượt cao nhất: {best} | Tổng: {total}',
    receiptLineCombo: 'Combo tối đa: {combo}x | Chốt nâng cấp: {gadgets}/{totalPegs}',
    receiptLineRelics: 'Cổ vật: {relics}',
    receiptNone: 'Không có',

    rarityStarter: 'cơ bản',
    rarityCommon: 'thường',
    rarityUncommon: 'khá',
    rarityRare: 'hiếm',
    rarityLegendary: 'huyền thoại',

    navLoadout: '🛠 Trang bị',
    btnManageShort: '🛠 Quản lý',
    settingFontScale: 'Cỡ chữ giao diện',
    fontScaleNormal: 'Chuẩn (100%)',
    fontScaleLarge: 'Lớn (108%)',
    fontScaleXL: 'Rất lớn (116%)',

    interestSub: 'Lãi +${amount} (tối đa ${cap})',
    quotaRemaining: 'Còn thiếu {amount}',
    quotaMet: '✓ ĐỦ ĐỊNH MỨC!',

    relicDetailDefault: 'Chạm hoặc rê chuột vào Cổ vật bất kỳ để đọc đầy đủ hiệu ứng.',
    loadoutTitle: '🛠 Quản lý Chốt, Cổ vật & Băng đạn',
    loadoutTabPegs: 'Chốt trên bàn ({count})',
    loadoutTabRelics: 'Cổ vật đang dùng ({count}/5)',
    loadoutTabOrbs: 'Băng đạn bóng ({count})',
    loadoutSummaryPegs: 'Chốt công nghệ: {gadgets} • Chốt sắt: {iron} • Đang được khuếch đại: {amped}',
    loadoutSummaryRelics: 'Cổ vật đang gắn: {count}/5 • Lãi dự kiến: +${interest}',
    loadoutSummaryOrbs: 'Số bóng trong băng đạn: {count} • Xác suất rút đều mỗi vòng',
    loadoutNoGadgets: 'Chưa có Chốt Công nghệ nào. Hãy vượt vòng để nhận Bản thiết kế miễn phí!',
    loadoutNoRelics: 'Chưa gắn Cổ vật nào. Hãy mua thêm tại Xưởng Lò Đúc.',
    loadoutBoardLocked: 'Chỉ đổi vị trí chốt được khi ở Xưởng, Sandbox hoặc trước lượt thả đầu tiên của vòng.',
    laneLeft: 'Cánh trái',
    laneCenter: 'Giữa bàn',
    laneRight: 'Cánh phải',
    tagAmped: '+{pct}% KĐ',
    btnMoveSwap: '⇄ Đổi chỗ',
    btnSalvagePeg: '♻ Tháo +${refund}',
    btnReplaceHere: '⚡ Thay vào ô này',
    btnSellRelicFull: '💰 Bán +${refund}',
    orbChanceLabel: 'Tỷ lệ {pct}%',

    relocateBannerTitle: 'ĐANG DI CHUYỂN: {glyph} {name} (Ô #{slot})',
    relocateBannerSub: 'Nhấn vào bất kỳ chốt nào khác trên bàn để hoán đổi vị trí, hoặc tháo lấy Vàng thỏi.',
    inspectorRelocate: 'Đang di chuyển {name} — hãy nhấn vào một chốt khác để hoán đổi vị trí!',
    popupSwapped: 'ĐÃ ĐỔI CHỖ!',
    toastPegSwapped: '⇄ Đã đổi chỗ ô #{a} ↔ #{b}',
    toastPegSalvaged: '♻ Đã tháo {name} (+${refund} Vàng thỏi)',
    toastBlueprintReminder: '★ Bạn vẫn còn 1 Bản thiết kế MIỄN PHÍ! Bấm VÒNG TIẾP lần nữa để bỏ qua.',

    btnSwapRelic: '⇄ Thay Cổ vật (${cost})',
    swapBoxTitle: '⇄ Chọn Cổ vật cần thay thế bằng {name} (${cost}):',
    swapNetPay: 'Bù thêm ${amount}',
    swapNetGain: 'Nhận lại +${amount}',
    toastRelicSwapped: '⇄ Đã thay {oldName} bằng {newName}!',

    navStore: '★ Cửa hàng',
    btnTitleStore: '★ Cửa hàng & Giao diện',
    storeTitle: '★ Cửa hàng Lò Đúc, Giao diện & Đồng bộ',
    storeTabThemes: 'Giao diện',
    storeTabPasses: 'Gói nâng cấp & Key',
    storeTabSync: 'Đồng bộ Lưu',
    channelPcPremium: 'PC CAO CẤP',
    channelMobileHybrid: 'DI ĐỘNG LAI',
    channelWebPortal: 'CỔNG WEB',
    storeFairNotice: 'Cam kết công bằng: Không bán chỉ số mạnh hơn, bảng xếp hạng Thử thách Ngày luôn thuần túy. Gói Pro Pass bỏ toàn bộ chờ quảng cáo.',

    theme_classic_iron_name: 'Sắt Cổ Điển',
    theme_classic_iron_desc: 'Bàn lò đúc đá đen & đồng thau ấm mặc định.',
    theme_cryo_cobalt_name: 'Lam Băng Cryo',
    theme_cryo_cobalt_desc: 'Mở bằng chiến thắng 1 lượt (Tổng Quản) hoặc sở hữu Pro Pass / Gói nâng cấp.',
    theme_gilded_brass_name: 'Đồng Thau Mạ Vàng',
    theme_gilded_brass_desc: 'Mở qua Gói Giao diện hoặc Gói Sáng lập.',
    theme_crimson_overclock_name: 'Hồng Tâm Ép Xung',
    theme_crimson_overclock_desc: 'Mở bằng chiến thắng độ khó Ép Xung hoặc Gói Giao diện / Sáng lập.',
    btnThemeActive: '✓ Đang dùng',
    btnThemeApply: 'Áp dụng',
    btnThemeLocked: '🔒 Mở trong Gói nâng cấp',

    sku_pro_pass_name: 'Gói Pro Pass (Tắt Quảng Cáo)',
    sku_pro_pass_desc: 'Nhận ngay tiếp tế & cứu nguy không cần chờ quảng cáo + Giao diện Lam Băng Cryo.',
    sku_cosmetic_pack_name: 'Gói Giao diện Lò Đúc',
    sku_cosmetic_pack_desc: 'Mở cả 3 giao diện cao cấp + Huy hiệu ★ Người Ủng Hộ trên phiếu thành tích.',
    sku_founder_bundle_name: 'Gói Sáng Lập (Tiết kiệm nhất)',
    sku_founder_bundle_desc: 'Trọn bộ Pro Pass + Gói Giao diện (tắt quảng cáo, đủ 3 giao diện, ★ Huy hiệu).',
    btnSkuOwned: '✓ Đã sở hữu',
    btnSkuBuy: 'Mở khóa',

    keyRedeemHeading: 'Mã Bản Quyền Ngoại Tuyến (itch.io / Gói hỗ trợ)',
    keyRedeemHint: 'Nhập mã DW26-SKU-NONCE-SIG để kích hoạt vĩnh viễn ngay trên thiết bị này.',
    keyRedeemPlaceholder: 'DW26-FND-XXXXXX-XXXXXX',
    btnRedeemKey: 'Kích hoạt mã',
    toastKeySuccess: '★ Kích hoạt thành công! Đã mở {product}.',
    toastKeyDuplicate: 'Mã này đã được sử dụng trên hồ sơ hiện tại.',
    toastKeyInvalid: 'Mã bản quyền không hợp lệ ({reason}).',
    toastPurchaseSuccess: '★ Đã mở khóa {product}!',
    toastNeedKeyOrSandbox: 'Bản web này chưa nối cổng thanh toán thật. Hãy nhập mã DW26 hoặc bật Chế độ Thử nghiệm ở mục Xem trước nhà phát triển bên dưới.',
    toastExternalCheckout: 'Đã mở trang thanh toán ở tab mới. Hãy nhập mã DW26 sau khi nhận được.',
    devPreviewSummary: 'Xem trước kênh phát hành (Nhà phát triển / QA)',
    devChannelLabel: 'Chế độ kênh phát hành',
    devChannelAuto: 'Tự động phát hiện',
    devSandboxModeLabel: 'Bật mua thử nghiệm cục bộ (Mở khóa miễn phí để QA)',

    syncExportHeading: 'Xuất Mã Đồng Bộ Đa Thiết Bị',
    syncExportDesc: 'Sao chép chuỗi DW1 này để chuyển tiến độ, giao diện và lượt chơi đang dở giữa PC và Điện thoại.',
    btnCopySaveCode: '📋 Sao chép mã lưu',
    syncImportHeading: 'Nhập Mã Lưu',
    syncImportPlaceholder: 'Dán mã DW1.XXXXXX... vào đây',
    btnImportSaveCode: 'Nhập dữ liệu',
    toastSaveCopied: '📋 Đã sao chép mã đồng bộ vào khay nhớ tạm!',
    toastSaveImported: '✓ Đã nhập và áp dụng dữ liệu lưu!',
    toastSaveInvalid: 'Mã lưu không hợp lệ hoặc bị sửa đổi ({reason}).',

    rewardBarLabel: '🎬 Tiếp tế tài trợ (Tùy chọn)',
    rewardBarLabelPro: '★ Tiếp tế tức thì PRO',
    btnAdSupply: '🎬 +$4 Tiếp tế',
    btnAdSupplyPro: '★ +$4 Tiếp tế',
    btnAdReroll: '🎬 Đổi miễn phí',
    btnAdRerollPro: '★ Đổi miễn phí',
    btnAdClaimed: '✓ Đã nhận',
    btnEndgameBailout: '🎬 +2 Lượt cứu nguy',
    btnEndgameBailoutPro: '★ +2 Lượt cứu nguy',
    adBreakTitle: '🎬 Tạm nghỉ tài trợ Lò Đúc',
    adBreakDesc: 'Mô phỏng lượt xem tài trợ (tự động thay bằng CrazyGames, Poki hoặc AdMob khi xuất bản).',
    adBreakTimer: '{sec} giây',
    toastRewardSupply: '★ Đã nhận tiếp tế: +$4 Vàng thỏi!',
    toastRewardReroll: '↻ Đã đổi mới Xưởng miễn phí!',
    toastRewardBailout: '⚡ Cứu nguy khẩn cấp: +2 lượt thả bóng!',
    toastAdCancelled: 'Đã hủy lượt xem — không nhận thưởng.',

    settingTouchFire: 'Thao tác cảm ứng',
    touchFireButton: 'Kéo ngắm + Bấm nút THẢ',
    touchFireRelease: 'Kéo & Thả tay để bắn',
    settingHaptics: 'Rung phản hồi cảm ứng',

    btnComparePegs: '⇄ So sánh & Thay chốt',
    loadoutSortSlot: 'Xếp: Vị trí #',
    loadoutSortRarity: 'Xếp: Độ hiếm ↑',
    loadoutReplacingPeg: 'Đang lắp {glyph} {name} — chọn chốt bên dưới để thay thế:',
    loadoutReplacingRelic: 'Đang đổi lấy {glyph} {name} (${cost}) — chọn cổ vật để thay thế:',

    navLeaderboard: '🏆 BXH',
    btnOpenLeaderboard: '🏆 Xem BXH',
    leaderboardTitle: '🏆 Bảng Xếp Hạng Lò Đúc',
    lbTabDaily: '📅 Thử thách Ngày',
    lbTabAllTime: '🔥 Kỷ lục Gameplay',
    lbColRank: '#',
    lbColForeman: 'Quản đốc',
    lbColMode: 'Chế độ',
    lbColSector: 'Khu vực',
    lbColBestDrop: 'Cú thả đỉnh',
    lbColTotal: 'Tổng điểm',
    lbBadgeBot: 'ĐỐI THỦ',
    lbBadgeYou: 'BẠN',
    lbBadgeFriend: 'MÃ THẬT',
    lbEmpty: 'Chưa có kỷ lục nào — hoàn thành 1 ca trực hoặc nhập mã DWR1!',
    labelCallsign: 'Tên:',
    btnSaveCallsign: 'Lưu tên',
    btnCopyRunProof: '📤 Chép mã thành tích',
    btnImportRunProof: 'Nhập mã',
    toastCallsignSaved: 'Đã đổi tên Quản đốc: {name}',
    toastProofCopied: '📤 Đã sao chép mã thành tích có chữ ký!',
    toastProofImported: '✓ Đã xác thực & thêm thành tích vào BXH!',
    toastProofInvalid: 'Mã thành tích không hợp lệ ({reason}).',

    eventBannerTag: 'SỰ KIỆN LÒ ĐÚC',
    eventResolvedTag: '✓ ĐÃ XỬ LÝ',
    toastEventResolved: 'Đã giải quyết sự kiện: {name}',
    toastEventNeedCash: 'Không đủ Vàng thỏi cho lựa chọn A — hãy chọn B!',
    toastEventRelicsFull: 'Khay Cổ vật đã đầy (5/5) — hãy chọn B!',

    vaultHeading: 'Kho Lưu Cục Bộ (3 Khe)',
    vaultSlotEmpty: 'Khe trống',
    btnVaultSave: 'Lưu vào khe',
    btnVaultLoad: 'Tải lại',
    btnDownloadSaveFile: '⬇ Tải file sao lưu',
    cloudEndpointHeading: 'Máy Chủ Backend / Đám Mây (Tùy chọn)',
    cloudEndpointHint: 'Để trống nếu chơi ngoại tuyến, hoặc điền URL server tự chạy (`npm run server:backend`, VD: http://127.0.0.1:8787) để xác thực key DW26, lưu đám mây và đồng bộ BXH thật.',
    cloudEndpointPlaceholder: 'http://127.0.0.1:8787',
    btnCloudPush: '☁ Đẩy lên mây',
    btnCloudPull: '☁ Kéo về máy',
    toastVaultSaved: 'Đã lưu hồ sơ & lượt chơi vào Khe #{slot}.',
    toastVaultLoaded: 'Đã tải dữ liệu từ Khe #{slot}!',
    toastCloudPushed: '☁ Đã đồng bộ bản lưu lên máy chủ!',
    toastCloudPulled: '☁ Đã khôi phục bản lưu từ máy chủ!',
    toastCloudError: 'Lỗi đồng bộ máy chủ ({reason}).',
    toastKeyClaimedOther: 'Mã này đã được tài khoản Quản đốc khác kích hoạt!'
  }
};

export const VI_CATALOG_TRANSLATIONS = {
  pegs: {
    iron_pin: {
      name: 'Chốt Sắt',
      summary: '+12 Tia lửa mỗi lần chạm.',
      detail: 'Chốt cơ bản của lò đúc. Hãy nâng cấp hoặc tăng lực bằng các Chốt Công nghệ.'
    },
    copper_bumper: {
      name: 'Đệm Đồng',
      summary: '+28 Tia lửa, +0.25 Nhiệt, độ nảy ngược rất cao.',
      detail: 'Vòng lò xo đẩy bóng bay ngược lên cụm chốt tầng trên để ăn thêm combo.'
    },
    blaze_coil: {
      name: 'Cuộn Lửa',
      summary: '+10 Tia lửa và +1.5 Nhiệt mỗi lần chạm.',
      detail: 'Lò gia nhiệt cảm ứng giúp đẩy nhanh hệ số Nhiệt cho lượt thả.'
    },
    mint_stamp: {
      name: 'Khuôn Đúc Tiền',
      summary: '+18 Tia lửa. Đúc +$1 Vàng thỏi mỗi lần chạm thứ 2.',
      detail: 'Kiếm thêm tiền ngay giữa lượt thả (tối đa $6/lượt mỗi khuôn).'
    },
    battery_node: {
      name: 'Trụ Pin Năng lượng',
      summary: '+22 Tia lửa, +0.4 Nhiệt. Hồi +1 XUNG TỪ (1 lần/lượt).',
      detail: 'Nạp lại năng lượng xung điện giữa chừng để tiếp tục hất bóng lên cao.'
    },
    amplifier_gear: {
      name: 'Bánh răng Khuếch đại',
      summary: '+16 Tia lửa, +0.5 Nhiệt. Các chốt gần cạnh tăng +50% sản lượng!',
      detail: 'Mọi chốt nằm trong bán kính 95px nhận thêm +50% Tia lửa và Nhiệt cộng thêm.'
    },
    splitter_saw: {
      name: 'Lưỡi Cưa Phân tách',
      summary: '+20 Tia lửa, +0.5 Nhiệt. Tách bóng làm đôi (2 lần/lượt).',
      detail: 'Chẻ bóng đang rơi thành 2 bóng động năng cùng kích hoạt chốt và cổng điểm.'
    },
    blast_charge: {
      name: 'Khối Nổ',
      summary: 'Phát nổ (2 lần/lượt), kích hoạt mọi chốt trong 105px!',
      detail: 'Sóng xung kích kích nổ hàng loạt chốt lân cận và hất bóng bay vọt lên.'
    },
    gravity_well: {
      name: 'Giếng Trọng lực',
      summary: 'Kéo bóng gần đó quay quanh, cộng Tia lửa khi lượn vòng.',
      detail: 'Uốn cong quỹ đạo rơi về vùng dày đặc chốt; chạm vào cộng +24 Tia lửa, +1.2 Nhiệt.'
    },
    warp_chute: {
      name: 'Ống Dịch chuyển',
      summary: 'Dịch chuyển bóng lên đỉnh bàn kèm +2.0 Nhiệt (2 lần/lượt).',
      detail: 'Ống khí nén bắn bóng trở lại thanh ray trên để đi thêm một lượt trọn vẹn.'
    },
    forge_anvil: {
      name: 'Đe Rèn',
      summary: '+30 Tia lửa. Tăng vĩnh viễn +8 Tia lửa mỗi lần chạm!',
      detail: 'Càng va chạm nhiều càng mạnh lên xuyên suốt toàn bộ các vòng sau.'
    },
    thermal_mult: {
      name: 'Lò Phản ứng Nhiệt',
      summary: 'Nhân hệ số Nhiệt hiện tại ×1.20 (tối đa 2 lần/lượt).',
      detail: 'Biến điểm Nhiệt cộng dồn thành con số bùng nổ theo cấp số nhân.'
    },
    chain_arc: {
      name: 'Cuộn Tesla',
      summary: 'Phóng sét tới 3 chốt gần nhất, kích hoạt 100% hiệu ứng!',
      detail: 'Dòng điện cao áp kích hoạt từ xa 3 chốt kề bên (tối đa 3 lần/lượt).'
    },
    golden_jackpot: {
      name: 'Kho Vàng Thỏi',
      summary: '+40 Tia lửa, +$1 (2 lần/lượt), +0.6 Nhiệt mỗi $5 đang giữ!',
      detail: 'Càng tích trữ nhiều tiền thì mỗi cú chạm càng tạo đỉnh Nhiệt khủng.'
    },
    chrono_bumper: {
      name: 'Bộ Đặt lại Thời gian',
      summary: 'Hồi lại lượt dùng của các chốt khác gần bên (1 lần/lượt)!',
      detail: 'Tái kích hoạt Cưa Phân tách, Khối Nổ, Ống Dịch chuyển, Pin và Lò Phản ứng kề bên.'
    },
    overclock_core: {
      name: 'Lõi Ép xung',
      summary: '+55 Tia lửa, ×1.32 Nhiệt (2 lần/lượt) và phóng sét 2 chốt gần!',
      detail: 'Chốt tối thượng kết hợp nhân hệ số Nhiệt và sét dây chuyền.'
    },
    singularity_prism: {
      name: 'Lăng kính Mặt trời',
      summary: 'Hất tung mọi bóng lên cao, nhân bản 1 bóng, +65 Tia lửa, ×1.25 Nhiệt (1/lượt)!',
      detail: 'Siêu phẩm ánh sáng nâng toàn bộ bóng trên bàn lên không trung và tạo thêm bản sao.'
    },
    magnet_vortex: {
      name: 'Cuộn Xoáy Từ',
      summary: 'Hút bóng vào trong & hất ngược lên (+32 Tia lửa, +0.45 Nhiệt, 2/lượt).',
      detail: 'Tạo phễu từ trường 115px uốn quỹ đạo bóng về cụm combo trung tâm.'
    },
    echo_bell: {
      name: 'Chuông Cộng Hưởng',
      summary: 'Phát sóng âm kích hoạt từ xa 2 Chốt Công nghệ gần nhất (3/lượt)!',
      detail: 'Kích hoạt chuỗi chốt lân cận không cần va chạm và nhận cộng hưởng từ Bánh răng.'
    },
    supernova_core: {
      name: 'Lõi Siêu Tân Tinh',
      summary: '+70 Tia lửa, ×1.38 Nhiệt, nổ plasma và hồi +1 Xung từ (1/lượt)!',
      detail: 'Lò phản ứng sao tối thượng kết hợp nhân Nhiệt cấp số nhân với vụ nổ diện rộng.'
    }
  },
  relics: {
    kinetic_dynamo: {
      name: 'Máy phát Động năng',
      summary: 'Mỗi 5 lần nảy trong 1 lượt cộng thêm +2.0 Nhiệt.',
      detail: 'Cực hợp với bàn máy có nhiều đệm nảy và đa bóng.'
    },
    wall_ricochet: {
      name: 'Vách Đập nảy',
      summary: 'Đập tường trái/phải nhận +22 Tia lửa và +0.6 Nhiệt.',
      detail: 'Tận dụng các cú bắn xiên đập vách thép để tích hệ số dễ dàng.'
    },
    compound_ledger: {
      name: 'Sổ cái Đồng thau',
      summary: 'Tăng trần lãi suất cuối vòng từ $5 lên $10 ($1 mỗi $5).',
      detail: 'Giữ $50 Vàng thỏi để nhận trọn +$10 tiền lãi sau mỗi vòng.'
    },
    scrap_recycler: {
      name: 'Máy Tái chế Phế liệu',
      summary: 'Mỗi lượt thả dư cuối vòng trả +$4 (thay vì +$2).',
      detail: 'Vượt vòng chỉ trong 1-2 lượt thả sẽ mang lại dòng tiền dồi dào.'
    },
    heavy_metallurgy: {
      name: 'Búa Đòn đầu',
      summary: 'Chốt đầu tiên trúng mỗi lượt kích hoạt 2 lần và +40 Tia lửa.',
      detail: 'Hãy ngắm thẳng tia laser vào chốt hiếm mạnh nhất để nhân đôi hiệu ứng.'
    },
    capacitor_bank: {
      name: 'Tụ điện Dự phòng',
      summary: '+1 XUNG TỪ đầu mỗi lượt; mỗi lần dùng Xung cộng +2.0 Nhiệt.',
      detail: 'Biến kỹ năng hất bóng thành công cụ ghi điểm trực tiếp.'
    },
    swarm_protocol: {
      name: 'Giao thức Đàn bóng',
      summary: 'Mỗi khi bóng tách/nhân bản, nhận +45 Tia lửa và +1.8 Nhiệt.',
      detail: 'Tạo combo khủng khi đi cùng Lưỡi Cưa, Bóng Phân bào và Lăng kính Mặt trời.'
    },
    demolition_permit: {
      name: 'Giấy phép Phá dỡ',
      summary: 'Vụ nổ tăng +35% bán kính và cộng +3.0 Nhiệt.',
      detail: 'Biến Khối Nổ và Bóng Siêu tân tinh thành phản ứng dây chuyền toàn màn hình.'
    },
    edge_runner: {
      name: 'Bộ Đảo cổng biên',
      summary: 'Nâng cấp 2 Cổng biên ngoài cùng từ ×0.5 lên ×3.5!',
      detail: 'Biến hai rãnh biên nguy hiểm thành ô trúng thưởng lớn nhất bàn.'
    },
    bullion_furnace: {
      name: 'Lò Nung Vàng',
      summary: 'Bắt đầu mỗi lượt với +1.0 Nhiệt cho mỗi $4 đang giữ.',
      detail: 'Giữ $28 sẽ cho bạn ngay +7.0 Nhiệt khởi điểm ở mọi lượt thả.'
    },
    backup_magazine: {
      name: 'Phễu Dự trữ',
      summary: '+1 lượt thả bóng mỗi vòng.',
      detail: 'Thêm cơ hội ghi điểm và thêm tiền thưởng nếu vượt vòng sớm.'
    },
    pinball_wizard: {
      name: 'Bánh đà Combo',
      summary: 'Lượt đạt 14+ lần nảy sẽ nhân tổng Nhiệt cuối ×1.75.',
      detail: 'Giữ bóng lơ lửng càng lâu bằng Đệm Đồng, Ống Dịch chuyển và XUNG TỪ.'
    },
    alchemist_lens: {
      name: 'Thấu kính Giả kim',
      summary: 'Mỗi +$1 kiếm được giữa lượt cộng +35 Tia lửa và +1.2 Nhiệt.',
      detail: 'Kết hợp cực mạnh với Khuôn Đúc Tiền, Kho Vàng và Bóng Midas.'
    },
    chain_reactor: {
      name: 'Siêu dẫn Hồ quang',
      summary: 'Chốt bị kích từ xa (Nổ/Sét) cộng +15 Tia lửa và tính là 1 lần nảy.',
      detail: 'Tăng tốc kích hoạt Máy phát Động năng và Bánh đà Combo.'
    },
    perpetual_motion: {
      name: 'Thang máy Hồi quy',
      summary: 'Quả bóng đầu tiên rơi vào Cổng mỗi lượt được bắn lại từ đỉnh!',
      detail: 'Nhân đôi tuổi thọ và số lần ăn điểm của quả bóng dẫn đầu.'
    },
    sniper_sight: {
      name: 'Ống ngắm Chuẩn xác',
      summary: 'Lượt thả chỉ có tối đa 6 lần nảy sẽ nhân Tổng sản lượng ×3.75!',
      detail: 'Mở ra lối chơi bắn tỉa tối giản ít va chạm.'
    },
    overtime_shift: {
      name: 'Quá tải Lượt cuối',
      summary: 'Ở lượt thả cuối cùng của vòng, nhân Nhiệt ×2.5!',
      detail: 'Lá bài tẩy giúp lật kèo ngoạn mục trước những định mức khó.'
    },
    glass_cannon: {
      name: 'Lõi Bất ổn',
      summary: 'Nhân mọi Nhiệt ×1.65, nhưng -1 lượt thả mỗi vòng (tối thiểu 2).',
      detail: 'Đánh đổi rủi ro cao lấy sức mạnh đột biến.'
    },
    master_blueprint: {
      name: 'Bánh răng Trung tâm',
      summary: 'Mọi Chốt Công nghệ ở cột giữa bàn sẽ kích hoạt HAI LẦN!',
      detail: 'Đặt Lò Phản ứng, Đe Rèn và Cuộn Tesla ở 1/3 giữa bàn để gấp đôi hiệu lực.'
    },
    harmonic_resonator: {
      name: 'Bộ Cộng hưởng Đa dạng',
      summary: 'Mỗi loại Chốt Công nghệ khác nhau chạm trong lượt nhân Nhiệt ×1.12!',
      detail: 'Chạm 6 loại chốt khác nhau trong một lượt sẽ nhân tổng Nhiệt ×1.97!'
    },
    echo_tuner: {
      name: 'Âm Thoa Cộng Hưởng',
      summary: 'Mỗi 8 lần nảy trong 1 lượt vang lên +55 Tia lửa và +1.4 Nhiệt.',
      detail: 'Biến chuỗi nảy dài thành các đợt sóng cộng hưởng nhịp nhàng.'
    },
    amp_conduit: {
      name: 'Cáp Dẫn Khuếch Đại',
      summary: 'Bánh răng Khuếch đại tăng +85% (thay vì +50%) và thưởng +$2 mỗi vòng.',
      detail: 'Cường hóa toàn bộ mạng lưới Bánh răng Khuếch đại trên bàn máy.'
    },
    phoenix_crucible: {
      name: 'Nồi Nung Phượng Hoàng',
      summary: 'Đạt Combo 20× trong lượt nhân ×1.35 Nhiệt, tạo 1 bóng sao và +1 Xung từ!',
      detail: 'Thưởng lớn cho bàn máy giàu combo bằng cú bùng nổ giữa lượt.'
    }
  },
  orbs: {
    steel: {
      name: 'Bóng Thép',
      summary: 'Bóng lò đúc cân bằng (15 Tia lửa, 1.0 Nhiệt).'
    },
    rubber: {
      name: 'Bóng Siêu nảy',
      summary: 'Nhẹ & cực kỳ đàn hồi (12 Tia lửa, 1.2 Nhiệt, nảy cao).'
    },
    tungsten: {
      name: 'Bóng Vonfram',
      summary: 'Nặng đô: mỗi chốt chạm vào kích hoạt HAI LẦN (35 Tia lửa, 1.3 Nhiệt)!'
    },
    splitter: {
      name: 'Bóng Phân bào',
      summary: 'Tự tách thành 2 quả bóng đầy đủ ở lần nảy thứ 3!'
    },
    midas: {
      name: 'Bóng Midas',
      summary: 'Đúc +$1 mỗi 4 lần nảy (tối đa $3) và +12 Tia lửa mỗi $5 đang giữ.'
    },
    plasma: {
      name: 'Bóng Plasma',
      summary: 'Phóng sét kích hoạt 1 chốt lân cận sau mỗi 3 lần nảy!'
    },
    ghost: {
      name: 'Bóng Xuyên tường',
      summary: 'Bay xuyên tường trái sang phải (+1.0 Nhiệt mỗi lần xuyên) & rơi chậm.'
    },
    nova: {
      name: 'Bóng Siêu tân tinh',
      summary: 'Kích nổ sóng kích hoạt hàng loạt chốt sau mỗi 5 lần nảy!'
    }
  },
  bosses: {
    the_dampener: {
      name: 'Bộ Hãm Rỉ sét',
      summary: 'Chốt Sắt chưa nâng cấp cho 0 Tia lửa. Chốt Công nghệ vẫn tính bình thường!'
    },
    crosswind_turbine: {
      name: 'Tua-bin Gió ngang',
      summary: 'Luồng gió đổi chiều liên tục thổi bóng lệch trái và phải.'
    },
    frost_crust: {
      name: 'Xỉ Băng giá',
      summary: '6 chốt bị đóng băng; cú chạm đầu chỉ phá băng trước khi tính điểm.'
    },
    center_blackout: {
      name: 'Khóa Lõi Trung tâm',
      summary: 'Cổng giữa giảm xuống ×0.75; các cổng biên tăng thêm +×0.75!'
    },
    emp_interference: {
      name: 'Nhiễu EMP',
      summary: 'Bắt đầu mỗi lượt với 0 lượt XUNG TỪ (Trụ Pin vẫn hồi được!).'
    },
    toll_collector: {
      name: 'Thanh tra Vàng thỏi',
      summary: 'Mỗi lượt thu $1 (hoặc -15% Tia lửa nếu $0), vượt vòng thưởng thêm +$7!'
    },
    armor_plating: {
      name: 'Định mức Thiết giáp',
      summary: 'Định mức tăng +45%, nhưng mỗi 8 lần nảy sẽ nhân ×1.20 Nhiệt (tối đa 4 lần)!'
    },
    grand_overseer: {
      name: 'ĐẠI GIÁM SÁT',
      summary: 'Chung kết Khu 8: Gió ngang dao động + 5 Chốt băng + Cổng mục tiêu di chuyển!'
    }
  },
  tables: {
    standard_mill: {
      name: 'Xưởng Cán Tiêu chuẩn',
      subtitle: 'Lưới so le cân bằng • 39 Chốt',
      description: 'Bàn đinh đồng thau cổ điển với độ nảy cân đối và Cổng LÕI ×3.0 ngay giữa.'
    },
    twin_turbine: {
      name: 'Tua-bin Kép',
      subtitle: 'Hai vòng quay + Thanh đẩy • 38 Chốt',
      description: 'Hai cụm chốt tròn đồng tâm kèm 2 thanh đẩy di chuyển bên dưới hất bóng ngược lên.'
    },
    prism_alchemist: {
      name: 'Phễu Giả kim',
      subtitle: 'Kim tự tháp + Cổng biên lớn • 40 Chốt',
      description: 'Khối kim tự tháp dày đặc ở giữa, hai cổng ngoài cùng nhân tới ×3.25 và thưởng $1.'
    }
  },
  gates: {
    SCRAP: 'PHẾ',
    FORGE: 'LÒ RÈN',
    KILN: 'NUNG',
    CORE: 'LÕI',
    VENT: 'XẢ',
    COIL: 'CUỘN',
    DUCT: 'ỐNG',
    APEX: 'ĐỈNH',
    GOLD: 'VÀNG',
    SLAG: 'XỈ',
    RETORT: 'BÌNH',
    AETHER: 'TINH',
    'FLANK★': 'CÁNH★',
    LOCKED: 'KHÓA',
    TARGET: 'ĐÍCH',
    WARD: 'CHẮN'
  },
  stakes: {
    apprentice: {
      name: 'Ca Học việc',
      summary: 'Định mức 0.85×, vốn đầu $7. Lý tưởng để làm quen và thử combo.'
    },
    foreman: {
      name: 'Tiêu chuẩn Quản đốc',
      summary: 'Định mức chuẩn 1.0×, vốn đầu $6. Trải nghiệm cân bằng của DROPWORKS.'
    },
    overclock: {
      name: 'Quá tải Bậc thầy',
      summary: 'Định mức khắc nghiệt 1.5×, vốn đầu $5. Đòi hỏi phối hợp chặt chẽ.'
    }
  },
  events: {
    molten_surge: {
      name: 'Sóng Dung Nham',
      desc: 'Xỉ nung quá nhiệt tràn qua rãnh trên. Tận dụng hoặc xả áp ngay.',
      choiceA: 'Tôi 2 Chốt Công nghệ (+18 Tia lửa vĩnh viễn)',
      choiceB: 'Xả hơi nhận +$6 Vàng thỏi'
    },
    rogue_tinkerer: {
      name: 'Thợ Máy Lang Thang',
      desc: 'Một thợ cơ khí đề nghị nâng cấp 1 chốt sắt thường trên bàn.',
      choiceA: 'Trả $3 → Nâng 1 Chốt Sắt thành Chốt Hiếm',
      choiceB: 'Thu hồi linh kiện (+$4 Vàng thỏi)'
    },
    volatile_capacitor: {
      name: 'Tụ Điện Bất Ổn',
      desc: 'Máy phát bất ổn đang rung cạnh băng đạn bóng của bạn.',
      choiceA: 'Nhân bản ngẫu nhiên 1 bóng trong Băng đạn',
      choiceB: 'Tăng +10 Tia lửa vĩnh viễn cho mọi Chốt Công nghệ'
    },
    guild_auditor: {
      name: 'Kiểm Toán Công Hội',
      desc: 'Công hội Lò Đúc duyệt sổ và đưa ra đề nghị cung ứng đặc biệt.',
      choiceA: 'Trả $4 → Nhận 1 Cổ vật Khá/Hiếm (<5 ô)',
      choiceB: 'Nhận trợ cấp +$5 Vàng thỏi'
    },
    overclock_rite: {
      name: 'Nghi Thức Ép Xung',
      desc: 'Đẩy pít-tông vượt vạch đỏ hoặc làm mát để đổi đồ rẻ hơn.',
      choiceA: '+1 Lượt thả ở vòng tiếp theo',
      choiceB: '+$5 Vàng thỏi & lần Đổi Xưởng kế tiếp miễn phí'
    },
    prism_convergence: {
      name: 'Hội Tụ Lăng Kính',
      desc: 'Bụi mặt trời kết tinh các chốt sắt trống trên bàn.',
      choiceA: 'Biến 2 Chốt Sắt thành Chốt Khá hiếm miễn phí',
      choiceB: 'Gom bụi lăng kính (+$6 Vàng thỏi)'
    }
  },
  achievements: {
    first_clear: {
      name: 'Đạt chuẩn Ca trực',
      desc: 'Vượt qua Khu 1 bằng cách đánh bại Trùm đầu tiên.'
    },
    big_drop_10k: {
      name: 'Đợt sóng Kilowatt',
      desc: 'Ghi từ 10.000+ Sản lượng chỉ trong 1 lượt thả.'
    },
    big_drop_1m: {
      name: 'Nóng chảy Megawatt',
      desc: 'Ghi từ 1.000.000+ Sản lượng chỉ trong 1 lượt thả.'
    },
    combo_35: {
      name: 'Bậc thầy Pinball',
      desc: 'Đạt chuỗi 35+ lần nảy chốt trong 1 lượt thả.'
    },
    multiball_6: {
      name: 'Đàn bóng Lò đúc',
      desc: 'Có từ 6 bóng trở lên cùng nảy trên bàn máy.'
    },
    wealthy_40: {
      name: 'Đại gia Đồng thau',
      desc: 'Tích trữ từ $40+ Vàng thỏi cùng lúc.'
    },
    one_shot: {
      name: 'Một phát Ăn ngay',
      desc: 'Vượt định mức vòng ngay ở lượt thả đầu tiên.'
    },
    full_relics: {
      name: 'Lắp đầy Mô-đun',
      desc: 'Trang bị kín cả 5 ô Cổ vật.'
    },
    anvil_scaler: {
      name: 'Thợ rèn Lão luyện',
      desc: 'Rèn một chốt Đe Rèn đạt từ 110+ Tia lửa.'
    },
    win_run: {
      name: 'Đại Quản đốc',
      desc: 'Hạ gục Khu 8-3 (Đại Giám Sát) và chiến thắng một ván!'
    },
    win_overclock: {
      name: 'Huyền thoại Quá tải',
      desc: 'Chiến thắng ở độ khó Quá tải Bậc thầy.'
    },
    daily_player: {
      name: 'Chấm công Hàng ngày',
      desc: 'Hoàn thành một vòng trong chế độ Thử thách ngày.'
    }
  }
};

export const GUIDE_SECTIONS = {
  en: [
    {
      icon: '🎯',
      title: '1. Goal: 8 Sectors × 3 Rounds',
      bullets: [
        'Each round gives you <strong>4 Orb Drops</strong> to reach the <strong>Round Quota</strong>.',
        'Round 3 of every Sector activates a <strong>Boss Tribulation</strong> — check the forecast plate early and build counters.',
        'Clear Sector 8-3 (<em>The Grand Overseer</em>) to win and unlock <strong>Endless Overdrive</strong>.'
      ]
    },
    {
      icon: '⚡',
      title: '2. Scoring Formula',
      bullets: [
        '<strong>Drop Output = Sparks × Heat × Catcher Gate</strong>.',
        'Example: <code>200 Sparks × 5.0 Heat × 3.0 CORE = 3,000 Output</code>.',
        'Stack additive Heat (<em>Blaze Coil</em>) early, then multiply it exponentially with <em>Thermal Reactor</em> or <em>Overclock Core</em>.'
      ]
    },
    {
      icon: '🎮',
      title: '3. Controls & Active MAG-PULSE',
      bullets: [
        '<strong>Aim & Drop</strong>: Move mouse/finger (or <code>A</code>/<code>D</code>, <code>←</code>/<code>→</code>), then click or press <code>SPACE</code>.',
        '<strong>MAG-PULSE (Mid-Drop Skill)</strong>: While orbs fall, press <code>SPACE</code>, <code>Right-Click</code>, or tap <strong>⚡ PULSE</strong> to kick orbs back up into your best pegs!',
        '<strong>Cycle [C]</strong>: Rotate the next orb in your Hopper before dropping. Speed toggle switches <code>1.0× / 1.5× / 2.0×</code>.'
      ]
    },
    {
      icon: '🛠',
      title: '4. Workshop, Interest & Synergies',
      bullets: [
        'Clearing a round grants <strong>1 FREE Blueprint Peg</strong> plus Bullion payout (<code>Base + Unused Drops + Interest</code>).',
        '<strong>Bullion Interest</strong> pays <code>+$1</code> for every <code>$5</code> saved (capped at <code>$5</code>, or <code>$10</code> with <em>Brass Ledger</em>).',
        'Place <strong>Amplifier Gears</strong> next to rare pegs for <code>+50%</code> aura boosts, or use <strong>Smart-Place</strong> for automatic optimal positioning.'
      ]
    }
  ],
  vi: [
    {
      icon: '🎯',
      title: '1. Mục tiêu: 8 Khu × 3 Vòng',
      bullets: [
        'Mỗi vòng bạn có <strong>4 lượt thả bóng</strong> để đạt đủ <strong>Định mức Vòng</strong>.',
        'Vòng thứ 3 mỗi Khu sẽ bật <strong>Hiệu ứng Trùm</strong> — xem trước trên bảng dự báo để chuẩn bị bàn máy khắc chế.',
        'Vượt Khu 8-3 (<em>Đại Giám Sát</em>) để đại thắng và mở khóa <strong>Chế độ Vô tận</strong>.'
      ]
    },
    {
      icon: '⚡',
      title: '2. Công thức Tính điểm',
      bullets: [
        '<strong>Sản lượng lượt = Tia lửa × Nhiệt × Cổng hứng</strong>.',
        'Ví dụ: <code>200 Tia lửa × 5.0 Nhiệt × Cổng LÕI 3.0 = 3.000 điểm</code>.',
        'Tích Nhiệt cộng thêm (<em>Cuộn Lửa</em>) ở đầu ván, rồi nhân bội số với <em>Lò Phản ứng Nhiệt</em> hoặc <em>Lõi Ép xung</em>.'
      ]
    },
    {
      icon: '🎮',
      title: '3. Điều khiển & XUNG TỪ chủ động',
      bullets: [
        '<strong>Ngắm & Thả</strong>: Di chuột/chạm tay (hoặc phím <code>A</code>/<code>D</code>, <code>←</code>/<code>→</code>), nhấn chuột hoặc <code>SPACE</code>.',
        '<strong>XUNG TỪ (Kỹ năng giữa lượt)</strong>: Khi bóng đang rơi, nhấn <code>SPACE</code>, <code>Chuột phải</code> hoặc bấm <strong>⚡ XUNG TỪ</strong> để hất bóng bay ngược lên!',
        '<strong>Đổi bóng [C]</strong>: Xoay sang quả bóng kế tiếp trong Băng đạn trước khi thả. Có thể chỉnh tốc độ <code>1.0× / 1.5× / 2.0×</code>.'
      ]
    },
    {
      icon: '🛠',
      title: '4. Xưởng Lò Đúc, Lãi suất & Combo',
      bullets: [
        'Qua mỗi vòng nhận ngay <strong>1 Bản thiết kế Miễn phí</strong> cùng tiền thưởng (<code>Lương + Lượt dư + Lãi suất</code>).',
        '<strong>Lãi suất Vàng thỏi</strong>: Cứ mỗi <code>$5</code> giữ lại sinh thêm <code>+$1</code> lãi cuối vòng (tối đa <code>$5</code>, hoặc <code>$10</code> nếu có <em>Sổ cái Đồng thau</em>).',
        'Đặt <strong>Bánh răng Khuếch đại</strong> cạnh các chốt hiếm để tăng <code>+50%</code> xung quanh, hoặc bấm <strong>Lắp thông minh</strong> để máy tự chọn ô tốt nhất.'
      ]
    }
  ]
};

export const TUTORIAL_STEPS = {
  en: [
    {
      id: 'aim_drop',
      targetSelector: '#foundry-canvas',
      extraSelector: '#btn-drop-orb',
      title: 'Aim & Launch Your First Orb',
      body: 'Move your pointer across the board to align the dotted sightline toward a bright Gadget Peg (Blaze Coil or Mint Stamp), then click the board or press <strong>DROP ORB [SPACE]</strong>.'
    },
    {
      id: 'mag_pulse',
      targetSelector: '#btn-mag-pulse',
      title: 'Fire MAG-PULSE Mid-Drop!',
      body: 'While your orb is falling, press <strong>SPACE</strong>, <strong>Right-Click</strong>, or tap <strong>⚡ PULSE</strong> to blast it back upward into the upper pegs for massive bonus combos.'
    },
    {
      id: 'formula',
      targetSelector: '#panel-odometer',
      title: 'Read the Sparks × Heat Computer',
      body: 'Every peg adds <strong>Sparks</strong> and <strong>Heat</strong>, then the bottom <strong>Catcher Gate</strong> multiplies the total! Fill the yellow Quota bar before running out of Drops.'
    },
    {
      id: 'hopper_relics',
      targetSelector: '#btn-cycle-orb',
      extraSelector: '#panel-relics',
      title: 'Cycle Orbs & Save Bullion Interest',
      body: 'Use <strong>↻ CYCLE [C]</strong> to pick your best orb before firing. Keep dropping to clear Sector 1-1 — every <strong>$5</strong> held earns <strong>+$1 interest</strong> after the round!'
    },
    {
      id: 'workshop',
      targetSelector: '#panel-workshop',
      title: 'Claim Your Free Blueprint & Upgrade!',
      body: 'Nice clear! Pick <strong>1 FREE Blueprint Peg</strong> below and click any board slot (or click <strong>Smart-Place Now ▶</strong>). When ready, hit <strong>NEXT ROUND ▶</strong> to advance.'
    }
  ],
  vi: [
    {
      id: 'aim_drop',
      targetSelector: '#foundry-canvas',
      extraSelector: '#btn-drop-orb',
      title: 'Ngắm và thả quả bóng đầu tiên',
      body: 'Di chuột ngang bàn máy để hướng tia ngắm nét đứt vào chốt màu nổi bật (Cuộn Lửa hoặc Khuôn Đúc Tiền), rồi nhấn vào bàn hoặc bấm <strong>THẢ BÓNG [SPACE]</strong>.'
    },
    {
      id: 'mag_pulse',
      targetSelector: '#btn-mag-pulse',
      title: 'Kích hoạt XUNG TỪ giữa chừng!',
      body: 'Ngay khi bóng đang rơi, nhấn <strong>SPACE</strong>, <strong>Chuột phải</strong> hoặc bấm <strong>⚡ XUNG TỪ</strong> để hất bóng bay ngược lên cụm chốt trên và ăn combo lớn!'
    },
    {
      id: 'formula',
      targetSelector: '#panel-odometer',
      title: 'Theo dõi Máy tính Tia lửa × Nhiệt',
      body: 'Mỗi chốt chạm vào cộng <strong>Tia lửa</strong> và <strong>Nhiệt</strong>, sau đó <strong>Cổng hứng</strong> dưới đáy nhân toàn bộ! Hãy làm đầy thanh Định mức trước khi hết lượt thả.'
    },
    {
      id: 'hopper_relics',
      targetSelector: '#btn-cycle-orb',
      extraSelector: '#panel-relics',
      title: 'Đổi bóng & Giữ vốn sinh lãi',
      body: 'Bấm <strong>↻ ĐỔI [C]</strong> để chọn quả bóng phù hợp trước khi thả. Hãy hoàn tất Khu 1-1 — mỗi <strong>$5</strong> bạn giữ sẽ sinh thêm <strong>+$1 tiền lãi</strong> cuối vòng!'
    },
    {
      id: 'workshop',
      targetSelector: '#panel-workshop',
      title: 'Nhận Bản thiết kế Miễn phí & Nâng cấp!',
      body: 'Tuyệt vời! Chọn <strong>1 Chốt Miễn phí</strong> bên dưới rồi click lên bàn máy (hoặc bấm <strong>Lắp thông minh ngay ▶</strong>). Xong xuôi bấm <strong>VÒNG TIẾP ▶</strong> để đi tiếp.'
    }
  ]
};

export function t(lang, key, params = {}) {
  const dict = UI_STRINGS[lang] || UI_STRINGS.en;
  let template = dict[key];
  if (template === undefined) {
    template = UI_STRINGS.en[key] ?? key;
  }
  return String(template).replace(/\{(\w+)\}/g, (_, k) =>
    params[k] !== undefined ? String(params[k]) : `{${k}}`
  );
}

export function localizeRarity(lang, rarity) {
  const map = {
    starter: 'rarityStarter',
    common: 'rarityCommon',
    uncommon: 'rarityUncommon',
    rare: 'rarityRare',
    legendary: 'rarityLegendary'
  };
  return t(lang, map[rarity] || 'rarityCommon');
}

export function localizePeg(lang, def) {
  if (!def || lang !== 'vi') return def;
  const tr = VI_CATALOG_TRANSLATIONS.pegs[def.id];
  return tr ? { ...def, ...tr } : def;
}

export function localizeRelic(lang, def) {
  if (!def || lang !== 'vi') return def;
  const tr = VI_CATALOG_TRANSLATIONS.relics[def.id];
  return tr ? { ...def, ...tr } : def;
}

export function localizeOrb(lang, def) {
  if (!def || lang !== 'vi') return def;
  const tr = VI_CATALOG_TRANSLATIONS.orbs[def.id];
  return tr ? { ...def, ...tr } : def;
}

export function localizeBoss(lang, def) {
  if (!def || lang !== 'vi') return def;
  const tr = VI_CATALOG_TRANSLATIONS.bosses[def.id];
  return tr ? { ...def, ...tr } : def;
}

export function localizeTable(lang, def) {
  if (!def || lang !== 'vi') return def;
  const tr = VI_CATALOG_TRANSLATIONS.tables[def.id];
  return tr ? { ...def, ...tr } : def;
}

export function localizeGateLabel(lang, label) {
  if (lang !== 'vi') return label;
  return VI_CATALOG_TRANSLATIONS.gates[label] || label;
}

export function localizeStake(lang, def) {
  if (!def || lang !== 'vi') return def;
  const tr = VI_CATALOG_TRANSLATIONS.stakes[def.id];
  return tr ? { ...def, ...tr } : def;
}

export function localizeAchievement(lang, def) {
  if (!def || lang !== 'vi') return def;
  const tr = VI_CATALOG_TRANSLATIONS.achievements[def.id];
  return tr ? { ...def, ...tr } : def;
}

export function localizeEvent(lang, def) {
  if (!def || lang !== 'vi') return def;
  const tr = VI_CATALOG_TRANSLATIONS.events && VI_CATALOG_TRANSLATIONS.events[def.id];
  return tr ? { ...def, ...tr } : def;
}
