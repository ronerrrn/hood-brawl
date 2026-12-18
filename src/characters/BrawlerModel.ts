import * as THREE from 'three';
import { BRAWLERS, getBrawlerSkin, type BrawlerId } from '../data';
import {
  attachOutline,
  createContactShadow,
  createToonMaterial
} from '../rendering/ToonMaterials';

export interface BrawlerModelRig {
  group: THREE.Group;
  body: THREE.Mesh;
  footL: THREE.Group;
  footR: THREE.Group;
  handsGroup: THREE.Group;
  weapon: THREE.Group | null;
  contactShadow: THREE.Mesh;
}

/**
 * Builds stylized 3D toon models for all 10 brawlers with inverted-hull outlines,
 * optional skin emissive glow (for Selective Bloom), and blob contact shadows.
 */
export function createBrawlerModel(id: BrawlerId, skinId = 'default'): BrawlerModelRig {
  const group = new THREE.Group();
  const config = BRAWLERS[id];
  const skin = getBrawlerSkin(id, skinId);

  const toon = (
    color: number,
    opts: {
      emissiveColor?: number;
      emissiveIntensity?: number;
      specularStrength?: number;
      specularPower?: number;
      rimColor?: number;
      rimStrength?: number;
      opacity?: number;
    } = {}
  ): THREE.ShaderMaterial =>
    createToonMaterial({
      color,
      emissiveColor: opts.emissiveColor ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0.0,
      specularStrength: opts.specularStrength ?? 0.36,
      specularPower: opts.specularPower,
      rimColor: opts.rimColor,
      rimStrength: opts.rimStrength ?? 0.42,
      opacity: opts.opacity ?? 1.0,
      transparent: opts.opacity !== undefined && opts.opacity < 1.0
    });

  const skinMat = toon(0xffd2a6, { specularStrength: 0.14, rimStrength: 0.28 });
  const eyeWhiteMat = toon(0xffffff, { specularStrength: 0.55, rimStrength: 0.1 });
  const eyePupilMat = toon(0x0f172a, { specularStrength: 0.65, rimStrength: 0.05 });
  const darkMat = toon(0x1e293b, { specularStrength: 0.38, rimStrength: 0.32 });
  const goldMat = toon(0xfbbf24, { specularStrength: 0.72, specularPower: 64, emissiveColor: 0xf59e0b, emissiveIntensity: 0.22 });
  const silverMat = toon(0xe2e8f0, { specularStrength: 0.75, specularPower: 64 });

  const hasGlow = Boolean(skin.glow);
  const bodyMat = toon(skin.body, {
    emissiveColor: skin.glow ?? 0x000000,
    emissiveIntensity: hasGlow ? 0.45 : 0.0,
    rimColor: skin.glow ?? config.color,
    rimStrength: hasGlow ? 0.62 : 0.42
  });
  const shoeMat = toon(skin.shoe || 0xffffff);
  const soleMat = toon(0x0f172a, { specularStrength: 0.1 });

  // 1. Body + Inverted-Hull Outline
  const bodyGeo = new THREE.SphereGeometry(1.2, 24, 20);
  bodyGeo.scale(1, 0.95, 0.95);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 1.32;
  body.castShadow = true;
  body.receiveShadow = true;
  attachOutline(body, { color: 0x10182b, thickness: 0.068, distanceCompensation: 0.72 });
  group.add(body);

  // 2. Shoes
  const createShoe = (side: number): THREE.Group => {
    const shoeGrp = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.72), shoeMat);
    upper.position.set(0, 0.2, 0.08);
    upper.castShadow = true;
    attachOutline(upper, { color: 0x10182b, thickness: 0.032 });
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.78), soleMat);
    sole.position.set(0, 0.05, 0.08);
    shoeGrp.add(upper, sole);
    shoeGrp.position.set(side * 0.56, 0, 0.12);
    return shoeGrp;
  };
  const footL = createShoe(-1);
  const footR = createShoe(1);
  group.add(footL, footR);

  // 3. Face
  const faceGeo = new THREE.SphereGeometry(0.75, 16, 14);
  faceGeo.scale(1.1, 0.9, 0.5);
  const face = new THREE.Mesh(faceGeo, skinMat);
  face.position.set(0, 1.32, 0.92);
  group.add(face);

  // 4. Eyes & unique facial accessories
  if (id === 'mishanya') {
    const glasses = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.25), darkMat);
    glasses.position.set(0, 1.52, 1.15);
    glasses.castShadow = true;
    attachOutline(glasses, { thickness: 0.03 });
    group.add(glasses);

    const rimMat = toon(skin.hat || 0xfbbf24, { specularStrength: 0.65 });
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.5, 0.1), rimMat);
    rim.position.set(0, 1.52, 1.12);
    group.add(rim);

    const chainGeo = new THREE.TorusGeometry(0.85, 0.14, 10, 24);
    chainGeo.scale(1, 0.4, 1);
    const chain = new THREE.Mesh(chainGeo, goldMat);
    chain.position.set(0, 0.82, 0.45);
    chain.rotation.x = Math.PI * 0.25;
    group.add(chain);

    const med = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16), goldMat);
    med.position.set(0, 0.47, 1.1);
    med.rotation.x = Math.PI * 0.5;
    group.add(med);
  } else if (id === 'senya') {
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.35), toon(skin.hat || 0x1e293b));
    mask.position.set(0, 1.12, 1.1);
    group.add(mask);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.1), eyePupilMat);
      eye.position.set(side * 0.32, 1.52, 1.18);
      eye.rotation.z = side * 0.18;
      group.add(eye);
    }
  } else if (id === 'don') {
    for (const side of [-1, 1]) {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), eyeWhiteMat);
      eyeW.position.set(side * 0.32, 1.49, 1.18);
      group.add(eyeW);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), eyePupilMat);
      pupil.position.set(side * 0.32, 1.49, 1.34);
      group.add(pupil);
    }

    const monocleRim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 16), goldMat);
    monocleRim.position.set(0.32, 1.49, 1.28);
    group.add(monocleRim);

    const bowGeo = new THREE.ConeGeometry(0.28, 0.35, 4);
    const bowMat = toon(skin.accent || 0xef4444);
    const bowL = new THREE.Mesh(bowGeo, bowMat);
    bowL.rotation.z = Math.PI * 0.5;
    bowL.position.set(-0.2, 0.67, 1.1);
    const bowR = new THREE.Mesh(bowGeo, bowMat);
    bowR.rotation.z = -Math.PI * 0.5;
    bowR.position.set(0.2, 0.67, 1.1);
    group.add(bowL, bowR);
  } else if (id === 'zurab') {
    for (const side of [-1, 1]) {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), eyeWhiteMat);
      eyeW.position.set(side * 0.32, 1.52, 1.18);
      group.add(eyeW);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), eyePupilMat);
      pupil.position.set(side * 0.32, 1.52, 1.34);
      group.add(pupil);
    }
    const mustache = new THREE.Mesh(
      new THREE.TorusGeometry(0.35, 0.12, 8, 16, Math.PI * 0.85),
      toon(skin.hat || 0x1e293b)
    );
    mustache.position.set(0, 1.22, 1.25);
    mustache.rotation.z = Math.PI;
    group.add(mustache);

    const stripeMat = toon(skin.accent || 0xffffff);
    for (let s = 0; s < 3; s++) {
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(1.21, 0.08, 8, 24), stripeMat);
      stripe.position.set(0, 0.77 + s * 0.32, 0);
      stripe.rotation.x = Math.PI * 0.5;
      group.add(stripe);
    }
  } else if (id === 'fedya') {
    for (const side of [-1, 1]) {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), eyeWhiteMat);
      eyeW.position.set(side * 0.32, 1.49, 1.18);
      group.add(eyeW);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), toon(0x047857));
      pupil.position.set(side * 0.32, 1.49, 1.34);
      group.add(pupil);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 16), silverMat);
      rim.position.set(side * 0.32, 1.49, 1.28);
      group.add(rim);
    }

    const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 16), silverMat);
    mirror.position.set(0, 2.12, 1.18);
    mirror.rotation.x = Math.PI * 0.45;
    group.add(mirror);

    const band = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.06, 8, 24), darkMat);
    band.position.set(0, 2.07, 0);
    band.rotation.x = Math.PI * 0.5;
    group.add(band);
  } else if (id === 'lyuska') {
    const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 14), eyeWhiteMat);
    eyeW.position.set(-0.32, 1.51, 1.18);
    group.add(eyeW);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), toon(0xdb2777));
    pupil.position.set(-0.32, 1.51, 1.36);
    group.add(pupil);

    const wink = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 12, Math.PI), darkMat);
    wink.position.set(0.32, 1.49, 1.24);
    wink.rotation.x = Math.PI * 0.8;
    group.add(wink);

    const lips = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), toon(0xef4444));
    lips.scale.set(1.5, 0.8, 0.6);
    lips.position.set(0, 1.19, 1.26);
    group.add(lips);
  } else if (id === 'zhora') {
    for (const side of [-1, 1]) {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), eyeWhiteMat);
      eyeW.position.set(side * 0.32, 1.49, 1.18);
      group.add(eyeW);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), eyePupilMat);
      pupil.position.set(side * 0.32, 1.49, 1.34);
      group.add(pupil);
    }
    const stache = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.18), darkMat);
    stache.position.set(0, 1.23, 1.26);
    group.add(stache);
  } else if (id === 'arkasha') {
    const spyGlasses = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 0.2), darkMat);
    spyGlasses.position.set(0, 1.53, 1.2);
    group.add(spyGlasses);

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.2, 0.6, 18, 1, true, Math.PI * 0.3, Math.PI * 1.4),
      toon(skin.accent || 0x312e81)
    );
    collar.position.set(0, 1.17, 0);
    group.add(collar);
  } else if (id === 'vasya') {
    for (const side of [-1, 1]) {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), eyeWhiteMat);
      eyeW.position.set(side * 0.32, 1.49, 1.18);
      group.add(eyeW);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), eyePupilMat);
      pupil.position.set(side * 0.32, 1.49, 1.34);
      group.add(pupil);
    }
    const hair = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 6), toon(0xb45309));
    hair.position.set(0, 2.17, 1.05);
    hair.rotation.x = Math.PI * 0.35;
    group.add(hair);
  } else {
    for (const side of [-1, 1]) {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 14), eyeWhiteMat);
      eyeW.position.set(side * 0.34, 1.49, 1.16);
      group.add(eyeW);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), toon(0x0284c7));
      pupil.position.set(side * 0.34, 1.49, 1.35);
      group.add(pupil);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeWhiteMat);
      glint.position.set(side * 0.34 + 0.04, 1.53, 1.43);
      group.add(glint);
    }
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 12, Math.PI), darkMat);
    smile.position.set(0, 1.19, 1.25);
    smile.rotation.x = Math.PI * 0.9;
    group.add(smile);
  }

  // 5. Headgear
  if (id === 'kolyan') {
    const capMat = toon(skin.hat || 0xef4444);
    const capTop = new THREE.Mesh(new THREE.SphereGeometry(1.22, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), capMat);
    capTop.position.set(0, 1.42, 0);
    attachOutline(capTop, { thickness: 0.045 });
    group.add(capTop);

    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.15, 0.08, 16, 1, false, Math.PI * 0.7, Math.PI * 0.6),
      toon(skin.hat || 0xb91c1c)
    );
    visor.position.set(0, 2.12, 0.15);
    visor.rotation.x = -Math.PI * 0.18;
    group.add(visor);
  } else if (id === 'don') {
    const hatMat = toon(skin.hat || 0x0f172a);
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.08, 24), hatMat);
    hatBrim.position.set(0, 2.22, 0);
    hatBrim.rotation.x = -0.08;
    attachOutline(hatBrim, { thickness: 0.036 });
    group.add(hatBrim);

    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.85, 20), hatMat);
    hatCrown.position.set(0, 2.65, 0);
    hatCrown.rotation.x = -0.08;
    attachOutline(hatCrown, { thickness: 0.045 });
    group.add(hatCrown);

    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.22, 0.18, 20), toon(skin.accent || 0xef4444));
    ribbon.position.set(0, 2.37, 0);
    ribbon.rotation.x = -0.08;
    group.add(ribbon);
  } else if (id === 'senya') {
    const beanie = new THREE.Mesh(
      new THREE.SphereGeometry(1.24, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      toon(skin.hat || 0x1e293b)
    );
    beanie.position.set(0, 1.39, 0);
    attachOutline(beanie, { thickness: 0.045 });
    group.add(beanie);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.15, 10, 24), toon(skin.accent || 0x334155));
    rim.position.set(0, 1.89, 0);
    rim.rotation.x = Math.PI * 0.5;
    group.add(rim);
  } else if (id === 'vasya') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.25, 0.5, 18), toon(skin.hat || 0x0e7490));
    cap.position.set(0, 2.17, 0);
    attachOutline(cap, { thickness: 0.04 });
    group.add(cap);

    const capVisor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.65), toon(skin.accent || 0x155e75));
    capVisor.position.set(0, 2.12, 1.15);
    capVisor.rotation.x = 0.12;
    group.add(capVisor);
  } else if (id === 'fedya') {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.18, 0.75, 18), toon(skin.hat || 0xffffff));
    cap.position.set(0, 2.37, 0);
    attachOutline(cap, { thickness: 0.042 });
    group.add(cap);

    const crossMat = toon(skin.accent || 0xef4444, { emissiveColor: skin.accent || 0xef4444, emissiveIntensity: 0.35 });
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.08), crossMat);
    crossH.position.set(0, 2.37, 1.14);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.08), crossMat);
    crossV.position.set(0, 2.37, 1.14);
    group.add(crossH, crossV);
  } else if (id === 'zhora') {
    const capAeroMat = toon(skin.hat || 0x1e293b);
    const aeroBrim = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.0, 0.14, 24), capAeroMat);
    aeroBrim.position.set(0, 2.25, 0);
    aeroBrim.rotation.x = 0.08;
    attachOutline(aeroBrim, { thickness: 0.036 });
    group.add(aeroBrim);

    const aeroTop = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.25, 0.45, 18), capAeroMat);
    aeroTop.position.set(0, 2.49, 0);
    group.add(aeroTop);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.7), toon(skin.accent || 0x0f172a));
    visor.position.set(0, 2.17, 1.25);
    visor.rotation.x = 0.15;
    group.add(visor);
  } else if (id === 'lyuska') {
    const mohawkMat = toon(skin.hat || 0xa855f7, { emissiveColor: skin.hat || 0xa855f7, emissiveIntensity: 0.25 });
    for (let m = 0; m < 5; m++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.75 - m * 0.08, 8), mohawkMat);
      spike.position.set(0, 2.17 + (4 - m) * 0.08, 0.8 - m * 0.4);
      spike.rotation.x = -0.15 + m * 0.1;
      attachOutline(spike, { thickness: 0.03 });
      group.add(spike);
    }
  } else if (id === 'arkasha') {
    const spyHatMat = toon(skin.hat || 0x1e1b4b);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.08, 20), spyHatMat);
    brim.position.set(0, 2.17, 0);
    brim.rotation.x = 0.1;
    attachOutline(brim, { thickness: 0.035 });
    group.add(brim);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.7, 18), spyHatMat);
    crown.position.set(0, 2.52, 0);
    crown.rotation.x = 0.1;
    group.add(crown);
  }

  // 6. Hands & Signature Weapon (with Selective Bloom accents)
  const handsGroup = new THREE.Group();
  handsGroup.name = 'hands';

  for (const side of [-1, 1]) {
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), skinMat);
    hand.position.set(side * 1.3, 0.97, 0.5);
    hand.castShadow = true;
    attachOutline(hand, { thickness: 0.03 });
    handsGroup.add(hand);
  }

  const weapon = buildWeapon(id, skin.accent, { darkMat, goldMat, silverMat, toon });
  weapon.position.set(0.65, 0.97, 0.6);
  weapon.name = 'weapon';
  handsGroup.add(weapon);
  group.add(handsGroup);

  // 7. Blob Contact Shadow (enabled automatically on Low preset)
  const contactShadow = createContactShadow(1.45);
  group.add(contactShadow);

  group.userData = {
    body,
    footL,
    footR,
    handsGroup,
    weapon,
    contactShadow
  };

  return { group, body, footL, footR, handsGroup, weapon, contactShadow };
}

