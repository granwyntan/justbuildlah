import { useMemo } from 'react';
import {
  ArrowRight,
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  CreditCard,
  Plus,
  ShieldAlert,
  Store,
  Utensils,
} from 'lucide-react';
import { useHawkerStore } from '../context/HawkerStoreContext';
import {
  formatCents,
  SG_PAYMENT_RAILS,
} from '../data/hawkerCatalog';
import { OrderPrepStatus, QueueTicket, TrialPaymentMethod } from '../types/hawker';
import { QueueDots } from './QueueDots';
import { getPaymentRailIcon } from './SgTrialPaymentFlow';
import { TrialQrCode } from './TrialQrCode';

function formatElapsed(createdAt: number): string {
  const mins = Math.max(0, Math.floor((Date.now() - createdAt) / 60_000));
  return `${mins}m ago`;
}

const SOURCE_LABELS: Record<QueueTicket['source'], string> = {
  mobile: 'Mobile Order',
  kiosk: 'Kiosk',
  walkup: 'Walk-Up',
};

const PAYMENT_LABELS: Record<TrialPaymentMethod, string> = {
  paynow: 'PayNow SGQR',
  nets: 'NETS / FlashPay',
  card: 'Credit / Debit Card',
  ewallet: 'Alipay / WeChat / Grab',
  fast: 'FAST Transfer',
  cash: 'Cash / CDC',
};

