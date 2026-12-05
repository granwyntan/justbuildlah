import 'dotenv/config';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  createSeedStallStates,
  estimateCentreQueueTotal,
  formatCents,
  getCentreStallCatalog,
} from './src/data/hawkerCatalog.ts';
import {
  computeWalkingDistanceMeters,
  MAXWELL_ORIGIN_WAYPOINTS,
} from './src/data/maxwellLayout.ts';
import {
  DEFAULT_HAWKER_CENTRE_ID,
  getSgHawkerCentreById,
  SG_HAWKER_CENTRES,
} from './src/data/sgHawkerCentres.ts';
import { TABLE_PLACEMENTS } from './src/scene/models/furniture.ts';
import {
  computeThroughputWaitMinutes,
  DEFAULT_HAWKER_CONTEXT,
  evaluateStallIntelligence,
  MRT_ORIGIN_WAYPOINTS,
} from './src/data/hawkerIntelligence.ts';
import type {
  AiAnalyticsReport,
  AiRecommendationResult,
  CrowdPreset,
  HawkerContextState,
  NotificationDispatchLog,
  NotificationSubscription,
  OrderLineItem,
  OrderPrepStatus,
  OrderSource,
  QueueTicket,
  SharedHawkerState,
  StallRuntimeState,
  TrialPaymentMethod,
} from './src/types/hawker.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash';

// Authoritative server-side multi-centre state
let activeCentreId: string = DEFAULT_HAWKER_CENTRE_ID;
let crowdPreset: CrowdPreset = 'lunch_rush';
const stallStatesByCentre: Record<string, Record<string, StallRuntimeState>> = {
  [DEFAULT_HAWKER_CENTRE_ID]: createSeedStallStates(
    crowdPreset,
    DEFAULT_HAWKER_CENTRE_ID
  ),
};
let revision = 1;
const processedClientOrderIds = new Set<string>();

// Queue Status Email / SMS Mailing List State
let notificationSubscriptions: NotificationSubscription[] = [];
let notificationLogs: NotificationDispatchLog[] = [];

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (
    !apiKey ||
    apiKey === 'MY_GEMINI_API_KEY' ||
    apiKey === 'YOUR_GEMINI_API_KEY'
  ) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function ensureCentreStates(centreId: string): Record<string, StallRuntimeState> {
  if (!stallStatesByCentre[centreId]) {
    stallStatesByCentre[centreId] = createSeedStallStates(crowdPreset, centreId);
  }
  return stallStatesByCentre[centreId];
}

function buildCentreQueueTotals(): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const centre of SG_HAWKER_CENTRES) {
    const existing = stallStatesByCentre[centre.id];
    if (existing) {
      let active = 0;
      for (const st of Object.values(existing)) {
        for (const t of st.tickets) {
          if (t.prepStatus === 'queued' || t.prepStatus === 'preparing') {
            active++;
          }
        }
      }
      totals[centre.id] = active;
    } else {
      totals[centre.id] = estimateCentreQueueTotal(centre.id, crowdPreset);
    }
  }
  return totals;
}

function findTicketById(ticketId: string, centreHint?: string): QueueTicket | null {
  const searchCentreIds = centreHint
    ? [centreHint, ...Object.keys(stallStatesByCentre).filter((id) => id !== centreHint)]
    : Object.keys(stallStatesByCentre);
  for (const cid of searchCentreIds) {
    const map = stallStatesByCentre[cid];
    if (!map) continue;
    for (const st of Object.values(map)) {
      const found = st.tickets.find((t) => t.id === ticketId);
      if (found) return found;
    }
  }
  return null;
}

