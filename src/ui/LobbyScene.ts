import * as THREE from 'three';
import type { ISceneController, SceneEnterPayload } from '../core/Engine';
import type { QualityProfile } from '../core/QualityManager';
import { BRAWLERS, getBrawlerSkin, type BrawlerId } from '../data';
import {
  createBrawlerModel,
  createLobbyPodium,
  updatePodiumAccentColor,
  type BrawlerModelRig
} from '../characters/BrawlerModel';
import { LightingRig } from '../rendering/LightingRig';
import { TextureFactory } from '../rendering/TextureFactory';
import {
  disposeObject3D,
  setObjectContactShadowsVisible,
  setObjectHitFlash,
  setObjectOutlinesVisible,
  syncObjectToonLighting
} from '../rendering/ToonMaterials';

/**
 * 3D Lobby showcase scene rendered inside the shared Engine WebGLRenderer.
 */
export class LobbyScene implements ISceneController {
  readonly mode = 'lobby' as const;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;

  private readonly lightingRig: LightingRig;
  private readonly podium: THREE.Group;
  private readonly particles: THREE.Points;
  private readonly floorRing: THREE.Mesh;
  private readonly spotBeam: THREE.Mesh;

  private brawlerRig: BrawlerModelRig | null = null;
  private currentBrawlerId: BrawlerId = 'kolyan';
  private currentSkinId = 'default';
  private currentProfile: QualityProfile | null = null;

