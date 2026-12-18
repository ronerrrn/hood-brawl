import * as THREE from 'three';
import type { QualityProfile } from '../core/QualityManager';

export type LightingPreset = 'lobby' | 'battle';

interface FlashLightSlot {
  light: THREE.PointLight;
  timer: number;
  duration: number;
  maxIntensity: number;
}

/**
 * Dual-tone stylized lighting rig: warm sunset key light + cool blue-violet shadows + cyan rim.
 */
export class LightingRig {
  readonly hemiLight: THREE.HemisphereLight;
  readonly sunLight: THREE.DirectionalLight;
  readonly rimLight: THREE.DirectionalLight;
  readonly accentLight: THREE.PointLight | null;

  readonly keyDirection = new THREE.Vector3();
  readonly keyColor = new THREE.Color(0xffe6c2);
  readonly shadowTint = new THREE.Color(0x2b3266);
  readonly rimColor = new THREE.Color(0x38bdf8);

  private readonly preset: LightingPreset;
  private readonly flashSlots: FlashLightSlot[] = [];
  private shadowsEnabled = true;

  constructor(scene: THREE.Scene, preset: LightingPreset) {
    this.preset = preset;

    this.hemiLight = new THREE.HemisphereLight(0x60a5fa, 0x1c1f3d, preset === 'lobby' ? 0.55 : 0.48);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe6c2, preset === 'lobby' ? 1.32 : 1.24);
    if (preset === 'lobby') {
      this.sunLight.position.set(5.5, 9.5, 7.5);
      this.sunLight.shadow.camera.near = 1;
      this.sunLight.shadow.camera.far = 26;
      this.sunLight.shadow.camera.left = -4.5;
      this.sunLight.shadow.camera.right = 4.5;
      this.sunLight.shadow.camera.top = 4.5;
      this.sunLight.shadow.camera.bottom = -4.5;
    } else {
      this.sunLight.position.set(28, 54, 32);
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 140;
      this.sunLight.shadow.camera.left = -44;
      this.sunLight.shadow.camera.right = 44;
      this.sunLight.shadow.camera.top = 44;
      this.sunLight.shadow.camera.bottom = -44;
    }
    this.sunLight.shadow.bias = -0.0007;
    this.sunLight.shadow.normalBias = 0.02;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    this.keyDirection.copy(this.sunLight.position).normalize();

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, preset === 'lobby' ? 0.95 : 0.78);
    this.rimLight.position.set(preset === 'lobby' ? -5.5 : -28, preset === 'lobby' ? 5.5 : 22, preset === 'lobby' ? -6 : -28);
    scene.add(this.rimLight);

    if (preset === 'lobby') {
      this.accentLight = new THREE.PointLight(0x38bdf8, 1.4, 15);
      this.accentLight.position.set(0, 1.6, 3.0);
      scene.add(this.accentLight);
    } else {
      this.accentLight = null;
      for (let i = 0; i < 3; i++) {
        const fl = new THREE.PointLight(0xffffff, 0, 22, 1.8);
        fl.position.set(0, -50, 0);
        scene.add(fl);
        this.flashSlots.push({ light: fl, timer: 0, duration: 0.25, maxIntensity: 0 });
      }
    }
  }

  setAccentColor(hex: number): void {
    if (this.accentLight) {
      this.accentLight.color.setHex(hex);
    }
  }

  applyQuality(profile: QualityProfile): void {
    this.shadowsEnabled = profile.shadows;
    this.sunLight.castShadow = profile.shadows;

    if (profile.shadows && profile.shadowMapSize > 0) {
      const targetSize = this.preset === 'lobby' ? Math.min(profile.shadowMapSize, 1024) : profile.shadowMapSize;
      if (this.sunLight.shadow.mapSize.width !== targetSize) {
        this.sunLight.shadow.mapSize.set(targetSize, targetSize);
        if (this.sunLight.shadow.map) {
          this.sunLight.shadow.map.dispose();
          this.sunLight.shadow.map = null;
        }
      }
      this.sunLight.shadow.needsUpdate = true;
    } else {
      for (const slot of this.flashSlots) {
        slot.light.intensity = 0;
        slot.timer = 0;
      }
    }
  }

  followTarget(targetX: number, targetZ: number): void {
    if (this.preset !== 'battle') return;
    this.sunLight.position.set(targetX + 28, 54, targetZ + 32);
    this.sunLight.target.position.set(targetX, 0, targetZ);
    this.sunLight.target.updateMatrixWorld();
  }

  triggerFlash(x: number, y: number, z: number, colorHex = 0xffedd5, intensity = 3.2, distance = 16, duration = 0.26): void {
    if (!this.shadowsEnabled || this.flashSlots.length === 0) return;
    let chosen = this.flashSlots[0];
    let minRem = Infinity;
    for (const slot of this.flashSlots) {
      if (slot.timer <= 0) {
        chosen = slot;
        break;
      }
      if (slot.timer < minRem) {
        minRem = slot.timer;
        chosen = slot;
      }
    }
    chosen.light.position.set(x, y + 1.8, z);
    chosen.light.color.setHex(colorHex);
    chosen.light.distance = distance;
    chosen.light.intensity = intensity;
    chosen.maxIntensity = intensity;
    chosen.duration = duration;
    chosen.timer = duration;
  }

  update(dt: number): void {
    for (const slot of this.flashSlots) {
      if (slot.timer > 0) {
        slot.timer = Math.max(0, slot.timer - dt);
        slot.light.intensity = slot.maxIntensity * (slot.timer / Math.max(0.001, slot.duration));
      }
    }
  }

  dispose(): void {
    if (this.sunLight.shadow.map) {
      this.sunLight.shadow.map.dispose();
      this.sunLight.shadow.map = null;
    }
  }
}
