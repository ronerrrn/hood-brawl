import * as THREE from 'three';
import { BRAWLERS, getBrawlerSkin, type BrawlerConfig, type BrawlerId, type BrawlerSkin } from '../data';
import { attachOutline, createOutlineMaterial, createToonMaterial } from '../rendering/ToonMaterials';
import {
  createBeveledBoxGeometry,
  createSmoothSphereGeometry,
  createStylizedHeadGeometry,
  createStylizedSneakerGeometry,
  createStylizedTorsoGeometry,
  createTaperedCapsuleGeometry
} from './StylizedMeshUtil';
import { createEmptyHumanoidRig, type HumanoidProportions, type HumanoidRig } from './HumanoidRig';
import { decorateBrawlerCharacter } from './brawlerDesigns';

export type TeamAffinity = 'neutral' | 'ally' | 'enemy';

export interface BrawlerVisualOptions {
  brawlerId: BrawlerId;
  skinId?: string;
  team?: TeamAffinity;
  outlineScale?: number;
}

export interface BrawlerPalette {
  body: THREE.ShaderMaterial;
  secondary: THREE.ShaderMaterial;
  hat: THREE.ShaderMaterial;
  accent: THREE.ShaderMaterial;
  shoe: THREE.ShaderMaterial;
  sole: THREE.ShaderMaterial;
  skin: THREE.ShaderMaterial;
  pants: THREE.ShaderMaterial;
  dark: THREE.ShaderMaterial;
  metal: THREE.ShaderMaterial;
  gold: THREE.ShaderMaterial;
  wood: THREE.ShaderMaterial;
  eyeWhite: THREE.ShaderMaterial;
  eyePupil: THREE.ShaderMaterial;
  emissiveAccent: THREE.ShaderMaterial;
  outlineThick: THREE.ShaderMaterial;
  outlineMed: THREE.ShaderMaterial;
  outlineThin: THREE.ShaderMaterial;
  createCustomToon: (
    color: number,
    opts?: {
      map?: THREE.Texture;
      emissiveColor?: number;
      emissiveIntensity?: number;
      specularStrength?: number;
      specularPower?: number;
      rimStrength?: number;
      opacity?: number;
      surfaceHardness?: number;
    }
  ) => THREE.ShaderMaterial;
}

export interface VisualBuildContext {
  rig: HumanoidRig;
  config: BrawlerConfig;
  skin: BrawlerSkin;
  palette: BrawlerPalette;
  addPart: (
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    outlineTier?: 'thick' | 'med' | 'thin',
    name?: string
  ) => THREE.Mesh;
}

/**
 * Resolves either an exact skin ID (e.g. 'toxic', 'night') or a tier alias ('default', 'coins', 'gems').
 */
export function resolveBrawlerSkin(brawlerId: BrawlerId, skinId = 'default'): BrawlerSkin {
  const config = BRAWLERS[brawlerId];
  if (!config || config.skins.length === 0) {
    return getBrawlerSkin(brawlerId, skinId);
  }
  const exact = config.skins.find((s) => s.id === skinId);
  if (exact) return exact;

  if (skinId === 'default' || skinId === 'free') {
    return config.skins.find((s) => s.costType === 'free') ?? config.skins[0];
  }
  if (skinId === 'coins') {
    return config.skins.find((s) => s.costType === 'coins') ?? config.skins[1] ?? config.skins[0];
  }
  if (skinId === 'gems') {
    return config.skins.find((s) => s.costType === 'gems') ?? config.skins[2] ?? config.skins[0];
  }
  return config.skins[0];
}

