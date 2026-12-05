import { useMemo, useState } from 'react';
import {
  Clock,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  StallCheckoutPayment,
  useHawkerStore,
} from '../context/HawkerStoreContext';
import {
  CatalogDish,
  formatCents,
  SG_PAYMENT_RAILS,
} from '../data/hawkerCatalog';
import { TABLE_PLACEMENTS } from '../scene/models/furniture';
import { TrialPaymentMethod } from '../types/hawker';
import { QueueAlertsCard } from './QueueAlertsCard';
import { QueueDots } from './QueueDots';
import {
  SgTrialAuthorizeButton,
  SgTrialPaymentFlow,
  TrialTerminalDisclaimer,
} from './SgTrialPaymentFlow';

interface StallPayDraft {
  method: TrialPaymentMethod;
  providerLabel: string;
  cdcVoucherCents: number;
}

export function CustomerOrderView() {
  const {
    activeCentre,
    centreCatalog,
    selectedDiningChoice,
    setSelectedDiningChoice,
    kioskFilterStallId,
    setKioskFilterStallId,
    stallStates,
    cart,
    myTickets,
    addToCart,
    updateCartQty,
    clearCart,
    placeTrialOrder,
    subscribeToTicketAlerts,
    getStallQueueStats,
  } = useHawkerStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [customizingDish, setCustomizingDish] = useState<{
    dish: CatalogDish;
    stallName: string;
    unitCode: string;
  } | null>(null);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [dishNotes, setDishNotes] = useState<string>('');
  const [dishQty, setDishQty] = useState<number>(1);
  const [paymentDrafts, setPaymentDrafts] = useState<
    Record<string, StallPayDraft>
  >({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [authorizing, setAuthorizing] = useState(false);
  const [alertEmail, setAlertEmail] = useState('');
  const [alertPhone, setAlertPhone] = useState('');

  const visibleStalls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return centreCatalog
      .filter(
        (entry) =>
          kioskFilterStallId === 'all' || entry.stall.id === kioskFilterStallId
      )
      .map((entry) => ({
        ...entry,
        dishes: entry.dishes.filter(
          (d) =>
            !q ||
            d.name.toLowerCase().includes(q) ||
            d.description.toLowerCase().includes(q) ||
            entry.stall.name.toLowerCase().includes(q)
        ),
      }))
      .filter((entry) => entry.dishes.length > 0);
  }, [centreCatalog, kioskFilterStallId, searchQuery]);

  const cartGroupedByStall = useMemo(() => {
    const groups = new Map<
      string,
      {
        stallId: string;
        stallName: string;
        unitCode: string;
        items: typeof cart;
        subtotalCents: number;
      }
    >();
    cart.forEach((item) => {
      const existing = groups.get(item.stallId);
      if (existing) {
        existing.items.push(item);
        existing.subtotalCents += item.unitPriceCents * item.quantity;
      } else {
        groups.set(item.stallId, {
          stallId: item.stallId,
          stallName: item.stallName,
          unitCode: item.unitCode,
          items: [item],
          subtotalCents: item.unitPriceCents * item.quantity,
        });
      }
    });
    return Array.from(groups.values());
  }, [cart]);

  const getResolvedPaymentDraft = (
    stallId: string,
    subtotalCents: number
  ): StallPayDraft => {
    const cfg = stallStates[stallId]?.paymentConfig;
    const existing = paymentDrafts[stallId];
    if (existing && (!cfg || cfg[existing.method])) {
      return {
        ...existing,
        cdcVoucherCents: Math.min(subtotalCents, existing.cdcVoucherCents),
      };
    }
    const firstAllowed =
      SG_PAYMENT_RAILS.find((r) => cfg?.[r.id]) ?? SG_PAYMENT_RAILS[0];
    return {
      method: firstAllowed.id,
      providerLabel: firstAllowed.providers[0],
      cdcVoucherCents: 0,
    };
  };

  const grandPayableCents = useMemo(() => {
    return cartGroupedByStall.reduce((sum, g) => {
      const draft = getResolvedPaymentDraft(g.stallId, g.subtotalCents);
      return sum + Math.max(0, g.subtotalCents - draft.cdcVoucherCents);
    }, 0);
  }, [cartGroupedByStall, paymentDrafts, stallStates]);

  const openDishCustomizer = (
    dish: CatalogDish,
    stallName: string,
    unitCode: string
  ) => {
    setCustomizingDish({ dish, stallName, unitCode });
    setSelectedOption(dish.customizations[0] ?? '');
    setDishNotes('');
    setDishQty(1);
  };

  const confirmAddDish = () => {
    if (!customizingDish) return;
    addToCart({
      stallId: customizingDish.dish.stallId,
      stallName: customizingDish.stallName,
      unitCode: customizingDish.unitCode,
      itemId: customizingDish.dish.id,
      name: customizingDish.dish.name,
      unitPriceCents: customizingDish.dish.priceCents,
      quantity: dishQty,
      option: selectedOption || undefined,
      notes: dishNotes.trim() || undefined,
    });
    setCustomizingDish(null);
  };

  const handlePlaceOrder = async () => {
    if (authorizing) return;
    setAuthorizing(true);
    await new Promise((resolve) => window.setTimeout(resolve, 550));

    const resolved: Record<string, StallCheckoutPayment> = {};
    cartGroupedByStall.forEach((g) => {
      const draft = getResolvedPaymentDraft(g.stallId, g.subtotalCents);
      resolved[g.stallId] = {
        method: draft.method,
        providerLabel: draft.providerLabel,
        cdcVoucherCents: draft.cdcVoucherCents,
      };
    });

    const created = await placeTrialOrder({
      source: 'kiosk',
      tableCode:
        selectedDiningChoice === 'takeaway' ? undefined : selectedDiningChoice,
      paymentByStall: resolved,
    });

    if (created.length > 0 && (alertEmail.trim() || alertPhone.trim())) {
      await Promise.all(
        created.map((t) =>
          subscribeToTicketAlerts({
            ticketId: t.id,
            email: alertEmail.trim() || undefined,
            phone: alertPhone.trim() || undefined,
          })
        )
      );
    }

    setAuthorizing(false);
    setCheckoutOpen(false);
  };

  return (
    <div className="fixed inset-0 z-20 overflow-y-auto bg-stone-100 text-stone-900 pt-16 pb-8 px-4 sm:px-6">
      <div className="mx-auto max-w-[1400px] grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Main Menu Browser (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-stone-900">
                  {activeCentre.name} · Self-Order Kiosk
                </h2>
                <p className="text-xs text-stone-500">
                  {activeCentre.region}
                  {activeCentre.address ? ` · ${activeCentre.address}` : ''} · Live queue dots & SGQR/NETS/Cards
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="kiosk-table-select"
                  className="text-xs font-medium text-stone-600"
                >
                  Seat / Pickup:
                </label>
                <select
                  id="kiosk-table-select"
                  value={selectedDiningChoice}
                  onChange={(e) => setSelectedDiningChoice(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="takeaway">Self-Pickup / Takeaway</option>
                  {TABLE_PLACEMENTS.map((t) => {
                    const code = t.label.replace('Table ', '');
                    return (
                      <option key={t.id} value={code}>
                        Dine-In · {t.label}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chicken rice, laksa, satay, kopi..."
                className="w-full rounded-lg border border-stone-300 bg-stone-50 pl-9 pr-3 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setKioskFilterStallId('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  kioskFilterStallId === 'all'
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                All Stalls ({centreCatalog.length})
              </button>
              {centreCatalog.map((entry) => {
                const stats = getStallQueueStats(entry.stall.id);
                const active = kioskFilterStallId === entry.stall.id;
                return (
                  <button
                    key={entry.stall.id}
                    type="button"
                    onClick={() => setKioskFilterStallId(entry.stall.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-2 ${
                      active
                        ? 'bg-amber-500 text-zinc-950 font-semibold'
                        : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                    }`}
                  >
                    <span className="font-mono-tabular">{entry.stall.unitCode}</span>
                    <span>{entry.stall.name.split(' ')[0]}</span>
                    <QueueDots
                      count={stats.activeCount}
                      maxDots={5}
                      size="xs"
                      showLabel={false}
                      tone="light"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-5">
            {visibleStalls.map((entry) => {
              const stats = getStallQueueStats(entry.stall.id);
              const stallState = stallStates[entry.stall.id];
              return (
                <section
                  key={entry.stall.id}
                  className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                        <span className="font-mono-tabular font-semibold text-amber-700">
                          {entry.stall.unitCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.stall.cuisineType}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 font-mono-tabular font-semibold text-stone-800">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                          {entry.stall.rating.toFixed(1)} ({entry.stall.reviewCount})
                        </span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-stone-900">
                        {entry.stall.name}
                      </h3>
                    </div>

                    <div className="flex flex-col items-end gap-1 text-xs text-stone-600">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-stone-500">Queue:</span>
                        <QueueDots
                          count={stats.activeCount}
                          maxDots={10}
                          size="sm"
                          tone="light"
                        />
                      </div>
                      <div className="flex items-center gap-1 font-mono-tabular text-[11px] text-stone-500">
                        <Clock className="h-3 w-3 text-amber-600" />
                        <span>~{stats.estWaitMinutes} min wait</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {entry.dishes.map((dish) => {
                      const soldOut = stallState?.soldOutItemIds.includes(dish.id);
                      return (
                        <div
                          key={dish.id}
                          className={`flex flex-col justify-between rounded-xl border p-3.5 transition-colors ${
                            soldOut
                              ? 'border-stone-200 bg-stone-50 opacity-60'
                              : 'border-stone-200 bg-stone-50/50 hover:border-amber-400'
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-semibold text-sm text-stone-900">
                                {dish.name}
                              </h4>
                              <span className="font-mono-tabular text-sm font-bold text-amber-700 shrink-0">
                                {dish.price}
                              </span>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-stone-600">
                              {dish.description}
                            </p>
                          </div>

                          <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-stone-200/70">
                            <span className="font-mono-tabular text-[11px] text-stone-500">
                              {dish.prepMinutes} min prep
                              {dish.signature ? ' · House Signature' : ''}
                            </span>
                            {soldOut ? (
                              <span className="text-xs font-semibold text-red-600">
                                Sold Out
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  openDishCustomizer(
                                    dish,
                                    entry.stall.name,
                                    entry.stall.unitCode
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                Add
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>

        {/* Right Rail: Order Tray + Queue Tickets (4 cols) */}
        <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-amber-600" />
                <h3 className="font-display text-base font-bold text-stone-900">
                  Your Order Tray
                </h3>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>

            {cartGroupedByStall.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-500">
                Select dishes from any stall to start a trial order.
              </div>
            ) : (
              <div className="space-y-4">
                {cartGroupedByStall.map((group) => (
                  <div
                    key={group.stallId}
                    className="rounded-lg border border-stone-200 bg-stone-50 p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-stone-900 truncate">
                        {group.unitCode} · {group.stallName}
                      </span>
                      <span className="font-mono-tabular font-bold text-stone-800 shrink-0">
                        {formatCents(group.subtotalCents)}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {group.items.map((item) => (
                        <div
                          key={item.cartItemId}
                          className="flex items-start justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-stone-800 truncate">
                              {item.name}
                            </div>
                            {item.option && (
                              <div className="text-[11px] text-stone-500">
                                {item.option}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.cartItemId, -1)}
                              className="h-6 w-6 rounded border border-stone-300 bg-white flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="font-mono-tabular w-5 text-center font-semibold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.cartItemId, 1)}
                              className="h-6 w-6 rounded border border-stone-300 bg-white flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-between pt-2 border-t border-stone-200 text-sm font-bold">
                  <span>Payable Total</span>
                  <span className="font-mono-tabular text-base text-amber-700">
                    {formatCents(grandPayableCents)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setCheckoutOpen(true)}
                  className="w-full rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer"
                >
                  Choose SG Payment & Pay (Trial)
                </button>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-stone-900">
                Your Active Queue Tickets
              </h3>
              <span className="font-mono-tabular text-xs text-stone-500">
                {myTickets.length}
              </span>
            </div>

            {myTickets.length === 0 ? (
              <p className="text-xs text-stone-500">
                Placed orders sync live across all connected screens and alert monitored stalls.
              </p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {myTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className={`rounded-lg border p-2.5 text-xs ${
                      ticket.prepStatus === 'ready'
                        ? 'border-emerald-500 bg-emerald-50'
                        : 'border-stone-200 bg-stone-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular text-sm font-bold text-stone-900">
                        {ticket.ticketNumber}
                      </span>
                      <span
                        className={`font-semibold ${
                          ticket.prepStatus === 'ready'
                            ? 'text-emerald-700'
                            : ticket.prepStatus === 'preparing'
                              ? 'text-amber-700'
                              : ticket.prepStatus === 'collected'
                                ? 'text-stone-400'
                                : 'text-stone-600'
                        }`}
                      >
                        {ticket.prepStatus === 'ready'
                          ? 'Ready for Pickup'
                          : ticket.prepStatus === 'preparing'
                            ? 'Cooking'
                            : ticket.prepStatus === 'collected'
                              ? 'Collected'
                              : 'In Queue'}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-stone-600 truncate">
                      {ticket.unitCode} · {ticket.stallName}
                    </div>
                    <div className="mt-1 font-mono-tabular text-[11px] text-stone-500">
                      {formatCents(ticket.totalCents)} ·{' '}
                      {ticket.paymentProviderLabel ?? ticket.paymentMethod.toUpperCase()}
                      {ticket.authCode ? ` · ${ticket.authCode}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <QueueAlertsCard tickets={myTickets} />
        </div>
      </div>

      {/* Dish Customization Modal */}
      {customizingDish && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono-tabular text-xs text-amber-700 font-semibold">
                  {customizingDish.unitCode} · {customizingDish.stallName}
                </div>
                <h3 className="font-display text-lg font-bold text-stone-900">
                  {customizingDish.dish.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCustomizingDish(null)}
                className="h-8 w-8 rounded-lg border border-stone-200 flex items-center justify-center text-stone-500 hover:bg-stone-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-stone-600">{customizingDish.dish.description}</p>

            <div>
              <div className="text-xs font-semibold text-stone-800 mb-2">
                Select Option
              </div>
              <div className="space-y-1.5">
                {customizingDish.dish.customizations.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSelectedOption(opt)}
                    className={`w-full rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer ${
                      selectedOption === opt
                        ? 'border-amber-600 bg-amber-50 text-amber-950 font-semibold'
                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="kiosk-notes"
                className="block text-xs font-semibold text-stone-800 mb-1"
              >
                Special Request (Optional)
              </label>
              <input
                id="kiosk-notes"
                type="text"
                value={dishNotes}
                onChange={(e) => setDishNotes(e.target.value)}
                placeholder="e.g. No coriander, chili on the side"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-stone-100">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDishQty((q) => Math.max(1, q - 1))}
                  className="h-9 w-9 rounded-lg border border-stone-300 flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="font-mono-tabular w-6 text-center text-sm font-bold">
                  {dishQty}
                </span>
                <button
                  type="button"
                  onClick={() => setDishQty((q) => q + 1)}
                  className="h-9 w-9 rounded-lg border border-stone-300 flex items-center justify-center hover:bg-stone-100 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={confirmAddDish}
                className="rounded-xl bg-stone-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-amber-600 transition-colors cursor-pointer"
              >
                Add ·{' '}
                <span className="font-mono-tabular">
                  {formatCents(customizingDish.dish.priceCents * dishQty)}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Singapore Realistic Trial Payment Terminal Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-stone-900">
                  Hawker Trial Payment Terminal
                </h3>
                <TrialTerminalDisclaimer />
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="h-8 w-8 rounded-lg border border-stone-200 flex items-center justify-center text-stone-500 hover:bg-stone-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              {cartGroupedByStall.map((group) => {
                const draft = getResolvedPaymentDraft(
                  group.stallId,
                  group.subtotalCents
                );
                const cfg = stallStates[group.stallId]?.paymentConfig;
                return (
                  <div
                    key={group.stallId}
                    className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-stone-900">
                      <span>
                        {group.unitCode} · {group.stallName}
                      </span>
                      <span className="font-mono-tabular text-stone-700">
                        Subtotal {formatCents(group.subtotalCents)}
                      </span>
                    </div>

                    <SgTrialPaymentFlow
                      stallId={group.stallId}
                      stallName={group.stallName}
                      unitCode={group.unitCode}
                      subtotalCents={group.subtotalCents}
                      paymentConfig={cfg}
                      selectedMethod={draft.method}
                      selectedProvider={draft.providerLabel}
                      cdcVoucherCents={draft.cdcVoucherCents}
                      onSelectMethod={(method, defaultProvider) =>
                        setPaymentDrafts((prev) => ({
                          ...prev,
                          [group.stallId]: {
                            ...draft,
                            method,
                            providerLabel: defaultProvider,
                          },
                        }))
                      }
                      onSelectProvider={(providerLabel) =>
                        setPaymentDrafts((prev) => ({
                          ...prev,
                          [group.stallId]: {
                            ...draft,
                            providerLabel,
                          },
                        }))
                      }
                      onChangeCdcVoucher={(cdcVoucherCents) =>
                        setPaymentDrafts((prev) => ({
                          ...prev,
                          [group.stallId]: {
                            ...draft,
                            cdcVoucherCents,
                          },
                        }))
                      }
                    />
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-2">
              <div className="text-xs font-semibold text-stone-800">
                Optional: Email / SMS Queue Status Updates
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="email"
                  value={alertEmail}
                  onChange={(e) => setAlertEmail(e.target.value)}
                  placeholder="Email (e.g. diner@example.sg)"
                  className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <input
                  type="tel"
                  value={alertPhone}
                  onChange={(e) => setAlertPhone(e.target.value)}
                  placeholder="SMS (+65 9123 4567)"
                  className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <SgTrialAuthorizeButton
              authorizing={authorizing}
              totalCents={grandPayableCents}
              onClick={handlePlaceOrder}
            />
          </div>
        </div>
      )}
    </div>
  );
}
