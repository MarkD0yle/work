/* Keel — workbook navigation, an alternative to the tab strip.
 *
 * Modelled on Excel: a security is a workbook and its screens are the sheets.
 * - WorkbookBar (top): the name of what you are in. Click it to switch.
 * - SheetBar (bottom of each pane): the screens of that pane's security. */

import clsx from "clsx";
import { ChevronDown, GitCompareArrows, Rows2, Search, X } from "lucide-react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { TRANSACTIONS } from "./data";
import { KIND_ICON } from "./tokens";
import type { Tab, ViewKind } from "./types";
import { Kbd } from "./ui";
import type { Dispatch, WorkspaceState } from "./useWorkspace";

const SHEETS: { kind: ViewKind; title: string }[] = [
  { kind: "detail", title: "Detail Analysis" },
  { kind: "history", title: "Transaction History" },
  { kind: "smf", title: "Security Master" },
];

const issuerOf = (secId?: string) => TRANSACTIONS.find((t) => t.secId === secId)?.issuer;

type Book = { key: string; name: string; detail?: string; kind: ViewKind; tabs: Tab[] };

const bookKey = (t: Tab) => t.secId ?? t.id;

/** Open items, most recently used first. Screens of one security share an
 *  entry, and each entry's tabs are most recent first too. */
function booksOf(state: WorkspaceState): Book[] {
  const rank = (t: Tab) => {
    const i = state.mru.indexOf(t.id);
    return i < 0 ? state.mru.length : i;
  };
  const books = new Map<string, Book>();
  for (const t of [...state.tabs].sort((a, b) => rank(a) - rank(b))) {
    const key = bookKey(t);
    const book = books.get(key);
    if (book) book.tabs.push(t);
    else books.set(key, { key, name: t.secId ?? (t.kind === "start" ? "Start page" : t.title), detail: issuerOf(t.secId), kind: t.kind, tabs: [t] });
  }
  return [...books.values()];
}

