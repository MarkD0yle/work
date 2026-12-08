import { useMemo, useState } from "react";
import { Modal, ProgressBar, SegmentedControl, useToast } from "../../patterns";
import { button, cx } from "../../patterns/tokens";
import { CLASS_LABEL, agreementOf, dailyCost, effectiveBp, money, moneyFull, pct, postHaircut, propose, time, type Mode } from "../logic";
import { useNav } from "../nav";
import { useStore } from "../useStore";
import type { AssetClass, Call } from "../types";

/* Allocate — the optimiser proposes, the analyst decides.
 * Every line says why it was picked (cost per dollar of credit), the
 * analyst can strike an asset and the proposal reflows, and the saving
 * against cash is shown so the default is easy to trust. */

export default function AllocateModal({ call, need, onClose }: { call: Call; need: number; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const nav = useNav();
  const toast = useToast();
  const ag = agreementOf(call);
  const [mode, setMode] = useState<Mode>("cost");
  const [excluded, setExcluded] = useState<Set<string>>(new Set());

  const proposal = useMemo(() => propose(need, ag.eligible, state.assets, mode, excluded), [need, ag.eligible, state.assets, mode, excluded]);
  const covered = proposal.covered >= need;
  const saving = proposal.cashCost - proposal.cost;
  const ineligible = (Object.keys(CLASS_LABEL) as AssetClass[]).filter((c) => !ag.eligible.includes(c));

  function toggle(id: string) {
    setExcluded((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function instruct() {
    dispatch({ type: "instruct", id: call.id, lines: proposal.lines });
    toast.show({
      title: `Collateral instructed to ${ag.counterparty}`,
      description: `${proposal.lines.length} ${proposal.lines.length === 1 ? "line" : "lines"} · ${money(proposal.covered)} credited`,
      tone: "positive",
      action: { label: "Back to today", onClick: () => nav.go("today") },
    });
    onClose();
  }

  const excludedAssets = state.assets.filter((a) => excluded.has(a.id));

  return (
    <Modal
      open
      onClose={onClose}
      size="xl"
      title={`Allocate ${money(need)} to ${ag.counterparty}`}
      description={`${call.id} · ${ag.id} · cut-off ${time(ag.cutoff)}`}
      footer={
        <div className="flex w-full items-center gap-3">
          <span className="text-xs text-neutral-500">
            {covered ? (
              saving > 0 ? (
                <>
                  Costs <strong className="font-semibold text-neutral-900">${Math.round(proposal.cost).toLocaleString("en-GB")}</strong> a day, ${Math.round(saving).toLocaleString("en-GB")} less than cash.
                </>
              ) : (
                <>Costs ${Math.round(proposal.cost).toLocaleString("en-GB")} a day.</>
              )
            ) : (
              <span className="text-red-700">Short by {money(need - proposal.covered)}. Bring back an asset or switch to cash.</span>
            )}
          </span>
          <span className="ml-auto flex gap-2">
            <button type="button" className={button.secondary} onClick={onClose}>
              Cancel
            </button>
            <button type="button" className={button.primary} disabled={!covered} onClick={instruct}>
              Instruct collateral
            </button>
          </span>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl<Mode>
            label="Allocation method"
            value={mode}
            onChange={setMode}
            options={[
              { value: "cost", label: "Lowest cost" },
              { value: "cash", label: "Cash only" },
            ]}
          />
          <span className="text-xs text-neutral-500">
            Eligible: {ag.eligible.map((c) => CLASS_LABEL[c]).join(", ")}
            {ineligible.length > 0 && <span className="text-neutral-400"> · not {ineligible.map((c) => CLASS_LABEL[c].toLowerCase()).join(", ")}</span>}
          </span>
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-neutral-700">Credit after haircuts</span>
            <span className="text-neutral-500 tabular-nums">
              <span className="font-medium text-neutral-900">{money(proposal.covered)}</span> of {money(need)}
            </span>
          </div>
          <ProgressBar label="Credit after haircuts" value={Math.min(proposal.covered, need)} max={need} tone={covered ? "positive" : "negative"} />
        </div>

        <table className="w-full text-xs">
          <caption className="sr-only">Proposed collateral</caption>
          <thead>
            <tr className="border-b border-neutral-200 whitespace-nowrap text-neutral-500">
              <th scope="col" className="py-2 text-left font-medium">Asset</th>
              <th scope="col" className="py-2 text-right font-medium">Market value</th>
              <th scope="col" className="py-2 text-right font-medium">Haircut</th>
              <th scope="col" className="py-2 text-right font-medium">Credit</th>
              <th scope="col" className="py-2 text-right font-medium" title="Funding cost per dollar of credit, after haircut">
                Cost per $ credit
              </th>
              <th scope="col" className="py-2 text-right font-medium">Cost / day</th>
              <th scope="col" className="py-2" />
            </tr>
          </thead>
          <tbody>
            {proposal.lines.map((l, i) => {
              const a = state.assets.find((x) => x.id === l.assetId)!;
              return (
                <tr key={l.assetId} className="border-b border-neutral-100">
                  <td className="py-2">
                    <span className="font-medium text-neutral-900">{a.code}</span>
                    <span className="ml-1.5 text-neutral-500">{a.name}</span>
                    {i === 0 && mode === "cost" && <span className="ml-1.5 text-[10px] font-semibold tracking-wider text-neutral-400 uppercase">Cheapest</span>}
                  </td>
                  <td className="py-2 text-right tabular-nums" title={moneyFull(l.mv)}>
                    {money(l.mv)}
                  </td>
                  <td className="py-2 text-right tabular-nums">{pct(a.haircut, 0)}</td>
                  <td className="py-2 text-right tabular-nums">{money(postHaircut(l.mv, a))}</td>
                  <td className="py-2 text-right tabular-nums">{effectiveBp(a).toFixed(1)} bp</td>
                  <td className="py-2 text-right tabular-nums">${Math.round(dailyCost(l.mv, a)).toLocaleString("en-GB")}</td>
                  <td className="py-2 text-right">
                    <button type="button" className={button.ghost} onClick={() => toggle(a.id)} aria-label={`Don't use ${a.code}`}>
                      Remove
                    </button>
                  </td>
                </tr>
              );
            })}
            {proposal.lines.length === 0 && (
              <tr>
                <td colSpan={7} className="py-6 text-center text-neutral-500">
                  No eligible inventory left for this method.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {excludedAssets.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
            Left out:
            {excludedAssets.map((a) => (
              <button key={a.id} type="button" onClick={() => toggle(a.id)} className={cx(button.secondary, "py-0.5")} aria-label={`Use ${a.code} again`}>
                {a.code} ↺
              </button>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
