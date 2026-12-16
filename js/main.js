import {
  DIFFICULTIES,
  DIFFICULTY_LIST,
  MAPS,
  MAX_LOADOUT_SLOTS,
  MAX_TOWER_LEVEL,
  MODIFIER_POOL,
  TOWERS,
  TOWER_LIST
} from './data.js';
import { GameEngine } from './gameEngine.js';
import { GameRenderer, drawMapPreview } from './renderer.js';
import { SoundEngine } from './soundEngine.js';
import {
  clearSavedMatch,
  loadProfile,
  loadSavedMatch,
  saveActiveMatch,
  saveProfile
} from './storage.js';
import { getTowerTierIconSVG } from './towerIcons.js';

// ==================== STATE & INSTANCES ====================
let profile = loadProfile();
const sound = new SoundEngine({ muted: profile.muted, volume: profile.volume });

let selectedMapId = MAPS[0].id;
let selectedModeId = 'normal';
let lastMatchConfig = { mapId: MAPS[0].id, modeId: 'normal' };
let toastTimer = null;
let lastFrameTime = 0;
let uiSyncAccum = 0;
let pinnedMobileEnemyId = null;

// ==================== DOM REFERENCES ====================
const $ = (id) => document.getElementById(id);

const menuScreen = $('menu-screen');
const gameScreen = $('game-screen');
const canvas = $('game-canvas');
const renderer = new GameRenderer(canvas);

const engine = new GameEngine({
  sound,
  callbacks: {
    onHudUpdate: () => updateGameHud(),
    onAutoSave: (snap) => {
      if (snap) saveActiveMatch(snap);
    },
    onTriggerRoulette: (chosen, onComplete) => runModifierRoulette(chosen, onComplete),
    onMatchEnd: (result) => handleMatchEnd(result)
  }
});

// ==================== SERVICE WORKER (PWA) ====================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// ==================== AUTO-SAVE ON TAB HIDE / EXIT ====================
function persistActiveMatchIfRunning() {
  if (engine.active && !engine.ended) {
    const snap = engine.exportSnapshot();
    if (snap) saveActiveMatch(snap);
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    persistActiveMatchIfRunning();
  }
});
window.addEventListener('pagehide', persistActiveMatchIfRunning);
window.addEventListener('beforeunload', persistActiveMatchIfRunning);

// ==================== HELPERS ====================
function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
}

function fmtNum(n) {
  return Math.round(n).toLocaleString();
}

function syncAudioControls() {
  const icon = profile.muted ? '🔇' : profile.volume < 0.4 ? '🔉' : '🔊';
  $('menu-audio-btn').textContent = icon;
  $('game-audio-btn').textContent = icon;
  $('menu-volume-slider').value = String(profile.volume);
}

function toggleMute() {
  profile.muted = !profile.muted;
  sound.setMuted(profile.muted);
  if (!profile.muted) {
    sound.playCoinChime(false);
  }
  saveProfile(profile);
  syncAudioControls();
}

