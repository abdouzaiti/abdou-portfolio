import { PALETTE } from '../app/GameState';
import { FloatingBookPedestal } from '../components/FloatingBookPedestal';
import { VintageFrames } from '../components/PhotoFrame';
import { MUSEUM_FRAME_LAYOUT } from '../data/frameLayout';

export function MuseumScene() {
  return (
    <group name="museum-scene">
      {/* Modern anodized architectural frames mounted on all 4 perimeter walls & 4 central monolith faces */}
      <VintageFrames placements={MUSEUM_FRAME_LAYOUT} />

      {/* Central architectural display table with levitating archival book */}
      <FloatingBookPedestal />

      {/* Contemporary upholstered gallery seating benches flanking the central foyer */}
      {[-4.2, 4.2].map((xPos) => (
        <group key={xPos} position={[xPos, 0, -5.2]}>
          {/* Upholstered charcoal architectural cushion */}
          <mesh position={[0, 0.41, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.68, 0.11, 0.58]} />
            <meshStandardMaterial color="#25272D" roughness={0.92} metalness={0.02} />
          </mesh>
          {/* Slim brushed steel under-chassis */}
          <mesh position={[0, 0.34, 0]} castShadow>
            <boxGeometry args={[1.62, 0.03, 0.52]} />
            <meshStandardMaterial
              color="#1A1C21"
              metalness={0.86}
              roughness={0.28}
            />
          </mesh>
          {/* Recessed minimalist architectural plinth legs */}
          {[-0.58, 0.58].map((lx) => (
            <group key={lx} position={[lx, 0.165, 0]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[0.06, 0.33, 0.44]} />
                <meshStandardMaterial
                  color="#181A1F"
                  metalness={0.84}
                  roughness={0.3}
                />
              </mesh>
              <mesh position={[0, -0.155, 0]}>
                <boxGeometry args={[0.07, 0.016, 0.45]} />
                <meshStandardMaterial
                  color={PALETTE.brass}
                  metalness={0.9}
                  roughness={0.24}
                />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
