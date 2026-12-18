import * as THREE from 'three';
import {
  ARENA_HALF_SIZE,
  ARENA_LAYOUTS,
  type ArenaLayout,
  type ArenaTheme,
  type ArenaWallDef,
  type GameModeId
} from '../data';
import { TextureFactory } from '../rendering/TextureFactory';
import { attachOutline, createToonMaterial } from '../rendering/ToonMaterials';
import poisonStormVert from '../rendering/shaders/poisonStorm.vert.glsl?raw';
import poisonStormFrag from '../rendering/shaders/poisonStorm.frag.glsl?raw';

export interface ArenaWallCollider {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly h: number;
}

export interface ArenaBushRuntime {
  readonly x: number;
  readonly z: number;
  readonly r: number;
  readonly group: THREE.Group;
  readonly phase: number;
  readonly materials: THREE.ShaderMaterial[];
  currentOpacity: number;
}

export interface PoisonStormVisuals {
  wallMesh: THREE.Mesh;
  wallMat: THREE.ShaderMaterial;
  groundRing: THREE.Mesh;
  outerFloor: THREE.Mesh;
  outerFloorMat: THREE.MeshBasicMaterial;
  rimMesh: THREE.Mesh;
}

export interface WallRayHit {
  hit: boolean;
  dist: number;
  x: number;
  z: number;
  nx: number;
  nz: number;
}

export interface BuiltArena {
  readonly mode: GameModeId;
  readonly theme: ArenaTheme;
  readonly layout: ArenaLayout;
  readonly root: THREE.Group;
  readonly walls: readonly ArenaWallCollider[];
  readonly bushes: readonly ArenaBushRuntime[];
  readonly arenaHalf: number;
  readonly bgColor: number;
  readonly poisonStorm: PoisonStormVisuals | null;
  readonly centerRing: THREE.Mesh | null;
  readonly centerCrystals: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }>;
  readonly acFans: THREE.Mesh[];
  readonly ambientMotes: THREE.Points | null;
  readonly dynamicLights: THREE.PointLight[];
  update(dt: number, elapsed: number, playerPos: THREE.Vector3 | null, isLowQuality: boolean): void;
  updatePoisonStorm(radius: number, elapsed: number, isLowQuality: boolean): void;
}

interface InstanceTransform {
  x: number;
  y: number;
  z: number;
  rx?: number;
  ry?: number;
  rz?: number;
  sx?: number;
  sy?: number;
  sz?: number;
  color?: number;
}

const TMP_MATRIX = new THREE.Matrix4();
const TMP_POS = new THREE.Vector3();
const TMP_QUAT = new THREE.Quaternion();
const TMP_EULER = new THREE.Euler();
const TMP_SCALE = new THREE.Vector3();
const TMP_COLOR = new THREE.Color();

function createInstancedGroup(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  items: InstanceTransform[],
  castShadow = true,
  receiveShadow = true
): THREE.InstancedMesh | null {
  if (items.length === 0) return null;
  const inst = new THREE.InstancedMesh(geo, mat, items.length);
  inst.castShadow = castShadow;
  inst.receiveShadow = receiveShadow;
  let hasColor = false;

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    TMP_POS.set(it.x, it.y, it.z);
    TMP_EULER.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0);
    TMP_QUAT.setFromEuler(TMP_EULER);
    TMP_SCALE.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1);
    TMP_MATRIX.compose(TMP_POS, TMP_QUAT, TMP_SCALE);
    inst.setMatrixAt(i, TMP_MATRIX);
    if (it.color !== undefined) {
      hasColor = true;
      TMP_COLOR.setHex(it.color);
      inst.setColorAt(i, TMP_COLOR);
    }
  }
  inst.instanceMatrix.needsUpdate = true;
  if (hasColor && inst.instanceColor) {
    inst.instanceColor.needsUpdate = true;
  }
  return inst;
}

/**
 * Builds one of the 3 vivid stylized 3D arenas from exact ARENA_LAYOUTS coordinates
 * using ToonMaterials, InstancedMesh for repeating props, wind-swaying semi-transparent bushes,
 * and a custom GLSL shader for Showdown's toxic storm.
 */
