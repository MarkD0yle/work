/* Keel — Chrome-style tab strip.
 *
 * - Drag a tab to reorder it. Drop it among a group's tabs to join the group.
 * - Drag a tab onto the workspace to add it to the layout.
 * - Ctrl/Cmd-click or Shift-click to pick several tabs, then show, group or
 *   close them together.
 * - Right-click a tab: layout, groups, pin, close.
 * - Click a group's label to collapse it; right-click to show its tabs
 *   together, rename, recolour, ungroup or close it. Drag it to move it.
 * - Tabs in the layout carry a small map with their own pane filled in.
 * - `vertical` lists the same tabs down the sidebar instead: groups become
 *   folding headings, and everything above still works. "rail" is the
 *   icon-only form for the collapsed sidebar.
 * Styled after Linear: tabs are flat pills; a group is a labelled dot. */

import clsx from "clsx";
import {
  Columns2, LayoutDashboard, Pin, PinOff, Plus, RotateCcw, Search, Square,
  Ungroup, X, FolderPlus, Folder, Trash2, ChevronDown,
} from "lucide-react";
import { Fragment, useCallback, useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import type { GroupColor, Tab, TabGroup } from "./types";
import { leaves, MAX_PANES, type LayoutNode, type Sync } from "./layout";
import { LayoutButton, LayoutIcon } from "./LayoutPicker";
import { PickedTabs } from "./Panes";
import { HAS_SECTIONS } from "./sectionSlot";
import { SCREENS } from "./screens";
import { GROUP_COLORS, GROUP_MIME, KIND_ICON, TAB_MIME } from "./tokens";
import { Menu, type MenuItem } from "./ui";
import type { Dispatch, WorkspaceState } from "./useWorkspace";

type MenuState = { x: number; y: number; items: MenuItem[] } | null;

export function TabStrip({
  state,
  dispatch,
  focusedId,
  layoutVisible,
  sync,
  onSync,
  onNewTab,
  onDragChange,
  vertical,
  onSlot,
  hidden,
  label = "Open",
  emptyText = "Nothing open.",
  headerExtra,
  onPin,
}: {
  state: WorkspaceState;
  dispatch: Dispatch;
  focusedId: string | null;
  layoutVisible: boolean;
  sync: Sync;
  onSync: (s: Sync) => void;
  onNewTab: () => void;
  onDragChange: (dragging: "tab" | "group" | null) => void;
  vertical?: "full" | "rail";
  /** Reports the place under a tab where its screen can put its section list. */
  onSlot?: (tabId: string, el: HTMLElement | null) => void;
  /** Tabs listed somewhere else (pinned views), so left out here. */
  hidden?: Set<string>;
  label?: string;
  emptyText?: string;
  headerExtra?: ReactNode;
  /** Spaces: pin a tab to the current space, in place of Chrome-style pinning. */
  onPin?: (tab: Tab) => void;
}) {
  const { groups, layout } = state;
  const tabs = hidden ? state.tabs.filter((t) => !hidden.has(t.id)) : state.tabs;
  const [menu, setMenu] = useState<MenuState>(null);
  const [dropHint, setDropHint] = useState<{ id: string; after: boolean } | null>(null);
  const groupOf = (id?: string | null) => groups.find((g) => g.id === id);

  const paneOf = (id: string) => (layout ? leaves(layout.root).find((p) => p.tabId === id) : undefined);
  const isShown = (id: string) => (layoutVisible && !!paneOf(id)) || (!layoutVisible && state.activeId === id);

  /* Tabs picked with Ctrl/Cmd-click or Shift-click, in strip order. */
  const [pickedRaw, setPicked] = useState<string[]>([]);
  const picked = tabs.filter((t) => pickedRaw.includes(t.id)).map((t) => t.id);
  const many = picked.length > 1;
  const clearPicked = () => setPicked([]);
  const [lastClicked, setLastClicked] = useState<string | null>(null);
  const onTabClick = (id: string, e: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }) => {
    // The tab you are in counts as the first one picked.
    const base = picked.length ? picked : focusedId ? [focusedId] : [];
    if (e.shiftKey) {
      const order = tabs.filter((t) => !groupOf(t.groupId)?.collapsed).map((t) => t.id);
      const [a, b] = [order.indexOf(lastClicked ?? focusedId ?? id), order.indexOf(id)].sort((x, y) => x - y);
      return setPicked(order.slice(Math.max(0, a), b + 1));
    }
    setLastClicked(id);
    if (e.metaKey || e.ctrlKey) return setPicked(base.includes(id) && picked.length ? base.filter((x) => x !== id) : [...base, id]);
    clearPicked();
    dispatch({ type: "activate", id });
  };
  useEffect(() => {
    if (!many) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setPicked([]);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [many]);

  const tile = (ids: string[]) => {
    dispatch({ type: "tile", ids });
    clearPicked();
  };
  const group = (ids: string[]) => {
    dispatch({ type: "newGroup", ids, name: "" });
    clearPicked();
  };
  const closeMany = (ids: string[]) => {
    dispatch({ type: "closeMany", ids });
    clearPicked();
  };

  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    list.current?.querySelector(`[data-tab="${focusedId}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [focusedId]);

  /* ── Context menus ──────────────────────────────────────────────── */

  const tabMenu = (tab: Tab, x: number, y: number) => {
    if (many && picked.includes(tab.id)) {
      return setMenu({
        x,
        y,
        items: [
          { label: `Show ${picked.length} tabs together`, icon: <LayoutDashboard size={14} />, disabled: picked.length > MAX_PANES, onSelect: () => tile(picked) },
          { label: "Add tabs to new group", icon: <FolderPlus size={14} />, onSelect: () => group(picked) },
          { kind: "separator" },
          { label: `Close ${picked.length} tabs`, icon: <X size={14} />, onSelect: () => closeMany(picked) },
        ],
      });
    }
    const pane = layoutVisible ? paneOf(tab.id) : undefined;
    const others = tabs.filter((t) => t.id !== tab.id);
    const items: MenuItem[] = [
      { label: "New tab to the right", icon: <Plus size={14} />, onSelect: onNewTab },
      { kind: "separator" },
    ];
    if (pane) {
      items.push(
        { label: "Fill the screen", icon: <Square size={14} />, shortcut: "Alt Enter", onSelect: () => dispatch({ type: "toggleMaximize", paneId: pane.id }) },
        { label: "Remove from layout", icon: <X size={14} />, onSelect: () => dispatch({ type: "removePane", paneId: pane.id }) },
        { label: "Back to one screen", icon: <Square size={14} />, onSelect: () => dispatch({ type: "unsplit" }) },
      );
    } else if (layoutVisible && leaves(layout!.root).length < MAX_PANES) {
      items.push({ label: "Add to layout", icon: <LayoutDashboard size={14} />, onSelect: () => dispatch({ type: "dock", tabId: tab.id, paneId: layout!.focus, zone: "right" }) });
    } else if (others.length) {
      items.push({ kind: "label", label: "Open in split view with" });
      others.slice(0, 6).forEach((o) => {
        const Icon = KIND_ICON[o.kind];
        items.push({ label: o.title, icon: <Icon size={14} />, onSelect: () => dispatch({ type: "split", id: tab.id, partnerId: o.id }) });
      });
    }
    items.push(
      { kind: "separator" },
      { label: "Add tab to new group", icon: <FolderPlus size={14} />, onSelect: () => dispatch({ type: "newGroup", ids: [tab.id], name: "" }) },
    );
    groups
      .filter((g) => g.id !== tab.groupId)
      .forEach((g) =>
        items.push({
          label: `Move to “${g.name || "Unnamed group"}”`,
          icon: <span className={clsx("h-2.5 w-2.5", GROUP_COLORS[g.color].dot)} />,
          onSelect: () => dispatch({ type: "addToGroup", id: tab.id, groupId: g.id }),
        }),
      );
    if (tab.groupId) items.push({ label: "Remove from group", icon: <Ungroup size={14} />, onSelect: () => dispatch({ type: "addToGroup", id: tab.id, groupId: null }) });
    items.push(
      { kind: "separator" },
      onPin
        ? { label: "Pin to this space", icon: <Pin size={14} />, disabled: tab.kind === "start", onSelect: () => onPin(tab) }
        : { label: tab.pinned ? "Unpin" : "Pin", icon: tab.pinned ? <PinOff size={14} /> : <Pin size={14} />, onSelect: () => dispatch({ type: "togglePin", id: tab.id }) },
      { kind: "separator" },
      { label: "Close", icon: <X size={14} />, shortcut: "Alt W", onSelect: () => dispatch({ type: "close", id: tab.id }) },
      { label: "Close other tabs", icon: <Trash2 size={14} />, disabled: others.length === 0, onSelect: () => dispatch({ type: "closeOthers", id: tab.id }) },
      { label: "Reopen closed tab", icon: <RotateCcw size={14} />, shortcut: "Alt ⇧ T", disabled: !state.closed.length, onSelect: () => dispatch({ type: "reopen" }) },
    );
    setMenu({ x, y, items });
  };

  const groupMenu = (g: TabGroup, x: number, y: number) => {
    const ids = tabs.filter((t) => t.groupId === g.id).map((t) => t.id);
    setMenu({
      x,
      y,
      items: [
        { kind: "custom", node: <GroupEditor group={g} dispatch={dispatch} /> },
        { kind: "separator" },
        { label: "Show tabs together", icon: <LayoutDashboard size={14} />, disabled: ids.length < 2 || ids.length > MAX_PANES, onSelect: () => tile(ids) },
        { label: g.collapsed ? "Expand group" : "Collapse group", icon: <ChevronDown size={14} />, onSelect: () => dispatch({ type: "toggleGroup", groupId: g.id }) },
        { label: "Ungroup", icon: <Ungroup size={14} />, onSelect: () => dispatch({ type: "ungroup", groupId: g.id }) },
        { label: "Close group", icon: <X size={14} />, danger: true, onSelect: () => dispatch({ type: "closeGroup", groupId: g.id }) },
      ],
    });
  };

  const tabSearch = (x: number, y: number) =>
    setMenu({
      x: x - 220,
      y,
      items: [
        { kind: "label", label: `Open tabs (${tabs.length})` },
        ...tabs.map<MenuItem>((t) => {
          const Icon = KIND_ICON[t.kind];
          return { label: t.title, icon: <Icon size={14} />, onSelect: () => dispatch({ type: "activate", id: t.id }) };
        }),
      ],
    });

  /* ── Drag and drop ──────────────────────────────────────────────── */

  const onDragStart = (e: DragEvent, id: string) => {
    e.dataTransfer.setData(TAB_MIME, id);
    e.dataTransfer.effectAllowed = "move";
    onDragChange("tab");
  };
  const onGroupDragStart = (e: DragEvent, id: string) => {
    e.dataTransfer.setData(GROUP_MIME, id);
    e.dataTransfer.effectAllowed = "move";
    onDragChange("group");
  };
  const onDragOver = (e: DragEvent, id: string) => {
    if (!e.dataTransfer.types.includes(TAB_MIME) && !e.dataTransfer.types.includes(GROUP_MIME)) return;
    e.preventDefault();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const after = vertical ? e.clientY > r.top + r.height / 2 : e.clientX > r.left + r.width / 2;
    if (dropHint?.id !== id || dropHint.after !== after) setDropHint({ id, after });
  };
  const onDrop = (e: DragEvent, id: string) => {
    const dragged = e.dataTransfer.getData(TAB_MIME);
    if (dragged && dropHint) dispatch({ type: "move", id: dragged, targetId: id, after: dropHint.after });
    const groupId = e.dataTransfer.getData(GROUP_MIME);
    if (groupId && dropHint) dispatch({ type: "moveGroup", groupId, targetId: id, after: dropHint.after });
    onDragEnd();
  };
  /* A tab dropped on a group's label joins the group, even when it is folded. */
  const onDropGroup = (e: DragEvent, id: string) => {
    const dragged = e.dataTransfer.getData(TAB_MIME);
    if (dragged) dispatch({ type: "addToGroup", id: dragged, groupId: id });
    onDragEnd();
  };
  const onDragEnd = () => {
    setDropHint(null);
    onDragChange(null);
  };

  /* ── Render ─────────────────────────────────────────────────────── */

  const nodes: ReactNode[] = [];
  let lastGroup: string | null | undefined = undefined;
  for (let i = 0; i < tabs.length; i++) {
    const tab = tabs[i];
    const g = groupOf(tab.groupId);
    if (g && g.id !== lastGroup) {
      nodes.push(
        <GroupChip
          key={`g-${g.id}`}
          group={g}
          count={tabs.filter((t) => t.groupId === g.id).length}
          onClick={() => dispatch({ type: "toggleGroup", groupId: g.id })}
          onContextMenu={(e) => {
            e.preventDefault();
            groupMenu(g, e.clientX, e.clientY);
          }}
          onDragStart={(e) => onGroupDragStart(e, g.id)}
          onDragEnd={onDragEnd}
          onDropTab={(e) => onDropGroup(e, g.id)}
          vertical={vertical}
        />,
      );
    }
    lastGroup = tab.groupId ?? null;
    if (g?.collapsed) continue;

    const renderTab = (t: Tab) => (
      <TabItem
        key={t.id}
        tab={t}
        group={groupOf(t.groupId)}
        selected={isShown(t.id)}
        focused={focusedId === t.id}
        picked={many && picked.includes(t.id)}
        map={layoutVisible && layout && paneOf(t.id) ? { root: layout.root, paneId: paneOf(t.id)!.id } : undefined}
        dropHint={dropHint?.id === t.id ? (dropHint.after ? "after" : "before") : undefined}
        onActivate={(e) => onTabClick(t.id, e)}
        onClose={() => dispatch({ type: "close", id: t.id })}
        onContextMenu={(e) => {
          e.preventDefault();
          tabMenu(t, e.clientX, e.clientY);
        }}
        onDragStart={(e) => onDragStart(e, t.id)}
        onDragOver={(e) => onDragOver(e, t.id)}
        onDrop={(e) => onDrop(e, t.id)}
        onDragEnd={onDragEnd}
        vertical={vertical}
      />
    );

    nodes.push(renderTab(tab));
    if (vertical === "full" && onSlot && isShown(tab.id) && HAS_SECTIONS.has(tab.kind)) nodes.push(<SectionSlot key={`s-${tab.id}`} id={tab.id} onSlot={onSlot} />);
  }

  const splitButton = (
    <button
      type="button"
      onClick={() => (layoutVisible ? dispatch({ type: "unsplit" }) : focusedId && dispatch({ type: "split", id: focusedId }))}
      disabled={!layoutVisible && tabs.length < 2}
      aria-label={layoutVisible ? "One screen" : "Split view"}
      title={layoutVisible ? "Show only the pane you are in" : "Split view with your last tab"}
      className="flex h-7 w-7 shrink-0 items-center justify-center text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900 disabled:opacity-40"
    >
      {layoutVisible ? <Square size={14} /> : <Columns2 size={14} />}
    </button>
  );

  if (vertical) {
    const rail = vertical === "rail";
    return (
      <div className={clsx("flex min-h-0 flex-col", rail ? "items-center" : "w-full")}>
        {many && !rail ? (
          <div className="pb-1">
            <PickedTabs count={picked.length} onTile={() => tile(picked)} onGroup={() => group(picked)} onClose={() => closeMany(picked)} onClear={clearPicked} />
          </div>
        ) : (
          <div className={clsx("flex shrink-0 items-center", rail ? "flex-col" : "h-7 pl-2")}>
            {!rail && <span className="flex-1 text-[12px] font-medium text-neutral-500">{label} <span className="font-normal tabular-nums">{tabs.length}</span></span>}
            {!rail && headerExtra}
            {!rail && splitButton}
            <LayoutButton state={state} dispatch={dispatch} sync={sync} onSync={onSync} compact />
          </div>
        )}
        <div ref={list} role="tablist" aria-orientation="vertical" aria-label="Open screens" className={clsx("flex min-h-0 flex-col gap-px overflow-y-auto [scrollbar-width:thin]", rail ? "items-center" : "w-full")}>
          {nodes.map((n, i) => (
            <Fragment key={i}>{n}</Fragment>
          ))}
          {tabs.length === 0 && !rail && <p className="px-2 py-1 text-[12px] leading-5 text-neutral-500">{emptyText}</p>}
        </div>
        {menu && <Menu {...menu} onClose={() => setMenu(null)} />}
      </div>
    );
  }

  return (
    <div className="flex h-10 shrink-0 items-center gap-1 border-b border-neutral-200 bg-white pr-2 pl-2">
      <div ref={list} role="tablist" aria-label="Open screens" className="flex min-w-0 flex-1 items-center gap-0.5 self-stretch overflow-x-auto [scrollbar-width:none]">
        {nodes.map((n, i) => (
          <Fragment key={i}>{n}</Fragment>
        ))}
        <button
          type="button"
          onClick={onNewTab}
          aria-label="New tab"
          title="New tab"
          className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center text-neutral-500 hover:bg-neutral-200 hover:text-neutral-900"
        >
          <Plus size={16} />
        </button>
      </div>
      {many ? (
        <PickedTabs count={picked.length} onTile={() => tile(picked)} onGroup={() => group(picked)} onClose={() => closeMany(picked)} onClear={clearPicked} />
      ) : (
      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          onClick={() => (layoutVisible ? dispatch({ type: "unsplit" }) : focusedId && dispatch({ type: "split", id: focusedId }))}
          disabled={!layoutVisible && tabs.length < 2}
          title={layoutVisible ? "Show only the pane you are in" : "Split view with your last tab"}
          className={clsx(
            "flex h-7 items-center gap-1.5 px-2 text-[12px] font-medium disabled:opacity-40",
            "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
          )}
        >
          {layoutVisible ? <Square size={14} /> : <Columns2 size={14} />}
          {layoutVisible ? "One screen" : "Split view"}
        </button>
        <LayoutButton state={state} dispatch={dispatch} sync={sync} onSync={onSync} />
        <button
          type="button"
          aria-label="Search tabs"
          title="Search tabs"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            tabSearch(r.right, r.bottom + 4);
          }}
          className="flex h-7 w-7 items-center justify-center text-neutral-500 hover:bg-neutral-200 hover:text-neutral-900"
        >
          <Search size={14} />
        </button>
      </div>
      )}
      {menu && <Menu {...menu} onClose={() => setMenu(null)} />}
    </div>
  );
}

function TabItem({
  tab, group, selected, focused, picked, map, dropHint, onActivate, onClose, onContextMenu, onDragStart, onDragOver, onDrop, onDragEnd, vertical,
}: {
  tab: Tab;
  group?: TabGroup;
  selected: boolean;
  focused: boolean;
  /** One of several tabs picked together. */
  picked: boolean;
  /** Where the tab sits in the layout on screen. */
  map?: { root: LayoutNode; paneId: string };
  dropHint?: "before" | "after";
  onActivate: (e: React.MouseEvent | React.KeyboardEvent) => void;
  onClose: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
  onDragStart: (e: DragEvent) => void;
  onDragOver: (e: DragEvent) => void;
  onDrop: (e: DragEvent) => void;
  onDragEnd: () => void;
  vertical?: "full" | "rail";
}) {
  const Icon = KIND_ICON[tab.kind];
  const color = group ? GROUP_COLORS[group.color] : null;
  /** Icon only: a pinned tab in the strip, or any tab in the rail. */
  const compact = vertical ? vertical === "rail" : !!tab.pinned;
  return (
    <div
      role="tab"
      aria-selected={selected}
      tabIndex={0}
      draggable
      data-tab={tab.id}
      title={!tab.secId ? tab.title : tab.title !== tab.secId ? `${tab.title} · ${tab.secId}` : `${tab.secId} · ${SCREENS.find((x) => x.value === tab.kind)?.label ?? ""}`}
      onClick={onActivate}
      onAuxClick={(e) => e.button === 1 && onClose()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onActivate(e);
        if (e.key === "Delete") onClose();
      }}
      onContextMenu={onContextMenu}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={clsx(
        "group/tab relative flex h-7 cursor-default items-center gap-2 text-[13px] outline-none select-none",
        "focus-visible:ring-2 focus-visible:ring-keel focus-visible:ring-inset",
        vertical === "rail" && "w-8 shrink-0 justify-center",
        vertical === "full" && ["w-full shrink-0 pr-1", group ? "pl-5" : "pl-2"],
        !vertical && (tab.pinned ? "w-9 shrink-0 justify-center" : "max-w-[230px] min-w-[124px] flex-1 basis-0 pr-1 pl-2.5"),
        // The sidebar sits on the grey canvas, so its states are a step darker.
        vertical
          ? [selected ? "bg-neutral-200/50 text-neutral-900" : "text-neutral-700 hover:bg-neutral-200/60", focused && "bg-neutral-200 font-medium"]
          : [selected ? "bg-neutral-100 text-neutral-900" : "text-neutral-600 hover:bg-neutral-100/70", focused && "bg-neutral-200/70 font-medium"],
        picked && "outline-1 -outline-offset-1 outline-keel bg-keel/10",
      )}
    >
      {color && <span className={clsx("absolute", vertical ? "inset-y-0 left-0 w-0.5" : "inset-x-0 -bottom-[6px] h-0.5", color.line)} />}
      {dropHint && (
        <span
          className={clsx(
            "absolute z-20 bg-keel",
            vertical ? "inset-x-1 h-0.5" : "top-1 bottom-1 w-0.5",
            vertical ? (dropHint === "before" ? "-top-px" : "-bottom-px") : dropHint === "before" ? "-left-px" : "-right-px",
          )}
        />
      )}
      {map ? <span className="text-neutral-700"><LayoutIcon shape={map.root} paneId={map.paneId} size={16} /></span> : <Icon size={14} className={clsx("shrink-0", selected ? "text-neutral-700" : "text-neutral-400")} />}
      {!compact && (
        <span className="min-w-0 flex-1 truncate">
          {/* Inside its security's group the ID would only repeat the group's name. */}
          {tab.secId && group?.name !== tab.secId && <span className="font-mono text-[12px]">{tab.secId} </span>}
          {/* One tab per security: the tab is named after the security alone. */}
          {tab.title !== tab.secId && tab.title}
        </span>
      )}
      {!compact && tab.pinned && <Pin size={12} className="mr-1 shrink-0 text-neutral-400" aria-label="Pinned" />}
      {!compact && !tab.pinned && (
        <button
          type="button"
          aria-label={`Close ${tab.title}`}
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className={clsx(
            "flex h-5 w-5 shrink-0 items-center justify-center text-neutral-500 hover:bg-neutral-300/70 hover:text-neutral-900",
            selected ? "opacity-100" : "opacity-0 group-hover/tab:opacity-100",
          )}
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}

function GroupChip({
  group, count, onClick, onContextMenu, onDragStart, onDragEnd, onDropTab, vertical,
}: {
  group: TabGroup;
  count: number;
  onClick: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
  onDragStart: (e: DragEvent) => void;
  onDragEnd: () => void;
  onDropTab: (e: DragEvent) => void;
  vertical?: "full" | "rail";
}) {
  const [over, setOver] = useState(false);
  const c = GROUP_COLORS[group.color];
  return (
    <button
      type="button"
      onClick={onClick}
      onContextMenu={onContextMenu}
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes(TAB_MIME)) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        setOver(false);
        onDropTab(e);
      }}
      aria-expanded={!group.collapsed}
      aria-label={`${group.name || "Unnamed"} group, ${count} tabs`}
      title={group.collapsed ? `Expand ${group.name || "group"} (${count} tabs)` : `Collapse ${group.name || "group"}`}
      className={clsx(
        "flex shrink-0 items-center font-medium text-neutral-700",
        vertical === "full" && "h-7 w-full gap-2 px-2 text-left text-[13px] hover:bg-neutral-200/60",
        vertical === "rail" && "h-6 w-8 justify-center gap-1 text-[11px] hover:bg-neutral-200/60",
        !vertical && "mx-1 h-6 gap-1.5 border bg-white px-2 text-[12px] hover:bg-neutral-50",
        over ? (vertical ? "outline-1 -outline-offset-1 outline-keel" : "border-keel") : !vertical && "border-neutral-200",
      )}
    >
      <span className={clsx("h-2 w-2 shrink-0", c.dot)} />
      {vertical !== "rail" && (group.name ? <span className={clsx(vertical && "min-w-0 flex-1 truncate")}>{group.name}</span> : <Folder size={12} />)}
      {(group.collapsed || vertical === "full") && <span className="font-normal text-neutral-400 tabular-nums">{count}</span>}
      {vertical === "full" && <ChevronDown size={12} className={clsx("text-neutral-400 transition-transform", group.collapsed && "-rotate-90")} />}
    </button>
  );
}

/** An empty place under a tab; the tab's screen fills it with its section list. */
function SectionSlot({ id, onSlot }: { id: string; onSlot: (tabId: string, el: HTMLElement | null) => void }) {
  const ref = useCallback((el: HTMLDivElement | null) => onSlot(id, el), [id, onSlot]);
  return <div ref={ref} className="w-full shrink-0" />;
}

function GroupEditor({ group, dispatch }: { group: TabGroup; dispatch: Dispatch }) {
  const colors = Object.keys(GROUP_COLORS) as GroupColor[];
  return (
    <div className="space-y-2 px-3 py-2" onMouseDown={(e) => e.stopPropagation()}>
      <input
        autoFocus
        defaultValue={group.name}
        placeholder="Name this group"
        aria-label="Group name"
        onChange={(e) => dispatch({ type: "renameGroup", groupId: group.id, name: e.target.value })}
        className="h-8 w-full border border-neutral-300 px-2 text-[13px] outline-none focus:border-keel focus:ring-1 focus:ring-keel"
      />
      <div className="flex gap-1.5" role="radiogroup" aria-label="Group colour">
        {colors.map((col) => (
          <button
            key={col}
            type="button"
            role="radio"
            aria-checked={group.color === col}
            aria-label={col}
            onClick={() => dispatch({ type: "recolorGroup", groupId: group.id, color: col })}
            className={clsx("h-5 w-5", GROUP_COLORS[col].dot, group.color === col && "ring-2 ring-neutral-900 ring-offset-2")}
          />
        ))}
      </div>
    </div>
  );
}
