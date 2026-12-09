import type { Track } from '../../types/music';
import type { MusicSourceAdapter } from './types';

export const localSourceAdapter: MusicSourceAdapter = {
  id: 'local',
  name: '本地曲库引擎',
  kind: 'local',
  status: 'active',
  description: '通过 Electron 主进程扫描本地文件夹，解析 FLAC/MP3/WAV/OGG 元数据、内嵌封面与同名 LRC 歌词，支持 Range 流式解码。',
  capabilities: {
    folderScan: true,
    fileImport: true,
    search: true,
    syncedLyrics: true,
    accountLogin: false,
  },
  async resolveStreamUrl(track: Track) {
    return track.audioUrl ?? null;
  },
};