export function buildArena(mode: GameModeId): BuiltArena {
  const layout = ARENA_LAYOUTS[mode];
  const theme = layout.theme;
  const root = new THREE.Group();
  root.name = `arena_${mode}`;

  const walls: ArenaWallCollider[] = [];
  const bushes: ArenaBushRuntime[] = [];
  const centerCrystals: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];
  const acFans: THREE.Mesh[] = [];
  const dynamicLights: THREE.PointLight[] = [];

  // ---------------------------------------------------------
  // 1. OUTER CITYSCAPE (INSTANCED)
  // ---------------------------------------------------------
  buildOuterCityscapeInstanced(root, theme);

  // ---------------------------------------------------------
  // 2. GROUND FLOOR + THEME MARKINGS
  // ---------------------------------------------------------
  const groundTex = TextureFactory.createGroundTexture(theme);
  const groundMat = createToonMaterial({
    color: 0xffffff,
    map: groundTex,
    uvRepeat: [12, 12],
    specularStrength: theme === 'auto' ? 0.24 : 0.14,
    rimStrength: 0.06,
    rampLow: 0.24,
    rampHigh: 0.62
  });
  const groundGeo = new THREE.PlaneGeometry(190, 190);
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  root.add(ground);

  // Theme-specific crisp floor markings
  buildThemeFloorMarkings(root, mode, theme);

  // ---------------------------------------------------------
  // 3. CENTER LANDMARK & GEM GRAB BASES
  // ---------------------------------------------------------
  const centerRing = buildCenterLandmark(root, mode, centerCrystals, dynamicLights);

  // ---------------------------------------------------------
  // 4. WALLS, TERRACOTTA BUILDINGS, GARAGES + INSTANCED DETAILS
  // ---------------------------------------------------------
  const pilasterInstances: InstanceTransform[] = [];
  const downspoutInstances: InstanceTransform[] = [];
  const bollardInstances: InstanceTransform[] = [];
  const bollardCapInstances: InstanceTransform[] = [];

  const plinthMat = createToonMaterial({
    color: theme === 'mine' ? 0x2c1f54 : theme === 'auto' ? 0x263859 : 0x4b3b36,
    specularStrength: 0.14,
    rimStrength: 0.12
  });
  const parapetMat = createToonMaterial({
    color: theme === 'mine' ? 0x5c469c : theme === 'auto' ? 0x5d769e : 0x8f7769,
    specularStrength: 0.22,
    rimStrength: 0.22
  });
  const metalTrimMat = createToonMaterial({
    color: 0x334155,
    specularStrength: 0.55,
    rimStrength: 0.25
  });
  const awningOrangeMat = createToonMaterial({
    color: 0xf97316,
    specularStrength: 0.35,
    rimColor: 0xfef08a,
    rimStrength: 0.35
  });
  const awningTealMat = createToonMaterial({
    color: 0x14b8a6,
    specularStrength: 0.35,
    rimColor: 0x5eead4,
    rimStrength: 0.35
  });
  const acUnitMat = createToonMaterial({
    color: 0xcbd5e1,
    specularStrength: 0.38,
    rimStrength: 0.2
  });
  const acFanMat = createToonMaterial({
    color: 0x1e293b,
    specularStrength: 0.6
  });
  const lampHeadMat = createToonMaterial({
    color: 0xfef08a,
    emissiveColor: 0xfacc15,
    emissiveIntensity: 1.55
  });
  const doorTex = TextureFactory.createGarageDoorTexture();
  const doorMat = createToonMaterial({
    color: 0xffffff,
    map: doorTex,
    uvRepeat: [1, 1],
    specularStrength: 0.48,
    rimStrength: 0.22
  });

  const addWallBuilding = (
    w: ArenaWallDef,
    repeatX?: number,
    repeatY = 1,
    isPerimeter = false
  ) => {
    const grp = new THREE.Group();
    const rx = repeatX ?? Math.max(1, Math.round(Math.max(w.w, w.d) / 6.5));
    const brickTex = TextureFactory.createBrickTexture(w.variant, rx, repeatY);
    const bodyMat = createToonMaterial({
      color: 0xffffff,
      map: brickTex,
      uvRepeat: [rx, repeatY],
      specularStrength: w.isGarage ? 0.32 : 0.16,
      rimStrength: 0.24
    });

    const bodyMesh = new THREE.Mesh(new THREE.BoxGeometry(w.w, w.h, w.d), bodyMat);
    bodyMesh.position.y = w.h * 0.5;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    if (!isPerimeter) {
      attachOutline(bodyMesh, { thickness: 0.055, color: 0x10182b });
    }
    grp.add(bodyMesh);

    // Stone plinth (цоколь)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w.w + 0.34, 0.54, w.d + 0.34), plinthMat);
    plinth.position.y = 0.27;
    plinth.receiveShadow = true;
    plinth.userData.sharedMat = true;
    grp.add(plinth);

    // Concrete parapet (парапет)
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(w.w + 0.56, 0.44, w.d + 0.56), parapetMat);
    parapet.position.y = w.h + 0.22;
    parapet.castShadow = true;
    parapet.receiveShadow = true;
    parapet.userData.sharedMat = true;
    grp.add(parapet);

    if (!isPerimeter) {
      // Corner pilasters via InstancedMesh
      if (Math.max(w.w, w.d) >= 6.0 && Math.min(w.w, w.d) >= 2.2) {
        const pw = Math.min(0.9, Math.min(w.w, w.d) * 0.32);
        const px = w.w * 0.5 - pw * 0.25;
        const pz = w.d * 0.5 - pw * 0.25;
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            pilasterInstances.push({
              x: w.x + sx * px,
              y: w.h * 0.5,
              z: w.z + sz * pz,
              sx: pw,
              sy: w.h + 0.14,
              sz: pw
            });
          }
        }
      }

      // Rain downspouts (водостоки) on brick buildings
      if (!w.isGarage && w.h >= 3.6) {
        downspoutInstances.push({
          x: w.x + w.w * 0.5 + 0.14,
          y: w.h * 0.5,
          z: w.z + w.d * 0.38,
          sy: w.h
        });
        if (Math.max(w.w, w.d) >= 12) {
          downspoutInstances.push({
            x: w.x - w.w * 0.5 - 0.14,
            y: w.h * 0.5,
            z: w.z - w.d * 0.32,
            sy: w.h
          });
        }
      }

      // Rooftop AC unit with fan (кондиционер на крыше)
      if (w.h >= 4.0 && w.w >= 5 && w.d >= 5) {
        const unitW = Math.min(2.6, w.w * 0.28);
        const unitD = Math.min(2.4, w.d * 0.28);
        const unit = new THREE.Mesh(new THREE.BoxGeometry(unitW, 0.85, unitD), acUnitMat);
        unit.position.set(-w.w * 0.18, w.h + 0.84, -w.d * 0.14);
        unit.castShadow = true;
        unit.userData.sharedMat = true;
        attachOutline(unit, { thickness: 0.035, color: 0x10182b });
        grp.add(unit);

        const fanR = Math.min(unitW, unitD) * 0.34;
        const fan = new THREE.Mesh(new THREE.CylinderGeometry(fanR, fanR, 0.16, 10), acFanMat);
        fan.position.set(-w.w * 0.18, w.h + 1.32, -w.d * 0.14);
        fan.userData.sharedMat = true;
        grp.add(fan);
        acFans.push(fan);

        // Secondary rooftop vent pipe on larger buildings
        if (w.w >= 9) {
          const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.9, 8), metalTrimMat);
          pipe.position.set(w.w * 0.24, w.h + 0.85, w.d * 0.18);
          pipe.userData.sharedMat = true;
          grp.add(pipe);
        }
      }

      // Garage doors, striped orange-teal canopies (козырьки), bollards, and warm lamps
      if (w.isGarage) {
        const doorW = w.w * 0.72;
        const doorH = w.h * 0.74;
        const doorFront = new THREE.Mesh(new THREE.PlaneGeometry(doorW, doorH), doorMat);
        doorFront.position.set(0, doorH * 0.5 + 0.08, w.d * 0.5 + 0.12);
        doorFront.userData.sharedMat = true;
        grp.add(doorFront);

        // Slanted awning canopy (козырёк) over garage entrance
        const canopyW = w.w * 0.84;
        const canopyD = 1.45;
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(canopyW, 0.22, canopyD), awningOrangeMat);
        canopy.position.set(0, doorH + 0.36, w.d * 0.5 + canopyD * 0.45);
        canopy.rotation.x = 0.22;
        canopy.castShadow = true;
        canopy.userData.sharedMat = true;
        attachOutline(canopy, { thickness: 0.03, color: 0x10182b });
        grp.add(canopy);

        // Turquoise stripe accent on canopy front
        const trim = new THREE.Mesh(new THREE.BoxGeometry(canopyW + 0.06, 0.14, 0.22), awningTealMat);
        trim.position.set(0, doorH + 0.22, w.d * 0.5 + canopyD * 0.9);
        trim.userData.sharedMat = true;
        grp.add(trim);

        // Warm garage sconce lamp
        const lampHead = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.38, 0.5), lampHeadMat);
        lampHead.position.set(w.w * 0.42, w.h - 0.35, w.d * 0.5 + 0.32);
        lampHead.userData.sharedMat = true;
        grp.add(lampHead);

        // Striped entrance bollards (instanced!)
        for (const sx of [-1, 1]) {
          const bx = w.x + sx * (w.w * 0.44);
          const bz = w.z + w.d * 0.5 + 0.65;
          bollardInstances.push({ x: bx, y: 0.62, z: bz });
          bollardCapInstances.push({ x: bx, y: 1.15, z: bz });
        }
      }
    }

    grp.position.set(w.x, 0, w.z);
    root.add(grp);

    // Exact collider width matching legacy/game.js (w + 0.5, d + 0.5)
    walls.push({ x: w.x, z: w.z, w: w.w + 0.5, d: w.d + 0.5, h: w.h });
  };

  for (const w of layout.walls) {
    addWallBuilding(w);
  }

  // Perimeter boundary walls at +-94 (interior +-92)
  const perimVariant = theme === 'mine' ? 'violet' : theme === 'courtyard' ? 'red' : 'slate';
  const perimWalls: ArenaWallDef[] = [
    { x: 0, z: -94, w: 194, d: 4, h: 6, variant: perimVariant, isGarage: false },
    { x: 0, z: 94, w: 194, d: 4, h: 6, variant: perimVariant, isGarage: false },
    { x: -94, z: 0, w: 4, d: 194, h: 6, variant: perimVariant, isGarage: false },
    { x: 94, z: 0, w: 4, d: 194, h: 6, variant: perimVariant, isGarage: false }
  ];
  for (const pw of perimWalls) {
    addWallBuilding(pw, 16, 1, true);
  }

  // Flush instanced architectural details
  const pilasterMesh = createInstancedGroup(
    new THREE.BoxGeometry(1, 1, 1),
    parapetMat,
    pilasterInstances,
    true,
    true
  );
  if (pilasterMesh) root.add(pilasterMesh);

  const downspoutMesh = createInstancedGroup(
    new THREE.CylinderGeometry(0.14, 0.14, 1, 8),
    metalTrimMat,
    downspoutInstances,
    false,
    false
  );
  if (downspoutMesh) root.add(downspoutMesh);

  const bollardMat = createToonMaterial({ color: 0xfacc15, specularStrength: 0.42 });
  const bollardMesh = createInstancedGroup(
    new THREE.CylinderGeometry(0.19, 0.22, 1.24, 8),
    bollardMat,
    bollardInstances,
    true,
    true
  );
  if (bollardMesh) root.add(bollardMesh);

  const bollardCapMesh = createInstancedGroup(
    new THREE.CylinderGeometry(0.21, 0.21, 0.26, 8),
    metalTrimMat,
    bollardCapInstances,
    false,
    false
  );
  if (bollardCapMesh) root.add(bollardCapMesh);

  // ---------------------------------------------------------
  // 5. STREETLAMPS + CORNER BEACONS + THEME PROPS (INSTANCED!)
  // ---------------------------------------------------------
  buildStreetLamps(root, theme, dynamicLights);
  buildCornerBeaconsInstanced(root, mode);
  if (theme === 'auto') {
    buildAutoServicePropsInstanced(root, walls);
  } else if (theme === 'mine') {
    buildMineVeinsAndPerimeterCrystals(root, walls);
  } else {
    buildCourtyardPropsInstanced(root, walls);
  }

  // ---------------------------------------------------------
  // 6. MULTI-LAYERED WIND-SWAYING BUSHES (SEMI-TRANSPARENT FOR LOCAL PLAYER)
  // ---------------------------------------------------------
  const bushBlobGeo = new THREE.DodecahedronGeometry(1, 1);
  const shadowDiscGeo = new THREE.CircleGeometry(1, 16);
  shadowDiscGeo.rotateX(-Math.PI / 2);
  const bushShadowMat = new THREE.MeshBasicMaterial({
    color: 0x091318,
    transparent: true,
    opacity: 0.36,
    depthWrite: false
  });
  const flowerInstances: InstanceTransform[] = [];

  const bushPalette =
    theme === 'mine'
      ? { dark: 0x16a34a, bright: 0x4ade80, rim: 0xc084fc, flower: 0xe879f9 }
      : theme === 'auto'
        ? { dark: 0x15803d, bright: 0x22c55e, rim: 0x7dd3fc, flower: 0xfacc15 }
        : { dark: 0x16a34a, bright: 0x4ade80, rim: 0xfde047, flower: 0xfacc15 };

  for (const b of layout.bushes) {
    const bushGroup = new THREE.Group();
    bushGroup.position.set(b.x, 0, b.z);

    // Individual materials per bush so only the bush the player stands in turns semi-transparent
    const matDark = createToonMaterial({
      color: bushPalette.dark,
      specularStrength: 0.14,
      rimColor: bushPalette.rim,
      rimStrength: 0.38,
      transparent: true,
      opacity: 0.96
    });
    const matBright = createToonMaterial({
      color: bushPalette.bright,
      specularStrength: 0.18,
      rimColor: bushPalette.rim,
      rimStrength: 0.44,
      transparent: true,
      opacity: 0.96
    });

    const shadowDisc = new THREE.Mesh(shadowDiscGeo, bushShadowMat);
    shadowDisc.scale.setScalar(b.r * 0.96);
    shadowDisc.position.y = 0.025;
    shadowDisc.userData.sharedGeo = true;
    shadowDisc.userData.sharedMat = true;
    bushGroup.add(shadowDisc);

    // 7 fluffy layered blobs (center crown + outer ring)
    const blobCount = 7;
    for (let i = 0; i < blobCount; i++) {
      const isCrown = i === 0;
      const ang = ((i - 1) / (blobCount - 1)) * Math.PI * 2 + 0.35;
      const dist = isCrown ? 0 : b.r * (i % 2 === 0 ? 0.44 : 0.34);
      const blobR = isCrown ? b.r * 0.56 : b.r * (0.36 + (i % 3) * 0.05);

      const blob = new THREE.Mesh(bushBlobGeo, i % 2 === 0 ? matBright : matDark);
      blob.scale.set(blobR * 1.15, blobR * (isCrown ? 0.85 : 0.68), blobR * 1.15);
      blob.position.set(Math.cos(ang) * dist, blobR * (isCrown ? 0.62 : 0.44), Math.sin(ang) * dist);
      blob.rotation.y = ang;
      blob.castShadow = true;
      blob.receiveShadow = true;
      blob.userData.sharedGeo = true;
      bushGroup.add(blob);
    }

    // Instanced little flowers/berries on top of bushes
    for (let f = 0; f < 3; f++) {
      const fa = f * 2.1 + b.x * 0.1;
      flowerInstances.push({
        x: b.x + Math.cos(fa) * b.r * 0.38,
        y: b.r * 0.54 + (f % 2) * 0.18,
        z: b.z + Math.sin(fa) * b.r * 0.38,
        sx: 0.22,
        sy: 0.22,
        sz: 0.22
      });
    }

    root.add(bushGroup);
    bushes.push({
      x: b.x,
      z: b.z,
      r: b.r,
      group: bushGroup,
      phase: (b.x * 0.17 + b.z * 0.23) % (Math.PI * 2),
      materials: [matDark, matBright],
      currentOpacity: 0.96
    });
  }

  const flowerMat = createToonMaterial({
    color: bushPalette.flower,
    emissiveColor: bushPalette.flower,
    emissiveIntensity: 0.8
  });
  const flowerMesh = createInstancedGroup(
    new THREE.OctahedronGeometry(1, 0),
    flowerMat,
    flowerInstances,
    false,
    false
  );
  if (flowerMesh) root.add(flowerMesh);

  // ---------------------------------------------------------
  // 7. ANIMATED GLSL POISON STORM (SHOWDOWN)
  // ---------------------------------------------------------
  const poisonStorm = mode === 'showdown' ? buildPoisonStorm(root) : null;

  // ---------------------------------------------------------
  // 8. FLOATING AMBIENT MOTES
  // ---------------------------------------------------------
  const ambientMotes = buildAmbientMotes(root, mode);

  // ---------------------------------------------------------
  // PER-FRAME ARENA ANIMATION
  // ---------------------------------------------------------
  const update = (dt: number, elapsed: number, playerPos: THREE.Vector3 | null, isLowQuality: boolean) => {
    // Wind-swaying bushes + local-player see-through fade
    for (let i = 0; i < bushes.length; i++) {
      const b = bushes[i];
      if (!isLowQuality) {
        b.group.rotation.z = Math.sin(elapsed * 1.8 + b.phase) * 0.036;
        b.group.rotation.x = Math.cos(elapsed * 1.35 + b.phase) * 0.02;
      } else {
        b.group.rotation.set(0, 0, 0);
      }

      let targetOp = 0.96;
      if (playerPos) {
        const d = Math.hypot(playerPos.x - b.x, playerPos.z - b.z);
        if (d < b.r + 1.55) {
          targetOp = 0.34;
        }
      }
      if (Math.abs(b.currentOpacity - targetOp) > 0.01) {
        b.currentOpacity += (targetOp - b.currentOpacity) * Math.min(1, dt * 10);
        for (const m of b.materials) {
          m.uniforms.uOpacity.value = b.currentOpacity;
          m.depthWrite = b.currentOpacity > 0.85;
        }
      }
    }

    // Center crystal cluster pulsing & levitating in Mine
    for (let i = 0; i < centerCrystals.length; i++) {
      const c = centerCrystals[i];
      c.mesh.position.y = c.baseY + Math.sin(elapsed * 2.8 + c.phase) * 0.16;
      c.mesh.rotation.y += dt * 0.55;
    }

    if (centerRing) {
      centerRing.rotation.z += dt * (mode === 'gemgrab' ? 1.3 : 0.45);
    }

    // Spinning rooftop AC fans
    if (!isLowQuality) {
      for (let i = 0; i < acFans.length; i++) {
        acFans[i].rotation.y += dt * 4.5;
      }
    }

    // Ambient dust/sparks motes
    if (ambientMotes) {
      ambientMotes.visible = !isLowQuality;
      if (!isLowQuality) {
        const posAttr = ambientMotes.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const vels = ambientMotes.userData.velocities as Float32Array;
        const count = ambientMotes.userData.count as number;
        for (let i = 0; i < count; i++) {
          const ix = i * 3;
          arr[ix] += vels[ix] * dt;
          arr[ix + 1] += vels[ix + 1] * dt;
          arr[ix + 2] += vels[ix + 2] * dt;
          if (arr[ix + 1] > 11) arr[ix + 1] = 0.6;
          if (arr[ix] > 82) arr[ix] = -82;
          else if (arr[ix] < -82) arr[ix] = 82;
          if (arr[ix + 2] > 82) arr[ix + 2] = -82;
          else if (arr[ix + 2] < -82) arr[ix + 2] = 82;
        }
        posAttr.needsUpdate = true;
      }
    }

    for (let i = 0; i < dynamicLights.length; i++) {
      dynamicLights[i].visible = !isLowQuality;
    }
  };

  const updatePoisonStorm = (radius: number, elapsed: number, isLowQuality: boolean) => {
    if (!poisonStorm) return;
    const scale = Math.max(0.05, radius / 95);

    poisonStorm.wallMesh.visible = !isLowQuality;
    poisonStorm.rimMesh.visible = !isLowQuality;

    if (!isLowQuality) {
      poisonStorm.wallMat.uniforms.uTime.value = elapsed;
      poisonStorm.wallMesh.scale.set(scale, 1, scale);
      poisonStorm.rimMesh.scale.set(scale, scale, 1);
    }

    poisonStorm.groundRing.scale.set(scale, scale, 1);
    if (!isLowQuality) {
      poisonStorm.groundRing.rotation.z = elapsed * 0.22;
    }

    poisonStorm.outerFloor.scale.set(scale, scale, 1);
    poisonStorm.outerFloorMat.opacity = isLowQuality ? 0.48 : 0.54 + Math.sin(elapsed * 4.2) * 0.08;
  };

  return {
    mode,
    theme,
    layout,
    root,
    walls,
    bushes,
    arenaHalf: ARENA_HALF_SIZE,
    bgColor: layout.bgColor,
    poisonStorm,
    centerRing,
    centerCrystals,
    acFans,
    ambientMotes,
    dynamicLights,
    update,
    updatePoisonStorm
  };
}

