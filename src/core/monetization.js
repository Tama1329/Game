/**
 * DROPWORKS Monetization Core (v1.3.0)
 *
 * Three distribution channels share one codebase:
 *  - pc_premium    : Steam / Epic / itch.io / MS Store paid build. NO ads ever.
 *  - mobile_hybrid : Capacitor (Android / iOS) build. Opt-in rewarded ads + IAP + cosmetics.
 *  - web_portal    : CrazyGames / Poki / GitHub Pages. Opt-in rewarded ads via portal SDK
 *                    + optional supporter pack via external checkout or license key.
 *
 * Design rules (fair monetization):
 *  - Nothing sold here changes competitive balance or Daily Seed leaderboards.
 *  - Rewarded placements are always opt-in, single-use per shop/run, and disabled in Daily.
 *  - Paying users (Pro Pass) receive every rewarded bonus instantly without watching ads.
 */

export const DISTRIBUTION_CHANNELS = ['pc_premium', 'mobile_hybrid', 'web_portal'];

const MON_KEY_PREFIX = 'DW26';
const MON_KEY_SALT = 'dropworks-foundry-2026-brass-teal';
const MON_SAVE_PREFIX = 'DW1';

export const FOUNDRY_THEMES = {
  classic_iron: {
    id: 'classic_iron',
    premium: false,
    swatch: ['#1b1815', '#e5a93c', '#3fb8a8'],
    outer: ['#27231e', '#1b1815', '#141210'],
    chamber: ['#211e1a', '#171512', '#100e0c'],
    railAccent: 'rgba(229, 169, 60, 0.28)',
    sightline: 'rgba(229, 169, 60, 0.55)',
    carriageStroke: '#e5a93c'
  },
  cryo_cobalt: {
    id: 'cryo_cobalt',
    premium: true,
    unlockAchievement: 'win_run',
    swatch: ['#121a22', '#6cc4e8', '#d8f1ff'],
    outer: ['#1a2430', '#121a22', '#0c1218'],
    chamber: ['#16202a', '#0f171f', '#0a1016'],
    railAccent: 'rgba(108, 196, 232, 0.30)',
    sightline: 'rgba(140, 214, 245, 0.6)',
    carriageStroke: '#6cc4e8'
  },
  gilded_brass: {
    id: 'gilded_brass',
    premium: true,
    swatch: ['#241c10', '#f2c45a', '#fff1c2'],
    outer: ['#302514', '#241c10', '#18120a'],
    chamber: ['#2a2014', '#1d160d', '#130e08'],
    railAccent: 'rgba(242, 196, 90, 0.36)',
    sightline: 'rgba(255, 214, 120, 0.62)',
    carriageStroke: '#f2c45a'
  },
  crimson_overclock: {
    id: 'crimson_overclock',
    premium: true,
    unlockAchievement: 'win_overclock',
    swatch: ['#1f1212', '#e8644f', '#ffb199'],
    outer: ['#2c1816', '#1f1212', '#150c0b'],
    chamber: ['#261614', '#1a0f0e', '#110a09'],
    railAccent: 'rgba(232, 100, 79, 0.32)',
    sightline: 'rgba(240, 128, 104, 0.6)',
    carriageStroke: '#e8644f'
  }
};

export const STORE_PRODUCTS = {
  pro_pass: {
    id: 'pro_pass',
    sku: 'PRO',
    priceUsd: '$3.99',
    priceVnd: '99.000₫',
    grants: { adFree: true, cosmetics: false, supporterBadge: false, themes: ['cryo_cobalt'] }
  },
  cosmetic_pack: {
    id: 'cosmetic_pack',
    sku: 'COS',
    priceUsd: '$2.99',
    priceVnd: '69.000₫',
    grants: { adFree: false, cosmetics: true, supporterBadge: true, themes: ['cryo_cobalt', 'gilded_brass', 'crimson_overclock'] }
  },
  founder_bundle: {
    id: 'founder_bundle',
    sku: 'FND',
    priceUsd: '$5.99',
    priceVnd: '139.000₫',
    grants: { adFree: true, cosmetics: true, supporterBadge: true, themes: ['cryo_cobalt', 'gilded_brass', 'crimson_overclock'] }
  }
};

