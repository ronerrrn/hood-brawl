export type BrawlerId =
  | 'kolyan'
  | 'mishanya'
  | 'senya'
  | 'don'
  | 'vasya'
  | 'zurab'
  | 'lyuska'
  | 'fedya'
  | 'zhora'
  | 'arkasha';

export type AttackType =
  | 'single'
  | 'shotgun'
  | 'triple'
  | 'rocket'
  | 'steam'
  | 'cleave'
  | 'ricochet'
  | 'poison'
  | 'lob'
  | 'chain';

export type SkinCostType = 'free' | 'coins' | 'gems';

export interface BrawlerSkin {
  readonly id: string;
  readonly name: string;
  readonly costType: SkinCostType;
  readonly cost: number;
  readonly preview: string;
  readonly body: number;
  readonly hat: number;
  readonly accent: number;
  readonly shoe: number;
  readonly glow?: number;
}

export interface StarPowerConfig {
  readonly name: string;
  readonly icon: string;
  readonly desc: string;
  readonly speedMult?: number;
  readonly longRangeThreshold?: number;
  readonly longRangeDamageMult?: number;
  readonly hpThreshold?: number;
  readonly damageTakenMult?: number;
  readonly killHeal?: number;
  readonly killSpeedBoostDuration?: number;
  readonly reloadMult?: number;
  readonly hitHeal?: number;
  readonly knockbackForce?: number;
  readonly knockbackForceWithSP?: number;
  readonly allyHeal?: number;
  readonly poisonSlowDuration?: number;
  readonly chargeMult?: number;
  readonly slowDuration?: number;
}

export interface SuperStats {
  readonly bullets?: number;
  readonly spread?: number;
  readonly damage?: number;
  readonly speed?: number;
  readonly speedWithSP?: number;
  readonly range?: number;
  readonly radius?: number;
  readonly dashDuration?: number;
  readonly dashSpeed?: number;
  readonly dashDamage?: number;
  readonly stealthDuration?: number;
  readonly speedMult?: number;
  readonly ambushDamageMult?: number;
  readonly rockets?: number;
  readonly blastRadius?: number;
  readonly blastRadiusWithSP?: number;
  readonly blastDamageMultWithSP?: number;
  readonly jets?: number;
  readonly auraDuration?: number;
  readonly auraDurationWithSP?: number;
  readonly auraSpeedMult?: number;
  readonly fissureLength?: number;
  readonly fissureWidth?: number;
  readonly stunDuration?: number;
  readonly blades?: number;
  readonly bounces?: number;
  readonly bounceDamageMult?: number;
  readonly bounceDamageMultWithSP?: number;
  readonly bounceSpeedMultWithSP?: number;
  readonly poisonTicks?: number;
  readonly poisonTickDamage?: number;
  readonly zoneRadius?: number;
  readonly zoneDuration?: number;
  readonly traps?: number;
  readonly trapsWithSP?: number;
  readonly trapDamage?: number;
  readonly speedBoostDurationWithSP?: number;
  readonly empRadius?: number;
  readonly empDamage?: number;
  readonly silenceDuration?: number;
  readonly chainJumps?: number;
  readonly chainJumpsWithSP?: number;
  readonly chainDamages?: readonly number[];
  readonly chainRadii?: readonly number[];
}

export interface BrawlerConfig {
  readonly id: BrawlerId;
  readonly name: string;
  readonly title: string;
  readonly role: string;
  readonly rarity: string;
  readonly rarityColor: string;
  readonly roleIcon: string;
  readonly desc: string;
  readonly quote: string;
  readonly quotes: readonly string[];
  readonly color: number;
  readonly speed: number;
  readonly maxHp: number;
  readonly damage: number;
  readonly bulletSpeed: number;
  readonly bulletRange: number;
  readonly bulletRadius: number;
  readonly reloadTime: number;
  readonly maxAmmo: number;
  readonly superRequirement: number;
  readonly attackType: AttackType;
  readonly attackName: string;
  readonly burstCount: number;
  readonly superName: string;
  readonly superDesc: string;
  readonly superStats: SuperStats;
  readonly starPower: StarPowerConfig;
  readonly skins: readonly BrawlerSkin[];
}

