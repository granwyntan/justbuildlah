import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CAMERA_PRESETS,
  CameraFrustumTelemetry,
  CameraPresetId,
  HawkerElementData,
  HeatmapPoint,
  InteractionMode,
  LightingMood,
  PerspectiveMode,
} from '../types/hawker';
import { createHawkerMaterialLibrary, HawkerMaterialLibrary } from './materials';
import {
  buildAllEmptyGreyStalls,
  buildHawkerStall,
  HAWKER_STALL_SPECS,
  StallInstanceHandles,
  StallSpec,
  updateStallVisualSpec,
} from './models/stalls';
import { StallCatalogEntry } from '../data/hawkerCatalog';
import { buildTableAndChairs, TABLE_PLACEMENTS } from './models/furniture';
import { buildTrayReturnStation, TRAY_RETURN_SPECS } from './models/trayReturn';
import { buildSelfOrderKiosk, SELF_ORDER_KIOSK_SPECS } from './models/kiosks';
import { buildHawkerArchitecture } from './models/architecture';

// Pre-allocated scratch math helpers (Zero GC in render loop)
const _desiredCamPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _zoomVec = new THREE.Vector3();
const _scratchColorA = new THREE.Color();
const _scratchColorB = new THREE.Color();
const _ndcCorner = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _panDelta = new THREE.Vector3();
const _fpForward = new THREE.Vector3();
const _fpRight = new THREE.Vector3();
const _fpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _queueDummy = new THREE.Object3D();
const _queueColor = new THREE.Color();
const MAX_QUEUE_DOTS = 320;

const NDC_CORNERS: ReadonlyArray<[number, number]> = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

const MORNING_SKY = new THREE.Color(0xdbe7ec);
const MORNING_KEY = new THREE.Color(0xfff1d6);
const MORNING_HEMI_SKY = new THREE.Color(0xc7e2ff);
const MORNING_HEMI_GROUND = new THREE.Color(0x9b866e);

const EVENING_SKY = new THREE.Color(0x162032);
const EVENING_KEY = new THREE.Color(0x93c5fd);
const EVENING_HEMI_SKY = new THREE.Color(0x334155);
const EVENING_HEMI_GROUND = new THREE.Color(0x27201a);

export interface SceneCallbacks {
  onSelectElement: (el: HawkerElementData | null) => void;
  onHoverElement: (el: HawkerElementData | null) => void;
  onElementsReady: (elements: HawkerElementData[]) => void;
  onFrustumChange?: (telemetry: CameraFrustumTelemetry) => void;
  onContextStatusChange?: (lost: boolean) => void;
}

export class HawkerSceneController {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;

  private materials: HawkerMaterialLibrary;
  private maxAniso = 1;
  private disposables: Array<{ dispose: () => void }> = [];
  private proxyHitboxes: THREE.Mesh[] = [];
  private elementsById = new Map<string, HawkerElementData>();
  private allElements: HawkerElementData[] = [];
  private stallHandles = new Map<string, StallInstanceHandles>();
  private currentStallSpecs: StallSpec[] = HAWKER_STALL_SPECS;
  private lastQueueCounts: Record<string, number> = {};

  private ceilingFans: THREE.Group[] = [];
  private stallSignMaterials: THREE.MeshStandardMaterial[] = [];
  private lanternMaterials: THREE.MeshStandardMaterial[] = [];

  private keyLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private interiorWarmLights: THREE.PointLight[] = [];

  private selectionRingGroup: THREE.Group;
  private hoverRingMesh: THREE.Mesh;

  private heatmapCanvas: HTMLCanvasElement;
  private heatmapCtx: CanvasRenderingContext2D;
  private heatmapTexture: THREE.CanvasTexture;
  private heatmapPlane: THREE.Mesh;

  private queueHeadMesh!: THREE.InstancedMesh;
  private queueBaseMesh!: THREE.InstancedMesh;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private pointerDownClient = { x: 0, y: 0 };
  private lastDragClient = { x: 0, y: 0 };
  private isFpDragging = false;
  private lastHoverRaycast = 0;

  private selectedElement: HawkerElementData | null = null;
  private hoveredElement: HawkerElementData | null = null;

  private perspectiveMode: PerspectiveMode = 'aerial';
  private fpYaw = 0;
  private fpPitch = 0;
  private activeKeys = new Set<string>();

  private isTransitioning = false;
  private isPaused = false;
  private lightingMood: LightingMood = 'morning';
  private moodBlend = 0;

