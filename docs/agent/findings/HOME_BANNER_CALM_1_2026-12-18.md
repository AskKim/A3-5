SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Home banners, the tier card and the Windows repaint report — 2026-12-18

**Last-Edited Timestamp:** 2026-12-18

## PART 1 — FOR HUMANS

### The short answer

Kim's normal Home screen stacked four large panels: the red backup reminder, the green sample-data
notice, a second green real-beside-sample panel, and an auto-expanded scoring/tier card. The stack is
now one calm home:

- The sample and real-beside-sample notices are one compact notice. When both kinds of records
  exist it is the noticeable terracotta warning, `Real records sit beside sample animals`, with the
  per-species counts, `Open X herd` when the herd door exists, `Remove sample animals` and `Dismiss`.
  When only sample records exist it is one short sage line, `Sample data: N records across M
  species`, with `Open X herd`, `Remove sample animals` and `Dismiss`. When only real records exist
  it renders nothing.
- The backup reminder is one compact row inside the Home stack with its headline,
  `Save to Vault` (when OPFS is supported), `Open Backups` and `Snooze 24h`. The long download
  sentence stays in the Import/Export Hub. The shell's global backup banner no longer shows on Home.
- On a normal Home view the scoring/tier card is a compact row at every width, collapsed always. Its
  summary shows the device tier briefly (`Tier 5 · Desktop or laptop` on desktop, and the same row
  plus the capacity phrase on phones and the boundary case). `Details` opens the old full card and
  `Hide details` closes it. There is no new persisted "seen" state and no auto-expand: the full
  details are one tap away and also live in `Settings`. Onboarding (`isOnboardingActive`, including
  Getting Started) keeps its old width behaviour unchanged.

### The Windows repaint/overlay report

Kim reported that after closing the scoring/tier panel on the Windows portable build, the lower half
of Home showed garbled, overlapping text and a fine dotted grid, stuck until she changed tabs, on a
physical screen known to be fine.

**This was not reproduced on Linux or headless Chromium, and no fix was made for it.** The code was
inspected for the failure shapes named in the work order and none of them is present in Home:

- `DeviceCapabilityCard` returns `null` when closed. It has no `createPortal`, no fixed or absolute
  full-page layer, and no body scroll lock or inert attribute to leave behind. Its expanded/closed
  state is local React state, so closing it unmounts nothing outside its own box.
- `HomeSpeciesScreen`, `SampleDataNotice` and `SampleDataNudges` have no portal, no fixed overlay layer
  and no stale measure stored on close.
- The only persistent backdrop layers in the shell are the sticky header's `backdrop-blur-md`, which
  stays on every route and width, and the fixed `MobileBottomNav`, which is `md:hidden`. The header
  layer therefore also exists in a phone browser; the bottom nav is not shown at desktop width.
  Neither is created or removed by the tier card closing.

Precise repro note for the next Windows portable build:

> Home at desktop width in the Windows portable WebView2 app. Open the scoring/tier card if closed,
> then close it. The lower half of the Home page turns into garbled, overlapping text with a fine
> dotted grid, and stays that way until the tab is changed. It does not happen on the same window in
> a normal browser tab.

What to record if it happens again: whether scrolling a little or resizing the window clears it, the
display scale and browser zoom, whether the header blur is visible in the garbled area, whether it
happens with the card opened and closed by mouse and by keyboard, and the Windows portable build date
(Admin date line). WebView2's GPU compositor is suspected but unconfirmed.

### Defect row

| Defect | Failing check | Root cause | Fix |
| --- | --- | --- | --- |
| `HOME-BANNER-CALM-1` | Red-first run before the fix: 3 files failed, 8 failed / 34 passed. The failures were the new merged-notice expectations, the desktop tier row staying collapsed, and the backup row's headline/action proof. After the fix: 4 focused files / 76 tests passed, then `tsc --noEmit`, gates, build and `verify:bundle-budget` passed. | Home rendered the sample notice, a separate real-beside-sample notice and the full backup banner from the shell at once; the tier card defaulted to the full expanded card; the global backup banner also showed on Home. | Merged the Home notice states in `SampleDataNudges`, moved a compact backup row into `HomeSpeciesScreen` and excluded Home from the shell banner, and made the normal Home tier card a compact always-collapsed row in `DeviceCapabilityCard`. |

### Limits

