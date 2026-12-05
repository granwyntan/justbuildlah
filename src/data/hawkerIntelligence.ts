import type {
  DayOfWeek,
  HawkerContextState,
  PrepStyle,
  StallIntelligenceProfile,
  TableVentilationProfile,
  TableVentilationZone,
  TimeOfDaySlot,
} from '../types/hawker.ts';

export const DEFAULT_HAWKER_CONTEXT: HawkerContextState = {
  dayOfWeek: 'Mon',
  timeOfDay: 'lunch',
  weather: 'clear',
  visitorMode: 'office_regular',
  mrtOrigin: 'maxwell_te18_exit2',
};

export interface MrtOriginMeta {
  id: string;
  label: string;
  shortLabel: string;
  position: [number, number, number];
  sheltered: boolean;
  walkMinutesFromMrt: number;
  rainNote: string;
}

export const MRT_ORIGIN_WAYPOINTS: MrtOriginMeta[] = [
  {
    id: 'maxwell_te18_exit2',
    label: 'Maxwell MRT (TE18) Exit 2 · Sheltered Link',
    shortLabel: 'Maxwell TE18 Exit 2',
    position: [-30.8, 0, -8.4],
    sheltered: true,
    walkMinutesFromMrt: 2,
    rainNote: 'Fully sheltered covered walkway straight into Kadayanallur St West Entrance.',
  },
  {
    id: 'chinatown_mrt',
    label: 'Chinatown MRT (NE4/DT19) Exit A · South Bridge',
    shortLabel: 'Chinatown NE4/DT19',
    position: [30.8, 0, 2.8],
    sheltered: false,
    walkMinutesFromMrt: 6,
    rainNote: '6-min walk along shophouse five-foot-ways; umbrella needed at Pagoda/Smith crossings.',
  },
  {
    id: 'tanjong_pagar_mrt',
    label: 'Tanjong Pagar MRT (EW15) Exit G · Maxwell Rd',
    shortLabel: 'Tanjong Pagar EW15',
    position: [30.0, 0, 5.2],
    sheltered: false,
    walkMinutesFromMrt: 7,
    rainNote: '7-min CBD walk via Tanjong Pagar Rd; partial linkway shelter only.',
  },
];

// Matches the exact 6 HVLS 4.2m ceiling fan coordinates in src/scene/models/architecture.ts
export const HVLS_FAN_COORDS: ReadonlyArray<{
  index: number;
  x: number;
  z: number;
  zone: string;
}> = [
  { index: 1, x: -20.5, z: -8.4, zone: 'West Wing · North Hall' },
  { index: 2, x: -8.5, z: -8.4, zone: 'West Centre · North Hall' },
  { index: 3, x: 15.5, z: -8.4, zone: 'East Wing · North Hall' },
  { index: 4, x: -20.5, z: 2.8, zone: 'West Wing · South Hall' },
  { index: 5, x: -8.5, z: 2.8, zone: 'West Centre · South Hall' },
  { index: 6, x: 15.5, z: 2.8, zone: 'East Wing · South Hall' },
];

export const PREP_STYLE_META: Record<
  PrepStyle,
  { label: string; shortLabel: string; speedTier: 'fast' | 'medium' | 'slow' }
> = {
  grab_and_go: { label: 'Grab & Go Instant', shortLabel: 'Grab & Go', speedTier: 'fast' },
  assembly_line: { label: 'Assembly Fast', shortLabel: 'Assembly Fast', speedTier: 'fast' },
  wok_batch: { label: 'Wok Batch Fry', shortLabel: 'Wok Batch', speedTier: 'medium' },
  cooked_to_order: {
    label: 'Cooked-to-Order Slow',
    shortLabel: 'Cooked-to-Order',
    speedTier: 'slow',
  },
};

