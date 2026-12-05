export type ElementCategory =
  | 'stall'
  | 'table'
  | 'chair'
  | 'tray_return'
  | 'kiosk'
  | 'fixture';

export type CameraPresetId =
  | 'overview'
  | 'north_corridor'
  | 'central_spine'
  | 'south_corridor'
  | 'west_wing'
  | 'east_wing';

export type PerspectiveMode = 'aerial' | 'owner' | 'diner' | 'manager';

export type LightingMood = 'morning' | 'evening';

export type InteractionMode = 'orbit' | 'pan';

export type WorkspaceView = 'map' | '3d' | 'discover' | 'kiosk' | 'stall' | 'mobile';

export type HawkerRegion =
  | 'City'
  | 'Central'
  | 'East'
  | 'North'
  | 'North-East'
  | 'West';

export type VenueType = 'hawker_centre' | 'coffeeshop';

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export type TimeOfDaySlot = 'morning' | 'lunch' | 'afternoon' | 'dinner';

export type WeatherCondition = 'clear' | 'rain';

export type VisitorProfile = 'office_regular' | 'tourist';

export type PrepStyle =
  | 'assembly_line'
  | 'grab_and_go'
  | 'cooked_to_order'
  | 'wok_batch';

export interface NearestMrtInfo {
  station: string;
  code: string;
  exit: string;
  walkMinutes: number;
  sheltered: boolean;
  shelterNote: string;
}

export interface VerifiedVenueStall {
  unitCode: string;
  name: string;
  cuisine: string;
  provenance: 'Scribd Directory' | 'Eatbook' | 'Seth Lui' | 'Tripadvisor' | 'NEA/SFA';
  rating?: number;
  closedDays?: DayOfWeek[];
  earlySellOutTime?: string;
  sfaGrade?: 'A' | 'B';
}

export interface HawkerContextState {
  dayOfWeek: DayOfWeek;
  timeOfDay: TimeOfDaySlot;
  weather: WeatherCondition;
  visitorMode: VisitorProfile;
  mrtOrigin: string;
}

export interface StallIntelligenceProfile {
  prepStyle: PrepStyle;
  minutesPerOrder: number;
  nextDoorAlternativeId?: string;
  nextDoorRationale?: string;
  operatingHours: string;
  closedDays: DayOfWeek[];
  earlySellOutTime?: string;
  prefersSmallCashNotes: boolean;
  sfaHygieneGrade: 'A' | 'B';
  displayCue: string;
  reviewSources: string[];
}

export type TableVentilationZone = 'under_fan' | 'outer_edge' | 'interior';

export interface TableVentilationProfile {
  tableId: string;
  zoneType: TableVentilationZone;
  label: string;
  nearestFanIndex: number;
  nearestFanDistMeters: number;
  comfortScore: number;
  chopeTip?: string;
}

export interface SgHawkerCentre {
  id: string;
  name: string;
  venueType: VenueType;
  region: HawkerRegion;
  lat: number;
  lng: number;
  address?: string;
  postalCode?: string;
  nearestMrt?: NearestMrtInfo;
  notableDishes?: string[];
  verifiedStalls?: VerifiedVenueStall[];
  stallCount: number;
  themeColor: string;
}

export type CrowdPreset = 'off_peak' | 'lunch_rush' | 'dinner_peak';

export type TrialPaymentMethod =
  | 'paynow'
  | 'nets'
  | 'card'
  | 'ewallet'
  | 'fast'
  | 'cash';

export type OrderPrepStatus = 'queued' | 'preparing' | 'ready' | 'collected';

export type OrderSource = 'kiosk' | 'mobile' | 'walkup';

export interface StallMenuItem {
  id?: string;
  name: string;
  price: string;
  priceCents?: number;
  description?: string;
  prepMinutes?: number;
  customizations?: string[];
  signature?: boolean;
}