export function WorkbookBar({
  state, dispatch, focused, splitVisible, onQuickFind, selectedSecIds, onCompare,
}: {
  state: WorkspaceState;
  dispatch: Dispatch;
  focused?: Tab;
  splitVisible: boolean;
  onQuickFind: () => void;
  /** Distinct securities among the rows ticked in the grid. */
  selectedSecIds: string[];
  onCompare: (secIds: string[]) => void;
}) {
  const [panel, setPanel] = useState<"switch" | "split" | "compare" | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const close = () => setPanel(null);

  const books = booksOf(state);
  const current = books.find((b) => focused && b.key === bookKey(focused));

  // Two to four ticked securities compare straight away. Otherwise start from
  // the one on screen (or the one ticked) and ask for a second.
  const startFrom = focused?.secId ?? (selectedSecIds.length === 1 ? selectedSecIds[0] : undefined);
  const ready = !focused?.secId && selectedSecIds.length >= 2 && selectedSecIds.length <= 4;

  return (
    <div ref={bar} className="relative z-40 flex h-10 shrink-0 items-center gap-1 border-b border-neutral-200 bg-white px-2">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={panel === "switch"}
        title="Switch to another open item"
        onClick={() => setPanel((p) => (p === "switch" ? null : "switch"))}
        className={clsx(
          "flex h-7 min-w-0 items-center gap-2 px-2 text-[13px] hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-keel",
          panel === "switch" && "bg-neutral-100",
        )}
      >
        <span className="shrink-0 font-semibold text-neutral-900">{current?.name ?? "Nothing open"}</span>
        {current?.detail && <span className="truncate text-neutral-500">{current.detail}</span>}
        <ChevronDown size={14} className="shrink-0 text-neutral-500" />
      </button>

      <div className="ml-auto flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          disabled={!ready && !startFrom}
          title={ready || startFrom ? "Compare securities" : "Open a security, or tick rows for two to four securities"}
          onClick={() => {
            if (!ready) return setPanel((p) => (p === "compare" ? null : "compare"));
            close();
            onCompare(selectedSecIds);
          }}
          className={clsx(
            "flex h-7 items-center gap-1.5 px-2 text-[12px] font-medium disabled:opacity-40",
            panel === "compare" ? "bg-neutral-200/80 text-neutral-900" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
          )}
        >
          <GitCompareArrows size={14} />
          Compare
        </button>
        <button
          type="button"
          disabled={!splitVisible && !focused}
          aria-pressed={splitVisible}
          onClick={() => {
            if (!splitVisible) return setPanel((p) => (p === "split" ? null : "split"));
            close();
            dispatch({ type: "unsplit" });
          }}
          className={clsx(
            "flex h-7 items-center gap-1.5 px-2 text-[12px] font-medium disabled:opacity-40",
            splitVisible || panel === "split" ? "bg-neutral-200/80 text-neutral-900" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
          )}
        >
          <Rows2 size={14} />
          {splitVisible ? "Close split" : "Split view"}
        </button>
      </div>

      {panel === "switch" && (
        <BookPanel
          label="Switch to"
          side="left"
          anchor={bar}
          onClose={close}
          rows={books.map((b) => ({
            key: b.key,
            name: b.name,
            detail: b.detail,
            kind: b.kind,
            current: b === current,
            onPick: () => b !== current && dispatch({ type: "activate", id: b.tabs[0].id }),
            onRemove: () => dispatch({ type: "closeMany", ids: b.tabs.map((t) => t.id) }),
          }))}
          onQuickFind={onQuickFind}
        />
      )}
      {panel === "compare" && startFrom && (
        <BookPanel
          label={`Compare ${startFrom} with`}
          side="right"
          anchor={bar}
          onClose={close}
          rows={[...new Set(TRANSACTIONS.map((t) => t.secId))]
            .filter((s) => s !== startFrom)
            .map((s) => ({ key: s, name: s, detail: issuerOf(s), kind: "detail", onPick: () => onCompare([startFrom, s]) }))}
        />
      )}
      {panel === "split" && focused && (
        <BookPanel
          label="Show beside"
          side="right"
          anchor={bar}
          onClose={close}
          rows={[
            // The other screens of this security first, then everything else open.
            ...(focused.secId
              ? SHEETS.filter((s) => s.kind !== focused.kind).map((s) => ({
                  key: s.kind,
                  name: s.title,
                  detail: focused.secId,
                  kind: s.kind,
                  onPick: () => dispatch({ type: "splitSheet", fromId: focused.id, ...s }),
                }))
              : []),
            ...books
              .filter((b) => b !== current)
              .map((b) => ({
                key: b.key,
                name: b.name,
                detail: b.detail,
                kind: b.kind,
                onPick: () => dispatch({ type: "split", id: focused.id, partnerId: b.tabs[0].id, dir: "col" }),
              })),
          ]}
        />
      )}
    </div>
  );
}

type PanelRow = {
  key: string;
  name: string;
  detail?: string;
  kind: ViewKind;
  current?: boolean;
  onPick: () => void;
  onRemove?: () => void;
};

