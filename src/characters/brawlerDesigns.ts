import * as THREE from 'three';
import { TextureFactory } from '../rendering/TextureFactory';
import type { VisualBuildContext } from './BrawlerVisualBuilder';
import {
  createBeveledBoxGeometry,
  createExtrudedWeaponGeometry,
  createLatheMeshGeometry,
  createSmoothConeGeometry,
  createSmoothCylinderGeometry,
  createSmoothSphereGeometry,
  createSmoothTorusGeometry,
  createTaperedCapsuleGeometry
} from './StylizedMeshUtil';

function addStandardEyes(
  ctx: VisualBuildContext,
  opts: {
    pupilColor?: number;
    eyeSize?: number;
    browTilt?: number;
    smile?: boolean;
    grin?: boolean;
    mustache?: 'zurab' | 'zhora';
  } = {}
): void {
  const { rig, palette } = ctx;
  const p = rig.proportions;
  const eyeR = opts.eyeSize ?? p.headWidth * 0.125;
  const pupilR = eyeR * 0.54;
  const eyeGeo = createSmoothSphereGeometry(eyeR, 14, 12, 0.92, 1.12, 0.65);
  const pupilGeo = createSmoothSphereGeometry(pupilR, 10, 10, 1, 1, 0.65);
  const glintGeo = createSmoothSphereGeometry(pupilR * 0.36, 8, 8);
  const browGeo = createBeveledBoxGeometry(eyeR * 2.1, eyeR * 0.45, eyeR * 0.45, 0.02, 2);

  const pupilMat = opts.pupilColor !== undefined
    ? palette.createCustomToon(opts.pupilColor, { specularStrength: 0.72 })
    : palette.eyePupil;
  const browMat = palette.dark;

  const eyeY = p.headHeight * 0.5;
  const eyeZ = p.headDepth * 0.44;
  const eyeSpacing = p.headWidth * 0.21;

  for (const side of [1, -1] as const) {
    const eyePivot = new THREE.Group();
    eyePivot.name = side > 0 ? 'eyeL' : 'eyeR';
    eyePivot.position.set(side * eyeSpacing, eyeY, eyeZ);
    rig.head.add(eyePivot);

    ctx.addPart(eyePivot, eyeGeo, palette.eyeWhite, 'thin', `eyeBall_${side > 0 ? 'L' : 'R'}`);
    const pupil = ctx.addPart(eyePivot, pupilGeo, pupilMat, 'thin', `pupil_${side > 0 ? 'L' : 'R'}`);
    pupil.position.set(-side * eyeR * 0.06, 0, eyeR * 0.48);

    const glint = new THREE.Mesh(glintGeo, palette.eyeWhite);
    glint.position.set(eyeR * 0.22, eyeR * 0.24, eyeR * 0.75);
    eyePivot.add(glint);

    if (side > 0) rig.face.eyeL = eyePivot;
    else rig.face.eyeR = eyePivot;

    const brow = ctx.addPart(rig.head, browGeo, browMat, 'thin', `brow_${side > 0 ? 'L' : 'R'}`);
    brow.position.set(side * eyeSpacing, eyeY + eyeR * 1.15, eyeZ + 0.04);
    brow.rotation.z = side * (opts.browTilt ?? -0.14);
    if (side > 0) rig.face.browL = brow;
    else rig.face.browR = brow;
  }

  if (opts.smile || opts.grin) {
    const mouthGeo = createSmoothTorusGeometry(p.headWidth * 0.12, 0.028, 8, 14, Math.PI);
    const mouth = ctx.addPart(rig.head, mouthGeo, palette.dark, 'thin', 'mouth');
    mouth.position.set(0, p.headHeight * 0.25, p.headDepth * 0.46);
    mouth.rotation.x = Math.PI * 0.92;
    rig.face.mouth = mouth;
  }

  if (opts.mustache === 'zurab') {
    const stacheHalfGeo = createExtrudedWeaponGeometry(
      'zurab_stache_half',
      [
        [0, 0.04],
        [0.14, 0.08],
        [0.28, 0.03],
        [0.36, -0.08],
        [0.26, -0.1],
        [0.14, -0.03],
        [0, -0.04]
      ],
      0.08,
      0.025,
      0.025
    );
    const stacheGroup = new THREE.Group();
    stacheGroup.position.set(0, p.headHeight * 0.3, p.headDepth * 0.48);
    const leftStache = ctx.addPart(stacheGroup, stacheHalfGeo, palette.dark, 'thin', 'mustacheL');
    leftStache.position.x = 0.15;
    const rightStache = ctx.addPart(stacheGroup, stacheHalfGeo, palette.dark, 'thin', 'mustacheR');
    rightStache.position.x = -0.15;
    rightStache.rotation.y = Math.PI;
    rig.head.add(stacheGroup);
    rig.face.mouth = stacheGroup;
  } else if (opts.mustache === 'zhora') {
    const stacheGeo = createBeveledBoxGeometry(p.headWidth * 0.46, 0.12, 0.11, 0.045, 3);
    const stache = ctx.addPart(rig.head, stacheGeo, palette.dark, 'thin', 'zhoraMustache');
    stache.position.set(0, p.headHeight * 0.31, p.headDepth * 0.48);
    rig.face.mouth = stache;
  }
}

