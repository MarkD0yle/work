import { useEffect, useReducer, type ReactNode } from "react";
import { StoreContext, type Action } from "./useStore";
import { seed } from "./data";
import { agreementOf, money } from "./logic";
import type { Activity, Allocation, Call, State } from "./types";

/* One reducer owns every change. Each action writes its own audit entry,
 * so the activity log cannot drift from the data it describes. */

const KEY = "ballast.v1";

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch {
    /* fall through to seed */
  }
  return seed();
}

function log(s: State, entry: Omit<Activity, "id" | "at" | "actor"> & { actor?: string }): State {
  const seq = s.seq + 1;
  return { ...s, seq, activity: [...s.activity, { actor: "You", ...entry, id: `a${seq}`, at: s.clock }] };
}

function patch(s: State, id: string, fn: (c: Call) => Call): State {
  return { ...s, calls: s.calls.map((c) => (c.id === id ? fn(c) : c)) };
}

function moveInventory(s: State, deltas: Record<string, number>): State {
  return { ...s, assets: s.assets.map((a) => (deltas[a.id] ? { ...a, available: a.available + deltas[a.id] } : a)) };
}

function reducer(s: State, action: Action): State {
  if (action.type === "reset") return seed();
  if (action.type === "advance") return { ...s, clock: Math.min(s.clock + action.minutes, 17 * 60) };

  const call = s.calls.find((c) => c.id === action.id);
  if (!call) return s;
  const cp = agreementOf(call).counterparty;

  switch (action.type) {
    case "agree": {
      let next = patch(s, call.id, (c) => ({
        ...c,
        status: "agreed",
        agreed: action.amount,
        disputed: action.dispute?.amount,
        disputeReason: action.dispute?.reason,
        disputeAgeDays: action.dispute ? 0 : undefined,
      }));
      next = log(next, { kind: "call", callId: call.id, title: `Agreed ${money(action.amount)} with ${cp}`, detail: call.id, tone: "info" });
      if (action.dispute) {
        next = log(next, {
          kind: "dispute",
          callId: call.id,
          title: `Disputed ${money(action.dispute.amount)} with ${cp}`,
          detail: action.dispute.reason,
          tone: "warning",
        });
      }
      return next;
    }
    case "instruct": {
      const deltas: Record<string, number> = {};
      for (const l of action.lines) deltas[l.assetId] = (deltas[l.assetId] ?? 0) - l.mv;
      let next = moveInventory(s, deltas);
      next = patch(next, call.id, (c) => ({ ...c, status: "instructed", allocations: mergeLines(c.allocations, action.lines) }));
      const what = action.lines
        .map((l) => `${s.assets.find((a) => a.id === l.assetId)?.code} ${money(l.mv)}`)
        .join(", ");
      return log(next, { kind: "collateral", callId: call.id, title: `Collateral instructed to ${cp}`, detail: `${call.id} · ${what}`, tone: "info" });
    }
    case "settle": {
      const next = patch(s, call.id, (c) => ({ ...c, status: "settled" }));
      return log(next, { kind: "collateral", callId: call.id, title: `Delivery to ${cp} settled`, detail: call.id, actor: "Custodian", tone: "positive" });
    }
    case "received": {
      const next = patch(s, call.id, (c) => ({ ...c, status: "settled" }));
      return log(next, { kind: "collateral", callId: call.id, title: `Receipt confirmed from ${cp}`, detail: `${call.id} · ${money(call.agreed ?? call.called)}`, actor: "Custodian", tone: "positive" });
    }
    case "resolve": {
      const amount = call.disputed ?? 0;
      if (action.outcome === "ours") {
        const next = patch(s, call.id, (c) => ({ ...c, disputed: undefined, disputeReason: undefined, disputeAgeDays: undefined }));
        return log(next, { kind: "dispute", callId: call.id, title: `${cp} accepted our figure`, detail: `${call.id} · ${money(amount)} closed`, tone: "positive" });
      }
      // We accept their figure: the difference becomes owed, so the call
      // goes back to "agreed" with a top-up to allocate.
      const next = patch(s, call.id, (c) => ({
        ...c,
        agreed: (c.agreed ?? 0) + amount,
        disputed: undefined,
        disputeReason: undefined,
        disputeAgeDays: undefined,
        status: "agreed",
      }));
      return log(next, { kind: "dispute", callId: call.id, title: `Accepted the figure from ${cp}`, detail: `${call.id} · agreed amount up ${money(amount)}`, tone: "warning" });
    }
    case "substitute": {
      const fromAsset = s.assets.find((a) => a.id === action.from);
      const toAsset = s.assets.find((a) => a.id === action.to);
      const line = call.allocations.find((a) => a.assetId === action.from);
      if (!fromAsset || !toAsset || !line) return s;
      let next = moveInventory(s, { [action.from]: line.mv, [action.to]: -action.mv });
      next = patch(next, call.id, (c) => ({
        ...c,
        allocations: mergeLines(
          c.allocations.filter((a) => a.assetId !== action.from),
          [{ assetId: action.to, mv: action.mv }],
        ),
      }));
      return log(next, {
        kind: "collateral",
        callId: call.id,
        title: `Substituted ${fromAsset.code} for ${toAsset.code} with ${cp}`,
        detail: `${call.id} · ${money(line.mv)} returned, ${money(action.mv)} delivered`,
        tone: "info",
      });
    }
  }
}

function mergeLines(a: Allocation[], b: Allocation[]): Allocation[] {
  const out = a.map((x) => ({ ...x }));
  for (const l of b) {
    const hit = out.find((x) => x.assetId === l.assetId);
    if (hit) hit.mv += l.mv;
    else out.push({ ...l });
  }
  return out;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(state));
  }, [state]);
  return <StoreContext.Provider value={{ state, dispatch }}>{children}</StoreContext.Provider>;
}