function buildOuterCityscapeInstanced(root: THREE.Group, theme: ArenaTheme): void {
  const outerFloorCol = theme === 'courtyard' ? 0x201830 : theme === 'mine' ? 0x130c29 : 0x101f3d;
  const outerSlab = new THREE.Mesh(
    new THREE.PlaneGeometry(380, 380),
    new THREE.MeshBasicMaterial({ color: outerFloorCol })
  );
  outerSlab.rotation.x = -Math.PI / 2;
  outerSlab.position.y = -0.06;
  root.add(outerSlab);

  const rings = [
    { x: -116, z: -80, w: 18, d: 24, h: 24 },
    { x: -116, z: -20, w: 20, d: 30, h: 32 },
    { x: -116, z: 40, w: 18, d: 26, h: 20 },
    { x: -116, z: 88, w: 22, d: 22, h: 28 },
    { x: 116, z: -76, w: 20, d: 28, h: 26 },
    { x: 116, z: -14, w: 18, d: 24, h: 34 },
    { x: 116, z: 46, w: 20, d: 26, h: 22 },
    { x: 116, z: 90, w: 22, d: 20, h: 29 },
    { x: -72, z: -116, w: 28, d: 18, h: 28 },
    { x: -14, z: -116, w: 32, d: 18, h: 36 },
    { x: 48, z: -116, w: 26, d: 18, h: 24 },
    { x: -66, z: 116, w: 28, d: 18, h: 24 },
    { x: 8, z: 116, w: 30, d: 18, h: 30 },
    { x: 70, z: 116, w: 24, d: 18, h: 22 }
  ];

  const towerColor = theme === 'courtyard' ? 0x3b2c4e : theme === 'mine' ? 0x24174a : 0x1d3563;
  const bldgMat = createToonMaterial({ color: towerColor, specularStrength: 0.1, rimStrength: 0.15 });
  const bldgItems: InstanceTransform[] = [];
  const neonItems: InstanceTransform[] = [];

  const accentA = theme === 'courtyard' ? 0xfbbf24 : theme === 'mine' ? 0xe879f9 : 0x38bdf8;
  const accentB = theme === 'courtyard' ? 0xfb923c : theme === 'mine' ? 0x818cf8 : 0xfacc15;

  rings.forEach((b, idx) => {
    bldgItems.push({ x: b.x, y: b.h * 0.5 - 0.1, z: b.z, sx: b.w, sy: b.h, sz: b.d });
    neonItems.push({
      x: b.x,
      y: b.h - 1.0,
      z: b.z,
      sx: b.w * 0.78,
      sy: 0.85,
      sz: b.d * 0.78,
      color: idx % 2 === 0 ? accentA : accentB
    });
    for (let row = 0; row < 2; row++) {
      const yOff = 8 + row * 6.5;
      if (yOff >= b.h - 3) break;
      neonItems.push({
        x: b.x,
        y: yOff,
        z: b.z,
        sx: b.w + 0.25,
        sy: 0.65,
        sz: b.d * 0.52,
        color: (idx + row) % 2 === 0 ? accentA : accentB
      });
    }
  });

  const towersMesh = createInstancedGroup(new THREE.BoxGeometry(1, 1, 1), bldgMat, bldgItems, false, false);
  if (towersMesh) root.add(towersMesh);

  const neonMat = createToonMaterial({
    color: 0xffffff,
    emissiveColor: 0xffffff,
    emissiveIntensity: 0.65
  });
  const neonMesh = createInstancedGroup(new THREE.BoxGeometry(1, 1, 1), neonMat, neonItems, false, false);
  if (neonMesh) root.add(neonMesh);
}