function decorateKolyan(ctx: VisualBuildContext): void {
  const { rig, palette, skin } = ctx;
  const p = rig.proportions;

  addStandardEyes(ctx, { pupilColor: 0x0284c7, browTilt: -0.1, smile: true });

  // Hoodie kangaroo pocket + bunched back hood + drawstrings
  const pocketGeo = createBeveledBoxGeometry(p.waistWidth * 0.56, 0.24, 0.14, 0.04, 2);
  const pocket = ctx.addPart(rig.chest, pocketGeo, palette.secondary, 'thin', 'hoodiePocket');
  pocket.position.set(0, -p.torsoHeight * 0.12, p.chestDepth * 0.45);

  const hoodCollarGeo = createSmoothTorusGeometry(p.headWidth * 0.34, 0.1, 10, 18, Math.PI * 1.45);
  const hoodCollar = ctx.addPart(rig.chest, hoodCollarGeo, palette.body, 'med', 'hoodieCollar');
  hoodCollar.position.set(0, p.torsoHeight * 0.34, -0.06);
  hoodCollar.rotation.set(Math.PI * 0.56, 0, Math.PI * 0.78);

  const stringGeo = createTaperedCapsuleGeometry(0.022, 0.022, 0.24, 8, 3, 'top');
  for (const s of [-1, 1]) {
    const str = ctx.addPart(rig.chest, stringGeo, palette.shoe, 'thin', `drawstring_${s}`);
    str.position.set(s * 0.1, p.torsoHeight * 0.28, p.chestDepth * 0.49);
  }

  // Hip ammo pouch (подсумок)
  const pouchGeo = createBeveledBoxGeometry(0.24, 0.22, 0.18, 0.04, 2);
  const pouch = ctx.addPart(rig.pelvis, pouchGeo, palette.dark, 'thin', 'ammoPouch');
  pouch.position.set(p.waistWidth * 0.5, 0.18, 0.06);
  pouch.rotation.z = -0.12;

  // Baseball cap with volumetric curved visor
  const capCrownGeo = createLatheMeshGeometry(
    'kolyan_cap_crown',
    [
      [p.headWidth * 0.52, 0],
      [p.headWidth * 0.53, 0.12],
      [p.headWidth * 0.44, 0.29],
      [p.headWidth * 0.22, 0.38],
      [0, 0.4]
    ],
    22
  );
  const capCrown = ctx.addPart(rig.head, capCrownGeo, palette.hat, 'med', 'capCrown');
  capCrown.position.set(0, p.headHeight * 0.68, -0.02);
  capCrown.rotation.x = -0.12;

  const visorGeo = createExtrudedWeaponGeometry(
    'kolyan_visor',
    [
      [-0.36, 0],
      [-0.32, 0.36],
      [-0.14, 0.52],
      [0.14, 0.52],
      [0.32, 0.36],
      [0.36, 0]
    ],
    0.055,
    0.022,
    0.022
  );
  const visor = ctx.addPart(rig.head, visorGeo, palette.hat, 'med', 'capVisor');
  visor.rotation.x = Math.PI * 0.44;
  visor.position.set(0, p.headHeight * 0.72, p.headDepth * 0.44);

  const capBtnGeo = createSmoothSphereGeometry(0.065, 10, 8);
  const capBtn = ctx.addPart(rig.head, capBtnGeo, palette.accent, 'thin', 'capButton');
  capBtn.position.set(0, p.headHeight * 1.07, -0.05);

  // Stylized massive Y-slingshot with stretched bands & steel ball
  const w = rig.weaponGroup;
  const gripGeo = createTaperedCapsuleGeometry(0.075, 0.095, 0.34, 12, 4, 'bottom');
  const grip = ctx.addPart(w, gripGeo, palette.wood, 'med', 'slingshotGrip');
  grip.position.set(0, -0.08, 0.08);
  grip.rotation.x = Math.PI * 0.25;

  const forkGeo = createExtrudedWeaponGeometry(
    'kolyan_fork',
    [
      [-0.07, 0],
      [-0.24, 0.36],
      [-0.19, 0.42],
      [-0.1, 0.34],
      [0, 0.14],
      [0.1, 0.34],
      [0.19, 0.42],
      [0.24, 0.36],
      [0.07, 0]
    ],
    0.09,
    0.025,
    0.025,
    2,
    'bottom'
  );
  const fork = ctx.addPart(w, forkGeo, palette.accent, 'med', 'slingshotFork');
  fork.position.set(0, 0.06, 0.34);
  fork.rotation.x = Math.PI * 0.08;

  const bandMat = palette.createCustomToon(skin.glow ?? 0xef4444, {
    emissiveColor: skin.glow ?? 0xf97316,
    emissiveIntensity: 0.75
  });
  const bandGeo = createSmoothCylinderGeometry(0.024, 0.024, 0.38, 8);
  for (const s of [-1, 1]) {
    const band = ctx.addPart(w, bandGeo, bandMat, 'thin', `slingBand_${s}`);
    band.position.set(s * 0.11, 0.34, 0.22);
    band.rotation.x = Math.PI * 0.44;
    band.rotation.z = s * 0.45;
  }

  const ballGeo = createSmoothSphereGeometry(0.11, 12, 10);
  const ball = ctx.addPart(w, ballGeo, palette.metal, 'thin', 'slingSteelBall');
  ball.position.set(0, 0.26, 0.06);

  rig.muzzlePoint.position.set(0, 0.36, 0.56);
}

function decorateMishanya(ctx: VisualBuildContext): void {
  const { rig, palette, skin } = ctx;
  const p = rig.proportions;

  rig.face.blinkSupported = false;

  // Apply striped tracksuit texture to torsoMesh
  const tracksuitTex = TextureFactory.createTracksuitTexture(skin.body, skin.accent || 0xf8fafc);
  const trackMat = palette.createCustomToon(0xffffff, {
    map: tracksuitTex,
    emissiveColor: skin.glow ?? 0x000000,
    emissiveIntensity: skin.glow ? 0.35 : 0.0
  });
  const torsoMesh = rig.spine.getObjectByName('torsoMesh') as THREE.Mesh | undefined;
  if (torsoMesh) torsoMesh.material = trackMat;

  // Chunky gold chain + medallion
  const chainGeo = createSmoothTorusGeometry(p.chestDepth * 0.48, 0.055, 10, 22, Math.PI * 1.3);
  const chain = ctx.addPart(rig.chest, chainGeo, palette.gold, 'thin', 'goldChain');
  chain.position.set(0, p.torsoHeight * 0.22, p.chestDepth * 0.14);
  chain.rotation.set(Math.PI * 0.58, 0, -Math.PI * 0.15);

  const medallionGeo = createSmoothCylinderGeometry(0.16, 0.16, 0.055, 16);
  const medallion = ctx.addPart(rig.chest, medallionGeo, palette.gold, 'thin', 'goldMedallion');
  medallion.position.set(0, p.torsoHeight * 0.05, p.chestDepth * 0.56);
  medallion.rotation.x = Math.PI * 0.48;

  // Volumetric dark sunglasses + brow ridge
  const lensGeo = createBeveledBoxGeometry(0.32, 0.2, 0.1, 0.04, 2);
  const frameGeo = createBeveledBoxGeometry(p.headWidth * 0.84, 0.24, 0.09, 0.04, 2);
  const frame = ctx.addPart(rig.head, frameGeo, palette.hat, 'thin', 'glassesFrame');
  frame.position.set(0, p.headHeight * 0.52, p.headDepth * 0.47);
  for (const s of [-1, 1]) {
    const lens = ctx.addPart(rig.head, lensGeo, palette.dark, 'thin', `lens_${s}`);
    lens.position.set(s * 0.21, p.headHeight * 0.52, p.headDepth * 0.51);
  }

  // Crew cut / slicked hair cap
  const hairGeo = createLatheMeshGeometry(
    'mishanya_hair',
    [
      [p.headWidth * 0.47, 0],
      [p.headWidth * 0.48, 0.14],
      [p.headWidth * 0.36, 0.24],
      [0, 0.26]
    ],
    18
  );
  const hair = ctx.addPart(rig.head, hairGeo, palette.dark, 'med', 'mishanyaHair');
  hair.position.set(0, p.headHeight * 0.76, -0.02);

  // Heavy double-barreled shotgun
  const w = rig.weaponGroup;
  const stockGeo = createBeveledBoxGeometry(0.18, 0.22, 0.56, 0.04, 2);
  const stock = ctx.addPart(w, stockGeo, palette.wood, 'med', 'shotgunStock');
  stock.position.set(0, -0.05, -0.02);
  stock.rotation.x = 0.16;

  const receiverGeo = createBeveledBoxGeometry(0.24, 0.22, 0.42, 0.04, 2);
  const receiver = ctx.addPart(w, receiverGeo, palette.dark, 'med', 'shotgunReceiver');
  receiver.position.set(0, 0.04, 0.32);

  const forendGeo = createBeveledBoxGeometry(0.23, 0.14, 0.45, 0.035, 2);
  const forend = ctx.addPart(w, forendGeo, palette.wood, 'thin', 'shotgunForend');
  forend.position.set(0, -0.02, 0.74);

  const barrelGeo = createSmoothCylinderGeometry(0.068, 0.072, 0.92, 12);
  for (const s of [-0.072, 0.072]) {
    const barrel = ctx.addPart(w, barrelGeo, palette.metal, 'thin', `shotgunBarrel_${s}`);
    barrel.rotation.x = Math.PI * 0.5;
    barrel.position.set(s, 0.08, 0.88);
  }

  const muzzleRingGeo = createBeveledBoxGeometry(0.26, 0.11, 0.08, 0.02, 2);
  const muzzleRing = ctx.addPart(w, muzzleRingGeo, palette.gold, 'thin', 'shotgunMuzzleRing');
  muzzleRing.position.set(0, 0.08, 1.32);

  rig.muzzlePoint.position.set(0, 0.08, 1.42);
}

