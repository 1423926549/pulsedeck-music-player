import type { EqPresetId, Track } from '../types/music';

export const EQ_BANDS = [
  { freq: 60, label: '60Hz', type: 'lowshelf' as BiquadFilterType },
  { freq: 230, label: '230Hz', type: 'peaking' as BiquadFilterType },
  { freq: 910, label: '910Hz', type: 'peaking' as BiquadFilterType },
  { freq: 3600, label: '3.6k', type: 'peaking' as BiquadFilterType },
  { freq: 14000, label: '14kHz', type: 'highshelf' as BiquadFilterType },
];

export const EQ_PRESETS: Record<Exclude<EqPresetId, 'custom'>, { label: string; gains: number[] }> = {
  flat: { label: '原声', gains: [0, 0, 0, 0, 0] },
  pop: { label: '流行', gains: [-1, 3, 5, 3, -1] },
  rock: { label: '摇滚', gains: [5, 2, -2, 3, 5] },
  bass: { label: '低音增强', gains: [8, 5, 0, -1, 0] },
  vocal: { label: '人声突出', gains: [-3, 1, 5, 4, 1] },
  electronic: { label: '电子律动', gains: [6, 3, 0, 4, 6] },
};

export interface AudioCallbacks {
  onTimeUpdate: (currentTime: number, duration?: number) => void;
  onEnded: () => void;
  onError: (message: string) => void;
}

class AudioEngine {
  private audioEl: HTMLAudioElement;
  private ctx: AudioContext | null = null;
  private eqInput: GainNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private mediaSourceConnected = false;

  private freqBuf = new Uint8Array(128);
  private waveBuf = new Uint8Array(128);

  private currentTrack: Track | null = null;
  private isPlayingState = false;
  private volume = 0.75;
  private muted = false;
  private eqEnabled = true;
  private eqGains = [0, 0, 0, 0, 0];

  private demoTime = 0;
  private demoTimer: number | null = null;
  private synthTimer: number | null = null;
  private synthStep = 0;
  private lastTickAt = 0;
  private callbacks: AudioCallbacks | null = null;

  constructor() {
    this.audioEl = new Audio();
    this.audioEl.crossOrigin = 'anonymous';
    this.audioEl.preload = 'metadata';

    this.audioEl.addEventListener('timeupdate', () => {
      if (this.currentTrack && !this.currentTrack.isDemo) {
        const dur = Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : undefined;
        this.callbacks?.onTimeUpdate(this.audioEl.currentTime, dur);
      }
    });

    this.audioEl.addEventListener('ended', () => {
      if (this.currentTrack && !this.currentTrack.isDemo) {
        this.callbacks?.onEnded();
      }
    });

    this.audioEl.addEventListener('error', () => {
      if (this.currentTrack && !this.currentTrack.isDemo) {
        this.isPlayingState = false;
        const msg =
          this.currentTrack.sourceId === 'netease'
            ? `无法播放「${this.currentTrack.title}」，音频流加载失败或链接已过期`
            : `无法播放「${this.currentTrack.title}」，请检查本地文件是否存在`;
        this.callbacks?.onError(msg);
      }
    });
  }

  public setCallbacks(cb: AudioCallbacks): void {
    this.callbacks = cb;
  }

  private ensurePipeline(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.eqInput = this.ctx.createGain();
    this.eqFilters = EQ_BANDS.map((band, idx) => {
      const filter = this.ctx!.createBiquadFilter();
      filter.type = band.type;
      filter.frequency.value = band.freq;
      filter.Q.value = 1.0;
      filter.gain.value = this.eqEnabled ? this.eqGains[idx] : 0;
      return filter;
    });

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.volume;

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.82;

    let node: AudioNode = this.eqInput;
    for (const f of this.eqFilters) {
      node.connect(f);
      node = f;
    }
    node.connect(this.masterGain);
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    if (!this.mediaSourceConnected) {
      try {
        const src = this.ctx.createMediaElementSource(this.audioEl);
        src.connect(this.eqInput);
        this.mediaSourceConnected = true;
      } catch {
        // Ignore if already attached
      }
    }
  }

