import type { AttackType } from '../data';

const AUDIO_STORAGE_KEY = 'brawl_bros_audio_v1';

interface PersistedAudio {
  sfxEnabled?: boolean;
  musicEnabled?: boolean;
  volume?: number;
}

export type ShootSoundKind = AttackType | 'default';

/**
 * Procedural Web Audio API synthesizer with separate SFX/Music gain buses,
 * DynamicsCompressor protection, multi-track dynamic soundtrack,
 * Yandex Games ad mute/pause support, and first-gesture AudioContext unlock.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  sfxEnabled = true;
  musicEnabled = true;
  volume = 0.7;
  private readonly masterScale = 0.56;

  private bgmPlaying = false;
  private bgmTimer: number | null = null;
  private musicMode: 'lobby' | 'battle' = 'lobby';
  private musicIntense = false;
  private stepIdx = 0;

  private adMuted = false;
  private tabHidden = false;

  constructor() {
    this.loadSettings();
    this.setupLifecycleHooks();
  }

  private setupLifecycleHooks(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        this.tabHidden = document.hidden;
        this.syncContextState();
      });
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', () => {
        this.tabHidden = true;
        this.syncContextState();
      });
      window.addEventListener('pageshow', () => {
        this.tabHidden = false;
        this.syncContextState();
      });

      const unlock = () => {
        this.init();
        if (this.musicEnabled && !this.bgmPlaying && !this.adMuted && !this.tabHidden) {
          this.startMusic(this.musicMode);
        }
      };
      window.addEventListener('pointerdown', unlock, { once: true, passive: true });
      window.addEventListener('touchstart', unlock, { once: true, passive: true });
      window.addEventListener('keydown', unlock, { once: true, passive: true });
    }
  }

  /**
   * Called before/after Yandex Games fullscreen or rewarded ads to cleanly silence and suspend audio.
   */
  setAdMuted(muted: boolean): void {
    this.adMuted = muted;
    this.syncContextState();
  }

  private syncContextState(): void {
    if (!this.ctx || !this.masterGain) return;
    const shouldSilence = this.adMuted || this.tabHidden || (!this.sfxEnabled && !this.musicEnabled);
    if (shouldSilence) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.015);
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.masterGain.gain.setTargetAtTime(this.getEffectiveGain(), this.ctx.currentTime, 0.02);
    }
  }

  private getEffectiveGain(): number {
    if (this.adMuted || this.tabHidden) return 0.0001;
    return Math.max(0.0001, this.volume * this.masterScale);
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
      this.masterGain.gain.setValueAtTime(this.getEffectiveGain(), this.ctx.currentTime);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(1.0, this.ctx.currentTime);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.62, this.ctx.currentTime);

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(20, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.14, this.ctx.currentTime);

      this.sfxGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      this.createNoiseBuffer();
    }
    if (this.ctx && this.ctx.state === 'suspended' && !this.adMuted && !this.tabHidden) {
      this.ctx.resume().catch(() => {});
    }
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.65);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  setVolume(val: number): void {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx && !this.adMuted && !this.tabHidden) {
      this.masterGain.gain.setTargetAtTime(this.getEffectiveGain(), this.ctx.currentTime, 0.02);
    }
    this.saveSettings();
  }

  toggleSfx(): boolean {
    this.sfxEnabled = !this.sfxEnabled;
    this.saveSettings();
    this.syncContextState();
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
    this.syncContextState();
    return this.musicEnabled;
  }

  setMusicIntensity(intense: boolean): void {
    this.musicIntense = intense;
  }

  private playTone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    gainVal: number,
    delay = 0,
    filterFreq = 0,
    bus: 'sfx' | 'music' = 'sfx'
  ): void {
    if (this.adMuted || this.tabHidden) return;
    if (bus === 'sfx' && !this.sfxEnabled) return;
    if (bus === 'music' && !this.musicEnabled) return;
    this.init();
    if (!this.ctx || this.ctx.state !== 'running') return;
    const dest = bus === 'music' ? this.musicGain : this.sfxGain;
    if (!dest) return;

    const now = this.ctx.currentTime + delay;
    const attack = Math.min(0.008, duration * 0.2);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, startFreq), now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, gainVal), now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    if (filterFreq > 0) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(filterFreq, now);
      filter.Q.setValueAtTime(1.0, now);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(
    duration: number,
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    gainVal: number,
    delay = 0,
    q = 1.2,
    bus: 'sfx' | 'music' = 'sfx'
  ): void {
    if (this.adMuted || this.tabHidden) return;
    if (bus === 'sfx' && !this.sfxEnabled) return;
    if (bus === 'music' && !this.musicEnabled) return;
    this.init();
    if (!this.ctx || !this.noiseBuffer || this.ctx.state !== 'running') return;
    const dest = bus === 'music' ? this.musicGain : this.sfxGain;
    if (!dest) return;

    const now = this.ctx.currentTime + delay;
    const attack = Math.min(0.006, duration * 0.2);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(40, startFreq), now);
    if (endFreq !== startFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    filter.Q.setValueAtTime(q, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, gainVal), now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playShoot(type: ShootSoundKind = 'default', volumeScale = 1.0): void {
    if (!this.sfxEnabled || this.adMuted) return;
    const v = Math.max(0.01, Math.min(1.3, volumeScale));

    switch (type) {
      case 'shotgun':
        this.playNoiseBurst(0.14, 'lowpass', 1650, 260, 0.16 * v, 0, 0.9);
        this.playTone('triangle', 200, 44, 0.14, 0.15 * v, 0, 750);
        break;
      case 'triple':
        this.playTone('sine', 1320, 780, 0.075, 0.08 * v, 0);
        this.playTone('triangle', 1760, 1080, 0.065, 0.055 * v, 0.025, 2800);
        this.playNoiseBurst(0.04, 'highpass', 2400, 1400, 0.04 * v, 0, 1.2);
        break;
      case 'rocket':
        this.playNoiseBurst(0.22, 'bandpass', 650, 1800, 0.11 * v, 0, 1.4);
        this.playTone('sine', 150, 340, 0.09, 0.1 * v, 0);
        this.playTone('triangle', 260, 68, 0.17, 0.1 * v, 0.06, 800);
        break;
      case 'steam':
        this.playNoiseBurst(0.16, 'bandpass', 2500, 880, 0.11 * v, 0, 1.1);
        this.playTone('sine', 420, 190, 0.11, 0.055 * v, 0);
        break;
      case 'cleave':
        this.playNoiseBurst(0.14, 'bandpass', 950, 290, 0.13 * v, 0, 1.2);
        this.playTone('triangle', 185, 48, 0.14, 0.14 * v, 0, 650);
        break;
      case 'ricochet':
        this.playTone('sine', 1020, 600, 0.08, 0.09 * v, 0);
        this.playTone('sine', 1520, 920, 0.065, 0.045 * v, 0.01);
        break;
      case 'poison':
        this.playNoiseBurst(0.11, 'bandpass', 1150, 520, 0.085 * v, 0, 1.8);
        this.playTone('sine', 350, 185, 0.11, 0.085 * v, 0);
        break;
      case 'lob':
        this.playTone('sine', 210, 450, 0.12, 0.1 * v, 0);
        this.playNoiseBurst(0.08, 'lowpass', 720, 260, 0.06 * v, 0, 0.8);
        break;
      case 'chain':
        this.playTone('triangle', 680, 230, 0.09, 0.085 * v, 0, 1600);
        this.playNoiseBurst(0.075, 'highpass', 1900, 3000, 0.05 * v, 0, 1.0);
        break;
      default:
        this.playTone('sine', 560, 150, 0.095, 0.1 * v, 0);
        this.playNoiseBurst(0.045, 'bandpass', 1600, 700, 0.05 * v, 0, 1.0);
        break;
    }
  }

  playFire(): void {
    this.playShoot('default', 1.0);
  }

  playHit(isCrit = false): void {
    if (isCrit) {
      this.playTone('triangle', 240, 62, 0.1, 0.2, 0, 920);
      this.playTone('sine', 880, 1320, 0.09, 0.12, 0.01);
      this.playNoiseBurst(0.055, 'bandpass', 1500, 420, 0.1, 0, 1.0);
    } else {
      this.playTone('triangle', 185, 52, 0.085, 0.16, 0, 720);
      this.playNoiseBurst(0.045, 'lowpass', 950, 280, 0.08, 0, 0.8);
    }
  }

  playShieldDeflect(): void {
    this.playTone('sine', 1240, 920, 0.09, 0.09, 0);
    this.playTone('triangle', 1860, 1480, 0.07, 0.05, 0.015, 3200);
  }

  playKill(): void {
    this.playTone('triangle', 175, 56, 0.16, 0.17, 0, 700);
    this.playNoiseBurst(0.14, 'lowpass', 1250, 300, 0.11, 0, 0.9);
    this.playTone('sine', 523.25, 783.99, 0.18, 0.16, 0.04);
    this.playTone('sine', 783.99, 1046.5, 0.16, 0.1, 0.1);
  }

  playDash(): void {
    this.playNoiseBurst(0.16, 'bandpass', 500, 2000, 0.11, 0, 1.4);
    this.playTone('sine', 240, 640, 0.16, 0.13, 0);
  }

  playJumpPad(): void {
    this.playTone('sine', 220, 880, 0.24, 0.15, 0);
    this.playTone('triangle', 330, 1180, 0.22, 0.09, 0.02, 2400);
    this.playNoiseBurst(0.15, 'bandpass', 600, 2200, 0.06, 0, 1.2);
  }

  playHeal(): void {
    this.playTone('sine', 587.33, 880, 0.14, 0.08, 0);
    this.playTone('sine', 783.99, 1174.66, 0.16, 0.07, 0.05);
  }

  playBushRustle(): void {
    this.playNoiseBurst(0.08, 'bandpass', 1800, 900, 0.038, 0, 1.4);
  }

  playTrapSnap(): void {
    this.playTone('triangle', 460, 120, 0.1, 0.15, 0, 1200);
    this.playNoiseBurst(0.07, 'bandpass', 1800, 600, 0.1, 0, 1.6);
  }

  playCountdown(isGo = false): void {
    if (isGo) {
      this.playTone('triangle', 783.99, 1046.5, 0.24, 0.18, 0, 2200);
      this.playTone('sine', 1046.5, 1318.5, 0.24, 0.11, 0.04);
    } else {
      this.playTone('sine', 523.25, 440, 0.13, 0.14, 0);
    }
  }

  playShowdownAlert(): void {
    this.playTone('triangle', 392.0, 587.33, 0.22, 0.15, 0, 2000);
    this.playTone('triangle', 587.33, 783.99, 0.3, 0.15, 0.12, 2400);
  }

  playClick(): void {
    this.playTone('sine', 640, 390, 0.042, 0.1, 0);
  }

  playCoin(): void {
    this.playTone('sine', 987.77, 987.77, 0.11, 0.12, 0);
    this.playTone('sine', 1318.51, 1318.51, 0.15, 0.12, 0.055);
  }

  playQuestClaim(): void {
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((f, idx) => this.playTone('sine', f, f, 0.16, 0.14, idx * 0.055));
  }

  playUpgrade(): void {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((f, idx) => this.playTone('triangle', f, f, 0.24, 0.14, idx * 0.05, 2600));
  }

  playSkinUnlock(): void {
    const notes = [659.25, 830.61, 987.77, 1318.51];
    notes.forEach((f, idx) => this.playTone('sine', f, f * 1.01, 0.22, 0.12, idx * 0.05));
  }

  playBoxOpen(): void {
    this.playTone('triangle', 190, 760, 0.26, 0.15, 0, 1800);
    this.playNoiseBurst(0.2, 'bandpass', 700, 2400, 0.07, 0.02, 1.5);
    window.setTimeout(() => this.playGemPickup(), 210);
  }

  playBoxBreak(): void {
    this.playTone('triangle', 145, 44, 0.15, 0.16, 0, 520);
    this.playNoiseBurst(0.13, 'bandpass', 950, 260, 0.14, 0, 1.1);
  }

  playGemPickup(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => this.playTone('sine', f, f, 0.12, 0.12, idx * 0.04));
  }

  playSuperReady(): void {
    this.playTone('sine', 440, 880, 0.18, 0.14, 0);
    this.playTone('triangle', 660, 1320, 0.16, 0.08, 0.04, 2400);
  }

  playSuperCast(): void {
    this.playTone('triangle', 210, 620, 0.16, 0.16, 0, 1600);
    this.playTone('sine', 420, 120, 0.22, 0.14, 0.12);
    this.playNoiseBurst(0.24, 'bandpass', 600, 2000, 0.1, 0, 1.2);
  }

  playSuper(): void {
    this.playSuperCast();
  }

  playVictory(): void {
    const melody = [
      { f: 523.25, t: 0.0 },
      { f: 523.25, t: 0.12 },
      { f: 523.25, t: 0.24 },
      { f: 659.25, t: 0.36 },
      { f: 783.99, t: 0.5 },
      { f: 1046.5, t: 0.7 }
    ];
    melody.forEach((item) => this.playTone('triangle', item.f, item.f, 0.26, 0.16, item.t, 2400));
  }

  playDefeat(): void {
    const notes = [
      { f: 392.0, t: 0.0 },
      { f: 349.23, t: 0.16 },
      { f: 311.13, t: 0.32 },
      { f: 261.63, t: 0.5 }
    ];
    notes.forEach((item) => this.playTone('triangle', item.f, item.f * 0.94, 0.24, 0.14, item.t, 1200));
  }

  startMusic(mode: 'lobby' | 'battle'): void {
    this.musicMode = mode;
    if (!this.musicEnabled) return;
    this.init();
    if (!this.ctx) return;
    if (this.bgmPlaying && this.musicMode === mode) return;

    this.stopMusic();
    this.musicMode = mode;
    this.bgmPlaying = true;
    this.stepIdx = 0;

    const battleBass = [
      110, 0, 110, 0, 130.81, 0, 146.83, 164.81,
      146.83, 0, 130.81, 0, 123.47, 0, 98, 110,
      87.31, 0, 87.31, 0, 130.81, 0, 110, 0,
      98, 0, 110, 123.47, 130.81, 0, 164.81, 0
    ];
    const battleLead = [
      440, 0, 523.25, 0, 659.25, 0, 587.33, 523.25,
      440, 0, 0, 523.25, 493.88, 0, 392.0, 0,
      349.23, 0, 440, 0, 523.25, 0, 659.25, 0,
      587.33, 0, 659.25, 0, 783.99, 0, 659.25, 0
    ];
    const lobbyBass = [
      110, 0, 0, 110, 0, 0, 130.81, 0,
      98, 0, 0, 98, 0, 0, 146.83, 0,
      87.31, 0, 0, 87.31, 0, 0, 130.81, 0,
      98, 0, 110, 0, 123.47, 0, 164.81, 0
    ];
    const lobbyPad = [
      440, 0, 0, 0, 523.25, 0, 0, 0,
      392, 0, 0, 0, 493.88, 0, 0, 0,
      349.23, 0, 0, 0, 440, 0, 0, 0,
      392, 0, 0, 0, 659.25, 0, 0, 0
    ];

    const tick = () => {
      if (!this.musicEnabled || !this.bgmPlaying) return;
      if (!this.adMuted && !this.tabHidden && this.ctx && this.ctx.state === 'running') {
        const step = this.stepIdx % 32;
        this.stepIdx++;

        if (this.musicMode === 'lobby') {
          const b = lobbyBass[step];
          const pad = lobbyPad[step];
          if (b > 0) this.playTone('sine', b, b * 0.99, 0.22, 0.055, 0, 480, 'music');
          if (pad > 0) {
            this.playTone('triangle', pad, pad, 0.34, 0.022, 0, 1100, 'music');
            this.playTone('sine', pad * 1.5, pad * 1.5, 0.32, 0.012, 0.01, 1400, 'music');
          }
          if (step % 8 === 0) this.playTone('sine', 98, 42, 0.12, 0.045, 0, 0, 'music');
          if (step % 8 === 4) this.playNoiseBurst(0.06, 'bandpass', 1800, 900, 0.018, 0, 1.2, 'music');
          if (step % 2 === 1) this.playNoiseBurst(0.025, 'highpass', 5500, 6500, 0.009, 0, 1.0, 'music');
        } else {
          const b = battleBass[step];
          const l = battleLead[step];
          if (b > 0) this.playTone('triangle', b, b * 0.98, 0.15, 0.065, 0, 650, 'music');
          if (l > 0) {
            this.playTone('triangle', l, l, 0.13, 0.028, 0, 1500, 'music');
            if (this.musicIntense) {
              this.playTone('sine', l * 2, l * 2, 0.09, 0.013, 0.02, 2200, 'music');
            }
          }
          if (step % 4 === 0) this.playTone('sine', 120, 44, 0.09, 0.06, 0, 0, 'music');
          if (step % 8 === 4) this.playNoiseBurst(0.08, 'bandpass', 1600, 750, 0.032, 0, 1.0, 'music');
          if (this.musicIntense || step % 2 === 1) {
            this.playNoiseBurst(0.025, 'highpass', 6000, 7500, 0.013, 0, 1.0, 'music');
          }
        }
      }
      const intervalMs = this.musicMode === 'lobby' ? 210 : this.musicIntense ? 132 : 155;
      this.bgmTimer = window.setTimeout(tick, intervalMs);
    };

    tick();
  }

  stopMusic(): void {
    this.bgmPlaying = false;
    this.musicIntense = false;
    if (this.bgmTimer !== null) {
      window.clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}
