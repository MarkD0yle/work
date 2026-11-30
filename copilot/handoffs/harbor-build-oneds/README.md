# Handoff: Harbor → build in OneDS

> **The one rule: build every behaviour, invent the data, let OneDS decide the look.**
>
> Harbor is an interoperable desktop shell for institutional trading. It is one
> screen that hosts many separate apps, signs the user in once, and passes context
> between the apps so nobody types the same order twice.
>
> You are building it **new**, from this spec, in the target repo, using **only
> OneDS** for the look.
>
> - **Data is yours to make up.** Names, numbers, counts, prices, headlines and
>   funds can all be invented (§0.1).
> - **Functionality is not.** Every screen, control, state, rule, timing,
>   message, shortcut and interop flow in this spec must be built and must work.
>
> If you catch yourself writing "simplified", "stubbed", "TODO", "not in v1" or
> "coming soon" for something this spec describes, **stop**. That is a missing
> feature. Log it in `GAPS.md` and ask.

---

## 0. How to use this folder

```
harbor-build-oneds/
  README.md              ← this spec. Read all of it before writing code.
  harbor-build-oneds.prompt.md ← paste-ready Copilot prompts, one per run
```

This spec is self-contained.

### 0.1 Three kinds of thing. Treat them differently.

| Kind | What | What you do |
|---|---|---|
| **Data: invent it** | Every name, label of a record, number, price, count, date, headline, fund, bank, beneficiary, liquidity provider, research note and user's display name. | Make it up. Keep it plausible, deterministic from the seed (§6.1), and free of real company or product names. Keep every **field** and **shape** in §5 and §6 so the features work. |
| **Behaviour: build exactly** | Shell, workspaces, layout, agent, intents, channels, entitlements, alerts, palette, every app, every state, every rule, timing and formula, and every UI string in quotes. | Build what §5–§11 describe. Where the spec gives a rule as a formula or pseudo-code, follow it. Do not redesign it. |
| **Look: OneDS** | Colour, type, spacing, radius, borders, shadows, elevation, icons, motion and the styling of every control. | OneDS decides. §4.3 maps Harbor's design rules onto OneDS. |

"Make up data" never means "drop a feature".

- **Pairs.** You may use 8 currency pairs instead of 12. You must still have:
  - at least one pair with 3-decimal pricing;
  - at least one pair with T+1 spot;
  - at least one thinly traded pair, so the algo recommendation fires.
- **Funds.** You may invent your own money-market funds. At least one must be
  rated below the policy minimum, so the rating breach can be shown.

§6.3 lists the minimum quantities each feature needs.

### 0.2 Configuration (fill in before Run 0)

| Setting | Value |
|---|---|
| Design system | `OneDS` |
| OneDS docs / package | `<path, npm package or Storybook URL>` |
| Target location | `<e.g. ./harbor or apps/harbor>` |
| Package manager | `<pnpm / npm / yarn>`. Harbor is a multi-package workspace (§4.1). |
| Approved grid | `<OneDS data table, or an approved grid themed with OneDS tokens>` |
| Approved charts | `<OneDS charts, or an approved canvas chart library themed with OneDS tokens>` |
| Layout engine | `Dockview` (recommended, §4.2) or `<OneDS docking layout if one exists>` |
| Tile grid | `react-grid-layout` (recommended) or `<OneDS equivalent>` |
| Dev ports | Defaults in §4.1. Change them only if they clash. |

### 0.3 Precedence

1. §5 decides contracts: schemas, the protocol, the client API and the directory.
2. §6–§11 decide behaviour and the words people see. Any text in "quotes" is UI
   copy and must be used exactly. Text in `code` is an identifier.
3. OneDS decides everything visual.
4. When the spec is silent, pick the simplest option that keeps every listed
   behaviour. Log it in `DECISIONS.md` with one line of reasoning.

### 0.4 Order of work

Work runs one at a time. The prompts are in `harbor-build-oneds.prompt.md`. Do not
start a run until the previous run's PR is merged and its rows in the §13 test
matrix pass.

| Run | Scope |
|---|---|
| 0 | `HARBOR-ONEDS-PLAN.md`: map Harbor onto OneDS. No code. **Stop for approval.** |
| 1 | Workspace scaffold, schemas, OneDS theming hooks (theme and density), shared UI layer |
| 2 | Agent, agent client, both transports, interop log, security rules |
| 3 | Mock data: seeded generators, price stream, services |
| 4 | Shell chrome, layout, panel chrome, every panel state, popout, keyboard |
| 5 | Workspaces: store, autosave, templates, fork, import and export, migrations, quarantine |
| 6 | App Directory, mock auth, entitlements, rail, Widget Library, resolver |
| 7 | Core loop: Order Blotter, Pre-Trade, FX Execution, Post-Trade, TCA, Orders tile |
| 8 | Alerts: alert centre, bell, drawer, toasts, alerts tile, live region |
| 9 | Breadth: Cash, Payments, Research, Partner News, the other tiles, command palette, dev tools |
| 10 | Hardening: accessibility, performance, leaks, audit trail, full golden path |

**Stop after Run 2 and demo the agent.** If the agent is not solid, nothing
after it matters.

---

## 1. What Harbor is

One sentence: **a container that hosts many separate trading apps in one
screen, signs the user in once, and lets those apps share context so nobody
re-keys data.**

It is not a trading app. It is the shell around trading apps.

### 1.1 The core loop (what the demo must prove)

```
 MEASURE  ->  DECIDE  ->  EXECUTE  ->  SETTLE  ->  MEASURE again
 (TCA)       (Pre-Trade)  (RFQ/algo)   (Post-Trade) (TCA updates)
```

Every leg is a **separate app**. The shell passes context between them.

- Signed in as the Trader, the FX Trading workspace runs the whole loop without
  anyone typing an order twice:
  1. Click the **Orders awaiting execution** tile. The blotter filters to those orders.
  2. Select an order. **Pre-Trade** shows its expected cost, liquidity and a
     recommended method.
  3. Click **Execute via RFQ**. **FX Execution** opens with the ticket filled in
     and locked. Quotes stream from the suggested counterparties. Accept the best.
  4. **TCA** shows the new trade at once. **Post-Trade** shows it unmatched, then
     matched a few seconds later.
- **If a user has to type the same order twice, the build has failed.**

### 1.2 Vocabulary (use these terms exactly, in code and in the UI)

| Term | Meaning |
|---|---|
| **Shell** | The host page. It owns the chrome, layout, auth, agent and alerts. |
| **App** | A full application in a sandboxed iframe, with its own origin, route and bundle. |
| **Widget** | A small interactive panel, rendered in-process (for example the Order Blotter). |
| **Tile** | A glanceable, mostly read-only card that shows one number or one list. Tiles always live inside a tile group. |
| **Panel** | Any docked unit in the layout. It hosts one app, one widget or one tile group. |
| **Workspace** | A named, saved arrangement of panels, plus their channel links and per-panel config. |
| **Widget Library** | The catalogue of apps, widgets, tiles and workspaces. |
| **Agent** | The interop broker inside the shell. It is shaped like an FDC3 desktop agent. |
| **Context** | A typed data object shared between apps, for example an order. |
| **Channel** | A named bus. Panels on the same channel share context. |
| **Intent** | A verb that an app asks the agent to fulfil, for example "execute this order". |
| **App Directory** | A JSON registry that describes every app and what it can handle. |

---

## 2. Non-negotiables (check before opening every PR)

1. **Every feature in this spec is built.** Nothing is stubbed. Each panel
   renders every state in §7.4.
2. **Only OneDS for the look.** The only exception is Partner News (§10.8).
   Everywhere else this means:
   - no Tailwind;
   - no raw colours (`#`, `rgb(`, `hsl(`, palette names);
   - no hardcoded font sizes, spacing or radius;
   - no icon library other than OneDS's.
3. **All data is mock and seeded.** Same seed and same day give the same data in
   the shell and in every app. Never call an external service. Never use a real
   company, bank, fund or product name or logo.
4. **Every cross-app data flow goes through the agent.**
   - No shared globals.
   - No imports between apps.
   - No shared service state between iframes.
5. **A new app is one directory record plus the app itself.** If the shell needs
   editing to add an app, the architecture is wrong. Stop and ask.
6. **Security rules in §5.7 are enforced in the agent**, not only in the UI.
7. **Never colour alone.** Buy and sell, severity, status, channel and
   price-change direction always carry a text label, icon or letter as well as a
   colour.
8. **Keyboard complete.** Every action works without a mouse. Shell shortcuts
   work from inside apps (§7.13).
9. **TypeScript strict. No `any`.** Every context, workspace file and directory
   record is validated with a schema library (Zod recommended).
10. **Gates pass before a run closes:** typecheck, lint, unit tests, end-to-end
    tests and build.

---

## 3. Out of scope (do not build)

- Real trading, pricing, FIX, SWIFT, CLS or bank connectivity.
- A real identity provider. Auth is mocked behind an interface (§7.1).
- A native desktop container (Electron or similar). Harbor is web only.
- Layouts narrower than 1024px. The shell has `min-width: 1024px`.
- Multi-tenant admin, billing and onboarding.
- Full FDC3 conformance. Harbor is FDC3-*shaped* (§5.5): it uses FDC3 3.0
  method names over its own wire protocol.
- Persisting resolver "remember my choice" across sessions. It is per session by
  design.
- A server. There is no backend. Each app builds its own data from the seed.

---

## 4. Architecture and stack

### 4.1 Packages and apps

Harbor is a workspace of separately built packages and apps. Keep this split,
because the separate origins are what the security model tests.

```
apps/shell          host page: chrome, layout, workspaces, agent bootstrap, alert centre
apps/pretrade       Pre-Trade: expected cost, liquidity, recommended method
apps/fx-exec        FX Execution: RFQ and algo execution
apps/post-trade     Post-Trade: matching, exception queue, activity log
apps/tca            TCA: transaction cost analysis
apps/cash           Cash: money-market fund portal with a policy check
apps/payments       Payments: cross-border payments, rate lock, two-step approval
apps/research       Research: research reader tagged by pair
apps/partner-news   "Wirefeed": plays a third-party app, own look, agent client only
apps/probe          Interop Probe dev tool, served on two origins (Probe A and Probe B)
packages/agent         the interop broker, iframe bridge, interop log (no UI)
packages/agent-client  FDC3-shaped client that apps and widgets use
packages/app-kit       bootstrap shared by every first-party app (§10.0)
packages/schemas       schemas and types: contexts, directory, workspace file, wire protocol, alert, user
packages/mock-data     seeded generators, price stream, mock services
packages/ui            shared Harbor components composed from OneDS (§4.3)
packages/widgets       in-process widgets and tiles
e2e                    end-to-end specs
```

Default dev ports. Each app runs on its own port, so each has its own origin:

| Port | App |
|---|---|
| 5180 | Shell |
| 5176 | Pre-Trade |
| 5177 | FX Execution |
| 5178 | Post-Trade |
| 5179 | TCA |
| 5182 | Cash |
| 5183 | Payments |
| 5184 | Research |
| 5175 | Partner News |
| 5174, 5181 | Interop Probe A and B |

One command (`dev`) starts every server.

**Hosted build.** Every app is also served from one host under `/harbor/<app>/`.
The hosted directory uses relative URLs and `allowedOrigins: "self"`, which the
shell resolves against the page origin. Generate the hosted directory from the
dev directory, so there is one source of truth. The shell reads `directory.json`
and `popout.html` relative to its own base path.

### 4.2 Libraries

| Need | Use |
|---|---|
| Framework | React 19 and TypeScript strict, one build entry per app |
| Layout engine | Dockview: tabs, splits, floating groups, popout windows and JSON serialisation. Theme it **only** with OneDS tokens. If OneDS ships a docking layout with all of those features, use it instead and log the choice. |
| Tile grid | react-grid-layout, or a OneDS equivalent with drag handles and saved positions |
| Data grids | The approved grid from §0.2. It needs single-row selection, arrow-key focus that selects, Enter or double-click to activate, sortable and resizable columns, an empty text and re-applying a selection by id. |
| Charts | The approved charts from §0.2. They must read OneDS tokens at draw time and redraw when the theme or density changes. |
| Shell state | Zustand (recommended). Apps own their own state. |
| Schemas | Zod |
| Tests | Vitest (unit) and Playwright (end to end), plus axe for accessibility |
| Workspace persistence | IndexedDB, behind an async interface (§8.6) |

### 4.3 Harbor's design rules mapped onto OneDS

OneDS decides the values. Harbor decides the **roles** and **behaviour** below.
Map each one in `HARBOR-ONEDS-PLAN.md`.

| Harbor needs | Rule |
|---|---|
| Themes | Dark (default) and light. Switching is live in the shell **and inside every iframe app**. Use OneDS theming. If OneDS has no dark theme, log a GAP and ask. |
| Density | Compact (default) and comfortable. These change control height, grid row height, panel header height, menu item height and card padding. Map them to OneDS density or size variants. |
| Tabular numerals | Every number uses tabular figures, right-aligned in tables, with thousand separators and fixed decimals per pair. |
| Buy and sell | Two distinct colours that stay distinct under protanopia, deuteranopia and tritanopia (teal and orange work; green and red do not). Always pair them with the text "BUY" or "SELL". Green and red stay reserved for positive and critical state. |
| Status tones | Five tones: neutral, info, positive, warning, critical. Each has its own icon or glyph as well as a colour. |
| Severity | Critical, warning and info. Each has its own icon (octagon, triangle and circle, or the OneDS equivalents) and its text label. |
| Channel colours | Eight channels: Red R, Orange O, Yellow Y, Green G, Cyan C, Blue B, Magenta M, Purple P. Each shows a coloured square **with its letter**. The text colour on each channel colour must reach 4.5:1 contrast. If OneDS has no categorical palette of eight, add eight channel tokens **in the OneDS token layer** (not in components) and log it. |
| Price display | The two pip digits are shown larger than the rest of the price. A price flashes up or down on change for 300ms. |
| Motion | 120–200ms, ease-out. All motion is off under `prefers-reduced-motion`. |
| Focus | A 2px focus ring that is always visible and never removed. |
| Targets | Every control is at least 24×24px, in both densities. |
| Contrast | 4.5:1 for text and 3:1 for UI, in both themes. |
| Radius | OneDS decides. |

### 4.4 Shared components (`packages/ui`)

Build each one as a thin Harbor wrapper over OneDS. Use a OneDS component
directly where one exists. Each wrapper has typed props, every state, keyboard
support, and an entry in the Component Gallery (§9.4).

**Controls**
- Button (primary, secondary, ghost, danger, with icon)
- IconButton
- Input (label, hidden label, error)
- NumberInput with amount shorthand (§5.10)
- Select
- Combobox
- Checkbox
- RadioGroup
- Switch
- Tabs (with counts)
- Tooltip
- Popover
- Menu (checked items, disabled items, danger items, separators, header)

