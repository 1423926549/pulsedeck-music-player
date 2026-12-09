import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Heart,
  ListPlus,
  Loader2,
  Play,
  Plus,
  QrCode,
  Search,
} from 'lucide-react';
import { formatTime } from '../core/lrc';
import type {
  LibraryView,
  NeteaseAccount,
  NeteasePlaylistSummary,
  Track,
} from '../types/music';
import { CoverArt } from './CoverArt';

export type DiscoverSubTab = 'search' | 'hot' | 'daily';

interface NeteaseViewProps {
  view: LibraryView;
  account: NeteaseAccount | null;
  activePlaylist: NeteasePlaylistSummary | null;
  playlistTracks: Track[];
  playlistLoading: boolean;
  favoriteIds: Set<string>;
  currentTrackId: string | null;
  isPlaying: boolean;
  popFavId: string | null;
  onOpenPlaylist: (playlist: NeteasePlaylistSummary, fromDiscover?: boolean) => void;
  onBackFromPlaylist: () => void;
  onPlayTrack: (track: Track, queueTracks: Track[]) => void;
  onToggleFavorite: (track: Track) => void;
  onOpenAddPlaylist: (track: Track) => void;
  onAppendToQueue: (track: Track) => void;
  onOpenAuth: () => void;
}

function formatPlayCount(n: number): string {
  if (n >= 100000000) return `${(n / 100000000).toFixed(1)}亿`;
  if (n >= 10000) return `${Math.round(n / 10000)}万`;
  return String(n);
}

