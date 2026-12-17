/* Keel — tab workspace state.
 *
 * Models Chrome's tab behaviour: ordered tabs, pinned tabs first, coloured
 * tab groups that collapse, and one layout that shows several tabs at once
 * (see layout.ts). A layout persists: activating any tab in it shows all of
 * its panes again; activating any other tab shows that tab alone. */

import { useCallback, useReducer } from "react";
import {
  buildLayout, countPanes, fromSaved, insertBeside, leaves, mapPanes, MAX_PANES, newPane, prune, resizeBranch, setPaneTab, shapeFor,
  type Dir, type Layout, type LayoutNode, type Pane, type PaneSpec, type SavedNode, type Shape, type Zone,
} from "./layout";
import type { GroupColor, Tab, TabGroup, ViewKind } from "./types";

export type WorkspaceState = {
  tabs: Tab[];
  groups: TabGroup[];
  activeId: string | null;
  layout: Layout | null;
  /** Most recently used tab ids, newest first. Used to fill a layout. */
  mru: string[];
  /** Recently closed tabs, newest first. Tabs closed together reopen together. */
  closed: { tabs: Tab[]; groups: TabGroup[] }[];
};

export type OpenSpec = {
  kind: ViewKind;
  title: string;
  secId?: string;
  grid?: string;
  ta?: number;
  code?: string;
  /** One tab per security: reuse the security's tab, changing its screen, and
   *  do not group. */
  perSecurity?: boolean;
  /** Put the tab in a group named after the security (created if missing). */
  groupBySecurity?: boolean;
  /** Open beside the focused tab. */
  inSplit?: boolean;
  /** Add the tab below the others, not next to the one in focus, so no tab
   *  moves (vertical tabs). A tab that joins a group still goes inside it. */
  atEnd?: boolean;
  /** Open in this pane of the layout. */
  paneId?: string;
};

const COLORS: GroupColor[] = ["blue", "green", "amber", "violet", "rose", "cyan"];

let seq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

/** Two tabs with the same key show the same thing. */
export const keyOf = (t: Pick<Tab, "kind" | "secId" | "grid" | "ta" | "code">) => `${t.kind}:${t.secId ?? ""}:${t.grid ?? ""}:${t.ta ?? ""}:${t.code ?? ""}`;

type Action =
  | { type: "open"; spec: OpenSpec }
  /** Replace everything: switching to another space. */
  | { type: "swap"; state: WorkspaceState }
  | { type: "activate"; id: string }
  | { type: "close"; id: string }
  | { type: "closeMany"; ids: string[] }
  | { type: "closeOthers"; id: string }
  /** One tab per security: change the screen a security's tab shows, in place. */
  | { type: "setKind"; id: string; kind: ViewKind }
  /** A grid tab now shows another saved grid ("Save as new grid"). */
  | { type: "showGrid"; id: string; grid: string }
  /** Show another screen of the same security, in the same pane. */
  | { type: "sheet"; fromId: string; kind: ViewKind; title: string }
  /** Show another screen of the same security, in split view. */
  | { type: "splitSheet"; fromId: string; kind: ViewKind; title: string }
  | { type: "move"; id: string; targetId: string; after: boolean }
  | { type: "togglePin"; id: string }
  | { type: "newGroup"; ids: string[]; name?: string }
  | { type: "addToGroup"; id: string; groupId: string | null }
  | { type: "renameGroup"; groupId: string; name: string }
  | { type: "recolorGroup"; groupId: string; color: GroupColor }
  | { type: "toggleGroup"; groupId: string }
  | { type: "ungroup"; groupId: string }
  | { type: "closeGroup"; groupId: string }
  | { type: "reopen" }
  /** Move a whole group before or after a tab (or that tab's group). */
  | { type: "moveGroup"; groupId: string; targetId: string; after: boolean }
  /** Two tabs at once. */
  | { type: "split"; id: string; partnerId?: string; dir?: Dir }
  /** Back to one screen. */
  | { type: "unsplit" }
  /** Arrange the workspace in a preset shape, filled from the open tabs. */
  | { type: "setLayout"; shape: Shape }
  /** Show exactly these tabs together. */
  | { type: "tile"; ids: string[] }
  | { type: "applySaved"; root: SavedNode }
  /** Drop a tab on a pane: replace it (centre) or split it (edges). */
  | { type: "dock"; tabId: string; paneId: string | null; zone: Zone }
  | { type: "removePane"; paneId: string }
  | { type: "toggleMaximize"; paneId: string }
  | { type: "focusPane"; paneId: string }
  | { type: "stepPane"; by: 1 | -1 }
  | { type: "resize"; branchId: string; sizes: number[] }
  | { type: "togglePaneLink"; paneId: string }
  /** Change the security shown: in one pane, or in every linked pane. */
  | { type: "retarget"; secId: string; paneId?: string; focusKind?: ViewKind };

