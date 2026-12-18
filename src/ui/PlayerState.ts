import {
  BRAWLER_IDS,
  BRAWLERS,
  GAME_MODES,
  MAX_PASS_TIER,
  QUEST_POOL,
  RANK_TIERS,
  TROPHY_ROAD_MILESTONES,
  getBrawlerStatsAtLevel,
  isBrawlerId,
  isGameModeId,
  type ActiveQuest,
  type BrawlerId,
  type BrawlerSkin,
  type GameModeId,
  type TrophyMilestone
} from '../data';

const SAVE_STORAGE_KEY_V3 = 'brawl_bros_save_v3';
const SAVE_STORAGE_KEY_V2 = 'brawl_bros_save_v2';

export interface MatchResultSummary {
  kills?: number;
  damageDealt?: number;
  boxesBroken?: number;
  starsCollected?: number;
}

interface PersistedPlayerSave {
  name?: string;
  avatar?: string;
  customAvatar?: string | null;
  coins?: number;
  gems?: number;
  stars?: number;
  trophies?: number;
  wins?: number;
  matchesPlayed?: number;
  totalKills?: number;
  totalDamage?: number;
  passTier?: number;
  passTokens?: number;
  bonusBoxesReady?: number;
  levels?: Partial<Record<BrawlerId, number>>;
  unlockedSkins?: Partial<Record<BrawlerId, string[]>>;
  selectedSkins?: Partial<Record<BrawlerId, string>>;
  claimedPass?: number[];
  claimedTrophyRoad?: string[];
  dailyChestReadyAt?: number;
  selectedBrawler?: string;
  selectedMode?: string;
  quests?: ActiveQuest[];
}

export class PlayerState {
  name = 'Братан #1';
  avatar: BrawlerId = 'kolyan';
  customAvatar: BrawlerId | null = null;
  coins = 2400;
  gems = 60;
  stars = 350;
  trophies = 1250;
  wins = 42;
  matchesPlayed = 68;
  totalKills = 194;
  totalDamage = 285400;
  passTier = 4;
  passTokens = 40;
  bonusBoxesReady = 0;

  levels: Record<BrawlerId, number> = {
    kolyan: 3,
    mishanya: 2,
    senya: 1,
    don: 1,
    vasya: 1,
    zurab: 1,
    lyuska: 1,
    fedya: 1,
    zhora: 1,
    arkasha: 1
  };
  unlockedSkins: Record<BrawlerId, string[]> = {} as Record<BrawlerId, string[]>;
  selectedSkins: Record<BrawlerId, string> = {} as Record<BrawlerId, string>;
  claimedPass: number[] = [1, 2];
  claimedTrophyRoad: string[] = ['tr_100', 'tr_250'];
  dailyChestReadyAt = 0;
  selectedBrawler: BrawlerId = 'kolyan';
  selectedMode: GameModeId = 'showdown';
  quests: ActiveQuest[] = [];

  constructor() {
    this.setDefaults();
    this.load();
  }

