import { MAX_LOADOUT_SLOTS, TOWERS } from './data.js';

const PROFILE_KEY = 'bastion_td_profile_v1';
const MATCH_KEY = 'bastion_td_active_match_v1';

export function getDefaultProfile() {
  return {
    coins: 0,
    ownedTowers: ['scout', 'sniper'],
    loadout: ['scout', 'sniper'],
    muted: false,
    volume: 0.7
  };
}

export function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return getDefaultProfile();
    const parsed = JSON.parse(raw);
    const owned = Array.isArray(parsed.ownedTowers)
      ? Array.from(new Set(['scout', 'sniper', ...parsed.ownedTowers.filter((id) => Boolean(TOWERS[id]))]))
      : ['scout', 'sniper'];
    const loadout = Array.isArray(parsed.loadout)
      ? parsed.loadout.filter((id) => owned.includes(id)).slice(0, MAX_LOADOUT_SLOTS)
      : ['scout', 'sniper'];

    return {
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : 0,
      ownedTowers: owned,
      loadout,
      muted: Boolean(parsed.muted),
      volume: typeof parsed.volume === 'number' ? Math.max(0, Math.min(1, parsed.volume)) : 0.7
    };
  } catch {
    return getDefaultProfile();
  }
}

export function saveProfile(profile) {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore quota/private-mode storage errors cleanly
  }
}

export function loadSavedMatch() {
  try {
    const raw = localStorage.getItem(MATCH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.mapId || !parsed.modeId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveActiveMatch(snapshot) {
  try {
    if (!snapshot) return;
    localStorage.setItem(MATCH_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage errors
  }
}

export function clearSavedMatch() {
  try {
    localStorage.removeItem(MATCH_KEY);
  } catch {
    // Ignore
  }
}
