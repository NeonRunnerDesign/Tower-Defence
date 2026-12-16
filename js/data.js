// Logical world space is 1000 x 600 for clean responsive scaling across all viewports.
export const WORLD_WIDTH = 1000;
export const WORLD_HEIGHT = 600;
export const MAX_LOADOUT_SLOTS = 6;
export const MAX_TOWER_LEVEL = 4;

export const TOWERS = {
  scout: {
    id: 'scout',
    name: 'Scout',
    role: 'Rapid',
    starter: true,
    shopCost: 0,
    placeCost: 150,
    color: '#38bdf8',
    accent: '#bae6fd',
    desc: 'Fast, affordable single-target unit with crisp pistol and carbine upgrades.',
    tiers: [
      {
        name: 'Service Sidearm',
        upgradeCost: 0,
        damage: 11,
        range: 145,
        fireRate: 2.2,
        armorPierce: 0,
        camoDetect: false,
        desc: 'Reliable light pistol fire'
      },
      {
        name: 'Twin Autopistols',
        upgradeCost: 160,
        damage: 15,
        range: 160,
        fireRate: 3.1,
        armorPierce: 0.1,
        camoDetect: false,
        desc: 'Dual barrels & faster fire rate'
      },
      {
        name: 'Tactical Carbine',
        upgradeCost: 340,
        damage: 24,
        range: 185,
        fireRate: 3.8,
        armorPierce: 0.25,
        camoDetect: true,
        desc: 'Holosight adds Camo detection'
      },
      {
        name: 'Spec-Ops Pulse Rifle',
        upgradeCost: 680,
        damage: 40,
        range: 210,
        fireRate: 4.8,
        armorPierce: 0.45,
        camoDetect: true,
        desc: 'Overclocked pulse rounds + aura'
      },
      {
        name: 'Vanguard Hyper-Carbine',
        upgradeCost: 1350,
        damage: 68,
        range: 235,
        fireRate: 6.2,
        armorPierce: 0.65,
        camoDetect: true,
        desc: 'Apex hyper-burst rounds + radiant aura'
      }
    ]
  },

  sniper: {
    id: 'sniper',
    name: 'Sniper',
    role: 'Precision',
    starter: true,
    shopCost: 0,
    placeCost: 260,
    color: '#22c55e',
    accent: '#bbf7d0',
    desc: 'Long-range marksman; upgrades unlock Camo vision and heavy armor penetration.',
    tiers: [
      {
        name: 'Bolt-Action Marksman',
        upgradeCost: 0,
        damage: 45,
        range: 270,
        fireRate: 0.72,
        armorPierce: 0.25,
        camoDetect: false,
        desc: 'High-impact long-range shots'
      },
      {
        name: 'Thermal Recon Scope',
        upgradeCost: 260,
        damage: 78,
        range: 315,
        fireRate: 0.85,
        armorPierce: 0.5,
        camoDetect: true,
        desc: 'Reveals Camo & pierces 50% armor'
      },
      {
        name: 'Anti-Materiel .50 Cal',
        upgradeCost: 540,
        damage: 145,
        range: 360,
        fireRate: 1.0,
        armorPierce: 0.85,
        camoDetect: true,
        desc: '85% armor shred & heavy muzzle'
      },
      {
        name: 'Ghost Protocol AMR',
        upgradeCost: 1100,
        damage: 265,
        range: 420,
        fireRate: 1.25,
        armorPierce: 1.0,
        camoDetect: true,
        desc: '100% armor ignore & lethal crits'
      },
      {
        name: 'Apex Orbital Marksman',
        upgradeCost: 2250,
        damage: 470,
        range: 480,
        fireRate: 1.55,
        armorPierce: 1.0,
        camoDetect: true,
        desc: 'Extreme range hyper-precision executioner'
      }
    ]
  },

  frost: {
    id: 'frost',
    name: 'Frost Mage',
    role: 'Control',
    starter: false,
    shopCost: 800,
    placeCost: 300,
    color: '#67e8f9',
    accent: '#ecfeff',
    desc: 'Fires crystalline shards that chill enemies; higher tiers unleash AoE freeze bursts.',
    tiers: [
      {
        name: 'Cryo Initiate',
        upgradeCost: 0,
        damage: 15,
        range: 155,
        fireRate: 1.25,
        slowAmount: 0.22,
        slowDuration: 2.0,
        freezeBurstRadius: 0,
        freezeDuration: 0,
        armorPierce: 0.15,
        camoDetect: false,
        desc: 'Chills enemies by 22%'
      },
      {
        name: 'Glacier Weaver',
        upgradeCost: 280,
        damage: 26,
        range: 172,
        fireRate: 1.45,
        slowAmount: 0.3,
        slowDuration: 2.4,
        freezeBurstRadius: 54,
        freezeDuration: 0.2,
        armorPierce: 0.25,
        camoDetect: false,
        desc: '54px frost shatter + brief freeze'
      },
      {
        name: 'Permafrost Arcanist',
        upgradeCost: 580,
        damage: 45,
        range: 190,
        fireRate: 1.65,
        slowAmount: 0.38,
        slowDuration: 2.8,
        freezeBurstRadius: 76,
        freezeDuration: 0.35,
        armorPierce: 0.35,
        camoDetect: true,
        desc: '0.35s freeze pulse + Camo vision'
      },
      {
        name: 'Absolute Zero Sovereign',
        upgradeCost: 1150,
        damage: 78,
        range: 215,
        fireRate: 1.85,
        slowAmount: 0.45,
        slowDuration: 3.2,
        freezeBurstRadius: 98,
        freezeDuration: 0.5,
        armorPierce: 0.5,
        camoDetect: true,
        desc: '98px AoE freeze nova bursts'
      },
      {
        name: 'Eternal Glacier Monarch',
        upgradeCost: 2300,
        damage: 140,
        range: 242,
        fireRate: 2.15,
        slowAmount: 0.52,
        slowDuration: 3.6,
        freezeBurstRadius: 122,
        freezeDuration: 0.65,
        armorPierce: 0.7,
        camoDetect: true,
        desc: 'Heavy cryo shatterstorm bursts'
      }
    ]
  },

  mortar: {
    id: 'mortar',
    name: 'Mortar',
    role: 'Splash',
    starter: false,
    shopCost: 1200,
    placeCost: 420,
    color: '#f59e0b',
    accent: '#fef3c7',
    desc: 'Lobbed artillery shells with heavy splash; upgrades add cluster submunitions and napalm.',
    tiers: [
      {
        name: 'Field Howitzer',
        upgradeCost: 0,
        damage: 46,
        range: 240,
        fireRate: 0.58,
        splashRadius: 68,
        clusterCount: 0,
        napalmDps: 0,
        napalmDuration: 0,
        armorPierce: 0.3,
        camoDetect: false,
        desc: 'Explosive 68px blast radius'
      },
      {
        name: 'Heavy Siege Tube',
        upgradeCost: 380,
        damage: 78,
        range: 270,
        fireRate: 0.68,
        splashRadius: 84,
        clusterCount: 0,
        napalmDps: 0,
        napalmDuration: 0,
        armorPierce: 0.45,
        camoDetect: false,
        desc: 'Wider shockwave & larger caliber'
      },
      {
        name: 'Cluster Battery',
        upgradeCost: 760,
        damage: 115,
        range: 300,
        fireRate: 0.76,
        splashRadius: 96,
        clusterCount: 3,
        napalmDps: 0,
        napalmDuration: 0,
        armorPierce: 0.6,
        camoDetect: false,
        desc: 'Splits into 3 cluster bomblets'
      },
      {
        name: 'Thermobaric Napalm Cannon',
        upgradeCost: 1450,
        damage: 175,
        range: 335,
        fireRate: 0.88,
        splashRadius: 112,
        clusterCount: 4,
        napalmDps: 36,
        napalmDuration: 4.0,
        armorPierce: 0.75,
        camoDetect: true,
        desc: '4 clusters + burning napalm zone'
      },
      {
        name: 'Cataclysm Orbital Mortar',
        upgradeCost: 2900,
        damage: 310,
        range: 375,
        fireRate: 1.05,
        splashRadius: 135,
        clusterCount: 6,
        napalmDps: 68,
        napalmDuration: 5.5,
        armorPierce: 0.9,
        camoDetect: true,
        desc: '6 clusters + blazing hellfire crater'
      }
    ]
  },

  pyro: {
    id: 'pyro',
    name: 'Pyromancer',
    role: 'Burn DoT',
    starter: false,
    shopCost: 1750,
    placeCost: 480,
    color: '#fb923c',
    accent: '#fed7aa',
    desc: 'Sprays continuous flame cones applying stacking Burn DoT; upgrades unleash blue-white plasma fire.',
    tiers: [
      {
        name: 'Fuel Igniter',
        upgradeCost: 0,
        damage: 10,
        range: 132,
        fireRate: 4.5,
        burnDps: 8,
        burnDuration: 3.5,
        burnMaxStacks: 3,
        coneAngle: 0.45,
        blueFlame: false,
        armorPierce: 0.2,
        camoDetect: false,
        desc: 'Stacking Burn DoT (max 3)'
      },
      {
        name: 'Pressurized Flamer',
        upgradeCost: 420,
        damage: 16,
        range: 148,
        fireRate: 5.2,
        burnDps: 14,
        burnDuration: 4.0,
        burnMaxStacks: 5,
        coneAngle: 0.58,
        blueFlame: false,
        armorPierce: 0.35,
        camoDetect: false,
        desc: 'Wider cone & 5 burn stacks'
      },
      {
        name: 'Cobalt Plasma Torch',
        upgradeCost: 860,
        damage: 25,
        range: 166,
        fireRate: 6.0,
        burnDps: 24,
        burnDuration: 4.5,
        burnMaxStacks: 6,
        coneAngle: 0.72,
        blueFlame: true,
        armorPierce: 0.55,
        camoDetect: true,
        desc: 'Blue-white flames melt armor'
      },
      {
        name: 'Solar Flare Incinerator',
        upgradeCost: 1650,
        damage: 38,
        range: 188,
        fireRate: 7.0,
        burnDps: 40,
        burnDuration: 5.0,
        burnMaxStacks: 8,
        coneAngle: 0.88,
        blueFlame: true,
        armorPierce: 0.75,
        camoDetect: true,
        desc: 'Ultra-wide blue-white inferno'
      },
      {
        name: 'Supernova Plasma Core',
        upgradeCost: 3100,
        damage: 64,
        range: 215,
        fireRate: 8.4,
        burnDps: 72,
        burnDuration: 6.0,
        burnMaxStacks: 10,
        coneAngle: 1.05,
        blueFlame: true,
        armorPierce: 0.95,
        camoDetect: true,
        desc: '10-stack starfire cone melts bosses'
      }
    ]
  },

  tesla: {
    id: 'tesla',
    name: 'Tesla Coil',
    role: 'Chain',
    starter: false,
    shopCost: 2400,
    placeCost: 600,
    color: '#a855f7',
    accent: '#e9d5ff',
    desc: 'Discharges chain lightning across multiple enemies; upgrades add controlled stun arcs.',
    tiers: [
      {
        name: 'Arc Pylon',
        upgradeCost: 0,
        damage: 34,
        range: 165,
        fireRate: 1.3,
        chainCount: 3,
        chainRange: 105,
        stunDuration: 0,
        armorPierce: 0.4,
        camoDetect: false,
        desc: 'Jumps across 3 targets'
      },
      {
        name: 'Capacitor Spire',
        upgradeCost: 520,
        damage: 56,
        range: 185,
        fireRate: 1.48,
        chainCount: 4,
        chainRange: 120,
        stunDuration: 0.16,
        armorPierce: 0.55,
        camoDetect: false,
        desc: '4-target chain + micro-jolt'
      },
      {
        name: 'Storm Conduit',
        upgradeCost: 1020,
        damage: 92,
        range: 205,
        fireRate: 1.68,
        chainCount: 4,
        chainRange: 138,
        stunDuration: 0.28,
        armorPierce: 0.7,
        camoDetect: true,
        desc: '0.28s stun arcs + Camo reveal'
      },
      {
        name: 'Megavolt Tempest Core',
        upgradeCost: 1950,
        damage: 155,
        range: 228,
        fireRate: 1.9,
        chainCount: 4,
        chainRange: 158,
        stunDuration: 0.42,
        armorPierce: 0.85,
        camoDetect: true,
        desc: 'Overcharged 4-chain shock arcs'
      },
      {
        name: 'Zeus Singularity Spire',
        upgradeCost: 3700,
        damage: 270,
        range: 258,
        fireRate: 2.25,
        chainCount: 6,
        chainRange: 185,
        stunDuration: 0.55,
        armorPierce: 1.0,
        camoDetect: true,
        desc: '6-target arcs with 100% armor shred'
      }
    ]
  },

  turret: {
    id: 'turret',
    name: 'Turret',
    role: 'Heavy DPS',
    starter: false,
    shopCost: 3000,
    placeCost: 750,
    color: '#ef4444',
    accent: '#fecaca',
    desc: 'Heavy rotary minigun delivering relentless single-target DPS with multi-barrel upgrades.',
    tiers: [
      {
        name: 'Rotary Vulcan',
        upgradeCost: 0,
        damage: 16,
        range: 185,
        fireRate: 6.2,
        barrelCount: 1,
        heatGlow: false,
        armorPierce: 0.2,
        camoDetect: false,
        desc: 'High-RPM rotary barrel'
      },
      {
        name: 'Twin-Linked Gatling',
        upgradeCost: 680,
        damage: 26,
        range: 205,
        fireRate: 7.8,
        barrelCount: 2,
        heatGlow: false,
        armorPierce: 0.35,
        camoDetect: false,
        desc: 'Dual barrels & reinforced mount'
      },
      {
        name: 'Quad-Core Shredder',
        upgradeCost: 1380,
        damage: 42,
        range: 225,
        fireRate: 9.6,
        barrelCount: 4,
        heatGlow: true,
        armorPierce: 0.55,
        camoDetect: true,
        desc: 'Quad barrels + glowing heat vents'
      },
      {
        name: 'Apocalypse Minigun',
        upgradeCost: 2600,
        damage: 70,
        range: 250,
        fireRate: 11.8,
        barrelCount: 4,
        heatGlow: true,
        armorPierce: 0.75,
        camoDetect: true,
        desc: 'Maximum sustained DPS overdrive'
      },
      {
        name: 'Omega Hyper-Vulcan',
        upgradeCost: 4800,
        damage: 122,
        range: 280,
        fireRate: 14.5,
        barrelCount: 4,
        heatGlow: true,
        armorPierce: 0.95,
        camoDetect: true,
        desc: 'Blistering thermal-core bullet storm'
      }
    ]
  },

  railgunner: {
    id: 'railgunner',
    name: 'Railgunner',
    role: 'Pierce',
    starter: false,
    shopCost: 5000,
    placeCost: 1050,
    color: '#6366f1',
    accent: '#c7d2fe',
    desc: 'Ultra-long-range electromagnetic cannon piercing enemies in a line for massive armor-shredding burst.',
    tiers: [
      {
        name: 'Gauss Prototype',
        upgradeCost: 0,
        damage: 165,
        range: 310,
        fireRate: 0.42,
        pierceCount: 3,
        beamWidth: 5,
        railRings: 1,
        armorPierce: 0.85,
        camoDetect: false,
        desc: 'Pierces 3 enemies in a line'
      },
      {
        name: 'Dual-Rail Accelerator',
        upgradeCost: 950,
        damage: 295,
        range: 355,
        fireRate: 0.48,
        pierceCount: 5,
        beamWidth: 7,
        railRings: 2,
        armorPierce: 0.95,
        camoDetect: true,
        desc: 'Pierces 5 + Camo lock-on'
      },
      {
        name: 'Hypervelocity Lance',
        upgradeCost: 1900,
        damage: 520,
        range: 405,
        fireRate: 0.55,
        pierceCount: 7,
        beamWidth: 9,
        railRings: 3,
        armorPierce: 1.0,
        camoDetect: true,
        desc: '100% armor shred + 3 EM rings'
      },
      {
        name: 'Orbital Singularity Rail',
        upgradeCost: 3400,
        damage: 940,
        range: 465,
        fireRate: 0.65,
        pierceCount: 10,
        beamWidth: 12,
        railRings: 4,
        armorPierce: 1.0,
        camoDetect: true,
        desc: 'Pierces 10 enemies with plasma beam'
      },
      {
        name: 'Aegis Starbreaker Cannon',
        upgradeCost: 6200,
        damage: 1750,
        range: 540,
        fireRate: 0.8,
        pierceCount: 14,
        beamWidth: 15,
        railRings: 5,
        armorPierce: 1.0,
        camoDetect: true,
        desc: 'Map-spanning beam pierces 14 targets'
      }
    ]
  }
};

