/* Keel — the advanced filter's query: groups of conditions joined by "all"
 * (AND) or "any" (OR), nested up to MAX_DEPTH. Pure data and logic, so the
 * builder (QueryBuilder.tsx) and the grid share one meaning of a query.
 *
 * - A condition is a field, an operator and its value(s).
 * - A condition that is not filled in yet is skipped, not treated as false,
 *   so a half-built query never empties the table by surprise.
 * - An empty group matches everything. */

export type FieldKind = "text" | "choice" | "number" | "date";

export type QueryField<T> = {
  key: keyof T & string;
  label: string;
  kind: FieldKind;
  /** The values a choice field can take. */
  options?: string[];
};

export type Op =
  | "contains" | "notContains" | "is" | "isNot" | "startsWith" | "endsWith"
  | "anyOf" | "noneOf"
  | "eq" | "ne" | "gt" | "gte" | "lt" | "lte" | "between"
  | "on" | "before" | "after"
  | "empty" | "notEmpty";

export type Condition = { kind: "rule"; id: string; field: string; op: Op; value: string; value2: string; values: string[] };
export type Join = "and" | "or";
export type Group = { kind: "group"; id: string; join: Join; items: Node[] };
export type Node = Condition | Group;

/** Groups inside groups: the root is depth 0. */
export const MAX_DEPTH = 2;

export const OPS: Record<FieldKind, { op: Op; label: string }[]> = {
  text: [
    { op: "contains", label: "contains" },
    { op: "notContains", label: "does not contain" },
    { op: "is", label: "is" },
    { op: "isNot", label: "is not" },
    { op: "startsWith", label: "starts with" },
    { op: "endsWith", label: "ends with" },
    { op: "empty", label: "is empty" },
    { op: "notEmpty", label: "is not empty" },
  ],
  choice: [
    { op: "anyOf", label: "is any of" },
    { op: "noneOf", label: "is none of" },
    { op: "empty", label: "is empty" },
    { op: "notEmpty", label: "is not empty" },
  ],
  number: [
    { op: "eq", label: "=" },
    { op: "ne", label: "≠" },
    { op: "gt", label: ">" },
    { op: "gte", label: "≥" },
    { op: "lt", label: "<" },
    { op: "lte", label: "≤" },
    { op: "between", label: "between" },
  ],
  date: [
    { op: "on", label: "is on" },
    { op: "before", label: "is before" },
    { op: "after", label: "is after" },
    { op: "between", label: "is between" },
    { op: "empty", label: "is empty" },
    { op: "notEmpty", label: "is not empty" },
  ],
};

let seq = 0;
const uid = () => `q${++seq}`;

export const newGroup = (join: Join = "and", items: Node[] = []): Group => ({ kind: "group", id: uid(), join, items });
export function newCondition<T>(field: QueryField<T>): Condition {
  return { kind: "rule", id: uid(), field: field.key, op: OPS[field.kind][0].op, value: "", value2: "", values: [] };
}

const noValue = (op: Op) => op === "empty" || op === "notEmpty";

/** Whether a condition has everything its operator needs. */
export function isComplete(c: Condition, kind: FieldKind) {
  if (noValue(c.op)) return true;
  if (kind === "choice") return c.values.length > 0;
  const ok = (v: string) => v.trim() !== "" && (kind !== "number" || Number.isFinite(Number(v)));
  return ok(c.value) && (c.op !== "between" || ok(c.value2));
}

