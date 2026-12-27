/**
 * DROPWORKS Entry Bootstrap
 */

import { AppController } from './ui/appController.js';

function bootDropworks() {
  if (window.__DROPWORKS_APP__) return;
  window.__DROPWORKS_APP__ = new AppController();
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootDropworks);
} else {
  bootDropworks();
}
