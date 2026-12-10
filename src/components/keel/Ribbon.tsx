/* Keel — the ribbon.
 *
 * Kept because users already know where things live: the same tabs, the same
 * groups, the same order. Restyled the way Linear treats a toolbar:
 * - One slim row of text-first commands (44px, was 92px). No big icons and no
 *   three-row stacks, so the grid gets the height back.
 * - Related commands fold into one dropdown per set instead of a stack.
 * - Groups are split by a hairline. Their names are kept for screen readers
 *   and tooltips but no longer take a row of their own.
 * - The contextual tab (indigo, far right) opens by itself when a screen gets
 *   focus and shows only that screen's commands.
 * - Commands are disabled until they can act, and the one primary action per
 *   screen is the only filled button.
 * - Anything a table can do for itself lives on the table, not here.
 * - Nothing scrolls sideways: tabs and groups that do not fit move into an
 *   overflow menu.
 * - Keyboard: the tab row and the command row are one Tab stop each. Arrow
 *   keys, Home and End move inside a row.
 * - The ribbon can still collapse to the tab row. */

import clsx from "clsx";
import { Check, ChevronDown, ChevronsRight, ChevronUp } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject } from "react";
import { CONTEXT, RIBBON_CONTEXT_KEY, RIBBON_TABS, TABS, type Cmd, type Stack } from "./ribbonData";
import { Menu, type MenuItem } from "./ui";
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

  /* Nothing scrolls sideways. Tabs and command groups that do not fit move
   * into an overflow menu, so every command stays reachable by keyboard. */
  const body = useRef<HTMLDivElement>(null);
  const tabRow = useRef<HTMLDivElement>(null);
  const tabList = useRef<HTMLDivElement>(null);
  const fit = useFit(body, `${selected}:${context}:${showBody}`);
  const tabFit = useFit(tabRow, `${context}:${inset}`);
  useRoving(tabList);
  useRoving(body);

  const [menu, setMenuRaw] = useState<{ x: number; y: number; items: MenuItem[]; anchor: HTMLElement } | null>(null);
  const setMenu = (m: { x: number; y: number; items: MenuItem[] }, anchor: HTMLElement) => setMenuRaw({ ...m, anchor });
  const closeMenu = () => {
    menu?.anchor.focus(); // focus returns to the button that opened the menu
    setMenuRaw(null);
  };

  const cmdItem = (x: Cmd, el: HTMLElement): MenuItem => ({
    label: x.label,
    icon: <x.icon size={14} strokeWidth={1.7} />,
    disabled: isDisabled(x.id),
    onSelect: () => onCommand(x.id, el),
  });
  const openOverflow = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const items: MenuItem[] = [];
    groups.slice(fit).forEach((g) => {
      items.push({ kind: "label", label: g.label });
      g.items.forEach((it) => {
        if ("stack" in it) it.stack.forEach((x) => !("toggle" in x) && items.push(cmdItem(x, el)));
        else items.push(cmdItem(it, el));
      });
    });
    setMenu({ x: r.right - 240, y: r.bottom + 4, items }, el);
  };

  const stackDisabled = (st: Stack) => st.stack.every((x) => !("toggle" in x) && isDisabled(x.id));
  const openStack = (st: Stack, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setMenu({
      x: r.left,
      y: r.bottom + 4,
      items: st.stack.map((x): MenuItem =>
        "toggle" in x
          ? { label: x.label, icon: toggles[x.id] ? <Check size={14} className="text-[#5e6ad2]" /> : undefined, onSelect: () => onToggle(x.id) }
          : cmdItem(x, el),
      ),
    }, el);
  };

  const pickTab = (name: string) => {
    onSelect(name);
    if (collapsed) setPeek(selected === name ? !peek : true);
  };

  return (
    <div className="relative z-20 shrink-0" onMouseLeave={() => setPeek(false)}>
      {/* Tab row */}
      <div ref={tabList} role="tablist" aria-label="Ribbon" onKeyDown={arrowKeys} className={clsx("flex h-8 items-center gap-0.5", inset && "pl-20")}>
        <div ref={tabRow} className="relative flex min-w-0 shrink items-center gap-0.5 overflow-hidden">
          {RIBBON_TABS.map((name, i) => (
            <span key={name} data-fit inert={i >= tabFit} className={clsx("flex shrink-0", i >= tabFit && "invisible")}>
              <RibbonTab active={selected === name && showBody} onClick={() => pickTab(name)}>
                {name}
              </RibbonTab>
            </span>
          ))}
          {tabFit < RIBBON_TABS.length && (
            <button
              type="button"
              aria-label="More ribbon tabs"
              title="More ribbon tabs"
              aria-haspopup="menu"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setMenu({ x: r.right - 240, y: r.bottom + 4, items: RIBBON_TABS.slice(tabFit).map((name) => ({ label: name, onSelect: () => pickTab(name) })) }, e.currentTarget);
              }}
              className="absolute inset-y-0 right-0 flex w-8 items-center justify-center bg-[#f4f4f5] text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-950"
            >
              <ChevronsRight size={15} />
            </button>
          )}
        </div>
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
          ref={body}
          role="toolbar"
          aria-label="Commands"
          onKeyDown={arrowKeys}
          className={clsx(
            "relative mt-2 flex h-11 items-center overflow-hidden border border-neutral-200 bg-white px-1",
            collapsed && "absolute inset-x-0 top-8 shadow-lg shadow-neutral-900/10",
          )}
        >
          {groups.map((g, gi) => (
            <div
              key={g.label}
              data-fit
              role="group"
              aria-label={g.label}
              inert={gi >= fit}
              className={clsx("flex shrink-0 items-center gap-0.5 px-1.5", gi > 0 && "border-l border-neutral-200", gi >= fit && "invisible")}
            >
              {g.items.map((it) =>
                "stack" in it ? (
                  <CmdButton key={it.label} label={it.label} icon={it.icon} menu group={g.label} disabled={stackDisabled(it)} onClick={(e) => openStack(it, e.currentTarget)} />
                ) : (
                  <CmdButton
                    key={it.id}
                    label={it.label}
                    icon={it.icon}
                    menu={it.menu}
                    primary={it.primary}
                    group={g.label}
                    disabled={isDisabled(it.id)}
                    onClick={(e) => onCommand(it.id, e.currentTarget)}
                  />
                ),
              )}
            </div>
          ))}
          {fit < groups.length && (
            <button
              type="button"
              aria-label="More commands"
              title="More commands"
              aria-haspopup="menu"
              onClick={(e) => openOverflow(e.currentTarget)}
              className="absolute inset-y-0 right-0 flex w-9 items-center justify-center border-l border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950"
            >
              <ChevronsRight size={15} />
            </button>
          )}
        </div>
      )}
      {menu && <Menu x={menu.x} y={menu.y} items={menu.items} onClose={closeMenu} />}
    </div>
  );
}

