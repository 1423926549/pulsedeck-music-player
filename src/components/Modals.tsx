import React from 'react';
import { X } from 'lucide-react';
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
        className="droplet-pop liquid-surface w-full max-w-xs rounded-2xl border p-border p-surface p-4 space-y-3"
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