export const TOWER_LIST = Object.values(TOWERS);

export const MAPS = [
  {
    id: 'grassland',
    name: 'Grassland Switchbacks',
    subtitle: 'Verdant valley with long S-curve kill zones',
    theme: {
      bg: '#1b3123',
      bgAccent: '#23402e',
      pathOuter: '#5b4b38',
      pathInner: '#7d694f',
      pathLine: 'rgba(255,244,214,0.12)',
      decorColor: '#132419',
      accentGlow: '#4ade80'
    },
    pathWidth: 48,
    waypoints: [
      { x: -20, y: 120 },
      { x: 240, y: 120 },
      { x: 240, y: 470 },
      { x: 510, y: 470 },
      { x: 510, y: 135 },
      { x: 775, y: 135 },
      { x: 775, y: 445 },
      { x: 1020, y: 445 }
    ],
    scenery: [
      { type: 'tree', x: 110, y: 270, r: 22 },
      { type: 'tree', x: 145, y: 315, r: 18 },
      { type: 'tree', x: 95, y: 485, r: 24 },
      { type: 'rock', x: 375, y: 295, r: 17 },
      { type: 'tree', x: 640, y: 280, r: 22 },
      { type: 'tree', x: 668, y: 325, r: 17 },
      { type: 'rock', x: 895, y: 230, r: 20 },
      { type: 'tree', x: 910, y: 175, r: 22 }
    ]
  },
  {
    id: 'volcanic',
    name: 'Volcanic Caldera',
    subtitle: 'Basalt cliffs and a central lava hairpin choke',
    theme: {
      bg: '#231618',
      bgAccent: '#301b1e',
      pathOuter: '#442b29',
      pathInner: '#5e3d39',
      pathLine: 'rgba(251,146,60,0.2)',
      decorColor: '#f97316',
      accentGlow: '#fb923c'
    },
    pathWidth: 46,
    waypoints: [
      { x: -20, y: 300 },
      { x: 170, y: 300 },
      { x: 170, y: 110 },
      { x: 620, y: 110 },
      { x: 620, y: 340 },
      { x: 360, y: 340 },
      { x: 360, y: 495 },
      { x: 825, y: 495 },
      { x: 825, y: 215 },
      { x: 1020, y: 215 }
    ],
    scenery: [
      { type: 'lava', x: 485, y: 225, r: 34 },
      { type: 'lava', x: 120, y: 470, r: 30 },
      { type: 'rock', x: 255, y: 220, r: 18 },
      { type: 'rock', x: 725, y: 360, r: 22 },
      { type: 'lava', x: 755, y: 105, r: 26 },
      { type: 'rock', x: 925, y: 440, r: 24 }
    ]
  },
  {
    id: 'foundry',
    name: 'Toxic Foundry',
    subtitle: 'Industrial catwalks with sharp 90° acid corridors',
    theme: {
      bg: '#121c1d',
      bgAccent: '#182729',
      pathOuter: '#2d3b42',
      pathInner: '#41535c',
      pathLine: 'rgba(132,204,22,0.22)',
      decorColor: '#84cc16',
      accentGlow: '#a3e635'
    },
    pathWidth: 46,
    waypoints: [
      { x: 120, y: -20 },
      { x: 120, y: 490 },
      { x: 340, y: 490 },
      { x: 340, y: 125 },
      { x: 580, y: 125 },
      { x: 580, y: 490 },
      { x: 840, y: 490 },
      { x: 840, y: 130 },
      { x: 1020, y: 130 }
    ],
    scenery: [
      { type: 'vat', x: 230, y: 280, r: 28 },
      { type: 'vat', x: 460, y: 315, r: 30 },
      { type: 'vat', x: 710, y: 295, r: 28 },
      { type: 'crate', x: 230, y: 110, r: 18 },
      { type: 'crate', x: 710, y: 110, r: 18 },
      { type: 'crate', x: 460, y: 490, r: 18 }
    ]
  },
  {
    id: 'frozen',
    name: 'Frozen Canyon',
    subtitle: 'Glacial twin hairpins framed by jagged ice crystals',
    theme: {
      bg: '#102130',
      bgAccent: '#162d42',
      pathOuter: '#3b5c78',
      pathInner: '#6389a8',
      pathLine: 'rgba(224,242,254,0.28)',
      decorColor: '#38bdf8',
      accentGlow: '#7dd3fc'
    },
    pathWidth: 46,
    waypoints: [
      { x: -20, y: 475 },
      { x: 210, y: 475 },
      { x: 210, y: 120 },
      { x: 430, y: 120 },
      { x: 430, y: 315 },
      { x: 640, y: 315 },
      { x: 640, y: 115 },
      { x: 860, y: 115 },
      { x: 860, y: 475 },
      { x: 1020, y: 475 }
    ],
    scenery: [
      { type: 'ice', x: 105, y: 240, r: 24 },
      { type: 'ice', x: 320, y: 340, r: 26 },
      { type: 'ice', x: 535, y: 195, r: 22 },
      { type: 'ice', x: 750, y: 310, r: 28 },
      { type: 'rock', x: 535, y: 465, r: 22 },
      { type: 'ice', x: 935, y: 260, r: 20 }
    ]
  },
  {
    id: 'desert',
    name: 'Sunscorched Dunes',
    subtitle: 'Winding desert oasis with a central coil killbox',
    theme: {
      bg: '#382919',
      bgAccent: '#473420',
      pathOuter: '#785a3a',
      pathInner: '#a17d54',
      pathLine: 'rgba(254,243,199,0.2)',
      decorColor: '#d97706',
      accentGlow: '#fbbf24'
    },
    pathWidth: 46,
    waypoints: [
      { x: -20, y: 100 },
      { x: 840, y: 100 },
      { x: 840, y: 500 },
      { x: 165, y: 500 },
      { x: 165, y: 225 },
      { x: 675, y: 225 },
      { x: 675, y: 375 },
      { x: 365, y: 375 },
      { x: 365, y: 620 }
    ],
    scenery: [
      { type: 'oasis', x: 520, y: 300, r: 28 },
      { type: 'pillar', x: 90, y: 300, r: 20 },
      { type: 'pillar', x: 920, y: 295, r: 22 },
      { type: 'rock', x: 90, y: 460, r: 18 },
      { type: 'pillar', x: 920, y: 470, r: 19 }
    ]
  },
  {
    id: 'cyber',
    name: 'Neon Cybergrid',
    subtitle: 'Circuit-board lanes with razor-sharp geometric bends',
    theme: {
      bg: '#0c1021',
      bgAccent: '#141b38',
      pathOuter: '#1e2952',
      pathInner: '#2a3a70',
      pathLine: 'rgba(56,189,248,0.35)',
      decorColor: '#38bdf8',
      accentGlow: '#38bdf8'
    },
    pathWidth: 44,
    waypoints: [
      { x: -20, y: 290 },
      { x: 150, y: 290 },
      { x: 250, y: 120 },
      { x: 470, y: 120 },
      { x: 380, y: 475 },
      { x: 620, y: 475 },
      { x: 540, y: 120 },
      { x: 780, y: 120 },
      { x: 870, y: 310 },
      { x: 1020, y: 310 }
    ],
    scenery: [
      { type: 'node', x: 130, y: 135, r: 20 },
      { type: 'node', x: 180, y: 460, r: 22 },
      { type: 'node', x: 745, y: 315, r: 24 },
      { type: 'node', x: 895, y: 135, r: 20 },
      { type: 'node', x: 865, y: 485, r: 22 }
    ]
  },
  {
    id: 'abyss',
    name: 'Abyssal Rift',
    subtitle: 'Short, punishing void gauntlet for veteran commanders',
    theme: {
      bg: '#130b1f',
      bgAccent: '#1d1130',
      pathOuter: '#351b54',
      pathInner: '#4b2778',
      pathLine: 'rgba(232,121,249,0.28)',
      decorColor: '#c084fc',
      accentGlow: '#e879f9'
    },
    pathWidth: 46,
    waypoints: [
      { x: -20, y: 150 },
      { x: 310, y: 150 },
      { x: 310, y: 440 },
      { x: 685, y: 440 },
      { x: 685, y: 165 },
      { x: 1020, y: 165 }
    ],
    scenery: [
      { type: 'rift', x: 155, y: 365, r: 30 },
      { type: 'rift', x: 500, y: 240, r: 34 },
      { type: 'rift', x: 845, y: 360, r: 30 },
      { type: 'rock', x: 500, y: 100, r: 20 },
      { type: 'rock', x: 145, y: 495, r: 18 }
    ]
  }
];

