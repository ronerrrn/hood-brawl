import * as THREE from 'three';
import { ObjectPool } from '../core/ObjectPool';
import type { QualityProfile } from '../core/QualityManager';
import { TextureFactory } from '../rendering/TextureFactory';
import { createToonMaterial } from '../rendering/ToonMaterials';

export type FloatingLabelKind = 'damage' | 'crit' | 'heal' | 'poison' | 'crate' | 'status';

interface SparkParticle {
  mesh: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  vel: THREE.Vector3;
  gravity: number;
  spinSpeed: number;
  life: number;
  maxLife: number;
  baseScale: number;
  mode: 'spark' | 'smoke' | 'confetti' | 'bubble';
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  duration: number;
  maxRadius: number;
}

interface MuzzleFlashItem {
  group: THREE.Group;
  core: THREE.Mesh;
  coreMat: THREE.MeshBasicMaterial;
  halo: THREE.Sprite;
  haloMat: THREE.SpriteMaterial;
  life: number;
  duration: number;
  baseScale: number;
}

interface GroundDecalItem {
  group: THREE.Group;
  discMat: THREE.MeshBasicMaterial;
  rimMat: THREE.MeshBasicMaterial;
  life: number;
  duration: number;
}

interface LightningBoltItem {
  group: THREE.Group;
  segments: THREE.Mesh[];
  mat: THREE.MeshBasicMaterial;
  life: number;
  duration: number;
}

interface SeismicCrackItem {
  group: THREE.Group;
  rays: THREE.Mesh[];
  mat: THREE.MeshBasicMaterial;
  life: number;
  duration: number;
}

interface SlashArcItem {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  duration: number;
}

interface FloatingLabelItem {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  baseScaleX: number;
  baseScaleY: number;
}

const UP_AXIS = new THREE.Vector3(0, 1, 0);
const TMP_DIR = new THREE.Vector3();
const CONFETTI_COLORS = [0xef4444, 0xfacc15, 0x38bdf8, 0xec4899, 0x4ade80, 0xf97316];

/**
 * Fully ObjectPool-backed stylized cartoon VFX manager.
 * Handles muzzle flashes, smoke puffs, sparks, shockwaves, trails, confetti explosions,
 * Arkasha chain lightning, Zurab seismic cracks & cleave slashes, Fedya antiseptic bubbles,
 * ground scorch decals, and floating combat damage/crit/heal numbers.
 */
export class VfxManager {
  private readonly scene: THREE.Scene;
  private particleScale = 1.0;
  private isLowQuality = false;

  // Shared immutable geometries (disposed once on VfxManager.dispose)
  private readonly geoSpark = new THREE.OctahedronGeometry(0.26, 0);
  private readonly geoPuff = new THREE.SphereGeometry(0.42, 8, 7);
  private readonly geoConfetti = new THREE.BoxGeometry(0.36, 0.06, 0.24);
  private readonly geoRing = new THREE.RingGeometry(0.68, 1.0, 28);
  private readonly geoMuzzleCore = new THREE.SphereGeometry(0.48, 8, 8);
  private readonly geoDecalDisc = new THREE.CircleGeometry(1.0, 18);
  private readonly geoDecalRim = new THREE.RingGeometry(0.72, 0.98, 18);
  private readonly geoBoltSeg = new THREE.CylinderGeometry(0.11, 0.11, 1.0, 5);
  private readonly geoCrackRay = new THREE.BoxGeometry(0.32, 0.08, 1.0);
  private readonly geoSlashArc = new THREE.RingGeometry(2.4, 5.6, 22, 1, -1.12, 2.24);

  private readonly sparkPool: ObjectPool<SparkParticle>;
  private readonly puffPool: ObjectPool<SparkParticle>;
  private readonly confettiPool: ObjectPool<SparkParticle>;
  private readonly shockwavePool: ObjectPool<ShockwaveRing>;
  private readonly muzzlePool: ObjectPool<MuzzleFlashItem>;
  private readonly decalPool: ObjectPool<GroundDecalItem>;
  private readonly lightningPool: ObjectPool<LightningBoltItem>;
  private readonly crackPool: ObjectPool<SeismicCrackItem>;
  private readonly slashPool: ObjectPool<SlashArcItem>;
  private readonly labelPool: ObjectPool<FloatingLabelItem>;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.geoRing.rotateX(-Math.PI / 2);
    this.geoDecalDisc.rotateX(-Math.PI / 2);
    this.geoDecalRim.rotateX(-Math.PI / 2);
    this.geoSlashArc.rotateX(-Math.PI / 2);

