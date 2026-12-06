import { useEffect } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PALETTE } from '../app/GameState';

interface LightingProps {
  isSoftwareGl: boolean;
}

export function Lighting({ isSoftwareGl }: LightingProps) {
  const { scene, gl } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.6;
    roomEnv.dispose();
    pmrem.dispose();

    return () => {
      scene.environment = null;
      envTarget.dispose();
    };
  }, [scene, gl]);

  return (
    <>
      <color attach="background" args={['#121418']} />
      <fog attach="fog" args={['#121418', 20, 44]} />

      {/* Crisp architectural daylight / cool slate bounce fill */}
      <hemisphereLight args={['#F3F5F9', '#70747E', 0.82]} />

      {/* Primary neutral-warm gallery key light */}
      <directionalLight
        position={[5, 11, 4]}
        intensity={1.15}
        color={PALETTE.warmLight}
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={34}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />

      {/* Hallway architectural linear sconce glow */}
      <pointLight
        position={[0, 2.95, 5.8]}
        intensity={3.6}
        distance={9}
        decay={1.7}
        color={PALETTE.warmLight}
      />
      <pointLight
        position={[0, 2.95, 2.2]}
        intensity={3.4}
        distance={8}
        decay={1.7}
        color={PALETTE.warmLight}
      />

      {/* Main Gallery neutral-warm architectural pools */}
      <pointLight
        position={[0, 4.1, -4.5]}
        intensity={8.2}
        distance={15}
        decay={1.55}
        color={PALETTE.warmLight}
      />
      <pointLight
        position={[-4.5, 4.1, -10]}
        intensity={6.6}
        distance={13}
        decay={1.55}
        color={PALETTE.warmLight}
      />
      <pointLight
        position={[4.5, 4.1, -10]}
        intensity={6.6}
        distance={13}
        decay={1.55}
        color={PALETTE.warmLight}
      />
      <pointLight
        position={[0, 4.1, -15.5]}
        intensity={7.8}
        distance={15}
        decay={1.55}
        color={PALETTE.warmLight}
      />
    </>
  );
}
