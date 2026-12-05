import * as THREE from 'three';
import {
  createMenuStripTexture,
  createStallSignboardTexture,
  HawkerMaterialLibrary,
} from '../materials';
import {
  MAXWELL_EMPTY_UNITS,
  STALL_CATALOG,
  StallSeedMeta,
} from '../../data/hawkerCatalog';
import { MaxwellUnitSlot } from '../../data/maxwellLayout';
import { HawkerElementData, StallMenuItem } from '../../types/hawker';

export interface StallSpec extends StallSeedMeta {
  menuItems: StallMenuItem[];
}

export const HAWKER_STALL_SPECS: StallSpec[] = STALL_CATALOG.map((entry) => ({
  ...entry.stall,
  menuItems: entry.dishes.slice(0, 3),
}));

function createLampShadeGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.025, 0.16),
    new THREE.Vector2(0.055, 0.13),
    new THREE.Vector2(0.13, 0.05),
    new THREE.Vector2(0.17, 0.0),
    new THREE.Vector2(0.15, 0.0),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

function createWokGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.015),
    new THREE.Vector2(0.21, 0.08),
    new THREE.Vector2(0.24, 0.14),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

function createPotGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.14, 0.0),
    new THREE.Vector2(0.15, 0.2),
    new THREE.Vector2(0.165, 0.22),
    new THREE.Vector2(0.135, 0.22),
  ];
  return new THREE.LatheGeometry(pts, 16);
}

export interface StallInstanceHandles {
  group: THREE.Group;
  elementData: HawkerElementData;
  lamps: THREE.MeshStandardMaterial[];
  signMat: THREE.MeshStandardMaterial;
  menuMat: THREE.MeshStandardMaterial;
  proxy: THREE.Mesh;
  spec: StallSpec;
}

