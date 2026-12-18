import * as THREE from 'three';
import { ObjectPool } from '../core/ObjectPool';
import { ARENA_HALF_SIZE, BRAWLERS, type GameModeId } from '../data';
import { TextureFactory } from '../rendering/TextureFactory';
import { createToonMaterial, disposeObject3D } from '../rendering/ToonMaterials';
import type { ProjectileVisualKind } from './CombatTypes';
import type { Fighter } from './Fighter';

export interface ProjectileSpawnParams {
  x: number;
  y: number;
  z: number;
  angle: number;
  damage: number;
  speed: number;
  range: number;
  radius: number;
  color: number;
  owner: Fighter;
  isRocket?: boolean;
  isLob?: boolean;
  isSteam?: boolean;
  isChain?: boolean;
  isPoison?: boolean;
  isCrit?: boolean;
  bouncesLeft?: number;
  visualKind?: ProjectileVisualKind;
}

export interface PooledProjectile {
  readonly poolKey: Exclude<ProjectileVisualKind, 'pellet'>;
  readonly baseRadius: number;
  readonly mesh: THREE.Object3D;

  // Dynamic materials for quick tinting without reallocations
  bodyMat: THREE.ShaderMaterial | null;
  streakMat: THREE.MeshBasicMaterial | null;
  glowMat: THREE.SpriteMaterial | null;
  steamMat: THREE.MeshBasicMaterial | null;

  // Lob-specific ground visuals (Zhora's tire)
  tireShadow: THREE.Mesh | null;
  landMarker: THREE.Group | null;
  landPulse: THREE.Mesh | null;
  landRingMat: THREE.MeshBasicMaterial | null;
  landPulseMat: THREE.MeshBasicMaterial | null;
  isEnemyTire: boolean;
  landX: number;
  landZ: number;

  // Combat state
  active: boolean;
  owner: Fighter | null;
  damage: number;
  speed: number;
  range: number;
  radius: number;
  radiusScale: number;
  color: number;
  dirX: number;
  dirZ: number;
  distanceTraveled: number;
  trailTimer: number;

  isRocket: boolean;
  isLob: boolean;
  isSteam: boolean;
  isChain: boolean;
  isPoison: boolean;
  isCrit: boolean;
  hasBounced: boolean;
  bouncesLeft: number;
  visualKind: ProjectileVisualKind;
}

type PoolKey = Exclude<ProjectileVisualKind, 'pellet'>;

function getBaseRadius(key: PoolKey): number {
  switch (key) {
    case 'rocket':
      return 0.6;
    case 'coin':
      return 0.32;
    case 'razor':
      return 0.38;
    case 'tire':
      return 0.7;
    case 'syringe':
      return 0.4;
    case 'electric':
      return 0.45;
    case 'steam':
      return 0.55;
    default:
      return 0.42;
  }
}

/**
 * Strictly ObjectPool-backed 3D projectile manager covering all 10 brawlers' projectile types.
 */
export class ProjectileSystem {
  private readonly scene: THREE.Scene;
  private readonly pools = new Map<PoolKey, ObjectPool<PooledProjectile>>();
  readonly activeList: PooledProjectile[] = [];

