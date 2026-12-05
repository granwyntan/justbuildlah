import * as THREE from 'three';
import { HawkerMaterialLibrary } from '../materials';
import { HawkerElementData } from '../../types/hawker';
import { MAXWELL_TOILET_SPEC } from '../../data/maxwellLayout';

export interface ArchitectureBuildResult {
  group: THREE.Group;
  ceilingFans: THREE.Group[];
  lanternMaterials: THREE.MeshStandardMaterial[];
  fanElementData: HawkerElementData[];
  toiletElementData: HawkerElementData;
}

function buildPlanterPotGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.42, 0),
    new THREE.Vector2(0.55, 0.56),
    new THREE.Vector2(0.58, 0.6),
    new THREE.Vector2(0.5, 0.6),
    new THREE.Vector2(0.48, 0.52),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

function createToiletSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#a1a1aa';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = '#fafafa';
  ctx.font = '700 60px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TOILET · 厕所', 256, 82);

  ctx.fillStyle = '#d4d4d8';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  ctx.fillText('PUBLIC RESTROOMS · SW WING', 256, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildHawkerArchitecture(
  materials: HawkerMaterialLibrary,
  sharedDisposables: Array<{ dispose: () => void }>,
  proxyHitboxes: THREE.Mesh[]
): ArchitectureBuildResult {
  const group = new THREE.Group();
  group.name = 'hawker-architecture';

  const ceilingFans: THREE.Group[] = [];
  const lanternMaterials: THREE.MeshStandardMaterial[] = [];
  const fanElementData: HawkerElementData[] = [];

  // 1. Outdoor Ground, Kadayanallur St & Maxwell Rd Plaza Context
  const lawnGeo = new THREE.PlaneGeometry(240, 200);
  lawnGeo.rotateX(-Math.PI / 2);
  const lawnMat = new THREE.MeshStandardMaterial({
    color: 0x5c7350,
    roughness: 0.94,
    metalness: 0.0,
  });
  sharedDisposables.push(lawnGeo, lawnMat);
  const outerLawn = new THREE.Mesh(lawnGeo, lawnMat);
  outerLawn.position.y = -0.22;
  outerLawn.receiveShadow = true;
  group.add(outerLawn);

  // Paved pedestrian concourse around the 64m x 34m Maxwell pavilion
  const plazaGeo = new THREE.BoxGeometry(76, 0.14, 46);
  sharedDisposables.push(plazaGeo);
  const plaza = new THREE.Mesh(plazaGeo, materials.outdoorPlaza);
  plaza.position.set(0, -0.15, 0);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Maxwell Road (South) & Kadayanallur St (West) perimeter asphalt strips
  const southRoadGeo = new THREE.BoxGeometry(160, 0.04, 8.5);
  const westRoadGeo = new THREE.BoxGeometry(8.5, 0.04, 120);
  sharedDisposables.push(southRoadGeo, westRoadGeo);
  const southRoad = new THREE.Mesh(southRoadGeo, materials.roadAsphalt);
  southRoad.position.set(0, -0.19, 27.2);
  southRoad.receiveShadow = true;
  group.add(southRoad);

  const westRoad = new THREE.Mesh(westRoadGeo, materials.roadAsphalt);
  westRoad.position.set(-42.5, -0.19, 0);
  westRoad.receiveShadow = true;
  group.add(westRoad);

  // Main Maxwell Terrazzo Floor Slab (64m x 34m, surface at y = 0)
  const slabGeo = new THREE.BoxGeometry(64, 0.16, 34);
  sharedDisposables.push(slabGeo);
  const mainSlab = new THREE.Mesh(slabGeo, materials.terrazzoFloor);
  mainSlab.position.set(0, -0.08, 0);
  mainSlab.receiveShadow = true;
  group.add(mainSlab);

  // Perimeter terracotta curb trim
  const curbMat = materials.terracottaBase;
  const curbNSGeo = new THREE.BoxGeometry(64.4, 0.12, 0.28);
  const curbEWGeo = new THREE.BoxGeometry(0.28, 0.12, 34.4);
  sharedDisposables.push(curbNSGeo, curbEWGeo);
  [-17.1, 17.1].forEach((z) => {
    const curb = new THREE.Mesh(curbNSGeo, curbMat);
    curb.position.set(0, -0.04, z);
    curb.receiveShadow = true;
    group.add(curb);
  });
  [-32.1, 32.1].forEach((x) => {
    const curb = new THREE.Mesh(curbEWGeo, curbMat);
    curb.position.set(x, -0.04, 0);
    curb.receiveShadow = true;
    group.add(curb);
  });

  // 2. Heritage Columns flanking outer perimeter & central cross-corridor (unobstructed dining & stall aisles)
  const dadoGeo = new THREE.BoxGeometry(0.62, 1.25, 0.62);
  const shaftGeo = new THREE.BoxGeometry(0.44, 4.75, 0.44);
  const capGeo = new THREE.BoxGeometry(0.68, 0.22, 0.68);
  sharedDisposables.push(dadoGeo, shaftGeo, capGeo);

  const colXs = [-30.8, -16.0, -2.25, 2.25, 16.0, 30.8];
  const colZs = [-15.8, -2.95, 8.85, 15.8];

  colXs.forEach((cx) => {
    colZs.forEach((cz) => {
      // Skip columns inside the middle-row stall bays at +/-16
      if ((Math.abs(cx) === 16.0) && (cz === -2.95 || cz === 8.85)) return;
      const colGroup = new THREE.Group();
      colGroup.position.set(cx, 0, cz);

      const dado = new THREE.Mesh(dadoGeo, materials.terracottaBase);
      dado.position.y = 0.625;
      dado.castShadow = true;
      dado.receiveShadow = true;
      colGroup.add(dado);

      const shaft = new THREE.Mesh(shaftGeo, materials.concreteColumn);
      shaft.position.y = 3.62;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      colGroup.add(shaft);

      const cap = new THREE.Mesh(capGeo, materials.roofTrussSteel);
      cap.position.y = 6.08;
      colGroup.add(cap);

      group.add(colGroup);
    });
  });

  // 3. Maxwell Pitched-Gable Roof Trusses & Translucent High Clerestory Canopy (covering 64m x 34m)
  const trussZPositions = [-15.8, -5.8, 5.8, 15.8];
  const tieBeamGeo = new THREE.BoxGeometry(63.2, 0.24, 0.24);
  const rafterGeo = new THREE.BoxGeometry(33.2, 0.18, 0.18);
  const purlinGeo = new THREE.BoxGeometry(0.14, 0.14, 34.4);
  sharedDisposables.push(tieBeamGeo, rafterGeo, purlinGeo);

  trussZPositions.forEach((tz) => {
    const tie = new THREE.Mesh(tieBeamGeo, materials.roofTrussSteel);
    tie.position.set(0, 6.18, tz);
    group.add(tie);

    const leftRafter = new THREE.Mesh(rafterGeo, materials.roofTrussSteel);
    leftRafter.position.set(-16.2, 7.6, tz);
    leftRafter.rotation.z = 0.085;
    group.add(leftRafter);

    const rightRafter = new THREE.Mesh(rafterGeo, materials.roofTrussSteel);
    rightRafter.position.set(16.2, 7.6, tz);
    rightRafter.rotation.z = -0.085;
    group.add(rightRafter);
  });

  [-30.5, -20.5, -10.5, -2.4, 2.4, 10.5, 20.5, 30.5].forEach((px) => {
    const purlin = new THREE.Mesh(purlinGeo, materials.roofTrussSteel);
    const lift = (31.5 - Math.abs(px)) * 0.085;
    purlin.position.set(px, 6.28 + lift, 0);
    group.add(purlin);
  });

  const sideCanopyGeo = new THREE.BoxGeometry(27.5, 0.09, 34.6);
  sharedDisposables.push(sideCanopyGeo);

  const westRoof = new THREE.Mesh(sideCanopyGeo, materials.roofMetal);
  westRoof.position.set(-18.2, 7.5, 0);
  westRoof.rotation.z = 0.085;
  westRoof.castShadow = true;
  westRoof.receiveShadow = true;
  group.add(westRoof);

  const eastRoof = new THREE.Mesh(sideCanopyGeo, materials.roofMetal);
  eastRoof.position.set(18.2, 7.5, 0);
  eastRoof.rotation.z = -0.085;
  eastRoof.castShadow = true;
  eastRoof.receiveShadow = true;
  group.add(eastRoof);

  // Elevated central pitched jack-roof ridge above the central cross-aisle
  const jackCapGeo = new THREE.BoxGeometry(10.8, 0.09, 34.0);
  const louverGeo = new THREE.BoxGeometry(0.08, 0.28, 33.2);
  sharedDisposables.push(jackCapGeo, louverGeo);

  const jackCap = new THREE.Mesh(jackCapGeo, materials.roofMetal);
  jackCap.position.set(0, 9.25, 0);
  jackCap.castShadow = true;
  group.add(jackCap);

  [-4.9, 4.9].forEach((lx) => {
    const louver = new THREE.Mesh(louverGeo, materials.louverTimber);
    louver.position.set(lx, 8.75, 0);
    group.add(louver);
  });

  // 4. Bottom-Left Architectural Toilet Block (exact floorplan match)
  const toiletGroup = new THREE.Group();
  toiletGroup.name = MAXWELL_TOILET_SPEC.id;
  toiletGroup.position.set(...MAXWELL_TOILET_SPEC.position);

  const tW = MAXWELL_TOILET_SPEC.width;
  const tD = MAXWELL_TOILET_SPEC.depth;
  const tBodyGeo = new THREE.BoxGeometry(tW, 2.8, tD);
  const tTrimGeo = new THREE.BoxGeometry(tW + 0.16, 0.22, tD + 0.16);
  const tMat = new THREE.MeshStandardMaterial({
    color: 0xd4d4d8,
    roughness: 0.72,
    metalness: 0.05,
  });
  const tRoofMat = new THREE.MeshStandardMaterial({
    color: 0x52525b,
    roughness: 0.65,
  });
  sharedDisposables.push(tBodyGeo, tTrimGeo, tMat, tRoofMat);

  const tBody = new THREE.Mesh(tBodyGeo, tMat);
  tBody.position.y = 1.4;
  tBody.castShadow = true;
  tBody.receiveShadow = true;
  toiletGroup.add(tBody);

  const tCap = new THREE.Mesh(tTrimGeo, tRoofMat);
  tCap.position.y = 2.86;
  toiletGroup.add(tCap);

  const tSignTex = createToiletSignTexture(8);
  const tSignMat = new THREE.MeshStandardMaterial({
    map: tSignTex,
    roughness: 0.4,
  });
  const tSignGeo = new THREE.PlaneGeometry(3.2, 1.0);
  sharedDisposables.push(tSignTex, tSignMat, tSignGeo);

  // North-facing sign (toward South Dining Aisle) + East-facing sign
  const tSignNorth = new THREE.Mesh(tSignGeo, tSignMat);
  tSignNorth.position.set(0, 2.15, -tD / 2 - 0.02);
  tSignNorth.rotation.y = Math.PI;
  toiletGroup.add(tSignNorth);

  const tSignEast = new THREE.Mesh(tSignGeo, tSignMat);
  tSignEast.position.set(tW / 2 + 0.02, 2.15, 0);
  tSignEast.rotation.y = Math.PI / 2;
  toiletGroup.add(tSignEast);

  const toiletElementData: HawkerElementData = {
    id: MAXWELL_TOILET_SPEC.id,
    name: MAXWELL_TOILET_SPEC.name,
    category: 'fixture',
    categoryLabel: 'Amenity Block',
    subtitle: 'Public Washrooms & Hand-Wash Basins',
    description:
      'Accessible male, female, and family restroom block located at the South-West corner next to #01-84 and #01-85.',
    zone: MAXWELL_TOILET_SPEC.zone,
    focusPosition: [MAXWELL_TOILET_SPEC.position[0] + 6.5, 4.5, MAXWELL_TOILET_SPEC.position[2] - 7.0],
    focusTarget: [MAXWELL_TOILET_SPEC.position[0], 1.4, MAXWELL_TOILET_SPEC.position[2]],
    boundsRadius: 4.1,
    accentColor: '#a1a1aa',
    specs: [
      { label: 'Facility', value: 'Public Toilets' },
      { label: 'Location', value: 'South-West Corner' },
      { label: 'Adjacent Units', value: '#01-84 & #01-85' },
      { label: 'Access', value: 'Step-Free Ground Level' },
    ],
  };

  const tProxyGeo = new THREE.BoxGeometry(tW + 0.2, 3.0, tD + 0.2);
  const tProxyMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
  });
  sharedDisposables.push(tProxyGeo, tProxyMat);
  const tProxy = new THREE.Mesh(tProxyGeo, tProxyMat);
  tProxy.position.y = 1.5;
  tProxy.layers.set(1);
  tProxy.userData.elementData = toiletElementData;
  toiletGroup.add(tProxy);
  proxyHitboxes.push(tProxy);

  group.add(toiletGroup);

  // 5. HVLS Industrial Ceiling Fans suspended over North & South Dining Corridors (6 fans)
  const downrodGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.35, 10);
  const hubGeo = new THREE.CylinderGeometry(0.24, 0.22, 0.24, 18);
  const bladeGeo = new THREE.BoxGeometry(1.9, 0.025, 0.24);
  sharedDisposables.push(downrodGeo, hubGeo, bladeGeo);

  const fanCoords: Array<[number, number, string]> = [
    [-20.5, -8.4, 'West Wing · North Dining Hall'],
    [-8.5, -8.4, 'West Centre · North Dining Hall'],
    [15.5, -8.4, 'East Wing · North Dining Hall'],
    [-20.5, 2.8, 'West Wing · South Dining Hall'],
    [-8.5, 2.8, 'West Centre · South Dining Hall'],
    [15.5, 2.8, 'East Wing · South Dining Hall'],
  ];

  fanCoords.forEach(([fx, fz, zoneLabel], idx) => {
    const fanAssembly = new THREE.Group();
    fanAssembly.position.set(fx, 7.55, fz);

    const rod = new THREE.Mesh(downrodGeo, materials.roofTrussSteel);
    rod.position.y = 0.45;
    fanAssembly.add(rod);

    const spinner = new THREE.Group();
    spinner.position.y = -0.22;
    spinner.rotation.y = idx * 0.7;

    const hub = new THREE.Mesh(hubGeo, materials.powderCoatDark);
    spinner.add(hub);

    for (let b = 0; b < 5; b++) {
      const ang = (b * Math.PI * 2) / 5;
      const bladePivot = new THREE.Group();
      bladePivot.rotation.y = ang;

      const blade = new THREE.Mesh(bladeGeo, materials.brushedAluminum);
      blade.position.set(1.1, 0, 0);
      blade.rotation.x = 0.14;
      blade.castShadow = true;
      bladePivot.add(blade);
      spinner.add(bladePivot);
    }

    fanAssembly.add(spinner);
    group.add(fanAssembly);
    ceilingFans.push(spinner);

    const fanData: HawkerElementData = {
      id: `ceiling-fan-${idx + 1}`,
      name: `HVLS Ventilation Fan #${idx + 1}`,
      category: 'fixture',
      categoryLabel: 'Pavilion Fixture',
      subtitle: '4.2m High-Volume Low-Speed Tropical Fan',
      description:
        'Anodized aluminum 5-blade HVLS overhead fan maintaining cross-breeze circulation above the dining corridor.',
      zone: zoneLabel,
      focusPosition: [fx + 4.2, 5.8, fz + 4.8],
      focusTarget: [fx, 7.2, fz],
      boundsRadius: 2.1,
      accentColor: '#94a3b8',
      specs: [
        { label: 'Diameter', value: '4.2 m' },
        { label: 'Blades', value: '5 Anodized Foil' },
        { label: 'Mount Height', value: '7.3 m' },
        { label: 'Zone', value: zoneLabel },
      ],
    };
    fanElementData.push(fanData);

    const proxyGeo = new THREE.CylinderGeometry(2.0, 2.0, 0.65, 12);
    const proxyMat = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
    });
    sharedDisposables.push(proxyGeo, proxyMat);
    const proxy = new THREE.Mesh(proxyGeo, proxyMat);
    proxy.position.y = -0.22;
    proxy.layers.set(1);
    proxy.userData.elementData = fanData;
    fanAssembly.add(proxy);
    proxyHitboxes.push(proxy);
  });

  // 6. Perimeter Tropical Planter Beds
  const potGeo = buildPlanterPotGeometry();
  const soilGeo = new THREE.CylinderGeometry(0.47, 0.45, 0.08, 16);
  const trunkGeo = new THREE.CylinderGeometry(0.055, 0.08, 1.55, 8);
  sharedDisposables.push(potGeo, soilGeo, trunkGeo);

  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.95 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b5344, roughness: 0.88 });
  sharedDisposables.push(soilMat, trunkMat);

  const planterCoords: Array<[number, number]> = [
    [-33.5, -16.0],
    [-33.5, 0],
    [-33.5, 16.0],
    [33.5, -16.0],
    [33.5, 0],
    [33.5, 16.0],
    [-16.0, 18.2],
    [16.0, 18.2],
    [-16.0, -18.2],
    [16.0, -18.2],
  ];

  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(0.24, 0.35, 0.05, 0.95);
  frondShape.quadraticCurveTo(-0.2, 0.4, 0, 0);
  const frondGeo = new THREE.ExtrudeGeometry(frondShape, {
    depth: 0.02,
    bevelEnabled: false,
  });
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  sharedDisposables.push(frondGeo, frondMat);

  const frondsPerPlanter = 8;
  const frondInstances = new THREE.InstancedMesh(
    frondGeo,
    frondMat,
    planterCoords.length * frondsPerPlanter
  );
  frondInstances.castShadow = true;

  const dummy = new THREE.Object3D();
  const palette = [
    new THREE.Color(0x2d6a4f),
    new THREE.Color(0x40916c),
    new THREE.Color(0x52b788),
    new THREE.Color(0x3a7d44),
  ];

  let frondIdx = 0;
  planterCoords.forEach(([px, pz], pIndex) => {
    const pot = new THREE.Mesh(potGeo, materials.terracottaBase);
    pot.position.set(px, -0.08, pz);
    pot.castShadow = true;
    pot.receiveShadow = true;
    group.add(pot);

    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.set(px, 0.44, pz);
    group.add(soil);

    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(px, 1.18, pz);
    trunk.rotation.z = ((pIndex % 3) - 1) * 0.06;
    group.add(trunk);

    for (let f = 0; f < frondsPerPlanter; f++) {
      const yaw = (f / frondsPerPlanter) * Math.PI * 2 + pIndex * 0.4;
      const tilt = 0.55 + (f % 3) * 0.26;
      const scale = 0.85 + ((pIndex + f) % 4) * 0.11;

      dummy.position.set(px, 1.88, pz);
      dummy.rotation.set(tilt, yaw, 0, 'YXZ');
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      frondInstances.setMatrixAt(frondIdx, dummy.matrix);
      frondInstances.setColorAt(frondIdx, palette[(pIndex + f) % palette.length]);
      frondIdx++;
    }
  });

  frondInstances.instanceMatrix.needsUpdate = true;
  if (frondInstances.instanceColor) frondInstances.instanceColor.needsUpdate = true;
  frondInstances.computeBoundingSphere();
  group.add(frondInstances);

  // 7. Heritage Entrance Bollard Lanterns (Kadayanallur St West Entrance & SE Maxwell Rd Entrance)
  const bollardPostGeo = new THREE.CylinderGeometry(0.06, 0.08, 1.25, 10);
  const bollardGlobeGeo = new THREE.SphereGeometry(0.14, 14, 12);
  const bollardCapGeo = new THREE.ConeGeometry(0.18, 0.1, 14);
  sharedDisposables.push(bollardPostGeo, bollardGlobeGeo, bollardCapGeo);

  const lanternMat = materials.emissiveLanternGlow;
  lanternMaterials.push(lanternMat);

  [
    [-32.6, -10.5],
    [-32.6, -6.2],
    [32.6, 0.5],
    [32.6, 5.2],
  ].forEach(([bx, bz]) => {
    const post = new THREE.Mesh(bollardPostGeo, materials.powderCoatDark);
    post.position.set(bx, 0.55, bz);
    post.castShadow = true;
    group.add(post);

    const globe = new THREE.Mesh(bollardGlobeGeo, lanternMat);
    globe.position.set(bx, 1.26, bz);
    group.add(globe);

    const cap = new THREE.Mesh(bollardCapGeo, materials.powderCoatDark);
    cap.position.set(bx, 1.4, bz);
    group.add(cap);
  });

  return { group, ceilingFans, lanternMaterials, fanElementData, toiletElementData };
}
