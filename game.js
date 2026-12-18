// =========================================================
// ПРОЦЕДУРНЫЕ ТЕКСТУРЫ АРЕНЫ С КЭШИРОВАНИЕМ (БЕЗ УТЕЧЕК ПАМЯТИ)
// =========================================================
class TextureFactory {
  static _cache = new Map();

  static getCached(key, builderFn) {
    if (this._cache.has(key)) return this._cache.get(key);
    const tex = builderFn();
    this._cache.set(key, tex);
    return tex;
  }

  // 1. Тематическая дворовая брусчатка / асфальт под режим
  static createGroundTexture(theme = 'courtyard') {
    return this.getCached(`ground_${theme}`, () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext('2d');

      const palette = theme === 'mine'
        ? { seam: '#0f0a1e', r: 38, g: 32, b: 68, highlight: 'rgba(192, 132, 252, 0.20)', accent: 'rgba(139, 92, 246, 0.14)' }
        : theme === 'auto'
          ? { seam: '#090e17', r: 30, g: 36, b: 48, highlight: 'rgba(56, 189, 248, 0.16)', accent: 'rgba(250, 204, 21, 0.16)' }
          : { seam: '#101622', r: 42, g: 50, b: 64, highlight: 'rgba(226, 232, 240, 0.16)', accent: 'rgba(34, 197, 94, 0.12)' };

      ctx.fillStyle = palette.seam;
      ctx.fillRect(0, 0, 1024, 1024);

      const tileW = 128;
      const tileH = 64;
      const gap = 3;

      for (let y = 0; y < 1024; y += tileH) {
        const rowIndex = Math.floor(y / tileH);
        const rowOffset = (rowIndex % 2 === 1) ? (tileW / 2) : 0;

        for (let x = -tileW; x < 1024 + tileW; x += tileW) {
          const stoneX = x + rowOffset;
          if (stoneX + tileW < 0 || stoneX > 1024) continue;

          const seed = Math.sin(rowIndex * 12.9898 + (stoneX / tileW) * 78.233);
          const variation = Math.floor(seed * 13);
          const r = Math.min(255, Math.max(0, palette.r + variation));
          const g = Math.min(255, Math.max(0, palette.g + variation));
          const b = Math.min(255, Math.max(0, palette.b + variation));

          const drawX = Math.max(0, stoneX + gap);
          const drawY = Math.max(0, y + gap);
          const drawW = Math.min(1024 - drawX, tileW - gap * 2);
          const drawH = Math.min(1024 - drawY, tileH - gap * 2);

          if (drawW <= 0 || drawH <= 0) continue;

          ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(drawX, drawY, drawW, drawH, 4);
          else ctx.rect(drawX, drawY, drawW, drawH);
          ctx.fill();

          ctx.strokeStyle = palette.highlight;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(drawX + 3, drawY + drawH - 3);
          ctx.lineTo(drawX + 3, drawY + 3);
          ctx.lineTo(drawX + drawW - 3, drawY + 3);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(4, 7, 15, 0.58)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(drawX + drawW - 3, drawY + 3);
          ctx.lineTo(drawX + drawW - 3, drawY + drawH - 3);
          ctx.lineTo(drawX + 3, drawY + drawH - 3);
          ctx.stroke();

          for (let d = 0; d < 6; d++) {
            const ds = Math.abs(Math.sin((rowIndex + 1) * 19.3 + stoneX * 0.13 + d * 7.7));
            const dx = drawX + 8 + (ds * (drawW - 18));
            const dy = drawY + 8 + (((ds * 17) % 1) * (drawH - 16));
            ctx.fillStyle = d % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.22)';
            ctx.fillRect(dx, dy, 4 + (d % 3), 2 + (d % 2));
          }

          // Subtle micro-cracks and moss/crystal seam accents
          if (Math.abs(seed) > 0.72 && drawW > 30) {
            ctx.strokeStyle = 'rgba(5, 8, 16, 0.45)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(drawX + 14, drawY + 8);
            ctx.lineTo(drawX + drawW * 0.48, drawY + drawH * 0.55);
            ctx.lineTo(drawX + drawW * 0.72, drawY + drawH - 10);
            ctx.stroke();
          }
          if (seed > 0.65) {
            ctx.fillStyle = palette.accent;
            ctx.fillRect(drawX + 4, drawY + drawH - 5, 16, 3);
          }
        }
      }

      if (theme === 'auto') {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.18)';
        ctx.fillRect(0, 504, 180, 14);
        ctx.fillRect(512, 504, 180, 14);
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(12, 12);
      if (typeof THREE.sRGBEncoding !== 'undefined') tex.encoding = THREE.sRGBEncoding;
      return tex;
    });
  }

  // 1b. Карта шероховатости двора (мокрые участки блестят под фонарями)
  static createGroundRoughnessMap() {
    return this.getCached('ground_roughness', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#cfcfcf';
      ctx.fillRect(0, 0, 512, 512);

      const tileW = 64;
      const tileH = 32;
      for (let y = 0; y < 512; y += tileH) {
        const rowIndex = Math.floor(y / tileH);
        const rowOffset = (rowIndex % 2 === 1) ? (tileW / 2) : 0;
        for (let x = -tileW; x < 512 + tileW; x += tileW) {
          const seed = Math.abs(Math.sin(rowIndex * 11.7 + x * 0.21));
          const val = seed > 0.74 ? Math.floor(110 + seed * 40) : Math.floor(188 + seed * 48);
          ctx.fillStyle = `rgb(${val},${val},${val})`;
          ctx.fillRect(x + rowOffset + 2, y + 2, tileW - 4, tileH - 4);
        }
      }
      // Subtle damp patches
      for (let i = 0; i < 6; i++) {
        const px = ((i * 193) % 420) + 46;
        const py = ((i * 271) % 420) + 46;
        const grad = ctx.createRadialGradient(px, py, 8, px, py, 68);
        grad.addColorStop(0, 'rgba(65, 65, 65, 0.85)');
        grad.addColorStop(1, 'rgba(200, 200, 200, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, 68, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(12, 12);
      return tex;
    });
  }

  // 2. Карта 3D рельефа швов
  static createGroundBumpMap() {
    return this.getCached('ground_bump', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#707070';
      ctx.fillRect(0, 0, 512, 512);

      const tileW = 64;
      const tileH = 32;
      const gap = 2;

      for (let y = 0; y < 512; y += tileH) {
        const rowIndex = Math.floor(y / tileH);
        const rowOffset = (rowIndex % 2 === 1) ? (tileW / 2) : 0;

        for (let x = -tileW; x < 512 + tileW; x += tileW) {
          const stoneX = x + rowOffset;
          const drawX = stoneX + gap;
          const drawY = y + gap;
          const drawW = tileW - gap * 2;
          const drawH = tileH - gap * 2;

          ctx.fillStyle = '#b0b0b0';
          ctx.fillRect(drawX, drawY, drawW, drawH);

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(drawX, drawY + drawH);
          ctx.lineTo(drawX, drawY);
          ctx.lineTo(drawX + drawW, drawY);
          ctx.stroke();

          ctx.strokeStyle = '#303030';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(drawX + drawW, drawY);
          ctx.lineTo(drawX + drawW, drawY + drawH);
          ctx.lineTo(drawX, drawY + drawH);
          ctx.stroke();
        }
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(12, 12);
      return tex;
    });
  }

  // 3. Предупреждающая полоса ядовитого дыма
  static createHazardRingTexture() {
    return this.getCached('hazard_ring', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 64;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#d946ef';
      ctx.fillRect(0, 0, 1024, 64);

      ctx.fillStyle = '#22c55e';
      const stripeWidth = 32;
      for (let x = -64; x < 1024 + 64; x += stripeWidth * 2) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + stripeWidth, 0);
        ctx.lineTo(x + stripeWidth - 40, 64);
        ctx.lineTo(x - 40, 64);
        ctx.closePath();
        ctx.fill();
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 1024, 6);
      ctx.fillRect(0, 58, 1024, 6);

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(8, 1);
      if (typeof THREE.sRGBEncoding !== 'undefined') tex.encoding = THREE.sRGBEncoding;
      return tex;
    });
  }

  // 4. Кирпичная кладка (глубокая насыщенная sRGB палитра)
  static createBrickTexture(variant = 'red', repeatX = 1, repeatY = 1) {
    const rx = Math.max(1, repeatX);
    const ry = Math.max(1, repeatY);
    return this.getCached(`brick_${variant}_${rx}_${ry}`, () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#141a24';
      ctx.fillRect(0, 0, 512, 512);

      const rowH = 32;
      const brickW = 64;
      let baseColor = { r: 162, g: 58, b: 28 };
      if (variant === 'teal') baseColor = { r: 12, g: 108, b: 100 };
      else if (variant === 'slate') baseColor = { r: 52, g: 64, b: 84 };
      else if (variant === 'violet') baseColor = { r: 88, g: 32, b: 168 };

      for (let row = 0; row < 16; row++) {
        const y = row * rowH;
        const offsetX = (row % 2 === 0) ? 0 : brickW / 2;
        for (let col = -1; col < 9; col++) {
          const x = col * brickW + offsetX;
          const noise = (Math.sin(row * 13 + col * 17) + 1) * 14 - 8;
          const r = Math.max(0, Math.min(255, baseColor.r + noise));
          const g = Math.max(0, Math.min(255, baseColor.g + noise * 0.72));
          const b = Math.max(0, Math.min(255, baseColor.b + noise * 0.55));

          ctx.fillStyle = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
          ctx.fillRect(x + 2, y + 2, brickW - 4, rowH - 4);

          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.fillRect(x + 2, y + 2, brickW - 4, 3);
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.fillRect(x + 2, y + rowH - 5, brickW - 4, 3);
        }
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
      if (typeof THREE.sRGBEncoding !== 'undefined') tex.encoding = THREE.sRGBEncoding;
      return tex;
    });
  }

  // 4b. Карта рельефа кирпичной кладки
  static createBrickBumpMap(repeatX = 1, repeatY = 1) {
    const rx = Math.max(1, repeatX);
    const ry = Math.max(1, repeatY);
    return this.getCached(`brick_bump_${rx}_${ry}`, () => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#404040';
      ctx.fillRect(0, 0, 256, 256);

      const rowH = 16;
      const brickW = 32;
      for (let row = 0; row < 16; row++) {
        const y = row * rowH;
        const offsetX = (row % 2 === 0) ? 0 : brickW / 2;
        for (let col = -1; col < 9; col++) {
          const x = col * brickW + offsetX;
          const v = 175 + Math.floor(Math.sin(row * 9 + col * 13) * 28);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x + 1, y + 1, brickW - 2, rowH - 2);
        }
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
      return tex;
    });
  }

  // 5. Деревянные доски ящика
  static createCrateTexture() {
    return this.getCached('crate_wood', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#6b2f08';
      ctx.fillRect(0, 0, 512, 512);

      const plankH = 128;
      for (let i = 0; i < 4; i++) {
        const y = i * plankH;
        const shade = (i % 2 === 0) ? 16 : -16;
        ctx.fillStyle = `rgb(${132 + shade}, ${64 + shade / 2}, ${14 + shade / 3})`;
        ctx.fillRect(0, y + 4, 512, plankH - 8);

        ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y + 42); ctx.lineTo(512, y + 42);
        ctx.moveTo(0, y + 84); ctx.lineTo(512, y + 84);
        ctx.stroke();

        ctx.fillStyle = '#2b1203';
        ctx.fillRect(0, y, 512, 6);
      }

      const tex = new THREE.CanvasTexture(canvas);
      if (typeof THREE.sRGBEncoding !== 'undefined') tex.encoding = THREE.sRGBEncoding;
      return tex;
    });
  }

  // 6. Гаражные ворота
  static createGarageDoorTexture() {
    return this.getCached('garage_door', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 512, 512);

      for (let y = 0; y < 450; y += 18) {
        ctx.fillStyle = '#3b4a62';
        ctx.fillRect(0, y, 512, 9);
        ctx.fillStyle = '#151f2e';
        ctx.fillRect(0, y + 9, 512, 9);
      }

      ctx.fillStyle = '#eab308';
      ctx.fillRect(0, 450, 512, 62);
      ctx.fillStyle = '#0b1120';
      for (let x = -50; x < 512 + 50; x += 36) {
        ctx.beginPath();
        ctx.moveTo(x, 450); ctx.lineTo(x + 18, 450);
        ctx.lineTo(x + 18 - 25, 512); ctx.lineTo(x - 25, 512);
        ctx.closePath();
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(canvas);
      if (typeof THREE.sRGBEncoding !== 'undefined') tex.encoding = THREE.sRGBEncoding;
      return tex;
    });
  }

  // 7. Радиальная текстура мягкого свечения (Glow Sprite)
  static createGlowTexture() {
    return this.getCached('glow_radial', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
      grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.72)');
      grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.20)');
      grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(canvas);
    });
  }

  // 7b. Чёрно-белая alphaMap с мягкими краями для дождевых луж (канал G!)
  static createPuddleAlphaMap() {
    return this.getCached('puddle_alpha', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, 128, 128);
      const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
      grad.addColorStop(0.0, '#ffffff');
      grad.addColorStop(0.45, '#b8b8b8');
      grad.addColorStop(0.78, '#404040');
      grad.addColorStop(1.0, '#000000');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(64, 64, 60, 0, Math.PI * 2);
      ctx.fill();
      return new THREE.CanvasTexture(canvas);
    });
  }

  // 8. Текстура движущегося ядовитого смога
  static createToxicSmokeTexture() {
    return this.getCached('toxic_smoke', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 128;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = 'rgba(20, 83, 45, 0.65)';
      ctx.fillRect(0, 0, 512, 128);

      for (let i = 0; i < 24; i++) {
        const cx = ((i * 73) % 512);
        const cy = 28 + ((i * 37) % 78);
        const r = 28 + (i % 4) * 14;
        const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
        const isPurple = i % 3 === 0;
        grad.addColorStop(0, isPurple ? 'rgba(192, 38, 211, 0.42)' : 'rgba(74, 222, 128, 0.42)');
        grad.addColorStop(1, 'rgba(15, 45, 25, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.repeat.set(8, 1);
      if (typeof THREE.sRGBEncoding !== 'undefined') tex.encoding = THREE.sRGBEncoding;
      return tex;
    });
  }

  // 9. Процедурная карта окружения (PBR IBL через PMREMGenerator, строго per-context!)
  static createEnvironmentMap(renderer) {
    if (!renderer || typeof THREE.PMREMGenerator === 'undefined') return null;
    if (renderer._cachedEnvMap) return renderer._cachedEnvMap;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const skyGrad = ctx.createLinearGradient(0, 0, 0, 256);
    skyGrad.addColorStop(0.0, '#1e3a5f');
    skyGrad.addColorStop(0.42, '#0f172a');
    skyGrad.addColorStop(0.55, '#3b2645');
    skyGrad.addColorStop(0.70, '#1e293b');
    skyGrad.addColorStop(1.0, '#090d16');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 512, 256);

    // Warm streetlight & sunset highlight lobes
    const warmSpot = ctx.createRadialGradient(130, 88, 6, 130, 88, 95);
    warmSpot.addColorStop(0, 'rgba(255, 232, 195, 0.95)');
    warmSpot.addColorStop(0.45, 'rgba(251, 146, 60, 0.42)');
    warmSpot.addColorStop(1, 'rgba(251, 146, 60, 0)');
    ctx.fillStyle = warmSpot;
    ctx.beginPath();
    ctx.arc(130, 88, 95, 0, Math.PI * 2);
    ctx.fill();

    // Cool cyan neon rim lobe
    const coolSpot = ctx.createRadialGradient(388, 96, 6, 388, 96, 105);
    coolSpot.addColorStop(0, 'rgba(125, 211, 252, 0.90)');
    coolSpot.addColorStop(0.45, 'rgba(56, 189, 248, 0.35)');
    coolSpot.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = coolSpot;
    ctx.beginPath();
    ctx.arc(388, 96, 105, 0, Math.PI * 2);
    ctx.fill();

    const equirectTex = new THREE.CanvasTexture(canvas);
    if (typeof THREE.EquirectangularReflectionMapping !== 'undefined') {
      equirectTex.mapping = THREE.EquirectangularReflectionMapping;
    }
    if (typeof THREE.sRGBEncoding !== 'undefined') equirectTex.encoding = THREE.sRGBEncoding;

    const pmrem = new THREE.PMREMGenerator(renderer);
    if (pmrem.compileEquirectangularShader) pmrem.compileEquirectangularShader();
    const rt = pmrem.fromEquirectangular(equirectTex);
    equirectTex.dispose();
    pmrem.dispose();
    renderer._cachedEnvMap = rt.texture;
    return rt.texture;
  }
}

// Безопасная очистка 3D-объекта без повреждения кэшированных текстур
function disposeDynamicObject(obj) {
  if (!obj) return;
  obj.traverse(child => {
    if (child.geometry && !child.userData.sharedGeo) {
      child.geometry.dispose();
    }
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (m.map && child.userData.disposeOwnMap) {
          m.map.dispose();
        }
        m.dispose();
      }
    }
  });
}

// =========================================================
// КОНФИГУРАЦИЯ АРЕН ДЛЯ КАЖДОГО РЕЖИМА
// =========================================================
const ARENA_LAYOUTS = {
  showdown: {
    theme: 'courtyard',
    bgColor: 0x0b1120,
    wallVariant: 'red',
    garageVariant: 'teal',
    walls: [
      { x: -14, z: -14, w: 7, d: 7, h: 4.5, variant: 'red', isGarage: false },
      { x: 14, z: -14, w: 7, d: 7, h: 4.5, variant: 'red', isGarage: false },
      { x: -14, z: 14, w: 7, d: 7, h: 4.5, variant: 'red', isGarage: false },
      { x: 14, z: 14, w: 7, d: 7, h: 4.5, variant: 'red', isGarage: false },
      { x: 0, z: -28, w: 18, d: 3.2, h: 3.8, variant: 'red', isGarage: false },
      { x: 0, z: 28, w: 18, d: 3.2, h: 3.8, variant: 'red', isGarage: false },
      { x: -28, z: 0, w: 3.2, d: 18, h: 3.8, variant: 'red', isGarage: false },
      { x: 28, z: 0, w: 3.2, d: 18, h: 3.8, variant: 'red', isGarage: false },
      { x: -38, z: -38, w: 11, d: 11, h: 5.2, variant: 'teal', isGarage: true },
      { x: 38, z: -38, w: 11, d: 11, h: 5.2, variant: 'teal', isGarage: true },
      { x: -38, z: 38, w: 11, d: 11, h: 5.2, variant: 'teal', isGarage: true },
      { x: 38, z: 38, w: 11, d: 11, h: 5.2, variant: 'teal', isGarage: true }
    ],
    bushes: [
      { x: -8, z: -6, r: 3.4 }, { x: 8, z: 6, r: 3.4 },
      { x: -18, z: 12, r: 3.5 }, { x: 18, z: -12, r: 3.5 },
      { x: -26, z: -18, r: 3.6 }, { x: 26, z: 18, r: 3.6 },
      { x: -36, z: 18, r: 3.5 }, { x: 36, z: -18, r: 3.5 },
      { x: 0, z: -34, r: 3.4 }, { x: 0, z: 34, r: 3.4 },
      { x: -46, z: -24, r: 3.5 }, { x: 46, z: 24, r: 3.5 }
    ],
    boxes: [
      { x: -4.5, z: -4.5 }, { x: 4.5, z: -4.5 },
      { x: -4.5, z: 4.5 }, { x: 4.5, z: 4.5 },
      { x: -20, z: -20 }, { x: 20, z: -20 },
      { x: -20, z: 20 }, { x: 20, z: 20 },
      { x: 0, z: -42 }, { x: 0, z: 42 },
      { x: -40, z: 0 }, { x: 40, z: 0 },
      { x: -52, z: -14 }, { x: 52, z: 14 }
    ],
    jumpPads: [
      { x: -56, z: -56, tx: -22, tz: -22 },
      { x: 56, z: -56, tx: 22, tz: -22 },
      { x: -56, z: 56, tx: -22, tz: 22 },
      { x: 56, z: 56, tx: 22, tz: 22 }
    ],
    boostPads: []
  },

  gemgrab: {
    theme: 'mine',
    bgColor: 0x0e0a24,
    wallVariant: 'violet',
    garageVariant: 'slate',
    walls: [
      // Центральные тактические укрытия (симметричные линии 3v3)
      { x: -12, z: -9, w: 6.5, d: 3.4, h: 4.2, variant: 'violet', isGarage: false },
      { x: 12, z: 9, w: 6.5, d: 3.4, h: 4.2, variant: 'violet', isGarage: false },
      { x: 12, z: -9, w: 6.5, d: 3.4, h: 4.2, variant: 'violet', isGarage: false },
      { x: -12, z: 9, w: 6.5, d: 3.4, h: 4.2, variant: 'violet', isGarage: false },
      // Фланговые стенки
      { x: -28, z: 0, w: 3.4, d: 14, h: 4.2, variant: 'slate', isGarage: false },
      { x: 28, z: 0, w: 3.4, d: 14, h: 4.2, variant: 'slate', isGarage: false },
      // Укрытия перед базами
      { x: 0, z: 32, w: 14, d: 3.4, h: 4.0, variant: 'violet', isGarage: false },
      { x: 0, z: -32, w: 14, d: 3.4, h: 4.0, variant: 'violet', isGarage: false },
      { x: -24, z: 38, w: 9, d: 7, h: 4.8, variant: 'teal', isGarage: true },
      { x: 24, z: -38, w: 9, d: 7, h: 4.8, variant: 'teal', isGarage: true }
    ],
    bushes: [
      { x: -20, z: 0, r: 3.8 }, { x: 20, z: 0, r: 3.8 },
      { x: -36, z: 14, r: 3.8 }, { x: 36, z: -14, r: 3.8 },
      { x: -36, z: -14, r: 3.8 }, { x: 36, z: 14, r: 3.8 },
      { x: -11, z: 22, r: 3.5 }, { x: 11, z: -22, r: 3.5 },
      { x: 11, z: 22, r: 3.5 }, { x: -11, z: -22, r: 3.5 }
    ],
    boxes: [
      { x: -22, z: -22 }, { x: 22, z: -22 },
      { x: -22, z: 22 }, { x: 22, z: 22 },
      { x: -42, z: 0 }, { x: 42, z: 0 }
    ],
    jumpPads: [
      { x: -38, z: 42, tx: -34, tz: 8 },
      { x: 38, z: -42, tx: 34, tz: -8 }
    ],
    boostPads: [
      { x: 0, z: 42, kind: 'heal' },
      { x: 0, z: -42, kind: 'heal' }
    ]
  },

  blitz: {
    theme: 'auto',
    bgColor: 0x090f1a,
    wallVariant: 'slate',
    garageVariant: 'teal',
    walls: [
      { x: -13, z: -13, w: 6, d: 6, h: 4.5, variant: 'teal', isGarage: true },
      { x: 13, z: -13, w: 6, d: 6, h: 4.5, variant: 'teal', isGarage: true },
      { x: -13, z: 13, w: 6, d: 6, h: 4.5, variant: 'teal', isGarage: true },
      { x: 13, z: 13, w: 6, d: 6, h: 4.5, variant: 'teal', isGarage: true },
      { x: 0, z: -26, w: 14, d: 3.0, h: 3.6, variant: 'slate', isGarage: false },
      { x: 0, z: 26, w: 14, d: 3.0, h: 3.6, variant: 'slate', isGarage: false },
      { x: -26, z: 0, w: 3.0, d: 14, h: 3.6, variant: 'slate', isGarage: false },
      { x: 26, z: 0, w: 3.0, d: 14, h: 3.6, variant: 'slate', isGarage: false }
    ],
    bushes: [
      { x: -7, z: 0, r: 3.2 }, { x: 7, z: 0, r: 3.2 },
      { x: 0, z: -7, r: 3.2 }, { x: 0, z: 7, r: 3.2 },
      { x: -24, z: -24, r: 3.5 }, { x: 24, z: -24, r: 3.5 },
      { x: -24, z: 24, r: 3.5 }, { x: 24, z: 24, r: 3.5 }
    ],
    boxes: [
      { x: -4.5, z: -4.5 }, { x: 4.5, z: -4.5 },
      { x: -4.5, z: 4.5 }, { x: 4.5, z: 4.5 },
      { x: -19, z: 0 }, { x: 19, z: 0 },
      { x: 0, z: -19 }, { x: 0, z: 19 },
      { x: -34, z: -18 }, { x: 34, z: 18 }
    ],
    jumpPads: [
      { x: -36, z: 0, tx: -10, tz: 0 },
      { x: 36, z: 0, tx: 10, tz: 0 }
    ],
    boostPads: [
      { x: 0, z: -36, kind: 'speed' },
      { x: 0, z: 36, kind: 'speed' }
    ]
  }
};

// =========================================================
// 3D ИГРОВОЙ ДВИЖОК НА THREE.JS (TOP-DOWN BRAWLER 3D)
// =========================================================
class Game3DEngine {
  constructor(container) {
    this.container = container || document.getElementById('game-container') || document.body;
    this.canvas = null;
    this.isRunning = false;
    this.isPaused = false;
    this.isGameOver = false;
    this.matchId = 0;
    this.lastTime = 0;
    this.gameMode = 'showdown'; // 'showdown' | 'gemgrab' | 'blitz'

    // Настройки графики и геймплея
    this.settings = {
      quality: 'high',
      screenShake: true,
      showFps: false
    };
    this.loadSettings();

    // Входные данные управления
    this.input = {
      moveX: 0,
      moveZ: 0,
      aimX: 0,
      aimZ: 0,
      aimMag: 0,
      isMoving: false,
      isAiming: false,
      keys: {}
    };

    this.mouseCoords = { x: 0, y: 0 };
    this.mouseWorldPos = new THREE.Vector3();
    this.hasMouseMoved = false;
    this.isMouseDown = false;
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    // Массивы игрового мира
    this.walls = [];
    this.bushes = [];
    this.boxes = [];
    this.pickups = [];
    this.gems = [];
    this.floatingLabels = [];
    this._labelPool = [];
    this._maxLabelPool = 36;
    this.particles = [];
    this._particlePool = [];
    this._maxParticlePool = 160;
    this.projectiles = [];
    this._projectilePools = {};
    this._maxProjectilePoolPerKind = 36;
    this._muzzleFlashPool = [];
    this._hitImpactPool = [];
    this._shockwavePool = [];
    this._sharedFxGeos = null;
    this._wallBumpMats = [];
    this._dynamicLights = [];
    this.traps = [];
    this.zones = [];
    this.jumpPads = [];
    this.boostPads = [];
    this.activeEffects = [];

    this.player = null;
    this.bots = [];
    this.shakeIntensity = 0;
    this._baseCamPos = new THREE.Vector3();
    this._desiredCamPos = new THREE.Vector3();
    this._sharedLobGeos = null;
    this.aimLobDots = [];
    this.minimapTimer = 0;
    this.respawnCrateTimer = 0;
    this.showdownFinaleTriggered = false;
    this.fpsAccum = 0;
    this.fpsFrames = 0;
    this.currentFps = 60;

    // Параметры режимов игры
    this.modeState = {
      gemMineTimer: 0,
      gemMineRing: null,
      blueGems: 0,
      redGems: 0,
      countdownTeam: 0,
      countdownTimer: 12.0,
      blitzTimer: 90.0
    };

    // Статистика текущего боя
    this.matchStats = {
      damageDealt: 0,
      boxesBroken: 0,
      starsCollected: 0,
      gemsCollected: 0,
      kills: 0,
      shotsFired: 0,
      shotsHit: 0,
      duration: 0
    };

    // Сужающийся ядовитый дым (Showdown Poison Gas)
    this.poisonGas = {
      radius: 92,
      minRadius: 8,
      shrinkSpeed: 1.35,
      mesh: null,
      groundRing: null,
      outerFloor: null,
      rim: null
    };

    this.initThree();
    this.applyGraphicsSettings();
    this.setupListeners();
  }

  loadSettings() {
    try {
      const saved = localStorage.getItem('brawl_bros_settings_v1');
      if (saved) {
        const d = JSON.parse(saved);
        if (d.quality === 'low' || d.quality === 'high') this.settings.quality = d.quality;
        else if (d.quality === 'medium') this.settings.quality = 'high';
        if (typeof d.screenShake === 'boolean') this.settings.screenShake = d.screenShake;
        if (typeof d.showFps === 'boolean') this.settings.showFps = d.showFps;
      }
    } catch (e) {}
  }

  saveSettings() {
    try {
      localStorage.setItem('brawl_bros_settings_v1', JSON.stringify(this.settings));
    } catch (e) {}
  }

  setQuality(q) {
    if (q !== 'low' && q !== 'high') q = 'high';
    if (this.settings.quality === q) return;
    this.settings.quality = q;
    this.saveSettings();
    this.applyGraphicsSettings();
  }

  setScreenShake(enabled) {
    this.settings.screenShake = !!enabled;
    this.saveSettings();
  }

  setShowFps(enabled) {
    this.settings.showFps = !!enabled;
    this.saveSettings();
  }

  ensurePoisonStormHighLayers() {
    if (this.gameMode !== 'showdown' || !this.scene) return;
    const scale = this.poisonGas.radius / 95;
    if (!this.poisonGas.mesh) {
      const smokeTex = TextureFactory.createToxicSmokeTexture();
      const gasGeo = new THREE.CylinderGeometry(95, 95, 26, 64, 1, true);
      const gasMat = applySRGB(new THREE.MeshBasicMaterial({
        map: smokeTex,
        color: 0xd946ef,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false
      }));
      this.poisonGas.mesh = new THREE.Mesh(gasGeo, gasMat);
      this.poisonGas.mesh.position.y = 13;
      this.poisonGas.mesh.scale.set(scale, 1, scale);
      this.poisonGas.mesh.userData.isDynamic = true;
      this.scene.add(this.poisonGas.mesh);
    }
    if (!this.poisonGas.rim) {
      const rimGeo = new THREE.TorusGeometry(95, 0.9, 8, 64);
      const rimMat = applySRGB(new THREE.MeshBasicMaterial({ color: 0xec4899 }));
      this.poisonGas.rim = new THREE.Mesh(rimGeo, rimMat);
      this.poisonGas.rim.rotation.x = Math.PI / 2;
      this.poisonGas.rim.position.y = 25.5;
      this.poisonGas.rim.scale.set(scale, scale, 1);
      this.poisonGas.rim.userData.isDynamic = true;
      this.scene.add(this.poisonGas.rim);
    }
  }

