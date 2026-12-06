import { useEffect } from 'react';
import * as THREE from 'three';
import { canPlayerMoveInState } from '../app/GameState';
import { useGameStore } from '../stores/gameStore';

// Shared mutable delta queue consumed & smoothed by ThirdPersonCamera
export const gyroCameraInput = {
  pendingDeltaYaw: 0,
  pendingDeltaPitch: 0,
  hasReceivedReading: false,
};

const _euler = new THREE.Euler();
const _quat = new THREE.Quaternion();
const _q0 = new THREE.Quaternion();
const _q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)); // -PI/2 around X
const _zee = new THREE.Vector3(0, 0, 1);
const _lookDir = new THREE.Vector3();

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export async function requestGyroscopePermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
    useGameStore.getState().setGyroSupported(false);
    return false;
  }

  const DevOrient =
    window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;

  if (typeof DevOrient.requestPermission === 'function') {
    try {
      const response = await DevOrient.requestPermission();
      const granted = response === 'granted';
      useGameStore.getState().setGyroEnabled(granted);
      useGameStore.getState().setGyroPermissionDenied(!granted);
      return granted;
    } catch {
      useGameStore.getState().setGyroEnabled(false);
      useGameStore.getState().setGyroPermissionDenied(true);
      return false;
    }
  }

  // Android / browsers without explicit permission prompt
  useGameStore.getState().setGyroEnabled(true);
  useGameStore.getState().setGyroPermissionDenied(false);
  return true;
}

export function GyroscopeControls() {
  const gyroEnabled = useGameStore((s) => s.gyroEnabled);
  const resetCounter = useGameStore((s) => s.resetCounter);

  useEffect(() => {
    gyroCameraInput.pendingDeltaYaw = 0;
    gyroCameraInput.pendingDeltaPitch = 0;
    gyroCameraInput.hasReceivedReading = false;

    if (!gyroEnabled) return;

    let prevYaw: number | null = null;
    let prevPitch: number | null = null;

    const getScreenOrientationRad = () => {
      const angle =
        window.screen?.orientation?.angle ??
        (window as unknown as { orientation?: number }).orientation ??
        0;
      return THREE.MathUtils.degToRad(angle);
    };

    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (e.alpha === null || e.beta === null || e.gamma === null) return;

      const state = useGameStore.getState();
      if (!canPlayerMoveInState(state.experienceState)) {
        // Keep baseline synced while paused/viewing so unpausing doesn't jump
        prevYaw = null;
        prevPitch = null;
        return;
      }

      const alpha = THREE.MathUtils.degToRad(e.alpha);
      const beta = THREE.MathUtils.degToRad(e.beta);
      const gamma = THREE.MathUtils.degToRad(e.gamma);
      const orient = getScreenOrientationRad();

      // Gimbal-lock-free YXZ quaternion orientation (same standard as Three.js DeviceOrientation)
      _euler.set(beta, alpha, -gamma, 'YXZ');
      _quat.setFromEuler(_euler);
      _quat.multiply(_q1);
      _quat.multiply(_q0.setFromAxisAngle(_zee, -orient));

      _lookDir.set(0, 0, -1).applyQuaternion(_quat);

      const phoneYaw = Math.atan2(-_lookDir.x, -_lookDir.z);
      const phonePitch = Math.asin(THREE.MathUtils.clamp(_lookDir.y, -0.99, 0.99));

      gyroCameraInput.hasReceivedReading = true;

      if (prevYaw !== null && prevPitch !== null) {
        let dYaw = phoneYaw - prevYaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;

        const dPitch = phonePitch - prevPitch;

        // Deadband tiny MEMS sensor jitter (< 0.0005 rad) while remaining ultra responsive
        const sens = state.cameraSensitivity;
        if (Math.abs(dYaw) > 0.0004) {
          gyroCameraInput.pendingDeltaYaw += dYaw * sens;
        }
        if (Math.abs(dPitch) > 0.0004) {
          // Tilting phone up (phonePitch increases) lowers camera orbit pitch to look upward
          gyroCameraInput.pendingDeltaPitch -= dPitch * sens * 0.9;
        }
      }

      prevYaw = phoneYaw;
      prevPitch = phonePitch;
    };

    window.addEventListener('deviceorientation', onDeviceOrientation, true);
    return () => {
      window.removeEventListener('deviceorientation', onDeviceOrientation, true);
    };
  }, [gyroEnabled, resetCounter]);

  return null;
}
