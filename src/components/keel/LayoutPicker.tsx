/* Keel — screen layout picker, modelled on the layout menu in trading terminals.
 *
 * Left: preset arrangements by number of panes. Right: saved screen layouts
 * (an arrangement plus the grid or screen in each pane) and what the panes
 * keep in step.
 *
 * "Screen layout" everywhere, so it is never confused with a grid's column
 * layout. Each saved layout lists its grids by the names they have in My
 * grids. A layout the user saves is also a folder in My grids (Sidebar.tsx). */

import clsx from "clsx";
import { ChevronDown, LayoutDashboard, X } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { deleteScreenLayout, saveScreenLayout, useSaved } from "./gridStore";
import {
  BUILT_IN_LAYOUTS, PRESETS, sameShape, savedPanes, savedRects, shapeOf, shapeRects, SYNC_OPTIONS, toSaved,
  type LayoutNode, type Shape, type Sync,
} from "./layout";
import { Button } from "./ui";
import { isLayoutVisible, type Dispatch, type WorkspaceState } from "./useWorkspace";

/** A layout drawn as a small icon. `paneId`, or `paneIndex` in reading order, fills one pane in. */
export function LayoutIcon({ shape, paneId, paneIndex, size = 22 }: { shape: Shape | LayoutNode; paneId?: string; paneIndex?: number; size?: number }) {
  const w = size;
  const h = Math.round(size * 0.82);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" stroke="currentColor" strokeWidth={1.2} aria-hidden className="shrink-0">
      {shapeRects(shape).map(({ rect: r, paneId: id }, i) => (
        <rect
          key={i}
          x={0.6 + r.x * (w - 1.2)}
          y={0.6 + r.y * (h - 1.2)}
          width={r.w * (w - 1.2)}
          height={r.h * (h - 1.2)}
          fill={(paneId && id === paneId) || i === paneIndex ? "currentColor" : "none"}
        />
      ))}
    </svg>
  );
}

type Props = {
  state: WorkspaceState;
  dispatch: Dispatch;
  sync: Sync;
  onSync: (s: Sync) => void;
  /** Icon only (sidebar). */
  compact?: boolean;
};

export function LayoutButton(props: Props) {
  const [at, setAt] = useState<{ right: number; top: number } | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const root = props.state.layout && isLayoutVisible(props.state) ? props.state.layout.root : null;
  const close = () => {
    setAt(null);
    button.current?.focus();
  };
  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={!!at}
        title="Choose a screen layout"
        aria-label="Choose a screen layout"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          // Hang from the button's right edge, or from its left when that would run off screen.
          const right = r.right - 640 >= 12 ? window.innerWidth - r.right : Math.max(12, window.innerWidth - r.left - 640);
          setAt((cur) => (cur ? null : { right, top: r.bottom + 4 }));
        }}
        className={clsx(
          "flex h-7 shrink-0 items-center justify-center gap-1.5 text-[12px] font-medium",
          props.compact ? "w-7" : "px-2",
          root || at ? "bg-neutral-200/80 text-neutral-900" : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
        )}
      >
        {root ? <LayoutIcon shape={root} size={16} /> : <LayoutDashboard size={14} />}
        {!props.compact && "Screen layout"}
        {!props.compact && <ChevronDown size={12} />}
      </button>
      {at && <LayoutPopover {...props} at={at} button={button} root={root} onClose={close} />}
    </>
  );
}

