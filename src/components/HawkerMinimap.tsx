import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Flame, Map as MapIcon } from 'lucide-react';
import {
  CameraFrustumTelemetry,
  CrowdPreset,
  HeatmapPoint,
} from '../types/hawker';
import { MAXWELL_EMPTY_UNITS } from '../data/hawkerCatalog';
import { MAXWELL_TOILET_SPEC } from '../data/maxwellLayout';
import { TABLE_PLACEMENTS } from '../scene/models/furniture';
import { TRAY_RETURN_SPECS } from '../scene/models/trayReturn';
import { SELF_ORDER_KIOSK_SPECS } from '../scene/models/kiosks';
import { useHawkerStore } from '../context/HawkerStoreContext';
import { QueueDots } from './QueueDots';

interface HawkerMinimapProps {
  frustum: CameraFrustumTelemetry | null;
  selectedElementId: string | null;
  onPanToWorld: (x: number, z: number) => void;
  onSelectElementById: (id: string) => void;
}

// World bounds covered by the 2D overhead navigation map (Maxwell 64m x 34m hall + perimeter)
const MAP_MIN_X = -34.5;
const MAP_MAX_X = 34.5;
const MAP_MIN_Z = -19.5;
const MAP_MAX_Z = 19.5;

const CANVAS_W = 264;
const CANVAS_H = 152;

const SCALE_X = CANVAS_W / (MAP_MAX_X - MAP_MIN_X);
const SCALE_Y = CANVAS_H / (MAP_MAX_Z - MAP_MIN_Z);

function worldToMap(wx: number, wz: number): [number, number] {
  const nx = (wx - MAP_MIN_X) / (MAP_MAX_X - MAP_MIN_X);
  const nz = (wz - MAP_MIN_Z) / (MAP_MAX_Z - MAP_MIN_Z);
  return [nx * CANVAS_W, nz * CANVAS_H];
}

function mapToWorld(mx: number, my: number): [number, number] {
  const wx = MAP_MIN_X + (mx / CANVAS_W) * (MAP_MAX_X - MAP_MIN_X);
  const wz = MAP_MIN_Z + (my / CANVAS_H) * (MAP_MAX_Z - MAP_MIN_Z);
  return [wx, wz];
}

const CROWD_OPTIONS: Array<{ id: CrowdPreset; label: string }> = [
  { id: 'off_peak', label: 'Off-Peak' },
  { id: 'lunch_rush', label: 'Lunch' },
  { id: 'dinner_peak', label: 'Dinner' },
];

