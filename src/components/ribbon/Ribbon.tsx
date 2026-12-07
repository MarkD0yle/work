import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Check, ChevronDown, ChevronUp, Keyboard, PanelTop, Search } from "lucide-react";
import { cx, focus } from "../patterns/tokens";
import type { CommandState, ContextTone, RibbonCommand, RibbonContext, RibbonGroup, RibbonMode, RibbonTab } from "./model";

/* Ribbon — Excel's structure, Linear's restraint.
 *
 * Structure (from Excel): tabs → groups → commands; large and small buttons;
 * group labels; contextual tabs that appear for the selected object; key tips
 * on Alt; groups fold into a single button when the window gets narrow.
 *
 * Restraint (from Linear): greys only, colour reserved for context; every
 * tooltip names the shortcut; a command search (⌘K) that reaches every
 * command without knowing which tab it lives on; a one-line Simplified mode
 * and a tabs-only mode for when the work matters more than the tools.
 */

const TONE: Record<ContextTone, { text: string; bar: string; soft: string; ring: string }> = {
  amber: { text: "text-amber-700", bar: "bg-amber-500", soft: "bg-amber-50", ring: "ring-amber-400" },
  violet: { text: "text-violet-700", bar: "bg-violet-500", soft: "bg-violet-50", ring: "ring-violet-400" },
  sky: { text: "text-sky-700", bar: "bg-sky-500", soft: "bg-sky-50", ring: "ring-sky-400" },
};

type Layout = "classic" | "simplified";
type TipStage = null | "tabs" | "commands";

export type RibbonProps = {
  tabs: RibbonTab[];
  activeTab: string;
  onTabChange: (id: string) => void;
  mode: RibbonMode;
  onModeChange: (mode: RibbonMode) => void;
  getState: (commandId: string) => CommandState;
  onRun: (commandId: string, optionId?: string) => void;
  /** Context ids that just appeared; their tabs pulse once so they are noticed. */
  freshContexts?: string[];
  /** Quick-access slot left of the tabs (undo, redo). */
  leading?: ReactNode;
};

