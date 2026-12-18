import * as THREE from 'three';
import toonVert from './shaders/toon.vert.glsl?raw';
import toonFrag from './shaders/toon.frag.glsl?raw';
import outlineVert from './shaders/outline.vert.glsl?raw';
import outlineFrag from './shaders/outline.frag.glsl?raw';
import { TextureFactory } from './TextureFactory';

export interface ToonMaterialOptions {
  color: THREE.ColorRepresentation;
  map?: THREE.Texture | null;
  uvRepeat?: [number, number];
  uvOffset?: [number, number];
  shadowTint?: THREE.ColorRepresentation;
  keyColor?: THREE.ColorRepresentation;
  keyDir?: THREE.Vector3;
  rampLow?: number;
  rampHigh?: number;
  rampSoftness?: number;
  rimColor?: THREE.ColorRepresentation;
  rimPower?: number;
  rimStrength?: number;
  specularColor?: THREE.ColorRepresentation;
  specularPower?: number;
  specularThreshold?: number;
  specularStrength?: number;
  /**
   * 0 = soft skin / cloth / wood (wide painterly terminator, broad soft highlight),
   * 1 = metal / glass / blades / eyes (razor terminator, crisp hot cartoon glint + chrome band).
   * When omitted it is derived from specularPower / specularStrength.
   */
  surfaceHardness?: number;
  /** Subtle screen-space halftone accent inside the shadow zone (default 0.16, 0 disables). */
  halftoneStrength?: number;
  /** Sky / ground hemisphere bounce fill (default 0.38, 0 disables). */
  bounceStrength?: number;
  emissiveColor?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  hitFlash?: number;
  opacity?: number;
  transparent?: boolean;
  depthWrite?: boolean;
  side?: THREE.Side;
}

export interface OutlineMaterialOptions {
  color?: THREE.ColorRepresentation;
  thickness?: number;
  distanceCompensation?: number;
  referenceDistance?: number;
  minScale?: number;
  maxScale?: number;
  opacity?: number;
  transparent?: boolean;
  useSmoothNormal?: boolean;
  outlineMaterial?: THREE.ShaderMaterial;
  /** Camera distance where the far-fade begins (default 44). */
  fadeStart?: number;
  /** Camera distance where the far-fade is complete (default 96). */
  fadeEnd?: number;
  /** Thickness multiplier at full far-fade (default 0.42). */
  farThicknessScale?: number;
  /** How much far ink dissolves into the fog / air colour (default 0.6). */
  farColorBlend?: number;
}

export interface ToonUniformSet {
  [uniform: string]: THREE.IUniform<unknown>;
  uBaseColor: THREE.IUniform<THREE.Color>;
  uMap: THREE.IUniform<THREE.Texture>;
  uUseMap: THREE.IUniform<number>;
  uUvRepeat: THREE.IUniform<THREE.Vector2>;
  uUvOffset: THREE.IUniform<THREE.Vector2>;
  uKeyDir: THREE.IUniform<THREE.Vector3>;
  uKeyColor: THREE.IUniform<THREE.Color>;
  uShadowTint: THREE.IUniform<THREE.Color>;
  uRampLow: THREE.IUniform<number>;
  uRampHigh: THREE.IUniform<number>;
  uRampSoftness: THREE.IUniform<number>;
  uRimColor: THREE.IUniform<THREE.Color>;
  uRimPower: THREE.IUniform<number>;
  uRimStrength: THREE.IUniform<number>;
  uSpecularColor: THREE.IUniform<THREE.Color>;
  uSpecularPower: THREE.IUniform<number>;
  uSpecularThreshold: THREE.IUniform<number>;
  uSpecularStrength: THREE.IUniform<number>;
  uSurfaceHardness: THREE.IUniform<number>;
  uHalftoneStrength: THREE.IUniform<number>;
  uBounceStrength: THREE.IUniform<number>;
  uHitFlash: THREE.IUniform<number>;
  uEmissiveColor: THREE.IUniform<THREE.Color>;
  uEmissiveIntensity: THREE.IUniform<number>;
  uOpacity: THREE.IUniform<number>;
}

