const GAME_MODES = {
  showdown: {
    id: 'showdown',
    icon: '💀',
    badge: 'КОРОЛЕВСКАЯ БИТВА',
    title: 'РАЗБОРКА НА РАЙОНЕ',
    map: 'Карта: Дворовый Тупик',
    sub: '10 ИГРОКОВ'
  },
  gemgrab: {
    id: 'gemgrab',
    icon: '💎',
    badge: '3 НА 3 • БИТВА БАНД',
    title: 'ЗАХВАТ МАЛИНЫ',
    map: 'Карта: Шахта во Дворе',
    sub: '3 НА 3 • КРИСТАЛЛЫ'
  },
  blitz: {
    id: 'blitz',
    icon: '⚡',
    badge: 'ДИНАМИЧНЫЙ ЗАМЕС',
    title: 'УЛИЧНЫЙ БЛИЦ',
    map: 'Карта: Ночной Дворик',
    sub: '6 БОЙЦОВ • 90 СЕК'
  }
};

const QUEST_POOL = [
  { icon: '💀', name: 'Королевский авторитет', desc: 'Победи в любом режиме (ТОП-1)', type: 'wins', target: 1, rewardType: 'coins', rewardAmount: 220 },
  { icon: '💥', name: 'Шквал огня', desc: 'Нанеси 12,000 урона соперникам', type: 'damage', target: 12000, rewardType: 'stars', rewardAmount: 65 },
  { icon: '📦', name: 'Медвежатник двора', desc: 'Разбей 5 ящиков с хабаром', type: 'boxes', target: 5, rewardType: 'coins', rewardAmount: 160 },
  { icon: '🥊', name: 'Вышибала района', desc: 'Выбей 4 соперников в бою', type: 'kills', target: 4, rewardType: 'gems', rewardAmount: 10 },
  { icon: '⭐', name: 'Охотник за звёздами', desc: 'Подбери 6 звёзд усилений', type: 'stars', target: 6, rewardType: 'stars', rewardAmount: 55 },
  { icon: '⚔️', name: 'Завсегдатай разборок', desc: 'Сыграй 2 полных боя', type: 'matches', target: 2, rewardType: 'coins', rewardAmount: 180 }
];

// =========================================================
// УПРАВЛЕНИЕ СОХРАНЕНИЕМ И РЕСУРСАМИ ИГРОКА (PLAYER STATE)
// =========================================================
class PlayerState {
  constructor() {
    this.name = 'Братан #1';
    this.avatar = 'kolyan';
    this.coins = 2400;
    this.gems = 60;
    this.stars = 350;
    this.trophies = 1250;
    this.wins = 42;
    this.matchesPlayed = 68;
    this.totalKills = 194;
    this.totalDamage = 285400;
    this.passTier = 4;
    this.passTokens = 40;
    this.levels = {
      kolyan: 3, mishanya: 2, senya: 1, don: 1,
      vasya: 1, zurab: 1, lyuska: 1, fedya: 1, zhora: 1, arkasha: 1
    };
    this.claimedPass = [1, 2];
    this.dailyChestReadyAt = 0;
    this.selectedBrawler = 'kolyan';
    this.selectedMode = 'showdown';
    this.quests = [
      { ...QUEST_POOL[0], progress: 0 },
      { ...QUEST_POOL[1], progress: 3400 },
      { ...QUEST_POOL[2], progress: 2 }
    ];

    this.load();
  }

  load() {
    try {
      const saved = localStorage.getItem('brawl_bros_save_v3') || localStorage.getItem('brawl_bros_save_v2');
      if (saved) {
        const data = JSON.parse(saved);
        if (data.name) this.name = data.name;
        if (data.coins !== undefined) this.coins = data.coins;
        if (data.gems !== undefined) this.gems = data.gems;
        if (data.stars !== undefined) this.stars = data.stars;
        if (data.trophies !== undefined) this.trophies = data.trophies;
        if (data.wins !== undefined) this.wins = data.wins;
        if (data.matchesPlayed !== undefined) this.matchesPlayed = data.matchesPlayed;
        if (data.totalKills !== undefined) this.totalKills = data.totalKills;
        if (data.totalDamage !== undefined) this.totalDamage = data.totalDamage;
        if (data.passTier !== undefined) this.passTier = data.passTier;
        if (data.passTokens !== undefined) this.passTokens = data.passTokens;
        if (data.levels) this.levels = Object.assign(this.levels, data.levels);
        if (typeof BRAWLERS !== 'undefined') {
          for (const k of Object.keys(BRAWLERS)) {
            if (!this.levels[k]) this.levels[k] = 1;
          }
        }
        if (data.claimedPass) this.claimedPass = data.claimedPass;
        if (data.dailyChestReadyAt !== undefined) this.dailyChestReadyAt = data.dailyChestReadyAt;
        if (data.selectedBrawler && BRAWLERS[data.selectedBrawler]) this.selectedBrawler = data.selectedBrawler;
        if (data.selectedMode && GAME_MODES[data.selectedMode]) this.selectedMode = data.selectedMode;
        if (Array.isArray(data.quests) && data.quests.length === 3) this.quests = data.quests;
      }
    } catch (e) {
      console.warn('Не удалось загрузить сохранение:', e);
    }
  }

  save() {
    try {
      const data = {
        name: this.name,
        avatar: this.avatar,
        coins: this.coins,
        gems: this.gems,
        stars: this.stars,
        trophies: this.trophies,
        wins: this.wins,
        matchesPlayed: this.matchesPlayed,
        totalKills: this.totalKills,
        totalDamage: this.totalDamage,
        passTier: this.passTier,
        passTokens: this.passTokens,
        levels: this.levels,
        claimedPass: this.claimedPass,
        dailyChestReadyAt: this.dailyChestReadyAt,
        selectedBrawler: this.selectedBrawler,
        selectedMode: this.selectedMode,
        quests: this.quests
      };
      localStorage.setItem('brawl_bros_save_v3', JSON.stringify(data));
    } catch (e) {
      console.warn('Не удалось сохранить:', e);
    }
  }

  addRewards(coins = 0, stars = 0, gems = 0, trophies = 0, tokens = 0) {
    this.coins += coins;
    this.stars += stars;
    this.gems += gems;
    this.trophies = Math.max(0, this.trophies + trophies);
    this.passTokens += tokens;

    while (this.passTokens >= 100 && this.passTier < 10) {
      this.passTokens -= 100;
      this.passTier++;
    }
    this.save();
  }

  recordMatchStats(isWin, matchStats) {
    const s = matchStats || {};
    this.matchesPlayed++;
    this.totalKills += (s.kills || 0);
    this.totalDamage += (s.damageDealt || 0);

    for (const q of this.quests) {
      if (q.type === 'wins' && isWin) q.progress = Math.min(q.target, q.progress + 1);
      else if (q.type === 'damage') q.progress = Math.min(q.target, q.progress + (s.damageDealt || 0));
      else if (q.type === 'boxes') q.progress = Math.min(q.target, q.progress + (s.boxesBroken || 0));
      else if (q.type === 'kills') q.progress = Math.min(q.target, q.progress + (s.kills || 0));
      else if (q.type === 'stars') q.progress = Math.min(q.target, q.progress + (s.starsCollected || 0));
      else if (q.type === 'matches') q.progress = Math.min(q.target, q.progress + 1);
    }

    if (isWin) {
      this.dailyChestReadyAt = 0; // Победа мгновенно открывает Хабар дня!
    }
    this.save();
  }

  claimQuest(index) {
    const q = this.quests[index];
    if (!q || q.progress < q.target) return null;

    let c = 0, st = 0, g = 0;
    if (q.rewardType === 'coins') c = q.rewardAmount;
    else if (q.rewardType === 'stars') st = q.rewardAmount;
    else if (q.rewardType === 'gems') g = q.rewardAmount;

    this.addRewards(c, st, g, 0, 35);

    const existingTypes = new Set(this.quests.map(item => item.type));
    const candidates = QUEST_POOL.filter(p => !existingTypes.has(p.type));
    const nextTemplate = candidates.length > 0
      ? candidates[Math.floor(Math.random() * candidates.length)]
      : QUEST_POOL[Math.floor(Math.random() * QUEST_POOL.length)];

    this.quests[index] = { ...nextTemplate, progress: 0 };
    this.save();
    return { coins: c, stars: st, gems: g };
  }

  getClaimableQuestsCount() {
    return this.quests.filter(q => q.progress >= q.target).length;
  }

  hasUnclaimedPassReward() {
    for (let t = 1; t <= this.passTier; t++) {
      if (!this.claimedPass.includes(t)) return true;
    }
    return false;
  }

  isDailyChestReady() {
    return Date.now() >= (this.dailyChestReadyAt || 0);
  }

