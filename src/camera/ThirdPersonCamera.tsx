import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { canPlayerMoveInState } from '../app/GameState';
import { gyroCameraInput } from '../controls/GyroscopeControls';
import { useGameStore } from '../stores/gameStore';

export const playerWorldPos = new THREE.Vector3(0, 0.05, 6.2);
export const cameraOrbitState = {
  yaw: 0,      // 0 = looking along -Z toward the double door and museum
  pitch: 0.24, // Slight downward angle behind character
};

const _targetFocus = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();

export function ThirdPersonCamera() {
  const { camera, gl, scene } = useThree();
  const dragPointerIdRef = useRef<number | null>(null);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const currentCamPosRef = useRef(new THREE.Vector3(0, 2.2, 9.2));

  useEffect(() => {
    const dom = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
      if (dragPointerIdRef.current !== null) return;
      dragPointerIdRef.current = e.pointerId;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (dragPointerIdRef.current !== e.pointerId) return;
      const state = useGameStore.getState().experienceState;
      if (!canPlayerMoveInState(state)) return;

      const touchBoost = e.pointerType === 'touch' ? 1.25 : 1.0;
      const sens = useGameStore.getState().cameraSensitivity * 0.0045 * touchBoost;
      const dx = e.clientX - lastPointerRef.current.x;
      const dy = e.clientY - lastPointerRef.current.y;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };

      cameraOrbitState.yaw -= dx * sens;
      cameraOrbitState.pitch = THREE.MathUtils.clamp(
        cameraOrbitState.pitch + dy * sens * 0.75,
        -0.18,
        0.72,
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      if (dragPointerIdRef.current === e.pointerId) {
        dragPointerIdRef.current = null;
      }
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const orbitDist = 3.1;

    // Smoothly consume pending gyroscope rotation deltas
    if (
      Math.abs(gyroCameraInput.pendingDeltaYaw) > 0.00001 ||
      Math.abs(gyroCameraInput.pendingDeltaPitch) > 0.00001
    ) {
      const gyroBlend = 1 - Math.exp(-18 * dt);
      const stepYaw = gyroCameraInput.pendingDeltaYaw * gyroBlend;
      const stepPitch = gyroCameraInput.pendingDeltaPitch * gyroBlend;

      cameraOrbitState.yaw += stepYaw;
      cameraOrbitState.pitch = THREE.MathUtils.clamp(
        cameraOrbitState.pitch + stepPitch,
        -0.18,
        0.72,
      );

      gyroCameraInput.pendingDeltaYaw -= stepYaw;
      gyroCameraInput.pendingDeltaPitch -= stepPitch;
    }

    _targetFocus.set(
      playerWorldPos.x,
      playerWorldPos.y + 1.38,
      playerWorldPos.z,
    );

    const cosP = Math.cos(cameraOrbitState.pitch);
    const sinP = Math.sin(cameraOrbitState.pitch);
    const sinY = Math.sin(cameraOrbitState.yaw);
    const cosY = Math.cos(cameraOrbitState.yaw);

    // Offset behind character based on yaw & pitch
    _desiredCamPos.set(
      _targetFocus.x + sinY * cosP * orbitDist,
      _targetFocus.y + sinP * orbitDist + 0.15,
      _targetFocus.z + cosY * cosP * orbitDist,
    );

    // Collision-aware camera pull-in against architectural walls
    _rayDir.subVectors(_desiredCamPos, _targetFocus);
    const desiredLen = _rayDir.length();
    if (desiredLen > 0.001) {
      _rayDir.divideScalar(desiredLen);
      _raycaster.set(_targetFocus, _rayDir);
      _raycaster.near = 0.25;
      _raycaster.far = desiredLen;

      const arch = scene.getObjectByName('museum-architecture');
      if (arch) {
        const hits = _raycaster.intersectObject(arch, true);
        if (hits.length > 0 && hits[0].distance < desiredLen) {
          const safeDist = Math.max(0.75, hits[0].distance - 0.22);
          _desiredCamPos
            .copy(_targetFocus)
            .addScaledVector(_rayDir, safeDist);
        }
      }
    }

    // Clamp minimum camera height above floor
    _desiredCamPos.y = Math.max(0.45, _desiredCamPos.y);

    // Exponential damping for smooth camera follow
    const dampLambda = 11;
    currentCamPosRef.current.x = THREE.MathUtils.damp(
      currentCamPosRef.current.x,
      _desiredCamPos.x,
      dampLambda,
      dt,
    );
    currentCamPosRef.current.y = THREE.MathUtils.damp(
      currentCamPosRef.current.y,
      _desiredCamPos.y,
      dampLambda,
      dt,
    );
    currentCamPosRef.current.z = THREE.MathUtils.damp(
      currentCamPosRef.current.z,
      _desiredCamPos.z,
      dampLambda,
      dt,
    );

    camera.position.copy(currentCamPosRef.current);
    camera.lookAt(_targetFocus);
  });

  return null;
}
