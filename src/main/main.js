'use strict';
const { app, BrowserWindow, ipcMain, clipboard } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow = null;
let lastClip = '';
let history = [];
if (!app.requestSingleInstanceLock()) app.quit();
else app.on('second-instance', () => { if (mainWindow) { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.show(); mainWindow.focus(); } });

const getStore = () => path.join(app.getPath('userData'), 'history.json');
function loadStore() { try { history = JSON.parse(fs.readFileSync(getStore(), 'utf8')); } catch (_) { history = []; } }
function saveStore() { try { fs.mkdirSync(path.dirname(getStore()), { recursive: true }); fs.writeFileSync(getStore(), JSON.stringify(history.slice(0, 120), null, 2), 'utf8'); } catch (_) {} }
function detectType(text) {
  const t = text.trim();
  if (/^https?:\/\/\S+$/i.test(t)) return 'url';
  if (/(const |function |class |import |def |SELECT |\{[\s\S]*\}|=>|;\s*$)/m.test(t)) return 'code';
  return 'text';
}
function addClip(text) {
  if (!text || !text.trim()) return false;
  const existing = history.find((h) => h.text === text);
  if (existing) { existing.ts = Date.now(); saveStore(); return false; }
  history.unshift({ id: `c-${Date.now()}-${Math.random().toString(36).slice(2,6)}`, text, type: detectType(text), pinned: false, ts: Date.now() });
  history = history.slice(0, 120);
  saveStore();
  return true;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 980, height: 720, minWidth: 760, minHeight: 520,
    backgroundColor: '#0f1116', titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#0f1116', symbolColor: '#e6eaf2', height: 40 },
    show: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: false },
  });
  mainWindow.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
  mainWindow.on('closed', () => { mainWindow = null; });
}

ipcMain.handle('clip:list', () => history);
ipcMain.handle('clip:copy', (_e, text) => { lastClip = String(text ?? ''); clipboard.writeText(lastClip); return true; });
ipcMain.handle('clip:pin', (_e, id) => {
  const it = history.find((x) => x.id === id);
  if (it) { it.pinned = !it.pinned; saveStore(); }
  return history;
});
ipcMain.handle('clip:del', (_e, id) => { history = history.filter((x) => x.id !== id); saveStore(); return history; });
ipcMain.handle('clip:clear', () => { history = history.filter((x) => x.pinned); saveStore(); return history; });

app.whenReady().then(() => {
  loadStore();
  lastClip = clipboard.readText() || '';
  if (lastClip) addClip(lastClip);
  createWindow();
  setInterval(() => {
    const cur = clipboard.readText() || '';
    if (cur && cur !== lastClip) {
      lastClip = cur;
      if (addClip(cur) && mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('clip:updated', history);
    }
  }, 800);
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
