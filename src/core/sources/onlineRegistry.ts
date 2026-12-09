import { localSourceAdapter } from './localAdapter';
import type { MusicSourceAdapter } from './types';

export const SOURCE_ADAPTERS: MusicSourceAdapter[] = [
  localSourceAdapter,
  {
    id: 'netease',
    name: '网易云音乐适配器',
    kind: 'online',
    status: 'active',
    description: '内置网易云引擎与自定义 API 支持：提供在线搜歌、二维码扫码登录、歌单同步、流式代理及同步歌词解析。',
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
