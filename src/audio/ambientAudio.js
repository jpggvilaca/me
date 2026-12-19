// Procedural Web Audio: Warm Lofi Felt Piano + Soft Vinyl Dust & Deep Sub Pad

class AmbientAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.isPlaying = false;
    this.chordTimer = null;
    this.barIndex = 0;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(this.ctx.destination);

    // Subtle warm vinyl room floor
    const sr = this.ctx.sampleRate;
    const len = sr * 3;
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      data[i] = (prev + 0.05 * w) / 1.05;
      prev = data[i];
    }

    const roomSrc = this.ctx.createBufferSource();
    roomSrc.buffer = buf;
    roomSrc.loop = true;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 260;
    const roomGain = this.ctx.createGain();
    roomGain.gain.value = 0.06;
    roomSrc.connect(lp);
    lp.connect(roomGain);
    roomGain.connect(this.master);
    roomSrc.start();
  }

  async toggle() {
    this.init();
    if (!this.ctx) return false;
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    if (this.isPlaying) {
      this.isPlaying = false;
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setTargetAtTime(0.0001, now, 0.3);
      clearInterval(this.chordTimer);
      return false;
    }

    this.isPlaying = true;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.42, now, 0.45);

    this.barIndex = 0;
    this.playNextBar();
    clearInterval(this.chordTimer);
    this.chordTimer = setInterval(() => this.playNextBar(), 3600);
    return true;
  }

  playNextBar() {
    if (!this.ctx || !this.isPlaying) return;
    const progressions = [
      { bass: 73.42, notes: [146.83, 220.0, 261.63, 329.63, 440.0] },
      { bass: 58.27, notes: [174.61, 220.0, 261.63, 349.23, 440.0] },
      { bass: 65.41, notes: [130.81, 196.0, 246.94, 293.66, 392.0] },
      { bass: 55.0, notes: [164.81, 220.0, 246.94, 329.63, 392.0] },
    ];
    const bar = progressions[this.barIndex % progressions.length];
    this.barIndex++;

    this.playSubPad(bar.bass, 3.5);
    bar.notes.forEach((freq, i) => {
      this.playFeltPianoNote(freq, 3.3, 0.038, i * 0.075 + Math.random() * 0.02);
    });

    if (Math.random() < 0.75) {
      const top = bar.notes[bar.notes.length - 1] * 1.5;
      this.playFeltPianoNote(top, 1.9, 0.022, 1.75);
    }
  }

  playFeltPianoNote(freq, dur, peak, delay) {
    const now = this.ctx.currentTime + delay;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);
    osc1.detune.value = (Math.random() - 0.5) * 6;

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(740, now);
    lp.frequency.exponentialRampToValueAtTime(260, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.045);
    gain.gain.exponentialRampToValueAtTime(0.0004, now + dur);

    const harmGain = this.ctx.createGain();
    harmGain.gain.setValueAtTime(peak * 0.25, now);
    harmGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc1.connect(lp);
    osc2.connect(harmGain);
    harmGain.connect(lp);
    lp.connect(gain);
    gain.connect(this.master);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.08);
    osc2.stop(now + 0.4);
  }

  playSubPad(freq, dur) {
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.1);
  }
}

export const ambientAudio = new AmbientAudio();
