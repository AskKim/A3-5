SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — SETTINGS-ERASE-ALL-POSITION-1

**Last-Edited Timestamp:** 2026-12-19

## PART 1 — FOR HUMANS

The erase-everything box on the Settings page now sits at the bottom of the page. It used to sit in
the left column directly under Device Storage, beside the right-column sections, so it appeared in
the middle of the page. The move itself changed only placement; later copy commits changed the
panel's wording and typed phrase: `9e2884d3c` replaced the raw error sentences with plain text
(`src/components/FactoryResetPanel.tsx:69-75,88-90,101-103`), and `64efe9964` changed the typed
confirmation phrase to lowercase `erase everything`, matched without regard to case, and removed
the input's uppercase styling (`src/domain/developmentGuardrails.ts:292,303-306`;
`src/components/FactoryResetPanel.tsx:222-231`). The heading still reads `Start over: erase
everything in this browser`, and the confirm step still offers `Download a backup first` and
`Erase everything, permanently`. The Storage Stress copy is still there, so both doors remain.

The Windows uninstall docs now say that uninstalling leaves app data in place, so records stay for
a reinstall. They name the data folder, and say to use the Settings erase box before uninstalling
to remove the records. The uninstaller behaviour did not change.

## PART 2 — FOR AI / DEVELOPERS

- **Defect:** `SETTINGS-ERASE-ALL-POSITION-1`, from Kim via Bea, 2026-12-18 14:48 CST.
- **Base:** fresh `origin/main` `b6da6ced7`.
- **What changed:**
  - `src/components/SettingsAndSyncScreen.tsx` — moved `<FactoryResetPanel snapshot={snapshot} testId="settings-factory-reset" />` out of the left column to after the two-column grid and the form, before the privacy footer. It is now the last Settings block, after all six sections.
  - `src/components/__tests__/settingsEraseAllPosition.test.tsx` — new render test that reads the document order of the six Settings sections and the reset panel. It requires the reset panel after every section; the old left-column order fails because Appearance, Calendar and Backup followed it.
  - `desktop-wrapper/README.md` and `desktop-wrapper/INSTALLER_TARGETS.md` — Windows uninstall note: uninstalling leaves app data in place, records stay for a reinstall, use the Settings erase box before uninstalling to remove them, and the exact data folder (`%LOCALAPPDATA%\org.askkim.pedigree\`, admin-test `%LOCALAPPDATA%\org.askkim.pedigree.admintest\`, portable `sandboxes\` beside the exe). No uninstaller code changed.
  - `docs/agent/state/factory-reset-everywhere.md` — Settings location line and Files row now say the panel sits at the bottom of Settings, moved there by `SETTINGS-ERASE-ALL-POSITION-1`.
  - `KNOWLEDGE_BASE.md` — regenerated footprint counts (852 to 853 test files, 252,068 to 252,137 test lines, 258,939 to 258,940 source lines).
  - This page, `docs/README.md`, `docs/agent/README.md` and the wire entry.
- **Left alone by this move:** `FactoryResetPanel` (later commits changed its error wording and typed phrase; see above); the Storage Stress copy; release, deploy, gates, ceilings, budgets and prompts.
- **Check:** `npx vitest run src/components/__tests__/settingsEraseAllPosition.test.tsx` failed on the old order and passes on the new order; focused factory-reset and Settings tests and `npm run verify:gates` are run before landing.
- **What Kim should recheck in Settings:** open Settings on her phone and on a desktop width; the erase-everything box should be the last box on the page, after all six sections. Open its confirm step to confirm the heading and buttons read as above and the typed phrase is `erase everything` (lowercase, matched without regard to case). Check Storage Stress still has its own copy.
