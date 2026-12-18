// Симуляция баланса 1v1 для Hood Brawl (2D, сценарии с укрытиями и кустами)
// Использует единый источник правды: ../brawlers.config.js
//
// Переменные окружения:
//   SIM_MATCHES=45   — число матчей на пару (по умолчанию 45 * 45 пар = 2025, или кратно числу сценариев)
//   SIM_LEVEL=1      — уровень силы бойцов (1..11)
//   SIM_SCENARIO=all — all | open | mid | bush | brawl
//   SIM_LEGACY=1     — запуск старого упрощённого 1D-режима (для сравнения "было -> стало")
//   SIM_SEED=42      — фиксированный seed для воспроизводимости

const { BRAWLERS, getBrawlerStatsAtLevel } = require('../brawlers.config.js');

const LEVEL = Number(process.env.SIM_LEVEL) || 1;
const SCENARIO_FILTER = process.env.SIM_SCENARIO || 'all';
const USE_LEGACY = process.env.SIM_LEGACY === '1';
const SEED = process.env.SIM_SEED !== undefined ? Number(process.env.SIM_SEED) : 20261218;

const DT = 0.05;
const MAX_SIM_TIME = 45;
const FIGHTER_RADIUS = 1.35; // game.js: this.radius = 1.35
const BUSH_DETECT_RANGE = 8.5; // game.js: d > 8.5 скрывает бойца в кустах
const FIRE_COOLDOWN = 0.22; // game.js: this.fireCooldown = 0.22
const REGEN_DELAY = 2.6; // game.js: this.combatTimer = 2.6
const REGEN_RATE = 0.11; // game.js: this.maxHp * 0.11 * dt
const POISON_INTERVAL = 0.8; // game.js: poisonInterval >= 0.8
const CLEAVE_FOV = 2.2; // game.js: const fov = 2.2

// Простой детерминированный PRNG (Mulberry32)
function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let rng = createRng(SEED);
function rand() { return rng(); }

// Сценарии боя (x, z — центр арены; стены: { x, z, w, d }; кусты: { x, z, r })
const SCENARIOS = [
  {
    id: 'open',
    label: 'Чистое поле (32м)',
    arenaHalf: 34,
    spawnDist: 32,
    walls: [
      { x: -10, z: -12, w: 4, d: 4 },
      { x: 10, z: 12, w: 4, d: 4 }
    ],
    bushes: []
  },
  {
    id: 'mid',
    label: 'Двор с укрытиями (22м)',
    arenaHalf: 28,
    spawnDist: 22,
    walls: [
      { x: 0, z: -6, w: 3.5, d: 9 },
      { x: 0, z: 6, w: 3.5, d: 9 },
      { x: -12, z: 0, w: 4, d: 6 },
      { x: 12, z: 0, w: 4, d: 6 }
    ],
    bushes: [
      { x: -5, z: 11, r: 4.5 },
      { x: 5, z: -11, r: 4.5 }
    ]
  },
  {
    id: 'bush',
    label: 'Кусты и засада (13м)',
    arenaHalf: 24,
    spawnDist: 13,
    walls: [
      { x: -6, z: 6.5, w: 6, d: 3 },
      { x: 6, z: -6.5, w: 6, d: 3 }
    ],
    bushes: [
      { x: 0, z: 0, r: 6.0 },
      { x: -7, z: -2, r: 4.2 },
      { x: 7, z: 2, r: 4.2 }
    ]
  },
  {
    id: 'brawl',
    label: 'Тесные углы (16м)',
    arenaHalf: 22,
    spawnDist: 16,
    walls: [
      { x: 0, z: 0, w: 4, d: 7 },
      { x: -9, z: -7, w: 5, d: 3 },
      { x: 9, z: 7, w: 5, d: 3 },
      { x: -9, z: 8, w: 3.5, d: 5 },
      { x: 9, z: -8, w: 3.5, d: 5 }
    ],
    bushes: [
      { x: 0, z: -9, r: 4.0 },
      { x: 0, z: 9, r: 4.0 }
    ]
  }
];

const activeScenarios = SCENARIO_FILTER === 'all'
  ? SCENARIOS
  : SCENARIOS.filter(s => s.id === SCENARIO_FILTER);

if (activeScenarios.length === 0) {
  console.error(`Неизвестный сценарий: ${SCENARIO_FILTER}. Доступны: all, ${SCENARIOS.map(s => s.id).join(', ')}`);
  process.exit(1);
}

const ids = Object.keys(BRAWLERS);
const TOTAL_PAIRS = (ids.length * (ids.length - 1)) / 2; // 45
const DEFAULT_MATCHES_PER_PAIR = 200; // 45 * 200 = 9000 матчей (2000 боёв/боец)
const MATCHES_PER_PAIR = Number(process.env.SIM_MATCHES) || DEFAULT_MATCHES_PER_PAIR;

// ---------------- ГЕОМЕТРИЯ ----------------

function pointInWall(x, z, wall, pad = 0) {
  const hw = wall.w * 0.5 + pad;
  const hd = wall.d * 0.5 + pad;
  return x >= wall.x - hw && x <= wall.x + hw && z >= wall.z - hd && z <= wall.z + hd;
}

