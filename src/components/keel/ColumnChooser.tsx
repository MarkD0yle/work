/* Keel — column chooser: which columns a table shows, and in what order.
 *
 * - Two lists: Selected (shown, in order) and Available (hidden). Add and
 *   Remove move the highlighted columns between them; a double-click or
 *   Enter moves one column.
 * - Click highlights a column; Ctrl/⌘-click adds to the highlight and
 *   Shift-click takes a run. Up and Down (Alt+↑/↓) reorder Selected.
 * - Pinned columns are always shown and keep their place, so they are listed
 *   as locked.
 * - Column layout, at the top, applies a saved set of columns (shown, order,
 *   widths); the field at the bottom saves the columns here as one. Column
 *   layouts work on any grid, and a saved grid remembers which one it uses.
 * - Nothing changes until Apply. Cancel or Esc leaves the table as it was.
 * - A side panel beside the table, like Notes: the table stays in view. */

import clsx from "clsx";
import { ArrowDown, ArrowUp, ChevronsDown, ChevronsUp, Columns3, Lock, Search, Trash2 } from "lucide-react";
import type { MRT_RowData, MRT_TableInstance } from "material-react-table";
import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { columnsKey, deleteColumnLayout, saveColumnLayout, useSaved, type ColumnState } from "./gridStore";
import { inputCls } from "./tokens";
import { Button, IconButton, SideFrame } from "./ui";

type Col = { id: string; label: string; locked: boolean };
type Side = "selected" | "available";