function decorateSenya(ctx: VisualBuildContext): void {
  const { rig, palette, skin } = ctx;
  const p = rig.proportions;

  rig.face.blinkSupported = true;

  // Sharp angled ninja eyes
  const eyeGeo = createBeveledBoxGeometry(0.18, 0.075, 0.06, 0.02, 2);
  const eyeMat = skin.glow
    ? palette.emissiveAccent
    : palette.createCustomToon(0xfacc15, { emissiveColor: 0xf59e0b, emissiveIntensity: 0.75 });
  for (const side of [1, -1] as const) {
    const eye = ctx.addPart(rig.head, eyeGeo, eyeMat, 'thin', side > 0 ? 'eyeL' : 'eyeR');
    eye.position.set(side * p.headWidth * 0.21, p.headHeight * 0.51, p.headDepth * 0.47);
    eye.rotation.z = side * 0.2;
    if (side > 0) rig.face.eyeL = eye;
    else rig.face.eyeR = eye;
  }

  // Cloth face mask covering lower face
  const maskGeo = createBeveledBoxGeometry(p.headWidth * 0.86, p.headHeight * 0.36, p.headDepth * 0.6, 0.09, 3);
  const mask = ctx.addPart(rig.head, maskGeo, palette.hat, 'med', 'clothMask');
  mask.position.set(0, p.headHeight * 0.24, p.headDepth * 0.26);

  // Sculpted hood + pointed back hood tip
  const hoodGeo = createLatheMeshGeometry(
    'senya_hood',
    [
      [p.headWidth * 0.53, 0],
      [p.headWidth * 0.56, 0.22],
      [p.headWidth * 0.48, 0.44],
      [p.headWidth * 0.22, 0.54],
      [0, 0.56]
    ],
    22
  );
  const hood = ctx.addPart(rig.head, hoodGeo, palette.body, 'med', 'ninjaHood');
  hood.position.set(0, p.headHeight * 0.52, -0.06);
  hood.rotation.x = -0.18;

  const hoodTipGeo = createSmoothConeGeometry(0.18, 0.34, 12, 'bottom');
  const hoodTip = ctx.addPart(rig.head, hoodTipGeo, palette.body, 'thin', 'hoodTip');
  hoodTip.position.set(0, p.headHeight * 0.72, -p.headDepth * 0.52);
  hoodTip.rotation.x = -Math.PI * 0.68;

  // Neck scarf wrap + animated spring-damper trailing scarf tail
  const scarfWrapGeo = createSmoothTorusGeometry(p.headWidth * 0.33, 0.1, 10, 20);
  const scarfWrap = ctx.addPart(rig.chest, scarfWrapGeo, palette.accent, 'med', 'scarfWrap');
  scarfWrap.position.set(0, p.torsoHeight * 0.34, 0.02);
  scarfWrap.rotation.x = Math.PI * 0.5;

  const scarfSeg1Pivot = new THREE.Group();
  scarfSeg1Pivot.name = 'scarfTailPivot1';
  scarfSeg1Pivot.position.set(0.06, p.torsoHeight * 0.32, -p.chestDepth * 0.48);
  rig.chest.add(scarfSeg1Pivot);

  const scarfSeg1Geo = createBeveledBoxGeometry(0.22, 0.44, 0.065, 0.025, 2, 'top');
  ctx.addPart(scarfSeg1Pivot, scarfSeg1Geo, palette.accent, 'thin', 'scarfSeg1');

  const scarfSeg2Pivot = new THREE.Group();
  scarfSeg2Pivot.name = 'scarfTailPivot2';
  scarfSeg2Pivot.position.set(0, -0.4, 0);
  scarfSeg1Pivot.add(scarfSeg2Pivot);

  const scarfSeg2Geo = createExtrudedWeaponGeometry(
    'senya_scarf_tip',
    [
      [-0.1, 0],
      [0.1, 0],
      [0.13, -0.34],
      [0.02, -0.24],
      [-0.08, -0.38]
    ],
    0.045,
    0.015,
    0.015,
    2,
    'top'
  );
  ctx.addPart(scarfSeg2Pivot, scarfSeg2Geo, palette.accent, 'thin', 'scarfSeg2');

  rig.springChains.push(
    {
      pivot: scarfSeg1Pivot,
      restRotX: 0.48,
      restRotZ: 0.06,
      stiffness: 85,
      damping: 7.5,
      maxAngle: 0.95,
      gravityBias: 0.25,
      velX: 0,
      velZ: 0,
      curX: 0.48,
      curZ: 0.06
    },
    {
      pivot: scarfSeg2Pivot,
      restRotX: 0.28,
      restRotZ: -0.04,
      stiffness: 65,
      damping: 6.2,
      maxAngle: 1.05,
      gravityBias: 0.18,
      velX: 0,
      velZ: 0,
      curX: 0.28,
      curZ: -0.04
    }
  );

  // Gleaming golden coin-shurikens in both hands
  const coinMat = palette.createCustomToon(0xfacc15, {
    emissiveColor: skin.glow ?? 0xf59e0b,
    emissiveIntensity: 1.25,
    specularStrength: 0.85
  });
  const coinGeo = createExtrudedWeaponGeometry(
    'senya_coin_shuriken',
    [
      [0, 0.2],
      [0.06, 0.08],
      [0.2, 0],
      [0.06, -0.08],
      [0, -0.2],
      [-0.06, -0.08],
      [-0.2, 0],
      [-0.06, 0.08]
    ],
    0.04,
    0.012,
    0.012
  );

  for (let i = -1; i <= 1; i++) {
    const coin = ctx.addPart(rig.weaponGroup, coinGeo, coinMat, 'thin', `shurikenCoin_${i}`);
    coin.rotation.x = Math.PI * 0.5;
    coin.rotation.z = i * 0.32;
    coin.position.set(i * 0.13, 0.02, 0.22 + Math.abs(i) * 0.04);
  }

  const offhand = new THREE.Group();
  offhand.name = 'offhandShuriken';
  rig.handL.add(offhand);
  const offCoin = ctx.addPart(offhand, coinGeo, coinMat, 'thin', 'shurikenOffhand');
  offCoin.position.set(0, -p.handRadius * 0.3, 0.18);
  rig.offhandWeaponGroup = offhand;

  rig.muzzlePoint.position.set(0, 0.04, 0.48);
}

