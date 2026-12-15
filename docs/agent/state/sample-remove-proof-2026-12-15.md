SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Sample data in and out — keeper proof on the built app, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15
**Chat:** Freebuff (this chat)
**Branch:** `docs/sample-remove-proof-2026-12-15`, cut from `origin/main` at
`d1533fa3ad5e939e1b9ce91f7cf2d7a1ac41affb` (fetched fresh on 2026-12-15; landed `d1533fa3a`, the
sample-door chooser).
**Build walked:** a clean `npm run build` of that tree, keeper build at base `/`, entry chunk
`index-9qcZZw68.js` (376.54 kB). Nothing under `src/`, tests, gates, the readiness page, the wire,
the ask folder, deploy files or the live repo was touched.

## PART 1 — FOR HUMANS

This is a proof, not a fix. The 2026-12-14 release walk never captured a toast after removing
sample data, and the sample doors changed on `main` in `d1533fa3a` (one chooser now). So I walked
the sample data in and out again on the built app at **390 × 844** and **1280 × 900**, from a
clean workspace each time, and recorded what a keeper actually sees.

### Answer in one paragraph

At both widths a fresh workspace shows the dashed card with `Load a sample herd`. One press opens
a chooser (`Choose a species to load sample data`) with `Rabbit` and `Goat`. Picking `Rabbit`
loads only Rabbit: the card reads `Sample data: 327 records across 1 species` and
`293 sample animals`, and the status line reads
`Loaded sample data for Rabbit (293 sample animals).` The loaded-species card shows `Explore more`
(not `Add Goat sample data`); one press opens the same chooser with only `Goat`, and picking it
adds Goat: `Sample data: 653 records across 2 species` / `586 sample animals`, with
`Loaded sample data for Goat (293 sample animals).`

Removal is the card's own `Remove sample data — choose a species or all` menu →
`Remove all sample data` (`653`) → a confirmation panel →
`Remove sample data`. **A confirmation exists and a toast exists:** after the press the card's
status line reads `Removing 653 sample records. This can take a few seconds on a phone — keep this
screen open.`, the button reads `Removing…`, and a green page banner with role `status` shows
`Removed 586 sample animals and 653 sample records across 2 species. Your own records were not
touched.` (with a `Dismiss` button). The banner clears itself after 5 seconds; the card then shows
the same dashed empty card with `Load a sample herd`, and the menu and confirmation are gone.
The Dashboard then reports both species empty (`No rabbit records are logged yet.` and
`No goat records are logged yet.`). There is **no removal defect** to write down: the keeper gets
both a confirmation before the press and a plain account after it.

The words, counts and flow were identical at 390 × 844 and 1280 × 900. There were no console or
page errors at either width. The only difference is layout: phone has the bottom navigation and
desktop has the top navigation and a wider card row.

### What I pressed, at each width

A fresh persistent browser profile was used for each width. Getting Started: workspace name
`Sample Remove 390` or `Sample Remove 1280`; step 2 selected only Rabbit and Goat
(`2 of 11 selected. At least one species is required.`); step 3 chose `Add your first animal`
(empty mode). No sample data was loaded by the setup.

| Step | 390 × 844 | 1280 × 900 |
| --- | --- | --- |
| 1. Empty workspace | Card: `Trying things out? Load a sample herd to explore the screens — it is labelled and removable in one click.` Button: `Load a sample herd`. | Same words. |
| 2. Press `Load a sample herd` | Chooser heading: `Choose a species to load sample data`. Buttons: `Rabbit`, `Goat`. Nothing loaded yet; the card still has no count. | Same words. |
| 3. Pick `Rabbit` | Busy: button `Loading…`, card status line `Loading sample herd for 1 species. This can take a few seconds on a phone — keep this screen open.` Then card: `Sample data: 327 records across 1 species` / `293 sample animals. These are demo records, not your own — remove them whenever you like.` Page banner: `Loaded sample data for Rabbit (293 sample animals).` Buttons: `Open Rabbit herd`, `Explore more`, `Remove sample data — choose a species or all`. | Same words. |
| 4. Dashboard after Rabbit | `Rabbit Herd 293 (11 active)` · `Kindlings 2 active` · `Open Chores 5`. Goat view: `Goat Workspace Hub is Ready` / `No goat records are logged yet.` Home species badge: `SAMPLE · 327`. | Same words. |
| 5. Press `Explore more` | Chooser heading: `Choose a species to load sample data`. Only button: `Goat`. Card stays `327 records across 1 species` until a pick. | Same words. |
| 6. Pick `Goat` | Busy: button `Loading…`, card status line `Loading sample herd for 1 species. This can take a few seconds on a phone — keep this screen open.` Then card: `Sample data: 653 records across 2 species` / `586 sample animals.` Page banner: `Loaded sample data for Goat (293 sample animals).` Buttons: `Open Rabbit herd`, `Remove sample data — choose a species or all` (`Explore more` is gone). | Same words. |
| 7. Dashboard after Goat | Rabbit view: `Rabbit Herd 293 (11 active)` · `Kindlings 2 active` · `Open Chores 5`. Goat view: `Goat Herd 293 (11 active)` · `Kiddings 2 active` · `Open Chores 3`. Home badges: `SAMPLE · 327`, `SAMPLE · 326`. | Same words. |
| 8. Press `Remove sample data — choose a species or all` | Menu rows: `Remove Rabbit sample data 327`, `Remove Goat sample data 326`, `Remove all sample data 653`. | Same words. |
| 9. Press `Remove all sample data 653` | Confirmation: `Remove 653 sample records (586 sample animals) across 2 species? Only sample data is removed — your own and imported records are not touched. You can load the sample herd again later if you want it back.` Buttons: `Remove sample data`, `Cancel`. | Same words. |
| 10. Press `Remove sample data` | Busy: button `Removing…`, card status line `Removing 653 sample records. This can take a few seconds on a phone — keep this screen open.` Then page banner: `Removed 586 sample animals and 653 sample records across 2 species. Your own records were not touched.` (with `Dismiss`). Card returns to the dashed empty card: `Trying things out? Load a sample herd to explore the screens — it is labelled and removable in one click.` / button `Load a sample herd`. | Same words. |
| 11. After the banner clears (5 s) | No status line on the page. Same dashed empty card and `Load a sample herd`; menu and confirmation are gone. Home badges are gone. | Same words. |
| 12. Dashboard after removal | Rabbit view: `Rabbit Workspace Hub is Ready` / `No rabbit records are logged yet. Register your first buck or doe to start your own herd — or load a sample herd to try pedigrees and Master Task List cascading.` Goat view: `Goat Workspace Hub is Ready` / `No goat records are logged yet.` | Same words. |

