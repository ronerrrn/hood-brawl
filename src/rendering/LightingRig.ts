import * as THREE from 'three';
import type { QualityProfile } from '../core/QualityManager';
import type { ArenaTheme } from '../data';

export type LightingPreset = 'lobby' | 'battle';

export interface ArenaLightPalette {
  keyColor: number;
  shadowTint: number;
  rimColor: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  sunIntensity: number;
  sunOffset: [number, number, number];
  rimIntensity: number;
  fogColor: number;
  fogDensity: number;
}

export const ARENA_LIGHT_PALETTES: Record<ArenaTheme, ArenaLightPalette> = {
  // Golden Hour warm sunset
  courtyard: {
    keyColor: 0xffdfad,
    shadowTint: 0x473c73,
    rimColor: 0xfdba74,
    hemiSky: 0xffc078,
    hemiGround: 0x2e264d,
    hemiIntensity: 0.72,
    sunIntensity: 1.42,
    sunOffset: [34, 48, 28],
    rimIntensity: 0.88,
    fogColor: 0x2a1f3d,
    fogDensity: 0.0044
  },
  // Rich purple-amethyst twilight + warm lanterns
  mine: {
    keyColor: 0xf5dcff,
    shadowTint: 0x35256e,
    rimColor: 0xe879f9,
    hemiSky: 0xc084fc,
    hemiGround: 0x1d133d,
    hemiIntensity: 0.68,
    sunIntensity: 1.32,
    sunOffset: [26, 54, 30],
    rimIntensity: 0.94,
    fogColor: 0x1b123a,
    fogDensity: 0.0048
  },
  // Bright vibrant Blue Hour (NOT darkness!)
  auto: {
    keyColor: 0xe6f2ff,
    shadowTint: 0x304582,
    rimColor: 0x38bdf8,
    hemiSky: 0x7dd3fc,
    hemiGround: 0x1e335c,
    hemiIntensity: 0.82,
    sunIntensity: 1.45,
    sunOffset: [24, 58, 34],
    rimIntensity: 0.96,
    fogColor: 0x162a52,
    fogDensity: 0.0040
  }
};

interface FlashLightSlot {
  light: THREE.PointLight;
  timer: number;
  duration: number;
  maxIntensity: number;
}

/**
 * Dual-tone stylized lighting rig: supports lobby showcase lighting and 3 vibrant
 * arena mood presets (Golden Hour, Amethyst Twilight, Bright Blue Hour) + pooled dynamic flash lights.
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
  private readonly sunOffset = new THREE.Vector3(28, 54, 32);
  private flashLightsEnabled = true;

  constructor(scene: THREE.Scene, preset: LightingPreset) {
    this.preset = preset;

    this.hemiLight = new THREE.HemisphereLight(0x60a5fa, 0x1c1f3d, preset === 'lobby' ? 0.55 : 0.72);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe6c2, preset === 'lobby' ? 1.32 : 1.38);
    if (preset === 'lobby') {
      this.sunLight.position.set(5.5, 9.5, 7.5);
      this.sunLight.shadow.camera.near = 1;
      this.sunLight.shadow.camera.far = 26;
      this.sunLight.shadow.camera.left = -4.5;
      this.sunLight.shadow.camera.right = 4.5;
      this.sunLight.shadow.camera.top = 4.5;
      this.sunLight.shadow.camera.bottom = -4.5;
    } else {
      this.sunLight.position.copy(this.sunOffset);
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 150;
      this.sunLight.shadow.camera.left = -48;
      this.sunLight.shadow.camera.right = 48;
      this.sunLight.shadow.camera.top = 48;
      this.sunLight.shadow.camera.bottom = -48;
    }
    this.sunLight.shadow.bias = -0.0007;
    this.sunLight.shadow.normalBias = 0.025;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    this.keyDirection.copy(this.sunLight.position).normalize();

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, preset === 'lobby' ? 0.95 : 0.88);
    this.rimLight.position.set(preset === 'lobby' ? -5.5 : -28, preset === 'lobby' ? 5.5 : 24, preset === 'lobby' ? -6 : -28);
    scene.add(this.rimLight);

    if (preset === 'lobby') {
      this.accentLight = new THREE.PointLight(0x38bdf8, 1.4, 15);
      this.accentLight.position.set(0, 1.6, 3.0);
      scene.add(this.accentLight);
    } else {
      this.accentLight = null;
      for (let i = 0; i < 4; i++) {
        const fl = new THREE.PointLight(0xffffff, 0, 24, 1.7);
        fl.position.set(0, -50, 0);
        scene.add(fl);
        this.flashSlots.push({ light: fl, timer: 0, duration: 0.25, maxIntensity: 0 });
      }
    }
  }

  applyArenaTheme(theme: ArenaTheme, scene: THREE.Scene): ArenaLightPalette {
    const p = ARENA_LIGHT_PALETTES[theme];
    this.keyColor.setHex(p.keyColor);
    this.shadowTint.setHex(p.shadowTint);
    this.rimColor.setHex(p.rimColor);
    this.sunOffset.set(p.sunOffset[0], p.sunOffset[1], p.sunOffset[2]);
    this.keyDirection.copy(this.sunOffset).normalize();

    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;

    this.sunLight.color.setHex(p.keyColor);
    this.sunLight.intensity = p.sunIntensity;
    this.sunLight.position.copy(this.sunOffset);

    this.rimLight.color.setHex(p.rimColor);
    this.rimLight.intensity = p.rimIntensity;

    scene.background = new THREE.Color(p.fogColor);
    scene.fog = new THREE.FogExp2(p.fogColor, p.fogDensity);
    return p;
  }

  setAccentColor(hex: number): void {
    if (this.accentLight) {
      this.accentLight.color.setHex(hex);
    }
  }

  applyQuality(profile: QualityProfile): void {
    this.flashLightsEnabled = profile.preset !== 'low';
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
    }

    if (!this.flashLightsEnabled) {
      for (const slot of this.flashSlots) {
        slot.light.intensity = 0;
        slot.timer = 0;
      }
    }
  }

  followTarget(targetX: number, targetZ: number): void {
    if (this.preset !== 'battle') return;
    this.sunLight.position.set(
      targetX + this.sunOffset.x,
      this.sunOffset.y,
      targetZ + this.sunOffset.z
    );
    this.sunLight.target.position.set(targetX, 0, targetZ);
    this.sunLight.target.updateMatrixWorld();
  }

  triggerFlash(x: number, y: number, z: number, colorHex = 0xffedd5, intensity = 3.2, distance = 16, duration = 0.26): void {
    if (!this.flashLightsEnabled || this.flashSlots.length === 0) return;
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
