import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { HALLWAY_DIMS, MUSEUM_DIMS } from '../app/GameState';
import {
  createBasaltSlateTextures,
  createTerrazzoFloorTextures,
  disposePBRTextureSet,
} from '../utils/proceduralTextures';

export function MuseumFloor() {
  const { gl } = useThree();
  const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 8);

  const hallwayBasalt = useMemo(
    () => createBasaltSlateTextures(2, 4.5, maxAniso),
    [maxAniso],
  );
  const museumTerrazzo = useMemo(
    () => createTerrazzoFloorTextures(7, 10, maxAniso),
    [maxAniso],
  );

  useEffect(() => {
    return () => {
      disposePBRTextureSet(hallwayBasalt);
      disposePBRTextureSet(museumTerrazzo);
    };
  }, [hallwayBasalt, museumTerrazzo]);

  return (
    <RigidBody type="fixed" colliders={false} friction={1}>
      {/* Hallway floor: honed dark architectural basalt stone (Z: 0 to 8.5) */}
      <mesh
        position={[0, -0.05, HALLWAY_DIMS.length / 2]}
        receiveShadow
      >
        <boxGeometry args={[HALLWAY_DIMS.width, 0.1, HALLWAY_DIMS.length]} />
        <meshStandardMaterial
          map={hallwayBasalt.map}
          normalMap={hallwayBasalt.normalMap}
          roughnessMap={hallwayBasalt.roughnessMap}
          roughness={0.58}
          metalness={0.08}
        />
      </mesh>
      <CuboidCollider
        args={[HALLWAY_DIMS.width / 2, 0.1, HALLWAY_DIMS.length / 2]}
        position={[0, -0.1, HALLWAY_DIMS.length / 2]}
      />

      {/* Main Gallery floor: honed light architectural terrazzo slabs (Z: 0 to -20) */}
      <mesh
        position={[0, -0.05, -MUSEUM_DIMS.length / 2]}
        receiveShadow
      >
        <boxGeometry args={[MUSEUM_DIMS.width, 0.1, MUSEUM_DIMS.length]} />
        <meshStandardMaterial
          map={museumTerrazzo.map}
          normalMap={museumTerrazzo.normalMap}
          roughnessMap={museumTerrazzo.roughnessMap}
          roughness={0.44}
          metalness={0.06}
        />
      </mesh>
      <CuboidCollider
        args={[MUSEUM_DIMS.width / 2, 0.1, MUSEUM_DIMS.length / 2]}
        position={[0, -0.1, -MUSEUM_DIMS.length / 2]}
      />
    </RigidBody>
  );
}