export const DIFFICULTIES = {
  casual: {
    id: 'casual',
    name: 'Casual Mode',
    waves: 12,
    rewardMin: 80,
    rewardMax: 120,
    startCash: 600,
    lives: 150,
    hpScale: 0.65,
    color: '#38bdf8',
    bossName: 'Rotting Brute',
    summary: 'Beginner-friendly 12-wave skirmish with extra cash, lives, and gentler foes.'
  },
  easy: {
    id: 'easy',
    name: 'Easy Mode',
    waves: 15,
    rewardMin: 130,
    rewardMax: 180,
    startCash: 525,
    lives: 125,
    hpScale: 0.82,
    color: '#4ade80',
    bossName: 'Scrap Golem',
    summary: 'Relaxed 15-wave training run with light armor & Wave 15 Scrap Golem.'
  },
  normal: {
    id: 'normal',
    name: 'Normal Mode',
    waves: 20,
    rewardMin: 200,
    rewardMax: 300,
    startCash: 450,
    lives: 100,
    hpScale: 1.0,
    color: '#22c55e',
    bossName: 'Grave Titan',
    summary: 'Zombies, Runners, Armored Brutes & Wave 20 Grave Titan.'
  },
  molten: {
    id: 'molten',
    name: 'Molten Mode',
    waves: 25,
    rewardMin: 600,
    rewardMax: 850,
    startCash: 525,
    lives: 100,
    hpScale: 1.25,
    color: '#f97316',
    bossName: 'Molten Overlord',
    summary: 'Burn-slow immune magma foes, Lava Hounds, Obsidian Golems & summoning Boss.'
  },
  poison: {
    id: 'poison',
    name: 'Poison Mode',
    waves: 40,
    rewardMin: 1500,
    rewardMax: 1800,
    startCash: 600,
    lives: 100,
    hpScale: 1.45,
    color: '#84cc16',
    bossName: 'Plague Colossus',
    summary: 'Acid Spitters (range debuff), Sludge Splitters (split on death) & Wave 40 Boss.'
  },
  nightmare: {
    id: 'nightmare',
    name: 'Nightmare Abyss',
    waves: 45,
    rewardMin: 1900,
    rewardMax: 2250,
    startCash: 700,
    lives: 100,
    hpScale: 1.75,
    color: '#a855f7',
    bossName: 'Abyssal Sovereign',
    summary: 'Void-armored elites, Camo Phase Stalkers, regenerating Husks & Wave 45 Boss.'
  },
  frostbite: {
    id: 'frostbite',
    name: 'Permafrost Siege',
    waves: 50,
    rewardMin: 2400,
    rewardMax: 2900,
    startCash: 750,
    lives: 100,
    hpScale: 2.05,
    color: '#67e8f9',
    bossName: 'Absolute Monarch',
    summary: 'Brutal 50-wave cryo assault with Camo Frost Wraiths, armored Behemoths & summoning Boss.'
  },
  apocalypse: {
    id: 'apocalypse',
    name: 'Omega Apocalypse',
    waves: 60,
    rewardMin: 3500,
    rewardMax: 4200,
    startCash: 850,
    lives: 85,
    hpScale: 2.18,
    color: '#f43f5e',
    bossName: 'Omega Singularity',
    summary: '60-wave endgame (no Camo): armored Vanguards, late-wave Regen Juggernauts & Wave 60 Boss.'
  }
};