    const makeParticlePool = (
      geo: THREE.BufferGeometry,
      maxSize: number,
      mode: SparkParticle['mode']
    ): ObjectPool<SparkParticle> =>
      new ObjectPool<SparkParticle>({
        maxSize,
        create: () => {
          const mat = createToonMaterial({
            color: 0xffffff,
            emissiveColor: 0xffffff,
            emissiveIntensity: mode === 'smoke' ? 0.15 : 1.8,
            transparent: mode === 'smoke' || mode === 'bubble',
            opacity: mode === 'smoke' ? 0.78 : mode === 'bubble' ? 0.85 : 1.0
          });
          const mesh = new THREE.Mesh(geo, mat);
          mesh.visible = false;
          mesh.userData.sharedGeo = true;
          this.scene.add(mesh);
          return {
            mesh,
            mat,
            vel: new THREE.Vector3(),
            gravity: 14,
            spinSpeed: 6,
            life: 0,
            maxLife: 0.45,
            baseScale: 1,
            mode
          };
        },
        reset: (item) => {
          item.mesh.visible = true;
        },
        onRelease: (item) => {
          item.mesh.visible = false;
        },
        dispose: (item) => {
          this.scene.remove(item.mesh);
          item.mat.dispose();
        }
      });

    this.sparkPool = makeParticlePool(this.geoSpark, 140, 'spark');
    this.puffPool = makeParticlePool(this.geoPuff, 80, 'smoke');
    this.confettiPool = makeParticlePool(this.geoConfetti, 80, 'confetti');

    this.shockwavePool = new ObjectPool<ShockwaveRing>({
      maxSize: 28,
      create: () => {
        const mat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        const mesh = new THREE.Mesh(this.geoRing, mat);
        mesh.visible = false;
        mesh.userData.sharedGeo = true;
        this.scene.add(mesh);
        return { mesh, mat, life: 0, duration: 0.35, maxRadius: 4 };
      },
      reset: (item) => {
        item.mesh.visible = true;
      },
      onRelease: (item) => {
        item.mesh.visible = false;
      },
      dispose: (item) => {
        this.scene.remove(item.mesh);
        item.mat.dispose();
      }
    });

    const glowTex = TextureFactory.createGlowTexture();
    this.muzzlePool = new ObjectPool<MuzzleFlashItem>({
      maxSize: 28,
      create: () => {
        const group = new THREE.Group();
        const coreMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const core = new THREE.Mesh(this.geoMuzzleCore, coreMat);
        core.userData.sharedGeo = true;
        group.add(core);

        const haloMat = new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xfacc15,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const halo = new THREE.Sprite(haloMat);
        halo.scale.set(2.5, 2.5, 1);
        group.add(halo);

        group.visible = false;
        this.scene.add(group);
        return { group, core, coreMat, halo, haloMat, life: 0, duration: 0.14, baseScale: 1 };
      },
      reset: (item) => {
        item.group.visible = true;
      },
      onRelease: (item) => {
        item.group.visible = false;
      },
      dispose: (item) => {
        this.scene.remove(item.group);
        item.coreMat.dispose();
        item.haloMat.dispose();
      }
    });

    this.decalPool = new ObjectPool<GroundDecalItem>({
      maxSize: 18,
      create: () => {
        const group = new THREE.Group();
        const discMat = new THREE.MeshBasicMaterial({
          color: 0x0b0f17,
          transparent: true,
          opacity: 0.62,
          depthWrite: false
        });
        const disc = new THREE.Mesh(this.geoDecalDisc, discMat);
        disc.userData.sharedGeo = true;
        group.add(disc);

        const rimMat = new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.5,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const rim = new THREE.Mesh(this.geoDecalRim, rimMat);
        rim.position.y = 0.008;
        rim.userData.sharedGeo = true;
        group.add(rim);

        group.visible = false;
        this.scene.add(group);
        return { group, discMat, rimMat, life: 0, duration: 6.0 };
      },
      reset: (item) => {
        item.group.visible = true;
      },
      onRelease: (item) => {
        item.group.visible = false;
      },
      dispose: (item) => {
        this.scene.remove(item.group);
        item.discMat.dispose();
        item.rimMat.dispose();
      }
    });

