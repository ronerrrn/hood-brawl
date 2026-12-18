import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import type { QualityProfile } from '../core/QualityManager';
import gradeVignetteVert from './shaders/gradeVignette.vert.glsl?raw';
import gradeVignetteFrag from './shaders/gradeVignette.frag.glsl?raw';

const GradeVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uSaturation: { value: 1.12 },
    uContrast: { value: 1.05 },
    uVignetteIntensity: { value: 0.24 },
    uVignetteSoftness: { value: 0.48 }
  },
  vertexShader: gradeVignetteVert,
  fragmentShader: gradeVignetteFrag
};

/**
 * Post-processing pipeline built on Three.js JSM EffectComposer:
 * HDR HalfFloat target -> RenderPass -> Selective UnrealBloomPass (threshold >= 1.0)
 * -> OutputPass (ACES + sRGB) -> Color Grade & Soft Vignette ShaderPass.
 * Completely bypassed on Low quality for peak mobile FPS.
 */
export class PostFX {
  private readonly renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private renderPass: RenderPass | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private outputPass: OutputPass | null = null;
  private gradePass: ShaderPass | null = null;

  private activeScene: THREE.Scene | null = null;
  private activeCamera: THREE.Camera | null = null;
  private enabled = true;
  private currentMsaa = -1;
  private width = 1;
  private height = 1;
  private dpr = 1;

  constructor(renderer: THREE.WebGLRenderer, initialProfile: QualityProfile) {
    this.renderer = renderer;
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
        samples: clampedSamples
      }
    );

    const placeholderScene = this.activeScene ?? new THREE.Scene();
    const placeholderCamera = this.activeCamera ?? new THREE.PerspectiveCamera();

    this.composer = new EffectComposer(this.renderer, target);
    this.composer.setPixelRatio(this.dpr);
    this.composer.setSize(this.width, this.height);

    this.renderPass = new RenderPass(placeholderScene, placeholderCamera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(this.width, this.height),
      0.44,
      0.36,
      1.0
    );
    this.outputPass = new OutputPass();
    this.gradePass = new ShaderPass(GradeVignetteShader);

    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);
    this.composer.addPass(this.gradePass);
  }

  setScene(scene: THREE.Scene, camera: THREE.Camera): void {
    this.activeScene = scene;
    this.activeCamera = camera;
    if (this.renderPass) {
      this.renderPass.scene = scene;
      this.renderPass.camera = camera;
    }
  }

  applyQuality(profile: QualityProfile): void {
    this.enabled = profile.postFX;
    if (!profile.postFX) {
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
      this.gradePass.uniforms.uSaturation.value = profile.colorGrade ? 1.12 : 1.0;
      this.gradePass.uniforms.uContrast.value = profile.colorGrade ? 1.05 : 1.0;
      this.gradePass.uniforms.uVignetteIntensity.value = profile.vignette ? 0.24 : 0.0;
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
  }

  render(): void {
    if (!this.activeScene || !this.activeCamera) return;
    if (this.enabled && this.composer) {
      if (this.renderPass) {
        this.renderPass.scene = this.activeScene;
        this.renderPass.camera = this.activeCamera;
      }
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
    this.outputPass?.dispose();
    this.gradePass?.dispose();
    this.renderPass = null;
    this.bloomPass = null;
    this.outputPass = null;
    this.gradePass = null;
    this.currentMsaa = -1;
  }

  dispose(): void {
    this.disposeComposer();
  }
}
