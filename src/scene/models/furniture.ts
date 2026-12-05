import * as THREE from 'three';
import { HawkerMaterialLibrary } from '../materials';
import { HawkerElementData } from '../../types/hawker';

export type TableStyle = 'rect4' | 'roundMarble' | 'communal6';
export type ChairColorKey = 'sienna' | 'jade' | 'ochre' | 'cream' | 'slate';

export interface TablePlacement {
  id: string;
  label: string;
  style: TableStyle;
  zone: string;
  position: [number, number, number];
  rotationY: number;
  chairColor: ChairColorKey;
  hasMealTray?: boolean;
  isChoped?: boolean;
}

export const TABLE_PLACEMENTS: TablePlacement[] = [
  // North Dining Corridor (between Top Row z=-12.8 and Middle Spine North z=-4.0)
  {
    id: 'table-n1',
    label: 'Table N-01',
    style: 'rect4',
    zone: 'North Corridor · West Wing',
    position: [-25.0, 0, -8.4],
    rotationY: 0,
    chairColor: 'sienna',
    hasMealTray: true,
  },
  {
    id: 'table-n2',
    label: 'Table N-02',
    style: 'roundMarble',
    zone: 'North Corridor · West Wing',
    position: [-19.0, 0, -8.4],
    rotationY: 0.2,
    chairColor: 'jade',
    isChoped: true,
  },
  {
    id: 'table-n3',
    label: 'Communal Table N-03',
    style: 'communal6',
    zone: 'North Corridor · West Wing',
    position: [-12.6, 0, -8.4],
    rotationY: 0,
    chairColor: 'ochre',
    hasMealTray: true,
  },
  {
    id: 'table-n4',
    label: 'Table N-04',
    style: 'rect4',
    zone: 'North Corridor · West Wing',
    position: [-6.4, 0, -8.4],
    rotationY: 0,
    chairColor: 'cream',
  },
  {
    id: 'table-n5',
    label: 'Table N-05',
    style: 'rect4',
    zone: 'North Corridor · East Wing',
    position: [6.4, 0, -8.4],
    rotationY: 0,
    chairColor: 'jade',
    hasMealTray: true,
  },
  {
    id: 'table-n6',
    label: 'Communal Table N-06',
    style: 'communal6',
    zone: 'North Corridor · East Wing',
    position: [12.6, 0, -8.4],
    rotationY: 0,
    chairColor: 'sienna',
    hasMealTray: true,
  },
  {
    id: 'table-n7',
    label: 'Table N-07',
    style: 'roundMarble',
    zone: 'North Corridor · East Wing',
    position: [19.0, 0, -8.4],
    rotationY: 0.15,
    chairColor: 'ochre',
    isChoped: true,
  },
  {
    id: 'table-n8',
    label: 'Table N-08',
    style: 'rect4',
    zone: 'North Corridor · East Wing',
    position: [25.0, 0, -8.4],
    rotationY: 0,
    chairColor: 'slate',
  },

  // South Dining Corridor (between Middle Spine South z=-1.9 and Bottom Spine North z=+7.8)
  {
    id: 'table-s1',
    label: 'Table S-01',
    style: 'rect4',
    zone: 'South Corridor · West Wing',
    position: [-25.0, 0, 2.8],
    rotationY: 0,
    chairColor: 'jade',
    hasMealTray: true,
  },
  {
    id: 'table-s2',
    label: 'Communal Table S-02',
    style: 'communal6',
    zone: 'South Corridor · West Wing',
    position: [-19.0, 0, 2.8],
    rotationY: 0,
    chairColor: 'sienna',
    hasMealTray: true,
  },
  {
    id: 'table-s3',
    label: 'Table S-03',
    style: 'roundMarble',
    zone: 'South Corridor · West Wing',
    position: [-12.6, 0, 2.8],
    rotationY: 0.3,
    chairColor: 'cream',
    isChoped: true,
  },
  {
    id: 'table-s4',
    label: 'Table S-04',
    style: 'rect4',
    zone: 'South Corridor · West Wing',
    position: [-6.4, 0, 2.8],
    rotationY: 0,
    chairColor: 'ochre',
    hasMealTray: true,
  },
  {
    id: 'table-s5',
    label: 'Table S-05',
    style: 'rect4',
    zone: 'South Corridor · East Wing',
    position: [6.4, 0, 2.8],
    rotationY: 0,
    chairColor: 'slate',
    isChoped: true,
  },
  {
    id: 'table-s6',
    label: 'Table S-06',
    style: 'roundMarble',
    zone: 'South Corridor · East Wing',
    position: [12.6, 0, 2.8],
    rotationY: 0.2,
    chairColor: 'jade',
    hasMealTray: true,
  },
  {
    id: 'table-s7',
    label: 'Communal Table S-07',
    style: 'communal6',
    zone: 'South Corridor · East Wing',
    position: [19.0, 0, 2.8],
    rotationY: 0,
    chairColor: 'sienna',
    hasMealTray: true,
  },
  {
    id: 'table-s8',
    label: 'Table S-08',
    style: 'rect4',
    zone: 'South Corridor · East Wing',
    position: [25.0, 0, 2.8],
    rotationY: 0,
    chairColor: 'cream',
  },
];

