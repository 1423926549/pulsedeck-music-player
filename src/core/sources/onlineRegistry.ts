import { localSourceAdapter } from './localAdapter';
import type { MusicSourceAdapter } from './types';

export const SOURCE_ADAPTERS: MusicSourceAdapter[] = [
  localSourceAdapter,
  {
    id: 'netease',
    name: '网易云音乐适配器',
    kind: 'online',
    status: 'planned',
    description: '预留在线数据源插件槽位：支持未来接入账号扫码登录、云盘/歌单同步、在线无损直链解析与歌词拉取。',
    capabilities: {
      folderScan: false,
      fileImport: false,
      search: true,
      syncedLyrics: true,
      accountLogin: true,
    },
  },
  {
    id: 'qq',
    name: 'QQ 音乐适配器',
    kind: 'online',
    status: 'planned',
    description: '预留在线数据源插件槽位：支持未来接入 Cookie 授权、防盗链 Referer 请求头代理与逐字歌词解析。',
    capabilities: {
      folderScan: false,
      fileImport: false,
      search: true,
      syncedLyrics: true,
      accountLogin: true,
    },
  },
];