// ==================== MAIN MENU RENDERING ====================
function renderMenu() {
  $('menu-coins').textContent = fmtNum(profile.coins);
  syncAudioControls();

  // Resume Saved Match button
  const saved = loadSavedMatch();
  const resumeBtn = $('btn-resume-match');
  if (saved) {
    const map = MAPS.find((m) => m.id === saved.mapId) || MAPS[0];
    const mode = DIFFICULTIES[saved.modeId] || DIFFICULTIES.normal;
    $('resume-match-meta').textContent = `${map.name} • ${mode.name} • Wave ${saved.wave} / ${mode.waves}`;
    resumeBtn.classList.remove('hidden');
  } else {
    resumeBtn.classList.add('hidden');
  }

  // Loadout validation
  const canDeploy = profile.loadout.length > 0;
  $('btn-new-game').disabled = !canDeploy;
  $('loadout-warning').classList.toggle('hidden', canDeploy);
  $('loadout-count').textContent = `${profile.loadout.length} / ${MAX_LOADOUT_SLOTS}`;

  // 6-Slot Loadout Bar
  const loadoutEl = $('loadout-slots');
  loadoutEl.innerHTML = '';
  for (let i = 0; i < MAX_LOADOUT_SLOTS; i++) {
    const towerId = profile.loadout[i];
    const slot = document.createElement('div');
    slot.className = `loadout-slot${towerId ? ' filled' : ''}`;
    if (towerId) {
      const t = TOWERS[towerId];
      slot.innerHTML = `
        <span class="slot-num">${i + 1}</span>
        <span class="slot-remove">✕</span>
        <div class="slot-icon">${getTowerTierIconSVG(towerId, 0)}</div>
        <span class="slot-name">${t.name}</span>
      `;
      slot.title = `Remove ${t.name} from loadout`;
      slot.addEventListener('click', () => {
        profile.loadout.splice(i, 1);
        saveProfile(profile);
        renderMenu();
      });
    } else {
      slot.innerHTML = `
        <span class="slot-num">${i + 1}</span>
        <span class="slot-empty-text">Empty Slot</span>
      `;
    }
    loadoutEl.appendChild(slot);
  }

  // Armory Grid (Shop + Inventory)
  const armoryEl = $('armory-grid');
  armoryEl.innerHTML = '';
  for (const t of TOWER_LIST) {
    const owned = profile.ownedTowers.includes(t.id);
    const equipped = profile.loadout.includes(t.id);
    const base = t.tiers[0];

    const card = document.createElement('div');
    card.className = `tower-card${equipped ? ' equipped' : ''}${owned ? '' : ' locked'}`;
    card.innerHTML = `
      <div class="tower-card-top">
        <div class="tower-card-icon">${getTowerTierIconSVG(t.id, 0)}</div>
        <div class="tower-card-meta">
          <div class="tower-card-title">
            <h3>${t.name}</h3>
            <span class="role-tag">${t.starter ? 'Starter' : t.role}</span>
          </div>
          <p class="tower-card-desc">${t.desc}</p>
        </div>
      </div>
      <div class="tower-stats-mini">
        <div><span>COST</span>$${t.placeCost}</div>
        <div><span>DMG</span>${base.damage}</div>
        <div><span>RANGE</span>${base.range}</div>
      </div>
      <div class="tower-card-actions"></div>
    `;

    const actions = card.querySelector('.tower-card-actions');
    if (!owned) {
      const buyBtn = document.createElement('button');
      buyBtn.className = 'card-btn card-btn-buy';
      buyBtn.disabled = profile.coins < t.shopCost;
      buyBtn.textContent = `Buy • ${fmtNum(t.shopCost)} Coins`;
      buyBtn.addEventListener('click', () => {
        if (profile.coins < t.shopCost) return;
        profile.coins -= t.shopCost;
        profile.ownedTowers.push(t.id);
        if (profile.loadout.length < MAX_LOADOUT_SLOTS) {
          profile.loadout.push(t.id);
        }
        saveProfile(profile);
        sound.playCoinChime(true);
        showToast(`Unlocked ${t.name}!`);
        renderMenu();
      });
      actions.appendChild(buyBtn);
    } else {
      const equipBtn = document.createElement('button');
      if (equipped) {
        equipBtn.className = 'card-btn card-btn-unequip';
        equipBtn.textContent = '✓ Equipped (Remove)';
        equipBtn.addEventListener('click', () => {
          profile.loadout = profile.loadout.filter((id) => id !== t.id);
          saveProfile(profile);
          renderMenu();
        });
      } else {
        equipBtn.className = 'card-btn card-btn-equip';
        equipBtn.disabled = profile.loadout.length >= MAX_LOADOUT_SLOTS;
        equipBtn.textContent =
          profile.loadout.length >= MAX_LOADOUT_SLOTS ? 'Loadout Full (6/6)' : '+ Equip to Loadout';
        equipBtn.addEventListener('click', () => {
          if (profile.loadout.length >= MAX_LOADOUT_SLOTS) return;
          profile.loadout.push(t.id);
          saveProfile(profile);
          renderMenu();
        });
      }
      actions.appendChild(equipBtn);

      // Recycle button for non-starter towers (keeps Scout & Sniper safe)
      if (!t.starter) {
        const refund = Math.round(t.shopCost * 0.75);
        const sellBtn = document.createElement('button');
        sellBtn.className = 'card-btn card-btn-sell';
        sellBtn.title = `Recycle for ${fmtNum(refund)} Coins`;
        sellBtn.textContent = `♻ +${fmtNum(refund)}`;
        sellBtn.addEventListener('click', () => {
          profile.ownedTowers = profile.ownedTowers.filter((id) => id !== t.id);
          profile.loadout = profile.loadout.filter((id) => id !== t.id);
          profile.coins += refund;
          saveProfile(profile);
          sound.playCoinChime(false);
          showToast(`Recycled ${t.name} for +${fmtNum(refund)} Coins`);
          renderMenu();
        });
        actions.appendChild(sellBtn);
      }
    }

    armoryEl.appendChild(card);
  }
}

