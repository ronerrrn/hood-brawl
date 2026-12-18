import {
  hasWallLineOfSight,
  isPointBlockedByWalls,
  type ArenaBushRuntime,
  type ArenaWallCollider
} from '../arenas/ArenaBuilder';
import type { GameModeId } from '../data';
import type { BoostPad3D, CrystalGem3D, GroundTrap3D, JumpPad3D, LootBox3D, PowerStar3D } from '../combat/ArenaEntities';
import type { Fighter } from '../combat/Fighter';
import type { PooledProjectile } from '../combat/ProjectileSystem';

export type BotBehaviorState = 'roam' | 'loot' | 'chase' | 'kite' | 'retreat' | 'ambush' | 'dodge';

export interface BotWorldContext {
  readonly mode: GameModeId;
  readonly walls: readonly ArenaWallCollider[];
  readonly bushes: readonly ArenaBushRuntime[];
  readonly boxes: readonly LootBox3D[];
  readonly pickups: readonly PowerStar3D[];
  readonly gems: readonly CrystalGem3D[];
  readonly jumpPads: readonly JumpPad3D[];
  readonly boostPads: readonly BoostPad3D[];
  readonly traps: readonly GroundTrap3D[];
  readonly projectiles: readonly PooledProjectile[];
  readonly fighters: readonly Fighter[];
  readonly poisonRadius: number;
  readonly arenaHalf: number;
  readonly elapsed: number;
}

export interface BotActionOutput {
  moveVx: number;
  moveVz: number;
  aimAngle: number;
  shouldFire: boolean;
  fireDist?: number;
  shouldSuper: boolean;
  superAngle: number;
}

/**
 * Tactical per-bot AI controller with role-based combat spacing, rocket/lob dodging,
 * poison evasion, crate/star/gem collection, bush stealth healing, pad usage, and smart supers.
 */
export class BotController {
  state: BotBehaviorState = 'roam';

  private decisionTimer = Math.random() * 0.15;
  private stuckCheckTimer = 0;
  private lastCheckX = 0;
  private lastCheckZ = 0;
  private unstuckTimer = 0;
  private unstuckAngle = 0;
  private strafeSeed = Math.random() * 10;

  private cachedVx = 0;
  private cachedVz = 0;
  private cachedAim = 0;

