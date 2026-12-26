SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Shape 37 — deliberately corrupted backup (2026-12-26)

**Last-Edited Timestamp:** 2026-12-26

**Job:** idle work shape 37 from `AskKim/buffy` `agent/IDLE_WORK_SHAPES.md`: "A deliberately corrupted backup: one byte cut, then the tail cut. Done when both are refused cleanly and nothing is half imported." Look only: no app code, no test, no gate, no prompt, no workflow file, no `AGENTS.md`.

**Base and build stamp:** `AskKim/A3-5` `origin/main` **`6656e1c2`**, keeper build from `npm run build` at **`builtAt` `2026-12-26T15:21:38.762Z`**, entry **`assets/index-BORYy2Ww.js`**, `appVersion` `0.1.0-alpha.4`, `commit` `6656e1c2`, `dev: false`. Served from `dist/` on port 3002, walked in the Cloud browser **Chrome 158** at **1024 × 659** (DPR 1).

## PART 1 — FOR HUMANS

### Seeded workspace and untouched backup

Fresh empty Rabbit workspace, seeded through the app screens:

- **Animals by herd state:** 3 active (Atlas `A-1` Buck, Maple `M-1` Doe, Willow `W-1` Doe), 0 archived.
- **Breeding records:** 1 (Maple × Atlas, Bred Dec 1, 2026; this also scheduled 6 tasks).
- **Care log rows:** 1 (Maple, `Well check`, Health / Vet, Dec 20, 2026).
- **Photos:** 2 (both on Maple, 3.1 KB stored).
- **Tasks:** 6 (scheduled by the breeding record).

One **`Timestamped Full Backup (.JSON)`** was downloaded from Import/Export: `pedigree-full-backup-2026-12-26-103029.json`, **23,195 bytes**. An untouched copy was kept as `/tmp/shape37/good.json`. Parsed counts in the untouched backup: 3 animals (all `Active`), 1 breeding, 1 care log row, 2 photos, 6 tasks. The file carries its own `_backupByteLength` and `_backupSha256` check.

The middle byte (offset **11,597** of 23,195) sits inside photo base64 data (`…tIMUAA2QD6AAla5pE4OLjzEkODA9mI…`), byte `p` (`0x70`).

### Results

Every case was tried through **Import/Export → 2A → `Restore / Replace (.JSON / .ZIP)`** with the file picker. No case showed a `Backup check` preview, no case wrote to the workspace, and the app kept working after each refusal (Herd showed Active 3 / Archived 0, Maple showed 2 photos and 1 care log row, Import/Export showed 3 animals · 1 breeding · 6 tasks · 2 photos).

| Case | What was changed in the copy | Words the app showed | Named a reason? | Counts before → after (animals active/archived · breedings · care log · photos · tasks) | Verdict | Defect id |
| --- | --- | --- | --- | --- | --- | --- |
| A — one byte cut | Deleted the single byte at offset 11,597 (`p`, inside photo base64); 23,195 → 23,194 bytes | `This backup was not restored: its contents do not match the check saved with it, so the file is damaged. Nothing in your records was changed. Try another backup.` | Yes — contents do not match the saved check; file is damaged | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6 | PASS — refused cleanly, nothing written | none |
| B — tail cut | Dropped the last 300 bytes; 23,195 → 22,895 bytes | `"case-b-tail-cut.json" is only half a backup: it starts like one and stops partway. Nothing in your records was changed. Try that file again, or pick another backup.` | Yes — half a backup; starts like one and stops partway | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6 | PASS — refused cleanly, nothing written | none |
| C — one wrong byte | Replaced byte 11,597 (`p`, `0x70`) with `A` (`0x41`) in photo base64; still 23,195 bytes | `This backup was not restored: its contents do not match the check saved with it, so the file is damaged. Nothing in your records was changed. Try another backup.` | Yes — contents do not match the saved check; file is damaged | 3/0 · 1 · 1 · 2 · 6 → 3/0 · 1 · 1 · 2 · 6 | PASS — refused cleanly, nothing written | none |

**Count line: 3 corrupted copies tried (1-byte cut, tail cut, 1 wrong byte), 3 refused with a plain reason, 0 half imported, 0 counts changed, 0 defects.**

### What is fine

- Both the cut-byte case and the wrong-byte case hit the backup's own integrity check and give the same plain damaged-file sentence. The tail cut gives the half-a-backup sentence.
- No parser message, stack or code reached the screen; each sentence names a reason and says nothing in the records was changed.
- No `Backup check` preview or `Confirm & Replace App Data` button appeared for any corrupted copy.
- The workspace kept its 3 active animals, 1 breeding, 1 care log row, 2 photos and 6 tasks after every case, and the app stayed usable.

**Limits:** only the `.JSON` full backup and the `Restore / Replace` door were tried; `.ZIP` and `.SQLITE` backups and the `Merge (.JSON / .ZIP)` door were not part of this job. Walked at 1024 × 659 only.

## PART 2 — FOR AI / DEVELOPERS

**Method.** Seeded through the app: Getting Started → Rabbit → `Add your first animal` → Finish setup; added Atlas (`A-1`, Buck), Maple (`M-1`, Doe, 2 staged photos) and Willow (`W-1`, Doe) from Herd → Add Rabbit; logged one breeding (Atlas × Maple, 2026-12-01) in Breeding Record; added one `Well check` (Health / Vet, 2026-12-20) from Maple's `Log weight or care`. Downloaded one `Timestamped Full Backup (.JSON)` from Import/Export and kept `/tmp/shape37/good.json` untouched. Built three copies with Node: Case A removed byte 11,597; Case B dropped the last 300 bytes; Case C changed byte 11,597 from `0x70` (`p`) to `0x41` (`A`). Each copy was uploaded through `input[aria-label="Restore backup file"]` on `/import-export/`, then the `role="alert"` text, `aria-label="Backup check"` count and page counts were read. After each case the Herd, Maple profile and Import/Export summary were re-read. No app code, test, gate, prompt, workflow, `AGENTS.md` or deploy file changed; the scratch files were removed before landing.
