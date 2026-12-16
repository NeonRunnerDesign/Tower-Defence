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

function getSpecialStatRows(towerId, tierDef, dmgMult = 1) {
  const rows = [];
  if (towerId === 'frost') {
    rows.push({
      label: 'Slow',
      value: `${Math.round((tierDef.slowAmount || 0) * 100)}% (${tierDef.slowDuration}s)`
    });
    rows.push({
      label: 'Freeze AoE',
      value:
        tierDef.freezeBurstRadius > 0
          ? `${tierDef.freezeBurstRadius}px (${tierDef.freezeDuration}s)`
          : '—'
    });
  } else if (towerId === 'mortar') {
    rows.push({ label: 'Splash', value: `${tierDef.splashRadius}px` });
    rows.push({
      label: 'Clusters',
      value: tierDef.clusterCount > 0 ? `${tierDef.clusterCount} bombs` : '—'
    });
    rows.push({
      label: 'Napalm DoT',
      value:
        tierDef.napalmDps > 0
          ? `${(tierDef.napalmDps * dmgMult).toFixed(1)}/s (${tierDef.napalmDuration}s)`
          : '—'
    });
  } else if (towerId === 'pyro') {
    rows.push({
      label: 'Burn DoT',
      value: `${(tierDef.burnDps * dmgMult).toFixed(1)}/s ×${tierDef.burnMaxStacks}`
    });
    rows.push({
      label: 'Max Burn/s',
      value: `${(tierDef.burnDps * dmgMult * tierDef.burnMaxStacks).toFixed(1)}/s (${tierDef.burnDuration}s)`
    });
    rows.push({
      label: 'Flame Cone',
      value: `${Math.round(((tierDef.coneAngle || 0.45) * 180) / Math.PI)}°${tierDef.blueFlame ? ' Plasma' : ''}`
    });
  } else if (towerId === 'tesla') {
    rows.push({
      label: 'Chain',
      value: `${tierDef.chainCount} (${tierDef.chainRange}px)`
    });
    rows.push({
      label: 'Stun',
      value: tierDef.stunDuration > 0 ? `${tierDef.stunDuration}s` : '—'
    });
  } else if (towerId === 'turret') {
    rows.push({
      label: 'Barrels',
      value: `${tierDef.barrelCount || 1}x${tierDef.heatGlow ? ' Thermal' : ''}`
    });
  } else if (towerId === 'railgunner') {
    rows.push({ label: 'Pierce', value: `${tierDef.pierceCount} targets` });
    rows.push({ label: 'Beam Width', value: `${tierDef.beamWidth}px` });
  }
  return rows;
}

