# Hood Brawl — Архитектура (Этап 1: TypeScript + Vite + Three.js r187)

## 1. Структура модулей (`src/`)

| Директория | Назначение и ответственность |
| --- | --- |
| `src/core/` | `Engine.ts` (единый `WebGLRenderer`, общий `requestAnimationFrame` loop, переключение сцен `lobby` ↔ `battle`), `QualityManager.ts` (`high`/`medium`/`low` + автоопределение мобилки), `ObjectPool.ts`, `EventBus.ts`, `InputManager.ts` (WASD/мышь + сенсорные стики с quick-tap auto-aim). |
| `src/data/` | Строго типизированные конфигурации: `brawlers.ts` (10 бойцов, пассивки, скины, скейлинг уровней), `arenas.ts` (`ARENA_LAYOUTS` и режимы), `progression.ts` (квесты, Блатной пасс, Путь славы, магазин). |
| `src/rendering/` | Новое графическое ядро в стиле Brawl Stars / Fortnite: `ToonMaterials.ts`, `LightingRig.ts`, `PostFX.ts`, `TextureFactory.ts`, `shaders/*.glsl`. |
| `src/characters/` | Процедурные стилизованные 3D-гуманоиды всех 10 бойцов в 3 скинах (`StylizedMeshUtil.ts` с averaged smooth normals и кешем геометрий, `HumanoidRig.ts`, `BrawlerVisualBuilder.ts`, `brawlerDesigns.ts`, `BrawlerAnimator.ts`) + подиум лобби (`BrawlerModel.ts`). |
| `src/arenas/` | `ArenaBuilder.ts` — 3 яркие 3D-арены (`showdown` Golden Hour, `gemgrab` фиолетово-аметистовые сумерки, `blitz` яркий синий час) из `ARENA_LAYOUTS`, `InstancedMesh` для повторяющихся пропов, покачивающиеся полупрозрачные кусты, GLSL-шейдер ядовитого шторма и пространственные коллизии/рейкаст. |
| `src/combat/` | Полная 3D-боевая система: `CombatWorld.ts`, `Fighter.ts` (11 уровней, пассивки с 7 ур., регенерация 2.6с, кусты, звёзды), `ProjectileSystem.ts` (строго через `ObjectPool`), `ArenaEntities.ts` (ящики, звёзды, кристаллы, трамплины, буст/хил-пады, капканы, зоны Феди), `AimIndicator.ts` (ground-индикаторы прицела и ульты). |
| `src/ai/` | Тактический `BotController.ts` — дистанция по роли, уклонение от ракет/покрышек/капканов, выход из яда, кусты, трамплины, сбор хабара и умное применение ульты. |
| `src/vfx/` | `VfxManager.ts` — полностью пулируемые (`ObjectPool`) мультяшные VFX: вспышки выстрелов, дымовые пуфы, искры, shockwave-кольца, конфетти-взрывы, дуговые молнии Аркадия, сейсмические трещины Зураба, пузырьки зелёнки Феди, декали и вылетающие цифры урона/критов. |
| `src/audio/` | `AudioManager.ts` — процедурный Web Audio API синтезатор (все 10 типов оружия, попадания/криты/киллы/трамплины/ульты, многодорожечный саундтрек с интенсивностью, пауза/мьют для рекламы Я.Игр и сворачивания вкладки). |
| `src/platform/` | `PlatformService.ts` — интерфейс `IPlatformService`, локальный `LocalPlatformService` и адаптер `YandexGamesPlatformService`. |
| `src/ui/` | `PlayerState.ts` (сохранения `brawl_bros_save_v3`), `LobbyScene.ts`, `BattleScene.ts`, `UIManager.ts`. |
| `src/styles/` | `main.css` — оффлайн стили интерфейса с прозрачным окном под единый WebGL canvas. |

---

## 2. Единый WebGL-контекст и цикл сцен (`lobby ↔ battle`)

Вместо двух отдельных `WebGLRenderer` (лобби и бой в старом монолите) `Engine` создаёт **один** `WebGLRenderer` и монтирует один `<canvas class="game-canvas-3d">` внутри `#game-container`:
1. На старте активируется `LobbyScene` (`Engine.switchScene('lobby')`) — 3D-подиум и выбранный боец в реальном времени через прозрачный центр `.lobby-screen`.
2. По нажатию **«В БОЙ!»** `Engine.switchScene('battle', { modeId, brawlerId, skinId, level })` вызывает `onExit()` у лобби, активирует `BattleScene`, переключает `PostFX` на боевую сцену/камеру и включает боевой ввод в `InputManager`.
3. При выходе в лобби `BattleScene.onExit()` очищает временную геометрию, и `Engine` возвращает рендер на `LobbyScene` без пересоздания WebGL-контекста.