function buildWeapon(
  id: BrawlerId,
  accentColor: number,
  mats: {
    darkMat: THREE.ShaderMaterial;
    goldMat: THREE.ShaderMaterial;
    silverMat: THREE.ShaderMaterial;
    toon: (color: number, opts?: { emissiveColor?: number; emissiveIntensity?: number; opacity?: number }) => THREE.ShaderMaterial;
  }
): THREE.Group {
  const weapon = new THREE.Group();
  const { darkMat, goldMat, silverMat, toon } = mats;

  if (id === 'mishanya') {
    const barrelMat = toon(0x334155);
    const woodMat = toon(0x78350f);
    for (const offset of [-0.12, 0.12]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.6, 12), barrelMat);
      barrel.rotation.x = Math.PI * 0.5;
      barrel.position.set(offset, 0, 0.8);
      attachOutline(barrel, { thickness: 0.025 });
      weapon.add(barrel);
    }
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.4, 0.8), woodMat);
    stock.position.set(0, -0.1, 0);
    weapon.add(stock);
  } else if (id === 'don') {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 1.8, 16), toon(0xef4444));
    tube.rotation.x = Math.PI * 0.5;
    tube.position.set(0, 0, 0.8);
    attachOutline(tube, { thickness: 0.03 });
    weapon.add(tube);

    const noseCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.34, 0.6, 16),
      toon(0xfacc15, { emissiveColor: 0xf59e0b, emissiveIntensity: 1.35 })
    );
    noseCone.rotation.x = Math.PI * 0.5;
    noseCone.position.set(0, 0, 1.85);
    weapon.add(noseCone);
  } else if (id === 'senya') {
    const coinGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 14);
    const coinMat = toon(0xfacc15, { emissiveColor: 0xf59e0b, emissiveIntensity: 1.25 });
    for (let i = 0; i < 3; i++) {
      const coin = new THREE.Mesh(coinGeo, coinMat);
      coin.position.set((i - 1) * 0.28, 0, 0.8);
      coin.rotation.x = Math.PI * 0.35;
      weapon.add(coin);
    }
  } else if (id === 'vasya') {
    const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.7, 16), silverMat);
    kettle.position.set(0, 0, 0.6);
    attachOutline(kettle, { thickness: 0.03 });
    weapon.add(kettle);

    const spout = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 10), silverMat);
    spout.position.set(0, 0.25, 0.95);
    spout.rotation.x = Math.PI * 0.35;
    weapon.add(spout);

    const coilMat = toon(0xf97316, { emissiveColor: 0xf97316, emissiveIntensity: 1.65 });
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 8, 16), coilMat);
    coil.position.set(0, 0.45, 0.6);
    weapon.add(coil);
  } else if (id === 'zurab') {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.7, 12), silverMat);
    bar.rotation.x = Math.PI * 0.45;
    bar.position.set(0, 0, 0.8);
    attachOutline(bar, { thickness: 0.025 });
    weapon.add(bar);

    const claw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.35), silverMat);
    claw.position.set(0, 0.6, 1.5);
    claw.rotation.x = -Math.PI * 0.3;
    weapon.add(claw);
  } else if (id === 'lyuska') {
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.8), darkMat);
    handle.position.set(0, 0, 0.5);
    weapon.add(handle);

    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.32, 1.1),
      toon(0xfce7f3, { emissiveColor: 0xec4899, emissiveIntensity: 1.3 })
    );
    blade.position.set(0, 0.05, 1.2);
    weapon.add(blade);
  } else if (id === 'fedya') {
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 1.2, 14),
      toon(0x10b981, { emissiveColor: 0x34d399, emissiveIntensity: 1.45 })
    );
    glass.rotation.x = Math.PI * 0.5;
    glass.position.set(0, 0, 0.8);
    weapon.add(glass);

    const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 10), silverMat);
    plunger.rotation.x = Math.PI * 0.5;
    plunger.position.set(0, 0, 0.1);
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), silverMat);
    needle.rotation.x = Math.PI * 0.5;
    needle.position.set(0, 0, 1.6);
    weapon.add(plunger, needle);
  } else if (id === 'zhora') {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.2, 12, 20), darkMat);
    tire.rotation.y = Math.PI * 0.2;
    tire.position.set(0, 0, 0.7);
    attachOutline(tire, { thickness: 0.03 });
    weapon.add(tire);

    const rimAccent = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 14), goldMat);
    rimAccent.rotation.y = Math.PI * 0.2;
    rimAccent.position.set(0, 0, 0.7);
    weapon.add(rimAccent);
  } else if (id === 'arkasha') {
    const radio = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.55, 0.25), darkMat);
    radio.position.set(0, 0.1, 0.6);
    weapon.add(radio);

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8), silverMat);
    antenna.position.set(0.1, 0.85, 0.6);
    weapon.add(antenna);

    const ledMat = toon(0xef4444, { emissiveColor: 0x38bdf8, emissiveIntensity: 2.2 });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), ledMat);
    led.position.set(0.1, 1.5, 0.6);
    weapon.add(led);
  } else {
    const gunMat = toon(accentColor || 0x0284c7);
    const bodyPart = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.5, 0.9), gunMat);
    bodyPart.position.set(0, 0, 0.5);
    attachOutline(bodyPart, { thickness: 0.025 });
    weapon.add(bodyPart);

    const muzzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.7, 12),
      toon(0xfacc15, { emissiveColor: 0xf59e0b, emissiveIntensity: 1.25 })
    );
    muzzle.rotation.x = Math.PI * 0.5;
    muzzle.position.set(0, 0.08, 1.1);
    weapon.add(muzzle);
  }

  return weapon;
}

