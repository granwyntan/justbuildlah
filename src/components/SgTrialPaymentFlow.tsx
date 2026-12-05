import { useState } from 'react';
import {
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
  QrCode,
  ShieldCheck,
  Smartphone,
  Ticket,
  Wifi,
} from 'lucide-react';
import { formatCents, SG_PAYMENT_RAILS } from '../data/hawkerCatalog';
import { StallPaymentConfig, TrialPaymentMethod } from '../types/hawker';
import { TrialQrCode } from './TrialQrCode';

export interface SelectedPaymentDetail {
  method: TrialPaymentMethod;
  providerLabel: string;
  cdcVoucherCents: number;
}

interface SgTrialPaymentFlowProps {
  stallId: string;
  stallName: string;
  unitCode: string;
  subtotalCents: number;
  paymentConfig?: StallPaymentConfig;
  selectedMethod: TrialPaymentMethod;
  selectedProvider: string;
  cdcVoucherCents: number;
  compact?: boolean;
  onSelectMethod: (method: TrialPaymentMethod, defaultProvider: string) => void;
  onSelectProvider: (provider: string) => void;
  onChangeCdcVoucher: (cents: number) => void;
}

export function getPaymentRailIcon(method: TrialPaymentMethod) {
  switch (method) {
    case 'paynow':
      return QrCode;
    case 'nets':
      return Wifi;
    case 'card':
      return CreditCard;
    case 'ewallet':
      return Smartphone;
    case 'fast':
      return Building2;
    case 'cash':
      return Banknote;
  }
}