function decorateDon(ctx: VisualBuildContext): void {
  const { rig, palette } = ctx;
  const p = rig.proportions;

  addStandardEyes(ctx, { pupilColor: 0x0f172a, eyeSize: p.headWidth * 0.13, browTilt: -0.22, grin: true });

  // White dress shirt V-front & big bow tie
  const shirtGeo = createExtrudedWeaponGeometry(
    'don_shirt_v',
    [
      [-0.16, 0.32],
      [0.16, 0.32],
      [0, -0.06]
    ],
    0.08,
    0.015,
    0.015
  );
  const shirt = ctx.addPart(rig.chest, shirtGeo, palette.shoe, 'thin', 'shirtV');
  shirt.position.set(0, p.torsoHeight * 0.14, p.chestDepth * 0.46);

  const bowWingGeo = createExtrudedWeaponGeometry(
    'don_bowtie_wing',
    [
      [0, 0.03],
      [0.18, 0.11],
      [0.18, -0.11],
      [0, -0.03]
    ],
    0.055,
    0.018,
    0.018
  );
  const bowL = ctx.addPart(rig.chest, bowWingGeo, palette.accent, 'thin', 'bowL');
  bowL.position.set(0.08, p.torsoHeight * 0.25, p.chestDepth * 0.52);
  const bowR = ctx.addPart(rig.chest, bowWingGeo, palette.accent, 'thin', 'bowR');
  bowR.position.set(-0.08, p.torsoHeight * 0.25, p.chestDepth * 0.52);
  bowR.rotation.y = Math.PI;
  const bowKnot = ctx.addPart(rig.chest, createSmoothSphereGeometry(0.055, 10, 8), palette.accent, 'thin', 'bowKnot');
  bowKnot.position.set(0, p.torsoHeight * 0.25, p.chestDepth * 0.53);

  // Gold monocle over right eye (-X)
  const monocleGeo = createSmoothTorusGeometry(p.headWidth * 0.16, 0.024, 8, 18);
  const monocle = ctx.addPart(rig.head, monocleGeo, palette.gold, 'thin', 'monocle');
  monocle.position.set(-p.headWidth * 0.21, p.headHeight * 0.5, p.headDepth * 0.51);

  // Lathe fedora hat + accent ribbon
  const brimGeo = createLatheMeshGeometry(
    'don_fedora_brim',
    [
      [0, 0],
      [p.headWidth * 0.78, 0.02],
      [p.headWidth * 0.84, 0.055],
      [p.headWidth * 0.78, 0.085],
      [p.headWidth * 0.44, 0.07],
      [0, 0.07]
    ],
    24
  );
  const fedoraGroup = new THREE.Group();
  fedoraGroup.position.set(0, p.headHeight * 0.86, 0);
  fedoraGroup.rotation.set(-0.08, 0, -0.06);
  rig.head.add(fedoraGroup);

  ctx.addPart(fedoraGroup, brimGeo, palette.hat, 'med', 'fedoraBrim');

  const crownGeo = createLatheMeshGeometry(
    'don_fedora_crown',
    [
      [p.headWidth * 0.5, 0],
      [p.headWidth * 0.46, 0.22],
      [p.headWidth * 0.4, 0.42],
      [p.headWidth * 0.22, 0.45],
      [0, 0.42]
    ],
    22
  );
  const crown = ctx.addPart(fedoraGroup, crownGeo, palette.hat, 'med', 'fedoraCrown');
  crown.position.y = 0.05;

  const ribbonGeo = createSmoothCylinderGeometry(p.headWidth * 0.47, p.headWidth * 0.5, 0.11, 20);
  const ribbon = ctx.addPart(fedoraGroup, ribbonGeo, palette.accent, 'thin', 'fedoraRibbon');
  ribbon.position.y = 0.12;

  // Big confetti rocket launcher resting over shoulder
  const w = rig.weaponGroup;
  const tubeGeo = createLatheMeshGeometry(
    'don_launcher_tube',
    [
      [0.24, 0],
      [0.29, 0.08],
      [0.22, 0.18],
      [0.22, 1.08],
      [0.28, 1.15],
      [0.28, 1.24],
      [0.18, 1.24],
      [0.18, 0.18],
      [0, 0.18]
    ],
    20,
    0,
    Math.PI * 2,
    'center'
  );
  const tube = ctx.addPart(w, tubeGeo, palette.accent, 'med', 'rocketTube');
  tube.rotation.x = Math.PI * 0.5;
  tube.position.set(0, 0.16, 0.25);

  const bandGeo = createSmoothCylinderGeometry(0.245, 0.245, 0.18, 20);
  const band = ctx.addPart(w, bandGeo, palette.body, 'thin', 'rocketStripe');
  band.rotation.x = Math.PI * 0.5;
  band.position.set(0, 0.16, 0.25);

  const warheadGeo = createSmoothConeGeometry(0.23, 0.42, 16, 'bottom');
  const warhead = ctx.addPart(w, warheadGeo, palette.emissiveAccent, 'med', 'confettiWarhead');
  warhead.rotation.x = Math.PI * 0.5;
  warhead.position.set(0, 0.16, 0.88);

  rig.muzzlePoint.position.set(0, 0.16, 1.32);
}