function findHitWall(x, z, walls, pad = 0) {
  for (let i = 0; i < walls.length; i++) {
    if (pointInWall(x, z, walls[i], pad)) return walls[i];
  }
  return null;
}

function hasLineOfSight(x1, z1, x2, z2, walls) {
  const dist = Math.hypot(x2 - x1, z2 - z1);
  const steps = Math.max(2, Math.ceil(dist / 1.4));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = x1 + (x2 - x1) * t;
    const pz = z1 + (z2 - z1) * t;
    if (findHitWall(px, pz, walls, 0.25)) return false;
  }
  return true;
}

function isInBush(x, z, bushes) {
  for (let i = 0; i < bushes.length; i++) {
    const b = bushes[i];
    if (Math.hypot(x - b.x, z - b.z) <= b.r) return true;
  }
  return false;
}

function resolveWalls(ent, walls, arenaHalf) {
  ent.x = Math.max(-arenaHalf, Math.min(arenaHalf, ent.x));
  ent.z = Math.max(-arenaHalf, Math.min(arenaHalf, ent.z));
  for (const w of walls) {
    const hw = w.w * 0.5 + FIGHTER_RADIUS;
    const hd = w.d * 0.5 + FIGHTER_RADIUS;
    const dx = ent.x - w.x;
    const dz = ent.z - w.z;
    if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
      const ox = hw - Math.abs(dx);
      const oz = hd - Math.abs(dz);
      if (ox < oz) ent.x = w.x + (dx >= 0 ? hw : -hw);
      else ent.z = w.z + (dz >= 0 ? hd : -hd);
    }
  }
}

function normAngleDiff(a, b) {
  let d = Math.abs(a - b) % (Math.PI * 2);
  if (d > Math.PI) d = Math.PI * 2 - d;
  return d;
}

function getSpeedMult(f) {
  let m = 1;
  if (f.slowTimer > 0) m *= 0.7;
  if (f.stealthTimer > 0) m *= BRAWLERS.senya.superStats.speedMult;
  if (f.steamAuraTimer > 0) m *= BRAWLERS.vasya.superStats.auraSpeedMult;
  return m;
}

// ---------------- СОЗДАНИЕ БОЙЦА ----------------

function createFighter(id, x, z, side) {
  const cfg = BRAWLERS[id];
  const st = getBrawlerStatsAtLevel(id, LEVEL);
  return {
    id,
    side,
    cfg,
    hp: st.hp,
    maxHp: st.hp,
    damage: st.damage,
    powerMult: st.mult,
    speed: cfg.speed,
    range: cfg.bulletRange,
    reloadTime: cfg.reloadTime,
    ammo: cfg.maxAmmo || 3,
    maxAmmo: cfg.maxAmmo || 3,
    reloadTimer: 0,
    fireCooldown: 0,
    superPoints: 0,
    superReq: cfg.superRequirement,
    isSuperReady: false,
    x,
    z,
    vx: 0,
    vz: 0,
    strafeDir: side,
    strafeTimer: 0.6 + rand() * 0.9,
    stunTimer: 0,
    silenceTimer: 0,
    rootTimer: 0,
    slowTimer: 0,
    stealthTimer: 0,
    steamAuraTimer: 0,
    revealTimer: 0,
    combatTimer: 0,
    knockbackTimer: 0,
    poisonTicks: 0,
    poisonDmg: 0,
    poisonInterval: 0,
    dashActive: false,
    dashTimer: 0,
    dashSpeed: 0,
    dashDirX: 0,
    dashDirZ: 0,
    dashDamage: 0,
    dashHit: false,
    pendingFissure: null,
    inBush: false
  };
}

function applyDamage(target, dmg, attacker, chargeOnHit = 1) {
  if (target.hp <= 0 || dmg <= 0) return;
  target.hp -= dmg;
  target.combatTimer = REGEN_DELAY;
  if (attacker && chargeOnHit > 0 && !attacker.isSuperReady) {
    attacker.superPoints += chargeOnHit;
    if (attacker.superPoints >= attacker.superReq) {
      attacker.isSuperReady = true;
    }
  }
}

function explode(state, ex, ez, damage, owner, radius) {
  for (const ent of state.fighters) {
    if (ent === owner || ent.hp <= 0) continue;
    const dist = Math.hypot(ex - ent.x, ez - ent.z);
    if (dist <= radius + FIGHTER_RADIUS) {
      const falloff = Math.max(0.55, 1.0 - (dist / (radius + FIGHTER_RADIUS)) * 0.45);
      const finalDmg = Math.round(damage * falloff);
      applyDamage(ent, finalDmg, owner, 1);
    }
  }
}

function spawnProjectile(state, owner, x, z, angle, damage, speed, range, radius, opts = {}) {
  state.projectiles.push({
    owner,
    x,
    z,
    dirX: Math.sin(angle),
    dirZ: Math.cos(angle),
    damage,
    speed,
    range,
    radius,
    traveled: 0,
    isRocket: !!opts.isRocket,
    isLob: !!opts.isLob,
    isPoison: !!opts.isPoison,
    isSteam: !!opts.isSteam,
    isChain: !!opts.isChain,
    bouncesLeft: opts.bouncesLeft || 0,
    blastRadius: opts.blastRadius || 0
  });
}

