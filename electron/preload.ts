import { contextBridge, ipcRenderer, webUtils } from 'electron';

const electronAPI = {
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximizeWindow: () => ipcRenderer.invoke('window:maximizeToggle'),
  closeToTray: () => ipcRenderer.invoke('window:closeToTray'),
  quitApp: () => ipcRenderer.invoke('window:quit'),
  isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
  isFullScreen: () => ipcRenderer.invoke('window:isFullScreen'),
  setFullScreen: (enable: boolean) => ipcRenderer.invoke('window:setFullScreen', enable),
  setMiniMode: (enable: boolean) => ipcRenderer.invoke('window:setMiniMode', enable),
  updateNowPlayingTray: (info: { title?: string; artist?: string }) =>
    ipcRenderer.invoke('tray:updateNowPlaying', info),

  loadState: () => ipcRenderer.invoke('library:loadState'),
  saveState: (state: unknown) => ipcRenderer.invoke('library:saveState', state),
  pickFiles: () => ipcRenderer.invoke('library:pickFiles'),
  pickFolder: () => ipcRenderer.invoke('library:pickFolder'),
  rescanFolders: (folders: string[]) => ipcRenderer.invoke('library:rescanFolders', folders),
  scanFilesByPath: (paths: string[]) => ipcRenderer.invoke('library:scanFilesByPath', paths),
  pickLrcFile: () => ipcRenderer.invoke('library:pickLrcFile'),

  getPathForFile: (file: File): string => {
    try {
      return webUtils.getPathForFile(file);
    } catch {
      return (file as unknown as { path?: string }).path ?? '';
    }
  },

  onPlayerCommand: (callback: (command: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, command: string) => callback(command);
    ipcRenderer.on('player:command', handler);
    return () => ipcRenderer.removeListener('player:command', handler);
  },

  onWindowStateChange: (
    callback: (state: { isMaximized: boolean; isMiniMode: boolean; isFullScreen?: boolean }) => void
  ) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      state: { isMaximized: boolean; isMiniMode: boolean; isFullScreen?: boolean }
    ) => callback(state);
    ipcRenderer.on('window:stateChange', handler);
    return () => ipcRenderer.removeListener('window:stateChange', handler);
  },
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
