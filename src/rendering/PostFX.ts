import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import type { QualityProfile } from '../core/QualityManager';
import gradeVignetteVert from './shaders/gradeVignette.vert.glsl?raw';
import gradeVignetteFrag from './shaders/gradeVignette.frag.glsl?raw';

/**
 * Per-scene grading mood. Scenes publish it on `scene.userData.gradeAtmosphere`
 * (see LightingRig.applyArenaTheme / applyLobbyAtmosphere); PostFX picks it up automatically.
 */
export interface GradeAtmosphere {
  /** Cool tint pushed into shadows (split-toning). */
  shadowTone: THREE.ColorRepresentation;
  /** Warm tint pushed into highlights (split-toning). */
  highlightTone: THREE.ColorRepresentation;
  /** Colour the screen corners sink into (multiplicative, should be mid-bright, never black). */
  vignetteColor: THREE.ColorRepresentation;
  /** Split-toning amount (default 0.22). */
  splitStrength?: number;
  /** Scene-referred exposure multiplier on top of renderer.toneMappingExposure (default 1.0). */
  exposure?: number;
}

const DEFAULT_ATMOSPHERE: Required<GradeAtmosphere> = {
  shadowTone: 0x7a7cd6,
  highlightTone: 0xffcfa0,
  vignetteColor: 0x867ab8,
  splitStrength: 0.18,
  exposure: 1.0
};

const GRADE_SATURATION = 1.09;
const GRADE_CONTRAST = 1.05;
const VIGNETTE_INTENSITY = 0.32;
const VIGNETTE_SOFTNESS = 0.52;

// Ensure FXAA always writes opaque alpha = 1.0 (Medium bypasses gradePass, so transparent
// meshes / additive bloom could otherwise leave non-unit alpha in the swap buffer).
const OpaqueFXAAShader = {
  ...FXAAShader,
  fragmentShader: FXAAShader.fragmentShader.replace(
    'gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );',
    'gl_FragColor = vec4( ApplyFXAA( tDiffuse, resolution.xy, vUv ).rgb, 1.0 );'
  )
};

const GradeVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uExposure: { value: 1.0 },
    uSaturation: { value: GRADE_SATURATION },
    uContrast: { value: GRADE_CONTRAST },
    uShadowTone: { value: new THREE.Color(DEFAULT_ATMOSPHERE.shadowTone) },
    uHighlightTone: { value: new THREE.Color(DEFAULT_ATMOSPHERE.highlightTone) },
    uSplitStrength: { value: DEFAULT_ATMOSPHERE.splitStrength },
    uVignetteIntensity: { value: VIGNETTE_INTENSITY },
    uVignetteSoftness: { value: VIGNETTE_SOFTNESS },
    uVignetteColor: { value: new THREE.Color(DEFAULT_ATMOSPHERE.vignetteColor) },
    uAspect: { value: 1.0 }
  },
  vertexShader: gradeVignetteVert,
  fragmentShader: gradeVignetteFrag
};

/**
 * HDR post-processing pipeline (Three.js JSM EffectComposer):
 *
 *   RenderPass        -> linear HDR HalfFloat target (MSAA on High)
 *   UnrealBloomPass   -> selective: only HDR emissive / hitFlash (> threshold) blooms
 *   Grade ShaderPass  -> scene-referred exposure, log contrast, split-toning, vibrance,
 *                        atmospheric tinted vignette (HDR-safe, no clipping, opaque alpha)
 *   OutputPass        -> ACES Filmic tone mapping + sRGB transfer (single tone-map point)
 *   FXAA ShaderPass   -> display-referred AA, only when the target has no MSAA (Medium)
 *
 * Completely bypassed on Low quality (direct renderer.render, tone-mapped in-material).
 */
export class PostFX {
  private readonly renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private renderPass: RenderPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private gradePass: ShaderPass | null = null;
  private outputPass: OutputPass | null = null;
  private fxaaPass: ShaderPass | null = null;

  private activeScene: THREE.Scene | null = null;
  private activeCamera: THREE.Camera | null = null;
  private appliedAtmosphere: GradeAtmosphere | null = null;
  private profile: QualityProfile;
  private enabled = true;
  private currentMsaa = -1;
  private width = 1;
  private height = 1;
  private dpr = 1;

  constructor(renderer: THREE.WebGLRenderer, initialProfile: QualityProfile) {
    this.renderer = renderer;
    this.profile = initialProfile;
    this.applyQuality(initialProfile);
  }

