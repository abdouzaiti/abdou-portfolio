import { HALLWAY_DIMS, MUSEUM_DIMS, PALETTE } from '../app/GameState';

function TrackSpotlight({
  position,
  aimAngleX = 0,
  aimAngleZ = 0,
}: {
  position: [number, number, number];
  aimAngleX?: number;
  aimAngleZ?: number;
}) {
  return (
    <group position={position} userData={{ ignoreCameraOcclusion: true }}>
      {/* Track adapter stem */}
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[0.016, 0.016, 0.08, 10]} />
        <meshStandardMaterial color="#181A1F" metalness={0.8} roughness={0.32} />
      </mesh>
      {/* Swivel spotlight canister */}
      <group position={[0, -0.1, 0]} rotation={[aimAngleX, 0, aimAngleZ]}>
        <mesh>
          <cylinderGeometry args={[0.042, 0.042, 0.14, 16]} />
          <meshStandardMaterial
            color="#1B1D22"
            metalness={0.78}
            roughness={0.28}
          />
        </mesh>
        {/* Brushed aluminum bezel ring */}
        <mesh position={[0, -0.068, 0]}>
          <cylinderGeometry args={[0.044, 0.044, 0.012, 16]} />
          <meshStandardMaterial
            color={PALETTE.brass}
            metalness={0.9}
            roughness={0.22}
          />
        </mesh>
        {/* Warm LED optical lens */}
        <mesh position={[0, -0.072, 0]}>
          <cylinderGeometry args={[0.032, 0.032, 0.008, 14]} />
          <meshStandardMaterial
            color={PALETTE.warmLight}
            emissive={PALETTE.warmLight}
            emissiveIntensity={1.5}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
}

export function MuseumCeiling() {
  return (
    <group>
      {/* ==================== HALLWAY CEILING (DARK ARCHITECTURAL SOFFIT) ==================== */}
      <mesh
        position={[0, HALLWAY_DIMS.height + 0.05, HALLWAY_DIMS.length / 2]}
      >
        <boxGeometry args={[HALLWAY_DIMS.width, 0.1, HALLWAY_DIMS.length]} />
        <meshStandardMaterial
          color="#1D1F24"
          roughness={0.88}
          metalness={0.05}
        />
      </mesh>

      {/* Recessed flush architectural linear LED light slots down hallway */}
      {[2.2, 5.8].map((zPos) => (
        <group key={zPos} position={[0, HALLWAY_DIMS.height - 0.008, zPos]}>
          {/* Matte black recessed housing */}
          <mesh>
            <boxGeometry args={[1.6, 0.025, 0.09]} />
            <meshStandardMaterial
              color="#121417"
              metalness={0.75}
              roughness={0.35}
            />
          </mesh>
          {/* Frosted LED diffuser */}
          <mesh position={[0, -0.01, 0]}>
            <boxGeometry args={[1.52, 0.01, 0.055]} />
            <meshStandardMaterial
              color={PALETTE.warmLight}
              emissive={PALETTE.warmLight}
              emissiveIntensity={1.35}
              roughness={0.25}
            />
          </mesh>
        </group>
      ))}

      {/* ==================== MAIN GALLERY CEILING ==================== */}
      <mesh
        position={[0, MUSEUM_DIMS.height + 0.08, -MUSEUM_DIMS.length / 2]}
      >
        <boxGeometry args={[MUSEUM_DIMS.width, 0.16, MUSEUM_DIMS.length]} />
        <meshStandardMaterial
          color={PALETTE.ceiling}
          roughness={0.92}
          metalness={0}
        />
      </mesh>

      {/* Sleek recessed linear LED light coves */}
      {[-4.5, -10, -15.5].map((zPos) => (
        <group key={zPos} position={[0, MUSEUM_DIMS.height - 0.02, zPos]}>
          {/* Anodized matte aluminum recessed housing */}
          <mesh>
            <boxGeometry args={[10.8, 0.05, 0.14]} />
            <meshStandardMaterial
              color="#1D1F24"
              roughness={0.35}
              metalness={0.75}
            />
          </mesh>
          {/* Flush linear frosted LED diffuser */}
          <mesh position={[0, -0.024, 0]}>
            <boxGeometry args={[10.6, 0.012, 0.08]} />
            <meshStandardMaterial
              color={PALETTE.warmLight}
              emissive={PALETTE.warmLight}
              emissiveIntensity={1.2}
              roughness={0.22}
            />
          </mesh>
        </group>
      ))}

      {/* Perimeter matte-black gallery track lighting rails & directional spotlights */}
      {[-5.2, 5.2].map((xRail, rIdx) => (
        <group key={xRail}>
          <mesh position={[xRail, MUSEUM_DIMS.height - 0.03, -10]}>
            <boxGeometry args={[0.045, 0.04, 16.5]} />
            <meshStandardMaterial
              color="#191B1F"
              metalness={0.82}
              roughness={0.3}
            />
          </mesh>
          {[-4.2, -10, -15.8].map((zSpot) => (
            <TrackSpotlight
              key={`${xRail}-${zSpot}`}
              position={[xRail, MUSEUM_DIMS.height - 0.04, zSpot]}
              aimAngleZ={rIdx === 0 ? -0.35 : 0.35}
            />
          ))}
        </group>
      ))}

      {/* North & South wall track rails */}
      {[-18.2, -2.0].map((zRail, rIdx) => (
        <group key={zRail}>
          <mesh position={[0, MUSEUM_DIMS.height - 0.03, zRail]}>
            <boxGeometry args={[10.4, 0.04, 0.045]} />
            <meshStandardMaterial
              color="#191B1F"
              metalness={0.82}
              roughness={0.3}
            />
          </mesh>
          {[-4.2, 0, 4.2].map((xSpot) => (
            <TrackSpotlight
              key={`${zRail}-${xSpot}`}
              position={[xSpot, MUSEUM_DIMS.height - 0.04, zRail]}
              aimAngleX={rIdx === 0 ? 0.35 : -0.35}
            />
          ))}
        </group>
      ))}
    </group>
  );
}
