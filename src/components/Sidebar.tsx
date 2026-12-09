import React, { useState } from 'react';
import {
  Cloud,
  Disc,
  FolderSync,
  Heart,
  ListMusic,
  LogOut,
  Music,
  Plus,
  Settings2,
  Trash2,
  User,
} from 'lucide-react';
import type {
  LibraryView,
  NeteaseAccount,
  NeteasePlaylistSummary,
  Playlist,
} from '../types/music';

interface SidebarProps {
  view: LibraryView;
  activePlaylistId: string | null;
  totalCount: number;
  favoriteCount: number;
  playlists: Playlist[];
  folders: string[];
  isScanning: boolean;
  neteaseAccount: NeteaseAccount | null;
  neteasePlaylists: NeteasePlaylistSummary[];
  activeNeteasePlaylistId: number | null;
  onSelectView: (view: LibraryView, playlistId?: string) => void;
  onSelectNeteasePlaylist: (pl: NeteasePlaylistSummary) => void;
  onCreatePlaylist: (name: string) => void;
  onDeletePlaylist: (id: string) => void;
  onRescanFolders: () => void;
  onOpenNeteaseAuth: (tab?: 'qr' | 'settings') => void;
  onLogoutNetease: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  view,
  activePlaylistId,
  totalCount,
  favoriteCount,
  playlists,
  folders,
  isScanning,
  neteaseAccount,
  neteasePlaylists,
  activeNeteasePlaylistId,
  onSelectView,
  onSelectNeteasePlaylist,
  onCreatePlaylist,
  onDeletePlaylist,
  onRescanFolders,
  onOpenNeteaseAuth,
  onLogoutNetease,
}) => {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');

  const handleSave = () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreatePlaylist(trimmed);
    setNewName('');
    setCreating(false);
  };

  return (
    <aside className="p-sidebar border-r p-border w-52 shrink-0 flex flex-col justify-between p-3 gap-3 overflow-y-auto nice-scroll">
      <div className="space-y-5">
        {/* Local Library */}
        <div>
          <div className="px-2 mb-1.5 text-xs font-semibold p-muted uppercase tracking-wider">
            音乐库
          </div>
          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => onSelectView('all')}
              className={`jelly-row w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                view === 'all' ? 'p-active' : 'p-hover'
              }`}
            >
              <span className="flex items-center gap-2">
                <Music className="w-4 h-4" />
                全部歌曲
              </span>
              <span className="text-xs p-muted tabular-nums">{totalCount}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('favorites')}
              className={`jelly-row w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                view === 'favorites' ? 'p-active' : 'p-hover'
              }`}
            >
              <span className="flex items-center gap-2">
                <Heart className="w-4 h-4" />
                我喜欢
              </span>
              <span className="text-xs p-muted tabular-nums">{favoriteCount}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('artists')}
              className={`jelly-row w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                view === 'artists' ? 'p-active' : 'p-hover'
              }`}
            >
              <span className="flex items-center gap-2">
                <User className="w-4 h-4" />
                歌手
              </span>
            </button>

            <button
              type="button"
              onClick={() => onSelectView('albums')}
              className={`jelly-row w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                view === 'albums' ? 'p-active' : 'p-hover'
              }`}
            >
              <span className="flex items-center gap-2">
                <Disc className="w-4 h-4" />
                专辑
              </span>
            </button>
          </nav>
        </div>

        {/* NetEase Cloud Music */}
        <div>
          <div className="px-2 mb-1.5 text-xs font-semibold p-muted uppercase tracking-wider">
            网易云
          </div>
          <nav className="space-y-1">
            <button
              type="button"
              onClick={() => onSelectView('netease_discover')}
              className={`jelly-row w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                view === 'netease_discover' ? 'p-active' : 'p-hover'
              }`}
            >
              <Cloud className="w-4 h-4" />
              <span>发现与搜歌</span>
            </button>

            {neteaseAccount && neteasePlaylists.length > 0 && (
              <div className="space-y-0.5 max-h-36 overflow-y-auto nice-scroll pt-0.5">
                {neteasePlaylists.slice(0, 12).map((pl) => {
                  const isAct =
                    view === 'netease_playlist' && activeNeteasePlaylistId === pl.id;
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => onSelectNeteasePlaylist(pl)}
                      title={pl.name}
                      className={`jelly-row w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                        isAct ? 'p-active font-medium' : 'p-muted p-hover'
                      }`}
                    >
                      <ListMusic className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{pl.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </nav>
        </div>

        {/* Local Playlists */}
        <div>
          <div className="px-2 mb-1.5 flex items-center justify-between">
            <span className="text-xs font-semibold p-muted uppercase tracking-wider">歌单</span>
            <button
              type="button"
              onClick={() => setCreating(true)}
              title="新建歌单"
              className="jelly-btn p-1 rounded-md p-muted hover:text-[var(--p-accent)] p-hover cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {creating && (
            <div className="droplet-pop liquid-surface mb-2 p-2 rounded-lg border p-border p-surface space-y-1.5">
              <input
                type="text"
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSave();
                  if (e.key === 'Escape') setCreating(false);
                }}
                placeholder="歌单名称..."
                className="w-full px-2 py-1 rounded border p-border bg-transparent text-xs outline-none"
              />
              <div className="flex justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setCreating(false);
                    setNewName('');
                  }}
                  className="px-2 py-1 rounded text-xs p-muted p-hover cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-2 py-1 rounded text-xs p-accent-bg cursor-pointer"
                >
                  创建
                </button>
              </div>
            </div>
          )}

          <div className="space-y-1">
            {playlists.map((pl) => {
              const active = view === 'playlist' && activePlaylistId === pl.id;
              return (
                <div
                  key={pl.id}
                  onClick={() => onSelectView('playlist', pl.id)}
                  className={`jelly-row group w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
                    active ? 'p-active' : 'p-hover'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <ListMusic className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{pl.name}</span>
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-xs p-muted tabular-nums">{pl.trackIds.length}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeletePlaylist(pl.id);
                      }}
                      title="删除歌单"
                      className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:text-rose-400 cursor-pointer transition"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Compact Controls: Folders + NetEase Account */}
      <div className="space-y-2 pt-2 border-t p-border">
        {folders.length > 0 && (
          <div className="px-2 flex items-center justify-between text-xs p-muted">
            <span className="truncate">本地目录 ({folders.length})</span>
            <button
              type="button"
              onClick={onRescanFolders}
              disabled={isScanning}
              title="刷新本地目录"
              className="jelly-btn p-1 rounded-md p-hover p-accent-text disabled:opacity-40 cursor-pointer"
            >
              <FolderSync className={`w-3.5 h-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            </button>
          </div>
        )}

        {neteaseAccount ? (
          <div className="px-2 py-1.5 rounded-xl border p-border p-surface flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={neteaseAccount.avatarUrl}
                alt=""
                className="w-6 h-6 rounded-full object-cover shrink-0 border p-border"
              />
              <span className="truncate font-medium">{neteaseAccount.nickname}</span>
            </div>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenNeteaseAuth('settings')}
                title="网易云接口设置"
                className="jelly-btn p-1 rounded-md p-muted hover:text-[var(--p-fg)] p-hover cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onLogoutNetease}
                title="退出网易云登录"
                className="jelly-btn p-1 rounded-md p-muted hover:text-rose-400 p-hover cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onOpenNeteaseAuth('qr')}
            className="jelly-btn w-full px-2.5 py-2 rounded-xl border p-border p-surface p-hover text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Cloud className="w-3.5 h-3.5 p-accent-text" />
            <span>登录网易云</span>
          </button>
        )}
      </div>
    </aside>
  );
};
