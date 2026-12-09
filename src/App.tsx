import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FullscreenPlayer, type FullViewMode } from './components/FullscreenPlayer';
import { InspectorPanel } from './components/InspectorPanel';
import { MiniPlayer } from './components/MiniPlayer';
import { PlaylistModal } from './components/Modals';
import { NeteaseAuthModal } from './components/NeteaseAuthModal';
import { NeteaseView } from './components/NeteaseView';
import { PlayerBar } from './components/PlayerBar';
import { Sidebar } from './components/Sidebar';
import { TitleBar } from './components/TitleBar';
import { TrackList } from './components/TrackList';
import { audioEngine, EQ_PRESETS } from './core/audioEngine';
import { STARTER_DEMO_TRACKS, STARTER_PLAYLISTS } from './core/demoTracks';
import { parseLrc } from './core/lrc';
import type {
  EqPresetId,
  InspectorTab,
  LibraryView,
  NeteaseAccount,
  NeteasePlaylistSummary,
  PersistedAppState,
  Playlist,
  PlayMode,
  SortKey,
  Track,
  VizMode,
} from './types/music';

export function App() {
  const [tracks, setTracks] = useState<Track[]>(STARTER_DEMO_TRACKS);
  const [playlists, setPlaylists] = useState<Playlist[]>(STARTER_PLAYLISTS);
  const [folders, setFolders] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [view, setView] = useState<LibraryView>('all');
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [filterArtist, setFilterArtist] = useState<string | null>(null);
  const [filterAlbum, setFilterAlbum] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortKey>('default');

  const [currentTrackId, setCurrentTrackId] = useState<string | null>(STARTER_DEMO_TRACKS[0].id);
  const [queueIds, setQueueIds] = useState<string[]>(STARTER_DEMO_TRACKS.map((t) => t.id));
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(0.75);
  const [muted, setMuted] = useState(false);
  const [playMode, setPlayMode] = useState<PlayMode>('loop');

  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('lyrics');
  const [vizMode, setVizMode] = useState<VizMode>('bars');
  const [eqEnabled, setEqEnabled] = useState(true);
  const [eqGains, setEqGains] = useState<number[]>([0, 0, 0, 0, 0]);
  const [eqPreset, setEqPreset] = useState<EqPresetId>('flat');

  const [isMiniMode, setIsMiniMode] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isOsFullScreen, setIsOsFullScreen] = useState(false);
  const [isFullMounted, setIsFullMounted] = useState(false);
  const [isFullOpen, setIsFullOpen] = useState(false);
  const [fullViewMode, setFullViewMode] = useState<FullViewMode>('lyrics');
  const [isScanning, setIsScanning] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [popFavId, setPopFavId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [modalPlaylistTrackId, setModalPlaylistTrackId] = useState<string | null>(null);
  const [ephemeralMap, setEphemeralMap] = useState<Record<string, Track>>({});
  const [neteaseAccount, setNeteaseAccount] = useState<NeteaseAccount | null>(null);
  const [neteasePlaylists, setNeteasePlaylists] = useState<NeteasePlaylistSummary[]>([]);
  const [neteaseAuthModal, setNeteaseAuthModal] = useState<{
    open: boolean;
    tab: 'qr' | 'settings';
  }>({ open: false, tab: 'qr' });
  const [activeNeteasePlaylist, setActiveNeteasePlaylist] =
    useState<NeteasePlaylistSummary | null>(null);
  const [neteasePlaylistTracks, setNeteasePlaylistTracks] = useState<Track[]>([]);
  const [neteasePlaylistLoading, setNeteasePlaylistLoading] = useState(false);
  const [neteasePlaylistFromDiscover, setNeteasePlaylistFromDiscover] = useState(false);

  // Refs for 60fps animations without React re-render overhead
  const brandDotRef = useRef<HTMLSpanElement | null>(null);
  const auroraOrb1Ref = useRef<HTMLDivElement | null>(null);
  const auroraHaloRef = useRef<HTMLDivElement | null>(null);
  const barCoverRef = useRef<HTMLDivElement | null>(null);
  const spectrumCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullSpectrumCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullHaloRef = useRef<HTMLDivElement | null>(null);
  const miniSpectrumCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const smoothBassRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const fullCloseTimerRef = useRef<number | null>(null);

  const openFullPlayer = useCallback(() => {
    if (fullCloseTimerRef.current !== null) {
      window.clearTimeout(fullCloseTimerRef.current);
      fullCloseTimerRef.current = null;
    }
    setIsFullMounted(true);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setIsFullOpen(true);
      });
    });
  }, []);

  const closeFullPlayer = useCallback(() => {
    setIsFullOpen(false);
    if (fullCloseTimerRef.current !== null) {
      window.clearTimeout(fullCloseTimerRef.current);
    }
    fullCloseTimerRef.current = window.setTimeout(() => {
      setIsFullMounted(false);
      fullCloseTimerRef.current = null;
    }, 420);
  }, []);

  useEffect(() => {
    return () => {
      if (fullCloseTimerRef.current !== null) {
        window.clearTimeout(fullCloseTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const trackLookup = useMemo(() => {
    const map = new Map<string, Track>();
    for (const t of Object.values(ephemeralMap)) map.set(t.id, t);
    for (const t of tracks) {
      const eph = map.get(t.id);
      map.set(t.id, eph ? { ...t, audioUrl: eph.audioUrl ?? t.audioUrl, lrcText: eph.lrcText ?? t.lrcText } : t);
    }
    return map;
  }, [ephemeralMap, tracks]);

  const favoriteIds = useMemo(
    () => new Set(tracks.filter((t) => t.favorite).map((t) => t.id)),
    [tracks]
  );

  const currentTrack = useMemo(
    () => (currentTrackId ? trackLookup.get(currentTrackId) : undefined) ?? tracks[0] ?? null,
    [trackLookup, tracks, currentTrackId]
  );

  const lrcLines = useMemo(() => parseLrc(currentTrack?.lrcText), [currentTrack?.lrcText]);

  const activeLyricIndex = useMemo(() => {
    let idx = -1;
    for (let i = 0; i < lrcLines.length; i++) {
      if (currentTime >= lrcLines[i].time) idx = i;
      else break;
    }
    return idx;
  }, [lrcLines, currentTime]);

  const activeLyricText = activeLyricIndex >= 0 ? `♪ ${lrcLines[activeLyricIndex].text}` : '';

  const visibleTracks = useMemo(() => {
    let list = [...tracks];
    if (view === 'favorites') {
      list = list.filter((t) => t.favorite);
    } else if (view === 'playlist' && activePlaylistId) {
      const pl = playlists.find((p) => p.id === activePlaylistId);
      const map = new Map(tracks.map((t) => [t.id, t]));
      list = (pl?.trackIds ?? []).map((id) => map.get(id)).filter((x): x is Track => Boolean(x));
    } else if (filterArtist) {
      list = list.filter((t) => t.artist === filterArtist);
    } else if (filterAlbum) {
      list = list.filter((t) => t.album === filterAlbum);
    }

    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q)
      );
    }

    if (sort === 'title') list.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'artist') list.sort((a, b) => a.artist.localeCompare(b.artist));
    else if (sort === 'duration') list.sort((a, b) => a.duration - b.duration);

    return list;
  }, [tracks, view, activePlaylistId, playlists, filterArtist, filterAlbum, search, sort]);

  const queueTracks = useMemo(() => {
    return queueIds.map((id) => trackLookup.get(id)).filter((x): x is Track => Boolean(x));
  }, [trackLookup, queueIds]);

  // Hydrate persisted state from Electron on mount
  useEffect(() => {
    let cancelled = false;
    async function boot() {
      const saved = await window.electronAPI?.loadState();
      if (cancelled) return;
      if (saved && saved.tracks?.length) {
        setTracks(saved.tracks);
        setPlaylists(saved.playlists ?? STARTER_PLAYLISTS);
        setFolders(saved.folders ?? []);
        setVolume(saved.volume ?? 0.75);
        setMuted(Boolean(saved.muted));
        setPlayMode(saved.playMode ?? 'loop');
        setVizMode(saved.vizMode ?? 'bars');
        setEqEnabled(saved.eqEnabled ?? true);
        setEqGains(saved.eqGains ?? [0, 0, 0, 0, 0]);
        setEqPreset(saved.eqPreset ?? 'flat');
        const initialId = saved.currentTrackId ?? saved.tracks[0].id;
        setCurrentTrackId(initialId);
        setQueueIds(saved.tracks.map((t) => t.id));
        const target = saved.tracks.find((t) => t.id === initialId) ?? saved.tracks[0];
        if (target && target.sourceId !== 'netease') {
          await audioEngine.loadTrack(target, false);
        }
      } else {
        await audioEngine.loadTrack(STARTER_DEMO_TRACKS[0], false);
      }

      const acc = await window.electronAPI?.neteaseGetAccount?.()?.catch(() => null);
      if (!cancelled && acc) {
        setNeteaseAccount(acc);
        const pls = await window.electronAPI?.neteaseGetUserPlaylists?.(acc.userId)?.catch(() => []);
        if (!cancelled && pls) setNeteasePlaylists(pls);
      }

      const max = await window.electronAPI?.isMaximized();
      if (!cancelled && typeof max === 'boolean') setIsMaximized(max);
      const fs = await window.electronAPI?.isFullScreen();
      if (!cancelled && typeof fs === 'boolean') setIsOsFullScreen(fs);
      setHydrated(true);
    }
    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  // Sync audioEngine parameters
  useEffect(() => {
    audioEngine.setVolume(volume);
    audioEngine.setMuted(muted);
    audioEngine.setEqEnabled(eqEnabled);
    audioEngine.setEqGains(eqGains);
  }, [volume, muted, eqEnabled, eqGains]);

  // Sync tray tooltip
  useEffect(() => {
    if (!currentTrack) return;
    void window.electronAPI?.updateNowPlayingTray({
      title: currentTrack.title,
      artist: currentTrack.artist,
    });
  }, [currentTrack?.id, currentTrack?.title, currentTrack?.artist]);

  // Debounced persistence
  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      const payload: PersistedAppState = {
        version: 1,
        tracks: tracks.map((t) =>
          t.sourceId === 'netease' ? { ...t, audioUrl: undefined } : t
        ),
        playlists,
        folders,
        theme: 'aurora',
        volume,
        muted,
        playMode,
        vizMode,
        eqEnabled,
        eqGains,
        eqPreset,
        currentTrackId,
      };
      void window.electronAPI?.saveState(payload);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [
    hydrated,
    tracks,
    playlists,
    folders,
    volume,
    muted,
    playMode,
    vizMode,
    eqEnabled,
    eqGains,
    eqPreset,
    currentTrackId,
  ]);

  const playTrack = useCallback(
    async (target: Track, nextQueueTracks?: Track[]) => {
      if (nextQueueTracks) {
        setEphemeralMap((prev) => {
          const next = { ...prev };
          for (const item of nextQueueTracks) next[item.id] = item;
          return next;
        });
        setQueueIds(nextQueueTracks.map((t) => t.id));
      } else {
        setEphemeralMap((prev) => ({ ...prev, [target.id]: target }));
      }

      setCurrentTrackId(target.id);
      setCurrentTime(0);

      if (target.sourceId === 'netease' && target.neteaseId) {
        if (typeof window.electronAPI?.neteaseResolveTrack !== 'function') {
          setIsPlaying(false);
          showToast('网易云服务尚未加载，请完全退出后重启应用');
          return;
        }
        let res: Awaited<ReturnType<NonNullable<typeof window.electronAPI>['neteaseResolveTrack']>> | undefined;
        try {
          res = await window.electronAPI.neteaseResolveTrack(target.neteaseId);
        } catch {
          res = undefined;
        }
        if (!res?.audioUrl) {
          setIsPlaying(false);
          showToast('该歌曲需要网易云 VIP 权限或暂无可用音源');
          return;
        }
        if (res.isTrial) {
          showToast('当前为试听片段（登录对应权益账号可听完整版）');
        }
        const resolved: Track = {
          ...target,
          audioUrl: res.audioUrl,
          lrcText: res.lrcText || target.lrcText,
          isTrial: res.isTrial,
          format: res.format || target.format,
          bitrate: res.bitrate ?? target.bitrate,
        };
        setEphemeralMap((prev) => ({ ...prev, [resolved.id]: resolved }));
        setTracks((prev) =>
          prev.map((t) =>
            t.id === resolved.id
              ? { ...t, lrcText: resolved.lrcText, format: resolved.format, bitrate: resolved.bitrate }
              : t
          )
        );
        setIsPlaying(true);
        await audioEngine.loadTrack(resolved, true);
        return;
      }

      setIsPlaying(true);
      await audioEngine.loadTrack(target, true);
    },
    [showToast]
  );

  const playTrackById = useCallback(
    async (trackId: string, nextQueue?: string[]) => {
      const target = trackLookup.get(trackId);
      if (!target) return;
      if (nextQueue) {
        setQueueIds(nextQueue);
      }
      await playTrack(target);
    },
    [trackLookup, playTrack]
  );

  const stepTrack = useCallback(
    (dir: 1 | -1) => {
      const list = queueIds.length ? queueIds : tracks.map((t) => t.id);
      if (!list.length) return;
      if (playMode === 'shuffle' && list.length > 1) {
        const candidates = list.filter((id) => id !== currentTrackId);
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        void playTrackById(pick);
        return;
      }
      const idx = currentTrackId ? list.indexOf(currentTrackId) : -1;
      const nextIdx = idx === -1 ? 0 : (idx + dir + list.length) % list.length;
      void playTrackById(list[nextIdx]);
    },
    [queueIds, tracks, playMode, currentTrackId, playTrackById]
  );

  const togglePlay = useCallback(async () => {
    if (!currentTrack) return;
    if (isPlaying) {
      audioEngine.pause();
      setIsPlaying(false);
    } else if (currentTrack.sourceId === 'netease' && !currentTrack.audioUrl) {
      await playTrack(currentTrack);
    } else {
      await audioEngine.play();
      setIsPlaying(true);
    }
  }, [currentTrack, isPlaying, playTrack]);

  // Wire audioEngine callbacks
  useEffect(() => {
    audioEngine.setCallbacks({
      onTimeUpdate: (time, dur) => {
        setCurrentTime(time);
        if (dur && currentTrackId) {
          setTracks((prev) =>
            prev.map((t) =>
              t.id === currentTrackId && Math.abs(t.duration - dur) > 1
                ? { ...t, duration: dur }
                : t
            )
          );
        }
      },
      onEnded: () => {
        if (playMode === 'single') {
          audioEngine.seek(0);
          void audioEngine.play();
        } else {
          stepTrack(1);
        }
      },
      onError: (msg) => {
        setIsPlaying(false);
        showToast(msg);
      },
    });
  }, [currentTrackId, playMode, stepTrack, showToast]);

  // Electron IPC listeners (Global shortcuts & tray controls)
  useEffect(() => {
    const unsubCmd = window.electronAPI?.onPlayerCommand((cmd) => {
      if (cmd === 'toggle') void togglePlay();
      else if (cmd === 'next') stepTrack(1);
      else if (cmd === 'prev') stepTrack(-1);
    });
    const unsubWin = window.electronAPI?.onWindowStateChange((st) => {
      setIsMaximized(st.isMaximized);
      setIsMiniMode(st.isMiniMode);
      if (typeof st.isFullScreen === 'boolean') setIsOsFullScreen(st.isFullScreen);
      if (st.isMiniMode) {
        setIsFullOpen(false);
        setIsFullMounted(false);
      }
    });
    return () => {
      unsubCmd?.();
      unsubWin?.();
    };
  }, [togglePlay, stepTrack]);

  // In-app Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName ?? '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space') {
        e.preventDefault();
        void togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        audioEngine.seek(currentTime + 5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        audioEngine.seek(currentTime - 5);
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        setMuted(false);
        setVolume((v) => Math.min(1, +(v + 0.05).toFixed(2)));
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        setVolume((v) => {
          const next = Math.max(0, +(v - 0.05).toFixed(2));
          if (next === 0) setMuted(true);
          return next;
        });
      } else if (e.key === 'm' || e.key === 'M') {
        void window.electronAPI?.setMiniMode(!isMiniMode);
      } else if (e.key === 'f' || e.key === 'F') {
        if (isMiniMode) void window.electronAPI?.setMiniMode(false);
        if (isFullOpen) closeFullPlayer();
        else openFullPlayer();
      } else if (e.key === 'F11') {
        e.preventDefault();
        void window.electronAPI?.setFullScreen(!isOsFullScreen);
      } else if (e.key === 'Escape') {
        if (isOsFullScreen) {
          void window.electronAPI?.setFullScreen(false);
        } else if (isFullOpen) {
          closeFullPlayer();
        }
      } else if (e.key === 'l' || e.key === 'L') {
        if (isMiniMode) void window.electronAPI?.setMiniMode(false);
        setInspectorTab('lyrics');
      } else if (e.key === 'e' || e.key === 'E') {
        if (isMiniMode) void window.electronAPI?.setMiniMode(false);
        setInspectorTab('eq');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, currentTime, isMiniMode, isFullOpen, isOsFullScreen, openFullPlayer, closeFullPlayer]);

  // 60fps Audio-Reactive Loop (Canvases + Aurora Halo)
  useEffect(() => {
    let rafId = 0;
    const drawFrame = () => {
      const { freq, wave, bass } = audioEngine.sampleVisualizer();
      smoothBassRef.current += (bass - smoothBassRef.current) * 0.22;
      const sb = smoothBassRef.current;

      if (brandDotRef.current) {
        brandDotRef.current.style.transform = `scale(${(1 + sb * 0.55).toFixed(2)})`;
      }
      if (barCoverRef.current) {
        barCoverRef.current.style.transform = `scale(${(1 + sb * 0.06).toFixed(3)})`;
      }
      if (auroraOrb1Ref.current) {
        auroraOrb1Ref.current.style.opacity = (0.35 + sb * 0.38).toFixed(2);
      }
      if (auroraHaloRef.current) {
        auroraHaloRef.current.style.transform = `scale(${(0.95 + sb * 0.55).toFixed(2)})`;
        auroraHaloRef.current.style.opacity = (0.3 + sb * 0.55).toFixed(2);
      }

      if (isFullMounted && isFullOpen && fullHaloRef.current) {
        fullHaloRef.current.style.transform = `scale(${(0.96 + sb * 0.55).toFixed(2)})`;
        fullHaloRef.current.style.opacity = (0.28 + sb * 0.52).toFixed(2);
      }

      const accent = '#818cf8';
      const accent2 = '#38bdf8';

      const renderSpectrumCanvas = (
        target: HTMLCanvasElement | null,
        barCount: number
      ) => {
        if (!target) return;
        const rect = target.parentElement?.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const tw = Math.floor(rect.width * dpr);
        const th = Math.floor(rect.height * dpr);
        if (target.width !== tw || target.height !== th) {
          target.width = tw;
          target.height = th;
        }
        const ctx = target.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const w = rect.width;
        const h = rect.height;
        ctx.clearRect(0, 0, w, h);

        const grad = ctx.createLinearGradient(0, h, 0, 0);
        grad.addColorStop(0, accent);
        grad.addColorStop(1, accent2);

        if (vizMode === 'bars') {
          const gap = 3;
          const barW = Math.max(2, (w - gap * (barCount + 1)) / barCount);
          for (let i = 0; i < barCount; i++) {
            const val = freq[Math.floor((i / barCount) * (freq.length * 0.72))] / 255;
            const barH = Math.max(4, val * (h - 18));
            const x = gap + i * (barW + gap);
            const y = h - barH - 6;
            ctx.fillStyle = grad;
            ctx.globalAlpha = 0.5 + val * 0.5;
            ctx.beginPath();
            ctx.roundRect(x, y, barW, barH, 3);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        } else if (vizMode === 'wave') {
          ctx.strokeStyle = accent;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          const slice = w / (wave.length - 1);
          for (let i = 0; i < wave.length; i++) {
            const y = ((wave[i] / 128) * h) / 2;
            const x = i * slice;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        } else {
          const cx = w / 2;
          const cy = h / 2;
          const rBase = Math.min(w, h) * 0.24;
          const spokes = Math.max(44, barCount);
          ctx.lineWidth = 2.5;
          for (let i = 0; i < spokes; i++) {
            const angle = (i / spokes) * Math.PI * 2 - Math.PI / 2;
            const val = freq[Math.floor((i / spokes) * (freq.length * 0.65))] / 255;
            const rOut = rBase + 6 + val * (Math.min(w, h) * 0.23);
            ctx.strokeStyle = i % 2 === 0 ? accent : accent2;
            ctx.globalAlpha = 0.45 + val * 0.55;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(angle) * rBase, cy + Math.sin(angle) * rBase);
            ctx.lineTo(cx + Math.cos(angle) * rOut, cy + Math.sin(angle) * rOut);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
      };

      // Mini bottom-bar spectrum
      const mini = miniSpectrumCanvasRef.current;
      if (mini && !isMiniMode && !isFullOpen) {
        const ctx = mini.getContext('2d');
        if (ctx) {
          const w = mini.width;
          const h = mini.height;
          ctx.clearRect(0, 0, w, h);
          const bars = 14;
          const gap = 2;
          const bw = (w - gap * (bars + 1)) / bars;
          for (let i = 0; i < bars; i++) {
            const val = freq[Math.floor((i / bars) * (freq.length * 0.6))] / 255;
            const bh = Math.max(2, val * (h - 4));
            ctx.fillStyle = i % 2 === 0 ? accent : accent2;
            ctx.globalAlpha = isPlaying ? 0.55 + val * 0.45 : 0.35;
            ctx.fillRect(gap + i * (bw + gap), h - bh - 2, bw, bh);
          }
          ctx.globalAlpha = 1;
        }
      }

      if (inspectorTab === 'eq' && !isMiniMode && !isFullOpen) {
        renderSpectrumCanvas(spectrumCanvasRef.current, 36);
      }

      if (isFullMounted && isFullOpen && fullViewMode === 'visualizer' && !isMiniMode) {
        renderSpectrumCanvas(fullSpectrumCanvasRef.current, 56);
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };
    rafId = window.requestAnimationFrame(drawFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, isMiniMode, isFullMounted, isFullOpen, fullViewMode, inspectorTab, vizMode]);

  const mergeTracks = useCallback((incoming: Track[], autoPlayFirst = false) => {
    if (!incoming.length) return;
    setTracks((prev) => {
      // Remove starter demo tracks once real local tracks arrive if user wants real library, or merge cleanly
      const existingByPath = new Map(prev.map((t) => [t.filePath || t.id, t]));
      for (const item of incoming) {
        const key = item.filePath || item.id;
        const old = existingByPath.get(key);
        existingByPath.set(key, old ? { ...item, favorite: old.favorite } : item);
      }
      const next = Array.from(existingByPath.values());
      setQueueIds(next.map((t) => t.id));
      return next;
    });
    if (autoPlayFirst) {
      const first = incoming[0];
      setCurrentTrackId(first.id);
      setCurrentTime(0);
      setIsPlaying(true);
      void audioEngine.loadTrack(first, true);
    }
  }, []);

  const handleImportFiles = async () => {
    const picked = await window.electronAPI?.pickFiles();
    if (picked && picked.length) {
      mergeTracks(picked, true);
      showToast(`已导入 ${picked.length} 首本地音乐`);
    }
  };

  const handleImportFolder = async () => {
    setIsScanning(true);
    try {
      const res = await window.electronAPI?.pickFolder();
      if (res) {
        setFolders((prev) => (prev.includes(res.folder) ? prev : [...prev, res.folder]));
        mergeTracks(res.tracks, res.tracks.length > 0);
        showToast(`从文件夹导入了 ${res.tracks.length} 首歌曲`);
      }
    } finally {
      setIsScanning(false);
    }
  };

  const handleRescanFolders = async () => {
    if (!folders.length) return;
    setIsScanning(true);
    try {
      const rescanned = await window.electronAPI?.rescanFolders(folders);
      if (rescanned) {
        mergeTracks(rescanned, false);
        showToast(`刷新完成，共扫描 ${rescanned.length} 首歌曲`);
      }
    } finally {
      setIsScanning(false);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (!files.length || !window.electronAPI) return;
    const paths = files.map((f) => window.electronAPI!.getPathForFile(f)).filter(Boolean);
    if (!paths.length) return;

    setIsScanning(true);
    try {
      const res = await window.electronAPI.scanFilesByPath(paths);
      if (res.tracks.length) {
        mergeTracks(res.tracks, true);
        showToast(`已拖入 ${res.tracks.length} 首本地音频`);
      }
      if (res.lrcEntries.length && res.tracks.length === 0 && currentTrack) {
        setTracks((prev) =>
          prev.map((t) =>
            t.id === currentTrack.id ? { ...t, lrcText: res.lrcEntries[0].content } : t
          )
        );
        showToast(`已为「${currentTrack.title}」绑定同步歌词`);
      }
    } finally {
      setIsScanning(false);
    }
  };

  const handleImportLrcForCurrent = async () => {
    if (!currentTrack) return;
    const res = await window.electronAPI?.pickLrcFile();
    if (!res) return;
    setTracks((prev) =>
      prev.map((t) => (t.id === currentTrack.id ? { ...t, lrcText: res.content } : t))
    );
    showToast(`已导入歌词「${res.name}」`);
  };

  const handleToggleFavorite = (trackOrId: string | Track) => {
    const id = typeof trackOrId === 'string' ? trackOrId : trackOrId.id;
    const obj = typeof trackOrId === 'string' ? trackLookup.get(id) : trackOrId;
    setPopFavId(id);
    window.setTimeout(() => setPopFavId(null), 400);
    setTracks((prev) => {
      const exists = prev.some((t) => t.id === id);
      if (exists) {
        return prev.map((t) => (t.id === id ? { ...t, favorite: !t.favorite } : t));
      }
      if (!obj) return prev;
      return [{ ...obj, favorite: true, audioUrl: undefined }, ...prev];
    });
  };

  const handleRemoveTrack = (trackId: string) => {
    setTracks((prev) => prev.filter((t) => t.id !== trackId));
    setQueueIds((prev) => prev.filter((id) => id !== trackId));
    setPlaylists((prev) =>
      prev.map((pl) => ({ ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) }))
    );
    showToast('已从曲库移除');
  };

  const handleAddToPlaylist = (playlistId: string, trackId: string) => {
    const candidate = trackLookup.get(trackId);
    if (candidate) {
      setTracks((prev) =>
        prev.some((t) => t.id === trackId)
          ? prev
          : [{ ...candidate, audioUrl: undefined }, ...prev]
      );
    }
    setPlaylists((prev) =>
      prev.map((pl) =>
        pl.id === playlistId && !pl.trackIds.includes(trackId)
          ? { ...pl, trackIds: [...pl.trackIds, trackId] }
          : pl
      )
    );
    setModalPlaylistTrackId(null);
    showToast('已添加到歌单');
  };

  const handleOpenAddPlaylistTrack = (track: Track) => {
    setEphemeralMap((prev) => ({ ...prev, [track.id]: track }));
    setModalPlaylistTrackId(track.id);
  };

  const handleAppendToQueue = (track: Track) => {
    setEphemeralMap((prev) => ({ ...prev, [track.id]: track }));
    setQueueIds((prev) => (prev.includes(track.id) ? prev : [...prev, track.id]));
    showToast(`已将「${track.title}」加入播放队列`);
  };

  const handleOpenNeteasePlaylist = async (
    pl: NeteasePlaylistSummary,
    fromDiscover = false
  ) => {
    setActiveNeteasePlaylist(pl);
    setNeteasePlaylistFromDiscover(fromDiscover);
    setView('netease_playlist');
    setFilterArtist(null);
    setFilterAlbum(null);
    setNeteasePlaylistLoading(true);
    try {
      if (typeof window.electronAPI?.neteaseGetPlaylistTracks !== 'function') {
        showToast('网易云服务尚未加载，请完全退出后重启应用');
        setNeteasePlaylistTracks([]);
        return;
      }
      const items = await window.electronAPI.neteaseGetPlaylistTracks(pl.id).catch(() => []);
      setNeteasePlaylistTracks(items ?? []);
    } finally {
      setNeteasePlaylistLoading(false);
    }
  };

  const handleNeteaseLoginSuccess = async (acc: NeteaseAccount) => {
    setNeteaseAccount(acc);
    showToast(`欢迎回来，${acc.nickname}`);
    const pls = await window.electronAPI?.neteaseGetUserPlaylists?.(acc.userId)?.catch(() => []);
    if (pls) setNeteasePlaylists(pls);
  };

  const handleLogoutNetease = async () => {
    await window.electronAPI?.neteaseLogout?.()?.catch(() => false);
    setNeteaseAccount(null);
    setNeteasePlaylists([]);
    if (view === 'netease_playlist' && !neteasePlaylistFromDiscover) {
      setView('netease_discover');
    }
    showToast('已退出网易云登录');
  };

  const modalTrack = modalPlaylistTrackId
    ? trackLookup.get(modalPlaylistTrackId) ?? null
    : null;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!isMiniMode) setIsDraggingOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingOver(false);
      }}
      onDrop={handleDrop}
      className="app-shell theme-aurora w-full h-full flex flex-col relative overflow-hidden border p-border"
    >
      {/* Aurora Gradient Mesh Layer */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div
          ref={auroraOrb1Ref}
          className="aurora-orb-a liquid-blob absolute -top-24 -left-20 w-96 h-96 blur-3xl opacity-45 transition-opacity duration-150"
          style={{ background: 'radial-gradient(circle, #6366f1, transparent 70%)' }}
        />
        <div
          className="aurora-orb-b liquid-blob absolute -bottom-28 right-10 w-[440px] h-[440px] blur-3xl opacity-40"
          style={{ background: 'radial-gradient(circle, #06b6d4, transparent 70%)' }}
        />
        <div
          className="liquid-blob absolute top-1/3 left-1/2 -translate-x-1/2 w-80 h-80 blur-3xl opacity-25"
          style={{ background: 'radial-gradient(circle, #ec4899, transparent 70%)' }}
        />
      </div>

      {isMiniMode ? (
        <MiniPlayer
          track={currentTrack}
          isPlaying={isPlaying}
          currentTime={currentTime}
          activeLyricText={activeLyricText}
          muted={muted}
          onTogglePlay={() => void togglePlay()}
          onPrev={() => stepTrack(-1)}
          onNext={() => stepTrack(1)}
          onSeek={(sec) => audioEngine.seek(sec)}
          onToggleMute={() => setMuted((m) => !m)}
          onToggleFavorite={handleToggleFavorite}
          onRestoreFull={() => void window.electronAPI?.setMiniMode(false)}
        />
      ) : (
        <>
          <div
            className={`flex-1 flex flex-col min-h-0 relative z-10 main-shell-recede ${
              isFullOpen ? 'receded' : ''
            }`}
          >
            <TitleBar
            isMaximized={isMaximized}
            disableDrag={isFullMounted}
            brandDotRef={brandDotRef}
            onImportFiles={() => void handleImportFiles()}
            onImportFolder={() => void handleImportFolder()}
            onToggleMini={() => void window.electronAPI?.setMiniMode(true)}
            onMinimize={() => void window.electronAPI?.minimizeWindow()}
            onMaximizeToggle={() => void window.electronAPI?.toggleMaximizeWindow()}
            onCloseToTray={() => void window.electronAPI?.closeToTray()}
          />

          <div className="flex-1 flex min-h-0 relative z-10 overflow-hidden">
            <Sidebar
              view={view}
              activePlaylistId={activePlaylistId}
              totalCount={tracks.length}
              favoriteCount={tracks.filter((t) => t.favorite).length}
              playlists={playlists}
              folders={folders}
              isScanning={isScanning}
              neteaseAccount={neteaseAccount}
              neteasePlaylists={neteasePlaylists}
              activeNeteasePlaylistId={activeNeteasePlaylist?.id ?? null}
              onSelectView={(nextView, plId) => {
                setView(nextView);
                setActivePlaylistId(plId ?? null);
                setFilterArtist(null);
                setFilterAlbum(null);
              }}
              onSelectNeteasePlaylist={(pl) => void handleOpenNeteasePlaylist(pl, false)}
              onCreatePlaylist={(name) => {
                setPlaylists((prev) => [
                  ...prev,
                  { id: `pl_${Date.now()}`, name, trackIds: [] },
                ]);
                showToast(`歌单「${name}」已创建`);
              }}
              onDeletePlaylist={(id) => {
                setPlaylists((prev) => prev.filter((p) => p.id !== id));
                if (activePlaylistId === id) {
                  setView('all');
                  setActivePlaylistId(null);
                }
                showToast('歌单已删除');
              }}
              onRescanFolders={() => void handleRescanFolders()}
              onOpenNeteaseAuth={(tab = 'qr') => setNeteaseAuthModal({ open: true, tab })}
              onLogoutNetease={() => void handleLogoutNetease()}
            />

            {view === 'netease_discover' || view === 'netease_playlist' ? (
              <NeteaseView
                view={view}
                account={neteaseAccount}
                activePlaylist={activeNeteasePlaylist}
                playlistTracks={neteasePlaylistTracks}
                playlistLoading={neteasePlaylistLoading}
                favoriteIds={favoriteIds}
                currentTrackId={currentTrack?.id ?? null}
                isPlaying={isPlaying}
                popFavId={popFavId}
                onOpenPlaylist={(pl, fromDiscover) =>
                  void handleOpenNeteasePlaylist(pl, fromDiscover)
                }
                onBackFromPlaylist={() => setView('netease_discover')}
                onPlayTrack={(track, queue) => void playTrack(track, queue)}
                onToggleFavorite={(track) => handleToggleFavorite(track)}
                onOpenAddPlaylist={handleOpenAddPlaylistTrack}
                onAppendToQueue={handleAppendToQueue}
                onOpenAuth={() => setNeteaseAuthModal({ open: true, tab: 'qr' })}
              />
            ) : (
              <TrackList
                view={view}
                allTracks={tracks}
                visibleTracks={visibleTracks}
                playlists={playlists}
                activePlaylistId={activePlaylistId}
                filterArtist={filterArtist}
                filterAlbum={filterAlbum}
                search={search}
                sort={sort}
                currentTrackId={currentTrack?.id ?? null}
                isPlaying={isPlaying}
                isDraggingOver={isDraggingOver}
                popFavId={popFavId}
                onSearchChange={setSearch}
                onSortChange={setSort}
                onBackFilter={() => {
                  setFilterArtist(null);
                  setFilterAlbum(null);
                }}
                onSelectArtist={setFilterArtist}
                onSelectAlbum={setFilterAlbum}
                onPlayTrack={(id, q) => void playTrackById(id, q)}
                onToggleFavorite={handleToggleFavorite}
                onOpenAddPlaylist={setModalPlaylistTrackId}
                onRemoveTrack={handleRemoveTrack}
              />
            )}

            <InspectorPanel
              tab={inspectorTab}
              track={currentTrack}
              lrcLines={lrcLines}
              activeLyricIndex={activeLyricIndex}
              vizMode={vizMode}
              eqEnabled={eqEnabled}
              eqGains={eqGains}
              eqPreset={eqPreset}
              queueTracks={queueTracks}
              auroraHaloRef={auroraHaloRef}
              spectrumCanvasRef={spectrumCanvasRef}
              onTabChange={setInspectorTab}
              onSeek={(sec) => audioEngine.seek(sec)}
              onImportLrcForCurrent={() => void handleImportLrcForCurrent()}
              onVizModeChange={setVizMode}
              onEqEnabledChange={setEqEnabled}
              onEqGainChange={(idx, val) => {
                setEqPreset('custom');
                setEqGains((prev) => prev.map((g, i) => (i === idx ? val : g)));
              }}
              onEqPresetSelect={(preset) => {
                setEqPreset(preset);
                setEqGains([...EQ_PRESETS[preset].gains]);
              }}
              onJumpQueue={(id) => void playTrackById(id)}
              onRemoveFromQueue={(id) =>
                setQueueIds((prev) => prev.filter((item) => item !== id))
              }
              onOpenFullPlayer={openFullPlayer}
            />
          </div>

          <PlayerBar
            track={currentTrack}
            isPlaying={isPlaying}
            currentTime={currentTime}
            volume={volume}
            muted={muted}
            playMode={playMode}
            popFavId={popFavId}
            barCoverRef={barCoverRef}
            miniSpectrumCanvasRef={miniSpectrumCanvasRef}
            onTogglePlay={() => void togglePlay()}
            onPrev={() => stepTrack(-1)}
            onNext={() => stepTrack(1)}
            onSeek={(sec) => audioEngine.seek(sec)}
            onVolumeChange={(v) => {
              setVolume(v);
              setMuted(v === 0);
            }}
            onToggleMute={() => setMuted((m) => !m)}
            onToggleFavorite={handleToggleFavorite}
            onCyclePlayMode={() => {
              const order: PlayMode[] = ['loop', 'shuffle', 'single'];
              setPlayMode((m) => order[(order.indexOf(m) + 1) % order.length]);
            }}
            onQuickEq={() => setInspectorTab('eq')}
            onOpenFullPlayer={openFullPlayer}
          />
          </div>

          {isFullMounted && (
            <FullscreenPlayer
              isOpen={isFullOpen}
              track={currentTrack}
              isPlaying={isPlaying}
              currentTime={currentTime}
              volume={volume}
              muted={muted}
              playMode={playMode}
              popFavId={popFavId}
              lrcLines={lrcLines}
              activeLyricIndex={activeLyricIndex}
              vizMode={vizMode}
              eqPreset={eqPreset}
              isOsFullScreen={isOsFullScreen}
              fullViewMode={fullViewMode}
              fullHaloRef={fullHaloRef}
              fullSpectrumCanvasRef={fullSpectrumCanvasRef}
              onClose={closeFullPlayer}
              onFullViewModeChange={setFullViewMode}
              onToggleOsFullScreen={() =>
                void window.electronAPI?.setFullScreen(!isOsFullScreen)
              }
              onTogglePlay={() => void togglePlay()}
              onPrev={() => stepTrack(-1)}
              onNext={() => stepTrack(1)}
              onSeek={(sec) => audioEngine.seek(sec)}
              onVolumeChange={(v) => {
                setVolume(v);
                setMuted(v === 0);
              }}
              onToggleMute={() => setMuted((m) => !m)}
              onToggleFavorite={handleToggleFavorite}
              onCyclePlayMode={() => {
                const order: PlayMode[] = ['loop', 'shuffle', 'single'];
                setPlayMode((m) => order[(order.indexOf(m) + 1) % order.length]);
              }}
              onVizModeChange={setVizMode}
              onEqPresetSelect={(preset) => {
                setEqPreset(preset);
                setEqGains([...EQ_PRESETS[preset].gains]);
              }}
              onImportLrcForCurrent={() => void handleImportLrcForCurrent()}
            />
          )}

          <PlaylistModal
            track={modalTrack}
            playlists={playlists}
            onAdd={handleAddToPlaylist}
            onClose={() => setModalPlaylistTrackId(null)}
          />
          <NeteaseAuthModal
            open={neteaseAuthModal.open}
            initialTab={neteaseAuthModal.tab}
            onClose={() => setNeteaseAuthModal((s) => ({ ...s, open: false }))}
            onLoginSuccess={(acc) => void handleNeteaseLoginSuccess(acc)}
            onConfigSaved={showToast}
          />
        </>
      )}

      {toast && (
        <div className="droplet-pop liquid-surface fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-3.5 py-2 rounded-xl border p-border p-surface text-xs font-medium pointer-events-none">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
