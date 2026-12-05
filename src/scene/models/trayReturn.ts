import * as THREE from 'three';
import {
  createTrayReturnSignTexture,
  HawkerMaterialLibrary,
} from '../materials';
import { HawkerElementData } from '../../types/hawker';

export interface TrayReturnSpec {
  id: string;
  name: string;
  zone: string;
  position: [number, number, number];
  rotationY: number;
}

export const TRAY_RETURN_SPECS: TrayReturnSpec[] = [
  {
    id: 'tray-return-south',
    name: 'South Cross-Aisle Tray Return',
    zone: 'Central South Cross-Aisle',
    position: [0, 0, 2.8],
    rotationY: -Math.PI / 2,
  },
  {
    id: 'tray-return-north',
    name: 'North Cross-Aisle Tray Return',
    zone: 'Central North Cross-Aisle',
    position: [0, 0, -8.4],
    rotationY: Math.PI / 2,
  },
];

function createFaucetGeometry(): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.24, 0),
    new THREE.Vector3(0, 0.31, 0.08),
    new THREE.Vector3(0, 0.25, 0.14),
  ]);
  return new THREE.TubeGeometry(curve, 14, 0.016, 8, false);
}

function createBasinGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.14, 0.02),
    new THREE.Vector2(0.22, 0.16),
    new THREE.Vector2(0.25, 0.16),
    new THREE.Vector2(0.25, 0.12),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

