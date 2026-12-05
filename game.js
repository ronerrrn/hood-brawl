// =========================================================
// ПРОЦЕДУРНЫЕ ТЕКСТУРЫ АРЕНЫ В СТИЛЕ СТРИТ / BRAWL STARS
// =========================================================
class TextureFactory {
  // 1. Стилизованная дворовая брусчатка (Brawl Stars Courtyard Cobblestone)
  static createGroundTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // Базовый цвет фона (глубокие темные межплиточные швы)
    ctx.fillStyle = '#181f2a';
    ctx.fillRect(0, 0, 1024, 1024);

    // Модульная плитка: шахматная кирпичная связка (staggered paving stones)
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
        const variation = Math.floor(seed * 16);
        const r = Math.min(255, Math.max(0, 50 + variation));
        const g = Math.min(255, Math.max(0, 58 + variation));
        const b = Math.min(255, Math.max(0, 74 + variation));

        const drawX = Math.max(0, stoneX + gap);
        const drawY = Math.max(0, y + gap);
        const drawW = Math.min(1024 - drawX, tileW - gap * 2);
        const drawH = Math.min(1024 - drawY, tileH - gap * 2);

        if (drawW <= 0 || drawH <= 0) continue;

        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(drawX, drawY, drawW, drawH, 4);
        } else {
          ctx.rect(drawX, drawY, drawW, drawH);
        }
        ctx.fill();

        // Верхняя и левая световые фаски
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(drawX + 3, drawY + drawH - 3);
        ctx.lineTo(drawX + 3, drawY + 3);
        ctx.lineTo(drawX + drawW - 3, drawY + 3);
        ctx.stroke();

        // Нижняя и правая теневые фаски
        ctx.strokeStyle = 'rgba(12, 17, 26, 0.45)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(drawX + drawW - 3, drawY + 3);
        ctx.lineTo(drawX + drawW - 3, drawY + drawH - 3);
        ctx.lineTo(drawX + 3, drawY + drawH - 3);
        ctx.stroke();

        // Тонкая каменная фактура внутри плитки
        for (let d = 0; d < 4; d++) {
          const ds = Math.abs(Math.sin((rowIndex + 1) * 19.3 + stoneX * 0.13 + d * 7.7));
          const dx = drawX + 8 + (ds * (drawW - 18));
          const dy = drawY + 8 + (((ds * 17) % 1) * (drawH - 16));
          ctx.fillStyle = d % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
          ctx.fillRect(dx, dy, 4, 3);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(12, 12);
    return tex;
  }

  // 2. Карта 3D рельефа для тактильных межплиточных швов
  static createGroundBumpMap() {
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
  }

  // 3. Текстура предупреждающей полосы ядовитого дыма (Hazard Ring)
  static createHazardRingTexture() {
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
    return tex;
  }

  // 4. Чистая детализированная кирпичная кладка без растянутых надписей
  static createBrickTexture(variant = 'red', repeatX = 1, repeatY = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#334155'; // глубокий цвет цементных швов
    ctx.fillRect(0, 0, 512, 512);

    const rowH = 32;
    const brickW = 64;
    let baseColor = { r: 175, g: 78, b: 24 };
    if (variant === 'teal') baseColor = { r: 15, g: 118, b: 110 };
    else if (variant === 'slate') baseColor = { r: 62, g: 76, b: 96 };

    for (let row = 0; row < 16; row++) {
      const y = row * rowH;
      const offsetX = (row % 2 === 0) ? 0 : brickW / 2;
      for (let col = -1; col < 9; col++) {
        const x = col * brickW + offsetX;
        const noise = (Math.sin(row * 13 + col * 17) + 1) * 14;
        const r = Math.min(255, baseColor.r + noise);
        const g = Math.min(255, baseColor.g + noise * 0.75);
        const b = Math.min(255, baseColor.b + noise * 0.6);

        ctx.fillStyle = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
        ctx.fillRect(x + 2, y + 2, brickW - 4, rowH - 4);

        // Светлая верхняя грань кирпича
        ctx.fillStyle = 'rgba(255,255,255,0.14)';
        ctx.fillRect(x + 2, y + 2, brickW - 4, 4);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(Math.max(1, repeatX), Math.max(1, repeatY));
    return tex;
  }

  // 5. Текстура деревянных досок ящика
  static createCrateTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#92400e';
    ctx.fillRect(0, 0, 512, 512);

    const plankH = 128;
    for (let i = 0; i < 4; i++) {
      const y = i * plankH;
      const shade = (i % 2 === 0) ? 18 : -18;
      ctx.fillStyle = `rgb(${155 + shade}, ${70 + shade / 2}, ${8 + shade / 3})`;
      ctx.fillRect(0, y + 4, 512, plankH - 8);

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.18)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y + 42); ctx.lineTo(512, y + 42);
      ctx.moveTo(0, y + 84); ctx.lineTo(512, y + 84);
      ctx.stroke();

      ctx.fillStyle = '#451a03';
      ctx.fillRect(0, y, 512, 6);
    }

    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }

  // 6. Текстура гаражных ворот
  static createGarageDoorTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 450; y += 18) {
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, y, 512, 9);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, y + 9, 512, 9);
    }

    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 450, 512, 62);
    ctx.fillStyle = '#0f172a';
    for (let x = -50; x < 512 + 50; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 450); ctx.lineTo(x + 18, 450);
      ctx.lineTo(x + 18 - 25, 512); ctx.lineTo(x - 25, 512);
      ctx.closePath();
      ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }
}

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
    this.lastTime = 0;
    this.gameMode = 'showdown'; // 'showdown' | 'gemgrab' | 'blitz'

    // Входные данные управления
    this.input = {
      moveX: 0,
      moveZ: 0,
      aimX: 0,
      aimZ: 0,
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
    this.particles = [];
    this.projectiles = [];
    this.traps = [];
    this.zones = [];
    this.activeEffects = [];

    this.player = null;
    this.bots = [];
    this.shakeIntensity = 0;
    this.minimapTimer = 0;
    this.respawnCrateTimer = 0;

    // Параметры режимов игры
    this.modeState = {
      gemMineTimer: 0,
      gemMineRing: null,
      blueGems: 0,
      redGems: 0,
      countdownTeam: 0,
      countdownTimer: 10.0,
      blitzTimer: 90.0
    };

    // Статистика текущего боя (для квестов и профиля)
    this.matchStats = {
      damageDealt: 0,
      boxesBroken: 0,
      starsCollected: 0,
      gemsCollected: 0,
      kills: 0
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
    this.setupListeners();
  }

  initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1120);
    this.scene.fog = new THREE.FogExp2(0x0b1120, 0.01);

    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(46, aspect, 0.5, 320);
    this.cameraOffset = new THREE.Vector3(0, 32, 21);
    this.camera.position.copy(this.cameraOffset);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;

    this.canvas = this.renderer.domElement;
    this.canvas.className = 'game-canvas-3d';
    if (this.container && this.container.firstChild) {
      this.container.insertBefore(this.canvas, this.container.firstChild);
    } else if (this.container) {
      this.container.appendChild(this.canvas);
    }

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.52);
    this.scene.add(hemiLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.24);
    this.scene.add(ambientLight);

    this.sunLight = new THREE.DirectionalLight(0xfff7ed, 1.25);
    this.sunLight.position.set(28, 55, 35);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 150;
    this.sunLight.shadow.camera.left = -52;
    this.sunLight.shadow.camera.right = 52;
    this.sunLight.shadow.camera.top = 52;
    this.sunLight.shadow.camera.bottom = -52;
    this.sunLight.shadow.bias = -0.0012;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.52);
    rimLight.position.set(-25, 20, -25);
    this.scene.add(rimLight);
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
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.isMouseDown = false;
    });

    window.addEventListener('resize', () => this.onResize());
  }

  updateMouseWorldPos() {
    this.raycaster.setFromCamera(this.mouseCoords, this.camera);
    this.raycaster.ray.intersectPlane(this.groundPlane, this.mouseWorldPos);
  }

  addScreenShake(amount) {
    this.shakeIntensity = Math.min(1.6, Math.max(this.shakeIntensity, amount));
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
    this.isRunning = false;
    this.isPaused = false;
    this.isMouseDown = false;
    this.clearScene();
    if (window.sound) window.sound.stopMusic();
  }

  triggerSuper() {
    if (!this.isRunning || this.isPaused) return;
    if (this.player && !this.player.isDead && this.player.isSuperReady) {
      let aimAngle = this.player.mesh.rotation.y;

      if (this.hasMouseMoved && this.mouseWorldPos) {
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
    if (!this.player || this.player.isDead) return;

    let nearest = null;
    let minDist = this.player.bulletRange + 4;
    const livingEnemies = [this.player, ...this.bots].filter(b =>
      b && b !== this.player && !b.isDead && (this.gameMode !== 'gemgrab' || b.team !== this.player.team)
    );

    for (const b of livingEnemies) {
      if (b.stealthTimer > 0) continue;
      if (b.isInBush && b.poisonTicks <= 0 && b.revealTimer <= 0 && this.player.mesh.position.distanceTo(b.mesh.position) > 8.5) continue;
      const d = this.player.mesh.position.distanceTo(b.mesh.position);
      if (d < minDist) {
        minDist = d;
        nearest = b;
      }
    }

    if (nearest) {
      const dx = nearest.mesh.position.x - this.player.mesh.position.x;
      const dz = nearest.mesh.position.z - this.player.mesh.position.z;
      const angle = Math.atan2(dx, dz);
      this.player.mesh.rotation.y = angle;
      this.player.fire(angle);
    } else {
      let nearestBox = null;
      let minBoxDist = 26;
      for (const box of this.boxes) {
        if (box.isBroken) continue;
        const d = this.player.mesh.position.distanceTo(box.mesh.position);
        if (d < minBoxDist) {
          minBoxDist = d;
          nearestBox = box;
        }
      }
      if (nearestBox) {
        const dx = nearestBox.mesh.position.x - this.player.mesh.position.x;
        const dz = nearestBox.mesh.position.z - this.player.mesh.position.z;
        const angle = Math.atan2(dx, dz);
        this.player.mesh.rotation.y = angle;
        this.player.fire(angle);
      } else {
        this.player.fire(this.player.mesh.rotation.y);
      }
    }
  }

  start(selectedBrawlerKey, modeKey = 'showdown') {
    this.gameMode = modeKey || 'showdown';
    this.isRunning = true;
    this.isPaused = false;
    this.isGameOver = false;
    this.isMouseDown = false;
    this.lastTime = performance.now();

    this.clearScene();
    this.build3DArena();

    const config = BRAWLERS[selectedBrawlerKey] || BRAWLERS.kolyan;
    const allKeys = Object.keys(BRAWLERS);
    const otherKeys = allKeys.filter(k => k !== selectedBrawlerKey);
    const shuffledKeys = [...otherKeys].sort(() => 0.5 - Math.random());

    const botNames = [
      'Лёха Кастет', 'Гриша Шнырь', 'Димон Бритый',
      'Вася Мутный', 'Серый Утюг', 'Толик Бугор',
      'Паша Блатной', 'Юра Перо', 'Славик Чёткий'
    ];

    if (this.gameMode === 'gemgrab') {
      // 3 на 3: Синяя банда игрока (z = +54) против Красной банды (z = -54)
      this.player = new Entity3D(this, 0, 56, config, false, 'Ты (Братан)', 1);
      this.player.shieldTimer = 2.0;

      for (let i = 0; i < 2; i++) {
        const bKey = shuffledKeys[i % shuffledKeys.length];
        const bConfig = BRAWLERS[bKey];
        const bx = (i === 0) ? -14 : 14;
        const ally = new Entity3D(this, bx, 56, bConfig, true, `${botNames[i]} [${bConfig.name.split(' ')[0]}]`, 1);
        ally.shieldTimer = 2.0;
        this.bots.push(ally);
      }

      for (let i = 0; i < 3; i++) {
        const bKey = shuffledKeys[(i + 2) % shuffledKeys.length];
        const bConfig = BRAWLERS[bKey];
        const rx = (i - 1) * 14;
        const enemy = new Entity3D(this, rx, -56, bConfig, true, `${botNames[i + 3]} [${bConfig.name.split(' ')[0]}]`, 2);
        enemy.shieldTimer = 2.0;
        this.bots.push(enemy);
      }
    } else if (this.gameMode === 'blitz') {
      // Уличный Блиц: 6 бойцов, возрождение, 90 секунд, кто больше фрагов!
      const spawn = this.getRandomSpawn(38, 52);
      this.player = new Entity3D(this, spawn.x, spawn.z, config, false, 'Ты (Братан)', 0);
      this.player.shieldTimer = 2.0;
      this.player.reloadSpeed = config.reloadTime * 0.78; // +22% быстрее перезарядка в блице

      for (let i = 0; i < 5; i++) {
        const bSpawn = this.getRandomSpawn(36, 56);
        const bKey = shuffledKeys[i % shuffledKeys.length];
        const bConfig = BRAWLERS[bKey];
        const bot = new Entity3D(this, bSpawn.x, bSpawn.z, bConfig, true, `${botNames[i]} [${bConfig.name.split(' ')[0]}]`, i + 1);
        bot.shieldTimer = 2.0;
        bot.reloadSpeed = bConfig.reloadTime * 0.78;
        this.bots.push(bot);
      }
    } else {
      // Королевская разборка: 10 игроков, одиночное выживание
      const spawn = this.getRandomSpawn(34, 58);
      this.player = new Entity3D(this, spawn.x, spawn.z, config, false, 'Ты (Братан)', 0);
      this.player.shieldTimer = 1.6;

      for (let i = 0; i < 9; i++) {
        const bSpawn = this.getRandomSpawn(32, 60);
        const bKey = shuffledKeys[i % shuffledKeys.length];
        const bConfig = BRAWLERS[bKey];
        const bot = new Entity3D(this, bSpawn.x, bSpawn.z, bConfig, true, `${botNames[i]} [${bConfig.name.split(' ')[0]}]`, i + 1);
        bot.shieldTimer = 1.6;
        this.bots.push(bot);
      }
    }

    // 3D Прицельный индикатор для игрока
    this.createAimIndicator();

    // Настройка камеры сразу на игрока, чтобы не было резкого прыжка в 1-м кадре
    if (this.player) {
      this.camera.position.copy(this.player.mesh.position).add(this.cameraOffset);
      this.camera.lookAt(this.player.mesh.position.x, 1.2, this.player.mesh.position.z);
    }

    if (window.sound) {
      window.sound.startMusic();
      window.sound.playCountdown(true);
    }

    if (window.ui && typeof window.ui.onMatchStarted === 'function') {
      window.ui.onMatchStarted(this.gameMode);
    }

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
    });

    this.walls = [];
    this.bushes = [];
    this.boxes = [];
    this.pickups = [];
    this.gems = [];
    this.floatingLabels = [];
    this.particles = [];
    this.projectiles = [];
    this.traps = [];
    this.zones = [];
    this.activeEffects = [];
    this.bots = [];
    this.player = null;
    this.aimIndicator = null;
    this.aimLobCircle = null;
    this.shakeIntensity = 0;
    this.respawnCrateTimer = 0;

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
      countdownTimer: 10.0,
      blitzTimer: 90.0
    };

    this.matchStats = {
      damageDealt: 0,
      boxesBroken: 0,
      starsCollected: 0,
      gemsCollected: 0,
      kills: 0
    };
  }

  getRandomSpawn(minR = 32, maxR = 58) {
    for (let attempt = 0; attempt < 25; attempt++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = minR + Math.random() * (maxR - minR);
      const sx = Math.sin(angle) * dist;
      const sz = Math.cos(angle) * dist;
      if (!this.isPointBlocked(sx, sz, 2.2)) {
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
    const steps = 8;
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

  // =========================================================
  // 3D ПРИЦЕЛЬНЫЙ ИНДИКАТОР НА ЗЕМЛЕ
  // =========================================================
  createAimIndicator() {
    const group = new THREE.Group();

    const lineGeo = new THREE.PlaneGeometry(0.7, 1);
    const lineMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const lineMesh = new THREE.Mesh(lineGeo, lineMat);
    lineMesh.rotation.x = -Math.PI / 2;
    group.add(lineMesh);

    const tipGeo = new THREE.ConeGeometry(0.9, 1.5, 3);
    const tipMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.65,
      depthWrite: false
    });
    const tipMesh = new THREE.Mesh(tipGeo, tipMat);
    tipMesh.rotation.x = Math.PI / 2;
    group.add(tipMesh);

    group.userData = { lineMesh, tipMesh, isDynamic: true };
    group.visible = false;
    this.aimIndicator = group;
    this.scene.add(group);

    // Круг падения для артиллерии (Жора Бомбила)
    const lobGeo = new THREE.RingGeometry(2.8, 3.3, 28);
    const lobMat = new THREE.MeshBasicMaterial({
      color: 0x84cc16,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.aimLobCircle = new THREE.Mesh(lobGeo, lobMat);
    this.aimLobCircle.rotation.x = -Math.PI / 2;
    this.aimLobCircle.position.y = 0.1;
    this.aimLobCircle.visible = false;
    this.aimLobCircle.userData.isDynamic = true;
    this.scene.add(this.aimLobCircle);
  }

  updateAimIndicator() {
    if (!this.aimIndicator || !this.player || this.player.isDead) {
      if (this.aimIndicator) this.aimIndicator.visible = false;
      if (this.aimLobCircle) this.aimLobCircle.visible = false;
      return;
    }

    const showAim = this.input.isAiming || this.hasMouseMoved || this.isMouseDown;
    if (!showAim) {
      this.aimIndicator.visible = false;
      this.aimLobCircle.visible = false;
      return;
    }

    const angle = this.player.mesh.rotation.y;
    const range = Math.min(28, this.player.bulletRange || 18);
    const isSuper = this.player.isSuperReady;
    const color = isSuper ? 0xfacc15 : 0x38bdf8;

    const { lineMesh, tipMesh } = this.aimIndicator.userData;
    lineMesh.material.color.setHex(color);
    lineMesh.scale.set(1, range, 1);
    lineMesh.position.set(0, 0.08, range / 2 + 1.2);

    tipMesh.material.color.setHex(isSuper ? 0xfef08a : 0xffffff);
    tipMesh.position.set(0, 0.12, range + 1.6);

    this.aimIndicator.position.set(this.player.mesh.position.x, 0, this.player.mesh.position.z);
    this.aimIndicator.rotation.y = angle;
    this.aimIndicator.visible = true;

    if (this.player.config.attackType === 'lob') {
      let targetDist = range * 0.7;
      if (this.hasMouseMoved && !this.input.isAiming) {
        const d = this.player.mesh.position.distanceTo(this.mouseWorldPos);
        targetDist = Math.max(5, Math.min(this.player.bulletRange, d));
      }
      this.aimLobCircle.position.set(
        this.player.mesh.position.x + Math.sin(angle) * targetDist,
        0.1,
        this.player.mesh.position.z + Math.cos(angle) * targetDist
      );
      this.aimLobCircle.visible = true;
    } else {
      this.aimLobCircle.visible = false;
    }
  }

  // =========================================================
  // ПОСТРОЕНИЕ 3D АРЕНЫ
  // =========================================================
  build3DArena() {
    // 1. Пол (брусчатка + bump map)
    const groundGeo = new THREE.PlaneGeometry(190, 190);
    const groundTexture = TextureFactory.createGroundTexture();
    const groundBump = TextureFactory.createGroundBumpMap();

    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTexture,
      bumpMap: groundBump,
      bumpScale: 0.08,
      roughness: 0.75,
      metalness: 0.15
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.userData.isDynamic = true;
    this.groundMesh = ground;
    this.scene.add(ground);

    // Декоративная центральная площадка (или Малиновый Сейф-шахта в 3v3)
    const centerPadGeo = new THREE.CylinderGeometry(5.6, 6.2, 0.18, 8);
    const centerPadMat = new THREE.MeshStandardMaterial({
      color: this.gameMode === 'gemgrab' ? 0x312e81 : 0x1e293b,
      roughness: 0.5,
      metalness: 0.45
    });
    const centerPad = new THREE.Mesh(centerPadGeo, centerPadMat);
    centerPad.position.set(0, 0.09, 0);
    centerPad.receiveShadow = true;
    centerPad.userData.isDynamic = true;
    this.scene.add(centerPad);

    const centerRingGeo = new THREE.RingGeometry(4.6, 5.2, 32);
    const centerRingMat = new THREE.MeshBasicMaterial({
      color: this.gameMode === 'gemgrab' ? 0xd946ef : 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75
    });
    const centerRing = new THREE.Mesh(centerRingGeo, centerRingMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.set(0, 0.2, 0);
    centerRing.userData.isDynamic = true;
    this.scene.add(centerRing);
    this.modeState.gemMineRing = centerRing;

    if (this.gameMode === 'gemgrab') {
      // Отметки баз команд
      const createBaseMark = (zPos, colHex) => {
        const bRing = new THREE.Mesh(
          new THREE.RingGeometry(5.2, 6.0, 32),
          new THREE.MeshBasicMaterial({ color: colHex, side: THREE.DoubleSide, transparent: true, opacity: 0.6 })
        );
        bRing.rotation.x = -Math.PI / 2;
        bRing.position.set(0, 0.08, zPos);
        bRing.userData.isDynamic = true;
        this.scene.add(bRing);
      };
      createBaseMark(56, 0x38bdf8);
      createBaseMark(-56, 0xef4444);
    }

    // 2. Ядовитая зона (активна в Showdown)
    if (this.gameMode === 'showdown') {
      const hazardTex = TextureFactory.createHazardRingTexture();
      const groundRingGeo = new THREE.RingGeometry(93.8, 96.5, 64);
      const groundRingMat = new THREE.MeshBasicMaterial({
        map: hazardTex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
        depthWrite: false
      });
      this.poisonGas.groundRing = new THREE.Mesh(groundRingGeo, groundRingMat);
      this.poisonGas.groundRing.rotation.x = -Math.PI / 2;
      this.poisonGas.groundRing.position.y = 0.08;
      this.poisonGas.groundRing.userData.isDynamic = true;
      this.scene.add(this.poisonGas.groundRing);

      const outerFloorGeo = new THREE.RingGeometry(95, 140, 64);
      const outerFloorMat = new THREE.MeshBasicMaterial({
        color: 0x581c87,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.poisonGas.outerFloor = new THREE.Mesh(outerFloorGeo, outerFloorMat);
      this.poisonGas.outerFloor.rotation.x = -Math.PI / 2;
      this.poisonGas.outerFloor.position.y = 0.05;
      this.poisonGas.outerFloor.userData.isDynamic = true;
      this.scene.add(this.poisonGas.outerFloor);

      const gasGeo = new THREE.CylinderGeometry(95, 95, 26, 64, 1, true);
      const gasMat = new THREE.MeshBasicMaterial({
        color: 0x9333ea,
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      this.poisonGas.mesh = new THREE.Mesh(gasGeo, gasMat);
      this.poisonGas.mesh.position.y = 13;
      this.poisonGas.mesh.userData.isDynamic = true;
      this.scene.add(this.poisonGas.mesh);

      const rimGeo = new THREE.TorusGeometry(95, 0.85, 8, 64);
      const rimMat = new THREE.MeshBasicMaterial({ color: 0xec4899 });
      this.poisonGas.rim = new THREE.Mesh(rimGeo, rimMat);
      this.poisonGas.rim.rotation.x = Math.PI / 2;
      this.poisonGas.rim.position.y = 25.5;
      this.poisonGas.rim.userData.isDynamic = true;
      this.scene.add(this.poisonGas.rim);
    }

    // 3. Кирпичные укрытия, заборы и гаражные блоки
    const wallLayout = [
      { x: -14, z: -14, w: 7, d: 7, h: 4.5, variant: 'red', isGarage: false },
      { x: 14, z: -14, w: 7, d: 7, h: 4.5, variant: 'red', isGarage: false },
      { x: -14, z: 14, w: 7, d: 7, h: 4.5, variant: 'red', isGarage: false },
      { x: 14, z: 14, w: 7, d: 7, h: 4.5, variant: 'red', isGarage: false },

      { x: 0, z: -28, w: 18, d: 3.2, h: 3.8, variant: 'red', isGarage: false },
      { x: 0, z: 28, w: 18, d: 3.2, h: 3.8, variant: 'red', isGarage: false },
      { x: -28, z: 0, w: 3.2, d: 18, h: 3.8, variant: 'red', isGarage: false },
      { x: 28, z: 0, w: 3.2, d: 18, h: 3.8, variant: 'red', isGarage: false },

      { x: -36, z: -36, w: 12, d: 12, h: 5.2, variant: 'teal', isGarage: true },
      { x: 36, z: -36, w: 12, d: 12, h: 5.2, variant: 'teal', isGarage: true },
      { x: -36, z: 36, w: 12, d: 12, h: 5.2, variant: 'teal', isGarage: true },
      { x: 36, z: 36, w: 12, d: 12, h: 5.2, variant: 'teal', isGarage: true }
    ];

    for (const w of wallLayout) {
      this.createWall(w.x, w.z, w.w, w.d, w.h, w.variant, w.isGarage);
    }

    // Периметральные стены (правильные пропорции текстуры без растяжения!)
    const pHeight = 6.0;
    const pThickness = 4.0;
    const pSpan = 194;
    this.createWall(0, -94, pSpan, pThickness, pHeight, 'slate', false, 16, 1);
    this.createWall(0, 94, pSpan, pThickness, pHeight, 'slate', false, 16, 1);
    this.createWall(-94, 0, pThickness, pSpan, pHeight, 'slate', false, 16, 1);
    this.createWall(94, 0, pThickness, pSpan, pHeight, 'slate', false, 16, 1);

    // 4 Уличных столба с теплыми светящимися плафонами
    const lampCorners = [
      { x: -22, z: -22 }, { x: 22, z: -22 },
      { x: -22, z: 22 }, { x: 22, z: 22 }
    ];
    for (const lc of lampCorners) {
      this.createStreetLamp(lc.x, lc.z);
    }

    // 4. Компактные кусты
    const bushClusters = [
      { x: -8, z: -6, r: 3.4 },
      { x: 8, z: 6, r: 3.4 },
      { x: -18, z: 12, r: 3.5 },
      { x: 18, z: -12, r: 3.5 },
      { x: -26, z: -18, r: 3.6 },
      { x: 26, z: 18, r: 3.6 },
      { x: -36, z: 18, r: 3.5 },
      { x: 36, z: -18, r: 3.5 },
      { x: 0, z: -30, r: 3.4 },
      { x: 0, z: 30, r: 3.4 },
      { x: -44, z: -32, r: 3.5 },
      { x: 44, z: 32, r: 3.5 }
    ];

    for (const b of bushClusters) {
      this.createBush(b.x, b.z, b.r);
    }

    // 5. Ящики с хабаром (в Gem Grab — только по краям, чтобы центр был открыт для шахты кристаллов)
    const boxPositions = this.gameMode === 'gemgrab' ? [
      { x: -20, z: -20 }, { x: 20, z: -20 },
      { x: -20, z: 20 }, { x: 20, z: 20 },
      { x: -36, z: 0 }, { x: 36, z: 0 }
    ] : [
      { x: -4.5, z: -4.5 }, { x: 4.5, z: -4.5 },
      { x: -4.5, z: 4.5 }, { x: 4.5, z: 4.5 },
      { x: -20, z: -20 }, { x: 20, z: -20 },
      { x: -20, z: 20 }, { x: 20, z: 20 },
      { x: 0, z: -36 }, { x: 0, z: 36 },
      { x: -36, z: 0 }, { x: 36, z: 0 },
      { x: -42, z: -24 }, { x: 42, z: 24 }
    ];

    for (const p of boxPositions) {
      this.boxes.push(new LootBox3D(this, p.x, p.z));
    }
  }

  createStreetLamp(x, z) {
    const group = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 7.2, 8), poleMat);
    pole.position.y = 3.6;
    pole.castShadow = true;
    group.add(pole);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    bulb.position.y = 7.4;
    group.add(bulb);

    const haloFloor = new THREE.Mesh(
      new THREE.CircleGeometry(4.5, 20),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.08, depthWrite: false })
    );
    haloFloor.rotation.x = -Math.PI / 2;
    haloFloor.position.y = 0.04;
    group.add(haloFloor);

    group.position.set(x, 0, z);
    group.userData.isDynamic = true;
    this.scene.add(group);
  }

  createWall(x, z, w, d, h, variant = 'red', isGarage = false, repeatX = null, repeatY = 1) {
    const group = new THREE.Group();
    const rx = repeatX || Math.max(1, Math.round(Math.max(w, d) / 7));
    const brickTex = TextureFactory.createBrickTexture(variant, rx, repeatY);
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({
      map: brickTex,
      roughness: 0.8,
      metalness: 0.1
    });
    const bodyMesh = new THREE.Mesh(geo, mat);
    bodyMesh.position.set(0, h / 2, 0);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    const topGeo = new THREE.BoxGeometry(w + 0.6, 0.45, d + 0.6);
    const topMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.6 });
    const topMesh = new THREE.Mesh(topGeo, topMat);
    topMesh.position.set(0, h + 0.225, 0);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    group.add(topMesh);

    if (isGarage) {
      const doorTex = TextureFactory.createGarageDoorTexture();
      const doorGeo = new THREE.PlaneGeometry(w * 0.72, h * 0.75);
      const doorMat = new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.5, metalness: 0.6 });

      const doorFront = new THREE.Mesh(doorGeo, doorMat);
      doorFront.position.set(0, (h * 0.75) / 2, d / 2 + 0.05);
      group.add(doorFront);

      const lampArm = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 1.4, 8),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8 })
      );
      lampArm.rotation.z = Math.PI * 0.35;
      lampArm.position.set(w / 2 - 0.2, h - 0.2, d / 2 + 0.4);
      group.add(lampArm);

      const lampHead = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.4, 0.5),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.6 })
      );
      lampHead.position.set(w / 2 + 0.5, h + 0.3, d / 2 + 0.4);
      group.add(lampHead);
    }

    group.position.set(x, 0, z);
    group.userData.isDynamic = true;
    this.scene.add(group);

    this.walls.push({ x, z, w: w + 0.5, d: d + 0.5, mesh: group });
  }

  createBush(x, z, radius) {
    const group = new THREE.Group();
    const count = 8;
    const bushMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      roughness: 0.85,
      metalness: 0.05,
      transparent: true,
      opacity: 0.88
    });
    const highlightMat = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      roughness: 0.85,
      transparent: true,
      opacity: 0.88
    });

    for (let i = 0; i < count; i++) {
      const r = 0.85 + (i % 3) * 0.18;
      const sphereGeo = new THREE.SphereGeometry(r, 8, 7);
      const sphere = new THREE.Mesh(sphereGeo, (i % 2 === 0) ? bushMat : highlightMat);
      sphere.scale.set(1.2, 0.65, 1.2);

      const angle = (i / count) * Math.PI * 2;
      const dist = (radius * 0.42) * ((i % 3 + 1) / 3);
      sphere.position.set(Math.sin(angle) * dist, r * 0.55, Math.cos(angle) * dist);
      sphere.castShadow = true;
      group.add(sphere);
    }

    const flowerGeo = new THREE.SphereGeometry(0.16, 5, 5);
    const flowerMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let j = 0; j < 3; j++) {
      const fl = new THREE.Mesh(flowerGeo, flowerMat);
      fl.position.set((j - 1) * 0.75, 1.2, (j % 2 === 0 ? 0.5 : -0.5));
      group.add(fl);
    }

    group.position.set(x, 0, z);
    group.userData.isDynamic = true;
    this.scene.add(group);

    this.bushes.push({ x, z, r: radius, group });
  }

  // =========================================================
  // ЭФФЕКТЫ, ИСКРЫ, УДАРНЫЕ ВОЛНЫ И ВЗРЫВЫ (БЕЗ УТЕЧЕК ТАЙМЕРОВ)
  // =========================================================
  spawnShockwaveRing(pos, maxRadius, colorHex, duration = 0.35) {
    const geo = new THREE.RingGeometry(0.4, 0.85, 32);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, 0.18, pos.z);
    mesh.userData.isDynamic = true;
    this.scene.add(mesh);

    this.activeEffects.push({
      mesh,
      age: 0,
      duration,
      onUpdate: (p) => {
        const s = 1 + p * (maxRadius / 0.6);
        mesh.scale.set(s, s, 1);
        mat.opacity = 0.9 * (1 - p);
      }
    });
  }

  createSparks(pos, colorHex = 0xfacc15, count = 8) {
    for (let i = 0; i < count; i++) {
      this.particles.push(new Particle3D(this, pos.x, pos.y, pos.z, colorHex, 0.28));
    }
  }

  createPoisonParticles(pos) {
    for (let i = 0; i < 4; i++) {
      this.particles.push(new Particle3D(this, pos.x, pos.y, pos.z, 0x10b981, 0.35));
    }
  }

  createSteamParticles(pos) {
    for (let i = 0; i < 5; i++) {
      this.particles.push(new Particle3D(this, pos.x, pos.y + 0.4, pos.z, 0x06b6d4, 0.45));
    }
  }

  createSlashEffect(pos, angle, colorHex = 0xf59e0b) {
    for (let i = -3; i <= 3; i++) {
      const a = angle + i * 0.25;
      const dist = 4.2;
      const sx = pos.x + Math.sin(a) * dist;
      const sz = pos.z + Math.cos(a) * dist;
      this.particles.push(new Particle3D(this, sx, 1.2, sz, colorHex, 0.38));
    }

    // 3D полумесяц рубящего удара
    const arcGeo = new THREE.RingGeometry(2.6, 5.2, 20, 1, -1.1, 2.2);
    const arcMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false
    });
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
        arcMat.opacity = 0.85 * (1 - p);
      }
    });
  }

  createChainLightning(posA, posB) {
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = posA.x + (posB.x - posA.x) * t + (Math.random() - 0.5) * 0.8;
      const py = 1.2 + (Math.random() - 0.5) * 0.6;
      const pz = posA.z + (posB.z - posA.z) * t + (Math.random() - 0.5) * 0.8;
      this.particles.push(new Particle3D(this, px, py, pz, 0x6366f1, 0.25));
    }
  }

  createExplosion(pos, damage, owner, radius = 4.8) {
    if (window.sound) window.sound.playBoxBreak();

    if (this.player && pos.distanceTo(this.player.mesh.position) < 35) {
      this.addScreenShake(0.45);
    }

    const colors = [0xef4444, 0xfacc15, 0xf97316, 0x38bdf8, 0xffffff];
    for (let i = 0; i < 20; i++) {
      const c = colors[i % colors.length];
      this.particles.push(new Particle3D(this, pos.x, pos.y, pos.z, c, 0.42));
    }

    const sphereGeo = new THREE.SphereGeometry(radius * 0.72, 14, 14);
    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.85
    });
    const blastMesh = new THREE.Mesh(sphereGeo, sphereMat);
    blastMesh.position.copy(pos);
    blastMesh.userData.isDynamic = true;
    this.scene.add(blastMesh);

    this.activeEffects.push({
      mesh: blastMesh,
      age: 0,
      duration: 0.24,
      onUpdate: (p) => {
        const s = 1 + p * 1.1;
        blastMesh.scale.set(s, s, s);
        sphereMat.opacity = 0.85 * (1 - p);
      }
    });

    this.spawnShockwaveRing(pos, radius * 1.1, 0xf97316, 0.28);

    const allLiving = [this.player, ...this.bots].filter(e => e && !e.isDead);
    for (const ent of allLiving) {
      if (owner && this.gameMode === 'gemgrab' && ent.team === owner.team && ent !== owner) continue;
      if (ent === owner) continue;
      const dist = pos.distanceTo(ent.mesh.position);
      if (dist <= radius + ent.radius) {
        const falloff = 1.0 - (dist / (radius + ent.radius)) * 0.45;
        const finalDmg = Math.round(damage * Math.max(0.55, falloff));
        ent.takeDamage(finalDmg, owner, 'взрыв');
        if (owner && owner.chargeSuper) owner.chargeSuper(1);
      }
    }

    for (const box of this.boxes) {
      if (!box.isBroken && pos.distanceTo(box.mesh.position) <= radius + box.radius) {
        box.takeDamage(damage, owner);
      }
    }
  }

  // =========================================================
  // ГЛАВНЫЙ ИГРОВОЙ ЦИКЛ ОБНОВЛЕНИЯ
  // =========================================================
  animate() {
    if (!this.isRunning) return;

    try {
      const now = performance.now();
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;

      if (!this.isPaused) {
        const dt = Math.min(rawDt, 0.08);
        this.update(dt);
      }
      this.render();
    } catch (err) {
      console.error('Error in game loop:', err);
    }

    requestAnimationFrame(() => this.animate());
  }

  update(dt) {
    // 0. Анимация активных визуальных эффектов (без setInterval!)
    for (let i = this.activeEffects.length - 1; i >= 0; i--) {
      const fx = this.activeEffects[i];
      fx.age += dt;
      const progress = Math.min(1, fx.age / fx.duration);
      fx.onUpdate(progress);
      if (fx.age >= fx.duration) {
        if (fx.mesh && fx.mesh.parent) fx.mesh.parent.remove(fx.mesh);
        this.activeEffects.splice(i, 1);
      }
    }

    // 1. Логика режимов игры
    if (this.gameMode === 'showdown') {
      if (this.poisonGas.radius > this.poisonGas.minRadius) {
        this.poisonGas.radius -= this.poisonGas.shrinkSpeed * dt;
        const scale = this.poisonGas.radius / 95;

        if (this.poisonGas.mesh) {
          this.poisonGas.mesh.scale.set(scale, 1, scale);
          this.poisonGas.mesh.rotation.y += dt * 0.12;
        }
        if (this.poisonGas.groundRing) {
          this.poisonGas.groundRing.scale.set(scale, scale, 1);
          this.poisonGas.groundRing.rotation.z += dt * 0.22;
        }
        if (this.poisonGas.outerFloor) {
          this.poisonGas.outerFloor.scale.set(scale, scale, 1);
          this.poisonGas.outerFloor.material.opacity = 0.52 + Math.sin(performance.now() * 0.005) * 0.12;
        }
        if (this.poisonGas.rim) {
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
        // Позволяем импульсу отталкивания отработать плавно
      } else if (len > 0 && this.player.stunTimer <= 0 && this.player.rootTimer <= 0) {
        let curSpeed = this.player.speed;
        if (this.player.stealthTimer > 0) curSpeed *= 1.35;
        if (this.player.steamAuraTimer > 0) curSpeed *= 1.4;
        if (this.player.slowTimer > 0) curSpeed *= 0.7;

        this.player.vx = (mx / len) * curSpeed;
        this.player.vz = (mz / len) * curSpeed;
        if (!this.input.isAiming && !this.isMouseDown && !this.hasMouseMoved) {
          this.player.mesh.rotation.y = Math.atan2(mx, mz);
        }
      } else {
        this.player.vx = 0;
        this.player.vz = 0;
      }

      // Прицеливание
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

      // Непрерывная стрельба при зажатой левой кнопке мыши
      if (this.isMouseDown && this.player.ammo >= 1 && this.player.fireCooldown <= 0) {
        this.player.fire(this.player.mesh.rotation.y);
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

    // 4. Ящики (update + возрождение в Блице)
    for (const box of this.boxes) {
      if (!box.isBroken) box.update(dt);
    }

    // 5. Урон от ядовитого смога (в Showdown)
    const allLiving = [this.player, ...this.bots].filter(e => e && !e.isDead);
    if (this.gameMode === 'showdown') {
      for (const ent of allLiving) {
        const dist = Math.hypot(ent.mesh.position.x, ent.mesh.position.z);
        if (dist > this.poisonGas.radius) {
          ent.smokeTickTimer = (ent.smokeTickTimer || 0) + dt;
          if (ent.smokeTickTimer >= 0.8) {
            ent.smokeTickTimer = 0;
            ent.takeDamage(350, null, 'дым');
            this.createPoisonParticles(ent.mesh.position);
          }
        } else {
          ent.smokeTickTimer = 0;
        }
      }
    }

    // 6. Наземные ловушки-шипы
    for (let i = this.traps.length - 1; i >= 0; i--) {
      const trap = this.traps[i];
      trap.update(dt);

      let triggered = false;
      for (const ent of allLiving) {
        if (ent !== trap.owner && (!trap.owner || this.gameMode !== 'gemgrab' || ent.team !== trap.owner.team)) {
          if (ent.mesh.position.distanceTo(trap.mesh.position) < trap.radius + ent.radius) {
            ent.takeDamage(trap.damage, trap.owner, 'капкан с шипами');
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
          const d = ent.mesh.position.distanceTo(zone.mesh.position);
          if (d <= zone.radius) {
            const isAlly = (ent === zone.owner) || (zone.owner && this.gameMode === 'gemgrab' && ent.team === zone.owner.team);
            if (isAlly) {
              const healAmt = Math.round(225 * (zone.owner ? zone.owner.powerMult : 1));
              ent.hp = Math.min(ent.maxHp, ent.hp + healAmt);
              this.floatingLabels.push(new FloatingLabel3D(this, ent.mesh.position, `+${healAmt}`, '#22c55e'));
              this.createPoisonParticles(ent.mesh.position);
            } else {
              const zoneDmg = Math.round(110 * (zone.owner ? zone.owner.powerMult : 1));
              ent.takeDamage(zoneDmg, zone.owner, 'панацея');
              ent.slowTimer = 0.6;
            }
          }
        }
      }

      if (zone.isExpired) {
        zone.destroy();
        this.zones.splice(i, 1);
      }
    }

    // 8. Снаряды
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.update(dt);

      let hitWall = false;
      let hitWallObj = null;
      const canHitWall = !(p.isLob && p.mesh.position.y > 1.8);

      if (canHitWall) {
        for (const w of this.walls) {
          if (Math.abs(p.mesh.position.x - w.x) < w.w / 2 && Math.abs(p.mesh.position.z - w.z) < w.d / 2) {
            hitWall = true;
            hitWallObj = w;
            break;
          }
        }
      }

      if (hitWall && p.bouncesLeft > 0 && hitWallObj) {
        const overlapX = (hitWallObj.w / 2) - Math.abs(p.mesh.position.x - hitWallObj.x);
        const overlapZ = (hitWallObj.d / 2) - Math.abs(p.mesh.position.z - hitWallObj.z);
        if (overlapX < overlapZ) p.dirX = -p.dirX;
        else p.dirZ = -p.dirZ;
        p.bouncesLeft--;
        p.damage = Math.round(p.damage * 1.15);
        p.range += 12;
        this.createSparks(p.mesh.position, 0xec4899, 6);
        if (window.sound) window.sound.playShoot('ricochet', 0.55);
        continue;
      }

      if (hitWall || p.distanceTraveled >= p.range) {
        if (p.isRocket || p.isLob) {
          this.createExplosion(p.mesh.position, p.damage, p.owner, p.isLob ? 4.4 : 4.8);
        } else if (p.isSteam) {
          this.createSteamParticles(p.mesh.position);
        } else {
          this.createSparks(p.mesh.position, p.color);
        }
        p.destroy();
        this.projectiles.splice(i, 1);
        continue;
      }

      let hitTarget = false;
      for (const box of this.boxes) {
        if (!box.isBroken && p.mesh.position.distanceTo(box.mesh.position) < box.radius + p.radius) {
          if (p.isRocket || p.isLob) {
            this.createExplosion(p.mesh.position, p.damage, p.owner);
          } else {
            box.takeDamage(p.damage, p.owner);
            this.createSparks(p.mesh.position, 0xf59e0b);
            if (p.owner === this.player && window.sound) window.sound.playHit();
          }
          hitTarget = true;
          break;
        }
      }

      if (hitTarget) {
        p.destroy();
        this.projectiles.splice(i, 1);
        continue;
      }

      for (const target of allLiving) {
        if (target === p.owner) continue;
        if (p.owner && this.gameMode === 'gemgrab' && target.team === p.owner.team) continue;
        if (p.mesh.position.distanceTo(target.mesh.position) < target.radius + p.radius) {
          if (p.isRocket || p.isLob) {
            this.createExplosion(p.mesh.position, p.damage, p.owner);
          } else {
            target.takeDamage(p.damage, p.owner);
            if (p.owner && p.owner.chargeSuper) {
              p.owner.chargeSuper(this.gameMode === 'blitz' ? 1.5 : 1);
            }
            this.createSparks(p.mesh.position, 0xef4444);
            if (p.owner === this.player && window.sound) window.sound.playHit();

            if (p.isPoison) {
              target.applyPoison(3, Math.round(160 * (p.owner ? p.owner.powerMult : 1)));
            }
            if (p.isChain) {
              this.triggerChainShock(target, p.owner, p.damage);
            }
          }
          hitTarget = true;
          break;
        }
      }

      if (hitTarget) {
        p.destroy();
        this.projectiles.splice(i, 1);
      }
    }

    // 9. Подбор звезд (хабара)
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pickup = this.pickups[i];
      pickup.update(dt);

      for (const ent of allLiving) {
        if (ent.mesh.position.distanceTo(pickup.mesh.position) < ent.radius + 1.3) {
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

    // 10. Подбор кристаллов Малины (в режиме 3v3 Gem Grab)
    for (let i = this.gems.length - 1; i >= 0; i--) {
      const gem = this.gems[i];
      gem.update(dt);

      for (const ent of allLiving) {
        if (ent.mesh.position.distanceTo(gem.mesh.position) < ent.radius + 1.4) {
          ent.carriedGems++;
          ent.updateBillboard();
          if (ent === this.player) {
            this.matchStats.gemsCollected++;
            if (window.sound) window.sound.playGemPickup();
          }
          this.floatingLabels.push(new FloatingLabel3D(this, ent.mesh.position, '+1 💎', '#d946ef'));
          this.createSparks(gem.mesh.position, 0xd946ef, 10);
          gem.destroy();
          this.gems.splice(i, 1);
          break;
        }
      }
    }

    // 11. Всплывающий текст урона и частицы
    for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
      const lbl = this.floatingLabels[i];
      lbl.update(dt);
      if (lbl.life <= 0) {
        lbl.destroy();
        this.floatingLabels.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const part = this.particles[i];
      part.update(dt);
      if (part.life <= 0) {
        part.destroy();
        this.particles.splice(i, 1);
      }
    }

    // 12. Прицельный индикатор, камера, теневой свет и тряска экрана
    this.updateAimIndicator();

    let camFocusX = 0;
    let camFocusZ = 0;
    if (this.player && !this.player.isDead) {
      camFocusX = this.player.mesh.position.x;
      camFocusZ = this.player.mesh.position.z;
    } else if (this.bots.length > 0) {
      const aliveBot = this.bots.find(b => !b.isDead);
      if (aliveBot) {
        camFocusX = aliveBot.mesh.position.x;
        camFocusZ = aliveBot.mesh.position.z;
      }
    }

    const desiredPos = new THREE.Vector3(camFocusX, 0, camFocusZ).add(this.cameraOffset);
    this.camera.position.lerp(desiredPos, 0.1);

    let shakeX = 0;
    let shakeZ = 0;
    if (this.shakeIntensity > 0.01) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeZ = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.pow(0.03, dt);
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.position.x += shakeX;
    this.camera.position.z += shakeZ;
    this.camera.lookAt(camFocusX, 1.2, camFocusZ);

    // Сдвигаем теневую камеру солнца за игроком, чтобы тени были чёткими по всей арене
    if (this.sunLight) {
      this.sunLight.position.set(camFocusX + 28, 55, camFocusZ + 35);
      this.sunLight.target.position.set(camFocusX, 0, camFocusZ);
    }

    // 13. Обновление HUD, Миникарты и проверка победы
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
        if (this.player && this.player.isDead && !this.isGameOver) {
          this.isGameOver = true;
          setTimeout(() => {
            if (window.ui && typeof window.ui.showGameOver === 'function') {
              window.ui.showGameOver(false, livingCount + 1, this.player, this.matchStats);
            }
          }, 1100);
        } else if (this.player && !this.player.isDead && livingCount === 1 && !this.isGameOver) {
          this.isGameOver = true;
          setTimeout(() => {
            if (window.ui && typeof window.ui.showGameOver === 'function') {
              window.ui.showGameOver(true, 1, this.player, this.matchStats);
            }
          }, 950);
        }
      }
    }
  }

  updateGemGrabMode(dt) {
    // 1. Шахта кристаллов в центре карты
    if (this.modeState.gemMineRing) {
      this.modeState.gemMineRing.rotation.z += dt * 1.4;
    }
    this.modeState.gemMineTimer -= dt;
    if (this.modeState.gemMineTimer <= 0 && this.gems.length < 18) {
      this.modeState.gemMineTimer = 3.6;
      const a = Math.random() * Math.PI * 2;
      const r = 1.2 + Math.random() * 2.2;
      const gx = Math.sin(a) * r;
      const gz = Math.cos(a) * r;
      this.gems.push(new CrystalGem3D(this, gx, gz));
      this.spawnShockwaveRing(new THREE.Vector3(0, 0.2, 0), 5.0, 0xd946ef, 0.45);
    }

    // 2. Считаем суммарное количество кристаллов у живых бойцов каждой команды
    const allLiving = [this.player, ...this.bots].filter(e => e && !e.isDead);
    let blue = 0;
    let red = 0;
    for (const ent of allLiving) {
      if (ent.team === 1) blue += ent.carriedGems;
      else if (ent.team === 2) red += ent.carriedGems;
    }
    this.modeState.blueGems = blue;
    this.modeState.redGems = red;

    // 3. Проверка 10+ кристаллов и обратный отсчёт
    let leadingTeam = 0;
    if (blue >= 10 && blue > red) leadingTeam = 1;
    else if (red >= 10 && red > blue) leadingTeam = 2;

    if (leadingTeam > 0) {
      if (this.modeState.countdownTeam !== leadingTeam) {
        this.modeState.countdownTeam = leadingTeam;
        this.modeState.countdownTimer = 10.0;
        if (window.sound) window.sound.playCountdown(false);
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
          setTimeout(() => {
            if (window.ui && typeof window.ui.showGameOver === 'function') {
              window.ui.showGameOver(isWin, isWin ? 1 : 2, this.player, this.matchStats);
            }
          }, 600);
        }
      }
    } else {
      this.modeState.countdownTeam = 0;
      this.modeState.countdownTimer = 10.0;
    }
  }

  updateBlitzMode(dt) {
    this.modeState.blitzTimer = Math.max(0, this.modeState.blitzTimer - dt);

    // Возрождение сломанных ящиков каждые 10 секунд
    this.respawnCrateTimer += dt;
    if (this.respawnCrateTimer >= 10.0) {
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
      setTimeout(() => {
        if (window.ui && typeof window.ui.showGameOver === 'function') {
          window.ui.showGameOver(isWin, rank, this.player, this.matchStats);
        }
      }, 600);
    }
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
      e && !e.isDead && e !== owner && e !== firstTarget &&
      (!owner || this.gameMode !== 'gemgrab' || e.team !== owner.team)
    );
    if (allLiving.length === 0) return;

    const mult = owner ? owner.powerMult : 1;
    let secondTarget = null;
    let minD2 = 10.5;
    for (const t of allLiving) {
      const d = firstTarget.mesh.position.distanceTo(t.mesh.position);
      if (d < minD2) {
        minD2 = d;
        secondTarget = t;
      }
    }

    if (secondTarget) {
      this.createChainLightning(firstTarget.mesh.position, secondTarget.mesh.position);
      secondTarget.takeDamage(Math.round(700 * mult), owner, 'цепной импульс');

      const remaining = allLiving.filter(e => e !== secondTarget);
      let thirdTarget = null;
      let minD3 = 8.5;
      for (const t of remaining) {
        const d = secondTarget.mesh.position.distanceTo(t.mesh.position);
        if (d < minD3) {
          minD3 = d;
          thirdTarget = t;
        }
      }

      if (thirdTarget) {
        this.createChainLightning(secondTarget.mesh.position, thirdTarget.mesh.position);
        thirdTarget.takeDamage(Math.round(500 * mult), owner, 'цепной импульс');
      }
    }
  }

  updateEntity(ent, dt) {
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

    ent.isInBush = false;
    for (const bush of this.bushes) {
      if (Math.hypot(ent.mesh.position.x - bush.x, ent.mesh.position.z - bush.z) < bush.r) {
        ent.isInBush = true;
        break;
      }
    }

    ent.update(dt, this.camera);
  }

  // Направление движения бота с обходом стен (Wall Steering)
  steerBotMove(bot, desiredAngle, speedMult = 1.0) {
    const checkDist = 3.2;
    const anglesToTry = [0, 0.65, -0.65, 1.25, -1.25, Math.PI];
    for (const offset of anglesToTry) {
      const a = desiredAngle + offset;
      const testX = bot.mesh.position.x + Math.sin(a) * checkDist;
      const testZ = bot.mesh.position.z + Math.cos(a) * checkDist;
      if (!this.isPointBlocked(testX, testZ, bot.radius)) {
        bot.vx = Math.sin(a) * bot.speed * speedMult;
        bot.vz = Math.cos(a) * bot.speed * speedMult;
        return;
      }
    }
    bot.vx = Math.sin(desiredAngle) * bot.speed * speedMult;
    bot.vz = Math.cos(desiredAngle) * bot.speed * speedMult;
  }

  updateBotAI(bot, dt) {
    bot.aiDecisionTimer = (bot.aiDecisionTimer || 0) + dt;

    if (bot.stunTimer > 0 || bot.rootTimer > 0 || bot.knockbackTimer > 0) {
      if (bot.knockbackTimer <= 0) {
        bot.vx = 0;
        bot.vz = 0;
      }
      return;
    }

    if (bot.aiDecisionTimer > 0.3) {
      bot.aiDecisionTimer = 0;

      // 1. В Showdown убегаем от ядовитого дыма
      if (this.gameMode === 'showdown') {
        const distFromCenter = Math.hypot(bot.mesh.position.x, bot.mesh.position.z);
        if (distFromCenter > this.poisonGas.radius - 9) {
          const angle = Math.atan2(-bot.mesh.position.x, -bot.mesh.position.z);
          this.steerBotMove(bot, angle, 1.0);
          bot.mesh.rotation.y = angle;
          return;
        }
      }

      // 2. Поиск врагов (с учётом команды в Gem Grab)
      let target = null;
      let targetDist = 999;
      const allEnemies = [this.player, ...this.bots].filter(e =>
        e && !e.isDead && e !== bot && (this.gameMode !== 'gemgrab' || e.team !== bot.team)
      );

      for (const t of allEnemies) {
        if (t.stealthTimer > 0) continue;
        if (t.isInBush && t.poisonTicks <= 0 && t.revealTimer <= 0 && bot.mesh.position.distanceTo(t.mesh.position) > 8.5) continue;
        const d = bot.mesh.position.distanceTo(t.mesh.position);
        if (d < targetDist) {
          targetDist = d;
          target = t;
        }
      }

      // 3. Если в Gem Grab у бота много кристаллов и мало HP — отступает к своей базе!
      if (this.gameMode === 'gemgrab' && (bot.carriedGems >= 5 || (bot.carriedGems >= 3 && bot.hp < bot.maxHp * 0.45))) {
        const baseZ = bot.team === 1 ? 52 : -52;
        const distBase = Math.hypot(bot.mesh.position.x, bot.mesh.position.z - baseZ);
        if (distBase > 10) {
          const retAngle = Math.atan2(-bot.mesh.position.x, baseZ - bot.mesh.position.z);
          this.steerBotMove(bot, retAngle, 1.0);
          bot.mesh.rotation.y = retAngle;
          if (target && targetDist < bot.bulletRange && bot.ammo >= 1 && bot.silenceTimer <= 0) {
            const aim = Math.atan2(target.mesh.position.x - bot.mesh.position.x, target.mesh.position.z - bot.mesh.position.z);
            bot.fire(aim);
          }
          return;
        }
      }

      // 4. Отступление при критическом HP
      if (bot.hp < bot.maxHp * 0.3 && target && targetDist < 18) {
        const angle = Math.atan2(bot.mesh.position.x - target.mesh.position.x, bot.mesh.position.z - target.mesh.position.z);
        this.steerBotMove(bot, angle, 1.0);
        bot.mesh.rotation.y = angle;
        return;
      }

      // 5. Подбор ближайших кристаллов (в Gem Grab) или Звёзд силы (везде)
      let nearestLoot = null;
      let lootDist = 22;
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

      if (nearestLoot && (!target || lootDist < targetDist * 0.75)) {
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

      // 7. Боевой ИИ
      if (target && targetDist < bot.bulletRange + 5) {
        const dx = target.mesh.position.x - bot.mesh.position.x;
        const dz = target.mesh.position.z - bot.mesh.position.z;
        const aim = Math.atan2(dx, dz);
        bot.mesh.rotation.y = aim;

        const bypassWalls = (bot.config.attackType === 'lob' || bot.config.attackType === 'ricochet');
        const hasLOS = bypassWalls || this.hasLineOfSight(bot.mesh.position, target.mesh.position);

        if (hasLOS && bot.silenceTimer <= 0) {
          if (bot.isSuperReady) {
            bot.castSuper(aim);
          } else if (bot.ammo >= 1 && bot.fireCooldown <= 0) {
            bot.fire(aim);
          }
        }

        if (!hasLOS) {
          this.steerBotMove(bot, aim, 0.95);
        } else if (bot.config.role === 'Тяжеловес' || bot.config.role === 'Разрушитель') {
          this.steerBotMove(bot, aim, 1.0);
        } else if (targetDist < 9.5) {
          this.steerBotMove(bot, aim + Math.PI, 0.95);
        } else {
          // Стрейф в сторону для уклонения!
          const strafeSign = (Math.floor(performance.now() / 1600) % 2 === 0) ? 1 : -1;
          this.steerBotMove(bot, aim + strafeSign * 0.9, 0.72);
        }
      } else if (nearestBox && boxDist < 26) {
        const dx = nearestBox.mesh.position.x - bot.mesh.position.x;
        const dz = nearestBox.mesh.position.z - bot.mesh.position.z;
        const aim = Math.atan2(dx, dz);
        bot.mesh.rotation.y = aim;

        if (boxDist < bot.bulletRange && bot.ammo >= 1 && bot.fireCooldown <= 0 && bot.silenceTimer <= 0) {
          if (this.hasLineOfSight(bot.mesh.position, nearestBox.mesh.position) || bot.config.attackType === 'lob') {
            bot.fire(aim);
          }
        }
        if (boxDist > 4) {
          this.steerBotMove(bot, aim, 1.0);
        } else {
          bot.vx = 0;
          bot.vz = 0;
        }
      } else if (this.gameMode === 'gemgrab') {
        // В Gem Grab двигаемся контролировать центр карты!
        const cx = (Math.random() - 0.5) * 14 - bot.mesh.position.x;
        const cz = (Math.random() - 0.5) * 14 - bot.mesh.position.z;
        const angle = Math.atan2(cx, cz);
        this.steerBotMove(bot, angle, 0.85);
        bot.mesh.rotation.y = angle;
      } else {
        // Патрулирование по центру/арене
        if (Math.random() < 0.28) {
          const rAngle = Math.random() * Math.PI * 2;
          this.steerBotMove(bot, rAngle, 0.55);
          bot.mesh.rotation.y = rAngle;
        }
      }
    }
  }

  // =========================================================
  // ТАКТИЧЕСКАЯ МИНИКАРТА (РАДАР РАЙОНА)
  // =========================================================
  drawMinimap() {
    const canvas = document.getElementById('minimapCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    const mapSpan = 190;
    const toMap = (val) => ((val + mapSpan / 2) / mapSpan) * size;

    ctx.clearRect(0, 0, size, size);

    // Фон миникарты
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, size, size);

    // Опасный дым (Showdown)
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

    // Кусты
    ctx.fillStyle = 'rgba(34, 197, 94, 0.45)';
    for (const b of this.bushes) {
      ctx.beginPath();
      ctx.arc(toMap(b.x), toMap(b.z), Math.max(2, (b.r / mapSpan) * size), 0, Math.PI * 2);
      ctx.fill();
    }

    // Стены (кроме внешних периметральных)
    ctx.fillStyle = '#64748b';
    for (const w of this.walls) {
      if (w.w > 100 || w.d > 100) continue;
      const rx = toMap(w.x - w.w / 2);
      const rz = toMap(w.z - w.d / 2);
      const rw = Math.max(2, (w.w / mapSpan) * size);
      const rd = Math.max(2, (w.d / mapSpan) * size);
      ctx.fillRect(rx, rz, rw, rd);
    }

    // Несломанные ящики
    ctx.fillStyle = '#d97706';
    for (const box of this.boxes) {
      if (!box.isBroken) {
        ctx.fillRect(toMap(box.mesh.position.x) - 1.5, toMap(box.mesh.position.z) - 1.5, 3, 3);
      }
    }

    // Звезды и кристаллы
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

    // Видимые бойцы
    for (const bot of this.bots) {
      if (bot.isDead) continue;
      if (bot.isHiddenFromPlayer) continue;
      ctx.fillStyle = (this.gameMode === 'gemgrab' && bot.team === 1) ? '#38bdf8' : '#ef4444';
      ctx.beginPath();
      ctx.arc(toMap(bot.mesh.position.x), toMap(bot.mesh.position.z), 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Игрок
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
  constructor(engine, x, z, config, isBot = false, name = 'Чувачок', team = 0) {
    this.engine = engine;
    this.config = config;
    this.isBot = isBot;
    this.name = name;
    this.team = team;
    this.radius = 1.35;

    let level = 1;
    if (!isBot && window.ui && window.ui.state) {
      level = window.ui.state.getBrawlerLevel(config.id);
    } else if (isBot && window.ui && window.ui.state) {
      // Боты слегка адаптируются к уровню игрока для интересной конкуренции
      const playerLvl = window.ui.state.getBrawlerLevel(window.ui.selectedBrawlerKey || 'kolyan');
      level = Math.max(1, Math.min(11, playerLvl - 1 + Math.floor(Math.random() * 2)));
    }

    const st = getBrawlerStatsAtLevel(config.id, level);
    this.level = level;
    this.powerMult = st ? st.mult : 1;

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

    this.stunTimer = 0;
    this.silenceTimer = 0;
    this.rootTimer = 0;
    this.slowTimer = 0;
    this.poisonTicks = 0;
    this.poisonDmg = 0;
    this.poisonInterval = 0;
    this.steamAuraTimer = 0;

    this.mesh = BrawlerModelBuilder.create(config.id);
    this.mesh.position.set(x, 0, z);
    this.mesh.userData.isDynamic = true;

    // Кольцо команды / игрока под ногами
    const ringColor = !isBot ? 0x22c55e : ((engine.gameMode === 'gemgrab' && team === 1) ? 0x38bdf8 : 0xef4444);
    const feetRing = new THREE.Mesh(
      new THREE.RingGeometry(1.38, 1.62, 24),
      new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: !isBot ? 0.85 : 0.65 })
    );
    feetRing.rotation.x = -Math.PI / 2;
    feetRing.position.y = 0.06;
    this.feetRing = feetRing;
    this.mesh.add(feetRing);

    // Сфера неуязвимости (спавн-щит)
    const shieldGeo = new THREE.SphereGeometry(1.9, 16, 14);
    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      wireframe: true
    });
    this.shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
    this.shieldMesh.position.y = 1.25;
    this.shieldMesh.visible = false;
    this.mesh.add(this.shieldMesh);

    engine.scene.add(this.mesh);
    this.createBillboard();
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
    this.shieldTimer = 2.5;
    this.mesh.position.set(x, 0, z);
    this.mesh.visible = true;
    this.engine.scene.add(this.mesh);
    this.updateBillboard();
    this.engine.spawnShockwaveRing(this.mesh.position, 4.0, 0x38bdf8, 0.35);
  }

  createBillboard() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    this.bbCanvas = canvas;
    this.bbCtx = canvas.getContext('2d');
    this.bbTex = new THREE.CanvasTexture(canvas);

    const mat = new THREE.SpriteMaterial({ map: this.bbTex, depthTest: false });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.scale.set(8.8, 4.4, 1);
    this.sprite.position.set(0, 4.3, 0);
    this.mesh.add(this.sprite);
    this.updateBillboard();
  }

  updateBillboard() {
    const ctx = this.bbCtx;
    ctx.clearRect(0, 0, 512, 256);

    // 1. Имя персонажа и статус-эффекты
    let statusIcon = '';
    if (this.stunTimer > 0) statusIcon = ' 💫 СТАН';
    else if (this.silenceTimer > 0) statusIcon = ' 🤐 ГЛУШИЛКА';
    else if (this.rootTimer > 0) statusIcon = ' 🪤 КАПКАН';
    else if (this.poisonTicks > 0) statusIcon = ' ☠️ ЯД';

    ctx.font = '900 26px "Russo One", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#020617';
    ctx.lineWidth = 6;
    ctx.strokeText(`${this.name}${statusIcon}`, 256, 26);
    ctx.fillText(`${this.name}${statusIcon}`, 256, 26);

    // 2. Значок Звезд Силы (или Кристаллов Малины в 3v3)
    const isGemMode = this.engine && this.engine.gameMode === 'gemgrab';
    const stars = isGemMode ? (this.carriedGems || 0) : (this.powerCubes || 0);
    const badgeW = 200;
    const badgeH = 62;
    const badgeX = 256 - badgeW / 2;
    const badgeY = 44;
    const badgeRadius = 31;

    ctx.save();
    if (stars > 0) {
      ctx.shadowColor = isGemMode ? 'rgba(217, 70, 239, 0.85)' : 'rgba(250, 204, 21, 0.85)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 2;
    } else {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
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

    // Иконка звезды или кристалла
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

    // 3. Полоса здоровья (HP BAR)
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

    // 4. Полоски патронов прямо под HP (для игрока!)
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
    this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, '💫 СТАН!', '#facc15'));
  }

  applySilence(duration) {
    this.silenceTimer = Math.max(this.silenceTimer, duration);
    this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, '🔇 ГЛУШИЛКА!', '#6366f1'));
  }

  applyRoot(duration) {
    this.rootTimer = Math.max(this.rootTimer, duration);
    this.vx = 0;
    this.vz = 0;
    this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, '🪤 КАПКАН!', '#84cc16'));
  }

  applyPoison(ticks, dmgPerTick) {
    this.poisonTicks = ticks;
    this.poisonDmg = dmgPerTick;
    this.poisonInterval = 0;
    this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, '☣️ ЯД!', '#10b981'));
  }

  chargeSuper(amount = 1) {
    if (this.isSuperReady) return;
    this.superPoints += amount;
    if (this.superPoints >= this.superRequirement) {
      this.isSuperReady = true;
      if (!this.isBot && window.sound) window.sound.playSuperReady();
      this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, '⚡ УЛЬТА ГОТОВА!', '#facc15'));
    }
  }

  fire(angle) {
    if (this.ammo < 1 || this.isDead || this.fireCooldown > 0) return;
    if (this.stunTimer > 0 || this.silenceTimer > 0) return;

    this.ammo -= 1;
    this.fireCooldown = 0.22;
    this.revealTimer = 0.9; // Выстрел раскрывает бойца из кустов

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

    let finalDamage = this.damage;
    if (this.stealthTimer > 0) {
      finalDamage = Math.round(this.damage * 1.35);
      this.stealthTimer = 0;
      this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, '💥 ЗАСАДА +35%!', '#a855f7'));
    }

    if (type === 'shotgun') {
      const pellets = 5;
      const spread = 0.55;
      for (let i = 0; i < pellets; i++) {
        const a = angle - spread / 2 + (spread / (pellets - 1)) * i;
        this.engine.projectiles.push(new Projectile3D(
          this.engine, pos, a, finalDamage,
          this.config.bulletSpeed, this.config.bulletRange,
          this.config.bulletRadius, this.config.color, this, false, 'pellet'
        ));
      }
    } else if (type === 'triple') {
      const spread = 0.25;
      for (let i = -1; i <= 1; i++) {
        this.engine.projectiles.push(new Projectile3D(
          this.engine, pos, angle + i * spread, finalDamage,
          this.config.bulletSpeed, this.config.bulletRange,
          this.config.bulletRadius, 0xfacc15, this, false, 'coin'
        ));
      }
    } else if (type === 'rocket') {
      this.engine.projectiles.push(new Projectile3D(
        this.engine, pos, angle, finalDamage,
        this.config.bulletSpeed, this.config.bulletRange,
        this.config.bulletRadius, 0xef4444, this, true, 'rocket'
      ));
    } else if (type === 'steam') {
      const count = 5;
      const spread = 0.42;
      for (let i = 0; i < count; i++) {
        const a = angle - spread / 2 + (spread / (count - 1)) * i;
        const p = new Projectile3D(
          this.engine, pos, a, finalDamage,
          this.config.bulletSpeed + (Math.random() - 0.5) * 4, this.config.bulletRange,
          this.config.bulletRadius, 0x06b6d4, this, false, 'steam'
        );
        p.isSteam = true;
        this.engine.projectiles.push(p);
      }
    } else if (type === 'cleave') {
      this.engine.createSlashEffect(pos, angle, 0xd97706);
      const range = this.config.bulletRange || 11.5;
      const fov = 2.2;
      const allTargets = [this.engine.player, ...this.engine.bots, ...this.engine.boxes].filter(e =>
        e && e !== this && !e.isDead && !e.isBroken &&
        (!this.engine.gameMode || this.engine.gameMode !== 'gemgrab' || e.team === undefined || e.team !== this.team)
      );

      let hitAny = false;
      for (const t of allTargets) {
        const d = this.mesh.position.distanceTo(t.mesh.position);
        if (d <= range + (t.radius || 1.35)) {
          const dx = t.mesh.position.x - this.mesh.position.x;
          const dz = t.mesh.position.z - this.mesh.position.z;
          const targetAngle = Math.atan2(dx, dz);
          let diff = Math.abs(targetAngle - angle);
          if (diff > Math.PI) diff = 2 * Math.PI - diff;
          if (diff < fov / 2) {
            t.takeDamage(finalDamage, this, 'удар ломиком');
            this.chargeSuper(this.engine.gameMode === 'blitz' ? 1.5 : 1);
            this.engine.createSparks(t.mesh.position, 0xd97706);
            if (t.vx !== undefined) {
              t.vx = Math.sin(targetAngle) * 20;
              t.vz = Math.cos(targetAngle) * 20;
              t.knockbackTimer = 0.14;
            }
            hitAny = true;
          }
        }
      }
      if (hitAny && !this.isBot && window.sound) window.sound.playHit();
    } else if (type === 'ricochet') {
      const p = new Projectile3D(
        this.engine, pos, angle, finalDamage,
        this.config.bulletSpeed, this.config.bulletRange,
        this.config.bulletRadius, 0xec4899, this, false, 'razor'
      );
      p.bouncesLeft = 2;
      this.engine.projectiles.push(p);
    } else if (type === 'poison') {
      const p = new Projectile3D(
        this.engine, pos, angle, finalDamage,
        this.config.bulletSpeed, this.config.bulletRange,
        this.config.bulletRadius, 0x10b981, this, false, 'syringe'
      );
      p.isPoison = true;
      this.engine.projectiles.push(p);
    } else if (type === 'lob') {
      let lobRange = this.config.bulletRange;
      if (!this.isBot && this.engine.hasMouseMoved && !this.engine.input.isAiming) {
        const d = this.mesh.position.distanceTo(this.engine.mouseWorldPos);
        lobRange = Math.max(6, Math.min(this.config.bulletRange, d));
      }
      const p = new Projectile3D(
        this.engine, pos, angle, finalDamage,
        this.config.bulletSpeed, lobRange,
        this.config.bulletRadius, 0x84cc16, this, false, 'tire'
      );
      p.isLob = true;
      this.engine.projectiles.push(p);
    } else if (type === 'chain') {
      const p = new Projectile3D(
        this.engine, pos, angle, finalDamage,
        this.config.bulletSpeed, this.config.bulletRange,
        this.config.bulletRadius, 0x6366f1, this, false, 'electric'
      );
      p.isChain = true;
      this.engine.projectiles.push(p);
    } else {
      this.engine.projectiles.push(new Projectile3D(
        this.engine, pos, angle, finalDamage,
        this.config.bulletSpeed, this.config.bulletRange,
        this.config.bulletRadius, this.config.color, this, false, 'default'
      ));
    }
  }

  castSuper(angle) {
    if (!this.isSuperReady || this.isDead) return;
    if (this.stunTimer > 0 || this.silenceTimer > 0) return;

    this.isSuperReady = false;
    this.superPoints = 0;
    this.revealTimer = 1.0;

    if (window.sound) window.sound.playSuperCast();
    this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, '⚡ УЛЬТА!', '#facc15'));

    const id = this.config.id;
    const pos = this.mesh.position.clone();
    pos.y += 1.0;
    const mult = this.powerMult * (1 + this.powerCubes * 0.08);

    if (id === 'kolyan') {
      const bullets = 8;
      const spread = 0.32;
      const dmg = Math.round(480 * mult);
      for (let i = 0; i < bullets; i++) {
        const a = angle - spread / 2 + (spread / (bullets - 1)) * i;
        this.engine.projectiles.push(new Projectile3D(
          this.engine, pos, a, dmg, 48, 38, 0.42, 0x38bdf8, this
        ));
      }
    } else if (id === 'mishanya') {
      if (window.sound) window.sound.playDash();
      this.vx = Math.sin(angle) * 46;
      this.vz = Math.cos(angle) * 46;
      this.knockbackTimer = 0.3;
      this.engine.spawnShockwaveRing(this.mesh.position, 4.5, 0xf97316, 0.3);

      const dmg = Math.round(900 * mult);
      const living = [this.engine.player, ...this.engine.bots];
      for (const ent of living) {
        if (ent && ent !== this && !ent.isDead &&
          (this.engine.gameMode !== 'gemgrab' || ent.team !== this.team) &&
          this.mesh.position.distanceTo(ent.mesh.position) < 6.0) {
          ent.takeDamage(dmg, this, 'наезд авторитета');
        }
      }
    } else if (id === 'senya') {
      this.stealthTimer = 4.0;
      this.engine.createSparks(this.mesh.position, 0xa855f7, 14);
      this.engine.spawnShockwaveRing(this.mesh.position, 4.0, 0xa855f7, 0.35);
      this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, '💨 СКРЫТНОСТЬ +35%', '#a855f7'));
    } else if (id === 'don') {
      const dmg = Math.round(850 * mult);
      for (let i = 0; i < 6; i++) {
        const offsetAngle = angle - 0.45 + (0.9 / 5) * i;
        this.engine.projectiles.push(new Projectile3D(
          this.engine, pos, offsetAngle, dmg, 26, 32, 0.6, 0xfde047, this, true, 'rocket'
        ));
      }
    } else if (id === 'vasya') {
      this.steamAuraTimer = 3.5;
      const dmg = Math.round(420 * mult);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const p = new Projectile3D(
          this.engine, pos, a, dmg, 32, 22, 0.6, 0x06b6d4, this, false, 'steam'
        );
        p.isSteam = true;
        this.engine.projectiles.push(p);
      }
      this.engine.spawnShockwaveRing(this.mesh.position, 7.0, 0x06b6d4, 0.4);
      this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, '🌪️ ЧАЙНАЯ БУРЯ!', '#06b6d4'));
    } else if (id === 'zurab') {
      if (window.sound) window.sound.playDash();
      this.vx = Math.sin(angle) * 32;
      this.vz = Math.cos(angle) * 32;
      this.knockbackTimer = 0.18;

      const fissureDmg = Math.round(1100 * mult);
      const ownerRef = this;
      const slamAnchor = { age: 0, duration: 0.19, fired: false };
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
            ownerRef.engine.spawnShockwaveRing(ownerRef.mesh.position, 7.5, 0xd97706, 0.35);
            const fissureLen = 18;
            const fissureWidth = 3.8;
            const allTargets = [ownerRef.engine.player, ...ownerRef.engine.bots, ...ownerRef.engine.boxes].filter(e =>
              e && e !== ownerRef && !e.isDead && !e.isBroken &&
              (!ownerRef.engine.gameMode || ownerRef.engine.gameMode !== 'gemgrab' || e.team === undefined || e.team !== ownerRef.team)
            );
            for (const t of allTargets) {
              const dx = t.mesh.position.x - ownerRef.mesh.position.x;
              const dz = t.mesh.position.z - ownerRef.mesh.position.z;
              const forward = dx * Math.sin(angle) + dz * Math.cos(angle);
              const lateral = Math.abs(dx * Math.cos(angle) - dz * Math.sin(angle));
              if (forward > 0 && forward < fissureLen && lateral < fissureWidth) {
                t.takeDamage(fissureDmg, ownerRef, 'сейсмический раскол');
                if (t.applyStun) t.applyStun(1.2);
                ownerRef.engine.createSparks(t.mesh.position, 0xd97706, 10);
              }
            }
            ownerRef.engine.createSlashEffect(ownerRef.mesh.position, angle, 0xd97706);
          }
        }
      });
    } else if (id === 'lyuska') {
      const dmg = Math.round(750 * mult);
      for (let i = 0; i < 6; i++) {
        const a = angle - 0.4 + (0.8 / 5) * i;
        const p = new Projectile3D(
          this.engine, pos, a, dmg, 46, 36, 0.4, 0xec4899, this, false, 'razor'
        );
        p.bouncesLeft = 3;
        this.engine.projectiles.push(p);
      }
      this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, '✨ КАЛЕЙДОСКОП!', '#ec4899'));
    } else if (id === 'fedya') {
      this.engine.zones.push(new HealingZone3D(this.engine, this.mesh.position.x, this.mesh.position.z, this));
      this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, '🧪 ПАНАЦЕЯ!', '#10b981'));
    } else if (id === 'zhora') {
      const trapDmg = Math.round(1000 * mult);
      for (let i = -1; i <= 1; i++) {
        const a = angle + i * 0.35;
        const dist = 7.5;
        const tx = this.mesh.position.x + Math.sin(a) * dist;
        const tz = this.mesh.position.z + Math.cos(a) * dist;
        const tr = new GroundTrap3D(this.engine, tx, tz, this);
        tr.damage = trapDmg;
        this.engine.traps.push(tr);
      }
      this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, '🪤 ШИПЫ РАЗЛОЖЕНЫ!', '#84cc16'));
    } else if (id === 'arkasha') {
      const empRadius = 14;
      const dmg = Math.round(850 * mult);
      const allTargets = [this.engine.player, ...this.engine.bots].filter(e =>
        e && e !== this && !e.isDead &&
        (this.engine.gameMode !== 'gemgrab' || e.team !== this.team)
      );

      for (const t of allTargets) {
        if (this.mesh.position.distanceTo(t.mesh.position) <= empRadius) {
          t.takeDamage(dmg, this, 'глушилка ЭМИ');
          t.applySilence(3.0);
          this.engine.createSparks(t.mesh.position, 0x6366f1, 10);
        }
      }

      this.engine.spawnShockwaveRing(this.mesh.position, empRadius, 0x6366f1, 0.45);
      this.engine.addScreenShake(0.35);
      this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, '📡 ЭФИР ЗАГЛУШЕН!', '#6366f1'));
    }
  }

  takeDamage(amount, attacker = null, reason = 'удар') {
    if (this.isDead || this.shieldTimer > 0) return;
    this.hp -= amount;
    this.revealTimer = Math.max(this.revealTimer, 0.8);

    if (attacker === this.engine.player && this !== this.engine.player) {
      this.engine.matchStats.damageDealt += Math.round(amount);
    }

    if (this === this.engine.player && window.ui && typeof window.ui.flashDamageOverlay === 'function') {
      window.ui.flashDamageOverlay(reason === 'дым');
    }

    // Вспышка урона на 3D модели (управляемая через update)
    this.damageFlashTimer = 0.12;
    this.mesh.traverse(child => {
      if (child.isMesh && child.material && child.material.emissive && child !== this.feetRing && child !== this.shieldMesh) {
        child.material.emissive.setHex(0xff0000);
      }
    });

    this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, `-${Math.round(amount)}`, '#ef4444'));

    if (this.hp <= 0) {
      this.hp = 0;
      this.isDead = true;
      this.respawnTimer = (this.engine.gameMode === 'gemgrab') ? 4.0 : 3.0;

      // Дроп собранных кристаллов (в Gem Grab)
      if (this.engine.gameMode === 'gemgrab' && this.carriedGems > 0) {
        for (let g = 0; g < this.carriedGems; g++) {
          const ox = (Math.random() - 0.5) * 4.5;
          const oz = (Math.random() - 0.5) * 4.5;
          this.engine.gems.push(new CrystalGem3D(this.engine, this.mesh.position.x + ox, this.mesh.position.z + oz));
        }
        this.carriedGems = 0;
      }

      // Дроп звезд хабара (в Showdown и Blitz)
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
      if (this.damageFlashTimer <= 0) {
        this.mesh.traverse(child => {
          if (child.isMesh && child.material && child.material.emissive && child !== this.feetRing && child !== this.shieldMesh) {
            child.material.emissive.setHex(0x000000);
          }
        });
      }
    }

    if (this.shieldMesh) {
      this.shieldMesh.visible = this.shieldTimer > 0;
      if (this.shieldMesh.visible) this.shieldMesh.rotation.y += dt * 2.5;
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
        this.takeDamage(this.poisonDmg, null, 'яд зелёнки');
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

    if (this.hp < this.maxHp && this.poisonTicks <= 0) {
      this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.05 * dt);
    }

    const isMoving = (Math.abs(this.vx) > 0.1 || Math.abs(this.vz) > 0.1);
    if (isMoving) {
      this.walkAnimTimer += dt * 14;
      this.mesh.position.y = Math.abs(Math.sin(this.walkAnimTimer)) * 0.28;
      this.mesh.rotation.z = Math.sin(this.walkAnimTimer) * 0.08;
    } else {
      this.mesh.position.y = 0;
      this.mesh.rotation.z = 0;
    }

    // Реалистичная скрытность в кустах и инвиз (прячет врага + биллборд!)
    if (this.stealthTimer > 0) this.stealthTimer -= dt;

    const pRef = this.engine.player;
    const isEnemyOfPlayer = this.isBot && !(this.engine.gameMode === 'gemgrab' && this.team === 1);
    const nearPlayer = pRef && !pRef.isDead && this.mesh.position.distanceTo(pRef.mesh.position) <= 9.0;

    if (isEnemyOfPlayer && (this.stealthTimer > 0 || (this.isInBush && this.poisonTicks <= 0 && this.revealTimer <= 0 && !nearPlayer))) {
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
    this.mesh.traverse(child => {
      if (child.isMesh && child.material && !child.isSprite && child !== this.feetRing && child !== this.shieldMesh) {
        child.material.transparent = val < 1.0;
        child.material.opacity = val;
      }
    });
  }

  addPowerCube() {
    this.powerCubes++;
    const bonusHp = 400;
    this.maxHp += bonusHp;
    this.hp += bonusHp;
    this.damage = Math.floor(this.damage * 1.08);
    this.updateBillboard();
    this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, '+1 Звезда! ⭐', '#facc15'));
  }

  destroy() {
    if (this.mesh && this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
    }
  }
}

