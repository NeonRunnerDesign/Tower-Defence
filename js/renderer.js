import { TOWERS, WORLD_HEIGHT, WORLD_WIDTH } from './data.js';

/**
 * Procedural HTML5 Canvas renderer for maps, 4-tier towers, enemies, projectiles, beams, and VFX.
 */
export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(rect.width * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(rect.height * this.dpr));

    const scaleX = rect.width / WORLD_WIDTH;
    const scaleY = rect.height / WORLD_HEIGHT;
    this.scale = Math.min(scaleX, scaleY);
    this.offsetX = (rect.width - WORLD_WIDTH * this.scale) * 0.5;
    this.offsetY = (rect.height - WORLD_HEIGHT * this.scale) * 0.5;
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - this.offsetX) / this.scale,
      y: (clientY - rect.top - this.offsetY) / this.scale
    };
  }

  worldToScreen(wx, wy) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + this.offsetX + wx * this.scale,
      y: rect.top + this.offsetY + wy * this.scale
    };
  }

  render(engine) {
    const ctx = this.ctx;
    const w = this.canvas.width / this.dpr;
    const h = this.canvas.height / this.dpr;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Letterbox backdrop
    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, w, h);

    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    // Clip to logical world
    ctx.beginPath();
    ctx.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.clip();

    this._drawMap(ctx, engine.map, engine.simTime);
    this._drawHazards(ctx, engine.hazards, engine.simTime);
    this._drawTowers(ctx, engine);
    this._drawEnemies(ctx, engine.enemies, engine.hoveredEnemyId, engine.simTime);
    this._drawProjectiles(ctx, engine.projectiles);
    this._drawBeams(ctx, engine.beams);
    this._drawParticles(ctx, engine.particles);
    this._drawFloatingTexts(ctx, engine.floatingTexts);
    this._drawPlacementPreview(ctx, engine);

    ctx.restore();
  }

  _drawMap(ctx, map, time) {
    const th = map.theme;
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Subtle tactical grid
    ctx.strokeStyle = th.bgAccent;
    ctx.lineWidth = 1;
    for (let x = 0; x <= WORLD_WIDTH; x += 50) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, WORLD_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= WORLD_HEIGHT; y += 50) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WORLD_WIDTH, y);
      ctx.stroke();
    }

    // Scenery props
    for (const s of map.scenery) {
      ctx.save();
      ctx.translate(s.x, s.y);
      if (s.type === 'tree') {
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.arc(4, 5, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#14532d';
        ctx.beginPath();
        ctx.arc(0, 0, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#166534';
        ctx.beginPath();
        ctx.arc(-4, -4, s.r * 0.65, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.type === 'rock') {
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.arc(0, 0, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(-3, -3, s.r * 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.type === 'lava' || s.type === 'vat') {
        const pulse = 0.85 + Math.sin(time * 3 + s.x) * 0.15;
        ctx.fillStyle = s.type === 'lava' ? '#7c2d12' : '#1e293b';
        ctx.beginPath();
        ctx.arc(0, 0, s.r + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = s.type === 'lava' ? '#f97316' : '#84cc16';
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(0, 0, s.r * 0.82, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = s.type === 'lava' ? '#fef08a' : '#d9f99d';
        ctx.beginPath();
        ctx.arc(-4, -3, s.r * 0.35, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.type === 'crate') {
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.fillRect(-s.r, -s.r, s.r * 2, s.r * 2);
        ctx.strokeRect(-s.r, -s.r, s.r * 2, s.r * 2);
      } else if (s.type === 'ice') {
        ctx.fillStyle = '#0284c7';
        ctx.strokeStyle = '#bae6fd';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3 - Math.PI / 6;
          const rad = k % 2 === 0 ? s.r : s.r * 0.62;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (s.type === 'oasis') {
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(0, 0, s.r + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.arc(0, 0, s.r * 0.78, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#bae6fd';
        ctx.beginPath();
        ctx.arc(-5, -4, s.r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.type === 'pillar') {
        ctx.fillStyle = '#92400e';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.arc(0, 0, s.r * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.type === 'node') {
        const pulse = 0.75 + Math.sin(time * 4 + s.x) * 0.25;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.fillRect(-s.r * 0.85, -s.r * 0.85, s.r * 1.7, s.r * 1.7);
        ctx.strokeRect(-s.r * 0.85, -s.r * 0.85, s.r * 1.7, s.r * 1.7);
        ctx.fillStyle = '#38bdf8';
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(0, 0, s.r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else if (s.type === 'rift') {
        const pulse = 0.8 + Math.sin(time * 3.5 + s.y) * 0.2;
        ctx.fillStyle = '#2e1065';
        ctx.beginPath();
        ctx.arc(0, 0, s.r + 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#a855f7';
        ctx.globalAlpha = pulse;
        ctx.beginPath();
        ctx.arc(0, 0, s.r * 0.76, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f0abfc';
        ctx.beginPath();
        ctx.arc(0, 0, s.r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Road / Path outer border
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = th.pathOuter;
    ctx.lineWidth = map.pathWidth + 8;
    ctx.beginPath();
    map.waypoints.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    // Road inner surface
    ctx.strokeStyle = th.pathInner;
    ctx.lineWidth = map.pathWidth;
    ctx.stroke();

    // Dashed centerline
    ctx.save();
    ctx.strokeStyle = th.pathLine;
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 14]);
    ctx.stroke();
    ctx.restore();

    // Start & Base indicators
    const first = map.waypoints[0];
    const last = map.waypoints[map.waypoints.length - 1];
    const startX = Math.max(18, Math.min(WORLD_WIDTH - 18, first.x));
    const startY = Math.max(18, Math.min(WORLD_HEIGHT - 18, first.y));
    const endX = Math.max(22, Math.min(WORLD_WIDTH - 22, last.x));
    const endY = Math.max(22, Math.min(WORLD_HEIGHT - 22, last.y));

    ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
    ctx.beginPath();
    ctx.arc(startX, startY, 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(endX, endY, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  _drawHazards(ctx, hazards, time) {
    for (const h of hazards) {
      const alpha = Math.min(0.65, h.life / h.maxLife);
      const grad = ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, h.radius);
      grad.addColorStop(0, `rgba(254, 240, 138, ${alpha})`);
      grad.addColorStop(0.5, `rgba(249, 115, 22, ${alpha * 0.85})`);
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.radius * (0.95 + Math.sin(time * 12) * 0.05), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawTowers(ctx, engine) {
    const selectedId = engine.selectedTowerId;

    // Draw selected tower range ring underneath
    const selected = engine.getSelectedTower();
    if (selected) {
      const stats = engine.getTowerStats(selected);
      ctx.save();
      ctx.beginPath();
      ctx.arc(selected.x, selected.y, stats.range, 0, Math.PI * 2);
      ctx.fillStyle = stats.rangeDebuffed ? 'rgba(163, 230, 53, 0.1)' : 'rgba(56, 189, 248, 0.1)';
      ctx.fill();
      ctx.strokeStyle = stats.rangeDebuffed ? 'rgba(163, 230, 53, 0.7)' : 'rgba(56, 189, 248, 0.7)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 6]);
      ctx.stroke();
      ctx.restore();
    }

    for (const t of engine.towers) {
      const def = TOWERS[t.typeId];
      const lv = t.tier; // 0..4
      ctx.save();
      ctx.translate(t.x, t.y);

      // Lv 2..4 Aura rings
      if (lv === 4) {
        ctx.save();
        ctx.rotate(engine.simTime * 1.2);
        ctx.strokeStyle = '#fde047';
        ctx.globalAlpha = 0.82;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 23, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.rotate(-engine.simTime * 0.8);
        ctx.strokeStyle = def.color;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, 19.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (lv === 3) {
        ctx.save();
        ctx.rotate(engine.simTime * 0.9);
        ctx.strokeStyle = def.color;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (lv === 2) {
        ctx.strokeStyle = def.color;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Selection highlight
      if (t.id === selectedId) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Base platform (upgrades from circle -> octagon/armor plate)
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = lv >= 2 ? def.accent : '#475569';
      ctx.lineWidth = lv >= 2 ? 2.2 : 1.5;
      if (lv >= 2) {
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          const px = Math.cos(a) * 16.5;
          const py = Math.sin(a) * 16.5;
          k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Acid range debuff visual ring
      if (t.rangeDebuffTimer > 0) {
        ctx.strokeStyle = '#a3e635';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Turret body rotated toward target
      ctx.rotate(t.angle);
      const recoilOffset = -t.recoil * 3;
      this._drawTowerBody(ctx, t, def, lv, recoilOffset, engine.simTime);

      ctx.restore();

      // Small upgrade pips under tower (0 pips at Lv 0, up to 4 pips at Lv 4)
      for (let p = 0; p < lv; p++) {
        const px = t.x - (lv - 1) * 3.5 + p * 7;
        const py = t.y + 20;
        ctx.fillStyle = lv === 4 ? '#fde047' : def.color;
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawTowerBody(ctx, t, def, lv, recoil, time) {
    const c = def.color;
    const a = def.accent;

    if (t.typeId === 'scout') {
      ctx.fillStyle = a;
      if (lv === 0) {
        ctx.fillRect(4 + recoil, -2.5, 13, 5);
      } else if (lv === 1) {
        ctx.fillRect(4 + recoil, -6.5, 14, 4);
        ctx.fillRect(4 + recoil, 2.5, 14, 4);
      } else if (lv === 2) {
        ctx.fillRect(3 + recoil, -3.5, 17, 7);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(8 + recoil, -5.5, 5, 11);
      } else {
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(3 + recoil, -7, 17, 4.5);
        ctx.fillRect(3 + recoil, 2.5, 17, 4.5);
        ctx.fillStyle = c;
        ctx.fillRect(7 + recoil, -8, 6, 16);
      }
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5 + lv * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (t.typeId === 'sniper') {
      const len = 18 + lv * 3;
      ctx.fillStyle = a;
      ctx.fillRect(2 + recoil, -2, len, 4);
      if (lv >= 2) {
        ctx.fillStyle = c;
        ctx.fillRect(len - 2 + recoil, -4.5, 5, 9); // muzzle brake
      }
      if (lv >= 1) {
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.arc(4, -6.5, 3, 0, Math.PI * 2); // thermal scope
        ctx.fill();
      }
      ctx.fillStyle = c;
      ctx.fillRect(-9, -7, 15, 14);
    } else if (t.typeId === 'frost') {
      ctx.rotate(time * (0.8 + lv * 0.4));
      const spikes = lv + 4;
      ctx.fillStyle = c;
      ctx.strokeStyle = a;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const ang = (i * Math.PI) / spikes;
        const rad = i % 2 === 0 ? 12 + lv * 1.4 : 5.5;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ecfeff';
      ctx.beginPath();
      ctx.arc(0, 0, 4 + lv * 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (t.typeId === 'mortar') {
      const w = 9 + lv * 2;
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(0, 0, 11 + lv * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c;
      ctx.strokeStyle = a;
      ctx.lineWidth = 1.2;
      ctx.fillRect(-3 + recoil, -w / 2, 17 + lv * 1.5, w);
      ctx.strokeRect(-3 + recoil, -w / 2, 17 + lv * 1.5, w);
      if (lv === 3) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(-2, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (t.typeId === 'pyro') {
      const nozzleCol = lv >= 2 ? '#38bdf8' : '#f97316';
      ctx.fillStyle = c;
      ctx.fillRect(-9, -8, 16, 16);
      if (lv >= 1) {
        ctx.fillStyle = nozzleCol;
        ctx.fillRect(-6, -11, 10, 3.5);
        ctx.fillRect(-6, 7.5, 10, 3.5);
      }
      ctx.fillStyle = a;
      ctx.fillRect(5 + recoil, -4 - lv * 0.7, 12, 8 + lv * 1.4);
      ctx.fillStyle = nozzleCol;
      ctx.fillRect(15 + recoil, -3 - lv * 0.6, 4, 6 + lv * 1.2);
    } else if (t.typeId === 'tesla') {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(0, 0, 10 + lv, 0, Math.PI * 2);
      ctx.fill();
      // Concentric glowing coils
      for (let r = 0; r <= lv; r++) {
        ctx.strokeStyle = a;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 5 + r * 3.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5 + Math.sin(time * 16) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (t.typeId === 'turret') {
      const barrels = lv === 0 ? [0] : lv === 1 ? [-4, 4] : [-6.5, -2.2, 2.2, 6.5];
      ctx.fillStyle = a;
      for (const by of barrels) {
        ctx.fillRect(4 + recoil, by - 1.5, 16 + lv, 3);
      }
      ctx.fillStyle = c;
      ctx.fillRect(-10, -10, 17, 20);
      if (lv >= 2) {
        // Heat-vent glow
        ctx.fillStyle = lv === 3 ? '#f97316' : '#fde047';
        ctx.fillRect(-7, -6, 6, 12);
      }
    } else if (t.typeId === 'railgunner') {
      // Twin electromagnetic rails
      ctx.fillStyle = a;
      ctx.fillRect(2 + recoil, -6.5, 22 + lv * 2, 3.5);
      ctx.fillRect(2 + recoil, 3, 22 + lv * 2, 3.5);
      // Glowing energy core channel
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(4 + recoil, -1.8, 20 + lv * 2, 3.6);
      // Electromagnetic rail rings
      for (let r = 0; r <= lv; r++) {
        ctx.fillStyle = '#818cf8';
        ctx.fillRect(6 + r * 4.5 + recoil, -8, 2.2, 16);
      }
      ctx.fillStyle = c;
      ctx.fillRect(-11, -9, 15, 18);
    }

    // Muzzle flash
    if (t.muzzleFlash > 0.2 && (t.typeId === 'scout' || t.typeId === 'turret' || t.typeId === 'sniper')) {
      ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.beginPath();
      ctx.arc(20, 0, 4.5 * t.muzzleFlash, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawEnemies(ctx, enemies, hoveredId, time) {
    for (const e of enemies) {
      if (e.dead) continue;
      ctx.save();
      ctx.translate(e.x, e.y);

      if (e.camo) ctx.globalAlpha = 0.55 + Math.sin(time * 6) * 0.15;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(2, 3, e.radius, 0, Math.PI * 2);
      ctx.fill();

      // Boss outer aura
      if (e.isBoss) {
        ctx.strokeStyle = e.outline;
        ctx.lineWidth = 2.5;
        ctx.globalAlpha = 0.65;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 5 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Hover highlight
      if (e.id === hoveredId) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Main body
      ctx.fillStyle = e.hitFlash > 0.3 ? '#ffffff' : e.color;
      ctx.strokeStyle = e.outline;
      ctx.lineWidth = e.isBoss ? 3 : 2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Armor plate inner hex/ring
      if (e.armor >= 0.35) {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius * 0.62, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Status overlays (Freeze, Slow, Burn, Stun)
      if (e.freezeTimer > 0) {
        ctx.fillStyle = 'rgba(103, 232, 249, 0.55)';
        ctx.fillRect(-e.radius, -e.radius, e.radius * 2, e.radius * 2);
      } else if (e.slowTimer > 0) {
        ctx.strokeStyle = '#67e8f9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (e.burnStacks.length > 0) {
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(0, -e.radius * 0.5, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      if (e.stunTimer > 0) {
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, -e.radius - 4);
        ctx.lineTo(0, -e.radius - 9);
        ctx.lineTo(6, -e.radius - 4);
        ctx.stroke();
      }

      // Health bar above non-full enemies (or bosses)
      if (e.hp < e.maxHp || e.isBoss) {
        const bw = Math.max(22, e.radius * 2.1);
        const bh = e.isBoss ? 5 : 3.5;
        const bx = -bw / 2;
        const by = -e.radius - 9;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.fillRect(bx, by, bw, bh);
        const pct = Math.max(0, e.hp / e.maxHp);
        ctx.fillStyle = pct > 0.5 ? '#22c55e' : pct > 0.25 ? '#f59e0b' : '#ef4444';
        ctx.fillRect(bx, by, bw * pct, bh);
      }

      ctx.restore();
    }
  }

  _drawProjectiles(ctx, projectiles) {
    for (const p of projectiles) {
      ctx.save();
      if (p.kind === 'mortar') {
        // Ground shadow
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 6, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Arcing shell
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y - p.arcZ, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'frost') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = '#67e8f9';
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-5, -4);
        ctx.lineTo(-3, 0);
        ctx.lineTo(-5, 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawBeams(ctx, beams) {
    for (const b of beams) {
      const alpha = Math.max(0, b.life / b.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (b.kind === 'tracer') {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
      } else if (b.kind === 'rail') {
        ctx.lineCap = 'round';
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width * (0.6 + alpha * 0.6);
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        ctx.strokeStyle = b.core;
        ctx.lineWidth = Math.max(2, b.width * 0.4);
        ctx.stroke();
      } else if (b.kind === 'lightning') {
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let i = 0; i < b.points.length - 1; i++) {
          const p1 = b.points[i];
          const p2 = b.points[i + 1];
          const midX = (p1.x + p2.x) * 0.5 + (Math.random() - 0.5) * 14;
          const midY = (p1.y + p2.y) * 0.5 + (Math.random() - 0.5) * 14;
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(midX, midY);
          ctx.lineTo(p2.x, p2.y);
        }
        ctx.stroke();
      } else if (b.kind === 'ring') {
        const progress = 1 - alpha;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 3 * alpha;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * (0.35 + progress * 0.65), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawParticles(ctx, particles) {
    for (const pt of particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawFloatingTexts(ctx, texts) {
    ctx.font = '800 13px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    for (const ft of texts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = '#090e17';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }

  _drawPlacementPreview(ctx, engine) {
    if (!engine.placingTowerId || !engine.pointerWorld) return;
    const def = TOWERS[engine.placingTowerId];
    if (!def) return;
    const { x, y } = engine.pointerWorld;
    const valid = engine.canPlaceTower(x, y) && engine.cash >= def.placeCost;
    const mods = engine.getModifiers();
    const range = def.tiers[0].range * mods.attackRangeMult;

    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, range, 0, Math.PI * 2);
    ctx.fillStyle = valid ? 'rgba(56, 189, 248, 0.14)' : 'rgba(239, 68, 68, 0.18)';
    ctx.fill();
    ctx.strokeStyle = valid ? '#38bdf8' : '#ef4444';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = valid ? def.color : '#ef4444';
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/**
 * Helper to draw a procedural mini-map preview inside the New Game map selector.
 */
export function drawMapPreview(canvas, map) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const sx = w / WORLD_WIDTH;
  const sy = h / WORLD_HEIGHT;

  ctx.fillStyle = map.theme.bg;
  ctx.fillRect(0, 0, w, h);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = map.theme.pathOuter;
  ctx.lineWidth = map.pathWidth * sx + 4;
  ctx.beginPath();
  map.waypoints.forEach((p, idx) =>
    idx === 0 ? ctx.moveTo(p.x * sx, p.y * sy) : ctx.lineTo(p.x * sx, p.y * sy)
  );
  ctx.stroke();

  ctx.strokeStyle = map.theme.pathInner;
  ctx.lineWidth = map.pathWidth * sx;
  ctx.stroke();

  for (const s of map.scenery) {
    ctx.fillStyle = map.theme.decorColor;
    ctx.beginPath();
    ctx.arc(s.x * sx, s.y * sy, Math.max(3, s.r * sx), 0, Math.PI * 2);
    ctx.fill();
  }
}