function formatStatusCopy(ticket: QueueTicket, status: OrderPrepStatus): {
  subject: string;
  smsBody: string;
  emailBody: string;
} {
  const itemsLabel = ticket.items.map((i) => `${i.quantity}x ${i.name}`).join(', ');
  const diningLabel = ticket.tableCode
    ? `Table ${ticket.tableCode}`
    : 'Self-Pickup / Takeaway';

  if (status === 'ready') {
    return {
      subject: `[Hawker Queue Alert] Ticket ${ticket.ticketNumber} is READY at ${ticket.unitCode}`,
      smsBody: `[Hawker SG] READY FOR PICKUP: Ticket ${ticket.ticketNumber} at ${ticket.stallName} (${ticket.unitCode}). Collect now (${diningLabel}).`,
      emailBody: `Your order ${ticket.ticketNumber} (${itemsLabel}) at ${ticket.stallName} (${ticket.unitCode}) is NOW READY for collection at the counter (${diningLabel}).`,
    };
  }
  if (status === 'preparing') {
    return {
      subject: `[Hawker Queue Update] Ticket ${ticket.ticketNumber} is now cooking`,
      smsBody: `[Hawker SG] Ticket ${ticket.ticketNumber} at ${ticket.stallName} (${ticket.unitCode}) is now being prepared. Est. 2-4 mins.`,
      emailBody: `The hawker at ${ticket.stallName} (${ticket.unitCode}) has started preparing your ticket ${ticket.ticketNumber} (${itemsLabel}).`,
    };
  }
  if (status === 'collected') {
    return {
      subject: `[Hawker Queue Receipt] Ticket ${ticket.ticketNumber} collected`,
      smsBody: `[Hawker SG] Ticket ${ticket.ticketNumber} collected from ${ticket.stallName} (${ticket.unitCode}). Enjoy your meal!`,
      emailBody: `Ticket ${ticket.ticketNumber} (${formatCents(ticket.totalCents)}) has been marked collected at ${ticket.stallName} (${ticket.unitCode}). Thank you for dining!`,
    };
  }
  return {
    subject: `[Hawker Queue Confirmed] Subscribed to ${ticket.ticketNumber} (${ticket.stallName})`,
    smsBody: `[Hawker SG] Subscribed! Ticket ${ticket.ticketNumber} is IN QUEUE at ${ticket.stallName} (${ticket.unitCode}). We will alert you when ready.`,
    emailBody: `You are subscribed to live queue alerts for ticket ${ticket.ticketNumber} (${itemsLabel}, ${formatCents(ticket.totalCents)}) at ${ticket.stallName} (${ticket.unitCode}).`,
  };
}

function dispatchTicketNotifications(
  ticket: QueueTicket,
  status: OrderPrepStatus
): NotificationDispatchLog[] {
  const matching = notificationSubscriptions.filter((s) => s.ticketId === ticket.id);
  if (matching.length === 0) return [];

  const copy = formatStatusCopy(ticket, status);
  const now = Date.now();
  const created: NotificationDispatchLog[] = [];

  for (const sub of matching) {
    if (sub.email) {
      created.push({
        id: `nlog-email-${sub.id}-${status}-${now}-${Math.random().toString(36).slice(2, 6)}`,
        subscriptionId: sub.id,
        ticketId: ticket.id,
        ticketNumber: ticket.ticketNumber,
        stallName: ticket.stallName,
        channel: 'email',
        recipient: sub.email,
        status,
        subjectOrHeader: copy.subject,
        message: copy.emailBody,
        dispatchedAt: now,
      });
    }
    if (sub.phone) {
      created.push({
        id: `nlog-sms-${sub.id}-${status}-${now}-${Math.random().toString(36).slice(2, 6)}`,
        subscriptionId: sub.id,
        ticketId: ticket.id,
        ticketNumber: ticket.ticketNumber,
        stallName: ticket.stallName,
        channel: 'sms',
        recipient: sub.phone,
        status,
        subjectOrHeader: 'SMS Queue Alert',
        message: copy.smsBody,
        dispatchedAt: now,
      });
    }
  }

  if (created.length > 0) {
    notificationLogs = [...created, ...notificationLogs].slice(0, 100);
  }
  return created;
}

interface ClientOrderStallPayload {
  stallId: string;
  items: OrderLineItem[];
  paymentMethod: TrialPaymentMethod;
  paymentProviderLabel?: string;
  cdcVoucherCents?: number;
}

type InboundAction =
  | {
      type: 'centre:select';
      centreId: string;
    }
  | {
      type: 'order:create';
      clientOrderId?: string;
      centreId?: string;
      source: OrderSource;
      tableCode?: string;
      stallOrders: ClientOrderStallPayload[];
    }
  | {
      type: 'ticket:advance';
      centreId?: string;
      stallId: string;
      ticketId: string;
      nextStatus: OrderPrepStatus;
    }
  | {
      type: 'walkup:add';
      centreId?: string;
      stallId: string;
    }
  | {
      type: 'stall:toggle_sold_out';
      centreId?: string;
      stallId: string;
      itemId: string;
    }
  | {
      type: 'stall:toggle_payment';
      centreId?: string;
      stallId: string;
      method: TrialPaymentMethod;
    }
  | {
      type: 'crowd:set_preset';
      preset: CrowdPreset;
    };

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

const httpServer = http.createServer(app);
const wss = new WebSocketServer({ noServer: true });

