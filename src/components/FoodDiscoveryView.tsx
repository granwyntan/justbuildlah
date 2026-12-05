import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  BarChart3,
  Clock,
  CloudRain,
  Compass,
  Footprints,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { useHawkerStore } from '../context/HawkerStoreContext';
import {
  formatCents,
  MAXWELL_EMPTY_UNITS,
  SG_PAYMENT_RAILS,
} from '../data/hawkerCatalog';
import {
  evaluateStallIntelligence,
  MRT_ORIGIN_WAYPOINTS,
} from '../data/hawkerIntelligence';
import { SG_HAWKER_CENTRES } from '../data/sgHawkerCentres';
import {
  computeWalkingDistanceMeters,
  MAXWELL_ORIGIN_WAYPOINTS,
} from '../data/maxwellLayout';
import { TABLE_PLACEMENTS } from '../scene/models/furniture';
import {
  AiAnalyticsReport,
  AiRecommendationResult,
  DayOfWeek,
  TimeOfDaySlot,
  TrialPaymentMethod,
  VisitorProfile,
} from '../types/hawker';
import { QueueDots } from './QueueDots';

type SortMode = 'smart' | 'rating' | 'wait' | 'distance';
type DietaryFilter =
  | 'All'
  | 'Halal'
  | 'Vegetarian Options'
  | 'Michelin'
  | 'Chicken & Roast'
  | 'Noodles & Porridge'
  | 'Snacks & Drinks';

interface FoodDiscoveryViewProps {
  onFocusStallIn3D: (stallId: string) => void;
}

const QUICK_AI_PROMPTS = [
  'Quick lunch under 5 mins wait near my entrance',
  'Highest rated Halal or vegetarian-friendly meal',
  'Best chicken rice without a 20-minute queue',
  'Crispy heritage snack and cold sugarcane or kopi',
];

function estimateOutdoorDistanceMeters(
  from: { latitude: number; longitude: number },
  to: { lat: number; lng: number }
): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(to.lat - from.latitude);
  const longitudeDelta = radians(to.lng - from.longitude);
  const a =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(from.latitude)) *
      Math.cos(radians(to.lat)) *
      Math.sin(longitudeDelta / 2) ** 2;
  const straightLineMeters =
    6_371_000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(straightLineMeters * 1.3);
}

