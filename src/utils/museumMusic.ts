import { useGameStore } from '../stores/gameStore';

const BASE_MUSIC_VOLUME = 0.58;
const DUCKED_MULTIPLIER = 0.42;

class MuseumDualTrackMusicEngine {
  private museumAudio: HTMLAudioElement | null = null;
  private gardenAudio: HTMLAudioElement | null = null;
  private unsubscribeStore: (() => void) | null = null;
  private fadeTimer: number | null = null;

  private lastPlayerZ = 6.2;
  private lastComputedZ = NaN;

  private currentMuseumVol = 0;
  private currentGardenVol = 0;
  private targetMuseumVol = 0;
  private targetGardenVol = 0;

  private ensureElements(): void {
    if (typeof window === 'undefined') return;

    if (!this.museumAudio) {
      const m = new Audio('/museum.mp3');
      m.loop = true;
      m.preload = 'auto';
      m.volume = 0;
      this.museumAudio = m;
    }

    if (!this.gardenAudio) {
      const g = new Audio('/garden.mp3');
      g.loop = true;
      g.preload = 'auto';
      g.volume = 0;
      this.gardenAudio = g;
    }

    if (!this.unsubscribeStore) {
      this.unsubscribeStore = useGameStore.subscribe(() => {
        this.recomputeTargets();
      });
    }

    if (this.fadeTimer === null) {
      this.fadeTimer = window.setInterval(() => {
        this.stepVolumes();
      }, 40);
    }
  }

  private safePlay(audio: HTMLAudioElement | null): void {
    if (!audio || !audio.paused) return;
    void audio.play().catch(() => undefined);
  }

  private safePause(audio: HTMLAudioElement | null): void {
    if (!audio || audio.paused) return;
    audio.pause();
  }

  private recomputeTargets(): void {
    const {
      isMuted,
      audioUnlocked,
      doorState,
      gardenDoorState,
      experienceState,
    } = useGameStore.getState();

    // Music does not start until player is unlocked and opens the main museum door
    if (
      isMuted ||
      !audioUnlocked ||
      experienceState === 'loading' ||
      doorState === 'closed'
    ) {
      this.targetMuseumVol = 0;
      this.targetGardenVol = 0;
      if (doorState === 'closed') {
        if (this.museumAudio) {
          this.safePause(this.museumAudio);
          this.museumAudio.currentTime = 0;
        }
        if (this.gardenAudio) {
          this.safePause(this.gardenAudio);
          this.gardenAudio.currentTime = 0;
        }
        this.currentMuseumVol = 0;
        this.currentGardenVol = 0;
      }
      return;
    }

    const duck =
      experienceState === 'viewing-photo' || experienceState === 'paused'
        ? DUCKED_MULTIPLIER
        : 1.0;

    // Garden door still closed: only museum.mp3 plays
    if (gardenDoorState === 'closed') {
      this.targetMuseumVol = BASE_MUSIC_VOLUME * duck;
      this.targetGardenVol = 0;
      return;
    }

    const z = this.lastPlayerZ;

    // Crossfade band spans from main gallery approach (z = -15.4) to garden entry (z = -20.85)
    if (z <= -20.85) {
      // Inside the Algerian garden: stop museum.mp3 completely, keep only garden.mp3
      this.targetMuseumVol = 0;
      this.targetGardenVol = BASE_MUSIC_VOLUME * duck;
      return;
    }

    if (z >= -15.4) {
      // Inside the main museum away from the open garden door: stop garden.mp3, keep only museum.mp3
      this.targetMuseumVol = BASE_MUSIC_VOLUME * duck;
      this.targetGardenVol = 0;
      return;
    }

    // Between -15.4 and -20.85: smooth proximity crossfade on both entry and exit ('flokhra')
    const t = Math.max(0, Math.min(1, (-15.4 - z) / (-15.4 - -20.85)));
    const gardenMix = 0.1 + t * 0.85;
    const museumMix = 1.0 - t * 0.88;

    this.targetMuseumVol = BASE_MUSIC_VOLUME * museumMix * duck;
    this.targetGardenVol = BASE_MUSIC_VOLUME * gardenMix * duck;
  }

  private stepVolumes(): void {
    const museumSettled =
      Math.abs(this.targetMuseumVol - this.currentMuseumVol) < 0.001 &&
      (!this.museumAudio ||
        (this.targetMuseumVol > 0.005
          ? !this.museumAudio.paused
          : this.museumAudio.paused));
    const gardenSettled =
      Math.abs(this.targetGardenVol - this.currentGardenVol) < 0.001 &&
      (!this.gardenAudio ||
        (this.targetGardenVol > 0.005
          ? !this.gardenAudio.paused
          : this.gardenAudio.paused));

    if (museumSettled && gardenSettled) {
      return;
    }

    const blend = 0.16;

    this.currentMuseumVol += (this.targetMuseumVol - this.currentMuseumVol) * blend;
    this.currentGardenVol += (this.targetGardenVol - this.currentGardenVol) * blend;

    if (Math.abs(this.targetMuseumVol - this.currentMuseumVol) < 0.004) {
      this.currentMuseumVol = this.targetMuseumVol;
    }
    if (Math.abs(this.targetGardenVol - this.currentGardenVol) < 0.004) {
      this.currentGardenVol = this.targetGardenVol;
    }

    if (this.museumAudio) {
      if (this.targetMuseumVol > 0.005 || this.currentMuseumVol > 0.005) {
        this.museumAudio.volume = Math.max(0, Math.min(1, this.currentMuseumVol));
        this.safePlay(this.museumAudio);
      } else {
        this.museumAudio.volume = 0;
        this.safePause(this.museumAudio);
      }
    }

    if (this.gardenAudio) {
      if (this.targetGardenVol > 0.005 || this.currentGardenVol > 0.005) {
        this.gardenAudio.volume = Math.max(0, Math.min(1, this.currentGardenVol));
        this.safePlay(this.gardenAudio);
      } else {
        this.gardenAudio.volume = 0;
        this.safePause(this.gardenAudio);
      }
    }
  }

  public start(): void {
    this.ensureElements();
    this.lastComputedZ = this.lastPlayerZ;
    this.recomputeTargets();
    this.stepVolumes();
  }

  public updateProximity(playerZ: number): void {
    this.lastPlayerZ = playerZ;
    if (
      !Number.isNaN(this.lastComputedZ) &&
      Math.abs(playerZ - this.lastComputedZ) < 0.04
    ) {
      return;
    }
    this.lastComputedZ = playerZ;
    this.ensureElements();
    this.recomputeTargets();
  }

  public syncWithStore(): void {
    this.ensureElements();
    this.lastComputedZ = this.lastPlayerZ;
    this.recomputeTargets();
  }

  public dispose(): void {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.unsubscribeStore) {
      this.unsubscribeStore();
      this.unsubscribeStore = null;
    }
    this.safePause(this.museumAudio);
    this.safePause(this.gardenAudio);
    this.museumAudio = null;
    this.gardenAudio = null;
  }
}

export const museumMusic = new MuseumDualTrackMusicEngine();