function buildThemeFloorMarkings(root: THREE.Group, mode: GameModeId, theme: ArenaTheme): void {
  if (theme === 'auto') {
    // Auto-service painted pit lanes & chevrons
    const stripeMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    const cyanMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    const dashItems: InstanceTransform[] = [];
    for (let i = -76; i <= 76; i += 10) {
      if (Math.abs(i) < 10) continue;
      dashItems.push({ x: i, y: 0.03, z: 0, sx: 4.5, sy: 1, sz: 0.55 });
      dashItems.push({ x: 0, y: 0.03, z: i, sx: 0.55, sy: 1, sz: 4.5 });
    }
    const dashGeo = new THREE.PlaneGeometry(1, 1);
    dashGeo.rotateX(-Math.PI / 2);
    const dashes = createInstancedGroup(dashGeo, stripeMat, dashItems, false, false);
    if (dashes) root.add(dashes);

    // Service bay rectangles around center
    const bayRing = new THREE.Mesh(new THREE.RingGeometry(18.5, 19.2, 4), cyanMat);
    bayRing.rotation.x = -Math.PI / 2;
    bayRing.rotation.z = Math.PI / 4;
    bayRing.position.y = 0.03;
    root.add(bayRing);
  } else if (theme === 'courtyard') {
    // Warm yard crosswalk / court circle accent
    const markMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(19.6, 20.3, 40), markMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.025;
    root.add(ring);
  }

  // Gem Grab clear Blue (+56) & Red (-56) team bases
  if (mode === 'gemgrab') {
    const createTeamBase = (zPos: number, colHex: number, rimHex: number) => {
      const baseGroup = new THREE.Group();
      const fill = new THREE.Mesh(
        new THREE.CircleGeometry(7.2, 32),
        new THREE.MeshBasicMaterial({
          color: colHex,
          transparent: true,
          opacity: 0.22,
          depthWrite: false
        })
      );
      fill.rotation.x = -Math.PI / 2;
      fill.position.y = 0.04;
      baseGroup.add(fill);

      const outerRing = new THREE.Mesh(
        new THREE.RingGeometry(6.4, 7.4, 32),
        createToonMaterial({
          color: colHex,
          emissiveColor: rimHex,
          emissiveIntensity: 1.5,
          side: THREE.DoubleSide
        })
      );
      outerRing.rotation.x = -Math.PI / 2;
      outerRing.position.y = 0.07;
      baseGroup.add(outerRing);

      // Two glowing base pylons framing the spawn zone
      const pylonGeo = new THREE.CylinderGeometry(0.42, 0.58, 3.2, 8);
      const pylonMat = createToonMaterial({
        color: colHex,
        emissiveColor: rimHex,
        emissiveIntensity: 1.35
      });
      for (const sx of [-8.2, 8.2]) {
        const pylon = new THREE.Mesh(pylonGeo, pylonMat);
        pylon.position.set(sx, 1.6, 0);
        pylon.castShadow = true;
        pylon.userData.sharedGeo = true;
        pylon.userData.sharedMat = true;
        attachOutline(pylon, { thickness: 0.04, color: 0x10182b });
        baseGroup.add(pylon);
      }

      baseGroup.position.set(0, 0, zPos);
      root.add(baseGroup);
    };

    createTeamBase(56, 0x38bdf8, 0x0ea5e9);
    createTeamBase(-56, 0xef4444, 0xf43f5e);
  }
}

