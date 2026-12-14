/* ==========================================================================
   js/sound.js — Zero-Asset Web Audio SFX Engine for Gartic Phone
   Synthesizes crisp tactile button clicks, countdown ticks, pop reveals,
   join chimes, reactions, and fanfare with instant mute support.
   ========================================================================== */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    try {
      this.muted = localStorage.getItem('gp-muted') === '1';
    } catch (_) {}
  }

  _ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    try { localStorage.setItem('gp-muted', this.muted ? '1' : '0'); } catch (_) {}
    if (!this.muted) this.click();
    return this.muted;
  }

  _tone(freq, dur, type = 'sine', vol = 0.12, delay = 0, slideTo = null) {
    const ctx = this._ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  click() { this._tone(520, 0.06, 'triangle', 0.1, 0, 680); }
  pop() { this._tone(340, 0.11, 'sine', 0.14, 0, 740); }
  join() { this._tone(523, 0.11, 'triangle', 0.11, 0); this._tone(659, 0.16, 'triangle', 0.11, 0.08); }
  ready() { this._tone(587, 0.09, 'sine', 0.12, 0); this._tone(880, 0.15, 'sine', 0.12, 0.07); }
  tick(urgent = false) { this._tone(urgent ? 940 : 660, 0.045, 'square', urgent ? 0.08 : 0.04); }
  start() {
    [440, 554, 659, 880].forEach((f, i) => this._tone(f, 0.14, 'triangle', 0.12, i * 0.065));
  }
  reveal() { this._tone(420, 0.13, 'triangle', 0.12, 0, 630); }
  react() { this._tone(680 + Math.random() * 240, 0.08, 'sine', 0.08, 0, 980); }
  fanfare() {
    [523, 659, 784, 1046].forEach((f, i) => this._tone(f, 0.24, 'triangle', 0.14, i * 0.09));
  }
}

export const SFX = new SoundEngine();
