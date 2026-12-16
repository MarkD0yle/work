# Keel — fund accounting workspace prototype

A ribbon-and-tabs accounting workspace with its own visual identity: an ink frame around a paper
work panel and one teal accent. Page: `src/pages/keel.tsx`.
All names, identifiers and figures are sample data.

## Visual direction

The job is the daily close, so the interface is built around one question: how far has it got?

| Element | What it is | Where |
| --- | --- | --- |
| **Today** | The page a new tab opens on. The headline states the close as a sentence ("Eight to post before the books close."), with one primary action, Post all | `views/StartView.tsx` |
| **Close meter** | Posted out of total, always in view at the top of the sidebar | `Sidebar.tsx` |
| **Review waiting** | One click in the grid header filters to and ticks everything unposted, ready for Post | `views/TransactionsGrid.tsx` |
| **Selection bar** | Floats over the grid on an ink surface, with the count, the value selected, and Esc to clear | `views/TransactionsGrid.tsx` |
| **Figures** | Monospaced, tabular, with decimals stepped back so the magnitude reads first | `Num` in `ui.tsx` |

**Type.** Instrument Serif for the few display lines (view titles, issuer names, the headline), IBM
Plex Sans for the interface, IBM Plex Mono for identifiers, figures and the small uppercase labels.

**Themes.** Three, switched from the sidebar footer and remembered:

| Theme | Frame (sidebar, ribbon) | Work panel |
| --- | --- | --- |
| **Day** (default) | Ink | Paper |
| **Night** | Ink | Ink |
| **Paper** | Paper | Paper |

How it works: `keel.css` defines two surfaces, `.keel-ink` and `.keel-paper`. Each redefines the
neutral scale, white and the accent that Tailwind's utilities read, so a region changes surface by
carrying one class and no component has theme-specific classes. Rules that follow from this:

- Use `bg-white` and `neutral-*` for surfaces and text; they follow the surface.
- Use `bg-keel`, `text-keel`, `keel-deep` for the accent, and `text-(--k-on-accent)` for text on it.
  Never `text-white` (white is the surface colour, and it is dark on ink).
- Shadows use `shadow-black/…`, not a neutral.
- Menus and dialogs drawn on the page body take the work panel's surface (the shell sets it on `body`).
- Material React Table needs literal colours for its own hover and pinned-cell maths, so
  `makeMuiTheme(dark)` and `setTableMode(dark)` in `tokens.ts` carry the two sets.

**Motion.** Screens and toasts rise into place. This is off under
`prefers-reduced-motion`.

### References (Mobbin)