**Overlays and feedback**
- Dialog: modal, focus trapped, Escape closes
- Drawer
- Toast and ToastViewport (§7.11)
- Badge (neutral, accent, warning, critical, positive)
- StatusPill (icon plus text)
- Skeleton
- EmptyState
- ErrorState (with Reload)
- Kbd

**Data**
- DataGrid wrapper
- PriceCell
- AmountCell
- SideLabel
- Sparkline
- KeyValueList
- Ticket (title, badge, body, actions)
- Countdown ring (§10.2)

**Shell**
- ChannelDot
- ChannelPicker
- AppGlyph (two-letter fallback icon)

---

## 5. Contracts

These are fixed. The shapes are functionality. Only the values inside them are
yours to invent.

### 5.1 Users and entitlements

There are five mock users, one per role. Invent the display names. Keep the ids
and roles.

| id | Role | App entitlements | Intent entitlements | Default workspace |
|---|---|---|---|---|
| `u-trader` | Trader | dev.tools, app.blotter, app.tiles, app.pretrade, app.fx-exec, app.post-trade, app.tca, app.research, app.partner-news | `*` | FX Trading |
| `u-pm` | Portfolio Manager | dev.tools, app.blotter, app.tiles, app.pretrade, app.tca, app.cash, app.research, app.partner-news | harbor.AnalyseOrder, ViewAnalysis, ViewNews, harbor.PlaceCash | Overview |
| `u-ops` | Operations | dev.tools, app.tiles, app.post-trade, app.tca, app.payments, app.research, app.partner-news | harbor.ViewSettlement, ViewAnalysis, ViewNews, harbor.SendPayment, harbor.dev.ForceMismatch | Post-Trade |
| `u-treasury` | Treasury | dev.tools, app.tiles, app.cash, app.payments, app.research | harbor.PlaceCash, harbor.SendPayment, ViewNews | Cash & Payments |
| `u-admin` | Admin | every entitlement above | `*` | Admin |

```ts
interface UserInfo {
  id: string;
  displayName: string;
  role: 'Trader' | 'Portfolio Manager' | 'Operations' | 'Treasury' | 'Admin';
  entitlements: { apps: string[]; intents: string[] };   // apps holds entitlement keys, not appIds
}
canLaunch(user, record) = user.entitlements.apps.includes(record.requiredEntitlement)
canRaise(user, intent)  = user.entitlements.intents.includes('*') || ...includes(intent)
```

- An app the user cannot launch **never appears** in:
  - the rail;
  - the Widget Library;
  - the command palette;
  - the intent resolver.
- A restored or imported workspace shows a **No access** panel in that app's
  slot, and creates no iframe.
- The agent enforces the same rules on `open` and `raiseIntent` (§5.7).

### 5.2 App Directory

The directory is static JSON served by the shell at `directory.json`, shaped
`{ "applications": [ ... ] }`. It follows the FDC3 App Directory record shape,
plus Harbor extensions.

```ts
interface DirectoryRecord {
  appId: string;                 // ^[a-z0-9][a-z0-9-]*$
  title: string;
  description: string;           // default ''
  publisher: 'First-party' | 'Partner' | 'In-house';
  category: string;
  type: 'web';
  details: { url: string };      // widgets and tiles use 'widget:<appId>'
  icons: { src: string }[];      // default []
  interop: {
    intents: { listensFor: Record<string, { displayName?: string; contexts: string[] }> };
    userChannels: { broadcasts: string[]; listensFor: string[] };
  };
  // Harbor extensions
  kind: 'app' | 'widget' | 'tile';
  allowedOrigins: string[];      // required and non-empty for kind 'app'; "self" allowed when hosted
  requiredEntitlement: string;
  defaultSize?: { width: number; height: number };
  runsInBackground: boolean;     // default false
  glyph?: string;                // max 2 chars; fallback = first two letters of title, upper case
}
```

**Loading rules**
- Validate each record on its own. A bad record is skipped with a console
  warning that names it, and the rest still load.
- Reject duplicate appIds.
- Reject a `kind: 'app'` record that has no `allowedOrigins`.
- If the fetch fails, the shell runs with an empty directory and shows "The App
  Directory could not be loaded (<error>)."
- The directory is loaded **once** per page.

**Records.** Invent the descriptions or reuse these. Keep every appId, kind,
entitlement and intent.

| appId | Title | kind | publisher | category | requiredEntitlement | glyph | Intents handled (→ context types) | runsInBackground |
|---|---|---|---|---|---|---|---|---|
| order-blotter | Order Blotter | widget | First-party | Trading | app.blotter | OB | (none) | |
| tile-group | Tiles | widget | First-party | Monitoring | app.tiles | TL | (none) | |
| tile-orders-awaiting | Orders awaiting execution | tile | First-party | Trading | app.blotter | OA | (none) | |
| tile-alerts | Alerts | tile | First-party | Monitoring | app.tiles | AL | (none) | |
| tile-rates | Rates | tile | First-party | Trading | app.tiles | RT | (none) | |
| tile-unmatched | Unmatched trades | tile | First-party | Operations | app.post-trade | UM | (none) | |
| tile-day-cost | Day cost | tile | First-party | Analytics | app.tca | DC | (none) | |
| tile-cutoffs | Cut-offs | tile | First-party | Treasury | app.cash | CO | (none) | |
| context-inspector | Context Inspector | widget | First-party | Developer | dev.tools | CI | (none) | |
| mock-data | Mock Data | widget | First-party | Developer | dev.tools | MD | (none) | |
| ui-gallery | Component Gallery | widget | First-party | Developer | dev.tools | UI | (none) | |
| pretrade | Pre-Trade | app | First-party | Trading | app.pretrade | PT | harbor.AnalyseOrder "Analyse order" → harbor.fxOrder | no |
| fx-exec | FX Execution | app | First-party | Trading | app.fx-exec | FX | harbor.ExecuteOrder "Execute order" → harbor.fxOrder | no |
| post-trade | Post-Trade | app | First-party | Operations | app.post-trade | ST | harbor.ViewSettlement "View settlement" → harbor.fxTrade; harbor.dev.ForceMismatch "Force a mismatch (dev)" → harbor.devCommand | **yes** |
| tca | TCA | app | First-party | Analytics | app.tca | TC | ViewAnalysis "View analysis" → harbor.fxTrade, fdc3.instrument | **yes** |
| cash | Cash | app | First-party | Treasury | app.cash | CA | harbor.PlaceCash "Place cash" → fdc3.portfolio | no |
| payments | Payments | app | First-party | Treasury | app.payments | PY | harbor.SendPayment "Send payment" → fdc3.organization | no |
| research | Research | app | First-party | Research | app.research | RS | ViewNews "View news" → fdc3.instrument | no |
| partner-news | Partner News | app | **Partner** | Research | app.partner-news | PN | ViewNews "View news" → fdc3.instrument | no |
| probe-a | Interop Probe A | app | First-party | Developer | dev.tools | A· | (none) | no |
| probe-b | Interop Probe B | app | First-party | Developer | dev.tools | B· | (none) | no |

User channels declared by records:
- `order-blotter` broadcasts `harbor.fxOrder` and listens for `harbor.fxTrade`.
- `context-inspector` broadcasts and listens for `harbor.fxOrder` and `fdc3.instrument`.

Research and Partner News both handle `ViewNews`. **This pair is what proves the
intent resolver.**

**Hard acceptance test.** Adding one record to `directory.json`, and deploying
the app it points to, makes the app appear in the rail and the library, open in a
panel and receive intents. **No shell code changes.**

### 5.3 Context types

Each context has the base shape `{ type: string; id?: Record<string, unknown>; name?: string }`
and passes through extra fields.

**Validation**
- Known types are validated against their full schema.
- An unknown type in the `harbor.*` namespace is **rejected** ("unknown Harbor
  context type …").
- An unknown type in any other namespace only needs a valid `type`.

```ts
type Side = 'BUY' | 'SELL';
type OrderStatus = 'NEW' | 'WORKING' | 'PARTIAL' | 'FILLED' | 'CANCELLED';

interface FxOrderContext {
  type: 'harbor.fxOrder';
  id: { orderId: string };
  pair: string;                 // six capital letters, e.g. 'EURUSD'
  side: Side;                   // of the base currency
  dealtCurrency: string;        // three capital letters
  amount: number;               // > 0, in dealt currency
  tenor: 'SPOT' | 'TOM' | '1W' | '1M' | '3M' | 'BROKEN';
  valueDate: string;            // YYYY-MM-DD
  account: string;              // fund code
  status: OrderStatus;
  benchmark?: 'ARRIVAL' | 'WMR_4PM' | 'TWAP';
  execution?: { method: 'RFQ' | 'ALGO'; estimate?: PreTradeEstimateContext };  // set by Pre-Trade when it executes
}

interface FxTradeContext {
  type: 'harbor.fxTrade';
  id: { tradeId: string; orderId: string };
  pair: string; side: Side; amount: number; rate: number;
  counterparty: string;         // LP id
  method: 'RFQ' | 'RFS' | 'ALGO';
  executedAt: string;           // ISO datetime
  valueDate: string; account: string;
  arrivalMid: number;           // mid when the order reached the desk
}

interface PreTradeEstimateContext {
  type: 'harbor.preTradeEstimate';
  id: { orderId: string };
  expectedCostBps: number;
  recommendedMethod: 'RFQ' | 'ALGO';
  suggestedCounterparties: string[];    // LP ids
  liquidityScore: 1 | 2 | 3 | 4 | 5;
}

interface SettlementContext {
  type: 'harbor.settlement';
  id: { tradeId: string };
  matchStatus: 'UNMATCHED' | 'MATCHED' | 'MISMATCHED' | 'CONFIRMED' | 'SETTLED' | 'FAILED';
  exceptionReason?: string;
}

interface OrderFilterContext {          // sent on the 'harbor.orders' app channel
  type: 'harbor.orderFilter';
  name?: string; statuses?: OrderStatus[]; pair?: string;
}

interface DevCommandContext {           // dev builds only
  type: 'harbor.devCommand';
  command: 'forceMismatch'; tradeId?: string;
}
```

Standard FDC3 types are passed through, and only the fields Harbor reads are
checked:

| Type | Fields Harbor reads |
|---|---|
| `fdc3.instrument` | `id: { ticker: 'EURUSD' }`, `name?` |
| `fdc3.portfolio` | `id?`, `name?`, `positions: unknown[]` |
| `fdc3.organization` | `id` record, `name?` |
| `fdc3.timeRange` | `startTime?` and `endTime?` (datetimes). At least one is required. |

The Order Blotter strips desk-only fields (`createdAt`, `arrivalMid`,
`traderId`) before it broadcasts an order.

### 5.4 Intents

| Intent | Context | Handled by | Raised from |
|---|---|---|---|
| `harbor.AnalyseOrder` | harbor.fxOrder | pretrade | Blotter Analyse, palette, probe |
| `harbor.ExecuteOrder` | harbor.fxOrder | fx-exec | Blotter Execute or Enter, Pre-Trade, palette, probe |
| `ViewAnalysis` | harbor.fxTrade, fdc3.instrument | tca | FX Execution "View analysis", palette |
| `harbor.ViewSettlement` | harbor.fxTrade | post-trade | FX Execution "View settlement", alert "Resolve" |
| `ViewNews` | fdc3.instrument | research, partner-news | palette, probe |
| `harbor.PlaceCash` | fdc3.portfolio | cash | palette |
| `harbor.SendPayment` | fdc3.organization | payments | palette |
| `harbor.dev.ForceMismatch` | harbor.devCommand | post-trade | Interop log "Force a mismatch" (dev builds) |
| `harbor.NoSuchIntent` | any | nobody | probe "Raise unhandled intent" (test) |

### 5.5 Agent client API (`packages/agent-client`)

The method names follow the FDC3 3.0 `DesktopAgent`. **One API, two transports:**
- iframe apps call `connect()`;
- in-process widgets and tiles call `createClient(directTransport)`.

```ts
connect(options?: { timeoutMs?: number }): Promise<HarborClient>
createClient(transport: ClientTransport, options?: { requestTimeoutMs?: number }): HarborClient
class HarborError extends Error { code: string }
```

**`connect()`**
1. If `window.parent === window`, reject with `AgentNotFound` "This app is not
   hosted in a Harbor shell".
2. Post `{protocol:'harbor/1', kind:'hello'}` to the parent with target `'*'`.
   Post it at once, then every **250 ms**.
3. Give up after `timeoutMs`, default **10 000 ms**, with `AgentNotFound` "The
   shell did not answer".
4. Accept replies only from `window.parent`, or from `parent.opener` (a
   popped-out panel).
5. On `handshake`, record the shell origin. From then on, post only to that
   origin and accept only from it.
6. Apply the appearance (theme and density) from the handshake to the app's
   document. Re-apply it on every appearance event.
7. Install a keydown listener that forwards shell shortcuts (§7.13) with
   `preventDefault()`.

**`createClient()`**
- The default request timeout is **120 000 ms**, because intents can wait on the
  resolver. A timeout rejects with `Timeout` "<method> timed out".
- After `close()`, every request rejects with `Disconnected`.

**FDC3-shaped methods**

| Method | Rule |
|---|---|
| `getInfo()` | Returns `{fdc3Version:'3.0', provider:'Harbor', providerVersion, optionalFeatures:{OriginatingAppMetadata:true, UserChannelMembershipAPIs:true}, appMetadata:{appId, instanceId, title, listensFor}}`. |
| `getUserInfo()` | Returns `UserInfo`. Apps never see or store credentials. |
| `getUserChannels()` | The eight user channels. |
| `getCurrentChannel()` | Returns `channelId` or `null`. |
| `joinUserChannel(id)` | Unknown id → `NoChannelFound`. Replays stored context to this app's listeners. Tells the host so the panel record is updated. |
| `leaveCurrentChannel()` | |
| `broadcast(context)` | Sends on the current user channel. **A no-op if the app is on no channel.** Validates the context first. |
| `addContextListener(type \| null, handler)` | The handler is registered locally **before** the request is sent, because the agent may replay before it replies. It is removed if the request fails. |
| `addIntentListener(intent, handler)` | Same register-first rule. |
| `findIntent(intent, context?)` | Returns `{intent:{name}, apps:[{appId,title}]}`, filtered by `canLaunch`. None → `NoAppsFound`. |
| `raiseIntent(intent, context, app?)` | Returns `{source:{appId,instanceId}, intent}`. |
| `open(app, context?)` | Returns `AppIdentifier`. Focuses an existing instance rather than creating one. |
| `getOrCreateChannel(id)` | Returns an app channel with its own `broadcast` and `addContextListener`. A user-channel id → `AccessDenied` "That id belongs to a user channel". An empty id → `MalformedMessage`. |

**Harbor extras**

| Method | Rule |
|---|---|
| `onChannelChanged(cb)` | The shell or the app changed this panel's channel. |
| `publishAlert(alert)` | Returns the alert id (§7.11). |
| `getAlertSummary()` | Returns `{critical, warning, info}` open counts. |
| `onAlertSummaryChanged(cb)` | |
| `showAlerts(severity?)` | Opens the shell's alert drawer, optionally filtered. |
| `shortcut(name)` | Forwards a shell shortcut. |
| `getConnection()` | The mock market connection state. |
| `onConnectionChanged(cb)` | |
| `onVisibilityChanged(cb)` | The panel was shown or hidden. |
| `onAppearanceChanged(cb)` | |
| `close()` | |

All `on*` methods return a synchronous unsubscribe function.

**Error codes**
- `NoAppsFound`
- `AppNotFound`
- `UserCancelledResolution`
- `IntentDeliveryFailed`
- `MalformedContext`
- `NoChannelFound`
- `AccessDenied`
- `MalformedMessage`
- `AgentNotFound`
- `Timeout`
- `Disconnected`

### 5.6 Wire protocol (`harbor/1`)

Every message carries `protocol: 'harbor/1'` and a `kind`.

| kind | Direction | Shape |
|---|---|---|
| `hello` | app → shell | `{}` |
| `handshake` | shell → app | `{appId, instanceId, appearance:{theme, density}}` |
| `request` | app → shell | `{id, method, params}` |
| `response` | shell → app | `{id, ok, result?, error?, message?}` |
| `event` | shell → app | `{event, ...}`, where `event` is one of `context {listenerId, context, source?}`, `intent {listenerId, intent, context, source?}`, `channelChanged {channelId}`, `appearance {appearance}`, `connection {connected}`, `visibility {visible}`, `alertSummary {summary}` |

The request methods are the client methods in §5.5. Listener ids are chosen by
the client.

- **iframes** use plain `postMessage`, not a `MessagePort`, so that the origin is
  checked on **every** message.
- **In-process widgets** use a direct transport pair. Every message is
  `structuredClone`d and delivered on `queueMicrotask`.

### 5.7 Agent rules (`packages/agent`)

The agent is plain TypeScript with no UI. The host gives it hooks:
- `getUser`
- `getAppearance`
- `isConnected`
- `publishAlert`
- `getAlertSummary`
- `showAlerts`
- `onShortcut`
- `ensureInstance(appId, {newInstance})`, which focuses a running instance or opens one
- `resolveIntent({intent, context, candidates})`, which returns `{appId, remember}` or `null`
- `onNoHandler`
- `onChannelChanged`

**User channels.** There are eight fixed channels, `fdc3.channel.1` to
`fdc3.channel.8`: Red, Orange, Yellow, Green, Cyan, Blue, Magenta and Purple. A
panel is on one channel or none.

**Broadcast**
1. Validate the context.
2. Store the latest context **of each type** for each channel.
3. Deliver it to every *other* instance on that channel whose listener type is
   `null` or matches. Never echo it to the sender.

App-channel broadcasts reach only listeners registered on that app channel.

**Late joiner.** When a listener is added, or an instance joins a channel, the
agent replays that channel's stored contexts, in order, filtered by type. It
excludes contexts the instance sent itself.

**raiseIntent**
1. **Entitlement first.** If the user cannot raise the intent, log `denied`
   ("<name> is not entitled to raise <intent>") and throw `AccessDenied`. No
   resolver is shown.
2. Validate the context.
3. **Candidates** are directory records whose `listensFor[intent].contexts`
   includes the context type, filtered by `canLaunch`. If an app was named,
   filter to that app.
4. **0 candidates:** log `error` "no handler", call `onNoHandler` (the shell
   shows the toast "Nothing can handle this"), and throw `NoAppsFound`.
5. **2 or more candidates:** use the remembered choice for `<userId>:<intent>` if
   it is still a candidate. Otherwise show the resolver. Cancel →
   `UserCancelledResolution`. "Remember" stores the choice for the session.
6. **Target:** a live instance of the chosen app if one exists. Otherwise the
   agent opens one.
7. **Deliver:** if the instance already listens for the intent, deliver it now.
   Otherwise queue it until the app adds the listener.
   - After **10 s** (the delivery timeout), drop it, log `error` "target never
     listened", and reject with `IntentDeliveryFailed` "The app did not accept
     <intent> in time".
   - Log `intent`.

**open**
1. A missing app → `AppNotFound`. An unentitled app → `AccessDenied`. Both are
   logged.
2. Validate the context.
3. Ensure an instance.
4. Queue the context for that instance's first matching user-channel listener.
   Drop it after 10 s.

**Security, all enforced in the agent**
- **Origin on every message.** A message from an iframe is accepted only if:
  - it comes from that panel's own window;
  - its origin is in the app's `allowedOrigins`;
  - its origin has not changed since the handshake.

  Anything else is **dropped and logged** as `dropped`, with one of these
  details: "app is not in the directory", "origin is not in allowedOrigins",
  "request before handshake", "origin changed since handshake", "unexpected
  message kind". Messages from unknown windows (extensions, devtools) are
  ignored silently.
- **Frame policy.** The shell injects a CSP meta tag
  `frame-src <union of allowedOrigins>` (or `'none'`), built from the directory
  at runtime. An origin that no record names cannot be framed at all.
- **Sandbox.** Iframes get `sandbox="allow-scripts allow-same-origin allow-forms"`
  and nothing more.
- **Entitlements** are checked in the agent on `open` and `raiseIntent`.
- **Context validation** happens before any routing.

**Cleanup.** Queued intents and contexts are dropped after the delivery timeout,
and empty queues are removed. `stats()` returns
`{instances, contextListeners, intentListeners, pendingIntents, pendingContexts}`
for leak tests. Dev builds expose `window.__harbor.stats()`.

**Host-only API**
- `registerInstance`
- `unregisterInstance`
- `setInstanceChannel` (from panel chrome)
- `setInstanceVisible`
- `broadcastAppearance`
- `broadcastConnection`
- `broadcastAlertSummary`
- `raiseIntentFromHost(intent, ctx)`: the source is `shell#shell`. The command
  palette and alert actions use it.

### 5.8 Interop log

The log is append-only and in memory. Entries are frozen. It is exportable as
JSON.

```ts
interface InteropLogEntry {
  seq: number;                  // 1-based
  time: string;                 // ISO
  kind: 'broadcast' | 'intent' | 'open' | 'channel' | 'alert' | 'dropped' | 'denied' | 'error';
  from: string;                 // 'appId#instanceId', or an origin
  to: string;                   // channel id, 'appId#instanceId', 'alerts' or '-'
  type: string;                 // context type, intent name, 'join'/'leave', severity, message kind
  id: string;                   // business id: the first value of context.id, or ''
  detail?: string;
  userId?: string;
}
```

Every broadcast, intent, open, channel join and leave, alert, dropped message,
denial and error is logged.

### 5.9 Workspace file (versioned)

```ts
interface WorkspaceFile {
  schemaVersion: 1;
  id: string;                   // uuid
  name: string;                 // 1–80 chars
  ownerId: string;
  templateOf?: string;          // role template id, if forked
  updatedAt: string;            // ISO
  layout: unknown;              // the layout engine's serialised layout, or null; opaque
  panels: PanelRecord[];        // panelIds unique
}
interface PanelRecord {
  panelId: string;              // matches ids inside `layout`
  kind: 'app' | 'widget' | 'tileGroup';
  appId: string;
  channelId: string | null;
  config: Record<string, unknown>;   // per-placement settings (e.g. tiles, tile layout, rate pairs)
  state?: Record<string, unknown>;   // app-supplied restorable state
}
```

**`migrateWorkspace(raw)`** checks the file and gives these exact errors:
- Not an object: "Not a workspace file: expected a JSON object."
- No integer `schemaVersion`: "Not a workspace file: schemaVersion is missing."
- Version too new or below 1: "Workspace schema version N is not supported (this
  build reads up to version 1)."
