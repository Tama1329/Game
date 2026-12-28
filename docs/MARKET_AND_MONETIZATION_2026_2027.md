# DROPWORKS — 2026–2027 Market Research & Cross-Platform Monetization Playbook

## 1. Key 2026–2027 Industry Findings
- **Indie Market Growth**: Global indie game market reached **`$15.90B` in 2026**, projected to reach **`$31.94B` by 2031** (`14.96%` CAGR, *Mordor Intelligence*).
- **PC Indie Dominance**: PC accounts for **`57.02%`** of indie revenue; **`55.32%`** comes from buy-once **Premium** titles. Compact roguelike sweet spot: **`$4.99–$9.99`**.
- **Store Fees (late 2026)**:
  - **Steam**: `30%` cut (`25%` above `$10M`, `20%` above `$50M`).
  - **Epic Games Store**: `0%` fee on the first **`$1M`** net revenue per product per year (then `12%`).
  - **Microsoft Store PC**: `12%` fee.
  - **itch.io**: Adjustable (`10%` default) for direct sales and pay-what-you-want supporter bundles.
- **Fastest Growth Region**: North America leads share (`33.42%`), while **Asia-Pacific / Southeast Asia** grows fastest at **`17.05%` CAGR** — making built-in **English + Vietnamese** localization a strategic advantage.
- **Mobile Reality (2026–2027)**: **Hybrid Monetization** (Opt-in Rewarded Video + Remove-Ads / Pro Pass IAP + Cosmetics + Direct Web Shop bypassing `15–30%` store commissions) is the dominant sustainable model. Interstitial spam hurts retention; forced ads on PC destroy reviews.
- **HTML5 Web Portals**: Ultra-light bundles (`< 350 KB`) excel on **CrazyGames** (`~60%` ad / `~70%` IAP share in published jam terms, `€100` payout floor), **Poki** (`50%` Poki-referred / `100%` self-referred, web-exclusive while keeping Steam/Mobile rights), and **Bounty Board Arcade** (`90%` ad share, `$50` threshold).

## 2. Tri-Channel Single-Codebase Architecture (`src/core/monetization.js`)
DROPWORKS switches behavior automatically using `detectDistributionChannel(profile)`:
1. **`pc_premium`** (Steam, Epic, itch.io Desktop via Tauri/Electron):
   - `100%` ad-free (Workshop reward bar & Game Over bailout hidden).
   - All 4 Foundry Themes unlocked out of the box (ideal as a `$4.99–$7.99` paid release or supporter edition).
2. **`mobile_hybrid`** (Android/iOS via Capacitor or Mobile Web/PWA):
   - 3 fair opt-in rewarded placements (`shop_bullion` `+$4`, `shop_reroll` free reroll, `gameover_revive` `+1` drop). Disabled in Daily Challenge for leaderboard fairness.
   - 3 non-P2W one-time SKUs: `pro_pass` (`$3.99` / `99.000₫`), `cosmetic_pack` (`$2.99` / `69.000₫`), `founder_bundle` (`$5.99` / `139.000₫`).
   - Direct Web Shop checkout URL hook + signed offline license keys (`DW26-PRO-...`, `DW26-COS-...`, `DW26-FND-...`).
3. **`web_portal`** (CrazyGames, Poki, Google H5 Ads, GitHub Pages):
   - Automatic SDK detection for `CrazyGames.SDK.ad`, `PokiSDK`, Google H5 `adBreak`, and `window.DropworksNativeBridge`.
   - Includes a clean 3-second interactive Sponsor Preview break when no live ad SDK is injected.
   - Built-in PC ↔ Mobile Cross-Save sync (`DW1.<SIG6>.<BASE64>`).

## 3. Publishing & Operations Checklist
1. **Configure Checkout / Portal SDKs**: Copy `packaging/portal-config.example.js`, set `window.DROPWORKS_CONFIG.checkoutUrls` (Stripe, LemonSqueezy, or itch.io) and `channel`.
2. **Mint Customer License Keys**:
   ```bash
   npm run license:mint -- founder_bundle 5
   ```
   Supported SKUs: `pro_pass`, `cosmetic_pack`, `founder_bundle`.
3. **Wrap Mobile (Android / iOS)**: Use `packaging/capacitor.config.json` and implement `window.DropworksNativeBridge` following `packaging/mobile-native-bridge.example.js` (AdMob rewarded + Google Play Billing / StoreKit 2).
4. **Wrap PC Desktop (Steam / Epic / itch.io)**: Use `packaging/tauri.conf.json` or `packaging/steam-electron-main.cjs` — both inject `channel: 'pc_premium'` automatically.
5. **Verify Before Release**:
   ```bash
   npm run build && npm test && npm run simulate
   ```
