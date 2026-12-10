/* Keel — the parts of a layout: pane headers, empty panes, dividers and the
 * drop targets shown while a tab is dragged. */

import clsx from "clsx";
import { ChevronDown, Link2, Link2Off, Maximize2, Minimize2, Search, X } from "lucide-react";
import { useRef, useState, type CSSProperties, type DragEvent, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { FAVOURITES, GRID_GROUPS, SHARED_GRIDS, SYSTEM_GRIDS, securityInfo, TRANSACTIONS } from "./data";
import { leaves, moveDivider, PANE_GAP as GAP, paneStyle, type Divider, type Pane, type Rect, type Zone } from "./layout";
import { SCREENS } from "./screens";
import { GROUP_MIME, KIND_ICON, TAB_MIME } from "./tokens";
import type { Tab, ViewKind } from "./types";
import { Button } from "./ui";
import type { Dispatch, WorkspaceState } from "./useWorkspace";
import { BookPanel } from "./Workbook";

/* ── What a pane can show ─────────────────────────────────────────── */

type Choice = { key: string; name: string; detail?: string; kind: ViewKind; current?: boolean; onPick: () => void };

const ALL_GRIDS = [...new Set([...FAVOURITES, ...[GRID_GROUPS, SHARED_GRIDS, SYSTEM_GRIDS].flatMap((gs) => gs.flatMap((g) => g.items))])];
const ALL_SECURITIES = [...new Set(TRANSACTIONS.map((t) => t.secId))];

/** Open tabs first, then every saved view that is not open yet. */
function choicesFor(pane: Pane, state: WorkspaceState, dispatch: Dispatch): Choice[] {
  const open = state.tabs.filter((t) => t.kind !== "start");
  return [
    ...open.map((t) => ({
      key: t.id,
      name: t.title,
      detail: t.secId ?? "Open",
      kind: t.kind,
      current: t.id === pane.tabId,
      onPick: () => dispatch({ type: "dock", tabId: t.id, paneId: pane.id, zone: "center" }),
    })),
    ...ALL_GRIDS.filter((g) => !open.some((t) => t.grid === g)).map((g) => ({
      key: g,
      name: g,
      kind: "grid" as const,
      onPick: () => dispatch({ type: "open", spec: { kind: "grid", grid: g, title: g, paneId: pane.id } }),
    })),
  ];
}

/* ── Pane header ──────────────────────────────────────────────────── */

export function PaneHeader({
  pane, tab, state, dispatch, focused, maximized, linkable, onDragChange,
}: {
  pane: Pane;
  tab?: Tab;
  state: WorkspaceState;
  dispatch: Dispatch;
  focused: boolean;
  maximized: boolean;
  /** Show the link toggle: the panes are sharing a security. */
  linkable: boolean;
  onDragChange: (d: "tab" | null) => void;
}) {
  const [panel, setPanel] = useState<"view" | "security" | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const Icon = tab && KIND_ICON[tab.kind];
  // A security's tab is named after the security, which the header shows anyway: name the screen.
  const name = !tab ? "Empty pane" : tab.title === tab.secId ? (SCREENS.find((x) => x.value === tab.kind)?.label ?? tab.title) : tab.title;
  const toggle = (p: "view" | "security") => setPanel((cur) => (cur === p ? null : p));

  return (
    <div
      ref={bar}
      draggable={!!tab && !panel}
      onDragStart={(e) => {
        if (!tab) return;
        e.dataTransfer.setData(TAB_MIME, tab.id);
        e.dataTransfer.effectAllowed = "move";
        onDragChange("tab");
      }}
      onDragEnd={() => onDragChange(null)}
      onDoubleClick={(e) => !(e.target as HTMLElement).closest("button, input") && dispatch({ type: "toggleMaximize", paneId: pane.id })}
      className={clsx(
        "relative z-40 flex h-8 shrink-0 items-center border-b border-neutral-200 pr-1 pl-1 text-[12.5px]",
        focused ? "bg-white" : "bg-neutral-50",
        tab && "cursor-grab active:cursor-grabbing",
      )}
    >
      <span className={clsx("absolute inset-x-0 top-0 h-0.5", focused ? "bg-keel" : "bg-transparent")} />
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={panel === "view"}
        title="Show something else here"
        onClick={() => toggle("view")}
        className="flex h-6 min-w-0 items-center gap-1.5 px-1.5 font-medium text-neutral-900 hover:bg-neutral-200/60 focus-visible:outline-2 focus-visible:outline-keel"
      >
        {Icon && <Icon size={13} className="shrink-0 text-neutral-500" />}
        <span className={clsx("truncate", !tab && "font-normal text-neutral-500")}>{name}</span>
        <ChevronDown size={12} className="shrink-0 text-neutral-500" />
      </button>
      {tab?.secId && (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-expanded={panel === "security"}
          title={`${securityInfo(tab.secId).issuer}. Click to change`}
          onClick={() => toggle("security")}
          className="flex h-6 shrink-0 items-center gap-1 px-1.5 font-mono text-[12px] text-neutral-700 hover:bg-neutral-200/60 focus-visible:outline-2 focus-visible:outline-keel"
        >
          {tab.secId}
          <ChevronDown size={12} className="text-neutral-500" />
        </button>
      )}

      <div className="ml-auto flex shrink-0 items-center">
        {linkable && tab?.secId && (
          <PaneButton
            label={pane.unlinked ? "Follow the security you click" : "Linked to the security you click. Click to keep this one"}
            pressed={!pane.unlinked}
            onClick={() => dispatch({ type: "togglePaneLink", paneId: pane.id })}
          >
            {pane.unlinked ? <Link2Off size={13} /> : <Link2 size={14} className="text-keel" />}
          </PaneButton>
        )}
        <PaneButton label={maximized ? "Show all panes (Alt Enter)" : "Fill the screen (Alt Enter)"} onClick={() => dispatch({ type: "toggleMaximize", paneId: pane.id })}>
          {maximized ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
        </PaneButton>
        <PaneButton label="Remove from layout" onClick={() => dispatch({ type: "removePane", paneId: pane.id })}>
          <X size={14} />
        </PaneButton>
      </div>

      {panel === "view" && (
        <BookPanel label="Show in this pane" side="left" anchor={bar} onClose={() => setPanel(null)} rows={choicesFor(pane, state, dispatch)} />
      )}
      {panel === "security" && tab?.secId && (
        <BookPanel
          label="Find a security"
          side="left"
          anchor={bar}
          onClose={() => setPanel(null)}
          rows={ALL_SECURITIES.map((s) => ({
            key: s,
            name: s,
            detail: securityInfo(s).issuer,
            kind: tab.kind,
            current: s === tab.secId,
            // A linked pane takes the others with it.
            onPick: () => dispatch({ type: "retarget", secId: s, paneId: linkable && !pane.unlinked ? undefined : pane.id }),
          }))}
        />
      )}
    </div>
  );
}

function PaneButton({ label, pressed, onClick, children }: { label: string; pressed?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      title={label}
      onClick={onClick}
      className="flex h-6 w-6 items-center justify-center text-neutral-500 hover:bg-neutral-200/70 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-keel"
    >
      {children}
    </button>
  );
}

/* ── Empty pane ───────────────────────────────────────────────────── */

export function EmptyPane({ pane, state, dispatch }: { pane: Pane; state: WorkspaceState; dispatch: Dispatch }) {
  const [q, setQ] = useState("");
  const onScreen = new Set<string | null>(state.layout ? leaves(state.layout.root).map((p) => p.tabId) : []);
  const shown = choicesFor(pane, state, dispatch).filter(
    (c) => !onScreen.has(c.key) && `${c.name} ${c.detail ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()),
  );
  return (
    <div className="flex h-full min-h-0 flex-col bg-white px-3 pt-3">
      <p className="px-1 pb-2 text-[13px] text-neutral-600">Choose a view, or drag a tab here.</p>
      <label className="flex h-8 max-w-sm shrink-0 items-center gap-2 bg-neutral-100 px-2">
        <Search size={14} className="text-neutral-500" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && shown[0]?.onPick()}
          placeholder="Find a view"
          aria-label="Find a view"
          className="h-full min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-neutral-500"
        />
      </label>
      <ul className="mt-1 min-h-0 max-w-sm flex-1 overflow-y-auto pb-2">
        {shown.map((c) => {
          const Icon = KIND_ICON[c.kind];
          return (
            <li key={c.key}>
              <button type="button" onClick={c.onPick} className="flex h-8 w-full items-center gap-2.5 px-2 text-left text-[13px] hover:bg-neutral-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-keel">
                <Icon size={14} className="shrink-0 text-neutral-400" />
                <span className="truncate text-neutral-900">{c.name}</span>
                {c.detail && <span className="truncate text-neutral-500">{c.detail}</span>}
              </button>
            </li>
          );
        })}
        {shown.length === 0 && <li className="px-2 py-2 text-[13px] text-neutral-500">Nothing matches “{q}”.</li>}
      </ul>
    </div>
  );
}

/* ── Dividers ─────────────────────────────────────────────────────── */

export function PaneDivider({ divider, area, dispatch }: { divider: Divider; area: RefObject<HTMLDivElement | null>; dispatch: Dispatch }) {
  const { branch, index, rect, area: box } = divider;
  const side = branch.dir === "row";
  const at = branch.sizes.slice(0, index + 1).reduce((a, b) => a + b, 0);
  const resize = (to: number) => dispatch({ type: "resize", branchId: branch.id, sizes: moveDivider(branch, index, to) });

  const start = (e: ReactPointerEvent) => {
    const r = area.current?.getBoundingClientRect();
    if (!r) return;
    e.preventDefault();
    const move = (ev: PointerEvent) =>
      resize(side ? ((ev.clientX - r.left) / r.width - box.x) / box.w : ((ev.clientY - r.top) / r.height - box.y) / box.h);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    resize(at + by * 0.03);
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation={side ? "vertical" : "horizontal"}
      aria-label="Resize panes"
      aria-valuenow={Math.round(at * 100)}
      title="Drag to resize. Double-click to make equal"
      onPointerDown={start}
      onKeyDown={onKeyDown}
      onDoubleClick={() => dispatch({ type: "resize", branchId: branch.id, sizes: branch.sizes.map(() => 1 / branch.sizes.length) })}
      style={
        side
          ? { left: `calc(${rect.x * 100}% - ${GAP / 2}px)`, width: GAP, top: `${rect.y * 100}%`, height: `${rect.h * 100}%` }
          : { top: `calc(${rect.y * 100}% - ${GAP / 2}px)`, height: GAP, left: `${rect.x * 100}%`, width: `${rect.w * 100}%` }
      }
      className={clsx(
        "group absolute z-30 border-neutral-200 bg-neutral-100 outline-none hover:bg-keel/20 focus-visible:bg-keel/20",
        side ? "cursor-col-resize border-x" : "cursor-row-resize border-y",
      )}
    >
      <span
        className={clsx(
          "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-neutral-300 group-hover:bg-keel group-focus-visible:bg-keel",
          side ? "h-8 w-[3px]" : "h-[3px] w-8",
        )}
      />
    </div>
  );
}

/* ── Drop targets ─────────────────────────────────────────────────── */

const ZONE_BOX: Record<Zone, CSSProperties> = {
  center: { inset: 6 },
  left: { left: 6, top: 6, bottom: 6, width: "calc(50% - 9px)" },
  right: { right: 6, top: 6, bottom: 6, width: "calc(50% - 9px)" },
  top: { left: 6, right: 6, top: 6, height: "calc(50% - 9px)" },
  bottom: { left: 6, right: 6, bottom: 6, height: "calc(50% - 9px)" },
};
const ZONE_LABEL: Record<Zone, string> = {
  center: "Show here",
  left: "Add to the left",
  right: "Add to the right",
  top: "Add above",
  bottom: "Add below",
};

/** Covers the workspace while something is dragged. A tab lands on one pane;
 *  a group takes the whole workspace. */
export function DropTargets({
  kind, panes, onTab, onGroup,
}: {
  kind: "tab" | "group";
  panes: { id: string | null; rect: Rect }[];
  onTab: (tabId: string, paneId: string | null, zone: Zone) => void;
  onGroup: (groupId: string) => void;
}) {
  const [over, setOver] = useState<{ id: string | null; zone: Zone } | null>(null);
  const boxes = kind === "group" ? [{ id: null, rect: { x: 0, y: 0, w: 1, h: 1 } }] : panes;

  const zoneAt = (e: DragEvent<HTMLElement>): Zone => {
    if (kind === "group") return "center";
    const r = e.currentTarget.getBoundingClientRect();
    const d = { left: (e.clientX - r.left) / r.width, right: (r.right - e.clientX) / r.width, top: (e.clientY - r.top) / r.height, bottom: (r.bottom - e.clientY) / r.height };
    const [zone, dist] = (Object.entries(d) as [Zone, number][]).sort((a, b) => a[1] - b[1])[0];
    return dist < 0.28 ? zone : "center";
  };

  return (
    <div className="absolute inset-0 z-50">
      {boxes.map((b) => (
        <div
          key={b.id ?? "all"}
          style={paneStyle(b.rect)}
          className="absolute"
          onDragOver={(e) => {
            e.preventDefault();
            const zone = zoneAt(e);
            if (over?.id !== b.id || over.zone !== zone) setOver({ id: b.id, zone });
          }}
          onDragLeave={() => setOver(null)}
          onDrop={(e) => {
            e.preventDefault();
            const groupId = e.dataTransfer.getData(GROUP_MIME);
            const tabId = e.dataTransfer.getData(TAB_MIME);
            if (groupId) onGroup(groupId);
            else if (tabId) onTab(tabId, b.id, zoneAt(e));
          }}
        >
          {over && over.id === b.id && (
            <div
              style={ZONE_BOX[over.zone]}
              className="pointer-events-none absolute flex items-center justify-center border-2 border-keel bg-keel/10/90 text-[13px] font-medium text-keel-deep"
            >
              {kind === "group" ? "Show the group together" : ZONE_LABEL[over.zone]}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* ── Selected tabs ────────────────────────────────────────────────── */

/** Takes the place of the tab strip's buttons while several tabs are picked. */
export function PickedTabs({ count, onTile, onGroup, onClose, onClear }: { count: number; onTile: () => void; onGroup: () => void; onClose: () => void; onClear: () => void }) {
  return (
    <div role="toolbar" aria-label="Actions for selected tabs" className="flex flex-wrap items-center gap-0.5">
      <span className="px-1.5 text-[12px] font-medium whitespace-nowrap text-neutral-900">{count} tabs</span>
      <Button size="sm" onClick={onTile} disabled={count > 9} title={count > 9 ? "Up to nine tabs fit in a layout" : undefined}>Show together</Button>
      <Button size="sm" variant="ghost" onClick={onGroup}>Group</Button>
      <Button size="sm" variant="ghost" onClick={onClose}>Close</Button>
      <PaneButton label="Clear selection (Esc)" onClick={onClear}><X size={14} /></PaneButton>
    </div>
  );
}
