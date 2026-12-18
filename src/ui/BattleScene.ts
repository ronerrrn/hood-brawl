import * as THREE from 'three';
import type { Engine, ISceneController, SceneEnterPayload } from '../core/Engine';
import type { QualityProfile } from '../core/QualityManager';
import { BRAWLERS, getBrawlerStatsAtLevel, type BrawlerId, type GameModeId } from '../data';
import { buildArena, resolveCircleWallCollisions, type BuiltArena } from '../arenas/ArenaBuilder';
import {
  BrawlerAnimator,
  buildBrawlerVisual,
  getMuzzleWorldPosition,
  type HumanoidRig
} from '../characters';
import { LightingRig } from '../rendering/LightingRig';
import {
  disposeObject3D,
  setObjectContactShadowsVisible,
  setObjectOutlinesVisible,
  syncObjectToonLighting
} from '../rendering/ToonMaterials';
import { VfxManager } from '../vfx/VfxManager';
import type { AudioManager } from '../audio/AudioManager';

export interface BattleSceneDeps {
  engine: Engine;
  audio: AudioManager;
}

/**
 * Playable Stage 1 Battle Scene running inside the single shared Engine WebGLRenderer.
 * Demonstrates stylized 3D toon arena, player movement + wall collisions, camera follow,
 * HDR Selective Bloom VFX, hitFlash, and quality preset switching.
 */
export class BattleScene implements ISceneController {
  readonly mode = 'battle' as const;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;

  private readonly engine: Engine;
  private readonly audio: AudioManager;
  private readonly lightingRig: LightingRig;
  private readonly vfx: VfxManager;
  private readonly cameraOffset = new THREE.Vector3(0, 32, 21);
  private readonly desiredCamPos = new THREE.Vector3();

  private arena: BuiltArena | null = null;
  private playerRig: HumanoidRig | null = null;
  private playerAnimator: BrawlerAnimator | null = null;
  private playerConfig = BRAWLERS.kolyan;
  private playerMaxHp = 3350;
  private playerAmmo = 3;
  private readonly maxAmmo = 3;
  private reloadTimer = 0;
  private superCharge = 0;
  private shakeIntensity = 0;
  private lastAimAngle = 0;
  private readonly tmpMuzzlePos = new THREE.Vector3();

  private unsubFire: (() => void) | null = null;
  private unsubQuickFire: (() => void) | null = null;
  private unsubSuper: (() => void) | null = null;

  constructor(deps: BattleSceneDeps) {
    this.engine = deps.engine;
    this.audio = deps.audio;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1120);
    this.scene.fog = new THREE.FogExp2(0x0b1120, 0.0068);

    this.camera = new THREE.PerspectiveCamera(46, 1, 0.5, 340);
    this.camera.position.copy(this.cameraOffset);
    this.camera.lookAt(0, 0, 0);