// ==================== NEW GAME SETUP MODAL ====================
function openSetupModal() {
  if (profile.loadout.length === 0) {
    showToast('Equip at least 1 tower first!');
    return;
  }
  const hasSaved = Boolean(loadSavedMatch());
  $('setup-overwrite-note').classList.toggle('hidden', !hasSaved);
  renderSetupSelectors();
  $('setup-modal').classList.remove('hidden');
}

function renderSetupSelectors() {
  const mapGrid = $('map-selector-grid');
  mapGrid.innerHTML = '';
  for (const map of MAPS) {
    const card = document.createElement('div');
    card.className = `select-card${selectedMapId === map.id ? ' selected' : ''}`;
    card.innerHTML = `
      <canvas class="map-preview-canvas" width="240" height="110"></canvas>
      <h4>${map.name}</h4>
      <p>${map.subtitle}</p>
    `;
    drawMapPreview(card.querySelector('canvas'), map);
    card.addEventListener('click', () => {
      selectedMapId = map.id;
      renderSetupSelectors();
    });
    mapGrid.appendChild(card);
  }

  const diffGrid = $('difficulty-selector-grid');
  diffGrid.innerHTML = '';
  for (const d of DIFFICULTY_LIST) {
    const card = document.createElement('div');
    card.className = `select-card${selectedModeId === d.id ? ' selected' : ''}`;
    card.innerHTML = `
      <h4 style="color:${d.color}">${d.name}</h4>
      <p>${d.summary}</p>
      <div class="diff-meta">
        <span>${d.waves} Waves</span>
        <span style="color:#fde68a">${fmtNum(d.rewardMin)}–${fmtNum(d.rewardMax)} Coins</span>
      </div>
    `;
    card.addEventListener('click', () => {
      selectedModeId = d.id;
      renderSetupSelectors();
    });
    diffGrid.appendChild(card);
  }
}

// ==================== SCREEN TRANSITIONS ====================
function enterGameScreen() {
  menuScreen.classList.remove('active');
  gameScreen.classList.add('active');
  $('setup-modal').classList.add('hidden');
  $('pause-overlay').classList.add('hidden');
  $('result-modal').classList.add('hidden');
  renderer.resize();
  renderGameDeck();
  updateGameHud();
}

function returnToMenu() {
  persistActiveMatchIfRunning();
  engine.active = false;
  engine.paused = false;
  pinnedMobileEnemyId = null;
  $('enemy-tooltip').classList.add('hidden');
  $('pause-overlay').classList.add('hidden');
  $('result-modal').classList.add('hidden');
  gameScreen.classList.remove('active');
  menuScreen.classList.add('active');
  renderMenu();
}