function createRoundedRectTopGeometry(
  w: number,
  d: number,
  radius: number,
  thickness: number
): THREE.ExtrudeGeometry {
  const hw = w / 2;
  const hd = d / 2;
  const r = Math.min(radius, hw * 0.4, hd * 0.4);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function buildCompositeChair(
  id: string,
  tableLabel: string,
  zone: string,
  seatIndex: number,
  isRoundStool: boolean,
  colorKey: ChairColorKey,
  materials: HawkerMaterialLibrary,
  sharedDisposables: Array<{ dispose: () => void }>,
  proxyHitboxes: THREE.Mesh[],
  worldPos: THREE.Vector3,
  yaw: number
): THREE.Group {
  const chairGroup = new THREE.Group();
  chairGroup.name = id;
  chairGroup.position.copy(worldPos);
  chairGroup.rotation.y = yaw;

  const seatMat = materials.chairMaterials[colorKey];

  if (isRoundStool) {
    // 4-part Classic Kopitiam / Hawker Stool: contoured top, under-rim ring, 4 splayed steel legs + rubber feet
    const stoolTopGeo = new THREE.CylinderGeometry(0.18, 0.165, 0.045, 20);
    const ringGeo = new THREE.TorusGeometry(0.12, 0.01, 8, 20);
    ringGeo.rotateX(Math.PI / 2);
    const legGeo = new THREE.CylinderGeometry(0.014, 0.011, 0.44, 8);
    const footGeo = new THREE.CylinderGeometry(0.016, 0.018, 0.025, 8);
    sharedDisposables.push(stoolTopGeo, ringGeo, legGeo, footGeo);

    const seat = new THREE.Mesh(stoolTopGeo, seatMat);
    seat.position.y = 0.45;
    seat.castShadow = true;
    seat.receiveShadow = true;
    chairGroup.add(seat);

    const ring = new THREE.Mesh(ringGeo, materials.stainlessSteel);
    ring.position.y = 0.19;
    chairGroup.add(ring);

    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const legPivot = new THREE.Group();
      legPivot.rotation.y = ang;

      const leg = new THREE.Mesh(legGeo, materials.stainlessSteel);
      leg.position.set(0.125, 0.22, 0);
      leg.rotation.z = -0.11;
      leg.castShadow = true;
      legPivot.add(leg);

      const foot = new THREE.Mesh(footGeo, materials.powderCoatDark);
      foot.position.set(0.15, 0.012, 0);
      legPivot.add(foot);

      chairGroup.add(legPivot);
    }
  } else {
    // 5-part Molded Hawker Chair: contoured seat pan, curved backrest, twin support spines, 4 splayed legs + feet
    const seatGeo = createRoundedRectTopGeometry(0.4, 0.38, 0.06, 0.036);
    const backGeo = createRoundedRectTopGeometry(0.38, 0.24, 0.05, 0.03);
    backGeo.rotateX(Math.PI / 2 - 0.14);
    const spineGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8);
    const legGeo = new THREE.CylinderGeometry(0.014, 0.011, 0.43, 8);
    const footGeo = new THREE.CylinderGeometry(0.016, 0.018, 0.024, 8);
    sharedDisposables.push(seatGeo, backGeo, spineGeo, legGeo, footGeo);

    const seat = new THREE.Mesh(seatGeo, seatMat);
    seat.position.y = 0.43;
    seat.castShadow = true;
    seat.receiveShadow = true;
    chairGroup.add(seat);

    const backrest = new THREE.Mesh(backGeo, seatMat);
    backrest.position.set(0, 0.72, -0.18);
    backrest.castShadow = true;
    chairGroup.add(backrest);

    [-0.1, 0.1].forEach((sx) => {
      const spine = new THREE.Mesh(spineGeo, materials.powderCoatDark);
      spine.position.set(sx, 0.56, -0.16);
      spine.rotation.x = -0.14;
      chairGroup.add(spine);
    });

    const legCoords: Array<[number, number, number, number]> = [
      [-0.15, 0.14, 0.08, 0.08],
      [0.15, 0.14, -0.08, 0.08],
      [-0.15, -0.14, 0.08, -0.08],
      [0.15, -0.14, -0.08, -0.08],
    ];
    legCoords.forEach(([lx, lz, rx, rz]) => {
      const leg = new THREE.Mesh(legGeo, materials.powderCoatDark);
      leg.position.set(lx, 0.22, lz);
      leg.rotation.set(rz, 0, rx);
      leg.castShadow = true;
      chairGroup.add(leg);

      const foot = new THREE.Mesh(footGeo, materials.powderCoatDark);
      foot.position.set(lx * 1.12, 0.012, lz * 1.12);
      chairGroup.add(foot);
    });
  }

  // Contact shadow beneath chair
  const shadowGeo = new THREE.PlaneGeometry(0.56, 0.56);
  shadowGeo.rotateX(-Math.PI / 2);
  sharedDisposables.push(shadowGeo);
  const shadow = new THREE.Mesh(shadowGeo, materials.contactShadow);
  shadow.position.y = 0.014;
  chairGroup.add(shadow);

  const colorNames: Record<ChairColorKey, string> = {
    sienna: 'Terracotta Sienna',
    jade: 'Heritage Jade',
    ochre: 'Mustard Ochre',
    cream: 'Kopitiam Cream',
    slate: 'Charcoal Slate',
  };

  const focusOffset = new THREE.Vector3(1.1, 1.5, 1.75)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw)
    .add(worldPos);

  const elementData: HawkerElementData = {
    id,
    name: `${isRoundStool ? 'Kopitiam Stool' : 'Dining Chair'} · ${tableLabel} #${seatIndex + 1}`,
    category: 'chair',
    categoryLabel: isRoundStool ? 'Hawker Stool' : 'Hawker Chair',
    subtitle: `${colorNames[colorKey]} Molded Seat`,
    description: isRoundStool
      ? 'Classic round hawker centre stool with stainless steel splayed legs, foot ring, and rubber floor caps.'
      : 'Ergonomic contoured polypropylene dining chair on powder-coated steel legs, angled for casual hawker dining.',
    zone,
    focusPosition: [focusOffset.x, focusOffset.y, focusOffset.z],
    focusTarget: [worldPos.x, 0.48, worldPos.z],
    boundsRadius: 0.42,
    accentColor: '#f59e0b',
    specs: [
      { label: 'Table Group', value: tableLabel },
      { label: 'Finish', value: colorNames[colorKey] },
      { label: 'Seat Height', value: '45 cm' },
      { label: 'Frame', value: isRoundStool ? 'Brushed Steel' : 'Powder-Coated Steel' },
    ],
  };

  // Layer-1 Raycast Proxy
  const proxyGeo = new THREE.CylinderGeometry(0.27, 0.27, isRoundStool ? 0.52 : 0.88, 10);
  const proxyMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
  });
  sharedDisposables.push(proxyGeo, proxyMat);
  const proxy = new THREE.Mesh(proxyGeo, proxyMat);
  proxy.position.y = isRoundStool ? 0.26 : 0.44;
  proxy.layers.set(1);
  proxy.userData.elementData = elementData;
  chairGroup.add(proxy);
  proxyHitboxes.push(proxy);

  return chairGroup;
}

