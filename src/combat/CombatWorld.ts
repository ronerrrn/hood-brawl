import * as THREE from 'three';
import {
  ARENA_HALF_SIZE,
  BOT_NAMES,
  BRAWLER_IDS,
  BRAWLERS,
  type BrawlerId,
  type GameModeId
} from '../data';
import {
  hasWallLineOfSight,
  isPointBlockedByWalls,
  type BuiltArena
} from '../arenas/ArenaBuilder';
import { computeAutoAimAngle } from '../core/InputManager';
import type { AudioManager } from '../audio/AudioManager';
import type { VfxManager } from '../vfx/VfxManager';
import { BotController, type BotWorldContext } from '../ai/BotController';
import {
  BoostPad3D,
  CrystalGem3D,
  GroundTrap3D,
  HealingZone3D,
  JumpPad3D,
  LootBox3D,
  PowerStar3D
} from './ArenaEntities';
import type { CombatCallbacks, MatchStats, ModeRuntimeState } from './CombatTypes';
import { Fighter } from './Fighter';
import { ProjectileSystem } from './ProjectileSystem';

export interface CombatStartOptions {
  mode: GameModeId;
  playerBrawlerId: BrawlerId;
  playerSkinId: string;
  playerLevel: number;
  playerName: string;
}

interface PendingSlam {
  owner: Fighter;
  angle: number;
  damage: number;
  fissureLen: number;
  fissureWidth: number;
  stunDuration: number;
  timer: number;
}

const TMP_MUZZLE = new THREE.Vector3();

/**
 * Master 3D combat simulation owning all fighters, pooled projectiles, arena props,
 * all 10 attacks/supers/star powers, 3 game modes, bot AI, and minimap rendering.
 */
export class CombatWorld {
  readonly mode: GameModeId;
  readonly scene: THREE.Scene;
  readonly arena: BuiltArena;
  readonly vfx: VfxManager;
  readonly audio: AudioManager;
  readonly callbacks: CombatCallbacks;

  readonly projectiles: ProjectileSystem;
  readonly fighters: Fighter[] = [];
  readonly bots: Array<{ fighter: Fighter; ai: BotController }> = [];
  player!: Fighter;

  readonly boxes: LootBox3D[] = [];
  readonly pickups: PowerStar3D[] = [];
  readonly gems: CrystalGem3D[] = [];
  readonly jumpPads: JumpPad3D[] = [];
  readonly boostPads: BoostPad3D[] = [];
  readonly traps: GroundTrap3D[] = [];
  readonly zones: HealingZone3D[] = [];
  private readonly pendingSlams: PendingSlam[] = [];

  readonly modeState: ModeRuntimeState;
  readonly stats: MatchStats;

  isGameOver = false;
  private endDelayTimer = -1;
  private pendingVictory = false;
  private pendingRank = 1;
  private respawnCrateTimer = 0;

  constructor(
    scene: THREE.Scene,
    arena: BuiltArena,
    vfx: VfxManager,
    audio: AudioManager,
    callbacks: CombatCallbacks,
    opts: CombatStartOptions
  ) {
    this.scene = scene;
    this.arena = arena;
    this.vfx = vfx;
    this.audio = audio;
    this.callbacks = callbacks;
    this.mode = opts.mode;

    this.projectiles = new ProjectileSystem(scene);

    this.modeState = {
      gemMineTimer: 2.0,
      blueGems: 0,
      redGems: 0,
      countdownTeam: 0,
      countdownTimer: 12.0,
      blitzTimer: 90.0,
      poisonRadius: 92,
      poisonMinRadius: 8,
      poisonShrinkSpeed: 1.35,
      showdownFinaleTriggered: false
    };

    this.stats = {
      damageDealt: 0,
      boxesBroken: 0,
      starsCollected: 0,
      gemsCollected: 0,
      kills: 0,
      shotsFired: 0,
      shotsHit: 0,
      duration: 0
    };

    // Spawn interactive arena objects at exact ARENA_LAYOUTS coordinates
    for (const b of arena.layout.boxes) {
      this.boxes.push(new LootBox3D(scene, b.x, b.z));
    }
    for (const jp of arena.layout.jumpPads) {
      this.jumpPads.push(new JumpPad3D(scene, jp.x, jp.z, jp.tx, jp.tz));
    }
    for (const bp of arena.layout.boostPads) {
      this.boostPads.push(new BoostPad3D(scene, bp.x, bp.z, bp.kind));
    }

    this.spawnParticipants(opts);
  }

  private spawnParticipants(opts: CombatStartOptions): void {
    const otherIds = BRAWLER_IDS.filter((id) => id !== opts.playerBrawlerId);
    const shuffled = [...otherIds].sort(() => Math.random() - 0.5);

    const pickBotSkin = (id: BrawlerId): string => {
      const skins = BRAWLERS[id].skins;
      if (skins.length <= 1 || Math.random() >= 0.35) return 'default';
      return skins[Math.floor(Math.random() * skins.length)].id;
    };

    const pickBotLevel = (): number =>
      Math.max(1, Math.min(11, opts.playerLevel - 1 + Math.floor(Math.random() * 2)));

    const addFighter = (
      uid: string,
      x: number,
      z: number,
      brawlerId: BrawlerId,
      skinId: string,
      level: number,
      name: string,
      isBot: boolean,
      team: number,
      shieldSec: number
    ): Fighter => {
      const f = new Fighter({
        uid,
        scene: this.scene,
        brawlerId,
        skinId,
        level,
        name,
        isBot,
        team,
        mode: this.mode,
        x,
        z
      });
      f.shieldTimer = shieldSec;
      this.fighters.push(f);
      if (isBot) {
        this.bots.push({ fighter: f, ai: new BotController() });
      }
      return f;
    };

    if (this.mode === 'gemgrab') {
      this.player = addFighter(
        'player',
        0,
        56,
        opts.playerBrawlerId,
        opts.playerSkinId,
        opts.playerLevel,
        opts.playerName,
        false,
        1,
        2.0
      );

      for (let i = 0; i < 2; i++) {
        const bid = shuffled[i % shuffled.length];
        const bx = i === 0 ? -14 : 14;
        const shortName = BRAWLERS[bid].name.split(' ')[0];
        addFighter(
          `ally_${i}`,
          bx,
          56,
          bid,
          pickBotSkin(bid),
          pickBotLevel(),
          `${BOT_NAMES[i]} [${shortName}]`,
          true,
          1,
          2.0
        );
      }

      for (let i = 0; i < 3; i++) {
        const bid = shuffled[(i + 2) % shuffled.length];
        const rx = (i - 1) * 14;
        const shortName = BRAWLERS[bid].name.split(' ')[0];
        addFighter(
          `enemy_${i}`,
          rx,
          -56,
          bid,
          pickBotSkin(bid),
          pickBotLevel(),
          `${BOT_NAMES[i + 3]} [${shortName}]`,
          true,
          2,
          2.0
        );
      }
    } else if (this.mode === 'blitz') {
      const sp = this.getRandomSpawn(38, 52);
      this.player = addFighter(
        'player',
        sp.x,
        sp.z,
        opts.playerBrawlerId,
        opts.playerSkinId,
        opts.playerLevel,
        opts.playerName,
        false,
        0,
        2.0
      );

      for (let i = 0; i < 5; i++) {
        const bSp = this.getRandomSpawn(36, 56);
        const bid = shuffled[i % shuffled.length];
        const shortName = BRAWLERS[bid].name.split(' ')[0];
        addFighter(
          `bot_${i}`,
          bSp.x,
          bSp.z,
          bid,
          pickBotSkin(bid),
          pickBotLevel(),
          `${BOT_NAMES[i]} [${shortName}]`,
          true,
          i + 1,
          2.0
        );
      }
    } else {
      // Showdown: 10 fighters
      const sp = this.getRandomSpawn(36, 58);
      this.player = addFighter(
        'player',
        sp.x,
        sp.z,
        opts.playerBrawlerId,
        opts.playerSkinId,
        opts.playerLevel,
        opts.playerName,
        false,
        0,
        1.8
      );

      for (let i = 0; i < 9; i++) {
        const bSp = this.getRandomSpawn(34, 62);
        const bid = shuffled[i % shuffled.length];
        const shortName = BRAWLERS[bid].name.split(' ')[0];
        addFighter(
          `bot_${i}`,
          bSp.x,
          bSp.z,
          bid,
          pickBotSkin(bid),
          pickBotLevel(),
          `${BOT_NAMES[i]} [${shortName}]`,
          true,
          i + 1,
          1.8
        );
      }
    }
  }

  getRandomSpawn(minR = 32, maxR = 58): { x: number; z: number } {
    for (let attempt = 0; attempt < 35; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = minR + Math.random() * (maxR - minR);
      const sx = Math.sin(angle) * dist;
      const sz = Math.cos(angle) * dist;
      if (!isPointBlockedByWalls(sx, sz, 2.4, this.arena.walls, this.arena.arenaHalf)) {
        return { x: sx, z: sz };
      }
    }
    return { x: 0, z: 46 };
  }

  getLivingCount(): number {
    let c = 0;
    for (let i = 0; i < this.fighters.length; i++) {
      if (!this.fighters[i].isDead) c++;
    }
    return c;
  }

  getBlitzStandings(): Fighter[] {
    return this.fighters
      .slice()
      .sort((a, b) => b.kills - a.kills || b.powerCubes - a.powerCubes);
  }

  // =========================================================
  // PLAYER INPUT ACTIONS (FIRE / AUTO-AIM QUICKFIRE / SUPER)
  // =========================================================
  playerFire(angle: number, lobDist?: number): void {
    if (this.player.isDead || this.player.jumpFly) return;
    this.player.aimAngle = angle;
    this.fireFighter(this.player, angle, lobDist);
  }

  playerQuickFire(): void {
    if (this.player.isDead || this.player.jumpFly) return;
    const px = this.player.mesh.position.x;
    const pz = this.player.mesh.position.z;
    const atkType = this.player.config.attackType;
    const range = this.player.bulletRange || 20;
    const bypassWalls = atkType === 'lob' || atkType === 'ricochet';

    const losFn = (x1: number, z1: number, x2: number, z2: number) =>
      hasWallLineOfSight(x1, z1, x2, z2, this.arena.walls);

    const enemyTargets = this.bots.map(({ fighter }) => ({
      x: fighter.mesh.position.x,
      z: fighter.mesh.position.z,
      radius: fighter.radius,
      isDead: fighter.isDead,
      team: fighter.team,
      stealthTimer: fighter.stealthTimer,
      isInBush: fighter.isInBush,
      poisonTicks: fighter.poisonTicks,
      revealTimer: fighter.revealTimer
    }));

    const enemyPick = computeAutoAimAngle(
      px,
      pz,
      enemyTargets,
      range,
      bypassWalls,
      losFn,
      this.mode === 'gemgrab' ? this.player.team : undefined
    );

    if (enemyPick) {
      this.player.aimAngle = enemyPick.angle;
      const dist = atkType === 'lob' ? Math.max(6, Math.min(range, enemyPick.dist)) : undefined;
      this.fireFighter(this.player, enemyPick.angle, dist);
      return;
    }

    const boxTargets = this.boxes.map((b) => ({
      x: b.x,
      z: b.z,
      radius: b.radius,
      isBroken: b.isBroken
    }));

    const boxPick = computeAutoAimAngle(px, pz, boxTargets, range, bypassWalls, losFn);
    if (boxPick) {
      this.player.aimAngle = boxPick.angle;
      const dist = atkType === 'lob' ? Math.max(6, Math.min(range, boxPick.dist)) : undefined;
      this.fireFighter(this.player, boxPick.angle, dist);
      return;
    }

    this.fireFighter(this.player, this.player.aimAngle);
  }

