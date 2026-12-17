/* Keel — app shell: sidebar, ribbon, tab strip and the workspace
 * (one screen or a layout of several).
 * Design notes: ./README.md */

import { ThemeProvider } from "@mui/material/styles";
import clsx from "clsx";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type UIEvent } from "react";
import { navigateToPage } from "../../lib/navigation";
import { AssistContext, type Assist, type AssistHost } from "./assist";
import { deleteGrid, deleteScreenLayout, useSaved } from "./gridStore";
import { inView, NOTES_SAMPLE, securityInfo, TRANSACTIONS, VIEW_TOTALS } from "./data";
import { PORTFOLIOS } from "./lookupData";
import { QuickFind } from "./QuickFind";
import { Ribbon, type RibbonMode } from "./Ribbon";
import { contextLabel, RIBBON_CONTEXT_KEY } from "./ribbonData";
import { Sidebar } from "./Sidebar";
import { TabStrip } from "./TabStrip";
import { NavSwitch } from "./NavSwitch";
import { initialNavMode, NAV_MODE_KEY, type NavMode } from "./navMode";
import { CompareView, type Comparison } from "./Compare";
import type { PanelKind } from "./screens";
import { SecurityBar } from "./SecurityBar";
import { SCREENS } from "./screens";
import { SidePanel, type Peek } from "./SidePanel";
import { StatusBar, type GridCount } from "./StatusBar";
import { Button, Toast } from "./ui";
import { SectionSlotContext } from "./sectionSlot";
import { FAVOURITE_PINS, SPACES, spaceStart, type Space } from "./spaceData";
import { PinnedList, SpaceDots, SpaceSwitcher } from "./Spaces";
import { SheetBar, WorkbookBar } from "./Workbook";
import { geometry, leaves, loadSync, paneStyle, storeSync, type PaneSpec, type Sync } from "./layout";
import { DropTargets, EmptyPane, PaneDivider, PaneHeader } from "./Panes";
import "./keel.css";
import { initialTheme, surfaces, THEME_KEY, type ThemeMode } from "./theme";
import { makeMuiTheme, setTableMode } from "./tokens";
import type { Note, Tab, Transaction, ViewKind } from "./types";
import { isLayoutVisible, keyOf, useWorkspace, type WorkspaceState } from "./useWorkspace";
import { DetailAnalysis } from "./views/DetailAnalysis";
import { setAllPanels } from "./panels";
import { PortfolioSetup } from "./views/PortfolioSetup";
import { SecurityMaster } from "./views/SecurityMaster";
import { StartView } from "./views/StartView";
import { TransactionRecord } from "./views/TransactionRecord";
import { TransactionHistory } from "./views/TransactionHistory";
import type { NoteDraft } from "./views/NotesPanel";
import { TransactionsGrid, type Filter, type GridPreview, type NotesApi } from "./views/TransactionsGrid";

/* Opening workspace: the trade blotter plus three screens about one
 * security, shown as a tab group. */
/* Opening workspace: Today, the trade blotter and one security. With one tab
 * per security that is a single tab; the older layouts open its three screens
 * as a tab group. */
function initialWorkspace(perSecurity: boolean): WorkspaceState {
  const sec = "NGT-2027";
  const base: Tab[] = [
    { id: "t-today", kind: "start", title: "Today", grid: "today" },
    { id: "t-grid", kind: "grid", title: "Trade blotter", grid: "Trade blotter" },
  ];
  if (perSecurity)
    return { tabs: [...base, { id: "t-detail", kind: "detail", title: sec, secId: sec }], groups: [], activeId: "t-today", layout: null, mru: ["t-today", "t-grid", "t-detail"], closed: [] };
  return {
    tabs: [
      ...base,
      { id: "t-hist", kind: "history", title: "Transaction History", secId: sec, groupId: "g-sec" },
      { id: "t-detail", kind: "detail", title: "Detail Analysis", secId: sec, groupId: "g-sec" },
      { id: "t-smf", kind: "smf", title: "Security Master", secId: sec, groupId: "g-sec" },
    ],
    groups: [{ id: "g-sec", name: sec, color: "blue", collapsed: false }],
    activeId: "t-today",
    layout: null,
    mru: ["t-today", "t-grid", "t-detail", "t-hist", "t-smf"],
    closed: [],
  };
}

/** Layouts where a security has one tab and grids preview beside themselves. */
const isPerSecurity = (m: NavMode) => m === "tabs" || m === "vertical";

const TITLES: Record<ViewKind, string> = {
  start: "New tab",
  grid: "Grid",
  detail: "Detail Analysis",
  smf: "Security Master",
  history: "Transaction History",
  portfolio: "New portfolio",
  ta: "Transaction",
};

const RIBBON_MODE_KEY = "keel.ribbon";

type ToastState = { msg: string; undo?: () => void } | null;