/* Find the tab for another screen of `from`'s security, adding it if needed. */
function ensureSheet(s: WorkspaceState, from: Tab, kind: ViewKind, title: string): { tabs: Tab[]; id: string } {
  const spec = { ...from, kind, title };
  const existing = s.tabs.find((t) => keyOf(t) === keyOf(spec));
  if (existing) return { tabs: s.tabs, id: existing.id };
  const tab: Tab = { ...spec, id: uid("t") };
  const tabs = [...s.tabs];
  tabs.splice(tabs.findIndex((t) => t.id === from.id) + 1, 0, tab);
  return { tabs, id: tab.id };
}

/* Pinned tabs always sit first, and a group's tabs stay together. */
function normalise(tabs: Tab[]): Tab[] {
  const rest = tabs.filter((t) => !t.pinned);
  const seen = new Set<string>();
  const ordered = rest.flatMap((t) => {
    if (!t.groupId) return [t];
    if (seen.has(t.groupId)) return [];
    seen.add(t.groupId);
    return rest.filter((x) => x.groupId === t.groupId);
  });
  return [...tabs.filter((t) => t.pinned), ...ordered];
}

const touch = (mru: string[], id: string) => [id, ...mru.filter((m) => m !== id)];

/** The layout is on screen when the active tab is one of its panes. */
export function isLayoutVisible(s: WorkspaceState) {
  return !!(s.layout && s.activeId && leaves(s.layout.root).some((p) => p.tabId === s.activeId));
}

/** The tab with focus. Null when an empty pane has it. */
function focusedId(s: WorkspaceState): string | null {
  if (!s.layout || !isLayoutVisible(s)) return s.activeId;
  return leaves(s.layout.root).find((p) => p.id === s.layout!.focus)?.tabId ?? null;
}

/** Show a layout tree. Fewer than two panes, or none with a tab, means no layout. */
function showLayout(s: WorkspaceState, root: LayoutNode | null, focus?: string): WorkspaceState {
  const panes = root ? leaves(root) : [];
  const filled = panes.filter((p) => p.tabId);
  if (!root || panes.length < 2 || !filled.length) {
    const activeId = filled[0]?.tabId ?? s.activeId;
    return { ...s, layout: null, activeId, mru: activeId ? touch(s.mru, activeId) : s.mru };
  }
  const pane = panes.find((p) => p.id === focus) ?? filled.find((p) => p.tabId === s.activeId) ?? filled[0];
  const activeId = pane.tabId ?? filled.find((p) => p.tabId === s.activeId)?.tabId ?? filled[0].tabId!;
  // Focusing another pane while one fills the screen brings the new one forward.
  const maximized = s.layout?.maximized && panes.some((p) => p.id === s.layout!.maximized) ? pane.id : null;
  return { ...s, activeId, layout: { root, focus: pane.id, maximized }, mru: touch(s.mru, activeId) };
}

/** Tabs to fill a layout with: what is on screen, then most recently used. */
function fillOrder(s: WorkspaceState): string[] {
  const shown = s.layout && isLayoutVisible(s) ? leaves(s.layout.root).flatMap((p) => p.tabId ?? []) : s.activeId ? [s.activeId] : [];
  return [...new Set([...shown, ...s.mru, ...s.tabs.map((t) => t.id)])].filter((id) => s.tabs.some((t) => t.id === id));
}

