// Продвинутый аудио-движок на Web Audio API с отдельными шинами SFX/Музыки, динамическим саундтреком и эффектами
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.compressor = null;
    this.noiseBuffer = null;
    this.enabled = true;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.volume = 0.7;
    this.masterScale = 0.55;
    this.bgmPlaying = false;
    this.bgmTimer = null;
    this.musicMode = 'battle'; // 'lobby' | 'battle'
    this.musicIntense = false;
    this._stepIdx = 0;
    this._lastStepAt = 0;
    this.loadSettings();
    this.setupLifecycleHooks();
  }

  setupLifecycleHooks() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.ctx.suspend().catch(() => {});
        } else if (this.enabled) {
          this.ctx.resume().catch(() => {});
        }
      });
    }
    if (typeof window !== 'undefined') {
      const unlock = () => {
        this.init();
        if (this.musicEnabled && !this.bgmPlaying) {
          if (window.game && window.game.isRunning) this.startMusic('battle');
          else this.startMusic('lobby');
        }
      };
      window.addEventListener('pointerdown', unlock, { once: true, passive: true });
      window.addEventListener('keydown', unlock, { once: true, passive: true });
    }
  }

  loadSettings() {
    try {
      const saved = localStorage.getItem('brawl_bros_audio_v1');
      if (saved) {
        const data = JSON.parse(saved);
        if (typeof data.sfxEnabled === 'boolean') this.sfxEnabled = data.sfxEnabled;
        if (typeof data.musicEnabled === 'boolean') this.musicEnabled = data.musicEnabled;
        if (typeof data.volume === 'number') this.volume = Math.max(0, Math.min(1, data.volume));
        this.enabled = this.sfxEnabled || this.musicEnabled;
      }
    } catch (e) {}
  }

  saveSettings() {
    try {
      localStorage.setItem('brawl_bros_audio_v1', JSON.stringify({
        sfxEnabled: this.sfxEnabled,
        musicEnabled: this.musicEnabled,
        volume: this.volume
      }));
    } catch (e) {}
  }

  getEffectiveGain() {
    return this.volume * this.masterScale;
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      this.ctx = new AudioContext();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.getEffectiveGain(), this.ctx.currentTime);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(1.0, this.ctx.currentTime);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.65, this.ctx.currentTime);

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
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  createNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * 0.6);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  getDestination(bus = 'sfx') {
    if (bus === 'music' && this.musicGain) return this.musicGain;
    if (this.sfxGain) return this.sfxGain;
    return this.masterGain || (this.ctx && this.ctx.destination);
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, parseFloat(val) || 0));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.getEffectiveGain(), this.ctx.currentTime, 0.02);
    }
    this.saveSettings();
  }

  setSfx(state) {
    this.sfxEnabled = !!state;
    this.enabled = this.sfxEnabled || this.musicEnabled;
    this.saveSettings();
    return this.sfxEnabled;
  }

  setMusic(state) {
    this.musicEnabled = !!state;
    this.enabled = this.sfxEnabled || this.musicEnabled;
    if (!this.musicEnabled) {
      this.stopMusic();
    } else {
      const mode = (window.game && window.game.isRunning) ? 'battle' : 'lobby';
      this.startMusic(mode);
    }
    this.saveSettings();
    return this.musicEnabled;
  }

  toggle() {
    const next = !(this.sfxEnabled || this.musicEnabled);
    this.sfxEnabled = next;
    this.musicEnabled = next;
    this.enabled = next;
    if (!next) {
      this.stopMusic();
    } else {
      const mode = (window.game && window.game.isRunning) ? 'battle' : 'lobby';
      this.startMusic(mode);
    }
    this.saveSettings();
    return next;
  }

  setMusicIntensity(intense) {
    this.musicIntense = !!intense;
  }

  // Плавный синтезированный тон с мягкой атакой и опциональным lowpass-фильтром
  playTone(type, startFreq, endFreq, duration, gainVal, delay = 0, filterFreq = 0, bus = 'sfx') {
    if (bus === 'sfx' && !this.sfxEnabled) return;
    if (bus === 'music' && !this.musicEnabled) return;
    this.init();
    if (!this.ctx || this.ctx.state === 'suspended') return;
    const dest = this.getDestination(bus);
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
    osc.stop(now + duration + 0.015);
  }

  // Фильтрованный шумовой импульс
  playNoiseBurst(duration, filterType, startFreq, endFreq, gainVal, delay = 0, q = 1.2, bus = 'sfx') {
    if (bus === 'sfx' && !this.sfxEnabled) return;
    if (bus === 'music' && !this.musicEnabled) return;
    this.init();
    if (!this.ctx || !this.noiseBuffer || this.ctx.state === 'suspended') return;
    const dest = this.getDestination(bus);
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
    src.stop(now + duration + 0.015);
  }

  // Звук выстрела по типу оружия
  playShoot(type = 'default', volumeScale = 1.0) {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx) return;
    const v = Math.max(0.01, Math.min(1.3, volumeScale));

    if (type === 'shotgun') {
      this.playNoiseBurst(0.14, 'lowpass', 1500, 260, 0.15 * v, 0, 0.9);
      this.playTone('triangle', 195, 46, 0.14, 0.14 * v, 0, 750);
    } else if (type === 'rocket') {
      this.playNoiseBurst(0.22, 'bandpass', 650, 1750, 0.10 * v, 0, 1.4);
      this.playTone('sine', 150, 340, 0.09, 0.10 * v, 0);
      this.playTone('triangle', 260, 68, 0.17, 0.09 * v, 0.06, 800);
    } else if (type === 'steam') {
      this.playNoiseBurst(0.16, 'bandpass', 2400, 880, 0.10 * v, 0, 1.1);
      this.playTone('sine', 420, 190, 0.11, 0.05 * v, 0);
    } else if (type === 'cleave') {
      this.playNoiseBurst(0.14, 'bandpass', 950, 300, 0.12 * v, 0, 1.2);
      this.playTone('triangle', 180, 50, 0.14, 0.13 * v, 0, 650);
    } else if (type === 'ricochet') {
      this.playTone('sine', 980, 580, 0.08, 0.085 * v, 0);
      this.playTone('sine', 1480, 880, 0.06, 0.04 * v, 0.01);
    } else if (type === 'poison') {
      this.playNoiseBurst(0.11, 'bandpass', 1100, 520, 0.08 * v, 0, 1.8);
      this.playTone('sine', 340, 185, 0.11, 0.08 * v, 0);
    } else if (type === 'lob') {
      this.playTone('sine', 210, 440, 0.12, 0.095 * v, 0);
      this.playNoiseBurst(0.08, 'lowpass', 720, 260, 0.055 * v, 0, 0.8);
    } else if (type === 'chain') {
      this.playTone('triangle', 640, 230, 0.09, 0.08 * v, 0, 1500);
      this.playNoiseBurst(0.07, 'highpass', 1800, 2800, 0.045 * v, 0, 1.0);
    } else {
      this.playTone('sine', 560, 150, 0.095, 0.095 * v, 0);
      this.playNoiseBurst(0.045, 'bandpass', 1600, 700, 0.045 * v, 0, 1.0);
    }
  }

  playHit() {
    this.playTone('triangle', 185, 52, 0.085, 0.16, 0, 720);
    this.playNoiseBurst(0.045, 'lowpass', 950, 280, 0.08, 0, 0.8);
  }

  playShieldDeflect() {
    this.playTone('sine', 1240, 920, 0.09, 0.09, 0);
    this.playTone('triangle', 1860, 1480, 0.07, 0.05, 0.015, 3200);
  }

  playKill() {
    if (!this.sfxEnabled) return;
    this.playTone('triangle', 170, 58, 0.16, 0.16, 0, 700);
    this.playNoiseBurst(0.14, 'lowpass', 1200, 300, 0.10, 0, 0.9);
    this.playTone('sine', 523.25, 783.99, 0.18, 0.15, 0.04);
  }

  playDash() {
    this.playNoiseBurst(0.16, 'bandpass', 500, 2000, 0.10, 0, 1.4);
    this.playTone('sine', 240, 620, 0.16, 0.12, 0);
  }

  playJumpPad() {
    if (!this.sfxEnabled) return;
    this.playTone('sine', 220, 880, 0.24, 0.15, 0);
    this.playTone('triangle', 330, 1180, 0.22, 0.09, 0.02, 2400);
    this.playNoiseBurst(0.15, 'bandpass', 600, 2200, 0.06, 0, 1.2);
  }

  playHeal() {
    if (!this.sfxEnabled) return;
    this.playTone('sine', 587.33, 880, 0.14, 0.08, 0);
    this.playTone('sine', 783.99, 1174.66, 0.16, 0.07, 0.05);
  }

  playBushRustle() {
    this.playNoiseBurst(0.08, 'bandpass', 1800, 900, 0.035, 0, 1.4);
  }

  playTrapSnap() {
    this.playTone('triangle', 460, 120, 0.10, 0.15, 0, 1200);
    this.playNoiseBurst(0.07, 'bandpass', 1800, 600, 0.10, 0, 1.6);
  }

  playCountdown(isGo = false) {
    if (isGo) {
      this.playTone('triangle', 783.99, 1046.5, 0.24, 0.18, 0, 2200);
      this.playTone('sine', 1046.5, 1318.5, 0.24, 0.10, 0.04);
    } else {
      this.playTone('sine', 523.25, 440, 0.13, 0.14, 0);
    }
  }

  playShowdownAlert() {
    if (!this.sfxEnabled) return;
    this.playTone('triangle', 392.0, 587.33, 0.22, 0.15, 0, 2000);
    this.playTone('triangle', 587.33, 783.99, 0.30, 0.15, 0.12, 2400);
  }

  playClick() {
    this.playTone('sine', 640, 390, 0.042, 0.10, 0);
  }

  playCoin() {
    if (!this.sfxEnabled) return;
    this.playTone('sine', 987.77, 987.77, 0.11, 0.12, 0);
    this.playTone('sine', 1318.51, 1318.51, 0.15, 0.12, 0.055);
  }

  playQuestClaim() {
    if (!this.sfxEnabled) return;
    const notes = [587.33, 739.99, 880, 1174.66];
    notes.forEach((f, idx) => this.playTone('sine', f, f, 0.16, 0.14, idx * 0.055));
  }

  playLevelUp() {
    if (!this.sfxEnabled) return;
    const chord = [523.25, 659.25, 783.99, 1046.50, 1318.51];
    chord.forEach((f, idx) => this.playTone('triangle', f, f, 0.24, 0.14, idx * 0.05, 2600));
  }

  playSkinUnlock() {
    if (!this.sfxEnabled) return;
    const notes = [659.25, 830.61, 987.77, 1318.51];
    notes.forEach((f, idx) => this.playTone('sine', f, f * 1.01, 0.22, 0.12, idx * 0.05));
  }

  playBoxOpen() {
    if (!this.sfxEnabled) return;
    this.playTone('triangle', 190, 760, 0.26, 0.15, 0, 1800);
    this.playNoiseBurst(0.20, 'bandpass', 700, 2400, 0.07, 0.02, 1.5);
    setTimeout(() => this.playGemPickup(), 210);
  }

  playBoxBreak() {
    this.playTone('triangle', 145, 44, 0.15, 0.16, 0, 520);
    this.playNoiseBurst(0.13, 'bandpass', 950, 260, 0.14, 0, 1.1);
  }

  playGemPickup() {
    if (!this.sfxEnabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((f, idx) => this.playTone('sine', f, f, 0.12, 0.12, idx * 0.04));
  }

  playSuperReady() {
    this.playTone('sine', 440, 880, 0.18, 0.14, 0);
    this.playTone('triangle', 660, 1320, 0.16, 0.08, 0.04, 2400);
  }

  playSuperCast() {
    if (!this.sfxEnabled) return;
    this.playTone('triangle', 210, 620, 0.16, 0.16, 0, 1600);
    this.playTone('sine', 420, 120, 0.22, 0.14, 0.12);
    this.playNoiseBurst(0.24, 'bandpass', 600, 2000, 0.10, 0, 1.2);
  }

  playVictory() {
    if (!this.sfxEnabled) return;
    const melody = [
      { f: 523.25, t: 0.0 },
      { f: 523.25, t: 0.12 },
      { f: 523.25, t: 0.24 },
      { f: 659.25, t: 0.36 },
      { f: 783.99, t: 0.50 },
      { f: 1046.5, t: 0.70 }
    ];
    melody.forEach(item => this.playTone('triangle', item.f, item.f, 0.26, 0.16, item.t, 2400));
  }

  playDefeat() {
    if (!this.sfxEnabled) return;
    const notes = [
      { f: 392.0, t: 0.0 },
      { f: 349.23, t: 0.16 },
      { f: 311.13, t: 0.32 },
      { f: 261.63, t: 0.50 }
    ];
    notes.forEach(item => this.playTone('triangle', item.f, item.f * 0.94, 0.24, 0.14, item.t, 1200));
  }

  startLobbyMusic() {
    this.startMusic('lobby');
  }

  startMusic(mode = 'battle') {
    if (!this.musicEnabled) return;
    this.init();
    if (!this.ctx) return;

    if (this.bgmPlaying && this.musicMode === mode) return;
    this.stopMusic();

    this.musicMode = mode;
    this.bgmPlaying = true;
    this._stepIdx = 0;

    // 32-шаговые паттерны (2 такта по 16 шестнадцатых)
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
      if (this.ctx && this.ctx.state === 'running') {
        const step = this._stepIdx % 32;
        this._stepIdx++;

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
            const pitch = this.musicIntense ? l * 1.0 : l;
            this.playTone('triangle', pitch, pitch, 0.13, 0.028, 0, 1500, 'music');
            if (this.musicIntense) {
              this.playTone('sine', pitch * 2, pitch * 2, 0.09, 0.012, 0.02, 2200, 'music');
            }
          }
          // Ударная секция (kick / snare / hat)
          if (step % 4 === 0) {
            this.playTone('sine', 120, 44, 0.09, 0.06, 0, 0, 'music');
          }
          if (step % 8 === 4) {
            this.playNoiseBurst(0.08, 'bandpass', 1600, 750, 0.032, 0, 1.0, 'music');
          }
          if (this.musicIntense || step % 2 === 1) {
            this.playNoiseBurst(0.025, 'highpass', 6000, 7500, 0.013, 0, 1.0, 'music');
          }
        }
      }
      const intervalMs = this.musicMode === 'lobby' ? 210 : (this.musicIntense ? 132 : 155);
      this.bgmTimer = setTimeout(tick, intervalMs);
    };

    tick();
  }

  stopMusic() {
    this.bgmPlaying = false;
    this.musicIntense = false;
    if (this.bgmTimer) {
      clearTimeout(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

window.sound = new SoundEngine();
