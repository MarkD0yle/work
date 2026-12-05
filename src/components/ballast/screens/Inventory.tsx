import { useState } from "react";
import {
  ContextPanel,
  DataTable,
  EmptyState,
  KeyValueGrid,
  MetricCard,
  MetricGrid,
  PageHeader,
  PanelHost,
  PanelSection,
  ProgressBar,
  type Column,
} from "../../patterns";
import { button } from "../../patterns/tokens";
import { CLASS_LABEL, agreementOf, costOf, effectiveBp, money, moneyFull, pct } from "../logic";
import { useNav } from "../nav";
import { useStore } from "../useStore";
import type { Asset, Call } from "../types";
import SubstituteModal from "./SubstituteModal";

/* Inventory — what we hold, what's free, and where each pledge sits.
 * Sorted by cost per dollar of credit, which is the order the optimiser
 * uses, so the table explains the proposals on the Allocate screen. */

type Row = Asset & { pledged: number };

export default function InventoryScreen() {
  const { state } = useStore();
  const [selected, setSelected] = useState<string | null>(null);

  const pledgedOf = (id: string) =>
    state.calls.flatMap((c) => c.allocations).reduce((s, l) => (l.assetId === id ? s + l.mv : s), 0);
  const rows: Row[] = state.assets.map((a) => ({ ...a, pledged: pledgedOf(a.id) })).sort((a, b) => effectiveBp(a) - effectiveBp(b));

  const free = rows.reduce((s, r) => s + r.available, 0);
  const pledged = rows.reduce((s, r) => s + r.pledged, 0);
  const cost = state.calls.reduce((s, c) => s + costOf(c.allocations, state.assets), 0);

  const columns: Column<Row>[] = [
    {
      key: "asset",
      header: "Asset",
      cell: (r) => (
        <span className="block whitespace-nowrap">
          <span className="block font-medium text-neutral-900">{r.code}</span>
          <span className="block text-[11px] text-neutral-500">{r.name}</span>
        </span>
      ),
      sortValue: (r) => r.code,
    },
    { key: "cls", header: "Class", cell: (r) => <span className="whitespace-nowrap">{CLASS_LABEL[r.cls]}</span>, sortValue: (r) => r.cls },
    { key: "hc", header: "Haircut", align: "right", cell: (r) => pct(r.haircut, 0), sortValue: (r) => r.haircut },
    { key: "eff", header: "Cost per $ credit", align: "right", cell: (r) => `${effectiveBp(r).toFixed(1)} bp`, sortValue: effectiveBp },
    { key: "free", header: "Free", align: "right", cell: (r) => <span title={moneyFull(r.available)}>{money(r.available)}</span>, sortValue: (r) => r.available },
    { key: "pledged", header: "Pledged", align: "right", cell: (r) => (r.pledged ? <span title={moneyFull(r.pledged)}>{money(r.pledged)}</span> : <span className="text-neutral-400">—</span>), sortValue: (r) => r.pledged },
    {
      key: "use",
      header: "In use",
      width: "w-40",
      cell: (r) => <ProgressBar label={`${r.code} in use`} value={r.pledged} max={r.pledged + r.available || 1} />,
      sortValue: (r) => r.pledged / (r.pledged + r.available || 1),
    },
  ];

  const asset = rows.find((r) => r.id === selected) ?? null;

  const main = (
    <div className="space-y-5 px-6 py-5">
      <PageHeader title="Inventory" description="Collateral we hold, cheapest to pledge first." />
      <MetricGrid columns={3}>
        <MetricCard label="Free to pledge" value={money(free)} caption={`of ${money(free + pledged)} held`} />
        <MetricCard label="Pledged" value={money(pledged)} caption={`${state.calls.filter((c) => c.allocations.length).length} calls`} />
        <MetricCard label="Funding cost" value={`$${Math.round(cost).toLocaleString("en-GB")}`} caption="per day, on everything pledged" />
      </MetricGrid>
      <DataTable caption="Collateral inventory" columns={columns} rows={rows} rowKey={(r) => r.id} onRowClick={(r) => setSelected(r.id)} activeKey={selected} density="comfortable" />
    </div>
  );

  return (
    <div className="h-full p-4">
      <PanelHost
        label="Asset detail"
        open={!!asset}
        onClose={() => setSelected(null)}
        mode="push"
        main={main}
        panel={asset ? <AssetPanel asset={asset} calls={state.calls} onClose={() => setSelected(null)} /> : null}
      />
    </div>
  );
}

function AssetPanel({ asset, calls, onClose }: { asset: Row; calls: Call[]; onClose: () => void }) {
  const nav = useNav();
  const [sub, setSub] = useState<Call | null>(null);
  const pledges = calls.filter((c) => c.allocations.some((l) => l.assetId === asset.id));
  return (
    <>
      <ContextPanel eyebrow={`${asset.code} · ${CLASS_LABEL[asset.cls]}`} title={asset.name} onClose={onClose}>
        <PanelSection title="Terms">
          <KeyValueGrid
            layout="rows"
            columns={1}
            items={[
              { label: "Haircut", value: pct(asset.haircut, 0), mono: true },
              { label: "Funding cost", value: `${asset.costBp} bp a year`, mono: true },
              { label: "Cost per $ credit", value: `${effectiveBp(asset).toFixed(1)} bp`, mono: true },
              { label: "Free", value: moneyFull(asset.available), mono: true },
              { label: "Pledged", value: moneyFull(asset.pledged), mono: true },
            ]}
          />
        </PanelSection>
        <PanelSection title="Pledged to" last>
          {pledges.length === 0 ? (
            <EmptyState kind="clear" title="Not pledged" description="All of it is free to use." compact />
          ) : (
            <ul className="divide-y divide-neutral-100">
              {pledges.map((c) => {
                const mv = c.allocations.find((l) => l.assetId === asset.id)!.mv;
                return (
                  <li key={c.id} className="flex items-center gap-2 py-2 text-xs">
                    <button type="button" className="min-w-0 flex-1 text-left hover:underline" onClick={() => nav.go("calls", { callId: c.id, filter: "all" })}>
                      <span className="font-medium text-neutral-900">{agreementOf(c).counterparty}</span>
                      <span className="block text-neutral-500">{c.id}</span>
                    </button>
                    <span className="tabular-nums">{money(mv)}</span>
                    <button type="button" className={button.ghost} onClick={() => setSub(c)}>
                      Substitute
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </PanelSection>
      </ContextPanel>
      {sub && <SubstituteModal call={sub} fromAssetId={asset.id} onClose={() => setSub(null)} />}
    </>
  );
}
