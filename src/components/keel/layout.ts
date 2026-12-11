/* Keel — screen layouts: how several tabs share the workspace.
 *
 * A layout is a tree. Leaves are panes (each shows one tab, or is empty);
 * branches lay their children out in a row or a column. Every preset, drag
 * and resize is an operation on that tree. */

import type { Tab, ViewKind } from "./types";

export type Dir = "row" | "col";
export type Pane = {
  type: "pane";
  id: string;
  tabId: string | null;
  /** Keeps its security when the other panes change theirs. */
  unlinked?: boolean;
};
export type Branch = { type: "split"; id: string; dir: Dir; children: LayoutNode[]; /** Shares of the branch; sum to 1. */ sizes: number[] };
export type LayoutNode = Pane | Branch;

export type Layout = {
  root: LayoutNode;
  /** Pane with focus. The ribbon follows it. */
  focus: string;
  /** Pane filling the workspace for now, if any. */
  maximized: string | null;
};

/** Where a dragged tab lands on a pane. */
export type Zone = "center" | "left" | "right" | "top" | "bottom";

export const MAX_PANES = 9;

let seq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

export const newPane = (tabId: string | null = null): Pane => ({ type: "pane", id: uid("p"), tabId });

/* ── Tree operations ──────────────────────────────────────────────── */

export const leaves = (n: LayoutNode): Pane[] => (n.type === "pane" ? [n] : n.children.flatMap(leaves));

export const mapPanes = (n: LayoutNode, fn: (p: Pane) => Pane): LayoutNode =>
  n.type === "pane" ? fn(n) : { ...n, children: n.children.map((c) => mapPanes(c, fn)) };

export const setPaneTab = (n: LayoutNode, paneId: string, tabId: string | null) =>
  mapPanes(n, (p) => (p.id === paneId ? { ...p, tabId } : p));

/** Remove panes. A branch left with one child is replaced by that child. */
export function prune(n: LayoutNode, drop: (p: Pane) => boolean): LayoutNode | null {
  if (n.type === "pane") return drop(n) ? null : n;
  const children: LayoutNode[] = [];
  const sizes: number[] = [];
  n.children.forEach((c, i) => {
    const kept = prune(c, drop);
    if (!kept) return;
    children.push(kept);
    sizes.push(n.sizes[i]);
  });
  if (children.length < 2) return children[0] ?? null;
  const total = sizes.reduce((a, b) => a + b, 0);
  return { ...n, children, sizes: sizes.map((s) => s / total) };
}

/** Put `pane` beside the pane `targetId`, sharing its space. */
export function insertBeside(n: LayoutNode, targetId: string, pane: Pane, zone: Exclude<Zone, "center">): LayoutNode {
  const dir: Dir = zone === "left" || zone === "right" ? "row" : "col";
  const before = zone === "left" || zone === "top";
  if (n.type === "pane") {
    if (n.id !== targetId) return n;
    return { type: "split", id: uid("s"), dir, children: before ? [pane, n] : [n, pane], sizes: [0.5, 0.5] };
  }
  const i = n.children.findIndex((c) => c.type === "pane" && c.id === targetId);
  if (i >= 0 && n.dir === dir) {
    const children = [...n.children];
    const sizes = [...n.sizes];
    const half = sizes[i] / 2;
    sizes[i] = half;
    children.splice(before ? i : i + 1, 0, pane);
    sizes.splice(i, 0, half);
    return { ...n, children, sizes };
  }
  return { ...n, children: n.children.map((c) => insertBeside(c, targetId, pane, zone)) };
}

export const resizeBranch = (n: LayoutNode, id: string, sizes: number[]): LayoutNode =>
  n.type === "pane" ? n : n.id === id ? { ...n, sizes } : { ...n, children: n.children.map((c) => resizeBranch(c, id, sizes)) };

/* ── Geometry ─────────────────────────────────────────────────────── */

/** Position within the workspace, as fractions of it. */
export type Rect = { x: number; y: number; w: number; h: number };
export type Divider = {
  key: string;
  branch: Branch;
  /** The divider sits between children `index` and `index + 1`. */
  index: number;
  /** The line, with zero thickness across its direction. */
  rect: Rect;
  /** The branch's own area, for turning a pointer position into sizes. */
  area: Rect;
};

