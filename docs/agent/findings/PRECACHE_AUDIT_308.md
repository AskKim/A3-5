SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Keeper offline precache audit — what a fresh install still carries

Read-only audit. No source file and no budget file changed.

## Method

- Built the keeper bundle with `npm run build` (base `/`).
- Read the Workbox manifest from the built `dist/sw.js` and sized every listed file in `dist/`.
- Result: **102 entries, 4,735,046 B = 4,624.07 KiB** (4.52 MiB). `npm run verify:chunks` reports
  the same set as 102 entries / 4625 KiB, inside the unchanged keeper ceiling of 133 entries /
  4689 KiB. Every entry is listed biggest first in the appendix.
- **Main menu** means the desktop primary navigation row: All Species, Dashboard, Herd, Bench,
  Breeding Record, Growth, Pedigree, Memo Pad, Reports. Settings, Import/Export, Developer and
  Admin are in the hamburger `TopMenu` and in the phone `More` sheet; they are not in the primary
  navigation row. The phone bottom bar pins screens from the same catalog, and its `More` sheet
  lists every enabled screen.
- **CANDIDATE** means leaving the entry out of the precache still lets the app boot and work
  offline on a first run, or the affected screen opens with a clear message. Lazy routes already
  use `RouteErrorBoundary`: it shows `Could not open <screen>` and `This screen could not load
  because a file did not download, often after an update or while offline. Your saved records on
  this device stay safe.` with a `Try again` button.

## PART 1 — FOR HUMANS

Most of the bytes a fresh install carries are essential. The boot shell, React, styles, the
SQLite WASM storage engine, the storage worker and the primary-nav screens account for nearly
all of the biggest 15. The backup and export code (`domain-backups`) is also needed offline
because `Log Rabbit Breeding` awaits it before it saves.

Only two screens in the biggest 15 are outside the primary navigation row and are safe to treat
as candidates: the **Import / Export hub** (263.1 KiB, plus its 19.4 KiB sibling) and **Settings**
(140.8 KiB, plus its 4.3 KiB sibling). If either is left out of the precache, opening it offline
on a fresh install shows the clear `Could not open ...` message described above. The cost is
that a first-run user with a full device could not open Recovery & Backups until one online
visit, and Settings storage/backup status would also need one online visit.

The third biggest candidate is not a screen: the three self-hosted fonts (Fraunces 57.6 KiB,
JetBrains Mono 29.1 KiB, Plus Jakarta Sans 19.7 KiB; 106.4 KiB together). They use
`font-display: swap` with Georgia / system-ui fallbacks, so the app still boots and works
offline with fallback fonts; only the look changes. `calendarImportWrite` (36.3 KiB) is a
follow-on candidate, but only if both Settings and Import/Export leave the precache.

Kept on purpose: `DevelopmentRouteView` (owner ruling ADMIN-DEV-BULLETPROOF-1 of 2026-12-17,
locked by `rescuePrecache.test.ts`), `PrintPreviewModal` (statically imported by Reports,
Dashboard, Breeding and Pedigree), `SchedulerGantt` and `TasksScreen` (Tasks is reachable from
Dashboard and the phone `More` sheet).

## PART 2 — FOR AI / DEVELOPERS

### The 15 biggest entries