export function buildHawkerStall(
  spec: StallSpec,
  materials: HawkerMaterialLibrary,
  maxAnisotropy: number,
  sharedDisposables: Array<{ dispose: () => void }>,
  proxyHitboxes: THREE.Mesh[]
): StallInstanceHandles {
  const group = new THREE.Group();
  group.name = spec.id;
  group.position.set(...spec.position);
  group.rotation.y = spec.rotationY;

  const widthScale = spec.widthScale ?? 1;
  const stallWidth = 2.28 * widthScale;
  const stallDepth = 1.94;

  // 1. Base Plinth & Recessed Kickplate
  const kickGeo = new THREE.BoxGeometry(stallWidth - 0.1, 0.1, stallDepth - 0.12);
  sharedDisposables.push(kickGeo);
  const kickMesh = new THREE.Mesh(kickGeo, materials.powderCoatDark);
  kickMesh.position.set(0, 0.05, -0.02);
  kickMesh.castShadow = true;
  kickMesh.receiveShadow = true;
  group.add(kickMesh);

  // Lower tiled front counter body
  const counterBodyGeo = new THREE.BoxGeometry(stallWidth, 0.86, 0.52);
  sharedDisposables.push(counterBodyGeo);
  const counterBody = new THREE.Mesh(counterBodyGeo, materials.terracottaBase);
  counterBody.position.set(0, 0.48, 0.65);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  group.add(counterBody);

  // Stainless steel pass-through countertop
  const counterTopGeo = new THREE.BoxGeometry(stallWidth + 0.08, 0.06, 0.64);
  sharedDisposables.push(counterTopGeo);
  const counterTop = new THREE.Mesh(counterTopGeo, materials.stainlessSteel);
  counterTop.position.set(0, 0.94, 0.65);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  group.add(counterTop);

  // 2. Back Preparation Wall & Side Partitions
  const backWallGeo = new THREE.BoxGeometry(stallWidth, 2.7, 0.14);
  sharedDisposables.push(backWallGeo);
  const backWall = new THREE.Mesh(backWallGeo, materials.mosaicBacksplash);
  backWall.position.set(0, 1.35, -0.88);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  const sideWallGeo = new THREE.BoxGeometry(0.1, 2.35, stallDepth - 0.2);
  sharedDisposables.push(sideWallGeo);
  [-1, 1].forEach((side) => {
    const wall = new THREE.Mesh(sideWallGeo, materials.concreteColumn);
    wall.position.set(side * (stallWidth / 2 - 0.05), 1.175, -0.08);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
  });

  // 3. Back Prep Bench & Cooking Vessels
  const backBenchGeo = new THREE.BoxGeometry(stallWidth - 0.24, 0.82, 0.52);
  sharedDisposables.push(backBenchGeo);
  const backBench = new THREE.Mesh(backBenchGeo, materials.stainlessSteel);
  backBench.position.set(0, 0.41, -0.54);
  backBench.receiveShadow = true;
  group.add(backBench);

  const wokGeo = createWokGeometry();
  const potGeo = createPotGeometry();
  sharedDisposables.push(wokGeo, potGeo);

  const leftCooker = new THREE.Mesh(
    spec.displayPropType === 'wok' || spec.displayPropType === 'satay' ? wokGeo : potGeo,
    materials.powderCoatDark
  );
  leftCooker.position.set(-0.46, 0.82, -0.52);
  group.add(leftCooker);

  const rightPot = new THREE.Mesh(potGeo, materials.stainlessSteel);
  rightPot.position.set(0.46, 0.82, -0.52);
  group.add(rightPot);

  // 4. Compact Exhaust Hood
  const hoodGeo = new THREE.BoxGeometry(stallWidth - 0.35, 0.32, 0.62);
  sharedDisposables.push(hoodGeo);
  const exhaustHood = new THREE.Mesh(hoodGeo, materials.stainlessSteel);
  exhaustHood.position.set(0, 2.12, -0.46);
  group.add(exhaustHood);

  // 5. Glass Display Showcase on Front Counter
  const caseWidth = 0.96;
  const caseHeight = 0.48;
  const caseDepth = 0.4;
  const frameGeo = new THREE.BoxGeometry(caseWidth + 0.03, 0.03, caseDepth + 0.03);
  sharedDisposables.push(frameGeo);

  const caseBase = new THREE.Mesh(frameGeo, materials.brushedAluminum);
  caseBase.position.set(-0.45, 0.99, 0.65);
  group.add(caseBase);

  const caseTop = new THREE.Mesh(frameGeo, materials.brushedAluminum);
  caseTop.position.set(-0.45, 0.99 + caseHeight, 0.65);
  group.add(caseTop);

  const glassGeo = new THREE.BoxGeometry(caseWidth, caseHeight - 0.03, caseDepth);
  sharedDisposables.push(glassGeo);
  const glassMesh = new THREE.Mesh(glassGeo, materials.displayGlass);
  glassMesh.position.set(-0.45, 0.99 + caseHeight / 2, 0.65);
  glassMesh.renderOrder = 3;
  group.add(glassMesh);

  // Culinary props
  const bowlGeo = new THREE.CylinderGeometry(0.08, 0.055, 0.07, 12);
  sharedDisposables.push(bowlGeo);
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.accentHex),
    roughness: 0.42,
    metalness: 0.1,
  });
  sharedDisposables.push(accentMat);

  for (let i = 0; i < 2; i++) {
    const propBowl = new THREE.Mesh(
      bowlGeo,
      i === 0 ? accentMat : materials.trayMaterials.creamPlate
    );
    propBowl.position.set(-0.68 + i * 0.42, 1.05, 0.65);
    group.add(propBowl);
  }

  // 6. Overhead Illuminated Acrylic Signboard (CanvasTexture)
  const signTex = createStallSignboardTexture({
    unitCode: spec.unitCode,
    name: spec.name,
    chineseOrSub: spec.subLabel,
    tagline: spec.tagline,
    bgHex: spec.bgHex,
    accentHex: spec.accentHex,
    maxAnisotropy,
  });
  sharedDisposables.push(signTex);

  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: signTex,
    emissiveIntensity: 0.48,
    roughness: 0.3,
    metalness: 0.05,
  });
  sharedDisposables.push(signMat);

  const signBoxGeo = new THREE.BoxGeometry(stallWidth - 0.08, 0.56, 0.14);
  sharedDisposables.push(signBoxGeo);
  const signHousing = new THREE.Mesh(signBoxGeo, materials.powderCoatDark);
  signHousing.position.set(0, 2.48, 0.84);
  signHousing.castShadow = true;
  group.add(signHousing);

  const signFaceGeo = new THREE.PlaneGeometry(stallWidth - 0.14, 0.5);
  sharedDisposables.push(signFaceGeo);
  const signFace = new THREE.Mesh(signFaceGeo, signMat);
  signFace.position.set(0, 2.48, 0.915);
  group.add(signFace);

  // 7. Menu Price Strip
  const menuTex = createMenuStripTexture(spec.menuItems, spec.accentHex, maxAnisotropy);
  sharedDisposables.push(menuTex);
  const menuMat = new THREE.MeshStandardMaterial({
    map: menuTex,
    emissive: 0xffffff,
    emissiveMap: menuTex,
    emissiveIntensity: 0.28,
    roughness: 0.35,
  });
  sharedDisposables.push(menuMat);

  const menuGeo = new THREE.PlaneGeometry(stallWidth - 0.24, 0.28);
  sharedDisposables.push(menuGeo);
  const menuBoard = new THREE.Mesh(menuGeo, menuMat);
  menuBoard.position.set(0, 2.02, 0.87);
  group.add(menuBoard);

  // 8. Hanging Pendant Lamp
  const shadeGeo = createLampShadeGeometry();
  const cordGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.36, 6);
  const bulbGeo = new THREE.SphereGeometry(0.04, 8, 8);
  sharedDisposables.push(shadeGeo, cordGeo, bulbGeo);

  const lamps: THREE.MeshStandardMaterial[] = [signMat, menuMat];
  [-0.55, 0.55].forEach((lx) => {
    const cord = new THREE.Mesh(cordGeo, materials.powderCoatDark);
    cord.position.set(lx, 2.22, 0.68);
    group.add(cord);

    const shade = new THREE.Mesh(shadeGeo, materials.lampShadeWarm);
    shade.position.set(lx, 1.94, 0.68);
    group.add(shade);

    const bulb = new THREE.Mesh(bulbGeo, materials.emissiveBulbWarm);
    bulb.position.set(lx, 1.96, 0.68);
    group.add(bulb);
  });

  // World focus coordinates along facing vector
  const localTarget = new THREE.Vector3(0, 1.45, 0.25);
  const localCamOffset = new THREE.Vector3(0, 2.65, 5.4);
  group.updateMatrixWorld(true);
  const worldTarget = localTarget.clone().applyMatrix4(group.matrixWorld);
  const worldCamPos = localCamOffset.clone().applyMatrix4(group.matrixWorld);

  const elementData: HawkerElementData = {
    id: spec.id,
    name: spec.name,
    category: 'stall',
    categoryLabel: 'Verified Maxwell Stall',
    unitCode: spec.unitCode,
    occupied: true,
    rating: spec.rating,
    reviewCount: spec.reviewCount,
    accolades: spec.accolades,
    subtitle: spec.subLabel,
    description: spec.description,
    zone: spec.zone,
    focusPosition: [worldCamPos.x, worldCamPos.y, worldCamPos.z],
    focusTarget: [worldTarget.x, worldTarget.y, worldTarget.z],
    boundsRadius: 1.55 * widthScale,
    accentColor: spec.accentHex,
    specs: [
      { label: 'Unit', value: spec.unitCode },
      { label: 'Google Rating', value: `${spec.rating.toFixed(1)}★ (${spec.reviewCount})` },
      { label: 'Cuisine', value: spec.cuisineType },
      { label: 'Location', value: spec.zone },
    ],
    menuItems: spec.menuItems,
  };

  const proxyGeo = new THREE.BoxGeometry(stallWidth + 0.1, 2.85, stallDepth + 0.18);
  const proxyMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
  });
  sharedDisposables.push(proxyGeo, proxyMat);
  const proxy = new THREE.Mesh(proxyGeo, proxyMat);
  proxy.position.set(0, 1.425, 0);
  proxy.layers.set(1);
  proxy.userData.elementData = elementData;
  group.add(proxy);
  proxyHitboxes.push(proxy);

  return { group, elementData, lamps, signMat, menuMat, proxy, spec };
}

