#!/usr/bin/env node
/**
 * DROPWORKS Offline License Key Generator
 * Usage: npm run license:mint -- [pro_pass|cosmetic_pack|founder_bundle] [count]
 */
import { STORE_PRODUCTS, generateUnlockKey } from '../src/core/monetization.js';

const productId = process.argv[2] || 'founder_bundle';
const count = Math.max(1, Math.min(100, Number.parseInt(process.argv[3] || '1', 10) || 1));

if (!STORE_PRODUCTS[productId]) {
  console.error(`Unknown product "${productId}". Valid options: ${Object.keys(STORE_PRODUCTS).join(', ')}`);
  process.exit(1);
}

for (let i = 0; i < count; i++) {
  console.log(generateUnlockKey(productId));
}
