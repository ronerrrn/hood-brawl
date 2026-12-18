import * as THREE from 'three';
import type { BrawlerId } from '../data';
import { createContactShadow } from '../rendering/ToonMaterials';

export interface HumanoidProportions {
  totalHeight: number;
  headHeight: number;
  headWidth: number;
  headDepth: number;
  torsoHeight: number;
  shoulderWidth: number;
  waistWidth: number;
  chestDepth: number;
  waistDepth: number;
  pelvisY: number;
  shoulderX: number;
  shoulderY: number;
  upperArmLen: number;
  forearmLen: number;
  armRadius: number;
  handRadius: number;
  hipX: number;
  thighLen: number;
  shinLen: number;
  legRadius: number;
  footHeight: number;
  footLength: number;
  footWidth: number;
  scale: number;
}

export interface FaceRig {
  group: THREE.Group;
  eyeL: THREE.Object3D | null;
  eyeR: THREE.Object3D | null;
  browL: THREE.Object3D | null;
  browR: THREE.Object3D | null;
  mouth: THREE.Object3D | null;
  blinkSupported: boolean;
}

export interface SpringChainBone {
  pivot: THREE.Object3D;
  restRotX: number;
  restRotZ: number;
  stiffness: number;
  damping: number;
  maxAngle: number;
  gravityBias?: number;
  velX: number;
  velZ: number;
  curX: number;
  curZ: number;
}

export interface HumanoidRig {
  brawlerId: BrawlerId;
  skinId: string;
  proportions: HumanoidProportions;

  root: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;

  shoulderL: THREE.Group;
  upperArmL: THREE.Group;
  forearmL: THREE.Group;
  handL: THREE.Group;

  shoulderR: THREE.Group;
  upperArmR: THREE.Group;
  forearmR: THREE.Group;
  handR: THREE.Group;
  weaponSocket: THREE.Group;

  hipL: THREE.Group;
  thighL: THREE.Group;
  shinL: THREE.Group;
  footL: THREE.Group;

  hipR: THREE.Group;
  thighR: THREE.Group;
  shinR: THREE.Group;
  footR: THREE.Group;

  muzzlePoint: THREE.Object3D;
  groundShadowAnchor: THREE.Group;
  contactShadow: THREE.Mesh;
  hitCenter: THREE.Object3D;

  weaponGroup: THREE.Group;
  offhandWeaponGroup: THREE.Group | null;
  face: FaceRig;
  springChains: SpringChainBone[];

  toonMaterials: THREE.ShaderMaterial[];
  outlineMeshes: THREE.Mesh[];
  outlineMaterials: THREE.ShaderMaterial[];
}

