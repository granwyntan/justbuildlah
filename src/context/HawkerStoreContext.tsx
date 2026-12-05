import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AiAnalyticsReport,
  AiRecommendationResult,
  CartItem,
  CrowdPreset,
  HawkerContextState,
  HeatmapPoint,
  NotificationDispatchLog,
  NotificationSubscription,
  OrderPrepStatus,
  OrderSource,
  OrderToastNotification,
  QueueTicket,
  SgHawkerCentre,
  SharedHawkerState,
  StallRuntimeState,
  TrialPaymentMethod,
  WorkspaceView,
} from '../types/hawker';
import {
  computeThroughputWaitMinutes,
  DEFAULT_HAWKER_CONTEXT,
} from '../data/hawkerIntelligence';
import {
  createSeedStallStates,
  formatCents,
  getCentreStallCatalog,
  getStallCatalogEntry,
  STALL_CATALOG,
  StallCatalogEntry,
} from '../data/hawkerCatalog';
import {
  DEFAULT_HAWKER_CENTRE_ID,
  getSgHawkerCentreById,
} from '../data/sgHawkerCentres';
import { TABLE_PLACEMENTS } from '../scene/models/furniture';
import { TRAY_RETURN_SPECS } from '../scene/models/trayReturn';

export interface StallCheckoutPayment {
  method: TrialPaymentMethod;
  providerLabel: string;
  cdcVoucherCents?: number;
}

interface HawkerStoreValue {
  workspaceView: WorkspaceView;
  setWorkspaceView: (view: WorkspaceView) => void;
  activeCentreId: string;
  activeCentre: SgHawkerCentre;
  centreCatalog: StallCatalogEntry[];
  centreQueueTotals: Record<string, number>;
  selectHawkerCentre: (centreId: string, switchViewTo3D?: boolean) => void;
  selectedDiningChoice: 'takeaway' | string;
  setSelectedDiningChoice: (choice: 'takeaway' | string) => void;
  activeStallId: string;
  setActiveStallId: (stallId: string) => void;
  kioskFilterStallId: string | 'all';
  setKioskFilterStallId: (stallId: string | 'all') => void;
  crowdPreset: CrowdPreset;
  applyCrowdPreset: (preset: CrowdPreset) => void;
  hawkerContext: HawkerContextState;
  updateHawkerContext: (patch: Partial<HawkerContextState>) => void;
  heatmapEnabled: boolean;
  setHeatmapEnabled: (enabled: boolean) => void;
  heatmap3DEnabled: boolean;
  setHeatmap3DEnabled: (enabled: boolean) => void;
  connectedClients: number;
  syncStatus: 'connected' | 'reconnecting';
  monitoredStallIds: string[];
  toggleMonitoredStall: (stallId: string) => void;
  setAllMonitoredStalls: (monitorAll: boolean) => void;
  orderToasts: OrderToastNotification[];
  dismissOrderToast: (toastId: string) => void;
  notificationSubscriptions: NotificationSubscription[];
  notificationLogs: NotificationDispatchLog[];
  subscribeToTicketAlerts: (params: {
    ticketId: string;
    email?: string;
    phone?: string;
  }) => Promise<{
    ok: boolean;
    error?: string;
    subscription?: NotificationSubscription;
  }>;
  requestAiRecommendations: (params: {
    query: string;
    originId: string;
    venueDistanceMeters?: number;
    maxWaitMinutes?: number;
    minRating?: number;
    dietary?: string;
  }) => Promise<AiRecommendationResult>;
  requestAiAnalytics: () => Promise<AiAnalyticsReport>;
  stallStates: Record<string, StallRuntimeState>;
  cart: CartItem[];
  myTickets: QueueTicket[];
  heatmapPoints: HeatmapPoint[];
  addToCart: (item: Omit<CartItem, 'cartItemId'>) => void;
  updateCartQty: (cartItemId: string, delta: number) => void;
  clearCart: () => void;
  placeTrialOrder: (params: {
    source: OrderSource;
    tableCode?: string;
    paymentByStall: Record<string, StallCheckoutPayment>;
  }) => Promise<QueueTicket[]>;
  advanceTicketStatus: (
    stallId: string,
    ticketId: string,
    nextStatus: OrderPrepStatus
  ) => void;
  addWalkupTicket: (stallId: string) => void;
  toggleMenuItemSoldOut: (stallId: string, itemId: string) => void;
  toggleStallPaymentMethod: (
    stallId: string,
    method: TrialPaymentMethod
  ) => void;
  getStallQueueStats: (stallId: string) => {
    activeCount: number;
    readyCount: number;
    estWaitMinutes: number;
  };
}

