/* Keel — themes. The surfaces themselves are defined in ./keel.css. */

export type ThemeMode = "day" | "night" | "paper";

export const THEME_KEY = "keel.theme";

export const THEMES: { value: ThemeMode; label: string; hint: string }[] = [
  { value: "day", label: "Day", hint: "Dark frame, light work panel" },
  { value: "night", label: "Night", hint: "Dark throughout" },
  { value: "paper", label: "Paper", hint: "Light throughout" },
];

export function initialTheme(): ThemeMode {
  const saved = localStorage.getItem(THEME_KEY);
  return saved === "night" || saved === "paper" || saved === "day" ? saved : "day";
}

/** Surface classes for the frame (sidebar, ribbon) and the work panel. Menus and
 *  dialogs drawn at the top of the page take the work panel's surface. */
export const surfaces = (mode: ThemeMode) => ({
  frame: mode === "paper" ? "keel-paper" : "keel-ink",
  work: mode === "night" ? "keel-ink" : "keel-paper",
});
