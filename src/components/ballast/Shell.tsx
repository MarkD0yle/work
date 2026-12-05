import { useCallback, useMemo, useState } from "react";
import { Activity as ActivityIcon, Boxes, Clock, Inbox, LayoutDashboard, RotateCcw, Search } from "lucide-react";
import {
  CommandPalette,
  ConfirmDialog,
  ToastProvider,
  useCommandShortcut,
  type Command,
} from "../patterns";
import { button, cx, focus } from "../patterns/tokens";
import { agreementOf, money, needsAction, time } from "./logic";
import { NavContext, type CallFilter, type Nav } from "./nav";
import { StoreProvider } from "./store";
import { useStore } from "./useStore";
import type { Screen } from "./types";
import TodayScreen from "./screens/Today";
import CallsScreen from "./screens/Calls";
import InventoryScreen from "./screens/Inventory";
import ActivityScreen from "./screens/Activity";

const NAV: { id: Screen; label: string; icon: typeof Inbox }[] = [
  { id: "today", label: "Today", icon: LayoutDashboard },
  { id: "calls", label: "Margin calls", icon: Inbox },
  { id: "inventory", label: "Inventory", icon: Boxes },
  { id: "activity", label: "Activity", icon: ActivityIcon },
];

export default function BallastApp() {
  return (
    <StoreProvider>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </StoreProvider>
  );
}

function Shell() {
  const { state, dispatch } = useStore();
  const [screen, setScreen] = useState<Screen>("today");
  const [callId, setCallId] = useState<string | null>(null);
  const [filter, setFilter] = useState<CallFilter>("action");
  const [palette, setPalette] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const nav: Nav = useMemo(
    () => ({
      screen,
      callId,
      filter,
      go: (s, opts) => {
        setScreen(s);
        if (opts?.callId !== undefined) setCallId(opts.callId);
        if (opts?.filter) setFilter(opts.filter);
      },
      openCall: setCallId,
      setFilter,
    }),
    [screen, callId, filter],
  );

  const openPalette = useCallback(() => setPalette(true), []);
  useCommandShortcut(openPalette);

  const actionCount = state.calls.filter(needsAction).length;

  const commands: Command[] = useMemo(
    () => [
      ...NAV.map((n) => ({ id: `go-${n.id}`, label: n.label, group: "Go to", onRun: () => nav.go(n.id) })),
      ...state.calls.map((c) => ({
        id: `call-${c.id}`,
        label: `${c.id} · ${agreementOf(c).counterparty}`,
        group: "Open call",
        keywords: `${c.direction} ${money(c.called)}`,
        onRun: () => nav.go("calls", { callId: c.id, filter: "all" }),
      })),
      { id: "advance", label: "Advance clock 15 minutes", group: "Demo", onRun: () => dispatch({ type: "advance", minutes: 15 }) },
      { id: "reset", label: "Reset demo data", group: "Demo", onRun: () => setConfirmReset(true) },
    ],
    [state.calls, nav, dispatch],
  );

  return (
    <NavContext.Provider value={nav}>
      <div className="flex h-full flex-col bg-neutral-50 text-neutral-900">
        {/* Top bar. Left padding clears the gallery's floating Home pill. */}
        <header className="flex h-16 shrink-0 items-center gap-4 border-b border-neutral-200 bg-white pr-4 pl-32">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold tracking-tight">Ballast</span>
            <span className="text-xs text-neutral-500">Collateral desk</span>
          </div>
          <button
            type="button"
            onClick={openPalette}
            className={cx("ml-6 hidden w-72 items-center gap-2 border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-xs text-neutral-500 hover:border-neutral-300 md:flex", focus)}
          >
            <Search size={14} strokeWidth={1.5} aria-hidden />
            Search calls and actions
            <kbd className="ml-auto font-sans text-[10px] text-neutral-400">⌘K</kbd>
          </button>
          <div className="ml-auto flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-neutral-600" title="Simulated time for the demo">
              <Clock size={14} strokeWidth={1.5} aria-hidden />
              <span className="font-medium tabular-nums text-neutral-900">{time(state.clock)}</span>
              <span>London</span>
            </div>
            <button type="button" className={button.ghost} onClick={() => dispatch({ type: "advance", minutes: 15 })}>
              +15 min
            </button>
            <span aria-hidden className="mx-1 h-5 w-px bg-neutral-200" />
            <button type="button" className={button.ghost} onClick={() => setConfirmReset(true)}>
              <RotateCcw size={14} strokeWidth={1.5} aria-hidden />
              Reset demo
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <nav aria-label="Ballast" className="flex w-52 shrink-0 flex-col border-r border-neutral-200 bg-white py-3">
            {NAV.map((n) => {
              const Icon = n.icon;
              const active = screen === n.id;
              return (
                <button
                  key={n.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => nav.go(n.id)}
                  className={cx(
                    "flex items-center gap-2.5 border-l-2 px-4 py-2 text-left text-sm",
                    active
                      ? "border-l-neutral-900 bg-neutral-100 font-medium text-neutral-900"
                      : "border-l-transparent text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900",
                    focus,
                  )}
                >
                  <Icon size={16} strokeWidth={1.5} aria-hidden />
                  {n.label}
                  {n.id === "calls" && actionCount > 0 && (
                    <span className="ml-auto min-w-5 bg-neutral-900 px-1.5 text-center text-[11px] font-medium text-white tabular-nums">
                      {actionCount}
                      <span className="sr-only"> need action</span>
                    </span>
                  )}
                </button>
              );
            })}
            <p className="mt-auto px-4 text-[11px] leading-relaxed text-neutral-400">
              Mock data. All names are fictional. Amounts in USD equivalent.
            </p>
          </nav>

          <main className="min-w-0 flex-1 overflow-hidden">
            {screen === "today" && <TodayScreen />}
            {screen === "calls" && <CallsScreen />}
            {screen === "inventory" && <InventoryScreen />}
            {screen === "activity" && <ActivityScreen />}
          </main>
        </div>
      </div>

      <CommandPalette open={palette} onClose={() => setPalette(false)} commands={commands} placeholder="Search calls, screens and actions" />
      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          dispatch({ type: "reset" });
          setCallId(null);
          setScreen("today");
          setConfirmReset(false);
        }}
        title="Reset demo data?"
        description="Every call, allocation and activity entry goes back to how the day started at 11:20. This can't be undone."
        confirmLabel="Reset"
        destructive
      />
    </NavContext.Provider>
  );
}
