// Конфигурация, пассивные навыки, расцветки (скины) и процедурные 3D-модели бойцов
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
    starPower: {
      name: 'Шустрый калибр',
      icon: '🎯',
      desc: '+15% к скорости шаров и +15% урона на дистанции дальше 20м'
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
    starPower: {
      name: 'Стальные нервы',
      icon: '🛡️',
      desc: 'При здоровье ниже 45% получает -22% входящего урона и +12% к скорости'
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
    starPower: {
      name: 'Теневой куш',
      icon: '💨',
      desc: 'Каждое выбивание врага лечит +800 HP и ускоряет бег на +30% (2.5с)'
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
    starPower: {
      name: 'Турбо-кипяток',
      icon: '🔥',
      desc: 'Ускоряет перезарядку чайника на 15% и продлевает паровую ауру на +1.2с'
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
    starPower: {
      name: 'Тяжёлая рука',
      icon: '🩸',
      desc: 'Каждый удар ломиком по врагу восстанавливает +220 HP и толкает сильнее'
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
    starPower: {
      name: 'Живая зелёнка',
      icon: '💚',
      desc: 'В режиме 3 на 3 дротики лечат союзников на 520 HP, а яд замедляет врагов на 15%'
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
    starPower: {
      name: 'Перегрузка сети',
      icon: '⚡',
      desc: 'Цепная молния бьёт до 4 целей и замедляет поражённых врагов на 20% (1.2с)'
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

function setSRGBHex(colorObj, hex) {
  if (!colorObj) return;
  colorObj.setHex(hex);
  if (colorObj.convertSRGBToLinear) colorObj.convertSRGBToLinear();
}

function applySRGB(mat) {
  if (!mat) return mat;
  if (mat.color && mat.color.convertSRGBToLinear) mat.color.convertSRGBToLinear();
  if (mat.emissive && mat.emissive.convertSRGBToLinear) mat.emissive.convertSRGBToLinear();
  return mat;
}

// Фабрика создания 3D-моделей чувачков
class BrawlerModelBuilder {
  static create(id, skinId = 'default') {
    const group = new THREE.Group();
    const skin = getBrawlerSkin(id, skinId);

    // Общие PBR-материалы с корректным sRGB -> Linear преобразованием
    const std = (color, roughness = 0.38, metalness = 0.16, emissive = 0x000000, emissiveIntensity = 0) => {
      const m = applySRGB(new THREE.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity }));
      m.userData = { baseEmissive: emissive, baseEmissiveIntensity: emissiveIntensity, baseOpacity: 1, baseTransparent: false };
      return m;
    };

    const skinMat = std(0xffd2a6, 0.52, 0.04); // теплый телесный цвет лица
    const eyeWhiteMat = std(0xffffff, 0.18, 0.05);
    const eyePupilMat = std(0x0f172a, 0.12, 0.15);
    const darkMat = std(0x1e293b, 0.36, 0.24);
    const goldMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.88, roughness: 0.18 }));
    goldMat.userData = { baseEmissive: 0x000000, baseEmissiveIntensity: 0, baseOpacity: 1, baseTransparent: false };
    const silverMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.15 }));
    silverMat.userData = { baseEmissive: 0x000000, baseEmissiveIntensity: 0, baseOpacity: 1, baseTransparent: false };

    const bodyColor = skin.body;
    const bodyEmissive = skin.glow || 0x000000;
    const bodyEmissiveInt = skin.glow ? 0.22 : 0;
    const bodyMat = std(bodyColor, 0.32, 0.18, bodyEmissive, bodyEmissiveInt);
    const shoeMat = std(skin.shoe || 0xffffff, 0.42, 0.12);
    const soleMat = std(0x0f172a, 0.7, 0.05);

    // 1. Тело-колобок + стильный тёмный контур в стиле Brawl Stars
    const bodyGeo = new THREE.SphereGeometry(1.2, 24, 20);
    bodyGeo.scale(1, 0.95, 0.95);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 1.32;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const outlineGeo = new THREE.SphereGeometry(1.265, 20, 16);
    outlineGeo.scale(1, 0.95, 0.95);
    const outlineMat = applySRGB(new THREE.MeshBasicMaterial({
      color: 0x050814,
      side: THREE.BackSide,
      transparent: false,
      opacity: 1.0
    }));
    outlineMat.userData = { baseOpacity: 1, baseTransparent: false, isOutline: true };
    const bodyOutline = new THREE.Mesh(outlineGeo, outlineMat);
    bodyOutline.position.y = 1.32;
    bodyOutline.name = 'bodyOutline';
    group.add(bodyOutline);

    // 1.5 Кроссовки / ботинки для живой анимации бега
    const createShoe = (side) => {
      const shoeGrp = new THREE.Group();
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.72), shoeMat);
      upper.position.set(0, 0.2, 0.08);
      upper.castShadow = true;
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.78), soleMat);
      sole.position.set(0, 0.05, 0.08);
      shoeGrp.add(upper, sole);
      shoeGrp.position.set(side * 0.56, 0, 0.12);
      return shoeGrp;
    };
    const footL = createShoe(-1);
    const footR = createShoe(1);
    group.add(footL, footR);

    // 2. Лицо (выпуклая телесная зона)
    const faceGeo = new THREE.SphereGeometry(0.75, 16, 14);
    faceGeo.scale(1.1, 0.9, 0.5);
    const face = new THREE.Mesh(faceGeo, skinMat);
    face.position.set(0, 1.32, 0.92);
    group.add(face);

    // 3. Глаза и уникальные элементы лица
    if (id === 'mishanya') {
      const glasses = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.25), darkMat);
      glasses.position.set(0, 1.52, 1.15);
      glasses.castShadow = true;
      group.add(glasses);

      const rimMat = std(skin.hat || 0xfbbf24, 0.22, 0.85);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.5, 0.1), rimMat);
      rim.position.set(0, 1.52, 1.12);
      group.add(rim);

      const chainGeo = new THREE.TorusGeometry(0.85, 0.14, 10, 24);
      chainGeo.scale(1, 0.4, 1);
      const chain = new THREE.Mesh(chainGeo, rimMat);
      chain.position.set(0, 0.82, 0.45);
      chain.rotation.x = Math.PI * 0.25;
      group.add(chain);

      const med = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16), rimMat);
      med.position.set(0, 0.47, 1.1);
      med.rotation.x = Math.PI * 0.5;
      group.add(med);
    } else if (id === 'senya') {
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.35), std(skin.hat || 0x1e293b, 0.5, 0.15));
      mask.position.set(0, 1.12, 1.1);
      group.add(mask);

      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.1), eyePupilMat);
        eye.position.set(side * 0.32, 1.52, 1.18);
        eye.rotation.z = side * 0.18;
        group.add(eye);
      }
    } else if (id === 'don') {
      for (const side of [-1, 1]) {
        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), eyeWhiteMat);
        eyeW.position.set(side * 0.32, 1.49, 1.18);
        group.add(eyeW);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), eyePupilMat);
        pupil.position.set(side * 0.32, 1.49, 1.34);
        group.add(pupil);
      }

      const monocleRim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 16), goldMat);
      monocleRim.position.set(0.32, 1.49, 1.28);
      group.add(monocleRim);

      const bowGeo = new THREE.ConeGeometry(0.28, 0.35, 4);
      const bowMat = std(skin.accent || 0xef4444, 0.38, 0.1);
      const bowL = new THREE.Mesh(bowGeo, bowMat);
      bowL.rotation.z = Math.PI * 0.5;
      bowL.position.set(-0.2, 0.67, 1.1);
      group.add(bowL);

      const bowR = new THREE.Mesh(bowGeo, bowMat);
      bowR.rotation.z = -Math.PI * 0.5;
      bowR.position.set(0.2, 0.67, 1.1);
      group.add(bowR);
    } else if (id === 'zurab') {
      for (const side of [-1, 1]) {
        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), eyeWhiteMat);
        eyeW.position.set(side * 0.32, 1.52, 1.18);
        group.add(eyeW);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), eyePupilMat);
        pupil.position.set(side * 0.32, 1.52, 1.34);
        group.add(pupil);
      }

      const mustacheGeo = new THREE.TorusGeometry(0.35, 0.12, 8, 16, Math.PI * 0.85);
      const mustache = new THREE.Mesh(mustacheGeo, std(skin.hat || 0x1e293b, 0.5, 0.15));
      mustache.position.set(0, 1.22, 1.25);
      mustache.rotation.z = Math.PI;
      group.add(mustache);

      const stripeMat = std(skin.accent || 0xffffff, 0.5, 0.05);
      for (let s = 0; s < 3; s++) {
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(1.21, 0.08, 8, 24), stripeMat);
        stripe.position.set(0, 0.77 + s * 0.32, 0);
        stripe.rotation.x = Math.PI * 0.5;
        group.add(stripe);
      }
    } else if (id === 'fedya') {
      for (const side of [-1, 1]) {
        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), eyeWhiteMat);
        eyeW.position.set(side * 0.32, 1.49, 1.18);
        group.add(eyeW);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), std(0x047857, 0.15, 0.15));
        pupil.position.set(side * 0.32, 1.49, 1.34);
        group.add(pupil);

        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 16), silverMat);
        rim.position.set(side * 0.32, 1.49, 1.28);
        group.add(rim);
      }

      const mirrorMat = std(0xf1f5f9, 0.1, 0.95);
      const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 16), mirrorMat);
      mirror.position.set(0, 2.12, 1.18);
      mirror.rotation.x = Math.PI * 0.45;
      group.add(mirror);

      const band = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.06, 8, 24), darkMat);
      band.position.set(0, 2.07, 0);
      band.rotation.x = Math.PI * 0.5;
      group.add(band);
    } else if (id === 'lyuska') {
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 14), eyeWhiteMat);
      eyeW.position.set(-0.32, 1.51, 1.18);
      group.add(eyeW);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), std(0xdb2777, 0.15, 0.15));
      pupil.position.set(-0.32, 1.51, 1.36);
      group.add(pupil);

      const wink = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 12, Math.PI), darkMat);
      wink.position.set(0.32, 1.49, 1.24);
      wink.rotation.x = Math.PI * 0.8;
      group.add(wink);

      const lips = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), std(0xef4444, 0.25, 0.08));
      lips.scale.set(1.5, 0.8, 0.6);
      lips.position.set(0, 1.19, 1.26);
      group.add(lips);
    } else if (id === 'zhora') {
      for (const side of [-1, 1]) {
        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), eyeWhiteMat);
        eyeW.position.set(side * 0.32, 1.49, 1.18);
        group.add(eyeW);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), eyePupilMat);
        pupil.position.set(side * 0.32, 1.49, 1.34);
        group.add(pupil);
      }

      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.18), darkMat);
      stache.position.set(0, 1.23, 1.26);
      group.add(stache);
    } else if (id === 'arkasha') {
      const spyGlasses = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 0.2), darkMat);
      spyGlasses.position.set(0, 1.53, 1.2);
      group.add(spyGlasses);

      const collarMat = std(skin.accent || 0x312e81, 0.48, 0.12);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.2, 0.6, 18, 1, true, Math.PI * 0.3, Math.PI * 1.4), collarMat);
      collar.position.set(0, 1.17, 0);
      group.add(collar);
    } else if (id === 'vasya') {
      for (const side of [-1, 1]) {
        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), eyeWhiteMat);
        eyeW.position.set(side * 0.32, 1.49, 1.18);
        group.add(eyeW);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), eyePupilMat);
        pupil.position.set(side * 0.32, 1.49, 1.34);
        group.add(pupil);
      }

      const hair = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 6), std(0xb45309, 0.6, 0.05));
      hair.position.set(0, 2.17, 1.05);
      hair.rotation.x = Math.PI * 0.35;
      group.add(hair);
    } else {
      for (const side of [-1, 1]) {
        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 14), eyeWhiteMat);
        eyeW.position.set(side * 0.34, 1.49, 1.16);
        group.add(eyeW);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), std(0x0284c7, 0.15, 0.15));
        pupil.position.set(side * 0.34, 1.49, 1.35);
        group.add(pupil);

        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeWhiteMat);
        glint.position.set(side * 0.34 + 0.04, 1.53, 1.43);
        group.add(glint);
      }

      const smile = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 12, Math.PI), darkMat);
      smile.position.set(0, 1.19, 1.25);
      smile.rotation.x = Math.PI * 0.9;
      group.add(smile);
    }

    // 4. Головные уборы
    if (id === 'kolyan') {
      const capMat = std(skin.hat || 0xef4444, 0.42, 0.1);
      const capTop = new THREE.Mesh(new THREE.SphereGeometry(1.22, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), capMat);
      capTop.position.set(0, 1.42, 0);
      group.add(capTop);

      const visor = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.08, 16, 1, false, Math.PI * 0.7, Math.PI * 0.6), std(skin.hat || 0xb91c1c, 0.45, 0.12));
      visor.position.set(0, 2.12, 0.15);
      visor.rotation.x = -Math.PI * 0.18;
      group.add(visor);
    } else if (id === 'don') {
      const hatMat = std(skin.hat || 0x0f172a, 0.5, 0.15);
      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.08, 24), hatMat);
      hatBrim.position.set(0, 2.22, 0);
      hatBrim.rotation.x = -0.08;
      group.add(hatBrim);

      const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.85, 20), hatMat);
      hatCrown.position.set(0, 2.65, 0);
      hatCrown.rotation.x = -0.08;
      group.add(hatCrown);

      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.22, 0.18, 20), std(skin.accent || 0xef4444, 0.35, 0.15));
      ribbon.position.set(0, 2.37, 0);
      ribbon.rotation.x = -0.08;
      group.add(ribbon);
    } else if (id === 'senya') {
      const beanie = new THREE.Mesh(new THREE.SphereGeometry(1.24, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), std(skin.hat || 0x1e293b, 0.45, 0.15));
      beanie.position.set(0, 1.39, 0);
      group.add(beanie);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.15, 10, 24), std(skin.accent || 0x334155, 0.55, 0.1));
      rim.position.set(0, 1.89, 0);
      rim.rotation.x = Math.PI * 0.5;
      group.add(rim);
    } else if (id === 'vasya') {
      const workCapMat = std(skin.hat || 0x0e7490, 0.45, 0.12);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.25, 0.5, 18), workCapMat);
      cap.position.set(0, 2.17, 0);
      group.add(cap);

      const capVisor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.65), std(skin.accent || 0x155e75, 0.45, 0.15));
      capVisor.position.set(0, 2.12, 1.15);
      capVisor.rotation.x = 0.12;
      group.add(capVisor);
    } else if (id === 'fedya') {
      const medMat = std(skin.hat || 0xffffff, 0.35, 0.05);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.18, 0.75, 18), medMat);
      cap.position.set(0, 2.37, 0);
      group.add(cap);

      const crossMat = std(skin.accent || 0xef4444, 0.3, 0.1);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.08), crossMat);
      crossH.position.set(0, 2.37, 1.14);
      group.add(crossH);

      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.08), crossMat);
      crossV.position.set(0, 2.37, 1.14);
      group.add(crossV);
    } else if (id === 'zhora') {
      const capAeroMat = std(skin.hat || 0x1e293b, 0.45, 0.18);
      const aeroBrim = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.0, 0.14, 24), capAeroMat);
      aeroBrim.position.set(0, 2.25, 0);
      aeroBrim.rotation.x = 0.08;
      group.add(aeroBrim);

      const aeroTop = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.25, 0.45, 18), capAeroMat);
      aeroTop.position.set(0, 2.49, 0);
      group.add(aeroTop);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.7), std(skin.accent || 0x0f172a, 0.35, 0.2));
      visor.position.set(0, 2.17, 1.25);
      visor.rotation.x = 0.15;
      group.add(visor);
    } else if (id === 'lyuska') {
      const mohawkMat = std(skin.hat || 0xa855f7, 0.32, 0.18);
      for (let m = 0; m < 5; m++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.75 - m * 0.08, 8), mohawkMat);
        spike.position.set(0, 2.17 + (4 - m) * 0.08, 0.8 - m * 0.4);
        spike.rotation.x = -0.15 + m * 0.1;
        group.add(spike);
      }
    } else if (id === 'arkasha') {
      const spyHatMat = std(skin.hat || 0x1e1b4b, 0.42, 0.2);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.08, 20), spyHatMat);
      brim.position.set(0, 2.17, 0);
      brim.rotation.x = 0.1;
      group.add(brim);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.7, 18), spyHatMat);
      crown.position.set(0, 2.52, 0);
      crown.rotation.x = 0.1;
      group.add(crown);
    }

    // 5. Руки и Оружие
    const handsGroup = new THREE.Group();
    handsGroup.name = 'hands';

    for (const side of [-1, 1]) {
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), skinMat);
      hand.position.set(side * 1.3, 0.97, 0.5);
      hand.castShadow = true;
      handsGroup.add(hand);
    }

    let weapon = null;
    if (id === 'mishanya') {
      weapon = new THREE.Group();
      const barrelMat = std(0x334155, 0.3, 0.8);
      const woodMat = std(0x78350f, 0.65, 0.06);

      for (const offset of [-0.12, 0.12]) {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.6, 12), barrelMat);
        barrel.rotation.x = Math.PI * 0.5;
        barrel.position.set(offset, 0, 0.8);
        weapon.add(barrel);
      }
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.4, 0.8), woodMat);
      stock.position.set(0, -0.1, 0);
      weapon.add(stock);
    } else if (id === 'don') {
      weapon = new THREE.Group();
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 1.8, 16), std(0xef4444, 0.35, 0.25));
      tube.rotation.x = Math.PI * 0.5;
      tube.position.set(0, 0, 0.8);
      weapon.add(tube);

      const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.6, 16), goldMat);
      noseCone.rotation.x = Math.PI * 0.5;
      noseCone.position.set(0, 0, 1.85);
      weapon.add(noseCone);
    } else if (id === 'senya') {
      weapon = new THREE.Group();
      const coinGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 14);
      for (let i = 0; i < 3; i++) {
        const coin = new THREE.Mesh(coinGeo, goldMat);
        coin.position.set((i - 1) * 0.28, 0, 0.8);
        coin.rotation.x = Math.PI * 0.35;
        weapon.add(coin);
      }
    } else if (id === 'vasya') {
      weapon = new THREE.Group();
      const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.7, 16), silverMat);
      kettle.position.set(0, 0, 0.6);
      weapon.add(kettle);

      const spout = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 10), silverMat);
      spout.position.set(0, 0.25, 0.95);
      spout.rotation.x = Math.PI * 0.35;
      weapon.add(spout);

      const coilMat = std(0xf97316, 0.25, 0.6, 0xea580c, 0.6);
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 8, 16), coilMat);
      coil.position.set(0, 0.45, 0.6);
      weapon.add(coil);
    } else if (id === 'zurab') {
      weapon = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.7, 12), silverMat);
      bar.rotation.x = Math.PI * 0.45;
      bar.position.set(0, 0, 0.8);
      weapon.add(bar);

      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.35), silverMat);
      claw.position.set(0, 0.6, 1.5);
      claw.rotation.x = -Math.PI * 0.3;
      weapon.add(claw);
    } else if (id === 'lyuska') {
      weapon = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.8), darkMat);
      handle.position.set(0, 0, 0.5);
      weapon.add(handle);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 1.1), silverMat);
      blade.position.set(0, 0.05, 1.2);
      weapon.add(blade);
    } else if (id === 'fedya') {
      weapon = new THREE.Group();
      const glassMat = applySRGB(new THREE.MeshStandardMaterial({ color: 0x10b981, transparent: true, opacity: 0.85, roughness: 0.18 }));
      glassMat.userData = { baseEmissive: 0x000000, baseEmissiveIntensity: 0, baseOpacity: 0.85, baseTransparent: true };
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.2, 14), glassMat);
      glass.rotation.x = Math.PI * 0.5;
      glass.position.set(0, 0, 0.8);
      weapon.add(glass);

      const plunger = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 10), silverMat);
      plunger.rotation.x = Math.PI * 0.5;
      plunger.position.set(0, 0, 0.1);
      weapon.add(plunger);

      const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 8), silverMat);
      needle.rotation.x = Math.PI * 0.5;
      needle.position.set(0, 0, 1.6);
      weapon.add(needle);
    } else if (id === 'zhora') {
      weapon = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.2, 12, 20), darkMat);
      tire.rotation.y = Math.PI * 0.2;
      tire.position.set(0, 0, 0.7);
      weapon.add(tire);

      const rimAccent = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 14), goldMat);
      rimAccent.rotation.y = Math.PI * 0.2;
      rimAccent.position.set(0, 0, 0.7);
      weapon.add(rimAccent);
    } else if (id === 'arkasha') {
      weapon = new THREE.Group();
      const radio = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.55, 0.25), darkMat);
      radio.position.set(0, 0.1, 0.6);
      weapon.add(radio);

      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8), silverMat);
      antenna.position.set(0.1, 0.85, 0.6);
      weapon.add(antenna);

      const ledMat = applySRGB(new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      ledMat.userData = { baseOpacity: 1, baseTransparent: false };
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), ledMat);
      led.position.set(0.1, 1.5, 0.6);
      weapon.add(led);
    } else {
      weapon = new THREE.Group();
      const gunMat = std(skin.accent || 0x0284c7, 0.3, 0.35);
      const bodyPart = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.5, 0.9), gunMat);
      bodyPart.position.set(0, 0, 0.5);
      weapon.add(bodyPart);

      const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.7, 12), std(0xfacc15, 0.28, 0.45));
      muzzle.rotation.x = Math.PI * 0.5;
      muzzle.position.set(0, 0.08, 1.1);
      weapon.add(muzzle);
    }

    if (weapon) {
      weapon.position.set(0.65, 0.97, 0.6);
      weapon.name = 'weapon';
      handsGroup.add(weapon);
    }

    group.add(handsGroup);

    // 6. Мягкая тень под чувачком
    const shadowGeo = new THREE.CircleGeometry(1.25, 20);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.34, depthWrite: false });
    shadowMat.userData = { baseOpacity: 0.34, baseTransparent: true };
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI * 0.5;
    shadow.position.y = 0.04;
    shadow.name = 'groundShadow';
    group.add(shadow);

    group.userData = {
      body: body,
      footL: footL,
      footR: footR,
      handsGroup: handsGroup,
      weapon: weapon,
      shadow: shadow
    };

    return group;
  }

  // 3D-Подиум для витрины лобби в стиле Brawl Stars (с неоном и голограммой)
  static createPodium(colorHex = 0x38bdf8) {
    const group = new THREE.Group();

    const stepGeo = new THREE.CylinderGeometry(2.65, 2.95, 0.24, 48);
    const stepMat = applySRGB(new THREE.MeshStandardMaterial({
      color: 0x090f1d,
      metalness: 0.82,
      roughness: 0.24
    }));
    const step = new THREE.Mesh(stepGeo, stepMat);
    step.position.y = -0.36;
    step.receiveShadow = true;
    group.add(step);

    const trimGeo = new THREE.CylinderGeometry(2.58, 2.66, 0.06, 48);
    const trimMat = applySRGB(new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.88,
      roughness: 0.18
    }));
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.y = -0.22;
    group.add(trim);

    const baseGeo = new THREE.CylinderGeometry(2.26, 2.52, 0.34, 48);
    const baseMat = applySRGB(new THREE.MeshStandardMaterial({
      color: 0x162033,
      metalness: 0.75,
      roughness: 0.22
    }));
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.14;
    base.receiveShadow = true;
    group.add(base);

    const topDiskGeo = new THREE.CylinderGeometry(2.14, 2.14, 0.02, 48);
    const topDiskMat = applySRGB(new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.5,
      roughness: 0.38
    }));
    const topDisk = new THREE.Mesh(topDiskGeo, topDiskMat);
    topDisk.position.y = 0.025;
    topDisk.receiveShadow = true;
    group.add(topDisk);

    const ringGeo = new THREE.TorusGeometry(2.24, 0.075, 16, 64);
    const ringMat = applySRGB(new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.5,
      roughness: 0.18,
      metalness: 0.45
    }));
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.name = 'podiumRing';
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 0.04;
    group.add(ring);

    const holoGroup = new THREE.Group();
    holoGroup.name = 'podiumHoloRing';
    const segMat = applySRGB(new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide
    }));
    for (let i = 0; i < 6; i++) {
      const segGeo = new THREE.RingGeometry(2.48, 2.58, 12, 1, 0, Math.PI * 0.22);
      const seg = new THREE.Mesh(segGeo, segMat);
      seg.rotation.x = -Math.PI * 0.5;
      seg.rotation.z = (i * Math.PI) / 3;
      holoGroup.add(seg);
    }
    holoGroup.position.y = 0.06;
    group.add(holoGroup);

    const auraGeo = new THREE.CylinderGeometry(2.18, 2.24, 0.72, 48, 1, true);
    const auraMat = applySRGB(new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }));
    const aura = new THREE.Mesh(auraGeo, auraMat);
    aura.name = 'podiumAura';
    aura.position.y = 0.38;
    group.add(aura);

    const innerRingGeo = new THREE.TorusGeometry(1.42, 0.032, 10, 48);
    const innerRingMat = applySRGB(new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.6,
      metalness: 0.88,
      roughness: 0.2
    }));
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = Math.PI * 0.5;
    innerRing.position.y = 0.036;
    group.add(innerRing);

    const starShape = new THREE.Shape();
    const outerR = 0.78;
    const innerR = 0.34;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const angle = (i * Math.PI) / 5 - Math.PI / 2;
      const sx = Math.cos(angle) * r;
      const sy = Math.sin(angle) * r;
      if (i === 0) starShape.moveTo(sx, sy);
      else starShape.lineTo(sx, sy);
    }
    starShape.closePath();

    const starGeo = new THREE.ShapeGeometry(starShape);
    const starMat = applySRGB(new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      metalness: 0.85,
      roughness: 0.22
    }));
    const star = new THREE.Mesh(starGeo, starMat);
    star.rotation.x = -Math.PI * 0.5;
    star.position.y = 0.038;
    group.add(star);

    return group;
  }
}
