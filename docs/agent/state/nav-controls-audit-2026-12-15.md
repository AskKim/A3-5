SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# NAV-UNIFY-1 — nav controls audit, 2026-12-15

**Last-Edited Timestamp:** 2026-12-15

## PART 1 — FOR HUMANS

Kim, 2026-12-15: "our nav controls are all over the place, every screen has its own idea of back".

This page lists every keeper-facing screen in the built keeper app and the way back it offered on
2026-12-15, before the unify pass. "Keeper-facing" means a screen a keeper can open in the built
app (`npm run build`, keeper module switch). Screens behind a hidden module (Reports, Genetics,
Calendar, E-Legs, Journal, Judge, CRM, Feed, Economics, Growth, Shows) and the Admin room with its
pages (Admin is hidden in the keeper build and shows only in the owner's dev preview) are not
keeper-facing and were left alone.

What was wrong, in one place:

- Three different back button heights in the app: 24 px text link, 32 px in the pedigree trail,
  34 px on Bench, 40 px on Tasks and the animal record, 44 px on Settings, 38 px on desktop in
  the hub and Development headers.
- Seven different labels for the same idea: `Back`, `Back to Rabbit Herd`, `Rabbit Hub`,
  `Back to Rabbit Hub`, `Back to Home`, `Back to Settings`, `App Settings`.
- Three different placements: top-left, top-right, and below the chart.
- One screen (Settings) had two `Back` controls at once: the screen's own button and the top bar's
  Settings button, which turns into a green `Back` while Settings is open.
- Bench had two back controls (header and empty-queue card). Pedigree had a breadcrumb bar with a
  `Back` button below the chart and no back control at the top.
- Tasks said `Back to Home` but its destination is the species hub (`dashboard`).

### Keeper-facing screens and the way back before this pass

| Screen | Back control today | Label | Placement | Height (source class) | Destination |
| --- | --- | --- | --- | --- | --- |
| All Species (Home) | none | — | — | — | — (top-level screen) |
| Species Hub (Dashboard) | none as a back control | — | — | — | — (top-level screen). Its pairings block has a forward door `Open Breeding Lab` (`min-h-[38px]`) |
| Herd (list) | none | — | — | — | — (top-level screen) |
| Animal record (inside Herd) | button, `ArrowLeft` | `Back to Rabbit Herd` (`Back to <Species> Herd`) | top-left of the record header row | `min-h-[40px]` | Herd list (`setSelectedAnimalId(null)`) |
| Bench | button, `ArrowLeft` | `<Species> Hub` (no "Back to") | top-left of header card row beside the `QUICK UPDATES` badge | `min-h-[34px]` | Species hub (`dashboard`) |
| Bench, empty queue | second button in the empty card | `Back to Rabbit Hub` | centred in the empty-state card row | `min-h-[40px]` | Species hub (`dashboard`) |
| Breeding Lab | none | — | — | — | — (top-level screen) |
| Pedigree (at rest) | none in the top bar | — | — | — | — (top-level screen) |
| Pedigree (after exploring) | breadcrumb bar `Pedigree trail` with `Back` button and trail links | `Back` + animal name links | below the chart | `min-h-[32px]` (`Back`), `min-h-[30px]` (trail links) | previous explored subject (`handleJumpToHistoryIndex(len - 2)`) |
| Memo Pad | text-style link, `ArrowLeft` | `Back to Rabbit Hub` | top-left above the title | `min-h-[24px]` | Species hub (`dashboard`) |
| Tasks | button, `ArrowLeft` | `Back to Home` (wrong place word) | top-right of the header row | `min-h-[40px]` | Species hub (`dashboard`) |
| Settings | button, gear icon (no arrow), `aria-label="Back to your home page"` | `Back` | in the header card action group: under the title at 390, beside `Open All` and `Hide Top Panel` at wide widths | `min-h-[44px]` | All Species (`home`) |
| Settings, top bar | shell Settings button flips to a filled `Back`, gear icon | `Back` | right side of the global top bar | `min-h-[44px]` phone / `sm:min-h-[38px]` desktop | previous route (`store.goBack()`) |
| Import / Export Hub | button, `ArrowLeft` + gear | `App Settings` (not a back word) | right group of the hub header card (wraps left under the description at 390) | `min-h-[44px]` phone / `sm:min-h-[38px]` desktop | Settings (`settings`) |
| Development | button, `ArrowLeft` | `Back to Settings` | first button in the header card's right action group | `min-h-[44px]` phone / `sm:min-h-[38px]` desktop | Settings (`settings`) |

Sizes in the same bar: Settings header carried a 44 px `Back`, a 40 px `Open All` and a 40 px
`Hide Top Panel`; Development carried a 34 px `Open All Sections` beside its 38/44 px buttons.

### What this pass changes

- One shared control, `src/components/BackControl.tsx`: `ArrowLeft` + label, same look, 44 px
  tall (`min-h-[44px]`), top-left of the screen's top bar.
- One label rule: `Back` when the control returns to the screen's one obvious parent screen;
  `Back to <Place>` when the destination is not the obvious parent, or is not a single parent
  screen.
- No screen keeps a second one-off back link or breadcrumb. Destinations stay as they were.

## PART 2 — FOR AI / DEVELOPERS

### Screens in this pass (all keeper-facing)

| File | Control now | Label | Destination |
| --- | --- | --- | --- |
| `src/components/herd/AnimalProfileView.tsx` | `BackControl` | `Back` | `store.setSelectedAnimalId(null)` (Herd list) |
| `src/components/BenchScreen.tsx` | `BackControl` | `Back to <Species> Hub` | `onBackToHub` (`dashboard`) |
| `src/components/SpeciesMemoScreen.tsx` | `BackControl` | `Back to <Species> Hub` | `flushSaveNow(true)` then `onBackToHub` (`dashboard`) |
| `src/components/TasksScreen.tsx` | `BackControl` | `Back to <Species> Hub` | `onBackToHub` (`dashboard`) |
| `src/components/settings-sync/SettingsOverviewPanel.tsx` | `BackControl` | `Back to All Species` | `onBackToWorkspace` (`home`) |
| `src/components/hub/HubHeader.tsx` | `BackControl` (replaces `App Settings`) | `Back to Settings` | `onOpenSettings` (`settings`) |
| `src/components/development/DevelopmentHeader.tsx` | `BackControl` | `Back to Settings` | `onBackToSettings` (`settings`) |
| `src/components/pedigree/PedigreeControlsPanel.tsx` | `BackControl` (shown only with history) | `Back to <previous subject>` | `handleJumpToHistoryIndex(historyAnimals.length - 2)` |

`PedigreeBreadcrumb` (the trail bar below the chart) is removed from `PedigreeScreen`; the shared
control on the top bar is the only way back through explored subjects, one subject at a time.

Top-level screens (All Species, Species Hub, Herd list, Breeding Lab, Pedigree with no history)
keep no back control: they are top-level tabs in the top bar and bottom tab bar. The shell bottom
tab bar, the shell top-bar layout, the `Open Breeding Lab` hub door and the hub block order are
unchanged.

The shell top bar's Settings button used to turn into a green `Back` on Settings; that flip is
removed in the follow-up pass below, so the screen's shared control is the only way back.

### Chunk cost and why `BackControl` rides in the `ActionNotice` chunk

`BackControl.tsx` alone in its own chunk made Rolldown add a chunk and ten static edges (eight
importer edges plus React and icon edges), pushing the dev preview to 681 edges against its 674
ceiling. Grouping it with `SaveFailureNotice` alone gave 676 edges once main's later work was
merged in. In `vite.config.ts` it now rides with the two shared notice components, `ActionNotice`
and `SaveFailureNotice` (plus `saveFailureScope`, which only `SaveFailureNotice` imports, and
`useActionNotice`, which only `ActionNotice` imports): every `ActionNotice` importer already loads
`SaveFailureNotice`, `SaveFailureNotice` already imports the React vendor chunk, and the arrow is
inlined so no icon edge is added. All four modules are lazy, so nothing enters boot. Measured on
this tree after merging main `a0df87b16`: dev preview 114 chunks / 669 static edges (ceiling 116 /
674), keeper 107 chunks / 626 static edges (ceiling 112 / 641), boot 25 chunks / 1217 KiB dev
preview and 25 / 1212 KiB keeper.

### Checked in the browser, 2026-12-15

Keeper build (`npm run build`, entry `assets/index-IEHYmOkg.js`), served on port 3016, Chromium at
390 × 844. Every screen measured `scrollWidth = clientWidth = 380` (no sideways overflow), at most
one `[data-back-control]`, always 44 px tall, top-left of its top bar, above the heading.

| Screen | Control reads | Measured (h, x / y, heading y) | Click goes to |
| --- | --- | --- | --- |
| Bench | `Back to Rabbit Hub` | 44 px, 29 / 161, heading 209 | `/dashboard/` Species Hub |
| Tasks | `Back to Rabbit Hub` | 44 px, 12 / 144, heading 200 | `/dashboard/` Species Hub |
| Memo Pad | `Back to Rabbit Hub` | 44 px, 29 / 161, heading 209 | `/dashboard/` Species Hub |
| Settings & Preferences | `Back to All Species` | 44 px, 33 / 97, heading 206 | `/` All Species |
| Import / Export Hub | `Back to Settings` | 44 px, 33 / 97, heading 195 | `/settings/` |
| Development | `Back to Settings` | 44 px, 33 / 97, heading 219 | `/settings/` |
| Animal record | `Back` | 44 px, 12 / 144, before record card | Herd list, control gone |
| Pedigree, drilled into an ancestor | `Back to Cinnamon Hollow Ember` | 44 px, 29 / 161 | Subject back to Ember, control gone |
| Pedigree at rest, Herd list, Breeding, Species Hub, All Species | none | — | top-level screens |

Bench's empty-queue state was not shown in the browser because the seeded herd has 11 active
rabbits; its test now asserts exactly one `[data-back-control]`. Console output on the preview had
only the preview proxy's 403 for `manifest.webmanifest` and the Cloudflare beacon CSP block; no app
error.

Follow-up pass, 2026-12-15 (with the owner's word to edit `src/App.tsx` and re-pin the boot lock):
the shell Settings button no longer flips to `Back` on Settings. It stays labeled `Settings`, keeps
its slot in the right zone (no gap, title split unchanged) and is marked `aria-current="page"` on
Settings; the screen's `Back to All Species` at the top-left is the only back control. No other
screen showed a shell `Back` beside its own control: `route === settings` was the only branch in
`App.tsx` that flipped the shell button. Boot-lock re-pin: `src/App.tsx` 69,572 → 69,380 bytes,
SHA-256 `ab5ce8117b0c0a64062be86145078e188c1e3aff4384743800c4141cd8b76597` →
`aabb3d23044ed815363d167e44500daae13863029f7209dcc0c1d47e3fd89f14`, pinned in
`src/domain/bootEntryLocks.ts` and `EXTRACTION_INVENTORY.md` §0.2 by `npm run relock:boot -- --write`.
Red-first test: `moduleGating.render.test.tsx` "shows exactly one back control on Settings" (failed
at 2 control buttons before the change, passes at 1 after).
