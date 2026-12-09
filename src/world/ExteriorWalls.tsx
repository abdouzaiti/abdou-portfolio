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
  createPlasterWallTextures,
  disposePBRTextureSet,
} from '../utils/proceduralTextures';

export function ExteriorWalls() {
  const { gl } = useThree();
  const maxAniso = Math.min(gl.capabilities.getMaxAnisotropy(), 8);

  const calacattaMarble = useMemo(
    () => createPlasterWallTextures(4, 1.5, maxAniso),
    [maxAniso],
  );

  useEffect(() => {
    return () => {
      disposePBRTextureSet(calacattaMarble);
    };
  }, [calacattaMarble]);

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

  const gardenOpeningWidth = 2.6;
  const gardenOpeningHeight = 2.92;
  const gardenSideWallWidth = (mw - gardenOpeningWidth) / 2; // 5.7
  const gardenSideWallCenterX = gardenOpeningWidth / 2 + gardenSideWallWidth / 2; // 4.15
  const gardenLintelHeight = mh - gardenOpeningHeight; // 1.58
  const gardenLintelCenterY = gardenOpeningHeight + gardenLintelHeight / 2;

  return (
    <RigidBody type="fixed" colliders={false}>
      {/* ==================== HALLWAY WALLS ==================== */}
      {/* Hallway West Wall (X = -1.8) */}
      <mesh position={[-hw / 2 - wt / 2, hh / 2, hl / 2]} receiveShadow>
        <boxGeometry args={[wt, hh, hl]} />
        <meshStandardMaterial
          map={calacattaMarble.map}
          normalMap={calacattaMarble.normalMap}
          roughnessMap={calacattaMarble.roughnessMap}
          roughness={0.54}
          metalness={0.05}
        />
      </mesh>
      <CuboidCollider
        args={[wt / 2, hh / 2, hl / 2]}
        position={[-hw / 2 - wt / 2, hh / 2, hl / 2]}
      />
      {/* Matte-black shadow-gap base reveal & champagne hairline */}
      <mesh position={[-hw / 2 + 0.01, 0.03, hl / 2]}>
        <boxGeometry args={[0.02, 0.06, hl]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>
      <mesh position={[-hw / 2 + 0.012, 0.066, hl / 2]}>
        <boxGeometry args={[0.024, 0.012, hl]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[-hw / 2 + 0.01, hh - 0.02, hl / 2]}>
        <boxGeometry args={[0.02, 0.04, hl]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>
      <mesh position={[-hw / 2 + 0.012, hh - 0.046, hl / 2]}>
        <boxGeometry args={[0.024, 0.012, hl]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>

      {/* Hallway East Wall (X = +1.8) */}
      <mesh position={[hw / 2 + wt / 2, hh / 2, hl / 2]} receiveShadow>
        <boxGeometry args={[wt, hh, hl]} />
        <meshStandardMaterial
          map={calacattaMarble.map}
          normalMap={calacattaMarble.normalMap}
          roughnessMap={calacattaMarble.roughnessMap}
          roughness={0.54}
          metalness={0.05}
        />
      </mesh>
      <CuboidCollider
        args={[wt / 2, hh / 2, hl / 2]}
        position={[hw / 2 + wt / 2, hh / 2, hl / 2]}
      />
      <mesh position={[hw / 2 - 0.01, 0.03, hl / 2]}>
        <boxGeometry args={[0.02, 0.06, hl]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>
      <mesh position={[hw / 2 - 0.012, 0.066, hl / 2]}>
        <boxGeometry args={[0.024, 0.012, hl]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[hw / 2 - 0.01, hh - 0.02, hl / 2]}>
        <boxGeometry args={[0.02, 0.04, hl]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>
      <mesh position={[hw / 2 - 0.012, hh - 0.046, hl / 2]}>
        <boxGeometry args={[0.024, 0.012, hl]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>

      {/* Hallway South Back Wall (Z = 8.5) */}
      <mesh position={[0, hh / 2, hl + wt / 2]} receiveShadow>
        <boxGeometry args={[hw + wt * 2, hh, wt]} />
        <meshStandardMaterial
          map={calacattaMarble.map}
          normalMap={calacattaMarble.normalMap}
          roughnessMap={calacattaMarble.roughnessMap}
          roughness={0.54}
          metalness={0.05}
        />
      </mesh>
      <CuboidCollider
        args={[(hw + wt * 2) / 2, hh / 2, wt / 2]}
        position={[0, hh / 2, hl + wt / 2]}
      />
      <mesh position={[0, 0.03, hl - 0.01]}>
        <boxGeometry args={[hw, 0.06, 0.02]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0.066, hl - 0.012]}>
        <boxGeometry args={[hw, 0.012, 0.024]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[0, hh - 0.02, hl - 0.01]}>
        <boxGeometry args={[hw, 0.04, 0.02]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>
      <mesh position={[0, hh - 0.046, hl - 0.012]}>
        <boxGeometry args={[hw, 0.012, 0.024]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>

      {/* ==================== MUSEUM PERIMETER WALLS ==================== */}
      {/* North Wall Left Segment (Z = -20, X: -7-wt to -1.3) */}
      <mesh
        position={[-gardenSideWallCenterX - wt / 2, mh / 2, -ml - wt / 2]}
        receiveShadow
      >
        <boxGeometry args={[gardenSideWallWidth + wt, mh, wt]} />
        <meshStandardMaterial
          map={calacattaMarble.map}
          normalMap={calacattaMarble.normalMap}
          roughnessMap={calacattaMarble.roughnessMap}
          roughness={0.54}
          metalness={0.05}
        />
      </mesh>
      <CuboidCollider
        args={[(gardenSideWallWidth + wt) / 2, mh / 2, wt / 2]}
        position={[-gardenSideWallCenterX - wt / 2, mh / 2, -ml - wt / 2]}
      />
      <mesh position={[-gardenSideWallCenterX, 0.03, -ml + 0.01]}>
        <boxGeometry args={[gardenSideWallWidth, 0.06, 0.02]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>
      <mesh position={[-gardenSideWallCenterX, 0.066, -ml + 0.012]}>
        <boxGeometry args={[gardenSideWallWidth, 0.012, 0.024]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[-gardenSideWallCenterX, mh - 0.046, -ml + 0.012]}>
        <boxGeometry args={[gardenSideWallWidth, 0.012, 0.024]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[-gardenSideWallCenterX, mh - 0.02, -ml + 0.01]}>
        <boxGeometry args={[gardenSideWallWidth, 0.04, 0.02]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>

      {/* North Wall Right Segment (Z = -20, X: +1.3 to +7+wt) */}
      <mesh
        position={[gardenSideWallCenterX + wt / 2, mh / 2, -ml - wt / 2]}
        receiveShadow
      >
        <boxGeometry args={[gardenSideWallWidth + wt, mh, wt]} />
        <meshStandardMaterial
          map={calacattaMarble.map}
          normalMap={calacattaMarble.normalMap}
          roughnessMap={calacattaMarble.roughnessMap}
          roughness={0.54}
          metalness={0.05}
        />
      </mesh>
      <CuboidCollider
        args={[(gardenSideWallWidth + wt) / 2, mh / 2, wt / 2]}
        position={[gardenSideWallCenterX + wt / 2, mh / 2, -ml - wt / 2]}
      />
      <mesh position={[gardenSideWallCenterX, 0.03, -ml + 0.01]}>
        <boxGeometry args={[gardenSideWallWidth, 0.06, 0.02]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>
      <mesh position={[gardenSideWallCenterX, 0.066, -ml + 0.012]}>
        <boxGeometry args={[gardenSideWallWidth, 0.012, 0.024]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[gardenSideWallCenterX, mh - 0.046, -ml + 0.012]}>
        <boxGeometry args={[gardenSideWallWidth, 0.012, 0.024]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[gardenSideWallCenterX, mh - 0.02, -ml + 0.01]}>
        <boxGeometry args={[gardenSideWallWidth, 0.04, 0.02]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>

      {/* North Wall Upper Lintel above Garden Door (X: -1.3 to +1.3, Y: 2.92 to 4.5) */}
      <mesh position={[0, gardenLintelCenterY, -ml - wt / 2]} receiveShadow>
        <boxGeometry args={[gardenOpeningWidth, gardenLintelHeight, wt]} />
        <meshStandardMaterial
          map={calacattaMarble.map}
          normalMap={calacattaMarble.normalMap}
          roughnessMap={calacattaMarble.roughnessMap}
          roughness={0.54}
          metalness={0.05}
        />
      </mesh>
      <CuboidCollider
        args={[gardenOpeningWidth / 2, gardenLintelHeight / 2, wt / 2]}
        position={[0, gardenLintelCenterY, -ml - wt / 2]}
      />
      <mesh position={[0, mh - 0.046, -ml + 0.012]}>
        <boxGeometry args={[gardenOpeningWidth, 0.012, 0.024]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[0, mh - 0.02, -ml + 0.01]}>
        <boxGeometry args={[gardenOpeningWidth, 0.04, 0.02]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>

      {/* West Wall (X = -7) */}
      <mesh position={[-mw / 2 - wt / 2, mh / 2, -ml / 2]} receiveShadow>
        <boxGeometry args={[wt, mh, ml]} />
        <meshStandardMaterial
          map={calacattaMarble.map}
          normalMap={calacattaMarble.normalMap}
          roughnessMap={calacattaMarble.roughnessMap}
          roughness={0.54}
          metalness={0.05}
        />
      </mesh>
      <CuboidCollider
        args={[wt / 2, mh / 2, ml / 2]}
        position={[-mw / 2 - wt / 2, mh / 2, -ml / 2]}
      />
      <mesh position={[-mw / 2 + 0.01, 0.03, -ml / 2]}>
        <boxGeometry args={[0.02, 0.06, ml]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>
      <mesh position={[-mw / 2 + 0.012, 0.066, -ml / 2]}>
        <boxGeometry args={[0.024, 0.012, ml]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[-mw / 2 + 0.012, mh - 0.046, -ml / 2]}>
        <boxGeometry args={[0.024, 0.012, ml]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[-mw / 2 + 0.01, mh - 0.02, -ml / 2]}>
        <boxGeometry args={[0.02, 0.04, ml]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>

      {/* East Wall (X = +7) */}
      <mesh position={[mw / 2 + wt / 2, mh / 2, -ml / 2]} receiveShadow>
        <boxGeometry args={[wt, mh, ml]} />
        <meshStandardMaterial
          map={calacattaMarble.map}
          normalMap={calacattaMarble.normalMap}
          roughnessMap={calacattaMarble.roughnessMap}
          roughness={0.54}
          metalness={0.05}
        />
      </mesh>
      <CuboidCollider
        args={[wt / 2, mh / 2, ml / 2]}
        position={[mw / 2 + wt / 2, mh / 2, -ml / 2]}
      />
      <mesh position={[mw / 2 - 0.01, 0.03, -ml / 2]}>
        <boxGeometry args={[0.02, 0.06, ml]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>
      <mesh position={[mw / 2 - 0.012, 0.066, -ml / 2]}>
        <boxGeometry args={[0.024, 0.012, ml]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[mw / 2 - 0.012, mh - 0.046, -ml / 2]}>
        <boxGeometry args={[0.024, 0.012, ml]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[mw / 2 - 0.01, mh - 0.02, -ml / 2]}>
        <boxGeometry args={[0.02, 0.04, ml]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>

      {/* South Wall Left Segment (Z = 0, X: -7 to -1.2) */}
      <mesh position={[-sideWallCenterX, mh / 2, 0]} receiveShadow>
        <boxGeometry args={[sideWallWidth, mh, wt]} />
        <meshStandardMaterial
          map={calacattaMarble.map}
          normalMap={calacattaMarble.normalMap}
          roughnessMap={calacattaMarble.roughnessMap}
          roughness={0.54}
          metalness={0.05}
        />
      </mesh>
      <CuboidCollider
        args={[sideWallWidth / 2, mh / 2, wt / 2]}
        position={[-sideWallCenterX, mh / 2, 0]}
      />
      <mesh position={[-sideWallCenterX, 0.03, -wt / 2 - 0.01]}>
        <boxGeometry args={[sideWallWidth, 0.06, 0.02]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>
      <mesh position={[-sideWallCenterX, 0.066, -wt / 2 - 0.012]}>
        <boxGeometry args={[sideWallWidth, 0.012, 0.024]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[-sideWallCenterX, mh - 0.046, -wt / 2 - 0.012]}>
        <boxGeometry args={[sideWallWidth, 0.012, 0.024]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[-sideWallCenterX, mh - 0.02, -wt / 2 - 0.01]}>
        <boxGeometry args={[sideWallWidth, 0.04, 0.02]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>

      {/* South Wall Right Segment (Z = 0, X: +1.2 to +7) */}
      <mesh position={[sideWallCenterX, mh / 2, 0]} receiveShadow>
        <boxGeometry args={[sideWallWidth, mh, wt]} />
        <meshStandardMaterial
          map={calacattaMarble.map}
          normalMap={calacattaMarble.normalMap}
          roughnessMap={calacattaMarble.roughnessMap}
          roughness={0.54}
          metalness={0.05}
        />
      </mesh>
      <CuboidCollider
        args={[sideWallWidth / 2, mh / 2, wt / 2]}
        position={[sideWallCenterX, mh / 2, 0]}
      />
      <mesh position={[sideWallCenterX, 0.03, -wt / 2 - 0.01]}>
        <boxGeometry args={[sideWallWidth, 0.06, 0.02]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>
      <mesh position={[sideWallCenterX, 0.066, -wt / 2 - 0.012]}>
        <boxGeometry args={[sideWallWidth, 0.012, 0.024]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[sideWallCenterX, mh - 0.046, -wt / 2 - 0.012]}>
        <boxGeometry args={[sideWallWidth, 0.012, 0.024]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[sideWallCenterX, mh - 0.02, -wt / 2 - 0.01]}>
        <boxGeometry args={[sideWallWidth, 0.04, 0.02]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>

      {/* South Wall Upper Lintel above Double Door (X: -1.2 to +1.2, Y: 2.8 to 4.5) */}
      <mesh position={[0, lintelCenterY, 0]} receiveShadow>
        <boxGeometry args={[DOOR_DIMS.openingWidth, lintelHeight, wt]} />
        <meshStandardMaterial
          map={calacattaMarble.map}
          normalMap={calacattaMarble.normalMap}
          roughnessMap={calacattaMarble.roughnessMap}
          roughness={0.54}
          metalness={0.05}
        />
      </mesh>
      <CuboidCollider
        args={[DOOR_DIMS.openingWidth / 2, lintelHeight / 2, wt / 2]}
        position={[0, lintelCenterY, 0]}
      />
      <mesh position={[0, mh - 0.046, -wt / 2 - 0.012]}>
        <boxGeometry args={[DOOR_DIMS.openingWidth, 0.012, 0.024]} />
        <meshStandardMaterial color={PALETTE.champagne} metalness={0.86} roughness={0.26} />
      </mesh>
      <mesh position={[0, mh - 0.02, -wt / 2 - 0.01]}>
        <boxGeometry args={[DOOR_DIMS.openingWidth, 0.04, 0.02]} />
        <meshStandardMaterial color={PALETTE.darkWood} metalness={0.78} roughness={0.34} />
      </mesh>
    </RigidBody>
  );
}
