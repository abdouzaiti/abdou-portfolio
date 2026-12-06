import { Suspense, useMemo } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import { CharacterController } from '../characters/CharacterController';
import { GyroscopeControls } from '../controls/GyroscopeControls';
import { KeyboardControls } from '../controls/KeyboardControls';
import { HallwayScene } from '../scenes/HallwayScene';
import { MuseumScene } from '../scenes/MuseumScene';
import { detectSoftwareWebGL } from '../utils/webglCapabilities';
import { Lighting } from '../world/Lighting';
import { MuseumRoom } from '../world/MuseumRoom';

export function SceneManager() {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  return (
    <div className="relative w-full h-full">
      <KeyboardControls />
      <GyroscopeControls />
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        camera={{ fov: 56, near: 0.1, far: 80, position: [0, 2.2, 9.2] }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
          });
        }}
      >
        <Lighting isSoftwareGl={isSoftwareGl} />
        <Suspense fallback={null}>
          <Physics gravity={[0, -9.81, 0]}>
            <MuseumRoom />
            <HallwayScene />
            <MuseumScene />
            <CharacterController />
          </Physics>
        </Suspense>
        <ThirdPersonCamera />
      </Canvas>
    </div>
  );
}