  private lastFrustumEmitTime = 0;
  private lastCamX = Number.NaN;
  private lastCamZ = Number.NaN;
  private lastTargetX = Number.NaN;
  private lastTargetZ = Number.NaN;

  private clock = new THREE.Clock();
  private frameId = 0;
  private isDisposed = false;
  private resizeObserver: ResizeObserver;

  private boundPointerDown: (e: PointerEvent) => void;
  private boundPointerUp: (e: PointerEvent) => void;
  private boundPointerMove: (e: PointerEvent) => void;
  private boundKeyDown: (e: KeyboardEvent) => void;
  private boundKeyUp: (e: KeyboardEvent) => void;
  private boundContextLost: (e: Event) => void;
  private boundContextRestored: () => void;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = MORNING_SKY.clone();
    this.scene.fog = new THREE.FogExp2(MORNING_SKY.getHex(), 0.011);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.disposables.push(envTex);
    pmremGenerator.dispose();

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.15, 220);
    const initialPreset = CAMERA_PRESETS[0];
    this.camera.position.set(...initialPreset.position);
    _desiredCamPos.copy(this.camera.position);
    _desiredTarget.set(...initialPreset.target);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...initialPreset.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.065;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = false;
    this.controls.panSpeed = 0.95;
    this.controls.zoomSpeed = 1.05;
    this.controls.rotateSpeed = 0.8;
    this.controls.minDistance = 3.2;
    this.controls.maxDistance = 72;
    this.controls.minPolarAngle = 0.14;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.isTransitioning = false;
    });

    this.hemiLight = new THREE.HemisphereLight(
      MORNING_HEMI_SKY.getHex(),
      MORNING_HEMI_GROUND.getHex(),
      0.95
    );
    this.hemiLight.position.set(0, 28, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(MORNING_KEY.getHex(), 2.15);
    this.keyLight.position.set(24, 34, 22);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 96;
    const d = 36;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0xdbeafe, 0.55);
    this.fillLight.position.set(-24, 18, -18);
    this.scene.add(this.fillLight);

    [
      [-15, -8],
      [15, -8],
      [-15, 3],
      [15, 3],
    ].forEach(([px, pz]) => {
      const pLight = new THREE.PointLight(0xffb454, 0.75, 28, 1.4);
      pLight.position.set(px, 5.4, pz);
      this.scene.add(pLight);
      this.interiorWarmLights.push(pLight);
    });

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.maxAniso = maxAniso;
    this.materials = createHawkerMaterialLibrary(maxAniso, this.isSoftwareGl);

    this.buildSceneContents(maxAniso);

    // 3D Floor Heatmap Overlay covering 64m x 34m Maxwell hall slab
    this.heatmapCanvas = document.createElement('canvas');
    this.heatmapCanvas.width = 512;
    this.heatmapCanvas.height = 256;
    this.heatmapCtx = this.heatmapCanvas.getContext('2d')!;
    this.heatmapTexture = new THREE.CanvasTexture(this.heatmapCanvas);
    this.heatmapTexture.colorSpace = THREE.SRGBColorSpace;
    const heatmapGeo = new THREE.PlaneGeometry(63.6, 33.6);
    heatmapGeo.rotateX(-Math.PI / 2);
    const heatmapMat = new THREE.MeshBasicMaterial({
      map: this.heatmapTexture,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.disposables.push(this.heatmapTexture, heatmapGeo, heatmapMat);
    this.heatmapPlane = new THREE.Mesh(heatmapGeo, heatmapMat);
    this.heatmapPlane.position.y = 0.022;
    this.heatmapPlane.renderOrder = 2;
    this.scene.add(this.heatmapPlane);

    const { selectionGroup, hoverMesh } = this.createHighlightMarkers();
    this.selectionRingGroup = selectionGroup;
    this.hoverRingMesh = hoverMesh;
    this.scene.add(this.selectionRingGroup);
    this.scene.add(this.hoverRingMesh);

    this.createQueueDotMeshes();

    this.raycaster.layers.set(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.boundPointerDown = this.onPointerDown.bind(this);
    this.boundPointerUp = this.onPointerUp.bind(this);
    this.boundPointerMove = this.onPointerMove.bind(this);
    this.boundKeyDown = this.onKeyDown.bind(this);
    this.boundKeyUp = this.onKeyUp.bind(this);
    this.boundContextLost = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextStatusChange?.(true);
    };
    this.boundContextRestored = () => {
      this.callbacks.onContextStatusChange?.(false);
    };

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.boundPointerDown);
    dom.addEventListener('pointerup', this.boundPointerUp);
    dom.addEventListener('pointermove', this.boundPointerMove);
    dom.addEventListener('webglcontextlost', this.boundContextLost);
    dom.addEventListener('webglcontextrestored', this.boundContextRestored);
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.callbacks.onElementsReady(this.allElements);
    this.emitFrustumTelemetry(true);

    this.tick();
  }

  private buildSceneContents(maxAniso: number) {
    const arch = buildHawkerArchitecture(
      this.materials,
      this.disposables,
      this.proxyHitboxes
    );
    this.scene.add(arch.group);
    this.ceilingFans = arch.ceilingFans;
    this.lanternMaterials = arch.lanternMaterials;
    this.registerElement(arch.toiletElementData);
    arch.fanElementData.forEach((el) => this.registerElement(el));

    HAWKER_STALL_SPECS.forEach((spec) => {
      const handle = buildHawkerStall(
        spec,
        this.materials,
        maxAniso,
        this.disposables,
        this.proxyHitboxes
      );
      this.scene.add(handle.group);
      this.stallHandles.set(spec.id, handle);
      this.stallSignMaterials.push(...handle.lamps);
      this.registerElement(handle.elementData);
    });

    buildAllEmptyGreyStalls(this.disposables, this.proxyHitboxes).forEach(
      ({ group, elementData }) => {
        this.scene.add(group);
        this.registerElement(elementData);
      }
    );

    TABLE_PLACEMENTS.forEach((placement) => {
      const { group, elementDataList } = buildTableAndChairs(
        placement,
        this.materials,
        this.disposables,
        this.proxyHitboxes
      );
      this.scene.add(group);
      elementDataList.forEach((el) => this.registerElement(el));
    });

    TRAY_RETURN_SPECS.forEach((spec) => {
      const { group, elementData } = buildTrayReturnStation(
        spec,
        this.materials,
        maxAniso,
        this.disposables,
        this.proxyHitboxes
      );
      this.scene.add(group);
      this.registerElement(elementData);
    });

    SELF_ORDER_KIOSK_SPECS.forEach((spec) => {
      const { group, elementData } = buildSelfOrderKiosk(
        spec,
        this.materials,
        maxAniso,
        this.disposables,
        this.proxyHitboxes
      );
      this.scene.add(group);
      this.registerElement(elementData);
    });
  }

  private registerElement(el: HawkerElementData) {
    this.elementsById.set(el.id, el);
    this.allElements.push(el);
  }

  private createHighlightMarkers() {
    const selectionGroup = new THREE.Group();
    selectionGroup.visible = false;

    const ringGeo = new THREE.RingGeometry(0.82, 1.0, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const innerDiscGeo = new THREE.CircleGeometry(0.82, 48);
    innerDiscGeo.rotateX(-Math.PI / 2);
    const innerDiscMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.disposables.push(ringGeo, ringMat, innerDiscGeo, innerDiscMat);

    const outerRing = new THREE.Mesh(ringGeo, ringMat);
    const innerDisc = new THREE.Mesh(innerDiscGeo, innerDiscMat);
    selectionGroup.add(outerRing, innerDisc);

    const hoverGeo = new THREE.RingGeometry(0.88, 0.99, 40);
    hoverGeo.rotateX(-Math.PI / 2);
    const hoverMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    this.disposables.push(hoverGeo, hoverMat);
    const hoverMesh = new THREE.Mesh(hoverGeo, hoverMat);
    hoverMesh.visible = false;

    return { selectionGroup, hoverMesh };
  }

  private createQueueDotMeshes() {
    const headGeo = new THREE.SphereGeometry(0.14, 16, 12);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.1,
      emissive: 0x18181b,
      emissiveIntensity: 0.25,
    });
    const baseGeo = new THREE.CylinderGeometry(0.2, 0.22, 0.04, 16);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.15,
    });
    this.disposables.push(headGeo, headMat, baseGeo, baseMat);

    this.queueHeadMesh = new THREE.InstancedMesh(headGeo, headMat, MAX_QUEUE_DOTS);
    this.queueHeadMesh.count = 0;
    this.queueHeadMesh.frustumCulled = false;
    this.queueHeadMesh.castShadow = true;

    this.queueBaseMesh = new THREE.InstancedMesh(baseGeo, baseMat, MAX_QUEUE_DOTS);
    this.queueBaseMesh.count = 0;
    this.queueBaseMesh.frustumCulled = false;
    this.queueBaseMesh.receiveShadow = true;

    this.scene.add(this.queueHeadMesh, this.queueBaseMesh);
  }

  public updateCentreCatalog(catalog: StallCatalogEntry[]) {
    if (!catalog || catalog.length === 0) return;
    const nextSpecs: StallSpec[] = catalog.map((entry) => ({
      ...entry.stall,
      menuItems: entry.dishes.slice(0, 3),
    }));
    this.currentStallSpecs = nextSpecs;

    nextSpecs.forEach((spec) => {
      const handle = this.stallHandles.get(spec.id);
      if (!handle) return;
      const updated = updateStallVisualSpec(
        handle,
        spec,
        this.maxAniso,
        this.disposables
      );
      this.elementsById.set(updated.id, updated);
      const listIdx = this.allElements.findIndex((el) => el.id === updated.id);
      if (listIdx !== -1) {
        this.allElements[listIdx] = updated;
      }
      if (this.selectedElement?.id === updated.id) {
        this.selectedElement = updated;
        this.callbacks.onSelectElement(updated);
      }
    });

    this.callbacks.onElementsReady([...this.allElements]);
    this.updateQueueDots(this.lastQueueCounts);
  }

  public updateQueueDots(queueCountsByStall: Record<string, number>) {
    this.lastQueueCounts = queueCountsByStall;
    if (!this.queueHeadMesh || !this.queueBaseMesh) return;
    let idx = 0;

    for (const stall of this.currentStallSpecs) {
      const count = Math.min(10, Math.max(0, queueCountsByStall[stall.id] ?? 0));
      const dirX = Math.sin(stall.rotationY);
      const dirZ = Math.cos(stall.rotationY);
      const perpX = dirZ;
      const perpZ = -dirX;
      const startX = stall.position[0] + dirX * 1.45;
      const startZ = stall.position[2] + dirZ * 1.45;

      if (count >= 6) _queueColor.setHex(0xf87171);
      else if (count >= 3) _queueColor.setHex(0xfbbf24);
      else _queueColor.setHex(0x34d399);

      for (let i = 0; i < count; i++) {
        if (idx >= MAX_QUEUE_DOTS) break;
        const row = Math.floor(i / 5);
        const col = i % 5;
        const lateral = (row === 0 ? -0.26 : 0.28) + (col % 2 === 0 ? 0.03 : -0.03);
        const forward = col * 0.44;
        const px = startX + dirX * forward + perpX * lateral;
        const pz = startZ + dirZ * forward + perpZ * lateral;

        _queueDummy.position.set(px, 1.38, pz);
        _queueDummy.scale.setScalar(1);
        _queueDummy.updateMatrix();
        this.queueHeadMesh.setMatrixAt(idx, _queueDummy.matrix);
        this.queueHeadMesh.setColorAt(idx, _queueColor);

        _queueDummy.position.set(px, 0.03, pz);
        _queueDummy.scale.setScalar(1);
        _queueDummy.updateMatrix();
        this.queueBaseMesh.setMatrixAt(idx, _queueDummy.matrix);
        this.queueBaseMesh.setColorAt(idx, _queueColor);

        idx++;
      }
    }

    this.queueHeadMesh.count = idx;
    this.queueHeadMesh.instanceMatrix.needsUpdate = true;
    if (this.queueHeadMesh.instanceColor) {
      this.queueHeadMesh.instanceColor.needsUpdate = true;
    }

    this.queueBaseMesh.count = idx;
    this.queueBaseMesh.instanceMatrix.needsUpdate = true;
    if (this.queueBaseMesh.instanceColor) {
      this.queueBaseMesh.instanceColor.needsUpdate = true;
    }
  }

  public setPerspectiveMode(
    mode: PerspectiveMode,
    stallId?: string,
    diningChoice?: 'takeaway' | string
  ) {
    this.perspectiveMode = mode;
    this.isTransitioning = false;

    if (mode === 'aerial') {
      this.controls.enabled = true;
      const preset = CAMERA_PRESETS[0];
      _desiredCamPos.set(...preset.position);
      _desiredTarget.set(...preset.target);
      this.isTransitioning = true;
      return;
    }

    // 1st-Person Perspectives disable OrbitControls and use drag-look + WASD/Arrows
    this.controls.enabled = false;

    if (mode === 'owner') {
      const stall =
        this.currentStallSpecs.find((s) => s.id === stallId) ??
        this.currentStallSpecs[0];
      const dirX = Math.sin(stall.rotationY);
      const dirZ = Math.cos(stall.rotationY);
      const eyeX = stall.position[0] + dirX * 0.25;
      const eyeZ = stall.position[2] + dirZ * 0.25;
      this.camera.position.set(eyeX, 1.62, eyeZ);
      this.fpYaw = Math.atan2(-dirX, -dirZ);
      this.fpPitch = -0.05;
    } else if (mode === 'diner') {
      const matchedTable =
        diningChoice && diningChoice !== 'takeaway'
          ? TABLE_PLACEMENTS.find(
              (t) =>
                t.id === diningChoice ||
                t.label.replace('Table ', '').replace('Communal Table ', '') === diningChoice
            )
          : undefined;

      if (matchedTable) {
        const seatX = matchedTable.position[0];
        const seatZ = matchedTable.position[2] + 0.95;
        this.camera.position.set(seatX, 1.24, seatZ);
        this.fpYaw = 0;
        this.fpPitch = -0.06;
      } else {
        // Takeaway / ordering promenade beside Kadayanallur West Kiosk
        this.camera.position.set(-28.6, 1.58, -8.4);
        this.fpYaw = -Math.PI / 2;
        this.fpPitch = -0.04;
      }
    } else if (mode === 'manager') {
      this.camera.position.set(0, 2.25, 14.5);
      this.fpYaw = 0;
      this.fpPitch = -0.08;
    }

    this.applyFirstPersonOrientation();
    this.emitFrustumTelemetry(true);
  }

  private applyFirstPersonOrientation() {
    _fpEuler.set(this.fpPitch, this.fpYaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(_fpEuler);
    _fpForward.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    this.controls.target
      .copy(this.camera.position)
      .addScaledVector(_fpForward, 4.0);
  }

  public moveFirstPersonStep(forwardAmount: number, strafeAmount: number) {
    if (this.perspectiveMode === 'aerial') return;
    _fpForward.set(0, 0, -1).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.fpYaw);
    _fpRight.set(1, 0, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.fpYaw);
    this.camera.position.addScaledVector(_fpForward, forwardAmount);
    this.camera.position.addScaledVector(_fpRight, strafeAmount);
    this.clampFirstPersonBounds();
    this.applyFirstPersonOrientation();
  }

  private clampFirstPersonBounds() {
    this.camera.position.x = THREE.MathUtils.clamp(this.camera.position.x, -34, 34);
    this.camera.position.z = THREE.MathUtils.clamp(this.camera.position.z, -18.5, 18.5);
    const minY = 1.18;
    const maxY = this.perspectiveMode === 'manager' ? 5.6 : 2.1;
    this.camera.position.y = THREE.MathUtils.clamp(this.camera.position.y, minY, maxY);
  }

  public updateHeatmapOverlay(points: HeatmapPoint[], visible: boolean) {
    this.heatmapPlane.visible = visible;
    if (!visible) return;

    const w = this.heatmapCanvas.width;
    const h = this.heatmapCanvas.height;
    const ctx = this.heatmapCtx;
    ctx.clearRect(0, 0, w, h);

    for (const pt of points) {
      const px = ((pt.x + 31.8) / 63.6) * w;
      const py = ((pt.z + 16.8) / 33.6) * h;
      const pr = (pt.radius / 63.6) * w * 1.45;

      const grad = ctx.createRadialGradient(px, py, 0, px, py, pr);
      if (pt.intensity >= 0.72) {
        grad.addColorStop(0, `rgba(239, 68, 68, ${0.55 * pt.intensity})`);
        grad.addColorStop(0.5, `rgba(245, 158, 11, ${0.34 * pt.intensity})`);
        grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      } else if (pt.intensity >= 0.42) {
        grad.addColorStop(0, `rgba(245, 158, 11, ${0.46 * pt.intensity})`);
        grad.addColorStop(0.55, `rgba(234, 179, 8, ${0.24 * pt.intensity})`);
        grad.addColorStop(1, 'rgba(234, 179, 8, 0)');
      } else {
        grad.addColorStop(0, `rgba(20, 184, 166, ${0.38 * pt.intensity})`);
        grad.addColorStop(0.6, `rgba(14, 165, 233, ${0.15 * pt.intensity})`);
        grad.addColorStop(1, 'rgba(14, 165, 233, 0)');
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }

    this.heatmapTexture.needsUpdate = true;
  }

  private emitFrustumTelemetry(force = false) {
    if (!this.callbacks.onFrustumChange) return;
    const now = performance.now();
    const cx = this.camera.position.x;
    const cz = this.camera.position.z;
    const tx = this.controls.target.x;
    const tz = this.controls.target.z;

    const moved =
      Math.abs(cx - this.lastCamX) > 0.03 ||
      Math.abs(cz - this.lastCamZ) > 0.03 ||
      Math.abs(tx - this.lastTargetX) > 0.03 ||
      Math.abs(tz - this.lastTargetZ) > 0.03;

    if (!force && (!moved || now - this.lastFrustumEmitTime < 45)) {
      return;
    }

    this.lastFrustumEmitTime = now;
    this.lastCamX = cx;
    this.lastCamZ = cz;
    this.lastTargetX = tx;
    this.lastTargetZ = tz;

    this.camera.updateMatrixWorld();
    const frustumPolygon: Array<[number, number]> = [];
    const camY = Math.max(this.camera.position.y, 0.4);

    for (let i = 0; i < NDC_CORNERS.length; i++) {
      const [nx, ny] = NDC_CORNERS[i];
      _ndcCorner.set(nx, ny, 0.5).unproject(this.camera);
      _rayDir.copy(_ndcCorner).sub(this.camera.position).normalize();

      if (_rayDir.y < -0.04) {
        const t = Math.min(camY / -_rayDir.y, 40);
        frustumPolygon.push([cx + _rayDir.x * t, cz + _rayDir.z * t]);
      } else {
        const t = this.perspectiveMode === 'aerial' ? 36 : 16;
        frustumPolygon.push([cx + _rayDir.x * t, cz + _rayDir.z * t]);
      }
    }

    this.callbacks.onFrustumChange({
      camX: cx,
      camZ: cz,
      targetX: tx,
      targetZ: tz,
      frustumPolygon,
    });
  }

  public panToWorld(worldX: number, worldZ: number) {
    const clampedX = THREE.MathUtils.clamp(worldX, -32, 32);
    const clampedZ = THREE.MathUtils.clamp(worldZ, -17, 17);

    if (this.perspectiveMode !== 'aerial') {
      this.camera.position.x = clampedX;
      this.camera.position.z = clampedZ;
      this.applyFirstPersonOrientation();
      return;
    }

    _panDelta.set(
      clampedX - this.controls.target.x,
      0,
      clampedZ - this.controls.target.z
    );
    _desiredTarget.copy(this.controls.target).add(_panDelta);
    _desiredCamPos.copy(this.camera.position).add(_panDelta);
    this.isTransitioning = true;
  }

  public setPaused(paused: boolean) {
    if (this.isPaused === paused) return;
    this.isPaused = paused;
    if (!paused && !this.isDisposed) {
      this.clock.getDelta();
      this.tick();
    }
  }

  private updateMarkerPlacement(
    targetObj: THREE.Object3D,
    el: HawkerElementData | null
  ) {
    if (!el) {
      targetObj.visible = false;
      return;
    }
    targetObj.visible = true;
    const isCeiling = el.category === 'fixture';
    const y = isCeiling ? el.focusTarget[1] - 0.1 : 0.03;
    targetObj.position.set(el.focusTarget[0], y, el.focusTarget[2]);
    targetObj.scale.setScalar(el.boundsRadius);
  }

  private updatePointerNdc(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private pickElementAtPointer(e: PointerEvent): HawkerElementData | null {
    this.updatePointerNdc(e);
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.proxyHitboxes, false);
    if (hits.length === 0) return null;
    const data = hits[0].object.userData.elementData as HawkerElementData | undefined;
    return data ?? null;
  }

  private onKeyDown(e: KeyboardEvent) {
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      e.target instanceof HTMLSelectElement
    ) {
      return;
    }
    this.activeKeys.add(e.code);
  }

  private onKeyUp(e: KeyboardEvent) {
    this.activeKeys.delete(e.code);
  }

  private onPointerDown(e: PointerEvent) {
    this.pointerDownClient.x = e.clientX;
    this.pointerDownClient.y = e.clientY;
    this.lastDragClient.x = e.clientX;
    this.lastDragClient.y = e.clientY;
    if (this.perspectiveMode !== 'aerial' && e.button === 0) {
      this.isFpDragging = true;
    }
  }

  private onPointerUp(e: PointerEvent) {
    this.isFpDragging = false;
    if (e.button !== 0) return;
    const dx = e.clientX - this.pointerDownClient.x;
    const dy = e.clientY - this.pointerDownClient.y;
    if (Math.hypot(dx, dy) > 6) return;

    const hit = this.pickElementAtPointer(e);
    this.selectElement(hit);
  }

  private onPointerMove(e: PointerEvent) {
    if (this.perspectiveMode !== 'aerial' && this.isFpDragging) {
      const dx = e.clientX - this.lastDragClient.x;
      const dy = e.clientY - this.lastDragClient.y;
      this.lastDragClient.x = e.clientX;
      this.lastDragClient.y = e.clientY;
      this.fpYaw -= dx * 0.0042;
      this.fpPitch = THREE.MathUtils.clamp(
        this.fpPitch - dy * 0.0036,
        -0.78,
        0.65
      );
      this.applyFirstPersonOrientation();
      return;
    }

    const now = performance.now();
    if (now - this.lastHoverRaycast < 32) return;
    this.lastHoverRaycast = now;

    const hit = this.pickElementAtPointer(e);
    if (hit?.id !== this.hoveredElement?.id) {
      this.hoveredElement = hit;
      this.renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
      this.updateMarkerPlacement(
        this.hoverRingMesh,
        hit && hit.id !== this.selectedElement?.id ? hit : null
      );
      this.callbacks.onHoverElement(hit);
    }
  }

  public selectElement(el: HawkerElementData | null, focusCamera = false) {
    this.selectedElement = el;
    this.updateMarkerPlacement(this.selectionRingGroup, el);

    if (el) {
      const col = new THREE.Color(el.accentColor);
      this.selectionRingGroup.children.forEach((child) => {
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshBasicMaterial) {
          child.material.color.copy(col);
        }
      });
    }

    if (this.hoveredElement && this.hoveredElement.id === el?.id) {
      this.hoverRingMesh.visible = false;
    }

    this.callbacks.onSelectElement(el);

    if (el && focusCamera) {
      this.focusOnElement(el);
    }
  }

  public selectElementById(id: string, focusCamera = true) {
    const el = this.elementsById.get(id) ?? null;
    this.selectElement(el, focusCamera);
  }

  public focusOnElement(el: HawkerElementData) {
    if (this.perspectiveMode !== 'aerial') {
      // Turn 1st-person gaze smoothly toward element
      const dx = el.focusTarget[0] - this.camera.position.x;
      const dz = el.focusTarget[2] - this.camera.position.z;
      this.fpYaw = Math.atan2(-dx, -dz);
      this.applyFirstPersonOrientation();
      return;
    }
    _desiredCamPos.set(...el.focusPosition);
    _desiredTarget.set(...el.focusTarget);
    this.isTransitioning = true;
  }

  public setCameraPreset(presetId: CameraPresetId) {
    if (this.perspectiveMode !== 'aerial') {
      this.perspectiveMode = 'aerial';
      this.controls.enabled = true;
    }
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    _desiredCamPos.set(...preset.position);
    _desiredTarget.set(...preset.target);
    this.isTransitioning = true;
  }

  public setInteractionMode(mode: InteractionMode) {
    if (mode === 'pan') {
      this.controls.mouseButtons = {
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE,
      };
      this.controls.touches = {
        ONE: THREE.TOUCH.PAN,
        TWO: THREE.TOUCH.DOLLY_ROTATE,
      };
    } else {
      this.controls.mouseButtons = {
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      };
      this.controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      };
    }
  }

  public zoomStep(direction: 'in' | 'out') {
    if (this.perspectiveMode !== 'aerial') {
      this.moveFirstPersonStep(direction === 'in' ? 1.5 : -1.5, 0);
      return;
    }
    const factor = direction === 'in' ? 0.78 : 1.28;
    _zoomVec.copy(this.camera.position).sub(this.controls.target);
    const currentDist = _zoomVec.length();
    const nextDist = THREE.MathUtils.clamp(
      currentDist * factor,
      this.controls.minDistance,
      this.controls.maxDistance
    );
    _zoomVec.normalize().multiplyScalar(nextDist);
    _desiredCamPos.copy(this.controls.target).add(_zoomVec);
    _desiredTarget.copy(this.controls.target);
    this.isTransitioning = true;
  }

  public setLightingMood(mood: LightingMood) {
    this.lightingMood = mood;
  }

  private handleResize() {
    if (this.isDisposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.emitFrustumTelemetry(true);
  }

  private applyLightingMood(dt: number) {
    const targetBlend = this.lightingMood === 'evening' ? 1 : 0;
    this.moodBlend = THREE.MathUtils.damp(this.moodBlend, targetBlend, 4.5, dt);

    _scratchColorA.copy(MORNING_SKY).lerp(EVENING_SKY, this.moodBlend);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.copy(_scratchColorA);
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(_scratchColorA);
      this.scene.fog.density = THREE.MathUtils.lerp(0.011, 0.015, this.moodBlend);
    }

    _scratchColorB.copy(MORNING_KEY).lerp(EVENING_KEY, this.moodBlend);
    this.keyLight.color.copy(_scratchColorB);
    this.keyLight.intensity = THREE.MathUtils.lerp(2.15, 0.52, this.moodBlend);

    this.hemiLight.color.copy(MORNING_HEMI_SKY).lerp(EVENING_HEMI_SKY, this.moodBlend);
    this.hemiLight.groundColor
      .copy(MORNING_HEMI_GROUND)
      .lerp(EVENING_HEMI_GROUND, this.moodBlend);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.95, 0.42, this.moodBlend);

    const warmIntensity = THREE.MathUtils.lerp(0.65, 3.6, this.moodBlend);
    this.interiorWarmLights.forEach((l) => {
      l.intensity = warmIntensity;
    });

    const signEmissive = THREE.MathUtils.lerp(0.4, 1.15, this.moodBlend);
    this.stallSignMaterials.forEach((m) => {
      m.emissiveIntensity = signEmissive;
    });

    const bulbEmissive = THREE.MathUtils.lerp(1.2, 2.8, this.moodBlend);
    this.materials.emissiveBulbWarm.emissiveIntensity = bulbEmissive;

    const lanternEmissive = THREE.MathUtils.lerp(0.7, 2.5, this.moodBlend);
    this.lanternMaterials.forEach((m) => {
      m.emissiveIntensity = lanternEmissive;
    });

    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.08, 0.96, this.moodBlend);
  }

  private updateFirstPersonMovement(dt: number) {
    if (this.perspectiveMode === 'aerial' || this.activeKeys.size === 0) return;

    const speed = this.perspectiveMode === 'manager' ? 6.2 : 4.2;
    const moveFwd =
      (this.activeKeys.has('KeyW') || this.activeKeys.has('ArrowUp') ? 1 : 0) -
      (this.activeKeys.has('KeyS') || this.activeKeys.has('ArrowDown') ? 1 : 0);
    const moveStrafe =
      (this.activeKeys.has('KeyD') || this.activeKeys.has('ArrowRight') ? 1 : 0) -
      (this.activeKeys.has('KeyA') || this.activeKeys.has('ArrowLeft') ? 1 : 0);

    if (moveFwd !== 0 || moveStrafe !== 0) {
      this.moveFirstPersonStep(moveFwd * speed * dt, moveStrafe * speed * dt);
    }

    if (this.perspectiveMode === 'manager') {
      const moveUp =
        (this.activeKeys.has('KeyE') ? 1 : 0) -
        (this.activeKeys.has('KeyQ') ? 1 : 0);
      if (moveUp !== 0) {
        this.camera.position.y += moveUp * 2.8 * dt;
        this.clampFirstPersonBounds();
        this.applyFirstPersonOrientation();
      }
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.isDisposed || this.isPaused) return;
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.isDisposed || this.isPaused) return;

    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.1);
    const elapsed = this.clock.elapsedTime;

    for (let i = 0; i < this.ceilingFans.length; i++) {
      this.ceilingFans[i].rotation.y += dt * (1.5 + i * 0.12);
    }

    if (this.perspectiveMode === 'aerial') {
      if (this.isTransitioning) {
        const alpha = 1 - Math.exp(-7.5 * dt);
        this.camera.position.lerp(_desiredCamPos, alpha);
        this.controls.target.lerp(_desiredTarget, alpha);
        if (
          this.camera.position.distanceToSquared(_desiredCamPos) < 0.0025 &&
          this.controls.target.distanceToSquared(_desiredTarget) < 0.0025
        ) {
          this.camera.position.copy(_desiredCamPos);
          this.controls.target.copy(_desiredTarget);
          this.isTransitioning = false;
        }
      }
      this.controls.update();
    } else {
      this.updateFirstPersonMovement(dt);
    }

    if (this.selectionRingGroup.visible && this.selectedElement) {
      const pulse = 1 + Math.sin(elapsed * 3.2) * 0.035;
      this.selectionRingGroup.scale.setScalar(
        this.selectedElement.boundsRadius * pulse
      );
    }

    this.applyLightingMood(dt);
    this.emitFrustumTelemetry(false);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.boundPointerDown);
    dom.removeEventListener('pointerup', this.boundPointerUp);
    dom.removeEventListener('pointermove', this.boundPointerMove);
    dom.removeEventListener('webglcontextlost', this.boundContextLost);
    dom.removeEventListener('webglcontextrestored', this.boundContextRestored);
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);

    this.controls.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.materials.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