export function Ribbon({ tabs, activeTab, onTabChange, mode, onModeChange, getState, onRun, freshContexts = [], leading }: RibbonProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [peek, setPeek] = useState(false);
  const [tipStage, setTipStageState] = useState<TipStage>(null);
  const stageRef = useRef<TipStage>(null);
  const setTipStage = (v: TipStage | ((s: TipStage) => TipStage)) => {
    stageRef.current = typeof v === "function" ? v(stageRef.current) : v;
    setTipStageState(stageRef.current);
  };
  const [visibleGroups, setVisibleGroups] = useState<{ visible: RibbonGroup[]; folded: RibbonGroup[] }>({ visible: [], folded: [] });

  const tab = tabs.find((t) => t.id === activeTab) ?? tabs[0];
  const layout: Layout = mode === "simplified" ? "simplified" : "classic";
  const bodyShown = mode !== "collapsed" || peek;

  const run = (id: string, option?: string) => {
    onRun(id, option);
    setOpenMenu(null);
    setTipStage(null);
    if (mode === "collapsed") setPeek(false);
  };

  /* Key tips for the commands you can see on the active tab. Folded groups
   * get one key tip that opens them. */
  const commandTips = useMemo(() => {
    const items = [
      ...visibleGroups.visible.flatMap((g) => g.commands.map((cmd) => ({ key: cmd.id, label: cmd.label }))),
      ...visibleGroups.folded.map((g) => ({ key: `group:${g.id}`, label: g.label })),
    ];
    return assignKeytips(items);
  }, [visibleGroups]);

  /* Close menus, peeks and key tips on any click outside their own root. */
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as Element;
      if (openMenu && !target.closest(`[data-menu-root="${CSS.escape(openMenu)}"]`)) setOpenMenu(null);
      if (peek && !rootRef.current?.contains(target)) setPeek(false);
      setTipStage(null);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [openMenu, peek]);

  /* Keyboard: Alt alone toggles key tips, ⌘K focuses search, Ctrl+F1 collapses. */
  const altAlone = useRef(false);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Alt") {
        altAlone.current = true;
        return;
      }
      altAlone.current = false;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (e.ctrlKey && e.key === "F1") {
        e.preventDefault();
        onModeChange(mode === "collapsed" ? "classic" : "collapsed");
        return;
      }
      if (e.key === "Escape" && openMenu) {
        setOpenMenu(null);
        return;
      }
      const stage = stageRef.current;
      if (!stage) return;
      e.preventDefault();
      if (e.key === "Escape") {
        setTipStage(stage === "commands" ? "tabs" : null);
        return;
      }
      const k = e.key.toUpperCase();
      if (stage === "tabs") {
        const t = tabs.find((x) => x.keytip === k);
        if (!t) return;
        onTabChange(t.id);
        if (mode === "collapsed") setPeek(true);
        setTipStage("commands");
        return;
      }
      const hit = Object.entries(commandTips).find(([, tip]) => tip === k)?.[0];
      if (!hit) return;
      setTipStage(null);
      if (hit.startsWith("group:")) {
        setOpenMenu(hit);
        return;
      }
      const cmd = tab.groups.flatMap((g) => g.commands).find((x) => x.id === hit);
      if (!cmd || getState(cmd.id).disabled) return;
      if (cmd.menu) setOpenMenu(`${tab.id}/${cmd.id}`);
      else run(cmd.id);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key !== "Alt" || !altAlone.current) return;
      e.preventDefault();
      altAlone.current = false;
      setOpenMenu(null);
      setTipStage((s) => (s ? null : "tabs"));
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  });

  const standard = tabs.filter((t) => !t.context);
  const contexts = groupContexts(tabs);

  const clickTab = (id: string) => {
    if (mode === "collapsed") setPeek((p) => (id === activeTab ? !p : true));
    onTabChange(id);
  };

  const tabButton = (t: RibbonTab) => {
    const active = t.id === tab.id;
    const tone = t.context ? TONE[t.context.tone] : null;
    const fresh = t.context && freshContexts.includes(t.context.id) && !active;
    return (
      <button
        key={t.id}
        type="button"
        role="tab"
        aria-selected={active}
        onClick={() => clickTab(t.id)}
        onDoubleClick={() => onModeChange(mode === "collapsed" ? "classic" : "collapsed")}
        title="Double-click to collapse or expand the ribbon"
        className={cx(
          "relative h-8 shrink-0 px-3 text-[12.5px] font-medium transition-colors",
          focus,
          tone ? tone.text : active ? "text-neutral-900" : "text-neutral-500 hover:text-neutral-900",
          active && tone && tone.soft,
          fresh && cx("animate-pulse ring-2 ring-inset", tone?.ring),
        )}
      >
        {t.label}
        {active && <span className={cx("absolute inset-x-2 bottom-0 h-0.5", tone ? tone.bar : "bg-neutral-900")} />}
        {tipStage === "tabs" && <KeyTip>{t.keytip}</KeyTip>}
      </button>
    );
  };

  return (
    <div ref={rootRef} className="relative z-30 shrink-0 border-b border-neutral-200 bg-white">
      {/* Tab strip */}
      <div className="flex h-9 items-end gap-1 border-b border-neutral-200 px-2">
        {leading && <div className="flex items-center self-center pr-2">{leading}</div>}
        <div role="tablist" aria-label="Ribbon" className="flex min-w-0 items-end overflow-x-auto">
          {standard.map(tabButton)}
          {contexts.map(({ context, tabs: ctxTabs }) => (
            <div key={context.id} className="ml-2 flex items-end border-l border-neutral-200 pl-2">
              <span className={cx("mr-1 self-center text-[9px] font-semibold tracking-widest whitespace-nowrap uppercase", TONE[context.tone].text)}>
                {context.label}
              </span>
              {ctxTabs.map(tabButton)}
            </div>
          ))}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-1 self-center">
          <CommandSearch inputRef={searchRef} tabs={tabs} getState={getState} onRun={run} onPickTab={onTabChange} />
          <ModeMenu mode={mode} onModeChange={onModeChange} open={openMenu === "__mode"} setOpen={(o) => setOpenMenu(o ? "__mode" : null)} onKeyTips={() => setTipStage("tabs")} />
        </div>
      </div>

      {/* Body */}
      {bodyShown && (
        <RibbonBody
          key={`${tab.id}:${layout}`}
          tab={tab}
          layout={layout}
          floating={mode === "collapsed"}
          getState={getState}
          onRun={run}
          openMenu={openMenu}
          setOpenMenu={setOpenMenu}
          tips={tipStage === "commands" ? commandTips : null}
          onLayoutChange={setVisibleGroups}
          onCollapse={() => onModeChange("collapsed")}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Body: draws the groups and folds the least important ones to fit.   */
/* ------------------------------------------------------------------ */

const FOLDED_WIDTH: Record<Layout, number> = { classic: 68, simplified: 96 };
const END_CAP = 40; // collapse button at the right end

function RibbonBody({
  tab,
  layout,
  floating,
  getState,
  onRun,
  openMenu,
  setOpenMenu,
  tips,
  onLayoutChange,
  onCollapse,
}: {
  tab: RibbonTab;
  layout: Layout;
  floating: boolean;
  getState: (id: string) => CommandState;
  onRun: (id: string, option?: string) => void;
  openMenu: string | null;
  setOpenMenu: (id: string | null) => void;
  tips: Record<string, string> | null;
  onLayoutChange: (v: { visible: RibbonGroup[]; folded: RibbonGroup[] }) => void;
  onCollapse: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(0);
  const [widths, setWidths] = useState<Record<string, number>>({});

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setAvail(el.clientWidth));
    ro.observe(el);
    setAvail(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  // Measure every group at its natural width in a hidden copy.
  useLayoutEffect(() => {
    const el = measureRef.current;
    if (!el) return;
    const next: Record<string, number> = {};
    el.querySelectorAll<HTMLElement>("[data-measure]").forEach((n) => {
      next[n.dataset.measure!] = n.offsetWidth;
    });
    setWidths((prev) => (sameWidths(prev, next) ? prev : next));
  }, [tab, layout]);

  const folded = useMemo(() => {
    const set = new Set<string>();
    if (!avail || Object.keys(widths).length === 0) return set;
    let total = tab.groups.reduce((s, g) => s + (widths[g.id] ?? 0), 0);
    const room = avail - END_CAP;
    for (const g of [...tab.groups].sort((a, b) => b.priority - a.priority)) {
      if (total <= room) break;
      total += FOLDED_WIDTH[layout] - (widths[g.id] ?? 0);
      set.add(g.id);
    }
    return set;
  }, [avail, widths, tab.groups, layout]);

  const foldedKey = [...folded].join(",");
  useEffect(() => {
    onLayoutChange({
      visible: tab.groups.filter((g) => !folded.has(g.id)),
      folded: tab.groups.filter((g) => folded.has(g.id)),
    });
    // foldedKey stands in for the Set, which is a new object every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foldedKey, tab]);

  const shared = { getState, onRun, openMenu, setOpenMenu, tabId: tab.id };

  return (
    <div className={cx(floating && "absolute inset-x-0 top-full border-b border-neutral-200 bg-white shadow-lg")}>
      <div ref={boxRef} role="tabpanel" aria-label={tab.label} className={cx("relative flex items-stretch overflow-visible px-1", layout === "classic" ? "h-[94px]" : "h-10")}>
        {tab.groups.map((g) =>
          folded.has(g.id) ? (
            <FoldedGroup key={g.id} group={g} layout={layout} tip={tips?.[`group:${g.id}`]} {...shared} />
          ) : (
            <GroupFrame key={g.id} group={g} layout={layout} tips={tips} {...shared} />
          ),
        )}
        <button
          type="button"
          onClick={onCollapse}
          aria-label="Collapse the ribbon (Ctrl+F1)"
          title="Collapse the ribbon (Ctrl+F1)"
          className={cx("absolute right-1 bottom-1 grid h-6 w-6 place-items-center text-neutral-400 hover:bg-neutral-100 hover:text-neutral-800", focus)}
        >
          <ChevronUp className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Hidden measuring copy: same groups, natural width, no events. */}
      <div ref={measureRef} aria-hidden className="pointer-events-none invisible absolute top-0 left-0 flex h-0 overflow-hidden">
        {tab.groups.map((g) => (
          <div key={g.id} data-measure={g.id} className="shrink-0">
            <GroupFrame group={g} layout={layout} tips={null} inert {...shared} />
          </div>
        ))}
      </div>
    </div>
  );
}

type SharedProps = {
  tabId: string;
  getState: (id: string) => CommandState;
  onRun: (id: string, option?: string) => void;
  openMenu: string | null;
  setOpenMenu: (id: string | null) => void;
};

function GroupFrame({ group, layout, tips, inert, ...shared }: SharedProps & { group: RibbonGroup; layout: Layout; tips: Record<string, string> | null; inert?: boolean }) {
  if (layout === "simplified") {
    return (
      <div role="group" aria-label={group.label} className="flex shrink-0 items-center gap-0.5 border-r border-neutral-200 px-1.5 last-of-type:border-r-0">
        {group.commands.map((cmd) => (
          <CommandButton key={cmd.id} cmd={cmd} variant="small" tip={tips?.[cmd.id]} inert={inert} {...shared} />
        ))}
      </div>
    );
  }

  // Classic: large buttons take a column each; runs of small buttons stack.
  const columns: Array<{ large?: RibbonCommand; small?: RibbonCommand[] }> = [];
  for (const cmd of group.commands) {
    if (cmd.size === "large") columns.push({ large: cmd });
    else {
      const last = columns[columns.length - 1];
      if (last?.small) last.small.push(cmd);
      else columns.push({ small: [cmd] });
    }
  }
  const rows = group.rows ?? 3;

  return (
    <div role="group" aria-label={group.label} className="flex shrink-0 flex-col border-r border-neutral-200 px-1.5 pt-1.5 pb-1">
      <div className="flex flex-1 items-start gap-0.5">
        {columns.map((col, i) =>
          col.large ? (
            <CommandButton key={col.large.id} cmd={col.large} variant="large" tip={tips?.[col.large.id]} inert={inert} {...shared} />
          ) : (
            <div key={i} className={cx("grid grid-flow-col gap-x-0.5 gap-y-px", rows === 2 ? "grid-rows-2 pt-1.5" : "grid-rows-3")}>
              {col.small!.map((cmd) => (
                <CommandButton key={cmd.id} cmd={cmd} variant="small" tip={tips?.[cmd.id]} inert={inert} {...shared} />
              ))}
            </div>
          ),
        )}
      </div>
      <div className="pt-0.5 text-center text-[10px] whitespace-nowrap text-neutral-400">{group.label}</div>
    </div>
  );
}

/* A group with no room: one button that opens the whole group below it. */
function FoldedGroup({ group, layout, tip, ...shared }: SharedProps & { group: RibbonGroup; layout: Layout; tip?: string }) {
  const menuId = `group:${group.id}`;
  const open = shared.openMenu === menuId;
  const Icon = group.commands[0].icon;
  return (
    <div data-menu-root={menuId} className={cx("relative flex shrink-0 border-r border-neutral-200 px-1.5", layout === "classic" ? "flex-col pt-1.5 pb-1" : "items-center")}>
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={open}
        onClick={() => shared.setOpenMenu(open ? null : menuId)}
        className={cx(
          "relative inline-flex items-center text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900",
          focus,
          open && "bg-neutral-200/80",
          layout === "classic" ? "h-[64px] min-w-[52px] flex-col gap-1 px-1.5 pt-1.5 text-[11px]" : "h-7 gap-1.5 px-2 text-[11.5px]",
        )}
      >
        <Icon className={layout === "classic" ? "h-5 w-5" : "h-3.5 w-3.5"} strokeWidth={1.6} />
        <span className="whitespace-nowrap">{group.label}</span>
        <ChevronDown className="h-3 w-3 text-neutral-400" />
        {tip && <KeyTip>{tip}</KeyTip>}
      </button>
      {layout === "classic" && <div className="mt-auto pt-0.5 text-center text-[10px] text-neutral-400">&nbsp;</div>}
      {open && (
        <div className="absolute top-full left-0 z-40 mt-px border border-neutral-200 bg-white shadow-lg">
          <GroupFrame group={group} layout="classic" tips={null} {...shared} />
        </div>
      )}
    </div>
  );
}

function CommandButton({
  cmd,
  variant,
  tip,
  inert,
  tabId,
  getState,
  onRun,
  openMenu,
  setOpenMenu,
}: SharedProps & { cmd: RibbonCommand; variant: "large" | "small"; tip?: string; inert?: boolean }) {
  const state = getState(cmd.id);
  const Icon = cmd.icon;
  const menuId = `${tabId}/${cmd.id}`;
  const open = !inert && openMenu === menuId;
  const iconOnly = variant === "small" && cmd.iconOnly;

  const click = () => {
    if (state.disabled) return;
    if (cmd.menu) setOpenMenu(open ? null : menuId);
    else onRun(cmd.id);
  };

  return (
    <div data-menu-root={menuId} className="group/cmd relative">
      <button
        type="button"
        tabIndex={inert ? -1 : undefined}
        aria-label={cmd.label}
        aria-disabled={state.disabled || undefined}
        aria-pressed={!cmd.menu && state.pressed !== undefined ? state.pressed : undefined}
        aria-haspopup={cmd.menu ? "menu" : undefined}
        aria-expanded={cmd.menu ? open : undefined}
        aria-keyshortcuts={cmd.shortcut}
        onClick={click}
        className={cx(
          "relative inline-flex items-center text-neutral-700 transition-colors select-none",
          focus,
          state.disabled ? "cursor-not-allowed opacity-35" : "hover:bg-neutral-100 hover:text-neutral-900",
          (state.pressed || open) && "bg-neutral-200/70 text-neutral-950 shadow-[inset_0_0_0_1px_var(--color-neutral-300)]",
          variant === "large"
            ? "h-[64px] max-w-[78px] min-w-[50px] flex-col justify-start gap-1 px-1.5 pt-1.5 text-center text-[11px] leading-tight"
            : iconOnly
              ? "h-[22px] w-7 justify-center"
              : "h-[22px] gap-1.5 px-1.5 text-[11.5px] whitespace-nowrap",
        )}
      >
        <Icon className={variant === "large" ? "h-5 w-5 shrink-0" : "h-3.5 w-3.5 shrink-0"} strokeWidth={1.6} />
        {!iconOnly && <span>{cmd.label}</span>}
        {cmd.menu && <ChevronDown className={cx("shrink-0 text-neutral-400", variant === "large" ? "h-3 w-3" : "h-2.5 w-2.5")} />}
        {tip && <KeyTip small={variant === "small"}>{tip}</KeyTip>}
      </button>

      {/* Tooltip: name, shortcut, and why it is off when it is off. */}
      {!inert && !open && (
        <div
          role="tooltip"
          className="pointer-events-none absolute top-full left-0 z-50 mt-1 w-max max-w-60 bg-neutral-900 px-2 py-1.5 text-[11px] text-white opacity-0 shadow-lg transition-opacity group-hover/cmd:opacity-100 group-hover/cmd:delay-500"
        >
          <div className="flex items-center gap-2">
            <span className="font-medium">{cmd.label}</span>
            {cmd.shortcut && <kbd className="ml-auto border border-white/20 px-1 font-mono text-[10px] text-neutral-300">{cmd.shortcut}</kbd>}
          </div>
          {state.disabled && state.reason ? (
            <div className="mt-0.5 text-amber-300">{state.reason}</div>
          ) : (
            cmd.description && <div className="mt-0.5 text-neutral-400">{cmd.description}</div>
          )}
        </div>
      )}

      {open && cmd.menu && (
        <div role="menu" aria-label={cmd.label} className="absolute top-full left-0 z-50 mt-1 min-w-44 border border-neutral-200 bg-white py-1 shadow-lg">
          {cmd.menu.map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="menuitemradio"
              aria-checked={state.value === opt.id}
              onClick={() => onRun(cmd.id, opt.id)}
              className={cx("flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-neutral-700 hover:bg-neutral-100", focus)}
            >
              <Check className={cx("h-3.5 w-3.5", state.value === opt.id ? "text-neutral-900" : "invisible")} />
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Search, display options, key tips                                   */
/* ------------------------------------------------------------------ */

function CommandSearch({
  inputRef,
  tabs,
  getState,
  onRun,
  onPickTab,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  tabs: RibbonTab[];
  getState: (id: string) => CommandState;
  onRun: (id: string, option?: string) => void;
  onPickTab: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);

  const entries = useMemo(() => {
    const seen = new Set<string>();
    const out: Array<{ key: string; id: string; option?: string; label: string; path: string; tabId: string; icon: RibbonCommand["icon"] }> = [];
    for (const t of tabs)
      for (const g of t.groups)
        for (const cmd of g.commands) {
          const items = cmd.menu ? cmd.menu.map((o) => ({ option: o.id, label: `${cmd.label}: ${o.label}` })) : [{ option: undefined, label: cmd.label }];
          for (const it of items) {
            const key = `${cmd.id}|${it.option ?? ""}`;
            if (seen.has(key)) continue;
            seen.add(key);
            out.push({ key, id: cmd.id, option: it.option, label: it.label, path: `${t.context ? `${t.context.label} › ` : ""}${t.label} › ${g.label}`, tabId: t.id, icon: cmd.icon });
          }
        }
    return out;
  }, [tabs]);

  const q = query.trim().toLowerCase();
  const results = q ? entries.filter((e) => q.split(/\s+/).every((w) => `${e.label} ${e.path}`.toLowerCase().includes(w))).slice(0, 8) : [];

  const pick = (i: number) => {
    const e = results[i];
    if (!e || getState(e.id).disabled) return;
    onPickTab(e.tabId);
    onRun(e.id, e.option);
    setQuery("");
    inputRef.current?.blur();
  };

  return (
    <div className="relative">
      <div className="flex h-7 w-36 items-center lg:w-56 gap-1.5 border border-neutral-200 bg-neutral-50 px-2 focus-within:border-neutral-400 focus-within:bg-white">
        <Search className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setCursor(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setCursor((c) => Math.min(c + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setCursor((c) => Math.max(c - 1, 0));
            } else if (e.key === "Enter") pick(cursor);
            else if (e.key === "Escape") {
              setQuery("");
              e.currentTarget.blur();
            }
          }}
          placeholder="Search commands"
          aria-label="Search commands"
          role="combobox"
          aria-expanded={results.length > 0}
          aria-controls="ribbon-search-results"
          className="min-w-0 flex-1 bg-transparent text-xs text-neutral-800 outline-none placeholder:text-neutral-400"
        />
        <kbd className="font-mono text-[10px] text-neutral-400">⌘K</kbd>
      </div>
      {q && (
        <div id="ribbon-search-results" role="listbox" className="absolute top-full right-0 z-50 mt-1 w-80 border border-neutral-200 bg-white py-1 shadow-lg">
          {results.length === 0 && <div className="px-3 py-2 text-xs text-neutral-500">No command matches "{query}".</div>}
          {results.map((e, i) => {
            const st = getState(e.id);
            const Icon = e.icon;
            return (
              <button
                key={e.key}
                type="button"
                role="option"
                aria-selected={i === cursor}
                aria-disabled={st.disabled || undefined}
                onMouseEnter={() => setCursor(i)}
                onClick={() => pick(i)}
                className={cx("flex w-full items-center gap-2.5 px-3 py-1.5 text-left", i === cursor && "bg-neutral-100", st.disabled && "opacity-45")}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-neutral-500" strokeWidth={1.6} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs text-neutral-900">{e.label}</span>
                  <span className="block truncate text-[10px] text-neutral-500">{st.disabled && st.reason ? st.reason : e.path}</span>
                </span>
                {st.pressed && <Check className="h-3.5 w-3.5 text-neutral-700" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ModeMenu({ mode, onModeChange, open, setOpen, onKeyTips }: { mode: RibbonMode; onModeChange: (m: RibbonMode) => void; open: boolean; setOpen: (o: boolean) => void; onKeyTips: () => void }) {
  const options: Array<{ id: RibbonMode; label: string; hint: string }> = [
    { id: "classic", label: "Classic ribbon", hint: "Groups with labels" },
    { id: "simplified", label: "Simplified", hint: "One line" },
    { id: "collapsed", label: "Tabs only", hint: "Ctrl+F1" },
  ];
  return (
    <div data-menu-root="__mode" className="relative">
      <button
        type="button"
        aria-label="Ribbon display options"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={cx("inline-flex h-7 items-center gap-1 px-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900", focus, open && "bg-neutral-100")}
      >
        <PanelTop className="h-4 w-4" strokeWidth={1.6} />
        <ChevronDown className="h-3 w-3" />
      </button>
      {open && (
        <div role="menu" className="absolute top-full right-0 z-50 mt-1 w-56 border border-neutral-200 bg-white py-1 shadow-lg">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              role="menuitemradio"
              aria-checked={mode === o.id}
              onClick={() => {
                onModeChange(o.id);
                setOpen(false);
              }}
              className={cx("flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-neutral-700 hover:bg-neutral-100", focus)}
            >
              <Check className={cx("h-3.5 w-3.5", mode === o.id ? "text-neutral-900" : "invisible")} />
              <span className="flex-1">{o.label}</span>
              <span className="text-[10px] text-neutral-400">{o.hint}</span>
            </button>
          ))}
          <div className="my-1 border-t border-neutral-100" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onKeyTips();
            }}
            className={cx("flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs text-neutral-700 hover:bg-neutral-100", focus)}
          >
            <Keyboard className="h-3.5 w-3.5 text-neutral-500" />
            <span className="flex-1">Show key tips</span>
            <span className="text-[10px] text-neutral-400">Alt</span>
          </button>
        </div>
      )}
    </div>
  );
}

function KeyTip({ children, small }: { children: ReactNode; small?: boolean }) {
  return (
    <span
      className={cx(
        "pointer-events-none absolute z-30 bg-neutral-900 px-1 font-mono text-[10px] leading-4 font-semibold text-white shadow",
        small ? "top-1/2 left-0 -translate-x-1/2 -translate-y-1/2" : "-bottom-1.5 left-1/2 -translate-x-1/2",
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------------ */

function groupContexts(tabs: RibbonTab[]) {
  const out: Array<{ context: RibbonContext; tabs: RibbonTab[] }> = [];
  for (const t of tabs) {
    if (!t.context) continue;
    const hit = out.find((o) => o.context.id === t.context!.id);
    if (hit) hit.tabs.push(t);
    else out.push({ context: t.context, tabs: [t] });
  }
  return out;
}

/* First unused letter of each label, then any free letter, then digits. */
function assignKeytips(items: Array<{ key: string; label: string }>) {
  const used = new Set<string>();
  const out: Record<string, string> = {};
  const pool = "ABCDEFGHIJKLMNOPQRSTUVWXYZ123456789".split("");
  for (const it of items) {
    const letters = it.label.toUpperCase().replace(/[^A-Z]/g, "").split("");
    const pick = letters.find((l) => !used.has(l)) ?? pool.find((l) => !used.has(l));
    if (!pick) continue;
    used.add(pick);
    out[it.key] = pick;
  }
  return out;
}

function sameWidths(a: Record<string, number>, b: Record<string, number>) {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => a[k] === b[k]);
}