| Pattern taken | Where it is used | Reference |
| --- | --- | --- |
| Summary strip above the transactions table | Grid header | [Mercury](https://mobbin.com/screens/c7c12c94-89d5-4839-a58d-587a921ebcaf), [Origin](https://mobbin.com/screens/c1ebe916-c8fc-4678-a9df-50ec757a5034) |
| Decimals smaller or quieter than the integer part | `Num` | [Mercury](https://mobbin.com/screens/c7c12c94-89d5-4839-a58d-587a921ebcaf) |
| Dark floating selection bar | Grid | [Fey](https://mobbin.com/screens/25fa2e05-f01b-44a5-a2cd-d73ee2fdf905) |
| Dense dark terminal surfaces, uppercase mono labels | Night theme, labels | [Kraken](https://mobbin.com/screens/c26a5185-2683-4078-9f93-8fc6ddabafb6), [Origin](https://mobbin.com/screens/206ca1ac-9c43-4f86-82e8-98c0f24d1140) |
| Dark navigation beside a light work area | Day theme | [Airwallex](https://mobbin.com/screens/c19dc492-cf45-4853-b686-acec27c53faf) |
| Figure tiles | Today | [Monarch](https://mobbin.com/screens/c89734be-830c-48f3-b28e-a7d0de95f710) |

The structure below (sidebar, pill tabs, breadcrumbs, properties rail) still follows Linear.

The brief: keep the ribbon, the views sidebar and tabs; use Material React Table for grids; make
the interface minimal so attention goes to the work and the next action.

## Linear references (Mobbin)

| Pattern taken | Where it is used | Reference |
| --- | --- | --- |
| Grey canvas, borderless sidebar, one white work panel | `Shell.tsx` | [Issue list](https://mobbin.com/screens/46088879-314c-405c-88b5-eb7820c05efb) |
| Workspace switcher, section headers with a caret, soft grey active row | `Sidebar.tsx` | [Issue list](https://mobbin.com/screens/46088879-314c-405c-88b5-eb7820c05efb) |
| Pill tabs for views and filters | Ribbon tabs, tab strip, grid filters | [Active view](https://mobbin.com/screens/ab156146-c1ab-4b76-bba9-a4775ec49f79) |
| Breadcrumb view header | Every screen | [Saved view](https://mobbin.com/screens/b230cf2f-37bf-4621-8aab-e50003d63813) |
| Status as a circle icon, quiet mono IDs | Transactions grid | [Issue list](https://mobbin.com/screens/0ac97560-1aef-4907-a356-8c18c749437b) |
| Floating selection bar | Transactions grid | [Multi-select](https://mobbin.com/screens/980af8d9-c125-4164-90ed-727692cd6946) |
| Properties rail beside the content | Detail Analysis | [Issue detail](https://mobbin.com/screens/d0f8ebba-34b7-469c-a708-1069e55a3e02), [Project](https://mobbin.com/screens/f63720fa-32c2-42da-aa5a-9c8d2083053d) |
| White toast, bottom right, with Undo | `Shell.tsx` | [Issue created](https://mobbin.com/screens/ab156146-c1ab-4b76-bba9-a4775ec49f79) |
| Search across everything | Quick find (Ctrl/Cmd K) | [Search](https://mobbin.com/screens/a2f96ae5-202c-4747-a959-d33d7e5c0f72) |

One deliberate difference: Linear rounds its corners. This repo's rule is square corners, so Keel
keeps them square.

## Design rules

- **One accent colour** (teal: `#0a7d6c` on paper, `#3ddbc0` on ink). It marks the primary action, focus, posted, and links on hover.
- **Colour means state.** Teal check = posted, amber dashed circle = needs action, grey = deleted,
  red = negative or destructive.
- **Selection and active rows are grey**, not coloured.
- **One primary action per screen:** Post (grid), Run analysis (Detail Analysis), Modify (Security
  master), Run (history).
- **13px type.** Numbers are right-aligned with tabular figures. Zero is muted. Empty shows "—".

## Ribbon

Kept for the mental model: same tabs, same groups, same order.

### Three layouts

The user picks a layout from the button beside the collapse arrow. The choice is remembered.

| Layout | Height | What you see |
| --- | --- | --- |
| **Classic** (default) | 92px | Large buttons, stacks of three small commands, group names underneath. Closest to the legacy ribbon |
| **Compact** | 64px | Every command as a small icon-and-label button, in two rows. Nothing folded away |
| **Single line** | 44px | One row. Related commands fold into one dropdown per set |

The commands, their order and their groups are identical in all three. Only density changes, so
moving between layouts does not move anything.

### In every layout

- **One filled button per screen** for the primary action (Post on the grid).
- **No horizontal scroll.** Ribbon tabs and command groups that do not fit move into an overflow
  menu (»). Hidden items are removed from the tab order.
- **Keyboard.** The tab row and the command row are **one Tab stop each**, so Tab crosses the
  whole ribbon in two presses. Left / Right / Home / End move inside a row, and each row remembers
  the last button used.
- **Contextual tab** opens by itself when a screen gets focus. Commands are disabled until they can act.
- The ribbon can still collapse to the tab row.

### What moved from the ribbon to the table

Rule: **the ribbon acts on records, the table acts on itself.**

| Legacy ribbon command | Now |
| --- | --- |
| Refresh, Print, Export | Icons in the table toolbar (Export downloads a CSV of the filtered rows) |
| Layout | Table: show / hide columns, density, pinning, resize |
| Search | Table: search box, column filters, status pills |
| Private / Public Searches | Sidebar: My views and Shared |
| Save Grid Settings | Table: **Save view**, shown only when the view has changed |
| Post, Reverse, Delete | Stay on the ribbon; also on the floating selection bar |
| Detail Analysis, Transaction History, Security master | Stay on the ribbon; also on the row menu and double-click |

## Tables (Material React Table)

All tables share one set of defaults in `tokens.ts` (`mrtDefaults` and the MUI theme), so a change
there restyles every grid. What was changed to match Linear's lists:

| Material default | Keel |
| --- | --- |
| Sort arrows and a ⋮ menu on every column, which truncated the labels | Clean labels. The arrow shows only on the sorted column, or as a hint on hover |
| Per-column ⋮ menu | Removed. Hide, pin and filter live in the toolbar |
| Underlined filter inputs | Small outlined inputs that match the form fields |
| Drop shadows on pinned columns | One hairline on the scrolling edge; pinned cells are solid |
| Material check boxes | Small square boxes in the accent colour |
| Large outlined search box | Compact grey search field |
| Row ⋯ button on every row | Shown for the row you point at or focus |
| Material filled icons | The same thin-stroke icons as the rest of the app |
| Grey Material tooltips and menus | Dark compact tooltips; menus match the app's own |
| Density toggle | Removed. Rows have one height, so it did nothing useful |

## Tabs

### One tab per security (default)

In **Tabs** and **Vertical tabs**, the unit is the security, not the screen. Four securities are
four tabs, where the older model made twelve.

- **Preview first.** Click a grid row and its security shows in a panel beside the grid. Nothing
  opens, so nothing needs closing. J / K step through the list, Esc closes, and the panel's switch
  moves between Detail, History and Security.
- **Keep open** in the panel turns the preview into a tab named after the security. Double-clicking
  a row, or clicking its Sec ID, does the same in one step.
- **Screens switch inside the tab.** A bar at the top of a security's tab names it once and holds the
  Detail / History / Security switch. The tab's icon shows which screen it is on. Ribbon commands
  such as Transaction History change the screen of the security's tab; they do not add a tab.
- **Two screens of one security at once:** the button at the end of the bar shows the next screen
  beside the current one, as a split. This is the one case that still makes a second tab.
- **No automatic groups.** They existed to hold a security's three tabs together. Groups you make
  yourself still work.
- A preview belongs to the grid it came from, so changing tab closes it. With a layout of panes on
  screen, a row click changes the linked panes as before.

Spaces, Workbook and Side panel keep the older behaviour described below, for comparison.


- **Groups.** Opening Detail Analysis, Transaction History or Security Master for a security puts
  the tab in a group named after that security. Click the group label to collapse it. Right-click
  to rename, recolour, ungroup or close.
- **Pick several.** Ctrl / Cmd-click or Shift-click tabs, then show them together, group them or
  close them. Right-click a group to show its tabs together. Drag a group's label to move it, or
  drop it on the workspace to open the whole group.
- **Reopen.** Alt Shift T brings back the last tab, or set of tabs, you closed.
- Also: drag to reorder, pin, close others, tab search.

### Layouts

Several screens at once, as in a trading terminal. **Layout** in the tab strip has presets from
one to nine panes.

- **Choosing a preset** fills it with your open tabs, most recent first. Spare panes ask what to show.
- **Or drag a tab** onto a pane: the middle shows it there, an edge splits the pane. Dragging a
  pane's header moves it. Shift-click a Sec ID or a sidebar view opens it beside the current screen.
- **Each pane's header** changes the view or the security, fills the screen (or double-click it),
  and removes the pane. Removing a pane keeps its tab open; closing a tab removes its pane.
- **Resize** by dragging a divider, or with the arrow keys. Double-click makes the panes equal.
- **The tab shows where it is.** Tabs in the layout carry a small map with their pane filled in.
- **Other tabs still open alone.** Click any tab in the layout to go back to it.
- **Saved layouts** keep the arrangement and its contents. Three come with Keel: Daily close,
  Security review and All desks. Yours are stored in the browser.

| Keep panes in step | What it does | Default |
| --- | --- | --- |
| Security | Click a row and the security panes change to it, in place. The chain icon keeps one pane fixed | On |
| Row highlight | Point at a row to mark that security in other tables, and that transaction in History | On |
| Status filter | All tables show the same status | Off |
| Sideways scroll | Tables move left and right together | Off |

| Keys | |
| --- | --- |
| Alt 1–8, Alt 9 | Go to a tab; the last tab |
| Alt T, Alt W, Alt Shift T | New, close, reopen |
| Alt [ and Alt ] | Previous and next pane |
| Alt Enter | Fill the screen, or show all panes |

Saved views now list different rows (`inView` in `data.ts`), so tables side by side differ. Views
without a rule still list every transaction.

## Other ways to handle open screens

The menu at the right of the ribbon's tab row switches between five layouts, for comparison. The
choice is remembered, and `?nav=vertical`, `?nav=spaces`, `?nav=workbook` or `?nav=panel` selects one.

- **Tabs** (default). Described above.
- **Vertical tabs.** The same tabs, listed at the top of the sidebar under "Open" instead of in a
  strip. Everything above still works: groups (now folding headings), picking several, drag to
  reorder or onto a pane, right-click menus, layouts and shortcuts.
  - **No width is lost**, because the sidebar was already there. The strip's 40px goes back to the
    tables, and titles are no longer cut short.
  - **One list, not two.** Security Master and New portfolio have their own section lists. Those
    move under the screen's tab, so the screen gets another 208px.
  - **Collapsed sidebar:** tabs become icons, and section lists return to their screens.
  - **The Open list has a fixed height** (eight tabs by default) and scrolls past that, so the
    saved views below never move. Drag its lower edge to resize; the height is remembered.
  - **New tabs open at the bottom**, so the tabs above stay where they are. A screen for a security
    that already has a group still joins that group.
- **Spaces.** Modelled on Arc's sidebar. Vertical tabs, reorganised around three ideas.
  - **A space is a workspace for one job** (Daily close, Month-end, Security review). Each has its
    own pinned views, open tabs, groups and layout, and stays as you left it. Switch from the name
    at the top of the sidebar, the squares at the bottom, or Alt Shift 1–9. Add, rename and delete
    from the same menu. The same view open in two spaces is two separate tabs.
  - **A pinned view is its own tab.** Clicking it opens the view in that row. An open view is
    never listed twice. Closing it leaves the pin. Favourites are pinned in every space.
    Right-click a tab to pin it; right-click a pin to unpin.
  - **Everything else is temporary.** Unpinned tabs, usually screens opened from a row, list under
    Temporary with their security groups. **Clear** closes them all, with Undo. Nothing is closed
    on a timer, unlike Arc.
  - Pinned rows sit above the temporary ones, so opening a tab never moves them. The other saved
    views are under All views, folded by default.
  - Spaces and pins are kept in memory only: a reload brings back the three sample spaces.
- **Workbook.** Modelled on Excel: a security is a workbook and its three screens are sheets along
  the bottom. The name at the top lists and searches what is open. Each split pane changes sheet
  on its own. Splits stack top to bottom, so tables keep their full width.
  - **Compare** (two to four securities): tick rows in the grid, or use Compare in the top bar.
    Detail Analysis becomes one table with a column per security and the difference from the first.
    History and Security Master stack, with columns aligned and sideways scrolling in step.
- **Side panel.** Modelled on an email inbox: the grid stays put, and clicking a row shows its
  security in one panel beside it. Nothing is opened, so nothing needs closing. J / K step through
  the securities in the list's own order, Esc closes, and Recently viewed goes back.

## Notes

Open from the ribbon (**Notes**, with a row selected), the row's ⋯ menu, or the note marker on a row.

- **A side panel, not a tab.** The legacy screen replaced the grid with a list and an empty form.
  Here the transaction stays in view, and clicking another row's marker switches the panel.
- **Rows show a note count.** A new Notes column marks which transactions carry notes. It sorts.
- **Notes read as a thread.** Memo type, subject, text, author and time are all visible without
  selecting a line first.
- **One composer** at the bottom adds a note or saves an edit. Ctrl / ⌘ Enter saves; Esc closes.
- **Delete has Undo**, so there is no confirmation dialog.
- In a narrow pane or window the panel floats over the grid instead of squeezing it.

## New portfolio

Open it from **Home → Portfolios → New portfolio**. It opens as a tab with its own contextual ribbon tab.

- **One primary action.** Save portfolio is pinned to the bottom. Next to it is a live count of the
  required fields still missing; each name jumps to its field.
- **Required fields first.** All seven required fields sit in Portfolio detail. Only the period end
  is pre-filled. The other sections are optional and start with defaults.
- **Enter once.** The LEI comes first and fills the legal name, country and state. The short name
  follows the long name, and the accounting basis dates follow the inception date, until edited.
- **Nothing that records a decision is pre-set.** The chart of accounts starts empty and no basis
  starts as reviewed. Fiscal year end offers the usual dates as one-click choices.
- **Locked sections explain themselves.** Mutual funds and Investor unlock when Type changes.
- **Errors appear next to the field**, after the first Save attempt, not in a dialog.
- **Lists start empty with an Add button** (divisions, segments, STIF elections, contacts) instead
  of blank grids.
- **Cancel asks before discarding** only when something was entered.

## Files

| File | Role |
| --- | --- |
| `Shell.tsx` | Frame, ribbon wiring, panes, toast |
| `useWorkspace.ts` | Tab, group and layout state (reducer) |
| `layout.ts` | Layout tree, presets, saved layouts and sync settings |
| `LayoutPicker.tsx`, `Panes.tsx` | Layout menu; pane headers, empty panes, dividers, drop targets |
| `TabStrip.tsx` | Tabs, as a strip or a vertical list; context menus, drag and drop |
| `SecurityBar.tsx` | The bar and screen switch at the top of a security's tab |
| `Workbook.tsx`, `SidePanel.tsx` | The two alternatives to tabs; the side panel is also the preview beside a grid |
| `Compare.tsx` | Comparison of two to four securities |
| `analysis.ts`, `screens.ts` | Detail Analysis sample figures; the screens each security has |
| `spaceData.ts`, `Spaces.tsx` | Spaces: sample spaces; the switcher and pinned views |
| `NavSwitch.tsx`, `navMode.ts` | Switches between the five layouts |
| `sectionSlot.ts` | Lets a screen place its section list under its tab (vertical tabs) |
| `Ribbon.tsx`, `ribbonData.ts` | Ribbon component and its content |
| `Sidebar.tsx` | Views sidebar |
| `QuickFind.tsx` | Search palette |
| `views/` | Transactions grid and its notes panel, Detail Analysis, Security master, Transaction History, New portfolio, new-tab page |
| `keel.css`, `theme.ts` | The ink and paper surfaces; the three themes |
| `tokens.ts`, `ui.tsx` | Tokens, MUI theme, Material React Table defaults, primitives |
| `form.tsx` | Form controls: field, inputs, select, checkbox, lookup field |
| `record.tsx`, `panels.ts`, `useEdit.ts` | Record screen layout: header, section list, panels, footer bar, message bar; the edit state records share |
| `SubGrid.tsx` | Tables inside a record's form |
| `StatusBar.tsx` | Row count, row-limit warning, time and ledger, under the work panel |
| `LookupPanel.tsx`, `lookupData.ts` | The lookup panel a lookup field opens, and what each lookup searches |
| `tableOptions.tsx` | Options shared by the small tables in forms and panels |
| `views/SecurityMasterStock.tsx`, `views/stockSections.ts` | A common stock's security master sections and their list |
| `views/TransactionRecord.tsx` | One transaction: six sections, opened from a grid as a tab or in the side panel |
| `FRAMEWORK.md` | The rules every screen follows: screen types, how screens open, where commands go, states, feedback. Start here for a new screen |
| `SCREENS.md`, `DESIGN-SYSTEM.md` | Screen inventory and build queue; tokens and components |
| `data.ts` | Sample data |

## Assumptions to test with users

1. **One tab per security, previewed first.** The bet is that most look-ups are "check and move
   on", and that comparing two screens of one security is rare enough to live behind a split.
2. **Settings as a read-only properties list** on Detail Analysis assumes most runs use defaults.
3. **The "No price on file" warning** is an example of flagging data problems next to the figures
   they affect. The rule behind it needs input from accounting users.
4. **Status pill filters** assume "Not posted" is the most common reason to open the grid.
5. **A ribbon inside a Linear-style frame.** Linear has no ribbon; it relies on the command menu.
   The ribbon is the heaviest element on screen. Test whether users keep it collapsed.

6. **Seven required fields on one section.** The set-up screen assumes the other ten sections can
   wait until after the first save. Check this with the team that on-boards portfolios.

Only the Security master detail and Payment sections are built in full. On New portfolio, Mutual
funds and Investor are placeholders, and Save does not add the portfolio to the sample data. Ribbon
commands outside the five screens show a "not part of the prototype" message.
