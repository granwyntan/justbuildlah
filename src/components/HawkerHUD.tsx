import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  BellOff,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Eye,
  Hand,
  ListFilter,
  MapPin,
  Monitor,
  Moon,
  Orbit,
  RotateCcw,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Store,
  Sun,
  User,
  Utensils,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  CameraFrustumTelemetry,
  CameraPresetId,
  ElementCategory,
  HawkerElementData,
  InteractionMode,
  LightingMood,
  PerspectiveMode,
  WorkspaceView,
} from '../types/hawker';
import { formatCents } from '../data/hawkerCatalog';
import {
  computeTableVentilation,
  getStallIntelligenceProfile,
  PREP_STYLE_META,
} from '../data/hawkerIntelligence';
import { TABLE_PLACEMENTS } from '../scene/models/furniture';
import { useHawkerStore } from '../context/HawkerStoreContext';
import { HawkerMinimap } from './HawkerMinimap';
import { QueueDots } from './QueueDots';

interface HawkerHUDProps {
  elements: HawkerElementData[];
  selectedElement: HawkerElementData | null;
  hoveredElement: HawkerElementData | null;
  frustum: CameraFrustumTelemetry | null;
  interactionMode: InteractionMode;
  activePreset: CameraPresetId;
  perspectiveMode: PerspectiveMode;
  ownerStallId: string;
  lightingMood: LightingMood;
  dockCollapsed: boolean;
  onToggleDock: () => void;
  onChangeMode: (mode: InteractionMode) => void;
  onSelectPreset: (presetId: CameraPresetId) => void;
  onSelectPerspective: (
    mode: PerspectiveMode,
    stallId?: string,
    diningChoice?: 'takeaway' | string
  ) => void;
  onMoveFirstPerson: (fwd: number, strafe: number) => void;
  onChangeLighting: (mood: LightingMood) => void;
  onZoom: (dir: 'in' | 'out') => void;
  onPanToWorld: (x: number, z: number) => void;
  onFocusSelected: () => void;
  onClearSelection: () => void;
  onSelectFromDirectory: (id: string) => void;
}

const DIRECTORY_FILTERS: Array<{ id: ElementCategory; label: string }> = [
  { id: 'stall', label: 'Stalls' },
  { id: 'kiosk', label: 'Kiosks' },
  { id: 'table', label: 'Tables' },
  { id: 'tray_return', label: 'Tray Return' },
  { id: 'chair', label: 'Chairs' },
];

const PERSPECTIVE_MODES: Array<{
  id: PerspectiveMode;
  label: string;
  shortLabel: string;
}> = [
  { id: 'aerial', label: 'Aerial Orbit', shortLabel: 'Aerial' },
  { id: 'owner', label: '1P Owner', shortLabel: 'Owner' },
  { id: 'diner', label: '1P Diner', shortLabel: 'Diner' },
  { id: 'manager', label: '1P Manager', shortLabel: 'Manager' },
];

