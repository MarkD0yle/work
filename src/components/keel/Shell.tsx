/* Keel — app shell: sidebar, ribbon, tab strip and the workspace
 * (single view or split view).
 * Design notes: ./README.md */

import { ThemeProvider } from "@mui/material/styles";
import clsx from "clsx";
import { CircleCheck, Columns2, FilePlus2, FolderOpen } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { NOTES_SAMPLE, TRANSACTIONS } from "./data";
import { QuickFind } from "./QuickFind";
import { Ribbon, type RibbonMode } from "./Ribbon";
import { contextLabel, RIBBON_CONTEXT_KEY } from "./ribbonData";
import { Sidebar } from "./Sidebar";
import { TabStrip } from "./TabStrip";
import { muiTheme, TAB_MIME } from "./tokens";
import type { Note, Tab, Transaction, ViewKind } from "./types";
import { Menu, type MenuItem } from "./ui";
import { isSplitVisible, useWorkspace, type WorkspaceState } from "./useWorkspace";
import { DetailAnalysis } from "./views/DetailAnalysis";
import { PortfolioSetup } from "./views/PortfolioSetup";
import { SecurityMaster } from "./views/SecurityMaster";
import { StartView } from "./views/StartView";
import { TransactionHistory } from "./views/TransactionHistory";
import type { NoteDraft } from "./views/NotesPanel";
import { TransactionsGrid, type NotesApi } from "./views/TransactionsGrid";

/* Opening workspace: the trade blotter plus three screens about one
 * security, shown as a tab group. */
const INITIAL: WorkspaceState = {
  tabs: [
    { id: "t-grid", kind: "grid", title: "Trade blotter", grid: "Trade blotter" },
    { id: "t-hist", kind: "history", title: "Transaction History", secId: "NGT-2027", groupId: "g-sec" },
    { id: "t-detail", kind: "detail", title: "Detail Analysis", secId: "NGT-2027", groupId: "g-sec" },
    { id: "t-smf", kind: "smf", title: "Security Master", secId: "NGT-2027", groupId: "g-sec" },
  ],
  groups: [{ id: "g-sec", name: "NGT-2027", color: "blue", collapsed: false }],
  activeId: "t-grid",
  split: null,
  mru: ["t-grid", "t-detail", "t-hist", "t-smf"],
};

const TITLES: Record<ViewKind, string> = {
  start: "New tab",
  grid: "Grid",
  detail: "Detail Analysis",
  smf: "Security Master",
  history: "Transaction History",
  portfolio: "New portfolio",
};

const RIBBON_MODE_KEY = "keel.ribbon";

type Toast = { msg: string; undo?: () => void } | null;

