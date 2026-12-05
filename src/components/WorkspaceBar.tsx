import { useMemo } from 'react';
import { Box, MapPin, Monitor, Smartphone, Sparkles, Store, Users } from 'lucide-react';
import { useHawkerStore } from '../context/HawkerStoreContext';
import { WorkspaceView } from '../types/hawker';

const WORKSPACE_TABS: Array<{
  id: WorkspaceView;
  label: string;
  shortLabel: string;
  icon: typeof Box;
}> = [
  { id: 'map', label: 'SG Map (146)', shortLabel: 'SG Map', icon: MapPin },
  { id: '3d', label: '3D Centre', shortLabel: '3D', icon: Box },
  { id: 'discover', label: 'Search & AI', shortLabel: 'Search', icon: Sparkles },
  { id: 'kiosk', label: 'Customer Kiosk', shortLabel: 'Kiosk', icon: Monitor },
  { id: 'stall', label: 'Stall Screen', shortLabel: 'Stall', icon: Store },
  { id: 'mobile', label: 'Mobile Order', shortLabel: 'Mobile', icon: Smartphone },
];

export function WorkspaceBar() {
  const {
    workspaceView,
    setWorkspaceView,
    cart,
    stallStates,
    myTickets,
    connectedClients,
    syncStatus,
  } = useHawkerStore();

  const cartCount = useMemo(
    () => cart.reduce((s, item) => s + item.quantity, 0),
    [cart]
  );

  const activeQueueCount = useMemo(
    () =>
      Object.values(stallStates).reduce(
        (sum, st) =>
          sum +
          st.tickets.filter(
            (t) => t.prepStatus === 'queued' || t.prepStatus === 'preparing'
          ).length,
        0
      ),
    [stallStates]
  );

  return (
    <nav
      aria-label="Workspace screens"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 rounded-xl border border-white/15 bg-zinc-950/94 p-1 shadow-xl max-w-[96vw] overflow-x-auto"
    >
      {WORKSPACE_TABS.map((tab) => {
        const Icon = tab.icon;
        const active = workspaceView === tab.id;
        const count =
          tab.id === 'kiosk'
            ? cartCount
            : tab.id === 'stall'
              ? activeQueueCount
              : tab.id === 'mobile'
                ? myTickets.length
                : 0;

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setWorkspaceView(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              active
                ? 'bg-amber-500 text-zinc-950 font-semibold'
                : 'text-stone-300 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">{tab.label}</span>
            <span className="sm:hidden">{tab.shortLabel}</span>
            {count > 0 && (
              <span
                className={`font-mono-tabular text-[11px] font-bold ${
                  active ? 'text-zinc-900' : 'text-amber-400'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}

      <div
        className="hidden md:flex items-center gap-1.5 border-l border-white/10 pl-2.5 pr-2 text-[11px] font-mono-tabular text-stone-300 whitespace-nowrap shrink-0"
        title="Multi-device WebSocket synchronization"
      >
        <Users
          className={`h-3.5 w-3.5 shrink-0 ${
            syncStatus === 'connected' ? 'text-emerald-400' : 'text-amber-400'
          }`}
        />
        <span>
          {syncStatus === 'connected'
            ? `${connectedClients} ${connectedClients === 1 ? 'Device' : 'Devices'}`
            : 'Syncing...'}
        </span>
      </div>
    </nav>
  );
}