  setDefaults(): void {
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
      kolyan: 3,
      mishanya: 2,
      senya: 1,
      don: 1,
      vasya: 1,
      zurab: 1,
      lyuska: 1,
      fedya: 1,
      zhora: 1,
      arkasha: 1
    };
    for (const id of BRAWLER_IDS) {
      this.unlockedSkins[id] = ['default'];
      this.selectedSkins[id] = 'default';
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

  load(): void {
    try {
      const raw = localStorage.getItem(SAVE_STORAGE_KEY_V3) ?? localStorage.getItem(SAVE_STORAGE_KEY_V2);
      if (!raw) return;
      const data = JSON.parse(raw) as PersistedPlayerSave;
      if (data.name) this.name = data.name;
      if (data.customAvatar && isBrawlerId(data.customAvatar)) {
        this.customAvatar = data.customAvatar;
      } else {
        this.customAvatar = null;
      }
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
      if (data.levels) Object.assign(this.levels, data.levels);
      if (data.unlockedSkins) Object.assign(this.unlockedSkins, data.unlockedSkins);
      if (data.selectedSkins) Object.assign(this.selectedSkins, data.selectedSkins);
      for (const id of BRAWLER_IDS) {
        if (!this.levels[id]) this.levels[id] = 1;
        if (!Array.isArray(this.unlockedSkins[id])) this.unlockedSkins[id] = ['default'];
        if (!this.selectedSkins[id]) this.selectedSkins[id] = 'default';
      }
      if (Array.isArray(data.claimedPass)) this.claimedPass = data.claimedPass;
      if (Array.isArray(data.claimedTrophyRoad)) this.claimedTrophyRoad = data.claimedTrophyRoad;
      if (data.dailyChestReadyAt !== undefined) this.dailyChestReadyAt = data.dailyChestReadyAt;
      if (data.selectedBrawler && isBrawlerId(data.selectedBrawler)) {
        this.selectedBrawler = data.selectedBrawler;
      }
      if (data.selectedMode && isGameModeId(data.selectedMode) && GAME_MODES[data.selectedMode]) {
        this.selectedMode = data.selectedMode;
      }
      if (Array.isArray(data.quests) && data.quests.length === 3) {
        this.quests = data.quests.map((q) => {
          const tmpl = QUEST_POOL.find((p) => p.type === q.type);
          return tmpl ? { ...q, icon: tmpl.icon } : q;
        });
      }
    } catch {
      // Ignore corrupted saves
    }
  }

  save(): void {
    try {
      const payload: PersistedPlayerSave = {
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
      localStorage.setItem(SAVE_STORAGE_KEY_V3, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }

  resetToFresh(): void {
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
    for (const id of BRAWLER_IDS) {
      this.levels[id] = 1;
    }
    this.save();
  }

  addRewards(coins = 0, stars = 0, gems = 0, trophies = 0, tokens = 0): void {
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

  recordMatchStats(isWin: boolean, stats: MatchResultSummary = {}): void {
    this.matchesPlayed++;
    this.totalKills += stats.kills ?? 0;
    this.totalDamage += stats.damageDealt ?? 0;

    for (const q of this.quests) {
      if (q.type === 'wins' && isWin) q.progress = Math.min(q.target, q.progress + 1);
      else if (q.type === 'damage') q.progress = Math.min(q.target, q.progress + (stats.damageDealt ?? 0));
      else if (q.type === 'boxes') q.progress = Math.min(q.target, q.progress + (stats.boxesBroken ?? 0));
      else if (q.type === 'kills') q.progress = Math.min(q.target, q.progress + (stats.kills ?? 0));
      else if (q.type === 'stars') q.progress = Math.min(q.target, q.progress + (stats.starsCollected ?? 0));
      else if (q.type === 'matches') q.progress = Math.min(q.target, q.progress + 1);
    }

    if (isWin) {
      this.dailyChestReadyAt = 0;
    }
    this.save();
  }

  claimQuest(index: number): { coins: number; stars: number; gems: number } | null {
    const q = this.quests[index];
    if (!q || q.progress < q.target) return null;

    let coins = 0;
    let stars = 0;
    let gems = 0;
    if (q.rewardType === 'coins') coins = q.rewardAmount;
    else if (q.rewardType === 'stars') stars = q.rewardAmount;
    else if (q.rewardType === 'gems') gems = q.rewardAmount;

    this.addRewards(coins, stars, gems, 0, 35);

    const existingTypes = new Set(this.quests.map((item) => item.type));
    const candidates = QUEST_POOL.filter((p) => !existingTypes.has(p.type));
    const nextTemplate =
      candidates.length > 0
        ? candidates[Math.floor(Math.random() * candidates.length)]
        : QUEST_POOL[Math.floor(Math.random() * QUEST_POOL.length)];

    this.quests[index] = { ...nextTemplate, progress: 0 };
    this.save();
    return { coins, stars, gems };
  }

  getClaimableQuestsCount(): number {
    return this.quests.filter((q) => q.progress >= q.target).length;
  }

  hasUnclaimedPassReward(): boolean {
    if (this.bonusBoxesReady > 0) return true;
    for (let t = 1; t <= this.passTier; t++) {
      if (!this.claimedPass.includes(t)) return true;
    }
    return false;
  }

  hasUnclaimedTrophyRoad(): boolean {
    return TROPHY_ROAD_MILESTONES.some((m) => this.trophies >= m.trophies && !this.claimedTrophyRoad.includes(m.id));
  }

  getNextTrophyMilestone(): TrophyMilestone {
    return (
      TROPHY_ROAD_MILESTONES.find((m) => this.trophies < m.trophies) ??
      TROPHY_ROAD_MILESTONES[TROPHY_ROAD_MILESTONES.length - 1]
    );
  }

  isDailyChestReady(): boolean {
    return Date.now() >= (this.dailyChestReadyAt || 0);
  }

  getDailyCooldownText(): string {
    const diff = Math.max(0, Math.ceil(((this.dailyChestReadyAt || 0) - Date.now()) / 1000));
    if (diff <= 0) return 'БЕСПЛАТНО!';
    const min = Math.floor(diff / 60);
    const sec = diff % 60;
    return `${min}:${sec < 10 ? '0' : ''}${sec}`;
  }

  getBrawlerLevel(id: BrawlerId): number {
    return this.levels[id] ?? 1;
  }

  isSkinUnlocked(brawlerId: BrawlerId, skinId: string): boolean {
    if (skinId === 'default') return true;
    return Array.isArray(this.unlockedSkins[brawlerId]) && this.unlockedSkins[brawlerId].includes(skinId);
  }

  getSelectedSkin(brawlerId: BrawlerId): string {
    const s = this.selectedSkins[brawlerId] ?? 'default';
    return this.isSkinUnlocked(brawlerId, s) ? s : 'default';
  }

  selectOrBuySkin(
    brawlerId: BrawlerId,
    skinObj: BrawlerSkin | undefined
  ): { ok: boolean; bought?: boolean; reason?: 'missing' | 'coins' | 'gems' } {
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
    if (!Array.isArray(this.unlockedSkins[brawlerId])) {
      this.unlockedSkins[brawlerId] = ['default'];
    }
    this.unlockedSkins[brawlerId].push(skinObj.id);
    this.selectedSkins[brawlerId] = skinObj.id;
    this.save();
    return { ok: true, bought: true };
  }

  getPlayerLevel(): number {
    const lvlSum = Object.values(this.levels).reduce((acc, v) => acc + v, 0);
    return Math.max(1, Math.floor(this.trophies / 120) + Math.floor(lvlSum / 4));
  }

  getRankTitle(): string {
    for (const tier of RANK_TIERS) {
      if (this.trophies >= tier.minTrophies) return tier.title;
    }
    return RANK_TIERS[RANK_TIERS.length - 1].title;
  }

  canUpgrade(id: BrawlerId): boolean {
    if (!BRAWLERS[id]) return false;
    const stats = getBrawlerStatsAtLevel(id, this.getBrawlerLevel(id));
    if (stats.isMaxLevel) return false;
    return this.coins >= stats.upgradeCoins && this.stars >= stats.upgradeStars;
  }

  upgradeBrawler(id: BrawlerId): boolean {
    const lvl = this.getBrawlerLevel(id);
    const stats = getBrawlerStatsAtLevel(id, lvl);
    if (!this.canUpgrade(id)) return false;
    this.coins -= stats.upgradeCoins;
    this.stars -= stats.upgradeStars;
    this.levels[id] = lvl + 1;
    this.save();
    return true;
  }
}
