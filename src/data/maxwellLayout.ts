export interface MaxwellUnitSlot {
  unitNumber: number;
  unitCode: string;
  id: string;
  wing: 'West' | 'East';
  rowLabel:
    | 'North Arcade'
    | 'Middle Spine (North)'
    | 'Middle Spine (South)'
    | 'South Arcade (North)'
    | 'South Arcade (South)';
  zone: string;
  position: [number, number, number];
  rotationY: number;
  widthScale: number;
}

// Accurate Maxwell Food Centre 2-Wing 103-Stall Layout (based on official floorplan)
// Slab spans X: [-32, +32] (64m wide), Z: [-17, +17] (34m deep)
// West Wing col 0..10: x = -28.0 + col * 2.45 (center -15.75)
// Central Cross-Aisle: x in [-2.35, +2.35] (4.7m gap)
// East Wing col 0..10: x = +3.50 + col * 2.45 (center +15.75)

const COL_STEP = 2.45;
const westX = (col: number): number => Number((-28.0 + col * COL_STEP).toFixed(2));
const eastX = (col: number): number => Number((3.5 + col * COL_STEP).toFixed(2));

const slots: MaxwellUnitSlot[] = [];

function pushSlot(
  unitNumber: number,
  wing: 'West' | 'East',
  rowLabel: MaxwellUnitSlot['rowLabel'],
  x: number,
  z: number,
  rotationY: number,
  widthScale = 1
) {
  const padded = String(unitNumber).padStart(2, '0');
  slots.push({
    unitNumber,
    unitCode: `#01-${padded}`,
    id: `stall-01-${padded}`,
    wing,
    rowLabel,
    zone: `${wing} Wing · ${rowLabel}`,
    position: [x, 0, z],
    rotationY,
    widthScale,
  });
}

// 1. Top Row (North Arcade, facing South +Z): West 01..11, East 12..22
for (let c = 0; c < 11; c++) {
  pushSlot(1 + c, 'West', 'North Arcade', westX(c), -12.8, 0);
}
for (let c = 0; c < 11; c++) {
  pushSlot(12 + c, 'East', 'North Arcade', eastX(c), -12.8, 0);
}

// 2. Middle Spine North Face (facing North -Z): West 44..34, East 33..23
for (let c = 0; c < 11; c++) {
  pushSlot(44 - c, 'West', 'Middle Spine (North)', westX(c), -4.0, Math.PI);
}
for (let c = 0; c < 11; c++) {
  pushSlot(33 - c, 'East', 'Middle Spine (North)', eastX(c), -4.0, Math.PI);
}

// 3. Middle Spine South Face (facing South +Z):
// West: #01-45 double-wide over col 0..1, then #01-46..54 over col 2..10
pushSlot(
  45,
  'West',
  'Middle Spine (South)',
  Number(((westX(0) + westX(1)) / 2).toFixed(2)),
  -1.9,
  0,
  2
);
for (let c = 2; c < 11; c++) {
  pushSlot(44 + c, 'West', 'Middle Spine (South)', westX(c), -1.9, 0);
}
// East: #01-55..65 over col 0..10
for (let c = 0; c < 11; c++) {
  pushSlot(55 + c, 'East', 'Middle Spine (South)', eastX(c), -1.9, 0);
}

// 4. Bottom Spine North Face (facing North -Z):
// West col 0..2 is Toilet block; West col 3..10 is #01-84..77
for (let c = 3; c < 11; c++) {
  pushSlot(87 - c, 'West', 'South Arcade (North)', westX(c), 7.8, Math.PI);
}
// East col 0..10 is #01-76..66
for (let c = 0; c < 11; c++) {
  pushSlot(76 - c, 'East', 'South Arcade (North)', eastX(c), 7.8, Math.PI);
}

// 5. Bottom Spine South Face (facing South +Z):
// West col 3..10 is #01-85..92
for (let c = 3; c < 11; c++) {
  pushSlot(82 + c, 'West', 'South Arcade (South)', westX(c), 9.9, 0);
}
// East col 0..10 is #01-93..103
for (let c = 0; c < 11; c++) {
  pushSlot(93 + c, 'East', 'South Arcade (South)', eastX(c), 9.9, 0);
}

export const MAXWELL_UNIT_SLOTS: MaxwellUnitSlot[] = slots.sort(
  (a, b) => a.unitNumber - b.unitNumber
);

export const MAXWELL_SLOT_BY_ID = new Map<string, MaxwellUnitSlot>(
  MAXWELL_UNIT_SLOTS.map((slot) => [slot.id, slot])
);

export const MAXWELL_TOILET_SPEC = {
  id: 'facility-toilet',
  name: 'Public Restrooms / Toilet',
  zone: 'West Wing · South-West Corner',
  position: [-25.55, 0, 8.85] as [number, number, number],
  width: 7.0,
  depth: 4.3,
};

export interface OriginWaypoint {
  id: string;
  label: string;
  position: [number, number, number];
}

export const MAXWELL_ORIGIN_WAYPOINTS: OriginWaypoint[] = [
  {
    id: 'entrance-kadayanallur',
    label: 'Kadayanallur St West Entrance',
    position: [-30.8, 0, -8.4],
  },
  {
    id: 'entrance-chinatown',
    label: 'Maxwell Rd / Chinatown MRT SE Entrance',
    position: [30.8, 0, 2.8],
  },
  {
    id: 'kiosk-south-west',
    label: 'Self-Order Kiosk SW-01 (Kadayanallur)',
    position: [-30.0, 0, -5.8],
  },
  {
    id: 'kiosk-south-east',
    label: 'Self-Order Kiosk SE-02 (Maxwell Rd)',
    position: [30.0, 0, 5.2],
  },
];

export function computeWalkingDistanceMeters(
  origin: [number, number, number],
  target: [number, number, number]
): number {
  const dx = Math.abs(origin[0] - target[0]);
  const dz = Math.abs(origin[2] - target[2]);
  // Realistic hawker hall Manhattan + diagonal aisle factor
  const dist = Math.hypot(dx, dz) * 1.12;
  return Math.max(2, Math.round(dist));
}
