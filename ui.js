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
    map: 'Карта: Ночной Автосервис',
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

const TROPHY_ROAD_MILESTONES = [
  { id: 'tr_100', trophies: 100, icon: '💰', label: '150 Монет 💰', coins: 150, stars: 0, gems: 0, box: false },
  { id: 'tr_250', trophies: 250, icon: '⭐', label: '60 Звёзд ⭐', coins: 0, stars: 60, gems: 0, box: false },
  { id: 'tr_500', trophies: 500, icon: '🎁', label: 'Большой Ящик 🎁', coins: 220, stars: 70, gems: 8, box: true },
  { id: 'tr_800', trophies: 800, icon: '💪', label: '280 Монет 💰 + Ранг «Бывалый»', coins: 280, stars: 0, gems: 0, box: false },
  { id: 'tr_1000', trophies: 1000, icon: '💎', label: '15 Брюликов 💎', coins: 0, stars: 0, gems: 15, box: false },
  { id: 'tr_1350', trophies: 1350, icon: '⭐', label: '120 Звёзд ⭐', coins: 0, stars: 120, gems: 0, box: false },
  { id: 'tr_1500', trophies: 1500, icon: '🧰', label: 'Мега-Ящик 🧰 + Ранг «Смотрящий»', coins: 480, stars: 150, gems: 12, box: true },
  { id: 'tr_1800', trophies: 1800, icon: '💰', label: '450 Монет 💰', coins: 450, stars: 0, gems: 0, box: false },
  { id: 'tr_2100', trophies: 2100, icon: '💎', label: '25 Брюликов 💎', coins: 0, stars: 0, gems: 25, box: false },
  { id: 'tr_2500', trophies: 2500, icon: '👑', label: 'Царский Ящик 👑', coins: 700, stars: 220, gems: 20, box: true },
  { id: 'tr_3000', trophies: 3000, icon: '🔥', label: '300 Звёзд ⭐ + 35 💎', coins: 0, stars: 300, gems: 35, box: false },
  { id: 'tr_4000', trophies: 4000, icon: '🏆', label: 'Легендарный Сейф 🏆', coins: 1200, stars: 400, gems: 50, box: true }
];

const MAX_PASS_TIER = 15;
const PASS_REWARDS = [
  { tier: 1, label: '200 Монет 💰', icon: '💰', coins: 200, stars: 0, gems: 0, box: false },
  { tier: 2, label: '80 Звёзд ⭐', icon: '⭐', coins: 0, stars: 80, gems: 0, box: false },
  { tier: 3, label: 'Большой Ящик 🎁', icon: '🎁', coins: 250, stars: 65, gems: 6, box: true },
  { tier: 4, label: '350 Монет 💰', icon: '💰', coins: 350, stars: 0, gems: 0, box: false },
  { tier: 5, label: '20 Брюликов 💎', icon: '💎', coins: 0, stars: 0, gems: 20, box: false },
  { tier: 6, label: '140 Звёзд ⭐', icon: '⭐', coins: 0, stars: 140, gems: 0, box: false },
  { tier: 7, label: 'Мега-Ящик 🧰', icon: '🧰', coins: 500, stars: 150, gems: 15, box: true },
  { tier: 8, label: '500 Монет 💰', icon: '💰', coins: 500, stars: 0, gems: 0, box: false },
  { tier: 9, label: '200 Звёзд ⭐', icon: '⭐', coins: 0, stars: 200, gems: 0, box: false },
  { tier: 10, label: 'Двойной Мега-Ящик 👑', icon: '👑', coins: 900, stars: 280, gems: 25, box: true },
  { tier: 11, label: '650 Монет 💰', icon: '💰', coins: 650, stars: 0, gems: 0, box: false },
  { tier: 12, label: '240 Звёзд ⭐', icon: '⭐', coins: 0, stars: 240, gems: 0, box: false },
  { tier: 13, label: '30 Брюликов 💎', icon: '💎', coins: 0, stars: 0, gems: 30, box: false },
  { tier: 14, label: '800 Монет 💰', icon: '💰', coins: 800, stars: 0, gems: 0, box: false },
  { tier: 15, label: 'Королевский Ящик 🏆', icon: '🏆', coins: 1200, stars: 350, gems: 40, box: true }
];

// =========================================================
// УПРАВЛЕНИЕ СОХРАНЕНИЕМ И РЕСУРСАМИ ИГРОКА (PLAYER STATE)
// =========================================================
class PlayerState {
  constructor() {
    this.setDefaults();
    this.load();
  }

  setDefaults() {
    this.name = 'Братан #1';
    this.avatar = 'kolyan';
    this.customAvatar = null;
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
    this.bonusBoxesReady = 0;
    this.levels = {
      kolyan: 3, mishanya: 2, senya: 1, don: 1,
      vasya: 1, zurab: 1, lyuska: 1, fedya: 1, zhora: 1, arkasha: 1
    };
    this.unlockedSkins = {};
    this.selectedSkins = {};
    if (typeof BRAWLERS !== 'undefined') {
      for (const k of Object.keys(BRAWLERS)) {
        this.unlockedSkins[k] = ['default'];
        this.selectedSkins[k] = 'default';
      }
    }
    this.claimedPass = [1, 2];
    this.claimedTrophyRoad = ['tr_100', 'tr_250'];
    this.dailyChestReadyAt = 0;
    this.selectedBrawler = 'kolyan';
    this.selectedMode = 'showdown';
    this.quests = [
      { ...QUEST_POOL[0], progress: 0 },
      { ...QUEST_POOL[1], progress: 3400 },
      { ...QUEST_POOL[2], progress: 2 }
    ];
  }

