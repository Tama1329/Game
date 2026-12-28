import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOUNDRY_THEMES,
  STORE_PRODUCTS,
  detectDistributionChannel,
  isAdFree,
  hasSupporterBadge,
  isThemeUnlocked,
  isProductOwned,
  generateUnlockKey,
  verifyAndRedeemUnlockKey,
  requestRewardedPlacement,
  exportSaveBundle,
  importSaveBundle
} from '../src/core/monetization.js';
import {
  createDefaultProfile,
  loadProfile,
  saveProfile,
  clearAllStorageForTests
} from '../src/core/storage.js';
import {
  createNewRun,
  generateWorkshopShop,
  canUseRewardedPlacement,
  claimWorkshopSupplyReward,
  claimWorkshopFreeReroll,
  claimEmergencyBailout,
  recordRunToProfile,
  buildShareableReceipt
} from '../src/core/runState.js';

function withGlobals(overrides, fn) {
  const saved = {};
  for (const key of Object.keys(overrides)) {
    saved[key] = Object.prototype.hasOwnProperty.call(globalThis, key) ? globalThis[key] : undefined;
    if (overrides[key] === undefined) delete globalThis[key];
    else globalThis[key] = overrides[key];
  }
  const restore = () => {
    for (const key of Object.keys(saved)) {
      if (saved[key] === undefined) delete globalThis[key];
      else globalThis[key] = saved[key];
    }
  };
  try {
    const out = fn();
    if (out && typeof out.then === 'function') {
      return out.finally(restore);
    }
    restore();
    return out;
  } catch (err) {
    restore();
    throw err;
  }
}

test('detectDistributionChannel respects override, config, Tauri, native bridge, and default', () => {
  const profile = createDefaultProfile();
  assert.equal(detectDistributionChannel(profile), 'web_portal');

  profile.monetization.channelOverride = 'pc_premium';
  assert.equal(detectDistributionChannel(profile), 'pc_premium');

  profile.monetization.channelOverride = '';
  withGlobals({ DROPWORKS_CONFIG: { channel: 'mobile_hybrid' } }, () => {
    assert.equal(detectDistributionChannel(profile), 'mobile_hybrid');
  });

  withGlobals({ DROPWORKS_CONFIG: undefined, __TAURI__: {} }, () => {
    assert.equal(detectDistributionChannel(profile), 'pc_premium');
  });

  withGlobals({ DROPWORKS_CONFIG: undefined, __TAURI__: undefined, DropworksNativeBridge: {} }, () => {
    assert.equal(detectDistributionChannel(profile), 'mobile_hybrid');
  });
});

test('generateUnlockKey and verifyAndRedeemUnlockKey validate all 3 SKUs and reject invalid/duplicate keys', () => {
  for (const skuId of Object.keys(STORE_PRODUCTS)) {
    const profile = createDefaultProfile();
    const key = generateUnlockKey(skuId, 'AB12CD');
    assert.match(key, /^DW26-[A-Z]{3}-AB12CD-[0-9A-Z]{6}$/);

    const okRes = verifyAndRedeemUnlockKey(profile, key);
    assert.equal(okRes.ok, true);
    assert.equal(okRes.productId, skuId);

    const dupRes = verifyAndRedeemUnlockKey(profile, key);
    assert.equal(dupRes.ok, false);
    assert.equal(dupRes.reason, 'duplicate');
  }

  const profile = createDefaultProfile();
  assert.equal(verifyAndRedeemUnlockKey(profile, 'BAD-FORMAT').reason, 'format');
  assert.equal(verifyAndRedeemUnlockKey(profile, 'DW26-ZZZ-AB12CD-123456').reason, 'sku');

  const validKey = generateUnlockKey('founder_bundle', 'QWERTY');
  const tampered = validKey.slice(0, -1) + (validKey.endsWith('0') ? '1' : '0');
  assert.equal(verifyAndRedeemUnlockKey(profile, tampered).reason, 'signature');
});