const BRAWLER_PROPORTIONS: Record<BrawlerId, HumanoidProportions> = {
  kolyan: {
    totalHeight: 2.74,
    headHeight: 0.91,
    headWidth: 0.94,
    headDepth: 0.9,
    torsoHeight: 0.89,
    shoulderWidth: 0.98,
    waistWidth: 0.72,
    chestDepth: 0.62,
    waistDepth: 0.54,
    pelvisY: 0.88,
    shoulderX: 0.54,
    shoulderY: 0.16,
    upperArmLen: 0.42,
    forearmLen: 0.4,
    armRadius: 0.14,
    handRadius: 0.22,
    hipX: 0.24,
    thighLen: 0.34,
    shinLen: 0.34,
    legRadius: 0.16,
    footHeight: 0.2,
    footLength: 0.6,
    footWidth: 0.37,
    scale: 1
  },
  mishanya: {
    totalHeight: 2.86,
    headHeight: 0.94,
    headWidth: 1.02,
    headDepth: 0.96,
    torsoHeight: 1.03,
    shoulderWidth: 1.24,
    waistWidth: 0.96,
    chestDepth: 0.82,
    waistDepth: 0.76,
    pelvisY: 0.83,
    shoulderX: 0.68,
    shoulderY: 0.18,
    upperArmLen: 0.44,
    forearmLen: 0.42,
    armRadius: 0.175,
    handRadius: 0.25,
    hipX: 0.3,
    thighLen: 0.31,
    shinLen: 0.31,
    legRadius: 0.19,
    footHeight: 0.21,
    footLength: 0.66,
    footWidth: 0.42,
    scale: 1
  },
  senya: {
    totalHeight: 2.7,
    headHeight: 0.89,
    headWidth: 0.9,
    headDepth: 0.88,
    torsoHeight: 0.86,
    shoulderWidth: 0.9,
    waistWidth: 0.64,
    chestDepth: 0.54,
    waistDepth: 0.46,
    pelvisY: 0.89,
    shoulderX: 0.49,
    shoulderY: 0.16,
    upperArmLen: 0.42,
    forearmLen: 0.4,
    armRadius: 0.125,
    handRadius: 0.2,
    hipX: 0.21,
    thighLen: 0.35,
    shinLen: 0.35,
    legRadius: 0.145,
    footHeight: 0.19,
    footLength: 0.58,
    footWidth: 0.35,
    scale: 1
  },
  don: {
    totalHeight: 2.48,
    headHeight: 0.89,
    headWidth: 0.96,
    headDepth: 0.92,
    torsoHeight: 0.84,
    shoulderWidth: 0.96,
    waistWidth: 0.82,
    chestDepth: 0.68,
    waistDepth: 0.68,
    pelvisY: 0.7,
    shoulderX: 0.54,
    shoulderY: 0.14,
    upperArmLen: 0.36,
    forearmLen: 0.34,
    armRadius: 0.14,
    handRadius: 0.21,
    hipX: 0.24,
    thighLen: 0.26,
    shinLen: 0.26,
    legRadius: 0.155,
    footHeight: 0.18,
    footLength: 0.56,
    footWidth: 0.36,
    scale: 1
  },
  vasya: {
    totalHeight: 2.84,
    headHeight: 0.93,
    headWidth: 0.98,
    headDepth: 0.92,
    torsoHeight: 0.99,
    shoulderWidth: 1.16,
    waistWidth: 0.88,
    chestDepth: 0.74,
    waistDepth: 0.68,
    pelvisY: 0.86,
    shoulderX: 0.63,
    shoulderY: 0.17,
    upperArmLen: 0.44,
    forearmLen: 0.42,
    armRadius: 0.165,
    handRadius: 0.24,
    hipX: 0.28,
    thighLen: 0.33,
    shinLen: 0.33,
    legRadius: 0.18,
    footHeight: 0.2,
    footLength: 0.64,
    footWidth: 0.4,
    scale: 1
  },
  zurab: {
    totalHeight: 3.12,
    headHeight: 1.01,
    headWidth: 1.06,
    headDepth: 0.98,
    torsoHeight: 1.12,
    shoulderWidth: 1.34,
    waistWidth: 0.96,
    chestDepth: 0.84,
    waistDepth: 0.74,
    pelvisY: 0.94,
    shoulderX: 0.74,
    shoulderY: 0.2,
    upperArmLen: 0.48,
    forearmLen: 0.46,
    armRadius: 0.19,
    handRadius: 0.27,
    hipX: 0.3,
    thighLen: 0.36,
    shinLen: 0.36,
    legRadius: 0.2,
    footHeight: 0.22,
    footLength: 0.7,
    footWidth: 0.44,
    scale: 1
  },
  lyuska: {
    totalHeight: 2.68,
    headHeight: 0.88,
    headWidth: 0.88,
    headDepth: 0.86,
    torsoHeight: 0.87,
    shoulderWidth: 0.88,
    waistWidth: 0.6,
    chestDepth: 0.54,
    waistDepth: 0.44,
    pelvisY: 0.88,
    shoulderX: 0.48,
    shoulderY: 0.16,
    upperArmLen: 0.41,
    forearmLen: 0.39,
    armRadius: 0.12,
    handRadius: 0.195,
    hipX: 0.2,
    thighLen: 0.35,
    shinLen: 0.34,
    legRadius: 0.14,
    footHeight: 0.19,
    footLength: 0.58,
    footWidth: 0.34,
    scale: 1
  },
  fedya: {
    totalHeight: 2.78,
    headHeight: 0.92,
    headWidth: 0.94,
    headDepth: 0.9,
    torsoHeight: 0.92,
    shoulderWidth: 1.0,
    waistWidth: 0.78,
    chestDepth: 0.64,
    waistDepth: 0.58,
    pelvisY: 0.88,
    shoulderX: 0.55,
    shoulderY: 0.16,
    upperArmLen: 0.43,
    forearmLen: 0.41,
    armRadius: 0.14,
    handRadius: 0.215,
    hipX: 0.24,
    thighLen: 0.34,
    shinLen: 0.34,
    legRadius: 0.155,
    footHeight: 0.2,
    footLength: 0.61,
    footWidth: 0.37,
    scale: 1
  },
  zhora: {
    totalHeight: 2.76,
    headHeight: 0.92,
    headWidth: 0.96,
    headDepth: 0.92,
    torsoHeight: 0.94,
    shoulderWidth: 1.1,
    waistWidth: 0.88,
    chestDepth: 0.72,
    waistDepth: 0.7,
    pelvisY: 0.84,
    shoulderX: 0.61,
    shoulderY: 0.16,
    upperArmLen: 0.42,
    forearmLen: 0.4,
    armRadius: 0.155,
    handRadius: 0.23,
    hipX: 0.26,
    thighLen: 0.32,
    shinLen: 0.32,
    legRadius: 0.17,
    footHeight: 0.2,
    footLength: 0.62,
    footWidth: 0.39,
    scale: 1
  },
  arkasha: {
    totalHeight: 2.82,
    headHeight: 0.92,
    headWidth: 0.9,
    headDepth: 0.88,
    torsoHeight: 0.94,
    shoulderWidth: 0.96,
    waistWidth: 0.7,
    chestDepth: 0.6,
    waistDepth: 0.54,
    pelvisY: 0.9,
    shoulderX: 0.53,
    shoulderY: 0.17,
    upperArmLen: 0.44,
    forearmLen: 0.42,
    armRadius: 0.13,
    handRadius: 0.21,
    hipX: 0.22,
    thighLen: 0.36,
    shinLen: 0.35,
    legRadius: 0.15,
    footHeight: 0.19,
    footLength: 0.6,
    footWidth: 0.36,
    scale: 1
  }
};