export function geometry(layout: Layout): { panes: { pane: Pane; rect: Rect }[]; dividers: Divider[] } {
  const panes: { pane: Pane; rect: Rect }[] = [];
  const dividers: Divider[] = [];
  const full: Rect = { x: 0, y: 0, w: 1, h: 1 };
  const walk = (n: LayoutNode, r: Rect) => {
    if (n.type === "pane") {
      panes.push({ pane: n, rect: r });
      return;
    }
    let at = 0;
    n.children.forEach((c, i) => {
      const s = n.sizes[i];
      const cr = n.dir === "row" ? { ...r, x: r.x + at * r.w, w: s * r.w } : { ...r, y: r.y + at * r.h, h: s * r.h };
      walk(c, cr);
      at += s;
      if (i === n.children.length - 1) return;
      const line = n.dir === "row" ? { ...r, x: cr.x + cr.w, w: 0 } : { ...r, y: cr.y + cr.h, h: 0 };
      dividers.push({ key: `${n.id}:${i}`, branch: n, index: i, rect: line, area: r });
    });
  };
  const max = layout.maximized && leaves(layout.root).find((p) => p.id === layout.maximized);
  if (max) return { panes: [{ pane: max, rect: full }], dividers: [] };
  walk(layout.root, full);
  return { panes, dividers };
}

export const PANE_GAP = 7;
const EDGE = 0.001;

/** Absolute position for a pane, leaving room for the dividers around it. */
export function paneStyle({ x, y, w, h }: Rect): { left: string; top: string; width: string; height: string } {
  const half = PANE_GAP / 2;
  const l = x > EDGE ? half : 0;
  const t = y > EDGE ? half : 0;
  const r = x + w < 1 - EDGE ? half : 0;
  const b = y + h < 1 - EDGE ? half : 0;
  return {
    left: `calc(${x * 100}% + ${l}px)`,
    top: `calc(${y * 100}% + ${t}px)`,
    width: `calc(${w * 100}% - ${l + r}px)`,
    height: `calc(${h * 100}% - ${t + b}px)`,
  };
}

const MIN_SHARE = 0.08;

/** Sizes after moving the divider at `index` to `at` (0–1 along the branch). */
export function moveDivider(branch: Branch, index: number, at: number): number[] {
  const start = branch.sizes.slice(0, index).reduce((a, b) => a + b, 0);
  const pair = branch.sizes[index] + branch.sizes[index + 1];
  const first = Math.min(pair - MIN_SHARE, Math.max(MIN_SHARE, at - start));
  return branch.sizes.map((s, i) => (i === index ? first : i === index + 1 ? pair - first : s));
}

/* ── Preset shapes ────────────────────────────────────────────────── */

/** A layout with no content: what the layout picker draws. */
export type Shape = "pane" | { dir: Dir; children: Shape[] };

const P: Shape = "pane";
const row = (...children: Shape[]): Shape => ({ dir: "row", children });
const col = (...children: Shape[]): Shape => ({ dir: "col", children });
const rowOf = (n: number) => row(...Array<Shape>(n).fill(P));
const colOf = (n: number) => col(...Array<Shape>(n).fill(P));

export type Preset = { id: string; label: string; shape: Shape };
const preset = (id: string, label: string, shape: Shape): Preset => ({ id, label, shape });

