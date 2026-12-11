/* Keel — the ribbon.
 *
 * Kept because users already know where things live: the same tabs, the same
 * groups, the same order. Restyled the way Linear treats a toolbar:
 * - Three layouts the user picks from, as in Office: Classic (92px), Compact
 *   (64px) and Single line (44px). Same commands and order in each; only the
 *   density changes. The choice is remembered.
 * - Single line folds related commands into one dropdown per set.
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
import { Check, ChevronDown, ChevronsRight, ChevronUp, Eye, FilePlus2, Rows2 } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type RefObject } from "react";
import { contextTab, RIBBON_CONTEXT_KEY, RIBBON_TABS, TABS, type Cmd, type MenuNode, type Stack, type Toggle } from "./ribbonData";
import { Menu, type MenuItem } from "./ui";
import type { ViewKind } from "./types";

/** Ribbon layout. Each step down gives height back to the work area and
 *  hides more behind dropdowns.
 *  - classic: large buttons, three-row stacks, group names (92px)
 *  - compact: every command as a small button, two rows (64px)
 *  - line: one row, related commands folded into dropdowns (44px) */
export type RibbonMode = "classic" | "compact" | "line";
const MODES: { value: RibbonMode; label: string }[] = [
  { value: "classic", label: "Classic" },
  { value: "compact", label: "Compact" },
  { value: "line", label: "Single line" },
];