test('isThemeUnlocked handles free, achievement-gated, and SKU-unlocked themes', () => {
  const base = createDefaultProfile();
  assert.equal(isThemeUnlocked(base, 'classic_iron'), true);
  assert.equal(isThemeUnlocked(base, 'cryo_cobalt'), false);
  assert.equal(isThemeUnlocked(base, 'gilded_brass'), false);
  assert.equal(isThemeUnlocked(base, 'crimson_overclock'), false);
  assert.equal(Object.keys(FOUNDRY_THEMES).length, 4);

  const achProfile = createDefaultProfile();
  achProfile.achievements.push('win_run', 'win_overclock');
  assert.equal(isThemeUnlocked(achProfile, 'cryo_cobalt'), true);
  assert.equal(isThemeUnlocked(achProfile, 'crimson_overclock'), true);
  assert.equal(isThemeUnlocked(achProfile, 'gilded_brass'), false);

  const proProfile = createDefaultProfile();
  verifyAndRedeemUnlockKey(proProfile, generateUnlockKey('pro_pass', 'PRO123'));
  assert.equal(isAdFree(proProfile), true);
  assert.equal(isThemeUnlocked(proProfile, 'cryo_cobalt'), true);
  assert.equal(isThemeUnlocked(proProfile, 'gilded_brass'), false);

  const cosProfile = createDefaultProfile();
  verifyAndRedeemUnlockKey(cosProfile, generateUnlockKey('cosmetic_pack', 'COS123'));
  assert.equal(hasSupporterBadge(cosProfile), true);
  assert.equal(isThemeUnlocked(cosProfile, 'gilded_brass'), true);
  assert.equal(isThemeUnlocked(cosProfile, 'crimson_overclock'), true);
  assert.equal(isProductOwned(cosProfile, 'pro_pass'), false);

  const founderProfile = createDefaultProfile();
  verifyAndRedeemUnlockKey(founderProfile, generateUnlockKey('founder_bundle', 'FND123'));
  assert.equal(isProductOwned(founderProfile, 'founder_bundle'), true);
  assert.equal(isProductOwned(founderProfile, 'pro_pass'), true);
  assert.equal(isProductOwned(founderProfile, 'cosmetic_pack'), true);
});

test('requestRewardedPlacement suppresses ads on pc_premium, grants instant on pro_pass, and works with CrazyGames/Poki', async () => {
  const profile = createDefaultProfile();

  const pcRes = await requestRewardedPlacement({
    placement: 'workshop_supply',
    profile,
    channel: 'pc_premium'
  });
  assert.equal(pcRes.ok, false);
  assert.equal(pcRes.reason, 'premium_channel');

  const proProfile = createDefaultProfile();
  verifyAndRedeemUnlockKey(proProfile, generateUnlockKey('pro_pass', 'ADFREE'));
  let sdkCalled = false;
  await withGlobals(
    { PokiSDK: { rewardedBreak: async () => { sdkCalled = true; return true; } } },
    async () => {
      const proRes = await requestRewardedPlacement({
        placement: 'workshop_supply',
        profile: proProfile,
        channel: 'web_portal'
      });
      assert.equal(proRes.ok, true);
      assert.equal(proRes.provider, 'pro_pass');
      assert.equal(proRes.instant, true);
      assert.equal(sdkCalled, false);
    }
  );

  // Mock CrazyGames SDK
  let muted = 0;
  let restored = 0;
  await withGlobals(
    {
      PokiSDK: undefined,
      CrazyGames: {
        SDK: {
          ad: {
            requestAd: (type, cbs) => {
              assert.equal(type, 'rewarded');
              cbs.adStarted();
              cbs.adFinished();
            }
          }
        }
      }
    },
    async () => {
      const res = await requestRewardedPlacement({
        placement: 'workshop_reroll',
        profile,
        channel: 'web_portal',
        onMuteAudio: () => { muted += 1; },
        onRestoreAudio: () => { restored += 1; }
      });
      assert.equal(res.ok, true);
      assert.equal(res.provider, 'crazygames');
      assert.equal(profile.monetization.rewardedAdsWatched, 1);
      assert.equal(muted, 1);
      assert.equal(restored, 1);
    }
  );

  // Mock Poki SDK
  await withGlobals(
    {
      CrazyGames: undefined,
      PokiSDK: { rewardedBreak: async () => true }
    },
    async () => {
      const res = await requestRewardedPlacement({
        placement: 'emergency_bailout',
        profile,
        channel: 'web_portal',
        onMuteAudio: () => { muted += 1; },
        onRestoreAudio: () => { restored += 1; }
      });
      assert.equal(res.ok, true);
      assert.equal(res.provider, 'poki');
      assert.equal(profile.monetization.rewardedAdsWatched, 2);
      assert.equal(muted, 2);
      assert.equal(restored, 2);
    }
  );
});

