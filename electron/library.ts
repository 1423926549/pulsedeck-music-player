import { app } from 'electron';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseFile } from 'music-metadata';
import { toMediaUrl } from './protocol.js';

export const SUPPORTED_AUDIO_EXTS = new Set([
  '.mp3',
  '.flac',
  '.wav',
  '.ogg',
  '.m4a',
  '.aac',
  '.opus',
]);

export interface ScannedTrackPayload {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  format: string;
  bitrate?: number;
  sampleRate?: number;
  filePath: string;
  audioUrl: string;
  coverUrl?: string;
  lrcText?: string;
  sourceId: 'local';
  addedAt: number;
}

function getStatePath(): string {
  return path.join(app.getPath('userData'), 'pulsedeck-state.json');
}

function getCoversDir(): string {
  const dir = path.join(app.getPath('userData'), 'covers');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function inferFromFilename(filePath: string): { title: string; artist: string } {
  const base = path.basename(filePath, path.extname(filePath));
  if (base.includes(' - ')) {
    const parts = base.split(' - ');
    return {
      artist: parts[0].trim() || '未知歌手',
      title: parts.slice(1).join(' - ').trim() || base,
    };
  }
  return { artist: '未知歌手', title: base };
}

async function saveEmbeddedCover(data: Uint8Array, mime?: string): Promise<string | undefined> {
  try {
    const hash = crypto.createHash('sha1').update(data).digest('hex');
    const ext = mime?.includes('png') ? '.png' : mime?.includes('webp') ? '.webp' : '.jpg';
    const outPath = path.join(getCoversDir(), `${hash}${ext}`);
    if (!fs.existsSync(outPath)) {
      await fs.promises.writeFile(outPath, data);
    }
    return toMediaUrl(outPath);
  } catch {
    return undefined;
  }
}

async function findSiblingLrc(audioPath: string): Promise<string | undefined> {
  const dir = path.dirname(audioPath);
  const base = path.basename(audioPath, path.extname(audioPath));
  const candidate = path.join(dir, `${base}.lrc`);
  try {
    const stat = await fs.promises.stat(candidate);
    if (stat.isFile()) {
      return await fs.promises.readFile(candidate, 'utf8');
    }
  } catch {
    // ignore missing lrc
  }
  return undefined;
}

export async function parseAudioFile(filePath: string): Promise<ScannedTrackPayload | null> {
  const resolved = path.resolve(filePath);
  const ext = path.extname(resolved).toLowerCase();
  if (!SUPPORTED_AUDIO_EXTS.has(ext)) return null;

  const stat = await fs.promises.stat(resolved).catch(() => null);
  if (!stat || !stat.isFile()) return null;

  const fallback = inferFromFilename(resolved);
  let title = fallback.title;
  let artist = fallback.artist;
  let album = '本地专辑';
  let duration = 0;
  let format = ext.slice(1).toUpperCase();
  let bitrate: number | undefined;
  let sampleRate: number | undefined;
  let coverUrl: string | undefined;

  try {
    const meta = await parseFile(resolved, { duration: true });
    if (meta.common.title?.trim()) title = meta.common.title.trim();
    if (meta.common.artist?.trim()) artist = meta.common.artist.trim();
    if (meta.common.album?.trim()) album = meta.common.album.trim();
    if (meta.format.duration && Number.isFinite(meta.format.duration)) {
      duration = meta.format.duration;
    }
    if (meta.format.container) {
      format = meta.format.container.split('/')[0].toUpperCase();
    }
    if (meta.format.bitrate) bitrate = Math.round(meta.format.bitrate / 1000);
    if (meta.format.sampleRate) sampleRate = meta.format.sampleRate;
    const pic = meta.common.picture?.[0];
    if (pic?.data) {
      coverUrl = await saveEmbeddedCover(pic.data, pic.format);
    }
  } catch {
    // Use filename fallback if metadata parsing fails
  }

  const lrcText = await findSiblingLrc(resolved);
  const id = 'loc_' + crypto.createHash('sha1').update(resolved).digest('hex').slice(0, 14);

  return {
    id,
    title,
    artist,
    album,
    duration,
    format,
    bitrate,
    sampleRate,
    filePath: resolved,
    audioUrl: toMediaUrl(resolved),
    coverUrl,
    lrcText,
    sourceId: 'local',
    addedAt: Date.now(),
  };
}

async function collectAudioPaths(dirPath: string, acc: string[]): Promise<void> {
  const entries = await fs.promises.readdir(dirPath, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dirPath, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      await collectAudioPaths(full, acc);
    } else if (entry.isFile()) {
      if (SUPPORTED_AUDIO_EXTS.has(path.extname(entry.name).toLowerCase())) {
        acc.push(full);
      }
    }
  }
}

export async function scanFiles(paths: string[]): Promise<ScannedTrackPayload[]> {
  const results: ScannedTrackPayload[] = [];
  const batchSize = 8;
  for (let i = 0; i < paths.length; i += batchSize) {
    const chunk = paths.slice(i, i + batchSize);
    const parsed = await Promise.all(chunk.map((p) => parseAudioFile(p)));
    for (const item of parsed) {
      if (item) results.push(item);
    }
  }
  return results;
}

export async function scanFolderRecursive(folderPath: string): Promise<ScannedTrackPayload[]> {
  const filePaths: string[] = [];
  await collectAudioPaths(path.resolve(folderPath), filePaths);
  return scanFiles(filePaths);
}

export async function loadPersistedState(): Promise<unknown | null> {
  try {
    const raw = await fs.promises.readFile(getStatePath(), 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function savePersistedState(data: unknown): Promise<boolean> {
  try {
    const stateFile = getStatePath();
    await fs.promises.mkdir(path.dirname(stateFile), { recursive: true });
    await fs.promises.writeFile(stateFile, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch {
    return false;
  }
}