  applyGraphicsSettings() {
    if (!this.renderer) return;
    const isLow = this.settings.quality === 'low';
    const dpr = window.devicePixelRatio || 1;

    if (isLow) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      this.renderer.shadowMap.autoUpdate = false;
      if (this.sunLight) this.sunLight.castShadow = false;
      if (this._flashLights) {
        for (const fl of this._flashLights) {
          fl.intensity = 0;
          fl.userData.timer = 0;
        }
      }
    } else {
      this.renderer.setPixelRatio(Math.min(dpr, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.autoUpdate = true;
      this.renderer.shadowMap.needsUpdate = true;
      if (this.sunLight) this.sunLight.castShadow = true;
    }

    // Брусчатка пола: отключение/включение тяжелого BumpMap и RoughnessMap
    if (this.groundMesh && this.groundMesh.material) {
      const gm = this.groundMesh.material;
      let changed = false;
      if (isLow) {
        if (gm.bumpMap || gm.roughnessMap) {
          gm.bumpMap = null;
          gm.bumpScale = 0;
          gm.roughnessMap = null;
          changed = true;
        }
      } else {
        if (!gm.bumpMap) {
          gm.bumpMap = TextureFactory.createGroundBumpMap();
          gm.bumpScale = 0.14;
          changed = true;
        }
        if (!gm.roughnessMap) {
          gm.roughnessMap = TextureFactory.createGroundRoughnessMap();
          changed = true;
        }
      }
      if (changed) gm.needsUpdate = true;
    }

    // Стены: отключение/включение кирпичного BumpMap
    if (this._wallBumpMats && this._wallBumpMats.length > 0) {
      for (let i = 0; i < this._wallBumpMats.length; i++) {
        const entry = this._wallBumpMats[i];
        const m = entry.mat;
        if (!m) continue;
        if (isLow) {
          if (m.bumpMap) {
            m.bumpMap = null;
            m.bumpScale = 0;
            m.needsUpdate = true;
          }
        } else {
          if (!m.bumpMap) {
            m.bumpMap = TextureFactory.createBrickBumpMap(entry.rx, entry.ry);
            m.bumpScale = 0.14;
            m.needsUpdate = true;
          }
        }
      }
    }

    // Ядовитый шторм (Showdown): упрощение/восстановление слоев дыма
    if (this.gameMode === 'showdown') {
      if (isLow) {
        if (this.poisonGas.mesh) this.poisonGas.mesh.visible = false;
        if (this.poisonGas.rim) this.poisonGas.rim.visible = false;
        if (this.poisonGas.outerFloor && this.poisonGas.outerFloor.material) {
          this.poisonGas.outerFloor.material.opacity = 0.50;
        }
      } else {
        this.ensurePoisonStormHighLayers();
        if (this.poisonGas.mesh) this.poisonGas.mesh.visible = true;
        if (this.poisonGas.rim) this.poisonGas.rim.visible = true;
      }
    }

    // Атмосферная пыль и доп. точечный свет
    if (this.ambientMotes) {
      this.ambientMotes.visible = !isLow;
    } else if (!isLow && this.groundMesh) {
      this.initAmbientMotes();
    }
    if (this._dynamicLights && this._dynamicLights.length > 0) {
      for (let i = 0; i < this._dynamicLights.length; i++) {
        this._dynamicLights[i].visible = !isLow;
      }
    }

    this.onResize();
  }

  initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x080d1a);
    setSRGBHex(this.scene.background, 0x080d1a);
    this.scene.fog = new THREE.FogExp2(0x080d1a, 0.0072);
    setSRGBHex(this.scene.fog.color, 0x080d1a);

    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(46, aspect, 0.5, 340);
    this.cameraOffset = new THREE.Vector3(0, 32, 21);
    this.camera.position.copy(this.cameraOffset);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;

    const envMap = TextureFactory.createEnvironmentMap(this.renderer);
    if (envMap) this.scene.environment = envMap;

    this.canvas = this.renderer.domElement;
    this.canvas.className = 'game-canvas-3d';
    if (this.container && this.container.firstChild) {
      this.container.insertBefore(this.canvas, this.container.firstChild);
    } else if (this.container) {
      this.container.appendChild(this.canvas);
    }