export const DIFFICULTY_LIST = Object.values(DIFFICULTIES);

export const ENEMY_TYPES = {
  // Normal Mode
  zombie: {
    id: 'zombie',
    name: 'Zombie',
    hp: 48,
    speed: 52,
    armor: 0,
    reward: 12,
    damage: 3,
    radius: 11,
    color: '#65a30d',
    outline: '#365314',
    traits: []
  },
  runner: {
    id: 'runner',
    name: 'Runner',
    hp: 34,
    speed: 92,
    armor: 0,
    reward: 14,
    damage: 3,
    radius: 9.5,
    color: '#eab308',
    outline: '#713f12',
    traits: ['Fast']
  },
  armored_brute: {
    id: 'armored_brute',
    name: 'Armored Brute',
    hp: 155,
    speed: 38,
    armor: 0.42,
    reward: 26,
    damage: 6,
    radius: 14,
    color: '#94a3b8',
    outline: '#334155',
    traits: ['Armored']
  },
  iron_juggernaut: {
    id: 'iron_juggernaut',
    name: 'Iron Juggernaut',
    hp: 1150,
    speed: 30,
    armor: 0.45,
    reward: 160,
    damage: 25,
    radius: 21,
    color: '#64748b',
    outline: '#f8fafc',
    isBoss: true,
    traits: ['Mini-Boss', 'Armored']
  },
  grave_titan: {
    id: 'grave_titan',
    name: 'Grave Titan',
    hp: 5600,
    speed: 25,
    armor: 0.35,
    reward: 500,
    damage: 100,
    radius: 26,
    color: '#4d7c0f',
    outline: '#bef264',
    isBoss: true,
    traits: ['Final Boss', 'Armored']
  },

  // Molten Mode
  cinder_walker: {
    id: 'cinder_walker',
    name: 'Cinder Walker',
    hp: 75,
    speed: 56,
    armor: 0.1,
    reward: 15,
    damage: 4,
    radius: 11.5,
    color: '#ea580c',
    outline: '#7c2d12',
    burnSlowImmune: true,
    traits: ['Fire Immune']
  },
  lava_hound: {
    id: 'lava_hound',
    name: 'Lava Hound',
    hp: 55,
    speed: 105,
    armor: 0.05,
    reward: 17,
    damage: 4,
    radius: 10,
    color: '#f97316',
    outline: '#fef08a',
    burnSlowImmune: true,
    traits: ['Fast', 'Fire Immune']
  },
  obsidian_golem: {
    id: 'obsidian_golem',
    name: 'Obsidian Golem',
    hp: 290,
    speed: 34,
    armor: 0.62,
    reward: 36,
    damage: 8,
    radius: 15.5,
    color: '#27272a',
    outline: '#f97316',
    burnSlowImmune: true,
    traits: ['Heavy Armor', 'Fire Immune']
  },
  fire_imp: {
    id: 'fire_imp',
    name: 'Fire Minion',
    hp: 65,
    speed: 88,
    armor: 0,
    reward: 8,
    damage: 2,
    radius: 8,
    color: '#fb923c',
    outline: '#fde047',
    burnSlowImmune: true,
    traits: ['Summoned', 'Fire Immune']
  },
  magma_warden: {
    id: 'magma_warden',
    name: 'Magma Warden',
    hp: 2100,
    speed: 31,
    armor: 0.5,
    reward: 220,
    damage: 30,
    radius: 22,
    color: '#c2410c',
    outline: '#fdba74',
    isBoss: true,
    burnSlowImmune: true,
    traits: ['Mini-Boss', 'Armored', 'Fire Immune']
  },
  molten_overlord: {
    id: 'molten_overlord',
    name: 'Molten Overlord',
    hp: 12500,
    speed: 24,
    armor: 0.45,
    reward: 800,
    damage: 100,
    radius: 28,
    color: '#dc2626',
    outline: '#fde047',
    isBoss: true,
    burnSlowImmune: true,
    summonType: 'fire_imp',
    summonInterval: 4.5,
    summonCount: 2,
    traits: ['Final Boss', 'Summoner', 'Fire Immune']
  },

  // Poison Mode
  toxic_mutant: {
    id: 'toxic_mutant',
    name: 'Toxic Mutant',
    hp: 95,
    speed: 58,
    armor: 0.12,
    reward: 16,
    damage: 4,
    radius: 12,
    color: '#84cc16',
    outline: '#3f6212',
    traits: ['Toxic']
  },
  acid_spitter: {
    id: 'acid_spitter',
    name: 'Acid Spitter',
    hp: 120,
    speed: 62,
    armor: 0.1,
    reward: 24,
    damage: 5,
    radius: 12,
    color: '#a3e635',
    outline: '#14532d',
    rangeDebuffRadius: 120,
    rangeDebuffInterval: 3.8,
    traits: ['Range Debuff']
  },
  sludge_splitter: {
    id: 'sludge_splitter',
    name: 'Sludge Splitter',
    hp: 190,
    speed: 46,
    armor: 0.15,
    reward: 22,
    damage: 6,
    radius: 14.5,
    color: '#22c55e',
    outline: '#bef264',
    splitInto: 'mini_slime',
    splitCount: 2,
    traits: ['Splitter']
  },
  mini_slime: {
    id: 'mini_slime',
    name: 'Mini-Slime',
    hp: 58,
    speed: 78,
    armor: 0,
    reward: 8,
    damage: 2,
    radius: 8.5,
    color: '#4ade80',
    outline: '#166534',
    traits: ['Split Spawn']
  },
  venom_hulk: {
    id: 'venom_hulk',
    name: 'Venom Hulk',
    hp: 3200,
    speed: 30,
    armor: 0.35,
    reward: 280,
    damage: 35,
    radius: 23,
    color: '#15803d',
    outline: '#a3e635',
    isBoss: true,
    rangeDebuffRadius: 140,
    rangeDebuffInterval: 5.0,
    traits: ['Mini-Boss', 'Range Debuff']
  },
  plague_colossus: {
    id: 'plague_colossus',
    name: 'Plague Colossus',
    hp: 28000,
    speed: 22,
    armor: 0.4,
    reward: 1200,
    damage: 100,
    radius: 30,
    color: '#3f6212',
    outline: '#d9f99d',
    isBoss: true,
    splitInto: 'sludge_splitter',
    splitCount: 3,
    rangeDebuffRadius: 155,
    rangeDebuffInterval: 4.5,
    traits: ['Final Boss', 'Range Debuff', 'Splitter']
  },

  // Nightmare Abyss Mode
  void_elite: {
    id: 'void_elite',
    name: 'Void-Armored Elite',
    hp: 340,
    speed: 48,
    armor: 0.65,
    reward: 32,
    damage: 8,
    radius: 14.5,
    color: '#4c1d95',
    outline: '#c084fc',
    traits: ['Void Armor']
  },
  phase_stalker: {
    id: 'phase_stalker',
    name: 'Phase Stalker',
    hp: 135,
    speed: 112,
    armor: 0.15,
    reward: 25,
    damage: 6,
    radius: 10.5,
    color: '#7c3aed',
    outline: '#e9d5ff',
    camo: true,
    traits: ['Fast', 'Camo']
  },
  eldritch_husk: {
    id: 'eldritch_husk',
    name: 'Eldritch Husk',
    hp: 380,
    speed: 44,
    armor: 0.25,
    reward: 34,
    damage: 8,
    radius: 15,
    color: '#581c87',
    outline: '#f472b6',
    regenPerSec: 18,
    traits: ['Regen']
  },
  void_reaver: {
    id: 'void_reaver',
    name: 'Void Reaver',
    hp: 5200,
    speed: 33,
    armor: 0.55,
    reward: 360,
    damage: 40,
    radius: 24,
    color: '#3b0764',
    outline: '#e879f9',
    isBoss: true,
    regenPerSec: 45,
    traits: ['Mini-Boss', 'Void Armor', 'Regen']
  },
  abyssal_sovereign: {
    id: 'abyssal_sovereign',
    name: 'Abyssal Sovereign',
    hp: 48000,
    speed: 22,
    armor: 0.55,
    reward: 1800,
    damage: 100,
    radius: 31,
    color: '#1e1b4b',
    outline: '#f0abfc',
    isBoss: true,
    regenPerSec: 120,
    summonType: 'phase_stalker',
    summonInterval: 5.5,
    summonCount: 2,
    traits: ['Final Boss', 'Void Armor', 'Regen', 'Summoner']
  },

  // Beginner Modes (Casual & Easy)
  rotting_brute: {
    id: 'rotting_brute',
    name: 'Rotting Brute',
    hp: 1400,
    speed: 28,
    armor: 0.15,
    reward: 240,
    damage: 40,
    radius: 22,
    color: '#4d7c0f',
    outline: '#d9f99d',
    isBoss: true,
    traits: ['Final Boss']
  },
  scrap_golem: {
    id: 'scrap_golem',
    name: 'Scrap Golem',
    hp: 2600,
    speed: 26,
    armor: 0.28,
    reward: 350,
    damage: 55,
    radius: 24,
    color: '#64748b',
    outline: '#cbd5e1',
    isBoss: true,
    traits: ['Final Boss', 'Armored']
  },

  // Permafrost Siege Mode
  glacier_ravager: {
    id: 'glacier_ravager',
    name: 'Glacier Ravager',
    hp: 420,
    speed: 50,
    armor: 0.55,
    reward: 35,
    damage: 9,
    radius: 15,
    color: '#0284c7',
    outline: '#bae6fd',
    traits: ['Cryo Armor']
  },
  frost_wraith: {
    id: 'frost_wraith',
    name: 'Frost Wraith',
    hp: 175,
    speed: 116,
    armor: 0.2,
    reward: 28,
    damage: 7,
    radius: 11,
    color: '#38bdf8',
    outline: '#ecfeff',
    camo: true,
    traits: ['Fast', 'Camo']
  },
  cryo_behemoth: {
    id: 'cryo_behemoth',
    name: 'Cryo Behemoth',
    hp: 650,
    speed: 36,
    armor: 0.68,
    reward: 46,
    damage: 12,
    radius: 17,
    color: '#0369a1',
    outline: '#7dd3fc',
    rangeDebuffRadius: 130,
    rangeDebuffInterval: 4.5,
    traits: ['Heavy Armor', 'Range Debuff']
  },
  glacial_sentinel: {
    id: 'glacial_sentinel',
    name: 'Glacial Sentinel',
    hp: 7800,
    speed: 30,
    armor: 0.6,
    reward: 460,
    damage: 45,
    radius: 25,
    color: '#075985',
    outline: '#e0f2fe',
    isBoss: true,
    regenPerSec: 65,
    traits: ['Mini-Boss', 'Cryo Armor', 'Regen']
  },
  absolute_monarch: {
    id: 'absolute_monarch',
    name: 'Absolute Monarch',
    hp: 76000,
    speed: 21,
    armor: 0.62,
    reward: 2400,
    damage: 100,
    radius: 32,
    color: '#0c4a6e',
    outline: '#67e8f9',
    isBoss: true,
    regenPerSec: 180,
    summonType: 'frost_wraith',
    summonInterval: 5.0,
    summonCount: 2,
    rangeDebuffRadius: 165,
    rangeDebuffInterval: 5.2,
    traits: ['Final Boss', 'Cryo Armor', 'Regen', 'Summoner', 'Range Debuff']
  },

  // Omega Apocalypse Mode (No Camo; Regen introduced only after early waves)
  omega_vanguard: {
    id: 'omega_vanguard',
    name: 'Omega Vanguard',
    hp: 215,
    speed: 48,
    armor: 0.3,
    reward: 24,
    damage: 7,
    radius: 13.5,
    color: '#be123c',
    outline: '#fda4af',
    traits: ['Armored']
  },
  omega_warden: {
    id: 'omega_warden',
    name: 'Omega Warden',
    hp: 6200,
    speed: 30,
    armor: 0.48,
    reward: 420,
    damage: 40,
    radius: 24,
    color: '#9f1239',
    outline: '#fecdd3',
    isBoss: true,
    traits: ['Mini-Boss', 'Heavy Armor']
  },
  omega_juggernaut: {
    id: 'omega_juggernaut',
    name: 'Omega Juggernaut',
    hp: 660,
    speed: 44,
    armor: 0.66,
    reward: 46,
    damage: 12,
    radius: 16.5,
    color: '#9f1239',
    outline: '#fda4af',
    regenPerSec: 28,
    traits: ['Heavy Armor', 'Regen']
  },
  quantum_stalker: {
    id: 'quantum_stalker',
    name: 'Quantum Striker',
    hp: 185,
    speed: 108,
    armor: 0.16,
    reward: 28,
    damage: 7,
    radius: 11,
    color: '#e11d48',
    outline: '#fef08a',
    camo: false,
    traits: ['Ultra-Fast']
  },
  solar_splitter: {
    id: 'solar_splitter',
    name: 'Solar Splitter',
    hp: 460,
    speed: 52,
    armor: 0.32,
    reward: 38,
    damage: 10,
    radius: 15.5,
    color: '#ea580c',
    outline: '#fde047',
    burnSlowImmune: true,
    splitInto: 'quantum_stalker',
    splitCount: 2,
    traits: ['Fire Immune', 'Splitter']
  },
  omega_harbinger: {
    id: 'omega_harbinger',
    name: 'Omega Harbinger',
    hp: 10800,
    speed: 31,
    armor: 0.62,
    reward: 600,
    damage: 50,
    radius: 26,
    color: '#881337',
    outline: '#fb7185',
    isBoss: true,
    regenPerSec: 95,
    rangeDebuffRadius: 150,
    rangeDebuffInterval: 4.8,
    traits: ['Mini-Boss', 'Heavy Armor', 'Regen', 'Range Debuff']
  },
  omega_singularity: {
    id: 'omega_singularity',
    name: 'Omega Singularity',
    hp: 115000,
    speed: 20,
    armor: 0.64,
    reward: 3500,
    damage: 100,
    radius: 34,
    color: '#4c0519',
    outline: '#fde047',
    isBoss: true,
    burnSlowImmune: true,
    regenPerSec: 240,
    summonType: 'quantum_stalker',
    summonInterval: 4.8,
    summonCount: 3,
    rangeDebuffRadius: 170,
    rangeDebuffInterval: 5.0,
    traits: ['Final Boss', 'Heavy Armor', 'Regen', 'Summoner', 'Range Debuff', 'Fire Immune']
  }
};