type Props = {
  mode: RibbonMode;
  onMode: (m: RibbonMode) => void;
  context?: ViewKind;
  /** Asset class of the security in focus: the security master's tab depends on it. */
  contextClass?: string;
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
  mode, onMode, context, contextClass, contextHint, selected, onSelect, collapsed, onToggleCollapsed, isDisabled, toggles, onToggle, onCommand, trailing, inset,
}: Props) {
  const ctx = contextTab(context, contextClass);
  const CTX_KEY = RIBBON_CONTEXT_KEY;
  const groups = selected === CTX_KEY && ctx ? ctx.groups : TABS[selected] ?? TABS.Home;
  const [peek, setPeek] = useState(false);
  const showBody = !collapsed || peek;

  /* Nothing scrolls sideways. Tabs and command groups that do not fit move
   * into an overflow menu, so every command stays reachable by keyboard. */
  const body = useRef<HTMLDivElement>(null);
  const tabRow = useRef<HTMLDivElement>(null);
  const tabList = useRef<HTMLDivElement>(null);
  const fit = useFit(body, `${selected}:${context}:${contextClass}:${showBody}:${mode}`);
  const tabFit = useFit(tabRow, `${context}:${inset}`);
  useRoving(tabList);
  useRoving(body);

  const [menu, setMenuRaw] = useState<{ x: number; y: number; items: MenuItem[]; anchor: HTMLElement } | null>(null);
  const setMenu = (m: { x: number; y: number; items: MenuItem[] }, anchor: HTMLElement) => setMenuRaw({ ...m, anchor });
  const closeMenu = () => {
    menu?.anchor.focus(); // focus returns to the button that opened the menu
    setMenuRaw(null);
  };

  const off = (x: Cmd) => !!x.off || isDisabled(x.id);

  /* A command's menu. Items with no screen behind them still report back, so
   * the shell can say so. Submenus go one level deep. */
  const menuItems = (nodes: MenuNode[], el: HTMLElement): MenuItem[] =>
    nodes.map((n): MenuItem => {
      const label = typeof n === "string" ? n : n.label;
      const icon = label.startsWith("New ") ? <FilePlus2 size={14} strokeWidth={1.7} /> : label.startsWith("View ") ? <Eye size={14} strokeWidth={1.7} /> : undefined;
      if (typeof n !== "string" && n.items) return { label, icon, items: menuItems(n.items, el) };
      const id = typeof n === "string" ? `menu:${n}` : n.id ?? `menu:${n.label}`;
      return { label, icon, disabled: isDisabled(id), onSelect: () => onCommand(id, el) };
    });
  const openCmdMenu = (x: Cmd, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setMenu({ x: r.left, y: r.bottom + 4, items: menuItems(x.menu ?? [], el) }, el);
  };
  /** Runs a command, or opens its menu when it has one. */
  const run = (x: Cmd, el: HTMLElement) => (x.menu?.length ? openCmdMenu(x, el) : onCommand(x.id, el));

  /* A command listed inside another menu. Its own menu becomes a submenu; a
   * menu that already has submenus replaces the open one instead. */
  const cmdItem = (x: Cmd, el: HTMLElement): MenuItem => {
    const base = { label: x.label, icon: <x.icon size={14} strokeWidth={1.7} />, disabled: off(x) };
    if (!x.menu?.length) return { ...base, onSelect: () => onCommand(x.id, el) };
    const nested = x.menu.some((n) => typeof n !== "string" && n.items);
    return nested ? { ...base, label: `${x.label}…`, onSelect: () => setTimeout(() => openCmdMenu(x, el)) } : { ...base, items: menuItems(x.menu, el) };
  };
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

  const stackDisabled = (st: Stack) => st.stack.every((x) => !("toggle" in x) && off(x));
  const openStack = (st: Stack, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    setMenu({
      x: r.left,
      y: r.bottom + 4,
      items: st.stack.map((x): MenuItem =>
        "toggle" in x
          ? { label: x.label, icon: toggles[x.id] ? <Check size={14} className="text-keel" /> : undefined, onSelect: () => onToggle(x.id) }
          : cmdItem(x, el),
      ),
    }, el);
  };

  const small = (x: Cmd | Toggle) =>
    "toggle" in x ? (
      <SmallToggle key={x.id} label={x.label} checked={!!toggles[x.id]} onChange={() => onToggle(x.id)} />
    ) : (
      <SmallCmd key={x.id} cmd={x} disabled={off(x)} onClick={(e) => run(x, e.currentTarget)} />
    );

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
              className="absolute inset-y-0 right-0 flex w-8 items-center justify-center bg-(--k-canvas) text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-950"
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
              {contextHint && <span className="ml-1.5 font-normal text-keel/60">{contextHint}</span>}
            </RibbonTab>
          </>
        )}
        <div className="ml-auto flex items-center gap-1">
          {trailing}
          <button
            type="button"
            title="Ribbon layout"
            aria-label="Ribbon layout"
            aria-haspopup="menu"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setMenu(
                {
                  x: r.right - 240,
                  y: r.bottom + 4,
                  items: [
                    { kind: "label", label: "Ribbon layout" },
                    ...MODES.map((m): MenuItem => ({ label: m.label, icon: mode === m.value ? <Check size={14} className="text-keel" /> : undefined, onSelect: () => onMode(m.value) })),
                  ],
                },
                e.currentTarget,
              );
            }}
            className="flex h-7 w-7 items-center justify-center text-neutral-500 hover:bg-neutral-200/70 hover:text-neutral-900"
          >
            <Rows2 size={15} />
          </button>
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
            "relative mt-2 flex overflow-hidden border border-neutral-200 bg-white px-1",
            mode === "classic" ? "h-[92px] items-stretch" : mode === "compact" ? "h-16 items-stretch" : "h-11 items-center",
            collapsed && "absolute inset-x-0 top-8 shadow-lg shadow-black/10",
          )}
        >
          {groups.map((g, gi) => (
            <div
              key={g.label}
              data-fit
              role="group"
              aria-label={g.label}
              inert={gi >= fit}
              className={clsx("flex shrink-0 px-1.5", mode === "line" ? "items-center gap-0.5" : "flex-col", gi > 0 && "border-l border-neutral-200", gi >= fit && "invisible")}
            >
              {mode === "line" &&
                g.items.map((it) =>
                  "stack" in it ? (
                    <CmdButton key={it.label} label={it.label} icon={it.icon} menu group={g.label} disabled={stackDisabled(it)} onClick={(e) => openStack(it, e.currentTarget)} />
                  ) : (
                    <CmdButton
                      key={it.id}
                      label={it.label}
                      icon={it.icon}
                      menu={!!it.menu}
                      primary={it.primary}
                      group={g.label}
                      disabled={off(it)}
                      onClick={(e) => run(it, e.currentTarget)}
                    />
                  ),
                )}

              {/* Compact: every command visible as a small button, two rows. */}
              {mode === "compact" && (
                <div className="grid flex-1 grid-flow-col grid-rows-2 content-center items-center gap-x-0.5 gap-y-1">
                  {g.items.flatMap((it) => ("stack" in it ? it.stack : [it])).map((x) => small(x))}
                </div>
              )}

              {/* Classic: large buttons, stacks of three, group name underneath. */}
              {mode === "classic" && (
                <>
                  <div className="flex flex-1 items-start gap-0.5 pt-1">
                    {g.items.map((it) =>
                      "stack" in it ? (
                        chunk(it.stack, 3).map((col, ci) => (
                          <div key={`${it.label}-${ci}`} className="flex flex-col">
                            {col.map((x) => small(x))}
                          </div>
                        ))
                      ) : (
                        <LargeCmd key={it.id} cmd={it} disabled={off(it)} onClick={(e) => run(it, e.currentTarget)} />
                      ),
                    )}
                  </div>
                  <div className="pb-1 text-center text-[10.5px] text-neutral-400">{g.label}</div>
                </>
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
          ? clsx("font-medium text-keel", active ? "bg-keel/12" : "hover:bg-keel/8")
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
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-keel",
        "disabled:cursor-not-allowed disabled:opacity-35",
        primary && !disabled
          ? "bg-keel font-medium text-(--k-on-accent) hover:bg-keel-deep"
          : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950 disabled:hover:bg-transparent",
      )}
    >
      <Icon size={15} strokeWidth={1.7} className={primary && !disabled ? "text-(--k-on-accent)" : "text-neutral-500"} />
      {label}
      {menu && <ChevronDown size={11} className="-mr-0.5 text-neutral-400" />}
    </button>
  );
}

function chunk<T>(list: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-keel";

function LargeCmd({ cmd, disabled, onClick }: { cmd: Cmd; disabled: boolean; onClick: (e: MouseEvent<HTMLButtonElement>) => void }) {
  const Icon = cmd.icon;
  const on = cmd.primary && !disabled;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      title={cmd.label}
      aria-haspopup={cmd.menu ? "menu" : undefined}
      className={clsx(
        "group flex h-[66px] max-w-[112px] min-w-[56px] flex-col items-center gap-0.5 px-1.5 pt-1 text-center transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-35",
        focusRing,
        on ? "text-keel hover:bg-keel/10" : "text-neutral-700 hover:bg-neutral-100 disabled:hover:bg-transparent",
      )}
    >
      <span className={clsx("flex h-6 w-7 shrink-0 items-center justify-center", on && "bg-keel text-(--k-on-accent) group-hover:bg-keel-deep")}>
        <Icon size={on ? 16 : 19} strokeWidth={1.6} />
      </span>
      <span className="line-clamp-2 text-[11px] leading-[1.15]">
        {cmd.label}
        {cmd.menu && <ChevronDown size={10} className="ml-0.5 inline align-[-1px] text-neutral-400" />}
      </span>
    </button>
  );
}

function SmallCmd({ cmd, disabled, onClick }: { cmd: Cmd; disabled: boolean; onClick: (e: MouseEvent<HTMLButtonElement>) => void }) {
  const Icon = cmd.icon;
  const on = cmd.primary && !disabled;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-haspopup={cmd.menu ? "menu" : undefined}
      className={clsx(
        "flex h-[22px] items-center gap-1.5 px-1.5 text-[12px] whitespace-nowrap transition-colors",
        "disabled:cursor-not-allowed disabled:opacity-35",
        focusRing,
        on ? "bg-keel font-medium text-(--k-on-accent) hover:bg-keel-deep" : "text-neutral-700 hover:bg-neutral-100 disabled:hover:bg-transparent",
      )}
    >
      <Icon size={14} strokeWidth={1.6} className={on ? "text-(--k-on-accent)" : "text-neutral-500"} />
      {cmd.label}
      {cmd.menu && <ChevronDown size={10} className="text-neutral-400" />}
    </button>
  );
}

function SmallToggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex h-[22px] cursor-pointer items-center gap-2 px-1.5 text-[12px] whitespace-nowrap text-neutral-700 hover:bg-neutral-100">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-3.5 w-3.5 accent-keel" />
      {label}
    </label>
  );
}
