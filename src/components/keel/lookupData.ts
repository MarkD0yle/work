/* Keel — lookups: what each lookup searches, and the hook a field uses to open one.
 *
 * A record screen hosts the lookup panel (LookupPanel.tsx). A lookup field
 * inside it asks for a kind of record and gets the chosen row back. */

import { createContext, useContext } from "react";

export type LookupKind = "portfolio" | "bank" | "issuer" | "lei" | "holiday";
export type LookupRow = { code: string; name: string; /** Where a legal entity is registered. */ country?: string; state?: string };
export type LookupSet = { title: string; code: string; name: string; rows: LookupRow[] };

/** Portfolios (sample). Also what Quick find lists when it is scoped to portfolios. */
export type Portfolio = LookupRow & { type: string; country: string; currency: string };
export const PORTFOLIOS: Portfolio[] = [
  { code: "CORE-PLUS", name: "Core plus fixed income", type: "General account", country: "United States", currency: "USD · US Dollar" },
  { code: "GLB-EQ-A", name: "Global equity A", type: "Separate account", country: "United States", currency: "USD · US Dollar" },
  { code: "GLB-FI-A", name: "Global fixed income A", type: "General account", country: "United States", currency: "USD · US Dollar" },
  { code: "GLB-FI-B", name: "Global fixed income B", type: "General account", country: "United States", currency: "USD · US Dollar" },
  { code: "GLB-FI-C", name: "Global fixed income C", type: "Separate account", country: "Ireland", currency: "EUR · Euro" },
  { code: "LDN-GILT", name: "Sterling gilts", type: "Pension", country: "United Kingdom", currency: "GBP · Pound" },
  { code: "MX-PEN-1", name: "Mexico pension 1", type: "Pension", country: "Mexico", currency: "MXN · Mexican Peso" },
  { code: "PRV-CR-1", name: "Private credit 1", type: "Partnership", country: "Luxembourg", currency: "EUR · Euro" },
  { code: "ST-CASH", name: "Short-term cash", type: "General account", country: "United States", currency: "USD · US Dollar" },
  { code: "TOR-CORP", name: "Canadian corporates", type: "Separate account", country: "Canada", currency: "CAD · Canadian Dollar" },
];

export const LOOKUPS: Record<LookupKind, LookupSet> = {
  portfolio: { title: "Portfolio selection", code: "Abbreviation", name: "Short name", rows: PORTFOLIOS },
  bank: {
    title: "Custody bank selection",
    code: "Bank",
    name: "Name",
    rows: [
      { code: "CCB", name: "Calloway Custody Bank" },
      { code: "HTC", name: "Hartwell Trust Company" },
      { code: "MSB", name: "Meridian Settlement Bank" },
      { code: "NCS", name: "Northlake Custody Services" },
      { code: "PGC", name: "Pembroke Global Custody" },
    ],
  },
  issuer: {
    title: "Issuer selection",
    code: "Issuer ID",
    name: "Name",
    rows: [
      { code: "BRK", name: "Brannock Industries" },
      { code: "CLD", name: "Calder Networks Inc" },
      { code: "HMT", name: "Harbor Mortgage Trust" },
      { code: "NGT", name: "Northgate Treasury" },
      { code: "ORN", name: "Orrin Partners" },
      { code: "SBL", name: "Sable Index Co" },
    ],
  },
  lei: {
    title: "Legal entity selection",
    code: "LEI",
    name: "Legal name",
    rows: [
      { code: "5493000KEEL00000A017", name: "Keel Demo Asset Management LLC", country: "United States", state: "New York" },
      { code: "5493000KEEL00000B042", name: "Keel Demo Global Fixed Income Fund", country: "Ireland" },
      { code: "5493000KEEL00000C061", name: "Keel Demo Core Plus Trust", country: "United States", state: "Massachusetts" },
      { code: "5493000KEEL00000D088", name: "Keel Demo Pension Scheme", country: "United Kingdom" },
    ],
  },
  holiday: {
    title: "Holiday schedule selection",
    code: "Schedule",
    name: "Name",
    rows: [
      { code: "CA", name: "Canada bank holidays" },
      { code: "MX", name: "Mexico bank holidays" },
      { code: "TGT", name: "TARGET" },
      { code: "UK", name: "UK bank holidays" },
      { code: "US", name: "US bank holidays" },
    ],
  },
};

export type LookupRequest = { kind: LookupKind; onPick: (row: LookupRow) => void };

/** Opens a lookup. Null outside a record screen, where there is nothing to host the panel. */
export const LookupContext = createContext<((request: LookupRequest) => void) | null>(null);
export const useLookup = () => useContext(LookupContext);
