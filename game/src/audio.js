// Cherry Blossom Tokyo Street GP — synthesised sound.
// One file, one job: every sound is made locally with WebAudio — no audio
// files, no network. Engine hum follows speed, tyres hiss in a drift, and
// the countdown, lap and finish cues are short oscillator beeps.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    engineOsc: null,
    engineGain: null,
    skidSource: null,
    skidGain: null,
    skidFilter: null,
    ready: false,

    ensure() {
      if (this.ready) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;
      const engineFilter = this.ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 900;
      this.engineOsc.connect(engineFilter);
      engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.ctx.destination);
      this.engineOsc.start();
      // Looping white noise for tyre skid, silent until a drift.
      const len = this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.skidSource = this.ctx.createBufferSource();
      this.skidSource.buffer = buffer;
      this.skidSource.loop = true;
      this.skidFilter = this.ctx.createBiquadFilter();
      this.skidFilter.type = 'bandpass';
      this.skidFilter.frequency.value = 1100;
      this.skidGain = this.ctx.createGain();
      this.skidGain.gain.value = 0;
      this.skidSource.connect(this.skidFilter);
      this.skidFilter.connect(this.skidGain);
      this.skidGain.connect(this.ctx.destination);
      this.skidSource.start();
      this.ready = true;
    },

    setEngine(speedNorm, drifting, racing) {
      if (!this.ready || this.muted) return;
      const t = this.ctx.currentTime;
      this.engineGain.gain.setTargetAtTime(racing ? 0.05 + speedNorm * 0.06 : 0.0, t, 0.08);
      this.engineOsc.frequency.setTargetAtTime(55 + speedNorm * 165, t, 0.08);
      this.skidGain.gain.setTargetAtTime(drifting ? 0.09 : 0, t, 0.06);
    },

    beep(freq, seconds, when) {
      if (!this.ready || this.muted) return;
      const t = this.ctx.currentTime + (when || 0);
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + seconds + 0.02);
    },

    countdown() {
      this.beep(440, 0.16, 0);
      this.beep(440, 0.16, 0.8);
      this.beep(440, 0.16, 1.6);
      this.beep(880, 0.5, 2.4);
    },

    lapChime() {
      this.beep(660, 0.14, 0);
      this.beep(990, 0.3, 0.12);
    },

    finishFanfare() {
      this.beep(523, 0.18, 0);
      this.beep(659, 0.18, 0.16);
      this.beep(784, 0.18, 0.32);
      this.beep(1046, 0.5, 0.48);
    },

    toggleMute() {
      this.muted = !this.muted;
      if (this.ready) {
        this.engineGain.gain.value = 0;
        this.skidGain.gain.value = 0;
      }
      return this.muted;
    },

    // Short click for menu keys (pause, restart) so every key feels answered.
    click() {
      this.beep(1200, 0.06, 0);
    },
  };
  return audio;
}
