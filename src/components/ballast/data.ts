import type { Activity, Agreement, Asset, Call, State } from "./types";

/* Seed data. Every name is fictional. The day starts at 11:20 London with
 * one call 40 minutes from its cut-off, so the first thing a demo shows is
 * the pressure the product exists to relieve. */

export const hm = (h: number, m = 0) => h * 60 + m;

export const AGREEMENTS: Agreement[] = [
  { id: "CSA-GWS-01", counterparty: "Goldwave Securities", kind: "CSA", mta: 250_000, cutoff: hm(12), eligible: ["cash", "govt"] },
  { id: "CCP-MER-IM", counterparty: "Meridian Clear", kind: "CCP", mta: 0, cutoff: hm(12, 30), eligible: ["cash", "govt"] },
  { id: "CSA-BLM-02", counterparty: "Banque Lemaire", kind: "CSA", mta: 500_000, cutoff: hm(13), eligible: ["cash", "govt", "supra"] },
  { id: "CSA-NBK-01", counterparty: "Northbank AG", kind: "CSA", mta: 250_000, cutoff: hm(13, 30), eligible: ["cash", "govt", "supra", "corp", "equity"] },
  { id: "CSA-CBM-01", counterparty: "Castlebridge Markets", kind: "CSA", mta: 500_000, cutoff: hm(14), eligible: ["cash", "govt", "supra", "corp"] },
  { id: "CSA-HGC-03", counterparty: "Harrowgate Capital", kind: "CSA", mta: 100_000, cutoff: hm(15), eligible: ["cash", "govt"] },
  { id: "CSA-KST-01", counterparty: "Kestrel Partners", kind: "CSA", mta: 250_000, cutoff: hm(15, 30), eligible: ["cash", "govt", "supra"] },
  { id: "CCP-ATL-VM", counterparty: "Atlas Clearing", kind: "CCP", mta: 0, cutoff: hm(16), eligible: ["cash", "govt", "supra"] },
];

export const ASSETS: Asset[] = [
  { id: "usd", name: "Cash", code: "USD", cls: "cash", haircut: 0, costBp: 45, available: 120_000_000 },
  { id: "ust27", name: "US Treasury 4.25% 2027", code: "UST 27", cls: "govt", haircut: 0.01, costBp: 8, available: 54_000_000 },
  { id: "ust34", name: "US Treasury 4.00% 2034", code: "UST 34", cls: "govt", haircut: 0.04, costBp: 6, available: 30_000_000 },
  { id: "bund30", name: "German Govt 2.50% 2030", code: "DBR 30", cls: "govt", haircut: 0.03, costBp: 10, available: 25_000_000 },
  { id: "gilt33", name: "UK Gilt 4.25% 2033", code: "UKT 33", cls: "govt", haircut: 0.05, costBp: 9, available: 15_000_000 },
  { id: "eib29", name: "Supranational 3.00% 2029", code: "SUP 29", cls: "supra", haircut: 0.05, costBp: 14, available: 20_000_000 },
  { id: "agy31", name: "Agency 3.25% 2031", code: "AGY 31", cls: "supra", haircut: 0.06, costBp: 15, available: 12_000_000 },
  { id: "corp28", name: "IG Corporate 5.10% 2028", code: "CRP 28", cls: "corp", haircut: 0.12, costBp: 22, available: 18_000_000 },
  { id: "eqbsk", name: "Index equity basket", code: "EQ BSK", cls: "equity", haircut: 0.2, costBp: 30, available: 10_000_000 },
];