  getDailyCooldownText() {
    const diff = Math.max(0, Math.ceil(((this.dailyChestReadyAt || 0) - Date.now()) / 1000));
    if (diff <= 0) return 'БЕСПЛАТНО!';
    const min = Math.floor(diff / 60);
    const sec = diff % 60;
    return `⏳ ${min}:${sec < 10 ? '0' : ''}${sec}`;
  }

  getBrawlerLevel(id) {
    return this.levels[id] || 1;
  }

  getPlayerLevel() {
    const lvlSum = Object.values(this.levels).reduce((acc, v) => acc + v, 0);
    return Math.max(1, Math.floor(this.trophies / 120) + Math.floor(lvlSum / 4));
  }

  getRankTitle() {
    if (this.trophies >= 3500) return 'Король Малины 👑';
    if (this.trophies >= 2500) return 'Главный Авторитет 🔥';
    if (this.trophies >= 1500) return 'Смотрящий Двора ⭐';
    if (this.trophies >= 800) return 'Бывалый Браток 💪';
    return 'Авторитет песочницы 🧢';
  }

  canUpgrade(id) {
    const lvl = this.getBrawlerLevel(id);
    const stats = getBrawlerStatsAtLevel(id, lvl);
    if (!stats || stats.isMaxLevel) return false;
    return this.coins >= stats.upgradeCoins && this.stars >= stats.upgradeStars;
  }

  upgradeBrawler(id) {
    const lvl = this.getBrawlerLevel(id);
    const stats = getBrawlerStatsAtLevel(id, lvl);
    if (this.canUpgrade(id)) {
      this.coins -= stats.upgradeCoins;
      this.stars -= stats.upgradeStars;
      this.levels[id] = lvl + 1;
      this.save();
      return true;
    }
    return false;
  }
}

// =========================================================
// ОСНОВНОЙ МЕНЕДЖЕР ПОЛЬЗОВАТЕЛЬСКОГО ИНТЕРФЕЙСА (UI MANAGER)
// =========================================================
class UIManager {
  constructor() {
    this.state = new PlayerState();
    this.selectedBrawlerKey = this.state.selectedBrawler || 'kolyan';
    this.selectedModeKey = this.state.selectedMode || 'showdown';

    this.toastEl = document.getElementById('inGameToast');
    this.toastIcon = document.getElementById('toastIcon');
    this.toastMessage = document.getElementById('toastMessage');
    this.toastTimer = null;

    this.damageVignette = document.getElementById('damageVignette');
    this.vignetteTimer = null;

    this.mainMenu = document.getElementById('mainMenu');
    this.hud = document.getElementById('hud');

    this.brawlersModal = document.getElementById('brawlersModal');
    this.passModal = document.getElementById('passModal');
    this.shopModal = document.getElementById('shopModal');
    this.questsModal = document.getElementById('questsModal');
    this.clubModal = document.getElementById('clubModal');
    this.modeSelectModal = document.getElementById('modeSelectModal');
    this.profileModal = document.getElementById('profileModal');
    this.leaderboardModal = document.getElementById('leaderboardModal');
    this.rulesModal = document.getElementById('rulesModal');
    this.gameOverModal = document.getElementById('gameOverModal');
    this.lootOpeningModal = document.getElementById('lootOpeningModal');
    this.pauseModal = document.getElementById('pauseModal');

    this.playerNameDisplay = document.getElementById('playerNameDisplay');
    this.playerLvlDisplay = document.getElementById('playerLvlDisplay');
    this.playerTrophiesDisplay = document.getElementById('playerTrophiesDisplay');
    this.trophyProgressFill = document.getElementById('trophyProgressFill');
    this.playerStarsDisplay = document.getElementById('playerStarsDisplay');
    this.playerCoinsDisplay = document.getElementById('playerCoinsDisplay');
    this.playerGemsDisplay = document.getElementById('playerGemsDisplay');
    this.profileAvatarIcon = document.getElementById('profileAvatarIcon');

    this.previewContainer = document.getElementById('preview3DContainer');
    this.previewClass = document.getElementById('previewClass');
    this.previewPowerLevel = document.getElementById('previewPowerLevel');
    this.previewName = document.getElementById('previewName');
    this.previewMiniStats = document.getElementById('previewMiniStats');
    this.powerProgressFill = document.getElementById('powerProgressFill');
    this.powerProgressText = document.getElementById('powerProgressText');
    this.upgradeCostDisplay = document.getElementById('upgradeCostDisplay');
    this.upgradeBrawlerBtn = document.getElementById('upgradeBrawlerBtn');
    this.speechBubble = document.getElementById('speechBubble');
    this.speechBubbleText = document.getElementById('speechBubbleText');
    this.speechTimer = null;

    this.previewScene = null;
    this.previewCamera = null;
    this.previewRenderer = null;
    this.previewMesh = null;
    this.previewPodium = null;
    this.previewAccentLight = null;
    this.previewParticles = null;
    this.previewFloorRing = null;
    this.previewRotationY = 0.25;
    this.isDraggingPreview = false;
    this.prevDragX = 0;
    this.jumpVelocity = 0;
    this.jumpY = 0;

    this.aliveCountEl = document.getElementById('aliveCount');
    this.modeHudIcon = document.getElementById('modeHudIcon');
    this.hudCubeIcon = document.getElementById('hudCubeIcon');
    this.powerCubeCountEl = document.getElementById('powerCubeCount');
    this.centerMatchBanner = document.getElementById('centerMatchBanner');
    this.hudBrawlerName = document.getElementById('hudBrawlerName');
    this.hudHpText = document.getElementById('hudHpText');
    this.hudKillsText = document.getElementById('hudKillsText');
    this.hudHpFill = document.getElementById('hudHpFill');
    this.hudAmmoRow = document.getElementById('hudAmmoRow');
    this.superBtn = document.getElementById('superBtn');
    this.superFill = document.getElementById('superFill');
    this.killFeed = document.getElementById('killFeed');

    this.playBtn = document.getElementById('playBtn');

    this.init();
  }

  init() {
    this.init3DStage();
    this.setupNavigation();
    this.setupModals();
    this.setupButtons();
    this.setupTouchControls();
    this.setupLootClaim();
    this.syncAudioButtons();
    this.updateLobbyUI();

    // Обновляем таймер бесплатного сундука каждую секунду
    setInterval(() => {
      if (!this.mainMenu.classList.contains('hidden')) {
        this.updateDailyChestStatusUI();
      }
    }, 1000);
  }

