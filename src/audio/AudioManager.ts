const AUDIO_STORAGE_KEY = 'brawl_bros_audio_v1';

interface PersistedAudio {
  sfxEnabled?: boolean;
  musicEnabled?: boolean;
  volume?: number;
}

/**
 * Web Audio API synthesizer with separate SFX and Music gain buses,
 * compressor protection, and visibility-change lifecycle management.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  sfxEnabled = true;
  musicEnabled = true;
  volume = 0.7;
  private readonly masterScale = 0.55;
  private bgmTimer: number | null = null;
  private musicMode: 'lobby' | 'battle' = 'lobby';
  private stepIdx = 0;

  constructor() {
    this.loadSettings();
    this.setupLifecycleHooks();
  }

  private setupLifecycleHooks(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.ctx.suspend().catch(() => {});
        } else if (this.sfxEnabled || this.musicEnabled) {
          this.ctx.resume().catch(() => {});
        }
      });
    }

    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.init();
        if (this.musicEnabled && this.bgmTimer === null) {
          this.startMusic(this.musicMode);
        }
      };
      window.addEventListener('pointerdown', unlock, { once: true, passive: true });
      window.addEventListener('keydown', unlock, { once: true, passive: true });
    }
  }

  private loadSettings(): void {
    try {
      const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw) as PersistedAudio;
      if (typeof data.sfxEnabled === 'boolean') this.sfxEnabled = data.sfxEnabled;
      if (typeof data.musicEnabled === 'boolean') this.musicEnabled = data.musicEnabled;
      if (typeof data.volume === 'number') this.volume = Math.max(0, Math.min(1, data.volume));
    } catch {
      // Ignore storage failures
    }
  }

  private saveSettings(): void {
    try {
      localStorage.setItem(
        AUDIO_STORAGE_KEY,
        JSON.stringify({
          sfxEnabled: this.sfxEnabled,
          musicEnabled: this.musicEnabled,
          volume: this.volume
        })
      );
    } catch {
      // Ignore storage failures
    }
  }

  init(): void {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume * this.masterScale, this.ctx.currentTime);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(1.0, this.ctx.currentTime);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.42, this.ctx.currentTime);

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(20, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setVolume(val: number): void {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * this.masterScale, this.ctx.currentTime, 0.02);
    }
    this.saveSettings();
  }

  toggleSfx(): boolean {
    this.sfxEnabled = !this.sfxEnabled;
    this.saveSettings();
    return this.sfxEnabled;
  }

  toggleMusic(): boolean {
    this.musicEnabled = !this.musicEnabled;
    this.saveSettings();
    if (!this.musicEnabled) {
      this.stopMusic();
    } else {
      this.init();
      this.startMusic(this.musicMode);
    }
    return this.musicEnabled;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.22,
    bus: 'sfx' | 'music' = 'sfx'
  ): void {
    if (bus === 'sfx' && !this.sfxEnabled) return;
    if (bus === 'music' && !this.musicEnabled) return;
    this.init();
    if (!this.ctx || !this.sfxGain || !this.musicGain) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(bus === 'sfx' ? this.sfxGain : this.musicGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick(): void {
    this.playTone(540, 680, 0.06, 'triangle', 0.14);
  }

  playCoin(): void {
    this.playTone(987, 1318, 0.12, 'sine', 0.18);
  }

  playUpgrade(): void {
    this.playTone(440, 880, 0.18, 'sawtooth', 0.16);
    window.setTimeout(() => this.playTone(660, 1320, 0.22, 'triangle', 0.18), 90);
  }

  playBoxOpen(): void {
    this.playTone(320, 740, 0.24, 'triangle', 0.2);
  }

  playQuestClaim(): void {
    this.playTone(587, 880, 0.15, 'triangle', 0.18);
  }

  playFire(): void {
    this.playTone(420, 140, 0.11, 'square', 0.14);
  }

  playSuper(): void {
    this.playTone(220, 780, 0.26, 'sawtooth', 0.2);
  }

  startMusic(mode: 'lobby' | 'battle'): void {
    this.musicMode = mode;
    if (!this.musicEnabled) return;
    this.stopMusic();

    const lobbyNotes = [220, 261.63, 329.63, 293.66, 220, 329.63, 392, 329.63];
    const battleNotes = [164.81, 196, 246.94, 220, 196, 246.94, 293.66, 261.63];
    const intervalMs = mode === 'battle' ? 240 : 380;

    this.bgmTimer = window.setInterval(() => {
      if (!this.musicEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const notes = this.musicMode === 'battle' ? battleNotes : lobbyNotes;
      const freq = notes[this.stepIdx % notes.length];
      this.stepIdx++;
      this.playTone(freq, freq * 0.99, intervalMs / 1200, 'triangle', 0.08, 'music');
    }, intervalMs);
  }

  stopMusic(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}
