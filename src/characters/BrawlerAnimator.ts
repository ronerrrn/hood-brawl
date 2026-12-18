import * as THREE from 'three';
import type { AttackType, BrawlerId } from '../data';
import type { HumanoidRig } from './HumanoidRig';

export interface BrawlerAnimInput {
  isLobby?: boolean;
  moveX?: number;
  moveZ?: number;
  speedRatio?: number;
  aimAngle?: number;
  isAiming?: boolean;
}

function wrapAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  const diff = wrapAngle(target - current);
  return wrapAngle(current + diff * (1 - Math.exp(-lambda * dt)));
}

function dampValue(current: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

const HIT_FLASH_DURATION = 0.08;

/**
 * Procedural animator driving idle breathing, blinking, spring-damper accessories,
 * run stride cycle, decoupled upper-body aimTwist, 10 distinct attack animations,
 * signature supers, squash-and-stretch hit + 0.08s hitFlash, and 10 lobby poses.
 */
export class BrawlerAnimator {
  private readonly rig: HumanoidRig;

  private walkPhase = 0;
  private legYaw = 0;
  private hasInitializedYaw = false;
  private aimBlend = 0;

  private attackTimer = 0;
  private attackDuration = 0.28;
  private activeAttackType: AttackType = 'single';

  private superTimer = 0;
  private superDuration = 0.58;

  private hitSquash = 0;
  private hitFlashTimer = 0;
  private hitDirX = 0;
  private hitDirZ = 0;

  private lobbyJumpY = 0;
  private lobbyJumpVel = 0;
  private lobbyReactTimer = 0;

  private blinkTimer = 2.6;
  private blinkDuration = 0.13;
  private blinkProgress = 0;

  private prevWorldPos = new THREE.Vector3();
  private hasPrevWorldPos = false;
  private prevRootYaw = 0;
  private readonly tmpWorldPos = new THREE.Vector3();

  constructor(rig: HumanoidRig) {
    this.rig = rig;
    this.prevRootYaw = rig.root.rotation.y;
  }

  triggerAttack(attackType?: AttackType): void {
    this.activeAttackType = attackType ?? this.getDefaultAttackType(this.rig.brawlerId);
    this.attackDuration = this.activeAttackType === 'cleave' || this.activeAttackType === 'lob' ? 0.36 : 0.28;
    this.attackTimer = this.attackDuration;
    this.aimBlend = 1.0;
  }

  triggerSuper(): void {
    this.superDuration = 0.6;
    this.superTimer = this.superDuration;
    this.aimBlend = 1.0;
  }

  triggerHit(impulseX = 0, impulseZ = -1): void {
    this.hitSquash = 1.0;
    this.hitFlashTimer = HIT_FLASH_DURATION;
    const len = Math.hypot(impulseX, impulseZ);
    if (len > 0.001) {
      this.hitDirX = impulseX / len;
      this.hitDirZ = impulseZ / len;
    } else {
      this.hitDirX = 0;
      this.hitDirZ = -1;
    }
  }

  triggerLobbyReact(flash = true): void {
    this.lobbyJumpVel = 4.8;
    this.lobbyReactTimer = 0.55;
    if (flash) {
      this.hitFlashTimer = HIT_FLASH_DURATION;
    }
  }

  update(dt: number, elapsed: number, input: BrawlerAnimInput = {}): void {
    const safeDt = Math.min(dt, 0.05);

    this.resetJoints();

    if (input.isLobby) {
      this.updateLobbyPose(safeDt, elapsed);
    } else {
      this.updateBattlePose(safeDt, elapsed, input);
    }

    this.updateAttackLayer(safeDt);
    this.updateSuperLayer(safeDt);
    this.updateHitAndFlash(safeDt);
    this.updateBlink(safeDt);
    this.updateSpringChains(safeDt, elapsed);
  }

  private getDefaultAttackType(id: BrawlerId): AttackType {
    switch (id) {
      case 'kolyan':
        return 'single';
      case 'mishanya':
        return 'shotgun';
      case 'senya':
        return 'triple';
      case 'don':
        return 'rocket';
      case 'vasya':
        return 'steam';
      case 'zurab':
        return 'cleave';
      case 'lyuska':
        return 'ricochet';
      case 'fedya':
        return 'poison';
      case 'zhora':
        return 'lob';
      case 'arkasha':
        return 'chain';
    }
  }

  private resetJoints(): void {
    const r = this.rig;
    const p = r.proportions;
    const legTotal = p.thighLen + p.shinLen + p.footHeight;
    const basePelvisY = p.pelvisY > 0 ? p.pelvisY : legTotal;

    r.pelvis.position.set(0, basePelvisY, 0);
    r.pelvis.rotation.set(0, 0, 0);
    r.pelvis.scale.set(1, 1, 1);

    r.spine.rotation.set(0, 0, 0);
    r.chest.rotation.set(0, 0, 0);
    r.chest.scale.set(1, 1, 1);
    r.neck.rotation.set(0, 0, 0);
    r.head.rotation.set(0, 0, 0);

    r.shoulderL.rotation.set(0, 0, 0);
    r.upperArmL.rotation.set(0, 0, 0);
    r.forearmL.rotation.set(0, 0, 0);
    r.handL.rotation.set(0, 0, 0);

    r.shoulderR.rotation.set(0, 0, 0);
    r.upperArmR.rotation.set(0, 0, 0);
    r.forearmR.rotation.set(0, 0, 0);
    r.handR.rotation.set(0, 0, 0);
    r.weaponSocket.rotation.set(Math.PI * 0.5, 0, 0);
    r.weaponGroup.rotation.set(0, 0, 0);
    if (r.offhandWeaponGroup) {
      r.offhandWeaponGroup.rotation.set(r.brawlerId === 'lyuska' ? Math.PI * 0.5 : 0, 0, 0);
    }

    r.hipL.rotation.set(0, 0, 0);
    r.thighL.rotation.set(0, 0, 0);
    r.shinL.rotation.set(0, 0, 0);
    r.footL.rotation.set(0, 0, 0);

    r.hipR.rotation.set(0, 0, 0);
    r.thighR.rotation.set(0, 0, 0);
    r.shinR.rotation.set(0, 0, 0);
    r.footR.rotation.set(0, 0, 0);
  }

  private updateLobbyPose(dt: number, elapsed: number): void {
    const r = this.rig;
    const id = r.brawlerId;
    const breath = Math.sin(elapsed * 2.6);
    const sway = Math.sin(elapsed * 1.65);

    // Heroic wide lobby stance
    r.hipL.rotation.set(-0.08, 0.14, 0.08);
    r.hipR.rotation.set(0.06, -0.14, -0.08);
    r.shinL.rotation.x = 0.08;
    r.shinR.rotation.x = 0.08;
    r.footL.rotation.x = -0.02;
    r.footR.rotation.x = -0.06;

    r.pelvis.position.y += breath * 0.032;
    r.spine.rotation.x = 0.04 + breath * 0.025;
    r.chest.scale.set(1 + breath * 0.018, 1 + breath * 0.012, 1 + breath * 0.018);
    r.head.rotation.y = sway * 0.12;
    r.head.rotation.x = Math.sin(elapsed * 1.9) * 0.04;

    // Signature per-brawler lobby pose
    switch (id) {
      case 'kolyan':
        r.pelvis.rotation.y = -0.18;
        r.chest.rotation.y = 0.24;
        r.upperArmR.rotation.set(-0.78, -0.25, -0.28);
        r.forearmR.rotation.set(-0.85, 0, 0);
        r.upperArmL.rotation.set(0.14, 0, 0.34);
        r.forearmL.rotation.set(-0.45, 0, 0);
        break;
      case 'mishanya':
        r.pelvis.rotation.y = 0.12;
        r.chest.rotation.y = -0.15;
        r.upperArmR.rotation.set(-0.55, 0.2, -0.25);
        r.forearmR.rotation.set(-1.1, 0, 0);
        r.upperArmL.rotation.set(0.1, 0, 0.36);
        r.forearmL.rotation.set(-0.75, 0, -0.35);
        break;
      case 'senya':
        r.pelvis.position.y -= 0.06;
        r.hipL.rotation.x = -0.26;
        r.shinL.rotation.x = 0.42;
        r.hipR.rotation.x = 0.22;
        r.shinR.rotation.x = 0.36;
        r.spine.rotation.x = 0.22;
        r.upperArmR.rotation.set(-0.62, -0.22, -0.36);
        r.forearmR.rotation.set(-0.68, 0, 0);
        r.upperArmL.rotation.set(0.45, 0, 0.42);
        r.forearmL.rotation.set(-0.5, 0, 0);
        break;
      case 'don':
        r.chest.rotation.x = -0.06;
        r.upperArmR.rotation.set(-1.05, 0.1, -0.24);
        r.forearmR.rotation.set(-1.15, 0, 0);
        r.upperArmL.rotation.set(0.12, 0, 0.34);
        r.forearmL.rotation.set(-0.85, 0, -0.45);
        r.head.rotation.z = sway * 0.05;
        break;
      case 'vasya':
        r.upperArmR.rotation.set(-0.72, -0.15, -0.24);
        r.forearmR.rotation.set(-0.7, 0, 0);
        r.upperArmL.rotation.set(-0.22, 0.15, 0.3);
        r.forearmL.rotation.set(-0.65, 0, 0);
        break;
      case 'zurab':
        r.chest.rotation.x = -0.04;
        r.upperArmR.rotation.set(-0.88, -0.1, -0.32);
        r.forearmR.rotation.set(-0.95, 0, 0);
        r.upperArmL.rotation.set(-0.32, 0.2, 0.44);
        r.forearmL.rotation.set(-0.9, 0, 0.25);
        break;
      case 'lyuska':
        r.pelvis.rotation.z = 0.07;
        r.spine.rotation.z = -0.06;
        r.upperArmR.rotation.set(-0.55 + breath * 0.04, -0.25, -0.42);
        r.forearmR.rotation.set(-0.65, 0, 0);
        r.upperArmL.rotation.set(-0.55 - breath * 0.04, 0.25, 0.42);
        r.forearmL.rotation.set(-0.65, 0, 0);
        if (r.offhandWeaponGroup) {
          r.offhandWeaponGroup.rotation.y = elapsed * 2.2;
        }
        break;
      case 'fedya':
        r.upperArmR.rotation.set(-0.92, 0.25, -0.22);
        r.forearmR.rotation.set(-0.75, 0, 0);
        r.upperArmL.rotation.set(0.15, 0, 0.28);
        r.forearmL.rotation.set(-0.65, 0, -0.35);
        r.head.rotation.z = -0.06 + sway * 0.05;
        break;
      case 'zhora':
        r.upperArmR.rotation.set(-0.46, -0.18, -0.34);
        r.forearmR.rotation.set(-0.62, 0, 0);
        r.upperArmL.rotation.set(0.12, 0, 0.36);
        r.forearmL.rotation.set(-0.85, 0, -0.38);
        break;
      case 'arkasha':
        r.upperArmR.rotation.set(-0.82, -0.2, -0.26);
        r.forearmR.rotation.set(-0.58, 0, 0);
        r.upperArmL.rotation.set(-0.22, 0.24, 0.22);
        r.forearmL.rotation.set(-1.15, 0, -0.3);
        break;
    }

    // Idle micro-sway on arms
    r.upperArmR.rotation.x += Math.sin(elapsed * 2.2) * 0.04;
    r.upperArmL.rotation.x += Math.cos(elapsed * 2.0) * 0.04;

    // Lobby tap / jump flourish
    if (this.lobbyJumpY > 0 || this.lobbyJumpVel > 0) {
      this.lobbyJumpY += this.lobbyJumpVel * dt;
      this.lobbyJumpVel -= 18.5 * dt;
      if (this.lobbyJumpY <= 0) {
        this.lobbyJumpY = 0;
        this.lobbyJumpVel = 0;
        this.hitSquash = Math.max(this.hitSquash, 0.45);
      }
    }
    if (this.lobbyReactTimer > 0) {
      this.lobbyReactTimer = Math.max(0, this.lobbyReactTimer - dt);
      const t = Math.sin((this.lobbyReactTimer / 0.55) * Math.PI);
      r.upperArmL.rotation.x -= t * 1.1;
      r.upperArmR.rotation.x -= t * 0.7;
      r.chest.rotation.x -= t * 0.14;
    }
    r.pelvis.position.y += this.lobbyJumpY;
  }

  private updateBattlePose(dt: number, elapsed: number, input: BrawlerAnimInput): void {
    const r = this.rig;
    const moveX = input.moveX ?? 0;
    const moveZ = input.moveZ ?? 0;
    const moveMag = Math.hypot(moveX, moveZ);
    const speedRatio = THREE.MathUtils.clamp(input.speedRatio ?? moveMag, 0, 1);
    const isMoving = speedRatio > 0.04 && moveMag > 0.01;
    const hasAim = input.aimAngle !== undefined;
    const aimAngle = input.aimAngle ?? (isMoving ? Math.atan2(moveX, moveZ) : this.legYaw);

    if (!this.hasInitializedYaw) {
      this.legYaw = aimAngle;
      r.root.rotation.y = this.legYaw;
      this.hasInitializedYaw = true;
    }

    let strideSign = 1;
    if (isMoving) {
      const moveAngle = Math.atan2(moveX, moveZ);
      if (hasAim) {
        const diff = wrapAngle(aimAngle - moveAngle);
        if (Math.abs(diff) > Math.PI * 0.58) {
          // Backpedal while aiming forward (like Brawl Stars kiting)
          strideSign = -1;
          this.legYaw = dampAngle(this.legYaw, wrapAngle(moveAngle + Math.PI), 14, dt);
        } else {
          this.legYaw = dampAngle(this.legYaw, moveAngle, 14, dt);
        }
      } else {
        this.legYaw = dampAngle(this.legYaw, moveAngle, 14, dt);
      }
    } else if (hasAim) {
      const standingDiff = wrapAngle(aimAngle - this.legYaw);
      if (Math.abs(standingDiff) > 0.35 || input.isAiming) {
        this.legYaw = dampAngle(this.legYaw, aimAngle, 10, dt);
      }
    }

    r.root.rotation.y = this.legYaw;

    // Decoupled upper-body aimTwist
    const rawTwist = hasAim ? wrapAngle(aimAngle - this.legYaw) : 0;
    const twist = THREE.MathUtils.clamp(rawTwist, -1.15, 1.15);
    r.spine.rotation.y = twist * 0.45;
    r.chest.rotation.y = twist * 0.55;
    r.neck.rotation.y = -twist * 0.1;

    // Smooth aim arm blend
    const targetAimBlend = input.isAiming || this.attackTimer > 0 || this.superTimer > 0 ? 1.0 : hasAim ? 0.62 : 0.2;
    this.aimBlend = dampValue(this.aimBlend, targetAimBlend, 12, dt);

    // Idle breathing baseline
    const breath = Math.sin(elapsed * 3.1);
    r.pelvis.position.y += breath * 0.025 * (1 - speedRatio);
    r.chest.scale.setScalar(1 + breath * 0.015 * (1 - speedRatio));

    // Run cycle
    if (isMoving) {
      this.walkPhase += dt * (9.5 + speedRatio * 5.0) * strideSign;
      const s = Math.sin(this.walkPhase);
      const c = Math.cos(this.walkPhase);

      r.hipL.rotation.x = -s * 0.84 * speedRatio;
      r.hipR.rotation.x = s * 0.84 * speedRatio;

      r.shinL.rotation.x = Math.max(0.06, Math.sin(this.walkPhase - 0.55 * strideSign) * 0.92) * speedRatio;
      r.shinR.rotation.x = Math.max(0.06, -Math.sin(this.walkPhase - 0.55 * strideSign) * 0.92) * speedRatio;

      r.footL.rotation.x = c * 0.32 * speedRatio;
      r.footR.rotation.x = -c * 0.32 * speedRatio;

      r.pelvis.position.y += Math.abs(s) * 0.095 * speedRatio;
      r.pelvis.rotation.y += s * 0.12 * speedRatio;
      r.spine.rotation.x += 0.18 * speedRatio * strideSign;
      r.chest.rotation.z = -c * 0.06 * speedRatio;

      // Offhand arm swing opposite to left leg
      r.upperArmL.rotation.x = s * 0.72 * speedRatio;
      r.upperArmL.rotation.z = 0.22;
      r.forearmL.rotation.x = -0.45 - Math.max(0, -s) * 0.35 * speedRatio;
    } else {
      r.hipL.rotation.z = 0.06;
      r.hipR.rotation.z = -0.06;
      r.shinL.rotation.x = 0.06;
      r.shinR.rotation.x = 0.06;
      r.upperArmL.rotation.set(0.08 + Math.sin(elapsed * 2.2) * 0.05, 0, 0.24);
      r.forearmL.rotation.x = -0.42;
    }

    // Weapon arm aim pose
    const idleArmRx = -0.48 + breath * 0.04;
    const idleForearmRx = -0.68;
    const aimArmRx = -Math.PI * 0.43;
    const aimForearmRx = -Math.PI * 0.07;

    const runRightArmOffset = isMoving ? -Math.sin(this.walkPhase) * 0.32 * speedRatio * (1 - this.aimBlend * 0.75) : 0;
    r.upperArmR.rotation.x = THREE.MathUtils.lerp(idleArmRx, aimArmRx, this.aimBlend) + runRightArmOffset;
    r.upperArmR.rotation.z = -0.18;
    r.forearmR.rotation.x = THREE.MathUtils.lerp(idleForearmRx, aimForearmRx, this.aimBlend);
  }

  private updateAttackLayer(dt: number): void {
    if (this.attackTimer <= 0) return;
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    const p = 1 - this.attackTimer / Math.max(0.01, this.attackDuration); // 0 -> 1
    const snap = Math.sin(p * Math.PI);
    const kick = Math.sin(Math.min(1, p * 2.2) * Math.PI);
    const r = this.rig;

    switch (this.activeAttackType) {
      case 'single': // Kolyan slingshot pull & snap
        r.upperArmR.rotation.x -= kick * 0.22;
        r.forearmR.rotation.x -= (1 - p) * 0.35;
        r.upperArmL.rotation.set(-1.05 * snap, -0.35 * snap, 0.12);
        r.chest.rotation.x -= kick * 0.12;
        break;
      case 'shotgun': // Mishanya heavy shoulder recoil
        r.upperArmR.rotation.x -= kick * 0.36;
        r.chest.rotation.x -= kick * 0.28;
        r.spine.rotation.x -= kick * 0.15;
        r.upperArmL.rotation.set(-1.15 * snap, -0.25, 0.1);
        break;
      case 'triple': // Senya dual-hand coin fan flick
        r.upperArmR.rotation.x = -1.45 + snap * 0.9;
        r.upperArmR.rotation.y = (0.5 - p) * 0.95;
        r.upperArmL.rotation.x = -1.25 * snap;
        r.upperArmL.rotation.y = -(0.5 - p) * 0.65;
        r.chest.rotation.y += (0.5 - p) * 0.45;
        break;
      case 'rocket': // Don heavy launcher kickback
        r.upperArmR.rotation.x -= kick * 0.42;
        r.chest.rotation.x -= kick * 0.34;
        r.pelvis.position.y -= kick * 0.08;
        break;
      case 'steam': // Vasya braced hose vibration
        r.upperArmR.rotation.x += Math.sin(p * Math.PI * 6) * 0.09;
        r.chest.rotation.x -= snap * 0.14;
        r.upperArmL.rotation.set(-1.1 * snap, -0.2, 0.15);
        break;
      case 'cleave': {
        // Zurab wide crowbar windup & sweeping smash
        const swing = p < 0.35 ? -p / 0.35 : (p - 0.35) / 0.65;
        if (p < 0.35) {
          r.chest.rotation.y -= swing * 0.65;
          r.upperArmR.rotation.set(-2.1 * swing, -0.45 * swing, -0.45);
        } else {
          const arc = Math.sin(swing * Math.PI);
          r.chest.rotation.y += arc * 0.85;
          r.chest.rotation.x += arc * 0.36;
          r.upperArmR.rotation.set(-0.95 - arc * 0.5, 0.55 * arc, -0.25);
          r.weaponGroup.rotation.x += arc * 0.65;
        }
        break;
      }
      case 'ricochet': // Lyuska alternating twin-disk flick
        r.upperArmR.rotation.set(-1.35, -0.45 + p * 0.9, -0.35);
        r.upperArmL.rotation.set(-1.15 * snap, 0.45 - p * 0.8, 0.35);
        r.chest.rotation.y += Math.sin(p * Math.PI * 2) * 0.28;
        if (r.offhandWeaponGroup) {
          r.offhandWeaponGroup.rotation.y += p * Math.PI * 2;
        }
        r.weaponGroup.rotation.y += p * Math.PI * 2;
        break;
      case 'poison': // Fedya crisp syringe jab
        r.upperArmR.rotation.x -= snap * 0.18;
        r.forearmR.rotation.x += snap * 0.22;
        r.chest.rotation.x += snap * 0.16;
        break;
      case 'lob': {
        // Zhora overhead tire heave
        const lift = p < 0.4 ? p / 0.4 : 1 - (p - 0.4) / 0.6;
        r.upperArmR.rotation.x = -1.35 - lift * 1.15;
        r.upperArmL.rotation.x = -1.15 - lift * 0.95;
        r.chest.rotation.x += (p > 0.4 ? 0.34 : -0.22) * snap;
        break;
      }
      case 'chain': // Arkasha sharp Tesla coil zap thrust
        r.upperArmR.rotation.x -= kick * 0.28;
        r.chest.rotation.x += kick * 0.15;
        r.weaponGroup.rotation.z = Math.sin(p * Math.PI * 4) * 0.16;
        break;
    }
  }

  private updateSuperLayer(dt: number): void {
    if (this.superTimer <= 0) return;
    this.superTimer = Math.max(0, this.superTimer - dt);
    const p = 1 - this.superTimer / Math.max(0.01, this.superDuration);
    const arc = Math.sin(p * Math.PI);
    const r = this.rig;

    switch (r.brawlerId) {
      case 'zurab':
      case 'mishanya':
        // Power leap / bull charge slam
        r.pelvis.position.y += arc * 0.55;
        r.spine.rotation.x += arc * 0.38;
        r.upperArmL.rotation.x -= arc * 1.2;
        r.upperArmR.rotation.x -= arc * 1.2;
        break;
      case 'lyuska':
      case 'vasya':
      case 'senya':
        // Spin flourish / stealth vanish crouch
        r.chest.rotation.y += p * Math.PI * 2;
        r.upperArmL.rotation.z = 0.9 * arc;
        r.upperArmR.rotation.z = -0.9 * arc;
        r.pelvis.position.y += arc * 0.22;
        break;
      default:
        // Dramatic heroic super raise
        r.pelvis.position.y += arc * 0.26;
        r.chest.rotation.x -= arc * 0.2;
        r.upperArmL.rotation.x -= arc * 1.35;
        r.upperArmR.rotation.x -= arc * 0.55;
        break;
    }
  }

  private updateHitAndFlash(dt: number): void {
    const r = this.rig;

    if (this.hitSquash > 0) {
      this.hitSquash = Math.max(0, this.hitSquash - dt * 5.2);
      const s = Math.sin(this.hitSquash * Math.PI);
      const sy = 1 - s * 0.17;
      const sxz = 1 + s * 0.11;
      r.pelvis.scale.set(sxz, sy, sxz);
      r.spine.rotation.x += this.hitDirZ * s * 0.22;
      r.spine.rotation.z -= this.hitDirX * s * 0.18;
    }

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    }

    const flashAmount = this.hitFlashTimer > 0 ? this.hitFlashTimer / HIT_FLASH_DURATION : 0;
    for (const mat of r.toonMaterials) {
      if (mat.uniforms.uHitFlash) {
        mat.uniforms.uHitFlash.value = flashAmount;
      }
    }
  }

  private updateBlink(dt: number): void {
    const face = this.rig.face;
    if (!face.blinkSupported) return;

    if (this.blinkProgress > 0) {
      this.blinkProgress -= dt;
      const norm = 1 - Math.max(0, this.blinkProgress) / this.blinkDuration;
      const close = Math.sin(norm * Math.PI);
      const sy = Math.max(0.08, 1 - close * 0.92);
      if (face.eyeL) face.eyeL.scale.y = sy;
      if (face.eyeR && this.rig.brawlerId !== 'lyuska') face.eyeR.scale.y = sy;
    } else {
      if (face.eyeL) face.eyeL.scale.y = 1;
      if (face.eyeR && this.rig.brawlerId !== 'lyuska') face.eyeR.scale.y = 1;
      this.blinkTimer -= dt;
      if (this.blinkTimer <= 0) {
        this.blinkTimer = 2.4 + Math.random() * 2.4;
        this.blinkProgress = this.blinkDuration;
      }
    }
  }

  private updateSpringChains(dt: number, elapsed: number): void {
    const chains = this.rig.springChains;
    if (chains.length === 0) return;

    this.rig.root.getWorldPosition(this.tmpWorldPos);
    let velForward = 0;
    let velRight = 0;
    if (this.hasPrevWorldPos && dt > 0.0001) {
      const dx = (this.tmpWorldPos.x - this.prevWorldPos.x) / dt;
      const dz = (this.tmpWorldPos.z - this.prevWorldPos.z) / dt;
      const yaw = this.rig.root.rotation.y;
      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);
      velForward = dx * sinY + dz * cosY;
      velRight = dx * cosY - dz * sinY;
    }
    this.prevWorldPos.copy(this.tmpWorldPos);
    this.hasPrevWorldPos = true;

    const angVel = dt > 0.0001 ? wrapAngle(this.rig.root.rotation.y - this.prevRootYaw) / dt : 0;
    this.prevRootYaw = this.rig.root.rotation.y;

    const windX = Math.sin(elapsed * 3.8) * 0.06;
    const windZ = Math.cos(elapsed * 2.9) * 0.05;

    for (let i = 0; i < chains.length; i++) {
      const b = chains[i];
      const lagScale = 0.032 + i * 0.014;
      const targetX = THREE.MathUtils.clamp(
        b.restRotX + velForward * lagScale + (b.gravityBias ?? 0) + windX,
        -b.maxAngle,
        b.maxAngle
      );
      const targetZ = THREE.MathUtils.clamp(
        b.restRotZ - velRight * lagScale - angVel * 0.045 + windZ,
        -b.maxAngle,
        b.maxAngle
      );

      const accX = (targetX - b.curX) * b.stiffness - b.velX * b.damping;
      const accZ = (targetZ - b.curZ) * b.stiffness - b.velZ * b.damping;

      b.velX += accX * dt;
      b.velZ += accZ * dt;
      b.curX = THREE.MathUtils.clamp(b.curX + b.velX * dt, -b.maxAngle, b.maxAngle);
      b.curZ = THREE.MathUtils.clamp(b.curZ + b.velZ * dt, -b.maxAngle, b.maxAngle);

      b.pivot.rotation.x = b.curX;
      b.pivot.rotation.z = b.curZ;
    }
  }
}
