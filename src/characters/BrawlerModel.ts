import * as THREE from 'three';
import { attachOutline, createToonMaterial } from '../rendering/ToonMaterials';
import { computeSmoothOutlineNormals } from './StylizedMeshUtil';

/**
 * Stylized toon-shaded lobby podium with HDR emissive ring (triggers Selective Bloom).
 */
export function createLobbyPodium(colorHex = 0x38bdf8): THREE.Group {
  const group = new THREE.Group();

  const stepGeo = computeSmoothOutlineNormals(new THREE.CylinderGeometry(2.65, 2.95, 0.24, 48));
  const step = new THREE.Mesh(
    stepGeo,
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