  private rotationY = 0.25;
  private popScale = 1.0;
  private jumpY = 0;
  private jumpVelocity = 0;
  private hitFlashTimer = 0;
  private isDragging = false;

  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x091328);
    this.scene.fog = new THREE.FogExp2(0x091328, 0.018);

    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    this.camera.position.set(0, 3.15, 11.4);
    this.camera.lookAt(0, 0.55, 0);

    this.lightingRig = new LightingRig(this.scene, 'lobby');
    this.podium = createLobbyPodium(0x38bdf8);
    this.scene.add(this.podium);

    // Subtle additive spotlight cone above podium
    const spotBeamMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.065,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.spotBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 3.6, 8.2, 24, 1, true), spotBeamMat);
    this.spotBeam.position.set(0, 3.5, 0);
    this.scene.add(this.spotBeam);

    // Floor glow ring
    const floorMat = new THREE.MeshBasicMaterial({
      map: TextureFactory.createGlowTexture(),
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.floorRing = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), floorMat);
    this.floorRing.rotation.x = -Math.PI * 0.5;
    this.floorRing.position.y = -0.47;
    this.scene.add(this.floorRing);

    // Floating sparks around podium
    const pCount = 42;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 1.6 + Math.random() * 2.2;
      pPos[i * 3] = Math.cos(ang) * rad;
      pPos[i * 3 + 1] = Math.random() * 4.2;
      pPos[i * 3 + 2] = Math.sin(ang) * rad;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.24,
      map: TextureFactory.createGlowTexture(),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.particles = new THREE.Points(pGeo, pMat);
    this.scene.add(this.particles);

    this.setBrawler('kolyan', 'default', false);
  }

  setDragging(dragging: boolean): void {
    this.isDragging = dragging;
  }

  rotateBy(deltaY: number): void {
    this.rotationY += deltaY;
  }

  triggerJump(flash = true): void {
    this.jumpVelocity = 0.28;
    if (flash) {
      this.hitFlashTimer = 0.16;
    }
  }

  setBrawler(brawlerId: BrawlerId, skinId: string, popAnim = true): void {
    const changed = this.currentBrawlerId !== brawlerId || this.currentSkinId !== skinId || !this.brawlerRig;
    this.currentBrawlerId = brawlerId;
    this.currentSkinId = skinId;

    const config = BRAWLERS[brawlerId];
    const skin = getBrawlerSkin(brawlerId, skinId);
    const accent = skin.body || config.color;

    updatePodiumAccentColor(this.podium, accent);
    this.lightingRig.setAccentColor(accent);
    (this.spotBeam.material as THREE.MeshBasicMaterial).color.setHex(accent);
    (this.floorRing.material as THREE.MeshBasicMaterial).color.setHex(accent);
    (this.particles.material as THREE.PointsMaterial).color.setHex(accent);

    if (!changed) return;

    if (this.brawlerRig) {
      this.scene.remove(this.brawlerRig.group);
      disposeObject3D(this.brawlerRig.group);
      this.brawlerRig = null;
    }

    this.brawlerRig = createBrawlerModel(brawlerId, skinId);
    this.brawlerRig.group.position.set(0, 0, 0);
    this.scene.add(this.brawlerRig.group);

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
      this.rotationY = 0.25;
      this.popScale = 0.65;
    }
  }

  onEnter(payload?: SceneEnterPayload): void {
    const brawlerId = payload?.brawlerId as BrawlerId | undefined;
    const skinId = (payload?.skinId as string | undefined) ?? 'default';
    if (brawlerId && BRAWLERS[brawlerId]) {
      this.setBrawler(brawlerId, skinId, false);
    }
  }

  onExit(): void {
    this.isDragging = false;
  }

  onResize(width: number, height: number): void {
    const asp = width / Math.max(1, height);
    this.camera.aspect = asp;
    if (asp < 0.85) {
      this.camera.position.set(0, 3.4, 15.6);
      this.camera.lookAt(0, 0.2, 0);
    } else if (height < 520) {
      this.camera.position.set(0, 3.05, 13.6);
      this.camera.lookAt(0, -0.35, 0);
    } else {
      this.camera.position.set(0, 3.15, 11.4);
      this.camera.lookAt(0, 0.55, 0);
    }
    this.camera.updateProjectionMatrix();
  }

  onQualityChange(profile: QualityProfile): void {
    this.currentProfile = profile;
    this.lightingRig.applyQuality(profile);
    this.particles.visible = profile.preset !== 'low';
    setObjectOutlinesVisible(this.scene, profile.outlines);
    setObjectContactShadowsVisible(this.scene, profile.contactShadows);
  }

  update(dt: number, elapsed: number): void {
    if (!this.isDragging) {
      this.rotationY += dt * 0.42;
    }

    if (this.jumpY > 0 || this.jumpVelocity > 0) {
      this.jumpY += this.jumpVelocity * (dt * 60);
      this.jumpVelocity -= 0.03 * (dt * 60);
      if (this.jumpY <= 0) {
        this.jumpY = 0;
        this.jumpVelocity = 0;
      }
    }

    if (this.popScale < 1.0) {
      this.popScale = Math.min(1.0, this.popScale + dt * 3.8);
    }

    if (this.brawlerRig) {
      this.brawlerRig.group.scale.setScalar(this.popScale);
      const idleBounce = Math.sin(elapsed * 3.2) * 0.05;
      this.brawlerRig.group.position.y = this.jumpY + idleBounce;
      this.brawlerRig.group.rotation.y = this.rotationY;

      this.brawlerRig.handsGroup.position.y = Math.sin(elapsed * 4.2) * 0.04;
      this.brawlerRig.handsGroup.rotation.x = Math.sin(elapsed * 2.8) * 0.05;

      if (this.hitFlashTimer > 0) {
        this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
        setObjectHitFlash(this.brawlerRig.group, this.hitFlashTimer / 0.16);
      } else {
        setObjectHitFlash(this.brawlerRig.group, 0);
      }
    }

    const holoRing = this.podium.getObjectByName('podiumHoloRing');
    if (holoRing) {
      holoRing.rotation.y = -elapsed * 0.8;
    }
    const aura = this.podium.getObjectByName('podiumAura') as THREE.Mesh | undefined;
    if (aura && aura.material instanceof THREE.MeshBasicMaterial) {
      aura.material.opacity = 0.1 + Math.sin(elapsed * 4.0) * 0.04;
    }

    if (this.particles.visible) {
      const posAttr = this.particles.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let py = posAttr.getY(i) + dt * 0.72;
        if (py > 4.2) py = 0.05;
        posAttr.setY(i, py);
      }
      posAttr.needsUpdate = true;
      this.particles.rotation.y = elapsed * 0.25;
    }
  }
}