function monGlobal() {
  return typeof globalThis !== 'undefined' ? globalThis : {};
}

function monEnsure(profile) {
  if (!profile.monetization) {
    profile.monetization = {
      adFree: false,
      cosmetics: false,
      supporterBadge: false,
      activeTheme: 'classic_iron',
      unlockedThemes: ['classic_iron'],
      purchasedSkus: [],
      rewardedAdsWatched: 0,
      activatedKeys: [],
      sandboxStoreMode: false,
      channelOverride: ''
    };
  }
  const m = profile.monetization;
  if (!Array.isArray(m.unlockedThemes)) m.unlockedThemes = ['classic_iron'];
  if (!m.unlockedThemes.includes('classic_iron')) m.unlockedThemes.unshift('classic_iron');
  if (!Array.isArray(m.purchasedSkus)) m.purchasedSkus = [];
  if (!Array.isArray(m.activatedKeys)) m.activatedKeys = [];
  return m;
}

/* ------------------------------------------------------------------ */
/* Channel detection                                                   */
/* ------------------------------------------------------------------ */

export function detectDistributionChannel(profile = null) {
  const g = monGlobal();
  const override = profile && profile.monetization && profile.monetization.channelOverride;
  if (override && DISTRIBUTION_CHANNELS.includes(override)) return override;

  try {
    if (g.location && typeof g.location.search === 'string') {
      const q = new URLSearchParams(g.location.search).get('channel');
      if (q && DISTRIBUTION_CHANNELS.includes(q)) return q;
    }
  } catch {
    /* ignore */
  }

  const cfg = g.DROPWORKS_CONFIG;
  if (cfg && DISTRIBUTION_CHANNELS.includes(cfg.channel)) return cfg.channel;

  if (g.__TAURI__ || g.__TAURI_INTERNALS__ || (g.process && g.process.versions && g.process.versions.electron) || g.DROPWORKS_STEAM) {
    return 'pc_premium';
  }

  const ua = g.navigator && typeof g.navigator.userAgent === 'string' ? g.navigator.userAgent : '';
  if ((g.Capacitor && typeof g.Capacitor.isNativePlatform === 'function' && g.Capacitor.isNativePlatform()) || g.DropworksNativeBridge) {
    return 'mobile_hybrid';
  }
  if (/Android|iPhone|iPad|iPod/i.test(ua) && g.DropworksNativeBridge) return 'mobile_hybrid';

  return 'web_portal';
}

/* ------------------------------------------------------------------ */
/* Entitlements                                                        */
/* ------------------------------------------------------------------ */

export function isAdFree(profile) {
  return Boolean(profile && profile.monetization && profile.monetization.adFree);
}

export function hasCosmeticsAccess(profile) {
  return Boolean(profile && profile.monetization && profile.monetization.cosmetics);
}

export function hasSupporterBadge(profile) {
  return Boolean(profile && profile.monetization && profile.monetization.supporterBadge);
}

export function isThemeUnlocked(profile, themeId) {
  const theme = FOUNDRY_THEMES[themeId];
  if (!theme) return false;
  if (!theme.premium) return true;
  const m = profile && profile.monetization;
  if (m && Array.isArray(m.unlockedThemes) && m.unlockedThemes.includes(themeId)) return true;
  if (theme.unlockAchievement && profile && Array.isArray(profile.achievements) && profile.achievements.includes(theme.unlockAchievement)) {
    return true;
  }
  return false;
}

export function applyProductEntitlement(profile, productId) {
  const product = STORE_PRODUCTS[productId];
  if (!product) return false;
  const m = monEnsure(profile);
  if (product.grants.adFree) m.adFree = true;
  if (product.grants.cosmetics) m.cosmetics = true;
  if (product.grants.supporterBadge) m.supporterBadge = true;
  for (const themeId of product.grants.themes) {
    if (!m.unlockedThemes.includes(themeId)) m.unlockedThemes.push(themeId);
  }
  if (!m.purchasedSkus.includes(productId)) m.purchasedSkus.push(productId);
  return true;
}