    const hemiLight = new THREE.HemisphereLight(0x60a5fa, 0x090d1a, 0.42);
    setSRGBHex(hemiLight.color, 0x60a5fa);
    setSRGBHex(hemiLight.groundColor, 0x090d1a);
    this.scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.12);
    this.scene.add(ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1dc, 1.08);
    setSRGBHex(this.sunLight.color, 0xfff1dc);
    this.sunLight.position.set(28, 56, 34);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 140;
    this.sunLight.shadow.camera.left = -46;
    this.sunLight.shadow.camera.right = 46;
    this.sunLight.shadow.camera.top = 46;
    this.sunLight.shadow.camera.bottom = -46;
    this.sunLight.shadow.bias = -0.0008;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.75);
    setSRGBHex(rimLight.color, 0x38bdf8);
    rimLight.position.set(-28, 22, -28);
    this.scene.add(rimLight);

    // Пул динамических вспышек света (без перекомпиляции шейдеров)
    this._flashLights = [];
    for (let i = 0; i < 3; i++) {
      const fl = new THREE.PointLight(0xffffff, 0, 22, 1.8);
      fl.position.set(0, -50, 0);
      fl.userData = { timer: 0, duration: 0.25, maxIntensity: 0 };
      this.scene.add(fl);
      this._flashLights.push(fl);
    }
  }

  triggerFlashLight(pos, colorHex = 0xffedd5, intensity = 3.2, distance = 16, duration = 0.26) {
    if (!this._flashLights || this.settings.quality === 'low') return;
    let chosen = this._flashLights[0];
    let minRem = Infinity;
    for (const fl of this._flashLights) {
      if (fl.userData.timer <= 0) {
        chosen = fl;
        break;
      }
      if (fl.userData.timer < minRem) {
        minRem = fl.userData.timer;
        chosen = fl;
      }
    }
    chosen.position.set(pos.x, (pos.y || 0) + 1.8, pos.z);
    setSRGBHex(chosen.color, colorHex);
    chosen.distance = distance;
    chosen.intensity = intensity;
    chosen.userData.maxIntensity = intensity;
    chosen.userData.duration = duration;
    chosen.userData.timer = duration;
  }

  onResize() {
    if (!this.camera || !this.renderer) return;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  setupListeners() {
    window.addEventListener('keydown', (e) => {
      this.input.keys[e.code] = true;

      if (e.code === 'Escape' && this.isRunning && !this.isGameOver) {
        this.togglePause();
        return;
      }

      if (!this.isRunning || this.isPaused) return;

      const isSuperKey = (
        e.code === 'Space' || e.code === 'KeyE' || e.code === 'KeyQ' ||
        e.code === 'ShiftLeft' || e.code === 'ShiftRight' ||
        e.key === ' ' || e.key === 'e' || e.key === 'E' || e.key === 'у' || e.key === 'У' ||
        e.key === 'q' || e.key === 'Q' || e.key === 'й' || e.key === 'Й'
      );

      if (isSuperKey) {
        if (e.code === 'Space' || e.key === ' ') {
          e.preventDefault();
        }
        this.triggerSuper();
      } else if (e.code === 'KeyF' || e.code === 'Enter') {
        this.quickFire();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.input.keys[e.code] = false;
    });

    window.addEventListener('mousemove', (e) => {
      this.mouseCoords.x = (e.clientX / window.innerWidth) * 2 - 1;
      this.mouseCoords.y = -(e.clientY / window.innerHeight) * 2 + 1;
      this.hasMouseMoved = true;
      if (this.isRunning && !this.isPaused) {
        this.updateMouseWorldPos();
      }
    });

    window.addEventListener('mousedown', (e) => {
      if (e.button === 0 && this.isRunning && !this.isPaused && this.player && !this.player.isDead) {
        if (e.target.closest('#touchControls') || e.target.closest('.hud-top-actions') || e.target.closest('.screen-overlay:not(#hud)')) return;
        this.isMouseDown = true;
        this.hasMouseMoved = true;
        this.updateMouseWorldPos();
        const dx = this.mouseWorldPos.x - this.player.mesh.position.x;
        const dz = this.mouseWorldPos.z - this.player.mesh.position.z;
        const angle = Math.atan2(dx, dz);
        this.player.mesh.rotation.y = angle;
        this.player.fire(angle);
      } else if (e.button === 2 && this.isRunning && !this.isPaused) {
        // Правый клик мыши на ПК как удобная альтернатива быстрой ульты!
        this.triggerSuper();
      }
    });

    window.addEventListener('contextmenu', (e) => {
      if (this.isRunning && !this.isPaused) e.preventDefault();
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.isMouseDown = false;
    });

    window.addEventListener('blur', () => {
      this.isMouseDown = false;
      this.input.keys = {};
    });

    window.addEventListener('resize', () => this.onResize());
  }

  updateMouseWorldPos() {
    this.raycaster.setFromCamera(this.mouseCoords, this.camera);
    this.raycaster.ray.intersectPlane(this.groundPlane, this.mouseWorldPos);
  }

  addScreenShake(amount) {
    if (!this.settings.screenShake) return;
    this.shakeIntensity = Math.min(1.6, Math.max(this.shakeIntensity, amount));
  }

  addScreenShakeNear(pos, amount, maxDist = 42) {
    if (!this.settings.screenShake || !this.player || !pos) return;
    const dist = Math.hypot(pos.x - this.player.mesh.position.x, pos.z - this.player.mesh.position.z);
    if (dist >= maxDist) return;
    const falloff = 1 - (dist / maxDist);
    this.addScreenShake(amount * (0.28 + 0.72 * falloff));
  }

  getSharedLobGeos() {
    if (!this._sharedLobGeos) {
      const baseR = BRAWLERS.zhora.superStats.blastRadius || 4.4;
      const ring = new THREE.RingGeometry(baseR - 0.52, baseR, 32);
      ring.rotateX(-Math.PI / 2);
      const fill = new THREE.CircleGeometry(baseR - 0.52, 28);
      fill.rotateX(-Math.PI / 2);
      const shadow = new THREE.CircleGeometry(1.15, 16);
      shadow.rotateX(-Math.PI / 2);
      this._sharedLobGeos = { baseR, ring, fill, shadow };
    }
    return this._sharedLobGeos;
  }

  spawnFloatingLabel(pos, text, color = '#ef4444', kind = 'normal') {
    if (!this.scene || !pos) return null;
    if (!this._labelPool) this._labelPool = [];

    let lbl = null;
    if (this._labelPool.length > 0) {
      lbl = this._labelPool.pop();
    } else if (this.floatingLabels.length >= (this._maxLabelPool || 36)) {
      // Переиспользуем самый старый активный лейбл вместо спама новыми канвасами
      lbl = this.floatingLabels.shift();
    } else {
      lbl = new FloatingLabel3D(this);
    }

    lbl.reset(pos, text, color, kind);
    this.floatingLabels.push(lbl);
    return lbl;
  }

  getSharedFxGeos() {
    if (!this._sharedFxGeos) {
      const muzzleSphere = new THREE.SphereGeometry(0.52, 8, 8);
      const hitCore = new THREE.SphereGeometry(0.42, 8, 8);
      const hitRing = new THREE.RingGeometry(0.35, 0.72, 16);
      hitRing.rotateX(-Math.PI / 2);
      const shockRing = new THREE.RingGeometry(0.42, 0.92, 32);
      shockRing.rotateX(-Math.PI / 2);
      this._sharedFxGeos = { muzzleSphere, hitCore, hitRing, shockRing };
    }
    return this._sharedFxGeos;
  }

  spawnParticle(x, y, z, colorHex, size = 0.35, customLife = 0.55) {
    if (!this.scene) return null;
    const isLow = this.settings.quality === 'low';
    const maxActive = isLow ? 64 : 160;
    let part = null;
    if (this._particlePool.length > 0) {
      part = this._particlePool.pop();
    } else if (this.particles.length >= maxActive) {
      part = this.particles.shift();
    } else {
      part = new Particle3D(this);
    }
    part.reset(x, y, z, colorHex, size, customLife);
    this.particles.push(part);
    return part;
  }

  releaseParticle(part) {
    if (!part || part._inPool) return;
    part.resetForPool();
    if (this._particlePool.length < this._maxParticlePool) {
      this._particlePool.push(part);
    } else {
      part.destroy();
    }
  }

  spawnProjectile(pos, angle, damage, speed, range, radius, colorHex, owner, isRocket = false, visualKind = 'default') {
    if (!this.scene) return null;
    const resolvedKind = isRocket ? 'rocket' : visualKind;
    const poolKey = (resolvedKind === 'pellet') ? 'default' : resolvedKind;
    if (!this._projectilePools[poolKey]) this._projectilePools[poolKey] = [];
    const pool = this._projectilePools[poolKey];

    let proj = null;
    if (pool.length > 0) {
      proj = pool.pop();
      proj.reset(pos, angle, damage, speed, range, radius, colorHex, owner, isRocket, resolvedKind);
    } else {
      proj = new Projectile3D(this, pos, angle, damage, speed, range, radius, colorHex, owner, isRocket, resolvedKind);
    }
    this.projectiles.push(proj);
    return proj;
  }

  releaseProjectile(proj) {
    if (!proj || proj._inPool) return;
    const poolKey = proj._poolKey || ((proj.visualKind === 'pellet') ? 'default' : proj.visualKind);
    if (!this._projectilePools[poolKey]) this._projectilePools[poolKey] = [];
    const pool = this._projectilePools[poolKey];
    proj.resetForPool();
    if (pool.length < this._maxProjectilePoolPerKind) {
      pool.push(proj);
    } else {
      proj.destroy();
    }
  }

  togglePause() {
    if (!this.isRunning || this.isGameOver) return;
    this.isPaused = !this.isPaused;
    this.isMouseDown = false;
    if (!this.isPaused) {
      this.lastTime = performance.now();
    }
    if (window.ui && typeof window.ui.setPauseOverlay === 'function') {
      window.ui.setPauseOverlay(this.isPaused);
    }
  }

  exitToMenu() {
    this.matchId++;
    this.isRunning = false;
    this.isPaused = false;
    this.isGameOver = false;
    this.isMouseDown = false;
    this.clearScene();
    if (window.sound) {
      window.sound.setMusicIntensity(false);
      if (window.sound.musicEnabled) window.sound.startMusic('lobby');
      else window.sound.stopMusic();
    }
  }

  triggerSuper() {
    if (!this.isRunning || this.isPaused) return;
    if (this.player && !this.player.isDead && this.player.isSuperReady && !this.player.jumpFly) {
      let aimAngle = this.player.mesh.rotation.y;

      if (this.input.isAiming && (this.input.aimX !== 0 || this.input.aimZ !== 0)) {
        aimAngle = Math.atan2(this.input.aimX, this.input.aimZ);
      } else if (this.hasMouseMoved && this.mouseWorldPos) {
        const dx = this.mouseWorldPos.x - this.player.mesh.position.x;
        const dz = this.mouseWorldPos.z - this.player.mesh.position.z;
        if (Math.hypot(dx, dz) > 0.5) {
          aimAngle = Math.atan2(dx, dz);
          this.player.mesh.rotation.y = aimAngle;
        }
      }

      this.player.castSuper(aimAngle);

      const sBtn = document.getElementById('superBtn');
      if (sBtn) {
        sBtn.classList.add('super-pulse');
        setTimeout(() => sBtn.classList.remove('super-pulse'), 200);
      }
    }
  }

  quickFire() {
    if (!this.isRunning || this.isPaused) return;
    if (!this.player || this.player.isDead || this.player.jumpFly) return;

    const px = this.player.mesh.position.x;
    const pz = this.player.mesh.position.z;
    const atkType = this.player.config.attackType;
    const attackRange = this.player.bulletRange || 20;
    const bypassWalls = (atkType === 'lob' || atkType === 'ricochet');

    let nearestLos = null;
    let minLosDist = Infinity;
    let nearestAny = null;
    let minAnyDist = Infinity;

    for (let i = 0; i < this.bots.length; i++) {
      const b = this.bots[i];
      if (!b || b.isDead) continue;
      if (this.gameMode === 'gemgrab' && b.team === this.player.team) continue;
      if (b.stealthTimer > 0) continue;

      const d = Math.hypot(b.mesh.position.x - px, b.mesh.position.z - pz);
      if (b.isInBush && b.poisonTicks <= 0 && b.revealTimer <= 0 && d > 8.5) continue;
      if (d > attackRange + (b.radius || 1.35)) continue;

      if (d < minAnyDist) {
        minAnyDist = d;
        nearestAny = b;
      }
      if (!bypassWalls && d < minLosDist && this.hasLineOfSight(this.player.mesh.position, b.mesh.position)) {
        minLosDist = d;
        nearestLos = b;
      }
    }

    const nearest = bypassWalls ? nearestAny : (nearestLos || nearestAny);
    const nearestDist = bypassWalls ? minAnyDist : (nearestLos ? minLosDist : minAnyDist);

    if (nearest) {
      const angle = Math.atan2(nearest.mesh.position.x - px, nearest.mesh.position.z - pz);
      this.player.mesh.rotation.y = angle;
      if (atkType === 'lob') {
        this.player.fire(angle, Math.max(6, Math.min(attackRange, nearestDist)));
      } else {
        this.player.fire(angle);
      }
      return;
    }

    let nearestBoxLos = null;
    let minBoxLosDist = Infinity;
    let nearestBoxAny = null;
    let minBoxAnyDist = Infinity;

    for (let i = 0; i < this.boxes.length; i++) {
      const box = this.boxes[i];
      if (box.isBroken) continue;
      const d = Math.hypot(box.mesh.position.x - px, box.mesh.position.z - pz);
      if (d > attackRange + (box.radius || 1.35)) continue;

      if (d < minBoxAnyDist) {
        minBoxAnyDist = d;
        nearestBoxAny = box;
      }
      if (!bypassWalls && d < minBoxLosDist && this.hasLineOfSight(this.player.mesh.position, box.mesh.position)) {
        minBoxLosDist = d;
        nearestBoxLos = box;
      }
    }

    const nearestBox = bypassWalls ? nearestBoxAny : (nearestBoxLos || nearestBoxAny);
    const nearestBoxDist = bypassWalls ? minBoxAnyDist : (nearestBoxLos ? minBoxLosDist : minBoxAnyDist);

    if (nearestBox) {
      const angle = Math.atan2(nearestBox.mesh.position.x - px, nearestBox.mesh.position.z - pz);
      this.player.mesh.rotation.y = angle;
      if (atkType === 'lob') {
        this.player.fire(angle, Math.max(6, Math.min(attackRange, nearestBoxDist)));
      } else {
        this.player.fire(angle);
      }
    } else {
      this.player.fire(this.player.mesh.rotation.y);
    }
  }

  start(selectedBrawlerKey, modeKey = 'showdown') {
    this.matchId++;
    const currentMatchId = this.matchId;
    this.gameMode = modeKey || 'showdown';
    this.isRunning = true;
    this.isPaused = false;
    this.isGameOver = false;
    this.isMouseDown = false;
    this.showdownFinaleTriggered = false;
    this.lastTime = performance.now();

    this.clearScene();
    this.build3DArena();

    const config = BRAWLERS[selectedBrawlerKey] || BRAWLERS.kolyan;
    const allKeys = Object.keys(BRAWLERS);
    const otherKeys = allKeys.filter(k => k !== selectedBrawlerKey);
    const shuffledKeys = [...otherKeys].sort(() => 0.5 - Math.random());

    const playerName = (window.ui && window.ui.state && window.ui.state.name) ? window.ui.state.name : 'Братан #1';
    const playerSkin = (window.ui && window.ui.state && window.ui.state.getSelectedSkin)
      ? window.ui.state.getSelectedSkin(config.id)
      : 'default';

    const botNames = [
      'Лёха Кастет', 'Гриша Шнырь', 'Димон Бритый',
      'Вася Мутный', 'Серый Утюг', 'Толик Бугор',
      'Паша Блатной', 'Юра Перо', 'Славик Чёткий'
    ];

    const pickRandomBotSkin = (bKey) => {
      const b = BRAWLERS[bKey];
      if (!b || !b.skins || b.skins.length === 0) return 'default';
      return Math.random() < 0.35 ? b.skins[Math.floor(Math.random() * b.skins.length)].id : 'default';
    };

    if (this.gameMode === 'gemgrab') {
      this.player = new Entity3D(this, 0, 56, config, false, playerName, 1, playerSkin);
      this.player.shieldTimer = 2.0;

      for (let i = 0; i < 2; i++) {
        const bKey = shuffledKeys[i % shuffledKeys.length];
        const bConfig = BRAWLERS[bKey];
        const bx = (i === 0) ? -14 : 14;
        const ally = new Entity3D(this, bx, 56, bConfig, true, `${botNames[i]} [${bConfig.name.split(' ')[0]}]`, 1, pickRandomBotSkin(bKey));
        ally.shieldTimer = 2.0;
        this.bots.push(ally);
      }

      for (let i = 0; i < 3; i++) {
        const bKey = shuffledKeys[(i + 2) % shuffledKeys.length];
        const bConfig = BRAWLERS[bKey];
        const rx = (i - 1) * 14;
        const enemy = new Entity3D(this, rx, -56, bConfig, true, `${botNames[i + 3]} [${bConfig.name.split(' ')[0]}]`, 2, pickRandomBotSkin(bKey));
        enemy.shieldTimer = 2.0;
        this.bots.push(enemy);
      }
    } else if (this.gameMode === 'blitz') {
      const spawn = this.getRandomSpawn(38, 52);
      this.player = new Entity3D(this, spawn.x, spawn.z, config, false, playerName, 0, playerSkin);
      this.player.shieldTimer = 2.0;
      this.player.reloadSpeed *= 0.78;

      for (let i = 0; i < 5; i++) {
        const bSpawn = this.getRandomSpawn(36, 56);
        const bKey = shuffledKeys[i % shuffledKeys.length];
        const bConfig = BRAWLERS[bKey];
        const bot = new Entity3D(this, bSpawn.x, bSpawn.z, bConfig, true, `${botNames[i]} [${bConfig.name.split(' ')[0]}]`, i + 1, pickRandomBotSkin(bKey));
        bot.shieldTimer = 2.0;
        bot.reloadSpeed *= 0.78;
        this.bots.push(bot);
      }
    } else {
      const spawn = this.getRandomSpawn(36, 58);
      this.player = new Entity3D(this, spawn.x, spawn.z, config, false, playerName, 0, playerSkin);
      this.player.shieldTimer = 1.8;

      for (let i = 0; i < 9; i++) {
        const bSpawn = this.getRandomSpawn(34, 62);
        const bKey = shuffledKeys[i % shuffledKeys.length];
        const bConfig = BRAWLERS[bKey];
        const bot = new Entity3D(this, bSpawn.x, bSpawn.z, bConfig, true, `${botNames[i]} [${bConfig.name.split(' ')[0]}]`, i + 1, pickRandomBotSkin(bKey));
        bot.shieldTimer = 1.8;
        this.bots.push(bot);
      }
    }

    this.createAimIndicator();

    if (this.player) {
      this._baseCamPos.copy(this.player.mesh.position).add(this.cameraOffset);
      this.camera.position.copy(this._baseCamPos);
      this.camera.lookAt(this.player.mesh.position.x, 1.2, this.player.mesh.position.z);
    }

    if (window.sound) {
      window.sound.setMusicIntensity(false);
      window.sound.startMusic('battle');
      window.sound.playCountdown(true);
    }

    if (window.ui && typeof window.ui.onMatchStarted === 'function') {
      window.ui.onMatchStarted(this.gameMode);
    }

    this._activeLoopMatchId = currentMatchId;
    this.animate();
  }

  clearScene() {
    const toRemove = [];
    this.scene.traverse((obj) => {
      if (obj.userData && obj.userData.isDynamic) {
        toRemove.push(obj);
      }
    });
    toRemove.forEach(obj => {
      if (obj.parent) obj.parent.remove(obj);
      disposeDynamicObject(obj);
    });
    this.boxes.forEach(box => {
      if (box.isBroken && box.mesh) disposeDynamicObject(box.mesh);
    });

    this.walls = [];
    this.bushes = [];
    this.boxes = [];
    this.pickups = [];
    this.gems = [];
    this.floatingLabels = [];
    this._labelPool = [];
    this.particles = [];
    this._particlePool = [];
    this.projectiles = [];
    this._projectilePools = {};
    this._muzzleFlashPool = [];
    this._hitImpactPool = [];
    this._shockwavePool = [];
    this._wallBumpMats = [];
    this._dynamicLights = [];
    this.traps = [];
    this.zones = [];
    this.jumpPads = [];
    this.boostPads = [];
    this.activeEffects = [];
    this.bots = [];
    this.player = null;
    this.groundMesh = null;
    this.aimIndicator = null;
    this.aimLobCircle = null;
    this.aimLobDots = [];
    if (this._sharedLobGeos) {
      this._sharedLobGeos.ring.dispose();
      this._sharedLobGeos.fill.dispose();
      this._sharedLobGeos.shadow.dispose();
      this._sharedLobGeos = null;
    }
    if (this._sharedFxGeos) {
      Object.values(this._sharedFxGeos).forEach(g => {
        if (g && g.dispose) g.dispose();
      });
      this._sharedFxGeos = null;
    }
    this.ambientMotes = null;
    this._centerCrystals = [];
    this._bushPhase = 0;
    this.shakeIntensity = 0;
    this.respawnCrateTimer = 0;

    if (this._flashLights) {
      for (const fl of this._flashLights) {
        fl.intensity = 0;
        fl.userData.timer = 0;
      }
    }

    this.poisonGas.radius = 92;
    this.poisonGas.mesh = null;
    this.poisonGas.groundRing = null;
    this.poisonGas.outerFloor = null;
    this.poisonGas.rim = null;

    this.modeState = {
      gemMineTimer: 2.0,
      gemMineRing: null,
      blueGems: 0,
      redGems: 0,
      countdownTeam: 0,
      countdownTimer: 12.0,
      blitzTimer: 90.0
    };

    this.matchStats = {
      damageDealt: 0,
      boxesBroken: 0,
      starsCollected: 0,
      gemsCollected: 0,
      kills: 0,
      shotsFired: 0,
      shotsHit: 0,
      duration: 0
    };
  }

  getRandomSpawn(minR = 32, maxR = 58) {
    for (let attempt = 0; attempt < 35; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = minR + Math.random() * (maxR - minR);
      const sx = Math.sin(angle) * dist;
      const sz = Math.cos(angle) * dist;
      if (!this.isPointBlocked(sx, sz, 2.4)) {
        return { x: sx, z: sz };
      }
    }
    return { x: 0, z: 46 };
  }

  isPointBlocked(x, z, padding = 1.5) {
    if (Math.abs(x) > 88 || Math.abs(z) > 88) return true;
    for (const w of this.walls) {
      if (Math.abs(x - w.x) < (w.w / 2 + padding) && Math.abs(z - w.z) < (w.d / 2 + padding)) {
        return true;
      }
    }
    return false;
  }

  hasLineOfSight(posA, posB) {
    const dist = Math.hypot(posB.x - posA.x, posB.z - posA.z);
    const steps = Math.max(6, Math.ceil(dist / 2.2));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = posA.x + (posB.x - posA.x) * t;
      const pz = posA.z + (posB.z - posA.z) * t;
      for (const w of this.walls) {
        if (Math.abs(px - w.x) < w.w / 2 && Math.abs(pz - w.z) < w.d / 2) {
          return false;
        }
      }
    }
    return true;
  }

  // Луч до ближайшей стены для точного предпросмотра прицела и рикошета
  castWallRay(startX, startZ, dirX, dirZ, maxDist) {
    const step = 0.7;
    const totalSteps = Math.ceil(maxDist / step);
    let prevX = startX;
    let prevZ = startZ;

    for (let i = 1; i <= totalSteps; i++) {
      const d = Math.min(maxDist, i * step);
      const px = startX + dirX * d;
      const pz = startZ + dirZ * d;
      if (Math.abs(px) >= 91.5 || Math.abs(pz) >= 91.5) {
        return { hit: true, dist: d, x: px, z: pz, nx: Math.abs(px) >= 91.5 ? -Math.sign(px) : 0, nz: Math.abs(pz) >= 91.5 ? -Math.sign(pz) : 0 };
      }
      for (const w of this.walls) {
        if (Math.abs(px - w.x) < w.w / 2 && Math.abs(pz - w.z) < w.d / 2) {
          const ox = (w.w / 2) - Math.abs(prevX - w.x);
          const oz = (w.d / 2) - Math.abs(prevZ - w.z);
          let nx = 0, nz = 0;
          if (ox < oz) nx = prevX >= w.x ? 1 : -1;
          else nz = prevZ >= w.z ? 1 : -1;
          return { hit: true, dist: d, x: prevX, z: prevZ, nx, nz };
        }
      }
      prevX = px;
      prevZ = pz;
    }
    return { hit: false, dist: maxDist, x: startX + dirX * maxDist, z: startZ + dirZ * maxDist, nx: 0, nz: 0 };
  }

  // =========================================================
  // 3D ПРИЦЕЛЬНЫЙ ИНДИКАТОР ПОД ТИП ОРУЖИЯ
  // =========================================================
  createAimIndicator() {
    const group = new THREE.Group();

    const lineMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false
    }));
    const lineMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1), lineMat);
    lineMesh.rotation.x = -Math.PI / 2;
    group.add(lineMesh);

    const tipMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0xfacc15, transparent: true, opacity: 0.85, depthWrite: false
    }));
    const tipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.5, 3), tipMat);
    tipMesh.rotation.x = Math.PI / 2;
    group.add(tipMesh);

    // Конус разброса (дробовик / пар / веер монет / 126° дуга Зураба)
    const coneMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false
    }));
    const coneMesh = new THREE.Mesh(new THREE.CircleGeometry(1, 24, -Math.PI / 2 - 0.35, 0.7), coneMat);
    coneMesh.rotation.x = -Math.PI / 2;
    coneMesh.position.y = 0.09;
    coneMesh.visible = false;
    group.add(coneMesh);

    // Чёткая светящаяся кромка по дуге сектора (Зураб / дробовик / пар)
    const coneRimMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0xd97706, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false
    }));
    const coneRim = new THREE.Mesh(new THREE.RingGeometry(0.94, 1.0, 28, 1, -Math.PI / 2 - 0.35, 0.7), coneRimMat);
    coneRim.rotation.x = -Math.PI / 2;
    coneRim.position.y = 0.11;
    coneRim.visible = false;
    group.add(coneRim);

    // Линия первого рикошета для Люськи (геометрия заранее повернута в XZ, чтобы rotation.y работал точно!)
    const bounceGeo = new THREE.PlaneGeometry(0.55, 1);
    bounceGeo.rotateX(-Math.PI / 2);
    const bounceMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0xec4899, transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false
    }));
    const bounceLine = new THREE.Mesh(bounceGeo, bounceMat);
    bounceLine.visible = false;
    bounceLine.userData.isDynamic = true;
    this.scene.add(bounceLine);

    // Точка отскока на стене и стрелка конца рикошета (переиспользуемые)
    const bouncePoint = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.88, 16),
      applySRGB(new THREE.MeshBasicMaterial({ color: 0xfbcfe8, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }))
    );
    bouncePoint.rotation.x = -Math.PI / 2;
    bouncePoint.visible = false;
    bouncePoint.userData.isDynamic = true;
    this.scene.add(bouncePoint);

    const bounceTipGeo = new THREE.ConeGeometry(0.68, 1.25, 3);
    bounceTipGeo.rotateX(Math.PI / 2);
    const bounceTip = new THREE.Mesh(
      bounceTipGeo,
      applySRGB(new THREE.MeshBasicMaterial({ color: 0xfbcfe8, transparent: true, opacity: 0.88, depthWrite: false }))
    );
    bounceTip.visible = false;
    bounceTip.userData.isDynamic = true;
    this.scene.add(bounceTip);

    // Радиус взрыва ракеты Дона Карапуза
    const blastRing = new THREE.Mesh(
      new THREE.RingGeometry(4.15, 4.65, 28),
      applySRGB(new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false }))
    );
    blastRing.rotation.x = -Math.PI / 2;
    blastRing.position.y = 0.11;
    blastRing.visible = false;
    blastRing.userData.isDynamic = true;
    this.scene.add(blastRing);

    group.userData = {
      lineMesh, tipMesh, coneMesh, coneRim,
      bounceLine, bouncePoint, bounceTip, blastRing,
      isDynamic: true
    };
    group.visible = false;
    this.aimIndicator = group;
    this.scene.add(group);

    // Круг зоны падения + перекрестие + дуга точек для артиллерии (Жора Бомбила)
    const lobGeos = this.getSharedLobGeos();
    const lobGrp = new THREE.Group();
    const lobRingMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0x84cc16, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false
    }));
    const lobRing = new THREE.Mesh(lobGeos.ring, lobRingMat);
    lobRing.userData.sharedGeo = true;
    lobRing.position.y = 0.12;
    lobGrp.add(lobRing);

    const lobFillMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0x84cc16, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false
    }));
    const lobFill = new THREE.Mesh(lobGeos.fill, lobFillMat);
    lobFill.userData.sharedGeo = true;
    lobFill.position.y = 0.1;
    lobGrp.add(lobFill);

    const lobCenterDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 14),
      applySRGB(new THREE.MeshBasicMaterial({ color: 0xd9f99d, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }))
    );
    lobCenterDot.rotation.x = -Math.PI / 2;
    lobCenterDot.position.y = 0.14;
    lobGrp.add(lobCenterDot);

    lobGrp.userData = { isDynamic: true, lobRing, lobFill, lobRingMat, lobFillMat };
    lobGrp.visible = false;
    this.aimLobCircle = lobGrp;
    this.scene.add(lobGrp);

    // Переиспользуемые точки параболической траектории броска покрышки (без аллокаций в кадре)
    this.aimLobDots = [];
    const dotGeo = new THREE.SphereGeometry(0.28, 8, 8);
    const dotMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0xa3e635, transparent: true, opacity: 0.78, depthWrite: false
    }));
    for (let i = 0; i < 6; i++) {
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.visible = false;
      dot.userData.isDynamic = true;
      dot.userData.sharedGeo = i > 0;
      this.scene.add(dot);
      this.aimLobDots.push(dot);
    }
  }

  getPlayerLobDistance() {
    if (!this.player) return 18;
    const maxR = this.player.bulletRange || 28;
    if (this.input.isAiming) {
      return 6 + Math.min(1, Math.max(0.15, this.input.aimMag || 0.75)) * (maxR - 6);
    }
    if (this.hasMouseMoved && this.mouseWorldPos) {
      const d = this.player.mesh.position.distanceTo(this.mouseWorldPos);
      return Math.max(6, Math.min(maxR, d));
    }
    return maxR * 0.75;
  }

  updateAimIndicator() {
    const hideAll = () => {
      if (this.aimIndicator) {
        const ud = this.aimIndicator.userData;
        this.aimIndicator.visible = false;
        ud.bounceLine.visible = false;
        ud.bouncePoint.visible = false;
        ud.bounceTip.visible = false;
        ud.blastRing.visible = false;
      }
      if (this.aimLobCircle) this.aimLobCircle.visible = false;
      if (this.aimLobDots) {
        for (let i = 0; i < this.aimLobDots.length; i++) this.aimLobDots[i].visible = false;
      }
    };

    if (!this.aimIndicator || !this.player || this.player.isDead || this.player.jumpFly) {
      hideAll();
      return;
    }

    const showAim = this.input.isAiming || this.hasMouseMoved || this.isMouseDown;
    if (!showAim) {
      hideAll();
      return;
    }

    const angle = this.player.mesh.rotation.y;
    const dirX = Math.sin(angle);
    const dirZ = Math.cos(angle);
    const px = this.player.mesh.position.x;
    const pz = this.player.mesh.position.z;
    const fullRange = this.player.bulletRange || 20;
    const atkType = this.player.config.attackType;
    const isSuper = this.player.isSuperReady;
    const color = isSuper ? 0xfacc15 : (this.player.config.color || 0x38bdf8);
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.01);

    const { lineMesh, tipMesh, coneMesh, coneRim, bounceLine, bouncePoint, bounceTip, blastRing } = this.aimIndicator.userData;
    this.aimIndicator.position.set(px, 0, pz);
    this.aimIndicator.rotation.y = angle;
    this.aimIndicator.visible = true;

    bounceLine.visible = false;
    bouncePoint.visible = false;
    bounceTip.visible = false;
    blastRing.visible = false;
    coneMesh.visible = false;
    coneRim.visible = false;
    lineMesh.visible = false;
    tipMesh.visible = false;
    if (this.aimLobCircle) this.aimLobCircle.visible = false;
    if (this.aimLobDots) {
      for (let i = 0; i < this.aimLobDots.length; i++) this.aimLobDots[i].visible = false;
    }

    if (atkType === 'lob') {
      const targetDist = this.getPlayerLobDistance();
      const tx = Math.max(-88, Math.min(88, px + dirX * targetDist));
      const tz = Math.max(-88, Math.min(88, pz + dirZ * targetDist));
      const zhoraSS = BRAWLERS.zhora.superStats;
      const blastR = this.player.hasStarPower ? zhoraSS.blastRadiusWithSP : zhoraSS.blastRadius;
      const rScale = blastR / (this._sharedLobGeos ? this._sharedLobGeos.baseR : zhoraSS.blastRadius);

      this.aimLobCircle.position.set(tx, 0, tz);
      this.aimLobCircle.scale.set(rScale, 1, rScale);
      const lud = this.aimLobCircle.userData;
      if (lud.lobRingMat) {
        setSRGBHex(lud.lobRingMat.color, isSuper ? 0xfacc15 : 0x84cc16);
        lud.lobRingMat.opacity = 0.68 + pulse * 0.24;
      }
      if (lud.lobFillMat) {
        setSRGBHex(lud.lobFillMat.color, isSuper ? 0xfacc15 : 0x84cc16);
        lud.lobFillMat.opacity = 0.16 + pulse * 0.10;
      }
      this.aimLobCircle.visible = true;

      // Параболическая дуга точек от игрока до центра круга падения
      const dotCount = this.aimLobDots.length;
      for (let i = 0; i < dotCount; i++) {
        const t = (i + 1) / (dotCount + 1);
        const dot = this.aimLobDots[i];
        dot.position.set(
          px + (tx - px) * t,
          1.0 + Math.sin(t * Math.PI) * 5.6 - t * 0.65,
          pz + (tz - pz) * t
        );
        const ds = 0.72 + Math.sin(t * Math.PI) * 0.45;
        dot.scale.setScalar(ds);
        dot.visible = true;
      }
    } else if (atkType === 'cleave' || atkType === 'shotgun' || atkType === 'steam' || atkType === 'triple') {
      // 2.2 рад = 126.05° (точно совпадает с fov = 2.2 в Entity3D.fire()!)
      const spreadAngle = atkType === 'cleave' ? 2.2 : (atkType === 'shotgun' ? 0.62 : (atkType === 'steam' ? 0.5 : 0.56));
      coneMesh.visible = true;
      coneRim.visible = true;
      const coneKey = `${atkType}_${fullRange}_${spreadAngle}`;
      if (coneMesh.userData.coneKey !== coneKey) {
        coneMesh.geometry.dispose();
        coneMesh.geometry = new THREE.CircleGeometry(fullRange, 28, -Math.PI / 2 - spreadAngle / 2, spreadAngle);
        coneMesh.userData.coneKey = coneKey;
        coneRim.geometry.dispose();
        coneRim.geometry = new THREE.RingGeometry(Math.max(0.5, fullRange - 0.38), fullRange, 30, 1, -Math.PI / 2 - spreadAngle / 2, spreadAngle);
      }
      setSRGBHex(coneMesh.material.color, color);
      coneMesh.material.opacity = (atkType === 'cleave' ? 0.24 : 0.20) + (isSuper ? 0.08 : 0) + pulse * 0.04;
      coneMesh.rotation.z = 0;
      setSRGBHex(coneRim.material.color, isSuper ? 0xfef08a : color);
      coneRim.material.opacity = 0.62 + pulse * 0.22;
      coneRim.rotation.z = 0;
    } else {
      const ray = this.castWallRay(px, pz, dirX, dirZ, fullRange);
      const drawLen = Math.max(1.5, ray.dist);
      lineMesh.visible = true;
      tipMesh.visible = true;
      setSRGBHex(lineMesh.material.color, color);
      lineMesh.scale.set(1, drawLen, 1);
      lineMesh.position.set(0, 0.08, drawLen / 2 + 1.0);
      setSRGBHex(tipMesh.material.color, isSuper ? 0xfef08a : 0xffffff);
      tipMesh.position.set(0, 0.12, drawLen + 1.3);

      if (atkType === 'rocket') {
        blastRing.visible = true;
        const rScale = this.player.hasStarPower ? 1.2 : 1.0;
        blastRing.scale.set(rScale, rScale, 1);
        blastRing.position.set(px + dirX * drawLen, 0.11, pz + dirZ * drawLen);
      } else if (atkType === 'ricochet' && ray.hit && (ray.nx !== 0 || ray.nz !== 0)) {
        // Отражение вектора от нормали стены + точный предпросмотр первого рикошета
        const refX = ray.nx !== 0 ? -dirX : dirX;
        const refZ = ray.nz !== 0 ? -dirZ : dirZ;
        const refAngle = Math.atan2(refX, refZ);
        const remDist = Math.min(20, (fullRange - ray.dist) + 12);
        const r2 = this.castWallRay(ray.x, ray.z, refX, refZ, remDist);
        const len2 = Math.max(1.2, r2.dist);

        bouncePoint.visible = true;
        bouncePoint.position.set(ray.x, 0.11, ray.z);
        const bpScale = 0.85 + pulse * 0.25;
        bouncePoint.scale.set(bpScale, bpScale, 1);

        bounceLine.visible = true;
        bounceLine.scale.set(1, 1, len2);
        bounceLine.position.set(ray.x + refX * (len2 * 0.5), 0.095, ray.z + refZ * (len2 * 0.5));
        bounceLine.rotation.set(0, refAngle, 0);
        setSRGBHex(bounceLine.material.color, isSuper ? 0xfacc15 : 0xf472b6);
        bounceLine.material.opacity = 0.58 + pulse * 0.20;

        bounceTip.visible = true;
        bounceTip.position.set(ray.x + refX * (len2 + 0.3), 0.13, ray.z + refZ * (len2 + 0.3));
        bounceTip.rotation.set(0, refAngle, 0);
        setSRGBHex(bounceTip.material.color, isSuper ? 0xfef08a : 0xfbcfe8);
      }
    }
  }

  // =========================================================
  // ПОСТРОЕНИЕ 3D АРЕНЫ И ОКРУЖАЮЩЕГО ГОРОДА
  // =========================================================
  buildOuterCityscape() {
    // Темная подложка за пределами стен, чтобы никогда не было видно пустоты
    const outerSlab = new THREE.Mesh(
      new THREE.PlaneGeometry(360, 360),
      applySRGB(new THREE.MeshBasicMaterial({ color: 0x050811 }))
    );
    outerSlab.rotation.x = -Math.PI / 2;
    outerSlab.position.y = -0.05;
    outerSlab.userData.isDynamic = true;
    this.scene.add(outerSlab);

    const bldgMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.18 }));
    const winMatYellow = applySRGB(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    const winMatCyan = applySRGB(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    const winSlitWarm = applySRGB(new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    const winSlitCool = applySRGB(new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }));

    const rings = [
      { x: -116, z: -80, w: 18, d: 24, h: 24 }, { x: -116, z: -20, w: 20, d: 30, h: 32 },
      { x: -116, z: 40, w: 18, d: 26, h: 20 }, { x: -116, z: 88, w: 22, d: 22, h: 28 },
      { x: 116, z: -76, w: 20, d: 28, h: 26 }, { x: 116, z: -14, w: 18, d: 24, h: 34 },
      { x: 116, z: 46, w: 20, d: 26, h: 22 }, { x: 116, z: 90, w: 22, d: 20, h: 29 },
      { x: -72, z: -116, w: 28, d: 18, h: 28 }, { x: -14, z: -116, w: 32, d: 18, h: 36 },
      { x: 48, z: -116, w: 26, d: 18, h: 24 }, { x: -66, z: 116, w: 28, d: 18, h: 24 },
      { x: 8, z: 116, w: 30, d: 18, h: 30 }, { x: 70, z: 116, w: 24, d: 18, h: 22 }
    ];

    rings.forEach((b, idx) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), bldgMat);
      m.position.set(b.x, b.h / 2 - 0.1, b.z);
      m.userData.isDynamic = true;
      this.scene.add(m);

      // Светящаяся неоновая корона на крыше дальнего здания
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(b.w * 0.72, 0.75, b.d * 0.72),
        idx % 2 === 0 ? winMatCyan : winMatYellow
      );
      strip.position.set(b.x, b.h - 1.1, b.z);
      strip.userData.isDynamic = true;
      this.scene.add(strip);

      // Ряды светящихся окон на ночном силуэте
      for (let row = 0; row < 3; row++) {
        const yOff = 6.5 + row * 5.2;
        if (yOff >= b.h - 2.5) break;
        const slit = new THREE.Mesh(
          new THREE.BoxGeometry(b.w + 0.18, 0.55, b.d * 0.56),
          (idx + row) % 2 === 0 ? winSlitWarm : winSlitCool
        );
        slit.position.set(b.x, yOff, b.z);
        slit.userData.isDynamic = true;
        this.scene.add(slit);
      }
    });
  }

  buildFloorDetails(layout) {
    // Лужи на асфальте / брусчатке с мягким затуханием краёв (бликуют под фонарями и envMap)
    const puddleAlpha = TextureFactory.createPuddleAlphaMap();
    const puddleMat = applySRGB(new THREE.MeshStandardMaterial({
      color: 0x0b1628,
      roughness: 0.08,
      metalness: 0.72,
      alphaMap: puddleAlpha,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    }));
    const puddleCoords = [
      { x: -16, z: -12, r: 5.2, sx: 1.45, sz: 0.9, rot: 0.4 },
      { x: 18, z: 14, r: 4.5, sx: 1.3, sz: 0.92, rot: -0.7 },
      { x: -26, z: 26, r: 4.2, sx: 1.5, sz: 0.82, rot: 1.1 },
      { x: 28, z: -24, r: 4.8, sx: 1.35, sz: 0.9, rot: -0.3 },
      { x: 4, z: 32, r: 3.8, sx: 1.2, sz: 1.0, rot: 0.2 }
    ];
    for (const p of puddleCoords) {
      if (this.isPointBlocked(p.x, p.z, 2.2)) continue;
      const pud = new THREE.Mesh(new THREE.PlaneGeometry(p.r * 2, p.r * 2), puddleMat);
      pud.rotation.x = -Math.PI / 2;
      pud.rotation.z = p.rot;
      pud.scale.set(p.sx, p.sz, 1);
      pud.position.set(p.x, 0.02, p.z);
      pud.receiveShadow = true;
      pud.userData.isDynamic = true;
      this.scene.add(pud);
    }

    // Дренажные металлические люки по краям проходов
    const grateMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.82, roughness: 0.35 }));
    const rimMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.4 }));
    const grateSpots = [
      { x: -14, z: 14 }, { x: 14, z: -14 },
      { x: -34, z: -8 }, { x: 34, z: 8 }
    ];
    for (const g of grateSpots) {
      if (this.isPointBlocked(g.x, g.z, 1.8)) continue;
      const gg = new THREE.Group();
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.05, 2.1), rimMat);
      frame.position.y = 0.025;
      gg.add(frame);
      for (let s = -0.65; s <= 0.66; s += 0.43) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.07, 0.14), grateMat);
        bar.position.set(0, 0.035, s);
        gg.add(bar);
      }
      gg.position.set(g.x, 0, g.z);
      gg.userData.isDynamic = true;
      this.scene.add(gg);
    }

    // Неоновые угловые маяки по периметру арены
    const beaconBaseMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.3 }));
    const beaconColor = this.gameMode === 'gemgrab' ? 0xd946ef : (this.gameMode === 'blitz' ? 0x38bdf8 : 0xfacc15);
    const beaconCoreMat = applySRGB(new THREE.MeshBasicMaterial({ color: beaconColor }));
    const glowTex = TextureFactory.createGlowTexture();
    const corners = [[-90, -90], [90, -90], [-90, 90], [90, 90]];
    for (const [cx, cz] of corners) {
      const bg = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 5.2, 8), beaconBaseMat);
      post.position.y = 2.6;
      bg.add(post);
      const crystal = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 10), beaconCoreMat);
      crystal.position.y = 5.5;
      bg.add(crystal);
      const halo = new THREE.Sprite(applySRGB(new THREE.SpriteMaterial({
        map: glowTex,
        color: beaconColor,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })));
      halo.scale.set(4.5, 4.5, 1);
      halo.position.y = 5.5;
      bg.add(halo);
      bg.position.set(cx, 0, cz);
      bg.userData.isDynamic = true;
      this.scene.add(bg);
    }
  }

  buildCenterLandmark(layout) {
    const centerPadGeo = new THREE.CylinderGeometry(5.6, 6.2, 0.22, 8);
    const centerPadMat = applySRGB(new THREE.MeshStandardMaterial({
      color: this.gameMode === 'gemgrab' ? 0x1e1b4b : 0x172030,
      roughness: 0.42,
      metalness: 0.55
    }));
    const centerPad = new THREE.Mesh(centerPadGeo, centerPadMat);
    centerPad.position.set(0, 0.11, 0);
    centerPad.receiveShadow = true;
    centerPad.userData.isDynamic = true;
    this.scene.add(centerPad);

    const accentColor = this.gameMode === 'gemgrab' ? 0xd946ef : (this.gameMode === 'blitz' ? 0x38bdf8 : 0xfacc15);
    const centerRingGeo = new THREE.RingGeometry(4.5, 5.25, 32);
    const centerRingMat = applySRGB(new THREE.MeshBasicMaterial({
      color: accentColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88
    }));
    const centerRing = new THREE.Mesh(centerRingGeo, centerRingMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.set(0, 0.23, 0);
    centerRing.userData.isDynamic = true;
    this.scene.add(centerRing);
    this.modeState.gemMineRing = centerRing;

    const glowTex = TextureFactory.createGlowTexture();
    const coreHalo = new THREE.Sprite(applySRGB(new THREE.SpriteMaterial({
      map: glowTex,
      color: accentColor,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })));
    coreHalo.scale.set(8.5, 8.5, 1);
    coreHalo.position.set(0, 0.6, 0);
    coreHalo.userData.isDynamic = true;
    this.scene.add(coreHalo);

    if (this.gameMode === 'gemgrab') {
      // Светящаяся кристаллическая жила в центре шахты
      const pit = new THREE.Mesh(
        new THREE.CylinderGeometry(2.3, 2.8, 0.28, 12),
        applySRGB(new THREE.MeshStandardMaterial({ color: 0x090514, roughness: 0.3, metalness: 0.7 }))
      );
      pit.position.set(0, 0.18, 0);
      pit.userData.isDynamic = true;
      this.scene.add(pit);

      const shardGeo = new (THREE.OctahedronGeometry || THREE.ConeGeometry)(0.52, 0);
      const shardMat = applySRGB(new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0xa21caf,
        emissiveIntensity: 0.9,
        roughness: 0.15,
        metalness: 0.4
      }));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = i === 0 ? 0 : 1.35;
        const shard = new THREE.Mesh(shardGeo, shardMat);
        shard.scale.set(i === 0 ? 1.3 : 0.75, i === 0 ? 2.4 : 1.45, i === 0 ? 1.3 : 0.75);
        shard.position.set(Math.sin(a) * r, i === 0 ? 1.15 : 0.72, Math.cos(a) * r);
        shard.rotation.set((i % 2) * 0.28, a, (i % 3 - 1) * 0.24);
        shard.userData = { isDynamic: true, baseY: shard.position.y, phase: i * 1.1 };
        this.scene.add(shard);
        this._centerCrystals.push(shard);
      }
      if (this.settings.quality !== 'low') {
        const mineLight = new THREE.PointLight(0xd946ef, 1.8, 18, 1.8);
        setSRGBHex(mineLight.color, 0xd946ef);
        mineLight.position.set(0, 2.2, 0);
        mineLight.userData.isDynamic = true;
        this.scene.add(mineLight);
        this._dynamicLights.push(mineLight);
      }
    } else {
      // Стальные заклепки по краям центральной платформы
      const rivetMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.25 }));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rv = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.12, 8), rivetMat);
        rv.position.set(Math.sin(a) * 5.35, 0.24, Math.cos(a) * 5.35);
        rv.userData.isDynamic = true;
        this.scene.add(rv);
      }
    }
  }

  initAmbientMotes() {
    if (this.settings.quality === 'low') return;
    if (typeof THREE.Points === 'undefined' || typeof THREE.BufferGeometry === 'undefined' || typeof THREE.Float32BufferAttribute === 'undefined') return;
    const count = this.settings.quality === 'high' ? 120 : 65;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 140;
      positions[i * 3 + 1] = 0.6 + Math.random() * 8.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 140;
      velocities[i * 3] = (Math.random() - 0.5) * 0.9;
      velocities[i * 3 + 1] = 0.2 + Math.random() * 0.45;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.9;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const moteColor = this.gameMode === 'gemgrab' ? 0xe879f9 : (this.gameMode === 'blitz' ? 0x7dd3fc : 0xfde047);
    const mat = applySRGB(new THREE.PointsMaterial({
      color: moteColor,
      map: TextureFactory.createGlowTexture(),
      size: 0.95,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    const pts = new THREE.Points(geo, mat);
    pts.userData = { isDynamic: true, velocities, count };
    this.scene.add(pts);
    this.ambientMotes = pts;
  }

  build3DArena() {
    const layout = ARENA_LAYOUTS[this.gameMode] || ARENA_LAYOUTS.showdown;
    this.scene.background = new THREE.Color(layout.bgColor);
    setSRGBHex(this.scene.background, layout.bgColor);
    if (this.scene.fog) setSRGBHex(this.scene.fog.color, layout.bgColor);

    this.buildOuterCityscape();

    // 1. Пол (брусчатка / шахта / автосервис с мокрым отблеском)
    const isLowQ = this.settings.quality === 'low';
    const groundGeo = new THREE.PlaneGeometry(190, 190);
    const groundTexture = TextureFactory.createGroundTexture(layout.theme);
    const groundBump = isLowQ ? null : TextureFactory.createGroundBumpMap();
    const groundRough = isLowQ ? null : TextureFactory.createGroundRoughnessMap();

    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTexture,
      bumpMap: groundBump,
      bumpScale: isLowQ ? 0 : 0.14,
      roughnessMap: groundRough,
      roughness: 0.88,
      metalness: 0.18
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.userData.isDynamic = true;
    this.groundMesh = ground;
    this.scene.add(ground);

    this.buildCenterLandmark(layout);

    if (this.gameMode === 'gemgrab') {
      const createBaseMark = (zPos, colHex) => {
        const bRing = new THREE.Mesh(
          new THREE.RingGeometry(5.2, 6.0, 32),
          applySRGB(new THREE.MeshBasicMaterial({ color: colHex, side: THREE.DoubleSide, transparent: true, opacity: 0.72 }))
        );
        bRing.rotation.x = -Math.PI / 2;
        bRing.position.set(0, 0.08, zPos);
        bRing.userData.isDynamic = true;
        this.scene.add(bRing);
      };
      createBaseMark(56, 0x38bdf8);
      createBaseMark(-56, 0xef4444);
    }

    // 2. Ядовитая зона (Showdown) с текстурированным движущимся дымом (упрощается на «Низкой»)
    if (this.gameMode === 'showdown') {
      const hazardTex = TextureFactory.createHazardRingTexture();
      const groundRingGeo = new THREE.RingGeometry(93.8, 96.5, 64);
      const groundRingMat = applySRGB(new THREE.MeshBasicMaterial({
        map: hazardTex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.96,
        depthWrite: false
      }));
      this.poisonGas.groundRing = new THREE.Mesh(groundRingGeo, groundRingMat);
      this.poisonGas.groundRing.rotation.x = -Math.PI / 2;
      this.poisonGas.groundRing.position.y = 0.08;
      this.poisonGas.groundRing.userData.isDynamic = true;
      this.scene.add(this.poisonGas.groundRing);

      const outerFloorGeo = new THREE.RingGeometry(95, 145, 64);
      const outerFloorMat = applySRGB(new THREE.MeshBasicMaterial({
        color: 0x581c87,
        transparent: true,
        opacity: isLowQ ? 0.50 : 0.56,
        side: THREE.DoubleSide,
        depthWrite: false
      }));
      this.poisonGas.outerFloor = new THREE.Mesh(outerFloorGeo, outerFloorMat);
      this.poisonGas.outerFloor.rotation.x = -Math.PI / 2;
      this.poisonGas.outerFloor.position.y = 0.05;
      this.poisonGas.outerFloor.userData.isDynamic = true;
      this.scene.add(this.poisonGas.outerFloor);

      if (!isLowQ) {
        this.ensurePoisonStormHighLayers();
      }
    }

    // 3. Стены и гаражи карты
    for (const w of layout.walls) {
      this.createWall(w.x, w.z, w.w, w.d, w.h, w.variant, w.isGarage);
    }

    // Периметральные стены
    const pHeight = 6.0;
    const pThickness = 4.0;
    const pSpan = 194;
    this.createWall(0, -94, pSpan, pThickness, pHeight, 'slate', false, 16, 1);
    this.createWall(0, 94, pSpan, pThickness, pHeight, 'slate', false, 16, 1);
    this.createWall(-94, 0, pThickness, pSpan, pHeight, 'slate', false, 16, 1);
    this.createWall(94, 0, pThickness, pSpan, pHeight, 'slate', false, 16, 1);

    // Детализация пола и угловые маяки
    this.buildFloorDetails(layout);

    // 4. Уличные фонари
    const lampCorners = [
      { x: -22, z: -22 }, { x: 22, z: -22 },
      { x: -22, z: 22 }, { x: 22, z: 22 }
    ];
    for (const lc of lampCorners) {
      this.createStreetLamp(lc.x, lc.z);
    }

    // 5. Кусты
    for (const b of layout.bushes) {
      this.createBush(b.x, b.z, b.r);
    }

    // 6. Ящики с хабаром
    for (const p of layout.boxes) {
      this.boxes.push(new LootBox3D(this, p.x, p.z));
    }

    // 7. Интерактивные Прыжковые Трамплины (Jump Pads)
    for (const jp of layout.jumpPads) {
      this.jumpPads.push(new JumpPad3D(this, jp.x, jp.z, jp.tx, jp.tz));
    }

    // 8. Платформы ускорения и лечения (Boost / Heal Pads)
    for (const bp of layout.boostPads) {
      this.boostPads.push(new BoostPad3D(this, bp.x, bp.z, bp.kind));
    }

    // 9. Атмосферная пыль и искры в воздухе
    this.initAmbientMotes();
  }

  createStreetLamp(x, z) {
    const group = new THREE.Group();
    const metalMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.28 }));
    const basePedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.56, 0.7, 8),
      applySRGB(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75, metalness: 0.2 }))
    );
    basePedestal.position.y = 0.35;
    basePedestal.castShadow = true;
    group.add(basePedestal);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 7.6, 8), metalMat);
    pole.position.y = 3.8;
    pole.castShadow = true;
    group.add(pole);

    // Кронштейн-гусак, направленный к центру арены
    const toCenterAngle = Math.atan2(-x, -z);
    const armPivot = new THREE.Group();
    armPivot.position.y = 7.45;
    armPivot.rotation.y = toCenterAngle;

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 1.85), metalMat);
    arm.position.set(0, 0.1, 0.85);
    armPivot.add(arm);

    const hood = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 0.45, 10),
      metalMat
    );
    hood.position.set(0, -0.05, 1.65);
    armPivot.add(hood);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 10, 10),
      applySRGB(new THREE.MeshBasicMaterial({ color: 0xfff3c4 }))
    );
    bulb.position.set(0, -0.28, 1.65);
    armPivot.add(bulb);

    const haloSprite = new THREE.Sprite(applySRGB(new THREE.SpriteMaterial({
      map: TextureFactory.createGlowTexture(),
      color: 0xfde68a,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })));
    haloSprite.scale.set(4.8, 4.8, 1);
    haloSprite.position.set(0, -0.28, 1.65);
    armPivot.add(haloSprite);

    if (this.settings.quality !== 'low') {
      const lampLight = new THREE.PointLight(0xffd9a0, 1.35, 24, 1.8);
      setSRGBHex(lampLight.color, 0xffd9a0);
      lampLight.position.set(0, -0.45, 1.65);
      armPivot.add(lampLight);
      this._dynamicLights.push(lampLight);
    }

    const haloFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      applySRGB(new THREE.MeshBasicMaterial({
        map: TextureFactory.createGlowTexture(),
        color: 0xfef08a,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }))
    );
    haloFloor.rotation.x = -Math.PI / 2;
    haloFloor.position.set(0, 0.04, 1.65);
    armPivot.add(haloFloor);

    group.add(armPivot);
    group.position.set(x, 0, z);
    group.userData.isDynamic = true;
    this.scene.add(group);
  }

  createWall(x, z, w, d, h, variant = 'red', isGarage = false, repeatX = null, repeatY = 1) {
    const group = new THREE.Group();
    const rx = repeatX || Math.max(1, Math.round(Math.max(w, d) / 7));
    const isLowQ = this.settings.quality === 'low';
    const brickTex = TextureFactory.createBrickTexture(variant, rx, repeatY);
    const brickBump = isLowQ ? null : TextureFactory.createBrickBumpMap(rx, repeatY);
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({
      map: brickTex,
      bumpMap: brickBump,
      bumpScale: isLowQ ? 0 : 0.14,
      roughness: 0.82,
      metalness: 0.12
    });
    this._wallBumpMats.push({ mat, rx, ry: repeatY });
    const bodyMesh = new THREE.Mesh(geo, mat);
    bodyMesh.position.set(0, h / 2, 0);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    // Темный каменный цоколь в основании стены
    const plinthMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.18 }));
    const plinthMesh = new THREE.Mesh(new THREE.BoxGeometry(w + 0.34, 0.52, d + 0.34), plinthMat);
    plinthMesh.position.set(0, 0.26, 0);
    plinthMesh.receiveShadow = true;
    group.add(plinthMesh);

    // Бетонный парапет/карниз сверху (насыщенный темный сланец вместо бледно-серого)
    const topGeo = new THREE.BoxGeometry(w + 0.56, 0.44, d + 0.56);
    const topMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.62, metalness: 0.22 }));
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.position.set(0, h + 0.22, 0);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    group.add(topMesh);

    const isInterior = w < 45 && d < 45;
    if (isInterior && Math.max(w, d) >= 7.5 && Math.min(w, d) >= 2.2) {
      // Угловые пилястры для объема фасада
      const pMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.2 }));
      const pw = Math.min(0.95, Math.min(w, d) * 0.35);
      const px = w / 2 - pw * 0.25;
      const pz = d / 2 - pw * 0.25;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const pilaster = new THREE.Mesh(new THREE.BoxGeometry(pw, h + 0.1, pw), pMat);
          pilaster.position.set(sx * px, h / 2, sz * pz);
          group.add(pilaster);
        }
      }
    }

    if (isInterior && h >= 4.0 && w >= 5 && d >= 5) {
      // Вентиляция / блок кондиционера на крыше постройки
      const ventMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.55 }));
      const unit = new THREE.Mesh(new THREE.BoxGeometry(w * 0.28, 0.75, d * 0.28), ventMat);
      unit.position.set(-w * 0.18, h + 0.78, -d * 0.14);
      unit.castShadow = true;
      group.add(unit);

      const fan = new THREE.Mesh(
        new THREE.CylinderGeometry(Math.min(w, d) * 0.11, Math.min(w, d) * 0.11, 0.2, 10),
        applySRGB(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.8 }))
      );
      fan.position.set(-w * 0.18, h + 1.2, -d * 0.14);
      group.add(fan);
    }

    if (isGarage) {
      const doorTex = TextureFactory.createGarageDoorTexture();
      const doorGeo = new THREE.PlaneGeometry(w * 0.72, h * 0.75);
      const doorMat = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.45, metalness: 0.65 });

      const doorFront = new THREE.Mesh(doorGeo, doorMat);
      doorFront.position.set(0, (h * 0.75) / 2, d / 2 + 0.18);
      group.add(doorFront);

      // Предупредительные столбики у въезда в гараж
      const bollardBaseMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45, metalness: 0.35 }));
      const bollardCapMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 }));
      for (const sx of [-1, 1]) {
        const bx = sx * (w * 0.42);
        const bz = d / 2 + 0.62;
        const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.25, 8), bollardBaseMat);
        bol.position.set(bx, 0.62, bz);
        bol.castShadow = true;
        group.add(bol);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.28, 8), bollardCapMat);
        cap.position.set(bx, 1.12, bz);
        group.add(cap);
      }

      const lampArm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 1.4, 8),
        applySRGB(new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8 }))
      );
      lampArm.rotation.z = Math.PI * 0.35;
      lampArm.position.set(w / 2 - 0.2, h - 0.2, d / 2 + 0.4);
      group.add(lampArm);

      const lampHead = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.4, 0.5),
        applySRGB(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.9 }))
      );
      lampHead.position.set(w / 2 + 0.5, h + 0.3, d / 2 + 0.4);
      group.add(lampHead);

      const garageHalo = new THREE.Sprite(applySRGB(new THREE.SpriteMaterial({
        map: TextureFactory.createGlowTexture(),
        color: 0xfef08a,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })));
      garageHalo.scale.set(3.2, 3.2, 1);
      garageHalo.position.set(w / 2 + 0.5, h + 0.1, d / 2 + 0.45);
      group.add(garageHalo);
    }

    group.position.set(x, 0, z);
    group.userData.isDynamic = true;
    this.scene.add(group);

    this.walls.push({ x, z, w: w + 0.5, d: d + 0.5, mesh: group });
  }

  createBush(x, z, radius) {
    const group = new THREE.Group();

    // Контактная тень под кустом
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.98, 16),
      applySRGB(new THREE.MeshBasicMaterial({ color: 0x050912, transparent: true, opacity: 0.42, depthWrite: false }))
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.025;
    group.add(shadowDisc);

    const count = 9;
    const bushMat = applySRGB(new THREE.MeshStandardMaterial({
      color: 0x15803d, roughness: 0.85, metalness: 0.05, transparent: true, opacity: 0.92
    }));
    const highlightMat = applySRGB(new THREE.MeshStandardMaterial({
      color: 0x22c55e, roughness: 0.82, transparent: true, opacity: 0.92
    }));

    for (let i = 0; i < count; i++) {
      const r = 0.82 + (i % 3) * 0.19;
      const sphereGeo = new THREE.SphereGeometry(r, 8, 7);
      const sphere = new THREE.Mesh(sphereGeo, (i % 2 === 0) ? bushMat : highlightMat);
      sphere.scale.set(1.22, 0.68, 1.22);

      const angle = (i / count) * Math.PI * 2;
      const dist = i === count - 1 ? 0 : (radius * 0.44) * ((i % 3 + 1) / 3);
      sphere.position.set(Math.sin(angle) * dist, i === count - 1 ? r * 0.72 : r * 0.52, Math.cos(angle) * dist);
      sphere.castShadow = true;
      group.add(sphere);
    }

    const flowerGeo = new THREE.SphereGeometry(0.14, 5, 5);
    const flowerMat = applySRGB(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    const glowTex = TextureFactory.createGlowTexture();
    for (let j = 0; j < 3; j++) {
      const fl = new THREE.Mesh(flowerGeo, flowerMat);
      fl.position.set((j - 1) * 0.72, 1.22, (j % 2 === 0 ? 0.45 : -0.45));
      group.add(fl);
      const ff = new THREE.Sprite(applySRGB(new THREE.SpriteMaterial({
        map: glowTex,
        color: 0xd9f99d,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })));
      ff.scale.set(0.75, 0.75, 1);
      ff.position.set((j - 1) * 0.85, 1.55 + (j % 2) * 0.25, (j % 2 === 0 ? -0.4 : 0.4));
      group.add(ff);
    }

    group.position.set(x, 0, z);
    group.userData.isDynamic = true;
    this.scene.add(group);

    this.bushes.push({ x, z, r: radius, group, phase: Math.random() * Math.PI * 2 });
  }

  // =========================================================
  // ЭФФЕКТЫ, ВСПЫШКИ ВЫСТРЕЛА, ИСКРЫ И ВЗРЫВЫ
  // =========================================================
  spawnMuzzleFlash(pos, angle, colorHex) {
    let fx = this._muzzleFlashPool.pop();
    if (!fx) {
      const geos = this.getSharedFxGeos();
      const fxGroup = new THREE.Group();
      const mat = applySRGB(new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      const mesh = new THREE.Mesh(geos.muzzleSphere, mat);
      mesh.userData.sharedGeo = true;
      fxGroup.add(mesh);

      const haloMat = applySRGB(new THREE.SpriteMaterial({
        map: TextureFactory.createGlowTexture(),
        color: colorHex,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(2.4, 2.4, 1);
      fxGroup.add(halo);

      fxGroup.visible = false;
      fxGroup.userData.isDynamic = true;
      this.scene.add(fxGroup);
      fx = { group: fxGroup, mesh, mat, halo, haloMat };
    }

    setSRGBHex(fx.mat.color, colorHex);
    setSRGBHex(fx.haloMat.color, colorHex);
    fx.mat.opacity = 0.95;
    fx.haloMat.opacity = 0.9;
    fx.mesh.scale.set(1, 1, 1);
    fx.halo.scale.set(2.4, 2.4, 1);
    fx.group.position.set(pos.x + Math.sin(angle) * 1.45, pos.y + 0.1, pos.z + Math.cos(angle) * 1.45);
    fx.group.visible = true;

    this.activeEffects.push({
      mesh: fx.group,
      age: 0,
      duration: 0.12,
      onUpdate: (p) => {
        const s = 1 + p * 0.75;
        fx.mesh.scale.set(s, s, s);
        fx.halo.scale.set(2.4 * (1 + p * 0.5), 2.4 * (1 + p * 0.5), 1);
        fx.mat.opacity = 0.95 * (1 - p);
        fx.haloMat.opacity = 0.9 * (1 - p);
      },
      onComplete: () => {
        fx.group.visible = false;
        fx.group.position.set(0, -100, 0);
        fx.mat.opacity = 0;
        fx.haloMat.opacity = 0;
        if (this._muzzleFlashPool.length < 24) this._muzzleFlashPool.push(fx);
        else {
          if (fx.group.parent) fx.group.parent.remove(fx.group);
          disposeDynamicObject(fx.group);
        }
      }
    });
  }

  spawnHitImpact(pos, colorHex = 0xfacc15, scale = 1.0) {
    let fx = this._hitImpactPool.pop();
    if (!fx) {
      const geos = this.getSharedFxGeos();
      const fxGroup = new THREE.Group();
      const coreMat = applySRGB(new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      const core = new THREE.Mesh(geos.hitCore, coreMat);
      core.userData.sharedGeo = true;
      fxGroup.add(core);

      const haloMat = applySRGB(new THREE.SpriteMaterial({
        map: TextureFactory.createGlowTexture(),
        color: colorHex,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(2.8, 2.8, 1);
      fxGroup.add(halo);

      const ringMat = applySRGB(new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      const ring = new THREE.Mesh(geos.hitRing, ringMat);
      ring.userData.sharedGeo = true;
      fxGroup.add(ring);

      fxGroup.visible = false;
      fxGroup.userData.isDynamic = true;
      this.scene.add(fxGroup);
      fx = { group: fxGroup, core, coreMat, halo, haloMat, ring, ringMat };
    }

    setSRGBHex(fx.haloMat.color, colorHex);
    setSRGBHex(fx.ringMat.color, colorHex);
    fx.coreMat.opacity = 0.95;
    fx.haloMat.opacity = 0.92;
    fx.ringMat.opacity = 0.9;
    fx.core.scale.setScalar(scale);
    fx.ring.scale.set(scale, 1, scale);
    fx.halo.scale.set(2.8 * scale, 2.8 * scale, 1);
    fx.group.position.set(pos.x, Math.max(0.35, pos.y || 1.0), pos.z);
    fx.group.visible = true;

    this.activeEffects.push({
      mesh: fx.group,
      age: 0,
      duration: 0.16,
      onUpdate: (p) => {
        const s = scale * (1 + p * 1.4);
        fx.core.scale.setScalar(scale * (1 + p * 0.6));
        fx.ring.scale.set(s, 1, s);
        const hs = 2.8 * scale * (1 + p * 0.5);
        fx.halo.scale.set(hs, hs, 1);
        fx.coreMat.opacity = 0.95 * (1 - p);
        fx.ringMat.opacity = 0.9 * (1 - p);
        fx.haloMat.opacity = 0.92 * (1 - p);
      },
      onComplete: () => {
        fx.group.visible = false;
        fx.group.position.set(0, -100, 0);
        fx.coreMat.opacity = 0;
        fx.haloMat.opacity = 0;
        fx.ringMat.opacity = 0;
        if (this._hitImpactPool.length < 32) this._hitImpactPool.push(fx);
        else {
          if (fx.group.parent) fx.group.parent.remove(fx.group);
          disposeDynamicObject(fx.group);
        }
      }
    });
  }

  spawnGroundDecal(pos, radius = 3.2, colorHex = 0x090b10, duration = 7.0) {
    const group = new THREE.Group();
    const discMat = applySRGB(new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false
    }));
    const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 18), discMat);
    disc.rotation.x = -Math.PI / 2;
    group.add(disc);

    const rimMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    const rim = new THREE.Mesh(new THREE.RingGeometry(radius * 0.72, radius * 0.96, 18), rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.005;
    group.add(rim);

    group.position.set(pos.x, 0.032, pos.z);
    group.userData.isDynamic = true;
    this.scene.add(group);
    this.activeEffects.push({
      mesh: group,
      age: 0,
      duration,
      onUpdate: (p) => {
        const fadeOut = p < 0.7 ? 1 : (1 - p) / 0.3;
        discMat.opacity = 0.65 * fadeOut;
        rimMat.opacity = Math.max(0, 0.48 * (1 - p * 3.5));
      }
    });
  }

  spawnSeismicCrack(pos, maxRadius = 6.2, colorHex = 0xf97316, duration = 1.4) {
    const group = new THREE.Group();
    const rays = 6;
    const mats = [];
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const len = maxRadius * (0.65 + Math.random() * 0.35);
      const rMat = applySRGB(new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      mats.push(rMat);
      const ray = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, len), rMat);
      ray.position.set(Math.sin(a) * len * 0.5, 0.04, Math.cos(a) * len * 0.5);
      ray.rotation.y = a;
      group.add(ray);
    }
    group.position.set(pos.x, 0.03, pos.z);
    group.userData.isDynamic = true;
    this.scene.add(group);
    this.activeEffects.push({
      mesh: group,
      age: 0,
      duration,
      onUpdate: (p) => {
        const s = Math.min(1, p * 4);
        group.scale.set(s, 1, s);
        const alpha = p < 0.25 ? 0.9 : 0.9 * (1 - (p - 0.25) / 0.75);
        for (const m of mats) m.opacity = Math.max(0, alpha);
      }
    });
  }

  spawnShockwaveRing(pos, maxRadius, colorHex, duration = 0.35) {
    let fx = this._shockwavePool.pop();
    if (!fx) {
      const geos = this.getSharedFxGeos();
      const mat = applySRGB(new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      const mesh = new THREE.Mesh(geos.shockRing, mat);
      mesh.userData.sharedGeo = true;
      mesh.userData.isDynamic = true;
      mesh.visible = false;
      this.scene.add(mesh);
      fx = { mesh, mat };
    }

    setSRGBHex(fx.mat.color, colorHex);
    fx.mat.opacity = 0.95;
    fx.mesh.scale.set(1, 1, 1);
    fx.mesh.position.set(pos.x, 0.18, pos.z);
    fx.mesh.visible = true;

    this.activeEffects.push({
      mesh: fx.mesh,
      age: 0,
      duration,
      onUpdate: (p) => {
        const s = 1 + p * (maxRadius / 0.6);
        fx.mesh.scale.set(s, 1, s);
        fx.mat.opacity = 0.95 * (1 - p);
      },
      onComplete: () => {
        fx.mesh.visible = false;
        fx.mesh.position.set(0, -100, 0);
        fx.mat.opacity = 0;
        if (this._shockwavePool.length < 24) this._shockwavePool.push(fx);
        else {
          if (fx.mesh.parent) fx.mesh.parent.remove(fx.mesh);
          disposeDynamicObject(fx.mesh);
        }
      }
    });
  }

  createSparks(pos, colorHex = 0xfacc15, count = 8) {
    const scale = this.settings.quality === 'low' ? 0.4 : 1;
    const total = Math.max(2, Math.round(count * scale));
    for (let i = 0; i < total; i++) {
      this.spawnParticle(pos.x, pos.y, pos.z, colorHex, 0.28);
    }
  }

  createPoisonParticles(pos) {
    const total = this.settings.quality === 'low' ? 2 : 4;
    for (let i = 0; i < total; i++) {
      this.spawnParticle(pos.x, pos.y, pos.z, 0x10b981, 0.35);
    }
  }

  createSteamParticles(pos) {
    const total = this.settings.quality === 'low' ? 2 : 5;
    for (let i = 0; i < total; i++) {
      this.spawnParticle(pos.x, pos.y + 0.4, pos.z, 0x06b6d4, 0.45);
    }
  }

  createSlashEffect(pos, angle, colorHex = 0xf59e0b) {
    const step = this.settings.quality === 'low' ? 2 : 1;
    for (let i = -3; i <= 3; i += step) {
      const a = angle + i * 0.25;
      const dist = 4.2;
      const sx = pos.x + Math.sin(a) * dist;
      const sz = pos.z + Math.cos(a) * dist;
      this.spawnParticle(sx, 1.2, sz, colorHex, 0.38);
    }

    const arcGeo = new THREE.RingGeometry(2.5, 5.4, 22, 1, -1.15, 2.3);
    const arcMat = applySRGB(new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    const arc = new THREE.Mesh(arcGeo, arcMat);
    arc.rotation.x = -Math.PI / 2;
    arc.rotation.z = angle - Math.PI / 2;
    arc.position.set(pos.x, 1.0, pos.z);
    arc.userData.isDynamic = true;
    this.scene.add(arc);

    this.activeEffects.push({
      mesh: arc,
      age: 0,
      duration: 0.22,
      onUpdate: (p) => {
        const s = 1 + p * 0.45;
        arc.scale.set(s, s, 1);
        arcMat.opacity = 0.92 * (1 - p);
      }
    });
  }

  createChainLightning(posA, posB) {
    const group = new THREE.Group();
    const steps = 6;
    const boltMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0xa5b4fc,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const jitter = (i === 0 || i === steps) ? 0 : 0.85;
      const px = posA.x + (posB.x - posA.x) * t + (Math.random() - 0.5) * jitter;
      const py = 1.25 + (Math.random() - 0.5) * jitter * 0.65;
      const pz = posA.z + (posB.z - posA.z) * t + (Math.random() - 0.5) * jitter;
      pts.push(new THREE.Vector3(px, py, pz));
      if (this.settings.quality !== 'low' || i % 2 === 0) {
        this.spawnParticle(px, py, pz, 0x818cf8, 0.22);
      }
    }

    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < pts.length - 1; i++) {
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const len = p1.distanceTo(p2);
      if (len < 0.05) continue;
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, len, 5), boltMat);
      seg.position.set((p1.x + p2.x) * 0.5, (p1.y + p2.y) * 0.5, (p1.z + p2.z) * 0.5);
      const dir = new THREE.Vector3(p2.x - p1.x, p2.y - p1.y, p2.z - p1.z).normalize();
      if (seg.quaternion && seg.quaternion.setFromUnitVectors) {
        seg.quaternion.setFromUnitVectors(up, dir);
      }
      group.add(seg);
    }

    group.userData.isDynamic = true;
    this.scene.add(group);
    this.activeEffects.push({
      mesh: group,
      age: 0,
      duration: 0.18,
      onUpdate: (p) => {
        boltMat.opacity = 0.95 * (1 - p);
      }
    });

    const midPos = new THREE.Vector3((posA.x + posB.x) * 0.5, 1.4, (posA.z + posB.z) * 0.5);
    this.triggerFlashLight(midPos, 0x818cf8, 2.4, 12, 0.16);
  }

  createExplosion(pos, damage, owner, radius = 4.8) {
    if (window.sound) window.sound.playBoxBreak();

    this.addScreenShakeNear(pos, radius >= 5.0 ? 0.58 : 0.46, 44);

    this.triggerFlashLight(pos, 0xff9f43, 3.6, radius * 4.0, 0.28);
    this.spawnGroundDecal(pos, Math.max(2.2, radius * 0.78), 0x090b10, 7.0);

    const colors = [0xef4444, 0xfacc15, 0xf97316, 0x38bdf8, 0xffffff];
    const pCount = this.settings.quality === 'low' ? 8 : 22;
    for (let i = 0; i < pCount; i++) {
      const c = colors[i % colors.length];
      this.spawnParticle(pos.x, pos.y, pos.z, c, 0.42);
    }

    const fxGroup = new THREE.Group();
    const sphereGeo = new THREE.SphereGeometry(radius * 0.68, 14, 14);
    const sphereMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    const blastMesh = new THREE.Mesh(sphereGeo, sphereMat);
    fxGroup.add(blastMesh);

    const flashSpriteMat = applySRGB(new THREE.SpriteMaterial({
      map: TextureFactory.createGlowTexture(),
      color: 0xf97316,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    const flashSprite = new THREE.Sprite(flashSpriteMat);
    flashSprite.scale.set(radius * 3.0, radius * 3.0, 1);
    fxGroup.add(flashSprite);

    fxGroup.position.copy(pos);
    fxGroup.userData.isDynamic = true;
    this.scene.add(fxGroup);

    this.activeEffects.push({
      mesh: fxGroup,
      age: 0,
      duration: 0.26,
      onUpdate: (p) => {
        const s = 1 + p * 1.15;
        blastMesh.scale.set(s, s, s);
        const gs = radius * (3.0 + p * 1.8);
        flashSprite.scale.set(gs, gs, 1);
        sphereMat.opacity = 0.88 * (1 - p);
        flashSpriteMat.opacity = 0.95 * (1 - p);
      }
    });

    this.spawnShockwaveRing(pos, radius * 1.15, 0xf97316, 0.30);

    const allLiving = [this.player, ...this.bots].filter(e => e && !e.isDead && !e.jumpFly);
    let hitEnemy = false;
    for (const ent of allLiving) {
      if (owner && this.gameMode === 'gemgrab' && ent.team === owner.team && ent !== owner) continue;
      if (ent === owner) continue;
      const dist = Math.hypot(pos.x - ent.mesh.position.x, pos.z - ent.mesh.position.z);
      if (dist <= radius + ent.radius) {
        const falloff = 1.0 - (dist / (radius + ent.radius)) * 0.45;
        const finalDmg = Math.round(damage * Math.max(0.55, falloff));
        ent.takeDamage(finalDmg, owner, 'взрыв');
        if (owner && owner.chargeSuper) owner.chargeSuper(this.gameMode === 'blitz' ? 1.4 : 1);
        hitEnemy = true;
      }
    }
    if (hitEnemy && owner === this.player) {
      this.matchStats.shotsHit++;
    }

    for (const box of this.boxes) {
      if (!box.isBroken && Math.hypot(pos.x - box.mesh.position.x, pos.z - box.mesh.position.z) <= radius + box.radius) {
        box.takeDamage(damage, owner);
      }
    }
  }

  // =========================================================
  // ГЛАВНЫЙ ИГРОВОЙ ЦИКЛ ОБНОВЛЕНИЯ
  // =========================================================
  animate() {
    if (!this.isRunning) return;
    const loopMatchId = this._activeLoopMatchId;

    try {
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;

      this.fpsAccum += rawDt;
      this.fpsFrames++;
      if (this.fpsAccum >= 0.5) {
        this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
        this.fpsAccum = 0;
        this.fpsFrames = 0;
      }

      if (!this.isPaused) {
        const dt = Math.min(rawDt, 0.08);
        this.update(dt);
      }
      this.render();
    } catch (err) {
      console.error('Error in game loop:', err);
    }

    if (this.isRunning && this._activeLoopMatchId === loopMatchId) {
      requestAnimationFrame(() => this.animate());
    }
  }

  update(dt) {
    if (!this.isGameOver) {
      this.matchStats.duration += dt;
    }

    const nowSec = performance.now() * 0.001;

    // 0. Анимация активных визуальных эффектов и вспышек света
    if (this._flashLights) {
      for (const fl of this._flashLights) {
        if (fl.userData.timer > 0) {
          fl.userData.timer = Math.max(0, fl.userData.timer - dt);
          const ratio = fl.userData.duration > 0 ? fl.userData.timer / fl.userData.duration : 0;
          fl.intensity = fl.userData.maxIntensity * ratio;
        }
      }
    }

    if (this.ambientMotes && this.ambientMotes.geometry && this.ambientMotes.geometry.attributes && this.ambientMotes.geometry.attributes.position) {
      const attr = this.ambientMotes.geometry.attributes.position;
      const arr = attr.array;
      const vels = this.ambientMotes.userData.velocities;
      const count = this.ambientMotes.userData.count;
      for (let i = 0; i < count; i++) {
        const ix = i * 3;
        arr[ix] += vels[ix] * dt;
        arr[ix + 1] += vels[ix + 1] * dt;
        arr[ix + 2] += vels[ix + 2] * dt;
        if (arr[ix + 1] > 10.5) arr[ix + 1] = 0.5;
        if (arr[ix] > 80) arr[ix] = -80;
        else if (arr[ix] < -80) arr[ix] = 80;
        if (arr[ix + 2] > 80) arr[ix + 2] = -80;
        else if (arr[ix + 2] < -80) arr[ix + 2] = 80;
      }
      attr.needsUpdate = true;
    }

    if (this._centerCrystals && this._centerCrystals.length > 0) {
      for (const shard of this._centerCrystals) {
        shard.position.y = shard.userData.baseY + Math.sin(nowSec * 2.6 + shard.userData.phase) * 0.14;
        shard.rotation.y += dt * 0.5;
      }
    }

    if (this.bushes && this.bushes.length > 0 && this.settings.quality !== 'low') {
      for (const b of this.bushes) {
        if (b.group && b.phase !== undefined) {
          b.group.rotation.z = Math.sin(nowSec * 1.65 + b.phase) * 0.032;
        }
      }
    }

    for (let i = this.activeEffects.length - 1; i >= 0; i--) {
      const fx = this.activeEffects[i];
      fx.age += dt;
      const progress = Math.min(1, fx.age / fx.duration);
      fx.onUpdate(progress);
      if (fx.age >= fx.duration) {
        if (fx.onComplete) {
          fx.onComplete();
        } else if (fx.mesh && fx.mesh.parent) {
          fx.mesh.parent.remove(fx.mesh);
          disposeDynamicObject(fx.mesh);
        }
        this.activeEffects.splice(i, 1);
      }
    }

    // 1. Логика режимов игры
    if (this.gameMode === 'showdown') {
      const isLowQ = this.settings.quality === 'low';
      if (!isLowQ && this.poisonGas.mesh && this.poisonGas.mesh.material && this.poisonGas.mesh.material.map) {
        this.poisonGas.mesh.material.map.offset.x += dt * 0.045;
      }
      if (this.poisonGas.radius > this.poisonGas.minRadius) {
        this.poisonGas.radius -= this.poisonGas.shrinkSpeed * dt;
        const scale = this.poisonGas.radius / 95;

        if (this.poisonGas.mesh && this.poisonGas.mesh.visible) {
          this.poisonGas.mesh.scale.set(scale, 1, scale);
          this.poisonGas.mesh.rotation.y += dt * 0.12;
        }
        if (this.poisonGas.groundRing) {
          this.poisonGas.groundRing.scale.set(scale, scale, 1);
          if (!isLowQ) this.poisonGas.groundRing.rotation.z += dt * 0.22;
        }
        if (this.poisonGas.outerFloor) {
          this.poisonGas.outerFloor.scale.set(scale, scale, 1);
          if (!isLowQ) {
            this.poisonGas.outerFloor.material.opacity = 0.56 + Math.sin(performance.now() * 0.005) * 0.12;
          }
        }
        if (this.poisonGas.rim && this.poisonGas.rim.visible) {
          this.poisonGas.rim.scale.set(scale, scale, 1);
        }
      }
    } else if (this.gameMode === 'gemgrab') {
      this.updateGemGrabMode(dt);
    } else if (this.gameMode === 'blitz') {
      this.updateBlitzMode(dt);
    }

    // 2. Игрок
    if (this.player && !this.player.isDead) {
      if (!this.player.jumpFly && !this.player.dashActive) {
        let mx = 0;
        let mz = 0;

        if (this.input.keys['KeyW'] || this.input.keys['ArrowUp']) mz -= 1;
        if (this.input.keys['KeyS'] || this.input.keys['ArrowDown']) mz += 1;
        if (this.input.keys['KeyA'] || this.input.keys['ArrowLeft']) mx -= 1;
        if (this.input.keys['KeyD'] || this.input.keys['ArrowRight']) mx += 1;

        if (this.input.moveX !== 0 || this.input.moveZ !== 0) {
          mx = this.input.moveX;
          mz = this.input.moveZ;
        }

        const len = Math.hypot(mx, mz);
        if (this.player.knockbackTimer > 0) {
          // Импульс отталкивания
        } else if (len > 0.05 && this.player.stunTimer <= 0 && this.player.rootTimer <= 0) {
          const speedMult = this.player.getSpeedMultiplier();
          const analogScale = (this.input.moveX !== 0 || this.input.moveZ !== 0) ? Math.min(1, len) : 1;
          const curSpeed = this.player.speed * speedMult * analogScale;

          this.player.vx = (mx / len) * curSpeed;
          this.player.vz = (mz / len) * curSpeed;
          if (!this.input.isAiming && !this.isMouseDown && !this.hasMouseMoved) {
            this.player.mesh.rotation.y = Math.atan2(mx, mz);
          }
        } else {
          this.player.vx = 0;
          this.player.vz = 0;
        }

        if (this.input.isAiming) {
          this.player.mesh.rotation.y = Math.atan2(this.input.aimX, this.input.aimZ);
        } else if (this.hasMouseMoved || this.isMouseDown) {
          this.updateMouseWorldPos();
          const dx = this.mouseWorldPos.x - this.player.mesh.position.x;
          const dz = this.mouseWorldPos.z - this.player.mesh.position.z;
          if (Math.hypot(dx, dz) > 0.25) {
            this.player.mesh.rotation.y = Math.atan2(dx, dz);
          }
        }

        if (this.isMouseDown && this.player.ammo >= 1 && this.player.fireCooldown <= 0) {
          this.player.fire(this.player.mesh.rotation.y);
        }
      }

      this.updateEntity(this.player, dt);
    } else if (this.player && this.player.isDead && (this.gameMode === 'gemgrab' || this.gameMode === 'blitz') && !this.isGameOver) {
      this.player.respawnTimer -= dt;
      if (this.player.respawnTimer <= 0) {
        this.respawnEntity(this.player);
      }
    }

    // 3. Боты
    for (const bot of this.bots) {
      if (bot.isDead) {
        if ((this.gameMode === 'gemgrab' || this.gameMode === 'blitz') && !this.isGameOver) {
          bot.respawnTimer -= dt;
          if (bot.respawnTimer <= 0) {
            this.respawnEntity(bot);
          }
        }
        continue;
      }
      this.updateBotAI(bot, dt);
      this.updateEntity(bot, dt);
    }

    // 3.5 Мягкое разделение бойцов на земле (без склеивания друг в друга)
    const allLiving = [this.player, ...this.bots].filter(e => e && !e.isDead);
    for (let i = 0; i < allLiving.length; i++) {
      const a = allLiving[i];
      if (a.jumpFly) continue;
      for (let j = i + 1; j < allLiving.length; j++) {
        const b = allLiving[j];
        if (b.jumpFly) continue;
        const dx = b.mesh.position.x - a.mesh.position.x;
        const dz = b.mesh.position.z - a.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        const minD = a.radius + b.radius - 0.15;
        if (dist > 0.001 && dist < minD) {
          const push = (minD - dist) * 0.5;
          const nx = dx / dist;
          const nz = dz / dist;
          if (!this.isPointBlocked(a.mesh.position.x - nx * push, a.mesh.position.z - nz * push, a.radius)) {
            a.mesh.position.x -= nx * push;
            a.mesh.position.z -= nz * push;
          }
          if (!this.isPointBlocked(b.mesh.position.x + nx * push, b.mesh.position.z + nz * push, b.radius)) {
            b.mesh.position.x += nx * push;
            b.mesh.position.z += nz * push;
          }
        }
      }
    }

    // 4. Ящики
    for (const box of this.boxes) {
      if (!box.isBroken) box.update(dt);
    }

    // 4.5 Прыжковые трамплины и буст-платформы
    for (const jp of this.jumpPads) {
      jp.update(dt);
      for (const ent of allLiving) {
        if (!ent.jumpFly && ent.jumpPadCooldown <= 0) {
          if (Math.hypot(ent.mesh.position.x - jp.x, ent.mesh.position.z - jp.z) < jp.radius) {
            ent.launchJump(jp.tx, jp.tz);
            this.spawnShockwaveRing(new THREE.Vector3(jp.x, 0.2, jp.z), 4.2, 0x38bdf8, 0.3);
            if (!ent.isBot && window.sound) window.sound.playJumpPad();
            else if (this.player && ent.mesh.position.distanceTo(this.player.mesh.position) < 35 && window.sound) {
              window.sound.playJumpPad();
            }
          }
        }
      }
    }

    for (const bp of this.boostPads) {
      bp.update(dt);
      if (bp.cooldown <= 0) {
        for (const ent of allLiving) {
          if (!ent.jumpFly && Math.hypot(ent.mesh.position.x - bp.x, ent.mesh.position.z - bp.z) < bp.radius) {
            bp.trigger(ent);
            break;
          }
        }
      }
    }

    // 5. Урон от ядовитого смога (Showdown)
    if (this.gameMode === 'showdown') {
      for (const ent of allLiving) {
        if (ent.jumpFly) continue;
        const dist = Math.hypot(ent.mesh.position.x, ent.mesh.position.z);
        if (dist > this.poisonGas.radius) {
          ent.smokeTickTimer = (ent.smokeTickTimer || 0) + dt;
          if (ent.smokeTickTimer >= 0.8) {
            ent.smokeTickTimer = 0;
            ent.takeDamage(360, null, 'дым');
            this.createPoisonParticles(ent.mesh.position);
          }
        } else {
          ent.smokeTickTimer = 0;
        }
      }

      // Финал 1 на 1 в Showdown!
      if (!this.showdownFinaleTriggered && allLiving.length === 2 && this.player && !this.player.isDead) {
        this.showdownFinaleTriggered = true;
        if (window.sound) {
          window.sound.playShowdownAlert();
          window.sound.setMusicIntensity(true);
        }
        if (window.ui && typeof window.ui.showMatchAlert === 'function') {
          window.ui.showMatchAlert('🔥 СТОЛКНОВЕНИЕ! 1 НА 1!', 2400);
        }
      }
    }

    // 6. Наземные ловушки-шипы
    for (let i = this.traps.length - 1; i >= 0; i--) {
      const trap = this.traps[i];
      trap.update(dt);

      let triggered = false;
      for (const ent of allLiving) {
        if (ent.jumpFly) continue;
        if (ent !== trap.owner && (!trap.owner || this.gameMode !== 'gemgrab' || ent.team !== trap.owner.team)) {
          if (Math.hypot(ent.mesh.position.x - trap.mesh.position.x, ent.mesh.position.z - trap.mesh.position.z) < trap.radius + ent.radius) {
            ent.takeDamage(trap.damage, trap.owner, 'капкан с шипами');
            if (trap.owner === this.player) this.matchStats.shotsHit++;
            ent.applyRoot(2.0);
            this.createSparks(trap.mesh.position, 0xef4444, 12);
            if (window.sound) window.sound.playTrapSnap();
            trap.destroy();
            this.traps.splice(i, 1);
            triggered = true;
            break;
          }
        }
      }
      if (!triggered && trap.isExpired) {
        trap.destroy();
        this.traps.splice(i, 1);
      }
    }

    // 7. Целебные зоны (Федя Доктор)
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const zone = this.zones[i];
      zone.update(dt);

      zone.tickTimer = (zone.tickTimer || 0) + dt;
      if (zone.tickTimer >= 0.5) {
        zone.tickTimer = 0;

        for (const ent of allLiving) {
          if (ent.jumpFly) continue;
          const d = Math.hypot(ent.mesh.position.x - zone.mesh.position.x, ent.mesh.position.z - zone.mesh.position.z);
          if (d <= zone.radius) {
            const isAlly = (ent === zone.owner) || (zone.owner && this.gameMode === 'gemgrab' && ent.team === zone.owner.team);
            if (isAlly) {
              const healAmt = Math.round(225 * (zone.owner ? zone.owner.powerMult : 1));
              ent.hp = Math.min(ent.maxHp, ent.hp + healAmt);
              this.spawnFloatingLabel(ent.mesh.position, `+${healAmt}`, '#4ade80', 'heal');
              this.createPoisonParticles(ent.mesh.position);
              if (ent === this.player && window.sound) window.sound.playHeal();
            } else {
              const zoneDmg = Math.round(110 * (zone.owner ? zone.owner.powerMult : 1));
              ent.takeDamage(zoneDmg, zone.owner, 'панацея');
              ent.slowTimer = Math.max(ent.slowTimer, 0.6);
            }
          }
        }
      }

      if (zone.isExpired) {
        zone.destroy();
        this.zones.splice(i, 1);
      }
    }

    // 8. Снаряды (с анти-туннелингом, корректным рикошетом и Star Power эффектами)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      const prevX = p.mesh.position.x;
      const prevZ = p.mesh.position.z;
      p.update(dt);

      const newX = p.mesh.position.x;
      const newZ = p.mesh.position.z;
      const moveLen = Math.hypot(newX - prevX, newZ - prevZ);
      const subSteps = Math.max(1, Math.ceil(moveLen / 0.9));

      let hitWall = false;
      let hitWallObj = null;
      let hitX = newX;
      let hitZ = newZ;
      let prevStepX = prevX;
      let prevStepZ = prevZ;

      const canHitWall = !p.isLob;
      if (canHitWall) {
        for (let s = 1; s <= subSteps; s++) {
          const t = s / subSteps;
          const sx = prevX + (newX - prevX) * t;
          const sz = prevZ + (newZ - prevZ) * t;

          for (const w of this.walls) {
            if (Math.abs(sx - w.x) < (w.w / 2 + p.radius * 0.45) && Math.abs(sz - w.z) < (w.d / 2 + p.radius * 0.45)) {
              hitWall = true;
              hitWallObj = w;
              hitX = sx;
              hitZ = sz;
              break;
            }
          }
          if (hitWall) break;
          prevStepX = sx;
          prevStepZ = sz;
        }
      }

      if (hitWall && p.bouncesLeft > 0 && hitWallObj) {
        // Корректно выталкиваем снаряд наружу стены перед отражением!
        const halfW = hitWallObj.w / 2 + p.radius * 0.5 + 0.08;
        const halfD = hitWallObj.d / 2 + p.radius * 0.5 + 0.08;
        const dxCenter = prevStepX - hitWallObj.x;
        const dzCenter = prevStepZ - hitWallObj.z;
        const ox = halfW - Math.abs(dxCenter);
        const oz = halfD - Math.abs(dzCenter);

        if (ox < oz) {
          p.dirX = -p.dirX;
          p.mesh.position.x = hitWallObj.x + (dxCenter >= 0 ? halfW : -halfW);
          p.mesh.position.z = prevStepZ;
        } else {
          p.dirZ = -p.dirZ;
          p.mesh.position.z = hitWallObj.z + (dzCenter >= 0 ? halfD : -halfD);
          p.mesh.position.x = prevStepX;
        }

        p.bouncesLeft--;
        p.hasBounced = true;
        const hasLyuskaSP = p.owner && p.owner.config.id === 'lyuska' && p.owner.hasStarPower;
        const lyuskaSuper = BRAWLERS.lyuska.superStats;
        p.damage = Math.round(p.damage * (hasLyuskaSP ? lyuskaSuper.bounceDamageMultWithSP : lyuskaSuper.bounceDamageMult));
        if (hasLyuskaSP) p.speed *= lyuskaSuper.bounceSpeedMultWithSP;
        p.range += 12;
        this.spawnHitImpact(p.mesh.position, 0xec4899, 0.9);
        this.createSparks(p.mesh.position, 0xec4899, 7);
        if (window.sound) window.sound.playShoot('ricochet', 0.55);
        continue;
      }

      if (hitWall || p.distanceTraveled >= p.range) {
        if (hitWall) {
          p.mesh.position.x = prevStepX;
          p.mesh.position.z = prevStepZ;
        }
        if (p.isRocket || p.isLob) {
          const donSP = p.isRocket && p.owner && p.owner.config.id === 'don' && p.owner.hasStarPower;
          const zhoraSP = p.isLob && p.owner && p.owner.config.id === 'zhora' && p.owner.hasStarPower;
          const donSuper = BRAWLERS.don.superStats;
          const zhoraSuper = BRAWLERS.zhora.superStats;
          const blastRadius = p.isLob
            ? (zhoraSP ? zhoraSuper.blastRadiusWithSP : zhoraSuper.blastRadius)
            : (donSP ? donSuper.blastRadiusWithSP : donSuper.blastRadius);
          const blastDmg = donSP ? Math.round(p.damage * donSuper.blastDamageMultWithSP) : p.damage;
          this.createExplosion(p.mesh.position, blastDmg, p.owner, blastRadius);
        } else if (p.isSteam) {
          this.createSteamParticles(p.mesh.position);
        } else {
          if (hitWall) this.spawnHitImpact(p.mesh.position, p.color, 0.78);
          this.createSparks(p.mesh.position, p.color);
        }
        this.releaseProjectile(p);
        this.projectiles.splice(i, 1);
        continue;
      }

      // Столкновение с ящиками (навесные покрышки пролетают над ящиками до точки падения)
      let hitTarget = false;
      if (!p.isLob) {
        for (const box of this.boxes) {
          if (!box.isBroken && Math.hypot(p.mesh.position.x - box.mesh.position.x, p.mesh.position.z - box.mesh.position.z) < box.radius + p.radius) {
            if (p.isRocket) {
              const donSP = p.owner && p.owner.config.id === 'don' && p.owner.hasStarPower;
              const donSuper = BRAWLERS.don.superStats;
              this.createExplosion(p.mesh.position, donSP ? Math.round(p.damage * donSuper.blastDamageMultWithSP) : p.damage, p.owner, donSP ? donSuper.blastRadiusWithSP : donSuper.blastRadius);
            } else {
              box.takeDamage(p.damage, p.owner);
              this.spawnHitImpact(p.mesh.position, 0xfbbf24, 0.95);
              this.createSparks(p.mesh.position, 0xf59e0b);
              if (p.owner === this.player && window.sound) window.sound.playHit();
            }
            hitTarget = true;
            break;
          }
        }
      }

      if (hitTarget) {
        this.releaseProjectile(p);
        this.projectiles.splice(i, 1);
        continue;
      }

      // Столкновение с бойцами (летящие на трамплине и парящие покрышки пролетают мимо)
      if (!p.isLob) {
        for (const target of allLiving) {
          if (target === p.owner || target.jumpFly) continue;

          // Особый случай: Star Power Феди Доктора лечит союзников в 3v3!
          const isAlly = p.owner && this.gameMode === 'gemgrab' && target.team === p.owner.team;
          if (isAlly) {
            if (p.isPoison && p.owner.hasStarPower && Math.hypot(p.mesh.position.x - target.mesh.position.x, p.mesh.position.z - target.mesh.position.z) < target.radius + p.radius) {
              const healVal = Math.round(BRAWLERS.fedya.starPower.allyHeal * p.owner.powerMult);
              target.hp = Math.min(target.maxHp, target.hp + healVal);
              this.spawnFloatingLabel(target.mesh.position, `+${healVal} 💚`, '#4ade80', 'heal');
              this.createPoisonParticles(target.mesh.position);
              if (window.sound) window.sound.playHeal();
              hitTarget = true;
              break;
            }
            continue;
          }

          if (Math.hypot(p.mesh.position.x - target.mesh.position.x, p.mesh.position.z - target.mesh.position.z) < target.radius + p.radius) {
            if (p.isRocket) {
              const donSP = p.owner && p.owner.config.id === 'don' && p.owner.hasStarPower;
              const donSuper = BRAWLERS.don.superStats;
              this.createExplosion(p.mesh.position, donSP ? Math.round(p.damage * donSuper.blastDamageMultWithSP) : p.damage, p.owner, donSP ? donSuper.blastRadiusWithSP : donSuper.blastRadius);
            } else {
              let hitDmg = p.damage;
              let isCritHit = !!p.isCrit || !!p.hasBounced;
              if (p.owner && p.owner.config.id === 'kolyan' && p.owner.hasStarPower && p.distanceTraveled > BRAWLERS.kolyan.starPower.longRangeThreshold) {
                hitDmg = Math.round(hitDmg * BRAWLERS.kolyan.starPower.longRangeDamageMult);
                isCritHit = true;
              }
              if (target.shieldTimer > 0) {
                this.spawnHitImpact(p.mesh.position, 0x38bdf8, 0.9);
                if (p.owner === this.player && window.sound) window.sound.playShieldDeflect();
              } else {
                this.spawnHitImpact(p.mesh.position, p.color || 0xef4444, isCritHit ? 1.25 : 1.05);
                target.takeDamage(hitDmg, p.owner, isCritHit ? 'крит' : 'удар', isCritHit);
                if (p.owner === this.player) this.matchStats.shotsHit++;
                if (p.owner && p.owner.chargeSuper) {
                  let charge = this.gameMode === 'blitz' ? 1.5 : 1;
                  if (p.owner.config.id === 'arkasha' && p.owner.hasStarPower) charge *= BRAWLERS.arkasha.starPower.chargeMult;
                  p.owner.chargeSuper(charge);
                }
                if (p.owner === this.player && window.sound) window.sound.playHit();
              }

              this.createSparks(p.mesh.position, 0xef4444);

              if (p.isPoison) {
                const fedyaSuper = BRAWLERS.fedya.superStats;
                target.applyPoison(fedyaSuper.poisonTicks, Math.round(fedyaSuper.poisonTickDamage * (p.owner ? p.owner.powerMult : 1)), p.owner);
                if (p.owner && p.owner.hasStarPower) {
                  target.slowTimer = Math.max(target.slowTimer, BRAWLERS.fedya.starPower.poisonSlowDuration);
                }
              }
              if (p.isChain) {
                this.triggerChainShock(target, p.owner, hitDmg);
              }
            }
            hitTarget = true;
            break;
          }
        }
      }

      if (hitTarget) {
        this.releaseProjectile(p);
        this.projectiles.splice(i, 1);
      }
    }

    // 9. Подбор звезд (хабара)
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pickup = this.pickups[i];
      pickup.update(dt);

      for (const ent of allLiving) {
        if (ent.jumpFly) continue;
        if (Math.hypot(ent.mesh.position.x - pickup.mesh.position.x, ent.mesh.position.z - pickup.mesh.position.z) < ent.radius + 1.35) {
          ent.addPowerCube();
          if (ent === this.player) {
            this.matchStats.starsCollected++;
            if (window.sound) window.sound.playGemPickup();
          }
          this.createSparks(pickup.mesh.position, 0xfacc15);
          pickup.destroy();
          this.pickups.splice(i, 1);
          break;
        }
      }
    }

    // 10. Подбор кристаллов Малины (Gem Grab)
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const gem = this.gems[i];
      gem.update(dt);

      for (const ent of allLiving) {
        if (ent.jumpFly) continue;
        if (Math.hypot(ent.mesh.position.x - gem.mesh.position.x, ent.mesh.position.z - gem.mesh.position.z) < ent.radius + 1.45) {
          ent.carriedGems++;
          ent.updateBillboard(true);
          if (ent === this.player) {
            this.matchStats.gemsCollected++;
            if (window.sound) window.sound.playGemPickup();
          }
          this.spawnFloatingLabel(ent.mesh.position, '+1 💎', '#d946ef', 'status');
          this.createSparks(gem.mesh.position, 0xd946ef, 10);
          gem.destroy();
          this.gems.splice(i, 1);
          break;
        }
      }
    }

    // 11. Всплывающий текст (с переиспользованием из пула) и частицы
    for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
      const lbl = this.floatingLabels[i];
      lbl.update(dt);
      if (lbl.life <= 0) {
        lbl.hide();
        this.floatingLabels.splice(i, 1);
        if (this._labelPool && this._labelPool.length < (this._maxLabelPool || 36)) {
          this._labelPool.push(lbl);
        } else {
          lbl.destroy();
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const part = this.particles[i];
      part.update(dt);
      if (part.life <= 0) {
        this.particles.splice(i, 1);
        this.releaseParticle(part);
      }
    }

    // 12. Прицел, камера (с легким упреждением при прицеливании) и теневой свет
    this.updateAimIndicator();

    let camFocusX = 0;
    let camFocusZ = 0;
    let lookAheadX = 0;
    let lookAheadZ = 0;
    if (this.player && !this.player.isDead) {
      camFocusX = this.player.mesh.position.x;
      camFocusZ = this.player.mesh.position.z;
      if (this.hasMouseMoved || this.input.isAiming) {
        const a = this.player.mesh.rotation.y;
        lookAheadX = Math.sin(a) * 2.2;
        lookAheadZ = Math.cos(a) * 2.2;
      }
    } else if (this.bots.length > 0) {
      const aliveBot = this.bots.find(b => !b.isDead);
      if (aliveBot) {
        camFocusX = aliveBot.mesh.position.x;
        camFocusZ = aliveBot.mesh.position.z;
      }
    }

    this._desiredCamPos.set(camFocusX + lookAheadX, 0, camFocusZ + lookAheadZ).add(this.cameraOffset);
    this._baseCamPos.lerp(this._desiredCamPos, 0.12);

    let shakeX = 0;
    let shakeY = 0;
    let shakeZ = 0;
    if (this.shakeIntensity > 0.01) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity * 0.4;
      shakeZ = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.pow(0.018, dt);
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.position.set(
      this._baseCamPos.x + shakeX,
      this._baseCamPos.y + shakeY,
      this._baseCamPos.z + shakeZ
    );
    this.camera.lookAt(camFocusX + lookAheadX * 0.5, 1.2, camFocusZ + lookAheadZ * 0.5);

    if (this.sunLight) {
      this.sunLight.position.set(camFocusX + 28, 55, camFocusZ + 35);
      this.sunLight.target.position.set(camFocusX, 0, camFocusZ);
    }

    // 13. HUD, Миникарта и завершение матча (с matchId-защитой от race condition)
    this.minimapTimer += dt;
    if (this.minimapTimer >= 0.08) {
      this.minimapTimer = 0;
      this.drawMinimap();
    }

    if (window.ui) {
      const livingCount = allLiving.length;
      if (typeof window.ui.updateMatchHUD === 'function') {
        window.ui.updateMatchHUD(this.player, livingCount, this);
      }

      if (this.gameMode === 'showdown') {
        const currentMatchId = this.matchId;
        if (this.player && this.player.isDead && !this.isGameOver) {
          this.isGameOver = true;
          const finalRank = livingCount + 1;
          setTimeout(() => {
            if (!this.isRunning || this.matchId !== currentMatchId) return;
            if (window.ui && typeof window.ui.showGameOver === 'function') {
              window.ui.showGameOver(false, finalRank, this.player, this.matchStats);
            }
          }, 1100);
        } else if (this.player && !this.player.isDead && livingCount === 1 && !this.isGameOver) {
          this.isGameOver = true;
          setTimeout(() => {
            if (!this.isRunning || this.matchId !== currentMatchId) return;
            if (window.ui && typeof window.ui.showGameOver === 'function') {
              window.ui.showGameOver(true, 1, this.player, this.matchStats);
            }
          }, 950);
        }
      }
    }
  }

  updateGemGrabMode(dt) {
    if (this.modeState.gemMineRing) {
      this.modeState.gemMineRing.rotation.z += dt * 1.4;
    }
    this.modeState.gemMineTimer -= dt;
    if (this.modeState.gemMineTimer <= 0 && this.gems.length < 18) {
      this.modeState.gemMineTimer = 3.4;
      const a = Math.random() * Math.PI * 2;
      const r = 1.2 + Math.random() * 2.4;
      const gx = Math.sin(a) * r;
      const gz = Math.cos(a) * r;
      this.gems.push(new CrystalGem3D(this, gx, gz));
      this.spawnShockwaveRing(new THREE.Vector3(0, 0.2, 0), 5.0, 0xd946ef, 0.45);
    }

    const allLiving = [this.player, ...this.bots].filter(e => e && !e.isDead);
    let blue = 0;
    let red = 0;
    for (const ent of allLiving) {
      if (ent.team === 1) blue += ent.carriedGems;
      else if (ent.team === 2) red += ent.carriedGems;
    }
    this.modeState.blueGems = blue;
    this.modeState.redGems = red;

    let leadingTeam = 0;
    if (blue >= 10 && blue > red) leadingTeam = 1;
    else if (red >= 10 && red > blue) leadingTeam = 2;

    if (leadingTeam > 0) {
      if (this.modeState.countdownTeam !== leadingTeam) {
        this.modeState.countdownTeam = leadingTeam;
        this.modeState.countdownTimer = 12.0;
        if (window.sound) {
          window.sound.playCountdown(false);
          window.sound.setMusicIntensity(true);
        }
      } else {
        const prevSec = Math.ceil(this.modeState.countdownTimer);
        this.modeState.countdownTimer -= dt;
        const curSec = Math.ceil(this.modeState.countdownTimer);
        if (curSec < prevSec && curSec > 0 && window.sound) {
          window.sound.playCountdown(curSec <= 3);
        }
        if (this.modeState.countdownTimer <= 0 && !this.isGameOver) {
          this.isGameOver = true;
          const isWin = (leadingTeam === 1);
          const currentMatchId = this.matchId;
          setTimeout(() => {
            if (!this.isRunning || this.matchId !== currentMatchId) return;
            if (window.ui && typeof window.ui.showGameOver === 'function') {
              window.ui.showGameOver(isWin, isWin ? 1 : 2, this.player, this.matchStats);
            }
          }, 600);
        }
      }
    } else {
      if (this.modeState.countdownTeam !== 0 && window.sound) {
        window.sound.setMusicIntensity(false);
      }
      this.modeState.countdownTeam = 0;
      this.modeState.countdownTimer = 12.0;
    }
  }

  updateBlitzMode(dt) {
    this.modeState.blitzTimer = Math.max(0, this.modeState.blitzTimer - dt);

    if (this.modeState.blitzTimer <= 15 && window.sound) {
      window.sound.setMusicIntensity(true);
    }

    this.respawnCrateTimer += dt;
    if (this.respawnCrateTimer >= 9.0) {
      this.respawnCrateTimer = 0;
      const broken = this.boxes.filter(b => b.isBroken);
      if (broken.length > 0) {
        const pick = broken[Math.floor(Math.random() * broken.length)];
        pick.respawn();
      }
    }

    if (this.modeState.blitzTimer <= 0 && !this.isGameOver) {
      this.isGameOver = true;
      const all = [this.player, ...this.bots].filter(Boolean);
      all.sort((a, b) => (b.kills - a.kills) || (b.powerCubes - a.powerCubes));
      const rank = Math.max(1, all.indexOf(this.player) + 1);
      const isWin = rank === 1;
      const currentMatchId = this.matchId;
      setTimeout(() => {
        if (!this.isRunning || this.matchId !== currentMatchId) return;
        if (window.ui && typeof window.ui.showGameOver === 'function') {
          window.ui.showGameOver(isWin, rank, this.player, this.matchStats);
        }
      }, 600);
    }
  }

  getBlitzStandings() {
    const all = [this.player, ...this.bots].filter(Boolean);
    return all.slice().sort((a, b) => (b.kills - a.kills) || (b.powerCubes - a.powerCubes));
  }

  respawnEntity(ent) {
    if (!ent) return;
    let sx = 0, sz = 0;
    if (this.gameMode === 'gemgrab') {
      sx = (Math.random() - 0.5) * 18;
      sz = ent.team === 1 ? 56 : -56;
    } else {
      const sp = this.getRandomSpawn(30, 56);
      sx = sp.x;
      sz = sp.z;
    }
    ent.respawnAt(sx, sz);
  }

  triggerChainShock(firstTarget, owner, baseDmg) {
    const allLiving = [this.player, ...this.bots].filter(e =>
      e && !e.isDead && !e.jumpFly && e !== owner && e !== firstTarget &&
      (!owner || this.gameMode !== 'gemgrab' || e.team !== owner.team)
    );
    if (allLiving.length === 0) return;

    const hasSP = owner && owner.config.id === 'arkasha' && owner.hasStarPower;
    const arkSuper = BRAWLERS.arkasha.superStats;
    const arkSP = BRAWLERS.arkasha.starPower;
    const mult = owner ? owner.powerMult * (1 + owner.powerCubes * 0.08) : 1;
    const maxJumps = hasSP ? arkSuper.chainJumpsWithSP : arkSuper.chainJumps;
    const jumpDmgs = arkSuper.chainDamages;
    const jumpRadii = arkSuper.chainRadii;

    let curFrom = firstTarget;
    const hitSet = new Set([firstTarget]);
    if (hasSP) firstTarget.slowTimer = Math.max(firstTarget.slowTimer, arkSP.slowDuration);

    for (let j = 0; j < maxJumps; j++) {
      let nextTarget = null;
      let minD = jumpRadii[j];
      for (const t of allLiving) {
        if (hitSet.has(t)) continue;
        const d = curFrom.mesh.position.distanceTo(t.mesh.position);
        if (d < minD) {
          minD = d;
          nextTarget = t;
        }
      }
      if (!nextTarget) break;
      hitSet.add(nextTarget);
      this.createChainLightning(curFrom.mesh.position, nextTarget.mesh.position);
      nextTarget.takeDamage(Math.round(jumpDmgs[j] * mult), owner, 'цепной импульс');
      if (hasSP) nextTarget.slowTimer = Math.max(nextTarget.slowTimer, arkSP.slowDuration);
      curFrom = nextTarget;
    }
  }

  updateEntity(ent, dt) {
    // Полёт на прыжковом трамплине
    if (ent.jumpFly) {
      ent.jumpFly.age += dt;
      const p = Math.min(1, ent.jumpFly.age / ent.jumpFly.duration);
      ent.mesh.position.x = ent.jumpFly.startX + (ent.jumpFly.targetX - ent.jumpFly.startX) * p;
      ent.mesh.position.z = ent.jumpFly.startZ + (ent.jumpFly.targetZ - ent.jumpFly.startZ) * p;
      ent.mesh.position.y = Math.sin(p * Math.PI) * ent.jumpFly.peakHeight;
      ent.mesh.rotation.y += dt * 7;
      if (p >= 1) {
        ent.mesh.position.y = 0;
        ent.jumpFly = null;
        ent.jumpPadCooldown = 1.2;
        this.spawnShockwaveRing(ent.mesh.position, 3.6, 0x38bdf8, 0.28);
        this.createSparks(ent.mesh.position, 0x38bdf8, 10);
      }
      ent.update(dt, this.camera);
      return;
    }

    // Активный таранный рывок Мишани
    if (ent.dashActive) {
      ent.dashTimer -= dt;
      const stepX = ent.dashDirX * ent.dashSpeed * dt;
      const stepZ = ent.dashDirZ * ent.dashSpeed * dt;
      const nextX = ent.mesh.position.x + stepX;
      const nextZ = ent.mesh.position.z + stepZ;

      if (this.isPointBlocked(nextX, nextZ, ent.radius)) {
        ent.dashActive = false;
        this.spawnShockwaveRing(ent.mesh.position, 4.5, 0xf97316, 0.3);
        this.addScreenShake(0.35);
      } else {
        ent.mesh.position.x = nextX;
        ent.mesh.position.z = nextZ;
        if (Math.random() < (this.settings.quality === 'low' ? 0.25 : 0.65)) {
          this.spawnParticle(nextX, 0.5, nextZ, 0xf97316, 0.28);
        }

        const living = [this.player, ...this.bots];
        for (const t of living) {
          if (!t || t === ent || t.isDead || t.jumpFly || ent.dashHitSet.has(t)) continue;
          if (this.gameMode === 'gemgrab' && t.team === ent.team) continue;
          if (Math.hypot(t.mesh.position.x - nextX, t.mesh.position.z - nextZ) < ent.radius + t.radius + 1.2) {
            ent.dashHitSet.add(t);
            t.takeDamage(ent.dashDamage, ent, 'бычий наезд');
            const ka = Math.atan2(t.mesh.position.x - nextX, t.mesh.position.z - nextZ);
            t.vx = Math.sin(ka) * 26;
            t.vz = Math.cos(ka) * 26;
            t.knockbackTimer = 0.22;
            this.createSparks(t.mesh.position, 0xf97316, 12);
          }
        }
        for (const b of this.boxes) {
          if (b.isBroken || ent.dashHitSet.has(b)) continue;
          if (Math.hypot(b.mesh.position.x - nextX, b.mesh.position.z - nextZ) < ent.radius + b.radius + 0.8) {
            ent.dashHitSet.add(b);
            b.takeDamage(ent.dashDamage, ent);
          }
        }
      }

      if (ent.dashTimer <= 0) {
        ent.dashActive = false;
        ent.vx = 0;
        ent.vz = 0;
      }

      const MAP_LIMIT = 89.5;
      ent.mesh.position.x = Math.max(-MAP_LIMIT, Math.min(MAP_LIMIT, ent.mesh.position.x));
      ent.mesh.position.z = Math.max(-MAP_LIMIT, Math.min(MAP_LIMIT, ent.mesh.position.z));
      ent.update(dt, this.camera);
      return;
    }

    const nextX = ent.mesh.position.x + ent.vx * dt;
    const nextZ = ent.mesh.position.z + ent.vz * dt;

    let canMoveX = true;
    let canMoveZ = true;

    for (const w of this.walls) {
      if (Math.abs(nextX - w.x) < (w.w / 2 + ent.radius) && Math.abs(ent.mesh.position.z - w.z) < (w.d / 2 + ent.radius)) {
        canMoveX = false;
      }
      if (Math.abs(ent.mesh.position.x - w.x) < (w.w / 2 + ent.radius) && Math.abs(nextZ - w.z) < (w.d / 2 + ent.radius)) {
        canMoveZ = false;
      }
    }

    for (const b of this.boxes) {
      if (b.isBroken) continue;
      if (Math.hypot(nextX - b.mesh.position.x, ent.mesh.position.z - b.mesh.position.z) < (b.radius + ent.radius)) {
        canMoveX = false;
      }
      if (Math.hypot(ent.mesh.position.x - b.mesh.position.x, nextZ - b.mesh.position.z) < (b.radius + ent.radius)) {
        canMoveZ = false;
      }
    }

    if (canMoveX) ent.mesh.position.x = nextX;
    if (canMoveZ) ent.mesh.position.z = nextZ;

    const MAP_LIMIT = 89.5;
    ent.mesh.position.x = Math.max(-MAP_LIMIT, Math.min(MAP_LIMIT, ent.mesh.position.x));
    ent.mesh.position.z = Math.max(-MAP_LIMIT, Math.min(MAP_LIMIT, ent.mesh.position.z));

    const wasInBush = ent.isInBush;
    ent.isInBush = false;
    for (const bush of this.bushes) {
      if (Math.hypot(ent.mesh.position.x - bush.x, ent.mesh.position.z - bush.z) < bush.r) {
        ent.isInBush = true;
        break;
      }
    }
    if (!wasInBush && ent.isInBush && ent === this.player && window.sound) {
      window.sound.playBushRustle();
    }

    ent.update(dt, this.camera);
  }

  // Направление движения бота с обходом стен и анти-застреванием
  steerBotMove(bot, desiredAngle, speedMult = 1.0) {
    const sm = speedMult * bot.getSpeedMultiplier();
    const checkDist = 3.5;
    const anglesToTry = [0, 0.55, -0.55, 1.15, -1.15, 1.85, -1.85, Math.PI];

    // Приоритет выбора стороны обхода при застревании
    if (bot.unstuckTimer > 0) {
      const a = bot.unstuckAngle;
      bot.vx = Math.sin(a) * bot.speed * sm;
      bot.vz = Math.cos(a) * bot.speed * sm;
      return;
    }

    for (const offset of anglesToTry) {
      const a = desiredAngle + offset;
      const testX = bot.mesh.position.x + Math.sin(a) * checkDist;
      const testZ = bot.mesh.position.z + Math.cos(a) * checkDist;
      if (!this.isPointBlocked(testX, testZ, bot.radius)) {
        // Избегаем видимых вражеских капканов
        let trapDanger = false;
        for (const tr of this.traps) {
          if (tr.owner !== bot && (!tr.owner || this.gameMode !== 'gemgrab' || tr.owner.team !== bot.team)) {
            if (Math.hypot(testX - tr.mesh.position.x, testZ - tr.mesh.position.z) < tr.radius + 1.6) {
              trapDanger = true;
              break;
            }
          }
        }
        if (!trapDanger) {
          bot.vx = Math.sin(a) * bot.speed * sm;
          bot.vz = Math.cos(a) * bot.speed * sm;
          return;
        }
      }
    }
    bot.vx = Math.sin(desiredAngle) * bot.speed * sm;
    bot.vz = Math.cos(desiredAngle) * bot.speed * sm;
  }

  updateBotAI(bot, dt) {
    bot.aiDecisionTimer = (bot.aiDecisionTimer || 0) + dt;
    if (bot.unstuckTimer > 0) bot.unstuckTimer -= dt;

    if (bot.jumpFly || bot.dashActive) return;

    if (bot.stunTimer > 0 || bot.rootTimer > 0 || bot.knockbackTimer > 0) {
      if (bot.knockbackTimer <= 0) {
        bot.vx = 0;
        bot.vz = 0;
      }
      return;
    }

    // Проверка на застревание каждые 0.65с
    bot.stuckCheckTimer = (bot.stuckCheckTimer || 0) + dt;
    if (bot.stuckCheckTimer >= 0.65) {
      bot.stuckCheckTimer = 0;
      const speedTrying = Math.hypot(bot.vx, bot.vz);
      const moved = Math.hypot(bot.mesh.position.x - (bot.lastCheckX || bot.mesh.position.x), bot.mesh.position.z - (bot.lastCheckZ || bot.mesh.position.z));
      bot.lastCheckX = bot.mesh.position.x;
      bot.lastCheckZ = bot.mesh.position.z;
      if (speedTrying > 3.0 && moved < 0.7) {
        bot.unstuckTimer = 0.65;
        bot.unstuckAngle = Math.atan2(bot.vx, bot.vz) + (Math.random() < 0.5 ? 1.8 : -1.8);
      }
    }

    if (bot.aiDecisionTimer > 0.25) {
      bot.aiDecisionTimer = 0;

      // 1. В Showdown убегаем от ядовитого дыма заранее
      if (this.gameMode === 'showdown') {
        const distFromCenter = Math.hypot(bot.mesh.position.x, bot.mesh.position.z);
        if (distFromCenter > this.poisonGas.radius - 11) {
          const angle = Math.atan2(-bot.mesh.position.x, -bot.mesh.position.z);
          this.steerBotMove(bot, angle, 1.0);
          bot.mesh.rotation.y = angle;
          return;
        }
      }

      // 2. Поиск врагов
      let target = null;
      let bestScore = -9999;
      let targetDist = 999;
      const allEnemies = [this.player, ...this.bots].filter(e =>
        e && !e.isDead && !e.jumpFly && e !== bot && (this.gameMode !== 'gemgrab' || e.team !== bot.team)
      );

      for (const t of allEnemies) {
        if (t.stealthTimer > 0) continue;
        const d = bot.mesh.position.distanceTo(t.mesh.position);
        if (t.isInBush && t.poisonTicks <= 0 && t.revealTimer <= 0 && d > 8.5) continue;

        // Умный скоринг цели: близость + добивание раненых + носители кристаллов
        let score = -d;
        if (t.hp < t.maxHp * 0.4) score += 14;
        if (this.gameMode === 'gemgrab' && t.carriedGems >= 3) score += t.carriedGems * 3;
        if (score > bestScore) {
          bestScore = score;
          targetDist = d;
          target = t;
        }
      }

      // 3. В Gem Grab: если у бота >= 4 кристаллов или мало HP с 2+ кристаллами — отступает к своей базе!
      if (this.gameMode === 'gemgrab' && (bot.carriedGems >= 4 || (bot.carriedGems >= 2 && bot.hp < bot.maxHp * 0.5))) {
        const baseZ = bot.team === 1 ? 52 : -52;
        const distBase = Math.hypot(bot.mesh.position.x, bot.mesh.position.z - baseZ);
        if (distBase > 9) {
          const retAngle = Math.atan2(-bot.mesh.position.x, baseZ - bot.mesh.position.z);
          this.steerBotMove(bot, retAngle, 1.0);
          bot.mesh.rotation.y = retAngle;
          if (target && targetDist < bot.bulletRange && bot.ammo >= 1 && bot.silenceTimer <= 0) {
            const aim = Math.atan2(target.mesh.position.x - bot.mesh.position.x, target.mesh.position.z - bot.mesh.position.z);
            bot.fire(aim, Math.min(bot.bulletRange, targetDist));
          }
          return;
        }
      }

      // 4. Отступление при критическом HP
      if (bot.hp < bot.maxHp * 0.28 && target && targetDist < 20) {
        const angle = Math.atan2(bot.mesh.position.x - target.mesh.position.x, bot.mesh.position.z - target.mesh.position.z);
        this.steerBotMove(bot, angle, 1.0);
        bot.mesh.rotation.y = angle;
        if (bot.isSuperReady && bot.config.id === 'senya') bot.castSuper(angle);
        else if (bot.isSuperReady && bot.config.id === 'fedya') bot.castSuper(angle);
        return;
      }

      // 5. Подбор ближайших кристаллов / Звёзд силы
      let nearestLoot = null;
      let lootDist = 24;
      if (this.gameMode === 'gemgrab') {
        for (const gem of this.gems) {
          const d = bot.mesh.position.distanceTo(gem.mesh.position);
          if (d < lootDist) {
            lootDist = d;
            nearestLoot = gem;
          }
        }
      }
      if (!nearestLoot) {
        for (const pk of this.pickups) {
          const d = bot.mesh.position.distanceTo(pk.mesh.position);
          if (d < lootDist) {
            lootDist = d;
            nearestLoot = pk;
          }
        }
      }

      if (nearestLoot && (!target || lootDist < targetDist * 0.8)) {
        const dx = nearestLoot.mesh.position.x - bot.mesh.position.x;
        const dz = nearestLoot.mesh.position.z - bot.mesh.position.z;
        const angle = Math.atan2(dx, dz);
        this.steerBotMove(bot, angle, 1.0);
        bot.mesh.rotation.y = angle;
        return;
      }

      // 6. Поиск ящика
      let nearestBox = null;
      let boxDist = 999;
      for (const box of this.boxes) {
        if (box.isBroken) continue;
        const d = bot.mesh.position.distanceTo(box.mesh.position);
        if (d < boxDist) {
          boxDist = d;
          nearestBox = box;
        }
      }

      // 7. Боевой ИИ с упреждением выстрелов
      if (target && targetDist < bot.bulletRange + 6) {
        const leadTime = Math.min(0.42, targetDist / (bot.config.bulletSpeed || 35)) * 0.65;
        const predX = target.mesh.position.x + target.vx * leadTime;
        const predZ = target.mesh.position.z + target.vz * leadTime;
        const dx = predX - bot.mesh.position.x;
        const dz = predZ - bot.mesh.position.z;
        const aim = Math.atan2(dx, dz);
        bot.mesh.rotation.y = aim;

        const bypassWalls = (bot.config.attackType === 'lob' || bot.config.attackType === 'ricochet');
        const hasLOS = bypassWalls || this.hasLineOfSight(bot.mesh.position, target.mesh.position);

        if (hasLOS && bot.silenceTimer <= 0) {
          if (bot.isSuperReady && targetDist < bot.bulletRange + 2) {
            bot.castSuper(aim);
          } else if (bot.ammo >= 1 && bot.fireCooldown <= 0 && targetDist <= bot.bulletRange + 1.5) {
            bot.fire(aim, Math.max(6, Math.min(bot.bulletRange, targetDist)));
          }
        }

        if (!hasLOS) {
          this.steerBotMove(bot, aim, 0.95);
        } else if (bot.config.role === 'Тяжеловес' || bot.config.role === 'Разрушитель') {
          this.steerBotMove(bot, aim, 1.0);
        } else if (targetDist < 10.5) {
          this.steerBotMove(bot, aim + Math.PI, 0.95);
        } else {
          const strafeSign = (Math.floor(performance.now() / 1500 + bot.team) % 2 === 0) ? 1 : -1;
          this.steerBotMove(bot, aim + strafeSign * 0.95, 0.78);
        }
      } else if (nearestBox && boxDist < 28) {
        const dx = nearestBox.mesh.position.x - bot.mesh.position.x;
        const dz = nearestBox.mesh.position.z - bot.mesh.position.z;
        const aim = Math.atan2(dx, dz);
        bot.mesh.rotation.y = aim;

        if (boxDist < bot.bulletRange && bot.ammo >= 1 && bot.fireCooldown <= 0 && bot.silenceTimer <= 0) {
          if (this.hasLineOfSight(bot.mesh.position, nearestBox.mesh.position) || bot.config.attackType === 'lob') {
            bot.fire(aim, Math.max(6, Math.min(bot.bulletRange, boxDist)));
          }
        }
        if (boxDist > 4.5) {
          this.steerBotMove(bot, aim, 1.0);
        } else {
          bot.vx = 0;
          bot.vz = 0;
        }
      } else if (this.gameMode === 'gemgrab') {
        const laneOffset = (bot.team === 1 ? -1 : 1) * 4;
        const cx = (Math.random() - 0.5) * 14 - bot.mesh.position.x;
        const cz = laneOffset + (Math.random() - 0.5) * 10 - bot.mesh.position.z;
        const angle = Math.atan2(cx, cz);
        this.steerBotMove(bot, angle, 0.85);
        bot.mesh.rotation.y = angle;
      } else {
        // Тянемся ближе к центру или патрулируем
        const distC = Math.hypot(bot.mesh.position.x, bot.mesh.position.z);
        if (distC > 48) {
          const toCenter = Math.atan2(-bot.mesh.position.x, -bot.mesh.position.z);
          this.steerBotMove(bot, toCenter, 0.72);
          bot.mesh.rotation.y = toCenter;
        } else if (Math.random() < 0.35) {
          const rAngle = Math.random() * Math.PI * 2;
          this.steerBotMove(bot, rAngle, 0.6);
          bot.mesh.rotation.y = rAngle;
        }
      }
    }
  }

  // =========================================================
  // ТАКТИЧЕСКАЯ МИНИКАРТА
  // =========================================================
  drawMinimap() {
    const canvas = document.getElementById('minimapCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const mapSpan = 190;
    const toMap = (val) => ((val + mapSpan / 2) / mapSpan) * size;

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, size, size);

    if (this.gameMode === 'showdown') {
      ctx.fillStyle = 'rgba(147, 51, 234, 0.4)';
      ctx.fillRect(0, 0, size, size);

      const safeR = (this.poisonGas.radius / mapSpan) * size;
      ctx.save();
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, Math.max(2, safeR), 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, size, size);
      ctx.restore();

      ctx.strokeStyle = '#ec4899';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, Math.max(2, safeR), 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(34, 197, 94, 0.45)';
    for (const b of this.bushes) {
      ctx.beginPath();
      ctx.arc(toMap(b.x), toMap(b.z), Math.max(2, (b.r / mapSpan) * size), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#64748b';
    for (const w of this.walls) {
      if (w.w > 100 || w.d > 100) continue;
      const rx = toMap(w.x - w.w / 2);
      const rz = toMap(w.z - w.d / 2);
      const rw = Math.max(2, (w.w / mapSpan) * size);
      const rd = Math.max(2, (w.d / mapSpan) * size);
      ctx.fillRect(rx, rz, rw, rd);
    }

    // Трамплины на миникарте
    ctx.fillStyle = '#38bdf8';
    for (const jp of this.jumpPads) {
      ctx.fillRect(toMap(jp.x) - 2, toMap(jp.z) - 2, 4, 4);
    }

    ctx.fillStyle = '#d97706';
    for (const box of this.boxes) {
      if (!box.isBroken) {
        ctx.fillRect(toMap(box.mesh.position.x) - 1.5, toMap(box.mesh.position.z) - 1.5, 3, 3);
      }
    }

    ctx.fillStyle = '#facc15';
    for (const pk of this.pickups) {
      ctx.fillRect(toMap(pk.mesh.position.x) - 1.5, toMap(pk.mesh.position.z) - 1.5, 3, 3);
    }
    ctx.fillStyle = '#d946ef';
    for (const gm of this.gems) {
      ctx.beginPath();
      ctx.arc(toMap(gm.mesh.position.x), toMap(gm.mesh.position.z), 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (this.gameMode === 'gemgrab') {
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const bot of this.bots) {
      if (bot.isDead || bot.isHiddenFromPlayer) continue;
      ctx.fillStyle = (this.gameMode === 'gemgrab' && bot.team === 1) ? '#38bdf8' : '#ef4444';
      ctx.beginPath();
      ctx.arc(toMap(bot.mesh.position.x), toMap(bot.mesh.position.z), 3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.player && !this.player.isDead) {
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(toMap(this.player.mesh.position.x), toMap(this.player.mesh.position.z), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}

// =========================================================
// КЛАСС СУЩНОСТИ (ИГРОК / БОТ 3D)
// =========================================================
class Entity3D {
  constructor(engine, x, z, config, isBot = false, name = 'Чувачок', team = 0, skinId = 'default') {
    this.engine = engine;
    this.config = config;
    this.isBot = isBot;
    this.name = name;
    this.team = team;
    this.skinId = skinId;
    this.radius = 1.35;

    let level = 1;
    if (!isBot && window.ui && window.ui.state) {
      level = window.ui.state.getBrawlerLevel(config.id);
    } else if (isBot && window.ui && window.ui.state) {
      const playerLvl = window.ui.state.getBrawlerLevel(window.ui.selectedBrawlerKey || 'kolyan');
      level = Math.max(1, Math.min(11, playerLvl - 1 + Math.floor(Math.random() * 2)));
    }

    const st = getBrawlerStatsAtLevel(config.id, level);
    this.level = level;
    this.powerMult = st ? st.mult : 1;
    this.hasStarPower = !!(st && st.hasStarPower);

    this.powerCubes = 0;
    this.carriedGems = 0;
    this.maxHp = st ? st.hp : config.maxHp;
    this.hp = this.maxHp;
    this.speed = config.speed;
    this.damage = st ? st.damage : config.damage;
    this.bulletRange = config.bulletRange;

    this.maxAmmo = config.maxAmmo || 3;
    this.ammo = this.maxAmmo;
    this.reloadSpeed = config.reloadTime;
    if (config.id === 'vasya' && this.hasStarPower) {
      this.reloadSpeed *= config.starPower.reloadMult;
    }
    this.reloadTimer = 0;
    this.fireCooldown = 0;
    this.recoilTimer = 0;

    this.superPoints = 0;
    this.superRequirement = config.superRequirement;
    this.isSuperReady = false;

    this.vx = 0;
    this.vz = 0;
    this.isDead = false;
    this.respawnTimer = 0;
    this.isInBush = false;
    this.isHiddenFromPlayer = false;
    this.stealthTimer = 0;
    this.revealTimer = 0;
    this.shieldTimer = 0;
    this.knockbackTimer = 0;
    this.kills = 0;
    this.walkAnimTimer = 0;

    this.combatTimer = 0;
    this.regenVisualTimer = 0;
    this.speedBoostTimer = 0;

    this.dashActive = false;
    this.dashTimer = 0;
    this.dashSpeed = 46;
    this.dashDirX = 0;
    this.dashDirZ = 0;
    this.dashDamage = 900;
    this.dashHitSet = new Set();

    this.jumpFly = null;
    this.jumpPadCooldown = 0;

    this.stunTimer = 0;
    this.silenceTimer = 0;
    this.rootTimer = 0;
    this.slowTimer = 0;
    this.poisonTicks = 0;
    this.poisonDmg = 0;
    this.poisonOwner = null;
    this.poisonInterval = 0;
    this.steamAuraTimer = 0;

    this.mesh = BrawlerModelBuilder.create(config.id, skinId);
    this.mesh.position.set(x, 0, z);
    this.mesh.userData.isDynamic = true;

    const ringColor = !isBot ? 0x22c55e : ((engine.gameMode === 'gemgrab' && team === 1) ? 0x38bdf8 : 0xef4444);
    this.baseRingColor = ringColor;
    const feetRing = new THREE.Mesh(
      new THREE.RingGeometry(1.38, 1.66, 24),
      applySRGB(new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: !isBot ? 0.88 : 0.68 }))
    );
    feetRing.rotation.x = -Math.PI / 2;
    feetRing.position.y = 0.06;
    this.feetRing = feetRing;
    this.mesh.add(feetRing);

    const feetAura = new THREE.Sprite(applySRGB(new THREE.SpriteMaterial({
      map: TextureFactory.createGlowTexture(),
      color: ringColor,
      transparent: true,
      opacity: !isBot ? 0.34 : 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })));
    feetAura.scale.set(4.1, 4.1, 1);
    feetAura.position.y = 0.25;
    this.feetAura = feetAura;
    this.mesh.add(feetAura);

    // Гладкий голографический барьер возрождения вместо грубой wireframe-сетки
    const shieldGrp = new THREE.Group();
    const bubbleMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0x38bdf8, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    bubbleMat.userData = { noFlash: true };
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.78, 18, 14), bubbleMat);
    shieldGrp.add(bubble);
    const orbitMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0x7dd3fc, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    orbitMat.userData = { noFlash: true };
    const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.065, 8, 28), orbitMat);
    orbitRing.rotation.x = Math.PI * 0.42;
    shieldGrp.add(orbitRing);
    shieldGrp.position.y = 1.28;
    shieldGrp.visible = false;
    this.shieldMesh = shieldGrp;
    this.mesh.add(this.shieldMesh);

    // Индикатор статуса над головой (кольцо оглушения / глушилки)
    const statusRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.08, 6, 16),
      applySRGB(new THREE.MeshBasicMaterial({ color: 0xfacc15 }))
    );
    statusRing.rotation.x = Math.PI / 2;
    statusRing.position.y = 2.95;
    statusRing.visible = false;
    this.statusRing = statusRing;
    this.mesh.add(statusRing);

    engine.scene.add(this.mesh);
    // Кэшируем уникальные материалы модели для быстрой белой вспышки при уроне (без traverse каждый удар)
    const flashSet = new Set();
    this.mesh.traverse(child => {
      if (child.isMesh && child.material && child.material.emissive &&
          !child.material.userData?.isOutline && !child.material.userData?.noFlash &&
          child !== this.feetRing && child !== this.shieldMesh && child !== this.statusRing) {
        flashSet.add(child.material);
      }
    });
    this._flashMaterials = Array.from(flashSet);
    this.createBillboard();
  }

  getSpeedMultiplier() {
    let m = 1.0;
    if (this.stealthTimer > 0) m *= BRAWLERS.senya.superStats.speedMult;
    if (this.steamAuraTimer > 0) m *= BRAWLERS.vasya.superStats.auraSpeedMult;
    if (this.speedBoostTimer > 0) m *= 1.28;
    if (this.config.id === 'mishanya' && this.hasStarPower && this.hp < this.maxHp * this.config.starPower.hpThreshold) m *= this.config.starPower.speedMult;
    if (this.slowTimer > 0) m *= 0.72;
    return m;
  }

  launchJump(targetX, targetZ) {
    this.jumpFly = {
      startX: this.mesh.position.x,
      startZ: this.mesh.position.z,
      targetX,
      targetZ,
      age: 0,
      duration: 0.78,
      peakHeight: 9.0
    };
    this.dashActive = false;
    this.vx = 0;
    this.vz = 0;
  }

  respawnAt(x, z) {
    this.isDead = false;
    this.hp = this.maxHp;
    this.ammo = this.maxAmmo;
    this.reloadTimer = 0;
    this.stunTimer = 0;
    this.silenceTimer = 0;
    this.rootTimer = 0;
    this.slowTimer = 0;
    this.poisonTicks = 0;
    this.poisonOwner = null;
    this.combatTimer = 0;
    this.dashActive = false;
    this.jumpFly = null;
    this.shieldTimer = 2.5;
    this.mesh.position.set(x, 0, z);
    this.mesh.visible = true;
    this.engine.scene.add(this.mesh);
    this.updateBillboard(true);
    this.engine.spawnShockwaveRing(this.mesh.position, 4.0, 0x38bdf8, 0.35);
  }

  createBillboard() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    this.bbCanvas = canvas;
    this.bbCtx = canvas.getContext('2d');
    this.bbTex = new THREE.CanvasTexture(canvas);
    if (typeof THREE.sRGBEncoding !== 'undefined') this.bbTex.encoding = THREE.sRGBEncoding;

    this._bbState = null;
    this._lastOpacity = null;

    const mat = new THREE.SpriteMaterial({ map: this.bbTex, depthTest: false, toneMapped: false });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.scale.set(8.8, 4.4, 1);
    this.sprite.position.set(0, 4.35, 0);
    this.sprite.userData.disposeOwnMap = true;
    this.mesh.add(this.sprite);
    this.updateBillboard(true);
  }

  updateBillboard(force = false) {
    const ctx = this.bbCtx;
    if (!ctx) return;

    let statusIcon = '';
    if (this.stunTimer > 0) statusIcon = ' 💫 СТАН';
    else if (this.silenceTimer > 0) statusIcon = ' 🔇 ГЛУШИЛКА';
    else if (this.rootTimer > 0) statusIcon = ' 🪤 КАПКАН';
    else if (this.poisonTicks > 0) statusIcon = ' ☠️ ЯД';

    const isGemMode = !!(this.engine && this.engine.gameMode === 'gemgrab');
    const stars = isGemMode ? (this.carriedGems || 0) : (this.powerCubes || 0);
    const roundedHp = Math.round(this.hp);
    const isPoisoned = this.poisonTicks > 0;
    const reloadStep = (!this.isBot && this.ammo < this.maxAmmo)
      ? Math.floor(Math.min(1, this.reloadTimer / this.reloadSpeed) * 16)
      : -1;

    if (!force && this._bbState) {
      const prev = this._bbState;
      const hpThreshold = Math.max(15, Math.round(this.maxHp * 0.01));
      const hpDirty = roundedHp !== prev.hp && (
        roundedHp < prev.hp ||
        roundedHp >= this.maxHp ||
        roundedHp <= 0 ||
        Math.abs(roundedHp - prev.hp) >= hpThreshold
      );
      if (
        !hpDirty &&
        this.maxHp === prev.maxHp &&
        stars === prev.stars &&
        isGemMode === prev.isGemMode &&
        statusIcon === prev.statusIcon &&
        isPoisoned === prev.isPoisoned &&
        this.name === prev.name &&
        (this.isBot || (this.ammo === prev.ammo && reloadStep === prev.reloadStep))
      ) {
        return;
      }
    }

    this._bbState = {
      hp: roundedHp,
      maxHp: this.maxHp,
      stars,
      isGemMode,
      statusIcon,
      isPoisoned,
      name: this.name,
      ammo: this.ammo,
      reloadStep
    };

    ctx.clearRect(0, 0, 512, 256);

    ctx.font = '900 26px "Russo One", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 6;
    ctx.strokeText(`${this.name}${statusIcon}`, 256, 26);
    ctx.fillText(`${this.name}${statusIcon}`, 256, 26);

    const badgeW = 200;
    const badgeH = 62;
    const badgeX = 256 - badgeW / 2;
    const badgeY = 44;
    const badgeRadius = 31;

    const isLowQ = this.engine && this.engine.settings && this.engine.settings.quality === 'low';
    ctx.save();
    if (!isLowQ) {
      if (stars > 0) {
        ctx.shadowColor = isGemMode ? 'rgba(217, 70, 239, 0.85)' : 'rgba(250, 204, 21, 0.85)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 2;
      } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 2;
      }
    }

    const badgeGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX, badgeY + badgeH);
    badgeGrad.addColorStop(0, stars > 0 ? '#1e1b4b' : '#1e293b');
    badgeGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = badgeGrad;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(badgeX, badgeY, badgeW, badgeH, badgeRadius);
    else ctx.rect(badgeX, badgeY, badgeW, badgeH);
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = stars > 0 ? 4.5 : 3.0;
    ctx.strokeStyle = stars > 0 ? (isGemMode ? '#d946ef' : '#facc15') : '#64748b';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(badgeX, badgeY, badgeW, badgeH, badgeRadius);
    else ctx.rect(badgeX, badgeY, badgeW, badgeH);
    ctx.stroke();

    const starCenterX = badgeX + 48;
    const starCenterY = badgeY + badgeH / 2;
    ctx.save();
    ctx.beginPath();
    if (isGemMode) {
      ctx.moveTo(starCenterX, starCenterY - 19);
      ctx.lineTo(starCenterX + 16, starCenterY);
      ctx.lineTo(starCenterX, starCenterY + 19);
      ctx.lineTo(starCenterX - 16, starCenterY);
    } else {
      const starRadiusOuter = 22;
      const starRadiusInner = 10.5;
      for (let i = 0; i < 5; i++) {
        const aOuter = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        const aInner = aOuter + Math.PI / 5;
        const ox = starCenterX + Math.cos(aOuter) * starRadiusOuter;
        const oy = starCenterY + Math.sin(aOuter) * starRadiusOuter;
        const ix = starCenterX + Math.cos(aInner) * starRadiusInner;
        const iy = starCenterY + Math.sin(aInner) * starRadiusInner;
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
    }
    ctx.closePath();
    ctx.fillStyle = stars > 0 ? (isGemMode ? '#e879f9' : '#fde047') : '#94a3b8';
    ctx.fill();
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();

    ctx.font = '900 44px "Russo One", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = stars > 0 ? (isGemMode ? '#f5d0fe' : '#fef08a') : '#cbd5e1';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 7;
    const starCountX = badgeX + 130;
    const starCountY = badgeY + badgeH / 2 + 1;
    ctx.strokeText(`${stars}`, starCountX, starCountY);
    ctx.fillText(`${stars}`, starCountX, starCountY);

    const barW = 420;
    const barH = 34;
    const barX = 256 - barW / 2;
    const barY = 116;

    ctx.fillStyle = '#090d16';
    ctx.fillRect(barX - 2, barY - 2, barW + 4, barH + 4);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(barX - 2, barY - 2, barW + 4, barH + 4);

    const pct = Math.max(0, this.hp / this.maxHp);
    let barColor = !this.isBot ? '#22c55e' : ((this.engine && this.engine.gameMode === 'gemgrab' && this.team === 1) ? '#38bdf8' : '#ef4444');
    if (this.poisonTicks > 0) barColor = '#10b981';

    ctx.fillStyle = barColor;
    ctx.fillRect(barX, barY, barW * pct, barH);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.fillRect(barX, barY, barW * pct, barH * 0.42);

    ctx.font = '900 18px "Russo One", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 4;
    const hpText = `${Math.round(this.hp)} / ${this.maxHp}`;
    ctx.strokeText(hpText, 256, barY + barH / 2);
    ctx.fillText(hpText, 256, barY + barH / 2);

    if (!this.isBot) {
      const slots = this.maxAmmo;
      const gap = 8;
      const slotW = (barW - gap * (slots - 1)) / slots;
      const slotY = 158;
      const slotH = 16;

      for (let i = 0; i < slots; i++) {
        const sx = barX + i * (slotW + gap);
        ctx.fillStyle = '#090d16';
        ctx.fillRect(sx, slotY, slotW, slotH);

        if (i < this.ammo) {
          ctx.fillStyle = '#f97316';
          ctx.fillRect(sx + 2, slotY + 2, slotW - 4, slotH - 4);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(sx + 2, slotY + 2, slotW - 4, (slotH - 4) * 0.45);
        } else if (i === this.ammo) {
          const prog = Math.min(1, this.reloadTimer / this.reloadSpeed);
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(sx + 2, slotY + 2, (slotW - 4) * prog, slotH - 4);
        }
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx, slotY, slotW, slotH);
      }
    }

    this.bbTex.needsUpdate = true;
  }

  applyStun(duration) {
    this.stunTimer = Math.max(this.stunTimer, duration);
    this.vx = 0;
    this.vz = 0;
    this.dashActive = false;
    this.engine.spawnFloatingLabel(this.mesh.position, '💫 СТАН!', '#facc15', 'status');
  }

  applySilence(duration) {
    this.silenceTimer = Math.max(this.silenceTimer, duration);
    this.engine.spawnFloatingLabel(this.mesh.position, '🔇 ГЛУШИЛКА!', '#6366f1', 'status');
  }

  applyRoot(duration) {
    this.rootTimer = Math.max(this.rootTimer, duration);
    this.vx = 0;
    this.vz = 0;
    this.dashActive = false;
    this.engine.spawnFloatingLabel(this.mesh.position, '🪤 КАПКАН!', '#84cc16', 'status');
  }

  applyPoison(ticks, dmgPerTick, owner = null) {
    this.poisonTicks = ticks;
    this.poisonDmg = dmgPerTick;
    this.poisonOwner = owner;
    this.poisonInterval = 0;
    this.engine.spawnFloatingLabel(this.mesh.position, '☣️ ЯД!', '#c084fc', 'poison');
  }

  chargeSuper(amount = 1) {
    if (this.isSuperReady) return;
    this.superPoints += amount;
    if (this.superPoints >= this.superRequirement) {
      this.isSuperReady = true;
      if (!this.isBot && window.sound) window.sound.playSuperReady();
      this.engine.spawnFloatingLabel(this.mesh.position, '⚡ УЛЬТА ГОТОВА!', '#facc15', 'status');
    }
  }

  onKillEnemy() {
    if (this.config.id === 'senya' && this.hasStarPower && !this.isDead) {
      const sp = this.config.starPower;
      this.hp = Math.min(this.maxHp, this.hp + sp.killHeal);
      this.speedBoostTimer = Math.max(this.speedBoostTimer, sp.killSpeedBoostDuration);
      this.engine.spawnFloatingLabel(this.mesh.position, `💨 +${sp.killHeal} HP!`, '#4ade80', 'heal');
    }
  }

  fire(angle, overrideDist = null) {
    if (this.ammo < 1 || this.isDead || this.fireCooldown > 0 || this.jumpFly) return;
    if (this.stunTimer > 0 || this.silenceTimer > 0) return;

    this.ammo -= 1;
    this.fireCooldown = 0.22;
    this.revealTimer = 0.9;
    this.combatTimer = 2.6;

    if (!this.isBot) {
      this.engine.matchStats.shotsFired++;
    }

    if (window.sound) {
      let soundVol = 1.0;
      if (this.isBot) {
        if (this.engine.player && !this.engine.player.isDead) {
          const dist = this.mesh.position.distanceTo(this.engine.player.mesh.position);
          if (dist > 45) soundVol = 0;
          else soundVol = Math.max(0.08, 0.45 * (1 - dist / 45));
        } else {
          soundVol = 0.25;
        }
      }
      if (soundVol > 0) {
        window.sound.playShoot(this.config.attackType, soundVol);
      }
    }

    if (this.mesh.userData.weapon) {
      this.mesh.userData.weapon.position.z = 0.2;
      this.recoilTimer = 0.09;
    }

    const type = this.config.attackType;
    const pos = this.mesh.position.clone();
    pos.y += 1.0;
    if (type !== 'cleave' && (!this.isBot || (this.engine.player && pos.distanceTo(this.engine.player.mesh.position) < 42))) {
      this.engine.spawnMuzzleFlash(pos, angle, this.config.color);
    }

    let finalDamage = this.damage;
    let isAmbushCrit = false;
    if (this.stealthTimer > 0) {
      finalDamage = Math.round(this.damage * BRAWLERS.senya.superStats.ambushDamageMult);
      this.stealthTimer = 0;
      isAmbushCrit = true;
      this.engine.spawnFloatingLabel(this.mesh.position, '💥 ЗАСАДА +50%!', '#facc15', 'crit');
    }

    const spdBonus = (this.config.id === 'kolyan' && this.hasStarPower) ? this.config.starPower.speedMult : 1.0;

    if (type === 'shotgun') {
      const pellets = 5;
      const spread = 0.55;
      for (let i = 0; i < pellets; i++) {
        const a = angle - spread / 2 + (spread / (pellets - 1)) * i;
        const p = this.engine.spawnProjectile(
          pos, a, finalDamage,
          this.config.bulletSpeed, this.config.bulletRange,
          this.config.bulletRadius, this.config.color, this, false, 'pellet'
        );
        if (p && isAmbushCrit) p.isCrit = true;
      }
    } else if (type === 'triple') {
      const spread = 0.25;
      for (let i = -1; i <= 1; i++) {
        const p = this.engine.spawnProjectile(
          pos, angle + i * spread, finalDamage,
          this.config.bulletSpeed, this.config.bulletRange,
          this.config.bulletRadius, 0xfacc15, this, false, 'coin'
        );
        if (p && isAmbushCrit) p.isCrit = true;
      }
    } else if (type === 'rocket') {
      this.engine.spawnProjectile(
        pos, angle, finalDamage,
        this.config.bulletSpeed, this.config.bulletRange,
        this.config.bulletRadius, 0xef4444, this, true, 'rocket'
      );
    } else if (type === 'steam') {
      const count = 5;
      const spread = 0.42;
      for (let i = 0; i < count; i++) {
        const a = angle - spread / 2 + (spread / (count - 1)) * i;
        const p = this.engine.spawnProjectile(
          pos, a, finalDamage,
          this.config.bulletSpeed + (Math.random() - 0.5) * 4, this.config.bulletRange,
          this.config.bulletRadius, 0x06b6d4, this, false, 'steam'
        );
        if (p) p.isSteam = true;
      }
    } else if (type === 'cleave') {
      this.engine.createSlashEffect(pos, angle, 0xd97706);
      const range = this.config.bulletRange || 11.5;
      const fov = 2.2;
      const allTargets = [this.engine.player, ...this.engine.bots, ...this.engine.boxes].filter(e =>
        e && e !== this && !e.isDead && !e.isBroken && !e.jumpFly &&
        (!this.engine.gameMode || this.engine.gameMode !== 'gemgrab' || e.team === undefined || e.team !== this.team)
      );

      let hitEnemy = false;
      for (const t of allTargets) {
        const d = Math.hypot(this.mesh.position.x - t.mesh.position.x, this.mesh.position.z - t.mesh.position.z);
        if (d <= range + (t.radius || 1.35)) {
          const dx = t.mesh.position.x - this.mesh.position.x;
          const dz = t.mesh.position.z - this.mesh.position.z;
          const targetAngle = Math.atan2(dx, dz);
          let diff = Math.abs(targetAngle - angle);
          if (diff > Math.PI) diff = 2 * Math.PI - diff;
          if (diff < fov / 2) {
            t.takeDamage(finalDamage, this, 'удар ломиком', isAmbushCrit);
            this.engine.createSparks(t.mesh.position, 0xd97706);
            if (t.vx !== undefined) {
              // Только живые бойцы заряжают ульту и получают отталкивание/вампиризм
              this.chargeSuper(this.engine.gameMode === 'blitz' ? 1.5 : 1);
              const kbForce = this.hasStarPower ? this.config.starPower.knockbackForceWithSP : this.config.starPower.knockbackForce;
              t.vx = Math.sin(targetAngle) * kbForce;
              t.vz = Math.cos(targetAngle) * kbForce;
              t.knockbackTimer = 0.14;
              if (this.hasStarPower) {
                const healAmt = this.config.starPower.hitHeal;
                this.hp = Math.min(this.maxHp, this.hp + healAmt);
                this.engine.spawnFloatingLabel(this.mesh.position, `+${healAmt} 💚`, '#4ade80', 'heal');
              }
              hitEnemy = true;
            }
          }
        }
      }
      if (hitEnemy && !this.isBot) {
        this.engine.matchStats.shotsHit++;
        if (window.sound) window.sound.playHit();
      }
    } else if (type === 'ricochet') {
      const p = this.engine.spawnProjectile(
        pos, angle, finalDamage,
        this.config.bulletSpeed, this.config.bulletRange,
        this.config.bulletRadius, 0xec4899, this, false, 'razor'
      );
      if (p) p.bouncesLeft = 2;
    } else if (type === 'poison') {
      const p = this.engine.spawnProjectile(
        pos, angle, finalDamage,
        this.config.bulletSpeed, this.config.bulletRange,
        this.config.bulletRadius, 0x10b981, this, false, 'syringe'
      );
      if (p) p.isPoison = true;
    } else if (type === 'lob') {
      let lobRange = overrideDist || this.config.bulletRange;
      if (!this.isBot && !overrideDist) {
        lobRange = this.engine.getPlayerLobDistance();
      }
      const p = this.engine.spawnProjectile(
        pos, angle, finalDamage,
        this.config.bulletSpeed, lobRange,
        this.config.bulletRadius, 0x84cc16, this, false, 'tire'
      );
      if (p) p.isLob = true;
    } else if (type === 'chain') {
      const p = this.engine.spawnProjectile(
        pos, angle, finalDamage,
        this.config.bulletSpeed, this.config.bulletRange,
        this.config.bulletRadius, 0x6366f1, this, false, 'electric'
      );
      if (p) p.isChain = true;
    } else {
      this.engine.spawnProjectile(
        pos, angle, finalDamage,
        this.config.bulletSpeed * spdBonus, this.config.bulletRange,
        this.config.bulletRadius, this.config.color, this, false, 'default'
      );
    }
  }

  castSuper(angle) {
    if (!this.isSuperReady || this.isDead || this.jumpFly) return;
    if (this.stunTimer > 0 || this.silenceTimer > 0) return;

    this.isSuperReady = false;
    this.superPoints = 0;
    this.revealTimer = 1.0;
    this.combatTimer = 2.6;

    if (window.sound) window.sound.playSuperCast();
    this.engine.spawnFloatingLabel(this.mesh.position, '⚡ УЛЬТА!', '#facc15', 'status');

    const id = this.config.id;
    const pos = this.mesh.position.clone();
    pos.y += 1.0;
    const mult = this.powerMult * (1 + this.powerCubes * 0.08);

    const ss = this.config.superStats || {};
    if (id === 'kolyan') {
      this.engine.addScreenShakeNear(this.mesh.position, 0.24, 36);
      this.engine.triggerFlashLight(this.mesh.position, 0x38bdf8, 2.8, 16, 0.25);
      const bullets = ss.bullets;
      const spread = ss.spread;
      const dmg = Math.round(ss.damage * mult);
      const spd = this.hasStarPower ? ss.speedWithSP : ss.speed;
      for (let i = 0; i < bullets; i++) {
        const a = angle - spread / 2 + (spread / (bullets - 1)) * i;
        this.engine.spawnProjectile(
          pos, a, dmg, spd, ss.range, ss.radius, 0x38bdf8, this
        );
      }
    } else if (id === 'mishanya') {
      if (window.sound) window.sound.playDash();
      this.engine.addScreenShakeNear(this.mesh.position, 0.30, 36);
      this.dashActive = true;
      this.dashTimer = ss.dashDuration;
      this.dashSpeed = ss.dashSpeed;
      this.dashDirX = Math.sin(angle);
      this.dashDirZ = Math.cos(angle);
      this.dashDamage = Math.round(ss.dashDamage * mult);
      this.dashHitSet = new Set();
      this.engine.triggerFlashLight(this.mesh.position, 0xf97316, 2.8, 15, 0.3);
      this.engine.spawnShockwaveRing(this.mesh.position, 4.5, 0xf97316, 0.3);
    } else if (id === 'senya') {
      this.stealthTimer = ss.stealthDuration;
      this.engine.triggerFlashLight(this.mesh.position, 0xa855f7, 2.6, 14, 0.3);
      this.engine.createSparks(this.mesh.position, 0xa855f7, 14);
      this.engine.spawnShockwaveRing(this.mesh.position, 4.0, 0xa855f7, 0.35);
      this.engine.spawnFloatingLabel(this.mesh.position, '💨 СКРЫТНОСТЬ +35%', '#a855f7', 'status');
    } else if (id === 'don') {
      this.engine.addScreenShakeNear(this.mesh.position, 0.38, 42);
      this.engine.triggerFlashLight(this.mesh.position, 0xfacc15, 3.0, 18, 0.28);
      const dmg = Math.round(ss.damage * mult);
      for (let i = 0; i < ss.rockets; i++) {
        const offsetAngle = angle - 0.45 + (0.9 / (ss.rockets - 1)) * i;
        this.engine.spawnProjectile(
          pos, offsetAngle, dmg, ss.speed, ss.range, ss.radius, 0xfde047, this, true, 'rocket'
        );
      }
    } else if (id === 'vasya') {
      this.engine.addScreenShakeNear(this.mesh.position, 0.34, 40);
      this.engine.triggerFlashLight(this.mesh.position, 0x06b6d4, 2.8, 16, 0.3);
      this.steamAuraTimer = this.hasStarPower ? ss.auraDurationWithSP : ss.auraDuration;
      const dmg = Math.round(ss.damage * mult);
      for (let i = 0; i < ss.jets; i++) {
        const a = (i / ss.jets) * Math.PI * 2;
        const p = this.engine.spawnProjectile(
          pos, a, dmg, ss.speed, ss.range, ss.radius, 0x06b6d4, this, false, 'steam'
        );
        if (p) p.isSteam = true;
      }
      this.engine.spawnShockwaveRing(this.mesh.position, 7.0, 0x06b6d4, 0.4);
      this.engine.spawnFloatingLabel(this.mesh.position, '🌪️ ЧАЙНАЯ БУРЯ!', '#06b6d4', 'status');
    } else if (id === 'zurab') {
      if (window.sound) window.sound.playDash();
      this.vx = Math.sin(angle) * ss.dashSpeed;
      this.vz = Math.cos(angle) * ss.dashSpeed;
      this.knockbackTimer = 0.18;

      const fissureDmg = Math.round(ss.damage * mult);
      const ownerRef = this;
      const slamAnchor = { fired: false };
      const dummyMesh = new THREE.Object3D();
      dummyMesh.userData.isDynamic = true;
      this.engine.scene.add(dummyMesh);
      this.engine.activeEffects.push({
        mesh: dummyMesh,
        age: 0,
        duration: 0.22,
        onUpdate: (progress) => {
          if (progress >= 0.85 && !slamAnchor.fired && !ownerRef.isDead) {
            slamAnchor.fired = true;
            ownerRef.engine.addScreenShake(0.6);
            ownerRef.engine.triggerFlashLight(ownerRef.mesh.position, 0xf97316, 4.0, 20, 0.35);
            ownerRef.engine.spawnGroundDecal(ownerRef.mesh.position, 4.2, 0x090b10, 8.0);
            ownerRef.engine.spawnSeismicCrack(ownerRef.mesh.position, 8.2, 0xf97316, 1.8);
            ownerRef.engine.spawnShockwaveRing(ownerRef.mesh.position, 7.5, 0xd97706, 0.35);
            const fissureLen = ss.fissureLength;
            const fissureWidth = ss.fissureWidth;
            const allTargets = [ownerRef.engine.player, ...ownerRef.engine.bots, ...ownerRef.engine.boxes].filter(e =>
              e && e !== ownerRef && !e.isDead && !e.isBroken && !e.jumpFly &&
              (!ownerRef.engine.gameMode || ownerRef.engine.gameMode !== 'gemgrab' || e.team === undefined || e.team !== ownerRef.team)
            );
            for (const t of allTargets) {
              const dx = t.mesh.position.x - ownerRef.mesh.position.x;
              const dz = t.mesh.position.z - ownerRef.mesh.position.z;
              const forward = dx * Math.sin(angle) + dz * Math.cos(angle);
              const lateral = Math.abs(dx * Math.cos(angle) - dz * Math.sin(angle));
              if (forward > 0 && forward < fissureLen && lateral < fissureWidth) {
                t.takeDamage(fissureDmg, ownerRef, 'сейсмический раскол');
                if (t.applyStun) t.applyStun(ss.stunDuration);
                ownerRef.engine.createSparks(t.mesh.position, 0xd97706, 10);
              }
            }
            ownerRef.engine.createSlashEffect(ownerRef.mesh.position, angle, 0xd97706);
          }
        }
      });
    } else if (id === 'lyuska') {
      this.engine.addScreenShakeNear(this.mesh.position, 0.28, 36);
      this.engine.triggerFlashLight(this.mesh.position, 0xec4899, 2.8, 16, 0.28);
      const dmg = Math.round(ss.damage * mult);
      for (let i = 0; i < ss.blades; i++) {
        const a = angle - 0.4 + (0.8 / (ss.blades - 1)) * i;
        const p = this.engine.spawnProjectile(
          pos, a, dmg, ss.speed, ss.range, ss.radius, 0xec4899, this, false, 'razor'
        );
        if (p) p.bouncesLeft = ss.bounces;
      }
      this.engine.spawnFloatingLabel(this.mesh.position, '✨ КАЛЕЙДОСКОП!', '#ec4899', 'status');
    } else if (id === 'fedya') {
      this.engine.addScreenShakeNear(this.mesh.position, 0.18, 30);
      this.engine.triggerFlashLight(this.mesh.position, 0x10b981, 2.6, 16, 0.35);
      this.engine.zones.push(new HealingZone3D(this.engine, this.mesh.position.x, this.mesh.position.z, this));
      this.engine.spawnFloatingLabel(this.mesh.position, '🧪 ПАНАЦЕЯ!', '#10b981', 'status');
    } else if (id === 'zhora') {
      this.engine.addScreenShakeNear(this.mesh.position, 0.25, 34);
      this.engine.triggerFlashLight(this.mesh.position, 0x84cc16, 2.5, 14, 0.28);
      const trapDmg = Math.round(ss.trapDamage * mult);
      const count = this.hasStarPower ? ss.trapsWithSP : ss.traps;
      const half = (count - 1) / 2;
      for (let i = 0; i < count; i++) {
        const a = angle + (i - half) * 0.34;
        const dist = 7.5;
        const tx = Math.max(-88, Math.min(88, this.mesh.position.x + Math.sin(a) * dist));
        const tz = Math.max(-88, Math.min(88, this.mesh.position.z + Math.cos(a) * dist));
        const tr = new GroundTrap3D(this.engine, tx, tz, this);
        tr.damage = trapDmg;
        this.engine.traps.push(tr);
      }
      if (this.hasStarPower) {
        this.speedBoostTimer = Math.max(this.speedBoostTimer, ss.speedBoostDurationWithSP);
      }
      this.engine.spawnFloatingLabel(this.mesh.position, '🪤 ШИПЫ РАЗЛОЖЕНЫ!', '#84cc16', 'status');
    } else if (id === 'arkasha') {
      const empRadius = ss.empRadius;
      const dmg = Math.round(ss.empDamage * mult);
      const allTargets = [this.engine.player, ...this.engine.bots].filter(e =>
        e && e !== this && !e.isDead && !e.jumpFly &&
        (this.engine.gameMode !== 'gemgrab' || e.team !== this.team)
      );

      for (const t of allTargets) {
        if (Math.hypot(this.mesh.position.x - t.mesh.position.x, this.mesh.position.z - t.mesh.position.z) <= empRadius) {
          t.takeDamage(dmg, this, 'глушилка ЭМИ');
          t.applySilence(ss.silenceDuration);
          this.engine.createChainLightning(this.mesh.position, t.mesh.position);
          this.engine.createSparks(t.mesh.position, 0x6366f1, 10);
        }
      }

      this.engine.triggerFlashLight(this.mesh.position, 0x6366f1, 4.2, 22, 0.38);
      this.engine.spawnShockwaveRing(this.mesh.position, empRadius, 0x6366f1, 0.45);
      this.engine.addScreenShakeNear(this.mesh.position, 0.48, 44);
      this.engine.spawnFloatingLabel(this.mesh.position, '📡 ЭФИР ЗАГЛУШЕН!', '#6366f1', 'status');
    }
  }

  takeDamage(amount, attacker = null, reason = 'удар', isCrit = false) {
    if (this.isDead || this.shieldTimer > 0) return;

    let finalAmt = amount;
    if (this.config.id === 'mishanya' && this.hasStarPower && this.hp < this.maxHp * this.config.starPower.hpThreshold) {
      finalAmt = Math.round(finalAmt * this.config.starPower.damageTakenMult);
    }

    this.hp -= finalAmt;
    this.revealTimer = Math.max(this.revealTimer, 0.8);
    this.combatTimer = 2.6;

    if (attacker === this.engine.player && this !== this.engine.player) {
      this.engine.matchStats.damageDealt += Math.round(finalAmt);
    }

    const isPoison = (reason === 'яд зелёнки' || reason === 'дым' || reason === 'панацея');

    if (this === this.engine.player && window.ui && typeof window.ui.flashDamageOverlay === 'function') {
      window.ui.flashDamageOverlay(isPoison);
    }

    // Короткая белая вспышка материала при попадании (мягче на тиках яда), по кэшу без traverse
    this.damageFlashTimer = isPoison ? 0.07 : 0.095;
    const flashColor = isPoison ? 0xc084fc : 0xffffff;
    const flashIntensity = isPoison ? 0.55 : 0.95;
    const flashMats = this._flashMaterials;
    if (flashMats) {
      for (let i = 0; i < flashMats.length; i++) {
        const m = flashMats[i];
        setSRGBHex(m.emissive, flashColor);
        m.emissiveIntensity = flashIntensity;
      }
    }

    const roundedDmg = Math.round(finalAmt);
    if (isPoison) {
      this.engine.spawnFloatingLabel(this.mesh.position, `-${roundedDmg}`, '#c084fc', 'poison');
    } else if (isCrit) {
      this.engine.spawnFloatingLabel(this.mesh.position, `-${roundedDmg}!`, '#facc15', 'crit');
    } else {
      this.engine.spawnFloatingLabel(this.mesh.position, `-${roundedDmg}`, '#ff5252', 'damage');
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.isDead = true;
      this.dashActive = false;
      this.jumpFly = null;
      this.respawnTimer = (this.engine.gameMode === 'gemgrab') ? 4.0 : 3.0;

      if (this.engine.gameMode === 'gemgrab' && this.carriedGems > 0) {
        for (let g = 0; g < this.carriedGems; g++) {
          const ox = (Math.random() - 0.5) * 4.5;
          const oz = (Math.random() - 0.5) * 4.5;
          this.engine.gems.push(new CrystalGem3D(this.engine, this.mesh.position.x + ox, this.mesh.position.z + oz));
        }
        this.carriedGems = 0;
      }

      if (this.engine.gameMode !== 'gemgrab') {
        const dropCount = Math.max(1, Math.min(5, this.powerCubes));
        for (let i = 0; i < dropCount; i++) {
          const ox = (Math.random() - 0.5) * 3.5;
          const oz = (Math.random() - 0.5) * 3.5;
          this.engine.pickups.push(new PowerStar3D(this.engine, this.mesh.position.x + ox, this.mesh.position.z + oz));
        }
      }

      this.engine.spawnShockwaveRing(this.mesh.position, 4.5, 0xef4444, 0.35);
      this.engine.createSparks(this.mesh.position, 0xfacc15, 14);

      if (attacker) {
        attacker.kills++;
        attacker.onKillEnemy();
        if (attacker === this.engine.player) {
          this.engine.matchStats.kills++;
          this.engine.addScreenShake(0.45);
          if (window.sound) window.sound.playKill();
        }
        if (window.ui) window.ui.addKillFeed(attacker.name, this.name);
      } else {
        if (window.ui) window.ui.addKillFeed('Дым с района', this.name);
      }

      this.destroy();
    }
  }

  update(dt, camera) {
    if (this.isDead) return;

    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.revealTimer > 0) this.revealTimer -= dt;
    if (this.shieldTimer > 0) this.shieldTimer -= dt;
    if (this.jumpPadCooldown > 0) this.jumpPadCooldown -= dt;
    if (this.combatTimer > 0) this.combatTimer -= dt;
    if (this.speedBoostTimer > 0) this.speedBoostTimer -= dt;

    if (this.knockbackTimer > 0) {
      this.knockbackTimer -= dt;
      if (this.knockbackTimer <= 0) {
        this.vx = 0;
        this.vz = 0;
      }
    }

    if (this.recoilTimer > 0) {
      this.recoilTimer -= dt;
      if (this.recoilTimer <= 0 && this.mesh.userData.weapon) {
        this.mesh.userData.weapon.position.z = 0.6;
      }
    }

    if (this.damageFlashTimer > 0) {
      this.damageFlashTimer -= dt;
      if (this.damageFlashTimer <= 0 && this._flashMaterials) {
        for (let i = 0; i < this._flashMaterials.length; i++) {
          const m = this._flashMaterials[i];
          const ud = m.userData || {};
          setSRGBHex(m.emissive, ud.baseEmissive !== undefined ? ud.baseEmissive : 0x000000);
          m.emissiveIntensity = ud.baseEmissiveIntensity !== undefined ? ud.baseEmissiveIntensity : 0;
        }
      }
    }

    if (this.shieldMesh) {
      this.shieldMesh.visible = this.shieldTimer > 0;
      if (this.shieldMesh.visible) this.shieldMesh.rotation.y += dt * 2.5;
    }

    // Обновление 3D-кольца и сияния под ногами (ульта / гем-керриер / команда)
    if (this.feetRing && this.feetRing.material) {
      if (this.isSuperReady) {
        setSRGBHex(this.feetRing.material.color, 0xfacc15);
        const pulse = 1.0 + Math.sin(performance.now() * 0.012) * 0.14;
        this.feetRing.scale.set(pulse, pulse, 1);
        if (this.feetAura && this.feetAura.material) {
          setSRGBHex(this.feetAura.material.color, 0xfacc15);
          this.feetAura.scale.set(4.8 * pulse, 4.8 * pulse, 1);
          this.feetAura.material.opacity = 0.52;
        }
        if (Math.random() < dt * 7 && this.engine.settings.quality !== 'low') {
          this.engine.spawnParticle(
            this.mesh.position.x + (Math.random() - 0.5) * 1.4,
            0.35,
            this.mesh.position.z + (Math.random() - 0.5) * 1.4,
            0xfacc15, 0.16, 0.35
          );
        }
      } else if (this.engine.gameMode === 'gemgrab' && this.carriedGems >= 4) {
        setSRGBHex(this.feetRing.material.color, 0xd946ef);
        const pulse = 1.0 + Math.sin(performance.now() * 0.01) * 0.1;
        this.feetRing.scale.set(pulse, pulse, 1);
        if (this.feetAura && this.feetAura.material) {
          setSRGBHex(this.feetAura.material.color, 0xd946ef);
          this.feetAura.scale.set(4.5 * pulse, 4.5 * pulse, 1);
          this.feetAura.material.opacity = 0.45;
        }
      } else {
        setSRGBHex(this.feetRing.material.color, this.baseRingColor);
        this.feetRing.scale.set(1, 1, 1);
        if (this.feetAura && this.feetAura.material) {
          setSRGBHex(this.feetAura.material.color, this.baseRingColor);
          this.feetAura.scale.set(4.1, 4.1, 1);
          this.feetAura.material.opacity = !this.isBot ? 0.34 : 0.22;
        }
      }
    }

    // 3D-индикатор статуса над головой
    if (this.statusRing) {
      if (this.stunTimer > 0 || this.silenceTimer > 0 || this.rootTimer > 0) {
        this.statusRing.visible = true;
        setSRGBHex(this.statusRing.material.color, this.stunTimer > 0 ? 0xfacc15 : (this.silenceTimer > 0 ? 0x6366f1 : 0x84cc16));
        this.statusRing.rotation.z += dt * 6;
      } else {
        this.statusRing.visible = false;
      }
    }

    if (this.stunTimer > 0) this.stunTimer -= dt;
    if (this.silenceTimer > 0) this.silenceTimer -= dt;
    if (this.rootTimer > 0) this.rootTimer -= dt;
    if (this.slowTimer > 0) this.slowTimer -= dt;
    if (this.steamAuraTimer > 0) this.steamAuraTimer -= dt;

    if (this.poisonTicks > 0) {
      this.poisonInterval += dt;
      if (this.poisonInterval >= 0.8) {
        this.poisonInterval = 0;
        this.poisonTicks--;
        const attackerRef = (this.poisonOwner && !this.poisonOwner.isDead) ? this.poisonOwner : this.poisonOwner;
        this.takeDamage(this.poisonDmg, attackerRef, 'яд зелёнки');
        if (attackerRef && attackerRef.chargeSuper && !attackerRef.isDead) {
          attackerRef.chargeSuper(0.35);
        }
        this.engine.createPoisonParticles(this.mesh.position);
      }
    }

    if (this.ammo < this.maxAmmo) {
      this.reloadTimer += dt;
      if (this.reloadTimer >= this.reloadSpeed) {
        this.ammo = Math.min(this.maxAmmo, this.ammo + 1);
        this.reloadTimer = 0;
      }
    }

    // Тактическая регенерация вне боя (как в Brawl Stars: стартует через 2.6с без выстрелов/урона)
    if (this.hp < this.maxHp && this.combatTimer <= 0 && this.poisonTicks <= 0) {
      const healStep = this.maxHp * 0.11 * dt;
      this.hp = Math.min(this.maxHp, this.hp + healStep);
      this.regenVisualTimer += dt;
      if (this.regenVisualTimer >= 0.65) {
        this.regenVisualTimer = 0;
        this.engine.spawnFloatingLabel(this.mesh.position, `+${Math.round(this.maxHp * 0.07)}`, '#4ade80', 'heal');
      }
    }

    // Анимация бега + кроссовок + привязка тени к земле при прыжке
    const { footL, footR, shadow } = this.mesh.userData || {};
    const isMoving = !this.jumpFly && (Math.abs(this.vx) > 0.1 || Math.abs(this.vz) > 0.1 || this.dashActive);
    if (isMoving) {
      this.walkAnimTimer += dt * 15;
      this.mesh.position.y = Math.abs(Math.sin(this.walkAnimTimer)) * 0.24;
      this.mesh.rotation.z = Math.sin(this.walkAnimTimer) * 0.07;
      if (footL && footR) {
        footL.position.z = 0.12 + Math.sin(this.walkAnimTimer) * 0.36;
        footL.position.y = Math.max(0, Math.sin(this.walkAnimTimer) * 0.16);
        footR.position.z = 0.12 - Math.sin(this.walkAnimTimer) * 0.36;
        footR.position.y = Math.max(0, -Math.sin(this.walkAnimTimer) * 0.16);
      }
    } else if (!this.jumpFly) {
      this.mesh.position.y = 0;
      this.mesh.rotation.z = 0;
      if (footL && footR) {
        footL.position.set(-0.56, 0, 0.12);
        footR.position.set(0.56, 0, 0.12);
      }
    } else {
      this.mesh.rotation.z = 0;
    }

    if (shadow) {
      const h = Math.max(0, this.mesh.position.y);
      shadow.position.y = 0.04 - h;
      const airScale = Math.max(0.42, 1 - h * 0.055);
      shadow.scale.set(airScale, airScale, 1);
      if (shadow.material) shadow.material.opacity = 0.34 * airScale;
    }

    if (this.stealthTimer > 0) this.stealthTimer -= dt;

    const pRef = this.engine.player;
    const isEnemyOfPlayer = this.isBot && !(this.engine.gameMode === 'gemgrab' && this.team === 1);
    const nearPlayer = pRef && !pRef.isDead && this.mesh.position.distanceTo(pRef.mesh.position) <= 9.0;

    if (isEnemyOfPlayer && !this.jumpFly && (this.stealthTimer > 0 || (this.isInBush && this.poisonTicks <= 0 && this.revealTimer <= 0 && !nearPlayer))) {
      this.isHiddenFromPlayer = true;
      this.mesh.visible = false;
    } else {
      this.isHiddenFromPlayer = false;
      this.mesh.visible = true;
      if (this.stealthTimer > 0 || (this.isInBush && this.poisonTicks <= 0)) {
        this.setOpacity(0.55);
      } else {
        this.setOpacity(1.0);
      }
    }

    this.updateBillboard();
  }

  setOpacity(val) {
    if (this._lastOpacity === val) return;
    this._lastOpacity = val;
    if (this.feetAura) this.feetAura.visible = val >= 0.99;
    this.mesh.traverse(child => {
      if (child.isMesh && child.material && !child.isSprite && !child.material.userData?.noFlash && child !== this.feetRing && child !== this.shieldMesh && child !== this.statusRing) {
        const ud = child.material.userData || {};
        const baseOp = ud.baseOpacity !== undefined ? ud.baseOpacity : 1.0;
        const baseTransp = !!ud.baseTransparent;
        const targetOp = ud.isOutline
          ? (val < 0.99 ? val * 0.3 : 1.0)
          : (val < 0.99 ? Math.min(baseOp, val) : baseOp);
        child.material.transparent = baseTransp || targetOp < 1.0;
        child.material.opacity = targetOp;
      }
    });
  }

  addPowerCube() {
    this.powerCubes++;
    const bonusHp = 400;
    this.maxHp += bonusHp;
    this.hp += bonusHp;
    this.damage = Math.floor(this.damage * 1.08);
    this.updateBillboard(true);
    this.engine.spawnFloatingLabel(this.mesh.position, '+1 Звезда! ⭐', '#facc15', 'status');
  }

  destroy() {
    if (this.mesh && this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
    }
  }
}

