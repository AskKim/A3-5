SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper walk, 2026-12-15: The Herd screen

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

I walked the Herd screen itself as a keeper at phone width (390 × 844) and desktop width
(1280 × 900), on a fresh production build served locally with the keeper module defaults (no dev
banner, no Admin room, no Shows, no E-Legs, no Carrier Finder). Each size got its own fresh
workspace with Rabbit as the only species and an empty start (`Herd Walk 390` and
`Herd Walk 1280`). I added rabbits through the Herd's own `Register First Rabbit` / `Add Rabbit`
form: Active, Kit, Junior, Retired, Archived, Sold, Deceased and a soft-cull record, plus a
no-breed, no-tattoo rabbit, an archived `Zed`, and then 55 Active animals to see the many-animal
state. Every road was taken from the Herd screen without typing an address.

**Three small copy-truth defects are fixed on the branch in commit `36f508d20`** (red first, each
looked at in the browser at 390 and 1280): the `Active hides …` sentence never named records with
Herd Status `Archived`; the empty Archived view said only `Retired, sold and deceased records show
here.`; and the bulk button `Tick Sheet (12)` read like a count beside `Batch Print (1)`. The rest of
this page is for Kim.

### Findings, most important first

1. **Open, high — bulk delete says the animal is "gone for good" while the same animal stays listed
   in Archived, and the confirm step has no sentence about what goes with it.** Screen: Herd list →
   tick one animal → `Delete Selected` → `Confirm Delete (1)` → confirm, at 390 and 1280. The
   confirm step is only two buttons, `Confirm Delete (1)` and `Cancel`, with no warning, count of
   what goes, or mention of what stays (`390-12`, `1280-12`). After confirming, the toast said
   `Zed is gone for good. With it: none. Kits keep a marker. Backups: Hub → System Backup.`
   (`390-13`). Switching to Archived showed `Zed`, `ZD-012`, `· Archived`, `Buck · Dutch Black ·
   Archived` in the list (`390-14`, `1280-14`; Archived went from 4 to 5, `Viewing 1–1 of 1` with
   `Zed` searched). The code keeps a stub on purpose (`buildAnimalStub`: name, sex, colour, tattoo,
   birth date, registration, GC number, breed and parent links; status Archived), so the stub is
   not wrong — the words around it are. `Zed` having no photo or care log is why `With it: none.`
   **Register row: `decision-herd-bulk-delete-honesty`.**

2. **Open, medium-high — `Restore to Active` is offered on an Active selection and reports success
   while nothing changes.** Screen: Herd list, Active scope, tick `Juniper` (Active), press
   `Restore to Active` (`390-10`, `1280-10`). The toast said `Restored 1 animal back to Active
   herd.`; Juniper stayed in place with the same status and the scope stayed Active. Both `Move to
   Archived` and `Restore to Active` are shown in every scope and for every selection; moving and
   restoring a single record worked (`Moved 1 animal to Archived (retained for pedigrees).`, then
   `Restored 1 animal back to Active herd.`). A restore of a finished hard cull is also skipped in
   silence by the store while the toast still counts it. **Register row:
   `decision-herd-archive-restore-controls`.**

3. **Open, medium — the keeper build has no way to mark an animal for sale, so the Herd's For Sale
   chip, badge and catalog can never appear for a keeper-typed animal.** Screen: `Add Rabbit` /
   `Edit`, both widths. The only control, `Mark Available For Sale (Include in Breeder Showcase
   Catalog)`, is rendered only when `isAppRouteEnabled('pedigree-cards')` is true
   (`AnimalEditorModal.tsx:1175-1190`); `pedigree-cards` is hidden in the keeper build
   (`MODULE_STATUS`). In this walk the Herd showed no `For Sale` chip at all
   (`hasForSaleChip: 0`) and the editor's optional `ownership, cost, sale and cull` section had no
   sale toggle. The Herd chip and row badge exist for imported or restored data, but a keeper
   cannot create that state. **Register row: `decision-herd-for-sale-control-owner`.**

