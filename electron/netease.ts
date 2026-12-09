import { app } from 'electron';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { toProxyMediaUrl } from './protocol.js';

const require = createRequire(import.meta.url);
const neteaseApi = require('@neteasecloudmusicapienhanced/api') as Record<
  string,
  (params: Record<string, unknown>) => Promise<{ status: number; body: Record<string, any> }>
>;

export interface NeteaseConfig {
  mode: 'builtin' | 'custom';
  customApiBaseUrl: string;
}

interface NeteaseStore extends NeteaseConfig {
  userCookie: string;
  guestCookie: string;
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

export interface NeteaseTrackPayload {
  id: string;
  neteaseId: number;
  title: string;
  artist: string;
  album: string;
  duration: number;
  format: string;
  coverUrl?: string;
  isVip: boolean;
  sourceId: 'netease';
  addedAt: number;
}

let cachedStore: NeteaseStore | null = null;
let anonAttempted = false;

function getStorePath(): string {
  return path.join(app.getPath('userData'), 'pulsedeck-netease.json');
}

function loadStore(): NeteaseStore {
  if (cachedStore) return cachedStore;
  const fallback: NeteaseStore = {
    mode: 'builtin',
    customApiBaseUrl: '',
    userCookie: '',
    guestCookie: '',
  };
  try {
    const raw = fs.readFileSync(getStorePath(), 'utf8');
    const parsed = JSON.parse(raw) as Partial<NeteaseStore>;
    cachedStore = {
      mode: parsed.mode === 'custom' ? 'custom' : 'builtin',
      customApiBaseUrl: typeof parsed.customApiBaseUrl === 'string' ? parsed.customApiBaseUrl : '',
      userCookie: typeof parsed.userCookie === 'string' ? parsed.userCookie : '',
      guestCookie: typeof parsed.guestCookie === 'string' ? parsed.guestCookie : '',
    };
  } catch {
    cachedStore = fallback;
  }
  return cachedStore;
}

function saveStore(store: NeteaseStore): void {
  cachedStore = store;
  try {
    const file = getStorePath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // ignore disk write failures
  }
}

function upgradeHttps(url?: string): string {
  if (!url) return '';
  return url.replace(/^http:\/\//i, 'https://');
}

async function ensureCookie(skipGuest = false): Promise<string> {
  const store = loadStore();
  if (store.userCookie) return store.userCookie;
  if (skipGuest) return '';
  if (store.guestCookie) return store.guestCookie;
  if (anonAttempted) return '';
  anonAttempted = true;

  try {
    const body = await invokeRaw('register_anonimous', { crypto: 'weapi' }, '');
    if (typeof body?.cookie === 'string' && body.cookie) {
      store.guestCookie = body.cookie;
      saveStore(store);
      return store.guestCookie;
    }
  } catch {
    // continue without guest cookie
  }
  return '';
}

async function invokeRaw(
  route: string,
  params: Record<string, unknown>,
  cookie: string
): Promise<Record<string, any>> {
  const store = loadStore();
  if (store.mode === 'custom' && store.customApiBaseUrl.trim()) {
    const base = store.customApiBaseUrl.trim().replace(/\/$/, '');
    const apiPath = route.replace(/_/g, '/');
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) qs.set(k, String(v));
    }
    if (cookie) qs.set('cookie', cookie);
    const res = await fetch(`${base}/${apiPath}?${qs.toString()}`);
    return (await res.json()) as Record<string, any>;
  }

  const fn = neteaseApi[route];
  if (typeof fn !== 'function') {
    throw new Error(`Unsupported NetEase route: ${route}`);
  }
  const result = await fn({
    ...params,
    cookie,
  });
  return result?.body ?? {};
}

async function callApi(
  route: string,
  params: Record<string, unknown> = {},
  opts?: { skipGuest?: boolean }
): Promise<Record<string, any>> {
  const cookie = await ensureCookie(Boolean(opts?.skipGuest));
  return invokeRaw(route, params, cookie);
}