// Lightweight shared geometry & muted neutral grey materials for all unlisted Maxwell booths
export interface EmptyGreySharedAssets {
  bodyGeo: THREE.BoxGeometry;
  shutterGeo: THREE.BoxGeometry;
  headerGeo: THREE.BoxGeometry;
  sillGeo: THREE.BoxGeometry;
  doubleBodyGeo: THREE.BoxGeometry;
  doubleShutterGeo: THREE.BoxGeometry;
  doubleHeaderGeo: THREE.BoxGeometry;
  doubleSillGeo: THREE.BoxGeometry;
  proxyGeo: THREE.BoxGeometry;
  doubleProxyGeo: THREE.BoxGeometry;
  shellMat: THREE.MeshStandardMaterial;
  shutterMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  proxyMat: THREE.MeshBasicMaterial;
}

export function createEmptyGreySharedAssets(
  sharedDisposables: Array<{ dispose: () => void }>
): EmptyGreySharedAssets {
  const w1 = 2.28;
  const w2 = 2.28 * 2 + 0.16;
  const d = 1.94;

  const bodyGeo = new THREE.BoxGeometry(w1, 2.6, d);
  const shutterGeo = new THREE.BoxGeometry(w1 - 0.18, 1.75, 0.08);
  const headerGeo = new THREE.BoxGeometry(w1 - 0.08, 0.42, 0.1);
  const sillGeo = new THREE.BoxGeometry(w1 + 0.04, 0.08, 0.46);

  const doubleBodyGeo = new THREE.BoxGeometry(w2, 2.6, d);
  const doubleShutterGeo = new THREE.BoxGeometry(w2 - 0.18, 1.75, 0.08);
  const doubleHeaderGeo = new THREE.BoxGeometry(w2 - 0.08, 0.42, 0.1);
  const doubleSillGeo = new THREE.BoxGeometry(w2 + 0.04, 0.08, 0.46);

  const proxyGeo = new THREE.BoxGeometry(w1 + 0.08, 2.65, d + 0.12);
  const doubleProxyGeo = new THREE.BoxGeometry(w2 + 0.08, 2.65, d + 0.12);

  const shellMat = new THREE.MeshStandardMaterial({
    color: 0x52525b,
    roughness: 0.78,
    metalness: 0.08,
  });
  const shutterMat = new THREE.MeshStandardMaterial({
    color: 0x71717a,
    roughness: 0.56,
    metalness: 0.35,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x3f3f46,
    roughness: 0.65,
    metalness: 0.2,
  });
  const proxyMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
  });

  sharedDisposables.push(
    bodyGeo,
    shutterGeo,
    headerGeo,
    sillGeo,
    doubleBodyGeo,
    doubleShutterGeo,
    doubleHeaderGeo,
    doubleSillGeo,
    proxyGeo,
    doubleProxyGeo,
    shellMat,
    shutterMat,
    trimMat,
    proxyMat
  );

  return {
    bodyGeo,
    shutterGeo,
    headerGeo,
    sillGeo,
    doubleBodyGeo,
    doubleShutterGeo,
    doubleHeaderGeo,
    doubleSillGeo,
    proxyGeo,
    doubleProxyGeo,
    shellMat,
    shutterMat,
    trimMat,
    proxyMat,
  };
}