/* Dates in the data are MM/DD/YYYY; the date input gives YYYY-MM-DD. Both compare as ISO. */
function iso(s: string) {
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[1]}-${m[2]}` : s;
}

function test<T>(c: Condition, row: T, field: QueryField<T>): boolean {
  const raw = row[field.key] as unknown;
  const str = raw === null || raw === undefined ? "" : String(raw);
  if (c.op === "empty") return str.trim() === "";
  if (c.op === "notEmpty") return str.trim() !== "";

  if (field.kind === "choice") {
    const hit = c.values.includes(str);
    return c.op === "anyOf" ? hit : !hit;
  }
  if (field.kind === "number") {
    const n = Number(raw);
    const [a, b] = [Number(c.value), Number(c.value2)];
    switch (c.op) {
      case "eq": return n === a;
      case "ne": return n !== a;
      case "gt": return n > a;
      case "gte": return n >= a;
      case "lt": return n < a;
      case "lte": return n <= a;
      case "between": return n >= Math.min(a, b) && n <= Math.max(a, b);
      default: return true;
    }
  }
  if (field.kind === "date") {
    const d = iso(str);
    const [a, b] = [iso(c.value), iso(c.value2)];
    if (!d) return false;
    switch (c.op) {
      case "on": return d === a;
      case "before": return d < a;
      case "after": return d > a;
      case "between": return d >= (a < b ? a : b) && d <= (a < b ? b : a);
      default: return true;
    }
  }
  const v = str.toLowerCase();
  const q = c.value.trim().toLowerCase();
  switch (c.op) {
    case "contains": return v.includes(q);
    case "notContains": return !v.includes(q);
    case "is": return v === q;
    case "isNot": return v !== q;
    case "startsWith": return v.startsWith(q);
    case "endsWith": return v.endsWith(q);
    default: return true;
  }
}

/** Whether a row matches the query. Unfinished conditions and empty groups are ignored. */
export function matches<T>(node: Node, row: T, fields: Map<string, QueryField<T>>): boolean {
  if (node.kind === "rule") {
    const f = fields.get(node.field);
    return !f || !isComplete(node, f.kind) || test(node, row, f);
  }
  const live = node.items.filter((n) => isLive(n, fields));
  if (!live.length) return true;
  return node.join === "and" ? live.every((n) => matches(n, row, fields)) : live.some((n) => matches(n, row, fields));
}

/** Whether a node takes part in filtering: a finished condition, or a group holding one. */
export function isLive<T>(node: Node, fields: Map<string, QueryField<T>>): boolean {
  if (node.kind === "rule") {
    const f = fields.get(node.field);
    return !!f && isComplete(node, f.kind);
  }
  return node.items.some((n) => isLive(n, fields));
}

/** Finished conditions in the query. */
export function countLive<T>(node: Node, fields: Map<string, QueryField<T>>): number {
  if (node.kind === "rule") return isLive(node, fields) ? 1 : 0;
  return node.items.reduce((a, n) => a + countLive(n, fields), 0);
}

/** The query in words, e.g. "Asset class is any of Options and (Units > 1000 or Status is any of Not Posted)". */
export function describe<T>(node: Node, fields: Map<string, QueryField<T>>, top = true): string {
  if (node.kind === "rule") {
    const f = fields.get(node.field)!;
    const op = OPS[f.kind].find((o) => o.op === node.op)?.label ?? node.op;
    if (noValue(node.op)) return `${f.label} ${op}`;
    if (f.kind === "choice") return `${f.label} ${op} ${node.values.join(", ")}`;
    return `${f.label} ${op} ${node.value}${node.op === "between" ? ` and ${node.value2}` : ""}`;
  }
  const parts = node.items.filter((n) => isLive(n, fields)).map((n) => describe(n, fields, false));
  const text = parts.join(node.join === "and" ? " and " : " or ");
  return !top && parts.length > 1 ? `(${text})` : text;
}

/** A copy with unfinished conditions and empty groups removed, or null when nothing is left. */
export function prune<T>(group: Group, fields: Map<string, QueryField<T>>): Group | null {
  const items = group.items
    .map((n) => (n.kind === "rule" ? (isLive(n, fields) ? n : null) : prune(n, fields)))
    .filter((n): n is Node => n !== null);
  return items.length ? { ...group, items } : null;
}

/** A stable form for comparing queries (the "Save view" signature). */
export function signatureOf(node: Node | null): unknown {
  if (!node) return null;
  if (node.kind === "rule") return [node.field, node.op, node.value, node.value2, node.values];
  return [node.join, node.items.map(signatureOf)];
}