/** Find the tab for a spec, adding it at the end if needed. */
function ensureTab(s: WorkspaceState, spec: PaneSpec): { s: WorkspaceState; id: string } {
  const existing = s.tabs.find((t) => keyOf(t) === keyOf(spec));
  if (existing) return { s, id: existing.id };
  const tab: Tab = { ...spec, id: uid("t") };
  return { s: { ...s, tabs: normalise([...s.tabs, tab]) }, id: tab.id };
}

/* Move `id` directly after `anchorId` in the order. */
function placeAfter(tabs: Tab[], id: string, anchorId: string): Tab[] {
  const tab = tabs.find((t) => t.id === id);
  if (!tab) return tabs;
  const rest = tabs.filter((t) => t.id !== id);
  const i = rest.findIndex((t) => t.id === anchorId);
  rest.splice(i + 1, 0, tab);
  return rest;
}

function pruneGroups(s: WorkspaceState): WorkspaceState {
  const used = new Set(s.tabs.map((t) => t.groupId).filter(Boolean));
  return { ...s, groups: s.groups.filter((g) => used.has(g.id)) };
}

function removeTabs(s: WorkspaceState, ids: Set<string>): WorkspaceState {
  const gone = s.tabs.filter((t) => ids.has(t.id));
  if (!gone.length) return s;
  const order = s.tabs.map((t) => t.id);
  const tabs = s.tabs.filter((t) => !ids.has(t.id));
  const mru = s.mru.filter((m) => !ids.has(m));
  const closed = [{ tabs: gone, groups: s.groups.filter((g) => gone.some((t) => t.groupId === g.id)) }, ...s.closed].slice(0, 10);
  const visible = isLayoutVisible(s);

  // A closed tab takes its pane with it.
  const layout = s.layout;
  const root = layout && prune(layout.root, (p) => !!p.tabId && ids.has(p.tabId));
  const keep = root && leaves(root).length > 1 && leaves(root).some((p) => p.tabId);

  let activeId = s.activeId;
  if (activeId && ids.has(activeId)) {
    // Prefer the most recently used tab, else the neighbour.
    activeId = mru[0] ?? null;
    if (!activeId) {
      const i = order.indexOf(s.activeId!);
      const fallback = order.slice(0, i).reverse().find((id) => !ids.has(id));
      activeId = fallback ?? tabs[0]?.id ?? null;
    }
  }
  const next = pruneGroups({ ...s, tabs, mru, closed, activeId, layout: keep ? { ...layout!, root } : null });
  // Stay in the layout (or on what is left of it) if it was on screen.
  return visible && root && leaves(root).some((p) => p.tabId) ? showLayout({ ...next, layout }, root, layout!.focus) : next;
}

function nextColor(groups: TabGroup[]): GroupColor {
  return COLORS[groups.length % COLORS.length];
}

