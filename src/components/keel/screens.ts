/* Keel — the three screens every security has. */

import type { ViewKind } from "./types";

export type PanelKind = Extract<ViewKind, "detail" | "history" | "smf">;

export const SCREENS: { value: PanelKind; label: string }[] = [
  { value: "detail", label: "Detail" },
  { value: "history", label: "History" },
  { value: "smf", label: "Security" },
];