| # | Entry | KiB | Loaded by | On main menu? | Verdict |
| ---: | --- | ---: | --- | --- | --- |
| 1 | `assets/sql-wasm-Bu87Kycj.wasm` | 672.1 | Storage layer (`sql.js` SQLite), loaded on the first storage call | All screens (boot dependency) | KEEP |
| 2 | `assets/index-B5NwMp2u.js` | 330.1 | App entry and shell | All screens | KEEP |
| 3 | `assets/ImportExportHubScreen-BYItE3nc.js` | 263.1 | Import / Export hub (Recovery & Backups): hamburger menu, phone `More` → Import, Getting Started storage-full alert, shortcut I | No | CANDIDATE |
| 4 | `assets/vendor-react-N-RL57wF.js` | 212.7 | React runtime | All screens | KEEP |
| 5 | `assets/HerdScreen-DZmPNpki.js` | 208.2 | Herd screen | Yes | KEEP |
| 6 | `assets/domain-backups-B3VhjG7w.js` | 175.3 | Backup/restore parser and merge, `editPairing`; awaited by `Log Rabbit Breeding` (`logBreedingActionLazy`) and backup/import actions | Yes (Breeding Record + backups) | KEEP |
| 7 | `assets/storage-sqlite-CwozIyOu.js` | 170.5 | Storage adapter | All screens (boot) | KEEP |
| 8 | `assets/offThreadWorkerClient-CuvsRajA.js` | 150.1 | Off-thread archive worker client; modulepreloaded by `index.html` and used for backup archive parsing | All screens (boot) | KEEP |
| 9 | `assets/BreedingScreen-BhnXDUNA.js` | 143.9 | Breeding Record screen | Yes | KEEP |
| 10 | `assets/SettingsRouteView-qSilQJ5i.js` | 140.8 | Settings screen: hamburger menu, phone `More` → Settings | No | CANDIDATE |
| 11 | `assets/aiStudioShared-BoYZtqjo.js` | 140.1 | Shared lazy shell UI: `PrimaryNavEnhanced`, `MobileBottomNavEnhanced`, `TopMenu`, `PwaInstallBanner` (Getting Started step 3), shared pickers | Yes (nav shell) | KEEP |
| 12 | `assets/DevelopmentRouteView-HrZaAe6S.js` | 138.5 | Developer screen: hamburger menu → Developer and the offline pill opens it | No | KEEP (owner ruling ADMIN-DEV-BULLETPROOF-1) |
| 13 | `assets/index-Dkw3u8_Z.css` | 137.8 | App stylesheet | All screens | KEEP |
| 14 | `assets/SpeciesDashboardScreen-uDQ81SDC.js` | 118.5 | Dashboard / Species Hub | Yes | KEEP |
| 15 | `assets/PrintPreviewModal-D1TdCS61.js` | 96.4 | Print-preview modal, statically imported by Reports, Dashboard, Breeding, Pedigree and others | Yes | KEEP |

### Candidates outside the biggest 15

| Entry | KiB | Loaded by | On main menu? | Verdict |
| --- | ---: | --- | --- | --- |
| `fonts/fraunces-latin.woff2` | 57.6 | Display font via `index.css` (`--font-display: "Fraunces", Georgia, serif; font-display: swap`) | Not a screen | CANDIDATE (offline fallback font) |
| `fonts/jetbrains-mono-latin.woff2` | 29.1 | Mono font via `index.css` (fallback `ui-monospace`, `SFMono-Regular`, `monospace`) | Not a screen | CANDIDATE (offline fallback font) |
| `fonts/plus-jakarta-sans-latin.woff2` | 19.7 | Sans font via `index.css` (fallback `system-ui`, `-apple-system`, `sans-serif`) | Not a screen | CANDIDATE (offline fallback font) |
| `assets/calendarImportWrite-B3TBVbYM.js` | 36.3 | Calendar import writer, imported by Settings calendar integration and the Import / Export hub (the `calendar` module is hidden in the keeper) | No | CANDIDATE only if Settings and Import / Export leave; otherwise KEEP with them |

Siblings of the two screen candidates: `assets/ImportExportHubScreen-FtmIstKp.js` (19.4 KiB) and
`assets/SettingsRouteView-hkeFlN-h.js` (4.3 KiB).

## Appendix — every keeper precache entry, biggest first

