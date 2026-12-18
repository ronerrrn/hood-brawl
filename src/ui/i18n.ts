export type LangCode = 'ru' | 'en';

const LANG_STORAGE_KEY = 'hood_brawl_lang_v1';

const DICT = {
  ru: {
    play: 'В БОЙ!',
    lvlShort: 'Ур.',
    power: 'СИЛА',
    max: 'МАКС',
    maxLevelBanner: 'МАКСИМАЛЬНЫЙ УРОВЕНЬ!',
    upgrade: 'УЛУЧШИТЬ',
    skins: 'СКИНЫ',
    season1: 'СЕЗОН 1',
    brawlPass: 'БЛАТНОЙ ПАСС',
    rewardBang: 'НАГРАДА!',
    quests: 'ЗАДАНИЯ',
    dailyLoot: 'ХАБАР ДНЯ',
    free: 'БЕСПЛАТНО!',
    district: 'РАЙОН',
    clubTop: 'Банда • Топ',
    trophyRoad: 'ПУТЬ СЛАВЫ',
    claimBang: 'ЗАБЕРИ!',
    toTrophies: 'ДО',
    dockShop: 'МАГАЗИН',
    dockBrawlers: 'БОЙЦЫ',
    dockLobby: 'ЛОББИ',
    dockRewards: 'НАГРАДЫ',
    dockDistrict: 'РАЙОН',
    brawlersTitle: 'БОЙЦЫ РАЙОНА',
    brawlersSub: 'Выбирай бойца, прокачивай уровень и меняй образы',
    rewardsTitle: 'НАГРАДЫ СЕЗОНА',
    rewardsSub: 'Блатной пасс, задания и путь авторитета',
    tabPass: 'Блатной Пасс',
    tabQuests: 'Задания',
    tabTrophy: 'Путь Славы',
    shopTitle: 'МАЛИНА • МАГАЗИН',
    shopSub: 'Забирай бесплатный сундук и усиливай состав',
    shopDailySection: 'ЕЖЕДНЕВНЫЙ ПОДАРОК',
    shopDailyName: 'Дворовой Сундук',
    shopDailyDesc: 'Монеты, очки силы и брюлики — обнуляется после победы!',
    shopFreeBadge: 'ХАЛЯВА',
    shopClaim: 'ЗАБРАТЬ!',
    shopBoxesSection: 'СУНДУКИ И ВАЛЮТА',
    shopBigBox: 'Большой Ящик',
    shopBigDesc: '+250 Монет • +75 Очков силы',
    shopMegaBox: 'Мега-Ящик',
    shopMegaDesc: '+700 Монет • +200 Очков силы',
    shopHit: 'ХИТ',
    shopCoinsName: 'Мешок Бабок',
    shopCoinsDesc: '+1,200 Монет',
    districtTitle: 'РАЙОН И БАНДА',
    districtSub: 'Рейтинг авторитетов и твой состав',
    tabClub: 'Моя Банда',
    tabTop: 'Топ Района',
    clubName: 'Дворовые Авторитеты',
    clubMeta: 'Участников: 5 / 30 • Открытая банда',
    modeTitle: 'ВЫБОР РЕЖИМА',
    modeSub: 'Выбери арену и правила следующей схватки',
    profileTitle: 'ЛИЧНОЕ ДЕЛО',
    profileSub: 'Имя, звание, 3D-аватар и боевая статистика',
    statTrophies: 'Всего кубков',
    statWins: 'Побед на районе',
    statBrawlers: 'Бойцов',
    statKills: 'Повержено',
    statMatches: 'Боёв сыграно',
    statDamage: 'Нанесено урона',
    settingsTitle: 'НАСТРОЙКИ И ПОНЯТИЯ',
    settingsSub: 'Звук, графика 3D, управление и правила',
    tabSettings: 'Настройки',
    tabGuide: 'Понятия и управление',
    setSfx: 'Звуковые эффекты (SFX):',
    setMusic: 'Фоновая музыка:',
    setVolume: 'Громкость:',
    setQuality: 'Графика:',
    setShake: 'Тряска камеры:',
    setFps: 'Счётчик FPS в бою:',
    setTouch: 'Экранные стики:',
    setLang: 'Язык интерфейса:',
    setReset: 'Сбросить прогресс:',
    on: 'ВКЛ',
    off: 'ВЫКЛ',
    touchAuto: 'АВТО',
    touchAlways: 'ВСЕГДА',
    resetBtn: 'СБРОС',
    resetConfirm: 'ТОЧНО СБРОСИТЬ?',
    done: 'ГОТОВО',
    pauseTitle: 'ПАУЗА',
    resume: 'ПРОДОЛЖИТЬ',
    exitLobby: 'В ЛОББИ',
    victory: 'ПОБЕДА!',
    defeat: 'ОПАЧКИ!',
    top1: 'ТОП #1 НА РАЙОНЕ',
    placePrefix: 'МЕСТО #',
    replay: 'ЕЩЁ РАЗ',
    toLobby: 'В ЛОББИ',
    statResKills: 'Повержено соперников',
    statResStars: 'Звёзд / Кристаллов',
    statResDmg: 'Нанесено урона',
    statResExtra: 'Точность / Время',
    claimAll: 'ЗАБРАТЬ ВСЁ!',
    openingLoot: 'ОТКРЫВАЕМ ХАБАР...',
    superLabel: 'УЛЬТА',
    alivePrefix: 'Живых:',
    claimed: 'ЗАБРАНО',
    locked: 'ЗАКРЫТО',
    equipped: 'НАДЕТО',
    choose: 'ВЫБРАТЬ',
    inBattle: 'В БОЮ',
    coinsWord: 'Монеты',
    starsWord: 'Очки силы',
    gemsWord: 'Брюлики',
    trophiesWord: 'Кубков',
    passWord: 'Пасс',
    qHigh: 'ВЫСОКАЯ',
    qMed: 'СРЕДНЯЯ',
    qLow: 'НИЗКАЯ'
  },
  en: {
    play: 'PLAY!',
    lvlShort: 'Lv.',
    power: 'POWER',
    max: 'MAX',
    maxLevelBanner: 'MAX POWER LEVEL!',
    upgrade: 'UPGRADE',
    skins: 'SKINS',
    season1: 'SEASON 1',
    brawlPass: 'BRAWL PASS',
    rewardBang: 'REWARD!',
    quests: 'QUESTS',
    dailyLoot: 'DAILY LOOT',
    free: 'FREE!',
    district: 'DISTRICT',
    clubTop: 'Club • Top',
    trophyRoad: 'TROPHY ROAD',
    claimBang: 'CLAIM!',
    toTrophies: 'NEXT',
    dockShop: 'SHOP',
    dockBrawlers: 'BRAWLERS',
    dockLobby: 'LOBBY',
    dockRewards: 'REWARDS',
    dockDistrict: 'DISTRICT',
    brawlersTitle: 'HOOD BRAWLERS',
    brawlersSub: 'Pick your fighter, level up stats and equip skins',
    rewardsTitle: 'SEASON REWARDS',
    rewardsSub: 'Brawl Pass, daily quests and Trophy Road',
    tabPass: 'Brawl Pass',
    tabQuests: 'Quests',
    tabTrophy: 'Trophy Road',
    shopTitle: 'MALINA • SHOP',
    shopSub: 'Claim free daily chests and power up your squad',
    shopDailySection: 'DAILY GIFT',
    shopDailyName: 'Courtyard Chest',
    shopDailyDesc: 'Coins, Power Points & Gems — resets after a victory!',
    shopFreeBadge: 'FREE',
    shopClaim: 'CLAIM!',
    shopBoxesSection: 'BOXES & CURRENCY',
    shopBigBox: 'Big Box',
    shopBigDesc: '+250 Coins • +75 Power Points',
    shopMegaBox: 'Mega Box',
    shopMegaDesc: '+700 Coins • +200 Power Points',
    shopHit: 'HOT',
    shopCoinsName: 'Bag of Coins',
    shopCoinsDesc: '+1,200 Coins',
    districtTitle: 'DISTRICT & CLUB',
    districtSub: 'Local leaderboard and your club roster',
    tabClub: 'My Club',
    tabTop: 'Leaderboard',
    clubName: 'Yard Legends',
    clubMeta: 'Members: 5 / 30 • Open Club',
    modeTitle: 'SELECT MODE',
    modeSub: 'Pick the arena and rules for your next match',
    profileTitle: 'PLAYER PROFILE',
    profileSub: 'Nickname, rank, 3D avatar and combat stats',
    statTrophies: 'Total Trophies',
    statWins: 'Victories',
    statBrawlers: 'Brawlers',
    statKills: 'Eliminations',
    statMatches: 'Matches Played',
    statDamage: 'Total Damage',
    settingsTitle: 'SETTINGS & GUIDE',
    settingsSub: 'Audio, 3D graphics, controls and rules',
    tabSettings: 'Settings',
    tabGuide: 'Rules & Controls',
    setSfx: 'Sound Effects (SFX):',
    setMusic: 'Background Music:',
    setVolume: 'Master Volume:',
    setQuality: '3D Graphics:',
    setShake: 'Camera Shake:',
    setFps: 'Battle FPS Counter:',
    setTouch: 'Touch Joysticks:',
    setLang: 'Language:',
    setReset: 'Reset Progress:',
    on: 'ON',
    off: 'OFF',
    touchAuto: 'AUTO',
    touchAlways: 'ALWAYS',
    resetBtn: 'RESET',
    resetConfirm: 'CONFIRM RESET?',
    done: 'DONE',
    pauseTitle: 'PAUSED',
    resume: 'RESUME',
    exitLobby: 'LOBBY',
    victory: 'VICTORY!',
    defeat: 'DEFEAT!',
    top1: 'RANK #1 CHAMPION',
    placePrefix: 'RANK #',
    replay: 'PLAY AGAIN',
    toLobby: 'LOBBY',
    statResKills: 'Eliminations',
    statResStars: 'Stars / Gems',
    statResDmg: 'Damage Dealt',
    statResExtra: 'Accuracy / Time',
    claimAll: 'CLAIM ALL!',
    openingLoot: 'OPENING LOOT...',
    superLabel: 'SUPER',
    alivePrefix: 'Alive:',
    claimed: 'CLAIMED',
    locked: 'LOCKED',
    equipped: 'EQUIPPED',
    choose: 'SELECT',
    inBattle: 'ACTIVE',
    coinsWord: 'Coins',
    starsWord: 'Power Pts',
    gemsWord: 'Gems',
    trophiesWord: 'Trophies',
    passWord: 'Pass',
    qHigh: 'HIGH',
    qMed: 'MEDIUM',
    qLow: 'LOW'
  }
} as const;

export type I18nKey = keyof typeof DICT.ru;

let currentLang: LangCode = 'ru';

try {
  const saved = localStorage.getItem(LANG_STORAGE_KEY);
  if (saved === 'ru' || saved === 'en') {
    currentLang = saved;
  }
} catch {
  // Ignore storage errors
}

export function getLang(): LangCode {
  return currentLang;
}

export function setLang(lang: LangCode): void {
  currentLang = lang;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
}

export function toggleLang(): LangCode {
  const next: LangCode = currentLang === 'ru' ? 'en' : 'ru';
  setLang(next);
  return next;
}

export function t(key: I18nKey): string {
  return DICT[currentLang][key];
}

export function applyI18nToDom(root: ParentNode = document): void {
  const nodes = root.querySelectorAll<HTMLElement>('[data-i18n]');
  nodes.forEach((node) => {
    const key = node.dataset.i18n as I18nKey | undefined;
    if (key && key in DICT[currentLang]) {
      node.textContent = DICT[currentLang][key];
    }
  });
}