function buildCenterLandmark(
  root: THREE.Group,
  mode: GameModeId,
  centerCrystals: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }>,
  dynamicLights: THREE.PointLight[]
): THREE.Mesh | null {
  const accentColor = mode === 'gemgrab' ? 0xe879f9 : mode === 'blitz' ? 0x38bdf8 : 0xfacc15;
  const padColor = mode === 'gemgrab' ? 0x2e1a5e : mode === 'blitz' ? 0x1e3a5f : 0x3d3038;

  const centerPad = new THREE.Mesh(
    new THREE.CylinderGeometry(5.6, 6.3, 0.24, 8),
    createToonMaterial({ color: padColor, specularStrength: 0.4, rimColor: accentColor, rimStrength: 0.35 })
  );
  centerPad.position.set(0, 0.12, 0);
  centerPad.receiveShadow = true;
  root.add(centerPad);

  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(4.5, 5.3, 32),
    createToonMaterial({
      color: accentColor,
      emissiveColor: accentColor,
      emissiveIntensity: 1.5,
      side: THREE.DoubleSide
    })
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.set(0, 0.26, 0);
  root.add(ringMesh);

  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: TextureFactory.createGlowTexture(),
      color: accentColor,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  glowSprite.scale.set(9.2, 9.2, 1);
  glowSprite.position.set(0, 0.65, 0);
  root.add(glowSprite);

  if (mode === 'gemgrab') {
    const pit = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 2.9, 0.3, 12),
      createToonMaterial({ color: 0x14082b, specularStrength: 0.5 })
    );
    pit.position.set(0, 0.2, 0);
    root.add(pit);

    const shardGeo = new THREE.OctahedronGeometry(0.56, 0);
    const shardMat = createToonMaterial({
      color: 0xf0abfc,
      emissiveColor: 0xd946ef,
      emissiveIntensity: 1.75,
      specularStrength: 0.85
    });

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const r = i === 0 ? 0 : 1.4;
      const shard = new THREE.Mesh(shardGeo, shardMat);
      shard.scale.set(i === 0 ? 1.35 : 0.78, i === 0 ? 2.5 : 1.5, i === 0 ? 1.35 : 0.78);
      const baseY = i === 0 ? 1.35 : 0.82;
      shard.position.set(Math.sin(a) * r, baseY, Math.cos(a) * r);
      shard.rotation.set((i % 2) * 0.26, a, ((i % 3) - 1) * 0.22);
      shard.userData.sharedGeo = true;
      shard.userData.sharedMat = true;
      attachOutline(shard, { thickness: 0.035, color: 0x2e0842 });
      root.add(shard);
      centerCrystals.push({ mesh: shard, baseY, phase: i * 1.05 });
    }

    const mineLight = new THREE.PointLight(0xe879f9, 2.2, 22, 1.6);
    mineLight.position.set(0, 2.8, 0);
    root.add(mineLight);
    dynamicLights.push(mineLight);
  } else {
    // Instanced steel rivets around the octagonal medallion
    const rivetItems: InstanceTransform[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      rivetItems.push({ x: Math.sin(a) * 5.4, y: 0.26, z: Math.cos(a) * 5.4 });
    }
    const rivets = createInstancedGroup(
      new THREE.CylinderGeometry(0.22, 0.24, 0.14, 8),
      createToonMaterial({ color: 0x94a3b8, specularStrength: 0.8 }),
      rivetItems,
      false,
      false
    );
    if (rivets) root.add(rivets);
  }

  return ringMesh;
}

