/* Keel — the place an assistant plugs into.
 *
 * Keel works without one: `useAssist()` is then null and every screen is as it
 * was. Keel Next passes one to the shell (see ../keel-next/assist). An
 * assistant reads the rows and gets a fixed set of places to speak: a column
 * and a strip in the grids, a side panel, suggested values in a record, the
 * new-transaction form and one line at the foot of the work panel. */

import { createContext, useContext, type ComponentType } from "react";
import type { Note, Tab, Transaction, ViewKind } from "./types";

/** fix: looks wrong. ask: needs an answer first. ready: checked, can be posted. */
export type AssistTone = "fix" | "ask" | "ready";
export type AssistNote = { tone: AssistTone; /** A few words, for a grid cell. */ cell: string };

/** The figures of a transaction an assistant may suggest, and where they come from. */
export type Amounts = Pick<Transaction, "units" | "settleCash" | "principal">;
export type Fill = { values: Partial<Amounts>; source: string };

export type AssistHost = {
  rows: Transaction[];
  notes: Record<number, Note[]>;
  focused?: Tab;
  selection: Transaction[];
  /** The row whose note is open beside the grid. */
  openRow: number | null;
  setOpenRow: (ta: number | null) => void;
  /** Opens a row's note, going to a grid first when another screen is in front. */
  show: (ta: number) => void;
  /** Transactions whose record is being edited. */
  editing: number[];
  onEditing: (ta: number, on: boolean) => void;
  /** The record to open for correction, until it has. */
  correcting: number | null;
  correct: (ta: number | null) => void;
  post: (rows: Transaction[]) => void;
  remove: (rows: Transaction[]) => void;
  update: (ta: number, values: Partial<Amounts>) => void;
  add: (row: Transaction) => void;
  addNote: (ta: number, note: Pick<Note, "type" | "subject" | "body" | "author">) => void;
  openTa: (ta: number) => void;
  openFor: (kind: ViewKind, secId: string) => void;
  newTransaction: () => void;
  notify: (msg: string, undo?: () => void) => void;
};

export type Assist = {
  /** What there is to say about each row. Rows with nothing to say are left out. */
  read: (rows: Transaction[], notes: Record<number, Note[]>) => Map<number, AssistNote>;
  fillFor: (ta: number, found: Map<number, AssistNote>) => Fill | undefined;
  /** Hears about changes made with Keel's own buttons. */
  onDone: (kind: "post" | "delete" | "correct" | "create", tas: number[]) => void;
  Cell: ComponentType<{ ta: number }>;
  Strip: ComponentType<{ rows: Transaction[]; tone: AssistTone | null; onTone: (t: AssistTone | null) => void; onTick: (tas: number[]) => void }>;
  Panel: ComponentType<{ row: Transaction }>;
  NextBar: ComponentType;
  NewTransaction: ComponentType<{ onClose: () => void }>;
};

export type AssistValue = { assist: Assist; host: AssistHost; found: Map<number, AssistNote> };
export const AssistContext = createContext<AssistValue | null>(null);
export const useAssist = () => useContext(AssistContext);