- A step is missing from the migration table: "No migration from workspace
  schema version N."
- The final schema check fails: "Invalid workspace file: <issues>".

Unknown versions are **never** loaded silently.

### 5.10 Formats and parsing (shared, `packages/ui`)

**Amounts**
- `formatAmount`: en-US grouping, at most 2 decimals.
- `formatCompact`: k, m or bn, for example "25m EUR".
- `formatBps`: a "+" sign for positive values, 2 decimals.
- `formatAge`: for example "45s", "12m", "3h 05m", "2d".

**`parseAmount`** (NumberInput)
- Accepts `25m`, `500k`, `1.5b`, `1.5bn`, `25mm` and `2,500,000`, in any case.
  Suffixes: k = 1e3, m and mm = 1e6, b and bn = 1e9.
- The value must be positive. It is rounded to 2 decimals.
- Placeholder "e.g. 25m".
- On blur, a valid value is reformatted with grouping.
- An invalid value, once touched, shows "Enter an amount such as 25m, 500k or
  1.5b."

**`amountInWords`**: for example "seventy-five million EUR". Hundreds use "and",
tens are hyphenated, and the scales are billion, million and thousand.

**Prices**
- 5 decimals, or 3 decimals for JPY-style pairs.
- The pip digits (the 3rd and 2nd from last) are shown larger.
- An empty value shows "–".

**Times**
- Times shown to people use the en-GB 24-hour format.
- The status bar clock is New York time.

---

## 6. Mock data

### 6.1 Determinism (functionality, keep exactly)

- **Seed.** Every generator is seeded. The seed comes from `?seed=` in the
  address bar (trimmed, at most 64 characters). The default is `harbor`.
  `Math.random` is never used.
- **Shell to apps.** The shell passes its `?seed=` on to every iframe app URL.
- **Same data everywhere.** The dataset depends on `(seed, UTC date)`. The same
  seed on the same UTC day gives identical data in the shell and in every app,
  and the data rolls forward at midnight UTC. Tests pin the date.
- **Independent streams.** Each entity type uses its own forked random stream, so
  changing one generator never changes another's data.
- **Prices are a pure function of (seed, pair, time).** Each pair's ticks for a
  UTC day are a fixed seeded sequence, replayed up to "now". This is what makes
  separate iframes show the same price at the same moment.
- **Fingerprint.** A short hex hash of the whole dataset (8 hex characters) is
  shown by the Mock Data widget and the Interop Probe. Equal fingerprints mean
  identical data.
- **No shared backend.** Each iframe app builds its own copy of the services from
  the seed.
  - Live changes, such as a fill or a status change, travel **only as context
    through the agent**.
  - In-process widgets and tiles share one services instance in the shell.
  - A reload forgets trades made in the session. That is expected.
  - **Payments** are the one exception (§10.6).

### 6.2 Services (keep these interfaces; all async, so a backend can replace them)

```ts
interface MockServices {
  dataset; prices: PriceStream;
  orders: OrderService; quotes: QuoteService; trades: TradeService;
  settlement: SettlementService; tca: TcaService; dispose(): void;
}
```

**`PriceStream`**
- `latest(pair)` and `quotes(pair)`.
- `subscribe(pairs, listener) → unsubscribe`. A pair's timer stops when it has
  no listeners.
- `setConnected(bool)`: pauses delivery, while prices keep moving underneath.
- `setSuspended(bool)`: for hidden panels.
- `stop()`.

**`OrderService`**: `list`, `get(id)`, `setStatus(id, status)`, `subscribe`.

**`QuoteService`**: `requestQuotes({orderId, pair, lpIds}, onUpdate) → { quotes(), cancel() }`.
Quote statuses are `PENDING | QUOTED | DECLINED | EXPIRED`.

**`TradeService`**
- `list`, `get` and `subscribe`.
- `execute({order, lpId, rate, method, arrivalMid?})` creates the next trade id
  with status UNMATCHED, sets the order to FILLED and starts matching.
- `record(trade)` adds a trade made elsewhere and ignores duplicates. If the
  trade is UNMATCHED, it starts matching.

**`SettlementService`**
- `status(id)`.
- `exceptions() → MismatchDetail[]`.
- `acceptTheirs(id, user)`, `resend(id, user)`, `escalate(id, user)` and
  `forceMismatch(id)`.
- `activity()`, which is append-only.
- `subscribe(event: {tradeId, status, exceptionReason?})`.

**`TcaService`**
- `slippageBps(trade)`.
- `series(filter)`.
- `byCounterparty(filter)`, `byMethod(filter)` and `byHour(filter)`, each
  returning `{key, trades, avgBps}`, notional-weighted.
- `worst(n, filter)`.
- `dayCost() → {todayBps | null, todayTrades, thirtyDayBps}`. The 30-day figure
  covers the 30 days before today.

### 6.3 Entities (invent values; keep fields; meet the minimums)