// =========================================================
// ПРЫЖКОВЫЙ ТРАМПЛИН (JUMP PAD 3D)
// =========================================================
class JumpPad3D {
  constructor(engine, x, z, tx, tz) {
    this.engine = engine;
    this.x = x;
    this.z = z;
    this.tx = tx;
    this.tz = tz;
    this.radius = 2.3;

    const grp = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.4, 0.25, 18),
      applySRGB(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.82, roughness: 0.26 }))
    );
    base.position.y = 0.12;
    grp.add(base);

    const padMat = applySRGB(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.14, 18), padMat);
    pad.position.y = 0.26;
    grp.add(pad);

    const padHalo = new THREE.Sprite(applySRGB(new THREE.SpriteMaterial({
      map: TextureFactory.createGlowTexture(),
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })));
    padHalo.scale.set(4.2, 4.2, 1);
    padHalo.position.y = 0.55;
    grp.add(padHalo);

    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.65, 1.3, 3),
      applySRGB(new THREE.MeshBasicMaterial({ color: 0xfacc15 }))
    );
    arrow.rotation.x = Math.PI / 2;
    arrow.rotation.z = 0;
    arrow.position.y = 0.44;
    grp.add(arrow);
    grp.rotation.y = Math.atan2(tx - x, tz - z);

    grp.position.set(x, 0, z);
    grp.userData.isDynamic = true;
    this.mesh = grp;
    this.pad = pad;
    engine.scene.add(grp);
  }

  update(dt) {
    if (this.pad) {
      this.pad.position.y = 0.26 + Math.sin(performance.now() * 0.008) * 0.08;
    }
  }
}

