SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — two real browser tabs on keeper build `2d06dfbb1`

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

**Author:** Casey. **Branch:** `docs/two-tab-real-windows-2026-12-15`, cut from fresh
`origin/main` `2d06dfbb19aa1978e083a46a27ad07e4e238cf73`. Only docs, screenshots and the readiness
page changed; no code, wire, ask, deploy or register file was touched.

### What was walked

On 2026-12-15 the built keeper app was opened in the cloud browser in **two real tabs**, each at
390 × 844, on the same workspace `Two Tab Windows` and the same animal `Shared Doe` (`TT-1`,
Rabbit, Doe) with three photos (photo 1 cover). The build was made from fresh `origin/main`
`2d06dfbb19aa1978e083a46a27ad07e4e238cf73`: keeper entry `index-BEpy-hFc.js`, 376,545 B,
`dist/build.json` commit `2d06dfbb`, builtAt `2026-12-15T18:05:44.157Z`. The app was served from
`dist` with `npm run preview` on port 3021. This was two tabs in one Chromium cloud browser (a
Windows user agent), not two test processes and not a real phone.

Tab A and Tab B are two pages in the same browser context and storage. Every case below changed
the same fact in both tabs. The notice `Another tab changed the data.` appears with a `Dismiss`
control.

### The cases, word for word

| Case | What each tab typed or chose | Notice shown | Value after the other tab saved | Verdict |
| --- | --- | --- | --- | --- |
| 1. Animal weight (same animal, animal editor) | Tab A typed `5.25` in `Weight (decimal lbs)`; Tab B typed `6.50` in the same field. | Tab A Save Rabbit showed `Shared Doe (TT-1) saved.` and no notice. Tab B showed `Another tab changed the data.` and its Save Rabbit opened the inline block: `This animal changed in another tab.` / `Reload to see the newer version, then make your change again. Your typed entries are kept.` / `Changed here too: Weight.` with `Reload This Animal` and `Overwrite With My Edits`. | Tab A's save changed the header to `5 lb 4 oz`; Tab B kept `6.50` in the editor and `5 lb 4 oz` behind it. Tab B's Save Rabbit wrote nothing and kept its input `6.50`; Tab A stayed `5 lb 4 oz`. `Reload This Animal` changed Tab B's input to `5.25` and cleared the block. | **Kept the other tab's value and said so.** No silent overwrite. |
| 2. Care-log note | Tab A logged `Journal Note`, `Short summary` `Care Note A`, `Optional notes` `Tab A note`. Tab B typed `Care Note B` / `Tab B note`. | Tab A Save Entry showed `Journal Note logged.`. Tab B showed `Another tab changed the data.` while keeping its typed fields; the journal in Tab B showed `Weights & Care Journal (1 entry)` with `Care Note A`. | Both tabs ended with `Weights & Care Journal (2 entries)` containing `Care Note A` and `Care Note B` with their notes. After Tab B's Save Entry (toast `Journal Note logged.`), Tab A showed `Another tab changed the data.`. | **Kept both values and said so.** Care-log rows are add-only; neither note was overwritten. |
| 2b. Care-log weight (extra) | Tab A logged `Weight Check` with `Weigh A`, weight `5.50`; Tab B typed `Weigh B`, weight `6.75`. | Tab A showed `Weight Check logged.`. Tab B showed `Another tab changed the data.`, kept `6.75` and `Weigh B`, and its header changed to `5 lb 8 oz`. | Tab B Save Entry showed `Weight Check logged.`; both tabs showed `Weights & Care Journal (4 entries)` with `Weigh A` `5 lb 8 oz` and `Weigh B` `6 lb 12 oz`, `Start: 5 lb 8 oz (2026-12-15)`, `Latest: 6 lb 12 oz (2026-12-15)`, and the header `6 lb 12 oz`. Tab A showed `Another tab changed the data.`. | **Kept both entries and said so.** The latest weigh-in became current weight; no entry was lost. |
| 3. Photo caption | Tab A entered `Caption A` in `Photo caption` and left the field. Tab B typed `Caption B`. | Tab B showed `Another tab changed the data.` with its input holding `Caption B`. Tab B pressed Enter: no toast; Tab A then showed `Another tab changed the data.`. | Both tabs showed `Caption B` for the photo; Tab A's `Caption A` had been replaced by Tab B's later save only after Tab B showed the notice. | **Kept the other tab's value and said so.** Tab B saved after the notice; Tab A was told. No silent overwrite. |
| 4. Photo cover choice | Both tabs started with photo 1 as cover. Tab A selected photo 2 and pressed `Set as Cover`; Tab B selected photo 3 and pressed `Set as Cover`. | Tab A showed `Primary cover photo updated (available for pedigrees).`. Tab B showed `Another tab changed the data.` and its active photo 3 still read `Set as Cover`; photo 2 was now first with `Primary ★`. After Tab B pressed `Set as Cover`, Tab B showed `Primary cover photo updated (available for pedigrees).` and Tab A showed `Another tab changed the data.`. | After Tab A's save the cover was photo 2; after Tab B's later save both tabs showed photo 3 as cover (first in the gallery with the primary tag), and Tab A's photo 2 showed `Set as Cover`. | **Kept the other tab's value and said so.** Tab B's save replaced photo 2 with photo 3 after the notice; Tab A was told. No silent overwrite. |
| 5. Delete while the other edits its caption | Both tabs selected the photo captioned `Caption B`. Tab A pressed `Delete photo` and got the confirm `Delete this photo? This cannot be undone.`. Tab B typed `Caption B edit` into `Photo caption` and kept focus there. Tab A pressed `Yes, delete` while Tab B still held the typed draft. | Tab A showed `Photo removed.`. Tab B showed `Another tab changed the data.`. | Tab A showed `Animal Photos (2)` and its caption input was empty. Tab B also showed `Animal Photos (2)`, its gallery no longer had the deleted photo, its focus was still on `Photo caption`, and its input had changed from `Caption B edit` to empty. | **Kept the other tab's deletion and said so.** The unsaved draft was dropped with the deleted photo, not silently kept or overwritten. No silent loss. |

