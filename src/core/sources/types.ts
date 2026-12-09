import type { Track } from '../../types/music';

export interface MusicSourceAdapter {
  id: 'local' | 'netease' | 'qq';
  name: string;
  kind: 'local' | 'online';
  status: 'active' | 'planned';
  description: string;
  capabilities: {
    folderScan: boolean;
    fileImport: boolean;
    search: boolean;
    syncedLyrics: boolean;
    accountLogin: boolean;
  };
  search?: (query: string) => Promise<Track[]>;
  resolveStreamUrl?: (track: Track) => Promise<string | null>;
}
