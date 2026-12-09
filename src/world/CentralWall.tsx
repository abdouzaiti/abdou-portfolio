import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { CENTRAL_WALL_DIMS, PALETTE } from '../app/GameState';
import {
  createDarkMarbleMonolithTextures,
  disposePBRTextureSet,
} from '../utils/proceduralTextures';

export function CentralWall() {
  const { gl } = useThree();
  const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 8);

  const marble = useMemo(
    () => createDarkMarbleMonolithTextures(2.5, 1, maxAniso),
    [maxAniso],
  );

  useEffect(() => {
    return () => {
      disposePBRTextureSet(marble);
    };
  }, [marble]);

  const { length, width, height, center } = CENTRAL_WALL_DIMS;

  return (
    <RigidBody type="fixed" colliders={false} position={center}>
      {/* Honed Belgian obsidian marble exhibition monolith body */}
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <boxGeometry args={[length, height - 0.06, width]} />
        <meshStandardMaterial
          map={marble.map}
          normalMap={marble.normalMap}
          roughnessMap={marble.roughnessMap}
          roughness={0.52}
          metalness={0.08}
        />
      </mesh>

      {/* Recessed matte-black anodized aluminum shadow-gap base plinth */}
      <mesh position={[0, -height / 2 + 0.035, 0]}>
        <boxGeometry args={[length - 0.08, 0.07, width - 0.08]} />
        <meshStandardMaterial
          color={PALETTE.darkWood}
          metalness={0.78}
          roughness={0.34}
        />
      </mesh>

      {/* Slim brushed champagne-gold lower reveal inlay */}
      <mesh position={[0, -height / 2 + 0.068, 0]}>
        <boxGeometry args={[length + 0.01, 0.014, width + 0.01]} />
        <meshStandardMaterial
          color={PALETTE.champagne}
          metalness={0.86}
          roughness={0.26}
        />
      </mesh>

      {/* Slim brushed champagne-gold upper reveal inlay */}
      <mesh position={[0, height / 2 - 0.005, 0]}>
        <boxGeometry args={[length + 0.012, 0.014, width + 0.012]} />
        <meshStandardMaterial
          color={PALETTE.champagne}
          metalness={0.86}
          roughness={0.26}
        />
      </mesh>

      {/* Slim architectural brushed-dark metal top reveal cap */}
      <mesh position={[0, height / 2 + 0.01, 0]}>
        <boxGeometry args={[length + 0.02, 0.02, width + 0.02]} />
        <meshStandardMaterial
          color="#23262C"
          roughness={0.3}
          metalness={0.8}
        />
      </mesh>

      {/* Exact physics collider */}
      <CuboidCollider args={[length / 2 + 0.04, height / 2, width / 2 + 0.04]} />
    </RigidBody>
  );
}