export default function KeelShell() {
  const { state, dispatch, open, focusedId } = useWorkspace(INITIAL);
  const [rows, setRows] = useState<Transaction[]>(TRANSACTIONS);
  const [selection, setSelection] = useState<Record<string, Transaction[]>>({});
  const [notes, setNotes] = useState<Record<number, Note[]>>(NOTES_SAMPLE);
  /** Which transaction's notes are open, per grid tab. */
  const [notesOpen, setNotesOpen] = useState<Record<string, number | null>>({});
  const [ribbonTab, setRibbonTab] = useState<string>(RIBBON_CONTEXT_KEY);
  const [ribbonCollapsed, setRibbonCollapsed] = useState(false);
  const [ribbonMode, setRibbonModeRaw] = useState<RibbonMode>(() => {
    const saved = localStorage.getItem(RIBBON_MODE_KEY);
    return saved === "classic" || saved === "compact" || saved === "line" ? saved : "classic";
  });
  const setRibbonMode = (m: RibbonMode) => {
    setRibbonModeRaw(m);
    localStorage.setItem(RIBBON_MODE_KEY, m);
  };
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [toggles, setToggles] = useState<Record<string, boolean>>({ impairment: true, analysisInfo: true, unrealized: true });
  const [finding, setFinding] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [toast, setToast] = useState<Toast>(null);
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItem[] } | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const splitVisible = isSplitVisible(state);
  const focused = state.tabs.find((t) => t.id === focusedId);
  const focusedSelection = (focused && selection[focused.id]) ?? [];

  /* The contextual ribbon tab opens when a different screen gets focus
   * (adjusting state during render, not in an effect). */
  const focusKey = `${focused?.id}:${focused?.kind}`;
  const [lastFocusKey, setLastFocusKey] = useState(focusKey);
  if (focusKey !== lastFocusKey) {
    setLastFocusKey(focusKey);
    setRibbonTab(focused && contextLabel(focused.kind) ? RIBBON_CONTEXT_KEY : "Home");
  }

  /* ⌘K / Ctrl K opens Quick Find. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setFinding(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const notify = useCallback((msg: string, undo?: () => void) => {
    window.clearTimeout(toastTimer.current);
    setToast({ msg, undo });
    toastTimer.current = window.setTimeout(() => setToast(null), 5000);
  }, []);

  const openFor = useCallback(
    (kind: ViewKind, secId: string, opts?: { inSplit?: boolean }) =>
      open({ kind, secId, title: TITLES[kind], groupBySecurity: true, inSplit: opts?.inSplit }),
    [open],
  );
  const openGrid = useCallback(
    (name: string, opts?: { inSplit?: boolean }) => open({ kind: "grid", grid: name, title: name, inSplit: opts?.inSplit }),
    [open],
  );
  const newTab = () => open({ kind: "start", title: "New tab", grid: `start-${Date.now()}` });

  /* ── Grid actions (ribbon and grid toolbar share these) ───────────── */

  const setStatus = useCallback(
    (targets: Transaction[], from: Transaction["status"][], to: Transaction["status"], verb: string) => {
      const ids = new Set(targets.filter((t) => from.includes(t.status)).map((t) => t.ta));
      if (!ids.size) return;
      const before = rows;
      setRows((rs) => rs.map((r) => (ids.has(r.ta) ? { ...r, status: to } : r)));
      notify(`${ids.size} transaction${ids.size > 1 ? "s" : ""} ${verb}`, () => setRows(before));
    },
    [rows, notify],
  );
  const post = useCallback((t: Transaction[]) => setStatus(t, ["Not Posted"], "Posted", "posted"), [setStatus]);
  const remove = useCallback((t: Transaction[]) => setStatus(t, ["Posted", "Not Posted"], "Deleted", "deleted"), [setStatus]);
  const reverse = useCallback(
    (t: Transaction[]) => {
      const n = t.filter((r) => r.status === "Posted").length;
      if (n) notify(`Reversal created for ${n} transaction${n > 1 ? "s" : ""}`);
    },
    [notify],
  );

  /* ── Notes ────────────────────────────────────────────────────────── */

  const saveNote = useCallback((ta: number, d: NoteDraft) => {
    setNotes((all) => {
      const list = all[ta] ?? [];
      const next = d.id
        ? list.map((n) => (n.id === d.id ? { ...n, type: d.type, subject: d.subject, body: d.body, edited: true } : n))
        : [...list, { id: `n-${Date.now()}`, type: d.type, subject: d.subject, body: d.body, author: "You", at: "Just now" }];
      return { ...all, [ta]: next };
    });
  }, []);
  const deleteNote = useCallback(
    (ta: number, id: string) => {
      const before = notes;
      setNotes((all) => ({ ...all, [ta]: (all[ta] ?? []).filter((n) => n.id !== id) }));
      notify("Note deleted", () => setNotes(before));
    },
    [notes, notify],
  );

  /* ── Ribbon ───────────────────────────────────────────────────────── */

  const targetSec = focused?.secId ?? focusedSelection[0]?.secId;

  const isDisabled = (id: string) => {
    if (id === "post") return !focusedSelection.some((r) => r.status === "Not Posted");
    if (id === "reverse") return !focusedSelection.some((r) => r.status === "Posted");
    if (id === "delete" || id === "pending-delete") return !focusedSelection.some((r) => r.status !== "Deleted");
    if (["pool", "reinvestment", "shares", "expense-budget", "expense-cap", "nav-init", "calc-nav"].includes(id)) return true; // mutual funds only
    if (focused?.kind === "portfolio" && ["copy-portfolio", "portfolio-bank", "bases-compare", "acct-treatment"].includes(id)) return true; // need a saved portfolio
    if (id === "notes" && focused?.kind === "grid") return focusedSelection.length === 0;
    if (focused?.kind === "grid" && ["detail", "history", "view-smf", "cross-ref", "view-ta", "issuer"].includes(id)) return !targetSec;
    return false;
  };

  const newPortfolio = () => open({ kind: "portfolio", title: TITLES.portfolio });

  const onCommand = (id: string, anchor?: HTMLElement) => {
    const sec = targetSec;
    switch (id) {
      case "portfolios": {
        const r = anchor?.getBoundingClientRect();
        return setMenu({
          x: r?.left ?? 260,
          y: r?.bottom ?? 120,
          items: [
            { label: "New portfolio", icon: <FilePlus2 size={14} />, onSelect: newPortfolio },
            { label: "View portfolio", icon: <FolderOpen size={14} />, onSelect: () => notify("View portfolio is not part of the prototype") },
          ],
        });
      }
      case "detail":
        return sec ? openFor("detail", sec) : setFinding(true);
      case "history":
        return sec ? openFor("history", sec) : setFinding(true);
      case "view-smf":
        return sec ? openFor("smf", sec) : setFinding(true);
      case "notes":
        if (focused?.kind === "grid" && focusedSelection[0]) return setNotesOpen((o) => ({ ...o, [focused.id]: focusedSelection[0].ta }));
        return notify("This command is not part of the prototype");
      case "quick-find":
        return setFinding(true);
      case "post":
        return post(focusedSelection);
      case "reverse":
        return reverse(focusedSelection);
      case "delete":
        return remove(focusedSelection);
      case "refresh":
        return notify("Grid refreshed");
      default:
        return notify("This command is not part of the prototype");
    }
  };

  /* ── Split view: drop zone and divider ─────────────────────────────── */

  const area = useRef<HTMLDivElement>(null);
  const [overDrop, setOverDrop] = useState(false);
  const onDropSplit = (e: DragEvent) => {
    const id = e.dataTransfer.getData(TAB_MIME);
    setOverDrop(false);
    setDragging(false);
    if (!id || !focusedId || id === focusedId) return;
    dispatch({ type: "split", id: focusedId, partnerId: id });
  };
  const startResize = (e: React.PointerEvent) => {
    const el = area.current;
    if (!el) return;
    e.preventDefault();
    const r = el.getBoundingClientRect();
    const move = (ev: PointerEvent) => dispatch({ type: "splitRatio", ratio: (ev.clientX - r.left) / r.width });
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const paneOf = (id: string): "left" | "right" | "single" | "hidden" => {
    if (splitVisible && state.split) {
      if (id === state.split.left) return "left";
      if (id === state.split.right) return "right";
      return "hidden";
    }
    return id === state.activeId ? "single" : "hidden";
  };

  const view = (tab: Tab) => {
    switch (tab.kind) {
      case "grid":
        return (
          <GridTab
            tab={tab}
            rows={rows}
            setSelection={setSelection}
            onOpen={openFor}
            onPost={post}
            onReverse={reverse}
            onDelete={remove}
            onNotify={notify}
            notes={{
              byTa: notes,
              openTa: notesOpen[tab.id] ?? null,
              open: (ta) => setNotesOpen((o) => ({ ...o, [tab.id]: ta })),
              save: saveNote,
              remove: deleteNote,
            }}
          />
        );
      case "detail":
        return <DetailAnalysis secId={tab.secId!} toggles={toggles} onOpen={openFor} />;
      case "smf":
        return <SecurityMaster secId={tab.secId!} />;
      case "history":
        return <TransactionHistory secId={tab.secId!} />;
      case "portfolio":
        return (
          <PortfolioSetup
            onSaved={(abbr) => notify(`Portfolio ${abbr} saved`)}
            onCancel={() => dispatch({ type: "close", id: tab.id })}
          />
        );
      case "start":
        return <StartView onQuickFind={() => setFinding(true)} onOpenGrid={openGrid} onOpen={openFor} />;
    }
  };

  const activeGrid = focused?.kind === "grid" ? focused.grid : undefined;

  return (
    <ThemeProvider theme={muiTheme}>
      {/* Linear-style frame: grey canvas, borderless sidebar, one white work panel. */}
      <div className="flex h-full bg-[#f4f4f5] text-neutral-900">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((v) => !v)}
          activeGrid={activeGrid}
          waiting={rows.filter((r) => r.status === "Not Posted").length}
          onOpenGrid={openGrid}
          onQuickFind={() => setFinding(true)}
          onNewTab={newTab}
        />

        <div className="flex min-w-0 flex-1 flex-col gap-2 py-2 pr-2">
        <Ribbon
          mode={ribbonMode}
          onMode={setRibbonMode}
          context={focused?.kind}
          contextHint={focused?.secId}
          selected={ribbonTab}
          onSelect={setRibbonTab}
          collapsed={ribbonCollapsed}
          onToggleCollapsed={() => setRibbonCollapsed((v) => !v)}
          isDisabled={isDisabled}
          toggles={toggles}
          onToggle={(id) => setToggles((t) => ({ ...t, [id]: !t[id] }))}
          onCommand={onCommand}
          inset={sidebarCollapsed}
        />

          <main className="flex min-h-0 min-w-0 flex-1 flex-col border border-neutral-200 bg-white">
            <TabStrip
              state={state}
              dispatch={dispatch}
              focusedId={focusedId}
              splitVisible={splitVisible}
              onNewTab={newTab}
              onDragChange={setDragging}
            />

            <div ref={area} className="relative flex min-h-0 flex-1 bg-white">
              {state.tabs.map((tab) => {
                const pane = paneOf(tab.id);
                const isFocusedPane = splitVisible && tab.id === focusedId;
                return (
                  <section
                    key={tab.id}
                    aria-label={tab.title}
                    hidden={pane === "hidden"}
                    onMouseDownCapture={() => {
                      if ((pane === "left" || pane === "right") && state.split?.focus !== pane) dispatch({ type: "focusPane", pane });
                    }}
                    style={{
                      order: pane === "right" ? 2 : 0,
                      flex: pane === "left" ? `0 0 ${(state.split?.ratio ?? 0.5) * 100}%` : "1 1 0%",
                    }}
                    className={clsx("relative min-w-0", pane === "hidden" && "hidden")}
                  >
                    {splitVisible && pane !== "hidden" && (
                      <span className={clsx("absolute inset-x-0 top-0 z-30 h-0.5", isFocusedPane ? "bg-[#5e6ad2]" : "bg-transparent")} />
                    )}
                    {view(tab)}
                  </section>
                );
              })}

              {splitVisible && (
                <div
                  role="separator"
                  aria-orientation="vertical"
                  aria-label="Resize split view"
                  onPointerDown={startResize}
                  onDoubleClick={() => dispatch({ type: "splitRatio", ratio: 0.5 })}
                  style={{ order: 1 }}
                  className="group relative z-30 w-[7px] shrink-0 cursor-col-resize border-x border-neutral-200 bg-neutral-100 hover:bg-[#e6e8fa]"
                >
                  <span className="absolute top-1/2 left-1/2 h-8 w-[3px] -translate-x-1/2 -translate-y-1/2 bg-neutral-300 group-hover:bg-[#5e6ad2]" />
                </div>
              )}

              {state.tabs.length === 0 && (
                <div className="flex flex-1 items-center justify-center">
                  <StartView onQuickFind={() => setFinding(true)} onOpenGrid={openGrid} onOpen={openFor} />
                </div>
              )}

              {/* Drag a tab here to open it beside the current one. */}
              {dragging && (
                <div
                  onDragOver={(e) => {
                    if (!e.dataTransfer.types.includes(TAB_MIME)) return;
                    e.preventDefault();
                    setOverDrop(true);
                  }}
                  onDragLeave={() => setOverDrop(false)}
                  onDrop={onDropSplit}
                  className={clsx(
                    "absolute inset-y-3 right-3 z-40 flex w-[38%] flex-col items-center justify-center gap-2 border-2 border-dashed text-[13px] font-medium transition-colors",
                    overDrop ? "border-[#5e6ad2] bg-[#f3f4fd]/90 text-[#4a55b8]" : "border-neutral-300 bg-white/80 text-neutral-500",
                  )}
                >
                  <Columns2 size={22} />
                  Drop to open in split view
                </div>
              )}
            </div>
          </main>
        </div>

        {finding && <QuickFind onClose={() => setFinding(false)} onOpen={openFor} onOpenGrid={openGrid} />}

        {menu && <Menu x={menu.x} y={menu.y} items={menu.items} onClose={() => setMenu(null)} />}

        {toast && (
          <div role="status" className="fixed right-5 bottom-20 z-[95] flex min-h-11 w-80 items-center gap-3 border border-neutral-200 bg-white py-2 pr-2 pl-3 text-[13px] text-neutral-900 shadow-lg shadow-neutral-900/10">
            <CircleCheck size={16} className="shrink-0 text-emerald-600" />
            <span className="flex-1">{toast.msg}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
                className="h-7 px-2 font-medium text-[#5e6ad2] hover:bg-neutral-100"
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </ThemeProvider>
  );
}

/* Gives each grid tab a stable selection callback. */
function GridTab({
  tab, rows, setSelection, onOpen, onPost, onReverse, onDelete, onNotify, notes,
}: {
  tab: Tab;
  rows: Transaction[];
  setSelection: React.Dispatch<React.SetStateAction<Record<string, Transaction[]>>>;
  onOpen: (kind: ViewKind, secId: string, opts?: { inSplit?: boolean }) => void;
  onPost: (r: Transaction[]) => void;
  onReverse: (r: Transaction[]) => void;
  onDelete: (r: Transaction[]) => void;
  onNotify: (msg: string) => void;
  notes: NotesApi;
}) {
  const onSelectionChange = useCallback((sel: Transaction[]) => setSelection((s) => ({ ...s, [tab.id]: sel })), [setSelection, tab.id]);
  const data = useMemo(() => rows, [rows]);
  return (
    <TransactionsGrid
      title={tab.title}
      rows={data}
      onSelectionChange={onSelectionChange}
      onOpen={onOpen}
      onPost={onPost}
      onReverse={onReverse}
      onDelete={onDelete}
      onNotify={onNotify}
      notes={notes}
    />
  );
}