4. **Fixed `36f508d20` — `Active hides …` did not name records whose Herd Status is Archived.**
   Screen: Active scope, both widths (`390-04`, `1280-04`). With Wren saved as Herd Status `Archived`
   (and Old Ivy Retired, Cinder on the Cull list, Pepper Sold, Moss Deceased), the hint read
   `Active hides 1 retired, 1 cull-pending, 1 sold, 1 deceased.` while the status selector read
   `Active (10)` and `Archived (4)`: Archived held Wren, Old Ivy, Pepper and Moss, and Active hid
   Wren without naming it. The hint now counts the archived-only rest
   (`archivedCount - retiredCount - soldCount - deceasedCount`) and says
   `Active hides 1 retired, 1 archived.` in the simple case (`390-21`, `1280-21`); with all five
   kinds present the code lists all five, which this walk did not re-photograph after the fix. Red-first proof: new assertion in
   `src/components/__tests__/herdRegistry.render.test.tsx` failed on `1 archived` before the change.

5. **Fixed `36f508d20` — the empty Archived view named three kinds of record but the scope holds
   four.** Screen: fresh empty herd → Herd status `Archived`, both widths (`390-02`, `1280-02`;
   fixed copy in `390-20`, `1280-20`). The sentence said `No rabbit has been archived yet. Retired,
   sold and deceased records show here.`; a rabbit saved with Herd Status `Archived` does appear
   under Archived (Wren did in the seeded pass, `390-08`, `1280-08`). The sentence now says
   `Retired, archived, sold and deceased records show here.` Red-first proof: updated assertions in
   `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx` failed on the old sentence
   and pass on the new one.

6. **Fixed `36f508d20` — `Tick Sheet (12)` looked like a count of 12 ticks next to real counts.**
   Screen: tick one rabbit, both widths (`390-09`, `390-12`, `1280-09`, `1280-12`). The bulk bar
   read `1 Rabbit selected` then `Batch Print (1)`, `Tick Sheet (12)`, `Compare Rate of Gain (1)`.
   The `12` is the per-sheet capacity (the title says `up to 12 selected animals`), not the
   selection. The button now reads `Tick Sheet (up to 12)` (`390-21`, `1280-21`), so it no longer
   matches the count pattern of its neighbours. Red-first proof: updated expectation in
   `src/components/__tests__/herdBulkActionBar.test.tsx` failed on the old label first.

7. **Open, low-medium — `Sort: Ear Tattoo / ID` puts the untattooed animal first, while Breed and
   Newest DOB put blanks last; an empty breed and variety print `Doe · · Active`.** Screen: Active
   list, both widths. With `Tansy` saved with no tattoo, no breed, no variety, no birth date and no
   cage: Name (A–Z) put her between Sorrel and Zed; `Sort: Ear Tattoo / ID` put her **first**
   (`Tansy`, then `ARW-001`, `ARW-002`, `ARW-003`, `ARW-004`, `ARW-005`, `ARW-006`, `FB-015`,
   `ZD-012`, `ZO-013`); `Sort: Newest DOB` put her last and `Sort: Breed (A–Z)` put her last after
   the named breeds. Her row subtitle is `Doe · · Active` (and `Doe · · Unweighed` would follow)
   because the breed and variety are joined with a separator even when both are blank; the same
   double dot appears in the animal profile header. **Register row:
   `decision-herd-blank-sort-and-row-format`.**

8. **Open, low-medium — `Viewing 1–17 of 55` is the virtual window, not the rows on screen or a
   page.** Screen: 55 Active animals at 390 and 1280 (`390-15`, `390-16`, `1280-15`, `1280-16`).
   At 390 the region is 608 px tall against 5,173 px of rows and renders 17 row buttons; the footer
   read `Viewing 1–17 of 55`. Scrolled to the end it read `Viewing 37–55 of 55` with 19 rendered
   rows and `Back to Top` shown. At 1280 it read `Viewing 1–18 of 55`, then `Viewing 38–55 of 55`,
   with 18 rendered rows. The footer counts overscan rows that are not visible in the viewport and
   has no next/previous pages, so a keeper can read `17` as the number shown on screen. **Register
   row: `decision-herd-virtual-window-footer`.**

