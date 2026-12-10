/* Keel — the ribbon.
 *
 * Kept because users already know where things live. Styled after Linear:
 * the tabs are quiet pills on the canvas and the commands sit in one white
 * panel. What changed:
 * - One quiet icon style instead of full-colour clip art, so nothing competes
 *   with the primary action.
 * - The contextual tab (indigo, far right) opens by itself when a screen gets
 *   focus, as in Office, and shows only that screen's commands.
 * - Commands are disabled until they can act (Post, Reverse and Delete need a
 *   selection), so the ribbon shows what you can do now.
 * - The ribbon can collapse to a single row of tabs to give the grid room. */

import clsx from "clsx";
import { ChevronDown, ChevronUp } from "lucide-react";
import { useState, type MouseEvent, type ReactNode } from "react";
import { CONTEXT, RIBBON_CONTEXT_KEY, RIBBON_TABS, TABS, type Cmd } from "./ribbonData";
import type { ViewKind } from "./types";

type Props = {
  context?: ViewKind;
  /** Subtitle for the contextual tab, e.g. the security ID. */
  contextHint?: string;
  selected: string;
  onSelect: (tab: string) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  isDisabled: (id: string) => boolean;
  toggles: Record<string, boolean>;
  onToggle: (id: string) => void;
  onCommand: (id: string, anchor?: HTMLElement) => void;
  trailing?: ReactNode;
  /** Leave room on the left of the tab row (when the sidebar is collapsed). */
  inset?: boolean;
};

export function Ribbon({
  context, contextHint, selected, onSelect, collapsed, onToggleCollapsed, isDisabled, toggles, onToggle, onCommand, trailing, inset,
}: Props) {
  const ctx = context ? CONTEXT[context] : undefined;
  const CTX_KEY = RIBBON_CONTEXT_KEY;
  const groups = selected === CTX_KEY && ctx ? ctx.groups : TABS[selected] ?? TABS.Home;
  const [peek, setPeek] = useState(false);
  const showBody = !collapsed || peek;

  return (
    <div className="relative z-20 shrink-0" onMouseLeave={() => setPeek(false)}>
      {/* Tab row */}
      <div role="tablist" aria-label="Ribbon" className={clsx("flex h-8 items-center gap-0.5", inset && "pl-20")}>
        {RIBBON_TABS.map((name) => (
          <RibbonTab
            key={name}
            active={selected === name && showBody}
            onClick={() => {
              onSelect(name);
              if (collapsed) setPeek(selected === name ? !peek : true);
            }}
          >
            {name}
          </RibbonTab>
        ))}
        {ctx && (
          <>
            <span className="mx-1.5 h-4 w-px bg-neutral-300" aria-hidden />
            <RibbonTab
              contextual
              active={selected === CTX_KEY && showBody}
              onClick={() => {
                onSelect(CTX_KEY);
                if (collapsed) setPeek(selected === CTX_KEY ? !peek : true);
              }}
            >
              {ctx.label}
              {contextHint && <span className="ml-1.5 font-normal text-[#5e6ad2]/60">{contextHint}</span>}
            </RibbonTab>
          </>
        )}
        <div className="ml-auto flex items-center gap-1">
          {trailing}
          <button
            type="button"
            onClick={() => {
              onToggleCollapsed();
              setPeek(false);
            }}
            title={collapsed ? "Pin the ribbon open" : "Collapse the ribbon"}
            aria-label={collapsed ? "Expand ribbon" : "Collapse ribbon"}
            className="flex h-7 w-7 items-center justify-center text-neutral-500 hover:bg-neutral-200/70 hover:text-neutral-900"
          >
            {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>
        </div>
      </div>

      {/* Command body */}
      {showBody && (
        <div
          role="tabpanel"
          className={clsx(
            "mt-2 flex h-[92px] items-stretch overflow-x-auto border border-neutral-200 bg-white px-2",
            collapsed && "absolute inset-x-0 top-8 shadow-lg shadow-neutral-900/10",
          )}
        >
          {groups.map((g, gi) => (
            <div key={g.label} className={clsx("flex shrink-0 flex-col", gi > 0 && "border-l border-neutral-100")}>
              <div className="flex flex-1 items-start gap-0.5 px-1.5 pt-1.5">
                {g.items.map((it, i) =>
                  "stack" in it ? (
                    <div key={i} className="flex flex-col">
                      {it.stack.map((s) =>
                        "toggle" in s ? (
                          <SmallToggle key={s.id} label={s.label} checked={!!toggles[s.id]} onChange={() => onToggle(s.id)} />
                        ) : (
                          <SmallCmd key={s.id} cmd={s} disabled={isDisabled(s.id)} onClick={(e) => onCommand(s.id, e.currentTarget)} />
                        ),
                      )}
                    </div>
                  ) : (
                    <LargeCmd key={it.id} cmd={it} disabled={isDisabled(it.id)} onClick={(e) => onCommand(it.id, e.currentTarget)} />
                  ),
                )}
              </div>
              <div className="pb-1 text-center text-[10.5px] text-neutral-400">{g.label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RibbonTab({ active, contextual, onClick, children }: { active: boolean; contextual?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={clsx(
        "h-7 shrink-0 px-2.5 text-[13px] whitespace-nowrap transition-colors",
        contextual
          ? clsx("font-medium text-[#5e6ad2]", active ? "bg-[#5e6ad2]/12" : "hover:bg-[#5e6ad2]/8")
          : active
            ? "bg-neutral-200/80 font-medium text-neutral-900"
            : "text-neutral-600 hover:bg-neutral-200/50 hover:text-neutral-900",
      )}
    >
      {children}
    </button>
  );
}

function LargeCmd({ cmd, disabled, onClick }: { cmd: Cmd; disabled: boolean; onClick: (e: MouseEvent<HTMLButtonElement>) => void }) {
  const Icon = cmd.icon;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      title={cmd.label}
      className={clsx(
        "group flex h-[58px] min-w-[60px] max-w-[116px] flex-col items-center justify-start gap-1 px-1 pt-1.5 text-center transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-35",
        cmd.primary && !disabled ? "text-[#5e6ad2] hover:bg-[#f3f4fd]" : "text-neutral-700 hover:bg-neutral-100",
      )}
    >
      <span
        className={clsx(
          "flex h-7 w-7 items-center justify-center",
          cmd.primary && !disabled && "bg-[#5e6ad2] text-white group-hover:bg-[#4a55b8]",
        )}
      >
        <Icon size={cmd.primary ? 16 : 19} strokeWidth={1.6} />
      </span>
      <span className="line-clamp-2 max-w-[108px] text-[11px] leading-[1.15]">
        {cmd.label}
        {cmd.menu && <ChevronDown size={10} className="ml-0.5 inline align-[-1px] text-neutral-400" />}
      </span>
    </button>
  );
}

function SmallCmd({ cmd, disabled, onClick }: { cmd: Cmd; disabled: boolean; onClick: (e: MouseEvent<HTMLButtonElement>) => void }) {
  const Icon = cmd.icon;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex h-[22px] items-center gap-1.5 px-1.5 text-[12px] whitespace-nowrap text-neutral-700 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
    >
      <Icon size={14} strokeWidth={1.6} className="text-neutral-500" />
      {cmd.label}
      {cmd.menu && <ChevronDown size={10} className="text-neutral-400" />}
    </button>
  );
}

function SmallToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex h-[22px] cursor-pointer items-center gap-2 px-1.5 text-[12px] whitespace-nowrap text-neutral-700 hover:bg-neutral-100">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-3.5 w-3.5 accent-[#5e6ad2]" />
      {label}
    </label>
  );
}

