import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Flag, Redo2, Trash2, Undo2, UserPlus, X } from "lucide-react";
import { Ribbon } from "../components/ribbon/Ribbon";
import type { CommandState, RibbonMode, RibbonTab } from "../components/ribbon/model";
import { CHART_TABS, COLUMN_TAB, ROWS_TAB, STANDARD_TABS } from "../components/ribbon/tabs";
import { Sheet } from "../components/ribbon/Sheet";
import {
  COLUMNS,
  DEFAULT_DECIMALS,
  DEFAULT_FMT,
  INITIAL_DOC,
  cellRef,
  formatValue,
  marketValueUsd,
  rawValue,
  type CellFmt,
  type ChartType,
  type ColKey,
  type Doc,
  type NumFmt,
  type Palette,
  type Selection,
  type Status,
} from "../components/ribbon/workbook";
import { ToastProvider } from "../components/patterns/Toast";
import { useToast } from "../components/patterns/useToast";
import { button, cx, focus } from "../components/patterns/tokens";

export const title = "Ribbon Contextual Bar";
export const section = "patterns";
export const fullWidth = true;

/* Ribbon Contextual Bar — an Excel-style ribbon with Linear's restraint,
 * driving a positions workbook. Select a cell, a column, rows or the chart
 * and the ribbon grows the tabs for that object. Rows also get a Linear-style
 * floating action bar, because that is where the eye already is.
 */

