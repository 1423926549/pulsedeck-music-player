import {
  app,
  BrowserWindow,
  dialog,
  globalShortcut,
  ipcMain,
  Menu,
  nativeImage,
  screen,
  Tray,
} from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import {
  loadPersistedState,
  savePersistedState,
  scanFiles,
  scanFolderRecursive,
} from './library.js';
import {
  checkQrLogin,
  createQrLogin,
  getDailyRecommendSongs,
  getNeteaseAccount,
  getNeteaseConfig,
  getPlaylistTracks,
  getRecommendedPlaylists,
  getUserPlaylists,
  logoutNetease,
  resolveNeteaseTrack,
  searchNeteaseSongs,
  setNeteaseConfig,
} from './netease.js';
import { registerMediaScheme, setupMediaProtocol } from './protocol.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

registerMediaScheme();

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let isMiniMode = false;
let savedNormalBounds: Electron.Rectangle | null = null;
let savedMiniPos: { x: number; y: number } | null = null;

function createProgrammaticTrayIcon(): Electron.NativeImage {
  const size = 32;
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const dx = x - 15.5;
      const dy = y - 15.5;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= 14.5) {
        // Aurora indigo-to-cyan gradient circle
        const t = (x + y) / (size * 2);
        const r = Math.round(99 * (1 - t) + 56 * t);
        const g = Math.round(102 * (1 - t) + 189 * t);
        const b = Math.round(241 * (1 - t) + 248 * t);
        rgba[idx] = r;
        rgba[idx + 1] = g;
        rgba[idx + 2] = b;
        rgba[idx + 3] = 255;

        // Inner white play triangle
        if (x >= 11 && x <= 22 && Math.abs(dy) <= (22 - x) * 0.62) {
          rgba[idx] = 255;
          rgba[idx + 1] = 255;
          rgba[idx + 2] = 255;
        }
      } else {
        rgba[idx + 3] = 0;
      }
    }
  }

  // Build valid PNG from RGBA pixels
  const rawScanlines = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    rawScanlines[rowStart] = 0;
    rgba.copy(rawScanlines, rowStart + 1, y * size * 4, (y + 1) * size * 4);
  }
  const compressed = zlib.deflateSync(rawScanlines);

  function crc32(buf: Buffer): number {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      crc ^= buf[i];
      for (let j = 0; j < 8; j++) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function chunk(type: string, data: Buffer): Buffer {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
    return Buffer.concat([len, typeBuf, data, crcBuf]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);

  return nativeImage.createFromBuffer(png);
}

function loadAppIcon(): Electron.NativeImage {
  const candidates =
    process.platform === 'win32'
      ? ['../build/icon.ico', '../build/icon.png']
      : ['../build/icon.png'];
  for (const rel of candidates) {
    const abs = path.join(__dirname, rel);
    if (fs.existsSync(abs)) {
      const img = nativeImage.createFromPath(abs);
      if (!img.isEmpty()) return img;
    }
  }
  return createProgrammaticTrayIcon();
}

function sendPlayerCommand(cmd: string): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('player:command', cmd);
  }
}

function toggleMiniWindow(enable: boolean): boolean {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  if (enable === isMiniMode) return isMiniMode;

  if (enable) {
    if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false);
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    savedNormalBounds = mainWindow.getBounds();
    isMiniMode = true;

    mainWindow.setMinimumSize(360, 140);
    mainWindow.setResizable(false);
    mainWindow.setAlwaysOnTop(true, 'floating');

    const work = screen.getPrimaryDisplay().workArea;
    const width = 440;
    const height = 156;
    const x = savedMiniPos ? savedMiniPos.x : work.x + work.width - width - 24;
    const y = savedMiniPos ? savedMiniPos.y : work.y + work.height - height - 24;
    mainWindow.setBounds({ x, y, width, height }, true);
  } else {
    const cur = mainWindow.getBounds();
    savedMiniPos = { x: cur.x, y: cur.y };
    isMiniMode = false;

    mainWindow.setAlwaysOnTop(false);
    mainWindow.setResizable(true);
    mainWindow.setMinimumSize(920, 600);
    if (savedNormalBounds) {
      mainWindow.setBounds(savedNormalBounds, true);
    } else {
      mainWindow.setSize(1240, 780, true);
      mainWindow.center();
    }
  }
  mainWindow.webContents.send('window:stateChange', {
    isMaximized: mainWindow.isMaximized(),
    isMiniMode,
    isFullScreen: mainWindow.isFullScreen(),
  });
  return isMiniMode;
}

