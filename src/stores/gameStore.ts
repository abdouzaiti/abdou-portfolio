import { create } from 'zustand';
import type {
  DoorState,
  ExperienceState,
  InteractionTarget,
} from '../app/GameState';

export type HandLeadingStatus = 'off' | 'initializing' | 'active' | 'error';

interface GameStoreState {
  experienceState: ExperienceState;
  stateBeforePause: ExperienceState;
  doorState: DoorState;
  gardenDoorState: DoorState;
  currentZone: 'hallway' | 'museum';
  activeTarget: InteractionTarget | null;
  inspectedFrameId: string | null;
  cameraSensitivity: number;
  isMuted: boolean;
  audioUnlocked: boolean;
  hasEnteredMuseum: boolean;
  resetCounter: number;
  gyroEnabled: boolean;
  gyroSupported: boolean;
  gyroPermissionDenied: boolean;
  touchControlsEnabled: boolean;
  handLeadingEnabled: boolean;
  handLeadingStatus: HandLeadingStatus;
  handLeadingError: string | null;
  handGestureLabel: string;
  assetsReady: boolean;
  loadingProgress: number;
  loadedAssetKeys: string[];

  setExperienceState: (next: ExperienceState) => void;
  setDoorState: (door: DoorState) => void;
  setCurrentZone: (zone: 'hallway' | 'museum') => void;
  setActiveTarget: (target: InteractionTarget | null) => void;
  setCameraSensitivity: (value: number) => void;
  setGyroEnabled: (enabled: boolean) => void;
  setGyroSupported: (supported: boolean) => void;
  setGyroPermissionDenied: (denied: boolean) => void;
  setTouchControlsEnabled: (enabled: boolean) => void;
  toggleTouchControls: () => void;
  setHandLeadingEnabled: (enabled: boolean) => void;
  toggleHandLeading: () => void;
  setHandLeadingState: (
    status: HandLeadingStatus,
    error?: string | null,
  ) => void;
  setHandGestureLabel: (label: string) => void;
  reportAssetLoaded: (key: string) => void;
  setLoadingProgress: (progress: number) => void;
  setAssetsReady: (ready: boolean) => void;
  toggleMute: () => void;
  unlockAudio: () => void;
  togglePause: () => void;
  resumeFromPause: () => void;
  startExperience: () => void;
  triggerDoorOpen: () => void;
  completeDoorOpen: () => void;
  triggerGardenDoorOpen: () => void;
  completeGardenDoorOpen: () => void;
  markEnteredMuseum: () => void;
  isComicBookOpen: boolean;
  openComicBook: () => void;
  closeComicBook: () => void;
  isMostaTramOpen: boolean;
  openMostaTram: () => void;
  closeMostaTram: () => void;
  openFrameInspection: (frameId: string) => void;
  closeFrameInspection: () => void;
  resetToHallway: () => void;
}

const isCoarsePointer =
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches ||
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0);

const hasGyroApi =
  typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;

