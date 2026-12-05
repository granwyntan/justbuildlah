import * as THREE from 'three';

export interface HawkerMaterialLibrary {
  terrazzoFloor: THREE.MeshStandardMaterial;
  outdoorPlaza: THREE.MeshStandardMaterial;
  roadAsphalt: THREE.MeshStandardMaterial;
  concreteColumn: THREE.MeshStandardMaterial;
  columnDadoTile: THREE.MeshStandardMaterial;
  roofMetal: THREE.MeshStandardMaterial;
  roofTrussSteel: THREE.MeshStandardMaterial;
  louverTimber: THREE.MeshStandardMaterial;
  stainlessSteel: THREE.MeshPhysicalMaterial;
  brushedAluminum: THREE.MeshPhysicalMaterial;
  powderCoatDark: THREE.MeshStandardMaterial;
  displayGlass: THREE.MeshPhysicalMaterial;
  terracottaBase: THREE.MeshStandardMaterial;
  mosaicBacksplash: THREE.MeshStandardMaterial;
  melamineCream: THREE.MeshStandardMaterial;
  melamineJade: THREE.MeshStandardMaterial;
  melamineOchre: THREE.MeshStandardMaterial;
  marbleTabletop: THREE.MeshStandardMaterial;
  woodCounter: THREE.MeshStandardMaterial;
  lampShadeWarm: THREE.MeshStandardMaterial;
  emissiveBulbWarm: THREE.MeshStandardMaterial;
  emissiveLanternGlow: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  contactShadowTexture: THREE.CanvasTexture;
  chairMaterials: Record<string, THREE.MeshStandardMaterial>;
  trayMaterials: Record<string, THREE.MeshStandardMaterial>;
  disposables: Array<{ dispose: () => void }>;
}

function register<T extends { dispose: () => void }>(
  list: Array<{ dispose: () => void }>,
  item: T
): T {
  list.push(item);
  return item;
}

function createTerrazzoTextures(maxAnisotropy: number) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  // Warm Singapore hawker centre ceramic tile base
  ctx.fillStyle = '#ddd6ca';
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#e6e6e6';
  bCtx.fillRect(0, 0, size, size);

  // Subtle tile-by-tile tonal variation (4x4 grid)
  const tileCount = 4;
  const tilePx = size / tileCount;
  for (let gx = 0; gx < tileCount; gx++) {
    for (let gy = 0; gy < tileCount; gy++) {
      const shade = 216 + ((gx * 7 + gy * 13) % 14) - 7;
      ctx.fillStyle = `rgb(${shade + 4}, ${shade - 2}, ${shade - 12})`;
      ctx.fillRect(gx * tilePx + 2, gy * tilePx + 2, tilePx - 4, tilePx - 4);
    }
  }

  // Terrazzo mineral speckles
  const chipColors = ['#a89f91', '#8d8173', '#c6beb1', '#6f675d', '#b88f68'];
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.2 + rand() * 3.2;
    ctx.fillStyle = chipColors[Math.floor(rand() * chipColors.length)];
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grout lines
  ctx.strokeStyle = '#9c9487';
  ctx.lineWidth = 4;
  bCtx.strokeStyle = '#404040';
  bCtx.lineWidth = 5;

  for (let i = 0; i <= tileCount; i++) {
    const p = i * tilePx;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(p, 0);
    bCtx.lineTo(p, size);
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, p);
    bCtx.lineTo(size, p);
    bCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(11, 11);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(11, 11);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createPlazaPaverTextures(maxAnisotropy: number) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#b9b2a4';
  ctx.fillRect(0, 0, size, size);

  const cols = 8;
  const rows = 8;
  const cw = size / cols;
  const ch = size / rows;
  let seed = 109;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const tone = 165 + Math.floor(rand() * 24);
      ctx.fillStyle = `rgb(${tone + 6}, ${tone}, ${tone - 10})`;
      ctx.fillRect(c * cw + offset + 2, r * ch + 2, cw - 4, ch - 4);
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(18, 18);
  map.anisotropy = maxAnisotropy;
  return map;
}

function createMosaicTileTexture(maxAnisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ece9e1';
  ctx.fillRect(0, 0, size, size);

  const cells = 8;
  const cell = size / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const alt = (x + y) % 5 === 0 ? '#d8e2dc' : '#f4f1ea';
      ctx.fillStyle = alt;
      ctx.fillRect(x * cell + 1.5, y * cell + 1.5, cell - 3, cell - 3);
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.anisotropy = maxAnisotropy;
  return map;
}

function createMelamineTexture(
  baseHex: string,
  speckleHex: string,
  maxAnisotropy: number
) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = speckleHex;
  let seed = baseHex.charCodeAt(1) * 97;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 320; i++) {
    ctx.globalAlpha = 0.28 + rand() * 0.35;
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 0.8 + rand() * 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;
  return map;
}