function createWindow(): void {
  const isSmoke = process.env.ELECTRON_SMOKE_TEST === '1';

  mainWindow = new BrowserWindow({
    width: 1240,
    height: 780,
    minWidth: 920,
    minHeight: 600,
    frame: false,
    show: !isSmoke,
    icon: loadAppIcon(),
    backgroundColor: '#0b0f1c',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting && !isSmoke) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.on('maximize', () => {
    mainWindow?.webContents.send('window:stateChange', {
      isMaximized: true,
      isMiniMode,
      isFullScreen: mainWindow.isFullScreen(),
    });
  });
  mainWindow.on('unmaximize', () => {
    mainWindow?.webContents.send('window:stateChange', {
      isMaximized: false,
      isMiniMode,
      isFullScreen: mainWindow.isFullScreen(),
    });
  });
  mainWindow.on('enter-full-screen', () => {
    mainWindow?.webContents.send('window:stateChange', {
      isMaximized: mainWindow.isMaximized(),
      isMiniMode,
      isFullScreen: true,
    });
  });
  mainWindow.on('leave-full-screen', () => {
    mainWindow?.webContents.send('window:stateChange', {
      isMaximized: mainWindow.isMaximized(),
      isMiniMode,
      isFullScreen: false,
    });
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  if (isSmoke) {
    let failed = false;
    mainWindow.webContents.on('console-message', (_e, level, message) => {
      if (level >= 3) {
        failed = true;
        console.error('RENDERER_ERROR:', message);
      }
    });
    mainWindow.webContents.on('render-process-gone', (_e, details) => {
      failed = true;
      console.error('RENDERER_GONE:', details.reason);
    });
    mainWindow.webContents.once('did-finish-load', () => {
      setTimeout(() => {
        if (failed) {
          app.exit(1);
        } else {
          console.log('ELECTRON_BOOT_OK');
          isQuitting = true;
          app.quit();
        }
      }, 900);
    });
    setTimeout(() => {
      console.error('SMOKE_TEST_TIMEOUT');
      app.exit(1);
    }, 15000);
  }
}

function createTray(): void {
  if (process.env.ELECTRON_SMOKE_TEST === '1') return;
  const icon = loadAppIcon().resize({ width: 32, height: 32 });
  tray = new Tray(icon);
  tray.setToolTip('流光音乐 · PulseDeck');

  const menu = Menu.buildFromTemplate([
    {
      label: '显示主窗口',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      },
    },
    {
      label: '切换迷你悬浮窗',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          toggleMiniWindow(!isMiniMode);
        }
      },
    },
    { type: 'separator' },
    { label: '播放 / 暂停', click: () => sendPlayerCommand('toggle') },
    { label: '上一首', click: () => sendPlayerCommand('prev') },
    { label: '下一首', click: () => sendPlayerCommand('next') },
    { type: 'separator' },
    {
      label: '退出 PulseDeck',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(menu);
  tray.on('click', () => {
    if (!mainWindow) return;
    if (mainWindow.isVisible()) {
      mainWindow.focus();
    } else {
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function registerShortcuts(): void {
  if (process.env.ELECTRON_SMOKE_TEST === '1') return;
  const bindings: Array<[string, string]> = [
    ['CommandOrControl+Alt+Space', 'toggle'],
    ['CommandOrControl+Alt+Right', 'next'],
    ['CommandOrControl+Alt+Left', 'prev'],
    ['CommandOrControl+Alt+M', 'toggleMini'],
    ['MediaPlayPause', 'toggle'],
    ['MediaNextTrack', 'next'],
    ['MediaPreviousTrack', 'prev'],
  ];
  for (const [accel, cmd] of bindings) {
    try {
      globalShortcut.register(accel, () => {
        if (cmd === 'toggleMini') {
          if (mainWindow) {
            mainWindow.show();
            toggleMiniWindow(!isMiniMode);
          }
        } else {
          sendPlayerCommand(cmd);
        }
      });
    } catch {
      // Ignore shortcut collision with other apps
    }
  }
}

function setupIpc(): void {
  ipcMain.handle('window:minimize', () => mainWindow?.minimize());
  ipcMain.handle('window:maximizeToggle', () => {
    if (!mainWindow) return false;
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
    return mainWindow.isMaximized();
  });
  ipcMain.handle('window:closeToTray', () => {
    mainWindow?.hide();
  });
  ipcMain.handle('window:quit', () => {
    isQuitting = true;
    app.quit();
  });
  ipcMain.handle('window:isMaximized', () => mainWindow?.isMaximized() ?? false);
  ipcMain.handle('window:isFullScreen', () => mainWindow?.isFullScreen() ?? false);
  ipcMain.handle('window:setFullScreen', (_e, enable: boolean) => {
    if (!mainWindow || mainWindow.isDestroyed()) return false;
    mainWindow.setFullScreen(Boolean(enable));
    return mainWindow.isFullScreen();
  });
  ipcMain.handle('window:setMiniMode', (_e, enable: boolean) => toggleMiniWindow(enable));

  ipcMain.handle('tray:updateNowPlaying', (_e, info: { title?: string; artist?: string }) => {
    if (!tray) return;
    const text = info?.title ? `PulseDeck · ${info.title} - ${info.artist ?? ''}` : 'PulseDeck';
    tray.setToolTip(text.slice(0, 120));
  });

  ipcMain.handle('library:loadState', () => loadPersistedState());
  ipcMain.handle('library:saveState', (_e, state: unknown) => savePersistedState(state));

  ipcMain.handle('library:pickFiles', async () => {
    if (!mainWindow) return [];
    const res = await dialog.showOpenDialog(mainWindow, {
      title: '选择本地音频文件',
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: '音频文件', extensions: ['mp3', 'flac', 'wav', 'ogg', 'm4a', 'aac', 'opus'] },
      ],
    });
    if (res.canceled || !res.filePaths.length) return [];
    return scanFiles(res.filePaths);
  });

  ipcMain.handle('library:pickFolder', async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: '选择本地音乐文件夹',
      properties: ['openDirectory'],
    });
    if (res.canceled || !res.filePaths.length) return null;
    const folder = res.filePaths[0];
    const tracks = await scanFolderRecursive(folder);
    return { folder, tracks };
  });

  ipcMain.handle('library:rescanFolders', async (_e, folders: string[]) => {
    const all: Awaited<ReturnType<typeof scanFolderRecursive>> = [];
    for (const folder of folders) {
      if (fs.existsSync(folder)) {
        const items = await scanFolderRecursive(folder);
        all.push(...items);
      }
    }
    return all;
  });

  ipcMain.handle('library:scanFilesByPath', async (_e, paths: string[]) => {
    const audioFiles: string[] = [];
    const lrcEntries: Array<{ baseName: string; content: string }> = [];

    for (const p of paths) {
      const stat = await fs.promises.stat(p).catch(() => null);
      if (!stat) continue;
      if (stat.isDirectory()) {
        const folderTracks = await scanFolderRecursive(p);
        for (const ft of folderTracks) audioFiles.push(ft.filePath);
      } else if (stat.isFile()) {
        const ext = path.extname(p).toLowerCase();
        if (ext === '.lrc' || ext === '.txt') {
          const content = await fs.promises.readFile(p, 'utf8').catch(() => '');
          if (content) {
            lrcEntries.push({
              baseName: path.basename(p, ext).toLowerCase(),
              content,
            });
          }
        } else {
          audioFiles.push(p);
        }
      }
    }

    const tracks = await scanFiles(Array.from(new Set(audioFiles)));
    return { tracks, lrcEntries };
  });

  ipcMain.handle('library:pickLrcFile', async () => {
    if (!mainWindow) return null;
    const res = await dialog.showOpenDialog(mainWindow, {
      title: '选择 LRC 歌词文件',
      properties: ['openFile'],
      filters: [{ name: '歌词文件', extensions: ['lrc', 'txt'] }],
    });
    if (res.canceled || !res.filePaths.length) return null;
    const content = await fs.promises.readFile(res.filePaths[0], 'utf8').catch(() => null);
    return content ? { name: path.basename(res.filePaths[0]), content } : null;
  });

  // NetEase Cloud Music IPC
  ipcMain.handle('netease:getConfig', () => getNeteaseConfig());
  ipcMain.handle('netease:setConfig', (_e, cfg) => setNeteaseConfig(cfg));
  ipcMain.handle('netease:getAccount', () => getNeteaseAccount());
  ipcMain.handle('netease:createQrLogin', () => createQrLogin());
  ipcMain.handle('netease:checkQrLogin', (_e, unikey: string) => checkQrLogin(unikey));
  ipcMain.handle('netease:logout', () => logoutNetease());
  ipcMain.handle('netease:searchSongs', (_e, keywords: string, limit?: number) =>
    searchNeteaseSongs(keywords, limit)
  );
  ipcMain.handle('netease:getRecommendedPlaylists', (_e, limit?: number) =>
    getRecommendedPlaylists(limit)
  );
  ipcMain.handle('netease:getDailySongs', () => getDailyRecommendSongs());
  ipcMain.handle('netease:getUserPlaylists', (_e, uid: number) => getUserPlaylists(uid));
  ipcMain.handle('netease:getPlaylistTracks', (_e, playlistId: number) =>
    getPlaylistTracks(playlistId)
  );
  ipcMain.handle('netease:resolveTrack', (_e, neteaseId: number) =>
    resolveNeteaseTrack(neteaseId)
  );
}

app.whenReady().then(() => {
  setupMediaProtocol();
  setupIpc();
  createWindow();
  createTray();
  registerShortcuts();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else mainWindow?.show();
  });
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) {
    app.quit();
  }
});