  playerCastSuper(angle: number): boolean {
    if (this.player.isDead || !this.player.isSuperReady || this.player.jumpFly) return false;
    this.player.aimAngle = angle;
    return this.castSuper(this.player, angle);
  }

  // =========================================================
  // ALL 10 PRIMARY ATTACKS
  // =========================================================
  fireFighter(f: Fighter, angle: number, overrideDist?: number): void {
    if (f.ammo < 1 || f.isDead || f.fireCooldown > 0 || f.jumpFly) return;
    if (f.stunTimer > 0 || f.silenceTimer > 0) return;

    f.ammo -= 1;
    f.fireCooldown = 0.22;
    f.revealTimer = 0.9;
    f.combatTimer = 2.6;
    f.aimAngle = angle;
    f.animator.triggerAttack(f.config.attackType);

    if (!f.isBot) {
      this.stats.shotsFired++;
    }

    // Distance-attenuated weapon SFX
    let soundVol = 1.0;
    if (f.isBot) {
      if (!this.player.isDead) {
        const d = Math.hypot(
          f.mesh.position.x - this.player.mesh.position.x,
          f.mesh.position.z - this.player.mesh.position.z
        );
        soundVol = d > 45 ? 0 : Math.max(0.08, 0.46 * (1 - d / 45));
      } else {
        soundVol = 0.25;
      }
    }
    if (soundVol > 0) {
      this.audio.playShoot(f.config.attackType, soundVol);
    }

    const muzzle = f.getMuzzlePos(TMP_MUZZLE);
    const sx = f.mesh.position.x;
    const sy = Math.max(1.0, muzzle.y);
    const sz = f.mesh.position.z;
    const type = f.config.attackType;

    if (
      type !== 'cleave' &&
      (!f.isBot ||
        Math.hypot(sx - this.player.mesh.position.x, sz - this.player.mesh.position.z) < 42)
    ) {
      this.vfx.spawnMuzzleFlash(sx, sy, sz, angle, f.config.color);
      if (!f.isBot) {
        this.callbacks.onFlashLight(sx, sy, sz, f.config.color, 2.2, 12, 0.14);
      }
    }

    let finalDamage = f.damage;
    let isAmbushCrit = false;
    if (f.stealthTimer > 0) {
      finalDamage = Math.round(f.damage * (BRAWLERS.senya.superStats.ambushDamageMult ?? 1.5));
      f.stealthTimer = 0;
      isAmbushCrit = true;
      this.vfx.spawnFloatingLabel(sx, 0, sz, '💥 ЗАСАДА +50%!', '#facc15', 'crit');
    }

    const spdBonus =
      f.config.id === 'kolyan' && f.hasStarPower ? (f.config.starPower.speedMult ?? 1.15) : 1.0;

    if (type === 'shotgun') {
      const pellets = 5;
      const spread = 0.55;
      for (let i = 0; i < pellets; i++) {
        const a = angle - spread / 2 + (spread / (pellets - 1)) * i;
        this.projectiles.spawn(
          {
            x: sx,
            y: 1.05,
            z: sz,
            angle: a,
            damage: finalDamage,
            speed: f.config.bulletSpeed,
            range: f.config.bulletRange,
            radius: f.config.bulletRadius,
            color: f.config.color,
            owner: f,
            isCrit: isAmbushCrit,
            visualKind: 'pellet'
          },
          this.player,
          this.mode
        );
      }
    } else if (type === 'triple') {
      const spread = 0.25;
      for (let i = -1; i <= 1; i++) {
        this.projectiles.spawn(
          {
            x: sx,
            y: 1.05,
            z: sz,
            angle: angle + i * spread,
            damage: finalDamage,
            speed: f.config.bulletSpeed,
            range: f.config.bulletRange,
            radius: f.config.bulletRadius,
            color: 0xfacc15,
            owner: f,
            isCrit: isAmbushCrit,
            visualKind: 'coin'
          },
          this.player,
          this.mode
        );
      }
    } else if (type === 'rocket') {
      this.projectiles.spawn(
        {
          x: sx,
          y: 1.1,
          z: sz,
          angle,
          damage: finalDamage,
          speed: f.config.bulletSpeed,
          range: f.config.bulletRange,
          radius: f.config.bulletRadius,
          color: 0xef4444,
          owner: f,
          isRocket: true,
          visualKind: 'rocket'
        },
        this.player,
        this.mode
      );
    } else if (type === 'steam') {
      const count = 5;
      const spread = 0.42;
      for (let i = 0; i < count; i++) {
        const a = angle - spread / 2 + (spread / (count - 1)) * i;
        this.projectiles.spawn(
          {
            x: sx,
            y: 1.05,
            z: sz,
            angle: a,
            damage: finalDamage,
            speed: f.config.bulletSpeed + (Math.random() - 0.5) * 4,
            range: f.config.bulletRange,
            radius: f.config.bulletRadius,
            color: 0x06b6d4,
            owner: f,
            isSteam: true,
            visualKind: 'steam'
          },
          this.player,
          this.mode
        );
      }
    } else if (type === 'cleave') {
      this.vfx.spawnSlashArc(sx, sz, angle, 0xd97706);
      const range = f.config.bulletRange || 9.2;
      const fov = 2.2;
      let hitEnemy = false;

      for (const t of this.fighters) {
        if (t === f || t.isDead || t.jumpFly) continue;
        if (this.mode === 'gemgrab' && t.team === f.team) continue;
        const dx = t.mesh.position.x - sx;
        const dz = t.mesh.position.z - sz;
        const d = Math.hypot(dx, dz);
        if (d <= range + t.radius) {
          const tAngle = Math.atan2(dx, dz);
          let diff = Math.abs(tAngle - angle);
          if (diff > Math.PI) diff = Math.PI * 2 - diff;
          if (diff < fov / 2) {
            this.damageFighter(t, finalDamage, f, 'удар ломиком', isAmbushCrit);
            this.vfx.spawnBurst(t.mesh.position.x, 1.1, t.mesh.position.z, 0xd97706, 8, 9);
            this.chargeFighterSuper(f, this.mode === 'blitz' ? 1.5 : 1);
            const kbForce = f.hasStarPower
              ? (f.config.starPower.knockbackForceWithSP ?? 26)
              : (f.config.starPower.knockbackForce ?? 20);
            t.vx = Math.sin(tAngle) * kbForce;
            t.vz = Math.cos(tAngle) * kbForce;
            t.knockbackTimer = 0.14;
            if (f.hasStarPower) {
              const healAmt = f.config.starPower.hitHeal ?? 220;
              f.hp = Math.min(f.maxHp, f.hp + healAmt);
              this.vfx.spawnFloatingLabel(sx, 0, sz, `+${healAmt} 💚`, '#4ade80', 'heal');
            }
            hitEnemy = true;
          }
        }
      }

      for (const box of this.boxes) {
        if (box.isBroken) continue;
        const dx = box.x - sx;
        const dz = box.z - sz;
        const d = Math.hypot(dx, dz);
        if (d <= range + box.radius) {
          const tAngle = Math.atan2(dx, dz);
          let diff = Math.abs(tAngle - angle);
          if (diff > Math.PI) diff = Math.PI * 2 - diff;
          if (diff < fov / 2) {
            this.damageBox(box, finalDamage, f);
          }
        }
      }

      if (hitEnemy && !f.isBot) {
        this.stats.shotsHit++;
        this.audio.playHit(isAmbushCrit);
      }
    } else if (type === 'ricochet') {
      this.projectiles.spawn(
        {
          x: sx,
          y: 1.05,
          z: sz,
          angle,
          damage: finalDamage,
          speed: f.config.bulletSpeed,
          range: f.config.bulletRange,
          radius: f.config.bulletRadius,
          color: 0xec4899,
          owner: f,
          bouncesLeft: 2,
          visualKind: 'razor'
        },
        this.player,
        this.mode
      );
    } else if (type === 'poison') {
      this.projectiles.spawn(
        {
          x: sx,
          y: 1.05,
          z: sz,
          angle,
          damage: finalDamage,
          speed: f.config.bulletSpeed,
          range: f.config.bulletRange,
          radius: f.config.bulletRadius,
          color: 0x10b981,
          owner: f,
          isPoison: true,
          visualKind: 'syringe'
        },
        this.player,
        this.mode
      );
    } else if (type === 'lob') {
      const lobRange = Math.max(6, Math.min(f.config.bulletRange, overrideDist ?? f.config.bulletRange * 0.75));
      this.projectiles.spawn(
        {
          x: sx,
          y: 1.05,
          z: sz,
          angle,
          damage: finalDamage,
          speed: f.config.bulletSpeed,
          range: lobRange,
          radius: f.config.bulletRadius,
          color: 0x84cc16,
          owner: f,
          isLob: true,
          visualKind: 'tire'
        },
        this.player,
        this.mode
      );
    } else if (type === 'chain') {
      this.projectiles.spawn(
        {
          x: sx,
          y: 1.05,
          z: sz,
          angle,
          damage: finalDamage,
          speed: f.config.bulletSpeed,
          range: f.config.bulletRange,
          radius: f.config.bulletRadius,
          color: 0x6366f1,
          owner: f,
          isChain: true,
          visualKind: 'electric'
        },
        this.player,
        this.mode
      );
    } else {
      // Kolyan single steel ball
      this.projectiles.spawn(
        {
          x: sx,
          y: 1.05,
          z: sz,
          angle,
          damage: finalDamage,
          speed: f.config.bulletSpeed * spdBonus,
          range: f.config.bulletRange,
          radius: f.config.bulletRadius,
          color: f.config.color,
          owner: f,
          visualKind: 'default'
        },
        this.player,
        this.mode
      );
    }
  }

