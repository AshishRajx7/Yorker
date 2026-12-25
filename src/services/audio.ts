// Procedural Web Audio API synthesizer for arcade cricket SFX & crowd reactions.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(duration: number, filterFreq: number, gainPeak: number, delay = 0): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;

    const now = ctx.currentTime + delay;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + Math.min(0.06, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.tone(520, 660, 0.05, 'square', 0.06);
  }

  public playTick(secondsLeft: number): void {
    const freq = secondsLeft <= 3 ? 980 : 760;
    this.tone(freq, freq * 0.9, 0.06, 'square', 0.05);
  }

  public playWrong(): void {
    this.tone(190, 110, 0.18, 'sawtooth', 0.09);
  }

  public playDotBall(): void {
    this.noiseBurst(0.09, 650, 0.12, 0.45);
    this.tone(170, 95, 0.14, 'triangle', 0.08, 0.45);
  }

  public playBatShot(runs: number): void {
    // Bat-on-ball crack timed with bowler release -> batter swing
    const hitDelay = 0.52;
    this.noiseBurst(0.08, runs >= 4 ? 1900 : 1400, runs >= 4 ? 0.26 : 0.16, hitDelay);
    this.tone(runs >= 6 ? 420 : 320, 140, 0.1, 'triangle', 0.16, hitDelay);

    if (runs === 4) {
      // Boundary arpeggio + crowd cheer
      this.tone(523.25, 523.25, 0.1, 'square', 0.08, hitDelay + 0.35);
      this.tone(659.25, 659.25, 0.12, 'square', 0.08, hitDelay + 0.46);
      this.tone(783.99, 783.99, 0.2, 'square', 0.09, hitDelay + 0.57);
      this.noiseBurst(1.1, 1150, 0.14, hitDelay + 0.3);
    } else if (runs >= 6) {
      // Sixer fanfare + huge crowd roar
      this.tone(523.25, 523.25, 0.09, 'square', 0.09, hitDelay + 0.35);
      this.tone(659.25, 659.25, 0.09, 'square', 0.09, hitDelay + 0.45);
      this.tone(783.99, 783.99, 0.09, 'square', 0.09, hitDelay + 0.55);
      this.tone(1046.5, 1046.5, 0.32, 'square', 0.11, hitDelay + 0.65);
      this.noiseBurst(1.5, 1300, 0.19, hitDelay + 0.28);
    } else {
      // Modest applause
      this.noiseBurst(0.6, 950, 0.08, hitDelay + 0.25);
    }
  }

  public playYorkerWicket(): void {
    // Ball whoosh -> timber crash -> crowd groan
    const impactDelay = 0.58;
    this.tone(540, 220, 0.35, 'sine', 0.06, 0.2);
    this.noiseBurst(0.18, 2200, 0.28, impactDelay);
    this.tone(240, 75, 0.24, 'sawtooth', 0.15, impactDelay);
    this.tone(180, 60, 0.3, 'square', 0.12, impactDelay + 0.07);
    // Crowd gasp
    this.noiseBurst(0.9, 680, 0.12, impactDelay + 0.15);
  }
}

export const soundEngine = new SoundEngine();