export interface HawkerElementData {
  id: string;
  name: string;
  category: ElementCategory;
  categoryLabel: string;
  unitCode?: string;
  occupied?: boolean;
  rating?: number;
  reviewCount?: number;
  accolades?: string[];
  subtitle: string;
  description: string;
  zone: string;
  focusPosition: [number, number, number];
  focusTarget: [number, number, number];
  boundsRadius: number;
  specs: Array<{ label: string; value: string }>;
  menuItems?: StallMenuItem[];
  accentColor: string;
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface CameraFrustumTelemetry {
  camX: number;
  camZ: number;
  targetX: number;
  targetZ: number;
  frustumPolygon: Array<[number, number]>;
}

export interface HeatmapPoint {
  x: number;
  z: number;
  intensity: number;
  radius: number;
  label?: string;
}

export interface StallPaymentConfig {
  paynow: boolean;
  nets: boolean;
  card: boolean;
  ewallet: boolean;
  fast: boolean;
  cash: boolean;
  trialUen: string;
  merchantLabel: string;
}

export interface OrderLineItem {
  itemId: string;
  name: string;
  quantity: number;
  unitPriceCents: number;
  option?: string;
  notes?: string;
}

export interface QueueTicket {
  id: string;
  clientOrderId?: string;
  centreId?: string;
  stallId: string;
  stallName: string;
  unitCode: string;
  ticketNumber: string;
  items: OrderLineItem[];
  totalCents: number;
  cdcVoucherCents?: number;
  paymentMethod: TrialPaymentMethod;
  paymentProviderLabel?: string;
  authCode?: string;
  paymentStatus: 'trial_paid' | 'pay_at_stall';
  prepStatus: OrderPrepStatus;
  source: OrderSource;
  tableCode?: string;
  createdAt: number;
}

export interface CartItem {
  cartItemId: string;
  stallId: string;
  stallName: string;
  unitCode: string;
  itemId: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
  option?: string;
  notes?: string;
}

export interface StallRuntimeState {
  stallId: string;
  nextSequence: number;
  tickets: QueueTicket[];
  soldOutItemIds: string[];
  paymentConfig: StallPaymentConfig;
}

export interface OrderToastNotification {
  id: string;
  centreId: string;
  stallId: string;
  stallName: string;
  unitCode: string;
  ticketNumber: string;
  totalCents: number;
  source: OrderSource;
  paymentLabel: string;
  itemSummary: string;
  createdAt: number;
}

export interface NotificationSubscription {
  id: string;
  ticketId: string;
  ticketNumber: string;
  stallName: string;
  email?: string;
  phone?: string;
  channels: Array<'email' | 'sms'>;
  createdAt: number;
}

export interface NotificationDispatchLog {
  id: string;
  subscriptionId: string;
  ticketId: string;
  ticketNumber: string;
  stallName: string;
  channel: 'email' | 'sms';
  recipient: string;
  status: OrderPrepStatus;
  subjectOrHeader: string;
  message: string;
  dispatchedAt: number;
}

export interface AiRecommendationItem {
  stallId: string;
  unitCode: string;
  stallName: string;
  recommendedDish: string;
  price: string;
  rating: number;
  estWaitMinutes: number;
  distanceMeters: number;
  matchScore: number;
  reason: string;
}

export interface AiRecommendationResult {
  summary: string;
  recommendations: AiRecommendationItem[];
  model: string;
  generatedAt: number;
}

export interface AiAnalyticsReport {
  headline: string;
  crowdStatus: 'low' | 'moderate' | 'busy' | 'peak_bottleneck';
  bottleneckStalls: Array<{
    unitCode: string;
    stallName: string;
    activeQueue: number;
    estWaitMinutes: number;
    suggestedAction: string;
  }>;
  underutilizedAlternatives: Array<{
    unitCode: string;
    stallName: string;
    rating: number;
    estWaitMinutes: number;
  }>;
  paymentInsights: string;
  operationalRecommendations: string[];
  dinerDiversionTip: string;
  model: string;
  generatedAt: number;
}

export interface SharedHawkerState {
  activeCentreId: string;
  crowdPreset: CrowdPreset;
  stallStates: Record<string, StallRuntimeState>;
  centreQueueTotals: Record<string, number>;
  connectedClients: number;
  revision: number;
  notificationSubscriptions?: NotificationSubscription[];
  notificationLogs?: NotificationDispatchLog[];
}

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Overview',
    position: [0, 31, 34],
    target: [0, 1.0, 0],
  },
  {
    id: 'north_corridor',
    label: 'North Hall',
    position: [-24, 9.5, -8.5],
    target: [2, 1.4, -8.5],
  },
  {
    id: 'central_spine',
    label: 'Centre Spine',
    position: [0, 14, 15],
    target: [0, 1.4, -2.5],
  },
  {
    id: 'south_corridor',
    label: 'South Hall',
    position: [24, 9.5, 4.5],
    target: [-2, 1.4, 3.2],
  },
  {
    id: 'west_wing',
    label: 'West Wing',
    position: [-16, 15, 19],
    target: [-16, 1.2, -1],
  },
  {
    id: 'east_wing',
    label: 'East Wing',
    position: [16, 15, 19],
    target: [16, 1.2, -1],
  },
];