const CALLS: Call[] = [
  // Golden path: within tolerance, 40 minutes to cut-off.
  { id: "MC-1041", agreementId: "CSA-GWS-01", direction: "pay", called: 24_500_000, ours: 24_380_000, status: "new", receivedAt: hm(9, 2), allocations: [] },
  // CCP: pay first, query later.
  { id: "MC-1042", agreementId: "CCP-MER-IM", direction: "pay", called: 41_200_000, ours: 41_200_000, status: "new", receivedAt: hm(8, 31), allocations: [] },
  // Outside tolerance: the dispute path.
  { id: "MC-1043", agreementId: "CSA-BLM-02", direction: "pay", called: 11_200_000, ours: 8_900_000, status: "new", receivedAt: hm(9, 48), allocations: [] },
  // Already worked this morning.
  {
    id: "MC-1045", agreementId: "CSA-NBK-01", direction: "pay", called: 6_100_000, ours: 6_080_000, agreed: 6_100_000, status: "instructed", receivedAt: hm(8, 12),
    allocations: [{ assetId: "ust27", mv: 6_200_000 }],
  },
  { id: "MC-1046", agreementId: "CCP-ATL-VM", direction: "pay", called: 18_000_000, ours: 18_000_000, status: "new", receivedAt: hm(10, 55), allocations: [] },
  // Carried over from earlier in the week.
  {
    id: "MC-1038", agreementId: "CSA-KST-01", direction: "pay", called: 2_950_000, ours: 2_050_000, agreed: 2_050_000, disputed: 900_000,
    disputeReason: "Trade population: two swaps missing on their side", status: "instructed", receivedAt: hm(9, 15), disputeAgeDays: 2,
    allocations: [{ assetId: "ust34", mv: 2_150_000 }],
  },
  // Calls we made.
  { id: "MC-1044", agreementId: "CSA-CBM-01", direction: "receive", called: 8_700_000, ours: 8_700_000, agreed: 8_700_000, status: "awaiting", receivedAt: hm(8, 40), allocations: [] },
  { id: "MC-1047", agreementId: "CSA-HGC-03", direction: "receive", called: 3_400_000, ours: 3_400_000, agreed: 3_400_000, status: "settled", receivedAt: hm(8, 5), allocations: [] },
];

const ACTIVITY: Activity[] = [
  { id: "a1", at: hm(8, 5), kind: "call", title: "Call issued to Harrowgate Capital", detail: "MC-1047 · receive 3.4m", callId: "MC-1047", actor: "You" },
  { id: "a2", at: hm(8, 12), kind: "call", title: "Call received from Northbank AG", detail: "MC-1045 · pay 6.1m", callId: "MC-1045", actor: "Messaging" },
  { id: "a3", at: hm(8, 31), kind: "call", title: "Call received from Meridian Clear", detail: "MC-1042 · pay 41.2m", callId: "MC-1042", actor: "Messaging" },
  { id: "a4", at: hm(8, 40), kind: "call", title: "Call issued to Castlebridge Markets", detail: "MC-1044 · receive 8.7m", callId: "MC-1044", actor: "You" },
  { id: "a5", at: hm(8, 52), kind: "collateral", title: "Collateral instructed to Northbank AG", detail: "UST 27 · 6.2m market value", callId: "MC-1045", actor: "You", tone: "info" },
  { id: "a6", at: hm(9, 2), kind: "call", title: "Call received from Goldwave Securities", detail: "MC-1041 · pay 24.5m", callId: "MC-1041", actor: "Messaging" },
  { id: "a7", at: hm(9, 15), kind: "dispute", title: "Dispute with Kestrel Partners still open", detail: "MC-1038 · 0.9m · day 3", callId: "MC-1038", actor: "System", tone: "warning" },
  { id: "a8", at: hm(9, 48), kind: "call", title: "Call received from Banque Lemaire", detail: "MC-1043 · pay 11.2m", callId: "MC-1043", actor: "Messaging" },
  { id: "a9", at: hm(10, 30), kind: "collateral", title: "Receipt confirmed from Harrowgate Capital", detail: "MC-1047 · 3.4m", callId: "MC-1047", actor: "Custodian", tone: "positive" },
  { id: "a10", at: hm(10, 55), kind: "call", title: "Call received from Atlas Clearing", detail: "MC-1046 · pay 18.0m", callId: "MC-1046", actor: "Messaging" },
];

export function seed(): State {
  return {
    clock: hm(11, 20),
    calls: CALLS.map((c) => ({ ...c, allocations: c.allocations.map((a) => ({ ...a })) })),
    assets: ASSETS.map((a) => ({ ...a })),
    activity: ACTIVITY.map((a) => ({ ...a })),
    seq: 100,
  };
}

export const agreementById = Object.fromEntries(AGREEMENTS.map((a) => [a.id, a])) as Record<string, Agreement>;
