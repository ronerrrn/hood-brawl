import * as THREE from 'three';
import { ObjectPool } from '../core/ObjectPool';
import type { QualityProfile } from '../core/QualityManager';
import { createToonMaterial } from '../rendering/ToonMaterials';

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  life: number;
  duration: number;
  maxRadius: number;
}

/**
 * Pooled HDR-emissive VFX manager. Particles and shockwaves use emissiveIntensity > 1.0
 * so they trigger Selective Bloom cleanly on High/Medium presets.
 */
export class VfxManager {
  private readonly scene: THREE.Scene;
  private readonly sparkPool: ObjectPool<SparkParticle>;
  private readonly shockwavePool: ObjectPool<ShockwaveRing>;
  private readonly sharedSparkGeo = new THREE.OctahedronGeometry(0.28, 0);
  private readonly sharedRingGeo = new THREE.RingGeometry(0.76, 1.0, 28);
  private particleScale = 1.0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.sharedRingGeo.rotateX(-Math.PI / 2);

    this.sparkPool = new ObjectPool<SparkParticle>({
      maxSize: 120,
      create: () => {
        const mat = createToonMaterial({
          color: 0xfacc15,
          emissiveColor: 0xfacc15,
          emissiveIntensity: 2.2
        });
        const mesh = new THREE.Mesh(this.sharedSparkGeo, mat);
        mesh.visible = false;
        mesh.userData.sharedGeo = true;
        this.scene.add(mesh);
        return {
          mesh,
          vel: new THREE.Vector3(),
          life: 0,
          maxLife: 0.45,
          baseScale: 1
        };
      },
      reset: (item) => {
        item.mesh.visible = true;
        item.life = item.maxLife;
      },
      onRelease: (item) => {
        item.mesh.visible = false;
      },
      dispose: (item) => {
        this.scene.remove(item.mesh);
        (item.mesh.material as THREE.Material).dispose();
      }
    });

    this.shockwavePool = new ObjectPool<ShockwaveRing>({
      maxSize: 24,
      create: () => {
        const mat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending
        });
        const mesh = new THREE.Mesh(this.sharedRingGeo, mat);
        mesh.visible = false;
        mesh.userData.sharedGeo = true;
        this.scene.add(mesh);
        return {
          mesh,
          life: 0,
          duration: 0.35,
          maxRadius: 4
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
        (item.mesh.material as THREE.Material).dispose();
      }
    });
  }

  applyQuality(profile: QualityProfile): void {
    this.particleScale = profile.particleScale;
  }

  spawnBurst(x: number, y: number, z: number, colorHex: number, count = 10, speed = 10): void {
    const actualCount = Math.max(2, Math.round(count * this.particleScale));
    for (let i = 0; i < actualCount; i++) {
      const p = this.sparkPool.acquire();
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * speed;
      p.mesh.position.set(x, y, z);
      p.vel.set(Math.cos(angle) * spd, 2.5 + Math.random() * 4.5, Math.sin(angle) * spd);
      p.maxLife = 0.28 + Math.random() * 0.25;
      p.life = p.maxLife;
      p.baseScale = 0.7 + Math.random() * 0.7;
      p.mesh.scale.setScalar(p.baseScale);

      const mat = p.mesh.material as THREE.ShaderMaterial;
      (mat.uniforms.uBaseColor.value as THREE.Color).setHex(colorHex);
      (mat.uniforms.uEmissiveColor.value as THREE.Color).setHex(colorHex);
      mat.uniforms.uEmissiveIntensity.value = 2.3;
    }
  }

  spawnShockwave(x: number, z: number, maxRadius: number, colorHex: number, duration = 0.35): void {
    const r = this.shockwavePool.acquire();
    r.mesh.position.set(x, 0.16, z);
    r.mesh.scale.setScalar(0.4);
    r.duration = duration;
    r.life = duration;
    r.maxRadius = maxRadius;

    const mat = r.mesh.material as THREE.MeshBasicMaterial;
    mat.color.setHex(colorHex);
    mat.opacity = 0.92;
  }

  update(dt: number): void {
    this.sparkPool.forEachActive((p) => {
      p.life -= dt;
      if (p.life <= 0) {
        this.sparkPool.release(p);
        return;
      }
      p.vel.y -= 16 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.y += dt * 5;
      const t = Math.max(0, p.life / p.maxLife);
      p.mesh.scale.setScalar(p.baseScale * t);
    });

    this.shockwavePool.forEachActive((r) => {
      r.life -= dt;
      if (r.life <= 0) {
        this.shockwavePool.release(r);
        return;
      }
      const progress = 1 - r.life / Math.max(0.001, r.duration);
      const scale = 0.4 + (r.maxRadius - 0.4) * progress;
      r.mesh.scale.setScalar(scale);
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - progress) * 0.9);
    });
  }

  clear(): void {
    this.sparkPool.releaseAll();
    this.shockwavePool.releaseAll();
  }

  dispose(): void {
    this.sparkPool.dispose();
    this.shockwavePool.dispose();
    this.sharedSparkGeo.dispose();
    this.sharedRingGeo.dispose();
  }
}