function normalizeSong(song: Record<string, any>): NeteaseTrackPayload {
  const rawArtists = Array.isArray(song.ar)
    ? song.ar
    : Array.isArray(song.artists)
    ? song.artists
    : [];
  const artist =
    rawArtists
      .map((a: Record<string, any>) => a?.name)
      .filter(Boolean)
      .join(' / ') || '未知歌手';

  const albumObj = song.al || song.album || {};
  const rawCover = upgradeHttps(albumObj.picUrl);
  const coverUrl = rawCover ? `${rawCover}?param=400y400` : undefined;
  const durationMs = Number(song.dt ?? song.duration ?? 0);

  return {
    id: `ncm_${song.id}`,
    neteaseId: Number(song.id),
    title: String(song.name || '未知歌曲'),
    artist,
    album: String(albumObj.name || '网易云音乐'),
    duration: Number.isFinite(durationMs) ? Math.round(durationMs / 1000) : 0,
    format: 'NETEASE',
    coverUrl,
    isVip: song.fee === 1,
    sourceId: 'netease',
    addedAt: Date.now(),
  };
}

export function getNeteaseConfig(): NeteaseConfig {
  const store = loadStore();
  return {
    mode: store.mode,
    customApiBaseUrl: store.customApiBaseUrl,
  };
}

export function setNeteaseConfig(cfg: NeteaseConfig): NeteaseConfig {
  const store = loadStore();
  store.mode = cfg.mode === 'custom' ? 'custom' : 'builtin';
  store.customApiBaseUrl = (cfg.customApiBaseUrl || '').trim();
  saveStore(store);
  return getNeteaseConfig();
}

export async function getNeteaseAccount(): Promise<NeteaseAccount | null> {
  const store = loadStore();
  if (!store.userCookie) return null;
  try {
    const body = await callApi('login_status', { timestamp: Date.now() }, { skipGuest: true });
    const profile = body?.data?.profile || body?.profile;
    if (!profile?.userId) return null;
    return {
      userId: Number(profile.userId),
      nickname: String(profile.nickname || '网易云用户'),
      avatarUrl: upgradeHttps(profile.avatarUrl),
      vipType: Number(profile.vipType ?? 0),
    };
  } catch {
    return null;
  }
}

export async function createQrLogin(): Promise<{ unikey: string; qrimg: string }> {
  const keyBody = await invokeRaw('login_qr_key', { timestamp: Date.now() }, '');
  const unikey = String(keyBody?.data?.unikey || '');
  if (!unikey) {
    throw new Error('无法获取网易云登录二维码 Key');
  }
  const createBody = await invokeRaw(
    'login_qr_create',
    { key: unikey, qrimg: true, timestamp: Date.now() },
    ''
  );
  const qrimg = String(createBody?.data?.qrimg || '');
  if (!qrimg) {
    throw new Error('生成二维码图片失败');
  }
  return { unikey, qrimg };
}

export async function checkQrLogin(
  unikey: string
): Promise<{ code: number; message: string; account?: NeteaseAccount | null }> {
  const body = await invokeRaw('login_qr_check', { key: unikey, timestamp: Date.now() }, '');
  const code = Number(body?.code ?? 800);
  const message = String(body?.message || '');

  if (code === 803) {
    const store = loadStore();
    store.userCookie = String(body?.cookie || '');
    saveStore(store);
    const account = await getNeteaseAccount();
    return { code, message: '登录成功', account };
  }
  return { code, message };
}

export function logoutNetease(): boolean {
  const store = loadStore();
  store.userCookie = '';
  saveStore(store);
  return true;
}

export async function searchNeteaseSongs(
  keywords: string,
  limit = 30
): Promise<NeteaseTrackPayload[]> {
  const q = keywords.trim();
  if (!q) return [];
  const body = await callApi('cloudsearch', { keywords: q, type: 1, limit });
  const songs = Array.isArray(body?.result?.songs) ? body.result.songs : [];
  return songs.map(normalizeSong);
}