function getTeamRimColor(team: TeamAffinity, skin: BrawlerSkin, config: BrawlerConfig): { color: number; strength: number } {
  if (team === 'ally') {
    return { color: 0x38bdf8, strength: 0.54 };
  }
  if (team === 'enemy') {
    return { color: 0xf43f5e, strength: 0.62 };
  }
  return {
    color: skin.glow ?? config.color,
    strength: skin.glow ? 0.6 : 0.42
  };
}

function getPantsColor(id: BrawlerId, skin: BrawlerSkin): number {
  if (skin.costType === 'gems' && id === 'mishanya') return 0x78350f;
  if (id === 'fedya') return 0x0f766e;
  if (id === 'don') return skin.body;
  if (id === 'kolyan') return 0x1e293b;
  if (id === 'zurab') return 0x1e293b;
  if (id === 'lyuska') return 0x0f172a;
  return 0x1e293b;
}

function createBrawlerPalette(
  brawlerId: BrawlerId,
  skin: BrawlerSkin,
  config: BrawlerConfig,
  team: TeamAffinity,
  outlineScale: number,
  toonMaterials: THREE.ShaderMaterial[],
  outlineMaterials: THREE.ShaderMaterial[]
): BrawlerPalette {
  const rim = getTeamRimColor(team, skin, config);
  const hasGlow = Boolean(skin.glow);

  const createCustomToon: BrawlerPalette['createCustomToon'] = (color, opts = {}) => {
    const mat = createToonMaterial({
      color,
      map: opts.map,
      emissiveColor: opts.emissiveColor ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0.0,
      specularStrength: opts.specularStrength ?? 0.34,
      specularPower: opts.specularPower ?? 46,
      surfaceHardness: opts.surfaceHardness,
      rimColor: rim.color,
      rimStrength: opts.rimStrength ?? rim.strength,
      opacity: opts.opacity ?? 1.0,
      transparent: opts.opacity !== undefined && opts.opacity < 1.0
    });
    toonMaterials.push(mat);
    return mat;
  };

  const makeOutline = (thickness: number): THREE.ShaderMaterial => {
    const mat = createOutlineMaterial({
      color: 0x10182b,
      thickness: thickness * outlineScale,
      distanceCompensation: 0.72,
      useSmoothNormal: true
    });
    mat.userData.sharedMaterial = true;
    outlineMaterials.push(mat);
    return mat;
  };

  const emissiveHex = skin.glow ?? skin.accent ?? config.color;
  const bodyColor = brawlerId === 'fedya' && skin.id === 'default' ? 0xf8fafc : skin.body;
  const pantsColor = getPantsColor(brawlerId, skin);

  return {
    body: createCustomToon(bodyColor, {
      emissiveColor: skin.glow ?? 0x000000,
      emissiveIntensity: hasGlow ? 0.38 : 0.0,
      specularStrength: 0.32
    }),
    secondary: createCustomToon(skin.accent || 0x334155, {
      emissiveColor: hasGlow ? skin.glow : 0x000000,
      emissiveIntensity: hasGlow ? 0.25 : 0.0,
      specularStrength: 0.36
    }),
    hat: createCustomToon(skin.hat || 0x1e293b, { specularStrength: 0.38 }),
    accent: createCustomToon(skin.accent || 0xfbbf24, { specularStrength: 0.42 }),
    shoe: createCustomToon(skin.shoe || 0xffffff, { specularStrength: 0.35 }),
    sole: createCustomToon(0x0f172a, { specularStrength: 0.14, surfaceHardness: 0.2 }),
    skin: createCustomToon(0xffcda0, { specularStrength: 0.14, rimStrength: rim.strength * 0.75, surfaceHardness: 0.0 }),
    pants: createCustomToon(pantsColor, { specularStrength: 0.22, surfaceHardness: 0.1 }),
    dark: createCustomToon(0x111827, { specularStrength: 0.42 }),
    metal: createCustomToon(0xdbe4f0, { specularStrength: 0.76, specularPower: 64, surfaceHardness: 1.0 }),
    gold: createCustomToon(0xfacc15, {
      emissiveColor: 0xf59e0b,
      emissiveIntensity: 0.24,
      specularStrength: 0.78,
      specularPower: 64,
      surfaceHardness: 0.92
    }),
    wood: createCustomToon(0x854d0e, { specularStrength: 0.22, surfaceHardness: 0.08 }),
    eyeWhite: createCustomToon(0xffffff, { specularStrength: 0.52, rimStrength: 0.1, surfaceHardness: 0.8 }),
    eyePupil: createCustomToon(0x0f172a, { specularStrength: 0.7, rimStrength: 0.05, surfaceHardness: 0.95 }),
    emissiveAccent: createCustomToon(emissiveHex, {
      emissiveColor: emissiveHex,
      emissiveIntensity: 1.45,
      specularStrength: 0.65
    }),
    outlineThick: makeOutline(0.05),
    outlineMed: makeOutline(0.036),
    outlineThin: makeOutline(0.022),
    createCustomToon
  };
}

