# Keel — design system

The tokens and shared components every screen in `SCREENS.md` is built from. How a screen is put
together from them, whatever it is for, is in `FRAMEWORK.md`. Written as Phase 2 of the redesign;
the component notes below record what each build group then added.

## How this was derived

Two sources, with different jobs:

| Source | Decides |
| --- | --- |
| Reference screenshots (legacy app) | **What** is on a screen: sections, fields, columns, commands, states, and how a screen opens |
| Existing Keel (`keel.css`, `tokens.ts`, `ui.tsx`) | **How** it looks: colour, type, spacing, radius, motion |

The legacy skin (blue gradients, bevelled buttons, pictorial icons, greyed inputs for read-only
values) is not carried over. This is an interpretation of "the screenshot wins" and was agreed (see
[Decisions](#decisions)).

Every value below is one already in Keel's code. Where Keel uses several near-identical values, the
table names the one to keep.

## Tokens

### Colour

Colours are CSS variables set per surface in `keel.css`. A region takes a surface by carrying one
class, so components never have theme-specific classes.

| Token | Use | Paper | Ink |
| --- | --- | --- | --- |
| `white` | Surface | `#ffffff` | `#11161d` |
| `--k-canvas` | Behind the work panel | `#eef0f3` | `#0a0e13` |
| `neutral-50` | Hover on a surface, subtle fill | `#f8f9fa` | `#151b23` |
| `neutral-100` | Row rule, hover, search field | `#f1f3f5` | `#1a222c` |
| `neutral-200` | Border, divider, selected fill | `#e3e6ea` | `#242e3a` |
| `neutral-300` | Input border, strong rule | `#cfd4da` | `#334050` |
| `neutral-400` | Placeholder, empty value, decimals | `#9aa3ad` | `#5d6b7c` |
| `neutral-500` | Label, secondary text, icon | `#6b7480` | `#8492a3` |
| `neutral-600`–`800` | Body text, in rising emphasis | `#4b5560` – `#222a33` | `#a6b2c0` – `#dfe5eb` |
| `neutral-900` | Default text | `#141a21` | `#f0f3f6` |
| `neutral-950` | Headings, display | `#0a0e13` | `#fafbfc` |
| `keel` | The one accent: primary action, focus, posted | `#0a7d6c` | `#3ddbc0` |
| `keel-deep` | Accent on hover | `#07665a` | `#74e8d4` |
| `--k-on-accent` | Text on the accent | `#ffffff` | `#04201b` |
| `amber-500` / `700` | Waiting, warning (mark / text) | `#f59e0b` / `#b45309` | `#f5b02e` / `#f7c666` |
| `amber-50` / `200` | Warning message bar (fill / border) | `#fffbeb` / `#fde68a` | `#251c08` / `#57410f` |
| `rose-600` / `700` | Required mark, error, destructive | `#e11d48` / `#be123c` | `#fb7185` / `#fc8a9b` |
| `rose-50` | Error fill | `#fff1f2` | `#2a1218` |

Themes: **Day** (ink frame, paper work panel; default), **Night** (ink throughout), **Paper**
(paper throughout).

Rules:

- Colour means state. Teal is posted or primary, amber is waiting or a warning, red is an error, a
  negative or destructive, grey is deleted or disabled. Nothing is coloured for decoration.
- Selection and active rows are grey (`neutral-200`), with one exception: a selected table row is a
  pale teal (`#e9f5f2` paper, `#15302d` ink).
- Use `bg-white` and `neutral-*`; never `text-white` (white is the surface, and it is dark on ink).
- The legacy contextual tabs are green for a grid and yellow for a record. Keel marks a contextual
  tab with the accent only; the two kinds are told apart by their label.

### Type

| Token | Value | Use |
| --- | --- | --- |
| Sans | IBM Plex Sans 400 / 500 / 600 | Interface |
| Mono | IBM Plex Mono 400 / 500, tabular figures | Identifiers, figures, eyebrow labels |
| Display | Instrument Serif | Screen titles and the Today headline only |

| Size | Use |
| --- | --- |
| 10.5px mono, uppercase, 0.08em tracking (`k-eyebrow`) | Label above a figure or a section |
| 11px | Keyboard hint, menu heading, tooltip (11.5px in Keel today: use 11) |
| 12px | Field label, table header, mono identifier, small button |
| 13px | Body, table cell, input, button, menu item. The default |
| 22px mono | Headline figure in a tile |
| 26px display | Screen title |
| 44–56px display | Today headline only |

Weights: 400 body, 500 labels on controls and table headers, 600 panel titles. Figures are
right-aligned, tabular, with the decimals in `neutral-400` (`Num`). Zero is muted; empty is "—".

### Spacing

A 4px base (Tailwind's scale). Keel uses these steps, and no others should be added:

| Step | px | Use |
| --- | --- | --- |
| 0.5 | 2 | Between segmented buttons |
| 1 | 4 | Label to value; icon groups |
| 1.5 | 6 | Icon to label inside a control |
| 2 | 8 | Default gap between controls; control padding |
| 3 | 12 | Menu and button horizontal padding; panel rows |
| 4 | 16 | Panel padding; gap between fields in a form grid |
| 6 | 24 | Between panels; header padding |
| 9–10 | 36–40 | Between page sections (Today, record forms) |

### Size

| Element | Height |
| --- | --- |
| Small button, segmented item, pane control | 24 (`h-6`) |
| Toolbar button, small button with label, search field | 28 (`h-7`) |
| Button, input, select | 32 (`h-8`) |
| Menu item | 30 |
| Table row | 34 |
| Tab strip; panel header; table footer | 40 |
| Table toolbar; list row | 44 |
| Ribbon | 92 classic, 64 compact, 44 single line |
| Sidebar width | 240, or 48 collapsed |
| Section list width (record screens) | 208 |
| Menu width | 240 |
| Record form, maximum width | 980 |

### Radius, border, elevation, motion

| Token | Value |
| --- | --- |
| Radius | **0 everywhere** (repo rule) |
| Border | 1px `neutral-200`; inputs `neutral-300`; row rules `neutral-100` |
| Focus | 2px `keel` outline, 2px offset; inputs take a `keel` border and 1px ring |
| Elevation 1 | `shadow-sm`: buttons |
| Elevation 2 | `shadow-xl shadow-black/10`: menus, popovers |
| Elevation 3 | `--k-lift`: floating selection bar, dialogs, docked panels |
| Disabled | 40% opacity, `not-allowed` cursor |
| Motion | `k-rise` (320ms, 6px) when a screen or toast appears; 120ms opacity for controls that appear on hover. Off under `prefers-reduced-motion` |

Layers: screen content 0, sticky headers 20, floating bars 40, docked panels 50, dialogs 90,
menus 100.

## Components

**Have** is shared today. **Promote** exists in one or more screens as a local copy and must move to
shared before Phase 4. **New** is needed by the screenshots and does not exist.

Group 1 (built 11 December 2026) moved the record and form components to shared files:

| File | Components |
| --- | --- |
| `form.tsx` | `Field`, `ControlRow`, `TextInput`, `NumberInput`, `DateInput`, `Select`, `Checkbox`, `LookupField` |
| `record.tsx` | `RecordScreen`, `RecordHeader`, `StatusTag`, `RecordColumns`, `SectionList`, `FilledMark`, `RecordBody`, `SectionPane`, `Panel`, `PanelHeading`, `PanelNote`, `PanelRow`, `FormGrid`, `FooterBar`, `MessageBar` |
| `SubGrid.tsx` | `SubGrid` (also used for matrix grids), `EditableGrid` |
| `ui.tsx` | `IconButton` added; `Field` and `Card` removed |
| `panels.ts` | `setAllPanels`, used by the ribbon's Expander |

Group 2 (built 11 December 2026) added to the ribbon and menu:

- `Menu` in `ui.tsx` takes `items` on an item to open a submenu, one level deep. It opens on hover,
  click or Right arrow, closes on Left arrow, and flips to the left when there is no room.
- A ribbon command's `menu` in `ribbonData.ts` is its list of entries: a plain string has no screen
  yet, `id` runs a command, `items` is a submenu. `off` marks a command that is never available.
- Inside the overflow menu or a Single line dropdown, a command's menu becomes a submenu. A menu that
  already has submenus replaces the open menu instead, and its label ends with an ellipsis.

Group 3 (built 11 December 2026) added `SplitButton` to `ui.tsx`: a button joined to a narrow arrow
button that opens a `Menu` of related actions. It is used for Post on the transaction record
(`views/TransactionRecord.tsx`), the first screen built only from the shared record components.

Group 4 (built 11 December 2026) added no components. The security master's section list and its
contextual tab are now data per security type (`views/stockSections.ts`, `smfGroups` in
`ribbonData.ts`), and the common stock's sections (`views/SecurityMasterStock.tsx`) use only `form`,
`record` and `SubGrid`.

Group 5 (built 11 December 2026) added two props to shared components: `disabled` on `Segmented`,
and `getRowId` on `SubGrid` so a row's inputs move with it when rows are reordered.

Group 6 (built 11 December 2026) added `SideFrame` to `ui.tsx` (header, body, optional footer),
now used by the security preview, the notes panel and the new lookup panel. `LookupPanel.tsx` holds
the panel and `LookupHost`, which every `RecordScreen` includes; `lookupData.ts` holds what each
lookup searches and the `useLookup` hook. `LookupField` takes `lookup` (which list to search) and
`onPick`. The small-table options moved to `tableOptions.tsx` so the panel and `SubGrid` share them.

Group 7 (built 11 December 2026) added `StatusBar.tsx`, the 24px row at the bottom of the work
panel. The grid's row menu now uses the shared `Menu` (it was a Material menu), opens from the row's
button or a right-click, and has submenus. The row-limit warning uses `MessageBar`.

Record forms respond to their own width, not the window's: a form grid has three columns where its
panel is 576px or wider and two below, paired panels sit side by side where the form is 768px or
wider, and the record header shows its facts where the pane is 1024px or wider and its record kind
where the pane is 672px or wider. The status bar
warning uses `amber-700`, which every theme defines.

Framework pass (11 December 2026, see `FRAMEWORK.md`) moved the last local copies to shared files:

- `ui.tsx`: `Tile` (headline figure), `FilterChip`, `Toast`, `SelectionBar`, `Dialog` (the frame
  Quick find uses) and `ConfirmDialog`. `Num` colours negative amounts.
- `record.tsx`: `PanelBody`, `EditTag`, `DiscardDialog`; `MessageBar` takes one `action`;
  `RecordHeader` takes `named="hide"`; `RecordScreen` takes `onTouch`, called for typed changes and
  lookup picks.
- `useEdit.ts`: the read, edit and changed state every record shares.

Group 8 (built 14 December 2026) added what a user saves about grids, and the panels that shape a
table. The rules are in `FRAMEWORK.md`, "What a user saves".

| File | What it holds |
| --- | --- |
| `ColumnChooser.tsx` | `ColumnChooser`: the Columns side panel. Selected and Available lists, Add / Remove, reorder, locked pinned columns, the Column layout picker, and the field that saves a column layout |
| `QueryBuilder.tsx` | `QueryBuilder`: the advanced filter side panel. Conditions in All / Any groups, nested two deep, with a live match count |
| `query.ts` | The advanced filter's model, kept out of the UI: `Group`, `Condition`, operators per field kind, `matches`, `describe`, `prune` |
| `gridStore.ts` | Saved column layouts, grids and screen layouts, in the browser, with `useSaved()` so the grid, sidebar and Screen layout button update together. Owns the `keel.layouts` key that `layout.ts` used to |
| `SaveGrid.tsx` | `SaveGridPopover`: "Save grid to My grids", hung from the grid's Save button |

- `SplitButton` takes `faceDisabled` (disables the main button and leaves the menu available) and
  `title`. The grid's Save ▾ uses both.
- `LayoutIcon` takes `paneIndex`, to fill one pane of a saved layout by reading order.
  `savedPanes` in `layout.ts` lists what each pane of a saved layout shows, in that order.
- The sidebar section "My views" is now **My grids**. It holds the user's saved grids in their
  folders, and each saved screen layout as a folder of its grids.
- The tab strip's Layout button is now **Screen layout**, and lists the grids in each saved layout.
- The grid's header shows `StatusTag` "Not saved" while the grid differs from its saved state.

The tables below keep their original states and are a record of where each component came from.

### Shell

| Component | State | Notes |
| --- | --- | --- |
| Ribbon (`Ribbon.tsx`, `ribbonData.ts`) | Have | Tabs, groups, large and small commands, three densities, overflow, keyboard. Content is data |
| Ribbon menu | **New** | Flat list with icons, one level of submenu, disabled items. Build on `Menu`, which has no submenu today. Fills the ~48 menus in `SCREENS.md` |
| Contextual tab | Have | Add the transaction record's tab |
| Sidebar (`Sidebar.tsx`) | Have | Favourites, My grids (saved grids, and saved screen layouts as folders), Shared, System |
| Tab strip (`TabStrip.tsx`) | Have | |
| Status bar | **New** | One 24px row under the work panel: row count, warning, environment. Replaces the count in the table footer |
| Message bar | **New** | Inline, full width, above the content it is about. Tones: info, warning (amber), error (rose). Icon, text, close. Used by the row cap and the credit sections |
| Toast | Promote | Lives inside `Shell.tsx` |

### Table

One table for everything, built on Material React Table with `mrtDefaults()`.

| Component | State | Notes |
| --- | --- | --- |
| Main grid | Have | `TransactionsGrid`: toolbar, pill filters, column filters, advanced filter, pinned columns, selection bar, Save ▾ to My grids |
| Column chooser | Have | `ColumnChooser`, a side panel. Column layouts, reusable on any grid |
| Advanced filter | Have | `QueryBuilder` and `query.ts`, a side panel. The applied query shows as a chip in the toolbar |
| Sub-grid | Promote | A small table inside a form panel. `Table` and `RowsCard` in `PortfolioSetup.tsx` are the start. Needs: title, mini toolbar (reset, add, delete), row checkboxes, entry row, empty state, own scroll, checkbox and dropdown cells, optional row reorder |
| Matrix grid | Promote | Row labels down the side, a column per kind (`HedgeTable`). A sub-grid variant |
| Row context menu | Have | `Menu`; extend the grid's items to the 17 in the reference |
| Table toolbar button | Promote | `ToolButton`, and three local copies of an icon button (`Sidebar`, `SidePanel`, `TransactionsGrid`): one `IconButton` |
| Selection bar | Promote | Inside `TransactionsGrid.tsx` |
| Status | Have | `StatusChip` |

### Record screen

The layout shared by the transaction, security master and portfolio records (23 sections).

| Component | State | Notes |
| --- | --- | --- |
| Record header | **New** | Kind and title, identifier line (ID, type, currency), description, actions at the right. `SecurityBar` covers the identifier line for securities only |
| Section list | Promote | Two near-identical copies in `SecurityMaster.tsx` and `PortfolioSetup.tsx`. Needs: required mark, filled mark, **child sections** (indented under a parent), locked sections with a reason |
| Panel | Promote | `Card` (shared), `Panel` in `DetailAnalysis`, `Pane` in `PortfolioSetup`. One component: optional title, optional sub-headings, collapsible. The ribbon's Expander opens and closes all of them |
| Form grid | Promote | `Grid` exists twice. Two columns, 16px gap, labels above fields |
| Field | Promote | `Field` (shared, read and edit) and `F` (PortfolioSetup: error and hint). Merge: label, required, error, hint, read value |
| Footer bar | Promote | Save and Cancel pinned to the bottom, with the count of missing required fields. In `PortfolioSetup` and `SecurityMaster` |

### Form controls

| Component | State | Notes |
| --- | --- | --- |
| Button | Have | Primary, secondary, ghost, danger; two sizes. One primary per screen |
| Split button | **New** | Post ▾ on the transaction header |
| Text input | Promote | `inputCls` in `tokens.ts`; wrap as a component |
| Select | Promote | `Sel` twice and `Pick`, all native selects |
| Number input | Promote | `Num` in `PortfolioSetup` (name clashes with the shared `Num`); right-aligned, mono |
| Date input | Promote | Native date inputs, styled per screen today. 12 date fields in the reference |
| Checkbox | Promote | `Check` in `PortfolioSetup`; the table has its own square box in `tokens.ts`. One look |
| Radio group | **New** | One use (Cash section): reuse `Segmented` unless options are long |
| Lookup field | **New** | Code input, read-only name beside it, a button that opens the lookup. Six uses |
| Segmented | Have | |
| Menu | Have | Add submenus |
| Tooltip | Have | MUI, restyled in `tokens.ts` |
| Kbd, Num | Have | |

### Overlays

| Component | State | Notes |
| --- | --- | --- |
| Side panel | Promote | `SidePanel` (security preview) and `NotesPanel` each build their own frame. One frame: header, body, optional footer; floats over the content when the pane is narrow |
| Lookup panel | **New** | The side panel frame with a search row, a table and OK / Cancel |
| Dialog | Promote | `QuickFind` is the only one; extract the frame for confirmations |
| Popover | Promote | `LayoutPicker`, `SaveGridPopover` and the workbook switcher each position their own |

## How screens open

What the screenshots show, what Keel does today, and the agreed rule for the build.

| Kind of screen | Reference | Keel today | Agreed |
| --- | --- | --- | --- |
| Grid (a saved view) | Document tab | Tab | **Tab** |
| Record: transaction, security master, portfolio | Document tab with its own contextual ribbon tab | Tab. A security's screens share one tab; a row click previews in a side panel first | **Tab**, opened on demand; **side panel preview** from a grid row |
| New record | Document tab, in edit mode | Tab | **Tab** |
| Section of a record | Swaps in place | Swaps in place | **In place** |
| Choose a record to open ("View Portfolio") | A document tab holding one field | Not built | **Quick find**, not a tab: a tab for one field is the pattern to drop |
| Lookup from a field | Panel on the right of the work area, form dimmed | Not built | **Side panel**, modal to the form |
| Notes on a row | Not captured | Side panel | **Side panel** |
| Commands | Ribbon menu, row context menu | Same | **Menu** |
| Warnings about the content | Inline message bar | Not built | **Message bar** |
| Confirm, discard changes | Not captured | Toast with Undo; dialog only for discard | **Toast with Undo** where the action can be undone, **dialog** where it cannot |

In short: **tabs** for anything you work in, a **side panel** for anything you consult or pick from
while staying where you are, **dialogs** only to confirm what cannot be undone, and no drawers or
full-page takeovers.

## Decisions

Agreed on 11 December 2026.

1. **What "the screenshot wins" covers.** Taken here as content, structure and behaviour, with
   Keel's look kept.
2. **How screens open.** Tab, side panel and dialog, as in the table above. No drawers or full-page
   takeovers.
3. **View Portfolio as Quick find.** This departs from the screenshot, which opens a tab with one
   field.
4. **Read mode.** The reference shows read-only records as greyed inputs; Keel shows plain text with
   "—" for empty. Plain text is kept.
5. **Save and Cancel.** The reference puts them in the record header; Keel pins them to the bottom
   with the missing-field count. The footer is kept, with Modify, Post and Print in the header.
6. **Grid Display and Customize.** The reference has them on the ribbon; Keel moved them into the
   table toolbar. The table toolbar is kept.
7. **Status bar.** New, from the reference. It costs 24px of height on every screen.
8. **Contextual tab colour.** Accent only, in place of the reference's green and yellow.