export interface BrawlerComputedStats {
  readonly hp: number;
  readonly damage: number;
  readonly burstDamage: number;
  readonly burstCount: number;
  readonly mult: number;
  readonly speed: number;
  readonly bulletRange: number;
  readonly reloadTime: number;
  readonly level: number;
  readonly maxLevel: number;
  readonly isMaxLevel: boolean;
  readonly hasStarPower: boolean;
  readonly upgradeCoins: number;
  readonly upgradeStars: number;
}

export const MAX_BRAWLER_LEVEL = 11;
export const STAR_POWER_UNLOCK_LEVEL = 7;

export const BRAWLER_IDS: readonly BrawlerId[] = [
  'kolyan',
  'mishanya',
  'senya',
  'don',
  'vasya',
  'zurab',
  'lyuska',
  'fedya',
  'zhora',
  'arkasha'
];

export const BRAWLERS: Record<BrawlerId, BrawlerConfig> = {
  kolyan: {
    id: 'kolyan',
    name: 'Колян Шестёрка',
    title: 'ШЕСТЁРКА НА ПОДХВАТЕ',
    role: 'Стрелок',
    rarity: 'Начальный',
    rarityColor: '#38bdf8',
    roleIcon: 'target',
    desc: 'Дальнобойный задира. Стреляет тяжёлыми стальными шариками из рогатки на максимальную дистанцию!',
    quote: 'Шухер, атас на районе!',
    quotes: [
      'Шухер, пацаны!',
      'Рогатка к бою готова!',
      'Кто на районе главный?',
      'Чисто на реакциях!'
    ],
    color: 0x38bdf8,
    speed: 13.5,
    maxHp: 3350,
    damage: 720,
    bulletSpeed: 44,
    bulletRange: 35,
    bulletRadius: 0.42,
    reloadTime: 1.22,
    maxAmmo: 3,
    superRequirement: 4,
    attackType: 'single',
    attackName: 'Стальной шарик',
    burstCount: 1,
    superName: 'Шквальный залп',
    superDesc: 'Шквальный залп из 8 пробивных шаров вперёд в секторе прицела',
    superStats: {
      bullets: 8,
      spread: 0.32,
      damage: 430,
      speed: 48,
      speedWithSP: 55,
      range: 38,
      radius: 0.42
    },
    starPower: {
      name: 'Шустрый калибр',
      icon: 'target',
      desc: '+15% к скорости шаров и +15% урона на дистанции дальше 20м',
      speedMult: 1.15,
      longRangeThreshold: 20,
      longRangeDamageMult: 1.15
    },
    skins: [
      { id: 'default', name: 'Классик', costType: 'free', cost: 0, preview: '#38bdf8', body: 0x38bdf8, hat: 0xef4444, accent: 0x0284c7, shoe: 0xffffff },
      { id: 'toxic', name: 'Ядерный Колян', costType: 'coins', cost: 700, preview: '#22c55e', body: 0x16a34a, hat: 0xfacc15, accent: 0x15803d, shoe: 0xecfccb },
      { id: 'night', name: 'Ночной Кибер', costType: 'gems', cost: 25, preview: '#818cf8', body: 0x1e1b4b, hat: 0x38bdf8, accent: 0x6366f1, shoe: 0x38bdf8, glow: 0x38bdf8 }
    ]
  },

  mishanya: {
    id: 'mishanya',
    name: 'Мишаня Авторитет',
    title: 'РАЙОННЫЙ АВТОРИТЕТ',
    role: 'Тяжеловес',
    rarity: 'Редкий',
    rarityColor: '#22c55e',
    roleIcon: 'shield',
    desc: 'Крепкий боров в спортивках. Лупит картечью из двустволки в упор и давит линию!',
    quote: 'Всё по понятиям, братуха!',
    quotes: [
      'Всё чисто по понятиям!',
      'Авторитет шутить не любит!',
      'Сюда иди, разговор есть!',
      'Ща как наеду!'
    ],
    color: 0xf97316,
    speed: 13.2,
    maxHp: 5850,
    damage: 340,
    bulletSpeed: 30,
    bulletRange: 20,
    bulletRadius: 0.28,
    reloadTime: 1.15,
    maxAmmo: 3,
    superRequirement: 5,
    attackType: 'shotgun',
    attackName: 'Картечь с двустволки',
    burstCount: 5,
    superName: 'Бычий наезд',
    superDesc: 'Мощный таранный рывок на 20м: сбивает врагов на пути с отталкиванием (1100 урона)',
    superStats: {
      dashDuration: 0.42,
      dashSpeed: 48,
      dashDamage: 1100
    },
    starPower: {
      name: 'Стальные нервы',
      icon: 'shield',
      desc: 'При здоровье ниже 45% получает -22% входящего урона и +12% к скорости',
      hpThreshold: 0.45,
      damageTakenMult: 0.78,
      speedMult: 1.12
    },
    skins: [
      { id: 'default', name: 'Оранжевый Босс', costType: 'free', cost: 0, preview: '#f97316', body: 0xf97316, hat: 0xfbbf24, accent: 0x334155, shoe: 0x1e293b },
      { id: 'adidas', name: 'Чёрный Адик', costType: 'coins', cost: 800, preview: '#1e293b', body: 0x0f172a, hat: 0xfacc15, accent: 0xf8fafc, shoe: 0xf8fafc },
      { id: 'gold', name: 'Золотой Крёстный', costType: 'gems', cost: 30, preview: '#facc15', body: 0xca8a04, hat: 0xfef08a, accent: 0x78350f, shoe: 0xfacc15, glow: 0xf59e0b }
    ]
  },

  senya: {
    id: 'senya',
    name: 'Сеня Форточник',
    title: 'КАРМАННЫЙ ВОРЧУН',
    role: 'Ассасин',
    rarity: 'Эпический',
    rarityColor: '#a855f7',
    roleIcon: 'wind',
    desc: 'Хитрый малый в капюшоне. Метает острые звенящие монетки-пятаки и атакует из засады.',
    quote: 'Ловкость рук — и никакого кипиша!',
    quotes: [
      'Ловкость рук — и никакого кипиша!',
      'Пятаки звенят в кармане!',
      'Не стой в дыму, задохнешься!',
      'Тише едешь — больше стащишь!'
    ],
    color: 0xa855f7,
    speed: 14.3,
    maxHp: 3750,
    damage: 620,
    bulletSpeed: 42,
    bulletRange: 25,
    bulletRadius: 0.32,
    reloadTime: 0.92,
    maxAmmo: 3,
    superRequirement: 4,
    attackType: 'triple',
    attackName: 'Веер пятаков',
    burstCount: 3,
    superName: 'Дымовая завеса',
    superDesc: 'Невидимость на 4с, +35% к скорости и засадный крит +50% к первому удару',
    superStats: {
      stealthDuration: 4.0,
      speedMult: 1.35,
      ambushDamageMult: 1.50
    },
    starPower: {
      name: 'Теневой куш',
      icon: 'wind',
      desc: 'Каждое выбивание врага лечит +800 HP и ускоряет бег на +30% (2.5с)',
      killHeal: 800,
      killSpeedBoostDuration: 2.5
    },
    skins: [
      { id: 'default', name: 'Фиолетовый Тень', costType: 'free', cost: 0, preview: '#a855f7', body: 0x9333ea, hat: 0x1e293b, accent: 0xfbbf24, shoe: 0x334155 },
      { id: 'blood', name: 'Багровый Ниндзя', costType: 'coins', cost: 850, preview: '#e11d48', body: 0xbe123c, hat: 0x0f172a, accent: 0xf43f5e, shoe: 0x0f172a },
      { id: 'phantom', name: 'Призрак Района', costType: 'gems', cost: 30, preview: '#22d3ee', body: 0x0f172a, hat: 0x06b6d4, accent: 0x22d3ee, shoe: 0x22d3ee, glow: 0x22d3ee }
    ]
  },

  don: {
    id: 'don',
    name: 'Дон Карапуз',
    title: 'МАФИОЗИ В ПАМПЕРСЕ',
    role: 'Босс',
    rarity: 'Легендарный',
    rarityColor: '#facc15',
    roleIcon: 'crown',
    desc: 'Главный босс песочницы. Запускает ракеты с взрывным конфетти по площади!',
    quote: 'Ты просишь уважения, но делаешь это без соски!',
    quotes: [
      'Ты просишь уважения, но без соски!',
      'Мафия песочницы не дремлет!',
      'Держи праздничную хлопушку!',
      'Весь район под моим контролем!'
    ],
    color: 0xfacc15,
    speed: 11.8,
    maxHp: 4000,
    damage: 1150,
    bulletSpeed: 31,
    bulletRange: 32,
    bulletRadius: 0.6,
    reloadTime: 1.25,
    maxAmmo: 3,
    superRequirement: 4,
    attackType: 'rocket',
    attackName: 'Конфетти-ракета',
    burstCount: 1,
    superName: 'Мафиозный салют',
    superDesc: 'Ковёр из 6 взрывных ракет с мощным уроном по области',
    superStats: {
      rockets: 6,
      damage: 850,
      speed: 26,
      range: 32,
      radius: 0.6,
      blastRadius: 4.6,
      blastRadiusWithSP: 5.5,
      blastDamageMultWithSP: 1.12
    },
    starPower: {
      name: 'Усиленный заряд',
      icon: 'bomb',
      desc: '+20% радиус взрыва всех ракет и +12% к урону взрыва'
    },
    skins: [
      { id: 'default', name: 'Золотой Мафиози', costType: 'free', cost: 0, preview: '#facc15', body: 0xfacc15, hat: 0x0f172a, accent: 0xef4444, shoe: 0x0f172a },
      { id: 'white', name: 'Белый Смокинг', costType: 'coins', cost: 950, preview: '#f8fafc', body: 0xe2e8f0, hat: 0x1e293b, accent: 0x3b82f6, shoe: 0x1e293b },
      { id: 'inferno', name: 'Дон Инферно', costType: 'gems', cost: 35, preview: '#ef4444', body: 0x991b1b, hat: 0xfacc15, accent: 0xf97316, shoe: 0xfacc15, glow: 0xf97316 }
    ]
  },

  vasya: {
    id: 'vasya',
    name: 'Вася Кипятильник',
    title: 'МАСТЕР КИПЯТКА',
    role: 'Штурмовик',
    rarity: 'Сверхредкий',
    rarityColor: '#06b6d4',
    roleIcon: 'flame',
    desc: 'Закипает с пол-оборота! Обжигает врагов плотной конусной струёй кипящего пара.',
    quote: 'Ща чайку вскипятим, братухи!',
    quotes: [
      'Ща чайку вскипятим!',
      'Не стой под паром — обожжёт!',
      'Кипяток пошел, держись!',
      'Чайная церемония по понятиям!'
    ],
    color: 0x06b6d4,
    speed: 12.9,
    maxHp: 4850,
    damage: 260,
    bulletSpeed: 32,
    bulletRange: 21,
    bulletRadius: 0.55,
    reloadTime: 1.0,
    maxAmmo: 3,
    superRequirement: 5,
    attackType: 'steam',
    attackName: 'Струя кипятка',
    burstCount: 5,
    superName: 'Чайная буря',
    superDesc: 'Круговой паровой вихрь из 14 струй во все стороны + аура ускорения (+40%) на 3.5с',
    superStats: {
      jets: 14,
      damage: 420,
      speed: 32,
      range: 22,
      radius: 0.6,
      auraDuration: 3.5,
      auraDurationWithSP: 4.7,
      auraSpeedMult: 1.4
    },
    starPower: {
      name: 'Турбо-кипяток',
      icon: 'flame',
      desc: 'Ускоряет перезарядку чайника на 15% и продлевает паровую ауру на +1.2с',
      reloadMult: 0.85
    },
    skins: [
      { id: 'default', name: 'Голубой Пар', costType: 'free', cost: 0, preview: '#06b6d4', body: 0x06b6d4, hat: 0x0e7490, accent: 0x155e75, shoe: 0x0f172a },
      { id: 'lava', name: 'Адский Самовар', costType: 'coins', cost: 750, preview: '#f97316', body: 0xea580c, hat: 0x7c2d12, accent: 0xfacc15, shoe: 0x451a03 },
      { id: 'frost', name: 'Ледяной Азот', costType: 'gems', cost: 25, preview: '#93c5fd', body: 0x3b82f6, hat: 0x1e40af, accent: 0xbae6fd, shoe: 0xe0f2fe, glow: 0x60a5fa }
    ]
  },

  zurab: {
    id: 'zurab',
    name: 'Зураб Ломик',
    title: 'МАСТЕР ДЕМОНТАЖА',
    role: 'Разрушитель',
    rarity: 'Редкий',
    rarityColor: '#22c55e',
    roleIcon: 'fist',
    desc: 'Могучий здоровяк в тельняшке. Крушит всё вокруг размашистым ударом стального ломика!',
    quote: 'Против лома нет приёма!',
    quotes: [
      'Против лома нет приёма!',
      'Ща быстро демонтирую!',
      'Тельняшка не мнётся!',
      'Ломик смазан и готов!'
    ],
    color: 0xd97706,
    speed: 13.0,
    maxHp: 5000,
    damage: 1100,
    bulletSpeed: 38,
    bulletRange: 9.2,
    bulletRadius: 1.2,
    reloadTime: 1.28,
    maxAmmo: 3,
    superRequirement: 4,
    attackType: 'cleave',
    attackName: 'Удар ломиком',
    burstCount: 1,
    superName: 'Сейсмический раскол',
    superDesc: 'Прыжок вперед с ударом в землю, пускающим трещину на 18м со станом на 1.0с (900 урона)',
    superStats: {
      dashSpeed: 32,
      damage: 900,
      fissureLength: 18,
      fissureWidth: 3.8,
      stunDuration: 1.0
    },
    starPower: {
      name: 'Тяжёлая рука',
      icon: 'heart',
      desc: 'Каждый удар ломиком по врагу восстанавливает +220 HP и толкает сильнее',
      hitHeal: 220,
      knockbackForce: 20,
      knockbackForceWithSP: 26
    },
    skins: [
      { id: 'default', name: 'Тельняшка', costType: 'free', cost: 0, preview: '#d97706', body: 0xd97706, hat: 0x1e293b, accent: 0xffffff, shoe: 0x334155 },
      { id: 'sailor', name: 'Морской Волк', costType: 'coins', cost: 700, preview: '#0284c7', body: 0x0369a1, hat: 0x0f172a, accent: 0xf8fafc, shoe: 0x0f172a },
      { id: 'titan', name: 'Титановый лом', costType: 'gems', cost: 28, preview: '#f43f5e', body: 0x475569, hat: 0xf43f5e, accent: 0xfacc15, shoe: 0xf43f5e, glow: 0xf43f5e }
    ]
  },

  lyuska: {
    id: 'lyuska',
    name: 'Люська Бритва',
    title: 'ОСТРАЯ НА ЯЗЫК',
    role: 'Дуэлянт',
    rarity: 'Эпический',
    rarityColor: '#ec4899',
    roleIcon: 'sparkle',
    desc: 'Дерзкая девчонка в косухе. Её зеркальные лезвия отскакивают от стен и бьют из-за углов!',
    quote: 'Осторожно, порежу на лоскуты!',
    quotes: [
      'Осторожно, порежу на лоскуты!',
      'Отражение не врёт!',
      'Лови отскок из-за угла!',
      'Красота — опасная штука!'
    ],
    color: 0xec4899,
    speed: 13.2,
    maxHp: 3500,
    damage: 790,
    bulletSpeed: 44,
    bulletRange: 33,
    bulletRadius: 0.38,
    reloadTime: 1.20,
    maxAmmo: 3,
    superRequirement: 4,
    attackType: 'ricochet',
    attackName: 'Зеркальная бритва',
    burstCount: 1,
    superName: 'Зеркальный калейдоскоп',
    superDesc: 'Веер из 6 сверкающих лезвий с 3 рикошетами от стен (+15% урона за отскок)',
    superStats: {
      blades: 6,
      damage: 660,
      speed: 46,
      range: 36,
      radius: 0.4,
      bounces: 3,
      bounceDamageMult: 1.15,
      bounceDamageMultWithSP: 1.25,
      bounceSpeedMultWithSP: 1.2
    },
    starPower: {
      name: 'Алмазная заточка',
      icon: 'sparkle',
      desc: 'Отскок от стены ускоряет лезвие на 20% и усиливает урон на +25% (вместо +15%)'
    },
    skins: [
      { id: 'default', name: 'Розовый Панк', costType: 'free', cost: 0, preview: '#ec4899', body: 0xec4899, hat: 0xa855f7, accent: 0xfbcfe8, shoe: 0x1e293b },
      { id: 'cyber', name: 'Неон Токио', costType: 'coins', cost: 850, preview: '#06b6d4', body: 0x0f172a, hat: 0x22d3ee, accent: 0xf472b6, shoe: 0x22d3ee },
      { id: 'crimson', name: 'Кровавая Мэри', costType: 'gems', cost: 30, preview: '#ef4444', body: 0x991b1b, hat: 0xfef08a, accent: 0xfca5a5, shoe: 0x450a0a, glow: 0xef4444 }
    ]
  },

  fedya: {
    id: 'fedya',
    name: 'Федя Доктор',
    title: 'УЛИЧНЫЙ АЙБОЛИТ',
    role: 'Поддержка',
    rarity: 'Мифический',
    rarityColor: '#e11d48',
    roleIcon: 'heal',
    desc: 'Дворовый лекарь. Травит неприятелей ядрёной зелёнкой, подсвечивает их в кустах и лечит своих!',
    quote: 'Зелёнка лечит всё, даже совесть!',
    quotes: [
      'Зелёнка лечит всё!',
      'Дышите глубже, пациент!',
      'Ща сделаем укольчик!',
      'На перевязку становись!'
    ],
    color: 0x10b981,
    speed: 12.5,
    maxHp: 4100,
    damage: 780,
    bulletSpeed: 38,
    bulletRange: 30,
    bulletRadius: 0.4,
    reloadTime: 1.10,
    maxAmmo: 3,
    superRequirement: 4,
    attackType: 'poison',
    attackName: 'Шприц с зелёнкой',
    burstCount: 1,
    superName: 'Районная панацея',
    superDesc: 'Создаёт целебную зону на 5с: лечит своих на 450 HP/с, травит и замедляет врагов на 30%',
    superStats: {
      poisonTicks: 3,
      poisonTickDamage: 160,
      zoneRadius: 6.5,
      zoneDuration: 5.0
    },
    starPower: {
      name: 'Живая зелёнка',
      icon: 'heal',
      desc: 'В режиме 3 на 3 дротики лечат союзников на 520 HP, а яд замедляет врагов на 15%',
      allyHeal: 520,
      poisonSlowDuration: 1.0
    },
    skins: [
      { id: 'default', name: 'Изумрудная Зелёнка', costType: 'free', cost: 0, preview: '#10b981', body: 0x10b981, hat: 0xffffff, accent: 0xef4444, shoe: 0xffffff },
      { id: 'plague', name: 'Чумной Знахарь', costType: 'coins', cost: 900, preview: '#7c3aed', body: 0x312e81, hat: 0x1e293b, accent: 0xa855f7, shoe: 0x0f172a },
      { id: 'bio', name: 'Биохазард', costType: 'gems', cost: 30, preview: '#84cc16', body: 0x365314, hat: 0xfacc15, accent: 0xa3e635, shoe: 0xfacc15, glow: 0x84cc16 }
    ]
  },

  zhora: {
    id: 'zhora',
    name: 'Жора Бомбила',
    title: 'КОРОЛЬ ШАШЕЧЕК',
    role: 'Артиллерия',
    rarity: 'Сверхредкий',
    rarityColor: '#84cc16',
    roleIcon: 'bomb',
    desc: 'Таксист со стажем. Перебрасывает тяжёлые колёса через заборы и раскладывает шипы!',
    quote: 'Шеф, два счётчика — и погнали!',
    quotes: [
      'Шеф, два счётчика — и погнали!',
      'Дорогу молодым!',
      'Колёсико лови, браток!',
      'По ямам с ветерком!'
    ],
    color: 0x84cc16,
    speed: 11.8,
    maxHp: 3950,
    damage: 1200,
    bulletSpeed: 26,
    bulletRange: 28,
    bulletRadius: 0.7,
    reloadTime: 1.30,
    maxAmmo: 3,
    superRequirement: 4,
    attackType: 'lob',
    attackName: 'Бросок покрышки',
    burstCount: 1,
    superName: 'Шипованная полоса',
    superDesc: 'Раскладывает 3 ловушки-капкана (1000 урона и обездвиживание на 2.0с)',
    superStats: {
      traps: 3,
      trapsWithSP: 4,
      trapDamage: 1000,
      blastRadius: 4.4,
      blastRadiusWithSP: 5.3,
      speedBoostDurationWithSP: 2.5
    },
    starPower: {
      name: 'Турбо-счётчик',
      icon: 'bolt',
      desc: 'После броска шипов скорость Жоры растёт на +25% на 2.5с, а взрыв покрышки шире'
    },
    skins: [
      { id: 'default', name: 'Таксист-Лайм', costType: 'free', cost: 0, preview: '#84cc16', body: 0x84cc16, hat: 0x1e293b, accent: 0xfbbf24, shoe: 0x1e293b },
      { id: 'cab', name: 'Жёлтое Такси', costType: 'coins', cost: 750, preview: '#eab308', body: 0xeab308, hat: 0x0f172a, accent: 0x0f172a, shoe: 0x0f172a },
      { id: 'rally', name: 'Стритрейсер', costType: 'gems', cost: 25, preview: '#f97316', body: 0x1e293b, hat: 0xf97316, accent: 0x38bdf8, shoe: 0xf97316, glow: 0xf97316 }
    ]
  },

  arkasha: {
    id: 'arkasha',
    name: 'Аркадий Стукач',
    title: 'ЧАСТОТА В ЭФИРЕ',
    role: 'Контроль',
    rarity: 'Легендарный',
    rarityColor: '#6366f1',
    roleIcon: 'bolt',
    desc: 'Шпион на проводе. Запускает радиоволны с цепным током и глушит вражеские рации!',
    quote: 'Приём, приём, слышу вас чётко!',
    quotes: [
      'Приём! Всех сдал, один остался!',
      'Сигнал перехвачен!',
      'Эфир заблокирован!',
      'Лови высоковольтный импульс!'
    ],
    color: 0x6366f1,
    speed: 12.3,
    maxHp: 3800,
    damage: 880,
    bulletSpeed: 40,
    bulletRange: 29,
    bulletRadius: 0.45,
    reloadTime: 1.26,
    maxAmmo: 3,
    superRequirement: 4,
    attackType: 'chain',
    attackName: 'Цепной радио-импульс',
    burstCount: 1,
    superName: 'Глушилка частот',
    superDesc: 'ЭМИ-взрыв радиусом 14м (750 урона): отключает вражеские атаки и ульту на 3.0с',
    superStats: {
      empRadius: 14,
      empDamage: 750,
      silenceDuration: 3.0,
      chainJumps: 2,
      chainJumpsWithSP: 3,
      chainDamages: [700, 500, 350],
      chainRadii: [11.0, 9.0, 8.0]
    },
    starPower: {
      name: 'Перегрузка сети',
      icon: 'bolt',
      desc: 'Цепная молния бьёт до 4 целей и замедляет поражённых врагов на 20% (1.2с)',
      chargeMult: 1.2,
      slowDuration: 1.2
    },
    skins: [
      { id: 'default', name: 'Шпион Индиго', costType: 'free', cost: 0, preview: '#6366f1', body: 0x6366f1, hat: 0x1e1b4b, accent: 0x312e81, shoe: 0x0f172a },
      { id: 'agent', name: 'Агент 007', costType: 'coins', cost: 950, preview: '#334155', body: 0x1e293b, hat: 0x0f172a, accent: 0x475569, shoe: 0x0f172a },
      { id: 'tesla', name: 'Мегавольт', costType: 'gems', cost: 35, preview: '#38bdf8', body: 0x0284c7, hat: 0x0f172a, accent: 0x7dd3fc, shoe: 0x38bdf8, glow: 0x38bdf8 }
    ]
  }
};