function fireAttack(state, me, enemy, aimAngle, targetDist) {
  const cfg = me.cfg;
  const type = cfg.attackType;
  me.ammo -= 1;
  me.fireCooldown = FIRE_COOLDOWN;
  me.revealTimer = 0.9;
  me.combatTimer = REGEN_DELAY;

  let finalDamage = me.damage;
  if (me.stealthTimer > 0) {
    finalDamage = Math.round(me.damage * BRAWLERS.senya.superStats.ambushDamageMult);
    me.stealthTimer = 0;
  }

  // Небольшой разброс точности, как у реального игрока/бота
  const aimErr = type === 'cleave' ? 0.10
    : type === 'lob' ? 0.10
    : type === 'rocket' ? 0.08
    : type === 'shotgun' || type === 'steam' ? 0.08
    : 0.06;
  const angle = aimAngle + (rand() - 0.5) * 2 * aimErr;

  if (type === 'shotgun') {
    const pellets = cfg.burstCount || 5;
    const spread = 0.55;
    for (let i = 0; i < pellets; i++) {
      const a = angle - spread / 2 + (spread / (pellets - 1)) * i;
      spawnProjectile(state, me, me.x, me.z, a, finalDamage, cfg.bulletSpeed, cfg.bulletRange, cfg.bulletRadius);
    }
  } else if (type === 'triple') {
    const spread = 0.25;
    for (let i = -1; i <= 1; i++) {
      spawnProjectile(state, me, me.x, me.z, angle + i * spread, finalDamage, cfg.bulletSpeed, cfg.bulletRange, cfg.bulletRadius);
    }
  } else if (type === 'steam') {
    const count = cfg.burstCount || 5;
    const spread = 0.42;
    for (let i = 0; i < count; i++) {
      const a = angle - spread / 2 + (spread / (count - 1)) * i;
      spawnProjectile(state, me, me.x, me.z, a, finalDamage, cfg.bulletSpeed + (rand() - 0.5) * 4, cfg.bulletRange, cfg.bulletRadius, { isSteam: true });
    }
  } else if (type === 'rocket') {
    spawnProjectile(state, me, me.x, me.z, angle, finalDamage, cfg.bulletSpeed, cfg.bulletRange, cfg.bulletRadius, {
      isRocket: true,
      blastRadius: BRAWLERS.don.superStats.blastRadius
    });
  } else if (type === 'lob') {
    const lobRange = Math.max(6, Math.min(cfg.bulletRange, targetDist));
    spawnProjectile(state, me, me.x, me.z, angle, finalDamage, cfg.bulletSpeed, lobRange, cfg.bulletRadius, {
      isLob: true,
      blastRadius: BRAWLERS.zhora.superStats.blastRadius
    });
  } else if (type === 'ricochet') {
    spawnProjectile(state, me, me.x, me.z, angle, finalDamage, cfg.bulletSpeed, cfg.bulletRange, cfg.bulletRadius, {
      bouncesLeft: 2
    });
  } else if (type === 'poison') {
    spawnProjectile(state, me, me.x, me.z, angle, finalDamage, cfg.bulletSpeed, cfg.bulletRange, cfg.bulletRadius, {
      isPoison: true
    });
  } else if (type === 'chain') {
    spawnProjectile(state, me, me.x, me.z, angle, finalDamage, cfg.bulletSpeed, cfg.bulletRange, cfg.bulletRadius, {
      isChain: true
    });
  } else if (type === 'cleave') {
    const range = cfg.bulletRange || 11.5;
    const d = Math.hypot(enemy.x - me.x, enemy.z - me.z);
    if (d <= range + FIGHTER_RADIUS) {
      const targetAngle = Math.atan2(enemy.x - me.x, enemy.z - me.z);
      if (normAngleDiff(targetAngle, angle) < CLEAVE_FOV * 0.5) {
        applyDamage(enemy, finalDamage, me, 1);
        const kb = cfg.starPower.knockbackForce || 20;
        enemy.vx = Math.sin(targetAngle) * kb;
        enemy.vz = Math.cos(targetAngle) * kb;
        enemy.knockbackTimer = 0.14;
      }
    }
  } else {
    spawnProjectile(state, me, me.x, me.z, angle, finalDamage, cfg.bulletSpeed, cfg.bulletRange, cfg.bulletRadius);
  }
}