export function buildEmptyGreyStall(
  slot: MaxwellUnitSlot,
  assets: EmptyGreySharedAssets,
  proxyHitboxes: THREE.Mesh[]
): { group: THREE.Group; elementData: HawkerElementData } {
  const group = new THREE.Group();
  group.name = slot.id;
  group.position.set(...slot.position);
  group.rotation.y = slot.rotationY;

  const isDouble = slot.widthScale >= 2;
  const body = new THREE.Mesh(
    isDouble ? assets.doubleBodyGeo : assets.bodyGeo,
    assets.shellMat
  );
  body.position.set(0, 1.3, -0.05);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Pulled-down grey roller shutter facing aisle (+Z in local coords)
  const shutter = new THREE.Mesh(
    isDouble ? assets.doubleShutterGeo : assets.shutterGeo,
    assets.shutterMat
  );
  shutter.position.set(0, 0.92, 0.91);
  group.add(shutter);

  // Dark grey signboard housing (unlit)
  const header = new THREE.Mesh(
    isDouble ? assets.doubleHeaderGeo : assets.headerGeo,
    assets.trimMat
  );
  header.position.set(0, 2.34, 0.92);
  group.add(header);

  // Closed counter ledge
  const sill = new THREE.Mesh(
    isDouble ? assets.doubleSillGeo : assets.sillGeo,
    assets.trimMat
  );
  sill.position.set(0, 0.86, 0.78);
  group.add(sill);

  group.updateMatrixWorld(true);
  const worldTarget = new THREE.Vector3(0, 1.35, 0).applyMatrix4(group.matrixWorld);
  const worldCamPos = new THREE.Vector3(0, 2.6, 5.2).applyMatrix4(group.matrixWorld);

  const elementData: HawkerElementData = {
    id: slot.id,
    name: `${slot.unitCode} · Unlisted / Empty Stall`,
    category: 'stall',
    categoryLabel: 'Unlisted Unit (Empty Grey Booth)',
    unitCode: slot.unitCode,
    occupied: false,
    subtitle: 'Shuttered / Unlisted Maxwell Unit',
    description:
      'Floorplan stall unit currently unlisted or closed for this session; rendered as an empty grey shuttered booth.',
    zone: slot.zone,
    focusPosition: [worldCamPos.x, worldCamPos.y, worldCamPos.z],
    focusTarget: [worldTarget.x, worldTarget.y, worldTarget.z],
    boundsRadius: 1.45 * slot.widthScale,
    accentColor: '#71717a',
    specs: [
      { label: 'Unit', value: slot.unitCode },
      { label: 'Status', value: 'Unlisted / Empty Booth' },
      { label: 'Row', value: slot.rowLabel },
      { label: 'Wing', value: `${slot.wing} Wing` },
    ],
  };

  const proxy = new THREE.Mesh(
    isDouble ? assets.doubleProxyGeo : assets.proxyGeo,
    assets.proxyMat
  );
  proxy.position.set(0, 1.325, 0);
  proxy.layers.set(1);
  proxy.userData.elementData = elementData;
  group.add(proxy);
  proxyHitboxes.push(proxy);

  return { group, elementData };
}

