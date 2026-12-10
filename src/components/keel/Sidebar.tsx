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
import { ChevronDown, Inbox, PanelLeftClose, PanelLeftOpen, Search, SquarePen, Star, Table2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { FAVOURITES, GRID_GROUPS, SHARED_GRIDS, SYSTEM_GRIDS, type GridGroup } from "./data";

type OpenGrid = (name: string, opts?: { inSplit?: boolean }) => void;

export function Sidebar({
  collapsed,
  onToggle,
  activeGrid,
  waiting,
  onOpenGrid,
  onQuickFind,
  onNewTab,
}: {
  collapsed: boolean;
  onToggle: () => void;
  activeGrid?: string;
  waiting: number;
  onOpenGrid: OpenGrid;
  onQuickFind: () => void;
  onNewTab: () => void;
}) {
  const [closed, setClosed] = useState<Record<string, boolean>>({ shared: true, system: true });
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ daily: true });
  const toggle = (id: string) => setClosed((c) => ({ ...c, [id]: !c[id] }));

  if (collapsed) {
    return (
      <nav aria-label="Views" className="flex w-12 shrink-0 flex-col items-center gap-0.5 pt-16">
        <IconBtn label="Show sidebar" onClick={onToggle}><PanelLeftOpen size={15} /></IconBtn>
        <IconBtn label="Quick find" onClick={onQuickFind}><Search size={15} /></IconBtn>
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
        <span className="flex h-5 w-5 items-center justify-center bg-[#5e6ad2] text-[11px] font-semibold text-white">K</span>
        <span className="flex-1 truncate text-[13px] font-semibold text-neutral-900">Keel</span>
        <IconBtn label="Quick find (Ctrl K)" onClick={onQuickFind}><Search size={14} /></IconBtn>
        <IconBtn label="New tab" onClick={onNewTab}><SquarePen size={14} /></IconBtn>
        <IconBtn label="Hide sidebar" onClick={onToggle}><PanelLeftClose size={14} /></IconBtn>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pt-2 pb-3">
        <button
          type="button"
          onClick={() => onOpenGrid("Trade blotter")}
          className="flex h-7 w-full items-center gap-2 px-2 text-left text-[13px] text-neutral-700 hover:bg-neutral-200/60"
        >
          <Inbox size={14} className="text-neutral-500" />
          <span className="flex-1 font-medium">Waiting to post</span>
          {waiting > 0 && <span className="text-[11px] text-neutral-500 tabular-nums">{waiting}</span>}
        </button>

        <Section label="Favourites" closed={closed.fav} onToggle={() => toggle("fav")}>
          {FAVOURITES.map((f) => (
            <Item key={f} name={f} icon={<Star size={13} />} active={activeGrid === f} onOpenGrid={onOpenGrid} />
          ))}
        </Section>
        <Section label="My views" closed={closed.mine} onToggle={() => toggle("mine")}>{groupList(GRID_GROUPS)}</Section>
        <Section label="Shared" closed={closed.shared} onToggle={() => toggle("shared")}>{groupList(SHARED_GRIDS)}</Section>
        <Section label="System" closed={closed.system} onToggle={() => toggle("system")}>{groupList(SYSTEM_GRIDS)}</Section>
      </div>

      <div className="flex items-center gap-2 px-4 py-2.5 text-[11.5px] text-neutral-500">
        <span className="h-1.5 w-1.5 bg-emerald-500" />
        Demo ledger · As of 10 Dec 2026
      </div>
    </nav>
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
