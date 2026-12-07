import { createContext, useContext } from "react";
import type { Allocation, State } from "./types";

/* Every change to Ballast's data is one of these actions. The reducer that
 * applies them lives in store.tsx. */

export type Action =
  | { type: "agree"; id: string; amount: number; dispute?: { amount: number; reason: string } }
  | { type: "instruct"; id: string; lines: Allocation[] }
  | { type: "settle"; id: string }
  | { type: "received"; id: string }
  | { type: "resolve"; id: string; outcome: "ours" | "theirs" }
  | { type: "substitute"; id: string; from: string; to: string; mv: number }
  | { type: "advance"; minutes: number }
  | { type: "reset" };

type Ctx = { state: State; dispatch: (a: Action) => void };

export const StoreContext = createContext<Ctx | null>(null);

export function useStore(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
