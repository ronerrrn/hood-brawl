import * as THREE from 'three';
import { ARENA_HALF_SIZE, BRAWLERS } from '../data';
import { castWallRay, type ArenaWallCollider } from '../arenas/ArenaBuilder';
import { disposeObject3D } from '../rendering/ToonMaterials';
import type { Fighter } from './Fighter';

/**
 * Stylized ground-projected aiming indicators tailored to all 10 brawlers:
 * - Straight aiming beam + arrowhead (Kolyan, Don, Lyuska, Fedya, Arkasha)
 * - Cone + glowing outer arc rim (Mishanya shotgun, Vasya steam, Senya triple, Zurab 126deg cleave)
 * - Parabolic lob circle + 6 arc dots (Zhora tire throw)
 * - First wall-ricochet preview beam + bounce ring + tip (Lyuska)
 * - Rocket blast radius ring preview (Don)
 * - Golden pulsing highlight whenever Super is charged!
 */
export class AimIndicator {
  private readonly scene: THREE.Scene;
  private readonly group = new THREE.Group();

  private readonly lineMesh: THREE.Mesh;
  private readonly lineMat: THREE.MeshBasicMaterial;
  private readonly tipMesh: THREE.Mesh;
  private readonly tipMat: THREE.MeshBasicMaterial;

  private readonly coneMesh: THREE.Mesh;
  private readonly coneMat: THREE.MeshBasicMaterial;
  private readonly coneRim: THREE.Mesh;
  private readonly coneRimMat: THREE.MeshBasicMaterial;
  private lastConeKey = '';

  private readonly bounceLine: THREE.Mesh;
  private readonly bounceLineMat: THREE.MeshBasicMaterial;
  private readonly bouncePoint: THREE.Mesh;
  private readonly bounceTip: THREE.Mesh;
  private readonly bounceTipMat: THREE.MeshBasicMaterial;

  private readonly blastRing: THREE.Mesh;

