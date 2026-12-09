import React from 'react';
import {
  FolderPlus,
  HelpCircle,
  Maximize2,
  Minimize2,
  Minus,
  PictureInPicture2,
  Upload,
  X,
} from 'lucide-react';
import type { ThemeId } from '../types/music';

interface TitleBarProps {
  theme: ThemeId;
  isMaximized: boolean;
  disableDrag?: boolean;
  brandDotRef: React.RefObject<HTMLSpanElement>;
  onThemeChange: (theme: ThemeId) => void;
  onImportFiles: () => void;
  onImportFolder: () => void;
  onToggleMini: () => void;
  onOpenShortcuts: () => void;
  onMinimize: () => void;
  onMaximizeToggle: () => void;
  onCloseToTray: () => void;
}

export const TitleBar: React.FC<TitleBarProps> = ({
  theme,
  isMaximized,
  disableDrag = false,
  brandDotRef,
  onThemeChange,
  onImportFiles,
  onImportFolder,
  onToggleMini,
  onOpenShortcuts,
  onMinimize,
  onMaximizeToggle,
  onCloseToTray,
}) => {
  return (
    <header
      className={`${
        disableDrag ? 'no-drag' : 'drag-region'
      } p-sidebar border-b p-border px-3 py-2 flex items-center justify-between gap-2 shrink-0 relative z-20`}
    >
      {/* Left: Brand & Skin Switcher */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2 font-semibold text-sm p-title-font shrink-0">
          <span
            ref={brandDotRef}
            className="w-2.5 h-2.5 rounded-full inline-block transition-transform duration-100"
            style={{ backgroundColor: 'var(--p-accent)' }}
          />
          <span>PulseDeck</span>
        </div>

        <div className="no-drag flex items-center gap-1 p-0.5 rounded-lg border p-border p-content text-xs">
          <button
            type="button"
            onClick={() => onThemeChange('aurora')}
            className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
              theme === 'aurora' ? 'p-accent-bg' : 'p-muted p-hover'
            }`}
          >
            流光液态玻璃
          </button>
          <button
            type="button"
            onClick={() => onThemeChange('daw')}
            className={`px-2.5 py-1 rounded-md font-medium transition cursor-pointer ${
              theme === 'daw' ? 'p-accent-bg' : 'p-muted p-hover'
            }`}
          >
            暗黑工作站
          </button>
        </div>
      </div>

      {/* Right: Library Actions + Window Controls */}
      <div className="no-drag flex items-center gap-1.5">
        <button
          type="button"
          onClick={onImportFiles}
          className="px-2.5 py-1.5 rounded-lg p-accent-bg text-xs font-medium flex items-center gap-1.5 hover:opacity-90 transition cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">导入音频</span>
        </button>

        <button
          type="button"
          onClick={onImportFolder}
          className="px-2.5 py-1.5 rounded-lg border p-border p-hover text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <FolderPlus className="w-3.5 h-3.5" />
          <span className="hidden md:inline">扫描文件夹</span>
        </button>

        <button
          type="button"
          onClick={onToggleMini}
          title="切换迷你悬浮窗 (M / Ctrl+Alt+M)"
          className="px-2.5 py-1.5 rounded-lg border p-border p-hover text-xs flex items-center gap-1 cursor-pointer"
        >
          <PictureInPicture2 className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">迷你模式</span>
        </button>

        <button
          type="button"
          onClick={onOpenShortcuts}
          title="快捷键说明"
          className="w-7 h-7 rounded-lg border p-border p-hover flex items-center justify-center cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5" />
        </button>

        <div className="w-px h-4 mx-1 bg-[var(--p-border)]" />

        <button
          type="button"
          onClick={onMinimize}
          title="最小化"
          className="w-7 h-7 rounded-lg p-hover flex items-center justify-center cursor-pointer"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onMaximizeToggle}
          title={isMaximized ? '还原窗口' : '最大化'}
          className="w-7 h-7 rounded-lg p-hover flex items-center justify-center cursor-pointer"
        >
          {isMaximized ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={onCloseToTray}
          title="最小化到系统托盘"
          className="w-7 h-7 rounded-lg hover:bg-rose-500/80 hover:text-white flex items-center justify-center cursor-pointer transition"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
