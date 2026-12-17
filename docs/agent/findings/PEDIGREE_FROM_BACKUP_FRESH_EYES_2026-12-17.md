SPDX-FileCopyrightText: 2024-2026 AskKim
SPDX-License-Identifier: AGPL-3.0-or-later

# Pedigree from backup fresh-eyes read — 2026-12-17

**Last-Edited Timestamp:** 2026-12-17

## PART 1 — FOR HUMANS

This is a read-only check of [`docs/agent/rules/PEDIGREE_FROM_BACKUP.md`](../rules/PEDIGREE_FROM_BACKUP.md)
on fresh `origin/main` `984b0a85a` (`984b0a85a0ce9bcfe646e3511deafbadb4cd0dab`), re-fetched at
branch prep on `221767fc0` (`221767fc0eaa122452c21dddbbec8a3a7805a3ae`), where the source page and
every checked script, fixture and app file were unchanged. All 48 lines (35 non-blank) were read word
for word. Every path, command, gate, state, quoted word and pointer was checked against the script,
the fixture, the Hub and restore call sites, the pedigree screen, the recursive import graph, git
history and live command probes. The source page was not edited; no code or copy changed.

**Result: 3 breaks.**

**Fix status (2026-12-17, commit `7825a5997`).** All 3 breaks are fixed in
[`PEDIGREE_FROM_BACKUP.md`](../rules/PEDIGREE_FROM_BACKUP.md) in `7825a5997` after re-checking
all three facts on fresh `origin/main` `706c43ee9`; none was moot, and the source page is the only
file changed by the fix. The read below is kept as written.

- **Lines 20-21 — fixed in `7825a5997`:** the backup path now names **Import / Export Hub** →
  **Timestamped Full Backup (.JSON)**.
- **Lines 28-30 — fixed in `7825a5997`:** the page now says the script picks the animal with the
  most recorded ancestors in the four generations and says which one it picked.
- **Lines 37-38 — fixed in `7825a5997`:** the page now says an animal argument that matches no id,
  name or name fragment exits 1 with a plain sentence, and that a partial name picks the first
  animal whose name contains it.

| Lines | What the page says | What the tree shows | Fix in one sentence |
| --- | --- | --- | --- |
| 20-21 | To make a backup in the app: "**Hub** → the full backup as `.JSON`". | No screen or control in the app is labelled just `Hub`; an exact-label search finds none. The screen is `Import / Export Hub` in the menu (`src/App.tsx:499`), route label (`src/components/routes/importExport.tsx:25`) and page heading (`src/components/hub/HubHeader.tsx:119`). The full JSON control reads `Timestamped Full Backup (.JSON)` (`src/components/hub/HubBackupPanel.tsx:349`, repeated at `:540` and `src/components/AboutModal.tsx:160`); the other JSON buttons are `Database Only (.JSON, Skip Photos)` (`:365`, `:512`) and `Full .JSON Backup (With Photos)` (`:523`, in the heavy-export alert). | Say **Import / Export Hub** → **Timestamped Full Backup (.JSON)**. |
| 28-30 | "If you leave the animal out, the script picks the animal whose tree is deepest in the file and says which one it picked." | `recordedAncestors` counts occupied ancestor slots in the four generations (`buildPedigreeSlots(animal, herdById, GENERATIONS).filter(slot => slot.generation > 0 && slot.animal).length`, `scripts/pedigree-from-backup.mjs:90-93`) and `chooseSubject` picks the largest count (`:107-116`), not the deepest chain. The script's own header says "the one with the most ancestors recorded in the four generations, so the printed tree is the fullest the file holds" (`:22-23`). On the fixture, Cinder Cross fills all 30 slots and also has the longest recorded-parent chain (five edges through Ember Cross, Tansy and Atlas), so the default run hides the difference; a deep, thin line loses to a fuller four-generation tree. | Say "picks the animal with the most recorded ancestors in the four generations and says which one it picked". |
| 37-38 | "a missing file, a file that is not a backup, or an animal name that is not in the file exits 1 with a plain sentence." | `chooseSubject` accepts a partial name through `animal.name.toLowerCase().includes(wanted)` (`scripts/pedigree-from-backup.mjs:99-105`). Run with `"Copper"` — no animal has that name — the script exits 0 and prints `Subject: Copper Creek Firestorm (Buck, New Zealand, tag NZR-201)`; a full missing name such as `"No Such Animal"` exits 1 with `No animal in ... is named "No Such Animal".` Missing-file, non-JSON and non-backup probes all exit 1 as the page says. | Say "an animal argument that matches no id, name or name fragment exits 1 with a plain sentence"; note that a partial name picks the first animal whose name contains it. |

### What matched

- Page shape: SPDX header on lines 1-2, title on line 4, both PART 1 and PART 2 halves, 48 lines
  (35 non-blank) and no Markdown links. It is indexed in `docs/README.md` (rules table and Working
  documents list) and in `docs/agent/README.md` (rules table); both row descriptions match the page.
