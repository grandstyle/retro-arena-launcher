// Crisp Classic Retro Gaming UI Sound Engine (Web Audio API)
// Clean 90s arcade / PC shooter menu blips, plucks, and chimes — snappy, never muddy or harsh.

class RetroSounds {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this.lastHoverAt = 0;
  }

  setEnabled(flag) {
    this.enabled = !!flag;
  }

  _ensureCtx() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _note(ctx, t, { freq, endFreq = null, dur = 0.06, gain = 0.08, type = 'triangle', cutoff = 3600 }) {
    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(cutoff, t);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(filt);
    filt.connect(g);
    g.connect(ctx.destination);

    osc.start(t);
    osc.stop(t + dur + 0.015);
  }

  // Snappy classic arcade cursor tick
  playHover() {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 45) return;
    this.lastHoverAt = nowMs;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._note(ctx, t, { freq: 780, endFreq: 1040, dur: 0.026, gain: 0.045, type: 'triangle', cutoff: 3200 });
  }

  // Crisp retro game menu select blip
  playClick() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._note(ctx, t, { freq: 587.33, dur: 0.035, gain: 0.065, type: 'square', cutoff: 2600 });
    this._note(ctx, t + 0.028, { freq: 880, dur: 0.05, gain: 0.06, type: 'triangle', cutoff: 3400 });
  }

  // Ascending 3-note retro menu open chime
  playOpen() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5
    notes.forEach((f, idx) => {
      this._note(ctx, t + idx * 0.036, { freq: f, dur: 0.07, gain: 0.065, type: 'triangle', cutoff: 3600 });
    });
  }

  // Clean descending 2-note retro cancel
  playBack() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._note(ctx, t, { freq: 587.33, dur: 0.045, gain: 0.06, type: 'triangle', cutoff: 2800 });
    this._note(ctx, t + 0.04, { freq: 392.0, dur: 0.07, gain: 0.065, type: 'triangle', cutoff: 2400 });
  }

  // Classic retro arcade "GAME START / FIGHT!" power-up chime
  playJoin() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._note(ctx, t, { freq: 130.81, endFreq: 130.81, dur: 0.28, gain: 0.09, type: 'triangle', cutoff: 900 });
    const arp = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6
    arp.forEach((f, idx) => {
      this._note(ctx, t + idx * 0.048, {
        freq: f,
        dur: idx === 3 ? 0.22 : 0.08,
        gain: 0.075,
        type: idx === 3 ? 'square' : 'triangle',
        cutoff: 3200
      });
    });
  }

  // Classic 2-tone retro error buzz
  playError() {
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    this._note(ctx, t, { freq: 220, dur: 0.09, gain: 0.075, type: 'square', cutoff: 1200 });
    this._note(ctx, t + 0.095, { freq: 164.81, dur: 0.14, gain: 0.08, type: 'square', cutoff: 1000 });
  }
}

window.retroSounds = new RetroSounds();
