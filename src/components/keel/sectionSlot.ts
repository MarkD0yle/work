/* Keel — where a screen's own section list goes.
 *
 * With vertical tabs, a screen that has sections (Security Master, New
 * portfolio) shows them under its tab in the sidebar, so there is one list on
 * the left instead of two and the screen keeps the width. */

import { createContext } from "react";

/** The place under the screen's tab, or null to keep the list in the screen. */
export const SectionSlotContext = createContext<HTMLElement | null>(null);

/** Screens that have a section list. */
export const HAS_SECTIONS = new Set(["smf", "portfolio"]);
