import * as THREE from 'three';
import { createLobbyPodium, updatePodiumAccentColor } from '../characters/BrawlerModel';
import { TextureFactory } from '../rendering/TextureFactory';
import { attachOutline, createToonMaterial } from '../rendering/ToonMaterials';
import type { QualityProfile } from '../core/QualityManager';

/**
 * Golden-sunset courtyard crossroads 3D diorama for the Hood Brawl lobby.
 * Runs inside the single shared WebGLRenderer via LobbyScene — zero second WebGL context.
 */
export class LobbyDiorama {
  readonly root = new THREE.Group();
  readonly podium: THREE.Group;

  private readonly spotBeam: THREE.Mesh;
  private readonly floorRing: THREE.Mesh;
  private readonly accentSparks: THREE.Points;
  private readonly sunsetDust: THREE.Points;
  private readonly swapRing: THREE.Mesh;
  private readonly swapBurst: THREE.Points;
  private readonly neonSignMat: THREE.MeshBasicMaterial;
  private readonly lampCones: THREE.Mesh[] = [];

  private swapFlashTimer = 0;
  private readonly swapBurstDirs: Float32Array;

  constructor(initialAccent = 0x2bd2ff) {
    // 1. Golden Sunset Sky Dome (gradient from warm golden-coral horizon to deep royal indigo zenith)
    this.root.add(this.createSunsetSkyDome());

    // 2. Courtyard Crossroads Ground + Crosswalk Stripes + Curbs
    this.root.add(this.createCrossroadsGround());

    // 3. Stylized Flanking Courtyard Buildings + Lit Apartment Windows + Rooftops
    this.root.add(this.createCourtyardBuildings());

    // 4. Glowing Neon Sign «МАЛИНА» on hero facade (HDR color > 1 triggers Selective Bloom)
    const { group: neonGroup, mat: neonMat } = this.createNeonMalinaSign();
    this.neonSignMat = neonMat;
    this.root.add(neonGroup);

    // 5. Stylized Street Lamps with Warm Volumetric Light Cones
    this.root.add(this.createStreetLamps());

    // 6. Central Rotating Glowing Podium
    this.podium = createLobbyPodium(initialAccent);
    this.podium.position.set(0, 0, 0);
    this.root.add(this.podium);

    // 7. Volumetric Overhead Spotlight Cone
    const spotBeamMat = new THREE.MeshBasicMaterial({
      color: initialAccent,
      transparent: true,
      opacity: 0.085,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.spotBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 3.8, 9.2, 28, 1, true), spotBeamMat);
    this.spotBeam.position.set(0, 4.1, 0);
    this.root.add(this.spotBeam);

    // 8. Floor Accent Glow Ring under Podium
    const floorMat = new THREE.MeshBasicMaterial({
      map: TextureFactory.createGlowTexture(),
      color: initialAccent,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.floorRing = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), floorMat);
    this.floorRing.rotation.x = -Math.PI * 0.5;
    this.floorRing.position.y = -0.45;
    this.root.add(this.floorRing);

    // 9. Rising Accent Sparks around Podium
    const sparkCount = 46;
    const sparkGeo = new THREE.BufferGeometry();
    const sparkPos = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 1.5 + Math.random() * 2.4;
      sparkPos[i * 3] = Math.cos(ang) * rad;
      sparkPos[i * 3 + 1] = Math.random() * 4.6;
      sparkPos[i * 3 + 2] = Math.sin(ang) * rad;
    }
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: initialAccent,
      size: 0.24,
      map: TextureFactory.createGlowTexture(),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.accentSparks = new THREE.Points(sparkGeo, sparkMat);
    this.root.add(this.accentSparks);