  load() {
    try {
      const saved = localStorage.getItem('brawl_bros_save_v3') || localStorage.getItem('brawl_bros_save_v2');
      if (saved) {
        const data = JSON.parse(saved);
        if (data.name) this.name = data.name;
        if (data.customAvatar !== undefined) this.customAvatar = data.customAvatar;
        if (data.coins !== undefined) this.coins = data.coins;
        if (data.gems !== undefined) this.gems = data.gems;
        if (data.stars !== undefined) this.stars = data.stars;
        if (data.trophies !== undefined) this.trophies = data.trophies;
        if (data.wins !== undefined) this.wins = data.wins;
        if (data.matchesPlayed !== undefined) this.matchesPlayed = data.matchesPlayed;
        if (data.totalKills !== undefined) this.totalKills = data.totalKills;
        if (data.totalDamage !== undefined) this.totalDamage = data.totalDamage;
        if (data.passTier !== undefined) this.passTier = Math.min(MAX_PASS_TIER, data.passTier);
        if (data.passTokens !== undefined) this.passTokens = data.passTokens;
        if (data.bonusBoxesReady !== undefined) this.bonusBoxesReady = data.bonusBoxesReady;
        if (data.levels) this.levels = Object.assign(this.levels, data.levels);
        if (data.unlockedSkins) this.unlockedSkins = Object.assign(this.unlockedSkins, data.unlockedSkins);
        if (data.selectedSkins) this.selectedSkins = Object.assign(this.selectedSkins, data.selectedSkins);
        if (typeof BRAWLERS !== 'undefined') {
          for (const k of Object.keys(BRAWLERS)) {
            if (!this.levels[k]) this.levels[k] = 1;
            if (!Array.isArray(this.unlockedSkins[k])) this.unlockedSkins[k] = ['default'];
            if (!this.selectedSkins[k]) this.selectedSkins[k] = 'default';
          }
        }
        if (data.claimedPass) this.claimedPass = data.claimedPass;
        if (data.claimedTrophyRoad) this.claimedTrophyRoad = data.claimedTrophyRoad;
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
        customAvatar: this.customAvatar,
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
        bonusBoxesReady: this.bonusBoxesReady,
        levels: this.levels,
        unlockedSkins: this.unlockedSkins,
        selectedSkins: this.selectedSkins,
        claimedPass: this.claimedPass,
        claimedTrophyRoad: this.claimedTrophyRoad,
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

  resetToFresh() {
    this.setDefaults();
    this.coins = 500;
    this.gems = 30;
    this.stars = 100;
    this.trophies = 0;
    this.wins = 0;
    this.matchesPlayed = 0;
    this.totalKills = 0;
    this.totalDamage = 0;
    this.passTier = 0;
    this.passTokens = 0;
    this.bonusBoxesReady = 0;
    this.claimedPass = [];
    this.claimedTrophyRoad = [];
    for (const k of Object.keys(this.levels)) {
      this.levels[k] = 1;
    }
    this.save();
  }

  addRewards(coins = 0, stars = 0, gems = 0, trophies = 0, tokens = 0) {
    this.coins += coins;
    this.stars += stars;
    this.gems += gems;
    this.trophies = Math.max(0, this.trophies + trophies);
    this.passTokens += tokens;

    while (this.passTokens >= 100 && this.passTier < MAX_PASS_TIER) {
      this.passTokens -= 100;
      this.passTier++;
    }
    while (this.passTier >= MAX_PASS_TIER && this.passTokens >= 100) {
      this.passTokens -= 100;
      this.bonusBoxesReady = (this.bonusBoxesReady || 0) + 1;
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
      this.dailyChestReadyAt = 0;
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
    if (this.bonusBoxesReady > 0) return true;
    for (let t = 1; t <= this.passTier; t++) {
      if (!this.claimedPass.includes(t)) return true;
    }
    return false;
  }

  hasUnclaimedTrophyRoad() {
    return TROPHY_ROAD_MILESTONES.some(m => this.trophies >= m.trophies && !this.claimedTrophyRoad.includes(m.id));
  }

  getNextTrophyMilestone() {
    return TROPHY_ROAD_MILESTONES.find(m => this.trophies < m.trophies) || TROPHY_ROAD_MILESTONES[TROPHY_ROAD_MILESTONES.length - 1];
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

  isSkinUnlocked(brawlerId, skinId) {
    if (skinId === 'default') return true;
    return Array.isArray(this.unlockedSkins[brawlerId]) && this.unlockedSkins[brawlerId].includes(skinId);
  }

  getSelectedSkin(brawlerId) {
    const s = this.selectedSkins[brawlerId] || 'default';
    return this.isSkinUnlocked(brawlerId, s) ? s : 'default';
  }

  selectOrBuySkin(brawlerId, skinObj) {
    if (!skinObj) return { ok: false, reason: 'missing' };
    if (this.isSkinUnlocked(brawlerId, skinObj.id)) {
      this.selectedSkins[brawlerId] = skinObj.id;
      this.save();
      return { ok: true, bought: false };
    }
    if (skinObj.costType === 'coins') {
      if (this.coins < skinObj.cost) return { ok: false, reason: 'coins' };
      this.coins -= skinObj.cost;
    } else if (skinObj.costType === 'gems') {
      if (this.gems < skinObj.cost) return { ok: false, reason: 'gems' };
      this.gems -= skinObj.cost;
    }
    if (!Array.isArray(this.unlockedSkins[brawlerId])) this.unlockedSkins[brawlerId] = ['default'];
    this.unlockedSkins[brawlerId].push(skinObj.id);
    this.selectedSkins[brawlerId] = skinObj.id;
    this.save();
    return { ok: true, bought: true };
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
    this.touchControlMode = localStorage.getItem('brawl_bros_touch_mode') || 'auto'; // 'auto' | 'always'
    this.hasUsedTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    this.resetConfirmUntil = 0;

    this.toastEl = document.getElementById('inGameToast');
    this.toastIcon = document.getElementById('toastIcon');
    this.toastMessage = document.getElementById('toastMessage');
    this.toastTimer = null;

    this.damageVignette = document.getElementById('damageVignette');
    this.vignetteTimer = null;

    this.mainMenu = document.getElementById('mainMenu');
    this.hud = document.getElementById('hud');

    this.brawlersModal = document.getElementById('brawlersModal');
    this.trophyRoadModal = document.getElementById('trophyRoadModal');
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
    this.trophyRoadNextLabel = document.getElementById('trophyRoadNextLabel');
    this.trophyRoadClaimDot = document.getElementById('trophyRoadClaimDot');
    this.playerStarsDisplay = document.getElementById('playerStarsDisplay');
    this.playerCoinsDisplay = document.getElementById('playerCoinsDisplay');
    this.playerGemsDisplay = document.getElementById('playerGemsDisplay');
    this.profileAvatarIcon = document.getElementById('profileAvatarIcon');

    this.previewContainer = document.getElementById('preview3DContainer');
    this.previewClass = document.getElementById('previewClass');
    this.previewPowerLevel = document.getElementById('previewPowerLevel');
    this.previewName = document.getElementById('previewName');
    this.previewMiniStats = document.getElementById('previewMiniStats');
    this.previewStarPowerBadge = document.getElementById('previewStarPowerBadge');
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
    this.previewPopScale = 1.0;
    this.isDraggingPreview = false;
    this.prevDragX = 0;
    this.jumpVelocity = 0;
    this.jumpY = 0;
    this.inspectedBrawlerKey = this.selectedBrawlerKey;

    this.aliveCountEl = document.getElementById('aliveCount');
    this.modeHudIcon = document.getElementById('modeHudIcon');
    this.hudCubeIcon = document.getElementById('hudCubeIcon');
    this.powerCubeCountEl = document.getElementById('powerCubeCount');
    this.centerMatchBanner = document.getElementById('centerMatchBanner');
    this.blitzStandingsStrip = document.getElementById('blitzStandingsStrip');
    this.hudFpsBadge = document.getElementById('hudFpsBadge');
    this.hudBrawlerName = document.getElementById('hudBrawlerName');
    this.hudHpText = document.getElementById('hudHpText');
    this.hudKillsText = document.getElementById('hudKillsText');
    this.hudHpFill = document.getElementById('hudHpFill');
    this.hudAmmoRow = document.getElementById('hudAmmoRow');
    this.superBtn = document.getElementById('superBtn');
    this.superFill = document.getElementById('superFill');
    this.killFeed = document.getElementById('killFeed');
    this.touchControlsEl = document.getElementById('touchControls');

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
    this.syncSettingsUI();
    this.updateLobbyUI();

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
    }, 2500);
  }

  showMatchAlert(text, durationMs = 2200) {
    if (!this.centerMatchBanner) return;
    this.startBannerUntil = performance.now() + durationMs;
    this.centerMatchBanner.textContent = text;
    this.centerMatchBanner.classList.remove('hidden');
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
    this.startBannerUntil = performance.now() + 1900;
    if (this.modeHudIcon) {
      this.modeHudIcon.textContent = modeKey === 'gemgrab' ? '💎' : (modeKey === 'blitz' ? '⏱️' : '👥');
    }
    if (this.hudCubeIcon) {
      this.hudCubeIcon.textContent = modeKey === 'gemgrab' ? '💎' : '⭐';
    }
    if (this.hudBrawlerName && BRAWLERS[this.selectedBrawlerKey]) {
      this.hudBrawlerName.textContent = BRAWLERS[this.selectedBrawlerKey].name.split(' ')[0];
    }
    if (this.blitzStandingsStrip) {
      this.blitzStandingsStrip.classList.toggle('hidden', modeKey !== 'blitz');
    }
    if (this.hudFpsBadge && window.game) {
      this.hudFpsBadge.classList.toggle('hidden', !window.game.settings.showFps);
    }
    if (this.centerMatchBanner) {
      this.centerMatchBanner.textContent = modeKey === 'gemgrab' ? '💎 ЗАХВАТ МАЛИНЫ: ДЕРЖИ ЦЕНТР!'
        : (modeKey === 'blitz' ? '⚡ УЛИЧНЫЙ БЛИЦ: 90 СЕКУНД!' : '⚡ РАЗБОРКА НАЧАЛАСЬ!');
      this.centerMatchBanner.classList.remove('hidden');
    }
    this.applyTouchControlsVisibility();
  }

  setPauseOverlay(show) {
    if (!this.pauseModal) return;
    this.syncAudioButtons();
    this.syncSettingsUI();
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
    const updatePreviewCamera = (vw, vh) => {
      const asp = vw / Math.max(1, vh);
      this.previewCamera.aspect = asp;
      if (asp < 0.85) {
        this.previewCamera.position.set(0, 3.4, 15.8);
        this.previewCamera.lookAt(0, 0.15, 0);
      } else if (vh < 500) {
        this.previewCamera.position.set(0, 3.05, 13.8);
        this.previewCamera.lookAt(0, -0.55, 0);
      } else {
        this.previewCamera.position.set(0, 3.15, 11.4);
        this.previewCamera.lookAt(0, 0.55, 0);
      }
      this.previewCamera.updateProjectionMatrix();
    };
    updatePreviewCamera(w, h);

    this.previewRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.previewRenderer.setSize(w, h);
    this.previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.previewRenderer.shadowMap.enabled = true;
    this.previewRenderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.previewRenderer.outputEncoding = THREE.sRGBEncoding;
    this.previewRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.previewRenderer.toneMappingExposure = 0.94;
    container.appendChild(this.previewRenderer.domElement);

    const previewEnv = typeof TextureFactory !== 'undefined' ? TextureFactory.createEnvironmentMap(this.previewRenderer) : null;
    if (previewEnv) this.previewScene.environment = previewEnv;

    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x090d1a, 0.45);
    if (typeof setSRGBHex === 'function') {
      setSRGBHex(hemi.color, 0x93c5fd);
      setSRGBHex(hemi.groundColor, 0x090d1a);
    }
    this.previewScene.add(hemi);

    const amb = new THREE.AmbientLight(0xffffff, 0.14);
    this.previewScene.add(amb);

    const dirLight = new THREE.DirectionalLight(0xfff1dc, 1.05);
    if (typeof setSRGBHex === 'function') setSRGBHex(dirLight.color, 0xfff1dc);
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
    dirLight.shadow.bias = -0.0008;
    this.previewScene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.92);
    if (typeof setSRGBHex === 'function') setSRGBHex(rimLight.color, 0x38bdf8);
    rimLight.position.set(-5.5, 5.5, -6);
    this.previewScene.add(rimLight);

    this.previewAccentLight = new THREE.PointLight(0x38bdf8, 1.15, 14);
    if (typeof setSRGBHex === 'function') setSRGBHex(this.previewAccentLight.color, 0x38bdf8);
    this.previewAccentLight.position.set(0, 1.4, 2.8);
    this.previewScene.add(this.previewAccentLight);

    // Лёгкий объёмный луч софита над подиумом
    const spotBeamMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.065,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    if (typeof applySRGB === 'function') applySRGB(spotBeamMat);
    this.previewSpotBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 3.6, 8.2, 24, 1, true),
      spotBeamMat
    );
    this.previewSpotBeam.position.set(0, 3.5, 0);
    this.previewScene.add(this.previewSpotBeam);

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
      map: floorTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    this.previewFloorRing = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), floorMat);
    this.previewFloorRing.rotation.x = -Math.PI * 0.5;
    this.previewFloorRing.position.y = -0.49;
    this.previewScene.add(this.previewFloorRing);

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
      size: 0.24,
      map: new THREE.CanvasTexture(spCanvas),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    if (typeof applySRGB === 'function') applySRGB(pMat);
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
        updatePreviewCamera(nw, nh);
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
        if (this.previewPopScale < 1.0) {
          this.previewPopScale = Math.min(1.0, this.previewPopScale + 0.06);
        }
        const s = this.previewPopScale;
        this.previewMesh.scale.set(s, s, s);

        const idleBounce = Math.sin(now * 0.0035) * 0.05;
        this.previewMesh.position.y = this.jumpY + idleBounce;
        this.previewMesh.rotation.y = this.previewRotationY;

        // Живое покачивание рук и оружия на витрине
        const ud = this.previewMesh.userData || {};
        if (ud.handsGroup) {
          ud.handsGroup.position.y = Math.sin(now * 0.0045) * 0.04;
          ud.handsGroup.rotation.x = Math.sin(now * 0.003) * 0.05;
        }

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
    this.jumpVelocity = 0.32;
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
    this.previewPopScale = 0.65;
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

    const nextTr = s.getNextTrophyMilestone();
    if (this.trophyProgressFill && nextTr) {
      const roadPct = Math.min(100, Math.round((s.trophies / nextTr.trophies) * 100));
      this.trophyProgressFill.style.width = `${Math.max(8, roadPct)}%`;
    }
    if (this.trophyRoadNextLabel && nextTr) {
      this.trophyRoadNextLabel.textContent = s.hasUnclaimedTrophyRoad()
        ? '🎁 ЗАБЕРИ!'
        : `ДО ${nextTr.trophies} 🏆`;
    }
    if (this.trophyRoadClaimDot) {
      this.trophyRoadClaimDot.classList.toggle('hidden', !s.hasUnclaimedTrophyRoad());
    }

    this.playerStarsDisplay.textContent = s.stars.toLocaleString();
    this.playerCoinsDisplay.textContent = s.coins.toLocaleString();
    this.playerGemsDisplay.textContent = s.gems.toLocaleString();

    const selBrawler = typeof BRAWLERS !== 'undefined' ? BRAWLERS[this.selectedBrawlerKey] : null;
    this.profileAvatarIcon.textContent = s.customAvatar || (selBrawler && selBrawler.avatarEmoji) || '🧢';

    // Пасс
    const passLvlEl = document.getElementById('passTierDisplay');
    const passMiniFill = document.getElementById('passMiniFill');
    const passClaimNotice = document.getElementById('passClaimNotice');
    const hasPassReward = s.hasUnclaimedPassReward();
    if (passLvlEl) passLvlEl.textContent = `Ур. ${s.passTier}/${MAX_PASS_TIER}`;
    if (passMiniFill) passMiniFill.style.width = `${Math.min(100, s.passTokens)}%`;
    if (passClaimNotice) {
      passClaimNotice.style.display = hasPassReward ? 'block' : 'none';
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

    // Индикаторы уведомлений в доке и на вкладках
    const hasTrReward = s.hasUnclaimedTrophyRoad();
    const hasAnyUpgrade = typeof BRAWLERS !== 'undefined' && Object.keys(BRAWLERS).some(k => s.canUpgrade(k));
    const dockShopDot = document.getElementById('dockShopDot');
    const dockBrawlersDot = document.getElementById('dockBrawlersDot');
    const dockRewardsDot = document.getElementById('dockRewardsDot');
    if (dockShopDot) dockShopDot.classList.toggle('hidden', !s.isDailyChestReady());
    if (dockBrawlersDot) dockBrawlersDot.classList.toggle('hidden', !hasAnyUpgrade);
    if (dockRewardsDot) dockRewardsDot.classList.toggle('hidden', !(hasPassReward || claimableQ > 0 || hasTrReward));

    const tDotPass = document.getElementById('tabDotPass');
    const tDotQuests = document.getElementById('tabDotQuests');
    const tDotTrophy = document.getElementById('tabDotTrophy');
    if (tDotPass) tDotPass.classList.toggle('hidden', !hasPassReward);
    if (tDotQuests) tDotQuests.classList.toggle('hidden', claimableQ <= 0);
    if (tDotTrophy) tDotTrophy.classList.toggle('hidden', !hasTrReward);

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
      const skinId = s.getSelectedSkin(this.selectedBrawlerKey);
      const skinCfg = getBrawlerSkin(this.selectedBrawlerKey, skinId);

      this.previewClass.textContent = `${b.title} • ${b.role.toUpperCase()}`;
      this.previewPowerLevel.textContent = stats.isMaxLevel ? `СИЛА ${lvl} (МАКС)` : `СИЛА ${lvl}`;
      this.previewName.textContent = skinId !== 'default' ? `${b.name} (${skinCfg.name})` : b.name;

      if (this.previewMiniStats) {
        this.previewMiniStats.innerHTML = `
          <span class="mini-stat-chip">❤️ ${stats.hp}</span>
          <span class="mini-stat-chip">💥 ${stats.burstDamage}</span>
        `;
      }

      if (this.previewStarPowerBadge && b.starPower) {
        if (stats.hasStarPower) {
          this.previewStarPowerBadge.textContent = `${b.starPower.icon} ${b.starPower.name}`;
          this.previewStarPowerBadge.classList.add('unlocked');
        } else {
          this.previewStarPowerBadge.textContent = `🔒 7 ур.`;
          this.previewStarPowerBadge.classList.remove('unlocked');
        }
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

      const stageAccentColor = skinCfg.body || b.color;
      const setAccent = (colorObj) => {
        if (!colorObj) return;
        if (typeof setSRGBHex === 'function') setSRGBHex(colorObj, stageAccentColor);
        else colorObj.setHex(stageAccentColor);
      };
      if (this.previewPodium) {
        const ring = this.previewPodium.getObjectByName('podiumRing');
        if (ring && ring.material) {
          setAccent(ring.material.color);
          if (ring.material.emissive) setAccent(ring.material.emissive);
        }
        const holoRing = this.previewPodium.getObjectByName('podiumHoloRing');
        if (holoRing) {
          holoRing.children.forEach(seg => {
            if (seg.material) setAccent(seg.material.color);
          });
        }
        const aura = this.previewPodium.getObjectByName('podiumAura');
        if (aura && aura.material) setAccent(aura.material.color);
      }
      if (this.previewAccentLight) setAccent(this.previewAccentLight.color);
      if (this.previewSpotBeam && this.previewSpotBeam.material) setAccent(this.previewSpotBeam.material.color);
      if (this.previewFloorRing && this.previewFloorRing.material) setAccent(this.previewFloorRing.material.color);
      if (this.previewParticles && this.previewParticles.material) setAccent(this.previewParticles.material.color);

      const stageCard = document.querySelector('.brawler-stage-card');
      if (stageCard && b.rarityColor) {
        stageCard.style.setProperty('--brawler-accent', b.rarityColor);
      }

      if (this.previewMesh && this.previewMesh.parent) {
        this.previewScene.remove(this.previewMesh);
      }
      this.previewMesh = BrawlerModelBuilder.create(this.selectedBrawlerKey, skinId);
      this.previewMesh.position.set(0, 0, 0);
      this.previewScene.add(this.previewMesh);
    }
  }

  // ---------------------------------------------------------
  // 3. НАВИГАЦИЯ И КНОПКИ
  // ---------------------------------------------------------
  setActiveDockTab(tabId = 'navLobbyBtn') {
    document.querySelectorAll('.dock-item').forEach(btn => btn.classList.remove('active'));
    const activeBtn = document.getElementById(tabId);
    if (activeBtn) activeBtn.classList.add('active');
  }

  setupNavigation() {
    const switchTab = (tabId) => {
      if (window.sound) window.sound.playClick();
      this.closeAllModals();
      this.setActiveDockTab(tabId);

      if (tabId === 'navShopBtn') this.shopModal.classList.remove('hidden');
      else if (tabId === 'navBrawlersBtn') this.openBrawlersModal();
      else if (tabId === 'navPassBtn') this.openRewardsHub(null);
      else if (tabId === 'navDistrictBtn') this.openDistrictHub('club');
    };

    const navShop = document.getElementById('navShopBtn');
    const navBrawlers = document.getElementById('navBrawlersBtn');
    const navLobby = document.getElementById('navLobbyBtn');
    const navPass = document.getElementById('navPassBtn');
    const navDistrict = document.getElementById('navDistrictBtn');
    if (navShop) navShop.addEventListener('click', () => switchTab('navShopBtn'));
    if (navBrawlers) navBrawlers.addEventListener('click', () => switchTab('navBrawlersBtn'));
    if (navLobby) navLobby.addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      this.closeAllModals();
      this.setActiveDockTab('navLobbyBtn');
    });
    if (navPass) navPass.addEventListener('click', () => switchTab('navPassBtn'));
    if (navDistrict) navDistrict.addEventListener('click', () => switchTab('navDistrictBtn'));
  }

  closeAllModals() {
    const modals = [
      this.brawlersModal, this.passModal, this.shopModal,
      this.clubModal, this.modeSelectModal, this.profileModal,
      this.rulesModal, this.lootOpeningModal, this.pauseModal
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

  syncSettingsUI() {
    const qLabels = { low: '⚡ НИЗКОЕ', medium: '⚖️ СРЕДНЕЕ', high: '✨ ВЫСОКОЕ' };
    const q = window.game ? window.game.settings.quality : 'high';
    const qBtn = document.getElementById('qualityToggleBtn');
    const pqBtn = document.getElementById('pauseQualityBtn');
    if (qBtn) qBtn.textContent = qLabels[q] || qLabels.high;
    if (pqBtn) pqBtn.textContent = qLabels[q] || qLabels.high;

    const shakeBtn = document.getElementById('shakeToggleBtn');
    if (shakeBtn && window.game) {
      shakeBtn.textContent = window.game.settings.screenShake ? '📳 ВКЛ' : '⏸️ ВЫКЛ';
    }

    const fpsBtn = document.getElementById('fpsToggleBtn');
    if (fpsBtn && window.game) {
      fpsBtn.textContent = window.game.settings.showFps ? '📊 ВКЛ' : '📊 ВЫКЛ';
    }

    const touchBtn = document.getElementById('touchModeToggleBtn');
    if (touchBtn) {
      touchBtn.textContent = this.touchControlMode === 'always' ? '🕹️ ВСЕГДА' : '📱 АВТО';
    }
    this.applyTouchControlsVisibility();
  }

  applyTouchControlsVisibility() {
    if (!this.touchControlsEl) return;
    if (this.touchControlMode === 'always' || this.hasUsedTouch) {
      this.touchControlsEl.classList.add('touch-active');
    } else {
      this.touchControlsEl.classList.remove('touch-active');
    }
  }

  startMatch() {
    this.closeAllModals();
    this.gameOverModal.classList.add('hidden');
    this.mainMenu.classList.add('hidden');
    this.hud.classList.remove('hidden');
    window.game.start(this.selectedBrawlerKey, this.selectedModeKey);
  }

  setupButtons() {
    this.playBtn.addEventListener('click', () => {
      if (window.sound) window.sound.playClick();
      this.startMatch();
    });

    const replayBtn = document.getElementById('resultReplayBtn');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => {
        if (window.sound) window.sound.playClick();
        this.startMatch();
      });
    }

    document.getElementById('prevBrawlerBtn').addEventListener('click', () => this.cycleSelectedBrawler(-1));
    document.getElementById('nextBrawlerBtn').addEventListener('click', () => this.cycleSelectedBrawler(1));

    const openSkinsQuickBtn = document.getElementById('openSkinsQuickBtn');
    if (openSkinsQuickBtn) {
      openSkinsQuickBtn.addEventListener('click', () => {
        if (window.sound) window.sound.playClick();
        this.openBrawlersModal(this.selectedBrawlerKey);
      });
    }

    this.upgradeBrawlerBtn.addEventListener('click', () => {
      const stats = getBrawlerStatsAtLevel(this.selectedBrawlerKey, this.state.getBrawlerLevel(this.selectedBrawlerKey));
      if (stats && stats.isMaxLevel) {
        this.showToast('Чувачок уже прокачан до максимума!', '👑');
        return;
      }
      if (this.state.upgradeBrawler(this.selectedBrawlerKey)) {
        if (window.sound) window.sound.playLevelUp();
        this.triggerBrawlerInteraction();
        const newLvl = this.state.getBrawlerLevel(this.selectedBrawlerKey);
        if (newLvl === STAR_POWER_UNLOCK_LEVEL) {
          this.showToast('УРОВЕНЬ 7! Открыта уникальная ПАССИВКА бойца! 🌟', '🌟');
        } else {
          this.showToast('Уровень силы повышен! HP, атака и ульта усилены!', '⚡');
        }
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

    const trBtn = document.getElementById('trophyRoadBtn');
    if (trBtn) {
      trBtn.addEventListener('click', () => {
        if (window.sound) window.sound.playClick();
        this.openTrophyRoadModal();
      });
    }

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

    const brawlPassBtn = document.getElementById('brawlPassBtn');
    if (brawlPassBtn) {
      brawlPassBtn.addEventListener('click', () => {
        if (window.sound) window.sound.playClick();
        this.openRewardsHub('pass');
      });
    }

    const questsBtn = document.getElementById('questsBtn');
    if (questsBtn) {
      questsBtn.addEventListener('click', () => {
        if (window.sound) window.sound.playClick();
        this.openRewardsHub('quests');
      });
    }

    const dailyChestBtn = document.getElementById('dailyChestBtn');
    if (dailyChestBtn) {
      dailyChestBtn.addEventListener('click', () => {
        this.openDailyChest();
      });
    }

    const leaderboardBtn = document.getElementById('leaderboardBtn');
    if (leaderboardBtn) {
      leaderboardBtn.addEventListener('click', () => {
        if (window.sound) window.sound.playClick();
        this.openDistrictHub('top');
      });
    }

    const clubBtn = document.getElementById('clubBtn');
    if (clubBtn) {
      clubBtn.addEventListener('click', () => {
        if (window.sound) window.sound.playClick();
        this.openDistrictHub('club');
      });
    }

    const guideBtn = document.getElementById('guideBtn');
    if (guideBtn) {
      guideBtn.addEventListener('click', () => {
        if (window.sound) window.sound.playClick();
        this.openSettingsHub('guide');
      });
    }

    const settingsBtn = document.getElementById('settingsBtn');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', () => {
        if (window.sound) window.sound.playClick();
        this.openSettingsHub('settings');
      });
    }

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

    const cycleQuality = () => {
      if (!window.game) return;
      const order = ['low', 'medium', 'high'];
      const next = order[(order.indexOf(window.game.settings.quality) + 1) % order.length];
      window.game.setQuality(next);
      if (window.sound) window.sound.playClick();
      this.syncSettingsUI();
    };
    const qBtn = document.getElementById('qualityToggleBtn');
    const pqBtn = document.getElementById('pauseQualityBtn');
    if (qBtn) qBtn.addEventListener('click', cycleQuality);
    if (pqBtn) pqBtn.addEventListener('click', cycleQuality);

    const shakeBtn = document.getElementById('shakeToggleBtn');
    if (shakeBtn) {
      shakeBtn.addEventListener('click', () => {
        if (!window.game) return;
        window.game.setScreenShake(!window.game.settings.screenShake);
        if (window.sound) window.sound.playClick();
        this.syncSettingsUI();
      });
    }

    const fpsBtn = document.getElementById('fpsToggleBtn');
    if (fpsBtn) {
      fpsBtn.addEventListener('click', () => {
        if (!window.game) return;
        window.game.setShowFps(!window.game.settings.showFps);
        if (this.hudFpsBadge) this.hudFpsBadge.classList.toggle('hidden', !window.game.settings.showFps);
        if (window.sound) window.sound.playClick();
        this.syncSettingsUI();
      });
    }

    const touchBtn = document.getElementById('touchModeToggleBtn');
    if (touchBtn) {
      touchBtn.addEventListener('click', () => {
        this.touchControlMode = this.touchControlMode === 'auto' ? 'always' : 'auto';
        try { localStorage.setItem('brawl_bros_touch_mode', this.touchControlMode); } catch (e) {}
        if (window.sound) window.sound.playClick();
        this.syncSettingsUI();
      });
    }

    const resetBtn = document.getElementById('resetProgressBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        const now = Date.now();
        if (now > this.resetConfirmUntil) {
          this.resetConfirmUntil = now + 3500;
          resetBtn.textContent = '⚠️ ТОЧНО СБРОСИТЬ?';
          this.showToast('Нажми еще раз в течение 3с для сброса прогресса', '⚠️');
          setTimeout(() => {
            if (Date.now() > this.resetConfirmUntil) {
              resetBtn.textContent = '🗑️ СБРОС';
            }
          }, 3600);
          return;
        }
        this.resetConfirmUntil = 0;
        resetBtn.textContent = '🗑️ СБРОС';
        this.state.resetToFresh();
        this.selectedBrawlerKey = this.state.selectedBrawler;
        this.selectedModeKey = this.state.selectedMode;
        if (window.sound) window.sound.playClick();
        this.updateLobbyUI();
        this.showToast('Прогресс сброшен — начни путь с нуля!', '🔄');
      });
    }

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
    const closeAllAndReturnLobby = () => {
      this.closeAllModals();
      this.setActiveDockTab('navLobbyBtn');
    };

    const bindClose = (btnId, modalId) => {
      const btn = document.getElementById(btnId);
      const modal = document.getElementById(modalId);
      if (btn && modal) {
        btn.addEventListener('click', () => {
          if (window.sound) window.sound.playClick();
          modal.classList.add('hidden');
          this.setActiveDockTab('navLobbyBtn');
        });
      }
    };

    bindClose('closeBrawlersBtn', 'brawlersModal');
    bindClose('closePassBtn', 'passModal');
    bindClose('closeShopBtn', 'shopModal');
    bindClose('closeClubBtn', 'clubModal');
    bindClose('closeModeBtn', 'modeSelectModal');
    bindClose('closeProfileBtn', 'profileModal');
    bindClose('closeRulesBtn', 'rulesModal');
    bindClose('rulesOkBtn', 'rulesModal');

    // Клик по затемнению вокруг окна закрывает меню
    [
      this.brawlersModal, this.passModal, this.shopModal,
      this.clubModal, this.modeSelectModal, this.profileModal, this.rulesModal
    ].forEach(modal => {
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) {
            if (window.sound) window.sound.playClick();
            closeAllAndReturnLobby();
          }
        });
      }
    });

    // Закрытие открытых окон в лобби клавишей ESC
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.mainMenu && !this.mainMenu.classList.contains('hidden')) {
        const hasOpen = [
          this.brawlersModal, this.passModal, this.shopModal,
          this.clubModal, this.modeSelectModal, this.profileModal, this.rulesModal
        ].some(m => m && !m.classList.contains('hidden'));
        if (hasOpen) {
          if (window.sound) window.sound.playClick();
          closeAllAndReturnLobby();
        }
      }
    });

    // Вкладки единых хабов (Награды / Район / Настройки)
    document.querySelectorAll('#rewardsHubTabs .hub-tab').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        if (window.sound) window.sound.playClick();
        this.openRewardsHub(tabBtn.dataset.rtab);
      });
    });

    document.querySelectorAll('#districtHubTabs .hub-tab').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        if (window.sound) window.sound.playClick();
        this.openDistrictHub(tabBtn.dataset.dtab);
      });
    });

    document.querySelectorAll('#settingsHubTabs .hub-tab').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        if (window.sound) window.sound.playClick();
        this.openSettingsHub(tabBtn.dataset.stab);
      });
    });

    document.getElementById('shopDailyChestBtn').addEventListener('click', () => this.openDailyChest());
    document.getElementById('shopClaimFreeBtn').addEventListener('click', (e) => {
      e.stopPropagation();
      this.openDailyChest();
    });
    document.getElementById('buyBigBoxBtn').addEventListener('click', () => this.buyChest(30, 250, 75));
    document.getElementById('buyMegaBoxBtn').addEventListener('click', () => this.buyChest(60, 700, 200));
    document.getElementById('buyCoinsBtn').addEventListener('click', () => {
      if (this.state.gems >= 20) {
        this.state.gems -= 20;
        this.state.coins += 1200;
        this.state.save();
        if (window.sound) window.sound.playCoin();
        this.updateLobbyUI();
        this.showToast('Куплен мешок бабок: +1,200 💰!', '💰');
      } else {
        this.showToast('Не хватает брюликов 💎!', '❌');
      }
    });
  }

  // ---------------------------------------------------------
  // 5. КОЛЛЕКЦИЯ БОЙЦОВ, ПРОКАЧКА, ПАССИВКИ И СКИНЫ
  // ---------------------------------------------------------
  renderBrawlerDetailStrip(key) {
    this.inspectedBrawlerKey = key;
    const strip = document.getElementById('brawlerDetailStrip');
    const b = BRAWLERS[key];
    if (!strip || !b) return;
    const lvl = this.state.getBrawlerLevel(key);
    const st = getBrawlerStatsAtLevel(key, lvl);
    const atkDesc = b.burstCount > 1 ? `${b.damage} × ${b.burstCount} = ${st.burstDamage}` : `${st.damage}`;
    const sp = b.starPower;
    const selectedSkin = this.state.getSelectedSkin(key);
    const isActiveHero = this.selectedBrawlerKey === key;
    const canUp = this.state.canUpgrade(key);

    const skinsHtml = (b.skins || []).map(sk => {
      const unlocked = this.state.isSkinUnlocked(key, sk.id);
      const equipped = selectedSkin === sk.id;
      const priceLabel = equipped ? 'НАДЕТО' : (unlocked ? 'ВЫБРАТЬ' : `${sk.costType === 'gems' ? '💎' : '💰'} ${sk.cost}`);
      return `
        <button class="skin-chip ${equipped ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-bkey="${key}" data-sid="${sk.id}">
          <span class="skin-swatch" style="background:${sk.preview};"></span>
          <span class="skin-name">${sk.name}</span>
          <span class="skin-price">${priceLabel}</span>
        </button>
      `;
    }).join('');

    const upgLabel = st.isMaxLevel
      ? '👑 МАКС. УР.'
      : (canUp ? `⚡ УСИЛИТЬ (${st.upgradeStars}⭐ ${st.upgradeCoins}💰)` : `🔒 ${this.state.stars}/${st.upgradeStars}⭐`);

    strip.innerHTML = `
      <div class="detail-strip-top">
        <span class="detail-strip-name">${b.avatarEmoji} ${b.name} (${b.role})</span>
        <span style="color:${b.rarityColor}; font-size:0.74rem; font-weight:900;">${b.rarity.toUpperCase()} • СИЛА ${lvl}</span>
      </div>
      <div class="detail-strip-stats">
        <span class="detail-stat-pill">❤️ HP: ${st.hp}</span>
        <span class="detail-stat-pill">💥 Урон: ${atkDesc}</span>
        <span class="detail-stat-pill">🎯 Дальность: ${b.bulletRange}м</span>
        <span class="detail-stat-pill">👟 Скорость: ${b.speed}</span>
        <span class="detail-stat-pill">⏱️ КД: ${b.reloadTime}с</span>
      </div>
      <div class="detail-strip-skills">
        <div><b>Атака (${b.attackName || 'Удар'}):</b> ${b.desc}</div>
        <div><b>⚡ Ульта (${b.superName || 'Супер'}):</b> ${b.superDesc}</div>
        ${sp ? `<div class="detail-sp-line ${st.hasStarPower ? 'unlocked' : ''}"><b>${sp.icon} Пассивка (${sp.name}${st.hasStarPower ? ' — АКТИВНА' : ' — с 7 ур.'}):</b> ${sp.desc}</div>` : ''}
      </div>
      <div class="detail-skins-row">
        <span class="skins-row-label">🎨 Образы и скины:</span>
        <div class="skins-chips-wrap">${skinsHtml}</div>
      </div>
      <div class="detail-actions-bar">
        <button id="detailUpgradeBtn" class="brawl-btn btn-sm ${canUp ? 'btn-primary' : 'btn-info'}" style="flex:1; white-space:nowrap; font-size:0.72rem; ${st.isMaxLevel || !canUp ? 'opacity:0.75;' : ''}">${upgLabel}</button>
        <button id="detailSelectBtn" class="brawl-btn btn-sm ${isActiveHero ? 'btn-primary' : 'btn-secondary'}" style="white-space:nowrap; font-size:0.72rem;">${isActiveHero ? '✓ В БОЮ' : 'ВЫБРАТЬ'}</button>
      </div>
    `;

    const detUpg = document.getElementById('detailUpgradeBtn');
    if (detUpg) {
      detUpg.addEventListener('click', (e) => {
        e.stopPropagation();
        if (st.isMaxLevel) {
          this.showToast('Боец уже на максимальном уровне!', '👑');
          return;
        }
        if (this.state.upgradeBrawler(key)) {
          if (window.sound) window.sound.playLevelUp();
          this.updateLobbyUI();
          this.openBrawlersModal(key);
          this.showToast(`${b.name} усилен до ур. ${this.state.getBrawlerLevel(key)}!`, '⚡');
        } else {
          if (window.sound) window.sound.playClick();
          this.showToast('Не хватает бабок 💰 или звёзд ⭐!', '❌');
        }
      });
    }

    const detSel = document.getElementById('detailSelectBtn');
    if (detSel) {
      detSel.addEventListener('click', (e) => {
        e.stopPropagation();
        if (window.sound) window.sound.playClick();
        this.selectedBrawlerKey = key;
        this.state.selectedBrawler = key;
        this.state.save();
        this.previewPopScale = 0.7;
        this.updateLobbyUI();
        this.openBrawlersModal(key);
        this.showToast(`Боец выбран: ${b.name}!`, b.avatarEmoji || '🧢');
      });
    }

    strip.querySelectorAll('.skin-chip').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const bKey = btn.dataset.bkey;
        const sId = btn.dataset.sid;
        const br = BRAWLERS[bKey];
        const sk = br && br.skins ? br.skins.find(item => item.id === sId) : null;
        const res = this.state.selectOrBuySkin(bKey, sk);
        if (res.ok) {
          if (window.sound) res.bought ? window.sound.playSkinUnlock() : window.sound.playClick();
          this.selectedBrawlerKey = bKey;
          this.state.selectedBrawler = bKey;
          this.state.save();
          this.previewPopScale = 0.72;
          this.updateLobbyUI();
          this.openBrawlersModal(bKey);
          this.showToast(res.bought ? `Куплен образ «${sk.name}»!` : `Надет образ «${sk.name}»!`, '🎨');
        } else {
          if (window.sound) window.sound.playClick();
          this.showToast(res.reason === 'gems' ? 'Не хватает брюликов 💎!' : 'Не хватает монет 💰!', '❌');
        }
      });
    });
  }

  openBrawlersModal(focusKey = null) {
    this.setActiveDockTab('navBrawlersBtn');
    const grid = document.getElementById('brawlersGrid');
    const countEl = document.getElementById('brawlersCountTitle');
    const keys = Object.keys(BRAWLERS);
    if (countEl) countEl.textContent = keys.length;
    grid.innerHTML = '';

    const activeInspect = focusKey || this.selectedBrawlerKey;
    this.renderBrawlerDetailStrip(activeInspect);

    for (const key of keys) {
      const b = BRAWLERS[key];
      const lvl = this.state.getBrawlerLevel(key);
      const stats = getBrawlerStatsAtLevel(key, lvl);
      const skinCfg = getBrawlerSkin(key, this.state.getSelectedSkin(key));
      const isSelected = key === this.selectedBrawlerKey;
      const canUp = this.state.canUpgrade(key);

      const card = document.createElement('div');
      card.className = `brawler-card ${isSelected ? 'selected' : ''}`;
      card.style.borderColor = isSelected ? '#38bdf8' : b.rarityColor;

      const emoji = b.avatarEmoji || '🧢';

      card.innerHTML = `
        ${isSelected ? '<span class="card-selected-pill">В БОЮ</span>' : ''}
        ${canUp ? '<span class="card-upgrade-dot">⚡ АП</span>' : ''}
        <div class="card-3d-badge">${emoji}</div>
        <div class="card-title">${b.name}</div>
        <div class="card-sub" style="color: ${b.rarityColor}; font-weight: bold;">${b.rarity.toUpperCase()} • ${b.role}</div>
        <div class="card-skin-tag" style="color:${skinCfg.preview || '#94a3b8'};">🎨 ${skinCfg.name}</div>
        <div class="card-stats-preview">
          <span>❤️ ${stats.hp}</span>
          <span>💥 ${stats.burstDamage}</span>
          <span>⚡ ур.${lvl}</span>
        </div>
      `;

      card.addEventListener('click', () => {
        if (window.sound) window.sound.playClick();
        this.selectedBrawlerKey = key;
        this.state.selectedBrawler = key;
        this.state.save();
        this.previewPopScale = 0.65;
        this.updateLobbyUI();
        this.openBrawlersModal(key);
        this.showToast(`Выбран боец: ${b.name}!`, emoji);
      });

      grid.appendChild(card);
    }

    this.brawlersModal.classList.remove('hidden');
  }

  // ---------------------------------------------------------
  // 5.5 ЕДИНЫЙ ХАБ НАГРАД: ПАСС • ЗАДАНИЯ • ПУТЬ СЛАВЫ
  // ---------------------------------------------------------
  openRewardsHub(tab = null) {
    this.setActiveDockTab('navPassBtn');
    let chosenTab = tab;
    if (!chosenTab) {
      if (this.state.hasUnclaimedPassReward()) chosenTab = 'pass';
      else if (this.state.getClaimableQuestsCount() > 0) chosenTab = 'quests';
      else if (this.state.hasUnclaimedTrophyRoad()) chosenTab = 'trophy';
      else chosenTab = 'pass';
    }
    this.activeRewardsTab = chosenTab;

    document.querySelectorAll('#rewardsHubTabs .hub-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.rtab === chosenTab);
    });

    const pPanel = document.getElementById('rewardsTabPass');
    const qPanel = document.getElementById('rewardsTabQuests');
    const tPanel = document.getElementById('rewardsTabTrophy');
    if (pPanel) pPanel.classList.toggle('hidden', chosenTab !== 'pass');
    if (qPanel) qPanel.classList.toggle('hidden', chosenTab !== 'quests');
    if (tPanel) tPanel.classList.toggle('hidden', chosenTab !== 'trophy');

    const titleEl = document.getElementById('rewardsHubTitle');
    const subEl = document.getElementById('rewardsHubSub');
    if (titleEl && subEl) {
      if (chosenTab === 'quests') {
        titleEl.textContent = '📜 ДВОРОВЫЕ ЗАДАНИЯ';
        subEl.textContent = 'Выполняй поручения и сразу забирай награду';
      } else if (chosenTab === 'trophy') {
        titleEl.textContent = '🏆 ПУТЬ АВТОРИТЕТА';
        subEl.textContent = 'Копи кубки в боях и открывай сундуки и ранги';
      } else {
        titleEl.textContent = '🎟️ БЛАТНОЙ ПАСС • СЕЗОН 1';
        subEl.textContent = '15 уровней наград + бесконечный бонус-сейф';
      }
    }

    this.renderPassList();
    this.renderQuestsList();
    this.renderTrophyRoadList();
    this.updateLobbyUI();
    if (this.passModal) this.passModal.classList.remove('hidden');
  }

  openTrophyRoadModal() {
    this.openRewardsHub('trophy');
  }

  renderTrophyRoadList() {
    const list = document.getElementById('trophyRoadList');
    if (!list) return;
    list.innerHTML = '';

    TROPHY_ROAD_MILESTONES.forEach(m => {
      const unlocked = this.state.trophies >= m.trophies;
      const claimed = this.state.claimedTrophyRoad.includes(m.id);

      const item = document.createElement('div');
      item.className = `pass-tier-item ${unlocked ? 'unlocked' : ''} ${claimed ? 'claimed' : ''}`;

      let btnHtml = '';
      if (claimed) {
        btnHtml = '<span style="color: #64748b; font-size: 0.8rem;">ЗАБРАНО ✔️</span>';
      } else if (unlocked) {
        btnHtml = `<button class="brawl-btn btn-primary btn-sm claim-tr-btn" data-trid="${m.id}">ЗАБРАТЬ!</button>`;
      } else {
        btnHtml = `<span style="color: #94a3b8; font-size: 0.78rem;">🔒 ${m.trophies} 🏆</span>`;
      }

      item.innerHTML = `
        <div class="pass-tier-num" style="width:auto; min-width:58px;">🏆 ${m.trophies}</div>
        <div class="pass-tier-reward">
          <span class="pass-reward-icon">${m.icon}</span>
          <span>${m.label}</span>
        </div>
        <div>${btnHtml}</div>
      `;
      list.appendChild(item);
    });

    list.querySelectorAll('.claim-tr-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.dataset.trid;
        this.claimTrophyMilestone(id);
      });
    });
  }

  claimTrophyMilestone(id) {
    const m = TROPHY_ROAD_MILESTONES.find(x => x.id === id);
    if (!m || this.state.trophies < m.trophies || this.state.claimedTrophyRoad.includes(id)) return;
    this.state.claimedTrophyRoad.push(id);
    if (m.box) {
      this.state.save();
      if (this.passModal) this.passModal.classList.add('hidden');
      this.triggerLootUnboxing(m.coins, m.stars, m.gems, `НАГРАДА ПУТИ (${m.trophies} 🏆)`);
    } else {
      this.state.addRewards(m.coins, m.stars, m.gems, 0, 0);
      if (window.sound) window.sound.playQuestClaim();
      this.showToast(`Забрана награда за ${m.trophies} кубков!`, m.icon);
      this.openRewardsHub('trophy');
    }
    this.updateLobbyUI();
  }

  openQuestsModal() {
    this.openRewardsHub('quests');
  }

  renderQuestsList() {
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
            <div class="quest-bar-fill" style="width: ${pct}%; background: ${isDone ? '#22c55e' : '#0ea5e9'};"></div>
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
          this.showToast('Награда за задание получена! Новое поручение готово!', '🎁');
          this.openRewardsHub('quests');
        }
      });
    });
  }

  openPassModal() {
    this.openRewardsHub('pass');
  }

  renderPassList() {
    const list = document.getElementById('passTrackList');
    const bonusRow = document.getElementById('passBonusRow');
    if (!list) return;
    list.innerHTML = '';

    if (bonusRow) {
      if (this.state.bonusBoxesReady > 0) {
        bonusRow.classList.remove('hidden');
        bonusRow.innerHTML = `
          <span>🎁 Доступно бонусных ящиков: <b>${this.state.bonusBoxesReady}</b></span>
          <button id="claimBonusPassBoxBtn" class="brawl-btn btn-primary btn-sm">ОТКРЫТЬ!</button>
        `;
        const bBtn = document.getElementById('claimBonusPassBoxBtn');
        if (bBtn) {
          bBtn.addEventListener('click', () => {
            if (this.state.bonusBoxesReady > 0) {
              this.state.bonusBoxesReady--;
              this.state.save();
              this.passModal.classList.add('hidden');
              this.triggerLootUnboxing(200, 60, 5, 'БОНУСНЫЙ ЯЩИК ПАССА');
              this.updateLobbyUI();
            }
          });
        }
      } else {
        bonusRow.classList.add('hidden');
      }
    }

    PASS_REWARDS.forEach(r => {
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
  }

  claimPassReward(tier) {
    if (this.state.claimedPass.includes(tier) || this.state.passTier < tier) return;
    const reward = PASS_REWARDS.find(r => r.tier === tier);
    if (!reward) return;

    this.state.claimedPass.push(tier);
    if (reward.box) {
      this.state.save();
      this.passModal.classList.add('hidden');
      this.triggerLootUnboxing(reward.coins, reward.stars, reward.gems, `ПАСС УРОВЕНЬ #${tier}`);
    } else {
      this.state.addRewards(reward.coins, reward.stars, reward.gems, 0, 0);
      if (window.sound) window.sound.playCoin();
      this.openRewardsHub('pass');
    }
    this.updateLobbyUI();
  }

  setupLootClaim() {
    const claimBtn = document.getElementById('lootClaimBtn');
    const modal = this.lootOpeningModal;

    const closeLoot = (e) => {
      if (e) e.stopPropagation();
      if (modal.classList.contains('hidden')) return;
      if (window.sound) window.sound.playCoin();
      modal.classList.add('hidden');
      this.updateLobbyUI();
    };

    if (claimBtn) {
      claimBtn.addEventListener('click', closeLoot);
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
    this.state.dailyChestReadyAt = Date.now() + 90 * 1000;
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
          <div style="font-size: 0.68rem; color: #94a3b8;">Монеты</div>
        </div>
        <div class="loot-reward-card">
          <div class="loot-reward-card-icon">⭐</div>
          <div class="loot-reward-card-amount">+${stars}</div>
          <div style="font-size: 0.68rem; color: #94a3b8;">Очки силы</div>
        </div>
        <div class="loot-reward-card">
          <div class="loot-reward-card-icon">💎</div>
          <div class="loot-reward-card-amount">+${gems}</div>
          <div style="font-size: 0.68rem; color: #94a3b8;">Брюлики</div>
        </div>
      `;
      rewardsCont.classList.remove('hidden');
      claimBtn.classList.remove('hidden');

      this.state.addRewards(coins, stars, gems, 0, 40);
      this.updateLobbyUI();
    }, 850);
  }

  // ---------------------------------------------------------
  // 8. ПРОФИЛЬ, ЕДИНЫЙ ХАБ РАЙОНА (БАНДА + ТОП) И НАСТРОЙКИ
  // ---------------------------------------------------------
  openProfileModal() {
    const s = this.state;
    const bCount = Object.keys(BRAWLERS).length;
    const selB = BRAWLERS[this.selectedBrawlerKey];
    const currentEmoji = s.customAvatar || (selB && selB.avatarEmoji) || '🧢';

    document.getElementById('profileAvatarBig').textContent = currentEmoji;
    document.getElementById('profileNameInput').value = s.name;
    document.getElementById('profileRankTitle').textContent = s.getRankTitle();
    document.getElementById('profileStatTrophies').textContent = s.trophies.toLocaleString();
    document.getElementById('profileStatWins').textContent = s.wins.toLocaleString();
    document.getElementById('profileStatBrawlers').textContent = `${bCount} / ${bCount}`;
    document.getElementById('profileStatKills').textContent = s.totalKills.toLocaleString();
    document.getElementById('profileStatMatches').textContent = s.matchesPlayed.toLocaleString();
    document.getElementById('profileStatDamage').textContent = s.totalDamage.toLocaleString();

    const picker = document.getElementById('avatarPickerRow');
    if (picker) {
      const icons = [null, '🧢', '😎', '🔥', '👑', '⚡', '🦊', '💀', '🩺', '💎'];
      picker.innerHTML = icons.map(ic => {
        const isActive = (ic === null && !s.customAvatar) || (ic && s.customAvatar === ic);
        const label = ic === null ? '🔄' : ic;
        const title = ic === null ? 'Иконка текущего бойца' : 'Выбрать аватар';
        return `<button class="avatar-pick-btn ${isActive ? 'active' : ''}" data-av="${ic === null ? 'auto' : ic}" title="${title}">${label}</button>`;
      }).join('');
      picker.querySelectorAll('.avatar-pick-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          if (window.sound) window.sound.playClick();
          const val = btn.dataset.av;
          this.state.customAvatar = val === 'auto' ? null : val;
          this.state.save();
          this.updateLobbyUI();
          this.openProfileModal();
        });
      });
    }

    this.profileModal.classList.remove('hidden');
  }

  openDistrictHub(tab = 'club') {
    this.setActiveDockTab('navDistrictBtn');
    const chosenTab = tab === 'top' ? 'top' : 'club';
    document.querySelectorAll('#districtHubTabs .hub-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.dtab === chosenTab);
    });
    const cPanel = document.getElementById('districtTabClub');
    const tPanel = document.getElementById('districtTabTop');
    if (cPanel) cPanel.classList.toggle('hidden', chosenTab !== 'club');
    if (tPanel) tPanel.classList.toggle('hidden', chosenTab !== 'top');

    const titleEl = document.getElementById('districtHubTitle');
    if (titleEl) {
      titleEl.textContent = chosenTab === 'top' ? '🏆 ТОП ПАЦАНОВ НА РАЙОНЕ' : '👑 ДВОРОВАЯ БАНДА';
    }

    this.renderClubList();
    this.renderLeaderboardList();
    if (this.clubModal) this.clubModal.classList.remove('hidden');
  }

  openLeaderboardModal() {
    this.openDistrictHub('top');
  }

  renderLeaderboardList() {
    const rivals = [
      { name: 'Вася Авторитет', trophies: 3450, isMe: false },
      { name: 'Димон Бритый', trophies: 2820, isMe: false },
      { name: 'Сеня Форточник', trophies: 1480, isMe: false },
      { name: 'Лёха Кастет', trophies: 940, isMe: false },
      { name: 'Толик Бугор', trophies: 620, isMe: false },
      { name: `${this.state.name} (Ты)`, trophies: this.state.trophies, isMe: true }
    ].sort((a, b) => b.trophies - a.trophies);

    const list = document.getElementById('leaderboardList');
    if (!list) return;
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
  }

  openClubModal() {
    this.openDistrictHub('club');
  }

  renderClubList() {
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
  }

  openSettingsHub(tab = 'settings') {
    const chosenTab = tab === 'guide' ? 'guide' : 'settings';
    document.querySelectorAll('#settingsHubTabs .hub-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.stab === chosenTab);
    });
    const sPanel = document.getElementById('settingsTabSettings');
    const gPanel = document.getElementById('settingsTabGuide');
    if (sPanel) sPanel.classList.toggle('hidden', chosenTab !== 'settings');
    if (gPanel) gPanel.classList.toggle('hidden', chosenTab !== 'guide');

    const titleEl = document.getElementById('settingsHubTitle');
    if (titleEl) {
      titleEl.textContent = chosenTab === 'guide' ? '📖 ПОНЯТИЯ И УПРАВЛЕНИЕ' : '⚙️ НАСТРОЙКИ ИГРЫ';
    }

    this.syncAudioButtons();
    this.syncSettingsUI();
    if (this.rulesModal) this.rulesModal.classList.remove('hidden');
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

    const activateTouchUI = () => {
      this.hasUsedTouch = true;
      if (this.touchControlsEl && !this.touchControlsEl.classList.contains('touch-active')) {
        this.touchControlsEl.classList.add('touch-active');
      }
    };
    window.addEventListener('touchstart', activateTouchUI, { once: true, passive: true });

    const handleMoveTouch = (clientX, clientY) => {
      const dx = clientX - moveCenter.x;
      const dy = clientY - moveCenter.y;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const clampedDist = Math.min(dist, maxRadius);

      moveThumb.style.transform = `translate(${Math.cos(angle) * clampedDist}px, ${Math.sin(angle) * clampedDist}px)`;

      if (window.game) {
        if (dist < 6) {
          window.game.input.moveX = 0;
          window.game.input.moveZ = 0;
        } else {
          const mag = Math.min(1, dist / maxRadius);
          window.game.input.moveX = (dx / dist) * mag;
          window.game.input.moveZ = (dy / dist) * mag;
        }
      }
    };

    const onMoveTouchStart = (e) => {
      e.preventDefault();
      activateTouchUI();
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
          e.preventDefault();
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
    let attackTouchStartTime = 0;
    let maxAttackDragDist = 0;
    let didDragAim = false;
    let aimCanceled = false;
    let tapFlashTimer = null;

    const handleAttackTouch = (clientX, clientY) => {
      const dx = clientX - attackCenter.x;
      const dy = clientY - attackCenter.y;
      const dist = Math.hypot(dx, dy);
      if (dist > maxAttackDragDist) maxAttackDragDist = dist;
      const angle = Math.atan2(dy, dx);
      const clampedDist = Math.min(dist, maxRadius);
      attackThumb.style.transform = `translate(${Math.cos(angle) * clampedDist}px, ${Math.sin(angle) * clampedDist}px)`;

      if (dist > 18) {
        didDragAim = true;
        aimCanceled = false;
        attackThumb.textContent = '💥';
        if (window.game) {
          window.game.input.isAiming = true;
          window.game.input.aimX = dx;
          window.game.input.aimZ = dy;
          window.game.input.aimMag = Math.min(1, dist / maxRadius);
        }
      } else if (didDragAim && dist < 12) {
        aimCanceled = true;
        attackThumb.textContent = '✖';
        if (window.game) {
          window.game.input.isAiming = false;
        }
      }
    };

    const onAttackTouchStart = (e) => {
      e.preventDefault();
      activateTouchUI();
      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        if (attackTouchId === null) {
          attackTouchId = touch.identifier;
          attackTouchStartTime = performance.now();
          maxAttackDragDist = 0;
          didDragAim = false;
          aimCanceled = false;
          attackThumb.textContent = '💥';
          const rect = attackBase.getBoundingClientRect();
          attackCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
          // Небольшой сдвиг пальца сразу при касании тоже отслеживаем
          const initDist = Math.hypot(touch.clientX - attackCenter.x, touch.clientY - attackCenter.y);
          if (initDist > 18) handleAttackTouch(touch.clientX, touch.clientY);
        }
      }
    };
    const onAttackTouchMove = (e) => {
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === attackTouchId) {
          e.preventDefault();
          handleAttackTouch(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
          break;
        }
      }
    };
    const onAttackTouchEnd = (e) => {
      const isCancel = e.type === 'touchcancel';
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === attackTouchId) {
          attackTouchId = null;
          attackThumb.style.transform = 'translate(0px, 0px)';
          attackThumb.textContent = '💥';

          if (window.game) {
            if (!isCancel && !aimCanceled) {
              const elapsed = performance.now() - attackTouchStartTime;
              const isQuickTap = !didDragAim || (elapsed < 220 && maxAttackDragDist < 28);
              if (isQuickTap) {
                window.game.quickFire();
                attackBase.classList.add('tap-flash');
                if (tapFlashTimer) clearTimeout(tapFlashTimer);
                tapFlashTimer = setTimeout(() => attackBase.classList.remove('tap-flash'), 160);
                if (navigator.vibrate) {
                  try { navigator.vibrate(12); } catch (_) {}
                }
              } else if (window.game.player) {
                window.game.player.fire(window.game.player.mesh.rotation.y);
              }
            }
            window.game.input.isAiming = false;
            window.game.input.aimMag = 0;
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

    if (this.hudFpsBadge && g && g.settings.showFps) {
      this.hudFpsBadge.textContent = `${g.currentFps} FPS`;
    }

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
      const standings = g.getBlitzStandings ? g.getBlitzStandings() : [];
      const myPos = Math.max(1, standings.indexOf(player) + 1);
      this.aliveCountEl.textContent = `${secs}с • ТОП #${myPos}`;
      this.powerCubeCountEl.textContent = `${player.powerCubes}`;

      if (this.blitzStandingsStrip && standings.length > 0) {
        const top3 = standings.slice(0, 3).map((e, i) => {
          const shortName = (e.name || 'Бот').split(' ')[0].slice(0, 9);
          const isMe = e === player;
          return `<span class="blitz-rank-chip ${isMe ? 'me' : ''}">${i + 1}. ${shortName} (${e.kills})</span>`;
        }).join('');
        this.blitzStandingsStrip.innerHTML = top3;
      }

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

    let rewardCoins = 40;
    let rewardTrophies = 1;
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
    const shotsFired = mStats.shotsFired || 0;
    const shotsHit = mStats.shotsHit || 0;
    const accPct = shotsFired > 0 ? Math.min(100, Math.round((shotsHit / shotsFired) * 100)) : 0;
    const durationSec = Math.round(mStats.duration || 0);
    const quote = (player.config && player.config.quote) ? player.config.quote : 'На районе свои законы!';

    if (isVictory) {
      document.getElementById('resultBanner').textContent = 'ПОБЕДА!';
      document.getElementById('resultBanner').style.color = '#facc15';
      document.getElementById('resultRank').textContent = 'ТОП #1 НА РАЙОНЕ';
      document.getElementById('resultQuote').textContent = `«${quote}»`;
      if (window.sound) window.sound.playVictory();
      rewardCoins = 140;
      rewardTrophies = 12;
      rewardTokens = 70;
      this.state.wins++;
    } else {
      document.getElementById('resultBanner').textContent = 'ОПАЧКИ!';
      document.getElementById('resultBanner').style.color = '#ef4444';
      document.getElementById('resultRank').textContent = `МЕСТО #${rank}`;
      document.getElementById('resultQuote').textContent = '«Бывает, братуха... В следующий раз покажем им!»';
      if (window.sound) window.sound.playDefeat();
      if (rank === 2) {
        rewardCoins = 95;
        rewardTrophies = 8;
        rewardTokens = 50;
      } else if (rank === 3) {
        rewardCoins = 75;
        rewardTrophies = 5;
        rewardTokens = 40;
      } else if (rank <= 5) {
        rewardCoins = 55;
        rewardTrophies = 3;
        rewardTokens = 30;
      }
    }

    this.state.recordMatchStats(isVictory, mStats);
    this.state.addRewards(rewardCoins, 15, isVictory ? 2 : 0, rewardTrophies, rewardTokens);

    document.getElementById('statKills').textContent = kills;
    document.getElementById('statStars').textContent = cubes;
    const dmgEl = document.getElementById('statDamage');
    if (dmgEl) dmgEl.textContent = dmg.toLocaleString();
    const extraEl = document.getElementById('statExtra');
    if (extraEl) extraEl.textContent = `${accPct}% • ${durationSec}с`;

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