export function HawkerHUD({
  elements,
  selectedElement,
  hoveredElement,
  frustum,
  interactionMode,
  activePreset,
  perspectiveMode,
  ownerStallId,
  lightingMood,
  dockCollapsed,
  onToggleDock,
  onChangeMode,
  onSelectPreset,
  onSelectPerspective,
  onMoveFirstPerson,
  onChangeLighting,
  onZoom,
  onPanToWorld,
  onFocusSelected,
  onClearSelection,
  onSelectFromDirectory,
}: HawkerHUDProps) {
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [directoryTab, setDirectoryTab] = useState<ElementCategory>('stall');
  const [monitorOpen, setMonitorOpen] = useState(false);
  const [mobileMapOpen, setMobileMapOpen] = useState(false);

  const {
    activeCentre,
    centreCatalog,
    hawkerContext,
    selectedDiningChoice,
    setSelectedDiningChoice,
    setWorkspaceView,
    setActiveStallId,
    setKioskFilterStallId,
    getStallQueueStats,
    stallStates,
    monitoredStallIds,
    toggleMonitoredStall,
    setAllMonitoredStalls,
    orderToasts,
    dismissOrderToast,
  } = useHawkerStore();

  const counts = useMemo(() => {
    let stalls = 0;
    let tables = 0;
    let kiosks = 0;
    for (const el of elements) {
      if (el.category === 'stall') stalls++;
      else if (el.category === 'table') tables++;
      else if (el.category === 'kiosk') kiosks++;
    }
    return { stalls, tables, kiosks };
  }, [elements]);

  const totalActiveQueue = useMemo(() => {
    return Object.values(stallStates).reduce(
      (acc, st) =>
        acc +
        st.tickets.filter(
          (t) => t.prepStatus === 'queued' || t.prepStatus === 'preparing'
        ).length,
      0
    );
  }, [stallStates]);

  const filteredDirectory = useMemo(() => {
    const list = elements.filter((el) => el.category === directoryTab);
    if (directoryTab === 'stall') {
      return [...list].sort(
        (a, b) => Number(b.occupied !== false) - Number(a.occupied !== false)
      );
    }
    return list;
  }, [elements, directoryTab]);

  const isSelectedActiveStall =
    selectedElement?.category === 'stall' && selectedElement.occupied !== false;

  const selectedCatalogEntry = useMemo(
    () =>
      isSelectedActiveStall && selectedElement
        ? centreCatalog.find((e) => e.stall.id === selectedElement.id) ?? null
        : null,
    [centreCatalog, isSelectedActiveStall, selectedElement]
  );

  const selectedStallStats =
    isSelectedActiveStall && selectedElement
      ? getStallQueueStats(selectedElement.id)
      : null;

  const selectedStallProfile =
    isSelectedActiveStall && selectedElement
      ? getStallIntelligenceProfile(selectedElement.id)
      : null;

  const selectedTableVentilation = useMemo(() => {
    if (selectedElement?.category !== 'table') return null;
    const placement = TABLE_PLACEMENTS.find((t) => t.id === selectedElement.id);
    if (!placement) return null;
    return computeTableVentilation(placement.id, placement.position, hawkerContext);
  }, [hawkerContext, selectedElement]);

  const tableVentilationMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeTableVentilation>>();
    for (const t of TABLE_PLACEMENTS) {
      map.set(t.id, computeTableVentilation(t.id, t.position, hawkerContext));
    }
    return map;
  }, [hawkerContext]);

  const coolestOpenTable = useMemo(() => {
    const openTables = TABLE_PLACEMENTS.filter((t) => !t.hasMealTray && !t.isChoped);
    const candidates = openTables.length > 0 ? openTables : TABLE_PLACEMENTS;
    return [...candidates].sort((a, b) => {
      const va = tableVentilationMap.get(a.id)?.comfortScore ?? 0;
      const vb = tableVentilationMap.get(b.id)?.comfortScore ?? 0;
      return vb - va;
    })[0];
  }, [tableVentilationMap]);

  const ownerStallStats = getStallQueueStats(ownerStallId);

  const isSelectedStallMonitored =
    isSelectedActiveStall &&
    !!selectedElement &&
    monitoredStallIds.includes(selectedElement.id);

  const openWorkspace = (view: WorkspaceView, stallId?: string) => {
    if (stallId) {
      setActiveStallId(stallId);
      setKioskFilterStallId(stallId);
    }
    setWorkspaceView(view);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      {/* Top Row: Left Title & Monitor + Center Order Toast Alerts + Right 2D Overhead Map */}
      <div className="flex items-start justify-between gap-4 pt-12 sm:pt-0">
        <div className="flex flex-col gap-2 max-w-[min(400px,58vw)]">
          <div className="pointer-events-auto rounded-xl border border-white/15 bg-zinc-950/92 px-4 py-3 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] text-amber-300">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span>{activeCentre.region}</span>
                  {activeCentre.address && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="truncate text-stone-300 font-normal">
                        {activeCentre.address}
                      </span>
                    </>
                  )}
                </div>
                <h1 className="font-display text-base sm:text-lg font-semibold tracking-tight text-stone-100 whitespace-nowrap truncate">
                  {activeCentre.name}
                </h1>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-stone-400">
                  <span className="font-mono-tabular">{counts.stalls} Stalls</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{counts.kiosks} Kiosks</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{counts.tables} Tables</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular text-amber-300">
                    {totalActiveQueue} Active
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openWorkspace('map')}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-zinc-900 px-2 py-1.5 text-[11px] font-medium text-amber-300 hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
                  title="Browse all 126 Singapore hawker centres"
                >
                  <MapPin className="h-3 w-3" />
                  126 SG
                </button>
                <button
                  type="button"
                  onClick={() => setMonitorOpen((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    monitoredStallIds.length > 0
                      ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                      : 'border-white/10 bg-zinc-900 text-stone-400'
                  }`}
                  title="Choose which stalls send live order toast alerts"
                >
                  <Bell className="h-3.5 w-3.5 text-sky-400" />
                  <span className="font-mono-tabular">
                    {monitoredStallIds.length}/{centreCatalog.length}
                  </span>
                </button>
              </div>
            </div>

            {hoveredElement && hoveredElement.id !== selectedElement?.id && (
              <div className="mt-2 pt-2 border-t border-white/10 text-xs text-amber-300 flex items-center gap-2 truncate">
                <span className="font-medium text-stone-300">
                  {hoveredElement.categoryLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{hoveredElement.name}</span>
              </div>
            )}
          </div>

          {/* Monitored Stalls Picker Popover */}
          {monitorOpen && (
            <div className="pointer-events-auto rounded-xl border border-white/15 bg-zinc-950/95 p-3 shadow-2xl text-stone-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                <div className="text-xs font-semibold text-stone-100">
                  Monitored Stall Order Alerts
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAllMonitoredStalls(true)}
                    className="rounded px-1.5 py-0.5 text-[11px] text-sky-300 hover:bg-zinc-800 cursor-pointer"
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllMonitoredStalls(false)}
                    className="rounded px-1.5 py-0.5 text-[11px] text-stone-400 hover:bg-zinc-800 cursor-pointer"
                  >
                    None
                  </button>
                  <button
                    type="button"
                    onClick={() => setMonitorOpen(false)}
                    aria-label="Close stall monitor picker"
                    className="text-stone-400 hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-0.5">
                {centreCatalog.map((entry) => {
                  const active = monitoredStallIds.includes(entry.stall.id);
                  return (
                    <button
                      key={entry.stall.id}
                      type="button"
                      onClick={() => toggleMonitoredStall(entry.stall.id)}
                      className={`flex items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11px] transition-colors cursor-pointer ${
                        active
                          ? 'border-sky-500/45 bg-sky-500/15 text-sky-100'
                          : 'border-white/10 bg-zinc-900/70 text-stone-400'
                      }`}
                    >
                      <span className="truncate font-medium">
                        {entry.stall.unitCode} {entry.stall.name.split(' ')[0]}
                      </span>
                      {active ? (
                        <Bell className="h-3 w-3 text-sky-400 shrink-0" />
                      ) : (
                        <BellOff className="h-3 w-3 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live 3D View Order Toast Notifications */}
          {orderToasts.length > 0 && (
            <div
              className="pointer-events-auto space-y-2"
              aria-live="polite"
              aria-label="Incoming stall order notifications"
            >
              {orderToasts.slice(0, 3).map((toast) => (
                <div
                  key={toast.id}
                  className="rounded-xl border border-amber-500/45 bg-zinc-950/95 p-3 shadow-2xl text-stone-100 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-300 font-semibold">
                        <Bell className="h-3 w-3 shrink-0" />
                        <span className="font-mono-tabular">
                          New Order · {toast.ticketNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="uppercase">{toast.source}</span>
                      </div>
                      <div className="text-xs font-bold text-stone-50 truncate mt-0.5">
                        {toast.unitCode} · {toast.stallName}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => dismissOrderToast(toast.id)}
                      aria-label="Dismiss notification"
                      className="text-stone-400 hover:text-white cursor-pointer shrink-0"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-stone-300">
                    <span className="truncate">{toast.itemSummary}</span>
                    <span className="font-mono-tabular font-semibold text-emerald-300 shrink-0">
                      {formatCents(toast.totalCents)} · {toast.paymentLabel}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectFromDirectory(toast.stallId)}
                      className="rounded-md bg-amber-500 px-2 py-1 text-[11px] font-semibold text-zinc-950 hover:bg-amber-400 cursor-pointer whitespace-nowrap"
                    >
                      Focus Stall
                    </button>
                    <button
                      type="button"
                      onClick={() => openWorkspace('stall', toast.stallId)}
                      className="rounded-md border border-white/15 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-stone-200 hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
                    >
                      Open Stall Screen
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 2D Overhead Navigation Minimap + Heatmap & Queue Strip */}
        <div className="flex flex-col items-end gap-2 sm:mt-12">
          <button
            type="button"
            onClick={() => setMobileMapOpen((v) => !v)}
            className="pointer-events-auto sm:hidden rounded-lg border border-white/15 bg-zinc-950/92 px-3 py-1.5 text-xs font-medium text-amber-300 shadow-lg cursor-pointer"
          >
            {mobileMapOpen ? 'Hide Map' : '2D Map'}
          </button>
          <div className={`${mobileMapOpen ? 'block' : 'hidden'} sm:block`}>
            <HawkerMinimap
              frustum={frustum}
              selectedElementId={selectedElement?.id ?? null}
              onPanToWorld={onPanToWorld}
              onSelectElementById={onSelectFromDirectory}
            />
          </div>
        </div>
      </div>

      {/* Bottom-Center Collapsible Control Dock + Contextual Inspector */}
      <div className="pointer-events-none flex flex-col items-center w-full">
        <div className="pointer-events-auto flex flex-col items-center w-full max-w-[min(980px,95vw)]">
          {/* Selected Element Inspector Drawer */}
          {selectedElement && !dockCollapsed && (
            <div
              className="mb-2.5 w-full max-w-[740px] rounded-xl border border-white/15 bg-zinc-950/94 p-4 shadow-2xl text-stone-100"
              role="region"
              aria-label="Selected Element Details"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs text-stone-400">
                    <span
                      className="inline-block h-2 w-2 rounded-sm shrink-0"
                      style={{ backgroundColor: selectedElement.accentColor }}
                      aria-hidden="true"
                    />
                    <span className="font-medium text-stone-300">
                      {selectedElement.categoryLabel}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{selectedElement.zone}</span>
                    {selectedElement.unitCode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular text-amber-300">
                          {selectedElement.unitCode}
                        </span>
                      </>
                    )}
                    {selectedStallStats && (
                      <>
                        <span aria-hidden="true">·</span>
                        <QueueDots
                          count={selectedStallStats.activeCount}
                          maxDots={10}
                          size="sm"
                          tone="dark"
                        />
                        <span className="font-mono-tabular text-emerald-300">
                          ~{selectedStallStats.estWaitMinutes}m
                        </span>
                      </>
                    )}
                    {isSelectedActiveStall && selectedCatalogEntry && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 font-mono-tabular text-amber-300 font-semibold">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {selectedCatalogEntry.stall.rating.toFixed(1)} (
                          {selectedCatalogEntry.stall.reviewCount})
                        </span>
                      </>
                    )}
                    {selectedStallProfile && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular text-emerald-300 font-semibold">
                          SFA {selectedStallProfile.sfaHygieneGrade}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-stone-300">
                          {PREP_STYLE_META[selectedStallProfile.prepStyle].shortLabel}
                        </span>
                      </>
                    )}
                    {selectedTableVentilation && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            selectedTableVentilation.zoneType === 'under_fan'
                              ? 'text-sky-300 font-semibold'
                              : selectedTableVentilation.zoneType === 'outer_edge'
                                ? 'text-emerald-300 font-semibold'
                                : 'text-amber-300 font-medium'
                          }
                        >
                          {selectedTableVentilation.label} ({selectedTableVentilation.nearestFanDistMeters}m to Fan #{selectedTableVentilation.nearestFanIndex})
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="mt-1 font-display text-lg font-semibold text-stone-50 truncate">
                    {selectedCatalogEntry?.stall.name ?? selectedElement.name}
                  </h2>
                  <p className="text-xs text-stone-400 truncate">
                    {selectedCatalogEntry?.stall.tagline ?? selectedElement.subtitle}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {isSelectedActiveStall && (
                    <>
                      <button
                        type="button"
                        onClick={() => openWorkspace('kiosk', selectedElement.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        Order Food
                      </button>
                      <button
                        type="button"
                        onClick={() => openWorkspace('stall', selectedElement.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-stone-100 hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Store className="h-3.5 w-3.5 text-amber-400" />
                        Stall Screen
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectPerspective('owner', selectedElement.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-stone-100 hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        title="Step inside stall behind counter in 1st-person view"
                      >
                        <Eye className="h-3.5 w-3.5 text-amber-300" />
                        1P Counter
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleMonitoredStall(selectedElement.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          isSelectedStallMonitored
                            ? 'border-sky-500/45 bg-sky-500/15 text-sky-200'
                            : 'border-white/15 bg-zinc-900 text-stone-400'
                        }`}
                      >
                        {isSelectedStallMonitored ? (
                          <Bell className="h-3.5 w-3.5 text-sky-400" />
                        ) : (
                          <BellOff className="h-3.5 w-3.5" />
                        )}
                        {isSelectedStallMonitored ? 'Alerts On' : 'Alerts Off'}
                      </button>
                    </>
                  )}
                  {selectedElement.category === 'stall' &&
                    selectedElement.occupied === false && (
                      <span className="rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-stone-400 whitespace-nowrap">
                        Unlisted / Empty Grey Booth — no active menu or queue
                      </span>
                    )}
                  {selectedElement.category === 'table' && (
                    <button
                      type="button"
                      onClick={() => {
                        const tableCode = selectedElement.name.replace('Table ', '');
                        setSelectedDiningChoice(tableCode);
                        onSelectPerspective('diner', ownerStallId, tableCode);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Utensils className="h-3.5 w-3.5" />
                      Sit Here (1P Diner)
                    </button>
                  )}
                  {selectedElement.category === 'kiosk' && (
                    <button
                      type="button"
                      onClick={() => openWorkspace('kiosk')}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-sky-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Monitor className="h-3.5 w-3.5" />
                      Open Self-Order Kiosk
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onFocusSelected}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Crosshair className="h-3.5 w-3.5" />
                    Focus
                  </button>
                  <button
                    type="button"
                    onClick={onClearSelection}
                    aria-label="Close details"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-zinc-900 text-stone-300 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-stone-300">
                {selectedElement.description}
              </p>
              {selectedTableVentilation?.chopeTip && (
                <p className="mt-1.5 text-[11px] text-amber-300 font-medium">
                  Chope Tip: {selectedTableVentilation.chopeTip}
                </p>
              )}

              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-white/10">
                {selectedElement.specs.map((spec) => (
                  <div key={spec.label} className="min-w-0">
                    <div className="text-[11px] text-stone-400">{spec.label}</div>
                    <div className="text-xs font-medium text-stone-100 truncate">
                      {spec.value}
                    </div>
                  </div>
                ))}
              </div>

              {(selectedCatalogEntry
                ? selectedCatalogEntry.dishes.map((d) => ({ name: d.name, price: d.price }))
                : selectedElement.menuItems) && (
                <div className="mt-3 pt-3 border-t border-white/10">
                  <div className="text-[11px] font-medium text-stone-400 mb-1.5">
                    Featured Menu
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {(selectedCatalogEntry
                      ? selectedCatalogEntry.dishes
                          .slice(0, 3)
                          .map((d) => ({ name: d.name, price: d.price }))
                      : selectedElement.menuItems ?? []
                    ).map((item) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-zinc-900/90 px-2.5 py-1.5 text-xs"
                      >
                        <span className="truncate text-stone-200">{item.name}</span>
                        <span className="font-mono-tabular font-semibold text-amber-400 shrink-0">
                          {item.price}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Element Directory Drawer */}
          {directoryOpen && !dockCollapsed && (
            <div
              className="mb-2.5 w-full max-w-[700px] rounded-xl border border-white/15 bg-zinc-950/95 p-3.5 shadow-2xl text-stone-100"
              role="region"
              aria-label="Hawker Centre Directory"
            >
              <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-white/10">
                <div className="flex items-center gap-1 rounded-lg bg-zinc-900 p-1 overflow-x-auto">
                  {DIRECTORY_FILTERS.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDirectoryTab(tab.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        directoryTab === tab.id
                          ? 'bg-zinc-700 text-white'
                          : 'text-stone-400 hover:text-stone-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setDirectoryOpen(false)}
                  aria-label="Close directory"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-stone-400 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1">
                {filteredDirectory.map((item) => {
                  const isActive = selectedElement?.id === item.id;
                  const isActiveStall =
                    item.category === 'stall' && item.occupied !== false;
                  const queueInfo = isActiveStall
                    ? getStallQueueStats(item.id)
                    : null;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectFromDirectory(item.id);
                        setDirectoryOpen(false);
                      }}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        isActive
                          ? 'border-amber-500/70 bg-amber-500/15 text-amber-200'
                          : 'border-white/10 bg-zinc-900/80 text-stone-200 hover:border-white/25 hover:bg-zinc-800/90'
                      }`}
                    >
                      <span className="truncate font-medium">{item.name}</span>
                      <span className="font-mono-tabular text-[11px] text-stone-400 whitespace-nowrap shrink-0">
                        {queueInfo
                          ? `${item.unitCode} · ${item.rating ? `${item.rating.toFixed(1)}★ · ` : ''}Q${queueInfo.activeCount}`
                          : item.category === 'stall' && item.occupied === false
                            ? `${item.unitCode} · Empty`
                            : item.unitCode ?? item.zone}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Collapse / Expand Toggle Handle */}
          <button
            type="button"
            onClick={onToggleDock}
            className="mb-1.5 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-zinc-950/90 px-3 py-1 text-xs font-medium text-stone-300 hover:bg-zinc-900 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            title="Toggle Controls (H)"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Show Controls
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Hide Controls
              </>
            )}
          </button>

          {/* Unified Bottom Control Dock */}
          {!dockCollapsed && (
            <div className="w-full rounded-xl border border-white/15 bg-zinc-950/92 px-3 py-2.5 shadow-2xl space-y-2">
              {/* Row 1: Perspective Switcher (Aerial vs 1st-Person Owner / Diner / Manager) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-400 pr-1">
                    <Compass className="h-3.5 w-3.5 text-amber-400" />
                    Perspective:
                  </span>
                  <div
                    className="flex items-center rounded-lg bg-zinc-900 p-0.5 border border-white/10"
                    role="group"
                    aria-label="Camera perspective mode"
                  >
                    {PERSPECTIVE_MODES.map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() =>
                          onSelectPerspective(
                            mode.id,
                            ownerStallId,
                            selectedDiningChoice
                          )
                        }
                        className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          perspectiveMode === mode.id
                            ? 'bg-amber-500 text-zinc-950 font-semibold'
                            : 'text-stone-300 hover:text-white'
                        }`}
                      >
                        <span className="hidden sm:inline">{mode.label}</span>
                        <span className="sm:hidden">{mode.shortLabel}</span>
                      </button>
                    ))}
                  </div>

                  {perspectiveMode === 'owner' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-amber-300" />
                        <select
                          value={ownerStallId}
                          onChange={(e) =>
                            onSelectPerspective('owner', e.target.value)
                          }
                          aria-label="Select stall for owner 1st-person view"
                          className="rounded-lg border border-white/15 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-500"
                        >
                          {centreCatalog.map((entry) => (
                            <option key={entry.stall.id} value={entry.stall.id}>
                              {entry.stall.unitCode} · {entry.stall.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900/90 px-2 py-1">
                        <span className="text-[11px] text-stone-400">Queue:</span>
                        <QueueDots
                          count={ownerStallStats.activeCount}
                          maxDots={10}
                          size="sm"
                          tone="dark"
                        />
                      </div>
                    </div>
                  )}

                  {perspectiveMode === 'diner' && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Utensils className="h-3.5 w-3.5 text-emerald-300" />
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDiningChoice('takeaway');
                          onSelectPerspective('diner', ownerStallId, 'takeaway');
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          selectedDiningChoice === 'takeaway'
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 font-semibold'
                            : 'border-white/15 bg-zinc-900 text-stone-300 hover:bg-zinc-800'
                        }`}
                      >
                        Takeaway
                      </button>
                      {coolestOpenTable && (
                        <button
                          type="button"
                          onClick={() => {
                            const code = coolestOpenTable.label.replace('Table ', '');
                            setSelectedDiningChoice(code);
                            onSelectPerspective('diner', ownerStallId, code);
                          }}
                          className="rounded-lg border border-sky-400/50 bg-sky-500/20 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/30 transition-colors cursor-pointer whitespace-nowrap"
                          title="Jump to coolest open seat under 4.2m HVLS ceiling fan"
                        >
                          Sit Under Fan ({coolestOpenTable.label.replace('Table ', '')})
                        </button>
                      )}
                      <select
                        value={
                          selectedDiningChoice === 'takeaway'
                            ? ''
                            : selectedDiningChoice
                        }
                        onChange={(e) => {
                          const choice = e.target.value || 'takeaway';
                          setSelectedDiningChoice(choice);
                          onSelectPerspective('diner', ownerStallId, choice);
                        }}
                        aria-label="Choose table seat in 1st-person diner mode"
                        className="rounded-lg border border-white/15 bg-zinc-900 px-2 py-1 text-[11px] font-medium text-stone-100 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                      >
                        <option value="">Choose Seat Table...</option>
                        {TABLE_PLACEMENTS.map((t) => {
                          const code = t.label.replace('Table ', '');
                          const seats = t.style === 'communal6' ? 6 : 4;
                          const status = t.isChoped
                            ? 'Choped'
                            : t.hasMealTray
                              ? 'Dining'
                              : 'Open';
                          const vent = tableVentilationMap.get(t.id);
                          return (
                            <option key={t.id} value={code}>
                              {t.label} ({seats}p · {status} · {vent?.label ?? 'Interior'})
                            </option>
                          );
                        })}
                      </select>
                      {hawkerContext.timeOfDay === 'lunch' && (
                        <span className="text-[11px] text-amber-300 hidden xl:inline">
                          Peak lunch: tissue-packet chope before queuing
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* First-Person On-Screen Walk Pad (when in 1st-person mode) */}
                {perspectiveMode !== 'aerial' && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onMoveFirstPerson(0, -1.2)}
                      aria-label="Strafe left"
                      className="h-7 w-7 rounded-md border border-white/10 bg-zinc-900 text-stone-200 flex items-center justify-center hover:bg-zinc-800 cursor-pointer"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveFirstPerson(1.4, 0)}
                      aria-label="Walk forward"
                      className="h-7 w-7 rounded-md border border-white/10 bg-zinc-900 text-stone-200 flex items-center justify-center hover:bg-zinc-800 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveFirstPerson(-1.4, 0)}
                      aria-label="Walk backward"
                      className="h-7 w-7 rounded-md border border-white/10 bg-zinc-900 text-stone-200 flex items-center justify-center hover:bg-zinc-800 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveFirstPerson(0, 1.2)}
                      aria-label="Strafe right"
                      className="h-7 w-7 rounded-md border border-white/10 bg-zinc-900 text-stone-200 flex items-center justify-center hover:bg-zinc-800 cursor-pointer"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Row 2: Orbit/Pan, Presets, Browse, Quick Order, Lighting */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <div
                    className="flex items-center rounded-lg bg-zinc-900 p-0.5 border border-white/10"
                    role="group"
                    aria-label="Drag mode"
                  >
                    <button
                      type="button"
                      onClick={() => onChangeMode('orbit')}
                      disabled={perspectiveMode !== 'aerial'}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        perspectiveMode !== 'aerial'
                          ? 'text-stone-500 cursor-not-allowed'
                          : interactionMode === 'orbit'
                            ? 'bg-amber-500 text-zinc-950 font-semibold cursor-pointer'
                            : 'text-stone-300 hover:text-white cursor-pointer'
                      }`}
                    >
                      <Orbit className="h-3.5 w-3.5" />
                      Orbit
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeMode('pan')}
                      disabled={perspectiveMode !== 'aerial'}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        perspectiveMode !== 'aerial'
                          ? 'text-stone-500 cursor-not-allowed'
                          : interactionMode === 'pan'
                            ? 'bg-amber-500 text-zinc-950 font-semibold cursor-pointer'
                            : 'text-stone-300 hover:text-white cursor-pointer'
                      }`}
                    >
                      <Hand className="h-3.5 w-3.5" />
                      Pan
                    </button>
                  </div>

                  <div className="flex items-center rounded-lg bg-zinc-900 p-0.5 border border-white/10">
                    <button
                      type="button"
                      onClick={() => onZoom('in')}
                      aria-label="Zoom in"
                      title="Zoom in (+)"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-stone-300 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onZoom('out')}
                      aria-label="Zoom out"
                      title="Zoom out (-)"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-stone-300 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPerspective('aerial');
                        onSelectPreset('overview');
                      }}
                      aria-label="Reset camera view"
                      title="Reset aerial view"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-stone-300 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Camera View Presets */}
                <div
                  className="flex items-center gap-1 overflow-x-auto max-w-full"
                  role="group"
                  aria-label="Camera views"
                >
                  {CAMERA_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        perspectiveMode === 'aerial' && activePreset === preset.id
                          ? 'bg-zinc-800 text-amber-300 border border-amber-500/40'
                          : 'text-stone-300 hover:bg-zinc-900 hover:text-white border border-transparent'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {/* Directory Browse, Order Kiosk & Morning/Evening Lighting */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDirectoryOpen((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      directoryOpen
                        ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                        : 'border-white/10 bg-zinc-900 text-stone-200 hover:bg-zinc-800'
                    }`}
                  >
                    <ListFilter className="h-3.5 w-3.5" />
                    Browse
                  </button>

                  <button
                    type="button"
                    onClick={() => openWorkspace('discover')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    Search & AI
                  </button>

                  <button
                    type="button"
                    onClick={() => openWorkspace('kiosk')}
                    className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Monitor className="h-3.5 w-3.5" />
                    Order
                  </button>

                  <button
                    type="button"
                    onClick={() => openWorkspace('mobile')}
                    className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-sky-300 hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    Mobile
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onChangeLighting(lightingMood === 'morning' ? 'evening' : 'morning')
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-stone-200 hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    title="Switch time of day"
                  >
                    {lightingMood === 'morning' ? (
                      <>
                        <Sun className="h-3.5 w-3.5 text-amber-400" />
                        Morning
                      </>
                    ) : (
                      <>
                        <Moon className="h-3.5 w-3.5 text-sky-300" />
                        Evening
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-stone-400 px-0.5">
                <span className="truncate">
                  {perspectiveMode === 'aerial'
                    ? 'Click any stall, kiosk, table, chair, or tray return · Click the top-right minimap to pan · Scroll to zoom'
                    : perspectiveMode === 'manager'
                      ? '1st-Person Manager View · Drag to look around · WASD/Arrows to walk · Q/E to adjust elevation'
                      : '1st-Person View · Drag to look around · WASD or Arrow keys to walk · Click stalls/kiosks to inspect'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