  private ensureComposer(msaaSamples: number): void {
    const maxSamples = this.renderer.capabilities.maxSamples ?? 0;
    const clampedSamples = Math.max(0, Math.min(msaaSamples, maxSamples));

    if (this.composer && this.currentMsaa === clampedSamples) return;

    this.disposeComposer();
    this.currentMsaa = clampedSamples;

    const target = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(this.width * this.dpr)),
      Math.max(1, Math.floor(this.height * this.dpr)),
      {
        type: THREE.HalfFloatType,
        format: THREE.RGBAFormat,
        colorSpace: THREE.LinearSRGBColorSpace,
        depthBuffer: true,
        stencilBuffer: false,
        samples: clampedSamples
      }
    );

    const placeholderScene = this.activeScene ?? new THREE.Scene();
    const placeholderCamera = this.activeCamera ?? new THREE.PerspectiveCamera();

    this.composer = new EffectComposer(this.renderer, target);

    this.renderPass = new RenderPass(placeholderScene, placeholderCamera);
    this.renderPass.clearAlpha = 1.0;
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(this.width * this.dpr)), Math.max(1, Math.floor(this.height * this.dpr))),
      0.44,
      0.36,
      1.0
    );
    this.gradePass = new ShaderPass(GradeVignetteShader);
    this.gradePass.material.blending = THREE.NoBlending;
    this.outputPass = new OutputPass();
    this.fxaaPass = new ShaderPass(OpaqueFXAAShader);
    this.fxaaPass.material.blending = THREE.NoBlending;

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.gradePass);
    this.composer.addPass(this.outputPass);
    this.composer.addPass(this.fxaaPass);

    this.composer.setPixelRatio(this.dpr);
    this.composer.setSize(this.width, this.height);

    this.appliedAtmosphere = null;
    this.updateResolutionUniforms();
  }

  setScene(scene: THREE.Scene, camera: THREE.Camera): void {
    this.activeScene = scene;
    this.activeCamera = camera;
    if (this.renderPass) {
      this.renderPass.scene = scene;
      this.renderPass.camera = camera;
    }
    this.syncAtmosphere();
  }

  /** Explicitly set the grading mood (otherwise read from `scene.userData.gradeAtmosphere`). */
  setAtmosphere(atmosphere: GradeAtmosphere): void {
    if (this.activeScene) {
      this.activeScene.userData.gradeAtmosphere = atmosphere;
    }
    this.appliedAtmosphere = null;
    this.syncAtmosphere();
  }

  private syncAtmosphere(): void {
    if (!this.gradePass) return;
    const atm = (this.activeScene?.userData.gradeAtmosphere as GradeAtmosphere | undefined) ?? DEFAULT_ATMOSPHERE;
    if (atm === this.appliedAtmosphere) return;
    this.appliedAtmosphere = atm;

    const u = this.gradePass.uniforms;
    (u.uShadowTone.value as THREE.Color).set(atm.shadowTone);
    (u.uHighlightTone.value as THREE.Color).set(atm.highlightTone);
    (u.uVignetteColor.value as THREE.Color).set(atm.vignetteColor);
    u.uSplitStrength.value = this.profile.colorGrade ? (atm.splitStrength ?? DEFAULT_ATMOSPHERE.splitStrength) : 0.0;
    u.uExposure.value = atm.exposure ?? DEFAULT_ATMOSPHERE.exposure;
  }

  applyQuality(profile: QualityProfile): void {
    this.profile = profile;
    this.enabled = profile.postFX;
    if (!profile.postFX) {
      // Low: zero composer cost, direct render with in-material ACES + sRGB
      this.disposeComposer();
      return;
    }

    this.ensureComposer(profile.msaaSamples);

    if (this.bloomPass) {
      this.bloomPass.strength = profile.bloomStrength;
      this.bloomPass.radius = profile.bloomRadius;
      this.bloomPass.threshold = profile.bloomThreshold;
      this.bloomPass.enabled = profile.bloomStrength > 0;
    }

    if (this.gradePass) {
      this.gradePass.enabled = profile.colorGrade || profile.vignette;
      const u = this.gradePass.uniforms;
      u.uSaturation.value = profile.colorGrade ? GRADE_SATURATION : 1.0;
      u.uContrast.value = profile.colorGrade ? GRADE_CONTRAST : 1.0;
      u.uVignetteIntensity.value = profile.vignette ? VIGNETTE_INTENSITY : 0.0;
      u.uVignetteSoftness.value = VIGNETTE_SOFTNESS;
      this.appliedAtmosphere = null;
      this.syncAtmosphere();
    }

    if (this.fxaaPass) {
      // MSAA target already resolves edges on High; FXAA only where there is no MSAA.
      this.fxaaPass.enabled = this.currentMsaa === 0;
    }
  }

  private updateResolutionUniforms(): void {
    const pxW = Math.max(1, Math.floor(this.width * this.dpr));
    const pxH = Math.max(1, Math.floor(this.height * this.dpr));
    if (this.fxaaPass) {
      (this.fxaaPass.uniforms.resolution.value as THREE.Vector2).set(1 / pxW, 1 / pxH);
    }
    if (this.gradePass) {
      this.gradePass.uniforms.uAspect.value = this.width / this.height;
    }
  }

  setSize(width: number, height: number, dpr: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.dpr = Math.max(1, dpr);
    if (this.composer && this.enabled) {
      this.composer.setPixelRatio(this.dpr);
      this.composer.setSize(this.width, this.height);
    }
    this.updateResolutionUniforms();
  }

  render(): void {
    if (!this.activeScene || !this.activeCamera) return;
    if (this.enabled && this.composer) {
      if (this.renderPass) {
        this.renderPass.scene = this.activeScene;
        this.renderPass.camera = this.activeCamera;
      }
      this.syncAtmosphere();
      this.composer.render();
    } else {
      this.renderer.render(this.activeScene, this.activeCamera);
    }
  }

  private disposeComposer(): void {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    this.bloomPass?.dispose();
    this.gradePass?.dispose();
    this.outputPass?.dispose();
    this.fxaaPass?.dispose();
    this.renderPass = null;
    this.bloomPass = null;
    this.gradePass = null;
    this.outputPass = null;
    this.fxaaPass = null;
    this.appliedAtmosphere = null;
    this.currentMsaa = -1;
  }

  dispose(): void {
    this.disposeComposer();
  }
}