export interface OutlineUniformSet {
  [uniform: string]: THREE.IUniform<unknown>;
  uOutlineColor: THREE.IUniform<THREE.Color>;
  uOutlineThickness: THREE.IUniform<number>;
  uDistanceCompensation: THREE.IUniform<number>;
  uReferenceDistance: THREE.IUniform<number>;
  uMinScale: THREE.IUniform<number>;
  uMaxScale: THREE.IUniform<number>;
  uFadeStart: THREE.IUniform<number>;
  uFadeEnd: THREE.IUniform<number>;
  uFarThicknessScale: THREE.IUniform<number>;
  uFarColorBlend: THREE.IUniform<number>;
  uOpacity: THREE.IUniform<number>;
}

const DEFAULT_OUTLINE_HEX = 0x10182b;
const DEFAULT_SHADOW_TINT_HEX = 0x2b3266;
const DEFAULT_KEY_COLOR_HEX = 0xffe6c2;
const DEFAULT_RIM_COLOR_HEX = 0x7dd3fc;

/**
 * Shared, theme-driven ink colour. Every outline created with the default ink (no colour or the
 * legacy #10182B) references this single Color instance as its uniform value, so one call to
 * `setThemeOutlineColor` re-inks the whole scene (incl. outlines created later) for free.
 * Custom-coloured outlines (gems, crystals...) keep their own colour.
 */
const THEME_OUTLINE_COLOR = new THREE.Color(DEFAULT_OUTLINE_HEX);

export function setThemeOutlineColor(color: THREE.ColorRepresentation): void {
  THEME_OUTLINE_COLOR.set(color);
}

export function getThemeOutlineColor(): THREE.Color {
  return THEME_OUTLINE_COLOR;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/** Heuristic hardness from legacy specular params: tight & strong highlight => hard surface. */
function deriveSurfaceHardness(specularPower: number, specularStrength: number): number {
  const p = clamp01((specularPower - 36) / 32);
  const s = clamp01((specularStrength - 0.22) / 0.48);
  return clamp01(s * 0.68 + p * 0.32);
}

let fallbackWhiteTex: THREE.DataTexture | null = null;

function getFallbackWhiteTexture(): THREE.DataTexture {
  if (!fallbackWhiteTex) {
    const data = new Uint8Array([255, 255, 255, 255]);
    fallbackWhiteTex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    fallbackWhiteTex.colorSpace = THREE.SRGBColorSpace;
    fallbackWhiteTex.needsUpdate = true;
  }
  return fallbackWhiteTex;
}

/**
 * Creates a stylized 3-step Brawl/Fortnite cel-shaded ShaderMaterial with colored shadow tint,
 * Fresnel rim, hard specular, hitFlash, and HDR emissive channel for Selective Bloom.
 */
export function createToonMaterial(options: ToonMaterialOptions): THREE.ShaderMaterial {
  const baseColor = new THREE.Color(options.color);
  const shadowTint = new THREE.Color(options.shadowTint ?? DEFAULT_SHADOW_TINT_HEX);
  const keyColor = new THREE.Color(options.keyColor ?? DEFAULT_KEY_COLOR_HEX);
  const rimColor = new THREE.Color(options.rimColor ?? DEFAULT_RIM_COLOR_HEX);
  const specularColor = new THREE.Color(options.specularColor ?? 0xffffff);
  const emissiveColor = new THREE.Color(options.emissiveColor ?? 0x000000);
  const keyDir = (options.keyDir ? options.keyDir.clone() : new THREE.Vector3(0.45, 0.85, 0.5)).normalize();

  const uvRep = options.uvRepeat
    ? new THREE.Vector2(options.uvRepeat[0], options.uvRepeat[1])
    : options.map
      ? new THREE.Vector2(options.map.repeat.x || 1, options.map.repeat.y || 1)
      : new THREE.Vector2(1, 1);
  const uvOff = options.uvOffset
    ? new THREE.Vector2(options.uvOffset[0], options.uvOffset[1])
    : options.map
      ? new THREE.Vector2(options.map.offset.x || 0, options.map.offset.y || 0)
      : new THREE.Vector2(0, 0);

  const specularPower = options.specularPower ?? 48.0;
  const specularStrength = options.specularStrength ?? 0.34;
  const surfaceHardness = clamp01(
    options.surfaceHardness ?? deriveSurfaceHardness(specularPower, specularStrength)
  );

  const customUniforms: ToonUniformSet = {
    uBaseColor: { value: baseColor },
    uMap: { value: options.map ?? getFallbackWhiteTexture() },
    uUseMap: { value: options.map ? 1.0 : 0.0 },
    uUvRepeat: { value: uvRep },
    uUvOffset: { value: uvOff },
    uKeyDir: { value: keyDir },
    uKeyColor: { value: keyColor },
    uShadowTint: { value: shadowTint },
    uRampLow: { value: options.rampLow ?? 0.34 },
    uRampHigh: { value: options.rampHigh ?? 0.68 },
    uRampSoftness: { value: options.rampSoftness ?? 0.045 },
    uRimColor: { value: rimColor },
    uRimPower: { value: options.rimPower ?? 2.8 },
    uRimStrength: { value: options.rimStrength ?? 0.38 },
    uSpecularColor: { value: specularColor },
    uSpecularPower: { value: specularPower },
    uSpecularThreshold: { value: options.specularThreshold ?? 0.52 },
    uSpecularStrength: { value: specularStrength },
    uSurfaceHardness: { value: surfaceHardness },
    uHalftoneStrength: { value: options.halftoneStrength ?? 0.16 },
    uBounceStrength: { value: options.bounceStrength ?? 0.38 },
    uHitFlash: { value: options.hitFlash ?? 0.0 },
    uEmissiveColor: { value: emissiveColor },
    uEmissiveIntensity: { value: options.emissiveIntensity ?? 0.0 },
    uOpacity: { value: options.opacity ?? 1.0 }
  };

  const mergedUniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.lights,
    THREE.UniformsLib.fog,
    customUniforms
  ]);

  // Preserve exact object references for fast uniform mutation (merge() deep-clones values)
  for (const key of Object.keys(customUniforms)) {
    mergedUniforms[key] = customUniforms[key];
  }

  const mat = new THREE.ShaderMaterial({
    vertexShader: toonVert,
    fragmentShader: toonFrag,
    uniforms: mergedUniforms,
    lights: true,
    fog: true,
    transparent: options.transparent ?? (options.opacity !== undefined && options.opacity < 1.0),
    depthWrite: options.depthWrite ?? true,
    side: options.side ?? THREE.FrontSide
  });

  mat.userData.isToonMaterial = true;
  mat.userData.baseEmissiveIntensity = options.emissiveIntensity ?? 0.0;
  mat.userData.lockRimColor = options.rimColor !== undefined;
  return mat;
}

