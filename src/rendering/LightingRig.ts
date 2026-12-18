import * as THREE from 'three';
import type { QualityProfile } from '../core/QualityManager';
import type { ArenaTheme } from '../data';
import type { GradeAtmosphere } from './PostFX';
import { setThemeOutlineColor } from './ToonMaterials';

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
  /** Theme ink for default outlines (warm plum / violet / cobalt instead of flat navy). */
  outlineColor: number;
  /** PostFX split-toning + tinted vignette mood. */
  grade: GradeAtmosphere;
}

export const ARENA_LIGHT_PALETTES: Record<ArenaTheme, ArenaLightPalette> = {
  // Golden Hour: warm peach-gold hazy horizon, contrasting soft-lilac shadows, sunset contre-jour rim
  courtyard: {
    keyColor: 0xffdca6,
    shadowTint: 0x5c4b9c,
    rimColor: 0xffa36b,
    hemiSky: 0xffc98a,
    hemiGround: 0xa66e7a,
    hemiIntensity: 0.72,
    sunIntensity: 1.42,
    sunOffset: [34, 48, 28],
    rimIntensity: 0.88,
    fogColor: 0xc27e62,
    fogDensity: 0.0048,
    outlineColor: 0x221634,
    grade: {
      shadowTone: 0x8278d4,
      highlightTone: 0xffcfa0,
      vignetteColor: 0xc98b9e,
      splitStrength: 0.18
    }
  },
  // Amethyst Twilight: deep lavender-indigo air, readable warm lantern counter-accent
  mine: {
    keyColor: 0xfadcf0,
    shadowTint: 0x3d2c82,
    rimColor: 0xffa85c,
    hemiSky: 0xb89eff,
    hemiGround: 0x623d78,
    hemiIntensity: 0.72,
    sunIntensity: 1.34,
    sunOffset: [26, 54, 30],
    rimIntensity: 0.94,
    fogColor: 0x483886,
    fogDensity: 0.0052,
    outlineColor: 0x1b1633,
    grade: {
      shadowTone: 0x766ee0,
      highlightTone: 0xffc694,
      vignetteColor: 0x9482d0,
      splitStrength: 0.2
    }
  },
  // Bright Blue Hour: clean azure-cobalt air, warm storefront / garage reflections
  auto: {
    keyColor: 0xeaf4ff,
    shadowTint: 0x34509a,
    rimColor: 0xffbc78,
    hemiSky: 0x90dcff,
    hemiGround: 0x566294,
    hemiIntensity: 0.8,
    sunIntensity: 1.45,
    sunOffset: [24, 58, 34],
    rimIntensity: 0.96,
    fogColor: 0x3b76c2,
    fogDensity: 0.0045,
    outlineColor: 0x142038,
    grade: {
      shadowTone: 0x6c92e6,
      highlightTone: 0xffd2a0,
      vignetteColor: 0x82a4dc,
      splitStrength: 0.18
    }
  }
};

/** Golden-sunset lobby showcase mood. */
export const LOBBY_OUTLINE_COLOR = 0x1f1838;
export const LOBBY_GRADE_ATMOSPHERE: GradeAtmosphere = {
  shadowTone: 0x7a7cd6,
  highlightTone: 0xffcfa0,
  vignetteColor: 0x967ab8,
  splitStrength: 0.16
};

const BATTLE_SHADOW_HALF_EXTENT = 40;
const LOBBY_SHADOW_HALF_EXTENT = 4.5;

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
    const halfExtent = preset === 'lobby' ? LOBBY_SHADOW_HALF_EXTENT : BATTLE_SHADOW_HALF_EXTENT;
    if (preset === 'lobby') {
      this.sunLight.position.set(5.5, 9.5, 7.5);
      this.sunLight.shadow.camera.near = 1;
      this.sunLight.shadow.camera.far = 26;
    } else {
      // Tighter ortho frustum (follows the player) => ~25% more shadow texel density vs ±48
      this.sunLight.position.copy(this.sunOffset);
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 150;
    }
    this.sunLight.shadow.camera.left = -halfExtent;
    this.sunLight.shadow.camera.right = halfExtent;
    this.sunLight.shadow.camera.top = halfExtent;
    this.sunLight.shadow.camera.bottom = -halfExtent;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.configureShadowFiltering(2048);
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

    setThemeOutlineColor(p.outlineColor);
    scene.userData.gradeAtmosphere = p.grade;
    return p;
  }

  /** Lobby showcase mood: theme ink + PostFX grade (call on lobby enter to undo arena theming). */
  applyLobbyAtmosphere(scene: THREE.Scene): void {
    setThemeOutlineColor(LOBBY_OUTLINE_COLOR);
    scene.userData.gradeAtmosphere = LOBBY_GRADE_ATMOSPHERE;
  }

  /**
   * Texel-size aware PCF filtering: radius / bias / normalBias scale with the world size of one
   * shadow texel, so both 2048 (High) and 1024 (Medium) maps stay soft, acne-free and saw-free.
   */
  private configureShadowFiltering(mapSize: number): void {
    const cam = this.sunLight.shadow.camera;
    const texelWorld = (cam.right - cam.left) / Math.max(1, mapSize);
    const depthRange = Math.max(1, cam.far - cam.near);
    const shadow = this.sunLight.shadow;
    // Vogel-disk PCF radius in texels (three r187 PCFShadowMap honours shadow.radius)
    shadow.radius = mapSize >= 2048 ? 2.6 : 1.9;
    // ~1 texel of normal offset kills acne on curved toon bodies without peter-panning / leaks
    shadow.normalBias = Math.max(texelWorld * 1.0, 0.012);
    // Small constant depth bias (~0.8 texel in world units) for flat floors at grazing sun
    shadow.bias = -(texelWorld * 0.8) / depthRange;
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
      this.configureShadowFiltering(targetSize);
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
