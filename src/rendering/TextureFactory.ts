import * as THREE from 'three';
import type { ArenaTheme, WallVariant } from '../data';

/**
 * Procedural CanvasTexture factory with shared cache and modern THREE.SRGBColorSpace management.
 */
export class TextureFactory {
  private static readonly cache = new Map<string, THREE.CanvasTexture>();

  private static getCached(key: string, builder: () => THREE.CanvasTexture): THREE.CanvasTexture {
    const existing = this.cache.get(key);
    if (existing) return existing;
    const tex = builder();
    this.cache.set(key, tex);
    return tex;
  }

  static createGroundTexture(theme: ArenaTheme = 'courtyard'): THREE.CanvasTexture {
    return this.getCached(`ground_${theme}`, () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 1024;
      const ctx = canvas.getContext('2d')!;

      const palette =
        theme === 'mine'
          ? { seam: '#0f0a1e', r: 44, g: 38, b: 82, highlight: 'rgba(192, 132, 252, 0.22)', accent: 'rgba(139, 92, 246, 0.16)' }
          : theme === 'auto'
            ? { seam: '#090e17', r: 36, g: 44, b: 60, highlight: 'rgba(56, 189, 248, 0.18)', accent: 'rgba(250, 204, 21, 0.18)' }
            : { seam: '#101622', r: 48, g: 58, b: 76, highlight: 'rgba(226, 232, 240, 0.18)', accent: 'rgba(34, 197, 94, 0.14)' };

      ctx.fillStyle = palette.seam;
      ctx.fillRect(0, 0, 1024, 1024);

      const tileW = 128;
      const tileH = 64;
      const gap = 3;

      for (let y = 0; y < 1024; y += tileH) {
        const rowIndex = Math.floor(y / tileH);
        const rowOffset = rowIndex % 2 === 1 ? tileW / 2 : 0;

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
            const dx = drawX + 8 + ds * (drawW - 18);
            const dy = drawY + 8 + (((ds * 17) % 1) * (drawH - 16));
            ctx.fillStyle = d % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.22)';
            ctx.fillRect(dx, dy, 4 + (d % 3), 2 + (d % 2));
          }

          if (seed > 0.65) {
            ctx.fillStyle = palette.accent;
            ctx.fillRect(drawX + 4, drawY + drawH - 5, 16, 3);
          }
        }
      }

      if (theme === 'auto') {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
        ctx.fillRect(0, 504, 180, 14);
        ctx.fillRect(512, 504, 180, 14);
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(12, 12);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }

  static createBrickTexture(variant: WallVariant = 'red', repeatX = 1, repeatY = 1): THREE.CanvasTexture {
    const rx = Math.max(1, repeatX);
    const ry = Math.max(1, repeatY);
    return this.getCached(`brick_${variant}_${rx}_${ry}`, () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d')!;

      ctx.fillStyle = '#141a24';
      ctx.fillRect(0, 0, 512, 512);

      const rowH = 32;
      const brickW = 64;
      let baseColor = { r: 174, g: 68, b: 36 };
      if (variant === 'teal') baseColor = { r: 16, g: 122, b: 114 };
      else if (variant === 'slate') baseColor = { r: 62, g: 76, b: 98 };
      else if (variant === 'violet') baseColor = { r: 104, g: 44, b: 186 };

      for (let row = 0; row < 16; row++) {
        const y = row * rowH;
        const offsetX = row % 2 === 0 ? 0 : brickW / 2;
        for (let col = -1; col < 9; col++) {
          const x = col * brickW + offsetX;
          const noise = (Math.sin(row * 13 + col * 17) + 1) * 14 - 8;
          const r = Math.max(0, Math.min(255, baseColor.r + noise));
          const g = Math.max(0, Math.min(255, baseColor.g + noise * 0.72));
          const b = Math.max(0, Math.min(255, baseColor.b + noise * 0.55));

          ctx.fillStyle = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
          ctx.fillRect(x + 2, y + 2, brickW - 4, rowH - 4);

          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.fillRect(x + 2, y + 2, brickW - 4, 3);
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.fillRect(x + 2, y + rowH - 5, brickW - 4, 3);
        }
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }

  static createCrateTexture(): THREE.CanvasTexture {
    return this.getCached('crate_wood', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d')!;

      ctx.fillStyle = '#6b2f08';
      ctx.fillRect(0, 0, 512, 512);

      const plankH = 128;
      for (let i = 0; i < 4; i++) {
        const y = i * plankH;
        const shade = i % 2 === 0 ? 16 : -16;
        ctx.fillStyle = `rgb(${142 + shade}, ${72 + shade / 2}, ${18 + shade / 3})`;
        ctx.fillRect(0, y + 4, 512, plankH - 8);

        ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y + 42);
        ctx.lineTo(512, y + 42);
        ctx.moveTo(0, y + 84);
        ctx.lineTo(512, y + 84);
        ctx.stroke();

        ctx.fillStyle = '#2b1203';
        ctx.fillRect(0, y, 512, 6);
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }

  static createGarageDoorTexture(): THREE.CanvasTexture {
    return this.getCached('garage_door', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d')!;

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
        ctx.moveTo(x, 450);
        ctx.lineTo(x + 18, 450);
        ctx.lineTo(x + 18 - 25, 512);
        ctx.lineTo(x - 25, 512);
        ctx.closePath();
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }

  static createGlowTexture(): THREE.CanvasTexture {
    return this.getCached('glow_radial', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext('2d')!;
      const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
      grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
      grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.72)');
      grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.20)');
      grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }

  static createBlobShadowTexture(): THREE.CanvasTexture {
    return this.getCached('blob_shadow', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 128;
      canvas.height = 128;
      const ctx = canvas.getContext('2d')!;
      const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
      grad.addColorStop(0.0, 'rgba(8, 12, 24, 0.62)');
      grad.addColorStop(0.58, 'rgba(8, 12, 24, 0.34)');
      grad.addColorStop(1.0, 'rgba(8, 12, 24, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }

  static createToxicSmokeTexture(): THREE.CanvasTexture {
    return this.getCached('toxic_smoke', () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 128;
      const ctx = canvas.getContext('2d')!;

      ctx.fillStyle = 'rgba(20, 83, 45, 0.65)';
      ctx.fillRect(0, 0, 512, 128);

      for (let i = 0; i < 24; i++) {
        const cx = (i * 73) % 512;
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
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }

  static createTelnyashkaTexture(baseHex: number, stripeHex: number): THREE.CanvasTexture {
    return this.getCached(`telnyashka_${baseHex}_${stripeHex}`, () => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d')!;
      const baseCol = `#${baseHex.toString(16).padStart(6, '0')}`;
      const stripeCol = `#${stripeHex.toString(16).padStart(6, '0')}`;

      ctx.fillStyle = baseCol;
      ctx.fillRect(0, 0, 256, 256);

      const bandCount = 8;
      const bandH = 256 / bandCount;
      ctx.fillStyle = stripeCol;
      for (let i = 0; i < bandCount; i += 2) {
        ctx.fillRect(0, i * bandH, 256, bandH);
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }

  static createTaxiCheckerTexture(baseHex: number, checkerHex: number): THREE.CanvasTexture {
    return this.getCached(`taxi_checker_${baseHex}_${checkerHex}`, () => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d')!;
      const baseCol = `#${baseHex.toString(16).padStart(6, '0')}`;
      const checkerCol = `#${checkerHex.toString(16).padStart(6, '0')}`;

      ctx.fillStyle = baseCol;
      ctx.fillRect(0, 0, 256, 256);

      const cell = 32;
      const bandTop = 96;
      ctx.fillStyle = checkerCol;
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 8; col++) {
          if ((row + col) % 2 === 0) {
            ctx.fillRect(col * cell, bandTop + row * cell, cell, cell);
          }
        }
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }

  static createTracksuitTexture(baseHex: number, stripeHex: number): THREE.CanvasTexture {
    return this.getCached(`tracksuit_${baseHex}_${stripeHex}`, () => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext('2d')!;
      const baseCol = `#${baseHex.toString(16).padStart(6, '0')}`;
      const stripeCol = `#${stripeHex.toString(16).padStart(6, '0')}`;

      ctx.fillStyle = baseCol;
      ctx.fillRect(0, 0, 256, 256);

      // Twin side/sleeve stripes along U around 0.25 and 0.75 plus collar trim
      ctx.fillStyle = stripeCol;
      ctx.fillRect(54, 0, 12, 256);
      ctx.fillRect(74, 0, 12, 256);
      ctx.fillRect(170, 0, 12, 256);
      ctx.fillRect(190, 0, 12, 256);

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    });
  }

  static disposeAll(): void {
    for (const tex of this.cache.values()) {
      tex.dispose();
    }
    this.cache.clear();
  }
}