| # | Entry | KiB | Bytes |
| ---: | --- | ---: | ---: |
| 1 | `assets/sql-wasm-Bu87Kycj.wasm` | 672.1 | 688280 |
| 2 | `assets/index-B5NwMp2u.js` | 330.1 | 338056 |
| 3 | `assets/ImportExportHubScreen-BYItE3nc.js` | 263.1 | 269416 |
| 4 | `assets/vendor-react-N-RL57wF.js` | 212.7 | 217829 |
| 5 | `assets/HerdScreen-DZmPNpki.js` | 208.2 | 213169 |
| 6 | `assets/domain-backups-B3VhjG7w.js` | 175.3 | 179503 |
| 7 | `assets/storage-sqlite-CwozIyOu.js` | 170.5 | 174542 |
| 8 | `assets/offThreadWorkerClient-CuvsRajA.js` | 150.1 | 153670 |
| 9 | `assets/BreedingScreen-BhnXDUNA.js` | 143.9 | 147335 |
| 10 | `assets/SettingsRouteView-qSilQJ5i.js` | 140.8 | 144162 |
| 11 | `assets/aiStudioShared-BoYZtqjo.js` | 140.1 | 143507 |
| 12 | `assets/DevelopmentRouteView-HrZaAe6S.js` | 138.5 | 141824 |
| 13 | `assets/index-Dkw3u8_Z.css` | 137.8 | 141127 |
| 14 | `assets/SpeciesDashboardScreen-uDQ81SDC.js` | 118.5 | 121330 |
| 15 | `assets/PrintPreviewModal-D1TdCS61.js` | 96.4 | 98747 |
| 16 | `assets/AnimalEditorModal-D1lZhLKR.js` | 89.1 | 91219 |
| 17 | `assets/domain-foundations-Dd7WhfHW.js` | 87.2 | 89275 |
| 18 | `assets/PedigreeScreen-DSADjKEW.js` | 84.6 | 86591 |
| 19 | `assets/pedigreeAppWiring-DDTLjO03.js` | 71.1 | 72830 |
| 20 | `assets/SpeciesDashboardScreen-D4j9GzeF.js` | 60.3 | 61778 |
| 21 | `fonts/fraunces-latin.woff2` | 57.6 | 58984 |
| 22 | `assets/vendor-sql-QLUPmRbl.js` | 56.0 | 57392 |
| 23 | `assets/TasksScreen-O-Lm1anh.js` | 53.0 | 54288 |
| 24 | `assets/BenchScreen-D3ISjLDk.js` | 52.4 | 53642 |
| 25 | `assets/carrierGenetics-DglbCzl5.js` | 51.3 | 52527 |
| 26 | `assets/registry-D7Afkxv0.js` | 46.4 | 47556 |
| 27 | `assets/deviceCapabilityDetector-DhtvsDnI.js` | 46.0 | 47094 |
| 28 | `assets/SpeciesEditorModal-BSK75Wtj.js` | 39.8 | 40787 |
| 29 | `assets/vendor-icons-DYR-cEJT.js` | 39.4 | 40295 |
| 30 | `assets/SchedulerGantt-sSuGE7u4.js` | 36.6 | 37526 |
| 31 | `assets/calendarImportWrite-B3TBVbYM.js` | 36.3 | 37214 |
| 32 | `assets/HomeSpeciesScreen-C17yy3jR.js` | 32.8 | 33553 |
| 33 | `fonts/jetbrains-mono-latin.woff2` | 29.1 | 29748 |
| 34 | `assets/storage-sync-DwPXN0MN.js` | 28.6 | 29245 |
| 35 | `assets/photoHydration-DASqEROE.js` | 26.4 | 26999 |
| 36 | `assets/archiveInspector-DAt5Cp2C.js` | 24.0 | 24605 |
| 37 | `assets/GettingStartedScreen-CitnAQ_s.js` | 23.7 | 24279 |
| 38 | `assets/DeviceCapabilityCard-BOWQtMwn.js` | 20.7 | 21225 |
| 39 | `assets/backupArchive-pwn3L-u2.js` | 20.2 | 20702 |
| 40 | `assets/storageProtection-D3ruC97b.js` | 19.9 | 20332 |
| 41 | `fonts/plus-jakarta-sans-latin.woff2` | 19.7 | 20212 |
| 42 | `assets/qrCode-D-GFEZNl.js` | 19.4 | 19887 |
| 43 | `assets/ImportExportHubScreen-FtmIstKp.js` | 19.4 | 19830 |
| 44 | `assets/BreedingScreen-inQ5bcaN.js` | 17.4 | 17796 |
| 45 | `assets/speciesMigration-DKMLASpY.js` | 17.3 | 17735 |
| 46 | `assets/cloudAppFolderSync-D1w3OIlo.js` | 15.9 | 16231 |
| 47 | `index.html` | 15.7 | 16088 |
| 48 | `assets/calendarExport-WQ7wqDWG.js` | 15.6 | 15964 |
| 49 | `assets/alternativeCertificates-CnF0iwcs.js` | 15.5 | 15826 |
| 50 | `assets/herdSelectors-CiykrMT-.js` | 13.8 | 14167 |
| 51 | `assets/googleCalendarTransport-BS0PKmgP.js` | 12.8 | 13122 |
| 52 | `assets/conflictResolver-Dn1s-vTC.js` | 12.4 | 12668 |
| 53 | `assets/SampleDataNotice-659RLSFS.js` | 12.3 | 12625 |
| 54 | `assets/shareablePedigreeCard-CIYEW--i.js` | 12.1 | 12390 |
| 55 | `boot/guard.js` | 12.0 | 12293 |
| 56 | `assets/archiveAndCsvUtils-DBXjPEca.js` | 11.9 | 12207 |
| 57 | `assets/developmentGuardrails-BSSkIcQS.js` | 11.4 | 11671 |
| 58 | `assets/webImageOptimizer-PRfcQ0np.js` | 11.1 | 11347 |
| 59 | `assets/showResults-ZIxaAHMt.js` | 9.5 | 9680 |
| 60 | `assets/supportBundle-RiDTq_DG.js` | 8.9 | 9107 |
| 61 | `assets/woolFiber-Bua3pvKE.js` | 8.4 | 8631 |
| 62 | `assets/crypto-D0plpWZR.js` | 8.4 | 8619 |
| 63 | `assets/webFileActions-_5L1y-cc.js` | 8.1 | 8296 |
| 64 | `assets/SchedulerGantt-Dat1DL3l.js` | 7.4 | 7625 |
| 65 | `assets/DevelopmentErrorBoundaryImpl-CvmSNzko.js` | 7.0 | 7120 |
| 66 | `assets/logBreedingActionLazy-DbBPH7VH.js` | 5.9 | 6056 |
| 67 | `assets/thermalCageCard-CKoj6a_-.js` | 5.8 | 5898 |
| 68 | `assets/es2018Shims-j5QFF8xh.js` | 5.2 | 5302 |
| 69 | `assets/backupSentences-BU9rA0Dr.js` | 5.1 | 5214 |
| 70 | `assets/BenchScreen-cssYfvg5.js` | 5.0 | 5093 |
| 71 | `pedigree-192x192.png` | 4.9 | 4991 |
| 72 | `assets/SettingsRouteView-hkeFlN-h.js` | 4.3 | 4385 |
| 73 | `assets/speciesMemo-3VX69LEW.js` | 3.6 | 3668 |
| 74 | `assets/NewTaskForm-B482F04_.js` | 3.5 | 3591 |
| 75 | `assets/archiveAndImport.worker-P-sZ1e98.js` | 3.3 | 3363 |
| 76 | `boot/first-paint.css` | 2.9 | 3001 |
| 77 | `assets/archiveInspector-Cfl3pgx7.js` | 2.8 | 2911 |
| 78 | `favicon.ico` | 2.7 | 2786 |
| 79 | `assets/ActiveSpeciesSwitcher-Bg_7ViXN.js` | 2.0 | 2035 |
| 80 | `manifest.webmanifest` | 2.0 | 2001 |
| 81 | `404.html` | 1.7 | 1769 |
| 82 | `assets/speciesDueCounts-D2ulDVmm.js` | 1.3 | 1376 |
| 83 | `assets/ConfirmDeletePrompt-QY5jT_xs.js` | 1.1 | 1156 |
| 84 | `notification-badge-72x72.png` | 1.1 | 1154 |
| 85 | `icon.svg` | 1.1 | 1151 |
| 86 | `assets/rolldown-runtime-CGguqr29.js` | 0.8 | 870 |
| 87 | `assets/encryptedExport-BLTwdRFl.js` | 0.7 | 743 |
| 88 | `assets/speciesDueCountsStore-Bi8DHCgs.js` | 0.5 | 555 |
| 89 | `assets/_hidden-screen_hiddenScreens-tVXOk9H3.js` | 0.5 | 555 |
| 90 | `assets/_hidden-screen_ColorGeneticsNotice-DM3Sdgzg.js` | 0.5 | 497 |
| 91 | `assets/imageOptimizer-BU8f4a37.js` | 0.3 | 333 |
| 92 | `assets/bodyConditionScale-Dxli4s5D.js` | 0.2 | 232 |
| 93 | `assets/useSpeciesReset-BD9LRVMj.js` | 0.2 | 209 |
| 94 | `runtime-cache-names.json` | 0.2 | 175 |
| 95 | `assets/_hidden-screen_RescueBundlePanel_RescueBundleLink-DnC_y6OU.js` | 0.2 | 169 |
| 96 | `assets/opfsStorage-C_E2PIcf.js` | 0.1 | 151 |
| 97 | `assets/_hidden-screen_FounderAndHeritabilityPanel-BjsQqf3H.js` | 0.1 | 69 |
| 98 | `assets/_hidden-screen_HelpDocumentationModal-COIR8CrP.js` | 0.1 | 64 |
| 99 | `assets/_hidden-screen_HealthReferenceModal-Bh8IId9W.js` | 0.1 | 62 |
| 100 | `assets/_hidden-screen_WoolHarvestPanel-DYbTEYJH.js` | 0.1 | 58 |
| 101 | `assets/_hidden-screen_ColoredGenotypeDisplay_AlleleProvenanceLegend-CGPIx11z.js` | 0.0 | 43 |
| 102 | `assets/pwaUpdateManager-Bka_bsAW.js` | 0.0 | 40 |
