import React from 'react';
import {
  Heart,
  Maximize2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatTime } from '../core/lrc';
import type { PlayMode, Track } from '../types/music';
import { CoverArt } from './CoverArt';
import { GlassSlider } from './GlassSlider';

interface PlayerBarProps {
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  volume: number;
  muted: boolean;
  playMode: PlayMode;
  popFavId: string | null;
  barCoverRef: React.RefObject<HTMLDivElement>;
  miniSpectrumCanvasRef: React.RefObject<HTMLCanvasElement>;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
  onToggleFavorite: (trackId: string) => void;
  onCyclePlayMode: () => void;
  onQuickEq: () => void;
  onOpenFullPlayer: () => void;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  track,
  isPlaying,
  currentTime,
  volume,
  muted,
  playMode,
  popFavId,
  barCoverRef,
  miniSpectrumCanvasRef,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleFavorite,
  onCyclePlayMode,
  onQuickEq,
  onOpenFullPlayer,
}) => {
  const duration = track?.duration || 0;

  const modeLabel =
    playMode === 'loop' ? '顺序循环' : playMode === 'shuffle' ? '随机播放' : '单曲循环';

  return (
    <footer className="liquid-surface p-surface border-t p-border px-4 py-2.5 flex items-center justify-between gap-4 shrink-0 relative z-20">
      {/* Left: Clickable Cover (opens Fullscreen) + Track info + Heart */}
      <div className="flex items-center gap-3 w-64 min-w-0">
        <div
          ref={barCoverRef}
          onClick={onOpenFullPlayer}
          title="展开全屏播放 (F)"
          className="jelly-btn group relative w-12 h-12 rounded-lg overflow-hidden shrink-0 border p-border shadow-sm cursor-pointer"
        >
          <CoverArt track={track} className="w-full h-full" />
          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Maximize2 className="w-4 h-4 text-white" />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold truncate p-title-font">
            {track?.title ?? '未选择歌曲'}
          </div>
          <div className="text-xs p-muted truncate">{track?.artist ?? '--'}</div>
        </div>
        {track && (
          <button
            type="button"
            onClick={() => onToggleFavorite(track.id)}
            title="收藏"
            className="jelly-btn p-1.5 rounded-lg p-hover cursor-pointer shrink-0"
          >
            <Heart
              className={`w-4 h-4 ${popFavId === track.id ? 'heart-pop ' : ''}${
                track.favorite ? 'text-rose-500 fill-rose-500' : 'p-muted'
              }`}
            />
          </button>
        )}
      </div>

      {/* Center: Minimal Transport + Progress */}
      <div className="flex-1 max-w-xl flex flex-col items-center gap-1">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCyclePlayMode}
            title={modeLabel}
            className="jelly-btn p-1.5 rounded-full p-hover p-muted cursor-pointer"
          >
            {playMode === 'loop' && <Repeat className="w-3.5 h-3.5" />}
            {playMode === 'shuffle' && <Shuffle className="w-3.5 h-3.5" />}
            {playMode === 'single' && <Repeat1 className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onPrev}
            title="上一首"
            className="jelly-btn p-1.5 rounded-full p-hover cursor-pointer"
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </button>

          <button
            key={isPlaying ? 'play' : 'pause'}
            type="button"
            onClick={onTogglePlay}
            title="播放 / 暂停 (Space)"
            className={`jelly-play jelly-play-bounce w-9 h-9 rounded-full p-accent-bg flex items-center justify-center cursor-pointer ${
              isPlaying ? 'play-btn-pulsing' : ''
            }`}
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
            title="下一首"
            className="jelly-btn p-1.5 rounded-full p-hover cursor-pointer"
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </button>
        </div>

        <div className="w-full flex items-center gap-2.5 text-xs p-muted tabular-nums">
          <span className="w-10 text-right">{formatTime(currentTime)}</span>
          <GlassSlider
            value={currentTime}
            min={0}
            max={duration || 1}
            step={0.1}
            size="md"
            onChange={onSeek}
            formatTooltip={formatTime}
            ariaLabel="播放进度"
            className="flex-1"
          />
          <span className="w-10">{formatTime(duration)}</span>
        </div>
      </div>

      {/* Right: Live Mini Spectrum (clickable -> EQ) + Volume */}
      <div className="flex items-center justify-end gap-2.5 w-52 shrink-0">
        <canvas
          ref={miniSpectrumCanvasRef}
          width={58}
          height={22}
          onClick={onQuickEq}
          title="实时频谱与均衡器 (E)"
          className="jelly-btn shrink-0 rounded border p-border p-content cursor-pointer"
        />
        <button
          type="button"
          onClick={onToggleMute}
          title="静音"
          className="jelly-btn p-1.5 rounded-md p-hover cursor-pointer"
        >
          {muted || volume === 0 ? (
            <VolumeX className="w-4 h-4 p-muted" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </button>
        <GlassSlider
          value={muted ? 0 : volume}
          min={0}
          max={1}
          step={0.01}
          size="md"
          onChange={onVolumeChange}
          formatTooltip={(v) => `${Math.round(v * 100)}%`}
          ariaLabel="音量"
          className="w-24"
        />
      </div>
    </footer>
  );
};
