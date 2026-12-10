export type ExperienceState =
  | 'loading'
  | 'hallway'
  | 'door-opening'
  | 'museum-intro'
  | 'exploring'
  | 'interacting'
  | 'viewing-photo'
  | 'dialogue'
  | 'paused'
  | 'final-letter';

export type DoorState = 'closed' | 'opening' | 'open';

export type InteractionType =
  | 'door'
  | 'garden-door'
  | 'boyfriend'
  | 'photo'
  | 'final-letter';

export interface InteractionTarget {
  id: string;
  type: InteractionType;
  label: string;
  distance: number;
}

export const PALETTE = {
  wall: '#F1F2F4',
  woodFloor: '#D6D7DA',
  hallwayFloor: '#222429',
  warmLight: '#FFF5E8',
  darkWood: '#1B1D22',
  walnutFrame: '#181A1F',
  ceiling: '#F7F8FA',
  brass: '#C7CCD4',
  brassDark: '#5D636E',
  champagne: '#D6C7B2',
} as const;

export const HALLWAY_DIMS = {
  width: 3.6,
  length: 8.5,
  height: 3.4,
  zStart: 0,
  zEnd: 8.5,
  spawnPosition: [0, 0.05, 6.2] as [number, number, number],
} as const;

export const DOOR_DIMS = {
  openingWidth: 2.4,
  openingHeight: 2.8,
  leafWidth: 1.18,
  leafHeight: 2.76,
  leafThickness: 0.08,
  frameWidth: 0.14,
  frameDepth: 0.28,
} as const;

export const MUSEUM_DIMS = {
  width: 14,
  length: 20,
  height: 4.5,
  wallThickness: 0.35,
  zNorth: -20,
  zSouth: 0,
  xWest: -7,
  xEast: 7,
} as const;

export const CENTRAL_WALL_DIMS = {
  length: 7, // X-axis span (-3.5 to +3.5)
  width: 2,  // Z-axis thickness (-9 to -11)
  height: 3, // Y-axis height (0 to 3)
  center: [0, 1.5, -10] as [number, number, number],
} as const;

export const GARDEN_DIMS = {
  width: 11, // X-axis span (-5.5 to +5.5)
  length: 10.65, // Z-axis span (-20.35 to -31.0)
  height: 4.5,
  wallThickness: 0.35,
  zSouth: -20.35,
  zNorth: -31.0,
  centerZ: -25.675,
  doorPosition: [0, 0, -20.175] as [number, number, number],
  bookPosition: [0, 0, -25.7] as [number, number, number],
  fountainPosition: [0, 0, -27.72] as [number, number, number],
  cha3biPosition: [0, 0, -29.98] as [number, number, number],
  abdouPosition: [-3.85, 0, -25.6] as [number, number, number],
} as const;

export function canPlayerMoveInState(state: ExperienceState): boolean {
  return (
    state === 'hallway' ||
    state === 'museum-intro' ||
    state === 'exploring'
  );
}
