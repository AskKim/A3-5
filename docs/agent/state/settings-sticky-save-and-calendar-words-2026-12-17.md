SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — Settings auto-save and calendar two-way words, 2026-12-17

**Last-Edited Timestamp:** 2026-12-17
**Branch:** `queue-settings-sticky-save-and-calendar-words-2026-12-17`, from `origin/main` `f74def5ae`.
**Defects:** `SETTINGS-STICKY-SAVE-1` and `CALENDAR-OUTGOING-WORDS-1`.

## PART 1 — FOR HUMANS

### The defects

1. **SETTINGS-STICKY-SAVE-1:** the Settings screen had a sticky bottom save bar
   (`sticky bottom-4 z-20`) with a `Save App Preferences` button. On a phone it floated over the
   cards while the keeper scrolled. Theme, colours, logo and low-memory presets already saved when
   changed, but the other preference fields waited for that button.
2. **CALENDAR-OUTGOING-WORDS-1:** the Calendar Integration & Task Alarms card still carried an
   `Outgoing` badge and said the app only sends events out. The app can also read events from
   Google Calendar.

### What changed

- The sticky save bar and the `Save App Preferences` button are removed. No save button remains at
  the bottom of Settings.
- `SaveFailureNotice scope="settings"` now sits near the top of Settings, after the build stamp,
  so a failed save is visible without a bottom bar.
- Workspace name, breeder details and showcase tagline save on blur, trimmed as before, with the
  blank workspace name still falling back to `My Workspace`. Units, currency, species picks,
  pedigree depth, image preset, display checkboxes, OPFS offload, Judge's Notebook and the print
  photo toggle save as soon as they change. The existing `triggerSavedFeedback` notice still shows
  after each auto-save.
- The calendar card badge now reads `Two-way`. Its line now reads:
  `The app can read events from Google Calendar and send calendar events with alarms out. The
  alarm rings only once you import the file or connect Google Calendar.`

### Red-first and passing tests

- Red: `npx vitest run src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx -t
  "SETTINGS-STICKY-SAVE-1|CALENDAR-OUTGOING-WORDS-1"` on the unchanged source — **4 failed | 43
  skipped**: two `SETTINGS-STICKY-SAVE-1` tests failed on the `Save App Preferences` button, the
  third failed because units, depth and currency did not save on change, and the
  `CALENDAR-OUTGOING-WORDS-1` test failed because `Two-way` was not rendered.
- Green: 9 focused files, **272 tests passed**:
  `settingsAndSyncScreenFlows.render.test.tsx`, `healthAndSettingsPanels.render.test.tsx`,
  `saveFailureNotice.settingsPanels.render.test.tsx`, `identitySection.render.test.tsx`,
  `componentsBindingResiduals.test.tsx`, `componentsBindingBacklogResiduals.test.tsx`,
  `moduleGating.render.test.tsx`, `privacyLinks.render.test.tsx`, `screensSmoke.render.test.tsx`.
### Browser look on the dev preview

Local Vite dev server at the preview hostname, 390 × 844 and 1280 × 900:

- 0 `Save App Preferences` buttons and 0 `.sticky.bottom-4` bars at both widths, no horizontal
  overflow.
- Typed `Willow Bend Phone Check` in Farm / Rabbitry Name and left the field: the saved notice
  `Preferences saved successfully.` appeared, and the value was still there after reload.
- The Calendar Integration & Task Alarms card showed badge `TWO-WAY` and the new two-way sentence.

### Checks

- `npx tsc --noEmit` — exit 0.
- `npm run build` — PASS.
- `npm run verify:gates` — PASS (56 gates at fix commit `2da8dd582`; 57 gates on fresh `origin/main` `dd3be80d4`).
- `npm run verify:bundle-budget` — PASS for the dev preview and keeper trees.
- `npm run audit:docs -- --check` — PASS (4,511 files, 70 READMEs, 0 findings at the fix check; 4,791 files, 71 READMEs, 0 findings on fresh `origin/main` `dd3be80d4`).

### Files touched

- `src/components/SettingsAndSyncScreen.tsx` — removed the sticky bar and Save button; moved
  `SaveFailureNotice scope="settings"` to the top.
- `src/components/settings-sync/useSettingsSyncBindings.tsx` — auto-save handlers for every field
  collected by `handleSavePreferences`, with trimmed identity values and saved feedback.
- `src/components/settings-sync/IdentitySection.tsx` — identity text inputs save on blur.
- `src/components/settings-sync/CalendarSection.tsx` — `Two-way` badge and two-way sentence.
- `src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx`,
  `healthAndSettingsPanels.render.test.tsx`,
  `saveFailureNotice.settingsPanels.render.test.tsx`,
  `identitySection.render.test.tsx` — red-first and updated tests.
- `KNOWLEDGE_BASE.md` — regenerated inventory.
- This state page and its `docs/README.md` row.

No budget, ceiling, gate, prompt, scorecard, deploy file, `AskKim/Pedigree` file or keep file was
changed.

## PART 2 — FOR AI / DEVELOPERS

- `useSettingsSyncBindings` keeps the `handleSavePreferences` form-submit fallback and adds
  `savePreferencePatch(patch, message?)` which calls `onUpdateSettings(patch, { silent: true })`
  and `triggerSavedFeedback(message)`. `identityPreferencePatch()` trims the identity/contact
  fields and keeps `workspaceNameOnboarded: true`. Returned setters for units, currency, species,
  generations, preset and checkboxes now call those save handlers. `saveIdentityPreferences` is
  exposed and wired to every identity input's `onBlur`.
- Tests use defect ids in their titles: three `SETTINGS-STICKY-SAVE-1` cases in
  `settingsAndSyncScreenFlows.render.test.tsx` (phone width has no Save button and no
  `.sticky.bottom-4` bar; text field persists on blur with no Save button; unit/depth/currency save
  separately) and one `CALENDAR-OUTGOING-WORDS-1` case checking `Two-way`, the new sentence and
  no `Outgoing` wording.
- `saveFailureNotice.settingsPanels.render.test.tsx` checks the settings short line is near the
  top, above the form, and no `Save App Preferences` button exists.
