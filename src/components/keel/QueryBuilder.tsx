/* Keel — advanced filter: a query builder for a table's rows.
 *
 * - Conditions are field · operator · value. A group matches when all (AND) or
 *   any (OR) of its conditions do; groups nest MAX_DEPTH deep for logic such
 *   as "Asset class is Options and (Units > 1,000 or Not posted)".
 * - The words between conditions ("and", "or") say how they combine, so the
 *   query reads as a sentence down the panel.
 * - The footer counts the rows the draft would leave, before you apply it.
 * - Unfinished conditions are skipped and marked, never treated as false.
 * - Nothing changes until Apply (Ctrl/⌘ Enter). Cancel or Esc leaves the
 *   table as it was. A side panel beside the table, like Notes and Columns. */

import clsx from "clsx";
import { Check, FolderPlus, Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { MAX_DEPTH, OPS, isComplete, matches, newCondition, newGroup, prune, type Condition, type Group, type Join, type Node, type Op, type QueryField } from "./query";
import { inputCls } from "./tokens";
import { Button, IconButton, Segmented, SideFrame } from "./ui";

export function QueryBuilder<T>({
  fields,
  rows,
  value,
  onApply,
  onClose,
}: {
  fields: QueryField<T>[];
  /** Rows the query runs over, for the live match count. */
  rows: T[];
  /** The query applied now, if any. */
  value: Group | null;
  /** Gets the query with unfinished conditions removed, or null for none. */
  onApply: (query: Group | null) => void;
  onClose: () => void;
}) {
  const byKey = useMemo(() => new Map(fields.map((f) => [f.key as string, f])), [fields]);
  const [draft, setDraft] = useState<Group>(() => value ?? newGroup("and", [newCondition(fields[0])]));

  const hits = useMemo(() => rows.filter((r) => matches(draft, r, byKey)).length, [rows, draft, byKey]);

  const edit = (id: string, fn: (n: Node) => Node | null) => setDraft((g) => change(g, id, fn) as Group);
  const apply = () => {
    onApply(prune(draft, byKey));
    onClose();
  };

  return (
    <aside
      aria-label="Advanced filter"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) apply();
      }}
      className="absolute inset-y-0 right-0 z-[45] flex w-[420px] max-w-full flex-col border-l border-neutral-200 bg-white shadow-xl shadow-black/10 @4xl:static @4xl:shrink-0 @4xl:shadow-none"
    >
      <SideFrame
        title="Advanced filter"
        closeLabel="Close filter (Esc)"
        onClose={onClose}
        footer={
          <>
            <span className="mr-auto text-[12px] text-neutral-500" aria-live="polite">
              <span className="k-num font-medium text-neutral-900">{hits.toLocaleString("en-US")}</span> of {rows.length.toLocaleString("en-US")} rows match
            </span>
            <Button size="sm" variant="ghost" onClick={() => setDraft(newGroup("and", [newCondition(fields[0])]))}>
              Clear
            </Button>
            <Button size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" onClick={apply}>
              Apply
            </Button>
          </>
        }
      >
        <div className="absolute inset-0 overflow-y-auto p-3">
          <GroupBox group={draft} depth={0} fields={fields} byKey={byKey} edit={edit} />
        </div>
      </SideFrame>
    </aside>
  );
}

type Edit = (id: string, fn: (n: Node) => Node | null) => void;

function GroupBox<T>({ group, depth, fields, byKey, edit }: { group: Group; depth: number; fields: QueryField<T>[]; byKey: Map<string, QueryField<T>>; edit: Edit }) {
  const add = (node: Node) => edit(group.id, (g) => ({ ...(g as Group), items: [...(g as Group).items, node] }));
  return (
    <section aria-label={depth ? "Condition group" : "Conditions"} className={clsx(depth > 0 && "border border-neutral-200 bg-neutral-50/60 p-2")}>
      <header className="mb-2 flex items-center gap-2">
        <span className="text-[12px] text-neutral-600">Match</span>
        <Segmented<Join>
          size="sm"
          value={group.join}
          onChange={(join) => edit(group.id, (g) => ({ ...(g as Group), join }))}
          options={[
            { value: "and", label: "All" },
            { value: "or", label: "Any" },
          ]}
        />
        <span className="flex-1 text-[12px] text-neutral-600">of {depth ? "these" : "the following"}</span>
        {depth > 0 && (
          <IconButton label="Remove group" onClick={() => edit(group.id, () => null)}>
            <X size={14} />
          </IconButton>
        )}
      </header>

      {group.items.length === 0 && <p className="py-2 text-[12px] text-neutral-500">No conditions. Every row matches.</p>}
      <ol className="flex flex-col">
        {group.items.map((n, i) => (
          <li key={n.id}>
            {i > 0 && (
              <div className="flex items-center gap-2 py-1 pl-2" aria-hidden>
                <span className="text-[11px] font-semibold tracking-wide text-neutral-400 uppercase">{group.join}</span>
                <span className="h-px flex-1 bg-neutral-100" />
              </div>
            )}
            {n.kind === "rule" ? (
              <ConditionRow cond={n} fields={fields} field={byKey.get(n.field)!} edit={edit} />
            ) : (
              <GroupBox group={n} depth={depth + 1} fields={fields} byKey={byKey} edit={edit} />
            )}
          </li>
        ))}
      </ol>

      <div className="mt-2 flex gap-1">
        <Button size="sm" variant="ghost" icon={<Plus size={13} />} onClick={() => add(newCondition(fields[0]))}>
          Condition
        </Button>
        {depth < MAX_DEPTH && (
          <Button size="sm" variant="ghost" icon={<FolderPlus size={13} />} onClick={() => add(newGroup(group.join === "and" ? "or" : "and", [newCondition(fields[0])]))}>
            Group
          </Button>
        )}
      </div>
    </section>
  );
}