function reducer(s: WorkspaceState, a: Action): WorkspaceState {
  switch (a.type) {
    case "swap":
      return a.state;
    case "open": {
      const { spec } = a;
      const existing = s.tabs.find((t) => keyOf(t) === keyOf(spec));
      const focused = focusedId(s);
      if (existing) return place(s, existing.id, spec);
      // The security already has a tab: show the screen asked for in it.
      const home = spec.perSecurity && spec.secId ? s.tabs.find((t) => t.secId === spec.secId) : undefined;
      if (home) return place({ ...s, tabs: s.tabs.map((t) => (t.id === home.id ? { ...t, kind: spec.kind } : t)) }, home.id, spec);
      let groups = s.groups;
      let groupId: string | null = null;
      if (spec.groupBySecurity && spec.secId) {
        const g = groups.find((x) => x.name === spec.secId);
        if (g) groupId = g.id;
        else {
          groupId = uid("g");
          groups = [...groups, { id: groupId, name: spec.secId, color: nextColor(groups), collapsed: false }];
        }
      }
      const tab: Tab = { id: uid("t"), kind: spec.kind, title: spec.title, secId: spec.secId, grid: spec.grid, ta: spec.ta, code: spec.code, groupId };
      const tabs = [...s.tabs];
      // New tabs open next to related ones: after the last tab of their group,
      // otherwise right after the focused tab (Chrome behaviour).
      const lastInGroup = groupId ? [...tabs].reverse().find((t) => t.groupId === groupId) : undefined;
      const anchor = lastInGroup?.id ?? (spec.atEnd ? tabs.at(-1)?.id : focused);
      const i = anchor ? tabs.findIndex((t) => t.id === anchor) : tabs.length - 1;
      tabs.splice(i + 1, 0, tab);
      groups = groups.map((g) => (g.id === groupId ? { ...g, collapsed: false } : g));
      return place({ ...s, tabs: normalise(tabs), groups }, tab.id, spec);
    }
    case "activate": {
      const tab = s.tabs.find((t) => t.id === a.id);
      if (!tab) return s;
      const groups = s.groups.map((g) => (g.id === tab.groupId ? { ...g, collapsed: false } : g));
      const next = { ...s, groups };
      const pane = s.layout && leaves(s.layout.root).find((p) => p.tabId === a.id);
      if (pane) return showLayout({ ...next, activeId: a.id }, s.layout!.root, pane.id);
      // With an empty pane in focus, picking a tab fills it.
      const empty = focusedPane(s);
      if (empty && !empty.tabId) return reducer(next, { type: "dock", tabId: a.id, paneId: empty.id, zone: "center" });
      return { ...next, activeId: a.id, mru: touch(s.mru, a.id) };
    }
    case "setKind": {
      const tab = s.tabs.find((t) => t.id === a.id);
      if (!tab || tab.kind === a.kind) return s;
      // If another tab already shows that screen, go to it rather than make a twin.
      const twin = s.tabs.find((t) => t.id !== a.id && keyOf(t) === keyOf({ ...tab, kind: a.kind }));
      if (twin) return reducer(s, { type: "activate", id: twin.id });
      return { ...s, tabs: s.tabs.map((t) => (t.id === a.id ? { ...t, kind: a.kind } : t)) };
    }
    case "showGrid":
      return { ...s, tabs: s.tabs.map((t) => (t.id === a.id ? { ...t, grid: a.grid, title: a.grid } : t)) };
    case "close":
      return removeTabs(s, new Set([a.id]));
    case "closeMany":
      return removeTabs(s, new Set(a.ids));
    case "sheet": {
      const from = s.tabs.find((t) => t.id === a.fromId);
      if (!from) return s;
      const { tabs, id } = ensureSheet(s, from, a.kind, a.title);
      // In a layout, swap the sheet inside its own pane rather than leave the
      // layout. If another pane already shows that sheet, just focus it.
      const panes = s.layout && isLayoutVisible(s) ? leaves(s.layout.root) : [];
      const pane = panes.find((p) => p.tabId === a.fromId);
      if (pane && !panes.some((p) => p.tabId === id)) return showLayout({ ...s, tabs }, setPaneTab(s.layout!.root, pane.id, id), pane.id);
      return reducer({ ...s, tabs }, { type: "activate", id });
    }
    case "splitSheet": {
      const from = s.tabs.find((t) => t.id === a.fromId);
      if (!from) return s;
      const { tabs, id } = ensureSheet(s, from, a.kind, a.title);
      return reducer({ ...s, tabs }, { type: "split", id: a.fromId, partnerId: id, dir: "col" });
    }
    case "closeOthers":
      return removeTabs(s, new Set(s.tabs.filter((t) => t.id !== a.id && !t.pinned).map((t) => t.id)));
    case "move": {
      if (a.id === a.targetId) return s;
      const target = s.tabs.find((t) => t.id === a.targetId);
      const tab = s.tabs.find((t) => t.id === a.id);
      if (!target || !tab) return s;
      const rest = s.tabs.filter((t) => t.id !== a.id);
      const i = rest.findIndex((t) => t.id === a.targetId);
      // Dropping among grouped tabs joins that group, as in Chrome.
      const moved = { ...tab, groupId: tab.pinned ? null : target.groupId ?? null, pinned: target.pinned };
      rest.splice(a.after ? i + 1 : i, 0, moved);
      return pruneGroups({ ...s, tabs: normalise(rest) });
    }
    case "togglePin": {
      const tabs = s.tabs.map((t) => (t.id === a.id ? { ...t, pinned: !t.pinned, groupId: null } : t));
      return pruneGroups({ ...s, tabs: normalise(tabs) });
    }
    case "newGroup": {
      const id = uid("g");
      const groups = [...s.groups, { id, name: a.name ?? "", color: nextColor(s.groups), collapsed: false }];
      let tabs = s.tabs.map((t) => (a.ids.includes(t.id) ? { ...t, groupId: id, pinned: false } : t));
      // Keep a group's tabs contiguous.
      for (let k = 1; k < a.ids.length; k++) tabs = placeAfter(tabs, a.ids[k], a.ids[k - 1]);
      return pruneGroups({ ...s, groups, tabs: normalise(tabs) });
    }
    case "addToGroup": {
      let tabs = s.tabs.map((t) => (t.id === a.id ? { ...t, groupId: a.groupId, pinned: false } : t));
      if (a.groupId) {
        const last = [...tabs].reverse().find((t) => t.groupId === a.groupId && t.id !== a.id);
        if (last) tabs = placeAfter(tabs, a.id, last.id);
      }
      return pruneGroups({ ...s, tabs: normalise(tabs) });
    }
    case "renameGroup":
      return { ...s, groups: s.groups.map((g) => (g.id === a.groupId ? { ...g, name: a.name } : g)) };
    case "recolorGroup":
      return { ...s, groups: s.groups.map((g) => (g.id === a.groupId ? { ...g, color: a.color } : g)) };
    case "toggleGroup": {
      const g = s.groups.find((x) => x.id === a.groupId);
      if (!g) return s;
      const collapsing = !g.collapsed;
      const groups = s.groups.map((x) => (x.id === a.groupId ? { ...x, collapsed: collapsing } : x));
      let { activeId } = s;
      const inGroup = new Set(s.tabs.filter((t) => t.groupId === a.groupId).map((t) => t.id));
      // Collapsing the group that holds the active tab moves focus out of it,
      // unless a layout is on screen: that stays put.
      if (collapsing && activeId && inGroup.has(activeId) && !isLayoutVisible(s)) {
        activeId = s.mru.find((m) => !inGroup.has(m)) ?? s.tabs.find((t) => !inGroup.has(t.id))?.id ?? activeId;
      }
      return { ...s, groups, activeId };
    }
    case "ungroup": {
      const tabs = s.tabs.map((t) => (t.groupId === a.groupId ? { ...t, groupId: null } : t));
      return pruneGroups({ ...s, tabs });
    }
    case "closeGroup":
      return removeTabs(s, new Set(s.tabs.filter((t) => t.groupId === a.groupId).map((t) => t.id)));
    case "reopen": {
      const [last, ...closed] = s.closed;
      if (!last) return s;
      const groups = [...s.groups, ...last.groups.filter((g) => !s.groups.some((x) => x.id === g.id))].map((g) =>
        last.tabs.some((t) => t.groupId === g.id) ? { ...g, collapsed: false } : g,
      );
      // Skip tabs that were opened again since.
      const back = last.tabs.filter((t) => !s.tabs.some((x) => x.id === t.id || keyOf(x) === keyOf(t)));
      const next = { ...s, groups, closed, tabs: normalise([...s.tabs, ...back]) };
      const first = back[0] ?? s.tabs.find((x) => keyOf(x) === keyOf(last.tabs[0]));
      return first ? reducer(pruneGroups(next), { type: "activate", id: first.id }) : pruneGroups(next);
    }
    case "moveGroup": {
      const target = s.tabs.find((t) => t.id === a.targetId);
      if (!target || target.groupId === a.groupId) return s;
      const moving = s.tabs.filter((t) => t.groupId === a.groupId);
      const rest = s.tabs.filter((t) => t.groupId !== a.groupId);
      // Land outside the target's own group, never inside it.
      const block = target.groupId ? rest.filter((t) => t.groupId === target.groupId) : [target];
      const i = a.after ? rest.indexOf(block[block.length - 1]) + 1 : rest.indexOf(block[0]);
      rest.splice(i, 0, ...moving);
      return { ...s, tabs: normalise(rest) };
    }
    case "split": {
      const partner = a.partnerId ?? s.mru.find((m) => m !== a.id) ?? s.tabs.find((t) => t.id !== a.id)?.id;
      if (!partner) return s;
      return showLayout({ ...s, activeId: a.id }, buildLayout({ dir: a.dir ?? "row", children: ["pane", "pane"] }, [a.id, partner]));
    }
    case "unsplit":
      return { ...s, layout: null, activeId: focusedId(s) ?? s.activeId };
    case "setLayout": {
      const n = countPanes(a.shape);
      const order = fillOrder(s);
      const focused = focusedId(s);
      // Going down to one screen keeps the pane you are in.
      if (n === 1) return { ...s, layout: null, activeId: focused ?? s.activeId };
      // Never drop the tab you are in because it sat in a later pane.
      const ids = order.slice(0, n);
      if (focused && !ids.includes(focused)) ids[n - 1] = focused;
      return showLayout({ ...s, layout: null }, buildLayout(a.shape, ids));
    }
    case "tile": {
      const ids = a.ids.slice(0, MAX_PANES);
      if (ids.length < 2) return ids[0] ? reducer(s, { type: "activate", id: ids[0] }) : s;
      return showLayout({ ...s, layout: null, activeId: ids[0] }, buildLayout(shapeFor(ids.length), ids));
    }
    case "applySaved": {
      let next: WorkspaceState = { ...s, layout: null };
      const root = fromSaved(a.root, (spec) => {
        const r = ensureTab(next, spec);
        next = r.s;
        return r.id;
      });
      const first = leaves(root).find((p) => p.tabId);
      return first ? showLayout({ ...next, activeId: first.tabId }, root, first.id) : s;
    }
    case "dock": {
      const visible = isLayoutVisible(s);
      if (!visible && (!s.activeId || a.tabId === s.activeId || a.zone === "center")) return { ...s, activeId: a.tabId, mru: touch(s.mru, a.tabId) };
      const root: LayoutNode = visible ? s.layout!.root : newPane(s.activeId);
      const panes = leaves(root);
      const target = panes.find((p) => p.id === a.paneId) ?? panes[0];
      const from = panes.find((p) => p.tabId === a.tabId);
      if (from?.id === target.id) return showLayout(s, root, target.id);
      if (a.zone === "center") {
        // A tab lives in one pane only, so dropping it on another swaps the two.
        const swapped = mapPanes(root, (p) => (p.id === target.id ? { ...p, tabId: a.tabId } : p.id === from?.id ? { ...p, tabId: target.tabId } : p));
        return showLayout(s, swapped, target.id);
      }
      if (!from && panes.length >= MAX_PANES) return s;
      const base = from ? prune(root, (p) => p.id === from.id) : root;
      if (!base) return s;
      const pane = newPane(a.tabId);
      return showLayout(s, insertBeside(base, target.id, pane, a.zone), pane.id);
    }
    case "removePane": {
      if (!s.layout) return s;
      const root = prune(s.layout.root, (p) => p.id === a.paneId);
      const tab = focusedPane(s)?.id === a.paneId ? undefined : s.layout.focus;
      return showLayout({ ...s, layout: { ...s.layout, maximized: null } }, root, tab);
    }
    case "toggleMaximize": {
      if (!s.layout) return s;
      const maximized = s.layout.maximized === a.paneId ? null : a.paneId;
      const next = showLayout(s, s.layout.root, a.paneId);
      return next.layout ? { ...next, layout: { ...next.layout, maximized } } : next;
    }
    case "focusPane":
      return s.layout ? showLayout(s, s.layout.root, a.paneId) : s;
    case "stepPane": {
      if (!s.layout || !isLayoutVisible(s)) return s;
      const panes = leaves(s.layout.root);
      const i = panes.findIndex((p) => p.id === s.layout!.focus);
      return showLayout(s, s.layout.root, panes[(i + a.by + panes.length) % panes.length].id);
    }
    case "resize":
      return s.layout ? { ...s, layout: { ...s.layout, root: resizeBranch(s.layout.root, a.branchId, a.sizes) } } : s;
    case "togglePaneLink":
      return s.layout
        ? { ...s, layout: { ...s.layout, root: mapPanes(s.layout.root, (p) => (p.id === a.paneId ? { ...p, unlinked: !p.unlinked } : p)) } }
        : s;
    case "retarget":
      return retarget(s, a.secId, a.paneId, a.focusKind);
  }
}

