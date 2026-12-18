import { BRAWLER_IDS, type BrawlerId } from './brawlers';

export type QuestType = 'wins' | 'damage' | 'boxes' | 'kills' | 'stars' | 'matches';
export type RewardCurrency = 'coins' | 'stars' | 'gems';

export interface QuestTemplate {
  readonly icon: string;
  readonly name: string;
  readonly desc: string;
  readonly type: QuestType;
  readonly target: number;
  readonly rewardType: RewardCurrency;
  readonly rewardAmount: number;
}

export interface ActiveQuest extends QuestTemplate {
  progress: number;
}

export interface TrophyMilestone {
  readonly id: string;
  readonly trophies: number;
  readonly icon: string;
  readonly label: string;
  readonly coins: number;
  readonly stars: number;
  readonly gems: number;
  readonly box: boolean;
}

export interface PassReward {
  readonly tier: number;
  readonly label: string;
  readonly icon: string;
  readonly coins: number;
  readonly stars: number;
  readonly gems: number;
  readonly box: boolean;
}

export interface ShopOffer {
  readonly id: 'bigBox' | 'megaBox' | 'coinBag' | 'dailyChest';
  readonly gemCost: number;
  readonly coins: number;
  readonly stars: number;
  readonly bonusGems: number;
  readonly title: string;
}

export interface ClubMemberSeed {
  readonly role: string;
  readonly roleCls: 'leader' | 'elder' | '';
  readonly name: string;
  readonly trophies: number;
  readonly me: boolean;
}

export interface LeaderboardRivalSeed {
  readonly name: string;
  readonly trophies: number;
  readonly isMe: boolean;
}

export interface RankTier {
  readonly minTrophies: number;
  readonly title: string;
  readonly icon: string;
}

export const QUEST_POOL: readonly QuestTemplate[] = [
  { icon: 'skull', name: 'Королевский авторитет', desc: 'Победи в любом режиме (ТОП-1)', type: 'wins', target: 1, rewardType: 'coins', rewardAmount: 220 },
  { icon: 'flame', name: 'Шквал огня', desc: 'Нанеси 12,000 урона соперникам', type: 'damage', target: 12000, rewardType: 'stars', rewardAmount: 65 },
  { icon: 'chest', name: 'Медвежатник двора', desc: 'Разбей 5 ящиков с хабаром', type: 'boxes', target: 5, rewardType: 'coins', rewardAmount: 160 },
  { icon: 'fist', name: 'Вышибала района', desc: 'Выбей 4 соперников в бою', type: 'kills', target: 4, rewardType: 'gems', rewardAmount: 10 },
  { icon: 'star', name: 'Охотник за звёздами', desc: 'Подбери 6 звёзд усилений', type: 'stars', target: 6, rewardType: 'stars', rewardAmount: 55 },
  { icon: 'sword', name: 'Завсегдатай разборок', desc: 'Сыграй 2 полных боя', type: 'matches', target: 2, rewardType: 'coins', rewardAmount: 180 }
];

export const TROPHY_ROAD_MILESTONES: readonly TrophyMilestone[] = [
  { id: 'tr_100', trophies: 100, icon: 'coin', label: '150 Монет', coins: 150, stars: 0, gems: 0, box: false },
  { id: 'tr_250', trophies: 250, icon: 'star', label: '60 Очков силы', coins: 0, stars: 60, gems: 0, box: false },
  { id: 'tr_500', trophies: 500, icon: 'chestBig', label: 'Большой Ящик', coins: 220, stars: 70, gems: 8, box: true },
  { id: 'tr_800', trophies: 800, icon: 'muscle', label: '280 Монет + Ранг «Бывалый»', coins: 280, stars: 0, gems: 0, box: false },
  { id: 'tr_1000', trophies: 1000, icon: 'gem', label: '15 Брюликов', coins: 0, stars: 0, gems: 15, box: false },
  { id: 'tr_1350', trophies: 1350, icon: 'star', label: '120 Очков силы', coins: 0, stars: 120, gems: 0, box: false },
  { id: 'tr_1500', trophies: 1500, icon: 'chestMega', label: 'Мега-Ящик + Ранг «Смотрящий»', coins: 480, stars: 150, gems: 12, box: true },
  { id: 'tr_1800', trophies: 1800, icon: 'coin', label: '450 Монет', coins: 450, stars: 0, gems: 0, box: false },
  { id: 'tr_2100', trophies: 2100, icon: 'gem', label: '25 Брюликов', coins: 0, stars: 0, gems: 25, box: false },
  { id: 'tr_2500', trophies: 2500, icon: 'crown', label: 'Царский Ящик', coins: 700, stars: 220, gems: 20, box: true },
  { id: 'tr_3000', trophies: 3000, icon: 'flame', label: '300 Очков силы + 35 Брюликов', coins: 0, stars: 300, gems: 35, box: false },
  { id: 'tr_4000', trophies: 4000, icon: 'trophy', label: 'Легендарный Сейф', coins: 1200, stars: 400, gems: 50, box: true }
];

