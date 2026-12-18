/**
 * Unified Brawl Stars / Fortnite style SVG Icon Kit for Hood Brawl.
 * Every icon uses thick dark outlines (#0B1224), juicy vibrant fills, and crisp specular highlights.
 * Zero system emojis anywhere in the UI.
 */

export type IconName =
  | 'coin'
  | 'gem'
  | 'star'
  | 'trophy'
  | 'chest'
  | 'chestBig'
  | 'chestMega'
  | 'shield'
  | 'skull'
  | 'heart'
  | 'bolt'
  | 'ammo'
  | 'lock'
  | 'check'
  | 'shop'
  | 'brawlers'
  | 'lobby'
  | 'rewards'
  | 'crown'
  | 'settings'
  | 'soundOn'
  | 'soundOff'
  | 'musicOn'
  | 'musicOff'
  | 'pause'
  | 'play'
  | 'close'
  | 'book'
  | 'ticket'
  | 'scroll'
  | 'timer'
  | 'sword'
  | 'target'
  | 'boot'
  | 'flame'
  | 'skin'
  | 'modeShowdown'
  | 'modeGemgrab'
  | 'modeBlitz'
  | 'arrowLeft'
  | 'arrowRight'
  | 'chevronDown'
  | 'exit'
  | 'reset'
  | 'sparkle'
  | 'battery'
  | 'vibrate'
  | 'chart'
  | 'gamepad'
  | 'globe'
  | 'edit'
  | 'warn'
  | 'info'
  | 'refresh'
  | 'bush'
  | 'medalGold'
  | 'medalSilver'
  | 'medalBronze'
  | 'gift'
  | 'crosshair'
  | 'users'
  | 'road'
  | 'muscle'
  | 'heal'
  | 'poison'
  | 'wind'
  | 'bomb'
  | 'fist';

const STROKE = '#0B1224';

