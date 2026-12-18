import * as THREE from 'three';
import type { EventBus, GameEventMap } from './EventBus';

export type TouchControlMode = 'auto' | 'always';

export interface AutoAimTarget {
  x: number;
  z: number;
  radius?: number;
  isDead?: boolean;
  isBroken?: boolean;
  team?: number;
  stealthTimer?: number;
  isInBush?: boolean;
  poisonTicks?: number;
  revealTimer?: number;
}

export interface InputSnapshot {
  moveX: number;
  moveZ: number;
  aimX: number;
  aimZ: number;
  aimMag: number;
  isMoving: boolean;
  isAiming: boolean;
  isMouseDown: boolean;
  hasMouseMoved: boolean;
  mouseWorldPos: THREE.Vector3;
}

const TOUCH_MODE_STORAGE_KEY = 'brawl_bros_touch_mode';
const BUSH_DETECT_RANGE = 8.5;

/**
 * Computes auto-aim firing angle toward the nearest valid visible target in range,
 * preferring targets with clear line-of-sight unless the weapon bypasses walls.
 */
export function computeAutoAimAngle(
  originX: number,
  originZ: number,
  targets: readonly AutoAimTarget[],
  range: number,
  bypassWalls: boolean,
  hasLineOfSight: (x1: number, z1: number, x2: number, z2: number) => boolean,
  playerTeam?: number
): { angle: number; dist: number; target: AutoAimTarget } | null {
  let nearestLos: AutoAimTarget | null = null;
  let minLosDist = Infinity;
  let nearestAny: AutoAimTarget | null = null;
  let minAnyDist = Infinity;

  for (const t of targets) {
    if (t.isDead || t.isBroken) continue;
    if (playerTeam !== undefined && t.team !== undefined && playerTeam !== 0 && t.team === playerTeam) {
      continue;
    }
    if ((t.stealthTimer ?? 0) > 0) continue;

    const d = Math.hypot(t.x - originX, t.z - originZ);
    if (t.isInBush && (t.poisonTicks ?? 0) <= 0 && (t.revealTimer ?? 0) <= 0 && d > BUSH_DETECT_RANGE) {
      continue;
    }
    if (d > range + (t.radius ?? 1.35)) continue;

    if (d < minAnyDist) {
      minAnyDist = d;
      nearestAny = t;
    }
    if (!bypassWalls && d < minLosDist && hasLineOfSight(originX, originZ, t.x, t.z)) {
      minLosDist = d;
      nearestLos = t;
    }
  }

  const chosen = bypassWalls ? nearestAny : (nearestLos ?? nearestAny);
  if (!chosen) return null;
  const dist = bypassWalls ? minAnyDist : (nearestLos ? minLosDist : minAnyDist);
  const angle = Math.atan2(chosen.x - originX, chosen.z - originZ);
  return { angle, dist, target: chosen };
}

/**
 * Unified desktop (WASD + Mouse raycast) and mobile (dual touch joysticks + tap auto-aim) input manager.
 */
export class InputManager {
  readonly state: InputSnapshot = {
    moveX: 0,
    moveZ: 0,
    aimX: 0,
    aimZ: 0,
    aimMag: 0,
    isMoving: false,
    isAiming: false,
    isMouseDown: false,
    hasMouseMoved: false,
    mouseWorldPos: new THREE.Vector3()
  };

  private readonly keys = new Set<string>();
  private readonly mouseNdc = new THREE.Vector2();
  private readonly raycaster = new THREE.Raycaster();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  private touchMode: TouchControlMode = 'auto';
  private hasUsedTouch = false;
  private battleActive = false;
  private isPaused = false;
  private activeCamera: THREE.Camera | null = null;
  private playerWorldPos = new THREE.Vector3();

  private moveTouchId: number | null = null;
  private moveCenter = { x: 0, y: 0 };
  private attackTouchId: number | null = null;
  private attackCenter = { x: 0, y: 0 };
  private attackTouchStartTime = 0;
  private maxAttackDragDist = 0;
  private didDragAim = false;
  private aimCanceled = false;
  private tapFlashTimer: number | null = null;

  private readonly maxJoystickRadius = 50;
  private attached = false;
  private cleanupFns: Array<() => void> = [];

  private readonly events: EventBus<GameEventMap>;