function decorateVasya(ctx: VisualBuildContext): void {
  const { rig, palette, skin } = ctx;
  const p = rig.proportions;

  addStandardEyes(ctx, { pupilColor: 0x0f172a, browTilt: -0.15, smile: true });

  // Overalls bib + straps
  const bibGeo = createBeveledBoxGeometry(p.waistWidth * 0.68, p.torsoHeight * 0.58, p.chestDepth * 0.22, 0.04, 2);
  const bib = ctx.addPart(rig.chest, bibGeo, palette.secondary, 'thin', 'overallsBib');
  bib.position.set(0, -p.torsoHeight * 0.04, p.chestDepth * 0.42);

  const strapGeo = createBeveledBoxGeometry(0.11, p.torsoHeight * 0.45, p.chestDepth * 0.88, 0.03, 2);
  for (const s of [-1, 1]) {
    const strap = ctx.addPart(rig.chest, strapGeo, palette.secondary, 'thin', `strap_${s}`);
    strap.position.set(s * p.waistWidth * 0.26, p.torsoHeight * 0.18, 0);
  }

  // Worker cap + hair tuft
  const capGeo = createLatheMeshGeometry(
    'vasya_cap',
    [
      [p.headWidth * 0.51, 0],
      [p.headWidth * 0.52, 0.18],
      [p.headWidth * 0.45, 0.34],
      [0, 0.36]
    ],
    20
  );
  const cap = ctx.addPart(rig.head, capGeo, palette.hat, 'med', 'workerCap');
  cap.position.set(0, p.headHeight * 0.72, -0.02);

  const capVisorGeo = createBeveledBoxGeometry(p.headWidth * 0.64, 0.075, 0.34, 0.025, 2);
  const capVisor = ctx.addPart(rig.head, capVisorGeo, palette.accent, 'thin', 'workerVisor');
  capVisor.position.set(0, p.headHeight * 0.73, p.headDepth * 0.48);
  capVisor.rotation.x = 0.14;

  const tuftGeo = createSmoothConeGeometry(0.11, 0.24, 10, 'bottom');
  const tuft = ctx.addPart(rig.head, tuftGeo, palette.wood, 'thin', 'hairTuft');
  tuft.position.set(-0.14, p.headHeight * 0.72, p.headDepth * 0.45);
  tuft.rotation.set(0.8, 0, 0.35);

  // Pressurized steam canister backpack + hose pipe
  const tankGeo = createLatheMeshGeometry(
    'vasya_steam_tank',
    [
      [0, 0],
      [0.24, 0.04],
      [0.26, 0.62],
      [0.18, 0.76],
      [0.08, 0.84],
      [0, 0.84]
    ],
    18
  );
  const tank = ctx.addPart(rig.chest, tankGeo, palette.metal, 'med', 'steamTank');
  tank.position.set(0, -p.torsoHeight * 0.14, -p.chestDepth * 0.62);

  const gaugeGeo = createSmoothCylinderGeometry(0.1, 0.1, 0.06, 14);
  const gauge = ctx.addPart(rig.chest, gaugeGeo, palette.gold, 'thin', 'steamGauge');
  gauge.position.set(0.18, p.torsoHeight * 0.26, -p.chestDepth * 0.8);
  gauge.rotation.x = Math.PI * 0.5;

  const pipeGeo = createTaperedCapsuleGeometry(0.055, 0.055, 0.46, 10, 4, 'center');
  const pipe = ctx.addPart(rig.chest, pipeGeo, palette.dark, 'thin', 'steamPipe');
  pipe.position.set(-p.shoulderX * 0.55, -p.torsoHeight * 0.02, -p.chestDepth * 0.56);
  pipe.rotation.set(0.55, 0, -0.45);

  // Kettle flamethrower with glowing heating coil
  const w = rig.weaponGroup;
  const kettleGeo = createLatheMeshGeometry(
    'vasya_kettle',
    [
      [0, 0],
      [0.26, 0.02],
      [0.3, 0.14],
      [0.24, 0.46],
      [0.18, 0.54],
      [0.21, 0.58],
      [0, 0.58]
    ],
    18,
    0,
    Math.PI * 2,
    'center'
  );
  const kettle = ctx.addPart(w, kettleGeo, palette.metal, 'med', 'kettleBody');
  kettle.position.set(0, 0.06, 0.26);

  const handleGeo = createSmoothTorusGeometry(0.17, 0.04, 8, 16, Math.PI * 1.1);
  const handle = ctx.addPart(w, handleGeo, palette.dark, 'thin', 'kettleHandle');
  handle.position.set(0, 0.06, 0.04);
  handle.rotation.y = Math.PI * 0.5;

  const spoutGeo = createSmoothCylinderGeometry(0.12, 0.07, 0.46, 14, false, 'bottom');
  const spout = ctx.addPart(w, spoutGeo, palette.metal, 'med', 'kettleSpout');
  spout.position.set(0, 0.1, 0.46);
  spout.rotation.x = Math.PI * 0.42;

  const coilColor = skin.glow ?? (skin.id === 'frost' ? 0x38bdf8 : 0xf97316);
  const coilMat = palette.createCustomToon(coilColor, {
    emissiveColor: coilColor,
    emissiveIntensity: 1.75
  });
  const coilGeo = createSmoothTorusGeometry(0.13, 0.038, 8, 16);
  const coil = ctx.addPart(w, coilGeo, coilMat, 'thin', 'kettleHeatingCoil');
  coil.position.set(0, 0.22, 0.84);

  rig.muzzlePoint.position.set(0, 0.24, 0.96);
}

function decorateZurab(ctx: VisualBuildContext): void {
  const { rig, palette, skin } = ctx;
  const p = rig.proportions;

  addStandardEyes(ctx, { pupilColor: 0x0f172a, browTilt: -0.24, mustache: 'zurab' });

  // Apply telnyashka sailor stripe texture to torso and upper arms
  const telnyashkaTex = TextureFactory.createTelnyashkaTexture(skin.body, skin.accent || 0xffffff);
  const telMat = palette.createCustomToon(0xffffff, {
    map: telnyashkaTex,
    emissiveColor: skin.glow ?? 0x000000,
    emissiveIntensity: skin.glow ? 0.35 : 0.0
  });
  const torsoMesh = rig.spine.getObjectByName('torsoMesh') as THREE.Mesh | undefined;
  if (torsoMesh) torsoMesh.material = telMat;

  // Heavy utility belt + buckle
  const beltGeo = createBeveledBoxGeometry(p.waistWidth * 1.04, 0.15, p.waistDepth * 1.02, 0.035, 2);
  const belt = ctx.addPart(rig.pelvis, beltGeo, palette.dark, 'thin', 'zurabBelt');
  belt.position.set(0, p.torsoHeight * 0.25, 0);

  const buckleGeo = createBeveledBoxGeometry(0.24, 0.17, 0.08, 0.025, 2);
  const buckle = ctx.addPart(rig.pelvis, buckleGeo, palette.gold, 'thin', 'zurabBuckle');
  buckle.position.set(0, p.torsoHeight * 0.25, p.waistDepth * 0.52);

  // Sailor beanie cap
  const beanieGeo = createLatheMeshGeometry(
    'zurab_beanie',
    [
      [p.headWidth * 0.51, 0],
      [p.headWidth * 0.52, 0.15],
      [p.headWidth * 0.4, 0.3],
      [0, 0.32]
    ],
    20
  );
  const beanie = ctx.addPart(rig.head, beanieGeo, palette.hat, 'med', 'zurabBeanie');
  beanie.position.set(0, p.headHeight * 0.72, -0.02);

  // Huge curved steel crowbar with pry claw
  const w = rig.weaponGroup;
  const crowbarGeo = createExtrudedWeaponGeometry(
    'zurab_crowbar',
    [
      [-0.065, -0.32],
      [0.065, -0.32],
      [0.065, 1.05],
      [0.14, 1.24],
      [0.32, 1.38],
      [0.44, 1.32],
      [0.34, 1.2],
      [0.24, 1.23],
      [0.15, 1.12],
      [0.04, 1.02],
      [-0.065, 0.92]
    ],
    0.11,
    0.025,
    0.025,
    2,
    'bottom'
  );
  const crowbar = ctx.addPart(w, crowbarGeo, palette.metal, 'med', 'steelCrowbar');
  crowbar.rotation.y = Math.PI * 0.5;
  crowbar.rotation.x = Math.PI * 0.48;
  crowbar.position.set(0, -0.04, -0.06);

  const gripTapeGeo = createSmoothCylinderGeometry(0.085, 0.085, 0.38, 12);
  const gripTape = ctx.addPart(w, gripTapeGeo, palette.accent, 'thin', 'crowbarGrip');
  gripTape.rotation.x = Math.PI * 0.48;
  gripTape.position.set(0, 0.01, 0.14);

  rig.muzzlePoint.position.set(0, 0.18, 1.25);
}