function getSnapshot(): SharedHawkerState {
  return {
    activeCentreId,
    crowdPreset,
    stallStates: ensureCentreStates(activeCentreId),
    centreQueueTotals: buildCentreQueueTotals(),
    connectedClients: wss.clients.size,
    revision,
    notificationSubscriptions,
    notificationLogs,
  };
}

function broadcast(payload: unknown) {
  const encoded = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(encoded);
    }
  });
}

function makeAuthCode(seq: number): string {
  const rand = Math.floor(1000 + Math.random() * 8999);
  return `SG${seq}${rand}`;
}

function applyAction(action: InboundAction): {
  ok: boolean;
  createdTickets?: QueueTicket[];
} {
  if (action.type === 'centre:select') {
    const valid = SG_HAWKER_CENTRES.some((c) => c.id === action.centreId);
    if (!valid) return { ok: false };
    activeCentreId = action.centreId;
    ensureCentreStates(activeCentreId);
    revision++;
    broadcast({ type: 'state:sync', snapshot: getSnapshot() });
    return { ok: true };
  }

  if (action.type === 'order:create') {
    if (action.clientOrderId && processedClientOrderIds.has(action.clientOrderId)) {
      return { ok: true, createdTickets: [] };
    }
    if (action.clientOrderId) {
      processedClientOrderIds.add(action.clientOrderId);
    }

    const targetCentreId = action.centreId || activeCentreId;
    const centreStates = ensureCentreStates(targetCentreId);
    const catalog = getCentreStallCatalog(targetCentreId);
    const createdTickets: QueueTicket[] = [];
    const now = Date.now();

    for (const order of action.stallOrders) {
      const entry = catalog.find((c) => c.stall.id === order.stallId);
      const current = centreStates[order.stallId];
      if (!entry || !current || !order.items.length) continue;

      const seq = current.nextSequence;
      const subtotalCents = order.items.reduce(
        (sum, item) => sum + item.unitPriceCents * item.quantity,
        0
      );
      const cdcDiscount = Math.min(subtotalCents, order.cdcVoucherCents ?? 0);
      const totalCents = Math.max(0, subtotalCents - cdcDiscount);
      const method = order.paymentMethod;

      const ticket: QueueTicket = {
        id: `${targetCentreId}-${order.stallId}-${action.source}-${seq}-${now}`,
        clientOrderId: action.clientOrderId,
        centreId: targetCentreId,
        stallId: order.stallId,
        stallName: entry.stall.name,
        unitCode: entry.stall.unitCode,
        ticketNumber: `${entry.ticketPrefix}-${seq}`,
        items: order.items,
        totalCents,
        cdcVoucherCents: cdcDiscount > 0 ? cdcDiscount : undefined,
        paymentMethod: method,
        paymentProviderLabel: order.paymentProviderLabel,
        authCode: method === 'cash' ? undefined : makeAuthCode(seq),
        paymentStatus: method === 'cash' ? 'pay_at_stall' : 'trial_paid',
        prepStatus: 'queued',
        source: action.source,
        tableCode: action.tableCode,
        createdAt: now,
      };

      const trimmedTickets = [
        ...current.tickets.filter((t) => t.prepStatus !== 'collected').slice(-18),
        ...current.tickets.filter((t) => t.prepStatus === 'collected').slice(-6),
        ticket,
      ];

      centreStates[order.stallId] = {
        ...current,
        nextSequence: seq + 1,
        tickets: trimmedTickets,
      };
      createdTickets.push(ticket);
    }

    if (createdTickets.length > 0) {
      revision++;
      const snapshot = getSnapshot();
      broadcast({ type: 'order:created', tickets: createdTickets, snapshot });
    }
    return { ok: true, createdTickets };
  }

  if (action.type === 'walkup:add') {
    const targetCentreId = action.centreId || activeCentreId;
    const centreStates = ensureCentreStates(targetCentreId);
    const catalog = getCentreStallCatalog(targetCentreId);
    const entry = catalog.find((c) => c.stall.id === action.stallId);
    const current = centreStates[action.stallId];
    if (!entry || !current) return { ok: false };

    const available = entry.dishes.filter(
      (d) => !current.soldOutItemIds.includes(d.id)
    );
    const dish = available[0] ?? entry.dishes[0];
    if (!dish) return { ok: false };

    const seq = current.nextSequence;
    const method: TrialPaymentMethod = current.paymentConfig.cash
      ? 'cash'
      : current.paymentConfig.paynow
        ? 'paynow'
        : 'nets';

    const ticket: QueueTicket = {
      id: `${targetCentreId}-${action.stallId}-walkup-${seq}-${Date.now()}`,
      centreId: targetCentreId,
      stallId: action.stallId,
      stallName: entry.stall.name,
      unitCode: entry.stall.unitCode,
      ticketNumber: `${entry.ticketPrefix}-${seq}`,
      items: [
        {
          itemId: dish.id,
          name: dish.name,
          quantity: 1,
          unitPriceCents: dish.priceCents,
          option: dish.customizations[0],
        },
      ],
      totalCents: dish.priceCents,
      paymentMethod: method,
      paymentProviderLabel:
        method === 'cash'
          ? 'Cash at Counter'
          : method === 'paynow'
            ? 'PayNow SGQR'
            : 'NETS QR',
      authCode: method === 'cash' ? undefined : makeAuthCode(seq),
      paymentStatus: method === 'cash' ? 'pay_at_stall' : 'trial_paid',
      prepStatus: 'queued',
      source: 'walkup',
      createdAt: Date.now(),
    };

    centreStates[action.stallId] = {
      ...current,
      nextSequence: seq + 1,
      tickets: [...current.tickets.slice(-20), ticket],
    };
    revision++;
    broadcast({ type: 'order:created', tickets: [ticket], snapshot: getSnapshot() });
    return { ok: true, createdTickets: [ticket] };
  }

  if (action.type === 'ticket:advance') {
    const targetCentreId = action.centreId || activeCentreId;
    const centreStates = ensureCentreStates(targetCentreId);
    const current = centreStates[action.stallId];
    if (!current) return { ok: false };
    let updatedTicket: QueueTicket | null = null;
    centreStates[action.stallId] = {
      ...current,
      tickets: current.tickets.map((t) => {
        if (t.id === action.ticketId) {
          updatedTicket = { ...t, prepStatus: action.nextStatus };
          return updatedTicket;
        }
        return t;
      }),
    };

    if (updatedTicket) {
      const dispatched = dispatchTicketNotifications(
        updatedTicket,
        action.nextStatus
      );
      if (dispatched.length > 0) {
        broadcast({
          type: 'notification:update',
          notificationSubscriptions,
          notificationLogs,
        });
      }
    }

    revision++;
    broadcast({ type: 'state:sync', snapshot: getSnapshot() });
    return { ok: true };
  }

  if (action.type === 'stall:toggle_sold_out') {
    const targetCentreId = action.centreId || activeCentreId;
    const centreStates = ensureCentreStates(targetCentreId);
    const current = centreStates[action.stallId];
    if (!current) return { ok: false };
    const exists = current.soldOutItemIds.includes(action.itemId);
    centreStates[action.stallId] = {
      ...current,
      soldOutItemIds: exists
        ? current.soldOutItemIds.filter((id) => id !== action.itemId)
        : [...current.soldOutItemIds, action.itemId],
    };
    revision++;
    broadcast({ type: 'state:sync', snapshot: getSnapshot() });
    return { ok: true };
  }

  if (action.type === 'stall:toggle_payment') {
    const targetCentreId = action.centreId || activeCentreId;
    const centreStates = ensureCentreStates(targetCentreId);
    const current = centreStates[action.stallId];
    if (!current) return { ok: false };
    const cfg = { ...current.paymentConfig };
    const methods: TrialPaymentMethod[] = [
      'paynow',
      'nets',
      'card',
      'ewallet',
      'fast',
      'cash',
    ];
    const enabledCount = methods.filter((m) => cfg[m]).length;
    if (cfg[action.method] && enabledCount <= 1) {
      return { ok: false };
    }
    cfg[action.method] = !cfg[action.method];
    centreStates[action.stallId] = {
      ...current,
      paymentConfig: cfg,
    };
    revision++;
    broadcast({ type: 'state:sync', snapshot: getSnapshot() });
    return { ok: true };
  }

  if (action.type === 'crowd:set_preset') {
    crowdPreset = action.preset;
    for (const centreId of Object.keys(stallStatesByCentre)) {
      const prevMap = stallStatesByCentre[centreId];
      const seeded = createSeedStallStates(action.preset, centreId);
      const merged: Record<string, StallRuntimeState> = {};
      for (const entry of getCentreStallCatalog(centreId)) {
        const sid = entry.stall.id;
        const prev = prevMap[sid];
        merged[sid] = {
          ...seeded[sid],
          soldOutItemIds: prev ? prev.soldOutItemIds : [],
          paymentConfig: prev ? prev.paymentConfig : seeded[sid].paymentConfig,
        };
      }
      stallStatesByCentre[centreId] = merged;
    }
    revision++;
    broadcast({ type: 'state:sync', snapshot: getSnapshot() });
    return { ok: true };
  }

  return { ok: false };
}

