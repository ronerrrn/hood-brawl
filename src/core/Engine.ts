import * as THREE from 'three';
import type { EventBus, GameEventMap, SceneMode } from './EventBus';
import type { InputManager } from './InputManager';
import type { QualityManager, QualityProfile } from './QualityManager';
import { PostFX } from '../rendering/PostFX';

export interface SceneEnterPayload {
  [key: string]: unknown;
}

export interface ISceneController {
  readonly mode: SceneMode;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  onEnter(payload?: SceneEnterPayload): void;
  onExit(): void;
  onResize(width: number, height: number): void;
  onQualityChange(profile: QualityProfile): void;
  update(dt: number, elapsed: number): void;
}

export interface EngineOptions {
  container: HTMLElement;
  events: EventBus<GameEventMap>;
  quality: QualityManager;
  input: InputManager;
}

/**
 * Unified 3D game engine owning a SINGLE WebGLRenderer and a single RAF loop,
 * switching seamlessly between `lobby` and `battle` scenes without recreating WebGL contexts.
 */
export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly postFX: PostFX;
  readonly container: HTMLElement;
  readonly events: EventBus<GameEventMap>;
  readonly quality: QualityManager;
  readonly input: InputManager;

  private readonly scenes = new Map<SceneMode, ISceneController>();
  private activeController: ISceneController | null = null;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsed = 0;
  private isPaused = false;
  private contextLost = false;

  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;

  private resizeObserver: ResizeObserver | null = null;
  private unsubQuality: (() => void) | null = null;
  private readonly onWindowResizeBound: () => void;
  private readonly onContextLostBound: (e: Event) => void;
  private readonly onContextRestoredBound: () => void;

  constructor(options: EngineOptions) {
    this.container = options.container;
    this.events = options.events;
    this.quality = options.quality;
    this.input = options.input;

    THREE.ColorManagement.enabled = true;

    const initialProfile = this.quality.getProfile();
    const dpr = this.quality.getEffectiveDpr();
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    // r187: PCFSoftShadowMap was removed; PCFShadowMap = Vogel-disk PCF honouring shadow.radius
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.enabled = initialProfile.shadows;
    this.renderer.shadowMap.autoUpdate = initialProfile.shadows;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);

    const canvas = this.renderer.domElement;
    canvas.className = 'game-canvas-3d';
    if (this.container.firstChild) {
      this.container.insertBefore(canvas, this.container.firstChild);
    } else {
      this.container.appendChild(canvas);
    }

    this.postFX = new PostFX(this.renderer, initialProfile);
    this.postFX.setSize(width, height, dpr);

    this.onWindowResizeBound = () => this.handleResize();
    this.onContextLostBound = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
    };
    this.onContextRestoredBound = () => {
      this.contextLost = false;
      this.applyQuality(this.quality.getProfile());
    };

    window.addEventListener('resize', this.onWindowResizeBound);
    canvas.addEventListener('webglcontextlost', this.onContextLostBound);
    canvas.addEventListener('webglcontextrestored', this.onContextRestoredBound);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    this.unsubQuality = this.quality.subscribe((profile) => {
      this.applyQuality(profile);
      this.events.emit('quality:change', { preset: profile.preset, profile });
    });
  }

  registerScene(controller: ISceneController): void {
    this.scenes.set(controller.mode, controller);
    controller.onQualityChange(this.quality.getProfile());
  }

  getActiveMode(): SceneMode | null {
    return this.activeController?.mode ?? null;
  }

  getActiveScene(): ISceneController | null {
    return this.activeController;
  }

  getFps(): number {
    return this.currentFps;
  }

  switchScene(mode: SceneMode, payload?: SceneEnterPayload): void {
    const next = this.scenes.get(mode);
    if (!next) {
      throw new Error(`Scene "${mode}" is not registered on Engine.`);
    }
    const prevMode = this.activeController?.mode ?? null;
    if (this.activeController) {
      this.activeController.onExit();
    }

    this.isPaused = false;
    this.input.setPaused(false);
    this.activeController = next;
    this.activeController.onEnter(payload);
    this.activeController.onQualityChange(this.quality.getProfile());

    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.activeController.onResize(width, height);
    this.postFX.setScene(this.activeController.scene, this.activeController.camera);
    this.input.setBattleActive(mode === 'battle', mode === 'battle' ? this.activeController.camera : null);

    this.events.emit('scene:change', { from: prevMode, to: mode });
  }

  setPaused(paused: boolean): void {
    this.isPaused = paused;
    this.input.setPaused(paused);
    if (!paused) {
      this.lastTimestamp = performance.now();
    }
  }

  getPaused(): boolean {
    return this.isPaused;
  }

  start(): void {
    if (this.rafId !== null) return;
    this.input.attach();
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      this.rafId = requestAnimationFrame(tick);
      if (this.contextLost) return;

      const rawDt = (now - this.lastTimestamp) / 1000;
      this.lastTimestamp = now;
      const dt = Math.min(0.05, Math.max(0.0001, rawDt));

      this.fpsAccum += rawDt;
      this.fpsFrames++;
      if (this.fpsAccum >= 0.5) {
        this.currentFps = Math.max(1, Math.round(this.fpsFrames / this.fpsAccum));
        this.fpsAccum = 0;
        this.fpsFrames = 0;
      }

      if (this.activeController) {
        if (!this.isPaused) {
          this.elapsed += dt;
          this.activeController.update(dt, this.elapsed);
        }
        this.postFX.render();
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private applyQuality(profile: QualityProfile): void {
    const dpr = this.quality.getEffectiveDpr();
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = profile.shadows;
    this.renderer.shadowMap.autoUpdate = profile.shadows;
    if (profile.shadows) {
      this.renderer.shadowMap.needsUpdate = true;
    }

    this.postFX.applyQuality(profile);
    this.postFX.setSize(width, height, dpr);

    for (const ctrl of this.scenes.values()) {
      ctrl.onQualityChange(profile);
    }
  }

  private handleResize(): void {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const dpr = this.quality.getEffectiveDpr();

    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height);
    this.postFX.setSize(width, height, dpr);

    if (this.activeController) {
      this.activeController.onResize(width, height);
    }
  }

  dispose(): void {
    this.stop();
    this.input.detach();
    this.unsubQuality?.();
    this.resizeObserver?.disconnect();
    window.removeEventListener('resize', this.onWindowResizeBound);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.onContextLostBound);
    canvas.removeEventListener('webglcontextrestored', this.onContextRestoredBound);

    for (const ctrl of this.scenes.values()) {
      ctrl.onExit();
    }
    this.scenes.clear();
    this.postFX.dispose();
    this.renderer.dispose();
    canvas.remove();
  }
}