// ==================== GAMEPLAY HUD & WIDGETS ====================
function renderGameDeck() {
  const deck = $('game-deck');
  deck.innerHTML = '';
  for (let i = 0; i < MAX_LOADOUT_SLOTS; i++) {
    const typeId = engine.loadout[i];
    const btn = document.createElement('button');
    if (!typeId || !TOWERS[typeId]) {
      btn.className = 'deck-btn empty';
      btn.disabled = true;
      btn.innerHTML = `<span class="deck-name">—</span>`;
    } else {
      const t = TOWERS[typeId];
      const unaffordable = engine.cash < t.placeCost;
      const selected = engine.placingTowerId === typeId;
      btn.className = `deck-btn${selected ? ' selected' : ''}${unaffordable ? ' unaffordable' : ''}`;
      btn.innerHTML = `
        <div class="deck-icon">${getTowerTierIconSVG(typeId, 0)}</div>
        <span class="deck-name">${t.name}</span>
        <span class="deck-cost">$${t.placeCost}</span>
      `;
      btn.addEventListener('click', () => {
        if (engine.placingTowerId === typeId) {
          engine.placingTowerId = null;
        } else {
          if (engine.cash < t.placeCost) {
            showToast(`Need $${t.placeCost} to place ${t.name}`);
            return;
          }
          engine.placingTowerId = typeId;
          engine.selectedTowerId = null;
        }
        updateGameHud();
      });
    }
    deck.appendChild(btn);
  }
}

function updateModifiersStrip() {
  const container = $('hud-modifiers');
  const entries = Object.entries(engine.modifierCounts).filter(([, count]) => count > 0);
  if (entries.length === 0) {
    container.classList.add('hidden');
    container.innerHTML = '';
    return;
  }
  container.classList.remove('hidden');
  container.innerHTML = entries
    .map(([id, count]) => {
      const def = MODIFIER_POOL.find((m) => m.id === id);
      if (!def) return '';
      const totalPct = Math.round(def.delta * count * 100);
      const sign = totalPct > 0 ? '+' : '';
      return `<span class="mod-badge ${def.type}">${def.icon} ${def.label} ${sign}${totalPct}%</span>`;
    })
    .join('');
}

function updateBossBar() {
  const boss = engine.getActiveBoss();
  const box = $('boss-bar-container');
  if (!boss) {
    box.classList.add('hidden');
    return;
  }
  box.classList.remove('hidden');
  $('boss-name').textContent = boss.name.toUpperCase();
  $('boss-traits').textContent = boss.traits.join(' • ');
  const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
  $('boss-bar-fill').style.width = `${pct.toFixed(1)}%`;
  $('boss-hp-text').textContent = `${fmtNum(Math.ceil(boss.hp))} / ${fmtNum(boss.maxHp)}`;
}

