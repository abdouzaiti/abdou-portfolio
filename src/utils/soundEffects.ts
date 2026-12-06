import { useGameStore } from '../stores/gameStore';

class SoundEffectsEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    const { isMuted } = useGameStore.getState();
    if (isMuted || typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public playDoorOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Subtle antique brass latch click
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(520, now);
    clickOsc.frequency.exponentialRampToValueAtTime(140, now + 0.06);
    clickGain.gain.setValueAtTime(0.08, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    clickOsc.connect(clickGain).connect(ctx.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.08);

    // 2. Warm wooden hinge swell
    const creakOsc = ctx.createOscillator();
    const creakFilter = ctx.createBiquadFilter();
    const creakGain = ctx.createGain();
    creakOsc.type = 'sawtooth';
    creakOsc.frequency.setValueAtTime(92, now + 0.08);
    creakOsc.frequency.linearRampToValueAtTime(118, now + 0.65);
    creakOsc.frequency.linearRampToValueAtTime(86, now + 1.25);

    creakFilter.type = 'bandpass';
    creakFilter.frequency.setValueAtTime(240, now + 0.08);
    creakFilter.Q.setValueAtTime(4.5, now + 0.08);

    creakGain.gain.setValueAtTime(0.0001, now + 0.08);
    creakGain.gain.linearRampToValueAtTime(0.032, now + 0.25);
    creakGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.35);

    creakOsc.connect(creakFilter).connect(creakGain).connect(ctx.destination);
    creakOsc.start(now + 0.08);
    creakOsc.stop(now + 1.4);
  }

  public playUiChime(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }
}

export const soundEffects = new SoundEffectsEngine();