export function buildAllEmptyGreyStalls(
  sharedDisposables: Array<{ dispose: () => void }>,
  proxyHitboxes: THREE.Mesh[]
): Array<{ group: THREE.Group; elementData: HawkerElementData }> {
  const assets = createEmptyGreySharedAssets(sharedDisposables);
  return MAXWELL_EMPTY_UNITS.map((slot) =>
    buildEmptyGreyStall(slot, assets, proxyHitboxes)
  );
}

export function updateStallVisualSpec(
  handle: StallInstanceHandles,
  nextSpec: StallSpec,
  maxAnisotropy: number,
  sharedDisposables: Array<{ dispose: () => void }>
): HawkerElementData {
  handle.spec = nextSpec;

  const oldSignTex = handle.signMat.map;
  const nextSignTex = createStallSignboardTexture({
    unitCode: nextSpec.unitCode,
    name: nextSpec.name,
    chineseOrSub: nextSpec.subLabel,
    tagline: nextSpec.tagline,
    bgHex: nextSpec.bgHex,
    accentHex: nextSpec.accentHex,
    maxAnisotropy,
  });
  sharedDisposables.push(nextSignTex);
  handle.signMat.map = nextSignTex;
  handle.signMat.emissiveMap = nextSignTex;
  handle.signMat.needsUpdate = true;
  if (oldSignTex) oldSignTex.dispose();

  const oldMenuTex = handle.menuMat.map;
  const nextMenuTex = createMenuStripTexture(
    nextSpec.menuItems,
    nextSpec.accentHex,
    maxAnisotropy
  );
  sharedDisposables.push(nextMenuTex);
  handle.menuMat.map = nextMenuTex;
  handle.menuMat.emissiveMap = nextMenuTex;
  handle.menuMat.needsUpdate = true;
  if (oldMenuTex) oldMenuTex.dispose();

  const updated: HawkerElementData = {
    ...handle.elementData,
    name: nextSpec.name,
    unitCode: nextSpec.unitCode,
    rating: nextSpec.rating,
    reviewCount: nextSpec.reviewCount,
    accolades: nextSpec.accolades,
    subtitle: nextSpec.subLabel,
    description: nextSpec.description,
    zone: nextSpec.zone,
    accentColor: nextSpec.accentHex,
    specs: [
      { label: 'Unit', value: nextSpec.unitCode },
      { label: 'Google Rating', value: `${nextSpec.rating.toFixed(1)}★ (${nextSpec.reviewCount})` },
      { label: 'Cuisine', value: nextSpec.cuisineType },
      { label: 'Location', value: nextSpec.zone },
    ],
    menuItems: nextSpec.menuItems,
  };

  handle.elementData = updated;
  handle.proxy.userData.elementData = updated;
  return updated;
}
