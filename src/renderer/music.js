// Atmospheric Late-90s Dark Arena Synth Background Music (Web Audio API)
// Inspired by classic 1998-2000 PC shooter menus (Unreal Tournament / Quake / Half-Life).

class RetroMusic {
  constructor() {
    this.enabled = true;
    this.pausedForGame = false;
    this.ctx = null;
    this.masterGain = null;
    this.timer = null;
    this.step = 0;
    this.noiseBuf = null;
    this.startedOnce = false;
  }

  setEnabled(flag) {
    this.enabled = !!flag;
    if (this.enabled && !this.pausedForGame) {
      this.start();
    } else {
      this.stop();
    }
  }

  setPausedForGame(paused) {
    this.pausedForGame = !!paused;
    if (this.pausedForGame) {
      this.stop();
    } else if (this.enabled) {
      this.start();
    }
  }

  // Called on first user interaction to unlock browser AudioContext if needed
  unlock() {
    if (!this.enabled || this.pausedForGame) return;
    if (!this.timer) {
      this.start();
    } else if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _initCtx() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;
    this.masterGain.connect(this.ctx.destination);

    // Noise buffer for subtle industrial hi-hat
    const len = Math.floor(this.ctx.sampleRate * 0.1);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
  }

  start() {
    if (!this.enabled || this.pausedForGame) return;
    this._initCtx();
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.24, now, 0.35);

    if (this.timer) return;
    this.startedOnce = true;

    // 104 BPM -> 16th note = ~144ms
    const stepMs = 144;
    this.timer = setInterval(() => this._tick(), stepMs);
    this._tick();
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.15);
    }
  }

  _tick() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + 0.02;
    const s = this.step % 64; // 4-bar loop (16 steps per bar)
    const bar = Math.floor(s / 16);
    const beatStep = s % 16;

    // Dark D-minor progression: Dm -> Bb -> C -> Am
    const bassFreqs = [73.42, 58.27, 65.41, 55.0]; // D2, Bb1, C2, A1
    const padChords = [
      [146.83, 220.0, 261.63], // Dm7
      [116.54, 174.61, 220.0], // Bbmaj7
      [130.81, 196.0, 246.94], // Cmaj7
      [110.0, 164.81, 220.0]   // Am
    ];
    const arpPatterns = [
      [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 293.66],
      [233.08, 293.66, 349.23, 440.0, 349.23, 293.66, 261.63, 233.08],
      [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.63, 261.63],
      [220.0, 261.63, 329.63, 440.0, 329.63, 261.63, 246.94, 220.0]
    ];

    // 1. Atmospheric Pad on start of each bar
    if (beatStep === 0) {
      const chord = padChords[bar];
      chord.forEach(freq => this._playPad(t, freq, 2.35));
    }

    // 2. Deep driving 90s cyber-bass on 8th notes (with slight syncopation)
    if ([0, 2, 4, 6, 8, 10, 12, 14].includes(beatStep)) {
      const root = bassFreqs[bar];
      const freq = beatStep === 14 ? root * 1.5 : root;
      this._playBass(t, freq, 0.19);
    }

    // 3. Subtle dark synth arpeggio pluck on every 2nd 16th note
    if (beatStep % 2 === 0) {
      const arp = arpPatterns[bar];
      const freq = arp[(beatStep / 2) % arp.length];
      this._playArp(t, freq, 0.18);
    }

    // 4. Muted deep industrial kick on beats 0, 8 (and ghost on 11)
    if (beatStep === 0 || beatStep === 8 || beatStep === 11) {
      this._playKick(t, beatStep === 11 ? 0.22 : 0.42);
    }

    // 5. Crisp soft hi-hat on offbeats
    if (beatStep % 4 === 2) {
      this._playHat(t, 0.055);
    }

    this.step++;
  }

  _playPad(t, freq, dur) {
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(420, t);
    filt.frequency.linearRampToValueAtTime(760, t + dur * 0.5);
    filt.frequency.linearRampToValueAtTime(380, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.055, t + 0.45);
    g.gain.setValueAtTime(0.055, t + dur - 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  _playBass(t, freq, dur) {
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(380, t);
    filt.frequency.exponentialRampToValueAtTime(140, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _playArp(t, freq, dur) {
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(1600, t);
    filt.frequency.exponentialRampToValueAtTime(520, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.065, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _playKick(t, gainVal) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.12);
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  _playHat(t, gainVal) {
    if (!this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.setValueAtTime(6500, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.masterGain);
    src.start(t);
    src.stop(t + 0.05);
  }
}

window.retroMusic = new RetroMusic();