// =========================================================
// ПЛАТФОРМА УСКОРЕНИЯ / АПТЕЧКИ (BOOST / HEAL PAD)
// =========================================================
class BoostPad3D {
  constructor(engine, x, z, kind = 'speed') {
    this.engine = engine;
    this.x = x;
    this.z = z;
    this.kind = kind;
    this.radius = 2.0;
    this.cooldown = 0;

    const color = kind === 'heal' ? 0x22c55e : 0xfacc15;
    const grp = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.3, 1.8, 20),
      applySRGB(new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }))
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    grp.add(ring);

    const orbHolder = new THREE.Group();
    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.7, 0),
      applySRGB(new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.55,
        metalness: 0.45,
        roughness: 0.2
      }))
    );
    orbHolder.add(orb);
    const orbGlow = new THREE.Sprite(applySRGB(new THREE.SpriteMaterial({
      map: TextureFactory.createGlowTexture(),
      color,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })));
    orbGlow.scale.set(2.8, 2.8, 1);
    orbHolder.add(orbGlow);
    orbHolder.position.y = 1.0;
    grp.add(orbHolder);

    grp.position.set(x, 0, z);
    grp.userData.isDynamic = true;
    this.mesh = grp;
    this.orb = orbHolder;
    engine.scene.add(grp);
  }

  trigger(ent) {
    this.cooldown = 8.0;
    if (this.orb) this.orb.visible = false;
    if (this.kind === 'heal') {
      const heal = Math.round(ent.maxHp * 0.35);
      ent.hp = Math.min(ent.maxHp, ent.hp + heal);
      this.engine.spawnFloatingLabel(ent.mesh.position, `+${heal} 💚`, '#4ade80', 'heal');
      if (ent === this.engine.player && window.sound) window.sound.playHeal();
    } else {
      ent.speedBoostTimer = Math.max(ent.speedBoostTimer, 3.5);
      this.engine.spawnFloatingLabel(ent.mesh.position, '⚡ УСКОРЕНИЕ!', '#facc15', 'status');
      if (ent === this.engine.player && window.sound) window.sound.playDash();
    }
    this.engine.spawnShockwaveRing(new THREE.Vector3(this.x, 0.2, this.z), 3.4, this.kind === 'heal' ? 0x22c55e : 0xfacc15, 0.3);
  }

  update(dt) {
    if (this.cooldown > 0) {
      this.cooldown -= dt;
      if (this.cooldown <= 0 && this.orb) {
        this.orb.visible = true;
      }
    }
    if (this.orb && this.orb.visible) {
      this.orb.rotation.y += dt * 3;
      this.orb.position.y = 1.0 + Math.sin(performance.now() * 0.005) * 0.22;
    }
  }
}