export const STALL_INTELLIGENCE_PROFILES: Record<string, StallIntelligenceProfile> = {
  'stall-01-05': {
    prepStyle: 'wok_batch',
    minutesPerOrder: 1.35,
    nextDoorAlternativeId: 'stall-01-56',
    nextDoorRationale: 'Rojak, Popiah & Cockle (#01-56) offers Michelin-listed heritage snacks with quicker assembly.',
    operatingHours: '09:00 – 19:30',
    closedDays: ['Sun'],
    earlySellOutTime: '17:30',
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Golden UFO fritters pulled hot from oil every 4 mins',
    reviewSources: ['Google Maps', 'Michelin Guide', 'Eatbook'],
  },
  'stall-01-07': {
    prepStyle: 'assembly_line',
    minutesPerOrder: 1.05,
    nextDoorAlternativeId: 'stall-01-71',
    nextDoorRationale: 'Fu Shun Shao La (#01-71) delivers 4.5★ charcoal roast duck & char siu at rapid assembly speed.',
    operatingHours: '11:00 – 19:30',
    closedDays: ['Tue'],
    earlySellOutTime: '18:00',
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Glossy poached chickens hung fresh; continuous chopping block',
    reviewSources: ['Google Maps', 'Seth Lui', 'Eatbook'],
  },
  'stall-01-10': {
    prepStyle: 'assembly_line',
    minutesPerOrder: 1.15,
    nextDoorAlternativeId: 'stall-01-07',
    nextDoorRationale: 'Ah Tai (#01-07, ex-Tian Tian head chef) is 3 units away with near-identical poached chicken and shorter tourist lines.',
    operatingHours: '10:00 – 19:30',
    closedDays: ['Mon'],
    earlySellOutTime: '18:30',
    prefersSmallCashNotes: false,
    sfaHygieneGrade: 'A',
    displayCue: 'High-volume dual-line carving; fresh birds replenished every 12m',
    reviewSources: ['Google Maps', 'Michelin Guide', 'Tripadvisor'],
  },
  'stall-01-19': {
    prepStyle: 'assembly_line',
    minutesPerOrder: 1.2,
    nextDoorAlternativeId: 'stall-01-71',
    nextDoorRationale: 'Fu Shun (#01-71) offers crispier roast duck when braised duck queues build.',
    operatingHours: '10:30 – 19:00',
    closedDays: ['Wed'],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Dark herbal lor pot simmering visibly; freshly sliced duck trays',
    reviewSources: ['Google Maps', 'Seth Lui'],
  },
  'stall-01-23': {
    prepStyle: 'cooked_to_order',
    minutesPerOrder: 2.15,
    nextDoorAlternativeId: 'stall-01-77',
    nextDoorRationale: 'Jin Hua (#01-77) serves rich milky fish soup noodles on the opposite wing.',
    operatingHours: '10:00 – 19:00',
    closedDays: ['Mon'],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Rolling crustacean stock pot with crisp shallot garnish bowls',
    reviewSources: ['Google Maps', 'Eatbook'],
  },
  'stall-01-31': {
    prepStyle: 'grab_and_go',
    minutesPerOrder: 0.55,
    operatingHours: '08:00 – 15:30',
    closedDays: ['Sun'],
    earlySellOutTime: '13:30',
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Warm hand-rolled pandan ondeh trays refilled through morning',
    reviewSources: ['Google Maps', 'Eatbook'],
  },
  'stall-01-35': {
    prepStyle: 'wok_batch',
    minutesPerOrder: 2.25,
    nextDoorAlternativeId: 'stall-01-44',
    nextDoorRationale: 'Wah Soon Kei (#01-44) fries crisp black & white carrot cake faster per batch.',
    operatingHours: '11:00 – 20:00',
    closedDays: ['Mon'],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'B',
    displayCue: 'High-flame wok firing 2–3 plates per batch; fresh cockles on ice',
    reviewSources: ['Google Maps', 'Seth Lui'],
  },
  'stall-01-44': {
    prepStyle: 'wok_batch',
    minutesPerOrder: 1.75,
    operatingHours: '07:30 – 15:00',
    closedDays: ['Wed'],
    earlySellOutTime: '14:00',
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Steamed radish cakes stacked fresh on stainless tray',
    reviewSources: ['Google Maps', 'Eatbook'],
  },
  'stall-01-54': {
    prepStyle: 'cooked_to_order',
    minutesPerOrder: 2.65,
    nextDoorAlternativeId: 'stall-01-98',
    nextDoorRationale: 'Teochew Rice & Porridge (#01-98) dishes out comforting muay & braised sides in ~3m.',
    operatingHours: '05:30 – 14:30',
    closedDays: ['Tue'],
    earlySellOutTime: '13:00',
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Single-pot whisked congee; thick fresh batang fish slices on ice',
    reviewSources: ['Google Maps', 'Eatbook', 'Seth Lui', 'Tripadvisor'],
  },
  'stall-01-56': {
    prepStyle: 'assembly_line',
    minutesPerOrder: 1.35,
    operatingHours: '11:30 – 19:30',
    closedDays: ['Mon'],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Charcoal-toasted youtiao & crisp turnip tossed live in wooden bowl',
    reviewSources: ['Google Maps', 'Michelin Guide'],
  },
  'stall-01-57': {
    prepStyle: 'grab_and_go',
    minutesPerOrder: 0.6,
    operatingHours: '09:30 – 18:30',
    closedDays: ['Sun'],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Steaming cauldron of soft boiled peanuts; instant ladle service',
    reviewSources: ['Google Maps', 'Seth Lui'],
  },
  'stall-01-60': {
    prepStyle: 'wok_batch',
    minutesPerOrder: 2.1,
    operatingHours: '11:00 – 19:30',
    closedDays: ['Sun'],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'B',
    displayCue: 'Wok-seared hor fun noodles plated hot with egg gravy',
    reviewSources: ['Google Maps', 'Eatbook'],
  },
  'stall-01-68': {
    prepStyle: 'assembly_line',
    minutesPerOrder: 0.95,
    operatingHours: '10:30 – 19:30',
    closedDays: ['Sun'],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Warm stainless chafing trays of crispy pork chop & chap chye',
    reviewSources: ['Google Maps', 'Seth Lui'],
  },
  'stall-01-71': {
    prepStyle: 'assembly_line',
    minutesPerOrder: 1.15,
    nextDoorAlternativeId: 'stall-01-102',
    nextDoorRationale: 'HK Soy Sauce Chicken (#01-102) offers glossy Cantonese chicken noodles with shorter lines.',
    operatingHours: '11:00 – 19:30',
    closedDays: ['Sun'],
    earlySellOutTime: '18:00',
    prefersSmallCashNotes: false,
    sfaHygieneGrade: 'A',
    displayCue: 'Charcoal-roasted ducks & crackling sio bak hung behind clean glass',
    reviewSources: ['Google Maps', 'Seth Lui', 'Eatbook'],
  },
  'stall-01-73': {
    prepStyle: 'cooked_to_order',
    minutesPerOrder: 1.95,
    nextDoorAlternativeId: 'stall-01-68',
    nextDoorRationale: 'China St Hainanese Curry Rice (#01-68) is 5 units away with rapid assembly-line rice plates.',
    operatingHours: '11:00 – 20:00',
    closedDays: [],
    prefersSmallCashNotes: false,
    sfaHygieneGrade: 'A',
    displayCue: 'Cashless digital POS; fresh HK scrambled eggs folded per bowl',
    reviewSources: ['Google Maps', 'Eatbook', 'Seth Lui'],
  },
  'stall-01-77': {
    prepStyle: 'cooked_to_order',
    minutesPerOrder: 2.45,
    nextDoorAlternativeId: 'stall-01-98',
    nextDoorRationale: 'Teochew Porridge (#01-98) serves steamed fish & warm broth without 20m pot-by-pot wait.',
    operatingHours: '11:30 – 20:00',
    closedDays: ['Thu'],
    earlySellOutTime: '14:30',
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Freshly fried fish chunks piled high; individual pot boiling',
    reviewSources: ['Google Maps', 'Eatbook', 'Tripadvisor'],
  },
  'stall-01-78': {
    prepStyle: 'wok_batch',
    minutesPerOrder: 2.3,
    operatingHours: '15:00 – 21:30',
    closedDays: ['Mon'],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'B',
    displayCue: 'Live charcoal skewer grill fanning fresh batches from 3 PM',
    reviewSources: ['Google Maps', 'Tripadvisor'],
  },
  'stall-01-86': {
    prepStyle: 'assembly_line',
    minutesPerOrder: 1.1,
    operatingHours: '10:30 – 21:00',
    closedDays: [],
    prefersSmallCashNotes: false,
    sfaHygieneGrade: 'A',
    displayCue: 'Rotating vertical spit-roast shaved fresh to order; Halal certified',
    reviewSources: ['Google Maps'],
  },
  'stall-01-88': {
    prepStyle: 'grab_and_go',
    minutesPerOrder: 0.65,
    operatingHours: '07:00 – 19:00',
    closedDays: [],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Continuous sock-pulled kopi & teh; rapid counter turnover',
    reviewSources: ['Google Maps'],
  },
  'stall-01-90': {
    prepStyle: 'grab_and_go',
    minutesPerOrder: 0.75,
    operatingHours: '07:30 – 17:30',
    closedDays: [],
    prefersSmallCashNotes: false,
    sfaHygieneGrade: 'A',
    displayCue: 'Charcoal toast grill running non-stop; butter-roasted kopi aroma',
    reviewSources: ['Google Maps', 'Eatbook'],
  },
  'stall-01-91': {
    prepStyle: 'grab_and_go',
    minutesPerOrder: 0.45,
    operatingHours: '10:30 – 20:30',
    closedDays: [],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Chilled tau huey tubs stocked in clean glass chiller; zero wait',
    reviewSources: ['Google Maps', 'Tripadvisor'],
  },
  'stall-01-92': {
    prepStyle: 'wok_batch',
    minutesPerOrder: 2.2,
    operatingHours: '11:30 – 20:00',
    closedDays: ['Mon'],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Hand-pleated dumplings steamed & pan-fried in cast-iron skillets',
    reviewSources: ['Google Maps', 'Seth Lui'],
  },
  'stall-01-94': {
    prepStyle: 'cooked_to_order',
    minutesPerOrder: 2.35,
    operatingHours: '11:30 – 20:30',
    closedDays: ['Tue'],
    prefersSmallCashNotes: false,
    sfaHygieneGrade: 'A',
    displayCue: 'Cracker-crusted cutlets pan-fried hot on flat-top grill',
    reviewSources: ['Google Maps', 'Eatbook'],
  },
  'stall-01-97': {
    prepStyle: 'wok_batch',
    minutesPerOrder: 1.65,
    operatingHours: '11:00 – 19:30',
    closedDays: ['Tue'],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Clean glass display of house-made guan chang & prawn crackers',
    reviewSources: ['Google Maps', 'Seth Lui'],
  },
  'stall-01-98': {
    prepStyle: 'assembly_line',
    minutesPerOrder: 0.85,
    operatingHours: '09:30 – 18:30',
    closedDays: ['Sun'],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: '20+ freshly replenished braised & steamed Teochew dishes behind glass',
    reviewSources: ['Google Maps', 'Eatbook'],
  },
  'stall-01-100': {
    prepStyle: 'assembly_line',
    minutesPerOrder: 0.9,
    operatingHours: '08:00 – 16:30',
    closedDays: ['Sun'],
    earlySellOutTime: '15:00',
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Steaming pandan coconut rice & crisp Halal chicken wings replenished hourly',
    reviewSources: ['Google Maps'],
  },
  'stall-01-101': {
    prepStyle: 'assembly_line',
    minutesPerOrder: 1.15,
    operatingHours: '10:30 – 19:00',
    closedDays: ['Wed'],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Steaming bangkuang turnip pot & hand-rolled skins on spotless counter',
    reviewSources: ['Google Maps'],
  },
  'stall-01-102': {
    prepStyle: 'assembly_line',
    minutesPerOrder: 1.05,
    operatingHours: '10:30 – 19:30',
    closedDays: ['Thu'],
    prefersSmallCashNotes: true,
    sfaHygieneGrade: 'A',
    displayCue: 'Rose-wine soy chickens hanging glossy; rapid noodle blanching',
    reviewSources: ['Google Maps', 'Seth Lui'],
  },
  'stall-01-103': {
    prepStyle: 'wok_batch',
    minutesPerOrder: 1.5,
    operatingHours: '07:30 – 21:00',
    closedDays: [],
    prefersSmallCashNotes: false,
    sfaHygieneGrade: 'A',
    displayCue: 'Live prata flipping on hot griddle; aromatic fish curry bubbling',
    reviewSources: ['Google Maps'],
  },
};