  evaluate(bot: Fighter, dt: number, world: BotWorldContext): BotActionOutput {
    const out: BotActionOutput = {
      moveVx: this.cachedVx,
      moveVz: this.cachedVz,
      aimAngle: this.cachedAim,
      shouldFire: false,
      shouldSuper: false,
      superAngle: this.cachedAim
    };

    if (bot.isDead || bot.jumpFly || bot.dashActive) {
      return out;
    }

    if (bot.stunTimer > 0 || bot.rootTimer > 0 || bot.knockbackTimer > 0) {
      if (bot.knockbackTimer <= 0) {
        this.cachedVx = 0;
        this.cachedVz = 0;
        out.moveVx = 0;
        out.moveVz = 0;
      }
      return out;
    }

    if (this.unstuckTimer > 0) this.unstuckTimer -= dt;

    // Anti-stuck check every 0.65s
    this.stuckCheckTimer += dt;
    if (this.stuckCheckTimer >= 0.65) {
      this.stuckCheckTimer = 0;
      const trying = Math.hypot(this.cachedVx, this.cachedVz);
      const moved = Math.hypot(bot.mesh.position.x - this.lastCheckX, bot.mesh.position.z - this.lastCheckZ);
      this.lastCheckX = bot.mesh.position.x;
      this.lastCheckZ = bot.mesh.position.z;
      if (trying > 3.0 && moved < 0.7) {
        this.unstuckTimer = 0.65;
        this.unstuckAngle = Math.atan2(this.cachedVx, this.cachedVz) + (Math.random() < 0.5 ? 1.85 : -1.85);
      }
    }

    // Fast reflex check every frame: dodge imminent rockets / lob tires!
    const dodgeAngle = this.findProjectileDodgeAngle(bot, world);
    if (dodgeAngle !== null) {
      this.state = 'dodge';
      this.steerMove(bot, dodgeAngle, 1.0, world);
      out.moveVx = this.cachedVx;
      out.moveVz = this.cachedVz;
      out.aimAngle = this.cachedAim;
      return out;
    }

    this.decisionTimer += dt;
    if (this.decisionTimer < 0.2) {
      return out;
    }
    this.decisionTimer = 0;

    const bx = bot.mesh.position.x;
    const bz = bot.mesh.position.z;

    // 1. Showdown: escape shrinking poison gas early
    if (world.mode === 'showdown') {
      const distFromCenter = Math.hypot(bx, bz);
      if (distFromCenter > world.poisonRadius - 12) {
        this.state = 'retreat';
        // Check if a corner jump pad is very close and launches inward!
        for (const jp of world.jumpPads) {
          const dJp = Math.hypot(jp.x - bx, jp.z - bz);
          const targetCenterDist = Math.hypot(jp.tx, jp.tz);
          if (dJp < 12 && bot.jumpPadCooldown <= 0 && targetCenterDist < distFromCenter - 10) {
            const aJp = Math.atan2(jp.x - bx, jp.z - bz);
            this.steerMove(bot, aJp, 1.0, world);
            this.cachedAim = aJp;
            return this.packOutput(out);
          }
        }
        const toCenter = Math.atan2(-bx, -bz);
        this.steerMove(bot, toCenter, 1.0, world);
        this.cachedAim = toCenter;
        return this.packOutput(out);
      }
    }

    // 2. Scan visible enemies & score priority
    let target: Fighter | null = null;
    let bestScore = -9999;
    let targetDist = 999;

    for (const f of world.fighters) {
      if (f === bot || f.isDead || f.jumpFly) continue;
      if (world.mode === 'gemgrab' && f.team === bot.team) continue;
      if (f.stealthTimer > 0) continue;

      const d = Math.hypot(f.mesh.position.x - bx, f.mesh.position.z - bz);
      if (f.isInBush && f.poisonTicks <= 0 && f.revealTimer <= 0 && d > 8.5) continue;

      let score = -d;
      if (f.hp < f.maxHp * 0.4) score += 15;
      if (world.mode === 'gemgrab' && f.carriedGems >= 3) score += f.carriedGems * 3.2;
      if (score > bestScore) {
        bestScore = score;
        targetDist = d;
        target = f;
      }
    }

    // 3. Gem Grab: high gem carrier retreats safely to base while kiting
    if (world.mode === 'gemgrab' && (bot.carriedGems >= 4 || (bot.carriedGems >= 2 && bot.hp < bot.maxHp * 0.52))) {
      const baseZ = bot.team === 1 ? 52 : -52;
      const distBase = Math.hypot(bx, bz - baseZ);
      if (distBase > 9) {
        this.state = 'retreat';
        const retAngle = Math.atan2(-bx, baseZ - bz);
        this.steerMove(bot, retAngle, 1.0, world);
        this.cachedAim = retAngle;
        if (target && targetDist < bot.bulletRange && bot.ammo >= 1 && bot.silenceTimer <= 0) {
          const aim = Math.atan2(target.mesh.position.x - bx, target.mesh.position.z - bz);
          this.cachedAim = aim;
          out.shouldFire = true;
          out.fireDist = Math.min(bot.bulletRange, targetDist);
        }
        return this.packOutput(out);
      }
    }

    // 4. Low HP tactical retreat: seek heal pad or nearest bush, or pop defensive Super!
    if (bot.hp < bot.maxHp * 0.32) {
      // Defensive supers for Senya (stealth) and Fedya (healing zone)
      if (bot.isSuperReady && bot.silenceTimer <= 0 && (bot.config.id === 'senya' || bot.config.id === 'fedya')) {
        out.shouldSuper = true;
        out.superAngle = this.cachedAim;
      }

      // Check nearby ready heal pad
      let bestHeal: BoostPad3D | null = null;
      let minHealD = 26;
      for (const bp of world.boostPads) {
        if (bp.kind !== 'heal' || bp.cooldown > 0) continue;
        const d = Math.hypot(bp.x - bx, bp.z - bz);
        if (d < minHealD) {
          minHealD = d;
          bestHeal = bp;
        }
      }
      if (bestHeal) {
        this.state = 'retreat';
        const a = Math.atan2(bestHeal.x - bx, bestHeal.z - bz);
        this.steerMove(bot, a, 1.0, world);
        this.cachedAim = a;
        return this.packOutput(out);
      }

      // Retreat from close enemy or slip into nearby bush to regenerate
      if (target && targetDist < 22) {
        this.state = 'retreat';
        const away = Math.atan2(bx - target.mesh.position.x, bz - target.mesh.position.z);
        this.steerMove(bot, away, 1.0, world);
        this.cachedAim = away;
        return this.packOutput(out);
      } else if (!bot.isInBush) {
        let nearBush: ArenaBushRuntime | null = null;
        let nearBushD = 18;
        for (const b of world.bushes) {
          const d = Math.hypot(b.x - bx, b.z - bz);
          if (d < nearBushD && (world.mode !== 'showdown' || Math.hypot(b.x, b.z) < world.poisonRadius - 10)) {
            nearBushD = d;
            nearBush = b;
          }
        }
        if (nearBush) {
          this.state = 'ambush';
          const a = Math.atan2(nearBush.x - bx, nearBush.z - bz);
          this.steerMove(bot, a, 0.92, world);
          this.cachedAim = a;
          return this.packOutput(out);
        }
      }
    }

    // 5. Collect nearby Gems / Power Stars / Speed Pads
    let nearestLootX = 0;
    let nearestLootZ = 0;
    let lootDist = 24;
    let hasLoot = false;

    if (world.mode === 'gemgrab') {
      for (const gem of world.gems) {
        const d = Math.hypot(gem.mesh.position.x - bx, gem.mesh.position.z - bz);
        if (d < lootDist) {
          lootDist = d;
          nearestLootX = gem.mesh.position.x;
          nearestLootZ = gem.mesh.position.z;
          hasLoot = true;
        }
      }
    }
    if (!hasLoot) {
      for (const pk of world.pickups) {
        const d = Math.hypot(pk.mesh.position.x - bx, pk.mesh.position.z - bz);
        if (d < lootDist && (world.mode !== 'showdown' || Math.hypot(pk.mesh.position.x, pk.mesh.position.z) < world.poisonRadius - 6)) {
          lootDist = d;
          nearestLootX = pk.mesh.position.x;
          nearestLootZ = pk.mesh.position.z;
          hasLoot = true;
        }
      }
    }
    if (!hasLoot) {
      for (const bp of world.boostPads) {
        if (bp.cooldown > 0) continue;
        const d = Math.hypot(bp.x - bx, bp.z - bz);
        const wantsHeal = bp.kind === 'heal' && bot.hp < bot.maxHp * 0.72;
        const wantsSpeed = bp.kind === 'speed' && d < 13 && bot.speedBoostTimer <= 0;
        if ((wantsHeal || wantsSpeed) && d < lootDist) {
          lootDist = d;
          nearestLootX = bp.x;
          nearestLootZ = bp.z;
          hasLoot = true;
        }
      }
    }

    if (hasLoot && (!target || lootDist < targetDist * 0.78)) {
      this.state = 'loot';
      const a = Math.atan2(nearestLootX - bx, nearestLootZ - bz);
      this.steerMove(bot, a, 1.0, world);
      this.cachedAim = a;
      return this.packOutput(out);
    }

    // 6. Combat engagement with shot-leading & role-based spacing
    if (target && targetDist < bot.bulletRange + 8) {
      const leadTime = Math.min(0.42, targetDist / (bot.config.bulletSpeed || 35)) * 0.68;
      const predX = target.mesh.position.x + target.vx * leadTime;
      const predZ = target.mesh.position.z + target.vz * leadTime;
      const aim = Math.atan2(predX - bx, predZ - bz);
      this.cachedAim = aim;

      const bypassWalls = bot.config.attackType === 'lob' || bot.config.attackType === 'ricochet';
      const hasLOS = bypassWalls || hasWallLineOfSight(bx, bz, target.mesh.position.x, target.mesh.position.z, world.walls);

      if (hasLOS && bot.silenceTimer <= 0) {
        const superRange =
          bot.config.id === 'arkasha'
            ? 13.5
            : bot.config.id === 'zurab'
              ? 16
              : bot.config.id === 'mishanya'
                ? 18
                : bot.bulletRange + 2;

        if (bot.isSuperReady && targetDist <= superRange) {
          out.shouldSuper = true;
          out.superAngle = aim;
        } else if (bot.ammo >= 1 && bot.fireCooldown <= 0 && targetDist <= bot.bulletRange + 1.5) {
          out.shouldFire = true;
          out.fireDist = Math.max(6, Math.min(bot.bulletRange, targetDist));
        }
      }

      const role = bot.config.role;
      const isMeleeOrTank = role === 'Тяжеловес' || role === 'Разрушитель';
      const isMidBrawler = role === 'Ассасин' || role === 'Штурмовик';
      const preferredMinDist = isMeleeOrTank ? 3.5 : isMidBrawler ? 8.0 : 12.5;
      const preferredMaxDist = isMeleeOrTank ? 7.0 : isMidBrawler ? 15.0 : Math.min(22, bot.bulletRange * 0.82);

      if (!hasLOS) {
        this.state = 'chase';
        this.steerMove(bot, aim, 0.96, world);
      } else if (targetDist < preferredMinDist) {
        this.state = 'kite';
        this.steerMove(bot, aim + Math.PI, 0.96, world);
      } else if (targetDist > preferredMaxDist) {
        this.state = 'chase';
        this.steerMove(bot, aim, 0.95, world);
      } else {
        this.state = 'kite';
        const strafeSign = Math.floor(world.elapsed * 0.7 + this.strafeSeed) % 2 === 0 ? 1 : -1;
        this.steerMove(bot, aim + strafeSign * 1.05, 0.82, world);
      }
      return this.packOutput(out);
    }

    // 7. Break nearby loot box
    let nearestBox: LootBox3D | null = null;
    let boxDist = 28;
    for (const box of world.boxes) {
      if (box.isBroken) continue;
      const d = Math.hypot(box.x - bx, box.z - bz);
      if (d < boxDist && (world.mode !== 'showdown' || Math.hypot(box.x, box.z) < world.poisonRadius - 6)) {
        boxDist = d;
        nearestBox = box;
      }
    }

    if (nearestBox) {
      this.state = 'loot';
      const aim = Math.atan2(nearestBox.x - bx, nearestBox.z - bz);
      this.cachedAim = aim;
      if (boxDist < bot.bulletRange && bot.ammo >= 1 && bot.fireCooldown <= 0 && bot.silenceTimer <= 0) {
        if (bot.config.attackType === 'lob' || hasWallLineOfSight(bx, bz, nearestBox.x, nearestBox.z, world.walls)) {
          out.shouldFire = true;
          out.fireDist = Math.max(6, Math.min(bot.bulletRange, boxDist));
        }
      }
      if (boxDist > 4.6) {
        this.steerMove(bot, aim, 1.0, world);
      } else {
        this.cachedVx = 0;
        this.cachedVz = 0;
      }
      return this.packOutput(out);
    }

    // 8. Roam / control center / opportunistic jump pad
    this.state = 'roam';
    if (world.mode === 'gemgrab') {
      const laneZ = (bot.team === 1 ? -1 : 1) * 4;
      const gx = (Math.random() - 0.5) * 16 - bx;
      const gz = laneZ + (Math.random() - 0.5) * 12 - bz;
      const a = Math.atan2(gx, gz);
      this.steerMove(bot, a, 0.88, world);
      this.cachedAim = a;
    } else {
      const distC = Math.hypot(bx, bz);
      if (distC > 46) {
        // Use jump pad if right next to one and it launches closer to center
        for (const jp of world.jumpPads) {
          if (bot.jumpPadCooldown <= 0 && Math.hypot(jp.x - bx, jp.z - bz) < 10 && Math.hypot(jp.tx, jp.tz) < distC - 8) {
            const aJp = Math.atan2(jp.x - bx, jp.z - bz);
            this.steerMove(bot, aJp, 0.92, world);
            this.cachedAim = aJp;
            return this.packOutput(out);
          }
        }
        const toCenter = Math.atan2(-bx, -bz);
        this.steerMove(bot, toCenter, 0.76, world);
        this.cachedAim = toCenter;
      } else if (Math.random() < 0.4) {
        const rAngle = Math.random() * Math.PI * 2;
        this.steerMove(bot, rAngle, 0.62, world);
        this.cachedAim = rAngle;
      }
    }

    return this.packOutput(out);
  }