export function isProductOwned(profile, productId) {
  const product = STORE_PRODUCTS[productId];
  const m = profile && profile.monetization;
  if (!product || !m) return false;
  if (Array.isArray(m.purchasedSkus) && m.purchasedSkus.includes(productId)) return true;
  const g = product.grants;
  const themesOk = g.themes.every((t) => Array.isArray(m.unlockedThemes) && m.unlockedThemes.includes(t));
  return (!g.adFree || Boolean(m.adFree)) && (!g.cosmetics || Boolean(m.cosmetics)) && (!g.supporterBadge || Boolean(m.supporterBadge)) && themesOk;
}

/* ------------------------------------------------------------------ */
/* Offline license keys (itch.io / Steam bundles / web supporter)      */
/* ------------------------------------------------------------------ */

function monFnv1a(str, seed) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

// shortcut: deterministic dual-FNV-1a offline signature for indie itch.io/web keys; upgrade to Ed25519 or server webhook verification if live backend added
export function computeKeySignature(sku, nonce) {
  const payload = `${MON_KEY_PREFIX}|${sku}|${nonce}|${MON_KEY_SALT}`;
  const a = monFnv1a(payload, 2166136261);
  const b = monFnv1a(payload.split('').reverse().join(''), 0x9e3779b1);
  const mixed = ((a ^ (b >>> 7)) >>> 0).toString(36) + (b >>> 0).toString(36);
  return mixed.toUpperCase().replace(/[^0-9A-Z]/g, '').padEnd(6, 'X').slice(0, 6);
}

function monRandomNonce() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  const g = monGlobal();
  for (let i = 0; i < 6; i++) {
    let r;
    if (g.crypto && typeof g.crypto.getRandomValues === 'function') {
      r = g.crypto.getRandomValues(new Uint32Array(1))[0];
    } else {
      r = Math.floor(Math.random() * 0xffffffff);
    }
    out += alphabet[r % alphabet.length];
  }
  return out;
}

export function generateUnlockKey(productId, nonce = null) {
  const product = STORE_PRODUCTS[productId];
  if (!product) throw new Error(`Unknown product: ${productId}`);
  const n = String(nonce || monRandomNonce()).toUpperCase().replace(/[^0-9A-Z]/g, '').padEnd(6, 'Z').slice(0, 6);
  return `${MON_KEY_PREFIX}-${product.sku}-${n}-${computeKeySignature(product.sku, n)}`;
}

export function verifyAndRedeemUnlockKey(profile, rawKey) {
  const key = String(rawKey || '').trim().toUpperCase().replace(/\s+/g, '');
  const parts = key.split('-');
  if (parts.length !== 4 || parts[0] !== MON_KEY_PREFIX) return { ok: false, reason: 'format' };
  const [, sku, nonce, sig] = parts;
  const product = Object.values(STORE_PRODUCTS).find((p) => p.sku === sku);
  if (!product) return { ok: false, reason: 'sku' };
  if (!/^[0-9A-Z]{6}$/.test(nonce) || computeKeySignature(sku, nonce) !== sig) return { ok: false, reason: 'signature' };
  const m = monEnsure(profile);
  if (m.activatedKeys.includes(key)) return { ok: false, reason: 'duplicate', productId: product.id };
  m.activatedKeys.push(key);
  applyProductEntitlement(profile, product.id);
  return { ok: true, productId: product.id };
}

/* ------------------------------------------------------------------ */
/* Rewarded placements                                                 */
/* ------------------------------------------------------------------ */

export function detectActiveAdProvider() {
  const g = monGlobal();
  if (g.DropworksNativeBridge && typeof g.DropworksNativeBridge.showRewarded === 'function') return 'native';
  if (g.CrazyGames && g.CrazyGames.SDK && g.CrazyGames.SDK.ad) return 'crazygames';
  if (g.PokiSDK && typeof g.PokiSDK.rewardedBreak === 'function') return 'poki';
  return 'simulated';
}

