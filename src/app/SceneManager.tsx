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

import { useGameStore } from '../stores/gameStore';

const REQUIRED_ASSET_KEYS = [
  'her',
  'hergarden',
  'abdou',
  'abdou-logo',
  'moto',
  'cha3bi',
];

function ShaderWarmup() {
  const { gl, scene, camera } = useThree();
  const warmedRef = useRef(false);
  const loadedAssetKeys = useGameStore((s) => s.loadedAssetKeys);

  // Reflect Three.js DefaultLoadingManager progress while GLBs & textures download
  useEffect(() => {
    const prevOnProgress = THREE.DefaultLoadingManager.onProgress;
    THREE.DefaultLoadingManager.onProgress = (url, loaded, total) => {
      prevOnProgress?.(url, loaded, total);
      if (total > 0) {
        const pct = Math.round((loaded / total) * 90);
        useGameStore.getState().setLoadingProgress(pct);
      }
    };
    return () => {
      THREE.DefaultLoadingManager.onProgress = prevOnProgress;
    };
  }, []);

  // Compile shaders & mark assetsReady once every GLB & shirt logo has actually mounted
  useEffect(() => {
    if (warmedRef.current) return;
    const allMounted = REQUIRED_ASSET_KEYS.every((k) =>
      loadedAssetKeys.includes(k),
    );
    if (!allMounted) return;

    warmedRef.current = true;
    let raf1 = 0;
    let raf2 = 0;

    raf1 = requestAnimationFrame(() => {
      try {
        gl.compile(scene, camera);
      } catch {
        // Ignore non-fatal compile edge cases on fallback contexts
      }
      raf2 = requestAnimationFrame(() => {
        useGameStore.getState().setAssetsReady(true);
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [gl, scene, camera, loadedAssetKeys]);

  // Safety fallback in case a network extension blocks an individual non-critical resource
  useEffect(() => {
    const safety = window.setTimeout(() => {
      if (!warmedRef.current) {
        warmedRef.current = true;
        try {
          gl.compile(scene, camera);
        } catch {
          // Ignore compile edge cases
        }
        useGameStore.getState().setAssetsReady(true);
      }
    }, 15000);
    return () => window.clearTimeout(safety);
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