/* Nine is the ceiling: below roughly a third of the screen a table shows too few rows to be useful. */
export const PRESETS: { count: number; items: Preset[] }[] = [
  { count: 1, items: [preset("1", "Single screen", P)] },
  { count: 2, items: [preset("2r", "Side by side", rowOf(2)), preset("2c", "Stacked", colOf(2))] },
  {
    count: 3,
    items: [
      preset("3r", "Three columns", rowOf(3)),
      preset("3c", "Three rows", colOf(3)),
      preset("3l", "One left, two right", row(P, colOf(2))),
      preset("3rr", "Two left, one right", row(colOf(2), P)),
      preset("3t", "Two above, one below", col(rowOf(2), P)),
      preset("3b", "One above, two below", col(P, rowOf(2))),
    ],
  },
  {
    count: 4,
    items: [
      preset("4g", "Two by two", col(rowOf(2), rowOf(2))),
      preset("4c", "Four rows", colOf(4)),
      preset("4r", "Four columns", rowOf(4)),
      preset("4l", "One left, three right", row(P, colOf(3))),
      preset("4rr", "Three left, one right", row(colOf(3), P)),
      preset("4b", "One above, three below", col(P, rowOf(3))),
      preset("4t", "Three above, one below", col(rowOf(3), P)),
    ],
  },
  {
    count: 5,
    items: [
      preset("5b", "Two above, three below", col(rowOf(2), rowOf(3))),
      preset("5t", "Three above, two below", col(rowOf(3), rowOf(2))),
      preset("5l", "One left, four right", row(P, col(rowOf(2), rowOf(2)))),
      preset("5m", "One middle, two either side", row(colOf(2), P, colOf(2))),
      preset("5c", "Five rows", colOf(5)),
    ],
  },
  {
    count: 6,
    items: [
      preset("6g", "Three by two", col(rowOf(3), rowOf(3))),
      preset("6c", "Two by three", col(rowOf(2), rowOf(2), rowOf(2))),
      preset("6l", "One large, five around it", col(row(P, colOf(2)), rowOf(3))),
    ],
  },
  { count: 8, items: [preset("8g", "Four by two", col(rowOf(4), rowOf(4))), preset("8c", "Two by four", col(rowOf(2), rowOf(2), rowOf(2), rowOf(2)))] },
  { count: 9, items: [preset("9g", "Three by three", col(rowOf(3), rowOf(3), rowOf(3)))] },
];

/** A sensible shape for showing `n` tabs together. */
export function shapeFor(n: number): Shape {
  if (n <= 1) return P;
  if (n === 2) return rowOf(2);
  if (n === 3) return row(P, colOf(2));
  if (n === 7) return col(rowOf(3), rowOf(4));
  return PRESETS.find((p) => p.count === n)?.items[0].shape ?? col(rowOf(3), rowOf(3), rowOf(3));
}

export const countPanes = (s: Shape): number => (s === "pane" ? 1 : s.children.reduce((a, c) => a + countPanes(c), 0));

/** Build a layout from a shape, filling panes with tabs in reading order. */
export function buildLayout(shape: Shape, tabIds: string[]): LayoutNode {
  let i = 0;
  const walk = (s: Shape): LayoutNode =>
    s === "pane"
      ? newPane(tabIds[i++] ?? null)
      : { type: "split", id: uid("s"), dir: s.dir, children: s.children.map(walk), sizes: s.children.map(() => 1 / s.children.length) };
  return walk(shape);
}

/** Same arrangement as a preset, whatever the sizes. Marks the current one in the picker. */
export function shapeOf(n: LayoutNode): Shape {
  return n.type === "pane" ? "pane" : { dir: n.dir, children: n.children.map(shapeOf) };
}
export const sameShape = (a: Shape, b: Shape) => JSON.stringify(a) === JSON.stringify(b);

/** Rectangles for drawing a shape as an icon. */
export function shapeRects(s: Shape | LayoutNode, r: Rect = { x: 0, y: 0, w: 1, h: 1 }): { rect: Rect; paneId?: string }[] {
  if (s === "pane") return [{ rect: r }];
  if ("type" in s && s.type === "pane") return [{ rect: r, paneId: s.id }];
  const kids = s.children;
  const sizes = "sizes" in s ? s.sizes : kids.map(() => 1 / kids.length);
  let at = 0;
  return kids.flatMap((c, i) => {
    const cr = s.dir === "row" ? { ...r, x: r.x + at * r.w, w: sizes[i] * r.w } : { ...r, y: r.y + at * r.h, h: sizes[i] * r.h };
    at += sizes[i];
    return shapeRects(c, cr);
  });
}

/* ── Saved layouts ────────────────────────────────────────────────── */

export type PaneSpec = { kind: ViewKind; title: string; secId?: string; grid?: string; ta?: number; code?: string };
export type SavedNode =
  | { type: "pane"; show: PaneSpec | null; unlinked?: boolean }
  | { type: "split"; dir: Dir; sizes: number[]; children: SavedNode[] };
export type SavedLayout = { id: string; name: string; root: SavedNode; builtIn?: boolean };