  private readonly lobBaseR = BRAWLERS.zhora.superStats.blastRadius ?? 4.4;
  private readonly lobGroup = new THREE.Group();
  private readonly lobRingMat: THREE.MeshBasicMaterial;
  private readonly lobFillMat: THREE.MeshBasicMaterial;
  private readonly lobDots: THREE.Mesh[] = [];
  private readonly lobDotMat: THREE.MeshBasicMaterial;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    // Straight beam + arrow tip
    this.lineMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.lineMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1), this.lineMat);
    this.lineMesh.rotation.x = -Math.PI / 2;
    this.group.add(this.lineMesh);

    this.tipMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.9,
      depthWrite: false
    });
    this.tipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.5, 3), this.tipMat);
    this.tipMesh.rotation.x = Math.PI / 2;
    this.group.add(this.tipMesh);

    // Spread cone + glowing arc rim
    this.coneMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.coneMesh = new THREE.Mesh(new THREE.CircleGeometry(1, 24, -Math.PI / 2 - 0.35, 0.7), this.coneMat);
    this.coneMesh.rotation.x = -Math.PI / 2;
    this.coneMesh.position.y = 0.09;
    this.group.add(this.coneMesh);

    this.coneRimMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.coneRim = new THREE.Mesh(
      new THREE.RingGeometry(0.94, 1.0, 28, 1, -Math.PI / 2 - 0.35, 0.7),
      this.coneRimMat
    );
    this.coneRim.rotation.x = -Math.PI / 2;
    this.coneRim.position.y = 0.11;
    this.group.add(this.coneRim);

    this.group.visible = false;
    this.scene.add(this.group);

    // Lyuska ricochet reflection line + point + tip
    const bounceGeo = new THREE.PlaneGeometry(0.58, 1);
    bounceGeo.rotateX(-Math.PI / 2);
    this.bounceLineMat = new THREE.MeshBasicMaterial({
      color: 0xec4899,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.bounceLine = new THREE.Mesh(bounceGeo, this.bounceLineMat);
    this.bounceLine.visible = false;
    this.scene.add(this.bounceLine);

    this.bouncePoint = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.9, 16),
      new THREE.MeshBasicMaterial({
        color: 0xfbcfe8,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.bouncePoint.rotation.x = -Math.PI / 2;
    this.bouncePoint.visible = false;
    this.scene.add(this.bouncePoint);

    const bTipGeo = new THREE.ConeGeometry(0.7, 1.25, 3);
    bTipGeo.rotateX(Math.PI / 2);
    this.bounceTipMat = new THREE.MeshBasicMaterial({
      color: 0xfbcfe8,
      transparent: true,
      opacity: 0.9,
      depthWrite: false
    });
    this.bounceTip = new THREE.Mesh(bTipGeo, this.bounceTipMat);
    this.bounceTip.visible = false;
    this.scene.add(this.bounceTip);

    // Don rocket blast radius preview
    this.blastRing = new THREE.Mesh(
      new THREE.RingGeometry(4.15, 4.65, 28),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    this.blastRing.rotation.x = -Math.PI / 2;
    this.blastRing.position.y = 0.11;
    this.blastRing.visible = false;
    this.scene.add(this.blastRing);

    // Zhora lob target ring + fill + center dot + 6 parabolic trajectory dots
    this.lobRingMat = new THREE.MeshBasicMaterial({
      color: 0x84cc16,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const lobRing = new THREE.Mesh(new THREE.RingGeometry(this.lobBaseR - 0.52, this.lobBaseR, 32), this.lobRingMat);
    lobRing.rotation.x = -Math.PI / 2;
    lobRing.position.y = 0.12;
    this.lobGroup.add(lobRing);

    this.lobFillMat = new THREE.MeshBasicMaterial({
      color: 0x84cc16,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const lobFill = new THREE.Mesh(new THREE.CircleGeometry(this.lobBaseR - 0.52, 28), this.lobFillMat);
    lobFill.rotation.x = -Math.PI / 2;
    lobFill.position.y = 0.1;
    this.lobGroup.add(lobFill);

    const centerDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 14),
      new THREE.MeshBasicMaterial({
        color: 0xd9f99d,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    centerDot.rotation.x = -Math.PI / 2;
    centerDot.position.y = 0.14;
    this.lobGroup.add(centerDot);

    this.lobGroup.visible = false;
    this.scene.add(this.lobGroup);

    const dotGeo = new THREE.SphereGeometry(0.28, 8, 8);
    this.lobDotMat = new THREE.MeshBasicMaterial({
      color: 0xa3e635,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    });
    for (let i = 0; i < 6; i++) {
      const dot = new THREE.Mesh(dotGeo, this.lobDotMat);
      dot.visible = false;
      dot.userData.sharedGeo = i > 0;
      dot.userData.sharedMat = i > 0;
      this.scene.add(dot);
      this.lobDots.push(dot);
    }
  }

  hideAll(): void {
    this.group.visible = false;
    this.bounceLine.visible = false;
    this.bouncePoint.visible = false;
    this.bounceTip.visible = false;
    this.blastRing.visible = false;
    this.lobGroup.visible = false;
    for (let i = 0; i < this.lobDots.length; i++) {
      this.lobDots[i].visible = false;
    }
  }

  update(
    player: Fighter | null,
    showAim: boolean,
    lobDist: number,
    walls: readonly ArenaWallCollider[],
    elapsed: number
  ): void {
    if (!player || player.isDead || player.jumpFly || !showAim) {
      this.hideAll();
      return;
    }

    const angle = player.aimAngle;
    const dirX = Math.sin(angle);
    const dirZ = Math.cos(angle);
    const px = player.mesh.position.x;
    const pz = player.mesh.position.z;
    const fullRange = player.bulletRange || 20;
    const atkType = player.config.attackType;
    const isSuper = player.isSuperReady;
    const color = isSuper ? 0xfacc15 : player.config.color;
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 10);

    this.hideAll();
    this.group.position.set(px, 0, pz);
    this.group.rotation.y = angle;
    this.group.visible = true;
    this.lineMesh.visible = false;
    this.tipMesh.visible = false;
    this.coneMesh.visible = false;
    this.coneRim.visible = false;

    if (atkType === 'lob') {
      const lim = ARENA_HALF_SIZE - 4;
      const tx = Math.max(-lim, Math.min(lim, px + dirX * lobDist));
      const tz = Math.max(-lim, Math.min(lim, pz + dirZ * lobDist));
      const zhoraSS = BRAWLERS.zhora.superStats;
      const blastR = player.hasStarPower ? (zhoraSS.blastRadiusWithSP ?? 5.3) : (zhoraSS.blastRadius ?? 4.4);
      const rScale = blastR / this.lobBaseR;

      this.lobGroup.position.set(tx, 0, tz);
      this.lobGroup.scale.set(rScale, 1, rScale);
      const lobCol = isSuper ? 0xfacc15 : 0x84cc16;
      this.lobRingMat.color.setHex(lobCol);
      this.lobRingMat.opacity = 0.7 + pulse * 0.24;
      this.lobFillMat.color.setHex(lobCol);
      this.lobFillMat.opacity = 0.16 + pulse * 0.1;
      this.lobDotMat.color.setHex(isSuper ? 0xfef08a : 0xa3e635);
      this.lobGroup.visible = true;

      const dotCount = this.lobDots.length;
      for (let i = 0; i < dotCount; i++) {
        const t = (i + 1) / (dotCount + 1);
        const dot = this.lobDots[i];
        dot.position.set(
          px + (tx - px) * t,
          1.0 + Math.sin(t * Math.PI) * 5.6 - t * 0.65,
          pz + (tz - pz) * t
        );
        dot.scale.setScalar(0.72 + Math.sin(t * Math.PI) * 0.45);
        dot.visible = true;
      }
    } else if (atkType === 'cleave' || atkType === 'shotgun' || atkType === 'steam' || atkType === 'triple') {
      const spreadAngle =
        atkType === 'cleave' ? 2.2 : atkType === 'shotgun' ? 0.62 : atkType === 'steam' ? 0.5 : 0.56;
      this.coneMesh.visible = true;
      this.coneRim.visible = true;
      const coneKey = `${atkType}_${fullRange}_${spreadAngle}`;
      if (this.lastConeKey !== coneKey) {
        this.lastConeKey = coneKey;
        this.coneMesh.geometry.dispose();
        this.coneMesh.geometry = new THREE.CircleGeometry(
          fullRange,
          28,
          -Math.PI / 2 - spreadAngle / 2,
          spreadAngle
        );
        this.coneRim.geometry.dispose();
        this.coneRim.geometry = new THREE.RingGeometry(
          Math.max(0.5, fullRange - 0.42),
          fullRange,
          30,
          1,
          -Math.PI / 2 - spreadAngle / 2,
          spreadAngle
        );
      }
      this.coneMat.color.setHex(color);
      this.coneMat.opacity = (atkType === 'cleave' ? 0.25 : 0.2) + (isSuper ? 0.09 : 0) + pulse * 0.04;
      this.coneRimMat.color.setHex(isSuper ? 0xfef08a : color);
      this.coneRimMat.opacity = 0.65 + pulse * 0.24;
    } else {
      const ray = castWallRay(px, pz, dirX, dirZ, fullRange, walls, ARENA_HALF_SIZE);
      const drawLen = Math.max(1.5, ray.dist);
      this.lineMesh.visible = true;
      this.tipMesh.visible = true;
      this.lineMat.color.setHex(color);
      this.lineMat.opacity = isSuper ? 0.56 + pulse * 0.14 : 0.44;
      this.lineMesh.scale.set(1, drawLen, 1);
      this.lineMesh.position.set(0, 0.08, drawLen * 0.5 + 1.0);
      this.tipMat.color.setHex(isSuper ? 0xfef08a : 0xffffff);
      this.tipMesh.position.set(0, 0.12, drawLen + 1.3);

      if (atkType === 'rocket') {
        this.blastRing.visible = true;
        const rScale = player.hasStarPower ? 1.2 : 1.0;
        this.blastRing.scale.set(rScale, rScale, 1);
        this.blastRing.position.set(px + dirX * drawLen, 0.11, pz + dirZ * drawLen);
      } else if (atkType === 'ricochet' && ray.hit && (ray.nx !== 0 || ray.nz !== 0)) {
        const refX = ray.nx !== 0 ? -dirX : dirX;
        const refZ = ray.nz !== 0 ? -dirZ : dirZ;
        const refAngle = Math.atan2(refX, refZ);
        const remDist = Math.min(20, fullRange - ray.dist + 12);
        const r2 = castWallRay(ray.x, ray.z, refX, refZ, remDist, walls, ARENA_HALF_SIZE);
        const len2 = Math.max(1.2, r2.dist);

        this.bouncePoint.visible = true;
        this.bouncePoint.position.set(ray.x, 0.11, ray.z);
        this.bouncePoint.scale.setScalar(0.85 + pulse * 0.25);

        this.bounceLine.visible = true;
        this.bounceLine.scale.set(1, 1, len2);
        this.bounceLine.position.set(ray.x + refX * len2 * 0.5, 0.095, ray.z + refZ * len2 * 0.5);
        this.bounceLine.rotation.set(0, refAngle, 0);
        this.bounceLineMat.color.setHex(isSuper ? 0xfacc15 : 0xf472b6);
        this.bounceLineMat.opacity = 0.6 + pulse * 0.2;

        this.bounceTip.visible = true;
        this.bounceTip.position.set(ray.x + refX * (len2 + 0.3), 0.13, ray.z + refZ * (len2 + 0.3));
        this.bounceTip.rotation.set(0, refAngle, 0);
        this.bounceTipMat.color.setHex(isSuper ? 0xfef08a : 0xfbcfe8);
      }
    }
  }

  dispose(): void {
    this.scene.remove(this.group);
    disposeObject3D(this.group);
    this.scene.remove(this.bounceLine);
    disposeObject3D(this.bounceLine);
    this.scene.remove(this.bouncePoint);
    disposeObject3D(this.bouncePoint);
    this.scene.remove(this.bounceTip);
    disposeObject3D(this.bounceTip);
    this.scene.remove(this.blastRing);
    disposeObject3D(this.blastRing);
    this.scene.remove(this.lobGroup);
    disposeObject3D(this.lobGroup);
    for (const d of this.lobDots) {
      this.scene.remove(d);
      disposeObject3D(d);
    }
  }
}