function decorateLyuska(ctx: VisualBuildContext): void {
  const { rig, palette, skin } = ctx;
  const p = rig.proportions;

  rig.face.blinkSupported = true;

  // Expressive winking face: eyeL open, eyeR winking curve + bold lips
  const eyeR = p.headWidth * 0.13;
  const eyeGeo = createSmoothSphereGeometry(eyeR, 14, 12, 0.92, 1.12, 0.65);
  const pupilGeo = createSmoothSphereGeometry(eyeR * 0.54, 10, 10, 1, 1, 0.65);
  const eyePivotL = new THREE.Group();
  eyePivotL.position.set(p.headWidth * 0.21, p.headHeight * 0.5, p.headDepth * 0.44);
  rig.head.add(eyePivotL);
  ctx.addPart(eyePivotL, eyeGeo, palette.eyeWhite, 'thin', 'lyuskaEyeL');
  const pupilL = ctx.addPart(
    eyePivotL,
    pupilGeo,
    palette.createCustomToon(0xdb2777, { specularStrength: 0.72 }),
    'thin',
    'lyuskaPupilL'
  );
  pupilL.position.set(0, 0, eyeR * 0.48);
  rig.face.eyeL = eyePivotL;

  const winkGeo = createSmoothTorusGeometry(eyeR * 0.9, 0.028, 8, 12, Math.PI);
  const winkR = ctx.addPart(rig.head, winkGeo, palette.dark, 'thin', 'lyuskaWinkR');
  winkR.position.set(-p.headWidth * 0.21, p.headHeight * 0.48, p.headDepth * 0.46);
  winkR.rotation.x = Math.PI * 0.85;
  rig.face.eyeR = winkR;

  const lipsGeo = createSmoothSphereGeometry(0.085, 10, 8, 1.45, 0.75, 0.6);
  const lips = ctx.addPart(rig.head, lipsGeo, palette.createCustomToon(0xef4444), 'thin', 'lyuskaLips');
  lips.position.set(0, p.headHeight * 0.25, p.headDepth * 0.47);
  rig.face.mouth = lips;

  // Biker jacket ("косуха") popped asymmetric collar + studs
  const collarGeo = createExtrudedWeaponGeometry(
    'lyuska_collar',
    [
      [-0.24, 0],
      [-0.3, 0.2],
      [-0.08, 0.14],
      [0.08, 0.14],
      [0.3, 0.2],
      [0.24, 0]
    ],
    0.1,
    0.02,
    0.02
  );
  const collar = ctx.addPart(rig.chest, collarGeo, palette.dark, 'thin', 'bikerCollar');
  collar.position.set(0, p.torsoHeight * 0.34, p.chestDepth * 0.32);
  collar.rotation.x = 0.32;

  const beltGeo = createBeveledBoxGeometry(p.waistWidth * 1.05, 0.12, p.waistDepth * 1.04, 0.03, 2);
  const belt = ctx.addPart(rig.pelvis, beltGeo, palette.dark, 'thin', 'bikerBelt');
  belt.position.set(0, p.torsoHeight * 0.22, 0);

  // Expressive sculpted punk hair crest + side bangs
  const hairMat = palette.createCustomToon(skin.hat || 0xa855f7, {
    emissiveColor: skin.glow ?? 0x000000,
    emissiveIntensity: skin.glow ? 0.4 : 0.1
  });
  const baseHairGeo = createLatheMeshGeometry(
    'lyuska_hair_base',
    [
      [p.headWidth * 0.5, 0],
      [p.headWidth * 0.52, 0.18],
      [p.headWidth * 0.4, 0.32],
      [0, 0.34]
    ],
    18
  );
  const baseHair = ctx.addPart(rig.head, baseHairGeo, hairMat, 'med', 'lyuskaHairBase');
  baseHair.position.set(0, p.headHeight * 0.68, -0.06);

  const crestSpikeGeo = createSmoothConeGeometry(0.14, 0.42, 10, 'bottom');
  for (let i = 0; i < 4; i++) {
    const spike = ctx.addPart(rig.head, crestSpikeGeo, hairMat, 'thin', `punkSpike_${i}`);
    spike.position.set(0, p.headHeight * (0.94 - i * 0.04), 0.24 - i * 0.19);
    spike.rotation.x = -0.22 + i * 0.22;
  }

  // Twin mirrored razor-blade disks with HDR emissive cutting edge
  const bladeMat = palette.createCustomToon(0xfce7f3, {
    emissiveColor: skin.glow ?? skin.body ?? 0xec4899,
    emissiveIntensity: 1.45,
    specularStrength: 0.88
  });
  const diskGeo = createExtrudedWeaponGeometry(
    'lyuska_razor_disk',
    [
      [0, 0.42],
      [0.14, 0.36],
      [0.34, 0.24],
      [0.42, 0],
      [0.24, -0.32],
      [0, -0.4],
      [-0.2, -0.22],
      [-0.14, 0],
      [-0.2, 0.24]
    ],
    0.045,
    0.015,
    0.015
  );
  const hubGeo = createSmoothCylinderGeometry(0.11, 0.11, 0.1, 14);

  const buildRazorDisk = (parent: THREE.Object3D, sideTag: string) => {
    const disk = ctx.addPart(parent, diskGeo, bladeMat, 'med', `razorDisk_${sideTag}`);
    disk.rotation.x = Math.PI * 0.5;
    disk.position.set(0, 0.02, 0.38);
    const hub = ctx.addPart(parent, hubGeo, palette.dark, 'thin', `razorHub_${sideTag}`);
    hub.position.set(0, 0.02, 0.38);
  };

  buildRazorDisk(rig.weaponGroup, 'R');
  const offhand = new THREE.Group();
  offhand.name = 'offhandRazorL';
  offhand.rotation.x = Math.PI * 0.5;
  offhand.position.set(0, -p.handRadius * 0.25, p.handRadius * 0.45);
  rig.handL.add(offhand);
  buildRazorDisk(offhand, 'L');
  rig.offhandWeaponGroup = offhand;

  rig.muzzlePoint.position.set(0, 0.02, 0.82);
}