// =========================================================
// 3D СНАРЯД (УНИКАЛЬНЫЕ МОДЕЛИ, СВЕЧЕНИЕ, ШЛЕЙФЫ И ПУЛИНГ)
// =========================================================
class Projectile3D {
  static _baseRadiusFor(poolKey) {
    switch (poolKey) {
      case 'rocket': return 0.6;
      case 'coin': return 0.32;
      case 'razor': return 0.38;
      case 'tire': return 0.7;
      case 'syringe': return 0.4;
      case 'electric': return 0.45;
      case 'steam': return 0.55;
      default: return 0.42;
    }
  }

  constructor(engine, pos, angle, damage, speed, range, radius, colorHex, owner, isRocket = false, visualKind = 'default') {
    this.engine = engine;
    const resolvedKind = isRocket ? 'rocket' : visualKind;
    this._poolKey = (resolvedKind === 'pellet') ? 'default' : resolvedKind;
    this._baseRadius = Projectile3D._baseRadiusFor(this._poolKey);
    this._radiusScale = 1;
    this._inPool = false;

    this.startPos = new THREE.Vector3();
    this.steamMat = null;
    this.tireShadow = null;
    this.landMarker = null;
    this.landPulse = null;
    this.landRingMat = null;
    this.landPulseMat = null;
    this.isEnemyTire = false;
    this._bodyMat = null;
    this._coreMat = null;
    this._streakMat = null;
    this._glowMat = null;

    const addGlowSprite = (parentGrp, colHex, size) => {
      const mat = applySRGB(new THREE.SpriteMaterial({
        map: TextureFactory.createGlowTexture(),
        color: colHex,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      }));
      const sp = new THREE.Sprite(mat);
      sp.scale.set(size, size, 1);
      parentGrp.add(sp);
      return mat;
    };

    const br = this._baseRadius;
    let meshObj;
    if (this._poolKey === 'rocket') {
      const grp = new THREE.Group();
      this._bodyMat = applySRGB(new THREE.MeshBasicMaterial({ color: colorHex }));
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(br * 0.65, br * 0.9, br * 2.2, 10),
        this._bodyMat
      );
      body.rotation.x = Math.PI * 0.5;
      grp.add(body);
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(br * 0.72, br * 1.1, 10),
        applySRGB(new THREE.MeshBasicMaterial({ color: 0xfacc15 }))
      );
      tip.rotation.x = Math.PI * 0.5;
      tip.position.z = br * 1.4;
      grp.add(tip);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(br * 0.52, br * 1.8, 8),
        applySRGB(new THREE.MeshBasicMaterial({
          color: 0xf97316, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false
        }))
      );
      flame.rotation.x = -Math.PI * 0.5;
      flame.position.z = -br * 1.8;
      grp.add(flame);
      this._glowMat = addGlowSprite(grp, 0xf97316, br * 5.0);
      meshObj = grp;
    } else if (this._poolKey === 'coin') {
      const grp = new THREE.Group();
      const coin = new THREE.Mesh(
        new THREE.CylinderGeometry(br * 1.2, br * 1.2, 0.14, 14),
        applySRGB(new THREE.MeshBasicMaterial({ color: 0xfde047 }))
      );
      coin.rotation.x = Math.PI * 0.35;
      grp.add(coin);
      this._glowMat = addGlowSprite(grp, 0xfacc15, br * 3.8);
      meshObj = grp;
    } else if (this._poolKey === 'razor') {
      const grp = new THREE.Group();
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(br * 2.8, 0.12, br * 0.9),
        applySRGB(new THREE.MeshBasicMaterial({ color: 0xec4899 }))
      );
      const blade2 = new THREE.Mesh(
        new THREE.BoxGeometry(br * 0.9, 0.12, br * 2.8),
        applySRGB(new THREE.MeshBasicMaterial({ color: 0xfbcfe8 }))
      );
      grp.add(blade, blade2);
      this._glowMat = addGlowSprite(grp, 0xec4899, br * 4.5);
      meshObj = grp;
    } else if (this._poolKey === 'tire') {
      const grp = new THREE.Group();
      const tire = new THREE.Mesh(
        new THREE.TorusGeometry(br * 0.85, br * 0.38, 10, 18),
        applySRGB(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 }))
      );
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(br * 0.48, br * 0.48, 0.35, 12),
        applySRGB(new THREE.MeshBasicMaterial({ color: 0x84cc16 }))
      );
      hub.rotation.x = Math.PI * 0.5;
      grp.add(tire, hub);
      this._glowMat = addGlowSprite(grp, 0x84cc16, br * 4.0);
      meshObj = grp;

      const lobGeos = engine.getSharedLobGeos();
      const tShad = new THREE.Mesh(
        lobGeos.shadow,
        applySRGB(new THREE.MeshBasicMaterial({ color: 0x050912, transparent: true, opacity: 0.4, depthWrite: false }))
      );
      tShad.userData.sharedGeo = true;
      tShad.userData.isDynamic = true;
      tShad.visible = false;
      this.tireShadow = tShad;
      engine.scene.add(this.tireShadow);

      const markerGrp = new THREE.Group();
      const targetRingMat = applySRGB(new THREE.MeshBasicMaterial({
        color: 0x84cc16, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false
      }));
      const targetRing = new THREE.Mesh(lobGeos.ring, targetRingMat);
      targetRing.userData.sharedGeo = true;
      const innerPulseMat = applySRGB(new THREE.MeshBasicMaterial({
        color: 0x84cc16, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false
      }));
      const innerPulse = new THREE.Mesh(lobGeos.fill, innerPulseMat);
      innerPulse.userData.sharedGeo = true;
      innerPulse.scale.set(0.1, 1, 0.1);
      markerGrp.add(targetRing, innerPulse);
      markerGrp.userData.isDynamic = true;
      markerGrp.visible = false;
      this.landMarker = markerGrp;
      this.landPulse = innerPulse;
      this.landRingMat = targetRingMat;
      this.landPulseMat = innerPulseMat;
      engine.scene.add(this.landMarker);
    } else if (this._poolKey === 'syringe') {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(br * 0.55, br * 0.55, br * 3.0, 10),
        applySRGB(new THREE.MeshBasicMaterial({ color: 0x10b981 }))
      );
      body.rotation.x = Math.PI * 0.5;
      grp.add(body);
      this._glowMat = addGlowSprite(grp, 0x34d399, br * 4.2);
      meshObj = grp;
    } else if (this._poolKey === 'electric') {
      const grp = new THREE.Group();
      const bolt = new THREE.Mesh(
        new THREE.OctahedronGeometry(br * 1.15, 0),
        applySRGB(new THREE.MeshBasicMaterial({ color: 0x818cf8 }))
      );
      grp.add(bolt);
      this._glowMat = addGlowSprite(grp, 0x818cf8, br * 4.8);
      meshObj = grp;
    } else if (this._poolKey === 'steam') {
      this.steamMat = applySRGB(new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.72 }));
      meshObj = new THREE.Mesh(
        new THREE.SphereGeometry(br * 1.1, 8, 8),
        this.steamMat
      );
    } else {
      const grp = new THREE.Group();
      this._coreMat = applySRGB(new THREE.MeshBasicMaterial({ color: colorHex }));
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(br, 10, 10),
        this._coreMat
      );
      grp.add(core);
      this._streakMat = applySRGB(new THREE.MeshBasicMaterial({
        color: colorHex, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const streak = new THREE.Mesh(
        new THREE.CylinderGeometry(br * 0.25, br * 0.65, br * 2.8, 6),
        this._streakMat
      );
      streak.rotation.x = Math.PI * 0.5;
      streak.position.z = -br * 1.4;
      grp.add(streak);
      this._glowMat = addGlowSprite(grp, colorHex, br * 4.2);
      meshObj = grp;
    }

    this.mesh = meshObj;
    this.mesh.userData.isDynamic = true;
    this.mesh.visible = false;
    engine.scene.add(this.mesh);

    this.reset(pos, angle, damage, speed, range, radius, colorHex, owner, isRocket, resolvedKind);
  }

  reset(pos, angle, damage, speed, range, radius, colorHex, owner, isRocket = false, visualKind = 'default') {
    this._inPool = false;
    this.damage = damage;
    this.speed = speed;
    this.range = range;
    this.radius = radius;
    this.color = colorHex;
    this.owner = owner;
    this.isRocket = isRocket;
    this.visualKind = isRocket ? 'rocket' : visualKind;
    this.isLob = false;
    this.isSteam = false;
    this.isChain = false;
    this.isPoison = false;
    this.isCrit = false;
    this.hasBounced = false;
    this.bouncesLeft = 0;
    this.distanceTraveled = 0;
    this.trailTimer = 0;
    this.startPos.copy(pos);

    this.dirX = Math.sin(angle);
    this.dirZ = Math.cos(angle);

    this._radiusScale = radius / this._baseRadius;
    this.mesh.position.copy(pos);
    this.mesh.rotation.set(0, 0, 0);
    if (this._poolKey === 'rocket' || this._poolKey === 'syringe' || this._poolKey === 'default') {
      this.mesh.rotation.y = angle;
    }
    this.mesh.scale.setScalar(this._radiusScale);

    if (this._coreMat) setSRGBHex(this._coreMat.color, colorHex);
    if (this._streakMat) {
      setSRGBHex(this._streakMat.color, colorHex);
      this._streakMat.opacity = 0.45;
    }
    if (this._bodyMat) setSRGBHex(this._bodyMat.color, colorHex);
    if (this._glowMat) {
      this._glowMat.opacity = 0.72;
      if (this._poolKey === 'default') setSRGBHex(this._glowMat.color, colorHex);
    }
    if (this.steamMat) {
      this.steamMat.opacity = 0.72;
    }

    if (this._poolKey === 'tire' && this.tireShadow && this.landMarker) {
      const lobGeos = this.engine.getSharedLobGeos();
      this.tireShadow.position.set(pos.x, 0.04, pos.z);
      this.tireShadow.scale.set(1, 1, 1);
      this.tireShadow.visible = true;

      const landX = Math.max(-88, Math.min(88, pos.x + this.dirX * range));
      const landZ = Math.max(-88, Math.min(88, pos.z + this.dirZ * range));
      const isEnemyTire = !!(owner && owner !== this.engine.player && !(this.engine.gameMode === 'gemgrab' && this.engine.player && owner.team === this.engine.player.team));
      const zhoraSS = BRAWLERS.zhora.superStats;
      const actualBlastR = (owner && owner.config.id === 'zhora' && owner.hasStarPower) ? zhoraSS.blastRadiusWithSP : zhoraSS.blastRadius;
      const markerScale = actualBlastR / lobGeos.baseR;
      const markerColor = isEnemyTire ? 0xef4444 : 0x84cc16;

      this.isEnemyTire = isEnemyTire;
      setSRGBHex(this.landRingMat.color, markerColor);
      this.landRingMat.opacity = isEnemyTire ? 0.25 : 0.82;
      setSRGBHex(this.landPulseMat.color, markerColor);
      this.landPulseMat.opacity = isEnemyTire ? 0.1 : 0.24;
      this.landPulse.scale.set(0.1, 1, 0.1);
      this.landMarker.scale.set(markerScale, 1, markerScale);
      this.landMarker.position.set(landX, 0.12, landZ);
      this.landMarker.visible = !isEnemyTire;
    }

    this.mesh.visible = true;
  }

  resetForPool() {
    this._inPool = true;
    this.speed = 0;
    this.dirX = 0;
    this.dirZ = 0;
    this.damage = 0;
    this.range = 0;
    this.distanceTraveled = 0;
    this.trailTimer = 0;
    this.owner = null;
    this.isLob = false;
    this.isSteam = false;
    this.isChain = false;
    this.isPoison = false;
    this.isCrit = false;
    this.hasBounced = false;
    this.bouncesLeft = 0;
    this.isEnemyTire = false;

    if (this.mesh) {
      this.mesh.visible = false;
      this.mesh.position.set(0, -100, 0);
      this.mesh.rotation.set(0, 0, 0);
      this.mesh.scale.set(1, 1, 1);
    }
    if (this.steamMat) {
      this.steamMat.opacity = 0.72;
    }
    if (this.tireShadow) {
      this.tireShadow.visible = false;
      this.tireShadow.position.set(0, -100, 0);
      this.tireShadow.scale.set(1, 1, 1);
    }
    if (this.landMarker) {
      this.landMarker.visible = false;
      this.landMarker.position.set(0, -100, 0);
      if (this.landPulse) this.landPulse.scale.set(0.1, 1, 0.1);
      if (this.landRingMat) this.landRingMat.opacity = 0;
      if (this.landPulseMat) this.landPulseMat.opacity = 0;
    }
  }

  update(dt) {
    const step = this.speed * dt;
    this.mesh.position.x += this.dirX * step;
    this.mesh.position.z += this.dirZ * step;
    this.distanceTraveled += step;

    if (this.visualKind === 'razor' || this.visualKind === 'coin' || this.visualKind === 'electric') {
      this.mesh.rotation.y += dt * 18;
    } else if (this.visualKind === 'tire') {
      this.mesh.rotation.x += dt * 12;
      this.mesh.rotation.y += dt * 8;
      if (this.tireShadow) {
        this.tireShadow.position.x = this.mesh.position.x;
        this.tireShadow.position.z = this.mesh.position.z;
      }
    } else if (this.visualKind === 'steam') {
      const s = this._radiusScale * (1 + (this.distanceTraveled / this.range) * 0.9);
      this.mesh.scale.set(s, s, s);
      if (this.steamMat) this.steamMat.opacity = Math.max(0.2, 0.78 * (1 - this.distanceTraveled / this.range));
    }

    if (this.isLob) {
      const prog = Math.min(1.0, this.distanceTraveled / this.range);
      this.mesh.position.y = 1.0 + Math.sin(prog * Math.PI) * 5.6 - prog * 0.65;
      if (this.tireShadow) {
        const s = Math.max(0.45, 1 - Math.sin(prog * Math.PI) * 0.45);
        this.tireShadow.scale.set(s, 1, s);
      }
      if (this.landMarker && this.landPulse) {
        if (this.isEnemyTire) {
          // Для врагов круг зоны падения проявляется на финальной части полёта с предупреждающей пульсацией
          if (prog >= 0.35) {
            this.landMarker.visible = true;
            const late = Math.min(1, (prog - 0.35) / 0.65);
            const blink = 0.72 + 0.28 * Math.sin(prog * 28);
            if (this.landRingMat) this.landRingMat.opacity = (0.35 + late * 0.58) * blink;
            if (this.landPulseMat) this.landPulseMat.opacity = 0.12 + late * 0.26;
          } else {
            this.landMarker.visible = false;
          }
        } else {
          this.landMarker.visible = true;
          if (this.landRingMat) this.landRingMat.opacity = 0.68 + prog * 0.26;
          if (this.landPulseMat) this.landPulseMat.opacity = 0.16 + prog * 0.18;
        }
        const s = Math.max(0.12, prog);
        this.landPulse.scale.set(s, 1, s);
      }
    }

    // Лёгкий шлейф для ракет, бритв и электроимпульсов
    this.trailTimer += dt;
    if (this.trailTimer >= 0.045 && this.engine.settings.quality !== 'low') {
      this.trailTimer = 0;
      if (this.visualKind === 'rocket' || this.visualKind === 'electric' || this.visualKind === 'razor') {
        const tCol = this.visualKind === 'rocket' ? 0xf97316 : (this.visualKind === 'electric' ? 0x818cf8 : 0xf472b6);
        this.engine.spawnParticle(this.mesh.position.x, this.mesh.position.y, this.mesh.position.z, tCol, 0.18, 0.2);
      }
    }

    if (Math.abs(this.mesh.position.x) > 92 || Math.abs(this.mesh.position.z) > 92) {
      this.distanceTraveled = this.range + 10;
    }
  }

  destroy() {
    if (this.mesh && this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
      disposeDynamicObject(this.mesh);
    }
    if (this.landMarker && this.landMarker.parent) {
      this.landMarker.parent.remove(this.landMarker);
      disposeDynamicObject(this.landMarker);
    }
    if (this.tireShadow && this.tireShadow.parent) {
      this.tireShadow.parent.remove(this.tireShadow);
      disposeDynamicObject(this.tireShadow);
    }
  }
}

