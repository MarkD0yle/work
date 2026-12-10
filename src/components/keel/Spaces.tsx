/* Keel — the sidebar parts of the Spaces layout: the space switcher, and
 * pinned views. A pinned view is its own tab: clicking it opens the view in
 * place, so an open view never appears in the sidebar twice. */

import clsx from "clsx";
import { Check, ChevronDown, PinOff, Plus, Star, Trash2, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { leaves, type PaneSpec } from "./layout";
import { LayoutIcon } from "./LayoutPicker";
import type { Space } from "./spaceData";
import { GROUP_COLORS, KIND_ICON, TAB_MIME } from "./tokens";
import { Menu, type MenuItem } from "./ui";
import { isLayoutVisible, keyOf, type Dispatch, type WorkspaceState } from "./useWorkspace";

type SpaceActions = {
  spaces: Space[];
  current: Space;
  onSwitch: (id: string) => void;
  onAdd: () => void;
  onRename: (name: string) => void;
  onDelete: () => void;
};

/** The name of the space you are in. Click it to switch, rename or add one. */
export function SpaceSwitcher({ spaces, current, onSwitch, onAdd, onRename, onDelete }: SpaceActions) {
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const items: MenuItem[] = [
    { kind: "label", label: "Spaces" },
    ...spaces.map<MenuItem>((s, i) => ({
      label: s.name,
      icon: s.id === current.id ? <Check size={14} className="text-keel" /> : <span className={clsx("h-2.5 w-2.5", GROUP_COLORS[s.color].dot)} />,
      shortcut: i < 9 ? `Alt ⇧ ${i + 1}` : undefined,
      onSelect: () => onSwitch(s.id),
    })),
    { kind: "separator" },
    {
      kind: "custom",
      node: (
        <div className="px-3 py-1.5" onMouseDown={(e) => e.stopPropagation()}>
          <input
            defaultValue={current.name}
            aria-label="Name of this space"
            onChange={(e) => onRename(e.target.value)}
            className="h-8 w-full border border-neutral-300 px-2 text-[13px] outline-none focus:border-keel focus:ring-1 focus:ring-keel"
          />
        </div>
      ),
    },
    { label: "New space", icon: <Plus size={14} />, onSelect: onAdd },
    { label: "Delete this space", icon: <Trash2 size={14} />, danger: true, disabled: spaces.length < 2, onSelect: onDelete },
  ];
  return (
    <div className="px-2 pt-1">
      <button
        type="button"
        aria-haspopup="menu"
        title="Switch space"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setMenu({ x: r.left, y: r.bottom + 4 });
        }}
        className="flex h-8 w-full items-center gap-2 border border-neutral-200 bg-white px-2 text-left text-[13px] font-semibold text-neutral-900 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-keel"
      >
        <span className={clsx("h-2.5 w-2.5 shrink-0", GROUP_COLORS[current.color].dot)} />
        <span className="min-w-0 flex-1 truncate">{current.name || "Unnamed space"}</span>
        <ChevronDown size={13} className="shrink-0 text-neutral-500" />
      </button>
      {menu && <Menu {...menu} items={items} onClose={() => setMenu(null)} />}
    </div>
  );
}

/** One square per space, for switching in a click. */
export function SpaceDots({ spaces, current, onSwitch, onAdd, rail }: Pick<SpaceActions, "spaces" | "current" | "onSwitch" | "onAdd"> & { rail?: boolean }) {
  return (
    <div role="radiogroup" aria-label="Spaces" className={clsx("flex items-center gap-0.5", rail ? "flex-col" : "px-3 pt-2")}>
      {spaces.map((s) => (
        <button
          key={s.id}
          type="button"
          role="radio"
          aria-checked={s.id === current.id}
          aria-label={s.name}
          title={s.name}
          onClick={() => onSwitch(s.id)}
          className={clsx("flex h-6 w-6 items-center justify-center hover:bg-neutral-200/70 focus-visible:outline-2 focus-visible:outline-keel", s.id === current.id && "bg-neutral-200")}
        >
          <span className={clsx("h-2.5 w-2.5", GROUP_COLORS[s.color].dot, s.id !== current.id && "opacity-50")} />
        </button>
      ))}
      <button type="button" aria-label="New space" title="New space" onClick={onAdd} className="flex h-6 w-6 items-center justify-center text-neutral-500 hover:bg-neutral-200/70 hover:text-neutral-900">
        <Plus size={13} />
      </button>
    </div>
  );
}