    this.lightningPool = new ObjectPool<LightningBoltItem>({
      maxSize: 16,
      create: () => {
        const group = new THREE.Group();
        const mat = new THREE.MeshBasicMaterial({
          color: 0xa5b4fc,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const segments: THREE.Mesh[] = [];
        for (let i = 0; i < 6; i++) {
          const seg = new THREE.Mesh(this.geoBoltSeg, mat);
          seg.userData.sharedGeo = true;
          group.add(seg);
          segments.push(seg);
        }
        group.visible = false;
        this.scene.add(group);
        return { group, segments, mat, life: 0, duration: 0.2 };
      },
      reset: (item) => {
        item.group.visible = true;
      },
      onRelease: (item) => {
        item.group.visible = false;
      },
      dispose: (item) => {
        this.scene.remove(item.group);
        item.mat.dispose();
      }
    });

    this.crackPool = new ObjectPool<SeismicCrackItem>({
      maxSize: 10,
      create: () => {
        const group = new THREE.Group();
        const mat = new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const rays: THREE.Mesh[] = [];
        for (let i = 0; i < 6; i++) {
          const ray = new THREE.Mesh(this.geoCrackRay, mat);
          ray.userData.sharedGeo = true;
          group.add(ray);
          rays.push(ray);
        }
        group.visible = false;
        this.scene.add(group);
        return { group, rays, mat, life: 0, duration: 1.5 };
      },
      reset: (item) => {
        item.group.visible = true;
      },
      onRelease: (item) => {
        item.group.visible = false;
      },
      dispose: (item) => {
        this.scene.remove(item.group);
        item.mat.dispose();
      }
    });

    this.slashPool = new ObjectPool<SlashArcItem>({
      maxSize: 12,
      create: () => {
        const mat = new THREE.MeshBasicMaterial({
          color: 0xf59e0b,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        });
        const mesh = new THREE.Mesh(this.geoSlashArc, mat);
        mesh.visible = false;
        mesh.userData.sharedGeo = true;
        this.scene.add(mesh);
        return { mesh, mat, life: 0, duration: 0.22 };
      },
      reset: (item) => {
        item.mesh.visible = true;
      },
      onRelease: (item) => {
        item.mesh.visible = false;
      },
      dispose: (item) => {
        this.scene.remove(item.mesh);
        item.mat.dispose();
      }
    });

    this.labelPool = new ObjectPool<FloatingLabelItem>({
      maxSize: 38,
      create: () => {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 76;
        const ctx = canvas.getContext('2d')!;
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        const mat = new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          depthTest: false,
          toneMapped: false
        });
        const sprite = new THREE.Sprite(mat);
        sprite.visible = false;
        this.scene.add(sprite);
        return {
          sprite,
          mat,
          canvas,
          ctx,
          tex,
          vx: 0,
          vy: 4.2,
          life: 0,
          maxLife: 0.78,
          baseScaleX: 4.2,
          baseScaleY: 1.3
        };
      },
      reset: (item) => {
        item.sprite.visible = true;
      },
      onRelease: (item) => {
        item.sprite.visible = false;
      },
      dispose: (item) => {
        this.scene.remove(item.sprite);
        item.tex.dispose();
        item.mat.dispose();
      }
    });

