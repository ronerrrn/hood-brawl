import * as THREE from 'three';
import {
  BRAWLERS,
  getBrawlerStatsAtLevel,
  type BrawlerConfig,
  type BrawlerId,
  type GameModeId
} from '../data';
import {
  BrawlerAnimator,
  buildBrawlerVisual,
  getMuzzleWorldPosition,
  type HumanoidRig
} from '../characters';
import { TextureFactory } from '../rendering/TextureFactory';
import { disposeObject3D } from '../rendering/ToonMaterials';
import type { JumpFlightState } from './CombatTypes';

export interface FighterInitOptions {
  uid: string;
  scene: THREE.Scene;
  brawlerId: BrawlerId;
  skinId: string;
  level: number;
  name: string;
  isBot: boolean;
  team: number;
  mode: GameModeId;
  x: number;
  z: number;
}

interface BillboardCache {
  hp: number;
  maxHp: number;
  stars: number;
  isGemMode: boolean;
  statusIcon: string;
  isPoisoned: boolean;
  ammo: number;
  reloadStep: number;
}

/**
 * Full 3D combat fighter wrapping Stage 2's stylized HumanoidRig + BrawlerAnimator
 * with 100% accurate Hood Brawl mechanics: 11 levels, Star Powers (lvl 7+),
 * out-of-combat regen (2.6s), bush stealth, status effects, dash, jump pad flight,
 * feet ring/aura, respawn shield bubble, and overhead 3D billboard.
 */
export class Fighter {
  readonly uid: string;
  readonly config: BrawlerConfig;
  readonly skinId: string;
  readonly name: string;
  readonly isBot: boolean;
  readonly team: number;
  readonly mode: GameModeId;
  readonly radius = 1.35;

  readonly level: number;
  readonly powerMult: number;
  readonly hasStarPower: boolean;

  readonly rig: HumanoidRig;
  readonly animator: BrawlerAnimator;
  readonly mesh: THREE.Group;

  // Combat stats
  maxHp: number;
  hp: number;
  speed: number;
  damage: number;
  bulletRange: number;
  maxAmmo: number;
  ammo: number;
  reloadSpeed: number;
  reloadTimer = 0;
  fireCooldown = 0;

  superPoints = 0;
  superRequirement: number;
  isSuperReady = false;

  powerCubes = 0;
  carriedGems = 0;
  kills = 0;

  // Motion & aiming
  vx = 0;
  vz = 0;
  aimAngle = 0;
  isAiming = false;
  isDead = false;
  respawnTimer = 0;

  // Visibility & bushes
  isInBush = false;
  isHiddenFromPlayer = false;
  revealTimer = 0;

  // Status & combat timers
  combatTimer = 0;
  regenVisualTimer = 0;
  smokeTickTimer = 0;
  shieldTimer = 0;
  knockbackTimer = 0;
  speedBoostTimer = 0;
  jumpPadCooldown = 0;

  stunTimer = 0;
  silenceTimer = 0;
  rootTimer = 0;
  slowTimer = 0;
  stealthTimer = 0;
  steamAuraTimer = 0;

  poisonTicks = 0;
  poisonDmg = 0;
  poisonOwner: Fighter | null = null;
  poisonInterval = 0;

  // Special motion states
  jumpFly: JumpFlightState | null = null;
  dashActive = false;
  dashTimer = 0;
  dashSpeed = 48;
  dashDirX = 0;
  dashDirZ = 0;
  dashDamage = 1100;
  dashHitSet = new Set<string>();

  // Visual attachments
  private readonly baseRingColor: number;
  private readonly feetRing: THREE.Mesh;
  private readonly feetRingMat: THREE.MeshBasicMaterial;
  private readonly feetAura: THREE.Sprite;
  private readonly feetAuraMat: THREE.SpriteMaterial;
  private readonly shieldMesh: THREE.Group;
  private readonly statusRing: THREE.Mesh;
  private readonly statusRingMat: THREE.MeshBasicMaterial;