export function ColumnChooser<T extends MRT_RowData>({
  table,
  onClose,
  onNotify,
  saveFirst,
}: {
  table: MRT_TableInstance<T>;
  onClose: () => void;
  onNotify?: (msg: string) => void;
  /** Opened to save a column layout: the name field has the focus. */
  saveFirst?: boolean;
}) {
  const layouts = useSaved().columnLayouts;
  /* Data columns in the table's current order. MRT's own columns (tick box, row menu) are not the user's to choose. */
  const cols = useMemo<Col[]>(() => {
    const byId = new Map(table.getAllLeafColumns().map((c) => [c.id, c]));
    return currentOrder(table)
      .map((id) => byId.get(id))
      .filter((c) => c !== undefined && !c.id.startsWith("mrt-"))
      .map((c) => ({ id: c!.id, label: typeof c!.columnDef.header === "string" ? c!.columnDef.header : c!.id, locked: !!c!.getIsPinned() }));
    // Read once when the panel opens: the draft below is what changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const label = useMemo(() => new Map(cols.map((c) => [c.id, c])), [cols]);

  const [selected, setSelected] = useState(() => cols.filter((c) => c.locked || table.getColumn(c.id).getIsVisible()).map((c) => c.id));
  const [sizing, setSizing] = useState<Record<string, number>>(() => table.getState().columnSizing);
  const [layoutName, setLayoutName] = useState("");
  const [query, setQuery] = useState("");
  const [hi, setHi] = useState<{ side: Side; ids: string[]; anchor?: string }>({ side: "selected", ids: [] });

  /* Available keeps the table's own column order, so a column goes back where it came from. */
  const available = cols.filter((c) => !selected.includes(c.id)).map((c) => c.id);
  const match = (id: string) => label.get(id)!.label.toLowerCase().includes(query.trim().toLowerCase());
  const shown = { selected: selected.filter(match), available: available.filter(match) };

  const movable = (side: Side) => (hi.side === side ? hi.ids.filter((id) => !label.get(id)!.locked) : []);
  const add = (ids = movable("available")) => {
    if (!ids.length) return;
    setSelected((s) => [...s, ...ids.filter((id) => !s.includes(id))]);
    setHi({ side: "selected", ids, anchor: ids[0] });
  };
  const remove = (ids = movable("selected")) => {
    if (!ids.length) return;
    setSelected((s) => s.filter((id) => !ids.includes(id)));
    setHi({ side: "available", ids, anchor: ids[0] });
  };
  /* Moves the highlighted selected columns one place, past any locked column. */
  const shift = (by: -1 | 1) => {
    const ids = movable("selected");
    if (!ids.length) return;
    setSelected((s) => {
      const next = [...s];
      const order = by < 0 ? next.map((_, i) => i) : next.map((_, i) => next.length - 1 - i);
      for (const i of order) {
        const j = i + by;
        if (!ids.includes(next[i]) || j < 0 || j >= next.length || ids.includes(next[j]) || label.get(next[j])!.locked) continue;
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
  };
  const canShift = (by: -1 | 1) => {
    const ids = movable("selected");
    return ids.some((id) => {
      const j = selected.indexOf(id) + by;
      return j >= 0 && j < selected.length && !ids.includes(selected[j]) && !label.get(selected[j])!.locked;
    });
  };

  /* The draft as a column layout, in the form gridStore compares and saves. */
  const defined = table.getAllLeafColumns().map((c) => c.id).filter((id) => label.has(id));
  const asColumns = (): ColumnState => {
    const order = [...selected, ...available];
    return {
      visibility: Object.fromEntries(available.map((id) => [id, false])),
      order: order.join() === defined.join() ? [] : order,
      sizing,
    };
  };
  const [opened] = useState(() => columnsKey(asColumns()));
  const current = layouts.find((l) => columnsKey(l.columns) === columnsKey(asColumns()));
  const isDefault = columnsKey(asColumns()) === columnsKey({ visibility: {}, order: [], sizing: {} });
  /* Fill the draft from a column layout. Columns it does not know (added since) are shown at the end. */
  const applyLayout = (c: ColumnState) => {
    const order = c.order.length ? [...c.order.filter((id) => label.has(id)), ...defined.filter((id) => !c.order.includes(id))] : defined;
    setSelected(order.filter((id) => label.get(id)!.locked || c.visibility[id] !== false));
    setSizing(c.sizing);
    setHi({ side: "selected", ids: [] });
  };
  const nameTaken = layouts.some((l) => l.name.toLowerCase() === layoutName.trim().toLowerCase());

  const apply = () => {
    const hidden = new Set(available);
    table.setColumnSizing(sizing);
    table.setColumnVisibility((v) => ({ ...v, ...Object.fromEntries(cols.map((c) => [c.id, !hidden.has(c.id)])) }));
    /* Selected first, in the chosen order, then hidden columns; MRT's own columns keep their slots. */
    const seq = [...selected, ...available];
    let k = 0;
    table.setColumnOrder(currentOrder(table).map((id) => (label.has(id) ? seq[k++] : id)));
    onClose();
  };
  const reset = () => {
    setSelected(cols.map((c) => c.id));
    setHi({ side: "selected", ids: [] });
  };
  const saveLayout = () => {
    const n = layoutName.trim();
    if (!n || !selected.length) return;
    saveColumnLayout(n, asColumns());
    onNotify?.(`Column layout "${n}" saved`);
    apply();
  };

  const pick = (side: Side, id: string, e: { metaKey: boolean; ctrlKey: boolean; shiftKey: boolean }) => {
    const list = shown[side];
    if (e.shiftKey && hi.side === side && hi.anchor) {
      const [a, b] = [list.indexOf(hi.anchor), list.indexOf(id)].sort((x, y) => x - y);
      setHi({ side, ids: list.slice(a, b + 1), anchor: hi.anchor });
    } else if ((e.metaKey || e.ctrlKey) && hi.side === side) {
      setHi({ side, ids: hi.ids.includes(id) ? hi.ids.filter((x) => x !== id) : [...hi.ids, id], anchor: id });
    } else setHi({ side, ids: [id], anchor: id });
  };

  const keys = (side: Side) => (e: KeyboardEvent) => {
    const list = shown[side];
    const at = hi.side === side && hi.anchor ? list.indexOf(hi.anchor) : -1;
    if (side === "selected" && e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      shift(e.key === "ArrowUp" ? -1 : 1);
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const id = list[Math.min(list.length - 1, Math.max(0, at + (e.key === "ArrowUp" ? -1 : 1)))];
      if (id) pick(side, id, e);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (side === "selected") remove();
      else add();
    }
  };

  const changed = columnsKey(asColumns()) !== opened;

  return (
    <aside
      aria-label="Choose columns"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
      className="absolute inset-y-0 right-0 z-[45] flex w-[340px] max-w-full flex-col border-l border-neutral-200 bg-white shadow-xl shadow-black/10 @4xl:static @4xl:shrink-0 @4xl:shadow-none"
    >
      <SideFrame
        title="Columns"
        closeLabel="Close columns (Esc)"
        onClose={onClose}
        footer={
          <>
            <Button size="sm" variant="ghost" className="mr-auto" onClick={reset}>
              Show all
            </Button>
            <Button size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" disabled={!changed || selected.length === 0} onClick={apply}>
              Apply
            </Button>
          </>
        }
      >
        <div className="absolute inset-0 flex flex-col gap-3 overflow-y-auto p-3">
          <div>
            <label htmlFor="column-layout" className="mb-1 flex items-center gap-1.5 text-[12px] font-medium text-neutral-700">
              <Columns3 size={13} className="text-neutral-500" /> Column layout
            </label>
            <div className="flex gap-1">
              <select
                id="column-layout"
                value={current?.id ?? (isDefault ? "default" : "custom")}
                onChange={(e) => {
                  const l = layouts.find((x) => x.id === e.target.value);
                  applyLayout(l ? l.columns : { visibility: {}, order: [], sizing: {} });
                }}
                className={clsx(inputCls, "min-w-0 flex-1")}
              >
                {!current && !isDefault && <option value="custom">Custom (not saved)</option>}
                <option value="default">Default: every column</option>
                {layouts.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
              {current && (
                <IconButton
                  size="md"
                  label={`Delete column layout ${current.name}`}
                  onClick={() => {
                    deleteColumnLayout(current.id);
                    onNotify?.(`Column layout "${current.name}" deleted`);
                  }}
                >
                  <Trash2 size={14} />
                </IconButton>
              )}
            </div>
          </div>

          <label className="relative block">
            <Search size={14} className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-neutral-400" />
            <input autoFocus={!saveFirst} type="search" placeholder="Find a column" aria-label="Find a column" value={query} onChange={(e) => setQuery(e.target.value)} className={clsx(inputCls, "pl-7")} />
          </label>

          <ColumnList
            title="Selected"
            count={selected.length}
            side="selected"
            ids={shown.selected}
            empty={query ? `No selected column matches “${query}”.` : "No columns selected. Add at least one."}
            label={label}
            hi={hi}
            onPick={pick}
            onMove={(id) => remove([id])}
            onKeyDown={keys("selected")}
            actions={
              <>
                <IconButton label="Move up (Alt+↑)" disabled={!canShift(-1)} onClick={() => shift(-1)}>
                  <ArrowUp size={14} />
                </IconButton>
                <IconButton label="Move down (Alt+↓)" disabled={!canShift(1)} onClick={() => shift(1)}>
                  <ArrowDown size={14} />
                </IconButton>
              </>
            }
          />

          <div className="flex justify-center gap-2">
            <Button size="sm" icon={<ChevronsUp size={13} />} disabled={!movable("available").length} onClick={() => add()}>
              Add
            </Button>
            <Button size="sm" icon={<ChevronsDown size={13} />} disabled={!movable("selected").length} onClick={() => remove()}>
              Remove
            </Button>
          </div>

          <ColumnList
            title="Available"
            count={available.length}
            side="available"
            ids={shown.available}
            empty={query ? `No available column matches “${query}”.` : "Every column is shown."}
            label={label}
            hi={hi}
            onPick={pick}
            onMove={(id) => add([id])}
            onKeyDown={keys("available")}
          />

          <form
            className="border-t border-neutral-200 pt-3"
            onSubmit={(e) => {
              e.preventDefault();
              saveLayout();
            }}
          >
            <label htmlFor="column-layout-name" className="mb-1 block text-[12px] font-medium text-neutral-700">
              Save these columns as a column layout
            </label>
            <div className="flex gap-1">
              <input
                id="column-layout-name"
                autoFocus={saveFirst}
                value={layoutName}
                onChange={(e) => setLayoutName(e.target.value)}
                placeholder={current?.name ?? "Name, e.g. Settlement check"}
                className={clsx(inputCls, "min-w-0 flex-1")}
              />
              <Button type="submit" disabled={!layoutName.trim() || !selected.length}>
                {nameTaken ? "Replace" : "Save"}
              </Button>
            </div>
            <p className="mt-1 text-[11.5px] leading-4 text-neutral-500">Use it on any grid. Saving the grid keeps its column layout with it.</p>
          </form>
        </div>
      </SideFrame>
    </aside>
  );
}

function ColumnList({
  title, count, side, ids, empty, label, hi, onPick, onMove, onKeyDown, actions,
}: {
  title: string;
  count: number;
  side: Side;
  ids: string[];
  empty: string;
  label: Map<string, Col>;
  hi: { side: Side; ids: string[] };
  onPick: (side: Side, id: string, e: { metaKey: boolean; ctrlKey: boolean; shiftKey: boolean }) => void;
  onMove: (id: string) => void;
  onKeyDown: (e: KeyboardEvent) => void;
  actions?: ReactNode;
}) {
  const box = useRef<HTMLUListElement>(null);
  const headId = `cols-${side}`;
  return (
    <section className="flex min-h-0 flex-col border border-neutral-200">
      <header className="flex h-9 shrink-0 items-center gap-1 border-b border-neutral-200 bg-neutral-50 pr-1 pl-3">
        <h3 id={headId} className="flex-1 text-[12px] font-semibold text-neutral-700">
          {title} <span className="ml-1 font-normal text-neutral-400">{count}</span>
        </h3>
        {actions}
      </header>
      <ul
        ref={box}
        role="listbox"
        aria-labelledby={headId}
        aria-multiselectable
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="max-h-[260px] min-h-[72px] overflow-y-auto py-1 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-keel"
      >
        {ids.length === 0 && <li className="px-3 py-3 text-[12px] text-neutral-500">{empty}</li>}
        {ids.map((id) => {
          const c = label.get(id)!;
          const on = hi.side === side && hi.ids.includes(id);
          return (
            <li
              key={id}
              role="option"
              aria-selected={on}
              aria-disabled={c.locked || undefined}
              title={c.locked ? "Pinned columns are always shown" : "Double-click to move"}
              onMouseDown={(e) => {
                if (e.shiftKey) e.preventDefault(); // no text selection on Shift-click
              }}
              onClick={(e) => {
                onPick(side, id, e);
                box.current?.focus();
              }}
              onDoubleClick={() => !c.locked && onMove(id)}
              className={clsx(
                "flex h-7 cursor-default items-center gap-2 px-3 text-[13px] select-none",
                on ? "bg-neutral-200 text-neutral-950" : "text-neutral-800 hover:bg-neutral-50",
                c.locked && "text-neutral-500",
              )}
            >
              <span className="min-w-0 flex-1 truncate">{c.label}</span>
              {c.locked && <Lock size={12} className="shrink-0 text-neutral-400" aria-label="Pinned" />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* The table's column order, or definition order when none has been set. */
function currentOrder<T extends MRT_RowData>(table: MRT_TableInstance<T>) {
  const order = table.getState().columnOrder;
  const all = table.getAllLeafColumns().map((c) => c.id);
  return order.length ? [...order, ...all.filter((id) => !order.includes(id))] : all;
}