- The Windows portable repaint/overlay fault was not reproduced; see the precise repro note above.
  The regression test added proves that closing the tier card leaves no overlay or body lock in the
  component tree, not that the Windows compositor cannot misdraw.
- The changed Home screen was verified by component/render tests and the production build; it was
  not walked on a physical phone or Windows portable build in this run.
- No live repo, gate, ceiling, budget or master prompt changed. No other queued fix is folded in; the
  new-user workflow and first-run behaviour are unchanged.

## PART 2 — FOR AI / DEVELOPERS

- **Base:** fresh `origin/main` `40f787007` in `AskKim/A3-5`.
- **Code changes:**
  - `src/components/SampleDataNudges.tsx`: Home variant computes one merged notice from the setup
    state passed by Home (`sampleSetup`, kept out of the component so no new static chunk edge joins
    the budget): both kinds present -> terracotta warning with per-species counts, `Open X herd`,
    `Remove sample animals`, `Dismiss`; sample only -> short sage line `Sample data: N record(s)
    across M species`, `Open X herd`, `Remove sample animals`, `Dismiss`; real only -> `null`. The
    export variant is unchanged.
  - `src/components/HomeSpeciesScreen.tsx`: computes `sampleSetup`, shows the empty-state
    `SampleDataNotice` only when there is nothing at all (no sample, no real records), renders the
    merged `SampleDataNudges`, and renders the compact backup row (`Save to Vault` when OPFS and the
    action exist, `Open Backups`, `Snooze 24h`) with headline only. Callbacks are passed through as
    `onSave`/`onSnooze` to keep the boot entry bytes below the old baseline.
  - `src/components/routes/home.tsx`: passes `backup`, `opfs`, `onSave`, `onSnooze` from the store
    (bound store callbacks passed directly; Home calls `onSave('Banner 1-click save')` and
    `onSnooze(24)`).
  - `src/App.tsx`: the shell backup banner condition excludes `ROUTES.home`; the now-unused
    `vaultBannerLock` is removed; boot hashes re-recorded with `npm run relock:boot -- --write`.
  - `src/components/DeviceCapabilityCard.tsx`: normal Home (`location === 'home' &&
    !isOnboardingActive`) renders a compact row at every width with a collapsed-by-default panel
    (`hidden`), a `Details`/`Hide details` toggle and the short tier summary. Onboarding Home keeps
    the prior phone collapse behaviour and widths.
- **Tests (red-first):**
  - New `src/components/__tests__/homeCalmBanner.render.test.tsx`: both kinds -> one warning with
    counts and action; sample-only -> short notice; real-only -> no sample notice; backup
    never-exported -> compact row with Open Backups / Save to Vault / Snooze and the long sentence
    absent; hidden when not due.
  - `src/components/__tests__/sampleDataNudges.render.test.tsx`: sample-only expectation updated to
    the short line and `Remove sample animals`.
  - `src/components/__tests__/DeviceCapabilityCard.test.tsx`: desktop normal-home row stays
    collapsed with no `sm:block`/expanded details; dismiss leaves no overlay/body lock; phone and
    boundary summaries updated.
  - Red proof: `/tmp/red.log` recorded 3 failed files, 8 failed / 34 passed before the fix. Green:
    4 focused files / 76 passed.
- **Boot and budget:** `npm run verify:bundle-budget` passed both directions. Keeper (base `/`):
  25 boot chunks, 1,242,082 B = 1212.97 KiB (reported 1213 KiB) against the 1213 KiB ceiling; baseline
  `40f787007` measured 1,242,093 B = 1212.98 KiB, so boot did not grow (-11 B). Dev preview (base
  `/A3-5/`): 25 boot chunks / 1216 KiB reported against the 1213 + 4 KiB allowance (1217 KiB), 115
  chunks, 674 static edges, 136 precache entries / 4930 KiB. No ceiling or budget file changed.
- **Docs:** state page `docs/agent/state/home-banner-calm-1-2026-12-18.md`, rows in `docs/README.md`
  and `docs/agent/README.md`, a plain quick check in `docs/agent/PHONE_TEST_LIST.md`, wire entry in
  `docs/agent/team/wire/chats.md`.
- **Housekeeping:** temporary baseline worktree `/tmp/base-home-check` was removed; `/tmp` logs are
  scratch only. No tracked scratch/claim file or temp branch from this chat remains; kept files and
  the live repo were not touched.
