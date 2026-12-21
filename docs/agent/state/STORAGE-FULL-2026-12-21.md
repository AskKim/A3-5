SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Storage-near-full walk — add, import, ZIP backup, Settings — 2026-12-21

**Last-Edited Timestamp:** 2026-12-21

**Job:** idle work shape 8 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md` — "The same walk with the network cut and storage near full" — taking open row `W1` of `workorder-storage-full-walk.yaml` (`STORAGE-FULL-WALK-1`), the near-full half. Read-only walk; no app code, copy, test, gate, ceiling, prompt, release file or `AskKim/Pedigree` change.

**Base:** fresh `origin/main` from `AskKim/A3-5`, `511b580c9ff58efcc17ffeba81f935221956a4ed` (`511b580c9`). Keeper build `npm run build` on that tree; `dist/build.json` = `entry assets/index-DwEp0jz7.js`, `appVersion 0.1.0-alpha.4`, `builtAt 2026-12-21T19:59:42.198Z`, `commit 511b580c`, `dev false`; `verify:chunks` = 127 precache entries / 4625 KiB, boot 23 chunks / 1213 KiB.

**Browser and server:** cloud preview browser (Chromium, Chrome 158 user agent `Windows NT 10.0; Win64; x64`), persistent browser profile. Python static server on port 3000 served `dist/`. Every path was tried in order at 390 × 844 and again at 1280 × 900. Not a phone or installed PWA.

## PART 1 — FOR HUMANS

**Short answer: the app is near full, and two of the four paths stalled. Add Rabbit and the small CSV import both refused with clear messages and saved nothing; Complete Backup (.ZIP) and opening Settings finished with no stall.** The ZIP backup did not stall, but the workspace was empty at that point (0 animals, 3.2 KB archive), so the backup had very little to write. Settings opened normally, but its storage summary read `0.1% of browser space` while the browser was refusing writes. The app kept working after every path, and no half-written record was seen.

### Near-full proof

- Real large OPFS writes, no fake in-app hooks and no save-path change: wrote 778,043,392 B into OPFS `/w1fill/` (five 128 MiB files and 102 1 MiB files). The next 1 MiB write to `small102` failed: `QuotaExceededError: The operation failed because it would cause the application to exceed its storage quota.`
- Browser-reported storage at the fill: `navigator.storage.estimate()` = usage 784,102,870 B, quota 11,521,521,110 B, free 10,737,418,240 B (10 GiB). After many more small writes the browser still reported free 10,737,418,240 B because quota rose with usage. The browser therefore reported 10 GiB free and Settings showed 0.1% while real OPFS writes were refused at about 748 MiB used.
- Workspace before the paths: clean Rabbit-only profile, onboarding finished with Rabbit, empty herd, no sample herd; OPFS `/db/pedigree_master.sqlite` 323,584 B. The Admin Storage Stress page is not in the keeper build (`storage-stress` switched off in `CHANGELOG`), so the fill used real large OPFS origin writes.

### The four results

| Path | 390 × 844 | 1280 × 900 | Saved? | App kept working? |
| --- | --- | --- | --- | --- |
| **1. Add one animal in Herd** | Opened `Add Rabbit`; typed name `Storage Full Rabbit`, ID `SF-390`, breed `New Zealand`, sex Doe; pressed `Save Rabbit`. First stall on Save. | Same with name `Storage Full Rabbit 1280`, ID `SF-1280`, breed `New Zealand`, Doe; pressed `Save Rabbit`. First stall on Save. | **No.** Herd stayed `Active (0)`; database file stayed 323,584 B; editor stayed open with the inline alert saying typed entries were kept intact. | **Yes.** Alerts were dismissible/openable; `Open Recovery & Backups` in the editor closed it and went to Import/Export. |
| **2. Import a small CSV from Import/Export** | In section `02 · Imports`, 2B, uploaded `storage-full-import.csv` (186 B; 1 row, `Storage Full Import`, `SF-1`, Buck, `2025-03-01`, `New Zealand`, `Red`, Rabbit). Review showed `Animals & Ancestors 1`, `0 parent links`, `Weights and care 1`, `All 15 columns are mapped.`; pressed `Merge 1 Animals Into This App`. First stall at Merge. | Same file and review; pressed `Merge 1 Animals Into This App`. First stall at Merge. | **No.** Hub stayed `All Records 0 animals · 0 breedings`; database file stayed 323,584 B; review stayed on screen; screen said the import did not finish. | **Yes.** Clear `did not finish` sentence was shown; no half-written animal appeared. |
| **3. Write Complete Backup (.ZIP)** | In section `01 · System Backup`, pressed `Complete Backup (.ZIP)`. Finished with **no stall**: download `pedigree-archive-2026-12-21-151223.zip`, status `Saved pedigree-archive-2026-12-21-151223.zip to your browser's Downloads folder (0 animals · 0 photo files · 3.2 KB).` | Pressed `Complete Backup (.ZIP)`. Finished with **no stall**: download `pedigree-archive-2026-12-21-151437.zip`, same status with that filename (0 animals · 0 photo files · 3.2 KB). | **Yes, archive saved** (empty workspace: 0 animals, 0 photos, 3.2 KB). `Local Backups` stayed 0 snapshots; backup banner changed to `Workspace data backed up externally` / `just now`; OPFS `/tmp/` empty after. | **Yes.** No alert or error from the backup; full-storage banner remained at top. |
| **4. Open Settings** | Pressed `Settings`. Finished with **no stall**: `/settings/` opened and showed `Settings & Preferences`. | Pressed `Settings`. Finished with **no stall**: `/settings/` opened and showed `Settings & Preferences`. | **Not a save path.** Storage & Photos summary read `0.1% of browser space · 0 photos · 1280px · Crisp & Lean` — a misleading readout while writes were refused. | **Yes.** Existing full-storage banner and `Not saved. Open the warning` alert stayed visible; no new stall or message. |

