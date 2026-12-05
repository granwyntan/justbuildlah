import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Star,
  Store,
  Ticket,
  Utensils,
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

type MobileTab = 'menu' | 'cart' | 'tickets';

interface StallPayDraft {
  method: TrialPaymentMethod;
  providerLabel: string;
  cdcVoucherCents: number;
}

export function MobileOrderView() {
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
    placeTrialOrder,
    subscribeToTicketAlerts,
    getStallQueueStats,
    setWorkspaceView,
    setActiveStallId,
  } = useHawkerStore();

  const [activeTab, setActiveTab] = useState<MobileTab>('menu');
  const [customizingDish, setCustomizingDish] = useState<{
    dish: CatalogDish;
    stallName: string;
    unitCode: string;
  } | null>(null);
  const [selectedOption, setSelectedOption] = useState('');
  const [qty, setQty] = useState(1);
  const [paymentDrafts, setPaymentDrafts] = useState<
    Record<string, StallPayDraft>
  >({});
  const [authorizing, setAuthorizing] = useState(false);
  const [alertEmail, setAlertEmail] = useState('');
  const [alertPhone, setAlertPhone] = useState('');

  const selectedStallEntry = useMemo(() => {
    if (kioskFilterStallId === 'all') return centreCatalog[0];
    return (
      centreCatalog.find((e) => e.stall.id === kioskFilterStallId) ??
      centreCatalog[0]
    );
  }, [centreCatalog, kioskFilterStallId]);

  const cartGrouped = useMemo(() => {
    const map = new Map<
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
      const existing = map.get(item.stallId);
      if (existing) {
        existing.items.push(item);
        existing.subtotalCents += item.unitPriceCents * item.quantity;
      } else {
        map.set(item.stallId, {
          stallId: item.stallId,
          stallName: item.stallName,
          unitCode: item.unitCode,
          items: [item],
          subtotalCents: item.unitPriceCents * item.quantity,
        });
      }
    });
    return Array.from(map.values());
  }, [cart]);

  const totalCartItems = useMemo(
    () => cart.reduce((s, c) => s + c.quantity, 0),
    [cart]
  );

  const getDraft = (stallId: string, subtotalCents: number): StallPayDraft => {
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

  const totalPayableCents = useMemo(() => {
    return cartGrouped.reduce((sum, g) => {
      const d = getDraft(g.stallId, g.subtotalCents);
      return sum + Math.max(0, g.subtotalCents - d.cdcVoucherCents);
    }, 0);
  }, [cartGrouped, paymentDrafts, stallStates]);

  const handleCheckout = async () => {
    if (authorizing || cartGrouped.length === 0) return;
    setAuthorizing(true);
    await new Promise((resolve) => window.setTimeout(resolve, 550));

    const resolved: Record<string, StallCheckoutPayment> = {};
    cartGrouped.forEach((g) => {
      const d = getDraft(g.stallId, g.subtotalCents);
      resolved[g.stallId] = {
        method: d.method,
        providerLabel: d.providerLabel,
        cdcVoucherCents: d.cdcVoucherCents,
      };
    });

    const created = await placeTrialOrder({
      source: 'mobile',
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
    setActiveTab('tickets');
  };

  const selectedStallStats = getStallQueueStats(selectedStallEntry.stall.id);

  const phoneShell = (
    <div className="relative flex flex-col w-full h-full md:w-[390px] md:h-[760px] md:max-h-[84vh] md:rounded-[34px] md:border-[6px] md:border-zinc-800 bg-stone-50 text-stone-900 overflow-hidden shadow-2xl">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 bg-white border-b border-stone-200 px-4 h-14 shrink-0">
        <div className="min-w-0">
          <div className="font-display text-sm font-bold text-stone-900 truncate">
            {activeCentre.name}
          </div>
          <div className="text-[11px] text-stone-500 flex items-center gap-1.5">
            <QrCode className="h-3 w-3 text-amber-600 shrink-0" />
            <span>Seat / Pickup:</span>
            <select
              value={selectedDiningChoice}
              onChange={(e) => setSelectedDiningChoice(e.target.value)}
              aria-label="Select dining seat or takeaway"
              className="font-mono-tabular font-semibold text-stone-800 bg-transparent focus:outline-none"
            >
              <option value="takeaway">Takeaway</option>
              {TABLE_PLACEMENTS.map((t) => {
                const code = t.label.replace('Table ', '');
                return (
                  <option key={t.id} value={code}>
                    Table {code}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('tickets')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-3 min-h-[38px] text-xs font-semibold text-stone-800 hover:bg-stone-200 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Ticket className="h-3.5 w-3.5 text-amber-600" />
          <span className="font-mono-tabular">{myTickets.length}</span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-3.5 py-3 pb-28 space-y-3">
        {activeTab === 'menu' && (
          <>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {centreCatalog.map((entry) => {
                const stats = getStallQueueStats(entry.stall.id);
                const active = selectedStallEntry.stall.id === entry.stall.id;
                return (
                  <button
                    key={entry.stall.id}
                    type="button"
                    onClick={() => setKioskFilterStallId(entry.stall.id)}
                    className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-left transition-colors cursor-pointer shrink-0 ${
                      active
                        ? 'border-amber-500 bg-amber-500 text-zinc-950'
                        : 'border-stone-200 bg-white text-stone-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tabular text-[10px] font-bold opacity-80">
                        {entry.stall.unitCode} · ~{stats.estWaitMinutes}m
                      </span>
                      <QueueDots
                        count={stats.activeCount}
                        maxDots={5}
                        size="xs"
                        showLabel={false}
                        tone="light"
                      />
                    </div>
                    <div className="text-xs font-semibold whitespace-nowrap">
                      {entry.stall.name.split(' ').slice(0, 2).join(' ')}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono-tabular font-semibold text-amber-700">
                    {selectedStallEntry.stall.unitCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 font-mono-tabular font-semibold text-stone-800">
                    <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                    {selectedStallEntry.stall.rating.toFixed(1)} (
                    {selectedStallEntry.stall.reviewCount})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <QueueDots
                    count={selectedStallStats.activeCount}
                    maxDots={8}
                    size="sm"
                    tone="light"
                  />
                  <span className="font-mono-tabular flex items-center gap-1">
                    <Clock className="h-3 w-3 text-amber-600" />
                    ~{selectedStallStats.estWaitMinutes}m
                  </span>
                </div>
              </div>
              <h3 className="font-display text-base font-bold text-stone-900">
                {selectedStallEntry.stall.name}
              </h3>
              <p className="text-xs text-stone-500">
                {selectedStallEntry.stall.tagline}
              </p>
            </div>

            <div className="space-y-2.5">
              {selectedStallEntry.dishes.map((dish) => {
                const soldOut =
                  stallStates[selectedStallEntry.stall.id]?.soldOutItemIds.includes(
                    dish.id
                  );
                return (
                  <div
                    key={dish.id}
                    className={`rounded-2xl border bg-white p-3.5 flex items-center justify-between gap-3 ${
                      soldOut ? 'border-stone-200 opacity-60' : 'border-stone-200'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-stone-900">
                        {dish.name}
                      </div>
                      <p className="text-xs text-stone-500 line-clamp-2 mt-0.5">
                        {dish.description}
                      </p>
                      <div className="mt-1.5 font-mono-tabular text-xs font-bold text-amber-700">
                        {dish.price} · {dish.prepMinutes}m
                      </div>
                    </div>

                    {soldOut ? (
                      <span className="text-xs font-semibold text-red-600 shrink-0">
                        Sold Out
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setCustomizingDish({
                            dish,
                            stallName: selectedStallEntry.stall.name,
                            unitCode: selectedStallEntry.stall.unitCode,
                          });
                          setSelectedOption(dish.customizations[0] ?? '');
                          setQty(1);
                        }}
                        className="min-h-[44px] min-w-[44px] rounded-xl bg-stone-900 text-white flex items-center justify-center hover:bg-amber-600 transition-colors cursor-pointer shrink-0"
                        aria-label={`Add ${dish.name}`}
                      >
                        <Plus className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {activeTab === 'cart' && (
          <div className="space-y-3">
            <div>
              <h3 className="font-display text-base font-bold text-stone-900">
                Mobile Order & SG Pay
              </h3>
              <TrialTerminalDisclaimer />
            </div>

            {cartGrouped.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center space-y-3">
                <p className="text-xs text-stone-500">Your tray is empty.</p>
                <button
                  type="button"
                  onClick={() => setActiveTab('menu')}
                  className="min-h-[44px] rounded-xl bg-stone-900 px-4 text-xs font-semibold text-white cursor-pointer"
                >
                  Browse Stall Menus
                </button>
              </div>
            ) : (
              <>
                {cartGrouped.map((group) => {
                  const cfg = stallStates[group.stallId]?.paymentConfig;
                  const draft = getDraft(group.stallId, group.subtotalCents);
                  return (
                    <div
                      key={group.stallId}
                      className="rounded-2xl border border-stone-200 bg-white p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>
                          {group.unitCode} · {group.stallName}
                        </span>
                        <span className="font-mono-tabular text-amber-700">
                          {formatCents(group.subtotalCents)}
                        </span>
                      </div>

                      {group.items.map((item) => (
                        <div
                          key={item.cartItemId}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-stone-900 truncate">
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
                              className="min-h-[36px] min-w-[36px] rounded-lg border border-stone-300 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="font-mono-tabular w-5 text-center font-bold">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.cartItemId, 1)}
                              className="min-h-[36px] min-w-[36px] rounded-lg border border-stone-300 flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}

                      <SgTrialPaymentFlow
                        compact
                        stallId={group.stallId}
                        stallName={group.stallName}
                        unitCode={group.unitCode}
                        subtotalCents={group.subtotalCents}
                        paymentConfig={cfg}
                        selectedMethod={draft.method}
                        selectedProvider={draft.providerLabel}
                        cdcVoucherCents={draft.cdcVoucherCents}
                        onSelectMethod={(method, defaultProvider) =>
                          setPaymentDrafts((p) => ({
                            ...p,
                            [group.stallId]: {
                              ...draft,
                              method,
                              providerLabel: defaultProvider,
                            },
                          }))
                        }
                        onSelectProvider={(providerLabel) =>
                          setPaymentDrafts((p) => ({
                            ...p,
                            [group.stallId]: {
                              ...draft,
                              providerLabel,
                            },
                          }))
                        }
                        onChangeCdcVoucher={(cdcVoucherCents) =>
                          setPaymentDrafts((p) => ({
                            ...p,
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

                <div className="rounded-2xl border border-stone-200 bg-white p-3.5 space-y-2">
                  <div className="text-xs font-semibold text-stone-800">
                    Queue Status Email / SMS Updates (Optional)
                  </div>
                  <input
                    type="email"
                    value={alertEmail}
                    onChange={(e) => setAlertEmail(e.target.value)}
                    placeholder="Email (e.g. diner@example.sg)"
                    className="w-full rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <input
                    type="tel"
                    value={alertPhone}
                    onChange={(e) => setAlertPhone(e.target.value)}
                    placeholder="SMS (+65 9123 4567)"
                    className="w-full rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-2 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'tickets' && (
          <div className="space-y-3">
            <h3 className="font-display text-base font-bold text-stone-900">
              Live Queue Tickets
            </h3>
            {myTickets.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 bg-white p-6 text-center text-xs text-stone-500">
                Place an order on your phone to trigger real-time stall queue updates across all connected screens.
              </div>
            ) : (
              myTickets.map((t) => (
                <div
                  key={t.id}
                  className={`rounded-2xl border p-4 space-y-2 ${
                    t.prepStatus === 'ready'
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-stone-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-xl font-bold text-stone-900">
                      {t.ticketNumber}
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        t.prepStatus === 'ready'
                          ? 'text-emerald-700'
                          : t.prepStatus === 'preparing'
                            ? 'text-amber-700'
                            : 'text-stone-600'
                      }`}
                    >
                      {t.prepStatus === 'ready'
                        ? 'Ready · Collect at Stall'
                        : t.prepStatus === 'preparing'
                          ? 'Preparing Now'
                          : t.prepStatus === 'collected'
                            ? 'Collected'
                            : 'In Queue'}
                    </span>
                  </div>
                  <div className="text-xs text-stone-600">
                    {t.unitCode} · {t.stallName}
                  </div>
                  <div className="font-mono-tabular text-xs text-stone-500">
                    {formatCents(t.totalCents)} ·{' '}
                    {t.tableCode ? `Table ${t.tableCode}` : 'Takeaway'} ·{' '}
                    {t.paymentProviderLabel ?? t.paymentMethod.toUpperCase()}
                    {t.authCode ? ` (${t.authCode})` : ''}
                  </div>
                </div>
              ))
            )}

            <QueueAlertsCard tickets={myTickets} compact />
          </div>
        )}
      </div>

      {totalCartItems > 0 && activeTab !== 'tickets' && (
        <div className="absolute bottom-16 left-0 right-0 px-3.5 pb-2 bg-gradient-to-t from-stone-50 via-stone-50 to-transparent">
          {activeTab === 'menu' ? (
            <button
              type="button"
              onClick={() => setActiveTab('cart')}
              className="w-full min-h-[48px] rounded-xl bg-amber-500 px-4 flex items-center justify-between text-sm font-bold text-zinc-950 shadow-lg hover:bg-amber-400 transition-colors cursor-pointer"
            >
              <span>View Tray ({totalCartItems})</span>
              <span className="font-mono-tabular">{formatCents(totalPayableCents)}</span>
            </button>
          ) : (
            <SgTrialAuthorizeButton
              authorizing={authorizing}
              totalCents={totalPayableCents}
              label="Authorize SG Pay (Trial)"
              onClick={handleCheckout}
            />
          )}
        </div>
      )}

      <nav
        className="grid grid-cols-3 h-16 bg-white border-t border-stone-200 shrink-0"
        aria-label="Mobile navigation"
      >
        <button
          type="button"
          onClick={() => setActiveTab('menu')}
          className={`flex flex-col items-center justify-center min-h-[44px] cursor-pointer ${
            activeTab === 'menu' ? 'text-amber-600' : 'text-stone-500'
          }`}
        >
          <Utensils className="h-5 w-5" />
          <span className="text-[11px] font-medium mt-0.5">Menu</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('cart')}
          className={`flex flex-col items-center justify-center min-h-[44px] cursor-pointer ${
            activeTab === 'cart' ? 'text-amber-600' : 'text-stone-500'
          }`}
        >
          <ShoppingBag className="h-5 w-5" />
          <span className="text-[11px] font-medium mt-0.5 font-mono-tabular">
            Tray ({totalCartItems})
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('tickets')}
          className={`flex flex-col items-center justify-center min-h-[44px] cursor-pointer ${
            activeTab === 'tickets' ? 'text-amber-600' : 'text-stone-500'
          }`}
        >
          <Ticket className="h-5 w-5" />
          <span className="text-[11px] font-medium mt-0.5 font-mono-tabular">
            Tickets ({myTickets.length})
          </span>
        </button>
      </nav>

      {customizingDish && (
        <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/50">
          <div className="rounded-t-3xl bg-white p-4 space-y-3 shadow-2xl">
            <div className="mx-auto h-1.5 w-10 rounded-full bg-stone-300" />
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono-tabular text-[11px] text-amber-700 font-semibold">
                  {customizingDish.unitCode} · {customizingDish.stallName}
                </div>
                <h4 className="font-display text-base font-bold text-stone-900">
                  {customizingDish.dish.name}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setCustomizingDish(null)}
                className="min-h-[40px] min-w-[40px] rounded-lg border border-stone-200 flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              {customizingDish.dish.customizations.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSelectedOption(opt)}
                  className={`w-full min-h-[44px] rounded-xl border px-3 text-left text-xs font-medium cursor-pointer ${
                    selectedOption === opt
                      ? 'border-amber-600 bg-amber-50 text-amber-950 font-semibold'
                      : 'border-stone-200 bg-white text-stone-700'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-stone-300 flex items-center justify-center cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="font-mono-tabular text-sm font-bold w-6 text-center">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="min-h-[44px] min-w-[44px] rounded-xl border border-stone-300 flex items-center justify-center cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  addToCart({
                    stallId: customizingDish.dish.stallId,
                    stallName: customizingDish.stallName,
                    unitCode: customizingDish.unitCode,
                    itemId: customizingDish.dish.id,
                    name: customizingDish.dish.name,
                    unitPriceCents: customizingDish.dish.priceCents,
                    quantity: qty,
                    option: selectedOption || undefined,
                  });
                  setCustomizingDish(null);
                }}
                className="min-h-[44px] rounded-xl bg-stone-900 px-5 text-xs font-bold text-white cursor-pointer"
              >
                Add ·{' '}
                <span className="font-mono-tabular">
                  {formatCents(customizingDish.dish.priceCents * qty)}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-20 bg-zinc-950 text-stone-100 md:pt-16 md:pb-6 md:px-6 overflow-y-auto">
      <div className="h-full md:h-auto md:mx-auto md:max-w-[1060px] flex flex-col md:flex-row items-center justify-center gap-8 pt-14 md:pt-2">
        {phoneShell}

        <div className="hidden md:flex flex-col max-w-sm space-y-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-amber-400">
              Multi-Device Synced Mobile Companion
            </div>
            <h2 className="font-display text-2xl font-bold text-stone-50">
              Scan Table QR & Order from Phone
            </h2>
            <p className="text-xs leading-relaxed text-stone-400">
              Orders placed from any phone or kiosk broadcast over WebSockets in real time, notifying monitored stalls in the 3D view and updating live kitchen queues.
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-zinc-900/80 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-stone-400">Hawker Centre</span>
              <span className="font-medium text-stone-100 truncate max-w-[200px]">
                {activeCentre.name}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-stone-400">Seat / Pickup</span>
              <span className="font-mono-tabular font-semibold text-amber-300">
                {selectedDiningChoice === 'takeaway'
                  ? 'Takeaway'
                  : `Table ${selectedDiningChoice}`}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-stone-400">Focused Stall</span>
              <span className="font-medium text-stone-100">
                {selectedStallEntry.stall.unitCode} · {selectedStallEntry.stall.name}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-stone-400">Your Mobile Tickets</span>
              <span className="font-mono-tabular font-semibold text-emerald-400">
                {myTickets.length} active
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveStallId(selectedStallEntry.stall.id);
                setWorkspaceView('stall');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-stone-100 hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <Store className="h-3.5 w-3.5 text-amber-400" />
              Inspect in Stall Screen
            </button>
            <button
              type="button"
              onClick={() => setWorkspaceView('3d')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              View Alerts & Heatmap in 3D
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
