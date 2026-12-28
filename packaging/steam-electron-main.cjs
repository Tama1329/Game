/**
 * Steam / PC Premium Electron Wrapper Template (pc_premium: ads permanently suppressed)
 * Usage: install electron + steamworks.js inside a separate packaging folder.
 */
const { app, BrowserWindow } = require('electron');
const path = require('node:path');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#141210',
    webPreferences: {
      contextIsolation: false
    }
  });
  win.loadFile(path.join(__dirname, '..', 'dist', 'dropworks-standalone.html'));
  win.webContents.on('did-finish-load', () => {
    win.webContents.executeJavaScript(
      'window.DROPWORKS_STEAM = true; window.DROPWORKS_CONFIG = { channel: "pc_premium" };'
    );
  });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