function buildBaseHumanoidMeshes(ctx: VisualBuildContext): void {
  const { rig, palette } = ctx;
  const p = rig.proportions;
  const brawlerId = rig.brawlerId;

  // Pelvis / shorts / hips
  const pelvisGeo = createBeveledBoxGeometry(
    p.waistWidth * 0.96,
    p.torsoHeight * 0.34,
    p.waistDepth * 0.94,
    0.1,
    3,
    'bottom'
  );
  const pelvisMat = brawlerId === 'don' ? palette.body : palette.pants;
  ctx.addPart(rig.pelvis, pelvisGeo, pelvisMat, 'thick', 'pelvisMesh');

  // Torso (extended from spine base up into chest)
  const torsoGeo = createStylizedTorsoGeometry({
    shoulderWidth: p.shoulderWidth,
    waistWidth: p.waistWidth,
    chestDepth: p.chestDepth,
    waistDepth: p.waistDepth,
    height: p.torsoHeight * 0.76,
    chestBulge: brawlerId === 'mishanya' || brawlerId === 'zurab' ? 0.13 : 0.08,
    bellyBulge: brawlerId === 'don' || brawlerId === 'zhora' ? 0.1 : 0.04
  });
  let torsoMat: THREE.ShaderMaterial = palette.body;
  if (brawlerId === 'zurab') {
    // Telnyashka applied via brawlerDesigns or directly here
    torsoMat = palette.body;
  }
  const torsoMesh = ctx.addPart(rig.spine, torsoGeo, torsoMat, 'thick', 'torsoMesh');
  torsoMesh.position.y = -0.02;

  // Neck
  const neckGeo = createTaperedCapsuleGeometry(p.waistWidth * 0.22, p.waistWidth * 0.19, 0.22, 12, 4, 'bottom');
  ctx.addPart(rig.neck, neckGeo, palette.skin, 'med', 'neckMesh');

  // Head
  const headGeo = createStylizedHeadGeometry({
    width: p.headWidth,
    height: p.headHeight,
    depth: p.headDepth,
    jawTaper: brawlerId === 'zurab' || brawlerId === 'mishanya' ? 0.96 : 0.86,
    chinOffset: 0.03
  });
  ctx.addPart(rig.head, headGeo, palette.skin, 'thick', 'headMesh');

  // Ears
  const earGeo = createSmoothSphereGeometry(p.headWidth * 0.13, 12, 10, 0.65, 1.0, 0.75);
  for (const side of [-1, 1]) {
    const ear = ctx.addPart(rig.head, earGeo, palette.skin, 'thin', side > 0 ? 'earL' : 'earR');
    ear.position.set(side * p.headWidth * 0.49, p.headHeight * 0.46, -0.02);
  }

  // Arms: Upper Arm (sleeve/body) + Forearm (skin or sleeve) + Oversized Stylized Hand
  const upperArmGeo = createTaperedCapsuleGeometry(
    p.armRadius * 0.92,
    p.armRadius * 1.12,
    p.upperArmLen + 0.08,
    14,
    5,
    'top'
  );
  const forearmGeo = createTaperedCapsuleGeometry(
    p.armRadius * 0.85,
    p.armRadius * 0.95,
    p.forearmLen + 0.06,
    14,
    5,
    'top'
  );
  const handGeo = createSmoothSphereGeometry(p.handRadius, 14, 12, 1.0, 0.92, 1.08);
  const thumbGeo = createTaperedCapsuleGeometry(p.handRadius * 0.28, p.handRadius * 0.34, p.handRadius * 0.95, 10, 4, 'center');

  const sleeveUsesBody =
    brawlerId === 'kolyan' ||
    brawlerId === 'mishanya' ||
    brawlerId === 'senya' ||
    brawlerId === 'don' ||
    brawlerId === 'lyuska' ||
    brawlerId === 'fedya' ||
    brawlerId === 'arkasha';

  const forearmUsesBody = brawlerId === 'kolyan' || brawlerId === 'mishanya' || brawlerId === 'don' || brawlerId === 'fedya' || brawlerId === 'arkasha';
  const handUsesGlove = brawlerId === 'senya' || brawlerId === 'lyuska' || brawlerId === 'arkasha';

  const upperMat = sleeveUsesBody ? palette.body : palette.skin;
  const forearmMat = forearmUsesBody ? palette.body : palette.skin;
  const handMat = handUsesGlove ? palette.dark : palette.skin;

  for (const side of ['L', 'R'] as const) {
    const uArm = side === 'L' ? rig.upperArmL : rig.upperArmR;
    const fArm = side === 'L' ? rig.forearmL : rig.forearmR;
    const hand = side === 'L' ? rig.handL : rig.handR;
    const sgn = side === 'L' ? 1 : -1;

    const uMesh = ctx.addPart(uArm, upperArmGeo, upperMat, 'med', `upperArm${side}Mesh`);
    uMesh.position.y = 0.04;

    const fMesh = ctx.addPart(fArm, forearmGeo, forearmMat, 'med', `forearm${side}Mesh`);
    fMesh.position.y = 0.03;

    const hMesh = ctx.addPart(hand, handGeo, handMat, 'med', `hand${side}Mesh`);
    hMesh.position.y = -p.handRadius * 0.35;

    const thumb = ctx.addPart(hand, thumbGeo, handMat, 'thin', `thumb${side}Mesh`);
    thumb.position.set(-sgn * p.handRadius * 0.65, -p.handRadius * 0.25, p.handRadius * 0.45);
    thumb.rotation.z = sgn * 0.45;
  }

  // Weapon socket default rotation: +PI/2 around X so when arm aims forward (rx = -PI/2), weapon +Z aligns with world +Z
  rig.weaponSocket.rotation.x = Math.PI * 0.5;

  // Legs: Thigh + Shin + Chunky Sneaker + Sole
  const thighGeo = createTaperedCapsuleGeometry(
    p.legRadius * 0.92,
    p.legRadius * 1.12,
    p.thighLen + 0.08,
    14,
    5,
    'top'
  );
  const shinGeo = createTaperedCapsuleGeometry(
    p.legRadius * 0.84,
    p.legRadius * 0.94,
    p.shinLen + 0.06,
    14,
    5,
    'top'
  );
  const sneakerGeo = createStylizedSneakerGeometry(p.footLength, p.footWidth, p.footHeight);
  const soleGeo = createBeveledBoxGeometry(p.footWidth * 1.04, p.footHeight * 0.32, p.footLength * 1.05, 0.035, 2, 'bottom');

  for (const side of ['L', 'R'] as const) {
    const thigh = side === 'L' ? rig.thighL : rig.thighR;
    const shin = side === 'L' ? rig.shinL : rig.shinR;
    const foot = side === 'L' ? rig.footL : rig.footR;

    const tMesh = ctx.addPart(thigh, thighGeo, palette.pants, 'med', `thigh${side}Mesh`);
    tMesh.position.y = 0.04;

    const sMesh = ctx.addPart(shin, shinGeo, palette.pants, 'med', `shin${side}Mesh`);
    sMesh.position.y = 0.03;

    const sneakerMesh = ctx.addPart(foot, sneakerGeo, palette.shoe, 'med', `sneaker${side}Mesh`);
    sneakerMesh.position.y = -p.footHeight;

    const soleMesh = ctx.addPart(foot, soleGeo, palette.sole, 'thin', `sole${side}Mesh`);
    soleMesh.position.set(0, -p.footHeight - 0.01, p.footLength * 0.12);
  }
}

