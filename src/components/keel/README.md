# Keel — fund accounting workspace prototype

A ribbon-and-tabs accounting workspace, styled after Linear. Page: `src/pages/keel.tsx`.
All names, identifiers and figures are sample data.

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

- **One accent colour** (indigo `#5e6ad2`). It marks the primary action, focus and links on hover.
- **Colour means state.** Indigo check = posted, amber dashed circle = needs action, grey = deleted,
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

- **Groups.** Opening Detail Analysis, Transaction History or Security Master for a security puts
  the tab in a group named after that security. Click the group label to collapse it. Right-click
  to rename, recolour, ungroup or close.
- **Split view.** Three ways in: the Split view button, a tab's right-click menu, or drag a tab onto
  the right side of the workspace. Shift-click a Sec ID or a sidebar view opens it beside the
  current tab. Drag the divider to resize; double-click it to reset.
- **Focus.** In split view the pane with the indigo top line has focus. The ribbon follows it.
- Also: drag to reorder, pin, close others, tab search.

## Notes

Open from the ribbon (**Notes**, with a row selected), the row's ⋯ menu, or the note marker on a row.

- **A side panel, not a tab.** The legacy screen replaced the grid with a list and an empty form.
  Here the transaction stays in view, and clicking another row's marker switches the panel.
- **Rows show a note count.** A new Notes column marks which transactions carry notes. It sorts.
- **Notes read as a thread.** Memo type, subject, text, author and time are all visible without
  selecting a line first.
- **One composer** at the bottom adds a note or saves an edit. Ctrl / ⌘ Enter saves; Esc closes.
- **Delete has Undo**, so there is no confirmation dialog.
- In split view or a narrow window the panel floats over the grid instead of squeezing it.

## New portfolio

Open it from **Home → Portfolios → New portfolio**. It opens as a tab with its own contextual ribbon tab.

- **One primary action.** Save portfolio is pinned to the bottom. Next to it is a live count of the
  required fields still missing; clicking it jumps to them.
- **Required fields first.** All seven required fields sit in Portfolio detail. Three are pre-filled.
  The other sections are optional and start with defaults.
- **Locked sections explain themselves.** Mutual funds and Investor unlock when Type changes.
- **Errors appear next to the field**, after the first Save attempt, not in a dialog.
- **Lists start empty with an Add button** (divisions, segments, STIF elections, contacts) instead
  of blank grids.
- **Cancel asks before discarding** only when something was entered.

## Files

| File | Role |
| --- | --- |
| `Shell.tsx` | Frame, ribbon wiring, split panes, toast |
| `useWorkspace.ts` | Tab, group and split state (reducer) |
| `TabStrip.tsx` | Tab strip, context menus, drag and drop |
| `Ribbon.tsx`, `ribbonData.ts` | Ribbon component and its content |
| `Sidebar.tsx` | Views sidebar |
| `QuickFind.tsx` | Search palette |
| `views/` | Transactions grid and its notes panel, Detail Analysis, Security master, Transaction History, New portfolio, new-tab page |
| `tokens.ts`, `ui.tsx` | Tokens, MUI theme, Material React Table defaults, primitives |
| `data.ts` | Sample data |

## Assumptions to test with users

1. **Auto-grouping by security.** Chrome never groups tabs for you. Keel does, on the bet that
   users work one security across several screens.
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
