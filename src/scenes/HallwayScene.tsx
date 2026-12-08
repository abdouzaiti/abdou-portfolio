import { HALLWAY_DIMS, PALETTE } from '../app/GameState';

export function HallwayScene() {
  return (
    <group name="hallway-scene">
      {/* Sleek woven charcoal architectural runner down the center of the hallway */}
      <mesh
        position={[0, 0.008, HALLWAY_DIMS.length / 2 + 0.4]}
        receiveShadow
      >
        <boxGeometry args={[1.32, 0.012, 6.2]} />
        <meshStandardMaterial color="#191B20" roughness={0.94} metalness={0} />
      </mesh>
      {/* Brushed titanium runner edge trim */}
      <mesh
        position={[0, 0.005, HALLWAY_DIMS.length / 2 + 0.4]}
        receiveShadow
      >
        <boxGeometry args={[1.38, 0.008, 6.26]} />
        <meshStandardMaterial
          color={PALETTE.brassDark}
          metalness={0.82}
          roughness={0.34}
        />
      </mesh>

      {/* Modern vertical linear LED wall sconces on East and West hallway walls */}
      {[-1.78, 1.78].map((xPos, idx) =>
        [2.4, 5.6].map((zPos) => (
          <group
            key={`${xPos}-${zPos}`}
            position={[xPos, 2.02, zPos]}
            rotation={[0, idx === 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
          >
            {/* Slim matte-black anodized backplate */}
            <mesh>
              <boxGeometry args={[0.055, 0.68, 0.024]} />
              <meshStandardMaterial
                color="#17191E"
                metalness={0.85}
                roughness={0.28}
              />
            </mesh>
            {/* Vertical frosted linear diffuser blade */}
            <mesh position={[0, 0, 0.018]}>
              <boxGeometry args={[0.022, 0.62, 0.014]} />
              <meshStandardMaterial
                color={PALETTE.warmLight}
                emissive={PALETTE.warmLight}
                emissiveIntensity={1.25}
                roughness={0.22}
              />
            </mesh>
          </group>
        )),
      )}

      {/* Gallery picture accent wash light illuminating the back wall portrait cadre */}
      <pointLight
        position={[0, 3.0, 7.4]}
        intensity={2.8}
        distance={5.5}
        decay={1.8}
        color={PALETTE.warmLight}
      />
    </group>
  );
}
