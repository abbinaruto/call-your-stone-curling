// Synthesised rink sound: stone rumble, granite clicks, brush swish
// and a small chime when a called shot is made. No audio files.

export class RinkSound {
  constructor() {
    this.context = null;
    this.muted = false;
    this.rumbleGain = null;
  }

  ensureStarted() {
    if (this.context || typeof window === 'undefined') return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.context = new AudioCtor();
    const buffer = this.context.createBuffer(1, this.context.sampleRate, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    this.noiseBuffer = buffer;
    const source = this.context.createBufferSource();
    source.buffer = buffer; source.loop = true;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 220;
    this.rumbleGain = this.context.createGain(); this.rumbleGain.gain.value = 0;
    source.connect(filter).connect(this.rumbleGain).connect(this.context.destination);
    source.start();
  }

  setRumble(speed, sweeping) {
    if (!this.context || !this.rumbleGain) return;
    const level = this.muted ? 0 : Math.min(0.16, speed / 2600) + (sweeping ? 0.05 : 0);
    this.rumbleGain.gain.setTargetAtTime(level, this.context.currentTime, 0.08);
  }

  stoneClick(power) {
    this.blip(1900 + Math.min(900, power * 3), 0.07, Math.min(0.32, 0.06 + power / 700), 'triangle');
    this.blip(640, 0.1, Math.min(0.2, power / 900), 'sine');
  }

  brushSwish() {
    if (!this.context || this.muted) return;
    const source = this.context.createBufferSource();
    source.buffer = this.noiseBuffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = 2600; filter.Q.value = 0.8;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.07, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + 0.22);
    source.connect(filter).connect(gain).connect(this.context.destination);
    source.start(); source.stop(this.context.currentTime + 0.24);
  }

  callMadeChime() {
    [880, 1174, 1568].forEach((freq, i) => {
      setTimeout(() => this.blip(freq, 0.34, 0.11, 'sine'), i * 95);
    });
  }

  endScoredTone(won) {
    const notes = won ? [523, 659, 784] : [392, 330, 262];
    notes.forEach((freq, i) => setTimeout(() => this.blip(freq, 0.4, 0.1, 'triangle'), i * 140));
  }

  blip(freq, seconds, level, type) {
    if (!this.context || this.muted) return;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(level, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + seconds);
    osc.connect(gain).connect(this.context.destination);
    osc.start(); osc.stop(this.context.currentTime + seconds + 0.02);
  }
}