| Entity | Default count | Minimum | Fields that features rely on |
|---|---|---|---|
| Currency pairs | 12 | 8 | `pair`, reference mid, liquidity weight (1–10), decimals (5, or 3 for JPY-style), pip size, `spotLag` (2, or 1 for at least one pair) |
| Liquidity providers (LPs) | 8 | 6 | `id` (e.g. `LP-01`), invented name, `spreadPips` (0.4–1.8), `skewPips` (−0.3–0.3), `declineRate` 0.1, `hitRate` (tighter spread → higher) |
| Funds / accounts | 6 | 4 | `code` (e.g. `FUND-A`), name, base currency, `aumUsdM` |
| Open orders | 40 | 20 | every `FxOrderContext` field, plus `createdAt` (last ~25h), `arrivalMid`, `traderId` (mostly `u-trader`, some `u-admin`). Status mix: mostly NEW, some WORKING and PARTIAL. Tenors: mostly SPOT. Amounts 1m–100m, including some ≥ 50m and ≥ 100m. |
| Historical trades | 400 | 200 | every `FxTradeContext` field plus `matchStatus` and `exceptionReason?`, over the last 90 days of business days, 07:00–20:59 UTC. Methods are mostly RFQ, with some RFS and ALGO. |
| Money-market funds | 30 | 12 | id, invented name, currency (at least 3), `yield7dPct`, `aumUsdBn`, rating (`AAAm`, `AAm` or `Am`, with at least one `Am`), cut-off `HH:MM` (11:00–17:30, on :00 or :30), cut-off time zone per currency |
| Payment beneficiaries | 20 | 10 | id, invented company name, country, currency (at least 6, including one equal to some fund's base currency), invented bank name, masked account `••••NNNN` |
| Research notes | 25 | 12 | id, title "<PAIR>: <theme>", 1–2 pair tags (about 30% have two), author, published within 14 days, summary, body ending "it is not investment research." |

**Data rules that are functionality (keep them)**
- The **first three orders** are pinned to the three highest-weight pairs, SPOT,
  NEW. Every seed therefore has an order on the most liquid pair for the golden
  path.
- **Order ids** are sequential numeric strings, for example "10401" to "10440".
- **Trade ids** are `T-` plus 6 digits, assigned after sorting by `executedAt`.
  New trades continue the sequence.
- **Seeded trade statuses**
  - Trades in the last 2 business days are MATCHED or CONFIRMED.
  - Older trades are SETTLED.
- **Standing exception queue.** Take the last 12 trades and keep every other one,
  giving 6. Five become MISMATCHED, with reasons cycling "Rate differs", "Amount
  differs", "Value date differs" and "Unknown counterparty reference". One
  becomes FAILED, "Settlement instruction rejected". The Post-Trade queue is
  therefore never empty. **Seeded exceptions do not raise alerts.**
- **Historical cost** in bps is half the spread, times 0.5 for ALGO, plus 0.6
  outside 08:00–18:00, plus noise. The rate is the arrival mid × (1 ± cost/1e4),
  with + for BUY.
- **Value dates** are UTC and skip weekends only (no holiday calendar).
  1. Roll the trade date forward to a business day.
  2. Spot = trade + `spotLag` business days.
  3. Then by tenor: SPOT = spot; TOM = trade + 1 business day; 1W = spot + 7
     days; 1M = spot + 1 month; 3M = spot + 3 months; BROKEN = spot + N days.
  4. Every forward date rolls to the next business day.
- **Price walk**
  - Each pair opens each UTC day at its reference mid ±0.6%.
  - It ticks every **250–1000 ms**: `mid *= 1 + drift + 0.00002·noise`, where
    `drift = −0.0004·ln(mid/open)`. The pull back towards the open keeps a pair
    from drifting far.
  - `changePct` is the change from the open.
- **LP quotes**: bid = mid − spread/2 + skew; offer = mid + spread/2 + skew.
  Spread and skew are in pips.
- **Slippage** = sign × (rate − arrivalMid) / arrivalMid × 10 000, 2 decimals,
  where the sign is +1 for BUY and −1 for SELL. **Positive is a cost.**

### 6.4 Simulated behaviour (keep exactly)

| Behaviour | Rule |
|---|---|
| RFQ reply | Each LP replies after a random 200–1500 ms. Each declines with probability 0.1 (seeded per RFQ). |
| Quote life | A quote expires 10 s after it first arrives. Until then it **re-prices on every tick**. |
| Matching | A new trade is UNMATCHED. After 3–8 s it becomes MATCHED, or MISMATCHED with probability 1/6, with a reason of "Rate differs", "Amount differs" or "Value date differs". |
| Resend | A resent exception goes back to UNMATCHED and then **always** matches. |
| Mismatch detail | Fields Rate, Amount, Value date, Counterparty, each Ours vs Theirs. **Exactly one** differs: rate ×(1±0.0003), amount ±1,000,000, value date moved, or counterparty + "-X". |
| Disconnect | The shell's "Simulate disconnect" switch pauses price delivery in every app and widget, and apps disable dealing. |
| MOCK badge | A persistent "MOCK" badge sits in the status bar and on the sign-in card. It can never be removed. |

### 6.5 Pre-trade estimate (`estimateOrder(dataset, order)`, pure; keep the formula)

```
depth        = weight >= 7 ? 5 : weight >= 4 ? 4 : weight >= 3 ? 3 : 2
sizePenalty  = amount >= 100m ? 2 : amount >= 50m ? 1 : 0
liquidity    = max(1, depth - sizePenalty)

per LP: avgBps = mean slippageBps of historical trades on this pair with this LP (2 dp), or null
counterparties = LPs sorted by (avgBps ?? 50 + spreadPips), top 5 → {lpId, name, hitRate, avgBps}

halfSpreadBps = mean(spreadPips of suggested) / 2 × (pip / referenceMid) × 10 000
sizeFactor    = 1 + log10(max(1, amount / 10m)) × 0.6
expectedCost  = round2(halfSpreadBps × sizeFactor × (1 + (5 - liquidity) × 0.25))

method = (amount >= 50m || liquidity <= 2) ? 'ALGO' : 'RFQ'
reason = amount >= 50m   → "Large for this pair: working it over time should reduce market impact."
         liquidity <= 2  → "Liquidity is thin in this pair: an algo avoids showing the full size at once."
         otherwise       → "Size is within normal dealer appetite: competing quotes should be tight."
```

---

## 7. Shell

### 7.0 Boot and frame

1. **Load the directory** (§5.2), then inject the frame policy. Nothing renders
   until the directory has loaded.
2. **With no user,** show the sign-in screen.
3. **With a user,** show the shell grid:
   - top bar (44px)
   - app rail (48px, expands to 220px)
   - layout
   - status bar (24px)
   - overlays: Widget Library, command palette, intent resolver, interop log
     drawer, alert drawer, shortcuts dialog, live region and toast viewport.
4. **Switching user rebuilds the layout.**
5. **Theme and density**
   - Stored in localStorage: `harbor.theme` (`dark` | `light`, default dark) and
     `harbor.density` (`compact` | `comfortable`, default compact).
   - Applied to the shell document, and broadcast to every app through the agent
     so that apps re-theme live.

### 7.1 Sign-in

- Heading "Harbor". Text: "Choose a mock user to sign in. No credentials are used
  in this build."
- One button per user. Each shows the **role** prominently and the display name
  under it.
- A "MOCK" badge on the card.
- **Auth interface:** `AuthProvider { listUsers(); current(); signIn(userId); signOut() }`.
  `MockAuth` stores the user id in localStorage `harbor.session.userId`. On
  reload the remembered user is signed in again automatically.
- **Starting a session**
  1. Audit `session.start`.
  2. Load the user's saved workspaces.
  3. Open one, in this order of preference:
     - the last active workspace (localStorage `harbor.activeWorkspace.<userId>`);
     - otherwise the user's fork of the role template;
     - otherwise the role template itself.

### 7.2 Top bar (left to right)

1. **Product mark** and the word "Harbor".
2. **Workspace switcher** (menu). Accessible name "Workspace: <name>". The trigger
   shows the workspace name, or "No workspace", with a chevron.

   **Items, in order**
   - Each workspace, checked if active. These are the saved workspaces sorted by
     name, plus the role template at the top shown as "<name> (default)". The
     template is left out once the user has forked it.
   - "Save as…" opens the name dialog "Save workspace as". It starts with
     "<name> copy" and the confirm button is "Save".
   - "Rename…" opens the name dialog "Rename workspace" (confirm "Rename"). It is
     disabled for a template.
   - "Duplicate" runs at once, making "<name> copy".
   - "Export…"
   - "Import…" opens a file picker for `.json`, labelled "Workspace file to
     import".
   - "Reset to default" is enabled only for a fork of a template.
   - "Delete" uses danger style and is disabled for a template.
3. **New workspace** icon button. It opens the name dialog "New workspace",
   starting with "Untitled workspace", confirm "Create".
4. **Search button**: a search icon, "Search apps, orders and actions" and a
   "⌘K" key hint. It opens the command palette.
5. **Alert bell**
   - Accessible name "Alerts, N unread".
   - A visible count appears only when N > 0, capped at "99+".
   - Click opens the alert drawer with no filter.
6. **Profile menu**
   - Trigger: user icon, display name and role.
   - Items:
     - "Dark theme" and "Light theme" (radio)
     - "Compact density" and "Comfortable density" (radio)
     - **dev builds only:** "Switch to <Role>" for each of the five users, with
       the current user checked
     - "Sign out"
   - Switching user or signing out clears the alerts, saves, and ends the
     session.

**Name dialog**
- One field, "Workspace name", at most 80 characters, focused on open.
- Buttons "Cancel" and the confirm label. Confirm is disabled unless the trimmed
  name is 1–80 characters. Enter submits.

### 7.3 App rail

- **First item: expand toggle.** Labelled "Expand app rail" or "Collapse app
  rail", with `aria-expanded`. Expanding does not persist.
- **App items**
  - One per directory record with `kind: 'app'` that the user can launch,
    excluding category Developer, in directory order. Widgets and tiles never
    appear here.
  - Each shows the AppGlyph and the title. The title is visible when expanded and
    screen-reader-only when collapsed, with " (running)" appended when running.
  - Tooltip: "<title> — click to focus or open, Shift-click for a new panel".
  - **Running dot**: shown when any panel in the active workspace hosts the app.
  - **Click**: focus the first existing panel of that app, or open a new one at
    the best free slot.
  - **Shift-click**: always open a new panel.
- **Last item: "All apps"** (grid icon). Tooltip "All apps (Widget Library)",
  with `aria-pressed`. It toggles the Widget Library.

### 7.4 Panel chrome and panel states

**Panel tab.** The panel chrome is the layout tab itself, with no second header
row. It shows, in order:
1. AppGlyph
2. title
3. ChannelPicker
4. overflow menu, labelled "<title> menu"

**ChannelPicker**
- Trigger: a ChannelDot, a coloured square with its letter, or "–" when there is
  no channel. Accessible name "Channel for <title>: <Name|none>".
- Menu header "Link to channel".
- Items: the eight channels (dot and name), a separator, then "No channel". The
  current choice is checked.
- A change updates the agent, writes an audit entry and autosaves.

**Overflow menu, in this exact order**
1. "Split right". Disabled when the panel is alone in its group.
2. "Split down". Disabled when alone.
3. "Move to next group". Disabled with fewer than 2 groups; cycles through the
   groups.
4. "Float"
5. "Pop out" opens a separate browser window (`popout.html`, titled "Harbor
   panel"). The app reconnects there and keeps working.
6. "Duplicate" (separator above): the same app, channel and copied config, placed
   to the right.
7. "Reload" remounts the panel body.
8. `Move to "<name>"` for each saved workspace other than the active one.
   Templates are not listed.
9. Dev builds only (separator above): "Dev: show ready", "Dev: show loading",
   "Dev: show empty", "Dev: show error".
10. "Close" (danger, separator above).

**Panel body.** A labelled region (`aria-label=<title>`, focusable with
`tabIndex=-1`). States are checked in this order, with this exact copy:

| State | Copy |
|---|---|
| App not in directory | ErrorState "App not found" / `"<appId>" is not in the App Directory.` |
| **No access** | EmptyState with a lock icon: "No access" / "You are not entitled to this app. Ask an administrator if you need it." |
| **Loading** | Skeleton labelled "Loading <title>" |
| **Empty** (dev override) | "Nothing to show" / "This panel has no data for the current selection." |
| **Error** (dev override) | "Something went wrong" / "A simulated error." with "Reload" |
| App did not connect within **8 s** | ErrorState "<title> did not respond" / "The app did not connect to the shell in time." with "Reload" |
| Widget not in this build | "<title> is not installed" / "The directory lists this widget but this build does not include it." |
| Crash (error boundary per panel) | "This panel crashed" / <error message>, with "Reload" |
| **Disconnected** | A banner above the body (`role="status"`, warning icon): "Disconnected — data may be stale. Last updated HH:MM:SS." |
| **Ready** | The app or widget |

- **An app crash never takes down the shell.** Every panel has its own error
  boundary, and the agent survives any app's failure.
- **The iframe stays hidden until the app connects.** A skeleton shows until
  then. The shell passes `?seed=` through to the app URL.
- **Empty layout watermark**: grid icon, "This workspace is empty" / "Open an app
  from the rail, or press Cmd/Ctrl-K to search for one."

### 7.5 Layout behaviour

- **Mouse.** Panels can be dragged to dock, tab, split and float, using the
  layout engine's own drag and drop.
- **Keyboard.** The overflow menu covers split, move, float, pop out and close,
  plus Ctrl-Alt-arrows and F6 (§7.13).
- **Best free slot.** Take the largest docked group (not floating or popped out).
  Split it to the right if `width >= height × 1.2`, otherwise below. With no
  groups, use the default placement.
- **Drag from the Widget Library.**
  - The drop position maps to above, below, left, right or within (as a tab) the
    target group.
  - While dragging, iframes stop capturing pointer events.
- **Add-panel guards.**
  - The app must exist and the user must be entitled.
  - A tile also needs entitlement to `tile-group`.
  - If a guard fails, show a warning toast "That app is not available".
  - Panel ids are `<appId>-<8 random chars>`.
- **Move to workspace.**
  1. Append the panel record to the target file. Give it a new id if the id
     clashes.
  2. Close it here.
  3. Show a positive toast `Moved to "<name>"`.

  The target places the panel at its best free slot the next time it opens.
- **Lazy loading.**
  - An iframe is not created until its panel is first shown, unless the record
    has `runsInBackground`.
  - When a workspace loads, each hidden `runsInBackground` panel is shown for an
    instant so it mounts, then the original tab and focus are restored.
  - The shell tells apps when they are shown or hidden. A hidden app pauses its
    price stream, but still receives context and intents.
- **After a layout is rebuilt in place,** force a re-measure so panel contents
  line up with their tabs.

### 7.6 Workspaces

See §8.

### 7.7 Widget Library

- **Container.** A **non-modal** side sheet (`role="dialog"`, "Widget Library").
  It must be non-modal so cards can be dragged onto the layout.
- **Opening and closing.**
  - It opens from the rail or from the palette.
  - The close button is labelled "Close library".
  - **Escape closes it wherever focus is**, unless a modal is open.
  - The search field takes focus on open.
- **Filters**
  - Search "Search apps, widgets, tiles, workspaces". It matches title,
    description, category and publisher.
  - Category select: "All categories" plus the categories of entitled records.
  - **Entitled only is always on** and cannot be turned off.
- **Tabs** ("Library sections"): "Apps", "Widgets", "Tiles", "Workspaces", each
  with a count.
- **App, widget and tile cards**
  - Each card is draggable.
  - It shows: glyph; title; publisher badge ("Partner" in a warning tone, others
    neutral); description; "Handles <intent displayName>, …" or "Handles no
    intents".
  - An **"Add"** button, labelled "Add <title>", places the item at the best free
    slot.
- **Workspace cards**
  - Body: "Role default. Editing it saves your own copy." or "Saved workspace."
  - Button "Open", or "Open now" (disabled) for the active workspace.
- **Empty states**
  - Tiles tab with no entitled tiles: "No tiles yet" / "Tiles arrive with the
    mock data and core apps."
  - Anything else: "Nothing matches" / "Try a different search or category."
- **Footer**: "Showing only what you are entitled to. Drag a card onto the layout
  to place it yourself."
- **Placing a tile.** A tile is never its own panel.
  - If the workspace has a tile group, append the tile to it. If the tile is
    already there, show the info toast "That tile is already in this workspace".
    Either way, focus the group.
  - Otherwise create a tile group with that tile, on the active panel's channel.

### 7.8 Command palette

- **Opening.** Cmd/Ctrl-K (toggle) opens it from anywhere, including inside an
  app. The top-bar search button also opens it.
- **Container.** A modal dialog labelled "Command palette". The query resets each
  time it opens.
- **Input**
  - A combobox labelled "Search apps, panels, workspaces, orders and actions".
  - Placeholder: `Type to search: an app, an order number, "news eurusd"…`
  - Results are a listbox labelled "Results". Each row shows a title and a group
    label.
  - Up to **12 results**.
- **Keyboard**
  - Up and Down move, and wrap at the ends.
  - Home and End jump to the first and last result.
  - Enter runs the selected item.
  - Escape or a backdrop click closes the palette.
  - Running an item closes the palette first.
- **Empty result**: `Nothing matches "<query>".`
- **Footer**: "↑ ↓ to move", "Enter to run", "Esc to close", "<shown> of <total>".
- **Items, in this order.** Every item is filtered by entitlement. An intent item
  appears only if the user may raise that intent **and** may launch an app that
  handles it.
  1. Open panels: "Focus <title>".
  2. Workspaces: "Switch to <name>" for each workspace except the active one.
  3. Apps, widgets and tiles: "Open <title>", or "Add tile <title>" for tiles.
     `tile-group` itself is not listed.
  4. Orders, only with blotter entitlement. These are open orders (NEW, WORKING
     or PARTIAL) from the shell's services:
     - "Execute order <id> · <SIDE> <compact amount> <PAIR>"
     - "Analyse order …"
  5. Instruments, for every pair:
     - "View TCA for <PAIR>" (ViewAnalysis)
     - "View news for <PAIR>" (ViewNews)
  6. Treasury:
     - "Place cash for <fund code>" (PlaceCash)
     - "Send payment to <beneficiary>" (SendPayment)
  7. Commands:
     - "Open Widget Library"
     - "Show alerts"
     - "Open interop log"
     - "Switch to light|dark theme"
     - "Switch to comfortable|compact density"
- **Fuzzy ranking.** Each query word must match `title + group + keywords`, in
  any order.
  - A word found intact scores 100 + 4×length, plus 40 if it starts a word,
    minus min(index, 30).
  - Otherwise it must match as a subsequence, scoring 2 per letter, +6 for each
    consecutive letter, +8 at a word start, minus min(length, 40)/8.
  - Results are sorted by score; ties keep build order. An empty query keeps
    build order.
  - Expected results:
    - "tca" → "View TCA for <pair>"
    - "<order id>" → "Execute order <id> …"
    - "news eurusd" → "View news for EURUSD" first
    - "pre" → "Open Pre-Trade"
    - "lib" → "Open Widget Library"
- **Failure toasts.**
  - `NoAppsFound` and `UserCancelledResolution` show nothing.
  - `AccessDenied` shows the warning "You are not entitled to do that".
  - Anything else shows "That could not be done".
  - The toast body is the intent name.

### 7.9 Intent resolver

- **Container.** A modal dialog titled `Open "<intent>" with…`, with the line
  "<N> apps can handle this for **<context.name or type>**."
- **Candidates.** One button per candidate showing the glyph, the **title**, and
  "<publisher> · <description>". Candidates are already filtered by entitlement.
- **Checkbox** "Remember my choice for this intent". The choice lasts for this
  session, per user and intent.
- **Cancelling.** Closing the dialog cancels the raise (`UserCancelledResolution`).
  A second raise while the dialog is open cancels the first.
- **No handler.** Show the warning toast "Nothing can handle this", with the
  intent name as its body.

### 7.10 Status bar (left to right)

1. **Connection**: "● Connected" or "▲ Disconnected" (`role="status"`).
2. **Clock**: New York time, "HH:MM:SS NY", updated every second.
3. **Environment**: "env" followed by the **MOCK** badge.
4. **Save status**:

   | Status | Copy |
   |---|---|
   | saved | "All changes saved" |
   | unsaved | "Unsaved changes" |
   | saving | "Saving…" |
   | template | "Role default (read-only until edited)" |

5. **"Interop log"** button.
6. **Channel legend** (a list labelled "Channel legend"): eight ChannelDots, each
   with the number of panels linked to it. Tooltip "<Name>: N linked". Unused
   channels are visibly de-emphasised.

**Interop log drawer** (title "Interop log"). It is also the dev panel.

- **Tools row**
  - Switch **"Simulate disconnect"**. It toggles the mock connection for the
    shell and every app, and writes an audit entry. Reconnecting refreshes
    "Last updated".
  - **"Force a mismatch"** (dev builds only). It closes the drawer and raises
    `harbor.dev.ForceMismatch` with `{type:'harbor.devCommand', command:'forceMismatch'}`.
    On failure it shows the warning toast "Could not force a mismatch".
  - The text "<N> entries · append-only".
- **Table**, newest first. Columns: Time (`HH:MM:SS.mmm`), Kind (a badge with a
  tone per kind), From, To, Type, Id, Detail, User.
- **Empty state**: "No interop yet" / "Every broadcast, intent, open and refused
  message is recorded here."
- **Footer**
  - "Export N damaged workspace(s)", only when any are quarantined. It saves
    `harbor-quarantined-workspaces.json`.
  - "Export audit trail" saves `harbor-audit-trail.json`.
  - "Export JSON" saves `harbor-interop-log.json`.

### 7.11 Alerts

**Shape**

```ts
interface AlertInput {
  severity: 'info' | 'warning' | 'critical';
  title: string;          // 1–60 chars
  body?: string;          // ≤ 140 chars
  context?: unknown;      // any valid context; REQUIRED when action is set
  action?: { label: string /* 1–24 */; intent: string };
  key?: string;           // 1–80; same source + key updates the open alert instead of adding another
}
interface Alert extends AlertInput {
  id: string; createdAt: string; sourceAppId: string;
  status: 'unread' | 'read' | 'actioned' | 'dismissed';   // shown as "New", "Seen", "Actioned", "Dismissed"
}
```

**Publishing**
- Apps publish **only** through the agent (`publishAlert`).
- The agent validates the shape, the limits and the context, stamps the source
  app itself, and logs the alert.
- If a source republishes a `key` that is still open, the existing alert goes
  back to unread with a new time.
- **Open** means unread or read. The bell counts unread alerts. The tile counts
  open alerts per severity.
- Alerts are sorted by severity (critical, warning, info), then newest first.
- The open-count summary is broadcast to apps and tiles whenever it changes.

**Drawer** (title "Alerts")
- **Severity tabs**: "All", "Critical", "Warning", "Info", each with a count of
  non-dismissed alerts. Apps can open the drawer pre-filtered.
- **"Source app"** select: "All apps" plus the source titles.
- **Sections** grouped by severity, each with a heading that shows the severity
  icon and label. **Severity is never shown by colour alone.**
- **Each row** shows:
  - the title;
  - the body;
  - "<source title> · HH:MM:SS · <status badge>";
  - the action button (primary, disabled once actioned);
  - "Dismiss".
- **Empty states**
  - No alerts at all: "No alerts" / "Apps raise alerts here when something needs
    attention."
  - Alerts exist but none match the filters: "No alerts match" / "Try another
    severity or app."
- **Footer**
  - "Export history" saves `harbor-alerts.json` with `{alerts, audit}`.
  - Bulk dismiss: "Dismiss all (N)" when nothing is filtered out, otherwise
    "Dismiss these (N)". Disabled at 0.
- **Closing the drawer** marks every alert it showed as read.

**Acting on an alert**
- The shell raises `action.intent` with the alert's context, **as the signed-in
  user**, so entitlements apply.
- **It must work even if the target app is closed**: the agent opens the app.
- On success, mark the alert actioned and close the drawer.
- On failure:
  - `NoAppsFound` and `UserCancelledResolution` show nothing.
  - `AccessDenied` shows "You are not entitled to do that".
  - Anything else shows `"<label>" could not be done`.

**Toasts**
- At most **three** on screen.
- Non-critical toasts auto-dismiss after 5 s.
- **Critical toasts never auto-dismiss** and are the last to make way for a new
  toast.
- Each toast has a tone prefix ("Info:", "Done:", "Warning:", "Critical:"), an
  icon, an optional action and "Dismiss".
- The viewport is a polite live region labelled "Notifications". Critical toasts
  are `role="alert"`.
- **Every critical alert** shows a critical toast with its action, replacing any
  earlier toast for that alert.
- **Closing a critical toast** marks the alert read. It does **not** dismiss it.
- When the alert is actioned or dismissed, its toast is removed.

**Session scope.** Alerts belong to the session. They are cleared on sign-out and
user switch. The alert audit trail is kept.

**Alert audit**: `{seq, at, alertId, userId, change: published|updated|read|actioned|dismissed, before, after, title}`.

**Live region**
- One polite, screen-reader-only live region in the shell.
- It announces "Trade <id> filled." for each `harbor.fxTrade` broadcast seen in
  the interop log, and "Critical alert: <title>." for each critical alert.
- At most one announcement every 2 s, with at most 3 queued. Extra messages are
  folded into the last one as "<msg> And N more."

### 7.12 Shell audit trail

Each entry is `{seq, at, userId ('signed-out' when none), action, target, before, after}`.
Entries are deep-copied, frozen and append-only. "Export audit trail" exports
them.

| Action | Target | Before → after |
|---|---|---|
| `session.start` | displayName | null → {role} |
| `session.end` | displayName | {role} → null |
| `preference.theme` | `shell` | old → new |
| `preference.density` | `shell` | old → new |
| `connection.simulate` | `market connection` | {connected} → {connected} |
| `workspace.fork` | name | {templateOf} → {id, panels} |
| `workspace.copy` | new name | {from} → {id, panels} (Save as and Duplicate) |
| `workspace.create` | name | null → {id} |
| `workspace.rename` | id | {name} → {name} |
| `workspace.delete` | name | {id, panels} → null |
| `workspace.reset` | name | {panels} → {panels, template} |
| `workspace.import` | name | null → {id, panels} |
| `panel.add` | `<appId> (<panelId>)` | null → {channelId} |
| `panel.close` | `<appId> (<panelId>)` | {channelId} → null |
| `panel.channel` | `<appId> (<panelId>)` | {channelId} → {channelId} |
| `panel.config` | panelId | old → new config |

Layout autosaves are not audited one by one.

### 7.13 Keyboard

**Shortcuts dialog** ("Keyboard shortcuts", opened with `?`). Its rows, exactly:

| Keys | Description |
|---|---|
| Ctrl / ⌘ + K | Open the command palette: search apps, panels, workspaces, orders and actions |
| ? | Show this list |
| F6 | Move to the next region: top bar, app rail, workspace, status bar |
| Shift + F6 | Move to the previous region |
| Ctrl + Alt + → or ↓ | Focus the next panel |
| Ctrl + Alt + ← or ↑ | Focus the previous panel |
| Esc | Close the open dialog, menu, drawer or the Widget Library |
| Enter | On a panel tab menu button: open the menu to split, move, float, pop out or close the panel |
| ↑, ↓ | In a menu, the palette or a grid: move between items or rows |
| Enter | In the Order Blotter: execute the selected order. In FX Execution: accept the best quote |

Note under the table: "These work from inside any app as well as from the shell."

**Rules**
- `?` counts only when not typing in an input, textarea, select or editable
  element, and with no Ctrl, Meta or Alt.
- **F6 / Shift-F6** cycle the regions top bar → rail → layout → status bar, and
  focus the first focusable element in the region. Focus inside an iframe counts
  as the layout region.
- **Ctrl-Alt-→/↓ and ←/↑** activate the next or previous panel, wrapping, and
  focus its body.
- **Forwarded from apps.** A key press inside an iframe never reaches the shell.
  The agent client forwards `?`, Cmd/Ctrl-K, F6 and Ctrl-Alt-arrows to the shell.
- **Scrollable regions** in apps are focusable, labelled "<App> content".

---

## 8. Workspaces

### 8.1 Role templates (read-only)

Template ids start with `tpl:`. Each template defines its panels, channels,
placement and config. Blue = `fdc3.channel.6`, Green = `fdc3.channel.4`.

| Role | Template | Panels: panelId → appId, channel, placement, config |
|---|---|---|
| Trader | `tpl:fx-trading` "FX Trading" | `orders` → order-blotter, Blue, first. `pretrade` → pretrade, Blue, right of orders. `fx-exec` → fx-exec, Blue, below orders. `post-trade` → post-trade, Blue, below pretrade. `tca` → tca, Blue, **as a tab with post-trade**. `tiles` → tile-group, Blue, above orders, about 150px high, `{tiles:[tile-orders-awaiting, tile-alerts, tile-unmatched, tile-day-cost, tile-rates]}`. **Six panels in five groups.** |
| Portfolio Manager | `tpl:overview` "Overview" | `orders` → order-blotter, Blue. `pretrade` → pretrade, Blue, right of orders. `tca` → tca, Blue, below orders. `research` → research, Blue, below pretrade. |
| Operations | `tpl:post-trade` "Post-Trade" | `post-trade` → post-trade, Green. `tca` → tca, Green, right of it. `inspector` → context-inspector, Green, below tca. `tiles` → tile-group, Green, above post-trade, about 150px, `{tiles:[tile-alerts, tile-unmatched, tile-day-cost]}`. |
| Treasury | `tpl:cash-payments` "Cash & Payments" | `cash` → cash, no channel. `payments` → payments, no channel, right of cash. `tiles` → tile-group, no channel, above cash, about 170px, `{tiles:[tile-cutoffs, tile-alerts]}`. |
| Admin | `tpl:admin` "Admin" | `inspector` → context-inspector, Blue. `probe-a` → probe-a, Blue, right of inspector. `probe-b` → probe-b, Blue, below probe-a. This is the interop bench. |

A user sees **their own role's template only**.

### 8.2 Autosave and save status

- **What triggers a save.** Any layout, channel or config change sets the status
  to "Unsaved changes" and saves after a **500 ms** debounce.
- **No-op saves.** A save compares a snapshot of name, layout and panels. If
  nothing changed, it restores the previous status.
- **Not edits.**
  - Focus changes, such as clicking into a panel.
  - Layout events within 400 ms of a window resize.
- **Save first.** A save also runs before opening, creating, duplicating,
  importing or exporting a workspace, and at session end.
- **Last active.** The last active workspace id is stored in localStorage.
  Templates are never stored there.

### 8.3 Fork, copy, rename, delete, reset

- **Fork.** The first real edit to a template saves a new workspace (new uuid,
  `templateOf = <tpl id>`, same name).
  - Show the info toast `Saved your own copy of "<name>"` / `Role defaults are
    read-only. "Reset to default" restores the original.`
  - From then on the template is hidden from the switcher.
- **Save as and Duplicate** create a new id with **no** `templateOf`, and switch
  to the copy. The original stays as last saved.
- **New workspace** creates an empty workspace and opens it.
- **Rename** works only on saved workspaces.
- **Delete** has no confirmation.
  1. Delete the workspace.
  2. Clear the last-active key.
  3. Open the user's fork of the role template if there is one, otherwise the
     template.
- **Reset to default** works only on a fork.
  1. Rebuild from the template, keeping the same id, name and `templateOf`.
  2. Lay out from the template placements.
  3. Save.

  It has no confirmation.
- **Opening a workspace that no longer exists** shows the warning toast "That
  workspace no longer exists".

### 8.4 Export and import

**Export**
1. Save first.
2. Download `<slug>.harbor.json`. The slug is the name in lower case, with runs of
   other characters turned into `-` and leading or trailing dashes trimmed. It
   falls back to `workspace`.
3. Pretty-print the JSON with 2-space indentation.

**Import**
1. Read the file.
   - JSON that does not parse → critical toast "This file cannot be imported" /
     "This file is not valid JSON."
   - Any migration error (§5.9) → the same toast, with that error as the body.
2. Show the **"Import workspace"** preview dialog. It is a key/value list:
   - Name
   - Panels (count)
   - Missing apps (or "None")
   - No access (or "None")

   If either list is non-empty, add the note "Those panels will show a
   placeholder in their slot."

   Buttons "Cancel" and "Import".
3. On Import:
   - Give the file a **new id**, the importing user as owner, `updatedAt` = now,
     and **no** `templateOf`.
   - **Keep the panel ids**, so the layout reloads unchanged.
   - Switch to it and show the positive toast `Imported "<name>"`.
   - On failure, show the critical toast "Import failed".

**Round trip.** Export → Reset → Import gives an identical layout, panel set and
channel links.

### 8.5 Corrupt files

- **On list.** A stored file that fails migration is **quarantined**: moved to a
  second store with `{ownerId, id, reason, at, raw}`. It is never deleted.
- **On restore.** If a layout fails to restore:
  1. Quarantine the file with "Layout could not be restored: <err>".
  2. Show the critical toast `"<name>" could not be restored` / "The default
     workspace was loaded. The damaged file was kept and can be exported from the
     dev panel."
  3. Load the role template.
- **Export.** Quarantined files can be exported from the interop log drawer.

### 8.6 Persistence interface

```ts
interface WorkspaceStore {   // all async, so a server-backed store can replace it with no shell change
  list(ownerId): Promise<WorkspaceFile[]>;            // sorted by name; quarantines bad files
  get(ownerId, id): Promise<WorkspaceFile | undefined>;
  save(file): Promise<void>;                          // validates first, throws on invalid
  delete(ownerId, id): Promise<void>;
  export(ownerId, id): Promise<string>;
  import(ownerId, json): Promise<ValidationResult<WorkspaceFile>>;
  listQuarantined(ownerId): Promise<Quarantined[]>;
  quarantine(ownerId, id, raw, reason): Promise<void>;
}
```

- **Backends.** The store runs on a key-value backend: IndexedDB (database
  `harbor`, stores `workspaces` and `quarantine`, keys `<ownerId>/<id>`), plus an
  in-memory backend for tests.
- **Per-placement config.** The same tile or widget can sit in many workspaces.
  Its config (tiles, tile layout, rate pairs) is stored per placement.

---

## 9. Widgets and tiles (in-process, `packages/widgets`)

Widgets get these props:
`{ client: HarborClient; config; onConfigChange?(config); canUse?(appId) }`.
They talk to the agent through the direct transport, exactly like apps do.

### 9.1 Order Blotter (widget)

- **Loading**: skeleton "Loading orders".
- **Quick filters** (a group labelled "Quick filters")
  - Checkbox **"Mine"**: orders whose `traderId` is the session user.
  - **"Pair"** select: "All pairs" plus every pair.
  - **"Status"** select:
    - "Open orders" (default; NEW, WORKING or PARTIAL)
    - "Awaiting execution" (NEW)
    - "Working"
    - "Partially filled"
    - "Filled"
    - "Cancelled"
    - "All statuses"
  - A count, "<rows> of <total> orders".
  - A hint, "Enter executes the selected order".
- **Grid**
  - Labelled "Open orders". Empty text "No orders match these filters".
  - **Columns**:
    - Order
    - Account
    - Pair
    - Side (SideLabel)
    - Amount (right-aligned, with the dealt currency)
    - Tenor
    - Value date
    - Status (StatusPill: NEW info, WORKING and PARTIAL warning, FILLED positive, CANCELLED neutral)
    - Age (refreshed every 30 s, sorts by `createdAt`)
    - Actions: ghost buttons "Analyse" and "Execute"
- **Selection.** A click, **or an arrow key landing on a row**, selects the row
  and broadcasts its `harbor.fxOrder` on the panel's channel.
- **Activation.** Enter or a double-click raises `harbor.ExecuteOrder`.
  "Analyse" raises `harbor.AnalyseOrder`.
- **Errors.**
  - `NoAppsFound` and `UserCancelledResolution` show nothing.
  - `AccessDenied` shows the warning "You are not entitled to do that".
  - Anything else shows "That could not be done".
  - The body is "<intent> for order <id>".
- **Fills.** On a `harbor.fxTrade` for one of its orders, on its channel, the
  blotter sets that order to FILLED, so it leaves the open filter.
- **Filter requests.** The blotter listens on the app channel `harbor.orders` for
  `harbor.orderFilter`.
  - Exactly one status sets the Status filter; anything else sets "Open orders".
  - A valid pair sets the Pair filter; otherwise "All pairs".

### 9.2 Tile group (widget)

- **Layout.** Tiles are arranged in a draggable grid (12 columns). Default sizes
  in cells:
  - orders-awaiting, alerts, unmatched and day-cost: 3×3
  - cut-offs: 4×4
  - rates: 5×6
- **Moving tiles.** Tiles move only by a small corner **handle** (tooltip "Drag
  to move"), so a click on a tile still does the tile's own job.
- **Config.** `{tiles: string[], layout: Cell[]}` is saved per placement.
  - Only real rearrangements are saved.
  - Tiles added later are packed under the saved layout.
- **Entitlement.** The group **hides tiles the user is not entitled to**.
- **Empty state**: grid icon, "No tiles here" / "Add tiles from the Tiles tab of
  the Widget Library."
- **Config sharing.** Tiles receive the group's config.

### 9.3 The six tiles

Each tile has a label, a large value and a detail line. A clickable tile is a
real button.

| Tile | Shows | Click |
|---|---|---|
| **Orders awaiting execution** | The count of NEW orders. Detail: notional by dealt currency, largest first, up to 4 ("25m EUR · 10m USD", then " · +N more"), or "Nothing waiting". Tooltip "Show these orders in the blotter". | Broadcasts `{type:'harbor.orderFilter', name:'Awaiting execution', statuses:['NEW']}` on the `harbor.orders` app channel. The tile and the blotter never know about each other. |
| **Alerts** | Three buttons (critical, warning, info), each with its icon, its text label and its open count. A non-zero count is emphasised. Accessible name "<n> <severity> alerts. Show them." It reads `getAlertSummary` and `onAlertSummaryChanged`. | `showAlerts(severity)` opens the drawer filtered. |
| **Rates** | Up to 6 pairs (from config; the default is the 6 heaviest). Each shows the pair, a PriceCell with pip digits and an up or down flash, "▲ 0.12%" or "▼ …" (2 dp), and a 40-point sparkline. While disconnected the label reads "Rates · paused (disconnected)". Ticks are flushed **once per animation frame**. | Broadcasts `fdc3.instrument` for the pair ("Share <pair> on this channel"). |
| **Unmatched trades** | The count of UNMATCHED plus MISMATCHED trades (FAILED is not counted). It starts from the seeded history, then follows `harbor.fxTrade` and `harbor.settlement` on its channel. Detail: "Oldest waiting <age>" (refreshed every 15 s), or "Everything is matched". | None |
| **Day cost** | Today's average slippage, "<±x.xx> bps", or "– bps". Detail: "No trades yet today", or "<n> trade(s) today · better\|worse than usual". Either is followed by " · 30-day average <±x.xx>". It records each `harbor.fxTrade` on its channel. | None |
| **Cut-offs** | Label "Next cut-offs". The next three **distinct** fund cut-offs (currency and time), computed in each fund's own time zone and skipping weekends, refreshed every 30 s. Each shows a countdown ("1h 05m" or "12m"), emphasised when under 30 min, then "<CCY> · <HH:MM> <zone>", then the fund name. | None |

### 9.4 Developer widgets

These need entitlement `dev.tools`. They are listed in the library and are never
on the rail.

**Context Inspector**
- This is the same component as the Interop Probe body (§10.9), run in-process
  over the direct transport. Together they prove "one API, two transports".

**Mock Data**
- **Header**: "Mock Data", the seed, "as of" date and the fingerprint.
- **Note**: "Same seed and date always give this exact data. Change it with
  `?seed=` in the address bar."
- **"Seeded entities" table**: Funds, Open orders, Historical trades, Liquidity
  providers, Money-market funds, Beneficiaries, Research notes, and "First order"
  (for example "10401 BUY 25m EURUSD").
- **"Live prices (best of N LPs)" table**
  - Columns: Pair, Best bid (maximum LP bid), Mid (flashes up or down), Best
    offer (minimum LP offer), Day % (▲/▼, 3 dp), Tick (sequence counter).
  - Updated once per animation frame.

**Component Gallery**
- Every `packages/ui` component in its main states, one section each.
- It is the demo page for the shared components and is scanned by the
  accessibility test.

---

## 10. The apps

Each app is a separate build on its own origin, opened only inside the shell.
Keep each app thin. The point is the join between them.

### 10.0 App kit (`packages/app-kit`, used by every first-party app)

**`mountApp(node)`** renders the app inside `<HarborApp>`, in StrictMode.
`<HarborApp>` owns the standard states:

| State | Copy |
|---|---|
| Opened outside a shell | "This app runs inside Harbor" / "Open it from the shell's app rail or Widget Library." |
| Connect failed | "Could not connect to the shell" / <error message>, with "Reload" |
| Connecting | Skeleton labelled "Loading" |
| Connected | Waits for `getUserInfo`, then renders the app and its own toast viewport (the same toast rules as §7.11) |

**`useApp()`** returns `{ client, services, user, connected }`.

**`realmServices()`** builds one mock services instance per iframe from `?seed=`.

**Hooks**
- `useContextListener(client, type, handler)` and `useIntentListener(client,
  intent, handler)`.
  - **Both register one tick late.** A StrictMode double mount must never hand a
    queued intent to a discarded listener.
  - They always call the latest handler.
  - They unsubscribe on unmount.
- `useSession` pushes `onConnectionChanged` into `prices.setConnected`.
- `useNow(ms)`
- `useOrders(services)` and `useTrades(services)`

**Shell signals**
- Appearance is applied to the app document.
- `onVisibilityChanged` → `prices.setSuspended(!visible)`.
- Grids and charts follow theme and density changes.

**Panel states owned by the shell.** "No access" and "Disconnected" are drawn by
the shell. Apps that deal (FX Execution, Cash, Payments) **also** disable dealing
while disconnected (see each app).

### 10.1 Pre-Trade — DECIDE

**Interop**
- **Listens** for `harbor.fxOrder` on its channel, which sets the order.
- **Handles** `harbor.AnalyseOrder`, which also sets the order.
- **Listens** for `harbor.fxTrade`: a trade for the current order marks it filled.
- **Broadcasts** `harbor.preTradeEstimate` each time it computes an estimate.
- It never asks the user to type an order in.

**States**
- No order: "Select an order to see an estimate." / "Pick a row in the Order
  Blotter, or use its Analyse action."
- Unknown pair: warning icon, "No estimate for this order" / "<PAIR> is not a pair
  this desk prices."

**Layout, top to bottom**
1. **Header**: "Order <orderId>", SideLabel, amount and dealt currency, **pair**.
   When filled or cancelled it adds a positive pill "No longer open".
2. **Key/value list**: Account, Tenor, Value date, Benchmark (or "None").
3. **Three stats**:
   - "Expected cost": `x.xx` with the unit "bps".
   - "Liquidity": `n` with " / 5" (accessible "n out of 5"), plus a 5-segment
     meter.
   - "Recommended method": "RFQ" or "Algo", emphasised, with the one-line reason
     (§6.5) under it.
4. **Table** "Suggested counterparties for <PAIR>"
   - Columns: Counterparty (the first row has the badge "Cheapest"), Hit rate
     (`xx.x%`), "Avg cost on <PAIR> (bps)" (or "No history").
5. **Footnote**: "Costs are in <quote ccy> terms against arrival mid, from the last
   90 days of trades."
6. **Action bar**: "Execute via RFQ" and "Execute via Algo".
   - The recommended method's button is primary.
   - Both are disabled once the order is filled.
   - Each raises `harbor.ExecuteOrder` with
     `{...order, execution:{method, estimate}}`.
   - Errors: `AccessDenied` shows the warning "You are not entitled to execute
     orders". Anything else shows "The order could not be sent for execution".
     `NoAppsFound` and cancellation show nothing.

**Timing.** The estimate updates **within 300 ms** of a selection in the blotter.

### 10.2 FX Execution — EXECUTE

**Interop**
- **Handles** `harbor.ExecuteOrder`.
- **Broadcasts** `harbor.fxTrade` on every fill.
- **Raises** `harbor.ViewSettlement` and `ViewAnalysis` from the Filled card.

**Phases**: idle → ticket → quoting | algo → done.

**Idle**
- EmptyState "Waiting for an order" / "Use Execute in the Order Blotter or
  Pre-Trade and the ticket arrives filled in. Or start a new ticket below."
- Below it, a manual ticket "New ticket" with:
  - "Pair" select
  - "Side" select (BUY, SELL)
  - NumberInput "Amount (<base>)", with shorthand
  - "Account" select ("<code> · <name>")
  - primary "Continue", disabled until the amount is valid
- **Continue** creates a manual order: id `M-1`, `M-2`, …; dealt in the base
  currency; SPOT; spot value date; every LP pre-ticked; the ticket is unlocked.

**An intent arrives**
- The ticket is **pre-filled and locked** to the order. **No field needs
  typing.**
- The estimate's suggested counterparties are pre-ticked (all LPs if there are
  none).
- If `execution.method` is RFQ, **the RFQ starts at once**.
- If it is ALGO, **the algo starts at once** with the first picked LP.
- With no method (the blotter's plain Execute), the app waits on the ticket phase
  for the trader to pick counterparties.

**Ticket card** (always shown once there is an order)
- Title "Buy <PAIR>" or "Sell <PAIR>".
- Badge "Locked to order <id>" (accent) or "Manual ticket <id>" (neutral).
- Key/value list: Order, Pair, Side, Amount (with currency), Tenor, Value date,
  Account, "Expected cost" ("x.xx bps" or "No estimate").

**Ticket phase: "Counterparties" card**
- One checkbox per LP.
- Actions:
  - primary "Send RFQ to N"
  - "Work with algo"
  - ghost "Cancel" (back to idle)
- The first two are disabled when no LP is picked, or while disconnected.

**Quoting phase**
- **Card title**: "Quotes · you pay the offer" (BUY) or "Quotes · you receive the
  bid" (SELL). While disconnected it shows a critical "Disconnected" pill.
- **Actions**
  - Primary "Accept best · <LP name>". It reads just "Accept best" when there is
    no best quote. Disabled with no best quote or while disconnected.
  - "Re-quote", shown only when every quote is declined or expired. It re-sends
    to the same LPs.
  - Ghost "Cancel".
  - Hint "Enter accepts the best quote".
- **Table**: Counterparty | Bid | Offer | Time left | Accept
  - **QUOTED rows**
    - Bid and Offer are PriceCells, with the dealing side emphasised: the offer
      for BUY, the bid for SELL.
    - **Time left** is a Countdown ring that drains, with whole seconds inside. It
      turns urgent at 3 s or less, with the accessible name "N seconds left".
    - A per-row "Accept" button, disabled while disconnected.
  - **Other statuses** show one pill across the row:
    - PENDING: info "Waiting for a price"
    - DECLINED: neutral "Declined to quote"
    - EXPIRED: warning "Quote expired"
  - **Best quote**: the **lowest offer** when buying, the **highest bid** when
    selling, among live quotes. Its row is tinted and has a "Best" badge.
- **Updates.** Quotes reach React **at most once per animation frame**.
- **Keyboard.** **Enter** accepts the best live quote, unless focus is in a
  button, input, select or dialog.

**Accepting a quote**
1. If the quote is no longer live, show the warning "That quote is no longer
   available".
2. If the amount is over the **confirm threshold** (default **50,000,000** of the
   dealt currency, overridable per deployment with `?confirmOver=` on the app
   URL), open the confirm dialog.
3. Otherwise book at the **live** rate.

**Confirm dialog** "Confirm large trade"
- Text: "You are about to buy|sell **<amount in words>** (<formatted amount>
  <CCY>) of <PAIR> with <LP name>."
- Note: "Trades over <threshold> need this second step. The rate is the live quote
  at the moment you confirm."
- Buttons "Cancel" and primary "Confirm trade". Escape, a backdrop click or Close
  cancels.
- Confirm re-reads the live quote, so it can still fail with "That quote is no
  longer available".

**Algo phase: "Working with algo" card**
- Ghost "Cancel".
- A progress bar labelled "Algo progress", 0–3.
- Text "Slice k of 3 · <amount/3> <CCY> each". After the first slice it adds
  " · filled so far at r1, r2".
- **Three equal slices, 5 s apart** (the first at 5 s), each at the prevailing
  mid.
- It books **one trade** at the average rate, method ALGO, with the first picked
  LP.

**Booking a trade**
1. Create the next trade id.
2. Set the order to FILLED.
3. Broadcast `harbor.fxTrade`.
4. Show the positive toast "Filled <SIDE> <amount> <PAIR>" / "<rate> with <LP> ·
   trade <id>".

**Done phase: "Filled" card**
- Badge "Trade <id>".
- Key/value list: Rate, Counterparty, Method, Arrival mid, Slippage ("x.xx bps"),
  Executed (time).
- Actions: "View settlement", "View analysis", and ghost "Done" (reset).

### 10.3 Post-Trade — SETTLE (`runsInBackground`)

**Interop**
- **Listens** for `harbor.fxTrade` and records the trade as UNMATCHED, which
  starts matching.
- **Handles** `harbor.ViewSettlement`: records the trade, resets the filter to
  All, selects the trade, and scrolls its exception card into view.
- **Handles** `harbor.dev.ForceMismatch`: breaks `tradeId` if given, otherwise the
  most recent trade that is not MISMATCHED or FAILED. The forced reason is the
  same as a natural mismatch.
- **Broadcasts** `harbor.settlement` on every status change.
- **Publishes an alert** on MISMATCHED or FAILED:
  - severity critical
  - title "Trade <id> mismatched", or "Trade <id> failed to settle"
  - body "<SIDE> <amount> <PAIR> with <counterparty>: <reason or 'details
    differ'>", at most 140 characters
  - context: the trade
  - action `{label:'Resolve', intent:'harbor.ViewSettlement'}`
  - key `settlement:<tradeId>`, so two Post-Trade panels never raise the same
    break twice

**Layout**
1. **Toolbar**
   - "Post-Trade"
   - an info pill "N unmatched" and a critical pill "N exceptions"
   - a "Show" select: "All trades (n)", "Exceptions (n)", then each status with
     its count
2. **Exception queue** (region "Exception queue")
   - A horizontal strip of cards with a critical edge.
   - Empty: "No exceptions. Mismatched and failed trades appear here."
   - **Each card**
     - Header: trade id, SideLabel, amount and pair, a status pill, and a
       warning badge "Escalated" when escalated.
     - The reason, in the critical tone.
     - Table **Field | Ours | Theirs**. The differing row is emphasised, with
       "≠" after Theirs and screen-reader text "(differs)".
     - Buttons:
       - "Accept theirs" (MISMATCHED only) → MATCHED
       - "Resend" → UNMATCHED, then always matches
       - "Escalate" sets a flag and keeps the status. It is disabled once
         escalated.
     - Toasts: "Accepted their details for <id>", "Resent <id>", "Escalated
       <id>". On failure: "That could not be done" with the error.
   - The selected card is outlined.
3. **"Trades" grid**
   - Newest first. Single selection by click or arrow key.
   - Empty text "No trades with this status".
   - **Columns**: Trade, Executed ("YYYY-MM-DD HH:MM"), Pair, Side, Amount,
     Rate, Counterparty, Value date, Status, Exception.
   - **Status pills**: UNMATCHED info, MATCHED positive, MISMATCHED critical,
     CONFIRMED positive, SETTLED neutral, FAILED critical.
4. **Collapsible "Activity log (n)"**
   - Empty: "No activity yet" / "Matches, mismatches and every action taken on an
     exception are recorded here."
   - Entries, newest first: "HH:MM:SS **<trade>** <action> by <userId> ·
     <before> → <after>".
   - Actions: "Accepted their details", "Resent", "Escalated", "Matched",
     "Mismatch found", "Mismatch forced (dev)". Automatic events are by
     "system".
   - The log is append-only.
5. **Loading**: skeleton "Loading trades".

**Known limitation (keep it, do not "fix" it with shared state).** If Post-Trade
is closed and reopened by an alert action, it opens on the trade but has
forgotten a session-made break. App state is not persisted.

### 10.4 TCA — MEASURE (`runsInBackground`)

**Interop**
- **Listens** for `harbor.fxTrade` and records the trade (as matched), marking it
  "latest".
- **Listens** for `fdc3.instrument`, which sets the pair filter.
- **Listens** for `fdc3.timeRange`, which sets from and to.
- **Handles** `ViewAnalysis`: a trade context sets the pair to that trade's pair;
  an instrument context sets the pair.
- **Broadcasts** `fdc3.organization` `{id:{LP_ID}, name}` when a counterparty is
  selected.

**Toolbar**
- "TCA"
- a "Pair" select: "All pairs" plus every pair
- a badge "<from or 'start'> to <to or 'now'>" when a time range is set
- a ghost "Clear filters" button when any filter is set
- the note "Positive bps is a cost against arrival mid"

**Cards**
1. **"Slippage vs arrival"** (full width)
   - Summary: "N trades · average ±x.xx bps". When the latest trade is in view it
     adds " · latest **<id>** ±x.xx bps".
   - A scatter chart over time. The latest trade's dot is larger and in a
     distinct tone.
2. **"Cost by counterparty"**
   - A bar chart, with the selected counterparty's bar highlighted.
   - A table Counterparty | Trades | Avg bps. The counterparty name is a toggle
     button (`aria-pressed`) that selects it. **Select from the table, not the
     canvas**, so it works by keyboard.
3. **"Cost by method"**: bars for RFQ, RFS and ALGO.
4. **"Cost by time of day (UTC)"**: bars "07h" to "20h".
5. **"Worst ten trades"** (full width, a scrollable focusable region)
   - Columns: Trade, Executed, Pair, Side, Amount, Rate, Arrival mid,
     Counterparty, Method, Slippage (bps).
   - Sorted worst first. The latest trade's row is tinted.

**Rules**
- Bucket averages are **notional-weighted**, to 2 dp.
- Filters: pair, plus an inclusive from and to.
- **A new trade appears in "Slippage vs arrival" within 2 s of execution.**
- **Every chart has a text summary or table beside it,** because a canvas is
  invisible to assistive technology. Each chart has `role="img"` and a
  descriptive label.
- The y-range always includes 0.
- Charts redraw on a theme or density change.
- **Loading**: skeleton "Loading analysis".
- An empty filter shows "0 trades · average 0.00 bps" and empty charts.

### 10.5 Cash

**Interop**
- **Handles** `harbor.PlaceCash`. It matches the portfolio id or name to an
  account and selects it.
- No match shows the warning "That portfolio is not one of this desk's accounts".

**Toolbar**
- "Cash"
- a "Currency" select: "All currencies" plus each currency
- "N funds · compare up to 4 (k chosen)"
- "Policy: max 25% per fund · minimum rating AAm"

**Comparison strip** (when funds are chosen)
- One card per chosen fund, with "Remove" (labelled "Remove <fund> from
  comparison").
- Each card shows "7-day yield" (x.xx%), "Fund size" (x.xbn), "Rating" and
  "Cut-off" (HH:MM <Zone>).
- **At most four** funds can be compared. Once four are chosen, the other compare
  checkboxes are disabled.

**Deal ticket** (after "Deal" on a fund)
- **Title** "Subscribe to <fund>" or "Redeem from <fund>". Badge "<CCY> ·
  <rating>".
- **Fields**:
  - "Account" ("<code> · <name>")
  - "Action" (Subscribe or Redeem)
  - NumberInput "Amount (<fund ccy>)"
- **Line**: "<code> has <cash> of cash to place and holds <holding> in this fund."
- **Policy result**
  - Breach (`role="alert"`): "**Policy breach: <rule>.** <detail>". A breach
    blocks Submit and names the rule.
  - Pass: "Within policy: x.x% of <code>'s cash would be in this fund."
- **Actions**
  - Primary "Subscribe" or "Redeem". Disabled unless the policy passes and the
    app is connected.
  - Ghost "Cancel".
  - While disconnected, a critical pill "Disconnected: dealing is paused".
- **"Deal"** always starts a fresh ticket (Subscribe, no amount).
- **Submit**
  1. Update the holding.
  2. Add a row to **"Placed this session"** (time, account,
     "Subscribed"/"Redeemed", amount and CCY, fund; newest first).
  3. Show the toast "Subscribed|Redeemed <amount> <CCY>" / "<fund> for <code>".
  4. Clear the amount.

**Funds table**
- Sorted by 7-day yield, highest first. The dealt fund's row is tinted.
- **Columns**:
  - Compare (checkbox, "Compare <fund>")
  - Fund
  - Currency
  - 7-day yield
  - Fund size (bn)
  - Rating
  - Cut-off
  - **Closes in** ("Xh MMm" or "Xm", computed in the fund's time zone, skipping
    weekends, refreshed every 30 s)
  - "Deal"
- Empty: "No funds in this currency" / "Choose another currency to see funds."

**Policy check** (`checkCashOrder`; rules are checked in this order)
- **Account cash** = account AUM × **5%**. Amounts are treated as USD-equivalent.
1. Amount ≤ 0 → "Amount required" / "Enter an amount greater than zero."
2. Redeem more than held → "Cannot redeem more than is held" / "<code> holds <n>
   in this fund."
3. Subscribe to a fund rated below **AAm** (AAAm > AAm > Am) → "Minimum rating
   AAm" / "<fund> is rated Am."
4. Holding after the order over **25%** of cash → "Maximum 25% of cash in one
   fund" / "This would put x.x% of <code>'s cash in <fund>."

Holdings last for the session only.

### 10.6 Payments

**Interop**
- **Handles** `harbor.SendPayment`. It matches the organization id or name to a
  beneficiary and opens the form.
- No match shows the warning "That organization is not a saved beneficiary".

**Storage.** Payments are kept in **the Payments app's own localStorage**, keyed
`harbor.payments.<seed>`.
- Two-step approval needs a second user, and switching user reloads every app,
  so the payment has to outlive the reload.
- The shell never sees this state.

**Toolbar**
- "Payments"
- a warning pill "N awaiting approval"
- "Signed in as <displayName>"

**New payment form** (after "Pay" on a beneficiary)
- **Title** "New payment to <name>". Badge "<country> · <CCY>".
- **Fields**:
  - NumberInput "Amount (<CCY>)"
  - "Debit account" ("<code> · <base CCY>")
  - "Reference" (at most 35 characters)
- **Line**: "Pays <bank>, account ••••NNNN."
- **FX section**, when the beneficiary currency differs from the account currency
  - Button "Lock FX rate", which becomes "Re-lock rate" while a lock is valid.
    Disabled while disconnected.
  - **The lock lasts 30 s.** The rate is the live mid: the direct pair, the
    inverse pair, or a cross through USD. With no route, show the warning "No
    rate available for <base> to <CCY>".
  - Valid lock: "1 <base> = **rate** <CCY>". With an amount it adds " · debits
    about <n> <base>". It always ends " · held for Ns", counting down every
    second.
  - Expired: "The locked rate expired. Lock it again to submit."
  - None yet: "This payment converts <base> to <CCY>. Lock a rate before
    submitting."
- **Same currency**: "No conversion needed: the account is already in <CCY>."
- **Actions**: primary "Submit for approval" and ghost "Cancel".
  - Submit is enabled only with a beneficiary, a valid amount, a non-blank
    reference, a valid lock when FX is needed, and a connection.
- **Submit**
  1. Create `PAY-0001`, `PAY-0002`, … with status PENDING_APPROVAL, storing the
     maker and the locked rate.
  2. Show the toast "<id> sent for approval" / "A second person must approve it
     before it is sent."

**Payments table**
- Empty: "No payments yet" / "Choose a beneficiary below to make one."
- **Columns**: Payment, Beneficiary, Amount, From, Made by, Status, Decision.
- **Status pills**: "Awaiting approval" (warning), "Approved and sent"
  (positive), "Rejected" (critical).
- **Decision cell**
  - Already decided: "by <name>".
  - Pending, viewed by someone other than the maker: "Approve" and "Reject".
  - **Pending, viewed by the maker**: the text "Segregation of duties: the maker
    cannot approve their own payment." **in place of** the buttons.
  - Deciding twice shows the toast "This payment has already been decided."
- **Toasts**: "<id> approved and sent" and "<id> rejected". The decider and the
  time are stored.

**Beneficiaries table**: Name, Country, Currency, Bank, Account (masked), "Pay".
The selected row is tinted.

### 10.7 Research

**Interop**
- **Listens** for `fdc3.instrument` and **handles** `ViewNews`. Both set the pair
  and reset the open note.
- Choosing a pair in the app **broadcasts** `fdc3.instrument`. "All pairs" does
  not broadcast.

**Toolbar**
- "Research"
- a "Pair" select
- "N note(s)", plus " on <PAIR>" when filtered
- "Mock commentary, not investment research"

**Reader**
- **Note list** (labelled "Notes"), newest first. Each entry shows the title and
  "author · date". The open note has `aria-current` and is visibly selected.
- **The note itself** (an article, labelled "Selected note")
  - title
  - "<author> · published YYYY-MM-DD HH:MM UTC"
  - pair tag buttons (labelled "Pairs in this note"), with the active pair
    emphasised; clicking one chooses that pair and broadcasts it
  - summary
  - body
- With no selection, the first note shown is open.

**Empty state**: "Nothing published on <PAIR>" / "Choose another pair, or clear
the filter to see every note." with the button "Show all notes".

### 10.8 Partner News ("Wirefeed") — the third-party stand-in

This app **proves that a non-native app can be hosted and still join channels.**

- **It must not use** OneDS, app-kit, Harbor UI, Harbor tokens or Harbor mock
  data. It depends **only** on the agent client.
- **It has its own origin and its own stylesheet, and ignores the host theme.**
- **Exception to the OneDS rule.** This is the one app where raw colours and its
  own fonts are allowed. Log it in `GAPS.md` as intentional. Use a distinct
  newspaper look (for example a cream background, a serif face and a dark-red
  accent). It must still pass the accessibility scan.

**Own states**
- Standalone: "Wirefeed is designed to be embedded in a host desktop."
- Connect failure: "Wirefeed could not reach its host. Reload the panel to try
  again."
- Connecting: "Connecting…"

**Masthead**
- The "Wirefeed" logo.
- Meta: "Licensed to <displayName> · " followed by "linked to host channel" or
  "not linked to a channel". It follows `onChannelChanged`.

**Bar**: "All headlines", or "Headlines for EUR/USD" with a "Show all" button.

**Headlines**
- Invent them: at least 3 per pair. Each row shows the time ("Nm ago" or "Nh
  ago"), a pair tag and the headline.
- Clicking a tag filters to that pair **and broadcasts** `fdc3.instrument`.
- "Show all" clears the filter without broadcasting.

**Footer**: "Mock headlines for demonstration. Not real news."

**Interop**: listens for `fdc3.instrument` and handles `ViewNews`. Both filter to
that pair.

### 10.9 Interop Probe (dev tool, Probe A and Probe B on two origins)

It has the same connect states as app-kit. Its body is the shared probe
component, also used in-process as the Context Inspector.

**Header**
- the app title ("Connecting…" until known)
- "<displayName> · <role> · agent <version>"
- "seed <seed> · data <fingerprint>"
- the channel dot with "<Name> channel" or "No channel"

**Handles row**: a badge "handles <intent>" for each intent, or "handles no
intents".

**Buttons** (group "Send")
- **"Broadcast new order"**: a sample `harbor.fxOrder`. Ids count up, pairs
  cycle, sides alternate, 25m SPOT, NEW.
- **"Broadcast instrument"**
- **"Analyse order"**
- primary **"Execute order"**
- **"View news"**
- ghost **"Raise unhandled intent"**, which raises `harbor.NoSuchIntent`

These use the last order sent or received, or else a new sample.

**Status line** (`role="status"`): "<Label>: done", or "<Label>: <code>
(<message>)".

**Received log**
- Up to 30 entries, newest first. Each shows the time, a badge "context" or
  "intent", "<type> <id> <pair>", and "from <appId>".
- It listens to **all** context types and to its own intents.
- Empty: "Nothing received yet" / "Context broadcast on this panel's channel and
  intents routed to this app appear here."

---

## 11. Non-functional requirements

### 11.1 Performance

- The shell is interactive in **under 2 s** on a warm cache (6 panels restored,
  bell usable).
- **12 open panels with live prices hold 55+ fps.**
- Batch price updates **per animation frame**. Never set state per tick.
- Lazy-load background iframes (§7.5). Hidden apps pause their streams.

### 11.2 Accessibility (WCAG 2.1 AA)

- An automated axe scan (wcag2a, wcag2aa, wcag21a, wcag21aa) finds **no
  violations**. It runs on:
  - the shell, sign-in, library, palette, shortcut map, alert drawer with a
    toast, and interop log;
  - every app, including mid-flow states (live quotes, exception queue, policy
    breach, payment form);
  - Partner News and the Component Gallery;
  - **both themes**.
- Every control is **at least 24×24 px in both densities**, in the shell and in
  every app.
- Every action is reachable by keyboard. The shortcut map opens with `?`.
- Each panel is a labelled landmark. Iframes have titles.
- A button's accessible name contains its visible text, so speech users can say
  what they see.
- Scrollable areas are focusable.
- The live region rules are in §7.11.
- Buy and sell stay distinct under simulated protanopia, deuteranopia and
  tritanopia. Write a unit test for this against the OneDS tokens used.
- Contrast is 4.5:1 for text and 3:1 for UI, in both themes. Write a unit test
  against the tokens.

### 11.3 Resilience

- There is an error boundary per panel. An app crashing, or being blanked
  mid-conversation, does not disturb the agent or other panels. Reload rejoins
  the channel and receives the replayed context.
- A corrupt workspace falls back to the role template, and the bad file is kept
  for export (§8.5).
- **No leaks.** After five open-and-close cycles of several panels:
  - the agent's `stats()` is back to baseline;
  - the iframe count is unchanged;
  - the DOM node count is within 3%.

### 11.4 Auditability

- The interop log, alert history, shell audit trail and settlement activity log
  are append-only and exportable as JSON.
- Every state-changing shell action records the user, time, before and after.

---

## 12. Words

Every string in "quotes" in §5–§10 is UI copy. Use it exactly, including
punctuation (…, —, ·, typographic quotes).

- **Where OneDS writes it differently**, for example its own empty-state title
  style, keep Harbor's words and log the difference.
- **Invented data** (names, headlines, funds) is the only copy you may write
  yourself.
- **Never** use a real company, bank, fund, product or person's name, or a logo.

---

## 13. Test matrix (unit and end to end; pass every row before closing its run)

Write the end-to-end tests against **your** generated data. Read ids, counts and
names from the dataset or the UI rather than hardcoding values.

| # | Run | Test | Passes when |
|---|---|---|---|
| 1 | 1 | Theme and density | "Light theme" and "Comfortable density" switch the shell **and an iframe app** live. The grid row height grows. The MOCK badge is present. |
| 2 | 2 | Agent unit tests | Broadcast, late-joiner replay (excluding own contexts), app channels, intents with 0, 1 or 2+ handlers, remember choice, delivery timeout, open, entitlement denial, malformed context, origin drop, log entries. **≥ 90% line coverage** on `agent`, `schemas` and `mock-data`. |
| 3 | 2/4 | Iframes exchange context and intents (Admin bench) | Probe B on Green does not receive Probe A's Blue broadcast. Moving it to Blue replays the order. "Execute order" opens FX Execution with no dialog. The unhandled intent shows "Nothing can handle this". "View news" shows a resolver with 2 apps; remembering Partner News skips the dialog next time. The log shows broadcast, intent, channel and error rows. |
| 4 | 2/4 | Bad origin | An app served from an origin missing from its record's `allowedOrigins` is dropped and logged ("origin is not in allowedOrigins"). Its panel shows "<title> did not respond". Other panels are unaffected. |
| 5 | 2/4 | Frame policy | An origin no record names is not framed at all, and nothing is logged as dropped. |
| 6 | 3 | Same seed, same data | With `?seed=42` the fingerprint is the same in the shell and inside an iframe, and across reloads. Another seed differs. No seed gives `harbor`. Ticks advance. Each price has the right decimals. |
| 7 | 4 | Layout by keyboard and mouse | Using only the panel menu: Split right, Move to next group, Float and Close work. Rail click focuses (no duplicate); Shift-click duplicates. Every dev state renders, and Reload restores. Simulate disconnect shows the banner and "▲ Disconnected". |
| 8 | 4 | Pop out | A popped-out panel opens in its own window, reconnects, and receives broadcasts from the main window. |
| 9 | 5 | Round trip (golden path step 10) | Move a panel, change a channel, export, reset, import → layout, panels and channels are identical. The save status goes from "Role default…" to "All changes saved". It survives a reload. |
| 10 | 5 | Bad files | Schema version 9 → the "not supported" message. Bad JSON → "This file is not valid JSON." The workspace is unchanged. |
| 11 | 5 | Corrupt layout | The workspace falls back to the role template with the toast. "Export 1 damaged workspace" downloads the file. |
| 12 | 6 | New app from one record | A record added to `directory.json` appears in the rail and library, opens, and receives an intent. No shell change. |
| 13 | 6 | Library drag | Dropping a card in the middle of a panel adds it as a tab in that group. |
| 14 | 6 | Operations never sees FX Execution (step 11) | It is absent from the rail, library, palette and resolver. The probe's Execute → `AccessDenied` with no dialog. An imported Trader workspace shows "No access" in its slot with no iframe. |
| 15 | 7 | Golden path steps 1–7 | See §13.1. |
| 16 | 8 | Alert centre | Four forced mismatches → 4 unread but only 3 toasts, which persist past 5 s. Dismissing a toast leaves the alert. The tile count opens the drawer filtered. The Warning tab shows "No alerts match". The source filter works. Escape marks all seen. **"Resolve" with Post-Trade closed reopens it on that trade.** "Dismiss all" empties everything. |
| 17 | 8 | Session scope | Alerts raised by one user are gone after a user switch. |
| 18 | 9 | Palette | Each query in §7.8 gives the expected first result. Order actions run. "zzzz" → "Nothing matches". The theme command works. Operations sees no Execute options. "send payment" opens the form. |
| 19 | 9 | Cash | Compare is capped at 4. Each of the four policy rules blocks Submit and names the rule. Disconnect pauses dealing. |
| 20 | 9 | Payments | Submit waits for a rate lock. The maker sees the segregation-of-duties text. A second user approves → "Approved and sent" and "by <name>". |
| 21 | 9 | Channels drive Research, TCA and tiles | Clicking a pair on the Rates tile sets TCA's pair. Research on the same channel follows. "news <pair>" via the resolver filters Research. Tiles join the existing tile group ("That tile is already in this workspace"). A tile added with no group creates one, and the next tile joins it; both survive a reload. |
| 22 | 10 | Accessibility | §11.2: axe is clean everywhere, both themes. 24px targets in both densities. `?` works from the shell and from inside an app. F6 cycles the regions. Ctrl-Alt-arrows move between panels. |
| 23 | 10 | Performance | Under 2 s interactive. 12 panels at ≥ 55 fps. A hidden tab has no iframe until shown, except `runsInBackground`. |
| 24 | 10 | Resilience | Leak cycles return to baseline. A blanked app does not disturb the others, and Reload replays. |
| 25 | 10 | Audit | The exported trail has consecutive `seq` values and includes `session.start`, `panel.channel`, `preference.density`, `workspace.fork` and `connection.simulate` with the correct before and after. |
| 26 | 10 | **Full golden path** | §13.1 steps 1–12 in one spec. |

### 13.1 Golden path (one Playwright spec; the definition of done)

1. **Trader workspace.** Sign in as the Trader. "FX Trading" restores with six
   panels in five groups.
   - Pre-Trade shows "Select an order to see an estimate."
   - FX Execution shows "Waiting for an order".
   - Day cost shows "– bps".
2. **Filter by tile.** The "Orders awaiting execution" tile shows a count. Click
   it. The blotter count changes from "<all> of <all> orders" to the NEW count,
   and Status reads "Awaiting execution".
3. **Estimate.** Select an order on the most liquid pair. Pre-Trade shows that
   order's estimate **within 300 ms** ("x.xx bps", "n / 5").
4. **Execute.** Click "Execute via RFQ". FX Execution takes focus. The ticket is
   pre-filled and **locked** ("Locked to order <id>"), with **no editable
   field**.
5. **Fill.** Quotes stream, with exactly one marked Best. Accept the best. Above
   the threshold, the confirm dialog shows the amount in words. A fill toast
   appears. The live region announces "Trade <id> filled."
6. **Post-Trade.** It shows the trade UNMATCHED, then MATCHED. The awaiting count
   drops by one, the order leaves the blotter, and Pre-Trade shows "No longer
   open".
7. **TCA.** It shows the new trade as "latest" in "Slippage vs arrival" **within
   2 s**. The Unmatched tile goes up by one, and Day cost shows a number.
8. **Alert.** From the interop log, press "Force a mismatch".
   - A critical toast "Trade <id> mismatched" appears. Unread = 1. The Alerts
     tile shows critical = 1.
   - Click **Resolve**. Post-Trade comes forward with that exception selected,
     with exactly one differing field.
   - "Accept theirs" → MATCHED.
9. **Resolver.** Cmd/Ctrl-K → "news <most liquid pair>". The first result is
   "View news for <PAIR>". The resolver shows two apps. Pick Partner News. It
   shows "Headlines for <BASE>/<QUOTE>" in its own look.
10. **Round trip.** Move a panel, change a channel, export, reset, import. Layout
    and channels are identical.
11. **Operations.** Switch to Operations. FX Execution is absent from the rail,
    library, palette and resolver. The probe's Execute is denied.
12. **Interop log.** It contains:
    - broadcasts of the order and its estimate;
    - exactly one `harbor.ExecuteOrder` from Pre-Trade;
    - exactly one `harbor.fxTrade` broadcast from FX Execution;
    - settlement broadcasts;
    - exactly one critical alert;
    - one `harbor.ViewSettlement` from `shell#shell`;
    - one `ViewNews` to Partner News;
    - one `denied` `harbor.ExecuteOrder` for `u-ops`.

---

## 14. Only-OneDS check (per run, from `rebuild-all-designs.prompt.md` §5)

Search every file the run touched, except `apps/partner-news`.

- [ ] No Tailwind classes or utility class strings.
- [ ] No raw colours: `#`, `rgb(`, `rgba(`, `hsl(`, or palette names.
- [ ] No hardcoded `px`, `rem` or `em` for spacing, font size or radius. The
      exceptions are one-off component dimensions listed in `DECISIONS.md` (for
      example a sparkline's size).
- [ ] No icon library other than OneDS's. No `lucide-react`, `framer-motion`,
      `highcharts` or `devextreme`.
- [ ] Grid, chart, layout and tile-grid libraries are only the ones approved in
      `HARBOR-ONEDS-PLAN.md`, and themed only with OneDS tokens.
- [ ] Components read OneDS semantic tokens, never primitives.
- [ ] Typecheck, lint, unit tests, end-to-end tests and build pass.

Keep a running `GAPS.md`:

| Area | Harbor element | What OneDS lacks | What was built instead (from OneDS parts) | Proposed action |
|---|---|---|---|---|

Every composed or substituted element is listed. Nothing is substituted
silently.

---

## 15. Per-run report (in the PR description)

```
# Run <n>: <scope>

## Built
- <feature> → <files>

## OneDS mapping
- <Harbor element> → <OneDS component / token>

## Composed from OneDS parts (also in GAPS.md)
- <element> → <parts>, because <reason>

## Invented data
- <what was invented and where it lives>

## Tests
- §13 rows passing: <list>
- Coverage: agent <n>%, schemas <n>%, mock-data <n>%

## Decisions (also in DECISIONS.md)
- <one line each>

## Open questions
- <anything a person must decide>
```

---

## 16. Open decisions (answer at the top of the Run 0 PR)

1. **Docking layout.** Does OneDS have one with tabs, splits, floating groups,
   popout windows and serialisation? If not, approve Dockview themed with OneDS
   tokens.
2. **Grid and charts.** Which grid and chart libraries are approved alongside
   OneDS? (Harbor needs a canvas-speed chart and a grid with keyboard row
   selection.)
3. **Dark theme and density.** Does OneDS ship both? If not, which way should
   Harbor go?
4. **Channel colours.** Does OneDS have eight categorical colours that meet 4.5:1
   with a text colour? If not, approve adding eight channel tokens to the token
   layer.
5. **Monorepo.** Can Harbor live as its own workspace in the target repo, with
   one dev server per app? Separate origins are required for the security tests.
6. **Data.** Keep the 12 pairs, or a smaller invented set (at least 8, §0.1)?