### Exact screen words at the stalls

- **Top banner (after the first refused save):** `This app's storage in this browser is full. Free some space, or export a backup first.` with buttons `Open Recovery & Backups` and `Dismiss` (the Recovery button is hidden on Import/Export; `Dismiss` remains).
- **Path 1 inline alert:** `Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.` with `Open Recovery & Backups`.
- **Path 2 alerts:** `Not saved. Open the warning`; and `The import of "storage-full-import.csv" did not finish. Look at your herd to see what arrived, then try the file again if anything is missing.`
- **Path 3:** `Saved pedigree-archive-2026-12-21-151223.zip to your browser's Downloads folder (0 animals · 0 photo files · 3.2 KB).` (390); `Saved pedigree-archive-2026-12-21-151437.zip to your browser's Downloads folder (0 animals · 0 photo files · 3.2 KB).` (1280).
- **Path 4:** `Settings & Preferences`; `Device Storage, Photos & Memory`; `0.1% of browser space · 0 photos · 1280px · Crisp & Lean`.

### Storage numbers at each path (browser-reported)

| Path and width | Usage | Quota | Free | First stall or result |
| --- | --- | --- | --- | --- |
| 1 · 390 × 844 | 784,108,963 B | 11,521,527,203 B | 10,737,418,240 B | Stall on `Save Rabbit`; DB 323,584 B |
| 1 · 1280 × 900 | 784,141,142 B | 11,521,559,382 B | 10,737,418,240 B | Stall on `Save Rabbit`; DB 323,584 B |
| 2 · 390 × 844 | 784,119,625 B | 11,521,537,865 B | 10,737,418,240 B | Stall on Merge; DB 323,584 B |
| 2 · 1280 × 900 | 784,155,269 B | 11,521,573,509 B | 10,737,418,240 B | Stall on Merge; DB 323,584 B |
| 3 · 390 × 844 | 784,141,123 B | 11,521,559,363 B | 10,737,418,240 B | No stall; 3.2 KB ZIP |
| 3 · 1280 × 900 | 784,176,767 B | 11,521,595,007 B | 10,737,418,240 B | No stall; 3.2 KB ZIP |
| 4 · 390 × 844 | 784,141,123 B | 11,521,559,363 B | 10,737,418,240 B | No stall; false `0.1%` readout |
| 4 · 1280 × 900 | 784,176,767 B | 11,521,595,007 B | 10,737,418,240 B | No stall; false `0.1%` readout |

### Worst case

**The worst case is the misleading storage picture, not a silent save failure.** Saves and imports refuse cleanly and say the storage is full; the keeper loses no typed entries and no half-written record appears. But `navigator.storage.estimate()` reported 10 GiB free at the moment OPFS refused a 1 MiB write, and Settings still says `0.1% of browser space` while every save is refused. A keeper who looks at Settings would think there is plenty of room. The ZIP backup is the safest path here: it finished at 3.2 KB on an empty workspace, so a large workspace near the same limit was not tested.

