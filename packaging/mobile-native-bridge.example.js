/**
 * Mobile Native Bridge Template (Capacitor + AdMob + RevenueCat / Play Billing)
 * Load BEFORE src/main.js inside mobile builds to route rewarded ads and IAP through native SDKs.
 */
window.DROPWORKS_CONFIG = { channel: 'mobile_hybrid' };

window.DropworksNativeBridge = {
  async showRewarded(placement) {
    // Wire @capacitor-community/admob rewarded video here:
    // await AdMob.prepareRewardVideoAd({ adId: ADMOB_UNITS[placement] });
    // const reward = await AdMob.showRewardVideoAd();
    // return Boolean(reward);
    console.info('[DropworksNativeBridge] showRewarded stub:', placement);
    return { rewarded: false };
  },
  async purchase(productId) {
    // Wire @revenuecat/purchases-capacitor here:
    // const { customerInfo } = await Purchases.purchaseProduct({ aProduct: productId });
    // return Boolean(customerInfo.entitlements.active[productId]);
    console.info('[DropworksNativeBridge] purchase stub:', productId);
    return { purchased: false };
  }
};