test('runState rewarded helpers enforce channel/mode gates, single-use, and idempotent recording', () => {
  const daily = createNewRun({ mode: 'daily', seed: 'DAILY1' });
  daily.phase = 'shop';
  daily.shop = generateWorkshopShop(daily);
  assert.equal(canUseRewardedPlacement(daily, 'workshop_supply', 'web_portal'), false);

  const sandbox = createNewRun({ mode: 'sandbox', seed: 'SAND1' });
  sandbox.phase = 'shop';
  sandbox.shop = generateWorkshopShop(sandbox);
  assert.equal(canUseRewardedPlacement(sandbox, 'workshop_supply', 'web_portal'), false);

  const run = createNewRun({ mode: 'standard', seed: 'REWARD1' });
  run.phase = 'shop';
  run.shop = generateWorkshopShop(run);
  assert.equal(canUseRewardedPlacement(run, 'workshop_supply', 'pc_premium'), false);
  assert.equal(canUseRewardedPlacement(run, 'workshop_supply', 'web_portal'), true);

  const startCash = run.cash;
  assert.equal(claimWorkshopSupplyReward(run, 4), true);
  assert.equal(run.cash, startCash + 4);
  assert.equal(claimWorkshopSupplyReward(run, 4), false);

  const beforeRerollCash = run.cash;
  const beforeRerollCost = run.shop.rerollCost;
  assert.equal(claimWorkshopFreeReroll(run), true);
  assert.equal(run.cash, beforeRerollCash);
  assert.equal(run.shop.rerollCost, beforeRerollCost);
  assert.equal(claimWorkshopFreeReroll(run), false);

  // Bailout + idempotent profile recording
  const profile = createDefaultProfile();
  run.phase = 'gameover';
  run.dropsRemaining = 0;
  recordRunToProfile(run, profile, false);
  assert.equal(profile.totalRuns, 1);

  assert.equal(claimEmergencyBailout(run), true);
  assert.equal(run.phase, 'playing');
  assert.equal(run.dropsRemaining, 2);
  assert.equal(claimEmergencyBailout(run), false);

  run.phase = 'victory';
  run.stats.totalOutput += 500;
  recordRunToProfile(run, profile, true);
  assert.equal(profile.totalRuns, 1);
  assert.equal(profile.wins, 1);
  assert.equal(profile.recentRuns.length, 1);

  const receipt = buildShareableReceipt(run, 'vi', true);
  assert.ok(receipt.startsWith('★ DROPWORKS'));
});

test('exportSaveBundle / importSaveBundle round-trip Vietnamese UTF-8 and detect tampering; loadProfile deep-merges', () => {
  clearAllStorageForTests();
  const profile = createDefaultProfile();
  profile.settings.lang = 'vi';
  verifyAndRedeemUnlockKey(profile, generateUnlockKey('founder_bundle', 'SYNC99'));
  const run = createNewRun({ mode: 'standard', seed: 'BUNDL1' });

  const code = exportSaveBundle(profile, run);
  assert.ok(code.startsWith('DW1.'));

  const parsed = importSaveBundle(code);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.profile.settings.lang, 'vi');
  assert.equal(parsed.profile.monetization.adFree, true);
  assert.equal(parsed.run.seedCode, 'BUNDL1');

  assert.equal(importSaveBundle('BAD.CODE').reason, 'format');
  const tampered = code.slice(0, -2) + (code.endsWith('AA') ? 'BB' : 'AA');
  assert.equal(importSaveBundle(tampered).reason, 'checksum');

  // Legacy profile deep-merge preserves monetization defaults and deduplicates arrays
  saveProfile({ totalRuns: 3, monetization: { unlockedThemes: ['cryo_cobalt', 'cryo_cobalt'], purchasedSkus: ['pro_pass', 'pro_pass'] } });
  const loaded = loadProfile();
  assert.equal(loaded.totalRuns, 3);
  assert.deepEqual(loaded.monetization.unlockedThemes, ['classic_iron', 'cryo_cobalt']);
  assert.deepEqual(loaded.monetization.purchasedSkus, ['pro_pass']);
  assert.equal(loaded.settings.touchFireMode, 'button');
  assert.equal(loaded.settings.haptics, true);
  clearAllStorageForTests();
});