  constructor(events: EventBus<GameEventMap>) {
    this.events = events;
    this.loadTouchMode();
    this.hasUsedTouch =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        (window.matchMedia?.('(pointer: coarse)').matches ?? false));
  }

  private loadTouchMode(): void {
    try {
      const saved = localStorage.getItem(TOUCH_MODE_STORAGE_KEY);
      if (saved === 'auto' || saved === 'always') {
        this.touchMode = saved;
      }
    } catch {
      // Ignore storage failures
    }
  }

  getTouchMode(): TouchControlMode {
    return this.touchMode;
  }

  setTouchMode(mode: TouchControlMode): void {
    this.touchMode = mode;
    try {
      localStorage.setItem(TOUCH_MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage failures
    }
    this.syncTouchControlsVisibility();
  }

  cycleTouchMode(): TouchControlMode {
    const next: TouchControlMode = this.touchMode === 'auto' ? 'always' : 'auto';
    this.setTouchMode(next);
    return next;
  }

  syncTouchControlsVisibility(): void {
    const touchControlsEl = document.getElementById('touchControls');
    if (!touchControlsEl) return;
    const show = this.touchMode === 'always' || this.hasUsedTouch;
    touchControlsEl.classList.toggle('touch-active', show);
  }

  setBattleActive(active: boolean, camera: THREE.Camera | null = null): void {
    this.battleActive = active;
    this.activeCamera = camera;
    if (!active) {
      this.keys.clear();
      this.state.isMouseDown = false;
      this.state.isAiming = false;
      this.state.aimMag = 0;
      this.state.moveX = 0;
      this.state.moveZ = 0;
      this.state.isMoving = false;
    }
  }

  setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (paused) {
      this.state.isMouseDown = false;
      this.state.isAiming = false;
    }
  }

  setPlayerPosition(x: number, z: number): void {
    this.playerWorldPos.set(x, 0, z);
  }

  getMovementVector(): { x: number; z: number } {
    let kx = 0;
    let kz = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) kz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) kz += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;

    if (kx !== 0 || kz !== 0) {
      const len = Math.hypot(kx, kz);
      return { x: kx / len, z: kz / len };
    }
    return { x: this.state.moveX, z: this.state.moveZ };
  }

  updateMouseWorldPos(): void {
    if (!this.activeCamera) return;
    this.raycaster.setFromCamera(this.mouseNdc, this.activeCamera);
    this.raycaster.ray.intersectPlane(this.groundPlane, this.state.mouseWorldPos);
  }

  attach(): void {
    if (this.attached || typeof window === 'undefined') return;
    this.attached = true;

    const addListener = <K extends keyof WindowEventMap>(
      target: Window | HTMLElement,
      type: K | string,
      listener: EventListenerOrEventListenerObject,
      options?: AddEventListenerOptions | boolean
    ): void => {
      target.addEventListener(type, listener, options);
      this.cleanupFns.push(() => target.removeEventListener(type, listener, options));
    };

    const onKeyDown = (ev: Event) => {
      const e = ev as KeyboardEvent;
      this.keys.add(e.code);

      if (e.code === 'Escape' && this.battleActive) {
        this.events.emit('input:pause');
        return;
      }
      if (!this.battleActive || this.isPaused) return;

      const isSuperKey =
        e.code === 'Space' ||
        e.code === 'KeyE' ||
        e.code === 'KeyQ' ||
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight' ||
        e.key === ' ' ||
        e.key === 'e' ||
        e.key === 'E' ||
        e.key === 'у' ||
        e.key === 'У' ||
        e.key === 'q' ||
        e.key === 'Q' ||
        e.key === 'й' ||
        e.key === 'Й';

      if (isSuperKey) {
        if (e.code === 'Space' || e.key === ' ') e.preventDefault();
        this.events.emit('input:super');
      } else if (e.code === 'KeyF' || e.code === 'Enter') {
        this.events.emit('input:quickFire');
      }
    };

    const onKeyUp = (ev: Event) => {
      const e = ev as KeyboardEvent;
      this.keys.delete(e.code);
    };

    const onMouseMove = (ev: Event) => {
      const e = ev as MouseEvent;
      this.mouseNdc.x = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      this.mouseNdc.y = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
      this.state.hasMouseMoved = true;
      if (this.battleActive && !this.isPaused) {
        this.updateMouseWorldPos();
      }
    };

    const onMouseDown = (ev: Event) => {
      const e = ev as MouseEvent;
      if (!this.battleActive || this.isPaused) return;
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl?.closest('#touchControls') ||
        targetEl?.closest('.hud-top-actions') ||
        targetEl?.closest('.screen-overlay:not(#hud)')
      ) {
        return;
      }

      if (e.button === 0) {
        this.state.isMouseDown = true;
        this.state.hasMouseMoved = true;
        this.updateMouseWorldPos();
        const dx = this.state.mouseWorldPos.x - this.playerWorldPos.x;
        const dz = this.state.mouseWorldPos.z - this.playerWorldPos.z;
        const angle = Math.atan2(dx, dz);
        this.events.emit('input:fire', {
          angle,
          worldX: this.state.mouseWorldPos.x,
          worldZ: this.state.mouseWorldPos.z
        });
      } else if (e.button === 2) {
        this.events.emit('input:super');
      }
    };

    const onMouseUp = (ev: Event) => {
      const e = ev as MouseEvent;
      if (e.button === 0) this.state.isMouseDown = false;
    };

    const onContextMenu = (ev: Event) => {
      if (this.battleActive && !this.isPaused) ev.preventDefault();
    };

    const onBlur = () => {
      this.state.isMouseDown = false;
      this.keys.clear();
    };

    addListener(window, 'keydown', onKeyDown);
    addListener(window, 'keyup', onKeyUp);
    addListener(window, 'mousemove', onMouseMove);
    addListener(window, 'mousedown', onMouseDown);
    addListener(window, 'mouseup', onMouseUp);
    addListener(window, 'contextmenu', onContextMenu);
    addListener(window, 'blur', onBlur);

    this.attachTouchJoysticks(addListener);
    this.syncTouchControlsVisibility();
  }

  private attachTouchJoysticks(
    addListener: <K extends keyof WindowEventMap>(
      target: Window | HTMLElement,
      type: K | string,
      listener: EventListenerOrEventListenerObject,
      options?: AddEventListenerOptions | boolean
    ) => void
  ): void {
    const moveZone = document.getElementById('moveJoystickContainer');
    const moveBase = document.getElementById('moveJoystickBase');
    const moveThumb = document.getElementById('moveJoystickThumb');
    const attackZone = document.getElementById('attackJoystickContainer');
    const attackBase = document.getElementById('attackJoystickBase');
    const attackThumb = document.getElementById('attackJoystickThumb');

    const activateTouchUI = () => {
      this.hasUsedTouch = true;
      this.syncTouchControlsVisibility();
    };
    addListener(window, 'touchstart', activateTouchUI, { once: true, passive: true });

    if (moveBase && moveThumb) {
      const handleMoveTouch = (clientX: number, clientY: number) => {
        const dx = clientX - this.moveCenter.x;
        const dy = clientY - this.moveCenter.y;
        const dist = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        const clamped = Math.min(dist, this.maxJoystickRadius);
        moveThumb.style.transform = `translate(${Math.cos(angle) * clamped}px, ${Math.sin(angle) * clamped}px)`;

        if (dist < 6) {
          this.state.moveX = 0;
          this.state.moveZ = 0;
          this.state.isMoving = false;
        } else {
          const mag = Math.min(1, dist / this.maxJoystickRadius);
          this.state.moveX = (dx / dist) * mag;
          this.state.moveZ = (dy / dist) * mag;
          this.state.isMoving = true;
        }
      };

      addListener(
        moveZone ?? moveBase,
        'touchstart',
        (ev: Event) => {
          const e = ev as TouchEvent;
          e.preventDefault();
          activateTouchUI();
          for (let i = 0; i < e.changedTouches.length; i++) {
            const touch = e.changedTouches[i];
            if (this.moveTouchId === null) {
              this.moveTouchId = touch.identifier;
              // Floating center at thumb touch point for responsive mobile movement
              this.moveCenter = { x: touch.clientX, y: touch.clientY };
              handleMoveTouch(touch.clientX, touch.clientY);
            }
          }
        },
        { passive: false }
      );

      addListener(
        window,
        'touchmove',
        (ev: Event) => {
          const e = ev as TouchEvent;
          for (let i = 0; i < e.changedTouches.length; i++) {
            if (e.changedTouches[i].identifier === this.moveTouchId) {
              e.preventDefault();
              handleMoveTouch(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
              break;
            }
          }
        },
        { passive: false }
      );

      const onMoveEnd = (ev: Event) => {
        const e = ev as TouchEvent;
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === this.moveTouchId) {
            this.moveTouchId = null;
            moveThumb.style.transform = 'translate(0px, 0px)';
            this.state.moveX = 0;
            this.state.moveZ = 0;
            this.state.isMoving = false;
            break;
          }
        }
      };

      addListener(window, 'touchend', onMoveEnd, { passive: false });
      addListener(window, 'touchcancel', onMoveEnd, { passive: false });
    }

    if (attackBase && attackThumb) {
      const handleAttackTouch = (clientX: number, clientY: number) => {
        const dx = clientX - this.attackCenter.x;
        const dy = clientY - this.attackCenter.y;
        const dist = Math.hypot(dx, dy);
        if (dist > this.maxAttackDragDist) this.maxAttackDragDist = dist;
        const angle = Math.atan2(dy, dx);
        const clamped = Math.min(dist, this.maxJoystickRadius);
        attackThumb.style.transform = `translate(${Math.cos(angle) * clamped}px, ${Math.sin(angle) * clamped}px)`;

        if (dist > 18) {
          this.didDragAim = true;
          this.aimCanceled = false;
          attackThumb.classList.remove('cancel-aim');
          this.state.isAiming = true;
          this.state.aimX = dx;
          this.state.aimZ = dy;
          this.state.aimMag = Math.min(1, dist / this.maxJoystickRadius);
        } else if (this.didDragAim && dist < 12) {
          this.aimCanceled = true;
          attackThumb.classList.add('cancel-aim');
          this.state.isAiming = false;
        }
      };

      addListener(
        attackZone ?? attackBase,
        'touchstart',
        (ev: Event) => {
          const e = ev as TouchEvent;
          e.preventDefault();
          activateTouchUI();
          for (let i = 0; i < e.changedTouches.length; i++) {
            const touch = e.changedTouches[i];
            if (this.attackTouchId === null) {
              this.attackTouchId = touch.identifier;
              this.attackTouchStartTime = performance.now();
              this.maxAttackDragDist = 0;
              this.didDragAim = false;
              this.aimCanceled = false;
              attackThumb.classList.remove('cancel-aim');
              this.attackCenter = { x: touch.clientX, y: touch.clientY };
            }
          }
        },
        { passive: false }
      );

      addListener(
        window,
        'touchmove',
        (ev: Event) => {
          const e = ev as TouchEvent;
          for (let i = 0; i < e.changedTouches.length; i++) {
            if (e.changedTouches[i].identifier === this.attackTouchId) {
              e.preventDefault();
              handleAttackTouch(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
              break;
            }
          }
        },
        { passive: false }
      );

      const onAttackEnd = (ev: Event) => {
        const e = ev as TouchEvent;
        const isCancel = e.type === 'touchcancel';
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === this.attackTouchId) {
            this.attackTouchId = null;
            attackThumb.style.transform = 'translate(0px, 0px)';
            attackThumb.classList.remove('cancel-aim');

            if (!isCancel && !this.aimCanceled && this.battleActive && !this.isPaused) {
              const elapsed = performance.now() - this.attackTouchStartTime;
              const isQuickTap = !this.didDragAim || (elapsed < 220 && this.maxAttackDragDist < 28);
              if (isQuickTap) {
                this.events.emit('input:quickFire');
                attackBase.classList.add('tap-flash');
                if (this.tapFlashTimer !== null) window.clearTimeout(this.tapFlashTimer);
                this.tapFlashTimer = window.setTimeout(() => attackBase.classList.remove('tap-flash'), 160);
                if (navigator.vibrate) {
                  try {
                    navigator.vibrate(12);
                  } catch {
                    // Ignore vibration denial
                  }
                }
              } else {
                const angle = Math.atan2(this.state.aimX, this.state.aimZ);
                this.events.emit('input:fire', {
                  angle,
                  worldX: this.playerWorldPos.x + this.state.aimX,
                  worldZ: this.playerWorldPos.z + this.state.aimZ,
                  aimMag: this.state.aimMag,
                  isTouch: true
                });
              }
            }
            this.state.isAiming = false;
            this.state.aimMag = 0;
            break;
          }
        }
      };

      addListener(window, 'touchend', onAttackEnd, { passive: false });
      addListener(window, 'touchcancel', onAttackEnd, { passive: false });
    }
  }

  detach(): void {
    for (const fn of this.cleanupFns) {
      fn();
    }
    this.cleanupFns = [];
    this.attached = false;
  }
}
