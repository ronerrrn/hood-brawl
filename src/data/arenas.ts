export type GameModeId = 'showdown' | 'gemgrab' | 'blitz';
export type ArenaTheme = 'courtyard' | 'mine' | 'auto';
export type WallVariant = 'red' | 'teal' | 'slate' | 'violet';
export type BoostPadKind = 'heal' | 'speed';

export interface ArenaWallDef {
  readonly x: number;
  readonly z: number;
  readonly w: number;
  readonly d: number;
  readonly h: number;
  readonly variant: WallVariant;
  readonly isGarage: boolean;
}

export interface ArenaBushDef {
  readonly x: number;
  readonly z: number;
  readonly r: number;
}

export interface ArenaBoxDef {
  readonly x: number;
  readonly z: number;
}

export interface ArenaJumpPadDef {
  readonly x: number;
  readonly z: number;
  readonly tx: number;
  readonly tz: number;
}

export interface ArenaBoostPadDef {
  readonly x: number;
  readonly z: number;
  readonly kind: BoostPadKind;
}

export interface ArenaLayout {
  readonly theme: ArenaTheme;
  readonly bgColor: number;
  readonly wallVariant: WallVariant;
  readonly garageVariant: WallVariant;
  readonly walls: readonly ArenaWallDef[];
  readonly bushes: readonly ArenaBushDef[];
  readonly boxes: readonly ArenaBoxDef[];
  readonly jumpPads: readonly ArenaJumpPadDef[];
  readonly boostPads: readonly ArenaBoostPadDef[];
}

export interface GameModeConfig {
  readonly id: GameModeId;
  readonly icon: string;
  readonly badge: string;
  readonly title: string;
  readonly map: string;
  readonly sub: string;
}

export const ARENA_HALF_SIZE = 92;

export const BOT_NAMES: readonly string[] = [
  'Лёха Кастет',
  'Гриша Шнырь',
  'Димон Бритый',
  'Вася Мутный',
  'Серый Утюг',
  'Толик Бугор',
  'Паша Блатной',
  'Юра Перо',
  'Славик Чёткий'
];

export const GAME_MODES: Record<GameModeId, GameModeConfig> = {
  showdown: {
    id: 'showdown',
    icon: 'modeShowdown',
    badge: 'КОРОЛЕВСКАЯ БИТВА',
    title: 'РАЗБОРКА НА РАЙОНЕ',
    map: 'Карта: Дворовый Тупик',
    sub: '10 ИГРОКОВ'
  },
  gemgrab: {
    id: 'gemgrab',
    icon: 'modeGemgrab',
    badge: '3 НА 3 • БИТВА БАНД',
    title: 'ЗАХВАТ МАЛИНЫ',
    map: 'Карта: Шахта во Дворе',
    sub: '3 НА 3 • КРИСТАЛЛЫ'
  },
  blitz: {
    id: 'blitz',
    icon: 'modeBlitz',
    badge: 'ДИНАМИЧНЫЙ ЗАМЕС',
    title: 'УЛИЧНЫЙ БЛИЦ',
    map: 'Карта: Ночной Автосервис',
    sub: '6 БОЙЦОВ • 90 СЕК'
  }
};

