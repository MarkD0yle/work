/* Keel — sidebar, modelled on Linear's.
 *
 * - Sits on the grey canvas with no border, so the white work panel is the
 *   only framed surface.
 * - Workspace name at the top, with search and new-tab beside it.
 * - One scrolling list: a "Waiting to post" inbox row, then Favourites,
 *   My views, Shared and System. Each section header collapses.
 * - The active view is a soft grey row, not a coloured one. Colour is kept
 *   for state.
 * - Collapses to a narrow rail. */

import clsx from "clsx";
import { ChevronDown, Inbox, Moon, Sun, SunMoon, PanelLeftClose, PanelLeftOpen, Search, SquarePen, Star, Table2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { THEMES, type ThemeMode } from "./theme";
import { FAVOURITES, GRID_GROUPS, SHARED_GRIDS, SYSTEM_GRIDS, type GridGroup } from "./data";

const OPEN_HEIGHT_KEY = "keel.openHeight";
/** Room for eight tabs and the heading. */
const OPEN_HEIGHT = 264;

type OpenGrid = (name: string, opts?: { inSplit?: boolean }) => void;

export function Sidebar({
  collapsed,
  onToggle,
  activeGrid,
  waiting,
  onOpenGrid,
  onQuickFind,
  onNewTab,
  openTabs,
  spaces,
  posted,
  total,
  theme,
  onTheme,
}: {
  collapsed: boolean;
  onToggle: () => void;
  activeGrid?: string;
  waiting: number;
  onOpenGrid: OpenGrid;
  onQuickFind: () => void;
  onNewTab: () => void;
  /** Today's close: transactions posted, out of those not deleted. */
  posted: number;
  total: number;
  theme: ThemeMode;
  onTheme: (t: ThemeMode) => void;
  /** Vertical tabs: the open screens, listed here in place of the tab strip. */
  openTabs?: (rail: boolean) => ReactNode;
  /** Spaces: the switcher, pinned views and temporary tabs take over the list. */
  spaces?: { top: ReactNode; pinned: ReactNode; temporary: ReactNode; footer: ReactNode; rail: ReactNode };
}) {
  const [closed, setClosed] = useState<Record<string, boolean>>({ shared: true, system: true, all: true });
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ daily: true });
  const toggle = (id: string) => setClosed((c) => ({ ...c, [id]: !c[id] }));

  /* Vertical tabs: the Open list keeps one height, so the views below it do not
   * move as tabs open and close. Drag its lower edge to change it. */
  const [openHeight, setOpenHeightRaw] = useState(() => Number(localStorage.getItem(OPEN_HEIGHT_KEY)) || OPEN_HEIGHT);
  const setOpenHeight = (h: number) => {
    const v = Math.round(Math.min(window.innerHeight * 0.6, Math.max(96, h)));
    setOpenHeightRaw(v);
    localStorage.setItem(OPEN_HEIGHT_KEY, String(v));
  };
  const startResize = (e: React.PointerEvent) => {
    e.preventDefault();
    const from = e.clientY - openHeight;
    const move = (ev: PointerEvent) => setOpenHeight(ev.clientY - from);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  if (collapsed) {
    return (
      <nav aria-label="Views" className="flex w-12 shrink-0 flex-col items-center gap-0.5 pt-16">
        <IconBtn label="Show sidebar" onClick={onToggle}><PanelLeftOpen size={15} /></IconBtn>
        <IconBtn label="Quick find" onClick={onQuickFind}><Search size={15} /></IconBtn>
        {(spaces || openTabs) && <div className="my-1 flex min-h-0 w-full flex-col items-center border-y border-neutral-200 py-1">{spaces ? spaces.rail : openTabs?.(true)}</div>}
        <IconBtn label="Waiting to post" onClick={() => onOpenGrid("Trade blotter")}><Inbox size={15} /></IconBtn>
        {FAVOURITES.map((f) => (
          <IconBtn key={f} label={f} onClick={() => onOpenGrid(f)}><Star size={15} /></IconBtn>
        ))}
      </nav>
    );
  }

  const groupList = (groups: GridGroup[]) =>
    groups.map((g) => {
      const open = openGroups[g.id] ?? false;
      return (
        <div key={g.id}>
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpenGroups((o) => ({ ...o, [g.id]: !open }))}
            className="flex h-7 w-full items-center gap-2 px-2 text-left text-[13px] text-neutral-700 hover:bg-neutral-200/60"
          >
            <span className="h-2 w-2 shrink-0 bg-neutral-400" />
            <span className="flex-1 truncate font-medium">{g.name}</span>
            {g.items.length > 0 && (
              <ChevronDown size={12} className={clsx("text-neutral-400 transition-transform", !open && "-rotate-90")} />
            )}
          </button>
          {open && g.items.map((item) => <Item key={item} name={item} nested active={activeGrid === item} onOpenGrid={onOpenGrid} />)}
        </div>
      );
    });

  return (
    <nav aria-label="Views" className="flex w-60 shrink-0 flex-col pt-16">
      {/* Workspace */}
      <div className="flex h-9 items-center gap-2 px-3">
        <KeelMark />
        <span className="flex-1 truncate font-display text-[22px] leading-none text-neutral-950">Keel</span>
        <IconBtn label="Quick find (Ctrl K)" onClick={onQuickFind}><Search size={14} /></IconBtn>
        <IconBtn label="New tab" onClick={onNewTab}><SquarePen size={14} /></IconBtn>
        <IconBtn label="Hide sidebar" onClick={onToggle}><PanelLeftClose size={14} /></IconBtn>
      </div>

      {/* Today's close, always in view. */}
      <button
        type="button"
        onClick={() => onOpenGrid("Trade blotter")}
        title="Open the trade blotter"
        className="mx-3 mt-2 mb-1 block border border-neutral-200 bg-white px-2.5 pt-2 pb-2.5 text-left hover:border-neutral-300"
      >
        <span className="flex items-baseline justify-between">
          <span className="k-eyebrow">{waiting ? "Close in progress" : "Books closed"}</span>
          <span className="k-num text-[11px] text-neutral-500">
            <span className="text-neutral-950">{posted}</span> / {total}
          </span>
        </span>
        <span className="mt-2 flex h-1 bg-neutral-200">
          <span style={{ width: `${total ? (posted / total) * 100 : 0}%` }} className="bg-keel transition-[width] duration-500" />
          {waiting > 0 && <span style={{ width: `${(waiting / total) * 100}%` }} className="bg-amber-500 transition-[width] duration-500" />}
        </span>
      </button>

      {spaces?.top}
      {openTabs && !spaces && (
        <>
          <div style={{ height: openHeight }} className="flex shrink-0 flex-col px-2 pt-1">{openTabs(false)}</div>
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="horizontal"
            aria-label="Resize the open tabs list"
            aria-valuenow={openHeight}
            title="Drag to resize. Double-click to reset"
            onPointerDown={startResize}
            onDoubleClick={() => setOpenHeight(OPEN_HEIGHT)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
              e.preventDefault();
              setOpenHeight(openHeight + (e.key === "ArrowDown" ? 28 : -28));
            }}
            className="group flex h-[9px] shrink-0 cursor-row-resize items-center px-2 outline-none"
          >
            <span className="h-px w-full bg-neutral-200 group-hover:h-0.5 group-hover:bg-keel group-focus-visible:h-0.5 group-focus-visible:bg-keel" />
          </div>
        </>
      )}

      <div className="flex-1 overflow-y-auto px-2 pt-2 pb-3">
        <button
          type="button"
          onClick={() => onOpenGrid("Trade blotter")}
          className="flex h-7 w-full items-center gap-2 px-2 text-left text-[13px] text-neutral-700 hover:bg-neutral-200/60"
        >
          <Inbox size={14} className="text-neutral-500" />
          <span className="flex-1 font-medium">Waiting to post</span>
          {waiting > 0 && <span className="k-num bg-amber-500 px-1.5 text-[11px] leading-4 font-medium text-[#1a1203]">{waiting}</span>}
        </button>

        {spaces ? (
          <>
            {spaces.pinned}
            {/* Everything else stays reachable, folded away. */}
            <Section label="All views" closed={closed.all} onToggle={() => toggle("all")}>
              <div className="pl-2">
                <Section label="My views" closed={closed.mine} onToggle={() => toggle("mine")}>{groupList(GRID_GROUPS)}</Section>
                <Section label="Shared" closed={closed.shared} onToggle={() => toggle("shared")}>{groupList(SHARED_GRIDS)}</Section>
                <Section label="System" closed={closed.system} onToggle={() => toggle("system")}>{groupList(SYSTEM_GRIDS)}</Section>
              </div>
            </Section>
            <div className="mt-4 border-t border-neutral-200 pt-2">{spaces.temporary}</div>
          </>
        ) : (
          <>
            <Section label="Favourites" closed={closed.fav} onToggle={() => toggle("fav")}>
              {FAVOURITES.map((f) => (
                <Item key={f} name={f} icon={<Star size={13} />} active={activeGrid === f} onOpenGrid={onOpenGrid} />
              ))}
            </Section>
            <Section label="My views" closed={closed.mine} onToggle={() => toggle("mine")}>{groupList(GRID_GROUPS)}</Section>
            <Section label="Shared" closed={closed.shared} onToggle={() => toggle("shared")}>{groupList(SHARED_GRIDS)}</Section>
            <Section label="System" closed={closed.system} onToggle={() => toggle("system")}>{groupList(SYSTEM_GRIDS)}</Section>
          </>
        )}
      </div>

      {spaces?.footer}
      <div className="flex items-center gap-2 py-2 pr-2 pl-4 text-[11.5px] text-neutral-500">
        <span className="h-1.5 w-1.5 shrink-0 bg-keel" />
        <span className="flex-1 truncate">Demo ledger · 10 Dec 2026</span>
        <div role="radiogroup" aria-label="Theme" className="flex border border-neutral-200">
          {THEMES.map((t) => {
            const Icon = t.value === "day" ? SunMoon : t.value === "night" ? Moon : Sun;
            return (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={theme === t.value}
                aria-label={`${t.label} theme`}
                title={`${t.label}: ${t.hint}`}
                onClick={() => onTheme(t.value)}
                className={clsx("flex h-6 w-6 items-center justify-center focus-visible:outline-2 focus-visible:outline-keel", theme === t.value ? "bg-neutral-200 text-neutral-950" : "hover:bg-neutral-100 hover:text-neutral-900")}
              >
                <Icon size={13} />
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

/* The mark: a hull seen end on, with its keel below the waterline. */
function KeelMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden className="shrink-0">
      <rect width="22" height="22" className="fill-keel" />
      <path d="M4 7h14c-.6 3.4-3.2 5.6-7 5.6S4.600 10.400 4 7Z" fill="var(--k-on-accent)" />
      <path d="M10.200 12.600h1.600V18l-1.600-1.400Z" fill="var(--k-on-accent)" />
    </svg>
  );
}

function Section({ label, closed, onToggle, children }: { label: string; closed?: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <div className="mt-4">
      <button
        type="button"
        aria-expanded={!closed}
        onClick={onToggle}
        className="flex h-6 items-center gap-1 px-2 text-[12px] font-medium text-neutral-500 hover:text-neutral-800"
      >
        {label}
        <ChevronDown size={11} className={clsx("transition-transform", closed && "-rotate-90")} />
      </button>
      {!closed && <div className="mt-0.5">{children}</div>}
    </div>
  );
}

function Item({ name, icon, nested, active, onOpenGrid }: { name: string; icon?: ReactNode; nested?: boolean; active: boolean; onOpenGrid: OpenGrid }) {
  return (
    <button
      type="button"
      title="Shift-click to open in split view"
      onClick={(e) => onOpenGrid(name, { inSplit: e.shiftKey })}
      className={clsx(
        "flex h-7 w-full items-center gap-2 pr-2 text-left text-[13px]",
        nested ? "pl-6" : "pl-2",
        active ? "bg-neutral-200/80 font-medium text-neutral-900" : "text-neutral-700 hover:bg-neutral-200/60",
      )}
    >
      <span className="text-neutral-500">{icon ?? <Table2 size={13} />}</span>
      <span className="truncate">{name}</span>
    </button>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick?: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center text-neutral-500 hover:bg-neutral-200/70 hover:text-neutral-900"
    >
      {children}
    </button>
  );
}