// =========================================================
// 3D СНАРЯД (УНИКАЛЬНЫЕ МОДЕЛИ ПОД КАЖДОГО БОЙЦА)
// =========================================================
class Projectile3D {
  constructor(engine, pos, angle, damage, speed, range, radius, colorHex, owner, isRocket = false, visualKind = 'default') {
    this.engine = engine;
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
    this.bouncesLeft = 0;
    this.distanceTraveled = 0;
    this.startPos = pos.clone();

    this.dirX = Math.sin(angle);
    this.dirZ = Math.cos(angle);

    let meshObj;
    if (this.visualKind === 'rocket') {
      const grp = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.65, radius * 0.9, radius * 2.2, 10),
        new THREE.MeshBasicMaterial({ color: colorHex })
      );
      body.rotation.x = Math.PI * 0.5;
      grp.add(body);
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(radius * 0.72, radius * 1.1, 10),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      tip.rotation.x = Math.PI * 0.5;
      tip.position.z = radius * 1.4;
      grp.add(tip);
      grp.rotation.y = angle;
      meshObj = grp;
    } else if (this.visualKind === 'coin') {
      meshObj = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 1.2, radius * 1.2, 0.14, 14),
        new THREE.MeshBasicMaterial({ color: 0xfde047 })
      );
      meshObj.rotation.x = Math.PI * 0.35;
    } else if (this.visualKind === 'razor') {
      const grp = new THREE.Group();
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 2.8, 0.12, radius * 0.9),
        new THREE.MeshBasicMaterial({ color: 0xec4899 })
      );
      const blade2 = new THREE.Mesh(
        new THREE.BoxGeometry(radius * 0.9, 0.12, radius * 2.8),
        new THREE.MeshBasicMaterial({ color: 0xfbcfe8 })
      );
      grp.add(blade, blade2);
      meshObj = grp;
    } else if (this.visualKind === 'tire') {
      const grp = new THREE.Group();
      const tire = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.85, radius * 0.38, 10, 18),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
      );
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.48, radius * 0.48, 0.35, 12),
        new THREE.MeshBasicMaterial({ color: 0x84cc16 })
      );
      hub.rotation.x = Math.PI * 0.5;
      grp.add(tire, hub);
      meshObj = grp;

      // Помечаем точку приземления покрышки на земле!
      const landX = pos.x + this.dirX * range;
      const landZ = pos.z + this.dirZ * range;
      const targetGeo = new THREE.RingGeometry(1.5, 2.0, 20);
      const targetMat = new THREE.MeshBasicMaterial({ color: 0x84cc16, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false });
      this.landMarker = new THREE.Mesh(targetGeo, targetMat);
      this.landMarker.rotation.x = -Math.PI / 2;
      this.landMarker.position.set(landX, 0.12, landZ);
      this.landMarker.userData.isDynamic = true;
      engine.scene.add(this.landMarker);
    } else if (this.visualKind === 'syringe') {
      meshObj = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.55, radius * 0.55, radius * 3.0, 10),
        new THREE.MeshBasicMaterial({ color: 0x10b981 })
      );
      meshObj.rotation.x = Math.PI * 0.5;
      meshObj.rotation.z = -angle;
    } else if (this.visualKind === 'electric') {
      meshObj = new THREE.Mesh(
        new THREE.OctahedronGeometry(radius * 1.15, 0),
        new THREE.MeshBasicMaterial({ color: 0x818cf8 })
      );
    } else if (this.visualKind === 'steam') {
      meshObj = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.1, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.72 })
      );
    } else {
      meshObj = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 10, 10),
        new THREE.MeshBasicMaterial({ color: colorHex })
      );
    }

    this.mesh = meshObj;
    this.mesh.position.copy(pos);
    this.mesh.userData.isDynamic = true;
    engine.scene.add(this.mesh);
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
    } else if (this.visualKind === 'steam') {
      const s = 1 + (this.distanceTraveled / this.range) * 0.9;
      this.mesh.scale.set(s, s, s);
      this.mesh.material.opacity = Math.max(0.2, 0.78 * (1 - this.distanceTraveled / this.range));
    }

    if (this.isLob) {
      const prog = Math.min(1.0, this.distanceTraveled / this.range);
      this.mesh.position.y = 1.0 + Math.sin(prog * Math.PI) * 5.2;
    }

    if (Math.abs(this.mesh.position.x) > 92 || Math.abs(this.mesh.position.z) > 92) {
      this.distanceTraveled = this.range + 10;
    }
  }

  destroy() {
    if (this.mesh && this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
    }
    if (this.landMarker && this.landMarker.parent) {
      this.landMarker.parent.remove(this.landMarker);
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
    this.damage = 1000;
    this.duration = 15.0;
    this.isExpired = false;

    const group = new THREE.Group();
    const plateGeo = new THREE.CylinderGeometry(1.5, 1.6, 0.1, 16);
    const plateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.y = 0.05;
    group.add(plate);

    const spikeGeo = new THREE.ConeGeometry(0.18, 0.5, 6);
    const spikeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.9, roughness: 0.2 });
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
    this.radius = 6.5;
    this.duration = 5.0;
    this.isExpired = false;
    this.tickTimer = 0;

    const circleGeo = new THREE.CircleGeometry(this.radius, 32);
    const circleMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.mesh = new THREE.Mesh(circleGeo, circleMat);
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.set(x, 0.06, z);
    this.mesh.userData.isDynamic = true;
    engine.scene.add(this.mesh);
  }

  update(dt) {
    this.duration -= dt;
    if (this.duration <= 0) {
      this.isExpired = true;
    } else {
      this.mesh.material.opacity = 0.35 + Math.sin(performance.now() * 0.008) * 0.12;
    }
  }

  destroy() {
    if (this.mesh && this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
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
      new THREE.MeshStandardMaterial({
        color: 0xd946ef,
        emissive: 0xa21caf,
        metalness: 0.75,
        roughness: 0.18
      })
    );
    group.add(gem);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.09, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xf5d0fe })
    );
    ring.rotation.x = Math.PI * 0.5;
    group.add(ring);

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
    }
  }
}

