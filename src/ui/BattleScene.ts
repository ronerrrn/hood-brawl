import * as THREE from 'three';
import type { Engine, ISceneController, SceneEnterPayload } from '../core/Engine';
import type { QualityProfile } from '../core/QualityManager';
import type { BrawlerId, GameModeId } from '../data';
import { buildArena, type BuiltArena } from '../arenas/ArenaBuilder';
import { AimIndicator, CombatWorld } from '../combat';
import { LightingRig } from '../rendering/LightingRig';
import {
  disposeObject3D,
  setObjectContactShadowsVisible,
  setObjectOutlinesVisible,
  syncObjectToonLighting
} from '../rendering/ToonMaterials';
import { VfxManager } from '../vfx/VfxManager';
import type { AudioManager } from '../audio/AudioManager';
import { setIconEl } from './icons';
import { t } from './i18n';

export interface BattleSceneDeps {
  engine: Engine;
  audio: AudioManager;
}

/**
 * Complete Stage 3 3D Battle Scene running inside the shared Engine WebGLRenderer.
 * Orchestrates stylized arenas, full 10-brawler combat, smart bot AI, ground aim indicators,
 * pooled cartoon VFX, micro hit-stop, camera look-ahead & shake, minimap, and live HUD.
 */
export class BattleScene implements ISceneController {
  readonly mode = 'battle' as const;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;

  private readonly engine: Engine;
  private readonly audio: AudioManager;
  private readonly lightingRig: LightingRig;
  private readonly vfx: VfxManager;
  private readonly cameraOffset = new THREE.Vector3(0, 32, 21);
  private readonly baseCamPos = new THREE.Vector3();
  private readonly desiredCamPos = new THREE.Vector3();

  private arena: BuiltArena | null = null;
  private combat: CombatWorld | null = null;
  private aimIndicator: AimIndicator | null = null;

  private shakeIntensity = 0;
  private hitStopTimer = 0;
  private minimapTimer = 0;
  private lastAimAngle = 0;
  private isLowQuality = false;
  private startBannerUntil = 0;

  private unsubFire: (() => void) | null = null;
  private unsubQuickFire: (() => void) | null = null;
  private unsubSuper: (() => void) | null = null;

  constructor(deps: BattleSceneDeps) {
    this.engine = deps.engine;
    this.audio = deps.audio;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x2a1f3d);
    this.scene.fog = new THREE.FogExp2(0x2a1f3d, 0.0044);

    this.camera = new THREE.PerspectiveCamera(46, 1, 0.5, 360);
    this.camera.position.copy(this.cameraOffset);
    this.camera.lookAt(0, 0, 0);