app.get('/api/state', (_req, res) => {
  res.json(getSnapshot());
});

app.post('/api/action', (req, res) => {
  const result = applyAction(req.body as InboundAction);
  if (!result.ok) {
    res.status(400).json({ error: 'Invalid action payload' });
    return;
  }
  res.json({
    ok: true,
    createdTickets: result.createdTickets ?? [],
    snapshot: getSnapshot(),
  });
});

// Queue Status Mailing List (Email / SMS) Endpoints
app.get('/api/notifications', (_req, res) => {
  res.json({
    notificationSubscriptions,
    notificationLogs,
  });
});

app.post('/api/notifications/subscribe', (req, res) => {
  const body = (req.body ?? {}) as {
    ticketId?: unknown;
    centreId?: unknown;
    email?: unknown;
    phone?: unknown;
  };
  const ticketId = typeof body.ticketId === 'string' ? body.ticketId.trim() : '';
  const centreHint = typeof body.centreId === 'string' ? body.centreId.trim() : undefined;
  if (!ticketId) {
    res.status(400).json({ error: 'Missing ticketId' });
    return;
  }

  const rawEmail = typeof body.email === 'string' ? body.email.trim().slice(0, 120) : '';
  const rawPhone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 32) : '';

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const validEmail = rawEmail ? emailRegex.test(rawEmail) : false;
  if (rawEmail && !validEmail) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  const normalizedPhone = rawPhone.replace(/[\s\-()]/g, '');
  const phoneRegex = /^(\+65)?[689]\d{7}$|^\+\d{8,15}$/;
  const validPhone = normalizedPhone ? phoneRegex.test(normalizedPhone) : false;
  if (rawPhone && !validPhone) {
    res.status(400).json({
      error: 'Enter a valid Singapore mobile number (e.g. 91234567 or +65 9123 4567).',
    });
    return;
  }

  if (!validEmail && !validPhone) {
    res.status(400).json({
      error: 'Provide at least an email address or a mobile number.',
    });
    return;
  }

  const ticket = findTicketById(ticketId, centreHint);
  if (!ticket) {
    res.status(404).json({ error: 'Order ticket not found.' });
    return;
  }

  const channels: Array<'email' | 'sms'> = [];
  if (validEmail) channels.push('email');
  if (validPhone) channels.push('sms');

  const subscription: NotificationSubscription = {
    id: `nsub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    ticketId: ticket.id,
    ticketNumber: ticket.ticketNumber,
    stallName: ticket.stallName,
    email: validEmail ? rawEmail : undefined,
    phone: validPhone
      ? normalizedPhone.startsWith('+')
        ? normalizedPhone
        : `+65${normalizedPhone}`
      : undefined,
    channels,
    createdAt: Date.now(),
  };

  notificationSubscriptions = [
    subscription,
    ...notificationSubscriptions.filter((s) => s.ticketId !== ticket.id),
  ].slice(0, 100);

  dispatchTicketNotifications(ticket, ticket.prepStatus);

  broadcast({
    type: 'notification:update',
    notificationSubscriptions,
    notificationLogs,
  });

  res.json({
    ok: true,
    subscription,
    notificationSubscriptions,
    notificationLogs,
  });
});

// Resolve origin world coordinate from MRT/entrance/kiosk/table selection
function resolveOriginPosition(originId?: string): {
  label: string;
  position: [number, number, number];
} {
  const mrt = MRT_ORIGIN_WAYPOINTS.find((m) => m.id === originId);
  if (mrt) return { label: mrt.label, position: mrt.position };
  const wp = MAXWELL_ORIGIN_WAYPOINTS.find((w) => w.id === originId);
  if (wp) return { label: wp.label, position: wp.position };
  const table = TABLE_PLACEMENTS.find(
    (t) => t.id === originId || t.label.replace('Table ', '') === originId
  );
  if (table) return { label: table.label, position: table.position };
  return {
    label: MRT_ORIGIN_WAYPOINTS[0].label,
    position: MRT_ORIGIN_WAYPOINTS[0].position,
  };
}

// Gemini AI Food Concierge Endpoint (ranking by rating, live wait, distance & craving)
app.post('/api/ai/recommend', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'GEMINI_API_KEY is not configured in the server environment. Add it in AI Studio Secrets to enable AI food recommendations.',
    });
    return;
  }

  const body = (req.body ?? {}) as {
    query?: unknown;
    centreId?: unknown;
    originId?: unknown;
    venueDistanceMeters?: unknown;
    diningChoice?: unknown;
    maxWaitMinutes?: unknown;
    minRating?: unknown;
    dietary?: unknown;
    hawkerContext?: Partial<HawkerContextState>;
  };

  const context: HawkerContextState = {
    ...DEFAULT_HAWKER_CONTEXT,
    ...(body.hawkerContext ?? {}),
  };

  const query =
    typeof body.query === 'string' && body.query.trim()
      ? body.query.trim().slice(0, 280)
      : 'Best balanced lunch with high rating, short queue, and quick walk';
  const targetCentreId =
    typeof body.centreId === 'string' && body.centreId.trim()
      ? body.centreId.trim()
      : activeCentreId;
  const origin = resolveOriginPosition(
    typeof body.originId === 'string' ? body.originId : undefined
  );
  const venueDistanceMeters =
    typeof body.venueDistanceMeters === 'number' &&
    Number.isFinite(body.venueDistanceMeters)
      ? Math.max(0, Math.min(100_000, Math.round(body.venueDistanceMeters)))
      : 0;
  const maxWaitMinutes =
    typeof body.maxWaitMinutes === 'number' && Number.isFinite(body.maxWaitMinutes)
      ? Math.max(2, Math.min(60, body.maxWaitMinutes))
      : undefined;
  const minRating =
    typeof body.minRating === 'number' && Number.isFinite(body.minRating)
      ? Math.max(3, Math.min(5, body.minRating))
      : undefined;
  const dietary =
    typeof body.dietary === 'string' && body.dietary !== 'All'
      ? body.dietary.trim().slice(0, 40)
      : undefined;

  const centre = getSgHawkerCentreById(targetCentreId);
  const catalog = getCentreStallCatalog(targetCentreId);
  const states = ensureCentreStates(targetCentreId);

  const activeCountsById = new Map<string, number>();
  for (const entry of catalog) {
    const st = states[entry.stall.id];
    activeCountsById.set(
      entry.stall.id,
      st
        ? st.tickets.filter(
            (t) => t.prepStatus === 'queued' || t.prepStatus === 'preparing'
          ).length
        : 0
    );
  }

  const liveStallContext = catalog.map((entry) => {
    const st = states[entry.stall.id];
    const activeCount = activeCountsById.get(entry.stall.id) ?? 0;
    const distanceMeters = computeWalkingDistanceMeters(
      origin.position,
      entry.stall.position
    ) + venueDistanceMeters;
    const intel = evaluateStallIntelligence({
      stallId: entry.stall.id,
      rating: entry.stall.rating,
      activeQueueCount: activeCount,
      distanceMeters,
      context,
      hasSgqr: st ? st.paymentConfig.paynow : entry.defaultPayment.paynow,
      lookupStall: (id) => {
        const found = catalog.find((c) => c.stall.id === id);
        if (!found) return null;
        return {
          id: found.stall.id,
          unitCode: found.stall.unitCode,
          name: found.stall.name,
          activeQueueCount: activeCountsById.get(found.stall.id) ?? 0,
        };
      },
    });
    return {
      stallId: entry.stall.id,
      unitCode: entry.stall.unitCode,
      stallName: entry.stall.name,
      cuisineType: entry.stall.cuisineType,
      rating: entry.stall.rating,
      reviewCount: entry.stall.reviewCount,
      accolades: entry.stall.accolades,
      dietaryTags: entry.stall.dietaryTags,
      activeQueueCount: activeCount,
      estWaitMinutes: intel.estWaitMinutes,
      prepStyle: intel.prepStyleLabel,
      isClosedToday: intel.isClosedToday,
      availability: intel.availabilityLabel,
      earlySellOutRisk: intel.earlySellOutRisk,
      sfaHygieneGrade: intel.profile.sfaHygieneGrade,
      paymentAdvisory: intel.paymentAdvisory,
      nextDoorSwap: intel.nextDoorSwap,
      smartScore: intel.smartScore,
      distanceMeters,
      dishes: entry.dishes.map((d) => ({
        name: d.name,
        price: d.price,
        description: d.description,
        soldOut: st ? st.soldOutItemIds.includes(d.id) : false,
      })),
    };
  });

  const prompt = [
    `You are an expert Singapore hawker food concierge for ${centre.name} (${centre.region}, ${centre.venueType}).`,
    `Active 8-Factor Context: Day=${context.dayOfWeek}, Time=${context.timeOfDay}, Weather=${context.weather}, DinerProfile=${context.visitorMode}, Origin=${origin.label}.`,
    venueDistanceMeters > 0
      ? `The diner is approximately ${venueDistanceMeters} m from this hawker centre. Add that trip estimate to the in-centre walking distance.`
      : '',
    `Diner craving / request: "${query}"`,
    maxWaitMinutes ? `Maximum acceptable queue wait: ${maxWaitMinutes} minutes.` : '',
    minRating ? `Minimum Google rating requested: ${minRating} stars.` : '',
    dietary ? `Dietary/style filter: ${dietary}.` : '',
    `Evaluate the real-time 8-factor stall snapshot below (throughput-weighted wait minutes, prep style, closedDays, early sell-out risk, SFA hygiene grade, small-note cash vs SGQR readiness, next-door swaps, walking meters, and Google rating).`,
    `Never recommend a stall that is closed today (${context.dayOfWeek}). If the user asks for a closed or slow cooked-to-order stall, explicitly recommend its open next-door alternative and cite minutes saved. Mention rain shelter or fan-cooled seating when relevant.`,
    `Return JSON strictly matching the schema using ONLY stallIds present in the provided data.`,
    `LIVE STALL DATA:\n${JSON.stringify(liveStallContext)}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stallId: { type: Type.STRING },
                  recommendedDish: { type: Type.STRING },
                  matchScore: { type: Type.INTEGER },
                  reason: { type: Type.STRING },
                },
                required: ['stallId', 'recommendedDish', 'matchScore', 'reason'],
              },
            },
          },
          required: ['summary', 'recommendations'],
        },
      },
    });

    const rawText = response.text;
    if (!rawText) {
      res.status(502).json({ error: 'Gemini returned an empty response.' });
      return;
    }

    const parsed = JSON.parse(rawText) as {
      summary: string;
      recommendations: Array<{
        stallId: string;
        recommendedDish: string;
        matchScore: number;
        reason: string;
      }>;
    };

    const byId = new Map(liveStallContext.map((s) => [s.stallId, s]));
    const hydrated = (parsed.recommendations || [])
      .map((rec) => {
        const live = byId.get(rec.stallId);
        if (!live) return null;
        const matchedDish =
          live.dishes.find(
            (d) => d.name.toLowerCase() === rec.recommendedDish.toLowerCase()
          ) ?? live.dishes[0];
        return {
          stallId: live.stallId,
          unitCode: live.unitCode,
          stallName: live.stallName,
          recommendedDish: matchedDish ? matchedDish.name : rec.recommendedDish,
          price: matchedDish ? matchedDish.price : '$5.00',
          rating: live.rating,
          estWaitMinutes: live.estWaitMinutes,
          distanceMeters: live.distanceMeters,
          matchScore: Math.max(60, Math.min(99, Math.round(rec.matchScore || 88))),
          reason: rec.reason,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 4);

    const payload: AiRecommendationResult = {
      summary: parsed.summary,
      recommendations: hydrated,
      model: GEMINI_MODEL,
      generatedAt: Date.now(),
    };

    res.json(payload);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini AI request failed.';
    res.status(502).json({ error: `Gemini AI Error: ${message}` });
  }
});

