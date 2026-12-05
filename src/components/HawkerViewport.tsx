import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { HawkerSceneController } from '../scene/HawkerSceneController';
import {
  CameraFrustumTelemetry,
  CameraPresetId,
  HawkerElementData,
  HeatmapPoint,
  InteractionMode,
  LightingMood,
  PerspectiveMode,
} from '../types/hawker';
import { StallCatalogEntry } from '../data/hawkerCatalog';

export interface HawkerViewportHandle {
  setCameraPreset: (presetId: CameraPresetId) => void;
  setPerspectiveMode: (
    mode: PerspectiveMode,
    stallId?: string,
    diningChoice?: 'takeaway' | string
  ) => void;
  moveFirstPersonStep: (forward: number, strafe: number) => void;
  setInteractionMode: (mode: InteractionMode) => void;
  setLightingMood: (mood: LightingMood) => void;
  zoomStep: (dir: 'in' | 'out') => void;
  panToWorld: (x: number, z: number) => void;
  selectElementById: (id: string, focus?: boolean) => void;
  focusElement: (el: HawkerElementData) => void;
  clearSelection: () => void;
}

interface HawkerViewportProps {
  centreCatalog: StallCatalogEntry[];
  heatmapPoints: HeatmapPoint[];
  heatmap3DVisible: boolean;
  queueCountsByStall: Record<string, number>;
  paused: boolean;
  onSelectElement: (el: HawkerElementData | null) => void;
  onHoverElement: (el: HawkerElementData | null) => void;
  onElementsReady: (elements: HawkerElementData[]) => void;
  onFrustumChange: (telemetry: CameraFrustumTelemetry) => void;
}

export const HawkerViewport = forwardRef<HawkerViewportHandle, HawkerViewportProps>(
  function HawkerViewport(
    {
      centreCatalog,
      heatmapPoints,
      heatmap3DVisible,
      queueCountsByStall,
      paused,
      onSelectElement,
      onHoverElement,
      onElementsReady,
      onFrustumChange,
    },
    ref
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const controllerRef = useRef<HawkerSceneController | null>(null);
    const [contextLost, setContextLost] = useState(false);

    const callbacksRef = useRef({
      onSelectElement,
      onHoverElement,
      onElementsReady,
      onFrustumChange,
    });
    callbacksRef.current = {
      onSelectElement,
      onHoverElement,
      onElementsReady,
      onFrustumChange,
    };

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const controller = new HawkerSceneController(container, {
        onSelectElement: (el) => callbacksRef.current.onSelectElement(el),
        onHoverElement: (el) => callbacksRef.current.onHoverElement(el),
        onElementsReady: (elements) => callbacksRef.current.onElementsReady(elements),
        onFrustumChange: (telemetry) => callbacksRef.current.onFrustumChange(telemetry),
        onContextStatusChange: (lost) => setContextLost(lost),
      });

      controllerRef.current = controller;

      return () => {
        controller.dispose();
        controllerRef.current = null;
      };
    }, []);

    useEffect(() => {
      controllerRef.current?.updateCentreCatalog(centreCatalog);
    }, [centreCatalog]);

    useEffect(() => {
      controllerRef.current?.updateHeatmapOverlay(heatmapPoints, heatmap3DVisible);
    }, [heatmapPoints, heatmap3DVisible]);

    useEffect(() => {
      controllerRef.current?.updateQueueDots(queueCountsByStall);
    }, [queueCountsByStall]);

    useEffect(() => {
      controllerRef.current?.setPaused(paused);
    }, [paused]);

    useImperativeHandle(
      ref,
      () => ({
        setCameraPreset: (presetId) => controllerRef.current?.setCameraPreset(presetId),
        setPerspectiveMode: (mode, stallId, diningChoice) =>
          controllerRef.current?.setPerspectiveMode(mode, stallId, diningChoice),
        moveFirstPersonStep: (fwd, strafe) =>
          controllerRef.current?.moveFirstPersonStep(fwd, strafe),
        setInteractionMode: (mode) => controllerRef.current?.setInteractionMode(mode),
        setLightingMood: (mood) => controllerRef.current?.setLightingMood(mood),
        zoomStep: (dir) => controllerRef.current?.zoomStep(dir),
        panToWorld: (x, z) => controllerRef.current?.panToWorld(x, z),
        selectElementById: (id, focus = true) =>
          controllerRef.current?.selectElementById(id, focus),
        focusElement: (el) => controllerRef.current?.focusOnElement(el),
        clearSelection: () => controllerRef.current?.selectElement(null, false),
      }),
      []
    );

    return (
      <div className="relative w-full h-full bg-stone-900">
        <div
          ref={mountRef}
          className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
          aria-label="Interactive 3D Hawker Centre Viewport"
        />
        {contextLost && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-stone-950/90 text-stone-100 p-6">
            <div className="max-w-sm border border-white/15 bg-stone-900 rounded-xl p-6 text-center">
              <h2 className="font-display text-lg font-semibold mb-2">
                3D Viewport Paused
              </h2>
              <p className="text-sm text-stone-300">
                WebGL graphics context was temporarily suspended by the browser. Restoring scene automatically.
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }
);
