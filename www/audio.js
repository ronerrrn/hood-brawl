// Продвинутый аудио-движок на Web Audio API с мягким микшером, фильтрацией, SFX и музыкой
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.noiseBuffer = null;
    this.enabled = true;
    this.sfxEnabled = true;
    this.musicEnabled = true;
    this.volume = 0.7;
    // 100% громкости в интерфейсе соответствует 50% прежней максимальной громкости
    this.masterScale = 0.5;
    this.bgmPlaying = false;
    this.bgmTimer = null;
    this.loadSettings();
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

      // Мягкий компрессор предотвращает перегрузку при одновременных выстрелах
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(20, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.14, this.ctx.currentTime);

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

  getDestination() {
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
    } else if (window.game && window.game.isRunning && !this.bgmPlaying) {
      this.startMusic();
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
    } else if (window.game && window.game.isRunning) {
      this.startMusic();
    }
    this.saveSettings();
    return next;
  }

  // Плавный синтезированный тон с мягкой атакой (без щелчков) и опциональным lowpass-фильтром
  playTone(type, startFreq, endFreq, duration, gainVal, delay = 0, filterFreq = 0) {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx) return;
    const dest = this.getDestination();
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

  // Фильтрованный шумовой импульс для мягких хлопков, пара и ударов
  playNoiseBurst(duration, filterType, startFreq, endFreq, gainVal, delay = 0, q = 1.2) {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx || !this.noiseBuffer) return;
    const dest = this.getDestination();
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

  // Звук выстрела (тёплый, читаемый и сбалансированный с учётом дистанции)
  playShoot(type = 'default', volumeScale = 1.0) {
    if (!this.sfxEnabled) return;
    this.init();
    if (!this.ctx) return;
    const v = Math.max(0.01, Math.min(1.3, volumeScale));

    if (type === 'shotgun') {
      this.playNoiseBurst(0.13, 'lowpass', 1400, 260, 0.14 * v, 0, 0.9);
      this.playTone('triangle', 190, 48, 0.13, 0.13 * v, 0, 750);
    } else if (type === 'rocket') {
      this.playNoiseBurst(0.20, 'bandpass', 650, 1600, 0.10 * v, 0, 1.4);
      this.playTone('sine', 150, 320, 0.09, 0.10 * v, 0);
      this.playTone('triangle', 260, 68, 0.16, 0.09 * v, 0.06, 800);
    } else if (type === 'steam') {
      this.playNoiseBurst(0.15, 'bandpass', 2200, 900, 0.095 * v, 0, 1.1);
      this.playTone('sine', 420, 190, 0.11, 0.05 * v, 0);
    } else if (type === 'cleave') {
      this.playNoiseBurst(0.14, 'bandpass', 900, 320, 0.12 * v, 0, 1.2);
      this.playTone('triangle', 175, 52, 0.14, 0.12 * v, 0, 650);
    } else if (type === 'ricochet') {
      this.playTone('sine', 960, 580, 0.08, 0.08 * v, 0);
      this.playTone('sine', 1440, 880, 0.06, 0.035 * v, 0.01);
    } else if (type === 'poison') {
      this.playNoiseBurst(0.11, 'bandpass', 1100, 520, 0.075 * v, 0, 1.8);
      this.playTone('sine', 330, 185, 0.11, 0.075 * v, 0);
    } else if (type === 'lob') {
      this.playTone('sine', 210, 420, 0.11, 0.09 * v, 0);
      this.playNoiseBurst(0.08, 'lowpass', 700, 250, 0.05 * v, 0, 0.8);
    } else if (type === 'chain') {
      this.playTone('triangle', 620, 230, 0.09, 0.075 * v, 0, 1500);
      this.playNoiseBurst(0.07, 'highpass', 1800, 2600, 0.04 * v, 0, 1.0);
    } else {
      this.playTone('sine', 560, 150, 0.095, 0.09 * v, 0);
      this.playNoiseBurst(0.045, 'bandpass', 1600, 700, 0.04 * v, 0, 1.0);
    }
  }

  playHit() {
    this.playTone('triangle', 165, 48, 0.085, 0.16, 0, 600);
    this.playNoiseBurst(0.045, 'lowpass', 900, 280, 0.08, 0, 0.8);
  }

  playKill() {
    if (!this.sfxEnabled) return;
    this.playTone('triangle', 170, 58, 0.16, 0.16, 0, 700);
    this.playNoiseBurst(0.14, 'lowpass', 1200, 300, 0.10, 0, 0.9);
    this.playTone('sine', 523.25, 783.99, 0.18, 0.14, 0.04);
  }

  playDash() {
    this.playNoiseBurst(0.15, 'bandpass', 500, 1900, 0.09, 0, 1.4);
    this.playTone('sine', 240, 580, 0.15, 0.12, 0);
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

  startMusic() {
    if (!this.musicEnabled || this.bgmPlaying) return;
    this.init();
    if (!this.ctx) return;
    this.bgmPlaying = true;

    const bassline = [
      220, 0, 261.63, 0, 293.66, 311.13, 329.63, 0,
      293.66, 0, 261.63, 0, 246.94, 0, 220, 196
    ];
    const leadAccent = [
      0, 0, 523.25, 0, 0, 0, 659.25, 0,
      0, 0, 587.33, 0, 0, 493.88, 0, 0
    ];

    let noteIdx = 0;
    this.bgmTimer = setInterval(() => {
      if (!this.musicEnabled || !this.bgmPlaying || !this.ctx) return;
      const dest = this.getDestination();
      const step = noteIdx % bassline.length;
      const freq = bassline[step];
      const lead = leadAccent[step];
      noteIdx++;

      const now = this.ctx.currentTime;
      if (freq > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq / 2, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.05, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.17);
      }
      if (lead > 0) {
        const osc2 = this.ctx.createOscillator();
        const filter2 = this.ctx.createBiquadFilter();
        const gain2 = this.ctx.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(lead, now);
        filter2.type = 'lowpass';
        filter2.frequency.setValueAtTime(1200, now);
        gain2.gain.setValueAtTime(0.0001, now);
        gain2.gain.linearRampToValueAtTime(0.022, now + 0.008);
        gain2.gain.exponentialRampToValueAtTime(0.0008, now + 0.13);
        osc2.connect(filter2);
        filter2.connect(gain2);
        gain2.connect(dest);
        osc2.start(now);
        osc2.stop(now + 0.14);
      }
    }, 175);
  }

  stopMusic() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

window.sound = new SoundEngine();
