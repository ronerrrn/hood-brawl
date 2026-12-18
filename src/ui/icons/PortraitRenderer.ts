import * as THREE from 'three';
import { BRAWLERS, BRAWLER_IDS, getBrawlerSkin, type BrawlerId } from '../../data';
import { BrawlerAnimator, buildBrawlerVisual } from '../../characters';
import { disposeObject3D, syncObjectToonLighting } from '../../rendering/ToonMaterials';

const RENDER_SIZE = 256;
const OUTPUT_SIZE = 160;

/**
 * Offscreen 3D bust portrait renderer sharing the Engine's SINGLE WebGLRenderer.
 * Renders each brawler (+ skin) head & shoulders onto an offscreen WebGLRenderTarget
 * and composites onto a stylized Brawl-style gradient portrait badge DataURL.
 */
export class PortraitRenderer {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly cache = new Map<string, string>();

  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderTarget: THREE.WebGLRenderTarget;
  private readonly pixelBuf: Uint8Array;
  private readonly rawCanvas: HTMLCanvasElement;
  private readonly rawCtx: CanvasRenderingContext2D;
  private readonly rawImageData: ImageData;
  private readonly outCanvas: HTMLCanvasElement;
  private readonly outCtx: CanvasRenderingContext2D;

  private readonly keyDir = new THREE.Vector3(0.45, 0.72, 0.78).normalize();
  private readonly keyColor = new THREE.Color(0xfff1dc);
  private readonly shadowTint = new THREE.Color(0x303978);
  private readonly rimColor = new THREE.Color(0x7dd3fc);

  private readonly prevClearColor = new THREE.Color();

  constructor(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    const hemi = new THREE.HemisphereLight(0xcce7ff, 0x1e2550, 0.85);
    const sun = new THREE.DirectionalLight(0xfff1dc, 1.35);
    sun.position.set(4, 6.5, 7);
    const rim = new THREE.DirectionalLight(0x7dd3fc, 0.9);
    rim.position.set(-4, 4, -5);
    this.scene.add(hemi, sun, rim);

    this.camera = new THREE.PerspectiveCamera(28, 1, 0.1, 30);

    this.renderTarget = new THREE.WebGLRenderTarget(RENDER_SIZE, RENDER_SIZE, {
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
      stencilBuffer: false,
      samples: 0
    });
    this.pixelBuf = new Uint8Array(RENDER_SIZE * RENDER_SIZE * 4);

    this.rawCanvas = document.createElement('canvas');
    this.rawCanvas.width = RENDER_SIZE;
    this.rawCanvas.height = RENDER_SIZE;
    this.rawCtx = this.rawCanvas.getContext('2d')!;
    this.rawImageData = this.rawCtx.createImageData(RENDER_SIZE, RENDER_SIZE);

    this.outCanvas = document.createElement('canvas');
    this.outCanvas.width = OUTPUT_SIZE;
    this.outCanvas.height = OUTPUT_SIZE;
    this.outCtx = this.outCanvas.getContext('2d')!;
  }

  /**
   * Pre-renders default portraits for all 10 brawlers in one pass so collection/profile views are instant.
   */
  prewarmDefaults(): void {
    for (const id of BRAWLER_IDS) {
      this.getPortrait(id, 'default');
    }
  }

  /**
   * Returns a cached DataURL PNG of a 3D bust render for the given brawler and skin.
   */
  getPortrait(brawlerId: BrawlerId, skinId = 'default'): string {
    const cacheKey = `${brawlerId}:${skinId}`;
    const existing = this.cache.get(cacheKey);
    if (existing) return existing;

    const url = this.renderBustToDataURL(brawlerId, skinId);
    this.cache.set(cacheKey, url);
    return url;
  }

