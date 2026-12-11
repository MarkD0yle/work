/* Keel — Security master, common stock: the section list. The sections themselves are in SecurityMasterStock.tsx. */

import type { SectionItem } from "../record";

export const STOCK_SECTIONS: SectionItem[] = [
  { id: "detail", label: "Security master detail", required: true, filled: true },
  { id: "accounting", label: "Accounting", filled: true },
  { id: "credit", label: "Credit status", required: true, child: true, filled: true },
  { id: "creditAdj", label: "Credit adjustment", child: true, filled: false },
  { id: "country", label: "Country specific", child: true, filled: true },
  { id: "ops", label: "Operation data", filled: true },
  { id: "conversion", label: "Conversion data", filled: false },
  { id: "user", label: "User fields", filled: true },
  { id: "fees", label: "Fee income / expense", filled: false },
];

/** Sections drawn in full. Operation data has no reference yet. */
export const STOCK_BUILT = ["detail", "accounting", "credit", "creditAdj", "country", "conversion", "user", "fees"];

const CREDIT_NOTE = "Changes in Credit status and Credit adjustment can affect every position in this security, in every portfolio.";
/** Shown above the form in the sections it applies to. */
export const STOCK_CREDIT_NOTE: Record<string, string | undefined> = { credit: CREDIT_NOTE, creditAdj: CREDIT_NOTE };
