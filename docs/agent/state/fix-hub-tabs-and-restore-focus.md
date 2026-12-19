SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — the hub's tabs, the restore refusal's focus and the Pre-Restore Inspector at 390

**Last-Edited Timestamp:** 2026-12-14

## PART 1 — FOR HUMANS

**Chat:** Freebuff. **Branch:** `freebuff/b63fdfcc34a5918f916074f1`. **Commit:** `90333f2e4`.
**Landed:** through the Merge Train on 2026-12-14.

This is findings 8, 11 and 12 of the 2026-12-14 keeper walk
([the walk page](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/KEEPER_WALK_CALENDAR_AND_IMPORT_2026-12-14.md)) — the three the last
job left open on purpose.

### What a keeper met before

- **The tabs.** The hub's four section buttons looked like tabs. They had no arrow keys, all four sat
  in the Tab order, and nothing tied them to the section they showed.
- **A refused backup.** The sentence was clear — `"bad-backup.json" could not be read as a backup.
  Nothing in your workspace was changed…` — but focus fell to the page body, so the next Tab started
  at the top of the page.
- **The Pre-Restore Inspector.** `Cancel` also dropped focus to the page body, and
  `Confirm & Replace Workspace Data` sat at y 855–897 in an 844 px phone viewport, just below the
  fold.

### What a keeper meets now

- **The tabs.** One Tab stop. Left and Right (and Up and Down) move to the next or previous section
  and wrap; Home and End jump to the first and last. The section that shows follows the tab that has
  focus, and a screen reader hears which tab owns the panel it is reading.
- **A refused backup.** Focus lands on the sentence that says why. The next Tab reaches
  `Merge (.JSON / .ZIP)`, then `Restore / Replace (.JSON / .ZIP)`.
- **The Pre-Restore Inspector.** The page brings its confirm row into view when the preview opens, so
  `Confirm & Replace Workspace Data` is on screen without a hunt. `Cancel` returns focus to the door
  that opened the preview.

The words, the look, the section names and the flow are unchanged.

## PART 2 — FOR AI / DEVELOPERS

### The change

- `src/components/hub/HubHeader.tsx` — each tab gets `id="hub-tab-<section>"`,
  `aria-controls="hub-sections-panel"`, `tabIndex={active ? 0 : -1}` and one `onKeyDown`
  (`moveSectionTab`) that handles ArrowRight/ArrowDown, ArrowLeft/ArrowUp with wrap, Home and End:
  it sets `sectionView` and focuses the tab that now owns the selection.
- `src/components/ImportExportHubScreen.tsx` — the four section components are wrapped in one
  `<div id="hub-sections-panel" role="tabpanel" aria-labelledby={`hub-tab-${activeSection}`} tabIndex={-1} className="space-y-6">`.
  One panel region serves every tab (including `All Sections`), so no tab points at a missing id.
  The wrapper repeats the parent's `space-y-6`, so the gaps are unchanged.
- `src/components/hub/HubImportsPanel.tsx`:
  - the `role="alert"` refusal gets a ref and `tabIndex={-1}`, and an effect focuses it when
    `importError` changes to a new non-null value (a ref remembers the last value, so a section
    switch with an error already on screen does not steal focus);
  - the confirm row gets a ref and is scrolled into view (`block: 'center'`) when
    `pendingRestoreInspection` goes from none to some;
  - `Cancel` calls `cancelInspection`, which clears the preview and focuses the Merge or the Replace
    button by the preview's mode (`mergeButtonRef` / `replaceButtonRef`).

### Cost

No new module, no dependency and no new helper. The keeper entry chunk measured 382,028 B before and
after; boot stayed at 26 chunks / 1,190 KiB; `verify:bundle-budget` PASS both directions, largest code
chunk 374 KiB of the 374 KiB ceiling. The added code sits in the hub's own lazy chunk.

### The failing-first tests

Written first and run red (4 failed, the existing suites green), then made green:

| Finding | Test | Suite |
| --- | --- | --- |
| 8 | `keeps one tab in the Tab order and moves the selection with the arrow keys` | `hubHeader.render.test.tsx` |
| 8 | `ties each tab to the panel it controls, named by the selected tab` | `hubHeader.render.test.tsx` |
| 11 | `puts focus on the refusal sentence itself, so the reason is where the keyboard stands` | `importExportHubBackupRestore.render.test.tsx` |
| 12 | `brings the inspector confirm row into view and sends Cancel back to the door that opened it` | `importExportHubBackupRestore.render.test.tsx` |

### Checks seen

- `npx vitest run` on the three hub suites (`hubHeader`, `importExportHubBackupRestore`,
  `hubImportsPanel`) → 51 passed. The wider set (`__tests__/hub`, both calendar-import suites,
  `componentsBindingBacklogResiduals`, `importOutcomeMessages`,
  `saveFailureNotice.settingsPanels`) → 9 files, 152 tests passed.
- `npx tsc --noEmit` → clean. `npm run build` → exit 0. `npm run verify:bundle-budget` → PASS in both
  directions. `npm run verify:gates` → PASS.

### Walked in the browser at 390

A local build of `90333f2e4` on the Vite dev server, Chromium at 390 × 844:

| Step | Focus named | What moved |
| --- | --- | --- |
| Focus the selected tab | `All Sections` (`#hub-tab-all`, the only `tabIndex=0`) | — |
| ArrowRight | `01 · System Backup` | `aria-selected`, the panel's `aria-labelledby`, and the panel's content (only `#hub-section-backup` left) |
| End | `03 · Exporters` | selection and panel followed |
| Home | `All Sections` | selection and panel followed |
| ArrowLeft from the first tab | `03 · Exporters` | wrapped to the last tab |
| Choose `bad-backup.json` | the `role="alert"` sentence (`DIV`, `tabindex="-1"`) | refusal shown, nothing written |
| Tab, Tab | `Merge (.JSON / .ZIP)`, then `Restore / Replace (.JSON / .ZIP)` | the keyboard can act from the reason |
| Choose the app's own full backup | unchanged (`02 · Imports` tab) | the preview opened and the page scrolled itself; the confirm row sat at y 372–414 in 844 px |
| `Cancel` | `Restore / Replace (.JSON / .ZIP)` | preview closed, focus back on the door |

A screenshot at 390 showed the tab row looking as it did on the walk: same labels, same hints, same
selected fill, same height.

### Still open

- Kim's Android A16 tap loop is still not reproduced on this desktop baseline; her phone's build
  version is what would settle it, and this job did not wait on it.
- The walk's other open items were closed by the previous job (the `.ics` dialog, findings 2 to 6) —
  see [fix-ics-dialog-focus.md](./fix-ics-dialog-focus.md).
