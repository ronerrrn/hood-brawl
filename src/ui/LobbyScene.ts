import * as THREE from 'three';
import type { ISceneController, SceneEnterPayload } from '../core/Engine';
import type { QualityProfile } from '../core/QualityManager';
import { BRAWLERS, getBrawlerSkin, type BrawlerId } from '../data';
import { BrawlerAnimator, buildBrawlerVisual, type HumanoidRig } from '../characters';
import { LobbyDiorama } from '../arenas/LobbyDiorama';
import { LightingRig } from '../rendering/LightingRig';
import {
  disposeObject3D,
  setObjectContactShadowsVisible,
  setObjectOutlinesVisible,
  syncObjectToonLighting
} from '../rendering/ToonMaterials';

/**
 * 3D Lobby showcase scene rendered inside the shared Engine WebGLRenderer.
 * Features the golden-sunset courtyard LobbyDiorama, inertia drag spinning,
 * tap reactions, skin-swap energy flash, and smooth camera rush transition into battle.
 */
export class LobbyScene implements ISceneController {
  readonly mode = 'lobby' as const;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;

  private readonly lightingRig: LightingRig;
  private readonly diorama: LobbyDiorama;

  private brawlerRig: HumanoidRig | null = null;
  private brawlerAnimator: BrawlerAnimator | null = null;
  private currentBrawlerId: BrawlerId = 'kolyan';
  private currentSkinId = 'default';
  private currentProfile: QualityProfile | null = null;

  private rotationY = 0.25;
  private angularVelocity = 0;
  private popScale = 1.0;
  private isDragging = false;

  // Base responsive camera pose + smooth battle transition state
  private readonly baseCamPos = new THREE.Vector3(0, 3.15, 11.4);
  private readonly baseLookAt = new THREE.Vector3(0, 1.05, 0);
  private readonly baseFov = 35;

