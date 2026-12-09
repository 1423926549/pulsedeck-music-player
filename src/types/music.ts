export type ThemeId = 'aurora';
export type PlayMode = 'loop' | 'shuffle' | 'single';
export type VizMode = 'bars' | 'wave' | 'radial';
export type InspectorTab = 'lyrics' | 'eq' | 'queue';
export type LibraryView =
  | 'all'
  | 'favorites'
  | 'artists'
  | 'albums'
  | 'playlist'
  | 'netease_discover'
  | 'netease_playlist';
export type SortKey = 'default' | 'title' | 'artist' | 'duration';
export type EqPresetId = 'flat' | 'pop' | 'rock' | 'bass' | 'vocal' | 'electronic' | 'custom';

export interface LrcLine {
  time: number;
  text: string;
}

export interface SynthSpec {
  bpm: number;
  notes: number[];
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  format: string;
  bitrate?: number;
  sampleRate?: number;
  filePath?: string;
  audioUrl?: string;
  coverUrl?: string;
  coverSvg?: string;
  lrcText?: string;
  favorite?: boolean;
  sourceId: 'local' | 'demo' | 'netease' | 'qq';
  isDemo?: boolean;
  neteaseId?: number;
  isVip?: boolean;
  isTrial?: boolean;
  synth?: SynthSpec;
  addedAt: number;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
}

export interface NeteaseConfig {
  mode: 'builtin' | 'custom';
  customApiBaseUrl: string;
}

export interface NeteaseAccount {
  userId: number;
  nickname: string;
  avatarUrl: string;
  vipType: number;
}

export interface NeteasePlaylistSummary {
  id: number;
  name: string;
  coverUrl: string;
  trackCount: number;
  playCount: number;
  creatorName?: string;
}

export interface NeteaseQrSession {
  unikey: string;
  qrimg: string;
}

export interface NeteaseQrStatus {
  code: number; // 800 expired, 801 waiting, 802 confirming, 803 logged in
  message: string;
  account?: NeteaseAccount | null;
}

export interface ResolvedNeteaseTrack {
  audioUrl: string | null;
  lrcText?: string;
  isTrial: boolean;
  format: string;
  bitrate?: number;
}

export interface PersistedAppState {
  version: number;
  tracks: Track[];
  playlists: Playlist[];
  folders: string[];
  theme?: ThemeId;
  volume: number;
  muted: boolean;
  playMode: PlayMode;
  vizMode: VizMode;
  eqEnabled: boolean;
  eqGains: number[];
  eqPreset: EqPresetId;
  currentTrackId: string | null;
}
