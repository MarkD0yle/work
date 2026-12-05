import { createContext, useContext } from "react";
import type { Screen } from "./types";

/* In-product navigation. Screens ask to go somewhere; the shell decides how.
 * `callId` opens a call in the Calls side panel; `filter` presets its view. */

export type CallFilter = "action" | "dispute" | "all";

export type Nav = {
  screen: Screen;
  callId: string | null;
  filter: CallFilter;
  go: (screen: Screen, opts?: { callId?: string | null; filter?: CallFilter }) => void;
  openCall: (id: string | null) => void;
  setFilter: (f: CallFilter) => void;
};

export const NavContext = createContext<Nav | null>(null);

export function useNav(): Nav {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error("useNav must be used inside the Ballast shell");
  return ctx;
}