### What the two windows prove, and what they do not

In these real tabs, every weight, care-log, caption, cover and delete case kept the other tab's
saved value and told the editing tab `Another tab changed the data.`, or stopped the second animal
save with the inline `This animal changed in another tab.` block. **No case silently overwrote or
lost a value, so no defect was opened and no row was added to
`src/domain/humanAttentionRegister.ts`.** That register file was left untouched.

The photo caption, primary-cover and delete paths are covered on the landed tree: the two-tab photo
guard landed on 2026-12-15 in `62380b558` (`fix(photos): refuse stale two-tab photo caption and
primary writes`, ancestor of the tip) with the tests in
`src/hooks/__tests__/twoTabsPhotos.test.tsx`. The earlier release sentence calling those paths
last-wins is stale and was corrected in
[`../TAG_READINESS_2026-12-14.md`](../TAG_READINESS_2026-12-14.md).

This is a sequential two-tab walk on one desktop browser at 390 × 844; it is not a real phone, not
Safari or Firefox, and not every screen. The stale-tab race (a tab saving on its old copy before it
sees the other tab's write) stays pinned by the Node tests in `twoTabsPhotos.test.tsx` and
`twoTabsLeftovers.test.tsx`, not by forcing that timing in the two windows here.

### Screenshots (390 × 844)

All files are under `docs/screenshots/two-tab-real-windows-2026-12-15/`:

- `01-weight-conflict-tab-b-390.png` — Tab B's inline conflict block after the refused weight
  save: `This animal changed in another tab.` and `Changed here too: Weight.`.
- `02-care-note-after-a-save-tab-b-390.png` — Tab B after Tab A's note, typed note kept.
- `03-care-note-after-b-save-tab-b-390.png` — Tab B after its own note; both notes present.
- `04-care-note-after-b-save-tab-a-390.png` — Tab A after Tab B's note; both notes present.
- `05-photo-caption-tab-b-before-save-390.png` — Tab B's caption draft before saving.
- `06-photo-caption-after-b-save-tab-b-390.png` — Tab B after saving `Caption B`.
- `07-photo-caption-after-b-save-tab-a-390.png` — Tab A after Tab B's save.
- `08-photo-cover-after-a-save-tab-b-390.png` — Tab B after Tab A made photo 2 cover.
- `09-photo-cover-after-b-save-tab-b-390.png` — Tab B after its photo 3 cover save.
- `10-photo-cover-after-b-save-tab-a-390.png` — Tab A after Tab B's cover save.
- `11-photo-delete-while-b-edits-caption-tab-b-390.png` — Tab B after Tab A deleted the photo:
  `Animal Photos (2)`, typed caption gone.
- `12-photo-delete-tab-a-390.png` — Tab A after deleting the photo.

### Files touched

- `docs/agent/TAG_READINESS_2026-12-14.md`
- `docs/agent/state/two-tab-real-windows-2026-12-15.md` (this page)
- `docs/README.md`
- `docs/screenshots/two-tab-real-windows-2026-12-15/*.png` (12 files)

## PART 2 — FOR AI / DEVELOPERS

### Method and source anchors

- Build: `npm run build` on `2d06dfbb19aa1978e083a46a27ad07e4e238cf73`; `dist/build.json` records
  `"entry": "assets/index-BEpy-hFc.js"`, `"commit": "2d06dfbb"`, `"builtAt":
  "2026-12-15T18:05:44.157Z"`, `"dev": false`. Entry file size 376,545 B.
- Server: `PREVIEW_PORT=3021 PREVIEW_ALLOWED_HOSTS='wkamoyru98-3021.agent37.app' npm run preview`
  serving `dist`; the authorized preview URL was used in the cloud browser.
- Tabs: two page targets in the same browser context, marked with `window.name` `TAB_A` and
  `TAB_B`, each sized 390 × 844; each case activated one tab before clicking, read both, then
  switched. The delete case opened Tab A's confirm, typed the caption draft in Tab B, and sent
  Tab A's `Yes, delete` button click through Tab A's page while Tab B kept focus, so the delete
  landed with Tab B's input still focused. All other inputs and buttons were pressed normally on
  the visible tab.
- Weight conflict: `src/components/AnimalEditorModal.tsx` inline conflict block; the notice is
  emitted by `notifyOtherTabChanged` in `src/hooks/workspaceStore/usePhotoMutations.ts`.
- Photo guard: `62380b5580b2f2a972cb149b7cf6726646e1baaa` (2026-12-15T15:34:23+00:00), on `main`;
  tests `src/hooks/__tests__/twoTabsPhotos.test.tsx` (three cases) and
  `src/hooks/__tests__/twoTabsLeftovers.test.tsx` (four cases).
- Register: `src/domain/humanAttentionRegister.ts` was not modified; no silent loss was observed in
  these two real windows, so no row was opened. Another chat's pending money-answer change was not
  touched.

### Checks

Run on the branch after these docs edits: `npm run verify:gates` and
`npm run audit:docs -- --check`. No `src/`, `scripts/`, `public/`, `package*.json`,
`vite.config.ts` or `tsconfig*.json` file changed; no budget, ceiling, gate or deploy file changed.