const DEFAULT_STALL_PROFILE: StallIntelligenceProfile = {
  prepStyle: 'assembly_line',
  minutesPerOrder: 1.35,
  operatingHours: '09:00 – 19:30',
  closedDays: [],
  prefersSmallCashNotes: true,
  sfaHygieneGrade: 'A',
  displayCue: 'Clean glass showcase with active lunch turnover',
  reviewSources: ['Google Maps', 'NEA/SFA'],
};

export function getStallIntelligenceProfile(stallId: string): StallIntelligenceProfile {
  return STALL_INTELLIGENCE_PROFILES[stallId] ?? DEFAULT_STALL_PROFILE;
}

/**
 * Factor 1: Throughput-Weighted Wait Physics
 * Replaces naive activeCount * 2 + 1 with prep-style throughput math.
 */
export function computeThroughputWaitMinutes(
  stallId: string,
  activeQueueCount: number
): number {
  const profile = getStallIntelligenceProfile(stallId);
  if (activeQueueCount <= 0) {
    return profile.prepStyle === 'grab_and_go' ? 1 : 2;
  }
  const baseLead =
    profile.prepStyle === 'grab_and_go'
      ? 0.5
      : profile.prepStyle === 'assembly_line'
        ? 1.0
        : profile.prepStyle === 'wok_batch'
          ? 2.0
          : 2.5;
  return Math.max(1, Math.round(baseLead + activeQueueCount * profile.minutesPerOrder));
}