  // Overhead billboard
  private readonly bbCanvas: HTMLCanvasElement;
  private readonly bbCtx: CanvasRenderingContext2D;
  private readonly bbTex: THREE.CanvasTexture;
  private readonly bbSprite: THREE.Sprite;
  private bbCache: BillboardCache | null = null;
  private lastOpacity = 1.0;

  constructor(opts: FighterInitOptions) {
    this.uid = opts.uid;
    this.config = BRAWLERS[opts.brawlerId];
    this.skinId = opts.skinId;
    this.name = opts.name;
    this.isBot = opts.isBot;
    this.team = opts.team;
    this.mode = opts.mode;

    const stats = getBrawlerStatsAtLevel(opts.brawlerId, opts.level);
    this.level = stats.level;
    this.powerMult = stats.mult;
    this.hasStarPower = stats.hasStarPower;

    this.maxHp = stats.hp;
    this.hp = stats.hp;
    this.speed = this.config.speed;
    this.damage = stats.damage;
    this.bulletRange = this.config.bulletRange;
    this.maxAmmo = this.config.maxAmmo || 3;
    this.ammo = this.maxAmmo;
    this.reloadSpeed = this.config.reloadTime;
    if (this.config.id === 'vasya' && this.hasStarPower && this.config.starPower.reloadMult) {
      this.reloadSpeed *= this.config.starPower.reloadMult;
    }
    if (opts.mode === 'blitz') {
      this.reloadSpeed *= 0.78;
    }
    this.superRequirement = this.config.superRequirement;

    const teamAffinity = !opts.isBot ? 'ally' : opts.mode === 'gemgrab' && opts.team === 1 ? 'ally' : 'enemy';
    this.rig = buildBrawlerVisual({
      brawlerId: opts.brawlerId,
      skinId: opts.skinId,
      team: teamAffinity
    });
    this.animator = new BrawlerAnimator(this.rig);
    this.mesh = this.rig.root;
    this.mesh.position.set(opts.x, 0, opts.z);

    // Feet ring + soft glow aura
    this.baseRingColor = !opts.isBot
      ? 0x22c55e
      : opts.mode === 'gemgrab' && opts.team === 1
        ? 0x38bdf8
        : 0xef4444;

    this.feetRingMat = new THREE.MeshBasicMaterial({
      color: this.baseRingColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: !opts.isBot ? 0.9 : 0.7
    });
    this.feetRing = new THREE.Mesh(new THREE.RingGeometry(1.36, 1.66, 26), this.feetRingMat);
    this.feetRing.rotation.x = -Math.PI / 2;
    this.feetRing.position.y = 0.06;
    this.mesh.add(this.feetRing);

    this.feetAuraMat = new THREE.SpriteMaterial({
      map: TextureFactory.createGlowTexture(),
      color: this.baseRingColor,
      transparent: true,
      opacity: !opts.isBot ? 0.34 : 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.feetAura = new THREE.Sprite(this.feetAuraMat);
    this.feetAura.scale.set(4.1, 4.1, 1);
    this.feetAura.position.y = 0.25;
    this.mesh.add(this.feetAura);

    // Holographic spawn/respawn shield bubble
    const shieldGrp = new THREE.Group();
    const bubble = new THREE.Mesh(
      new THREE.SphereGeometry(1.78, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    const orbit = new THREE.Mesh(
      new THREE.TorusGeometry(1.88, 0.07, 8, 24),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    orbit.rotation.x = Math.PI * 0.42;
    shieldGrp.add(bubble, orbit);
    shieldGrp.position.y = 1.35;
    shieldGrp.visible = false;
    this.shieldMesh = shieldGrp;
    this.mesh.add(this.shieldMesh);

    // Overhead status ring (stun / silence / root)
    this.statusRingMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    this.statusRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.09, 6, 18), this.statusRingMat);
    this.statusRing.rotation.x = Math.PI / 2;
    this.statusRing.position.y = 3.25;
    this.statusRing.visible = false;
    this.mesh.add(this.statusRing);

    // Overhead 3D HUD billboard
    this.bbCanvas = document.createElement('canvas');
    this.bbCanvas.width = 512;
    this.bbCanvas.height = 256;
    this.bbCtx = this.bbCanvas.getContext('2d')!;
    this.bbTex = new THREE.CanvasTexture(this.bbCanvas);
    this.bbTex.colorSpace = THREE.SRGBColorSpace;
    this.bbSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.bbTex,
        depthTest: false,
        toneMapped: false
      })
    );
    this.bbSprite.scale.set(8.6, 4.3, 1);
    this.bbSprite.position.set(0, 4.45, 0);
    this.bbSprite.userData.disposeOwnMap = true;
    this.mesh.add(this.bbSprite);

    this.updateBillboard(true, false);
    opts.scene.add(this.mesh);
  }

