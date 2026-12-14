SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State: F10-3, the Settings section a keeper is told to open

**Last-Edited Timestamp:** 2026-12-14

**Chat:** Freebuff, chat folder `d7261e2caee99f3b26134371` (the chat's own branch was
`freebuff/d7261e2caee99f3b26134371`).
**Branch:** `fix/f10-3-settings-section-name`, cut from `origin/main` at `df552592e`. Pushed, not landed.

## PART 1 — FOR HUMANS

**Done.** The herd backup banner told a keeper to open `Settings → Backups & Import`. Settings has no such
section, so the keeper walked to Settings and found no door. The section is
`Backup, Sync, Install & Shortcuts`. Six more keeper sentences named a Settings door that does not exist:
one on the device card, one in the startup-recovery message, and four inside the files the app writes for
a keeper (the backup `.ZIP` READMEs and the encrypted backup READMEs). All seven now name the section and
the button that are really there.

**In flight.** Nothing. The strings and the new check are written; the gates run below.

**Waiting on whom.** No one to land this branch: the owner asked for a branch and a push, and no landing.
The branch waits for Kim (or a later chat) to land it.

**Seen in the browser.** Dev server on port 3000, at 390 × 844 and 1280 × 900. The herd banner reads
`Download a complete .ZIP backup (Settings → Backup, Sync, Install & Shortcuts) to safeguard your records,
SQLite database, and images.` above `Save to Vault`, `Open Backups` and `Snooze 24h`, and it wraps inside
its card. The Settings overview card shows the same sentence with the heading `Backup, Sync, Install &
Shortcuts` on the same screen. The hub's section `01 · System Backup` shows the same sentence. On the hub
that sentence still sends a keeper to Settings for a button on that page: recorded as a finding below.

**Files touched.**

| File | What changed |
| --- | --- |
| `src/domain/backupStatus.ts` | The banner sentence: `Settings → Backups & Import` → `Settings → Backup, Sync, Install & Shortcuts`. |
| `src/engine/primitives/browserRuntimeSurfaces.ts` | The unknown-browser install step: `Settings → Device Capability` → `Settings → Device Storage, Photos & Memory`. |
| `src/domain/backupArchive.ts` | Two generated README sentences: `Open Data Portability & Backups` and `Restore or Merge` → `Backup, Sync, Install & Shortcuts → Open Backup & Export Hub → Restore / Replace (.JSON / .ZIP)`. |
| `src/domain/encryptedExport.ts` | The encrypted backup README: the same two wrong names, same fix. |
| `src/app/pedigreeAppWiring.ts` | The other encrypted backup README: `Settings -> Import Backup` → the real section, the hub button and `Restore / Replace (.JSON / .ZIP)`. |
| `src/hooks/workspaceStore/useStartupHydration.ts` | The startup-recovery message: `Import & Settings -> Diagnostics & Support` → `Settings -> Developer -> Diagnostics & Support`. |
| `src/hooks/__tests__/startupHydrationRemainder.test.ts` | The one assertion that pinned the old recovery sentence, updated to the new one. |
| `src/domain/__tests__/keeperSettingsSectionNames.test.ts` | New check: every `Settings → <name>` keeper sentence must name a section Settings shows. |
| `docs/README.md` | One row for this page. |

**Next exact step.** `git push` is done for this branch; the next act is a landing by whoever owns the
queue: `npm run land` on `fix/f10-3-settings-section-name` after merging `origin/main`.

## PART 2 — FOR AI / DEVELOPERS

The real names are read from the source, never copied: each Settings section's own `<h2>` span in
`src/components/settings-sync/*Section.tsx`, the six Jump-to-Section tab labels in
`useSettingsSyncBindings.tsx`, and the Quick Launcher labels in `SettingsOverviewPanel.tsx`, because a
path may pass through a launcher such as `Developer`. The check scans `src/**` (tests excluded) for
`Settings → <name>` and `Settings -> <name>` and fails with the file and the wrong name. Run it alone with
`npx vitest run src/domain/__tests__/keeperSettingsSectionNames.test.ts`; it also runs in `verify:coverage`.

Findings left alone on purpose, because each right answer is a judgement call:

- `src/domain/alternativeCertificates.ts:370` names `Settings → Farm & Identity → Breeder Name`. Both are
  real: `Farm & Identity` is the Jump-to-Section tab, and the section heading is `Farm & Breeder Identity`.
  One section has two names; which one a keeper should be told is Kim's call.
- `src/components/hub/HubBackupPanel.tsx:429` says `inspect Diagnostics in Settings`. Diagnostics sits
  behind Settings → Developer, so the sentence is vague, not false.
- `src/hooks/workspaceStore/useAnimalsCrud.ts:417` and `src/components/animalEditor/DeleteAnimalDialog.tsx:66`
  say `Backups: Hub → Backups`. The hub section is `01 · System Backup`.
- `src/components/hub/HubBackupPanel.tsx` prints the banner sentence on the hub itself, beside the
  `Complete Archive (.ZIP)` button, so on that screen the sentence still sends a keeper to Settings for a
  button already under the finger. Fixing it needs per-screen wording, which is a product call.