// =========================================================
// 3D ЯЩИК С ХАБАРОМ (ДЕТАЛИЗИРОВАННЫЙ БРОНИРОВАННЫЙ СЕЙФ)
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
      map: crateTex,
      roughness: 0.75,
      metalness: 0.15
    });
    const mainBox = new THREE.Mesh(boxGeo, boxMat);
    mainBox.castShadow = true;
    mainBox.receiveShadow = true;
    group.add(mainBox);

    const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.25 });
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

    const rivetMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.9, roughness: 0.1 });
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

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0x78350f,
      metalness: 0.9,
      roughness: 0.2
    });
    const starRimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8 });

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
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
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

    const mat = new THREE.SpriteMaterial({ map: this.bbTex, depthTest: false });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.scale.set(2.8, 0.75, 1);
    this.sprite.position.set(0, 2.7, 0);
    this.mesh.add(this.sprite);
    this.updateHealthBillboard();
  }

  updateHealthBillboard() {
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
    ctx.fillText(`${Math.round(this.hp)}`, 80, 25);

    this.bbTex.needsUpdate = true;
  }

  takeDamage(amount, attacker) {
    if (this.isBroken) return;
    this.hp -= amount;
    this.shakeTimer = 0.18;
    this.updateHealthBillboard();

    this.engine.floatingLabels.push(new FloatingLabel3D(this.engine, this.mesh.position, `-${Math.round(amount)}`, '#fbbf24'));

    if (this.hp <= 0) {
      this.isBroken = true;
      if (window.sound) window.sound.playBoxBreak();

      if (attacker === this.engine.player) {
        this.engine.matchStats.boxesBroken++;
      }

      this.engine.pickups.push(new PowerStar3D(this.engine, this.mesh.position.x, this.mesh.position.z));
      this.engine.createSparks(this.mesh.position, 0xca8a04, 14);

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
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      metalness: 0.8,
      roughness: 0.2
    });
    const gem = new THREE.Mesh(gemGeo, gemMat);
    starGroup.add(gem);

    const ringGeo = new THREE.TorusGeometry(1.25, 0.1, 8, 20);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.5;
    starGroup.add(ring);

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
    }
  }
}

