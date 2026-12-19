SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — two real browser tabs on keeper build `6375911d`

**Last-Edited Timestamp:** 2026-12-16
**Job:** TWO-TABS-AT-TIP-1
**Branch:** `proof/two-tabs-at-tip-2026-12-15`
**Base:** fresh `origin/main` `6375911df807e0dffafb3f2d43729535245718e5`

## PART 1 — FOR HUMANS

### Build walked

The keeper preview was built from fresh `origin/main`
`6375911df807e0dffafb3f2d43729535245718e5` with `npm run build` (exit 0), then served from
`dist` with Vite preview (`npm run preview`), not the dev server. `dist/build.json` read:

```json
{
  "entry": "assets/index-OOXgrb4w.js",
  "appVersion": "0.1.0-alpha.3",
  "builtAt": "2026-12-16T02:07:39.444Z",
  "commit": "6375911d",
  "dev": false
}
```

The entry file `dist/assets/index-OOXgrb4w.js` is 379,555 B.

### What was walked

On 2026-12-16 UTC the built keeper app was served on `127.0.0.1:3012` with Vite preview and walked
in headless Chromium `159.0.8154.6` (Playwright `1.65.2`) on Linux. Each path at each width got a
fresh browser context and empty Rabbit workspace (`My Workspace`) with one animal, `Shared Doe`
(`TT-1`, Rabbit, Doe), and **two real tabs** in the same context and storage, both open on the same
animal's profile. Console and `pageerror` listeners were attached to both tabs before their first
navigation; all six runs recorded zero console messages and zero page errors. Inputs and buttons
were pressed on the visible tab; the other tab was read after the write settled.

The two photos used for the add path were generated abstract 480×360 PNGs; no keeper data was used.

### The six readings

