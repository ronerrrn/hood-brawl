// Единый источник правды: характеристики 10 бойцов, ульты, пассивки и скины
// Работает и в браузере (глобальные константы/функции), и в Node.js (CommonJS).

const MAX_BRAWLER_LEVEL = 11;
const STAR_POWER_UNLOCK_LEVEL = 7;

const BRAWLERS = {
  kolyan: {
    id: 'kolyan',
    name: 'Колян Шестёрка',
    title: 'ШЕСТЁРКА НА ПОДХВАТЕ',
    role: 'Стрелок',
    rarity: 'Начальный',
    rarityColor: '#38bdf8',
    avatarEmoji: '🧢',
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
    maxHp: 3500,
    damage: 940,
    bulletSpeed: 44,
    bulletRange: 35,
    bulletRadius: 0.42,
    reloadTime: 0.95,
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
      damage: 480,
      speed: 48,
      speedWithSP: 55,
      range: 38,
      radius: 0.42
    },
    starPower: {
      name: 'Шустрый калибр',
      icon: '🎯',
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
    avatarEmoji: '🕶️',
    desc: 'Крепкий боров в спортивках. Лупит картечью из двустволки в упор и давит линию!',
    quote: 'Всё по понятиям, братуха!',
    quotes: [
      'Всё чисто по понятиям!',
      'Авторитет шутить не любит!',
      'Сюда иди, разговор есть!',
      'Ща как наеду!'
    ],
    color: 0xf97316,
    speed: 12.4,
    maxHp: 5400,
    damage: 250, // 5 дробинок = 1250 урона в упор
    bulletSpeed: 30,
    bulletRange: 20,
    bulletRadius: 0.28,
    reloadTime: 1.4,
    maxAmmo: 3,
    superRequirement: 5,
    attackType: 'shotgun',
    attackName: 'Картечь с двустволки',
    burstCount: 5,
    superName: 'Бычий наезд',
    superDesc: 'Мощный таранный рывок на 20м: сбивает врагов на пути с отталкиванием (900 урона)',
    superStats: {
      dashDuration: 0.42,
      dashSpeed: 48,
      dashDamage: 900
    },
    starPower: {
      name: 'Стальные нервы',
      icon: '🛡️',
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
    avatarEmoji: '🦹',
    desc: 'Хитрый малый в капюшоне. Метает острые звенящие монетки-пятаки и атакует из засады.',
    quote: 'Ловкость рук — и никакого кипиша!',
    quotes: [
      'Ловкость рук — и никакого кипиша!',
      'Пятаки звенят в кармане!',
      'Не стой в дыму, задохнешься!',
      'Тише едешь — больше стащишь!'
    ],
    color: 0xa855f7,
    speed: 13.8,
    maxHp: 3200,
    damage: 400, // 3 монетки = 1200 урона
    bulletSpeed: 42,
    bulletRange: 25,
    bulletRadius: 0.32,
    reloadTime: 1.0,
    maxAmmo: 3,
    superRequirement: 5,
    attackType: 'triple',
    attackName: 'Веер пятаков',
    burstCount: 3,
    superName: 'Дымовая завеса',
    superDesc: 'Невидимость на 4с, +35% к скорости и засадный крит +35% к первому удару',
    superStats: {
      stealthDuration: 4.0,
      speedMult: 1.35,
      ambushDamageMult: 1.35
    },
    starPower: {
      name: 'Теневой куш',
      icon: '💨',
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
    avatarEmoji: '👶',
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
    damage: 1050,
    bulletSpeed: 28,
    bulletRange: 32,
    bulletRadius: 0.6,
    reloadTime: 1.4,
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
      blastRadius: 4.8,
      blastRadiusWithSP: 5.75,
      blastDamageMultWithSP: 1.12
    },
    starPower: {
      name: 'Усиленный заряд',
      icon: '💣',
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
    avatarEmoji: '🫖',
    desc: 'Закипает с пол-оборота! Обжигает врагов плотной конусной струёй кипящего пара.',
    quote: 'Ща чайку вскипятим, братухи!',
    quotes: [
      'Ща чайку вскипятим!',
      'Не стой под паром — обожжёт!',
      'Кипяток пошел, держись!',
      'Чайная церемония по понятиям!'
    ],
    color: 0x06b6d4,
    speed: 12.6,
    maxHp: 4600,
    damage: 230, // 5 струй = 1150 суммарно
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
      icon: '🔥',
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
    avatarEmoji: '🔨',
    desc: 'Могучий здоровяк в тельняшке. Крушит всё вокруг размашистым ударом стального ломика!',
    quote: 'Против лома нет приёма!',
    quotes: [
      'Против лома нет приёма!',
      'Ща быстро демонтирую!',
      'Тельняшка не мнётся!',
      'Ломик смазан и готов!'
    ],
    color: 0xd97706,
    speed: 13.6,
    maxHp: 5600,
    damage: 1500,
    bulletSpeed: 38,
    bulletRange: 11.5,
    bulletRadius: 1.2,
    reloadTime: 0.95,
    maxAmmo: 3,
    superRequirement: 4,
    attackType: 'cleave',
    attackName: 'Удар ломиком',
    burstCount: 1,
    superName: 'Сейсмический раскол',
    superDesc: 'Прыжок вперед с ударом в землю, пускающим трещину на 18м со станом на 1.2с (1100 урона)',
    superStats: {
      dashSpeed: 32,
      damage: 1100,
      fissureLength: 18,
      fissureWidth: 3.8,
      stunDuration: 1.2
    },
    starPower: {
      name: 'Тяжёлая рука',
      icon: '🩸',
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
    avatarEmoji: '🪒',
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
    damage: 980,
    bulletSpeed: 44,
    bulletRange: 33,
    bulletRadius: 0.38,
    reloadTime: 1.05,
    maxAmmo: 3,
    superRequirement: 4,
    attackType: 'ricochet',
    attackName: 'Зеркальная бритва',
    burstCount: 1,
    superName: 'Зеркальный калейдоскоп',
    superDesc: 'Веер из 6 сверкающих лезвий с 3 рикошетами от стен (+15% урона за отскок)',
    superStats: {
      blades: 6,
      damage: 750,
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
      icon: '✨',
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
    avatarEmoji: '💉',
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
    maxHp: 3800,
    damage: 700, // + 3 тика яда по 160 = 1180 суммарно
    bulletSpeed: 38,
    bulletRange: 30,
    bulletRadius: 0.4,
    reloadTime: 1.15,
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
      icon: '💚',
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
    avatarEmoji: '🛞',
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
    maxHp: 3800,
    damage: 1200,
    bulletSpeed: 25,
    bulletRange: 28,
    bulletRadius: 0.7,
    reloadTime: 1.4,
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
      icon: '⚡',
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
    avatarEmoji: '📻',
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
    maxHp: 4000,
    damage: 1050, // Цепь: 1050 -> 700 -> 500
    bulletSpeed: 40,
    bulletRange: 29,
    bulletRadius: 0.45,
    reloadTime: 1.15,
    maxAmmo: 3,
    superRequirement: 4,
    attackType: 'chain',
    attackName: 'Цепной радио-импульс',
    burstCount: 1,
    superName: 'Глушилка частот',
    superDesc: 'ЭМИ-взрыв радиусом 14м (850 урона): отключает вражеские атаки и ульту на 3.0с',
    superStats: {
      empRadius: 14,
      empDamage: 850,
      silenceDuration: 3.0,
      chainJumps: 2,
      chainJumpsWithSP: 3,
      chainDamages: [700, 500, 350],
      chainRadii: [11.0, 9.0, 8.0]
    },
    starPower: {
      name: 'Перегрузка сети',
      icon: '⚡',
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

function getBrawlerSkin(brawlerId, skinId = 'default') {
  const b = BRAWLERS[brawlerId];
  if (!b || !Array.isArray(b.skins) || b.skins.length === 0) {
    return { id: 'default', name: 'Классик', costType: 'free', cost: 0, body: (b && b.color) || 0x38bdf8, hat: 0x1e293b, accent: 0xffffff, shoe: 0xffffff };
  }
  return b.skins.find(s => s.id === skinId) || b.skins[0];
}

// Расчет характеристик с учетом уровня силы
function getBrawlerStatsAtLevel(brawlerId, level = 1) {
  const base = BRAWLERS[brawlerId];
  if (!base) return null;
  const clampedLvl = Math.max(1, Math.min(MAX_BRAWLER_LEVEL, level));
  const mult = 1 + (clampedLvl - 1) * 0.1; // +10% за уровень
  const damage = Math.round(base.damage * mult);
  const burstCount = base.burstCount || 1;
  return {
    hp: Math.round(base.maxHp * mult),
    damage: damage,
    burstDamage: damage * burstCount,
    burstCount: burstCount,
    mult: mult,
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

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    MAX_BRAWLER_LEVEL,
    STAR_POWER_UNLOCK_LEVEL,
    BRAWLERS,
    getBrawlerSkin,
    getBrawlerStatsAtLevel
  };
}