// =========================================================
// 3D ЧАСТИЦЫ
// =========================================================
class Particle3D {
  constructor(engine, x, y, z, colorHex, size = 0.35) {
    this.engine = engine;
    this.life = 0.55;
    this.maxLife = 0.55;

    const a = Math.random() * Math.PI * 2;
    const spd = 4 + Math.random() * 8;
    this.vx = Math.sin(a) * spd;
    this.vy = 2 + Math.random() * 6;
    this.vz = Math.cos(a) * spd;

    const geo = new THREE.SphereGeometry(size, 6, 6);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.set(x, y, z);
    this.mesh.userData.isDynamic = true;
    engine.scene.add(this.mesh);
  }

  update(dt) {
    this.mesh.position.x += this.vx * dt;
    this.mesh.position.y += this.vy * dt;
    this.mesh.position.z += this.vz * dt;
    this.vy -= 12 * dt;
    this.life -= dt;
    this.mesh.material.opacity = Math.max(0, this.life / this.maxLife);
  }

  destroy() {
    if (this.mesh && this.mesh.parent) {
      this.mesh.parent.remove(this.mesh);
    }
  }
}

// =========================================================
// 3D ТЕКСТ УРОНА (FLOATING LABEL 3D)
// =========================================================
class FloatingLabel3D {
  constructor(engine, pos, text, color) {
    this.engine = engine;
    this.life = 0.75;

    const canvas = document.createElement('canvas');
    canvas.width = 220;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.font = '900 28px "Russo One", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.strokeText(text, 110, 42);
    ctx.fillText(text, 110, 42);

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.scale.set(4.0, 1.25, 1);
    this.sprite.position.set(pos.x, pos.y + 2.5, pos.z);
    this.sprite.userData.isDynamic = true;
    engine.scene.add(this.sprite);
  }

  update(dt) {
    this.sprite.position.y += dt * 3.5;
    this.life -= dt;
    this.sprite.material.opacity = Math.max(0, this.life / 0.75);
  }

  destroy() {
    if (this.sprite && this.sprite.parent) {
      this.sprite.parent.remove(this.sprite);
    }
  }
}
