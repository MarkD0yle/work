/* Keel — lookup panel.
 *
 * Opens from a lookup field's button, docked to the right of the record. It is
 * modal to the form: the form dims and waits until a row is chosen or the
 * panel is closed. Type to filter, arrow keys to move, Enter or a double-click
 * to choose. */

import { MaterialReactTable, useMaterialReactTable, type MRT_ColumnDef } from "material-react-table";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Select, TextInput } from "./form";
import { LOOKUPS, LookupContext, type LookupRequest, type LookupRow } from "./lookupData";
import { subGridOptions } from "./tableOptions";
import { Button, SideFrame } from "./ui";

/** Gives the lookup fields inside it a panel to open. */
export function LookupHost({ children, onPick }: { children: ReactNode; /** A pick changes the record without a change event. */ onPick?: () => void }) {
  const [request, setRequest] = useState<LookupRequest | null>(null);
  return (
    <LookupContext.Provider value={setRequest}>
      {children}
      {request && <LookupPanel request={{ ...request, onPick: (row) => { request.onPick(row); onPick?.(); } }} onClose={() => setRequest(null)} />}
    </LookupContext.Provider>
  );
}

function LookupPanel({ request, onClose }: { request: LookupRequest; onClose: () => void }) {
  const set = LOOKUPS[request.kind];
  const [by, setBy] = useState(set.code);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const search = useRef<HTMLDivElement>(null);
  useEffect(() => search.current?.querySelector("input")?.focus(), []);

  const key = by === set.code ? "code" : "name";
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return set.rows.filter((r) => !s || r[key].toLowerCase().includes(s)).sort((a, b) => a[key].localeCompare(b[key]));
  }, [set, key, q]);
  const current = rows.find((r) => r.code === picked);

  const choose = (row?: LookupRow) => {
    if (!row) return;
    request.onPick(row);
    onClose();
  };
  const step = (by: 1 | -1) => {
    const i = rows.findIndex((r) => r.code === picked);
    const next = rows[Math.max(0, Math.min(rows.length - 1, i + by))];
    if (next) setPicked(next.code);
  };

  const columns = useMemo<MRT_ColumnDef<LookupRow>[]>(
    () => [
      { accessorKey: "code", header: set.code, size: 150, Cell: ({ row }) => <span className="font-mono text-[12px]">{row.original.code}</span> },
      { accessorKey: "name", header: set.name, size: 260 },
    ],
    [set],
  );
  const table = useMaterialReactTable({
    ...subGridOptions<LookupRow>(`Nothing matches “${q}”.`),
    columns,
    data: rows,
    getRowId: (r) => r.code,
    muiTableBodyRowProps: ({ row }) => ({
      "aria-selected": row.id === picked,
      onClick: () => setPicked(row.id),
      onDoubleClick: () => choose(row.original),
      sx: { cursor: "pointer", ...(row.id === picked && { "& td": { backgroundColor: "var(--color-neutral-200) !important" } }) }, // same mark as the grid's current row
    }),
  });

  return (
    <>
      <div className="absolute inset-0 z-40 bg-neutral-950/20" onMouseDown={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={set.title}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            onClose();
          }
        }}
        className="absolute inset-y-0 right-0 z-[45] flex w-[460px] max-w-full flex-col border-l border-neutral-200 bg-white shadow-xl shadow-black/10"
      >
        <SideFrame
          title={set.title}
          onClose={onClose}
          footer={
            <>
              <span className="mr-auto text-[12px] text-neutral-500">{rows.length} of {set.rows.length}</span>
              <Button onClick={onClose}>Cancel</Button>
              <Button variant="primary" disabled={!current} onClick={() => choose(current)}>OK</Button>
            </>
          }
        >
          <div className="flex h-full flex-col">
            <div className="flex shrink-0 items-center gap-2 border-b border-neutral-200 px-3 py-2">
              <span className="shrink-0 text-[12px] text-neutral-500">Find by</span>
              <span className="w-36 shrink-0">
                <Select aria-label="Find by" value={by} onChange={setBy} options={[set.code, set.name]} />
              </span>
              <div
                ref={search}
                className="min-w-0 flex-1"
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    step(e.key === "ArrowDown" ? 1 : -1);
                  }
                  if (e.key === "Enter") choose(current ?? (rows.length === 1 ? rows[0] : undefined));
                }}
              >
                <TextInput aria-label={`Search by ${by.toLowerCase()}`} placeholder="Type to filter" value={q} onChange={(e) => setQ(e.target.value)} />
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <MaterialReactTable table={table} />
            </div>
          </div>
        </SideFrame>
      </aside>
    </>
  );
}
