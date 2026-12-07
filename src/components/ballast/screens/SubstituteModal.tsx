import { useState } from "react";
import { Modal, useToast } from "../../patterns";
import { button, cx } from "../../patterns/tokens";
import { agreementOf, dailyCost, effectiveBp, money, pct, postHaircut } from "../logic";
import { useStore } from "../useStore";
import type { Call } from "../types";

/* Substitute — swap one pledged asset for another without changing the
 * credit the counterparty holds. Candidates are eligible, ranked by cost,
 * and the ones that can't cover the credit are shown but disabled, so the
 * analyst sees why the obvious choice isn't offered. */

const REASONS = ["Recalled for trading", "Cheaper alternative available", "Approaching maturity"];

export default function SubstituteModal({ call, fromAssetId, onClose }: { call: Call; fromAssetId: string; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const toast = useToast();
  const ag = agreementOf(call);
  const from = state.assets.find((a) => a.id === fromAssetId)!;
  const line = call.allocations.find((l) => l.assetId === fromAssetId)!;
  const credit = postHaircut(line.mv, from);
  const costNow = dailyCost(line.mv, from);
  const [reason, setReason] = useState(REASONS[0]);

  const candidates = state.assets
    .filter((a) => a.id !== from.id && ag.eligible.includes(a.cls))
    .map((a) => {
      const mv = Math.ceil(credit / (1 - a.haircut) / 1000) * 1000;
      return { asset: a, mv, ok: a.available >= mv, delta: dailyCost(mv, a) - costNow };
    })
    .sort((x, y) => Number(y.ok) - Number(x.ok) || effectiveBp(x.asset) - effectiveBp(y.asset));
  const [pick, setPick] = useState<string | null>(candidates.find((c) => c.ok)?.asset.id ?? null);
  const chosen = candidates.find((c) => c.asset.id === pick);

  function confirm() {
    if (!chosen) return;
    dispatch({ type: "substitute", id: call.id, from: from.id, to: chosen.asset.id, mv: chosen.mv });
    toast.show({ title: `${from.code} replaced with ${chosen.asset.code}`, description: `${ag.counterparty} · ${reason}`, tone: "positive" });
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={`Substitute ${from.code}`}
      description={`${call.id} · ${ag.counterparty} holds ${money(credit)} of credit from ${money(line.mv)} ${from.code}. The replacement must cover the same.`}
      footer={
        <div className="flex w-full justify-end gap-2">
          <button type="button" className={button.secondary} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className={button.primary} disabled={!chosen?.ok} onClick={confirm}>
            Substitute
          </button>
        </div>
      }
    >
      <fieldset className="space-y-1">
        <legend className="mb-2 text-[11px] font-medium text-neutral-500">Replace with</legend>
        {candidates.map((c) => (
          <label
            key={c.asset.id}
            className={cx(
              "flex items-center gap-3 border px-3 py-2 text-xs",
              pick === c.asset.id ? "border-neutral-900 bg-neutral-50" : "border-neutral-200",
              c.ok ? "cursor-pointer hover:bg-neutral-50" : "cursor-not-allowed opacity-50",
            )}
          >
            <input type="radio" name="sub" value={c.asset.id} checked={pick === c.asset.id} disabled={!c.ok} onChange={() => setPick(c.asset.id)} />
            <span className="min-w-0 flex-1">
              <span className="font-medium text-neutral-900">{c.asset.code}</span>
              <span className="ml-1.5 text-neutral-500">{c.asset.name}</span>
              <span className="block text-neutral-500">
                {c.ok ? `Send ${money(c.mv)} · haircut ${pct(c.asset.haircut, 0)}` : `Needs ${money(c.mv)}, only ${money(c.asset.available)} free`}
              </span>
            </span>
            {c.ok && (
              <span className="text-right tabular-nums text-neutral-700">
                {c.delta <= 0 ? "−" : "+"}${Math.abs(Math.round(c.delta)).toLocaleString("en-GB")}
                <span className="block text-[10px] text-neutral-400">per day</span>
              </span>
            )}
          </label>
        ))}
      </fieldset>
      <label className="mt-4 block">
        <span className="text-[11px] font-medium text-neutral-500">Reason</span>
        <select value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 block w-full border border-neutral-300 bg-white px-2 py-1.5 text-xs">
          {REASONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
    </Modal>
  );
}
