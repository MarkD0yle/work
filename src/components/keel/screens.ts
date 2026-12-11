/* Keel — the three screens every security has. */

import type { ViewKind } from "./types";

export type PanelKind = Extract<ViewKind, "detail" | "history" | "smf">;

/** What the side panel can show: a security's screens, or the transaction on the row it came from. */
export type PeekKind = PanelKind | "ta";

export const SCREENS: { value: PanelKind; label: string }[] = [
  { value: "detail", label: "Detail" },
  { value: "history", label: "History" },
  { value: "smf", label: "Security" },
];
