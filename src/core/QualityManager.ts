export type QualityPreset = 'high' | 'medium' | 'low';

export interface QualityProfile {
  readonly preset: QualityPreset;
  readonly label: string;
  readonly maxDpr: number;
  readonly shadows: boolean;
  readonly shadowMapSize: number;
  readonly contactShadows: boolean;
  readonly postFX: boolean;
  readonly bloomStrength: number;
  readonly bloomRadius: number;
  readonly bloomThreshold: number;
  readonly vignette: boolean;
  readonly colorGrade: boolean;
  readonly outlines: boolean;
  readonly particleScale: number;
  readonly msaaSamples: number;
}

export const QUALITY_PROFILES: Record<QualityPreset, QualityProfile> = {
  high: {
    preset: 'high',
    label: '✨ ВЫСОКАЯ',
    maxDpr: 2,
    shadows: true,
    shadowMapSize: 2048,
    contactShadows: false,
    postFX: true,
    bloomStrength: 0.44,
    bloomRadius: 0.36,
    bloomThreshold: 1.0,
    vignette: true,
    colorGrade: true,
    outlines: true,
    particleScale: 1.0,
    msaaSamples: 4
  },
  medium: {
    preset: 'medium',
    label: '⚡ СРЕДНЯЯ',
    maxDpr: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    contactShadows: false,
    postFX: true,
    bloomStrength: 0.25,
    bloomRadius: 0.26,
    bloomThreshold: 1.05,
    vignette: false,
    colorGrade: false,
    outlines: true,
    particleScale: 0.7,
    msaaSamples: 0
  },
  low: {
    preset: 'low',
    label: '🔋 НИЗКАЯ',
    maxDpr: 1,
    shadows: false,
    shadowMapSize: 0,
    contactShadows: true,
    postFX: false,
    bloomStrength: 0,
    bloomRadius: 0,
    bloomThreshold: 1.0,
    vignette: false,
    colorGrade: false,
    outlines: false,
    particleScale: 0.45,
    msaaSamples: 0
  }
};

const STORAGE_KEY_V2 = 'brawl_bros_settings_v2';
const STORAGE_KEY_V1 = 'brawl_bros_settings_v1';

interface PersistedSettings {
  quality?: QualityPreset;
  screenShake?: boolean;
  showFps?: boolean;
}

export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const hasCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const narrowViewport = window.innerWidth <= 960;
  const uaMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '');
  return uaMobile || (hasTouch && (hasCoarsePointer || narrowViewport));
}

export function detectDefaultQuality(): QualityPreset {
  if (!isMobileDevice()) return 'high';
  const nav = navigator as Navigator & { deviceMemory?: number };
  const lowCores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 2;
  const lowMem = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2;
  return lowCores || lowMem ? 'low' : 'medium';
}

export class QualityManager {
  private preset: QualityPreset;
  private screenShake = true;
  private showFps = false;
  private readonly listeners = new Set<(profile: QualityProfile) => void>();

  constructor() {
    this.preset = detectDefaultQuality();
    this.load();
  }

  private load(): void {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_V2) ?? localStorage.getItem(STORAGE_KEY_V1);
      if (!raw) return;
      const parsed = JSON.parse(raw) as PersistedSettings;
      if (parsed.quality === 'high' || parsed.quality === 'medium' || parsed.quality === 'low') {
        this.preset = parsed.quality;
      }
      if (typeof parsed.screenShake === 'boolean') {
        this.screenShake = parsed.screenShake;
      }
      if (typeof parsed.showFps === 'boolean') {
        this.showFps = parsed.showFps;
      }
    } catch {
      // Ignore corrupted localStorage values
    }
  }

  private save(): void {
    try {
      const payload: PersistedSettings = {
        quality: this.preset,
        screenShake: this.screenShake,
        showFps: this.showFps
      };
      localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }

  getPreset(): QualityPreset {
    return this.preset;
  }

  getProfile(): QualityProfile {
    return QUALITY_PROFILES[this.preset];
  }

  getEffectiveDpr(): number {
    const raw = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    return Math.min(raw, this.getProfile().maxDpr);
  }

  getScreenShake(): boolean {
    return this.screenShake;
  }

  setScreenShake(enabled: boolean): void {
    this.screenShake = enabled;
    this.save();
  }

  getShowFps(): boolean {
    return this.showFps;
  }

  setShowFps(enabled: boolean): void {
    this.showFps = enabled;
    this.save();
  }

  setPreset(preset: QualityPreset): void {
    if (this.preset === preset) return;
    this.preset = preset;
    this.save();
    const profile = this.getProfile();
    for (const cb of this.listeners) {
      cb(profile);
    }
  }

  cyclePreset(): QualityPreset {
    const order: readonly QualityPreset[] = ['high', 'medium', 'low'];
    const idx = order.indexOf(this.preset);
    const next = order[(idx + 1) % order.length];
    this.setPreset(next);
    return next;
  }

  subscribe(listener: (profile: QualityProfile) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
