import {
  DIFFICULTIES,
  ENEMY_TYPES,
  MAPS,
  MAX_TOWER_LEVEL,
  MODIFIER_POOL,
  TOWERS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  generateWaveDefinition
} from './data.js';

const TARGET_MODES = ['first', 'strong', 'last', 'close'];
const CRIT_MULTIPLIER = 1.75;

function distSq(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const l2 = distSq(x1, y1, x2, y2);
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}

export class GameEngine {
  constructor({ sound, callbacks }) {
    this.sound = sound;
    this.cb = callbacks || {};
    this.resetInternal();
  }

  resetInternal() {
    this.active = false;
    this.paused = false;
    this.roulettePaused = false;
    this.ended = false;
    this.speed = 1;
    this.autoWave = false;
    this.simTime = 0;

    this.map = MAPS[0];
    this.mode = DIFFICULTIES.normal;
    this.loadout = ['scout', 'sniper'];

    this.wave = 0;
    this.waveInProgress = false;
    this.waveClearDelay = 0;
    this.lives = 100;
    this.cash = 450;
    this.totalKills = 0;

    this.modifierCounts = {};
    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.beams = [];
    this.particles = [];
    this.hazards = [];
    this.floatingTexts = [];
    this.spawnQueue = [];

    this.nextId = 1;
    this.selectedTowerId = null;
    this.placingTowerId = null;
    this.hoveredEnemyId = null;
    this.pointerWorld = null;
    this.bossAlarmPlayedForWave = -1;
  }

  startNewMatch({ mapId, modeId, loadout }) {
    this.resetInternal();
    this.map = MAPS.find((m) => m.id === mapId) || MAPS[0];
    this.mode = DIFFICULTIES[modeId] || DIFFICULTIES.normal;
    this.loadout = loadout.slice(0, 6);
    this.lives = this.mode.lives;
    this.cash = this.mode.startCash;
    this.active = true;
    this._precomputePath();
    this._emitHud();
    this._emitSave();
  }

  loadFromSnapshot(snap) {
    this.resetInternal();
    this.map = MAPS.find((m) => m.id === snap.mapId) || MAPS[0];
    this.mode = DIFFICULTIES[snap.modeId] || DIFFICULTIES.normal;
    this.loadout = Array.isArray(snap.loadout) && snap.loadout.length ? snap.loadout.slice(0, 6) : ['scout', 'sniper'];
    this.wave = Math.max(0, Math.min(this.mode.waves, snap.wave || 0));
    this.lives = Math.max(1, snap.lives || this.mode.lives);
    this.cash = Math.max(0, Math.floor(snap.cash ?? this.mode.startCash));
    this.totalKills = snap.totalKills || 0;
    this.speed = snap.speed === 2 ? 2 : 1;
    this.autoWave = Boolean(snap.autoWave);
    this.modifierCounts = { ...(snap.modifierCounts || {}) };

    this.towers = (snap.towers || []).map((t) => ({
      id: this.nextId++,
      typeId: t.typeId,
      x: t.x,
      y: t.y,
      tier: Math.max(0, Math.min(MAX_TOWER_LEVEL, t.tier || 0)),
      angle: t.angle || 0,
      cooldown: 0,
      targetMode: TARGET_MODES.includes(t.targetMode) ? t.targetMode : 'first',
      totalDamage: t.totalDamage || 0,
      kills: t.kills || 0,
      totalSpent: t.totalSpent || (TOWERS[t.typeId]?.placeCost || 150),
      damageEvents: [],
      rangeDebuffTimer: 0,
      recoil: 0,
      muzzleFlash: 0,
      spinAngle: 0
    }));

    this.active = true;
    this._precomputePath();
    this._emitHud();
  }

  exportSnapshot() {
    if (!this.active || this.ended) return null;
    // If mid-wave when exiting, save the wave before this one so resuming replays the wave cleanly
    const safeWave = this.waveInProgress ? Math.max(0, this.wave - 1) : this.wave;
    return {
      mapId: this.map.id,
      modeId: this.mode.id,
      wave: safeWave,
      lives: this.lives,
      cash: Math.floor(this.cash),
      totalKills: this.totalKills,
      speed: this.speed,
      autoWave: this.autoWave,
      loadout: this.loadout.slice(),
      modifierCounts: { ...this.modifierCounts },
      towers: this.towers.map((t) => ({
        typeId: t.typeId,
        x: t.x,
        y: t.y,
        tier: t.tier,
        angle: t.angle,
        targetMode: t.targetMode,
        totalDamage: Math.round(t.totalDamage),
        kills: t.kills,
        totalSpent: Math.round(t.totalSpent)
      })),
      savedAt: Date.now()
    };
  }