  private packOutput(out: BotActionOutput): BotActionOutput {
    out.moveVx = this.cachedVx;
    out.moveVz = this.cachedVz;
    out.aimAngle = this.cachedAim;
    return out;
  }

  /**
   * Detects incoming enemy rockets and enemy lobbed tire landing zones and returns an evasion angle.
   */
  private findProjectileDodgeAngle(bot: Fighter, world: BotWorldContext): number | null {
    const bx = bot.mesh.position.x;
    const bz = bot.mesh.position.z;

    for (let i = 0; i < world.projectiles.length; i++) {
      const p = world.projectiles[i];
      if (!p.active || !p.owner || p.owner === bot) continue;
      if (world.mode === 'gemgrab' && p.owner.team === bot.team) continue;

      if (p.isLob) {
        const dLand = Math.hypot(bx - p.landX, bz - p.landZ);
        if (dLand < 5.6) {
          return Math.atan2(bx - p.landX, bz - p.landZ);
        }
      } else if (p.isRocket) {
        const rx = bx - p.mesh.position.x;
        const rz = bz - p.mesh.position.z;
        const dist = Math.hypot(rx, rz);
        if (dist > 18 || dist < 0.1) continue;
        const forward = rx * p.dirX + rz * p.dirZ;
        if (forward > 0 && forward < 16) {
          const lateral = rx * -p.dirZ + rz * p.dirX;
          if (Math.abs(lateral) < 4.2) {
            const side = lateral >= 0 ? 1 : -1;
            return Math.atan2(-p.dirZ * side, p.dirX * side);
          }
        }
      }
    }
    return null;
  }

