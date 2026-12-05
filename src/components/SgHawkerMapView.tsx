import { useEffect, useMemo, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  ColorScheme,
  Map as GoogleMap,
  useApiLoadingStatus,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  Box,
  Compass,
  MapPin,
  Monitor,
  Moon,
  RotateCcw,
  Satellite,
  Search,
  Smartphone,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  SG_COFFEESHOP_COUNT,
  SG_HAWKER_CENTRE_COUNT,
  SG_HAWKER_CENTRES,
  SG_HAWKER_REGIONS,
} from '../data/sgHawkerCentres';
import { estimateCentreQueueTotal } from '../data/hawkerCatalog';
import { useHawkerStore } from '../context/HawkerStoreContext';
import { HawkerRegion, SgHawkerCentre, VenueType } from '../types/hawker';
import { QueueDots } from './QueueDots';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const SG_DEFAULT_CENTER = { lat: 1.348, lng: 103.82 };
const SG_DEFAULT_ZOOM = 11.7;

type SgMapTheme = 'dark' | 'light' | 'satellite';

interface CameraTargetCommand {
  center: { lat: number; lng: number };
  zoom: number;
  seq: number;
}

const REGION_CAMERA_PRESETS: Record<
  'All' | HawkerRegion,
  { center: { lat: number; lng: number }; zoom: number }
> = {
  All: { center: SG_DEFAULT_CENTER, zoom: SG_DEFAULT_ZOOM },
  City: { center: { lat: 1.284, lng: 103.844 }, zoom: 14.2 },
  Central: { center: { lat: 1.318, lng: 103.832 }, zoom: 13.0 },
  East: { center: { lat: 1.326, lng: 103.928 }, zoom: 13.0 },
  North: { center: { lat: 1.434, lng: 103.806 }, zoom: 13.2 },
  'North-East': { center: { lat: 1.384, lng: 103.882 }, zoom: 13.0 },
  West: { center: { lat: 1.338, lng: 103.726 }, zoom: 12.8 },
};

function SgMapControllerBridge({
  cameraCommand,
  zoomDeltaRequest,
}: {
  cameraCommand: CameraTargetCommand | null;
  zoomDeltaRequest: { delta: number; seq: number } | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map || !cameraCommand) return;
    map.panTo(cameraCommand.center);
    map.setZoom(cameraCommand.zoom);
  }, [map, cameraCommand]);

  useEffect(() => {
    if (!map || !zoomDeltaRequest) return;
    const current = map.getZoom() ?? SG_DEFAULT_ZOOM;
    const next = Math.max(10.5, Math.min(18, current + zoomDeltaRequest.delta));
    map.setZoom(next);
  }, [map, zoomDeltaRequest]);

  return null;
}

function SgMapStatusBanner() {
  const status = useApiLoadingStatus();

  if (status === APILoadingStatus.LOADING || status === APILoadingStatus.NOT_LOADED) {
    return (
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-zinc-950/65">
        <div className="rounded-xl border border-white/15 bg-zinc-950/95 px-4 py-2.5 text-xs font-medium text-stone-200 shadow-xl">
          Loading Singapore Google Map...
        </div>
      </div>
    );
  }

  if (
    status === APILoadingStatus.FAILED ||
    status === APILoadingStatus.AUTH_FAILURE
  ) {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-950/85 p-6">
        <div className="max-w-md rounded-2xl border border-amber-500/35 bg-zinc-900 p-5 text-center space-y-2 shadow-2xl">
          <div className="font-display text-base font-bold text-amber-300">
            Google Maps Unavailable
          </div>
          <p className="text-xs text-stone-300 leading-relaxed">
            Could not initialize Google Maps tiles for Singapore. You can still browse all 126 hawker centres in the directory panel on the left and enter any 3D hawker hall.
          </p>
        </div>
      </div>
    );
  }

  return null;
}