9. **Open, low — the search field's visible hint, accessible name and matching fields do not
   agree.** Screen: Herd toolbar, both widths. The empty field shows `Name, ID, breed…`; its
   accessible name is `Search Rabbit by name, Ear Tattoo, breed, variety, or cage`; the matcher
   also reads registration number, Grand Champion number and the internal record id (`a.id`). The
   field has no visible label (already recorded in the 2026-12-15 keyboard pass). With `FR-77`
   typed the empty card said `No rabbit records match this filter.` and offered `Clear Search
   "FR-77"` (`390-05`); when a chip filter leaves zero rows and the search is empty, the same
   sentence appears with no clear button, and `Clear Search` clears the text only, so a pressed
   chip can keep the list empty after the press. **Register row: `decision-herd-search-copy`.**

10. **Open, low — the backup alert and save toast push the Herd list below the fold at 390.**
    Screen: Herd screen at 390 on a fresh workspace (`390-04`, `390-05`). `No external backup
    exported yet` with its body, `Save to Vault`, `Open Backups` and `Snooze 24h` fills the top
    of the 844 px screen (about 170 px), and the saved toast sits under it; in the screenshot the
    first list row begins below the fold, and in the no-match state the `Clear Search` button sits
    behind the fixed bottom bar until the page is scrolled. The alert is the same on every screen; on Herd it sits above the
    list a keeper came for. At 1280 the first row is visible on open (`1280-04`). Layout choice;
    **register row: `decision-herd-backup-alert-above-list`.**

### What passes

- **Empty Herd, both widths:** `No rabbit in your herd yet. Add the first one to start.` with one
  visible `Register First Rabbit` button (no duplicate toolbar `Add Rabbit`); `Archived (0)` in the
  status selector and `No rabbit has been archived yet. …` under Archived with `Add Rabbit` in the
  toolbar (`390-01`, `390-20`, `1280-01`, `1280-20`). No sideways page scroll
  (`docScrollWidth` 390 = 390, 1280 = 1280).
- **One animal, both widths:** after saving `Juniper` / `ARW-001` the list shows `Select All Shown
  (1)`, `Juniper ARW-001`, `Doe · New Zealand Red · Active · Hutch H-01`, `4 lb 8 oz`,
  `COI 0.0% · 0/14`, and `Viewing 1–1 of 1` (`390-03`, `1280-03`). The status selector reads
  `Active (1)`, `Archived (0)`; sex and age chips read `Bucks (0)`, `Does (1)`, `Kits (0)`,
  `Juniors (0)`, `Adults (1)`.
- **Toolbar fit, both widths:** every control in the toolbar, chip bar, sort/view row, bulk bar and
  list card stays inside the viewport; the browser measurement found 0 buttons, selects, inputs or
  links past the right edge (390: 0, 1280: 0). The toolbar wraps onto more rows at 390 (search,
  status + chips, sort/view, then Bench + Add Rabbit) and fits in one line at 1280. No sideways
  scroll appears in the 55-animal state either (`docSW` 390 = 390, 1280 = 1280).
- **Search:** `dutch` matched Bramble, Clover, Fable and Zed (4 rows) at both widths; `ARW-003`
  matched Clover only; `Hutch H-02` matched Aster only; `FR-77` showed the no-match sentence and
  `Clear Search "FR-77"`, which restored the list.
