import type {
  NeteaseAccount,
  NeteaseConfig,
  NeteasePlaylistSummary,
  NeteaseQrSession,
  NeteaseQrStatus,
  PersistedAppState,
  ResolvedNeteaseTrack,
  Track,
} from './music';

export interface ElectronAPI {
  minimizeWindow: () => Promise<void>;
  toggleMaximizeWindow: () => Promise<boolean>;
  closeToTray: () => Promise<void>;
  quitApp: () => Promise<void>;
  isMaximized: () => Promise<boolean>;
  isFullScreen: () => Promise<boolean>;
  setFullScreen: (enable: boolean) => Promise<boolean>;
  setMiniMode: (enable: boolean) => Promise<boolean>;
  updateNowPlayingTray: (info: { title?: string; artist?: string }) => Promise<void>;

  loadState: () => Promise<PersistedAppState | null>;
  saveState: (state: PersistedAppState) => Promise<boolean>;
  pickFiles: () => Promise<Track[]>;
  pickFolder: () => Promise<{ folder: string; tracks: Track[] } | null>;
  rescanFolders: (folders: string[]) => Promise<Track[]>;
  scanFilesByPath: (paths: string[]) => Promise<{
    tracks: Track[];
    lrcEntries: Array<{ baseName: string; content: string }>;
  }>;
  pickLrcFile: () => Promise<{ name: string; content: string } | null>;
  getPathForFile: (file: File) => string;

  neteaseGetConfig: () => Promise<NeteaseConfig>;
  neteaseSetConfig: (cfg: NeteaseConfig) => Promise<NeteaseConfig>;
  neteaseGetAccount: () => Promise<NeteaseAccount | null>;
  neteaseCreateQrLogin: () => Promise<NeteaseQrSession>;
  neteaseCheckQrLogin: (unikey: string) => Promise<NeteaseQrStatus>;
  neteaseLogout: () => Promise<boolean>;
  neteaseSearchSongs: (keywords: string, limit?: number) => Promise<Track[]>;
  neteaseGetRecommendedPlaylists: (limit?: number) => Promise<NeteasePlaylistSummary[]>;
  neteaseGetDailySongs: () => Promise<Track[]>;
  neteaseGetUserPlaylists: (uid: number) => Promise<NeteasePlaylistSummary[]>;
  neteaseGetPlaylistTracks: (playlistId: number) => Promise<Track[]>;
  neteaseResolveTrack: (neteaseId: number) => Promise<ResolvedNeteaseTrack>;

  onPlayerCommand: (callback: (command: string) => void) => () => void;
  onWindowStateChange: (
    callback: (state: { isMaximized: boolean; isMiniMode: boolean; isFullScreen?: boolean }) => void
  ) => () => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