export const useGameStore = create<GameStoreState>((set, get) => ({
  experienceState: 'loading',
  stateBeforePause: 'hallway',
  doorState: 'closed',
  gardenDoorState: 'closed',
  currentZone: 'hallway',
  activeTarget: null,
  inspectedFrameId: null,
  cameraSensitivity: 1.0,
  isMuted: false,
  audioUnlocked: false,
  hasEnteredMuseum: false,
  resetCounter: 0,
  gyroEnabled: false,
  gyroSupported: hasGyroApi,
  gyroPermissionDenied: false,
  touchControlsEnabled: isCoarsePointer,
  handLeadingEnabled: false,
  handLeadingStatus: 'off',
  handLeadingError: null,
  handGestureLabel: 'Show Hand',
  assetsReady: false,
  loadingProgress: 0,
  loadedAssetKeys: [],

  setExperienceState: (next) => set({ experienceState: next }),
  setDoorState: (doorState) => set({ doorState }),
  setCurrentZone: (currentZone) => set({ currentZone }),
  setActiveTarget: (activeTarget) => set({ activeTarget }),
  setCameraSensitivity: (cameraSensitivity) => set({ cameraSensitivity }),
  setGyroEnabled: (gyroEnabled) => set({ gyroEnabled }),
  setGyroSupported: (gyroSupported) => set({ gyroSupported }),
  setGyroPermissionDenied: (gyroPermissionDenied) =>
    set({ gyroPermissionDenied }),
  setTouchControlsEnabled: (touchControlsEnabled) =>
    set({ touchControlsEnabled }),
  toggleTouchControls: () =>
    set((s) => ({ touchControlsEnabled: !s.touchControlsEnabled })),
  setHandLeadingEnabled: (handLeadingEnabled) =>
    set({
      handLeadingEnabled,
      handLeadingStatus: handLeadingEnabled ? 'initializing' : 'off',
      handLeadingError: null,
      handGestureLabel: 'Show Hand',
    }),
  toggleHandLeading: () =>
    set((s) => {
      const next = !s.handLeadingEnabled;
      return {
        handLeadingEnabled: next,
        handLeadingStatus: next ? 'initializing' : 'off',
        handLeadingError: null,
        handGestureLabel: 'Show Hand',
      };
    }),
  setHandLeadingState: (handLeadingStatus, handLeadingError = null) =>
    set({ handLeadingStatus, handLeadingError }),
  setHandGestureLabel: (handGestureLabel) => set({ handGestureLabel }),
  reportAssetLoaded: (key) =>
    set((s) => {
      if (s.loadedAssetKeys.includes(key)) return s;
      const nextKeys = [...s.loadedAssetKeys, key];
      const modelPct = Math.round((nextKeys.length / 6) * 95);
      return {
        loadedAssetKeys: nextKeys,
        loadingProgress: Math.max(s.loadingProgress, modelPct),
      };
    }),
  setLoadingProgress: (loadingProgress) =>
    set((s) => ({
      loadingProgress: Math.max(s.loadingProgress, Math.min(99, loadingProgress)),
    })),
  setAssetsReady: (assetsReady) =>
    set((s) => ({
      assetsReady,
      loadingProgress: assetsReady ? 100 : s.loadingProgress,
    })),
  toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),
  unlockAudio: () => set({ audioUnlocked: true }),

  startExperience: () => {
    const current = get().experienceState;
    if (current === 'loading') {
      set({ experienceState: 'hallway', audioUnlocked: true });
    }
  },

  triggerDoorOpen: () => {
    const { doorState, experienceState } = get();
    if (doorState !== 'closed' || experienceState === 'door-opening') return;
    set({
      doorState: 'opening',
      experienceState: 'door-opening',
      activeTarget: null,
      audioUnlocked: true,
    });
  },

  completeDoorOpen: () => {
    const { doorState } = get();
    if (doorState === 'open') return;
    set({
      doorState: 'open',
      experienceState: 'museum-intro',
    });
  },

  triggerGardenDoorOpen: () => {
    const { gardenDoorState } = get();
    if (gardenDoorState !== 'closed') return;
    set({
      gardenDoorState: 'opening',
      activeTarget: null,
      audioUnlocked: true,
    });
  },

  completeGardenDoorOpen: () => {
    const { gardenDoorState } = get();
    if (gardenDoorState === 'open') return;
    set({
      gardenDoorState: 'open',
    });
  },

  markEnteredMuseum: () => {
    const { hasEnteredMuseum, experienceState } = get();
    if (!hasEnteredMuseum) {
      set({
        hasEnteredMuseum: true,
        currentZone: 'museum',
        experienceState:
          experienceState === 'museum-intro' ? 'exploring' : experienceState,
      });
    } else {
      set({ currentZone: 'museum' });
    }
  },

  togglePause: () => {
    const { experienceState, stateBeforePause } = get();
    if (experienceState === 'loading') return;
    if (experienceState === 'paused') {
      set({ experienceState: stateBeforePause });
    } else if (
      experienceState === 'hallway' ||
      experienceState === 'museum-intro' ||
      experienceState === 'exploring'
    ) {
      set({
        stateBeforePause: experienceState,
        experienceState: 'paused',
      });
    }
  },

  resumeFromPause: () => {
    const { experienceState, stateBeforePause } = get();
    if (experienceState === 'paused') {
      set({ experienceState: stateBeforePause });
    }
  },

  isComicBookOpen: false,

  openComicBook: () => {
    const { experienceState } = get();
    if (
      experienceState === 'hallway' ||
      experienceState === 'museum-intro' ||
      experienceState === 'exploring'
    ) {
      set({
        stateBeforePause: experienceState,
        experienceState: 'viewing-photo',
        isComicBookOpen: true,
      });
    } else {
      set({ isComicBookOpen: true });
    }
  },

  closeComicBook: () => {
    const { experienceState, stateBeforePause } = get();
    set({
      isComicBookOpen: false,
      experienceState:
        experienceState === 'viewing-photo'
          ? stateBeforePause === 'viewing-photo'
            ? 'exploring'
            : stateBeforePause
          : experienceState,
    });
  },

  isMostaTramOpen: false,

  openMostaTram: () => {
    const { experienceState } = get();
    if (
      experienceState === 'hallway' ||
      experienceState === 'museum-intro' ||
      experienceState === 'exploring'
    ) {
      set({
        stateBeforePause: experienceState,
        experienceState: 'viewing-photo',
        isMostaTramOpen: true,
      });
    } else {
      set({ isMostaTramOpen: true });
    }
  },

  closeMostaTram: () => {
    const { experienceState, stateBeforePause } = get();
    set({
      isMostaTramOpen: false,
      experienceState:
        experienceState === 'viewing-photo'
          ? stateBeforePause === 'viewing-photo'
            ? 'exploring'
            : stateBeforePause
          : experienceState,
    });
  },

  openFrameInspection: (frameId) => {
    const { experienceState } = get();
    if (
      experienceState === 'hallway' ||
      experienceState === 'museum-intro' ||
      experienceState === 'exploring'
    ) {
      set({
        stateBeforePause: experienceState,
        experienceState: 'viewing-photo',
        inspectedFrameId: frameId,
      });
    }
  },

  closeFrameInspection: () => {
    const { experienceState, stateBeforePause } = get();
    if (experienceState === 'viewing-photo') {
      set({
        experienceState:
          stateBeforePause === 'viewing-photo' ? 'exploring' : stateBeforePause,
        inspectedFrameId: null,
      });
    }
  },

  resetToHallway: () =>
    set((s) => ({
      experienceState: 'hallway',
      stateBeforePause: 'hallway',
      doorState: 'closed',
      gardenDoorState: 'closed',
      currentZone: 'hallway',
      activeTarget: null,
      inspectedFrameId: null,
      isComicBookOpen: false,
      isMostaTramOpen: false,
      hasEnteredMuseum: false,
      resetCounter: s.resetCounter + 1,
    })),
}));