- **Filter chips and live counts:** Active (10), Archived (4), Cull list (1) for the soft-cull
  record; `Bucks (5)`, `Does (5)`, `Kits (2)`, `Juniors (1)`, `Adults (7)`, `Needs Attention (1)`
  (the row carries `· Needs Attention`); `Does` showed the five does; pressing `Kits` replaced the
  sex chip with `Kits` (two kits: Bramble, Clover); a chip toggles off to `all`. Flag chips
  (`For Sale`, `Withdrawal`, `Conflicts`, `Sample`) stay hidden when their count is 0; the Cull
  list appears when a culled record exists.
- **Sort:** `Sort: Name (A–Z)` gave Aster, Bramble, Clover, Fable, Hazel, Juniper, Sorrel, Tansy,
  Zed, Zoe; `Sort: Newest DOB` gave the newest dates first and placed the undated Tansy last;
  `Sort: Breed (A–Z)` grouped Dutch, Mini Rex and New Zealand A–Z and placed the breed-less Tansy
  last; `Sort: Conflicts First` and `Sort: Withdrawal Clear Date` are offered and keep a stable
  order when nothing qualifies; `Sort: Default Order` restored the default list.
- **One breed at a time:** choosing `Herd view: One breed at a time` switched sort to `Breed
  (A–Z)` and showed `Breed`, `Not a herd boundary: every animal stays in this Rabbit herd.` and
  `All breeds (10)`, `Dutch (4)`, `Mini Rex (3)`, `New Zealand (2)` (`390-07`, `1280-07`).
  `Herd view: All breeds together` returned to the plain list.
- **Archived scope, both widths:** showed all four archived records — `Moss` (Deceased), `Old
  Ivy` (Retired), `Pepper` (Sold, kept there after the sold offload prompt) and `Wren` (Archived) —
  each with the `· Archived` badge, and `Viewing 1–4 of 4`; the toolbar's `Add Rabbit` remains
  available (`390-08`, `1280-08`).
- **Bulk selection and archive/restore, both widths:** the bar appears only when a row is ticked
  (`1 Rabbit selected`), lists `Batch Print (1)`, `Tick Sheet (up to 12)`, `Compare Rate of Gain
  (1)`, `Move to Archived`, `Restore to Active`, `Move to Species`, `Delete Selected` and `Clear`;
  the select-all checkbox is labelled `Select All Shown (N)`; archiving Zoe removed her from Active and put her
  in Archived, restoring her returned her to Active, and both toasts named the count and the
  retention reason (`390-09`, `390-11`, `1280-09`, `1280-11`).
- **Sold/Deceased offload prompt:** saving Pepper as `Sold` (and Moss as `Deceased`) opened
  `Offload photos & logs for Pepper?` with `Keep in Archived Tab` and `Offload photos and logs`;
  choosing `Keep in Archived Tab` left the record in Archived (`390-02-sold-offload-prompt`,
  `1280-02-sold-offload-prompt`).
- **Tab order, both widths:** from `Add Rabbit`, 26 Tab presses went to the `Select All Shown`
  checkbox, the `Rabbit herd list` region, each row's checkbox and row button in order, then the
  bottom bar / shortcut and page links; no keyboard trap appeared in that run (toolbar fields
  before `Add Rabbit` were not re-tabbed here). The row
  checkboxes are named `Select <name>` and the row button opens the full page.
- **Console and layout errors:** 0 console errors and 0 page errors at both widths in the seeded
  pass and in the fixed-copy pass.

### What this walk did not check

- A real phone, touch scrolling, the on-screen keyboard or a screen reader; the browser is headless
  Chromium with the account's desktop user agent.
- Another species, or the Herd under non-default module switches (only the keeper build defaults
  were walked; `genetics`, `shows`, `e-legs` and `leg-entry` are hidden there, so the Carrier
  Finder strip, E-Legs button and For-Sale showcase never appeared). The `For Sale` chip and catalog
  were therefore not exercised with live for-sale data.
- The contents of `Batch Print` and `Tick Sheet`, `Move to Species` beyond opening its button, the
  `Compare Rate of Gain` flow, opening a row's full page from this walk, a delete with photos, care
  logs, breedings or expenses linked (Zed had none), and restore after a refresh.