function castSuper(state, me, enemy, aimAngle) {
  if (!me.isSuperReady || me.stunTimer > 0 || me.silenceTimer > 0) return;
  me.isSuperReady = false;
  me.superPoints = 0;
  me.revealTimer = 1.0;
  me.combatTimer = REGEN_DELAY;

  const ss = me.cfg.superStats || {};
  const id = me.id;
  const mult = me.powerMult || 1;

  if (id === 'kolyan') {
    const dmg = Math.round(ss.damage * mult);
    for (let i = 0; i < ss.bullets; i++) {
      const a = aimAngle - ss.spread / 2 + (ss.spread / (ss.bullets - 1)) * i;
      spawnProjectile(state, me, me.x, me.z, a, dmg, ss.speed, ss.range, ss.radius);
    }
  } else if (id === 'mishanya') {
    me.dashActive = true;
    me.dashTimer = ss.dashDuration;
    me.dashSpeed = ss.dashSpeed;
    me.dashDirX = Math.sin(aimAngle);
    me.dashDirZ = Math.cos(aimAngle);
    me.dashDamage = Math.round(ss.dashDamage * mult);
    me.dashHit = false;
  } else if (id === 'senya') {
    me.stealthTimer = ss.stealthDuration;
  } else if (id === 'don') {
    const dmg = Math.round(ss.damage * mult);
    for (let i = 0; i < ss.rockets; i++) {
      const a = aimAngle - 0.45 + (0.9 / (ss.rockets - 1)) * i;
      spawnProjectile(state, me, me.x, me.z, a, dmg, ss.speed, ss.range, ss.radius, {
        isRocket: true,
        blastRadius: ss.blastRadius
      });
    }
  } else if (id === 'vasya') {
    me.steamAuraTimer = ss.auraDuration;
    const dmg = Math.round(ss.damage * mult);
    for (let i = 0; i < ss.jets; i++) {
      const a = (i / ss.jets) * Math.PI * 2;
      spawnProjectile(state, me, me.x, me.z, a, dmg, ss.speed, ss.range, ss.radius, { isSteam: true });
    }
  } else if (id === 'zurab') {
    me.vx = Math.sin(aimAngle) * ss.dashSpeed;
    me.vz = Math.cos(aimAngle) * ss.dashSpeed;
    me.knockbackTimer = 0.18;
    me.pendingFissure = { timer: 0.22, angle: aimAngle, ss: { ...ss, damage: Math.round(ss.damage * mult) } };
  } else if (id === 'lyuska') {
    const dmg = Math.round(ss.damage * mult);
    for (let i = 0; i < ss.blades; i++) {
      const a = aimAngle - 0.4 + (0.8 / (ss.blades - 1)) * i;
      spawnProjectile(state, me, me.x, me.z, a, dmg, ss.speed, ss.range, ss.radius, {
        bouncesLeft: ss.bounces
      });
    }
  } else if (id === 'fedya') {
    state.zones.push({
      owner: me,
      x: me.x,
      z: me.z,
      radius: ss.zoneRadius,
      timer: ss.zoneDuration,
      tick: 0
    });
  } else if (id === 'zhora') {
    const count = ss.traps;
    const half = (count - 1) / 2;
    const trapDmg = Math.round(ss.trapDamage * mult);
    for (let i = 0; i < count; i++) {
      const a = aimAngle + (i - half) * 0.34;
      const tx = Math.max(-state.arenaHalf, Math.min(state.arenaHalf, me.x + Math.sin(a) * 7.5));
      const tz = Math.max(-state.arenaHalf, Math.min(state.arenaHalf, me.z + Math.cos(a) * 7.5));
      state.traps.push({ owner: me, x: tx, z: tz, radius: 1.8, damage: trapDmg, timer: 15 });
    }
  } else if (id === 'arkasha') {
    const dist = Math.hypot(enemy.x - me.x, enemy.z - me.z);
    if (dist <= ss.empRadius) {
      applyDamage(enemy, Math.round(ss.empDamage * mult), me, 0);
      enemy.silenceTimer = Math.max(enemy.silenceTimer, ss.silenceDuration);
    }
  }
}

function getAimAngle(me, enemy, canBypass) {
  const cfg = me.cfg;
  const dist = Math.hypot(enemy.x - me.x, enemy.z - me.z);
  const spd = cfg.bulletSpeed || 40;
  // Реалистичное упреждение по скорости цели (у навесной покрышки чуть ниже из-за времени полёта)
  const leadTime = Math.min(0.65, dist / spd) * (canBypass ? 0.72 : 0.85);
  const px = enemy.x + enemy.vx * leadTime;
  const pz = enemy.z + enemy.vz * leadTime;
  return Math.atan2(px - me.x, pz - me.z);
}

function steerAroundWall(me, moveX, moveZ, walls) {
  const step = Math.max(2.0, me.speed * DT * 2.2);
  if (!findHitWall(me.x + moveX * step, me.z + moveZ * step, walls, FIGHTER_RADIUS * 0.7)) {
    return [moveX, moveZ];
  }
  const baseAngle = Math.atan2(moveX, moveZ);
  for (const offset of [0.6, -0.6, 1.1, -1.1, 1.6, -1.6]) {
    const a = baseAngle + offset;
    const tx = Math.sin(a);
    const tz = Math.cos(a);
    if (!findHitWall(me.x + tx * step, me.z + tz * step, walls, FIGHTER_RADIUS * 0.7)) {
      return [tx, tz];
    }
  }
  return [moveX, moveZ];
}

