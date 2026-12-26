/* ==========================================================================
   ORBITTY — Procedural Web Audio API Sound Engine
   Zero external audio assets. Synthesizes subtle, realistic acoustic feedback.
   ========================================================================== */

class OrbittyAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.muted = false;

    // Continuous thruster sound nodes
    this.thrusterActive = false;
    this.thrusterGain = null;
    this.thrusterFilter = null;
    this.thrusterNoise = null;
    this.thrusterOsc = null;

    this.lastAimTickTime = 0;
  }

  /**
   * Lazily initialize or resume AudioContext on first user gesture.
   */
  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      this.masterGain.connect(this.ctx.destination);
      this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _createNoiseBuffer() {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // Slightly pink-weighted noise for realistic aerodynamic/RCS texture
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 0.7;
    }
    this.noiseBuffer = buffer;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.42, now, 0.02);
    }
    if (this.muted) {
      this.stopThruster();
    }
  }

  isMuted() {
    return this.muted;
  }

  /**
   * Soft tactile mechanical UI click.
   */
  playClick() {
    if (this.muted || !this.unlock()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.028);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.036);
  }

  /**
   * Two-tone subtle toggle sound.
   */
  playToggle(on = true) {
    if (this.muted || !this.unlock()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(on ? 540 : 480, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 760 : 340, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /**
   * Whisper-quiet crystalline lock tick when aiming crosses circular speed.
   */
  playAimTick(ideal = false) {
    if (this.muted || !this.unlock()) return;
    const now = this.ctx.currentTime;
    if (now - this.lastAimTickTime < 0.14) return;
    this.lastAimTickTime = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(ideal ? 1174.66 : 784, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(ideal ? 0.11 : 0.05, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (ideal ? 0.12 : 0.04));

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /**
   * Electromagnetic rail / pneumatic probe release sound.
   */
  playLaunch(powerRatio = 0.7) {
    if (this.muted || !this.unlock()) return;
    const now = this.ctx.currentTime;
    const p = Math.max(0.25, Math.min(1.4, powerRatio));

    // Low mechanical release thump
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115 + p * 45, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.19);

    oscGain.gain.setValueAtTime(0.0001, now);
    oscGain.gain.linearRampToValueAtTime(0.28, now + 0.012);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);

    // Filtered cold-gas puff
    if (this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(520 + p * 380, now);
      filter.frequency.exponentialRampToValueAtTime(1650, now + 0.16);
      filter.Q.value = 1.6;

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.2, now + 0.018);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.23);
    }
  }

  /**
   * Continuous gentle RCS / ion thruster sound while maneuvering.
   */
  startThruster() {
    if (this.muted || this.thrusterActive || !this.unlock() || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    this.thrusterActive = true;

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 920;
    filter.Q.value = 1.2;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 128;

    const oscGain = this.ctx.createGain();
    oscGain.gain.value = 0.16;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.06);

    noise.connect(filter);
    filter.connect(gain);
    osc.connect(oscGain);
    oscGain.connect(gain);
    gain.connect(this.masterGain);

    noise.start(now);
    osc.start(now);

    this.thrusterNoise = noise;
    this.thrusterOsc = osc;
    this.thrusterFilter = filter;
    this.thrusterGain = gain;
  }

  stopThruster() {
    if (!this.thrusterActive || !this.ctx) return;
    this.thrusterActive = false;
    const now = this.ctx.currentTime;
    const gain = this.thrusterGain;
    const noise = this.thrusterNoise;
    const osc = this.thrusterOsc;

    this.thrusterGain = null;
    this.thrusterNoise = null;
    this.thrusterOsc = null;
    this.thrusterFilter = null;

    if (gain) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    }
    setTimeout(() => {
      try { if (noise) noise.stop(); } catch (_) {}
      try { if (osc) osc.stop(); } catch (_) {}
    }, 95);
  }

  /**
   * Subtle celestial fifth chime for sub-objective / proximity checkpoint.
   */
  playCheckpoint() {
    if (this.muted || !this.unlock()) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 880.0]; // D5 -> A5

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  /**
   * Warm major-9th harmonic chime for goal completion & correct quiz answers.
   */
  playSuccess() {
    if (this.muted || !this.unlock()) return;
    const now = this.ctx.currentTime;
    const notes = [440.0, 554.37, 659.25, 987.77]; // A4, C#5, E5, B5

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.068;

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(freq, start);
      osc2.frequency.setValueAtTime(freq * 2, start);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2400, start);
      filter.frequency.exponentialRampToValueAtTime(900, start + 0.55);

      const overtoneGain = this.ctx.createGain();
      overtoneGain.gain.value = 0.14;

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.17, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.62);

      osc1.connect(filter);
      osc2.connect(overtoneGain);
      overtoneGain.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc1.start(start);
      osc2.start(start);
      osc1.stop(start + 0.66);
      osc2.stop(start + 0.66);
    });
  }

  /**
   * Gentle low-tone feedback for misses, incorrect answers, or planetary impact.
   */
  playMiss(impact = false) {
    if (this.muted || !this.unlock()) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(impact ? 132 : 185, now);
    osc.frequency.exponentialRampToValueAtTime(impact ? 58 : 118, now + (impact ? 0.28 : 0.2));

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(impact ? 0.28 : 0.18, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (impact ? 0.34 : 0.24));

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);

    if (impact && this.noiseBuffer) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.exponentialRampToValueAtTime(90, now + 0.26);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(0.0001, now);
      nGain.gain.linearRampToValueAtTime(0.24, now + 0.01);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.32);
    }
  }
}