    // Prewarm hot pools to avoid first-hit allocation stutters
    this.sparkPool.prewarm(36);
    this.puffPool.prewarm(20);
    this.shockwavePool.prewarm(10);
    this.muzzlePool.prewarm(10);
    this.labelPool.prewarm(16);
  }

  applyQuality(profile: QualityProfile): void {
    this.particleScale = profile.particleScale;
    this.isLowQuality = profile.preset === 'low';
  }

  spawnMuzzleFlash(x: number, y: number, z: number, angle: number, colorHex: number, scale = 1.0): void {
    const fx = this.muzzlePool.acquire();
    fx.group.position.set(x + Math.sin(angle) * 0.75, y, z + Math.cos(angle) * 0.75);
    fx.coreMat.color.setHex(0xffffff);
    fx.coreMat.opacity = 0.95;
    fx.haloMat.color.setHex(colorHex);
    fx.haloMat.opacity = 0.92;
    fx.baseScale = scale;
    fx.duration = 0.13;
    fx.life = fx.duration;
    fx.core.scale.setScalar(scale);
    fx.halo.scale.set(2.4 * scale, 2.4 * scale, 1);

    if (!this.isLowQuality) {
      this.spawnSmokePuff(x + Math.sin(angle) * 0.8, y, z + Math.cos(angle) * 0.8, 0xf8fafc, 2, 0.55);
    }
  }

  spawnHitImpact(x: number, y: number, z: number, colorHex = 0xfacc15, scale = 1.0): void {
    const fx = this.muzzlePool.acquire();
    fx.group.position.set(x, Math.max(0.4, y), z);
    fx.coreMat.color.setHex(0xffffff);
    fx.coreMat.opacity = 0.95;
    fx.haloMat.color.setHex(colorHex);
    fx.haloMat.opacity = 0.94;
    fx.baseScale = scale * 1.15;
    fx.duration = 0.16;
    fx.life = fx.duration;
    fx.core.scale.setScalar(fx.baseScale);
    fx.halo.scale.set(2.8 * scale, 2.8 * scale, 1);

    this.spawnShockwave(x, z, 2.2 * scale, colorHex, 0.2);
  }

  spawnBurst(x: number, y: number, z: number, colorHex: number, count = 10, speed = 10): void {
    const actualCount = Math.max(2, Math.round(count * this.particleScale));
    for (let i = 0; i < actualCount; i++) {
      const p = this.sparkPool.acquire();
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * speed;
      p.mesh.position.set(x, y, z);
      p.vel.set(Math.cos(angle) * spd, 2.6 + Math.random() * 4.8, Math.sin(angle) * spd);
      p.gravity = 16;
      p.spinSpeed = 8;
      p.maxLife = 0.26 + Math.random() * 0.24;
      p.life = p.maxLife;
      p.baseScale = 0.65 + Math.random() * 0.72;
      p.mode = 'spark';
      p.mesh.scale.setScalar(p.baseScale);

      (p.mat.uniforms.uBaseColor.value as THREE.Color).setHex(colorHex);
      (p.mat.uniforms.uEmissiveColor.value as THREE.Color).setHex(colorHex);
      p.mat.uniforms.uEmissiveIntensity.value = 2.2;
      p.mat.uniforms.uOpacity.value = 1.0;
    }
  }

  spawnSmokePuff(x: number, y: number, z: number, colorHex = 0xe2e8f0, count = 4, scale = 0.9): void {
    const actualCount = Math.max(1, Math.round(count * this.particleScale));
    for (let i = 0; i < actualCount; i++) {
      const p = this.puffPool.acquire();
      const angle = Math.random() * Math.PI * 2;
      const spd = 1.2 + Math.random() * 2.8;
      p.mesh.position.set(x + (Math.random() - 0.5) * 0.4, y + Math.random() * 0.3, z + (Math.random() - 0.5) * 0.4);
      p.vel.set(Math.cos(angle) * spd, 1.8 + Math.random() * 2.4, Math.sin(angle) * spd);
      p.gravity = -1.8; // Rises softly like cartoon smoke
      p.spinSpeed = 2;
      p.maxLife = 0.36 + Math.random() * 0.24;
      p.life = p.maxLife;
      p.baseScale = scale * (0.65 + Math.random() * 0.55);
      p.mode = 'smoke';
      p.mesh.scale.setScalar(p.baseScale * 0.5);

      (p.mat.uniforms.uBaseColor.value as THREE.Color).setHex(colorHex);
      (p.mat.uniforms.uEmissiveColor.value as THREE.Color).setHex(colorHex);
      p.mat.uniforms.uEmissiveIntensity.value = 0.22;
      p.mat.uniforms.uOpacity.value = 0.78;
    }
  }

  spawnPoisonBubbles(x: number, y: number, z: number, count = 5): void {
    const actualCount = Math.max(2, Math.round(count * this.particleScale));
    for (let i = 0; i < actualCount; i++) {
      const p = this.puffPool.acquire();
      const angle = Math.random() * Math.PI * 2;
      const spd = 0.8 + Math.random() * 1.8;
      p.mesh.position.set(x + (Math.random() - 0.5) * 1.0, y + 0.3 + Math.random() * 0.5, z + (Math.random() - 0.5) * 1.0);
      p.vel.set(Math.cos(angle) * spd, 2.8 + Math.random() * 2.5, Math.sin(angle) * spd);
      p.gravity = -1.2;
      p.spinSpeed = 3;
      p.maxLife = 0.42 + Math.random() * 0.28;
      p.life = p.maxLife;
      p.baseScale = 0.42 + Math.random() * 0.38;
      p.mode = 'bubble';
      p.mesh.scale.setScalar(p.baseScale * 0.4);

      const col = i % 2 === 0 ? 0x10b981 : 0x4ade80;
      (p.mat.uniforms.uBaseColor.value as THREE.Color).setHex(col);
      (p.mat.uniforms.uEmissiveColor.value as THREE.Color).setHex(0x34d399);
      p.mat.uniforms.uEmissiveIntensity.value = 1.65;
      p.mat.uniforms.uOpacity.value = 0.88;
    }
  }

  spawnTrail(x: number, y: number, z: number, colorHex: number, size = 0.55): void {
    if (this.isLowQuality) return;
    const p = this.sparkPool.acquire();
    p.mesh.position.set(x, y, z);
    p.vel.set((Math.random() - 0.5) * 1.2, 0.5 + Math.random() * 0.9, (Math.random() - 0.5) * 1.2);
    p.gravity = 0;
    p.spinSpeed = 6;
    p.maxLife = 0.18;
    p.life = 0.18;
    p.baseScale = size;
    p.mode = 'spark';
    p.mesh.scale.setScalar(size);
    (p.mat.uniforms.uBaseColor.value as THREE.Color).setHex(colorHex);
    (p.mat.uniforms.uEmissiveColor.value as THREE.Color).setHex(colorHex);
    p.mat.uniforms.uEmissiveIntensity.value = 1.9;
    p.mat.uniforms.uOpacity.value = 1.0;
  }

  spawnConfettiExplosion(x: number, y: number, z: number, radius = 4.6, withConfetti = true): void {
    this.spawnShockwave(x, z, radius * 1.18, 0xf97316, 0.32);
    this.spawnGroundDecal(x, z, Math.max(2.2, radius * 0.76), 6.5);
    this.spawnBurst(x, y + 0.6, z, 0xfacc15, 14, 14);
    this.spawnSmokePuff(x, y + 0.5, z, 0xffedd5, 6, 1.35);
    this.spawnHitImpact(x, y + 0.8, z, 0xf97316, radius * 0.38);

    if (withConfetti) {
      const count = Math.max(4, Math.round(18 * this.particleScale));
      for (let i = 0; i < count; i++) {
        const c = this.confettiPool.acquire();
        const a = Math.random() * Math.PI * 2;
        const spd = 4 + Math.random() * 11;
        c.mesh.position.set(x, y + 0.7, z);
        c.vel.set(Math.cos(a) * spd, 6.5 + Math.random() * 7.5, Math.sin(a) * spd);
        c.gravity = 11.5;
        c.spinSpeed = 14;
        c.maxLife = 0.65 + Math.random() * 0.45;
        c.life = c.maxLife;
        c.baseScale = 0.9 + Math.random() * 0.5;
        c.mode = 'confetti';
        c.mesh.scale.setScalar(c.baseScale);

        const col = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        (c.mat.uniforms.uBaseColor.value as THREE.Color).setHex(col);
        (c.mat.uniforms.uEmissiveColor.value as THREE.Color).setHex(col);
        c.mat.uniforms.uEmissiveIntensity.value = 1.5;
        c.mat.uniforms.uOpacity.value = 1.0;
      }
    }
  }

  spawnShockwave(x: number, z: number, maxRadius: number, colorHex: number, duration = 0.35): void {
    const r = this.shockwavePool.acquire();
    r.mesh.position.set(x, 0.16, z);
    r.mesh.scale.setScalar(0.4);
    r.duration = duration;
    r.life = duration;
    r.maxRadius = maxRadius;
    r.mat.color.setHex(colorHex);
    r.mat.opacity = 0.94;
  }

  spawnGroundDecal(x: number, z: number, radius = 3.2, duration = 6.5): void {
    const d = this.decalPool.acquire();
    d.group.position.set(x, 0.035, z);
    d.group.scale.set(radius, 1, radius);
    d.duration = duration;
    d.life = duration;
    d.discMat.opacity = 0.6;
    d.rimMat.opacity = 0.52;
  }

  spawnChainLightning(ax: number, az: number, bx: number, bz: number): void {
    const bolt = this.lightningPool.acquire();
    bolt.duration = 0.2;
    bolt.life = bolt.duration;
    bolt.mat.opacity = 0.98;
    bolt.mat.color.setHex(0xa5b4fc);

    const steps = bolt.segments.length;
    let prevX = ax;
    let prevY = 1.3;
    let prevZ = az;

    for (let i = 0; i < steps; i++) {
      const t = (i + 1) / steps;
      const jitter = i === steps - 1 ? 0 : 0.9;
      const nextX = ax + (bx - ax) * t + (Math.random() - 0.5) * jitter;
      const nextY = 1.3 + (Math.random() - 0.5) * jitter * 0.6;
      const nextZ = az + (bz - az) * t + (Math.random() - 0.5) * jitter;

      const dx = nextX - prevX;
      const dy = nextY - prevY;
      const dz = nextZ - prevZ;
      const len = Math.max(0.05, Math.hypot(dx, dy, dz));

      const seg = bolt.segments[i];
      seg.position.set((prevX + nextX) * 0.5, (prevY + nextY) * 0.5, (prevZ + nextZ) * 0.5);
      seg.scale.set(1.2, len, 1.2);
      TMP_DIR.set(dx / len, dy / len, dz / len);
      seg.quaternion.setFromUnitVectors(UP_AXIS, TMP_DIR);

      if (!this.isLowQuality && i % 2 === 0) {
        this.spawnTrail(nextX, nextY, nextZ, 0x818cf8, 0.5);
      }

      prevX = nextX;
      prevY = nextY;
      prevZ = nextZ;
    }
  }

  spawnSeismicCrack(x: number, z: number, angle: number, maxLength = 15, colorHex = 0xf97316, duration = 1.6): void {
    const crack = this.crackPool.acquire();
    crack.group.position.set(x, 0.04, z);
    crack.group.scale.set(0.1, 1, 0.1);
    crack.duration = duration;
    crack.life = duration;
    crack.mat.color.setHex(colorHex);
    crack.mat.opacity = 0.94;

    // 3 main forward fissure rays + 3 radial shatter rays
    for (let i = 0; i < crack.rays.length; i++) {
      const ray = crack.rays[i];
      let a: number;
      let len: number;
      if (i < 3) {
        a = angle + (i - 1) * 0.22 + (Math.random() - 0.5) * 0.1;
        len = maxLength * (i === 1 ? 1.0 : 0.72);
      } else {
        a = (i / 3) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        len = maxLength * 0.4;
      }
      ray.scale.set(i === 1 ? 1.6 : 1.0, 1, len);
      ray.position.set(Math.sin(a) * len * 0.5, 0.04, Math.cos(a) * len * 0.5);
      ray.rotation.y = a;
    }
  }

  spawnSlashArc(x: number, z: number, angle: number, colorHex = 0xf59e0b): void {
    const slash = this.slashPool.acquire();
    slash.mesh.position.set(x, 1.05, z);
    slash.mesh.rotation.set(0, angle - Math.PI / 2, 0);
    slash.mesh.scale.set(1, 1, 1);
    slash.duration = 0.22;
    slash.life = slash.duration;
    slash.mat.color.setHex(colorHex);
    slash.mat.opacity = 0.94;

    for (let i = -2; i <= 2; i++) {
      const a = angle + i * 0.34;
      this.spawnBurst(x + Math.sin(a) * 4.2, 1.1, z + Math.cos(a) * 4.2, colorHex, 2, 6);
    }
  }

  spawnFloatingLabel(
    x: number,
    y: number,
    z: number,
    text: string,
    color = '#ff5252',
    kind: FloatingLabelKind = 'damage'
  ): void {
    const lbl = this.labelPool.acquire();
    const isCrit = kind === 'crit';
    const isPoison = kind === 'poison';
    const isHeal = kind === 'heal';

    lbl.maxLife = isCrit ? 0.96 : isHeal ? 0.84 : 0.76;
    lbl.life = lbl.maxLife;
    lbl.baseScaleX = isCrit ? 5.8 : isPoison ? 4.0 : 4.4;
    lbl.baseScaleY = isCrit ? 1.75 : isPoison ? 1.24 : 1.35;
    lbl.vx = (Math.random() - 0.5) * (isCrit ? 2.8 : 1.8);
    lbl.vy = isCrit ? 5.8 : isHeal ? 3.8 : 4.5;

    const ctx = lbl.ctx;
    ctx.clearRect(0, 0, lbl.canvas.width, lbl.canvas.height);
    ctx.font = isCrit ? '900 38px "Russo One", sans-serif' : '900 29px "Russo One", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = isCrit ? '#451a03' : isPoison ? '#2e1065' : isHeal ? '#052e16' : '#0f172a';
    ctx.lineWidth = isCrit ? 8.5 : 6;
    ctx.strokeText(text, 128, 40);
    ctx.fillStyle = color;
    ctx.fillText(text, 128, 40);
    lbl.tex.needsUpdate = true;

    const jitterX = (Math.random() - 0.5) * 1.15;
    const jitterZ = (Math.random() - 0.5) * 0.65;
    lbl.sprite.position.set(x + jitterX, y + (isCrit ? 3.1 : 2.6), z + jitterZ);
    lbl.sprite.scale.set(lbl.baseScaleX * 1.4, lbl.baseScaleY * 1.4, 1);
    lbl.mat.opacity = 1;
  }

  private updateParticlePool(pool: ObjectPool<SparkParticle>, dt: number): void {
    pool.forEachActive((p) => {
      p.life -= dt;
      if (p.life <= 0) {
        pool.release(p);
        return;
      }
      p.vel.y -= p.gravity * dt;
      if (p.mode === 'confetti') {
        p.vel.x *= Math.pow(0.28, dt);
        p.vel.z *= Math.pow(0.28, dt);
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.08 && p.mode === 'confetti') {
        p.mesh.position.y = 0.08;
        p.vel.y = Math.abs(p.vel.y) * 0.25;
      }

      p.mesh.rotation.x += dt * p.spinSpeed;
      p.mesh.rotation.y += dt * (p.spinSpeed * 0.72);
      const t = Math.max(0, p.life / p.maxLife);

      if (p.mode === 'smoke') {
        const grow = 0.55 + (1 - t) * 1.25;
        p.mesh.scale.setScalar(p.baseScale * grow);
        p.mat.uniforms.uOpacity.value = t * 0.72;
      } else if (p.mode === 'bubble') {
        const pop = t > 0.15 ? 0.65 + (1 - t) * 0.85 : t / 0.15;
        p.mesh.scale.setScalar(p.baseScale * pop);
        p.mat.uniforms.uOpacity.value = Math.min(0.88, t * 1.4);
      } else {
        p.mesh.scale.setScalar(p.baseScale * Math.max(0.1, t));
      }
    });
  }

  update(dt: number): void {
    this.updateParticlePool(this.sparkPool, dt);
    this.updateParticlePool(this.puffPool, dt);
    this.updateParticlePool(this.confettiPool, dt);

    this.shockwavePool.forEachActive((r) => {
      r.life -= dt;
      if (r.life <= 0) {
        this.shockwavePool.release(r);
        return;
      }
      const p = 1 - r.life / Math.max(0.001, r.duration);
      const scale = 0.4 + (r.maxRadius - 0.4) * p;
      r.mesh.scale.setScalar(scale);
      r.mat.opacity = Math.max(0, (1 - p) * 0.92);
    });

    this.muzzlePool.forEachActive((fx) => {
      fx.life -= dt;
      if (fx.life <= 0) {
        this.muzzlePool.release(fx);
        return;
      }
      const p = 1 - fx.life / Math.max(0.001, fx.duration);
      fx.core.scale.setScalar(fx.baseScale * (1 + p * 0.7));
      const hs = 2.4 * fx.baseScale * (1 + p * 0.55);
      fx.halo.scale.set(hs, hs, 1);
      fx.coreMat.opacity = 0.95 * (1 - p);
      fx.haloMat.opacity = 0.92 * (1 - p);
    });

    this.decalPool.forEachActive((d) => {
      d.life -= dt;
      if (d.life <= 0) {
        this.decalPool.release(d);
        return;
      }
      const p = 1 - d.life / Math.max(0.001, d.duration);
      const fadeOut = p < 0.72 ? 1 : (1 - p) / 0.28;
      d.discMat.opacity = 0.6 * fadeOut;
      d.rimMat.opacity = Math.max(0, 0.52 * (1 - p * 3.8));
    });

    this.lightningPool.forEachActive((b) => {
      b.life -= dt;
      if (b.life <= 0) {
        this.lightningPool.release(b);
        return;
      }
      const t = b.life / Math.max(0.001, b.duration);
      b.mat.opacity = t * 0.98;
    });

    this.crackPool.forEachActive((c) => {
      c.life -= dt;
      if (c.life <= 0) {
        this.crackPool.release(c);
        return;
      }
      const p = 1 - c.life / Math.max(0.001, c.duration);
      const grow = Math.min(1, p * 5.2);
      c.group.scale.set(grow, 1, grow);
      c.mat.opacity = p < 0.28 ? 0.92 : Math.max(0, 0.92 * (1 - (p - 0.28) / 0.72));
    });

    this.slashPool.forEachActive((s) => {
      s.life -= dt;
      if (s.life <= 0) {
        this.slashPool.release(s);
        return;
      }
      const p = 1 - s.life / Math.max(0.001, s.duration);
      const sc = 1 + p * 0.45;
      s.mesh.scale.set(sc, 1, sc);
      s.mat.opacity = Math.max(0, 0.94 * (1 - p));
    });

    this.labelPool.forEachActive((lbl) => {
      lbl.life -= dt;
      if (lbl.life <= 0) {
        this.labelPool.release(lbl);
        return;
      }
      lbl.sprite.position.x += lbl.vx * dt;
      lbl.sprite.position.y += lbl.vy * dt;
      lbl.vy *= Math.pow(0.18, dt);

      const t = Math.max(0, 1 - lbl.life / lbl.maxLife);
      const pop = t < 0.16 ? 1.48 - (t / 0.16) * 0.48 : 1.0;
      lbl.sprite.scale.set(lbl.baseScaleX * pop, lbl.baseScaleY * pop, 1);
      lbl.mat.opacity = t < 0.62 ? 1 : Math.max(0, (1 - t) / 0.38);
    });
  }

  clear(): void {
    this.sparkPool.releaseAll();
    this.puffPool.releaseAll();
    this.confettiPool.releaseAll();
    this.shockwavePool.releaseAll();
    this.muzzlePool.releaseAll();
    this.decalPool.releaseAll();
    this.lightningPool.releaseAll();
    this.crackPool.releaseAll();
    this.slashPool.releaseAll();
    this.labelPool.releaseAll();
  }

  dispose(): void {
    this.sparkPool.dispose();
    this.puffPool.dispose();
    this.confettiPool.dispose();
    this.shockwavePool.dispose();
    this.muzzlePool.dispose();
    this.decalPool.dispose();
    this.lightningPool.dispose();
    this.crackPool.dispose();
    this.slashPool.dispose();
    this.labelPool.dispose();

    this.geoSpark.dispose();
    this.geoPuff.dispose();
    this.geoConfetti.dispose();
    this.geoRing.dispose();
    this.geoMuzzleCore.dispose();
    this.geoDecalDisc.dispose();
    this.geoDecalRim.dispose();
    this.geoBoltSeg.dispose();
    this.geoCrackRay.dispose();
    this.geoSlashArc.dispose();
  }
}
