/* Keel — spaces, after Arc's.
 *
 * A space is a workspace for one job. It has its own pinned views, its own
 * open tabs and its own layout, and it stays as you left it when you switch
 * away. Favourites are shared by every space. */

import { FAVOURITES } from "./data";
import type { PaneSpec } from "./layout";
import type { GroupColor } from "./types";
import type { WorkspaceState } from "./useWorkspace";

export type Space = { id: string; name: string; color: GroupColor; pins: PaneSpec[] };

const grid = (name: string): PaneSpec => ({ kind: "grid", title: name, grid: name });

export const FAVOURITE_PINS = FAVOURITES.map(grid);

export const SPACES: Space[] = [
  { id: "daily", name: "Daily close", color: "blue", pins: ["Open positions", "Cash activity", "Unposted items"].map(grid) },
  { id: "month", name: "Month-end", color: "violet", pins: ["Accruals review", "Trial balance", "Journal entries"].map(grid) },
  { id: "review", name: "Security review", color: "green", pins: ["Security master list", "Maturities next 30 days", "Impaired securities"].map(grid) },
];

/** A space seen for the first time opens on its first pinned view. */
export function spaceStart(space: Space): WorkspaceState {
  const first = space.pins[0];
  const id = `t-${space.id}-0`;
  return { tabs: first ? [{ ...first, id }] : [], groups: [], activeId: first ? id : null, layout: null, mru: first ? [id] : [], closed: [] };
}
