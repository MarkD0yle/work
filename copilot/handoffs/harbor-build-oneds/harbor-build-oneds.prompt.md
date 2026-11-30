---
mode: agent
description: Build Harbor (interoperable trading desktop shell, agent, workspaces, alerts and nine apps) from its spec, entirely in OneDS, with invented data and every feature working, one run at a time.
---

# Harbor → OneDS

You are building Harbor from a spec. The spec is `README.md` in this folder.

- Read **all** of `README.md` before you write any code.
- When this prompt and the spec disagree, the spec wins.

**What is free and what is not**
- **Data is yours to invent**: names, numbers, prices, funds, headlines, counts
  (subject to the minimums in README §6.3).
- **Functionality is not.** Build every screen, control, state, rule, timing,
  string in quotes, shortcut and interop flow the spec describes. Never stub,
  simplify or defer a described feature. If something blocks you, log it in
  `GAPS.md` and ask.
- **OneDS decides every visual.** The one exception is Partner News (README
  §10.8).

**Setup (once)**
1. Copy this whole `harbor-build-oneds/` folder into the target repo, for example at
   `copilot/handoffs/harbor-build-oneds/`.
2. Fill in README §0.2.

**How to run**
- Run **one** of the prompts below per session, in order.
- Do not start the next run until the previous PR is merged and its §13 rows
  pass.

---

## Run 0: plan (no code)

> Read README in full. Produce `HARBOR-ONEDS-PLAN.md` and nothing else.
>
> 1. **Target conventions.** Record the target repo's package manager, React and
>    TypeScript settings, lint rules, path aliases, and how a multi-package
>    workspace with one dev server per app fits.
> 2. **OneDS.** Record how OneDS is styled, its themes (dark?), density or size
>    variants, tokens, icon set, data table, charts, and whether it has a
>    docking layout.
> 3. **Token map.** Map every role in README §4.3 to a OneDS token:
>    - surfaces, text levels, borders, accent and focus;
>    - buy, sell, and the five status tones;
>    - the three severities and the eight channels (with the text colour on
>      each);
>    - tabular numerals, motion and focus ring.
>
>    Map by role, not by value.
> 4. **Component map.** Map every component in README §4.4 to a OneDS
>    component. Mark each `exact`, `compose` or `GAP`.
> 5. **Library choices.**
>    - Docking layout, grid, charts and tile grid, each with a reason.
>    - Answer README §16 items 1–6, or list them as questions.
> 6. **Order of work.** Confirm the run order in README §0.4.
>
> Start `GAPS.md` and `DECISIONS.md`. **Stop and wait for approval.**

## Run 1: scaffold, schemas, theming, shared UI

> Follow README §2, §4, §5.1–§5.3, §5.9, §5.10 and §7.0.
>
> 1. **Workspace.** Create every app and package in §4.1, each app with its own
>    dev port. Add one `dev` command that starts them all, and the gates
>    `typecheck`, `lint`, `test`, `e2e` and `build`.
> 2. **`packages/schemas`.** Write schemas and types for:
>    - user
>    - directory record (with `parseDirectory`)
>    - every context type and `validateContext`
>    - alert
>    - workspace file and `migrateWorkspace`
>    - the wire protocol types
>    - the eight user channels
>
>    Use the exact error messages in the spec.
> 3. **Theming.** Wire theme (dark default, light) and density (compact
>    default, comfortable) through OneDS, so a change applies live to a
>    document.
> 4. **`packages/ui`.** Build every component in §4.4 as a thin wrapper over
>    OneDS, with the formats and `parseAmount` from §5.10. Each wrapper needs
>    every state and keyboard support.
> 5. **Unit tests.**
>    - schemas, `parseAmount`, `amountInWords` and the formats;
>    - a contrast test (4.5:1 text, 3:1 UI) on the OneDS tokens Harbor uses;
>    - a colour-blind simulation test for buy and sell.
>
> Run §13 row 1 with an empty shell page and one empty iframe app. Finish with
> the §14 check.

## Run 2: the agent

> Follow README §5.4–§5.8.
>
> 1. **`packages/agent`.** Build the agent with no UI:
>    - user channels, broadcast, late-joiner replay
>    - app channels
>    - intents with 0, 1 or 2+ handlers, the session-scoped remembered choice,
>      and delivery queues with the 10 s timeout
>    - `open`
>    - identity and `getInfo`
>    - alert publishing with validation
>    - the host-only API
>    - `stats()`
> 2. **`WindowBridge`.** Check the origin on **every** message, drop and log
>    with the exact detail strings, then handshake.
> 3. **Direct transport.** Use `structuredClone` plus `queueMicrotask`.
> 4. **Interop log.** Append-only, frozen, exportable.
> 5. **`packages/agent-client`.**
>    - `connect()` (hello every 250 ms, a 10 s handshake timeout, opener
>      support for popouts, shortcut forwarding);
>    - `createClient()` (120 s request timeout);
>    - every method in §5.5, with register-first listeners.
> 6. **Probe.** Build the Interop Probe (§10.9) as an iframe app served on two
>    origins, and as the in-process Context Inspector.
> 7. **Minimal harness.** A temporary shell page that frames Probe A and Probe B,
>    hosts the Context Inspector, offers a channel select per panel, and shows a
>    bare resolver.
>
> Unit-test every rule. Coverage must be **≥ 90%** on `agent` and `schemas`.
> Run §13 rows 2–5 against the harness. **Stop and demo.**

