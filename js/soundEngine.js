/**
 * Self-contained, zero-dependency procedural Web Audio API sound engine.
 * Synthesizes all weapon, explosion, UI, roulette, and boss alarm effects on the fly.
 */
export class SoundEngine {
  constructor({ muted = false, volume = 0.7 } = {}) {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.muted = muted;
    this.volume = volume;
    this.lastPlayed = new Map();
    this._htmlAudioPrimer = null;
    this._htmlAudioPrimed = false;
    this._bindUnlock();
  }

  _configureAudioSession() {
    // iOS 17+ AudioSession API: 'playback' allows Web Audio to play even when the
    // physical iPhone Ring/Silent switch is set to Silent Mode.
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession) {
        navigator.audioSession.type = 'playback';
      }
    } catch {
      // Ignore on browsers that do not support navigator.audioSession
    }
  }

  _primeHtmlAudioForIOS() {
    if (this._htmlAudioPrimed || this.muted) return;
    try {
      if (!this._htmlAudioPrimer) {
        // Build a 0.1s 8kHz 16-bit mono silent PCM WAV in memory (zero external files)
        const sampleRate = 8000;
        const numSamples = 800;
        const dataSize = numSamples * 2;
        const buf = new ArrayBuffer(44 + dataSize);
        const view = new DataView(buf);
        const writeStr = (offset, str) => {
          for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
        };
        writeStr(0, 'RIFF');
        view.setUint32(4, 36 + dataSize, true);
        writeStr(8, 'WAVE');
        writeStr(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * 2, true);
        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);
        writeStr(36, 'data');
        view.setUint32(40, dataSize, true);

        const blob = new Blob([buf], { type: 'audio/wav' });
        const audio = new Audio(URL.createObjectURL(blob));
        audio.setAttribute('playsinline', '');
        audio.volume = 0.01;
        this._htmlAudioPrimer = audio;
      }
      const p = this._htmlAudioPrimer.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          this._htmlAudioPrimed = true;
        }).catch(() => {});
      } else {
        this._htmlAudioPrimed = true;
      }
    } catch {
      // Ignore fallback errors
    }
  }

  _bindUnlock() {
    // Keep listeners active permanently so iOS 'interrupted' state (after lock screen,
    // app switch, or notification) automatically recovers on the very next tap.
    // Note: iOS WebKit requires touchend / pointerup / click (not just touchstart/pointerdown)
    // as valid user-activation gestures to unlock AudioContext.
    const unlockHandler = () => {
      if (!this.ctx || this.ctx.state !== 'running' || !this._htmlAudioPrimed) {
        this.unlock();
      }
    };

    const events = ['touchend', 'pointerup', 'click', 'keydown', 'touchstart', 'pointerdown'];
    for (const evt of events) {
      window.addEventListener(evt, unlockHandler, { passive: true, capture: true });
    }

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.ctx && this.ctx.state !== 'running') {
        this._htmlAudioPrimed = false;
        this._configureAudioSession();
        this.ctx.resume().catch(() => {});
      }
    });
  }

  unlock() {
    this._configureAudioSession();

    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
      this._createNoiseBuffer();

      this.ctx.onstatechange = () => {
        if (this.ctx && this.ctx.state === 'running' && this.masterGain) {
          this.masterGain.gain.setTargetAtTime(
            this.muted ? 0 : this.volume,
            this.ctx.currentTime,
            0.015
          );
        } else if (this.ctx && this.ctx.state === 'interrupted') {
          this._htmlAudioPrimed = false;
        }
      };
    }

    // Resume from both 'suspended' AND iOS-specific 'interrupted' states
    if (this.ctx && this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});

      // Play a 1-frame silent buffer directly inside the user gesture to wake iOS CoreAudio
      try {
        const silentBuf = this.ctx.createBuffer(1, 1, this.ctx.sampleRate || 44100);
        const src = this.ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(this.ctx.destination);
        src.start(0);
      } catch {
        // Ignore
      }
    }

    this._primeHtmlAudioForIOS();
  }

  _createNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.0;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (!this.muted) {
      this.unlock();
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.015);
    }
  }

  setVolume(volume) {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.volume > 0) {
      this.unlock();
    }
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.015);
    }
  }

  _canPlay(key, minGapMs) {
    if (this.muted) return false;
    if (!this.ctx || this.ctx.state === 'closed') this.unlock();
    if (!this.ctx || !this.masterGain) return false;
    if (this.ctx.state !== 'running') {
      // Trigger resume (handles 'suspended' and iOS 'interrupted') and still schedule
      // the sound so synchronous tap sounds play immediately as the audio thread wakes.
      this._configureAudioSession();
      this.ctx.resume().catch(() => {});
    }
    const now = performance.now();
    const prev = this.lastPlayed.get(key) || 0;
    if (now - prev < minGapMs) return false;
    this.lastPlayed.set(key, now);
    return true;
  }

  /** Gunfire & Minigun Bursts (Scout / Turret): filtered white noise + 180Hz -> 45Hz triangle drop */
  playGunfire(isHeavy = false) {
    if (!this._canPlay(isHeavy ? 'minigun' : 'scout', isHeavy ? 38 : 55)) return;
    const now = this.ctx.currentTime;
    const variance = 0.9 + Math.random() * 0.22;

    // Noise burst
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime((isHeavy ? 1100 : 1600) * variance, now);
    filter.Q.value = 1.4;

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(isHeavy ? 0.16 : 0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    noise.connect(filter).connect(nGain).connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.06);

    // Punchy low triangle pitch drop (180Hz -> 45Hz)
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180 * variance, now);
    osc.frequency.exponentialRampToValueAtTime(45 * variance, now + 0.065);
    const oGain = this.ctx.createGain();
    oGain.gain.setValueAtTime(isHeavy ? 0.22 : 0.18, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(oGain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  /** Sniper Crack & Railgun Electromagnetic Sweep (1400Hz -> 120Hz) */
  playSniper(isRailgun = false) {
    if (!this._canPlay(isRailgun ? 'railgun' : 'sniper', isRailgun ? 120 : 90)) return;
    const now = this.ctx.currentTime;

    // Sharp high-frequency transient snap
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2200, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(isRailgun ? 0.28 : 0.22, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    noise.connect(hp).connect(nGain).connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.08);

    // Deep sub-bass thump
    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isRailgun ? 130 : 110, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.18);
    const sGain = this.ctx.createGain();
    sGain.gain.setValueAtTime(isRailgun ? 0.34 : 0.26, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    sub.connect(sGain).connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.21);

    // Electromagnetic rail sweep (1400Hz -> 120Hz)
    if (isRailgun) {
      const em = this.ctx.createOscillator();
      em.type = 'sawtooth';
      em.frequency.setValueAtTime(1400, now);
      em.frequency.exponentialRampToValueAtTime(120, now + 0.26);

      const em2 = this.ctx.createOscillator();
      em2.type = 'sine';
      em2.frequency.setValueAtTime(1450, now);
      em2.frequency.exponentialRampToValueAtTime(125, now + 0.26);

      const bp = this.ctx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.setValueAtTime(3200, now);
      bp.frequency.exponentialRampToValueAtTime(420, now + 0.26);

      const eGain = this.ctx.createGain();
      eGain.gain.setValueAtTime(0.18, now);
      eGain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

      em.connect(bp);
      em2.connect(bp);
      bp.connect(eGain).connect(this.masterGain);
      em.start(now);
      em2.start(now);
      em.stop(now + 0.28);
      em2.stop(now + 0.28);
    }
  }

  /** Pyromancer Flamethrower bandpass-filtered noise whoosh */
  playFlame() {
    if (!this._canPlay('flame', 95)) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(480 + Math.random() * 240, now);
    bp.frequency.exponentialRampToValueAtTime(220, now + 0.14);
    bp.Q.value = 1.1;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    noise.connect(bp).connect(gain).connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.16);
  }

  /** Frost Mage crystalline sine chime (1800Hz - 2600Hz) */
  playFrost() {
    if (!this._canPlay('frost', 75)) return;
    const now = this.ctx.currentTime;
    const baseFreq = 1800 + Math.random() * 800;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.11);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(baseFreq * 1.5, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.14);
    osc2.stop(now + 0.14);
  }

  /** Tesla Zap: fast FM square/sawtooth arpeggio (600Hz to 2200Hz jitter) over 80ms */
  playTesla() {
    if (!this._canPlay('tesla', 70)) return;
    const now = this.ctx.currentTime;

    const carrier = this.ctx.createOscillator();
    carrier.type = 'sawtooth';
    const mod = this.ctx.createOscillator();
    mod.type = 'square';
    mod.frequency.setValueAtTime(110, now);

    const modGain = this.ctx.createGain();
    modGain.gain.setValueAtTime(420, now);
    mod.connect(modGain).connect(carrier.frequency);

    // 4-step jitter arpeggio across 80ms
    const steps = [680, 1550, 960, 2150];
    steps.forEach((f, idx) => {
      carrier.frequency.setValueAtTime(f + (Math.random() - 0.5) * 180, now + idx * 0.02);
    });

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);

    carrier.connect(gain).connect(this.masterGain);
    carrier.start(now);
    mod.start(now);
    carrier.stop(now + 0.09);
    mod.stop(now + 0.09);
  }

  /** Mortar Explosion: low-pass white noise (350Hz->40Hz) + sub-bass sine boom (90Hz->25Hz) over 350ms */
  playExplosion() {
    if (!this._canPlay('explosion', 90)) return;
    const now = this.ctx.currentTime;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(350, now);
    lp.frequency.exponentialRampToValueAtTime(40, now + 0.35);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.32, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    noise.connect(lp).connect(nGain).connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.36);

    const boom = this.ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(90, now);
    boom.frequency.exponentialRampToValueAtTime(25, now + 0.35);
    const bGain = this.ctx.createGain();
    bGain.gain.setValueAtTime(0.38, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    boom.connect(bGain).connect(this.masterGain);
    boom.start(now);
    boom.stop(now + 0.36);
  }

  /** Coin Chime & Tower Upgrade: bright dual-tone harmonic bell (B5 -> E6) */
  playCoinChime(isMajor = false) {
    if (!this._canPlay(isMajor ? 'upgrade' : 'coin', isMajor ? 40 : 85)) return;
    const now = this.ctx.currentTime;
    const notes = [987.77, 1318.51]; // B5 -> E6
    const vol = isMajor ? 0.16 : 0.075;

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = this.ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + (isMajor ? 0.24 : 0.14));

      osc.connect(gain).connect(this.masterGain);
      osc.start(start);
      osc.stop(start + (isMajor ? 0.25 : 0.15));
    });
  }

  /** 5-Wave Modifier Roulette Tick */
  playRouletteTick(pitchStep = 0) {
    if (!this._canPlay('tick', 28)) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    const freq = 520 + (pitchStep % 5) * 45;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.035);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

    osc.connect(gain).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  /** 5-Wave Modifier Roulette Lock-In: major arpeggio (buff) or ominous diminished triad (debuff) */
  playRouletteLock(isBuff) {
    if (!this._canPlay('rouletteLock', 50)) return;
    const now = this.ctx.currentTime;
    // Buff: C5 - E5 - G5 - C6; Debuff: C4 - Eb4 - Gb4 (diminished triad)
    const freqs = isBuff ? [523.25, 659.25, 783.99, 1046.5] : [261.63, 311.13, 369.99];
    freqs.forEach((f, idx) => {
      const start = now + idx * (isBuff ? 0.07 : 0.09);
      const osc = this.ctx.createOscillator();
      osc.type = isBuff ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(f, start);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = isBuff ? 3500 : 1200;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(isBuff ? 0.17 : 0.14, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);

      osc.connect(filter).connect(gain).connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.44);
    });
  }

  /** Boss Alarm Siren: dual-oscillator sawtooth/sine klaxon sweep (140Hz <-> 320Hz, 2 pulses) */
  playBossAlarm() {
    if (!this._canPlay('bossAlarm', 400)) return;
    const now = this.ctx.currentTime;

    for (let pulse = 0; pulse < 2; pulse++) {
      const t0 = now + pulse * 0.48;
      const tMid = t0 + 0.22;
      const tEnd = t0 + 0.44;

      const saw = this.ctx.createOscillator();
      saw.type = 'sawtooth';
      saw.frequency.setValueAtTime(140, t0);
      saw.frequency.linearRampToValueAtTime(320, tMid);
      saw.frequency.linearRampToValueAtTime(140, tEnd);

      const sine = this.ctx.createOscillator();
      sine.type = 'sine';
      sine.frequency.setValueAtTime(140, t0);
      sine.frequency.linearRampToValueAtTime(320, tMid);
      sine.frequency.linearRampToValueAtTime(140, tEnd);

      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 900;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.22, t0 + 0.05);
      gain.gain.setValueAtTime(0.22, tEnd - 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, tEnd);

      saw.connect(lp);
      sine.connect(lp);
      lp.connect(gain).connect(this.masterGain);
      saw.start(t0);
      sine.start(t0);
      saw.stop(tEnd + 0.02);
      sine.stop(tEnd + 0.02);
    }
  }
}