const usdCompact = new Intl.NumberFormat("en-GB", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

export default function RibbonPatternsPage() {
  return (
    <ToastProvider>
      <RibbonWorkbook />
    </ToastProvider>
  );
}

function RibbonWorkbook() {
  const toast = useToast();
  const [hist, setHist] = useState<{ past: Doc[]; doc: Doc; future: Doc[] }>({ past: [], doc: INITIAL_DOC, future: [] });
  const doc = hist.doc;
  const [selection, setSelection] = useState<Selection>({ kind: "cell", rowId: "r2", col: "price" });
  const [activeTab, setActiveTab] = useState("home");
  const [mode, setMode] = useState<RibbonMode>("classic");
  const [autoFocus, setAutoFocus] = useState(false);
  const [showNotes, setShowNotes] = useState(true);
  const [fresh, setFresh] = useState<string[]>([]);

  /* Undo history: pure updaters, so a toast's Undo is never stale. */
  const commit = useCallback(
    (fn: (d: Doc) => Doc) =>
      setHist((h) => {
        const next = fn(h.doc);
        return next === h.doc ? h : { past: [...h.past.slice(-49), h.doc], doc: next, future: [] };
      }),
    [],
  );
  const undo = useCallback(
    () => setHist((h) => (h.past.length ? { past: h.past.slice(0, -1), doc: h.past[h.past.length - 1], future: [h.doc, ...h.future] } : h)),
    [],
  );
  const redo = useCallback(
    () => setHist((h) => (h.future.length ? { past: [...h.past, h.doc], doc: h.future[0], future: h.future.slice(1) } : h)),
    [],
  );

  /* Contextual tabs follow the selection. */
  const contextId = selection.kind === "column" ? "column" : selection.kind === "rows" ? "rows" : selection.kind === "chart" ? "chart" : null;
  const tabs = useMemo<RibbonTab[]>(() => {
    const extra = contextId === "column" ? [COLUMN_TAB] : contextId === "rows" ? [ROWS_TAB] : contextId === "chart" ? CHART_TABS : [];
    return [...STANDARD_TABS, ...extra];
  }, [contextId]);

  // Adjust tabs when the selection's context changes (during render, not in an effect).
  const [prevContext, setPrevContext] = useState(contextId);
  if (prevContext !== contextId) {
    setPrevContext(contextId);
    const ctxTab = tabs.find((t) => t.context?.id === contextId);
    if (ctxTab && autoFocus) setActiveTab(ctxTab.id);
    // A contextual tab that vanished can't stay active: fall back to Home.
    else if (!tabs.some((t) => t.id === activeTab)) setActiveTab("home");
    setFresh(ctxTab && !autoFocus ? [ctxTab.context!.id] : []);
  }
  // The pulse on a new contextual tab plays once, then stops.
  useEffect(() => {
    if (!fresh.length) return;
    const timer = setTimeout(() => setFresh([]), 2400);
    return () => clearTimeout(timer);
  }, [fresh]);

  /* ---------------------------------------------------------------- */
  /* Command state                                                      */
  /* ---------------------------------------------------------------- */

  const targetCol: ColKey | null = selection.kind === "cell" || selection.kind === "column" ? selection.col : null;
  const numericCol = targetCol && COLUMNS.find((c) => c.key === targetCol)?.numeric ? targetCol : null;
  const cellKey = selection.kind === "cell" ? `${selection.rowId}:${selection.col}` : null;
  const fmt: CellFmt = cellKey ? (doc.cellFmt[cellKey] ?? {}) : {};
  const selRows = selection.kind === "rows" ? doc.rows.filter((r) => selection.rowIds.includes(r.id)) : [];

  const getState = (id: string): CommandState => {
      const needCell = { disabled: !cellKey, reason: "Select a cell first." };
      const needNumeric = { disabled: !numericCol, reason: targetCol ? "This column holds text, not numbers." : "Select a number cell or column." };
      const needCol = { disabled: !targetCol, reason: "Select a cell or column to sort by." };
      const needRows = { disabled: !selRows.length, reason: "Select rows by their numbers on the left." };
      const curFmt = numericCol ? (doc.colFmt[numericCol] ?? DEFAULT_FMT[numericCol]) : undefined;
      switch (id) {
        case "font.bold":
        case "font.italic":
        case "font.underline":
        case "font.strike":
          return { ...needCell, pressed: !!fmt[id.slice(5) as "bold"] };
        case "font.highlight":
          return { ...needCell, value: fmt.highlight ?? "none" };
        case "align.left":
        case "align.center":
        case "align.right":
          return { ...needCell, pressed: fmt.align === id.slice(6) };
        case "align.wrap":
          return { ...needCell, pressed: !!fmt.wrap };
        case "num.currency":
        case "num.percent":
        case "num.number":
          return { ...needNumeric, pressed: !!numericCol && curFmt === id.slice(4) };
        case "dec.inc":
        case "dec.dec":
          return needNumeric;
        case "sort.asc":
        case "sort.desc":
          return { ...needCol, pressed: !!targetCol && doc.sort?.col === targetCol && doc.sort.dir === id.slice(5) };
        case "data.filter":
          return { pressed: doc.filter };
        case "data.clearFilter":
          return { disabled: !doc.filter && !doc.sort, reason: "Nothing is sorted or filtered." };
        case "col.freeze":
          return { pressed: doc.frozen };
        case "col.hide":
          return { disabled: selection.kind !== "column" || selection.col === "instrument", reason: "Instrument is the key column; it can't be hidden." };
        case "col.unhide":
          return { disabled: !doc.hidden.length, reason: "No columns are hidden." };
        case "view.gridlines":
          return { pressed: doc.view.gridlines };
        case "view.headers":
          return { pressed: doc.view.headers };
        case "view.zoom":
          return { value: doc.view.zoom };
        case "rows.approve":
        case "rows.flag":
        case "rows.export":
        case "rows.copyLink":
        case "rows.send":
        case "rows.delete":
          return needRows;
        case "rows.assign": {
          const owners = new Set(selRows.map((r) => r.owner));
          return { ...needRows, value: owners.size === 1 ? [...owners][0] : undefined };
        }
        case "rows.status": {
          const st = new Set(selRows.map((r) => r.status));
          return { ...needRows, value: st.size === 1 ? [...st][0] : undefined };
        }
        case "chart.line":
        case "chart.column":
        case "chart.area":
          return { pressed: selection.kind === "chart" && doc.chart.type === id.slice(6) };
        case "chart.legend":
          return { pressed: doc.chart.legend };
        case "chart.gridlines":
          return { pressed: doc.chart.gridlines };
        case "chart.benchmark":
          return { pressed: doc.chart.benchmark };
        case "chart.palette":
          return { value: doc.chart.palette };
        case "edit.sum":
          return needNumeric;
        default:
          return {};
      }
  };

  /* ---------------------------------------------------------------- */
  /* Command actions                                                    */
  /* ---------------------------------------------------------------- */

  const setCellFmt = (patch: (f: CellFmt) => CellFmt) => {
    if (!cellKey) return;
    commit((d) => ({ ...d, cellFmt: { ...d.cellFmt, [cellKey]: patch(d.cellFmt[cellKey] ?? {}) } }));
  };
  const updateRows = (patch: (r: Doc["rows"][number]) => Doc["rows"][number], message: string) => {
    const ids = new Set(selRows.map((r) => r.id));
    commit((d) => ({ ...d, rows: d.rows.map((r) => (ids.has(r.id) ? patch(r) : r)) }));
    toast.show({ title: message, tone: "positive", action: { label: "Undo", onClick: undo } });
  };
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

  const onRun = (id: string, option?: string) => {
    if (getState(id).disabled) return;
    switch (id) {
      case "font.bold":
      case "font.italic":
      case "font.underline":
      case "font.strike": {
        const k = id.slice(5) as "bold" | "italic" | "underline" | "strike";
        return setCellFmt((f) => ({ ...f, [k]: !f[k] }));
      }
      case "font.highlight":
        return setCellFmt((f) => ({ ...f, highlight: option === "none" ? undefined : (option as CellFmt["highlight"]) }));
      case "align.left":
      case "align.center":
      case "align.right":
        return setCellFmt((f) => ({ ...f, align: id.slice(6) as CellFmt["align"] }));
      case "align.wrap":
        return setCellFmt((f) => ({ ...f, wrap: !f.wrap }));
      case "num.currency":
      case "num.percent":
      case "num.number":
        return commit((d) => ({ ...d, colFmt: { ...d.colFmt, [numericCol!]: id.slice(4) as NumFmt } }));
      case "dec.inc":
      case "dec.dec": {
        const col = numericCol!;
        return commit((d) => {
          const cur = d.decimals[col] ?? DEFAULT_DECIMALS[col] ?? 0;
          const next = Math.max(0, Math.min(6, cur + (id === "dec.inc" ? 1 : -1)));
          return next === cur ? d : { ...d, decimals: { ...d.decimals, [col]: next } };
        });
      }
      case "sort.asc":
      case "sort.desc":
        return commit((d) => ({ ...d, sort: { col: targetCol!, dir: id.slice(5) as "asc" | "desc" } }));
      case "data.filter":
        return commit((d) => ({ ...d, filter: !d.filter }));
      case "data.clearFilter":
        return commit((d) => ({ ...d, filter: false, sort: null }));
      case "col.freeze":
        return commit((d) => ({ ...d, frozen: !d.frozen }));
      case "col.hide": {
        if (selection.kind !== "column") return;
        const col = selection.col;
        commit((d) => ({ ...d, hidden: [...d.hidden, col] }));
        setSelection({ kind: "none" });
        return;
      }
      case "col.unhide":
        return commit((d) => ({ ...d, hidden: [] }));
      case "view.gridlines":
        return commit((d) => ({ ...d, view: { ...d.view, gridlines: !d.view.gridlines } }));
      case "view.headers":
        return commit((d) => ({ ...d, view: { ...d.view, headers: !d.view.headers } }));
      case "view.zoom":
        return commit((d) => ({ ...d, view: { ...d.view, zoom: option as Doc["view"]["zoom"] } }));
      case "rows.approve":
        return updateRows((r) => ({ ...r, status: "Approved" }), `${plural(selRows.length, "row")} approved`);
      case "rows.flag":
        return updateRows((r) => ({ ...r, status: "Flagged" }), `${plural(selRows.length, "row")} flagged`);
      case "rows.status":
        return updateRows((r) => ({ ...r, status: option as Status }), `Status set to ${option}`);
      case "rows.assign":
        return updateRows((r) => ({ ...r, owner: option ?? "" }), option ? `Assigned to ${option}` : "Unassigned");
      case "rows.delete": {
        const ids = new Set(selRows.map((r) => r.id));
        commit((d) => ({ ...d, rows: d.rows.filter((r) => !ids.has(r.id)) }));
        setSelection({ kind: "none" });
        toast.show({ title: `${plural(ids.size, "row")} deleted`, action: { label: "Undo", onClick: undo } });
        return;
      }
      case "chart.line":
      case "chart.column":
      case "chart.area":
        commit((d) => ({ ...d, chart: { ...d.chart, type: id.slice(6) as ChartType } }));
        setSelection({ kind: "chart" });
        return;
      case "chart.legend":
        return commit((d) => ({ ...d, chart: { ...d.chart, legend: !d.chart.legend } }));
      case "chart.gridlines":
        return commit((d) => ({ ...d, chart: { ...d.chart, gridlines: !d.chart.gridlines } }));
      case "chart.benchmark":
        return commit((d) => ({ ...d, chart: { ...d.chart, benchmark: !d.chart.benchmark } }));
      case "chart.palette":
        return commit((d) => ({ ...d, chart: { ...d.chart, palette: option as Palette } }));
      case "edit.sum": {
        const col = numericCol!;
        const values = doc.rows.map((r) => rawValue(doc, r, col) as number);
        const label = COLUMNS.find((c) => c.key === col)!.label;
        const total = col === "mv" ? usdCompact.format(doc.rows.reduce((s, r) => s + marketValueUsd(r), 0)) : new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 }).format(values.reduce((a, b) => a + b, 0));
        toast.show({ title: `Sum of ${label}: ${total}`, description: col === "mv" ? "Converted to USD." : undefined });
        return;
      }
      default: {
        const label = [...STANDARD_TABS, COLUMN_TAB, ROWS_TAB, ...CHART_TABS].flatMap((t) => t.groups.flatMap((g) => g.commands)).find((c) => c.id === id)?.label ?? id;
        toast.show({ title: label, description: "Shown for layout only — not wired in this prototype." });
      }
    }
  };

  /* Shortcuts the tooltips promise: ⌘B/I/U, ⌘Z / ⇧⌘Z, and A / F / ⌫ / Esc on rows. */
  const runRef = useRef(onRun);
  useEffect(() => {
    runRef.current = onRun;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, [contenteditable]")) return;
      const mod = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();
      if (mod && k === "z") {
        e.preventDefault();
        return e.shiftKey ? redo() : undo();
      }
      if (mod && k === "y") {
        e.preventDefault();
        return redo();
      }
      if (mod && (k === "b" || k === "i" || k === "u")) {
        e.preventDefault();
        return runRef.current(k === "b" ? "font.bold" : k === "i" ? "font.italic" : "font.underline");
      }
      if (e.altKey || mod) return;
      if (e.key === "Escape" && !document.querySelector('[role="menu"]')) return setSelection({ kind: "none" });
      if (selection.kind !== "rows") return;
      if (k === "a") runRef.current("rows.approve");
      else if (k === "f") runRef.current("rows.flag");
      else if (e.key === "Backspace" || e.key === "Delete") runRef.current("rows.delete");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, selection.kind]);

  /* ---------------------------------------------------------------- */
  /* Formula bar + status bar text                                      */
  /* ---------------------------------------------------------------- */

  const formula = (() => {
    if (selection.kind === "cell") {
      const r = doc.rows.find((x) => x.id === selection.rowId);
      if (!r) return "";
      if (selection.col === "mv") return `=C${refRow(selection.rowId)}*D${refRow(selection.rowId)}`;
      if (selection.col === "weight") return `=E${refRow(selection.rowId)}/SUM(E:E)   (in USD)`;
      return String(rawValue(doc, r, selection.col));
    }
    if (selection.kind === "chart") return "=SERIES(\"Portfolio\", Months, NAV)";
    return "";
  })();
  function refRow(id: string) {
    return cellRef(doc, { kind: "cell", rowId: id, col: "instrument" }).slice(1);
  }

  const summary = (() => {
    if (selection.kind === "rows" && selRows.length)
      return [`Count ${selRows.length}`, `Market value ${usdCompact.format(selRows.reduce((s, r) => s + marketValueUsd(r), 0))}`];
    if (selection.kind === "column" && numericCol) {
      const vals = doc.rows.map((r) => rawValue(doc, r, numericCol) as number);
      const avg = vals.reduce((a, b) => a + b, 0) / (vals.length || 1);
      const avgText = numericCol === "weight" ? `${(avg * 100).toFixed(1)}%` : new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 }).format(avg);
      return [`Count ${vals.length}`, `Average ${avgText}`];
    }
    if (selection.kind === "cell") {
      const r = doc.rows.find((x) => x.id === selection.rowId);
      return r ? [formatValue(doc, r, selection.col)] : [];
    }
    return [];
  })();

  const selectionLabel = { none: "Ready", cell: "Cell", column: "Column", rows: "Rows", chart: "Chart" }[selection.kind];

  return (
    <div className="flex h-screen flex-col bg-neutral-50">
      {/* pl-36 clears the app's fixed "Home" pill. */}
      <header className="flex shrink-0 items-end justify-between gap-4 border-b border-neutral-200 bg-white py-4 pr-6 pl-36">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold tracking-widest text-neutral-500 uppercase">Investment services · UI patterns</div>
          <h1 className="mt-0.5 text-xl font-semibold tracking-tight text-neutral-900">Ribbon contextual bar</h1>
          <p className="mt-0.5 text-xs text-neutral-500">
            Select a cell, a column letter, row numbers or the chart. The ribbon adds the tools for what you picked. Press <Kbd>Alt</Kbd> for key tips, <Kbd>⌘K</Kbd> to search.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700">
            <input type="checkbox" checked={autoFocus} onChange={(e) => setAutoFocus(e.target.checked)} className="h-3.5 w-3.5 accent-neutral-900" />
            Jump to contextual tab
          </label>
          <button type="button" onClick={() => setShowNotes((s) => !s)} aria-pressed={showNotes} className={button.secondary}>
            {showNotes ? "Hide notes" : "Show notes"}
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* App window */}
        <div className="m-4 flex min-w-0 flex-1 flex-col border border-neutral-200 bg-white shadow-sm">
          <Ribbon
            tabs={tabs}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            mode={mode}
            onModeChange={setMode}
            getState={getState}
            onRun={onRun}
            freshContexts={fresh}
            leading={
              <>
                <QatButton label="Undo (⌘Z)" disabled={!hist.past.length} onClick={undo}>
                  <Undo2 className="h-3.5 w-3.5" />
                </QatButton>
                <QatButton label="Redo (⇧⌘Z)" disabled={!hist.future.length} onClick={redo}>
                  <Redo2 className="h-3.5 w-3.5" />
                </QatButton>
              </>
            }
          />

          {/* Formula bar */}
          <div className="flex h-7 shrink-0 items-center border-b border-neutral-200 text-xs">
            <div className="flex h-full w-24 items-center border-r border-neutral-200 px-2 font-mono text-[11px] text-neutral-700">{cellRef(doc, selection)}</div>
            <div className="flex h-full items-center border-r border-neutral-200 px-2 font-serif text-[12px] text-neutral-400 italic">fx</div>
            <div className="min-w-0 flex-1 truncate px-2 font-mono text-[11px] text-neutral-800">{formula}</div>
          </div>

          {/* Sheet */}
          <div className="relative min-h-0 flex-1">
            <div className="absolute inset-0 overflow-auto pb-24">
              <Sheet doc={doc} selection={selection} onSelect={setSelection} />
            </div>
            {selection.kind === "rows" && selRows.length > 0 && (
              <SelectionBar count={selRows.length} onClear={() => setSelection({ kind: "none" })} onRun={onRun} />
            )}
          </div>

          {/* Status bar */}
          <div className="flex h-7 shrink-0 items-center border-t border-neutral-200 bg-neutral-50 text-[11px] text-neutral-600">
            <div className="flex h-full items-stretch">
              <span className="flex items-center border-r border-neutral-200 bg-white px-3 font-medium text-neutral-900">Positions</span>
              <span className="flex items-center border-r border-neutral-200 px-3 text-neutral-500">Cash</span>
              <span className="flex items-center border-r border-neutral-200 px-3 text-neutral-500">FX</span>
            </div>
            <span className="ml-3">{selectionLabel}</span>
            <span className="ml-auto flex items-center gap-4 pr-3 tabular-nums">
              {summary.map((s) => (
                <span key={s}>{s}</span>
              ))}
              <span className="text-neutral-400">{doc.view.zoom}%</span>
            </span>
          </div>
        </div>

        {showNotes && <Notes />}
      </div>
    </div>
  );
}

