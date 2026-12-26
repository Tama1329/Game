/**
 * DROPWORKS Entry Bootstrap
 */

import { AppController } from './ui/appController.js';

window.addEventListener('DOMContentLoaded', () => {
  window.__DROPWORKS_APP__ = new AppController();
});