export function notifyPortalLifecycle(event) {
  const g = monGlobal();
  try {
    if (g.CrazyGames && g.CrazyGames.SDK && g.CrazyGames.SDK.game) {
      if (event === 'gameplayStart') g.CrazyGames.SDK.game.gameplayStart();
      if (event === 'gameplayStop') g.CrazyGames.SDK.game.gameplayStop();
      if (event === 'happytime' && g.CrazyGames.SDK.game.happytime) g.CrazyGames.SDK.game.happytime();
    }
    if (g.PokiSDK) {
      if (event === 'gameplayStart' && g.PokiSDK.gameplayStart) g.PokiSDK.gameplayStart();
      if (event === 'gameplayStop' && g.PokiSDK.gameplayStop) g.PokiSDK.gameplayStop();
    }
  } catch {
    /* portal SDK errors never break gameplay */
  }
}

function monCrazyRewarded() {
  const g = monGlobal();
  return new Promise((resolve) => {
    try {
      g.CrazyGames.SDK.ad.requestAd('rewarded', {
        adStarted: () => {},
        adFinished: () => resolve(true),
        adError: () => resolve(false)
      });
    } catch {
      resolve(false);
    }
  });
}

export async function requestRewardedPlacement({
  placement = 'generic',
  profile = null,
  channel = 'web_portal',
  onMuteAudio = null,
  onRestoreAudio = null,
  onSimulateBreak = null
} = {}) {
  if (channel === 'pc_premium') return { ok: false, provider: 'none', reason: 'premium_channel' };
  if (isAdFree(profile)) return { ok: true, provider: 'pro_pass', instant: true, placement };

  const g = monGlobal();
  const provider = detectActiveAdProvider();
  let ok = false;
  if (typeof onMuteAudio === 'function') onMuteAudio();
  try {
    if (provider === 'native') {
      const res = await g.DropworksNativeBridge.showRewarded(placement);
      ok = Boolean(res === true || (res && res.rewarded));
    } else if (provider === 'crazygames') {
      ok = await monCrazyRewarded();
    } else if (provider === 'poki') {
      ok = Boolean(await g.PokiSDK.rewardedBreak());
    } else if (typeof onSimulateBreak === 'function') {
      // shortcut: local 3s break simulator when no native/portal SDK is mounted; replaced automatically when CrazyGames, Poki, or DropworksNativeBridge is present
      ok = Boolean(await onSimulateBreak(placement));
    } else {
      ok = true;
    }
  } catch {
    ok = false;
  } finally {
    if (typeof onRestoreAudio === 'function') onRestoreAudio();
  }

  if (ok && profile) {
    const m = monEnsure(profile);
    m.rewardedAdsWatched = (m.rewardedAdsWatched || 0) + 1;
  }
  return { ok, provider, placement, instant: false };
}

/* ------------------------------------------------------------------ */
/* Purchases                                                           */
/* ------------------------------------------------------------------ */

export async function purchaseStoreProduct({ productId, profile, channel = 'web_portal' } = {}) {
  const product = STORE_PRODUCTS[productId];
  if (!product || !profile) return { ok: false, reason: 'unknown_product' };
  const g = monGlobal();

  if (g.DropworksNativeBridge && typeof g.DropworksNativeBridge.purchase === 'function') {
    try {
      const res = await g.DropworksNativeBridge.purchase(productId);
      if (res === true || (res && res.purchased)) {
        applyProductEntitlement(profile, productId);
        return { ok: true, productId, via: 'native' };
      }
      return { ok: false, reason: 'cancelled', via: 'native' };
    } catch {
      return { ok: false, reason: 'native_error' };
    }
  }

  const urls = g.DROPWORKS_CONFIG && g.DROPWORKS_CONFIG.checkoutUrls;
  if (urls && urls[productId] && typeof g.open === 'function') {
    g.open(urls[productId], '_blank', 'noopener');
    return { ok: false, reason: 'external_checkout', via: 'web', pendingKey: true };
  }

  if (profile.monetization && profile.monetization.sandboxStoreMode) {
    applyProductEntitlement(profile, productId);
    return { ok: true, productId, via: 'sandbox' };
  }

  return { ok: false, reason: 'needs_sandbox_or_key', channel };
}

