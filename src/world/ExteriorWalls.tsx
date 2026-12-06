import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import {
  DOOR_DIMS,
  HALLWAY_DIMS,
  MUSEUM_DIMS,
  PALETTE,
} from '../app/GameState';
import {
  createDarkWalnutTextures,
  createPlasterWallTextures,
  disposePBRTextureSet,
} from '../utils/proceduralTextures';

export function ExteriorWalls() {
  const { gl } = useThree();
  const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 8);

  const plaster = useMemo(
    () => createPlasterWallTextures(5, 2, maxAniso),
    [maxAniso],
  );
  const smokedOak = useMemo(
    () => createDarkWalnutTextures(2, 1, maxAniso),
    [maxAniso],
  );

  useEffect(() => {
    return () => {
      disposePBRTextureSet(plaster);
      disposePBRTextureSet(smokedOak);
    };
  }, [plaster, smokedOak]);

  const wt = MUSEUM_DIMS.wallThickness;
  const mh = MUSEUM_DIMS.height;
  const ml = MUSEUM_DIMS.length;
  const mw = MUSEUM_DIMS.width;

  const hh = HALLWAY_DIMS.height;
  const hl = HALLWAY_DIMS.length;
  const hw = HALLWAY_DIMS.width;

  const sideWallWidth = (mw - DOOR_DIMS.openingWidth) / 2; // 5.8
  const sideWallCenterX = DOOR_DIMS.openingWidth / 2 + sideWallWidth / 2; // 4.1
  const lintelHeight = mh - DOOR_DIMS.openingHeight; // 1.7
  const lintelCenterY = DOOR_DIMS.openingHeight + lintelHeight / 2;

  return (
    <RigidBody type="fixed" colliders={false}>
      {/* ==================== HALLWAY WALLS ==================== */}
      {/* Hallway West Wall (X = -1.8) */}
      <mesh position={[-hw / 2 - wt / 2, hh / 2, hl / 2]} receiveShadow>
        <boxGeometry args={[wt, hh, hl]} />
        <meshStandardMaterial
          map={plaster.map}
          normalMap={plaster.normalMap}
          roughnessMap={plaster.roughnessMap}
          roughness={0.88}
        />
      </mesh>
      <CuboidCollider
        args={[wt / 2, hh / 2, hl / 2]}
        position={[-hw / 2 - wt / 2, hh / 2, hl / 2]}
      />
      {/* Hallway West Matte-Black Shadow-Gap Base Reveal */}
      <mesh position={[-hw / 2 + 0.008, 0.035, hl / 2]}>
        <boxGeometry args={[0.016, 0.07, hl]} />
        <meshStandardMaterial
          color={PALETTE.darkWood}
          metalness={0.7}
          roughness={0.38}
        />
      </mesh>
      {/* Hallway West Architectural Vertical Fluted Smoked-Oak Accent Panel */}
      {[-0.25, 0, 0.25].map((dz) => (
        <mesh
          key={`w-slat-${dz}`}
          position={[-hw / 2 + 0.012, hh / 2, 4.0 + dz * 1.1]}
        >
          <boxGeometry args={[0.024, hh - 0.14, 0.06]} />
          <meshStandardMaterial
            map={smokedOak.map}
            normalMap={smokedOak.normalMap}
            roughness={0.48}
          />
        </mesh>
      ))}

      {/* Hallway East Wall (X = +1.8) */}
      <mesh position={[hw / 2 + wt / 2, hh / 2, hl / 2]} receiveShadow>
        <boxGeometry args={[wt, hh, hl]} />
        <meshStandardMaterial
          map={plaster.map}
          normalMap={plaster.normalMap}
          roughnessMap={plaster.roughnessMap}
          roughness={0.88}
        />
      </mesh>
      <CuboidCollider
        args={[wt / 2, hh / 2, hl / 2]}
        position={[hw / 2 + wt / 2, hh / 2, hl / 2]}
      />
      {/* Hallway East Matte-Black Shadow-Gap Base Reveal */}
      <mesh position={[hw / 2 - 0.008, 0.035, hl / 2]}>
        <boxGeometry args={[0.016, 0.07, hl]} />
        <meshStandardMaterial
          color={PALETTE.darkWood}
          metalness={0.7}
          roughness={0.38}
        />
      </mesh>
      {/* Hallway East Architectural Vertical Fluted Smoked-Oak Accent Panel */}
      {[-0.25, 0, 0.25].map((dz) => (
        <mesh
          key={`e-slat-${dz}`}
          position={[hw / 2 - 0.012, hh / 2, 4.0 + dz * 1.1]}
        >
          <boxGeometry args={[0.024, hh - 0.14, 0.06]} />
          <meshStandardMaterial
            map={smokedOak.map}
            normalMap={smokedOak.normalMap}
            roughness={0.48}
          />
        </mesh>
      ))}

      {/* Hallway South Back Wall (Z = 8.5) */}
      <mesh position={[0, hh / 2, hl + wt / 2]} receiveShadow>
        <boxGeometry args={[hw + wt * 2, hh, wt]} />
        <meshStandardMaterial
          map={plaster.map}
          normalMap={plaster.normalMap}
          roughnessMap={plaster.roughnessMap}
          roughness={0.88}
        />
      </mesh>
      <CuboidCollider
        args={[(hw + wt * 2) / 2, hh / 2, wt / 2]}
        position={[0, hh / 2, hl + wt / 2]}
      />
      <mesh position={[0, 0.035, hl - 0.008]}>
        <boxGeometry args={[hw, 0.07, 0.016]} />
        <meshStandardMaterial
          color={PALETTE.darkWood}
          metalness={0.7}
          roughness={0.38}
        />
      </mesh>

      {/* ==================== MUSEUM PERIMETER WALLS ==================== */}
      {/* North Wall (Z = -20) */}
      <mesh position={[0, mh / 2, -ml - wt / 2]} receiveShadow>
        <boxGeometry args={[mw + wt * 2, mh, wt]} />
        <meshStandardMaterial
          map={plaster.map}
          normalMap={plaster.normalMap}
          roughnessMap={plaster.roughnessMap}
          roughness={0.88}
        />
      </mesh>
      <CuboidCollider
        args={[(mw + wt * 2) / 2, mh / 2, wt / 2]}
        position={[0, mh / 2, -ml - wt / 2]}
      />
      {/* Flush anodized shadow-gap floor & ceiling reveals */}
      <mesh position={[0, 0.03, -ml + 0.008]}>
        <boxGeometry args={[mw, 0.06, 0.016]} />
        <meshStandardMaterial
          color={PALETTE.darkWood}
          metalness={0.7}
          roughness={0.38}
        />
      </mesh>
      <mesh position={[0, mh - 0.02, -ml + 0.008]}>
        <boxGeometry args={[mw, 0.04, 0.016]} />
        <meshStandardMaterial
          color={PALETTE.darkWood}
          metalness={0.7}
          roughness={0.38}
        />
      </mesh>

      {/* West Wall (X = -7) */}
      <mesh position={[-mw / 2 - wt / 2, mh / 2, -ml / 2]} receiveShadow>
        <boxGeometry args={[wt, mh, ml]} />
        <meshStandardMaterial
          map={plaster.map}
          normalMap={plaster.normalMap}
          roughnessMap={plaster.roughnessMap}
          roughness={0.88}
        />
      </mesh>
      <CuboidCollider
        args={[wt / 2, mh / 2, ml / 2]}
        position={[-mw / 2 - wt / 2, mh / 2, -ml / 2]}
      />
      <mesh position={[-mw / 2 + 0.008, 0.03, -ml / 2]}>
        <boxGeometry args={[0.016, 0.06, ml]} />
        <meshStandardMaterial
          color={PALETTE.darkWood}
          metalness={0.7}
          roughness={0.38}
        />
      </mesh>
      <mesh position={[-mw / 2 + 0.008, mh - 0.02, -ml / 2]}>
        <boxGeometry args={[0.016, 0.04, ml]} />
        <meshStandardMaterial
          color={PALETTE.darkWood}
          metalness={0.7}
          roughness={0.38}
        />
      </mesh>

      {/* East Wall (X = +7) */}
      <mesh position={[mw / 2 + wt / 2, mh / 2, -ml / 2]} receiveShadow>
        <boxGeometry args={[wt, mh, ml]} />
        <meshStandardMaterial
          map={plaster.map}
          normalMap={plaster.normalMap}
          roughnessMap={plaster.roughnessMap}
          roughness={0.88}
        />
      </mesh>
      <CuboidCollider
        args={[wt / 2, mh / 2, ml / 2]}
        position={[mw / 2 + wt / 2, mh / 2, -ml / 2]}
      />
      <mesh position={[mw / 2 - 0.008, 0.03, -ml / 2]}>
        <boxGeometry args={[0.016, 0.06, ml]} />
        <meshStandardMaterial
          color={PALETTE.darkWood}
          metalness={0.7}
          roughness={0.38}
        />
      </mesh>
      <mesh position={[mw / 2 - 0.008, mh - 0.02, -ml / 2]}>
        <boxGeometry args={[0.016, 0.04, ml]} />
        <meshStandardMaterial
          color={PALETTE.darkWood}
          metalness={0.7}
          roughness={0.38}
        />
      </mesh>

      {/* South Wall Left Segment (Z = 0, X: -7 to -1.2) */}
      <mesh position={[-sideWallCenterX, mh / 2, 0]} receiveShadow>
        <boxGeometry args={[sideWallWidth, mh, wt]} />
        <meshStandardMaterial
          map={plaster.map}
          normalMap={plaster.normalMap}
          roughnessMap={plaster.roughnessMap}
          roughness={0.88}
        />
      </mesh>
      <CuboidCollider
        args={[sideWallWidth / 2, mh / 2, wt / 2]}
        position={[-sideWallCenterX, mh / 2, 0]}
      />
      <mesh position={[-sideWallCenterX, 0.03, -wt / 2 - 0.008]}>
        <boxGeometry args={[sideWallWidth, 0.06, 0.016]} />
        <meshStandardMaterial
          color={PALETTE.darkWood}
          metalness={0.7}
          roughness={0.38}
        />
      </mesh>

      {/* South Wall Right Segment (Z = 0, X: +1.2 to +7) */}
      <mesh position={[sideWallCenterX, mh / 2, 0]} receiveShadow>
        <boxGeometry args={[sideWallWidth, mh, wt]} />
        <meshStandardMaterial
          map={plaster.map}
          normalMap={plaster.normalMap}
          roughnessMap={plaster.roughnessMap}
          roughness={0.88}
        />
      </mesh>
      <CuboidCollider
        args={[sideWallWidth / 2, mh / 2, wt / 2]}
        position={[sideWallCenterX, mh / 2, 0]}
      />
      <mesh position={[sideWallCenterX, 0.03, -wt / 2 - 0.008]}>
        <boxGeometry args={[sideWallWidth, 0.06, 0.016]} />
        <meshStandardMaterial
          color={PALETTE.darkWood}
          metalness={0.7}
          roughness={0.38}
        />
      </mesh>

      {/* South Wall Upper Lintel above Double Door (X: -1.2 to +1.2, Y: 2.8 to 4.5) */}
      <mesh position={[0, lintelCenterY, 0]} receiveShadow>
        <boxGeometry args={[DOOR_DIMS.openingWidth, lintelHeight, wt]} />
        <meshStandardMaterial
          map={plaster.map}
          normalMap={plaster.normalMap}
          roughnessMap={plaster.roughnessMap}
          roughness={0.88}
        />
      </mesh>
      <CuboidCollider
        args={[DOOR_DIMS.openingWidth / 2, lintelHeight / 2, wt / 2]}
        position={[0, lintelCenterY, 0]}
      />
    </RigidBody>
  );
}