/**
 * Stylized toon-shaded lobby podium with HDR emissive ring (triggers Selective Bloom).
 */
export function createLobbyPodium(colorHex = 0x38bdf8): THREE.Group {
  const group = new THREE.Group();

  const step = new THREE.Mesh(
    new THREE.CylinderGeometry(2.65, 2.95, 0.24, 48),
    createToonMaterial({ color: 0x0f172a, specularStrength: 0.45 })
  );
  step.position.y = -0.36;
  step.receiveShadow = true;
  attachOutline(step, { thickness: 0.035 });
  group.add(step);

  const trim = new THREE.Mesh(
    new THREE.CylinderGeometry(2.58, 2.66, 0.06, 48),
    createToonMaterial({ color: 0x334155, specularStrength: 0.65 })
  );
  trim.position.y = -0.22;
  group.add(trim);

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(2.26, 2.52, 0.34, 48),
    createToonMaterial({ color: 0x1e293b, specularStrength: 0.5 })
  );
  base.position.y = -0.14;
  base.receiveShadow = true;
  group.add(base);

  const topDisk = new THREE.Mesh(
    new THREE.CylinderGeometry(2.14, 2.14, 0.02, 48),
    createToonMaterial({ color: 0x0f172a, specularStrength: 0.35 })
  );
  topDisk.position.y = 0.025;
  topDisk.receiveShadow = true;
  group.add(topDisk);

  const ringMat = createToonMaterial({
    color: colorHex,
    emissiveColor: colorHex,
    emissiveIntensity: 2.1
  });
  ringMat.userData.isPodiumAccent = true;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.24, 0.075, 16, 64), ringMat);
  ring.name = 'podiumRing';
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = 0.04;
  group.add(ring);

  const holoGroup = new THREE.Group();
  holoGroup.name = 'podiumHoloRing';
  const segMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide
  });
  segMat.userData.isPodiumAccent = true;
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(new THREE.RingGeometry(2.48, 2.58, 12, 1, 0, Math.PI * 0.22), segMat);
    seg.rotation.x = -Math.PI * 0.5;
    seg.rotation.z = (i * Math.PI) / 3;
    holoGroup.add(seg);
  }
  holoGroup.position.y = 0.06;
  group.add(holoGroup);

  const auraMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  auraMat.userData.isPodiumAccent = true;
  const aura = new THREE.Mesh(new THREE.CylinderGeometry(2.18, 2.24, 0.72, 48, 1, true), auraMat);
  aura.name = 'podiumAura';
  aura.position.y = 0.38;
  group.add(aura);

  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.78 : 0.34;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const sx = Math.cos(angle) * r;
    const sy = Math.sin(angle) * r;
    if (i === 0) starShape.moveTo(sx, sy);
    else starShape.lineTo(sx, sy);
  }
  starShape.closePath();

  const star = new THREE.Mesh(
    new THREE.ShapeGeometry(starShape),
    createToonMaterial({
      color: 0xfacc15,
      emissiveColor: 0xf59e0b,
      emissiveIntensity: 1.35
    })
  );
  star.rotation.x = -Math.PI * 0.5;
  star.position.y = 0.038;
  group.add(star);

  return group;
}

export function updatePodiumAccentColor(podium: THREE.Group, colorHex: number): void {
  podium.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m.userData.isPodiumAccent) continue;
      if (m instanceof THREE.ShaderMaterial) {
        (m.uniforms.uBaseColor.value as THREE.Color).setHex(colorHex);
        (m.uniforms.uEmissiveColor.value as THREE.Color).setHex(colorHex);
      } else if (m instanceof THREE.MeshBasicMaterial) {
        m.color.setHex(colorHex);
      }
    }
  });
}