function updateSelectedTowerUI() {
  const tower = engine.getSelectedTower();
  const inspector = $('tower-inspector');
  const dpsWidget = $('dps-widget');

  if (!tower) {
    inspector.classList.add('hidden');
    dpsWidget.classList.add('hidden');
    return;
  }

  const def = TOWERS[tower.typeId];
  const stats = engine.getTowerStats(tower);
  const nextCost = engine.getUpgradeCost(tower);

  // Inspector Panel
  inspector.classList.remove('hidden');
  $('inspector-icon').innerHTML = getTowerTierIconSVG(tower.typeId, tower.tier);
  $('inspector-name').textContent = def.name;
  $('inspector-level').textContent = `Lv ${tower.tier} / ${MAX_TOWER_LEVEL}`;
  $('inspector-tier-name').textContent = stats.tierDef.name;

  const modeLabel = tower.targetMode.charAt(0).toUpperCase() + tower.targetMode.slice(1);
  $('btn-target-mode').textContent = `Target: ${modeLabel}`;
  $('btn-sell-tower').textContent = `Sell ($${Math.round(tower.totalSpent * 0.7)})`;

  const upgBtn = $('btn-upgrade-tower');
  if (tower.tier >= MAX_TOWER_LEVEL || nextCost === null) {
    upgBtn.disabled = true;
    $('upgrade-next-icon').innerHTML = getTowerTierIconSVG(tower.typeId, MAX_TOWER_LEVEL);
    $('upgrade-next-name').textContent = 'MAX LEVEL';
    $('upgrade-next-desc').textContent = 'Final tier unlocked';
    $('upgrade-cost').textContent = 'MAX';
  } else {
    const nextTier = def.tiers[tower.tier + 1];
    upgBtn.disabled = engine.cash < nextCost;
    $('upgrade-next-icon').innerHTML = getTowerTierIconSVG(tower.typeId, tower.tier + 1);
    $('upgrade-next-name').textContent = `Lv ${tower.tier + 1}: ${nextTier.name}`;
    $('upgrade-next-desc').textContent = nextTier.desc;
    $('upgrade-cost').textContent = `$${nextCost}`;
  }

  // Edge-of-Screen Tower DPS Counter Widget
  dpsWidget.classList.remove('hidden');
  $('dps-tower-name').textContent = def.name.toUpperCase();
  $('dps-tower-tier').textContent = `LV ${tower.tier}`;
  $('dps-theoretical').textContent = stats.theoreticalDps.toFixed(1);
  $('dps-actual').textContent = stats.actualDps.toFixed(1);
  $('dps-total-dmg').textContent = fmtNum(stats.totalDamage);
  $('dps-kills').textContent = String(stats.kills);

  const dmgClass = stats.mods.attackDamageMult > 1 ? 'mod-up' : '';
  const spdClass = stats.mods.attackSpeedMult > 1 ? 'mod-up' : '';
  const rngClass = stats.rangeDebuffed || stats.mods.attackRangeMult < 1 ? 'mod-down' : '';
  const critClass = stats.critChance > 0 ? 'mod-up' : '';

  $('dps-stats-list').innerHTML = `
    <div class="dps-stat-line"><span>Damage</span><strong class="${dmgClass}">${stats.damage.toFixed(1)}</strong></div>
    <div class="dps-stat-line"><span>Fire Rate</span><strong class="${spdClass}">${stats.attackInterval.toFixed(2)}s</strong></div>
    <div class="dps-stat-line"><span>Range</span><strong class="${rngClass}">${Math.round(stats.range)}${stats.rangeDebuffed ? ' (Acid!)' : ''}</strong></div>
    <div class="dps-stat-line"><span>Crit Chance</span><strong class="${critClass}">${Math.round(stats.critChance * 100)}%</strong></div>
    <div class="dps-stat-line"><span>Armor Pierce</span><strong>${Math.round(stats.armorPierce * 100)}%</strong></div>
    <div class="dps-stat-line"><span>Camo Vision</span><strong>${stats.camoDetect ? 'YES' : 'NO'}</strong></div>
    <div class="dps-stat-line"><span>Total Spent</span><strong>$${fmtNum(stats.totalSpent)}</strong></div>
  `;
}