function focusedPane(s: WorkspaceState): Pane | undefined {
  return s.layout && isLayoutVisible(s) ? leaves(s.layout.root).find((p) => p.id === s.layout!.focus) : undefined;
}

/** Put a tab on screen, following the spec's wishes about where. */
function place(s: WorkspaceState, id: string, spec: OpenSpec): WorkspaceState {
  if (spec.paneId) return reducer(s, { type: "dock", tabId: id, paneId: spec.paneId, zone: "center" });
  const panes = s.layout && isLayoutVisible(s) ? leaves(s.layout.root) : [];
  if (panes.some((p) => p.tabId === id)) return reducer(s, { type: "activate", id });
  if (panes.length) {
    const focus = focusedPane(s);
    const empty = focus && !focus.tabId ? focus : panes.find((p) => !p.tabId);
    if (empty && spec.kind !== "start") return reducer(s, { type: "dock", tabId: id, paneId: empty.id, zone: "center" });
    // Asked for beside this one: use the next pane along.
    if (spec.inSplit && focus) {
      const next = panes[(panes.indexOf(focus) + 1) % panes.length];
      return reducer(s, { type: "dock", tabId: id, paneId: next.id, zone: "center" });
    }
  }
  if (spec.inSplit && s.activeId && s.activeId !== id) {
    const split = reducer(s, { type: "split", id: s.activeId, partnerId: id });
    return reducer(split, { type: "activate", id });
  }
  return reducer(s, { type: "activate", id });
}

