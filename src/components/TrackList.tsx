import React from 'react';
import { ArrowLeft, Heart, Plus, Search, Trash2, Upload } from 'lucide-react';
import { formatTime } from '../core/lrc';
import type { LibraryView, Playlist, SortKey, Track } from '../types/music';
import { CoverArt } from './CoverArt';

interface TrackListProps {
  view: LibraryView;
  allTracks: Track[];
  visibleTracks: Track[];
  playlists: Playlist[];
  activePlaylistId: string | null;
  filterArtist: string | null;
  filterAlbum: string | null;
  search: string;
  sort: SortKey;
  currentTrackId: string | null;
  isPlaying: boolean;
  isDraggingOver: boolean;
  popFavId: string | null;
  onSearchChange: (val: string) => void;
  onSortChange: (val: SortKey) => void;
  onBackFilter: () => void;
  onSelectArtist: (artist: string) => void;
  onSelectAlbum: (album: string) => void;
  onPlayTrack: (trackId: string, queueIds: string[]) => void;
  onToggleFavorite: (trackId: string) => void;
  onOpenAddPlaylist: (trackId: string) => void;
  onRemoveTrack: (trackId: string) => void;
}

export const TrackList: React.FC<TrackListProps> = ({
  view,
  allTracks,
  visibleTracks,
  playlists,
  activePlaylistId,
  filterArtist,
  filterAlbum,
  search,
  sort,
  currentTrackId,
  isPlaying,
  isDraggingOver,
  popFavId,
  onSearchChange,
  onSortChange,
  onBackFilter,
  onSelectArtist,
  onSelectAlbum,
  onPlayTrack,
  onToggleFavorite,
  onOpenAddPlaylist,
  onRemoveTrack,
}) => {
  const getHeaderTitle = () => {
    if (filterArtist) return filterArtist;
    if (filterAlbum) return filterAlbum;
    if (view === 'favorites') return '我喜欢的音乐';
    if (view === 'artists') return '歌手';
    if (view === 'albums') return '专辑';
    if (view === 'playlist') {
      return playlists.find((p) => p.id === activePlaylistId)?.name ?? '歌单';
    }
    return '全部歌曲';
  };

  const renderArtistsGrid = () => {
    const map = new Map<string, Track[]>();
    for (const t of allTracks) {
      const list = map.get(t.artist) ?? [];
      list.push(t);
      map.set(t.artist, list);
    }
    const entries = Array.from(map.entries());
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {entries.map(([artist, items], idx) => (
          <button
            key={artist}
            type="button"
            onClick={() => onSelectArtist(artist)}
            style={{ animationDelay: `${Math.min(idx * 30, 240)}ms` }}
            className="row-enter jelly-row liquid-surface text-left rounded-xl border p-border p-surface p-3 p-hover cursor-pointer flex items-center gap-3"
          >
            <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 border p-border">
              <CoverArt track={items[0]} className="w-full h-full" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">{artist}</div>
              <div className="text-xs p-muted mt-0.5">{items.length} 首歌曲</div>
            </div>
          </button>
        ))}
      </div>
    );
  };

  const renderAlbumsGrid = () => {
    const map = new Map<string, Track[]>();
    for (const t of allTracks) {
      const list = map.get(t.album) ?? [];
      list.push(t);
      map.set(t.album, list);
    }
    const entries = Array.from(map.entries());
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {entries.map(([album, items], idx) => (
          <button
            key={album}
            type="button"
            onClick={() => onSelectAlbum(album)}
            style={{ animationDelay: `${Math.min(idx * 30, 240)}ms` }}
            className="row-enter jelly-row liquid-surface text-left rounded-xl border p-border p-surface p-3 p-hover cursor-pointer space-y-2"
          >
            <div className="w-full aspect-square rounded-lg overflow-hidden border p-border">
              <CoverArt track={items[0]} className="w-full h-full" />
            </div>
            <div>
              <div className="text-xs font-semibold truncate">{album}</div>
              <div className="text-xs p-muted truncate">
                {items[0].artist} · {items.length} 首
              </div>
            </div>
          </button>
        ))}
      </div>
    );
  };

  const isArtistGrid = view === 'artists' && !filterArtist;
  const isAlbumGrid = view === 'albums' && !filterAlbum;

  return (
    <section className="stage-backdrop flex-1 flex flex-col min-w-0 min-h-0 relative">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b p-border flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {(filterArtist || filterAlbum) && (
            <button
              type="button"
              onClick={onBackFilter}
              className="px-2 py-1 rounded-md border p-border p-hover text-xs cursor-pointer flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              返回
            </button>
          )}
          <h1 className="text-base font-bold p-title-font truncate">{getHeaderTitle()}</h1>
          {!isArtistGrid && !isAlbumGrid && (
            <span className="text-xs p-muted shrink-0">{visibleTracks.length} 首</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 p-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="搜索歌名 / 歌手 / 专辑..."
              className="pl-8 pr-3 py-1.5 rounded-lg border p-border p-surface text-xs w-48 sm:w-56 outline-none"
            />
          </div>

          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value as SortKey)}
            className="px-2.5 py-1.5 rounded-lg border p-border p-surface text-xs outline-none cursor-pointer"
          >
            <option value="default">默认排序</option>
            <option value="title">按歌名 A-Z</option>
            <option value="artist">按歌手</option>
            <option value="duration">按时长</option>
          </select>
        </div>
      </div>

      {/* Main Scroll Area */}
      <div className="flex-1 overflow-y-auto nice-scroll p-3 sm:p-4">
        {isArtistGrid ? (
          renderArtistsGrid()
        ) : isAlbumGrid ? (
          renderAlbumsGrid()
        ) : visibleTracks.length === 0 ? (
          <div className="h-56 flex flex-col items-center justify-center text-xs p-muted gap-2">
            <span>没有匹配的歌曲，可拖入本地音频文件或文件夹</span>
          </div>
        ) : (
          <div className="space-y-1">
            {visibleTracks.map((t, idx) => {
              const isCur = t.id === currentTrackId;
              const queueIds = visibleTracks.map((x) => x.id);
              return (
                <div
                  key={t.id}
                  onClick={() => onPlayTrack(t.id, queueIds)}
                  style={{ animationDelay: `${Math.min(idx * 22, 180)}ms` }}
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
                    <div className="text-xs font-semibold truncate">{t.title}</div>
                    <div className="text-xs p-muted truncate mt-0.5">{t.artist}</div>
                  </div>

                  <div className="hidden md:block w-36 text-xs p-muted truncate">{t.album}</div>

                  <span className="hidden sm:inline-block px-1.5 py-0.5 rounded border p-border text-xs p-muted shrink-0">
                    {t.format}
                  </span>

                  <span className="text-xs p-muted tabular-nums w-11 text-right shrink-0">
                    {formatTime(t.duration)}
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(t.id);
                      }}
                      title="收藏"
                      className={`jelly-btn p-1.5 rounded-lg p-hover cursor-pointer ${
                        t.favorite ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <Heart
                        className={`w-4 h-4 ${popFavId === t.id ? 'heart-pop ' : ''}${
                          t.favorite ? 'text-rose-500 fill-rose-500' : 'p-muted'
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenAddPlaylist(t.id);
                      }}
                      title="加入歌单"
                      className="jelly-btn opacity-0 group-hover:opacity-100 p-1.5 rounded-lg p-hover cursor-pointer p-muted"
                    >
                      <Plus className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemoveTrack(t.id);
                      }}
                      title="从曲库移除"
                      className="jelly-btn opacity-0 group-hover:opacity-100 p-1.5 rounded-lg p-hover hover:text-rose-400 cursor-pointer p-muted"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Drag & Drop Overlay */}
      {isDraggingOver && (
        <div className="absolute inset-3 z-40 rounded-2xl border-2 border-dashed border-[var(--p-accent)] p-surface flex flex-col items-center justify-center gap-2 pointer-events-none">
          <Upload className="w-8 h-8 p-accent-text animate-bounce" />
          <div className="text-sm font-semibold">松开即可导入本地音频或 LRC 歌词</div>
          <div className="text-xs p-muted">支持 MP3 / FLAC / WAV / OGG / M4A / LRC 或整个文件夹</div>
        </div>
      )}
    </section>
  );
};