export async function getRecommendedPlaylists(limit = 18): Promise<NeteasePlaylistSummary[]> {
  const body = await callApi('personalized', { limit });
  const items = Array.isArray(body?.result) ? body.result : [];
  if (items.length > 0) {
    return items.map((pl: Record<string, any>) => ({
      id: Number(pl.id),
      name: String(pl.name || '精选歌单'),
      coverUrl: pl.picUrl ? `${upgradeHttps(pl.picUrl)}?param=320y320` : '',
      trackCount: Number(pl.trackCount ?? 0),
      playCount: Number(pl.playCount ?? 0),
    }));
  }

  const topBody = await callApi('top_playlist', { limit });
  const playlists = Array.isArray(topBody?.playlists) ? topBody.playlists : [];
  return playlists.map((pl: Record<string, any>) => ({
    id: Number(pl.id),
    name: String(pl.name || '热门歌单'),
    coverUrl: pl.coverImgUrl ? `${upgradeHttps(pl.coverImgUrl)}?param=320y320` : '',
    trackCount: Number(pl.trackCount ?? 0),
    playCount: Number(pl.playCount ?? 0),
    creatorName: pl.creator?.nickname ? String(pl.creator.nickname) : undefined,
  }));
}

export async function getDailyRecommendSongs(): Promise<NeteaseTrackPayload[]> {
  const store = loadStore();
  if (!store.userCookie) return [];
  const body = await callApi('recommend_songs', {}, { skipGuest: true });
  const songs = Array.isArray(body?.data?.dailySongs) ? body.data.dailySongs : [];
  return songs.map(normalizeSong);
}

export async function getUserPlaylists(uid: number): Promise<NeteasePlaylistSummary[]> {
  const body = await callApi('user_playlist', { uid, limit: 50 });
  const list = Array.isArray(body?.playlist) ? body.playlist : [];
  return list.map((pl: Record<string, any>) => ({
    id: Number(pl.id),
    name: String(pl.name || '歌单'),
    coverUrl: pl.coverImgUrl ? `${upgradeHttps(pl.coverImgUrl)}?param=320y320` : '',
    trackCount: Number(pl.trackCount ?? 0),
    playCount: Number(pl.playCount ?? 0),
    creatorName: pl.creator?.nickname ? String(pl.creator.nickname) : undefined,
  }));
}

export async function getPlaylistTracks(playlistId: number): Promise<NeteaseTrackPayload[]> {
  const body = await callApi('playlist_track_all', { id: playlistId, limit: 100, offset: 0 });
  const songs = Array.isArray(body?.songs) ? body.songs : [];
  return songs.map(normalizeSong);
}

export async function resolveNeteaseTrack(neteaseId: number): Promise<{
  audioUrl: string | null;
  lrcText?: string;
  isTrial: boolean;
  format: string;
  bitrate?: number;
}> {
  const [urlBody, lyricBody] = await Promise.all([
    callApi('song_url', { id: neteaseId, br: 999000 }).catch(
      () => ({}) as Record<string, any>
    ),
    callApi('lyric', { id: neteaseId }).catch(() => ({}) as Record<string, any>),
  ]);

  let item = Array.isArray(urlBody?.data) ? urlBody.data[0] : null;

  if (!item?.url) {
    const fallbackBody = await callApi('song_url', { id: neteaseId, br: 320000 }).catch(
      () => ({}) as Record<string, any>
    );
    const fallbackItem = Array.isArray(fallbackBody?.data) ? fallbackBody.data[0] : null;
    if (fallbackItem?.url) item = fallbackItem;
  }

  if (!item?.url && loadStore().mode === 'custom') {
    const customV1 = await callApi('song_url_v1', { id: neteaseId, level: 'exhigh' }).catch(
      () => ({}) as Record<string, any>
    );
    const v1Item = Array.isArray(customV1?.data) ? customV1.data[0] : null;
    if (v1Item?.url) item = v1Item;
  }

  const rawUrl = item?.url ? String(item.url) : '';
  const audioUrl = rawUrl ? toProxyMediaUrl(rawUrl) : null;
  const isTrial = Boolean(item?.freeTrialInfo);
  const format = item?.type ? String(item.type).toUpperCase() : 'NETEASE';
  const bitrate = item?.br ? Math.round(Number(item.br) / 1000) : undefined;
  const lrcText = lyricBody?.lrc?.lyric ? String(lyricBody.lrc.lyric) : undefined;

  return { audioUrl, lrcText, isTrial, format, bitrate };
}