/* Linear's bulk-action bar: the four commands people use most on a
 * selection, next to the selection, with their single-key shortcuts. */
function SelectionBar({ count, onClear, onRun }: { count: number; onClear: () => void; onRun: (id: string, option?: string) => void }) {
  const item = "inline-flex h-7 items-center gap-1.5 px-2 text-xs text-neutral-200 hover:bg-white/10 hover:text-white " + focus;
  const key = "ml-1 border border-white/15 px-1 font-mono text-[10px] text-neutral-400";
  return (
    <div role="toolbar" aria-label="Selected rows" className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 bg-neutral-900 p-1 shadow-xl">
      <span className="flex items-center gap-1.5 border border-white/15 px-2 py-1 text-xs text-white tabular-nums">
        {count} selected
        <button type="button" onClick={onClear} aria-label="Clear selection (Esc)" className={cx("text-neutral-400 hover:text-white", focus)}>
          <X className="h-3 w-3" />
        </button>
      </span>
      <span className="mx-1 h-4 w-px bg-white/15" />
      <button type="button" className={item} onClick={() => onRun("rows.approve")}>
        <Check className="h-3.5 w-3.5" /> Approve <kbd className={key}>A</kbd>
      </button>
      <button type="button" className={item} onClick={() => onRun("rows.flag")}>
        <Flag className="h-3.5 w-3.5" /> Flag <kbd className={key}>F</kbd>
      </button>
      <button type="button" className={item} onClick={() => onRun("rows.assign", "M. Doyle")}>
        <UserPlus className="h-3.5 w-3.5" /> Assign to me
      </button>
      <button type="button" className={cx(item, "hover:text-red-300")} onClick={() => onRun("rows.delete")}>
        <Trash2 className="h-3.5 w-3.5" /> Delete <kbd className={key}>⌫</kbd>
      </button>
    </div>
  );
}

function QatButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={cx("grid h-7 w-7 place-items-center text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-30 disabled:hover:bg-transparent", focus)}>
      {children}
    </button>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="border border-neutral-300 bg-neutral-50 px-1 font-mono text-[10px] text-neutral-700">{children}</kbd>;
}

function Notes() {
  const notes: Array<[string, string]> = [
    ["Context gets colour, nothing else does", "The ribbon is grey. Amber means a column is selected, violet means rows, sky means the chart. Colour carries one meaning, so it reads instantly."],
    ["Contextual tabs are easy to miss", "This is the ribbon's best-known weakness: the new tab appears off to the right, away from your eye. Here it pulses once. Rows also get a floating bar next to the selection, Linear-style."],
    ["Why not jump to the tab automatically?", "Jumping moves every button under the pointer. Someone reaching for Bold lands on Approve. It is a setting (top right) so you can feel the difference."],
    ["Disabled says why", "A greyed-out button's tooltip tells you what to select. A disabled control with no reason is a dead end."],
    ["One command, one id", "Sort sits on Home, Data and Column. All three are the same command, so they always agree. In Figma terms: one main component, several instances."],
    ["Folding, not scrolling", "Make the window narrow. Groups fold into one button, least important first. Font and Sort fold last."],
    ["Three densities", "Classic for learning, Simplified once you know where things are, Tabs only (Ctrl+F1 or double-click a tab) when the data matters more than the tools."],
  ];
  return (
    <aside className="my-4 mr-4 w-72 shrink-0 overflow-y-auto border border-neutral-200 bg-white p-4">
      <div className="text-[10px] font-semibold tracking-widest text-neutral-500 uppercase">Design notes</div>
      <ol className="mt-3 space-y-3">
        {notes.map(([t, body], i) => (
          <li key={t} className="text-xs">
            <div className="font-semibold text-neutral-900">
              {i + 1}. {t}
            </div>
            <p className="mt-0.5 leading-relaxed text-neutral-600">{body}</p>
          </li>
        ))}
      </ol>
      <div className="mt-4 border-t border-neutral-100 pt-3 text-[11px] leading-relaxed text-neutral-500">
        Try: click column <b>E</b>, then rows <b>2–4</b> (shift-click), then the chart. Press <Kbd>Alt</Kbd>, then <Kbd>H</Kbd>, then a letter.
      </div>
    </aside>
  );
}