  private steerMove(bot: Fighter, desiredAngle: number, speedMult: number, world: BotWorldContext): void {
    const sm = speedMult * bot.getSpeedMultiplier();
    const checkDist = 3.5;
    const angles = [0, 0.55, -0.55, 1.15, -1.15, 1.85, -1.85, Math.PI];

    if (this.unstuckTimer > 0) {
      this.cachedVx = Math.sin(this.unstuckAngle) * bot.speed * sm;
      this.cachedVz = Math.cos(this.unstuckAngle) * bot.speed * sm;
      return;
    }

    const bx = bot.mesh.position.x;
    const bz = bot.mesh.position.z;

    for (const offset of angles) {
      const a = desiredAngle + offset;
      const testX = bx + Math.sin(a) * checkDist;
      const testZ = bz + Math.cos(a) * checkDist;
      if (isPointBlockedByWalls(testX, testZ, bot.radius, world.walls, world.arenaHalf)) continue;

      let trapDanger = false;
      for (const tr of world.traps) {
        if (tr.ownerId !== bot.uid && (world.mode !== 'gemgrab' || tr.ownerTeam !== bot.team)) {
          if (Math.hypot(testX - tr.mesh.position.x, testZ - tr.mesh.position.z) < tr.radius + 1.65) {
            trapDanger = true;
            break;
          }
        }
      }
      if (!trapDanger) {
        this.cachedVx = Math.sin(a) * bot.speed * sm;
        this.cachedVz = Math.cos(a) * bot.speed * sm;
        return;
      }
    }

    this.cachedVx = Math.sin(desiredAngle) * bot.speed * sm;
    this.cachedVz = Math.cos(desiredAngle) * bot.speed * sm;
  }
}
