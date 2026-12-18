# Hood Brawl — Архитектура (Этап 1: TypeScript + Vite + Three.js r187)

## 1. Структура модулей (`src/`)

| Директория | Назначение и ответственность |
| --- | --- |
| `src/core/` | `Engine.ts` (единый `WebGLRenderer`, общий `requestAnimationFrame` loop, переключение сцен `lobby` ↔ `battle`), `QualityManager.ts` (`high`/`medium`/`low` + автоопределение мобилки), `ObjectPool.ts`, `EventBus.ts`, `InputManager.ts` (WASD/мышь + сенсорные стики с quick-tap auto-aim). |
| `src/data/` | Строго типизированные конфигурации: `brawlers.ts` (10 бойцов, пассивки, скины, скейлинг уровней), `arenas.ts` (`ARENA_LAYOUTS` и режимы), `progression.ts` (квесты, Блатной пасс, Путь славы, магазин). |
| `src/rendering/` | Новое графическое ядро в стиле Brawl Stars / Fortnite: `ToonMaterials.ts`, `LightingRig.ts`, `PostFX.ts`, `TextureFactory.ts`, `shaders/*.glsl`. |
| `src/characters/` | Процедурные стилизованные 3D-гуманоиды всех 10 бойцов в 3 скинах (`StylizedMeshUtil.ts` с averaged smooth normals и кешем геометрий, `HumanoidRig.ts`, `BrawlerVisualBuilder.ts`, `brawlerDesigns.ts`, `BrawlerAnimator.ts`) + подиум лобби (`BrawlerModel.ts`). |
| `src/arenas/` | `ArenaBuilder.ts` — сборка 3D-арен (`showdown`, `gemgrab`, `blitz`) из `ARENA_LAYOUTS` и разрешение коллизий круг-стена. |
| `src/combat/` | Типы и интерфейсы боевой системы (`CombatTypes.ts`) под перенос снарядов, ульт, пассивок и статус-эффектов на Этапе 2. |
| `src/ai/` | Интерфейсы и каркас ИИ ботов (`BotController.ts`) под перенос тактического поведения на Этапе 2/3. |
| `src/vfx/` | `VfxManager.ts` — пул HDR-emissive частиц и ударных волн на `ObjectPool`, автоматически подсвечиваемых Selective Bloom. |
| `src/audio/` | `AudioManager.ts` — Web Audio API синтезатор с отдельными шинами SFX/Music и компрессором. |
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
