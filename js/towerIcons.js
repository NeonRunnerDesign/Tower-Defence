import { TOWERS } from './data.js';

/**
 * Procedurally generates a distinct inline SVG icon for every tower (8) and upgrade level (0..4).
 * Level 0 = Base, Levels 1..4 = 4 upgrades.
 */
export function getTowerTierIconSVG(towerId, tierIndex = 0) {
  const t = TOWERS[towerId] || TOWERS.scout;
  const lv = Math.max(0, Math.min(4, tierIndex));
  const c = t.color;
  const a = t.accent;

  const aura = lv === 4
    ? `<circle cx="32" cy="32" r="29" fill="none" stroke="#fde047" stroke-width="2.2" stroke-dasharray="6 3" opacity="0.95"/><circle cx="32" cy="32" r="25" fill="none" stroke="${c}" stroke-width="1.6" opacity="0.75"/>`
    : lv === 3
      ? `<circle cx="32" cy="32" r="28" fill="none" stroke="${c}" stroke-width="2" stroke-dasharray="5 3" opacity="0.85"/>`
      : lv === 2
        ? `<circle cx="32" cy="32" r="26" fill="none" stroke="${c}" stroke-width="1.4" opacity="0.45"/>`
        : '';

  const basePlate = lv >= 2
    ? `<polygon points="32,8 53,20 53,44 32,56 11,44 11,20" fill="#0f172a" stroke="${lv === 4 ? '#fde047' : c}" stroke-width="${lv >= 3 ? 2.5 : 1.6}"/>`
    : `<circle cx="32" cy="32" r="22" fill="#0f172a" stroke="${c}" stroke-width="1.6"/>`;

  let body = '';

  if (towerId === 'scout') {
    if (lv === 0) {
      body = `
        <rect x="29" y="10" width="6" height="22" rx="2" fill="${a}"/>
        <circle cx="32" cy="34" r="10" fill="${c}"/>
        <circle cx="32" cy="34" r="4" fill="#0f172a"/>`;
    } else if (lv === 1) {
      body = `
        <rect x="23" y="9" width="5" height="22" rx="2" fill="${a}"/>
        <rect x="36" y="9" width="5" height="22" rx="2" fill="${a}"/>
        <circle cx="32" cy="35" r="11" fill="${c}"/>
        <circle cx="32" cy="35" r="5" fill="#0f172a"/>`;
    } else if (lv === 2) {
      body = `
        <rect x="28" y="6" width="8" height="26" rx="2" fill="${a}"/>
        <rect x="24" y="18" width="16" height="5" rx="2" fill="#38bdf8"/>
        <circle cx="32" cy="36" r="11" fill="${c}" stroke="${a}" stroke-width="2"/>
        <circle cx="32" cy="36" r="4" fill="#e0f2fe"/>`;
    } else {
      body = `
        <rect x="24" y="6" width="5" height="26" rx="2" fill="#e0f2fe"/>
        <rect x="35" y="6" width="5" height="26" rx="2" fill="#e0f2fe"/>
        <rect x="22" y="16" width="20" height="5" rx="2" fill="${c}"/>
        <circle cx="32" cy="36" r="12" fill="${c}" stroke="#e0f2fe" stroke-width="2.2"/>
        <circle cx="32" cy="36" r="5" fill="#ffffff"/>`;
    }
  } else if (towerId === 'sniper') {
    const barrelLen = 22 + lv * 3;
    const yTop = 32 - barrelLen;
    body = `
      <rect x="30" y="${yTop}" width="4" height="${barrelLen}" rx="1.5" fill="${a}"/>
      ${lv >= 2 ? `<rect x="26" y="${yTop}" width="12" height="4" rx="1" fill="${c}"/>` : ''}
      ${lv >= 1 ? `<circle cx="40" cy="24" r="4.5" fill="#0f172a" stroke="#4ade80" stroke-width="1.8"/><circle cx="40" cy="24" r="1.5" fill="#4ade80"/>` : ''}
      <rect x="22" y="28" width="20" height="16" rx="4" fill="${c}"/>
      ${lv >= 3 ? `<path d="M18 36 L46 36 M32 22 L32 48" stroke="#ecfdf5" stroke-width="1.2" opacity="0.7"/>` : ''}
      ${lv === 4 ? `<circle cx="32" cy="36" r="5" fill="#fde047"/>` : ''}`;
  } else if (towerId === 'frost') {
    const spikes = lv + 4;
    let pts = '';
    for (let i = 0; i < spikes * 2; i++) {
      const ang = (i * Math.PI) / spikes - Math.PI / 2;
      const rad = i % 2 === 0 ? 18 + lv * 1.2 : 8;
      pts += `${(32 + Math.cos(ang) * rad).toFixed(1)},${(32 + Math.sin(ang) * rad).toFixed(1)} `;
    }
    body = `
      <polygon points="${pts.trim()}" fill="${c}" stroke="${a}" stroke-width="1.5"/>
      <circle cx="32" cy="32" r="${5 + lv}" fill="#ecfeff"/>
      ${lv >= 2 ? `<circle cx="32" cy="32" r="15" fill="none" stroke="#a5f3fc" stroke-width="1.5" stroke-dasharray="3 3"/>` : ''}`;
  } else if (towerId === 'mortar') {
    const tubeW = 12 + lv * 2.5;
    body = `
      <circle cx="32" cy="36" r="${12 + lv}" fill="#451a03" stroke="${c}" stroke-width="2.5"/>
      <rect x="${32 - tubeW / 2}" y="${10 - lv}" width="${tubeW}" height="24" rx="4" fill="${c}" stroke="${a}" stroke-width="1.5"/>
      <ellipse cx="32" cy="${11 - lv}" rx="${tubeW / 2 - 2}" ry="3.5" fill="#0f172a"/>
      ${lv >= 2 ? `<circle cx="19" cy="40" r="3.5" fill="#fbbf24"/><circle cx="45" cy="40" r="3.5" fill="#fbbf24"/>` : ''}
      ${lv >= 3 ? `<circle cx="32" cy="36" r="6" fill="#ef4444" stroke="#fef08a" stroke-width="1.5"/>` : ''}
      ${lv === 4 ? `<circle cx="32" cy="36" r="2.6" fill="#ffffff"/>` : ''}`;
  } else if (towerId === 'pyro') {
    const flameColor = lv >= 2 ? '#38bdf8' : '#f97316';
    const coreColor = lv >= 2 ? '#e0f2fe' : '#fef08a';
    body = `
      <path d="M32 6 C39 14, ${42 + lv * 2} 22, 32 30 C${22 - lv * 2} 22, 25 14, 32 6 Z" fill="${flameColor}"/>
      <path d="M32 13 C36 18, 37 23, 32 28 C27 23, 28 18, 32 13 Z" fill="${coreColor}"/>
      <rect x="23" y="29" width="18" height="15" rx="4" fill="${c}" stroke="${a}" stroke-width="1.5"/>
      ${lv >= 1 ? `<rect x="17" y="32" width="5" height="11" rx="2" fill="${flameColor}"/><rect x="42" y="32" width="5" height="11" rx="2" fill="${flameColor}"/>` : ''}`;
  } else if (towerId === 'tesla') {
    const rings = lv + 1;
    let ringSvg = '';
    for (let i = 0; i < rings; i++) {
      const y = 39 - i * 6;
      const w = 18 - i * 2;
      ringSvg += `<rect x="${32 - w / 2}" y="${y}" width="${w}" height="3.2" rx="1.5" fill="${a}"/>`;
    }
    body = `
      <rect x="29" y="18" width="6" height="28" rx="2" fill="${c}"/>
      ${ringSvg}
      <circle cx="32" cy="15" r="${5.5 + lv * 0.8}" fill="#e9d5ff" stroke="${c}" stroke-width="2"/>
      ${lv >= 1 ? `<path d="M16 14 L24 17 L19 23 M48 14 L40 17 L45 23" fill="none" stroke="#d8b4fe" stroke-width="2" stroke-linecap="round"/>` : ''}`;
  } else if (towerId === 'turret') {
    const barrels = lv === 0 ? [30] : lv === 1 ? [25, 35] : [21, 27, 33, 39];
    const barrelSvg = barrels
      .map((x) => `<rect x="${x}" y="8" width="4" height="22" rx="1.2" fill="${a}"/>`)
      .join('');
    body = `
      ${barrelSvg}
      <rect x="18" y="24" width="28" height="20" rx="5" fill="${c}" stroke="${a}" stroke-width="1.5"/>
      ${lv >= 2 ? `<rect x="22" y="30" width="20" height="4" rx="2" fill="#fde047"/>` : ''}
      ${lv >= 3 ? `<rect x="22" y="36" width="20" height="4" rx="2" fill="#f97316"/>` : ''}
      ${lv === 4 ? `<circle cx="32" cy="34" r="4" fill="#ffffff" stroke="#fde047" stroke-width="1.5"/>` : ''}`;
  } else if (towerId === 'railgunner') {
    let railRings = '';
    for (let i = 0; i <= lv; i++) {
      const y = 26 - i * 5;
      railRings += `<rect x="22" y="${y}" width="20" height="2.6" rx="1" fill="#38bdf8"/>`;
    }
    body = `
      <rect x="25" y="6" width="4.5" height="30" rx="1.5" fill="${a}"/>
      <rect x="34.5" y="6" width="4.5" height="30" rx="1.5" fill="${a}"/>
      <rect x="30.5" y="6" width="3" height="28" fill="#38bdf8" opacity="0.85"/>
      ${railRings}
      <polygon points="20,34 44,34 48,46 16,46" fill="${c}" stroke="${a}" stroke-width="1.5"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="100%" height="100%">
    ${aura}
    ${basePlate}
    ${body}
  </svg>`;
}