  private renderBustToDataURL(brawlerId: BrawlerId, skinId: string): string {
    const cfg = BRAWLERS[brawlerId];
    const skin = getBrawlerSkin(brawlerId, skinId);
    const rig = buildBrawlerVisual({ brawlerId, skinId, team: 'neutral', outlineScale: 1.05 });

    // Pose hero slightly angled toward camera for charismatic portrait framing
    const animator = new BrawlerAnimator(rig);
    animator.update(0.016, 0.4, { isLobby: true });
    rig.root.rotation.y = 0.24;
    rig.root.position.set(0, 0, 0);
    rig.root.updateMatrixWorld(true);

    this.rimColor.setHex(skin.glow ?? skin.body ?? cfg.color);
    syncObjectToonLighting(this.scene, this.keyDir, this.keyColor, this.shadowTint, this.rimColor);
    this.scene.add(rig.root);
    syncObjectToonLighting(rig.root, this.keyDir, this.keyColor, this.shadowTint, this.rimColor);

    // Frame head + upper torso dynamically based on brawler proportions
    const p = rig.proportions;
    const focusY = p.pelvisY + p.torsoHeight * 0.72 + p.headHeight * 0.5;
    const camDist = 3.2 + (p.headWidth - 0.92) * 1.4;
    this.camera.position.set(0.18, focusY + 0.14, camDist);
    this.camera.lookAt(0, focusY - 0.04, 0);
    this.camera.updateProjectionMatrix();

    // Save renderer state cleanly
    const prevTarget = this.renderer.getRenderTarget();
    const prevShadowEnabled = this.renderer.shadowMap.enabled;
    const prevAutoClear = this.renderer.autoClear;
    this.renderer.getClearColor(this.prevClearColor);
    const prevClearAlpha = this.renderer.getClearAlpha();

    this.renderer.shadowMap.enabled = false;
    this.renderer.autoClear = true;
    this.renderer.setRenderTarget(this.renderTarget);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.clear(true, true, false);
    this.renderer.render(this.scene, this.camera);
    this.renderer.readRenderTargetPixels(
      this.renderTarget,
      0,
      0,
      RENDER_SIZE,
      RENDER_SIZE,
      this.pixelBuf
    );

    // Restore renderer state immediately
    this.renderer.setRenderTarget(prevTarget);
    this.renderer.setClearColor(this.prevClearColor, prevClearAlpha);
    this.renderer.shadowMap.enabled = prevShadowEnabled;
    this.renderer.autoClear = prevAutoClear;

    // Clean up temporary rig
    this.scene.remove(rig.root);
    disposeObject3D(rig.root);

    // Convert linear RGBA buffer -> sRGB flipped Y onto rawCanvas
    const dst = this.rawImageData.data;
    const src = this.pixelBuf;
    for (let y = 0; y < RENDER_SIZE; y++) {
      const srcRow = (RENDER_SIZE - 1 - y) * RENDER_SIZE * 4;
      const dstRow = y * RENDER_SIZE * 4;
      for (let x = 0; x < RENDER_SIZE; x++) {
        const si = srcRow + x * 4;
        const di = dstRow + x * 4;
        const a = src[si + 3];
        if (a === 0) {
          dst[di] = 0;
          dst[di + 1] = 0;
          dst[di + 2] = 0;
          dst[di + 3] = 0;
        } else {
          // Gentle tone boost + sRGB gamma for crisp vibrant toon portrait
          const r = src[si] / 255;
          const g = src[si + 1] / 255;
          const b = src[si + 2] / 255;
          dst[di] = Math.min(255, Math.round(Math.pow(r * 1.08, 1 / 2.2) * 255));
          dst[di + 1] = Math.min(255, Math.round(Math.pow(g * 1.08, 1 / 2.2) * 255));
          dst[di + 2] = Math.min(255, Math.round(Math.pow(b * 1.08, 1 / 2.2) * 255));
          dst[di + 3] = a;
        }
      }
    }
    this.rawCtx.putImageData(this.rawImageData, 0, 0);

    // Composite vibrant Brawl-style backdrop + supersampled 3D bust
    const ctx = this.outCtx;
    ctx.clearRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    const accentHex = skin.preview || cfg.rarityColor;
    const bgGrad = ctx.createRadialGradient(
      OUTPUT_SIZE * 0.5,
      OUTPUT_SIZE * 0.36,
      OUTPUT_SIZE * 0.08,
      OUTPUT_SIZE * 0.5,
      OUTPUT_SIZE * 0.5,
      OUTPUT_SIZE * 0.72
    );
    bgGrad.addColorStop(0, accentHex);
    bgGrad.addColorStop(0.68, '#1D2F5E');
    bgGrad.addColorStop(1, '#0D1730');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    // Subtle diagonal comic speed-stripes in backdrop
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.translate(OUTPUT_SIZE * 0.5, OUTPUT_SIZE * 0.5);
    ctx.rotate(-0.42);
    for (let sx = -OUTPUT_SIZE; sx < OUTPUT_SIZE; sx += 28) {
      ctx.fillRect(sx, -OUTPUT_SIZE, 11, OUTPUT_SIZE * 2);
    }
    ctx.restore();

    // Draw supersampled 3D character bust
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.rawCanvas, 0, 0, RENDER_SIZE, RENDER_SIZE, -4, 4, OUTPUT_SIZE + 8, OUTPUT_SIZE + 8);

    // Bottom subtle vignette for readability
    const vig = ctx.createLinearGradient(0, OUTPUT_SIZE * 0.7, 0, OUTPUT_SIZE);
    vig.addColorStop(0, 'rgba(11, 18, 36, 0)');
    vig.addColorStop(1, 'rgba(11, 18, 36, 0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

    return this.outCanvas.toDataURL('image/png');
  }

  dispose(): void {
    this.renderTarget.dispose();
    this.cache.clear();
  }
}
