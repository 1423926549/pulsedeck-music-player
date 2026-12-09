import React, { useEffect, useRef, useState } from 'react';
import {
  FolderPlus,
  Maximize2,
  Minimize2,
  Minus,
  PictureInPicture2,
  Plus,
  Upload,
  X,
} from 'lucide-react';

interface TitleBarProps {
  isMaximized: boolean;
  disableDrag?: boolean;
  brandDotRef: React.RefObject<HTMLSpanElement>;
  onImportFiles: () => void;
  onImportFolder: () => void;
  onToggleMini: () => void;
  onMinimize: () => void;
  onMaximizeToggle: () => void;
  onCloseToTray: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  isMaximized,
  disableDrag = false,
  brandDotRef,
  onImportFiles,
  onImportFolder,
  onToggleMini,
  onMinimize,
  onMaximizeToggle,
  onCloseToTray,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  return (
    <header
      className={`${
        disableDrag ? 'no-drag' : 'drag-region'
      } p-sidebar border-b p-border px-3 py-2 flex items-center justify-between gap-2 shrink-0 relative z-20`}
    >
      {/* Left: Brand */}
      <div className="flex items-center gap-2 font-semibold text-sm p-title-font shrink-0">
        <span
          ref={brandDotRef}
          className="w-2.5 h-2.5 rounded-full inline-block transition-transform duration-100"
          style={{ backgroundColor: 'var(--p-accent)' }}
        />
        <span>PulseDeck</span>
      </div>

      {/* Right: Consolidated Import + Mini + Window Controls */}
      <div className="no-drag flex items-center gap-1.5">
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="jelly-btn px-2.5 py-1 rounded-lg p-accent-bg text-xs font-medium flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>导入</span>
          </button>

          {menuOpen && (
            <div className="droplet-pop liquid-surface absolute right-0 top-9 z-50 w-40 rounded-xl border p-border p-surface p-1 text-xs space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onImportFiles();
                }}
                className="jelly-btn w-full px-2.5 py-2 rounded-lg p-hover flex items-center gap-2 cursor-pointer text-left"
              >
                <Upload className="w-3.5 h-3.5 p-accent-text" />
                <span>导入音频文件</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onImportFolder();
                }}
                className="jelly-btn w-full px-2.5 py-2 rounded-lg p-hover flex items-center gap-2 cursor-pointer text-left"
              >
                <FolderPlus className="w-3.5 h-3.5 p-accent-text" />
                <span>扫描音乐文件夹</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleMini}
          title="迷你浮窗 (M)"
          className="jelly-btn w-7 h-7 rounded-lg p-hover flex items-center justify-center cursor-pointer p-muted hover:text-[var(--p-fg)]"
        >
          <PictureInPicture2 className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 mx-0.5 bg-[var(--p-border)]" />

        <button
          type="button"
          onClick={onMinimize}
          title="最小化"
          className="jelly-btn w-7 h-7 rounded-lg p-hover flex items-center justify-center cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onMaximizeToggle}
          title={isMaximized ? '还原窗口' : '最大化'}
          className="jelly-btn w-7 h-7 rounded-lg p-hover flex items-center justify-center cursor-pointer"
        >
          {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={onCloseToTray}
          title="最小化到系统托盘"
          className="jelly-btn w-7 h-7 rounded-lg hover:bg-rose-500/80 hover:text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