  _precomputePath() {
    const pts = this.map.waypoints;
    this.pathSegments = [];
    this.totalPathLength = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      this.pathSegments.push({ a, b, len, startDist: this.totalPathLength });
      this.totalPathLength += len;
    }
  }

  getPointAtDistance(d) {
    if (d <= 0) return { x: this.map.waypoints[0].x, y: this.map.waypoints[0].y, angle: 0 };
    for (const seg of this.pathSegments) {
      if (d <= seg.startDist + seg.len) {
        const t = (d - seg.startDist) / seg.len;
        return {
          x: seg.a.x + (seg.b.x - seg.a.x) * t,
          y: seg.a.y + (seg.b.y - seg.a.y) * t,
          angle: Math.atan2(seg.b.y - seg.a.y, seg.b.x - seg.a.x)
        };
      }
    }
    const last = this.map.waypoints[this.map.waypoints.length - 1];
    return { x: last.x, y: last.y, angle: 0 };
  }

  getModifiers() {
    const net = {
      attackSpeed: 0,
      attackRange: 0,
      attackDamage: 0,
      enemySpeed: 0,
      cashPerKill: 0,
      upgradeCost: 0,
      enemyHp: 0,
      critChance: 0
    };
    for (const [id, count] of Object.entries(this.modifierCounts)) {
      if (!count) continue;
      const def = MODIFIER_POOL.find((m) => m.id === id);
      if (def && def.stat in net) {
        net[def.stat] += def.delta * count;
      }
    }
    return {
      net,
      attackSpeedMult: Math.max(0.25, 1 + net.attackSpeed),
      attackRangeMult: Math.max(0.35, 1 + net.attackRange),
      attackDamageMult: Math.max(0.3, 1 + net.attackDamage),
      enemySpeedMult: Math.max(0.5, 1 + net.enemySpeed),
      cashPerKillMult: Math.max(0.3, 1 + net.cashPerKill),
      upgradeCostMult: Math.max(0.35, 1 + net.upgradeCost),
      enemyHpMult: Math.max(0.5, 1 + net.enemyHp),
      critChance: Math.max(0, Math.min(0.85, net.critChance))
    };
  }

  getUpgradeCost(tower) {
    const def = TOWERS[tower.typeId];
    if (!def || tower.tier >= MAX_TOWER_LEVEL) return null;
    const baseCost = def.tiers[tower.tier + 1].upgradeCost;
    const mods = this.getModifiers();
    return Math.max(10, Math.round(baseCost * mods.upgradeCostMult));
  }

  getTowerStats(tower) {
    const def = TOWERS[tower.typeId];
    const tierDef = def.tiers[tower.tier];
    const mods = this.getModifiers();

    const debuffMult = tower.rangeDebuffTimer > 0 ? 0.75 : 1;
    const damage = tierDef.damage * mods.attackDamageMult;
    const range = tierDef.range * mods.attackRangeMult * debuffMult;
    const fireRate = tierDef.fireRate * mods.attackSpeedMult;
    const attackInterval = 1 / fireRate;
    const critMult = 1 + mods.critChance * (CRIT_MULTIPLIER - 1);

    let theoDps = damage * fireRate * critMult;
    if (tower.typeId === 'pyro' && tierDef.burnDps) {
      theoDps += tierDef.burnDps * mods.attackDamageMult * Math.min(tierDef.burnMaxStacks, 3);
    }

    // Actual rolling 3-second DPS
    const cutoff = this.simTime - 3.0;
    let recentDmg = 0;
    for (let i = tower.damageEvents.length - 1; i >= 0; i--) {
      if (tower.damageEvents[i].t >= cutoff) {
        recentDmg += tower.damageEvents[i].dmg;
      } else {
        break;
      }
    }
    const windowSpan = Math.min(3.0, Math.max(0.5, this.simTime));
    const actualDps = recentDmg / windowSpan;

    return {
      damage,
      range,
      fireRate,
      attackInterval,
      critChance: mods.critChance,
      armorPierce: tierDef.armorPierce || 0,
      camoDetect: Boolean(tierDef.camoDetect),
      theoreticalDps: theoDps,
      actualDps,
      totalDamage: tower.totalDamage,
      kills: tower.kills,
      totalSpent: tower.totalSpent,
      rangeDebuffed: tower.rangeDebuffTimer > 0,
      tierDef,
      mods
    };
  }

  canPlaceTower(x, y) {
    if (x < 26 || x > WORLD_WIDTH - 26 || y < 26 || y > WORLD_HEIGHT - 26) return false;
    const minPathDist = this.map.pathWidth * 0.5 + 17;
    for (const seg of this.pathSegments) {
      if (pointToSegmentDist(x, y, seg.a.x, seg.a.y, seg.b.x, seg.b.y) < minPathDist) {
        return false;
      }
    }
    for (const t of this.towers) {
      if (Math.hypot(x - t.x, y - t.y) < 34) return false;
    }
    for (const s of this.map.scenery) {
      if (Math.hypot(x - s.x, y - s.y) < s.r + 16) return false;
    }
    return true;
  }

  placeTower(typeId, x, y) {
    const def = TOWERS[typeId];
    if (!def) return false;
    if (this.cash < def.placeCost) return false;
    if (!this.canPlaceTower(x, y)) return false;

    this.cash -= def.placeCost;
    const tower = {
      id: this.nextId++,
      typeId,
      x,
      y,
      tier: 0,
      angle: -Math.PI / 2,
      cooldown: 0,
      targetMode: 'first',
      totalDamage: 0,
      kills: 0,
      totalSpent: def.placeCost,
      damageEvents: [],
      rangeDebuffTimer: 0,
      recoil: 0,
      muzzleFlash: 0,
      spinAngle: 0
    };
    this.towers.push(tower);
    this.selectedTowerId = tower.id;
    this.placingTowerId = null;
    this.sound.playCoinChime(true);
    this._spawnParticles(x, y, def.color, 12, 85);
    this._emitHud();
    return true;
  }

  upgradeSelectedTower() {
    const tower = this.getSelectedTower();
    if (!tower || tower.tier >= MAX_TOWER_LEVEL) return false;
    const cost = this.getUpgradeCost(tower);
    if (cost === null || this.cash < cost) return false;

    this.cash -= cost;
    tower.tier += 1;
    tower.totalSpent += cost;
    const def = TOWERS[tower.typeId];
    this.sound.playCoinChime(true);
    this._spawnParticles(tower.x, tower.y, def.accent, 18, 120);
    this._addFloatingText(tower.x, tower.y - 22, `LV ${tower.tier}!`, '#fde68a');
    this._emitHud();
    return true;
  }

  sellSelectedTower() {
    const idx = this.towers.findIndex((t) => t.id === this.selectedTowerId);
    if (idx === -1) return false;
    const tower = this.towers[idx];
    const refund = Math.round(tower.totalSpent * 0.7);
    this.cash += refund;
    this.towers.splice(idx, 1);
    this.selectedTowerId = null;
    this.sound.playCoinChime(false);
    this._addFloatingText(tower.x, tower.y - 14, `+$${refund}`, '#86efac');
    this._emitHud();
    return true;
  }

  cycleSelectedTargetMode() {
    const tower = this.getSelectedTower();
    if (!tower) return;
    const idx = TARGET_MODES.indexOf(tower.targetMode);
    tower.targetMode = TARGET_MODES[(idx + 1) % TARGET_MODES.length];
    this._emitHud();
  }

  getSelectedTower() {
    return this.towers.find((t) => t.id === this.selectedTowerId) || null;
  }

  findTowerAt(x, y) {
    for (let i = this.towers.length - 1; i >= 0; i--) {
      if (Math.hypot(x - this.towers[i].x, y - this.towers[i].y) <= 22) {
        return this.towers[i];
      }
    }
    return null;
  }

  findEnemyAt(x, y) {
    let best = null;
    let bestDist = Infinity;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(x - e.x, y - e.y);
      if (d <= e.radius + 12 && d < bestDist) {
        best = e;
        bestDist = d;
      }
    }
    return best;
  }

  startNextWave() {
    if (!this.active || this.ended || this.waveInProgress || this.roulettePaused) return;
    if (this.wave >= this.mode.waves) return;

    this.wave += 1;
    this.waveInProgress = true;
    this.bossAlarmPlayedForWave = -1;

    const waveDef = generateWaveDefinition(this.mode.id, this.wave);
    this.currentWaveClearBonus = waveDef.clearBonus;
    this.spawnQueue = [];

    for (const grp of waveDef.groups) {
      const startDelay = grp.delay || 0;
      for (let i = 0; i < grp.count; i++) {
        this.spawnQueue.push({
          time: startDelay + i * grp.interval,
          type: grp.type,
          hpMult: grp.hpMult
        });
      }
    }
    this.spawnQueue.sort((a, b) => a.time - b.time);
    this.waveElapsed = 0;
    this._emitHud();
  }

  _spawnEnemy(typeId, hpMult, startDistance = 0) {
    const def = ENEMY_TYPES[typeId];
    if (!def) return null;
    const mods = this.getModifiers();
    const maxHp = Math.round(def.hp * hpMult * mods.enemyHpMult);
    const pt = this.getPointAtDistance(startDistance);

    const enemy = {
      id: this.nextId++,
      typeId,
      name: def.name,
      maxHp,
      hp: maxHp,
      baseSpeed: def.speed,
      armor: def.armor || 0,
      reward: def.reward,
      damage: def.damage,
      radius: def.radius,
      color: def.color,
      outline: def.outline,
      traits: def.traits || [],
      isBoss: Boolean(def.isBoss),
      camo: Boolean(def.camo),
      burnSlowImmune: Boolean(def.burnSlowImmune),
      regenPerSec: def.regenPerSec || 0,
      splitInto: def.splitInto || null,
      splitCount: def.splitCount || 0,
      rangeDebuffRadius: def.rangeDebuffRadius || 0,
      rangeDebuffInterval: def.rangeDebuffInterval || 0,
      rangeDebuffCooldown: 1.5,
      summonType: def.summonType || null,
      summonInterval: def.summonInterval || 0,
      summonCount: def.summonCount || 0,
      summonCooldown: 3.0,
      distance: startDistance,
      x: pt.x,
      y: pt.y,
      angle: pt.angle,
      slowFactor: 0,
      slowTimer: 0,
      freezeTimer: 0,
      stunTimer: 0,
      ccImmunityTimer: 0,
      burnStacks: [],
      dead: false,
      hitFlash: 0
    };

    this.enemies.push(enemy);
    if (enemy.isBoss && this.bossAlarmPlayedForWave !== this.wave) {
      this.bossAlarmPlayedForWave = this.wave;
      this.sound.playBossAlarm();
    }
    return enemy;
  }

  update(rawDt) {
    if (!this.active || this.paused || this.roulettePaused || this.ended) return;

    const dt = Math.min(0.05, rawDt) * this.speed;
    this.simTime += dt;

    // 1. Spawn enemies
    if (this.waveInProgress) {
      this.waveElapsed += dt;
      while (this.spawnQueue.length > 0 && this.spawnQueue[0].time <= this.waveElapsed) {
        const item = this.spawnQueue.shift();
        this._spawnEnemy(item.type, item.hpMult, 0);
      }
    }

    // 2. Update enemies
    const mods = this.getModifiers();
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.dead) {
        this.enemies.splice(i, 1);
        continue;
      }

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 6);

      // Regeneration
      if (e.regenPerSec > 0 && e.hp < e.maxHp) {
        e.hp = Math.min(e.maxHp, e.hp + e.regenPerSec * dt);
      }

      // Burn DoT stacks
      if (e.burnStacks.length > 0) {
        for (let b = e.burnStacks.length - 1; b >= 0; b--) {
          const stack = e.burnStacks[b];
          stack.remaining -= dt;
          const burnTick = stack.dps * dt;
          this._applyDamage(e, burnTick, stack.tower, stack.armorPierce, false);
          if (stack.remaining <= 0) e.burnStacks.splice(b, 1);
        }
        if (e.dead) {
          this.enemies.splice(i, 1);
          continue;
        }
      }

      // Timers
      if (e.ccImmunityTimer > 0) {
        e.ccImmunityTimer = Math.max(0, e.ccImmunityTimer - dt);
      }
      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
        if (e.slowTimer <= 0) e.slowFactor = 0;
      }
      if (e.freezeTimer > 0) {
        e.freezeTimer = Math.max(0, e.freezeTimer - dt);
        if (e.freezeTimer === 0) e.ccImmunityTimer = Math.max(e.ccImmunityTimer, 1.1);
      }
      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        if (e.stunTimer === 0) e.ccImmunityTimer = Math.max(e.ccImmunityTimer, 1.1);
      }

      // Acid Spitter range debuff aura
      if (e.rangeDebuffRadius > 0) {
        e.rangeDebuffCooldown -= dt;
        if (e.rangeDebuffCooldown <= 0) {
          e.rangeDebuffCooldown = e.rangeDebuffInterval;
          let hitAny = false;
          for (const t of this.towers) {
            if (Math.hypot(t.x - e.x, t.y - e.y) <= e.rangeDebuffRadius) {
              t.rangeDebuffTimer = 3.5;
              hitAny = true;
            }
          }
          if (hitAny) {
            this.beams.push({
              kind: 'ring',
              x: e.x,
              y: e.y,
              radius: e.rangeDebuffRadius,
              color: '#a3e635',
              life: 0.45,
              maxLife: 0.45
            });
          }
        }
      }

      // Boss Summoner
      if (e.summonType && e.summonInterval > 0) {
        e.summonCooldown -= dt;
        if (e.summonCooldown <= 0) {
          e.summonCooldown = e.summonInterval;
          for (let s = 0; s < e.summonCount; s++) {
            const offset = Math.max(0, e.distance - 20 + (s - 0.5) * 24);
            this._spawnEnemy(e.summonType, this.mode.hpScale * (1 + this.wave * 0.08), offset);
          }
          this._spawnParticles(e.x, e.y, e.outline, 14, 90);
        }
      }

      // Movement
      const immobilized = e.freezeTimer > 0 || e.stunTimer > 0;
      if (!immobilized) {
        const burnSlow = e.burnStacks.length > 0 && !e.burnSlowImmune ? 0.12 : 0;
        const totalSlow = Math.min(0.55, Math.max(e.slowFactor, burnSlow));
        const speed = e.baseSpeed * mods.enemySpeedMult * (1 - totalSlow);
        e.distance += speed * dt;
        const pt = this.getPointAtDistance(e.distance);
        e.x = pt.x;
        e.y = pt.y;
        e.angle = pt.angle;

        if (e.distance >= this.totalPathLength) {
          this.lives = Math.max(0, this.lives - e.damage);
          e.dead = true;
          this.enemies.splice(i, 1);
          this._emitHud();
          if (this.lives <= 0) {
            this._finishMatch(false);
            return;
          }
        }
      }
    }

    // 3. Update napalm hazards
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      h.life -= dt;
      h.tickTimer -= dt;
      if (h.tickTimer <= 0) {
        h.tickTimer = 0.25;
        for (const e of this.enemies) {
          if (!e.dead && Math.hypot(e.x - h.x, e.y - h.y) <= h.radius + e.radius) {
            this._applyDamage(e, h.dps * 0.25, h.tower, 0.5, false);
          }
        }
      }
      if (h.life <= 0) this.hazards.splice(i, 1);
    }

    // 4. Update towers
    for (const t of this.towers) {
      if (t.rangeDebuffTimer > 0) t.rangeDebuffTimer = Math.max(0, t.rangeDebuffTimer - dt);
      if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 8);
      if (t.muzzleFlash > 0) t.muzzleFlash = Math.max(0, t.muzzleFlash - dt * 12);

      // Prune old DPS events
      const cutoff = this.simTime - 3.2;
      while (t.damageEvents.length > 0 && t.damageEvents[0].t < cutoff) {
        t.damageEvents.shift();
      }

      const stats = this.getTowerStats(t);
      t.cooldown -= dt;
      const target = this._acquireTarget(t, stats.range, stats.camoDetect);
      if (target) {
        t.angle = Math.atan2(target.y - t.y, target.x - t.x);
        if (t.typeId === 'turret') t.spinAngle += dt * 16;
        if (t.cooldown <= 0) {
          t.cooldown = 1 / stats.fireRate;
          this._fireTower(t, target, stats);
        }
      }
    }

    // 5. Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;

      if (p.kind === 'mortar') {
        p.progress += dt / p.flightTime;
        p.x = p.startX + (p.targetX - p.startX) * p.progress;
        p.y = p.startY + (p.targetY - p.startY) * p.progress;
        p.arcZ = Math.sin(Math.min(1, p.progress) * Math.PI) * 54;
        if (p.progress >= 1) {
          this._detonateMortar(p);
          this.projectiles.splice(i, 1);
        }
      } else {
        // Homing or linear projectile (frost shard)
        if (p.target && !p.target.dead) {
          p.targetX = p.target.x;
          p.targetY = p.target.y;
        }
        const dx = p.targetX - p.x;
        const dy = p.targetY - p.y;
        const d = Math.hypot(dx, dy);
        const step = p.speed * dt;
        if (d <= step + 8 || p.life <= 0) {
          this._hitFrostProjectile(p);
          this.projectiles.splice(i, 1);
        } else {
          p.x += (dx / d) * step;
          p.y += (dy / d) * step;
          p.angle = Math.atan2(dy, dx);
        }
      }
    }

    // 6. Update beams, particles, floating texts
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 28 * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }

    // 7. Check Wave Clear
    if (this.waveInProgress && this.spawnQueue.length === 0 && this.enemies.length === 0) {
      this._onWaveCleared();
    } else if (!this.waveInProgress && this.autoWave && this.wave < this.mode.waves) {
      this.waveClearDelay -= dt;
      if (this.waveClearDelay <= 0) {
        this.startNextWave();
      }
    }
  }

  _acquireTarget(tower, range, camoDetect) {
    const r2 = range * range;
    let best = null;
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.camo && !camoDetect) continue;
      const d2 = distSq(tower.x, tower.y, e.x, e.y);
      if (d2 > r2) continue;

      if (!best) {
        best = e;
        continue;
      }
      if (tower.targetMode === 'first' && e.distance > best.distance) best = e;
      else if (tower.targetMode === 'last' && e.distance < best.distance) best = e;
      else if (tower.targetMode === 'strong' && e.hp > best.hp) best = e;
      else if (tower.targetMode === 'close' && d2 < distSq(tower.x, tower.y, best.x, best.y)) best = e;
    }
    return best;
  }

  _rollCrit(damage, critChance) {
    const isCrit = critChance > 0 && Math.random() < critChance;
    return { amount: isCrit ? damage * CRIT_MULTIPLIER : damage, isCrit };
  }

  _fireTower(tower, target, stats) {
    const tier = stats.tierDef;
    tower.recoil = 1;
    tower.muzzleFlash = 1;
    const muzzleX = tower.x + Math.cos(tower.angle) * 18;
    const muzzleY = tower.y + Math.sin(tower.angle) * 18;

    if (tower.typeId === 'scout' || tower.typeId === 'turret') {
      const { amount, isCrit } = this._rollCrit(stats.damage, stats.critChance);
      this._applyDamage(target, amount, tower, stats.armorPierce, isCrit);
      this.beams.push({
        kind: 'tracer',
        x1: muzzleX,
        y1: muzzleY,
        x2: target.x + (Math.random() - 0.5) * 6,
        y2: target.y + (Math.random() - 0.5) * 6,
        color: tower.typeId === 'turret' ? (tier.heatGlow ? '#fde047' : '#fb923c') : '#7dd3fc',
        width: tower.typeId === 'turret' ? 2.4 : 1.8,
        life: 0.08,
        maxLife: 0.08
      });
      this.sound.playGunfire(tower.typeId === 'turret');
    } else if (tower.typeId === 'sniper') {
      const { amount, isCrit } = this._rollCrit(stats.damage, stats.critChance);
      this._applyDamage(target, amount, tower, stats.armorPierce, isCrit);
      this.beams.push({
        kind: 'tracer',
        x1: muzzleX,
        y1: muzzleY,
        x2: target.x,
        y2: target.y,
        color: tower.tier >= 3 ? '#4ade80' : '#bbf7d0',
        width: 2.8,
        life: 0.16,
        maxLife: 0.16
      });
      this._spawnParticles(target.x, target.y, '#86efac', 7, 110);
      this.sound.playSniper(false);
    } else if (tower.typeId === 'frost') {
      this.projectiles.push({
        kind: 'frost',
        tower,
        tier,
        stats,
        target,
        x: muzzleX,
        y: muzzleY,
        targetX: target.x,
        targetY: target.y,
        speed: 440,
        angle: tower.angle,
        life: 1.5
      });
      this.sound.playFrost();
    } else if (tower.typeId === 'mortar') {
      const dist = Math.hypot(target.x - tower.x, target.y - tower.y);
      this.projectiles.push({
        kind: 'mortar',
        tower,
        tier,
        stats,
        startX: muzzleX,
        startY: muzzleY,
        x: muzzleX,
        y: muzzleY,
        targetX: target.x,
        targetY: target.y,
        progress: 0,
        flightTime: Math.max(0.35, Math.min(0.75, dist / 380)),
        arcZ: 0,
        life: 2.0
      });
      this._spawnParticles(muzzleX, muzzleY, '#fbbf24', 6, 65);
    } else if (tower.typeId === 'pyro') {
      const cone = tier.coneAngle || 0.5;
      const flameColor = tier.blueFlame ? '#38bdf8' : '#f97316';
      const coreColor = tier.blueFlame ? '#e0f2fe' : '#fde047';
      // Flame particles
      for (let k = 0; k < 5; k++) {
        const spread = tower.angle + (Math.random() - 0.5) * cone;
        const spd = 120 + Math.random() * 140;
        this.particles.push({
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(spread) * spd,
          vy: Math.sin(spread) * spd,
          r: 4 + Math.random() * 4,
          color: Math.random() > 0.45 ? flameColor : coreColor,
          life: 0.32,
          maxLife: 0.32
        });
      }
      // Hit all enemies in cone
      const burnDps = tier.burnDps * stats.mods.attackDamageMult;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = Math.hypot(e.x - tower.x, e.y - tower.y);
        if (d > stats.range + e.radius) continue;
        const angToE = Math.atan2(e.y - tower.y, e.x - tower.x);
        let diff = angToE - tower.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (Math.abs(diff) <= cone * 0.6) {
          const { amount, isCrit } = this._rollCrit(stats.damage, stats.critChance);
          this._applyDamage(e, amount, tower, stats.armorPierce, isCrit);
          // Apply stacking burn
          if (e.burnStacks.length < tier.burnMaxStacks) {
            e.burnStacks.push({
              dps: burnDps,
              remaining: tier.burnDuration,
              tower,
              armorPierce: stats.armorPierce
            });
          } else {
            // Refresh oldest stack
            e.burnStacks[0].remaining = tier.burnDuration;
            e.burnStacks[0].dps = Math.max(e.burnStacks[0].dps, burnDps);
          }
        }
      }
      this.sound.playFlame();
    } else if (tower.typeId === 'tesla') {
      const hitSet = new Set();
      let current = target;
      let prevX = tower.x;
      let prevY = tower.y;
      const chainPoints = [{ x: prevX, y: prevY }];

      for (let hop = 0; hop < tier.chainCount && current; hop++) {
        hitSet.add(current.id);
        chainPoints.push({ x: current.x, y: current.y });
        const { amount, isCrit } = this._rollCrit(stats.damage * Math.pow(0.88, hop), stats.critChance);
        this._applyDamage(current, amount, tower, stats.armorPierce, isCrit);
        if (
          tier.stunDuration > 0 &&
          current.ccImmunityTimer <= 0 &&
          current.stunTimer <= 0 &&
          current.freezeTimer <= 0
        ) {
          current.stunTimer = current.isBoss ? tier.stunDuration * 0.25 : tier.stunDuration;
        }

        // Find next nearest enemy
        let next = null;
        let bestD = tier.chainRange;
        for (const cand of this.enemies) {
          if (cand.dead || hitSet.has(cand.id)) continue;
          const d = Math.hypot(cand.x - current.x, cand.y - current.y);
          if (d <= bestD) {
            bestD = d;
            next = cand;
          }
        }
        current = next;
      }

      this.beams.push({
        kind: 'lightning',
        points: chainPoints,
        color: tower.tier >= 2 ? '#e879f9' : '#c084fc',
        life: 0.16,
        maxLife: 0.16
      });
      this.sound.playTesla();
    } else if (tower.typeId === 'railgunner') {
      const dirX = Math.cos(tower.angle);
      const dirY = Math.sin(tower.angle);
      const beamLen = stats.range + 60;
      const endX = tower.x + dirX * beamLen;
      const endY = tower.y + dirY * beamLen;

      // Find all enemies intersecting beam line, sorted by distance from tower
      const hits = [];
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dLine = pointToSegmentDist(e.x, e.y, tower.x, tower.y, endX, endY);
        if (dLine <= e.radius + (tier.beamWidth || 6)) {
          hits.push({ e, d: Math.hypot(e.x - tower.x, e.y - tower.y) });
        }
      }
      hits.sort((a, b) => a.d - b.d);

      const maxPierce = tier.pierceCount || 3;
      const { amount, isCrit } = this._rollCrit(stats.damage, stats.critChance);
      for (let k = 0; k < Math.min(maxPierce, hits.length); k++) {
        this._applyDamage(hits[k].e, amount, tower, stats.armorPierce, isCrit);
        this._spawnParticles(hits[k].e.x, hits[k].e.y, '#818cf8', 10, 140);
      }

      this.beams.push({
        kind: 'rail',
        x1: muzzleX,
        y1: muzzleY,
        x2: endX,
        y2: endY,
        width: tier.beamWidth || 6,
        color: '#6366f1',
        core: '#e0f2fe',
        life: 0.28,
        maxLife: 0.28
      });
      this.sound.playSniper(true);
    }
  }

  _hitFrostProjectile(p) {
    const { tower, tier, stats } = p;
    const tx = p.target && !p.target.dead ? p.target.x : p.targetX;
    const ty = p.target && !p.target.dead ? p.target.y : p.targetY;

    if (tier.freezeBurstRadius > 0) {
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (Math.hypot(e.x - tx, e.y - ty) <= tier.freezeBurstRadius + e.radius) {
          const { amount, isCrit } = this._rollCrit(stats.damage, stats.critChance);
          this._applyDamage(e, amount, tower, stats.armorPierce, isCrit);
          e.slowFactor = Math.max(e.slowFactor, tier.slowAmount);
          e.slowTimer = Math.max(e.slowTimer, tier.slowDuration);
          if (
            tier.freezeDuration > 0 &&
            e.ccImmunityTimer <= 0 &&
            e.freezeTimer <= 0 &&
            e.stunTimer <= 0
          ) {
            const fDur = e.isBoss ? tier.freezeDuration * 0.25 : tier.freezeDuration;
            e.freezeTimer = fDur;
          }
        }
      }
      this.beams.push({
        kind: 'ring',
        x: tx,
        y: ty,
        radius: tier.freezeBurstRadius,
        color: '#67e8f9',
        life: 0.28,
        maxLife: 0.28
      });
    } else if (p.target && !p.target.dead) {
      const { amount, isCrit } = this._rollCrit(stats.damage, stats.critChance);
      this._applyDamage(p.target, amount, tower, stats.armorPierce, isCrit);
      p.target.slowFactor = Math.max(p.target.slowFactor, tier.slowAmount);
      p.target.slowTimer = Math.max(p.target.slowTimer, tier.slowDuration);
    }
    this._spawnParticles(tx, ty, '#67e8f9', 9, 95);
  }

  _detonateMortar(p) {
    const { tower, tier, stats } = p;
    const r = tier.splashRadius;
    this.sound.playExplosion();
    this._applySplash(p.targetX, p.targetY, r, stats.damage, tower, stats);

    // Cluster submunitions
    if (tier.clusterCount > 0) {
      for (let c = 0; c < tier.clusterCount; c++) {
        const ang = (c / tier.clusterCount) * Math.PI * 2 + Math.random() * 0.5;
        const cx = p.targetX + Math.cos(ang) * (r * 0.6);
        const cy = p.targetY + Math.sin(ang) * (r * 0.6);
        this._applySplash(cx, cy, r * 0.5, stats.damage * 0.42, tower, stats);
      }
    }

    // Napalm ground hazard
    if (tier.napalmDps > 0) {
      this.hazards.push({
        x: p.targetX,
        y: p.targetY,
        radius: r * 0.72,
        dps: tier.napalmDps * stats.mods.attackDamageMult,
        life: tier.napalmDuration,
        maxLife: tier.napalmDuration,
        tickTimer: 0.1,
        tower
      });
    }
  }

  _applySplash(x, y, radius, baseDamage, tower, stats) {
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d <= radius + e.radius) {
        const falloff = 1 - Math.min(0.45, (d / (radius + e.radius)) * 0.45);
        const { amount, isCrit } = this._rollCrit(baseDamage * falloff, stats.critChance);
        this._applyDamage(e, amount, tower, stats.armorPierce, isCrit);
      }
    }
    this.beams.push({
      kind: 'ring',
      x,
      y,
      radius,
      color: '#f59e0b',
      life: 0.3,
      maxLife: 0.3
    });
    this._spawnParticles(x, y, '#fb923c', 14, 130);
  }

  _applyDamage(enemy, rawDamage, tower, armorPierce = 0, isCrit = false) {
    if (enemy.dead || rawDamage <= 0) return;
    const effectiveArmor = enemy.armor * (1 - Math.max(0, Math.min(1, armorPierce)));
    const dealt = Math.max(1, rawDamage * (1 - effectiveArmor));
    const clamped = Math.min(enemy.hp, dealt);
    enemy.hp -= clamped;
    enemy.hitFlash = 1;

    if (tower) {
      tower.totalDamage += clamped;
      tower.damageEvents.push({ t: this.simTime, dmg: clamped });
    }

    if (isCrit && clamped >= 25) {
      this._addFloatingText(enemy.x, enemy.y - enemy.radius - 4, `${Math.round(clamped)}!`, '#fde047');
    }

    if (enemy.hp <= 0) {
      enemy.dead = true;
      this.totalKills += 1;
      if (tower) tower.kills += 1;

      const mods = this.getModifiers();
      const killCash = Math.max(1, Math.round(enemy.reward * mods.cashPerKillMult));
      this.cash += killCash;
      this.sound.playCoinChime(enemy.isBoss);
      this._spawnParticles(enemy.x, enemy.y, enemy.color, enemy.isBoss ? 28 : 10, enemy.isBoss ? 170 : 90);
      this._addFloatingText(enemy.x, enemy.y - 10, `+$${killCash}`, '#86efac');

      // Splitters spawn children on death
      if (enemy.splitInto && enemy.splitCount > 0) {
        for (let s = 0; s < enemy.splitCount; s++) {
          const offset = Math.max(0, enemy.distance + (s - 0.5) * 16);
          this._spawnEnemy(enemy.splitInto, this.mode.hpScale * (1 + this.wave * 0.1), offset);
        }
      }
      this._emitHud();
    }
  }

  _onWaveCleared() {
    this.waveInProgress = false;
    this.cash += this.currentWaveClearBonus || 75;
    this.sound.playCoinChime(true);
    this._addFloatingText(WORLD_WIDTH * 0.5, 95, `WAVE ${this.wave} CLEAR! +$${this.currentWaveClearBonus}`, '#7dd3fc');
    this._emitHud();

    // Victory check
    if (this.wave >= this.mode.waves) {
      this._finishMatch(true);
      return;
    }

    // Auto-save at end of every wave
    this._emitSave();

    // 5-Wave Stacking Modifier Roulette!
    if (this.wave % 5 === 0) {
      this.roulettePaused = true;
      const chosen = MODIFIER_POOL[Math.floor(Math.random() * MODIFIER_POOL.length)];
      if (this.cb.onTriggerRoulette) {
        this.cb.onTriggerRoulette(chosen, () => {
          this.modifierCounts[chosen.id] = (this.modifierCounts[chosen.id] || 0) + 1;
          this.roulettePaused = false;
          this.waveClearDelay = 1.6;
          this._emitHud();
          this._emitSave();
        });
      } else {
        this.modifierCounts[chosen.id] = (this.modifierCounts[chosen.id] || 0) + 1;
        this.roulettePaused = false;
      }
    } else {
      this.waveClearDelay = 1.8;
    }
  }

  _finishMatch(victory) {
    this.ended = true;
    this.active = false;
    const baseReward = Math.round(
      this.mode.rewardMin + Math.random() * (this.mode.rewardMax - this.mode.rewardMin)
    );
    const wavesCompleted = victory ? this.mode.waves : Math.max(0, this.wave - (this.waveInProgress ? 1 : 0));
    const coinsEarned = victory
      ? baseReward
      : Math.floor((wavesCompleted / this.mode.waves) * baseReward);

    if (this.cb.onMatchEnd) {
      this.cb.onMatchEnd({
        victory,
        modeName: this.mode.name,
        wavesCleared: wavesCompleted,
        totalWaves: this.mode.waves,
        kills: this.totalKills,
        coinsEarned
      });
    }
  }

  getActiveBoss() {
    for (const e of this.enemies) {
      if (!e.dead && e.isBoss) return e;
    }
    return null;
  }

  _spawnParticles(x, y, color, count, speed) {
    if (this.particles.length > 260) return;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2 + Math.random() * 3,
        color,
        life: 0.28 + Math.random() * 0.25,
        maxLife: 0.53
      });
    }
  }

  _addFloatingText(x, y, text, color) {
    if (this.floatingTexts.length > 45) this.floatingTexts.shift();
    this.floatingTexts.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  _emitHud() {
    if (this.cb.onHudUpdate) this.cb.onHudUpdate();
  }

  _emitSave() {
    if (this.cb.onAutoSave) this.cb.onAutoSave(this.exportSnapshot());
  }
}