function LayoutPopover({
  state, dispatch, sync, onSync, at, button, root, onClose,
}: Props & {
  at: { right: number; top: number };
  button: React.RefObject<HTMLButtonElement | null>;
  root: LayoutNode | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mine = useSaved().screenLayouts;
  const [name, setName] = useState("");
  const current: Shape = root ? shapeOf(root) : "pane";

  useEffect(() => {
    const down = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !button.current?.contains(t)) onClose();
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("mousedown", down);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("mousedown", down);
      window.removeEventListener("keydown", key);
    };
  }, [onClose, button]);
  useEffect(() => {
    const el = ref.current;
    (el?.querySelector<HTMLElement>("[aria-checked=true][data-preset]") ?? el?.querySelector<HTMLElement>("[data-preset]"))?.focus();
  }, []);

  const save = () => {
    const n = name.trim();
    if (!n || !root) return;
    // Saving under a name already in use replaces it.
    saveScreenLayout({ name: n, root: toSaved(root, state.tabs) });
    setName("");
  };
  const exists = mine.some((l) => l.name.toLowerCase() === name.trim().toLowerCase());

  /* Arrow keys move between the preset icons; up and down change row. */
  const onKeyDown = (e: ReactKeyboardEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-preset]");
    if (!el || !e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const rows = [...ref.current!.querySelectorAll<HTMLElement>("[data-row]")].map((r) => [...r.querySelectorAll<HTMLElement>("[data-preset]")]);
    const y = rows.findIndex((r) => r.includes(el));
    const x = rows[y].indexOf(el);
    if (e.key === "ArrowLeft") rows[y][x - 1]?.focus();
    if (e.key === "ArrowRight") rows[y][x + 1]?.focus();
    const next = rows[y + (e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0)];
    if (next && next !== rows[y]) next[Math.min(x, next.length - 1)].focus();
  };

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Screen layout"
      onKeyDown={onKeyDown}
      style={{ right: at.right, top: at.top, maxHeight: `calc(100vh - ${at.top + 12}px)`, width: 640 }}
      className="fixed z-[100] flex max-w-[calc(100vw-24px)] overflow-y-auto border border-neutral-200 bg-white shadow-xl shadow-black/10"
    >
      <div role="radiogroup" aria-label="Panes" className="min-w-0 flex-1 px-3 py-2">
        {PRESETS.map((g) => (
          <div key={g.count} data-row className="flex min-h-10 items-center gap-1 border-b border-neutral-100 last:border-b-0">
            <span className="w-5 shrink-0 text-[12px] text-neutral-500 tabular-nums">{g.count}</span>
            {g.items.map((p) => {
              const on = sameShape(p.shape, current);
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  data-preset
                  tabIndex={on ? 0 : -1}
                  aria-checked={on}
                  aria-label={`${p.label}, ${g.count} ${g.count === 1 ? "pane" : "panes"}`}
                  title={p.label}
                  onClick={() => {
                    dispatch({ type: "setLayout", shape: p.shape });
                    onClose();
                  }}
                  className={clsx(
                    "flex h-8 w-9 items-center justify-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-keel",
                    on ? "bg-neutral-900 text-neutral-50" : "text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950",
                  )}
                >
                  <LayoutIcon shape={p.shape} />
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="flex w-72 shrink-0 flex-col border-l border-neutral-200">
        <h3 className="px-3 pt-3 pb-1 text-[12px] font-medium text-neutral-500">Saved screen layouts</h3>
        <ul>
          {[...BUILT_IN_LAYOUTS, ...mine].map((l) => (
            <li key={l.id} className="group/row flex min-h-8 items-center hover:bg-neutral-100">
              <button
                type="button"
                onClick={() => {
                  dispatch({ type: "applySaved", root: l.root });
                  onClose();
                }}
                className="flex h-full min-w-0 flex-1 items-start gap-2.5 px-3 py-1.5 text-left text-[13px] text-neutral-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-keel"
              >
                <span className="mt-0.5 text-neutral-500"><LayoutIcon shape={savedRects(l.root)} size={16} /></span>
                <span className="min-w-0">
                  <span className="block truncate">{l.name}</span>
                  {/* The grids it opens, by their names in My grids. */}
                  <span className="block truncate text-[11.5px] leading-4 text-neutral-500">
                    {savedPanes(l.root).map((p) => p?.title ?? "Empty").join(" · ")}
                  </span>
                </span>
              </button>
              {!l.builtIn && (
                <button
                  type="button"
                  aria-label={`Delete layout ${l.name}`}
                  title="Delete layout"
                  onClick={() => deleteScreenLayout(l.id)}
                  className="mr-1.5 flex h-6 w-6 shrink-0 items-center justify-center text-neutral-500 opacity-0 group-hover/row:opacity-100 hover:bg-neutral-200 hover:text-neutral-900 focus-visible:opacity-100"
                >
                  <X size={13} />
                </button>
              )}
            </li>
          ))}
        </ul>
        {root && (
          <form
            className="flex gap-1.5 px-3 pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name this screen layout"
              aria-label="Screen layout name"
              className="h-7 min-w-0 flex-1 border border-neutral-300 px-2 text-[12px] outline-none placeholder:text-neutral-500 focus:border-keel focus:ring-1 focus:ring-keel"
            />
            <Button size="sm" type="submit" disabled={!name.trim()}>{exists ? "Replace" : "Save"}</Button>
          </form>
        )}
        <p className="px-3 pt-2 text-[11.5px] leading-4 text-neutral-500">
          Each pane opens its grid as saved in My grids, with that grid's columns and filters. A layout you save is also a folder in My grids, holding its grids.
        </p>

        <h3 className="mt-3 border-t border-neutral-200 px-3 pt-3 pb-1 text-[12px] font-medium text-neutral-500">Keep panes in step</h3>
        <div className="pb-2">
          {SYNC_OPTIONS.map((o) => (
            <button
              key={o.key}
              type="button"
              role="switch"
              aria-checked={sync[o.key]}
              onClick={() => onSync({ ...sync, [o.key]: !sync[o.key] })}
              className="flex w-full items-center gap-3 px-3 py-1.5 text-left hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-keel"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] text-neutral-900">{o.label}</span>
                <span className="block text-[11.5px] leading-4 text-neutral-500">{o.hint}</span>
              </span>
              <span className={clsx("flex h-4 w-7 shrink-0 p-0.5", sync[o.key] ? "justify-end bg-neutral-900" : "bg-neutral-400")}>
                <span className="h-3 w-3 bg-white" />
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
