import * as THREE from 'three';
import { BRAWLERS, type BoostPadKind } from '../data';
import { TextureFactory } from '../rendering/TextureFactory';
import { attachOutline, createToonMaterial, disposeObject3D } from '../rendering/ToonMaterials';

// =========================================================
// LOOT BOX 3D (2200 HP, BILLBOARD, SHAKE, DROPS POWER STAR)
// =========================================================
export class LootBox3D {
  readonly x: number;
  readonly z: number;
  readonly radius = 1.6;
  readonly maxHp = 2200;
  hp = 2200;
  isBroken = false;
  shakeTimer = 0;
  haloTimer = Math.random() * Math.PI * 2;

  readonly mesh: THREE.Group;
  private readonly mainBoxMat: THREE.ShaderMaterial;
  private readonly halo: THREE.Mesh;
  private readonly bbCanvas: HTMLCanvasElement;
  private readonly bbCtx: CanvasRenderingContext2D;
  private readonly bbTex: THREE.CanvasTexture;
  private lastBbHp = -1;

  constructor(scene: THREE.Scene, x: number, z: number) {
    this.x = x;
    this.z = z;

    const group = new THREE.Group();
    this.mainBoxMat = createToonMaterial({
      color: 0xffffff,
      map: TextureFactory.createCrateTexture(),
      specularStrength: 0.24,
      rimColor: 0xfde047,
      rimStrength: 0.42
    });
    const mainBox = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.7, 2.7), this.mainBoxMat);
    mainBox.castShadow = true;
    mainBox.receiveShadow = true;
    attachOutline(mainBox, { thickness: 0.05, color: 0x10182b });
    group.add(mainBox);

    const frameMat = createToonMaterial({ color: 0x1e293b, specularStrength: 0.6 });
    const cornerGeo = new THREE.BoxGeometry(0.32, 2.78, 0.32);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const bar = new THREE.Mesh(cornerGeo, frameMat);
        bar.position.set(sx * 1.28, 0, sz * 1.28);
        bar.userData.sharedGeo = true;
        bar.userData.sharedMat = true;
        group.add(bar);
      }
    }

    const starMat = createToonMaterial({
      color: 0xfacc15,
      emissiveColor: 0xf59e0b,
      emissiveIntensity: 1.35
    });
    const starGeo = new THREE.CylinderGeometry(0.7, 0.7, 0.14, 5);
    starGeo.rotateX(Math.PI * 0.5);
    for (const side of [-1, 1]) {
      const star = new THREE.Mesh(starGeo, starMat);
      star.position.set(0, 0, side * 1.38);
      star.userData.sharedGeo = true;
      star.userData.sharedMat = true;
      group.add(star);
    }

    this.halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.78, 0.09, 8, 20),
      createToonMaterial({
        color: 0xfde047,
        emissiveColor: 0xfacc15,
        emissiveIntensity: 1.65
      })
    );
    this.halo.rotation.x = Math.PI * 0.5;
    this.halo.position.y = 2.05;
    group.add(this.halo);

    // Health billboard
    this.bbCanvas = document.createElement('canvas');
    this.bbCanvas.width = 160;
    this.bbCanvas.height = 40;
    this.bbCtx = this.bbCanvas.getContext('2d')!;
    this.bbTex = new THREE.CanvasTexture(this.bbCanvas);
    this.bbTex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: this.bbTex, depthTest: false, toneMapped: false })
    );
    sprite.scale.set(2.8, 0.75, 1);
    sprite.position.y = 2.75;
    sprite.userData.disposeOwnMap = true;
    group.add(sprite);

    group.position.set(x, 1.35, z);
    this.mesh = group;
    this.updateBillboard(true);
    scene.add(this.mesh);
  }

  updateBillboard(force = false): void {
    const rounded = Math.round(this.hp);
    if (!force && this.lastBbHp === rounded) return;
    this.lastBbHp = rounded;

    const ctx = this.bbCtx;
    ctx.clearRect(0, 0, 160, 40);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(8, 8, 144, 24);

    const pct = Math.max(0, this.hp / this.maxHp);
    ctx.fillStyle = pct < 0.35 ? '#ef4444' : pct < 0.65 ? '#f59e0b' : '#22c55e';
    ctx.fillRect(10, 10, 140 * pct, 20);

    ctx.font = '900 14px "Russo One", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${rounded}`, 80, 25);
    this.bbTex.needsUpdate = true;
  }

  applyDamage(amount: number): boolean {
    if (this.isBroken) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.shakeTimer = 0.12;
    this.mainBoxMat.uniforms.uHitFlash.value = 0.9;
    this.updateBillboard();
    if (this.hp <= 0) {
      this.isBroken = true;
      this.mesh.visible = false;
      return true;
    }
    return false;
  }

  respawn(): void {
    this.isBroken = false;
    this.hp = this.maxHp;
    this.shakeTimer = 0;
    this.mainBoxMat.uniforms.uHitFlash.value = 0;
    this.mesh.rotation.y = 0;
    this.mesh.visible = true;
    this.updateBillboard(true);
  }

  update(dt: number): void {
    if (this.isBroken) return;
    this.haloTimer += dt * 3;
    this.halo.rotation.z += dt * 2.1;
    this.halo.position.y = 2.05 + Math.sin(this.haloTimer) * 0.12;

    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      this.mesh.rotation.y = (Math.random() - 0.5) * 0.28;
      if (this.shakeTimer <= 0) {
        this.mesh.rotation.y = 0;
        this.mainBoxMat.uniforms.uHitFlash.value = 0;
      }
    }
  }

  dispose(scene: THREE.Scene): void {
    scene.remove(this.mesh);
    disposeObject3D(this.mesh);
  }
}