  showToast(message, icon = '⚠️') {
    if (!this.toastEl) return;
    this.toastMessage.textContent = message;
    this.toastIcon.textContent = icon;
    this.toastEl.classList.remove('hidden');

    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, 2400);
  }

  flashDamageOverlay(isPoison = false) {
    if (!this.damageVignette) return;
    this.damageVignette.classList.toggle('poison', !!isPoison);
    this.damageVignette.classList.add('active');
    if (this.vignetteTimer) clearTimeout(this.vignetteTimer);
    this.vignetteTimer = setTimeout(() => {
      this.damageVignette.classList.remove('active');
    }, 220);
  }

  onMatchStarted(modeKey) {
    const banner = this.centerMatchBanner;
    this.startBannerUntil = performance.now() + 1700;
    if (this.modeHudIcon) {
      this.modeHudIcon.textContent = modeKey === 'gemgrab' ? '💎' : (modeKey === 'blitz' ? '⏱️' : '👥');
    }
    if (this.hudCubeIcon) {
      this.hudCubeIcon.textContent = modeKey === 'gemgrab' ? '💎' : '⭐';
    }
    if (this.hudBrawlerName && BRAWLERS[this.selectedBrawlerKey]) {
      this.hudBrawlerName.textContent = BRAWLERS[this.selectedBrawlerKey].name.split(' ')[0];
    }
    if (banner) {
      banner.textContent = modeKey === 'gemgrab' ? '💎 ЗАХВАТ МАЛИНЫ: ДЕРЖИ ЦЕНТР!'
        : (modeKey === 'blitz' ? '⚡ УЛИЧНЫЙ БЛИЦ: 90 СЕКУНД!' : '⚡ РАЗБОРКА НАЧАЛАСЬ!');
      banner.classList.remove('hidden');
    }
  }

  setPauseOverlay(show) {
    if (!this.pauseModal) return;
    this.syncAudioButtons();
    this.pauseModal.classList.toggle('hidden', !show);
  }

  // ---------------------------------------------------------
  // 1. 3D-ВИТРИНА В ЛОББИ
  // ---------------------------------------------------------
  init3DStage() {
    const container = this.previewContainer;
    const w = container.clientWidth || 450;
    const h = container.clientHeight || 450;

    this.previewScene = new THREE.Scene();
    this.previewCamera = new THREE.PerspectiveCamera(34, w / h, 0.1, 100);
    this.previewCamera.position.set(0, 3.15, 11.4);
    this.previewCamera.lookAt(0, 0.55, 0);

    this.previewRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.previewRenderer.setSize(w, h);
    this.previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.previewRenderer.shadowMap.enabled = true;
    this.previewRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.previewRenderer.outputEncoding = THREE.sRGBEncoding;
    this.previewRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.previewRenderer.toneMappingExposure = 0.94;
    container.appendChild(this.previewRenderer.domElement);

    // Трехточечное кинематографичное освещение витрины
    const hemi = new THREE.HemisphereLight(0xbae6fd, 0x0f172a, 0.58);
    this.previewScene.add(hemi);

    const amb = new THREE.AmbientLight(0xffffff, 0.22);
    this.previewScene.add(amb);

    const dirLight = new THREE.DirectionalLight(0xfff7ed, 1.12);
    dirLight.position.set(4.5, 9.5, 7);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 25;
    dirLight.shadow.camera.left = -4;
    dirLight.shadow.camera.right = 4;
    dirLight.shadow.camera.top = 4;
    dirLight.shadow.camera.bottom = -4;
    dirLight.shadow.bias = -0.001;
    this.previewScene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
    rimLight.position.set(-5.5, 5.5, -6);
    this.previewScene.add(rimLight);

    this.previewAccentLight = new THREE.PointLight(0x38bdf8, 1.15, 14);
    this.previewAccentLight.position.set(0, 1.4, 2.8);
    this.previewScene.add(this.previewAccentLight);

    // Световая проекция на полу под подиумом
    const floorCanvas = document.createElement('canvas');
    floorCanvas.width = 256;
    floorCanvas.height = 256;
    const fCtx = floorCanvas.getContext('2d');
    const grad = fCtx.createRadialGradient(128, 128, 12, 128, 128, 126);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.38)');
    grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.12)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    fCtx.fillStyle = grad;
    fCtx.fillRect(0, 0, 256, 256);
    const floorTex = new THREE.CanvasTexture(floorCanvas);
    const floorMat = new THREE.MeshBasicMaterial({
      map: floorTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.previewFloorRing = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), floorMat);
    this.previewFloorRing.rotation.x = -Math.PI * 0.5;
    this.previewFloorRing.position.y = -0.49;
    this.previewScene.add(this.previewFloorRing);

    // 3D-искры и пыльца вокруг бойца
    const pCount = 42;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 1.6 + Math.random() * 2.2;
      pPos[i * 3] = Math.cos(ang) * rad;
      pPos[i * 3 + 1] = Math.random() * 4.2;
      pPos[i * 3 + 2] = Math.sin(ang) * rad;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));

    const spCanvas = document.createElement('canvas');
    spCanvas.width = 64;
    spCanvas.height = 64;
    const spCtx = spCanvas.getContext('2d');
    const spGrad = spCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
    spGrad.addColorStop(0, 'rgba(255,255,255,1)');
    spGrad.addColorStop(0.4, 'rgba(255,255,255,0.6)');
    spGrad.addColorStop(1, 'rgba(255,255,255,0)');
    spCtx.fillStyle = spGrad;
    spCtx.fillRect(0, 0, 64, 64);

    const pMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.22,
      map: new THREE.CanvasTexture(spCanvas),
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.previewParticles = new THREE.Points(pGeo, pMat);
    this.previewScene.add(this.previewParticles);

    this.previewPodium = BrawlerModelBuilder.createPodium(0x38bdf8);
    this.previewScene.add(this.previewPodium);

    let dragDistance = 0;
    const onStart = (clientX) => {
      this.isDraggingPreview = true;
      this.prevDragX = clientX;
      dragDistance = 0;
    };
    const onMove = (clientX) => {
      if (!this.isDraggingPreview) return;
      const dx = clientX - this.prevDragX;
      this.prevDragX = clientX;
      this.previewRotationY += dx * 0.015;
      dragDistance += Math.abs(dx);
    };
    const onEnd = () => {
      if (this.isDraggingPreview && dragDistance < 6) {
        this.triggerBrawlerInteraction();
      }
      this.isDraggingPreview = false;
    };

    container.addEventListener('mousedown', (e) => onStart(e.clientX));
    window.addEventListener('mousemove', (e) => onMove(e.clientX));
    window.addEventListener('mouseup', onEnd);
    container.addEventListener('touchstart', (e) => { if (e.touches.length > 0) onStart(e.touches[0].clientX); }, { passive: true });
    window.addEventListener('touchmove', (e) => { if (e.touches.length > 0) onMove(e.touches[0].clientX); }, { passive: true });
    window.addEventListener('touchend', onEnd);

    window.addEventListener('resize', () => {
      if (!container || !this.previewRenderer) return;
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      if (nw && nh) {
        this.previewCamera.aspect = nw / nh;
        this.previewCamera.updateProjectionMatrix();
        this.previewRenderer.setSize(nw, nh);
      }
    });

    const animatePreview = () => {
      if (!this.mainMenu.classList.contains('hidden') && this.previewMesh) {
        const now = performance.now();
        if (!this.isDraggingPreview) {
          this.previewRotationY += 0.0055;
        }
        if (this.jumpY > 0 || this.jumpVelocity > 0) {
          this.jumpY += this.jumpVelocity;
          this.jumpVelocity -= 0.035;
          if (this.jumpY <= 0) {
            this.jumpY = 0;
            this.jumpVelocity = 0;
          }
        }
        const idleBounce = Math.sin(now * 0.0035) * 0.05;
        this.previewMesh.position.y = this.jumpY + idleBounce;
        this.previewMesh.rotation.y = this.previewRotationY;

        if (this.previewPodium) {
          const holoRing = this.previewPodium.getObjectByName('podiumHoloRing');
          if (holoRing) holoRing.rotation.y = -now * 0.0008;
          const aura = this.previewPodium.getObjectByName('podiumAura');
          if (aura && aura.material) {
            aura.material.opacity = 0.10 + Math.sin(now * 0.004) * 0.04;
          }
        }

        if (this.previewParticles) {
          const posAttr = this.previewParticles.geometry.attributes.position;
          for (let i = 0; i < posAttr.count; i++) {
            let py = posAttr.getY(i) + 0.012;
            if (py > 4.2) py = 0.05;
            posAttr.setY(i, py);
          }
          posAttr.needsUpdate = true;
          this.previewParticles.rotation.y = now * 0.00025;
        }

        this.previewRenderer.render(this.previewScene, this.previewCamera);
      }
      requestAnimationFrame(animatePreview);
    };
    animatePreview();
  }

  triggerBrawlerInteraction() {
    this.jumpVelocity = 0.3;
    if (window.sound) window.sound.playClick();

    const b = BRAWLERS[this.selectedBrawlerKey];
    if (b && b.quotes && b.quotes.length > 0) {
      const randomQuote = b.quotes[Math.floor(Math.random() * b.quotes.length)];
      this.speechBubbleText.textContent = randomQuote;
      this.speechBubble.classList.remove('hidden');

      if (this.speechTimer) clearTimeout(this.speechTimer);
      this.speechTimer = setTimeout(() => {
        this.speechBubble.classList.add('hidden');
      }, 2600);
    }
  }

  cycleSelectedBrawler(delta) {
    const keys = Object.keys(BRAWLERS);
    const idx = keys.indexOf(this.selectedBrawlerKey);
    const nextIdx = (idx + delta + keys.length) % keys.length;
    this.selectedBrawlerKey = keys[nextIdx];
    this.state.selectedBrawler = this.selectedBrawlerKey;
    this.state.save();
    this.previewRotationY = 0.25;
    if (window.sound) window.sound.playClick();
    this.updateLobbyUI();
  }

  // ---------------------------------------------------------
  // 2. ОБНОВЛЕНИЕ ДАННЫХ ЛОББИ
  // ---------------------------------------------------------
  updateDailyChestStatusUI() {
    const ready = this.state.isDailyChestReady();
    const txt = this.state.getDailyCooldownText();
    const statusEl = document.getElementById('dailyChestStatus');
    const shopBtn = document.getElementById('shopClaimFreeBtn');
    const shopBadge = document.getElementById('shopFreeBadge');

    if (statusEl) {
      statusEl.textContent = txt;
      statusEl.style.color = ready ? '#fef08a' : '#cbd5e1';
    }
    if (shopBtn) {
      shopBtn.textContent = ready ? 'ЗАБРАТЬ!' : txt;
      shopBtn.disabled = !ready;
      shopBtn.style.opacity = ready ? '1' : '0.65';
    }
    if (shopBadge) {
      shopBadge.style.display = ready ? 'block' : 'none';
    }
  }

  updateLobbyUI() {
    const s = this.state;

    this.playerNameDisplay.textContent = s.name;
    if (this.playerLvlDisplay) this.playerLvlDisplay.textContent = `Ур. ${s.getPlayerLevel()}`;
    this.playerTrophiesDisplay.textContent = s.trophies.toLocaleString();
    if (this.trophyProgressFill) {
      const roadPct = Math.round(((s.trophies % 250) / 250) * 100);
      this.trophyProgressFill.style.width = `${Math.max(8, roadPct)}%`;
    }
    this.playerStarsDisplay.textContent = s.stars.toLocaleString();
    this.playerCoinsDisplay.textContent = s.coins.toLocaleString();
    this.playerGemsDisplay.textContent = s.gems.toLocaleString();

    const selBrawler = typeof BRAWLERS !== 'undefined' ? BRAWLERS[this.selectedBrawlerKey] : null;
    this.profileAvatarIcon.textContent = (selBrawler && selBrawler.avatarEmoji) || '🧢';

    // Пасс
    const passLvlEl = document.getElementById('passTierDisplay');
    const passMiniFill = document.getElementById('passMiniFill');
    const passClaimNotice = document.getElementById('passClaimNotice');
    if (passLvlEl) passLvlEl.textContent = `Ур. ${s.passTier}/10`;
    if (passMiniFill) passMiniFill.style.width = `${Math.min(100, s.passTokens)}%`;
    if (passClaimNotice) {
      passClaimNotice.style.display = s.hasUnclaimedPassReward() ? 'block' : 'none';
    }

    // Квесты превью
    const claimableQ = s.getClaimableQuestsCount();
    const qBadge = document.getElementById('questsCountBadge');
    const qText = document.getElementById('questPreviewText');
    const qRew = document.getElementById('questPreviewReward');
    if (qBadge) {
      qBadge.textContent = claimableQ > 0 ? `${claimableQ} 🎁` : `${s.quests.length}`;
      qBadge.style.background = claimableQ > 0 ? '#22c55e' : '#ef4444';
    }
    const leadQuest = s.quests.find(q => q.progress >= q.target) || s.quests[0];
    if (leadQuest && qText && qRew) {
      qText.textContent = leadQuest.progress >= leadQuest.target ? `✅ ${leadQuest.name}` : `«${leadQuest.name}»`;
      const rIcon = leadQuest.rewardType === 'coins' ? '💰' : (leadQuest.rewardType === 'gems' ? '💎' : '⭐');
      qRew.textContent = leadQuest.progress >= leadQuest.target ? 'ЗАБРАТЬ!' : `+${leadQuest.rewardAmount} ${rIcon}`;
    }

    // Выбранный режим
    const modeCfg = GAME_MODES[this.selectedModeKey] || GAME_MODES.showdown;
    const mIcon = document.getElementById('selectedModeIcon');
    const mBadge = document.getElementById('selectedModeBadge');
    const mTitle = document.getElementById('selectedModeTitle');
    const mMap = document.getElementById('selectedModeMap');
    const pSub = document.getElementById('playBtnSub');
    if (mIcon) mIcon.textContent = modeCfg.icon;
    if (mBadge) mBadge.textContent = modeCfg.badge;
    if (mTitle) mTitle.textContent = modeCfg.title;
    if (mMap) mMap.textContent = modeCfg.map;
    if (pSub) pSub.textContent = modeCfg.sub;

    document.querySelectorAll('#modesGrid .mode-item').forEach(el => {
      el.classList.toggle('active', el.dataset.mode === this.selectedModeKey);
    });

    this.updateDailyChestStatusUI();

    // Витрина бойца
    const b = BRAWLERS[this.selectedBrawlerKey];
    if (b) {
      const lvl = s.getBrawlerLevel(this.selectedBrawlerKey);
      const stats = getBrawlerStatsAtLevel(this.selectedBrawlerKey, lvl);

      this.previewClass.textContent = `${b.title} • ${b.role.toUpperCase()}`;
      this.previewPowerLevel.textContent = stats.isMaxLevel ? `СИЛА ${lvl} (МАКС)` : `СИЛА ${lvl}`;
      this.previewName.textContent = b.name;

      if (this.previewMiniStats) {
        this.previewMiniStats.innerHTML = `
          <span class="mini-stat-chip">❤️ ${stats.hp}</span>
          <span class="mini-stat-chip">💥 ${stats.burstDamage}</span>
        `;
      }

      if (stats.isMaxLevel) {
        this.powerProgressFill.style.width = '100%';
        this.powerProgressText.textContent = 'МАКСИМАЛЬНЫЙ УРОВЕНЬ!';
        this.upgradeCostDisplay.textContent = '👑 МАКС.';
        this.upgradeBrawlerBtn.style.filter = 'brightness(0.85)';
        this.upgradeBrawlerBtn.classList.remove('btn-pulse');
      } else {
        const pct = Math.min(100, Math.round((s.stars / stats.upgradeStars) * 100));
        this.powerProgressFill.style.width = `${pct}%`;
        this.powerProgressText.textContent = `${s.stars} / ${stats.upgradeStars} ⭐`;
        this.upgradeCostDisplay.textContent = `💰 ${stats.upgradeCoins}`;

        if (s.canUpgrade(this.selectedBrawlerKey)) {
          this.upgradeBrawlerBtn.style.filter = 'brightness(1.1)';
          this.upgradeBrawlerBtn.classList.add('btn-pulse');
        } else {
          this.upgradeBrawlerBtn.style.filter = 'brightness(0.85)';
          this.upgradeBrawlerBtn.classList.remove('btn-pulse');
        }
      }

      if (this.previewPodium) {
        const ring = this.previewPodium.getObjectByName('podiumRing');
        if (ring && ring.material) {
          ring.material.color.setHex(b.color);
          if (ring.material.emissive) ring.material.emissive.setHex(b.color);
        }
        const holoRing = this.previewPodium.getObjectByName('podiumHoloRing');
        if (holoRing) {
          holoRing.children.forEach(seg => {
            if (seg.material) seg.material.color.setHex(b.color);
          });
        }
        const aura = this.previewPodium.getObjectByName('podiumAura');
        if (aura && aura.material) aura.material.color.setHex(b.color);
      }
      if (this.previewAccentLight) this.previewAccentLight.color.setHex(b.color);
      if (this.previewFloorRing && this.previewFloorRing.material) this.previewFloorRing.material.color.setHex(b.color);
      if (this.previewParticles && this.previewParticles.material) this.previewParticles.material.color.setHex(b.color);

      const stageCard = document.querySelector('.brawler-stage-card');
      if (stageCard && b.rarityColor) {
        stageCard.style.setProperty('--brawler-accent', b.rarityColor);
      }

      if (this.previewMesh && this.previewMesh.parent) {
        this.previewScene.remove(this.previewMesh);
      }
      this.previewMesh = BrawlerModelBuilder.create(this.selectedBrawlerKey);
      this.previewMesh.position.set(0, 0, 0);
      this.previewScene.add(this.previewMesh);
    }
  }

  // ---------------------------------------------------------
  // 3. НАВИГАЦИЯ И КНОПКИ
  // ---------------------------------------------------------
  setupNavigation() {
    const switchTab = (tabId) => {
      if (window.sound) window.sound.playClick();
      document.querySelectorAll('.dock-item').forEach(btn => btn.classList.remove('active'));
      const activeBtn = document.getElementById(tabId);
      if (activeBtn) activeBtn.classList.add('active');

      this.closeAllModals();

      if (tabId === 'navShopBtn') this.shopModal.classList.remove('hidden');
      else if (tabId === 'navBrawlersBtn') this.openBrawlersModal();
      else if (tabId === 'navPassBtn') this.openPassModal();
      else if (tabId === 'navRulesBtn') {
        this.syncAudioButtons();
        this.rulesModal.classList.remove('hidden');
      }
    };

    document.getElementById('navShopBtn').addEventListener('click', () => switchTab('navShopBtn'));
    document.getElementById('navBrawlersBtn').addEventListener('click', () => switchTab('navBrawlersBtn'));
    document.getElementById('navLobbyBtn').addEventListener('click', () => {
      this.closeAllModals();
      document.querySelectorAll('.dock-item').forEach(b => b.classList.remove('active'));
      document.getElementById('navLobbyBtn').classList.add('active');
    });
    document.getElementById('navPassBtn').addEventListener('click', () => switchTab('navPassBtn'));
    document.getElementById('navRulesBtn').addEventListener('click', () => switchTab('navRulesBtn'));
  }

  closeAllModals() {
    const modals = [
      this.brawlersModal, this.passModal, this.shopModal,
      this.questsModal, this.clubModal, this.modeSelectModal,
      this.profileModal, this.leaderboardModal, this.rulesModal,
      this.lootOpeningModal, this.pauseModal
    ];
    modals.forEach(m => { if (m) m.classList.add('hidden'); });
  }

  syncAudioButtons() {
    if (!window.sound) return;
    const sfxText = window.sound.sfxEnabled ? '🔊 ВКЛ' : '🔇 ВЫКЛ';
    const musText = window.sound.musicEnabled ? '🎵 ВКЛ' : '🔇 ВЫКЛ';
    const volVal = Math.round((window.sound.volume || 0.7) * 100);

    const sBtn = document.getElementById('soundToggleBtn');
    const mBtn = document.getElementById('musicToggleBtn');
    const vSlider = document.getElementById('volumeSlider');
    const psBtn = document.getElementById('pauseSfxBtn');
    const pmBtn = document.getElementById('pauseMusicBtn');
    const pvSlider = document.getElementById('pauseVolumeSlider');

    if (sBtn) sBtn.textContent = sfxText;
    if (mBtn) mBtn.textContent = musText;
    if (vSlider) vSlider.value = volVal;
    if (psBtn) psBtn.textContent = sfxText;
    if (pmBtn) pmBtn.textContent = musText;
    if (pvSlider) pvSlider.value = volVal;
  }

  setupButtons() {
    this.playBtn.addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      this.closeAllModals();
      this.mainMenu.classList.add('hidden');
      this.hud.classList.remove('hidden');
      window.game.start(this.selectedBrawlerKey, this.selectedModeKey);
    });

    document.getElementById('prevBrawlerBtn').addEventListener('click', () => this.cycleSelectedBrawler(-1));
    document.getElementById('nextBrawlerBtn').addEventListener('click', () => this.cycleSelectedBrawler(1));

    this.upgradeBrawlerBtn.addEventListener('click', () => {
      const stats = getBrawlerStatsAtLevel(this.selectedBrawlerKey, this.state.getBrawlerLevel(this.selectedBrawlerKey));
      if (stats && stats.isMaxLevel) {
        this.showToast('Чувачок уже прокачан до максимума!', '👑');
        return;
      }
      if (this.state.upgradeBrawler(this.selectedBrawlerKey)) {
        if (window.sound) window.sound.playLevelUp();
        this.triggerBrawlerInteraction();
        this.showToast('Уровень силы повышен! HP, атака и ульта усилены!', '⚡');
        this.updateLobbyUI();
      } else {
        if (window.sound) window.sound.playClick();
        this.showToast('Не хватает бабок 💰 или очков силы ⭐!', '❌');
      }
    });

    document.getElementById('profileWidgetBtn').addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      this.openProfileModal();
    });

    document.getElementById('saveProfileNameBtn').addEventListener('click', () => {
      const inp = document.getElementById('profileNameInput');
      const nextName = (inp.value || '').trim();
      if (nextName.length >= 2) {
        this.state.name = nextName;
        this.state.save();
        if (window.sound) window.sound.playCoin();
        this.updateLobbyUI();
        this.showToast(`Новое прозвище: ${nextName}!`, '✏️');
      } else {
        this.showToast('Введи имя от 2 символов!', '⚠️');
      }
    });

    document.getElementById('brawlPassBtn').addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      this.openPassModal();
    });

    document.getElementById('questsBtn').addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      this.openQuestsModal();
    });

    document.getElementById('dailyChestBtn').addEventListener('click', () => {
      this.openDailyChest();
    });

    document.getElementById('leaderboardBtn').addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      this.openLeaderboardModal();
    });

    document.getElementById('clubBtn').addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      this.openClubModal();
    });

    document.getElementById('settingsBtn').addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      this.syncAudioButtons();
      this.rulesModal.classList.remove('hidden');
    });

    // Настройки звука в меню и на паузе
    const bindSfxToggle = (id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => {
        window.sound.setSfx(!window.sound.sfxEnabled);
        this.syncAudioButtons();
        if (window.sound.sfxEnabled) window.sound.playClick();
      });
    };
    const bindMusicToggle = (id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => {
        window.sound.setMusic(!window.sound.musicEnabled);
        this.syncAudioButtons();
        window.sound.playClick();
      });
    };
    const bindVolume = (id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', (e) => {
        window.sound.setVolume(parseInt(e.target.value, 10) / 100);
        this.syncAudioButtons();
      });
    };

    bindSfxToggle('soundToggleBtn');
    bindSfxToggle('pauseSfxBtn');
    bindMusicToggle('musicToggleBtn');
    bindMusicToggle('pauseMusicBtn');
    bindVolume('volumeSlider');
    bindVolume('pauseVolumeSlider');

    // Пауза в бою
    document.getElementById('pauseBtn').addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      if (window.game) window.game.togglePause();
    });
    document.getElementById('closePauseBtn').addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      if (window.game && window.game.isPaused) window.game.togglePause();
    });
    document.getElementById('resumeMatchBtn').addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      if (window.game && window.game.isPaused) window.game.togglePause();
    });
    document.getElementById('exitMatchBtn').addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      if (window.game) window.game.exitToMenu();
      this.pauseModal.classList.add('hidden');
      this.hud.classList.add('hidden');
      this.mainMenu.classList.remove('hidden');
      this.updateLobbyUI();
    });

    // Выбор режима игры
    document.getElementById('modeSelectBtn').addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      this.modeSelectModal.classList.remove('hidden');
    });

    document.querySelectorAll('#modesGrid .mode-item').forEach(card => {
      card.addEventListener('click', () => {
        const mode = card.dataset.mode;
        if (mode && GAME_MODES[mode]) {
          if (window.sound) window.sound.playClick();
          this.selectedModeKey = mode;
          this.state.selectedMode = mode;
          this.state.save();
          this.modeSelectModal.classList.add('hidden');
          this.updateLobbyUI();
          this.showToast(`Выбран режим: ${GAME_MODES[mode].title}`, GAME_MODES[mode].icon);
        }
      });
    });

    document.getElementById('resultMenuBtn').addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      if (window.game) window.game.exitToMenu();
      this.gameOverModal.classList.add('hidden');
      this.hud.classList.add('hidden');
      this.mainMenu.classList.remove('hidden');
      this.updateLobbyUI();
    });

    this.superBtn.addEventListener('click', () => {
      if (window.game) window.game.triggerSuper();
    });
  }

  setupModals() {
    const bindClose = (btnId, modalId) => {
      const btn = document.getElementById(btnId);
      const modal = document.getElementById(modalId);
      if (btn && modal) {
        btn.addEventListener('click', () => {
          if (window.sound) window.sound.playClick();
          modal.classList.add('hidden');
        });
      }
    };

    bindClose('closeBrawlersBtn', 'brawlersModal');
    bindClose('closePassBtn', 'passModal');
    bindClose('closeShopBtn', 'shopModal');
    bindClose('closeQuestsBtn', 'questsModal');
    bindClose('questsOkBtn', 'questsModal');
    bindClose('closeClubBtn', 'clubModal');
    bindClose('closeModeBtn', 'modeSelectModal');
    bindClose('closeProfileBtn', 'profileModal');
    bindClose('closeLeaderBtn', 'leaderboardModal');
    bindClose('closeRulesBtn', 'rulesModal');
    bindClose('rulesOkBtn', 'rulesModal');

    document.getElementById('shopDailyChestBtn').addEventListener('click', () => this.openDailyChest());
    document.getElementById('shopClaimFreeBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      this.openDailyChest();
    });
    document.getElementById('buyBigBoxBtn').addEventListener('click', () => this.buyChest(30, 200, 60));
    document.getElementById('buyMegaBoxBtn').addEventListener('click', () => this.buyChest(60, 600, 180));
    document.getElementById('buyCoinsBtn').addEventListener('click', () => {
      if (this.state.gems >= 20) {
        this.state.gems -= 20;
        this.state.coins += 1000;
        this.state.save();
        if (window.sound) window.sound.playCoin();
        this.updateLobbyUI();
        this.showToast('Куплен мешок бабок: +1,000 💰!', '💰');
      } else {
        this.showToast('Не хватает брюликов 💎!', '❌');
      }
    });
  }

  // ---------------------------------------------------------
  // 5. КОЛЛЕКЦИЯ БРАТАНЧИКОВ С ПОДРОБНЫМИ ХАРАКТЕРИСТИКАМИ
  // ---------------------------------------------------------
  renderBrawlerDetailStrip(key) {
    const strip = document.getElementById('brawlerDetailStrip');
    const b = BRAWLERS[key];
    if (!strip || !b) return;
    const lvl = this.state.getBrawlerLevel(key);
    const st = getBrawlerStatsAtLevel(key, lvl);
    const atkDesc = b.burstCount > 1 ? `${b.damage} × ${b.burstCount} = ${st.burstDamage}` : `${st.damage}`;

    strip.innerHTML = `
      <div class="detail-strip-top">
        <span class="detail-strip-name">${b.avatarEmoji} ${b.name} (${b.role})</span>
        <span style="color:${b.rarityColor}; font-size:0.78rem; font-weight:900;">${b.rarity.toUpperCase()} • СИЛА ${lvl}</span>
      </div>
      <div class="detail-strip-stats">
        <span class="detail-stat-pill">❤️ HP: ${st.hp}</span>
        <span class="detail-stat-pill">💥 Урон: ${atkDesc}</span>
        <span class="detail-stat-pill">🎯 Дальность: ${b.bulletRange}м</span>
        <span class="detail-stat-pill">👟 Скорость: ${b.speed}</span>
        <span class="detail-stat-pill">⏱️ Перезарядка: ${b.reloadTime}с</span>
      </div>
      <div class="detail-strip-skills">
        <div><b>Атака (${b.attackName || 'Удар'}):</b> ${b.desc}</div>
        <div><b>⚡ Ульта (${b.superName || 'Супер'}):</b> ${b.superDesc}</div>
      </div>
    `;
  }

  openBrawlersModal() {
    const grid = document.getElementById('brawlersGrid');
    const countEl = document.getElementById('brawlersCountTitle');
    const keys = Object.keys(BRAWLERS);
    if (countEl) countEl.textContent = keys.length;
    grid.innerHTML = '';

    this.renderBrawlerDetailStrip(this.selectedBrawlerKey);

    for (const key of keys) {
      const b = BRAWLERS[key];
      const lvl = this.state.getBrawlerLevel(key);
      const stats = getBrawlerStatsAtLevel(key, lvl);

      const card = document.createElement('div');
      card.className = `brawler-card ${key === this.selectedBrawlerKey ? 'selected' : ''}`;
      card.style.borderColor = b.rarityColor;

      const emoji = b.avatarEmoji || '🧢';

      card.innerHTML = `
        <div class="card-3d-badge">${emoji}</div>
        <div class="card-title">${b.name}</div>
        <div class="card-sub" style="color: ${b.rarityColor}; font-weight: bold;">${b.rarity.toUpperCase()} • ${b.role}</div>
        <div class="card-stats-preview">
          <span>❤️ ${stats.hp}</span>
          <span>💥 ${stats.burstDamage}</span>
          <span>⚡ СИЛА ${lvl}</span>
        </div>
      `;

      card.addEventListener('mouseenter', () => this.renderBrawlerDetailStrip(key));
      card.addEventListener('click', () => {
        if (window.sound) window.sound.playClick();
        this.selectedBrawlerKey = key;
        this.state.selectedBrawler = key;
        this.state.save();
        this.updateLobbyUI();
        this.brawlersModal.classList.add('hidden');
        this.showToast(`Выбран чувачок: ${b.name}!`, emoji);
      });

      grid.appendChild(card);
    }

    this.brawlersModal.classList.remove('hidden');
  }

  // ---------------------------------------------------------
  // 6. ДИНАМИЧЕСКИЕ КВЕСТЫ
  // ---------------------------------------------------------
  openQuestsModal() {
    const list = document.getElementById('questsList');
    if (!list) return;
    list.innerHTML = '';

    this.state.quests.forEach((q, idx) => {
      const isDone = q.progress >= q.target;
      const pct = Math.min(100, Math.round((q.progress / q.target) * 100));
      const rIcon = q.rewardType === 'coins' ? '💰' : (q.rewardType === 'gems' ? '💎' : '⭐');

      const card = document.createElement('div');
      card.className = `quest-card ${isDone ? 'ready' : ''}`;
      card.innerHTML = `
        <div class="quest-icon">${q.icon}</div>
        <div class="quest-info">
          <div class="quest-name">${q.name}</div>
          <div class="quest-desc">${q.desc}</div>
          <div class="quest-bar-wrap">
            <div class="quest-bar-fill" style="width: ${pct}%; background: ${isDone ? '#22c55e' : '#3b82f6'};"></div>
            <span class="quest-bar-text">${q.progress.toLocaleString()} / ${q.target.toLocaleString()}</span>
          </div>
        </div>
        ${isDone
          ? `<button class="brawl-btn btn-primary quest-claim-btn" data-qidx="${idx}">ЗАБРАТЬ +${q.rewardAmount}${rIcon}</button>`
          : `<div class="quest-reward-pill">+${q.rewardAmount} ${rIcon}</div>`
        }
      `;
      list.appendChild(card);
    });

    list.querySelectorAll('.quest-claim-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.dataset.qidx, 10);
        const rew = this.state.claimQuest(idx);
        if (rew) {
          if (window.sound) window.sound.playQuestClaim();
          this.showToast('Награда за задание получена! Новое задание готово!', '🎁');
          this.updateLobbyUI();
          this.openQuestsModal();
        }
      });
    });

    this.questsModal.classList.remove('hidden');
  }

  // ---------------------------------------------------------
  // 7. БЛАТНОЙ ПАСС И ЛУТБОКСЫ
  // ---------------------------------------------------------
  openPassModal() {
    const list = document.getElementById('passTrackList');
    list.innerHTML = '';

    const rewards = [
      { tier: 1, label: '200 Монет 💰', icon: '💰' },
      { tier: 2, label: '80 Звёзд ⭐', icon: '⭐' },
      { tier: 3, label: 'Большой Ящик 🎁', icon: '🎁' },
      { tier: 4, label: '350 Монет 💰', icon: '💰' },
      { tier: 5, label: '20 Брюликов 💎', icon: '💎' },
      { tier: 6, label: '140 Звёзд ⭐', icon: '⭐' },
      { tier: 7, label: 'Мега-Ящик 🧰', icon: '🧰' },
      { tier: 8, label: '500 Монет 💰', icon: '💰' },
      { tier: 9, label: '200 Звёзд ⭐', icon: '⭐' },
      { tier: 10, label: 'Двойной Мега-Ящик 👑', icon: '👑' }
    ];

    rewards.forEach(r => {
      const isUnlocked = this.state.passTier >= r.tier;
      const isClaimed = this.state.claimedPass.includes(r.tier);

      const item = document.createElement('div');
      item.className = `pass-tier-item ${isUnlocked ? 'unlocked' : ''} ${isClaimed ? 'claimed' : ''}`;

      let btnHtml = '';
      if (isClaimed) {
        btnHtml = '<span style="color: #64748b; font-size: 0.8rem;">ЗАБРАНО ✔️</span>';
      } else if (isUnlocked) {
        btnHtml = `<button class="brawl-btn btn-primary btn-sm claim-pass-tier" data-tier="${r.tier}">ЗАБРАТЬ!</button>`;
      } else {
        btnHtml = '<span style="color: #94a3b8; font-size: 0.8rem;">🔒 ЗАКРЫТО</span>';
      }

      item.innerHTML = `
        <div class="pass-tier-num">#${r.tier}</div>
        <div class="pass-tier-reward">
          <span class="pass-reward-icon">${r.icon}</span>
          <span>${r.label}</span>
        </div>
        <div>${btnHtml}</div>
      `;

      list.appendChild(item);
    });

    list.querySelectorAll('.claim-pass-tier').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const tier = parseInt(e.currentTarget.dataset.tier, 10);
        this.claimPassReward(tier);
      });
    });

    this.passModal.classList.remove('hidden');
  }

  claimPassReward(tier) {
    if (this.state.claimedPass.includes(tier)) return;
    this.state.claimedPass.push(tier);

    if (tier === 1) this.state.addRewards(200, 0, 0, 0, 0);
    else if (tier === 2) this.state.addRewards(0, 80, 0, 0, 0);
    else if (tier === 3) this.triggerLootUnboxing(250, 60, 5);
    else if (tier === 4) this.state.addRewards(350, 0, 0, 0, 0);
    else if (tier === 5) this.state.addRewards(0, 0, 20, 0, 0);
    else if (tier === 6) this.state.addRewards(0, 140, 0, 0, 0);
    else if (tier === 7) this.triggerLootUnboxing(500, 150, 15);
    else if (tier === 8) this.state.addRewards(500, 0, 0, 0, 0);
    else if (tier === 9) this.state.addRewards(0, 200, 0, 0, 0);
    else if (tier === 10) this.triggerLootUnboxing(1000, 300, 30);

    if (window.sound) window.sound.playCoin();
    this.state.save();
    this.updateLobbyUI();
    this.openPassModal();
  }

  setupLootClaim() {
    const claimBtn = document.getElementById('lootClaimBtn');
    const modal = this.lootOpeningModal;

    const closeLoot = () => {
      if (modal.classList.contains('hidden')) return;
      if (window.sound) window.sound.playCoin();
      modal.classList.add('hidden');
      this.updateLobbyUI();
    };

    if (claimBtn) {
      claimBtn.addEventListener('click', closeLoot);
      claimBtn.addEventListener('touchend', closeLoot);
    }

    modal.addEventListener('click', () => {
      const rewardsCont = document.getElementById('lootRewardsContainer');
      if (rewardsCont && !rewardsCont.classList.contains('hidden')) {
        closeLoot();
      }
    });
  }

  openDailyChest() {
    if (!this.state.isDailyChestReady()) {
      if (window.sound) window.sound.playClick();
      this.showToast(`Сундук перезаряжается (${this.state.getDailyCooldownText()}) — победа обнуляет таймер!`, '⏳');
      return;
    }
    this.state.dailyChestReadyAt = Date.now() + 90 * 1000; // 90 сек или мгновенно за победу
    this.state.save();
    this.updateDailyChestStatusUI();
    this.triggerLootUnboxing(160, 55, 6, 'ДВОРОВОЙ ХАБАР');
  }

  buyChest(gemCost, coins, stars) {
    if (this.state.gems >= gemCost) {
      this.state.gems -= gemCost;
      this.state.save();
      this.shopModal.classList.add('hidden');
      this.triggerLootUnboxing(coins, stars, 10, 'СУНДУК ИЗ МАЛИНЫ');
    } else {
      this.showToast('Не хватает брюликов 💎!', '❌');
    }
  }

  triggerLootUnboxing(coins, stars, gems, title = 'ХАБАР С РАЙОНА') {
    const modal = this.lootOpeningModal;
    const chestAnim = document.getElementById('lootChestAnim');
    const rewardsCont = document.getElementById('lootRewardsContainer');
    const claimBtn = document.getElementById('lootClaimBtn');
    const lootTitle = document.getElementById('lootTitle');

    lootTitle.textContent = title;
    chestAnim.classList.remove('hidden');
    rewardsCont.classList.add('hidden');
    claimBtn.classList.add('hidden');
    modal.classList.remove('hidden');

    if (window.sound) window.sound.playBoxOpen();

    setTimeout(() => {
      chestAnim.classList.add('hidden');
      rewardsCont.innerHTML = `
        <div class="loot-reward-card">
          <div class="loot-reward-card-icon">💰</div>
          <div class="loot-reward-card-amount">+${coins}</div>
          <div style="font-size: 0.65rem; color: #64748b;">Монеты</div>
        </div>
        <div class="loot-reward-card">
          <div class="loot-reward-card-icon">⭐</div>
          <div class="loot-reward-card-amount">+${stars}</div>
          <div style="font-size: 0.65rem; color: #64748b;">Очки силы</div>
        </div>
        <div class="loot-reward-card">
          <div class="loot-reward-card-icon">💎</div>
          <div class="loot-reward-card-amount">+${gems}</div>
          <div style="font-size: 0.65rem; color: #64748b;">Брюлики</div>
        </div>
      `;
      rewardsCont.classList.remove('hidden');
      claimBtn.classList.remove('hidden');

      this.state.addRewards(coins, stars, gems, 0, 40);
      this.updateLobbyUI();
    }, 850);
  }

  // ---------------------------------------------------------
  // 8. ПРОФИЛЬ, БАНДА И ДИНАМИЧЕСКИЙ ТОП РАЙОНА
  // ---------------------------------------------------------
  openProfileModal() {
    const s = this.state;
    const bCount = Object.keys(BRAWLERS).length;
    const selB = BRAWLERS[this.selectedBrawlerKey];

    document.getElementById('profileAvatarBig').textContent = (selB && selB.avatarEmoji) || '🧢';
    document.getElementById('profileNameInput').value = s.name;
    document.getElementById('profileRankTitle').textContent = s.getRankTitle();
    document.getElementById('profileStatTrophies').textContent = s.trophies.toLocaleString();
    document.getElementById('profileStatWins').textContent = s.wins.toLocaleString();
    document.getElementById('profileStatBrawlers').textContent = `${bCount} / ${bCount}`;
    document.getElementById('profileStatKills').textContent = s.totalKills.toLocaleString();
    document.getElementById('profileStatMatches').textContent = s.matchesPlayed.toLocaleString();
    document.getElementById('profileStatDamage').textContent = s.totalDamage.toLocaleString();
    this.profileModal.classList.remove('hidden');
  }

  openLeaderboardModal() {
    const rivals = [
      { name: 'Вася Авторитет', trophies: 3450, isMe: false },
      { name: 'Димон Бритый', trophies: 2820, isMe: false },
      { name: 'Сеня Форточник', trophies: 1480, isMe: false },
      { name: 'Лёха Кастет', trophies: 940, isMe: false },
      { name: 'Толик Бугор', trophies: 620, isMe: false },
      { name: `${this.state.name} (Ты)`, trophies: this.state.trophies, isMe: true }
    ].sort((a, b) => b.trophies - a.trophies);

    const list = document.getElementById('leaderboardList');
    list.innerHTML = rivals.map((entry, idx) => {
      const medal = idx === 0 ? '🥇 1' : (idx === 1 ? '🥈 2' : (idx === 2 ? '🥉 3' : `${idx + 1}`));
      return `
        <div class="leaderboard-item ${entry.isMe ? 'me' : ''}">
          <span class="leader-rank">${medal}</span>
          <span>${entry.name}</span>
          <span class="leader-trophies">🏆 ${entry.trophies.toLocaleString()}</span>
        </div>
      `;
    }).join('');

    this.leaderboardModal.classList.remove('hidden');
  }

  openClubModal() {
    const members = [
      { role: 'ГЛАВАРЬ', roleCls: 'leader', name: 'Вася Авторитет', trophies: 3450, me: false },
      { role: 'ЗАМ', roleCls: '', name: 'Димон Бритый', trophies: 2820, me: false },
      { role: 'ТЫ', roleCls: 'elder', name: this.state.name, trophies: this.state.trophies, me: true },
      { role: 'БРАТОК', roleCls: '', name: 'Сеня Форточник', trophies: 1480, me: false },
      { role: 'БРАТОК', roleCls: '', name: 'Лёха Кастет', trophies: 940, me: false }
    ].sort((a, b) => b.trophies - a.trophies);

    const total = members.reduce((sum, m) => sum + m.trophies, 0);
    const totalEl = document.getElementById('clubTotalTrophies');
    if (totalEl) totalEl.textContent = `🏆 ${total.toLocaleString()}`;

    const listEl = document.getElementById('clubMembersList');
    if (listEl) {
      listEl.innerHTML = members.map(m => `
        <div class="club-member-row ${m.me ? 'me' : ''}">
          <span class="member-role ${m.roleCls}">${m.role}</span>
          <span class="member-name">${m.name}</span>
          <span class="member-trophies">🏆 ${m.trophies.toLocaleString()}</span>
        </div>
      `).join('');
    }
    this.clubModal.classList.remove('hidden');
  }

  // ---------------------------------------------------------
  // 9. СЕНСОРНОЕ УПРАВЛЕНИЕ И МАТЧЕВЫЙ HUD
  // ---------------------------------------------------------
  setupTouchControls() {
    const moveBase = document.getElementById('moveJoystickBase');
    const moveThumb = document.getElementById('moveJoystickThumb');
    let moveTouchId = null;
    let moveCenter = { x: 0, y: 0 };
    const maxRadius = 50;

    const handleMoveTouch = (clientX, clientY) => {
      const dx = clientX - moveCenter.x;
      const dy = clientY - moveCenter.y;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const clampedDist = Math.min(dist, maxRadius);

      moveThumb.style.transform = `translate(${Math.cos(angle) * clampedDist}px, ${Math.sin(angle) * clampedDist}px)`;

      if (window.game) {
        window.game.input.moveX = dx / (dist || 1);
        window.game.input.moveZ = dy / (dist || 1);
      }
    };

    const onMoveTouchStart = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        if (moveTouchId === null) {
          moveTouchId = touch.identifier;
          const rect = moveBase.getBoundingClientRect();
          moveCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
          handleMoveTouch(touch.clientX, touch.clientY);
        }
      }
    };
    const onMoveTouchMove = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === moveTouchId) {
          handleMoveTouch(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
          break;
        }
      }
    };
    const onMoveTouchEnd = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === moveTouchId) {
          moveTouchId = null;
          moveThumb.style.transform = 'translate(0px, 0px)';
          if (window.game) {
            window.game.input.moveX = 0;
            window.game.input.moveZ = 0;
          }
          break;
        }
      }
    };

    moveBase.addEventListener('touchstart', onMoveTouchStart, { passive: false });
    window.addEventListener('touchmove', onMoveTouchMove, { passive: false });
    window.addEventListener('touchend', onMoveTouchEnd, { passive: false });
    window.addEventListener('touchcancel', onMoveTouchEnd, { passive: false });

    const attackBase = document.getElementById('attackJoystickBase');
    const attackThumb = document.getElementById('attackJoystickThumb');
    let attackTouchId = null;
    let attackCenter = { x: 0, y: 0 };
    let didDragAim = false;

    const handleAttackTouch = (clientX, clientY) => {
      const dx = clientX - attackCenter.x;
      const dy = clientY - attackCenter.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 15) {
        didDragAim = true;
        const angle = Math.atan2(dy, dx);
        const clampedDist = Math.min(dist, maxRadius);
        attackThumb.style.transform = `translate(${Math.cos(angle) * clampedDist}px, ${Math.sin(angle) * clampedDist}px)`;

        if (window.game) {
          window.game.input.isAiming = true;
          window.game.input.aimX = dx;
          window.game.input.aimZ = dy;
        }
      }
    };

    const onAttackTouchStart = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        if (attackTouchId === null) {
          attackTouchId = touch.identifier;
          didDragAim = false;
          const rect = attackBase.getBoundingClientRect();
          attackCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        }
      }
    };
    const onAttackTouchMove = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === attackTouchId) {
          handleAttackTouch(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
          break;
        }
      }
    };
    const onAttackTouchEnd = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === attackTouchId) {
          attackTouchId = null;
          attackThumb.style.transform = 'translate(0px, 0px)';

          if (window.game) {
            if (didDragAim) window.game.player.fire(window.game.player.mesh.rotation.y);
            else window.game.quickFire();
            window.game.input.isAiming = false;
          }
          break;
        }
      }
    };

    attackBase.addEventListener('touchstart', onAttackTouchStart, { passive: false });
    window.addEventListener('touchmove', onAttackTouchMove, { passive: false });
    window.addEventListener('touchend', onAttackTouchEnd, { passive: false });
    window.addEventListener('touchcancel', onAttackTouchEnd, { passive: false });
  }

  updateHUD(player, aliveCount, engine) {
    if (!player) return;

    const g = engine || window.game;
    const showStartBanner = this.startBannerUntil && performance.now() < this.startBannerUntil;

    if (g && g.gameMode === 'gemgrab') {
      this.aliveCountEl.textContent = `МЫ ${g.modeState.blueGems} : ${g.modeState.redGems} ВРАГИ`;
      this.powerCubeCountEl.textContent = `${player.carriedGems || 0}`;
      if (this.centerMatchBanner) {
        if (player.isDead) {
          this.centerMatchBanner.textContent = `💀 ВОЗРОЖДЕНИЕ: ${Math.max(1, Math.ceil(player.respawnTimer))}с`;
          this.centerMatchBanner.classList.remove('hidden');
        } else if (g.modeState.countdownTeam > 0) {
          const teamText = g.modeState.countdownTeam === 1 ? 'ПОБЕДА ЧЕРЕЗ' : 'ВРАГ ПОБЕДИТ ЧЕРЕЗ';
          this.centerMatchBanner.textContent = `⏳ ${teamText} ${Math.max(1, Math.ceil(g.modeState.countdownTimer))}с!`;
          this.centerMatchBanner.classList.remove('hidden');
        } else if (!showStartBanner) {
          this.centerMatchBanner.classList.add('hidden');
        }
      }
    } else if (g && g.gameMode === 'blitz') {
      const secs = Math.ceil(g.modeState.blitzTimer || 0);
      this.aliveCountEl.textContent = `⏱️ ${secs}с • 💀 ${player.kills}`;
      this.powerCubeCountEl.textContent = `${player.powerCubes}`;
      if (this.centerMatchBanner) {
        if (player.isDead) {
          this.centerMatchBanner.textContent = `💀 ВОЗРОЖДЕНИЕ: ${Math.max(1, Math.ceil(player.respawnTimer))}с`;
          this.centerMatchBanner.classList.remove('hidden');
        } else if (!showStartBanner) {
          this.centerMatchBanner.classList.add('hidden');
        }
      }
    } else {
      this.aliveCountEl.textContent = `Живых: ${aliveCount}`;
      this.powerCubeCountEl.textContent = `${player.powerCubes}`;
      if (this.centerMatchBanner && !showStartBanner) {
        this.centerMatchBanner.classList.add('hidden');
      }
    }

    // Панель HP + Патроны
    if (this.hudHpText && this.hudHpFill && this.hudKillsText) {
      this.hudHpText.textContent = `${Math.round(player.hp)} / ${player.maxHp}`;
      this.hudKillsText.textContent = `💀 ${player.kills}`;
      const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
      this.hudHpFill.style.width = `${hpPct}%`;
      this.hudHpFill.style.background = hpPct < 30
        ? 'linear-gradient(90deg, #dc2626, #ef4444)'
        : 'linear-gradient(90deg, #16a34a, #4ade80)';
    }

    if (this.hudAmmoRow) {
      const fills = this.hudAmmoRow.querySelectorAll('.hud-ammo-fill');
      fills.forEach((fill, idx) => {
        if (idx < player.ammo) {
          fill.style.width = '100%';
          fill.style.opacity = '1';
        } else if (idx === player.ammo) {
          const p = Math.min(100, (player.reloadTimer / player.reloadSpeed) * 100);
          fill.style.width = `${p}%`;
          fill.style.opacity = '0.72';
        } else {
          fill.style.width = '0%';
        }
      });
    }

    const pct = Math.min(1, player.superPoints / player.superRequirement);
    this.superFill.style.height = `${pct * 100}%`;

    if (player.isSuperReady) {
      this.superBtn.classList.remove('disabled');
      this.superBtn.classList.add('ready');
    } else {
      this.superBtn.classList.add('disabled');
      this.superBtn.classList.remove('ready');
    }
  }

  updateMatchHUD(player, aliveCount, engine) {
    return this.updateHUD(player, aliveCount, engine);
  }

  addKillFeed(killer, victim) {
    const item = document.createElement('div');
    item.className = 'kill-feed-item';
    item.textContent = `💥 ${killer} уделал ${victim}!`;
    this.killFeed.appendChild(item);

    setTimeout(() => {
      if (item.parentNode) item.parentNode.removeChild(item);
    }, 3600);
  }

  showGameOver(isVictory, rank, playerOrKills, matchStatsOrCubes) {
    if (window.sound) window.sound.stopMusic();
    this.pauseModal.classList.add('hidden');
    this.gameOverModal.classList.remove('hidden');

    let rewardCoins = 35;
    let rewardTrophies = 2;
    let rewardTokens = 25;

    const player = (playerOrKills && typeof playerOrKills === 'object') ? playerOrKills : {
      kills: typeof playerOrKills === 'number' ? playerOrKills : 0,
      powerCubes: typeof matchStatsOrCubes === 'number' ? matchStatsOrCubes : 0,
      config: (window.game && window.game.player) ? window.game.player.config : { quote: 'На районе свои законы!' }
    };
    const mStats = (matchStatsOrCubes && typeof matchStatsOrCubes === 'object')
      ? matchStatsOrCubes
      : (window.game ? window.game.matchStats : {});

    const kills = player.kills || 0;
    const cubes = (window.game && window.game.gameMode === 'gemgrab') ? (mStats.gemsCollected || 0) : (player.powerCubes || 0);
    const dmg = mStats.damageDealt || 0;
    const quote = (player.config && player.config.quote) ? player.config.quote : 'На районе свои законы!';

    if (isVictory) {
      document.getElementById('resultBanner').textContent = 'ПОБЕДА!';
      document.getElementById('resultBanner').style.color = '#facc15';
      document.getElementById('resultRank').textContent = 'ТОП #1 НА РАЙОНЕ';
      document.getElementById('resultQuote').textContent = `«${quote}»`;
      if (window.sound) window.sound.playVictory();
      rewardCoins = 130;
      rewardTrophies = 12;
      rewardTokens = 65;
      this.state.wins++;
    } else {
      document.getElementById('resultBanner').textContent = 'ОПАЧКИ!';
      document.getElementById('resultBanner').style.color = '#ef4444';
      document.getElementById('resultRank').textContent = `МЕСТО #${rank}`;
      document.getElementById('resultQuote').textContent = '«Бывает, братуха... В следующий раз покажем им!»';
      if (rank <= 3) {
        rewardCoins = 75;
        rewardTrophies = 6;
        rewardTokens = 40;
      }
    }

    this.state.recordMatchStats(isVictory, mStats);
    this.state.addRewards(rewardCoins, 15, isVictory ? 2 : 0, rewardTrophies, rewardTokens);

    document.getElementById('statKills').textContent = kills;
    document.getElementById('statStars').textContent = cubes;
    const dmgEl = document.getElementById('statDamage');
    if (dmgEl) dmgEl.textContent = dmg.toLocaleString();

    const rewRow = document.getElementById('resultRewardsRow');
    if (rewRow) {
      rewRow.innerHTML = `
        <div class="result-reward-pill">🏆 +${rewardTrophies} Кубков</div>
        <div class="result-reward-pill">💰 +${rewardCoins} Монет</div>
        <div class="result-reward-pill">🎖️ +${rewardTokens} Пасс</div>
      `;
    }
  }
}

function bootGame() {
  if (window.__gameBooted) return;
  window.__gameBooted = true;
  const container = document.getElementById('game-container');
  window.game = new Game3DEngine(container);
  window.ui = new UIManager();
}

if (document.readyState === 'loading') {
  window.addEventListener('DOMContentLoaded', bootGame);
} else {
  bootGame();
}
