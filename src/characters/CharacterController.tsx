import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  CapsuleCollider,
  RapierRigidBody,
  RigidBody,
} from '@react-three/rapier';
import {
  canPlayerMoveInState,
  GARDEN_DIMS,
  HALLWAY_DIMS,
} from '../app/GameState';
import {
  cameraOrbitState,
  playerWorldPos,
} from '../camera/ThirdPersonCamera';
import { playerInputState } from '../controls/KeyboardControls';
import { MUSEUM_FRAME_LAYOUT } from '../data/frameLayout';
import { useGameStore } from '../stores/gameStore';
import { museumMusic } from '../utils/museumMusic';
import { GirlfriendCharacter } from './GirlfriendCharacter';

const _moveDir = new THREE.Vector3();
const _forwardVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();
const _doorPos = new THREE.Vector3(0, 0, 0);
const _gardenDoorPos = new THREE.Vector3(...GARDEN_DIMS.doorPosition);

export function CharacterController() {
  const bodyRef = useRef<RapierRigidBody>(null);
  const visualGroupRef = useRef<THREE.Group>(null);
  const facingYawRef = useRef(Math.PI);
  const speedRef = useRef(0);
  const isRunningRef = useRef(false);
  const resetCounter = useGameStore((s) => s.resetCounter);

  // Reset player back to hallway spawn when requested
  useEffect(() => {
    if (!bodyRef.current) return;
    const [sx, sy, sz] = HALLWAY_DIMS.spawnPosition;
    bodyRef.current.setTranslation({ x: sx, y: sy + 0.9, z: sz }, true);
    bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
    playerWorldPos.set(sx, sy, sz);
    cameraOrbitState.yaw = 0;
    cameraOrbitState.pitch = 0.24;
    facingYawRef.current = Math.PI;
    speedRef.current = 0;
    isRunningRef.current = false;
  }, [resetCounter]);

  useFrame((_, delta) => {
    const body = bodyRef.current;
    if (!body) return;

    const dt = Math.min(delta, 0.05);
    const store = useGameStore.getState();
    const canMove = canPlayerMoveInState(store.experienceState);

    const t = body.translation();
    // Capsule center is ~0.88m above ground when standing
    const groundY = Math.max(0, t.y - 0.88);
    playerWorldPos.set(t.x, groundY, t.z);
    museumMusic.updateProximity(t.z);

    // Zone transition detection when walking through open doorway into museum
    if (t.z < -0.7 && store.currentZone === 'hallway') {
      store.markEnteredMuseum();
    } else if (t.z >= 0.3 && store.currentZone === 'museum') {
      store.setCurrentZone('hallway');
    }

    // Proximity check for the closed vintage double door
    if (store.doorState === 'closed' && store.experienceState === 'hallway') {
      const distToDoor = Math.hypot(t.x - _doorPos.x, t.z - _doorPos.z);
      if (distToDoor < 2.6) {
        if (store.activeTarget?.id !== 'entrance-double-door') {
          store.setActiveTarget({
            id: 'entrance-double-door',
            type: 'door',
            label: 'Press E to open',
            distance: distToDoor,
          });
        }
      } else if (store.activeTarget?.id === 'entrance-double-door') {
        store.setActiveTarget(null);
      }
    } else if (store.activeTarget?.id === 'entrance-double-door') {
      store.setActiveTarget(null);
    }

    // Proximity & auto-open check for the Algerian Garden cedar double door
    const distToGardenDoor = Math.hypot(
      t.x - _gardenDoorPos.x,
      t.z - _gardenDoorPos.z,
    );

    if (
      store.gardenDoorState === 'closed' &&
      store.currentZone === 'museum' &&
      distToGardenDoor < 3.6
    ) {
      store.triggerGardenDoorOpen();
    }

    const isNearGardenDoor =
      store.gardenDoorState === 'closed' &&
      store.currentZone === 'museum' &&
      distToGardenDoor >= 3.6 &&
      distToGardenDoor < 4.5;

    if (isNearGardenDoor) {
      if (store.activeTarget?.id !== 'garden-double-door') {
        store.setActiveTarget({
          id: 'garden-double-door',
          type: 'garden-door',
          label: 'Press E to open Garden Door',
          distance: distToGardenDoor,
        });
      }
    } else if (store.activeTarget?.id === 'garden-double-door') {
      store.setActiveTarget(null);
    }

    // Proximity check for gallery exhibition frames (both museum and hallway)
    const canCheckFrames =
      !isNearGardenDoor &&
      ((store.currentZone === 'museum' &&
        (store.experienceState === 'exploring' ||
          store.experienceState === 'museum-intro')) ||
        (store.currentZone === 'hallway' &&
          store.experienceState === 'hallway' &&
          store.activeTarget?.id !== 'entrance-double-door'));

    if (canCheckFrames) {
      let closestFrame: (typeof MUSEUM_FRAME_LAYOUT)[0] | null = null;
      let minDistance = 2.85;

      for (let i = 0; i < MUSEUM_FRAME_LAYOUT.length; i++) {
        const f = MUSEUM_FRAME_LAYOUT[i];
        if (!f.imageSrc && !f.appUrl) continue;
        const [fx, , fz] = f.position;
        const dist = Math.hypot(t.x - fx, t.z - fz);
        if (dist < minDistance) {
          minDistance = dist;
          closestFrame = f;
        }
      }

      // Proximity check for central floating portfolio book pedestal in the Algerian garden
      const distToBook = Math.hypot(
        t.x - GARDEN_DIMS.bookPosition[0],
        t.z - GARDEN_DIMS.bookPosition[2],
      );
      if (distToBook < 2.4 && distToBook < minDistance) {
        minDistance = distToBook;
        closestFrame = {
          id: 'floating-archives-book',
          title: 'Portfolio Book',
        } as any;
      }

      // Proximity check for Abdou sculpture in the West bay (Mosta Tram live experience)
      const distToAbdou = Math.hypot(
        t.x - GARDEN_DIMS.abdouPosition[0],
        t.z - GARDEN_DIMS.abdouPosition[2],
      );
      if (distToAbdou < 2.55 && distToAbdou < minDistance) {
        minDistance = distToAbdou;
        closestFrame = {
          id: 'abdou-mosta-tram',
          title: 'Mosta Tram (Live App)',
        } as any;
      }

      if (closestFrame) {
        if (store.activeTarget?.id !== closestFrame.id) {
          store.setActiveTarget({
            id: closestFrame.id,
            type: 'photo',
            label: `Press E to view ${closestFrame.title || 'Project'}`,
            distance: minDistance,
          });
        }
      } else if (store.activeTarget?.type === 'photo') {
        store.setActiveTarget(null);
      }
    }

    // Movement calculation relative to camera yaw
    let inputX =
      (playerInputState.right ? 1 : 0) - (playerInputState.left ? 1 : 0);
    let inputZ =
      (playerInputState.backward ? 1 : 0) - (playerInputState.forward ? 1 : 0);

    if (
      Math.abs(playerInputState.joystickX) > 0.05 ||
      Math.abs(playerInputState.joystickY) > 0.05
    ) {
      inputX = playerInputState.joystickX;
      inputZ = -playerInputState.joystickY;
    } else if (playerInputState.handActive) {
      inputX = playerInputState.handX;
      inputZ = -playerInputState.handY;
    }

    const currentVel = body.linvel();

    if (canMove && (Math.abs(inputX) > 0.01 || Math.abs(inputZ) > 0.01)) {
      _forwardVec.set(
        -Math.sin(cameraOrbitState.yaw),
        0,
        -Math.cos(cameraOrbitState.yaw),
      );
      _rightVec.set(
        Math.cos(cameraOrbitState.yaw),
        0,
        -Math.sin(cameraOrbitState.yaw),
      );

      _moveDir
        .set(0, 0, 0)
        .addScaledVector(_forwardVec, -inputZ)
        .addScaledVector(_rightVec, inputX);

      if (_moveDir.lengthSq() > 0.0001) {
        _moveDir.normalize();
      }

      const speed = playerInputState.run ? 3.2 : 1.6;
      isRunningRef.current = playerInputState.run;
      body.setLinvel(
        {
          x: _moveDir.x * speed,
          y: currentVel.y,
          z: _moveDir.z * speed,
        },
        true,
      );

      // Smoothly turn character toward movement direction
      const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
      let angleDiff = targetYaw - facingYawRef.current;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      facingYawRef.current += angleDiff * (1 - Math.exp(-12 * dt));
    } else {
      isRunningRef.current = false;
      const horizSq = currentVel.x * currentVel.x + currentVel.z * currentVel.z;
      if (horizSq > 0.0004) {
        body.setLinvel(
          {
            x: THREE.MathUtils.damp(currentVel.x, 0, 14, dt),
            y: currentVel.y,
            z: THREE.MathUtils.damp(currentVel.z, 0, 14, dt),
          },
          true,
        );
      } else if (horizSq > 0) {
        body.setLinvel({ x: 0, y: currentVel.y, z: 0 }, true);
      }
    }

    const updatedVel = body.linvel();
    speedRef.current = Math.hypot(updatedVel.x, updatedVel.z);

    if (visualGroupRef.current) {
      visualGroupRef.current.rotation.y = facingYawRef.current;
    }
  });

  const [sx, sy, sz] = HALLWAY_DIMS.spawnPosition;

  return (
    <RigidBody
      ref={bodyRef}
      colliders={false}
      mass={1}
      type="dynamic"
      position={[sx, sy + 0.9, sz]}
      enabledRotations={[false, false, false]}
      linearDamping={0.5}
      canSleep={false}
      ccd
    >
      <CapsuleCollider args={[0.52, 0.34]} friction={0} restitution={0} />

      <group ref={visualGroupRef} position={[0, -0.86, 0]}>
        <GirlfriendCharacter
          speedRef={speedRef}
          isRunningRef={isRunningRef}
          modelUrl="/models/her.glb"
        />
      </group>
    </RigidBody>
  );
}