export function isBrawlerId(value: string): value is BrawlerId {
  return value in BRAWLERS;
}

export function getBrawlerSkin(brawlerId: BrawlerId, skinId = 'default'): BrawlerSkin {
  const b = BRAWLERS[brawlerId];
  if (!b || b.skins.length === 0) {
    return {
      id: 'default',
      name: 'Классик',
      costType: 'free',
      cost: 0,
      preview: '#38bdf8',
      body: b?.color ?? 0x38bdf8,
      hat: 0x1e293b,
      accent: 0xffffff,
      shoe: 0xffffff
    };
  }
  return b.skins.find((s) => s.id === skinId) ?? b.skins[0];
}

export function getBrawlerStatsAtLevel(brawlerId: BrawlerId, level = 1): BrawlerComputedStats {
  const base = BRAWLERS[brawlerId];
  const clampedLvl = Math.max(1, Math.min(MAX_BRAWLER_LEVEL, level));
  const mult = 1 + (clampedLvl - 1) * 0.1;
  const damage = Math.round(base.damage * mult);
  const burstCount = base.burstCount || 1;
  return {
    hp: Math.round(base.maxHp * mult),
    damage,
    burstDamage: damage * burstCount,
    burstCount,
    mult,
    speed: base.speed,
    bulletRange: base.bulletRange,
    reloadTime: base.reloadTime,
    level: clampedLvl,
    maxLevel: MAX_BRAWLER_LEVEL,
    isMaxLevel: clampedLvl >= MAX_BRAWLER_LEVEL,
    hasStarPower: clampedLvl >= STAR_POWER_UNLOCK_LEVEL,
    upgradeCoins: clampedLvl * 150,
    upgradeStars: clampedLvl * 30
  };
}
