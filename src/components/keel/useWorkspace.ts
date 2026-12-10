/* Keel — tab workspace state.
 *
 * Models Chrome's tab behaviour: ordered tabs, pinned tabs first, coloured
 * tab groups that collapse, and one split view (two tabs side by side).
 * A split pair persists: activating either tab shows both panes again. */

import { useCallback, useReducer } from "react";
import type { GroupColor, Split, Tab, TabGroup, ViewKind } from "./types";

export type WorkspaceState = {
  tabs: Tab[];
  groups: TabGroup[];
  activeId: string | null;
  split: Split | null;
  /** Most recently used tab ids, newest first. Used to pick a split partner. */
  mru: string[];
};

export type OpenSpec = {
  kind: ViewKind;
  title: string;
  secId?: string;
  grid?: string;
  /** Put the tab in a group named after the security (created if missing). */
  groupBySecurity?: boolean;
  /** Open beside the focused tab in split view. */
  inSplit?: boolean;
};

const COLORS: GroupColor[] = ["blue", "green", "amber", "violet", "rose", "cyan"];

let seq = 0;
const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

const keyOf = (t: Pick<Tab, "kind" | "secId" | "grid">) => `${t.kind}:${t.secId ?? ""}:${t.grid ?? ""}`;

type Action =
  | { type: "open"; spec: OpenSpec }
  | { type: "activate"; id: string }
  | { type: "close"; id: string }
  | { type: "closeOthers"; id: string }
  | { type: "move"; id: string; targetId: string; after: boolean }
  | { type: "togglePin"; id: string }
  | { type: "newGroup"; ids: string[]; name?: string }
  | { type: "addToGroup"; id: string; groupId: string | null }
  | { type: "renameGroup"; groupId: string; name: string }
  | { type: "recolorGroup"; groupId: string; color: GroupColor }
  | { type: "toggleGroup"; groupId: string }
  | { type: "ungroup"; groupId: string }
  | { type: "closeGroup"; groupId: string }
  | { type: "split"; id: string; partnerId?: string }
  | { type: "unsplit" }
  | { type: "swapSplit" }
  | { type: "focusPane"; pane: "left" | "right" }
  | { type: "splitRatio"; ratio: number };

/* Pinned tabs always sit first; otherwise keep the given order. */
const normalise = (tabs: Tab[]) => [...tabs.filter((t) => t.pinned), ...tabs.filter((t) => !t.pinned)];

const touch = (mru: string[], id: string) => [id, ...mru.filter((m) => m !== id)];

function focusedId(s: WorkspaceState): string | null {
  if (s.split && s.activeId && (s.activeId === s.split.left || s.activeId === s.split.right)) {
    return s.split.focus === "left" ? s.split.left : s.split.right;
  }
  return s.activeId;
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
  const order = s.tabs.map((t) => t.id);
  const tabs = s.tabs.filter((t) => !ids.has(t.id));
  const mru = s.mru.filter((m) => !ids.has(m));
  let split = s.split;
  if (split && (ids.has(split.left) || ids.has(split.right))) split = null;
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
  return pruneGroups({ ...s, tabs, split, activeId, mru });
}

function nextColor(groups: TabGroup[]): GroupColor {
  return COLORS[groups.length % COLORS.length];
}