/** Turn the layout on screen into something that can be stored. */
export function toSaved(n: LayoutNode, tabs: Tab[]): SavedNode {
  if (n.type === "split") return { type: "split", dir: n.dir, sizes: n.sizes, children: n.children.map((c) => toSaved(c, tabs)) };
  const t = tabs.find((x) => x.id === n.tabId);
  // A blank tab has nothing to come back to, so it saves as an empty pane.
  const show = t && t.kind !== "start" ? { kind: t.kind, title: t.title, secId: t.secId, grid: t.grid } : null;
  return { type: "pane", show, ...(n.unlinked && { unlinked: true }) };
}

/** The reverse. `tabFor` finds or opens the tab for each pane. */
export function fromSaved(n: SavedNode, tabFor: (p: PaneSpec) => string): LayoutNode {
  if (n.type === "pane") return { ...newPane(n.show ? tabFor(n.show) : null), unlinked: n.unlinked };
  return { type: "split", id: uid("s"), dir: n.dir, sizes: n.sizes, children: n.children.map((c) => fromSaved(c, tabFor)) };
}

export const savedRects = (n: SavedNode): Shape => (n.type === "pane" ? "pane" : { dir: n.dir, children: n.children.map(savedRects) });

const grid = (name: string): SavedNode => ({ type: "pane", show: { kind: "grid", title: name, grid: name } });
const sec = (kind: ViewKind, title: string): SavedNode => ({ type: "pane", show: { kind, title, secId: "NGT-2027" } });

export const BUILT_IN_LAYOUTS: SavedLayout[] = [
  {
    id: "daily",
    name: "Daily close",
    builtIn: true,
    root: {
      type: "split", dir: "row", sizes: [0.6, 0.4],
      children: [grid("Trade blotter"), { type: "split", dir: "col", sizes: [0.5, 0.5], children: [grid("Unposted items"), grid("Cash activity")] }],
    },
  },
  {
    id: "security",
    name: "Security review",
    builtIn: true,
    root: {
      type: "split", dir: "col", sizes: [0.45, 0.55],
      children: [grid("Trade blotter"), { type: "split", dir: "row", sizes: [0.5, 0.5], children: [sec("detail", "Detail Analysis"), sec("history", "Transaction History")] }],
    },
  },
  {
    id: "desks",
    name: "All desks",
    builtIn: true,
    root: {
      type: "split", dir: "col", sizes: [0.5, 0.5],
      children: [
        { type: "split", dir: "row", sizes: [0.5, 0.5], children: [grid("Bond holdings"), grid("Repo book")] },
        { type: "split", dir: "row", sizes: [0.5, 0.5], children: [grid("Partnerships"), grid("Wash sales")] },
      ],
    },
  },
];

const SAVED_KEY = "keel.layouts";
export function loadLayouts(): SavedLayout[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]");
    return Array.isArray(v) ? (v as SavedLayout[]) : [];
  } catch {
    return [];
  }
}
export const storeLayouts = (l: SavedLayout[]) => localStorage.setItem(SAVED_KEY, JSON.stringify(l));

/* ── Sync in layout ───────────────────────────────────────────────── */

export type SyncKey = "security" | "highlight" | "status" | "scroll";
export type Sync = Record<SyncKey, boolean>;

export const SYNC_OPTIONS: { key: SyncKey; label: string; hint: string }[] = [
  { key: "security", label: "Security", hint: "Click a row to show its security in the other panes" },
  { key: "highlight", label: "Row highlight", hint: "Point at a row to mark the same one elsewhere" },
  { key: "status", label: "Status filter", hint: "All tables show the same status" },
  { key: "scroll", label: "Sideways scroll", hint: "Tables move left and right together" },
];

const SYNC_KEY = "keel.sync";
const SYNC_DEFAULT: Sync = { security: true, highlight: true, status: false, scroll: false };
export function loadSync(): Sync {
  try {
    return { ...SYNC_DEFAULT, ...(JSON.parse(localStorage.getItem(SYNC_KEY) ?? "{}") as Partial<Sync>) };
  } catch {
    return SYNC_DEFAULT;
  }
}
export const storeSync = (s: Sync) => localStorage.setItem(SYNC_KEY, JSON.stringify(s));
