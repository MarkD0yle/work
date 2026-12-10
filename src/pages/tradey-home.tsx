import { useCallback, useMemo, useState, type ReactNode } from "react";
import { ArrowRight, BookOpen, Compass, FolderInput, Pencil, Plus, RotateCcw, Search, Settings2, Sparkles, Star, TriangleAlert, Upload } from "lucide-react";
import { CommandPalette, ToastProvider, useCommandShortcut, useToast, type Command } from "../components/patterns";
import { button, cx, focus } from "../components/patterns/tokens";
import { card, lift, softButton } from "../components/tradey-home/styles";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { navigateToPage, type NavParams } from "../lib/navigation";
import { THREADS, type Thread } from "../components/reports-inbox/model";
import { InboxPeek } from "../components/tradey-home/InboxPeek";
import { MarketClocks } from "../components/tradey-home/MarketClocks";
import { inboxCounts } from "../components/tradey-home/inbox";
import {
  AREAS,
  AREA_BY_ID,
  CREATE_OPTIONS,
  DEFAULT_FAVOURITES,
  DEFAULT_VISITS,
  ITEMS,
  ME,
  STARTERS,
  TYPE_LABEL,
  bucketOf,
  greeting,
  type Area,
  type AreaId,
  type Bucket,
  type CreateOption,
  type Item,
  type ItemType,
  type Task,
  type Visit,
} from "../components/tradey-home/model";
import {
  AddTile,
  AreaCard,
  ContinueCard,
  CreateMenu,
  FavouriteTile,
  Marker,
  NotesDrawer,
  Popover,
  RecentRow,
  Reveal,
  Section,
  TypeIcon,
} from "../components/tradey-home/parts";
import { AddFavouriteDialog, CreateDialog, type CreateResult } from "../components/tradey-home/dialogs";

export const title = "TradeY · Home";
export const section = "dashboards";
export const fullWidth = true;

/* ------------------------------------------------------------------ *
 * TradeY — Home
 *
 * A personal starting point, not another data dashboard. The page answers
 * three questions in order:
 *
 *   1. What was I doing?        Continue + Waiting on you
 *   2. What do I always use?    Favourites (chosen) + Recently used (recorded)
 *   3. Where else can I go?     Explore TradeY — areas with their top tasks
 *
 * Generic actions are the same everywhere: one New menu for anything you
 * can create, a star wherever an item appears, ⌘K to reach any area, task,
 * item or action, and Undo instead of confirmation dialogs.
 *
 * Prototype controls (dashed strip under the header) are for review only:
 * preview a new user with no history, switch between two layouts, and
 * turn on numbered design notes that explain each region.
 * ------------------------------------------------------------------ */

type Layout = "workbench" | "stacked";
type Persona = "returning" | "new";
type SectionKey = "continue" | "inbox" | "explore";
type RecentFilter = "all" | ItemType;

const FAV_CAP = 12;
const TYPE_PLURAL: Record<ItemType, string> = { estimate: "Estimates", analysis: "Analyses", report: "Reports", exception: "Exception runs", upload: "Uploads", scorecard: "Scorecards" };
const RECENT_LIMIT = 8;
const BUCKETS: Bucket[] = ["Today", "Yesterday", "Earlier this week", "Older"];

/* Open another page after this render commits, so state the home page
 * just saved (a visit, a favourite) is written before it unmounts. */
function go(slug: string, params?: NavParams) {
  window.setTimeout(() => navigateToPage(slug, params), 0);
}

const INBOX = "reports-inbox";

export default function TradeYHome() {
  return (
    <ToastProvider>
      <HomeScreen />
    </ToastProvider>
  );
}