/**
 * Creates a distance-compensated inverted-hull outline ShaderMaterial.
 * Default ink (no colour / legacy #10182B) follows the arena theme via `setThemeOutlineColor`;
 * far outlines thin out and dissolve into the air colour to avoid dark mush at distance.
 */
export function createOutlineMaterial(options: OutlineMaterialOptions = {}): THREE.ShaderMaterial {
  const themed =
    options.color === undefined || new THREE.Color(options.color).getHex() === DEFAULT_OUTLINE_HEX;
  const transparent = options.transparent ?? false;

  const outlineUniforms: OutlineUniformSet = {
    // Themed outlines share the single THEME_OUTLINE_COLOR reference
    uOutlineColor: { value: themed ? THEME_OUTLINE_COLOR : new THREE.Color(options.color) },
    uOutlineThickness: { value: options.thickness ?? 0.052 },
    uDistanceCompensation: { value: options.distanceCompensation ?? 0.72 },
    uReferenceDistance: { value: options.referenceDistance ?? 14.0 },
    uMinScale: { value: options.minScale ?? 0.55 },
    uMaxScale: { value: options.maxScale ?? 2.35 },
    uFadeStart: { value: options.fadeStart ?? 44.0 },
    uFadeEnd: { value: options.fadeEnd ?? 96.0 },
    uFarThicknessScale: { value: options.farThicknessScale ?? 0.42 },
    uFarColorBlend: { value: options.farColorBlend ?? 0.6 },
    uOpacity: { value: options.opacity ?? 1.0 }
  };

  const merged = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, outlineUniforms]);
  for (const key of Object.keys(outlineUniforms)) {
    merged[key] = outlineUniforms[key];
  }

  const defines: Record<string, string> = {};
  if (options.useSmoothNormal) defines.USE_SMOOTH_NORMAL = '';
  if (transparent) defines.OUTLINE_TRANSPARENT = '';

  const mat = new THREE.ShaderMaterial({
    vertexShader: outlineVert,
    fragmentShader: outlineFrag,
    uniforms: merged,
    defines,
    fog: true,
    side: THREE.BackSide,
    transparent,
    depthWrite: true
  });

  mat.userData.isOutlineMaterial = true;
  mat.userData.themedOutline = themed;
  return mat;
}