/** `assist` adds an assistant to the screens (Keel Next). Without one Keel is as it always was. */
export default function KeelShell({ assist }: { assist?: Assist }) {
  const { state, dispatch, open: openTab, focusedId: focusedTabId } = useWorkspace(() => initialWorkspace(isPerSecurity(initialNavMode())));
  const [rows, setRows] = useState<Transaction[]>(TRANSACTIONS);
  const [selection, setSelection] = useState<Record<string, Transaction[]>>({});
  const [notes, setNotes] = useState<Record<number, Note[]>>(NOTES_SAMPLE);
  /** Which transaction's notes are open, per grid tab. */
  const [notesOpen, setNotesOpen] = useState<Record<string, number | null>>({});
  /* With an assistant: the row whose finding is open, and the record to open for correction. */
  const found = useMemo(() => assist?.read(rows, notes) ?? new Map(), [assist, rows, notes]);
  const [findingRow, setFindingRow] = useState<number | null>(null);
  const [correcting, setCorrecting] = useState<number | null>(null);
  const [editing, setEditing] = useState<number[]>([]);
  const onEditing = useCallback((ta: number, on: boolean) => setEditing((l) => (l.includes(ta) === on ? l : on ? [...l, ta] : l.filter((x) => x !== ta))), []);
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
  const [navMode, setNavModeRaw] = useState<NavMode>(initialNavMode);
  const [theme, setThemeRaw] = useState<ThemeMode>(initialTheme);
  const setTheme = (t: ThemeMode) => {
    setThemeRaw(t);
    localStorage.setItem(THEME_KEY, t);
  };
  const surface = surfaces(theme);
  const dark = theme === "night";
  setTableMode(dark);
  const muiTheme = useMemo(() => makeMuiTheme(dark), [dark]);
  /* Menus and dialogs are drawn on the page body, outside the shell, so the
   * body carries the work panel's surface while Keel is on screen. */
  useEffect(() => {
    const cls = ["keel", surface.work];
    document.body.classList.add(...cls);
    return () => document.body.classList.remove(...cls);
  }, [surface.work]);
  /* In a vertical list a tab opening mid-list pushes the rest down, so new tabs go to the bottom. */
  const atEnd = navMode === "vertical" || navMode === "spaces";
  const open = useCallback((spec: Parameters<typeof openTab>[0]) => openTab({ ...spec, atEnd }), [openTab, atEnd]);

  /* Side panel layout: one security beside the grid. */
  const [peek, setPeek] = useState<Peek | null>(null);
  const [peekFocused, setPeekFocused] = useState(true);
  const [peekExpanded, setPeekExpanded] = useState(false);
  /* Share of the width the panel takes: more as a layout of its own, less as a preview beside a grid. */
  const [peekRatio, setPeekRatio] = useState(() => (initialNavMode() === "panel" ? 0.58 : 0.46));
  const [recent, setRecent] = useState<string[]>([]);
  const listed = useRef<Record<string, Transaction[]>>({});
  const showPeek = useCallback((given: Peek) => {
    // The transaction screen needs the row the panel came from.
    const p: Peek = given.kind === "ta" && given.ta === null ? { ...given, kind: "detail" } : given;
    setPeek(p);
    setPeekFocused(true);
    setRecent((r) => [p.secId, ...r.filter((s) => s !== p.secId)].slice(0, 8));
  }, []);
  const onListed = useCallback((tabId: string, r: Transaction[]) => {
    listed.current[tabId] = r;
  }, []);
  /* Workbook layout: securities being compared, in place of the normal view. */
  const [compare, setCompare] = useState<Comparison | null>(null);
  const startCompare = useCallback((secIds: string[]) => setCompare({ secIds, kind: "detail" }), []);

  /** Leave the side panel or the comparison and go back to the normal view. */
  const closePeek = useCallback(() => {
    setCompare(null);
    setPeek(null);
    setPeekExpanded(false);
  }, []);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [toggles, setToggles] = useState<Record<string, boolean>>({ impairment: true, analysisInfo: true, unrealized: true });
  const [finding, setFinding] = useState<false | "all" | "portfolio">(false);
  /* Row counts each grid reports, for the status bar. */
  const [counts, setCounts] = useState<Record<string, GridCount>>({});
  const onCount = useCallback(
    (tabId: string, c: GridCount) =>
      setCounts((cur) => {
        const was = cur[tabId];
        return was && was.shown === c.shown && was.total === c.total && was.selected === c.selected && was.capped === c.capped ? cur : { ...cur, [tabId]: c };
      }),
    [],
  );
  /** What is being dragged, if anything. */
  const [dragging, setDraggingNow] = useState<"tab" | "group" | null>(null);
  // Browsers cancel a drag if something covers its source as it starts, so wait a beat.
  const setDragging = useCallback((d: "tab" | "group" | null) => void window.setTimeout(() => setDraggingNow(d), 0), []);
  const [sync, setSyncRaw] = useState<Sync>(loadSync);
  const setSync = (v: Sync) => {
    setSyncRaw(v);
    storeSync(v);
  };
  /** Status filter for every table, while they are kept in step. */
  const [sharedStatus, setSharedStatus] = useState<Filter>("all");
  const [toast, setToast] = useState<ToastState>(null);
  const toastTimer = useRef<number | undefined>(undefined);

  const inPanelMode = navMode === "panel";
  const inWorkbook = navMode === "workbook";
  const inSpaces = navMode === "spaces";
  /** Tabs are listed in the sidebar, not in a strip. */
  const inVertical = navMode === "vertical" || inSpaces;
  /** Vertical tabs: places in the sidebar for screens' section lists, by tab. */
  const [slots, setSlots] = useState<Record<string, HTMLElement>>({});
  const onSlot = useCallback((tabId: string, el: HTMLElement | null) => {
    setSlots((s) => {
      if ((s[tabId] ?? null) === el) return s;
      const next = { ...s };
      if (el) next[tabId] = el;
      else delete next[tabId];
      return next;
    });
  }, []);
  const layout = !inPanelMode && !compare && isLayoutVisible(state) ? state.layout : null;
  const geo = layout && geometry(layout);
  /* One tab per security. A click on a grid row previews its security beside
   * the grid; "Keep open" turns the preview into that security's tab. */
  const perSecurity = isPerSecurity(navMode);
  const activeTab = state.tabs.find((t) => t.id === state.activeId);
  /** Grids preview on a row click (rather than change the linked panes). */
  const previews = inPanelMode || (perSecurity && !layout && !compare);
  const peekOn = !!peek && (inPanelMode || (previews && activeTab?.kind === "grid"));
  /* A preview belongs to the grid it came from: leaving that tab closes it. */
  const [peekHome, setPeekHome] = useState(state.activeId);
  if (state.activeId !== peekHome) {
    setPeekHome(state.activeId);
    if (peek && !inPanelMode) setPeek(null);
  }
  const tabById = (id: string | null) => state.tabs.find((t) => t.id === id);
  /** Panes that change when you click a row. */
  const linkedTabs = layout && sync.security ? leaves(layout.root).flatMap((p) => (!p.unlinked && tabById(p.tabId)?.secId ? [tabById(p.tabId)!] : [])) : [];
  /** Panel layout: the screen behind the panel is the last one that is not about a security. */
  const baseTab = state.mru.map((id) => state.tabs.find((t) => t.id === id)).find((t) => t && !t.secId);
  const peekTab: Tab | undefined = peek ? { id: "peek", kind: peek.kind, secId: peek.secId, ta: peek.ta ?? undefined, title: TITLES[peek.kind] } : undefined;
  const focused: Tab | undefined = compare
    ? { id: "compare", kind: compare.kind, secId: compare.secIds[0], title: "Compare" }
    : inPanelMode
    ? ((peekFocused || peekExpanded ? peekTab : undefined) ?? baseTab)
    : ((peekOn && peekFocused ? peekTab : undefined) ?? state.tabs.find((t) => t.id === focusedTabId));
  const focusedId = focused?.id ?? null;
  /** The grid the status bar counts: the one in focus, or the one a preview sits beside. */
  const peekGrid = peekOn ? (inPanelMode ? baseTab : activeTab) : undefined;
  /* In split view a record can have focus while one grid is still on screen. */
  const paneGrids = layout ? leaves(layout.root).flatMap((p) => (tabById(p.tabId)?.kind === "grid" ? [tabById(p.tabId)!] : [])) : [];
  const countedGrid = focused?.kind === "grid" ? focused : peekGrid?.kind === "grid" ? peekGrid : paneGrids.length === 1 ? paneGrids[0] : undefined;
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
        setFinding("all");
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
    (kind: ViewKind, secId: string, opts?: { inSplit?: boolean; keep?: boolean }) => {
      if (inPanelMode) return showPeek({ kind: kind as PanelKind, secId, ta: null });
      // Asked from inside the preview: another screen of that security stays in the preview.
      if (peekOn && peek && peek.secId === secId && !opts?.keep && !opts?.inSplit) return showPeek({ ...peek, kind: kind as PanelKind });
      // Asking for another screen of a compared security keeps the comparison.
      if (compare?.secIds.includes(secId)) return setCompare({ ...compare, kind: kind as PanelKind });
      setCompare(null);
      // A linked pane of that kind changes security, rather than a new tab opening.
      if (!opts?.inSplit && linkedTabs.some((t) => t.kind === kind)) return dispatch({ type: "retarget", secId, focusKind: kind });
      if (perSecurity) return open({ kind, secId, title: secId, perSecurity: true, inSplit: opts?.inSplit });
      open({ kind, secId, title: TITLES[kind], groupBySecurity: true, inSplit: opts?.inSplit });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, inPanelMode, showPeek, compare, state, sync.security, peek, peekOn, perSecurity],
  );
  const setNavMode = (m: NavMode) => {
    // Carry the security on screen over to the new layout.
    const active = state.tabs.find((t) => t.id === state.activeId);
    if (m === "panel" && !inPanelMode && active?.secId) showPeek({ kind: active.kind as PanelKind, secId: active.secId, ta: null });
    if (m !== "panel" && inPanelMode) {
      if (peek?.kind === "ta" && peek.ta !== null) open({ kind: "ta", ta: peek.ta, title: `Transaction ${peek.ta}` });
      else if (peek) open(isPerSecurity(m) ? { kind: peek.kind, secId: peek.secId, title: peek.secId, perSecurity: true } : { kind: peek.kind, secId: peek.secId, title: TITLES[peek.kind], groupBySecurity: true });
      else if (baseTab) dispatch({ type: "activate", id: baseTab.id });
      closePeek();
    }
    if (m !== "panel" && !inPanelMode) setPeek(null);
    setCompare(null);
    setNavModeRaw(m);
    localStorage.setItem(NAV_MODE_KEY, m);
  };

  /* Next or previous security in the list, skipping rows about the same one. */
  const stepPeek = (by: 1 | -1) => {
    const home = inPanelMode ? baseTab : activeTab;
    const list = (home && listed.current[home.id]) ?? [];
    if (!peek || !list.length) return;
    let i = list.findIndex((r) => (peek.ta === null ? r.secId === peek.secId : r.ta === peek.ta));
    if (i < 0) i = by === 1 ? -1 : list.length;
    do i += by;
    while (peek.kind !== "ta" && list[i] && list[i].secId === peek.secId); // a transaction steps row by row, a security skips its other rows
    if (list[i]) showPeek({ secId: list[i].secId, kind: peek.kind, ta: list[i].ta });
  };
  useEffect(() => {
    if (!peekOn || finding) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      // Leave keys alone while typing, or while a menu or dialog is open.
      if ((e.target as HTMLElement).closest("input, textarea, select, [role=menu], [role=dialog]")) return;
      if (e.key === "Escape") closePeek();
      if (e.key === "j") stepPeek(1);
      if (e.key === "k") stepPeek(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /** Turn the preview into the security's tab. */
  const keepPeek = () => {
    if (!peek) return;
    if (peek.kind === "ta" && peek.ta !== null) return openTa(peek.ta);
    open({ kind: peek.kind, secId: peek.secId, title: peek.secId, perSecurity: true });
    setPeek(null);
  };

  const openGrid = useCallback(
    (name: string, opts?: { inSplit?: boolean }) => {
      closePeek();
      open({ kind: "grid", grid: name, title: name, inSplit: inPanelMode ? false : opts?.inSplit });
    },
    [open, closePeek, inPanelMode],
  );
  const openBase = (spec: Parameters<typeof open>[0]) => {
    closePeek();
    open(spec);
  };
  /** One transaction's record, in its own tab. */
  const openTa = (ta: number) => openBase({ kind: "ta", ta, title: `Transaction ${ta}` });
  const newTab = () => openBase({ kind: "start", title: "New tab", grid: `start-${Date.now()}` });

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
  const post = useCallback(
    (t: Transaction[]) => {
      const due = t.filter((r) => r.status === "Not Posted");
      /* Posted together, rows the assistant has a question about are left out. One row on its own is the person's call. */
      const held = due.length > 1 ? due.filter((r) => found.has(r.ta) && found.get(r.ta)!.tone !== "ready") : [];
      const go = due.filter((r) => !held.includes(r));
      setStatus(go, ["Not Posted"], "Posted", held.length ? `posted. ${held.length} left out, because they need a look first` : "posted");
      if (!go.length && held.length) notify(`Nothing posted. All ${held.length} need a look first`);
      if (go.length) assist?.onDone("post", go.map((r) => r.ta));
    },
    [setStatus, found, notify, assist],
  );
  const remove = useCallback(
    (t: Transaction[]) => {
      setStatus(t, ["Posted", "Not Posted"], "Deleted", "deleted");
      assist?.onDone("delete", t.map((r) => r.ta));
    },
    [setStatus, assist],
  );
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

  /** The transaction in focus: the one a record shows, or the first one ticked in a grid. */
  const targetTa = focused?.kind === "ta" ? focused.ta : focusedSelection[0]?.ta;
  const targetSec = focused?.secId ?? (focused?.kind === "ta" ? rows.find((r) => r.ta === focused.ta)?.secId : focusedSelection[0]?.secId);

  const isDisabled = (id: string) => {
    if (id === "post") return !focusedSelection.some((r) => r.status === "Not Posted");
    if (id === "reverse") return !focusedSelection.some((r) => r.status === "Posted");
    if (id === "delete" || id === "pending-delete") return !focusedSelection.some((r) => r.status !== "Deleted");
    if (["pool", "reinvestment", "shares", "expense-budget", "expense-cap", "nav-init", "calc-nav"].includes(id)) return true; // mutual funds only
    if (focused?.kind === "portfolio" && !focused.code && ["copy-portfolio", "portfolio-bank", "bases-compare", "acct-treatment"].includes(id)) return true; // need a saved portfolio
    if (id === "notes" && focused?.kind === "grid") return focusedSelection.length === 0;
    if (focused?.kind === "grid" && ["detail", "history", "view-smf", "cross-ref", "view-ta", "issuer"].includes(id)) return !targetSec;
    return false;
  };

  const newPortfolio = () => openBase({ kind: "portfolio", title: TITLES.portfolio });
  const openPortfolio = (code: string) => openBase({ kind: "portfolio", code, title: `Portfolio ${code}` });

  /* ── Assistant ────────────────────────────────────────────────────── */

  const newTransaction = () => openBase({ kind: "ta", title: "New transaction" });
  /** A finding takes the place beside the grid that notes and previews use. */
  const openFinding = (ta: number | null) => {
    if (ta !== null) {
      closePeek();
      setNotesOpen({});
    }
    setFindingRow(ta);
  };
  const host: AssistHost = {
    rows,
    notes,
    focused,
    selection: focusedSelection,
    openRow: activeTab?.kind === "grid" ? findingRow : null,
    setOpenRow: openFinding,
    show: (ta) => {
      const grid = activeTab?.kind === "grid" && rows.filter(inView(activeTab.grid)).some((r) => r.ta === ta);
      if (!grid) openGrid("Trade blotter");
      openFinding(ta);
    },
    editing,
    onEditing,
    correcting,
    correct: (ta) => {
      setCorrecting(ta);
      if (ta !== null) openTa(ta);
    },
    post,
    remove,
    update: (ta, values) => {
      const before = rows;
      setRows((rs) => rs.map((r) => (r.ta === ta ? { ...r, ...values, status: "Not Posted" } : r)));
      notify(`${ta} corrected. It needs posting again`, () => setRows(before));
      assist?.onDone("correct", [ta]);
    },
    add: (row) => {
      setRows((rs) => [row, ...rs]);
      notify(`Transaction ${row.ta} entered`, () => setRows((rs) => rs.filter((r) => r.ta !== row.ta)));
      assist?.onDone("create", [row.ta]);
    },
    addNote: (ta, n) => setNotes((all) => ({ ...all, [ta]: [...(all[ta] ?? []), { ...n, id: `n-${Date.now()}`, at: "Just now" }] })),
    openTa,
    openFor,
    newTransaction,
    notify,
  };

  const onCommand = (id: string) => {
    const sec = targetSec;
    switch (id) {
      case "new-security-ta":
        return assist ? newTransaction() : notify("This command is not part of the prototype");
      case "new-portfolio":
        return newPortfolio();
      case "view-portfolio": {
        /* From a transaction, its own portfolio. Anywhere else, ask which one. */
        const own = focused?.kind === "ta" ? rows.find((r) => r.ta === focused.ta)?.portfolio : undefined;
        return own ? openPortfolio(own) : setFinding("portfolio");
      }
      case "expand-all":
        return setAllPanels(true);
      case "collapse-all":
        return setAllPanels(false);
      case "detail":
        return sec ? openFor("detail", sec) : setFinding("all");
      case "history":
        return sec ? openFor("history", sec) : setFinding("all");
      case "view-smf":
        return sec ? openFor("smf", sec) : setFinding("all");
      case "view-ta":
        return targetTa !== undefined ? openTa(targetTa) : notify("Tick a transaction in a grid first");
      case "notes":
        if (focused?.kind === "grid" && focusedSelection[0]) return setNotesOpen((o) => ({ ...o, [focused.id]: focusedSelection[0].ta }));
        return notify("This command is not part of the prototype");
      case "quick-find":
        return setFinding("all");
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

  /* ── Layout ────────────────────────────────────────────────────────── */

  const area = useRef<HTMLDivElement>(null);
  const startPeekResize = (e: React.PointerEvent) => {
    const el = area.current;
    if (!el) return;
    e.preventDefault();
    const r = el.getBoundingClientRect();
    const move = (ev: PointerEvent) => setPeekRatio(Math.min(0.75, Math.max(0.35, 1 - (ev.clientX - r.left) / r.width)));
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  /* Row highlight: point at a row and the same security or transaction is
   * marked in the other tables. Done with a style element, because redrawing
   * every table on each mouse move would be slow. */
  const highlight = useRef<HTMLStyleElement>(null);
  const highlighted = useRef("");
  const onPoint = (e: ReactMouseEvent) => {
    const tr = layout && sync.highlight ? (e.target as HTMLElement).closest<HTMLElement>("tr[data-ta]") : null;
    // Pinned cells paint their own background in a :before.
    const cell = (attr: string, v: string, bg: string) => {
      const td = `[data-paned] tr[${attr}=${JSON.stringify(v)}] td`;
      return `${td},${td}[data-pinned="true"]:before{background-color:${bg} !important}`;
    };
    const css = tr ? `${tr.dataset.sec ? cell("data-sec", tr.dataset.sec, "color-mix(in srgb, var(--color-keel) 9%, var(--color-white))") : ""}${cell("data-ta", tr.dataset.ta!, "color-mix(in srgb, var(--color-keel) 22%, var(--color-white))")}` : "";
    if (css === highlighted.current) return;
    highlighted.current = css;
    if (highlight.current) highlight.current.textContent = css;
  };
  /* Scroll events do not bubble, so listen on the way down. */
  const onScroll = (e: UIEvent) => {
    const from = e.target as HTMLElement;
    if (!layout || !sync.scroll || !from.classList.contains("MuiTableContainer-root") || !from.closest("[data-kind=grid]")) return;
    area.current?.querySelectorAll<HTMLElement>("[data-kind=grid]:not([hidden]) .MuiTableContainer-root").forEach((el) => {
      if (el !== from && el.scrollLeft !== from.scrollLeft) el.scrollLeft = from.scrollLeft;
    });
  };

  /* ── Spaces ────────────────────────────────────────────────────────── */

  const [spaces, setSpaces] = useState<Space[]>(SPACES);
  const [spaceId, setSpaceId] = useState(SPACES[0].id);
  /** The spaces you are not in, as you left them. */
  const [parked, setParked] = useState<Record<string, WorkspaceState>>({});
  const space = spaces.find((s) => s.id === spaceId) ?? spaces[0];
  const switchSpace = (id: string, list = spaces) => {
    const to = list.find((s) => s.id === id);
    if (!to || id === spaceId) return;
    setParked((p) => ({ ...p, [spaceId]: state }));
    dispatch({ type: "swap", state: parked[id] ?? spaceStart(to) });
    setSpaceId(id);
  };
  const addSpace = () => {
    const colors = ["amber", "rose", "cyan", "blue", "violet", "green"] as const;
    // A colour no other space has, while there are any left.
    const color = colors.find((c) => !spaces.some((x) => x.color === c)) ?? colors[spaces.length % colors.length];
    const added: Space = { id: `sp-${Date.now()}`, name: `Space ${spaces.length + 1}`, color, pins: [] };
    setSpaces([...spaces, added]);
    switchSpace(added.id, [...spaces, added]);
  };
  const deleteSpace = () => {
    const rest = spaces.filter((s) => s.id !== spaceId);
    if (!rest.length) return;
    const gone = space;
    switchSpace(rest[0].id);
    setSpaces(rest);
    setParked((p) => Object.fromEntries(Object.entries(p).filter(([id]) => id !== gone.id)));
    notify(`Space "${gone.name}" deleted`);
  };
  const setPins = (fn: (pins: PaneSpec[]) => PaneSpec[]) => setSpaces((all) => all.map((s) => (s.id === spaceId ? { ...s, pins: fn(s.pins) } : s)));
  const pinTab = (tab: Tab) => {
    const pin: PaneSpec = { kind: tab.kind, title: tab.title, secId: tab.secId, grid: tab.grid, ta: tab.ta, code: tab.code };
    setPins((pins) => (pins.some((p) => keyOf(p) === keyOf(pin)) ? pins : [...pins, pin]));
    if (tab.groupId) dispatch({ type: "addToGroup", id: tab.id, groupId: null });
  };
  /** Open tabs that have a pinned row, so are not listed again as temporary. */
  const pinnedKeys = new Set([...FAVOURITE_PINS, ...space.pins].map(keyOf));
  const pinnedIds = new Set(state.tabs.filter((t) => pinnedKeys.has(keyOf(t))).map((t) => t.id));
  const temporary = state.tabs.filter((t) => !pinnedIds.has(t.id));
  /** Tabs of the other spaces stay mounted, hidden, so their screens keep their state. */
  const parkedTabs = Object.entries(parked).flatMap(([id, s]) => (id === spaceId ? [] : s.tabs));

  /* Alt shortcuts. Uses key positions, since Alt types other characters on a Mac. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.altKey || e.metaKey || e.ctrlKey || inPanelMode || compare || finding) return;
      if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable], [role=dialog], [role=menu]")) return;
      const digit = /^Digit([1-9])$/.exec(e.code)?.[1];
      if (digit && e.shiftKey) {
        if (!inSpaces || !spaces[Number(digit) - 1]) return;
        switchSpace(spaces[Number(digit) - 1].id);
      } else if (digit) {
        // 9 is the last tab, as in Chrome.
        const t = digit === "9" ? state.tabs.at(-1) : state.tabs[Number(digit) - 1];
        if (t) dispatch({ type: "activate", id: t.id });
      } else if (e.code === "KeyW") {
        if (focusedTabId) dispatch({ type: "close", id: focusedTabId });
      } else if (e.code === "KeyT") {
        if (e.shiftKey) dispatch({ type: "reopen" });
        else newTab();
      } else if (e.code === "BracketRight") dispatch({ type: "stepPane", by: 1 });
      else if (e.code === "BracketLeft") dispatch({ type: "stepPane", by: -1 });
      else if (e.code === "Enter" && layout) dispatch({ type: "toggleMaximize", paneId: layout.focus });
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  /** A tab's place on screen: a pane of the layout, the whole workspace, or hidden. */
  const placeOf = (id: string) => {
    if (compare) return null;
    if (inPanelMode) return id === baseTab?.id && !(peek && peekExpanded) ? "full" : null;
    if (geo) return geo.panes.find((p) => p.pane.tabId === id) ?? null;
    return id === state.activeId ? "full" : null;
  };

  const view = (tab: Tab) => {
    switch (tab.kind) {
      case "grid":
        return (
          <GridTab
            tab={tab}
            rows={rows}
            onSavedAs={(grid) => dispatch({ type: "showGrid", id: tab.id, grid })}
            setSelection={setSelection}
            onOpen={openFor}
            onOpenTa={openTa}
            onOpenPortfolio={openPortfolio}
            onCount={onCount}
            onPost={post}
            onReverse={reverse}
            onDelete={remove}
            onNotify={notify}
            onCompare={inWorkbook ? startCompare : undefined}
            status={layout && sync.status ? { value: sharedStatus, onChange: setSharedStatus } : undefined}
            onListed={previews || linkedTabs.length ? onListed : undefined}
            isCurrent={(r) => (!previews ? linkedTabs.some((t) => t.secId === r.secId) : peekOn && !!peek && (peek.ta === null ? r.secId === peek.secId : r.ta === peek.ta))}
            onNewTransaction={assist && newTransaction}
            onRow={(r) => host.openRow !== null ? openFinding(r.ta) : !previews ? dispatch({ type: "retarget", secId: r.secId }) : showPeek({ secId: r.secId, kind: peek?.kind ?? "detail", ta: r.ta })}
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
      case "ta":
        if (assist && tab.ta === undefined) return <assist.NewTransaction onClose={() => dispatch({ type: "close", id: tab.id })} />;
        return (
          <TransactionRecord
            row={rows.find((r) => r.ta === tab.ta)}
            onPost={post}
            onNotify={notify}
            onClose={tab.id === "peek" ? undefined : () => dispatch({ type: "close", id: tab.id })}
          />
        );
      case "portfolio":
        return (
          <PortfolioSetup
            key={tab.code}
            initial={PORTFOLIOS.find((p) => p.code === tab.code)}
            onSaved={(abbr) => notify(`Portfolio ${abbr} saved`)}
            onCancel={() => dispatch({ type: "close", id: tab.id })}
          />
        );
      case "start":
        return <StartView rows={rows} onPost={post} onQuickFind={() => setFinding("all")} onOpenGrid={openGrid} onOpen={openFor} />;
    }
  };

  const clearButton = (
    <button
      type="button"
      disabled={!temporary.length}
      title="Close every temporary tab"
      onClick={() => {
        const n = temporary.length;
        dispatch({ type: "closeMany", ids: temporary.map((t) => t.id) });
        notify(`${n} tab${n > 1 ? "s" : ""} closed`, () => dispatch({ type: "reopen" }));
      }}
      className="h-6 px-1.5 text-[12px] font-medium text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900 disabled:opacity-40"
    >
      Clear
    </button>
  );
  const tabStrip = (vertical?: "full" | "rail", temporaryOnly?: boolean) => (
    <TabStrip
      state={state}
      dispatch={dispatch}
      focusedId={focusedId}
      layoutVisible={!!layout}
      sync={sync}
      onSync={setSync}
      onNewTab={newTab}
      onDragChange={setDragging}
      vertical={vertical}
      onSlot={onSlot}
      onPin={inSpaces ? pinTab : undefined}
      {...(temporaryOnly && {
        hidden: pinnedIds,
        label: "Temporary",
        emptyText: "Screens you open that are not pinned appear here.",
        headerExtra: clearButton,
      })}
    />
  );
  const openPin = (pin: PaneSpec, opts: { inSplit: boolean }) => open({ ...pin, inSplit: opts.inSplit });
  const pinList = { state, focusedId, dispatch, onOpen: openPin, onDragChange: setDragging };
  const spaceActions = { spaces, current: space, onSwitch: (id: string) => switchSpace(id), onAdd: addSpace };

  const activeGrid = focused?.kind === "grid" ? focused.grid : undefined;
  /* Grids in the screen layout on screen, and the pane each is in: the sidebar marks them. */
  const placed = layout
    ? { root: layout.root, panes: Object.fromEntries(leaves(layout.root).flatMap((p) => { const t = tabById(p.tabId); return t?.kind === "grid" && t.grid ? [[t.grid, p.id]] : []; })) }
    : undefined;

  const frame = (
    <ThemeProvider theme={muiTheme}>
      {/* The frame: canvas, borderless sidebar and ribbon, and one work panel lifted off it. */}
      <div className={clsx("keel flex h-full bg-(--k-canvas) text-neutral-900", surface.frame)}>
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed((v) => !v)}
          activeGrid={activeGrid}
          placed={placed}
          onApplyLayout={(root) => dispatch({ type: "applySaved", root })}
          onDeleteGrid={(g) => notify(`Deleted "${g.name}" from My grids`, deleteGrid(g.id))}
          onDeleteLayout={(l) => notify(`Deleted screen layout "${l.name}"`, deleteScreenLayout(l.id))}
          waiting={rows.filter((r) => r.status === "Not Posted").length}
          onOpenGrid={openGrid}
          onQuickFind={() => setFinding("all")}
          onNewTab={newTab}
          posted={rows.filter((r) => r.status === "Posted").length}
          total={rows.filter((r) => r.status !== "Deleted").length}
          theme={theme}
          onTheme={setTheme}
          openTabs={inVertical ? (rail) => tabStrip(rail ? "rail" : "full") : undefined}
          spaces={
            inSpaces
              ? {
                  top: <SpaceSwitcher {...spaceActions} onRename={(name) => setSpaces((all) => all.map((s) => (s.id === spaceId ? { ...s, name } : s)))} onDelete={deleteSpace} />,
                  pinned: (
                    <>
                      <PinnedList title="Favourites" favourite pins={FAVOURITE_PINS} {...pinList} />
                      <PinnedList
                        title="Pinned"
                        pins={space.pins}
                        empty="Right-click a tab and choose Pin to this space."
                        onUnpin={(pin) => setPins((pins) => pins.filter((p) => keyOf(p) !== keyOf(pin)))}
                        {...pinList}
                      />
                    </>
                  ),
                  temporary: tabStrip("full", true),
                  footer: <SpaceDots {...spaceActions} />,
                  rail: (
                    <>
                      <SpaceDots {...spaceActions} rail />
                      {tabStrip("rail")}
                    </>
                  ),
                }
              : undefined
          }
        />

        <div className="flex min-w-0 flex-1 flex-col gap-2 py-2 pr-2">
        <Ribbon
          mode={ribbonMode}
          onMode={setRibbonMode}
          context={focused?.kind}
          contextClass={targetSec ? securityInfo(targetSec).assetClass : undefined}
          contextHint={compare ? `${compare.secIds.length} securities` : focused?.kind === "ta" ? String(focused.ta ?? "New") : (focused?.code ?? focused?.secId)}
          selected={ribbonTab}
          onSelect={setRibbonTab}
          collapsed={ribbonCollapsed}
          onToggleCollapsed={() => setRibbonCollapsed((v) => !v)}
          isDisabled={isDisabled}
          toggles={toggles}
          onToggle={(id) => setToggles((t) => ({ ...t, [id]: !t[id] }))}
          onCommand={onCommand}
          inset={sidebarCollapsed}
          trailing={
            <>
              <Button
                size="sm"
                className="-mr-0.5 px-1.5!"
                title={assist ? "Open Keel without the assistant" : "Open Keel with an assistant in it"}
                onClick={() => navigateToPage(assist ? "keel" : "keel-next")}
              >
                {assist ? "Keel" : "Keel Next"}
              </Button>
              <NavSwitch mode={navMode} onMode={setNavMode} />
            </>
          }
        />

          <main className={clsx("flex min-h-0 min-w-0 flex-1 flex-col border border-neutral-200 bg-white text-neutral-900 shadow-(--k-lift)", surface.work)}>
            {inPanelMode || compare || inVertical ? null : navMode === "workbook" ? (
              <WorkbookBar
                state={state}
                dispatch={dispatch}
                focused={focused}
                splitVisible={!!layout}
                onQuickFind={() => setFinding("all")}
                selectedSecIds={[...new Set(focusedSelection.map((r) => r.secId))]}
                onCompare={startCompare}
              />
            ) : (
              tabStrip()
            )}

            {compare && <CompareView value={compare} onChange={setCompare} onStop={() => setCompare(null)} toggles={toggles} />}

            <style ref={highlight} />
            <div ref={area} onMouseOver={onPoint} onMouseLeave={onPoint} onScrollCapture={onScroll} className={clsx("relative min-h-0 flex-1 bg-white", compare ? "hidden" : "flex")}>
              {[...state.tabs, ...parkedTabs].map((tab) => {
                const at = placeOf(tab.id);
                const pane = at && at !== "full" ? at.pane : null;
                /** A security's own tab, on its own: its screens switch inside it. */
                const bar = perSecurity && !!tab.secId && at === "full";
                return (
                  <section
                    key={tab.id}
                    aria-label={tab.title}
                    hidden={!at}
                    data-kind={tab.kind}
                    data-paned={pane ? "" : undefined}
                    data-bar={bar ? "" : undefined}
                    onMouseDownCapture={() => {
                      if (peekOn) setPeekFocused(false);
                      if (pane && layout?.focus !== pane.id) dispatch({ type: "focusPane", paneId: pane.id });
                    }}
                    style={at && at !== "full" ? paneStyle(at.rect) : undefined}
                    className={clsx("group/pane min-h-0 min-w-0 flex-col", !at ? "hidden" : pane ? "absolute flex" : "relative flex flex-1")}
                  >
                    {pane && layout && (
                      <PaneHeader
                        pane={pane}
                        tab={tab}
                        state={state}
                        dispatch={dispatch}
                        focused={layout.focus === pane.id}
                        maximized={layout.maximized === pane.id}
                        linkable={sync.security}
                        onDragChange={setDragging}
                      />
                    )}
                    {bar && (
                      <SecurityBar
                        tab={tab}
                        onKind={(kind) => dispatch({ type: "setKind", id: tab.id, kind })}
                        onBeside={() => {
                          const next = SCREENS[(SCREENS.findIndex((x) => x.value === tab.kind) + 1) % SCREENS.length];
                          dispatch({ type: "splitSheet", fromId: tab.id, kind: next.value, title: tab.title });
                        }}
                      />
                    )}
                    <div key={tab.secId} className="relative min-h-0 flex-1">
                      <SectionSlotContext value={(inVertical && at && slots[tab.id]) || null}>{view(tab)}</SectionSlotContext>
                    </div>
                    {inWorkbook && <SheetBar tab={tab} dispatch={dispatch} />}
                  </section>
                );
              })}

              {geo?.panes.map(({ pane, rect }) =>
                pane.tabId ? null : (
                  <section
                    key={pane.id}
                    aria-label="Empty pane"
                    onMouseDownCapture={() => layout?.focus !== pane.id && dispatch({ type: "focusPane", paneId: pane.id })}
                    style={paneStyle(rect)}
                    className="absolute flex min-h-0 min-w-0 flex-col"
                  >
                    <PaneHeader
                      pane={pane}
                      state={state}
                      dispatch={dispatch}
                      focused={layout?.focus === pane.id}
                      maximized={layout?.maximized === pane.id}
                      linkable={false}
                      onDragChange={setDragging}
                    />
                    <div className="min-h-0 flex-1"><EmptyPane pane={pane} state={state} dispatch={dispatch} /></div>
                  </section>
                ),
              )}
              {geo?.dividers.map((d) => <PaneDivider key={d.key} divider={d} area={area} dispatch={dispatch} />)}

              {peekOn && peek && (
                <>
                  {!peekExpanded && (
                    <div
                      role="separator"
                      aria-orientation="vertical"
                      aria-label="Resize side panel"
                      onPointerDown={startPeekResize}
                      onDoubleClick={() => setPeekRatio(0.58)}
                      className="w-[7px] shrink-0 cursor-col-resize border-x border-neutral-200 bg-neutral-100 hover:bg-keel/20"
                    />
                  )}
                  <aside
                    aria-label={`${peek.secId} details`}
                    onMouseDownCapture={() => setPeekFocused(true)}
                    style={{ flex: peekExpanded ? "1 1 0%" : `0 0 ${peekRatio * 100}%` }}
                    className="relative flex min-w-0 flex-col"
                  >
                    <SidePanel
                      peek={peek}
                      recent={recent}
                      expanded={peekExpanded}
                      onKind={(kind) => showPeek({ ...peek, kind })}
                      onStep={stepPeek}
                      onPick={(secId) => showPeek({ secId, kind: peek.kind, ta: null })}
                      onExpand={() => setPeekExpanded((v) => !v)}
                      onKeep={inPanelMode ? undefined : keepPeek}
                      onClose={closePeek}
                    >
                      {/* As a preview the panel header names the security, so the screen's own header steps aside. */}
                      <div key={`${peek.secId}:${peek.kind}`} data-bar={inPanelMode ? undefined : ""} className="group/pane h-full">{peekTab && view(peekTab)}</div>
                    </SidePanel>
                  </aside>
                </>
              )}

              {(inPanelMode ? !baseTab && !peek : state.tabs.length === 0) && (
                <div className="flex flex-1 items-center justify-center">
                  <StartView rows={rows} onPost={post} onQuickFind={() => setFinding("all")} onOpenGrid={openGrid} onOpen={openFor} />
                </div>
              )}

              {/* Drag a tab onto a pane, or a group onto the workspace. */}
              {dragging && (
                <DropTargets
                  kind={dragging}
                  panes={geo ? geo.panes.map((p) => ({ id: p.pane.id, rect: p.rect })) : [{ id: null, rect: { x: 0, y: 0, w: 1, h: 1 } }]}
                  onTab={(tabId, paneId, zone) => {
                    setDragging(null);
                    dispatch({ type: "dock", tabId, paneId, zone });
                  }}
                  onGroup={(id) => {
                    setDragging(null);
                    dispatch({ type: "tile", ids: state.tabs.filter((t) => t.groupId === id).map((t) => t.id) });
                  }}
                />
              )}
            </div>
            {assist && <assist.NextBar />}
            <StatusBar count={countedGrid && counts[countedGrid.id]} />
          </main>
        </div>

        {finding && <QuickFind scope={finding} onClose={() => setFinding(false)} onOpen={openFor} onOpenGrid={openGrid} onOpenPortfolio={openPortfolio} />}


        {toast && (
          <Toast
            raised={!!assist}
            onUndo={
              toast.undo &&
              (() => {
                toast.undo?.();
                setToast(null);
              })
            }
          >
            {toast.msg}
          </Toast>
        )}
      </div>
    </ThemeProvider>
  );
  return assist ? <AssistContext value={{ assist, host, found }}>{frame}</AssistContext> : frame;
}

/* Gives each grid tab a stable selection callback. */
function GridTab({
  tab, rows, onSavedAs, setSelection, onOpen, onOpenTa, onOpenPortfolio, onCount, onPost, onReverse, onDelete, onNotify, notes, onListed, isCurrent, onRow, onCompare, status, onNewTransaction,
}: {
  tab: Tab;
  rows: Transaction[];
  onSavedAs: (grid: string) => void;
  setSelection: React.Dispatch<React.SetStateAction<Record<string, Transaction[]>>>;
  onOpen: (kind: ViewKind, secId: string, opts?: { inSplit?: boolean }) => void;
  onOpenTa: (ta: number) => void;
  onOpenPortfolio: (code: string) => void;
  onCount: (tabId: string, count: GridCount) => void;
  onPost: (r: Transaction[]) => void;
  onReverse: (r: Transaction[]) => void;
  onDelete: (r: Transaction[]) => void;
  onNotify: (msg: string) => void;
  notes: NotesApi;
  /** Set when clicking a row shows its security beside the grid. */
  onListed?: (tabId: string, rows: Transaction[]) => void;
  isCurrent: GridPreview["isCurrent"];
  onRow: GridPreview["onRow"];
  onCompare?: (secIds: string[]) => void;
  onNewTransaction?: () => void;
  status?: { value: Filter; onChange: (f: Filter) => void };
}) {
  const onSelectionChange = useCallback((sel: Transaction[]) => setSelection((s) => ({ ...s, [tab.id]: sel })), [setSelection, tab.id]);
  /* A saved grid shows the rows of the grid it was saved from. */
  const source = useSaved().grids.find((g) => g.name === tab.grid)?.source ?? tab.grid;
  const data = useMemo(() => rows.filter(inView(source)), [rows, source]);
  const report = useCallback((c: GridCount) => onCount(tab.id, c), [onCount, tab.id]);
  return (
    <TransactionsGrid
      title={tab.title}
      gridName={tab.grid ?? tab.title}
      onSavedAs={onSavedAs}
      rows={data}
      onSelectionChange={onSelectionChange}
      onOpen={onOpen}
      onOpenTa={onOpenTa}
      onOpenPortfolio={onOpenPortfolio}
      total={VIEW_TOTALS[tab.grid ?? ""]}
      onCount={report}
      onPost={onPost}
      onReverse={onReverse}
      onDelete={onDelete}
      onNotify={onNotify}
      notes={notes}
      onCompare={onCompare}
      onNewTransaction={onNewTransaction}
      status={status}
      preview={onListed && { onListed: (r) => onListed(tab.id, r), isCurrent, onRow }}
    />
  );
}