export function StallOperatorView() {
  const {
    activeCentre,
    centreCatalog,
    activeStallId,
    setActiveStallId,
    stallStates,
    monitoredStallIds,
    toggleMonitoredStall,
    advanceTicketStatus,
    addWalkupTicket,
    toggleMenuItemSoldOut,
    toggleStallPaymentMethod,
    getStallQueueStats,
  } = useHawkerStore();

  const entry =
    centreCatalog.find((c) => c.stall.id === activeStallId) ?? centreCatalog[0];
  const state = stallStates[entry.stall.id];
  const stats = getStallQueueStats(entry.stall.id);
  const isMonitored = monitoredStallIds.includes(entry.stall.id);

  const groupedTickets = useMemo(() => {
    const tickets = state?.tickets ?? [];
    return {
      queued: tickets.filter((t) => t.prepStatus === 'queued'),
      preparing: tickets.filter((t) => t.prepStatus === 'preparing'),
      ready: tickets.filter((t) => t.prepStatus === 'ready'),
      collected: tickets.filter((t) => t.prepStatus === 'collected').slice(-5).reverse(),
    };
  }, [state]);

  const renderTicketCard = (
    ticket: QueueTicket,
    actionLabel?: string,
    nextStatus?: OrderPrepStatus
  ) => (
    <div
      key={ticket.id}
      className="rounded-xl border border-white/10 bg-zinc-900 p-3 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono-tabular text-base font-bold text-amber-300">
          {ticket.ticketNumber}
        </span>
        <div className="flex items-center gap-1.5 text-[11px] text-stone-400">
          <span>{SOURCE_LABELS[ticket.source]}</span>
          {ticket.tableCode && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-sky-300">
                Table {ticket.tableCode}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="space-y-1 border-y border-white/10 py-2">
        {ticket.items.map((item, idx) => (
          <div key={`${item.itemId}-${idx}`} className="text-xs text-stone-200">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">
                <span className="font-mono-tabular text-amber-400 mr-1.5">
                  {item.quantity}×
                </span>
                {item.name}
              </span>
              <span className="font-mono-tabular text-stone-400 shrink-0">
                {formatCents(item.unitPriceCents * item.quantity)}
              </span>
            </div>
            {item.option && (
              <div className="text-[11px] text-stone-400 pl-5">{item.option}</div>
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 text-stone-400 min-w-0 truncate">
          <span className="truncate">
            {ticket.paymentProviderLabel ?? PAYMENT_LABELS[ticket.paymentMethod]}
          </span>
          <span aria-hidden="true">·</span>
          <span
            className={
              ticket.paymentStatus === 'trial_paid'
                ? 'text-emerald-400 font-medium shrink-0'
                : 'text-amber-300 font-medium shrink-0'
            }
          >
            {ticket.paymentStatus === 'trial_paid'
              ? ticket.authCode
                ? `Paid (${ticket.authCode})`
                : 'Trial Paid'
              : 'Collect Cash'}
          </span>
        </div>
        <span className="font-mono-tabular text-stone-500 shrink-0">
          {formatElapsed(ticket.createdAt)}
        </span>
      </div>

      {ticket.cdcVoucherCents ? (
        <div className="font-mono-tabular text-[11px] text-teal-300">
          CDC Voucher Applied: -{formatCents(ticket.cdcVoucherCents)} · Net{' '}
          {formatCents(ticket.totalCents)}
        </div>
      ) : null}

      {actionLabel && nextStatus && (
        <button
          type="button"
          onClick={() => advanceTicketStatus(entry.stall.id, ticket.id, nextStatus)}
          className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer"
        >
          {actionLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-zinc-950 text-stone-100 pt-16 pb-6 px-4 sm:px-6">
      <div className="mx-auto max-w-[1380px] space-y-5">
        {/* Top Stall Selector Strip with Queue Dots */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-zinc-900/90 p-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 max-w-full">
            {centreCatalog.map((item) => {
              const sStats = getStallQueueStats(item.stall.id);
              const isSelected = item.stall.id === entry.stall.id;
              return (
                <button
                  key={item.stall.id}
                  type="button"
                  onClick={() => setActiveStallId(item.stall.id)}
                  className={`flex flex-col gap-1 rounded-lg border px-3 py-1.5 text-left transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'border-amber-500 bg-amber-500/15 text-amber-200'
                      : 'border-white/10 bg-zinc-950/70 text-stone-300 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono-tabular text-xs font-semibold">
                      {item.stall.unitCode}
                    </span>
                    <span className="text-xs font-medium max-w-[110px] truncate">
                      {item.stall.name.split(' ')[0]}
                    </span>
                  </div>
                  <QueueDots count={sStats.activeCount} maxDots={6} size="xs" tone="dark" />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleMonitoredStall(entry.stall.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isMonitored
                  ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                  : 'border-white/10 bg-zinc-950 text-stone-400 hover:text-stone-200'
              }`}
            >
              {isMonitored ? (
                <Bell className="h-3.5 w-3.5 text-sky-400" />
              ) : (
                <BellOff className="h-3.5 w-3.5" />
              )}
              {isMonitored ? '3D Alerts On' : '3D Alerts Off'}
            </button>

            <button
              type="button"
              onClick={() => addWalkupTicket(entry.stall.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Add Walk-Up Ticket
            </button>
          </div>
        </div>

        {/* Active Stall Header Summary with Owner POV Queue Dots */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-stone-400">
              <Store className="h-3.5 w-3.5 text-amber-400" />
              <span>{activeCentre.name}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-amber-300">
                {entry.stall.unitCode}
              </span>
              <span aria-hidden="true">·</span>
              <span>Owner POV</span>
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold text-stone-50">
              {entry.stall.name}
            </h2>
            <p className="text-xs text-stone-400">{entry.stall.subLabel}</p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div>
              <div className="text-[11px] text-stone-400 mb-1">
                People in Queue ({stats.activeCount})
              </div>
              <QueueDots count={stats.activeCount} maxDots={12} size="md" tone="dark" />
            </div>
            <div>
              <div className="text-[11px] text-stone-400">Ready for Pickup</div>
              <div className="font-mono-tabular text-xl font-bold text-emerald-400">
                {stats.readyCount} ready
              </div>
            </div>
            <div>
              <div className="text-[11px] text-stone-400">Est. Wait Time</div>
              <div className="font-mono-tabular text-xl font-bold text-stone-100">
                ~{stats.estWaitMinutes} min
              </div>
            </div>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-white/10 bg-zinc-900/50 p-3.5">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
                <div className="flex items-center gap-2 text-sm font-semibold text-stone-200">
                  <Clock className="h-4 w-4 text-amber-400" />
                  <span>Incoming Queue</span>
                </div>
                <span className="font-mono-tabular text-xs text-stone-400">
                  {groupedTickets.queued.length}
                </span>
              </div>
              <div className="space-y-3">
                {groupedTickets.queued.length === 0 ? (
                  <p className="text-xs text-stone-500 py-6 text-center">
                    No incoming orders waiting.
                  </p>
                ) : (
                  groupedTickets.queued.map((t) =>
                    renderTicketCard(t, 'Start Preparing', 'preparing')
                  )
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-zinc-900/50 p-3.5">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
                <div className="flex items-center gap-2 text-sm font-semibold text-stone-200">
                  <Utensils className="h-4 w-4 text-sky-400" />
                  <span>Preparing</span>
                </div>
                <span className="font-mono-tabular text-xs text-stone-400">
                  {groupedTickets.preparing.length}
                </span>
              </div>
              <div className="space-y-3">
                {groupedTickets.preparing.length === 0 ? (
                  <p className="text-xs text-stone-500 py-6 text-center">
                    Wok & prep station clear.
                  </p>
                ) : (
                  groupedTickets.preparing.map((t) =>
                    renderTicketCard(t, 'Call Number · Ready', 'ready')
                  )
                )}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/15 p-3.5">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span>Ready for Pickup</span>
                </div>
                <span className="font-mono-tabular text-xs text-emerald-300">
                  {groupedTickets.ready.length}
                </span>
              </div>
              <div className="space-y-3">
                {groupedTickets.ready.length === 0 ? (
                  <p className="text-xs text-stone-500 py-6 text-center">
                    No trays waiting on pass-through ledge.
                  </p>
                ) : (
                  groupedTickets.ready.map((t) =>
                    renderTicketCard(t, 'Mark Collected', 'collected')
                  )
                )}
              </div>

              {groupedTickets.collected.length > 0 && (
                <div className="mt-4 pt-3 border-t border-white/10">
                  <div className="text-[11px] font-medium text-stone-400 mb-1.5">
                    Recently Collected
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-tabular text-stone-400">
                    {groupedTickets.collected.map((t) => (
                      <span key={t.id}>{t.ticketNumber}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-xl border border-white/10 bg-zinc-900/70 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-semibold text-stone-100">
                    Singapore Payment Rails (Trial)
                  </h3>
                  <p className="text-[11px] text-stone-400 mt-0.5">
                    Toggle accepted hawker payment options across kiosks & mobile
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] text-amber-300 whitespace-nowrap shrink-0">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Sandbox
                </span>
              </div>

              <div className="space-y-2 pt-1">
                {SG_PAYMENT_RAILS.map((rail) => {
                  const enabled = state?.paymentConfig[rail.id] ?? false;
                  const Icon = getPaymentRailIcon(rail.id);
                  return (
                    <button
                      key={rail.id}
                      type="button"
                      onClick={() => toggleStallPaymentMethod(entry.stall.id, rail.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer ${
                        enabled
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-stone-100'
                          : 'border-white/10 bg-zinc-950/60 text-stone-400'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="h-4 w-4 shrink-0 text-amber-400" />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold truncate">
                            {rail.label}
                          </div>
                          <div className="text-[11px] text-stone-400 truncate">
                            {rail.providers.slice(0, 3).join(' · ')}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`font-mono-tabular text-[11px] font-semibold shrink-0 ${
                          enabled ? 'text-emerald-400' : 'text-stone-500'
                        }`}
                      >
                        {enabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </button>
                  );
                })}
              </div>

              {state?.paymentConfig.paynow && (
                <div className="pt-2 border-t border-white/10 flex items-center gap-3">
                  <TrialQrCode
                    seedText={`${state.paymentConfig.trialUen}-${entry.stall.id}`}
                    size={72}
                  />
                  <div className="text-xs text-stone-300 space-y-1">
                    <div className="font-medium text-stone-100">
                      Counter SGQR Standee
                    </div>
                    <div className="font-mono-tabular text-[11px] text-stone-400">
                      UEN: {state.paymentConfig.trialUen} · {state.paymentConfig.merchantLabel}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-amber-300">
                      <CreditCard className="h-3 w-3" />
                      <span>Unlinked trial mode</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-zinc-900/70 p-4 space-y-2.5">
              <div>
                <h3 className="font-display text-sm font-semibold text-stone-100">
                  Menu Stock & Availability
                </h3>
                <p className="text-[11px] text-stone-400">
                  Syncs live across all connected Customer Kiosks & Phones
                </p>
              </div>
              <div className="divide-y divide-white/10">
                {entry.dishes.map((dish) => {
                  const isSoldOut = state?.soldOutItemIds.includes(dish.id) ?? false;
                  return (
                    <div
                      key={dish.id}
                      className="flex items-center justify-between gap-2 py-2.5"
                    >
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-medium truncate ${
                            isSoldOut ? 'line-through text-stone-500' : 'text-stone-100'
                          }`}
                        >
                          {dish.name}
                        </div>
                        <div className="font-mono-tabular text-[11px] text-stone-400">
                          {dish.price} · {dish.prepMinutes}m prep
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleMenuItemSoldOut(entry.stall.id, dish.id)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          isSoldOut
                            ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                            : 'bg-zinc-800 text-emerald-300 border border-white/10 hover:bg-zinc-700'
                        }`}
                      >
                        {isSoldOut ? 'Sold Out' : 'In Stock'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
