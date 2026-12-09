import React from 'react';
import { CheckCircle2, Clock, X } from 'lucide-react';
import { SOURCE_ADAPTERS } from '../core/sources/onlineRegistry';
import type { Playlist, Track } from '../types/music';

interface PlaylistModalProps {
  track: Track | null;
  playlists: Playlist[];
  onAdd: (playlistId: string, trackId: string) => void;
  onClose: () => void;
}

export const PlaylistModal: React.FC<PlaylistModalProps> = ({
  track,
  playlists,
  onAdd,
  onClose,
}) => {
  if (!track) return null;
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xs rounded-2xl border p-border p-surface p-4 space-y-3 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b p-border pb-2">
          <span className="font-semibold text-sm">添加到歌单</span>
          <button type="button" onClick={onClose} className="p-muted p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="text-xs p-muted truncate">
          {track.title} — {track.artist}
        </div>
        <div className="space-y-1.5 max-h-56 overflow-y-auto nice-scroll">
          {playlists.length === 0 ? (
            <div className="text-xs p-muted py-4 text-center">暂无自建歌单，请先在左侧新建</div>
          ) : (
            playlists.map((pl) => {
              const exists = pl.trackIds.includes(track.id);
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => onAdd(pl.id, track.id)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg border p-border p-hover text-xs cursor-pointer"
                >
                  <span className="truncate">{pl.name}</span>
                  <span className="p-accent-text shrink-0">{exists ? '已添加' : '+ 添加'}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  if (!open) return null;
  const rows: Array<[string, string]> = [
    ['播放 / 暂停（应用内）', 'Space'],
    ['快退 / 快进 5 秒', '← / →'],
    ['音量增减 5%', '↑ / ↓'],
    ['展开 / 收起全屏播放页', 'F'],
    ['系统真全屏切换', 'F11'],
    ['退出全屏播放页', 'Esc'],
    ['切换迷你悬浮窗', 'M'],
    ['切换歌词 / 均衡器面板', 'L / E'],
    ['全局播放 / 暂停', 'Ctrl + Alt + Space'],
    ['全局上一首 / 下一首', 'Ctrl + Alt + ← / →'],
    ['全局切换迷你悬浮窗', 'Ctrl + Alt + M'],
  ];

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border p-border p-surface p-4 space-y-3 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b p-border pb-2">
          <span className="font-semibold text-sm">键盘与全局快捷键</span>
          <button type="button" onClick={onClose} className="p-muted p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-2 text-xs">
          {rows.map(([label, key]) => (
            <div key={label} className="flex items-center justify-between gap-3">
              <span className="p-muted">{label}</span>
              <kbd className="px-2 py-0.5 rounded border p-border p-content font-mono">{key}</kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface SourcesModalProps {
  open: boolean;
  onClose: () => void;
}

export const SourcesModal: React.FC<SourcesModalProps> = ({ open, onClose }) => {
  if (!open) return null;
  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border p-border p-surface p-4 space-y-3 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b p-border pb-2">
          <span className="font-semibold text-sm">音源适配器架构（可扩展在线音源）</span>
          <button type="button" onClick={onClose} className="p-muted p-1 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-xs p-muted leading-relaxed">
          播放器核心与音源层已通过 <code className="p-accent-text">MusicSourceAdapter</code> 解耦，后续接入网易云或 QQ 音乐仅需实现对应适配器即可直接复用当前 EQ、频谱、歌词与迷你浮窗。
        </p>
        <div className="space-y-2">
          {SOURCE_ADAPTERS.map((adapter) => (
            <div key={adapter.id} className="rounded-xl border p-border p-content p-3 space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold">{adapter.name}</span>
                {adapter.status === 'active' ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    已启用
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 p-accent-text">
                    <Clock className="w-3.5 h-3.5" />
                    槽位已预留
                  </span>
                )}
              </div>
              <p className="p-muted leading-relaxed">{adapter.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