/**
 * Attaches an inverted-hull outline child mesh to any target mesh.
 * Automatically uses `aSmoothNormal` if present on the target geometry.
 */
export function attachOutline(mesh: THREE.Mesh, options: OutlineMaterialOptions = {}): THREE.Mesh {
  const hasSmooth = Boolean(mesh.geometry.getAttribute('aSmoothNormal'));
  const useSmoothNormal = options.useSmoothNormal ?? hasSmooth;
  const sharedMat = options.outlineMaterial;
  const outlineMat = sharedMat ?? createOutlineMaterial({ ...options, useSmoothNormal });

  const outlineMesh = new THREE.Mesh(mesh.geometry, outlineMat);
  outlineMesh.name = 'toonOutline';
  outlineMesh.castShadow = false;
  outlineMesh.receiveShadow = false;
  outlineMesh.userData.isOutline = true;
  outlineMesh.userData.sharedGeo = true;
  if (sharedMat) {
    outlineMesh.userData.sharedMat = true;
  }
  mesh.add(outlineMesh);
  return outlineMesh;
}

/**
 * Creates a soft ground blob contact shadow for Low quality preset or extra grounding.
 */
export function createContactShadow(radius = 1.45): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: TextureFactory.createBlobShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.9
  });
  const shadowMesh = new THREE.Mesh(geo, mat);
  shadowMesh.name = 'contactShadow';
  shadowMesh.position.y = 0.04;
  shadowMesh.userData.isContactShadow = true;
  return shadowMesh;
}

export function setObjectHitFlash(root: THREE.Object3D, amount: number): void {
  const clamped = Math.max(0, Math.min(1, amount));
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (m instanceof THREE.ShaderMaterial && m.userData.isToonMaterial && m.uniforms.uHitFlash) {
        m.uniforms.uHitFlash.value = clamped;
      }
    }
  });
}

export function setObjectOutlinesVisible(root: THREE.Object3D, visible: boolean): void {
  root.traverse((child) => {
    if (child.userData.isOutline) {
      child.visible = visible;
    }
  });
}

export function setObjectContactShadowsVisible(root: THREE.Object3D, visible: boolean): void {
  root.traverse((child) => {
    if (child.userData.isContactShadow) {
      child.visible = visible;
    }
  });
}

export function syncObjectToonLighting(
  root: THREE.Object3D,
  keyDir: THREE.Vector3,
  keyColor: THREE.Color,
  shadowTint: THREE.Color,
  rimColor?: THREE.Color
): void {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (m instanceof THREE.ShaderMaterial && m.userData.isToonMaterial) {
        if (m.uniforms.uKeyDir) (m.uniforms.uKeyDir.value as THREE.Vector3).copy(keyDir);
        if (m.uniforms.uKeyColor) (m.uniforms.uKeyColor.value as THREE.Color).copy(keyColor);
        if (m.uniforms.uShadowTint) (m.uniforms.uShadowTint.value as THREE.Color).copy(shadowTint);
        if (rimColor && m.uniforms.uRimColor && !m.userData.lockRimColor) {
          (m.uniforms.uRimColor.value as THREE.Color).copy(rimColor);
        }
      }
    }
  });
}

export function disposeObject3D(obj: THREE.Object3D | null): void {
  if (!obj) return;
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry && !child.userData.sharedGeo) {
      mesh.geometry.dispose();
    }
    if (mesh.material && !child.userData.sharedMat) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m.userData?.sharedMaterial) continue;
        if ('map' in m && m.map && child.userData.disposeOwnMap && m.map instanceof THREE.Texture) {
          m.map.dispose();
        }
        m.dispose();
      }
    }
  });
}