- Commands and paths: `package.json:15` defines
  `"pedigree:from-backup": "node --import tsx scripts/pedigree-from-backup.mjs"`, and `tsx` is a
  devDependency at `package.json:166` (`^4.21.0`), so `--import tsx` needs no new install.
  `scripts/pedigree-from-backup.mjs` exists (190 lines); `scripts/fixtures/` and
  `scripts/fixtures/sample-herd.pedigree.json` exist. The script imports `readFileSync` from
  `node:fs` (`:25`), `parseWorkspaceBackupJsonWithStamp` from `src/domain/syncAndExports.ts` (`:26`,
  exported at `:795`) and `buildPedigreeSlots` from `src/domain/pedigreeCalculator.ts` (`:27`,
  exported at `:646`).
- Call sites behind the "same door" and "same walk" claims: JSON restore calls
  `parseWorkspaceBackupJsonWithStamp` in
  `src/hooks/workspaceStore/collectionBackupImportActions.ts:82,86` (and `src/domain/backupArchive.ts`
  calls it at `:1044` and `:1146`). The pedigree screen calls `buildPedigreeSlots` in
  `src/components/pedigree/usePedigreeScreenBindings.tsx:439,482`. `buildFullPredefinedSampleSnapshot`
  exists at `src/domain/sampleData.ts:1516`, and `exportWorkspaceBackupJson` at
  `src/domain/syncAndExports.ts:647`.
- Default run: `npm run pedigree:from-backup` exits 0 and prints `Read: 25 animal(s), 1 species,
  backup schema 6`, `Subject: Copper Creek Rabbitry Cinder Cross`, four generations (30 of 30 ancestor
  slots hold an animal) and no browser. It took 452 ms wall on this shared VM (npm startup included);
  the page's 196 ms is dated 2026-12-14 and recorded in commit `1a53b7819` ("the run measured
  196 ms"), so a different machine reading does not contradict it.
- Error probes: a missing file exits 1 with `Cannot read ...` and the command example; `not json`
  exits 1 with the readable-backup sentence; `{}`, `[]`, `null`, `{"format":"pedigree-backup"}` and
  `{"animals":"x"}` all exit 1 with a sentence; `"Copper Creek Firestorm"` runs and exits 0 with the
  named subject. Only the partial-name case differs (break 3).
- The fixture: 38,204 bytes (about 38 KB), 25 animals, all Rabbit, one Rabbit species profile and
  `workspaceSummary.counts.animals: 25`. It has the same 30 top-level keys as current
  `exportWorkspaceBackupJson(buildFullPredefinedSampleSnapshot())` output, and all 25 animal ids exist
  in the full sample snapshot. All 24 non-subject animals are ancestors of Cinder Cross within four
  generations (24 unique ancestors; every generation slot in the printed tree is filled).
- Path scope: a recursive relative-import walk from the script reaches 47 files, all under
  `src/domain/` and `src/engine/primitives/` plus the script itself; none is a storage adapter, a
  bridge/platform module or a sync transport. The script is not imported by `src/`, and
  `vite.config.ts` does not reference it, so it stays out of the bundle. The page names no bridge
  repository at all — neither the current `AskKim/staging` nor the old `AskKim/Misc` — so the rename
  leaves nothing stale on line 41.

### Notes (not counted as breaks)

- The fixture has a five-edge ancestry path through a repeated ancestor (Cinder Cross → Ember Cross
  → Tansy → Atlas → S1-1 → S2-1), while every one of the 25 animals still fills a slot in Cinder
  Cross's four-generation output. "Within four generations" is read as the printed four-generation
  pedigree, which is true, and is not counted.
- `package.json` requires Node `>=22` and `.nvmrc` says `22`; the page says only "a computer with
  Node installed" and names no version. Not counted as a false claim.
- No script or test regenerates the fixture; it is referenced only by the script's `DEFAULT_FILE`
  (`scripts/pedigree-from-backup.mjs:32`). The page's instruction to regenerate from
  `buildFullPredefinedSampleSnapshot` points at a function that exists, and is not counted.
- The 196 ms run figure has no in-tree measurement file; its only record is the commit message of
  `1a53b7819`. Not counted as a break because the page states its machine and date.

## PART 2 — FOR AI / DEVELOPERS

**Basis.** The read started on fresh `origin/main`
`984b0a85a0ce9bcfe646e3511deafbadb4cd0dab` (`984b0a85a`) at 2026-12-17 16:43 UTC (10:43 CST).
At branch prep main was re-fetched to `221767fc0eaa122452c21dddbbec8a3a7805a3ae` (`221767fc0`); a
diff over the source page, script, fixture, Hub components, route table, restore hook, pedigree
hooks, domain modules and `package.json` is empty, so every probe below also holds at `221767fc0`.
`docs/agent/rules/PEDIGREE_FROM_BACKUP.md` is 48 lines (35 non-blank); it was created in
`a2d694369` on 2026-12-14 03:17:49 UTC, changed in `1a53b7819` on 2026-12-14 03:23:21 UTC and last
moved in `ad82a13d3` on 2026-12-14 16:24:22 UTC. Read-only on the source page; docs only.

**Commands and probes.**