// =========================================================
// POWER STAR 3D (+400 HP & +8% DAMAGE)
// =========================================================
export class PowerStar3D {
  readonly mesh: THREE.Group;
  private timer = Math.random() * Math.PI * 2;

  constructor(scene: THREE.Scene, x: number, z: number) {
    const group = new THREE.Group();
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95, 0),
      createToonMaterial({
        color: 0xfacc15,
        emissiveColor: 0xf59e0b,
        emissiveIntensity: 1.55,
        specularStrength: 0.85
      })
    );
    attachOutline(gem, { thickness: 0.04, color: 0x451a03 });
    group.add(gem);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.25, 0.1, 8, 20),
      createToonMaterial({
        color: 0xfef08a,
        emissiveColor: 0xfacc15,
        emissiveIntensity: 1.4
      })
    );
    ring.rotation.x = Math.PI * 0.5;
    group.add(ring);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: TextureFactory.createGlowTexture(),
        color: 0xfacc15,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glow.scale.set(3.6, 3.6, 1);
    group.add(glow);

    group.position.set(x, 1.25, z);
    this.mesh = group;
    scene.add(this.mesh);
  }

  update(dt: number): void {
    this.timer += dt * 3.5;
    this.mesh.rotation.y += dt * 2.6;
    this.mesh.position.y = 1.25 + Math.sin(this.timer) * 0.34;
  }

  dispose(scene: THREE.Scene): void {
    scene.remove(this.mesh);
    disposeObject3D(this.mesh);
  }
}

// =========================================================
// CRYSTAL GEM 3D (GEM GRAB 3v3)
// =========================================================
export class CrystalGem3D {
  readonly mesh: THREE.Group;
  private timer = Math.random() * Math.PI * 2;

  constructor(scene: THREE.Scene, x: number, z: number) {
    const group = new THREE.Group();
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95, 0),
      createToonMaterial({
        color: 0xe879f9,
        emissiveColor: 0xd946ef,
        emissiveIntensity: 1.7,
        specularStrength: 0.9
      })
    );
    attachOutline(gem, { thickness: 0.04, color: 0x2e0842 });
    group.add(gem);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.09, 8, 20),
      createToonMaterial({
        color: 0xf5d0fe,
        emissiveColor: 0xe879f9,
        emissiveIntensity: 1.4
      })
    );
    ring.rotation.x = Math.PI * 0.5;
    group.add(ring);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: TextureFactory.createGlowTexture(),
        color: 0xe879f9,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glow.scale.set(3.4, 3.4, 1);
    group.add(glow);

    group.position.set(x, 1.25, z);
    this.mesh = group;
    scene.add(this.mesh);
  }

  update(dt: number): void {
    this.timer += dt * 4.0;
    this.mesh.rotation.y += dt * 3.0;
    this.mesh.position.y = 1.25 + Math.sin(this.timer) * 0.3;
  }

  dispose(scene: THREE.Scene): void {
    scene.remove(this.mesh);
    disposeObject3D(this.mesh);
  }
}

// =========================================================
// JUMP PAD 3D (PARABOLIC LAUNCH OVER WALLS)
// =========================================================
export class JumpPad3D {
  readonly x: number;
  readonly z: number;
  readonly tx: number;
  readonly tz: number;
  readonly radius = 2.3;
  readonly mesh: THREE.Group;
  private readonly pad: THREE.Mesh;
  private readonly arrow: THREE.Mesh;

