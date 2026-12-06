import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import gsap from 'gsap';
import { DOOR_DIMS, PALETTE } from '../app/GameState';
import { useGameStore } from '../stores/gameStore';
import {
  createDarkWalnutTextures,
  disposePBRTextureSet,
} from '../utils/proceduralTextures';
import { soundEffects } from '../utils/soundEffects';

interface DoorLeafProps {
  side: 'left' | 'right';
  smokedOakTextures: ReturnType<typeof createDarkWalnutTextures>;
  handleRef: React.RefObject<THREE.Group | null>;
  onInteract: () => void;
}

function DoorLeaf({
  side,
  smokedOakTextures,
  handleRef,
  onInteract,
}: DoorLeafProps) {
  const isLeft = side === 'left';
  const dir = isLeft ? 1 : -1;
  const w = DOOR_DIMS.leafWidth;
  const h = DOOR_DIMS.leafHeight;
  const t = DOOR_DIMS.leafThickness;

  const centerX = dir * (w / 2);
  const handleX = dir * (w - 0.14);

  return (
    <group position={[centerX, h / 2, 0]}>
      {/* Main flush architectural smoked-oak leaf body */}
      <mesh
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onInteract();
        }}
      >
        <boxGeometry args={[w, h, t]} />
        <meshStandardMaterial
          map={smokedOakTextures.map}
          normalMap={smokedOakTextures.normalMap}
          roughnessMap={smokedOakTextures.roughnessMap}
          roughness={0.52}
          metalness={0.08}
        />
      </mesh>

      {/* Modern vertical brushed-titanium architectural inlay strips (both faces) */}
      {[-0.22, 0.22].map((inlayOffset) => (
        <group key={inlayOffset} position={[inlayOffset, 0, 0]}>
          <mesh position={[0, 0, t / 2 + 0.003]}>
            <boxGeometry args={[0.012, h - 0.18, 0.006]} />
            <meshStandardMaterial
              color={PALETTE.brassDark}
              metalness={0.86}
              roughness={0.28}
            />
          </mesh>
          <mesh position={[0, 0, -t / 2 - 0.003]}>
            <boxGeometry args={[0.012, h - 0.18, 0.006]} />
            <meshStandardMaterial
              color={PALETTE.brassDark}
              metalness={0.86}
              roughness={0.28}
            />
          </mesh>
        </group>
      ))}

      {/* Minimalist concealed-style gunmetal pivot hinges */}
      {[-0.98, 0, 0.98].map((hy) => (
        <mesh
          key={hy}
          position={[-dir * (w / 2 - 0.008), hy, -t / 2 - 0.006]}
        >
          <cylinderGeometry args={[0.014, 0.014, 0.11, 12]} />
          <meshStandardMaterial
            color={PALETTE.brass}
            metalness={0.9}
            roughness={0.24}
          />
        </mesh>
      ))}

      {/* Architectural Brushed-Titanium Pull Bar & Lever Handle (both sides) */}
      <group
        position={[handleX - centerX, 1.04 - h / 2, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onInteract();
        }}
      >
        {/* Minimalist rectangular escutcheon plates */}
        <mesh position={[0, 0, t / 2 + 0.004]}>
          <boxGeometry args={[0.036, 0.56, 0.008]} />
          <meshStandardMaterial
            color="#262930"
            metalness={0.85}
            roughness={0.28}
          />
        </mesh>
        <mesh position={[0, 0, -t / 2 - 0.004]}>
          <boxGeometry args={[0.036, 0.56, 0.008]} />
          <meshStandardMaterial
            color="#262930"
            metalness={0.85}
            roughness={0.28}
          />
        </mesh>

        {/* Rotating Handle Assembly */}
        <group ref={handleRef}>
          {/* Through-spindle */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.011, 0.011, t + 0.12, 12]} />
            <meshStandardMaterial
              color={PALETTE.brass}
              metalness={0.92}
              roughness={0.2}
            />
          </mesh>
          {/* Hallway vertical architectural bar + lever */}
          <mesh position={[-dir * 0.04, 0, t / 2 + 0.055]}>
            <boxGeometry args={[0.09, 0.018, 0.018]} />
            <meshStandardMaterial
              color={PALETTE.brass}
              metalness={0.92}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0, t / 2 + 0.055]}>
            <cylinderGeometry args={[0.011, 0.011, 0.48, 12]} />
            <meshStandardMaterial
              color={PALETTE.brass}
              metalness={0.92}
              roughness={0.2}
            />
          </mesh>

          {/* Gallery side architectural bar + lever */}
          <mesh position={[-dir * 0.04, 0, -t / 2 - 0.055]}>
            <boxGeometry args={[0.09, 0.018, 0.018]} />
            <meshStandardMaterial
              color={PALETTE.brass}
              metalness={0.92}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0, -t / 2 - 0.055]}>
            <cylinderGeometry args={[0.011, 0.011, 0.48, 12]} />
            <meshStandardMaterial
              color={PALETTE.brass}
              metalness={0.92}
              roughness={0.2}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export function VintageDoubleDoor() {
  const { gl } = useThree();
  const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 8);

  const smokedOak = useMemo(
    () => createDarkWalnutTextures(1, 2, maxAniso),
    [maxAniso],
  );

  useEffect(() => {
    return () => {
      disposePBRTextureSet(smokedOak);
    };
  }, [smokedOak]);

  const doorState = useGameStore((s) => s.doorState);
  const triggerDoorOpen = useGameStore((s) => s.triggerDoorOpen);
  const completeDoorOpen = useGameStore((s) => s.completeDoorOpen);
  const activeTarget = useGameStore((s) => s.activeTarget);

  const leftPivotRef = useRef<THREE.Group>(null);
  const rightPivotRef = useRef<THREE.Group>(null);
  const leftHandleRef = useRef<THREE.Group>(null);
  const rightHandleRef = useRef<THREE.Group>(null);

  const isHighlighted = activeTarget?.id === 'entrance-double-door';

  const handleActivate = () => {
    if (doorState === 'closed') {
      triggerDoorOpen();
    }
  };

  useEffect(() => {
    if (doorState !== 'opening') return;
    if (!leftPivotRef.current || !rightPivotRef.current) return;

    soundEffects.playDoorOpen();

    const tl = gsap.timeline({
      onComplete: () => {
        completeDoorOpen();
      },
    });

    if (leftHandleRef.current && rightHandleRef.current) {
      tl.to(
        leftHandleRef.current.rotation,
        { z: 0.36, duration: 0.22, ease: 'power2.out' },
        0,
      );
      tl.to(
        rightHandleRef.current.rotation,
        { z: -0.36, duration: 0.22, ease: 'power2.out' },
        0,
      );
      tl.to(
        [leftHandleRef.current.rotation, rightHandleRef.current.rotation],
        { z: 0, duration: 0.35, ease: 'power2.inOut' },
        0.55,
      );
    }

    tl.to(
      leftPivotRef.current.rotation,
      {
        y: -Math.PI * 0.52,
        duration: 1.45,
        ease: 'power2.inOut',
      },
      0.16,
    );
    tl.to(
      rightPivotRef.current.rotation,
      {
        y: Math.PI * 0.52,
        duration: 1.45,
        ease: 'power2.inOut',
      },
      0.16,
    );

    return () => {
      tl.kill();
    };
  }, [doorState, completeDoorOpen]);

  useEffect(() => {
    if (doorState === 'closed') {
      if (leftPivotRef.current) leftPivotRef.current.rotation.y = 0;
      if (rightPivotRef.current) rightPivotRef.current.rotation.y = 0;
      if (leftHandleRef.current) leftHandleRef.current.rotation.z = 0;
      if (rightHandleRef.current) rightHandleRef.current.rotation.z = 0;
    }
  }, [doorState]);

  const halfOpen = DOOR_DIMS.openingWidth / 2;
  const fw = DOOR_DIMS.frameWidth;
  const fd = DOOR_DIMS.frameDepth;
  const oh = DOOR_DIMS.openingHeight;

  return (
    <group position={[0, 0, 0]}>
      {/* Matte anodized dark steel architectural portal frame */}
      <mesh position={[-halfOpen - fw / 2, oh / 2, 0]} receiveShadow>
        <boxGeometry args={[fw, oh, fd + 0.08]} />
        <meshStandardMaterial
          color="#1A1C21"
          metalness={0.78}
          roughness={0.32}
        />
      </mesh>
      <mesh position={[halfOpen + fw / 2, oh / 2, 0]} receiveShadow>
        <boxGeometry args={[fw, oh, fd + 0.08]} />
        <meshStandardMaterial
          color="#1A1C21"
          metalness={0.78}
          roughness={0.32}
        />
      </mesh>
      <mesh position={[0, oh + fw / 2, 0]} receiveShadow>
        <boxGeometry args={[DOOR_DIMS.openingWidth + fw * 2, fw, fd + 0.1]} />
        <meshStandardMaterial
          color="#1A1C21"
          metalness={0.78}
          roughness={0.32}
        />
      </mesh>

      {/* Brushed stainless-steel flush threshold plate */}
      <mesh position={[0, 0.006, 0]}>
        <boxGeometry args={[DOOR_DIMS.openingWidth, 0.012, 0.22]} />
        <meshStandardMaterial
          color={PALETTE.brass}
          metalness={0.9}
          roughness={0.26}
        />
      </mesh>

      {isHighlighted && doorState === 'closed' && (
        <pointLight
          position={[0, 1.4, 0.6]}
          intensity={1.5}
          distance={2.6}
          color={PALETTE.warmLight}
        />
      )}

      <group ref={leftPivotRef} position={[-halfOpen, 0, -0.02]}>
        <DoorLeaf
          side="left"
          smokedOakTextures={smokedOak}
          handleRef={leftHandleRef}
          onInteract={handleActivate}
        />
      </group>

      <group ref={rightPivotRef} position={[halfOpen, 0, -0.02]}>
        <DoorLeaf
          side="right"
          smokedOakTextures={smokedOak}
          handleRef={rightHandleRef}
          onInteract={handleActivate}
        />
      </group>

      {doorState !== 'open' && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider
            args={[halfOpen, oh / 2, 0.12]}
            position={[0, oh / 2, 0]}
          />
        </RigidBody>
      )}
    </group>
  );
}
