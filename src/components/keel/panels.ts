/* Keel — opening and closing every panel at once (the ribbon's Expander). */

export const PANELS_EVENT = "keel:panels";

/** Opens or closes every panel on screen. */
export function setAllPanels(open: boolean) {
  window.dispatchEvent(new CustomEvent(PANELS_EVENT, { detail: open }));
}