  constructor(scene: THREE.Scene, x: number, z: number, tx: number, tz: number) {
    this.x = x;
    this.z = z;
    this.tx = tx;
    this.tz = tz;

    const grp = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.45, 0.26, 20),
      createToonMaterial({ color: 0x1e293b, specularStrength: 0.6 })
    );
    base.position.y = 0.13;
    attachOutline(base, { thickness: 0.04, color: 0x10182b });
    grp.add(base);

    this.pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.65, 1.65, 0.15, 20),
      createToonMaterial({
        color: 0x38bdf8,
        emissiveColor: 0x38bdf8,
        emissiveIntensity: 1.75
      })
    );
    this.pad.position.y = 0.28;
    grp.add(this.pad);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: TextureFactory.createGlowTexture(),
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    halo.scale.set(4.4, 4.4, 1);
    halo.position.y = 0.55;
    grp.add(halo);

    this.arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, 1.35, 3),
      createToonMaterial({
        color: 0xfacc15,
        emissiveColor: 0xfacc15,
        emissiveIntensity: 1.6
      })
    );
    this.arrow.rotation.x = Math.PI / 2;
    this.arrow.position.y = 0.48;
    grp.add(this.arrow);

    grp.rotation.y = Math.atan2(tx - x, tz - z);
    grp.position.set(x, 0, z);
    this.mesh = grp;
    scene.add(this.mesh);
  }

  update(elapsed: number): void {
    this.pad.position.y = 0.28 + Math.sin(elapsed * 7.5) * 0.08;
    this.arrow.position.z = Math.sin(elapsed * 7.5) * 0.22;
  }

  dispose(scene: THREE.Scene): void {
    scene.remove(this.mesh);
    disposeObject3D(this.mesh);
  }
}

// =========================================================
// BOOST / HEAL PAD 3D (WITH ANIMATED SPEED ARROWS OR HEAL ORB)
// =========================================================
export class BoostPad3D {
  readonly x: number;
  readonly z: number;
  readonly kind: BoostPadKind;
  readonly radius = 2.1;
  cooldown = 0;
  readonly mesh: THREE.Group;
  private readonly orbHolder: THREE.Group;
  private readonly chevrons: THREE.Mesh[] = [];

  constructor(scene: THREE.Scene, x: number, z: number, kind: BoostPadKind) {
    this.x = x;
    this.z = z;
    this.kind = kind;

    const color = kind === 'heal' ? 0x22c55e : 0xfacc15;
    const grp = new THREE.Group();

    const padBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.3, 0.16, 22),
      createToonMaterial({ color: 0x1e293b, specularStrength: 0.5 })
    );
    padBase.position.y = 0.08;
    grp.add(padBase);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.45, 2.0, 24),
      createToonMaterial({
        color,
        emissiveColor: color,
        emissiveIntensity: 1.7,
        side: THREE.DoubleSide
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.18;
    grp.add(ring);

    if (kind === 'speed') {
      // Glowing directional chevrons on floor for Blitz auto-service speed pads
      const chevMat = createToonMaterial({
        color: 0xfef08a,
        emissiveColor: 0xfacc15,
        emissiveIntensity: 1.9
      });
      const chevGeo = new THREE.ConeGeometry(0.45, 0.85, 3);
      chevGeo.rotateX(Math.PI / 2);
      for (let i = -1; i <= 1; i++) {
        const ch = new THREE.Mesh(chevGeo, chevMat);
        ch.position.set(0, 0.24, i * 0.72);
        ch.userData.sharedGeo = true;
        ch.userData.sharedMat = true;
        grp.add(ch);
        this.chevrons.push(ch);
      }
      // Face toward center of arena
      grp.rotation.y = Math.atan2(-x, -z);
    }

    const orbHolder = new THREE.Group();
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.66, 0),
      createToonMaterial({
        color,
        emissiveColor: color,
        emissiveIntensity: 1.75
      })
    );
    orbHolder.add(orb);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: TextureFactory.createGlowTexture(),
        color,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glow.scale.set(3.0, 3.0, 1);
    orbHolder.add(glow);
    orbHolder.position.y = 1.15;
    grp.add(orbHolder);
    this.orbHolder = orbHolder;

    grp.position.set(x, 0, z);
    this.mesh = grp;
    scene.add(this.mesh);
  }

  consume(): void {
    this.cooldown = 8.0;
    this.orbHolder.visible = false;
  }

  update(dt: number, elapsed: number): void {
    if (this.cooldown > 0) {
      this.cooldown -= dt;
      if (this.cooldown <= 0) {
        this.orbHolder.visible = true;
      }
    }
    if (this.orbHolder.visible) {
      this.orbHolder.rotation.y += dt * 3.0;
      this.orbHolder.position.y = 1.15 + Math.sin(elapsed * 5.0) * 0.22;
    }
    for (let i = 0; i < this.chevrons.length; i++) {
      const wave = Math.sin(elapsed * 8.0 - i * 1.1) * 0.5 + 0.5;
      this.chevrons[i].scale.setScalar(0.85 + wave * 0.35);
    }
  }

  dispose(scene: THREE.Scene): void {
    scene.remove(this.mesh);
    disposeObject3D(this.mesh);
  }
}