export function SgHawkerMapView() {
  const {
    activeCentreId,
    activeCentre,
    selectHawkerCentre,
    centreQueueTotals,
    crowdPreset,
    setWorkspaceView,
  } = useHawkerStore();

  const [venueTypeFilter, setVenueTypeFilter] = useState<'all' | VenueType>('all');
  const [regionFilter, setRegionFilter] = useState<'All' | HawkerRegion>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [mapTheme, setMapTheme] = useState<SgMapTheme>('dark');
  const [focusedCentreId, setFocusedCentreId] = useState<string>(activeCentreId);
  const [hoveredCentreId, setHoveredCentreId] = useState<string | null>(null);
  const [cameraCommand, setCameraCommand] = useState<CameraTargetCommand | null>(
    null
  );
  const [zoomDeltaRequest, setZoomDeltaRequest] = useState<{
    delta: number;
    seq: number;
  } | null>(null);

  const filteredCentres = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SG_HAWKER_CENTRES.filter((c) => {
      if (venueTypeFilter !== 'all' && c.venueType !== venueTypeFilter) return false;
      if (regionFilter !== 'All' && c.region !== regionFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q) ||
        (c.address?.toLowerCase().includes(q) ?? false) ||
        (c.postalCode?.toLowerCase().includes(q) ?? false) ||
        (c.nearestMrt?.station.toLowerCase().includes(q) ?? false) ||
        (c.notableDishes?.some((d) => d.toLowerCase().includes(q)) ?? false) ||
        (c.verifiedStalls?.some(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.unitCode.toLowerCase().includes(q) ||
            s.cuisine.toLowerCase().includes(q)
        ) ??
          false)
      );
    });
  }, [regionFilter, searchQuery, venueTypeFilter]);

  const filteredIdSet = useMemo(
    () => new Set(filteredCentres.map((c) => c.id)),
    [filteredCentres]
  );

  const focusedCentre: SgHawkerCentre = useMemo(
    () =>
      SG_HAWKER_CENTRES.find((c) => c.id === focusedCentreId) ?? activeCentre,
    [activeCentre, focusedCentreId]
  );

  const getQueueTotal = (centreId: string) =>
    centreQueueTotals[centreId] ?? estimateCentreQueueTotal(centreId, crowdPreset);

  const focusOnCentre = (centre: SgHawkerCentre) => {
    setFocusedCentreId(centre.id);
    setCameraCommand({
      center: { lat: centre.lat, lng: centre.lng },
      zoom: 15.2,
      seq: Date.now(),
    });
  };

  const applyRegionZoom = (region: 'All' | HawkerRegion) => {
    setRegionFilter(region);
    const preset = REGION_CAMERA_PRESETS[region];
    setCameraCommand({
      center: preset.center,
      zoom: preset.zoom,
      seq: Date.now(),
    });
  };

  const triggerZoom = (delta: number) => {
    setZoomDeltaRequest({ delta, seq: Date.now() });
  };

  const mapColorScheme =
    mapTheme === 'light' ? ColorScheme.LIGHT : ColorScheme.DARK;
  const mapTypeId = mapTheme === 'satellite' ? 'hybrid' : 'roadmap';

  return (
    <div className="fixed inset-0 z-20 bg-[#070b12] text-stone-100 pt-16 pb-4 px-3 sm:px-5 overflow-hidden flex flex-col lg:flex-row gap-4">
      {/* Left Directory Rail (126 Singapore Hawker Centres) */}
      <aside className="w-full lg:w-[375px] h-[38vh] lg:h-full rounded-2xl border border-white/12 bg-zinc-950/92 flex flex-col overflow-hidden shrink-0 shadow-2xl">
        <div className="p-3.5 border-b border-white/10 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-stone-50">
                Singapore Venue Directory
              </h2>
              <p className="text-[11px] text-stone-400 font-mono-tabular">
                {SG_HAWKER_CENTRE_COUNT} Hawker Centres · {SG_COFFEESHOP_COUNT} Coffeeshops
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const maxwell = SG_HAWKER_CENTRES.find(
                  (c) => c.id === 'maxwell-food-centre'
                );
                if (maxwell) focusOnCentre(maxwell);
              }}
              className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Maxwell Flagship
            </button>
          </div>

          {/* Venue Type Tabs (All / Hawker Centres / Coffeeshops) */}
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-zinc-900 p-0.5 border border-white/10">
            <button
              type="button"
              onClick={() => setVenueTypeFilter('all')}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                venueTypeFilter === 'all'
                  ? 'bg-amber-500 text-zinc-950 font-semibold'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              All ({SG_HAWKER_CENTRES.length})
            </button>
            <button
              type="button"
              onClick={() => setVenueTypeFilter('hawker_centre')}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                venueTypeFilter === 'hawker_centre'
                  ? 'bg-amber-500 text-zinc-950 font-semibold'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              Hawkers ({SG_HAWKER_CENTRE_COUNT})
            </button>
            <button
              type="button"
              onClick={() => setVenueTypeFilter('coffeeshop')}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                venueTypeFilter === 'coffeeshop'
                  ? 'bg-amber-500 text-zinc-950 font-semibold'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              Coffeeshops ({SG_COFFEESHOP_COUNT})
            </button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search venue, postal code, MRT, or stall (#01-10)..."
              className="w-full rounded-lg border border-white/12 bg-zinc-900 pl-8 pr-3 py-1.5 text-xs text-stone-100 placeholder:text-stone-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          {/* Region Filter Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => applyRegionZoom('All')}
              className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                regionFilter === 'All'
                  ? 'bg-amber-500 text-zinc-950 font-semibold'
                  : 'bg-zinc-900 text-stone-300 hover:bg-zinc-800'
              }`}
            >
              All ({SG_HAWKER_CENTRES.length})
            </button>
            {SG_HAWKER_REGIONS.map((r) => (
              <button
                key={r.region}
                type="button"
                onClick={() => applyRegionZoom(r.region)}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1 ${
                  regionFilter === r.region
                    ? 'bg-zinc-700 text-white font-semibold'
                    : 'bg-zinc-900 text-stone-300 hover:bg-zinc-800'
                }`}
              >
                <span
                  className="inline-block h-1.5 w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: r.color }}
                />
                <span>{r.region}</span>
                <span className="font-mono-tabular opacity-75">({r.count})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Directory List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {filteredCentres.length === 0 ? (
            <div className="py-10 text-center text-xs text-stone-500">
              No hawker centres match your search.
            </div>
          ) : (
            filteredCentres.map((centre) => {
              const isFocused = focusedCentre.id === centre.id;
              const isActiveIn3D = activeCentreId === centre.id;
              const qTotal = getQueueTotal(centre.id);
              return (
                <button
                  key={centre.id}
                  type="button"
                  onClick={() => focusOnCentre(centre)}
                  className={`w-full rounded-xl border p-2.5 text-left transition-colors cursor-pointer space-y-1 ${
                    isFocused
                      ? 'border-amber-500/70 bg-amber-500/12'
                      : 'border-white/8 bg-zinc-900/55 hover:border-white/20 hover:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-stone-100 truncate">
                        {centre.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-stone-400 mt-0.5">
                        <span className={centre.venueType === 'coffeeshop' ? 'text-sky-300 font-medium' : 'text-amber-300 font-medium'}>
                          {centre.venueType === 'coffeeshop' ? 'Coffeeshop' : 'Hawker'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span style={{ color: centre.themeColor }}>{centre.region}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{centre.stallCount} stalls</span>
                        {centre.postalCode && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular text-stone-400">S{centre.postalCode}</span>
                          </>
                        )}
                        {isActiveIn3D && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-400 font-semibold">Loaded in 3D</span>
                          </>
                        )}
                      </div>
                      {centre.address && (
                        <div className="text-[11px] text-stone-500 truncate mt-0.5">
                          {centre.address}
                        </div>
                      )}
                    </div>
                    <QueueDots
                      count={Math.min(12, Math.max(1, Math.round(qTotal / 4)))}
                      maxDots={6}
                      size="xs"
                      showLabel={false}
                      tone="dark"
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Main Custom-Styled Google Maps Singapore Canvas */}
      <div className="relative flex-1 min-h-[340px] h-full rounded-2xl border border-white/12 bg-[#070d18] overflow-hidden shadow-2xl">
        {/* Top-Right Map Theme Switcher & Zoom Controls */}
        <div className="absolute top-3 right-3 z-20 flex flex-wrap items-center justify-end gap-1.5">
          <div className="hidden md:flex items-center gap-2 rounded-xl border border-white/12 bg-zinc-950/90 px-3 py-1.5 text-[11px] text-stone-300 shadow-lg">
            <Compass className="h-3.5 w-3.5 text-amber-400" />
            <span className="font-mono-tabular">Singapore · {filteredCentres.length} Pins</span>
          </div>

          <div
            className="flex items-center rounded-xl border border-white/12 bg-zinc-950/92 p-0.5 shadow-lg"
            role="group"
            aria-label="Google Map visual theme"
          >
            <button
              type="button"
              onClick={() => setMapTheme('dark')}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mapTheme === 'dark'
                  ? 'bg-amber-500 text-zinc-950 font-semibold'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              <Moon className="h-3 w-3" />
              Dark
            </button>
            <button
              type="button"
              onClick={() => setMapTheme('light')}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mapTheme === 'light'
                  ? 'bg-amber-500 text-zinc-950 font-semibold'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              <Sun className="h-3 w-3" />
              Light
            </button>
            <button
              type="button"
              onClick={() => setMapTheme('satellite')}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                mapTheme === 'satellite'
                  ? 'bg-amber-500 text-zinc-950 font-semibold'
                  : 'text-stone-300 hover:text-white'
              }`}
            >
              <Satellite className="h-3 w-3" />
              Satellite
            </button>
          </div>

          <div className="flex items-center rounded-xl border border-white/12 bg-zinc-950/92 p-0.5 shadow-lg">
            <button
              type="button"
              onClick={() => triggerZoom(1)}
              aria-label="Zoom in map"
              className="h-8 w-8 rounded-lg flex items-center justify-center text-stone-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => triggerZoom(-1)}
              aria-label="Zoom out map"
              className="h-8 w-8 rounded-lg flex items-center justify-center text-stone-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => applyRegionZoom('All')}
              aria-label="Reset Singapore map view"
              className="h-8 w-8 rounded-lg flex items-center justify-center text-stone-300 hover:bg-zinc-800 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Google Maps Platform Map Instance */}
        {!GOOGLE_MAPS_API_KEY ? (
          <div className="flex h-full w-full items-center justify-center bg-zinc-950 p-6">
            <div className="max-w-md rounded-2xl border border-amber-500/35 bg-zinc-900 p-5 text-center space-y-2">
              <div className="font-display text-base font-bold text-amber-300">
                Google Maps API Key Not Configured
              </div>
              <p className="text-xs text-stone-300">
                Browse any of the 126 Singapore hawker centres from the left list and open them in the 3D viewport, Kiosk, or Mobile ordering view.
              </p>
            </div>
          </div>
        ) : (
          <APIProvider
            apiKey={GOOGLE_MAPS_API_KEY}
            language="en"
            region="SG"
            libraries={['marker']}
          >
            <SgMapStatusBanner />
            <GoogleMap
              defaultCenter={SG_DEFAULT_CENTER}
              defaultZoom={SG_DEFAULT_ZOOM}
              mapId="DEMO_MAP_ID"
              colorScheme={mapColorScheme}
              mapTypeId={mapTypeId}
              gestureHandling="greedy"
              disableDefaultUI
              clickableIcons={false}
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              className="w-full h-full"
              style={{ width: '100%', height: '100%' }}
            >
              <SgMapControllerBridge
                cameraCommand={cameraCommand}
                zoomDeltaRequest={zoomDeltaRequest}
              />

              {SG_HAWKER_CENTRES.map((centre) => {
                const matchesFilter = filteredIdSet.has(centre.id);
                const isFocused = focusedCentre.id === centre.id;
                const isHovered = hoveredCentreId === centre.id;
                const isLoaded = activeCentreId === centre.id;
                const qTotal = getQueueTotal(centre.id);
                const heatDotColor =
                  qTotal >= 32
                    ? '#ef4444'
                    : qTotal >= 18
                      ? '#f59e0b'
                      : '#10b981';

                const zIndex = isFocused
                  ? 50
                  : isLoaded
                    ? 40
                    : isHovered
                      ? 35
                      : matchesFilter
                        ? 10
                        : 1;

                return (
                  <AdvancedMarker
                    key={centre.id}
                    position={{ lat: centre.lat, lng: centre.lng }}
                    zIndex={zIndex}
                    title={`${centre.name} (${centre.region})`}
                    onClick={() => focusOnCentre(centre)}
                    onMouseEnter={() => setHoveredCentreId(centre.id)}
                    onMouseLeave={() => setHoveredCentreId(null)}
                  >
                    <div
                      className={`relative flex flex-col items-center select-none transition-transform duration-150 ${
                        matchesFilter ? 'opacity-100' : 'opacity-20'
                      } ${isFocused || isHovered ? 'scale-125' : 'scale-100'}`}
                    >
                      {(isFocused || isHovered || isLoaded) && (
                        <div
                          className={`mb-1 whitespace-nowrap rounded-lg border px-2 py-0.5 text-[11px] font-semibold shadow-lg ${
                            isFocused
                              ? 'border-amber-400 bg-zinc-950/95 text-amber-200'
                              : isLoaded
                                ? 'border-emerald-400 bg-zinc-950/95 text-emerald-200'
                                : 'border-white/25 bg-zinc-950/92 text-stone-100'
                          }`}
                        >
                          <span>{centre.name}</span>
                          <span className="ml-1.5 font-mono-tabular opacity-80">
                            · {qTotal}q
                          </span>
                        </div>
                      )}

                      <div
                        className={`relative flex items-center justify-center rounded-full border-2 shadow-md transition-all ${
                          isFocused
                            ? 'h-5 w-5 border-amber-300 ring-4 ring-amber-400/35'
                            : isLoaded
                              ? 'h-4 w-4 border-emerald-300 ring-3 ring-emerald-400/30'
                              : 'h-3.5 w-3.5 border-zinc-950'
                        }`}
                        style={{
                          backgroundColor: isFocused
                            ? '#ffffff'
                            : centre.themeColor,
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: heatDotColor }}
                        />
                      </div>
                    </div>
                  </AdvancedMarker>
                );
              })}
            </GoogleMap>
          </APIProvider>
        )}

        {/* Bottom-Right Selected Hawker Centre Action Card */}
        <div className="pointer-events-auto absolute bottom-3 left-3 right-3 sm:left-auto sm:w-[410px] z-20 rounded-2xl border border-white/15 bg-zinc-950/94 p-4 shadow-2xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-stone-400">
                <MapPin
                  className="h-3.5 w-3.5 shrink-0"
                  style={{ color: focusedCentre.themeColor }}
                />
                <span
                  style={{ color: focusedCentre.themeColor }}
                  className="font-semibold"
                >
                  {focusedCentre.region} Region
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {focusedCentre.lat.toFixed(4)}°N, {focusedCentre.lng.toFixed(4)}°E
                </span>
              </div>
              <h3 className="mt-1 font-display text-lg font-bold text-stone-50 leading-snug">
                {focusedCentre.name}
              </h3>
              {focusedCentre.address && (
                <div className="mt-0.5 text-xs text-stone-300">
                  {focusedCentre.address}
                  {focusedCentre.postalCode && !focusedCentre.address.includes(focusedCentre.postalCode)
                    ? ` · S${focusedCentre.postalCode}`
                    : ''}
                </div>
              )}
              {focusedCentre.nearestMrt && (
                <div className="mt-1 text-[11px] text-stone-400">
                  <span className="font-medium text-stone-200">
                    {focusedCentre.nearestMrt.station} ({focusedCentre.nearestMrt.code}) {focusedCentre.nearestMrt.exit}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono-tabular">{focusedCentre.nearestMrt.walkMinutes}m walk</span>
                  <span aria-hidden="true"> · </span>
                  <span className={focusedCentre.nearestMrt.sheltered ? 'text-emerald-400 font-medium' : 'text-amber-300'}>
                    {focusedCentre.nearestMrt.sheltered ? 'Sheltered' : 'Partial Shelter'}
                  </span>
                </div>
              )}
              {focusedCentre.verifiedStalls && focusedCentre.verifiedStalls.length > 0 ? (
                <div className="mt-2 pt-2 border-t border-white/10 space-y-1 max-h-28 overflow-y-auto pr-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-stone-400">
                    Verified Grouped Stall Roster ({focusedCentre.verifiedStalls.length})
                  </div>
                  {focusedCentre.verifiedStalls.map((st) => (
                    <div
                      key={`${st.unitCode}-${st.name}`}
                      className="flex items-center justify-between gap-2 text-[11px] py-0.5 border-b border-white/5 last:border-b-0"
                    >
                      <div className="min-w-0 truncate text-stone-200">
                        <span className="font-mono-tabular font-semibold text-amber-300 mr-1.5">
                          {st.unitCode}
                        </span>
                        <span>{st.name}</span>
                      </div>
                      <span className="text-[10px] text-stone-400 shrink-0">
                        {st.provenance}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                focusedCentre.notableDishes &&
                focusedCentre.notableDishes.length > 0 && (
                  <div className="mt-1.5 text-[11px] text-amber-200/90">
                    Notable: {focusedCentre.notableDishes.slice(0, 3).join(' · ')}
                  </div>
                )
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-zinc-900/80 px-3 py-2 text-xs">
            <div className="text-stone-400">Live Queue Crowd</div>
            <QueueDots
              count={Math.min(
                12,
                Math.max(1, Math.round(getQueueTotal(focusedCentre.id) / 4))
              )}
              maxDots={8}
              size="sm"
              tone="dark"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => selectHawkerCentre(focusedCentre.id, true)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Box className="h-3.5 w-3.5" />
              Enter 3D Centre
            </button>
            <button
              type="button"
              onClick={() => {
                selectHawkerCentre(focusedCentre.id, false);
                setWorkspaceView('kiosk');
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-zinc-900 px-3 py-2.5 text-xs font-semibold text-stone-100 hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Monitor className="h-3.5 w-3.5 text-emerald-400" />
              Kiosk
            </button>
            <button
              type="button"
              onClick={() => {
                selectHawkerCentre(focusedCentre.id, false);
                setWorkspaceView('mobile');
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-zinc-900 px-3 py-2.5 text-xs font-semibold text-stone-100 hover:bg-zinc-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Smartphone className="h-3.5 w-3.5 text-sky-400" />
              Mobile
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
