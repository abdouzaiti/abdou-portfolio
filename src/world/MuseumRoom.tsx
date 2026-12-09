import { AlgerianGarden } from './AlgerianGarden';
import { CentralWall } from './CentralWall';
import { ExteriorWalls } from './ExteriorWalls';
import { MuseumCeiling } from './MuseumCeiling';
import { MuseumFloor } from './MuseumFloor';
import { VintageDoubleDoor } from './VintageDoubleDoor';

export function MuseumRoom() {
  return (
    <group name="museum-architecture">
      <MuseumFloor />
      <MuseumCeiling />
      <ExteriorWalls />
      <CentralWall />
      <VintageDoubleDoor />
      <AlgerianGarden />
    </group>
  );
}
