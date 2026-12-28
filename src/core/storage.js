/**
 * Persistent storage manager with graceful in-memory fallback
 * for Node headless unit tests and sandboxed iframe contexts.
 */

const PROFILE_KEY = 'dropworks_profile_v1';
const AUTOSAVE_KEY = 'dropworks_autosave_v1';

const memoryStore = new Map();

function getBackend() {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      const testKey = '__dw_probe__';
      globalThis.localStorage.setItem(testKey, '1');
      globalThis.localStorage.removeItem(testKey);
      return globalThis.localStorage;
    }
  } catch {
    // Fallback to in-memory storage when localStorage is blocked
  }
  return {
    getItem: (k) => (memoryStore.has(k) ? memoryStore.get(k) : null),
    setItem: (k, v) => memoryStore.set(k, String(v)),
    removeItem: (k) => memoryStore.delete(k)
  };
}

export function createDefaultProfile() {
  const browserLang =
    typeof navigator !== 'undefined' && typeof navigator.language === 'string'
      ? navigator.language.toLowerCase()
      : 'en';
  const defaultLang = browserLang.startsWith('vi') ? 'vi' : 'en';

  return {
    version: 1,
    callsign: 'FOREMAN',
    totalRuns: 0,
    wins: 0,
    bestRunOutput: 0,
    bestSingleDrop: 0,
    highestSector: 1,
    dailyRecords: {},
    recentRuns: [],
    leaderboardRuns: [],
    saveVault: {},
    discoveredPegs: ['iron_pin', 'copper_bumper', 'blaze_coil', 'mint_stamp', 'battery_node'],
    discoveredRelics: [],
    discoveredOrbs: ['steel', 'rubber', 'midas'],
    discoveredBosses: [],
    achievements: [],
    tutorialCompleted: false,
    settings: {
      lang: defaultLang,
      fontScale: 1.0,
      sfxVolume: 0.75,
      musicVolume: 0.45,
      muted: false,
      simSpeed: 1.0,
      screenShake: true,
      reducedMotion: false,
      highContrast: false,
      touchFireMode: 'button',
      haptics: true
    },
    monetization: {
      adFree: false,
      cosmetics: false,
      supporterBadge: false,
      activeTheme: 'classic_iron',
      unlockedThemes: ['classic_iron'],
      purchasedSkus: [],
      rewardedAdsWatched: 0,
      activatedKeys: [],
      sandboxStoreMode: false,
      channelOverride: '',
      cloudEndpoint: ''
    }
  };
}

export function loadProfile() {
  const store = getBackend();
  try {
    const raw = store.getItem(PROFILE_KEY);
    if (!raw) return createDefaultProfile();
    const parsed = JSON.parse(raw);
    const base = createDefaultProfile();
    return {
      ...base,
      ...parsed,
      callsign: String(parsed.callsign || base.callsign).trim().slice(0, 14) || base.callsign,
      leaderboardRuns: Array.isArray(parsed.leaderboardRuns) ? parsed.leaderboardRuns.slice(0, 30) : [],
      saveVault: parsed.saveVault && typeof parsed.saveVault === 'object' ? parsed.saveVault : {},
      settings: {
        ...base.settings,
        ...(parsed.settings || {})
      },
      discoveredPegs: Array.from(new Set([...base.discoveredPegs, ...(parsed.discoveredPegs || [])])),
      discoveredRelics: Array.from(new Set([...(parsed.discoveredRelics || [])])),
      discoveredOrbs: Array.from(new Set([...base.discoveredOrbs, ...(parsed.discoveredOrbs || [])])),
      discoveredBosses: Array.from(new Set([...(parsed.discoveredBosses || [])])),
      achievements: Array.from(new Set([...(parsed.achievements || [])])),
      monetization: {
        ...base.monetization,
        ...(parsed.monetization || {}),
        unlockedThemes: Array.from(new Set(['classic_iron', ...((parsed.monetization && parsed.monetization.unlockedThemes) || [])])),
        purchasedSkus: Array.from(new Set([...((parsed.monetization && parsed.monetization.purchasedSkus) || [])])),
        activatedKeys: Array.from(new Set([...((parsed.monetization && parsed.monetization.activatedKeys) || [])]))
      }
    };
  } catch {
    return createDefaultProfile();
  }
}

export function saveProfile(profile) {
  const store = getBackend();
  try {
    store.setItem(PROFILE_KEY, JSON.stringify(profile));
    return true;
  } catch {
    return false;
  }
}

export function saveActiveRun(serializedRun) {
  const store = getBackend();
  try {
    if (!serializedRun) {
      store.removeItem(AUTOSAVE_KEY);
    } else {
      store.setItem(AUTOSAVE_KEY, JSON.stringify(serializedRun));
    }
    return true;
  } catch {
    return false;
  }
}

export function loadActiveRun() {
  const store = getBackend();
  try {
    const raw = store.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearAllStorageForTests() {
  memoryStore.clear();
  const store = getBackend();
  store.removeItem(PROFILE_KEY);
  store.removeItem(AUTOSAVE_KEY);
}
