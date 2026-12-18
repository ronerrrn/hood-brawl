import * as THREE from 'three';

export type GeometryPivot = 'center' | 'bottom' | 'top';

export interface StylizedTorsoOptions {
  shoulderWidth: number;
  waistWidth: number;
  chestDepth: number;
  waistDepth: number;
  height: number;
  chestBulge?: number;
  bellyBulge?: number;
  radialSegments?: number;
  heightSegments?: number;
}

export interface StylizedHeadOptions {
  width: number;
  height: number;
  depth: number;
  jawTaper?: number;
  chinOffset?: number;
  radialSegments?: number;
  heightSegments?: number;
}

const geometryCache = new Map<string, THREE.BufferGeometry>();

const _va = new THREE.Vector3();
const _vb = new THREE.Vector3();
const _vc = new THREE.Vector3();
const _e1 = new THREE.Vector3();
const _e2 = new THREE.Vector3();
const _fn = new THREE.Vector3();
const _dirA = new THREE.Vector3();
const _dirB = new THREE.Vector3();

function quantizeKey(x: number, y: number, z: number): string {
  return `${Math.round(x * 1000)}_${Math.round(y * 1000)}_${Math.round(z * 1000)}`;
}

function triangleAngleWeight(p: THREE.Vector3, q: THREE.Vector3, r: THREE.Vector3): number {
  _dirA.subVectors(q, p);
  _dirB.subVectors(r, p);
  const lenA = _dirA.length();
  const lenB = _dirB.length();
  if (lenA < 1e-7 || lenB < 1e-7) return 0;
  const cosAngle = THREE.MathUtils.clamp(_dirA.dot(_dirB) / (lenA * lenB), -1, 1);
  return Math.acos(cosAngle);
}

/**
 * Computes angle-weighted averaged vertex normals grouped by spatial vertex position
 * and stores them in `aSmoothNormal` so inverted-hull outlines never split on hard edges or UV seams.
 */
export function computeSmoothOutlineNormals(geometry: THREE.BufferGeometry): THREE.BufferGeometry {
  const posAttr = geometry.getAttribute('position');
  if (!posAttr) return geometry;

  if (!geometry.getAttribute('normal')) {
    geometry.computeVertexNormals();
  }

  const count = posAttr.count;
  const indexAttr = geometry.getIndex();
  const accum = new Map<string, THREE.Vector3>();
  const keys = new Array<string>(count);

  for (let i = 0; i < count; i++) {
    const key = quantizeKey(posAttr.getX(i), posAttr.getY(i), posAttr.getZ(i));
    keys[i] = key;
    if (!accum.has(key)) {
      accum.set(key, new THREE.Vector3());
    }
  }

  const triCount = indexAttr ? Math.floor(indexAttr.count / 3) : Math.floor(count / 3);
  for (let t = 0; t < triCount; t++) {
    const i0 = indexAttr ? indexAttr.getX(t * 3) : t * 3;
    const i1 = indexAttr ? indexAttr.getX(t * 3 + 1) : t * 3 + 1;
    const i2 = indexAttr ? indexAttr.getX(t * 3 + 2) : t * 3 + 2;

    _va.fromBufferAttribute(posAttr, i0);
    _vb.fromBufferAttribute(posAttr, i1);
    _vc.fromBufferAttribute(posAttr, i2);

    _e1.subVectors(_vb, _va);
    _e2.subVectors(_vc, _va);
    _fn.crossVectors(_e1, _e2);
    const fnLen = _fn.length();
    if (fnLen < 1e-9) continue;
    _fn.divideScalar(fnLen);

    const w0 = triangleAngleWeight(_va, _vb, _vc);
    const w1 = triangleAngleWeight(_vb, _vc, _va);
    const w2 = triangleAngleWeight(_vc, _va, _vb);

    accum.get(keys[i0])!.addScaledVector(_fn, w0);
    accum.get(keys[i1])!.addScaledVector(_fn, w1);
    accum.get(keys[i2])!.addScaledVector(_fn, w2);
  }

  const normAttr = geometry.getAttribute('normal');
  const smoothArray = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const sum = accum.get(keys[i])!;
    if (sum.lengthSq() > 1e-10) {
      _fn.copy(sum).normalize();
    } else if (normAttr) {
      _fn.fromBufferAttribute(normAttr, i).normalize();
    } else {
      _fn.set(0, 1, 0);
    }
    smoothArray[i * 3] = _fn.x;
    smoothArray[i * 3 + 1] = _fn.y;
    smoothArray[i * 3 + 2] = _fn.z;
  }

  geometry.setAttribute('aSmoothNormal', new THREE.BufferAttribute(smoothArray, 3));
  return geometry;
}

/**
 * Returns a shared cached BufferGeometry with `aSmoothNormal` precomputed.
 */