export interface StallIntelligenceEvaluation {
  profile: StallIntelligenceProfile;
  estWaitMinutes: number;
  prepStyleLabel: string;
  prepSpeedTier: 'fast' | 'medium' | 'slow';
  isClosedToday: boolean;
  earlySellOutRisk: 'none' | 'moderate' | 'high';
  availabilityLabel: string;
  paymentAdvisory: string;
  weatherMrtNote: string;
  smartScore: number;
  nextDoorSwap?: {
    stallId: string;
    unitCode: string;
    stallName: string;
    estWaitMinutes: number;
    savedMinutes: number;
    rationale: string;
  };
}

function getEarlySellOutRisk(
  profile: StallIntelligenceProfile,
  timeOfDay: TimeOfDaySlot
): 'none' | 'moderate' | 'high' {
  if (!profile.earlySellOutTime) return 'none';
  const sellHour = Number(profile.earlySellOutTime.split(':')[0] || 15);
  if (timeOfDay === 'afternoon' && sellHour <= 15) return 'high';
  if (timeOfDay === 'dinner' && sellHour <= 18) return 'high';
  if (timeOfDay === 'lunch' && sellHour <= 14) return 'moderate';
  return 'none';
}

export function evaluateStallIntelligence(params: {
  stallId: string;
  rating: number;
  activeQueueCount: number;
  distanceMeters: number;
  context: HawkerContextState;
  hasSgqr: boolean;
  lookupStall?: (id: string) => {
    id: string;
    unitCode: string;
    name: string;
    activeQueueCount: number;
  } | null;
}): StallIntelligenceEvaluation {
  const { stallId, rating, activeQueueCount, distanceMeters, context, hasSgqr, lookupStall } =
    params;
  const profile = getStallIntelligenceProfile(stallId);
  const prepMeta = PREP_STYLE_META[profile.prepStyle];
  const estWaitMinutes = computeThroughputWaitMinutes(stallId, activeQueueCount);

  const isClosedToday = profile.closedDays.includes(context.dayOfWeek);
  const earlySellOutRisk = isClosedToday
    ? 'none'
    : getEarlySellOutRisk(profile, context.timeOfDay);

  const availabilityLabel = isClosedToday
    ? `Closed ${context.dayOfWeek}`
    : earlySellOutRisk === 'high'
      ? `Sell-out risk (~${profile.earlySellOutTime})`
      : earlySellOutRisk === 'moderate'
        ? `Sells out ~${profile.earlySellOutTime}`
        : `Open · ${profile.operatingHours}`;

  const paymentAdvisory = profile.prefersSmallCashNotes
    ? hasSgqr
      ? 'Cash $2/$5/$10 faster · SGQR OK'
      : 'Cash $2/$5/$10 preferred'
    : 'SGQR / PayNow Fast';

  const mrtMeta =
    MRT_ORIGIN_WAYPOINTS.find((m) => m.id === context.mrtOrigin) ??
    MRT_ORIGIN_WAYPOINTS[0];
  const weatherMrtNote =
    context.weather === 'rain'
      ? mrtMeta.sheltered
        ? `Rain sheltered via ${mrtMeta.shortLabel}`
        : `Rain alert: ${mrtMeta.shortLabel} has exposed crossings — use Maxwell TE18 Exit 2`
      : `${mrtMeta.shortLabel} · ${mrtMeta.walkMinutesFromMrt}m walk`;

  // 8-Factor Composite Smart Score (0..99)
  const ratingWeight = context.visitorMode === 'tourist' ? 46 : 36;
  const waitWeight = context.visitorMode === 'office_regular' ? 38 : 26;
  const distWeight = context.visitorMode === 'office_regular' ? 16 : 12;

  const ratingScore = Math.max(0, ((rating - 3.5) / 1.5) * ratingWeight);
  const waitScore = Math.max(0, 1 - estWaitMinutes / 28) * waitWeight;
  const distScore = Math.max(0, 1 - distanceMeters / 70) * distWeight;

  let bonus = 0;
  if (profile.sfaHygieneGrade === 'A') bonus += 4;
  if (context.visitorMode === 'office_regular' && prepMeta.speedTier === 'fast') bonus += 5;
  if (context.visitorMode === 'office_regular' && !profile.prefersSmallCashNotes) bonus += 2;
  if (context.weather === 'rain' && mrtMeta.sheltered) bonus += 3;
  if (earlySellOutRisk === 'high') bonus -= 18;
  else if (earlySellOutRisk === 'moderate') bonus -= 6;
  if (isClosedToday) bonus -= 48;

  const smartScore = Math.round(
    Math.max(12, Math.min(99, ratingScore + waitScore + distScore + bonus))
  );

  let nextDoorSwap: StallIntelligenceEvaluation['nextDoorSwap'];
  if (profile.nextDoorAlternativeId && lookupStall) {
    const alt = lookupStall(profile.nextDoorAlternativeId);
    if (alt) {
      const altProfile = getStallIntelligenceProfile(alt.id);
      const altClosed = altProfile.closedDays.includes(context.dayOfWeek);
      const altWait = computeThroughputWaitMinutes(alt.id, alt.activeQueueCount);
      const savedMinutes = Math.max(0, estWaitMinutes - altWait);
      if (!altClosed && (isClosedToday || savedMinutes >= 3 || estWaitMinutes >= 10)) {
        nextDoorSwap = {
          stallId: alt.id,
          unitCode: alt.unitCode,
          stallName: alt.name,
          estWaitMinutes: altWait,
          savedMinutes,
          rationale:
            profile.nextDoorRationale ??
            `Faster nearby alternative (${alt.unitCode}) with ~${altWait}m wait.`,
        };
      }
    }
  }

  return {
    profile,
    estWaitMinutes,
    prepStyleLabel: prepMeta.shortLabel,
    prepSpeedTier: prepMeta.speedTier,
    isClosedToday,
    earlySellOutRisk,
    availabilityLabel,
    paymentAdvisory,
    weatherMrtNote,
    smartScore,
    nextDoorSwap,
  };
}