function createMarbleTexture(maxAnisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f2efe9';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(130, 126, 120, 0.28)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * 32);
    ctx.bezierCurveTo(
      size * 0.35,
      i * 32 + (i % 2 === 0 ? 22 : -22),
      size * 0.7,
      i * 32 + (i % 2 === 0 ? -18 : 18),
      size,
      i * 32 + 8
    );
    ctx.stroke();
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;
  return map;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(15, 14, 12, 0.62)');
  grad.addColorStop(0.55, 'rgba(15, 14, 12, 0.25)');
  grad.addColorStop(1, 'rgba(15, 14, 12, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createStallSignboardTexture(options: {
  unitCode: string;
  name: string;
  chineseOrSub: string;
  tagline: string;
  bgHex: string;
  accentHex: string;
  maxAnisotropy: number;
}): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Backplate
  ctx.fillStyle = options.bgHex;
  ctx.fillRect(0, 0, w, h);

  // Inner border frame
  ctx.strokeStyle = options.accentHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Unit badge box on left
  ctx.fillStyle = options.accentHex;
  ctx.fillRect(24, 24, 150, h - 48);

  ctx.fillStyle = '#18181b';
  ctx.font = '700 38px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(options.unitCode, 99, h / 2 - 14);

  ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('HAWKER', 99, h / 2 + 28);

  // Main stall title
  ctx.fillStyle = '#fafaf9';
  ctx.textAlign = 'left';
  ctx.font = '700 56px "Bricolage Grotesque", sans-serif';
  ctx.fillText(options.name, 204, 88, w - 236);

  // Sub-label / heritage script + dish tagline
  ctx.fillStyle = options.accentHex;
  ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(options.chineseOrSub, 204, 148, w - 236);

  ctx.fillStyle = '#d6d3d1';
  ctx.font = '500 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(options.tagline, 204, 198, w - 236);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = options.maxAnisotropy;
  return tex;
}