/** Show another security in the linked panes (or in one pane).
 *  Tabs change in place, so clicking down a list does not pile up tabs. */
function retarget(s: WorkspaceState, secId: string, paneId?: string, focusKind?: ViewKind): WorkspaceState {
  if (!s.layout || !isLayoutVisible(s)) return s;
  let tabs = s.tabs;
  const before = new Map<string, string>();
  const shown = new Set(leaves(s.layout.root).map((p) => p.tabId));
  const root = mapPanes(s.layout.root, (p) => {
    const tab = tabs.find((t) => t.id === p.tabId);
    if (!tab?.secId || tab.secId === secId || (paneId ? p.id !== paneId : p.unlinked)) return p;
    const open = tabs.find((t) => t.kind === tab.kind && t.secId === secId);
    if (open && shown.has(open.id)) return p; // already on screen in another pane
    if (open) return { ...p, tabId: open.id };
    before.set(tab.id, tab.secId);
    tabs = tabs.map((t) => (t.id === tab.id ? { ...t, secId } : t));
    return p;
  });

  // Groups are named after their security: rename one whose tabs all moved,
  // otherwise take the moved tabs out of it.
  let groups = s.groups;
  for (const [id, old] of before) {
    const groupId = tabs.find((t) => t.id === id)?.groupId;
    const g = groups.find((x) => x.id === groupId);
    if (!g || g.name !== old) continue;
    const home = groups.find((x) => x.name === secId);
    if (!home && tabs.every((t) => t.groupId !== g.id || t.secId === secId)) groups = groups.map((x) => (x.id === g.id ? { ...x, name: secId } : x));
    else tabs = tabs.map((t) => (t.id === id ? { ...t, groupId: home?.id ?? null } : t));
  }
  const next = pruneGroups({ ...s, tabs: normalise(tabs), groups });
  const target = focusKind && leaves(root).find((p) => next.tabs.find((t) => t.id === p.tabId)?.kind === focusKind);
  return showLayout(next, root, target ? target.id : s.layout.focus);
}

export function useWorkspace(initial: () => WorkspaceState) {
  const [state, dispatch] = useReducer(reducer, null, initial);
  const focused = focusedId(state);
  const open = useCallback((spec: OpenSpec) => dispatch({ type: "open", spec }), []);
  return { state, dispatch, open, focusedId: focused };
}

export type Dispatch = ReturnType<typeof useWorkspace>["dispatch"];