/**
 * Factor 5: HVLS Ceiling Fan & Perimeter Edge Ventilation Geometry
 */
export function computeTableVentilation(
  tableId: string,
  position: [number, number, number],
  context?: Pick<HawkerContextState, 'timeOfDay' | 'weather'>
): TableVentilationProfile {
  let nearestFan = HVLS_FAN_COORDS[0];
  let nearestDist = Number.POSITIVE_INFINITY;

  for (const fan of HVLS_FAN_COORDS) {
    const d = Math.hypot(position[0] - fan.x, position[2] - fan.z);
    if (d < nearestDist) {
      nearestDist = d;
      nearestFan = fan;
    }
  }

  // Pavilion slab spans X: [-32, +32], Z: [-17, +17]
  const isOuterEdge = Math.abs(position[0]) >= 23.5 || Math.abs(position[2]) >= 11.5;
  const isUnderFan = nearestDist <= 5.2;

  let zoneType: TableVentilationZone;
  let label: string;
  let baseComfort: number;

  if (isUnderFan) {
    zoneType = 'under_fan';
    label = `Under Fan #${nearestFan.index}`;
    baseComfort = 92 - Math.round(nearestDist * 2.2);
  } else if (isOuterEdge) {
    zoneType = 'outer_edge';
    label = 'Breezy Outer Edge';
    baseComfort = 84;
  } else {
    zoneType = 'interior';
    label = 'Warm Interior';
    baseComfort = 64;
  }

  const time = context?.timeOfDay ?? 'lunch';
  const weather = context?.weather ?? 'clear';
  if (time === 'lunch' && weather === 'clear' && zoneType === 'interior') {
    baseComfort -= 10;
  } else if (weather === 'rain' && zoneType === 'outer_edge') {
    baseComfort -= 8; // Light rain spray risk at outer edge
  } else if (time === 'dinner' || time === 'morning') {
    baseComfort += 5;
  }

  const chopeTip =
    time === 'lunch'
      ? 'Peak lunch (12:00–1:30 PM): Place a tissue packet ("chope") here before joining queues.'
      : undefined;

  return {
    tableId,
    zoneType,
    label,
    nearestFanIndex: nearestFan.index,
    nearestFanDistMeters: Number(nearestDist.toFixed(1)),
    comfortScore: Math.max(40, Math.min(99, baseComfort)),
    chopeTip,
  };
}
