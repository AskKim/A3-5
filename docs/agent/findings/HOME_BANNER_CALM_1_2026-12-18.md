SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Calm Home banner stack — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

### The short answer

Kim's later Home load stacked four large panels: the red backup banner, the green sample-data
panel, the second green real-beside-sample panel and the scoring/tier card. On the 1280-wide view
the tier card was expanded by default and added a 599 px panel.

Home now shows one `Home notices` stack of compact rows:

- **Backup reminder** (`role="status"`, aria-label `Backup reminder`): the same headline with
  `Save to Vault`, `Open Backups` and `Snooze 24h`, as one compact row. The shell backup banner is
  suppressed on Home only and still shows on Settings and every other route.
- **Sample data**: the long explanatory copy is hidden in the compact Home strip; its count,
  `Open Rabbit herd` and remove action remain.
- **Real records sit beside sample animals**: this warning stays visible in the same stack with a
  terracotta dashed border and alert triangle so it is noticed; the demo-only paragraph is hidden.
- **Device Capability & Memory Profile**: starts as a compact 62 px row on every fresh Home load.
  `Details` opens the full card, including `See All 5 Tiers`; onboarding keeps its previous
  behaviour.

The new-user workflow is unchanged. No boot ceiling, gate, budget or master prompt was changed.

### Defect row

| Defect | Failing check | Root cause | Fix |
| --- | --- | --- | --- |
| `HOME-BANNER-CALM-1` | Red-first `npx vitest run src/components/__tests__/homeBannerCalm.render.test.tsx src/hooks/__tests__/backupExportsResiduals.test.ts` failed 4 of 17 tests on fresh main `f22e12bf4`: the Home notices stack and compact backup row were missing, `See All 5 Tiers` was visible before tapping Details, and the hook still returned `showDismissibleBanner: true` on Home. After the fix the same suite passed 17/17. | Home rendered the shell backup banner plus two full sample notices above an auto-expanded tier card on desktop; the shell banner had no Home-specific row; sample notices had no compact mode; `DeviceCapabilityCard` expanded eagerly on fresh Home at `sm` and wider. | Added the `Home notices` stack and compact backup row in `HomeSpeciesScreen`; passed `store` from the Home route instead of four boot-side callbacks; suppressed the shell backup banner on Home through the existing snooze input to `useBackupExports` (Settings unchanged); added `compact` modes to `SampleDataNotice` and `SampleDataNudges` (terracotta dashed warning on the real-beside-sample row); collapsed fresh Home `DeviceCapabilityCard` at every width while preserving onboarding; added and updated tests. |

### Measured before and after

Keeper build (`base /`, `dev: false`); headless Chromium 159; later load after setup, one real
rabbit and the Rabbit sample data.

| View | Measure | Before (`index-DWq8KSjx.js`) | After (`index-JDsUn1Nx.js`) |
| --- | --- | --- | --- |
| 390 × 844 | Backup / sample / real-beside-sample / tier panel heights | 156 / 189 / 166 / 62 px | 80 / 124 / 97 / 62 px; whole notices section 387 px |
| 390 × 844 | First livestock section top | 741 px | 487 px |
| 390 × 844 | Page height | 1,822 px | 1,568 px |
| 1280 × 900 | Backup / sample / real-beside-sample / tier panel heights | 64 / 62 / 79 / 599 px | 54 / 54 / 54 / 62 px; whole notices section 248 px |
| 1280 × 900 | First livestock section top | 973 px | 348 px |
| 1280 × 900 | Page height | 1,810 px | 1,185 px |

Interaction walk after the fix, both widths:

- `Details` opens the full tier card at 390 (1,061 px) and 1280 (599 px), title
  `Large herds and many photos (desktop or laptop)`, and `See All 5 Tiers` appears.
- Settings still shows the shell backup banner (156 px at 390, 64 px at 1280).
- Returning Home shows the compact collapsed row again and no shell banner on Home.
- `Snooze 24h` removes the Home backup row; zero console and page errors at either width.

### Chunk numbers

- **Keeper after:** 108 chunks, 630 static edges, 0 cycles; largest code chunk 371 KiB
  `assets/index-JDsUn1Nx.js` (378,918 B); precache 129 entries / 4,574 KiB (ceiling 133 / 4,639);
  boot 25 chunks / 1,213 KiB reported; exact boot closure 1,242,094 B = 1,212.98 KiB against the
  unchanged 1,242,112 B (1,213 KiB) ceiling, 18 B spare. Build stamp: `assets/index-JDsUn1Nx.js`,
  `builtAt 2026-12-18T02:45:17.172Z`, `commit f22e12bf`, `dev: false`.