export function getCachedGeometry(key: string, factory: () => THREE.BufferGeometry): THREE.BufferGeometry {
  const existing = geometryCache.get(key);
  if (existing) return existing;
  const geo = computeSmoothOutlineNormals(factory());
  geometryCache.set(key, geo);
  return geo;
}

export function clearGeometryCache(): void {
  for (const geo of geometryCache.values()) {
    geo.dispose();
  }
  geometryCache.clear();
}

function applyPivot(geo: THREE.BufferGeometry, pivot: GeometryPivot): THREE.BufferGeometry {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  if (!bb) return geo;
  const cx = (bb.min.x + bb.max.x) * 0.5;
  const cz = (bb.min.z + bb.max.z) * 0.5;
  let cy = (bb.min.y + bb.max.y) * 0.5;
  if (pivot === 'bottom') cy = bb.min.y;
  else if (pivot === 'top') cy = bb.max.y;
  geo.translate(-cx, -cy, -cz);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Rounded beveled box geometry with seamless averaged outline normals.
 */
export function createBeveledBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius = 0.08,
  smoothness = 3,
  pivot: GeometryPivot = 'center'
): THREE.BufferGeometry {
  const key = `bbox_${width.toFixed(3)}_${height.toFixed(3)}_${depth.toFixed(3)}_${radius.toFixed(3)}_${smoothness}_${pivot}`;
  return getCachedGeometry(key, () => {
    const bevel = Math.min(radius, width * 0.35, height * 0.35, depth * 0.35);
    const innerW = Math.max(0.01, width - bevel * 2);
    const innerH = Math.max(0.01, height - bevel * 2);
    const innerD = Math.max(0.01, depth - bevel * 2);
    const r = Math.min(bevel * 0.65, innerW * 0.45, innerH * 0.45);

    const hw = innerW * 0.5;
    const hh = innerH * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hh);
    shape.lineTo(hw - r, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
    shape.lineTo(hw, hh - r);
    shape.quadraticCurveTo(hw, hh, hw - r, hh);
    shape.lineTo(-hw + r, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
    shape.lineTo(-hw, -hh + r);
    shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: innerD,
      bevelEnabled: bevel > 0.002,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: smoothness,
      curveSegments: Math.max(2, smoothness)
    });
    return applyPivot(geo, pivot);
  });
}

/**
 * Tapered capsule with smooth spherical caps (great for upper/lower arms, thighs, shins).
 */
export function createTaperedCapsuleGeometry(
  radiusBottom: number,
  radiusTop: number,
  height: number,
  radialSegments = 16,
  capSegments = 6,
  pivot: GeometryPivot = 'center'
): THREE.BufferGeometry {
  const key = `tcap_${radiusBottom.toFixed(3)}_${radiusTop.toFixed(3)}_${height.toFixed(3)}_${radialSegments}_${capSegments}_${pivot}`;
  return getCachedGeometry(key, () => {
    const rb = Math.max(0.02, radiusBottom);
    const rt = Math.max(0.02, radiusTop);
    const bodyH = Math.max(0.02, height - rb - rt);
    const halfBody = bodyH * 0.5;

    const points: THREE.Vector2[] = [];
    for (let i = 0; i <= capSegments; i++) {
      const a = -Math.PI * 0.5 + (i / capSegments) * (Math.PI * 0.5);
      points.push(new THREE.Vector2(Math.max(0, Math.cos(a) * rb), -halfBody + Math.sin(a) * rb));
    }
    for (let i = 0; i <= capSegments; i++) {
      const a = (i / capSegments) * (Math.PI * 0.5);
      points.push(new THREE.Vector2(Math.max(0, Math.cos(a) * rt), halfBody + Math.sin(a) * rt));
    }

    const geo = new THREE.LatheGeometry(points, radialSegments);
    return applyPivot(geo, pivot);
  });
}