export function BookPanel({
  label, rows, side, anchor, onClose, onQuickFind,
}: {
  label: string;
  rows: PanelRow[];
  side: "left" | "right";
  /** Clicks inside the bar are left to its own buttons. */
  anchor: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onQuickFind?: () => void;
}) {
  const [q, setQ] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const shown = rows.filter((r) => `${r.name} ${r.detail ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()));

  useEffect(() => {
    const down = (e: MouseEvent) => {
      if (!anchor.current?.contains(e.target as Node)) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("mousedown", down);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("mousedown", down);
      window.removeEventListener("keydown", key);
    };
  }, [onClose, anchor]);

  const pick = (r?: PanelRow) => {
    if (!r) return;
    r.onPick();
    onClose();
  };

  return (
    <div
      ref={root}
      role="dialog"
      aria-label={label}
      className={clsx("absolute top-full z-50 w-80 max-w-[calc(100%-16px)] border border-neutral-200 bg-white shadow-xl shadow-black/10", side === "left" ? "left-2" : "right-2")}
      onKeyDown={(e) => {
        if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
        e.preventDefault();
        const els = [...(root.current?.querySelectorAll<HTMLElement>("[data-stop]") ?? [])];
        const i = els.indexOf(document.activeElement as HTMLElement);
        els[(i + (e.key === "ArrowDown" ? 1 : els.length - 1)) % els.length]?.focus();
      }}
    >
      <label className="flex h-9 items-center gap-2 border-b border-neutral-100 px-3">
        <Search size={14} className="text-neutral-400" />
        <input
          autoFocus
          data-stop
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && pick(shown.find((r) => !r.current) ?? shown[0])}
          placeholder={label}
          aria-label={label}
          className="h-full min-w-0 flex-1 text-[13px] outline-none placeholder:text-neutral-400"
        />
      </label>
      <ul className="max-h-[320px] overflow-y-auto py-1">
        {shown.map((r) => {
          const Icon = KIND_ICON[r.kind];
          return (
            <li key={r.key} className={clsx("group/row flex h-8 items-center hover:bg-neutral-100", r.current && "bg-neutral-200/70")}>
              <button
                type="button"
                data-stop
                aria-current={r.current || undefined}
                onClick={() => pick(r)}
                className="flex h-full min-w-0 flex-1 items-center gap-2.5 px-3 text-left text-[13px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-keel"
              >
                <Icon size={14} className="shrink-0 text-neutral-400" />
                <span className="shrink-0 font-medium text-neutral-900">{r.name}</span>
                {r.detail && <span className="truncate text-neutral-500">{r.detail}</span>}
              </button>
              {r.onRemove && (
                <button
                  type="button"
                  aria-label={`Close ${r.name}`}
                  onClick={r.onRemove}
                  className="mr-1.5 flex h-6 w-6 shrink-0 items-center justify-center text-neutral-500 opacity-0 group-hover/row:opacity-100 hover:bg-neutral-200 hover:text-neutral-900 focus-visible:opacity-100"
                >
                  <X size={13} />
                </button>
              )}
            </li>
          );
        })}
        {shown.length === 0 && <li className="px-3 py-3 text-[13px] text-neutral-500">{q ? `Nothing matches “${q}”.` : "Nothing else is open."}</li>}
      </ul>
      {onQuickFind && (
        <button
          type="button"
          data-stop
          onClick={() => {
            onClose();
            onQuickFind();
          }}
          className="flex h-9 w-full items-center gap-1 border-t border-neutral-100 px-3 text-left text-[13px] text-neutral-600 hover:bg-neutral-50"
        >
          <span className="flex-1">Open something else</span>
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </button>
      )}
    </div>
  );
}

/** Sheet tabs. Only securities have more than one screen, so grids get none. */
export function SheetBar({ tab, dispatch }: { tab: Tab; dispatch: Dispatch }) {
  if (!tab.secId) return null;
  return (
    <nav aria-label={`${tab.secId} screens`} className="flex h-9 shrink-0 items-stretch overflow-x-auto border-t border-neutral-200 bg-neutral-50 px-2">
      {SHEETS.map((s) => {
        const on = s.kind === tab.kind;
        return (
          <button
            key={s.kind}
            type="button"
            aria-current={on ? "page" : undefined}
            onClick={() => !on && dispatch({ type: "sheet", fromId: tab.id, ...s })}
            className={clsx(
              "shrink-0 border-x px-4 text-[13px] whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-keel",
              on
                ? "-mt-px border-neutral-200 border-b-2 border-b-keel bg-white font-medium text-neutral-900"
                : "border-transparent text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
            )}
          >
            {s.title}
          </button>
        );
      })}
    </nav>
  );
}