  getSpeedMultiplier(): number {
    let m = 1.0;
    if (this.stealthTimer > 0) m *= BRAWLERS.senya.superStats.speedMult ?? 1.35;
    if (this.steamAuraTimer > 0) m *= BRAWLERS.vasya.superStats.auraSpeedMult ?? 1.4;
    if (this.speedBoostTimer > 0) m *= 1.28;
    if (
      this.config.id === 'mishanya' &&
      this.hasStarPower &&
      this.hp < this.maxHp * (this.config.starPower.hpThreshold ?? 0.45)
    ) {
      m *= this.config.starPower.speedMult ?? 1.12;
    }
    if (this.slowTimer > 0) m *= 0.72;
    return m;
  }

  getMuzzlePos(out = new THREE.Vector3()): THREE.Vector3 {
    return getMuzzleWorldPosition(this.rig, out);
  }

  chargeSuper(amount = 1): boolean {
    if (this.isSuperReady) return false;
    this.superPoints += amount;
    if (this.superPoints >= this.superRequirement) {
      this.superPoints = this.superRequirement;
      this.isSuperReady = true;
      return true;
    }
    return false;
  }

  addPowerCube(): void {
    this.powerCubes++;
    this.maxHp += 400;
    this.hp += 400;
    this.damage = Math.floor(this.damage * 1.08);
    this.updateBillboard(true, false);
  }

  launchJump(targetX: number, targetZ: number): void {
    this.jumpFly = {
      startX: this.mesh.position.x,
      startZ: this.mesh.position.z,
      targetX,
      targetZ,
      age: 0,
      duration: 0.78,
      peakHeight: 9.0
    };
    this.dashActive = false;
    this.vx = 0;
    this.vz = 0;
  }

  respawnAt(x: number, z: number): void {
    this.isDead = false;
    this.hp = this.maxHp;
    this.ammo = this.maxAmmo;
    this.reloadTimer = 0;
    this.stunTimer = 0;
    this.silenceTimer = 0;
    this.rootTimer = 0;
    this.slowTimer = 0;
    this.poisonTicks = 0;
    this.poisonOwner = null;
    this.combatTimer = 0;
    this.dashActive = false;
    this.jumpFly = null;
    this.shieldTimer = 2.5;
    this.vx = 0;
    this.vz = 0;
    this.mesh.position.set(x, 0, z);
    this.mesh.visible = true;
    this.setOpacity(1.0);
    this.updateBillboard(true, false);
  }

  setOpacity(val: number): void {
    if (Math.abs(this.lastOpacity - val) < 0.01) return;
    this.lastOpacity = val;
    this.feetAura.visible = val >= 0.99;

    const isTranslucent = val < 0.99;
    for (const mat of this.rig.toonMaterials) {
      if (mat.uniforms.uOpacity) {
        mat.uniforms.uOpacity.value = val;
      }
      mat.transparent = isTranslucent;
      mat.depthWrite = !isTranslucent;
    }
    for (const oMat of this.rig.outlineMaterials) {
      if (oMat.uniforms.uOpacity) {
        oMat.uniforms.uOpacity.value = isTranslucent ? val * 0.35 : 1.0;
      }
      oMat.transparent = isTranslucent;
      oMat.depthWrite = !isTranslucent;
    }
  }

