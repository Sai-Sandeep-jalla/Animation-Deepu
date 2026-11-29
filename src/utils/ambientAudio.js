/**
 * Procedural Web Audio API 2 AM Ambient Soundscape.
 * Never autoplays; activates only when the user enables Sound.
 * Synthesizes a warm, low-pass filtered harmonic pad + subtle atmospheric air.
 */

export class AmbientAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.nodes = [];
  }

  _init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    // Warm low-pass filter to keep everything nocturnal and intimate
    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 620;
    lowpass.Q.value = 0.7;

    lowpass.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    // Subtle D-minor-9 nocturnal pad frequencies (D2, A2, E3, F3, A3)
    const freqs = [73.42, 110.0, 164.81, 174.61, 220.0];
    freqs.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();

      osc.type = idx < 2 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (idx - 2) * 3.5;

      // Gentle slow breathing modulation
      lfo.type = 'sine';
      lfo.frequency.value = 0.07 + idx * 0.021;
      lfoGain.gain.value = 0.015;

      const baseLevel = idx === 0 ? 0.14 : idx === 1 ? 0.11 : 0.045;
      gain.gain.value = baseLevel;

      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      osc.connect(gain);
      gain.connect(lowpass);

      osc.start();
      lfo.start();
      this.nodes.push(osc, lfo, gain, lfoGain);
    });

    // Whisper-quiet filtered air texture
    const bufferSize = this.ctx.sampleRate * 3;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 1.8;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 340;
    noiseFilter.Q.value = 0.9;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.value = 0.035;

    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start();

    this.nodes.push(noise, noiseFilter, noiseGain, lowpass);
  }

  async setEnabled(enabled) {
    if (enabled) {
      this._init();
      if (!this.ctx) return false;
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(0.32, now + 1.4);
      this.isPlaying = true;
      return true;
    } else {
      if (this.ctx && this.masterGain) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);
      }
      this.isPlaying = false;
      return false;
    }
  }

  dispose() {
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.nodes = [];
    this.isPlaying = false;
  }
}