/* How many `[data-fit]` children fit inside the element. The rest are hidden
 * and offered through an overflow button (which needs `reserve` px). */
function useFit(ref: RefObject<HTMLElement | null>, key: string, reserve = 40) {
  const [fit, setFit] = useState(99);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const kids = [...el.querySelectorAll<HTMLElement>(":scope > [data-fit]")];
      const last = kids[kids.length - 1];
      const max = el.clientWidth;
      if (!last || last.offsetLeft + last.offsetWidth <= max) return setFit(99);
      setFit(kids.filter((k) => k.offsetLeft + k.offsetWidth <= max - reserve).length);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, key, reserve]);
  return fit;
}

/* Each row is a single Tab stop (roving tabindex). Tab enters the row at the
 * button you last used there, or the selected tab, and Tab again leaves it.
 * Arrow keys move inside the row. Runs after every render so it follows
 * buttons that become disabled or move into the overflow menu. */
function useRoving(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = (wanted?: EventTarget | null) => {
      const all = [...el.querySelectorAll<HTMLButtonElement>("button")];
      const usable = all.filter((b) => !b.disabled && !b.closest("[inert]"));
      const stop =
        usable.find((b) => b === wanted) ??
        usable.find((b) => b.dataset.stop === "1") ??
        usable.find((b) => b.getAttribute("aria-selected") === "true") ??
        usable[0];
      all.forEach((b) => {
        b.tabIndex = b === stop ? 0 : -1;
        if (b === stop) b.dataset.stop = "1";
        else delete b.dataset.stop;
      });
    };
    sync();
    const onFocus = (e: FocusEvent) => sync(e.target);
    el.addEventListener("focusin", onFocus);
    return () => el.removeEventListener("focusin", onFocus);
  });
}

/* Left / Right / Home / End move between the buttons of a row. */
function arrowKeys(e: KeyboardEvent<HTMLElement>) {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
  const btns = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not([disabled])")].filter((b) => !b.closest("[inert]"));
  const i = btns.indexOf(document.activeElement as HTMLButtonElement);
  if (i < 0) return;
  e.preventDefault();
  const next = e.key === "Home" ? 0 : e.key === "End" ? btns.length - 1 : (i + (e.key === "ArrowRight" ? 1 : btns.length - 1)) % btns.length;
  btns[next]?.focus();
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

function CmdButton({
  label, icon: Icon, menu, primary, group, disabled, onClick,
}: {
  label: string;
  icon: Cmd["icon"];
  menu?: boolean;
  primary?: boolean;
  group: string;
  disabled: boolean;
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      title={group === label ? label : `${label} · ${group}`}
      aria-haspopup={menu ? "menu" : undefined}
      className={clsx(
        "flex h-7 shrink-0 items-center gap-1.5 px-2 text-[12.5px] whitespace-nowrap transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#5e6ad2]",
        "disabled:cursor-not-allowed disabled:opacity-35",
        primary && !disabled
          ? "bg-[#5e6ad2] font-medium text-white hover:bg-[#4a55b8]"
          : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 disabled:hover:bg-transparent",
      )}
    >
      <Icon size={15} strokeWidth={1.7} className={primary && !disabled ? "text-white" : "text-neutral-500"} />
      {label}
      {menu && <ChevronDown size={11} className="-mr-0.5 text-neutral-400" />}
    </button>
  );
}