- The 390 screenshots with the backup alert present are at the top of the page; the no-match
  screenshot shows the message but not a scrolled-to-button state.

### Screenshots

Under `docs/agent/state/herd-walk-2026-12-15/`:

390 × 844:

- [Empty Herd](../../agent/state/herd-walk-2026-12-15/390-01-herd-empty.webp)
- [Empty Archived, before the copy fix](../../agent/state/herd-walk-2026-12-15/390-02-herd-empty-archived.webp)
- [Sold offload prompt after saving Pepper](../../agent/state/herd-walk-2026-12-15/390-02-sold-offload-prompt.webp)
- [One animal: Juniper](../../agent/state/herd-walk-2026-12-15/390-03-herd-one-animal.webp)
- [10 Active records with chips, hint and backup alert](../../agent/state/herd-walk-2026-12-15/390-04-herd-active-list.webp)
- [Search with no match: No rabbit records match this filter.](../../agent/state/herd-walk-2026-12-15/390-05-herd-search-no-match.webp)
- [Does filter followed by Kits: one chip at a time](../../agent/state/herd-walk-2026-12-15/390-06-herd-filter-does-kits.webp)
- [Herd view: One breed at a time, with Breed chips](../../agent/state/herd-walk-2026-12-15/390-07-herd-by-breed.webp)
- [Archived scope: Moss, Old Ivy, Pepper, Wren](../../agent/state/herd-walk-2026-12-15/390-08-herd-archived.webp)
- [Bulk bar with one rabbit selected: Tick Sheet (12) before fix](../../agent/state/herd-walk-2026-12-15/390-09-herd-bulk-one-selected.webp)
- [Restore to Active on an Active rabbit: toast says restored](../../agent/state/herd-walk-2026-12-15/390-10-herd-restore-active-noop.webp)
- [Archived scope bulk bar with Zoe selected](../../agent/state/herd-walk-2026-12-15/390-11-herd-bulk-archived-restore.webp)
- [Delete confirm step: Confirm Delete (1) / Cancel, no warning](../../agent/state/herd-walk-2026-12-15/390-12-herd-delete-confirm.webp)
- [Delete toast: Zed is gone for good. … Kits keep a marker.](../../agent/state/herd-walk-2026-12-15/390-13-herd-delete-toast.webp)
- [Zed listed in Archived after the delete, with the toast above](../../agent/state/herd-walk-2026-12-15/390-14-herd-deleted-stub-archived.webp)
- [55 Active records, top: Viewing 1–17 of 55](../../agent/state/herd-walk-2026-12-15/390-15-herd-many-top.webp)
- [55 Active records, bottom: Viewing 37–55 of 55 and Back to Top](../../agent/state/herd-walk-2026-12-15/390-16-herd-many-bottom.webp)
- [Fixed Archived empty sentence](../../agent/state/herd-walk-2026-12-15/390-20-fixed-archived-empty.webp)
- [Fixed Active hides hint and Tick Sheet (up to 12)](../../agent/state/herd-walk-2026-12-15/390-21-fixed-active-hint-and-bulk.webp)

1280 × 900:

- [Empty Herd](../../agent/state/herd-walk-2026-12-15/1280-01-herd-empty.webp)
- [Empty Archived, before the copy fix](../../agent/state/herd-walk-2026-12-15/1280-02-herd-empty-archived.webp)
- [Sold offload prompt after saving Pepper](../../agent/state/herd-walk-2026-12-15/1280-02-sold-offload-prompt.webp)
- [One animal: Juniper](../../agent/state/herd-walk-2026-12-15/1280-03-herd-one-animal.webp)
- [10 Active records with chips and hint](../../agent/state/herd-walk-2026-12-15/1280-04-herd-active-list.webp)
- [Search with no match](../../agent/state/herd-walk-2026-12-15/1280-05-herd-search-no-match.webp)
- [Does filter followed by Kits](../../agent/state/herd-walk-2026-12-15/1280-06-herd-filter-does-kits.webp)
- [Herd view: One breed at a time, with Breed chips](../../agent/state/herd-walk-2026-12-15/1280-07-herd-by-breed.webp)
- [Archived scope: Moss, Old Ivy, Pepper, Wren](../../agent/state/herd-walk-2026-12-15/1280-08-herd-archived.webp)
- [Bulk bar with one rabbit selected: Tick Sheet (12) before fix](../../agent/state/herd-walk-2026-12-15/1280-09-herd-bulk-one-selected.webp)
- [Restore to Active on an Active rabbit: toast says restored](../../agent/state/herd-walk-2026-12-15/1280-10-herd-restore-active-noop.webp)
- [Archived scope bulk bar with Zoe selected](../../agent/state/herd-walk-2026-12-15/1280-11-herd-bulk-archived-restore.webp)
- [Delete confirm step: Confirm Delete (1) / Cancel, no warning](../../agent/state/herd-walk-2026-12-15/1280-12-herd-delete-confirm.webp)
- [Delete toast: Zed is gone for good. … Kits keep a marker.](../../agent/state/herd-walk-2026-12-15/1280-13-herd-delete-toast.webp)
- [Zed listed in Archived after the delete, with the toast above](../../agent/state/herd-walk-2026-12-15/1280-14-herd-deleted-stub-archived.webp)
- [55 Active records, top: Viewing 1–18 of 55](../../agent/state/herd-walk-2026-12-15/1280-15-herd-many-top.webp)
- [55 Active records, bottom: Viewing 38–55 of 55 and Back to Top](../../agent/state/herd-walk-2026-12-15/1280-16-herd-many-bottom.webp)
- [Fixed Archived empty sentence](../../agent/state/herd-walk-2026-12-15/1280-20-fixed-archived-empty.webp)
- [Fixed Active hides hint and Tick Sheet (up to 12)](../../agent/state/herd-walk-2026-12-15/1280-21-fixed-active-hint-and-bulk.webp)

## PART 2 — FOR AI / DEVELOPERS

### Method and build

- Branch `freebuff/63a7bba1870a84040050725e`, started at `0b773c8b7`. Production build from this
  tree: `npm run build` (keeper base `/`, no dev preview), copied to `/tmp/herd-serve` and served
  on the chat's preview port with `vite preview --outDir /tmp/herd-serve --host 0.0.0.0 --port 3011`
  and `PREVIEW_ALLOWED_HOSTS=w5qqqyab6n-3011.agent37.app`. Entry hash checked with
  `node scripts/check-bundle-hash.mjs` (`assets/index-Ct429x-d.js` before the fix,
  `assets/index-BRyz2Q23.js` after).
- Driver: Playwright 1.65 `chromium.launch()` headless against `http://127.0.0.1:3011` directly,
  with the rootless libraries from `scripts/setup-browser-libs.sh` on `LD_LIBRARY_PATH`.
- Two fresh browser contexts per pass, 390 × 844 and 1280 × 900, no shared storage. Onboarding
  through the wizard: workspace name `Herd Walk 390` / `Herd Walk 1280`, Rabbit only (default
  checked), `getting-started-mode=empty`, `Finish setup`, then `/herd/`. The seeded roster had 15
  records: `Juniper ARW-001`, `Aster ARW-002`, `Clover ARW-003`, `Bramble ARW-004`, `Hazel
  ARW-005`, `Sorrel ARW-006`, `Tansy` (no tattoo/breed/variety/cage/birth, Needs Attention), `Old
  Ivy IVY-008` (Retired), `Wren WR-009` (Archived), `Pepper PP-010` (Sold, kept in Archived),
  `Moss MS-011` (Deceased), `Zed ZD-012`, `Zoe ZO-013`, `Cinder CI-014` (cull Soft), `Fable
  FB-015`; later 46 more Active records up to 55 Active.