// Gemini AI Live Crowd & Hawker Operations Analytics Endpoint
app.post('/api/ai/analytics', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'GEMINI_API_KEY is not configured in the server environment. Add it in AI Studio Secrets to generate Gemini crowd analytics.',
    });
    return;
  }

  const body = (req.body ?? {}) as {
    centreId?: unknown;
    hawkerContext?: Partial<HawkerContextState>;
  };
  const context: HawkerContextState = {
    ...DEFAULT_HAWKER_CONTEXT,
    ...(body.hawkerContext ?? {}),
  };
  const targetCentreId =
    typeof body.centreId === 'string' && body.centreId.trim()
      ? body.centreId.trim()
      : activeCentreId;
  const centre = getSgHawkerCentreById(targetCentreId);
  const catalog = getCentreStallCatalog(targetCentreId);
  const states = ensureCentreStates(targetCentreId);

  let westActive = 0;
  let eastActive = 0;
  let totalTickets = 0;
  const paymentCounts: Record<TrialPaymentMethod, number> = {
    paynow: 0,
    nets: 0,
    card: 0,
    ewallet: 0,
    fast: 0,
    cash: 0,
  };

  const metrics = catalog.map((entry) => {
    const st = states[entry.stall.id];
    const active = st
      ? st.tickets.filter(
          (t) => t.prepStatus === 'queued' || t.prepStatus === 'preparing'
        ).length
      : 0;
    const ready = st
      ? st.tickets.filter((t) => t.prepStatus === 'ready').length
      : 0;
    if (entry.stall.zone.startsWith('West')) westActive += active;
    else eastActive += active;

    if (st) {
      for (const t of st.tickets) {
        totalTickets++;
        paymentCounts[t.paymentMethod] = (paymentCounts[t.paymentMethod] || 0) + 1;
      }
    }

    return {
      unitCode: entry.stall.unitCode,
      stallName: entry.stall.name,
      zone: entry.stall.zone,
      rating: entry.stall.rating,
      activeQueue: active,
      readyForPickup: ready,
      estWaitMinutes: computeThroughputWaitMinutes(entry.stall.id, active),
    };
  });

  const sortedByQueue = [...metrics].sort((a, b) => b.activeQueue - a.activeQueue);
  const quietHighRated = [...metrics]
    .filter((m) => m.rating >= 4.2 && m.estWaitMinutes <= 6)
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 5);

  const prompt = [
    `You are an AI operations & crowd analytics advisor for ${centre.name} (Singapore, crowd preset: ${crowdPreset}, context: ${context.dayOfWeek} ${context.timeOfDay}, weather: ${context.weather}, diner profile: ${context.visitorMode}).`,
    `Analyze the live queue distribution across West Wing (${westActive} active tickets) vs East Wing (${eastActive} active tickets), throughput-weighted bottleneck stalls, quiet high-rated gems, and Singapore payment mix (${JSON.stringify(paymentCounts)} across ${totalTickets} tickets).`,
    `Return structured operational insights for the Hawker Centre Manager and diners.`,
    `TOP BUSIEST STALLS:\n${JSON.stringify(sortedByQueue.slice(0, 6))}`,
    `QUIET HIGH-RATED ALTERNATIVES:\n${JSON.stringify(quietHighRated)}`,
  ].join('\n\n');

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            crowdStatus: {
              type: Type.STRING,
              enum: ['low', 'moderate', 'busy', 'peak_bottleneck'],
            },
            bottleneckStalls: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  unitCode: { type: Type.STRING },
                  stallName: { type: Type.STRING },
                  activeQueue: { type: Type.INTEGER },
                  estWaitMinutes: { type: Type.INTEGER },
                  suggestedAction: { type: Type.STRING },
                },
                required: [
                  'unitCode',
                  'stallName',
                  'activeQueue',
                  'estWaitMinutes',
                  'suggestedAction',
                ],
              },
            },
            underutilizedAlternatives: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  unitCode: { type: Type.STRING },
                  stallName: { type: Type.STRING },
                  rating: { type: Type.NUMBER },
                  estWaitMinutes: { type: Type.INTEGER },
                },
                required: ['unitCode', 'stallName', 'rating', 'estWaitMinutes'],
              },
            },
            paymentInsights: { type: Type.STRING },
            operationalRecommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            dinerDiversionTip: { type: Type.STRING },
          },
          required: [
            'headline',
            'crowdStatus',
            'bottleneckStalls',
            'underutilizedAlternatives',
            'paymentInsights',
            'operationalRecommendations',
            'dinerDiversionTip',
          ],
        },
      },
    });

    const rawText = response.text;
    if (!rawText) {
      res.status(502).json({ error: 'Gemini returned an empty analytics response.' });
      return;
    }

    const parsed = JSON.parse(rawText) as Omit<
      AiAnalyticsReport,
      'model' | 'generatedAt'
    >;

    const report: AiAnalyticsReport = {
      ...parsed,
      model: GEMINI_MODEL,
      generatedAt: Date.now(),
    };

    res.json(report);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Gemini AI analytics failed.';
    res.status(502).json({ error: `Gemini AI Error: ${message}` });
  }
});

httpServer.on('upgrade', (request, socket, head) => {
  const url = request.url ?? '';
  if (url === '/ws' || url.startsWith('/ws?')) {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit('connection', ws, request);
    });
  }
});

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'state:init', snapshot: getSnapshot() }));
  broadcast({ type: 'presence:count', connectedClients: wss.clients.size });

  ws.on('message', (raw) => {
    try {
      const parsed = JSON.parse(raw.toString()) as InboundAction;
      applyAction(parsed);
    } catch {
      // Ignore malformed messages
    }
  });

  ws.on('close', () => {
    broadcast({ type: 'presence:count', connectedClients: wss.clients.size });
  });
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Singapore Hawker Network server listening on port ${PORT}`);
  });
}

startServer();