const sel = clsx(inputCls, "h-7 min-w-0");

function ConditionRow<T>({ cond, fields, field, edit }: { cond: Condition; fields: QueryField<T>[]; field: QueryField<T>; edit: Edit }) {
  const set = (patch: Partial<Condition>) => edit(cond.id, (c) => ({ ...(c as Condition), ...patch }));
  const done = isComplete(cond, field.kind);
  const needsValue = cond.op !== "empty" && cond.op !== "notEmpty";
  const inputType = field.kind === "date" ? "date" : "text";
  /* The data holds MM/DD/YYYY; the date input wants YYYY-MM-DD. Values are stored as the input gives them. */
  const valueInput = (v: string, onChange: (v: string) => void, label: string) => (
    <input
      type={inputType}
      inputMode={field.kind === "number" ? "decimal" : undefined}
      aria-label={label}
      placeholder={field.kind === "number" ? "0" : "Value"}
      value={v}
      onChange={(e) => onChange(e.target.value)}
      className={clsx(sel, "flex-1", field.kind === "number" && "text-right tabular-nums")}
    />
  );

  return (
    <div className={clsx("border-l-2 py-1 pl-2", done ? "border-transparent" : "border-amber-400")}>
      <div className="flex items-center gap-1">
        <select
          aria-label="Field"
          value={cond.field}
          onChange={(e) => {
            const f = fields.find((x) => x.key === e.target.value)!;
            /* A field of another kind has other operators: start that condition afresh. */
            set(f.kind === field.kind ? { field: f.key, values: [] } : { ...newCondition(f), id: cond.id });
          }}
          className={clsx(sel, "!w-[132px] shrink-0")}
        >
          {fields.map((f) => (
            <option key={f.key} value={f.key}>
              {f.label}
            </option>
          ))}
        </select>
        <select aria-label="Operator" value={cond.op} onChange={(e) => set({ op: e.target.value as Op })} className={clsx(sel, "flex-1")}>
          {OPS[field.kind].map((o) => (
            <option key={o.op} value={o.op}>
              {o.label}
            </option>
          ))}
        </select>
        <IconButton label="Remove condition" onClick={() => edit(cond.id, () => null)}>
          <X size={14} />
        </IconButton>
      </div>

      {needsValue && field.kind !== "choice" && (
        <div className="mt-1 flex items-center gap-1 pr-8">
          {valueInput(cond.value, (value) => set({ value }), "Value")}
          {cond.op === "between" && (
            <>
              <span className="text-[12px] text-neutral-500">and</span>
              {valueInput(cond.value2, (value2) => set({ value2 }), "Second value")}
            </>
          )}
        </div>
      )}

      {needsValue && field.kind === "choice" && (
        <div role="group" aria-label={`${field.label} values`} className="mt-1 flex max-h-[132px] flex-wrap gap-1 overflow-y-auto pr-8">
          {(field.options ?? []).map((o) => {
            const on = cond.values.includes(o);
            return (
              <button
                key={o}
                type="button"
                aria-pressed={on}
                onClick={() => set({ values: on ? cond.values.filter((v) => v !== o) : [...cond.values, o] })}
                className={clsx(
                  "flex h-6 items-center gap-1 border px-1.5 text-[12px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-keel",
                  on ? "border-keel bg-keel/10 text-neutral-900" : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50",
                )}
              >
                {on && <Check size={11} className="text-keel" />}
                {o || "—"}
              </button>
            );
          })}
        </div>
      )}

      {!done && <p className="mt-1 text-[11px] text-amber-700">{field.kind === "choice" ? "Pick at least one value." : "Enter a value."} Skipped until then.</p>}
    </div>
  );
}

/* Replaces the node with this id by fn(node), or drops it when fn returns null. */
function change(node: Node, id: string, fn: (n: Node) => Node | null): Node | null {
  if (node.id === id) return fn(node);
  if (node.kind === "rule") return node;
  return { ...node, items: node.items.map((n) => change(n, id, fn)).filter((n): n is Node => n !== null) };
}
