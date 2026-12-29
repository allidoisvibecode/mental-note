const { app, BrowserWindow, ipcMain, dialog, shell, Tray, Menu, Notification, nativeImage } = require('electron');
const fs = require('fs'), path = require('path');

app.setAppUserModelId('com.mentalnote.app');
// Already running (often in the tray): leave at once. app.quit() would keep starting up and fight over the GPU cache.
if (!app.requestSingleInstanceLock()) app.exit(0);

// Everything lives in Documents\Mental Note
const DIR = path.join(app.getPath('documents'), 'Mental Note');
const MEDIA = path.join(DIR, 'media');
const FILE = path.join(DIR, 'mental-note.json');
const BAK = path.join(DIR, 'mental-note.bak.json');
const WIN = path.join(DIR, 'window.json');
const ICON = path.join(__dirname, 'icon.png');
fs.mkdirSync(MEDIA, { recursive: true });

let win, tray, quitting = false, keepTray = true;

function loadState() {
  for (const f of [FILE, BAK]) {
    try { const s = fs.readFileSync(f, 'utf8'); JSON.parse(s); return s; } catch (e) {}
  }
  return null;
}
function saveState(s) {
  try {
    if (fs.existsSync(FILE)) fs.copyFileSync(FILE, BAK);
    fs.writeFileSync(FILE + '.tmp', s);
    fs.renameSync(FILE + '.tmp', FILE);
  } catch (e) {}
}
function saveBounds() {
  try { if (win && !win.isDestroyed()) fs.writeFileSync(WIN, JSON.stringify(win.getNormalBounds())); } catch (e) {}
}
function showWin() { if (!win) return; win.show(); if (win.isMinimized()) win.restore(); win.focus(); }

function createWindow() {
  let b = { width: 1100, height: 760 };
  try { Object.assign(b, JSON.parse(fs.readFileSync(WIN, 'utf8'))); } catch (e) {}
  win = new BrowserWindow(Object.assign(b, {
    minWidth: 640, minHeight: 480, frame: false, backgroundColor: '#000000', show: false,
    icon: ICON, title: 'Mental Note',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required'
    }
  }));
  win.setMenu(null);
  win.loadFile('index.html');
  win.once('ready-to-show', () => win.show());
  win.on('close', e => {
    saveBounds();
    if (!quitting && keepTray) { e.preventDefault(); win.hide(); }
  });
  // Stop drawing while hidden or minimized; reminders and music keep running
  for (const [ev, on] of [['hide', false], ['minimize', false], ['show', true], ['restore', true]])
    win.on(ev, () => win.webContents.send('visible', on));
  win.on('closed', () => app.quit());
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
  tray = new Tray(nativeImage.createFromPath(ICON).resize({ width: 16, height: 16 }));
  tray.setToolTip('Mental Note');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Mental Note', click: showWin },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } }
  ]));
  tray.on('click', showWin);
});
app.on('second-instance', showWin);
app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => {});

ipcMain.on('load', e => { e.returnValue = loadState(); });
ipcMain.on('save', (e, s) => saveState(s));
ipcMain.on('save-sync', (e, s) => { saveState(s); e.returnValue = 1; });
ipcMain.on('min', () => win && win.minimize());
ipcMain.on('close', () => win && win.close());
ipcMain.on('open-folder', () => shell.openPath(DIR));
ipcMain.on('notify', (e, title, body) => {
  const n = new Notification({ title, body, icon: ICON });
  n.on('click', showWin);
  n.show();
});
ipcMain.on('bg', (e, o) => {
  keepTray = !!o.tray;
  app.setLoginItemSettings({
    openAtLogin: !!o.startup, path: process.execPath,
    args: app.isPackaged ? [] : [app.getAppPath()]
  });
});
ipcMain.handle('read', (e, p) => {
  const full = path.resolve(p);
  if (!full.startsWith(MEDIA)) return null;
  return fs.readFileSync(full);
});
ipcMain.handle('pick', async (e, kind) => {
  const filters = kind === 'audio'
    ? [{ name: 'Audio', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac'] }]
    : [{ name: 'Images and videos', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'mp4', 'webm', 'mov', 'm4v'] }];
  const r = await dialog.showOpenDialog(win, { properties: ['openFile'], filters });
  if (r.canceled || !r.filePaths[0]) return null;
  const src = r.filePaths[0], ext = path.extname(src).toLowerCase();
  const dest = path.join(MEDIA, Date.now() + ext);
  fs.copyFileSync(src, dest);
  return { path: dest, name: path.basename(src), video: ['.mp4', '.webm', '.mov', '.m4v'].includes(ext) };
});

ipcMain.handle('fonts', async () => {
  try {
    const f = await require('font-list').getFonts({ disableQuoting: true });
    return [...new Set(f.map(x => String(x).replace(/^"|"$/g, '')))].sort((a, b) => a.localeCompare(b));
  } catch (e) { return []; }
});
