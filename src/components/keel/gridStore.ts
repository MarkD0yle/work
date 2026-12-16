/* Keel — what a user saves about grids, and the screen layouts built from them.
 *
 * Three levels, each holding the one below it:
 *
 *   Screen layout   panes, each showing a grid (or another screen)   Layout button · sidebar "Screen layouts"
 *     Grid          data + column layout + sort, filters, status     sidebar "My grids"
 *       Column layout   which columns, their order and widths        Columns panel; reusable on any grid
 *
 * A screen layout stores grid names, so it always opens each grid as last
 * saved. All three live in localStorage and notify subscribers, so the grid
 * toolbar, the sidebar and the Layout popover stay in step. */

import { useSyncExternalStore } from "react";
import type { MRT_ColumnFiltersState, MRT_SortingState } from "material-react-table";
import { GRID_GROUPS } from "./data";
import type { SavedLayout } from "./layout";
import type { Group } from "./query";
import type { PostedStatus } from "./types";

/* ── Types ────────────────────────────────────────────────────────── */

export type ColumnState = {
  /** Columns hidden (false). Columns not listed are shown. */
  visibility: Record<string, boolean>;
  /** Data column ids in order; empty means as defined. */
  order: string[];
  /** Widths the user dragged, by column id. */
  sizing: Record<string, number>;
};

export type GridState = {
  columns: ColumnState;
  /** The column layout these columns came from, while they still match it. */
  columnLayoutId?: string;
  sorting: MRT_SortingState;
  columnFilters: MRT_ColumnFiltersState;
  globalFilter: string;
  status: "all" | PostedStatus;
  query: Group | null;
};

export type ColumnLayout = { id: string; name: string; columns: ColumnState };

export type SavedGrid = {
  id: string;
  name: string;
  /** Folder in My grids (a GRID_GROUPS id, or MY_FOLDER). */
  folder: string;
  /** The grid whose rows this one shows. */
  source: string;
  state: GridState;
  /** Saved over a grid that ships with Keel: listed where that grid already is, not again. */
  override?: boolean;
};

export const MY_FOLDER = "mine";
export const FOLDERS = [{ id: MY_FOLDER, name: "Saved grids" }, ...GRID_GROUPS.map((g) => ({ id: g.id, name: g.name }))];

export const EMPTY_COLUMNS: ColumnState = { visibility: {}, order: [], sizing: {} };
export const DEFAULT_GRID: GridState = { columns: EMPTY_COLUMNS, sorting: [], columnFilters: [], globalFilter: "", status: "all", query: null };

/** Grids anyone may change. Shared and system grids are saved as a copy. */
export const isEditable = (name: string, grids: SavedGrid[]) =>
  GRID_GROUPS.some((g) => g.items.includes(name)) || grids.some((g) => g.name === name && !g.override);

/* ── Comparing ────────────────────────────────────────────────────── */

const hiddenOf = (c: ColumnState) => Object.keys(c.visibility).filter((k) => c.visibility[k] === false).sort();

/** A stable form of the columns, for telling whether two are the same. */
export const columnsKey = (c: ColumnState) => JSON.stringify([hiddenOf(c), c.order, Object.entries(c.sizing).sort()]);
/** A stable form of everything a grid saves. */
export const gridKey = (s: GridState) =>
  JSON.stringify([columnsKey(s.columns), s.sorting, s.columnFilters, s.globalFilter, s.status, queryKey(s.query)]);

function queryKey(n: Group | GridState["query"] | Group["items"][number] | null): unknown {
  if (!n) return null;
  if (n.kind === "rule") return [n.field, n.op, n.value, n.value2, n.values];
  return [n.join, n.items.map(queryKey)];
}

/* ── Store ────────────────────────────────────────────────────────── */

type Data = { grids: SavedGrid[]; columnLayouts: ColumnLayout[]; screenLayouts: SavedLayout[] };

const KEYS = { grids: "keel.grids", columnLayouts: "keel.columnLayouts", screenLayouts: "keel.layouts" } as const;

function read<T>(key: string): T[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}

let data: Data = { grids: read(KEYS.grids), columnLayouts: read(KEYS.columnLayouts), screenLayouts: read(KEYS.screenLayouts) };
const listeners = new Set<() => void>();

function set<K extends keyof Data>(key: K, value: Data[K]) {
  data = { ...data, [key]: value };
  localStorage.setItem(KEYS[key], JSON.stringify(value));
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Everything saved, re-rendering when any of it changes. */
export const useSaved = () => useSyncExternalStore(subscribe, () => data);

const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const savedGrid = (name: string | undefined) => (name ? data.grids.find((g) => same(g.name, name)) : undefined);

/** Saves a grid by name: one with that name already is replaced and keeps its folder unless one is given. */
export function saveGrid(g: Omit<SavedGrid, "id" | "folder"> & { folder?: string }): SavedGrid {
  const old = data.grids.find((x) => same(x.name, g.name));
  const entry: SavedGrid = { id: old?.id ?? uid("g"), folder: g.folder ?? old?.folder ?? MY_FOLDER, ...g, name: g.name.trim() };
  set("grids", old ? data.grids.map((x) => (x.id === old.id ? entry : x)) : [...data.grids, entry]);
  return entry;
}

export function deleteGrid(id: string): () => void {
  const before = data.grids;
  set("grids", before.filter((g) => g.id !== id));
  return () => set("grids", before);
}

export function saveColumnLayout(name: string, columns: ColumnState): ColumnLayout {
  const old = data.columnLayouts.find((l) => same(l.name, name));
  const entry: ColumnLayout = { id: old?.id ?? uid("c"), name: name.trim(), columns };
  set("columnLayouts", old ? data.columnLayouts.map((l) => (l.id === old.id ? entry : l)) : [...data.columnLayouts, entry]);
  return entry;
}

export function deleteColumnLayout(id: string): () => void {
  const before = data.columnLayouts;
  set("columnLayouts", before.filter((l) => l.id !== id));
  return () => set("columnLayouts", before);
}

export function saveScreenLayout(entry: Omit<SavedLayout, "id">) {
  const old = data.screenLayouts.find((l) => same(l.name, entry.name));
  const next: SavedLayout = { ...entry, id: old?.id ?? uid("l") };
  set("screenLayouts", old ? data.screenLayouts.map((l) => (l.id === old.id ? next : l)) : [...data.screenLayouts, next]);
}

export function deleteScreenLayout(id: string): () => void {
  const before = data.screenLayouts;
  set("screenLayouts", before.filter((l) => l.id !== id));
  return () => set("screenLayouts", before);
}