| Width | Path | What the second tab shows after the first tab saves | What the second tab then does, and what it says | What the keeper ends with | Verdict |
| --- | --- | --- | --- | --- | --- |
| 390 × 844 | Weight in the animal editor | Both tabs opened `Edit Shared Doe`. Tab A typed `5.25` in `Weight (decimal lbs)`; Tab B typed `6.50`. Tab A pressed `Save Rabbit` and showed `Shared Doe (TT-1) saved.`. Tab B showed the toast `Another tab changed the data.` with `Dismiss`; its editor stayed open with `6.50` still in the box, and the profile behind it changed to `5 lb 4 oz`. | Tab B pressed `Save Rabbit`. It wrote nothing, stayed open with `6.50`, and showed the inline block: `This animal changed in another tab.` / `Reload to see the newer version, then make your change again. Your typed entries are kept.` / `Changed here too: Weight.` with `Reload This Animal` and `Overwrite With My Edits`. Tab A stayed on `5 lb 4 oz`. Tab B pressed `Reload This Animal`: its input changed to `5.25` and the block cleared. | After closing the editor, both tabs showed `5 lb 4 oz`; opening `Edit` in Tab A read weight `5.25`, name `Shared Doe`, tattoo `TT-1`. **One whole record**, Tab A's value kept, no silent overwrite. | **Kept the other tab's value and said so.** The screen re-rendered behind the open editor; the record is whole. |
| 1280 × 900 | Weight in the animal editor | Same inputs (`5.25` in A, `6.50` in B). After Tab A pressed `Save Rabbit`, Tab A showed `Shared Doe (TT-1) saved.` and `5 lb 4 oz`; Tab B showed `Another tab changed the data.` with `Dismiss`, kept its editor open with `6.50`, and its profile behind the editor showed `5 lb 4 oz`. | Tab B pressed `Save Rabbit`: wrote nothing, kept `6.50`, and showed `This animal changed in another tab.` / `Reload to see the newer version, then make your change again. Your typed entries are kept.` / `Changed here too: Weight.` with `Reload This Animal` and `Overwrite With My Edits`; Tab A stayed `5 lb 4 oz`. `Reload This Animal` changed Tab B's input to `5.25` and cleared the block. | After closing, both tabs showed `5 lb 4 oz`; `Edit` in Tab A read weight `5.25`, name `Shared Doe`, tattoo `TT-1`. **One whole record**, Tab A's value kept. | **Kept the other tab's value and said so.** The screen re-rendered behind the open editor; the record is whole. |
| 390 × 844 | Care-log note | Both tabs opened `Log Weight / Care` and chose `Journal Note`. Tab A typed summary `Care Note A`, notes `Tab A note`; Tab B typed `Care Note B`, `Tab B note`. Tab A pressed `Save Entry` and showed `Journal Note logged.` with `Weights & Care Journal (1 entry)` and `Care Note A` / `Dec 16, 2026 · Journal Note · Tab A note`. Tab B showed `Another tab changed the data.` with `Dismiss`; its form stayed open with `Journal Note`, `Care Note B`, `Tab B note`, and its journal already showed `Weights & Care Journal (1 entry)` with `Care Note A`. | Tab B pressed `Save Entry` and showed `Journal Note logged.`. Both tabs then showed `Weights & Care Journal (2 entries)` with `Care Note A` / `Dec 16, 2026 · Journal Note · Tab A note` and `Care Note B` / `Dec 16, 2026 · Journal Note · Tab B note`. Tab A showed `Another tab changed the data.` with `Dismiss`. | Both tabs held the same **two whole entries** with both summaries and both notes; neither entry was half-written or lost. | **Kept both entries and said so.** The journal re-rendered in the second tab; the records are whole. |
| 1280 × 900 | Care-log note | Same inputs and `Journal Note` choice. After Tab A pressed `Save Entry`, Tab A showed `Journal Note logged.` and `Weights & Care Journal (1 entry)` with `Care Note A` / `Tab A note`. Tab B showed `Another tab changed the data.` with `Dismiss`, kept `Journal Note`, `Care Note B`, `Tab B note` in its open form, and its journal already showed `Weights & Care Journal (1 entry)` with `Care Note A`. | Tab B pressed `Save Entry` and showed `Journal Note logged.`. Both tabs showed `Weights & Care Journal (2 entries)` with `Care Note A` / `Dec 16, 2026 · Journal Note · Tab A note` and `Care Note B` / `Dec 16, 2026 · Journal Note · Tab B note`; Tab A showed `Another tab changed the data.` with `Dismiss`. | Both tabs held the same **two whole entries** with both summaries and both notes. | **Kept both entries and said so.** The journal re-rendered in the second tab; the records are whole. |
| 390 × 844 | Photo add | Both tabs started at `Animal Photos (0)`. Tab A added the first generated PNG. Tab A showed `Added 1 photo to Shared Doe (498.1 KB → 79.3 KB · saved 84%).`, `Animal Photos (1)`, `Stored footprint: 79.3 KB · Saved 84% (from 498.1 KB)`, `Cover Photo`, `480×360 · 79.3 KB (-84%)`. Tab B showed `Another tab changed the data.` with `Dismiss`; its gallery updated to `Animal Photos (1)` with `Cover Photo`. | Tab B added the second generated PNG. Tab B showed `Added 1 photo to Shared Doe (498.2 KB → 80.1 KB · saved 84%).`. Both tabs showed `Animal Photos (2)`, `Stored footprint: 159.4 KB · Saved 84% (from 996.3 KB)`, and `Cover Photo`; Tab A showed `Another tab changed the data.` with `Dismiss`. Tab B showed the one-time `Choose Your Primary Photo (Multiple Photos Uploaded)` card; Tab A showed `Primary Photo for Profile & Printed Pedigree`. | Both tabs ended with **two whole photos**, the same `Animal Photos (2)` heading, the same stored footprint, and the same cover photo. | **Kept both photos and said so.** The gallery re-rendered in the second tab; the records are whole. |
| 1280 × 900 | Photo add | Same start at `Animal Photos (0)`. After Tab A added the first PNG, Tab A showed `Added 1 photo to Shared Doe (498.1 KB → 79.3 KB · saved 84%).` and `Animal Photos (1)` with `Stored footprint: 79.3 KB · Saved 84% (from 498.1 KB)` and `Cover Photo`. Tab B showed `Another tab changed the data.` with `Dismiss`; its gallery updated to `Animal Photos (1)` with `Cover Photo`. | Tab B added the second PNG and showed `Added 1 photo to Shared Doe (498.2 KB → 80.1 KB · saved 84%).`. Both tabs showed `Animal Photos (2)`, `Stored footprint: 159.4 KB · Saved 84% (from 996.3 KB)`, and `Cover Photo`; Tab A showed `Another tab changed the data.` with `Dismiss`. Tab B showed `Choose Your Primary Photo (Multiple Photos Uploaded)`; Tab A showed `Primary Photo for Profile & Printed Pedigree`. | Both tabs ended with **two whole photos**, the same `Animal Photos (2)` heading, the same stored footprint, and the same cover photo. | **Kept both photos and said so.** The gallery re-rendered in the second tab; the records are whole. |

