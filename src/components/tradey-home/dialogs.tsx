import { useMemo, useState } from "react";
import { Search, Star } from "lucide-react";
import Modal from "../patterns/Modal";
import { button, cx, focus } from "../patterns/tokens";
import { AREA_BY_ID, AREAS, ITEMS, TYPE_LABEL, type CreateOption, type Item } from "./model";
import { TypeIcon } from "./parts";

/* ------------------------------------------------------------------ *
 * CreateDialog — the same three questions for anything you create:
 * where to start, what it covers, what to call it. Then an offer to pin.
 *
 * Mount it only while open (key it on the option) so fields start fresh.
 * `onClose` must be stable: Modal re-focuses its first field whenever
 * the handler identity changes.
 * ------------------------------------------------------------------ */

export type CreateResult = { name: string; context: string; pin: boolean };

export function CreateDialog({ option, onClose, onCreate }: { option: CreateOption; onClose: () => void; onCreate: (r: CreateResult) => void }) {
  const [template, setTemplate] = useState(option.templates[0]);
  const [scope, setScope] = useState(option.scopes[0]);
  const [name, setName] = useState("");
  const [touched, setTouched] = useState(false);
  const [pin, setPin] = useState(false);

  const suggested = template === option.templates[0] || template === "Blank" ? `Untitled ${option.label.toLowerCase()}` : `${template} · ${scope}`;
  const finalName = name.trim() || suggested;
  const area = AREA_BY_ID[option.area];

  function submit() {
    setTouched(true);
    if (finalName.length > 80) return;
    onCreate({ name: finalName, context: `${scope} · ${template === "Blank" ? "New" : template}`, pin });
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={`New ${option.label.toLowerCase()}`}
      description={`${area.name} · ${option.hint}`}
      size="lg"
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700">
            <input type="checkbox" checked={pin} onChange={(e) => setPin(e.target.checked)} className="h-3.5 w-3.5 accent-neutral-900" />
            <Star className="h-3.5 w-3.5 text-amber-500" fill={pin ? "currentColor" : "none"} aria-hidden />
            Add to favourites
          </label>
          <div className="flex gap-2">
            <button type="button" className={button.secondary} onClick={onClose}>
              Cancel
            </button>
            <button type="button" className={button.primary} onClick={submit}>
              Create and open
            </button>
          </div>
        </div>
      }
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <fieldset>
          <legend className="text-[11px] font-medium text-neutral-500">Start from</legend>
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            {option.templates.map((t) => (
              <label
                key={t}
                className={cx(
                  "flex cursor-pointer items-center gap-2 border px-3 py-2 text-xs",
                  template === t ? "border-neutral-900 bg-neutral-50 font-medium text-neutral-900" : "border-neutral-200 text-neutral-700 hover:border-neutral-400",
                )}
              >
                <input type="radio" name="template" value={t} checked={template === t} onChange={() => setTemplate(t)} className="accent-neutral-900" />
                {t}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-4">
          <label className="block">
            <span className="text-[11px] font-medium text-neutral-500">{option.scopeLabel}</span>
            <select value={scope} onChange={(e) => setScope(e.target.value)} className={cx("mt-1.5 block w-full border border-neutral-300 bg-white px-2 py-1.5 text-xs", focus)}>
              {option.scopes.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[11px] font-medium text-neutral-500">Name</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={suggested}
              aria-invalid={touched && finalName.length > 80}
              className={cx("mt-1.5 block w-full border border-neutral-300 px-2 py-1.5 text-xs placeholder:text-neutral-400", focus)}
            />
            <span className="mt-1 block text-[11px] text-neutral-400">
              {touched && finalName.length > 80 ? <span className="text-red-700">Keep it under 80 characters.</span> : "Leave blank to use the suggestion. You can rename it later."}
            </span>
          </label>
        </div>
        {/* Lets Enter in the name field submit the form. */}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

/* ------------------------------------------------------------------ *
 * AddFavouriteDialog — pin anything without leaving home.
 * ------------------------------------------------------------------ */

export function AddFavouriteDialog({ pinned, onClose, onToggle }: { pinned: string[]; onClose: () => void; onToggle: (item: Item) => void }) {
  const [q, setQ] = useState("");
  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return ITEMS.filter((it) => {
      const hay = `${it.name} ${it.context} ${AREA_BY_ID[it.area].name} ${TYPE_LABEL[it.type]}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [q]);

  return (
    <Modal
      open
      onClose={onClose}
      title="Add to favourites"
      description="Pick anything you come back to often. It will appear on your home page in the order you choose."
      size="lg"
      footer={
        <div className="flex w-full items-center justify-between">
          <span className="text-[11px] text-neutral-500 tabular-nums">{pinned.length} pinned</span>
          <button type="button" className={button.primary} onClick={onClose}>
            Done
          </button>
        </div>
      }
    >
      <label className="relative block">
        <span className="sr-only">Search your items</span>
        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" aria-hidden />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search analyses, estimates, reports…"
          className={cx("block w-full border border-neutral-300 py-2 pr-2 pl-8 text-xs placeholder:text-neutral-400", focus)}
        />
      </label>
      <div className="mt-3 max-h-[46vh] overflow-y-auto">
        {AREAS.map((area) => {
          const rows = results.filter((r) => r.area === area.id);
          if (rows.length === 0) return null;
          return (
            <div key={area.id} className="mb-3">
              <div className="mb-1 text-[10px] font-semibold tracking-widest text-neutral-400 uppercase">{area.name}</div>
              <ul className="divide-y divide-neutral-100 border-y border-neutral-100">
                {rows.map((it) => {
                  const on = pinned.includes(it.id);
                  return (
                    <li key={it.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => onToggle(it)}
                        className={cx("flex w-full items-center gap-3 px-1 py-2 text-left hover:bg-neutral-50", focus)}
                      >
                        <TypeIcon type={it.type} area={it.area} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-medium text-neutral-900">{it.name}</span>
                          <span className="block truncate text-[11px] text-neutral-500">
                            {TYPE_LABEL[it.type]} · {it.context}
                          </span>
                        </span>
                        <Star className={cx("h-4 w-4 shrink-0", on ? "text-amber-500" : "text-neutral-300")} fill={on ? "currentColor" : "none"} aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        {results.length === 0 && <p className="py-8 text-center text-xs text-neutral-500">Nothing matches “{q}”. Try an area, pair or report name.</p>}
      </div>
    </Modal>
  );
}
