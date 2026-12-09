import React, { useEffect, useRef } from 'react';
import {
  ChevronDown,
  FileText,
  Heart,
  Maximize,
  Minimize,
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
import { EQ_PRESETS } from '../core/audioEngine';
import { formatTime } from '../core/lrc';
import type {
  EqPresetId,
  LrcLine,
  PlayMode,
  Track,
  VizMode,
} from '../types/music';
import { CoverArt } from './CoverArt';
import { GlassSlider } from './GlassSlider';

export type FullViewMode = 'lyrics' | 'visualizer' | 'cinema';

interface FullscreenPlayerProps {
  isOpen: boolean;
  track: Track | null;
  isPlaying: boolean;
  currentTime: number;
  volume: number;
  muted: boolean;
  playMode: PlayMode;
  popFavId: string | null;
  lrcLines: LrcLine[];
  activeLyricIndex: number;
  vizMode: VizMode;
  eqPreset: EqPresetId;
  isOsFullScreen: boolean;
  fullViewMode: FullViewMode;
  fullHaloRef: React.RefObject<HTMLDivElement>;
  fullSpectrumCanvasRef: React.RefObject<HTMLCanvasElement>;
  onClose: () => void;
  onFullViewModeChange: (mode: FullViewMode) => void;
  onToggleOsFullScreen: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (v: number) => void;
  onToggleMute: () => void;
  onToggleFavorite: (trackId: string) => void;
  onCyclePlayMode: () => void;
  onVizModeChange: (mode: VizMode) => void;
  onEqPresetSelect: (preset: Exclude<EqPresetId, 'custom'>) => void;
  onImportLrcForCurrent: () => void;
}

export const FullscreenPlayer: React.FC<FullscreenPlayerProps> = ({
  isOpen,
  track,
  isPlaying,
  currentTime,
  volume,
  muted,
  playMode,
  popFavId,
  lrcLines,
  activeLyricIndex,
  vizMode,
  eqPreset,
  isOsFullScreen,
  fullViewMode,
  fullHaloRef,
  fullSpectrumCanvasRef,
  onClose,
  onFullViewModeChange,
  onToggleOsFullScreen,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onToggleMute,
  onToggleFavorite,
  onCyclePlayMode,
  onVizModeChange,
  onEqPresetSelect,
  onImportLrcForCurrent,
}) => {
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const activeLyricRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (
      isOpen &&
      (fullViewMode === 'lyrics' || fullViewMode === 'cinema') &&
      activeLyricIndex >= 0 &&
      activeLyricRef.current
    ) {
      activeLyricRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [isOpen, activeLyricIndex, fullViewMode, track?.id]);

  const handleTiltMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = tiltRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transition = 'transform 0.08s ease-out';
    el.style.transform = `perspective(900px) rotateX(${(-y * 16).toFixed(1)}deg) rotateY(${(x * 16).toFixed(1)}deg) scale(1.03)`;
  };

  const handleTiltLeave = () => {
    if (tiltRef.current) {
      tiltRef.current.style.transition = '';
      tiltRef.current.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)';
    }
  };

  const duration = track?.duration || 0;
  const modeLabel =
    playMode === 'loop' ? '顺序循环' : playMode === 'shuffle' ? '随机播放' : '单曲循环';
  const viewIndex = fullViewMode === 'lyrics' ? 0 : fullViewMode === 'visualizer' ? 1 : 2;

  return (
    <div
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-40 flex flex-col overflow-hidden fullscreen-sheet ${
        isOpen ? 'is-open' : 'is-closed'
      } app-shell`}
    >
      {/* Blurred Cover Backdrop + Theme Ambient Layer */}
      {track?.coverUrl && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
          <img
            src={track.coverUrl}
            alt=""
            className="w-full h-full object-cover scale-125 blur-[96px] opacity-30"
          />
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div
          className="aurora-orb-a liquid-blob absolute -top-24 -left-16 w-[520px] h-[520px] blur-3xl opacity-45"
          style={{ background: 'radial-gradient(circle, #6366f1, transparent 70%)' }}
        />
        <div
          className="aurora-orb-b liquid-blob absolute -bottom-28 right-8 w-[540px] h-[540px] blur-3xl opacity-40"
          style={{ background: 'radial-gradient(circle, #06b6d4, transparent 70%)' }}
        />
        <div
          className="liquid-blob absolute top-1/3 left-1/2 -translate-x-1/2 w-96 h-96 blur-3xl opacity-25"
          style={{ background: 'radial-gradient(circle, #ec4899, transparent 70%)' }}
        />
      </div>

      {/* Scrim for crisp contrast */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-black/35" />

      {/* Top Bar: never wrap buttons in drag-region; place dedicated drag spacers only in gaps */}
      <header className="no-drag px-5 py-3.5 flex items-center justify-between gap-3 shrink-0 relative z-20">
        <div className="no-drag flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            title="收起全屏播放页 (Esc / F)"
            className="no-drag jelly-btn liquid-surface px-3 py-1.5 rounded-xl border p-border p-surface p-hover text-xs font-medium flex items-center gap-1.5 cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
            <span>收起</span>
          </button>
        </div>

        <div className={isOpen && !isOsFullScreen ? 'flex-1 h-8 drag-region' : 'flex-1 h-8 no-drag'} />

        {/* Center Sliding Liquid Pill Switcher */}
        <div className="no-drag liquid-surface relative grid grid-cols-3 p-1 rounded-2xl border p-border p-surface text-xs shrink-0 w-52">
          <div
            style={{ transform: `translateX(${viewIndex * 100}%)` }}
            className="liquid-pill-indicator absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-xl pointer-events-none"
          />
          {(
            [
              ['lyrics', '歌词'],
              ['visualizer', '频谱'],
              ['cinema', '纯净'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => onFullViewModeChange(mode)}
              className={`relative z-10 py-1.5 rounded-xl font-medium transition-colors cursor-pointer ${
                fullViewMode === mode ? 'text-slate-950 font-semibold' : 'p-muted hover:text-[var(--p-fg)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className={isOpen && !isOsFullScreen ? 'flex-1 h-8 drag-region' : 'flex-1 h-8 no-drag'} />

        {/* Right Controls: OS Fullscreen icon only */}
        <div className="no-drag flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleOsFullScreen}
            title={isOsFullScreen ? '退出系统全屏 (F11)' : '系统真全屏 (F11)'}
            className="jelly-btn liquid-surface p-2 rounded-xl border p-border p-surface p-hover cursor-pointer"
          >
            {isOsFullScreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content Stage */}
      <div className="flex-1 min-h-0 px-6 lg:px-14 py-2 flex items-center justify-center relative z-10 overflow-hidden">
        {fullViewMode === 'cinema' ? (
          <div className="w-full max-w-4xl h-full flex flex-col items-center">
            <div className="text-center pb-3 shrink-0">
              <div className="text-lg font-bold p-title-font">{track?.title ?? '--'}</div>
              <div className="text-xs p-muted mt-0.5">
                {track?.artist ?? '--'} · {track?.album ?? '本地专辑'}
              </div>
            </div>
            <div className="w-full flex-1 overflow-y-auto overflow-x-hidden no-scrollbar lyrics-fade-mask py-20 px-8 space-y-6 text-center">
              {lrcLines.length === 0 ? (
                <div className="py-24 space-y-3">
                  <div className="text-sm p-muted">暂无同步歌词</div>
                  <button
                    type="button"
                    onClick={onImportLrcForCurrent}
                    className="px-3.5 py-2 rounded-xl border p-border p-surface p-accent-text text-xs cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <FileText className="w-4 h-4" />
                    导入 LRC 歌词
                  </button>
                </div>
              ) : (
                lrcLines.map((line, idx) => {
                  const isAct = idx === activeLyricIndex;
                  const dist = activeLyricIndex === -1 ? 2 : Math.abs(idx - activeLyricIndex);
                  const cls = isAct
                    ? 'lyric-cinema-active p-accent-text font-bold text-2xl lg:text-4xl'
                    : dist === 1
                    ? 'lyric-near p-muted text-lg lg:text-2xl'
                    : 'lyric-far p-muted text-base lg:text-xl';
                  return (
                    <button
                      key={`${line.time}_${idx}`}
                      ref={isAct ? activeLyricRef : undefined}
                      type="button"
                      onClick={() => onSeek(line.time)}
                      className={`lyric-line lyric-center block w-full text-center px-4 py-1.5 rounded-xl cursor-pointer ${cls}`}
                    >
                      {line.text}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <div className="w-full max-w-6xl h-full grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center min-h-0">
            {/* Left Column: Large 3D Cover + Track Meta */}
            <div className="md:col-span-5 flex flex-col items-center justify-center gap-5 relative">
              <div
                ref={fullHaloRef}
                className="liquid-blob pointer-events-none absolute w-80 h-80 blur-3xl transition-transform duration-100"
                style={{
                  background: 'radial-gradient(circle, var(--p-accent), transparent 70%)',
                  opacity: 0.4,
                }}
              />

              <div
                ref={tiltRef}
                onMouseMove={handleTiltMove}
                onMouseLeave={handleTiltLeave}
                className="tilt-card w-60 h-60 lg:w-80 lg:h-80 rounded-3xl overflow-hidden shadow-2xl border p-border relative z-10 cursor-pointer"
              >
                <CoverArt track={track} className="w-full h-full" />
                <div className="tilt-sheen absolute inset-0" />
              </div>

              <div className="w-full max-w-xs text-center space-y-1 relative z-10">
                <div className="flex items-center justify-center gap-2">
                  <h2 className="text-xl lg:text-2xl font-bold truncate p-title-font">
                    {track?.title ?? '未选择歌曲'}
                  </h2>
                  {track && (
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(track.id)}
                      title="收藏"
                      className="p-1.5 rounded-lg p-hover cursor-pointer shrink-0"
                    >
                      <Heart
                        className={`w-4 h-4 ${popFavId === track.id ? 'heart-pop ' : ''}${
                          track.favorite ? 'text-rose-500 fill-rose-500' : 'p-muted'
                        }`}
                      />
                    </button>
                  )}
                </div>
                <p className="text-sm p-muted truncate">
                  {track?.artist ?? '--'} · {track?.album ?? '本地专辑'}
                </p>
              </div>
            </div>

            {/* Right Column: Large Lyrics OR High-Res Visualizer */}
            <div className="md:col-span-7 h-full min-h-0 flex flex-col justify-center">
              {fullViewMode === 'lyrics' ? (
                <div className="h-full max-h-[520px] overflow-y-auto overflow-x-hidden no-scrollbar lyrics-fade-mask pl-4 pr-8 py-24 space-y-5 text-left">
                  {lrcLines.length === 0 ? (
                    <div className="py-24 text-center space-y-3">
                      <div className="text-sm p-muted">暂无同步歌词</div>
                      <button
                        type="button"
                        onClick={onImportLrcForCurrent}
                        className="px-3.5 py-2 rounded-xl border p-border p-surface p-accent-text text-xs cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <FileText className="w-4 h-4" />
                        导入 LRC 歌词
                      </button>
                    </div>
                  ) : (
                    lrcLines.map((line, idx) => {
                      const isAct = idx === activeLyricIndex;
                      const dist = activeLyricIndex === -1 ? 2 : Math.abs(idx - activeLyricIndex);
                      const cls = isAct
                        ? 'lyric-cinema-active p-accent-text font-bold text-2xl lg:text-3xl'
                        : dist === 1
                        ? 'lyric-near p-muted text-lg lg:text-xl'
                        : 'lyric-far p-muted text-base lg:text-lg';
                      return (
                        <button
                          key={`${line.time}_${idx}`}
                          ref={isAct ? activeLyricRef : undefined}
                          type="button"
                          onClick={() => onSeek(line.time)}
                          className={`lyric-line lyric-left block w-full text-left px-3 py-1 rounded-xl cursor-pointer ${cls}`}
                        >
                          {line.text}
                        </button>
                      );
                    })
                  )}
                </div>
              ) : (
                <div className="droplet-pop liquid-surface w-full rounded-2xl border p-border p-surface p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-sm">全屏实时音频频谱</span>
                    <div className="flex items-center gap-1">
                      {(
                        [
                          ['bars', '柱状频谱'],
                          ['wave', '实时波形'],
                          ['radial', '环形律动'],
                        ] as const
                      ).map(([mode, label]) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => onVizModeChange(mode)}
                          className={`jelly-btn px-2.5 py-1 rounded-lg border p-border text-xs cursor-pointer ${
                            vizMode === mode ? 'p-accent-bg' : 'p-muted p-hover'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="w-full h-64 lg:h-72 rounded-xl border p-border p-content overflow-hidden">
                    <canvas ref={fullSpectrumCanvasRef} className="w-full h-full block" />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-xs p-muted">快速音效预设:</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(EQ_PRESETS) as Array<Exclude<EqPresetId, 'custom'>>).map(
                        (key) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => onEqPresetSelect(key)}
                            className={`jelly-btn px-2.5 py-1 rounded-lg border p-border text-xs cursor-pointer ${
                              eqPreset === key ? 'p-accent-bg' : 'p-hover'
                            }`}
                          >
                            {EQ_PRESETS[key].label}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Floating Glass Transport Dock */}
      <footer className="px-6 pb-5 pt-2 shrink-0 relative z-20 flex justify-center">
        <div className="liquid-surface w-full max-w-3xl rounded-2xl border p-border p-surface px-5 py-3 space-y-2.5">
          {/* Seekbar */}
          <div className="flex items-center gap-3 text-xs p-muted tabular-nums">
            <span className="w-10 text-right">{formatTime(currentTime)}</span>
            <GlassSlider
              value={currentTime}
              min={0}
              max={duration || 1}
              step={0.1}
              size="lg"
              onChange={onSeek}
              formatTooltip={formatTime}
              ariaLabel="全屏播放进度"
              className="flex-1"
            />
            <span className="w-10">{formatTime(duration)}</span>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onCyclePlayMode}
              title={modeLabel}
              className="jelly-btn p-2 rounded-full p-hover p-muted cursor-pointer"
            >
              {playMode === 'loop' && <Repeat className="w-4 h-4" />}
              {playMode === 'shuffle' && <Shuffle className="w-4 h-4" />}
              {playMode === 'single' && <Repeat1 className="w-4 h-4" />}
            </button>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={onPrev}
                title="上一首"
                className="jelly-btn p-2 rounded-full p-hover cursor-pointer"
              >
                <SkipBack className="w-5 h-5 fill-current" />
              </button>

              <button
                key={isPlaying ? 'play' : 'pause'}
                type="button"
                onClick={onTogglePlay}
                title="播放 / 暂停 (Space)"
                className={`jelly-play jelly-play-bounce w-12 h-12 rounded-full p-accent-bg flex items-center justify-center cursor-pointer ${
                  isPlaying ? 'play-btn-pulsing' : ''
                }`}
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={onNext}
                title="下一首"
                className="jelly-btn p-2 rounded-full p-hover cursor-pointer"
              >
                <SkipForward className="w-5 h-5 fill-current" />
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 w-32">
              <button
                type="button"
                onClick={onToggleMute}
                title="静音"
                className="jelly-btn p-1.5 rounded-lg p-hover cursor-pointer"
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
          </div>
        </div>
      </footer>
    </div>
  );
};