    this.lightingRig = new LightingRig(this.scene, 'battle');
    this.vfx = new VfxManager(this.scene);
  }

  onEnter(payload?: SceneEnterPayload): void {
    this.clearArenaAndPlayer();

    const modeId = (payload?.modeId as GameModeId | undefined) ?? 'showdown';
    const brawlerId = (payload?.brawlerId as BrawlerId | undefined) ?? 'kolyan';
    const skinId = (payload?.skinId as string | undefined) ?? 'default';
    const level = (payload?.level as number | undefined) ?? 1;

    this.playerConfig = BRAWLERS[brawlerId];
    this.playerMaxHp = getBrawlerStatsAtLevel(brawlerId, level).hp;
    this.playerAmmo = this.maxAmmo;
    this.reloadTimer = 0;
    this.superCharge = 0;
    this.shakeIntensity = 0;
    this.lastAimAngle = 0;

    this.arena = buildArena(modeId);
    this.scene.background = new THREE.Color(this.arena.bgColor);
    this.scene.fog = new THREE.FogExp2(this.arena.bgColor, 0.0068);
    this.scene.add(this.arena.root);

    this.playerRig = buildBrawlerVisual({ brawlerId, skinId, team: 'ally' });
    this.playerRig.root.position.set(0, 0, modeId === 'gemgrab' ? 50 : 0);
    this.scene.add(this.playerRig.root);
    this.playerAnimator = new BrawlerAnimator(this.playerRig);

    syncObjectToonLighting(
      this.scene,
      this.lightingRig.keyDirection,
      this.lightingRig.keyColor,
      this.lightingRig.shadowTint,
      this.lightingRig.rimColor
    );

    const profile = this.engine.quality.getProfile();
    this.onQualityChange(profile);

    this.camera.position.copy(this.playerRig.root.position).add(this.cameraOffset);
    this.camera.lookAt(this.playerRig.root.position.x, 1.35, this.playerRig.root.position.z);

    this.bindBattleEvents();
    this.syncHudDom();
  }

  private bindBattleEvents(): void {
    this.unbindBattleEvents();
    this.unsubFire = this.engine.events.on('input:fire', ({ angle }) => this.performFire(angle));
    this.unsubQuickFire = this.engine.events.on('input:quickFire', () => {
      this.performFire(this.lastAimAngle);
    });
    this.unsubSuper = this.engine.events.on('input:super', () => this.performSuper());
  }

  private unbindBattleEvents(): void {
    this.unsubFire?.();
    this.unsubQuickFire?.();
    this.unsubSuper?.();
    this.unsubFire = null;
    this.unsubQuickFire = null;
    this.unsubSuper = null;
  }

  private performFire(angle: number): void {
    if (!this.playerRig || !this.playerAnimator || this.playerAmmo <= 0) return;
    this.playerAmmo--;
    this.lastAimAngle = angle;
    this.playerAnimator.triggerAttack(this.playerConfig.attackType);
    this.superCharge = Math.min(1, this.superCharge + 0.25);

    this.playerAnimator.update(0.016, performance.now() * 0.001, {
      aimAngle: angle,
      isAiming: true
    });
    const muzzle = getMuzzleWorldPosition(this.playerRig, this.tmpMuzzlePos);
    this.vfx.spawnBurst(muzzle.x, muzzle.y, muzzle.z, this.playerConfig.color, 10, 12);
    this.vfx.spawnShockwave(muzzle.x, muzzle.z, 3.2, this.playerConfig.color, 0.25);
    this.lightingRig.triggerFlash(muzzle.x, muzzle.y, muzzle.z, this.playerConfig.color, 3.0, 14, 0.2);
    this.audio.playFire();
    if (this.engine.quality.getScreenShake()) {
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.22);
    }
    this.syncHudDom();
  }

  private performSuper(): void {
    if (!this.playerRig || !this.playerAnimator || this.superCharge < 1) return;
    this.superCharge = 0;
    this.playerAnimator.triggerSuper();
    this.playerAnimator.triggerHit(0, -1);
    const p = this.playerRig.root.position;
    this.vfx.spawnBurst(p.x, 1.4, p.z, 0xfacc15, 22, 16);
    this.vfx.spawnShockwave(p.x, p.z, 8.5, this.playerConfig.color, 0.45);
    this.lightingRig.triggerFlash(p.x, 1.6, p.z, 0xfacc15, 4.5, 22, 0.32);
    this.audio.playSuper();
    if (this.engine.quality.getScreenShake()) {
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.65);
    }
    this.syncHudDom();
  }

  onExit(): void {
    this.unbindBattleEvents();
    this.clearArenaAndPlayer();
    this.vfx.clear();
  }

  private clearArenaAndPlayer(): void {
    if (this.arena) {
      this.scene.remove(this.arena.root);
      disposeObject3D(this.arena.root);
      this.arena = null;
    }
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
      disposeObject3D(this.playerRig.root);
      this.playerRig = null;
      this.playerAnimator = null;
    }
  }

  onResize(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  onQualityChange(profile: QualityProfile): void {
    this.lightingRig.applyQuality(profile);
    this.vfx.applyQuality(profile);
    setObjectOutlinesVisible(this.scene, profile.outlines);
    setObjectContactShadowsVisible(this.scene, profile.contactShadows);
  }

  update(dt: number, elapsed: number): void {
    this.lightingRig.update(dt);
    this.vfx.update(dt);

    if (this.arena) {
      for (const pad of this.arena.animatedPads) {
        pad.rotation.y = elapsed * 1.4;
      }
    }

    if (this.playerAmmo < this.maxAmmo) {
      this.reloadTimer += dt;
      if (this.reloadTimer >= this.playerConfig.reloadTime) {
        this.reloadTimer -= this.playerConfig.reloadTime;
        this.playerAmmo++;
      }
    }

    if (this.playerRig && this.playerAnimator) {
      const move = this.engine.input.getMovementVector();
      const pos = this.playerRig.root.position;
      const moveMag = Math.hypot(move.x, move.z);
      const isMoving = moveMag > 0.02;

      if (isMoving) {
        pos.x += move.x * this.playerConfig.speed * dt;
        pos.z += move.z * this.playerConfig.speed * dt;
        if (this.arena) {
          resolveCircleWallCollisions(pos, 1.35, this.arena.walls, this.arena.arenaHalf);
        }
      }

      this.engine.input.setPlayerPosition(pos.x, pos.z);

      // Compute aim angle from touch aim, mouse world cursor, or movement direction
      const inp = this.engine.input.state;
      let isAiming = false;
      if (inp.isAiming && inp.aimMag > 0.1) {
        this.lastAimAngle = Math.atan2(inp.aimX, inp.aimZ);
        isAiming = true;
      } else if (inp.hasMouseMoved) {
        this.engine.input.updateMouseWorldPos();
        const dx = inp.mouseWorldPos.x - pos.x;
        const dz = inp.mouseWorldPos.z - pos.z;
        if (dx * dx + dz * dz > 0.05) {
          this.lastAimAngle = Math.atan2(dx, dz);
          isAiming = true;
        }
      } else if (isMoving) {
        this.lastAimAngle = Math.atan2(move.x, move.z);
      }

      this.playerAnimator.update(dt, elapsed, {
        isLobby: false,
        moveX: move.x,
        moveZ: move.z,
        speedRatio: Math.min(1, moveMag),
        aimAngle: this.lastAimAngle,
        isAiming
      });

      this.lightingRig.followTarget(pos.x, pos.z);

      this.desiredCamPos.copy(pos).add(this.cameraOffset);
      this.camera.position.lerp(this.desiredCamPos, Math.min(1, dt * 8));
      if (this.shakeIntensity > 0) {
        this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
        this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 0.6;
        this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.8);
      }
      this.camera.lookAt(pos.x, 1.35, pos.z);
    }

    this.syncHudDom();
  }

  private syncHudDom(): void {
    const nameEl = document.getElementById('hudBrawlerName');
    const hpTextEl = document.getElementById('hudHpText');
    const hpFillEl = document.getElementById('hudHpFill');
    const ammoRowEl = document.getElementById('hudAmmoRow');
    const superFillEl = document.getElementById('superFill');
    const superBtnEl = document.getElementById('superBtn');
    const fpsEl = document.getElementById('hudFpsBadge');
    const aliveEl = document.getElementById('aliveCount');

    if (nameEl) nameEl.textContent = this.playerConfig.name.split(' ')[0];
    if (hpTextEl) hpTextEl.textContent = `${this.playerMaxHp} / ${this.playerMaxHp}`;
    if (hpFillEl) hpFillEl.style.width = '100%';
    if (aliveEl) aliveEl.textContent = 'Арена готова';

    if (fpsEl) {
      const showFps = this.engine.quality.getShowFps();
      fpsEl.classList.toggle('hidden', !showFps);
      if (showFps) fpsEl.textContent = `${this.engine.getFps()} FPS`;
    }

    if (ammoRowEl) {
      const fills = ammoRowEl.querySelectorAll<HTMLElement>('.hud-ammo-fill');
      fills.forEach((fill, idx) => {
        if (idx < this.playerAmmo) {
          fill.style.width = '100%';
          fill.style.opacity = '1';
        } else if (idx === this.playerAmmo) {
          const pct = Math.min(100, (this.reloadTimer / this.playerConfig.reloadTime) * 100);
          fill.style.width = `${pct}%`;
          fill.style.opacity = '0.72';
        } else {
          fill.style.width = '0%';
        }
      });
    }

    if (superFillEl) superFillEl.style.height = `${Math.round(this.superCharge * 100)}%`;
    if (superBtnEl) {
      const ready = this.superCharge >= 1;
      superBtnEl.classList.toggle('disabled', !ready);
      superBtnEl.classList.toggle('ready', ready);
    }
  }
}