export function createMenuStripTexture(
  items: Array<{ name: string; price: string }>,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 1024;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1c1917';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 0, w, 10);

  const colWidth = w / Math.max(items.length, 1);
  items.forEach((item, idx) => {
    const cx = idx * colWidth + colWidth / 2;
    if (idx > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(idx * colWidth, 24);
      ctx.lineTo(idx * colWidth, h - 24);
      ctx.stroke();
    }

    ctx.fillStyle = '#fafaf9';
    ctx.textAlign = 'center';
    ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(item.name, cx, 78, colWidth - 32);

    ctx.fillStyle = accentHex;
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText(item.price, cx, 136, colWidth - 32);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTrayReturnSignTexture(
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 1024;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, w, h);

  // Left Halal green zone
  ctx.fillStyle = '#059669';
  ctx.fillRect(20, 20, 472, h - 40);

  // Right Non-Halal amber-red zone
  ctx.fillStyle = '#d97706';
  ctx.fillRect(532, 20, 472, h - 40);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 44px "Bricolage Grotesque", sans-serif';
  ctx.fillText('HALAL TRAY RETURN', 256, 104);
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('PULANGKAN DULANG HALAL', 256, 162);

  ctx.fillText('NON-HALAL RETURN', 768, 104);
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SORT CROCKERY & CUTLERY', 768, 162);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createHawkerMaterialLibrary(
  maxAnisotropy: number,
  isSoftwareGl: boolean
): HawkerMaterialLibrary {
  const disposables: Array<{ dispose: () => void }> = [];

  const terrazzo = createTerrazzoTextures(maxAnisotropy);
  register(disposables, terrazzo.map);
  register(disposables, terrazzo.bumpMap);

  const plazaMap = createPlazaPaverTextures(maxAnisotropy);
  register(disposables, plazaMap);

  const mosaicMap = createMosaicTileTexture(maxAnisotropy);
  register(disposables, mosaicMap);

  const creamMelamineMap = createMelamineTexture('#ede6d6', '#b8ad96', maxAnisotropy);
  const jadeMelamineMap = createMelamineTexture('#c9dfd6', '#7ba493', maxAnisotropy);
  const ochreMelamineMap = createMelamineTexture('#ebcf9e', '#b98f4f', maxAnisotropy);
  const marbleMap = createMarbleTexture(maxAnisotropy);
  const contactShadowTexture = createContactShadowTexture();

  [
    creamMelamineMap,
    jadeMelamineMap,
    ochreMelamineMap,
    marbleMap,
    contactShadowTexture,
  ].forEach((t) => register(disposables, t));

  const terrazzoFloor = register(
    disposables,
    new THREE.MeshStandardMaterial({
      map: terrazzo.map,
      bumpMap: terrazzo.bumpMap,
      bumpScale: 0.015,
      roughness: 0.72,
      metalness: 0.04,
    })
  );

  const outdoorPlaza = register(
    disposables,
    new THREE.MeshStandardMaterial({
      map: plazaMap,
      roughness: 0.88,
      metalness: 0.02,
    })
  );

  const roadAsphalt = register(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0x3f3f46,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const concreteColumn = register(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xe7e2d8,
      roughness: 0.84,
      metalness: 0.02,
    })
  );

  const columnDadoTile = register(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0x3d6b5e,
      roughness: 0.42,
      metalness: 0.05,
    })
  );

  const roofMetal = register(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.48,
      metalness: 0.62,
      side: THREE.DoubleSide,
    })
  );

  const roofTrussSteel = register(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0x27272a,
      roughness: 0.42,
      metalness: 0.75,
    })
  );

  const louverTimber = register(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0x7c5338,
      roughness: 0.68,
      metalness: 0.04,
    })
  );

  const stainlessSteel = register(
    disposables,
    new THREE.MeshPhysicalMaterial({
      color: 0xd4d4d8,
      metalness: 0.9,
      roughness: 0.24,
      anisotropy: 0.6,
    })
  );

  const brushedAluminum = register(
    disposables,
    new THREE.MeshPhysicalMaterial({
      color: 0xe4e4e7,
      metalness: 0.82,
      roughness: 0.3,
    })
  );

  const powderCoatDark = register(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0x27272a,
      metalness: 0.45,
      roughness: 0.52,
    })
  );

  const displayGlass = register(
    disposables,
    new THREE.MeshPhysicalMaterial({
      color: 0xeaf6f7,
      metalness: 0.0,
      roughness: 0.08,
      transmission: isSoftwareGl ? 0 : 0.78,
      transparent: true,
      opacity: isSoftwareGl ? 0.35 : 0.92,
      ior: 1.52,
      thickness: 0.08,
      clearcoat: 1.0,
      depthWrite: false,
    })
  );

  const terracottaBase = register(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0x9a4c32,
      roughness: 0.78,
      metalness: 0.04,
    })
  );

  const mosaicBacksplash = register(
    disposables,
    new THREE.MeshStandardMaterial({
      map: mosaicMap,
      roughness: 0.34,
      metalness: 0.05,
    })
  );

  const melamineCream = register(
    disposables,
    new THREE.MeshStandardMaterial({
      map: creamMelamineMap,
      roughness: 0.44,
      metalness: 0.04,
    })
  );

  const melamineJade = register(
    disposables,
    new THREE.MeshStandardMaterial({
      map: jadeMelamineMap,
      roughness: 0.44,
      metalness: 0.04,
    })
  );

  const melamineOchre = register(
    disposables,
    new THREE.MeshStandardMaterial({
      map: ochreMelamineMap,
      roughness: 0.44,
      metalness: 0.04,
    })
  );

  const marbleTabletop = register(
    disposables,
    new THREE.MeshStandardMaterial({
      map: marbleMap,
      roughness: 0.22,
      metalness: 0.06,
    })
  );

  const woodCounter = register(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0x8b5a34,
      roughness: 0.58,
      metalness: 0.04,
    })
  );

  const lampShadeWarm = register(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.36,
      metalness: 0.55,
      side: THREE.DoubleSide,
    })
  );

  const emissiveBulbWarm = register(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffb84d,
      emissiveIntensity: 1.6,
      roughness: 0.25,
    })
  );

  const emissiveLanternGlow = register(
    disposables,
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
      roughness: 0.45,
    })
  );

  const contactShadow = register(
    disposables,
    new THREE.MeshBasicMaterial({
      map: contactShadowTexture,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );

  const chairColorMap: Record<string, number> = {
    sienna: 0xb44c2e,
    jade: 0x2f7560,
    ochre: 0xd0922b,
    cream: 0xe3dccd,
    slate: 0x475569,
  };
  const chairMaterials: Record<string, THREE.MeshStandardMaterial> = {};
  Object.entries(chairColorMap).forEach(([key, hex]) => {
    chairMaterials[key] = register(
      disposables,
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.46,
        metalness: 0.06,
      })
    );
  });

  const trayColorMap: Record<string, number> = {
    halalGreen: 0x15803d,
    nonHalalAmber: 0xd97706,
    kopitiamBrown: 0x78350f,
    creamPlate: 0xf5f5f4,
    porcelainBlue: 0x1d4ed8,
  };
  const trayMaterials: Record<string, THREE.MeshStandardMaterial> = {};
  Object.entries(trayColorMap).forEach(([key, hex]) => {
    trayMaterials[key] = register(
      disposables,
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.35,
        metalness: 0.05,
      })
    );
  });

  return {
    terrazzoFloor,
    outdoorPlaza,
    roadAsphalt,
    concreteColumn,
    columnDadoTile,
    roofMetal,
    roofTrussSteel,
    louverTimber,
    stainlessSteel,
    brushedAluminum,
    powderCoatDark,
    displayGlass,
    terracottaBase,
    mosaicBacksplash,
    melamineCream,
    melamineJade,
    melamineOchre,
    marbleTabletop,
    woodCounter,
    lampShadeWarm,
    emissiveBulbWarm,
    emissiveLanternGlow,
    contactShadow,
    contactShadowTexture,
    chairMaterials,
    trayMaterials,
    disposables,
  };
}
