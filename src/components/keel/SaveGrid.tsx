/* Keel — "Save grid to My grids": keeps the grid on screen as a reusable grid.
 *
 * - Hangs from the grid's Save button, like the screen layout picker hangs
 *   from its button. A name, the folder in My grids, and what to keep.
 * - "What it keeps" lists only what is set now (columns always), each with a
 *   tick, so the user sees exactly what the saved grid will open with.
 * - A name already in My grids replaces that grid; the button says so.
 * - The footnote says where it will appear and how screen layouts use it,
 *   which is how the three levels (column layout, grid, screen layout) meet. */

import { Columns3, Table2 } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Checkbox } from "./form";
import { DEFAULT_GRID, EMPTY_COLUMNS, FOLDERS, MY_FOLDER, useSaved, type GridState } from "./gridStore";
import { inputCls } from "./tokens";
import { Button } from "./ui";

type Part = "columns" | "sorting" | "columnFilters" | "globalFilter" | "query" | "status";

export type SaveSummary = {
  /** e.g. "14 of 16 shown, reordered". */
  columns: string;
  /** Name of the column layout in use, if the columns match one. */
  columnLayout?: string;
  sorting?: string;
  columnFilters?: string;
  globalFilter?: string;
  query?: string;
  status?: string;
};

export function SaveGridPopover({
  at,
  anchor,
  suggestedName,
  folder,
  state,
  summary,
  onSave,
  onClose,
}: {
  at: { right: number; top: number };
  /** The button it hangs from: a click on it is not a click outside. */
  anchor: HTMLElement | null;
  suggestedName: string;
  folder?: string;
  state: GridState;
  summary: SaveSummary;
  onSave: (name: string, folder: string, state: GridState) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const { grids } = useSaved();
  const [name, setName] = useState(suggestedName);
  const [where, setWhere] = useState(folder ?? MY_FOLDER);
  const [keep, setKeep] = useState<Record<Part, boolean>>({ columns: true, sorting: true, columnFilters: true, globalFilter: true, query: true, status: true });
  const replaces = grids.find((g) => !g.override && g.name.toLowerCase() === name.trim().toLowerCase());

  useEffect(() => {
    const down = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !anchor?.contains(t)) onClose();
    };
    window.addEventListener("mousedown", down);
    return () => window.removeEventListener("mousedown", down);
  }, [onClose, anchor]);

  const parts: { part: Part; label: string; detail?: string; icon?: ReactNode }[] = [
    { part: "columns", label: "Columns", detail: summary.columnLayout ? `${summary.columnLayout} · ${summary.columns}` : summary.columns, icon: <Columns3 size={12} /> },
    { part: "sorting", label: "Sort", detail: summary.sorting },
    { part: "columnFilters", label: "Column filters", detail: summary.columnFilters },
    { part: "globalFilter", label: "Search", detail: summary.globalFilter },
    { part: "query", label: "Advanced filter", detail: summary.query },
    { part: "status", label: "Status", detail: summary.status },
  ];
  const shown = parts.filter((p) => p.part === "columns" || p.detail);

  const save = () => {
    const n = name.trim();
    if (!n) return;
    onSave(n, where, {
      columns: keep.columns ? state.columns : EMPTY_COLUMNS,
      columnLayoutId: keep.columns ? state.columnLayoutId : undefined,
      sorting: keep.sorting ? state.sorting : DEFAULT_GRID.sorting,
      columnFilters: keep.columnFilters ? state.columnFilters : DEFAULT_GRID.columnFilters,
      globalFilter: keep.globalFilter ? state.globalFilter : DEFAULT_GRID.globalFilter,
      query: keep.query ? state.query : DEFAULT_GRID.query,
      status: keep.status ? state.status : DEFAULT_GRID.status,
    });
  };

  return (
    <form
      ref={ref}
      role="dialog"
      aria-label="Save grid to My grids"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
      style={{ right: at.right, top: at.top, maxHeight: `calc(100vh - ${at.top + 12}px)` }}
      className="fixed z-[100] flex w-[340px] max-w-[calc(100vw-24px)] flex-col overflow-y-auto border border-neutral-200 bg-white text-neutral-900 shadow-xl shadow-black/10"
    >
      <header className="flex items-center gap-2 border-b border-neutral-200 px-3 py-2.5">
        <Table2 size={14} className="text-neutral-500" />
        <h2 className="text-[13px] font-semibold">Save grid to My grids</h2>
      </header>

      <div className="flex flex-col gap-3 px-3 py-3">
        <label className="block">
          <span className="mb-1 block text-[12px] font-medium text-neutral-700">Name</span>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} onFocus={(e) => e.target.select()} className={inputCls} />
        </label>
        <label className="block">
          <span className="mb-1 block text-[12px] font-medium text-neutral-700">Folder in My grids</span>
          <select value={where} onChange={(e) => setWhere(e.target.value)} className={inputCls}>
            {FOLDERS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </label>

        <fieldset>
          <legend className="mb-1 text-[12px] font-medium text-neutral-700">What it keeps</legend>
          <ul className="flex flex-col gap-1.5">
            {shown.map((p) => (
              <li key={p.part} className="flex items-start gap-2">
                <span className="mt-0.5">
                  <Checkbox aria-label={p.label} checked={keep[p.part]} onChange={(v) => setKeep((k) => ({ ...k, [p.part]: v }))} />
                </span>
                <span className="min-w-0 flex-1 text-[13px] leading-5">
                  <span className="flex items-center gap-1.5">
                    {p.label}
                    {p.icon && <span className="text-neutral-400">{p.icon}</span>}
                  </span>
                  <span className={keep[p.part] ? "block text-[11.5px] leading-4 text-neutral-500" : "block text-[11.5px] leading-4 text-neutral-400 line-through"}>{p.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          {shown.length === 1 && <p className="mt-1.5 text-[11.5px] leading-4 text-neutral-500">No sort, filters or search are set, so only the columns are kept.</p>}
        </fieldset>
      </div>

      <p className="border-t border-neutral-100 px-3 py-2 text-[11.5px] leading-4 text-neutral-500">
        Opens from My grids in the sidebar. A screen layout with this grid in a pane opens it the same way.
      </p>
      <footer className="flex justify-end gap-2 border-t border-neutral-200 px-3 py-2">
        <Button size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" variant="primary" type="submit" disabled={!name.trim()}>
          {replaces ? `Replace "${replaces.name}"` : "Save to My grids"}
        </Button>
      </footer>
    </form>
  );
}