function makeJoint(name: string, parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

/**
 * Instantiates the canonical humanoid joint hierarchy matching the exact Stage 2 bone tree:
 * root -> pelvis -> (spine -> chest -> (neck -> head, shoulderL/R -> upperArm -> forearm -> hand -> weaponSocket),
 *                    hipL/R -> thigh -> shin -> foot)
 * plus muzzlePoint, groundShadowAnchor, and hitCenter.
 */
export function createEmptyHumanoidRig(
  brawlerId: BrawlerId,
  skinId: string,
  proportions: HumanoidProportions
): HumanoidRig {
  const p = proportions;
  const legTotal = p.thighLen + p.shinLen + p.footHeight;
  const pelvisY = p.pelvisY > 0 ? p.pelvisY : legTotal;

  const root = new THREE.Group();
  root.name = `brawler_${brawlerId}_${skinId}`;

  const groundShadowAnchor = makeJoint('groundShadowAnchor', root, 0, 0, 0);
  const contactShadow = createContactShadow(Math.max(1.25, p.shoulderWidth * 1.1));
  groundShadowAnchor.add(contactShadow);

  const pelvis = makeJoint('pelvis', root, 0, pelvisY, 0);
  const spine = makeJoint('spine', pelvis, 0, p.torsoHeight * 0.28, 0);
  const chest = makeJoint('chest', spine, 0, p.torsoHeight * 0.34, 0);

  const hitCenter = new THREE.Object3D();
  hitCenter.name = 'hitCenter';
  hitCenter.position.set(0, p.torsoHeight * 0.22, 0);
  chest.add(hitCenter);

  const neckOffsetY = Math.max(0.18, p.torsoHeight * 0.38);
  const neck = makeJoint('neck', chest, 0, neckOffsetY, 0);
  const head = makeJoint('head', neck, 0, 0.08, 0);

  // Left arm chain (+X)
  const shoulderL = makeJoint('shoulderL', chest, p.shoulderX, p.shoulderY, 0);
  const upperArmL = makeJoint('upperArmL', shoulderL, 0, 0, 0);
  const forearmL = makeJoint('forearmL', upperArmL, 0, -p.upperArmLen, 0);
  const handL = makeJoint('handL', forearmL, 0, -p.forearmLen, 0);

  // Right arm chain (-X) + weaponSocket
  const shoulderR = makeJoint('shoulderR', chest, -p.shoulderX, p.shoulderY, 0);
  const upperArmR = makeJoint('upperArmR', shoulderR, 0, 0, 0);
  const forearmR = makeJoint('forearmR', upperArmR, 0, -p.upperArmLen, 0);
  const handR = makeJoint('handR', forearmR, 0, -p.forearmLen, 0);
  const weaponSocket = makeJoint('weaponSocket', handR, 0, -p.handRadius * 0.25, p.handRadius * 0.45);

  const weaponGroup = new THREE.Group();
  weaponGroup.name = 'weaponGroup';
  weaponSocket.add(weaponGroup);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.name = 'muzzlePoint';
  muzzlePoint.position.set(0, 0, 0.85);
  weaponSocket.add(muzzlePoint);

  // Left leg chain (+X)
  const hipL = makeJoint('hipL', pelvis, p.hipX, 0, 0);
  const thighL = makeJoint('thighL', hipL, 0, 0, 0);
  const shinL = makeJoint('shinL', thighL, 0, -p.thighLen, 0);
  const footL = makeJoint('footL', shinL, 0, -p.shinLen, 0);

  // Right leg chain (-X)
  const hipR = makeJoint('hipR', pelvis, -p.hipX, 0, 0);
  const thighR = makeJoint('thighR', hipR, 0, 0, 0);
  const shinR = makeJoint('shinR', thighR, 0, -p.thighLen, 0);
  const footR = makeJoint('footR', shinR, 0, -p.shinLen, 0);

  const faceGroup = makeJoint('face', head, 0, p.headHeight * 0.46, p.headDepth * 0.46);

  return {
    brawlerId,
    skinId,
    proportions: p,
    root,
    pelvis,
    spine,
    chest,
    neck,
    head,
    shoulderL,
    upperArmL,
    forearmL,
    handL,
    shoulderR,
    upperArmR,
    forearmR,
    handR,
    weaponSocket,
    hipL,
    thighL,
    shinL,
    footL,
    hipR,
    thighR,
    shinR,
    footR,
    muzzlePoint,
    groundShadowAnchor,
    contactShadow,
    hitCenter,
    weaponGroup,
    offhandWeaponGroup: null,
    face: {
      group: faceGroup,
      eyeL: null,
      eyeR: null,
      browL: null,
      browR: null,
      mouth: null,
      blinkSupported: true
    },
    springChains: [],
    toonMaterials: [],
    outlineMeshes: [],
    outlineMaterials: []
  };
}

export function getMuzzleWorldPosition(rig: HumanoidRig, target = new THREE.Vector3()): THREE.Vector3 {
  rig.root.updateMatrixWorld(true);
  return rig.muzzlePoint.getWorldPosition(target);
}

export function getHitCenterWorldPosition(rig: HumanoidRig, target = new THREE.Vector3()): THREE.Vector3 {
  rig.root.updateMatrixWorld(true);
  return rig.hitCenter.getWorldPosition(target);
}