function buildLoftedClosedMesh(
  radialSegments: number,
  heightSegments: number,
  sampleRing: (t: number, phi: number, out: THREE.Vector3) => void
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const p = new THREE.Vector3();

  for (let row = 0; row <= heightSegments; row++) {
    const t = row / heightSegments;
    for (let col = 0; col <= radialSegments; col++) {
      const u = col / radialSegments;
      const phi = u * Math.PI * 2;
      sampleRing(t, phi, p);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, t);
    }
  }

  const stride = radialSegments + 1;
  for (let row = 0; row < heightSegments; row++) {
    for (let col = 0; col < radialSegments; col++) {
      const a = row * stride + col;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      if (row > 0) {
        indices.push(a, b, c);
      }
      if (row < heightSegments - 1) {
        indices.push(b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Closed sculpted humanoid torso extending from y = 0 (waist) to y = height (shoulders/collar).
 */
export function createStylizedTorsoGeometry(opts: StylizedTorsoOptions): THREE.BufferGeometry {
  const chestBulge = opts.chestBulge ?? 0.08;
  const bellyBulge = opts.bellyBulge ?? 0.04;
  const radialSegs = opts.radialSegments ?? 20;
  const heightSegs = opts.heightSegments ?? 14;
  const key = `torso_${opts.shoulderWidth.toFixed(3)}_${opts.waistWidth.toFixed(3)}_${opts.chestDepth.toFixed(3)}_${opts.waistDepth.toFixed(3)}_${opts.height.toFixed(3)}_${chestBulge.toFixed(2)}_${bellyBulge.toFixed(2)}`;

  return getCachedGeometry(key, () => {
    const halfShoulder = opts.shoulderWidth * 0.5;
    const halfWaist = opts.waistWidth * 0.5;
    const halfChestD = opts.chestDepth * 0.5;
    const halfWaistD = opts.waistDepth * 0.5;

    const geo = buildLoftedClosedMesh(radialSegs, heightSegs, (t, phi, out) => {
      // Smooth rounded end-cap envelope at bottom (t=0) and top (t=1)
      let capScale = 1;
      if (t < 0.14) {
        capScale = Math.sin((t / 0.14) * Math.PI * 0.5);
      } else if (t > 0.84) {
        capScale = Math.sin(((1 - t) / 0.16) * Math.PI * 0.5);
      }

      const blend = Math.pow(t, 0.72);
      const midSwell = Math.sin(t * Math.PI) * bellyBulge;
      const rx = THREE.MathUtils.lerp(halfWaist, halfShoulder, blend) * (1 + midSwell) * capScale;
      let rz = THREE.MathUtils.lerp(halfWaistD, halfChestD, blend) * (1 + midSwell) * capScale;

      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);
      // Forward is +Z => -sinPhi in (cos, -sin) param; add chest volume on +Z
      const forwardZ = -sinPhi;
      if (forwardZ > 0) {
        rz *= 1 + chestBulge * forwardZ * Math.sin(Math.min(1, t * 1.15) * Math.PI);
      }

      out.set(cosPhi * rx, t * opts.height, forwardZ * rz);
    });
    geo.computeBoundingSphere();
    return geo;
  });
}

/**
 * Sculpted stylized Brawl Stars / Fortnite character head (pivot at neck base y = 0, top at y = height).
 */
export function createStylizedHeadGeometry(opts: StylizedHeadOptions): THREE.BufferGeometry {
  const jawTaper = opts.jawTaper ?? 0.88;
  const chinOffset = opts.chinOffset ?? 0.04;
  const radialSegs = opts.radialSegments ?? 24;
  const heightSegs = opts.heightSegments ?? 16;
  const key = `head_${opts.width.toFixed(3)}_${opts.height.toFixed(3)}_${opts.depth.toFixed(3)}_${jawTaper.toFixed(2)}_${chinOffset.toFixed(2)}`;

  return getCachedGeometry(key, () => {
    const rxBase = opts.width * 0.5;
    const rzBase = opts.depth * 0.5;

    const geo = buildLoftedClosedMesh(radialSegs, heightSegs, (t, phi, out) => {
      const theta = t * Math.PI;
      const sinTheta = Math.sin(theta);
      // Slightly squarish hero jaw and plump cheeks
      const cheekBoost = 1 + 0.08 * Math.sin(Math.min(1, t * 1.4) * Math.PI);
      const taper = THREE.MathUtils.lerp(jawTaper, 1.0, Math.min(1, t * 1.7));
      const cosPhi = Math.cos(phi);
      const forwardZ = -Math.sin(phi);

      const x = cosPhi * rxBase * sinTheta * taper * cheekBoost;
      const z = forwardZ * rzBase * sinTheta * taper * cheekBoost + chinOffset * (1 - t) * sinTheta;
      const y = (1 - Math.cos(theta)) * 0.5 * opts.height;
      out.set(x, y, z);
    });
    geo.computeBoundingSphere();
    return geo;
  });
}

/**
 * Chunky stylized sneaker mesh (sole rests on y = 0, centered in X, forward toe toward +Z).
 */
export function createStylizedSneakerGeometry(length: number, width: number, height: number): THREE.BufferGeometry {
  const key = `sneaker_${length.toFixed(3)}_${width.toFixed(3)}_${height.toFixed(3)}`;
  return getCachedGeometry(key, () => {
    const bevel = Math.min(width * 0.22, height * 0.28, 0.08);
    const bodyW = Math.max(0.04, width - bevel * 2);
    const bodyH = Math.max(0.04, height - bevel * 2);
    const bodyL = Math.max(0.04, length - bevel * 2);

    // Side profile in XY (X = Z forward, Y = height up), then extruded along width
    const shape = new THREE.Shape();
    const hl = bodyL * 0.5;
    shape.moveTo(-hl, 0);
    shape.lineTo(hl, 0);
    shape.quadraticCurveTo(hl + bevel * 0.4, bodyH * 0.45, hl * 0.42, bodyH * 0.72);
    shape.lineTo(-hl * 0.12, bodyH);
    shape.lineTo(-hl, bodyH * 0.92);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: bodyW,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 6
    });
    // Currently X is length, Y is height, Z is width -> rotate -90 deg around Y so +X becomes +Z (forward)
    geo.rotateY(-Math.PI * 0.5);
    applyPivot(geo, 'bottom');
    // Shift slightly forward so ankle sits near heel/center
    geo.translate(0, 0, length * 0.12);
    geo.computeBoundingSphere();
    return geo;
  });
}

/**
 * Cached LatheGeometry with smooth averaged outline normals.
 */
export function createLatheMeshGeometry(
  key: string,
  points: ReadonlyArray<readonly [number, number]>,
  segments = 20,
  phiStart = 0,
  phiLength = Math.PI * 2,
  pivot: GeometryPivot = 'bottom'
): THREE.BufferGeometry {
  return getCachedGeometry(`lathe_${key}_${segments}_${pivot}`, () => {
    const vecPoints = points.map(([x, y]) => new THREE.Vector2(x, y));
    const geo = new THREE.LatheGeometry(vecPoints, segments, phiStart, phiLength);
    return applyPivot(geo, pivot);
  });
}

/**
 * Cached ExtrudeGeometry for blades, slingshot forks, crowbar claws, collars, and badges.
 */
export function createExtrudedWeaponGeometry(
  key: string,
  shapePoints: ReadonlyArray<readonly [number, number]>,
  depth: number,
  bevelSize = 0.025,
  bevelThickness = 0.025,
  bevelSegments = 2,
  pivot: GeometryPivot = 'center'
): THREE.BufferGeometry {
  return getCachedGeometry(`ext_${key}_${depth.toFixed(3)}_${pivot}`, () => {
    const shape = new THREE.Shape();
    shapePoints.forEach(([x, y], idx) => {
      if (idx === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.01, depth),
      bevelEnabled: bevelSize > 0.001,
      bevelSize,
      bevelThickness,
      bevelSegments,
      curveSegments: 6
    });
    return applyPivot(geo, pivot);
  });
}

export function createSmoothSphereGeometry(
  radius: number,
  widthSegments = 18,
  heightSegments = 14,
  scaleX = 1,
  scaleY = 1,
  scaleZ = 1
): THREE.BufferGeometry {
  const key = `sph_${radius.toFixed(3)}_${widthSegments}_${heightSegments}_${scaleX.toFixed(2)}_${scaleY.toFixed(2)}_${scaleZ.toFixed(2)}`;
  return getCachedGeometry(key, () => {
    const geo = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
    if (scaleX !== 1 || scaleY !== 1 || scaleZ !== 1) {
      geo.scale(scaleX, scaleY, scaleZ);
    }
    return geo;
  });
}

export function createSmoothCylinderGeometry(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  radialSegments = 16,
  openEnded = false,
  pivot: GeometryPivot = 'center',
  thetaStart = 0,
  thetaLength = Math.PI * 2
): THREE.BufferGeometry {
  const key = `cyl_${radiusTop.toFixed(3)}_${radiusBottom.toFixed(3)}_${height.toFixed(3)}_${radialSegments}_${openEnded}_${pivot}_${thetaStart.toFixed(2)}_${thetaLength.toFixed(2)}`;
  return getCachedGeometry(key, () => {
    const geo = new THREE.CylinderGeometry(
      radiusTop,
      radiusBottom,
      height,
      radialSegments,
      1,
      openEnded,
      thetaStart,
      thetaLength
    );
    return applyPivot(geo, pivot);
  });
}

export function createSmoothTorusGeometry(
  radius: number,
  tube: number,
  radialSegments = 10,
  tubularSegments = 20,
  arc = Math.PI * 2
): THREE.BufferGeometry {
  const key = `tor_${radius.toFixed(3)}_${tube.toFixed(3)}_${radialSegments}_${tubularSegments}_${arc.toFixed(2)}`;
  return getCachedGeometry(key, () => new THREE.TorusGeometry(radius, tube, radialSegments, tubularSegments, arc));
}

export function createSmoothConeGeometry(
  radius: number,
  height: number,
  radialSegments = 14,
  pivot: GeometryPivot = 'bottom'
): THREE.BufferGeometry {
  const key = `cone_${radius.toFixed(3)}_${height.toFixed(3)}_${radialSegments}_${pivot}`;
  return getCachedGeometry(key, () => {
    const geo = new THREE.ConeGeometry(radius, height, radialSegments);
    return applyPivot(geo, pivot);
  });
}
