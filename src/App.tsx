import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { HawkerViewport, HawkerViewportHandle } from './components/HawkerViewport';
import { HawkerHUD } from './components/HawkerHUD';
import { WorkspaceBar } from './components/WorkspaceBar';
import { CustomerOrderView } from './components/CustomerOrderView';
import { StallOperatorView } from './components/StallOperatorView';
import { MobileOrderView } from './components/MobileOrderView';
import { SgHawkerMapView } from './components/SgHawkerMapView';
import { FoodDiscoveryView } from './components/FoodDiscoveryView';
import { HawkerStoreProvider, useHawkerStore } from './context/HawkerStoreContext';
import {
  CameraFrustumTelemetry,
  CameraPresetId,
  HawkerElementData,
  InteractionMode,
  LightingMood,
  PerspectiveMode,
} from './types/hawker';

function HawkerAppShell() {
  const viewportRef = useRef<HawkerViewportHandle | null>(null);
  const {
    workspaceView,
    setWorkspaceView,
    centreCatalog,
    heatmapPoints,
    heatmap3DEnabled,
    stallStates,
    selectedDiningChoice,
    setSelectedDiningChoice,
  } = useHawkerStore();

  const [elements, setElements] = useState<HawkerElementData[]>([]);
  const [selectedElement, setSelectedElement] = useState<HawkerElementData | null>(null);
  const [hoveredElement, setHoveredElement] = useState<HawkerElementData | null>(null);
  const [frustum, setFrustum] = useState<CameraFrustumTelemetry | null>(null);
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('orbit');
  const [activePreset, setActivePreset] = useState<CameraPresetId>('overview');
  const [perspectiveMode, setPerspectiveMode] = useState<PerspectiveMode>('aerial');
  const [ownerStallId, setOwnerStallId] = useState<string>('stall-01-10');
  const [lightingMood, setLightingMood] = useState<LightingMood>('morning');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const queueCountsByStall = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const [stallId, state] of Object.entries(stallStates)) {
      counts[stallId] = state.tickets.filter(
        (t) => t.prepStatus === 'queued' || t.prepStatus === 'preparing'
      ).length;
    }
    return counts;
  }, [stallStates]);

  const handleChangeMode = useCallback((mode: InteractionMode) => {
    setInteractionMode(mode);
    viewportRef.current?.setInteractionMode(mode);
  }, []);

  const handleSelectPreset = useCallback((presetId: CameraPresetId) => {
    setPerspectiveMode('aerial');
    setActivePreset(presetId);
    viewportRef.current?.setCameraPreset(presetId);
  }, []);

  const handleSelectPerspective = useCallback(
    (mode: PerspectiveMode, stallId?: string, diningChoice?: 'takeaway' | string) => {
      const targetStall = stallId ?? ownerStallId;
      const targetDining = diningChoice ?? selectedDiningChoice;
      if (stallId) setOwnerStallId(stallId);
      if (diningChoice !== undefined) setSelectedDiningChoice(diningChoice);
      setPerspectiveMode(mode);
      viewportRef.current?.setPerspectiveMode(mode, targetStall, targetDining);
    },
    [ownerStallId, selectedDiningChoice, setSelectedDiningChoice]
  );

  const handleMoveFirstPerson = useCallback((fwd: number, strafe: number) => {
    viewportRef.current?.moveFirstPersonStep(fwd, strafe);
  }, []);

  const handleChangeLighting = useCallback((mood: LightingMood) => {
    setLightingMood(mood);
    viewportRef.current?.setLightingMood(mood);
  }, []);

  const handleZoom = useCallback((dir: 'in' | 'out') => {
    viewportRef.current?.zoomStep(dir);
  }, []);

  const handlePanToWorld = useCallback((x: number, z: number) => {
    viewportRef.current?.panToWorld(x, z);
  }, []);

  const handleFocusSelected = useCallback(() => {
    if (selectedElement) {
      viewportRef.current?.focusElement(selectedElement);
    }
  }, [selectedElement]);

  const handleClearSelection = useCallback(() => {
    setSelectedElement(null);
    viewportRef.current?.clearSelection();
  }, []);

  const handleSelectFromDirectory = useCallback((id: string) => {
    viewportRef.current?.selectElementById(id, true);
  }, []);

  const handleFocusStallIn3D = useCallback(
    (stallId: string) => {
      setWorkspaceView('3d');
      window.setTimeout(() => {
        viewportRef.current?.selectElementById(stallId, true);
      }, 60);
    },
    [setWorkspaceView]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (workspaceView !== '3d') return;

      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        handleClearSelection();
      } else if (e.key === '=' || e.key === '+') {
        handleZoom('in');
      } else if (e.key === '-' || e.key === '_') {
        handleZoom('out');
      } else if (e.key === 'p' || e.key === 'P') {
        handleChangeMode(interactionMode === 'orbit' ? 'pan' : 'orbit');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleChangeMode, handleClearSelection, handleZoom, interactionMode, workspaceView]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-stone-950">
      {mapsQuotaExceeded && (
        <div
          role="alert"
          className="fixed top-0 left-0 right-0 z-50 bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-950 flex items-center justify-between gap-3 shadow-md"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span className="truncate">
              Google Maps Platform demo quota reached or key restricted. Configure your own Google Cloud Maps API key in project settings to restore live tiles.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMapsQuotaExceeded(false)}
            aria-label="Dismiss Google Maps quota notice"
            className="rounded p-1 text-amber-800 hover:bg-amber-200/70 cursor-pointer shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <WorkspaceBar />

      {/* Keep 3D WebGL canvas mounted stably and pause when another workspace screen covers it */}
      <div
        className={`absolute inset-0 ${
          workspaceView === '3d' ? 'visible' : 'invisible pointer-events-none'
        }`}
      >
        <HawkerViewport
          ref={viewportRef}
          centreCatalog={centreCatalog}
          heatmapPoints={heatmapPoints}
          heatmap3DVisible={heatmap3DEnabled}
          queueCountsByStall={queueCountsByStall}
          paused={workspaceView !== '3d'}
          onSelectElement={setSelectedElement}
          onHoverElement={setHoveredElement}
          onElementsReady={setElements}
          onFrustumChange={setFrustum}
        />
      </div>

      {workspaceView === '3d' && (
        <HawkerHUD
          elements={elements}
          selectedElement={selectedElement}
          hoveredElement={hoveredElement}
          frustum={frustum}
          interactionMode={interactionMode}
          activePreset={activePreset}
          perspectiveMode={perspectiveMode}
          ownerStallId={ownerStallId}
          lightingMood={lightingMood}
          dockCollapsed={dockCollapsed}
          onToggleDock={() => setDockCollapsed((prev) => !prev)}
          onChangeMode={handleChangeMode}
          onSelectPreset={handleSelectPreset}
          onSelectPerspective={handleSelectPerspective}
          onMoveFirstPerson={handleMoveFirstPerson}
          onChangeLighting={handleChangeLighting}
          onZoom={handleZoom}
          onPanToWorld={handlePanToWorld}
          onFocusSelected={handleFocusSelected}
          onClearSelection={handleClearSelection}
          onSelectFromDirectory={handleSelectFromDirectory}
        />
      )}

      {workspaceView === 'map' && <SgHawkerMapView />}
      {workspaceView === 'discover' && (
        <FoodDiscoveryView onFocusStallIn3D={handleFocusStallIn3D} />
      )}
      {workspaceView === 'kiosk' && <CustomerOrderView />}
      {workspaceView === 'stall' && <StallOperatorView />}
      {workspaceView === 'mobile' && <MobileOrderView />}
    </main>
  );
}

export default function App() {
  return (
    <HawkerStoreProvider>
      <HawkerAppShell />
    </HawkerStoreProvider>
  );
}