// =========================================================
// НАЗЕМНАЯ ЛОВУШКА-КАПКАН (ЖОРА БОМБИЛА)
// =========================================================
class GroundTrap3D {
  constructor(engine, x, z, owner) {
    this.engine = engine;
    this.owner = owner;
    this.radius = 1.8;
    this.damage = BRAWLERS.zhora.superStats.trapDamage;
    this.duration = 15.0;
    this.isExpired = false;

    const group = new THREE.Group();
    const plateGeo = new THREE.CylinderGeometry(1.5, 1.6, 0.1, 16);
    const plateMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.82, roughness: 0.28 }));
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.y = 0.05;
    group.add(plate);

    const warnRing = new THREE.Mesh(
      new THREE.RingGeometry(1.52, 1.78, 20),
      applySRGB(new THREE.MeshBasicMaterial({
        color: 0xef4444, transparent: true, opacity: 0.65, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
      }))
    );
    warnRing.rotation.x = -Math.PI / 2;
    warnRing.position.y = 0.04;
    group.add(warnRing);

    const spikeGeo = new THREE.ConeGeometry(0.18, 0.5, 6);
    const spikeMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.4, metalness: 0.88, roughness: 0.2 }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(spikeGeo, spikeMat);
      sp.position.set(Math.sin(a) * 0.9, 0.3, Math.cos(a) * 0.9);
      group.add(sp);
    }

    this.mesh = group;
    this.mesh.position.set(x, 0, z);
    this.mesh.userData.isDynamic = true;
    engine.scene.add(this.mesh);
  }

  update(dt) {
    this.duration -= dt;
    if (this.duration <= 0) this.isExpired = true;
  }

  destroy() {
    if (this.mesh && this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
      disposeDynamicObject(this.mesh);
    }
  }
}