- Local date 2026-12-15. Measurements and screenshots come from the same run; the `RESULT` JSON was
  read from the run log, not a unit test.

### Fixed findings, red first

| Fix | Source change | Red-first test | Browser proof (390 / 1280) |
| --- | --- | --- | --- |
| Active hides names Archived-status records | `src/components/HerdScreen.tsx` `hiddenFromActiveLabel`: `archivedOnlyCount = max(0, archivedCount - retiredCount - soldCount - deceasedCount)`, adds `${archivedOnlyCount} archived`, adds `archivedCount` to the memo deps | `src/components/__tests__/herdRegistry.render.test.tsx` new `setArchived` animal (status Archived, archived true) + `expect(hint).toContain('1 archived')` failed on `Active hides 1 retired, 2 cull-pending.` before the change | `390-21` / `1280-21`: hint `Active hides 1 retired, 1 archived.`; seeded all-five pass gave `Active hides 1 retired, 1 archived, 1 cull-pending, 1 sold, 1 deceased.` |
| Archived empty sentence names Archived-status records | `src/components/herd/HerdListCard.tsx` the `nothingArchived` sentence now reads `Retired, archived, sold and deceased records show here.` | `src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx` two expected strings updated to the new sentence and failed on the old text | `390-20` / `1280-20`: `No rabbit has been archived yet. Retired, archived, sold and deceased records show here.` |
| Tick Sheet cap label is not a count | `src/components/herd/HerdBulkActionBar.tsx` label `Tick Sheet (up to 12)` (title unchanged: `… up to 12 selected animals`) | `src/components/__tests__/herdBulkActionBar.test.tsx` clicks `Tick Sheet (up to 12)` and asserts no `Tick Sheet (12)` button; failed on the old label | `390-21` / `1280-21`: buttons `Batch Print (1)`, `Tick Sheet (up to 12)`, `Delete Selected`; no overflow (390 `sw=390`, 1280 `sw=1280`), 0 console/page errors |

Focused run after the fix: `npx vitest run src/components/__tests__/herdBulkActionBar.test.tsx
src/components/__tests__/herdRegistry.render.test.tsx
src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx
src/components/__tests__/herdSelectors.test.ts` — 4 files, 100 tests passed. `KNOWLEDGE_BASE.md`
was regenerated by `npm run knowledge:write` after the source change. Code commit `36f508d20`.

### Open findings: code anchors and measured cause

1. **Bulk delete honesty.** Confirm UI in `src/components/herd/HerdBulkActionBar.tsx` (the
   `confirmBatchDelete` branch renders only `Confirm Delete ({n})` and `Cancel`). Post-delete toast
   from `describeDeletedAnimals()` in `src/hooks/workspaceStore/useAnimalsCrud.ts:410-455`;
   `deleteAnimalsBatchAction` calls `adapter.deleteAnimalsBatch`, then saves `buildAnimalStub(a)`
   for every id (`useAnimalsCrud.ts:487-499`), then notifies the description. The stub keeps name,
   sex, colour, tattoo, birth date, registration, GC number, breed and sire/dam ids, sets
   `status: 'Archived'`, `archived: true`, and `deletedAtIso`; Archived scope uses
   `isAnimalArchived` so the stub lists. The profile delete uses a separate sentence in
   `src/components/AnimalEditorModal.tsx:133-148` (`… Animals below it keep a parent marker.`).
   Wording and data-policy decision; register row `decision-herd-bulk-delete-honesty`.
2. **Archive/Restore controls.** `HerdBulkActionBar.tsx` renders `Move to Archived` and `Restore to
   Active` unconditionally; `archiveAnimalsAction` in `useAnimalsCrud.ts:286-355` skips hard-culled
   animals with `continue` when `archived === false`, and still notifies
   `Restored ${n} animal(s) back to Active herd.` even when `updatedBatch` is empty. Behaviour and
   control-visibility decision; `decision-herd-archive-restore-controls`.
