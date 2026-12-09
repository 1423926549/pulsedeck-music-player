import React, { useRef, useState } from 'react';

interface GlassSliderProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  formatTooltip?: (value: number) => string;
  ariaLabel?: string;
}

export const GlassSlider: React.FC<GlassSliderProps> = ({
  value,
  min = 0,
  max = 100,
  step = 0.1,
  onChange,
  className = '',
  size = 'md',
  formatTooltip,
  ariaLabel,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [hoverRatio, setHoverRatio] = useState(0);

  const safeRange = max > min ? max - min : 1;
  const clampedValue = Math.min(max, Math.max(min, value));
  const ratio = Math.min(1, Math.max(0, (clampedValue - min) / safeRange));

  const snapAndEmit = (r: number) => {
    const raw = min + r * safeRange;
    const snapped = Math.round(raw / step) * step;
    const next = Math.min(max, Math.max(min, Number(snapped.toFixed(6))));
    onChange(next);
  };

  const ratioFromClientX = (clientX: number): number => {
    const el = trackRef.current;
    if (!el) return ratio;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return ratio;
    return Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    const r = ratioFromClientX(e.clientX);
    setHoverRatio(r);
    snapAndEmit(r);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = ratioFromClientX(e.clientX);
    setHoverRatio(r);
    if (dragging) {
      snapAndEmit(r);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      setDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      onChange(Math.min(max, Number((clampedValue + step).toFixed(6))));
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      onChange(Math.max(min, Number((clampedValue - step).toFixed(6))));
    }
  };

  const active = hovering || dragging;
  const railHeightClass =
    size === 'sm'
      ? active
        ? 'h-[5px]'
        : 'h-[3px]'
      : size === 'lg'
      ? active
        ? 'h-[7px]'
        : 'h-[5px]'
      : active
      ? 'h-[6px]'
      : 'h-[4px]';

  const thumbSizeClass = size === 'sm' ? 'w-2.5 h-2.5' : 'w-3 h-3';
  const tooltipRatio = dragging ? ratio : hoverRatio;
  const tooltipValue = min + tooltipRatio * safeRange;
  const tooltipLeftPct = Math.min(92, Math.max(8, tooltipRatio * 100));

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={clampedValue}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerEnter={() => setHovering(true)}
      onPointerLeave={() => setHovering(false)}
      onKeyDown={handleKeyDown}
      className={`relative h-5 flex items-center cursor-pointer touch-none select-none outline-none ${className}`}
    >
      {/* Floating Frosted Glass Tooltip */}
      {formatTooltip && active && (
        <div
          style={{ left: `${tooltipLeftPct}%` }}
          className="droplet-pop pointer-events-none absolute -top-6 -translate-x-1/2 px-1.5 py-0.5 rounded-md border border-white/20 bg-[#0f1629]/95 backdrop-blur-md text-xs text-slate-100 tabular-nums shadow-lg whitespace-nowrap z-30"
        >
          {formatTooltip(tooltipValue)}
        </div>
      )}

      {/* Translucent Frosted Rail */}
      <div
        className={`w-full ${railHeightClass} rounded-full bg-white/15 overflow-hidden relative transition-[height] duration-150`}
      >
        {/* Hover Preview Ghost Fill */}
        {hovering && !dragging && hoverRatio > ratio && (
          <div
            style={{ width: `${hoverRatio * 100}%` }}
            className="absolute inset-y-0 left-0 bg-white/15 rounded-full pointer-events-none"
          />
        )}

        {/* Active Aurora Gradient Fill */}
        <div
          style={{
            width: `${ratio * 100}%`,
            background: 'linear-gradient(90deg, #818cf8 0%, #38bdf8 100%)',
            boxShadow: dragging
              ? '0 0 14px rgba(56, 189, 248, 0.7)'
              : '0 0 10px rgba(56, 189, 248, 0.4)',
          }}
          className="h-full rounded-full transition-[box-shadow] duration-150"
        />
      </div>

      {/* Pearl Thumb (hidden at rest, stretches horizontally like a water bead while dragging) */}
      <div
        style={{ left: `${ratio * 100}%` }}
        className={`pointer-events-none absolute -translate-x-1/2 ${thumbSizeClass} rounded-full bg-white shadow-[0_0_12px_rgba(129,140,248,0.95)] transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.34,1.65,0.64,1)] ${
          dragging
            ? 'scale-x-[1.28] scale-y-[0.84] opacity-100'
            : hovering
            ? 'scale-100 opacity-100'
            : 'scale-0 opacity-0'
        }`}
      />
    </div>
  );
};