function simulateDuel2D(idA, idB, scenario) {
  const half = scenario.spawnDist * 0.5;
  const jitterZ = (rand() - 0.5) * 4;
  const a = createFighter(idA, -half, jitterZ, 1);
  const b = createFighter(idB, half, -jitterZ, -1);
  resolveWalls(a, scenario.walls, scenario.arenaHalf);
  resolveWalls(b, scenario.walls, scenario.arenaHalf);

  const state = {
    fighters: [a, b],
    projectiles: [],
    zones: [],
    traps: [],
    walls: scenario.walls,
    bushes: scenario.bushes,
    arenaHalf: scenario.arenaHalf
  };

  let t = 0;
  while (t < MAX_SIM_TIME && a.hp > 0 && b.hp > 0) {
    t += DT;

    // 1. Обновление статусов, перезарядки, регена и движения
    for (let idx = 0; idx < 2; idx++) {
      const me = state.fighters[idx];
      const enemy = state.fighters[1 - idx];

      if (me.fireCooldown > 0) me.fireCooldown -= DT;
      if (me.combatTimer > 0) me.combatTimer -= DT;
      if (me.revealTimer > 0) me.revealTimer -= DT;
      if (me.stunTimer > 0) me.stunTimer -= DT;
      if (me.silenceTimer > 0) me.silenceTimer -= DT;
      if (me.rootTimer > 0) me.rootTimer -= DT;
      if (me.slowTimer > 0) me.slowTimer -= DT;
      if (me.stealthTimer > 0) me.stealthTimer -= DT;
      if (me.steamAuraTimer > 0) me.steamAuraTimer -= DT;

      if (me.poisonTicks > 0) {
        me.poisonInterval += DT;
        if (me.poisonInterval >= POISON_INTERVAL) {
          me.poisonInterval = 0;
          me.poisonTicks--;
          applyDamage(me, me.poisonDmg, enemy, 0.35);
        }
      }

      if (me.ammo < me.maxAmmo) {
        me.reloadTimer += DT;
        if (me.reloadTimer >= me.reloadTime) {
          me.reloadTimer -= me.reloadTime;
          me.ammo++;
        }
      }

      if (me.hp > 0 && me.hp < me.maxHp && me.combatTimer <= 0 && me.poisonTicks <= 0) {
        me.hp = Math.min(me.maxHp, me.hp + me.maxHp * REGEN_RATE * DT);
      }

      // Отложенный сейсмический раскол Зураба
      if (me.pendingFissure) {
        me.pendingFissure.timer -= DT;
        if (me.pendingFissure.timer <= 0) {
          const { angle, ss } = me.pendingFissure;
          me.pendingFissure = null;
          if (me.hp > 0) {
            const dx = enemy.x - me.x;
            const dz = enemy.z - me.z;
            const forward = dx * Math.sin(angle) + dz * Math.cos(angle);
            const lateral = Math.abs(dx * Math.cos(angle) - dz * Math.sin(angle));
            if (forward > 0 && forward < ss.fissureLength && lateral < ss.fissureWidth) {
              applyDamage(enemy, ss.damage, me, 0);
              enemy.stunTimer = Math.max(enemy.stunTimer, ss.stunDuration);
              enemy.dashActive = false;
            }
          }
        }
      }

      // Рывок Мишани
      if (me.dashActive) {
        me.dashTimer -= DT;
        me.x += me.dashDirX * me.dashSpeed * DT;
        me.z += me.dashDirZ * me.dashSpeed * DT;
        const hitWall = findHitWall(me.x, me.z, state.walls, FIGHTER_RADIUS * 0.9);
        resolveWalls(me, state.walls, state.arenaHalf);
        if (hitWall) {
          me.dashActive = false;
        } else if (!me.dashHit && Math.hypot(enemy.x - me.x, enemy.z - me.z) <= FIGHTER_RADIUS * 2.15) {
          me.dashHit = true;
          applyDamage(enemy, me.dashDamage, me, 0);
          enemy.vx = me.dashDirX * 16;
          enemy.vz = me.dashDirZ * 16;
          enemy.knockbackTimer = 0.14;
        }
        if (me.dashTimer <= 0) me.dashActive = false;
        continue;
      }

      // Отталкивание
      if (me.knockbackTimer > 0) {
        me.knockbackTimer -= DT;
        me.x += me.vx * DT;
        me.z += me.vz * DT;
        resolveWalls(me, state.walls, state.arenaHalf);
        continue;
      }

      me.inBush = isInBush(me.x, me.z, state.bushes);

      if (me.stunTimer > 0 || me.rootTimer > 0) {
        me.vx = 0;
        me.vz = 0;
        continue;
      }

      me.strafeTimer -= DT;
      if (me.strafeTimer <= 0) {
        me.strafeDir = -me.strafeDir;
        me.strafeTimer = 0.55 + rand() * 0.9;
      }

      const dist = Math.hypot(enemy.x - me.x, enemy.z - me.z);
      const dirX = dist > 0.001 ? (enemy.x - me.x) / dist : 1;
      const dirZ = dist > 0.001 ? (enemy.z - me.z) / dist : 0;
      const perpX = -dirZ * me.strafeDir;
      const perpZ = dirX * me.strafeDir;

      const type = me.cfg.attackType;
      const los = hasLineOfSight(me.x, me.z, enemy.x, enemy.z, state.walls);
      const enemyVisible = !(enemy.stealthTimer > 0) &&
        !(enemy.inBush && enemy.poisonTicks <= 0 && enemy.revealTimer <= 0 && dist > BUSH_DETECT_RANGE);

      // Целевая дистанция под архетип
      let desired = type === 'cleave' ? me.range * 0.55
        : type === 'shotgun' ? me.range * 0.30
        : type === 'steam' ? me.range * 0.42
        : type === 'triple' ? me.range * 0.40
        : type === 'lob' ? me.range * 0.76
        : me.range * 0.80;

      if (me.stealthTimer > 0) desired = 4.5;

      let moveX = 0;
      let moveZ = 0;
      if (!enemyVisible && !los) {
        // Ищем врага / идём к центру арены и ближним кустам
        const tx = -me.x;
        const tz = -me.z;
        const td = Math.hypot(tx, tz) || 1;
        moveX = tx / td + perpX * 0.25;
        moveZ = tz / td + perpZ * 0.25;
      } else if (!los && type !== 'lob') {
        // Обходим стену, чтобы получить прямую видимость (в т.ч. Люська)
        moveX = dirX * 0.65 + perpX * 0.90;
        moveZ = dirZ * 0.65 + perpZ * 0.90;
      } else if (dist > desired + 1.5) {
        moveX = dirX * 0.94 + perpX * 0.34;
        moveZ = dirZ * 0.94 + perpZ * 0.34;
      } else if (dist < desired * 0.78 && type !== 'cleave') {
        // Активный кайт назад от ближников/опасной дистанции
        moveX = -dirX * 0.94 + perpX * 0.34;
        moveZ = -dirZ * 0.94 + perpZ * 0.34;
      } else {
        // Стрейф на оптимальной дистанции
        moveX = perpX * 0.85;
        moveZ = perpZ * 0.85;
      }

      const mLen = Math.hypot(moveX, moveZ) || 1;
      moveX /= mLen;
      moveZ /= mLen;
      [moveX, moveZ] = steerAroundWall(me, moveX, moveZ, state.walls);

      const spd = me.speed * getSpeedMult(me) * 0.92;
      me.vx = moveX * spd;
      me.vz = moveZ * spd;
      me.x += me.vx * DT;
      me.z += me.vz * DT;
      resolveWalls(me, state.walls, state.arenaHalf);

      // Решение об атаке / ульте
      if (me.hp <= 0 || !enemyVisible || me.silenceTimer > 0) continue;
      const newDist = Math.hypot(enemy.x - me.x, enemy.z - me.z);
      const canHit = los || type === 'lob';

      if (me.isSuperReady && (newDist <= me.range + 2 || me.id === 'senya' || me.id === 'fedya' || (me.id === 'arkasha' && newDist <= me.cfg.superStats.empRadius - 1.5) || (me.id === 'zurab' && newDist <= me.cfg.superStats.fissureLength - 1) || (me.id === 'mishanya' && newDist <= 19))) {
        const superAim = Math.atan2(enemy.x - me.x, enemy.z - me.z);
        if (me.id === 'mishanya' || me.id === 'zurab' || me.id === 'senya' || me.id === 'fedya' || me.id === 'arkasha' || me.id === 'zhora' || canHit) {
          castSuper(state, me, enemy, superAim);
          continue;
        }
      }

      if (newDist <= me.range + (type === 'cleave' ? 0.5 : 0) && me.ammo >= 1 && me.fireCooldown <= 0 && canHit) {
        const aimAngle = getAimAngle(me, enemy, type === 'lob');
        fireAttack(state, me, enemy, aimAngle, newDist);
      }
    }

    // 2. Зоны Феди
    for (let i = state.zones.length - 1; i >= 0; i--) {
      const z = state.zones[i];
      z.timer -= DT;
      z.tick += DT;
      if (z.tick >= 0.5) {
        z.tick = 0;
        for (const ent of state.fighters) {
          if (ent.hp <= 0) continue;
          if (Math.hypot(ent.x - z.x, ent.z - z.z) <= z.radius) {
            if (ent === z.owner) {
              ent.hp = Math.min(ent.maxHp, ent.hp + 225);
            } else {
              ent.slowTimer = Math.max(ent.slowTimer, 0.7);
              applyDamage(ent, 90, z.owner, 0);
            }
          }
        }
      }
      if (z.timer <= 0) state.zones.splice(i, 1);
    }

    // 3. Ловушки Жоры
    for (let i = state.traps.length - 1; i >= 0; i--) {
      const tr = state.traps[i];
      tr.timer -= DT;
      let triggered = false;
      for (const ent of state.fighters) {
        if (ent === tr.owner || ent.hp <= 0) continue;
        if (Math.hypot(ent.x - tr.x, ent.z - tr.z) <= tr.radius + FIGHTER_RADIUS) {
          applyDamage(ent, tr.damage, tr.owner, 0);
          ent.rootTimer = Math.max(ent.rootTimer, 2.0);
          ent.dashActive = false;
          triggered = true;
          break;
        }
      }
      if (triggered || tr.timer <= 0) state.traps.splice(i, 1);
    }

    // 4. Снаряды
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      const prevX = p.x;
      const prevZ = p.z;
      const step = p.speed * DT;
      p.x += p.dirX * step;
      p.z += p.dirZ * step;
      p.traveled += step;

      let remove = false;

      if (!p.isLob) {
        const hitWall = findHitWall(p.x, p.z, state.walls, p.radius * 0.4);
        const outOfBounds = Math.abs(p.x) > state.arenaHalf + 1.5 || Math.abs(p.z) > state.arenaHalf + 1.5;

        if ((hitWall || outOfBounds) && p.bouncesLeft > 0) {
          if (hitWall) {
            const hw = hitWall.w * 0.5 + p.radius * 0.5 + 0.08;
            const hd = hitWall.d * 0.5 + p.radius * 0.5 + 0.08;
            const dx = prevX - hitWall.x;
            const dz = prevZ - hitWall.z;
            if (hw - Math.abs(dx) < hd - Math.abs(dz)) {
              p.dirX = -p.dirX;
              p.x = hitWall.x + (dx >= 0 ? hw : -hw);
              p.z = prevZ;
            } else {
              p.dirZ = -p.dirZ;
              p.z = hitWall.z + (dz >= 0 ? hd : -hd);
              p.x = prevX;
            }
          } else {
            if (Math.abs(p.x) > state.arenaHalf + 1.5) p.dirX = -p.dirX;
            if (Math.abs(p.z) > state.arenaHalf + 1.5) p.dirZ = -p.dirZ;
            p.x = prevX;
            p.z = prevZ;
          }
          p.bouncesLeft--;
          p.damage = Math.round(p.damage * BRAWLERS.lyuska.superStats.bounceDamageMult);
          p.range += 12;
          continue;
        }

        if (hitWall || outOfBounds) {
          if (p.isRocket) {
            explode(state, prevX, prevZ, p.damage, p.owner, p.blastRadius);
          }
          state.projectiles.splice(i, 1);
          continue;
        }

        // Проверка столкновения с противником
        for (const target of state.fighters) {
          if (target === p.owner || target.hp <= 0) continue;
          if (Math.hypot(p.x - target.x, p.z - target.z) < FIGHTER_RADIUS + p.radius) {
            if (p.isRocket) {
              explode(state, p.x, p.z, p.damage, p.owner, p.blastRadius);
            } else {
              applyDamage(target, p.damage, p.owner, 1);
              if (p.isPoison) {
                const fs = BRAWLERS.fedya.superStats;
                target.poisonTicks = fs.poisonTicks;
                target.poisonDmg = Math.round(fs.poisonTickDamage * (p.owner ? p.owner.powerMult : 1));
                target.poisonInterval = 0;
              }
            }
            remove = true;
            break;
          }
        }
      }

      if (!remove && p.traveled >= p.range) {
        if (p.isRocket || p.isLob) {
          explode(state, p.x, p.z, p.damage, p.owner, p.blastRadius);
        }
        remove = true;
      }

      if (remove) state.projectiles.splice(i, 1);
    }
  }

  if (a.hp === b.hp) return rand() < 0.5 ? idA : idB;
  return a.hp > b.hp ? idA : idB;
}