function updateGameHud() {
  if (!engine.active && !engine.ended) return;
  $('hud-lives').textContent = String(engine.lives);
  $('hud-cash').textContent = fmtNum(engine.cash);
  $('hud-wave').textContent = `W ${engine.wave} / ${engine.mode.waves}`;
  $('hud-mode-badge').textContent = engine.mode.name.toUpperCase();
  $('hud-mode-badge').style.color = engine.mode.color;

  $('btn-speed').textContent = `${engine.speed}x`;
  $('btn-speed').classList.toggle('active', engine.speed === 2);

  $('btn-autowave').textContent = `Auto: ${engine.autoWave ? 'ON' : 'OFF'}`;
  $('btn-autowave').classList.toggle('active', engine.autoWave);

  // Wave button
  const waveBtn = $('btn-next-wave');
  if (engine.waveInProgress) {
    waveBtn.disabled = true;
    $('btn-wave-label').textContent = `WAVE ${engine.wave}`;
    $('btn-wave-sub').textContent = `${engine.enemies.length + engine.spawnQueue.length} left`;
  } else if (engine.wave >= engine.mode.waves) {
    waveBtn.disabled = true;
    $('btn-wave-label').textContent = 'COMPLETE';
    $('btn-wave-sub').textContent = '';
  } else {
    waveBtn.disabled = false;
    $('btn-wave-label').textContent = `WAVE ${engine.wave + 1}`;
    $('btn-wave-sub').textContent = 'Tap to start';
  }

  // Placement banner
  const placeBanner = $('placement-banner');
  if (engine.placingTowerId) {
    const t = TOWERS[engine.placingTowerId];
    $('placement-text').textContent = `Tap valid ground to place ${t.name} ($${t.placeCost})`;
    placeBanner.classList.remove('hidden');
  } else {
    placeBanner.classList.add('hidden');
  }

  renderGameDeck();
  updateModifiersStrip();
  updateBossBar();
  updateSelectedTowerUI();
}

// ==================== ENEMY INSPECTION TOOLTIP ====================
function updateEnemyTooltip() {
  const tooltip = $('enemy-tooltip');
  let targetEnemy = null;

  if (engine.hoveredEnemyId) {
    targetEnemy = engine.enemies.find((e) => e.id === engine.hoveredEnemyId && !e.dead) || null;
  }
  if (!targetEnemy && pinnedMobileEnemyId) {
    targetEnemy = engine.enemies.find((e) => e.id === pinnedMobileEnemyId && !e.dead) || null;
    if (!targetEnemy) pinnedMobileEnemyId = null;
  }

  if (!targetEnemy || !engine.active) {
    tooltip.classList.add('hidden');
    return;
  }

  tooltip.classList.remove('hidden');
  $('tooltip-name').textContent = targetEnemy.name;
  $('tooltip-hp').textContent = `${fmtNum(Math.ceil(targetEnemy.hp))} / ${fmtNum(targetEnemy.maxHp)}`;
  const pct = Math.max(0, Math.min(100, (targetEnemy.hp / targetEnemy.maxHp) * 100));
  $('tooltip-bar-fill').style.width = `${pct.toFixed(1)}%`;

  const traits = targetEnemy.traits.slice();
  if (targetEnemy.armor > 0) traits.push(`Armor ${Math.round(targetEnemy.armor * 100)}%`);
  if (targetEnemy.burnStacks.length > 0) traits.push(`Burn x${targetEnemy.burnStacks.length}`);
  if (targetEnemy.freezeTimer > 0) traits.push('Frozen');
  else if (targetEnemy.slowTimer > 0) traits.push('Chilled');

  $('tooltip-traits').innerHTML =
    traits.length > 0
      ? traits.map((tr) => `<span class="trait-chip">${tr}</span>`).join('')
      : '<span class="trait-chip">Standard</span>';

  const screenPos = renderer.worldToScreen(targetEnemy.x, targetEnemy.y);
  const clampedX = Math.max(12, Math.min(window.innerWidth - 210, screenPos.x - 90));
  const clampedY = Math.max(60, screenPos.y - 88);
  tooltip.style.left = `${clampedX}px`;
  tooltip.style.top = `${clampedY}px`;
}