**Defect named (no fix in W1):** `STORAGE-FULL-ESTIMATE-MISMATCH-1` — browser/Settings free-space readout disagrees with actual OPFS write refusal at about 748 MiB used; needs its own row.

### What was not tested

- **Not tested in other browsers or devices:** Firefox, Safari, WebView, a real phone, an installed PWA, or Windows/Android file pickers. This was cloud preview Chromium 158, Chrome 158 user agent, desktop-like window, persistent profile.
- **Network:** the network stayed online throughout. The shape's network-cut half is not part of W1's near-full path list and was not rerun here.
- **Fill method:** the Admin Storage Stress page fill was not used (page not in keeper build); fill was real OPFS origin writes through browser page code, with no mock quota and no app save-path hook.
- **Other paths:** not tried: restoring or merging a backup, Download Raw `.SQLITE`, Timestamped Full Backup `.JSON`, Photos Folder Backup, freeing storage, or retrying after recovery. The ZIP backup was not opened or restored after download.
- **State:** one empty Rabbit workspace (0 animals) was used; backup size and other paths with many animals near the limit were not tested. Path 1's "typed entries kept intact" was read from the screen alert and open editor, not field-by-field compared afterward.

## PART 2 — FOR AI / DEVELOPERS

- **Reset and fill:** fresh browser profile; completed onboarding (Rabbit only, farm name unchanged, no sample herd). Created `w1fill` in OPFS root and wrote real files: five 128 MiB `big*` files and 102 1 MiB `small0..small101` files = 778,043,392 B. The next 1 MiB write failed `QuotaExceededError: The operation failed because it would cause the application to exceed its storage quota.` Browser estimate at fill: usage 784,102,870 B, quota 11,521,521,110 B, free 10,737,418,240 B. `navigator.storage.estimate()` tracks its own growing quota; do not treat its `free` value or the Settings percentage as proof of writable space.
- **Runtime use:** no app hooks, no quota stub, no save-path override. Used the real UI at 390 × 844 and 1280 × 900 (viewport set at the start of each browser call; in-app anchors, not full page loads, after onboarding). The temporary CSV was `w1-import.csv` (186 B) at workspace root during the walk and was deleted before commit; it was uploaded to the 2B file input, which accepted `.csv,.tsv,.txt,.json,.zip`.
- **OPFS database:** `/db/pedigree_master.sqlite` was 323,584 B before and after every failed add/import; after backup it was unchanged. `/tmp/` was empty after both ZIP backups.
- **Observed source paths:** Add Rabbit uses `src/components/AnimalEditorModal.tsx` (`Save Rabbit` → `requestClose` guards unsaved discard with `confirmDiscard`; failure keeps the dialog open), save/import storage refusal surfaces via `src/storage/databaseStore.ts` and `src/hooks/workspaceStore/useAnimalsCrud.ts`; import review/commit is `src/components/external-importer/` and `src/hooks/workspaceStore/useBackupFileTransfers.ts`; Complete Backup (.ZIP) is `src/components/hub/useHubBackupActions.ts` `handleDownloadCompleteZip`; Settings route is `/settings/` with `Device Storage, Photos & Memory` summary. This walk did not change any of those files.
- **Exact screen words:** captured above; at 390 and 1280 the same alert and status text appeared. Top banner: `This app's storage in this browser is full. Free some space, or export a backup first.` Add alert: `Could not save record to browser storage — your typed entries have been kept intact. Open Recovery & Backups to export or free space, then try again.` Import alerts: `Not saved. Open the warning` and `The import of "storage-full-import.csv" did not finish. Look at your herd to see what arrived, then try the file again if anything is missing.` Backup status: `Saved pedigree-archive-2026-12-21-151223.zip to your browser's Downloads folder (0 animals · 0 photo files · 3.2 KB).` (and `151437` at 1280). Settings summary: `0.1% of browser space · 0 photos · 1280px · Crisp & Lean`.
- **Docs only:** this page, its rows in `docs/README.md`, `docs/agent/README.md` and `docs/agent/LIVE_DOCS.txt`, plus regenerated `KNOWLEDGE_BASE.md` if the generator changes it. No `src/` or `scripts/` file changed by this walk.
