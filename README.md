# Bastion Protocol — Tower Defense PWA

A complete, mobile-friendly Progressive Web App (PWA) Tower Defense game built with modular Vanilla ES6 JavaScript, HTML5 Canvas, procedural SVG icons, and a zero-dependency Web Audio API synthesizer. Ready to deploy directly to **GitHub Pages** with relative `./` paths and zero external assets.

## Features
- **PWA & Offline Ready:** Valid `manifest.json`, generated SVG app icons, offline service worker (`sw.js`), and responsive portrait/landscape touch + mouse controls.
- **Persistent Auto-Save (`localStorage`):**
  - Automatically saves Meta-Coins, unlocked towers, 6-slot loadout, and audio preferences.
  - Automatically saves active match state at the end of every wave and on tab hide/exit, enabling **"Resume Saved Match"** from the main menu.
- **8 Multi-Tier Towers (4 Visual & Stat Levels Each):** Scout, Sniper, Frost Mage, Mortar, Pyromancer, Tesla Coil, Turret, and Railgunner — each with unique upgrade names, distinct procedural SVG tier icons, and evolving Canvas geometry.
- **3 Distinct Maps & 4 Difficulty Modes:**
  - Maps: *Grassland Switchbacks*, *Volcanic Caldera*, *Toxic Foundry*.
  - Modes: *Normal (20 Waves)*, *Molten (25 Waves)*, *Poison (40 Waves)*, *Nightmare Abyss (45 Waves)* with proportional partial loss rewards.
- **Stacking 5-Wave Modifier Roulette:** Every 5 waves triggers a permanent, stacking global buff/debuff with HUD badges.
- **Live Combat Telemetry:** Floating enemy health/trait inspection tooltip, pinned Major Boss Health Bar, and an edge-of-screen live Tower DPS Counter (theoretical DPS, live rolling DPS, total damage, kills, and modified stats).
- **Procedural Web Audio Synthesizer (`js/soundEngine.js`):** Zero `.mp3`/`.wav` files; all gunfire, railgun sweeps, frost chimes, flamethrower whooshes, tesla zaps, mortar explosions, coin chimes, roulette ticks, and boss alarms are synthesized live via `AudioContext`.

## Deploy to GitHub Pages
1. Push this repository to GitHub.
2. Go to **Settings → Pages** and set the source branch to `main` (root `/`).
3. Open your GitHub Pages URL — works on desktop and installs cleanly as a PWA on iOS/Android.