  // =========================================================
  // ALL 10 SUPERS
  // =========================================================
  castSuper(f: Fighter, angle: number): boolean {
    if (!f.isSuperReady || f.isDead || f.jumpFly) return false;
    if (f.stunTimer > 0 || f.silenceTimer > 0) return false;

    f.isSuperReady = false;
    f.superPoints = 0;
    f.revealTimer = 1.0;
    f.combatTimer = 2.6;
    f.aimAngle = angle;
    f.animator.triggerSuper();

    const sx = f.mesh.position.x;
    const sz = f.mesh.position.z;

    if (!f.isBot) {
      this.audio.playSuperCast();
      this.callbacks.onHitStop(0.025);
    } else if (Math.hypot(sx - this.player.mesh.position.x, sz - this.player.mesh.position.z) < 42) {
      this.audio.playSuperCast();
    }

    this.vfx.spawnFloatingLabel(sx, 0, sz, '⚡ УЛЬТА!', '#facc15', 'status');

    const id = f.config.id;
    const mult = f.powerMult * (1 + f.powerCubes * 0.08);
    const ss = f.config.superStats;

    if (id === 'kolyan') {
      this.callbacks.onScreenShake(0.28, sx, sz, 36);
      this.callbacks.onFlashLight(sx, 1.4, sz, 0x38bdf8, 3.0, 16, 0.25);
      const bullets = ss.bullets ?? 8;
      const spread = ss.spread ?? 0.32;
      const dmg = Math.round((ss.damage ?? 430) * mult);
      const spd = f.hasStarPower ? (ss.speedWithSP ?? 55) : (ss.speed ?? 48);
      for (let i = 0; i < bullets; i++) {
        const a = angle - spread / 2 + (spread / (bullets - 1)) * i;
        this.projectiles.spawn(
          {
            x: sx,
            y: 1.05,
            z: sz,
            angle: a,
            damage: dmg,
            speed: spd,
            range: ss.range ?? 38,
            radius: ss.radius ?? 0.42,
            color: 0x38bdf8,
            owner: f,
            visualKind: 'default'
          },
          this.player,
          this.mode
        );
      }
    } else if (id === 'mishanya') {
      this.audio.playDash();
      this.callbacks.onScreenShake(0.32, sx, sz, 36);
      f.dashActive = true;
      f.dashTimer = ss.dashDuration ?? 0.42;
      f.dashSpeed = ss.dashSpeed ?? 48;
      f.dashDirX = Math.sin(angle);
      f.dashDirZ = Math.cos(angle);
      f.dashDamage = Math.round((ss.dashDamage ?? 1100) * mult);
      f.dashHitSet.clear();
      this.callbacks.onFlashLight(sx, 1.4, sz, 0xf97316, 3.0, 16, 0.3);
      this.vfx.spawnShockwave(sx, sz, 4.6, 0xf97316, 0.3);
      this.vfx.spawnSmokePuff(sx, 0.6, sz, 0xfdba74, 5, 1.0);
    } else if (id === 'senya') {
      f.stealthTimer = ss.stealthDuration ?? 4.0;
      this.callbacks.onFlashLight(sx, 1.4, sz, 0xa855f7, 2.8, 14, 0.3);
      this.vfx.spawnSmokePuff(sx, 0.9, sz, 0xa855f7, 8, 1.25);
      this.vfx.spawnBurst(sx, 1.2, sz, 0xa855f7, 14, 10);
      this.vfx.spawnShockwave(sx, sz, 4.2, 0xa855f7, 0.35);
      this.vfx.spawnFloatingLabel(sx, 0, sz, '💨 СКРЫТНОСТЬ +35%', '#a855f7', 'status');
    } else if (id === 'don') {
      this.callbacks.onScreenShake(0.4, sx, sz, 42);
      this.callbacks.onFlashLight(sx, 1.4, sz, 0xfacc15, 3.2, 18, 0.28);
      const dmg = Math.round((ss.damage ?? 850) * mult);
      const rockets = ss.rockets ?? 6;
      for (let i = 0; i < rockets; i++) {
        const offsetAngle = angle - 0.45 + (0.9 / (rockets - 1)) * i;
        this.projectiles.spawn(
          {
            x: sx,
            y: 1.1,
            z: sz,
            angle: offsetAngle,
            damage: dmg,
            speed: ss.speed ?? 26,
            range: ss.range ?? 32,
            radius: ss.radius ?? 0.6,
            color: 0xfde047,
            owner: f,
            isRocket: true,
            visualKind: 'rocket'
          },
          this.player,
          this.mode
        );
      }
    } else if (id === 'vasya') {
      this.callbacks.onScreenShake(0.36, sx, sz, 40);
      this.callbacks.onFlashLight(sx, 1.4, sz, 0x06b6d4, 3.0, 16, 0.3);
      f.steamAuraTimer = f.hasStarPower ? (ss.auraDurationWithSP ?? 4.7) : (ss.auraDuration ?? 3.5);
      const dmg = Math.round((ss.damage ?? 420) * mult);
      const jets = ss.jets ?? 14;
      for (let i = 0; i < jets; i++) {
        const a = (i / jets) * Math.PI * 2;
        this.projectiles.spawn(
          {
            x: sx,
            y: 1.05,
            z: sz,
            angle: a,
            damage: dmg,
            speed: ss.speed ?? 32,
            range: ss.range ?? 22,
            radius: ss.radius ?? 0.6,
            color: 0x06b6d4,
            owner: f,
            isSteam: true,
            visualKind: 'steam'
          },
          this.player,
          this.mode
        );
      }
      this.vfx.spawnSmokePuff(sx, 1.0, sz, 0xbae6fd, 8, 1.3);
      this.vfx.spawnShockwave(sx, sz, 7.2, 0x06b6d4, 0.4);
      this.vfx.spawnFloatingLabel(sx, 0, sz, '🌪️ ЧАЙНАЯ БУРЯ!', '#06b6d4', 'status');
    } else if (id === 'zurab') {
      this.audio.playDash();
      f.vx = Math.sin(angle) * (ss.dashSpeed ?? 32);
      f.vz = Math.cos(angle) * (ss.dashSpeed ?? 32);
      f.knockbackTimer = 0.18;
      this.pendingSlams.push({
        owner: f,
        angle,
        damage: Math.round((ss.damage ?? 900) * mult),
        fissureLen: ss.fissureLength ?? 18,
        fissureWidth: ss.fissureWidth ?? 3.8,
        stunDuration: ss.stunDuration ?? 1.0,
        timer: 0.19
      });
    } else if (id === 'lyuska') {
      this.callbacks.onScreenShake(0.3, sx, sz, 36);
      this.callbacks.onFlashLight(sx, 1.4, sz, 0xec4899, 3.0, 16, 0.28);
      const dmg = Math.round((ss.damage ?? 660) * mult);
      const blades = ss.blades ?? 6;
      for (let i = 0; i < blades; i++) {
        const a = angle - 0.4 + (0.8 / (blades - 1)) * i;
        this.projectiles.spawn(
          {
            x: sx,
            y: 1.05,
            z: sz,
            angle: a,
            damage: dmg,
            speed: ss.speed ?? 46,
            range: ss.range ?? 36,
            radius: ss.radius ?? 0.4,
            color: 0xec4899,
            owner: f,
            bouncesLeft: ss.bounces ?? 3,
            visualKind: 'razor'
          },
          this.player,
          this.mode
        );
      }
      this.vfx.spawnFloatingLabel(sx, 0, sz, '✨ КАЛЕЙДОСКОП!', '#ec4899', 'status');
    } else if (id === 'fedya') {
      this.callbacks.onScreenShake(0.2, sx, sz, 30);
      this.callbacks.onFlashLight(sx, 1.4, sz, 0x10b981, 2.8, 16, 0.35);
      this.zones.push(new HealingZone3D(this.scene, sx, sz, f.uid, f.team, f.powerMult));
      this.vfx.spawnPoisonBubbles(sx, 0.5, sz, 10);
      this.vfx.spawnFloatingLabel(sx, 0, sz, '🧪 ПАНАЦЕЯ!', '#10b981', 'status');
    } else if (id === 'zhora') {
      this.callbacks.onScreenShake(0.26, sx, sz, 34);
      this.callbacks.onFlashLight(sx, 1.4, sz, 0x84cc16, 2.6, 14, 0.28);
      const trapDmg = Math.round((ss.trapDamage ?? 1000) * mult);
      const count = f.hasStarPower ? (ss.trapsWithSP ?? 4) : (ss.traps ?? 3);
      const half = (count - 1) / 2;
      const lim = ARENA_HALF_SIZE - 4;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - half) * 0.34;
        const tx = Math.max(-lim, Math.min(lim, sx + Math.sin(a) * 7.5));
        const tz = Math.max(-lim, Math.min(lim, sz + Math.cos(a) * 7.5));
        this.traps.push(new GroundTrap3D(this.scene, tx, tz, f.uid, f.team, trapDmg));
      }
      if (f.hasStarPower) {
        f.speedBoostTimer = Math.max(f.speedBoostTimer, ss.speedBoostDurationWithSP ?? 2.5);
      }
      this.vfx.spawnFloatingLabel(sx, 0, sz, '🪤 ШИПЫ РАЗЛОЖЕНЫ!', '#84cc16', 'status');
    } else if (id === 'arkasha') {
      const empRadius = ss.empRadius ?? 14;
      const dmg = Math.round((ss.empDamage ?? 750) * mult);
      const silDur = ss.silenceDuration ?? 3.0;
      for (const t of this.fighters) {
        if (t === f || t.isDead || t.jumpFly) continue;
        if (this.mode === 'gemgrab' && t.team === f.team) continue;
        if (Math.hypot(sx - t.mesh.position.x, sz - t.mesh.position.z) <= empRadius) {
          this.damageFighter(t, dmg, f, 'глушилка ЭМИ');
          t.silenceTimer = Math.max(t.silenceTimer, silDur);
          this.vfx.spawnFloatingLabel(t.mesh.position.x, 0, t.mesh.position.z, '🔇 ГЛУШИЛКА!', '#6366f1', 'status');
          this.vfx.spawnChainLightning(sx, sz, t.mesh.position.x, t.mesh.position.z);
          this.vfx.spawnBurst(t.mesh.position.x, 1.2, t.mesh.position.z, 0x6366f1, 10, 10);
        }
      }
      this.callbacks.onFlashLight(sx, 1.6, sz, 0x6366f1, 4.4, 22, 0.38);
      this.vfx.spawnShockwave(sx, sz, empRadius, 0x6366f1, 0.45);
      this.callbacks.onScreenShake(0.5, sx, sz, 44);
      this.vfx.spawnFloatingLabel(sx, 0, sz, '📡 ЭФИР ЗАГЛУШЕН!', '#6366f1', 'status');
    }

    return true;
  }

  // =========================================================
  // DAMAGE, EXPLOSIONS, CHAIN LIGHTNING & KILLS
  // =========================================================
  private chargeFighterSuper(f: Fighter, amount: number): void {
    const justReady = f.chargeSuper(amount);
    if (justReady) {
      if (!f.isBot) this.audio.playSuperReady();
      this.vfx.spawnFloatingLabel(f.mesh.position.x, 0, f.mesh.position.z, '⚡ УЛЬТА ГОТОВА!', '#facc15', 'status');
    }
  }

  private damageBox(box: LootBox3D, amount: number, attacker: Fighter | null): void {
    if (box.isBroken) return;
    const broke = box.applyDamage(amount);
    this.vfx.spawnFloatingLabel(box.x, 0.2, box.z, `-${Math.round(amount)}`, '#fbbf24', 'crate');
    if (broke) {
      this.audio.playBoxBreak();
      if (attacker === this.player) {
        this.stats.boxesBroken++;
      }
      this.callbacks.onFlashLight(box.x, 1.2, box.z, 0xfacc15, 2.6, 14, 0.22);
      this.vfx.spawnShockwave(box.x, box.z, 3.8, 0xfacc15, 0.28);
      this.vfx.spawnBurst(box.x, 1.2, box.z, 0xca8a04, 16, 11);
      this.vfx.spawnSmokePuff(box.x, 1.0, box.z, 0xfde68a, 4, 0.9);
      this.pickups.push(new PowerStar3D(this.scene, box.x, box.z));
    }
  }

  private damageFighter(
    target: Fighter,
    amount: number,
    attacker: Fighter | null,
    reason = 'удар',
    isCrit = false
  ): void {
    if (target.isDead || target.shieldTimer > 0) return;

    let finalAmt = amount;
    if (
      target.config.id === 'mishanya' &&
      target.hasStarPower &&
      target.hp < target.maxHp * (target.config.starPower.hpThreshold ?? 0.45)
    ) {
      finalAmt = Math.round(finalAmt * (target.config.starPower.damageTakenMult ?? 0.78));
    }

    target.hp -= finalAmt;
    target.revealTimer = Math.max(target.revealTimer, 0.8);
    target.combatTimer = 2.6;

    if (attacker === this.player && target !== this.player) {
      this.stats.damageDealt += Math.round(finalAmt);
    }

    const isPoison = reason === 'яд зелёнки' || reason === 'дым' || reason === 'панацея';
    if (target === this.player) {
      this.callbacks.onDamageVignette(isPoison);
    }

    // Trigger Stage 2 squash-stretch + hitFlash!
    const impX = attacker ? target.mesh.position.x - attacker.mesh.position.x : 0;
    const impZ = attacker ? target.mesh.position.z - attacker.mesh.position.z : -1;
    target.animator.triggerHit(impX, impZ);

    const rounded = Math.round(finalAmt);
    if (isPoison) {
      this.vfx.spawnFloatingLabel(target.mesh.position.x, 0, target.mesh.position.z, `-${rounded}`, '#c084fc', 'poison');
    } else if (isCrit) {
      this.vfx.spawnFloatingLabel(target.mesh.position.x, 0, target.mesh.position.z, `-${rounded}!`, '#facc15', 'crit');
      if (attacker === this.player) {
        this.callbacks.onHitStop(0.022);
      }
    } else {
      this.vfx.spawnFloatingLabel(target.mesh.position.x, 0, target.mesh.position.z, `-${rounded}`, '#ff5252', 'damage');
    }

    if (target.hp <= 0) {
      target.hp = 0;
      target.isDead = true;
      target.dashActive = false;
      target.jumpFly = null;
      target.mesh.visible = false;
      target.respawnTimer = this.mode === 'gemgrab' ? 4.0 : 3.0;

      // Drop gems in Gem Grab
      if (this.mode === 'gemgrab' && target.carriedGems > 0) {
        for (let g = 0; g < target.carriedGems; g++) {
          const ox = (Math.random() - 0.5) * 4.5;
          const oz = (Math.random() - 0.5) * 4.5;
          this.gems.push(new CrystalGem3D(this.scene, target.mesh.position.x + ox, target.mesh.position.z + oz));
        }
        target.carriedGems = 0;
      }

      // Drop power stars in Showdown / Blitz
      if (this.mode !== 'gemgrab') {
        const dropCount = Math.max(1, Math.min(5, target.powerCubes));
        for (let i = 0; i < dropCount; i++) {
          const ox = (Math.random() - 0.5) * 3.5;
          const oz = (Math.random() - 0.5) * 3.5;
          this.pickups.push(new PowerStar3D(this.scene, target.mesh.position.x + ox, target.mesh.position.z + oz));
        }
      }

      this.vfx.spawnShockwave(target.mesh.position.x, target.mesh.position.z, 4.8, 0xef4444, 0.36);
      this.vfx.spawnBurst(target.mesh.position.x, 1.2, target.mesh.position.z, 0xfacc15, 16, 13);
      this.vfx.spawnSmokePuff(target.mesh.position.x, 1.0, target.mesh.position.z, 0xfecaca, 6, 1.2);
      this.callbacks.onFlashLight(target.mesh.position.x, 1.4, target.mesh.position.z, 0xef4444, 3.6, 18, 0.28);

      if (attacker) {
        attacker.kills++;
        if (attacker.config.id === 'senya' && attacker.hasStarPower && !attacker.isDead) {
          const heal = attacker.config.starPower.killHeal ?? 800;
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
          attacker.speedBoostTimer = Math.max(
            attacker.speedBoostTimer,
            attacker.config.starPower.killSpeedBoostDuration ?? 2.5
          );
          this.vfx.spawnFloatingLabel(
            attacker.mesh.position.x,
            0,
            attacker.mesh.position.z,
            `💨 +${heal} HP!`,
            '#4ade80',
            'heal'
          );
        }
        if (attacker === this.player) {
          this.stats.kills++;
          this.callbacks.onScreenShake(0.5);
          this.callbacks.onHitStop(0.03);
          this.audio.playKill();
        }
        this.callbacks.onKillFeed(attacker.name, target.name);
      } else {
        this.callbacks.onKillFeed('Дым с района', target.name);
      }
    }
  }

  private createExplosion(x: number, y: number, z: number, damage: number, owner: Fighter | null, radius = 4.6, withConfetti = true): void {
    this.audio.playBoxBreak();
    this.callbacks.onScreenShake(radius >= 5.0 ? 0.58 : 0.46, x, z, 44);
    this.callbacks.onFlashLight(x, y + 1.0, z, 0xff9f43, 3.8, radius * 4.0, 0.28);
    this.vfx.spawnConfettiExplosion(x, y, z, radius, withConfetti);

    let hitEnemy = false;
    for (const ent of this.fighters) {
      if (ent.isDead || ent.jumpFly || ent === owner) continue;
      if (owner && this.mode === 'gemgrab' && ent.team === owner.team) continue;
      const dist = Math.hypot(x - ent.mesh.position.x, z - ent.mesh.position.z);
      if (dist <= radius + ent.radius) {
        const falloff = 1.0 - (dist / (radius + ent.radius)) * 0.45;
        const finalDmg = Math.round(damage * Math.max(0.55, falloff));
        this.damageFighter(ent, finalDmg, owner, 'взрыв');
        if (owner) this.chargeFighterSuper(owner, this.mode === 'blitz' ? 1.4 : 1);
        hitEnemy = true;
      }
    }
    if (hitEnemy && owner === this.player) {
      this.stats.shotsHit++;
    }

    for (const box of this.boxes) {
      if (!box.isBroken && Math.hypot(x - box.x, z - box.z) <= radius + box.radius) {
        this.damageBox(box, damage, owner);
      }
    }
  }

  private triggerChainShock(firstTarget: Fighter, owner: Fighter | null): void {
    const hasSP = owner !== null && owner.config.id === 'arkasha' && owner.hasStarPower;
    const arkSuper = BRAWLERS.arkasha.superStats;
    const arkSP = BRAWLERS.arkasha.starPower;
    const mult = owner ? owner.powerMult * (1 + owner.powerCubes * 0.08) : 1;
    const maxJumps = hasSP ? (arkSuper.chainJumpsWithSP ?? 3) : (arkSuper.chainJumps ?? 2);
    const jumpDmgs = arkSuper.chainDamages ?? [700, 500, 350];
    const jumpRadii = arkSuper.chainRadii ?? [11.0, 9.0, 8.0];

    let curFrom = firstTarget;
    const hitSet = new Set<Fighter>([firstTarget]);
    if (hasSP) firstTarget.slowTimer = Math.max(firstTarget.slowTimer, arkSP.slowDuration ?? 1.2);

    for (let j = 0; j < maxJumps; j++) {
      let nextTarget: Fighter | null = null;
      let minD = jumpRadii[j] ?? 8.0;
      for (const t of this.fighters) {
        if (t.isDead || t.jumpFly || t === owner || hitSet.has(t)) continue;
        if (owner && this.mode === 'gemgrab' && t.team === owner.team) continue;
        const d = Math.hypot(
          curFrom.mesh.position.x - t.mesh.position.x,
          curFrom.mesh.position.z - t.mesh.position.z
        );
        if (d < minD) {
          minD = d;
          nextTarget = t;
        }
      }
      if (!nextTarget) break;
      hitSet.add(nextTarget);
      this.vfx.spawnChainLightning(
        curFrom.mesh.position.x,
        curFrom.mesh.position.z,
        nextTarget.mesh.position.x,
        nextTarget.mesh.position.z
      );
      this.callbacks.onFlashLight(
        (curFrom.mesh.position.x + nextTarget.mesh.position.x) * 0.5,
        1.4,
        (curFrom.mesh.position.z + nextTarget.mesh.position.z) * 0.5,
        0x818cf8,
        2.5,
        12,
        0.16
      );
      this.damageFighter(nextTarget, Math.round((jumpDmgs[j] ?? 350) * mult), owner, 'цепной импульс');
      if (hasSP) nextTarget.slowTimer = Math.max(nextTarget.slowTimer, arkSP.slowDuration ?? 1.2);
      curFrom = nextTarget;
    }
  }

  // =========================================================
  // MAIN SIMULATION TICK
  // =========================================================
  update(
    dt: number,
    elapsed: number,
    playerMoveX: number,
    playerMoveZ: number,
    playerAimAngle: number,
    playerIsAiming: boolean,
    isLowQuality: boolean
  ): void {
    if (!this.isGameOver) {
      this.stats.duration += dt;
    } else if (this.endDelayTimer > 0) {
      this.endDelayTimer -= dt;
      if (this.endDelayTimer <= 0) {
        this.endDelayTimer = -1;
        this.callbacks.onMatchEnd({
          mode: this.mode,
          isVictory: this.pendingVictory,
          rank: this.pendingRank,
          kills: this.player.kills,
          cubesOrGems: this.mode === 'gemgrab' ? this.stats.gemsCollected : this.player.powerCubes,
          quote: this.player.config.quote,
          stats: { ...this.stats }
        });
      }
    }

    // 0. Pending Zurab seismic slams
    for (let i = this.pendingSlams.length - 1; i >= 0; i--) {
      const slam = this.pendingSlams[i];
      slam.timer -= dt;
      if (slam.timer <= 0) {
        this.pendingSlams.splice(i, 1);
        if (!slam.owner.isDead) {
          const ox = slam.owner.mesh.position.x;
          const oz = slam.owner.mesh.position.z;
          this.callbacks.onScreenShake(0.62, ox, oz, 44);
          this.callbacks.onFlashLight(ox, 1.5, oz, 0xf97316, 4.2, 22, 0.35);
          this.vfx.spawnGroundDecal(ox, oz, 4.4, 8.0);
          this.vfx.spawnSeismicCrack(ox, oz, slam.angle, slam.fissureLen * 0.85, 0xf97316, 1.8);
          this.vfx.spawnShockwave(ox, oz, 7.8, 0xd97706, 0.36);
          this.vfx.spawnSlashArc(ox, oz, slam.angle, 0xd97706);

          const sinA = Math.sin(slam.angle);
          const cosA = Math.cos(slam.angle);
          for (const t of this.fighters) {
            if (t === slam.owner || t.isDead || t.jumpFly) continue;
            if (this.mode === 'gemgrab' && t.team === slam.owner.team) continue;
            const dx = t.mesh.position.x - ox;
            const dz = t.mesh.position.z - oz;
            const forward = dx * sinA + dz * cosA;
            const lateral = Math.abs(dx * cosA - dz * sinA);
            if (forward > 0 && forward < slam.fissureLen && lateral < slam.fissureWidth) {
              this.damageFighter(t, slam.damage, slam.owner, 'сейсмический раскол', true);
              t.stunTimer = Math.max(t.stunTimer, slam.stunDuration);
              t.vx = 0;
              t.vz = 0;
              t.dashActive = false;
              this.vfx.spawnFloatingLabel(t.mesh.position.x, 0, t.mesh.position.z, '💫 СТАН!', '#facc15', 'status');
              this.vfx.spawnBurst(t.mesh.position.x, 1.2, t.mesh.position.z, 0xd97706, 10, 10);
            }
          }
          for (const box of this.boxes) {
            if (box.isBroken) continue;
            const dx = box.x - ox;
            const dz = box.z - oz;
            const forward = dx * sinA + dz * cosA;
            const lateral = Math.abs(dx * cosA - dz * sinA);
            if (forward > 0 && forward < slam.fissureLen && lateral < slam.fissureWidth) {
              this.damageBox(box, slam.damage, slam.owner);
            }
          }
        }
      }
    }

    // 1. Arena animations & mode timers
    this.arena.update(dt, elapsed, this.player.isDead ? null : this.player.mesh.position, isLowQuality);

    if (this.mode === 'showdown') {
      if (this.modeState.poisonRadius > this.modeState.poisonMinRadius) {
        this.modeState.poisonRadius = Math.max(
          this.modeState.poisonMinRadius,
          this.modeState.poisonRadius - this.modeState.poisonShrinkSpeed * dt
        );
      }
      this.arena.updatePoisonStorm(this.modeState.poisonRadius, elapsed, isLowQuality);
    } else if (this.mode === 'gemgrab') {
      this.updateGemGrab(dt);
    } else if (this.mode === 'blitz') {
      this.updateBlitz(dt);
    }

    // 2. Player movement & input
    if (!this.player.isDead) {
      this.player.aimAngle = playerAimAngle;
      this.player.isAiming = playerIsAiming;
      if (!this.player.jumpFly && !this.player.dashActive) {
        const moveMag = Math.hypot(playerMoveX, playerMoveZ);
        if (this.player.knockbackTimer > 0) {
          // Knockback impulse active
        } else if (moveMag > 0.05 && this.player.stunTimer <= 0 && this.player.rootTimer <= 0) {
          const curSpeed = this.player.speed * this.player.getSpeedMultiplier() * Math.min(1, moveMag);
          this.player.vx = (playerMoveX / moveMag) * curSpeed;
          this.player.vz = (playerMoveZ / moveMag) * curSpeed;
        } else {
          this.player.vx = 0;
          this.player.vz = 0;
        }
      }
      this.stepFighter(this.player, dt, elapsed, isLowQuality);
    } else if ((this.mode === 'gemgrab' || this.mode === 'blitz') && !this.isGameOver) {
      this.player.respawnTimer -= dt;
      if (this.player.respawnTimer <= 0) this.respawnFighter(this.player);
    }

    // 3. Bots AI & simulation
    const botCtx: BotWorldContext = {
      mode: this.mode,
      walls: this.arena.walls,
      bushes: this.arena.bushes,
      boxes: this.boxes,
      pickups: this.pickups,
      gems: this.gems,
      jumpPads: this.jumpPads,
      boostPads: this.boostPads,
      traps: this.traps,
      projectiles: this.projectiles.activeList,
      fighters: this.fighters,
      poisonRadius: this.modeState.poisonRadius,
      arenaHalf: this.arena.arenaHalf,
      elapsed
    };

    for (let i = 0; i < this.bots.length; i++) {
      const { fighter: bot, ai } = this.bots[i];
      if (bot.isDead) {
        if ((this.mode === 'gemgrab' || this.mode === 'blitz') && !this.isGameOver) {
          bot.respawnTimer -= dt;
          if (bot.respawnTimer <= 0) this.respawnFighter(bot);
        }
        continue;
      }

      const action = ai.evaluate(bot, dt, botCtx);
      if (!bot.jumpFly && !bot.dashActive && bot.knockbackTimer <= 0) {
        bot.vx = action.moveVx;
        bot.vz = action.moveVz;
        bot.aimAngle = action.aimAngle;
        bot.isAiming = action.shouldFire || action.shouldSuper;
      }
      if (action.shouldSuper) {
        this.castSuper(bot, action.superAngle);
      } else if (action.shouldFire) {
        this.fireFighter(bot, action.aimAngle, action.fireDist);
      }

      this.stepFighter(bot, dt, elapsed, isLowQuality);
    }

    // 3.5 Soft fighter-vs-fighter ground separation
    for (let i = 0; i < this.fighters.length; i++) {
      const a = this.fighters[i];
      if (a.isDead || a.jumpFly) continue;
      for (let j = i + 1; j < this.fighters.length; j++) {
        const b = this.fighters[j];
        if (b.isDead || b.jumpFly) continue;
        const dx = b.mesh.position.x - a.mesh.position.x;
        const dz = b.mesh.position.z - a.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        const minD = a.radius + b.radius - 0.15;
        if (dist > 0.001 && dist < minD) {
          const push = (minD - dist) * 0.5;
          const nx = dx / dist;
          const nz = dz / dist;
          if (!isPointBlockedByWalls(a.mesh.position.x - nx * push, a.mesh.position.z - nz * push, a.radius, this.arena.walls, this.arena.arenaHalf)) {
            a.mesh.position.x -= nx * push;
            a.mesh.position.z -= nz * push;
          }
          if (!isPointBlockedByWalls(b.mesh.position.x + nx * push, b.mesh.position.z + nz * push, b.radius, this.arena.walls, this.arena.arenaHalf)) {
            b.mesh.position.x += nx * push;
            b.mesh.position.z += nz * push;
          }
        }
      }
    }

    // 4. Loot boxes
    for (let i = 0; i < this.boxes.length; i++) {
      this.boxes[i].update(dt);
    }

    // 4.5 Jump pads & Boost/Heal pads
    for (const jp of this.jumpPads) {
      jp.update(elapsed);
      for (const ent of this.fighters) {
        if (ent.isDead || ent.jumpFly || ent.jumpPadCooldown > 0) continue;
        if (Math.hypot(ent.mesh.position.x - jp.x, ent.mesh.position.z - jp.z) < jp.radius) {
          ent.launchJump(jp.tx, jp.tz);
          this.vfx.spawnShockwave(jp.x, jp.z, 4.4, 0x38bdf8, 0.3);
          this.vfx.spawnSmokePuff(jp.x, 0.5, jp.z, 0xbae6fd, 4, 0.8);
          if (!ent.isBot || Math.hypot(ent.mesh.position.x - this.player.mesh.position.x, ent.mesh.position.z - this.player.mesh.position.z) < 36) {
            this.audio.playJumpPad();
          }
        }
      }
    }

    for (const bp of this.boostPads) {
      bp.update(dt, elapsed);
      if (bp.cooldown <= 0) {
        for (const ent of this.fighters) {
          if (ent.isDead || ent.jumpFly) continue;
          if (Math.hypot(ent.mesh.position.x - bp.x, ent.mesh.position.z - bp.z) < bp.radius) {
            bp.consume();
            if (bp.kind === 'heal') {
              const heal = Math.round(ent.maxHp * 0.35);
              ent.hp = Math.min(ent.maxHp, ent.hp + heal);
              this.vfx.spawnFloatingLabel(ent.mesh.position.x, 0, ent.mesh.position.z, `+${heal} 💚`, '#4ade80', 'heal');
              this.vfx.spawnPoisonBubbles(ent.mesh.position.x, 0.6, ent.mesh.position.z, 5);
              if (ent === this.player) this.audio.playHeal();
            } else {
              ent.speedBoostTimer = Math.max(ent.speedBoostTimer, 3.5);
              this.vfx.spawnFloatingLabel(ent.mesh.position.x, 0, ent.mesh.position.z, '⚡ УСКОРЕНИЕ!', '#facc15', 'status');
              if (ent === this.player) this.audio.playDash();
            }
            this.vfx.spawnShockwave(bp.x, bp.z, 3.6, bp.kind === 'heal' ? 0x22c55e : 0xfacc15, 0.3);
            break;
          }
        }
      }
    }

    // 5. Showdown Poison Gas damage & 1v1 finale
    if (this.mode === 'showdown') {
      const livingCount = this.getLivingCount();
      for (const ent of this.fighters) {
        if (ent.isDead || ent.jumpFly) continue;
        const dist = Math.hypot(ent.mesh.position.x, ent.mesh.position.z);
        if (dist > this.modeState.poisonRadius) {
          ent.smokeTickTimer += dt;
          if (ent.smokeTickTimer >= 0.8) {
            ent.smokeTickTimer = 0;
            this.damageFighter(ent, 360, null, 'дым');
            this.vfx.spawnPoisonBubbles(ent.mesh.position.x, 0.6, ent.mesh.position.z, 4);
          }
        } else {
          ent.smokeTickTimer = 0;
        }
      }

      if (!this.modeState.showdownFinaleTriggered && livingCount === 2 && !this.player.isDead) {
        this.modeState.showdownFinaleTriggered = true;
        this.audio.playShowdownAlert();
        this.audio.setMusicIntensity(true);
        this.callbacks.onMatchAlert('🔥 СТОЛКНОВЕНИЕ! 1 НА 1!', 2400);
      }

      if (!this.isGameOver) {
        const postLiving = this.getLivingCount();
        if (this.player.isDead) {
          this.scheduleMatchEnd(false, postLiving + 1, 1.1);
        } else if (postLiving === 1) {
          this.scheduleMatchEnd(true, 1, 0.95);
        }
      }
    }

    // 6. Ground Traps (Zhora Super)
    for (let i = this.traps.length - 1; i >= 0; i--) {
      const trap = this.traps[i];
      trap.update(dt);
      let triggered = false;

      for (const ent of this.fighters) {
        if (ent.isDead || ent.jumpFly) continue;
        if (ent.uid === trap.ownerId) continue;
        if (this.mode === 'gemgrab' && ent.team === trap.ownerTeam) continue;

        if (Math.hypot(ent.mesh.position.x - trap.mesh.position.x, ent.mesh.position.z - trap.mesh.position.z) < trap.radius + ent.radius) {
          const owner = this.fighters.find((f) => f.uid === trap.ownerId) ?? null;
          this.damageFighter(ent, trap.damage, owner, 'капкан с шипами', true);
          if (owner === this.player) this.stats.shotsHit++;
          ent.rootTimer = Math.max(ent.rootTimer, 2.0);
          ent.vx = 0;
          ent.vz = 0;
          ent.dashActive = false;
          this.vfx.spawnFloatingLabel(ent.mesh.position.x, 0, ent.mesh.position.z, '🪤 КАПКАН!', '#84cc16', 'status');
          this.vfx.spawnBurst(trap.mesh.position.x, 0.8, trap.mesh.position.z, 0xef4444, 12, 11);
          this.audio.playTrapSnap();
          trap.dispose(this.scene);
          this.traps.splice(i, 1);
          triggered = true;
          break;
        }
      }
      if (!triggered && trap.isExpired) {
        trap.dispose(this.scene);
        this.traps.splice(i, 1);
      }
    }

    // 7. Healing Zones (Fedya Super)
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const zone = this.zones[i];
      zone.update(dt, elapsed);
      zone.tickTimer += dt;
      if (zone.tickTimer >= 0.5) {
        zone.tickTimer = 0;
        const owner = this.fighters.find((f) => f.uid === zone.ownerId) ?? null;
        for (const ent of this.fighters) {
          if (ent.isDead || ent.jumpFly) continue;
          const d = Math.hypot(ent.mesh.position.x - zone.mesh.position.x, ent.mesh.position.z - zone.mesh.position.z);
          if (d <= zone.radius) {
            const isAlly = ent.uid === zone.ownerId || (this.mode === 'gemgrab' && ent.team === zone.ownerTeam);
            if (isAlly) {
              const healAmt = Math.round(225 * zone.powerMult);
              ent.hp = Math.min(ent.maxHp, ent.hp + healAmt);
              this.vfx.spawnFloatingLabel(ent.mesh.position.x, 0, ent.mesh.position.z, `+${healAmt}`, '#4ade80', 'heal');
              this.vfx.spawnPoisonBubbles(ent.mesh.position.x, 0.5, ent.mesh.position.z, 4);
              if (ent === this.player) this.audio.playHeal();
            } else {
              const zoneDmg = Math.round(110 * zone.powerMult);
              this.damageFighter(ent, zoneDmg, owner, 'панацея');
              ent.slowTimer = Math.max(ent.slowTimer, 0.6);
            }
          }
        }
      }
      if (zone.isExpired) {
        zone.dispose(this.scene);
        this.zones.splice(i, 1);
      }
    }

    // 8. Pooled Projectiles (anti-tunneling, ricochet, lob, rocket, poison, chain)
    this.updateProjectiles(dt);

    // 9. Power Stars pickup
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.update(dt);
      for (const ent of this.fighters) {
        if (ent.isDead || ent.jumpFly) continue;
        if (Math.hypot(ent.mesh.position.x - pk.mesh.position.x, ent.mesh.position.z - pk.mesh.position.z) < ent.radius + 1.35) {
          ent.addPowerCube();
          this.vfx.spawnFloatingLabel(ent.mesh.position.x, 0, ent.mesh.position.z, '+1 Звезда! ⭐', '#facc15', 'status');
          this.vfx.spawnBurst(pk.mesh.position.x, 1.2, pk.mesh.position.z, 0xfacc15, 10, 9);
          if (ent === this.player) {
            this.stats.starsCollected++;
            this.audio.playGemPickup();
          }
          pk.dispose(this.scene);
          this.pickups.splice(i, 1);
          break;
        }
      }
    }

    // 10. Crystal Gems pickup (Gem Grab)
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const gm = this.gems[i];
      gm.update(dt);
      for (const ent of this.fighters) {
        if (ent.isDead || ent.jumpFly) continue;
        if (Math.hypot(ent.mesh.position.x - gm.mesh.position.x, ent.mesh.position.z - gm.mesh.position.z) < ent.radius + 1.45) {
          ent.carriedGems++;
          ent.updateBillboard(true, isLowQuality);
          this.vfx.spawnFloatingLabel(ent.mesh.position.x, 0, ent.mesh.position.z, '+1 💎', '#e879f9', 'status');
          this.vfx.spawnBurst(gm.mesh.position.x, 1.2, gm.mesh.position.z, 0xd946ef, 10, 10);
          if (ent === this.player) {
            this.stats.gemsCollected++;
            this.audio.playGemPickup();
          }
          gm.dispose(this.scene);
          this.gems.splice(i, 1);
          break;
        }
      }
    }
  }

  private stepFighter(ent: Fighter, dt: number, elapsed: number, isLowQuality: boolean): void {
    // Jump pad parabolic flight
    if (ent.jumpFly) {
      ent.jumpFly.age += dt;
      const p = Math.min(1, ent.jumpFly.age / ent.jumpFly.duration);
      ent.mesh.position.x = ent.jumpFly.startX + (ent.jumpFly.targetX - ent.jumpFly.startX) * p;
      ent.mesh.position.z = ent.jumpFly.startZ + (ent.jumpFly.targetZ - ent.jumpFly.startZ) * p;
      ent.mesh.position.y = Math.sin(p * Math.PI) * ent.jumpFly.peakHeight;
      ent.aimAngle += dt * 8;
      if (p >= 1) {
        ent.mesh.position.y = 0;
        ent.jumpFly = null;
        ent.jumpPadCooldown = 1.2;
        this.vfx.spawnShockwave(ent.mesh.position.x, ent.mesh.position.z, 3.8, 0x38bdf8, 0.28);
        this.vfx.spawnBurst(ent.mesh.position.x, 0.8, ent.mesh.position.z, 0x38bdf8, 10, 9);
      }
      ent.updateVisuals(dt, elapsed, this.player, isLowQuality);
      return;
    }

    // Mishanya bull dash
    if (ent.dashActive) {
      ent.dashTimer -= dt;
      const nextX = ent.mesh.position.x + ent.dashDirX * ent.dashSpeed * dt;
      const nextZ = ent.mesh.position.z + ent.dashDirZ * ent.dashSpeed * dt;

      if (isPointBlockedByWalls(nextX, nextZ, ent.radius, this.arena.walls, this.arena.arenaHalf)) {
        ent.dashActive = false;
        this.vfx.spawnShockwave(ent.mesh.position.x, ent.mesh.position.z, 4.6, 0xf97316, 0.3);
        this.callbacks.onScreenShake(0.38, ent.mesh.position.x, ent.mesh.position.z, 36);
      } else {
        ent.mesh.position.x = nextX;
        ent.mesh.position.z = nextZ;
        if (!isLowQuality && Math.random() < 0.65) {
          this.vfx.spawnTrail(nextX, 0.55, nextZ, 0xf97316, 0.65);
        }

        for (const t of this.fighters) {
          if (t === ent || t.isDead || t.jumpFly || ent.dashHitSet.has(t.uid)) continue;
          if (this.mode === 'gemgrab' && t.team === ent.team) continue;
          if (Math.hypot(t.mesh.position.x - nextX, t.mesh.position.z - nextZ) < ent.radius + t.radius + 1.2) {
            ent.dashHitSet.add(t.uid);
            this.damageFighter(t, ent.dashDamage, ent, 'бычий наезд', true);
            const ka = Math.atan2(t.mesh.position.x - nextX, t.mesh.position.z - nextZ);
            t.vx = Math.sin(ka) * 26;
            t.vz = Math.cos(ka) * 26;
            t.knockbackTimer = 0.22;
            this.vfx.spawnBurst(t.mesh.position.x, 1.2, t.mesh.position.z, 0xf97316, 12, 11);
          }
        }

        for (let bi = 0; bi < this.boxes.length; bi++) {
          const b = this.boxes[bi];
          const bKey = `box_${bi}`;
          if (b.isBroken || ent.dashHitSet.has(bKey)) continue;
          if (Math.hypot(b.x - nextX, b.z - nextZ) < ent.radius + b.radius + 0.8) {
            ent.dashHitSet.add(bKey);
            this.damageBox(b, ent.dashDamage, ent);
          }
        }
      }

      if (ent.dashTimer <= 0) {
        ent.dashActive = false;
        ent.vx = 0;
        ent.vz = 0;
      }

      const lim = this.arena.arenaHalf - 2.5;
      ent.mesh.position.x = Math.max(-lim, Math.min(lim, ent.mesh.position.x));
      ent.mesh.position.z = Math.max(-lim, Math.min(lim, ent.mesh.position.z));
      this.stepFighterTimers(ent, dt, elapsed, isLowQuality);
      return;
    }

    // Standard XZ movement with per-axis wall & crate sliding
    const nextX = ent.mesh.position.x + ent.vx * dt;
    const nextZ = ent.mesh.position.z + ent.vz * dt;
    let canMoveX = true;
    let canMoveZ = true;

    for (let i = 0; i < this.arena.walls.length; i++) {
      const w = this.arena.walls[i];
      if (Math.abs(nextX - w.x) < w.w * 0.5 + ent.radius && Math.abs(ent.mesh.position.z - w.z) < w.d * 0.5 + ent.radius) {
        canMoveX = false;
      }
      if (Math.abs(ent.mesh.position.x - w.x) < w.w * 0.5 + ent.radius && Math.abs(nextZ - w.z) < w.d * 0.5 + ent.radius) {
        canMoveZ = false;
      }
    }

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (b.isBroken) continue;
      if (Math.hypot(nextX - b.x, ent.mesh.position.z - b.z) < b.radius + ent.radius) canMoveX = false;
      if (Math.hypot(ent.mesh.position.x - b.x, nextZ - b.z) < b.radius + ent.radius) canMoveZ = false;
    }

    if (canMoveX) ent.mesh.position.x = nextX;
    if (canMoveZ) ent.mesh.position.z = nextZ;

    const lim = this.arena.arenaHalf - 2.5;
    ent.mesh.position.x = Math.max(-lim, Math.min(lim, ent.mesh.position.x));
    ent.mesh.position.z = Math.max(-lim, Math.min(lim, ent.mesh.position.z));

    // Bush detection
    const wasInBush = ent.isInBush;
    ent.isInBush = false;
    for (let i = 0; i < this.arena.bushes.length; i++) {
      const bush = this.arena.bushes[i];
      if (Math.hypot(ent.mesh.position.x - bush.x, ent.mesh.position.z - bush.z) < bush.r) {
        ent.isInBush = true;
        break;
      }
    }
    if (!wasInBush && ent.isInBush && ent === this.player) {
      this.audio.playBushRustle();
    }

    this.stepFighterTimers(ent, dt, elapsed, isLowQuality);
  }

  private stepFighterTimers(ent: Fighter, dt: number, elapsed: number, isLowQuality: boolean): void {
    if (ent.fireCooldown > 0) ent.fireCooldown -= dt;
    if (ent.revealTimer > 0) ent.revealTimer -= dt;
    if (ent.shieldTimer > 0) ent.shieldTimer -= dt;
    if (ent.jumpPadCooldown > 0) ent.jumpPadCooldown -= dt;
    if (ent.combatTimer > 0) ent.combatTimer -= dt;
    if (ent.speedBoostTimer > 0) ent.speedBoostTimer -= dt;
    if (ent.stunTimer > 0) ent.stunTimer -= dt;
    if (ent.silenceTimer > 0) ent.silenceTimer -= dt;
    if (ent.rootTimer > 0) ent.rootTimer -= dt;
    if (ent.slowTimer > 0) ent.slowTimer -= dt;
    if (ent.steamAuraTimer > 0) ent.steamAuraTimer -= dt;
    if (ent.stealthTimer > 0) ent.stealthTimer -= dt;

    if (ent.knockbackTimer > 0) {
      ent.knockbackTimer -= dt;
      if (ent.knockbackTimer <= 0) {
        ent.vx = 0;
        ent.vz = 0;
      }
    }

    // Super ready golden ground sparkles
    if (ent.isSuperReady && !isLowQuality && Math.random() < dt * 6) {
      this.vfx.spawnTrail(
        ent.mesh.position.x + (Math.random() - 0.5) * 1.4,
        0.35,
        ent.mesh.position.z + (Math.random() - 0.5) * 1.4,
        0xfacc15,
        0.45
      );
    }

    // Poison ticks (Fedya antiseptic)
    if (ent.poisonTicks > 0) {
      ent.poisonInterval += dt;
      if (ent.poisonInterval >= 0.8) {
        ent.poisonInterval = 0;
        ent.poisonTicks--;
        const attackerRef = ent.poisonOwner;
        this.damageFighter(ent, ent.poisonDmg, attackerRef, 'яд зелёнки');
        if (attackerRef && !attackerRef.isDead) {
          this.chargeFighterSuper(attackerRef, 0.35);
        }
        this.vfx.spawnPoisonBubbles(ent.mesh.position.x, 0.8, ent.mesh.position.z, 4);
      }
    }

    // Ammo reload
    if (ent.ammo < ent.maxAmmo) {
      ent.reloadTimer += dt;
      if (ent.reloadTimer >= ent.reloadSpeed) {
        ent.ammo = Math.min(ent.maxAmmo, ent.ammo + 1);
        ent.reloadTimer = 0;
      }
    }

    // Out-of-combat regeneration (starts 2.6s after fighting, 11% maxHP/s)
    if (!ent.isDead && ent.hp < ent.maxHp && ent.combatTimer <= 0 && ent.poisonTicks <= 0) {
      ent.hp = Math.min(ent.maxHp, ent.hp + ent.maxHp * 0.11 * dt);
      ent.regenVisualTimer += dt;
      if (ent.regenVisualTimer >= 0.65) {
        ent.regenVisualTimer = 0;
        this.vfx.spawnFloatingLabel(
          ent.mesh.position.x,
          0,
          ent.mesh.position.z,
          `+${Math.round(ent.maxHp * 0.07)}`,
          '#4ade80',
          'heal'
        );
      }
    }

    ent.updateVisuals(dt, elapsed, this.player, isLowQuality);
  }

  private updateProjectiles(dt: number): void {
    const list = this.projectiles.activeList;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      const prevX = p.mesh.position.x;
      const prevZ = p.mesh.position.z;
      this.projectiles.stepVisuals(p, dt);

      const newX = p.mesh.position.x;
      const newZ = p.mesh.position.z;

      // Projectile trails
      p.trailTimer += dt;
      if (p.trailTimer >= 0.045) {
        p.trailTimer = 0;
        if (p.visualKind === 'rocket' || p.visualKind === 'electric' || p.visualKind === 'razor') {
          const tCol = p.visualKind === 'rocket' ? 0xf97316 : p.visualKind === 'electric' ? 0x818cf8 : 0xf472b6;
          this.vfx.spawnTrail(newX, p.mesh.position.y, newZ, tCol, 0.55);
        }
      }

      // Anti-tunneling wall collision
      const moveLen = Math.hypot(newX - prevX, newZ - prevZ);
      const subSteps = Math.max(1, Math.ceil(moveLen / 0.9));
      let hitWall = false;
      let hitWallObj = null;
      let prevStepX = prevX;
      let prevStepZ = prevZ;

      if (!p.isLob) {
        for (let s = 1; s <= subSteps; s++) {
          const t = s / subSteps;
          const sx = prevX + (newX - prevX) * t;
          const sz = prevZ + (newZ - prevZ) * t;
          for (let wi = 0; wi < this.arena.walls.length; wi++) {
            const w = this.arena.walls[wi];
            if (Math.abs(sx - w.x) < w.w * 0.5 + p.radius * 0.45 && Math.abs(sz - w.z) < w.d * 0.5 + p.radius * 0.45) {
              hitWall = true;
              hitWallObj = w;
              break;
            }
          }
          if (hitWall) break;
          prevStepX = sx;
          prevStepZ = sz;
        }
      }

      // Lyuska wall ricochet!
      if (hitWall && p.bouncesLeft > 0 && hitWallObj) {
        const halfW = hitWallObj.w * 0.5 + p.radius * 0.5 + 0.08;
        const halfD = hitWallObj.d * 0.5 + p.radius * 0.5 + 0.08;
        const dxCenter = prevStepX - hitWallObj.x;
        const dzCenter = prevStepZ - hitWallObj.z;
        const ox = halfW - Math.abs(dxCenter);
        const oz = halfD - Math.abs(dzCenter);

        if (ox < oz) {
          p.dirX = -p.dirX;
          p.mesh.position.x = hitWallObj.x + (dxCenter >= 0 ? halfW : -halfW);
          p.mesh.position.z = prevStepZ;
        } else {
          p.dirZ = -p.dirZ;
          p.mesh.position.z = hitWallObj.z + (dzCenter >= 0 ? halfD : -halfD);
          p.mesh.position.x = prevStepX;
        }

        p.bouncesLeft--;
        p.hasBounced = true;
        const hasLyuskaSP = p.owner !== null && p.owner.config.id === 'lyuska' && p.owner.hasStarPower;
        const lSuper = BRAWLERS.lyuska.superStats;
        p.damage = Math.round(
          p.damage * (hasLyuskaSP ? (lSuper.bounceDamageMultWithSP ?? 1.25) : (lSuper.bounceDamageMult ?? 1.15))
        );
        if (hasLyuskaSP) p.speed *= lSuper.bounceSpeedMultWithSP ?? 1.2;
        p.range += 12;

        this.vfx.spawnHitImpact(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, 0xec4899, 0.9);
        this.vfx.spawnBurst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, 0xec4899, 6, 9);
        this.audio.playShoot('ricochet', 0.52);
        continue;
      }

      // Wall impact or max range reached
      if (hitWall || p.distanceTraveled >= p.range) {
        if (hitWall) {
          p.mesh.position.x = prevStepX;
          p.mesh.position.z = prevStepZ;
        }
        if (p.isRocket || p.isLob) {
          const donSP = p.isRocket && p.owner !== null && p.owner.config.id === 'don' && p.owner.hasStarPower;
          const zhoraSP = p.isLob && p.owner !== null && p.owner.config.id === 'zhora' && p.owner.hasStarPower;
          const donSS = BRAWLERS.don.superStats;
          const zhoraSS = BRAWLERS.zhora.superStats;
          const blastR = p.isLob
            ? zhoraSP
              ? (zhoraSS.blastRadiusWithSP ?? 5.3)
              : (zhoraSS.blastRadius ?? 4.4)
            : donSP
              ? (donSS.blastRadiusWithSP ?? 5.5)
              : (donSS.blastRadius ?? 4.6);
          const blastDmg = donSP ? Math.round(p.damage * (donSS.blastDamageMultWithSP ?? 1.12)) : p.damage;
          this.createExplosion(p.mesh.position.x, 0.5, p.mesh.position.z, blastDmg, p.owner, blastR, p.isRocket);
        } else if (p.isSteam) {
          this.vfx.spawnSmokePuff(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, 0x67e8f9, 3, 0.7);
        } else {
          if (hitWall) this.vfx.spawnHitImpact(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, p.color, 0.78);
          this.vfx.spawnBurst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, p.color, 5, 8);
        }
        this.projectiles.releaseAt(i);
        continue;
      }

      if (p.isLob) continue;

      // Hit Loot Box
      let hitTarget = false;
      for (const box of this.boxes) {
        if (box.isBroken) continue;
        if (Math.hypot(p.mesh.position.x - box.x, p.mesh.position.z - box.z) < box.radius + p.radius) {
          if (p.isRocket) {
            const donSP = p.owner !== null && p.owner.config.id === 'don' && p.owner.hasStarPower;
            const donSS = BRAWLERS.don.superStats;
            this.createExplosion(
              p.mesh.position.x,
              0.8,
              p.mesh.position.z,
              donSP ? Math.round(p.damage * (donSS.blastDamageMultWithSP ?? 1.12)) : p.damage,
              p.owner,
              donSP ? (donSS.blastRadiusWithSP ?? 5.5) : (donSS.blastRadius ?? 4.6),
              true
            );
          } else {
            this.damageBox(box, p.damage, p.owner);
            this.vfx.spawnHitImpact(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, 0xfbbf24, 0.9);
            this.vfx.spawnBurst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, 0xf59e0b, 6, 8);
            if (p.owner === this.player) this.audio.playHit(false);
          }
          hitTarget = true;
          break;
        }
      }

      if (hitTarget) {
        this.projectiles.releaseAt(i);
        continue;
      }

      // Hit Fighter
      for (const target of this.fighters) {
        if (target.isDead || target.jumpFly || target === p.owner) continue;

        const isAlly = p.owner !== null && this.mode === 'gemgrab' && target.team === p.owner.team;
        if (isAlly) {
          // Fedya Star Power heals allies in 3v3!
          if (
            p.isPoison &&
            p.owner &&
            p.owner.hasStarPower &&
            Math.hypot(p.mesh.position.x - target.mesh.position.x, p.mesh.position.z - target.mesh.position.z) <
              target.radius + p.radius
          ) {
            const healVal = Math.round((BRAWLERS.fedya.starPower.allyHeal ?? 520) * p.owner.powerMult);
            target.hp = Math.min(target.maxHp, target.hp + healVal);
            this.vfx.spawnFloatingLabel(target.mesh.position.x, 0, target.mesh.position.z, `+${healVal} 💚`, '#4ade80', 'heal');
            this.vfx.spawnPoisonBubbles(target.mesh.position.x, 0.8, target.mesh.position.z, 5);
            this.audio.playHeal();
            hitTarget = true;
            break;
          }
          continue;
        }

        if (
          Math.hypot(p.mesh.position.x - target.mesh.position.x, p.mesh.position.z - target.mesh.position.z) <
          target.radius + p.radius
        ) {
          if (p.isRocket) {
            const donSP = p.owner !== null && p.owner.config.id === 'don' && p.owner.hasStarPower;
            const donSS = BRAWLERS.don.superStats;
            this.createExplosion(
              p.mesh.position.x,
              0.8,
              p.mesh.position.z,
              donSP ? Math.round(p.damage * (donSS.blastDamageMultWithSP ?? 1.12)) : p.damage,
              p.owner,
              donSP ? (donSS.blastRadiusWithSP ?? 5.5) : (donSS.blastRadius ?? 4.6),
              true
            );
          } else {
            let hitDmg = p.damage;
            let isCritHit = p.isCrit || p.hasBounced;
            if (
              p.owner &&
              p.owner.config.id === 'kolyan' &&
              p.owner.hasStarPower &&
              p.distanceTraveled > (BRAWLERS.kolyan.starPower.longRangeThreshold ?? 20)
            ) {
              hitDmg = Math.round(hitDmg * (BRAWLERS.kolyan.starPower.longRangeDamageMult ?? 1.15));
              isCritHit = true;
            }

            if (target.shieldTimer > 0) {
              this.vfx.spawnHitImpact(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, 0x38bdf8, 0.9);
              if (p.owner === this.player) this.audio.playShieldDeflect();
            } else {
              this.vfx.spawnHitImpact(
                p.mesh.position.x,
                p.mesh.position.y,
                p.mesh.position.z,
                p.color,
                isCritHit ? 1.3 : 1.05
              );
              this.damageFighter(target, hitDmg, p.owner, isCritHit ? 'крит' : 'удар', isCritHit);
              if (p.owner === this.player) {
                this.stats.shotsHit++;
                this.audio.playHit(isCritHit);
              }
              if (p.owner) {
                let charge = this.mode === 'blitz' ? 1.5 : 1;
                if (p.owner.config.id === 'arkasha' && p.owner.hasStarPower) {
                  charge *= BRAWLERS.arkasha.starPower.chargeMult ?? 1.2;
                }
                this.chargeFighterSuper(p.owner, charge);
              }
            }

            this.vfx.spawnBurst(p.mesh.position.x, p.mesh.position.y, p.mesh.position.z, 0xef4444, 7, 10);

            if (p.isPoison) {
              const fSS = BRAWLERS.fedya.superStats;
              target.poisonTicks = fSS.poisonTicks ?? 3;
              target.poisonDmg = Math.round((fSS.poisonTickDamage ?? 160) * (p.owner ? p.owner.powerMult : 1));
              target.poisonOwner = p.owner;
              target.poisonInterval = 0;
              this.vfx.spawnFloatingLabel(target.mesh.position.x, 0, target.mesh.position.z, '☣️ ЯД!', '#c084fc', 'poison');
              this.vfx.spawnPoisonBubbles(target.mesh.position.x, 0.9, target.mesh.position.z, 5);
              if (p.owner && p.owner.hasStarPower) {
                target.slowTimer = Math.max(target.slowTimer, BRAWLERS.fedya.starPower.poisonSlowDuration ?? 1.0);
              }
            }
            if (p.isChain) {
              this.triggerChainShock(target, p.owner);
            }
          }
          hitTarget = true;
          break;
        }
      }

      if (hitTarget) {
        this.projectiles.releaseAt(i);
      }
    }
  }

  private updateGemGrab(dt: number): void {
    this.modeState.gemMineTimer -= dt;
    if (this.modeState.gemMineTimer <= 0 && this.gems.length < 18) {
      this.modeState.gemMineTimer = 3.4;
      const a = Math.random() * Math.PI * 2;
      const r = 1.2 + Math.random() * 2.4;
      this.gems.push(new CrystalGem3D(this.scene, Math.sin(a) * r, Math.cos(a) * r));
      this.vfx.spawnShockwave(0, 0, 5.2, 0xd946ef, 0.45);
    }

    let blue = 0;
    let red = 0;
    for (const ent of this.fighters) {
      if (ent.isDead) continue;
      if (ent.team === 1) blue += ent.carriedGems;
      else if (ent.team === 2) red += ent.carriedGems;
    }
    this.modeState.blueGems = blue;
    this.modeState.redGems = red;

    let leadingTeam = 0;
    if (blue >= 10 && blue > red) leadingTeam = 1;
    else if (red >= 10 && red > blue) leadingTeam = 2;

    if (leadingTeam > 0) {
      if (this.modeState.countdownTeam !== leadingTeam) {
        this.modeState.countdownTeam = leadingTeam;
        this.modeState.countdownTimer = 12.0;
        this.audio.playCountdown(false);
        this.audio.setMusicIntensity(true);
      } else {
        const prevSec = Math.ceil(this.modeState.countdownTimer);
        this.modeState.countdownTimer -= dt;
        const curSec = Math.ceil(this.modeState.countdownTimer);
        if (curSec < prevSec && curSec > 0) {
          this.audio.playCountdown(curSec <= 3);
        }
        if (this.modeState.countdownTimer <= 0 && !this.isGameOver) {
          const isWin = leadingTeam === 1;
          this.scheduleMatchEnd(isWin, isWin ? 1 : 2, 0.6);
        }
      }
    } else {
      if (this.modeState.countdownTeam !== 0) {
        this.audio.setMusicIntensity(false);
      }
      this.modeState.countdownTeam = 0;
      this.modeState.countdownTimer = 12.0;
    }
  }

  private updateBlitz(dt: number): void {
    this.modeState.blitzTimer = Math.max(0, this.modeState.blitzTimer - dt);
    if (this.modeState.blitzTimer <= 15) {
      this.audio.setMusicIntensity(true);
    }

    this.respawnCrateTimer += dt;
    if (this.respawnCrateTimer >= 9.0) {
      this.respawnCrateTimer = 0;
      const broken = this.boxes.filter((b) => b.isBroken);
      if (broken.length > 0) {
        const pick = broken[Math.floor(Math.random() * broken.length)];
        pick.respawn();
        this.vfx.spawnShockwave(pick.x, pick.z, 3.4, 0xfacc15, 0.3);
      }
    }

    if (this.modeState.blitzTimer <= 0 && !this.isGameOver) {
      const standings = this.getBlitzStandings();
      const rank = Math.max(1, standings.indexOf(this.player) + 1);
      this.scheduleMatchEnd(rank === 1, rank, 0.6);
    }
  }

  private respawnFighter(ent: Fighter): void {
    let sx = 0;
    let sz = 0;
    if (this.mode === 'gemgrab') {
      sx = (Math.random() - 0.5) * 18;
      sz = ent.team === 1 ? 56 : -56;
    } else {
      const sp = this.getRandomSpawn(30, 56);
      sx = sp.x;
      sz = sp.z;
    }
    ent.respawnAt(sx, sz);
    this.vfx.spawnShockwave(sx, sz, 4.2, 0x38bdf8, 0.35);
  }

  private scheduleMatchEnd(isVictory: boolean, rank: number, delaySec: number): void {
    this.isGameOver = true;
    this.pendingVictory = isVictory;
    this.pendingRank = rank;
    this.endDelayTimer = delaySec;
  }

  // =========================================================
  // TACTICAL MINIMAP CANVAS RENDERER
  // =========================================================
  drawMinimap(canvas: HTMLCanvasElement): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = canvas.width;
    const mapSpan = 190;
    const toMap = (v: number) => ((v + mapSpan / 2) / mapSpan) * size;

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, size, size);

    if (this.mode === 'showdown') {
      ctx.fillStyle = 'rgba(147, 51, 234, 0.44)';
      ctx.fillRect(0, 0, size, size);

      const safeR = (this.modeState.poisonRadius / mapSpan) * size;
      ctx.save();
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, Math.max(2, safeR), 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, size, size);
      ctx.restore();

      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, Math.max(2, safeR), 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(34, 197, 94, 0.45)';
    for (const b of this.arena.bushes) {
      ctx.beginPath();
      ctx.arc(toMap(b.x), toMap(b.z), Math.max(2, (b.r / mapSpan) * size), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#64748b';
    for (const w of this.arena.walls) {
      if (w.w > 100 || w.d > 100) continue;
      ctx.fillRect(
        toMap(w.x - w.w / 2),
        toMap(w.z - w.d / 2),
        Math.max(2, (w.w / mapSpan) * size),
        Math.max(2, (w.d / mapSpan) * size)
      );
    }

    ctx.fillStyle = '#38bdf8';
    for (const jp of this.jumpPads) {
      ctx.fillRect(toMap(jp.x) - 2, toMap(jp.z) - 2, 4, 4);
    }

    ctx.fillStyle = '#d97706';
    for (const box of this.boxes) {
      if (!box.isBroken) ctx.fillRect(toMap(box.x) - 1.5, toMap(box.z) - 1.5, 3, 3);
    }

    ctx.fillStyle = '#facc15';
    for (const pk of this.pickups) {
      ctx.fillRect(toMap(pk.mesh.position.x) - 1.5, toMap(pk.mesh.position.z) - 1.5, 3, 3);
    }

    ctx.fillStyle = '#e879f9';
    for (const gm of this.gems) {
      ctx.beginPath();
      ctx.arc(toMap(gm.mesh.position.x), toMap(gm.mesh.position.z), 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.mode === 'gemgrab') {
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const { fighter: bot } of this.bots) {
      if (bot.isDead || bot.isHiddenFromPlayer) continue;
      ctx.fillStyle = this.mode === 'gemgrab' && bot.team === 1 ? '#38bdf8' : '#ef4444';
      ctx.beginPath();
      ctx.arc(toMap(bot.mesh.position.x), toMap(bot.mesh.position.z), 3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!this.player.isDead) {
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(toMap(this.player.mesh.position.x), toMap(this.player.mesh.position.z), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  dispose(): void {
    this.projectiles.dispose();
    for (const f of this.fighters) f.dispose(this.scene);
    for (const b of this.boxes) b.dispose(this.scene);
    for (const pk of this.pickups) pk.dispose(this.scene);
    for (const gm of this.gems) gm.dispose(this.scene);
    for (const jp of this.jumpPads) jp.dispose(this.scene);
    for (const bp of this.boostPads) bp.dispose(this.scene);
    for (const tr of this.traps) tr.dispose(this.scene);
    for (const zn of this.zones) zn.dispose(this.scene);
    this.fighters.length = 0;
    this.bots.length = 0;
    this.boxes.length = 0;
    this.pickups.length = 0;
    this.gems.length = 0;
    this.jumpPads.length = 0;
    this.boostPads.length = 0;
    this.traps.length = 0;
    this.zones.length = 0;
    this.pendingSlams.length = 0;
  }
}