export function HawkerMinimap({
  frustum,
  selectedElementId,
  onPanToWorld,
  onSelectElementById,
}: HawkerMinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDraggingRef = useRef(false);
  const [collapsed, setCollapsed] = useState(false);

  const {
    centreCatalog,
    heatmapEnabled,
    setHeatmapEnabled,
    heatmap3DEnabled,
    setHeatmap3DEnabled,
    heatmapPoints,
    crowdPreset,
    applyCrowdPreset,
    getStallQueueStats,
  } = useHawkerStore();

  // Draw 103-unit Maxwell floorplan, Toilet, empty grey booths, heatmap & camera view frustum
  useEffect(() => {
    if (collapsed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== CANVAS_W * dpr || canvas.height !== CANVAS_H * dpr) {
      canvas.width = CANVAS_W * dpr;
      canvas.height = CANVAS_H * dpr;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Background (plaza perimeter)
    ctx.fillStyle = '#0c0d10';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // 2. Main Hawker Pavilion Floor Footprint (-32..32, -17..17)
    const [slabX1, slabY1] = worldToMap(-32, -17);
    const [slabX2, slabY2] = worldToMap(32, 17);
    ctx.fillStyle = '#181a20';
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1;
    ctx.fillRect(slabX1, slabY1, slabX2 - slabX1, slabY2 - slabY1);
    ctx.strokeRect(slabX1, slabY1, slabX2 - slabX1, slabY2 - slabY1);

    // Central Cross-Aisle dividers separating West Wing and East Wing
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    const [aisleLeftX] = worldToMap(-2.35, 0);
    const [aisleRightX] = worldToMap(2.35, 0);
    ctx.moveTo(aisleLeftX, slabY1);
    ctx.lineTo(aisleLeftX, slabY2);
    ctx.moveTo(aisleRightX, slabY1);
    ctx.lineTo(aisleRightX, slabY2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Entrance arrows (Kadayanallur St West + Maxwell Rd SE)
    ctx.fillStyle = '#10b981';
    ctx.font = '700 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const [entWestX, entWestY] = worldToMap(-33.1, -8.4);
    ctx.fillText('→', entWestX, entWestY);
    const [entEastX, entEastY] = worldToMap(33.1, 2.8);
    ctx.fillText('←', entEastX, entEastY);

    // 3. Customer Heatmap Thermal Layer
    if (heatmapEnabled) {
      for (const pt of heatmapPoints as HeatmapPoint[]) {
        const [px, py] = worldToMap(pt.x, pt.z);
        const pr = pt.radius * SCALE_X * 1.1;
        const grad = ctx.createRadialGradient(px, py, 0, px, py, pr);
        if (pt.intensity >= 0.72) {
          grad.addColorStop(0, `rgba(239, 68, 68, ${0.62 * pt.intensity})`);
          grad.addColorStop(0.55, `rgba(245, 158, 11, ${0.32 * pt.intensity})`);
          grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
        } else if (pt.intensity >= 0.42) {
          grad.addColorStop(0, `rgba(245, 158, 11, ${0.5 * pt.intensity})`);
          grad.addColorStop(0.55, `rgba(234, 179, 8, ${0.22 * pt.intensity})`);
          grad.addColorStop(1, 'rgba(234, 179, 8, 0)');
        } else {
          grad.addColorStop(0, `rgba(20, 184, 166, ${0.4 * pt.intensity})`);
          grad.addColorStop(1, 'rgba(20, 184, 166, 0)');
        }
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4a. Bottom-Left Public Restrooms / Toilet Block
    {
      const [wx, wy] = worldToMap(
        MAXWELL_TOILET_SPEC.position[0],
        MAXWELL_TOILET_SPEC.position[2]
      );
      const tw = MAXWELL_TOILET_SPEC.width * SCALE_X;
      const th = MAXWELL_TOILET_SPEC.depth * SCALE_Y;
      const isSelected = selectedElementId === MAXWELL_TOILET_SPEC.id;
      ctx.fillStyle = isSelected ? '#64748b' : '#27272a';
      ctx.strokeStyle = isSelected ? '#ffffff' : '#52525b';
      ctx.lineWidth = isSelected ? 1.5 : 0.9;
      ctx.fillRect(wx - tw / 2, wy - th / 2, tw, th);
      ctx.strokeRect(wx - tw / 2, wy - th / 2, tw, th);
      ctx.fillStyle = '#a1a1aa';
      ctx.font = '600 6px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('WC', wx, wy);
    }

    // 4b. Unlisted / Empty Grey Stalls (74 units)
    for (const slot of MAXWELL_EMPTY_UNITS) {
      const [sx, sy] = worldToMap(slot.position[0], slot.position[2]);
      const w = Math.max(6.5, 2.24 * slot.widthScale * SCALE_X);
      const h = Math.max(6.2, 1.9 * SCALE_Y);
      const isSelected = selectedElementId === slot.id;

      ctx.fillStyle = isSelected ? '#94a3b8' : '#3f3f46';
      ctx.strokeStyle = isSelected ? '#ffffff' : '#52525b';
      ctx.lineWidth = isSelected ? 1.4 : 0.7;
      ctx.fillRect(sx - w / 2, sy - h / 2, w, h);
      ctx.strokeRect(sx - w / 2, sy - h / 2, w, h);

      ctx.fillStyle = isSelected ? '#09090b' : '#a1a1aa';
      ctx.font = '500 5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(slot.unitCode.slice(-2), sx, sy + 0.3);
    }

    // 4c. Verified Active Hawker Stalls (29 units)
    for (const entry of centreCatalog) {
      const stall = entry.stall;
      const [sx, sy] = worldToMap(stall.position[0], stall.position[2]);
      const stats = getStallQueueStats(stall.id);
      const isSelected = selectedElementId === stall.id;
      const w = Math.max(6.5, 2.24 * (stall.widthScale || 1) * SCALE_X);
      const h = Math.max(6.5, 1.9 * SCALE_Y);

      const queueColor =
        stats.activeCount >= 6
          ? '#ef4444'
          : stats.activeCount >= 3
            ? '#f59e0b'
            : '#10b981';

      ctx.fillStyle = isSelected ? '#fbbf24' : 'rgba(24, 24, 27, 0.96)';
      ctx.strokeStyle = isSelected ? '#ffffff' : queueColor;
      ctx.lineWidth = isSelected ? 1.6 : 1.1;
      ctx.fillRect(sx - w / 2, sy - h / 2, w, h);
      ctx.strokeRect(sx - w / 2, sy - h / 2, w, h);

      ctx.fillStyle = isSelected ? '#09090b' : '#fafaf9';
      ctx.font = '700 5.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(stall.unitCode.slice(-2), sx, sy + 0.3);

      // Directional queue dots along stall counter facing (North -Z or South +Z)
      const dotCount = Math.min(6, stats.activeCount);
      const dirX = Math.sin(stall.rotationY);
      const dirZ = Math.cos(stall.rotationY);
      const perpX = dirZ;
      const perpZ = -dirX;
      for (let i = 0; i < dotCount; i++) {
        const depth = Math.floor(i / 2);
        const lane = i % 2 === 0 ? -1.8 : 1.8;
        const dx = sx + dirX * (w / 2 + 2.1 + depth * 2.1) + perpX * lane;
        const dy = sy + dirZ * (h / 2 + 2.1 + depth * 2.1) + perpZ * lane;
        ctx.fillStyle = queueColor;
        ctx.beginPath();
        ctx.arc(dx, dy, 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Dining Tables (along North and South main corridors)
    for (const table of TABLE_PLACEMENTS) {
      const [tx, ty] = worldToMap(table.position[0], table.position[2]);
      const isSelected = selectedElementId === table.id;
      ctx.fillStyle = isSelected
        ? '#38bdf8'
        : table.hasMealTray
          ? 'rgba(214, 211, 209, 0.72)'
          : 'rgba(168, 162, 158, 0.42)';
      if (table.style === 'roundMarble') {
        ctx.beginPath();
        ctx.arc(tx, ty, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const tw = table.style === 'communal6' ? 6.5 : 4.8;
        const th = 4.0;
        ctx.fillRect(tx - tw / 2, ty - th / 2, tw, th);
      }
    }

    // 6. Tray Return Stations (Central Cross-Aisle North & South)
    for (const tr of TRAY_RETURN_SPECS) {
      const [rx, ry] = worldToMap(tr.position[0], tr.position[2]);
      const isSelected = selectedElementId === tr.id;
      ctx.fillStyle = isSelected ? '#34d399' : '#059669';
      ctx.fillRect(rx - 5.5, ry - 2.6, 11, 5.2);
      ctx.strokeStyle = '#a7f3d0';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(rx - 5.5, ry - 2.6, 11, 5.2);
    }

    // 6b. Side-Aisle Self-Order Kiosks
    for (const kiosk of SELF_ORDER_KIOSK_SPECS) {
      const [kx, ky] = worldToMap(kiosk.position[0], kiosk.position[2]);
      const isSelected = selectedElementId === kiosk.id;
      ctx.fillStyle = isSelected ? '#fbbf24' : '#38bdf8';
      ctx.fillRect(kx - 3.2, ky - 3.2, 6.4, 6.4);
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(kx - 3.2, ky - 3.2, 6.4, 6.4);
    }

    // 7. Camera View Frustum & Position Relative to Entire Hawker Centre
    if (frustum && frustum.frustumPolygon.length === 4) {
      const pts = frustum.frustumPolygon.map(([fx, fz]) => worldToMap(fx, fz));
      const [cx, cy] = worldToMap(frustum.camX, frustum.camZ);
      const [tx, ty] = worldToMap(frustum.targetX, frustum.targetZ);

      ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      ctx.lineTo(pts[1][0], pts[1][1]);
      ctx.lineTo(pts[2][0], pts[2][1]);
      ctx.lineTo(pts[3][0], pts[3][1]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(251, 191, 36, 0.42)';
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(pts[0][0], pts[0][1]);
      ctx.moveTo(cx, cy);
      ctx.lineTo(pts[1][0], pts[1][1]);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx - 3, ty);
      ctx.lineTo(tx + 3, ty);
      ctx.moveTo(tx, ty - 3);
      ctx.lineTo(tx, ty + 3);
      ctx.stroke();

      const clampedCx = Math.max(4, Math.min(CANVAS_W - 4, cx));
      const clampedCy = Math.max(4, Math.min(CANVAS_H - 4, cy));
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(clampedCx, clampedCy, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }, [
    centreCatalog,
    collapsed,
    frustum,
    getStallQueueStats,
    heatmapEnabled,
    heatmapPoints,
    selectedElementId,
  ]);

  const handlePointerPan = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const my = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    const [wx, wz] = mapToWorld(mx, my);
    onPanToWorld(wx, wz);
  };

  return (
    <div className="pointer-events-auto rounded-xl border border-white/15 bg-zinc-950/92 shadow-2xl text-stone-100 w-[284px]">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/10">
        <div className="flex items-center gap-1.5 text-xs font-medium text-stone-200 whitespace-nowrap">
          <MapIcon className="h-3.5 w-3.5 text-amber-400" />
          <span>103-Stall Floorplan</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              const next = !heatmapEnabled;
              setHeatmapEnabled(next);
              setHeatmap3DEnabled(next);
            }}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
              heatmapEnabled
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-zinc-900 text-stone-400 border border-white/10 hover:text-stone-200'
            }`}
            title="Toggle customer heatmap on 2D map & 3D floor"
          >
            <Flame className="h-3 w-3" />
            Heat
          </button>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand overhead map' : 'Collapse overhead map'}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-stone-400 hover:bg-zinc-800 hover:text-white transition-colors cursor-pointer"
          >
            {collapsed ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-2.5 space-y-2">
          {/* Interactive 2D Canvas */}
          <div className="relative overflow-hidden rounded-lg border border-white/10">
            <canvas
              ref={canvasRef}
              style={{ width: `${CANVAS_W}px`, height: `${CANVAS_H}px` }}
              className="block cursor-crosshair touch-none"
              onPointerDown={(e) => {
                isDraggingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                handlePointerPan(e);
              }}
              onPointerMove={(e) => {
                if (!isDraggingRef.current) return;
                handlePointerPan(e);
              }}
              onPointerUp={(e) => {
                isDraggingRef.current = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
            />
            <div className="pointer-events-none absolute bottom-1 left-1.5 right-1.5 flex items-center justify-between text-[9px] text-stone-400">
              <span>Grey: unlisted · WC bottom-left</span>
              <span className="text-amber-300">Frustum</span>
            </div>
          </div>

          {/* Crowd Level & 3D Overlay Controls */}
          <div className="flex items-center justify-between gap-1 rounded-lg bg-zinc-900 p-0.5 border border-white/10">
            {CROWD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => applyCrowdPreset(opt.id)}
                className={`flex-1 rounded-md py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  crowdPreset === opt.id
                    ? 'bg-zinc-700 text-amber-300'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Scrollable Active Stall Queue Strip (29 verified stalls) */}
          <div className="grid grid-cols-5 gap-1 max-h-[104px] overflow-y-auto pr-0.5">
            {centreCatalog.map((entry) => {
              const stall = entry.stall;
              const stats = getStallQueueStats(stall.id);
              const busyClass =
                stats.activeCount >= 6
                  ? 'border-red-500/40 text-red-300'
                  : stats.activeCount >= 3
                    ? 'border-amber-500/40 text-amber-300'
                    : 'border-emerald-500/35 text-emerald-300';
              return (
                <button
                  key={stall.id}
                  type="button"
                  onClick={() => onSelectElementById(stall.id)}
                  className={`rounded-md border bg-zinc-900/90 px-1 py-1 text-center transition-colors hover:bg-zinc-800 cursor-pointer ${busyClass} ${
                    selectedElementId === stall.id ? 'ring-1 ring-amber-400' : ''
                  }`}
                  title={`${stall.unitCode} ${stall.name}: ${stats.activeCount} in queue (~${stats.estWaitMinutes}m)`}
                >
                  <div className="flex items-center justify-between gap-0.5">
                    <span className="font-mono-tabular text-[9px] text-stone-400">
                      {stall.unitCode.slice(-2)}
                    </span>
                    <span className="font-mono-tabular text-[10px] font-semibold">
                      {stats.activeCount}
                    </span>
                  </div>
                  <div className="mt-0.5 flex justify-center min-h-[7px]">
                    <QueueDots
                      count={stats.activeCount}
                      maxDots={4}
                      size="xs"
                      showLabel={false}
                      tone="dark"
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Thermal Scale Legend + 3D Floor Toggle */}
          <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] text-stone-400">
            <div className="flex items-center gap-1.5">
              <span>Low</span>
              <span
                className="inline-block h-1.5 w-14 rounded-sm"
                style={{
                  background:
                    'linear-gradient(90deg, #14b8a6 0%, #f59e0b 55%, #ef4444 100%)',
                }}
              />
              <span>Peak</span>
            </div>
            <button
              type="button"
              onClick={() => setHeatmap3DEnabled(!heatmap3DEnabled)}
              className="text-stone-300 hover:text-amber-300 underline-offset-2 hover:underline cursor-pointer whitespace-nowrap"
            >
              3D Heat: {heatmap3DEnabled ? 'On' : 'Off'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