/* ------------------------------------------------------------------ */
/* Cross-device save bundle                                            */
/* ------------------------------------------------------------------ */

function monB64Encode(str) {
  const g = monGlobal();
  if (typeof g.TextEncoder === 'function' && typeof g.btoa === 'function') {
    const bytes = new g.TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return g.btoa(bin);
  }
  return g.Buffer.from(str, 'utf8').toString('base64');
}

function monB64Decode(b64) {
  const g = monGlobal();
  if (typeof g.TextDecoder === 'function' && typeof g.atob === 'function') {
    const bin = g.atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new g.TextDecoder().decode(bytes);
  }
  return g.Buffer.from(b64, 'base64').toString('utf8');
}

function monChecksum(b64) {
  return monFnv1a(b64 + MON_KEY_SALT, 2166136261).toString(36).toUpperCase().padStart(6, '0').slice(-6);
}

export function exportSaveBundle(profile, run = null) {
  const payload = JSON.stringify({ v: 1, exportedAt: Date.now(), profile, run: run || null });
  const b64 = monB64Encode(payload);
  return `${MON_SAVE_PREFIX}.${monChecksum(b64)}.${b64}`;
}

export function importSaveBundle(code) {
  const raw = String(code || '').trim().replace(/\s+/g, '');
  const first = raw.indexOf('.');
  const second = raw.indexOf('.', first + 1);
  if (first === -1 || second === -1 || raw.slice(0, first) !== MON_SAVE_PREFIX) return { ok: false, reason: 'format' };
  const chk = raw.slice(first + 1, second);
  const b64 = raw.slice(second + 1);
  if (monChecksum(b64) !== chk) return { ok: false, reason: 'checksum' };
  try {
    const data = JSON.parse(monB64Decode(b64));
    if (!data || typeof data.profile !== 'object' || !data.profile) return { ok: false, reason: 'payload' };
    return { ok: true, profile: data.profile, run: data.run || null };
  } catch {
    return { ok: false, reason: 'payload' };
  }
}

/* ------------------------------------------------------------------ */
/* Signed Run Proofs (DWR1) & Pluggable HTTP Cloud / Key Backend       */
/* ------------------------------------------------------------------ */

export function exportRunProof(entry, callsign = 'FOREMAN') {
  const safeEntry = {
    v: 1,
    callsign: String(entry?.callsign || callsign || 'FOREMAN').trim().slice(0, 14) || 'FOREMAN',
    date: String(entry?.date || new Date().toISOString().slice(0, 10)),
    mode: String(entry?.mode || 'standard'),
    seed: String(entry?.seed || 'UNKNOWN'),
    tableId: String(entry?.tableId || 'standard_mill'),
    stakeId: String(entry?.stakeId || 'foreman'),
    won: Boolean(entry?.won),
    sector: Number(entry?.sector) || 1,
    round: Number(entry?.round) || 1,
    totalOutput: Math.max(0, Math.round(Number(entry?.totalOutput) || 0)),
    bestDrop: Math.max(0, Math.round(Number(entry?.bestDrop) || 0)),
    highestCombo: Math.max(0, Math.round(Number(entry?.highestCombo) || 0)),
    relics: Array.isArray(entry?.relics) ? entry.relics.slice(0, 5) : []
  };
  const b64 = monB64Encode(JSON.stringify(safeEntry));
  const sig = computeKeySignature('RUN', monChecksum(b64));
  return `DWR1.${sig}.${b64}`;
}