export function buildTableAndChairs(
  spec: TablePlacement,
  materials: HawkerMaterialLibrary,
  sharedDisposables: Array<{ dispose: () => void }>,
  proxyHitboxes: THREE.Mesh[]
): { group: THREE.Group; elementDataList: HawkerElementData[] } {
  const rootGroup = new THREE.Group();
  rootGroup.name = `${spec.id}-cluster`;

  const tableGroup = new THREE.Group();
  tableGroup.name = spec.id;
  tableGroup.position.set(...spec.position);
  tableGroup.rotation.y = spec.rotationY;

  const elementDataList: HawkerElementData[] = [];

  const isRound = spec.style === 'roundMarble';
  const isCommunal = spec.style === 'communal6';

  const tableW = isRound ? 1.25 : isCommunal ? 2.15 : 1.38;
  const tableD = isRound ? 1.25 : 0.88;
  const tableH = 0.75;

  // 1. Primary Tabletop (Melamine or Kopitiam Marble) + Edge Trim Banding
  if (isRound) {
    const topGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.045, 28);
    const rimGeo = new THREE.TorusGeometry(0.62, 0.022, 10, 32);
    rimGeo.rotateX(Math.PI / 2);
    const colGeo = new THREE.CylinderGeometry(0.055, 0.065, tableH - 0.07, 14);
    const baseGeo = new THREE.CylinderGeometry(0.28, 0.34, 0.05, 20);
    sharedDisposables.push(topGeo, rimGeo, colGeo, baseGeo);

    const top = new THREE.Mesh(topGeo, materials.marbleTabletop);
    top.position.y = tableH;
    top.castShadow = true;
    top.receiveShadow = true;
    tableGroup.add(top);

    const rim = new THREE.Mesh(rimGeo, materials.brushedAluminum);
    rim.position.y = tableH;
    tableGroup.add(rim);

    const ped = new THREE.Mesh(colGeo, materials.powderCoatDark);
    ped.position.y = (tableH - 0.05) / 2 + 0.03;
    ped.castShadow = true;
    tableGroup.add(ped);

    const base = new THREE.Mesh(baseGeo, materials.powderCoatDark);
    base.position.y = 0.025;
    base.castShadow = true;
    base.receiveShadow = true;
    tableGroup.add(base);
  } else {
    const topGeo = createRoundedRectTopGeometry(tableW, tableD, 0.08, 0.045);
    const apronGeo = new THREE.BoxGeometry(tableW - 0.16, 0.04, tableD - 0.16);
    const legGeo = new THREE.CylinderGeometry(0.028, 0.024, tableH - 0.06, 10);
    const footGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.03, 10);
    const stretcherGeo = new THREE.CylinderGeometry(0.016, 0.016, tableW - 0.36, 8);
    stretcherGeo.rotateZ(Math.PI / 2);
    sharedDisposables.push(topGeo, apronGeo, legGeo, footGeo, stretcherGeo);

    const topMat = isCommunal
      ? materials.melamineJade
      : spec.chairColor === 'sienna'
        ? materials.melamineCream
        : materials.melamineOchre;

    const top = new THREE.Mesh(topGeo, topMat);
    top.position.y = tableH - 0.022;
    top.castShadow = true;
    top.receiveShadow = true;
    tableGroup.add(top);

    const apron = new THREE.Mesh(apronGeo, materials.powderCoatDark);
    apron.position.y = tableH - 0.055;
    tableGroup.add(apron);

    const legX = tableW / 2 - 0.16;
    const legZ = tableD / 2 - 0.14;
    [
      [-legX, -legZ],
      [legX, -legZ],
      [-legX, legZ],
      [legX, legZ],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(legGeo, materials.stainlessSteel);
      leg.position.set(lx, (tableH - 0.04) / 2, lz);
      leg.castShadow = true;
      tableGroup.add(leg);

      const foot = new THREE.Mesh(footGeo, materials.powderCoatDark);
      foot.position.set(lx, 0.015, lz);
      tableGroup.add(foot);
    });

    const stretcher = new THREE.Mesh(stretcherGeo, materials.stainlessSteel);
    stretcher.position.y = 0.22;
    tableGroup.add(stretcher);
  }

  // 2. Tabletop Details: Number Plate, Condiment Caddy, Optional Meal Tray & Tissue "Chope" Packet
  const numPlateGeo = new THREE.BoxGeometry(0.11, 0.012, 0.08);
  const caddyGeo = new THREE.CylinderGeometry(0.055, 0.05, 0.09, 12);
  sharedDisposables.push(numPlateGeo, caddyGeo);

  const numPlate = new THREE.Mesh(numPlateGeo, materials.trayMaterials.nonHalalAmber);
  numPlate.position.set(0, tableH + 0.028, 0);
  tableGroup.add(numPlate);

  const condiment = new THREE.Mesh(caddyGeo, materials.stainlessSteel);
  condiment.position.set(0.16, tableH + 0.065, -0.08);
  tableGroup.add(condiment);

  if (spec.hasMealTray) {
    const trayGeo = new THREE.BoxGeometry(0.38, 0.02, 0.28);
    const bowlGeo = new THREE.CylinderGeometry(0.085, 0.055, 0.065, 14);
    const cupGeo = new THREE.CylinderGeometry(0.036, 0.03, 0.07, 12);
    sharedDisposables.push(trayGeo, bowlGeo, cupGeo);

    const tray = new THREE.Mesh(
      trayGeo,
      spec.chairColor === 'jade'
        ? materials.trayMaterials.halalGreen
        : materials.trayMaterials.nonHalalAmber
    );
    tray.position.set(-0.28, tableH + 0.032, 0.12);
    tray.rotation.y = 0.12;
    tray.castShadow = true;
    tableGroup.add(tray);

    const bowl = new THREE.Mesh(bowlGeo, materials.trayMaterials.creamPlate);
    bowl.position.set(-0.33, tableH + 0.072, 0.12);
    tableGroup.add(bowl);

    const kopiCup = new THREE.Mesh(cupGeo, materials.trayMaterials.kopitiamBrown);
    kopiCup.position.set(-0.16, tableH + 0.075, 0.14);
    tableGroup.add(kopiCup);
  }

  if (spec.isChoped) {
    // Classic Singapore tissue packet reserving ("chope") the seat
    const tissueGeo = new THREE.BoxGeometry(0.11, 0.03, 0.06);
    sharedDisposables.push(tissueGeo);
    const tissuePack = new THREE.Mesh(tissueGeo, materials.trayMaterials.creamPlate);
    tissuePack.position.set(0.28, tableH + 0.038, 0.18);
    tissuePack.rotation.y = -0.35;
    tableGroup.add(tissuePack);
  }

  // Contact shadow under table
  const tShadowGeo = new THREE.PlaneGeometry(tableW + 0.5, tableD + 0.5);
  tShadowGeo.rotateX(-Math.PI / 2);
  sharedDisposables.push(tShadowGeo);
  const tShadow = new THREE.Mesh(tShadowGeo, materials.contactShadow);
  tShadow.position.y = 0.012;
  tableGroup.add(tShadow);

  // Table metadata
  const seatCount = isCommunal ? 6 : 4;
  const statusText = spec.hasMealTray
    ? 'Occupied · Meal in Progress'
    : spec.isChoped
      ? 'Reserved · Tissue Packet ("Choped")'
      : 'Available · Clean Surface';

  const tableFocusOffset = new THREE.Vector3(2.1, 2.35, 2.85)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), spec.rotationY)
    .add(new THREE.Vector3(...spec.position));

  const tableData: HawkerElementData = {
    id: spec.id,
    name: spec.label,
    category: 'table',
    categoryLabel: isRound ? 'Kopitiam Marble Table' : isCommunal ? 'Communal Table' : 'Hawker Dining Table',
    subtitle: `${seatCount}-Seater · ${statusText}`,
    description: isRound
      ? 'Traditional round marble-topped kopitiam table with brushed aluminum rim banding and heavy cast pedestal.'
      : 'Speckled melamine dining table on stainless steel tubular legs with numbered tabletop marker and condiment caddy.',
    zone: spec.zone,
    focusPosition: [tableFocusOffset.x, tableFocusOffset.y, tableFocusOffset.z],
    focusTarget: [spec.position[0], 0.72, spec.position[2]],
    boundsRadius: Math.max(tableW, tableD) * 0.65,
    accentColor: '#38bdf8',
    specs: [
      { label: 'Capacity', value: `${seatCount} Seats` },
      { label: 'Status', value: statusText },
      { label: 'Surface', value: isRound ? 'Cultured Marble' : 'Speckled Melamine' },
      { label: 'Location', value: spec.zone },
    ],
  };

  // Layer-1 Raycast Proxy for Table
  const proxyGeo = isRound
    ? new THREE.CylinderGeometry(0.68, 0.68, tableH + 0.14, 16)
    : new THREE.BoxGeometry(tableW + 0.08, tableH + 0.14, tableD + 0.08);
  const proxyMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
  });
  sharedDisposables.push(proxyGeo, proxyMat);
  const proxy = new THREE.Mesh(proxyGeo, proxyMat);
  proxy.position.y = (tableH + 0.14) / 2;
  proxy.layers.set(1);
  proxy.userData.elementData = tableData;
  tableGroup.add(proxy);
  proxyHitboxes.push(proxy);

  rootGroup.add(tableGroup);
  elementDataList.push(tableData);

  // 3. Place Composite Chairs / Stools Around the Table
  tableGroup.updateMatrixWorld(true);
  const seatTransforms: Array<{ localPos: THREE.Vector3; localYaw: number }> = [];

  if (isRound) {
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + 0.18;
      seatTransforms.push({
        localPos: new THREE.Vector3(Math.cos(ang) * 0.92, 0, Math.sin(ang) * 0.92),
        localYaw: -ang - Math.PI / 2,
      });
    }
  } else if (isCommunal) {
    [-0.68, 0, 0.68].forEach((sx, idx) => {
      seatTransforms.push({
        localPos: new THREE.Vector3(sx, 0, 0.74 + (idx % 2) * 0.04),
        localYaw: Math.PI + (idx - 1) * 0.06,
      });
      seatTransforms.push({
        localPos: new THREE.Vector3(sx, 0, -0.74 - (idx % 2) * 0.04),
        localYaw: (1 - idx) * 0.06,
      });
    });
  } else {
    [-0.36, 0.36].forEach((sx, idx) => {
      seatTransforms.push({
        localPos: new THREE.Vector3(sx, 0, 0.74),
        localYaw: Math.PI + (idx === 0 ? 0.08 : -0.06),
      });
      seatTransforms.push({
        localPos: new THREE.Vector3(sx, 0, -0.74),
        localYaw: idx === 0 ? -0.05 : 0.07,
      });
    });
  }

  seatTransforms.forEach((st, idx) => {
    const worldPos = st.localPos.clone().applyMatrix4(tableGroup.matrixWorld);
    const worldYaw = spec.rotationY + st.localYaw;
    const chair = buildCompositeChair(
      `${spec.id}-chair-${idx + 1}`,
      spec.label,
      spec.zone,
      idx,
      isRound,
      spec.chairColor,
      materials,
      sharedDisposables,
      proxyHitboxes,
      worldPos,
      worldYaw
    );
    elementDataList.push(
      chair.children.find((c) => c.userData.elementData)?.userData.elementData as HawkerElementData
    );
    rootGroup.add(chair);
  });

  return { group: rootGroup, elementDataList };
}