function decorateFedya(ctx: VisualBuildContext): void {
  const { rig, palette, skin } = ctx;
  const p = rig.proportions;

  addStandardEyes(ctx, { pupilColor: 0x047857, browTilt: -0.06, smile: true });

  // Coat tail flaps around pelvis + lapels
  const coatSkirtGeo = createBeveledBoxGeometry(p.waistWidth * 1.12, 0.42, p.waistDepth * 1.06, 0.05, 2, 'top');
  const coatSkirt = ctx.addPart(rig.pelvis, coatSkirtGeo, palette.body, 'med', 'doctorCoatSkirt');
  coatSkirt.position.set(0, 0.28, -0.04);

  // Round wire glasses
  const rimGeo = createSmoothTorusGeometry(p.headWidth * 0.16, 0.022, 8, 18);
  for (const s of [-1, 1]) {
    const rim = ctx.addPart(rig.head, rimGeo, palette.metal, 'thin', `doctorGlasses_${s}`);
    rim.position.set(s * p.headWidth * 0.21, p.headHeight * 0.5, p.headDepth * 0.51);
  }
  const bridgeGeo = createBeveledBoxGeometry(0.14, 0.03, 0.03, 0.01, 2);
  const bridge = ctx.addPart(rig.head, bridgeGeo, palette.metal, 'thin', 'doctorGlassesBridge');
  bridge.position.set(0, p.headHeight * 0.52, p.headDepth * 0.51);

  // Forehead reflector mirror + headband
  const bandGeo = createSmoothTorusGeometry(p.headWidth * 0.49, 0.04, 8, 22);
  const band = ctx.addPart(rig.head, bandGeo, palette.dark, 'thin', 'reflectorBand');
  band.position.set(0, p.headHeight * 0.78, 0);
  band.rotation.x = Math.PI * 0.5;

  const mirrorGeo = createSmoothCylinderGeometry(0.19, 0.19, 0.05, 16);
  const mirror = ctx.addPart(rig.head, mirrorGeo, palette.metal, 'thin', 'foreheadReflector');
  mirror.position.set(0, p.headHeight * 0.82, p.headDepth * 0.48);
  mirror.rotation.x = Math.PI * 0.42;

  // Medical backpack with red/accent cross
  const packGeo = createBeveledBoxGeometry(0.62, 0.68, 0.34, 0.08, 3);
  const pack = ctx.addPart(rig.chest, packGeo, palette.shoe, 'med', 'medkitPack');
  pack.position.set(0, 0.04, -p.chestDepth * 0.62);

  const crossColor = skin.glow ?? skin.accent ?? 0xef4444;
  const crossMat = palette.createCustomToon(crossColor, {
    emissiveColor: crossColor,
    emissiveIntensity: 0.9
  });
  const crossH = ctx.addPart(rig.chest, createBeveledBoxGeometry(0.32, 0.1, 0.06, 0.015, 2), crossMat, 'thin', 'crossH');
  crossH.position.set(0, 0.06, -p.chestDepth * 0.81);
  const crossV = ctx.addPart(rig.chest, createBeveledBoxGeometry(0.1, 0.32, 0.06, 0.015, 2), crossMat, 'thin', 'crossV');
  crossV.position.set(0, 0.06, -p.chestDepth * 0.81);

  // Oversized syringe cannon with glowing green zelyonka
  const w = rig.weaponGroup;
  const zelyonkaColor = skin.glow ?? 0x10b981;
  const zelyonkaMat = palette.createCustomToon(zelyonkaColor, {
    emissiveColor: zelyonkaColor,
    emissiveIntensity: 1.55,
    specularStrength: 0.72
  });

  const chamberGeo = createSmoothCylinderGeometry(0.16, 0.16, 0.74, 16);
  const chamber = ctx.addPart(w, chamberGeo, zelyonkaMat, 'med', 'syringeChamber');
  chamber.rotation.x = Math.PI * 0.5;
  chamber.position.set(0, 0.04, 0.52);

  const flangeGeo = createSmoothCylinderGeometry(0.22, 0.22, 0.06, 16);
  const flangeRear = ctx.addPart(w, flangeGeo, palette.metal, 'thin', 'syringeFlangeRear');
  flangeRear.rotation.x = Math.PI * 0.5;
  flangeRear.position.set(0, 0.04, 0.14);

  const flangeFront = ctx.addPart(w, flangeGeo, palette.metal, 'thin', 'syringeFlangeFront');
  flangeFront.rotation.x = Math.PI * 0.5;
  flangeFront.position.set(0, 0.04, 0.88);

  const plungerGeo = createSmoothCylinderGeometry(0.06, 0.06, 0.34, 10);
  const plunger = ctx.addPart(w, plungerGeo, palette.metal, 'thin', 'syringePlunger');
  plunger.rotation.x = Math.PI * 0.5;
  plunger.position.set(0, 0.04, -0.05);

  const needleGeo = createSmoothConeGeometry(0.05, 0.52, 12, 'bottom');
  const needle = ctx.addPart(w, needleGeo, palette.metal, 'thin', 'syringeNeedle');
  needle.rotation.x = Math.PI * 0.5;
  needle.position.set(0, 0.04, 0.9);

  rig.muzzlePoint.position.set(0, 0.04, 1.44);
}

function decorateZhora(ctx: VisualBuildContext): void {
  const { rig, palette, skin } = ctx;
  const p = rig.proportions;

  addStandardEyes(ctx, { pupilColor: 0x0f172a, browTilt: -0.1, mustache: 'zhora' });

  // Taxi vest with checkered pattern
  const checkerTex = TextureFactory.createTaxiCheckerTexture(skin.body, skin.accent || 0x0f172a);
  const vestMat = palette.createCustomToon(0xffffff, {
    map: checkerTex,
    emissiveColor: skin.glow ?? 0x000000,
    emissiveIntensity: skin.glow ? 0.35 : 0.0
  });
  const torsoMesh = rig.spine.getObjectByName('torsoMesh') as THREE.Mesh | undefined;
  if (torsoMesh) torsoMesh.material = vestMat;

  // Wide taxi driver cap with checkered band + glossy visor
  const capGroup = new THREE.Group();
  capGroup.position.set(0, p.headHeight * 0.74, 0);
  capGroup.rotation.x = -0.08;
  rig.head.add(capGroup);

  const capTopGeo = createLatheMeshGeometry(
    'zhora_taxi_cap',
    [
      [p.headWidth * 0.5, 0],
      [p.headWidth * 0.64, 0.16],
      [p.headWidth * 0.62, 0.28],
      [p.headWidth * 0.32, 0.34],
      [0, 0.35]
    ],
    22
  );
  ctx.addPart(capGroup, capTopGeo, palette.hat, 'med', 'taxiCapCrown');

  const bandGeo = createSmoothCylinderGeometry(p.headWidth * 0.53, p.headWidth * 0.51, 0.11, 20);
  const band = ctx.addPart(capGroup, bandGeo, vestMat, 'thin', 'taxiCapBand');
  band.position.y = 0.06;

  const visorGeo = createBeveledBoxGeometry(p.headWidth * 0.68, 0.07, 0.34, 0.025, 2);
  const visor = ctx.addPart(capGroup, visorGeo, palette.dark, 'thin', 'taxiVisor');
  visor.position.set(0, 0.02, p.headDepth * 0.5);
  visor.rotation.x = 0.18;

  // Massive car tire with radial tread blocks & metallic spoked wheel hub
  const w = rig.weaponGroup;
  const tireGroup = new THREE.Group();
  tireGroup.position.set(0, 0.06, 0.48);
  tireGroup.rotation.y = Math.PI * 0.15;
  w.add(tireGroup);

  const tireGeo = createSmoothTorusGeometry(0.4, 0.17, 14, 24);
  ctx.addPart(tireGroup, tireGeo, palette.dark, 'med', 'tireBody');

  const hubGeo = createSmoothCylinderGeometry(0.24, 0.24, 0.16, 14);
  const hub = ctx.addPart(tireGroup, hubGeo, palette.gold, 'thin', 'tireAlloyHub');
  hub.rotation.x = Math.PI * 0.5;

  const lugGeo = createBeveledBoxGeometry(0.11, 0.09, 0.24, 0.02, 2);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lug = ctx.addPart(tireGroup, lugGeo, palette.dark, 'thin', `tireTread_${i}`);
    lug.position.set(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0);
    lug.rotation.z = a + Math.PI * 0.5;
  }

  rig.muzzlePoint.position.set(0, 0.1, 0.96);
}

