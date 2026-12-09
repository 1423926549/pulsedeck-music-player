import React, { useEffect, useRef } from 'react';
import { FileText, Maximize2, X } from 'lucide-react';
import { EQ_BANDS, EQ_PRESETS } from '../core/audioEngine';
import type {
  EqPresetId,
  InspectorTab,
  LrcLine,
  Track,
  VizMode,
} from '../types/music';
import { CoverArt } from './CoverArt';

interface InspectorPanelProps {
  tab: InspectorTab;
  track: Track | null;
  lrcLines: LrcLine[];
  activeLyricIndex: number;
  vizMode: VizMode;
  eqEnabled: boolean;
  eqGains: number[];
  eqPreset: EqPresetId;
  queueTracks: Track[];
  auroraHaloRef: React.RefObject<HTMLDivElement>;
  spectrumCanvasRef: React.RefObject<HTMLCanvasElement>;
  onTabChange: (tab: InspectorTab) => void;
  onSeek: (sec: number) => void;
  onImportLrcForCurrent: () => void;
  onVizModeChange: (mode: VizMode) => void;
  onEqEnabledChange: (enabled: boolean) => void;
  onEqGainChange: (index: number, value: number) => void;
  onEqPresetSelect: (preset: Exclude<EqPresetId, 'custom'>) => void;
  onJumpQueue: (trackId: string) => void;
  onRemoveFromQueue: (trackId: string) => void;
  onOpenFullPlayer: () => void;
}

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  tab,
  track,
  lrcLines,
  activeLyricIndex,
  vizMode,
  eqEnabled,
  eqGains,
  eqPreset,
  queueTracks,
  auroraHaloRef,
  spectrumCanvasRef,
  onTabChange,
  onSeek,
  onImportLrcForCurrent,
  onVizModeChange,
  onEqEnabledChange,
  onEqGainChange,
  onEqPresetSelect,
  onJumpQueue,
  onRemoveFromQueue,
  onOpenFullPlayer,
}) => {
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const activeLyricElRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (tab === 'lyrics' && activeLyricIndex >= 0 && activeLyricElRef.current) {
      activeLyricElRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeLyricIndex, tab, track?.id]);

  const handleTiltMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = tiltRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.transition = 'transform 0.08s ease-out';
    el.style.transform = `perspective(700px) rotateX(${(-y * 18).toFixed(1)}deg) rotateY(${(x * 18).toFixed(1)}deg) scale(1.04)`;
  };

  const handleTiltLeave = () => {
    if (tiltRef.current) {
      tiltRef.current.style.transition = '';
      tiltRef.current.style.transform = 'perspective(700px) rotateX(0deg) rotateY(0deg) scale(1)';
    }
  };

  const tabIndex = tab === 'lyrics' ? 0 : tab === 'eq' ? 1 : 2;

  return (
    <aside className="p-sidebar border-l p-border w-80 xl:w-96 shrink-0 flex flex-col min-h-0">
      {/* Sliding Liquid Tab Bar */}
      <div className="px-3 pt-3 pb-2 border-b p-border shrink-0">
        <div className="relative grid grid-cols-3 w-full p-1 rounded-xl p-content border p-border text-xs">
          <div
            style={{ transform: `translateX(${tabIndex * 100}%)` }}
            className="liquid-pill-indicator absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-lg pointer-events-none"
          />
          <button
            type="button"
            onClick={() => onTabChange('lyrics')}
            className={`relative z-10 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              tab === 'lyrics' ? 'text-slate-950 font-semibold' : 'p-muted hover:text-[var(--p-fg)]'
            }`}
          >
            歌词
          </button>
          <button
            type="button"
            onClick={() => onTabChange('eq')}
            className={`relative z-10 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              tab === 'eq' ? 'text-slate-950 font-semibold' : 'p-muted hover:text-[var(--p-fg)]'
            }`}
          >
            音效
          </button>
          <button
            type="button"
            onClick={() => onTabChange('queue')}
            className={`relative z-10 py-1.5 rounded-lg font-medium cursor-pointer transition-colors ${
              tab === 'queue' ? 'text-slate-950 font-semibold' : 'p-muted hover:text-[var(--p-fg)]'
            }`}
          >
            队列
          </button>
        </div>
      </div>

      {/* Tab 1: Stage + Depth-of-Field Synced Lyrics */}
      {tab === 'lyrics' && (
        <div key="tab-lyrics" className="droplet-pop flex-1 flex flex-col min-h-0 p-3 gap-3">
          <div className="liquid-surface shrink-0 flex items-center gap-3.5 p-3 rounded-xl border p-border p-surface relative overflow-hidden">
            <div
              ref={auroraHaloRef}
              className="liquid-blob pointer-events-none absolute -left-6 -top-6 w-36 h-36 blur-2xl transition-transform duration-100"
              style={{
                background: 'radial-gradient(circle, var(--p-accent), transparent 70%)',
                opacity: 0.45,
              }}
            />
            <div
              ref={tiltRef}
              onClick={onOpenFullPlayer}
              onMouseMove={handleTiltMove}
              onMouseLeave={handleTiltLeave}
              title="展开全屏播放 (F)"
              className="group tilt-card w-20 h-20 rounded-xl overflow-hidden shrink-0 shadow-xl border p-border relative z-10 cursor-pointer"
            >
              <CoverArt track={track} className="w-full h-full" />
              <div className="tilt-sheen absolute inset-0" />
              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Maximize2 className="w-5 h-5 text-white" />
              </div>
            </div>
            <div className="min-w-0 flex-1 relative z-10">
              <div className="font-bold text-sm truncate p-title-font">
                {track?.title ?? '--'}
              </div>
              <div className="text-xs p-muted truncate mt-1">{track?.artist ?? '--'}</div>
              <div className="text-xs p-accent-text truncate mt-1">
                {track?.album ?? '本地专辑'}
              </div>
            </div>
          </div>

          {/* Synced LRC Lyrics */}
          <div className="flex-1 min-h-0 rounded-xl border p-border p-content flex flex-col overflow-hidden">
            <div className="px-3 py-2 border-b p-border flex items-center justify-between text-xs p-muted shrink-0">
              <span>同步歌词</span>
              <button
                type="button"
                onClick={onImportLrcForCurrent}
                className="p-accent-text hover:underline cursor-pointer flex items-center gap-1"
              >
                <FileText className="w-3.5 h-3.5" />
                导入
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overflow-x-hidden no-scrollbar lyrics-fade-mask px-3 py-8 space-y-3.5 text-center">
              {lrcLines.length === 0 ? (
                <div className="text-xs p-muted py-12">
                  暂无同步歌词，可点击右上角「导入 LRC」或将同名 .lrc 放在音频同目录
                </div>
              ) : (
                lrcLines.map((line, idx) => {
                  const isAct = idx === activeLyricIndex;
                  const dist = activeLyricIndex === -1 ? 2 : Math.abs(idx - activeLyricIndex);
                  const depthClass = isAct
                    ? 'lyric-active p-accent-text font-bold text-sm'
                    : dist === 1
                    ? 'lyric-near p-muted text-xs'
                    : 'lyric-far p-muted text-xs';
                  return (
                    <button
                      key={`${line.time}_${idx}`}
                      ref={isAct ? activeLyricElRef : undefined}
                      type="button"
                      onClick={() => onSeek(line.time)}
                      className={`lyric-line lyric-center block w-full text-center px-2 py-1 rounded-lg cursor-pointer ${depthClass}`}
                    >
                      {line.text}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Spectrum & 5-Band EQ */}
      {tab === 'eq' && (
        <div key="tab-eq" className="droplet-pop flex-1 flex flex-col min-h-0 p-3 gap-3 overflow-y-auto nice-scroll">
          <div className="liquid-surface rounded-xl border p-border p-surface p-3 space-y-2 shrink-0">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold">实时音频频谱</span>
              <div className="flex items-center gap-1">
                {(
                  [
                    ['bars', '柱状'],
                    ['wave', '波形'],
                    ['radial', '环形'],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onVizModeChange(mode)}
                    className={`jelly-btn px-2 py-1 rounded-lg border p-border text-xs cursor-pointer ${
                      vizMode === mode ? 'p-accent-bg' : 'p-muted p-hover'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div className="w-full h-36 rounded-lg border p-border p-content overflow-hidden">
              <canvas ref={spectrumCanvasRef} className="w-full h-full block" />
            </div>
          </div>

          <div className="liquid-surface rounded-xl border p-border p-surface p-3 space-y-3 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">5 段均衡器 (EQ)</span>
              <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={eqEnabled}
                  onChange={(e) => onEqEnabledChange(e.target.checked)}
                  className="accent-[var(--p-accent)] cursor-pointer"
                />
                <span>启用音效</span>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-xs">
              {(Object.keys(EQ_PRESETS) as Array<Exclude<EqPresetId, 'custom'>>).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onEqPresetSelect(key)}
                  className={`jelly-btn py-1.5 rounded-lg border p-border cursor-pointer ${
                    eqPreset === key ? 'p-accent-bg' : 'p-hover'
                  }`}
                >
                  {EQ_PRESETS[key].label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-5 gap-1 pt-2 pb-1 rounded-lg border p-border p-content justify-items-center">
              {EQ_BANDS.map((band, idx) => {
                const val = eqGains[idx] ?? 0;
                return (
                  <div key={band.freq} className="flex flex-col items-center gap-1">
                    <span className="text-xs tabular-nums p-accent-text font-medium">
                      {val > 0 ? `+${val}` : val}dB
                    </span>
                    <div className="eq-slider-wrap">
                      <input
                        type="range"
                        min={-12}
                        max={12}
                        step={1}
                        value={val}
                        onChange={(e) => onEqGainChange(idx, parseInt(e.target.value, 10))}
                        className="eq-slider"
                      />
                    </div>
                    <span className="text-xs p-muted">{band.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Playback Queue */}
      {tab === 'queue' && (
        <div key="tab-queue" className="droplet-pop flex-1 flex flex-col min-h-0 p-3 gap-2">
          <div className="flex items-center justify-between text-xs p-muted px-1 shrink-0">
            <span>当前播放队列</span>
            <span>{queueTracks.length} 首</span>
          </div>
          <div className="flex-1 overflow-y-auto nice-scroll space-y-1">
            {queueTracks.map((qt, idx) => {
              const isCur = qt.id === track?.id;
              return (
                <div
                  key={qt.id}
                  onClick={() => onJumpQueue(qt.id)}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer ${
                    isCur ? 'p-active font-semibold' : 'p-hover'
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-2 flex-1">
                    <span className="p-muted w-4 tabular-nums">{idx + 1}</span>
                    <span className="truncate">{qt.title}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveFromQueue(qt.id);
                    }}
                    title="移出队列"
                    className="p-muted hover:text-rose-400 p-0.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
};