function buildStreetLamps(
  root: THREE.Group,
  theme: ArenaTheme,
  dynamicLights: THREE.PointLight[]
): void {
  const lampSpots = [
    { x: -22, z: -22 },
    { x: 22, z: -22 },
    { x: -22, z: 22 },
    { x: 22, z: 22 }
  ];

  const poleMat = createToonMaterial({ color: 0x334155, specularStrength: 0.65 });
  const pedMat = createToonMaterial({ color: 0x475569, specularStrength: 0.25 });
  const bulbHex = theme === 'mine' ? 0xfde68a : theme === 'auto' ? 0xbae6fd : 0xffedd5;
  const glowHex = theme === 'mine' ? 0xfbbf24 : theme === 'auto' ? 0x38bdf8 : 0xfdba74;
  const bulbMat = createToonMaterial({
    color: bulbHex,
    emissiveColor: glowHex,
    emissiveIntensity: 1.9
  });

  const pedItems: InstanceTransform[] = [];
  const poleItems: InstanceTransform[] = [];

  for (const lc of lampSpots) {
    pedItems.push({ x: lc.x, y: 0.35, z: lc.z });
    poleItems.push({ x: lc.x, y: 3.85, z: lc.z });

    const toCenterAngle = Math.atan2(-lc.x, -lc.z);
    const armPivot = new THREE.Group();
    armPivot.position.set(lc.x, 7.5, lc.z);
    armPivot.rotation.y = toCenterAngle;

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 1.9), poleMat);
    arm.position.set(0, 0.1, 0.88);
    arm.userData.sharedMat = true;
    armPivot.add(arm);

    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.78, 0.45, 10), poleMat);
    hood.position.set(0, -0.05, 1.7);
    hood.userData.sharedMat = true;
    armPivot.add(hood);

    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), bulbMat);
    bulb.position.set(0, -0.28, 1.7);
    bulb.userData.sharedMat = true;
    armPivot.add(bulb);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: TextureFactory.createGlowTexture(),
        color: glowHex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    halo.scale.set(5.2, 5.2, 1);
    halo.position.set(0, -0.28, 1.7);
    armPivot.add(halo);

    const floorPool = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshBasicMaterial({
        map: TextureFactory.createGlowTexture(),
        color: glowHex,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    floorPool.rotation.x = -Math.PI / 2;
    floorPool.position.set(0, -7.45, 1.7);
    armPivot.add(floorPool);

    const ptLight = new THREE.PointLight(glowHex, theme === 'mine' ? 1.8 : 1.4, 24, 1.7);
    ptLight.position.set(0, -0.5, 1.7);
    armPivot.add(ptLight);
    dynamicLights.push(ptLight);

    root.add(armPivot);
  }

  const peds = createInstancedGroup(new THREE.CylinderGeometry(0.45, 0.58, 0.7, 8), pedMat, pedItems, true, true);
  const poles = createInstancedGroup(new THREE.CylinderGeometry(0.16, 0.24, 7.6, 8), poleMat, poleItems, true, true);
  if (peds) root.add(peds);
  if (poles) root.add(poles);
}

function buildCornerBeaconsInstanced(root: THREE.Group, mode: GameModeId): void {
  const beaconColor = mode === 'gemgrab' ? 0xe879f9 : mode === 'blitz' ? 0x38bdf8 : 0xfacc15;
  const corners: Array<[number, number]> = [
    [-89, -89],
    [89, -89],
    [-89, 89],
    [89, 89]
  ];
  const postItems = corners.map(([x, z]) => ({ x, y: 2.6, z }));
  const orbItems = corners.map(([x, z]) => ({ x, y: 5.5, z }));

  const posts = createInstancedGroup(
    new THREE.CylinderGeometry(0.45, 0.65, 5.2, 8),
    createToonMaterial({ color: 0x334155, specularStrength: 0.55 }),
    postItems,
    false,
    false
  );
  const orbs = createInstancedGroup(
    new THREE.OctahedronGeometry(0.75, 1),
    createToonMaterial({ color: beaconColor, emissiveColor: beaconColor, emissiveIntensity: 1.8 }),
    orbItems,
    false,
    false
  );
  if (posts) root.add(posts);
  if (orbs) root.add(orbs);
}