/**
 * Builds a complete stylized humanoid brawler rig for any of the 10 brawlers and 3 skins.
 */
export function buildBrawlerVisual(options: BrawlerVisualOptions): HumanoidRig {
  const { brawlerId, skinId = 'default', team = 'neutral', outlineScale = 1 } = options;
  const config = BRAWLERS[brawlerId];
  const skin = resolveBrawlerSkin(brawlerId, skinId);
  const proportions = BRAWLER_PROPORTIONS[brawlerId];

  const rig = createEmptyHumanoidRig(brawlerId, skin.id, proportions);
  const palette = createBrawlerPalette(
    brawlerId,
    skin,
    config,
    team,
    outlineScale,
    rig.toonMaterials,
    rig.outlineMaterials
  );

  const addPart: VisualBuildContext['addPart'] = (
    parent,
    geometry,
    material,
    outlineTier = 'med',
    name
  ) => {
    const mesh = new THREE.Mesh(geometry, material);
    if (name) mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData.sharedGeo = true;

    const outlineMat =
      outlineTier === 'thick'
        ? palette.outlineThick
        : outlineTier === 'thin'
          ? palette.outlineThin
          : palette.outlineMed;
    const outlineMesh = attachOutline(mesh, { outlineMaterial: outlineMat });
    rig.outlineMeshes.push(outlineMesh);
    parent.add(mesh);
    return mesh;
  };

  const ctx: VisualBuildContext = { rig, config, skin, palette, addPart };
  buildBaseHumanoidMeshes(ctx);
  decorateBrawlerCharacter(ctx);

  return rig;
}
