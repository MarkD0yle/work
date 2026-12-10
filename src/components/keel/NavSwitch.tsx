/* Keel — picks how open screens are handled, so the options can be compared. */

import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { NAV_MODES, type NavMode } from "./navMode";
import { Menu } from "./ui";

export function NavSwitch({ mode, onMode }: { mode: NavMode; onMode: (m: NavMode) => void }) {
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  return (
    <>
      <button
        type="button"
        aria-haspopup="menu"
        title="Change how screens open"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setMenu({ x: r.right - 240, y: r.bottom + 4 });
        }}
        className="flex h-7 shrink-0 items-center gap-1 px-2 text-[12px] font-medium whitespace-nowrap text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900"
      >
        {NAV_MODES.find((m) => m.value === mode)?.label}
        <ChevronDown size={13} />
      </button>
      {menu && (
        <Menu
          {...menu}
          onClose={() => setMenu(null)}
          items={[
            { kind: "label", label: "How screens open" },
            ...NAV_MODES.map((m) => ({
              label: m.label,
              icon: m.value === mode ? <Check size={14} className="text-keel" /> : undefined,
              onSelect: () => onMode(m.value),
            })),
          ]}
        />
      )}
    </>
  );
}
