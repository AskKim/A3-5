SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# State page — idle work job 10: delete and restore counts, 2026-12-16

**Last-Edited Timestamp:** 2026-12-16
**Branch:** `job-10-delete-restore-counts`
**Base:** fresh `origin/main` at `25648a09c6fec32d8eb6d5bb5a77f48e6e4c5a8e`, fetched 2026-12-16
**Findings page:** `JOB_10_DELETE_RESTORE_COUNTS_2026-12-16.md` — retired 2026-12-18; carried by docs/agent/state/job-10-delete-restore-counts-2026-12-16.md and owner register rows decision-herd-bulk-delete-honesty and decision-herd-archive-restore-controls
**Screenshots:** [`./job-10-delete-restore-counts-2026-12-16/`](./job-10-delete-restore-counts-2026-12-16/)

## PART 1 — FOR HUMANS

Idle job 10 was walked at **390 × 844** on the **keeper build** of fresh main `25648a09c`
(`assets/index-DbhMS5WQ.js`, 379,555 B, sha256 prefix `07292ba854f6`). Seed: Rabbit workspace
`Job 10 Counts` with **5 animals** (Cedar, Clover, Hazel, Juniper, Maple), **1 breeding**
(Juniper × Maple -> 6 open chores), **5 animal weights**, **1 care log** (Maple Weight Check,
8.5 lbs = 3,856 g), 0 photos. True counts came from the app's SQLite file
(`/db/pedigree_master.sqlite` in OPFS), read-only with Node `node:sqlite` after every step.

- **What matched:** archive and restore of a real animal (Cedar) agreed with stored data to the
  row; the full baseline backup replace restored `Active (5)` with Maple's `8 lb 8 oz` and
  `Weights & Care Journal (1 entry)`; the promised safety backup was really saved (`Pre-Reset
  Safety … Pre-JSON-replace safety snapshot`, 5 animals, 0 photos) and restored the exact
  pre-replace state; Tasks tick and `Undo` matched stored counts (`6 open · 0 done.` ->
  `5 open · 1 done.` -> `6 open · 0 done.`).
- **What differed:** delete still leaves a counted, listed stub row in Archived: `Maple is gone for good`
  while stored animal rows stay 5, Archived is 1, and the Archived list offers `Restore to Active
  Herd`. Restoring that stub says `Restored 1 animal back to Active herd.` while Maple returns
  `Unweighed` with 0 care logs (gap: the 3,856 g weight and 1 care log stay gone). The dialog and
  toast include `1 breeding record` / `1 pairing` in what went, but `breedings` stays 1 row
  (byte-identical to baseline; gap 1 row). Batch delete says `With them: none` while Clover
  (2,325 g) and Hazel (2,240 g) each drop to 0 g (gap 2 weights). Safety restore says `Restored 5
  animals & 0 photos from local backup.` while Herd shows `Active (3)` / `Archived (2)` (gap 2
  archived rows; preview `Current workspace (5 animals)` also counts all rows, not the active 3).
- **Stored marker:** SQLite `animals` has no `deleted_at` column and `workspace_tasks` has no
  archived column; deleted Maple is stored as a plain `Archived` row with weight 0 and blank
  notes/cage. "Marked Archived" on tasks is only a derived label from the linked animal.
- **A10 defects:** `DEL-COUNT-1` and `DEL-COUNT-2` still show on the keeper browser build;
  `DEL-COUNT-3` shows as all-rows vs Active herd (2 archived rows) inside one species;
  `DEL-COUNT-4` was only seen through the post-delete safety snapshot (stubs kept), not a fresh
  post-delete JSON export.
- **No app code or copy changed.** Documentation and screenshots only.

## PART 2 — FOR AI / DEVELOPERS

- **Walk build:** `npm run build` on fresh `origin/main` `25648a09c`; `dist/build.json`
  `{"entry":"assets/index-DbhMS5WQ.js","appVersion":"0.1.0-alpha.3","builtAt":"2026-12-16T08:55:18.484Z","commit":"25648a09","dev":false}`;
  entry 379,555 B, sha256 prefix `07292ba854f6`; page loaded the same chunk.
- **Server/browser:** `npx vite preview --host 0.0.0.0 --port 3020 --strictPort --bypass-lock` with
  `PREVIEW_ALLOWED_HOSTS` set to the chat preview host, base `/`; `preview_playwright`, viewport
  390 × 844 set in every script, Chrome 158 on Windows. All actions used app controls; only the
  true-count read copied `/db/pedigree_master.sqlite` from OPFS to `/tmp/job10/*.sqlite`.
- **Path walked:** delete Maple -> batch delete Clover + Hazel (no confirm prompt) -> archive Cedar
  -> restore Cedar -> restore deleted Maple -> replace-restore `baseline-backup.json` -> restore
  vault `Pre-Reset Safety` snapshot -> Tasks complete `Palpation Check: Maple (× Juniper)` then
  `Undo`. Full per-step shown-vs-true table, exact sentence verdicts, SQLite facts and the 37 PNG
  list are in the findings page under `docs/agent/state/job-10-delete-restore-counts-2026-12-16/`.
- **Files changed:** `docs/agent/findings/JOB_10_DELETE_RESTORE_COUNTS_2026-12-16.md`, this page,
  `docs/agent/state/job-10-delete-restore-counts-2026-12-16/` (37 PNGs), two `docs/README.md` rows,
  and one wire entry signed `bo`. No source, test, copy, prompt, scorecard, deploy, budget,
  ceiling, gate, decision, keep-off or `AskKim/Pedigree` file changed.
- **Checks:** docs-only change; `npm run audit:docs -- --check`, `npm run verify:gates`,
  `npm run verify:agent-doc-links`, `npm run verify:wire-index`, `npm run verify:landing-tree`
  results are recorded in the handoff.
- **Main and landing:** `origin/main` at walk base `25648a09c` was green (all GitHub check runs
  `completed` / `success`: CI `49757750510`, Deploy `49757753139`, Guardrails `49757750500`,
  Preflight `49757750441`, CodeQL `49757750891`). The first queue (`queue-1797413019972-03eab38`)
  was quarantined by Merge Train run `49763327641` for conflicts in `docs/README.md`,
  `docs/agent/team/wire/INDEX.md` and `docs/agent/team/wire/bo.md` after main advanced to
  `11d57db23`; both sides were kept, `npm run wire:index` rebuilt the index, `origin/main` was
  merged (including `c865f7b4c`), and the branch was queued again once after a fresh fetch and
  green check-runs on the then-current tip.

### What needs a decision

- Bo/Kim: should the delete stub leave the Herd counts/Archived list and should `Restore to Active
  Herd` refuse it or say it returns an empty record (`DEL-COUNT-1` / `DEL-COUNT-2`)? That also
  needs a decision on where a delete marker is stored, since SQLite has no `deleted_at` column.
- Kim: wording for restore counts — say `5 animals, 3 active` / `5 records (3 active, 2 archived)`
  rather than `5 animals` (`DEL-COUNT-3`) — and for delete wording (`gone for good` / `permanent`,
  `With them: none` vs two cleared weights, `With it: 1 pairing` vs 1 breeding row kept).