// =========================================================
// ЦЕЛЕБНАЯ ЗОНА ЗЕЛЁНКИ (ФЕДЯ ДОКТОР)
// =========================================================
class HealingZone3D {
  constructor(engine, x, z, owner) {
    this.engine = engine;
    this.owner = owner;
    this.radius = BRAWLERS.fedya.superStats.zoneRadius;
    this.duration = BRAWLERS.fedya.superStats.zoneDuration;
    this.isExpired = false;
    this.tickTimer = 0;

    const group = new THREE.Group();
    const circleGeo = new THREE.CircleGeometry(this.radius, 32);
    this.circleMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0x10b981, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false
    }));
    const disc = new THREE.Mesh(circleGeo, this.circleMat);
    disc.rotation.x = -Math.PI / 2;
    group.add(disc);

    const rim = new THREE.Mesh(
      new THREE.RingGeometry(this.radius - 0.35, this.radius, 36),
      applySRGB(new THREE.MeshBasicMaterial({
        color: 0x34d399, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false
      }))
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.01;
    group.add(rim);

    const centerGlow = new THREE.Sprite(applySRGB(new THREE.SpriteMaterial({
      map: TextureFactory.createGlowTexture(),
      color: 0x34d399,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })));
    centerGlow.scale.set(6.5, 6.5, 1);
    centerGlow.position.y = 0.35;
    group.add(centerGlow);

    this.mesh = group;
    this.mesh.position.set(x, 0.06, z);
    this.mesh.userData.isDynamic = true;
    engine.scene.add(this.mesh);
  }

  update(dt) {
    this.duration -= dt;
    if (this.duration <= 0) {
      this.isExpired = true;
    } else if (this.circleMat) {
      this.circleMat.opacity = 0.3 + Math.sin(performance.now() * 0.008) * 0.1;
    }
  }

  destroy() {
    if (this.mesh && this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
      disposeDynamicObject(this.mesh);
    }
  }
}

// =========================================================
// КРИСТАЛЛ МАЛИНЫ (ДЛЯ РЕЖИМА 3 НА 3)
// =========================================================
class CrystalGem3D {
  constructor(engine, x, z) {
    this.engine = engine;
    this.timer = Math.random() * Math.PI * 2;

    const group = new THREE.Group();
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95, 0),
      applySRGB(new THREE.MeshStandardMaterial({
        color: 0xd946ef, emissive: 0xa21caf, emissiveIntensity: 0.85, metalness: 0.72, roughness: 0.16
      }))
    );
    group.add(gem);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.09, 8, 20),
      applySRGB(new THREE.MeshBasicMaterial({ color: 0xf5d0fe }))
    );
    ring.rotation.x = Math.PI * 0.5;
    group.add(ring);

    const gemGlow = new THREE.Sprite(applySRGB(new THREE.SpriteMaterial({
      map: TextureFactory.createGlowTexture(),
      color: 0xe879f9,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })));
    gemGlow.scale.set(3.4, 3.4, 1);
    group.add(gemGlow);

    this.mesh = group;
    this.mesh.position.set(x, 1.2, z);
    this.mesh.userData.isDynamic = true;
    engine.scene.add(this.mesh);
  }

  update(dt) {
    this.timer += dt * 4;
    this.mesh.rotation.y += dt * 3;
    this.mesh.position.y = 1.2 + Math.sin(this.timer) * 0.3;
  }

  destroy() {
    if (this.mesh && this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
      disposeDynamicObject(this.mesh);
    }
  }
}

// =========================================================
// 3D ЯЩИК С ХАБАРОМ
// =========================================================
class LootBox3D {
  constructor(engine, x, z) {
    this.engine = engine;
    this.x = x;
    this.z = z;
    this.radius = 1.6;
    this.maxHp = 2200;
    this.hp = this.maxHp;
    this.isBroken = false;
    this.shakeTimer = 0;
    this.haloTimer = Math.random() * Math.PI * 2;

    const group = new THREE.Group();

    const boxGeo = new THREE.BoxGeometry(2.8, 2.8, 2.8);
    const crateTex = TextureFactory.createCrateTexture();
    const boxMat = new THREE.MeshStandardMaterial({
      map: crateTex, roughness: 0.72, metalness: 0.16
    });
    const mainBox = new THREE.Mesh(boxGeo, boxMat);
    mainBox.castShadow = true;
    mainBox.receiveShadow = true;
    this.mainBox = mainBox;
    group.add(mainBox);

    const steelMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 }));
    const vBarGeo = new THREE.BoxGeometry(0.32, 2.84, 0.32);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const bar = new THREE.Mesh(vBarGeo, steelMat);
        bar.position.set(sx * 1.34, 0, sz * 1.34);
        group.add(bar);
      }
    }

    const hBarGeoX = new THREE.BoxGeometry(2.84, 0.28, 0.28);
    const hBarGeoZ = new THREE.BoxGeometry(0.28, 0.28, 2.84);
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const bar = new THREE.Mesh(hBarGeoX, steelMat);
        bar.position.set(0, sy * 1.34, sz * 1.34);
        group.add(bar);
      }
      for (const sx of [-1, 1]) {
        const bar = new THREE.Mesh(hBarGeoZ, steelMat);
        bar.position.set(sx * 1.34, sy * 1.34, 0);
        group.add(bar);
      }
    }

    const rivetMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.9, roughness: 0.1 }));
    const rivetGeo = new THREE.SphereGeometry(0.12, 6, 6);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const rivet = new THREE.Mesh(rivetGeo, rivetMat);
          rivet.position.set(sx * 1.38, sy * 1.38, sz * 1.38);
          group.add(rivet);
        }
      }
    }

    const goldMat = applySRGB(new THREE.MeshStandardMaterial({
      color: 0xfacc15, emissive: 0x92400e, emissiveIntensity: 0.65, metalness: 0.88, roughness: 0.18
    }));
    const starRimMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8 }));

    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 5), starRimMat);
      rim.rotation.x = Math.PI * 0.5;
      rim.position.set(0, 0, side * 1.44);
      group.add(rim);

      const star = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.12, 5), goldMat);
      star.rotation.x = Math.PI * 0.5;
      star.position.set(0, 0, side * 1.48);
      group.add(star);
    }

    const haloGeo = new THREE.TorusGeometry(0.75, 0.08, 8, 20);
    const haloMat = applySRGB(new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    this.halo = new THREE.Mesh(haloGeo, haloMat);
    this.halo.rotation.x = Math.PI * 0.5;
    this.halo.position.set(0, 2.1, 0);
    group.add(this.halo);

    group.position.set(x, 1.4, z);
    group.userData.isDynamic = true;
    this.mesh = group;

    this.createHealthBillboard();
    engine.scene.add(this.mesh);
  }

  respawn() {
    this.isBroken = false;
    this.hp = this.maxHp;
    this.mesh.position.set(this.x, 1.4, this.z);
    this.updateHealthBillboard();
    this.engine.scene.add(this.mesh);
    this.engine.spawnShockwaveRing(this.mesh.position, 3.2, 0xfacc15, 0.3);
  }

  createHealthBillboard() {
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 40;
    this.bbCanvas = canvas;
    this.bbCtx = canvas.getContext('2d');
    this.bbTex = new THREE.CanvasTexture(canvas);
    if (typeof THREE.sRGBEncoding !== 'undefined') this.bbTex.encoding = THREE.sRGBEncoding;

    const mat = new THREE.SpriteMaterial({ map: this.bbTex, depthTest: false, toneMapped: false });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.scale.set(2.8, 0.75, 1);
    this.sprite.position.set(0, 2.7, 0);
    this.sprite.userData.disposeOwnMap = true;
    this.mesh.add(this.sprite);
    this.updateHealthBillboard();
  }

  updateHealthBillboard(force = false) {
    const roundedHp = Math.round(this.hp);
    if (!force && this._lastBbHp === roundedHp && this._lastBbMaxHp === this.maxHp) return;
    this._lastBbHp = roundedHp;
    this._lastBbMaxHp = this.maxHp;

    const ctx = this.bbCtx;
    ctx.clearRect(0, 0, 160, 40);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(8, 8, 144, 24);

    const pct = Math.max(0, this.hp / this.maxHp);
    let col = '#22c55e';
    if (pct < 0.35) col = '#ef4444';
    else if (pct < 0.65) col = '#f59e0b';

    ctx.fillStyle = col;
    ctx.fillRect(10, 10, 140 * pct, 20);

    ctx.font = '900 14px "Russo One", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${roundedHp}`, 80, 25);

    this.bbTex.needsUpdate = true;
  }

  takeDamage(amount, attacker) {
    if (this.isBroken) return;
    this.hp -= amount;
    this.shakeTimer = 0.12;
    if (this.mainBox && this.mainBox.material && this.mainBox.material.emissive) {
      setSRGBHex(this.mainBox.material.emissive, 0xffffff);
      this.mainBox.material.emissiveIntensity = 0.85;
    }
    this.updateHealthBillboard();

    this.engine.spawnFloatingLabel(this.mesh.position, `-${Math.round(amount)}`, '#fbbf24', 'crate');

    if (this.hp <= 0) {
      this.isBroken = true;
      if (window.sound) window.sound.playBoxBreak();

      if (attacker === this.engine.player) {
        this.engine.matchStats.boxesBroken++;
      }

      this.engine.triggerFlashLight(this.mesh.position, 0xfacc15, 2.5, 14, 0.22);
      this.engine.spawnShockwaveRing(this.mesh.position, 3.6, 0xfacc15, 0.25);
      this.engine.pickups.push(new PowerStar3D(this.engine, this.mesh.position.x, this.mesh.position.z));
      this.engine.createSparks(this.mesh.position, 0xca8a04, 18);

      if (this.mesh && this.mesh.parent) {
        this.mesh.parent.remove(this.mesh);
      }
    }
  }

  update(dt) {
    this.haloTimer += dt * 3;
    if (this.halo) {
      this.halo.rotation.z += dt * 2;
      this.halo.position.y = 2.1 + Math.sin(this.haloTimer) * 0.12;
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer -= dt;
      this.mesh.rotation.y = (Math.random() - 0.5) * 0.28;
      if (this.shakeTimer <= 0 && this.mainBox && this.mainBox.material && this.mainBox.material.emissive) {
        this.mainBox.material.emissive.setHex(0x000000);
        this.mainBox.material.emissiveIntensity = 0;
      }
    } else {
      this.mesh.rotation.y = 0;
    }
  }
}

// =========================================================
// 3D ЗВЕЗДА АВТОРИТЕТА (ХАБАР ⭐)
// =========================================================
class PowerStar3D {
  constructor(engine, x, z) {
    this.engine = engine;
    this.timer = Math.random() * Math.PI * 2;

    const starGroup = new THREE.Group();
    const gemGeo = new THREE.OctahedronGeometry(1.0, 0);
    const gemMat = applySRGB(new THREE.MeshStandardMaterial({
      color: 0xfacc15, emissive: 0xd97706, emissiveIntensity: 0.75, metalness: 0.82, roughness: 0.18
    }));
    const gem = new THREE.Mesh(gemGeo, gemMat);
    starGroup.add(gem);

    const ringGeo = new THREE.TorusGeometry(1.25, 0.1, 8, 20);
    const ringMat = applySRGB(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.5;
    starGroup.add(ring);

    const starGlow = new THREE.Sprite(applySRGB(new THREE.SpriteMaterial({
      map: TextureFactory.createGlowTexture(),
      color: 0xfacc15,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })));
    starGlow.scale.set(3.8, 3.8, 1);
    starGroup.add(starGlow);

    this.mesh = starGroup;
    this.mesh.position.set(x, 1.2, z);
    this.mesh.userData.isDynamic = true;
    engine.scene.add(this.mesh);
  }

  update(dt) {
    this.timer += dt * 3.5;
    this.mesh.rotation.y += dt * 2.5;
    this.mesh.position.y = 1.2 + Math.sin(this.timer) * 0.35;
  }

  destroy() {
    if (this.mesh && this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
      disposeDynamicObject(this.mesh);
    }
  }
}

// =========================================================
// 3D ЧАСТИЦЫ (С ПУЛОМ ПЕРЕИСПОЛЬЗОВАНИЯ И ADDITIVE СВЕЧЕНИЕМ)
// =========================================================
class Particle3D {
  constructor(engine, x = 0, y = 0, z = 0, colorHex = 0xffffff, size = 0.35, customLife = 0.55) {
    this.engine = engine;
    this.life = 0;
    this.maxLife = customLife;
    this.baseScale = size * 3.2;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this._inPool = true;

    const mat = applySRGB(new THREE.SpriteMaterial({
      map: TextureFactory.createGlowTexture(),
      color: colorHex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    this.mesh = new THREE.Sprite(mat);
    this.mesh.visible = false;
    this.mesh.scale.set(this.baseScale, this.baseScale, 1);
    this.mesh.position.set(x, y, z);
    this.mesh.userData.isDynamic = true;
    engine.scene.add(this.mesh);

    if (arguments.length > 1) {
      this.reset(x, y, z, colorHex, size, customLife);
    }
  }

  reset(x, y, z, colorHex, size = 0.35, customLife = 0.55) {
    this._inPool = false;
    this.life = customLife;
    this.maxLife = customLife;
    this.baseScale = size * 3.2;

    const a = Math.random() * Math.PI * 2;
    const spd = 4 + Math.random() * 8;
    this.vx = Math.sin(a) * spd;
    this.vy = 2 + Math.random() * 6;
    this.vz = Math.cos(a) * spd;

    setSRGBHex(this.mesh.material.color, colorHex);
    this.mesh.material.opacity = 0.95;
    this.mesh.scale.set(this.baseScale, this.baseScale, 1);
    this.mesh.position.set(x, y, z);
    this.mesh.visible = true;
  }

  resetForPool() {
    this._inPool = true;
    this.life = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    if (this.mesh) {
      this.mesh.visible = false;
      this.mesh.position.set(0, -100, 0);
      this.mesh.scale.set(0.01, 0.01, 1);
      if (this.mesh.material) this.mesh.material.opacity = 0;
    }
  }

  update(dt) {
    this.mesh.position.x += this.vx * dt;
    this.mesh.position.y += this.vy * dt;
    this.mesh.position.z += this.vz * dt;
    this.vy -= 12 * dt;
    this.life -= dt;
    const t = Math.max(0, this.life / this.maxLife);
    this.mesh.material.opacity = t * 0.95;
    const s = this.baseScale * (0.45 + 0.55 * t);
    this.mesh.scale.set(s, s, 1);
  }

  destroy() {
    if (this.mesh && this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
      this.mesh.material.dispose();
    }
  }
}

// =========================================================
// 3D ТЕКСТ УРОНА / ЛЕЧЕНИЯ (С ПУЛОМ ПЕРЕИСПОЛЬЗОВАНИЯ)
// =========================================================
class FloatingLabel3D {
  constructor(engine, pos = null, text = '', color = '#ef4444', kind = 'normal') {
    this.engine = engine;
    this.life = 0;
    this.maxLife = 0.78;
    this.baseScaleX = 4.2;
    this.baseScaleY = 1.3;
    this.vx = 0;
    this.vy = 4.2;

    this.canvas = document.createElement('canvas');
    this.canvas.width = 256;
    this.canvas.height = 72;
    this.ctx = this.canvas.getContext('2d');

    this.tex = new THREE.CanvasTexture(this.canvas);
    if (typeof THREE.sRGBEncoding !== 'undefined') this.tex.encoding = THREE.sRGBEncoding;
    const mat = new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthTest: false, toneMapped: false });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.visible = false;
    this.sprite.userData.isDynamic = true;
    this.sprite.userData.disposeOwnMap = true;
    engine.scene.add(this.sprite);

    if (pos && text) {
      this.reset(pos, text, color, kind);
    }
  }

  reset(pos, text, color = '#ef4444', kind = 'normal') {
    this.maxLife = kind === 'crit' ? 0.92 : (kind === 'heal' ? 0.82 : 0.75);
    this.life = this.maxLife;
    const isCrit = kind === 'crit';
    const isPoison = kind === 'poison';
    const isHeal = kind === 'heal';

    this.baseScaleX = isCrit ? 5.1 : (isPoison ? 3.9 : 4.25);
    this.baseScaleY = isCrit ? 1.55 : (isPoison ? 1.2 : 1.3);
    this.vx = (Math.random() - 0.5) * (isCrit ? 2.6 : 1.8);
    this.vy = isCrit ? 5.4 : (isHeal ? 3.8 : 4.4);

    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.font = isCrit ? '900 34px "Russo One", sans-serif' : '900 28px "Russo One", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = isCrit ? '#451a03' : (isPoison ? '#2e1065' : (isHeal ? '#052e16' : '#0f172a'));
    ctx.lineWidth = isCrit ? 7 : 5.5;
    ctx.strokeText(text, 128, 38);
    ctx.fillStyle = color;
    ctx.fillText(text, 128, 38);
    this.tex.needsUpdate = true;

    const jitterX = (Math.random() - 0.5) * 1.1;
    const jitterZ = (Math.random() - 0.5) * 0.6;
    this.sprite.position.set(pos.x + jitterX, (pos.y || 0) + (isCrit ? 2.9 : 2.55), pos.z + jitterZ);
    this.sprite.scale.set(this.baseScaleX * 1.35, this.baseScaleY * 1.35, 1);
    this.sprite.material.opacity = 1;
    this.sprite.visible = true;
  }

  update(dt) {
    this.life -= dt;
    this.sprite.position.x += this.vx * dt;
    this.sprite.position.y += this.vy * dt;
    this.vy *= Math.pow(0.18, dt);

    const t = Math.max(0, 1 - (this.life / this.maxLife));
    // Сочный pop-in в начале, плавное исчезновение в конце
    const pop = t < 0.16 ? (1.45 - (t / 0.16) * 0.45) : 1.0;
    this.sprite.scale.set(this.baseScaleX * pop, this.baseScaleY * pop, 1);
    const fade = t < 0.62 ? 1 : Math.max(0, (1 - t) / 0.38);
    this.sprite.material.opacity = fade;
  }

  hide() {
    this.sprite.visible = false;
    this.life = 0;
  }

  destroy() {
    if (this.sprite && this.sprite.parent) {
      this.sprite.parent.remove(this.sprite);
      disposeDynamicObject(this.sprite);
    }
  }
}