function buildAutoServicePropsInstanced(root: THREE.Group, walls: readonly ArenaWallCollider[]): void {
  const isClear = (x: number, z: number) => {
    for (const w of walls) {
      if (Math.abs(x - w.x) < w.w * 0.5 + 1.6 && Math.abs(z - w.z) < w.d * 0.5 + 1.6) return false;
    }
    return true;
  };

  // Traffic cones (orange)
  const coneSpots: Array<[number, number]> = [
    [-18, -14], [18, -14], [-18, 14], [18, 14],
    [-9, -24], [9, -24], [-9, 24], [9, 24],
    [-31, -8], [31, 8], [-31, 8], [31, -8],
    [-44, -28], [44, 28], [-44, 28], [44, -28]
  ];
  const coneItems: InstanceTransform[] = [];
  const coneBaseItems: InstanceTransform[] = [];
  for (const [x, z] of coneSpots) {
    if (!isClear(x, z)) continue;
    coneItems.push({ x, y: 0.55, z });
    coneBaseItems.push({ x, y: 0.08, z });
  }
  const cones = createInstancedGroup(
    new THREE.ConeGeometry(0.42, 1.05, 8),
    createToonMaterial({ color: 0xf97316, emissiveColor: 0xfb923c, emissiveIntensity: 0.25, rimColor: 0xfef08a }),
    coneItems,
    true,
    true
  );
  const coneBases = createInstancedGroup(
    new THREE.BoxGeometry(0.95, 0.16, 0.95),
    createToonMaterial({ color: 0x1e293b }),
    coneBaseItems,
    false,
    true
  );
  if (cones) root.add(cones);
  if (coneBases) root.add(coneBases);

  // Oil barrels (blue/red/yellow) near outer walls
  const barrelSpots: Array<[number, number, number]> = [
    [-16.5, -16.5, 0xef4444], [16.5, -16.5, 0x0ea5e9],
    [-16.5, 16.5, 0xfacc15], [16.5, 16.5, 0xef4444],
    [-46, -42, 0x0ea5e9], [46, 42, 0xf97316],
    [-46, 42, 0xfacc15], [46, -42, 0x0ea5e9],
    [-62, -16, 0xef4444], [62, 16, 0x0ea5e9]
  ];
  const barrelItems: InstanceTransform[] = [];
  for (const [x, z, col] of barrelSpots) {
    if (!isClear(x, z)) continue;
    barrelItems.push({ x, y: 0.88, z, color: col });
  }
  const barrels = createInstancedGroup(
    new THREE.CylinderGeometry(0.62, 0.62, 1.75, 12),
    createToonMaterial({ color: 0xffffff, specularStrength: 0.45, rimColor: 0x7dd3fc }),
    barrelItems,
    true,
    true
  );
  if (barrels) root.add(barrels);

  // Stacked rubber tires
  const tireSpots: Array<[number, number]> = [
    [-29, -12], [29, 12], [-12, -29], [12, 29],
    [-52, -32], [52, 32], [-52, 32], [52, -32]
  ];
  const tireItems: InstanceTransform[] = [];
  for (const [x, z] of tireSpots) {
    if (!isClear(x, z)) continue;
    tireItems.push({ x, y: 0.28, z, rx: Math.PI / 2 });
    tireItems.push({ x: x + 0.12, y: 0.76, z: z - 0.08, rx: Math.PI / 2 });
  }
  const tires = createInstancedGroup(
    new THREE.TorusGeometry(0.62, 0.26, 8, 16),
    createToonMaterial({ color: 0x1e293b, specularStrength: 0.3, rimColor: 0x38bdf8 }),
    tireItems,
    true,
    true
  );
  if (tires) root.add(tires);
}

