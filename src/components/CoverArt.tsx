import React from 'react';
import type { Track } from '../types/music';

interface CoverArtProps {
  track?: Track | null;
  className?: string;
}

export const CoverArt: React.FC<CoverArtProps> = ({ track, className = 'w-10 h-10' }) => {
  if (track?.coverUrl) {
    return (
      <img
        src={track.coverUrl}
        alt={track.title}
        className={`${className} object-cover block`}
        draggable={false}
      />
    );
  }
  if (track?.coverSvg) {
    return (
      <div
        className={className}
        dangerouslySetInnerHTML={{ __html: track.coverSvg }}
      />
    );
  }
  return (
    <div
      className={`${className} flex items-center justify-center bg-gradient-to-br from-indigo-500/40 via-purple-600/30 to-cyan-500/40`}
    >
      <svg className="w-1/2 h-1/2 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </svg>
    </div>
  );
};