export const NeteaseView: React.FC<NeteaseViewProps> = ({
  view,
  account,
  activePlaylist,
  playlistTracks,
  playlistLoading,
  favoriteIds,
  currentTrackId,
  isPlaying,
  popFavId,
  onOpenPlaylist,
  onBackFromPlaylist,
  onPlayTrack,
  onToggleFavorite,
  onOpenAddPlaylist,
  onAppendToQueue,
  onOpenAuth,
}) => {
  const [subTab, setSubTab] = useState<DiscoverSubTab>('search');
  const [query, setQuery] = useState('');
  const [searchTracks, setSearchTracks] = useState<Track[]>([]);
  const [hotPlaylists, setHotPlaylists] = useState<NeteasePlaylistSummary[]>([]);
  const [dailyTracks, setDailyTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (view === 'netease_discover' && subTab === 'hot' && hotPlaylists.length === 0) {
      if (typeof window.electronAPI?.neteaseGetRecommendedPlaylists !== 'function') {
        setErrorMsg('网易云后台服务尚未加载，请完全退出后重启应用');
        return;
      }
      setErrorMsg(null);
      setLoading(true);
      void window.electronAPI
        .neteaseGetRecommendedPlaylists(18)
        .then((res) => setHotPlaylists(res ?? []))
        .catch(() => setErrorMsg('获取热门歌单失败，请检查网络连接'))
        .finally(() => setLoading(false));
    }
  }, [view, subTab, hotPlaylists.length]);

  useEffect(() => {
    if (view === 'netease_discover' && subTab === 'daily' && account) {
      if (typeof window.electronAPI?.neteaseGetDailySongs !== 'function') {
        setErrorMsg('网易云后台服务尚未加载，请完全退出后重启应用');
        return;
      }
      setErrorMsg(null);
      setLoading(true);
      void window.electronAPI
        .neteaseGetDailySongs()
        .then((res) => setDailyTracks(res ?? []))
        .catch(() => setErrorMsg('获取每日推荐失败，请检查网络或重新登录'))
        .finally(() => setLoading(false));
    }
  }, [view, subTab, account]);

  const handleSearch = async () => {
    const q = query.trim();
    if (!q) return;
    setSubTab('search');
    if (typeof window.electronAPI?.neteaseSearchSongs !== 'function') {
      setErrorMsg('网易云后台服务尚未加载，请完全退出后重启应用');
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await window.electronAPI.neteaseSearchSongs(q, 35);
      setSearchTracks(res ?? []);
    } catch {
      setErrorMsg('搜索失败，请检查网络或接口设置');
    } finally {
      setLoading(false);
    }
  };

  const renderTrackRows = (items: Track[]) => {
    if (items.length === 0) {
      return (
        <div className="h-52 flex items-center justify-center text-xs p-muted">
          {subTab === 'search' ? '输入歌名、歌手或专辑按回车搜索网易云音乐' : '暂无歌曲'}
        </div>
      );
    }

    return (
      <div className="space-y-1">
        {items.map((t, idx) => {
          const isCur = t.id === currentTrackId;
          const isFav = favoriteIds.has(t.id);
          return (
            <div
              key={t.id}
              onClick={() => onPlayTrack(t, items)}
              style={{ animationDelay: `${Math.min(idx * 18, 160)}ms` }}
              className={`row-enter jelly-row group flex items-center gap-3 px-2.5 py-2 rounded-xl border cursor-pointer ${
                isCur ? 'p-active p-border' : 'border-transparent p-hover'
              }`}
            >
              {isCur && isPlaying ? (
                <div className="w-5 h-4 flex items-end justify-center gap-0.5 shrink-0">
                  <span
                    className="w-1 h-3.5 rounded-full playing-bar"
                    style={{ backgroundColor: 'var(--p-accent)' }}
                  />
                  <span
                    className="w-1 h-3.5 rounded-full playing-bar"
                    style={{ backgroundColor: 'var(--p-accent)' }}
                  />
                  <span
                    className="w-1 h-3.5 rounded-full playing-bar"
                    style={{ backgroundColor: 'var(--p-accent)' }}
                  />
                </div>
              ) : (
                <span className="w-5 text-center text-xs p-muted tabular-nums shrink-0">
                  {idx + 1}
                </span>
              )}

              <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border p-border">
                <CoverArt track={t} className="w-full h-full" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-xs font-semibold truncate">{t.title}</span>
                  {t.isVip && (
                    <span className="px-1 py-0.5 rounded text-xs border border-amber-400/40 text-amber-300 shrink-0 leading-none">
                      VIP
                    </span>
                  )}
                </div>
                <div className="text-xs p-muted truncate mt-0.5">{t.artist}</div>
              </div>

              <div className="hidden md:block w-36 text-xs p-muted truncate">{t.album}</div>

              <span className="text-xs p-muted tabular-nums w-11 text-right shrink-0">
                {formatTime(t.duration)}
              </span>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(t);
                  }}
                  title="收藏到我喜欢"
                  className={`jelly-btn p-1.5 rounded-lg p-hover cursor-pointer ${
                    isFav ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${popFavId === t.id ? 'heart-pop ' : ''}${
                      isFav ? 'text-rose-500 fill-rose-500' : 'p-muted'
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAppendToQueue(t);
                  }}
                  title="加入播放队列"
                  className="jelly-btn opacity-0 group-hover:opacity-100 p-1.5 rounded-lg p-hover cursor-pointer p-muted"
                >
                  <ListPlus className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenAddPlaylist(t);
                  }}
                  title="添加到本地歌单"
                  className="jelly-btn opacity-0 group-hover:opacity-100 p-1.5 rounded-lg p-hover cursor-pointer p-muted"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  if (view === 'netease_playlist' && activePlaylist) {
    return (
      <section className="stage-backdrop flex-1 flex flex-col min-w-0 min-h-0 relative">
        <div className="px-4 py-3 border-b p-border flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackFromPlaylist}
              className="jelly-btn p-1.5 rounded-lg border p-border p-surface p-hover cursor-pointer"
              title="返回"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            {activePlaylist.coverUrl && (
              <img
                src={activePlaylist.coverUrl}
                alt=""
                className="w-11 h-11 rounded-xl object-cover border p-border shrink-0"
              />
            )}
            <div className="min-w-0">
              <h1 className="text-sm font-bold truncate p-title-font">{activePlaylist.name}</h1>
              <div className="text-xs p-muted">
                {playlistTracks.length} 首歌曲
                {activePlaylist.creatorName ? ` · ${activePlaylist.creatorName}` : ''}
              </div>
            </div>
          </div>

          {playlistTracks.length > 0 && (
            <button
              type="button"
              onClick={() => onPlayTrack(playlistTracks[0], playlistTracks)}
              className="jelly-btn px-3 py-1.5 rounded-xl p-accent-bg text-xs font-medium flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>播放全部</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto nice-scroll p-3 sm:p-4">
          {playlistLoading ? (
            <div className="h-52 flex items-center justify-center gap-2 text-xs p-muted">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>正在加载歌单曲目...</span>
            </div>
          ) : (
            renderTrackRows(playlistTracks)
          )}
        </div>
      </section>
    );
  }

  const tabIndex = subTab === 'search' ? 0 : subTab === 'hot' ? 1 : 2;

  return (
    <section className="stage-backdrop flex-1 flex flex-col min-w-0 min-h-0 relative">
      {/* Discover Top Toolbar */}
      <div className="px-4 py-3 border-b p-border flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-3.5 h-3.5 p-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleSearch();
            }}
            placeholder="搜索网易云歌曲、歌手、专辑..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl border p-border p-surface text-xs outline-none"
          />
        </div>

        {/* Sliding Liquid 3-Tab Capsule */}
        <div className="relative grid grid-cols-3 p-1 rounded-xl p-content border p-border text-xs w-56 shrink-0">
          <div
            style={{ transform: `translateX(${tabIndex * 100}%)` }}
            className="liquid-pill-indicator absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-lg pointer-events-none"
          />
          {(
            [
              ['search', '搜歌'],
              ['hot', '热门歌单'],
              ['daily', '每日推荐'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setSubTab(id);
              }}
              className={`relative z-10 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                subTab === id ? 'text-slate-950 font-semibold' : 'p-muted hover:text-[var(--p-fg)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto nice-scroll p-3 sm:p-4">
        {loading ? (
          <div className="h-52 flex items-center justify-center gap-2 text-xs p-muted">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>正在加载网易云数据...</span>
          </div>
        ) : errorMsg ? (
          <div className="h-52 flex items-center justify-center text-xs p-muted text-center px-4">
            {errorMsg}
          </div>
        ) : subTab === 'search' ? (
          renderTrackRows(searchTracks)
        ) : subTab === 'hot' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {hotPlaylists.map((pl, idx) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => onOpenPlaylist(pl, true)}
                style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
                className="row-enter jelly-row liquid-surface text-left rounded-xl border p-border p-surface p-2.5 p-hover cursor-pointer space-y-2"
              >
                <div className="w-full aspect-square rounded-lg overflow-hidden border p-border relative">
                  {pl.coverUrl && (
                    <img
                      src={pl.coverUrl}
                      alt={pl.name}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/60 backdrop-blur-md text-xs text-white">
                    {formatPlayCount(pl.playCount)}
                  </span>
                </div>
                <div className="text-xs font-medium line-clamp-2 leading-snug">{pl.name}</div>
              </button>
            ))}
          </div>
        ) : !account ? (
          <div className="h-60 flex flex-col items-center justify-center gap-3 text-xs">
            <div className="p-muted">扫码登录网易云账号后即可查看专属每日推荐</div>
            <button
              type="button"
              onClick={onOpenAuth}
              className="jelly-btn px-4 py-2 rounded-xl p-accent-bg font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              <span>扫码登录网易云</span>
            </button>
          </div>
        ) : (
          renderTrackRows(dailyTracks)
        )}
      </div>
    </section>
  );
};