function HomeScreen() {
  const toast = useToast();

  /* ---------- prototype controls ---------- */
  const [persona, setPersona] = useLocalStorage<Persona>("tradey-home:persona", "returning");
  const [layout, setLayout] = useLocalStorage<Layout>("tradey-home:layout", "workbench");
  const [notesOn, setNotesOn] = useState(false);
  const [noteFocus, setNoteFocus] = useState<number | null>(null);

  /* ---------- personal state (returning user persists; new user is a sandbox) ---------- */
  const [savedFavs, setSavedFavs] = useLocalStorage<string[]>("tradey-home:favourites.v2", DEFAULT_FAVOURITES);
  const [savedVisits, setSavedVisits] = useLocalStorage<Visit[]>("tradey-home:visits.v2", DEFAULT_VISITS);
  const [created, setCreated] = useLocalStorage<Item[]>("tradey-home:created.v2", []);
  const [newFavs, setNewFavs] = useState<string[]>([]);
  const [newVisits, setNewVisits] = useState<Visit[]>([]);
  const isNew = persona === "new";
  const favs = isNew ? newFavs : savedFavs;
  const setFavs = isNew ? setNewFavs : setSavedFavs;
  const visits = isNew ? newVisits : savedVisits;
  const setVisits = isNew ? setNewVisits : setSavedVisits;

  const [hidden, setHidden] = useLocalStorage<SectionKey[]>("tradey-home:hidden.v2", []);
  const [recentFilter, setRecentFilter] = useLocalStorage<RecentFilter>("tradey-home:recent-filter", "all");

  /* ---------- transient UI ---------- */
  const [skipped, setSkipped] = useState<string[]>([]);
  const [editingFavs, setEditingFavs] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [showAllRecents, setShowAllRecents] = useState(false);
  const [freshId, setFreshId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [customiseOpen, setCustomiseOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [creating, setCreating] = useState<CreateOption | null>(null);
  const [addingFav, setAddingFav] = useState(false);

  const allItems = useMemo(() => [...created, ...ITEMS], [created]);
  const byId = useMemo(() => new Map(allItems.map((i) => [i.id, i])), [allItems]);

  /* ---------- actions ---------- */

  const openNote = useCallback((n: number) => {
    setNotesOn(true);
    setNoteFocus(n);
  }, []);

  const recordVisit = useCallback(
    (itemId: string, verb: Visit["verb"]) => setVisits((list) => [{ itemId, verb, ago: 0 }, ...list.filter((v) => v.itemId !== itemId)]),
    [setVisits],
  );

  const openItem = useCallback(
    (item: Item) => {
      recordVisit(item.id, "opened");
      if (item.inbox) return go(INBOX, { thread: item.inbox });
      toast.show({ title: `Opening ${item.name}`, description: `${AREA_BY_ID[item.area].name} · prototype, stays on home`, duration: 2500 });
    },
    [recordVisit, toast],
  );

  /* Areas and tasks that exist as pages in this app open them; the rest
   * stay on home with a toast, since this is a prototype. */
  const goArea = useCallback(
    (areaId: AreaId, task?: Task) => {
      if (task?.to) return go(task.to.slug, task.to.params);
      if (!task && areaId === "inbox") return go(INBOX);
      const name = AREA_BY_ID[areaId].name;
      toast.show({ title: task ? `${name} › ${task.label}` : `Go to ${name}`, description: "Prototype: navigation stays on home.", duration: 2500 });
    },
    [toast],
  );

  const openThread = useCallback(
    (t: Thread) => {
      const item = allItems.find((i) => i.inbox === t.id);
      if (item) recordVisit(item.id, "opened");
      go(INBOX, { thread: t.id });
    },
    [allItems, recordVisit],
  );

  const toggleFav = useCallback(
    (item: Item) => {
      const before = favs;
      if (before.includes(item.id)) {
        setFavs(before.filter((id) => id !== item.id));
        toast.show({ title: "Removed from favourites", description: item.name, action: { label: "Undo", onClick: () => setFavs(before) } });
      } else if (before.length >= FAV_CAP) {
        toast.show({ title: `Favourites hold ${FAV_CAP} items`, description: "Remove one to make room. A short list stays useful.", tone: "warning" });
      } else {
        setFavs([...before, item.id]);
        toast.show({ title: "Added to favourites", description: item.name, action: { label: "Undo", onClick: () => setFavs(before) }, duration: 3500 });
      }
    },
    [favs, setFavs, toast],
  );

  const moveFav = useCallback(
    (from: number, to: number) => {
      if (to < 0 || to >= favs.length || from === to) return;
      const next = [...favs];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      setFavs(next);
    },
    [favs, setFavs],
  );

  const removeRecent = useCallback(
    (item: Item) => {
      const before = visits;
      setVisits(before.filter((v) => v.itemId !== item.id));
      toast.show({ title: "Removed from recently used", description: item.name, action: { label: "Undo", onClick: () => setVisits(before) } });
    },
    [visits, setVisits, toast],
  );

  const clearRecents = useCallback(() => {
    const before = visits;
    setVisits([]);
    toast.show({ title: "Recently used cleared", action: { label: "Undo", onClick: () => setVisits(before) } });
  }, [visits, setVisits, toast]);

  const startCreate = useCallback((o: CreateOption) => {
    setMenuOpen(false);
    if (o.opens) return go(o.opens.slug, o.opens.params);
    setCreating(o);
  }, []);
  const closeCreate = useCallback(() => setCreating(null), []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeAddFav = useCallback(() => setAddingFav(false), []);
  const closeCustomise = useCallback(() => setCustomiseOpen(false), []);

  const finishCreate = useCallback(
    (r: CreateResult) => {
      if (!creating) return;
      const item: Item = { id: `new-${Date.now()}`, name: r.name, type: creating.type, area: creating.area, context: r.context };
      setCreated((list) => [item, ...list]);
      recordVisit(item.id, "created");
      if (r.pin && favs.length < FAV_CAP) setFavs([...favs, item.id]);
      setFreshId(item.id);
      setCreating(null);
      toast.show({
        title: `Created ${item.name}`,
        description: r.pin ? "Added to favourites and Recently used." : "It's at the top of Recently used.",
        tone: "positive",
        action: r.pin ? undefined : { label: "Add to favourites", onClick: () => setFavs((f) => (f.includes(item.id) ? f : [...f, item.id])) },
      });
    },
    [creating, favs, recordVisit, setCreated, setFavs, toast],
  );

  const toggleHidden = (k: SectionKey) => setHidden((h) => (h.includes(k) ? h.filter((x) => x !== k) : [...h, k]));

  /* ---------- derived ---------- */

  const favItems = favs.map((id) => byId.get(id)).filter((i): i is Item => Boolean(i));

  const recent = visits
    .map((v) => ({ v, item: byId.get(v.itemId) }))
    .filter((r): r is { v: Visit; item: Item } => Boolean(r.item));
  const recentTypes = Array.from(new Set(recent.map((r) => r.item.type)));
  const activeFilter: RecentFilter = recentFilter !== "all" && recentTypes.includes(recentFilter) ? recentFilter : "all";
  const filtered = recent.filter((r) => activeFilter === "all" || r.item.type === activeFilter);
  const shownRecents = showAllRecents ? filtered : filtered.slice(0, RECENT_LIMIT);

  const continueCandidates = recent.filter((r) => r.item.progress && !skipped.includes(r.item.id));
  const cont = continueCandidates[0];
  /* Signals come from the inbox's own threads, so home and inbox agree. */
  const counts = inboxCounts(THREADS);
  const areas: Area[] = AREAS.map((a) => {
    if (a.id === "exceptions" && counts.unreviewed > 0) return { ...a, signal: { label: `${counts.unreviewed} trades to review`, tone: "warning" } };
    if (a.id === "inbox" && counts.failed > 0) return { ...a, signal: { label: `${counts.failed} failed · ${counts.attention} need you`, tone: "negative" } };
    if (a.id === "inbox" && counts.attention > 0) return { ...a, signal: { label: `${counts.attention} need you`, tone: "warning" } };
    return a;
  });

  /* ---------- command palette ---------- */

  const commands = useMemo<Command[]>(() => {
    const list: Command[] = [];
    CREATE_OPTIONS.forEach((o) =>
      list.push({ id: `c-${o.id}`, group: "Create", label: `New ${o.label.toLowerCase()}`, keywords: `${AREA_BY_ID[o.area].name} add create`, onRun: () => startCreate(o) }),
    );
    favs.forEach((id) => {
      const it = byId.get(id);
      if (it) list.push({ id: `f-${id}`, group: "Favourites", label: it.name, keywords: `${it.context} ${TYPE_LABEL[it.type]}`, onRun: () => openItem(it) });
    });
    visits.slice(0, 6).forEach((v) => {
      const it = byId.get(v.itemId);
      if (it && !favs.includes(it.id)) list.push({ id: `r-${it.id}`, group: "Recently used", label: it.name, keywords: it.context, onRun: () => openItem(it) });
    });
    areas.forEach((a) => {
      list.push({ id: `a-${a.id}`, group: "Go to", label: a.name, keywords: a.purpose, onRun: () => goArea(a.id) });
      a.tasks.forEach((t) => list.push({ id: `t-${t.id}`, group: "Go to", label: `${a.name} › ${t.label}`, onRun: () => goArea(a.id, t) }));
    });
    allItems
      .filter((it) => !favs.includes(it.id) && !visits.slice(0, 6).some((v) => v.itemId === it.id))
      .forEach((it) => list.push({ id: `i-${it.id}`, group: "All items", label: it.name, keywords: `${it.context} ${AREA_BY_ID[it.area].name}`, onRun: () => openItem(it) }));
    list.push({ id: "x-addfav", group: "Actions", label: "Add to favourites…", keywords: "pin star", onRun: () => setAddingFav(true) });
    list.push({ id: "x-notes", group: "Actions", label: "Show design notes", keywords: "principles help", onRun: () => setNotesOn(true) });
    list.push({ id: "x-inbox", group: "Go to", label: "Reports inbox › File loads", keywords: "files uploads ingestion processing", onRun: () => go(INBOX, { tab: "processing" }) });
    return list;
  }, [allItems, areas, byId, favs, visits, openItem, goArea, startCreate]);

  useCommandShortcut(useCallback(() => setPaletteOpen(true), []));

  /* ---------- regions ---------- */

  const continueRegion =
    hidden.includes("continue") ? null : isNew ? (
      <GetStarted onPin={() => setAddingFav(true)} onCreate={() => setMenuOpen(true)} notes={<Marker n={[8]} show={notesOn} onOpen={openNote} />} />
    ) : cont ? (
      <section aria-label="Continue where you left off" className="relative">
        {notesOn && (
          <div className="absolute -top-2.5 -left-2.5 z-10">
            <Marker n={[1]} show onOpen={openNote} />
          </div>
        )}
        <ContinueCard
          item={cont.item}
          verb={cont.v.verb}
          ago={cont.v.ago}
          hasMore={continueCandidates.length > 1}
          onResume={() => openItem(cont.item)}
          onSkip={() => setSkipped((s) => [...s, cont.item.id])}
        />
      </section>
    ) : null;

  const inboxRegion =
    !isNew && !hidden.includes("inbox") ? (
      <InboxPeek
        threads={THREADS}
        onOpen={openThread}
        onOpenInbox={(tab) => go(INBOX, tab ? { tab } : undefined)}
        notes={<Marker n={[11]} show={notesOn} onOpen={openNote} />}
      />
    ) : null;

  const favGridCols = layout === "workbench" ? "grid-cols-2 md:grid-cols-3 2xl:grid-cols-4" : "grid-cols-2 xl:grid-cols-3";

  const favouritesRegion = (
    <Section
      id="favourites"
      title="Favourites"
      count={favItems.length || undefined}
      notes={<Marker n={[2]} show={notesOn} onOpen={openNote} />}
      actions={
        favItems.length > 0 && (
          <>
            {!editingFavs && (
              <button type="button" className={cx(softButton, focus)} onClick={() => setAddingFav(true)}>
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            )}
            <button type="button" className={editingFavs ? button.primary : cx(softButton, focus)} onClick={() => setEditingFavs((e) => !e)} aria-pressed={editingFavs}>
              {editingFavs ? (
                "Done"
              ) : (
                <>
                  <Pencil className="h-3 w-3" />
                  Edit
                </>
              )}
            </button>
          </>
        )
      }
    >
      {favItems.length === 0 ? (
        <FavouritesEmpty isNew={isNew} byId={byId} onPin={toggleFav} onBrowse={() => setAddingFav(true)} />
      ) : (
        <>
          {editingFavs && <p className="mb-2 text-[11px] text-neutral-500">Drag tiles to reorder, or use the arrows. Changes save as you go.</p>}
          <ul className={cx("grid gap-3", favGridCols)}>
            {favItems.map((it, i) => (
              <FavouriteTile
                key={it.id}
                item={it}
                index={i}
                total={favItems.length}
                editing={editingFavs}
                dragging={dragId === it.id}
                onOpen={() => openItem(it)}
                onUnpin={() => toggleFav(it)}
                onMove={(to) => moveFav(i, to)}
                onDragStart={() => setDragId(it.id)}
                onDropOn={() => {
                  if (dragId) moveFav(favs.indexOf(dragId), i);
                  setDragId(null);
                }}
              />
            ))}
            {!editingFavs && favItems.length < FAV_CAP && <AddTile onClick={() => setAddingFav(true)} />}
          </ul>
        </>
      )}
    </Section>
  );

  const recentsRegion = (
    <Section
      id="recents"
      title="Recently used"
      notes={<Marker n={[3]} show={notesOn} onOpen={openNote} />}
      actions={
        recent.length > 0 && (
          <button type="button" className={cx(softButton, focus)} onClick={clearRecents}>
            Clear
          </button>
        )
      }
    >
      {recent.length === 0 ? (
        <div className="border border-dashed border-neutral-300 px-6 py-10 text-center">
          <span className="mx-auto inline-flex h-10 w-10 items-center justify-center bg-neutral-900/5 text-neutral-500">
            <RotateCcw className="h-4 w-4" aria-hidden />
          </span>
          <p className="mt-3 text-[13px] font-medium text-neutral-800">Nothing here yet</p>
          <p className="mx-auto mt-1 max-w-xs text-xs text-neutral-500">
            Estimates, analyses and reports you open or change will appear here, newest first, so you can pick up where you left off.
          </p>
        </div>
      ) : (
        <div className={card}>
          {recentTypes.length > 1 && (
            <div role="group" aria-label="Filter by type" className="flex flex-wrap gap-1.5 border-b border-neutral-900/5 px-3 py-2.5">
              {(["all", ...recentTypes] as RecentFilter[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={activeFilter === t}
                  onClick={() => setRecentFilter(t)}
                  className={cx(
                    "rounded-full px-2.5 py-1 text-[11px] font-medium transition",
                    activeFilter === t ? "bg-neutral-900 text-white shadow-sm" : "bg-neutral-900/[0.04] text-neutral-600 hover:bg-neutral-900/[0.08] hover:text-neutral-900",
                    focus,
                  )}
                >
                  {t === "all" ? "All" : TYPE_PLURAL[t]}
                </button>
              ))}
            </div>
          )}
          {BUCKETS.map((b) => {
            const rows = shownRecents.filter((r) => bucketOf(r.v.ago) === b);
            if (rows.length === 0) return null;
            return (
              <div key={b}>
                <div className="px-4 pt-3 pb-1 text-[11px] font-medium text-neutral-400">{b}</div>
                <ul>
                  {rows.map(({ v, item }) => (
                    <RecentRow
                      key={item.id}
                      item={item}
                      verb={v.verb}
                      ago={v.ago}
                      pinned={favs.includes(item.id)}
                      fresh={freshId === item.id}
                      onOpen={() => openItem(item)}
                      onPin={() => toggleFav(item)}
                      onRemove={() => removeRecent(item)}
                    />
                  ))}
                </ul>
              </div>
            );
          })}
          {filtered.length > RECENT_LIMIT ? (
            <button
              type="button"
              onClick={() => setShowAllRecents((s) => !s)}
              className={cx("mt-1 w-full border-t border-neutral-900/5 py-2.5 text-[11px] font-medium text-neutral-500 transition-colors hover:bg-neutral-900/[0.025] hover:text-neutral-900", focus)}
            >
              {showAllRecents ? "Show fewer" : `Show all ${filtered.length}`}
            </button>
          ) : (
            <div className="h-2" />
          )}
        </div>
      )}
    </Section>
  );

  const createFor = (areaId: AreaId) => {
    const opt = CREATE_OPTIONS.find((o) => o.area === areaId);
    return opt ? () => startCreate(opt) : undefined;
  };

  const exploreRegion = hidden.includes("explore") ? null : (
    <Section id="explore" title="Explore TradeY" notes={<Marker n={[4, 5]} show={notesOn} onOpen={openNote} />}>
      {layout === "workbench" ? (
        <div className={cx(card, "divide-y divide-neutral-900/5")}>
          {areas.map((a) => (
            <AreaCard key={a.id} area={a} compact onArea={() => goArea(a.id)} onTask={(t) => goArea(a.id, t)} />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {areas.map((a) => (
            <AreaCard key={a.id} area={a} compact={false} onArea={() => goArea(a.id)} onTask={(t) => goArea(a.id, t)} onCreate={createFor(a.id)} />
          ))}
        </div>
      )}
    </Section>
  );

  /* Quick actions under the hero search: the four most common starts. */
  const estimateOption = CREATE_OPTIONS.find((o) => o.id === "new-estimate");
  const quick: { label: string; icon: typeof Plus; run: () => void; badge?: number }[] = [
    { label: "New estimate", icon: Plus, run: () => estimateOption && startCreate(estimateOption) },
    { label: "Upload trades", icon: Upload, run: () => go(INBOX, { tab: "posttrade" }) },
    { label: "Review exceptions", icon: TriangleAlert, run: () => go(INBOX, { tab: "exception" }), badge: counts.unreviewed || undefined },
    { label: "File loads", icon: FolderInput, run: () => go(INBOX, { tab: "processing" }) },
  ];

  const resetDemo = () => {
    setSavedFavs(DEFAULT_FAVOURITES);
    setSavedVisits(DEFAULT_VISITS);
    setCreated([]);
    setHidden([]);
    setSkipped([]);
    setNewFavs([]);
    setNewVisits([]);
    toast.show({ title: "Demo data reset", duration: 2000 });
  };

  /* ---------- render ---------- */

  return (
    <div className="flex h-full flex-col bg-neutral-50">
      {/* pl-36 clears the app's fixed Home pill. */}
      <header className="relative z-20 shrink-0 border-b border-neutral-900/5 bg-white/80 backdrop-blur-xl">
        <div className="flex items-center gap-6 py-2.5 pr-6 pl-36">
          <div className="flex items-center gap-2">
            <span aria-hidden className="inline-flex h-7 w-7 items-center justify-center bg-linear-to-br from-sky-500 to-indigo-600 text-[13px] font-black text-white shadow-sm shadow-indigo-600/30">
              X
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-neutral-900">TradeY</span>
          </div>
          <nav aria-label="TradeY areas" className="hidden min-w-0 flex-1 items-center gap-0.5 overflow-x-auto lg:flex">
            <span aria-current="page" className="bg-neutral-900/[0.06] px-3 py-1.5 text-xs font-semibold text-neutral-900">
              Home
            </span>
            {areas.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => goArea(a.id)}
                className={cx("relative inline-flex items-center px-3 py-1.5 text-xs whitespace-nowrap text-neutral-500 transition hover:bg-neutral-900/[0.04] hover:text-neutral-900", focus)}
              >
                {a.name}
                {a.id === "inbox" && counts.unread > 0 && (
                  <span aria-label={`${counts.unread} unread`} className="ml-1.5 rounded-full bg-sky-600 px-1.5 text-[10px] leading-4 font-semibold text-white tabular-nums">
                    {counts.unread}
                  </span>
                )}
                {a.id !== "inbox" && a.signal && (a.signal.tone === "warning" || a.signal.tone === "negative") && (
                  <span aria-label="needs attention" className={cx("ml-1.5 h-1.5 w-1.5 rounded-full", a.signal.tone === "negative" ? "bg-red-500" : "bg-amber-400")} />
                )}
              </button>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={() => setPaletteOpen(true)} aria-label="Search TradeY" title="Search  ⌘K" className={cx(softButton, "p-2", focus)}>
              <Search className="h-4 w-4" />
            </button>
            <Marker n={[7]} show={notesOn} onOpen={openNote} />
            <div className="relative">
              <button
                type="button"
                className={cx("inline-flex items-center gap-1.5 bg-neutral-950 px-3.5 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-neutral-800", focus)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((o) => !o)}
              >
                <Plus className="h-3.5 w-3.5" />
                New
              </button>
              <CreateMenu open={menuOpen} onClose={closeMenu} onPick={startCreate} />
            </div>
            <Marker n={[6]} show={notesOn} onOpen={openNote} />
            <span
              aria-label={`Signed in as ${ME.first}`}
              className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-full bg-linear-to-br from-amber-300 to-rose-400 text-[11px] font-semibold text-white ring-2 ring-white"
            >
              {ME.initials}
            </span>
          </div>
        </div>
      </header>
      <MarketClocks homeTz={ME.tz} />

      <div className="flex min-h-0 flex-1">
        <main className="relative min-w-0 flex-1 overflow-y-auto">
          {/* Hero wash and dot grid; decoration only. */}
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-linear-to-b from-sky-100/70 via-indigo-50/40 to-transparent" />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-96 opacity-60"
            style={{
              backgroundImage: "radial-gradient(rgb(15 23 42 / 0.08) 1px, transparent 1px)",
              backgroundSize: "18px 18px",
              maskImage: "linear-gradient(to bottom, black, transparent)",
              WebkitMaskImage: "linear-gradient(to bottom, black, transparent)",
            }}
          />

          <div className="relative mx-auto max-w-7xl px-8 pt-10 pb-28">
            {/* Hero: who you are, what needs you, and one place to type. */}
            <Reveal i={0} className="mb-10">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-neutral-500">
                    {isNew ? "First visit" : `${ME.desk} · Friday 23 October`}
                  </div>
                  <h1 className="mt-1 text-3xl font-semibold tracking-tight text-neutral-950">
                    {isNew ? `Welcome to TradeY, ${ME.first}` : `${greeting()}, ${ME.first}`}
                  </h1>
                  <p className="mt-1.5 text-sm text-neutral-500">
                    {isNew ? (
                      "Start by pinning what you'll use most. Everything else is one search away."
                    ) : counts.attention > 0 ? (
                      <>
                        <span className="font-medium text-neutral-900">{counts.attention} things</span> in your inbox need you today.
                      </>
                    ) : (
                      "Nothing in your inbox needs you."
                    )}
                  </p>
                </div>
                <div className="relative">
                  <button type="button" className={cx(softButton, focus)} onClick={() => setCustomiseOpen((o) => !o)} aria-expanded={customiseOpen}>
                    <Settings2 className="h-3.5 w-3.5" />
                    Customise
                  </button>
                  <Popover open={customiseOpen} onClose={closeCustomise}>
                    <div className="text-xs font-semibold text-neutral-900">Show on home</div>
                    <p className="mt-0.5 mb-2 text-[11px] text-neutral-500">Favourites and Recently used are always shown.</p>
                    {(
                      [
                        ["continue", isNew ? "Get started" : "Continue"],
                        ["inbox", "Reports inbox"],
                        ["explore", "Explore TradeY"],
                      ] as [SectionKey, string][]
                    ).map(([k, label]) => (
                      <label key={k} className="flex cursor-pointer items-center gap-2 py-1 text-xs text-neutral-700">
                        <input type="checkbox" checked={!hidden.includes(k)} onChange={() => toggleHidden(k)} className="h-3.5 w-3.5 accent-neutral-900" />
                        {label}
                      </label>
                    ))}
                  </Popover>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className={cx(
                  "group mt-6 flex w-full max-w-2xl items-center gap-3 bg-white px-4 py-3.5 text-left shadow-lg ring-1 shadow-neutral-900/[0.06] ring-neutral-900/10 transition hover:shadow-xl hover:ring-neutral-900/20",
                  focus,
                )}
              >
                <Search className="h-4.5 w-4.5 text-neutral-400 transition group-hover:text-neutral-700" />
                <span className="flex-1 text-sm text-neutral-400">Jump to an analysis, report, currency pair or task…</span>
                <kbd className="bg-neutral-900/5 px-1.5 py-0.5 font-mono text-[11px] text-neutral-500">⌘K</kbd>
              </button>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {quick.map((q) => (
                  <button
                    key={q.label}
                    type="button"
                    onClick={q.run}
                    className={cx(
                      "inline-flex items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-neutral-700 ring-1 ring-neutral-900/10 backdrop-blur transition hover:bg-white hover:text-neutral-950 hover:ring-neutral-900/20",
                      focus,
                    )}
                  >
                    <q.icon className="h-3.5 w-3.5 text-neutral-400" />
                    {q.label}
                    {q.badge !== undefined && <span className="rounded-full bg-amber-400/90 px-1.5 text-[10px] leading-4 font-semibold text-amber-950 tabular-nums">{q.badge}</span>}
                  </button>
                ))}
              </div>
            </Reveal>

            {layout === "workbench" ? (
              <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_340px]">
                <div className="min-w-0 space-y-10">
                  {continueRegion && <Reveal i={1}>{continueRegion}</Reveal>}
                  {inboxRegion && <Reveal i={2}>{inboxRegion}</Reveal>}
                  <Reveal i={3}>{favouritesRegion}</Reveal>
                  <Reveal i={4}>{recentsRegion}</Reveal>
                </div>
                <div className="min-w-0 space-y-8">
                  {exploreRegion && <Reveal i={5}>{exploreRegion}</Reveal>}
                  <Reveal i={6}>
                    <WhatsNew />
                  </Reveal>
                </div>
              </div>
            ) : (
              <div className="space-y-10">
                {continueRegion && <Reveal i={1}>{continueRegion}</Reveal>}
                {inboxRegion && <Reveal i={2}>{inboxRegion}</Reveal>}
                <Reveal i={3} className="grid gap-10 lg:grid-cols-2">
                  {favouritesRegion}
                  {recentsRegion}
                </Reveal>
                {exploreRegion && <Reveal i={4}>{exploreRegion}</Reveal>}
              </div>
            )}
          </div>
        </main>
        <NotesDrawer open={notesOn} focusN={noteFocus} onClose={() => setNotesOn(false)} />
      </div>

      {/* Review toolbar — prototype controls, not product UI. Floats so it
       * never competes with the page's own header. */}
      <div
        role="toolbar"
        aria-label="Prototype controls"
        className="fixed bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 bg-neutral-950/90 p-1.5 text-[11px] text-neutral-300 shadow-2xl shadow-neutral-900/30 ring-1 ring-white/10 backdrop-blur-xl"
      >
        <span className="px-2 font-semibold tracking-widest text-fuchsia-400 uppercase">Prototype</span>
        <Toggle label="Preview as" value={persona} onChange={setPersona} options={[["returning", "Returning"], ["new", "New user"]]} />
        <Toggle label="Layout" value={layout} onChange={setLayout} options={[["workbench", "Workbench"], ["stacked", "Stacked"]]} />
        <button
          type="button"
          aria-pressed={notesOn}
          onClick={() => setNotesOn((n) => !n)}
          className={cx("inline-flex items-center gap-1.5 px-2.5 py-1.5 font-medium transition", notesOn ? "bg-fuchsia-600 text-white" : "hover:bg-white/10 hover:text-white", focus)}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Notes
        </button>
        <button type="button" onClick={resetDemo} title="Reset demo data" aria-label="Reset demo data" className={cx("p-1.5 transition hover:bg-white/10 hover:text-white", focus)}>
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} placeholder="Search areas, tasks, your items and actions" />
      {creating && <CreateDialog key={creating.id} option={creating} onClose={closeCreate} onCreate={finishCreate} />}
      {addingFav && <AddFavouriteDialog pinned={favs} onClose={closeAddFav} onToggle={toggleFav} />}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Small page-only pieces
 * ------------------------------------------------------------------ */

function Toggle<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <span role="group" aria-label={label} className="inline-flex bg-white/5 p-0.5">
      {options.map(([v, l]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={cx("px-2.5 py-1 transition", value === v ? "bg-white font-medium text-neutral-950" : "hover:text-white", focus)}
        >
          {l}
        </button>
      ))}
    </span>
  );
}

function GetStarted({ onPin, onCreate, notes }: { onPin: () => void; onCreate: () => void; notes: ReactNode }) {
  const steps = [
    { icon: Star, title: "Pin what you use most", body: "Favourites stay at the top of this page, in your order.", cta: "Choose favourites", run: onPin },
    { icon: Plus, title: "Create something", body: "An estimate, an analysis or a report. New is always top right.", cta: "Open New", run: onCreate },
    { icon: Compass, title: "Find anything with ⌘K", body: "Areas, tasks, items and actions, from any page.", cta: "", run: undefined },
  ];
  return (
    <section aria-labelledby="get-started" className="relative overflow-hidden bg-neutral-950 text-white shadow-xl shadow-neutral-900/10">
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-sky-500/25 blur-3xl" />
      <div className="relative flex items-center gap-2 px-5 pt-5">
        <Sparkles className="h-4 w-4 text-sky-300" aria-hidden />
        <h2 id="get-started" className="text-sm font-semibold tracking-tight">
          Get started in three steps
        </h2>
        {notes}
      </div>
      <ol className="relative grid gap-px p-5 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3 bg-white/[0.04] p-4 ring-1 ring-white/5">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center bg-white/10 text-xs font-semibold">{i + 1}</span>
            <div>
              <div className="text-[13px] font-semibold">{s.title}</div>
              <p className="mt-0.5 text-xs text-neutral-400">{s.body}</p>
              {s.run && (
                <button type="button" onClick={s.run} className={cx("group mt-3 inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-sky-200", focus)}>
                  {s.cta}
                  <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function FavouritesEmpty({ isNew, byId, onPin, onBrowse }: { isNew: boolean; byId: Map<string, Item>; onPin: (it: Item) => void; onBrowse: () => void }) {
  return (
    <div className={cx(card, "p-5")}>
      <p className="text-[13px] font-medium text-neutral-900">{isNew ? "No favourites yet" : "You removed all your favourites"}</p>
      <p className="mt-0.5 text-xs text-neutral-500">Star anything in TradeY to keep it here. These are popular on your desk:</p>
      <ul className="mt-4 space-y-2">
        {STARTERS.map((s) => {
          const it = byId.get(s.itemId);
          if (!it) return null;
          return (
            <li key={s.itemId} className="flex items-center gap-3">
              <TypeIcon type={it.type} area={it.area} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-neutral-900">{it.name}</div>
                <div className="truncate text-[11px] text-neutral-500">{s.why}</div>
              </div>
              <button type="button" className={cx("inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium text-neutral-700 ring-1 ring-neutral-900/10 transition hover:bg-neutral-900 hover:text-white", focus)} onClick={() => onPin(it)}>
                <Star className="h-3 w-3" />
                Pin
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={onBrowse} className={cx("group mt-4 inline-flex items-center gap-1 text-xs font-semibold text-neutral-900", focus)}>
        Browse everything
        <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
      </button>
    </div>
  );
}

function WhatsNew() {
  const items = [
    { title: "Algo wheel scorecards", body: "Rank algo providers on cost and fill, in Peer & counterparties." },
    { title: "Run any report for a past date", body: "Pick a day or a range from the Reports inbox." },
  ];
  return (
    <section aria-labelledby="whats-new">
      <h2 id="whats-new" className="mb-3 text-sm font-semibold tracking-tight text-neutral-900">
        New in TradeY
      </h2>
      <ul className="space-y-2">
        {items.map((it) => (
          <li key={it.title} className={cx(card, lift, "relative overflow-hidden p-4")}>
            <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-linear-to-b from-sky-400 to-indigo-500" />
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-sky-500/10 px-1.5 text-[10px] leading-4 font-semibold text-sky-700 uppercase">New</span>
              <span className="text-[13px] font-medium text-neutral-900">{it.title}</span>
            </div>
            <p className="mt-1 text-xs text-neutral-500">{it.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