export function importRunProof(rawCode) {
  const raw = String(rawCode || '').trim().replace(/\s+/g, '');
  const first = raw.indexOf('.');
  const second = raw.indexOf('.', first + 1);
  if (first === -1 || second === -1 || raw.slice(0, first) !== 'DWR1') return { ok: false, reason: 'format' };
  const sig = raw.slice(first + 1, second);
  const b64 = raw.slice(second + 1);
  if (computeKeySignature('RUN', monChecksum(b64)) !== sig) return { ok: false, reason: 'signature' };
  try {
    const data = JSON.parse(monB64Decode(b64));
    if (!data || typeof data.totalOutput !== 'number' || data.totalOutput < 0 || !data.seed) {
      return { ok: false, reason: 'payload' };
    }
    return { ok: true, entry: data };
  } catch {
    return { ok: false, reason: 'payload' };
  }
}

export function getCloudApiBase(profile) {
  const g = monGlobal();
  const base = (profile && profile.monetization && profile.monetization.cloudEndpoint)
    || (g.DROPWORKS_CONFIG && g.DROPWORKS_CONFIG.apiBaseUrl)
    || '';
  return String(base).trim().replace(/\/+$/, '');
}

export async function verifyUnlockKeyWithBackend(profile, rawKey, fetchImpl = monGlobal().fetch) {
  const apiBase = getCloudApiBase(profile);
  const normalized = String(rawKey || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!apiBase || typeof fetchImpl !== 'function') {
    const local = verifyAndRedeemUnlockKey(profile, normalized);
    return { ...local, via: 'offline' };
  }
  try {
    const res = await fetchImpl(`${apiBase}/api/keys/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: normalized, callsign: profile?.callsign || 'FOREMAN' })
    });
    const data = await res.json();
    if (res.ok && data.ok && STORE_PRODUCTS[data.productId]) {
      const m = monEnsure(profile);
      if (!m.activatedKeys.includes(normalized)) m.activatedKeys.push(normalized);
      applyProductEntitlement(profile, data.productId);
      return { ok: true, productId: data.productId, via: 'backend' };
    }
    return { ok: false, reason: data?.reason || 'rejected', via: 'backend' };
  } catch {
    return { ok: false, reason: 'network', via: 'backend' };
  }
}

export async function syncCloudSave(profile, run = null, direction = 'push', fetchImpl = monGlobal().fetch) {
  const apiBase = getCloudApiBase(profile);
  const callsign = String(profile?.callsign || 'FOREMAN').trim().slice(0, 14) || 'FOREMAN';
  if (!apiBase || typeof fetchImpl !== 'function') return { ok: false, reason: 'no_endpoint' };
  const endpoint = `${apiBase}/api/saves/${encodeURIComponent(callsign)}`;
  try {
    if (direction === 'push') {
      const res = await fetchImpl(endpoint, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bundle: exportSaveBundle(profile, run), updatedAt: Date.now() })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) return { ok: false, reason: data?.reason || 'http_error' };
      return { ok: true, updatedAt: data.updatedAt };
    }
    const res = await fetchImpl(endpoint);
    const data = await res.json();
    if (!res.ok || !data.ok || !data.bundle) return { ok: false, reason: data?.reason || 'not_found' };
    const parsed = importSaveBundle(data.bundle);
    if (!parsed.ok) return { ok: false, reason: parsed.reason };
    return { ok: true, profile: parsed.profile, run: parsed.run, updatedAt: data.updatedAt };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

export async function syncCloudLeaderboard(profile, entryOrNull = null, seedFilter = '', fetchImpl = monGlobal().fetch) {
  const apiBase = getCloudApiBase(profile);
  if (!apiBase || typeof fetchImpl !== 'function') return { ok: false, reason: 'no_endpoint', entries: [] };
  try {
    if (entryOrNull) {
      await fetchImpl(`${apiBase}/api/leaderboard`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ proof: exportRunProof(entryOrNull, profile?.callsign) })
      });
    }
    const q = seedFilter ? `?seed=${encodeURIComponent(seedFilter)}` : '';
    const res = await fetchImpl(`${apiBase}/api/leaderboard${q}`);
    const data = await res.json();
    if (!res.ok || !data.ok) return { ok: false, reason: data?.reason || 'http_error', entries: [] };
    return { ok: true, entries: Array.isArray(data.entries) ? data.entries : [] };
  } catch {
    return { ok: false, reason: 'network', entries: [] };
  }
}