3. **For Sale owner.** `AnimalEditorModal.tsx:1175-1190` gates `AnimalEditorShowcasePanel` on
   `isAppRouteEnabled('pedigree-cards')`; `src/app/moduleHiderIds.ts` has `'pedigree-cards':
   'hidden'`. `HerdScreen.tsx` still builds the `For Sale` chip from `forSaleCount` and the card from
   `isAnimalAvailableForSale`. `decision-herd-for-sale-control-owner`.
4. **Blank sort order and row copy.** `src/components/herd/herdSelectors.ts:323-345`: `tattoo` uses
   `(a.tattoo || '').localeCompare(b.tattoo || '')`, so empty sorts first; `breed` explicitly puts
   empty last and `newest_dob` compares descending with empty at the end. Row subtitle in
   `src/components/herd/HerdListCard.tsx:165-170` joins `${a.breed} ${a.variety}` unconditionally.
   `decision-herd-blank-sort-and-row-format`.
5. **Virtual window footer.** `useVirtualWindow` (`src/utils/useVirtualWindow.ts`) returns
   `windowRange` start/end with overscan 8; `HerdListCard.tsx` prints `Viewing {startIndex + 1}–
   {endIndex + 1} of {filteredAnimals.length}`. Measured rendered row buttons: 17–19 at 390, 18 at
   1280, while the region viewport is 608 / 648 px and the rendered window includes overscan.
   `decision-herd-virtual-window-footer`.
6. **Search wording.** `src/components/HerdScreen.tsx` search input aria-label names name, Ear
   Tattoo, breed, variety, cage; placeholder `Name, ID, breed…`; `herdSelectors.ts:286-296` also
   matches `a.id`, `a.registrationNumber`, `a.grandChampionNumber`. Empty state in
   `HerdListCard.tsx` uses `No ${speciesName} records match this filter.` for both search and chip
   filters and renders `Clear Search "${query.trim()}"` only when the query is non-empty, calling
   `setQuery('')` only. `decision-herd-search-copy`.
7. **Backup alert above the list.** The alert is rendered by the shell (`No external backup
   exported yet` with `Save to Vault`, `Open Backups`, `Snooze 24h`) above `HerdScreen`; at 390 the
   alert + saved toast place the first row at y≈770 and the no-match `Clear Search` button behind
   the fixed bottom bar until page scroll. `decision-herd-backup-alert-above-list`.

### Checks run on the branch

| Command | Exit | Result |
| --- | --- | --- |
| Focused suites red first | 1 | 3 failed / 67 passed across `herdBulkActionBar.test.tsx`, `herdRegistry.render.test.tsx`, `herdScreenBulkAndFilters.render.test.tsx` |
| same focused suites + `herdSelectors.test.ts` after the fix | 0 | 4 files, 100 tests passed |
| `npx tsc --noEmit` | 0 | pass |
| `npm run build` | 0 | pass (keeper base `/`, precache 128 entries / 4417.44 KiB) |
| `npm run verify:chunks` | 0 | PASS — no new circular chunk imports, every bundle budget held; warnings: boot closure 25 under 29, boot allowlist stale for hidden modules (existing) |
| `npm run verify:gates` | 0 | PASS — every gate in this half is green (after `rules:load` and `knowledge:write`) |

Landing state: `origin/main` is green again from `16b14adab` (Preflight CI and Guardrails
success). This branch merged `origin/main` through `00d960ce8` on 2026-12-15, kept main's
`photoHydrationAndWorker.test.ts` and `componentsRoutesAndPanelsTailResiduals.test.tsx`
versions and main's Shows files, re-ran the full checks on the merged tip (full `bun run test`
8050 passed across 746 files; `npx tsc --noEmit` exit 0; `npm run build` exit 0 on the keeper
base `/`; `npm run verify:chunks` PASS; `npm run verify:gates` PASS), and lands through the
Merge Train from `freebuff/63a7bba1870a84040050725e`. This is also in the `bo` wire entry for
this walk.
