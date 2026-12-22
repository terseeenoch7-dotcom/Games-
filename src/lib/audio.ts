class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public tone(
    freq: number,
    duration = 0.08,
    type: OscillatorType = 'sine',
    volume = 0.08,
    slideTo?: number,
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      const now = ctx.currentTime;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // ignore audio errors
    }
  }

  public pop(): void {
    this.tone(440, 0.09, 'sine', 0.1, 780);
  }

  public coin(): void {
    this.tone(880, 0.08, 'triangle', 0.09);
    setTimeout(() => this.tone(1320, 0.14, 'triangle', 0.08), 55);
  }

  public tick(): void {
    this.tone(680, 0.028, 'triangle', 0.055, 420);
  }

  public click(): void {
    this.tone(520, 0.045, 'sine', 0.05, 620);
  }

  public success(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      setTimeout(() => this.tone(n, 0.16, 'triangle', 0.085), i * 65);
    });
  }

  public wrong(): void {
    this.tone(240, 0.14, 'sawtooth', 0.045, 165);
  }

  public blast(): void {
    this.tone(210, 0.18, 'triangle', 0.11, 70);
  }
}

export const sfx = new SoundEngine();
