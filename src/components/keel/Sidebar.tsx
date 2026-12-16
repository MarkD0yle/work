/* Keel — sidebar, modelled on Linear's.
 *
 * - Sits on the grey canvas with no border, so the white work panel is the
 *   only framed surface.
 * - Workspace name at the top, with search and new-tab beside it.
 * - One scrolling list: a "Waiting to post" inbox row, then Favourites,
 *   My grids, Shared and System. Each section header collapses.
 * - My grids holds the grids Keel ships with and the ones the user saved
 *   (Save ▾ on a grid), in folders. Saved ones can be deleted, with Undo.
 * - A screen layout the user saves (Screen layout button) is a folder in My
 *   grids too, after the grid folders, marked with its pane icon. Its name
 *   opens the layout; opened as a folder it lists its panes: the grid in each,
 *   by its name in My grids, with an icon marking which pane it fills. The
 *   layouts Keel ships with stay in the Screen layout button only.
 * - While a screen layout is on screen, a grid in it shows that pane icon in
 *   place of its table icon, so the sidebar shows where each grid is.
 * - The active view is a soft grey row, not a coloured one. Colour is kept
 *   for state.
 * - Collapses to a narrow rail. */

import clsx from "clsx";
import { ChevronDown, Inbox, Moon, Sun, SunMoon, PanelLeftClose, PanelLeftOpen, Search, SquarePen, Star, Table2, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { IconButton } from "./ui";
import { THEMES, type ThemeMode } from "./theme";
import { FAVOURITES, GRID_GROUPS, SHARED_GRIDS, SYSTEM_GRIDS, type GridGroup } from "./data";
import { FOLDERS, MY_FOLDER, useSaved, type SavedGrid } from "./gridStore";
import { savedPanes, savedRects, type LayoutNode, type SavedLayout, type SavedNode } from "./layout";
import { LayoutIcon } from "./LayoutPicker";

const OPEN_HEIGHT_KEY = "keel.openHeight";
/** Room for eight tabs and the heading. */
const OPEN_HEIGHT = 264;

type OpenGrid = (name: string, opts?: { inSplit?: boolean }) => void;
/** The screen layout on screen, and the pane each grid in it fills (by grid name). */
type Placed = { root: LayoutNode; panes: Record<string, string> };

export function Sidebar({
  collapsed,
  onToggle,
  activeGrid,
  placed,
  onApplyLayout,
  onDeleteGrid,
  onDeleteLayout,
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
  placed?: Placed;
  onApplyLayout: (root: SavedNode) => void;
  onDeleteGrid: (grid: SavedGrid) => void;
  onDeleteLayout: (layout: SavedLayout) => void;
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
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ daily: true, [MY_FOLDER]: true });
  const saved = useSaved();
  /* My grids: the folders Keel ships with, plus "Saved grids", each with the user's grids added. */
  const mine = saved.grids.filter((g) => !g.override);
  const myGroups: (GridGroup & { saved: SavedGrid[] })[] = FOLDERS.map((f) => ({
    id: f.id,
    name: f.name,
    items: GRID_GROUPS.find((g) => g.id === f.id)?.items ?? [],
    saved: mine.filter((g) => g.folder === f.id),
  })).filter((g) => g.items.length + g.saved.length > 0);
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
        <IconButton label="Show sidebar" onClick={onToggle}><PanelLeftOpen size={15} /></IconButton>
        <IconButton label="Quick find" onClick={onQuickFind}><Search size={15} /></IconButton>
        {(spaces || openTabs) && <div className="my-1 flex min-h-0 w-full flex-col items-center border-y border-neutral-200 py-1">{spaces ? spaces.rail : openTabs?.(true)}</div>}
        <IconButton label="Waiting to post" onClick={() => onOpenGrid("Trade blotter")}><Inbox size={15} /></IconButton>
        {FAVOURITES.map((f) => (
          <IconButton key={f} label={f} onClick={() => onOpenGrid(f)}><Star size={15} /></IconButton>
        ))}
      </nav>
    );
  }

  /* Screen layouts the user saved: folders in My grids, holding the grid in each pane. */
  const layoutFolders = saved.screenLayouts.map((l) => {
    const open = openGroups[`layout-${l.id}`] ?? false;
    return (
      <div key={l.id}>
        <div className="group/folder flex h-7 items-center hover:bg-neutral-200/60">
          <button
            type="button"
            title="Open this screen layout. Its panes are listed under it"
            onClick={() => onApplyLayout(l.root)}
            className="flex h-full min-w-0 flex-1 items-center gap-2 pl-2 text-left text-[13px] font-medium text-neutral-700"
          >
            <span className="text-neutral-500"><LayoutIcon shape={savedRects(l.root)} size={14} /></span>
            <span className="truncate">{l.name}</span>
          </button>
          <button
            type="button"
            aria-label={`Delete screen layout ${l.name}`}
            title="Delete screen layout"
            onClick={() => onDeleteLayout(l)}
            className="flex h-6 w-6 shrink-0 items-center justify-center text-neutral-500 opacity-0 group-hover/folder:opacity-100 hover:bg-neutral-300/60 hover:text-neutral-900 focus-visible:opacity-100"
          >
            <X size={12} />
          </button>
          <button
            type="button"
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} the grids in ${l.name}`}
            onClick={() => setOpenGroups((o) => ({ ...o, [`layout-${l.id}`]: !open }))}
            className="flex h-full w-7 items-center justify-center text-neutral-400 hover:text-neutral-800"
          >
            <ChevronDown size={12} className={clsx("transition-transform", !open && "-rotate-90")} />
          </button>
        </div>
        {open &&
          savedPanes(l.root).map((p, i) =>
            p?.kind === "grid" && p.grid ? (
              <Item key={i} name={p.grid} nested active={activeGrid === p.grid} icon={<LayoutIcon shape={savedRects(l.root)} paneIndex={i} size={13} />} iconTitle={`Pane ${i + 1} of ${l.name}`} onOpenGrid={onOpenGrid} />
            ) : (
              <div key={i} className="flex h-7 items-center gap-2 pr-2 pl-6 text-[13px] text-neutral-500">
                <LayoutIcon shape={savedRects(l.root)} paneIndex={i} size={13} />
                <span className="truncate">{p?.title ?? "Empty pane"}</span>
              </div>
            ),
          )}
      </div>
    );
  });

  const groupList = (groups: (GridGroup & { saved?: SavedGrid[] })[]) =>
    groups.map((g) => {
      const open = openGroups[g.id] ?? false;
      const count = g.items.length + (g.saved?.length ?? 0);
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
            {count > 0 && (
              <ChevronDown size={12} className={clsx("text-neutral-400 transition-transform", !open && "-rotate-90")} />
            )}
          </button>
          {open && g.items.map((item) => <Item key={item} name={item} nested active={activeGrid === item} placed={placed} onOpenGrid={onOpenGrid} />)}
          {open &&
            g.saved?.map((sg) => (
              <Item key={sg.id} name={sg.name} nested active={activeGrid === sg.name} placed={placed} onOpenGrid={onOpenGrid} onDelete={() => onDeleteGrid(sg)} />
            ))}
        </div>
      );
    });

  return (
    <nav aria-label="Views" className="flex w-60 shrink-0 flex-col pt-16">
      {/* Workspace */}
      <div className="flex h-9 items-center gap-2 px-3">
        <KeelMark />
        <span className="flex-1 truncate font-display text-[22px] leading-none text-neutral-950">Keel</span>
        <IconButton label="Quick find (Ctrl K)" onClick={onQuickFind}><Search size={14} /></IconButton>
        <IconButton label="New tab" onClick={onNewTab}><SquarePen size={14} /></IconButton>
        <IconButton label="Hide sidebar" onClick={onToggle}><PanelLeftClose size={14} /></IconButton>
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
                <Section label="My grids" closed={closed.mine} onToggle={() => toggle("mine")}>{groupList(myGroups)}{layoutFolders}</Section>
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
            <Section label="My grids" closed={closed.mine} onToggle={() => toggle("mine")}>{groupList(myGroups)}{layoutFolders}</Section>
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

function Item({
  name, icon, iconTitle, nested, active, placed, onOpenGrid, onDelete,
}: {
  name: string;
  icon?: ReactNode;
  iconTitle?: string;
  nested?: boolean;
  active: boolean;
  placed?: Placed;
  onOpenGrid: OpenGrid;
  /** A grid the user saved: offers Delete. */
  onDelete?: () => void;
}) {
  const pane = placed?.panes[name];
  return (
    <div className={clsx("group/item flex h-7 items-center", active ? "bg-neutral-200/80" : "hover:bg-neutral-200/60")}>
      <button
        type="button"
        title={pane ? "In the screen layout on screen, in the pane shown" : "Shift-click to open in split view"}
        onClick={(e) => onOpenGrid(name, { inSplit: e.shiftKey })}
        className={clsx("flex h-full min-w-0 flex-1 items-center gap-2 pr-2 text-left text-[13px]", nested ? "pl-6" : "pl-2", active ? "font-medium text-neutral-900" : "text-neutral-700")}
      >
        <span title={iconTitle} className={pane ? "text-keel" : "text-neutral-500"}>
          {pane && placed ? <LayoutIcon shape={placed.root} paneId={pane} size={13} /> : (icon ?? <Table2 size={13} />)}
        </span>
        <span className="truncate">{name}</span>
      </button>
      {onDelete && (
        <button
          type="button"
          aria-label={`Delete ${name} from My grids`}
          title="Delete from My grids"
          onClick={onDelete}
          className="mr-1 flex h-6 w-6 shrink-0 items-center justify-center text-neutral-500 opacity-0 group-hover/item:opacity-100 hover:bg-neutral-300/60 hover:text-neutral-900 focus-visible:opacity-100"
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
}
