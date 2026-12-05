// Конфигурация и процедурные 3D-модели бойцов (чувачков/братанчиков)
const BRAWLERS = {
  kolyan: {
    id: 'kolyan',
    name: 'Колян Шестёрка',
    title: 'ШЕСТЁРКА НА ПОДХВАТЕ',
    role: 'Стрелок',
    rarity: 'Начальный',
    rarityColor: '#38bdf8',
    avatarEmoji: '🧢',
    desc: 'Дальнобойный задира. Стреляет тяжёлыми стальными шариками из рогатки!',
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
    superDesc: 'Шквальный залп из 8 пробивных шаров вперёд в секторе прицела'
  },

  mishanya: {
    id: 'mishanya',
    name: 'Мишаня Авторитет',
    title: 'РАЙОННЫЙ АВТОРИТЕТ',
    role: 'Тяжеловес',
    rarity: 'Редкий',
    rarityColor: '#22c55e',
    avatarEmoji: '🕶️',
    desc: 'Крепкий боров в спортивках. Лупит картечью из двухстволки в упор!',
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
    attackName: 'Картечь с двухстволки',
    burstCount: 5,
    superName: 'Бычий наезд',
    superDesc: 'Бычий наезд вперед: таран на 24м со сближением (850 урона)'
  },

  senya: {
    id: 'senya',
    name: 'Сеня Форточник',
    title: 'КАРМАННЫЙ ВОРЧУН',
    role: 'Ассасин',
    rarity: 'Эпический',
    rarityColor: '#a855f7',
    avatarEmoji: '🦹',
    desc: 'Хитрый малый в капюшоне. Метает острые звенящие монетки-пятаки.',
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
    superDesc: 'Дымовая завеса: скрытность +35% к скорости бега и засада на 4 сек'
  },

  don: {
    id: 'don',
    name: 'Дон Карапуз',
    title: 'МАФИОЗИ В ПАМПЕРСЕ',
    role: 'Босс',
    rarity: 'Легендарный',
    rarityColor: '#facc15',
    avatarEmoji: '👶',
    desc: 'Главный босс песочницы. Запускает ракеты с взрывным конфетти!',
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
    superDesc: 'Ковёр из 6 взрывных ракет с уроном по области'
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
    superDesc: 'Чайная буря: круговой паровой вихрь из 12 струй + паровая аура ускорения (+40%) на 3.5с'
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
    superDesc: 'Сейсмический раскол: рывок с ударом в землю, трещина на 18м с оглушением на 1.2с (1100 урона)'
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
    superDesc: 'Зеркальный калейдоскоп: веер из 6 сверхрикошетных лезвий с 3 отскоками от стен'
  },

  fedya: {
    id: 'fedya',
    name: 'Федя Доктор',
    title: 'УЛИЧНЫЙ АЙБОЛИТ',
    role: 'Поддержка',
    rarity: 'Мифический',
    rarityColor: '#e11d48',
    avatarEmoji: '💉',
    desc: 'Дворовый лекарь. Лечит своих зелёнкой и травит неприятелей ядрёными каплями!',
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
    damage: 700, // + 3 тика яда по 140 = 1120 урона суммарно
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
    superDesc: 'Районная панацея: колба зелёнки на 5с (лечит союзников на 450 HP/с, замедляет врагов на 30%)'
  },

  zhora: {
    id: 'zhora',
    name: 'Жора Бомбила',
    title: 'КОРОЛЬ ШАШЕЧЕК',
    role: 'Артиллерия',
    rarity: 'Сверхредкий',
    rarityColor: '#84cc16',
    avatarEmoji: '🛞',
    desc: 'Таксист со стажем. Перебрасывает тяжелые колёса через заборы и раскладывает шипы!',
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
    damage: 1200, // Навесной бросок через стены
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
    superDesc: 'Шипованная полоса: 3 ловушки-капкана с уроном 1000 и обездвиживанием на 2.0с'
  },

  arkasha: {
    id: 'arkasha',
    name: 'Аркадий Стукач',
    title: 'ЧАСТОТА В ЭФИРЕ',
    role: 'Контроль',
    rarity: 'Легендарный',
    rarityColor: '#6366f1',
    avatarEmoji: '📻',
    desc: 'Шпион на проводе. Запускает радиоволны, бьющие цепным током, и глушит вражеские рации!',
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
    damage: 1050, // Цепная молния 1050 -> 700 -> 500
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
    superDesc: 'Глушилка частот: ЭМИ-взрыв радиусом 14м (850 урона), глушение атак и ульты на 3.0с'
  }
};