export const MODIFIER_POOL = [
  {
    id: 'atk_speed',
    label: 'ATK SPD',
    title: '+5% Attack Speed',
    icon: '⚡',
    type: 'buff',
    stat: 'attackSpeed',
    delta: 0.05,
    desc: 'All towers fire 5% faster (stacks).'
  },
  {
    id: 'atk_range',
    label: 'ATK RNG',
    title: '-5% Attack Range',
    icon: '🎯',
    type: 'debuff',
    stat: 'attackRange',
    delta: -0.05,
    desc: 'All towers lose 5% range (stacks).'
  },
  {
    id: 'atk_damage',
    label: 'ATK DMG',
    title: '+10% Attack Damage',
    icon: '💥',
    type: 'buff',
    stat: 'attackDamage',
    delta: 0.1,
    desc: 'All towers deal 10% more damage (stacks).'
  },
  {
    id: 'enemy_speed',
    label: 'ENEMY SPD',
    title: '+15% Enemy Speed',
    icon: '💨',
    type: 'debuff',
    stat: 'enemySpeed',
    delta: 0.15,
    desc: 'All enemies move 15% faster (stacks).'
  },
  {
    id: 'cash_kill',
    label: 'KILL CASH',
    title: '+10% Cash Per Kill',
    icon: '💵',
    type: 'buff',
    stat: 'cashPerKill',
    delta: 0.1,
    desc: 'Earn 10% more cash per enemy kill (stacks).'
  },
  {
    id: 'upgrade_cost',
    label: 'UPG COST',
    title: '-10% Upgrade Cost',
    icon: '🔧',
    type: 'buff',
    stat: 'upgradeCost',
    delta: -0.1,
    desc: 'Tower upgrades cost 10% less cash (stacks).'
  },
  {
    id: 'enemy_hp',
    label: 'ENEMY HP',
    title: '+15% Enemy HP',
    icon: '🛡',
    type: 'debuff',
    stat: 'enemyHp',
    delta: 0.15,
    desc: 'All enemies spawn with 15% more HP (stacks).'
  },
  {
    id: 'crit_chance',
    label: 'CRIT',
    title: '+8% Crit Chance',
    icon: '✦',
    type: 'buff',
    stat: 'critChance',
    delta: 0.08,
    desc: 'Towers gain +8% chance for 1.75x critical hits (stacks).'
  },
  {
    id: 'deadly_enemy_hp',
    label: 'ENEMY HP',
    title: '+30% Enemy HP',
    icon: '☠',
    type: 'debuff',
    deadly: true,
    stat: 'enemyHp',
    delta: 0.3,
    desc: 'DEADLY: All enemies spawn with +30% max health!'
  },
  {
    id: 'deadly_atk_speed',
    label: 'ATK SPD',
    title: '-40% Attack Speed',
    icon: '⛓',
    type: 'debuff',
    deadly: true,
    stat: 'attackSpeed',
    delta: -0.4,
    desc: 'DEADLY: All towers attack 40% slower!'
  },
  {
    id: 'deadly_atk_damage',
    label: 'ATK DMG',
    title: '-25% Attack Damage',
    icon: '🩸',
    type: 'debuff',
    deadly: true,
    stat: 'attackDamage',
    delta: -0.25,
    desc: 'DEADLY: All towers deal 25% less damage!'
  },
  {
    id: 'deadly_atk_range',
    label: 'ATK RNG',
    title: '-25% Attack Range',
    icon: '🌫',
    type: 'debuff',
    deadly: true,
    stat: 'attackRange',
    delta: -0.25,
    desc: 'DEADLY: Dense fog cuts all tower range by 25%!'
  },
  {
    id: 'deadly_enemy_speed',
    label: 'ENEMY SPD',
    title: '+30% Enemy Speed',
    icon: '🔥',
    type: 'debuff',
    deadly: true,
    stat: 'enemySpeed',
    delta: 0.3,
    desc: 'DEADLY: Frenzied enemies sprint 30% faster!'
  },
  {
    id: 'deadly_upg_cost',
    label: 'UPG COST',
    title: '+35% Upgrade Cost',
    icon: '💸',
    type: 'debuff',
    deadly: true,
    stat: 'upgradeCost',
    delta: 0.35,
    desc: 'DEADLY: Supply shortage increases upgrade costs by 35%!'
  },
  {
    id: 'deadly_cash_cut',
    label: 'KILL CASH',
    title: '-25% Cash Per Kill',
    icon: '📉',
    type: 'debuff',
    deadly: true,
    stat: 'cashPerKill',
    delta: -0.25,
    desc: 'DEADLY: Kill bounties drop by 25%!'
  }
];

