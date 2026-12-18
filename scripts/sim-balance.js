// Симуляция баланса 1v1 для Hood Brawl
// Использует единый источник правды: ../brawlers.config.js
const { BRAWLERS, getBrawlerStatsAtLevel } = require('../brawlers.config.js');

const MATCHES_PER_PAIR = Number(process.env.SIM_MATCHES) || 200; // 45 пар * 200 = 9000 (или 2000 при SIM_MATCHES=45)
const LEVEL = Number(process.env.SIM_LEVEL) || 1;
const DT = 0.05;
const MAX_SIM_TIME = 45;

const ids = Object.keys(BRAWLERS);

function effectiveBurstDamage(b, dist) {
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

function createFighter(id, x) {
  const cfg = BRAWLERS[id];
  const st = getBrawlerStatsAtLevel(id, LEVEL);
  return {
    id,
    cfg,
    hp: st.hp,
    maxHp: st.hp,
    damage: st.damage,
    speed: cfg.speed,
    range: cfg.bulletRange,
    reloadTime: cfg.reloadTime,
    ammo: cfg.maxAmmo || 3,
    maxAmmo: cfg.maxAmmo || 3,
    reloadTimer: 0,
    fireCooldown: 0,
    superPoints: 0,
    superReq: cfg.superRequirement,
    x
  };
}

function simulateDuel(idA, idB) {
  const a = createFighter(idA, -18);
  const b = createFighter(idB, 18);
  let t = 0;

  while (t < MAX_SIM_TIME && a.hp > 0 && b.hp > 0) {
    t += DT;
    const dist = Math.abs(b.x - a.x);

    // Движение к оптимальной дистанции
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
        if (Math.random() < hitChance) {
          const base = effectiveBurstDamage({ ...me.cfg, damage: me.damage }, newDist);
          const dmg = base * (0.9 + Math.random() * 0.2);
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

  if (a.hp === b.hp) return Math.random() < 0.5 ? idA : idB;
  return a.hp > b.hp ? idA : idB;
}

const wins = {};
const games = {};
for (const id of ids) {
  wins[id] = 0;
  games[id] = 0;
}

for (let i = 0; i < ids.length; i++) {
  for (let j = i + 1; j < ids.length; j++) {
    const idA = ids[i];
    const idB = ids[j];
    for (let m = 0; m < MATCHES_PER_PAIR; m++) {
      const winner = simulateDuel(idA, idB);
      wins[winner]++;
      games[idA]++;
      games[idB]++;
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

console.log('='.repeat(64));
console.log(`HOOD BRAWL — СИМУЛЯЦИЯ БАЛАНСА (LVL ${LEVEL}, ${results[0].games} боёв/боец)`);
console.log('='.repeat(64));
console.log(`${'БОЕЦ'.padEnd(22)} | ${'КЛАСС'.padEnd(14)} | ${'ПОБЕДЫ'.padEnd(8)} | ВИНРЕЙТ`);
console.log('-'.repeat(64));
for (const r of results) {
  console.log(
    `${r.name.padEnd(22)} | ${r.role.padEnd(14)} | ${String(r.wins).padEnd(8)} | ${r.winrate.toFixed(1)}%`
  );
}
console.log('='.repeat(64));