### The two things a reader should not miss

- **A toast exists for the removal.** The release walk's missing toast is a capture gap, not a
  missing control. In this build `removeAllSampleDataAction` calls `notify(...)`, which writes the
  shell's transient `role="status"` banner, and the browser mutation observer caught it at both
  widths right after the press:
  `Removed 586 sample animals and 653 sample records across 2 species. Your own records were not touched.`
  The same banner pattern also confirms each load (`Loaded sample data for Rabbit (293 sample animals).`
  and `Loaded sample data for Goat (293 sample animals).`). The banner auto-dismisses after
  5 seconds.
- **The part-loaded button is `Explore more`, not `Add Goat sample data`.** The brief named
  `Add Goat sample data` for the part-loaded state, but the built app at `d1533fa3a` shows
  `Explore more` on the card with samples. One press opens the chooser listing only `Goat`; no
  button reading `Add Goat sample data` appeared anywhere in the walk. I recorded the words the
  screen shows and did not change anything.

### Screenshots

Both widths sit in [`sample-remove-proof-2026-12-15/`](./sample-remove-proof-2026-12-15/):
`01-empty-card`, `02-chooser-empty`, `03-rabbit-loaded`, `04-dashboard-rabbit`,
`05-chooser-goat`, `06-two-loaded`, `07-dashboard-two-rabbit`, `07-dashboard-two-goat`,
`08-remove-menu`, `09-confirm-remove-all`, `10-after-remove`, `11-empty-card-returned`,
`12-dashboard-empty-rabbit`, `12-dashboard-empty-goat` (each prefixed `390-` or `1280-`).

The after-removal banner at both widths:

![390 after removal: banner and empty sample card](./sample-remove-proof-2026-12-15/390-10-after-remove.png)

![1280 after removal: banner and empty sample card](./sample-remove-proof-2026-12-15/1280-10-after-remove.png)

The confirmation panel at both widths:

![390 confirm removal](./sample-remove-proof-2026-12-15/390-09-confirm-remove-all.png)

![1280 confirm removal](./sample-remove-proof-2026-12-15/1280-09-confirm-remove-all.png)

## PART 2 — FOR AI / DEVELOPERS

### Build and run

| Item | Value |
| --- | --- |
| Base | `origin/main` `d1533fa3ad5e939e1b9ce91f7cf2d7a1ac41affb` (`Merge remote-tracking branch 'origin/queue-1797355646669-de51563'`) |
| Branch | `docs/sample-remove-proof-2026-12-15` |
| Build | `npm run build` on the base; keeper build, base `/`, entry `index-9qcZZw68.js` (376.54 kB), PWA precache 127 entries (4,356.17 KiB) |
| Server | the `dist/` copy staged to `/tmp/sample-serve` and served over `127.0.0.1:3016` with SPA fallback |
| Browser | Playwright Chromium 159.0.8154.6, headless, `serviceWorkers: 'block'`, fresh persistent context per width, viewport `390×844` and `1280×900` |
| Workspaces | `Sample Remove 390`, `Sample Remove 1280`; Getting Started selected Rabbit and Goat only (`2 of 11 selected`), mode `empty` |
| Console | 0 console errors and 0 page errors at both widths |
| Driver | Scratch Playwright script in `/tmp` (not committed); it watched `[role="status"]`, `[role="alert"]` and busy button text with a `MutationObserver`, read the sample section and Dashboard, and took the 28 screenshots |

