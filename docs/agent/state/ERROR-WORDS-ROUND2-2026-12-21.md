SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# ERROR-WORDS round 2 — more dead-end messages given a way out — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

**Job:** second round of the ERROR-WORDS fix (`docs/agent/state/ERROR-WORDS-2026-12-21.md`), on fresh `main` `b70cf3da0` after round one `f4c17a503`, plus the follow-up that resolved the two owner decisions. Copy only in `src/`, plus a guard test. **Totals: 17 keeper-facing failure families (25 strings) now name a next step; 0 decision exemptions left.**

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
16. Deep link to a screen this build does not include (owner decision resolved): `A link asked for {title}, which is switched off on this device, so the app opened its usual first screen.` → `That link needs a screen this app does not include. It opens on the home screen instead.`
17. No sample herd for the chosen species (owner decision resolved): `No predefined testing dataset found for {speciesName}.` and `No predefined sample dataset found for {names}.` → `No sample herd for this species yet. Enter your first animal, or load a sample herd for a species that has one.`

Owner decisions: both are now resolved (2026-12-21) with the sentences above. No message is left for a decision.

The deep-link messages were shortened after the first check so the dev preview entry chunk stays under its unchanged ceiling (379,743 B, 161 B under 371 KiB). No ceiling moved.

Guard test: `src/domain/__tests__/keeperFailureSentences.test.ts` scans keeper source for failure sentences without a next step and fails with file:line. Its `ALLOWED` owner-exemption allowlist is empty (0 rows); a separate `NOT_KEEPER_COPY` list holds internal, diagnostic and non-failure notes that never reach a keeper as failure copy.

**390 wide walk.** Headless Chromium at 390x844 over `dist/` (base `/`), fresh sample herd. Screenshots in `docs/agent/state/`:

- `ew2-390-01-scanned-animal-not-found.webp`
- `ew2-390-02-kindling-no-rows.webp`
- `ew2-390-03-weather-location-http.webp`
- `ew2-390-04-weather-location-timeout.webp`
- `ew2-390-05-weather-forecast-http.webp`
- `ew2-390-06-weather-forecast-incomplete.webp`
- `ew2-390-07-weather-forecast-timeout.webp`
- `ew2-390-08-offload-nothing-selected.webp` — follow-up: sample rabbit saved as Sold, then Herd `Offload photos and logs`; shows the exact sentence `No Active or Archived animals are selected to offload. Select at least one.`
- `ew2-390-09-restore-verification-failure.webp` — follow-up: rolling backup `Restore` → `Confirm Restore` after an injected post-write verification mismatch; top of screen shows `Could not restore rolling snapshot. Nothing was saved; try again.`

All seven first-walk screens showed their new sentence. Screens 08 and 09 were taken with browser-only fault injection on the settled keeper build; no source changed after landing. All nine had `scrollWidth = clientWidth = 390` and no page errors.

**Follow-up walk notes.** Offload with nothing selected: the only UI caller, `AnimalEditorOffloadPrompt`, passes one saved animal and `buildColdStoreBundle` throws when the target list is empty, so the zero-animal branch is not reachable through normal UI. The walk wrapped `Array.prototype.map` for the builder callback (`e=>({...e,offloadedColdKey:void 0,offloadedAtIso:void 0})`) to return `[]`; the button then showed exact sentence 10 in the error banner. Restore verification: the walk wrote an older OPFS database image and raised the persisted write epoch so the post-write read synced a different database and verification failed. The changed sentence `Restore verification failed (expected …). Your previous workspace was put back. Try again.` is set as a status message and then cleared in the same tick by `reportPersistenceFailure`; it was not painted. The keeper sees the generic banner in screen 09 and the vault card error `Could not restore this local backup. Try again, or pick another backup.`. A newer-database OPFS bump (`user_version` 20, build reads 19) also refuses restore, with the same generic banner plus the `App Update Needed` banner; that stops at the write guard before verification, so screen 09 uses the verification mismatch instead. Not walked: parent search no match (the sample tree has no missing parent slot and the new-animal path was not reached in this walk), rolling backup missing, the deep-link menu sentence (the keeper build's `?route=home` is silent on purpose), the weather unreachable fallback and the coordinates guard. Those are covered by source read and focused tests.

**Checks run.** First walk: `npm run lint` (tsc --noEmit) PASS; focused Vitest 12 files / 140 tests PASS (including the new guard test); `npm run build` PASS. Follow-up after landing: `npm run lint` PASS; guard test `src/domain/__tests__/keeperFailureSentences.test.ts` plus sentence tests `deepLinkRouteNotice.test.ts`, `speciesDataActions.test.ts`, `speciesDataActionsResiduals.test.ts`, `src/components/__tests__/importRestorePlainSentences.test.tsx` (5 files / 79 tests) PASS; `npm run build` PASS; `npm run verify:bundle-budget` PASS; `npm run verify:gates` PASS; `npm run verify:landing-tree` PASS; `npm run knowledge:write` PASS.

**Checks not run.** `verify:coverage`; full Vitest suite; `verify:reflow-browser`; real devices or browsers; hidden modules and Admin/Developer.

## PART 2 — FOR AI / DEVELOPERS

- Copy changes: `src/storage/weatherForecast.ts`, `src/hooks/workspaceStore/useRollingBackupActions.ts`, `src/hooks/workspaceStore/useOpfsColdOffload.ts`, `src/components/pedigree/PedigreeLinkParentDialog.tsx`, `src/hooks/workspaceStore/restoreOrchestrator.ts`, `src/hooks/workspaceStore/deepLinkRouteNotice.ts`, `src/hooks/workspaceStore/useStartupHydration.ts`, `src/components/breeding/KindlingCsvImportCard.tsx`.
- Updated tests that pin the changed words: `weatherForecast.test.ts`, `weatherDrawer.render.test.tsx`, `backupTransfersResiduals.test.ts`, `rollingBackupActions.test.ts`, `opfsColdOffload.test.ts`, `startupHydrationRemainder.test.ts`, `kindlingCsvImportCard.test.ts`.
- Guard test: `src/domain/__tests__/keeperFailureSentences.test.ts`. It scans `src/{components,hooks,domain,storage,utils,app,engine}` for string literals that contain failure cues and no next-step cue. Its `ALLOWED` owner-exemption allowlist is empty and a test asserts `{}`; `NOT_KEEPER_COPY` lists internal, diagnostic and non-failure notes only.
- Docs: this page; `docs/agent/state/ERROR-WORDS-2026-12-21.md` round 2 note; index rows in `docs/README.md` and `docs/agent/README.md`; `docs/agent/LIVE_DOCS.txt`; wire entry.