function decorateArkasha(ctx: VisualBuildContext): void {
  const { rig, palette, skin } = ctx;
  const p = rig.proportions;

  rig.face.blinkSupported = false;

  // Tall dramatic spy trenchcoat collar + coat tails
  const collarGeo = createLatheMeshGeometry(
    'arkasha_collar',
    [
      [p.headWidth * 0.4, 0],
      [p.headWidth * 0.5, 0.34],
      [p.headWidth * 0.45, 0.36],
      [p.headWidth * 0.36, 0.02],
      [p.headWidth * 0.4, 0]
    ],
    18,
    Math.PI * 0.25,
    Math.PI * 1.5,
    'bottom'
  );
  const collar = ctx.addPart(rig.chest, collarGeo, palette.secondary, 'med', 'spyCollar');
  collar.position.set(0, p.torsoHeight * 0.24, -0.02);

  const coatTailGeo = createBeveledBoxGeometry(p.waistWidth * 1.08, 0.46, p.waistDepth * 1.02, 0.05, 2, 'top');
  const coatTail = ctx.addPart(rig.pelvis, coatTailGeo, palette.body, 'med', 'spyCoatTail');
  coatTail.position.set(0, 0.26, -0.02);

  // Sleek visor with HDR emissive neon stripe
  const visorFrameGeo = createBeveledBoxGeometry(p.headWidth * 0.86, 0.22, 0.14, 0.04, 2);
  const visorFrame = ctx.addPart(rig.head, visorFrameGeo, palette.dark, 'thin', 'spyVisorFrame');
  visorFrame.position.set(0, p.headHeight * 0.52, p.headDepth * 0.46);

  const neonColor = skin.glow ?? 0x38bdf8;
  const neonMat = palette.createCustomToon(neonColor, {
    emissiveColor: neonColor,
    emissiveIntensity: 1.75
  });
  const visorGlowGeo = createBeveledBoxGeometry(p.headWidth * 0.74, 0.08, 0.06, 0.02, 2);
  const visorGlow = ctx.addPart(rig.head, visorGlowGeo, neonMat, 'thin', 'spyVisorGlow');
  visorGlow.position.set(0, p.headHeight * 0.52, p.headDepth * 0.52);

  // Spy fedora hat
  const brimGeo = createLatheMeshGeometry(
    'arkasha_hat_brim',
    [
      [0, 0],
      [p.headWidth * 0.74, 0.02],
      [p.headWidth * 0.78, 0.06],
      [0, 0.06]
    ],
    22
  );
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, p.headHeight * 0.82, 0);
  hatGroup.rotation.x = 0.08;
  rig.head.add(hatGroup);
  ctx.addPart(hatGroup, brimGeo, palette.hat, 'med', 'spyHatBrim');

  const crownGeo = createLatheMeshGeometry(
    'arkasha_hat_crown',
    [
      [p.headWidth * 0.46, 0],
      [p.headWidth * 0.42, 0.34],
      [0, 0.36]
    ],
    20
  );
  const crown = ctx.addPart(hatGroup, crownGeo, palette.hat, 'med', 'spyHatCrown');
  crown.position.y = 0.04;

  // Radio-transmitter backpack with spring-animated whip antenna
  const radioGeo = createBeveledBoxGeometry(0.56, 0.62, 0.28, 0.06, 3);
  const radio = ctx.addPart(rig.chest, radioGeo, palette.dark, 'med', 'radioBackpack');
  radio.position.set(0, 0.04, -p.chestDepth * 0.58);

  const antPivot = new THREE.Group();
  antPivot.name = 'antennaSpringPivot';
  antPivot.position.set(0.18, 0.34, -p.chestDepth * 0.6);
  rig.chest.add(antPivot);

  const antRodGeo = createTaperedCapsuleGeometry(0.022, 0.036, 0.72, 10, 4, 'bottom');
  ctx.addPart(antPivot, antRodGeo, palette.metal, 'thin', 'radioAntenna');

  const beaconGeo = createSmoothSphereGeometry(0.08, 10, 10);
  const beacon = ctx.addPart(antPivot, beaconGeo, neonMat, 'thin', 'antennaBeacon');
  beacon.position.y = 0.74;

  rig.springChains.push({
    pivot: antPivot,
    restRotX: -0.1,
    restRotZ: -0.05,
    stiffness: 115,
    damping: 5.2,
    maxAngle: 0.72,
    gravityBias: -0.08,
    velX: 0,
    velZ: 0,
    curX: -0.1,
    curZ: -0.05
  });

  // Tesla coil discharge wand
  const w = rig.weaponGroup;
  const wandGeo = createTaperedCapsuleGeometry(0.075, 0.06, 0.85, 12, 4, 'bottom');
  const wand = ctx.addPart(w, wandGeo, palette.dark, 'med', 'teslaWand');
  wand.rotation.x = Math.PI * 0.5;
  wand.position.set(0, 0.02, 0.02);

  const ringGeo = createSmoothTorusGeometry(0.15, 0.036, 8, 16);
  for (let i = 0; i < 3; i++) {
    const ring = ctx.addPart(w, ringGeo, palette.metal, 'thin', `teslaRing_${i}`);
    ring.position.set(0, 0.02, 0.38 + i * 0.19);
  }

  const orbGeo = createSmoothSphereGeometry(0.14, 14, 12);
  const orb = ctx.addPart(w, orbGeo, neonMat, 'thin', 'teslaOrb');
  orb.position.set(0, 0.02, 0.94);

  rig.muzzlePoint.position.set(0, 0.02, 1.06);
}

const DESIGN_MAP: Record<string, (ctx: VisualBuildContext) => void> = {
  kolyan: decorateKolyan,
  mishanya: decorateMishanya,
  senya: decorateSenya,
  don: decorateDon,
  vasya: decorateVasya,
  zurab: decorateZurab,
  lyuska: decorateLyuska,
  fedya: decorateFedya,
  zhora: decorateZhora,
  arkasha: decorateArkasha
};

export function decorateBrawlerCharacter(ctx: VisualBuildContext): void {
  const fn = DESIGN_MAP[ctx.rig.brawlerId];
  if (fn) fn(ctx);
}