In every case the second tab's screen re-rendered after the first tab's save. The keeper's record
was whole in both tabs in every case; no half record and no silent overwrite were seen, so no
defect was opened and no row was added to `src/domain/humanAttentionRegister.ts`.

### Screenshots

All six are under `docs/agent/state/two-tabs-at-tip-2026-12-15/`:

- `390-weight-conflict-tab-b.png` (390×844) — Tab B's inline conflict block after its refused
  `Save Rabbit`: `This animal changed in another tab.`, `Changed here too: Weight.`, and the two
  buttons; its weight box still holds `6.50`.
- `390-care-log-two-entries-tab-b.png` (390×844) — Tab B's final `Weights & Care Journal (2 entries)`
  with `Care Note A` and `Care Note B`.
- `390-photo-add-two-photos-tab-b.png` (390×844) — Tab B's final `Animal Photos (2)` with the cover
  tag and both photos.
- `1280-weight-conflict-tab-b.png` (1280×900) — Tab B's editor with `6.50` still in `Weight (decimal
  lbs)` and the inline conflict block after the refused save.
- `1280-care-log-two-entries-tab-b.png` (1280×900) — Tab B's final `Weights & Care Journal (2
  entries)` with `Care Note A` and `Care Note B`.
- `1280-photo-add-two-photos-tab-b.png` (1280×900) — Tab B's final `Animal Photos (2)` with the
  `Added 1 photo…` toast, cover tag and both photos.

### What this proves, and what it does not

This proves the three paths on the built keeper app `6375911d` at 390 × 844 and 1280 × 900 in two
real browser tabs on the same workspace and animal, with the console open throughout: the second
tab shows what the first tab saved, the app names the cross-tab change in its own words, and the
keeper's record is whole. The older `TWO_TABS.md` paragraph that said care-log, Bench, archive and
cage writes were not compared is stale; it was corrected in
[`findings/TWO_TABS.md`](https://github.com/AskKim/buffy/blob/main/agent/archive/findings/TWO_TABS.md), and those paths were closed by `ac21514e9` (four
tests in `twoTabsLeftovers.test.tsx`).

It does **not** prove a real phone, Safari or Firefox, a simultaneous forced race between the two
tabs, or a cold reload/close-and-reopen check. The stale-tab race is pinned by the Node tests in
PART 2, not by forcing the timing in the browser here. Only photo add was walked on this tip; photo
delete, caption and primary-cover were walked on `2d06dfbb1` and are pinned by
`twoTabsPhotos.test.tsx`. Bench, archive, cage and parent-link paths were not walked in two tabs
here.

### Files touched

- `docs/agent/findings/TWO_TABS.md` — stale leftover-writes paragraph and old no-real-windows
  sentence updated.
- `docs/agent/state/two-tabs-at-tip-2026-12-15.md` — this page.
- `docs/agent/state/two-tabs-at-tip-2026-12-15/*.png` — six screenshots.
- `docs/README.md`, `docs/agent/README.md` — state page index rows.
- `docs/agent/team/LANDED.md` — landing line.

No app source, test, gate, budget, ceiling, deploy, workflow, `prompts/` or decision row changed.
Nothing came from a keeper's data and no wire entry was signed.

## PART 2 — FOR AI / DEVELOPERS

### Build and method anchors

- `npm run build` on fresh `origin/main`
  `6375911df807e0dffafb3f2d43729535245718e5`; `dist/build.json` has `commit: "6375911d"`,
  `entry: "assets/index-OOXgrb4w.js"` (379,555 B), `builtAt: "2026-12-16T02:07:39.444Z"`,
  `dev: false`.
- Served with Vite preview from `dist` (`npm run preview -- --host 0.0.0.0`,
  `PREVIEW_PORT=3012`, allowed local host `127.0.0.1`); the walk opened
  `http://127.0.0.1:3012/`. Not the dev server.
- Each path and width: fresh Playwright browser context, Getting Started → `Use My Workspace` →
  `Use Rabbit` → `empty` → `Finish setup`, `Register First Rabbit`, name `Shared Doe`, tattoo `TT-1`,
  sex `Doe`, then the same animal's profile in two page targets (`TAB_A`, `TAB_B`) sharing one
  context and IndexedDB/localStorage. `console` and `pageerror` listeners were attached to both tabs
  before the first navigation; the six runs recorded `0` console entries and `0` page errors.
- Weight path: both editors open before either save; `input[id$="-weight"]` is the
  `Weight (decimal lbs)` box in `Edit Shared Doe`; `_concurrentBase` conflict in
  `src/components/AnimalEditorModal.tsx` / `src/domain/animalConflicts.ts` / `saveAnimalAction` in
  `src/hooks/workspaceStore/useAnimalsCrud.ts`.
- Care-log path: `Log Weight / Care` form, type select `Care or weight log entry type` set to
  `Journal Note`, fields `Short summary` and `Optional notes`; rows are add-only and other tab's
  field survives through the queue pre-sync (`addCareLogAction` / shared workspace queue from
  `ac21514e9`).
- Photo add path: generated 480×360 PNG buffers using the hidden `input[type=file]` on the profile;
  `addOptimizedAnimalPhotosAction` in `src/hooks/workspaceStore/usePhotoMutations.ts` appends rows
  and emits `Added 1 photo to Shared Doe (...)`; the other tab gets the commit event and
  `Another tab changed the data.` from `useSnapshotReload.ts`.
- Exact words observed in the UI: `Another tab changed the data.` (toast with `Dismiss`),
  `This animal changed in another tab.` / `Reload to see the newer version, then make your change
  again. Your typed entries are kept.` / `Changed here too: Weight.` / `Reload This Animal` /
  `Overwrite With My Edits`, `Shared Doe (TT-1) saved.`, `Journal Note logged.`,
  `Added 1 photo to Shared Doe (498.1 KB → 79.3 KB · saved 84%).`, and
  `Added 1 photo to Shared Doe (498.2 KB → 80.1 KB · saved 84%).`.

### Node tests that pin the race

Focused run on this branch (no source or test edits):

```text
npx vitest run src/hooks/__tests__/twoTabsLeftovers.test.tsx \
  src/hooks/__tests__/twoTabsSameAnimal.test.ts \
  src/hooks/__tests__/twoTabsPhotos.test.tsx \
  src/storage/__tests__/crossTabLockAndReload.test.ts
→ 4 test files passed, 22 tests passed
```

- `src/hooks/__tests__/twoTabsLeftovers.test.tsx` (4 tests) — stale care-log weight, stale Bench
  weight, stale archive, stale cage, each against a newer name in the other tab; keeps the other
  tab's name and the new local field. Landed guard: `ac21514e9`.
- `src/hooks/__tests__/twoTabsSameAnimal.test.ts` (6 tests) — same-field save stops with
  `ConcurrentEditConflictError` and writes nothing; disjoint fields merge with
  `Merged concurrent updates (Name)`; two different animals both survive; one-click save keeps the
  first tab's edit; conflicting one-click save refuses with `Not saved. Another tab changed it.`;
  `Overwrite With My Edits` writes the keeper's copy. One-click guard: `993e02db6`.
- `src/hooks/__tests__/twoTabsPhotos.test.tsx` (3 tests) — stale caption keeps the other tab's
  caption; stale primary keeps the other tab's primary; caption save on a photo deleted in the
  other tab leaves no rows and sets `Another tab changed the data.`. Landed guard: `62380b558`.
- `src/storage/__tests__/crossTabLockAndReload.test.ts` (9 tests) — the one saved image and write
  epoch, Web Lock serialization, stale WASM read sync, silent commit delivery and the adapter's
  last-write behavior.

The Node tests simulate the stale-tab ordering with a memory adapter and mark it stale before the
mutation; the real tabs above were walked sequentially and did not force a simultaneous interleave.
The editor wording and reload button are also pinned by
`src/components/__tests__/animalEditor.deep.render.test.tsx`.

### Checks

Run on the branch after these docs edits:

- `npm run audit:docs -- --check` — OK, 3966 files scanned, 69 READMEs, 0 findings.
- `npm run verify:gates` — PASS.
- `npm run verify:agent-doc-links` — PASS, 1964 Markdown links across 353 files, 216 fragments matched.
- `npm run check:doc-claims` — PASS, 1227 sources read.
- `git diff --check` — clean.
- Focused Node checks above: 4 files, 22 tests passed.

No source, test, script, config, budget, ceiling, gate or deploy file changed.