// ---------------- СТАРЫЙ 1D-СИМУЛЯТОР (SIM_LEGACY=1) ----------------

function legacyEffectiveBurstDamage(b, dist) {
  const count = b.burstCount || 1;
  if (b.attackType === 'shotgun') {
    const factor = Math.max(0.2, Math.min(1, 1 - (dist / (b.bulletRange * 1.15)) * 0.75));
    return b.damage * count * factor;
  }
  if (b.attackType === 'triple') {
    const factor = Math.max(0.35, Math.min(1, 1 - (dist / (b.bulletRange * 1.25)) * 0.5));
    return b.damage * count * factor;
  }
  if (b.attackType === 'steam') {
    const factor = Math.max(0.4, Math.min(1, 1 - (dist / (b.bulletRange * 1.2)) * 0.45));
    return b.damage * count * factor;
  }
  if (b.attackType === 'poison') {
    const ps = b.superStats || {};
    return b.damage + (ps.poisonTicks || 0) * (ps.poisonTickDamage || 0) * 0.85;
  }
  return b.damage * count;
}

function simulateDuelLegacy(idA, idB) {
  const a = createFighter(idA, -18, 0, 1);
  const b = createFighter(idB, 18, 0, -1);
  let t = 0;

  while (t < MAX_SIM_TIME && a.hp > 0 && b.hp > 0) {
    t += DT;
    const dist = Math.abs(b.x - a.x);

    for (const [me, enemy] of [[a, b], [b, a]]) {
      const desired = me.cfg.attackType === 'cleave' ? me.range * 0.65
        : me.cfg.attackType === 'shotgun' ? me.range * 0.5
        : me.range * 0.8;
      const dir = enemy.x > me.x ? 1 : -1;
      if (dist > desired) me.x += dir * me.speed * DT * 0.85;
      else if (dist < desired * 0.6) me.x -= dir * me.speed * DT * 0.6;
    }

    const newDist = Math.abs(b.x - a.x);

    for (const [me, enemy] of [[a, b], [b, a]]) {
      if (me.fireCooldown > 0) me.fireCooldown -= DT;
      if (me.ammo < me.maxAmmo) {
        me.reloadTimer += DT;
        if (me.reloadTimer >= me.reloadTime) {
          me.reloadTimer -= me.reloadTime;
          me.ammo++;
        }
      }

      if (newDist <= me.range && me.ammo >= 1 && me.fireCooldown <= 0) {
        me.ammo--;
        me.fireCooldown = 0.22;
        const hitChance = me.cfg.attackType === 'lob' ? 0.72
          : me.cfg.attackType === 'rocket' ? 0.78
          : me.cfg.attackType === 'cleave' ? 0.92
          : 0.82;
        if (rand() < hitChance) {
          const base = legacyEffectiveBurstDamage({ ...me.cfg, damage: me.damage }, newDist);
          const dmg = base * (0.9 + rand() * 0.2);
          enemy.hp -= dmg;
          me.superPoints += 1;

          if (me.superPoints >= me.superReq) {
            me.superPoints = 0;
            const ss = me.cfg.superStats || {};
            const ultDmg = ss.damage || ss.dashDamage || ss.trapDamage || ss.empDamage || 0;
            if (me.id === 'fedya') {
              me.hp = Math.min(me.maxHp, me.hp + 900);
            } else if (me.id === 'senya') {
              me.hp = Math.min(me.maxHp, me.hp + 350);
              enemy.hp -= me.damage * 1.35 * 0.8;
            } else if (ultDmg > 0) {
              enemy.hp -= ultDmg * (me.id === 'kolyan' ? 2.1 : me.id === 'vasya' ? 2.0 : me.id === 'don' ? 1.5 : 0.9);
            }
          }
        }
      }
    }
  }

  if (a.hp === b.hp) return rand() < 0.5 ? idA : idB;
  return a.hp > b.hp ? idA : idB;
}