  private battleTransitionActive = false;
  private battleTransitionProgress = 0;
  private battleTransitionDuration = 0.42;
  private battleTransitionCallback: (() => void) | null = null;

  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1a1e42);
    this.scene.fog = new THREE.FogExp2(0x282147, 0.017);

    this.camera = new THREE.PerspectiveCamera(this.baseFov, 1, 0.1, 140);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.baseLookAt);

    this.lightingRig = new LightingRig(this.scene, 'lobby');
    // Warm golden-sunset lobby lighting tuning
    this.lightingRig.hemiLight.color.setHex(0xffcb8c);
    this.lightingRig.hemiLight.groundColor.setHex(0x3a2d58);
    this.lightingRig.hemiLight.intensity = 0.72;
    this.lightingRig.sunLight.color.setHex(0xffe1b0);
    this.lightingRig.sunLight.intensity = 1.42;
    this.lightingRig.keyColor.setHex(0xffe6bd);
    this.lightingRig.shadowTint.setHex(0x362f6b);
    this.lightingRig.rimColor.setHex(0xffa964);
    this.lightingRig.applyLobbyAtmosphere(this.scene);

    this.diorama = new LobbyDiorama(0x2bd2ff);
    this.scene.add(this.diorama.root);

    this.setBrawler('kolyan', 'default', false);
  }

  setDragging(dragging: boolean): void {
    this.isDragging = dragging;
    if (dragging) {
      this.angularVelocity = 0;
    }
  }

  rotateBy(deltaY: number): void {
    this.rotationY += deltaY;
    // Track velocity for juicy flick inertia after finger/mouse release
    this.angularVelocity = THREE.MathUtils.clamp(deltaY * 46, -14, 14);
  }

  triggerJump(flash = true): void {
    this.brawlerAnimator?.triggerLobbyReact(flash);
  }

  /**
   * Plays a smooth camera zoom-in & hero flourish before transitioning into battle.
   */
  playBattleTransition(onComplete: () => void): void {
    if (this.battleTransitionActive) return;
    this.battleTransitionActive = true;
    this.battleTransitionProgress = 0;
    this.battleTransitionCallback = onComplete;
    this.angularVelocity = 0;
    this.brawlerAnimator?.triggerSuper();
    const cfg = BRAWLERS[this.currentBrawlerId];
    const skin = getBrawlerSkin(this.currentBrawlerId, this.currentSkinId);
    this.diorama.triggerSwapFlash(skin.glow ?? skin.body ?? cfg.color);
  }

  isTransitioningToBattle(): boolean {
    return this.battleTransitionActive;
  }

  setBrawler(brawlerId: BrawlerId, skinId: string, popAnim = true): void {
    const changed = this.currentBrawlerId !== brawlerId || this.currentSkinId !== skinId || !this.brawlerRig;
    this.currentBrawlerId = brawlerId;
    this.currentSkinId = skinId;

    const config = BRAWLERS[brawlerId];
    const skin = getBrawlerSkin(brawlerId, skinId);
    const accent = skin.glow ?? skin.body ?? config.color;

    this.diorama.setAccentColor(accent);
    this.lightingRig.setAccentColor(accent);
    this.lightingRig.rimColor.setHex(accent);

    if (!changed) return;

    if (this.brawlerRig) {
      this.scene.remove(this.brawlerRig.root);
      disposeObject3D(this.brawlerRig.root);
      this.brawlerRig = null;
      this.brawlerAnimator = null;
    }

    this.brawlerRig = buildBrawlerVisual({ brawlerId, skinId, team: 'neutral' });
    this.brawlerRig.root.position.set(0, 0, 0);
    this.scene.add(this.brawlerRig.root);
    this.brawlerAnimator = new BrawlerAnimator(this.brawlerRig);

    syncObjectToonLighting(
      this.scene,
      this.lightingRig.keyDirection,
      this.lightingRig.keyColor,
      this.lightingRig.shadowTint,
      this.lightingRig.rimColor
    );

    if (this.currentProfile) {
      setObjectOutlinesVisible(this.scene, this.currentProfile.outlines);
      setObjectContactShadowsVisible(this.scene, this.currentProfile.contactShadows);
    }

    if (popAnim) {
      this.rotationY = 0.22;
      this.angularVelocity = 0;
      this.popScale = 0.62;
      this.brawlerAnimator.triggerLobbyReact(true);
      this.diorama.triggerSwapFlash(accent);
    }
  }

  onEnter(payload?: SceneEnterPayload): void {
    // Restore lobby ink + grade mood (battle arenas re-theme the shared outline colour)
    this.lightingRig.applyLobbyAtmosphere(this.scene);
    this.battleTransitionActive = false;
    this.battleTransitionProgress = 0;
    this.battleTransitionCallback = null;
    this.camera.fov = this.baseFov;
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(this.baseLookAt);
    this.camera.updateProjectionMatrix();

    const brawlerId = payload?.brawlerId as BrawlerId | undefined;
    const skinId = (payload?.skinId as string | undefined) ?? 'default';
    if (brawlerId && BRAWLERS[brawlerId]) {
      this.setBrawler(brawlerId, skinId, false);
    }
  }

  onExit(): void {
    this.isDragging = false;
    this.battleTransitionActive = false;
    this.battleTransitionCallback = null;
  }

  onResize(width: number, height: number): void {
    const asp = width / Math.max(1, height);
    this.camera.aspect = asp;
    if (asp < 0.78) {
      // Portrait mobile: pull back slightly & elevate lookAt so hero sits cleanly between top bar & bottom cards
      this.baseCamPos.set(0, 3.45, 14.8);
      this.baseLookAt.set(0, 0.72, 0);
    } else if (height < 520) {
      // Landscape mobile: compact height framing
      this.baseCamPos.set(0, 2.95, 12.6);
      this.baseLookAt.set(0, 0.52, 0);
    } else {
      // Desktop / tablet
      this.baseCamPos.set(0, 3.15, 11.4);
      this.baseLookAt.set(0, 1.0, 0);
    }

    if (!this.battleTransitionActive) {
      this.camera.fov = this.baseFov;
      this.camera.position.copy(this.baseCamPos);
      this.camera.lookAt(this.baseLookAt);
    }
    this.camera.updateProjectionMatrix();
  }

  onQualityChange(profile: QualityProfile): void {
    this.currentProfile = profile;
    this.lightingRig.applyQuality(profile);
    this.diorama.applyQuality(profile);
    setObjectOutlinesVisible(this.scene, profile.outlines);
    setObjectContactShadowsVisible(this.scene, profile.contactShadows);
  }

  update(dt: number, elapsed: number): void {
    if (!this.isDragging && !this.battleTransitionActive) {
      if (Math.abs(this.angularVelocity) > 0.04) {
        this.rotationY += this.angularVelocity * dt;
        this.angularVelocity *= Math.exp(-4.6 * dt);
      } else {
        this.angularVelocity = 0;
        this.rotationY += dt * 0.32;
      }
    }

    if (this.popScale < 1.0) {
      this.popScale = Math.min(1.0, this.popScale + dt * 4.2);
    }

    if (this.brawlerRig && this.brawlerAnimator) {
      const overshoot = this.popScale < 1.0 ? Math.sin(this.popScale * Math.PI) * 0.08 : 0;
      this.brawlerRig.root.scale.setScalar(this.popScale + overshoot);
      this.brawlerRig.root.rotation.y = this.rotationY;
      this.brawlerAnimator.update(dt, elapsed, { isLobby: true });
    }

    // Subtle living camera breathing or dramatic zoom into battle
    if (this.battleTransitionActive) {
      this.battleTransitionProgress = Math.min(
        1,
        this.battleTransitionProgress + dt / this.battleTransitionDuration
      );
      const t = this.battleTransitionProgress;
      const easeIn = t * t * (2.2 - 1.2 * t);

      this.camera.position.set(
        THREE.MathUtils.lerp(this.baseCamPos.x, 0.25, easeIn),
        THREE.MathUtils.lerp(this.baseCamPos.y, 2.25, easeIn),
        THREE.MathUtils.lerp(this.baseCamPos.z, 3.8, easeIn)
      );
      this.camera.fov = THREE.MathUtils.lerp(this.baseFov, 50, easeIn);
      this.camera.lookAt(0, THREE.MathUtils.lerp(this.baseLookAt.y, 1.55, easeIn), 0);
      this.camera.updateProjectionMatrix();

      if (this.battleTransitionProgress >= 1) {
        const cb = this.battleTransitionCallback;
        this.battleTransitionActive = false;
        this.battleTransitionCallback = null;
        cb?.();
      }
    } else {
      const swayX = Math.sin(elapsed * 0.55) * 0.16;
      const swayY = Math.cos(elapsed * 0.72) * 0.06;
      this.camera.position.set(this.baseCamPos.x + swayX, this.baseCamPos.y + swayY, this.baseCamPos.z);
      this.camera.lookAt(this.baseLookAt);
    }

    this.diorama.update(dt, elapsed);
  }
}
