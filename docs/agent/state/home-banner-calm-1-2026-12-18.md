SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — `HOME-BANNER-CALM-1` fixed (2026-12-18)

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

Findings page: `HOME_BANNER_CALM_1_2026-12-18.md` — retired 2026-12-18; see docs/agent/state/home-banner-calm-1-2026-12-18.md.

On a later Home load the screen stacked four large panels: the red backup banner, two green sample
notices and an expanded scoring/tier card on desktop. Home now shows one compact `Home notices`
stack: backup reminder with `Save to Vault`, `Open Backups` and `Snooze 24h`; compact sample-data
row; the real-beside-sample warning kept visible with its terracotta dashed border and alert
triangle; and the tier/scoring card as a 62 px row that opens on `Details`. The shell backup
banner is off Home only while no snapshot snooze is persisted: Home passes an `Infinity` local
snooze, but a stored `snapshot.settings.backupReminderSnoozedUntilMs` overrides it (`0` after a
backup export, or an expired `Snooze 24h` timestamp), so `showDismissibleBanner` can be true on
Home again. The shell banner still shows on Settings and other routes. New-user onboarding is
unchanged.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `HOME-BANNER-CALM-1` (row and failing check in the findings page).
- **Code:** `src/components/HomeSpeciesScreen.tsx` (one `Home notices` stack and compact backup
  row), `src/components/SampleDataNotice.tsx` and `src/components/SampleDataNudges.tsx` (`compact`
  modes; visible warning style), `src/components/DeviceCapabilityCard.tsx` (fresh Home collapsed at
  every width), `src/components/routes/home.tsx` (`store={store}` for the Home screen) and
  `src/hooks/useWorkspaceStore.ts` (Home passes `localSnoozedUntilMs: Infinity` on `route === 'home'`)
  and `src/hooks/workspaceStore/useBackupExports.ts` / `backupReminder.ts` (a persisted
  `snapshot.settings.backupReminderSnoozedUntilMs` wins over that local input, so `0` or an expired
  snooze stops suppressing `showDismissibleBanner` on Home).
- **Tests:** new `src/components/__tests__/homeBannerCalm.render.test.tsx` (4 tests), hook
  suppression test in `src/hooks/__tests__/backupExportsResiduals.test.ts`, and updated Home
  expectations in `src/components/__tests__/DeviceCapabilityCard.test.tsx`; red-first 4/17 failed,
  then focused 9 files / 140 tests passed.
- **Checks:** `npx tsc --noEmit` exit 0; keeper `assets/index-JDsUn1Nx.js`; keeper boot 1,242,094 B
  = 1,212.98 KiB under the unchanged 1,213 KiB ceiling (18 B spare); 108 chunks, 630 edges,
  precache 129 / 4,574 KiB; dev preview 115 chunks, 673 edges, 136 / 4,927 KiB, boot 25 chunks /
  1,216 KiB; `npm run verify:bundle-budget` passed both directions; `npm run verify:gates` passed;
  390 × 844 and 1280 × 900 later-load walks passed with zero errors.
- **No change:** live repo, gates, ceilings, budget, master prompt, boot-locked files
  (`src/main.tsx`, `src/App.tsx`, `index.html`), new-user workflow, Settings shell banner or
  onboarding tier behaviour.