export function SgTrialPaymentFlow({
  stallId,
  unitCode,
  subtotalCents,
  paymentConfig,
  selectedMethod,
  selectedProvider,
  cdcVoucherCents,
  compact = false,
  onSelectMethod,
  onSelectProvider,
  onChangeCdcVoucher,
}: SgTrialPaymentFlowProps) {
  const [cardLast4, setCardLast4] = useState('4242');
  const [cardScheme, setCardScheme] = useState<'Visa' | 'Mastercard' | 'Amex'>('Visa');
  const [netsPinEntered, setNetsPinEntered] = useState(false);
  const [fastRefCopied, setFastRefCopied] = useState(false);

  const activeRail =
    SG_PAYMENT_RAILS.find((r) => r.id === selectedMethod) ?? SG_PAYMENT_RAILS[0];
  const payableCents = Math.max(0, subtotalCents - cdcVoucherCents);
  const uen = paymentConfig?.trialUen ?? 'T26SG0101A';
  const fastRef = `TT-${unitCode.replace('#', '')}-${subtotalCents}`;

  return (
    <div className="space-y-2.5">
      {/* 6 Singapore Payment Rails Selector */}
      <div className={`grid ${compact ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5`}>
        {SG_PAYMENT_RAILS.map((rail) => {
          const allowed = paymentConfig ? paymentConfig[rail.id] : true;
          const active = selectedMethod === rail.id;
          const Icon = getPaymentRailIcon(rail.id);
          return (
            <button
              key={rail.id}
              type="button"
              disabled={!allowed}
              onClick={() => onSelectMethod(rail.id, rail.providers[0])}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-[11px] font-medium transition-colors whitespace-nowrap ${
                !allowed
                  ? 'border-stone-200 bg-stone-100 text-stone-300 cursor-not-allowed'
                  : active
                    ? 'border-amber-600 bg-amber-500/15 text-amber-950 font-semibold cursor-pointer'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 cursor-pointer'
              }`}
              title={allowed ? rail.description : `${rail.label} disabled by stall`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{rail.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* CDC Hawker Voucher Redemption Row (Singapore Trial) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal-200 bg-teal-50/70 px-2.5 py-1.5 text-[11px]">
        <div className="flex items-center gap-1.5 text-teal-900 font-medium">
          <Ticket className="h-3.5 w-3.5 text-teal-700 shrink-0" />
          <span>CDC Hawker Voucher</span>
        </div>
        <div className="flex items-center gap-1">
          {[0, 200, 500].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => onChangeCdcVoucher(Math.min(subtotalCents, amt))}
              className={`rounded px-2 py-0.5 font-mono-tabular font-semibold transition-colors cursor-pointer ${
                cdcVoucherCents === amt || (amt > 0 && cdcVoucherCents === Math.min(subtotalCents, amt))
                  ? 'bg-teal-700 text-white'
                  : 'bg-white text-teal-800 border border-teal-200 hover:bg-teal-100'
              }`}
            >
              {amt === 0 ? 'None' : `-$${amt / 100}`}
            </button>
          ))}
        </div>
      </div>

      {/* Provider & Terminal Simulation Box */}
      <div className="rounded-xl border border-stone-200 bg-white p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[11px] font-semibold text-stone-800">
            {activeRail.label}
          </div>
          <div className="font-mono-tabular text-xs font-bold text-amber-700">
            Due: {formatCents(payableCents)}
          </div>
        </div>

        {/* Provider Pills */}
        <div className="flex flex-wrap gap-1">
          {activeRail.providers.map((prov) => (
            <button
              key={prov}
              type="button"
              onClick={() => onSelectProvider(prov)}
              className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                selectedProvider === prov
                  ? 'border-stone-900 bg-stone-900 text-white'
                  : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
              }`}
            >
              {prov}
            </button>
          ))}
        </div>

        {/* Method-specific Realistic Singapore Trial UI */}
        {selectedMethod === 'paynow' && (
          <div className="flex items-center gap-3 pt-1">
            <TrialQrCode
              seedText={`SGQR-${uen}-${stallId}-${payableCents}-${selectedProvider}`}
              size={compact ? 74 : 84}
            />
            <div className="text-[11px] text-stone-600 space-y-1 min-w-0">
              <div className="font-semibold text-stone-900">
                Unified SGQR · {selectedProvider}
              </div>
              <div className="font-mono-tabular text-stone-700">
                PayNow UEN: {uen}
              </div>
              <div className="text-stone-500">
                Scan with {selectedProvider} to simulate instant settlement.
              </div>
            </div>
          </div>
        )}

        {selectedMethod === 'nets' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg bg-sky-950 text-sky-50 p-2.5 text-[11px]">
            <div className="space-y-0.5">
              <div className="font-semibold text-sky-200">
                NETS Terminal · {selectedProvider}
              </div>
              <div className="font-mono-tabular text-sky-300">
                TID 8841{unitCode.slice(-2)} · {formatCents(payableCents)}
              </div>
            </div>
            {selectedProvider === 'NETS QR' ? (
              <TrialQrCode seedText={`NETSQR-${uen}-${payableCents}`} size={64} />
            ) : (
              <button
                type="button"
                onClick={() => setNetsPinEntered(true)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  netsPinEntered
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'bg-sky-400 text-zinc-950 hover:bg-sky-300'
                }`}
              >
                {netsPinEntered ? 'Card & PIN Verified (Demo)' : 'Simulate NETS Tap'}
              </button>
            )}
          </div>
        )}

        {selectedMethod === 'card' && (
          <div className="space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-2.5 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-stone-800">
                Contactless Card Terminal (Demo)
              </span>
              <div className="flex items-center gap-1">
                {(['Visa', 'Mastercard', 'Amex'] as const).map((scheme) => (
                  <button
                    key={scheme}
                    type="button"
                    onClick={() => {
                      setCardScheme(scheme);
                      setCardLast4(
                        scheme === 'Visa' ? '4242' : scheme === 'Mastercard' ? '5518' : '3782'
                      );
                      onSelectProvider(`${scheme} Tap`);
                    }}
                    className={`rounded px-1.5 py-0.5 font-semibold cursor-pointer ${
                      cardScheme === scheme
                        ? 'bg-stone-900 text-white'
                        : 'bg-white text-stone-600 border border-stone-200'
                    }`}
                  >
                    {scheme}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1.5 font-mono-tabular">
              <input
                type="text"
                readOnly
                value={`•••• •••• •••• ${cardLast4}`}
                aria-label="Demo card number"
                className="col-span-2 rounded border border-stone-300 bg-white px-2 py-1 text-[11px] text-stone-700"
              />
              <input
                type="text"
                readOnly
                value="08/29 · CVV"
                aria-label="Demo card expiry"
                className="rounded border border-stone-300 bg-white px-2 py-1 text-[11px] text-stone-700 text-center"
              />
            </div>
          </div>
        )}

        {selectedMethod === 'ewallet' && (
          <div className="flex items-center gap-3 pt-1">
            <TrialQrCode
              seedText={`WALLET-${selectedProvider}-${uen}-${payableCents}`}
              size={compact ? 70 : 80}
            />
            <div className="text-[11px] text-stone-600 space-y-1">
              <div className="font-semibold text-stone-900">
                {selectedProvider} Wallet QR
              </div>
              <div className="text-stone-500">
                Supports Alipay+, WeChat Pay RMB/SGD auto-FX, GrabPay, and ShopeePay.
              </div>
            </div>
          </div>
        )}

        {selectedMethod === 'fast' && (
          <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 p-2.5 text-[11px] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-indigo-950">
                FAST Interbank Transfer ({selectedProvider})
              </span>
              <span className="font-mono-tabular text-indigo-800">Instant SGD</span>
            </div>
            <div className="font-mono-tabular text-stone-700">
              Recipient UEN: {uen} · Ref: {fastRef}
            </div>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(`${uen} ${fastRef}`).catch(() => undefined);
                setFastRefCopied(true);
              }}
              className="rounded border border-indigo-300 bg-white px-2 py-1 font-semibold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
            >
              {fastRefCopied ? 'Reference Copied' : 'Copy UEN & Ref'}
            </button>
          </div>
        )}

        {selectedMethod === 'cash' && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
            <Banknote className="h-4 w-4 text-amber-700 shrink-0" />
            <span>
              Queue ticket prints immediately. Pay{' '}
              <strong className="font-mono-tabular">{formatCents(payableCents)}</strong>{' '}
              in cash or physical CDC vouchers at {unitCode}.
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

interface AuthorizeButtonProps {
  authorizing: boolean;
  totalCents: number;
  label?: string;
  onClick: () => void;
}

export function SgTrialAuthorizeButton({
  authorizing,
  totalCents,
  label = 'Authorize & Place Order (Trial)',
  onClick,
}: AuthorizeButtonProps) {
  return (
    <button
      type="button"
      disabled={authorizing}
      onClick={onClick}
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-75 transition-colors cursor-pointer"
    >
      {authorizing ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Authorizing Trial Payment...
        </>
      ) : (
        <>
          <CheckCircle2 className="h-4 w-4" />
          <span>{label}</span>
          <span className="font-mono-tabular">· {formatCents(totalCents)}</span>
        </>
      )}
    </button>
  );
}

export function TrialTerminalDisclaimer() {
  return (
    <div className="flex items-center gap-1.5 text-[11px] text-stone-500">
      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
      <span>
        Realistic Singapore hawker trial terminal (unlinked sandbox — no real charges).
      </span>
    </div>
  );
}