export function buildTrayReturnStation(
  spec: TrayReturnSpec,
  materials: HawkerMaterialLibrary,
  maxAnisotropy: number,
  sharedDisposables: Array<{ dispose: () => void }>,
  proxyHitboxes: THREE.Mesh[]
): { group: THREE.Group; elementData: HawkerElementData } {
  const group = new THREE.Group();
  group.name = spec.id;
  group.position.set(...spec.position);
  group.rotation.y = spec.rotationY;

  const stationW = 3.8;
  const stationD = 1.05;

  // 1. Floor Mat & Safety Zone Marking (polygonOffset prevents z-fighting)
  const matGeo = new THREE.BoxGeometry(stationW + 0.9, 0.02, stationD + 0.85);
  sharedDisposables.push(matGeo);
  const floorMat = new THREE.Mesh(matGeo, materials.powderCoatDark);
  floorMat.position.set(0.2, 0.01, 0.18);
  floorMat.receiveShadow = true;
  group.add(floorMat);

  // 2. Main Modular Stainless Carcass (Lower Cabinet + Waste Chute Bays)
  const baseBodyGeo = new THREE.BoxGeometry(stationW - 0.65, 0.96, stationD);
  sharedDisposables.push(baseBodyGeo);
  const baseBody = new THREE.Mesh(baseBodyGeo, materials.stainlessSteel);
  baseBody.position.set(-0.28, 0.5, 0);
  baseBody.castShadow = true;
  baseBody.receiveShadow = true;
  group.add(baseBody);

  // Louvered cabinet doors on front
  const doorGeo = new THREE.BoxGeometry(0.68, 0.66, 0.04);
  sharedDisposables.push(doorGeo);
  [-1.25, -0.48, 0.28, 0.95].forEach((dx, idx) => {
    const door = new THREE.Mesh(
      doorGeo,
      idx < 2 ? materials.trayMaterials.halalGreen : materials.trayMaterials.nonHalalAmber
    );
    door.position.set(dx, 0.45, stationD / 2 + 0.015);
    group.add(door);
  });

  // 3. Dual Color-Coded Tray Rack Frame & Tiered Slide Shelves
  const rackFrameGeo = new THREE.BoxGeometry(0.06, 1.08, stationD - 0.08);
  sharedDisposables.push(rackFrameGeo);
  [-1.82, -0.32, 1.18].forEach((rx) => {
    const post = new THREE.Mesh(rackFrameGeo, materials.brushedAluminum);
    post.position.set(rx, 1.5, 0);
    post.castShadow = true;
    group.add(post);
  });

  const shelfGeo = new THREE.BoxGeometry(1.44, 0.035, stationD - 0.14);
  sharedDisposables.push(shelfGeo);

  // 3 tiers per bay (Halal left, Non-Halal right)
  [1.12, 1.44, 1.76].forEach((sy) => {
    const halalShelf = new THREE.Mesh(shelfGeo, materials.stainlessSteel);
    halalShelf.position.set(-1.07, sy, 0);
    group.add(halalShelf);

    const nonHalalShelf = new THREE.Mesh(shelfGeo, materials.stainlessSteel);
    nonHalalShelf.position.set(0.43, sy, 0);
    group.add(nonHalalShelf);
  });

  // 4. Stacked Plastic Trays & Bowls on Shelves
  const trayGeo = new THREE.BoxGeometry(0.42, 0.025, 0.32);
  const bowlGeo = new THREE.CylinderGeometry(0.09, 0.06, 0.07, 14);
  sharedDisposables.push(trayGeo, bowlGeo);

  for (let tier = 0; tier < 3; tier++) {
    const ty = 1.155 + tier * 0.32;
    // Halal trays
    for (let s = 0; s < 3; s++) {
      const hTray = new THREE.Mesh(trayGeo, materials.trayMaterials.halalGreen);
      hTray.position.set(-1.35 + s * 0.5, ty + (s % 2) * 0.028, 0.05);
      hTray.castShadow = true;
      group.add(hTray);
    }
    // Non-Halal trays & bowls
    for (let s = 0; s < 3; s++) {
      const nTray = new THREE.Mesh(trayGeo, materials.trayMaterials.nonHalalAmber);
      nTray.position.set(0.15 + s * 0.5, ty, 0.05);
      nTray.castShadow = true;
      group.add(nTray);

      if (tier === 0) {
        const bowl = new THREE.Mesh(bowlGeo, materials.trayMaterials.creamPlate);
        bowl.position.set(0.15 + s * 0.5, ty + 0.05, 0.05);
        group.add(bowl);
      }
    }
  }

  // 5. Overhead Instructional Return Signboard (Halal / Non-Halal)
  const signTex = createTrayReturnSignTexture(maxAnisotropy);
  sharedDisposables.push(signTex);
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: 0xffffff,
    emissiveMap: signTex,
    emissiveIntensity: 0.32,
    roughness: 0.3,
  });
  sharedDisposables.push(signMat);

  const headerBoxGeo = new THREE.BoxGeometry(3.08, 0.56, 0.16);
  const headerFaceGeo = new THREE.PlaneGeometry(3.0, 0.5);
  sharedDisposables.push(headerBoxGeo, headerFaceGeo);

  const headerBox = new THREE.Mesh(headerBoxGeo, materials.powderCoatDark);
  headerBox.position.set(-0.32, 2.26, 0);
  headerBox.castShadow = true;
  group.add(headerBox);

  const frontSign = new THREE.Mesh(headerFaceGeo, signMat);
  frontSign.position.set(-0.32, 2.26, 0.085);
  group.add(frontSign);

  const backSign = new THREE.Mesh(headerFaceGeo, signMat);
  backSign.position.set(-0.32, 2.26, -0.085);
  backSign.rotation.y = Math.PI;
  group.add(backSign);

  // 6. Attached Hand-Washing Sink & Gooseneck Faucet on Right Side
  const sinkCabinetGeo = new THREE.BoxGeometry(0.68, 0.84, 0.72);
  const basinGeo = createBasinGeometry();
  const faucetGeo = createFaucetGeometry();
  const soapGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.16, 10);
  sharedDisposables.push(sinkCabinetGeo, basinGeo, faucetGeo, soapGeo);

  const sinkCabinet = new THREE.Mesh(sinkCabinetGeo, materials.brushedAluminum);
  sinkCabinet.position.set(1.62, 0.44, 0);
  sinkCabinet.castShadow = true;
  sinkCabinet.receiveShadow = true;
  group.add(sinkCabinet);

  const basin = new THREE.Mesh(basinGeo, materials.marbleTabletop);
  basin.position.set(1.62, 0.84, 0.04);
  group.add(basin);

  const faucet = new THREE.Mesh(faucetGeo, materials.stainlessSteel);
  faucet.position.set(1.62, 0.92, -0.18);
  group.add(faucet);

  const soap = new THREE.Mesh(soapGeo, materials.trayMaterials.halalGreen);
  soap.position.set(1.82, 0.94, -0.15);
  group.add(soap);

  // 7. Contact Shadow
  const shadowGeo = new THREE.PlaneGeometry(stationW + 1.2, stationD + 1.4);
  shadowGeo.rotateX(-Math.PI / 2);
  sharedDisposables.push(shadowGeo);
  const contactShadow = new THREE.Mesh(shadowGeo, materials.contactShadow);
  contactShadow.position.set(0.1, 0.012, 0);
  group.add(contactShadow);

  // Compute world focus coordinates
  group.updateMatrixWorld(true);
  const worldTarget = new THREE.Vector3(0, 1.2, 0).applyMatrix4(group.matrixWorld);
  const worldCamPos = new THREE.Vector3(1.6, 2.9, 5.2).applyMatrix4(group.matrixWorld);

  const elementData: HawkerElementData = {
    id: spec.id,
    name: spec.name,
    category: 'tray_return',
    categoryLabel: 'Tray Return Station',
    subtitle: 'Halal & Non-Halal Automated Sorting Bay',
    description:
      'Dual-compartment stainless steel tray return station with separate Halal and Non-Halal racks, crockery drop chutes, and an attached hand-washing basin.',
    zone: spec.zone,
    focusPosition: [worldCamPos.x, worldCamPos.y, worldCamPos.z],
    focusTarget: [worldTarget.x, worldTarget.y, worldTarget.z],
    boundsRadius: 2.3,
    accentColor: '#10b981',
    specs: [
      { label: 'Bays', value: 'Halal (Green) + Non-Halal (Amber)' },
      { label: 'Capacity', value: '180 Trays / 6 Tiers' },
      { label: 'Hygiene', value: 'Attached Hand-Wash Sink' },
      { label: 'Location', value: spec.zone },
    ],
  };

  // 8. Layer-1 Raycast Proxy Hitbox
  const proxyGeo = new THREE.BoxGeometry(stationW + 0.4, 2.6, stationD + 0.45);
  const proxyMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
  });
  sharedDisposables.push(proxyGeo, proxyMat);
  const proxy = new THREE.Mesh(proxyGeo, proxyMat);
  proxy.position.set(0.1, 1.3, 0);
  proxy.layers.set(1);
  proxy.userData.elementData = elementData;
  group.add(proxy);
  proxyHitboxes.push(proxy);

  return { group, elementData };
}