export const MAX_PASS_TIER = 15;

export const PASS_REWARDS: readonly PassReward[] = [
  { tier: 1, label: '200 Монет', icon: 'coin', coins: 200, stars: 0, gems: 0, box: false },
  { tier: 2, label: '80 Очков силы', icon: 'star', coins: 0, stars: 80, gems: 0, box: false },
  { tier: 3, label: 'Большой Ящик', icon: 'chestBig', coins: 250, stars: 65, gems: 6, box: true },
  { tier: 4, label: '350 Монет', icon: 'coin', coins: 350, stars: 0, gems: 0, box: false },
  { tier: 5, label: '20 Брюликов', icon: 'gem', coins: 0, stars: 0, gems: 20, box: false },
  { tier: 6, label: '140 Очков силы', icon: 'star', coins: 0, stars: 140, gems: 0, box: false },
  { tier: 7, label: 'Мега-Ящик', icon: 'chestMega', coins: 500, stars: 150, gems: 15, box: true },
  { tier: 8, label: '500 Монет', icon: 'coin', coins: 500, stars: 0, gems: 0, box: false },
  { tier: 9, label: '200 Очков силы', icon: 'star', coins: 0, stars: 200, gems: 0, box: false },
  { tier: 10, label: 'Двойной Мега-Ящик', icon: 'crown', coins: 900, stars: 280, gems: 25, box: true },
  { tier: 11, label: '650 Монет', icon: 'coin', coins: 650, stars: 0, gems: 0, box: false },
  { tier: 12, label: '240 Очков силы', icon: 'star', coins: 0, stars: 240, gems: 0, box: false },
  { tier: 13, label: '30 Брюликов', icon: 'gem', coins: 0, stars: 0, gems: 30, box: false },
  { tier: 14, label: '800 Монет', icon: 'coin', coins: 800, stars: 0, gems: 0, box: false },
  { tier: 15, label: 'Королевский Ящик', icon: 'trophy', coins: 1200, stars: 350, gems: 40, box: true }
];

export const SHOP_OFFERS: Record<ShopOffer['id'], ShopOffer> = {
  dailyChest: { id: 'dailyChest', gemCost: 0, coins: 160, stars: 55, bonusGems: 6, title: 'ДВОРОВОЙ ХАБАР' },
  bigBox: { id: 'bigBox', gemCost: 30, coins: 250, stars: 75, bonusGems: 10, title: 'БОЛЬШОЙ ЯЩИК' },
  megaBox: { id: 'megaBox', gemCost: 60, coins: 700, stars: 200, bonusGems: 10, title: 'МЕГА-ЯЩИК' },
  coinBag: { id: 'coinBag', gemCost: 20, coins: 1200, stars: 0, bonusGems: 0, title: 'МЕШОК БАБОК' }
};

export const AVATAR_OPTIONS: readonly (BrawlerId | null)[] = [null, ...BRAWLER_IDS];

export const DEFAULT_CLUB_MEMBERS: readonly Omit<ClubMemberSeed, 'me'>[] = [
  { role: 'ГЛАВАРЬ', roleCls: 'leader', name: 'Вася Авторитет', trophies: 3450 },
  { role: 'ЗАМ', roleCls: '', name: 'Димон Бритый', trophies: 2820 },
  { role: 'БРАТОК', roleCls: '', name: 'Сеня Форточник', trophies: 1480 },
  { role: 'БРАТОК', roleCls: '', name: 'Лёха Кастет', trophies: 940 }
];

export const DEFAULT_LEADERBOARD_RIVALS: readonly Omit<LeaderboardRivalSeed, 'isMe'>[] = [
  { name: 'Вася Авторитет', trophies: 3450 },
  { name: 'Димон Бритый', trophies: 2820 },
  { name: 'Сеня Форточник', trophies: 1480 },
  { name: 'Лёха Кастет', trophies: 940 },
  { name: 'Толик Бугор', trophies: 620 }
];

export const RANK_TIERS: readonly RankTier[] = [
  { minTrophies: 3500, title: 'Король Малины', icon: 'crown' },
  { minTrophies: 2500, title: 'Главный Авторитет', icon: 'flame' },
  { minTrophies: 1500, title: 'Смотрящий Двора', icon: 'star' },
  { minTrophies: 800, title: 'Бывалый Браток', icon: 'muscle' },
  { minTrophies: 0, title: 'Авторитет песочницы', icon: 'brawlers' }
];