const MAX_BRAWLER_LEVEL = 11;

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
    upgradeCoins: clampedLvl * 150,
    upgradeStars: clampedLvl * 30
  };
}

// Фабрика создания 3D-моделей чувачков
class BrawlerModelBuilder {
  static create(id) {
    const group = new THREE.Group();

    // Общие PBR-материалы (сочные блики и объем)
    const std = (color, roughness = 0.45, metalness = 0.12) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness });

    const skinMat = std(0xffdfba, 0.62, 0.04); // телесный цвет лица
    const eyeWhiteMat = std(0xffffff, 0.18, 0.05);
    const eyePupilMat = std(0x0f172a, 0.12, 0.15);
    const darkMat = std(0x1e293b, 0.42, 0.22);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.22 });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.18 });

    let bodyColor = 0x38bdf8;
    if (id === 'mishanya') bodyColor = 0xf97316;
    if (id === 'senya') bodyColor = 0x9333ea;
    if (id === 'don') bodyColor = 0xfacc15;
    if (id === 'vasya') bodyColor = 0x06b6d4;
    if (id === 'zurab') bodyColor = 0xd97706;
    if (id === 'lyuska') bodyColor = 0xec4899;
    if (id === 'fedya') bodyColor = 0x10b981;
    if (id === 'zhora') bodyColor = 0x84cc16;
    if (id === 'arkasha') bodyColor = 0x6366f1;

    const bodyMat = std(bodyColor, 0.4, 0.14);

    // 1. Тело-колобок (чувачок)
    const bodyGeo = new THREE.SphereGeometry(1.2, 24, 20);
    bodyGeo.scale(1, 0.95, 0.95);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 1.25;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // 2. Лицо (выпуклая телесная зона)
    const faceGeo = new THREE.SphereGeometry(0.75, 16, 14);
    faceGeo.scale(1.1, 0.9, 0.5);
    const face = new THREE.Mesh(faceGeo, skinMat);
    face.position.set(0, 1.25, 0.92);
    group.add(face);

    // 3. Глаза и уникальные элементы лица
    if (id === 'mishanya') {
      // Крутые черные очки в золотой оправе
      const glasses = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.25), darkMat);
      glasses.position.set(0, 1.45, 1.15);
      glasses.castShadow = true;
      group.add(glasses);

      const rim = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.5, 0.1), goldMat);
      rim.position.set(0, 1.45, 1.12);
      group.add(rim);

      // Массивная золотая цепь на шее
      const chainGeo = new THREE.TorusGeometry(0.85, 0.14, 10, 24);
      chainGeo.scale(1, 0.4, 1);
      const chain = new THREE.Mesh(chainGeo, goldMat);
      chain.position.set(0, 0.75, 0.45);
      chain.rotation.x = Math.PI * 0.25;
      group.add(chain);

      // Медальон
      const med = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16), goldMat);
      med.position.set(0, 0.4, 1.1);
      med.rotation.x = Math.PI * 0.5;
      group.add(med);
    } else if (id === 'senya') {
      // Хитрая маска / платочек на нижней половине лица
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.35), darkMat);
      mask.position.set(0, 1.05, 1.1);
      group.add(mask);

      // Прищуренные хитрые глазки
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.1), eyePupilMat);
        eye.position.set(side * 0.32, 1.45, 1.18);
        eye.rotation.z = side * 0.18;
        group.add(eye);
      }
    } else if (id === 'don') {
      // Глаза босса
      for (const side of [-1, 1]) {
        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), eyeWhiteMat);
        eyeW.position.set(side * 0.32, 1.42, 1.18);
        group.add(eyeW);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), eyePupilMat);
        pupil.position.set(side * 0.32, 1.42, 1.34);
        group.add(pupil);
      }

      // Золотой монокль на правом глазу
      const monocleRim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 16), goldMat);
      monocleRim.position.set(0.32, 1.42, 1.28);
      group.add(monocleRim);

      // Галстук-бабочка
      const bowGeo = new THREE.ConeGeometry(0.28, 0.35, 4);
      const bowMat = std(0xef4444, 0.38, 0.1);
      const bowL = new THREE.Mesh(bowGeo, bowMat);
      bowL.rotation.z = Math.PI * 0.5;
      bowL.position.set(-0.2, 0.6, 1.1);
      group.add(bowL);

      const bowR = new THREE.Mesh(bowGeo, bowMat);
      bowR.rotation.z = -Math.PI * 0.5;
      bowR.position.set(0.2, 0.6, 1.1);
      group.add(bowR);
    } else if (id === 'zurab') {
      // Глаза и густые черные усы Зураба
      for (const side of [-1, 1]) {
        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), eyeWhiteMat);
        eyeW.position.set(side * 0.32, 1.45, 1.18);
        group.add(eyeW);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), eyePupilMat);
        pupil.position.set(side * 0.32, 1.45, 1.34);
        group.add(pupil);
      }

      // Густые пышные усы
      const mustacheGeo = new THREE.TorusGeometry(0.35, 0.12, 8, 16, Math.PI * 0.85);
      const mustache = new THREE.Mesh(mustacheGeo, darkMat);
      mustache.position.set(0, 1.15, 1.25);
      mustache.rotation.z = Math.PI;
      group.add(mustache);

      // Тельняшка: 3 контрастные сине-белые полоски вокруг тела
      const stripeMat = std(0xffffff, 0.5, 0.05);
      for (let s = 0; s < 3; s++) {
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(1.21, 0.08, 8, 24), stripeMat);
        stripe.position.set(0, 0.7 + s * 0.32, 0);
        stripe.rotation.x = Math.PI * 0.5;
        group.add(stripe);
      }
    } else if (id === 'fedya') {
      // Докторские круглые очки
      for (const side of [-1, 1]) {
        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), eyeWhiteMat);
        eyeW.position.set(side * 0.32, 1.42, 1.18);
        group.add(eyeW);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), std(0x047857, 0.15, 0.15));
        pupil.position.set(side * 0.32, 1.42, 1.34);
        group.add(pupil);

        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 16), silverMat);
        rim.position.set(side * 0.32, 1.42, 1.28);
        group.add(rim);
      }

      // Налобный рефлектор (зеркальце доктора)
      const mirrorMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.95, roughness: 0.1 });
      const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 16), mirrorMat);
      mirror.position.set(0, 2.05, 1.18);
      mirror.rotation.x = Math.PI * 0.45;
      group.add(mirror);

      // Повязка зеркала вокруг головы
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.06, 8, 24), darkMat);
      band.position.set(0, 2.0, 0);
      band.rotation.x = Math.PI * 0.5;
      group.add(band);
    } else if (id === 'lyuska') {
      // Кокетливые глаза с подводкой и подмигиванием
      const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 14), eyeWhiteMat);
      eyeW.position.set(-0.32, 1.44, 1.18);
      group.add(eyeW);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), std(0xdb2777, 0.15, 0.15));
      pupil.position.set(-0.32, 1.44, 1.36);
      group.add(pupil);

      // Подмигивающий правый глаз (дуга)
      const wink = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 12, Math.PI), darkMat);
      wink.position.set(0.32, 1.42, 1.24);
      wink.rotation.x = Math.PI * 0.8;
      group.add(wink);

      // Красные губки бантиком
      const lips = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), std(0xef4444, 0.25, 0.08));
      lips.scale.set(1.5, 0.8, 0.6);
      lips.position.set(0, 1.12, 1.26);
      group.add(lips);
    } else if (id === 'zhora') {
      // Глаза таксиста и знаменитые усы щёткой
      for (const side of [-1, 1]) {
        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), eyeWhiteMat);
        eyeW.position.set(side * 0.32, 1.42, 1.18);
        group.add(eyeW);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), eyePupilMat);
        pupil.position.set(side * 0.32, 1.42, 1.34);
        group.add(pupil);
      }

      // Пышные усы щеткой
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.18), darkMat);
      stache.position.set(0, 1.16, 1.26);
      group.add(stache);
    } else if (id === 'arkasha') {
      // Шпионские солнцезащитные очки
      const spyGlasses = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 0.2), darkMat);
      spyGlasses.position.set(0, 1.46, 1.2);
      group.add(spyGlasses);

      // Высокий воротник шпионского плаща
      const collarMat = std(0x312e81, 0.48, 0.12);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.2, 0.6, 18, 1, true, Math.PI * 0.3, Math.PI * 1.4), collarMat);
      collar.position.set(0, 1.1, 0);
      group.add(collar);
    } else if (id === 'vasya') {
      // Слесарные круглые защитные очки на лбу
      for (const side of [-1, 1]) {
        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), eyeWhiteMat);
        eyeW.position.set(side * 0.32, 1.42, 1.18);
        group.add(eyeW);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), eyePupilMat);
        pupil.position.set(side * 0.32, 1.42, 1.34);
        group.add(pupil);
      }

      // Озорной чубчик
      const hair = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.4, 6), std(0xb45309, 0.6, 0.05));
      hair.position.set(0, 2.1, 1.05);
      hair.rotation.x = Math.PI * 0.35;
      group.add(hair);
    } else {
      // Большие детские глаза Коляна
      for (const side of [-1, 1]) {
        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 14), eyeWhiteMat);
        eyeW.position.set(side * 0.34, 1.42, 1.16);
        group.add(eyeW);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), std(0x0284c7, 0.15, 0.15));
        pupil.position.set(side * 0.34, 1.42, 1.35);
        group.add(pupil);

        const glint = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeWhiteMat);
        glint.position.set(side * 0.34 + 0.04, 1.46, 1.43);
        group.add(glint);
      }

      const smile = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 12, Math.PI), darkMat);
      smile.position.set(0, 1.12, 1.25);
      smile.rotation.x = Math.PI * 0.9;
      group.add(smile);
    }

    // 4. Головные уборы
    if (id === 'kolyan') {
      // Красная бейсболка козырьком назад
      const capMat = std(0xef4444, 0.42, 0.1);
      const capTop = new THREE.Mesh(new THREE.SphereGeometry(1.22, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.42), capMat);
      capTop.position.set(0, 1.35, 0);
      group.add(capTop);

      const visor = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.08, 16, 1, false, Math.PI * 0.7, Math.PI * 0.6), std(0xb91c1c, 0.45, 0.12));
      visor.position.set(0, 2.05, 0.15);
      visor.rotation.x = -Math.PI * 0.18;
      group.add(visor);
    } else if (id === 'don') {
      // Черная гангстерская шляпа-федора
      const hatMat = std(0x0f172a, 0.5, 0.15);
      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.08, 24), hatMat);
      hatBrim.position.set(0, 2.15, 0);
      hatBrim.rotation.x = -0.08;
      group.add(hatBrim);

      const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.85, 20), hatMat);
      hatCrown.position.set(0, 2.58, 0);
      hatCrown.rotation.x = -0.08;
      group.add(hatCrown);

      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.22, 0.18, 20), std(0xef4444, 0.35, 0.15));
      ribbon.position.set(0, 2.3, 0);
      ribbon.rotation.x = -0.08;
      group.add(ribbon);
    } else if (id === 'senya') {
      // Шапочка-носок бини
      const beanie = new THREE.Mesh(new THREE.SphereGeometry(1.24, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), darkMat);
      beanie.position.set(0, 1.32, 0);
      group.add(beanie);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.15, 10, 24), std(0x334155, 0.55, 0.1));
      rim.position.set(0, 1.82, 0);
      rim.rotation.x = Math.PI * 0.5;
      group.add(rim);
    } else if (id === 'vasya') {
      // Рабочая кепка слесаря
      const workCapMat = std(0x0e7490, 0.45, 0.12);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.25, 0.5, 18), workCapMat);
      cap.position.set(0, 2.1, 0);
      group.add(cap);

      const capVisor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 0.65), std(0x155e75, 0.45, 0.15));
      capVisor.position.set(0, 2.05, 1.15);
      capVisor.rotation.x = 0.12;
      group.add(capVisor);
    } else if (id === 'fedya') {
      // Белая докторская шапочка с красным крестом
      const medMat = std(0xffffff, 0.35, 0.05);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.18, 0.75, 18), medMat);
      cap.position.set(0, 2.3, 0);
      group.add(cap);

      // Красный крест
      const crossMat = std(0xef4444, 0.3, 0.1);
      const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.08), crossMat);
      crossH.position.set(0, 2.3, 1.14);
      group.add(crossH);

      const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.08), crossMat);
      crossV.position.set(0, 2.3, 1.14);
      group.add(crossV);
    } else if (id === 'zhora') {
      // Знаменитая кепка-аэродром
      const capAeroMat = std(0x1e293b, 0.45, 0.18);
      const aeroBrim = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.0, 0.14, 24), capAeroMat);
      aeroBrim.position.set(0, 2.18, 0);
      aeroBrim.rotation.x = 0.08;
      group.add(aeroBrim);

      const aeroTop = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.25, 0.45, 18), capAeroMat);
      aeroTop.position.set(0, 2.42, 0);
      group.add(aeroTop);

      const visor = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.7), std(0x0f172a, 0.35, 0.2));
      visor.position.set(0, 2.1, 1.25);
      visor.rotation.x = 0.15;
      group.add(visor);
    } else if (id === 'lyuska') {
      // Панк-ирокез / стильная чёлка
      const mohawkMat = std(0xa855f7, 0.32, 0.18);
      for (let m = 0; m < 5; m++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.75 - m * 0.08, 8), mohawkMat);
        spike.position.set(0, 2.1 + (4 - m) * 0.08, 0.8 - m * 0.4);
        spike.rotation.x = -0.15 + m * 0.1;
        group.add(spike);
      }
    } else if (id === 'arkasha') {
      // Шпионская темная шляпа
      const spyHatMat = std(0x1e1b4b, 0.42, 0.2);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.08, 20), spyHatMat);
      brim.position.set(0, 2.1, 0);
      brim.rotation.x = 0.1;
      group.add(brim);

      const crown = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.15, 0.7, 18), spyHatMat);
      crown.position.set(0, 2.45, 0);
      crown.rotation.x = 0.1;
      group.add(crown);
    }

    // 5. Руки и Оружие
    const handsGroup = new THREE.Group();
    handsGroup.name = 'hands';

    for (const side of [-1, 1]) {
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), skinMat);
      hand.position.set(side * 1.3, 0.9, 0.5);
      hand.castShadow = true;
      handsGroup.add(hand);
    }

    // Модель пушки
    let weapon = null;
    if (id === 'mishanya') {
      // Двуствольный дробовик
      weapon = new THREE.Group();
      const barrelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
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
      // Мультяшная ракетница с хлопушкой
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
      // Мешочек с золотыми монетками
      weapon = new THREE.Group();
      const coinGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 14);
      for (let i = 0; i < 3; i++) {
        const coin = new THREE.Mesh(coinGeo, goldMat);
        coin.position.set((i - 1) * 0.28, 0, 0.8);
        coin.rotation.x = Math.PI * 0.35;
        weapon.add(coin);
      }
    } else if (id === 'vasya') {
      // Чайник с кипятильником
      weapon = new THREE.Group();
      const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.7, 16), silverMat);
      kettle.position.set(0, 0, 0.6);
      weapon.add(kettle);

      const spout = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 10), silverMat);
      spout.position.set(0, 0.25, 0.95);
      spout.rotation.x = Math.PI * 0.35;
      weapon.add(spout);

      // Спираль кипятильника
      const coil = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.04, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.6, roughness: 0.25, metalness: 0.6 })
      );
      coil.position.set(0, 0.45, 0.6);
      weapon.add(coil);
    } else if (id === 'zurab') {
      // Стальной изогнутый ломик-монтировка
      weapon = new THREE.Group();
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.7, 12), silverMat);
      bar.rotation.x = Math.PI * 0.45;
      bar.position.set(0, 0, 0.8);
      weapon.add(bar);

      // Загнутый наконечник-гвоздодер
      const claw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.35), silverMat);
      claw.position.set(0, 0.6, 1.5);
      claw.rotation.x = -Math.PI * 0.3;
      weapon.add(claw);
    } else if (id === 'lyuska') {
      // Складное зеркальное лезвие-бритва
      weapon = new THREE.Group();
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.8), darkMat);
      handle.position.set(0, 0, 0.5);
      weapon.add(handle);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 1.1), silverMat);
      blade.position.set(0, 0.05, 1.2);
      weapon.add(blade);
    } else if (id === 'fedya') {
      // Огромный медицинский шприц с зелёнкой
      weapon = new THREE.Group();
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.2, 14), new THREE.MeshStandardMaterial({ color: 0x10b981, transparent: true, opacity: 0.85, roughness: 0.2 }));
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
      // Автомобильная покрышка с шашечками такси
      weapon = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.2, 12, 20), darkMat);
      tire.rotation.y = Math.PI * 0.2;
      tire.position.set(0, 0, 0.7);
      weapon.add(tire);

      // Шашечный акцент на ободе
      const rimAccent = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 14), goldMat);
      rimAccent.rotation.y = Math.PI * 0.2;
      rimAccent.position.set(0, 0, 0.7);
      weapon.add(rimAccent);
    } else if (id === 'arkasha') {
      // Рация с длинной антенной
      weapon = new THREE.Group();
      const radio = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.55, 0.25), darkMat);
      radio.position.set(0, 0.1, 0.6);
      weapon.add(radio);

      const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 8), silverMat);
      antenna.position.set(0.1, 0.85, 0.6);
      weapon.add(antenna);

      // Красный светодиод на кончике антенны
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      led.position.set(0.1, 1.5, 0.6);
      weapon.add(led);
    } else {
      // Игрушечный бластер Коляна
      weapon = new THREE.Group();
      const gunMat = std(0x0284c7, 0.3, 0.35);
      const bodyPart = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.5, 0.9), gunMat);
      bodyPart.position.set(0, 0, 0.5);
      weapon.add(bodyPart);

      const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.7, 12), std(0xfacc15, 0.28, 0.45));
      muzzle.rotation.x = Math.PI * 0.5;
      muzzle.position.set(0, 0.08, 1.1);
      weapon.add(muzzle);
    }

    if (weapon) {
      weapon.position.set(0.65, 0.9, 0.6);
      weapon.name = 'weapon';
      handsGroup.add(weapon);
    }

    group.add(handsGroup);

    // 6. Мягкая тень под чувачком
    const shadowGeo = new THREE.CircleGeometry(1.2, 20);
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32 });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI * 0.5;
    shadow.position.y = 0.04;
    group.add(shadow);

    group.userData = {
      body: body,
      handsGroup: handsGroup,
      weapon: weapon
    };

    return group;
  }

  // 3D-Подиум для витрины лобби в стиле Brawl Stars (с неоном и голограммой)
  static createPodium(colorHex = 0x38bdf8) {
    const group = new THREE.Group();

    // Нижняя широкая ступень подиума
    const stepGeo = new THREE.CylinderGeometry(2.65, 2.95, 0.24, 48);
    const stepMat = new THREE.MeshStandardMaterial({
      color: 0x090f1d,
      metalness: 0.78,
      roughness: 0.28
    });
    const step = new THREE.Mesh(stepGeo, stepMat);
    step.position.y = -0.36;
    step.receiveShadow = true;
    group.add(step);

    // Декоративная металлическая окантовка между ступенями
    const trimGeo = new THREE.CylinderGeometry(2.58, 2.66, 0.06, 48);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.85,
      roughness: 0.2
    });
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.y = -0.22;
    group.add(trim);

    // Основная платформа подиума
    const baseGeo = new THREE.CylinderGeometry(2.26, 2.52, 0.34, 48);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x162033,
      metalness: 0.7,
      roughness: 0.26
    });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.y = -0.14;
    base.receiveShadow = true;
    group.add(base);

    // Верхняя матовая вставка подиума
    const topDiskGeo = new THREE.CylinderGeometry(2.14, 2.14, 0.02, 48);
    const topDiskMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.45,
      roughness: 0.45
    });
    const topDisk = new THREE.Mesh(topDiskGeo, topDiskMat);
    topDisk.position.y = 0.025;
    topDisk.receiveShadow = true;
    group.add(topDisk);

    // Неоновое светящееся кольцо (цвет бойца)
    const ringGeo = new THREE.TorusGeometry(2.24, 0.075, 16, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 1.45,
      roughness: 0.2,
      metalness: 0.4
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.name = 'podiumRing';
    ring.rotation.x = Math.PI * 0.5;
    ring.position.y = 0.04;
    group.add(ring);

    // Вращающееся внешнее голографическое кольцо (сегменты)
    const holoGroup = new THREE.Group();
    holoGroup.name = 'podiumHoloRing';
    const segMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide
    });
    for (let i = 0; i < 6; i++) {
      const segGeo = new THREE.RingGeometry(2.48, 2.58, 12, 1, 0, Math.PI * 0.22);
      const seg = new THREE.Mesh(segGeo, segMat);
      seg.rotation.x = -Math.PI * 0.5;
      seg.rotation.z = (i * Math.PI) / 3;
      holoGroup.add(seg);
    }
    holoGroup.position.y = 0.06;
    group.add(holoGroup);

    // Полупрозрачная световая аура подиума
    const auraGeo = new THREE.CylinderGeometry(2.18, 2.24, 0.72, 48, 1, true);
    const auraMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const aura = new THREE.Mesh(auraGeo, auraMat);
    aura.name = 'podiumAura';
    aura.position.y = 0.38;
    group.add(aura);

    // Внутренний золотой ободок
    const innerRingGeo = new THREE.TorusGeometry(1.42, 0.032, 10, 48);
    const innerRingMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.5,
      metalness: 0.85,
      roughness: 0.22
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = Math.PI * 0.5;
    innerRing.position.y = 0.036;
    group.add(innerRing);

    // Настоящая 5-конечная звезда в центре подиума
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
    const starMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      metalness: 0.8,
      roughness: 0.24
    });
    const star = new THREE.Mesh(starGeo, starMat);
    star.rotation.x = -Math.PI * 0.5;
    star.position.y = 0.038;
    group.add(star);

    return group;
  }
}