- **Keeper before:** fresh-main keeper build `assets/index-DWq8KSjx.js` 378.91 kB; 129 precache
  entries / 4,568.47 KiB.
- **Dev preview after (`base /A3-5/`):** 115 chunks, 673 edges; 116 chunks / 674 edges budget;
  largest code chunk 372 KiB `index-DhAXNW52.js`; precache 136 entries / 4,927 KiB (ceiling 137 /
  4,939); boot 25 chunks / 1,216 KiB (unchanged 1,213 KiB + 4 KiB allowance). `npm run
  verify:bundle-budget` passed both directions.

### Limits

- Walked in headless Chromium 159 with the keeper build at 390 × 844 and 1280 × 900; not opened on
  Kim's Windows portable build or a physical phone in this run.
- The shell banner is kept from rendering on Home through the existing backup-status suppression
  path; the Home row is the only backup reminder on Home. The Settings and other-route shell banner
  was checked in the same walk.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** fresh `origin/main` `f22e12bf438d681df442778b64a3ee64d1d8f8fc` on branch
  `freebuff/76ea3e02d5a6ef96ebe83198`.
- **Code changes:**
  - `src/components/HomeSpeciesScreen.tsx`: one `<section aria-label="Home notices">` flex stack;
    compact backup `<div role="status" aria-label="Backup reminder">` with `Save to Vault`,
    `Open Backups` and `Snooze 24h`; optional `store` prop for the real Home route with legacy
    backup props still supported for direct screen tests; optional `snapshot` prop falls back to
    `store.snapshot`; Home row visibility uses the real snapshot snooze setting because the shell
    evaluation is suppressed on Home; sample notices and tier card render inside the stack.
  - `src/components/SampleDataNotice.tsx`: `compact` prop hides the long demo explanation and
    tightens padding.
  - `src/components/SampleDataNudges.tsx`: `compact` prop hides the demo-only sentence, uses the
    terracotta dashed warning row with `AlertTriangle`, and keeps the real-beside-sample warning
    and its actions visible.
  - `src/components/DeviceCapabilityCard.tsx`: fresh non-onboarding Home renders collapsed at every
    width (`isFreshHomeCollapsed`); `Details` opens the full card; onboarding keeps its previous
    `sm` behaviour and Settings is unchanged.
  - `src/components/routes/home.tsx`: passes `store={store}` to `HomeSpeciesScreen` and drops the
    separate snapshot/backup/action props, keeping the boot entry byte-neutral.
  - `src/hooks/useWorkspaceStore.ts`: passes
    `localSnoozedUntilMs: route === 'home' ? Infinity : localSnoozedUntilMs` into
    `useBackupExports`, so the existing evaluation yields `showDismissibleBanner: false` on Home
    without changing the hook signature or any ceiling. Other routes keep the real snooze value.
- **Tests:**
  - New `src/components/__tests__/homeBannerCalm.render.test.tsx` (4 tests): compact backup row
    with all three actions and no detail paragraph; one compact Home notices stack with visible
    real-beside-sample warning and collapsed tier row; Details opens the full tier card; fresh
    Home keeps the row collapsed and onboarding is unchanged.
  - New hook test in `src/hooks/__tests__/backupExportsResiduals.test.ts`: infinite snooze input
    suppresses `showDismissibleBanner` while `needsReminder` stays true, and the normal input
    restores the banner.
  - `src/components/__tests__/DeviceCapabilityCard.test.tsx`: two Home expectations updated for
    the collapsed fresh default.
- **Red-first:** on fresh main the new Home/hook suite failed 4 of 17 tests before the fix (missing
  Home notices stack and compact backup row, `See All 5 Tiers` visible before tapping Details, hook
  banner still true on Home). After the fix focused 9 files / 140 tests passed, including
  `homeSpeciesScreenFlows`, `sampleDataNudges`, `sampleParentReminder`, `photoHomeMigration`,
  `routeTable` and `storePropsContracts`.
- **Checks:** `npx tsc --noEmit` exit 0; `npm run build` passed (keeper build stamped
  `assets/index-JDsUn1Nx.js`, `builtAt 2026-12-18T02:45:17.172Z`); `npm run verify:bundle-budget`
  passed both dev preview and keeper; `npm run verify:gates` passed; `git diff --check` clean.
- **Housekeeping:** removed the temporary `/tmp/hb-base` worktree, `/tmp/hb-*` walk/build logs,
  `/tmp/pw-browsers` and `$HOME/.local/pw-libs` browser setup after the walks; no temp branch,
  claim file or tracked scratch file from this chat remains. Existing ignored `scratch/` files and
  another chat's stale claim were left untouched.
