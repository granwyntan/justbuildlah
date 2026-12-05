import * as THREE from 'three';
import { HawkerMaterialLibrary } from '../materials';
import { HawkerElementData } from '../../types/hawker';

export interface SelfOrderKioskSpec {
  id: string;
  name: string;
  zone: string;
  position: [number, number, number];
  rotationY: number;
}

export const SELF_ORDER_KIOSK_SPECS: SelfOrderKioskSpec[] = [
  {
    id: 'kiosk-west-kadayanallur',
    name: 'Self-Order Kiosk W-01',
    zone: 'Kadayanallur St West Entrance',
    position: [-30.4, 0, -8.4],
    rotationY: Math.PI / 2,
  },
  {
    id: 'kiosk-east-chinatown',
    name: 'Self-Order Kiosk E-02',
    zone: 'Maxwell Rd / Chinatown SE Entrance',
    position: [30.4, 0, 2.8],
    rotationY: -Math.PI / 2,
  },
  {
    id: 'kiosk-north-central',
    name: 'Self-Order Kiosk N-03',
    zone: 'Central North Concourse',
    position: [0, 0, -14.6],
    rotationY: 0,
  },
  {
    id: 'kiosk-south-central',
    name: 'Self-Order Kiosk S-04',
    zone: 'Central South Promenade',
    position: [0, 0, 14.2],
    rotationY: Math.PI,
  },
];

