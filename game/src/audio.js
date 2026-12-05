// audio.js — tiny WebAudio bleeps, synthesized, no files. Silent until the
// first user gesture (browsers require it); screenshots never need sound.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  unlock() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  blip(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t); o.stop(t + dur);
    } catch { /* sound is decoration, never fatal */ }
  }

  play(name) {
    if (name === 'scan') this.blip(880, 0.25, 'sine', 0.06, -440);
    else if (name === 'chart') { this.blip(523, 0.12, 'triangle', 0.09); setTimeout(() => this.blip(784, 0.2, 'triangle', 0.09), 110); }
    else if (name === 'discover') { this.blip(392, 0.15, 'triangle', 0.09); setTimeout(() => this.blip(587, 0.15, 'triangle', 0.09), 130); setTimeout(() => this.blip(880, 0.3, 'triangle', 0.09), 260); }
    else if (name === 'warn') this.blip(180, 0.3, 'square', 0.05, -60);
    else if (name === 'win') { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.blip(f, 0.35, 'triangle', 0.09), i * 140)); }
  }
}
