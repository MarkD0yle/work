import { useState } from "react";
import {
  Banner,
  ConfirmDialog,
  ContextPanel,
  KeyValueGrid,
  PanelMetaGrid,
  PanelSection,
  StatusBadge,
  Timeline,
  useToast,
} from "../../patterns";
import { button, cx } from "../../patterns/tokens";
import {
  agreementOf,
  coveredBy,
  difference,
  duration,
  minutesLeft,
  money,
  moneyFull,
  pct,
  shortfall,
  statusView,
  time,
  tolerance,
  withinTolerance,
} from "../logic";
import { useNav } from "../nav";
import { useStore } from "../useStore";
import type { Call } from "../types";
import AllocateModal from "./AllocateModal";
import SubstituteModal from "./SubstituteModal";

const REASONS = [
  "Trade population: trades missing or extra",
  "Valuation: mark-to-market differs",
  "Collateral balance: held amount differs",
  "Threshold or MTA applied incorrectly",
];

export default function CallPanel({ call }: { call: Call }) {
  const { state, dispatch } = useStore();
  const nav = useNav();
  const toast = useToast();
  const { clock, assets } = state;
  const ag = agreementOf(call);
  const sv = statusView(call, clock);
  const diff = difference(call);
  const inTol = withinTolerance(call);
  const left = minutesLeft(call, clock);
  const need = shortfall(call, assets);

  const [disputing, setDisputing] = useState(!inTol && ag.kind === "CSA" && call.status === "new");
  const [reason, setReason] = useState(REASONS[0]);
  const [allocating, setAllocating] = useState(false);
  const [confirmTheirs, setConfirmTheirs] = useState(false);
  const [substituting, setSubstituting] = useState<string | null>(null);

  const events = state.activity
    .filter((a) => a.callId === call.id)
    .sort((a, b) => b.at - a.at)
    .map((a) => ({ id: a.id, at: time(a.at), title: a.title, actor: a.actor, detail: a.detail, tone: a.tone }));

  function agree(amount: number, dispute?: { amount: number; reason: string }) {
    // No toast: the panel itself changes to the Collateral step.
    dispatch({ type: "agree", id: call.id, amount, dispute });
  }

  return (
    <>
      <ContextPanel
        eyebrow={`${call.id} · ${ag.kind} · ${call.direction === "pay" ? "We pay" : "We receive"}`}
        title={ag.counterparty}
        onClose={() => nav.openCall(null)}
      >
        <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 px-5 py-3">
          <StatusBadge {...sv} />
          {(call.disputed ?? 0) > 0 && <StatusBadge tone="warning" label={`${money(call.disputed!)} in dispute`} />}
          {call.direction === "pay" && (call.status === "new" || call.status === "agreed") && (
            <span className={cx("ml-auto text-xs tabular-nums", left < 0 ? "text-red-700" : left <= 60 ? "text-amber-700" : "text-neutral-500")}>
              {left >= 0 ? `Cut-off in ${duration(left)}` : `Cut-off missed by ${duration(left)}`}
            </span>
          )}
        </div>

        <PanelMetaGrid
          items={[
            { label: "Called", value: <span title={moneyFull(call.called)}>{money(call.called)}</span> },
            { label: "Cut-off", value: time(ag.cutoff) },
            { label: "Agreement", value: ag.id },
            { label: "Received", value: time(call.receivedAt) },
          ]}
        />

        {call.direction === "pay" && (
          <PanelSection title="Reconciliation" trailing={inTol ? "Within tolerance" : "Outside tolerance"}>
            <KeyValueGrid
              layout="rows"
              columns={1}
              items={[
                { label: "Their call", value: moneyFull(call.called), mono: true },
                { label: "Our calculation", value: moneyFull(call.ours), mono: true },
                { label: "Difference", value: `${diff > 0 ? "+" : ""}${money(diff)} (${pct(Math.abs(diff) / call.called)})`, mono: true },
                { label: "Tolerance (MTA or 2%)", value: money(tolerance(call)), mono: true },
              ]}
            />
          </PanelSection>
        )}

        {/* ---------- Decide ---------- */}
        {call.direction === "pay" && call.status === "new" && (
          <PanelSection title="Decide">
            {ag.kind === "CCP" ? (
              <div className="space-y-3">
                <p className="text-xs text-neutral-600">Clearing houses are paid in full and on time. Raise any query with the CCP after settlement.</p>
                <button type="button" className={button.primary} onClick={() => agree(call.called)}>
                  Agree {money(call.called)}
                </button>
              </div>
            ) : !disputing ? (
              <div className="space-y-3">
                <p className="text-xs text-neutral-600">
                  {inTol ? "The difference is inside tolerance. Agreeing in full avoids a dispute you would spend more to run than it is worth." : "Outside tolerance. Agree our figure and dispute the rest."}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={button.primary} onClick={() => agree(call.called)}>
                    Agree in full · {money(call.called)}
                  </button>
                  {diff > 0 && (
                    <button type="button" className={button.secondary} onClick={() => setDisputing(true)}>
                      Dispute {money(diff)}
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-neutral-600">
                  Agree and move <strong className="font-semibold text-neutral-900">{money(call.ours)}</strong> today. Dispute the{" "}
                  <strong className="font-semibold text-neutral-900">{money(diff)}</strong> difference with {ag.counterparty}.
                </p>
                <label className="block">
                  <span className="text-[11px] font-medium text-neutral-500">Reason</span>
                  <select value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 block w-full border border-neutral-300 bg-white px-2 py-1.5 text-xs">
                    {REASONS.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={button.primary} onClick={() => agree(call.ours, { amount: diff, reason })}>
                    Agree {money(call.ours)} · dispute {money(diff)}
                  </button>
                  <button type="button" className={button.secondary} onClick={() => agree(call.called)}>
                    Agree in full instead
                  </button>
                </div>
              </div>
            )}
          </PanelSection>
        )}

        {/* ---------- Collateral ---------- */}
        {call.direction === "pay" && call.status !== "new" && (
          <PanelSection title="Collateral" trailing={`${money(coveredBy(call.allocations, assets))} credited of ${money(call.agreed ?? 0)}`}>
            {call.allocations.length > 0 ? (
              <table className="w-full text-xs">
                <caption className="sr-only">Collateral sent</caption>
                <thead>
                  <tr className="border-b border-neutral-200 whitespace-nowrap text-neutral-500">
                    <th scope="col" className="py-1.5 text-left font-medium">Asset</th>
                    <th scope="col" className="py-1.5 text-right font-medium">Market value</th>
                    <th scope="col" className="py-1.5 text-right font-medium">Haircut</th>
                    <th scope="col" className="py-1.5 text-right font-medium" />
                  </tr>
                </thead>
                <tbody>
                  {call.allocations.map((l) => {
                    const a = assets.find((x) => x.id === l.assetId)!;
                    return (
                      <tr key={l.assetId} className="border-b border-neutral-100">
                        <td className="py-1.5">
                          <span className="block font-medium text-neutral-900">{a.code}</span>
                          <span className="block text-[11px] text-neutral-500">{a.name}</span>
                        </td>
                        <td className="py-1.5 text-right tabular-nums">{money(l.mv)}</td>
                        <td className="py-1.5 text-right tabular-nums">{pct(a.haircut, 0)}</td>
                        <td className="py-1.5 text-right">
                          {call.status !== "agreed" && (
                            <button type="button" className={button.ghost} onClick={() => setSubstituting(l.assetId)}>
                              Substitute
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="text-xs text-neutral-500">Nothing sent yet.</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {call.status === "agreed" && need > 0 && (
                <button type="button" className={button.primary} onClick={() => setAllocating(true)}>
                  Allocate {money(need)}
                </button>
              )}
              {call.status === "instructed" && (
                <button
                  type="button"
                  className={button.secondary}
                  onClick={() => {
                    dispatch({ type: "settle", id: call.id });
                    toast.show({ title: `${call.id} settled`, tone: "positive" });
                  }}
                >
                  Mark settled
                </button>
              )}
            </div>
          </PanelSection>
        )}

        {/* ---------- Dispute ---------- */}
        {(call.disputed ?? 0) > 0 && (
          <PanelSection title="Dispute" trailing={`Day ${(call.disputeAgeDays ?? 0) + 1}`}>
            {(call.disputeAgeDays ?? 0) >= 2 && (
              <div className="mb-3">
                <Banner tone="warning" title="Open for 3 days or more">
                  Most CSAs expect escalation by now. Agree a fix or take it to a senior contact.
                </Banner>
              </div>
            )}
            <KeyValueGrid
              layout="rows"
              columns={1}
              items={[
                { label: "Amount", value: moneyFull(call.disputed!), mono: true },
                { label: "Reason", value: call.disputeReason },
              ]}
            />
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className={button.secondary}
                onClick={() => {
                  dispatch({ type: "resolve", id: call.id, outcome: "ours" });
                  toast.show({ title: "Dispute closed on our figure", tone: "positive" });
                }}
              >
                They accepted ours
              </button>
              <button type="button" className={button.ghost} onClick={() => setConfirmTheirs(true)}>
                Accept their figure
              </button>
            </div>
          </PanelSection>
        )}

        {/* ---------- Receive ---------- */}
        {call.direction === "receive" && call.status === "awaiting" && (
          <PanelSection title="Delivery">
            <p className="mb-3 text-xs text-neutral-600">
              We called {ag.counterparty} for {money(call.called)}. Confirm once the custodian shows it received.
            </p>
            <button
              type="button"
              className={button.primary}
              onClick={() => {
                dispatch({ type: "received", id: call.id });
                toast.show({ title: `Receipt from ${ag.counterparty} confirmed`, tone: "positive" });
              }}
            >
              Confirm receipt
            </button>
          </PanelSection>
        )}

        <PanelSection title="History" last>
          <Timeline events={events} label={`History of ${call.id}`} />
        </PanelSection>
      </ContextPanel>

      {allocating && <AllocateModal call={call} need={need} onClose={() => setAllocating(false)} />}
      {substituting && <SubstituteModal call={call} fromAssetId={substituting} onClose={() => setSubstituting(null)} />}

      <ConfirmDialog
        open={confirmTheirs}
        onClose={() => setConfirmTheirs(false)}
        onConfirm={() => {
          dispatch({ type: "resolve", id: call.id, outcome: "theirs" });
          setConfirmTheirs(false);
          toast.show({ title: `Agreed amount now ${money((call.agreed ?? 0) + (call.disputed ?? 0))}`, description: "Send the shortfall before cut-off.", tone: "warning" });
        }}
        title={`Accept their figure on ${call.id}?`}
        description={`The ${money(call.disputed ?? 0)} in dispute becomes owed. You'll need to send more collateral on ${call.id} before ${time(ag.cutoff)}.`}
        confirmLabel="Accept their figure"
      />
    </>
  );
}
