import type { BrawlerConfig, BrawlerId, GameModeId } from '../data';

export type ProjectileVisualKind =
  | 'default'
  | 'pellet'
  | 'rocket'
  | 'coin'
  | 'razor'
  | 'tire'
  | 'syringe'
  | 'electric'
  | 'steam';

export interface MatchStats {
  damageDealt: number;
  boxesBroken: number;
  starsCollected: number;
  gemsCollected: number;
  kills: number;
  shotsFired: number;
  shotsHit: number;
  duration: number;
}

export interface ModeRuntimeState {
  gemMineTimer: number;
  blueGems: number;
  redGems: number;
  countdownTeam: number;
  countdownTimer: number;
  blitzTimer: number;
  poisonRadius: number;
  poisonMinRadius: number;
  poisonShrinkSpeed: number;
  showdownFinaleTriggered: boolean;
}

export interface JumpFlightState {
  startX: number;
  startZ: number;
  targetX: number;
  targetZ: number;
  age: number;
  duration: number;
  peakHeight: number;
}

export interface StatusEffects {
  stunTimer: number;
  silenceTimer: number;
  rootTimer: number;
  slowTimer: number;
  stealthTimer: number;
  steamAuraTimer: number;
  shieldTimer: number;
  poisonTicks: number;
}

export interface FighterRuntimeState {
  id: BrawlerId;
  config: BrawlerConfig;
  team: number;
  isBot: boolean;
  isDead: boolean;
  hp: number;
  maxHp: number;
  damage: number;
  ammo: number;
  maxAmmo: number;
  reloadTimer: number;
  reloadSpeed: number;
  superPoints: number;
  superRequirement: number;
  isSuperReady: boolean;
  powerCubes: number;
  kills: number;
  hitFlashTimer: number;
  statuses: StatusEffects;
}

export interface MatchEndPayload {
  mode: GameModeId;
  isVictory: boolean;
  rank: number;
  kills: number;
  cubesOrGems: number;
  quote: string;
  stats: MatchStats;
}

export interface CombatCallbacks {
  onKillFeed: (killer: string, victim: string) => void;
  onDamageVignette: (isPoison: boolean) => void;
  onMatchAlert: (text: string, durationMs?: number) => void;
  onScreenShake: (amount: number, worldX?: number, worldZ?: number, maxDist?: number) => void;
  onHitStop: (durationSec: number) => void;
  onFlashLight: (x: number, y: number, z: number, colorHex: number, intensity?: number, distance?: number, duration?: number) => void;
  onMatchEnd: (payload: MatchEndPayload) => void;
}
