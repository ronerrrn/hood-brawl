import type { BrawlerConfig, BrawlerId } from '../data';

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

export interface ProjectileConfig {
  ownerId: string;
  angle: number;
  damage: number;
  speed: number;
  range: number;
  radius: number;
  color: number;
  bouncesLeft?: number;
  blastRadius?: number;
}

export interface DamagePayload {
  amount: number;
  attackerId: string | null;
  targetId: string;
  isCritical?: boolean;
}

export interface ICombatSystem {
  update(dt: number): void;
  clear(): void;
}