export function FoodDiscoveryView({ onFocusStallIn3D }: FoodDiscoveryViewProps) {
  const {
    activeCentre,
    selectHawkerCentre,
    centreCatalog,
    stallStates,
    crowdPreset,
    hawkerContext,
    updateHawkerContext,
    getStallQueueStats,
    setWorkspaceView,
    setKioskFilterStallId,
    setActiveStallId,
    requestAiRecommendations,
    requestAiAnalytics,
  } = useHawkerStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [originId, setOriginId] = useState<string>(hawkerContext.mrtOrigin);
  const [userLocation, setUserLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [locationMessage, setLocationMessage] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('smart');
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>('All');
  const [maxWaitFilter, setMaxWaitFilter] = useState<number>(25);

  const [aiQuery, setAiQuery] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AiRecommendationResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsReport, setAnalyticsReport] = useState<AiAnalyticsReport | null>(
    null
  );
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  const originOptions = useMemo(
    () => [
      ...MRT_ORIGIN_WAYPOINTS.map((m) => ({
        id: m.id,
        label: m.label,
        position: m.position,
      })),
      ...MAXWELL_ORIGIN_WAYPOINTS.map((w) => ({
        id: w.id,
        label: w.label,
        position: w.position,
      })),
      {
        id: 'centre-entrance',
        label: `${activeCentre.name} entrance`,
        position: MAXWELL_ORIGIN_WAYPOINTS[0].position,
      },
      ...TABLE_PLACEMENTS.map((t) => ({
        id: t.id,
        label: `${t.label} (${t.zone})`,
        position: t.position,
      })),
    ],
    [activeCentre.name]
  );

  const currentOrigin = useMemo(
    () => originOptions.find((o) => o.id === originId) ?? originOptions[0],
    [activeCentre.name, originId, originOptions]
  );

  const venueDistanceMeters = useMemo(
    () => (userLocation ? estimateOutdoorDistanceMeters(userLocation, activeCentre) : 0),
    [activeCentre, userLocation]
  );

  const requestNearbySearch = () => {
    if (!navigator.geolocation) {
      setLocationMessage('Location access is not available in this browser.');
      return;
    }

    setLocating(true);
    setLocationMessage(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        const location = {
          latitude: coords.latitude,
          longitude: coords.longitude,
        };
        const inSingapore =
          location.latitude >= 1.15 &&
          location.latitude <= 1.48 &&
          location.longitude >= 103.59 &&
          location.longitude <= 104.1;
        if (!inSingapore) {
          setUserLocation(null);
          setLocationMessage('Nearby search currently covers Singapore hawker centres.');
          return;
        }

        const centres = SG_HAWKER_CENTRES.filter(
          (centre) => centre.venueType === 'hawker_centre'
        );
        const nearestCentre = centres.reduce((nearest, centre) =>
          estimateOutdoorDistanceMeters(location, centre) <
          estimateOutdoorDistanceMeters(location, nearest)
            ? centre
            : nearest
        );
        setUserLocation(location);
        selectHawkerCentre(nearestCentre.id);
        setOriginId('centre-entrance');
        setLocationMessage(`Nearest supported centre: ${nearestCentre.name}.`);
      },
      (error) => {
        setLocating(false);
        setLocationMessage(
          error.code === error.PERMISSION_DENIED
            ? 'Location permission was denied. You can still choose a centre manually.'
            : 'Could not get your location. Please try again or choose a centre manually.'
        );
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 }
    );
  };

  const enrichedStalls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const lookupStall = (id: string) => {
      const found = centreCatalog.find((c) => c.stall.id === id);
      if (!found) return null;
      return {
        id: found.stall.id,
        unitCode: found.stall.unitCode,
        name: found.stall.name,
        activeQueueCount: getStallQueueStats(found.stall.id).activeCount,
      };
    };

    return centreCatalog
      .map((entry) => {
        const stats = getStallQueueStats(entry.stall.id);
        const st = stallStates[entry.stall.id];
        const distanceMeters = computeWalkingDistanceMeters(
          currentOrigin.position,
          entry.stall.position
        ) + venueDistanceMeters;
        const walkSeconds = Math.max(4, Math.round(distanceMeters / 1.15));
        const minPriceCents = entry.dishes.reduce(
          (min, d) => Math.min(min, d.priceCents),
          entry.dishes[0]?.priceCents ?? 400
        );

        const intel = evaluateStallIntelligence({
          stallId: entry.stall.id,
          rating: entry.stall.rating,
          activeQueueCount: stats.activeCount,
          distanceMeters,
          context: hawkerContext,
          hasSgqr: st ? st.paymentConfig.paynow : entry.defaultPayment.paynow,
          lookupStall,
        });

        return {
          entry,
          stats,
          intel,
          distanceMeters,
          walkSeconds,
          minPriceCents,
          smartScore: intel.smartScore,
        };
      })
      .filter(({ entry, stats }) => {
        if (stats.estWaitMinutes > maxWaitFilter) return false;

        if (dietaryFilter === 'Halal') {
          if (!entry.stall.dietaryTags.some((t) => t.toLowerCase().includes('halal') && !t.toLowerCase().includes('non-halal'))) {
            return false;
          }
        } else if (dietaryFilter === 'Vegetarian Options') {
          if (
            !entry.stall.dietaryTags.some((t) =>
              t.toLowerCase().includes('vegetarian')
            ) &&
            !entry.stall.dietaryTags.some((t) => t.toLowerCase().includes('snack'))
          ) {
            return false;
          }
        } else if (dietaryFilter === 'Michelin') {
          if (
            !entry.stall.accolades.some((a) =>
              a.toLowerCase().includes('michelin')
            )
          ) {
            return false;
          }
        } else if (dietaryFilter === 'Chicken & Roast') {
          if (
            !/chicken|roast|duck|pork|rice/i.test(
              `${entry.stall.cuisineType} ${entry.stall.name}`
            )
          ) {
            return false;
          }
        } else if (dietaryFilter === 'Noodles & Porridge') {
          if (
            !/noodle|porridge|laksa|fish|soup|prawn|mee|kway/i.test(
              `${entry.stall.cuisineType} ${entry.stall.name} ${entry.dishes
                .map((d) => d.name)
                .join(' ')}`
            )
          ) {
            return false;
          }
        } else if (dietaryFilter === 'Snacks & Drinks') {
          if (
            !/snack|drink|kopi|dessert|juice|cake|fritter|popiah|prata|tea/i.test(
              `${entry.stall.cuisineType} ${entry.stall.dietaryTags.join(' ')}`
            )
          ) {
            return false;
          }
        }

        if (!q) return true;
        const haystack = [
          entry.stall.unitCode,
          entry.stall.name,
          entry.stall.cuisineType,
          entry.stall.tagline,
          entry.stall.reviewSummary,
          ...entry.stall.accolades,
          ...entry.stall.dietaryTags,
          ...entry.dishes.map((d) => `${d.name} ${d.description}`),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .sort((a, b) => {
        if (sortMode === 'rating') {
          return (
            b.entry.stall.rating - a.entry.stall.rating ||
            b.entry.stall.reviewCount - a.entry.stall.reviewCount
          );
        }
        if (sortMode === 'wait') {
          return (
            a.stats.estWaitMinutes - b.stats.estWaitMinutes ||
            b.entry.stall.rating - a.entry.stall.rating
          );
        }
        if (sortMode === 'distance') {
          return (
            a.distanceMeters - b.distanceMeters ||
            b.entry.stall.rating - a.entry.stall.rating
          );
        }
        return (
          b.smartScore - a.smartScore ||
          b.entry.stall.rating - a.entry.stall.rating
        );
      });
  }, [
    centreCatalog,
    currentOrigin.position,
    dietaryFilter,
    getStallQueueStats,
    hawkerContext,
    maxWaitFilter,
    searchQuery,
    sortMode,
    stallStates,
    venueDistanceMeters,
  ]);

  // Live Operational Telemetry for Crowd & Payment Analytics
  const liveTelemetry = useMemo(() => {
    let westActive = 0;
    let eastActive = 0;
    let totalTickets = 0;
    const payCounts: Record<TrialPaymentMethod, number> = {
      paynow: 0,
      nets: 0,
      card: 0,
      ewallet: 0,
      fast: 0,
      cash: 0,
    };

    centreCatalog.forEach((entry) => {
      const stats = getStallQueueStats(entry.stall.id);
      if (entry.stall.zone.startsWith('West')) westActive += stats.activeCount;
      else eastActive += stats.activeCount;

      const st = stallStates[entry.stall.id];
      if (st) {
        st.tickets.forEach((t) => {
          totalTickets++;
          payCounts[t.paymentMethod] = (payCounts[t.paymentMethod] || 0) + 1;
        });
      }
    });

    const totalActive = westActive + eastActive;
    const payShares = SG_PAYMENT_RAILS.map((rail) => ({
      id: rail.id,
      label: rail.shortLabel,
      count: payCounts[rail.id],
      pct: totalTickets > 0 ? Math.round((payCounts[rail.id] / totalTickets) * 100) : 0,
    }));

    return {
      westActive,
      eastActive,
      totalActive,
      totalTickets,
      payShares,
    };
  }, [centreCatalog, getStallQueueStats, stallStates]);

  const handleAskAi = async (customPrompt?: string) => {
    const promptToSend = (customPrompt ?? aiQuery).trim();
    if (!promptToSend && !customPrompt) return;
    if (customPrompt) setAiQuery(customPrompt);
    setAiLoading(true);
    setAiError(null);
    try {
      const result = await requestAiRecommendations({
        query: promptToSend,
        originId: currentOrigin.id,
        venueDistanceMeters,
        maxWaitMinutes: maxWaitFilter,
        dietary: dietaryFilter,
      });
      setAiResult(result);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI request failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateAnalytics = async () => {
    setAnalyticsLoading(true);
    setAnalyticsError(null);
    try {
      const report = await requestAiAnalytics();
      setAnalyticsReport(report);
    } catch (err) {
      setAnalyticsError(
        err instanceof Error ? err.message : 'AI analytics request failed.'
      );
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const orderAtStall = (stallId: string) => {
    setActiveStallId(stallId);
    setKioskFilterStallId(stallId);
    setWorkspaceView('kiosk');
  };

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-stone-100 text-stone-900 pt-16 pb-10 px-4 sm:px-6">
      <div className="mx-auto max-w-[1400px] space-y-6">
        {/* Top Header & Search Controls */}
        <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-amber-700">
                <MapPin className="h-3.5 w-3.5" />
                <span>{activeCentre.name}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-stone-500">
                  {centreCatalog.length} Active Stalls · {MAXWELL_EMPTY_UNITS.length}{' '}
                  Unlisted Grey Units
                </span>
              </div>
              <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-stone-900">
                Food Search, Ratings & Gemini AI Concierge
              </h1>
              <p className="mt-0.5 text-xs text-stone-600">
                Rank stalls by rating, live queue wait time, and estimated distance from you to a nearby Singapore hawker centre.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={requestNearbySearch}
                disabled={locating}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
              >
                {locating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <LocateFixed className="h-3.5 w-3.5" />
                )}
                {userLocation ? 'Update my location' : 'Use my location'}
              </button>
              <div className="flex items-center gap-1.5 rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5">
                <Compass className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                <label htmlFor="origin-select" className="text-[11px] text-stone-500 whitespace-nowrap">
                  From:
                </label>
                <select
                  id="origin-select"
                  value={originId}
                  onChange={(e) => {
                    setOriginId(e.target.value);
                    if (MRT_ORIGIN_WAYPOINTS.some((m) => m.id === e.target.value)) {
                      updateHawkerContext({ mrtOrigin: e.target.value });
                    }
                  }}
                  className="bg-transparent text-xs font-semibold text-stone-900 focus:outline-none max-w-[230px]"
                >
                  {originOptions
                    .filter((opt) => opt.id !== 'centre-entrance' || userLocation)
                    .map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                    ))}
                </select>
              </div>
            </div>
          </div>

          {locationMessage && (
            <p aria-live="polite" className="text-xs text-stone-600">
              {locationMessage}
              {userLocation &&
                ` · About ${(venueDistanceMeters / 1000).toFixed(1)} km to the centre`}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dish, stall, Michelin, Halal, #01-10, oyster cake..."
                className="w-full rounded-lg border border-stone-300 bg-stone-50 pl-9 pr-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="md:col-span-3 flex items-center gap-2 rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5">
              <span className="text-[11px] font-medium text-stone-500 whitespace-nowrap">
                Sort:
              </span>
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="Sort stalls"
                className="w-full bg-transparent text-xs font-semibold text-stone-900 focus:outline-none"
              >
                <option value="smart">Smart Balance (Rating + Wait + Walk)</option>
                <option value="rating">Highest Google Maps Rating</option>
                <option value="wait">Shortest Live Queue Wait</option>
                <option value="distance">Closest Walking Distance (m)</option>
              </select>
            </div>

            <div className="md:col-span-2 flex items-center gap-2 rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5">
              <span className="text-[11px] font-medium text-stone-500 whitespace-nowrap">
                Category:
              </span>
              <select
                value={dietaryFilter}
                onChange={(e) => setDietaryFilter(e.target.value as DietaryFilter)}
                aria-label="Filter by food category or dietary tag"
                className="w-full bg-transparent text-xs font-semibold text-stone-900 focus:outline-none"
              >
                <option value="All">All Stalls</option>
                <option value="Michelin">Michelin Listed</option>
                <option value="Halal">Halal</option>
                <option value="Vegetarian Options">Vegetarian-Friendly</option>
                <option value="Chicken & Roast">Chicken & Roast</option>
                <option value="Noodles & Porridge">Noodles & Porridge</option>
                <option value="Snacks & Drinks">Snacks & Drinks</option>
              </select>
            </div>

            <div className="md:col-span-2 flex items-center justify-between gap-2 rounded-lg border border-stone-300 bg-stone-50 px-3 py-1.5">
              <label
                htmlFor="max-wait-select"
                className="text-[11px] font-medium text-stone-500 whitespace-nowrap"
              >
                Max Wait:
              </label>
              <select
                id="max-wait-select"
                value={maxWaitFilter}
                onChange={(e) => setMaxWaitFilter(Number(e.target.value))}
                className="bg-transparent font-mono-tabular text-xs font-semibold text-stone-900 focus:outline-none"
              >
                <option value={5}>≤ 5 min</option>
                <option value={10}>≤ 10 min</option>
                <option value={15}>≤ 15 min</option>
                <option value={25}>Any wait</option>
              </select>
            </div>
          </div>

          {/* 8-Factor Live Context Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-stone-200 text-xs">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-stone-500 mr-1">
              8-Factor Context:
            </span>
            <select
              aria-label="Day of week"
              value={hawkerContext.dayOfWeek}
              onChange={(e) =>
                updateHawkerContext({ dayOfWeek: e.target.value as DayOfWeek })
              }
              className="rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              {(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as DayOfWeek[]).map(
                (day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                )
              )}
            </select>

            <select
              aria-label="Time of day"
              value={hawkerContext.timeOfDay}
              onChange={(e) =>
                updateHawkerContext({ timeOfDay: e.target.value as TimeOfDaySlot })
              }
              className="rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-900 focus:outline-none focus:ring-1 focus:ring-amber-500"
            >
              <option value="morning">Morning (9:30 AM)</option>
              <option value="lunch">Peak Lunch (12:30 PM)</option>
              <option value="afternoon">Afternoon (2:30 PM)</option>
              <option value="dinner">Dinner (6:30 PM)</option>
            </select>

            <div className="inline-flex rounded-lg border border-stone-300 bg-stone-50 p-0.5">
              <button
                type="button"
                onClick={() => updateHawkerContext({ weather: 'clear' })}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  hawkerContext.weather === 'clear'
                    ? 'bg-amber-500 text-zinc-950'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Sun className="h-3 w-3" />
                Clear
              </button>
              <button
                type="button"
                onClick={() => updateHawkerContext({ weather: 'rain' })}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  hawkerContext.weather === 'rain'
                    ? 'bg-sky-600 text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <CloudRain className="h-3 w-3" />
                Heavy Rain
              </button>
            </div>

            <div className="inline-flex rounded-lg border border-stone-300 bg-stone-50 p-0.5">
              <button
                type="button"
                onClick={() =>
                  updateHawkerContext({ visitorMode: 'office_regular' as VisitorProfile })
                }
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  hawkerContext.visitorMode === 'office_regular'
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                CBD Speed & Value
              </button>
              <button
                type="button"
                onClick={() =>
                  updateHawkerContext({ visitorMode: 'tourist' as VisitorProfile })
                }
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                  hawkerContext.visitorMode === 'tourist'
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Culinary Exploration
              </button>
            </div>

            {hawkerContext.weather === 'rain' && (
              <span className="text-[11px] font-medium text-sky-800 ml-auto">
                Rain Advisory: Check the selected centre’s nearest MRT and sheltered access
              </span>
            )}
          </div>
        </section>

        {/* Main 2-Column Layout: Left Search Results (8 cols) + Right Gemini AI & Analytics Rail (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 8 Cols: Grounded Ranked Hawker Stall Cards */}
          <div className="lg:col-span-8 space-y-3">
            <div className="flex items-center justify-between px-1 text-xs text-stone-600">
              <span>
                Showing{' '}
                <strong className="font-mono-tabular text-stone-900">
                  {enrichedStalls.length}
                </strong>{' '}
                stalls at {activeCentre.name} from {userLocation ? 'your location' : currentOrigin.label}
              </span>
              <span className="font-mono-tabular text-[11px] text-stone-500">
                Crowd Preset: {crowdPreset.replace('_', ' ')}
              </span>
            </div>

            {enrichedStalls.length === 0 ? (
              <div className="rounded-xl border border-stone-200 bg-white p-8 text-center text-xs text-stone-500">
                No stalls match your current wait limit or search filter. Try relaxing Max Wait or clearing search.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {enrichedStalls.map(
                  ({
                    entry,
                    stats,
                    intel,
                    distanceMeters,
                    walkSeconds,
                    minPriceCents,
                    smartScore,
                  }) => (
                    <article
                      key={entry.stall.id}
                      className={`rounded-xl border bg-white p-4 shadow-sm flex flex-col justify-between gap-3 transition-colors ${
                        intel.isClosedToday
                          ? 'border-stone-200 opacity-75'
                          : 'border-stone-200 hover:border-amber-400'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-stone-500">
                              <span className="font-mono-tabular font-bold text-amber-700">
                                {entry.stall.unitCode}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{entry.stall.zone}</span>
                              {entry.stall.accolades[0] && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-semibold text-emerald-700">
                                    {entry.stall.accolades[0]}
                                  </span>
                                </>
                              )}
                            </div>
                            <h2 className="font-display text-base font-bold text-stone-900 truncate mt-0.5">
                              {entry.stall.name}
                            </h2>
                            <div className="text-[11px] text-stone-500 truncate">
                              {entry.stall.cuisineType} · From{' '}
                              <span className="font-mono-tabular font-semibold text-stone-700">
                                {formatCents(minPriceCents)}
                              </span>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="inline-flex items-center gap-1 font-mono-tabular text-sm font-bold text-stone-900">
                              <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                              {entry.stall.rating.toFixed(1)}
                            </div>
                            <div className="font-mono-tabular text-[10px] text-stone-500">
                              {entry.stall.reviewCount.toLocaleString()} reviews
                            </div>
                          </div>
                        </div>

                        {/* Live Queue, Distance & Smart Match Row */}
                        <div className="grid grid-cols-3 gap-2 rounded-lg border border-stone-200/80 bg-stone-50 px-2.5 py-2 text-[11px]">
                          <div>
                            <div className="text-[10px] text-stone-500">Throughput Wait</div>
                            <div className="mt-0.5 flex items-center gap-1 font-mono-tabular font-bold text-stone-900">
                              <Clock className="h-3 w-3 text-amber-600" />
                              ~{intel.estWaitMinutes}m
                            </div>
                            <div className="text-[10px] text-stone-600 truncate">
                              {intel.prepStyleLabel}
                            </div>
                          </div>

                          <div>
                            <div className="text-[10px] text-stone-500">Walk Distance</div>
                            <div className="mt-0.5 flex items-center gap-1 font-mono-tabular font-bold text-stone-900">
                              <Footprints className="h-3 w-3 text-sky-600" />
                              {distanceMeters} m
                            </div>
                            <div className="font-mono-tabular text-[10px] text-stone-500">
                              ~{walkSeconds}s walk
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="text-[10px] text-stone-500">8-Factor Score</div>
                            <div className="mt-0.5 font-mono-tabular text-sm font-bold text-emerald-700">
                              {smartScore}%
                            </div>
                            <div className="font-mono-tabular text-[10px] text-stone-500">
                              SFA Grade {intel.profile.sfaHygieneGrade}
                            </div>
                          </div>
                        </div>

                        {/* Unboxed Smart Advisory Metadata Row */}
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-stone-600 border-t border-stone-100 pt-2">
                          <span
                            className={`font-semibold ${
                              intel.isClosedToday
                                ? 'text-red-600'
                                : intel.earlySellOutRisk === 'high'
                                  ? 'text-amber-700'
                                  : 'text-emerald-700'
                            }`}
                          >
                            {intel.availabilityLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{intel.paymentAdvisory}</span>
                        </div>
                        <div className="text-[11px] text-stone-500 truncate">
                          Display: {intel.profile.displayCue}
                        </div>

                        {intel.nextDoorSwap && (
                          <div className="flex items-center justify-between gap-2 border-t border-amber-200/70 pt-2 text-[11px]">
                            <span className="text-amber-900 min-w-0 truncate">
                              <strong className="font-semibold">Next-Door Swap:</strong>{' '}
                              {intel.nextDoorSwap.unitCode} {intel.nextDoorSwap.stallName}
                              {intel.nextDoorSwap.savedMinutes > 0
                                ? ` (saves ~${intel.nextDoorSwap.savedMinutes}m)`
                                : ` (~${intel.nextDoorSwap.estWaitMinutes}m)`}
                            </span>
                            <button
                              type="button"
                              onClick={() => onFocusStallIn3D(intel.nextDoorSwap!.stallId)}
                              className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:text-amber-900 shrink-0 cursor-pointer"
                            >
                              <ArrowRightLeft className="h-3 w-3" />
                              Jump
                            </button>
                          </div>
                        )}

                        <p className="text-xs leading-relaxed text-stone-600">
                          {entry.stall.reviewSummary}
                        </p>

                        <div className="space-y-1 pt-1">
                          {entry.dishes.slice(0, 2).map((dish) => (
                            <div
                              key={dish.id}
                              className="flex items-center justify-between gap-2 text-xs"
                            >
                              <span className="truncate text-stone-700">
                                {dish.name}
                              </span>
                              <span className="font-mono-tabular font-semibold text-amber-700 shrink-0">
                                {dish.price}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-2 border-t border-stone-100">
                        <button
                          type="button"
                          onClick={() => orderAtStall(entry.stall.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-stone-900 py-2 text-xs font-semibold text-white hover:bg-amber-600 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <ShoppingBag className="h-3.5 w-3.5" />
                          Order Here
                        </button>
                        <button
                          type="button"
                          onClick={() => onFocusStallIn3D(entry.stall.id)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <MapPin className="h-3.5 w-3.5 text-amber-600" />
                          3D View
                        </button>
                      </div>
                    </article>
                  )
                )}
              </div>
            )}
          </div>

          {/* Right 4 Cols: Gemini AI Concierge + Live Crowd & Operations Analytics */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
            {/* 1. Gemini AI Food Concierge */}
            <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-600" />
                  <h2 className="font-display text-base font-bold text-stone-900">
                    Gemini AI Food Concierge
                  </h2>
                </div>
                <span className="font-mono-tabular text-[10px] font-medium text-stone-500">
                  {aiResult?.model ?? 'Gemini API'}
                </span>
              </div>

              <p className="text-xs text-stone-600 leading-relaxed">
                Describe what you feel like eating. Gemini weighs live queue estimates, catalogue ratings, and walking distance from <strong>{userLocation ? 'your location' : currentOrigin.label}</strong>.
              </p>

              <div className="space-y-2">
                <textarea
                  rows={2}
                  value={aiQuery}
                  onChange={(e) => setAiQuery(e.target.value)}
                  placeholder="e.g. Comforting hot soup or chicken rice under 8 mins wait near my entrance"
                  className="w-full rounded-lg border border-stone-300 bg-stone-50 p-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />

                <div className="flex flex-wrap gap-1.5">
                  {QUICK_AI_PROMPTS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleAskAi(preset)}
                      className="rounded-md border border-stone-200 bg-stone-50 px-2 py-1 text-left text-[11px] text-stone-700 hover:border-amber-400 hover:bg-amber-50 transition-colors cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => handleAskAi(aiQuery || QUICK_AI_PROMPTS[0])}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 py-2.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {aiLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analyzing Live Queues & Reviews...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Ask Gemini AI Concierge
                    </>
                  )}
                </button>
              </div>

              {aiError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900 flex items-start gap-2"
                >
                  <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{aiError}</span>
                </div>
              )}

              {aiResult && (
                <div className="space-y-2.5 pt-2 border-t border-stone-100">
                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-xs text-amber-950 leading-relaxed">
                    {aiResult.summary}
                  </div>
                  <div className="space-y-2">
                    {aiResult.recommendations.map((rec) => (
                      <div
                        key={rec.stallId}
                        className="rounded-lg border border-stone-200 bg-stone-50 p-2.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-stone-900 truncate">
                            {rec.unitCode} · {rec.stallName}
                          </span>
                          <span className="font-mono-tabular font-bold text-emerald-700 shrink-0">
                            {rec.matchScore}% match
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-medium text-amber-800">
                          <span>{rec.recommendedDish}</span>
                          <span className="font-mono-tabular">
                            {rec.price} · {rec.rating.toFixed(1)}★ · ~{rec.estWaitMinutes}m · {rec.distanceMeters}m
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-600 leading-relaxed">
                          {rec.reason}
                        </p>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => orderAtStall(rec.stallId)}
                            className="rounded-md bg-stone-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-600 cursor-pointer"
                          >
                            Order
                          </button>
                          <button
                            type="button"
                            onClick={() => onFocusStallIn3D(rec.stallId)}
                            className="rounded-md border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
                          >
                            Locate in 3D
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* 2. Live Telemetry + Gemini AI Crowd & Operations Analytics */}
            <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-sky-600" />
                  <h2 className="font-display text-base font-bold text-stone-900">
                    AI Crowd & Wing Analytics
                  </h2>
                </div>
                <span className="font-mono-tabular text-[11px] font-semibold text-stone-600">
                  {liveTelemetry.totalActive} Active Q
                </span>
              </div>

              {/* Wing Balance + SG Payment Share */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border border-stone-200 bg-stone-50 p-2.5">
                  <div className="text-[10px] text-stone-500">West Wing Load</div>
                  <div className="font-mono-tabular text-base font-bold text-stone-900">
                    {liveTelemetry.westActive} orders
                  </div>
                </div>
                <div className="rounded-lg border border-stone-200 bg-stone-50 p-2.5">
                  <div className="text-[10px] text-stone-500">East Wing Load</div>
                  <div className="font-mono-tabular text-base font-bold text-stone-900">
                    {liveTelemetry.eastActive} orders
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-stone-700">
                  Live Payment Mix ({liveTelemetry.totalTickets} tickets)
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                  {liveTelemetry.payShares.map((s) => (
                    <div
                      key={s.id}
                      className="rounded-md border border-stone-200 bg-stone-50 px-2 py-1 flex items-center justify-between font-mono-tabular"
                    >
                      <span className="text-stone-600">{s.label}</span>
                      <span className="font-bold text-stone-900">{s.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={analyticsLoading}
                onClick={handleGenerateAnalytics}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-stone-900 py-2.5 text-xs font-bold text-white hover:bg-stone-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {analyticsLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating Crowd Forecast...
                  </>
                ) : (
                  <>
                    <TrendingUp className="h-4 w-4 text-sky-400" />
                    Run Gemini Crowd & Bottleneck Analytics
                  </>
                )}
              </button>

              {analyticsError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900 flex items-start gap-2"
                >
                  <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{analyticsError}</span>
                </div>
              )}

              {analyticsReport && (
                <div className="space-y-2.5 pt-2 border-t border-stone-100 text-xs">
                  <div className="rounded-lg border border-sky-200 bg-sky-50 p-2.5 space-y-1">
                    <div className="flex items-center justify-between font-bold text-sky-950">
                      <span>{analyticsReport.headline}</span>
                      <span className="font-mono-tabular uppercase text-[10px]">
                        {analyticsReport.crowdStatus.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-[11px] text-sky-900">
                      {analyticsReport.dinerDiversionTip}
                    </p>
                  </div>

                  {analyticsReport.bottleneckStalls.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-bold text-stone-800">
                        Bottleneck Stalls
                      </div>
                      {analyticsReport.bottleneckStalls.map((b) => (
                        <div
                          key={b.unitCode}
                          className="rounded-md border border-stone-200 bg-stone-50 p-2 text-[11px]"
                        >
                          <div className="flex items-center justify-between font-semibold text-stone-900">
                            <span>
                              {b.unitCode} · {b.stallName}
                            </span>
                            <span className="font-mono-tabular text-red-600">
                              Q{b.activeQueue} (~{b.estWaitMinutes}m)
                            </span>
                          </div>
                          <div className="text-stone-600 mt-0.5">
                            {b.suggestedAction}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="text-[11px] text-stone-700 leading-relaxed">
                    <strong>Payment Insight:</strong> {analyticsReport.paymentInsights}
                  </div>

                  <ul className="list-disc pl-4 space-y-1 text-[11px] text-stone-600">
                    {analyticsReport.operationalRecommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* 3. Clear Architecture Breakdown: Where AI Analytics & Integration Live */}
            <section className="rounded-xl border border-stone-200 bg-stone-900 text-stone-100 p-4 shadow-sm space-y-2">
              <h3 className="font-display text-sm font-bold text-amber-400">
                Where Gemini AI Analytics & Integration Live
              </h3>
              <ul className="space-y-1.5 text-[11px] text-stone-300 leading-relaxed">
                <li>
                  <strong className="text-white">1. AI Food Concierge:</strong> Matches natural-language cravings against live stall queue waits, Google Maps ratings, and walking meters.
                </li>
                <li>
                  <strong className="text-white">2. Crowd & Wing Diversion Engine:</strong> Reads real-time West vs East wing bottlenecks to divert diners toward quiet 4.3★+ stalls.
                </li>
                <li>
                  <strong className="text-white">3. Payment & Prep Ops Intelligence:</strong> Summarizes SGQR, NETS, Card, E-Wallet, FAST, and Cash demand to guide hawker prep pacing.
                </li>
              </ul>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