// =========================================================
// GROUND TRAP 3D (ZHORA SUPER: 1000*MULT DMG + 2s ROOT)
// =========================================================
export class GroundTrap3D {
  readonly ownerId: string;
  readonly ownerTeam: number;
  readonly radius = 1.8;
  readonly damage: number;
  duration = 15.0;
  isExpired = false;
  readonly mesh: THREE.Group;

  constructor(scene: THREE.Scene, x: number, z: number, ownerId: string, ownerTeam: number, damage: number) {
    this.ownerId = ownerId;
    this.ownerTeam = ownerTeam;
    this.damage = damage;

    const group = new THREE.Group();
    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.48, 1.6, 0.12, 16),
      createToonMaterial({ color: 0x1e293b, specularStrength: 0.7 })
    );
    plate.position.y = 0.06;
    group.add(plate);

    const warnRing = new THREE.Mesh(
      new THREE.RingGeometry(1.52, 1.8, 20),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    warnRing.rotation.x = -Math.PI / 2;
    warnRing.position.y = 0.05;
    group.add(warnRing);

    const spikeGeo = new THREE.ConeGeometry(0.18, 0.52, 6);
    const spikeMat = createToonMaterial({
      color: 0xef4444,
      emissiveColor: 0xef4444,
      emissiveIntensity: 1.25
    });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(spikeGeo, spikeMat);
      sp.position.set(Math.sin(a) * 0.9, 0.32, Math.cos(a) * 0.9);
      sp.userData.sharedGeo = true;
      sp.userData.sharedMat = true;
      group.add(sp);
    }

    group.position.set(x, 0, z);
    this.mesh = group;
    scene.add(this.mesh);
  }

  update(dt: number): void {
    this.duration -= dt;
    if (this.duration <= 0) this.isExpired = true;
  }

  dispose(scene: THREE.Scene): void {
    scene.remove(this.mesh);
    disposeObject3D(this.mesh);
  }
}

// =========================================================
// HEALING ZONE 3D (FEDYA SUPER: 5s ZONE, HEAL ALLY + DMG/SLOW ENEMY)
// =========================================================
export class HealingZone3D {
  readonly ownerId: string;
  readonly ownerTeam: number;
  readonly powerMult: number;
  readonly radius: number;
  duration: number;
  tickTimer = 0;
  isExpired = false;
  readonly mesh: THREE.Group;
  private readonly discMat: THREE.MeshBasicMaterial;

  constructor(scene: THREE.Scene, x: number, z: number, ownerId: string, ownerTeam: number, powerMult: number) {
    this.ownerId = ownerId;
    this.ownerTeam = ownerTeam;
    this.powerMult = powerMult;
    this.radius = BRAWLERS.fedya.superStats.zoneRadius ?? 6.5;
    this.duration = BRAWLERS.fedya.superStats.zoneDuration ?? 5.0;

    const group = new THREE.Group();
    this.discMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(this.radius, 32), this.discMat);
    disc.rotation.x = -Math.PI / 2;
    group.add(disc);

    const rim = new THREE.Mesh(
      new THREE.RingGeometry(this.radius - 0.36, this.radius, 36),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.01;
    group.add(rim);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: TextureFactory.createGlowTexture(),
        color: 0x34d399,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glow.scale.set(6.8, 6.8, 1);
    glow.position.y = 0.35;
    group.add(glow);

    group.position.set(x, 0.06, z);
    this.mesh = group;
    scene.add(this.mesh);
  }

  update(dt: number, elapsed: number): void {
    this.duration -= dt;
    if (this.duration <= 0) {
      this.isExpired = true;
    } else {
      this.discMat.opacity = 0.28 + Math.sin(elapsed * 8.0) * 0.1;
    }
  }

  dispose(scene: THREE.Scene): void {
    scene.remove(this.mesh);
    disposeObject3D(this.mesh);
  }
}