const ICON_BODIES: Record<IconName, string> = {
  coin: `
    <circle cx="16" cy="16" r="12.5" fill="#FF9F1C" stroke="${STROKE}" stroke-width="2.6"/>
    <circle cx="16" cy="16" r="9.3" fill="#FFC933" stroke="#C97A00" stroke-width="1.5"/>
    <path d="M16 9.5L17.9 13.6L22.3 14.1L19 17.1L19.9 21.5L16 19.3L12.1 21.5L13 17.1L9.7 14.1L14.1 13.6Z" fill="#FFF3B0" stroke="#B46900" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M9.2 10.5C11.2 8 14.5 6.9 18 7.5" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.75"/>
  `,

  gem: `
    <polygon points="16,3 27,12 22,28 10,28 5,12" fill="#2CE67A" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
    <polygon points="16,3 27,12 16,15 5,12" fill="#6BFFAC"/>
    <polygon points="16,15 27,12 22,28" fill="#15B85A"/>
    <polygon points="16,15 5,12 10,28" fill="#1FD16B"/>
    <polygon points="16,15 22,28 10,28" fill="#0F994A"/>
    <path d="M10.5 10.2L15.2 6.5" stroke="#FFFFFF" stroke-width="2.1" stroke-linecap="round" opacity="0.9"/>
  `,

  star: `
    <path d="M16 3.2L19.8 11.1L28.5 12.2L22.1 18.2L23.8 26.8L16 22.6L8.2 26.8L9.9 18.2L3.5 12.2L12.2 11.1Z" fill="#A66BFF" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M16 6.8L18.4 12L24 12.8L19.8 16.5L16 14.2Z" fill="#DEC4FF" opacity="0.85"/>
    <circle cx="13" cy="12" r="1.5" fill="#FFFFFF" opacity="0.9"/>
  `,

  trophy: `
    <path d="M8 7H4.5C4.5 12.5 6.8 15.5 10.2 15.8M24 7H27.5C27.5 12.5 25.2 15.5 21.8 15.8" fill="none" stroke="#FFAA00" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M8 7H4.5C4.5 12.5 6.8 15.5 10.2 15.8M24 7H27.5C27.5 12.5 25.2 15.5 21.8 15.8" fill="none" stroke="${STROKE}" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M8.5 5H23.5V13.5C23.5 17.8 20.2 21 16 21C11.8 21 8.5 17.8 8.5 13.5Z" fill="#FFC933" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="13.5" y="20.5" width="5" height="4.5" fill="#E69500" stroke="${STROKE}" stroke-width="2.2"/>
    <rect x="9.5" y="24.5" width="13" height="4" rx="1.6" fill="#FF9F1C" stroke="${STROKE}" stroke-width="2.4"/>
    <path d="M11.8 8V13.5" stroke="#FFF7C2" stroke-width="2.2" stroke-linecap="round"/>
  `,

  chest: `
    <rect x="4" y="10" width="24" height="17" rx="3" fill="#B46224" stroke="${STROKE}" stroke-width="2.6"/>
    <path d="M4 13C4 9.5 7 7 16 7C25 7 28 9.5 28 13V15.5H4Z" fill="#E08733" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
    <rect x="4" y="14" width="24" height="3.2" fill="#FFC933" stroke="${STROKE}" stroke-width="1.8"/>
    <rect x="13" y="13" width="6" height="6.5" rx="1.5" fill="#FFE066" stroke="${STROKE}" stroke-width="2.2"/>
    <circle cx="16" cy="16.2" r="1.2" fill="${STROKE}"/>
    <path d="M8 10.2H14" stroke="#FFF3C4" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>
  `,

  chestBig: `
    <rect x="3.5" y="10" width="25" height="17.5" rx="3.2" fill="#6D3BFF" stroke="${STROKE}" stroke-width="2.6"/>
    <path d="M3.5 13C3.5 8.8 7 6.5 16 6.5C25 6.5 28.5 8.8 28.5 13V15.5H3.5Z" fill="#A66BFF" stroke="${STROKE}" stroke-width="2.6"/>
    <rect x="3.5" y="14" width="25" height="3.4" fill="#FFC933" stroke="${STROKE}" stroke-width="1.8"/>
    <rect x="12.5" y="12.2" width="7" height="7.5" rx="1.8" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.2"/>
    <path d="M16 14L17.4 16L16 18L14.6 16Z" fill="#FFFFFF"/>
    <path d="M7.5 9.8H14" stroke="#F0E4FF" stroke-width="2" stroke-linecap="round" opacity="0.85"/>
  `,

  chestMega: `
    <rect x="3" y="10" width="26" height="18" rx="3.4" fill="#FF9F1C" stroke="${STROKE}" stroke-width="2.6"/>
    <path d="M3 13C3 8.2 7 5.5 16 5.5C25 5.5 29 8.2 29 13V15.8H3Z" fill="#FFC933" stroke="${STROKE}" stroke-width="2.6"/>
    <rect x="3" y="14.2" width="26" height="3.4" fill="#FF4D6D" stroke="${STROKE}" stroke-width="1.8"/>
    <polygon points="16,10.5 20.2,16 16,21.5 11.8,16" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="16" cy="15.5" r="1.5" fill="#FFFFFF"/>
    <path d="M7.5 9.2H13.5" stroke="#FFF9D6" stroke-width="2.1" stroke-linecap="round"/>
  `,

  shield: `
    <path d="M16 3.5L26.5 7.5V15.5C26.5 22 22 26.8 16 29C10 26.8 5.5 22 5.5 15.5V7.5Z" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M16 6.2V26.2C11.4 24.4 8.2 20.6 8.2 15.4V9.3Z" fill="#7CE7FF" opacity="0.65"/>
    <path d="M16 10.5L17.6 13.8L21.2 14.3L18.6 16.8L19.2 20.4L16 18.7L12.8 20.4L13.4 16.8L10.8 14.3L14.4 13.8Z" fill="#FFC933" stroke="${STROKE}" stroke-width="1.6" stroke-linejoin="round"/>
  `,

  skull: `
    <path d="M6.5 15.5C6.5 9.4 10.8 5 16 5C21.2 5 25.5 9.4 25.5 15.5C25.5 19.2 23.6 22 21.5 23.2V26.8H10.5V23.2C8.4 22 6.5 19.2 6.5 15.5Z" fill="#F1F5FF" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="12" cy="15.5" r="2.7" fill="${STROKE}"/>
    <circle cx="20" cy="15.5" r="2.7" fill="${STROKE}"/>
    <polygon points="16,18.2 17.8,21.2 14.2,21.2" fill="${STROKE}"/>
    <path d="M13.5 23.8V26.6M16 23.8V26.6M18.5 23.8V26.6" stroke="${STROKE}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M10.5 9C12.3 7.5 15 7 17.5 7.5" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
  `,

  heart: `
    <path d="M16 27.5C16 27.5 5 20.5 5 12.2C5 8.2 8 5.5 11.4 5.5C13.6 5.5 15.2 6.8 16 8.3C16.8 6.8 18.4 5.5 20.6 5.5C24 5.5 27 8.2 27 12.2C27 20.5 16 27.5 16 27.5Z" fill="#FF4D6D" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M9.5 10.5C9.5 9 10.8 8 12.2 8" fill="none" stroke="#FFD0D9" stroke-width="2.2" stroke-linecap="round"/>
  `,

  bolt: `
    <polygon points="18.5,3 7.5,17.5 15,17.5 13,29 24.5,14 17,14" fill="#FFC933" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
    <polygon points="17.5,6.5 11,15.5 15.5,15.5" fill="#FFF7C2" opacity="0.85"/>
  `,

  ammo: `
    <path d="M12 10C12 6 14 4 16 4C18 4 20 6 20 10V14H12Z" fill="#FFC933" stroke="${STROKE}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="11.2" y="13.5" width="9.6" height="12" rx="1.4" fill="#FF8C24" stroke="${STROKE}" stroke-width="2.4"/>
    <rect x="10.2" y="24.5" width="11.6" height="3.5" rx="1.2" fill="#D96B11" stroke="${STROKE}" stroke-width="2.2"/>
    <path d="M14.2 15.5V22.5" stroke="#FFE8A3" stroke-width="1.8" stroke-linecap="round"/>
  `,

  lock: `
    <path d="M10.5 14V10.5C10.5 7.4 13 5 16 5C19 5 21.5 7.4 21.5 10.5V14" fill="none" stroke="#94A9D6" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M10.5 14V10.5C10.5 7.4 13 5 16 5C19 5 21.5 7.4 21.5 10.5V14" fill="none" stroke="${STROKE}" stroke-width="1.2" stroke-linecap="round"/>
    <rect x="7" y="13.5" width="18" height="14" rx="3.2" fill="#FFC933" stroke="${STROKE}" stroke-width="2.6"/>
    <circle cx="16" cy="19.5" r="2.2" fill="${STROKE}"/>
    <rect x="14.9" y="20.5" width="2.2" height="3.5" rx="0.8" fill="${STROKE}"/>
  `,

  check: `
    <circle cx="16" cy="16" r="12.5" fill="#2CE67A" stroke="${STROKE}" stroke-width="2.6"/>
    <path d="M10 16.5L14.2 20.8L22.5 11.5" fill="none" stroke="${STROKE}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M10 16.5L14.2 20.8L22.5 11.5" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  `,

  shop: `
    <path d="M4.5 11.5L7 5.5H25L27.5 11.5Z" fill="#FF4D6D" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="6" y="11.5" width="20" height="15" rx="2.2" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.5"/>
    <rect x="11.5" y="16" width="9" height="10.5" rx="1.4" fill="#FFC933" stroke="${STROKE}" stroke-width="2.2"/>
    <path d="M9.5 11.5C9.5 13.8 11.2 14.5 12.8 14.5C14.4 14.5 16 13.5 16 11.5C16 13.5 17.6 14.5 19.2 14.5C20.8 14.5 22.5 13.8 22.5 11.5" fill="none" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/>
  `,

  brawlers: `
    <circle cx="16" cy="11.5" r="5.5" fill="#FFC933" stroke="${STROKE}" stroke-width="2.5"/>
    <path d="M6.5 26.5C6.5 21 10.6 18 16 18C21.4 18 25.5 21 25.5 26.5Z" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M10.5 10.5C10.5 7 13 5 16 5C19 5 21.5 7 21.5 10.5Z" fill="#FF4D6D" stroke="${STROKE}" stroke-width="2.2"/>
    <path d="M21 9.5H26" stroke="#FF4D6D" stroke-width="2.6" stroke-linecap="round"/>
  `,

  lobby: `
    <path d="M4 15.5L16 5L28 15.5H24.5V27H7.5V15.5Z" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M4 15.5L16 5L28 15.5Z" fill="#FFC933" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="12.5" y="18" width="7" height="9" rx="1.5" fill="#1D2F5E" stroke="${STROKE}" stroke-width="2.2"/>
  `,

  rewards: `
    <rect x="5" y="12.5" width="22" height="14.5" rx="2.5" fill="#FF4D6D" stroke="${STROKE}" stroke-width="2.6"/>
    <rect x="4" y="9.5" width="24" height="5" rx="1.8" fill="#FF6E88" stroke="${STROKE}" stroke-width="2.5"/>
    <rect x="13.8" y="9.5" width="4.4" height="17.5" fill="#FFC933" stroke="${STROKE}" stroke-width="2"/>
    <path d="M16 9.5C13 5.5 9 5.5 9.5 8.5C9.8 10 13 10 16 9.5ZM16 9.5C19 5.5 23 5.5 22.5 8.5C22.2 10 19 10 16 9.5Z" fill="#FFC933" stroke="${STROKE}" stroke-width="2.2" stroke-linejoin="round"/>
  `,

  crown: `
    <path d="M4.5 23.5L6.5 10L12.5 15.5L16 7L19.5 15.5L25.5 10L27.5 23.5Z" fill="#FFC933" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
    <rect x="5.5" y="23" width="21" height="4" rx="1.6" fill="#FF9F1C" stroke="${STROKE}" stroke-width="2.4"/>
    <circle cx="16" cy="18.2" r="2" fill="#FF4D6D" stroke="${STROKE}" stroke-width="1.4"/>
    <circle cx="10.2" cy="19" r="1.4" fill="#2BD2FF"/>
    <circle cx="21.8" cy="19" r="1.4" fill="#2BD2FF"/>
  `,

  settings: `
    <path d="M13.6 4.2H18.4L19.4 7.6C20.3 8 21.1 8.5 21.8 9.1L25.2 8.2L27.6 12.4L25.1 14.8C25.2 15.6 25.2 16.4 25.1 17.2L27.6 19.6L25.2 23.8L21.8 22.9C21.1 23.5 20.3 24 19.4 24.4L18.4 27.8H13.6L12.6 24.4C11.7 24 10.9 23.5 10.2 22.9L6.8 23.8L4.4 19.6L6.9 17.2C6.8 16.4 6.8 15.6 6.9 14.8L4.4 12.4L6.8 8.2L10.2 9.1C10.9 8.5 11.7 8 12.6 7.6Z" fill="#90B4F8" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="16" cy="16" r="4.8" fill="#1D2F5E" stroke="${STROKE}" stroke-width="2.5"/>
    <circle cx="16" cy="16" r="2" fill="#2BD2FF"/>
  `,

  soundOn: `
    <path d="M5.5 12.5H10.5L17.5 6.8V25.2L10.5 19.5H5.5Z" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M21 11.5C22.8 13.5 22.8 18.5 21 20.5" fill="none" stroke="#2CE67A" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M24.2 8.5C27.2 12 27.2 20 24.2 23.5" fill="none" stroke="#FFC933" stroke-width="2.6" stroke-linecap="round"/>
  `,

  soundOff: `
    <path d="M5.5 12.5H10.5L17.5 6.8V25.2L10.5 19.5H5.5Z" fill="#647AA6" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M21 12L27.5 18.5M27.5 12L21 18.5" stroke="#FF4D6D" stroke-width="3" stroke-linecap="round"/>
  `,

  musicOn: `
    <path d="M12.5 23V9L25 6V20" fill="none" stroke="${STROKE}" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M12.5 23V9L25 6V20" fill="none" stroke="#A66BFF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="9.8" cy="23.2" rx="4.2" ry="3.2" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.4"/>
    <ellipse cx="22.3" cy="20.4" rx="4.2" ry="3.2" fill="#2CE67A" stroke="${STROKE}" stroke-width="2.4"/>
  `,

  musicOff: `
    <path d="M12.5 23V9L25 6V20" fill="none" stroke="#647AA6" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="9.8" cy="23.2" rx="4" ry="3" fill="#647AA6" stroke="${STROKE}" stroke-width="2.3"/>
    <ellipse cx="22.3" cy="20.4" rx="4" ry="3" fill="#647AA6" stroke="${STROKE}" stroke-width="2.3"/>
    <path d="M5.5 6.5L26.5 25.5" stroke="#FF4D6D" stroke-width="3" stroke-linecap="round"/>
  `,

  pause: `
    <rect x="7.5" y="6" width="6.5" height="20" rx="2.4" fill="#FFFFFF" stroke="${STROKE}" stroke-width="2.6"/>
    <rect x="18" y="6" width="6.5" height="20" rx="2.4" fill="#FFFFFF" stroke="${STROKE}" stroke-width="2.6"/>
  `,

  play: `
    <polygon points="9,6 26.5,16 9,26" fill="#2CE67A" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
    <polygon points="11.5,9.5 21.5,16 11.5,16" fill="#A6FFD0" opacity="0.65"/>
  `,

  close: `
    <path d="M8.5 8.5L23.5 23.5M23.5 8.5L8.5 23.5" stroke="${STROKE}" stroke-width="6.4" stroke-linecap="round"/>
    <path d="M8.5 8.5L23.5 23.5M23.5 8.5L8.5 23.5" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>
  `,

  book: `
    <path d="M5 7.5C5 6.2 6.2 5.5 8 5.5H15.5V25.5H8C6.2 25.5 5 24.5 5 23.2Z" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M27 7.5C27 6.2 25.8 5.5 24 5.5H16.5V25.5H24C25.8 25.5 27 24.5 27 23.2Z" fill="#7CE7FF" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M8.5 10.5H13M8.5 14.5H13M19 10.5H23.5M19 14.5H23.5" stroke="${STROKE}" stroke-width="2" stroke-linecap="round"/>
  `,

  ticket: `
    <path d="M4 10C4 8.5 5.2 7.5 6.8 7.5H25.2C26.8 7.5 28 8.5 28 10V13.2C26.2 13.4 25 14.6 25 16C25 17.4 26.2 18.6 28 18.8V22C28 23.5 26.8 24.5 25.2 24.5H6.8C5.2 24.5 4 23.5 4 22V18.8C5.8 18.6 7 17.4 7 16C7 14.6 5.8 13.4 4 13.2Z" fill="#FFC933" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M16 11L17.6 14.2L21 14.7L18.5 17L19.1 20.5L16 18.9L12.9 20.5L13.5 17L11 14.7L14.4 14.2Z" fill="#FF4D6D" stroke="${STROKE}" stroke-width="1.5" stroke-linejoin="round"/>
  `,

  scroll: `
    <rect x="7" y="5.5" width="18" height="21" rx="3" fill="#FFE7A8" stroke="${STROKE}" stroke-width="2.6"/>
    <rect x="5" y="4.5" width="22" height="4.4" rx="2" fill="#FFC933" stroke="${STROKE}" stroke-width="2.2"/>
    <rect x="5" y="23" width="22" height="4.4" rx="2" fill="#FF9F1C" stroke="${STROKE}" stroke-width="2.2"/>
    <path d="M11 13H21M11 17H21M11 20.5H17" stroke="#5B3B16" stroke-width="2.2" stroke-linecap="round"/>
  `,

  timer: `
    <circle cx="16" cy="17.5" r="10.5" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.6"/>
    <circle cx="16" cy="17.5" r="7.5" fill="#E8F8FF"/>
    <rect x="13" y="3.5" width="6" height="3.2" rx="1.4" fill="#FFC933" stroke="${STROKE}" stroke-width="2"/>
    <path d="M16 17.5V12.5M16 17.5L20 19.5" stroke="${STROKE}" stroke-width="2.4" stroke-linecap="round"/>
  `,

  sword: `
    <path d="M25.5 4.5L27.5 6.5L15 19L13 17Z" fill="#DCEBFF" stroke="${STROKE}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M10 14L18 22" stroke="#FFC933" stroke-width="4" stroke-linecap="round"/>
    <path d="M10 14L18 22" stroke="${STROKE}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M12.5 19.5L7 25" stroke="#FF4D6D" stroke-width="4.2" stroke-linecap="round"/>
    <circle cx="6.5" cy="25.5" r="2.2" fill="#FFC933" stroke="${STROKE}" stroke-width="1.8"/>
  `,

  target: `
    <circle cx="16" cy="16" r="11.5" fill="#FF4D6D" stroke="${STROKE}" stroke-width="2.6"/>
    <circle cx="16" cy="16" r="7.5" fill="#FFFFFF" stroke="${STROKE}" stroke-width="2"/>
    <circle cx="16" cy="16" r="3.6" fill="#FF4D6D" stroke="${STROKE}" stroke-width="1.8"/>
  `,

  boot: `
    <path d="M9 7H17.5V17.5L25 20C26.8 20.6 27.5 22 27.5 24.5H6.5V20L9 17.5Z" fill="#2CE67A" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
    <rect x="6.5" y="23.5" width="21" height="3.5" rx="1.2" fill="#FFFFFF" stroke="${STROKE}" stroke-width="2.2"/>
    <path d="M17.5 11H21.5M17.5 14.5H20.5" stroke="#FFC933" stroke-width="2.2" stroke-linecap="round"/>
  `,

  flame: `
    <path d="M16.5 4C21.5 9 25 13 25 18.5C25 23.8 21 27.8 16 27.8C11 27.8 7 23.8 7 18.5C7 14.5 9.5 11.5 12 9.5C11.5 12.2 12.6 13.5 14 14C13.5 10.5 14.8 6.8 16.5 4Z" fill="#FF6B2B" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M16 14.5C18.5 17 20 19 20 21.5C20 24 18.2 25.6 16 25.6C13.8 25.6 12 24 12 21.5C12 19.2 13.5 17 16 14.5Z" fill="#FFC933"/>
  `,

  skin: `
    <path d="M16 4.5C9.5 4.5 4.5 9.4 4.5 15.8C4.5 22 9.2 26.8 15.4 26.8C18.2 26.8 19.6 25.2 19.6 23.4C19.6 22.1 18.7 21.2 19.5 20.2C20.2 19.3 21.8 19.6 23.2 19.6C25.8 19.6 27.5 17.8 27.5 14.8C27.5 8.9 22.4 4.5 16 4.5Z" fill="#A66BFF" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="11" cy="12" r="2.2" fill="#FF4D6D" stroke="${STROKE}" stroke-width="1.3"/>
    <circle cx="16.5" cy="9.5" r="2.2" fill="#FFC933" stroke="${STROKE}" stroke-width="1.3"/>
    <circle cx="22" cy="12.5" r="2.2" fill="#2CE67A" stroke="${STROKE}" stroke-width="1.3"/>
    <circle cx="10.5" cy="18.2" r="2.2" fill="#2BD2FF" stroke="${STROKE}" stroke-width="1.3"/>
  `,

  modeShowdown: `
    <circle cx="16" cy="16" r="13" fill="#2CE67A" stroke="${STROKE}" stroke-width="2.6"/>
    <path d="M9.5 15.5C9.5 11.2 12.4 8.2 16 8.2C19.6 8.2 22.5 11.2 22.5 15.5C22.5 18 21.2 20 19.8 20.8V23.4H12.2V20.8C10.8 20 9.5 18 9.5 15.5Z" fill="#FFFFFF" stroke="${STROKE}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="13.4" cy="15.2" r="1.9" fill="${STROKE}"/>
    <circle cx="18.6" cy="15.2" r="1.9" fill="${STROKE}"/>
    <path d="M14.5 20.8V23.2M17.5 20.8V23.2" stroke="${STROKE}" stroke-width="1.5"/>
  `,

  modeGemgrab: `
    <circle cx="16" cy="16" r="13" fill="#A66BFF" stroke="${STROKE}" stroke-width="2.6"/>
    <polygon points="16,6.5 24,13.5 20.5,24.5 11.5,24.5 8,13.5" fill="#FF5CF4" stroke="${STROKE}" stroke-width="2.2" stroke-linejoin="round"/>
    <polygon points="16,6.5 24,13.5 16,15.5 8,13.5" fill="#FFB8FA"/>
  `,

  modeBlitz: `
    <circle cx="16" cy="16" r="13" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.6"/>
    <polygon points="18,6 9.5,17 15.5,17 13.8,26 22.8,14.5 16.8,14.5" fill="#FFC933" stroke="${STROKE}" stroke-width="2.2" stroke-linejoin="round"/>
  `,

  arrowLeft: `
    <path d="M21 6.5L10.5 16L21 25.5" fill="none" stroke="${STROKE}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M21 6.5L10.5 16L21 25.5" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  `,

  arrowRight: `
    <path d="M11 6.5L21.5 16L11 25.5" fill="none" stroke="${STROKE}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M11 6.5L21.5 16L11 25.5" fill="none" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
  `,

  chevronDown: `
    <path d="M8 12L16 20.5L24 12" fill="none" stroke="${STROKE}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M8 12L16 20.5L24 12" fill="none" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
  `,

  exit: `
    <path d="M6 6H17V10H10V22H17V26H6Z" fill="#90B4F8" stroke="${STROKE}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M14 16H26M21.5 11.5L26.5 16L21.5 20.5" fill="none" stroke="${STROKE}" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14 16H26M21.5 11.5L26.5 16L21.5 20.5" fill="none" stroke="#FF4D6D" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  `,

  reset: `
    <path d="M7.5 11H24.5L23 26.5H9Z" fill="#FF4D6D" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="6" y="7.5" width="20" height="3.8" rx="1.6" fill="#FF8DA1" stroke="${STROKE}" stroke-width="2.2"/>
    <rect x="12" y="4.2" width="8" height="3.4" rx="1.4" fill="#FFC933" stroke="${STROKE}" stroke-width="2"/>
    <path d="M13 15V22.5M19 15V22.5" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/>
  `,

  sparkle: `
    <path d="M16 3.5L18.8 13.2L28.5 16L18.8 18.8L16 28.5L13.2 18.8L3.5 16L13.2 13.2Z" fill="#FFC933" stroke="${STROKE}" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="16" cy="16" r="2.6" fill="#FFFFFF"/>
  `,

  battery: `
    <rect x="4" y="9" width="21" height="14" rx="2.8" fill="#2CE67A" stroke="${STROKE}" stroke-width="2.5"/>
    <rect x="25" y="13" width="3.5" height="6" rx="1.2" fill="#90B4F8" stroke="${STROKE}" stroke-width="2"/>
    <rect x="7.5" y="12.2" width="6.5" height="7.6" rx="1.2" fill="#FFF7C2"/>
  `,

  vibrate: `
    <rect x="10" y="5" width="12" height="22" rx="2.6" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.5"/>
    <rect x="12.5" y="8.5" width="7" height="13" rx="1" fill="#131E3A"/>
    <path d="M6.5 10L4.5 13L6.5 16L4.5 19L6.5 22M25.5 10L27.5 13L25.5 16L27.5 19L25.5 22" fill="none" stroke="#FFC933" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  `,

  chart: `
    <rect x="5" y="17" width="5.5" height="10" rx="1.4" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.2"/>
    <rect x="13.2" y="11" width="5.5" height="16" rx="1.4" fill="#FFC933" stroke="${STROKE}" stroke-width="2.2"/>
    <rect x="21.5" y="5.5" width="5.5" height="21.5" rx="1.4" fill="#2CE67A" stroke="${STROKE}" stroke-width="2.2"/>
  `,

  gamepad: `
    <path d="M7.5 10.5H24.5C27.2 10.5 28.8 13.5 28 18.2L27 23.2C26.5 25.2 24.2 26 22.5 24.5L19.5 21.5H12.5L9.5 24.5C7.8 26 5.5 25.2 5 23.2L4 18.2C3.2 13.5 4.8 10.5 7.5 10.5Z" fill="#A66BFF" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M10.5 13.5V18.5M8 16H13" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="21.5" cy="14.5" r="1.6" fill="#FFC933"/>
    <circle cx="24" cy="17.2" r="1.6" fill="#2CE67A"/>
  `,

  globe: `
    <circle cx="16" cy="16" r="11.5" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.6"/>
    <ellipse cx="16" cy="16" rx="5.5" ry="11.2" fill="none" stroke="#131E3A" stroke-width="2"/>
    <path d="M5.2 12.5H26.8M5.2 19.5H26.8" stroke="#131E3A" stroke-width="2"/>
  `,

  edit: `
    <path d="M21 5.5L26.5 11L12.5 25L6 26L7 19.5Z" fill="#FFC933" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M18.5 8L24 13.5" stroke="${STROKE}" stroke-width="2.2"/>
  `,

  warn: `
    <path d="M16 4.5L28 26H4Z" fill="#FFC933" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M16 12V18.5" stroke="${STROKE}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="16" cy="22.4" r="1.7" fill="${STROKE}"/>
  `,

  info: `
    <circle cx="16" cy="16" r="12" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.6"/>
    <circle cx="16" cy="10.5" r="1.8" fill="#FFFFFF"/>
    <path d="M16 15V22.5" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>
  `,

  refresh: `
    <path d="M24.5 13A9 9 0 1 0 23.2 21.5" fill="none" stroke="#2BD2FF" stroke-width="3.4" stroke-linecap="round"/>
    <polygon points="26,6.5 26.5,14.5 19,12.5" fill="#2BD2FF" stroke="${STROKE}" stroke-width="1.8" stroke-linejoin="round"/>
  `,

  bush: `
    <path d="M6.5 24.5C4.5 24.5 3.5 22.8 3.5 20.8C3.5 18.6 5 17 7 16.8C7.4 13 10.6 10 14.6 10C15.8 10 16.8 10.3 17.8 10.8C19 9.5 20.6 8.8 22.4 8.8C25.8 8.8 28.5 11.5 28.5 15C28.5 15.8 28.3 16.5 28 17.2C29 18 29.5 19.3 29.5 20.8C29.5 23 28 24.5 25.8 24.5Z" fill="#2CE67A" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M11 15.5C12.2 13.5 14.5 12.6 16.5 13.2" fill="none" stroke="#B7FFD4" stroke-width="2.2" stroke-linecap="round"/>
  `,

  medalGold: `
    <path d="M11 4L16 12L21 4H11Z" fill="#FF4D6D" stroke="${STROKE}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="16" cy="19.5" r="8.5" fill="#FFC933" stroke="${STROKE}" stroke-width="2.5"/>
    <circle cx="16" cy="19.5" r="5.5" fill="#FFE680"/>
  `,

  medalSilver: `
    <path d="M11 4L16 12L21 4H11Z" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="16" cy="19.5" r="8.5" fill="#CBD8F0" stroke="${STROKE}" stroke-width="2.5"/>
    <circle cx="16" cy="19.5" r="5.5" fill="#F0F5FF"/>
  `,

  medalBronze: `
    <path d="M11 4L16 12L21 4H11Z" fill="#A66BFF" stroke="${STROKE}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="16" cy="19.5" r="8.5" fill="#E58B4B" stroke="${STROKE}" stroke-width="2.5"/>
    <circle cx="16" cy="19.5" r="5.5" fill="#FFB985"/>
  `,

  gift: `
    <rect x="5" y="12.5" width="22" height="14.5" rx="2.5" fill="#2CE67A" stroke="${STROKE}" stroke-width="2.6"/>
    <rect x="4" y="9.5" width="24" height="5" rx="1.8" fill="#6BFFAC" stroke="${STROKE}" stroke-width="2.5"/>
    <rect x="13.8" y="9.5" width="4.4" height="17.5" fill="#FFC933" stroke="${STROKE}" stroke-width="2"/>
    <path d="M16 9.5C13 5.5 9 5.5 9.5 8.5C9.8 10 13 10 16 9.5ZM16 9.5C19 5.5 23 5.5 22.5 8.5C22.2 10 19 10 16 9.5Z" fill="#FFC933" stroke="${STROKE}" stroke-width="2.2" stroke-linejoin="round"/>
  `,

  crosshair: `
    <circle cx="16" cy="16" r="9.5" fill="none" stroke="${STROKE}" stroke-width="5.2"/>
    <circle cx="16" cy="16" r="9.5" fill="none" stroke="#FFFFFF" stroke-width="2.6"/>
    <path d="M16 3.5V9M16 23V28.5M3.5 16H9M23 16H28.5" stroke="${STROKE}" stroke-width="5" stroke-linecap="round"/>
    <path d="M16 3.5V9M16 23V28.5M3.5 16H9M23 16H28.5" stroke="#FFC933" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="16" cy="16" r="2.6" fill="#FF4D6D" stroke="${STROKE}" stroke-width="1.6"/>
  `,

  users: `
    <circle cx="12" cy="11.5" r="4.5" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.3"/>
    <circle cx="21.5" cy="12.5" r="3.6" fill="#FFC933" stroke="${STROKE}" stroke-width="2.2"/>
    <path d="M4.5 25.5C4.5 20.5 7.8 18 12 18C16.2 18 19.5 20.5 19.5 25.5Z" fill="#2BD2FF" stroke="${STROKE}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M18 25.5C18.2 21.5 20.4 19 23.2 19C25.8 19 27.8 21.2 28 25.5Z" fill="#FFC933" stroke="${STROKE}" stroke-width="2.3" stroke-linejoin="round"/>
  `,

  road: `
    <path d="M10.5 5H21.5L27 27H5Z" fill="#3B4D7A" stroke="${STROKE}" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M16 8V12M16 15.5V19.5M16 22.8V25.2" stroke="#FFC933" stroke-width="2.8" stroke-linecap="round"/>
  `,

  muscle: `
    <path d="M9 24.5H20.5C24.5 24.5 27 21.5 27 17.8C27 14.2 24.4 12 21.2 12C19.5 12 18 12.8 17.2 14L15 8.5C14.2 6.8 12 6.2 10.5 7.4L7.5 10C6 11.4 5.5 13.5 6 16L7.5 22.5C7.8 23.7 8.4 24.5 9 24.5Z" fill="#FFC933" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M12.5 17.5C14.2 16.2 16.8 16.2 18.5 17.5" fill="none" stroke="${STROKE}" stroke-width="2.2" stroke-linecap="round"/>
  `,

  heal: `
    <rect x="5" y="5" width="22" height="22" rx="5.5" fill="#2CE67A" stroke="${STROKE}" stroke-width="2.6"/>
    <path d="M16 10V22M10 16H22" stroke="#FFFFFF" stroke-width="4.4" stroke-linecap="round"/>
  `,

  poison: `
    <path d="M13 5H19V11L25.5 22.5C26.5 24.4 25.2 26.8 23 26.8H9C6.8 26.8 5.5 24.4 6.5 22.5L13 11Z" fill="#2CE67A" stroke="${STROKE}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M11 5H21" stroke="${STROKE}" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="14.5" cy="20" r="1.8" fill="#D4FFE6"/>
    <circle cx="19" cy="22.5" r="1.3" fill="#D4FFE6"/>
  `,

  wind: `
    <path d="M5 12H20.5C23 12 24.5 10.5 24.5 8.8C24.5 7 23 5.8 21.2 5.8C19.6 5.8 18.5 6.8 18.5 8" fill="none" stroke="#2BD2FF" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M5 17.5H24.5C26.5 17.5 27.8 19 27.8 20.8C27.8 22.6 26.5 24 24.6 24C23 24 22 23 22 21.8" fill="none" stroke="#A66BFF" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M5 23H15.5" fill="none" stroke="#7CE7FF" stroke-width="3" stroke-linecap="round"/>
  `,

  bomb: `
    <circle cx="14.5" cy="18.5" r="9.2" fill="#273659" stroke="${STROKE}" stroke-width="2.6"/>
    <path d="M19 10.5L22.5 7.5" stroke="#FFC933" stroke-width="3" stroke-linecap="round"/>
    <circle cx="25" cy="6" r="2.8" fill="#FF4D6D" stroke="${STROKE}" stroke-width="1.6"/>
    <path d="M10.2 15.2C11.2 13.4 13.2 12.6 15 12.8" fill="none" stroke="#90B4F8" stroke-width="2.2" stroke-linecap="round"/>
  `,

  fist: `
    <rect x="6" y="10" width="20" height="16" rx="5" fill="#FF9F1C" stroke="${STROKE}" stroke-width="2.6"/>
    <path d="M11 10V17M16 10V17M21 10V17" stroke="${STROKE}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M10 18.5H21.5" stroke="#FFF3C4" stroke-width="2.2" stroke-linecap="round"/>
  `
};

export function renderIcon(name: IconName, className = ''): string {
  const cls = className ? `hb-icon ${className}` : 'hb-icon';
  const body = ICON_BODIES[name] ?? ICON_BODIES.star;
  return `<svg class="${cls}" viewBox="0 0 32 32" width="24" height="24" aria-hidden="true" focusable="false">${body}</svg>`;
}

export function setIconEl(el: HTMLElement | null, name: IconName, className = ''): void {
  if (!el) return;
  el.innerHTML = renderIcon(name, className);
}

export function hydrateIcons(root: ParentNode = document): void {
  const nodes = root.querySelectorAll<HTMLElement>('[data-icon]');
  nodes.forEach((node) => {
    const iconName = node.dataset.icon as IconName | undefined;
    if (!iconName || !(iconName in ICON_BODIES)) return;
    const extraClass = node.dataset.iconClass ?? '';
    node.innerHTML = renderIcon(iconName, extraClass);
  });
}