    // 10. Floating Golden Sunset Dust Motes across the Courtyard
    const dustCount = 64;
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 26;
      dustPos[i * 3 + 1] = 0.4 + Math.random() * 7.5;
      dustPos[i * 3 + 2] = -14 + Math.random() * 22;
    }
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xffd584,
      size: 0.16,
      map: TextureFactory.createGlowTexture(),
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.sunsetDust = new THREE.Points(dustGeo, dustMat);
    this.root.add(this.sunsetDust);

    // 11. Skin / Brawler Swap Energy Ring + Particle Burst
    const swapRingMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.swapRing = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.55, 40), swapRingMat);
    this.swapRing.rotation.x = -Math.PI * 0.5;
    this.swapRing.position.y = 0.2;
    this.swapRing.visible = false;
    this.root.add(this.swapRing);

    const burstCount = 28;
    const burstGeo = new THREE.BufferGeometry();
    const burstPos = new Float32Array(burstCount * 3);
    this.swapBurstDirs = new Float32Array(burstCount * 3);
    for (let i = 0; i < burstCount; i++) {
      const a = (i / burstCount) * Math.PI * 2 + Math.random() * 0.2;
      const spd = 2.4 + Math.random() * 2.4;
      this.swapBurstDirs[i * 3] = Math.cos(a) * spd;
      this.swapBurstDirs[i * 3 + 1] = 1.4 + Math.random() * 2.8;
      this.swapBurstDirs[i * 3 + 2] = Math.sin(a) * spd;
    }
    burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
    const burstMat = new THREE.PointsMaterial({
      color: 0xffe066,
      size: 0.34,
      map: TextureFactory.createGlowTexture(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.swapBurst = new THREE.Points(burstGeo, burstMat);
    this.swapBurst.visible = false;
    this.root.add(this.swapBurst);
  }

  private createSunsetSkyDome(): THREE.Group {
    const grp = new THREE.Group();
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#101B3D');
    grad.addColorStop(0.28, '#1E2D5F');
    grad.addColorStop(0.52, '#4A316B');
    grad.addColorStop(0.7, '#B84B6E');
    grad.addColorStop(0.84, '#F58A4B');
    grad.addColorStop(0.95, '#FFD36B');
    grad.addColorStop(1.0, '#2B2242');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Stylized cartoon sunset clouds
    ctx.fillStyle = 'rgba(255, 210, 148, 0.26)';
    const drawCloud = (cx: number, cy: number, rx: number, ry: number) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.ellipse(cx - rx * 0.55, cy + ry * 0.2, rx * 0.65, ry * 0.72, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + rx * 0.55, cy + ry * 0.15, rx * 0.62, ry * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCloud(120, 320, 58, 16);
    drawCloud(365, 295, 72, 18);
    drawCloud(255, 355, 86, 15);

    // Subtle starry glints near zenith
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    for (let i = 0; i < 42; i++) {
      const sx = (Math.sin(i * 45.23) * 0.5 + 0.5) * 512;
      const sy = (Math.cos(i * 91.17) * 0.5 + 0.5) * 190;
      const sr = 0.8 + (i % 3) * 0.6;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    const skyTex = new THREE.CanvasTexture(canvas);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(52, 24, 18),
      new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false
      })
    );
    grp.add(dome);

    // Warm golden sunset disc low on the horizon behind the crossroads
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(6.8, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffd26a,
        transparent: true,
        opacity: 0.72,
        fog: false,
        depthWrite: false
      })
    );
    sunDisc.position.set(1.5, 4.8, -36);
    grp.add(sunDisc);

    const sunHalo = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshBasicMaterial({
        map: TextureFactory.createGlowTexture(),
        color: 0xff9b4a,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        fog: false,
        depthWrite: false
      })
    );
    sunHalo.position.set(1.5, 4.8, -35.5);
    grp.add(sunHalo);

    return grp;
  }

  private createCrossroadsGround(): THREE.Group {
    const grp = new THREE.Group();

    // Asphalt courtyard plane
    const groundTex = TextureFactory.createGroundTexture('courtyard');
    groundTex.repeat.set(6, 6);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(54, 54),
      createToonMaterial({
        color: 0x625a70,
        map: groundTex,
        specularStrength: 0.14
      })
    );
    ground.rotation.x = -Math.PI * 0.5;
    ground.position.y = -0.49;
    ground.receiveShadow = true;
    grp.add(ground);

    // Stylized golden-hour crosswalk stripes leading behind and beside podium
    const stripeMat = createToonMaterial({
      color: 0xfde68a,
      emissiveColor: 0xf59e0b,
      emissiveIntensity: 0.15,
      specularStrength: 0.2
    });
    for (let i = -2; i <= 2; i++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.04, 2.3), stripeMat);
      stripe.position.set(i * 1.45, -0.48, -6.4);
      stripe.receiveShadow = true;
      grp.add(stripe);
    }

    // Sidewalk curbs framing the courtyard crossroads
    const curbMat = createToonMaterial({ color: 0x94a3b8, specularStrength: 0.25 });
    const leftCurb = new THREE.Mesh(new THREE.BoxGeometry(8, 0.28, 30), curbMat);
    leftCurb.position.set(-10.5, -0.36, -6);
    leftCurb.receiveShadow = true;
    attachOutline(leftCurb, { thickness: 0.03 });
    grp.add(leftCurb);

    const rightCurb = new THREE.Mesh(new THREE.BoxGeometry(8, 0.28, 30), curbMat);
    rightCurb.position.set(10.5, -0.36, -6);
    rightCurb.receiveShadow = true;
    attachOutline(rightCurb, { thickness: 0.03 });
    grp.add(rightCurb);

    // Low concrete yard wall along the back vista
    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(15, 1.35, 0.8),
      createToonMaterial({ color: 0x475569, specularStrength: 0.18 })
    );
    backWall.position.set(0, 0.18, -14.8);
    attachOutline(backWall, { thickness: 0.035 });
    grp.add(backWall);

    return grp;
  }

  private createCourtyardBuildings(): THREE.Group {
    const grp = new THREE.Group();

    const winLitMat = new THREE.MeshBasicMaterial({ color: 0xffdf7a });
    const winCoolMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
    const winDarkMat = createToonMaterial({ color: 0x162244, specularStrength: 0.5 });
    const roofTrimMat = createToonMaterial({ color: 0x1e293b, specularStrength: 0.35 });

    const addBuilding = (opts: {
      x: number;
      z: number;
      w: number;
      h: number;
      d: number;
      color: number;
      cols: number;
      rows: number;
      faceDir: 'front' | 'right' | 'left';
      hasAwning?: boolean;
      awningColor?: number;
    }) => {
      const bGrp = new THREE.Group();
      bGrp.position.set(opts.x, -0.48, opts.z);

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(opts.w, opts.h, opts.d),
        createToonMaterial({ color: opts.color, specularStrength: 0.16 })
      );
      body.position.y = opts.h * 0.5;
      body.castShadow = false;
      body.receiveShadow = true;
      attachOutline(body, { thickness: 0.05 });
      bGrp.add(body);

      // Roof ledge / parapet
      const ledge = new THREE.Mesh(
        new THREE.BoxGeometry(opts.w + 0.38, 0.42, opts.d + 0.38),
        roofTrimMat
      );
      ledge.position.y = opts.h + 0.16;
      attachOutline(ledge, { thickness: 0.035 });
      bGrp.add(ledge);

      // Stylized rooftop antenna / water box
      const roofUnit = new THREE.Mesh(
        new THREE.BoxGeometry(opts.w * 0.32, 0.9, opts.d * 0.3),
        createToonMaterial({ color: 0x334155 })
      );
      roofUnit.position.set(opts.w * 0.18, opts.h + 0.8, 0);
      bGrp.add(roofUnit);

      // Windows on the facing facade
      const span = opts.faceDir === 'front' ? opts.w : opts.d;
      const stepX = span / (opts.cols + 1);
      const stepY = (opts.h - 2.0) / Math.max(1, opts.rows);

      for (let r = 0; r < opts.rows; r++) {
        for (let c = 0; c < opts.cols; c++) {
          const seed = Math.sin((r + 1) * 19.3 + (c + 1) * 7.1 + opts.x);
          const wMat = seed > 0.2 ? winLitMat : seed < -0.45 ? winCoolMat : winDarkMat;
          const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.2, 0.14), wMat);
          const offsetAlong = -span * 0.5 + stepX * (c + 1);
          const wy = 2.0 + r * stepY;

          if (opts.faceDir === 'front') {
            win.position.set(offsetAlong, wy, opts.d * 0.5 + 0.04);
          } else if (opts.faceDir === 'right') {
            win.rotation.y = Math.PI * 0.5;
            win.position.set(opts.w * 0.5 + 0.04, wy, offsetAlong);
          } else {
            win.rotation.y = -Math.PI * 0.5;
            win.position.set(-opts.w * 0.5 - 0.04, wy, offsetAlong);
          }
          bGrp.add(win);
        }
      }

      // Optional shop awning
      if (opts.hasAwning) {
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(opts.w * 0.72, 0.45, 1.4),
          createToonMaterial({ color: opts.awningColor ?? 0xff4d6d, specularStrength: 0.3 })
        );
        awning.rotation.x = 0.25;
        if (opts.faceDir === 'front') {
          awning.position.set(0, 2.55, opts.d * 0.5 + 0.55);
        } else if (opts.faceDir === 'right') {
          awning.rotation.set(0, Math.PI * 0.5, -0.25);
          awning.position.set(opts.w * 0.5 + 0.55, 2.55, 0);
        } else {
          awning.rotation.set(0, -Math.PI * 0.5, 0.25);
          awning.position.set(-opts.w * 0.5 - 0.55, 2.55, 0);
        }
        attachOutline(awning, { thickness: 0.03 });
        bGrp.add(awning);
      }

      grp.add(bGrp);
    };

    // Left foreground courtyard brick block (holds the «МАЛИНА» neon sign)
    addBuilding({
      x: -10.8,
      z: -7.5,
      w: 6.4,
      h: 9.8,
      d: 7.4,
      color: 0x8f4754,
      cols: 3,
      rows: 3,
      faceDir: 'right',
      hasAwning: true,
      awningColor: 0xff4d6d
    });

    // Right foreground courtyard block (teal-indigo facade)
    addBuilding({
      x: 11.0,
      z: -8.2,
      w: 6.4,
      h: 10.6,
      d: 7.6,
      color: 0x365285,
      cols: 3,
      rows: 3,
      faceDir: 'left',
      hasAwning: true,
      awningColor: 0x2bd2ff
    });

    // Back-left skyline tower
    addBuilding({
      x: -9.5,
      z: -19.5,
      w: 8.0,
      h: 14.5,
      d: 6.5,
      color: 0x453b73,
      cols: 4,
      rows: 4,
      faceDir: 'front'
    });

    // Back-right skyline tower
    addBuilding({
      x: 9.8,
      z: -20.5,
      w: 8.2,
      h: 15.8,
      d: 6.5,
      color: 0x5c4276,
      cols: 4,
      rows: 5,
      faceDir: 'front'
    });

    // Far center-left mid-rise framing the sunset
    addBuilding({
      x: -2.6,
      z: -24.5,
      w: 5.4,
      h: 10.2,
      d: 5.2,
      color: 0x3b3366,
      cols: 2,
      rows: 3,
      faceDir: 'front'
    });

    // Stylized metal courtyard garage on far right
    const garage = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 2.7, 3.6),
      createToonMaterial({ color: 0x2a8c82, specularStrength: 0.35 })
    );
    garage.position.set(7.8, 0.87, -14.2);
    attachOutline(garage, { thickness: 0.04 });
    grp.add(garage);

    return grp;
  }

  private createNeonMalinaSign(): { group: THREE.Group; mat: THREE.MeshBasicMaterial } {
    const grp = new THREE.Group();

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d')!;

    // Deep dark sign board backing
    ctx.fillStyle = '#0D132B';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(10, 10, 492, 140, 24);
    else ctx.rect(10, 10, 492, 140);
    ctx.fill();

    // Glowing pink-coral neon frame
    ctx.strokeStyle = '#FF4D88';
    ctx.lineWidth = 10;
    ctx.shadowColor = '#FF2E74';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(18, 18, 476, 124, 18);
    else ctx.rect(18, 18, 476, 124);
    ctx.stroke();

    // Crisp neon text «МАЛИНА»
    ctx.font = '900 78px "Russo One", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#FF4D88';
    ctx.shadowBlur = 24;
    ctx.fillStyle = '#FFE4F0';
    ctx.fillText('МАЛИНА', 256, 76);

    ctx.font = '900 22px "Russo One", sans-serif';
    ctx.shadowColor = '#2BD2FF';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#7CE7FF';
    ctx.fillText('24 / 7  •  ДВОР', 256, 124);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;

    // Frame box
    const backing = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.85, 0.34),
      createToonMaterial({ color: 0x0b1224, specularStrength: 0.4 })
    );
    attachOutline(backing, { thickness: 0.035 });
    grp.add(backing);

    // Front glowing neon face (HDR color multiplier > 1.0 triggers Selective Bloom)
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(1.45, 1.15, 1.35),
      toneMapped: false
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.68), mat);
    face.position.z = 0.18;
    grp.add(face);

    // Mount prominently on the left-back courtyard corner angled toward the camera
    grp.position.set(-5.6, 5.2, -11.4);
    grp.rotation.y = 0.34;
    return { group: grp, mat };
  }

  private createStreetLamps(): THREE.Group {
    const grp = new THREE.Group();
    const poleMat = createToonMaterial({ color: 0x1e293b, specularStrength: 0.5 });
    const bulbMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.2, 1.75, 0.9),
      toneMapped: false
    });

    const positions: Array<{ x: number; z: number; rotY: number }> = [
      { x: -6.2, z: -3.2, rotY: 0 },
      { x: 6.2, z: -3.2, rotY: Math.PI }
    ];

    for (const p of positions) {
      const lamp = new THREE.Group();
      lamp.position.set(p.x, -0.48, p.z);
      lamp.rotation.y = p.rotY;

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 6.2, 10), poleMat);
      pole.position.y = 3.1;
      lamp.add(pole);

      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.14, 0.14), poleMat);
      arm.position.set(0.65, 6.1, 0);
      lamp.add(arm);

      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.34, 12), poleMat);
      hood.position.set(1.25, 5.95, 0);
      lamp.add(hood);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), bulbMat);
      bulb.position.set(1.25, 5.75, 0);
      lamp.add(bulb);

      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xffcf6e,
        transparent: true,
        opacity: 0.08,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 2.35, 5.6, 16, 1, true), coneMat);
      cone.position.set(1.25, 2.9, 0);
      lamp.add(cone);
      this.lampCones.push(cone);

      grp.add(lamp);
    }

    return grp;
  }

  setAccentColor(colorHex: number): void {
    updatePodiumAccentColor(this.podium, colorHex);
    (this.spotBeam.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    (this.floorRing.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    (this.accentSparks.material as THREE.PointsMaterial).color.setHex(colorHex);
    (this.swapRing.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
  }

  triggerSwapFlash(colorHex: number): void {
    this.swapFlashTimer = 0.52;
    (this.swapRing.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    (this.swapBurst.material as THREE.PointsMaterial).color.setHex(colorHex);
    this.swapRing.visible = true;
    this.swapRing.scale.setScalar(0.5);
    this.swapBurst.visible = true;

    const pos = this.swapBurst.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(i, 0, 1.1, 0);
    }
    pos.needsUpdate = true;
  }

  applyQuality(profile: QualityProfile): void {
    const isLow = profile.preset === 'low';
    this.accentSparks.visible = !isLow;
    this.sunsetDust.visible = profile.preset === 'high';
    for (const cone of this.lampCones) {
      cone.visible = !isLow;
    }
  }

  update(dt: number, elapsed: number): void {
    // Rotate podium holographic ring & breathe aura
    const holoRing = this.podium.getObjectByName('podiumHoloRing');
    if (holoRing) {
      holoRing.rotation.y = -elapsed * 0.85;
    }
    const aura = this.podium.getObjectByName('podiumAura') as THREE.Mesh | undefined;
    if (aura && aura.material instanceof THREE.MeshBasicMaterial) {
      aura.material.opacity = 0.11 + Math.sin(elapsed * 4.0) * 0.045;
    }

    // Gentle neon sign pulse
    const neonPulse = 1.0 + Math.sin(elapsed * 3.1) * 0.07;
    this.neonSignMat.color.setRGB(1.45 * neonPulse, 1.12 * neonPulse, 1.35 * neonPulse);

    // Rising sparks around podium
    if (this.accentSparks.visible) {
      const posAttr = this.accentSparks.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        let py = posAttr.getY(i) + dt * 0.78;
        if (py > 4.6) py = 0.08;
        posAttr.setY(i, py);
      }
      posAttr.needsUpdate = true;
      this.accentSparks.rotation.y = elapsed * 0.24;
    }

    // Floating sunset dust motes
    if (this.sunsetDust.visible) {
      const dAttr = this.sunsetDust.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < dAttr.count; i++) {
        let dx = dAttr.getX(i) + Math.sin(elapsed * 0.4 + i) * dt * 0.22;
        let dy = dAttr.getY(i) + dt * 0.16;
        if (dy > 7.8) dy = 0.4;
        if (dx > 13) dx = -13;
        dAttr.setXY(i, dx, dy);
      }
      dAttr.needsUpdate = true;
    }

    // Skin / brawler swap shockwave flash
    if (this.swapFlashTimer > 0) {
      this.swapFlashTimer = Math.max(0, this.swapFlashTimer - dt);
      const t = 1 - this.swapFlashTimer / 0.52;
      const easeOut = 1 - (1 - t) * (1 - t);

      this.swapRing.scale.setScalar(0.55 + easeOut * 2.8);
      this.swapRing.position.y = 0.18 + easeOut * 1.65;
      (this.swapRing.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;

      const bPos = this.swapBurst.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < bPos.count; i++) {
        bPos.setXYZ(
          i,
          this.swapBurstDirs[i * 3] * easeOut,
          1.1 + this.swapBurstDirs[i * 3 + 1] * easeOut - easeOut * easeOut * 1.1,
          this.swapBurstDirs[i * 3 + 2] * easeOut
        );
      }
      bPos.needsUpdate = true;
      (this.swapBurst.material as THREE.PointsMaterial).opacity = (1 - t) * 0.95;

      if (this.swapFlashTimer <= 0) {
        this.swapRing.visible = false;
        this.swapBurst.visible = false;
      }
    }
  }
}