## Run 3: mock data

> Follow README §6 in full.
>
> 1. Seeded RNG with forked streams per entity type, read from `?seed=` (default
>    `harbor`).
> 2. A dataset keyed by (seed, UTC date) that meets the minimums in §6.3, with
>    **invented** names and values.
> 3. Value-date rules.
> 4. The price engine as a pure function of (seed, pair, time).
> 5. LP quotes, slippage, and `estimateOrder` exactly as §6.5 gives it.
> 6. All five services with the simulated timings in §6.4.
> 7. Treasury helpers: `checkCashOrder`, `nextCutOff`, `upcomingCutOffs`,
>    `canDecide` and `conversionRate`.
> 8. A dataset fingerprint.
>
> Build the Mock Data dev widget (§9.4) and show the fingerprint in the probe.
> Pin the date in tests. Coverage must be ≥ 90% on `mock-data`. Run §13 row 6.

## Run 4: shell chrome, layout and panels

> Follow README §7.0–§7.5, §7.10 (status bar and interop log drawer), §7.12 and
> §7.13.
>
> 1. **Chrome.** The shell grid; the top bar (workspace switcher, menu items
>    present; their actions arrive in Run 5); the app rail; the status bar with
>    the live NY clock, MOCK badge, save status, channel legend and "Interop log".
> 2. **Panels.** The layout engine themed only with OneDS. The panel tab chrome
>    with ChannelPicker and the overflow menu in the **exact** order of §7.4.
> 3. **Panel states.** Every state in the §7.4 table, with its exact copy:
>    - the 8 s connect timeout;
>    - the per-panel error boundary;
>    - the disconnected banner;
>    - the dev state overrides.
> 4. **Layout behaviours.** Best free slot, popout window, lazy iframes with
>    `runsInBackground`, visibility signals, and the re-measure after a rebuild.
> 5. **Interop log drawer.** Its table, Simulate disconnect, the exports, and a
>    "Force a mismatch" button (wired in Run 8).
> 6. **Keyboard and audit.** F6 regions, Ctrl-Alt-arrow panel focus, the `?`
>    shortcuts dialog with the exact rows, shortcut forwarding from iframes, and
>    the shell audit trail.
>
> Replace the Run 2 harness with the real shell. Run §13 rows 3–5, 7 and 8.

## Run 5: workspaces

> Follow README §8 in full.
>
> 1. **Store.** `WorkspaceStore` on IndexedDB plus an in-memory backend.
> 2. **Templates.** The five role templates with their exact panels, channels,
>    placements and configs (directory apps not built yet show their loading or
>    "did not respond" state).
> 3. **Saving.** The 500 ms autosave, the save status strings, and ignoring
>    focus and resize.
> 4. **Fork and copy.** Fork on the first edit, with its toast. Save as,
>    Duplicate, New, Rename, Delete and Reset to default, with every rule in
>    §8.3.
> 5. **Export.** Export with the slug filename.
> 6. **Import.** Import with the preview dialog, a new id and kept panel ids.
> 7. **Migrations and quarantine.** Migrations with the exact errors,
>    quarantine, and the damaged-file export.
> 8. **Move to workspace.**
>
> Unit-test the store, migrations and fork rules. Run §13 rows 9–11.

## Run 6: directory, auth, entitlements, library, resolver

> Follow README §5.1, §5.2, §7.1, §7.3, §7.7 and §7.9.
>
> 1. **Directory.** `directory.json` with every record in the §5.2 table,
>    per-record validation, the runtime frame policy, and the hosted-directory
>    generator (§4.1).
> 2. **Auth.** `MockAuth` with the five users. The sign-in screen. The profile
>    menu user switcher (dev builds only) and sign out.
> 3. **Entitlements.** Applied everywhere in §5.1, including "No access" panels
>    in restored and imported workspaces.
> 4. **Rail.** Click focuses an existing panel; Shift-click opens a new one;
>    running dots.
> 5. **Widget Library.** A non-modal side sheet with:
>    - the four tabs, search and category filter;
>    - draggable cards and Add;
>    - tile placement into a tile group;
>    - Escape-anywhere close;
>    - its exact empty states and footer.
> 6. **Resolver.** The intent resolver dialog with "Remember my choice for this
>    intent", and the "Nothing can handle this" toast.
>
> Run §13 rows 12–14.

## Run 7: the core loop