    this.lightingRig = new LightingRig(this.scene, 'battle');
    this.vfx = new VfxManager(this.scene);
  }

  onEnter(payload?: SceneEnterPayload): void {
    this.clearBattleWorld();

    const modeId = (payload?.modeId as GameModeId | undefined) ?? 'showdown';
    const brawlerId = (payload?.brawlerId as BrawlerId | undefined) ?? 'kolyan';
    const skinId = (payload?.skinId as string | undefined) ?? 'default';
    const level = (payload?.level as number | undefined) ?? 1;
    const playerName = (payload?.playerName as string | undefined) ?? 'Братан #1';

    this.shakeIntensity = 0;
    this.hitStopTimer = 0;
    this.minimapTimer = 0;
    this.lastAimAngle = 0;

    // 1. Build 3D arena & apply vibrant theme lighting
    this.arena = buildArena(modeId);
    this.lightingRig.applyArenaTheme(this.arena.theme, this.scene);
    this.scene.add(this.arena.root);

    // 2. Spawn CombatWorld + ground AimIndicator
    this.combat = new CombatWorld(
      this.scene,
      this.arena,
      this.vfx,
      this.audio,
      {
        onKillFeed: (killer, victim) => {
          this.engine.events.emit('battle:killFeed', { killer, victim });
        },
        onDamageVignette: (isPoison) => {
          this.engine.events.emit('battle:damageVignette', { isPoison });
        },
        onMatchAlert: (text, durationMs) => {
          this.startBannerUntil = performance.now() + (durationMs ?? 2400);
          this.engine.events.emit('battle:alert', { text, durationMs });
        },
        onScreenShake: (amount, worldX, worldZ, maxDist) => {
          this.addScreenShake(amount, worldX, worldZ, maxDist);
        },
        onHitStop: (durationSec) => {
          this.hitStopTimer = Math.max(this.hitStopTimer, durationSec);
        },
        onFlashLight: (x, y, z, colorHex, intensity, distance, duration) => {
          this.lightingRig.triggerFlash(x, y, z, colorHex, intensity, distance, duration);
        },
        onMatchEnd: (endPayload) => {
          this.engine.events.emit('match:end', endPayload);
        }
      },
      {
        mode: modeId,
        playerBrawlerId: brawlerId,
        playerSkinId: skinId,
        playerLevel: level,
        playerName
      }
    );

    this.aimIndicator = new AimIndicator(this.scene);

    // 3. Sync toon lighting across arena + fighters
    syncObjectToonLighting(
      this.scene,
      this.lightingRig.keyDirection,
      this.lightingRig.keyColor,
      this.lightingRig.shadowTint,
      this.lightingRig.rimColor
    );

    const profile = this.engine.quality.getProfile();
    this.onQualityChange(profile);

    // 4. Snap camera to player spawn
    const pPos = this.combat.player.mesh.position;
    this.baseCamPos.copy(pPos).add(this.cameraOffset);
    this.camera.position.copy(this.baseCamPos);
    this.camera.lookAt(pPos.x, 1.3, pPos.z);

    // 5. Audio + start banner + HUD mode chrome
    this.audio.setMusicIntensity(false);
    this.audio.startMusic('battle');
    this.audio.playCountdown(true);
    this.configureModeHudChrome(modeId);

    const startText =
      modeId === 'gemgrab'
        ? 'ЗАХВАТ МАЛИНЫ! СОБЕРИ 10 КРИСТАЛЛОВ!'
        : modeId === 'blitz'
          ? 'УЛИЧНЫЙ БЛИЦ! 90 СЕКУНД НА ЗАМЕС!'
          : 'РАЗБОРКА НА РАЙОНЕ! ПОГНАЛИ!';
    this.startBannerUntil = performance.now() + 2100;
    this.engine.events.emit('battle:alert', { text: startText, durationMs: 2100 });

    this.bindBattleEvents();
    this.syncHudDom();
  }

  private configureModeHudChrome(modeId: GameModeId): void {
    const modeIconEl = document.getElementById('modeHudIcon');
    const cubeIconEl = document.getElementById('hudCubeIcon');
    const blitzStrip = document.getElementById('blitzStandingsStrip');
    const killFeedEl = document.getElementById('killFeed');

    if (killFeedEl) killFeedEl.innerHTML = '';
    setIconEl(modeIconEl, modeId === 'gemgrab' ? 'gem' : modeId === 'blitz' ? 'bolt' : 'users', 'hb-icon-md');
    setIconEl(cubeIconEl, modeId === 'gemgrab' ? 'gem' : 'star', 'hb-icon-md');
    if (blitzStrip) {
      blitzStrip.classList.toggle('hidden', modeId !== 'blitz');
      if (modeId !== 'blitz') blitzStrip.innerHTML = '';
    }
  }

  private addScreenShake(amount: number, worldX?: number, worldZ?: number, maxDist = 42): void {
    if (!this.engine.quality.getScreenShake()) return;
    let scaled = amount;
    if (worldX !== undefined && worldZ !== undefined && this.combat && !this.combat.player.isDead) {
      const p = this.combat.player.mesh.position;
      const dist = Math.hypot(worldX - p.x, worldZ - p.z);
      if (dist >= maxDist) return;
      const falloff = 1 - dist / maxDist;
      scaled = amount * (0.28 + 0.72 * falloff);
    }
    this.shakeIntensity = Math.min(1.6, Math.max(this.shakeIntensity, scaled));
  }

  private getPlayerLobDistance(overrideMag?: number, isTouch?: boolean): number {
    if (!this.combat) return 18;
    const player = this.combat.player;
    const maxR = player.bulletRange || 28;
    const inp = this.engine.input.state;

    if (isTouch || inp.isAiming) {
      const mag = overrideMag ?? inp.aimMag ?? 0.75;
      return 6 + Math.min(1, Math.max(0.15, mag)) * (maxR - 6);
    }
    if (inp.hasMouseMoved) {
      const d = Math.hypot(
        inp.mouseWorldPos.x - player.mesh.position.x,
        inp.mouseWorldPos.z - player.mesh.position.z
      );
      return Math.max(6, Math.min(maxR, d));
    }
    return maxR * 0.75;
  }

  private bindBattleEvents(): void {
    this.unbindBattleEvents();

    this.unsubFire = this.engine.events.on('input:fire', ({ angle, aimMag, isTouch }) => {
      if (!this.combat) return;
      this.lastAimAngle = angle;
      const lobDist =
        this.combat.player.config.attackType === 'lob'
          ? this.getPlayerLobDistance(aimMag, isTouch)
          : undefined;
      this.combat.playerFire(angle, lobDist);
    });

    this.unsubQuickFire = this.engine.events.on('input:quickFire', () => {
      if (!this.combat) return;
      this.combat.playerQuickFire();
      this.lastAimAngle = this.combat.player.aimAngle;
    });

    this.unsubSuper = this.engine.events.on('input:super', () => {
      if (!this.combat) return;
      const fired = this.combat.playerCastSuper(this.lastAimAngle);
      if (fired) {
        const sBtn = document.getElementById('superBtn');
        if (sBtn) {
          sBtn.classList.add('super-pulse');
          window.setTimeout(() => sBtn.classList.remove('super-pulse'), 200);
        }
      }
    });
  }

  private unbindBattleEvents(): void {
    this.unsubFire?.();
    this.unsubQuickFire?.();
    this.unsubSuper?.();
    this.unsubFire = null;
    this.unsubQuickFire = null;
    this.unsubSuper = null;
  }

  onExit(): void {
    this.unbindBattleEvents();
    this.clearBattleWorld();
    this.vfx.clear();
    this.audio.setMusicIntensity(false);
  }

  private clearBattleWorld(): void {
    if (this.aimIndicator) {
      this.aimIndicator.dispose();
      this.aimIndicator = null;
    }
    if (this.combat) {
      this.combat.dispose();
      this.combat = null;
    }
    if (this.arena) {
      this.scene.remove(this.arena.root);
      disposeObject3D(this.arena.root);
      this.arena = null;
    }
  }

  onResize(width: number, height: number): void {
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  onQualityChange(profile: QualityProfile): void {
    this.isLowQuality = profile.preset === 'low';
    this.lightingRig.applyQuality(profile);
    this.vfx.applyQuality(profile);
    setObjectOutlinesVisible(this.scene, profile.outlines);
    setObjectContactShadowsVisible(this.scene, profile.contactShadows);
  }

  update(dt: number, elapsed: number): void {
    this.lightingRig.update(dt);

    // Micro hit-stop (20-30ms crisp impact freeze on crit/kill/super)
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      this.updateCamera(dt);
      return;
    }

    this.vfx.update(dt);

    if (!this.combat || !this.arena) return;

    const player = this.combat.player;
    const move = this.engine.input.getMovementVector();
    const inp = this.engine.input.state;

    // Update InputManager player position for mouse aiming vector
    this.engine.input.setPlayerPosition(player.mesh.position.x, player.mesh.position.z);

    // Determine player aim angle
    let isAiming = false;
    if (inp.isAiming && inp.aimMag > 0.1) {
      this.lastAimAngle = Math.atan2(inp.aimX, inp.aimZ);
      isAiming = true;
    } else if (inp.hasMouseMoved || inp.isMouseDown) {
      this.engine.input.updateMouseWorldPos();
      const dx = inp.mouseWorldPos.x - player.mesh.position.x;
      const dz = inp.mouseWorldPos.z - player.mesh.position.z;
      if (dx * dx + dz * dz > 0.06) {
        this.lastAimAngle = Math.atan2(dx, dz);
        isAiming = true;
      }
    } else if (Math.hypot(move.x, move.z) > 0.05) {
      this.lastAimAngle = Math.atan2(move.x, move.z);
    }

    // Hold LMB auto-fire on PC
    if (
      inp.isMouseDown &&
      !player.isDead &&
      !player.jumpFly &&
      player.ammo >= 1 &&
      player.fireCooldown <= 0
    ) {
      const lobDist =
        player.config.attackType === 'lob' ? this.getPlayerLobDistance() : undefined;
      this.combat.playerFire(this.lastAimAngle, lobDist);
    }

    // Advance full 3D combat simulation
    this.combat.update(dt, elapsed, move.x, move.z, this.lastAimAngle, isAiming, this.isLowQuality);

    // Ground aiming indicator
    if (this.aimIndicator) {
      const showAim = inp.isAiming || inp.hasMouseMoved || inp.isMouseDown;
      this.aimIndicator.update(
        player,
        showAim,
        this.getPlayerLobDistance(),
        this.arena.walls,
        elapsed
      );
    }

    // Camera follow with subtle look-ahead + shake + shadow target follow
    this.updateCamera(dt);

    // Minimap update (~12.5 Hz)
    this.minimapTimer += dt;
    if (this.minimapTimer >= 0.08) {
      this.minimapTimer = 0;
      const minimapCanvas = document.getElementById('minimapCanvas') as HTMLCanvasElement | null;
      if (minimapCanvas) {
        this.combat.drawMinimap(minimapCanvas);
      }
    }

    // Live HUD update
    this.syncHudDom();
  }

  private updateCamera(dt: number): void {
    if (!this.combat) return;
    const player = this.combat.player;
    const inp = this.engine.input.state;

    let focusX = 0;
    let focusZ = 0;
    let lookAheadX = 0;
    let lookAheadZ = 0;

    if (!player.isDead) {
      focusX = player.mesh.position.x;
      focusZ = player.mesh.position.z;
      if (inp.hasMouseMoved || inp.isAiming) {
        lookAheadX = Math.sin(player.aimAngle) * 2.2;
        lookAheadZ = Math.cos(player.aimAngle) * 2.2;
      }
    } else {
      const aliveBot = this.combat.bots.find((b) => !b.fighter.isDead)?.fighter;
      if (aliveBot) {
        focusX = aliveBot.mesh.position.x;
        focusZ = aliveBot.mesh.position.z;
      }
    }

    this.desiredCamPos.set(focusX + lookAheadX, 0, focusZ + lookAheadZ).add(this.cameraOffset);
    this.baseCamPos.lerp(this.desiredCamPos, Math.min(1, dt * 8.5));

    let shakeX = 0;
    let shakeY = 0;
    let shakeZ = 0;
    if (this.shakeIntensity > 0.01) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity * 0.45;
      shakeZ = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity *= Math.pow(0.018, dt);
    } else {
      this.shakeIntensity = 0;
    }

    this.camera.position.set(
      this.baseCamPos.x + shakeX,
      this.baseCamPos.y + shakeY,
      this.baseCamPos.z + shakeZ
    );
    this.camera.lookAt(focusX + lookAheadX * 0.5, 1.25, focusZ + lookAheadZ * 0.5);
    this.lightingRig.followTarget(focusX, focusZ);
  }

  private syncHudDom(): void {
    if (!this.combat) return;
    const player = this.combat.player;
    const mode = this.combat.mode;
    const ms = this.combat.modeState;
    const showStartBanner = performance.now() < this.startBannerUntil;

    const aliveEl = document.getElementById('aliveCount');
    const cubeEl = document.getElementById('powerCubeCount');
    const bannerEl = document.getElementById('centerMatchBanner');
    const blitzStripEl = document.getElementById('blitzStandingsStrip');
    const nameEl = document.getElementById('hudBrawlerName');
    const hpTextEl = document.getElementById('hudHpText');
    const hpFillEl = document.getElementById('hudHpFill');
    const killsEl = document.getElementById('hudKillsText');
    const ammoRowEl = document.getElementById('hudAmmoRow');
    const superFillEl = document.getElementById('superFill');
    const superBtnEl = document.getElementById('superBtn');
    const fpsEl = document.getElementById('hudFpsBadge');

    if (fpsEl) {
      const showFps = this.engine.quality.getShowFps();
      fpsEl.classList.toggle('hidden', !showFps);
      if (showFps) fpsEl.textContent = `${this.engine.getFps()} FPS`;
    }

    if (mode === 'gemgrab') {
      if (aliveEl) aliveEl.textContent = `МЫ ${ms.blueGems} : ${ms.redGems} ВРАГИ`;
      if (cubeEl) cubeEl.textContent = `${player.carriedGems}`;
      if (bannerEl) {
        if (player.isDead) {
          bannerEl.textContent = `ВОЗРОЖДЕНИЕ: ${Math.max(1, Math.ceil(player.respawnTimer))}с`;
          bannerEl.classList.remove('hidden');
        } else if (ms.countdownTeam > 0) {
          const teamText = ms.countdownTeam === 1 ? 'ПОБЕДА ЧЕРЕЗ' : 'ВРАГ ПОБЕДИТ ЧЕРЕЗ';
          bannerEl.textContent = `${teamText} ${Math.max(1, Math.ceil(ms.countdownTimer))}с!`;
          bannerEl.classList.remove('hidden');
        } else if (!showStartBanner) {
          bannerEl.classList.add('hidden');
        }
      }
    } else if (mode === 'blitz') {
      const secs = Math.ceil(ms.blitzTimer);
      const standings = this.combat.getBlitzStandings();
      const myPos = Math.max(1, standings.indexOf(player) + 1);
      if (aliveEl) aliveEl.textContent = `${secs}с • ТОП #${myPos}`;
      if (cubeEl) cubeEl.textContent = `${player.powerCubes}`;

      if (blitzStripEl && standings.length > 0) {
        blitzStripEl.innerHTML = standings
          .slice(0, 3)
          .map((e, i) => {
            const shortName = e.name.split(' ')[0].slice(0, 9);
            const isMe = e === player;
            return `<span class="blitz-rank-chip ${isMe ? 'me' : ''}">${i + 1}. ${shortName} (${e.kills})</span>`;
          })
          .join('');
      }

      if (bannerEl) {
        if (player.isDead) {
          bannerEl.textContent = `ВОЗРОЖДЕНИЕ: ${Math.max(1, Math.ceil(player.respawnTimer))}с`;
          bannerEl.classList.remove('hidden');
        } else if (!showStartBanner) {
          bannerEl.classList.add('hidden');
        }
      }
    } else {
      if (aliveEl) aliveEl.textContent = `${t('alivePrefix')} ${this.combat.getLivingCount()}`;
      if (cubeEl) cubeEl.textContent = `${player.powerCubes}`;
      if (bannerEl && !showStartBanner) {
        bannerEl.classList.add('hidden');
      }
    }

    if (nameEl) nameEl.textContent = player.config.name.split(' ')[0];
    if (hpTextEl) hpTextEl.textContent = `${Math.round(player.hp)} / ${player.maxHp}`;
    if (killsEl) killsEl.textContent = `${player.kills}`;
    if (hpFillEl) {
      const pct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
      hpFillEl.style.width = `${pct}%`;
      hpFillEl.style.background =
        pct < 30
          ? 'linear-gradient(90deg, #C21F40, #FF4D6D)'
          : 'linear-gradient(90deg, #16B85B, #5CFF9D)';
    }

    if (ammoRowEl) {
      const fills = ammoRowEl.querySelectorAll<HTMLElement>('.hud-ammo-fill');
      fills.forEach((fill, idx) => {
        if (idx < player.ammo) {
          fill.style.width = '100%';
          fill.style.opacity = '1';
        } else if (idx === player.ammo) {
          const p = Math.min(100, (player.reloadTimer / player.reloadSpeed) * 100);
          fill.style.width = `${p}%`;
          fill.style.opacity = '0.72';
        } else {
          fill.style.width = '0%';
        }
      });
    }

    const superPct = Math.min(1, player.superPoints / Math.max(1, player.superRequirement));
    if (superFillEl) superFillEl.style.height = `${Math.round(superPct * 100)}%`;
    if (superBtnEl) {
      superBtnEl.classList.toggle('disabled', !player.isSuperReady);
      superBtnEl.classList.toggle('ready', player.isSuperReady);
    }
  }
}