function reducer(s: WorkspaceState, a: Action): WorkspaceState {
  switch (a.type) {
    case "open": {
      const { spec } = a;
      const existing = s.tabs.find((t) => keyOf(t) === keyOf(spec));
      const focused = focusedId(s);
      if (existing) {
        return reducer(s, { type: "activate", id: existing.id });
      }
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
      const tab: Tab = { id: uid("t"), kind: spec.kind, title: spec.title, secId: spec.secId, grid: spec.grid, groupId };
      const tabs = [...s.tabs];
      // New tabs open next to related ones: after the last tab of their group,
      // otherwise right after the focused tab (Chrome behaviour).
      const lastInGroup = groupId ? [...tabs].reverse().find((t) => t.groupId === groupId) : undefined;
      const anchor = lastInGroup?.id ?? focused;
      const i = anchor ? tabs.findIndex((t) => t.id === anchor) : tabs.length - 1;
      tabs.splice(i + 1, 0, tab);
      groups = groups.map((g) => (g.id === groupId ? { ...g, collapsed: false } : g));
      let next: WorkspaceState = { ...s, tabs: normalise(tabs), groups, activeId: tab.id, mru: touch(s.mru, tab.id) };
      if (spec.inSplit && focused) {
        next = reducer(next, { type: "split", id: focused, partnerId: tab.id });
        next = { ...next, activeId: tab.id, split: next.split && { ...next.split, focus: "right" } };
      }
      return next;
    }
    case "activate": {
      const tab = s.tabs.find((t) => t.id === a.id);
      if (!tab) return s;
      const groups = s.groups.map((g) => (g.id === tab.groupId ? { ...g, collapsed: false } : g));
      let split = s.split;
      if (split && (a.id === split.left || a.id === split.right)) {
        split = { ...split, focus: a.id === split.left ? "left" : "right" };
      }
      return { ...s, groups, split, activeId: a.id, mru: touch(s.mru, a.id) };
    }
    case "close":
      return removeTabs(s, new Set([a.id]));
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
      let { activeId, split } = s;
      const inGroup = new Set(s.tabs.filter((t) => t.groupId === a.groupId).map((t) => t.id));
      // Collapsing the group that holds the active tab moves focus out of it.
      if (collapsing && activeId && inGroup.has(activeId)) {
        activeId = s.mru.find((m) => !inGroup.has(m)) ?? s.tabs.find((t) => !inGroup.has(t.id))?.id ?? activeId;
      }
      if (collapsing && split && inGroup.has(split.left) && inGroup.has(split.right) && activeId && inGroup.has(activeId)) {
        split = null;
      }
      return { ...s, groups, activeId, split };
    }
    case "ungroup": {
      const tabs = s.tabs.map((t) => (t.groupId === a.groupId ? { ...t, groupId: null } : t));
      return pruneGroups({ ...s, tabs });
    }
    case "closeGroup":
      return removeTabs(s, new Set(s.tabs.filter((t) => t.groupId === a.groupId).map((t) => t.id)));
    case "split": {
      const partner = a.partnerId ?? s.mru.find((m) => m !== a.id) ?? s.tabs.find((t) => t.id !== a.id)?.id;
      if (!partner) return s;
      const left = s.tabs.find((t) => t.id === a.id)!;
      const right = s.tabs.find((t) => t.id === partner)!;
      // The pair sits side by side in the strip when both tabs share a group
      // (or have none). Tabs keep their own group: splitting is a view, not a regrouping.
      const sameGroup = (left.groupId ?? null) === (right.groupId ?? null) && !!left.pinned === !!right.pinned;
      const tabs = sameGroup ? placeAfter(s.tabs, partner, a.id) : s.tabs;
      return pruneGroups({
        ...s,
        tabs: normalise(tabs),
        activeId: a.id,
        split: { left: a.id, right: partner, focus: "left", ratio: s.split?.ratio ?? 0.5 },
        mru: touch(touch(s.mru, partner), a.id),
      });
    }
    case "unsplit":
      return { ...s, split: null };
    case "swapSplit":
      if (!s.split) return s;
      return {
        ...s,
        tabs: placeAfter(s.tabs, s.split.left, s.split.right),
        split: { ...s.split, left: s.split.right, right: s.split.left, focus: s.split.focus === "left" ? "right" : "left" },
      };
    case "focusPane": {
      if (!s.split) return s;
      const id = a.pane === "left" ? s.split.left : s.split.right;
      return { ...s, split: { ...s.split, focus: a.pane }, activeId: id, mru: touch(s.mru, id) };
    }
    case "splitRatio":
      return s.split ? { ...s, split: { ...s.split, ratio: Math.min(0.75, Math.max(0.25, a.ratio)) } } : s;
  }
}

export function useWorkspace(initial: WorkspaceState) {
  const [state, dispatch] = useReducer(reducer, initial);
  const focused = focusedId(state);
  const open = useCallback((spec: OpenSpec) => dispatch({ type: "open", spec }), []);
  return { state, dispatch, open, focusedId: focused };
}

export type Dispatch = ReturnType<typeof useWorkspace>["dispatch"];

/** A split is shown when the active tab is one half of the pair. */
export function isSplitVisible(s: WorkspaceState) {
  return !!(s.split && s.activeId && (s.activeId === s.split.left || s.activeId === s.split.right));
}