/** A list of pinned views. Each row is the view's tab, open or not. */
export function PinnedList({
  title, pins, favourite, empty, state, focusedId, dispatch, onOpen, onUnpin, onDragChange,
}: {
  title: string;
  pins: PaneSpec[];
  /** Favourites: shared by every space, and not unpinned from here. */
  favourite?: boolean;
  empty?: ReactNode;
  state: WorkspaceState;
  focusedId: string | null;
  dispatch: Dispatch;
  onOpen: (pin: PaneSpec, opts: { inSplit: boolean }) => void;
  onUnpin?: (pin: PaneSpec) => void;
  onDragChange: (d: "tab" | null) => void;
}) {
  const [menu, setMenu] = useState<{ x: number; y: number; items: MenuItem[] } | null>(null);
  const panes = state.layout && isLayoutVisible(state) ? leaves(state.layout.root) : null;
  return (
    <div className="mt-4">
      <h3 className="flex h-6 items-center px-2 text-[12px] font-medium text-neutral-500">{title}</h3>
      {pins.map((pin) => {
        const tab = state.tabs.find((t) => keyOf(t) === keyOf(pin));
        const pane = tab && panes?.find((p) => p.tabId === tab.id);
        const shown = !!tab && (panes ? !!pane : state.activeId === tab.id);
        const Icon = favourite ? Star : KIND_ICON[pin.kind];
        return (
          <div
            key={keyOf(pin)}
            role="tab"
            aria-selected={shown}
            tabIndex={0}
            draggable={!!tab}
            title={tab ? pin.title : `${pin.title}. Shift-click to open beside the current screen`}
            onClick={(e) => (tab ? dispatch({ type: "activate", id: tab.id }) : onOpen(pin, { inSplit: e.shiftKey }))}
            onKeyDown={(e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              if (tab) dispatch({ type: "activate", id: tab.id });
              else onOpen(pin, { inSplit: e.shiftKey });
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              const items: MenuItem[] = [];
              if (tab) items.push({ label: "Close", icon: <X size={14} />, onSelect: () => dispatch({ type: "close", id: tab.id }) });
              if (onUnpin) items.push({ label: "Unpin from this space", icon: <PinOff size={14} />, onSelect: () => onUnpin(pin) });
              if (items.length) setMenu({ x: e.clientX, y: e.clientY, items });
            }}
            onDragStart={(e) => {
              if (!tab) return;
              e.dataTransfer.setData(TAB_MIME, tab.id);
              e.dataTransfer.effectAllowed = "move";
              onDragChange("tab");
            }}
            onDragEnd={() => onDragChange(null)}
            className={clsx(
              "group/pin flex h-7 w-full cursor-default items-center gap-2 pr-1 pl-2 text-[13px] outline-none select-none focus-visible:ring-2 focus-visible:ring-keel focus-visible:ring-inset",
              shown ? "bg-neutral-200/50 text-neutral-900" : tab ? "text-neutral-900 hover:bg-neutral-200/60" : "text-neutral-600 hover:bg-neutral-200/60",
              tab?.id === focusedId && "bg-neutral-200 font-medium",
            )}
          >
            {pane && state.layout ? (
              <span className="text-neutral-700"><LayoutIcon shape={state.layout.root} paneId={pane.id} size={16} /></span>
            ) : (
              <Icon size={13} className={clsx("shrink-0", tab ? "text-neutral-700" : "text-neutral-400")} />
            )}
            <span className="min-w-0 flex-1 truncate">
              {pin.secId && <span className="font-mono text-[12px]">{pin.secId} </span>}
              {pin.title}
            </span>
            {tab && (
              <button
                type="button"
                aria-label={`Close ${pin.title}`}
                title="Close. It stays pinned"
                onClick={(e) => {
                  e.stopPropagation();
                  dispatch({ type: "close", id: tab.id });
                }}
                className={clsx("flex h-5 w-5 shrink-0 items-center justify-center text-neutral-500 hover:bg-neutral-300/70 hover:text-neutral-900", shown ? "opacity-100" : "opacity-0 group-hover/pin:opacity-100")}
              >
                <X size={13} />
              </button>
            )}
          </div>
        );
      })}
      {pins.length === 0 && <p className="px-2 py-1 text-[12px] leading-5 text-neutral-500">{empty}</p>}
      {menu && <Menu {...menu} onClose={() => setMenu(null)} />}
    </div>
  );
}