| Check | Result |
| --- | --- |
| `npm run rules:load` | PASS; receipt written to `/tmp/pf-rules-receipt.4ccd4d6d4a38.json` |
| `npm run plans:sync` | PASS; main at `984b0a85a`, 0 unlanded; 1 stale warning (`workorder-android-sign-in-return`) |
| `git fetch origin +refs/heads/main:refs/remotes/origin/main`, `git rev-parse HEAD` | read tip `984b0a85a`; branch-prepared tip `221767fc0`; checked paths unchanged |
| `wc -l`, non-blank count on `PEDIGREE_FROM_BACKUP.md` | 48 lines, 35 non-blank |
| `git log --follow` on page, script, fixture | page: `a2d694369` 03:17:49 UTC, `1a53b7819` 03:23:21 UTC, `ad82a13d3` 16:24:22 UTC on 2026-12-14; script and fixture added in `a2d694369`; `git show 1a53b7819` message records 196 ms measured on 2026-12-14 |
| `npm run pedigree:from-backup` | exit 0; 452 ms wall on this VM; 25 animals, 1 species, schema 6; Subject Cinder Cross; 4 generations; 30 of 30 slots recorded |
| Error and name probes | missing file, `not json`, `{}`, `[]`, `null`, `{"format":"pedigree-backup"}`, `{"animals":"x"}` and `"No Such Animal"` all exit 1; `"Copper Creek Firestorm"` exits 0; `"Copper"` exits 0 with Firestorm (break 3) |
| Fixture comparison with `buildFullPredefinedSampleSnapshot` and `exportWorkspaceBackupJson` | fixture 38,204 B, 25 Rabbits, same 30 top-level keys, all animal ids in full snapshot, one Rabbit species; 24 unique ancestors within 4 generations cover all 25 animals |
| `package.json`, domain and call-site greps | `package.json:15,166`; `syncAndExports.ts:647,795`; `pedigreeCalculator.ts:646`; `sampleData.ts:1516`; `collectionBackupImportActions.ts:82,86`; `backupArchive.ts:1044,1146`; `usePedigreeScreenBindings.tsx:439,482` |
| Hub label greps | `src/App.tsx:499`, `src/components/routes/importExport.tsx:25`, `src/components/hub/HubHeader.tsx:119` say `Import / Export Hub`; `HubBackupPanel.tsx:349,365,523,540` and `AboutModal.tsx:160` give the JSON button labels; no exact `Hub` label in `src/` |
| Recursive relative-import walk | 47 files from `scripts/pedigree-from-backup.mjs`: script itself, `src/domain/**` and `src/engine/primitives/**`; no storage, bridge/platform or sync-transport file |
| `scripts/pedigree-from-backup.mjs` probes | `readFileSync` `:25`; imports `:26-27`; `GENERATIONS=4` `:30`; `DEFAULT_FILE` `:32`; `recordedAncestors` `:90-93`; `chooseSubject` `:97-117`; partial match `:103`; output `:190` |
| Grep for script in `src/` and `vite.config.ts`; grep for `AskKim/Misc`/`AskKim/staging` in page | no `src/` or Vite reference; neither repo name appears in the page |

**Line-by-line coverage.**

| Lines | Checked | Result |
| --- | --- | --- |
| 1-6 | SPDX header, title, PART 1 heading | match |
| 8-9 | No app needed; one script reads a backup from the folder and prints the tree; proof the engine works alone | match (script runs in Node; Part 2 qualifies the proof) |
| 11-14 | Project folder, Node, `npm install` once, `npm run pedigree:from-backup` | match; script exists; Node `>=22` not stated (note) |
| 16-18 | Four-generation pedigree, 196 ms on 2026-12-14, nothing opens a browser | match; default run prints four generations and exits 0; 196 ms recorded in `1a53b7819` |
| 20-21 | `**Hub**` → the full backup as `.JSON` | break 1: screen is `Import / Export Hub`; button is `Timestamped Full Backup (.JSON)` |
| 23-25 | Command with backup file and animal name `"Copper Creek Firestorm"` | match; command works; that animal exists in the fixture |
| 27-30 | `--import tsx` needs no new install; default file from `scripts/fixtures/`; no animal picks deepest tree | break 2 at 28-30: picks most occupied ancestor slots in four generations; rest match |
| 32-38 | PART 2 heading; `node:fs`; `parseWorkspaceBackupJsonWithStamp` and `buildPedigreeSlots` paths and same-door/same-walk claims; exit 0 and error exits | break 3 at 37-38: partial name matches and exits 0; paths, call sites and other exits match |
| 40-42 | What it proves and does not; storage adapters, bridge and sync transports not on path | match; 47-file import graph has none of those and no repo name is written |
| 44-48 | Not imported by `src/` or Vite; fixture is sample herd written by `exportWorkspaceBackupJson`, one Rabbit family within four generations, 25 animals, about 38 KB; regenerate from `buildFullPredefinedSampleSnapshot` | match; fixture 38,204 B, 25 Rabbits, same export keys and ids; regeneration has no script (note) |

**Checks for this findings page.** `npm run audit:docs -- --check`,
`npm run verify:agent-doc-links` and `git diff --check` run on this branch before landing; results
are in the landing report. No source-page edit, code or copy change was made in this read.
