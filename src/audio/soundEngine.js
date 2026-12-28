/**
 * DROPWORKS Procedural Web Audio Synthesizer
 * Zero external audio assets — generates warm tactile marimba/brass chimes,
 * rising pentatonic combo scales, explosions, coin clinks, mechanical switches,
 * and a subtle low-pass foundry ambient drone.
 */

const PENTATONIC_HZ = [
  261.63, 293.66, 329.63, 392.0, 440.0,
  523.25, 587.33, 659.25, 783.99, 880.0,
  1046.5, 1174.66, 1318.51, 1567.98, 1760.0
];

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxVolume = 0.75;
    this.musicVolume = 0.4;
    this.muted = false;
    this.droneNodes = null;
    this.lastPegSoundAt = 0;
  }

  applySettings({ sfxVolume, musicVolume, muted } = {}) {
    if (typeof sfxVolume === 'number') this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    if (typeof musicVolume === 'number') this.musicVolume = Math.max(0, Math.min(1, musicVolume));
    if (typeof muted === 'boolean') this.muted = muted;
    this.updateDroneGain();
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.ensureAmbientDrone();
  }

  getEffectiveSfxGain() {
    if (this.muted || !this.ctx) return 0;
    return this.sfxVolume * 0.28;
  }

  ensureAmbientDrone() {
    if (!this.ctx || this.droneNodes) return;
    try {
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.value = 65.41; // C2 warm hum
      osc2.type = 'sine';
      osc2.frequency.value = 98.0; // G2 fifth

      filter.type = 'lowpass';
      filter.frequency.value = 190;

      gain.gain.value = this.muted ? 0 : this.musicVolume * 0.045;

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      osc1.start();
      osc2.start();
      this.droneNodes = { osc1, osc2, filter, gain };
    } catch {
      // Ignore audio initialization failure in restricted headless environments
    }
  }

  updateDroneGain() {
    if (!this.droneNodes || !this.ctx) return;
    const target = this.muted ? 0 : this.musicVolume * 0.045;
    this.droneNodes.gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
  }

  setComboIntensity(combo = 0) {
    if (!this.droneNodes || !this.ctx) return;
    const targetFreq = 190 + Math.min(240, Math.max(0, combo) * 7);
    this.droneNodes.filter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.12);
  }

  playTone({ freq = 440, type = 'triangle', duration = 0.12, gainScale = 1, slideTo = null, delay = 0 }) {
    const baseGain = this.getEffectiveSfxGain() * gainScale;
    if (baseGain <= 0.0005 || !this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(baseGain, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  playClick() {
    this.unlock();
    this.playTone({ freq: 620, slideTo: 290, type: 'triangle', duration: 0.04, gainScale: 0.45 });
  }

  playLaunch() {
    this.unlock();
    this.playTone({ freq: 185, slideTo: 420, type: 'triangle', duration: 0.11, gainScale: 0.75 });
  }

  playPegHit(combo = 1, pegType = 'iron_pin') {
    const baseGain = this.getEffectiveSfxGain();
    if (baseGain <= 0.0005 || !this.ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastPegSoundAt < 24) return; // Prevent audio clipping during 12-ball blasts
    this.lastPegSoundAt = nowMs;

    const idx = Math.min(PENTATONIC_HZ.length - 1, Math.max(0, combo - 1));
    const freq = PENTATONIC_HZ[idx];

    if (pegType === 'magnet_vortex') {
      this.playTone({ freq: freq * 0.8, slideTo: freq * 1.45, type: 'sine', duration: 0.15, gainScale: 0.65 });
    } else if (pegType === 'echo_bell') {
      this.playTone({ freq, type: 'sine', duration: 0.22, gainScale: 0.6 });
      this.playTone({ freq: freq * 2.0, type: 'sine', duration: 0.18, gainScale: 0.35, delay: 0.015 });
      this.playTone({ freq: freq * 2.98, type: 'sine', duration: 0.16, gainScale: 0.22, delay: 0.03 });
    } else if (pegType === 'supernova_core') {
      this.playTone({ freq: 95, slideTo: 36, type: 'sawtooth', duration: 0.26, gainScale: 0.85 });
      this.playTone({ freq: freq * 1.5, type: 'triangle', duration: 0.24, gainScale: 0.65, delay: 0.02 });
    } else if (pegType === 'blaze_coil' || pegType === 'thermal_mult' || pegType === 'overclock_core') {
      this.playTone({ freq: freq * 1.12, type: 'sawtooth', duration: 0.11, gainScale: 0.45 });
      this.playTone({ freq: freq * 1.5, type: 'triangle', duration: 0.14, gainScale: 0.55 });
    } else if (pegType === 'forge_anvil') {
      this.playTone({ freq: freq * 0.75, type: 'square', duration: 0.13, gainScale: 0.4 });
      this.playTone({ freq: freq * 2.0, type: 'sine', duration: 0.18, gainScale: 0.5 });
    } else {
      this.playTone({ freq, type: 'triangle', duration: 0.1, gainScale: 0.7 });
      this.playTone({ freq: freq * 2, type: 'sine', duration: 0.06, gainScale: 0.25 });
    }
  }

  playCoin() {
    this.playTone({ freq: 987.77, type: 'sine', duration: 0.08, gainScale: 0.65 });
    this.playTone({ freq: 1318.51, type: 'triangle', duration: 0.16, gainScale: 0.65, delay: 0.055 });
  }

  playSplit() {
    this.playTone({ freq: 523.25, slideTo: 783.99, type: 'sine', duration: 0.09, gainScale: 0.6 });
    this.playTone({ freq: 659.25, slideTo: 1046.5, type: 'triangle', duration: 0.11, gainScale: 0.55, delay: 0.04 });
  }

  playLightning() {
    this.playTone({ freq: 1240, slideTo: 320, type: 'sawtooth', duration: 0.08, gainScale: 0.42 });
  }

  playExplosion() {
    const baseGain = this.getEffectiveSfxGain();
    if (baseGain <= 0.0005 || !this.ctx) return;
    this.playTone({ freq: 135, slideTo: 38, type: 'sawtooth', duration: 0.24, gainScale: 1.05 });
    this.playTone({ freq: 90, slideTo: 32, type: 'sine', duration: 0.28, gainScale: 1.15 });
  }

  playMagPulse() {
    this.unlock();
    this.playTone({ freq: 140, slideTo: 620, type: 'sine', duration: 0.19, gainScale: 0.95 });
    this.playTone({ freq: 210, slideTo: 880, type: 'triangle', duration: 0.17, gainScale: 0.6, delay: 0.02 });
  }

  playGate(mult = 1.0) {
    if (mult >= 2.5) {
      this.playTone({ freq: 523.25, type: 'triangle', duration: 0.15, gainScale: 0.75 });
      this.playTone({ freq: 659.25, type: 'triangle', duration: 0.18, gainScale: 0.75, delay: 0.05 });
      this.playTone({ freq: 783.99, type: 'sine', duration: 0.24, gainScale: 0.85, delay: 0.1 });
    } else if (mult >= 1.2) {
      this.playTone({ freq: 440, slideTo: 587.33, type: 'triangle', duration: 0.14, gainScale: 0.65 });
    } else {
      this.playTone({ freq: 196, slideTo: 130.81, type: 'triangle', duration: 0.14, gainScale: 0.55 });
    }
  }

  playInstall() {
    this.unlock();
    this.playTone({ freq: 330, type: 'square', duration: 0.06, gainScale: 0.4 });
    this.playTone({ freq: 659.25, type: 'triangle', duration: 0.14, gainScale: 0.75, delay: 0.05 });
  }

  playRoundClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone({ freq, type: 'triangle', duration: 0.22, gainScale: 0.8, delay: idx * 0.075 });
    });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    notes.forEach((freq, idx) => {
      this.playTone({ freq, type: 'triangle', duration: 0.3, gainScale: 0.85, delay: idx * 0.085 });
    });
  }

  playGameOver() {
    const notes = [392.0, 349.23, 293.66, 220.0];
    notes.forEach((freq, idx) => {
      this.playTone({ freq, type: 'sawtooth', duration: 0.24, gainScale: 0.45, delay: idx * 0.11 });
    });
  }

  playEventResolve() {
    this.unlock();
    const notes = [392.0, 523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      this.playTone({ freq, type: 'triangle', duration: 0.24, gainScale: 0.65, delay: idx * 0.04 });
    });
  }

  playComboMilestone(tier = 1) {
    const base = tier >= 3 ? [1046.5, 1318.51, 1567.98, 2093.0] : tier === 2 ? [783.99, 1046.5, 1318.51] : [587.33, 783.99, 1046.5];
    base.forEach((freq, idx) => {
      this.playTone({ freq, type: 'sine', duration: 0.18, gainScale: 0.55, delay: idx * 0.045 });
    });
  }
}