export const ARENA_LAYOUTS: Record<GameModeId, ArenaLayout> = {
  showdown: {
    theme: 'courtyard',
    bgColor: 0x2a1f3d,
    wallVariant: 'red',
    garageVariant: 'teal',
    walls: [
      { x: -14, z: -14, w: 7, d: 7, h: 4.5, variant: 'red', isGarage: false },
      { x: 14, z: -14, w: 7, d: 7, h: 4.5, variant: 'red', isGarage: false },
      { x: -14, z: 14, w: 7, d: 7, h: 4.5, variant: 'red', isGarage: false },
      { x: 14, z: 14, w: 7, d: 7, h: 4.5, variant: 'red', isGarage: false },
      { x: 0, z: -28, w: 18, d: 3.2, h: 3.8, variant: 'red', isGarage: false },
      { x: 0, z: 28, w: 18, d: 3.2, h: 3.8, variant: 'red', isGarage: false },
      { x: -28, z: 0, w: 3.2, d: 18, h: 3.8, variant: 'red', isGarage: false },
      { x: 28, z: 0, w: 3.2, d: 18, h: 3.8, variant: 'red', isGarage: false },
      { x: -38, z: -38, w: 11, d: 11, h: 5.2, variant: 'teal', isGarage: true },
      { x: 38, z: -38, w: 11, d: 11, h: 5.2, variant: 'teal', isGarage: true },
      { x: -38, z: 38, w: 11, d: 11, h: 5.2, variant: 'teal', isGarage: true },
      { x: 38, z: 38, w: 11, d: 11, h: 5.2, variant: 'teal', isGarage: true }
    ],
    bushes: [
      { x: -8, z: -6, r: 3.4 }, { x: 8, z: 6, r: 3.4 },
      { x: -18, z: 12, r: 3.5 }, { x: 18, z: -12, r: 3.5 },
      { x: -26, z: -18, r: 3.6 }, { x: 26, z: 18, r: 3.6 },
      { x: -36, z: 18, r: 3.5 }, { x: 36, z: -18, r: 3.5 },
      { x: 0, z: -34, r: 3.4 }, { x: 0, z: 34, r: 3.4 },
      { x: -46, z: -24, r: 3.5 }, { x: 46, z: 24, r: 3.5 }
    ],
    boxes: [
      { x: -4.5, z: -4.5 }, { x: 4.5, z: -4.5 },
      { x: -4.5, z: 4.5 }, { x: 4.5, z: 4.5 },
      { x: -20, z: -20 }, { x: 20, z: -20 },
      { x: -20, z: 20 }, { x: 20, z: 20 },
      { x: 0, z: -42 }, { x: 0, z: 42 },
      { x: -40, z: 0 }, { x: 40, z: 0 },
      { x: -52, z: -14 }, { x: 52, z: 14 }
    ],
    jumpPads: [
      { x: -56, z: -56, tx: -22, tz: -22 },
      { x: 56, z: -56, tx: 22, tz: -22 },
      { x: -56, z: 56, tx: -22, tz: 22 },
      { x: 56, z: 56, tx: 22, tz: 22 }
    ],
    boostPads: []
  },

  gemgrab: {
    theme: 'mine',
    bgColor: 0x1b123a,
    wallVariant: 'violet',
    garageVariant: 'slate',
    walls: [
      { x: -12, z: -9, w: 6.5, d: 3.4, h: 4.2, variant: 'violet', isGarage: false },
      { x: 12, z: 9, w: 6.5, d: 3.4, h: 4.2, variant: 'violet', isGarage: false },
      { x: 12, z: -9, w: 6.5, d: 3.4, h: 4.2, variant: 'violet', isGarage: false },
      { x: -12, z: 9, w: 6.5, d: 3.4, h: 4.2, variant: 'violet', isGarage: false },
      { x: -28, z: 0, w: 3.4, d: 14, h: 4.2, variant: 'slate', isGarage: false },
      { x: 28, z: 0, w: 3.4, d: 14, h: 4.2, variant: 'slate', isGarage: false },
      { x: 0, z: 32, w: 14, d: 3.4, h: 4.0, variant: 'violet', isGarage: false },
      { x: 0, z: -32, w: 14, d: 3.4, h: 4.0, variant: 'violet', isGarage: false },
      { x: -24, z: 38, w: 9, d: 7, h: 4.8, variant: 'teal', isGarage: true },
      { x: 24, z: -38, w: 9, d: 7, h: 4.8, variant: 'teal', isGarage: true }
    ],
    bushes: [
      { x: -20, z: 0, r: 3.8 }, { x: 20, z: 0, r: 3.8 },
      { x: -36, z: 14, r: 3.8 }, { x: 36, z: -14, r: 3.8 },
      { x: -36, z: -14, r: 3.8 }, { x: 36, z: 14, r: 3.8 },
      { x: -11, z: 22, r: 3.5 }, { x: 11, z: -22, r: 3.5 },
      { x: 11, z: 22, r: 3.5 }, { x: -11, z: -22, r: 3.5 }
    ],
    boxes: [
      { x: -22, z: -22 }, { x: 22, z: -22 },
      { x: -22, z: 22 }, { x: 22, z: 22 },
      { x: -42, z: 0 }, { x: 42, z: 0 }
    ],
    jumpPads: [
      { x: -38, z: 42, tx: -34, tz: 8 },
      { x: 38, z: -42, tx: 34, tz: -8 }
    ],
    boostPads: [
      { x: 0, z: 42, kind: 'heal' },
      { x: 0, z: -42, kind: 'heal' }
    ]
  },

  blitz: {
    theme: 'auto',
    bgColor: 0x162a52,
    wallVariant: 'slate',
    garageVariant: 'teal',
    walls: [
      { x: -13, z: -13, w: 6, d: 6, h: 4.5, variant: 'teal', isGarage: true },
      { x: 13, z: -13, w: 6, d: 6, h: 4.5, variant: 'teal', isGarage: true },
      { x: -13, z: 13, w: 6, d: 6, h: 4.5, variant: 'teal', isGarage: true },
      { x: 13, z: 13, w: 6, d: 6, h: 4.5, variant: 'teal', isGarage: true },
      { x: 0, z: -26, w: 14, d: 3.0, h: 3.6, variant: 'slate', isGarage: false },
      { x: 0, z: 26, w: 14, d: 3.0, h: 3.6, variant: 'slate', isGarage: false },
      { x: -26, z: 0, w: 3.0, d: 14, h: 3.6, variant: 'slate', isGarage: false },
      { x: 26, z: 0, w: 3.0, d: 14, h: 3.6, variant: 'slate', isGarage: false }
    ],
    bushes: [
      { x: -7, z: 0, r: 3.2 }, { x: 7, z: 0, r: 3.2 },
      { x: 0, z: -7, r: 3.2 }, { x: 0, z: 7, r: 3.2 },
      { x: -24, z: -24, r: 3.5 }, { x: 24, z: -24, r: 3.5 },
      { x: -24, z: 24, r: 3.5 }, { x: 24, z: 24, r: 3.5 }
    ],
    boxes: [
      { x: -4.5, z: -4.5 }, { x: 4.5, z: -4.5 },
      { x: -4.5, z: 4.5 }, { x: 4.5, z: 4.5 },
      { x: -19, z: 0 }, { x: 19, z: 0 },
      { x: 0, z: -19 }, { x: 0, z: 19 },
      { x: -34, z: -18 }, { x: 34, z: 18 }
    ],
    jumpPads: [
      { x: -36, z: 0, tx: -10, tz: 0 },
      { x: 36, z: 0, tx: 10, tz: 0 }
    ],
    boostPads: [
      { x: 0, z: -36, kind: 'speed' },
      { x: 0, z: 36, kind: 'speed' }
    ]
  }
};

export function isGameModeId(value: string): value is GameModeId {
  return value in GAME_MODES;
}