// ==================== 5-WAVE MODIFIER ROULETTE ====================
function runModifierRoulette(chosen, onComplete) {
  const overlay = $('roulette-overlay');
  const slot = $('roulette-slot');
  const iconEl = $('roulette-icon');
  const textEl = $('roulette-text');
  const descEl = $('roulette-desc');

  overlay.classList.remove('hidden');
  slot.classList.remove('buff', 'debuff');
  descEl.textContent = 'Rolling permanent stacking modifier...';

  let step = 0;
  const totalSteps = 16;

  function tick() {
    if (step < totalSteps) {
      const sample = MODIFIER_POOL[step % MODIFIER_POOL.length];
      iconEl.textContent = sample.icon;
      textEl.textContent = sample.title;
      sound.playRouletteTick(step);
      step += 1;
      setTimeout(tick, 55 + step * 10);
    } else {
      iconEl.textContent = chosen.icon;
      textEl.textContent = chosen.title;
      descEl.textContent = chosen.desc;
      slot.classList.add(chosen.type);
      sound.playRouletteLock(chosen.type === 'buff');
      setTimeout(() => {
        overlay.classList.add('hidden');
        onComplete();
      }, 1550);
    }
  }
  tick();
}

// ==================== MATCH END ====================
function handleMatchEnd(result) {
  clearSavedMatch();
  profile.coins += result.coinsEarned;
  saveProfile(profile);

  const banner = $('result-banner');
  banner.textContent = result.victory ? 'VICTORY' : 'DEFEAT';
  banner.className = `result-banner ${result.victory ? 'victory' : 'defeat'}`;
  $('result-title').textContent = result.victory ? 'Sector Secured!' : 'Base Overrun';
  $('result-mode').textContent = result.modeName;
  $('result-waves').textContent = `${result.wavesCleared} / ${result.totalWaves}`;
  $('result-kills').textContent = fmtNum(result.kills);
  $('result-coins').textContent = `+${fmtNum(result.coinsEarned)} Coins`;
  $('result-modal').classList.remove('hidden');
  sound.playRouletteLock(result.victory);
}

// ==================== CANVAS POINTER & TOUCH INPUT ====================
canvas.addEventListener('pointermove', (ev) => {
  if (!engine.active) return;
  const pt = renderer.screenToWorld(ev.clientX, ev.clientY);
  engine.pointerWorld = pt;
  const enemy = engine.findEnemyAt(pt.x, pt.y);
  engine.hoveredEnemyId = enemy ? enemy.id : null;
});

canvas.addEventListener('pointerleave', () => {
  engine.hoveredEnemyId = null;
});

canvas.addEventListener('pointerdown', (ev) => {
  if (!engine.active || engine.paused || engine.roulettePaused) return;
  sound.unlock();
  const pt = renderer.screenToWorld(ev.clientX, ev.clientY);
  engine.pointerWorld = pt;

  // 1. If placing a tower
  if (engine.placingTowerId) {
    const ok = engine.placeTower(engine.placingTowerId, pt.x, pt.y);
    if (!ok) {
      showToast('Invalid placement spot (avoid road & obstacles)');
    }
    return;
  }

  // 2. Check placed tower selection
  const tower = engine.findTowerAt(pt.x, pt.y);
  if (tower) {
    engine.selectedTowerId = tower.id;
    pinnedMobileEnemyId = null;
    updateGameHud();
    return;
  }

  // 3. Check enemy tap inspection (mobile & desktop)
  const enemy = engine.findEnemyAt(pt.x, pt.y);
  if (enemy) {
    pinnedMobileEnemyId = enemy.id;
    engine.hoveredEnemyId = enemy.id;
    engine.selectedTowerId = null;
    updateGameHud();
    updateEnemyTooltip();
    return;
  }

  // 4. Clicked empty ground -> deselect
  engine.selectedTowerId = null;
  pinnedMobileEnemyId = null;
  updateGameHud();
});

// ==================== BUTTON EVENT WIRING ====================
$('menu-audio-btn').addEventListener('click', toggleMute);
$('game-audio-btn').addEventListener('click', toggleMute);

$('menu-volume-slider').addEventListener('input', (ev) => {
  const val = parseFloat(ev.target.value);
  profile.volume = val;
  if (val > 0 && profile.muted) profile.muted = false;
  sound.setVolume(val);
  sound.setMuted(profile.muted);
  saveProfile(profile);
  syncAudioControls();
});

