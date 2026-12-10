/* Keel — the bar at the top of a security's tab.
 *
 * One tab per security: its three screens are a switch inside the tab, not
 * three tabs. The bar names the security once, so the screens below do not
 * repeat it. */

import { Columns2 } from "lucide-react";
import { securityInfo } from "./data";
import { SCREENS, type PanelKind } from "./screens";
import type { Tab } from "./types";
import { Segmented } from "./ui";

export function SecurityBar({ tab, onKind, onBeside }: { tab: Tab; onKind: (k: PanelKind) => void; onBeside: () => void }) {
  const sec = securityInfo(tab.secId!);
  return (
    <header className="flex h-11 shrink-0 items-center gap-3 border-b border-neutral-200 bg-white pr-2 pl-4">
      <h2 className="font-mono text-[12.5px] font-medium text-neutral-950">{sec.secId}</h2>
      <span className="min-w-0 truncate text-[13px] text-neutral-500">
        {sec.issuer} · {sec.assetClass}
      </span>
      <span className="ml-auto" />
      <Segmented<PanelKind> size="sm" value={tab.kind as PanelKind} options={SCREENS} onChange={onKind} />
      <button
        type="button"
        aria-label="Show another screen of this security beside this one"
        title="Show another screen beside this one"
        onClick={onBeside}
        className="flex h-7 w-7 shrink-0 items-center justify-center text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-keel"
      >
        <Columns2 size={15} />
      </button>
    </header>
  );
}
