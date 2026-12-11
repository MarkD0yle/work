/* Keel — sub-grids: the small tables inside a record's form.
 *
 * - SubGrid: a panel holding a table of rows that already exist (accounting
 *   bases, price settings, a matrix of settings).
 * - EditableGrid: a list the user builds. Add puts in a row, ticking rows and
 *   choosing Delete removes them. With no rows it still shows its columns, so
 *   you can see what a row will hold before adding one.
 *
 * Both use the shared Material React Table defaults (tokens.ts). */

import { Plus, Trash2 } from "lucide-react";
import { MaterialReactTable, useMaterialReactTable, type MRT_ColumnDef, type MRT_RowData, type MRT_RowSelectionState } from "material-react-table";
import { useMemo, useState, type ReactNode } from "react";
import { NumberInput, Select, TextInput } from "./form";
import { Panel } from "./record";
import { subGridOptions } from "./tableOptions";
import { Button } from "./ui";

export function SubGrid<T extends MRT_RowData>({
  title,
  actions,
  columns,
  data,
  empty = "No rows.",
  getRowId,
}: {
  title: ReactNode;
  /** Controls at the right of the panel header. */
  actions?: ReactNode;
  columns: MRT_ColumnDef<T>[];
  data: T[];
  /** Shown under the column headers when there are no rows. */
  empty?: ReactNode;
  /** Give rows a stable id when they can be reordered, so their inputs move with them. */
  getRowId?: (row: T) => string;
}) {
  const table = useMaterialReactTable({ ...subGridOptions<T>(empty), columns, data, getRowId });
  return (
    <Panel title={title} actions={actions}>
      <MaterialReactTable table={table} />
    </Panel>
  );
}

/** A column of an editable grid. Each cell is a text input, or a select when `options` is given. */
export type EditColumn = { key: string; header: string; width: number; options?: string[]; num?: boolean };

type Row = { id: number };

export function EditableGrid({ title, columns, empty, readOnly }: { title: string; columns: EditColumn[]; empty: string; readOnly?: boolean }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [next, setNext] = useState(1);
  const [picked, setPicked] = useState<MRT_RowSelectionState>({});
  const pickedCount = Object.values(picked).filter(Boolean).length;

  const add = () => {
    setRows((r) => [...r, { id: next }]);
    setNext((n) => n + 1);
  };
  const remove = () => {
    setRows((r) => r.filter((x) => !picked[String(x.id)]));
    setPicked({});
  };

  const cols = useMemo<MRT_ColumnDef<Row>[]>(
    () =>
      columns.map((c) => ({
        id: c.key,
        header: c.header,
        size: c.width,
        Cell: () =>
          c.options ? <Select cell aria-label={c.header} options={c.options} /> : c.num ? <NumberInput cell aria-label={c.header} /> : <TextInput cell aria-label={c.header} />,
      })),
    [columns],
  );

  const table = useMaterialReactTable({
    ...subGridOptions<Row>(empty),
    columns: cols,
    data: rows,
    getRowId: (r) => String(r.id),
    enableRowSelection: !readOnly,
    onRowSelectionChange: setPicked,
    state: { rowSelection: picked },
    displayColumnDefOptions: { "mrt-row-select": { size: 40 } },
  });

  return (
    <Panel
      title={
        <>
          {title} {rows.length > 0 && <span className="ml-1 font-normal text-neutral-400">{rows.length}</span>}
        </>
      }
      actions={
        !readOnly && (
          <div className="flex items-center gap-1">
            {pickedCount > 0 && (
              <Button size="sm" variant="ghost" icon={<Trash2 size={13} />} onClick={remove}>
                Delete {pickedCount}
              </Button>
            )}
            <Button size="sm" variant="ghost" icon={<Plus size={13} />} onClick={add}>
              Add
            </Button>
          </div>
        )
      }
    >
      <MaterialReactTable table={table} />
    </Panel>
  );
}
