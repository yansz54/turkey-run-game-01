// Gobble Run — sound: every effect is synthesized with WebAudio, no files.
// One clear job: tiny synth helpers + the named sounds the game plays.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._master = null;
  }

  _ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this._master = this.ctx.createGain();
      this._master.gain.value = 0.5;
      this._master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  toggleMute() { this.muted = !this.muted; return this.muted; }

  _tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (this.muted) return;
    const ctx = this._ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this._master);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  _noise(dur, vol = 0.25, delay = 0) {
    if (this.muted) return;
    const ctx = this._ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = vol;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 900;
    src.connect(f); f.connect(g); g.connect(this._master);
    src.start(t0);
  }

  gobble() { // Pip's signature call: two quick descending gobbles
    this._tone(520, 0.09, 'square', 0.12, 300);
    this._tone(460, 0.09, 'square', 0.12, 280, 0.11);
    this._tone(620, 0.07, 'square', 0.08, 380, 0.22);
  }
  jump() { this._tone(300, 0.16, 'sine', 0.16, 640); }
  corn() { this._tone(880, 0.09, 'sine', 0.18); this._tone(1320, 0.12, 'sine', 0.14, null, 0.07); }
  feather() { [660, 880, 1100, 1320].forEach((f, i) => this._tone(f, 0.12, 'triangle', 0.14, null, i * 0.06)); }
  dash() { this._noise(0.18, 0.16); this._tone(220, 0.14, 'sawtooth', 0.08, 520); }
  alarm() { // farmer spots the turkey: two-tone sting
    this._tone(740, 0.14, 'square', 0.16);
    this._tone(554, 0.14, 'square', 0.16, null, 0.15);
    this._tone(740, 0.14, 'square', 0.16, null, 0.3);
  }
  hit() { this._noise(0.22, 0.3); this._tone(140, 0.25, 'sawtooth', 0.22, 60); }
  stageClear() { [523, 659, 784, 1047].forEach((f, i) => this._tone(f, 0.16, 'triangle', 0.16, null, i * 0.09)); }
  caught() { [392, 330, 262, 196].forEach((f, i) => this._tone(f, 0.28, 'sawtooth', 0.14, null, i * 0.16)); }
  escaped() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => this._tone(f, 0.2, 'triangle', 0.16, null, i * 0.1)); }
  click() { this._tone(700, 0.05, 'sine', 0.12); }
}