const ALL_STALL_IDS = STALL_CATALOG.map((e) => e.stall.id);
const ALL_STALL_ID_SET = new Set(ALL_STALL_IDS);
const STORAGE_MY_TICKETS_KEY = 'maxwell_sg_my_ticket_ids';
const STORAGE_MONITORED_KEY = 'maxwell_sg_monitored_stalls';

function readStoredStringArray(key: string, fallback: string[]): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : fallback;
  } catch {
    return fallback;
  }
}

function makePaymentLabel(ticket: QueueTicket): string {
  if (ticket.paymentProviderLabel) return ticket.paymentProviderLabel;
  switch (ticket.paymentMethod) {
    case 'paynow':
      return 'PayNow SGQR';
    case 'nets':
      return 'NETS';
    case 'card':
      return 'Card';
    case 'ewallet':
      return 'E-Wallet';
    case 'fast':
      return 'FAST Transfer';
    case 'cash':
      return 'Cash at Stall';
  }
}

const HawkerStoreContext = createContext<HawkerStoreValue | null>(null);

export function HawkerStoreProvider({ children }: { children: ReactNode }) {
  const [workspaceView, setWorkspaceView] = useState<WorkspaceView>('3d');
  const [activeCentreId, setActiveCentreId] = useState<string>(DEFAULT_HAWKER_CENTRE_ID);
  const [centreQueueTotals, setCentreQueueTotals] = useState<Record<string, number>>({});
  const [selectedDiningChoice, setSelectedDiningChoice] = useState<'takeaway' | string>('takeaway');
  const [activeStallId, setActiveStallId] = useState<string>('stall-01-10');
  const [kioskFilterStallId, setKioskFilterStallId] = useState<string | 'all'>('all');
  const [crowdPreset, setCrowdPreset] = useState<CrowdPreset>('lunch_rush');
  const [hawkerContext, setHawkerContext] = useState<HawkerContextState>(DEFAULT_HAWKER_CONTEXT);
  const updateHawkerContext = useCallback((patch: Partial<HawkerContextState>) => {
    setHawkerContext((prev) => ({ ...prev, ...patch }));
  }, []);
  const [heatmapEnabled, setHeatmapEnabled] = useState(true);
  const [heatmap3DEnabled, setHeatmap3DEnabled] = useState(true);
  const [connectedClients, setConnectedClients] = useState(1);
  const [syncStatus, setSyncStatus] = useState<'connected' | 'reconnecting'>('reconnecting');

  const [monitoredStallIds, setMonitoredStallIds] = useState<string[]>(() => {
    const stored = readStoredStringArray(STORAGE_MONITORED_KEY, ALL_STALL_IDS);
    const valid = stored.filter((id) => ALL_STALL_ID_SET.has(id));
    return valid.length > 0 ? valid : ALL_STALL_IDS;
  });
  const [orderToasts, setOrderToasts] = useState<OrderToastNotification[]>([]);
  const [notificationSubscriptions, setNotificationSubscriptions] = useState<
    NotificationSubscription[]
  >([]);
  const [notificationLogs, setNotificationLogs] = useState<
    NotificationDispatchLog[]
  >([]);

  const [stallStates, setStallStates] = useState<Record<string, StallRuntimeState>>(() =>
    createSeedStallStates('lunch_rush', DEFAULT_HAWKER_CENTRE_ID)
  );
  const [cart, setCart] = useState<CartItem[]>([]);
  const [myTicketIds, setMyTicketIds] = useState<string[]>(() =>
    readStoredStringArray(STORAGE_MY_TICKETS_KEY, [])
  );

  const wsRef = useRef<WebSocket | null>(null);
  const monitoredRef = useRef<string[]>(monitoredStallIds);
  monitoredRef.current = monitoredStallIds;
  const activeCentreIdRef = useRef<string>(activeCentreId);
  activeCentreIdRef.current = activeCentreId;
  const seenToastTicketIdsRef = useRef<Set<string>>(new Set());
  const revisionRef = useRef<number>(0);

  const activeCentre = useMemo(
    () => getSgHawkerCentreById(activeCentreId),
    [activeCentreId]
  );

  const centreCatalog = useMemo(
    () => getCentreStallCatalog(activeCentreId),
    [activeCentreId]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_MONITORED_KEY,
        JSON.stringify(monitoredStallIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [monitoredStallIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_MY_TICKETS_KEY,
        JSON.stringify(myTicketIds.slice(0, 40))
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [myTicketIds]);

  const applyServerSnapshot = useCallback((snapshot: SharedHawkerState) => {
    if (!snapshot || !snapshot.stallStates) return;
    if (snapshot.revision < revisionRef.current && snapshot.revision !== 1) {
      return;
    }
    revisionRef.current = snapshot.revision;
    if (snapshot.activeCentreId) {
      setActiveCentreId(snapshot.activeCentreId);
    }
    setCrowdPreset(snapshot.crowdPreset);
    setStallStates(snapshot.stallStates);
    if (snapshot.centreQueueTotals) {
      setCentreQueueTotals(snapshot.centreQueueTotals);
    }
    if (Array.isArray(snapshot.notificationSubscriptions)) {
      setNotificationSubscriptions(snapshot.notificationSubscriptions);
    }
    if (Array.isArray(snapshot.notificationLogs)) {
      setNotificationLogs(snapshot.notificationLogs);
    }
    setConnectedClients(Math.max(1, snapshot.connectedClients || 1));
  }, []);

  const pushIncomingOrderToasts = useCallback((tickets: QueueTicket[]) => {
    const monitored = new Set(monitoredRef.current);
    const freshToasts: OrderToastNotification[] = [];

    for (const ticket of tickets) {
      if (!monitored.has(ticket.stallId)) continue;
      if (seenToastTicketIdsRef.current.has(ticket.id)) continue;
      seenToastTicketIdsRef.current.add(ticket.id);

      const firstItem = ticket.items[0];
      const extraCount = ticket.items.length - 1;
      const itemSummary = firstItem
        ? `${firstItem.quantity}× ${firstItem.name}${extraCount > 0 ? ` +${extraCount} more` : ''}`
        : 'New order';

      freshToasts.push({
        id: `toast-${ticket.id}`,
        centreId: ticket.centreId ?? activeCentreIdRef.current,
        stallId: ticket.stallId,
        stallName: ticket.stallName,
        unitCode: ticket.unitCode,
        ticketNumber: ticket.ticketNumber,
        totalCents: ticket.totalCents,
        source: ticket.source,
        paymentLabel: makePaymentLabel(ticket),
        itemSummary,
        createdAt: Date.now(),
      });
    }

    if (freshToasts.length === 0) return;

    setOrderToasts((prev) => [...freshToasts, ...prev].slice(0, 6));

    freshToasts.forEach((toast) => {
      window.setTimeout(() => {
        setOrderToasts((prev) => prev.filter((item) => item.id !== toast.id));
      }, 6500);
    });
  }, []);

  const dismissOrderToast = useCallback((toastId: string) => {
    setOrderToasts((prev) => prev.filter((item) => item.id !== toastId));
  }, []);

  const toggleMonitoredStall = useCallback((stallId: string) => {
    setMonitoredStallIds((prev) =>
      prev.includes(stallId)
        ? prev.filter((id) => id !== stallId)
        : [...prev, stallId]
    );
  }, []);

  const setAllMonitoredStalls = useCallback((monitorAll: boolean) => {
    setMonitoredStallIds(monitorAll ? ALL_STALL_IDS : []);
  }, []);

  useEffect(() => {
    let active = true;
    let retryTimer: number | null = null;
    let backoffMs = 1000;

    const fetchInitialSnapshot = async () => {
      try {
        const res = await fetch('/api/state');
        if (!res.ok) return;
        const snapshot = (await res.json()) as SharedHawkerState;
        if (active) {
          applyServerSnapshot(snapshot);
        }
      } catch {
        // Initial fetch failure is handled by WebSocket reconnect
      }
    };

    fetchInitialSnapshot();

    const connectWs = () => {
      if (!active) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;

      try {
        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!active) return;
          backoffMs = 1000;
          setSyncStatus('connected');
        };

        ws.onmessage = (event) => {
          if (!active) return;
          try {
            const msg = JSON.parse(event.data as string) as {
              type: string;
              snapshot?: SharedHawkerState;
              tickets?: QueueTicket[];
              connectedClients?: number;
              notificationSubscriptions?: NotificationSubscription[];
              notificationLogs?: NotificationDispatchLog[];
            };

            if (msg.type === 'state:init' && msg.snapshot) {
              applyServerSnapshot(msg.snapshot);
            } else if (msg.type === 'state:sync' && msg.snapshot) {
              applyServerSnapshot(msg.snapshot);
            } else if (msg.type === 'order:created') {
              if (msg.snapshot) applyServerSnapshot(msg.snapshot);
              if (msg.tickets && msg.tickets.length > 0) {
                pushIncomingOrderToasts(msg.tickets);
              }
            } else if (msg.type === 'notification:update') {
              if (Array.isArray(msg.notificationSubscriptions)) {
                setNotificationSubscriptions(msg.notificationSubscriptions);
              }
              if (Array.isArray(msg.notificationLogs)) {
                setNotificationLogs(msg.notificationLogs);
              }
            } else if (
              msg.type === 'presence:count' &&
              typeof msg.connectedClients === 'number'
            ) {
              setConnectedClients(Math.max(1, msg.connectedClients));
            }
          } catch {
            // Ignore malformed socket frames
          }
        };

        ws.onclose = () => {
          if (!active) return;
          wsRef.current = null;
          setSyncStatus('reconnecting');
          retryTimer = window.setTimeout(() => {
            backoffMs = Math.min(5000, backoffMs * 1.5);
            connectWs();
          }, backoffMs);
        };

        ws.onerror = () => {
          ws.close();
        };
      } catch {
        setSyncStatus('reconnecting');
        retryTimer = window.setTimeout(connectWs, backoffMs);
      }
    };

    connectWs();

    return () => {
      active = false;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [applyServerSnapshot, pushIncomingOrderToasts]);

  const sendAction = useCallback(
    async (payload: Record<string, unknown>): Promise<QueueTicket[]> => {
      try {
        const res = await fetch('/api/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            createdTickets?: QueueTicket[];
            snapshot?: SharedHawkerState;
          };
          if (data.snapshot) applyServerSnapshot(data.snapshot);
          return data.createdTickets ?? [];
        }
      } catch {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify(payload));
        }
      }
      return [];
    },
    [applyServerSnapshot]
  );

  const dispatchLiveAction = useCallback(
    (payload: Record<string, unknown>) => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify(payload));
        return;
      }
      void sendAction(payload);
    },
    [sendAction]
  );

  const selectHawkerCentre = useCallback(
    (centreId: string, switchViewTo3D = true) => {
      setActiveCentreId(centreId);
      setStallStates(createSeedStallStates(crowdPreset, centreId));
      setCart([]);
      if (switchViewTo3D) {
        setWorkspaceView('3d');
      }
      dispatchLiveAction({ type: 'centre:select', centreId });
    },
    [crowdPreset, dispatchLiveAction]
  );

  const applyCrowdPreset = useCallback(
    (preset: CrowdPreset) => {
      setCrowdPreset(preset);
      dispatchLiveAction({ type: 'crowd:set_preset', preset });
    },
    [dispatchLiveAction]
  );

  const addToCart = useCallback((item: Omit<CartItem, 'cartItemId'>) => {
    setCart((prev) => {
      const existing = prev.find(
        (c) =>
          c.stallId === item.stallId &&
          c.itemId === item.itemId &&
          c.option === item.option &&
          (c.notes ?? '') === (item.notes ?? '')
      );
      if (existing) {
        return prev.map((c) =>
          c.cartItemId === existing.cartItemId
            ? { ...c, quantity: c.quantity + item.quantity }
            : c
        );
      }
      return [
        ...prev,
        {
          ...item,
          cartItemId: `${item.stallId}-${item.itemId}-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2, 6)}`,
        },
      ];
    });
  }, []);

  const updateCartQty = useCallback((cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.cartItemId === cartItemId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const placeTrialOrder = useCallback(
    async ({
      source,
      tableCode,
      paymentByStall,
    }: {
      source: OrderSource;
      tableCode?: string;
      paymentByStall: Record<string, StallCheckoutPayment>;
    }): Promise<QueueTicket[]> => {
      if (cart.length === 0) return [];
      const byStall = new Map<string, CartItem[]>();
      cart.forEach((c) => {
        const list = byStall.get(c.stallId) ?? [];
        list.push(c);
        byStall.set(c.stallId, list);
      });

      const stallOrders = Array.from(byStall.entries()).map(([stallId, items]) => {
        const pay = paymentByStall[stallId] ?? {
          method: 'paynow' as TrialPaymentMethod,
          providerLabel: 'PayNow SGQR',
        };
        return {
          stallId,
          items: items.map((i) => ({
            itemId: i.itemId,
            name: i.name,
            quantity: i.quantity,
            unitPriceCents: i.unitPriceCents,
            option: i.option,
            notes: i.notes,
          })),
          paymentMethod: pay.method,
          paymentProviderLabel: pay.providerLabel,
          cdcVoucherCents: pay.cdcVoucherCents,
        };
      });

      const clientOrderId = `ord-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}`;

      const createdTickets = await sendAction({
        type: 'order:create',
        centreId: activeCentreIdRef.current,
        clientOrderId,
        source,
        tableCode,
        stallOrders,
      });

      if (createdTickets.length > 0) {
        setMyTicketIds((prev) => [
          ...createdTickets.map((t) => t.id),
          ...prev,
        ]);
      }
      setCart([]);
      return createdTickets;
    },
    [cart, sendAction]
  );

  const advanceTicketStatus = useCallback(
    (stallId: string, ticketId: string, nextStatus: OrderPrepStatus) => {
      setStallStates((prev) => {
        const current = prev[stallId];
        if (!current) return prev;
        return {
          ...prev,
          [stallId]: {
            ...current,
            tickets: current.tickets.map((t) =>
              t.id === ticketId ? { ...t, prepStatus: nextStatus } : t
            ),
          },
        };
      });
      dispatchLiveAction({
        type: 'ticket:advance',
        centreId: activeCentreIdRef.current,
        stallId,
        ticketId,
        nextStatus,
      });
    },
    [dispatchLiveAction]
  );

  const addWalkupTicket = useCallback(
    (stallId: string) => {
      dispatchLiveAction({
        type: 'walkup:add',
        centreId: activeCentreIdRef.current,
        stallId,
      });
    },
    [dispatchLiveAction]
  );

  const toggleMenuItemSoldOut = useCallback(
    (stallId: string, itemId: string) => {
      setStallStates((prev) => {
        const current = prev[stallId];
        if (!current) return prev;
        const exists = current.soldOutItemIds.includes(itemId);
        return {
          ...prev,
          [stallId]: {
            ...current,
            soldOutItemIds: exists
              ? current.soldOutItemIds.filter((id) => id !== itemId)
              : [...current.soldOutItemIds, itemId],
          },
        };
      });
      dispatchLiveAction({
        type: 'stall:toggle_sold_out',
        centreId: activeCentreIdRef.current,
        stallId,
        itemId,
      });
    },
    [dispatchLiveAction]
  );

  const toggleStallPaymentMethod = useCallback(
    (stallId: string, method: TrialPaymentMethod) => {
      dispatchLiveAction({
        type: 'stall:toggle_payment',
        centreId: activeCentreIdRef.current,
        stallId,
        method,
      });
    },
    [dispatchLiveAction]
  );

  const subscribeToTicketAlerts = useCallback(
    async (params: {
      ticketId: string;
      email?: string;
      phone?: string;
    }): Promise<{
      ok: boolean;
      error?: string;
      subscription?: NotificationSubscription;
    }> => {
      try {
        const res = await fetch('/api/notifications/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...params,
            centreId: activeCentreIdRef.current,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          subscription?: NotificationSubscription;
          notificationSubscriptions?: NotificationSubscription[];
          notificationLogs?: NotificationDispatchLog[];
        };
        if (!res.ok) {
          return {
            ok: false,
            error: data.error || 'Could not subscribe to alerts',
          };
        }
        if (Array.isArray(data.notificationSubscriptions)) {
          setNotificationSubscriptions(data.notificationSubscriptions);
        }
        if (Array.isArray(data.notificationLogs)) {
          setNotificationLogs(data.notificationLogs);
        }
        return { ok: true, subscription: data.subscription };
      } catch {
        return {
          ok: false,
          error: 'Network error contacting notification service',
        };
      }
    },
    []
  );

  const requestAiRecommendations = useCallback(
    async (params: {
      query: string;
      originId: string;
      venueDistanceMeters?: number;
      maxWaitMinutes?: number;
      minRating?: number;
      dietary?: string;
    }): Promise<AiRecommendationResult> => {
      const res = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...params,
          centreId: activeCentreIdRef.current,
          diningChoice: selectedDiningChoice,
          hawkerContext,
        }),
      });
      const data = (await res.json()) as AiRecommendationResult & {
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'AI recommendation request failed');
      }
      return data;
    },
    [hawkerContext, selectedDiningChoice]
  );

  const requestAiAnalytics = useCallback(async (): Promise<AiAnalyticsReport> => {
    const res = await fetch('/api/ai/analytics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        centreId: activeCentreIdRef.current,
        hawkerContext,
      }),
    });
    const data = (await res.json()) as AiAnalyticsReport & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'AI analytics request failed');
    }
    return data;
  }, [hawkerContext]);

  const getStallQueueStats = useCallback(
    (stallId: string) => {
      const state = stallStates[stallId];
      if (!state) {
        return {
          activeCount: 0,
          readyCount: 0,
          estWaitMinutes: computeThroughputWaitMinutes(stallId, 0),
        };
      }
      const active = state.tickets.filter(
        (t) => t.prepStatus === 'queued' || t.prepStatus === 'preparing'
      );
      const ready = state.tickets.filter((t) => t.prepStatus === 'ready');
      const estWaitMinutes = computeThroughputWaitMinutes(stallId, active.length);
      return {
        activeCount: active.length,
        readyCount: ready.length,
        estWaitMinutes,
      };
    },
    [stallStates]
  );

  const myTickets = useMemo(() => {
    const idSet = new Set(myTicketIds);
    const list: QueueTicket[] = [];
    Object.values(stallStates).forEach((s) => {
      s.tickets.forEach((t) => {
        if (idSet.has(t.id)) list.push(t);
      });
    });
    return list.sort((a, b) => b.createdAt - a.createdAt);
  }, [myTicketIds, stallStates]);

  const heatmapPoints = useMemo<HeatmapPoint[]>(() => {
    const points: HeatmapPoint[] = [];
    const presetBoost =
      crowdPreset === 'off_peak' ? 0.35 : crowdPreset === 'lunch_rush' ? 0.85 : 0.78;

    centreCatalog.forEach((entry) => {
      const state = stallStates[entry.stall.id];
      const activeLen = state
        ? state.tickets.filter(
            (t) => t.prepStatus === 'queued' || t.prepStatus === 'preparing'
          ).length
        : 0;
      const rot = entry.stall.rotationY;
      const offsetX = Math.sin(rot) * 1.9;
      const offsetZ = Math.cos(rot) * 1.9;
      const intensity = Math.min(1, 0.14 + activeLen * 0.11);
      points.push({
        x: entry.stall.position[0] + offsetX,
        z: entry.stall.position[2] + offsetZ,
        intensity,
        radius: 2.7,
        label: entry.stall.unitCode,
      });
    });

    TABLE_PLACEMENTS.forEach((t) => {
      const base = t.hasMealTray ? 0.65 : t.isChoped ? 0.42 : 0.18;
      points.push({
        x: t.position[0],
        z: t.position[2],
        intensity: Math.min(1, base * (0.45 + presetBoost * 0.65)),
        radius: 2.4,
      });
    });

    TRAY_RETURN_SPECS.forEach((tr) => {
      points.push({
        x: tr.position[0],
        z: tr.position[2] + (tr.position[2] > 0 ? -1.1 : 1.1),
        intensity: Math.min(0.85, 0.25 + presetBoost * 0.45),
        radius: 2.6,
      });
    });

    return points;
  }, [centreCatalog, crowdPreset, stallStates]);

  const value: HawkerStoreValue = {
    workspaceView,
    setWorkspaceView,
    activeCentreId,
    activeCentre,
    centreCatalog,
    centreQueueTotals,
    selectHawkerCentre,
    selectedDiningChoice,
    setSelectedDiningChoice,
    activeStallId,
    setActiveStallId,
    kioskFilterStallId,
    setKioskFilterStallId,
    crowdPreset,
    applyCrowdPreset,
    hawkerContext,
    updateHawkerContext,
    heatmapEnabled,
    setHeatmapEnabled,
    heatmap3DEnabled,
    setHeatmap3DEnabled,
    connectedClients,
    syncStatus,
    monitoredStallIds,
    toggleMonitoredStall,
    setAllMonitoredStalls,
    orderToasts,
    dismissOrderToast,
    notificationSubscriptions,
    notificationLogs,
    subscribeToTicketAlerts,
    requestAiRecommendations,
    requestAiAnalytics,
    stallStates,
    cart,
    myTickets,
    heatmapPoints,
    addToCart,
    updateCartQty,
    clearCart,
    placeTrialOrder,
    advanceTicketStatus,
    addWalkupTicket,
    toggleMenuItemSoldOut,
    toggleStallPaymentMethod,
    getStallQueueStats,
  };

  return (
    <HawkerStoreContext.Provider value={value}>
      {children}
    </HawkerStoreContext.Provider>
  );
}

export function useHawkerStore(): HawkerStoreValue {
  const ctx = useContext(HawkerStoreContext);
  if (!ctx) {
    throw new Error('useHawkerStore must be used inside HawkerStoreProvider');
  }
  return ctx;
}

export { formatCents, getStallCatalogEntry };