  private updateGains(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, now, 0.02);
    }
    this.eqFilters.forEach((f, idx) => {
      f.gain.setTargetAtTime(this.eqEnabled ? this.eqGains[idx] : 0, now, 0.03);
    });
  }

  private playSynthNote(freq: number, durSec: number): void {
    if (!this.ctx || !this.eqInput || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overtone = this.ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2, now);
    overtone.gain.value = 0.28;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

    osc1.connect(gain);
    osc2.connect(overtone);
    overtone.connect(gain);
    gain.connect(this.eqInput);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durSec + 0.05);
    osc2.stop(now + durSec + 0.05);
  }

  private stopDemoEngine(): void {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.demoTimer !== null) {
      window.clearInterval(this.demoTimer);
      this.demoTimer = null;
    }
  }

  private startDemoEngine(track: Track): void {
    this.stopDemoEngine();
    const notes = track.synth?.notes ?? [261.63, 329.63, 392.0, 440.0];
    const bpm = track.synth?.bpm ?? 90;
    const stepMs = Math.round((60 / bpm) * 1000 * 0.5);

    this.playSynthNote(notes[this.synthStep % notes.length], (stepMs / 1000) * 1.4);
    this.synthStep++;

    this.synthTimer = window.setInterval(() => {
      if (!this.isPlayingState) return;
      const note = notes[this.synthStep % notes.length];
      if (this.synthStep % 4 === 0) {
        this.playSynthNote(note * 0.5, (stepMs / 1000) * 1.8);
      }
      this.playSynthNote(note, (stepMs / 1000) * 1.35);
      this.synthStep++;
    }, stepMs);

    this.lastTickAt = performance.now();
    this.demoTimer = window.setInterval(() => {
      if (!this.isPlayingState) return;
      const now = performance.now();
      const dt = (now - this.lastTickAt) / 1000;
      this.lastTickAt = now;
      this.demoTime += dt;
      if (this.demoTime >= track.duration) {
        this.demoTime = track.duration;
        this.callbacks?.onTimeUpdate(this.demoTime);
        this.callbacks?.onEnded();
      } else {
        this.callbacks?.onTimeUpdate(this.demoTime);
      }
    }, 100);
  }

  public async loadTrack(track: Track, autoPlay = true): Promise<void> {
    this.currentTrack = track;
    this.stopDemoEngine();
    this.audioEl.pause();
    this.demoTime = 0;

    if (!track.isDemo && track.audioUrl) {
      this.audioEl.src = track.audioUrl;
      this.audioEl.currentTime = 0;
    } else {
      this.audioEl.removeAttribute('src');
    }

    if (autoPlay) {
      await this.play();
    } else {
      this.isPlayingState = false;
    }
  }

  public async play(): Promise<void> {
    if (!this.currentTrack) return;
    this.ensurePipeline();
    this.updateGains();
    this.isPlayingState = true;

    if (!this.currentTrack.isDemo && this.currentTrack.audioUrl) {
      if (this.audioEl.src !== this.currentTrack.audioUrl) {
        this.audioEl.src = this.currentTrack.audioUrl;
      }
      try {
        await this.audioEl.play();
      } catch (err) {
        this.isPlayingState = false;
        if ((err as { name?: string })?.name !== 'AbortError') {
          this.callbacks?.onError(`无法播放「${this.currentTrack.title}」`);
        }
      }
    } else {
      this.startDemoEngine(this.currentTrack);
    }
  }

  public pause(): void {
    this.isPlayingState = false;
    this.stopDemoEngine();
    this.audioEl.pause();
  }

  public seek(sec: number): void {
    if (!this.currentTrack) return;
    const dur = this.currentTrack.duration || 0;
    const clamped = Math.max(0, Math.min(sec, dur));
    if (!this.currentTrack.isDemo) {
      this.audioEl.currentTime = clamped;
    } else {
      this.demoTime = clamped;
    }
    this.callbacks?.onTimeUpdate(clamped);
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
    this.updateGains();
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    this.updateGains();
  }

  public setEqEnabled(enabled: boolean): void {
    this.eqEnabled = enabled;
    this.updateGains();
  }

  public setEqGains(gains: number[]): void {
    this.eqGains = [...gains];
    this.updateGains();
  }

  public sampleVisualizer(): {
    freq: Uint8Array;
    wave: Uint8Array;
    bass: number;
    mid: number;
  } {
    const t = performance.now() * 0.002;
    if (this.analyser && this.isPlayingState) {
      if (this.freqBuf.length !== this.analyser.frequencyBinCount) {
        this.freqBuf = new Uint8Array(this.analyser.frequencyBinCount);
        this.waveBuf = new Uint8Array(this.analyser.frequencyBinCount);
      }
      this.analyser.getByteFrequencyData(this.freqBuf);
      this.analyser.getByteTimeDomainData(this.waveBuf);
    } else {
      for (let i = 0; i < this.freqBuf.length; i++) {
        this.freqBuf[i] = Math.round(14 + Math.sin(t + i * 0.25) * 9);
        this.waveBuf[i] = Math.round(128 + Math.sin(t * 1.3 + i * 0.18) * 5);
      }
    }

    let bassSum = 0;
    let midSum = 0;
    for (let i = 0; i < 10; i++) bassSum += this.freqBuf[i];
    for (let i = 10; i < 32; i++) midSum += this.freqBuf[i];

    return {
      freq: this.freqBuf,
      wave: this.waveBuf,
      bass: this.isPlayingState ? bassSum / (10 * 255) : 0.06,
      mid: this.isPlayingState ? midSum / (22 * 255) : 0.05,
    };
  }
}

export const audioEngine = new AudioEngine();
