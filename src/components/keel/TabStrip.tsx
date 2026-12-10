/* Keel — Chrome-style tab strip.
 *
 * - Drag a tab to reorder it. Drop it among a group's tabs to join the group.
 * - Drag a tab onto the right side of the screen to open it in split view.
 * - Right-click a tab: split view, groups, pin, close.
 * - Click a group's label to collapse it; right-click to rename, recolour,
 *   ungroup or close it.
 * - Tabs in a split pair share one outline, so the pair reads as one unit.
 * Styled after Linear: tabs are flat pills; a group is a labelled dot. */

import clsx from "clsx";
import {
  ArrowLeftRight, Columns2, Pin, PinOff, Plus, Search, SquareSplitHorizontal,
  Ungroup, X, FolderPlus, Folder, Trash2, ChevronDown,
} from "lucide-react";
import { Fragment, useState, type DragEvent, type ReactNode } from "react";
import type { GroupColor, Tab, TabGroup } from "./types";
import { GROUP_COLORS, KIND_ICON, TAB_MIME } from "./tokens";
import { Menu, type MenuItem } from "./ui";
import type { Dispatch, WorkspaceState } from "./useWorkspace";

type MenuState = { x: number; y: number; items: MenuItem[] } | null;

export function TabStrip({
  state,
  dispatch,
  focusedId,
  splitVisible,
  onNewTab,
  onDragChange,
}: {
  state: WorkspaceState;
  dispatch: Dispatch;
  focusedId: string | null;
  splitVisible: boolean;
  onNewTab: () => void;
  onDragChange: (dragging: boolean) => void;
}) {
  const { tabs, groups, split } = state;
  const [menu, setMenu] = useState<MenuState>(null);
  const [dropHint, setDropHint] = useState<{ id: string; after: boolean } | null>(null);
  const groupOf = (id?: string | null) => groups.find((g) => g.id === id);

  const inSplit = (id: string) => !!split && (split.left === id || split.right === id);
  const isShown = (id: string) => (splitVisible && inSplit(id)) || state.activeId === id;

  /* ── Context menus ──────────────────────────────────────────────── */

  const tabMenu = (tab: Tab, x: number, y: number) => {
    const others = tabs.filter((t) => t.id !== tab.id);
    const items: MenuItem[] = [
      { label: "New tab to the right", icon: <Plus size={14} />, onSelect: onNewTab },
      { kind: "separator" },
    ];
    if (inSplit(tab.id)) {
      items.push(
        { label: "Swap sides", icon: <ArrowLeftRight size={14} />, onSelect: () => dispatch({ type: "swapSplit" }) },
        { label: "Close split view", icon: <SquareSplitHorizontal size={14} />, onSelect: () => dispatch({ type: "unsplit" }) },
      );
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
      { label: tab.pinned ? "Unpin" : "Pin", icon: tab.pinned ? <PinOff size={14} /> : <Pin size={14} />, onSelect: () => dispatch({ type: "togglePin", id: tab.id }) },
      { kind: "separator" },
      { label: "Close", icon: <X size={14} />, shortcut: "Alt W", onSelect: () => dispatch({ type: "close", id: tab.id }) },
      { label: "Close other tabs", icon: <Trash2 size={14} />, disabled: others.length === 0, onSelect: () => dispatch({ type: "closeOthers", id: tab.id }) },
    );
    setMenu({ x, y, items });
  };

  const groupMenu = (g: TabGroup, x: number, y: number) => {
    setMenu({
      x,
      y,
      items: [
        { kind: "custom", node: <GroupEditor group={g} dispatch={dispatch} /> },
        { kind: "separator" },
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
    onDragChange(true);
  };
  const onDragOver = (e: DragEvent, id: string) => {
    if (!e.dataTransfer.types.includes(TAB_MIME)) return;
    e.preventDefault();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const after = e.clientX > r.left + r.width / 2;
    if (dropHint?.id !== id || dropHint.after !== after) setDropHint({ id, after });
  };
  const onDrop = (e: DragEvent, id: string) => {
    const dragged = e.dataTransfer.getData(TAB_MIME);
    if (dragged && dropHint) dispatch({ type: "move", id: dragged, targetId: id, after: dropHint.after });
    setDropHint(null);
    onDragChange(false);
  };
  const onDragEnd = () => {
    setDropHint(null);
    onDragChange(false);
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
        />,
      );
    }
    lastGroup = tab.groupId ?? null;
    if (g?.collapsed) continue;

    const renderTab = (t: Tab, pairPos?: "left" | "right") => (
      <TabItem
        key={t.id}
        tab={t}
        group={groupOf(t.groupId)}
        selected={isShown(t.id)}
        focused={focusedId === t.id}
        pairPos={pairPos}
        dropHint={dropHint?.id === t.id ? (dropHint.after ? "after" : "before") : undefined}
        onActivate={() => dispatch({ type: "activate", id: t.id })}
        onClose={() => dispatch({ type: "close", id: t.id })}
        onContextMenu={(e) => {
          e.preventDefault();
          tabMenu(t, e.clientX, e.clientY);
        }}
        onDragStart={(e) => onDragStart(e, t.id)}
        onDragOver={(e) => onDragOver(e, t.id)}
        onDrop={(e) => onDrop(e, t.id)}
        onDragEnd={onDragEnd}
      />
    );

    const next = tabs[i + 1];
    if (split && tab.id === split.left && next?.id === split.right) {
      nodes.push(
        <div
          key={`pair-${tab.id}`}
          title="Split view"
          className={clsx(
            "flex min-w-0 max-w-[440px] flex-[2_1_0] items-center gap-0.5 border border-neutral-300 p-px",
          )}
        >
          {renderTab(tab, "left")}
          {renderTab(next, "right")}
        </div>,
      );
      i++;
      continue;
    }
    nodes.push(renderTab(tab));
  }

  return (
    <div className="flex h-10 shrink-0 items-center gap-1 border-b border-neutral-200 bg-white pr-2 pl-2">
      <div role="tablist" aria-label="Open screens" className="flex min-w-0 flex-1 items-center gap-0.5 self-stretch">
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
      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          onClick={() => (splitVisible ? dispatch({ type: "unsplit" }) : focusedId && dispatch({ type: "split", id: focusedId }))}
          disabled={!splitVisible && tabs.length < 2}
          aria-pressed={splitVisible}
          title={splitVisible ? "Close split view" : "Split view with your last tab"}
          className={clsx(
            "flex h-7 items-center gap-1.5 px-2 text-[12px] font-medium disabled:opacity-40",
            splitVisible ? "bg-neutral-200/80 text-neutral-900" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
          )}
        >
          <Columns2 size={14} />
          Split view
        </button>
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
      {menu && <Menu {...menu} onClose={() => setMenu(null)} />}
    </div>
  );
}

function TabItem({
  tab, group, selected, focused, pairPos, dropHint, onActivate, onClose, onContextMenu, onDragStart, onDragOver, onDrop, onDragEnd,
}: {
  tab: Tab;
  group?: TabGroup;
  selected: boolean;
  focused: boolean;
  pairPos?: "left" | "right";
  dropHint?: "before" | "after";
  onActivate: () => void;
  onClose: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
  onDragStart: (e: DragEvent) => void;
  onDragOver: (e: DragEvent) => void;
  onDrop: (e: DragEvent) => void;
  onDragEnd: () => void;
}) {
  const Icon = KIND_ICON[tab.kind];
  const color = group ? GROUP_COLORS[group.color] : null;
  return (
    <div
      role="tab"
      aria-selected={selected}
      tabIndex={0}
      draggable
      title={tab.title}
      onClick={onActivate}
      onAuxClick={(e) => e.button === 1 && onClose()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onActivate();
        if (e.key === "Delete") onClose();
      }}
      onContextMenu={onContextMenu}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      className={clsx(
        "group/tab relative flex h-7 cursor-default items-center gap-2 text-[13px] outline-none select-none",
        "focus-visible:ring-2 focus-visible:ring-[#5e6ad2] focus-visible:ring-inset",
        tab.pinned ? "w-9 shrink-0 justify-center" : "min-w-[92px] flex-1 basis-0 pr-1 pl-2.5",
        !tab.pinned && (pairPos ? "max-w-[216px]" : "max-w-[230px]"),
        selected ? "bg-neutral-100 text-neutral-900" : "text-neutral-600 hover:bg-neutral-100/70",
        focused && "bg-neutral-200/70 font-medium",
      )}
    >
      {/* Focus marker: in split view, shows which pane the ribbon is driving. */}
      {color && <span className={clsx("absolute inset-x-0 -bottom-[6px] h-0.5", color.line)} />}
      {dropHint && <span className={clsx("absolute top-1 bottom-1 z-20 w-0.5 bg-[#5e6ad2]", dropHint === "before" ? "-left-px" : "-right-px")} />}
      <Icon size={14} className={clsx("shrink-0", selected ? "text-neutral-700" : "text-neutral-400")} />
      {!tab.pinned && <span className="min-w-0 flex-1 truncate">{tab.title}</span>}
      {!tab.pinned && (
        <button
          type="button"
          aria-label={`Close ${tab.title}`}
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className={clsx(
            "flex h-5 w-5 shrink-0 items-center justify-center text-neutral-500 hover:bg-neutral-200 hover:text-neutral-900",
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
  group, count, onClick, onContextMenu,
}: {
  group: TabGroup;
  count: number;
  onClick: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}) {
  const c = GROUP_COLORS[group.color];
  return (
    <button
      type="button"
      onClick={onClick}
      onContextMenu={onContextMenu}
      aria-expanded={!group.collapsed}
      aria-label={`${group.name || "Unnamed"} group, ${count} tabs`}
      title={group.collapsed ? `Expand ${group.name || "group"} (${count} tabs)` : `Collapse ${group.name || "group"}`}
      className="mx-1 flex h-6 shrink-0 items-center gap-1.5 border border-neutral-200 bg-white px-2 text-[12px] font-medium text-neutral-700 hover:bg-neutral-50"
    >
      <span className={clsx("h-2 w-2", c.dot)} />
      {group.name ? group.name : <Folder size={12} />}
      {group.collapsed && <span className="font-normal text-neutral-400">{count}</span>}
    </button>
  );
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
        className="h-8 w-full border border-neutral-300 px-2 text-[13px] outline-none focus:border-[#5e6ad2] focus:ring-1 focus:ring-[#5e6ad2]"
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
