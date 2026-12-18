import * as THREE from 'three';
import {
  ARENA_HALF_SIZE,
  ARENA_LAYOUTS,
  type ArenaWallDef,
  type GameModeId
} from '../data';
import { TextureFactory } from '../rendering/TextureFactory';
import { attachOutline, createToonMaterial } from '../rendering/ToonMaterials';

export interface BuiltArena {
  root: THREE.Group;
  walls: readonly ArenaWallDef[];
  arenaHalf: number;
  bgColor: number;
  animatedPads: THREE.Mesh[];
}

/**
 * Builds stylized 3D arena geometry from ARENA_LAYOUTS using ToonMaterials,
 * inverted-hull outlines, and emissive HDR pads for Selective Bloom.
 */
export function buildArena(mode: GameModeId): BuiltArena {
  const layout = ARENA_LAYOUTS[mode];
  const root = new THREE.Group();
  root.name = `arena_${mode}`;
  const animatedPads: THREE.Mesh[] = [];

  // 1. Textured ground floor
  const groundTex = TextureFactory.createGroundTexture(layout.theme);
  const groundMat = createToonMaterial({
    color: 0xffffff,
    map: groundTex,
    specularStrength: 0.14,
    rimStrength: 0.08,
    rampLow: 0.25,
    rampHigh: 0.62
  });
  const groundGeo = new THREE.PlaneGeometry(ARENA_HALF_SIZE * 2.4, ARENA_HALF_SIZE * 2.4);
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  root.add(ground);

  // 2. Perimeter border curb
  const curbMat = createToonMaterial({
    color: 0x334155,
    emissiveColor: 0x38bdf8,
    emissiveIntensity: 0.4
  });
  const borderHalf = ARENA_HALF_SIZE + 1.4;
  const curbDefs: Array<[number, number, number, number]> = [
    [0, -borderHalf, borderHalf * 2 + 2.8, 2.2],
    [0, borderHalf, borderHalf * 2 + 2.8, 2.2],
    [-borderHalf, 0, 2.2, borderHalf * 2],
    [borderHalf, 0, 2.2, borderHalf * 2]
  ];
  for (const [cx, cz, cw, cd] of curbDefs) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(cw, 2.8, cd), curbMat);
    curb.position.set(cx, 1.4, cz);
    curb.castShadow = true;
    curb.receiveShadow = true;
    root.add(curb);
  }

  // 3. Brick walls & garages
  for (const w of layout.walls) {
    const rx = Math.max(1, Math.round(w.w / 6));
    const ry = Math.max(1, Math.round(w.h / 4));
    const wallTex = w.isGarage
      ? TextureFactory.createGarageDoorTexture()
      : TextureFactory.createBrickTexture(w.variant, rx, ry);

    const wallMat = createToonMaterial({
      color: 0xffffff,
      map: wallTex,
      specularStrength: w.isGarage ? 0.45 : 0.16,
      rimStrength: 0.25
    });
    const wallMesh = new THREE.Mesh(new THREE.BoxGeometry(w.w, w.h, w.d), wallMat);
    wallMesh.position.set(w.x, w.h * 0.5, w.z);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    attachOutline(wallMesh, { thickness: 0.06, color: 0x10182b });
    root.add(wallMesh);
  }

  // 4. Stylized 3D bushes
  const bushMat = createToonMaterial({
    color: 0x22c55e,
    specularStrength: 0.12,
    rimColor: 0x86efac,
    rimStrength: 0.35
  });
  for (const b of layout.bushes) {
    const bushGroup = new THREE.Group();
    bushGroup.position.set(b.x, 0, b.z);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + 0.4;
      const dist = i === 0 ? 0 : b.r * 0.38;
      const blobR = i === 0 ? b.r * 0.58 : b.r * 0.44;
      const blob = new THREE.Mesh(new THREE.DodecahedronGeometry(blobR, 1), bushMat);
      blob.position.set(Math.cos(ang) * dist, blobR * 0.55, Math.sin(ang) * dist);
      blob.scale.y = 0.72;
      blob.castShadow = true;
      blob.receiveShadow = true;
      attachOutline(blob, { thickness: 0.05, color: 0x0b2919 });
      bushGroup.add(blob);
    }
    root.add(bushGroup);
  }

  // 5. Loot crates
  const crateMat = createToonMaterial({
    color: 0xffffff,
    map: TextureFactory.createCrateTexture(),
    specularStrength: 0.22,
    rimColor: 0xfde047,
    rimStrength: 0.35
  });
  const crateTrimMat = createToonMaterial({
    color: 0xfacc15,
    emissiveColor: 0xf59e0b,
    emissiveIntensity: 1.25
  });
  for (const box of layout.boxes) {
    const boxGrp = new THREE.Group();
    boxGrp.position.set(box.x, 0, box.z);

    const cube = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 2.4), crateMat);
    cube.position.y = 1.2;
    cube.castShadow = true;
    cube.receiveShadow = true;
    attachOutline(cube, { thickness: 0.05 });

    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.26, 2.54), crateTrimMat);
    cap.position.y = 2.34;
    boxGrp.add(cube, cap);
    root.add(boxGrp);
  }

  // 6. Jump pads (HDR cyan emissive ring)
  for (const jp of layout.jumpPads) {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.4, 0.28, 24),
      createToonMaterial({
        color: 0x38bdf8,
        emissiveColor: 0x38bdf8,
        emissiveIntensity: 1.9
      })
    );
    pad.position.set(jp.x, 0.14, jp.z);
    attachOutline(pad, { thickness: 0.04 });
    root.add(pad);
    animatedPads.push(pad);
  }

  // 7. Boost / heal pads
  for (const bp of layout.boostPads) {
    const color = bp.kind === 'heal' ? 0x22c55e : 0xfacc15;
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.5, 0.22, 24),
      createToonMaterial({
        color,
        emissiveColor: color,
        emissiveIntensity: 1.85
      })
    );
    pad.position.set(bp.x, 0.11, bp.z);
    root.add(pad);
    animatedPads.push(pad);
  }

  return {
    root,
    walls: layout.walls,
    arenaHalf: ARENA_HALF_SIZE,
    bgColor: layout.bgColor,
    animatedPads
  };
}

/**
 * Resolves 2D XZ circle-vs-AABB wall and arena boundary collisions.
 */
export function resolveCircleWallCollisions(
  pos: THREE.Vector3,
  radius: number,
  walls: readonly ArenaWallDef[],
  arenaHalf: number
): void {
  const limit = arenaHalf - radius;
  pos.x = Math.max(-limit, Math.min(limit, pos.x));
  pos.z = Math.max(-limit, Math.min(limit, pos.z));

  for (const w of walls) {
    const hw = w.w * 0.5 + radius;
    const hd = w.d * 0.5 + radius;
    const dx = pos.x - w.x;
    const dz = pos.z - w.z;
    if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
      const ox = hw - Math.abs(dx);
      const oz = hd - Math.abs(dz);
      if (ox < oz) {
        pos.x = w.x + (dx >= 0 ? hw : -hw);
      } else {
        pos.z = w.z + (dz >= 0 ? hd : -hd);
      }
    }
  }
}
