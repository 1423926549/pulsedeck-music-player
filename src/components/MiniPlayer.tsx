import React from 'react';
import {
  Heart,
  Maximize2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatTime } from '../core/lrc';
import type { Track } from '../types/music';
import { CoverArt } from './CoverArt';
import { GlassSlider } from './GlassSlider';

interface MiniPlayerProps {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  activeLyricText: string;
  muted: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onToggleMute: () => void;
  onToggleFavorite: (trackId: string) => void;
  onRestoreFull: () => void;
}

export const MiniPlayer: React.FC<MiniPlayerProps> = ({
  track,
  isPlaying,
  currentTime,
  activeLyricText,
  muted,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleMute,
  onToggleFavorite,
  onRestoreFull,
}) => {
  const duration = track?.duration || 0;

  return (
    <div className="drag-region liquid-surface w-full h-full p-3 flex flex-col justify-between p-surface relative z-20">
      {/* Top Row: Cover + Info + Restore */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 border p-border shadow-md">
          <CoverArt track={track} className="w-full h-full" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-bold truncate p-title-font">{track?.title ?? '未播放'}</div>
          <div className="text-xs p-muted truncate">{track?.artist ?? '--'}</div>
          <div className="text-xs p-accent-text truncate mt-0.5 font-medium">
            {activeLyricText || `♪ ${track?.title ?? '准备就绪'}`}
          </div>
        </div>
        <div className="no-drag flex items-center gap-1 shrink-0">
          {track && (
            <button
              type="button"
              onClick={() => onToggleFavorite(track.id)}
              title="收藏"
              className="jelly-btn p-1.5 rounded-lg p-hover cursor-pointer"
            >
              <Heart
                className={`w-4 h-4 ${
                  track.favorite ? 'text-rose-500 fill-rose-500' : 'p-muted'
                }`}
              />
            </button>
          )}
          <button
            type="button"
            onClick={onRestoreFull}
            title="还原主窗口 (M)"
            className="jelly-btn p-1.5 rounded-lg border p-border p-hover cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Row: Seek + Transport */}
      <div className="no-drag space-y-1.5">
        <div className="flex items-center gap-2 text-xs p-muted tabular-nums">
          <span className="w-9">{formatTime(currentTime)}</span>
          <GlassSlider
            value={currentTime}
            min={0}
            max={duration || 1}
            step={0.1}
            size="sm"
            onChange={onSeek}
            formatTooltip={formatTime}
            ariaLabel="迷你播放进度"
            className="flex-1"
          />
          <span className="w-9 text-right">{formatTime(duration)}</span>
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onToggleMute}
            className="jelly-btn p-1 rounded-md p-hover cursor-pointer"
            title="静音"
          >
            {muted ? <VolumeX className="w-4 h-4 p-muted" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrev}
              className="jelly-btn w-8 h-8 rounded-full border p-border p-hover flex items-center justify-center cursor-pointer"
              title="上一首"
            >
              <SkipBack className="w-3.5 h-3.5 fill-current" />
            </button>
            <button
              key={isPlaying ? 'play' : 'pause'}
              type="button"
              onClick={onTogglePlay}
              className={`jelly-play jelly-play-bounce w-9 h-9 rounded-full p-accent-bg flex items-center justify-center cursor-pointer ${
                isPlaying ? 'play-btn-pulsing' : ''
              }`}
              title="播放 / 暂停"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              className="jelly-btn w-8 h-8 rounded-full border p-border p-hover flex items-center justify-center cursor-pointer"
              title="下一首"
            >
              <SkipForward className="w-3.5 h-3.5 fill-current" />
            </button>
          </div>

          <span className="text-xs p-muted">迷你浮窗</span>
        </div>
      </div>
    </div>
  );
};