### Exact strings and DOM anchors

The card is `section[aria-label="Sample data"]` in `src/components/SampleDataNotice.tsx`; the load
chooser is `div[role="group"][aria-label="Choose a species to load sample data"]`; the removal menu
is `div[role="menu"][aria-label="Remove sample data options"]`; the post-menu confirmation is
`div[role="group"][aria-label="Confirm sample-data removal"]`. The transient page banner is the
`role="status"` block in `src/App.tsx` (rendered from `store.statusMessage`) and auto-clears after
5 seconds in `src/hooks/workspaceStore/useWorkspaceShellEffects.ts`.

| Thing | Observed words (both widths) |
| --- | --- |
| Empty card | `Trying things out? Load a sample herd to explore the screens — it is labelled and removable in one click.` / button `Load a sample herd` |
| Load chooser (first) | `Choose a species to load sample data` / buttons `Rabbit`, `Goat` |
| Load status line | `Loading sample herd for 1 species. This can take a few seconds on a phone — keep this screen open.` / button `Loading…` |
| After Rabbit | `Sample data: 327 records across 1 species` / `293 sample animals. These are demo records, not your own — remove them whenever you like.` / buttons `Open Rabbit herd`, `Explore more`, `Remove sample data — choose a species or all` |
| Rabbit banner | `Loaded sample data for Rabbit (293 sample animals).` |
| Explore more chooser | `Choose a species to load sample data` / button `Goat` |
| After Goat | `Sample data: 653 records across 2 species` / `586 sample animals. These are demo records, not your own — remove them whenever you like.` / buttons `Open Rabbit herd`, `Remove sample data — choose a species or all` |
| Goat banner | `Loaded sample data for Goat (293 sample animals).` |
| Remove menu | `Remove Rabbit sample data 327`, `Remove Goat sample data 326`, `Remove all sample data 653` |
| Confirmation | `Remove 653 sample records (586 sample animals) across 2 species? Only sample data is removed — your own and imported records are not touched. You can load the sample herd again later if you want it back.` / buttons `Remove sample data`, `Cancel` |
| Remove busy status | `Removing 653 sample records. This can take a few seconds on a phone — keep this screen open.` / button `Removing…` |
| Removal banner (toast) | `Removed 586 sample animals and 653 sample records across 2 species. Your own records were not touched.` / `Dismiss` (auto-clears after 5 s) |
| Dashboard after Rabbit | Rabbit: `Rabbit Herd 293 (11 active)` / `Kindlings 2 active` / `Open Chores 5`; Goat: `Goat Workspace Hub is Ready` / `No goat records are logged yet.` |
| Dashboard after both | Rabbit: same as above; Goat: `Goat Herd 293 (11 active)` / `Kiddings 2 active` / `Open Chores 3`; Home badges `SAMPLE · 327` and `SAMPLE · 326` |
| Dashboard after removal | Rabbit: `Rabbit Workspace Hub is Ready` / `No rabbit records are logged yet.`; Goat: `Goat Workspace Hub is Ready` / `No goat records are logged yet.`; Home badges absent |

Source anchors seen on this tree: the chooser and both load doors are in
`src/components/SampleDataNotice.tsx` (`loadSpeciesChooser`, the `Explore more` button and the empty
`Load a sample herd` button); `removeAllSampleDataAction` in
`src/hooks/workspaceStore/useSpeciesDataActions.ts` emits the observed removal sentence through
`deps.notify(...)` after `replaceSnapshot` and `reloadFromAdapter`;
`deleteSpeciesTestingDataAction` has its own per-species removal toast (`Deleted {species} testing
data (...)`), not walked in this pass. The page banner is `src/App.tsx` `store.statusMessage`
(`role="status"`, `Dismiss`); `useWorkspaceShellEffects.ts` clears it after 5,000 ms.

### What was checked

- `npm run verify:gates`
- `npm run audit:docs -- --check`
- No source, test, gate, ceiling, readiness, wire, ask, deploy or live-repo file was changed. This
  branch carries this page, its `docs/README.md` row and the 28 screenshots under
  `docs/agent/state/sample-remove-proof-2026-12-15/` only.

### What this proof does not cover

- Headless desktop Chromium 159 at the two viewports, not a real phone, touch input or screen
  reader. The screenshots are desktop-engine renders at phone width.
- The removal walked is the card's `Remove all sample data` door (both loaded species at once).
  The per-species menu rows (`Remove Rabbit sample data 327`, `Remove Goat sample data 326`) were
  read and screenshotted in the menu but not pressed separately in this pass.
- The 5-second banner is transient by design; the removal banner was captured immediately after
  the press and again after 5.5 seconds when it was gone.
