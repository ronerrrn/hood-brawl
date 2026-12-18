export type PlatformLanguage = 'ru' | 'en';
export type PlatformDeviceType = 'desktop' | 'mobile' | 'tablet';

export interface AdResult {
  shown: boolean;
  rewarded?: boolean;
}

/**
 * Abstraction layer for platform SDK integration (Yandex Games SDK / Capacitor / Offline Web).
 */
export interface IPlatformService {
  readonly id: 'local' | 'yandex';
  init(): Promise<void>;
  ready(): void;
  gameplayStart(): void;
  gameplayStop(): void;
  getLanguage(): PlatformLanguage;
  getDeviceType(): PlatformDeviceType;
  saveCloudData(key: string, data: string): Promise<void>;
  loadCloudData(key: string): Promise<string | null>;
  showFullscreenAd(): Promise<AdResult>;
  showRewardedAd(): Promise<AdResult>;
  submitLeaderboardScore(boardName: string, score: number): Promise<void>;
  setAdStateHandler?(handler: (adOpen: boolean) => void): void;
}

interface YandexPlayerApi {
  setData(data: Record<string, string>, flush?: boolean): Promise<void>;
  getData(keys?: string[]): Promise<Record<string, string>>;
}

interface YandexSdkInstance {
  features?: {
    LoadingAPI?: { ready(): void };
    GameplayAPI?: { start(): void; stop(): void };
  };
  environment?: { i18n?: { lang?: string } };
  deviceInfo?: { type?: string };
  adv?: {
    showFullscreenAdv(opts?: { callbacks?: { onClose?: () => void; onError?: () => void } }): void;
    showRewardedVideo(opts?: {
      callbacks?: { onRewarded?: () => void; onClose?: () => void; onError?: () => void };
    }): void;
  };
  getPlayer(opts?: { scopes?: boolean }): Promise<YandexPlayerApi>;
  getLeaderboards(): Promise<{ setLeaderboardScore(name: string, score: number): Promise<void> }>;
}

declare global {
  interface Window {
    YaGames?: {
      init(): Promise<YandexSdkInstance>;
    };
  }
}

export class LocalPlatformService implements IPlatformService {
  readonly id = 'local' as const;

  async init(): Promise<void> {
    // No-op in standalone offline mode
  }

  ready(): void {}
  gameplayStart(): void {}
  gameplayStop(): void {}

  getLanguage(): PlatformLanguage {
    if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('en')) {
      return 'en';
    }
    return 'ru';
  }

  getDeviceType(): PlatformDeviceType {
    if (typeof window === 'undefined') return 'desktop';
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (!hasTouch) return 'desktop';
    return Math.min(window.innerWidth, window.innerHeight) >= 720 ? 'tablet' : 'mobile';
  }

  async saveCloudData(key: string, data: string): Promise<void> {
    try {
      localStorage.setItem(key, data);
    } catch {
      // Ignore storage quota errors
    }
  }

  async loadCloudData(key: string): Promise<string | null> {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  async showFullscreenAd(): Promise<AdResult> {
    return { shown: false };
  }

  async showRewardedAd(): Promise<AdResult> {
    return { shown: false, rewarded: false };
  }

  async submitLeaderboardScore(_boardName: string, _score: number): Promise<void> {}
}

/**
 * Typed Yandex Games SDK v2 adapter skeleton.
 * Automatically activates when `window.YaGames` is injected by Yandex hosting; zero external script tags required.
 */
export class YandexGamesPlatformService implements IPlatformService {
  readonly id = 'yandex' as const;
  private ysdk: YandexSdkInstance | null = null;
  private player: YandexPlayerApi | null = null;
  private readonly fallback = new LocalPlatformService();
  private adStateHandler: ((adOpen: boolean) => void) | null = null;

  setAdStateHandler(handler: (adOpen: boolean) => void): void {
    this.adStateHandler = handler;
  }

  async init(): Promise<void> {
    if (typeof window === 'undefined' || !window.YaGames) return;
    try {
      this.ysdk = await window.YaGames.init();
      this.player = await this.ysdk.getPlayer({ scopes: false }).catch(() => null);
    } catch {
      this.ysdk = null;
    }
  }

  ready(): void {
    this.ysdk?.features?.LoadingAPI?.ready();
  }

  gameplayStart(): void {
    this.ysdk?.features?.GameplayAPI?.start();
  }

  gameplayStop(): void {
    this.ysdk?.features?.GameplayAPI?.stop();
  }

  getLanguage(): PlatformLanguage {
    const lang = this.ysdk?.environment?.i18n?.lang;
    if (lang === 'en') return 'en';
    if (lang === 'ru') return 'ru';
    return this.fallback.getLanguage();
  }

  getDeviceType(): PlatformDeviceType {
    const t = this.ysdk?.deviceInfo?.type;
    if (t === 'mobile' || t === 'tablet' || t === 'desktop') return t;
    return this.fallback.getDeviceType();
  }

  async saveCloudData(key: string, data: string): Promise<void> {
    await this.fallback.saveCloudData(key, data);
    if (this.player) {
      await this.player.setData({ [key]: data }, true).catch(() => {});
    }
  }

  async loadCloudData(key: string): Promise<string | null> {
    if (this.player) {
      try {
        const res = await this.player.getData([key]);
        if (typeof res[key] === 'string') return res[key];
      } catch {
        // Fallback to localStorage
      }
    }
    return this.fallback.loadCloudData(key);
  }

  async showFullscreenAd(): Promise<AdResult> {
    if (!this.ysdk?.adv) return { shown: false };
    this.adStateHandler?.(true);
    return new Promise((resolve) => {
      this.ysdk!.adv!.showFullscreenAdv({
        callbacks: {
          onClose: () => {
            this.adStateHandler?.(false);
            resolve({ shown: true });
          },
          onError: () => {
            this.adStateHandler?.(false);
            resolve({ shown: false });
          }
        }
      });
    });
  }

  async showRewardedAd(): Promise<AdResult> {
    if (!this.ysdk?.adv) return { shown: false, rewarded: false };
    this.adStateHandler?.(true);
    return new Promise((resolve) => {
      let rewarded = false;
      this.ysdk!.adv!.showRewardedVideo({
        callbacks: {
          onRewarded: () => {
            rewarded = true;
          },
          onClose: () => {
            this.adStateHandler?.(false);
            resolve({ shown: true, rewarded });
          },
          onError: () => {
            this.adStateHandler?.(false);
            resolve({ shown: false, rewarded: false });
          }
        }
      });
    });
  }

  async submitLeaderboardScore(boardName: string, score: number): Promise<void> {
    if (!this.ysdk) return;
    try {
      const lb = await this.ysdk.getLeaderboards();
      await lb.setLeaderboardScore(boardName, Math.max(0, Math.round(score)));
    } catch {
      // Ignore leaderboard error
    }
  }
}

export function createPlatformService(): IPlatformService {
  if (typeof window !== 'undefined' && window.YaGames) {
    return new YandexGamesPlatformService();
  }
  return new LocalPlatformService();
}
