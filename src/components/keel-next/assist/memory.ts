/* Keel Next — what the assistant remembers during a session: who was asked,
 * what they said, what was done last and which steps were put off. */

import { createContext, useContext } from "react";
import type { AssistHost } from "../../keel/assist";
import type { Transaction } from "../../keel/types";
import type { Memory } from "./findings";
import type { Done, Step } from "./predict";

export type Mind = {
  memory: Memory;
  last: Done | null;
  skipped: string[];
  skip: (id: string) => void;
  /** Sends a question about a row. The answer arrives a few seconds later. */
  ask: (row: Transaction, to: string, text: string, host: AssistHost) => void;
  /** A person says a row is right as it is. */
  fine: (tas: number[]) => void;
  unfine: (tas: number[]) => void;
  /** The step the new-transaction form is at, while one is open. */
  form: Step | null;
  setForm: (s: Step | null) => void;
};
export const MindContext = createContext<Mind | null>(null);
export function useMind(): Mind {
  const m = useContext(MindContext);
  if (!m) throw new Error("No assistant here");
  return m;
}