> Follow README §1.1, §9.1, §9.2, §9.3 (Orders awaiting execution only), §10.0
> and §10.1–§10.4.
>
> 1. **`packages/app-kit`.** `mountApp`, `HarborApp` states, `useApp`, the
>    one-tick-late listener hooks, `useSession`, `realmServices`, and every shell
>    signal.
> 2. **Order Blotter.** Every column and filter, selection (by arrow key too) as
>    a broadcast, Enter or double-click to execute, filling on `harbor.fxTrade`,
>    and filter requests on the `harbor.orders` app channel.
> 3. **Tile group** and the **Orders awaiting execution** tile.
> 4. **Pre-Trade.** Every region and copy, the estimate within 300 ms, the
>    estimate broadcast, and Execute via RFQ or Algo carrying `execution`.
> 5. **FX Execution.** Every phase:
>    - the manual ticket with shorthand;
>    - the locked ticket;
>    - the RFQ table with streaming re-priced quotes, best highlighting,
>      countdown rings, Enter to accept, and Re-quote;
>    - the large-trade confirm with the amount in words and `?confirmOver=`;
>    - the three-slice algo;
>    - booking and broadcast;
>    - the Filled card and its intents;
>    - disconnect behaviour.
> 6. **Post-Trade.** Matching timings, the exception queue with the field diff,
>    Accept theirs, Resend and Escalate, the trades grid, the activity log,
>    settlement broadcasts, and the dev ForceMismatch handler (alerts arrive in
>    Run 8).
> 7. **TCA.** All four charts with text tables, worst ten, filters from
>    instrument and time-range context, the counterparty broadcast, and the
>    latest trade within 2 s.
>
> Run §13 row 15 (golden path steps 1–7).

## Run 8: alerts

> Follow README §7.2 (bell), §7.11 and §9.3 (Alerts tile).
>
> 1. **Alert centre.** Alerts with dedupe by key, the summary broadcast, the
>    bell, and the drawer (severity tabs, source filter, grouped sections, row
>    actions, Dismiss, bulk dismiss, export history, exact empty states, mark
>    seen on close).
> 2. **Toasts.** At most 3. Critical toasts persist and are evicted last.
>    Closing one does not dismiss the alert.
> 3. **Alert actions.** Raised as the signed-in user, and working with the
>    target app closed.
> 4. **Session scope.** Cleared on user switch.
> 5. **Live region.** Throttled, with "And N more".
> 6. **Post-Trade alerts.** Wire Post-Trade's critical alerts with the Resolve
>    action, and the "Force a mismatch" button.
> 7. **Alerts tile.**
>
> Run §13 rows 16–17 and golden path step 8.

## Run 9: breadth

> Follow README §7.8, §9.3 (remaining tiles), §9.4 and §10.5–§10.8.
>
> 1. **Cash.** Comparison capped at four, the deal ticket with the four policy
>    rules in order, "Placed this session", closes-in countdowns, PlaceCash.
> 2. **Payments.** App-local storage, the form, the 30 s FX rate lock with
>    direct, inverse or USD-cross rates, two-step approval, the segregation of
>    duties text, SendPayment.
> 3. **Research.** The reader, pair tags that broadcast, ViewNews.
> 4. **Partner News ("Wirefeed").** Agent client only, its own origin, its own
>    look, ignores the host theme. Log it in `GAPS.md` as intentional.
> 5. **Tiles.** Rates (per-frame flush), Unmatched trades, Day cost and Cut-offs.
> 6. **Command palette.** Every item group, entitlement filtering, the exact
>    fuzzy ranking, and the keyboard model.
> 7. **Component Gallery.**
>
> Run §13 rows 18–21 and golden path step 9.

## Run 10: hardening

> Follow README §11 and §13.
>
> 1. **Accessibility.** Run the axe scans on every surface listed in §11.2, in
>    both themes, and fix every violation. Measure 24px targets in both
>    densities. Check accessible names match visible text, and that scroll
>    regions are focusable.
> 2. **Performance.** Check the under-2 s start, 12 panels at ≥ 55 fps, and lazy
>    iframes.
> 3. **Resilience.** Leak cycles against `window.__harbor.stats()`, the
>    blanked-app test, and the corrupt-layout fallback.
> 4. **Audit.** Check the audit trail contents.
> 5. **Golden path.** Write the full golden path (§13.1, steps 1–12) as one
>    spec.
> 6. **Docs.** Write `docs/ARCHITECTURE.md`: how it fits, and the measured
>    results against §11.
>
> Run every §13 row, then the whole §14 check across the repo.

---

## Rules for every run

- **Build what the spec says, in the words it gives.** Don't add features it
  doesn't list. Don't drop features it does.
- **Invent data freely. Never invent behaviour.** Never use a real company,
  bank, fund or product name.
- **OneDS decides how it looks.** If OneDS has no match, compose one from OneDS
  parts and log it in `GAPS.md`. Never fall back to raw colours or hand-picked
  sizes.
- **Every cross-app data flow goes through the agent.** No shared globals and no
  imports between apps.
- **Every unprompted choice** goes in `DECISIONS.md`, with one line of reasoning.
- **Finish every run** with typecheck, lint, unit tests, end-to-end tests and
  build, and the per-run report in README §15.