  updateVisuals(dt: number, elapsed: number, playerRef: Fighter | null, isLowQuality: boolean): void {
    if (this.isDead) {
      this.mesh.visible = false;
      return;
    }

    // Shield bubble animation
    this.shieldMesh.visible = this.shieldTimer > 0;
    if (this.shieldMesh.visible) {
      this.shieldMesh.rotation.y += dt * 2.6;
    }

    // Feet ring & aura state (Super ready gold / Gem carrier magenta / Team color)
    if (this.isSuperReady) {
      this.feetRingMat.color.setHex(0xfacc15);
      const pulse = 1.0 + Math.sin(elapsed * 12) * 0.14;
      this.feetRing.scale.set(pulse, pulse, 1);
      this.feetAuraMat.color.setHex(0xfacc15);
      this.feetAura.scale.set(4.8 * pulse, 4.8 * pulse, 1);
      this.feetAuraMat.opacity = 0.52;
    } else if (this.mode === 'gemgrab' && this.carriedGems >= 4) {
      this.feetRingMat.color.setHex(0xd946ef);
      const pulse = 1.0 + Math.sin(elapsed * 10) * 0.11;
      this.feetRing.scale.set(pulse, pulse, 1);
      this.feetAuraMat.color.setHex(0xd946ef);
      this.feetAura.scale.set(4.5 * pulse, 4.5 * pulse, 1);
      this.feetAuraMat.opacity = 0.45;
    } else {
      this.feetRingMat.color.setHex(this.baseRingColor);
      this.feetRing.scale.set(1, 1, 1);
      this.feetAuraMat.color.setHex(this.baseRingColor);
      this.feetAura.scale.set(4.1, 4.1, 1);
      this.feetAuraMat.opacity = !this.isBot ? 0.34 : 0.22;
    }

    // Status ring (stun / silence / root)
    if (this.stunTimer > 0 || this.silenceTimer > 0 || this.rootTimer > 0) {
      this.statusRing.visible = true;
      this.statusRingMat.color.setHex(
        this.stunTimer > 0 ? 0xfacc15 : this.silenceTimer > 0 ? 0x6366f1 : 0x84cc16
      );
      this.statusRing.rotation.z += dt * 6;
    } else {
      this.statusRing.visible = false;
    }

    // Contact shadow grounding during jump pad flight
    const airH = Math.max(0, this.mesh.position.y);
    this.rig.groundShadowAnchor.position.y = -airH;
    const airScale = Math.max(0.42, 1 - airH * 0.055);
    this.rig.contactShadow.scale.set(airScale, 1, airScale);

    // Visibility / bush stealth / Senya invisibility
    const isEnemyOfPlayer = this.isBot && !(this.mode === 'gemgrab' && this.team === 1);
    const nearPlayer =
      playerRef !== null &&
      !playerRef.isDead &&
      Math.hypot(
        this.mesh.position.x - playerRef.mesh.position.x,
        this.mesh.position.z - playerRef.mesh.position.z
      ) <= 9.0;

    if (
      isEnemyOfPlayer &&
      !this.jumpFly &&
      (this.stealthTimer > 0 ||
        (this.isInBush && this.poisonTicks <= 0 && this.revealTimer <= 0 && !nearPlayer))
    ) {
      this.isHiddenFromPlayer = true;
      this.mesh.visible = false;
    } else {
      this.isHiddenFromPlayer = false;
      this.mesh.visible = true;
      if (this.stealthTimer > 0 || (this.isInBush && this.poisonTicks <= 0)) {
        this.setOpacity(0.54);
      } else {
        this.setOpacity(1.0);
      }
    }

    // Drive Stage 2 procedural humanoid animator!
    const speedMag = Math.hypot(this.vx, this.vz);
    const maxSpd = Math.max(1, this.speed);
    this.animator.update(dt, elapsed, {
      isLobby: false,
      moveX: this.dashActive ? this.dashDirX : this.vx / maxSpd,
      moveZ: this.dashActive ? this.dashDirZ : this.vz / maxSpd,
      speedRatio: this.jumpFly ? 0 : this.dashActive ? 1 : Math.min(1, speedMag / maxSpd),
      aimAngle: this.aimAngle,
      isAiming: this.isAiming || this.fireCooldown > 0
    });

    if (this.mesh.visible) {
      this.updateBillboard(false, isLowQuality);
    }
  }

