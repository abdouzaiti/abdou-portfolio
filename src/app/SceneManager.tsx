import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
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

function ShaderWarmup() {
  const { gl, scene, camera } = useThree();
  const warmedRef = useRef(false);

  useEffect(() => {
    if (warmedRef.current) return;
    let rafId = 0;
    let timerId = 0;

    rafId = requestAnimationFrame(() => {
      timerId = window.setTimeout(() => {
        if (warmedRef.current) return;
        warmedRef.current = true;
        try {
          gl.compile(scene, camera);
        } catch {
          // Ignore non-fatal compile edge cases on fallback contexts
        }
      }, 60);
    });

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [gl, scene, camera]);

  return null;
}

export function SceneManager() {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  return (
    <div className="relative w-full h-full">
      <KeyboardControls />
      <GyroscopeControls />
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 1.5]}
        camera={{ fov: 56, near: 0.1, far: 80, position: [0, 2.2, 9.2] }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        onPointerDown={() => {
          if (
            document.activeElement instanceof HTMLElement &&
            document.activeElement !== document.body
          ) {
            document.activeElement.blur();
          }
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
            <ShaderWarmup />
          </Physics>
        </Suspense>
        <ThirdPersonCamera />
      </Canvas>
    </div>
  );
}