function createKioskScreenTexture(
  label: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fafaf9';
  ctx.fillRect(0, 0, w, h);

  // Header bar
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, w, 118);

  ctx.fillStyle = '#f59e0b';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('MAXWELL FOOD CENTRE · KIOSK', 28, 48);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 34px "Bricolage Grotesque", sans-serif';
  ctx.fillText(label, 28, 92);

  // Grid of 6 real Maxwell dish tiles
  const tiles = [
    { title: 'Tian Tian Rice', price: '$5.50', color: '#0f766e' },
    { title: 'Zhen Zhen Fish', price: '$4.50', color: '#064e3b' },
    { title: 'Oyster Cake', price: '$2.50', color: '#78350f' },
    { title: 'Jin Hua Bee Hoon', price: '$6.50', color: '#1e3a8a' },
    { title: 'Danlao Egg Bowl', price: '$7.00', color: '#b45309' },
    { title: '1950s Kopi Set', price: '$3.80', color: '#065f46' },
  ];

  const pad = 24;
  const gap = 16;
  const cardW = (w - pad * 2 - gap) / 2;
  const cardH = 148;

  tiles.forEach((tile, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = pad + col * (cardW + gap);
    const y = 142 + row * (cardH + gap);

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#d6d3d1';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, cardW, cardH);
    ctx.strokeRect(x, y, cardW, cardH);

    ctx.fillStyle = tile.color;
    ctx.fillRect(x, y, cardW, 56);

    ctx.fillStyle = '#18181b';
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(tile.title, x + 14, y + 92);

    ctx.fillStyle = '#b45309';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(tile.price, x + 14, y + 128);
  });

  // Payment footer strip
  ctx.fillStyle = '#18181b';
  ctx.fillRect(24, 650, w - 48, 86);
  ctx.fillStyle = '#34d399';
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('TAP TO ORDER & PAY', 44, 688);
  ctx.fillStyle = '#d6d3d1';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('SGQR · NETS · VISA · ALIPAY · WECHAT', 44, 718);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildSelfOrderKiosk(
  spec: SelfOrderKioskSpec,
  materials: HawkerMaterialLibrary,
  maxAnisotropy: number,
  sharedDisposables: Array<{ dispose: () => void }>,
  proxyHitboxes: THREE.Mesh[]
): { group: THREE.Group; elementData: HawkerElementData } {
  const group = new THREE.Group();
  group.name = spec.id;
  group.position.set(...spec.position);
  group.rotation.y = spec.rotationY;

  // 1. Weighted Beveled Steel Floor Plinth
  const plinthGeo = new THREE.BoxGeometry(0.76, 0.08, 0.64);
  sharedDisposables.push(plinthGeo);
  const plinth = new THREE.Mesh(plinthGeo, materials.powderCoatDark);
  plinth.position.set(0, 0.04, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // 2. Brushed Steel Pedestal Column
  const spineGeo = new THREE.BoxGeometry(0.46, 1.24, 0.22);
  sharedDisposables.push(spineGeo);
  const spine = new THREE.Mesh(spineGeo, materials.stainlessSteel);
  spine.position.set(0, 0.68, -0.06);
  spine.castShadow = true;
  spine.receiveShadow = true;
  group.add(spine);

  // 3. Angled Touchscreen Chassis + Illuminated Menu Canvas
  const screenChassisGeo = new THREE.BoxGeometry(0.58, 0.86, 0.08);
  sharedDisposables.push(screenChassisGeo);
  const screenChassis = new THREE.Mesh(screenChassisGeo, materials.powderCoatDark);
  screenChassis.position.set(0, 1.44, 0.03);
  screenChassis.rotation.x = -0.18;
  screenChassis.castShadow = true;
  group.add(screenChassis);

  const screenTex = createKioskScreenTexture(spec.name.slice(-5), maxAnisotropy);
  sharedDisposables.push(screenTex);
  const screenMat = new THREE.MeshStandardMaterial({
    map: screenTex,
    emissive: 0xffffff,
    emissiveMap: screenTex,
    emissiveIntensity: 0.48,
    roughness: 0.2,
    metalness: 0.05,
  });
  sharedDisposables.push(screenMat);

  const screenFaceGeo = new THREE.PlaneGeometry(0.5, 0.76);
  sharedDisposables.push(screenFaceGeo);
  const screenFace = new THREE.Mesh(screenFaceGeo, screenMat);
  screenFace.position.set(0, 1.44, 0.072);
  screenFace.rotation.x = -0.18;
  group.add(screenFace);

  // 4. Side-Mounted Payment Terminal Pod (NETS / PayWave / SGQR Reader)
  const podBracketGeo = new THREE.BoxGeometry(0.16, 0.04, 0.14);
  const podBodyGeo = new THREE.BoxGeometry(0.13, 0.2, 0.07);
  const nfcPadGeo = new THREE.PlaneGeometry(0.1, 0.09);
  sharedDisposables.push(podBracketGeo, podBodyGeo, nfcPadGeo);

  const podBracket = new THREE.Mesh(podBracketGeo, materials.brushedAluminum);
  podBracket.position.set(0.32, 1.06, 0.05);
  group.add(podBracket);

  const podBody = new THREE.Mesh(podBodyGeo, materials.powderCoatDark);
  podBody.position.set(0.36, 1.13, 0.09);
  podBody.rotation.x = -0.42;
  podBody.castShadow = true;
  group.add(podBody);

  const nfcPad = new THREE.Mesh(nfcPadGeo, materials.trayMaterials.halalGreen);
  nfcPad.position.set(0.36, 1.15, 0.13);
  nfcPad.rotation.x = -0.42;
  group.add(nfcPad);

  // 5. Thermal Receipt & Queue Ticket Printer Slot
  const printerGeo = new THREE.BoxGeometry(0.24, 0.12, 0.18);
  const ticketPaperGeo = new THREE.PlaneGeometry(0.08, 0.09);
  sharedDisposables.push(printerGeo, ticketPaperGeo);

  const printer = new THREE.Mesh(printerGeo, materials.brushedAluminum);
  printer.position.set(-0.14, 0.96, 0.11);
  group.add(printer);

  const ticketPaper = new THREE.Mesh(ticketPaperGeo, materials.trayMaterials.creamPlate);
  ticketPaper.position.set(-0.14, 0.93, 0.21);
  ticketPaper.rotation.x = -0.7;
  group.add(ticketPaper);

  // 6. Overhead Illuminated Header Fin
  const finGeo = new THREE.BoxGeometry(0.48, 0.12, 0.05);
  sharedDisposables.push(finGeo);
  const headerFin = new THREE.Mesh(finGeo, materials.trayMaterials.nonHalalAmber);
  headerFin.position.set(0, 1.94, 0.0);
  group.add(headerFin);

  // 7. Contact Shadow
  const shadowGeo = new THREE.PlaneGeometry(1.15, 1.05);
  shadowGeo.rotateX(-Math.PI / 2);
  sharedDisposables.push(shadowGeo);
  const shadow = new THREE.Mesh(shadowGeo, materials.contactShadow);
  shadow.position.y = 0.014;
  group.add(shadow);

  // World focus coordinates
  group.updateMatrixWorld(true);
  const worldTarget = new THREE.Vector3(0, 1.15, 0).applyMatrix4(group.matrixWorld);
  const worldCamPos = new THREE.Vector3(0.4, 1.85, 2.55).applyMatrix4(group.matrixWorld);

  const elementData: HawkerElementData = {
    id: spec.id,
    name: spec.name,
    category: 'kiosk',
    categoryLabel: 'Self-Order Kiosk',
    subtitle: 'Touchscreen Ordering · NETS, SGQR, Cards & Wallets',
    description:
      'Floor-standing self-service ordering kiosk positioned along the hawker side aisle, equipped with contactless NFC/NETS terminal, SGQR scanner, and thermal queue-ticket printer.',
    zone: spec.zone,
    focusPosition: [worldCamPos.x, worldCamPos.y, worldCamPos.z],
    focusTarget: [worldTarget.x, worldTarget.y, worldTarget.z],
    boundsRadius: 0.78,
    accentColor: '#38bdf8',
    specs: [
      { label: 'Location', value: spec.zone },
      { label: 'Payments', value: 'SGQR · NETS · Cards · E-Wallets' },
      { label: 'Ticket Feed', value: 'Thermal 80mm Queue Printer' },
      { label: 'Sync', value: 'Live Multi-Device Kitchen Queue' },
    ],
  };

  // Layer-1 Raycast Proxy Hitbox
  const proxyGeo = new THREE.BoxGeometry(0.95, 2.08, 0.78);
  const proxyMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
  });
  sharedDisposables.push(proxyGeo, proxyMat);
  const proxy = new THREE.Mesh(proxyGeo, proxyMat);
  proxy.position.set(0, 1.04, 0.02);
  proxy.layers.set(1);
  proxy.userData.elementData = elementData;
  group.add(proxy);
  proxyHitboxes.push(proxy);

  return { group, elementData };
}
