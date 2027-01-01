# `src/components/speciesHubBlocks/` — Species Hub Block Renderers

The block renderers split out of `src/components/SpeciesHubBlocks.tsx`. The screen keeps block order,
handlers and drag state; this folder only renders. Behaviour, wording, ids and test selectors stay the
same.

| File | Owns |
| --- | --- |
| `shared.ts` | Shared block types (`SpeciesHubBlockDeps`, `SpeciesHubTaskState`, `HubDragProps`), shared Tailwind classes and the block parameter types. |
| `tasksBlock.tsx` | The tasks block — header, List/Gantt switch, task print button, clear-outdated control, new task form, empty notices and Gantt branch. |
| `tasksBlockContent.tsx` | Task rows, quick checkoff trays (palpation, birth, weaning), action notices and the undo helper. |
| `otherBlocks.tsx` | The breedings, cages, shows and feed blocks, including the facility board, cage forms and the shows door. |

## What this module owns

- Screens: none of its own. It renders the reorderable blocks inside the species dashboard hub.
- Buttons and text: Add Task, List/Gantt, Clear outdated and overdue tasks; expand board, print QR cards, new cage form; Open Shows & Events; Open Breeding Lab; feed and cage status text.
- Data ownership: the dashboard host (`SpeciesDashboardScreen` / `SpeciesHubBlockMap`) owns block order and handlers. The store owns tasks, breedings, cages, shows and feed data. Cages use `@askkim/cages`; feed uses `@askkim/pedigree-feed`.
- Module flags: `dashboard` hides the whole dashboard route. Individual blocks are gated by `tasks`, `cages`, `shows` and `feed`; `qr-codes`, `p2p-sync` and `ics-calendar` gate smaller controls inside the blocks.