function getTowerSignatureText(towerId, base) {
  if (towerId === 'pyro') return `🔥 Burn: ${base.burnDps}/s ×${base.burnMaxStacks} (${base.burnDuration}s)`;
  if (towerId === 'mortar') return `💥 Splash: ${base.splashRadius}px → Clusters & Napalm`;
  if (towerId === 'frost') return `❄ Slow: ${Math.round(base.slowAmount * 100)}% → AoE Freeze`;
  if (towerId === 'tesla') return `⚡ Chain: ${base.chainCount} targets (${base.chainRange}px) → Stun`;
  if (towerId === 'railgunner') return `💠 Pierce: ${base.pierceCount} targets • ${Math.round(base.armorPierce * 100)}% Armor Shred`;
  if (towerId === 'turret') return `⚙ Sustained Rotary Minigun → 4x Barrels`;
  if (towerId === 'sniper') return `🎯 ${Math.round(base.armorPierce * 100)}% Armor Pierce → Camo & 100% Shred`;
  return `🔫 Rapid Fire → Camo Sight & Pulse Rounds`;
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
    const baseRateSec = (1 / base.fireRate).toFixed(2);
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
        <div><span>RATE</span>${baseRateSec}s</div>
        <div><span>RNG</span>${base.range}</div>
      </div>
      <div class="tower-special-pill" title="${getTowerSignatureText(t.id, base)}">${getTowerSignatureText(t.id, base)}</div>
      <button class="card-btn-info" type="button">📊 Stats &amp; Upgrades</button>
      <div class="tower-card-actions"></div>
    `;

    card.querySelector('.card-btn-info').addEventListener('click', () => {
      openTowerInfoModal(t.id);
    });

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

// ==================== SHOP TOWER STATS & UPGRADES MODAL ====================
function openTowerInfoModal(towerId) {
  const t = TOWERS[towerId];
  if (!t) return;

  $('tower-info-icon').innerHTML = getTowerTierIconSVG(t.id, MAX_TOWER_LEVEL);
  $('tower-info-title').textContent = t.name;
  $('tower-info-role').textContent = t.starter ? `Starter • ${t.role}` : t.role;
  $('tower-info-desc').textContent = t.desc;

  const totalMaxCost = t.tiers.reduce((sum, tr, idx) => sum + (idx === 0 ? t.placeCost : tr.upgradeCost), 0);
  $('tower-info-overview').innerHTML = `
    <div class="overview-chip">Shop Unlock: <strong>${t.starter ? 'Free (Starter)' : `${fmtNum(t.shopCost)} Coins`}</strong></div>
    <div class="overview-chip">Placement Cost: <strong>$${fmtNum(t.placeCost)}</strong></div>
    <div class="overview-chip">Full Lv 4 Total Cost: <strong>$${fmtNum(totalMaxCost)}</strong></div>
  `;

  const grid = $('tower-tiers-grid');
  grid.innerHTML = '';

  t.tiers.forEach((tr, lv) => {
    const rateSec = (1 / tr.fireRate).toFixed(2);
    const specialRows = getSpecialStatRows(t.id, tr, 1);
    const card = document.createElement('div');
    card.className = `tier-blueprint-card${lv === MAX_TOWER_LEVEL ? ' tier-max' : ''}`;
    card.innerHTML = `
      <div class="tier-bp-head">
        <div class="tier-bp-icon">${getTowerTierIconSVG(t.id, lv)}</div>
        <div class="tier-bp-meta">
          <div class="tier-bp-lv">
            <span>LEVEL ${lv}${lv === 0 ? ' (BASE)' : ''}</span>
            <span class="tier-bp-cost">${lv === 0 ? `$${t.placeCost}` : `+$${tr.upgradeCost}`}</span>
          </div>
          <div class="tier-bp-name">${tr.name}</div>
        </div>
      </div>
      <p class="tier-bp-desc">${tr.desc}</p>
      <div class="tier-bp-stats">
        <div class="tier-bp-row"><span>Damage</span><strong>${tr.damage}</strong></div>
        <div class="tier-bp-row"><span>Fire Rate</span><strong>${rateSec}s</strong></div>
        <div class="tier-bp-row"><span>Range</span><strong>${tr.range}</strong></div>
        <div class="tier-bp-row"><span>Armor Pierce</span><strong>${Math.round((tr.armorPierce || 0) * 100)}%</strong></div>
        <div class="tier-bp-row"><span>Camo Vision</span><strong>${tr.camoDetect ? 'YES' : 'NO'}</strong></div>
        ${specialRows
          .map((sr) => `<div class="tier-bp-row special"><span>${sr.label}</span><strong>${sr.value}</strong></div>`)
          .join('')}
      </div>
    `;
    grid.appendChild(card);
  });

  $('tower-info-modal').classList.remove('hidden');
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
  const mods = engine.getModifiers();
  const statMeta = [
    { stat: 'attackDamage', label: 'ATK DMG', icon: '💥', invertGood: false },
    { stat: 'attackSpeed', label: 'ATK SPD', icon: '⚡', invertGood: false },
    { stat: 'attackRange', label: 'ATK RNG', icon: '🎯', invertGood: false },
    { stat: 'critChance', label: 'CRIT', icon: '✦', invertGood: false },
    { stat: 'cashPerKill', label: 'KILL CASH', icon: '💵', invertGood: false },
    { stat: 'upgradeCost', label: 'UPG COST', icon: '🔧', invertGood: true },
    { stat: 'enemyHp', label: 'ENEMY HP', icon: '🛡', invertGood: true },
    { stat: 'enemySpeed', label: 'ENEMY SPD', icon: '💨', invertGood: true }
  ];

  const badges = [];
  for (const m of statMeta) {
    const val = mods.net[m.stat] || 0;
    const pct = Math.round(val * 100);
    if (pct === 0) continue;
    const isBuff = m.invertGood ? pct < 0 : pct > 0;
    const isDeadly = !isBuff && Math.abs(pct) >= 25;
    const cls = isDeadly ? 'deadly' : isBuff ? 'buff' : 'debuff';
    const sign = pct > 0 ? '+' : '';
    badges.push(`<span class="mod-badge ${cls}">${isDeadly ? '☠' : m.icon} ${m.label} ${sign}${pct}%</span>`);
  }

  if (badges.length === 0) {
    container.classList.add('hidden');
    container.innerHTML = '';
    return;
  }
  container.classList.remove('hidden');
  container.innerHTML = badges.join('');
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
  const previewBox = $('inspector-preview-box');
  if (tower.tier >= MAX_TOWER_LEVEL || nextCost === null) {
    upgBtn.disabled = true;
    $('upgrade-next-icon').innerHTML = getTowerTierIconSVG(tower.typeId, MAX_TOWER_LEVEL);
    $('upgrade-next-name').textContent = 'MAX LEVEL';
    $('upgrade-next-desc').textContent = 'Final tier unlocked';
    $('upgrade-cost').textContent = 'MAX';
    previewBox.innerHTML = `<span class="preview-kicker">★ MAX TIER (LV ${MAX_TOWER_LEVEL})</span><span class="preview-chip"><span class="pv-cur">All upgrade systems at peak output</span></span>`;
  } else {
    const nextTier = def.tiers[tower.tier + 1];
    upgBtn.disabled = engine.cash < nextCost;
    $('upgrade-next-icon').innerHTML = getTowerTierIconSVG(tower.typeId, tower.tier + 1);
    $('upgrade-next-name').textContent = `Lv ${tower.tier + 1}: ${nextTier.name}`;
    $('upgrade-next-desc').textContent = nextTier.desc;
    $('upgrade-cost').textContent = `$${nextCost}`;

    // Build Before -> After stat comparison preview
    const debuffMult = stats.rangeDebuffed ? 0.75 : 1;
    const nextDmg = nextTier.damage * stats.mods.attackDamageMult;
    const nextRate = 1 / (nextTier.fireRate * stats.mods.attackSpeedMult);
    const nextRng = Math.round(nextTier.range * stats.mods.attackRangeMult * debuffMult);
    const curRng = Math.round(stats.range);
    const curPierce = Math.round(stats.armorPierce * 100);
    const nextPierce = Math.round((nextTier.armorPierce || 0) * 100);
    const curCamo = stats.camoDetect ? 'YES' : 'NO';
    const nextCamo = nextTier.camoDetect ? 'YES' : 'NO';

    const pairs = [
      { label: 'DMG', cur: stats.damage.toFixed(1), next: nextDmg.toFixed(1) },
      { label: 'Rate', cur: `${stats.attackInterval.toFixed(2)}s`, next: `${nextRate.toFixed(2)}s` },
      { label: 'Range', cur: `${curRng}`, next: `${nextRng}` }
    ];
    if (curPierce !== nextPierce || curPierce > 0) {
      pairs.push({ label: 'Pierce', cur: `${curPierce}%`, next: `${nextPierce}%` });
    }
    if (curCamo !== nextCamo) {
      pairs.push({ label: 'Camo', cur: curCamo, next: nextCamo });
    }

    const curSpecial = getSpecialStatRows(tower.typeId, stats.tierDef, stats.mods.attackDamageMult);
    const nextSpecial = getSpecialStatRows(tower.typeId, nextTier, stats.mods.attackDamageMult);
    for (let i = 0; i < nextSpecial.length; i++) {
      const cVal = curSpecial[i] ? curSpecial[i].value : '—';
      const nVal = nextSpecial[i].value;
      if (cVal === '—' && nVal === '—') continue;
      pairs.push({ label: nextSpecial[i].label, cur: cVal, next: nVal });
    }

    previewBox.innerHTML =
      `<span class="preview-kicker">Lv ${tower.tier} → Lv ${tower.tier + 1}:</span>` +
      pairs
        .map((p) => {
          const changed = p.cur !== p.next;
          return changed
            ? `<span class="preview-chip changed"><span class="pv-label">${p.label}</span><span class="pv-cur">${p.cur}</span><span>→</span><span class="pv-next">${p.next}</span></span>`
            : `<span class="preview-chip"><span class="pv-label">${p.label}</span><span class="pv-cur">${p.cur}</span></span>`;
        })
        .join('');
  }

  // Edge-of-Screen Tower DPS Counter Widget
  dpsWidget.classList.remove('hidden');
  $('dps-tower-name').textContent = def.name.toUpperCase();
  $('dps-tower-tier').textContent = `LV ${tower.tier}`;
  $('dps-theoretical').textContent = stats.theoreticalDps.toFixed(1);
  $('dps-actual').textContent = stats.actualDps.toFixed(1);
  $('dps-total-dmg').textContent = fmtNum(stats.totalDamage);
  $('dps-kills').textContent = String(stats.kills);

  const dmgClass =
    stats.mods.attackDamageMult > 1 ? 'mod-up' : stats.mods.attackDamageMult < 1 ? 'mod-down' : '';
  const spdClass =
    stats.mods.attackSpeedMult > 1 ? 'mod-up' : stats.mods.attackSpeedMult < 1 ? 'mod-down' : '';
  const rngClass = stats.rangeDebuffed || stats.mods.attackRangeMult < 1 ? 'mod-down' : '';
  const critClass = stats.critChance > 0 ? 'mod-up' : '';

  const specialStatsHtml = getSpecialStatRows(tower.typeId, stats.tierDef, stats.mods.attackDamageMult)
    .filter((sr) => sr.value !== '—')
    .map(
      (sr) =>
        `<div class="dps-stat-line"><span>${sr.label}</span><strong class="mod-special">${sr.value}</strong></div>`
    )
    .join('');

  $('dps-stats-list').innerHTML = `
    <div class="dps-stat-line"><span>Damage</span><strong class="${dmgClass}">${stats.damage.toFixed(1)}</strong></div>
    <div class="dps-stat-line"><span>Fire Rate</span><strong class="${spdClass}">${stats.attackInterval.toFixed(2)}s</strong></div>
    <div class="dps-stat-line"><span>Range</span><strong class="${rngClass}">${Math.round(stats.range)}${stats.rangeDebuffed ? ' (Acid!)' : ''}</strong></div>
    <div class="dps-stat-line"><span>Crit Chance</span><strong class="${critClass}">${Math.round(stats.critChance * 100)}%</strong></div>
    <div class="dps-stat-line"><span>Armor Pierce</span><strong>${Math.round(stats.armorPierce * 100)}%</strong></div>
    <div class="dps-stat-line"><span>Camo Vision</span><strong>${stats.camoDetect ? 'YES' : 'NO'}</strong></div>
    ${specialStatsHtml}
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
  const titleEl = $('roulette-title');
  const iconEl = $('roulette-icon');
  const textEl = $('roulette-text');
  const descEl = $('roulette-desc');

  overlay.classList.remove('hidden');
  slot.classList.remove('buff', 'debuff', 'deadly');
  titleEl.textContent = 'MODIFIER ROULETTE';
  descEl.textContent = 'Rolling permanent stacking modifier...';

  let step = 0;
  const totalSteps = 16;
  const startOffset = Math.floor(Math.random() * MODIFIER_POOL.length);

  function tick() {
    if (step < totalSteps) {
      const sample = MODIFIER_POOL[(startOffset + step) % MODIFIER_POOL.length];
      iconEl.textContent = sample.icon;
      textEl.textContent = sample.title;
      sound.playRouletteTick(step);
      step += 1;
      setTimeout(tick, 55 + step * 10);
    } else {
      iconEl.textContent = chosen.icon;
      textEl.textContent = chosen.title;
      descEl.textContent = chosen.desc;
      titleEl.textContent = chosen.deadly ? '⚠ DEADLY ANOMALY ⚠' : 'MODIFIER LOCKED';
      slot.classList.add(chosen.deadly ? 'deadly' : chosen.type);
      sound.playRouletteLock(chosen.type === 'buff');
      setTimeout(() => {
        overlay.classList.add('hidden');
        onComplete();
      }, 1750);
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

$('btn-close-tower-info').addEventListener('click', () => $('tower-info-modal').classList.add('hidden'));
$('btn-done-tower-info').addEventListener('click', () => $('tower-info-modal').classList.add('hidden'));
$('tower-info-modal').addEventListener('click', (ev) => {
  if (ev.target === $('tower-info-modal')) $('tower-info-modal').classList.add('hidden');
});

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