export function generateWaveDefinition(modeId, waveNum) {
  const mode = DIFFICULTIES[modeId] || DIFFICULTIES.normal;
  const total = mode.waves;
  const progress = waveNum / total;
  const hpMult = mode.hpScale * (1 + (waveNum - 1) * 0.145 + Math.pow(progress, 2.2) * 1.4);
  const groups = [];

  if (modeId === 'casual') {
    const baseCount = Math.round(5 + waveNum * 1.0);
    groups.push({ type: 'zombie', count: baseCount, interval: Math.max(0.45, 1.05 - waveNum * 0.03), hpMult });
    if (waveNum >= 4) {
      groups.push({ type: 'runner', count: Math.round(2 + waveNum * 0.5), interval: 0.65, delay: 2.0, hpMult });
    }
    if (waveNum === total) {
      groups.push({ type: 'rotting_brute', count: 1, interval: 1, delay: 3.5, hpMult: mode.hpScale });
    }
  } else if (modeId === 'easy') {
    const baseCount = Math.round(6 + waveNum * 1.15);
    groups.push({ type: 'zombie', count: baseCount, interval: Math.max(0.36, 0.95 - waveNum * 0.025), hpMult });
    if (waveNum >= 3) {
      groups.push({ type: 'runner', count: Math.round(2 + waveNum * 0.6), interval: 0.55, delay: 1.8, hpMult });
    }
    if (waveNum >= 8) {
      groups.push({ type: 'armored_brute', count: Math.round(1 + (waveNum - 7) * 0.35), interval: 1.5, delay: 2.8, hpMult });
    }
    if (waveNum === total) {
      groups.push({ type: 'scrap_golem', count: 1, interval: 1, delay: 3.8, hpMult: mode.hpScale });
    }
  } else if (modeId === 'normal') {
    const baseCount = Math.round(7 + waveNum * 1.3);
    groups.push({ type: 'zombie', count: baseCount, interval: Math.max(0.28, 0.85 - waveNum * 0.025), hpMult });
    if (waveNum >= 3) {
      groups.push({ type: 'runner', count: Math.round(3 + waveNum * 0.75), interval: 0.45, delay: 1.5, hpMult });
    }
    if (waveNum >= 6) {
      groups.push({ type: 'armored_brute', count: Math.round(1 + (waveNum - 5) * 0.45), interval: 1.3, delay: 2.5, hpMult });
    }
    if (waveNum === 10) {
      groups.push({ type: 'iron_juggernaut', count: 1, interval: 1, delay: 3.5, hpMult: mode.hpScale });
    }
    if (waveNum === total) {
      groups.push({ type: 'grave_titan', count: 1, interval: 1, delay: 4.0, hpMult: mode.hpScale });
    }
  } else if (modeId === 'molten') {
    groups.push({ type: 'cinder_walker', count: Math.round(8 + waveNum * 1.2), interval: Math.max(0.26, 0.8 - waveNum * 0.02), hpMult });
    if (waveNum >= 2) {
      groups.push({ type: 'lava_hound', count: Math.round(4 + waveNum * 0.7), interval: 0.38, delay: 1.2, hpMult });
    }
    if (waveNum >= 5) {
      groups.push({ type: 'obsidian_golem', count: Math.round(1 + (waveNum - 4) * 0.45), interval: 1.35, delay: 2.4, hpMult });
    }
    if (waveNum === 10 || waveNum === 20) {
      groups.push({ type: 'magma_warden', count: waveNum === 20 ? 2 : 1, interval: 4.0, delay: 3.5, hpMult: mode.hpScale * (waveNum === 20 ? 1.35 : 1) });
    }
    if (waveNum === total) {
      groups.push({ type: 'molten_overlord', count: 1, interval: 1, delay: 4.5, hpMult: mode.hpScale });
    }
  } else if (modeId === 'poison') {
    groups.push({ type: 'toxic_mutant', count: Math.round(8 + waveNum * 1.0), interval: Math.max(0.24, 0.78 - waveNum * 0.015), hpMult });
    if (waveNum >= 4) {
      groups.push({ type: 'acid_spitter', count: Math.round(2 + waveNum * 0.35), interval: 0.95, delay: 1.6, hpMult });
    }
    if (waveNum >= 7) {
      groups.push({ type: 'sludge_splitter', count: Math.round(2 + (waveNum - 6) * 0.35), interval: 1.15, delay: 2.4, hpMult });
    }
    if (waveNum === 10 || waveNum === 20 || waveNum === 30) {
      const mbScale = 1 + (waveNum / 10 - 1) * 0.65;
      groups.push({ type: 'venom_hulk', count: waveNum === 30 ? 2 : 1, interval: 4.5, delay: 3.5, hpMult: mode.hpScale * mbScale });
    }
    if (waveNum === total) {
      groups.push({ type: 'plague_colossus', count: 1, interval: 1, delay: 4.5, hpMult: mode.hpScale });
    }
  } else if (modeId === 'nightmare') {
    groups.push({ type: 'void_elite', count: Math.round(5 + waveNum * 0.7), interval: Math.max(0.32, 0.9 - waveNum * 0.014), hpMult });
    if (waveNum >= 3) {
      groups.push({ type: 'phase_stalker', count: Math.round(4 + waveNum * 0.55), interval: 0.42, delay: 1.4, hpMult });
    }
    if (waveNum >= 6) {
      groups.push({ type: 'eldritch_husk', count: Math.round(2 + (waveNum - 5) * 0.4), interval: 1.1, delay: 2.2, hpMult });
    }
    if (waveNum === 10 || waveNum === 20 || waveNum === 30 || waveNum === 40) {
      const mbScale = 1 + (waveNum / 10 - 1) * 0.6;
      groups.push({ type: 'void_reaver', count: waveNum >= 30 ? 2 : 1, interval: 4.5, delay: 3.5, hpMult: mode.hpScale * mbScale });
    }
    if (waveNum === total) {
      groups.push({ type: 'abyssal_sovereign', count: 1, interval: 1, delay: 4.5, hpMult: mode.hpScale });
    }
  } else if (modeId === 'frostbite') {
    groups.push({ type: 'glacier_ravager', count: Math.round(6 + waveNum * 0.72), interval: Math.max(0.28, 0.85 - waveNum * 0.012), hpMult });
    if (waveNum >= 3) {
      groups.push({ type: 'frost_wraith', count: Math.round(4 + waveNum * 0.55), interval: 0.38, delay: 1.4, hpMult });
    }
    if (waveNum >= 6) {
      groups.push({ type: 'cryo_behemoth', count: Math.round(2 + (waveNum - 5) * 0.38), interval: 1.15, delay: 2.2, hpMult });
    }
    if (waveNum % 10 === 0 && waveNum < total) {
      const mbScale = 1 + (waveNum / 10 - 1) * 0.65;
      groups.push({ type: 'glacial_sentinel', count: waveNum >= 30 ? 2 : 1, interval: 4.5, delay: 3.5, hpMult: mode.hpScale * mbScale });
    }
    if (waveNum === total) {
      groups.push({ type: 'absolute_monarch', count: 1, interval: 1, delay: 4.5, hpMult: mode.hpScale });
    }
  } else {
    // apocalypse (No Camo; no Regen on early waves 1-14, ramps hard from Wave 15-60)
    groups.push({ type: 'omega_vanguard', count: Math.round(6 + waveNum * 0.72), interval: Math.max(0.28, 0.85 - waveNum * 0.01), hpMult });
    if (waveNum >= 4) {
      groups.push({ type: 'quantum_stalker', count: Math.round(3 + waveNum * 0.52), interval: 0.38, delay: 1.4, hpMult });
    }
    if (waveNum >= 8) {
      groups.push({ type: 'solar_splitter', count: Math.round(2 + (waveNum - 7) * 0.34), interval: 1.1, delay: 2.2, hpMult });
    }
    if (waveNum >= 15) {
      groups.push({ type: 'omega_juggernaut', count: Math.round(2 + (waveNum - 14) * 0.42), interval: 1.15, delay: 2.8, hpMult });
    }
    if (waveNum === 10) {
      groups.push({ type: 'omega_warden', count: 1, interval: 1, delay: 3.5, hpMult: mode.hpScale });
    } else if (waveNum % 10 === 0 && waveNum < total) {
      const mbScale = 1 + (waveNum / 10 - 1) * 0.68;
      groups.push({ type: 'omega_harbinger', count: waveNum >= 30 ? 2 : 1, interval: 4.2, delay: 3.5, hpMult: mode.hpScale * mbScale });
    }
    if (waveNum === total) {
      groups.push({ type: 'omega_singularity', count: 1, interval: 1, delay: 4.5, hpMult: mode.hpScale });
    }
  }

  return {
    waveNum,
    groups,
    clearBonus: Math.round(65 + waveNum * 18 * (mode.hpScale * 0.85))
  };
}