function buildMineVeinsAndPerimeterCrystals(root: THREE.Group, walls: readonly ArenaWallCollider[]): void {
  // Glowing ore veins radiating from center mine
  const veinMat = createToonMaterial({
    color: 0xe879f9,
    emissiveColor: 0xc026d3,
    emissiveIntensity: 1.45
  });
  const veinItems: InstanceTransform[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.2;
    const dist = 9 + (i % 3) * 5.5;
    veinItems.push({
      x: Math.sin(a) * dist,
      y: 0.05,
      z: Math.cos(a) * dist,
      ry: a,
      sx: 0.45,
      sy: 0.08,
      sz: 4.5 + (i % 2) * 2.5
    });
  }
  const veins = createInstancedGroup(new THREE.BoxGeometry(1, 1, 1), veinMat, veinItems, false, false);
  if (veins) root.add(veins);

  // Decorative perimeter crystal clusters
  const crystalItems: InstanceTransform[] = [];
  const spots: Array<[number, number]> = [
    [-54, -44], [54, -44], [-54, 44], [54, 44],
    [-64, 0], [64, 0], [-48, -18], [48, 18],
    [-48, 18], [48, -18], [-26, -54], [26, 54]
  ];
  for (let i = 0; i < spots.length; i++) {
    const [sx, sz] = spots[i];
    let blocked = false;
    for (const w of walls) {
      if (Math.abs(sx - w.x) < w.w * 0.5 + 1.8 && Math.abs(sz - w.z) < w.d * 0.5 + 1.8) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;
    crystalItems.push({ x: sx, y: 1.2, z: sz, ry: i * 0.9, sx: 0.9, sy: 2.2, sz: 0.9 });
    crystalItems.push({ x: sx + 0.85, y: 0.75, z: sz + 0.5, rx: 0.25, ry: i, sx: 0.55, sy: 1.3, sz: 0.55 });
  }
  const crystals = createInstancedGroup(
    new THREE.OctahedronGeometry(0.8, 0),
    createToonMaterial({
      color: 0xd946ef,
      emissiveColor: 0xa21caf,
      emissiveIntensity: 1.3,
      specularStrength: 0.85
    }),
    crystalItems,
    true,
    false
  );
  if (crystals) root.add(crystals);
}

function buildCourtyardPropsInstanced(root: THREE.Group, walls: readonly ArenaWallCollider[]): void {
  // Stylized yard drainage grates + decorative low curb benches near outer perimeter
  const grateItems: InstanceTransform[] = [];
  const grateSpots: Array<[number, number]> = [
    [-14, 14], [14, -14], [-34, -8], [34, 8], [-22, 34], [22, -34]
  ];
  for (const [x, z] of grateSpots) {
    let blocked = false;
    for (const w of walls) {
      if (Math.abs(x - w.x) < w.w * 0.5 + 1.5 && Math.abs(z - w.z) < w.d * 0.5 + 1.5) {
        blocked = true;
        break;
      }
    }
    if (!blocked) grateItems.push({ x, y: 0.04, z });
  }
  const grates = createInstancedGroup(
    new THREE.BoxGeometry(2.1, 0.08, 2.1),
    createToonMaterial({ color: 0x334155, specularStrength: 0.7 }),
    grateItems,
    false,
    true
  );
  if (grates) root.add(grates);
}

function buildPoisonStorm(root: THREE.Group): PoisonStormVisuals {
  const wallMat = new THREE.ShaderMaterial({
    vertexShader: poisonStormVert,
    fragmentShader: poisonStormFrag,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.86 },
      uColorA: { value: new THREE.Color(0x16a34a) }, // Bright toxic emerald
      uColorB: { value: new THREE.Color(0xc026d3) }, // Vibrant storm magenta
      uEdgeColor: { value: new THREE.Color(0x86efac) } // HDR neon green glow seam
    },
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const wallMesh = new THREE.Mesh(new THREE.CylinderGeometry(95, 95, 22, 64, 8, true), wallMat);
  wallMesh.position.y = 11;
  root.add(wallMesh);

  const hazardTex = TextureFactory.createHazardRingTexture();
  const ringGeo = new THREE.RingGeometry(93.6, 96.6, 64, 1);
  // Polar-unwrap UVs so the hazard caution stripe wraps seamlessly around the storm ring
  const posAttr = ringGeo.getAttribute('position');
  const uvAttr = ringGeo.getAttribute('uv');
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const py = posAttr.getY(i);
    const r = Math.hypot(px, py);
    const ang = (Math.atan2(py, px) + Math.PI) / (Math.PI * 2);
    const v = (r - 93.6) / (96.6 - 93.6);
    uvAttr.setXY(i, ang, v);
  }
  uvAttr.needsUpdate = true;

  const groundRing = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      map: hazardTex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.96,
      depthWrite: false
    })
  );
  groundRing.rotation.x = -Math.PI / 2;
  groundRing.position.y = 0.09;
  root.add(groundRing);

  const outerFloorMat = new THREE.MeshBasicMaterial({
    color: 0x6b21a8,
    transparent: true,
    opacity: 0.54,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const outerFloor = new THREE.Mesh(new THREE.RingGeometry(95, 155, 64), outerFloorMat);
  outerFloor.rotation.x = -Math.PI / 2;
  outerFloor.position.y = 0.05;
  root.add(outerFloor);

  const rimMesh = new THREE.Mesh(
    new THREE.TorusGeometry(95, 0.85, 8, 64),
    createToonMaterial({
      color: 0x4ade80,
      emissiveColor: 0x4ade80,
      emissiveIntensity: 1.5
    })
  );
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = 21.6;
  root.add(rimMesh);

  return { wallMesh, wallMat, groundRing, outerFloor, outerFloorMat, rimMesh };
}

function buildAmbientMotes(root: THREE.Group, mode: GameModeId): THREE.Points {
  const count = 90;
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 140;
    positions[i * 3 + 1] = 0.6 + Math.random() * 9.0;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 140;
    velocities[i * 3] = (Math.random() - 0.5) * 0.9;
    velocities[i * 3 + 1] = 0.22 + Math.random() * 0.45;
    velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.9;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const moteColor = mode === 'gemgrab' ? 0xf0abfc : mode === 'blitz' ? 0x7dd3fc : 0xfde047;
  const mat = new THREE.PointsMaterial({
    color: moteColor,
    map: TextureFactory.createGlowTexture(),
    size: 0.95,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const pts = new THREE.Points(geo, mat);
  pts.userData = { velocities, count };
  root.add(pts);
  return pts;
}

// =========================================================
// SPATIAL & COLLISION HELPERS (SINGLE SOURCE OF TRUTH)
// =========================================================

export function isPointBlockedByWalls(
  x: number,
  z: number,
  padding: number,
  walls: readonly ArenaWallCollider[],
  arenaHalf = ARENA_HALF_SIZE
): boolean {
  const lim = arenaHalf - Math.max(1.5, padding);
  if (Math.abs(x) > lim || Math.abs(z) > lim) return true;
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (Math.abs(x - w.x) < w.w * 0.5 + padding && Math.abs(z - w.z) < w.d * 0.5 + padding) {
      return true;
    }
  }
  return false;
}

export function hasWallLineOfSight(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  walls: readonly ArenaWallCollider[]
): boolean {
  const dist = Math.hypot(x2 - x1, z2 - z1);
  const steps = Math.max(6, Math.ceil(dist / 2.2));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = x1 + (x2 - x1) * t;
    const pz = z1 + (z2 - z1) * t;
    for (let j = 0; j < walls.length; j++) {
      const w = walls[j];
      if (Math.abs(px - w.x) < w.w * 0.5 && Math.abs(pz - w.z) < w.d * 0.5) {
        return false;
      }
    }
  }
  return true;
}

export function castWallRay(
  startX: number,
  startZ: number,
  dirX: number,
  dirZ: number,
  maxDist: number,
  walls: readonly ArenaWallCollider[],
  arenaHalf = ARENA_HALF_SIZE
): WallRayHit {
  const step = 0.7;
  const totalSteps = Math.ceil(maxDist / step);
  let prevX = startX;
  let prevZ = startZ;
  const bound = arenaHalf - 0.5;

  for (let i = 1; i <= totalSteps; i++) {
    const d = Math.min(maxDist, i * step);
    const px = startX + dirX * d;
    const pz = startZ + dirZ * d;
    if (Math.abs(px) >= bound || Math.abs(pz) >= bound) {
      return {
        hit: true,
        dist: d,
        x: px,
        z: pz,
        nx: Math.abs(px) >= bound ? -Math.sign(px) : 0,
        nz: Math.abs(pz) >= bound ? -Math.sign(pz) : 0
      };
    }
    for (let j = 0; j < walls.length; j++) {
      const w = walls[j];
      if (Math.abs(px - w.x) < w.w * 0.5 && Math.abs(pz - w.z) < w.d * 0.5) {
        const ox = w.w * 0.5 - Math.abs(prevX - w.x);
        const oz = w.d * 0.5 - Math.abs(prevZ - w.z);
        let nx = 0;
        let nz = 0;
        if (ox < oz) nx = prevX >= w.x ? 1 : -1;
        else nz = prevZ >= w.z ? 1 : -1;
        return { hit: true, dist: d, x: prevX, z: prevZ, nx, nz };
      }
    }
    prevX = px;
    prevZ = pz;
  }

  return {
    hit: false,
    dist: maxDist,
    x: startX + dirX * maxDist,
    z: startZ + dirZ * maxDist,
    nx: 0,
    nz: 0
  };
}

/**
 * Resolves 2D XZ circle-vs-AABB wall and arena boundary collisions.
 */
export function resolveCircleWallCollisions(
  pos: THREE.Vector3,
  radius: number,
  walls: readonly ArenaWallCollider[],
  arenaHalf: number
): void {
  const limit = arenaHalf - radius;
  pos.x = Math.max(-limit, Math.min(limit, pos.x));
  pos.z = Math.max(-limit, Math.min(limit, pos.z));

  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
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
