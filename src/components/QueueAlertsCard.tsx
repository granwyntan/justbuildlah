import { useEffect, useMemo, useState } from 'react';
import { BellRing, CheckCircle2, Mail, MessageSquare } from 'lucide-react';
import { useHawkerStore } from '../context/HawkerStoreContext';
import { QueueTicket } from '../types/hawker';

interface QueueAlertsCardProps {
  tickets: QueueTicket[];
  compact?: boolean;
}

export function QueueAlertsCard({
  tickets,
  compact = false,
}: QueueAlertsCardProps) {
  const {
    notificationSubscriptions,
    notificationLogs,
    subscribeToTicketAlerts,
  } = useHawkerStore();

  const [selectedTicketId, setSelectedTicketId] = useState<string>(
    tickets[0]?.id ?? ''
  );
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (tickets.length === 0) {
      setSelectedTicketId('');
      return;
    }
    if (!tickets.some((t) => t.id === selectedTicketId)) {
      setSelectedTicketId(tickets[0].id);
    }
  }, [selectedTicketId, tickets]);

  const myTicketIds = useMemo(
    () => new Set(tickets.map((t) => t.id)),
    [tickets]
  );

  const relevantSubs = useMemo(
    () =>
      notificationSubscriptions.filter((s) => myTicketIds.has(s.ticketId)),
    [myTicketIds, notificationSubscriptions]
  );

  const relevantLogs = useMemo(
    () =>
      notificationLogs.filter((l) => myTicketIds.has(l.ticketId)).slice(0, 8),
    [myTicketIds, notificationLogs]
  );

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicketId || submitting) return;
    setSubmitting(true);
    setFeedback(null);

    const result = await subscribeToTicketAlerts({
      ticketId: selectedTicketId,
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
    });

    setSubmitting(false);
    if (!result.ok) {
      setFeedback({
        type: 'error',
        text: result.error || 'Could not subscribe.',
      });
      return;
    }

    setFeedback({
      type: 'ok',
      text: `Subscribed ${result.subscription?.ticketNumber ?? 'ticket'} to ${result.subscription?.channels.join(' & ').toUpperCase()} queue alerts.`,
    });
  };

  if (tickets.length === 0) {
    return (
      <div className="rounded-xl border border-stone-200 bg-white p-3.5 text-xs text-stone-500">
        <div className="flex items-center gap-1.5 font-semibold text-stone-800 mb-1">
          <BellRing className="h-3.5 w-3.5 text-amber-600" />
          <span>Queue Status Email & SMS Alerts</span>
        </div>
        <p className="text-[11px] leading-relaxed">
          Place an order first, then subscribe your email or Singapore mobile number to receive live Cooking & Ready-for-Pickup dispatches.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-stone-200 bg-white ${
        compact ? 'p-3.5' : 'p-4'
      } shadow-sm space-y-3`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <BellRing className="h-4 w-4 text-amber-600 shrink-0" />
          <h3 className="font-display text-sm font-bold text-stone-900">
            Queue Status Mailing List
          </h3>
        </div>
        {relevantSubs.length > 0 && (
          <span className="font-mono-tabular text-[11px] font-semibold text-emerald-700">
            {relevantSubs.length} active
          </span>
        )}
      </div>

      <p className="text-[11px] text-stone-600 leading-relaxed">
        Get automatic Email & SMS updates when your stall advances your ticket from In Queue → Cooking → Ready for Pickup.
      </p>

      <form onSubmit={handleSubscribe} className="space-y-2">
        {tickets.length > 1 && (
          <select
            value={selectedTicketId}
            onChange={(e) => setSelectedTicketId(e.target.value)}
            aria-label="Choose ticket for queue alerts"
            className="w-full rounded-lg border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            {tickets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.ticketNumber} · {t.unitCode} {t.stallName}
              </option>
            ))}
          </select>
        )}

        <div className="relative">
          <Mail className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email (e.g. diner@example.sg)"
            className="w-full rounded-lg border border-stone-300 bg-stone-50 pl-8 pr-2.5 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <div className="relative">
          <MessageSquare className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="SMS mobile (e.g. +65 9123 4567)"
            className="w-full rounded-lg border border-stone-300 bg-stone-50 pl-8 pr-2.5 py-1.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-stone-900 py-2 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-60 transition-colors cursor-pointer"
        >
          {submitting ? 'Subscribing...' : 'Subscribe to Queue Alerts'}
        </button>
      </form>

      {feedback && (
        <div
          className={`rounded-lg border px-2.5 py-2 text-[11px] flex items-start gap-1.5 ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          {feedback.type === 'ok' && (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {relevantLogs.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-stone-100">
          <div className="text-[11px] font-semibold text-stone-700">
            Live Email / SMS Dispatches
          </div>
          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
            {relevantLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-lg border border-stone-200 bg-stone-50 p-2 text-[11px] space-y-0.5"
              >
                <div className="flex items-center justify-between gap-2 font-mono-tabular">
                  <span className="font-bold uppercase text-amber-800">
                    {log.channel} · {log.ticketNumber}
                  </span>
                  <span className="text-[10px] text-stone-500">
                    {log.recipient}
                  </span>
                </div>
                <div className="font-medium text-stone-900">
                  {log.subjectOrHeader}
                </div>
                <p className="text-stone-600 leading-snug">{log.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
