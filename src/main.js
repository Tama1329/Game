/**
 * DROPWORKS Entry Bootstrap
 */

import { AppController } from './ui/appController.js';

function bootDropworks() {
  if (window.__DROPWORKS_APP__) return;
  window.__DROPWORKS_APP__ = new AppController();
  const isSwHost =
    location.protocol === 'https:' ||
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1';
  if ('serviceWorker' in navigator && isSwHost && document.querySelector('link[rel="manifest"]')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootDropworks);
} else {
  bootDropworks();
}
