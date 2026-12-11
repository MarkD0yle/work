/* Keel — side panel navigation, an alternative to the tab strip.
 *
 * Works like an email inbox: the grid stays put, and one panel beside it shows
 * whichever security you click. Nothing is "opened", so nothing piles up. */

import { ArrowDown, ArrowUp, History, Maximize2, Minimize2, PanelTop } from "lucide-react";
import { useState, type ReactNode } from "react";
import { SCREENS, type PeekKind } from "./screens";
import { Button, IconButton, Menu, Segmented, SideFrame } from "./ui";

/** The security on show. `ta` is the grid row it came from, when there is one. */
export type Peek = { secId: string; kind: PeekKind; ta: number | null };

export function SidePanel({
  peek, recent, expanded, onKind, onStep, onPick, onExpand, onKeep, onClose, children,
}: {
  peek: Peek;
  /** Securities viewed before, newest first. */
  recent: string[];
  expanded: boolean;
  onKind: (k: PeekKind) => void;
  onStep: (by: 1 | -1) => void;
  onPick: (secId: string) => void;
  onExpand: () => void;
  /** Preview beside a grid: turn what is shown into a tab. Replaces "Fill the screen". */
  onKeep?: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const others = recent.filter((r) => r !== peek.secId);
  return (
    <SideFrame
      onClose={onClose}
      header={
        <>
        <IconButton label="Previous security (K)" onClick={() => onStep(-1)}><ArrowUp size={15} /></IconButton>
        <IconButton label="Next security (J)" onClick={() => onStep(1)}><ArrowDown size={15} /></IconButton>
        <span className="mx-1 h-5 w-px shrink-0 bg-neutral-200" />
        {onKeep && <span className="mr-1 ml-0.5 font-mono text-[12px] font-medium text-neutral-900">{peek.secId}</span>}
        <Segmented<PeekKind> size="sm" value={peek.kind} options={peek.ta === null ? SCREENS : [...SCREENS, { value: "ta", label: "Transaction" }]} onChange={onKind} />
        <div className="ml-auto flex items-center">
          <IconButton
            label="Recently viewed"
            disabled={others.length === 0}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setMenu({ x: r.right - 240, y: r.bottom + 4 });
            }}
          >
            <History size={15} />
          </IconButton>
          {onKeep ? (
            <Button size="sm" className="mx-1" icon={<PanelTop size={13} />} title="Keep this security open as a tab" onClick={onKeep}>
              {/* In a narrow panel the button keeps its icon and tooltip, so Close stays in reach. */}
              <span className="hidden @md:inline">Keep open</span>
            </Button>
          ) : (
            <IconButton label={expanded ? "Show the list again" : "Fill the screen"} onClick={onExpand}>
              {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </IconButton>
          )}
        </div>
        </>
      }
    >
      {children}
      {menu && (
        <Menu
          {...menu}
          onClose={() => setMenu(null)}
          items={[{ kind: "label", label: "Recently viewed" }, ...others.map((s) => ({ label: s, onSelect: () => onPick(s) }))]}
        />
      )}
    </SideFrame>
  );
}
