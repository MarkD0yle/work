/* Keel — how open screens are handled: a tab strip, the same tabs listed in the sidebar, Excel-style workbooks and
 * sheets, or a side panel beside the grid. */

export type NavMode = "tabs" | "vertical" | "spaces" | "workbook" | "panel";

export const NAV_MODES: { value: NavMode; label: string }[] = [
  { value: "tabs", label: "Tabs" },
  { value: "vertical", label: "Vertical tabs" },
  { value: "spaces", label: "Spaces" },
  { value: "workbook", label: "Workbook" },
  { value: "panel", label: "Side panel" },
];

export const NAV_MODE_KEY = "keel.nav";

/** `?nav=panel` links straight to a layout; otherwise the saved choice. */
export function initialNavMode(): NavMode {
  const saved = new URLSearchParams(window.location.search).get("nav") ?? localStorage.getItem(NAV_MODE_KEY);
  return NAV_MODES.find((m) => m.value === saved)?.value ?? "tabs";
}
