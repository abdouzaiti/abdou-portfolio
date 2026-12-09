import { useGameStore } from '../stores/gameStore';

interface ChordVoicing {
  bass: number; // Deep warm sub-bass root (Hz)
  pianoChord: number[]; // Intimate dark-pop upright piano / Rhodes voicings (Hz)
  vocalPad: number[]; // Ethereal formant-filtered harmony frequencies (Hz)
  melody: number[]; // Moody top-line motif notes (Hz)
}

// Bittersweet, moody E-minor progression inspired by Finneas & Billie Eilish ballads
const PROGRESSION: ChordVoicing[] = [
  {
    // Em9
    bass: 41.2, // E1
    pianoChord: [164.81, 246.94, 293.66, 369.99],
    vocalPad: [329.63, 493.88, 739.99],
    melody: [739.99, 659.25, 587.33, 493.88],
  },
  {
    // Cmaj7
    bass: 65.41, // C2
    pianoChord: [130.81, 246.94, 329.63, 392.0],
    vocalPad: [261.63, 493.88, 659.25],
    melody: [659.25, 587.33, 493.88, 392.0],
  },
  {
    // Gmaj7
    bass: 49.0, // G1
    pianoChord: [196.0, 246.94, 369.99, 440.0],
    vocalPad: [392.0, 493.88, 739.99],
    melody: [739.99, 587.33, 493.88, 440.0],
  },
  {
    // D6sus4 -> D6
    bass: 73.42, // D2
    pianoChord: [146.83, 220.0, 246.94, 369.99],
    vocalPad: [293.66, 440.0, 587.33],
    melody: [587.33, 554.37, 493.88, 440.0],
  },
  {
    // Am9
    bass: 55.0, // A1
    pianoChord: [110.0, 220.0, 246.94, 329.63],
    vocalPad: [261.63, 440.0, 587.33],
    melody: [659.25, 587.33, 493.88, 392.0],
  },
  {
    // B7sus4 -> Bm7
    bass: 61.74, // B1
    pianoChord: [123.47, 220.0, 293.66, 369.99],
    vocalPad: [246.94, 369.99, 587.33],
    melody: [587.33, 493.88, 440.0, 369.99],
  },
];

class MuseumAmbientMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private zoneFilter: BiquadFilterNode | null = null;
  private dryBus: GainNode | null = null;
  private reverbBus: GainNode | null = null;
  private subBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isPlaying = false;
  private stepTimer: number | null = null;
  private chordIndex = 0;
  private stepIndex = 0;
  private unsubscribeStore: (() => void) | null = null;

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private initGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      const ctx = this.ctx;
      this.noiseBuffer = this.createNoiseBuffer(ctx);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      const zoneFilter = ctx.createBiquadFilter();
      zoneFilter.type = 'lowpass';
      zoneFilter.frequency.setValueAtTime(2400, ctx.currentTime);
      zoneFilter.Q.setValueAtTime(0.55, ctx.currentTime);

      const dryBus = ctx.createGain();
      dryBus.gain.setValueAtTime(0.72, ctx.currentTime);

      const reverbBus = ctx.createGain();
      reverbBus.gain.setValueAtTime(0.46, ctx.currentTime);

      // Dedicated clean low-end bus for tight, warm sub-bass (bypasses reverb)
      const subBus = ctx.createGain();
      subBus.gain.setValueAtTime(0.85, ctx.currentTime);

      // Atmospheric dark bedroom-pop stereo reverb
      const delayL = ctx.createDelay(1.0);
      delayL.delayTime.setValueAtTime(0.32, ctx.currentTime);
      const delayR = ctx.createDelay(1.0);
      delayR.delayTime.setValueAtTime(0.47, ctx.currentTime);

      const dampL = ctx.createBiquadFilter();
      dampL.type = 'lowpass';
      dampL.frequency.setValueAtTime(1050, ctx.currentTime);
      const dampR = ctx.createBiquadFilter();
      dampR.type = 'lowpass';
      dampR.frequency.setValueAtTime(980, ctx.currentTime);

      const fbL = ctx.createGain();
      fbL.gain.setValueAtTime(0.36, ctx.currentTime);
      const fbR = ctx.createGain();
      fbR.gain.setValueAtTime(0.34, ctx.currentTime);

      const merger = ctx.createChannelMerger(2);

      dryBus.connect(zoneFilter);
      subBus.connect(masterGain);

      reverbBus.connect(delayL);
      reverbBus.connect(delayR);

      delayL.connect(dampL);
      dampL.connect(fbL);
      fbL.connect(delayR);
      dampL.connect(merger, 0, 0);

      delayR.connect(dampR);
      dampR.connect(fbR);
      fbR.connect(delayL);
      dampR.connect(merger, 0, 1);

      merger.connect(zoneFilter);
      zoneFilter.connect(masterGain);
      masterGain.connect(ctx.destination);

      this.masterGain = masterGain;
      this.zoneFilter = zoneFilter;
      this.dryBus = dryBus;
      this.reverbBus = reverbBus;
      this.subBus = subBus;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }

    return this.ctx;
  }

  public syncWithStore(): void {
    const { isMuted, audioUnlocked, currentZone, doorState, experienceState } =
      useGameStore.getState();

    if (audioUnlocked && !this.isPlaying && !isMuted) {
      this.start();
    }

    if (!this.ctx || !this.masterGain || !this.zoneFilter) return;

    const now = this.ctx.currentTime;

    if (isMuted || !audioUnlocked || experienceState === 'loading') {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
      return;
    }

    let targetVol = 0.34;
    let targetCutoff = 2600;

    if (currentZone === 'hallway' && doorState === 'closed') {
      // Muffled bass-heavy moodiness outside the gallery doors
      targetVol = 0.19;
      targetCutoff = 650;
    } else if (
      experienceState === 'viewing-photo' ||
      experienceState === 'paused'
    ) {
      targetVol = 0.21;
      targetCutoff = 1600;
    }

    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(targetVol, now, 0.45);

    this.zoneFilter.frequency.cancelScheduledValues(now);
    this.zoneFilter.frequency.setTargetAtTime(targetCutoff, now, 0.55);
  }

  public start(): void {
    const ctx = this.initGraph();
    if (!ctx) return;

    if (!this.unsubscribeStore) {
      this.unsubscribeStore = useGameStore.subscribe(() => {
        this.syncWithStore();
      });
    }

    if (!this.isPlaying) {
      this.isPlaying = true;
      this.scheduleNextStep(100);
    }

    this.syncWithStore();
  }

  private playSubBass(freq: number, duration: number): void {
    if (!this.ctx || !this.subBus) return;
    const { isMuted, audioUnlocked } = useGameStore.getState();
    if (isMuted || !audioUnlocked) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(160, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.24, now + 0.06);
    env.gain.setValueAtTime(0.2, now + duration * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Pure deep sub + subtle 2nd harmonic warmth for laptop/phone speakers
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, now);

    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);
    const overtoneGain = ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.22, now);

    sub.connect(lp);
    overtone.connect(overtoneGain).connect(lp);
    lp.connect(env).connect(this.subBus);

    sub.start(now);
    overtone.start(now);
    sub.stop(now + duration + 0.08);
    overtone.stop(now + duration + 0.08);
  }

  private playWarmPianoKey(
    freq: number,
    velocity: number,
    duration: number,
    bright = false,
  ): void {
    if (!this.ctx || !this.dryBus || !this.reverbBus) return;
    const { isMuted, audioUnlocked } = useGameStore.getState();
    if (isMuted || !audioUnlocked) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(bright ? 1850 : 1200, now);
    filter.frequency.exponentialRampToValueAtTime(320, now + duration * 0.7);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(velocity, now + 0.015);
    env.gain.exponentialRampToValueAtTime(velocity * 0.36, now + duration * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Warm Rhodes / close-mic upright tone
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);
    const h2 = ctx.createGain();
    h2.gain.setValueAtTime(bright ? 0.2 : 0.12, now);

    osc1.connect(filter);
    osc2.connect(h2).connect(filter);

    filter.connect(env);
    env.connect(this.dryBus);
    env.connect(this.reverbBus);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.08);
    osc2.stop(now + duration + 0.08);
  }

  private playVocalHarmonyPad(freqs: number[], duration: number): void {
    if (!this.ctx || !this.dryBus || !this.reverbBus) return;
    const { isMuted, audioUnlocked } = useGameStore.getState();
    if (isMuted || !audioUnlocked) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Formant bandpass gives an intimate breathy vocal-choir character
    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(620, now);
    formant.Q.setValueAtTime(1.1, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.055, now + duration * 0.38);
    env.gain.linearRampToValueAtTime(0.04, now + duration * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Subtle slow vibrato LFO
    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(4.6, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(1.4, now);
    lfo.connect(lfoGain);

    formant.connect(env);
    env.connect(this.dryBus);
    env.connect(this.reverbBus);

    lfo.start(now);
    lfo.stop(now + duration + 0.1);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * (1 + (idx - 1) * 0.0018), now);
      lfoGain.connect(osc.frequency);

      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(0.18, now);
      osc.connect(voiceGain).connect(formant);

      osc.start(now);
      osc.stop(now + duration + 0.1);
    });
  }

  private playMutedKick(): void {
    if (!this.ctx || !this.subBus) return;
    const { isMuted, audioUnlocked } = useGameStore.getState();
    if (isMuted || !audioUnlocked) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(108, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.19, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    osc.connect(gain).connect(this.subBus);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  private playSoftSnap(): void {
    if (!this.ctx || !this.dryBus || !this.reverbBus || !this.noiseBuffer)
      return;
    const { isMuted, audioUnlocked } = useGameStore.getState();
    if (isMuted || !audioUnlocked) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Intimate Finneas finger-snap / soft rim click
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, now);
    bp.Q.setValueAtTime(2.6, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.048, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    src.connect(bp).connect(gain);
    gain.connect(this.dryBus);
    gain.connect(this.reverbBus);

    src.start(now);
    src.stop(now + 0.1);
  }

  private scheduleNextStep(delayMs: number): void {
    if (!this.isPlaying) return;

    this.stepTimer = window.setTimeout(() => {
      if (!this.isPlaying) return;

      const { isMuted, audioUnlocked, experienceState } =
        useGameStore.getState();

      if (!isMuted && audioUnlocked && experienceState !== 'loading') {
        const chord = PROGRESSION[this.chordIndex];
        const step = this.stepIndex; // 0..7 (8 eighth-note steps per bar at ~72 BPM)

        if (step === 0) {
          // Beat 1: Deep sub-bass drop + muffled kick + soft rolled piano chord + vocal harmony pad
          this.playMutedKick();
          this.playSubBass(chord.bass, 3.15);
          this.playVocalHarmonyPad(chord.vocalPad, 3.35);
          chord.pianoChord.forEach((f, idx) => {
            window.setTimeout(() => {
              this.playWarmPianoKey(f, 0.11, 2.8);
            }, idx * 28);
          });
        } else if (step === 2) {
          // Beat 2: Intimate finger snap + sparse top melody note
          this.playSoftSnap();
          this.playWarmPianoKey(chord.melody[0], 0.11, 2.2, true);
        } else if (step === 3) {
          // Subtle syncopated ghost kick & inner chord pulse
          if (Math.random() > 0.35) {
            this.playMutedKick();
          }
          this.playWarmPianoKey(chord.pianoChord[1], 0.07, 1.6);
        } else if (step === 5) {
          // Moody descending melody note
          this.playWarmPianoKey(chord.melody[1], 0.1, 2.0, true);
        } else if (step === 6) {
          // Beat 4: Soft finger snap + closing harmonic answer
          this.playSoftSnap();
          const note =
            Math.random() > 0.4 ? chord.melody[2] : chord.melody[3];
          this.playWarmPianoKey(note, 0.09, 2.1, true);
        }
      }

      this.stepIndex++;
      if (this.stepIndex >= 8) {
        this.stepIndex = 0;
        this.chordIndex = (this.chordIndex + 1) % PROGRESSION.length;
      }

      // ~72 BPM eighth-note pulse (~416ms per eighth note -> ~3.3s per bar)
      this.scheduleNextStep(416);
    }, delayMs);
  }

  public dispose(): void {
    this.isPlaying = false;
    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.unsubscribeStore) {
      this.unsubscribeStore();
      this.unsubscribeStore = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
  }
}

export const museumMusic = new MuseumAmbientMusicEngine();
