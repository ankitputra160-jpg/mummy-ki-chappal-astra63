/**
 * 4-Channel Procedural Web Audio API Engine (BGM, SFX, [BEEP!] Censor, UI)
 * Zero external audio assets; gesture-unlocked & visibility-safe.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.isMuted = false;
    this.isPausedByTab = false;
    this.isPlayingBgm = false;
    this.isTenseMode = false;
    this.bgmStep = 0;
    this.bgmTimer = null;

    this._unlockBound = this._unlock.bind(this);
    window.addEventListener('pointerdown', this._unlockBound, { passive: true });
    window.addEventListener('keydown', this._unlockBound, { passive: true });
  }

  _ensureContext() {
    if (this.ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    this.ctx = new AudioCtx();
    this.compressor = this.ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.ratio.value = 4;

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0 : 0.72;

    this.compressor.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);
    return true;
  }

  _unlock() {
    if (!this._ensureContext()) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  unlockNow() {
    this._unlock();
  }

  setMuted(muted) {
    this.isMuted = muted;
    this._applyMasterVolume();
    return this.isMuted;
  }

  toggleMute() {
    return this.setMuted(!this.isMuted);
  }

  setTabPaused(paused) {
    this.isPausedByTab = paused;
    this._applyMasterVolume();
    if (paused) {
      this._stopBgmInterval();
    } else if (this.isPlayingBgm) {
      this._startBgmInterval();
    }
  }

  _applyMasterVolume() {
    if (!this.ctx || !this.masterGain) return;
    const target = this.isMuted || this.isPausedByTab ? 0 : 0.72;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
  }

  startBGM(tense = false) {
    this.isPlayingBgm = true;
    this.isTenseMode = tense;
    this._ensureContext();
    this._startBgmInterval();
  }

  setTenseBGM(tense) {
    if (this.isTenseMode === tense) return;
    this.isTenseMode = tense;
    if (this.isPlayingBgm) {
      this._startBgmInterval();
    }
  }

  stopBGM() {
    this.isPlayingBgm = false;
    this._stopBgmInterval();
  }

  _stopBgmInterval() {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  _startBgmInterval() {
    this._stopBgmInterval();
    if (this.isPausedByTab) return;
    const stepMs = this.isTenseMode ? 108 : 122; // ~138 BPM tense vs ~123 BPM groove
    this.bgmTimer = setInterval(() => this._tickBGM(), stepMs);
  }

  _tickBGM() {
    if (!this.ctx || this.ctx.state !== 'running' || this.isMuted || this.isPausedByTab || !this.isPlayingBgm) {
      return;
    }
    const now = this.ctx.currentTime;
    const step = this.bgmStep % 16;
    this.bgmStep++;

    // Kick / Tabla low thump on 0, 4, 8, 12 (+ syncopation on 14)
    if (step % 4 === 0 || (this.isTenseMode && step === 14)) {
      this._synthTone(115, 42, 0.09, 'sine', 0.16, now);
    }

    // Crisp rim/clap on 4, 12
    if (step === 4 || step === 12) {
      this._synthNoise(0.045, 1900, 0.06, now);
    }

    // Desi-Synth Bassline (Bhairav / Phrygian flavor!)
    const bassNotes = this.isTenseMode
      ? [110, 110, 116.5, 110, 146.8, 110, 130.8, 116.5]
      : [130.8, 130.8, 138.6, 130.8, 164.8, 138.6, 130.8, 116.5];
    if (step % 2 === 0) {
      const freq = bassNotes[(step / 2) % bassNotes.length];
      this._synthTone(freq, freq * 0.98, 0.1, 'triangle', 0.09, now);
    }

    // Subtle lead pluck on accents
    if (step === 2 || step === 6 || step === 10 || step === 15) {
      const lead = this.isTenseMode ? [440, 466.2, 554.4, 587.3] : [523.3, 554.4, 659.3, 554.4];
      const f = lead[(step % 4)];
      this._synthTone(f, f, 0.07, 'sine', 0.045, now);
    }
  }

  _synthTone(startFreq, endFreq, dur, type, vol, startTime = null) {
    if (!this.ctx || this.isMuted || this.isPausedByTab) return;
    if (this.ctx.state === 'suspended') return;
    const t = startTime ?? this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, t);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.compressor);
    osc.start(t);
    osc.stop(t + dur + 0.01);
  }

  _synthNoise(dur, filterFreq, vol, startTime = null) {
    if (!this.ctx || this.isMuted || this.isPausedByTab || this.ctx.state !== 'running') return;
    const t = startTime ?? this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, t);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.compressor);
    src.start(t);
  }

  playUI() {
    this._ensureContext();
    this._synthTone(620, 880, 0.06, 'sine', 0.14);
  }

  playParrySwing() {
    this._synthNoise(0.08, 950, 0.12);
  }

  playParryHit(isPerfect) {
    const t = this.ctx?.currentTime ?? 0;
    if (isPerfect) {
      // Sharp Metallic "TANN!" Steel Thali Clang + Matrix Sub Drop
      this._synthTone(1180, 1140, 0.28, 'triangle', 0.24, t);
      this._synthTone(1920, 1860, 0.24, 'sine', 0.20, t);
      this._synthTone(2780, 2650, 0.16, 'sine', 0.12, t);
      this._synthTone(165, 46, 0.26, 'sine', 0.30, t);
      this._synthNoise(0.05, 3200, 0.22, t);
    } else {
      // Crisp Steel Thali "TANN!"
      this._synthTone(1040, 990, 0.16, 'triangle', 0.22, t);
      this._synthTone(1690, 1620, 0.14, 'sine', 0.16, t);
      this._synthNoise(0.04, 2400, 0.16, t);
    }
  }

  playJump() {
    this._synthTone(240, 560, 0.12, 'sine', 0.14);
  }

  playSuperSmash() {
    const t = this.ctx?.currentTime ?? 0;
    this._synthTone(180, 42, 0.45, 'sine', 0.36, t);
    this._synthTone(980, 940, 0.42, 'triangle', 0.26, t);
    this._synthTone(1560, 1520, 0.38, 'sine', 0.22, t);
    this._synthNoise(0.14, 2600, 0.25, t);
  }

  playVictory() {
    const t = this.ctx?.currentTime ?? 0;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
      this._synthTone(f, f, 0.22, 'triangle', 0.22, t + idx * 0.085);
    });
  }

  playOrbShatter() {
    const t = this.ctx?.currentTime ?? 0;
    this._synthTone(660, 660, 0.08, 'sine', 0.18, t);
    this._synthTone(880, 880, 0.08, 'sine', 0.18, t + 0.05);
    this._synthTone(1320, 1760, 0.14, 'triangle', 0.2, t + 0.1);
  }

  playDash() {
    this._synthNoise(0.11, 1400, 0.16);
    this._synthTone(280, 560, 0.09, 'sine', 0.1);
  }

  playBounce() {
    this._synthTone(740, 420, 0.07, 'square', 0.08);
  }

  playPlayerHit() {
    this._synthTone(240, 65, 0.22, 'sawtooth', 0.26);
    this._synthNoise(0.12, 500, 0.24);
  }

  playBeepCensor() {
    // Classic 1000Hz TV Censor [BEEP!]
    this._synthTone(1000, 1000, 0.17, 'sine', 0.2);
  }

  playPowerCut() {
    this._synthTone(440, 55, 0.45, 'sawtooth', 0.24);
  }

  playBossAlert() {
    const t = this.ctx?.currentTime ?? 0;
    this._synthTone(330, 660, 0.18, 'sawtooth', 0.2, t);
    this._synthTone(660, 330, 0.18, 'sawtooth', 0.2, t + 0.19);
    this._synthTone(440, 880, 0.22, 'sawtooth', 0.22, t + 0.38);
  }

  playBossDefeat() {
    const t = this.ctx?.currentTime ?? 0;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this._synthTone(f, f, 0.18, 'triangle', 0.22, t + idx * 0.09);
    });
  }

  playFever() {
    const t = this.ctx?.currentTime ?? 0;
    this._synthTone(440, 880, 0.2, 'triangle', 0.22, t);
    this._synthTone(660, 1320, 0.22, 'sine', 0.2, t + 0.1);
  }

  playGameOver() {
    const t = this.ctx?.currentTime ?? 0;
    this._synthTone(392, 370, 0.18, 'sawtooth', 0.18, t);
    this._synthTone(349, 311, 0.18, 'sawtooth', 0.18, t + 0.18);
    this._synthTone(261, 130, 0.36, 'sawtooth', 0.2, t + 0.36);
  }

  destroy() {
    this.stopBGM();
    window.removeEventListener('pointerdown', this._unlockBound);
    window.removeEventListener('keydown', this._unlockBound);
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