// ---------------- ПРОГОН И ВЫВОД ----------------

const wins = {};
const games = {};
const scenarioWins = {};
const scenarioGames = {};

for (const id of ids) {
  wins[id] = 0;
  games[id] = 0;
  scenarioWins[id] = {};
  scenarioGames[id] = {};
  for (const sc of activeScenarios) {
    scenarioWins[id][sc.id] = 0;
    scenarioGames[id][sc.id] = 0;
  }
}

let totalMatches = 0;
for (let i = 0; i < ids.length; i++) {
  for (let j = i + 1; j < ids.length; j++) {
    const idA = ids[i];
    const idB = ids[j];
    for (let m = 0; m < MATCHES_PER_PAIR; m++) {
      totalMatches++;
      if (USE_LEGACY) {
        const winner = simulateDuelLegacy(idA, idB);
        wins[winner]++;
        games[idA]++;
        games[idB]++;
      } else {
        const sc = activeScenarios[m % activeScenarios.length];
        // Меняем стороны поочерёдно для симметрии асимметричных стен
        const winner = (m % 2 === 0)
          ? simulateDuel2D(idA, idB, sc)
          : simulateDuel2D(idB, idA, sc);
        wins[winner]++;
        games[idA]++;
        games[idB]++;
        scenarioWins[winner][sc.id]++;
        scenarioGames[idA][sc.id]++;
        scenarioGames[idB][sc.id]++;
      }
    }
  }
}