  private readonly lobBaseR = BRAWLERS.zhora.superStats.blastRadius ?? 4.4;
  private readonly geoLobRing: THREE.RingGeometry;
  private readonly geoLobFill: THREE.CircleGeometry;
  private readonly geoLobShadow: THREE.CircleGeometry;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.geoLobRing = new THREE.RingGeometry(this.lobBaseR - 0.52, this.lobBaseR, 32);
    this.geoLobRing.rotateX(-Math.PI / 2);
    this.geoLobFill = new THREE.CircleGeometry(this.lobBaseR - 0.52, 28);
    this.geoLobFill.rotateX(-Math.PI / 2);
    this.geoLobShadow = new THREE.CircleGeometry(1.15, 16);
    this.geoLobShadow.rotateX(-Math.PI / 2);
  }

  private getPool(poolKey: PoolKey): ObjectPool<PooledProjectile> {
    let pool = this.pools.get(poolKey);
    if (!pool) {
      pool = new ObjectPool<PooledProjectile>({
        maxSize: 40,
        create: () => this.createProjectileVisual(poolKey),
        reset: (p) => {
          p.active = true;
          p.mesh.visible = true;
        },
        onRelease: (p) => {
          p.active = false;
          p.owner = null;
          p.mesh.visible = false;
          p.mesh.position.set(0, -100, 0);
          if (p.tireShadow) p.tireShadow.visible = false;
          if (p.landMarker) p.landMarker.visible = false;
        },
        dispose: (p) => {
          this.scene.remove(p.mesh);
          disposeObject3D(p.mesh);
          if (p.tireShadow) {
            this.scene.remove(p.tireShadow);
            disposeObject3D(p.tireShadow);
          }
          if (p.landMarker) {
            this.scene.remove(p.landMarker);
            disposeObject3D(p.landMarker);
          }
        }
      });
      this.pools.set(poolKey, pool);
    }
    return pool;
  }

  private createProjectileVisual(poolKey: PoolKey): PooledProjectile {
    const br = getBaseRadius(poolKey);
    const glowTex = TextureFactory.createGlowTexture();
    let bodyMat: THREE.ShaderMaterial | null = null;
    let streakMat: THREE.MeshBasicMaterial | null = null;
    let glowMat: THREE.SpriteMaterial | null = null;
    let steamMat: THREE.MeshBasicMaterial | null = null;

    let tireShadow: THREE.Mesh | null = null;
    let landMarker: THREE.Group | null = null;
    let landPulse: THREE.Mesh | null = null;
    let landRingMat: THREE.MeshBasicMaterial | null = null;
    let landPulseMat: THREE.MeshBasicMaterial | null = null;

    const addGlow = (parent: THREE.Object3D, col: number, size: number) => {
      const mat = new THREE.SpriteMaterial({
        map: glowTex,
        color: col,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const sp = new THREE.Sprite(mat);
      sp.scale.set(size, size, 1);
      parent.add(sp);
      return mat;
    };

    let meshObj: THREE.Object3D;

    if (poolKey === 'rocket') {
      const grp = new THREE.Group();
      bodyMat = createToonMaterial({
        color: 0xef4444,
        emissiveColor: 0xf97316,
        emissiveIntensity: 1.25
      });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(br * 0.65, br * 0.9, br * 2.2, 10), bodyMat);
      body.rotation.x = Math.PI * 0.5;
      grp.add(body);

      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(br * 0.72, br * 1.1, 10),
        createToonMaterial({ color: 0xfacc15, emissiveColor: 0xfacc15, emissiveIntensity: 1.5 })
      );
      tip.rotation.x = Math.PI * 0.5;
      tip.position.z = br * 1.4;
      grp.add(tip);

      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(br * 0.52, br * 1.9, 8),
        new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      flame.rotation.x = -Math.PI * 0.5;
      flame.position.z = -br * 1.85;
      grp.add(flame);

      glowMat = addGlow(grp, 0xf97316, br * 5.0);
      meshObj = grp;
    } else if (poolKey === 'coin') {
      const grp = new THREE.Group();
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(br * 1.25, br * 1.25, 0.16, 14),
        createToonMaterial({ color: 0xfde047, emissiveColor: 0xfacc15, emissiveIntensity: 1.65 })
      );
      coin.rotation.x = Math.PI * 0.35;
      grp.add(coin);
      glowMat = addGlow(grp, 0xfacc15, br * 4.0);
      meshObj = grp;
    } else if (poolKey === 'razor') {
      const grp = new THREE.Group();
      const m1 = createToonMaterial({ color: 0xec4899, emissiveColor: 0xec4899, emissiveIntensity: 1.65 });
      const m2 = createToonMaterial({ color: 0xfbcfe8, emissiveColor: 0xf472b6, emissiveIntensity: 1.8 });
      grp.add(
        new THREE.Mesh(new THREE.BoxGeometry(br * 2.9, 0.12, br * 0.9), m1),
        new THREE.Mesh(new THREE.BoxGeometry(br * 0.9, 0.12, br * 2.9), m2)
      );
      glowMat = addGlow(grp, 0xec4899, br * 4.6);
      meshObj = grp;
    } else if (poolKey === 'tire') {
      const grp = new THREE.Group();
      const tire = new THREE.Mesh(
        new THREE.TorusGeometry(br * 0.85, br * 0.38, 10, 18),
        createToonMaterial({ color: 0x1e293b, rimColor: 0x84cc16, rimStrength: 0.5 })
      );
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(br * 0.48, br * 0.48, 0.35, 12),
        createToonMaterial({ color: 0x84cc16, emissiveColor: 0x84cc16, emissiveIntensity: 1.55 })
      );
      hub.rotation.x = Math.PI * 0.5;
      grp.add(tire, hub);
      glowMat = addGlow(grp, 0x84cc16, br * 4.0);
      meshObj = grp;

      tireShadow = new THREE.Mesh(
        this.geoLobShadow,
        new THREE.MeshBasicMaterial({
          color: 0x050912,
          transparent: true,
          opacity: 0.42,
          depthWrite: false
        })
      );
      tireShadow.userData.sharedGeo = true;
      tireShadow.visible = false;
      this.scene.add(tireShadow);

      landMarker = new THREE.Group();
      landRingMat = new THREE.MeshBasicMaterial({
        color: 0x84cc16,
        transparent: true,
        opacity: 0.84,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const ring = new THREE.Mesh(this.geoLobRing, landRingMat);
      ring.userData.sharedGeo = true;

      landPulseMat = new THREE.MeshBasicMaterial({
        color: 0x84cc16,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      landPulse = new THREE.Mesh(this.geoLobFill, landPulseMat);
      landPulse.userData.sharedGeo = true;
      landPulse.scale.set(0.1, 1, 0.1);
      landMarker.add(ring, landPulse);
      landMarker.visible = false;
      this.scene.add(landMarker);
    } else if (poolKey === 'syringe') {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(br * 0.55, br * 0.55, br * 3.0, 10),
        createToonMaterial({ color: 0x10b981, emissiveColor: 0x34d399, emissiveIntensity: 1.7 })
      );
      body.rotation.x = Math.PI * 0.5;
      grp.add(body);
      glowMat = addGlow(grp, 0x34d399, br * 4.4);
      meshObj = grp;
    } else if (poolKey === 'electric') {
      const grp = new THREE.Group();
      const bolt = new THREE.Mesh(
        new THREE.OctahedronGeometry(br * 1.15, 0),
        createToonMaterial({ color: 0xa5b4fc, emissiveColor: 0x818cf8, emissiveIntensity: 2.0 })
      );
      grp.add(bolt);
      glowMat = addGlow(grp, 0x818cf8, br * 4.8);
      meshObj = grp;
    } else if (poolKey === 'steam') {
      steamMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.74,
        depthWrite: false
      });
      meshObj = new THREE.Mesh(new THREE.SphereGeometry(br * 1.15, 8, 8), steamMat);
    } else {
      const grp = new THREE.Group();
      bodyMat = createToonMaterial({
        color: 0x38bdf8,
        emissiveColor: 0x38bdf8,
        emissiveIntensity: 1.65
      });
      grp.add(new THREE.Mesh(new THREE.SphereGeometry(br, 10, 10), bodyMat));

      streakMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const streak = new THREE.Mesh(new THREE.CylinderGeometry(br * 0.24, br * 0.65, br * 2.8, 6), streakMat);
      streak.rotation.x = Math.PI * 0.5;
      streak.position.z = -br * 1.4;
      grp.add(streak);

      glowMat = addGlow(grp, 0x38bdf8, br * 4.2);
      meshObj = grp;
    }

    meshObj.visible = false;
    this.scene.add(meshObj);

    return {
      poolKey,
      baseRadius: br,
      mesh: meshObj,
      bodyMat,
      streakMat,
      glowMat,
      steamMat,
      tireShadow,
      landMarker,
      landPulse,
      landRingMat,
      landPulseMat,
      isEnemyTire: false,
      landX: 0,
      landZ: 0,
      active: false,
      owner: null,
      damage: 0,
      speed: 0,
      range: 0,
      radius: br,
      radiusScale: 1,
      color: 0x38bdf8,
      dirX: 0,
      dirZ: 1,
      distanceTraveled: 0,
      trailTimer: 0,
      isRocket: false,
      isLob: false,
      isSteam: false,
      isChain: false,
      isPoison: false,
      isCrit: false,
      hasBounced: false,
      bouncesLeft: 0,
      visualKind: poolKey
    };
  }

  spawn(params: ProjectileSpawnParams, playerRef: Fighter | null, mode: GameModeId): PooledProjectile {
    const resolvedKind: ProjectileVisualKind = params.isRocket ? 'rocket' : (params.visualKind ?? 'default');
    const poolKey: PoolKey = resolvedKind === 'pellet' ? 'default' : resolvedKind;
    const p = this.getPool(poolKey).acquire();

    p.owner = params.owner;
    p.damage = params.damage;
    p.speed = params.speed;
    p.range = params.range;
    p.radius = params.radius;
    p.radiusScale = params.radius / p.baseRadius;
    p.color = params.color;
    p.dirX = Math.sin(params.angle);
    p.dirZ = Math.cos(params.angle);
    p.distanceTraveled = 0;
    p.trailTimer = 0;

    p.isRocket = !!params.isRocket;
    p.isLob = !!params.isLob;
    p.isSteam = !!params.isSteam;
    p.isChain = !!params.isChain;
    p.isPoison = !!params.isPoison;
    p.isCrit = !!params.isCrit;
    p.hasBounced = false;
    p.bouncesLeft = params.bouncesLeft ?? 0;
    p.visualKind = resolvedKind;

    p.mesh.position.set(params.x, params.y, params.z);
    p.mesh.rotation.set(0, 0, 0);
    if (poolKey === 'rocket' || poolKey === 'syringe' || poolKey === 'default') {
      p.mesh.rotation.y = params.angle;
    }
    p.mesh.scale.setScalar(p.radiusScale);

    if (p.bodyMat) {
      (p.bodyMat.uniforms.uBaseColor.value as THREE.Color).setHex(params.color);
      (p.bodyMat.uniforms.uEmissiveColor.value as THREE.Color).setHex(params.color);
    }
    if (p.streakMat) {
      p.streakMat.color.setHex(params.color);
      p.streakMat.opacity = 0.52;
    }
    if (p.glowMat && poolKey === 'default') {
      p.glowMat.color.setHex(params.color);
    }
    if (p.steamMat) {
      p.steamMat.opacity = 0.74;
    }

    if (poolKey === 'tire' && p.tireShadow && p.landMarker && p.landPulse && p.landRingMat && p.landPulseMat) {
      p.tireShadow.position.set(params.x, 0.04, params.z);
      p.tireShadow.scale.set(1, 1, 1);
      p.tireShadow.visible = true;

      const lim = ARENA_HALF_SIZE - 4;
      p.landX = Math.max(-lim, Math.min(lim, params.x + p.dirX * params.range));
      p.landZ = Math.max(-lim, Math.min(lim, params.z + p.dirZ * params.range));

      const isEnemyTire =
        playerRef !== null &&
        params.owner !== playerRef &&
        !(mode === 'gemgrab' && params.owner.team === playerRef.team);
      p.isEnemyTire = isEnemyTire;

      const zhoraSS = BRAWLERS.zhora.superStats;
      const blastR =
        params.owner.config.id === 'zhora' && params.owner.hasStarPower
          ? (zhoraSS.blastRadiusWithSP ?? 5.3)
          : (zhoraSS.blastRadius ?? 4.4);
      const markerScale = blastR / this.lobBaseR;
      const markerColor = isEnemyTire ? 0xef4444 : 0x84cc16;

      p.landRingMat.color.setHex(markerColor);
      p.landRingMat.opacity = isEnemyTire ? 0.25 : 0.84;
      p.landPulseMat.color.setHex(markerColor);
      p.landPulseMat.opacity = isEnemyTire ? 0.1 : 0.24;
      p.landPulse.scale.set(0.1, 1, 0.1);
      p.landMarker.scale.set(markerScale, 1, markerScale);
      p.landMarker.position.set(p.landX, 0.12, p.landZ);
      p.landMarker.visible = !isEnemyTire;
    }

    this.activeList.push(p);
    return p;
  }

  releaseAt(index: number): void {
    const p = this.activeList[index];
    if (!p) return;
    this.activeList.splice(index, 1);
    const pool = this.pools.get(p.poolKey);
    pool?.release(p);
  }

  stepVisuals(p: PooledProjectile, dt: number): void {
    const step = p.speed * dt;
    p.mesh.position.x += p.dirX * step;
    p.mesh.position.z += p.dirZ * step;
    p.distanceTraveled += step;

    if (p.visualKind === 'razor' || p.visualKind === 'coin' || p.visualKind === 'electric') {
      p.mesh.rotation.y += dt * 18;
    } else if (p.visualKind === 'tire') {
      p.mesh.rotation.x += dt * 12;
      p.mesh.rotation.y += dt * 8;
      if (p.tireShadow) {
        p.tireShadow.position.x = p.mesh.position.x;
        p.tireShadow.position.z = p.mesh.position.z;
      }
    } else if (p.visualKind === 'steam') {
      const prog = Math.min(1, p.distanceTraveled / Math.max(0.1, p.range));
      const s = p.radiusScale * (1 + prog * 0.9);
      p.mesh.scale.setScalar(s);
      if (p.steamMat) p.steamMat.opacity = Math.max(0.18, 0.78 * (1 - prog));
    }

    if (p.isLob) {
      const prog = Math.min(1, p.distanceTraveled / Math.max(0.1, p.range));
      p.mesh.position.y = 1.0 + Math.sin(prog * Math.PI) * 5.6 - prog * 0.65;
      if (p.tireShadow) {
        const s = Math.max(0.45, 1 - Math.sin(prog * Math.PI) * 0.45);
        p.tireShadow.scale.set(s, 1, s);
      }
      if (p.landMarker && p.landPulse && p.landRingMat && p.landPulseMat) {
        if (p.isEnemyTire) {
          if (prog >= 0.35) {
            p.landMarker.visible = true;
            const late = Math.min(1, (prog - 0.35) / 0.65);
            const blink = 0.72 + 0.28 * Math.sin(prog * 28);
            p.landRingMat.opacity = (0.35 + late * 0.58) * blink;
            p.landPulseMat.opacity = 0.12 + late * 0.26;
          } else {
            p.landMarker.visible = false;
          }
        } else {
          p.landMarker.visible = true;
          p.landRingMat.opacity = 0.68 + prog * 0.26;
          p.landPulseMat.opacity = 0.16 + prog * 0.18;
        }
        const s = Math.max(0.12, prog);
        p.landPulse.scale.set(s, 1, s);
      }
    }

    if (Math.abs(p.mesh.position.x) > ARENA_HALF_SIZE || Math.abs(p.mesh.position.z) > ARENA_HALF_SIZE) {
      p.distanceTraveled = p.range + 10;
    }
  }

  clear(): void {
    for (let i = this.activeList.length - 1; i >= 0; i--) {
      this.releaseAt(i);
    }
  }

  dispose(): void {
    this.clear();
    for (const pool of this.pools.values()) {
      pool.dispose();
    }
    this.pools.clear();
    this.geoLobRing.dispose();
    this.geoLobFill.dispose();
    this.geoLobShadow.dispose();
  }
}
