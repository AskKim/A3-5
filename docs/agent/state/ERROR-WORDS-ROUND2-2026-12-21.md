SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ERROR-WORDS round 2 — more dead-end messages given a way out — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

**Job:** second round of the ERROR-WORDS fix (`docs/agent/state/ERROR-WORDS-2026-12-21.md`), on fresh `main` `b70cf3da0` after round one `f4c17a503`. Copy only in `src/`, plus a new guard test.

**Branch:** `freebuff/b39dbe5ca55d7fd22998d41f`.

## PART 1 — FOR HUMANS

This round found the keeper-facing failure sentences that still stopped at "something went wrong". Each changed sentence now says what happened and names one short next step, in the app's own voice. No screen, behavior or button changed.

Changed sentences (old → new):

1. Weather location HTTP failure: `Location lookup failed (HTTP {status}).` → `Could not look up that place. Check your connection, then try again.`
2. Weather location timeout: `Location lookup timed out after 6 seconds.` → `Location lookup timed out. Try again.`
3. Weather location fallback: `Could not look up weather location.` → `Could not look up weather location. Try again.`
4. Weather coordinates guard: `Valid latitude and longitude coordinates are required.` → `Enter a latitude and longitude before fetching the forecast.`
5. Weather forecast HTTP failure: `Weather service returned HTTP {status}.` → `Could not get the forecast. Check your connection, then try again.`
6. Weather incomplete reply: `Weather response did not contain daily forecast values.` → `The forecast reply was incomplete. Try again.`
7. Weather forecast timeout: `Weather forecast request timed out after 6 seconds.` → `Weather forecast request timed out. Try again.`
8. Weather service unreachable fallback: `Could not reach Open-Meteo weather service.` → `Could not reach the weather service. Check your connection, then try again.`
9. Rolling backup missing: `Could not load that rolling backup snapshot.` → `Could not load that rolling backup snapshot. Try again.`
10. Offload with nothing eligible: `No eligible active/archived animals selected to offload.` → `No Active or Archived animals are selected to offload. Select at least one.`
11. Pedigree parent search with no match: `No matching {species} candidates for "{query}".` → `No matching {species} candidates for "{query}". Check the spelling, or create a new parent below.`
12. Restore verification failed: `Restore verification failed (expected …). Your previous workspace was put back.` → same plus ` Try again.` (both the with-safety-copy and plain variants)
13. Deep link to a screen that needs its own page: `A link asked for {title}, which cannot be opened from a link alone, so the app opened its usual first screen.` → same plus ` Open it from the menu.`
14. Scanned or linked record not found: the six deep-link status messages (one per record type, with and without the named species) are now one sentence each: `Scanned animal profile was not found on this device. Open the Herd tab to pick an animal.`, `Linked cage or pen was not found on this device. Open the Home screen to find it.` and `Linked calendar task was not found on this device. Open Tasks to find it.`
15. Kindling CSV import with nothing to import: `No rows in that file.` → `No rows in that file. Pick a file with birth records.`; `No rows imported. {N} rows skipped.` → `No rows imported. {N} rows skipped. Check the listed rows, then try again.`

Left for an owner decision (not changed):

- `A link asked for {title}, which is switched off on this device, so the app opened its usual first screen.` A keeper has no switch to turn a hidden module on, so the next step depends on your decision.
- `No predefined testing dataset found for {speciesName}.` and `No predefined sample dataset found for {names}.` The next step depends on which species should have sample data.

The deep-link messages were shortened after the first check so the dev preview entry chunk stays under its unchanged ceiling (379,743 B, 161 B under 371 KiB). No ceiling moved.

Guard test: `src/domain/__tests__/keeperFailureSentences.test.ts` scans keeper source for failure sentences without a next step and fails with file:line. Non-keeper strings and the two decision messages above are listed in it with reasons.

**390 wide walk.** Headless Chromium at 390x844 over `dist/` (base `/`), fresh sample herd. Screenshots in `docs/agent/state/`:

- `ew2-390-01-scanned-animal-not-found.png`
- `ew2-390-02-kindling-no-rows.png`
- `ew2-390-03-weather-location-http.png`
- `ew2-390-04-weather-location-timeout.png`
- `ew2-390-05-weather-forecast-http.png`
- `ew2-390-06-weather-forecast-incomplete.png`
- `ew2-390-07-weather-forecast-timeout.png`

All seven showed the new sentence, `scrollWidth = clientWidth = 390`, and no page errors. Not walked: parent search no match (the sample tree has no missing parent slot and the new-animal path was not reached in this walk), rolling backup missing, offload with nothing selected, restore verification failed, the deep-link menu sentence (the keeper build's `?route=home` is silent on purpose), the weather unreachable fallback and the coordinates guard. Those are covered by source read and focused tests.

**Checks run.** `npm run lint` (tsc --noEmit) PASS; focused Vitest 12 files / 140 tests PASS (including the new guard test); `npm run build` PASS.

**Checks not run.** `verify:coverage`; full Vitest suite; `verify:reflow-browser`; real devices or browsers; hidden modules and Admin/Developer.

## PART 2 — FOR AI / DEVELOPERS

- Copy changes: `src/storage/weatherForecast.ts`, `src/hooks/workspaceStore/useRollingBackupActions.ts`, `src/hooks/workspaceStore/useOpfsColdOffload.ts`, `src/components/pedigree/PedigreeLinkParentDialog.tsx`, `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/hooks/workspaceStore/deepLinkRouteNotice.ts`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/components/breeding/KindlingCsvImportCard.tsx`.
- Updated tests that pin the changed words: `weatherForecast.test.ts`, `weatherDrawer.render.test.tsx`, `backupTransfersResiduals.test.ts`, `rollingBackupActions.test.ts`, `opfsColdOffload.test.ts`, `startupHydrationRemainder.test.ts`, `kindlingCsvImportCard.test.ts`.
- New guard test: `src/domain/__tests__/keeperFailureSentences.test.ts`. It scans `src/{components,hooks,domain,storage,utils,app,engine}` for string literals that contain failure cues and no next-step cue. Its `ALLOWED` map lists internal/diagnostic strings and the two decision messages.
- Docs: this page; `docs/agent/state/ERROR-WORDS-2026-12-21.md` round 2 note; index rows in `docs/README.md` and `docs/agent/README.md`; `docs/agent/LIVE_DOCS.txt`; wire entry.