const results = ids
  .map((id) => ({
    id,
    name: BRAWLERS[id].name,
    role: BRAWLERS[id].role,
    wins: wins[id],
    games: games[id],
    winrate: (wins[id] / games[id]) * 100
  }))
  .sort((a, b) => b.winrate - a.winrate);

if (USE_LEGACY) {
  console.log('='.repeat(64));
  console.log(`HOOD BRAWL — LEGACY 1D СИМУЛЯЦИЯ (LVL ${LEVEL}, ${totalMatches} матчей, ${results[0].games}/боец)`);
  console.log('='.repeat(64));
  console.log(`${'БОЕЦ'.padEnd(22)} | ${'КЛАСС'.padEnd(14)} | ${'ПОБЕДЫ'.padEnd(8)} | ВИНРЕЙТ`);
  console.log('-'.repeat(64));
  for (const r of results) {
    console.log(`${r.name.padEnd(22)} | ${r.role.padEnd(14)} | ${String(r.wins).padEnd(8)} | ${r.winrate.toFixed(1)}%`);
  }
  console.log('='.repeat(64));
} else {
  const headerCols = activeScenarios.map(s => s.id.toUpperCase().padStart(6)).join(' | ');
  const lineLen = 64 + activeScenarios.length * 9;
  console.log('='.repeat(lineLen));
  console.log(`HOOD BRAWL — 2D СИМУЛЯЦИЯ БАЛАНСА (LVL ${LEVEL}, ${totalMatches} матчей, ${results[0].games}/боец, seed=${SEED})`);
  console.log('='.repeat(lineLen));
  console.log(`${'БОЕЦ'.padEnd(20)} | ${'КЛАСС'.padEnd(12)} | ${'ПОБ/БОИ'.padEnd(10)} | ${'ОБЩИЙ'.padStart(6)} | ${headerCols}`);
  console.log('-'.repeat(lineLen));
  for (const r of results) {
    const scCols = activeScenarios.map(sc => {
      const wr = (scenarioWins[r.id][sc.id] / scenarioGames[r.id][sc.id]) * 100;
      return `${wr.toFixed(1)}%`.padStart(6);
    }).join(' | ');
    const ratio = `${r.wins}/${r.games}`;
    console.log(
      `${r.name.padEnd(20)} | ${r.role.padEnd(12)} | ${ratio.padEnd(10)} | ${`${r.winrate.toFixed(1)}%`.padStart(6)} | ${scCols}`
    );
  }
  console.log('='.repeat(lineLen));
  const outOfRange = results.filter(r => r.winrate < 46 || r.winrate > 54);
  const spread = (results[0].winrate - results[results.length - 1].winrate).toFixed(1);
  console.log(`Разброс: ${spread}% | В коридоре 46–54%: ${results.length - outOfRange.length}/10`);
}