  updateBillboard(force = false, isLowQ = false): void {
    let statusIcon = '';
    let statusColor = '#FFC933';
    if (this.stunTimer > 0) {
      statusIcon = 'СТАН';
      statusColor = '#FFC933';
    } else if (this.silenceTimer > 0) {
      statusIcon = 'ЭМИ';
      statusColor = '#A66BFF';
    } else if (this.rootTimer > 0) {
      statusIcon = 'КАПКАН';
      statusColor = '#FF9F1C';
    } else if (this.poisonTicks > 0) {
      statusIcon = 'ЯД';
      statusColor = '#2CE67A';
    }

    const isGemMode = this.mode === 'gemgrab';
    const stars = isGemMode ? this.carriedGems : this.powerCubes;
    const roundedHp = Math.round(this.hp);
    const isPoisoned = this.poisonTicks > 0;
    const reloadStep =
      !this.isBot && this.ammo < this.maxAmmo
        ? Math.floor(Math.min(1, this.reloadTimer / this.reloadSpeed) * 16)
        : -1;

    if (!force && this.bbCache) {
      const prev = this.bbCache;
      const hpThreshold = Math.max(15, Math.round(this.maxHp * 0.01));
      const hpDirty =
        roundedHp !== prev.hp &&
        (roundedHp < prev.hp ||
          roundedHp >= this.maxHp ||
          roundedHp <= 0 ||
          Math.abs(roundedHp - prev.hp) >= hpThreshold);
      if (
        !hpDirty &&
        this.maxHp === prev.maxHp &&
        stars === prev.stars &&
        isGemMode === prev.isGemMode &&
        statusIcon === prev.statusIcon &&
        isPoisoned === prev.isPoisoned &&
        (this.isBot || (this.ammo === prev.ammo && reloadStep === prev.reloadStep))
      ) {
        return;
      }
    }

    this.bbCache = {
      hp: roundedHp,
      maxHp: this.maxHp,
      stars,
      isGemMode,
      statusIcon,
      isPoisoned,
      ammo: this.ammo,
      reloadStep
    };

    const ctx = this.bbCtx;
    ctx.clearRect(0, 0, 512, 256);

    ctx.font = '900 25px "Russo One", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0B1224';
    ctx.lineWidth = 6;
    const displayName = statusIcon ? `${this.name} • ${statusIcon}` : this.name;
    ctx.strokeText(displayName, 256, 26);
    ctx.fillStyle = statusIcon ? statusColor : '#ffffff';
    ctx.fillText(displayName, 256, 26);

    // Star / Gem badge pill
    const badgeW = 200;
    const badgeH = 62;
    const badgeX = 256 - badgeW / 2;
    const badgeY = 44;

    ctx.save();
    if (!isLowQ && stars > 0) {
      ctx.shadowColor = isGemMode ? 'rgba(217, 70, 239, 0.85)' : 'rgba(250, 204, 21, 0.85)';
      ctx.shadowBlur = 12;
    }
    const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX, badgeY + badgeH);
    badgeGrad.addColorStop(0, stars > 0 ? '#1e1b4b' : '#1e293b');
    badgeGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = badgeGrad;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 31);
    else ctx.rect(badgeX, badgeY, badgeW, badgeH);
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = stars > 0 ? 4.5 : 3.0;
    ctx.strokeStyle = stars > 0 ? (isGemMode ? '#d946ef' : '#facc15') : '#64748b';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(badgeX, badgeY, badgeW, badgeH, 31);
    else ctx.rect(badgeX, badgeY, badgeW, badgeH);
    ctx.stroke();

    // Star or Gem icon
    const iconX = badgeX + 48;
    const iconY = badgeY + badgeH / 2;
    ctx.save();
    ctx.beginPath();
    if (isGemMode) {
      ctx.moveTo(iconX, iconY - 19);
      ctx.lineTo(iconX + 16, iconY);
      ctx.lineTo(iconX, iconY + 19);
      ctx.lineTo(iconX - 16, iconY);
    } else {
      for (let i = 0; i < 5; i++) {
        const aOuter = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        const aInner = aOuter + Math.PI / 5;
        const ox = iconX + Math.cos(aOuter) * 21;
        const oy = iconY + Math.sin(aOuter) * 21;
        const ix = iconX + Math.cos(aInner) * 10;
        const iy = iconY + Math.sin(aInner) * 10;
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
    }
    ctx.closePath();
    ctx.fillStyle = stars > 0 ? (isGemMode ? '#e879f9' : '#fde047') : '#94a3b8';
    ctx.fill();
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();

    ctx.font = '900 42px "Russo One", sans-serif';
    ctx.fillStyle = stars > 0 ? (isGemMode ? '#f5d0fe' : '#fef08a') : '#cbd5e1';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 7;
    ctx.strokeText(`${stars}`, badgeX + 130, iconY + 1);
    ctx.fillText(`${stars}`, badgeX + 130, iconY + 1);

    // HP bar
    const barW = 420;
    const barH = 34;
    const barX = 256 - barW / 2;
    const barY = 116;

    ctx.fillStyle = '#090d16';
    ctx.fillRect(barX - 2, barY - 2, barW + 4, barH + 4);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(barX - 2, barY - 2, barW + 4, barH + 4);

    const pct = Math.max(0, this.hp / this.maxHp);
    let barColor = !this.isBot
      ? '#22c55e'
      : this.mode === 'gemgrab' && this.team === 1
        ? '#38bdf8'
        : '#ef4444';
    if (isPoisoned) barColor = '#10b981';

    ctx.fillStyle = barColor;
    ctx.fillRect(barX, barY, barW * pct, barH);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.fillRect(barX, barY, barW * pct, barH * 0.42);

    ctx.font = '900 18px "Russo One", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 4;
    const hpText = `${roundedHp} / ${this.maxHp}`;
    ctx.strokeText(hpText, 256, barY + barH / 2);
    ctx.fillText(hpText, 256, barY + barH / 2);

    // Player ammo slots beneath HP bar
    if (!this.isBot) {
      const slots = this.maxAmmo;
      const gap = 8;
      const slotW = (barW - gap * (slots - 1)) / slots;
      const slotY = 158;
      const slotH = 16;

      for (let i = 0; i < slots; i++) {
        const sx = barX + i * (slotW + gap);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(sx, slotY, slotW, slotH);
        if (i < this.ammo) {
          ctx.fillStyle = '#f97316';
          ctx.fillRect(sx + 2, slotY + 2, slotW - 4, slotH - 4);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(sx + 2, slotY + 2, slotW - 4, (slotH - 4) * 0.45);
        } else if (i === this.ammo) {
          const prog = Math.min(1, this.reloadTimer / this.reloadSpeed);
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(sx + 2, slotY + 2, (slotW - 4) * prog, slotH - 4);
        }
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, slotY, slotW, slotH);
      }
    }

    this.bbTex.needsUpdate = true;
  }

  dispose(scene: THREE.Scene): void {
    scene.remove(this.mesh);
    disposeObject3D(this.mesh);
  }
}
