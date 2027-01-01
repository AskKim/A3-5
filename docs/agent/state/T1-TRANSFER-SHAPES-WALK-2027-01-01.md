# T1 transfer shapes — fresh two-device walk, 2027-01-01

### PART 1 — FOR HUMANS

Plain-English summary of the two-device transfer walk results.

### PART 2 — FOR AI / DEVELOPERS

**Base:** `AskKim/A3-5` `origin/main` `1038eabbd` on branch `freebuff/ab991817028cca532c08320a`.
**Row:** `AskKim/staging` `plans/workorder-mvp-transfer-importers-and-photos.yaml` row T1 (transfer shapes).
**Scope:** manual walk only. No app code, test, gate, budget, dependency, workflow, deploy or `AskKim/Pedigree` file changed.

## Short answer

Two of the three T1 shapes were walked on fresh, isolated browser profiles at phone width, with a desktop-width check of the transfer preview:

- **Full workspace backup (`.JSON`)** restores on a second device with the same 293 animals, 3 breedings, 7 tasks and 1 photo.
- **Animal Transfer File (`.JSON`, `transferShape: single-animal`)** merges on a second device, shows both landed preview sentences before confirm, unlinks both missing parents at startup repair, shows both profile repair sentences, writes the species memo onto the animal's notes under `Species memo from the transfer file:` beside `This animal's notes:`, leaves the buyer's Rabbit Memo Pad empty, and keeps the 7 tasks and 1 care log.
- **QR pedigree handoff** was not walked: the keeper build hides `pedigree-cards`, the share-card QR carries only a local profile link and no pedigree data, and the three scope questions wait on Kim (`docs/app/admin/QR_HANDOFF_2026-12-16.md`). Nothing was guessed or changed there.

## Walk setup

- Server: `npm run dev -- --host 0.0.0.0 --port 3004 --strictPort` (Vite dev, `csv-exporter` active and `pedigree-cards` hidden as in the keeper module table).
- Browser: workspace preview browser, Chromium, each "device" a separate browser context with only the preview auth cookies copied and no shared app storage.
- Device A: `390 × 844`, default Rabbit sample workspace (293 animals, 1 photo, 3 breedings, 7 tasks, 1 species).
- Device B (full backup): `390 × 844`, fresh onboarding → `Import my records`.
- Device C (Animal Transfer File): `390 × 844`, fresh onboarding → `Import my records`; a separate `1280 × 900` context checked the same transfer preview text.
- Zero console errors were recorded in the used contexts.

## What was exported on Device A

1. **Timestamped Full Backup (`.JSON`)** from Import / Export → 01 · System Backup. Downloaded file `pedigree-full-backup-2027-01-01-074649Z-0tny.json`, 595,128 bytes.
2. **Animal Transfer File (`.JSON`)** from Import / Export → 03 · Exporters, Subject Animal `Copper Creek Crimson Clover` (`seed-rabbit-dam`, NZR-202). Downloaded file `my-workspace-nzr-202-transfer-2027-01-01.json`, 11,436 bytes. Its envelope has `transferShape: "single-animal"`, 1 animal with `sireId` and `damId` pointing outside the file, 7 tasks, 1 care log, no photos for this animal (the sample workspace's single photo belongs to another animal), and the Rabbit species profile with the sample species memo.

Feedback shown after the Animal Transfer File export: `Prepared the animal transfer file (my-workspace-nzr-202-transfer-2027-01-01.json) for Copper Creek Crimson Clover.` No share sheet was offered in the headless browser, so the file downloaded as the normal fallback.

## Device B — full backup restore

1. Onboarded with `Import my records`, then chose `Restore / Replace (.JSON / .ZIP)` and picked the full backup.
2. **Backup check** showed `My Workspace · Replace all data in this app`, `Animals 293 (11 active / 282 archived)`, `Photos 1 · 313 B`, `Breedings / Tasks 3 / 7`, `Shows 2`, `Health issues: 0`, and `0 → 293 animals`.
3. Pressed `Confirm & Replace App Data`.
4. Result: `Restored 293 animals (11 active, 282 archived) & 1 photo from JSON backup.` Hub totals showed `293 animals · 3 breedings`, `1 species · 7 tasks`, `1 photo · 313 B`, `Backup Status Protected & Current`, `Last: Restored Jan 1, 2027, 2:48 AM (.JSON)`.

## Device C — Animal Transfer File merge

1. Fresh context, onboarded with `Import my records`, chose `Merge (.JSON / .ZIP)` and picked the transfer file.
2. **Backup check** showed both new sentences before confirm:
   - `Animal Transfer File: one animal with its photos, tasks and care log, not a full backup; parents not in the file are not linked.`
   - `This animal's sire and dam are not in this file. Both parent links will be removed, and the reason is saved in the animal's notes.`
   - It also showed `Animals 1 (1 active / 0 archived)`, `Breedings / Tasks 0 / 7`, `Health issues: 2 · 2 dangling parent link(s) pointing to deleted/missing animals`.
3. Pressed `Confirm & Merge Into App Data`. Feedback: `Imported 9 records: 1 animal, 7 tasks, 1 other record.`
4. Reloaded the app to run the startup repair, then opened Herd → `Copper Creek Crimson Clover`:
   - Sire card read `The file named a sire that was not in the file. The sire is not linked, and the old ID is kept in Notes.`
   - Dam card read the dam version of the same sentence.
   - Notes read `This animal's notes: Attentive doe currently bred for upcoming kindling. Species memo from the transfer file: Sample Rabbit notes. …` plus the two `[Health Repair: unlinked missing sire ID seed-rabbit-pgs]` and `[Health Repair: unlinked missing dam ID seed-rabbit-mgd]` markers.
5. Opened Memo Pad for Rabbit: `Nothing written in Rabbit Memo Pad yet.` The seller's species memo did not land in the buyer's pad.
6. The same two preview sentences were also seen in the `1280 × 900` context.

## What was not checked

- The QR handoff was not walked, for the reason in the short answer.
- The walk used two isolated browser contexts in one Chromium browser, not two physical devices or a real OS share sheet.
- Network was not cut during the walk. The flows used local files and the app's local storage; the headless browser offered no share sheet, so the share-sheet branch of the transfer file export was not exercised.
- The sample workspace's single photo belongs to a different animal than the transferred one, so this transfer file carried 0 photos. A photo-carrying transfer file was not walked here.
- No failure case (blocked download, storage quota, corrupt file) was simulated.
- No new tests were added; existing unit tests already cover the transfer-file sentences and the single-animal envelope.
