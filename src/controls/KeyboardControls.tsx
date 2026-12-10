import { useEffect } from 'react';
import { canPlayerMoveInState } from '../app/GameState';
import { useGameStore } from '../stores/gameStore';

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  run: boolean;
  joystickX: number;
  joystickY: number;
  handActive: boolean;
  handX: number;
  handY: number;
}

export const playerInputState: InputState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  run: false,
  joystickX: 0,
  joystickY: 0,
  handActive: false,
  handX: 0,
  handY: 0,
};

function clearKeyboardMovementKeys() {
  playerInputState.forward = false;
  playerInputState.backward = false;
  playerInputState.left = false;
  playerInputState.right = false;
  playerInputState.run = false;
}

export function KeyboardControls() {
  const experienceState = useGameStore((s) => s.experienceState);

  useEffect(() => {
    if (!canPlayerMoveInState(experienceState)) {
      clearKeyboardMovementKeys();
    }
  }, [experienceState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          playerInputState.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          playerInputState.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          playerInputState.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          playerInputState.right = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          playerInputState.run = true;
          break;
        case 'KeyE': {
          const store = useGameStore.getState();
          if (
            store.activeTarget?.type === 'door' &&
            store.doorState === 'closed'
          ) {
            store.triggerDoorOpen();
          } else if (
            store.activeTarget?.type === 'garden-door' &&
            store.gardenDoorState === 'closed'
          ) {
            store.triggerGardenDoorOpen();
          } else if (store.activeTarget?.id === 'floating-archives-book') {
            store.openComicBook();
          } else if (store.activeTarget?.id === 'abdou-mosta-tram') {
            store.openMostaTram();
          } else if (store.activeTarget?.type === 'photo') {
            store.openFrameInspection(store.activeTarget.id);
          }
          break;
        }
        case 'Escape': {
          const store = useGameStore.getState();
          if (store.isMostaTramOpen) {
            store.closeMostaTram();
          } else if (store.isComicBookOpen) {
            store.closeComicBook();
          } else if (store.experienceState === 'viewing-photo') {
            store.closeFrameInspection();
          } else {
            store.togglePause();
          }
          break;
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          playerInputState.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          playerInputState.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          playerInputState.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          playerInputState.right = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          playerInputState.run = false;
          break;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        clearKeyboardMovementKeys();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearKeyboardMovementKeys);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearKeyboardMovementKeys);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      clearKeyboardMovementKeys();
    };
  }, []);

  return null;
}
