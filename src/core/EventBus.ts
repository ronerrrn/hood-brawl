import type { BrawlerId, GameModeId } from '../data';
import type { MatchEndPayload } from '../combat/CombatTypes';
import type { QualityPreset, QualityProfile } from './QualityManager';

export type SceneMode = 'lobby' | 'battle';

export interface GameEventMap extends Record<string, unknown> {
  'scene:change': { from: SceneMode | null; to: SceneMode };
  'quality:change': { preset: QualityPreset; profile: QualityProfile };
  'brawler:select': { brawlerId: BrawlerId };
  'skin:select': { brawlerId: BrawlerId; skinId: string };
  'mode:select': { modeId: GameModeId };
  'player:stateChanged': void;
  'input:fire': { angle: number; worldX: number; worldZ: number; aimMag?: number; isTouch?: boolean };
  'input:quickFire': void;
  'input:super': void;
  'input:pause': void;
  'match:start': { modeId: GameModeId; brawlerId: BrawlerId; skinId: string };
  'match:end': MatchEndPayload;
  'battle:killFeed': { killer: string; victim: string };
  'battle:damageVignette': { isPoison: boolean };
  'battle:alert': { text: string; durationMs?: number };
  'toast:show': { message: string; icon?: string };
}

export type EventHandler<T> = (payload: T) => void;

/**
 * Typed publish/subscribe event bus used to decouple UI, Engine, and gameplay subsystems.
 */
export class EventBus<TEvents extends Record<string, unknown> = GameEventMap> {
  private readonly listeners = new Map<keyof TEvents, Set<EventHandler<never>>>();

  on<K extends keyof TEvents>(event: K, handler: EventHandler<TEvents[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler as EventHandler<never>);
    return () => this.off(event, handler);
  }

  once<K extends keyof TEvents>(event: K, handler: EventHandler<TEvents[K]>): () => void {
    const wrapper: EventHandler<TEvents[K]> = (payload) => {
      this.off(event, wrapper);
      handler(payload);
    };
    return this.on(event, wrapper);
  }

  off<K extends keyof TEvents>(event: K, handler: EventHandler<TEvents[K]>): void {
    const set = this.listeners.get(event);
    if (!set) return;
    set.delete(handler as EventHandler<never>);
    if (set.size === 0) {
      this.listeners.delete(event);
    }
  }

  emit<K extends keyof TEvents>(
    event: K,
    ...args: TEvents[K] extends void ? [] : [payload: TEvents[K]]
  ): void {
    const set = this.listeners.get(event);
    if (!set || set.size === 0) return;
    const payload = args[0] as TEvents[K];
    for (const handler of Array.from(set)) {
      (handler as EventHandler<TEvents[K]>)(payload);
    }
  }

  clear(event?: keyof TEvents): void {
    if (event !== undefined) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
  }
}
