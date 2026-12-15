SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: keeper walk Settings fixes 1, 2 and 4

**Last-Edited Timestamp:** 2026-12-15

**Chat:** Freebuff, chat folder `eded151b3ca52f8db2e26a42` (the chat's own branch was
`freebuff/eded151b3ca52f8db2e26a42`).
**Branch:** `freebuff/eded151b3ca52f8db2e26a42`, cut from `origin/main` at `2675f2f0e`.

## PART 1 — FOR HUMANS

**Done.** Fixed findings 1, 2 and 4 from
`docs/agent/findings/KEEPER_WALK_SETTINGS_AND_DEVICE_SETUP_2026-12-15.md`. Finding 3 (desktop
install wording and the install-prompt instance) is Kim's call and was left untouched.

- Hidden `tasks` no longer leaves pointers on Home, Rabbit hub cage cards or Settings calendar.
  The Home agenda with its counts and agenda export leaves, the cage-card task excerpt leaves, and
  the calendar's task count, task export, auto-send switch and task-naming block leave. Calendar
  destination modes, calendar import, Google controls and alarms stay when `ics-calendar` is on.
  `+ Assign...` stays on cage cards because assigning an animal to a cage belongs to cages, not to
  `tasks`.
- Settings section 6 now names only what is present. The heading, subtitle and body heading come
  from the same module switches: in the keeper build the heading is `Backup, Install & Shortcuts`,
  the subtitle is `Backup hub, offline Home Screen setup, and keyboard shortcuts`, and the body
  heading is `BACKUP`; the summary still says `8 shortcuts`. All six source occurrences of the old
  section name in restore/backup instructions (four in `backupArchive.ts`, one in
  `encryptedExport.ts`, one in `pedigreeAppWiring.ts`) now say `Backup, Install & Shortcuts`.
- Device Setup's `How to proceed` and the Hub control both say `Connect Backup Folder`, while the
  Hub section keeps its own `Pre-Prune Off-App Backup Sync Folder` heading.

**Fragility note.** Driving the section heading from the switches means a build with `p2p-sync` or
`cloud-sync` on prints `Sync` in the heading, so a static restore string cannot match every build's
full heading. The keeper-facing strings are pinned to the keeper heading, and
`keeperSettingsSectionNames.test.ts` now computes the heading from the same label helper using
`MODULE_STATUS`, so a future switch flip that makes the instruction strings stale fails that test.

**In flight.** Nothing. Landing is next with `npm run land`.

**Waiting on whom.** No one for findings 1, 2 and 4. Finding 3 still waits on Kim.

**Seen in the browser.** Local production build, 390 × 844 and 1280 × 900, with the browser-local
`tasks` override set hidden (`pedigree.dev.moduleStatusOverrides.v1 = {"tasks":"hidden"}`):
Home showed `Gestations` and `Startup` but no `Workspace Agenda`, agenda counts, `Export Agenda
.ICS` or `Open Chores`; the Rabbit hub showed 13 cage cards with occupants and `+ Assign...` but no
`open task(s)` excerpt and no `Rabbit Master Task List` block; Settings → `Calendar Integration &
Task Alarms` showed calendar import and alarms but no open-dated-task count, `Export … Open Tasks
(.ICS)`, auto-send switch or `Task Naming Conventions`; Settings section 6 showed `Backup, Install &
Shortcuts`, `1 vault snapshot · Install available · 8 shortcuts`, `Backup hub, offline Home Screen
setup, and keyboard shortcuts`, `BACKUP`, `Open Backup & Export Hub`, install card and 8 shortcuts;
Device Setup showed `Connect Backup Folder:`; the Hub showed `Pre-Prune Off-App Backup Sync Folder`
above `Connect Backup Folder`. Screenshots were taken and inspected locally at both widths.

**Files touched.**

| File | What changed |
| --- | --- |
| `src/components/HomeSpeciesScreen.tsx` | Gates the agenda section on `tasksEnabled`. |
| `src/components/facility/FacilityPenCard.tsx` | Gates the open-task excerpt on `isAppRouteEnabled('tasks')`. |
| `src/components/settings-sync/CalendarSection.tsx` | Gates auto-send, task naming and bulk task export on `tasks` while keeping calendar import/destination/alarms. |
| `src/components/settings-sync/useSettingsSyncBindings.tsx` | Returns an empty `openDatedTasks` list while `tasks` is hidden. |
| `src/components/settings-sync/BackupInstallShortcutsSection.tsx` | Uses the dynamic section and library labels and the shared backup-folder name. |
| `src/components/settings-sync/settingsSyncTypes.tsx` | Adds the pure label builder shared with the keeper Settings section-name test. |
| `src/engine/primitives/browserRuntimeSurfaces.ts` | Device Setup next action says `Connect Backup Folder`. |
| `src/components/UnifiedBackupVaultPanel.tsx` | Both Hub connect buttons say `Connect Backup Folder`; section heading unchanged. |
| `src/domain/backupArchive.ts`, `src/domain/encryptedExport.ts`, `src/app/pedigreeAppWiring.ts` | Restore/backup instructions point at `Backup, Install & Shortcuts`. |
| Component and domain test files | Red-first regression tests and updated section-heading expectations. |
| `KNOWLEDGE_BASE.md` | Regenerated with `npm run knowledge:write`. |
| `docs/README.md` | Index row for this state page. |

**Next exact step.** Commit these changes, fetch and merge `origin/main` immediately before queueing
with the wire entry and `LANDED.md` line in that merge commit, then run `npm run land`.

## PART 2 — FOR AI / DEVELOPERS

Red first: the focused run failed 9 tests in 7 files (126 passed). After the fix the focused suite
passed 137 tests in 8 files, including `keeperSettingsSectionNames.test.ts`.

Checks on the final source:

- `npx tsc --noEmit` — exit 0.
- `npm run build` — exit 0.
- `npm run verify:chunks` — PASS: 108 chunks, 620 static edges, 0 cycles, largest code chunk
  372 KiB (`index-7IHrHkbr.js`), precache 128 entries / 4414 KiB, boot 25 chunks / 1203 KiB.
- `npm run verify:hidden-omission` — PASS: 15 hidden screens absent from `dist` and the precache
  (4414 KiB precached, budget 4488); 128/132 precache entries, 108/112 chunks.
- `npm run verify:gates` — PASS after `npm run knowledge:write`.
- Focused command: `npx vitest run src/components/__tests__/homeSpeciesScreenFlows.render.test.tsx
  src/components/__tests__/facilityPenCard.render.test.tsx
  src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx
  src/components/__tests__/desktopTauriInstallPrompts.render.test.tsx
  src/components/__tests__/healthAndSettingsPanels.render.test.tsx
  src/components/__tests__/DeviceCapabilityCard.test.tsx
  src/components/__tests__/componentsModalBacklogResiduals.test.tsx
  src/domain/__tests__/keeperSettingsSectionNames.test.ts --reporter=dot` — 8 files, 137 tests passed.

Hiding `tasks` by Admin → Hide Module Helper is a runtime override, not a build-time module-hide
change (`tasks` remains active in `MODULE_STATUS`), so no build chunk was expected to leave. Gate
numbers stayed at the same counts before and after the final source change (108 chunks / 620
edges / 372 KiB largest; hidden omission 15 screens absent / 128 precache entries).