$('btn-new-game').addEventListener('click', openSetupModal);
$('btn-close-setup').addEventListener('click', () => $('setup-modal').classList.add('hidden'));
$('btn-cancel-setup').addEventListener('click', () => $('setup-modal').classList.add('hidden'));

$('btn-start-match').addEventListener('click', () => {
  sound.unlock();
  clearSavedMatch();
  lastMatchConfig = { mapId: selectedMapId, modeId: selectedModeId };
  engine.startNewMatch({
    mapId: selectedMapId,
    modeId: selectedModeId,
    loadout: profile.loadout
  });
  enterGameScreen();
});

$('btn-resume-match').addEventListener('click', () => {
  sound.unlock();
  const saved = loadSavedMatch();
  if (!saved) return;
  lastMatchConfig = { mapId: saved.mapId, modeId: saved.modeId };
  engine.loadFromSnapshot(saved);
  enterGameScreen();
  showToast(`Resumed at Wave ${engine.wave} / ${engine.mode.waves}`);
});

$('btn-speed').addEventListener('click', () => {
  engine.speed = engine.speed === 1 ? 2 : 1;
  updateGameHud();
});

$('btn-autowave').addEventListener('click', () => {
  engine.autoWave = !engine.autoWave;
  if (engine.autoWave && !engine.waveInProgress) engine.waveClearDelay = 0.6;
  updateGameHud();
});

$('btn-pause').addEventListener('click', () => {
  engine.paused = !engine.paused;
  $('pause-overlay').classList.toggle('hidden', !engine.paused);
});

$('btn-resume-pause').addEventListener('click', () => {
  engine.paused = false;
  $('pause-overlay').classList.add('hidden');
});

$('btn-save-exit').addEventListener('click', returnToMenu);
$('btn-exit-menu').addEventListener('click', returnToMenu);

$('btn-next-wave').addEventListener('click', () => {
  sound.unlock();
  engine.startNextWave();
});

$('btn-cancel-place').addEventListener('click', () => {
  engine.placingTowerId = null;
  updateGameHud();
});

$('btn-target-mode').addEventListener('click', () => engine.cycleSelectedTargetMode());
$('btn-upgrade-tower').addEventListener('click', () => engine.upgradeSelectedTower());
$('btn-sell-tower').addEventListener('click', () => engine.sellSelectedTower());
$('btn-close-inspector').addEventListener('click', () => {
  engine.selectedTowerId = null;
  updateGameHud();
});

$('btn-play-again').addEventListener('click', () => {
  engine.startNewMatch({
    mapId: lastMatchConfig.mapId,
    modeId: lastMatchConfig.modeId,
    loadout: profile.loadout
  });
  enterGameScreen();
});

$('btn-result-menu').addEventListener('click', returnToMenu);

window.addEventListener('resize', () => {
  if (gameScreen.classList.contains('active')) {
    renderer.resize();
  }
});

// ==================== MAIN ANIMATION LOOP ====================
function loop(ts) {
  if (!lastFrameTime) lastFrameTime = ts;
  const dt = Math.min(0.05, (ts - lastFrameTime) / 1000);
  lastFrameTime = ts;

  if (engine.active) {
    engine.update(dt);
    renderer.render(engine);

    uiSyncAccum += dt;
    if (uiSyncAccum >= 0.1) {
      uiSyncAccum = 0;
      updateBossBar();
      updateEnemyTooltip();
      if (engine.selectedTowerId) {
        updateSelectedTowerUI();
      }
      if (engine.waveInProgress) {
        $('btn-wave-sub').textContent = `${engine.enemies.length + engine.spawnQueue.length} left`;
      }
    }
  }

  requestAnimationFrame(loop);
}

// Boot
renderMenu();
requestAnimationFrame(loop);