---

## 3. Графический пайплайн (Toon + Selective Bloom)

- **Color Management**: `THREE.ColorManagement.enabled = true`, `renderer.outputColorSpace = THREE.SRGBColorSpace`, `renderer.toneMapping = THREE.ACESFilmicToneMapping`, `CanvasTexture.colorSpace = THREE.SRGBColorSpace`. Старые костыли `applySRGB`/`setSRGBHex` удалены.
- **GLSL Toon Material (`toon.vert.glsl` / `toon.frag.glsl`)**:
  - 3-ступенчатая рампа светотени (`uRampLow`, `uRampHigh`, `uRampSoftness`) с интеграцией `directionalShadowMap`.
  - Тёплый закатный ключ (`#FFE6C2`) и прохладная сине-фиолетовая тень (`uShadowTint: #2B3266`).
  - Жёсткий стилизованный specular-блик (`uSpecularPower`, `uSpecularThreshold`).
  - Fresnel Rim Light (`uRimColor`, `uRimPower`, `uRimStrength`).
  - `uHitFlash` (`0..1`) для вспышки урона и HDR emissive (`uEmissiveColor * uEmissiveIntensity`).
- **Inverted-Hull Outline (`outline.vert.glsl` / `outline.frag.glsl`)**:
  - Цвет `#10182B`, рендер `THREE.BackSide`, автоматическая компенсация толщины по расстоянию до камеры (`uDistanceCompensation`) и поддержка усреднённых сглаженных нормалей (`aSmoothNormal` / `USE_SMOOTH_NORMAL`) для бесшовного контура без разрывов на рёбрах.
- **PostFX (`PostFX.ts`)**:
  - Использует компактный `three/examples/jsm/postprocessing/*` (`EffectComposer` с `HalfFloatType` таргетом + `RenderPass` + `UnrealBloomPass` с порогом `>= 1.0` + `OutputPass` + кастомный `gradeVignette` `ShaderPass`).
  - Обычная toon-геометрия ограничена `< 0.96`, поэтому **Selective Bloom** загорается только на HDR-emissive элементах (оружие, кольца подиума, трамплины, частицы `VfxManager`).

---

## 4. Пресеты графики (`QualityManager.ts`)

| Пресет | Дефолт | DPR | ShadowMap | Contact Shadows | PostFX | Outlines |
| --- | --- | --- | --- | --- | --- | --- |
| `high` | Десктоп | до `2.0` | `2048px` (PCFSoft) | выкл | Bloom + Grade + Vignette (MSAA) | вкл |
| `medium` | Мобильные | до `1.5` | `1024px` (PCFSoft) | выкл | Лёгкий Bloom | вкл |
| `low` | Слабые устройства (`<=2` ядер/ГБ) | `1.0` | выкл | Blob shadow под бойцом | Полностью отключён (прямой `renderer.render`) | выкл |

---

## 5. Совместимость с Node-симулятором и оффлайн-сборка

- `brawlers.config.js` остаётся в корне в формате CommonJS для `npm run sim` (`scripts/sim-balance.js`). При изменении баланса значения в `brawlers.config.js` и `src/data/brawlers.ts` должны обновляться синхронно.
- **Zero CDN**: шрифты (`@fontsource/russo-one`, `@fontsource/comfortaa`, `@fontsource/lilita-one`) и `three` бандлятся локально Vite (`base: './'`).
- Сборка под Android (`npm run build:android`) прогоняет `npm run build` и копирует `dist/` в `www/` перед `npx cap sync android`.

---

## 6. План следующих этапов

- **Этап 2 (Боевая логика и снаряды)**: перенести полный `Entity3D`, все 10 типов атак/ульт/пассивок, `Projectile3D`, `LootBox3D`, `PowerStar3D`, `CrystalGem3D`, ядовитый шторм и `FloatingLabel3D` из `legacy/game.js` в `src/combat/`, `src/characters/`, `src/arenas/`.
- **Этап 3 (ИИ ботов, режимы, миникарта, звук)**: реализовать полноценный `BotController`, правила `showdown` / `gemgrab` / `blitz`, радар, килл-фид и многодорожечный саундтрек в `AudioManager`.
- **Этап 4 (Yandex Games & Полировка)**: интеграция `YandexGamesPlatformService` (реклама, облачные сейвы, лидерборд), i18n (`ru`/`en`) и удаление `legacy/`.
